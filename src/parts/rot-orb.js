// Orbweavers: plants that hold a lit seed in the air. A lantern of ribs and veins, rings within rings, petals that orbit, a web spun between stems.
import { add, clamp, cross, dot, frame, GOLDEN, len, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { fbm, noise } from '../core/noise.js'
import { ramp, tune } from '../core/color.js'
import { FORMS, Grower } from '../core/skeleton.js'
import { limbTube, STEMS } from './stems.js'
import { ORGANS } from './organs.js'
import { lathe, out, res, shade, UP } from './rot.js'

export const orbColours = ctx => ctx.once('orb-colours', rng => {
  const p = ctx.pal
  return {
    rib: ramp([p.base, p.stem, p.top, tune(p.disc, -0.05, 1)]),
    ring: ramp([tune(p.disc, -0.22, 1.2), tune(p.disc, -0.04, 1.1), p.rim]),
    seed: ramp([tune(p.throat, -0.08, 1.1), tune(p.disc, -0.15, 1.2), tune(p.rim, -0.05, 1.1)]),
    thread: ramp([tune(p.rim, -0.1, 1), p.thread]),
    petal: ramp([tune(p.disc, -0.18, 1.2), p.disc, p.rim, p.thread]),
  }
})
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** The lit seed: a ridged spheroid whose seams and poles let the light out. Centre at c (local), radius r. */
export function seed(ctx, m, c, r, o) {
  const { pal } = ctx, C = orbColours(ctx), lit = ctx.lit, n = ctx.k(14, 6), rows = []
  for (let i = 0; i <= n; i++) { const b = -Math.PI / 2 + i / n * Math.PI; rows.push({ r: Math.cos(b), y: Math.sin(b) * o.seedSquash, v: i / n }) }
  const at = m.f, k = m.k, f = { o: m.world(c), x: m.worldDir([1, 0, 0]), y: m.worldDir([0, 1, 0]), z: m.worldDir([0, 0, 1]) }
  m.at(f, r * k).skin(0.6, 0.85, 0.5).flex(0)
  lathe(m, ctx.k(36, 12), rows, {
    warp: (a, q) => [q.r * (1 + 0.08 * Math.abs(Math.sin(a * o.seams / 2)) ** 0.5), q.y],
    paint: (a, q) => { const seam = smooth(0.35, 0, Math.abs(Math.sin(a * o.seams / 2))), pole = smooth(0.8, 1, Math.abs(q.v * 2 - 1)); m.ink(mixc(C.seed(0.25 + 0.5 * q.v), C.seed(1), seam * 0.6), 0.7 + 0.3 * q.v).glow(pal.glow, (seam * 0.9 + pole * 0.7 + 0.12) * lit) },
  })
  m.at(at, k)
}

/** A hair-fine thread between two local points, a little slack. */
export function thread(ctx, m, a, b, w, { sag = 0.06, glow = 0.1, amp = 0, along = [0, 1], ph = 0 } = {}) {
  const { pal } = ctx, C = orbColours(ctx), d = len(sub(a, b)), pts = []
  for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(add(add(a, mul(sub(b, a), t)), [0, -d * sag * 4 * t * (1 - t), 0])) }
  tube(m, pts, { sides: 3, cap: 'none', radius: () => w, paint: t => m.flex(amp, mix(along[0], along[1], t), ph).skin(0.7, 0.6).ink(C.thread(0.4 + 0.6 * t), 0.8).glow(pal.glow2, glow * ctx.lit) })
}

// ---------------------------------------------------------------- the lantern

