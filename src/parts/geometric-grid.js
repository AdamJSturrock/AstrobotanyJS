// Grids: trees that turn only at right angles, square panels, honeycombs, spiral stairs, sponges and folds.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { box, chain, lathe, poly, square } from './geometric.js'
import { stockRoots } from './geometric-crystal.js'

const UP = [0, 1, 0], frac = x => x - Math.floor(x)

/** A polyline with each corner rounded into a short arc of radius up to r, so a square bar can bend round it. */
export function elbows(pts, r, n = 5) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], B = pts[i], C = pts[i + 1], k = Math.min(r, dist(A, B) * 0.45, dist(B, C) * 0.45), a = mad(B, norm(sub(A, B)), k), c = mad(B, norm(sub(C, B)), k)
    for (let j = 0; j <= n; j++) { const t = j / n; out.push(add(add(mul(a, (1 - t) ** 2), mul(B, 2 * t * (1 - t))), mul(c, t * t))) }
  }
  out.push(pts[pts.length - 1])
  // Even out the long runs so the bar's rings are not too far apart.
  const even = [out[0]]; for (let i = 1; i < out.length; i++) { const d = dist(out[i - 1], out[i]), m = Math.max(1, Math.round(d / (r * 1.5))); for (let j = 1; j <= m; j++) even.push(lerp(out[i - 1], out[i], j / m)) }
  return even
}

/** A square panel leaf, slightly cupped, its veins a lit grid, on frame f (y is its face). */
function panel(ctx, m, f, s, ph, root, cells) {
  const { pal } = ctx, cup = 0.08
  m.at(f, s).anchor(root, f.y)
  surface(m, ctx.k(8, 4), ctx.k(8, 4), (u, v) => { const x = u * 2 - 1, z = v * 2 - 1; return [x, cup * (x * x + z * z), z] }, { thin: true, paint: (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, grid = Math.max(Math.abs(Math.cos(x * cells * Math.PI / 2)), Math.abs(Math.cos(z * cells * Math.PI / 2))) ** 24, edge = smooth(0.86, 1, Math.max(Math.abs(x), Math.abs(z))); m.flex(s * 0.25, (Math.max(Math.abs(x), Math.abs(z)) + 1) / 2, ph).skin(0.75, 0.55, 0.1).ink(pal.leafAt(clamp(0.3 + (z + 1) * 0.2 + edge * 0.25)).map(c => c * (1 - grid * 0.25)), 0.85).glow(pal.glow, (grid * 0.35 + edge * 0.45) * ctx.lit) } })
  m.at()
}

