// What spreads over the ground. Each takes (ctx, mesh, skeleton). Roots carry the plant's light outwards: along runs 0 at the foot to 1 at the far end.
import { add, clamp, cross, GOLDEN, mad, mix, mul, norm, smooth, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { PROFILES, tube, turned } from '../core/shapes.js'

/** Walk a forking network over the floor. draw(points, r0, r1, from, to, phase, level) per stretch, knot(point, radius, along, phase) at forks. */
function network(ctx, sk, { thick, levels, forks, wander, hug }, draw, knot) {
  const rng = ctx.rng, foot = sk.limbs[0].nodes[0], n = Math.round(ctx.g.rootCount ?? 6), L = ctx.height * 0.62 * (ctx.g.rootReach ?? 1), seed = rng.range(0, 99), a0 = rng.next()
  const go = (p, a, len, r, along, level, phase) => {
    const N = ctx.k(9, 4), pts = [p], step = len / N, r1 = r * 0.62, end = along + len / (L * 1.75)
    for (let i = 1; i <= N; i++) { a += noise(p[0] / L * 5 + seed, p[2] / L * 5, level * 3.1) * wander + rng.range(-0.1, 0.1); const t = i / N, hump = level === 0 ? (1 - t) ** 2 * r * hug : 0; p = [p[0] + Math.cos(a) * step, hump + mix(r, r1, t) * 0.35 + Math.max(0, noise(p[0] / L * 9, seed, p[2] / L * 9)) * r * 0.8, p[2] + Math.sin(a) * step]; pts.push(p) }
    const last = level >= levels
    draw(pts, r, last ? r * 0.12 : r1, along, Math.min(1, end), phase, last)
    if (last) return knot?.(p, r, Math.min(1, end), phase, true)
    knot?.(p, r1, end, phase, false)
    const k = rng.int(...forks); for (let i = 0; i < k; i++) go(p, a + ((k > 1 ? i / (k - 1) : 0.5) - 0.5) * rng.range(0.9, 1.5), len * rng.range(0.62, 0.95), r1, end, level + 1, phase + i * 0.07)
  }
  for (let i = 0; i < n; i++) { const a = (i + a0 + rng.range(-0.25, 0.25)) / n * TAU, s = foot.r * 0.7; go([foot.p[0] + Math.cos(a) * s, thick * ctx.height * hug * 0.8, foot.p[2] + Math.sin(a) * s], a, L * 0.36 * rng.range(0.75, 1.2), ctx.height * thick * rng.range(0.8, 1.2), 0, 0, i / n) }
}
export const ROOTS = {
  none() {},
  /** A thin lit net, like nerves on the soil, with a bud at every fork. */
  web(ctx, m, sk) {
    const pal = ctx.pal
    network(ctx, sk, { thick: 0.0075, levels: 3, forks: [1, 3], wander: 0.5, hug: 2 }, (pts, r0, r1, a, b, ph) => tube(m, pts, { sides: ctx.sides(6), radius: t => mix(r0, r1, t), cap: 'point', paint: t => { const s = mix(a, b, t); m.bind(0, 0).flex(0, s, ph).skin(0.5, 0.6).ink(pal.stemAt(0.15 + s * 0.8), 0.8).glow(pal.glow, (0.75 - 0.3 * s) * ctx.lit) } }),
      (p, r, s, ph, end) => { const k = r * (end ? 2.6 : 2.2); turned(m, [p[0], Math.max(0, p[1] - k * 0.8), p[2]], [0, 1, 0], k, PROFILES.ball, { sides: ctx.sides(8), paint: v => m.bind(0, 0).flex(0, s, ph).skin(0.6, 0.7).ink(pal.nubAt(0.4 + v * 0.6), 0.6 + 0.4 * v).glow(pal.glow2, (end ? 0.95 : 0.6) * ctx.lit) }) })
  },
  /** Heavy arms that sprawl, knuckled, half out of the ground. */
  sprawl(ctx, m, sk) {
    const pal = ctx.pal, girth = clamp((sk.limbs[0].nodes[0].r / ctx.height) * 0.42, 0.012, 0.05)
    network(ctx, sk, { thick: girth, levels: 1, forks: [1, 2], wander: 0.7, hug: 1.6 }, (pts, r0, r1, a, b, ph, last) => tube(m, pts, { sides: ctx.sides(10), radius: t => mix(r0, r1, t ** 0.8) * (1 + 0.12 * Math.sin(t * 19 + ph * 30)), cap: last ? 'point' : 'round', paint: t => { const s = mix(a, b, t); m.bind(0, 0).flex(0, s, ph).skin(0.25, 0.6).ink(ctx.mark(pal.stemAt(0.1 + s * 0.9), pts[Math.round(t * (pts.length - 1))], s), 0.75).glow(pal.glow, smooth(0.5, 1, s) * 0.5 * ctx.lit) } }))
  },
  /** Cables that leave the ground in loops and dive back, feelers at their ends. */
  loops(ctx, m, sk) {
    const pal = ctx.pal, rng = ctx.rng, foot = sk.limbs[0].nodes[0], n = Math.round(ctx.g.rootCount ?? 6), L = ctx.height * 0.5 * (ctx.g.rootReach ?? 1)
    for (let i = 0; i < n; i++) { const a = i * GOLDEN + rng.range(-0.3, 0.3), l = L * rng.range(0.6, 1.2), w = ctx.height * 0.011 * rng.range(0.7, 1.3), hops = rng.int(1, 3), tw = rng.range(-0.7, 0.7), N = ctx.k(30, 12), pts = Array.from({ length: N + 1 }, (_, j) => { const t = j / N, b = a + tw * t; return [foot.p[0] + Math.cos(b) * (foot.r * 0.6 + l * t), Math.abs(Math.sin(t * Math.PI * hops)) * l * 0.28 * (1 - t * 0.6) + w * 0.3, foot.p[2] + Math.sin(b) * (foot.r * 0.6 + l * t)] }); tube(m, pts, { sides: ctx.sides(8), radius: t => w * (1.3 - t), cap: 'point', paint: t => m.bind(0, 0).flex(0, t, i / n).skin(0.4, 0.65).ink(pal.stemAt(0.2 + t * 0.8), 0.6 + 0.4 * clamp(pts[Math.round(t * N)][1] / w)).glow(pal.glow, 0.5 * ctx.lit) }) }
  },
}