/** Ribs arching up from the frame origin round a lantern (radius 1, height 2 x squash), a net of veins between them, the seed hung inside on threads. */
export function lantern(ctx, m, f, R, o) {
  const { rng, pal } = ctx, C = orbColours(ctx), lit = ctx.lit, n = o.ribs, sq = o.squash, a0 = rng.range(0, TAU), w = o.ribWidth
  const S = (a, t) => { const phi = -Math.PI / 2 + t * Math.PI, r = Math.cos(phi) ** 0.75 * (1 + o.lobe * Math.cos(a * n) * Math.cos(phi)); return [Math.cos(a) * r, sq * (1 + Math.sin(phi)) * (1 + o.point * smooth(0.6, 1, t) * 0.25), Math.sin(a) * r] }
  m.at(f, R).skin(0.45, 0.45).flex(0)
  const ribA = Array.from({ length: n }, (_, i) => a0 + i / n * TAU)
  for (const a of ribA) {
    const N = ctx.k(18, 8), pts = Array.from({ length: N + 1 }, (_, j) => S(a, 0.04 + 0.92 * j / N))
    tube(m, pts, { sides: ctx.sides(6), cap: 'round', radius: t => w * (1 - 0.55 * t) * (1 + 0.6 * smooth(0.12, 0, t)), paint: t => m.ink(C.rib(0.55 + 0.4 * t), 0.6 + 0.4 * t).glow(pal.glow2, t > 0.9 ? 0.3 * lit : 0) })
  }
  // The net: veins in a brick pattern on the skin between ribs, finer towards the top.
  const I = ctx.k(n * o.cells, n * 2), J = ctx.k(o.rows, 4), node = []
  for (let j = 0; j <= J; j++) { const row = []; for (let i = 0; i < I; i++) row.push({ a: a0 + (i + 0.5 * (j % 2) + rng.range(-0.15, 0.15)) / I * TAU, t: mix(0.1, 0.9, (j + (j && j < J ? rng.range(-0.2, 0.2) : 0)) / J) }); node.push(row) }
  const seg = (A, B) => { let da = B.a - A.a; da -= TAU * Math.round(da / TAU); const pts = [0, 0.5, 1].map(s => mul(S(A.a + da * s, mix(A.t, B.t, s)), 0.985)); tube(m, pts, { sides: 3, cap: 'none', radius: () => w * 0.18, paint: () => m.ink(C.rib(0.75), 0.7).glow(pal.glow2, 0.05 * lit) }) }
  m.skin(0.7, 0.4)
  for (let j = 0; j <= J; j++) for (let i = 0; i < I; i++) { const A = node[j][i]; seg(A, node[j][(i + 1) % I]); if (j < J && (i + j) % 2 === 0) seg(A, node[j + 1][(i + (j % 2)) % I]) }
  // Sepals at the foot, a finial on top.
  m.skin(0.5, 0.4)
  for (let i = 0; i < n; i++) { const a = ribA[i] + Math.PI / n, d = norm([Math.cos(a), -0.3, Math.sin(a)]); turned(m, [0, 0.02, 0], d, w * 1.4, [[0.8, 0], [1, 1.5], [0.6, 3.5], [0, 5]], { sides: 4, section: q => 0.3 + 0.7 * Math.abs(Math.cos(q)), paint: v => m.ink(C.rib(0.3 + 0.4 * v), 0.6 + 0.4 * v) }) }
  const top = S(0, 1)
  turned(m, [0, top[1] - w, 0], UP, w * 1.3, PROFILES.bead, { sides: 6, paint: v => m.ink(C.rib(0.9), 0.8).glow(pal.glow2, v * 0.6 * lit) })
  // The seed, hung in the middle of the cage from the ribs.
  const c = [0, sq * (1 + o.point * 0.08), 0], r = o.seedSize
  seed(ctx, m, c, r, o)
  for (let i = 0; i < o.threads; i++) { const a = ribA[i % n], t = rng.range(0.25, 0.85), p = mul(S(a, t), 0.97), d = norm(sub(p, c)); thread(ctx, m, mad(c, d, r * 0.9), p, w * 0.12, { sag: 0.02, glow: 0.25 }) }
  m.at()
}

// ---------------------------------------------------------------- rings within rings

