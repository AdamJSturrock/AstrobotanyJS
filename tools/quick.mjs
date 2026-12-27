// The offline renderer's fast little sister, for thousands of small tiles: the same camera, sun, shadow, soft light, glass and glow as
// render() in raster.mjs, worked out on plain numbers instead of small arrays, so a 200x240 tile costs a fifth to a tenth as much.
// Light that runs is worked out per vertex. Card plants, black holes and soft matter (goo, honey, liquid metal ...) are left to render().
import { CALM, pose, season as year, signal } from '../src/motion.js'
import { SOFT } from '../src/parts/goo-matter.js'
import { render } from './raster.mjs'

const { min, max, sqrt, pow, ceil, floor, abs } = Math, W0 = 1.5 // W0: how far past the plant's own radius the shadow map reaches
const SUN = [3, 2.85, 2.6], SKY = [0.5, 0.52, 0.56], BOUNCE = [0.2, 0.17, 0.14], TOP = [0.2, 0.19, 0.17], FLOOR = [0.115, 0.1, 0.085], GLOW = 0.9, DIR = [-0.5, 0.95, 0.65]
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const ENC = Uint8Array.from({ length: 4097 }, (_, i) => { const x = i / 4096; return (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255 })
const aces = x => min(1, max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)))

/** One small studio picture. placed: vertices you have posed yourself; time: the moment its light is drawn at (null: steady light). */
export function quick(mesh, { size = [200, 240], yaw = 0.5, pitch = 0.12, time = null, placed = null, ss = 2, zoom = 1 } = {}) {
  if (mesh.atlas || mesh.lenses?.length || SOFT.some(k => mesh.genome.genes[k])) return render(mesh, { size, yaw, pitch, time, placed, ss, zoom, shade: 440 })
  const W = size[0] * ss, H = size[1] * ss, n = mesh.count, I = mesh.index, who = { ...CALM, ...mesh.genome.genes }, yr = year(1), P = placed ?? (time === null ? mesh.position : pose(mesh, { time }))
  const lo = mesh.min, hi = mesh.max, c = [0, 1, 2].map(a => (lo[a] + hi[a]) / 2), ext = [0, 1, 2].map(a => hi[a] - lo[a]), rad = max(ext[1] / 2 * 1.12, Math.hypot(ext[0], ext[2]) / 2 * 0.98 * size[1] / size[0]) / zoom
  const f = norm([-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), D = rad / Math.tan(0.25) * 1.04, eye = c.map((x, i) => x - f[i] * D), F = H / 2 / Math.tan(0.25)
  const L = norm([0, 1, 2].map(i => r[i] * DIR[0] + (i === 1 ? DIR[1] : 0) - f[i] * DIR[2])), lx = norm(cross(L, [0.1, 0.2, 1])), ly = cross(L, lx)
  const SR = Math.hypot(...ext) / 2 * W0, SM = 440, K = SM / 2 / SR, sm = new Float32Array(SM * SM).fill(-1e9), S = new Float32Array(n * 3), V = new Float32Array(n * 3), wave = new Float32Array(n).fill(1)
  const [e0, e1, e2] = eye, [f0, f1, f2] = f, [r0, r1, r2] = r, [u0, u1, u2] = u, [L0, L1, L2] = L, [x0, x1, x2] = lx, [y0, y1, y2] = ly, [c0, c1, c2] = c
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    let x = P[j] - c0, y = P[j + 1] - c1, z = P[j + 2] - c2; S[j] = (x * x0 + y * x1 + z * x2) * K + SM / 2; S[j + 1] = (x * y0 + y * y1 + z * y2) * K + SM / 2; S[j + 2] = x * L0 + y * L1 + z * L2
    x = P[j] - e0; y = P[j + 1] - e1; z = P[j + 2] - e2; const w = x * f0 + y * f1 + z * f2; V[j] = W / 2 + (x * r0 + y * r1 + z * r2) / w * F; V[j + 1] = H / 2 - (x * u0 + y * u1 + z * u2) / w * F; V[j + 2] = w
    if (time !== null && mesh.glow[i * 4 + 3]) wave[i] = signal(mesh.bind[i * 4] / 65535, mesh.skin[i * 4 + 3] / 255, mesh.bind[i * 4 + 3] / 65535, time, who)
  }
  const clear = mesh.solidCount + (mesh.thinCount ?? I.length - mesh.solidCount), Z = new Float32Array(W * H).fill(1e9), T = new Int32Array(W * H).fill(-1), A = new Float32Array(W * H), B = new Float32Array(W * H)
  for (let t = 0; t < clear; t += 3) { // what the sun sees
    const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[e], cy = S[e + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (abs(area) < 1e-9) continue
    const X0 = max(0, ceil(min(ax, bx, cx) - 0.5)), X1 = min(SM - 1, floor(max(ax, bx, cx) + 0.5)), Y0 = max(0, ceil(min(ay, by, cy) - 0.5)), Y1 = min(SM - 1, floor(max(ay, by, cy) + 0.5)), k = 1 / area
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const p = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, q = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, s = 1 - p - q; if (p >= -1e-4 && q >= -1e-4 && s >= -1e-4) { const z = S[a + 2] * p + S[b + 2] * q + S[e + 2] * s, m = y * SM + x; if (z > sm[m]) sm[m] = z } }
  }
  for (let t = 0; t < clear; t += 3) { // what we see
    const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3, ax = V[a], ay = V[a + 1], bx = V[b], by = V[b + 1], cx = V[e], cy = V[e + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!(abs(area) >= 1e-9)) continue
    const X0 = max(0, ceil(min(ax, bx, cx) - 0.5)), X1 = min(W - 1, floor(max(ax, bx, cx) + 0.5)), Y0 = max(0, ceil(min(ay, by, cy) - 0.5)), Y1 = min(H - 1, floor(max(ay, by, cy) + 0.5)), k = 1 / area, wa = 1 / V[a + 2], wb = 1 / V[b + 2], we = 1 / V[e + 2]
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const p = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, q = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, s = 1 - p - q; if (p >= -1e-4 && q >= -1e-4 && s >= -1e-4) { const z = 1 / (p * wa + q * wb + s * we), m = y * W + x; if (z < Z[m] && z > 0) { Z[m] = z; T[m] = t; A[m] = p * z * wa; B[m] = q * z * wb } } }
  }
  const img = new Float32Array(W * H * 3), hot = new Float32Array(W * H * 3), bias = SR / SM * 5, inks = mesh.ink, skin = mesh.skin, glow = mesh.glow, N = mesh.normal
  const lit = (x, y, z, b) => { x -= c0; y -= c1; z -= c2; const X = Math.round((x * x0 + y * x1 + z * x2) * K + SM / 2), Y = Math.round((x * y0 + y * y1 + z * y2) * K + SM / 2), d = x * L0 + y * L1 + z * L2 + b; if (X < 1 || Y < 1 || X >= SM - 1 || Y >= SM - 1) return 1; const m = Y * SM + X; return ((sm[m] < d) + (sm[m - SM - 1] < d) + (sm[m - SM + 1] < d) + (sm[m + SM - 1] < d) + (sm[m + SM + 1] < d)) / 5 }
  const through = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = y * W + x, m3 = m * 3, dx = x - W / 2, dy = y - H / 2; let a0 = f0 * F + r0 * dx - u0 * dy, a1 = f1 * F + r1 * dx - u1 * dy, a2 = f2 * F + r2 * dx - u2 * dy; const l = 1 / sqrt(a0 * a0 + a1 * a1 + a2 * a2); a0 *= l; a1 *= l; a2 *= l
    const t = T[m]
    if (t < 0) {
      const g = a1 < -1e-3 ? -e1 / a1 : -1, v = 0.75 + 0.5 * (1 - y / H)
      if (g > 0) { const px = e0 + a0 * g, pz = e2 + a2 * g, far = min(1, Math.hypot(px - c0, pz - c2) / (rad * 5)), s = far < 1 ? (0.45 + 0.55 * lit(px, 0, pz, bias)) * 1.5 * (1 - far) : 0; for (let i = 0; i < 3; i++) img[m3 + i] = TOP[i] * v * far + FLOOR[i] * s }
      else for (let i = 0; i < 3; i++) img[m3 + i] = TOP[i] * v
      continue
    }
    const a = I[t], b = I[t + 1], e = I[t + 2], p = A[m], q = B[m], s = 1 - p - q, a4 = a * 4, b4 = b * 4, e4 = e * 4
    let nx = N[a * 3] * p + N[b * 3] * q + N[e * 3] * s, ny = N[a * 3 + 1] * p + N[b * 3 + 1] * q + N[e * 3 + 1] * s, nz = N[a * 3 + 2] * p + N[b * 3 + 2] * q + N[e * 3 + 2] * s; const nl0 = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl0; ny *= nl0; nz *= nl0
    let away = nx * a0 + ny * a1 + nz * a2; if (away > 0.05 && t >= mesh.solidCount) { nx = -nx; ny = -ny; nz = -nz; away = -away }
    const d = Z[m] / (a0 * f0 + a1 * f1 + a2 * f2), px = e0 + a0 * d, py = e1 + a1 * d, pz = e2 + a2 * d, ao = (inks[a4 + 3] * p + inks[b4 + 3] * q + inks[e4 + 3] * s) / 255, soft = (skin[a4] * p + skin[b4] * q + skin[e4] * s) / 255, gloss = (skin[a4 + 1] * p + skin[b4 + 1] * q + skin[e4 + 1] * s) / 255, pearl = (skin[a4 + 2] * p + skin[b4 + 2] * q + skin[e4 + 2] * s) / 255, ga = (glow[a4 + 3] * p + glow[b4 + 3] * q + glow[e4 + 3] * s) / 255 * (wave[a] * p + wave[b] * q + wave[e] * s)
    const nl = nx * L0 + ny * L1 + nz * L2, sh = lit(px + nx * bias, py + ny * bias, pz + nz * bias, bias * 0.4), nv = max(0, -away), nr = 1 - nv, fr = nr * nr * nr * nr, hx = L0 - a0, hy = L1 - a1, hz = L2 - a2, hl = 1 / (sqrt(hx * hx + hy * hy + hz * hz) || 1), sp = gloss ? pow(max(0, (nx * hx + ny * hy + nz * hz) * hl), 8 + gloss * 120) * gloss * (0.6 + gloss * 2) * sh : 0
    const hemi = 0.5 + 0.5 * ny, look = max(0, a0 * L0 + a1 * L1 + a2 * L2), back = max(0, -nl) * 0.55 + look * look * look * 0.5, dif = (max(0, nl * (1 - soft * 0.35) + soft * 0.35) * sh + soft * back * (0.35 + 0.65 * sh)) / 3.14 * 1.25, edge = fr * (0.35 + soft * 0.5 + pearl) * ao
    for (let i = 0; i < 3; i++) {
      const k = (inks[a4 + i] * p + inks[b4 + i] * q + inks[e4 + i] * s) / 255, irid = pearl ? 0.6 + 0.4 * Math.sin(nv * 9 + i * 2.1) : 1, gl = (glow[a4 + i] * p + glow[b4 + i] * q + glow[e4 + i] * s) / 255, g = gl * gl * ga * GLOW * yr.light
      img[m3 + i] = k * k * (1 - pearl * 0.5) * (SUN[i] * dif + (SKY[i] * hemi + BOUNCE[i] * (1 - hemi)) * ao) + SUN[i] * sp * 0.22 * irid + SKY[i] * edge * irid + g; hot[m3 + i] = g
    }
  }
  for (let t = clear; t < I.length; t += 3) { // glass: blended over, edges denser than faces
    const ia = I[t], ib = I[t + 1], ie = I[t + 2], a = ia * 3, b = ib * 3, e = ie * 3, a4 = ia * 4, b4 = ib * 4, e4 = ie * 4, ax = V[a], ay = V[a + 1], bx = V[b], by = V[b + 1], cx = V[e], cy = V[e + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!(abs(area) >= 1e-9)) continue
    const X0 = max(0, ceil(min(ax, bx, cx) - 0.5)), X1 = min(W - 1, floor(max(ax, bx, cx) + 0.5)), Y0 = max(0, ceil(min(ay, by, cy) - 0.5)), Y1 = min(H - 1, floor(max(ay, by, cy) + 0.5)), k = 1 / area, wa = 1 / V[a + 2], wb = 1 / V[b + 2], we = 1 / V[e + 2]
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      let p = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, q = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, s = 1 - p - q; if (!(p >= -1e-4 && q >= -1e-4 && s >= -1e-4)) continue
      const z = 1 / (p * wa + q * wb + s * we), m = y * W + x; if (z >= Z[m] || z <= 0) continue; through[m] = 1
      const dx = x - W / 2, dy = y - H / 2; let a0 = f0 * F + r0 * dx - u0 * dy, a1 = f1 * F + r1 * dx - u1 * dy, a2 = f2 * F + r2 * dx - u2 * dy; const l = 1 / sqrt(a0 * a0 + a1 * a1 + a2 * a2); a0 *= l; a1 *= l; a2 *= l
      let nx = N[a] * p + N[b] * q + N[e] * s, ny = N[a + 1] * p + N[b + 1] * q + N[e + 1] * s, nz = N[a + 2] * p + N[b + 2] * q + N[e + 2] * s; const nl = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= nl; ny *= nl; nz *= nl
      const nr = 1 - abs(nx * a0 + ny * a1 + nz * a2), ga = (glow[a4 + 3] * p + glow[b4 + 3] * q + glow[e4 + 3] * s) / 255, o = min(1, 0.75 - 0.65 * (skin[a4] * p + skin[b4] * q + skin[e4] * s) / 255 + pow(max(0, nr), 2.2) * 0.7 + ga * 0.5), hx = L0 - a0, hy = L1 - a1, hz = L2 - a2, sp = pow(max(0, (nx * hx + ny * hy + nz * hz) / (sqrt(hx * hx + hy * hy + hz * hz) || 1)), 90) * 1.6
      for (let i = 0; i < 3; i++) { const g0 = (inks[a4 + i] * p + inks[b4 + i] * q + inks[e4 + i] * s) / 255, g1 = (glow[a4 + i] * p + glow[b4 + i] * q + glow[e4 + i] * s) / 255, g = g1 * g1 * ga * GLOW; img[m * 3 + i] = img[m * 3 + i] * (1 - o) + o * (g0 * g0 * (SUN[i] * 0.22 + SKY[i]) + SKY[i] * nr * nr * nr) + g + SUN[i] * sp * 0.3; hot[m * 3 + i] += g }
    }
  }
  // Glow bleeds: three box blurs at a quarter size, as running sums.
  const qw = W >> 2, qh = H >> 2; let Q = new Float32Array(qw * qh * 3), any = false
  for (let y = 0; y < qh * 4; y++) for (let x = 0; x < qw * 4; x++) { const m = (y * W + x) * 3; if (hot[m] || hot[m + 1] || hot[m + 2]) { any = true; const k = ((y >> 2) * qw + (x >> 2)) * 3; Q[k] += hot[m] / 16; Q[k + 1] += hot[m + 1] / 16; Q[k + 2] += hot[m + 2] / 16 } }
  if (any) for (let pass = 0; pass < 3; pass++) for (const down of [0, 1]) {
    const O = new Float32Array(Q.length), R = 3 + pass * 3, len = down ? qh : qw, step = (down ? qw : 1) * 3, lines = down ? qw : qh, hop = (down ? 1 : qw) * 3
    for (let j = 0; j < lines; j++) for (let i = 0; i < 3; i++) { const o = j * hop + i; let s = 0; for (let k = -R; k <= R; k++) s += Q[o + min(len - 1, max(0, k)) * step]; for (let k = 0; k < len; k++) { O[o + k * step] = s / (2 * R + 1); s += Q[o + min(len - 1, k + R + 1) * step] - Q[o + max(0, k - R) * step] } }
    Q = O
  }
  const [w, h] = size, rgb = new Uint8Array(w * h * 3), cover = new Float32Array(w * h), share = 1 / ss / ss
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, k = (min(qh - 1, (y * ss) >> 2) * qw + min(qw - 1, (x * ss) >> 2)) * 3; let s0 = 0, s1 = 0, s2 = 0
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const m = (y * ss + j) * W + x * ss + i, m3 = m * 3; s0 += aces(img[m3] * 0.85 + Q[k] * 0.8); s1 += aces(img[m3 + 1] * 0.85 + Q[k + 1] * 0.8); s2 += aces(img[m3 + 2] * 0.85 + Q[k + 2] * 0.8); if (T[m] >= 0 || through[m]) cover[o] += share }
    rgb[o * 3] = ENC[s0 * share * 4096 | 0]; rgb[o * 3 + 1] = ENC[s1 * share * 4096 | 0]; rgb[o * 3 + 2] = ENC[s2 * share * 4096 | 0]
  }
  return { width: w, height: h, rgb, cover }
}
