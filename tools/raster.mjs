// Offline renderer: z-buffer, sun shadows, light through soft tissue, glow with bloom. No browser, no GPU.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { CALM, pose, season as year, signal } from '../src/motion.js'

const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const LOOKS = {
  studio: { top: [0.2, 0.19, 0.17], floor: [0.115, 0.1, 0.085], sun: [3, 2.85, 2.6], sky: [0.5, 0.52, 0.56], bounce: [0.2, 0.17, 0.14], glow: 0.9, dir: [-0.5, 0.95, 0.65] },
  night: { top: [0.006, 0.008, 0.02], floor: [0.008, 0.01, 0.016], sun: [0.16, 0.2, 0.34], sky: [0.045, 0.06, 0.12], bounce: [0.01, 0.012, 0.02], glow: 1.5, dir: [0.5, 0.8, -0.6] },
  reef: { top: [0.02, 0.13, 0.19], floor: [0.05, 0.085, 0.085], sun: [1.5, 2.2, 2.3], sky: [0.16, 0.34, 0.42], bounce: [0.08, 0.1, 0.09], glow: 1.4, dir: [-0.25, 1, 0.3] },
}

/** Draw one plant. opts: size [w, h], look, yaw, pitch, time, zoom, target [x, y, z] as fractions of the bounds, ss supersampling. */
import { hex } from '../src/core/color.js'
/** A look for a planet: its sky, ground and the colour of its star. */
export function planetLook(w) {
  const T = w.planet.starTemperature, warm = Math.min(1, Math.max(0, (6500 - T) / 3800)), cool = Math.min(1, Math.max(0, (T - 6500) / 5000)), dim = Math.min(1, Math.max(0, (4200 - T) / 1400))
  const sun = [1 + warm * 0.25 - cool * 0.2, 0.95 - warm * 0.25, 0.88 - warm * 0.5 + cool * 0.25].map(x => x * (3.1 - dim * 1.6)), sky = hex(w.sky), low = hex(w.low), ground = hex(w.ground)
  return { top: sky.map(x => x * 0.55), floor: ground.map(x => x * 0.5), sun, sky: sky.map(x => x * 0.7 + 0.05), bounce: ground.map(x => x * 0.35), glow: 0.9 + dim * 1.4, dir: [-0.5, 0.95, 0.65] }
}
export function render(mesh, { size = [480, 560], look = 'studio', yaw = 0.5, pitch = 0.12, time = null, age = 1, when = 1, zoom = 1, target, ss = 2 } = {}) {
  const S = typeof look === 'string' ? LOOKS[look] : look, W = size[0] * ss, H = size[1] * ss, n = mesh.count, who = { ...CALM, ...mesh.genome.genes }, yr = year(when), P = time === null && age === 1 && when === 1 ? mesh.position : pose(mesh, { time: time ?? 0, age, season: when })
  const c = target ? [0, 1, 2].map(a => mesh.min[a] + (mesh.max[a] - mesh.min[a]) * target[a]) : [0, 1, 2].map(a => (mesh.min[a] + mesh.max[a]) / 2)
  const ext = [0, 1, 2].map(a => mesh.max[a] - mesh.min[a]), rad = Math.max(ext[1] / 2 * 1.12, Math.hypot(ext[0], ext[2]) / 2 * 0.98 * size[1] / size[0]) / zoom
  const fwd = norm([-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]), right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd), fov = 0.5, D = rad / Math.tan(fov / 2) * 1.04, eye = c.map((x, i) => x - fwd[i] * D), F = H / 2 / Math.tan(fov / 2)
  const L = norm([0, 1, 2].map(i => right[i] * S.dir[0] + [0, 1, 0][i] * S.dir[1] - fwd[i] * S.dir[2]))
  // Shadow map along L.
  const lx = norm(cross(L, [0.1, 0.2, 1])), ly = cross(L, lx), SR = Math.hypot(...ext) / 2 * 1.5, SM = 1100, sm = new Float32Array(SM * SM).fill(-1e9), mid = [0, 1, 2].map(a => (mesh.min[a] + mesh.max[a]) / 2)
  const sp = (x, y, z) => { x -= mid[0]; y -= mid[1]; z -= mid[2]; return [(x * lx[0] + y * lx[1] + z * lx[2]) / SR * SM / 2 + SM / 2, (x * ly[0] + y * ly[1] + z * ly[2]) / SR * SM / 2 + SM / 2, x * L[0] + y * L[1] + z * L[2]] }
  const I = mesh.index, shadow = new Float32Array(n * 3), view = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; shadow.set(sp(x, y, z), i * 3); const d = [x - eye[0], y - eye[1], z - eye[2]], w = dot(d, fwd); view[i * 3] = W / 2 + dot(d, right) / w * F; view[i * 3 + 1] = H / 2 - dot(d, up) / w * F; view[i * 3 + 2] = w }
  const clear0 = mesh.solidCount + (mesh.thinCount ?? I.length - mesh.solidCount), fill = (V, w, h, put, from = 0, to = clear0) => { for (let t = from; t < to; t += 3) {
    const a = I[t], b = I[t + 1], e = I[t + 2]; if (age < 1 && Math.min(mesh.bind[a * 4], mesh.bind[b * 4], mesh.bind[e * 4]) / 65535 * 0.82 > age) continue
    const ax = V[a * 3], ay = V[a * 3 + 1], bx = V[b * 3], by = V[b * 3 + 1], cx = V[e * 3], cy = V[e * 3 + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) continue
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) + 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) + 0.5)), k = 1 / area
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, q = 1 - u - v; if (u >= -1e-4 && v >= -1e-4 && q >= -1e-4) put(x, y, t, a, b, e, u, v, q) }
  } }
  fill(shadow, SM, SM, (x, y, t, a, b, e, u, v, q) => { const z = shadow[a * 3 + 2] * u + shadow[b * 3 + 2] * v + shadow[e * 3 + 2] * q, k = y * SM + x; if (z > sm[k]) sm[k] = z })
  const lit = (x, y, z, bias) => { const s = sp(x, y, z); let k = 0; for (const [i, j] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) { const X = Math.round(s[0] + i), Y = Math.round(s[1] + j); k += X < 0 || Y < 0 || X >= SM || Y >= SM || sm[Y * SM + X] < s[2] + bias ? 1 : 0 } return k / 5 }
  const Z = new Float32Array(W * H).fill(1e9), T = new Int32Array(W * H).fill(-1), U = new Float32Array(W * H * 2)
  fill(view, W, H, (x, y, t, a, b, e, u, v, q) => { const z = 1 / (u / view[a * 3 + 2] + v / view[b * 3 + 2] + q / view[e * 3 + 2]), k = y * W + x; if (z < Z[k] && z > 0) { Z[k] = z; T[k] = t; U[k * 2] = u; U[k * 2 + 1] = v } })
  const img = new Float32Array(W * H * 3), hot = new Float32Array(W * H * 3), bias = SR / SM * 5
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, ray = norm([0, 1, 2].map(i => fwd[i] * F + right[i] * (x - W / 2) - up[i] * (y - H / 2))); let col, t = T[k]
    if (t < 0) {
      const g = ray[1] < -1e-3 ? (0 - eye[1]) / ray[1] : -1; col = S.top.map(v => v * (0.75 + 0.5 * (1 - y / H)))
      if (g > 0) { const p = eye.map((v, i) => v + ray[i] * g), far = Math.min(1, Math.hypot(p[0] - mid[0], p[2] - mid[2]) / (rad * 5)), s = 0.45 + 0.55 * lit(...p, bias); col = col.map((v, i) => v * far + S.floor[i] * 1.5 * s * (1 - far)) }
    } else {
      const a = I[t], b = I[t + 1], e = I[t + 2], z = Z[k], u = U[k * 2] * z / view[a * 3 + 2], v = U[k * 2 + 1] * z / view[b * 3 + 2], q = 1 - u - v, m = (A, w, j, d = 255) => (A[a * w + j] * u + A[b * w + j] * v + A[e * w + j] * q) / d
      let N = norm([m(mesh.normal, 3, 0, 1), m(mesh.normal, 3, 1, 1), m(mesh.normal, 3, 2, 1)]); const p = eye.map((w, i) => w + ray[i] * z / dot(ray, fwd)); if (dot(N, ray) > 0.05 && t >= mesh.solidCount) N = N.map(w => -w)
      const raw = [0, 1, 2].map(j => m(mesh.ink, 4, j) ** 2), grey = raw[0] * 0.3 + raw[1] * 0.55 + raw[2] * 0.15, c3 = raw.map((w, j) => grey * [1.1, 1, 0.84][j] * 0.8 + (w - grey * [1.1, 1, 0.84][j] * 0.8) * yr.life), ao = m(mesh.ink, 4, 3), soft = m(mesh.skin, 4, 0), gloss = m(mesh.skin, 4, 1), pearl = m(mesh.skin, 4, 2), ga = m(mesh.glow, 4, 3), wave = time === null || !ga ? 1 : signal(m(mesh.bind, 4, 0, 65535), m(mesh.skin, 4, 3), mesh.bind[a * 4 + 3] / 65535, time, who), gc = [0, 1, 2].map(j => m(mesh.glow, 4, j) ** 2)
      const nl = dot(N, L), sh = lit(p[0] + N[0] * bias, p[1] + N[1] * bias, p[2] + N[2] * bias, bias * 0.4), nv = Math.max(0, -dot(N, ray)), fr = (1 - nv) ** 4, h = norm(L.map((w, i) => w - ray[i])), sp2 = Math.pow(Math.max(0, dot(N, h)), 8 + gloss * 120) * gloss * (0.6 + gloss * 2) * sh, hemi = 0.5 + 0.5 * N[1], back = Math.max(0, -nl) * 0.55 + Math.max(0, dot(ray, L)) ** 3 * 0.5
      col = c3.map((w, i) => { const irid = pearl ? 0.6 + 0.4 * Math.sin(nv * 9 + i * 2.1) : 1, dif = Math.max(0, nl * (1 - soft * 0.35) + soft * 0.35) * sh + soft * back * (0.35 + 0.65 * sh); return w * (1 - pearl * 0.5) * (S.sun[i] * dif / 3.14 * 1.25 + (S.sky[i] * hemi + S.bounce[i] * (1 - hemi)) * ao) + S.sun[i] * sp2 * 0.22 * irid + S.sky[i] * fr * (0.35 + soft * 0.5 + pearl) * ao * irid })
      for (let i = 0; i < 3; i++) { const g = gc[i] * ga * S.glow * yr.light * wave; col[i] += g; hot[k * 3 + i] = g }
    }
    img.set(col, k * 3)
  }
  // Glass: blended over, no sorting, edges denser than faces.
  if (clear0 < I.length) fill(view, W, H, (x, y, t, a, b, e, u, v, q) => {
    const z = 1 / (u / view[a * 3 + 2] + v / view[b * 3 + 2] + q / view[e * 3 + 2]), k = y * W + x; if (z >= Z[k] || z <= 0) return
    const m = (A, w, j, d = 255) => (A[a * w + j] * u + A[b * w + j] * v + A[e * w + j] * q) / d, N = norm([0, 1, 2].map(j => m(mesh.normal, 3, j, 1))), ray = norm([0, 1, 2].map(i => fwd[i] * F + right[i] * (x - W / 2) - up[i] * (y - H / 2))), nv = Math.abs(dot(N, ray)), r = 1 - nv, ga = m(mesh.glow, 4, 3), o = Math.min(1, 0.75 - 0.65 * m(mesh.skin, 4, 0) + r ** 2.2 * 0.7 + ga * 0.5), sp = Math.pow(Math.max(0, dot(N, norm(L.map((w, i) => w - ray[i])))), 90) * 1.6
    for (let i = 0; i < 3; i++) { const c = m(mesh.ink, 4, i) ** 2, g = m(mesh.glow, 4, i) ** 2 * ga * S.glow; img[k * 3 + i] = img[k * 3 + i] * (1 - o) + o * (c * (S.sun[i] * 0.22 + S.sky[i]) + S.sky[i] * r ** 3) + g + S.sun[i] * sp * 0.3; hot[k * 3 + i] += g }
  }, clear0, I.length)
  // Glow bleeds: three box blurs at a quarter size.
  const qw = W >> 2, qh = H >> 2; let B = new Float32Array(qw * qh * 3); for (let y = 0; y < qh * 4; y++) for (let x = 0; x < qw * 4; x++) for (let i = 0; i < 3; i++) B[((y >> 2) * qw + (x >> 2)) * 3 + i] += hot[(y * W + x) * 3 + i] / 16
  for (let pass = 0; pass < 3; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(B.length), r = 3 + pass * 3; for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) for (let i = 0; i < 3; i++) { let s = 0; for (let j = -r; j <= r; j++) { const X = Math.min(qw - 1, Math.max(0, x + dx * j)), Y = Math.min(qh - 1, Math.max(0, y + dy * j)); s += B[(Y * qw + X) * 3 + i] } o[(y * qw + x) * 3 + i] = s / (2 * r + 1) } B = o }
  const out = new Uint8Array(size[0] * size[1] * 3), aces = x => Math.min(1, Math.max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))), enc = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) for (let i = 0; i < 3; i++) { let s = 0; for (let j = 0; j < ss; j++) for (let l = 0; l < ss; l++) s += aces(img[((y * ss + j) * W + x * ss + l) * 3 + i] * 0.85 + B[(Math.min(qh - 1, (y * ss) >> 2) * qw + Math.min(qw - 1, (x * ss) >> 2)) * 3 + i] * 0.8); out[(y * size[0] + x) * 3 + i] = enc(s / ss / ss) * 255 }
  return { width: size[0], height: size[1], rgb: out }
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 })
export function png(file, { width, height, rgb }) {
  const raw = Buffer.alloc((width * 3 + 1) * height); for (let y = 0; y < height; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1)
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); let x = 0xffffffff; for (const v of b) x = CRC[(x ^ v) & 255] ^ x >>> 8; c.writeUInt32BE((x ^ 0xffffffff) >>> 0); return Buffer.concat([l, b, c]) }
  const h = Buffer.alloc(13); h.writeUInt32BE(width); h.writeUInt32BE(height, 4); h[8] = 8; h[9] = 2
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]))
}
/** Tile pictures into one. */
export function sheet(pics, columns) {
  const w = pics[0].width, h = pics[0].height, g = 4, rows = Math.ceil(pics.length / columns), W = columns * (w + g) - g, H = rows * (h + g) - g, rgb = new Uint8Array(W * H * 3).fill(18)
  pics.forEach((p, i) => { const x = i % columns * (w + g), y = Math.floor(i / columns) * (h + g); for (let j = 0; j < h; j++) rgb.set(p.rgb.subarray(j * w * 3, (j + 1) * w * 3), ((y + j) * W + x) * 3) })
  return { width: W, height: H, rgb }
}
