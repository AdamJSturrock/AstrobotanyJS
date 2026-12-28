// Organs for plants that are food and alive: bodies of merged flesh with a hide of their own, ribbed throats, arms that curl, roots, sails, buds and tethers. These are organs of plants: rooted or tethered, with no head end, no legs and no face.
import { add, at2, bell, blob, cells, chain, clamp, cross, curve, dot, face, fbm, flesh, frame, mad, mix, mixc, mul, noise, noodle, norm, own, smooth, sub, surface, swayAt, TAU, tube, turned, UP, urn, wet } from './food-kit.js'

export const RNG = (rng, a, b) => rng.range(a, b), O0 = [0, 0, 0], Z = [0, 0, 1]
/** A spot on a limb at t 0..1: { p, d the way it runs, r, flex, phase }. */
export const spot = (l, t) => { const N = l.nodes, n = N.length - 1, x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = N[i], b = N[i + 1]; return { p: mixc(a.p, b.p, f), r: mix(a.r, b.r, f), flex: mix(a.flex, b.flex, f), phase: a.phase ?? 0, d: norm(sub(N[Math.min(n, i + 2)].p, N[Math.max(0, i - 1)].p)) } }
/** The way out of a limb at angle a round it: 0 its back (for a body lying in the plane across N), PI its belly. */
export const out = (q, a = 0, N = Z) => { const u = norm(cross(N, q.d)), v = cross(q.d, u); return norm(add(mul(u, Math.cos(a)), mul(v, Math.sin(a)))) }
/** The point of the skin there, sunk by a share of the thickness, and the way out. */
export const skin = (q, a = 0, sink = 0.1, N = Z) => { const d = out(q, a, N); return { p: mad(q.p, d, q.r * (1 - sink)), d, flex: q.flex, phase: q.phase } }

