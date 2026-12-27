// The kit the soft families are grown with (src/families/goo.js): melted bodies, bells, bags, folds, lamps, sheets of string.
// The single drips, strings and pools are in goo-parts.js, the colours in goo-matter.js.
import { add, clamp, cross, curve, dist, dot, frame, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { implicit } from '../core/implicit.js'
import { fbm, noise } from '../core/noise.js'
import { surface, tube, turned } from '../core/shapes.js'
import { BALL, BALL4, PAINTS } from './goo-parts.js'

export const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const at2 = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r]
/** How far a spot sways: none at the foot. */
export const swayAt = (H, most = 0.6) => p => most * clamp(p[1] / H) ** 1.4
/** A limb for flesh(): a smooth line through points, radius r(t), sway flex(p, t), rhythm. */
export function chain(points, r, { n = 8, flex = () => 0, phase = 0 } = {}) {
  const pts = points.length > 2 ? curve(points, n) : Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map(k => mix(points[0][k], points[points.length - 1][k], i / n)))
  return { nodes: pts.map((p, i) => ({ p, r: Math.max(1e-4, typeof r === 'function' ? r(i / n) : r), flex: flex(p, i / n), phase, t: i / n })), dir: norm(sub(pts[1], pts[0])) }
}
/** A ball for flesh(). */
export const lump = (p, r, flex = 0, phase = 0) => ({ nodes: [{ p, r, flex, phase, t: 0 }, { p: [p[0], p[1] + r * 0.02, p[2]], r, flex, phase, t: 1 }], dir: [0, 1, 0] })
/**
 * limbField() of src/core/implicit.js, the same law, laid out for hundreds of limbs: numbers in one flat array, and the limbs near a spot
 * looked up once for each small box of space instead of once for each point.
 */
