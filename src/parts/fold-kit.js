// Plants grown on the shadow of a body with 8 to 32 dimensions (src/dim/fold.js): what its edges, sides and corners turn into. The shadow
// has four coordinates here: two of the front view, a height the plant gives it, and one hidden one as the fourth, so the whole growth
// turns through it like every plant of habitat 'beyond' (src/parts/dim-kit.js).
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { foldShape } from '../dim/fold.js'
import { across4, addN, lerpN, mulN, normN, pod4, sheet4, stem4 } from './dim-kit.js'

/** Which way of growing this seed has: they take turns, so neighbours never share one. */
export const wayOf = (ctx, list) => list[((Math.floor(Number(ctx.genome.seed) || 0) - 1) % list.length + list.length) % list.length]
/** The shape a plant grows on: its own seed, its own number of dimensions (the dial `dims`, in fours: those repeat most often). */
export function shapeOf(ctx, { salt = 0, ...o } = {}) {
  const dims = 4 * Math.round(clamp(ctx.g.dims ?? 16, 8, 32) / 4), s = foldShape({ seed: `${ctx.genome.seed}/${salt}`, dims, corners: 280, edges: 400, faces: 48, ...o }), rank = new Map(), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a
  // What an edge is for: 0 the rim and the walks round, 1 the spokes that carry them, 2 the finer net between.
  s.rings.forEach(w => w.forEach((a, i) => rank.set(key(a, w[(i + 1) % w.length]), 0))); s.spokes.forEach(w => { for (let i = 1; i < w.length; i++) if (!rank.has(key(w[i - 1], w[i]))) rank.set(key(w[i - 1], w[i]), 1) })
  return Object.assign(s, { rank: s.edges.map(([a, b]) => rank.get(key(a, b)) ?? 2), far: s.points.map(p => Math.hypot(p[0], p[1])), way: s.points.map(p => Math.atan2(p[1], p[0])) })
}
/** Every edge a living rib: thick where it meets a corner, bowed along lift, with a lit seam. r(edge rank, 0..1 out) its thickness; keep(a, b) leaves some out. */
export function ribs(S, s, at, { r, bow = 0, lift = [0, 1, 0, 0], paint = null, keep = null, sides = 6, joint = 0.75 } = {}) {
  const { m, pal } = S; s.edges.forEach(([a, b, kind], i) => {
    if (keep && !keep(a, b)) return; const A = at(a), B = at(b), k = s.rank[i], out = (s.far[a] + s.far[b]) / 2, R = r(k, out, kind), l = Math.hypot(...addN(B, A, -1)), n = Math.max(3, Math.round((k > 1 ? 4 : 6) * S.ctx.fine)), up = typeof lift === 'function' ? lift(a, b) : lift
    stem4(S, Array.from({ length: n + 1 }, (_, j) => addN(lerpN(A, B, j / n), up, Math.sin(Math.PI * j / n) * bow * l)), { sides, cap: 'none', r: t => R * (0.68 + joint * (2 * Math.abs(t - 0.5)) ** 4), section: c => 1 + 0.12 * Math.cos(c * 2), paint: (t, c, w) => { const seam = smooth(0.45, 0.95, Math.sin(c)); m.flex(0).skin(0.35, 0.55, 0.1); if (paint) paint({ t, c, w, k, out, kind, seam }); else m.ink(blend(S.deep(w, 0.1 - 0.12 * k), pal.base, seam ? 0 : 0.18 + 0.12 * Math.sin(c * 3)), 0.72 + 0.28 * Math.sin(Math.PI * t) + 0.1 * seam).glow(kind % 2 ? pal.glow2 : pal.glow, seam * (k ? 0.75 : 0.45) * S.lit) } })
  })
}
/** Flat sides as skins: a thin sheet from its middle to its corners, domed along lift, veined to each corner. paint({ v 0..1 out from its middle, x, w, i }). */
export function skins(S, s, at, { bulge = 0.12, lift = [0, 1, 0, 0], shrink = 0.94, paint = null, keep = null, glass = false } = {}) {
  const { m, pal } = S; s.faces.forEach((f, i) => {
    if (keep && !keep(f)) return; const P = f.map(at), n = P.length, c = P.reduce((a, p) => addN(a, p, 1 / n), [0, 0, 0, 0]), size = Math.max(...P.map(p => Math.hypot(...addN(p, c, -1)))), up = typeof lift === 'function' ? lift(f) : lift, per = S.ctx.fine > 0.5 ? 4 : 2, N = n * per, nv = S.ctx.fine > 0.5 ? 4 : 2
    const rim = Array.from({ length: N }, (_, k) => { const j = Math.floor(k / per), t = k % per / per; return lerpN(lerpN(P[j], P[(j + 1) % n], t), c, 1 - shrink + 0.16 * Math.sin(Math.PI * t)) })
    sheet4(S, N, nv, (u, v) => { const e = 0.04 + 0.96 * v; return addN(lerpN(c, rim[Math.round(u * N) % N], e), up, (1 - e * e) * bulge * size) }, { loop: true, root: c, glass, paint: (u, v, w) => { const x = Math.abs((u * n) % 1 - 0.5) * 2; m.flex(0).skin(0.85, 0.5, 0.2); if (paint) paint({ v, x, w, i, n }); else m.ink(blend(S.deep(w, 0.15), pal.rim, 0.35 * v), 0.7 + 0.3 * v).glow(pal.glow2, (0.12 + 0.3 * x ** 6 + 0.25 * smooth(0.75, 1, v)) * S.lit) } })
  })
}
/** A bud, seed or eye on corner p, standing along `dir`: a cup with something lit in it. len and wid in metres. */
export function bud(S, p, dir, { len, wid, look = 'seed', ph = 0, tone = 0.6 } = {}) {
  const { m, pal, ctx } = S, d = normN(dir), rows = Math.max(4, Math.round(7 * ctx.fine)), shape = { seed: t => Math.sin(Math.PI * clamp(t * 0.95 + 0.04)) ** 0.6 * (1 - 0.35 * t), tear: t => Math.sin(Math.PI * clamp(t * 0.93 + 0.05) ** 0.62) ** 0.9, cup: t => t < 0.8 ? 0.35 + 0.65 * smooth(0, 0.8, t) : 1 - 0.75 * smooth(0.8, 1, t) }[look]
  pod4(S, addN(p, d, -len * 0.12), d, { len, wid, profile: shape, sides: 8, rows, section: c => 1 + 0.07 * Math.cos(c * 4), paint: (t, c, w) => { const g = Math.cos(c * 4), top = smooth(0.45, 0.85, t); m.flex(len * 0.06, t, ph).skin(0.7, 0.7, 0.2).ink(blend(blend(S.deep(w, tone - 0.5), pal.throat, 0.35 * (1 - t)), pal.tip, top * 0.75), 0.7 + 0.3 * t + 0.08 * g).glow(pal.glow, clamp(top * 0.8 + 0.1 * g) * S.lit) } })
}
/** A seed as large as a fist: ridged from pole to pole, dark in its furrows, lit from within along the crests. */
export function kernel(S, c, R, { ridges = 7, tall = 1.25, twist = 0.7, glow = 0.7 } = {}) {
  const { m, pal, ctx } = S; pod4(S, addN(c, [0, -1, 0, 0], R * tall), [0, 1, 0, 0], { len: R * tall * 2, wid: R, profile: t => Math.sin(Math.PI * clamp(t * 0.97 + 0.015)) ** 0.62 * (1.06 - 0.22 * t), sides: Math.max(14, ridges * 4), rows: Math.max(8, Math.round(16 * ctx.fine)), section: (a, t) => 1 + 0.13 * Math.cos(ridges * (a + t * twist)) + 0.03 * Math.cos(t * 40), paint: (t, a, w) => { const g = Math.cos(ridges * (a + t * twist)), k = smooth(-0.5, 0.9, g); m.flex(0).skin(0.8, 0.75, 0.2).ink(blend(blend(pal.base, pal.throat, 0.35), blend(pal.throat, pal.tip, t), k), 0.45 + 0.55 * k).glow(pal.glow, glow * (0.1 + 0.9 * k * k) * (0.75 + 0.25 * Math.sin(t * 9)) * S.lit) } })
}
export { across4, addN, blend, clamp, lerpN, mix, mulN, normN, smooth, TAU }

