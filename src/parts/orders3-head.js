// Heads of the asterid orders: umbels of umbels on ribbed canes.
import { add, clamp, cross, curve, dist, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { limbTube } from './stems.js'
import { leaf, leafShape } from './leaves.js'
import { stock } from '../grow.js'
import { along, around, droop, leafFrame, nodeAt, orb, out, UP } from './orders3.js'
import { quiet } from './orders3.js'

/** A ribbed hollow cane with purple-spotted skin and a swollen sheath at every node. */
export function cane(ctx, m, limb, o) {
  const { pal } = ctx, k = limb.depth ? Math.max(6, Math.round(o.ribs * 0.6)) : o.ribs, L = limb.nodes.at(-1).len - limb.nodes[0].len, nodes = Math.max(1, Math.round(L / o.node))
  limbTube(ctx, m, limb, {
    sides: k * 3, dense: 3, section: a => 1 - 0.07 * Math.abs(Math.sin(a * k / 2)) ** 0.6,
    swell: (t, T) => 1 + 0.12 * Math.exp(-(((t * nodes) % 1 - 0.02) ** 2) * 900),
    color: (t, T, a, p) => { const c = pal.stemAt(0.2 + T * 0.7), rib = Math.abs(Math.cos(a * k / 2)) ** 4, [f1] = cells(p[0] * o.spot + o.seed, p[1] * o.spot * 0.5, p[2] * o.spot), sp = smooth(0.3, 0.15, f1) * o.spots * (1 - T * 0.6); return lerp(c.map(x => x * (0.82 + 0.25 * rib)), pal.throat, sp) },
  })
  // Sheaths: a sleeve at each node, slit and flared at the top.
  if (!limb.depth) for (let i = 1; i < nodes; i++) {
    const q = nodeAt(limb, i / nodes), f = frame(q.p, q.dir), h = q.r * o.sheath, s0 = q.r * 1.04
    m.at().bind(q.flex, q.phase)
    surface(m, ctx.k(16, 8), 5, (u, v) => { const a = u * TAU, slit = 0.5 + 0.5 * Math.cos(a - i * 2.4), r = s0 * (1 + v * 0.35 * (0.6 + slit)), y = v * h * (1 - 0.6 * slit); return add(f.o, add(add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)), mul(f.y, y))) }, { loop: true, thin: true, paint: (u, v) => m.flex(0).skin(0.45, 0.4).ink(lerp(pal.stemAt(0.5), pal.leafAt(0.4), v), 0.6 + 0.4 * v).glow() })
  }
}

/** A big divided leaf: an arching rachis with pairs of lobed leaflets. */
export function pinnate(ctx, m, p, d, L, shape, q) {
  const { rng, pal } = ctx, N = ctx.k(10, 5), pts = []; let e = norm(d), at = p
  for (let i = 0; i <= N; i++) { pts.push(at); at = mad(at, e, L / N); e = norm(add(e, [0, -0.13, 0])) }
  m.at().bind(q.flex, q.phase); m.root(p, d)
  tube(m, pts, { sides: ctx.sides(5), cap: 'point', radius: t => L * 0.012 * (1.3 - t), paint: t => m.flex(L * 0.12, t, q.phase).skin(0.4, 0.4).ink(pal.stemAt(0.5 + t * 0.4)).glow() })
  const pairs = rng.int(3, 5)
  for (let i = 0; i <= pairs; i++) {
    const t = mix(0.3, 1, i / pairs), j = Math.round(t * N), dir = norm(sub(pts[Math.min(N, j + 1)], pts[Math.max(0, j - 1)])), side = norm(cross(dir, UP)), size = L * 0.34 * (1.1 - t * 0.45)
    for (const s of i === pairs ? [0] : [-1, 1]) { const y = s ? norm(add(mul(side, s), mul(dir, 0.6))) : dir; quiet(m, 0.35, () => leaf(ctx, m, leafFrame(pts[j], add(y, [0, 0.1, 0])), size, shape, { phase: q.phase + t * 0.2, tone: -0.05 })); m.at() }
  }
}