function field(limbs, blend, shape, cut, box) {
  const S = [], F = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const l of limbs) for (let i = 0; i < l.nodes.length; i++) {
    const b = l.nodes[i], a = l.nodes[i - 1]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.p[k] - b.r); hi[k] = Math.max(hi[k], b.p[k] + b.r) } if (!a) continue
    const x = b.p[0] - a.p[0], y = b.p[1] - a.p[1], z = b.p[2] - a.p[2], q = x * x + y * y + z * z || 1e-9
    S.push(a.p[0], a.p[1], a.p[2], x, y, z, 1 / q, a.r, b.r - a.r, blend * (a.r + b.r) * 0.5, a.p[0] + x / 2, a.p[1] + y / 2, a.p[2] + z / 2, Math.sqrt(q) / 2 + Math.max(a.r, b.r)); F.push(a, b)
  }
  const A = Float64Array.from(S), W = 14, N = A.length / W; if (cut) lo[1] = Math.max(lo[1], 0)
  const gather = (x, y, z, R) => { const o = []; for (let i = 0; i < N; i++) { const j = i * W, u = A[j + 10] - x, v = A[j + 11] - y, w = A[j + 12] - z, r = R + A[j + 13]; if (u * u + v * v + w * w < r * r) o.push(j) } return o }
  let T = 0; const one = (j, x, y, z) => { const px = x - A[j], py = y - A[j + 1], pz = z - A[j + 2], dx = A[j + 3], dy = A[j + 4], dz = A[j + 5]; let t = (px * dx + py * dy + pz * dz) * A[j + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; T = t; const u = px - dx * t, v = py - dy * t, w = pz - dz * t; return Math.sqrt(u * u + v * v + w * w) - A[j + 7] - A[j + 8] * t }
  const rooms = new Map(), big = Math.max(...F.map(q => q.r)), at = v => Math.floor(v / box)
  return {
    min: lo, max: hi,
    near(X, Y, Z, R) {
      const L = Int32Array.from(gather(X, Y, Z, R)), n = L.length; if (!n) return null
      return (x, y, z) => { let d = 1e3; for (let i = 0; i < n; i++) { const j = L[i], e = one(j, x, y, z), k = A[j + 9], g = d - e; if (g >= k) d = e; else if (g > -k) { const h = (k - (g < 0 ? -g : g)) / k; d = (g > 0 ? e : d) - h * h * k * 0.25 } } if (shape) d = shape(d, x, y, z); return cut && d < -y ? -y : d }
    },
    where(x, y, z) {
      const i = at(x), j = at(y), k = at(z), key = (i + 512) * 1048576 + (j + 512) * 1024 + k + 512; let L = rooms.get(key); if (!L) { L = gather((i + 0.5) * box, (j + 0.5) * box, (k + 0.5) * box, box * 0.87 + big * 1.2); if (!L.length) L = gather(x, y, z, 1e9); rooms.set(key, L) }
      let best = 1e9; const E = [], U = []; for (const s of L) { const e = one(s, x, y, z); E.push(e); U.push(T); if (e < best) best = e }
      const o = { t: 0, r: 0, flex: 0, phase: 0, d: best, axis: [0, 0, 0] }; let sum = 0
      for (let q = 0; q < L.length; q++) { const s = L[q], ra = A[s + 7]; if (E[q] >= best + ra * 0.8 && E[q] > best) continue; const w = Math.exp(-(E[q] - best) / (ra * 0.22 + 1e-9)); if (w < 0.02) continue; const a = F[s / W * 2], b = F[s / W * 2 + 1], u = U[q]; sum += w; o.t += w * (a.t + (b.t - a.t) * u); o.r += w * (a.r + (b.r - a.r) * u); o.flex += w * (a.flex + (b.flex - a.flex) * u); o.phase += w * (a.phase + (b.phase - a.phase) * u); for (let c = 0; c < 3; c++) o.axis[c] += w * (A[s + c] + A[s + 3 + c] * u) }
      o.t /= sum; o.r /= sum; o.flex /= sum; o.phase /= sum; o.axis[0] /= sum; o.axis[1] /= sum; o.axis[2] /= sum; return o
    },
  }
}
/**
 * One melted body from limbs, flowing together where they meet. res: cells across its longest side at detail 1 (triangles go with its
 * square). shape(d, x, y, z) carves it. paint(p, n, w) sets the brush; w = { t, r, flex, phase, d, axis } of the limb there.
 */
export function flesh(ctx, m, limbs, { res = 90, blend = 0.8, shape, cut = true, glass = false, paint }) {
  // Where the grid is coarse, thin limbs are drawn as thick as it can hold, so nothing comes loose from what it hangs by.
  const lo0 = [1e9, 1e9, 1e9], hi0 = [-1e9, -1e9, -1e9]; for (const l of limbs) for (const q of l.nodes) for (let k = 0; k < 3; k++) { lo0[k] = Math.min(lo0[k], q.p[k] - q.r); hi0[k] = Math.max(hi0[k], q.p[k] + q.r) }
  const least = Math.max(...[0, 1, 2].map(k => hi0[k] - lo0[k])) / (res * Math.max(0.42, Math.sqrt(ctx.detail))) * 0.62; limbs = limbs.map(l => l.nodes.some(q => q.r < least) ? { ...l, nodes: l.nodes.map(q => q.r < least ? { ...q, r: least } : q) } : l)
  const f = field(limbs, blend, shape, cut, least * 9), long = Math.max(...[0, 1, 2].map(k => f.max[k] - f.min[k])), cell = long / (res * Math.max(0.42, Math.sqrt(ctx.detail)))
  const lo = f.min.map(x => x - cell), hi = f.max.map(x => x + cell); m.at().flex(0).glow(); m.glass(glass); m.recordLimbs(limbs.filter(l => l.nodes.length > 2)); const from = m.n
  implicit(m, { near: f.near, min: lo, max: hi, cell, limit: 2.6e6, write(x, y, z, nx, ny, nz) { const w = f.where(x, y, z); m.root(w.axis, [0, 1, 0], false).bind(w.flex, w.phase); paint([x, y, z], [nx, ny, nz], w) } })
  m.glass(false).glow(); return from
}
/** Ropy runs and lumps, for shape(): how far the skin stands out at a point. k: lumps per metre, tall: how drawn out they are. */
export const runny = (k, o, tall = 0.25) => (x, y, z) => { const n = 1 - Math.abs(noise(x * k + o[0], y * k * tall + o[1], z * k + o[2])); return n * n }