/** Nested bands at different tilts, each pinned to the next on one axis, the outer held in a lyre-shaped fork. Seed at the centre. */
export function armillary(ctx, m, f, R, o) {
  const { rng, pal } = ctx, C = orbColours(ctx), lit = ctx.lit, c = [0, 1.25, 0], w = o.band
  m.at(f, R).flex(0)
  let nrm = norm([rng.range(-0.3, 0.3), 0.15, 1]), axis = norm(cross(nrm, UP)), r = 1
  // The fork: two arms from the stalk rise round the outer ring to its pivots.
  const piv = [mad(c, axis, r * 1.04), mad(c, axis, -r * 1.04)]
  m.skin(0.4, 0.5)
  for (const p of piv) { const mid = [p[0] * 0.75, 0.45, p[2] * 0.75]; tube(m, [[0, 0, 0], [mid[0] * 0.3, 0.2, mid[2] * 0.3], mid, [p[0] * 1.05, p[1] - 0.25, p[2] * 1.05], p], { sides: ctx.sides(7), cap: 'round', radius: t => w * mix(0.55, 0.3, t), paint: t => m.ink(C.rib(0.6 + 0.35 * t), 0.6 + 0.4 * t).glow() }) }
  for (let k = 0; k < o.rings; k++) {
    const N = ctx.k(48, 16), y = nrm, x = norm(cross(y, axis)), pts = [], ph = rng.next()
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, p = add(c, add(mul(axis, Math.cos(a) * r), mul(x, Math.sin(a) * r))), t = norm(add(mul(axis, -Math.sin(a)), mul(x, Math.cos(a)))); pts.push({ o: p, x: y, y: t, z: cross(y, t), t: i / N }) }
    const ww = w * (1 - k * 0.12)
    tube(m, pts, { sides: ctx.sides(8), flat: 0.32, cap: 'none', radius: () => ww * 1.6, paint: (t, a) => { const inner = smooth(0.2, 0.9, -Math.sin(a)); m.flex(0.05 * (k + 1), 0.5 + 0.5 * Math.sin(t * TAU), ph).skin(0.4, 0.75, 0.6).ink(C.ring(0.3 + 0.55 * (k / o.rings) + 0.15 * Math.cos(a)), 0.7 + 0.3 * Math.cos(a)).glow(pal.glow, inner * 0.35 * lit) } })
    // A rim of beads round the outside of each band.
    const beads = ctx.count(Math.round(o.beads * r))
    for (let i = 0; i < beads; i++) { const a = (i + 0.5) / beads * TAU, q = pts[Math.round(a / TAU * N)], out_ = norm(sub(q.o, c)); m.flex(0.05 * (k + 1), 0.5 + 0.5 * Math.sin(a), ph); turned(m, mad(q.o, out_, ww * 0.4), out_, ww * 0.42, PROFILES.nub, { sides: 4, paint: v => m.ink(C.ring(0.8 + 0.2 * v), 0.6 + 0.4 * v).glow(pal.glow2, v ** 3 * 0.4 * lit) }) }
    // Pins to the next ring on a new axis lying in this band's plane.
    const r2 = r * o.shrink, ax2 = norm(add(mul(axis, Math.cos(o.turn * (k + 1))), mul(x, Math.sin(o.turn * (k + 1)))))
    if (k < o.rings - 1) for (const s of [1, -1]) { m.flex(0.05 * (k + 1), 0.5, ph); tube(m, [mad(c, ax2, s * r), mad(c, ax2, s * r2)], { sides: 5, cap: 'none', radius: () => ww * 0.35, paint: () => m.ink(C.rib(0.85), 0.8).glow() }) }
    nrm = norm(rotate(nrm, ax2, rng.range(0.6, 1.2) * rng.sign())); axis = ax2; r = r2
  }
  seed(ctx, m, c, Math.min(o.seedSize, r * 0.75), o)
  m.flex(0).at()
}

// ---------------------------------------------------------------- petals that orbit

/** A seed on a cupped pedestal and one or two tilted orbits of free petals round it, each tied back by a hair. */
export function orbit(ctx, m, f, R, o) {
  const { rng, pal } = ctx, C = orbColours(ctx), lit = ctx.lit, c = [0, 0.9, 0], r = o.seedSize * 1.1
  m.at(f, R).flex(0).skin(0.5, 0.4)
  lathe(m, ctx.k(24, 8), [{ r: 0.08, y: 0 }, { r: 0.12, y: 0.35 }, { r: 0.32, y: c[1] - r * 0.55 }, { r: 0.3, y: c[1] - r * 0.4 }, { r: 0.1, y: c[1] - r * 0.6 }], { warp: (a, q) => [q.r * (1 + 0.15 * Math.abs(Math.sin(a * 3))), q.y], paint: (a, q) => m.ink(C.rib(0.5 + q.y), 0.7).glow() })
  seed(ctx, m, c, r, o)
  for (let k = 0; k < o.orbits; k++) {
    const tilt = norm([rng.range(-0.6, 0.6), 1, rng.range(-0.6, 0.6)]), ax = perp(tilt), bx = cross(tilt, ax), ro = mix(1.0, 1.45, k) * rng.range(0.9, 1.1), n = o.petals + k * 2, ph = rng.next()
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rng.range(-0.1, 0.1), dir = add(mul(ax, Math.cos(a)), mul(bx, Math.sin(a))), p = mad(c, dir, ro), t = norm(add(mul(ax, -Math.sin(a)), mul(bx, Math.cos(a)))), L = o.petalLength * rng.range(0.85, 1.15), W = L * o.petalWidth
      surface(m, ctx.k(4, 2), ctx.k(8, 4), (u, v) => {
        const s = u * 2 - 1, wv = W * Math.sin(Math.PI * clamp(v * 1.05)) ** 0.8 * (1 - 0.25 * v), cup = -0.25 * W * (1 - s * s), q = mad(mad(mad(p, t, (v - 0.5) * L), tilt, s * wv), dir, cup + 0.1 * L * Math.sin(v * Math.PI))
        return q
      }, { thin: true, paint: (u, v) => { const vein = Math.abs(Math.sin((u * 2 - 1) * 3 * Math.PI)) ** 6; m.flex(0.12 * L, v, ph + i * 0.05).skin(0.75, 0.5, 0.4).ink(shade(C.petal(0.25 + 0.7 * v), 0.8 + 0.25 * vein), 0.7 + 0.3 * v).glow(pal.glow2, smooth(0.85, 1, v) * 0.7 * lit) } })
      thread(ctx, m, mad(c, dir, r), mad(p, t, -L * 0.45), 0.004, { sag: 0.04, glow: 0.2, amp: 0.12 * L, along: [0, 0.3], ph: ph + i * 0.05 })
    }
  }
  m.flex(0).at()
}

