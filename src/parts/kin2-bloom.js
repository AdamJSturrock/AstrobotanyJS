// Team kin2: flowers and catkins for kin trees. Each is drawn round a pivot it shares with the twig or bark it grows from.
import { add, clamp, cross, frame, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'

/**
 * A pea flower along +y of frame f, `size` long: a banner thrown back, two wings and a keel. a: how far gone, the keel lit and
 * curled into a hook. o: { ink rgb, phase, sway metres, along0 }.
 */
export function pea(ctx, m, f, size, a, { ink, phase = 0, sway, along0 = 0 } = {}) {
  const pal = ctx.pal, c = ink ?? pal.disc, s = sway ?? size * 0.3, go = smooth(0.2, 0.9, a)
  m.at(f, size)
  const fl = v => m.flex(s / size, along0 + (1 - along0) * v, phase)
  const petal = (pos, glowAt) => surface(m, 2, 3, pos, { thin: true, paint: (u, v) => fl(0.3 + 0.7 * v).skin(0.8, 0.45).ink(blend(c, pal.rim, v * 0.35 + (glowAt ? 0 : 0.1)), 0.65 + 0.35 * v).glow(pal.glow2, (glowAt ? glowAt(u, v) : 0) * ctx.lit) })
  tube(m, [[0, 0, 0], [0, 0.2, 0.02], [0, 0.32, 0]], { sides: 3, cap: 'point', radius: t => t < 1e-6 ? 0 : 0.03, paint: t => fl(t * 0.3).skin(0.4, 0.4).ink(pal.stemAt(0.7)).glow() })
  petal((u, v) => { const x = (u - 0.5) * 0.7 * Math.sin(Math.PI * Math.min(1, 0.15 + v)) ** 0.5, b = 0.6 + v * 1.1; return [x, 0.3 + Math.cos(b) * v * 0.5, Math.sin(b) * v * 0.5 + Math.abs(x) * 0.3] })
  for (const sd of [-1, 1]) petal((u, v) => [sd * (0.06 + u * 0.18 + v * 0.1), 0.32 + v * 0.42, -0.04 - v * 0.08 + u * 0.06])
  petal((u, v) => { const x = (u - 0.5) * 0.16 * (1 - v * 0.6), k = go * 1.4 * v * v; return [x, 0.32 + v * 0.5 * Math.cos(k), -0.08 - Math.abs(x) * 0.6 - v * 0.5 * Math.sin(k) * 0.6] }, (u, v) => v * v * go * 0.9)
  m.at()
}

/** A polyp: a soft club with a ring of short lit arms round its mouth, along +y of f. For flowers that turned into animals. */
export function polyp(ctx, m, f, size, a, { phase = 0, arms = 7, ink } = {}) {
  const pal = ctx.pal, c = ink ?? pal.disc
  m.at(f, size)
  turned(m, [0, 0, 0], [0, 1, 0], 1, [[0, 0], [0.09, 0.05], [0.07, 0.3], [0.13, 0.55], [0.15, 0.68], [0.07, 0.72], [0, 0.7]], { sides: ctx.sides(8), paint: v => m.flex(0.12, v * 0.6, phase).skin(0.75, 0.6).ink(blend(c, pal.discAt(0.3 + v * 0.6), 0.25 * v), 0.6 + 0.4 * v).glow(pal.glow, v * 0.25 * ctx.lit) })
  for (let i = 0; i < arms; i++) { const g = i / arms * TAU, N = 5, pts = Array.from({ length: N + 1 }, (_, j) => { const t = j / N, r = 0.12 + t * 0.28, y = 0.68 + Math.sin(t * 2.4) * 0.22 - t * t * 0.1; return [Math.cos(g) * r, y, Math.sin(g) * r] })
    tube(m, pts, { sides: 3, cap: 'point', radius: t => t < 1e-6 ? 0 : 0.025 * (1 - t * 0.6), paint: t => m.flex(0.25, 0.6 + 0.4 * t, phase + i * 0.05).skin(0.7, 0.5).ink(blend(c, pal.threadAt(t), 0.4 + 0.6 * t)).glow(pal.glow2, t * t * (0.3 + 0.6 * a) * ctx.lit) }) }
  m.at()
}

/** A cluster of flowers on the bark or a twig at limb point q, facing out: peas on Earth, polyps among them further gone. */
export function cluster(ctx, m, q, out, size, a, { n = 5, ink, phase = 0, rng = ctx.rng } = {}) {
  m.bind(q.flex, q.phase)
  for (let i = 0; i < n; i++) {
    const d = norm(add(add(out, mul(rng.dir(), 0.7)), [0, 0.25, 0])), p = mad(q.p, out, q.r * 0.8), s = size * rng.range(0.75, 1.15)
    const f = frame(p, d, cross(d, [0, 1, 0])); m.at(); m.anchor(q.p, out)
    if (rng.next() < smooth(0.35, 0.95, a)) polyp(ctx, m, { ...f }, s * 1.3, a, { phase: phase + i * 0.1, ink }); else pea(ctx, m, f, s, a, { ink, phase: phase + i * 0.1, sway: s * 0.25 })
  }
  m.at()
}
