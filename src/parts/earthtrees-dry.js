// Dryland trees answered: bleeding umbrellas, cracked quiver tubes and shaggy arms.
import { add, clamp, cross, frame, GOLDEN, mad, mix, mul, norm, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { limbTube } from './stems.js'
import { stock } from '../grow.js'
import { around, flares, foot, glassTurned, line, on, walk, wood } from './earthtrees.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0], RED = [1, 0.07, 0.03]

/** A rosette of stiff, keeled sword leaves standing out of a tip, innermost upright. */
function swords(ctx, m, q, n, L, o, ph, edge) {
  const { pal, rng } = ctx, up = norm(add(mul(q.dir, 0.5), UP))
  m.at().bind(q.flex, q.phase)
  for (let i = 0; i < n; i++) {
    const s = Math.sqrt((i + 0.5) / n), a = i * GOLDEN + ph * 9, tilt = mix(0.15, o.open, s) + rng.range(-0.1, 0.1), d = norm(add(mul(up, Math.cos(tilt)), mul(around(up, a), Math.sin(tilt)))), l = L * mix(0.65, 1, s) * rng.range(0.85, 1.1), side = norm(cross(d, up)), out = cross(side, d), w = l * o.wide, tone = rng.range(-0.08, 0.08)
    m.root(q.p, d, true)
    surface(m, 2, ctx.k(6, 4), (u, v) => { const x = (u - 0.5) * 2, wd = w * (1 - v ** 1.6) * (0.55 + 0.45 * smooth(0, 0.15, v)), arch = -l * o.arch * v * v; return add(add(mad(q.p, d, l * v), mul(out, arch - Math.abs(x) * wd * 0.45)), mul(side, x * wd)) }, { thin: true, paint: (u, v) => { const x = Math.abs(u - 0.5) * 2, e = smooth(0.7, 1, x) * smooth(0.1, 0.5, v); m.flex(l * 0.08, v, ph + i * 0.01).skin(0.55, 0.6).ink(pal.leafAt(clamp(0.15 + tone + v * 0.6)).map((c, k) => mix(c, edge[k], e * 0.6 + smooth(0.85, 1, v) * 0.5)), 0.55 + 0.45 * v).glow(edge, (e * 0.4 + smooth(0.9, 1, v) * 0.5) * ctx.lit) } })
  }
}

/** Resin oozing from a fork: a string of clear red beads hanging, the lowest lit. */
function ooze(ctx, m, q, r, ph, blood) {
  const { pal, rng } = ctx, n = rng.int(2, 5), A = r * n * 1.6
  m.at().bind(q.flex, q.phase).root(q.p, DOWN); m.held = true; let p = mad(q.p, DOWN, q.r * 0.8)
  for (let i = 0; i < n; i++) { const k = r * (0.7 + i * 0.2) * rng.range(0.85, 1.15); glassTurned(m, p, DOWN, k, PROFILES.drop, { sides: ctx.sides(7), paint: v => m.flex(A, (i + v) / n, ph).skin(0.75, 1, 0.2).ink(blood.map((c, j) => mix(c * 0.6, pal.throat[j], 0.2))).glow(blood, (i === n - 1 ? 0.9 : 0.3) * ctx.lit) }); p = mad(p, DOWN, k * 3.6) }
  m.held = false
}

/** Bleedcrowns: one thick bole, then fork after even fork until the tips make a flat umbrella of sword rosettes; red light runs down the veins. */
export function bleedcrown(ctx, m) {
  const { rng, g, pal, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ umbrella: 5, bowl: 3, twin: 1, young: 0.5 })), G = new Grower(rng), r0 = H * g.girth, levels = plan === 'young' ? 3 : Math.round(g.forks), o = rng.range(0, 99)
  const blood = pal.glow2.map((c, i) => mix(c, RED[i], 0.6)), bole = H * (plan === 'young' ? 0.62 : g.bole), so = ctx.once('sword', r => ({ open: r.range(0.9, 1.35), wide: r.range(0.04, 0.08), arch: r.range(0.05, 0.3) }))
  const fork = (from, d, L, r, level, plane) => {
    const last = level >= levels, b = G.limb(from.p, d, L, { r0: r, r1: r * 0.8, steps: 5, wander: 0.12, rise: 0, depth: level, from, tip: last })
    if (last) return
    const end = b.nodes[b.nodes.length - 1], ax = norm(rotate(plane, b.dir, Math.PI / 2)), sp = g.splay * (plan === 'bowl' ? 0.75 : 1) * rng.range(0.85, 1.15)
    const radial = norm([end.p[0], 0, end.p[2]]), lift = plan === 'bowl' ? 0.12 : 0.02
    for (const sgn of [-1, 1]) { let dd = norm(add(add(rotate(b.dir, ax, sgn * sp), mul(radial, 0.12)), [0, lift, 0])); if (dd[1] < 0.35) dd = norm(add(dd, [0, 0.35 - dd[1], 0])); fork(end, dd, L * g.shrink * rng.range(0.9, 1.1), r * 0.74, level + 1, ax) }
  }
  const stems = plan === 'twin' ? 2 : 1
  for (let k = 0; k < stems; k++) {
    const a = rng.range(0, TAU), lean = stems > 1 ? 0.22 : rng.range(0, 0.06), base = stems > 1 ? [Math.cos(a) * r0 * 0.8, 0, Math.sin(a) * r0 * 0.8] : [0, 0, 0], d = [Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)]
    const trunk = G.limb(base, d, bole, { r0: r0 * (stems > 1 ? 0.8 : 1), r1: r0 * 0.8, steps: 10, wander: 0.12, flare: 0.5, swell: 0.08, tip: false }), e = trunk.nodes[trunk.nodes.length - 1]
    const n = plan === 'young' ? 2 : rng.int(2, 3)
    for (let i = 0; i < n; i++) { const b = a + i / n * TAU, t = g.splay * 1.3, dd = [Math.cos(b) * Math.sin(t), Math.cos(t), Math.sin(b) * Math.sin(t)]; fork(e, dd, H * g.reach, r0 * 0.6, 1, norm(cross(dd, UP))) }
  }
  const sk = G.done(), veins = rng.int(5, 9), vein = (T, a, p) => Math.abs(Math.cos(a * veins / 2 + T * 5 + noise(p[0] / r0 * 0.5 + o, p[1] / r0 * 0.25, p[2] / r0 * 0.5) * 0.5)) ** 40
  stock.roots(ctx, m, sk)
  m.skin(0.3, 0.45)
  for (const l of sk.limbs) limbTube(ctx, m, l, { sides: l.depth ? 9 : 18, color: (t, T, a, p) => { const v = vein(T, a, p), c = ctx.mark(pal.stemAt(T * 0.8), p, T); return c.map((x, i) => mix(x * (0.85 + 0.15 * smooth(-0.2, 0.4, noise(a * 3 + o, p[1] / r0 * 2, 1))), blood[i] * 0.5, v * 0.7)) }, glow: (t, T, a, p) => [blood, vein(T, a, p) * 0.8 * ctx.lit] })
  // Resin hangs under the first forks.
  for (const l of sk.limbs) if (l.depth >= 1 && l.depth <= 3 && rng.chance(0.55)) { const q = on(l, 0.02), r = H * 0.006 * rng.range(0.8, 1.4); if (q.p[1] > H * 0.25) ooze(ctx, m, { ...q, r: l.nodes[0].r }, r, q.phase, blood) }
  const L = H * g.leaf, nl = Math.max(7, ctx.count(Math.round(g.rosette)))
  sk.tips.forEach((t, i) => { const q = { p: t.p, dir: t.dir, flex: t.flex, phase: t.phase }; swords(ctx, m, q, nl, L * rng.range(0.85, 1.15), so, i * 0.13, blood)
    if (rng.chance(g.berries)) for (let b = 0; b < 5; b++) { const d = norm(add(UP, mul(rng.dir(), 0.6))); m.at().bind(t.flex, t.phase); turned(m, mad(t.p, d, L * 0.12), d, L * 0.05, PROFILES.ball, { sides: ctx.sides(7), paint: v => m.flex(L * 0.06, 1, i * 0.13).skin(0.6, 0.9).ink(blood.map(c => c * 0.7)).glow(blood, 0.85 * ctx.lit) }) } })
  m.at()
}