// ---------------------------------------------------------------- the web

/** An orb web spun between anchor points (world), seed at the hub: radials, a frame, a spiral beaded with lit dew. */
export function web(ctx, m, hub, anchors, o) {
  const { rng, pal } = ctx, C = orbColours(ctx), lit = ctx.lit, w = ctx.height * 0.0016
  const list = anchors.map(p => ({ p, a: Math.atan2(p[2] - hub[2], p[0] - hub[0]) })).sort((x, y) => x.a - y.a), n = list.length
  m.at().bind(0.6, rng.next()).flex(0).skin(0.7, 0.7)
  for (let i = 0; i < n; i++) { thread(ctx, m, hub, list[i].p, w, { sag: 0.01, glow: 0.12, amp: ctx.height * 0.01, along: [0.2, 0] }); thread(ctx, m, list[i].p, list[(i + 1) % n].p, w * 1.2, { sag: 0.05, glow: 0.08, amp: ctx.height * 0.01, along: [0, 0.3] }) }
  // The spiral: one thread walking round, stepping out a little at every radial.
  const turns = o.turns, pts = [], steps = turns * n
  for (let s = 0; s <= steps; s++) { const i = s % n, k = mix(0.12, 0.9, s / steps), q = add(hub, mul(sub(list[i].p, hub), k)); pts.push(q) }
  tube(m, pts, { sides: 3, cap: 'none', radius: () => w * 0.8, paint: t => m.flex(ctx.height * 0.01, 0.2 + 0.6 * t, 0.3).ink(C.thread(0.7), 0.8).glow(pal.glow2, 0.1 * lit) })
  const dew = ctx.count(o.dew)
  for (let i = 0; i < dew; i++) { const t = rng.range(0.05, 1), j = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - j, p = add(pts[j], mul(sub(pts[j + 1], pts[j]), u)); m.flex(ctx.height * 0.01, 0.2 + 0.6 * t, 0.3); turned(m, mad(p, UP, -w * 2), [0, -1, 0], w * rng.range(1.5, 3), PROFILES.ball, { sides: 5, paint: v => m.skin(0.3, 1, 0.8).ink(C.thread(0.9), 0.9).glow(pal.glow, 0.35 * lit) }) }
  m.flex(0)
}

// ---------------------------------------------------------------- registry

export const orbOptions = (rng, g = {}) => ({
  seedSize: rng.range(0.26, 0.38), seedSquash: rng.range(0.85, 1.25), seams: rng.int(5, 12),
  ribs: rng.int(5, 9), squash: rng.range(0.9, 1.35), lobe: rng.range(0, 0.12), point: rng.range(0, 1), ribWidth: rng.range(0.035, 0.06), cells: rng.int(2, 4), rows: rng.int(6, 11), threads: rng.int(5, 10),
  rings: rng.int(3, 4), band: rng.range(0.055, 0.085), shrink: rng.range(0.72, 0.82), turn: rng.range(0.9, 1.6), beads: rng.int(40, 90),
  orbits: rng.int(1, 2), petals: rng.int(5, 9), petalLength: rng.range(0.6, 0.95), petalWidth: rng.range(0.25, 0.42),
  turns: rng.int(6, 12), dew: rng.int(80, 220),
})
const opts = ctx => ctx.once('orb', rng => orbOptions(rng, ctx.g))
ORGANS.lantern = (ctx, m, f, R) => lantern(ctx, m, f, R * 0.6, opts(ctx))
ORGANS.armillary = (ctx, m, f, R) => armillary(ctx, m, f, R * 0.62, opts(ctx))
ORGANS.orbit = (ctx, m, f, R) => orbit(ctx, m, f, R * 0.75, opts(ctx))