/** One plant's kind of umbel. */
export const umbelKind = r => ({ shape: r.weighted({ flat: 3, dome: 3, globe: 1.5, nest: 1.3, droop: 1.2 }), rays: r.int(16, 32), sub: r.int(9, 16), reach: r.range(1.1, 1.6), cup: r.range(0.9, 1.3), bracts: r.chance(0.6) ? r.int(6, 12) : 0, floret: r.range(1, 1.5), nests: r.range(0, 0.3), seeds: r.range(0, 0.35) })

/** An umbel of umbels at A, opening along U, R its reach. shape: flat, dome, globe, nest, droop; seed: florets gone to flat seeds. */
export function umbel(ctx, m, A, U, R, o, { shape = o.shape, seed = false, phase = 0, centre = false } = {}) {
  const { rng, pal } = ctx, lit = ctx.lit, x = perp(U), z = cross(U, x), n1 = Math.max(6, ctx.count(o.rays)), n2 = Math.max(4, ctx.count(o.sub)), a0 = rng.range(0, TAU)
  const th = { flat: 1.2, dome: o.reach, globe: 2.7, nest: 1, droop: 2.4 }[shape], r2 = R * (shape === 'globe' ? 2.6 : 1.7) / Math.sqrt(n1) * (shape === 'flat' ? 1.15 : 1), fl = R * 0.022 * o.floret, sway = R * 0.3
  m.root(A, U)
  for (let i = 0; i < n1; i++) {
    const k = Math.sqrt((i + 0.5) / n1), az = a0 + i * GOLDEN, rad = add(mul(x, Math.cos(az)), mul(z, Math.sin(az))), dirAt = t => norm(add(mul(U, Math.cos(t)), mul(rad, Math.sin(t)))), ph = phase + i / n1 * 0.25
    let mid, end
    if (shape === 'flat') { end = add(A, add(mul(U, R * (0.42 + 0.08 * (1 - k))), mul(rad, R * k))); mid = add(A, add(mul(U, R * 0.32), mul(rad, R * k * 0.45))) }
    else if (shape === 'nest') { end = add(A, add(mul(U, R * (0.95 + 0.2 * (1 - k))), mul(rad, R * 0.3 * k))); mid = add(A, add(mul(U, R * 0.3), mul(rad, R * (0.5 + 0.45 * k)))) }
    else if (shape === 'droop') { const t = 0.9 + k * 1.5; end = mad(A, dirAt(t), R); mid = mad(A, dirAt(t * 0.45), R * 0.62) }
    else { const t = k * th; end = mad(A, dirAt(t), R); mid = mad(A, dirAt(t * 0.5), R * 0.52) }
    const pts = curve([A, mid, end], ctx.k(8, 4)), D0 = norm(sub(end, pts.at(-2))), D = shape === 'nest' ? norm(add(mul(U, 0.35), mul(rad, -0.9))) : D0
    tube(m, pts, { sides: ctx.sides(4), cap: 'none', keepRoot: true, radius: t => R * 0.011 * (1.15 - t * 0.5), paint: t => m.flex(sway, t * 0.7, ph).skin(0.4, 0.5).ink(pal.stemAt(0.65 + t * 0.3), 0.7 + 0.3 * t).glow(pal.glow, t * 0.15 * lit) })
    // The umbellet: a small umbel of its own at the ray's end.
    const ux = perp(D), uz = cross(D, ux), b0 = rng.range(0, TAU)
    for (let j = 0; j < n2; j++) {
      const kk = Math.sqrt((j + 0.5) / n2), b = b0 + j * GOLDEN, t = kk * (shape === 'globe' ? 1.5 : 1.05) * o.cup, d = norm(add(mul(D, Math.cos(t)), mul(add(mul(ux, Math.cos(b)), mul(uz, Math.sin(b))), Math.sin(t)))), e = mad(end, d, r2 * (0.85 + 0.15 * (1 - kk)))
      tube(m, [end, mad(end, d, r2 * 0.5), e], { sides: 3, cap: 'none', keepRoot: true, radius: () => R * 0.0045, paint: s => m.flex(sway, 0.7 + s * 0.3, ph).ink(pal.stemAt(0.85 + s * 0.15)).glow() })
      if (seed) turned(m, e, d, fl * 1.3, [[0.3, 0], [1, 0.4], [0.9, 1.4], [0, 1.9]], { sides: 4, section: a => 0.25 + 0.75 * Math.abs(Math.cos(a)), paint: v => m.flex(sway, 1, ph).skin(0.25, 0.3).ink(pal.backAt(0.3 + v * 0.4), 0.7 + 0.3 * v).glow() })
      else turned(m, e, d, fl, [[0.3, 0], [1, 0.25], [0.85, 0.55], [0.3, 0.75], [0, 0.8]], { sides: 5, section: a => 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)), paint: v => m.flex(sway, 1, ph).skin(0.6, 0.5).ink(pal.nubAt(0.35 + v * 0.65), 0.75 + 0.25 * v).glow(pal.glow2, v * 0.5 * lit) })
    }
  }
  if (centre && !seed && shape !== 'nest') { const c = shape === 'flat' ? mad(A, U, R * 0.5) : mad(A, U, R * 1.02); turned(m, c, U, fl * 2.6, PROFILES.ball, { sides: 7, paint: v => m.flex(sway, 0.9, phase).skin(0.5, 0.8).ink(pal.throat, 0.6 + 0.4 * v).glow(pal.glow, 0.8 * lit) }) }
  // Bracts: forked filaments under the umbel.
  for (let i = 0; i < o.bracts; i++) { const az = a0 + i / o.bracts * TAU, rad = add(mul(x, Math.cos(az)), mul(z, Math.sin(az))), e = add(A, add(mul(rad, R * 0.38), mul(U, -R * 0.12))), f = mad(A, rad, R * 0.2); tube(m, [A, f, e], { sides: 3, cap: 'point', keepRoot: true, radius: t => R * 0.007 * (1.2 - t), paint: t => m.flex(sway, t * 0.4, phase).ink(pal.leafAt(0.3 + t * 0.4)).glow() }); for (const s of [-1, 1]) tube(m, [f, add(f, add(mul(rad, R * 0.12), mul(cross(rad, U), s * R * 0.08)))], { sides: 3, cap: 'point', keepRoot: true, radius: t => R * 0.005 * (1.2 - t), paint: t => m.flex(sway, 0.2 + t * 0.2, phase).ink(pal.leafAt(0.4 + t * 0.4)).glow() }) }
  // A closed nest keeps a clutch of lit seeds.
  if (shape === 'nest') for (let i = 0, n = rng.int(3, 6); i < n; i++) { const c = add(mad(A, U, R * rng.range(0.45, 0.65)), mul(rng.dir(), R * 0.12)); m.at(); orb(ctx, m, c, R * rng.range(0.06, 0.09), (u, v) => m.flex(sway, 0.6, phase).skin(0.8, 0.9, 0.3).ink(pal.tip).glow(pal.glow2, (0.6 + 0.35 * v) * lit), { nu: 12, nv: 7, s: [1, 1.25, 1] }) }
}

