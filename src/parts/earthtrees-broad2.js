// More broadleaf trees answered: lowering banyans, jelly blossom and fire maples.
import { add, clamp, cross, frame, GOLDEN, mad, mix, mul, norm, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { stock } from '../grow.js'
import { around, foot, glassTurned, line, walk, wood } from './earthtrees.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]

/** A round leathery pad facing up on a short stalk, veins running out from the middle and a lit seam round the edge. */
function pad(ctx, m, q, p, r, ph, o) {
  const { pal, rng } = ctx, f = frame(p, norm(add(UP, mul(rng.dir(), 0.18)))), cup = rng.range(-0.08, 0.14), tone = rng.range(-0.1, 0.12), sp = rng.range(0, TAU)
  m.at().bind(q.flex, q.phase); tube(m, [q.p, mad(mad(q.p, sub(p, q.p), 0.5), UP, r * 0.15), mad(p, UP, -r * 0.02)], { sides: 4, cap: 'none', radius: t => r * 0.05 * (1.3 - t * 0.6), paint: t => m.flex(r * 0.3, t * 0.4, ph).skin(0.3, 0.5).ink(pal.stemAt(0.7 + t * 0.2)).glow() })
  m.at(f, r).root([0, 0, 0], [0, 1, 0]); m.held = true
  surface(m, ctx.k(o.lobes * 6, 14), ctx.k(6, 4), (u, v) => { const a = u * TAU, notch = 1 - 0.14 * Math.abs(Math.cos(a * o.lobes / 2 + sp)) ** 6, w = v * notch; return [Math.cos(a) * w, cup * v * v + 0.05 * Math.sin(a * o.waves + sp) * v ** 3, Math.sin(a) * w] }, { thin: true, loop: true, paint: (u, v) => { const vein = Math.abs(Math.cos(u * TAU * o.veins / 2)) ** 30 * smooth(0.1, 0.4, v), edge = smooth(0.88, 1, v); m.flex(0.3, 0.4 + v * 0.6, ph).skin(0.7, 0.6).ink(pal.leafAt(clamp(0.25 + tone + v * 0.5 + vein * 0.2)), 0.65 + 0.35 * v).glow(pal.glow, (vein * 0.4 + edge * 0.6) * ctx.lit) } })
  m.held = false; m.at()
}

/** An aerial root still on its way down: a cord that ends in a clear bulb with a lit core and fine hairs feeling for the ground. */
function lowering(ctx, m, q, L, w, ph) {
  const { pal, rng } = ctx, N = ctx.k(16, 8), cq = rng.range(0, TAU), pts = walk(mad(q.p, DOWN, q.r * 0.6), DOWN, L, N, (e, t) => add(steer(e, DOWN, 0.3), [Math.cos(cq + t * 5) * 0.03, 0, Math.sin(cq + t * 5) * 0.03])), end = pts[N], b = w * 3.2, A = L * 0.18
  m.at().bind(q.flex, q.phase).root(q.p, DOWN); m.held = true
  tube(m, pts, { sides: ctx.sides(5), cap: 'none', radius: t => w * (1.3 - t * 0.6), paint: t => m.flex(A, t * 0.92, ph).skin(0.4, 0.5).ink(pal.threadAt(0.1 + t * 0.4)).glow(pal.glow, smooth(0.6, 1, t) * 0.35 * ctx.lit) })
  turned(m, mad(end, DOWN, b * 0.6), DOWN, b * 0.45, PROFILES.ball, { sides: ctx.sides(7), paint: () => m.flex(A, 0.97, ph).skin(0.7, 0.9).ink(pal.tip).glow(pal.glow2, 0.95 * ctx.lit) })
  glassTurned(m, mad(end, DOWN, -b * 0.1), DOWN, b * 0.55, PROFILES.drop, { sides: ctx.sides(8), paint: v => m.flex(A, 0.92 + v * 0.08, ph).skin(0.9, 1, 0.3).ink(pal.discAt(0.4 + v * 0.4)).glow(pal.glow, v * 0.4 * ctx.lit) })
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + cq, s = mad(end, DOWN, b * 1.6), d = norm([Math.cos(a) * 0.6, -1, Math.sin(a) * 0.6]); tube(m, [s, mad(s, d, b * 0.9), add(mad(s, d, b * 1.7), [0, b * 0.3, 0])], { sides: 3, cap: 'point', radius: t => w * 0.32 * (1 - t), paint: t => m.flex(A, 1, ph).skin(0.6, 0.5).ink(pal.threadAt(0.6 + t * 0.4)).glow(pal.glow2, t * 0.8 * ctx.lit) }) }
  m.held = false; m.at()
}

