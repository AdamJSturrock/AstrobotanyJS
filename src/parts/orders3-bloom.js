// Flowers of the asterid orders: twisted trumpets, scorpion coils and four-lobed clouds.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { limbTube } from './stems.js'
import { leaf, leafShape } from './leaves.js'
import { stock } from '../grow.js'
import { along, around, droop, leafFrame, nodeAt, out, stalk, twoFaced, UP } from './orders3.js'
import { quiet } from './orders3.js'

/** One plant's kind of trumpet. */
export const trumpetKind = r => ({
  n: r.pick([5, 5, 5, 4, 6]), tube: r.range(0.8, 2), throat: r.range(0.24, 0.4), base: r.range(0.1, 0.16), flare: r.range(1.2, 1.9), lobe: r.range(0.2, 0.55), skew: r.range(0.66, 0.9),
  twist: r.range(0.8, 1.7) * r.sign(), ruffle: r.range(0, 0.05), fringe: r.int(16, 36), fringeLen: r.range(0.22, 0.5), stripes: r.range(0.2, 0.7), spots: r.chance(0.55), sepals: r.range(0.3, 0.7),
})

/**
 * A trumpet on frame f, R the radius of its open mouth. open 0: a furled spiral bud, 1: a flat or flared pinwheel. Lobes are skewed to one side,
 * and the twist that winds the bud stays in the open flower, so the lobes overlap like the vanes of a pinwheel.
 */