/** A hide: mottled, paler below, with lit pores in it. c: its colour (left out: the plant's own). Returns a painter for soma(), and .line for tubes and throats. */
export function hide(ctx, H, { c = mixc(ctx.pal.stem, ctx.pal.disc, 0.3), belly = mixc(c, ctx.pal.rim, 0.5), pores = 0.8, gloss = 0.62, k = 1 } = {}) {
  const o = ctx.once('hide', r => r.range(0, 90)), f = 13 / H * k, lit = ctx.pal.glow, deep = mul(c, 0.34), kind = ctx.once('hide kind', r => r.int(0, 2)), dark = mixc(deep, ctx.pal.base, 0.4)
  // Three kinds of skin: scaled, veined, and banded like something that stretches. All mottled, all with a few lamps in them.
  const say = (m, x, y, z, low, ao) => {
    const n = fbm(x * f * 0.55 + o, y * f * 0.55, z * f * 0.55, 3), [d, , id] = cells(x * f + o, y * f, z * f), p = pores * smooth(0.24, 0.1, d) * (id > 0.6 ? 1 : 0), halo = pores * smooth(0.5, 0.26, d) * (id > 0.6 ? 1 : 0); let line = 0
    if (kind === 0) { const [a, b] = cells(x * f * 2.6 + 0.3 * n, y * f * 2.1, z * f * 2.6); line = smooth(0.16, 0.03, b - a) } else if (kind === 1) line = 0.9 * smooth(0.07, 0.01, Math.abs(noise(x * f * 0.9 + o + n, y * f * 0.9, z * f * 0.9))) + 0.5 * smooth(0.06, 0.01, Math.abs(noise(x * f * 2.3, y * f * 2.3 + o, z * f * 2.3))); else line = 0.75 * smooth(0.35, 0.95, Math.sin((y * 1.1 + x * 0.7) * f * 3.4 + 2.4 * n))
    line = Math.min(1, line); const tone = mixc(mixc(deep, c, clamp(0.58 + 1.35 * n)), belly, 0.8 * low); m.ink(mixc(mixc(tone, dark, 0.62 * line * (1 - 0.6 * low)), lit, 0.35 * halo + 0.55 * p), ao * (1 - 0.18 * line)).skin(0.55, gloss * (0.62 + 0.38 * (1 - line)), 0.05).glow(lit, (1.0 * p + 0.1 * halo + 0.05 * low) * ctx.lit)
  }
  const paint = (m, p, n) => say(m, p[0], p[1], p[2], smooth(0.1, -0.8, n[1]), 0.74 + 0.26 * smooth(-0.7, 0.4, n[1]))
  paint.line = (m, t, a, L = 1) => say(m, Math.cos(a) * 0.05 * H, t * L, Math.sin(a) * 0.05 * H, 0.25, 1); paint.c = c; return paint
}
/** Folds and lumps, so that no body is a balloon. */
const folds = (ctx, then, low) => { const H = ctx.height, f = 9 / H, o = ctx.once('folds', r => r.range(0, 90)), k = H * 0.0085; return (d, x, y, z) => { if (then) d = then(d, x, y, z); const w = 1 - Math.abs(d) / (H * 0.06); if (w > 0) d += w * (k * (Math.abs(noise(x * f + o, y * f, z * f)) * 1.6 - 0.95) + k * 0.35 * noise(x * f * 2.7, y * f * 2.7 + o, z * f * 2.7)); return Math.max(d * 0.6, -y - low) } } // low: cut off a little under the ground, for the finder rounds its corners. Scaled down: it skips a box when its middle is further from the skin than its corners, and folds make distances lie
/** How wide a foot must be for the grid to find the ground with it. */
const padOf = (ctx, limbs, res) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const l of limbs) for (const q of l.nodes) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q.p[k] - q.r); hi[k] = Math.max(hi[k], q.p[k] + q.r) } return Math.max(ctx.height * 0.019, 0.8 * Math.max(...hi.map((v, k) => v - lo[k])) / (res * Math.max(0.42, Math.sqrt(ctx.detail)))) }
/** A limb with its joints no closer than its own thickness allows: each smooth join swells the body a little, and a crowd of them a lot. */
const sparse = (l, H, pad) => { const plant = q => q.p[1] < H * 0.02 && q.p[1] > -q.r ? { ...q, r: Math.max(q.r, pad), p: [q.p[0], -Math.max(q.r, pad) * 0.8, q.p[2]] } : q, N = l.nodes.map((q, i, a) => i === 0 || i === a.length - 1 ? plant(q) : q), // a foot goes into the ground, not up to it
    K = [N[0]]; for (let i = 1; i < N.length - 1; i++) { const a = K.at(-1), b = N[i]; if (Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) > Math.max(a.r, b.r)) K.push(b) } K.push(N.at(-1)); const thin = q => ({ ...q, r: q.r * 0.93 }); return { ...l, nodes: (K.length < 3 && N.length > 2 ? [N[0], N[N.length >> 1], N.at(-1)] : K).map(thin) } }
/** One body out of many limbs, flowing into each other. */
export const soma = (ctx, m, limbs, coat, { res = 96, blend = 0.6, shape, over } = {}) => flesh(ctx, m, limbs.map(l => sparse(l, ctx.height, padOf(ctx, limbs, res))), { res, blend, shape: folds(ctx, shape, 0.6 * padOf(ctx, limbs, res)), cut: false, paint: (p, n, w) => { coat(m, p, n, w); over?.(p, n, w) } })
/** A limb along points: r thick, a number or r(t). */
export const limb = (H, pts, r, { n = 18, most = 0.45, phase = 0 } = {}) => chain(pts, r, { n, flex: swayAt(H, most), phase })
/** Roots from a hub: they run out along the ground, wander, fork, taper and go in. n of them, reaching so far, r thick where they start. */
export const roots = (ctx, H, hub, n, reach, r, { turn = 0 } = {}) => Array.from({ length: n }, (_, i) => { const { rng } = ctx, a = turn + i / n * TAU + rng.range(-0.18, 0.18), R = reach * rng.range(0.8, 1.2), w = rng.range(0.15, 0.5) * rng.sign(), c = [hub[0], 0, hub[2]], q = add(c, at2(R * 0.52, a + w * 0.35, H * 0.012)), low = -H * 0.045; return [
  chain([hub, add(c, at2(R * 0.22, a, hub[1] * 0.42)), q, add(c, at2(R * 0.8, a + w, H * 0.006)), add(c, at2(R, a + w * 0.7, low))], t => r * (1.2 - 0.86 * t), { n: 13 }),
  chain([q, add(c, at2(R * 0.72, a - w * 0.45, H * 0.006)), add(c, at2(R * 0.88, a - w * 0.9, low))], t => r * 0.55 * (1 - 0.6 * t), { n: 7 })] }).flat()
