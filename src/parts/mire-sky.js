// Sky growers: vines that climb nothing, and kelp that floats in the air on gas bags.
import { add, clamp, cross, curve, dot, frame, GOLDEN, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { cells, fbm, noise } from '../core/noise.js'
import { FORMS, Grower } from '../core/skeleton.js'
import { COVERS } from './covers.js'
import { ORGANS } from './organs.js'
import { limbTube } from './stems.js'
import { flat, KINDS, limbOf, nodeAt, out, UP, walk } from './mire.js'

const DOWN = [0, -1, 0]

// ---------------------------------------------------------------- skyvines

export const vineOptions = rng => ({ leaf: rng.range(0.055, 0.09), lobed: rng.chance(0.3), every: rng.range(0.045, 0.075), lantern: rng.range(0.2, 0.45), tendril: rng.range(0.25, 0.5), bell: rng.chance(0.35), glow: rng.range(0.35, 0.7), vein: rng.pick(['top', 'rim', 'thread']), seed: rng.range(0, 99) })

/** A heart-shaped leaf with palmate veins, on a petiole, hanging from p. side picks which way it leans. */
function heartLeaf(ctx, m, o, p, dir, side, size, sway) {
  const { pal, rng } = ctx, k = ctx.k(9, 4), Lp = size * 0.45, pd = norm(add(add(mul(side, 1), mul(UP, 0.35)), mul(dir, 0.3))), b = mad(p, pd, Lp)
  const f = norm(add(pd, mul(DOWN, rng.range(0.5, 1.1)))), n = norm(sub(UP, mul(f, dot(UP, f)))), s = cross(n, f), droop = rng.range(0.1, 0.3), tone = rng.range(-0.1, 0.1)
  tube(m, [p, mad(mad(p, pd, Lp * 0.6), UP, Lp * 0.15), b], { sides: 4, radius: () => size * 0.025, cap: 'none', paint: t => m.flex(sway, t * 0.3, sway * 7).ink(pal.leafAt(0.3)).glow() })
  const R = a => size * (0.15 + 0.85 * ((1 + Math.cos(a)) / 2) ** 0.8) * (1 - 0.9 * Math.exp(-(((Math.abs(a) - Math.PI) / 0.28) ** 2))) * (o.lobed ? 1 - 0.28 * Math.abs(Math.sin(a * 2.5)) ** 3 : 1)
  const vein = a => Math.abs(Math.cos(a * 3.5)) ** 40
  surface(m, ctx.k(26, 12), k, (u, v) => { const a = (u - 0.5) * TAU, r = R(a) * v, x = Math.cos(a) * r, y = Math.sin(a) * r; return add(add(add(b, mul(f, x)), mul(s, y)), mul(n, -droop * (x / size) ** 2 * size + 0.06 * size * Math.sin(a) ** 2 * v - 0.012 * size * vein(a) * v)) }, {
    thin: true, paint: (u, v) => { const a = (u - 0.5) * TAU, w = vein(a) * smooth(0.1, 0.3, v) * (1 - v * 0.6); m.flex(sway, 0.3 + 0.7 * v, sway * 7).skin(0.6, 0.45).ink(pal.leafAt(0.18 + 0.4 * v + tone).map((c, i) => mix(c, pal[o.vein][i], w * 0.6)), 0.55 + 0.45 * v).glow() },
  })
}
/** A tendril that coils out and back: its helix turns one way, then the other, about a still middle. */
function spring(ctx, m, p, d, L, r, sway) {
  const fs = frames(curve([p, mad(mad(p, d, L * 0.5), UP, L * 0.1), mad(mad(p, d, L), DOWN, L * 0.15)], 60)), turns = ctx.rng.range(3, 5), rc = L * 0.07
  const pts = fs.map((f, i) => { const t = i / (fs.length - 1), w = smooth(0, 0.15, t), a = TAU * turns * (t < 0.5 ? t : 1 - t) * 2; return add(f.o, add(mul(f.x, Math.cos(a) * rc * w), mul(f.z, Math.sin(a) * rc * w))) })
  tube(m, pts, { sides: 4, radius: t => r * (1 - 0.6 * t), cap: 'point', paint: t => m.flex(sway, t, sway * 5).skin(0.4, 0.4).ink(ctx.pal.leafAt(0.4 + 0.3 * t)).glow() })
}

/** Leaves, coiling tendrils and hanging lanterns along vines (limbs of kind liana, or any limb on another plant). */
COVERS.vinery = (ctx, m, sk) => {
  const o = ctx.once('vine', vineOptions), { rng } = ctx, H = ctx.height
  m.at()
  for (const l of sk.limbs) {
    if (l.kind && l.kind !== 'liana') continue
    let L = 0; for (let i = 1; i < l.nodes.length; i++) L += Math.hypot(...sub(l.nodes[i].p, l.nodes[i - 1].p))
    const step = H * o.every * (l.depth ? 1.2 : 1) * (l.sparse ?? 1), n = Math.floor(L / step)
    for (let i = 1; i < n; i++) {
      const t = (i + rng.range(-0.2, 0.2)) / n, q = nodeAt(l, t), x = perp(q.dir), side = norm(add(mul(x, Math.cos(i * 2.6)), mul(cross(q.dir, x), Math.sin(i * 2.6)))), size = H * o.leaf * rng.range(0.75, 1.2) * (1 - 0.35 * t)
      if (q.p[1] < size * 1.1) continue
      m.bind(q.flex, q.phase)
      heartLeaf(ctx, m, o, mad(q.p, side, q.r * 0.8), q.dir, side, size, size * 0.35)
      if (rng.chance(o.tendril)) spring(ctx, m, mad(q.p, side, -q.r * 0.8), norm(add(mul(side, -1), mul(q.dir, 0.4))), size * rng.range(0.9, 1.6), H * 0.0025, size * 0.3)
      if (rng.chance(o.lantern) && q.p[1] > size * 2.4) { const Lp = size * rng.range(0.5, 1.2), e = mad(mad(q.p, side, -q.r), DOWN, Lp); tube(m, [q.p, mad(mad(q.p, side, -q.r - Lp * 0.2), UP, Lp * 0.1), e], { sides: 4, radius: () => H * 0.002, cap: 'none', paint: t => m.flex(Lp * 0.5, t, i * 0.1).ink(ctx.pal.stemAt(0.7)).glow() }); lantern(ctx, m, o, frame(e, DOWN), size * rng.range(0.32, 0.45), [Lp * 0.5, 1, i * 0.1]) }
    }
  }
}
/** A lantern hanging along +y of f: a five-ribbed papery husk lit from inside, or an open bell with a lit tongue. sway: [amp, along, phase] it shares with its stalk. */
function lantern(ctx, m, o, f, R, sway) {
  const { pal, lit } = ctx, L = R * 2.4, fx = () => m.flex(...sway)
  m.at(f, 1)
  if (!o.bell) {
    surface(m, ctx.k(30, 12), ctx.k(12, 6), (u, v) => { const a = u * TAU, rib = Math.abs(Math.cos(a * 2.5)), r = R * Math.sin(Math.PI * Math.min(1, v * 0.97 + 0.03) ** 0.75) ** 0.85 * (0.84 + 0.16 * rib ** 0.5); return [Math.cos(a) * r, L * v, Math.sin(a) * r] }, {
      loop: true, paint: (u, v, p) => { const [f1, f2] = cells(p[0] / R * 3 + o.seed, p[1] / R * 2, p[2] / R * 3), net = smooth(0.12, 0.03, f2 - f1), rib = Math.abs(Math.cos(u * TAU * 2.5)) ** 30; fx(); m.skin(0.9, 0.3).ink(pal.backAt(0.45 + 0.4 * v).map((c, i) => mix(c, pal.rim[i], net * 0.5 + rib * 0.4)), 0.7 + 0.3 * v).glow(pal.glow2, (1 - net) * (1 - rib) * smooth(0.15, 0.6, v) * o.glow * lit) },
    })
  } else {
    surface(m, ctx.k(30, 12), ctx.k(10, 5), (u, v) => { const a = u * TAU, r = R * (0.25 + 0.95 * v ** 1.6) * (1 + 0.12 * Math.cos(a * 5) * v), h = L * 0.85 * v; return [Math.cos(a) * r, h - 0.1 * R * Math.cos(a * 5) * v * v, Math.sin(a) * r] }, { loop: true, thin: true, paint: (u, v) => { fx(); m.skin(0.85, 0.4).ink(pal.discAt(0.3 + 0.65 * v), 0.6 + 0.4 * v).glow(pal.glow2, (1 - v) * 0.4 * o.glow * lit) } })
    tube(m, [[0, 0, 0], [0, L * 0.6, 0], [0, L * 1.05, 0]], { sides: 5, radius: t => R * 0.08 * (1 - t * 0.4), paint: t => { fx(); m.skin(0.6, 0.6).ink(pal.threadAt(t)).glow(pal.glow2, t ** 2 * o.glow * lit) } })
    turned(m, [0, L * 1.05, 0], UP, R * 0.16, PROFILES.ball, { sides: 7, paint: () => { fx(); m.ink(pal.tip).glow(pal.glow2, 0.95 * lit) } })
  }
  turned(m, [0, -R * 0.1, 0], UP, R * 0.18, [[0.5, 0], [1, 0.6], [0.6, 1.2], [0, 1.3]], { sides: 6, paint: () => { fx(); m.ink(pal.leafAt(0.4), 0.7).glow() } })
  m.at()
}
/** A lantern at a vine's end, hanging. */
ORGANS.lantern = (ctx, m, f, R, tip) => { const o = ctx.once('vine', vineOptions); lantern(ctx, m, o, f, R, tip?.amp ? [tip.amp, 1, tip.ph] : [R * 0.6, 1, ctx.rng.next()]) }

/** Vines: a rope of a stem with fine spiral grooves. */
KINDS.liana = (ctx, m, l) => { const k = 7, tw = ctx.rng.range(4, 9); m.skin(0.3, 0.45); limbTube(ctx, m, l, { sides: 10, dense: 3, twist: tw, section: a => 1 - 0.08 * Math.abs(Math.sin(a * k / 2)) ** 2, color: (t, T, a) => ctx.pal.stemAt(0.2 + 0.7 * T).map(c => c * (0.82 + 0.18 * Math.abs(Math.cos(a * k / 2)))) }) }
/** A dead mast, bleached and split along its grain. */
KINDS.dead = (ctx, m, l) => {
  const o = ctx.rng.range(0, 99), grey = [0.42, 0.4, 0.37]
  m.skin(0.05, 0.12); limbTube(ctx, m, l, { sides: 16, dense: 3, cap: 'point', section: (a, t) => 1 - 0.1 * smooth(0.3, 0.9, Math.abs(Math.sin(a * 6 + fbm(t * 6 + o, a, 0, 2) * 2))), color: (t, T, a, p) => { const g = Math.abs(Math.sin(a * 6 + fbm(t * 6 + o, a, 0, 2) * 2)); return ctx.pal.thread.map((c, i) => mix(c, grey[i], 0.7) * (0.45 + 0.4 * (1 - smooth(0.6, 0.95, g))) * (0.75 + 0.25 * T)) } })
}

// Body plans. Side shoots end in hanging lanterns: tip size is the lantern's radius.
const shoot = (G, rng, from, H, depth = 1) => { const a = rng.range(0, TAU), L = H * rng.range(0.12, 0.22), pts = walk(from.p, norm(add(out(a, 1.2), mul(from.dir, 0.3))), L, 8, (d, t) => add(d, [0, -0.14 * t, 0])); return limbOf(G, pts, from.r * 0.55, from.r * 0.3, { from, depth, kind: 'liana', tip: DOWN, size: H * rng.range(0.025, 0.035) }) }
/** A vine that holds itself up in a tapering corkscrew, nothing inside it. */
FORMS.vineHelix = (rng, g) => {
  const G = new Grower(rng), H = g.height, turns = rng.range(2.2, 4.2), R0 = H * mix(0.14, 0.26, g.spread), a0 = rng.range(0, TAU), N = 90, sign = rng.sign()
  const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = a0 + sign * turns * TAU * t, r = R0 * (1 - 0.6 * t) * (0.15 + 0.85 * smooth(0, 0.08, t)); return [Math.cos(a) * r, H * t, Math.sin(a) * r] })
  const main = limbOf(G, pts, H * g.girth, H * g.girth * 0.3, { kind: 'liana' })
  for (let i = 0, k = Math.round(g.arms * 0.6); i < k; i++) shoot(G, rng, nodeAt(main, mix(0.25, 0.9, (i + rng.next()) / k)), H)
  return G.done()
}
/** A vine that throws itself up in loops, each turned a different way. */
FORMS.vineLoops = (rng, g) => {
  const G = new Grower(rng), H = g.height, strands = rng.chance(0.4) ? 2 : 1
  for (let s = 0; s < strands; s++) {
    const pts = [[s * H * 0.06, 0, 0]]; let p = pts[0], d = norm([rng.range(-0.2, 0.2), 1, rng.range(-0.2, 0.2)]), loops = rng.int(2, 4), ds = H * 0.014
    const push = n => { for (let i = 0; i < n; i++) { p = mad(p, d, ds); pts.push(p) } }
    for (let k = 0; k < loops; k++) {
      push(Math.round(rng.range(14, 26) * (k ? 1 : 1.4))); d = norm(add(d, mul(flat(rng.range(0, TAU)), 0.2)))
      const ax = norm(cross(d, flat(rng.range(0, TAU)))), rl = H * rng.range(0.08, 0.13) * (1 - k * 0.15), n = Math.round(TAU * rl / ds), lat = cross(ax, d)
      for (let i = 0; i < n; i++) { d = norm(rotate(d, ax, TAU / n)); p = add(mad(p, d, ds), mul(ax, ds * 0.18)); pts.push(p) }
      d = norm(add(d, [0, 0.8, 0]))
    }
    for (let i = 0; i < 12; i++) { d = norm(add(d, [0, -0.12, 0])); p = mad(p, d, ds); pts.push(p) }
    const lift = Math.min(0, ...pts.map(q => q[1])); const v = limbOf(G, pts.map(q => [q[0], q[1] - lift, q[2]]), H * g.girth * (s ? 0.75 : 1), H * g.girth * 0.35, { kind: 'liana', tip: DOWN, size: H * 0.035, sparse: 2 })
    for (let i = 0, k = Math.round(g.arms * 0.4); i < k; i++) shoot(G, rng, nodeAt(v, rng.range(0.3, 0.9)), H)
  }
  return G.done()
}
/** A dead, bleached mast with a vine wound round it, thrown out at the top and hanging in lanterns. */
FORMS.vineMast = (rng, g) => {
  const G = new Grower(rng), H = g.height, r = H * g.girth * 3.8, a0 = rng.range(0, TAU), side = [-Math.sin(a0), 0, Math.cos(a0)]
  const trunk = G.limb([0, 0, 0], out(a0, g.lean * 0.2), H * 0.85, { r0: r, r1: r * 0.35, steps: 14, wander: g.wander * 0.5, bend: [side, rng.range(-0.3, 0.3)], flare: g.flare, tip: false }); trunk.kind = 'dead'
  for (let i = 0, k = rng.int(2, 4); i < k; i++) { const f = G.at(trunk, rng.range(0.35, 0.85)), b = G.limb(f.p, norm(add(out(a0 + i * 2.2, 1.0), mul(f.dir, 0.4))), H * rng.range(0.14, 0.3), { r0: f.r * 0.6, r1: f.r * 0.25, steps: 5, wander: 0.4, rise: 0.2, depth: 1, from: f, tip: false }); b.kind = 'dead' }
  const fs = frames(trunk.nodes.map(n => n.p)), turns = rng.range(3, 6), pts = []
  for (let i = 0; i < fs.length; i++) { const t = i / (fs.length - 1); if (t > 0.94) break; const f = fs[i], a = turns * TAU * t, rr = trunk.nodes[i].r * 1.05 + H * g.girth * 0.35; pts.push(add(f.o, add(mul(f.x, Math.cos(a) * rr), mul(f.z, Math.sin(a) * rr)))) }
  const sm = curve(pts, 120), e = sm.at(-1), d = norm(sub(e, sm.at(-4)))
  const tail = walk(e, norm(add(d, [0, 0.6, 0])), H * 0.3, 14, (dd, t) => add(dd, [0, -0.16, 0])), v = limbOf(G, [...sm, ...tail.slice(1)], H * g.girth * 0.55, H * g.girth * 0.25, { kind: 'liana', tip: DOWN, size: H * 0.035 })
  for (let i = 0, k = Math.round(g.arms * 0.5); i < k; i++) shoot(G, rng, nodeAt(v, rng.range(0.35, 0.95)), H)
  return G.done()
}
/** Two or three vines plaited into a rope that rises and bows over at the top. */
FORMS.vineBraid = (rng, g) => {
  const G = new Grower(rng), H = g.height, a0 = rng.range(0, TAU), n = rng.int(2, 3), tw = rng.range(2, 6) * rng.sign(), bow = rng.weighted({ 0.35: 1, 1.4: 1, 2.4: 1, 3.4: 1 }) * rng.range(0.85, 1.15), rb = H * g.girth * rng.range(1.2, 2.6)
  const start = bow > 3 ? 0.3 : 0.45, core = walk([0, 0, 0], out(a0, 0.05), H * (bow < 1 ? 1 : 1.15), 60, (d, t) => t > start ? rotate(d, [-Math.sin(a0), 0, Math.cos(a0)], -bow / 60 / (1 - start)) : d), fs = frames(core)
  for (let s = 0; s < n; s++) {
    const pts = fs.map(f => { const a = s / n * TAU + tw * TAU * f.t, w = rb * (1 + 1.2 * smooth(0.85, 1, f.t)); return add(f.o, add(mul(f.x, Math.cos(a) * w), mul(f.z, Math.sin(a) * w))) })
    const lift = Math.min(0, ...pts.map(q => q[1])), v = limbOf(G, pts.map(q => [q[0], q[1] - lift, q[2]]), H * g.girth, H * g.girth * 0.35, { kind: 'liana', tip: DOWN, size: H * 0.035 })
    for (let i = 0, k = Math.round(g.arms * 0.25); i < k; i++) shoot(G, rng, nodeAt(v, rng.range(0.3, 0.95)), H)
  }
  return G.done()
}
