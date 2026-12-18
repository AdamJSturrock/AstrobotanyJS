// Team kin2: whole new members for kin trees, larger than a cluster: plumes, rings of young, curtains, croziers, sails, webs.
import { add, clamp, cross, frame, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { blend, hex } from '../core/color.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { kinLeaf } from './kin-leaves.js'
import { FOLIAGE } from './kin-foliage.js'
import { burst, hang, pt } from './kin2.js'

/** A closed drop, point down the axis: beads at thread ends. */
export const DROP = [[0, 0], [0.5, 0.35], [0.9, 1.1], [0.85, 1.9], [0.4, 2.9], [0, 3.9]]

/**
 * A branched plume from a rosette's heart: an upright cream panicle on Earth; further gone it arches over like a sea pen, its
 * side branches strung with lit beads. o: { L length, up, a alien 0..1, phase, ink }.
 */
export function plume(ctx, m, q, { L, up = [0, 1, 0], a = 0, phase = 0, ink } = {}) {
  const pal = ctx.pal, rng = ctx.rng, N = ctx.k(10, 6), out = norm(add(up, mul(perp(up), 0.25))), pts = [], dirs = []
  let p = q.p, d = out
  for (let i = 0; i <= N; i++) { pts.push(p); dirs.push(d); p = mad(p, d, L / N); d = norm(steer(d, [0, -1, 0], (0.03 + 0.2 * a) * (i / N))) }
  const cream = ink ?? blend([0.85, 0.82, 0.68], pal.disc, a * 0.7), stem = blend([0.55, 0.6, 0.35], pal.stemAt(0.8), a)
  m.bind(q.flex, q.phase); m.at(); m.anchor(q.p, up); m.held = true
  const sway = t => m.flex(L * (0.08 + 0.25 * a), t, phase)
  tube(m, pts, { sides: ctx.sides(6), cap: 'point', radius: t => t < 1e-6 ? 0 : L * 0.022 * (1.2 - t), paint: t => sway(t).skin(0.4, 0.5).ink(stem).glow(pal.glow, t * a * 0.4 * ctx.lit) })
  const side = ctx.count(Math.round(N * 2.4))
  for (let i = 0; i < side; i++) {
    const t = 0.25 + 0.72 * (i + 0.5) / side, j = Math.round(t * N), o = pts[j], k = dirs[j], x = perp(k), ang = i * 2.39996 + phase * 7, s = norm(add(add(mul(x, Math.cos(ang)), mul(cross(k, x), Math.sin(ang))), mul(k, 0.6))), l = L * (0.28 - 0.18 * t) * (1 + 0.4 * a), M = 4, br = []
    let e = o, g = s; for (let b = 0; b <= M; b++) { br.push(e); e = mad(e, g, l / M); g = norm(steer(g, [0, -1, 0], 0.12 * a)) }
    tube(m, br, { sides: 3, cap: 'point', radius: u => L * 0.007 * (u < 0.01 ? 0 : 1 - u * 0.6), paint: u => sway(t + (1 - t) * u * 0.6).skin(0.4, 0.5).ink(stem).glow() })
    for (let b = 1; b <= M; b++) { const u = b / M, c = br[b], r = L * (0.014 + 0.012 * a) * (1.1 - u * 0.4); sway(t + (1 - t) * u * 0.6); turned(m, c, g, r, PROFILES.ball, { sides: 5, paint: v => m.skin(0.6, 0.7).ink(blend(cream, pal.nubAt(0.4 + v * 0.6), a)).glow(pal.glow2, (b === M ? 0.9 : 0.25) * a * ctx.lit) }) }
  }
  m.held = false; m.at()
}

/** A cord over the ground from a to b, humped, lit pulses running from a to b. */
export function cord(ctx, m, a, b, w, { hump = 0.4, ph = 0, s0 = 0, s1 = 1, glow = 0.6 } = {}) {
  const pal = ctx.pal, N = ctx.k(12, 6), d = Math.hypot(b[0] - a[0], b[2] - a[2]), pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [mix(a[0], b[0], t) + Math.sin(t * 9 + ph * 7) * d * 0.04, w * 0.4 + Math.abs(Math.sin(t * Math.PI * (1 + Math.round(ph * 3)))) * w * hump * 6 * (1 - t * 0.5), mix(a[2], b[2], t) + Math.cos(t * 7 + ph * 5) * d * 0.04] })
  m.at(); tube(m, pts, { sides: ctx.sides(6), cap: 'point', radius: t => w * (1.2 - t * 0.6), paint: t => { const s = mix(s0, s1, t); m.root(pts[Math.round(t * N)], [0, 1, 0], false).bind(0, 0).flex(0, s, ph).skin(0.3, 0.5).ink(pal.stemAt(0.15 + 0.5 * t), 0.7).glow(pal.glow, glow * ctx.lit) } })
}

