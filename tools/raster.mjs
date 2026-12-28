// Offline renderer: z-buffer, sun shadows, light through soft tissue, glow with bloom. No browser, no GPU.
import { stoneInk } from '../src/gem.js'
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { fineBaker, finish } from '../src/surface/bake.js'
import { softLight } from '../src/parts/goo-light.js'
import { SOFT } from '../src/parts/goo-matter.js'
import { AIR, CALM, WATER, carry, life, pose, rootless, season as year, signal, sway, wander } from '../src/motion.js'

const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const LOOKS = {
  studio: { top: [0.2, 0.19, 0.17], floor: [0.115, 0.1, 0.085], sun: [3, 2.85, 2.6], sky: [0.5, 0.52, 0.56], bounce: [0.2, 0.17, 0.14], glow: 0.9, dir: [-0.5, 0.95, 0.65] },
  night: { top: [0.006, 0.008, 0.02], floor: [0.008, 0.01, 0.016], sun: [0.16, 0.2, 0.34], sky: [0.045, 0.06, 0.12], bounce: [0.01, 0.012, 0.02], glow: 1.5, dir: [0.5, 0.8, -0.6] },
  reef: { top: [0.02, 0.13, 0.19], floor: [0.05, 0.085, 0.085], sun: [1.5, 2.2, 2.3], sky: [0.16, 0.34, 0.42], bounce: [0.08, 0.1, 0.09], glow: 1.4, dir: [-0.25, 1, 0.3] },
}

// Card plants (src/core/cards.js) carry an atlas: their pixels are cut and coloured from it, in the copy that suits their size.
const linear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const uvOf = (m, a, b, e, u, v, q) => [0, 1].map(k => m.uv[a * 2 + k] * u + m.uv[b * 2 + k] * v + m.uv[e * 2 + k] * q)
const tap = (l, A, x, y, k) => { const X = x * l.size - 0.5, Y = y * l.size - 0.5, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, at = (p, r) => A[(Math.min(l.size - 1, Math.max(0, r)) * l.size + Math.min(l.size - 1, Math.max(0, p))) * 4 + k] / 255; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g }
const inCard = (m, a, b, e, u, v, q) => { const [x, y] = uvOf(m, a, b, e, u, v, q), l = m.atlas.levels[m.level ?? 0]; return tap(l, l.ink, x, y, 3) >= 0.5 }
const cardAt = (m, a, b, e, u, v, q) => { const [x, y] = uvOf(m, a, b, e, u, v, q), l = m.atlas.levels[m.level ?? 0], of = (A, k) => tap(l, A, x, y, k); return { ink: [0, 1, 2].map(k => linear(of(l.ink, k))), glow: [0, 1, 2].map(k => linear(of(l.glow, k))), x: of(l.face, 0) * 2 - 1, y: of(l.face, 1) * 2 - 1, ao: of(l.face, 2), gloss: of(l.face, 3) } }
/** Seen from behind, a card's facing is mirrored in the card, not turned round. */
const cardNormal = (m, a, b, e, N, c, ray) => { const P = m.position, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], sub = (p, q) => p.map((x, i) => x - q[i]), p = at(a), T = [0, 1, 2].map(k => m.tangent[a * 4 + k]); let G = norm(cross(sub(at(b), p), sub(at(e), p))); if (dot(G, N) < 0) G = G.map(x => -x); const V = cross(N, T), z = Math.sqrt(Math.max(0, 1 - c.x * c.x - c.y * c.y)); let n = norm([0, 1, 2].map(k => T[k] * c.x + V[k] * c.y + N[k] * z)); if (dot(G, ray) > 0) { const h = 2 * dot(n, G); n = n.map((x, k) => x - h * G[k]) } const off = Math.max(0, dot(n, ray) + 0.15); return norm(n.map((x, k) => x - ray[k] * off)) } // and never away from the eye

/** The parts of a surface that are lit: soft patches, about as the shader has them. */
const patch = p => { const v = Math.sin(p[0] * 2.3 + Math.sin(p[1] * 1.1) * 1.3) * Math.sin(p[1] * 1.7 + 1) + Math.sin(p[2] * 2.1 + p[1] * 0.6) * 0.6, t = Math.min(1, Math.max(0, (v + 0.35) / 0.8)); return 0.08 + 0.92 * t * t * (3 - 2 * t) }
/** Draw one plant. opts: size [w, h], look, yaw, pitch, time, zoom, target [x, y, z] as fractions of the bounds, ss supersampling,
 *  shade shadow map size (400 is plenty for a small tile and much faster), placed vertices you have posed yourself. */