export function trumpet(ctx, m, f, R, o, open, phase) {
  const { pal, rng } = ctx, vt = 0.42, n = o.n, Lb = 1 - o.throat * 0.6, ex = Math.log(0.5) / Math.log(o.skew), op = smooth(0, 1, open), tw = mix(2.8 * Math.sign(o.twist), o.twist, op), lit = ctx.lit, seed = rng.range(0, 50)
  const bump = x => Math.sin(Math.PI * x ** ex) ** 1.3, lobeX = (a, s) => { const x = ((a - tw * s) * n / TAU) % 1; return x < 0 ? x + 1 : x }
  const K = 24, arc = [[0, 0]]; for (let i = 1; i <= K; i++) { const s = (i - 0.5) / K, phi = mix(0.3, o.flare, s ** 0.7), q = arc[i - 1]; arc.push([q[0] + Math.sin(phi) / K, q[1] + Math.cos(phi) / K]) }
  const arcAt = s => { const g = clamp(s) * K, i = Math.min(K - 1, Math.floor(g)), t = g - i; return [mix(arc[i][0], arc[i + 1][0], t), mix(arc[i][1], arc[i + 1][1], t)] }
  const th0 = o.throat * mix(0.62, 1, op)
  const pos = (u, v) => {
    const a = u * TAU
    if (v <= vt) { const s = v / vt, r = mix(o.base, th0, s ** 1.5) * (1 + 0.08 * Math.sin(Math.PI * s)); return [Math.cos(a) * r, s * o.tube, Math.sin(a) * r] }
    const s = (v - vt) / (1 - vt), b = bump(lobeX(a, s)), l = 1 - o.lobe * (1 - b) * smooth(0.15, 1, s), q = arcAt(s * l)
    const rb = th0 * (1 - s) ** 0.8 * (1 + 0.35 * Math.sin(Math.PI * s)) * (1 - 0.3 * (1 - b) * Math.sin(Math.PI * s)), yb = o.tube + s * Lb * 1.25
    const r = mix(rb, th0 + q[0] * Lb, op), y = mix(yb, o.tube + q[1] * Lb, op) + op * (o.ruffle * Math.sin(a * n * 2 + seed) * s * s + 0.05 * b * s)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  const zone = v => v <= vt ? v / vt * 0.4 : 0.4 + (v - vt) / (1 - vt) * 0.6
  m.at(f, R)
  // Sepals hug the foot of the tube.
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, L = o.tube * o.sepals; surface(m, 3, ctx.k(6, 3), (u, v) => { const w = 0.11 * Math.sin(Math.PI * Math.min(1, 0.15 + v)) ** 0.7 * (1 - v * 0.6), x = (u - 0.5) * 2, r = mix(o.base, th0 * 0.8, (v * L / o.tube) ** 1.5) + 0.02 + Math.abs(x) * w * 0.3 + v * 0.06 * (1 - op * 0.3); return [Math.cos(a) * r - Math.sin(a) * x * w, v * L, Math.sin(a) * r + Math.cos(a) * x * w] }, { thin: true, paint: (u, v) => m.flex(0.05, v * 0.3, phase).skin(0.4, 0.4).ink(pal.leafAt(0.2 + v * 0.4), 0.6 + 0.4 * v).glow() }) }
  twoFaced(m, ctx.k(n * 9, 20), ctx.k(20, 10), pos, 0.012,
    (u, v, p) => { const a = u * TAU, s = clamp((v - vt) / (1 - vt)), b = v > vt ? bump(lobeX(a, s)) : bump(lobeX(a, 0)), str = (1 - b) ** 6 * o.stripes; m.flex(0.3, zone(v), phase + u).skin(0.6, 0.4).ink(ctx.mark(lerp(pal.backAt(0.15 + zone(v) * 0.85), pal.top, str), m.world(p), 0.8), 0.6 + 0.4 * zone(v)).glow(pal.glow, b ** 4 * s * 0.25 * op * lit) },
    (u, v, p) => {
      const a = u * TAU, s = clamp((v - vt) / (1 - vt)), b = bump(lobeX(a, s)), deep = 1 - smooth(0.1, 0.6, zone(v)), [f1] = o.spots ? cells(p[0] * 9 + seed, p[1] * 9, p[2] * 9) : [1], dot = smooth(0.24, 0.12, f1) * smooth(0.35, 0.5, zone(v)) * (1 - smooth(0.55, 0.75, zone(v))), guide = (1 - b) ** 10 * smooth(0.3, 0.6, zone(v)) * (1 - s)
      const c = lerp(lerp(pal.discAt(0.2 + zone(v) * 0.8), pal.throat, deep * 0.8), pal.tip, dot * 0.8)
      m.flex(0.3, zone(v), phase + u).skin(0.7, 0.45, 0.1).ink(ctx.mark(c, m.world(p), 0.8), 0.45 + 0.55 * smooth(0, 0.6, zone(v))).glow(pal.glow, (deep * 0.5 + guide * 0.6 + b ** 6 * s * 0.25) * op * lit)
    })
  if (op > 0.55) {
    // The fringe: a ring of hairs standing in the throat, each with a lit bead.
    const y0 = o.tube * 0.98, k = ctx.count(o.fringe * 0.7)
    for (let i = 0; i < k; i++) { const a = (i + rng.next() * 0.4) / k * TAU, l = o.fringeLen * rng.range(0.7, 1.2) * op, r0 = th0 * 0.92, pts = Array.from({ length: 6 }, (_, j) => { const t = j / 5, r = r0 - t * l * 0.25 + t * t * l * 0.55; return [Math.cos(a + t * 0.4) * r, y0 + t * l * 0.85, Math.sin(a + t * 0.4) * r] }); tube(m, pts, { sides: 3, cap: 'none', radius: t => 0.014 * (1.2 - t * 0.7), paint: t => m.flex(0.3, 0.4 + t * 0.2, phase + a / TAU).skin(0.6, 0.5).ink(pal.threadAt(t)).glow(pal.glow2, t ** 3 * 0.6 * lit) }); turned(m, pts[5], norm(sub(pts[5], pts[4])), 0.022, PROFILES.ball, { sides: 5, paint: () => m.ink(pal.tip).glow(pal.glow2, 0.8 * lit) }) }
    // Style, split into two curled lips.
    const top = o.tube + 0.12 * op; tube(m, [[0, 0.05, 0], [0, o.tube * 0.5, 0], [0.01, top, 0]], { sides: 5, radius: t => 0.035 * (1 - t * 0.4), paint: t => m.flex(0.3, t * 0.45, phase).skin(0.5, 0.6).ink(pal.discAt(0.6 + t * 0.3)).glow(pal.glow, t * 0.4 * lit) })
    for (const s of [-1, 1]) turned(m, [0.01, top, 0], [s * 0.7, 0.8, 0], 0.035, PROFILES.drop, { sides: 5, bend: v => [s * v * v * 0.03, 0, 0], paint: v => m.ink(pal.tip).glow(pal.glow2, v * 0.8 * lit) })
  }
  m.at()
}