/** A tapering thread in the frame it hangs or stands in. pts local. */
export function thread(ctx, m, pts, r, paint, { sides = 4, amount = 0.12, phase = 0, from = 0, cap = 'point', thin = 0.35, seg = 8, flat = 1, glass = false } = {}) {
  tube(m, curve(pts, Math.max(3, ctx.k(seg))), { sides: Math.max(3, ctx.sides(sides)), cap, flat, glass, radius: t => r * mix(1, thin, t), paint: (t, a) => { paint(m, t, a); m.flex(amount, mix(from, 1, t), phase) } })
}
/** A frilled ribbon that hangs: pts local, w its half width, waves along it. Drawn from both sides. */
export function frill(ctx, m, pts, w, paint, { waves = 6, deep = 0.7, amount = 0.2, phase = 0, glass = false, seg = 22, across = 4 } = {}) {
  const N = ctx.k(seg), path = curve(pts, N)
  surface(m, Math.max(2, ctx.k(across, 2)), N, (u, v) => { const i = Math.round(v * N), c = path[i], y = norm(sub(path[Math.min(N, i + 1)], path[Math.max(0, i - 1)])), x = norm(cross(y, [Math.sin(phase * 6), 0.2, Math.cos(phase * 6)])), z = cross(x, y), s = u * 2 - 1, k = w * Math.sin(Math.PI * clamp(v * 0.92 + 0.08)) ** 0.6 * (1 - v * 0.35), e = Math.abs(s) ** 1.6 * deep * w * Math.sin(v * waves * TAU + s * 1.4 + phase * 9); return add(c, add(mul(x, s * k), mul(z, e))) },
    { thin: !glass, glass, paint: (u, v) => { paint(m, v, Math.abs(u * 2 - 1)); m.flex(amount, v, phase) } })
}
/**
 * A bell in a frame, top along +y, its rim at y 0, radius 1 before scale: a clear outer skin and the darker skin under it, scalloped, with
 * ribs of light. o: { tall, lobes, scallop, rib, s: colours }.
 */