import { hex } from '../src/core/color.js'
/** A look for a planet: its sky, ground and the colour of its star. */
export function planetLook(w) {
  if (w.light) { const sun = hex(w.light.color).map(x => x ** 0.8 * 3 * w.light.power), sky = hex(w.sky), ground = hex(w.ground), dim = Math.max(0, 1 - w.light.power); return { top: sky.map(x => x * 0.55), floor: ground.map(x => x * 0.5), sun, sky: sky.map(x => x * 0.7 + 0.05 * w.light.power + 0.012), bounce: ground.map(x => x * 0.35 * Math.min(1, w.light.power + 0.1)), glow: 0.9 + dim * 0.9, dir: [-0.5, 0.95, 0.65] } }
  const T = w.planet.starTemperature, warm = Math.min(1, Math.max(0, (6500 - T) / 3800)), cool = Math.min(1, Math.max(0, (T - 6500) / 5000)), dim = Math.min(1, Math.max(0, (4200 - T) / 1400))
  const sun = [1 + warm * 0.25 - cool * 0.2, 0.95 - warm * 0.25, 0.88 - warm * 0.5 + cool * 0.25].map(x => x * (3.1 - dim * 1.6)), sky = hex(w.sky), low = hex(w.low), ground = hex(w.ground)
  return { top: sky.map(x => x * 0.55), floor: ground.map(x => x * 0.5), sun, sky: sky.map(x => x * 0.7 + 0.05), bounce: ground.map(x => x * 0.35), glow: 0.9 + dim * 1.4, dir: [-0.5, 0.95, 0.65] }
}
export function render(plant, { size = [480, 560], look = 'studio', yaw = 0.5, pitch = 0.12, time = null, age = 1, when = 1, zoom = 1, target, ss = 2, shade = 1100, placed = null } = {}) {
  const mesh = stoneInk(plant), S = typeof look === 'string' ? LOOKS[look] : look, W = size[0] * ss, H = size[1] * ss, n = mesh.count, who = { ...CALM, ...mesh.genome.genes }, yr = year(when), posed = !(time === null && age === 1 && when === 1), P = placed ?? (posed ? pose(mesh, { time: time ?? 0, age, season: when }) : mesh.position)
  const wears = SOFT.some(k => mesh.genome.genes[k]) ? mesh.genome.genes : null, tall = mesh.height, mirrored = (N, ray) => { const d = 2 * dot(N, ray), r = ray.map((x, i) => x - N[i] * d); return { up: r[1], v: [dot(r, right), dot(r, up), -dot(r, fwd)] } }
  const holes = poseLenses(mesh, who, yr, time, age, posed), lo = [...mesh.min], hi = [...mesh.max]
  for (const h of holes) { const pad = h.r * Math.min(h.discOut, 3.1); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], a === 1 ? Math.max(0, h.p[a] - pad) : h.p[a] - pad); hi[a] = Math.max(hi[a], h.p[a] + pad) } }
  const c = target ? [0, 1, 2].map(a => lo[a] + (hi[a] - lo[a]) * target[a]) : [0, 1, 2].map(a => (lo[a] + hi[a]) / 2)
  const ext = [0, 1, 2].map(a => hi[a] - lo[a]), rad = Math.max(ext[1] / 2 * 1.12, Math.hypot(ext[0], ext[2]) / 2 * 0.98 * size[1] / size[0]) / zoom
  const fwd = norm([-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]), right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd), fov = 0.5, D = rad / Math.tan(fov / 2) * 1.04, eye = c.map((x, i) => x - fwd[i] * D), F = H / 2 / Math.tan(fov / 2)
  const L = norm([0, 1, 2].map(i => right[i] * S.dir[0] + [0, 1, 0][i] * S.dir[1] - fwd[i] * S.dir[2]))
  // Shadow map along L.
  const lx = norm(cross(L, [0.1, 0.2, 1])), ly = cross(L, lx), SR = Math.hypot(mesh.max[0] - mesh.min[0], mesh.max[1] - mesh.min[1], mesh.max[2] - mesh.min[2]) / 2 * 1.5, SM = shade, sm = new Float32Array(SM * SM).fill(-1e9), mid = [0, 1, 2].map(a => (mesh.min[a] + mesh.max[a]) / 2)
  const sp = (x, y, z) => { x -= mid[0]; y -= mid[1]; z -= mid[2]; return [(x * lx[0] + y * lx[1] + z * lx[2]) / SR * SM / 2 + SM / 2, (x * ly[0] + y * ly[1] + z * ly[2]) / SR * SM / 2 + SM / 2, x * L[0] + y * L[1] + z * L[2]] }
  const I = mesh.index, shadow = new Float32Array(n * 3), view = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; shadow.set(sp(x, y, z), i * 3); const d = [x - eye[0], y - eye[1], z - eye[2]], w = dot(d, fwd); view[i * 3] = W / 2 + dot(d, right) / w * F; view[i * 3 + 1] = H / 2 - dot(d, up) / w * F; view[i * 3 + 2] = w }
  const clear0 = mesh.solidCount + (mesh.thinCount ?? I.length - mesh.solidCount), fill = (V, w, h, put, from = 0, to = clear0) => { for (let t = from; t < to; t += 3) {
    const a = I[t], b = I[t + 1], e = I[t + 2]; if (age < 1 && Math.min(mesh.bind[a * 4], mesh.bind[b * 4], mesh.bind[e * 4]) / 65535 * 0.82 > age) continue
    const ax = V[a * 3], ay = V[a * 3 + 1], bx = V[b * 3], by = V[b * 3 + 1], cx = V[e * 3], cy = V[e * 3 + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) continue
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) + 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) + 0.5)), k = 1 / area
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, q = 1 - u - v; if (u >= -1e-4 && v >= -1e-4 && q >= -1e-4 && (!mesh.atlas || inCard(mesh, a, b, e, u, v, q))) put(x, y, t, a, b, e, u, v, q) }
  } }
  fill(shadow, SM, SM, (x, y, t, a, b, e, u, v, q) => { const z = shadow[a * 3 + 2] * u + shadow[b * 3 + 2] * v + shadow[e * 3 + 2] * q, k = y * SM + x; if (z > sm[k]) sm[k] = z })
  const lit = (x, y, z, bias) => { const s = sp(x, y, z); let k = 0; for (const [i, j] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) { const X = Math.round(s[0] + i), Y = Math.round(s[1] + j); k += X < 0 || Y < 0 || X >= SM || Y >= SM || sm[Y * SM + X] < s[2] + bias ? 1 : 0 } return k / 5 }
  const Z = new Float32Array(W * H).fill(1e9), T = new Int32Array(W * H).fill(-1), U = new Float32Array(W * H * 2)
  fill(view, W, H, (x, y, t, a, b, e, u, v, q) => { const z = 1 / (u / view[a * 3 + 2] + v / view[b * 3 + 2] + q / view[e * 3 + 2]), k = y * W + x; if (z < Z[k] && z > 0) { Z[k] = z; T[k] = t; U[k * 2] = u; U[k * 2 + 1] = v } })
  // A plant that wears a fine surface: its relief bends the normal, and its colour, gloss and light come from the same height.
  const fine = fineBaker(mesh, { size: 512 }), relief = (s, a, b, e, N) => { const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], o = at(a), E = at(b).map((v, i) => v - o[i]), F2 = at(e).map((v, i) => v - o[i]), G = cross(E, F2), g2 = dot(G, G); if (g2 < 1e-22) return N; const A = s.corner(a), e1 = dot(s.slope, s.corner(b).map((v, i) => v - A[i])), e2 = dot(s.slope, s.corner(e).map((v, i) => v - A[i])), p = cross(F2, G), q = cross(G, E); return norm(N.map((v, i) => v - (e1 * p[i] + e2 * q[i]) / g2)) }
  const img = new Float32Array(W * H * 3), hot = new Float32Array(W * H * 3), bias = SR / SM * 5
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, ray = norm([0, 1, 2].map(i => fwd[i] * F + right[i] * (x - W / 2) - up[i] * (y - H / 2))); let col, t = T[k]
    if (t < 0) {
      const g = ray[1] < -1e-3 ? (0 - eye[1]) / ray[1] : -1; col = S.top.map(v => v * (0.75 + 0.5 * (1 - y / H)))
      if (g > 0) { const p = eye.map((v, i) => v + ray[i] * g), far = Math.min(1, Math.hypot(p[0] - mid[0], p[2] - mid[2]) / (rad * 5)), s = 0.45 + 0.55 * lit(...p, bias); col = col.map((v, i) => v * far + S.floor[i] * 1.5 * s * (1 - far)) }
    } else {
      const a = I[t], b = I[t + 1], e = I[t + 2], z = Z[k], u = U[k * 2] * z / view[a * 3 + 2], v = U[k * 2 + 1] * z / view[b * 3 + 2], q = 1 - u - v, m = (A, w, j, d = 255) => (A[a * w + j] * u + A[b * w + j] * v + A[e * w + j] * q) / d
      const card = mesh.atlas && cardAt(mesh, a, b, e, u, v, q, view[a * 3 + 2] / F); let N = norm([m(mesh.normal, 3, 0, 1), m(mesh.normal, 3, 1, 1), m(mesh.normal, 3, 2, 1)]); const p = eye.map((w, i) => w + ray[i] * z / dot(ray, fwd)); if (card) N = cardNormal(mesh, a, b, e, N, card, ray); else if (dot(N, ray) > 0.05 && t >= mesh.solidCount) N = N.map(w => -w)
      const S1 = fine && fine(a, b, e, u, v, q, z / F), N0 = N; if (S1) N = relief(S1, a, b, e, N)
      let raw = card ? card.ink : [0, 1, 2].map(j => m(mesh.ink, 4, j) ** 2)
      if (wears && !card) raw = softLight(wears, { c: raw, facing: Math.max(0, -dot(N, ray)), gloss: m(mesh.skin, 4, 1), soft: m(mesh.skin, 4, 0), ...mirrored(N, ray), q: p.map(x => x / tall), t: time ?? 0 }).c
      const grey = raw[0] * 0.3 + raw[1] * 0.55 + raw[2] * 0.15, c4 = raw.map((w, j) => grey * [1.1, 1, 0.84][j] * 0.8 + (w - grey * [1.1, 1, 0.84][j] * 0.8) * yr.life), ao0 = card ? card.ao : m(mesh.ink, 4, 3), soft0 = m(mesh.skin, 4, 0), gloss0 = card ? card.gloss : m(mesh.skin, 4, 1), pearl = m(mesh.skin, 4, 2), F1 = S1 && finish(S1.recipe, S1, { rgb: c4, rough: 0.82 - 0.66 * gloss0, up: N0[1], glow: mesh.vein, where: patch(S1.at) }, S1.strength), c3 = F1 ? F1.rgb : c4, ao = F1 ? ao0 * F1.ao : ao0, soft = F1 ? Math.max(soft0, S1.recipe.clear * 0.8 * Math.min(1, S1.strength)) : soft0, gloss = F1 ? Math.max(0, Math.min(1, (0.82 - F1.rough) / 0.7)) : gloss0, ga = card ? 1 : m(mesh.glow, 4, 3), wave = time === null || !ga ? 1 : signal(m(mesh.bind, 4, 0, 65535), m(mesh.skin, 4, 3), mesh.bind[a * 4 + 3] / 65535, time, who), gc = card ? card.glow : [0, 1, 2].map(j => m(mesh.glow, 4, j) ** 2)
      const nl = dot(N, L), sh = lit(p[0] + N[0] * bias, p[1] + N[1] * bias, p[2] + N[2] * bias, bias * 0.4), nv = Math.max(0, -dot(N, ray)), fr = (1 - nv) ** 4, h = norm(L.map((w, i) => w - ray[i])), sp2 = Math.pow(Math.max(0, dot(N, h)), 8 + gloss * 120) * gloss * (0.6 + gloss * 2) * sh, hemi = 0.5 + 0.5 * N[1], back = Math.max(0, -nl) * 0.55 + Math.max(0, dot(ray, L)) ** 3 * 0.5
      col = c3.map((w, i) => { const irid = pearl ? 0.6 + 0.4 * Math.sin(nv * 9 + i * 2.1) : 1, dif = Math.max(0, nl * (1 - soft * 0.35) + soft * 0.35) * sh + soft * back * (0.35 + 0.65 * sh); return w * (1 - pearl * 0.5) * (S.sun[i] * dif / 3.14 * 1.25 + (S.sky[i] * hemi + S.bounce[i] * (1 - hemi)) * ao) + S.sun[i] * sp2 * 0.22 * irid + S.sky[i] * fr * (0.35 + soft * 0.5 + pearl) * ao * irid })
      for (let i = 0; i < 3; i++) { const g = (gc[i] * ga * wave * (F1 ? 1 + (S1.h * 0.5 + S1.l * 1.2 - 0.7) * 0.85 * Math.min(1, S1.strength) : 1) + (F1 ? F1.light[i] : 0)) * S.glow * yr.light; col[i] += g; hot[k * 3 + i] = g }
    }
    if (S.air) col = S.air(col, t < 0 ? null : eye.map((v, i) => v + ray[i] * Z[k] / dot(ray, fwd)), ray, Z[k]) // a look may paint its own sky (no point: nothing was hit) and haze what is far
    img.set(col, k * 3)
  }
  // Glass: blended over, no sorting, edges denser than faces.
  const through = new Uint8Array(W * H)
  if (clear0 < I.length) fill(view, W, H, (x, y, t, a, b, e, u, v, q) => {
    const z = 1 / (u / view[a * 3 + 2] + v / view[b * 3 + 2] + q / view[e * 3 + 2]), k = y * W + x; if (z >= Z[k] || z <= 0) return; through[k] = 1
    const m = (A, w, j, d = 255) => (A[a * w + j] * u + A[b * w + j] * v + A[e * w + j] * q) / d, N = norm([0, 1, 2].map(j => m(mesh.normal, 3, j, 1))), ray = norm([0, 1, 2].map(i => fwd[i] * F + right[i] * (x - W / 2) - up[i] * (y - H / 2))), nv = Math.abs(dot(N, ray)), r = 1 - nv, ga = m(mesh.glow, 4, 3), o = Math.min(1, 0.75 - 0.65 * m(mesh.skin, 4, 0) + r ** 2.2 * 0.7 + ga * 0.5), sp = Math.pow(Math.max(0, dot(N, norm(L.map((w, i) => w - ray[i])))), 90) * 1.6
    let worn = null; if (wears) { const flip = dot(N, ray) > 0, M = flip ? N.map(x => -x) : N, P2 = eye.map((x, i) => x + ray[i] * z / dot(ray, fwd)); worn = softLight(wears, { c: [0, 1, 2].map(j => m(mesh.ink, 4, j) ** 2), facing: nv, gloss: m(mesh.skin, 4, 1), soft: m(mesh.skin, 4, 0), ...mirrored(M, ray), q: P2.map(x => x / tall), t: time ?? 0, glass: true, ao: m(mesh.ink, 4, 3) }); if (worn.alpha === null) worn = null; else { if (worn.front && flip) return; const l = Math.max(0, dot(M, L)) * 0.22 + 0.16, w = Math.min(1, worn.alpha + (worn.fades ? 0 : ga * 0.4)); for (let i = 0; i < 3; i++) { const g = m(mesh.glow, 4, i) ** 2 * ga * S.glow * (worn.fades ? w : 1); img[k * 3 + i] = img[k * 3 + i] * (1 - w) + w * (worn.c[i] * (S.sun[i] * l + S.sky[i] * 0.75)) + g; hot[k * 3 + i] += g } return } }
    for (let i = 0; i < 3; i++) { const c = m(mesh.ink, 4, i) ** 2, g = m(mesh.glow, 4, i) ** 2 * ga * S.glow; img[k * 3 + i] = img[k * 3 + i] * (1 - o) + o * (c * (S.sun[i] * 0.22 + S.sky[i]) + S.sky[i] * r ** 3) + g + S.sun[i] * sp * 0.3; hot[k * 3 + i] += g }
  }, clear0, I.length)
  // Gravitational lenses, photon rings and accretion discs (matches src/three/lens.js 4-layer stack).
  if (holes.length) renderLenses(holes, img, hot, Z, W, H, eye, fwd, right, up, F, S, yr, time ?? 0)
  // Glow bleeds: three box blurs at a quarter size.
  const qw = W >> 2, qh = H >> 2; let B = new Float32Array(qw * qh * 3); for (let y = 0; y < qh * 4; y++) for (let x = 0; x < qw * 4; x++) for (let i = 0; i < 3; i++) B[((y >> 2) * qw + (x >> 2)) * 3 + i] += hot[(y * W + x) * 3 + i] / 16
  for (let pass = 0; pass < 3; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(B.length), r = 3 + pass * 3; for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) for (let i = 0; i < 3; i++) { let s = 0; for (let j = -r; j <= r; j++) { const X = Math.min(qw - 1, Math.max(0, x + dx * j)), Y = Math.min(qh - 1, Math.max(0, y + dy * j)); s += B[(Y * qw + X) * 3 + i] } o[(y * qw + x) * 3 + i] = s / (2 * r + 1) } B = o }
  const out = new Uint8Array(size[0] * size[1] * 3), aces = x => Math.min(1, Math.max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))), enc = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) for (let i = 0; i < 3; i++) { let s = 0; for (let j = 0; j < ss; j++) for (let l = 0; l < ss; l++) s += aces(img[((y * ss + j) * W + x * ss + l) * 3 + i] * 0.85 + B[(Math.min(qh - 1, (y * ss) >> 2) * qw + Math.min(qw - 1, (x * ss) >> 2)) * 3 + i] * 0.8); out[(y * size[0] + x) * 3 + i] = enc(s / ss / ss) * 255 }
  const cover = new Float32Array(size[0] * size[1]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (T[y * W + x] >= 0 || through[y * W + x]) cover[Math.floor(y / ss) * size[0] + Math.floor(x / ss)] += 1 / ss / ss
  return { width: size[0], height: size[1], rgb: out, cover }
}