/** Lowering banyans: one trunk of fused cords, long level limbs, roots coming down from them all along; the ones that landed are trunks now. */
export function banyan(ctx, m) {
  const { rng, g, pal, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ grove: 3, young: 2, walker: 2 })), r0 = H * g.girth, top = H * g.limbHeight, o = rng.range(0, 99), cords = rng.int(5, 9), tw = rng.range(1, 2.6) * rng.sign()
  const padO = ctx.once('pad', r => ({ lobes: r.int(5, 9), veins: r.int(9, 16), waves: r.int(3, 6) })), bark = (t, a, p) => { const c = ctx.mark(pal.stemAt(0.05 + t * 0.7), p, t), k = noise(p[0] / r0 * 3 + o, p[1] / r0 * 1, p[2] / r0 * 3); return c.map(x => x * (0.75 + 0.35 * smooth(-0.3, 0.4, k))) }
  const fluted = n => (a, t) => 1 - 0.2 * Math.abs(Math.cos(a * n / 2)) ** 1.5
  stock.roots(ctx, m, foot(r0 * 1.4))
  // The hub: a trunk, or for a walker only the knot that is left where the old trunk rotted away, held up by its children.
  const hub = [rng.range(-1, 1) * r0, top, rng.range(-1, 1) * r0]
  if (plan !== 'walker') wood(ctx, m, line(ctx.k(30, 12), t => [hub[0] * t + Math.sin(t * 4 + o) * r0 * 0.25, t * top * 1.04, hub[2] * t + Math.cos(t * 3 + o) * r0 * 0.25]), t => r0 * (1 - t * 0.25) * (1 + 1.2 * Math.exp(-t * 10)), { sides: cords * 4, twist: tw, section: fluted(cords), bind: t => [t * 0.3, 0.1], skin: [0.2, 0.45], color: bark })
  else for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + o, b = [hub[0] + Math.cos(a) * r0 * 2.2, 0, hub[2] + Math.sin(a) * r0 * 2.2]; wood(ctx, m, line(ctx.k(18, 8), t => [mix(b[0], hub[0], t * t), t * top * 1.03, mix(b[2], hub[2], t * t)]), t => r0 * 0.45 * (1 + Math.exp(-t * 9)), { sides: 12, twist: tw, section: fluted(4), bind: t => [t * 0.3, 0.1], skin: [0.2, 0.45], color: bark }) }
  const n = Math.round(g.limbs), a0 = rng.range(0, TAU), limbs = []
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU + rng.range(-0.35, 0.35), L = H * g.spread * rng.range(0.75, 1.15), dir = [Math.cos(a), 0, Math.sin(a)], side = [-dir[2], 0, dir[0]], lift = rng.range(-0.06, 0.12), wv = rng.range(-0.15, 0.15)
    const pts = line(ctx.k(22, 10), t => add(add(hub, mul(dir, L * t + r0 * 0.4)), add(mul(side, wv * L * Math.sin(t * 3)), [0, L * (lift * t + 0.05 * Math.sin(t * 7 + i) * t - 0.06 * t * t), 0])))
    const ph = i / n, R = t => r0 * 0.55 * (1 - t * 0.7) * (1 + 0.6 * Math.exp(-t * 8))
    limbs.push({ w: wood(ctx, m, pts, R, { sides: 10, bind: t => [0.3 + t * 0.35, ph], skin: [0.2, 0.45], color: (t, a, p) => bark(0.4 + t * 0.4, a, p) }), L, ph })
    for (let k = 0, nk = rng.int(1, 2); k < nk; k++) { const s = rng.range(0.35, 0.7), q = limbs[limbs.length - 1].w.at(s), d = norm(add(mul(q.dir, 0.7), mul(side, (k % 2 ? -1 : 1) * 0.7))), l = L * rng.range(0.4, 0.6), p2 = line(ctx.k(12, 6), t => add(mad(q.p, d, l * t), [0, l * (0.08 * t - 0.05 * t * t), 0])); limbs.push({ w: wood(ctx, m, p2, t => q.r * 0.7 * (1 - t * 0.7), { sides: 8, bind: t => [q.flex + t * 0.25, ph], skin: [0.2, 0.45], color: (t, a, p) => bark(0.6 + t * 0.3, a, p) }), L: l, ph }) }
  }
  // Roots from every limb. The ones that reached the ground thickened into trunks; the rest are still coming down, lit at the tip.
  const landed = plan === 'young' ? g.landed * 0.4 : plan === 'walker' ? Math.min(1, g.landed * 1.5) : g.landed, total = ctx.count(Math.round(g.roots))
  limbs.forEach(({ w, L, ph }, li) => {
    const k = Math.max(2, Math.round(total * L / limbs.reduce((s, x) => s + x.L, 0)))
    for (let j = 0; j < k; j++) {
      const s = mix(0.15, 0.95, (j + rng.range(0.1, 0.9)) / k), q = w.at(s), down = q.p[1] - q.r
      if (rng.chance(landed * (0.5 + s * 0.6))) { const rr = Math.max(q.r * rng.range(0.35, 0.7), H * 0.004), bot = [q.p[0] + rng.range(-1, 1) * rr, 0, q.p[2] + rng.range(-1, 1) * rr], ns = rng.int(3, 5); wood(ctx, m, line(ctx.k(14, 6), t => [mix(q.p[0], bot[0], t), mix(q.p[1] - q.r * 0.3, -rr * 0.2, t), mix(q.p[2], bot[2], t)]), t => rr * (1 + 0.6 * smooth(0.8, 1, t) ** 2 + 0.4 * Math.exp(-t * 14)), { sides: ns * 4, twist: rng.range(-2, 2), section: fluted(ns), bind: t => [q.flex * (1 - t), ph], skin: [0.2, 0.45], color: (t, a, p) => bark(0.3 + (1 - t) * 0.4, a, p) }) }
      else if (rng.chance(0.9)) lowering(ctx, m, q, down * rng.range(0.25, 0.92), Math.max(q.r * 0.2, H * 0.003), ph + j * 0.07)
    }
  })
  // The roof: twigs rise off the top of every limb, higher towards the middle, and carry pads in overlapping layers.
  const twigs = [], nt = ctx.count(Math.round(g.pads / 5)) + 4, Ltot = limbs.reduce((s, x) => s + x.L, 0)
  limbs.forEach(({ w, L, ph }) => { const k = Math.max(2, Math.round(nt * L / Ltot)); for (let j = 0; j < k; j++) { const s = mix(0.1, 1, (j + rng.next()) / k), q = w.at(s), hi = H * g.dome * (1.1 - s * 0.6) * rng.range(0.5, 1.1), d = norm(add(add(UP, mul(q.dir, 0.45)), mul(rng.dir(), 0.3))), tp = walk(q.p, d, hi, ctx.k(7, 4), (e, t) => steer(e, UP, 0.1)); twigs.push({ q, w: wood(ctx, m, tp, t => q.r * 0.5 * (1 - t * 0.75), { sides: 6, bind: t => [q.flex + t * 0.2, ph], skin: [0.2, 0.45], color: (t, a, p) => bark(0.7 + t * 0.3, a, p) }) }) } })
  const np = ctx.count(Math.round(g.pads))
  for (let i = 0; i < np; i++) {
    const { w } = twigs[i % twigs.length], s = rng.range(0.35, 1), q = w.at(s), r = H * g.padSize * rng.range(0.65, 1.2), p = add(q.p, add(mul(around(UP, rng.range(0, TAU)), r * rng.range(0.3, 1.3)), [0, q.r + r * rng.range(0.15, 0.6), 0]))
    pad(ctx, m, q, p, r, q.phase + s * 0.3 + i * 0.01, padO)
  }
  m.at()
}