/** A stalk from the ground to p, thick at its foot, with its roots: limbs for soma(). bend: how far it leans on the way. */
export const stalk = (ctx, H, p, r, { bend = 0.05, n = 7, reach = 0.32, top = 0.75, most = 0.12, at = [0, 0, 0] } = {}) => [limb(H, [add(at, [0, -H * 0.02, 0]), add(mixc(at, p, 0.35), [bend * H, 0, 0]), add(mixc(at, p, 0.72), [-bend * H * 0.6, 0, 0]), p], t => r * (1.25 - (1.25 - top) * t), { n: 18, most }), ...roots(ctx, H, add(at, [0, r * 0.9, 0]), n, H * reach, r * 0.62)]
/** Points of an arm that starts at p along d and curls towards w, more and more: curl in turns. */
export const tendril = (p, d, w, L, curl, n = 13) => { const P = [p]; d = norm(d); const s = L / n; let x = norm(sub(w, mul(d, dot(w, d)))); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = curl * TAU * 2 * t / n, c = Math.cos(a), k = Math.sin(a), nd = add(mul(d, c), mul(x, k)); x = sub(mul(x, c), mul(d, k)); d = nd; P.push(mad(P[i], d, s * (1.25 - 0.5 * t))) } return P }
/** An arm: tapering, with a lit line of suckers down the inside if asked. It moves more towards its end. */
export function arm(ctx, m, pts, r, paint, { flex = 0, phase = 0, amount = 0.05, taper = 0.12, seg = 24, sides = 9, section } = {}) {
  m.bind(flex, phase).at(frame(O0), 1).head(false); const L = pts.reduce((s, p, i) => i ? s + Math.hypot(...sub(p, pts[i - 1])) : 0, 0)
  tube(m, curve(pts, ctx.k(seg, 7)), { sides: Math.max(4, ctx.sides(sides)), cap: 'round', section, radius: t => r * mix(1, taper, t ** 0.85), paint: (t, a) => { paint(m, t, a, L); m.flex(L * amount, t * t, phase) } }); m.head(null)
}
/**
 * A ribbed throat on a frame, open at its end: R wide at the lips, L long. coat: a painter with .line, or paint(m, v, a). inner: the colour of
 * its lining. teeth, tongue: how many, how long. Leaves the gullet lit.
 */