const PI = Math.PI, B_CRIT = 2.5980762, SIN_01 = Math.sin(0.1)
const cl = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const smoothstep = (a, b, x) => { const t = cl((x - a) / Math.max(1e-5, b - a)); return t * t * (3 - 2 * t) }
const fract = x => x - Math.floor(x)
const safeNorm = (v, fb) => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-5 ? [v[0] / l, v[1] / l, v[2] / l] : fb }
const turn = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d] }

const hash2 = (px, py) => {
  const qx = fract(px * 0.1031), qy = fract(py * 0.1031), qz = qx
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33)
  return fract((qx + d + qy + d) * (qz + d))
}
const vNoise = (px, py) => {
  const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1)
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy
}
function discSpectrum(localHeat, baseTemp, beta, tint, out) {
  const T = cl((0.06 + 0.62 * baseTemp) + localHeat * (0.42 + 0.46 * baseTemp) + beta * 0.45, 0, 1.35)
  const s1 = smoothstep(0, 0.28, T), s2 = smoothstep(0.24, 0.58, T), s3 = smoothstep(0.54, 0.92, T), s4 = smoothstep(0.86, 1.28, T)
  const r1 = 0.42 + 0.58 * s1, g1 = 0.014 + 0.126 * s1, b1 = 0.008 + 0.01 * s1
  const r2 = r1 + (1.0 - r1) * s2, g2 = g1 + (0.56 - g1) * s2, b2 = b1 + (0.15 - b1) * s2
  const r3 = r2 + (1.0 - r2) * s3, g3 = g2 + (0.94 - g2) * s3, b3 = b2 + (0.84 - b2) * s3
  const br = r3 + (0.52 - r3) * s4, bg = g3 + (0.84 - g3) * s4, bb = b3 + (1.0 - b3) * s4
  const sat = Math.max(tint[0], tint[1], tint[2]) - Math.min(tint[0], tint[1], tint[2])
  const k = smoothstep(0.04, 0.28, sat)
  if (k <= 0) { out[0] = br; out[1] = bg; out[2] = bb; return }
  const lum = Math.max(0.05, br * 0.28 + bg * 0.58 + bb * 0.14), w = smoothstep(0.7, 1.25, T)
  const dr = tint[0] * lum * 1.45, dg = tint[1] * lum * 1.45, db = tint[2] * lum * 1.45
  const hr = br * 0.65 + tint[0] * 0.45, hg = bg * 0.65 + tint[1] * 0.45, hb = bb * 0.65 + tint[2] * 0.45
  out[0] = br + (dr + (hr - dr) * w - br) * k
  out[1] = bg + (dg + (hg - dg) * w - bg) * k
  out[2] = bb + (db + (hb - db) * w - bb) * k
}
function accretionPlasma(rNorm, az, sideBeta, baseTemp, spin, discOut, tint, seed, rIn, tAnim, out) {
  const rSafe = Math.max(0.68, rNorm), radial = Math.log(rSafe), spinSign = spin < 0 ? -1 : 1
  const theta = az - tAnim * spin * 1.55 * (rSafe ** -1.35) + radial * 4.1 * spinSign + seed
  const fx = Math.cos(theta), fy = Math.sin(theta)
  const n1 = vNoise(fx * 2.6 + radial * 5.8, fy * 2.6 + seed)
  const n2 = vNoise(fx * 5.8 + radial * 15.0, fy * 5.8 + seed * 1.73)
  const n3 = vNoise(fx * 13.0 + radial * 34.0, fy * 13.0 + seed * 2.41)
  const turb = n1 * 0.5 + n2 * 0.33 + n3 * 0.17, ripple = radial + (turb - 0.5) * 0.13
  const bands = (Math.sin(ripple * 22.0) * 0.5 + 0.5) * 0.55 + (Math.sin(ripple * 54.0 + n2 * 2.6) * 0.5 + 0.5) * 0.35 + 0.28
  const edge = smoothstep(rIn, rIn + 0.22, rNorm) * (1 - smoothstep(discOut * 0.5, discOut, rNorm))
  const localHeat = Math.min(1.25, 1 / (rSafe ** 0.85))
  const vOrb = Math.sqrt(0.46 / Math.max(0.45, rSafe * B_CRIT - 1.0))
  const beta = cl(sideBeta * vOrb, -0.62, 0.62), beam = Math.max(1e-5, 1 + beta) ** 2.4
  discSpectrum(localHeat, baseTemp, beta, tint, out)
  const glow = localHeat * localHeat * beam * bands * (turb * turb * 2.3 + 0.32) * 2.55
  out[0] *= glow; out[1] *= glow; out[2] *= glow
  out[3] = cl(edge * (turb * 0.52 + 0.4) * (localHeat * 0.85 + 0.3), 0, 0.86)
}
function poseLenses(mesh, who, yr, time, age, posed) {
  if (!mesh.lenses?.length) return []
  const env = mesh.water ? WATER : AIR, t0 = time ?? 0, free = rootless(who)
  const still = age === 1 && yr.open === 1 && !who.breath && !who.beat && !who.wave && !who.throb
  const out = []
  for (const h of mesh.lenses) {
    let p = h.p, ax = safeNorm(h.axis ?? [0, 1, 0], [0, 1, 0]), r = h.r
    if (posed) {
      const bd = h.bind ?? [0, 0, 0, 0], flex = bd[0], ph0 = bd[1], amp = bd[2], ph = bd[3], al = h.along ?? 0
      const pv = h.pivot ?? [p[0], p[1], p[2], 1], pa = safeNorm(h.pivAxis ?? [0, 1, 0], [0, 1, 0]), part = pv[3] >= 0 ? 1 : 0
      const rw = h.ride?.[3] ?? 0
      const ride = Math.abs(rw) > 0 ? { side: h.ride.slice(0, 3), tall: h.rise.slice(0, 3), stem: rw > 0, flex: Math.max(0, Math.abs(rw) - 0.01), beat: h.rise[3] } : null
      r *= smoothstep(flex * 0.82, flex * 0.82 + 0.18, age * (1 + 1e-4))
      if (!still) p = life(p, pv, pa, part, flex, ph0, al, t0, who, { age, open: yr.open }, ride)
      const d = sway(p, flex, ph0, amp * mesh.reach * age, al, ph, t0, mesh.height, env, who, pa)
      p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]
      if (free && mesh.body) {
        const B = mesh.body
        p = carry(p, al, t0, who, B.c, B.r, B.s, true)
        const late = t0 - al * (who.roll > 0 ? 0.16 : 1.1), w = wander(late, who, B.r, B.s)
        if (who.spin) ax = turn(ax, [0, 1, 0], who.spin * 2.4 * (t0 - al * 0.35))
        ax = safeNorm(turn(ax, w.axis, w.angle), [0, 1, 0])
      }
    }
    if (r > 1e-5) out.push({ p, r, axis: ax, heat: h.heat ?? 0.55, spin: h.spin ?? 1, tint: h.tint ?? [1, 1, 1], discOut: h.discOut ?? 3.4, seed: h.seed ?? 0 })
  }
  return out
}
function renderLenses(holes, img, hot, Z, W, H, eye, fwd, right, up, F, S, yr, tAnim) {
  const ordered = holes.map(h => {
    const toC = [h.p[0] - eye[0], h.p[1] - eye[1], h.p[2] - eye[2]]
    return { h, toC, wC: dot(toC, fwd) }
  }).filter(e => e.wC > e.h.r * 0.5).sort((a, b) => b.wC - a.wC)
  if (!ordered.length) return

  const gain = (1 + ((S.glow ?? 1) - 1) * 0.45) * Math.max(yr.light, 0.25)
  const spec = new Float64Array(3), p1 = new Float64Array(4), p2 = new Float64Array(4), pd = new Float64Array(4)
  const bloomCap = x => x > 0 ? x / (1 + x * 0.5) * 0.22 : 0

  for (const { h, toC, wC } of ordered) {
    const { p: C, r, axis: N, heat, spin, tint, discOut, seed } = h
    const pxPerR = r / wC * F, cx = W / 2 + dot(toC, right) / wC * F, cy = H / 2 - dot(toC, up) / wC * F
    const wMin = Math.max(wC * 0.25, wC - discOut * r)
    const radPx = Math.ceil(Math.max(discOut * 1.25, 4.2) * r / wMin * F) + 2
    const x0 = Math.max(0, Math.floor(cx - radPx)), x1 = Math.min(W - 1, Math.ceil(cx + radPx))
    const y0 = Math.max(0, Math.floor(cy - radPx)), y1 = Math.min(H - 1, Math.ceil(cy + radPx))
    if (x0 > x1 || y0 > y1) continue

    const bw = x1 - x0 + 1, bh = y1 - y0 + 1
    const snapImg = new Float32Array(bw * bh * 3), snapHot = new Float32Array(bw * bh * 3)
    for (let y = y0; y <= y1; y++) {
      const src = (y * W + x0) * 3, dst = (y - y0) * bw * 3, len = bw * 3
      snapImg.set(img.subarray(src, src + len), dst)
      snapHot.set(hot.subarray(src, src + len), dst)
    }

    const V = safeNorm([-toC[0], -toC[1], -toC[2]], [0, 0, 1])
    const ref = Math.abs(N[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0]
    const T = safeNorm(cross(ref, N), [1, 0, 0]), B = safeNorm(cross(N, T), [0, 0, 1])
    const dotVN = dot(V, N), hemi = dotVN >= 0 ? 1 : -1, absVN = Math.abs(dotVN)
    const s = cl(absVN, 0.03, 0.996), c = Math.sqrt(Math.max(1e-6, 1 - s * s))
    const U = safeNorm([N[0] * hemi - V[0] * absVN, N[1] * hemi - V[1] * absVN, N[2] * hemi - V[2] * absVN], T)
    const R = safeNorm(cross(U, V), B)
    const spinSign = spin < 0 ? -1 : 1, minU = 1 / Math.max(1e-5, discOut * B_CRIT)
    const rOcc2 = (0.96 * r) ** 2, toCdotN = dot(toC, N), invR = 1 / Math.max(1e-5, r), invPxPerR = 1 / Math.max(1e-5, pxPerR)

    for (let y = y0; y <= y1; y++) {
      const dyOff = y - H / 2, lyBill = (y - cy) * invPxPerR
      const rbx = fwd[0] * F - up[0] * dyOff, rby = fwd[1] * F - up[1] * dyOff, rbz = fwd[2] * F - up[2] * dyOff
      for (let x = x0; x <= x1; x++) {
        const dxOff = x - W / 2
        const rux = rbx + right[0] * dxOff, ruy = rby + right[1] * dxOff, ruz = rbz + right[2] * dxOff
        const rl = Math.hypot(rux, ruy, ruz) || 1
        const rx = rux / rl, ry = ruy / rl, rz = ruz / rl
        const rayFwd = rx * fwd[0] + ry * fwd[1] + rz * fwd[2]
        const tClosest = toC[0] * rx + toC[1] * ry + toC[2] * rz
        const clx = rx * tClosest - toC[0], cly = ry * tClosest - toC[1], clz = rz * tClosest - toC[2]
        const b2 = clx * clx + cly * cly + clz * clz, bLen = Math.sqrt(b2), bNorm = bLen * invR
        const localR = Math.hypot((x - cx) * invPxPerR, lyBill), k = y * W + x, k3 = k * 3

        // Layer 1: Optical gravitational lens billboard + pure-black event horizon.
        if (localR < 3.15 && wC < Z[k]) {
          const softEdge = 1 - smoothstep(2.85, 3.15, localR), horizon = smoothstep(0.982, 1.014, bNorm)
          let lr = 0, lg = 0, lb = 0, hr = 0, hg = 0, hb = 0
          if (horizon > 0) {
            const taper = 1 - smoothstep(1.5, 2.98, bNorm), pull = 1.52 / Math.max(1e-5, bNorm * bNorm + 0.26) * taper
            const dpx = cl(x - cx, -0.45 * W, 0.45 * W), dpy = cl(y - cy, -0.45 * H, 0.45 * H)
            const sx = cl(x - dpx * pull - x0, 0, bw - 1), sy = cl(y - dpy * pull - y0, 0, bh - 1)
            const ix0 = Math.floor(sx), iy0 = Math.floor(sy), ix1 = Math.min(bw - 1, ix0 + 1), iy1 = Math.min(bh - 1, iy0 + 1)
            const fx = sx - ix0, fy = sy - iy0, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy
            const i00 = (iy0 * bw + ix0) * 3, i10 = (iy0 * bw + ix1) * 3, i01 = (iy1 * bw + ix0) * 3, i11 = (iy1 * bw + ix1) * 3
            const boost = (1 + Math.exp(-Math.abs(bNorm - 1.04) * 13.0) * 0.6) * horizon
            lr = (snapImg[i00] * w00 + snapImg[i10] * w10 + snapImg[i01] * w01 + snapImg[i11] * w11) * boost
            lg = (snapImg[i00 + 1] * w00 + snapImg[i10 + 1] * w10 + snapImg[i01 + 1] * w01 + snapImg[i11 + 1] * w11) * boost
            lb = (snapImg[i00 + 2] * w00 + snapImg[i10 + 2] * w10 + snapImg[i01 + 2] * w01 + snapImg[i11 + 2] * w11) * boost
            hr = (snapHot[i00] * w00 + snapHot[i10] * w10 + snapHot[i01] * w01 + snapHot[i11] * w11) * boost
            hg = (snapHot[i00 + 1] * w00 + snapHot[i10 + 1] * w10 + snapHot[i01 + 1] * w01 + snapHot[i11 + 1] * w11) * boost
            hb = (snapHot[i00 + 2] * w00 + snapHot[i10 + 2] * w10 + snapHot[i01 + 2] * w01 + snapHot[i11 + 2] * w11) * boost
          }
          const keep = 1 - softEdge
          img[k3] = img[k3] * keep + lr * softEdge
          img[k3 + 1] = img[k3 + 1] * keep + lg * softEdge
          img[k3 + 2] = img[k3 + 2] * keep + lb * softEdge
          hot[k3] = hot[k3] * keep + hr * softEdge
          hot[k3 + 1] = hot[k3 + 1] * keep + hg * softEdge
          hot[k3 + 2] = hot[k3 + 2] * keep + hb * softEdge
        }

        // Layer 2: Photon ring + Verlet Schwarzschild null-geodesic upper & lower lensed arcs.
        if (localR < 4.1 && bNorm < 4.02 && wC < Z[k]) {
          const dxD = bLen > 1e-5 ? clx / bLen : R[0], dyD = bLen > 1e-5 ? cly / bLen : R[1], dzD = bLen > 1e-5 ? clz / bLen : R[2]
          const dirX = dxD * R[0] + dyD * R[1] + dzD * R[2], dirY = dxD * U[0] + dyD * U[1] + dzD * U[2]
          const sideBeta = -hemi * spinSign * dirX * c, ringDist = Math.abs(bNorm - 1.012)
          const dopplerRing = cl(0.86 + sideBeta * 0.58, 0.38, 1.65)
          const ringAmt = dopplerRing * (Math.exp(-ringDist * 44.0) * 2.05 * smoothstep(0.978, 1.006, bNorm) + Math.exp(-ringDist * 10.0) * 0.32 * smoothstep(0.985, 1.04, bNorm))
          discSpectrum(0.95, heat, sideBeta * 0.45, tint, spec)
          let ar = spec[0] * ringAmt, ag = spec[1] * ringAmt, ab = spec[2] * ringAmt

          const bRs = bNorm * B_CRIT
          if (bRs > 2.5 && bRs < 10.6) {
            const crossing = Math.atan2(s, -c * dirY), c2 = crossing + PI
            let prev = -SIN_01 / Math.max(0.1, bRs), u = 0, ang = 0, hit1 = 0, hit2 = 0
            for (let step = 0; step < 68; step++) {
              const nextU = u * 2 - prev + 0.01 * u * (u * 1.5 - 1), nextAng = ang + 0.1
              if (crossing >= ang && crossing < nextAng) hit1 = u + (nextU - u) * ((crossing - ang) * 10)
              if (c2 >= ang && c2 < nextAng) hit2 = u + (nextU - u) * ((c2 - ang) * 10)
              if (nextU <= 0 || nextU >= 1) break
              prev = u; u = nextU; ang = nextAng
            }
            if ((hit1 > minU && hit1 < 0.62) || (hit2 > minU && hit2 < 0.62)) {
              const cc = Math.cos(crossing), sc = Math.sin(crossing)
              const q1x = V[0] * cc + dxD * sc, q1y = V[1] * cc + dyD * sc, q1z = V[2] * cc + dzD * sc
              const az1 = Math.atan2(q1x * B[0] + q1y * B[1] + q1z * B[2], q1x * T[0] + q1y * T[1] + q1z * T[2])
              const arcFade = smoothstep(0.985, 1.015, bNorm), outMask = 1 - smoothstep(2.65, 3.55, bNorm)
              if (hit1 > minU && hit1 < 0.62) {
                accretionPlasma(1 / Math.max(1e-5, hit1 * B_CRIT), az1, sideBeta, heat, spin, discOut, tint, seed, 0.64, tAnim, p1)
                const w1 = p1[3] * smoothstep(-0.14, 0.16, dirY) * outMask * (2.35 - 1.35 * smoothstep(2.05, 2.75, bNorm)) * arcFade
                ar += p1[0] * w1; ag += p1[1] * w1; ab += p1[2] * w1
              }
              if (hit2 > minU && hit2 < 0.62) {
                accretionPlasma(1 / Math.max(1e-5, hit2 * B_CRIT), az1 + PI, sideBeta, heat, spin, discOut, tint, seed, 0.64, tAnim, p2)
                const w2 = p2[3] * outMask * (2.55 - 1.2 * smoothstep(-0.18, 0.22, dirY)) * arcFade
                ar += p2[0] * w2; ag += p2[1] * w2; ab += p2[2] * w2
              }
            }
          }
          const f = (1 - smoothstep(3.55, 4.02, bNorm)) * (1 - smoothstep(3.7, 4.1, localR)) * gain
          ar *= f; ag *= f; ab *= f
          img[k3] += ar; img[k3 + 1] += ag; img[k3 + 2] += ab
          hot[k3] += bloomCap(ar); hot[k3 + 1] += bloomCap(ag); hot[k3 + 2] += bloomCap(ab)
        }

        // Layer 3: Event horizon depth occluder sphere (0.96 r).
        if (b2 < rOcc2) {
          const tSphere = tClosest - Math.sqrt(rOcc2 - b2)
          if (tSphere > 0) { const wSphere = tSphere * rayFwd; if (wSphere < Z[k]) Z[k] = wSphere }
        }

        // Layer 4: 3D tilted flat accretion disc with Doppler beaming and smooth handoff into Layer 2.
        const denom = rx * N[0] + ry * N[1] + rz * N[2]
        if (Math.abs(denom) > 1e-6) {
          const tDisc = toCdotN / denom
          if (tDisc > 0) {
            const wDisc = tDisc * rayFwd
            if (wDisc < Z[k]) {
              const px = eye[0] + rx * tDisc - C[0], py = eye[1] + ry * tDisc - C[1], pz = eye[2] + rz * tDisc - C[2]
              const rLen = Math.hypot(px, py, pz), rNorm = rLen * invR
              if (rNorm >= 1.04 && rNorm <= discOut) {
                const pxD = px * T[0] + py * T[1] + pz * T[2], pyD = px * B[0] + py * B[1] + pz * B[2]
                const invLen = 1 / Math.max(1e-5, rLen), cosA = pxD * invLen, sinA = pyD * invLen
                const vx = (-sinA * T[0] + cosA * B[0]) * spinSign, vy = (-sinA * T[1] + cosA * B[1]) * spinSign, vz = (-sinA * T[2] + cosA * B[2]) * spinSign
                const sideBeta = -(vx * rx + vy * ry + vz * rz), az = Math.atan2(pyD, pxD)
                accretionPlasma(rNorm, az, sideBeta, heat, spin, discOut, tint, seed, 1.02, tAnim, pd)
                const zRel = (px * V[0] + py * V[1] + pz * V[2]) * invR
                const f0 = smoothstep(2.65, 3.55, bNorm), farHandOff = f0 + (1 - f0) * smoothstep(-0.22, 0.16, zRel)
                const a = pd[3] * farHandOff
                if (a > 1e-5) {
                  const dr = pd[0] * gain, dg = pd[1] * gain, db = pd[2] * gain, keep = 1 - a
                  img[k3] = img[k3] * keep + dr * a
                  img[k3 + 1] = img[k3 + 1] * keep + dg * a
                  img[k3 + 2] = img[k3 + 2] * keep + db * a
                  hot[k3] = hot[k3] * keep + bloomCap(dr * a)
                  hot[k3 + 1] = hot[k3 + 1] * keep + bloomCap(dg * a)
                  hot[k3 + 2] = hot[k3 + 2] * keep + bloomCap(db * a)
                }
              }
            }
          }
        }
      }
    }
  }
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