/** Umbelcages: a giant with satellites, a meadow of canes, a candelabra, a cluster of globes. */
export function umbelcage(ctx, m) {
  const { rng, g, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ giant: 2, meadow: 3, candelabra: 2, globes: 1.5 })), o = ctx.once('umbel', umbelKind), shape = ctx.once('leaf', r => ({ ...leafShape(r), lobes: r.int(2, 5), wide: r.range(0.6, 1) }))
  if (plan === 'globes' && o.shape !== 'nest') o.shape = rng.chance(0.7) ? 'globe' : 'dome'
  const cn = ctx.once('cane', r => ({ ribs: r.int(12, 22), node: H * r.range(0.14, 0.24), sheath: r.range(2, 4), spot: 1 / (H * 0.02), spots: r.chance(0.6) ? r.range(0.4, 0.9) : 0, seed: r.range(0, 90) }))
  const G = new Grower(rng.fork('form')), r0 = H * g.girth, a0 = rng.range(0, TAU), heads = []
  if (plan === 'giant' || plan === 'candelabra') {
    const main = G.limb([0, 0, 0], out(a0, rng.range(0, 0.1)), H * (plan === 'giant' ? 0.8 : 0.85), { r0: r0 * 1.5, r1: r0 * 0.7, steps: 16, wander: 0.1, flare: 0.6 })
    heads.push({ limb: main, R: H * g.umbel * (plan === 'giant' ? 1.6 : 1.05), centre: true })
    const rows = plan === 'giant' ? 1 : rng.int(2, 3)
    for (let j = 0; j < rows; j++) { const t = plan === 'giant' ? rng.range(0.6, 0.75) : mix(0.4, 0.75, j / Math.max(1, rows - 1)), n = plan === 'giant' ? rng.int(2, 4) : rng.int(2, 3); for (let i = 0; i < n; i++) { const q = G.at(main, t + rng.range(-0.03, 0.03)), a = a0 + i / n * TAU + j * 1.1; heads.push({ limb: G.limb(q.p, out(a, rng.range(0.45, 0.75)), H * rng.range(0.2, 0.32) * (plan === 'giant' ? 1.2 : 1), { r0: q.r * 0.45, r1: q.r * 0.3, steps: 8, wander: 0.15, rise: 0.5, depth: 1, from: q }), R: H * g.umbel * rng.range(0.55, 0.75) }) } }
  } else for (let i = 0, n = rng.int(3, 7); i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = a0 + i * GOLDEN; heads.push({ limb: G.limb([Math.cos(a) * q * r0 * 4, 0, Math.sin(a) * q * r0 * 4], out(a, q * 0.3 + 0.03), H * rng.range(0.55, 1), { r0: r0 * rng.range(0.7, 1), r1: r0 * 0.55, steps: 14, wander: 0.15, rise: 0.1 }), R: H * g.umbel * rng.range(0.75, 1.1) }) }
  const sk = G.done()
  stock.roots(ctx, m, sk)
  for (const l of sk.limbs) cane(ctx, m, l, cn)
  // Leaves: a few divided ones from the ground and from the lower nodes of the main canes.
  for (let i = 0, n = plan === 'globes' ? 2 : rng.int(3, 5); i < n; i++) { const a = a0 + i * GOLDEN * 1.3 + 0.7; pinnate(ctx, m, [Math.cos(a) * r0, H * 0.01, Math.sin(a) * r0], out(a, rng.range(0.7, 1.1)), H * rng.range(0.28, 0.42), shape, { flex: 0, phase: i / n }) }
  for (const l of sk.limbs) if (!l.depth) for (let i = 0, n = rng.int(0, 2); i < n; i++) { const q = nodeAt(l, rng.range(0.2, 0.45)), a = rng.range(0, TAU); pinnate(ctx, m, q.p, norm(add(around(q.dir, a), mul(q.dir, 0.5))), H * rng.range(0.2, 0.3), shape, q) }
  heads.forEach((h, i) => {
    const q = nodeAt(h.limb, 1), sh = o.shape !== 'nest' && rng.chance(o.nests) ? 'nest' : o.shape
    m.at().bind(q.flex, q.phase)
    umbel(ctx, m, q.p, q.dir, h.R, o, { shape: sh, seed: sh !== 'nest' && !h.centre && rng.chance(o.seeds), phase: q.phase + i * 0.1, centre: h.centre || plan === 'meadow' })
  })
}