/** Ringed stalks: smooth, a thin ridge at every node, the colour climbing from a dark foot. */
STEMS.ringed = (ctx, m, sk) => {
  const step = ctx.rng.range(0.035, 0.07) * ctx.height
  m.skin(0.35, 0.55)
  for (const l of sk.limbs) {
    let L = 0; const ns = l.nodes; for (let i = 1; i < ns.length; i++) L += len(sub(ns[i].p, ns[i - 1].p))
    limbTube(ctx, m, l, { sides: l.depth ? 8 : 12, dense: 5, swell: t => { const u = t * L / step % 1; return 1 + 0.18 * Math.exp(-((u - 0.5) ** 2) * 400) }, color: (t, T) => { const u = t * L / step % 1, c = orbColours(ctx).rib(0.1 + 0.85 * T); return shade(c, 1 + 0.25 * Math.exp(-((u - 0.5) ** 2) * 300)) } })
  }
}

// Forms. Tips carry cap (head size, metres) and hang (the head hangs from the tip).

/** Upright stalks of different heights, each holding its seed. */
FORMS.orbstalk = (rng, g) => {
  const G = new Grower(rng), H = g.height, n = clamp(Math.round(g.arms * 0.5), 1, 3), r = H * g.girth
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.4, 0.4), q = i ? H * rng.range(0.1, 0.22) : 0, s = i ? rng.range(0.5, 0.8) : 1, side = [-Math.sin(a), 0, Math.cos(a)]
    G.limb([Math.cos(a) * q, 0, Math.sin(a) * q], out(a, (i ? 0.25 : 0.05) + g.lean * 0.2), H * s * 0.8, { r0: r * s, r1: r * s * 0.55, steps: 16, wander: g.wander * 0.3, bend: [side, rng.range(-0.25, 0.25)], rise: 0.15, flare: g.flare })
    Object.assign(G.tips[G.tips.length - 1], { cap: H * s * 0.25 })
  }
  return G.done()
}

/** Arching stems that let their seeds hang like lanterns. */
FORMS.nodding = (rng, g) => {
  const G = new Grower(rng), H = g.height, n = clamp(Math.round(g.arms * 0.9), 2, 6), r = H * g.girth * 0.8
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.3, 0.3), s = rng.range(0.65, 1), side = [-Math.sin(a), 0, Math.cos(a)]
    const rise = G.limb([0, 0, 0], out(a, rng.range(0.08, 0.28)), H * s * 0.82, { r0: r, r1: r * 0.6, steps: 14, wander: g.wander * 0.2, bend: [side, -rng.range(0.2, 0.5)], flare: g.flare, tip: false }), e = rise.nodes[rise.nodes.length - 1]
    G.limb(e.p, rise.dir, H * s * rng.range(0.22, 0.32), { r0: r * 0.6, r1: r * 0.42, steps: 10, wander: 0.05, bend: [side, -rng.range(2.2, 2.7)], depth: 1, from: e })
    Object.assign(G.tips[G.tips.length - 1], { cap: H * s * 0.2, hang: true })
  }
  return G.done()
}

/** Stems leaning out from a ring and curling up: the frame a web is spun on. The build spins it; the tips carry buds. */
FORMS.webframe = (rng, g) => {
  const G = new Grower(rng), H = g.height, n = clamp(Math.round(g.arms * 0.9), 3, 6), r = H * g.girth * 0.8, ring = H * mix(0.2, 0.4, g.spread)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.25, 0.25), s = rng.range(0.75, 1), side = [-Math.sin(a), 0, Math.cos(a)]
    G.limb([Math.cos(a) * ring, 0, Math.sin(a) * ring], out(a, rng.range(0.3, 0.55)), H * s, { r0: r, r1: r * 0.4, steps: 16, wander: g.wander * 0.25, bend: [side, rng.range(0.4, 0.8)], flare: g.flare })
    Object.assign(G.tips[G.tips.length - 1], { cap: H * 0.07, bud: true })
  }
  return Object.assign(G.done(), { web: true })
}