/** Gridwoods: limbs that turn only at right angles, square panel leaves held to the light, pulses running the grid. */
export function gridwood(ctx, m) {
  const { rng, g, pal, height: H } = ctx, kind = ctx.once('plan', r => r.pick(['tiers', 'candelabra', 'table', 'tiers', 'candelabra']))
  const o = ctx.once('grid', r => ({ yaw: r.range(0, TAU), cells: r.int(2, 4), sun: norm([r.range(-0.4, 0.4), 1, r.range(-0.4, 0.4)]), lantern: r.range(0.1, 0.35), square: r.range(0.75, 1) }))
  const axes = [0, 1, 2, 3].map(i => [Math.cos(o.yaw + i * Math.PI / 2), 0, Math.sin(o.yaw + i * Math.PI / 2)]), limbs = [], tips = [], r0 = H * g.girth
  // A limb is a polyline of straight runs; children leave it at right angles and turn up again.
  const grow = (p, d, L, r, level, t0, from) => {
    const pts = [p]; let q = p, dir = d, left = L, runs = 0
    while (left > L * 0.12 && runs < 4) {
      const run = runs === 0 ? left * (d[1] > 0.5 ? 1 : rng.range(0.35, 0.6)) : left * rng.range(0.45, 0.8)
      q = mad(q, dir, run); pts.push(q); left -= run; runs++
      dir = dir[1] > 0.5 ? rng.pick(axes) : UP // horizontal runs turn up, rising ones turn out
      if (d[1] > 0.5 && level === 0) break
    }
    const limb = { pts: elbows(pts, r * 2.2), r, level, t0, t1: t0 + L / (H * 1.6), from }; limbs.push(limb)
    const total = limb.pts.reduce((s, x, i) => i ? s + dist(x, limb.pts[i - 1]) : 0, 0)
    if (level >= g.tiers) { tips.push({ p: limb.pts[limb.pts.length - 1], d: norm(sub(limb.pts[limb.pts.length - 1], limb.pts[limb.pts.length - 2])), t: limb.t1, level }); return }
    // Children along the limb, each out along an axis it does not already follow.
    const kids = level === 0 ? Math.round(g.arms) : rng.int(2, 3)
    for (let i = 0; i < kids; i++) {
      const s = level === 0 ? mix(kind === 'table' ? 0.75 : 0.3, 0.92, (i + 0.5) / kids) : mix(0.55, 1, rng.next()), at = atLen(limb.pts, s * total), here = norm(sub(at.next, at.p))
      const choices = axes.filter(a => Math.abs(dot(a, here)) < 0.5), out = level === 0 ? axes[(i + rng.int(0, 3)) % 4] : rng.pick(choices.length ? choices : axes)
      const LL = (level === 0 ? H * mix(0.35, 0.6, g.spread) * (kind === 'table' ? 1.3 : 1.15 - s * 0.5) : L * rng.range(0.45, 0.7))
      grow(at.p, kind === 'table' && level === 0 ? out : out, LL, r * (level === 0 ? 0.62 : 0.68), level + 1, mix(limb.t0, limb.t1, s), at.p)
    }
  }
  grow([0, 0, 0], UP, H * (kind === 'table' ? 0.62 : kind === 'candelabra' ? 0.5 : 0.82), r0, 0, 0, null)
  stockRoots(ctx, m, r0)
  m.angular = { square: o.square, facets: 0 }
  for (const l of limbs) {
    const pts = l.pts, n = pts.length - 1, ph = frac(l.t0 * 3.7)
    m.at(); tube(m, pts, { keepRoot: true, sides: ctx.sides(12), cap: l.level >= g.tiers ? 'round' : 'none', radius: t => l.r * mix(1.15, 0.7, t) * (l.level ? 1 : 1 + 0.9 * Math.exp(-t * 14)), paint: (t, a, p) => { const T = mix(l.t0, l.t1, t), edge = Math.abs(Math.sin(a * 2)) ** 14; m.root(pts[Math.round(t * n)], UP, false).bind(clamp(T), ph).flex(0).skin(0.25, 0.55).ink(ctx.mark(pal.stemAt(clamp(0.1 + T * 0.8)).map(c => c * (0.8 + 0.3 * edge)), p, T), ctx.ground(p)).glow(pal.glow, edge * (0.25 + 0.45 * T) * ctx.lit) } })
  }
  m.angular = null
  // Leaves: square panels in loose tiles, faces turned to the light, lined up with the grid.
  for (const tip of tips) {
    const ph = frac(tip.t * 5.3 + tip.p[0]), s = H * g.leafSize
    m.bind(clamp(tip.t), ph)
    if (rng.chance(o.lantern)) { // a lit cube on a thread instead
      const L = H * rng.range(0.05, 0.1), e = mad(tip.p, UP, -L); m.at().anchor(tip.p, UP); m.held = true; tube(m, [tip.p, e], { sides: 4, cap: 'none', radius: () => r0 * 0.08, paint: t => m.flex(L * 0.5, t, ph).ink(pal.threadAt(t)).glow() }); m.held = false
      m.at(frame(mad(e, UP, -s * 0.5), UP, axes[0]), s * 0.45).anchor(tip.p, UP).flex(L * 0.5 / (s * 0.45), 1, ph).skin(0.7, 0.9, 0.3).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit); box(m, [1, 1, 1], 0.12, null); m.at(); continue
    }
    for (let i = 0, n = rng.int(5, 10); i < n; i++) {
      const a = rng.pick(axes), b = rng.pick([-1, 0, 1]), c = add(add(tip.p, mul(a, s * (1.2 + rng.next() * 1.2))), [0, s * (0.6 + rng.next() * 1.4) * (b + 1.2), 0]), nrm = norm(add(o.sun, mul(rng.dir(), 0.35))), f = frame(c, nrm, axes[0])
      m.at().anchor(tip.p, UP); m.held = true; tube(m, [tip.p, mad(c, nrm, -s * 0.05)], { sides: 4, cap: 'none', radius: t => r0 * 0.12 * (1 - t * 0.5), paint: t => m.flex(s * 0.25, t * 0.5, ph).skin(0.4, 0.5).ink(pal.stemAt(0.85)).glow(pal.glow, t * 0.3 * ctx.lit) }); m.held = false
      panel(ctx, m, f, s * rng.range(0.75, 1.1), ph + i * 0.07, tip.p, o.cells)
    }
  }
  m.at()
}
/** The point at arc length s along a polyline, and the one after it. */
const atLen = (pts, s) => { let acc = 0; for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); if (acc + d >= s) return { p: lerp(pts[i - 1], pts[i], (s - acc) / (d || 1)), next: pts[i] }; acc += d } return { p: pts[pts.length - 1], next: mad(pts[pts.length - 1], norm(sub(pts[pts.length - 1], pts[pts.length - 2])), 1) } }