/**
 * The shape's edges as a tree: from its innermost corners outward, each corner reached once and by the shortest way that does not turn
 * back. { up: parent of each corner (-1 a first one), kids, load: how many corners hang on each, order: inner before outer, first }.
 * radial: a corner that could only be reached sideways springs from the nearest corner further in instead, so every arm runs outward.
 */
export function treeOf(s, { radial = false } = {}) {
  const n = s.points.length, near = Array.from({ length: n }, () => []), up = new Int32Array(n).fill(-1), cost = new Float64Array(n).fill(Infinity), kids = Array.from({ length: n }, () => []), low = Math.min(...s.far), first = []; for (const [a, b] of s.edges) { near[a].push(b); near[b].push(a) }
  for (let i = 0; i < n; i++) if (s.far[i] < low + 0.012) { cost[i] = s.far[i]; first.push(i) }
  const open = new Set(first), order = []; while (open.size) { let i = -1; for (const k of open) if (i < 0 || cost[k] < cost[i]) i = k; open.delete(i); order.push(i); for (const k of near[i]) { const d = cost[i] + Math.hypot(s.points[k][0] - s.points[i][0], s.points[k][1] - s.points[i][1]) + 1.5 * Math.max(0, s.far[i] - s.far[k]); if (d < cost[k] - 1e-9) { cost[k] = d; up[k] = i; open.add(k) } } }
  if (radial) { for (const i of order) if (up[i] >= 0 && s.far[up[i]] > s.far[i] - 0.09) { let b = -1, d = Infinity; for (let k = 0; k < n; k++) if (s.far[k] < s.far[i] - 0.11) { const e = Math.hypot(s.points[k][0] - s.points[i][0], s.points[k][1] - s.points[i][1]) + 0.02 * kids[k].length; if (e < d - 1e-9) { d = e; b = k } } if (b >= 0) { up[i] = b; kids[b].push(i) } } for (const k of kids) k.length = 0; order.sort((a, b) => s.far[a] - s.far[b] || a - b) }
  const load = new Float64Array(n).fill(1); for (const i of [...order].reverse()) if (up[i] >= 0) { kids[up[i]].push(i); load[up[i]] += load[i] } return { up, kids, load, order, first, cost }
}