/** A young column standing on the ground: fibrous, with whorls of needle sprays; further gone it carries a lit head. */
export function sapling(ctx, m, base, h, { a = 0, ph = 0, lean = [0, 0, 0], bark, leaf, r = h * 0.04 } = {}) {
  const pal = ctx.pal, N = ctx.k(10, 6), pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return add(add(base, [0, h * t, 0]), mul(lean, h * t * t)) }), flex = t => 0.12 * t * t, ribs = 9
  m.at(); tube(m, pts, { sides: ctx.sides(9), keepRoot: true, cap: 'point', radius: t => r * (1 - t * 0.85) * (1 + 0.6 * Math.exp(-t * 12)), section: (q, t) => 1 - 0.1 * Math.abs(Math.cos(q * ribs / 2 + t * 3)) ** 2, paint: (t, q) => m.root(pts[Math.round(t * N)], [0, 1, 0], false).bind(flex(t), ph).flex(0).skin(0.2, 0.35).ink((bark ?? pal.stemAt(0.3)).map(x => x * (0.8 + 0.25 * Math.abs(Math.sin(q * ribs / 2)))), 0.7).glow(pal.glow, smooth(0.85, 1, Math.abs(Math.cos(q * ribs / 2))) * 0.3 * a * ctx.lit) })
  const whorls = 3 + Math.round(h / ctx.height * 12)
  for (let w = 0; w < whorls; w++) {
    const t = 0.35 + 0.6 * w / whorls, o = add(add(base, [0, h * t, 0]), mul(lean, h * t * t)), n = 4
    for (let i = 0; i < n; i++) { const g = i / n * TAU + w * 0.8 + ph * 6, d = norm([Math.cos(g), 0.15 - 0.2 * t, Math.sin(g)]), L = h * (0.32 - 0.25 * t); m.bind(flex(t), ph); kinLeaf(ctx, m, frame(o, d, [0, 1, 0]), L, { type: 'needle', colour: v => leaf(v), sway: L * 0.25, phase: ph + i * 0.1, pivot: o, axis: d, glow: 0.5 + a }) }
  }
  if (a > 0.4) { const top = pts[N]; m.bind(flex(1), ph); FOLIAGE[a > 0.7 ? 'anemone' : 'lantern'](ctx, m, frame(top, [0, 1, 0]), h * 0.18, { pivot: top, axis: [0, 1, 0], sway: h * 0.04, phase: ph }) }
  m.at()
}

/** Threads hanging in a curtain from limb point q, each ending in a lit bead. */
export function rain(ctx, m, q, drop, a, { phase = 0, w } = {}) {
  const pal = ctx.pal, H = ctx.height
  hang(ctx, m, q, drop, (e, d) => { const r = (w ?? H * 0.0016) * (1.6 + 1.6 * a); turned(m, e, d, r, DROP, { sides: 5, paint: v => m.skin(0.7, 0.9).ink(pal.nubAt(0.5 + 0.5 * v)).glow(pal.glow2, (0.3 + 0.6 * a) * ctx.lit) }); return r * 3.9 }, { phase, w: w ?? H * 0.0012, sway: 0.45, wob: 0.02, ink: t => blend(pal.stemAt(0.7), pal.threadAt(t), a) })
}
