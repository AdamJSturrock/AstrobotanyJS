// What the second editions of src/families/remake-a.js share: colours held to a lightness, folded blades and petals with a body,
// fur by the thousand, runs of light, and where the reader stands. Shapes that were good already come from spice-kit.js.
import { add, blend, clamp, cross, curve, dot, frame, GOLDEN, len, mad, mix, mul, norm, ramp, rotate, smooth, sub, surface, TAU, tube, tune, noise, fbm, ROLE } from './spice-kit.js'
import { lin2lab } from '../core/color.js'
import { frames } from '../core/shapes.js'
import { ROLE as R } from '../motion.js'
export * from './spice-kit.js'
export const { abs, sin, cos, exp, floor, max, min, PI, round, sqrt } = Math
/** Where a visitor and every picture stand, on the level: a plant with one good side turns it here. */
export const FRONT = norm([0.46, 0, 0.88])
/** A palette colour kept to a lightness L (OKLab 0..1), with k times its colour. */
export const hue = (c, L, k = 1) => tune(c, L - lin2lab(c)[0], k)
/** Dark to light along 0..1 from one palette colour. */
export const shades = (c, L0, L1, k = 1.1) => ramp([hue(c, L0, k), hue(c, mix(L0, L1, 0.55), k), hue(c, L1, k * 0.9)])
export const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
export const pow = (x, k) => max(0, x) ** k
export const hump = (x, w) => exp(-x * x / (w * w))
export const flat = (a, r = 1, y = 0) => [cos(a) * r, y, sin(a) * r]
/** The brush set down as a part (or stem) that hangs from p. bind: how far what it sits on sways, and its rhythm. */
export const stand = (m, p, axis = [0, 1, 0], bind = [0, 0.3], part = true) => { m.at().flex(0).glow().bind(bind[0], bind[1]); m.root(p, axis, part); m.held = true; return m }
/** Two noise-driven lines that cross a skin: 0 on the line, 1 far from it. */
export const seam = (x, y, z, w = 0.1) => clamp(abs(fbm(x, y, z, 3)) / w)

/**
 * A blade that bends as it goes, as a function of a point on it: grows along +y of f, face +z. curl(v) or a number: how far it has turned
 * away from its face at v (radians). w(v): half width as a share of L. cup, ruffle, waves, twist as you would expect; relief(u -1..1, v)
 * lifts the face (share of L). Returns pos(u 0..1, v 0..1); pos.at(v) is its midrib: { p, n, t }.
 */