/** Pinwheels: cushions, spires, shrubs and torches of twisted trumpets. */
export function pinwheel(ctx, m) {
  const { rng, g, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ cushion: 2, spire: 3, shrub: 2, torch: 2 })), o = ctx.once('trumpet', trumpetKind), shape = ctx.once('leaf', r => ({ ...leafShape(r), wide: r.range(0.9, 1.3), lobes: 0, cup: r.range(0, 0.3) }))
  if (plan === 'shrub') { o.flare = Math.max(o.flare, 1.6); o.tube = Math.max(o.tube, 1.4) }
  const G = new Grower(rng.fork('form')), r0 = H * g.girth, a0 = rng.range(0, TAU), spots = [], Rf = H * g.bloom
  if (plan === 'cushion') for (let i = 0, n = g.arms + 1; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = a0 + i * GOLDEN; G.limb([Math.cos(a) * q * H * 0.12, 0, Math.sin(a) * q * H * 0.12], out(a, q * 0.7 + 0.05), H * rng.range(0.25, 0.45) * (1.1 - q * 0.4), { r0: r0 * 0.8, r1: r0 * 0.6, steps: 6, wander: 0.2, depth: 1 }) }
  else if (plan === 'spire') for (let i = 0, n = rng.int(2, 5); i < n; i++) { const a = a0 + i / n * TAU + rng.range(-0.4, 0.4); G.limb([Math.cos(a) * r0 * 2, 0, Math.sin(a) * r0 * 2], out(a, rng.range(0.1, 0.35)), H * rng.range(0.75, 1.05), { r0, r1: r0 * 0.55, steps: 16, wander: 0.15, curl: rng.range(0.7, 1.7), curlAxis: droop(a), depth: 1 }) }
  else if (plan === 'shrub') { const grow = (p, d, L, r, lv, from) => { const l = G.limb(p, d, L * rng.range(0.8, 1.15), { r0: r, r1: r * 0.75, steps: 6, wander: 0.35, rise: 0.15, depth: lv, from }); if (lv < 2) for (let k = 0; k < 2; k++) { const q = nodeAtRaw(l, rng.range(0.55, 0.9)); grow(q.p, norm(add(q.dir, mul(around(q.dir, rng.range(0, TAU)), rng.range(0.7, 1.2)))), L * 0.7, q.r * 0.8, lv + 1, q) } }; for (let i = 0; i < 3; i++) grow([0, 0, 0], out(a0 + i * 2.1, rng.range(0.4, 0.8)), H * 0.5, r0 * 1.2, 0) }
  else { G.limb([0, 0, 0], out(a0, rng.range(0, 0.12)), H * rng.range(0.55, 0.75), { r0: r0 * 1.8, r1: r0 * 1.2, steps: 14, wander: 0.1, depth: 1 }) }
  const sk = G.done()
  stock.roots(ctx, m, sk)
  for (const l of sk.limbs) limbTube(ctx, m, l, { sides: 9, color: (t, T) => ctx.pal.stemAt(0.15 + T * 0.7) })
  // Opposite leaves, each pair turned a quarter from the last.
  for (const l of sk.limbs) along(l, plan === 'cushion' ? 0.05 : 0.1, plan === 'torch' ? 0.82 : 0.9, H * (plan === 'cushion' ? 0.1 : 0.09) / Math.max(0.3, g.coverDensity), (q, i, k) => { m.at().bind(q.flex, q.phase); for (const s of [0, Math.PI]) { const side = around(q.dir, i * 1.5708 + s + q.phase * 7), f = leafFrame(mad(q.p, side, q.r * 0.8), add(side, mul(q.dir, plan === 'cushion' ? 0.2 : 0.9))); quiet(m, 0.35, () => leaf(ctx, m, f, H * g.leafSize * mix(1.2, 0.6, i / k) * rng.range(0.85, 1.1), shape, { phase: q.phase + s * 0.05, tone: -0.05 })) } })
  if (plan === 'cushion') for (let i = 0, n = 9; i < n; i++) { const a = a0 + i * GOLDEN * 2, f = leafFrame([Math.cos(a) * H * 0.05, 0.004 * H, Math.sin(a) * H * 0.05], [Math.cos(a), 0.12, Math.sin(a)]); m.at().bind(0, 0); quiet(m, 0.35, () => leaf(ctx, m, f, H * g.leafSize * 1.6, shape, { phase: i / n, tone: -0.12 })) }
  for (const l of sk.limbs) {
    if (plan === 'cushion') { spots.push({ q: nodeAt(l, 1), d: norm(add(l.dir, [0, 0.8, 0])), open: rng.range(0.15, 1) ** 0.5, size: 1, len: 0.15 }); continue }
    if (plan === 'torch') { const q = nodeAt(l, 1); for (let i = 0, n = rng.int(5, 9); i < n; i++) { const a = i * GOLDEN, k = Math.sqrt((i + 0.5) / n); spots.push({ q, d: norm(add(add(out(a, k * 1.4), mul([-Math.sin(a), 0, Math.cos(a)], 0.5 * k)), mul(q.dir, 0.3))), open: clamp(k * 1.3 - 0.1 + rng.range(-0.2, 0.2)), size: 0.9, len: 0.05 + k * 0.3 }) } along(l, 0.62, 0.85, H * 0.12, (q, i) => spots.push({ q, d: norm(add(around(q.dir, i * 2.4), [0, 1.2, 0])), open: rng.range(0, 0.4), size: 0.7, len: 0.25 })); continue }
    if (plan === 'shrub') { if (l.depth >= 1 || !sk.limbs.some(c => c !== l)) spots.push({ q: nodeAt(l, 1), d: norm(add(l.dir, [0, 0.4, 0])), open: rng.range(0.3, 1), size: 1, len: 0.4 }); continue }
    along(l, 0.5, 0.97, H * 0.15, (q, i, k) => { const w = rng.int(1, 2); for (let j = 0; j < w; j++) { const side = around(q.dir, i * 1.5708 + j / w * TAU + 0.6), d = norm(add(add(side, mul(q.dir, 0.9)), [0, 0.5, 0])); spots.push({ q, d, open: clamp(1.15 - i / k * 1.2 + rng.range(-0.15, 0.15)), size: mix(1, 0.75, i / k), len: 0.25 }) } })
  }
  for (const s of spots.slice(0, 34)) {
    const { q } = s, R = Rf * s.size * mix(0.55, 1, s.open), ph = q.phase + rng.range(0, 0.3), side = norm(sub(s.d, mul(q.dir, s.d[0] * q.dir[0] + s.d[1] * q.dir[1] + s.d[2] * q.dir[2])))
    m.at().bind(q.flex, q.phase)
    const st = stalk(ctx, m, mad(q.p, side, q.r * 0.6), s.d, norm(add(s.d, [0, 0.6, 0])), R * (0.3 + s.len * 4), R * 0.09, { sway: 0, phase: ph, turn: 1.2 })
    trumpet(ctx, m, frame(st.end, st.dir), R, o, s.open, ph)
  }
}
/** A point on a limb that is still growing (before done()). */
const nodeAtRaw = (l, t) => { const N = l.nodes, f = clamp(t) * (N.length - 1), i = Math.min(N.length - 2, Math.floor(f)), a = N[i], b = N[i + 1], u = f - i; return { p: lerp(a.p, b.p, u), dir: norm(sub(b.p, a.p)), r: mix(a.r, b.r, u), len: mix(a.len, b.len, u), phase: mix(a.phase, b.phase, u) } }