export function maw(ctx, m, F, R, L, coat, { ribs = 6, neck = 0.42, inner = mixc(ctx.pal.glow2, ctx.pal.glow, 0.3), lip = null, teeth = 0, fang = 0.3, flute = 0, open = 1, amount = 0, phase = 0, tooth = own(ctx, '#fff6e4', 'rim', 0.1) } = {}) {
  const { pal } = ctx, pr = [[R * neck, -L * 0.04], [R * neck * 1.02, L * 0.12], [R * mix(neck, 1, 0.2), L * 0.36], [R * mix(neck, 1, 0.5), L * 0.62], [R * 0.9, L * 0.86], [R * 1.05 * open, L * 0.965], [R * 1.1 * open, L], [R * 1.0 * open, L * 1.012], [R * 0.8 * open, L * 0.93], [R * 0.6, L * 0.68], [R * 0.36, L * 0.42], [0, L * 0.34]]; m.at(F, 1).head(false)
  urn(ctx, m, pr, { sides: 34, seg: Math.max(30, ribs * 5), amount, phase, k: (a, v) => (1 + 0.075 * Math.sin(v * ribs * 2 * TAU) * smooth(0.6, 0.45, v)) * (1 + flute * Math.cos(a * 6) * smooth(0.25, 0.55, v)), paint: (m2, v, a) => { if (v < 0.54) { (coat.line ?? coat)(m2, v, a, L); m2.ink(mul(m2.c, 0.72 + 0.4 * (0.5 + 0.5 * Math.sin(v * ribs * 2 * TAU))), 1) } else if (v < 0.68) m2.ink(lip ?? mixc(inner, pal.rim, 0.45), 1).skin(0.8, 1, 0).glow(pal.glow, 0.3 * ctx.lit); else m2.ink(mixc(inner, mul(inner, 0.35), smooth(0.7, 1, v)), 1 - 0.35 * smooth(0.7, 0.95, v)).skin(0.85, 1, 0).glow(inner, 0.25 + 0.75 * smooth(0.75, 1, v) * ctx.lit) } })
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, r = R * 0.9 * open, p = [Math.cos(a) * r, L * 0.97, Math.sin(a) * r]; turned(m, p, norm([-Math.cos(a) * 0.75, 0.8, -Math.sin(a) * 0.75]), R * 0.085, [[1, -0.3], [0.8, fang * 4], [0.35, fang * 8], [0, fang * 11]], { sides: 6, paint: v => m.ink(mixc(tooth, pal.glow2, 0.4 * (1 - v)), 1).skin(0.6, 0.9).glow() }) } m.head(null)
}
/** A bud that watches: a wet ball, a slit, a ring of light. One to a stalk or many over a surface; never a pair, which would be a face. */
export const eye = (ctx, m, p, d, r, { iris = ctx.pal.glow, white = null, slit = 0.35 } = {}) => blob(ctx, m, frame(p, d), r, { nu: 20, nv: 14, paint: (m2, e) => { const q = Math.hypot(e[0] / slit, e[2]), k = e[1] > 0 ? smooth(0.34, 0.26, q) : 0, ring = e[1] > 0 ? smooth(0.66, 0.56, Math.hypot(e[0], e[2])) : 0; m2.ink(mixc(mixc(white ?? mixc(ctx.pal.rim, iris, 0.2), iris, ring), [0.01, 0.01, 0.015], k), 1).skin(0.6, 1, 0.1).glow(iris, (0.55 * ring * (1 - k) + 0.05) * ctx.lit) } })
/** A drawn-out sheet through fn(u, v) -> point: a sail, a fin, a tongue. Both sides drawn. paint(m, u, v). */
export const sheet = (ctx, m, fn, nu, nv, paint, { amount = 0, along = v => v, phase = 0, flex = 0, loop = false } = {}) => { m.bind(flex, phase).at(frame(O0), 1).head(false); surface(m, ctx.k(nu, 5), ctx.k(nv, 5), fn, { thin: true, loop, paint: (u, v) => { paint(m, u, v); m.flex(amount, along(v, u), phase) } }); m.head(null) }
/** A cord that holds something in the air: from a to b, both { p, flex }. */
export const tether = (ctx, m, a, b, r, paint, { bow = 0.12, phase = 0, seg = 16 } = {}) => { const mid = mixc(a.p, b.p, 0.5), d = sub(b.p, a.p), L = Math.hypot(...d), s = norm(cross(d, Math.abs(d[1]) > 0.8 * L ? [0.3, 0, 1] : UP)); const P = [a.p, add(mixc(a.p, b.p, 0.3), mul(s, L * bow)), add(mixc(a.p, b.p, 0.7), mul(s, -L * bow * 0.6)), b.p]; void mid; const N = ctx.k(seg, 6), C = curve(P, N); m.at(frame(O0), 1).head(false); tube(m, C, { sides: Math.max(4, ctx.sides(6)), cap: 'round', radius: t => r * (1 - 0.35 * Math.sin(Math.PI * t)), paint: (t, q) => { m.bind(mix(a.flex ?? 0, b.flex ?? 0, t), phase); paint(m, t, q) } }); m.head(null) }
void face; void noodle; void wet; void noise