export function blade(f, L, { w, curl = 0, cup = 0, ruffle = 0, waves = 3, phase = 0, twist = 0, relief = null, side = 0, grow = 1 } = {}) {
  const N = 40, S = [[0, 0, 0]], turn = typeof curl === 'function' ? curl : v => curl * v; for (let i = 0; i < N; i++) { const a = turn((i + 0.5) / N), [y, z] = S[i]; S.push([y + cos(a) / N, z - sin(a) / N, a]) }
  const sp = v => { const q = clamp(v) * N, i = min(N - 1, floor(q)), k = q - i; return [mix(S[i][0], S[i + 1][0], k), mix(S[i][1], S[i + 1][1], k), turn(clamp(v))] }
  const pos = (u, v) => {
    const s = u * 2 - 1, k = w(v), [y, z, a] = sp(v), tw = twist * v, h = cup * k * s * s + ruffle * k * abs(s) ** 1.6 * sin(v * waves * TAU + phase * TAU + (s > 0 ? 1.7 : 0)) * smooth(0, 0.2, v) + (relief ? relief(s, v) : 0), x = s * k * cos(tw) - h * sin(tw) + side * v * v, g = s * k * sin(tw) + h * cos(tw)
    return add(f.o, add(mul(f.x, x * L), add(mul(f.y, (y + sin(a) * g) * L * grow), mul(f.z, (z + cos(a) * g) * L))))
  }
  pos.at = v => { const [y, z, a] = sp(v); return { p: add(f.o, add(mul(f.x, side * v * v * L), add(mul(f.y, y * L), mul(f.z, z * L)))), n: norm(add(mul(f.y, sin(a)), mul(f.z, cos(a)))), t: norm(add(mul(f.y, cos(a)), mul(f.z, -sin(a)))) } }
  return pos
}
/** Many small blades of three points and a tip: fur, moss, grass, lashes. at(i) -> { p, n, L, lean?, r, c0, c1, light?, glow?, bind, phase } or null. rows bends along it. */
export function fuzz(ctx, m, n, at, { rows = 2, sway = 0.25, gloss = 0.35, soft = 0.7, role = R.LEAF } = {}) {
  const from = m.n; m.thin(true)
  for (let i = 0; i < n; i++) {
    const q = at(i); if (!q) continue; const d0 = norm(q.n), side = norm(cross(d0, q.lean && len(q.lean) > 1e-6 ? q.lean : [0.3, 0.2, 0.9])), b = q.bind ?? [0, 0.3]; stand(m, q.p, d0, b)
    let p = q.p, d = d0, ids = null
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, r = q.r * (1 - v * v) + 1e-6, nn = norm(cross(side, d)), nr = norm(add(mul(nn, 0.6), mul(d0, 0.7))); m.flex(sway * q.L, v, q.phase ?? 0).skin(soft, gloss).ink(blend3(q.c0, q.c1, v), mix(q.ao ?? 0.45, 1, v)).glow(q.glow ?? ctx.pal.glow, (q.light ?? 0) * v * v * ctx.lit)
      const now = j === rows ? [m.v(...p, ...nr)] : [m.v(...mad(p, side, r), ...nr), m.v(...mad(p, side, -r), ...nr)]
      if (ids) now.length > 1 ? m.quad(ids[0], ids[1], now[1], now[0]) : m.tri(ids[0], ids[1], now[0])
      ids = now; if (q.lean) d = norm(mad(d, q.lean, 1.2 / rows)); p = mad(p, d, q.L / rows)
    }
  }
  m.thin(false).at(); m.markRole(from, role)
}
export const blend3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
/** A round body with a skin of its own. pos from direction: relief(d) multiplies the radius, bend(p) moves the point. paint(d, h, n, p). d is a unit vector in f's axes. */
export function ball(ctx, m, f, r, { tall = 1, nu = 40, nv = 28, relief = null, paint, glass = false, thin = false, from = 0, to = 1, bend = null, squash = null, exact = false } = {}) {
  const dir = (u, v) => { const g = mix(from, to, v) * PI, s = sin(g); return [cos(u * TAU) * s, -cos(g), sin(u * TAU) * s] }
  surface(m, exact ? nu : max(6, ctx.k(nu)), exact ? nv : ctx.k(nv, 4), (u, v) => { const d = dir(u, v), k = r * (relief ? relief(d) : 1), s = squash ? squash(d) : 1, p = add(f.o, add(mul(f.x, d[0] * k * s), add(mul(f.y, d[1] * k * tall), mul(f.z, d[2] * k * s)))); return bend ? bend(p, d) : p }, { loop: true, glass, thin, paint: (u, v, p, n) => { const d = dir(u, v); paint(d, relief ? relief(d) : 1, n, p) } })
}
/** Everything written since vertex `from`, turned by a round axis k through point c and moved by d: a flower that was drawn level looks up at you. */
export function tilt(m, from, k, a, c = [0, 0, 0], d = [0, 0, 0], limbs = m._limbs.length) {
  for (const l of m._limbs.slice(limbs)) for (const q of l.nodes) q.p = add(add(rotate(sub(q.p, c), k, a), c), d)
  const P = m.posA, N = m.norA, Q = m.rootA, put = (A, j, off) => { const v = rotate([A[j] - (off ? c[0] : 0), A[j + 1] - (off ? c[1] : 0), A[j + 2] - (off ? c[2] : 0)], k, a); for (let i = 0; i < 3; i++) A[j + i] = v[i] + (off ? c[i] + d[i] : 0) }
  for (let i = from; i < m.n; i++) { put(P, i * 3, true); put(N, i * 3, false); put(Q, i * 7, true); put(Q, i * 7 + 3, false) }
}
/** tilt(), and then down onto the ground: the lowest point ends `gap` above it. */
export function settle(m, from, k, a, gap = 0, limbs = m._limbs.length) { tilt(m, from, k, a, undefined, undefined, limbs); let y = 1e9; for (let i = from; i < m.n; i++) y = min(y, m.posA[i * 3 + 1]); tilt(m, from, k, 0, undefined, [0, gap - y, 0], limbs) }
/** A tube through points with bind, colour and light by t; stem false makes it a part of what it hangs from. */
export function vine(ctx, m, pts, r, { ink, light = 0, glow, sides = 6, bind = [0, 0.3], sway = 0, along = [0, 1], phase = 0.3, soft = 0.4, gloss = 0.5, cap = 'point', stem = false, section, glass = false, flat: fl = 1, ao = 1, pearl = 0, role } = {}) {
  const F = frames(pts), from = m.n, N = pts.length - 1, B = typeof bind === 'function' ? bind : () => bind; stand(m, pts[0], F[0].y, B(0), !stem)
  tube(m, F, { keepRoot: true, sides: sides > 4 ? ctx.sides(sides) : sides, cap, section, flat: fl, glass, radius: typeof r === 'function' ? r : t => r * (1 - 0.6 * t), paint: (t, a, p, n) => { const b = B(t); if (stem) { const i = round(t * N); m.root(pts[i], F[i].y, false) } m.bind(b[0], b[1]).flex(sway, mix(along[0], along[1], t), phase).skin(soft, gloss, pearl).ink(typeof ink === 'function' ? ink(t, a, p, n) : ink, typeof ao === 'function' ? ao(t, a) : ao).glow(glow ?? ctx.pal.glow, (typeof light === 'function' ? light(t, a, p) : light) * ctx.lit) } })
  m.at(); if (role !== undefined) m.markRole(from, role); return F
}
export { surface, tube, frames, curve, cross, dot, frame, GOLDEN, rotate, ROLE, sub, ramp }
/** A spray of tiny lit grains: each a little eight-sided stone, cheap by the thousand. at(i) -> { p, r, c, light, glow, bind, flex, along, phase } */
const V8 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], T8 = [[2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4], [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]]
export function grains(ctx, m, n, at, { role = R.SPORE, soft = 0.9 } = {}) { const from = m.n; m.thin(false); for (let i = 0; i < n; i++) { const q = at(i); if (!q) continue; stand(m, q.root ?? q.p, [0, 1, 0], q.bind ?? [0, 0.3]); m.flex(q.flex ?? 0, q.along ?? 1, q.phase ?? 0).skin(soft, 0.6).ink(q.c, 1).glow(q.glow ?? q.c, (q.light ?? 0) * ctx.lit); const b = V8.map(v => m.v(q.p[0] + v[0] * q.r, q.p[1] + v[1] * q.r, q.p[2] + v[2] * q.r, ...v)); for (const t of T8) m.tri(b[t[0]], b[t[1]], b[t[2]]) } m.at(); m.markRole(from, role) }