export function bell(ctx, m, f, R, { tall = 0.75, lobes = 12, scallop = 0.09, rib = 0.05, s, light = 0.5, phase = 0, turn = 0.35, spots = 0 } = {}) {
  m.at(f, R); const nu = Math.max(lobes * 2, ctx.k(lobes * 4)), nv = ctx.k(16), out = (u, v, k = 1) => { const a = v * (Math.PI / 2 + turn), r = Math.sin(a) ** 0.92 * k, y = Math.cos(a) * tall * k, c = Math.cos(u * TAU * lobes), e = v ** 6, q = r * (1 + rib * 0.6 * c * v); return [Math.cos(u * TAU) * q, y - e * scallop * (0.5 + 0.5 * c), Math.sin(u * TAU) * q] }
  m.glass(true)
  surface(m, nu, nv, (u, v) => out(u, v), { loop: true, glass: true, flip: true, paint: (u, v) => { const c = Math.cos(u * TAU * lobes) ** 8, sp = spots ? smooth(0.55, 0.7, noise(Math.cos(u * TAU) * v * 7 + phase * 40, v * 5, Math.sin(u * TAU) * v * 7)) : 0; m.ink(mixc(mixc(s.jellyDeep, s.jelly, 0.35 + 0.65 * v), s.seed, sp * 0.7), 1).skin(0.86, 1, 0).glow(ctx.pal.glow, (light * (0.5 * c * v + 0.5 * v ** 12) + 0.05) * ctx.lit).flex(0.07, v * v, phase) } })
  m.glass(false)
  surface(m, nu, Math.max(4, nv >> 1), (u, v) => { const p = out(u, v, 0.86); p[1] *= 0.8; return p }, { loop: true, thin: true, paint: (u, v) => { const c = Math.cos(u * TAU * lobes) ** 10; m.ink(mixc(s.jellyDeep, s.jelly, 0.15 + 0.4 * c), 0.6 + 0.4 * v).skin(0.6, 0.5, 0).glow(ctx.pal.glow, light * 0.7 * c * smooth(0.05, 0.4, v) * ctx.lit).flex(0.07, v * v, phase) } })
}
/** A closed skin of revolution in a frame, along +y: profile [[r, y], ...], k(a, v) times the radius. Solid or glass. */
export function urn(ctx, m, profile, { k = null, bend = null, sides = 28, seg = 26, glass = false, thin = false, paint, amount = 0, phase = 0 }) {
  const N = ctx.k(seg), pr = curve(profile.map(p => [...p, 0]), N), from = m.n
  surface(m, Math.max(5, ctx.k(sides)), N, (u, v) => { const [r, y] = pr[Math.round(v * N)], a = u * TAU, q = Math.max(0, r) * (k ? k(a, v) : 1), b = bend ? bend(v, y) : null; return [Math.cos(a) * q + (b ? b[0] : 0), y + (b ? b[1] : 0), Math.sin(a) * q + (b ? b[2] : 0)] }, { loop: true, glass, thin, paint: (u, v, p, n) => { paint(m, v, u * TAU, p, n); m.flex(amount, v, phase) } }); return from
}
/** A round lamp: a clear skin of jelly or honey with something lit in it. */
export function lamp(ctx, m, c, r, s, { kind = 'jelly', core = 0.45, glow = 0.8, color = null, sides = 10 } = {}) {
  turned(m, c, [0, 1, 0], r * core, BALL4, { sides: Math.max(5, ctx.sides(sides) - 2), paint: v => m.ink(s.seed, 1).skin(0.4, 0.5, 0).glow(color ?? ctx.pal.glow, glow * ctx.lit) })
  turned(m, c, [0, 1, 0], r, BALL, { sides: Math.max(6, ctx.sides(sides)), glass: true, paint: v => PAINTS[kind](m, s, v) })
}
/** A ring, thick r, radius R, in a frame. */
export function torus(ctx, m, f, R, r, paint, { glass = false, wave = 0, waves = 5, sides = 8, seg = 40, phase = 0, amount = 0 } = {}) {
  m.at(f, 1); const from = m.n
  surface(m, Math.max(9, ctx.k(seg)), Math.max(5, ctx.sides(sides)), (u, v) => { const a = u * TAU, b = v * TAU, k = R + Math.cos(b) * r; return [Math.cos(a) * k, Math.sin(b) * r + wave * Math.sin(a * waves + phase * 6), Math.sin(a) * k] }, { loop: true, glass, paint: (u, v) => { paint(m, v, u * TAU); m.flex(amount, 1, phase) } }); return from
}
/** Dark bark for the dry limbs of a soft plant: drawn-out plates, paler on the ridges. Gloss stays low. */
export const barkPaint = (ctx, H) => { const o = ctx.rng.range(0, 99), c = ctx.pal; return (m, p, n, t = 0.5, ao = 1) => { const q = fbm(p[0] * 42 / H + o, p[1] * 11 / H, p[2] * 42 / H + o, 3); m.ink(mixc(mul(c.base, 0.7), c.stem, clamp(0.35 + q * 1.1 + t * 0.35)), ao * clamp(0.75 + q)).skin(0.12, 0.28, 0).glow() } }
export { BALL, BALL4, PAINTS, add, clamp, cross, curve, dist, dot, frame, mad, mix, mul, norm, noise, smooth, sub, surface, TAU, tube, turned }
