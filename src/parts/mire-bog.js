// Snapjaws and dewlashes: toothed jaws that shut on whatever lands, and lashes furred with stalked drops of glue.
import { add, clamp, cross, frame, GOLDEN, mad, mix, mul, norm, perp, smooth, TAU } from '../core/math.js'
import { surface, tube, turned } from '../core/shapes.js'
import { cells } from '../core/noise.js'
import { lin2lab } from '../core/color.js'
import { FORMS, Grower } from '../core/skeleton.js'
import { ORGANS } from './organs.js'
import { flat, FLOWERS, limbOf, out, UP, walk } from './mire.js'

// ---------------------------------------------------------------- snapjaws

export const jawOptions = (rng, plan) => ({
  kind: rng.weighted(plan === 'snapWheel' ? { jaw: 1 } : { jaw: 3, claw: 1.3 }), lobes: rng.int(3, 5), long: rng.range(1.05, 1.45), cup: rng.range(0.14, 0.3), curl: rng.range(0.06, 0.16), thick: rng.range(0.07, 0.11),
  teeth: rng.int(11, 18), tooth: rng.range(0.4, 0.75), bendT: rng.range(0.25, 0.7), glands: rng.range(0.4, 1), band: rng.range(0.07, 0.14), seed: rng.range(0, 99), inner: rng.pick(['throat', 'disc', 'throat', 'tip']),
})
const SPIKE = [[0.35, 0], [0.22, 1.4], [0.1, 2.9], [0, 4]], HAIR = [[0.3, 0], [0.14, 2.6], [0.34, 3], [0.26, 3.5], [0, 3.8]]

/** Faces of a trap: leafy outside, a wet coloured throat dotted with glands inside, a nectar band at the rim. */
const faces = (ctx, o) => {
  const { pal } = ctx, leaf = lin2lab(pal.leafAt(0.35)), far = c => { const q = lin2lab(c); return Math.hypot(q[0] - leaf[0], (q[1] - leaf[1]) * 2, (q[2] - leaf[2]) * 2) }
  // The throat takes whichever palette colour stands furthest from the leaf, so it always reads against the outside.
  const inC = ctx.once('throat', () => [pal.throat, pal.tip, pal.glow, pal.glow2, pal.disc, pal.top].sort((a, b) => far(b) - far(a))[0])
  return {
    outer: (x, p, s = 0.5) => { const vein = smooth(0.9, 1, Math.abs(Math.sin(Math.PI * s * 13 + x * 0.8))) * smooth(0.05, 0.3, x); return ctx.mark(pal.leafAt(0.18 + 0.4 * x).map(c => c * (1 - 0.3 * vein)), p, 0.8) },
    inner: (x, p) => { const [g1] = cells(p[0] * 14 + o.seed, p[1] * 14, p[2] * 14), c = inC.map((q, i) => mix(q * (0.55 + 0.45 * x), pal.discAt(0.8)[i], 0.15 * x)), dot = smooth(0.24, 0.12, g1) * o.glands; return c.map((q, i) => mix(q, pal.tip[i], dot * 0.5)) },
    band: x => smooth(1 - o.band * 1.6, 1 - o.band * 0.4, x),
  }
}

/** A trap: two hinged lobes on a midrib, or three to five spoon lobes closing like a fist. Grows along +y, mouth towards +z. tip.open 0 shut .. 1 wide. */
ORGANS.snapjaw = (ctx, m, f, R, tip) => {
  const o = ctx.once('snapjaw', rng => jawOptions(rng, ctx.genome.form)), { rng } = ctx, open = tip?.open ?? rng.range(0, 1)
  // Stiff: it rides the end of its leaf, so it borrows the leaf's swing.
  const lock = tip?.amp ? [tip.amp / R, tip.ph] : [0.1, rng.next()], fx = () => m.flex(lock[0], 1, lock[1]), fine = clamp(R / (ctx.height * 0.08), 0.5, 1)
  m.at(f, R)
  ;(o.kind === 'claw' ? claw : jaw)(ctx, m, o, open, fx, fine)
  m.at()
}

function jaw(ctx, m, o, open, fx, fine) {
  const { pal, lit } = ctx, F = faces(ctx, o), Lt = 2 * o.long, th = mix(0.035, 1, open), fat = open < 0.12 ? 1.45 : 1, curl = o.curl * smooth(0.1, 0.4, open)
  const W = s => Math.sin(Math.PI * clamp(s)) ** 0.55 * (1 + 0.1 * Math.sin(TAU * s - 0.6))
  const P = (side, s, x, face) => {
    const w = W(s), d = [side * Math.sin(th), 0, Math.cos(th)], n = [-side * Math.cos(th), 0, Math.sin(th)], tk = o.thick * (1 - 0.65 * x) * Math.sqrt(w) + 0.004
    const off = -o.cup * fat * w * Math.sin(Math.PI * x) ** 0.9 + curl * w * smooth(0.65, 1, x) ** 2 + face * tk / 2
    return [d[0] * x * w + n[0] * off, s * Lt, -0.07 * Math.sin(Math.PI * s) + d[2] * x * w + n[2] * off]
  }
  // One closed skin: outside of lobe A, its inside, the inside of B, the outside of B.
  const k = ctx.k(Math.round(9 * fine), 4), nu = 4 * k, nv = ctx.k(Math.round(24 * fine), 8), seg = u => { const j = Math.round(u * nu) % nu, g = Math.floor(j / k), e = (1 - Math.cos(Math.PI * (j % k) / k)) / 2; return [g < 2 ? 1 : -1, g === 0 || g === 2 ? e : 1 - e, g === 1 || g === 2 ? 1 : -1] }
  surface(m, nu, nv, (u, v) => { const [side, x, face] = seg(u); return P(side, v, x, face) }, {
    loop: true, paint: (u, v, p) => {
      const [, x, face] = seg(u); fx()
      if (face < 0) m.skin(0.4, 0.35).ink(F.outer(x, p, v), 0.55 + 0.45 * x).glow()
      else { const b = F.band(x); m.skin(0.65, 0.8).ink(F.inner(x, p).map((c, i) => mix(c, pal.rim[i], b * 0.8)), 0.45 + 0.55 * x).glow(pal.glow2, b * 0.45 * lit) }
    },
  })
  for (const side of [1, -1]) {
    // Teeth: one lobe's sit between the other's, so a shut jaw interlocks.
    const n = Math.round(o.teeth * (0.6 + 0.4 * fine)), d = [side * Math.sin(th), 0, Math.cos(th)], nn = [-side * Math.cos(th), 0, Math.sin(th)]
    for (let i = 0; i < n; i++) {
      const s = mix(0.07, 0.93, (i + (side > 0 ? 0.25 : 0.75)) / n), L = o.tooth * (0.45 + 0.55 * Math.sin(Math.PI * s)) * W(s) ** 0.3, dir = norm(add(add(d, mul(nn, curl * 2)), [0, (s - 0.5) * 0.7, 0]))
      turned(m, P(side, s, 0.985, 0), dir, L / 4, SPIKE, { sides: 4, bend: v => mul(nn, L * o.bendT * v * v), paint: v => { fx(); m.skin(0.4, 0.6).ink(pal.nubAt(0.35 + 0.65 * v), 0.6 + 0.4 * v).glow(pal.glow2, v ** 6 * 0.4 * lit) } })
    }
    // Trigger hairs, their tips lit as a lure.
    if (fine > 0.6) for (const [s, x] of [[0.36, 0.42], [0.55, 0.5], [0.72, 0.38]]) turned(m, P(side, s, x, 1), norm(add(nn, [0, 0.15, 0])), 0.045, HAIR, { sides: 4, paint: v => { fx(); m.ink(pal.nubAt(0.5 + 0.5 * v), 0.7).glow(pal.glow, v > 0.7 ? 0.9 * lit : 0) } })
  }
  // A swollen keel where the jaw meets its leaf.
  turned(m, [0, -0.14, -0.05], UP, 0.13, [[0.5, 0], [0.78, 0.6], [0.6, 1.4], [0.25, 2.1]], { sides: ctx.sides(8), paint: v => { fx(); m.skin(0.4, 0.4).ink(pal.leafAt(0.25 + 0.2 * v), 0.6 + 0.3 * v).glow() } })
}

function claw(ctx, m, o, open, fx, fine) {
  const { pal, lit } = ctx, F = faces(ctx, o), n = o.lobes, Ls = 1.7 * o.long, steps = ctx.k(Math.round(22 * fine), 8), W0 = 2 / n, a0 = ctx.rng.range(0, TAU)
  // One lobe's spine in its own plane: heading from upright psi turns inwards, so shut lobes meet over the axis.
  const p0 = mix(0.85, 1.3, open), p1 = mix(-1, 0.75, open ** 0.8), sp = []
  { let r = 0.12, h = 0.04; for (let i = 0; i <= steps; i++) { const s = i / steps, psi = mix(p0, p1, s); sp.push([r, h, psi]); r += Math.sin(psi) * Ls / steps; h += Math.cos(psi) * Ls / steps } }
  const miss = (sp[steps][0] - 0.03) * (1 - open)
  const at = s => { const f = clamp(s) * steps, i = Math.min(steps - 1, Math.floor(f)), u = f - i, a = sp[i], b = sp[i + 1]; return [mix(a[0], b[0], u) - s * s * miss, mix(a[1], b[1], u), mix(a[2], b[2], u)] }
  const W = s => W0 * Math.sin(Math.PI * clamp(s) ** 0.75) ** 0.65
  for (let i = 0; i < n; i++) {
    const al = a0 + i / n * TAU, rad = [Math.cos(al), 0, Math.sin(al)], side = [-Math.sin(al), 0, Math.cos(al)]
    const P = (s, x, face) => { const [r, h, psi] = at(s), w = W(s), nIn = add(mul(rad, -Math.cos(psi)), mul(UP, Math.sin(psi))), tk = o.thick * (1 - 0.5 * Math.abs(x)) * Math.sqrt(w / W0) + 0.004; return add(add(add(mul(rad, r), mul(UP, h)), mul(side, x * w)), mul(nIn, o.cup * 1.4 * w * x * x + face * tk / 2)) }
    const k = ctx.k(Math.round(8 * fine), 4), seg = u => { const j = Math.round(u * 2 * k) % (2 * k), q = (j % k) / k; return j < k ? [-Math.cos(Math.PI * q), -1] : [Math.cos(Math.PI * q), 1] }
    surface(m, 2 * k, steps, (u, v) => { const [x, face] = seg(u); return P(v, x, face) }, {
      loop: true, paint: (u, v, p) => {
        const [x, face] = seg(u), e = 1 - Math.abs(x) * 0.5; fx()
        if (face < 0) m.skin(0.4, 0.35).ink(F.outer(0.3 + 0.7 * v, p, Math.abs(x) * 0.6), 0.5 + 0.5 * v).glow()
        else { const b = F.band(Math.max(Math.abs(x), v ** 3)); m.skin(0.65, 0.75).ink(F.inner(v * e, p).map((c, j) => mix(c, pal.rim[j], b * 0.8)), 0.4 + 0.6 * v).glow(pal.glow2, b * 0.45 * lit) }
      },
    })
    // Teeth down both margins and round the tip, bent inwards so neighbours cross when the fist shuts.
    const tn = Math.round(o.teeth * 0.55 * (0.6 + 0.4 * fine))
    for (const sx of [-1, 1]) for (let j = 0; j < tn; j++) {
      const s = mix(0.22, 0.97, (j + (sx > 0 ? 0.3 : 0.8)) / tn), [, , psi] = at(s), T = add(mul(rad, Math.sin(psi)), mul(UP, Math.cos(psi))), nIn = add(mul(rad, -Math.cos(psi)), mul(UP, Math.sin(psi))), L = o.tooth * 0.75 * (0.5 + 0.5 * Math.sin(Math.PI * s))
      turned(m, P(s, sx * 0.985, 0), norm(add(add(mul(side, sx), mul(T, 0.45 + s * 0.6)), mul(nIn, 0.2))), L / 4, SPIKE, { sides: 4, bend: v => mul(nIn, L * o.bendT * v * v), paint: v => { fx(); m.skin(0.4, 0.6).ink(pal.nubAt(0.35 + 0.65 * v), 0.6 + 0.4 * v).glow(pal.glow2, v ** 6 * 0.4 * lit) } })
    }
    if (fine > 0.6) { const b = P(0.45, 0, 1), [, , psi] = at(0.45), nIn = add(mul(rad, -Math.cos(psi)), mul(UP, Math.sin(psi))); turned(m, b, nIn, 0.05, HAIR, { sides: 4, paint: v => { fx(); m.ink(pal.nubAt(0.5 + 0.5 * v), 0.7).glow(pal.glow, v > 0.7 ? 0.9 * lit : 0) } }) }
  }
  turned(m, [0, -0.16, 0], UP, 0.2, [[0.4, 0], [0.8, 0.5], [0.95, 1], [0.6, 1.5], [0.2, 1.7]], { sides: ctx.sides(10), paint: v => { fx(); m.skin(0.4, 0.4).ink(pal.leafAt(0.2 + 0.25 * v), 0.6 + 0.35 * v).glow() } })
}

/** An umbel of small starry flowers on a scape held high above the traps, out of their reach. */
FLOWERS.umbel = (ctx, m, l) => {
  const { pal, rng, lit } = ctx, e = l.nodes.at(-1), R = ctx.height * rng.range(0.02, 0.03), n = rng.int(3, 7), ph = e.phase
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.3, 0.3), d = norm(add(out(a, rng.range(0.35, 1)), mul(l.dir, 0.4))), Lp = R * rng.range(1.4, 2.6), q = mad(e.p, d, Lp), sw = Lp * 0.3
    m.at().bind(e.flex ?? 1, ph); tube(m, [e.p, mad(mad(e.p, d, Lp * 0.5), UP, Lp * 0.1), q], { sides: 4, radius: () => R * 0.07, cap: 'none', paint: t => m.flex(sw, t, ph + i * 0.1).skin(0.3, 0.3).ink(pal.stemAt(0.75)).glow() })
    m.at(frame(q, norm(add(d, UP))), R).skin(0.7, 0.35)
    for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + i, r = [Math.cos(b), 0, Math.sin(b)], s = [-Math.sin(b), 0, Math.cos(b)]; surface(m, 5, ctx.k(6, 3), (u, v) => { const x = (u * 2 - 1) * 0.42 * Math.sin(Math.PI * (0.08 + 0.92 * v) ** 0.7); return add(add(mul(r, 0.12 + 0.9 * v), mul(s, x)), [0, 0.18 * v * v - 0.1 * x * x, 0]) }, { thin: true, paint: (u, v) => m.flex(sw / R, 1, ph + i * 0.1).ink(pal.discAt(0.6 + 0.4 * v).map(c => c * (0.9 + 0.1 * Math.cos((u - 0.5) * 20))), 0.7 + 0.3 * v).glow() }) }
    turned(m, [0, -0.05, 0], UP, 0.12, [[0.6, 0], [1, 0.6], [0.7, 1.2], [0, 1.4]], { sides: 6, paint: () => m.flex(sw / R, 1, ph + i * 0.1).ink(pal.leafAt(0.6), 0.7).glow(pal.glow2, 0.4 * lit) })
  }
  m.at()
}

// Body plans. Each trap tip carries open, its stage: young traps sit shut, old ones gape.
const trapTip = (G, open) => { G.tips.at(-1).open = open; return G.tips.at(-1) }
const hintOf = d => { const h = cross(d, UP); return Math.hypot(...h) < 1e-3 ? [1, 0, 0] : norm(h) }
const petiole = (G, from, d, L, { open, size, droop = 0.12, rise = 0, depth = 1 }) => {
  const pts = walk(from.p ?? from, d, L, 8, (dd, t) => add(dd, [0, -droop * t + rise * (1 - t), 0])), dir = norm([pts[8][0] - pts[7][0], pts[8][1] - pts[7][1], pts[8][2] - pts[7][2]])
  limbOf(G, pts, L * 0.03, L * 0.02, { from: from.p ? from : undefined, depth, kind: 'petiole', width: L * 0.11, tip: dir, size: size ?? L * 0.24, hint: hintOf(dir) }); return trapTip(G, open)
}
const stage = (rng, youth) => youth > 0.75 ? rng.range(0, 0.15) : rng.chance(0.28) ? rng.range(0, 0.1) : rng.range(0.4, 1)
const scapes = (G, rng, H, k, flower) => { for (let i = 0; i < k; i++) { const a = rng.range(0, TAU), L = H * rng.range(1.1, 1.5); limbOf(G, walk([0, 0, 0], out(a, rng.range(0.05, 0.2)), L, 12, (d, t) => add(d, [Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02])), H * 0.008, H * 0.005, { kind: 'scape', flower }) } }

/** Leaves flat on the bog in a spiral, every leaf ending in a jaw; the young ones in the middle still shut. */
FORMS.snapRosette = (rng, g) => {
  const G = new Grower(rng), H = g.height, n = Math.max(6, Math.round(g.arms * 1.5)), a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, L = H * mix(0.35, 0.9, q) * rng.range(0.85, 1.1); petiole(G, [0, 0.02 * H, 0], out(a0 + i * GOLDEN, mix(0.45, 1.12, q)), L, { open: stage(rng, 1 - q), droop: 0.1 * q, size: L * mix(0.22, 0.28, q) }) }
  scapes(G, rng, H * 0.9, rng.chance(0.55) ? rng.int(1, 2) : 0, 'umbel')
  return G.done()
}
/** A basal tuft, and long stalks that lift jaws into the air like heads on necks. */
FORMS.snapStalks = (rng, g) => {
  const G = new Grower(rng), H = g.height, a0 = rng.range(0, TAU), n = Math.max(3, Math.round(g.arms * 0.6))
  for (let i = 0, k = rng.int(5, 8); i < k; i++) { const L = H * rng.range(0.16, 0.26); petiole(G, [0, 0.01 * H, 0], out(a0 + i * GOLDEN, rng.range(0.9, 1.3)), L, { open: stage(rng, rng.next()), droop: 0.1 }) }
  for (let i = 0; i < n; i++) {
    const a = a0 + i * GOLDEN + rng.range(-0.3, 0.3), L = H * rng.range(0.6, 1) * (1 - 0.3 * i / n), bend = rng.range(0.1, 0.35) + g.spread * 0.2
    const pts = walk([0, 0, 0], out(a, rng.range(0.08, 0.3) + g.spread * 0.25), L, 14, (d, t) => add(d, add(mul(flat(a), bend * 0.12 * t), [0, -0.09 * t * t * (1 + g.spread), 0]))), d = norm([pts[14][0] - pts[13][0], pts[14][1] - pts[13][1], pts[14][2] - pts[13][2]])
    limbOf(G, pts, H * g.girth * 0.75, H * g.girth * 0.45, { kind: 'stalk', tip: d, size: H * rng.range(0.1, 0.14) * (1 - 0.25 * i / n), hint: hintOf(d) }); trapTip(G, rng.chance(0.2) ? rng.range(0, 0.1) : rng.range(0.5, 1))
  }
  return G.done()
}
/** An upright column with whorls of jaws: wide open and heavy below, small and shut near the top. */
FORMS.snapColumn = (rng, g) => {
  const G = new Grower(rng), H = g.height, r = H * g.girth, a0 = rng.range(0, TAU), side = [-Math.sin(a0), 0, Math.cos(a0)]
  const col = G.limb([0, 0, 0], out(a0, g.lean * 0.25), H * 0.9, { r0: r * 1.3, r1: r * 0.45, steps: 16, wander: g.wander * 0.3, bend: [side, rng.range(-0.3, 0.3)], flare: g.flare, tip: false }); col.kind = 'vine'
  const tiers = rng.int(3, 5)
  for (let j = 0; j < tiers; j++) {
    const t = mix(0.22, 0.86, j / (tiers - 1)), f = G.at(col, t), k = rng.int(3, 5), a = a0 + j * 1.1
    for (let i = 0; i < k; i++) { const L = H * mix(0.3, 0.14, t) * rng.range(0.85, 1.1); petiole(G, f, out(a + i / k * TAU, mix(1.25, 0.75, t)), L, { open: stage(rng, t * 0.9), droop: mix(0.25, 0.05, t), size: L * 0.28 }) }
  }
  const top = col.nodes.at(-1); for (let i = 0; i < 3; i++) petiole(G, top, out(a0 + i / 3 * TAU, 0.35), H * 0.07, { open: rng.range(0, 0.08), droop: 0, size: H * 0.022 })
  return G.done()
}
/** Arching wands that carry wheels of small jaws at every node, like spokes. */
FORMS.snapWheel = (rng, g) => {
  const G = new Grower(rng), H = g.height, a0 = rng.range(0, TAU), stems = rng.int(1, 3)
  for (let k = 0; k < stems; k++) {
    const a = a0 + k / stems * TAU + rng.range(-0.3, 0.3), L = H * rng.range(0.9, 1.2) * (k ? 0.8 : 1), arch = rng.range(0.6, 1.1)
    const pts = walk([0, 0, 0], out(a, rng.range(0.1, 0.3)), L, 20, (d, t) => add(d, add(mul(flat(a), 0.06 * arch), [0, -0.07 * arch * t, 0]))), wand = limbOf(G, pts, H * g.girth, H * g.girth * 0.45, { kind: 'vine' })
    const whorls = rng.int(3, 4)
    for (let j = 0; j < whorls; j++) {
      const t = mix(0.3, 0.97, j / (whorls - 1)), f = { ...wandAt(wand, t), len: L * t, phase: wand.nodes[0].phase }, x = perp(f.dir), z = cross(f.dir, x), m = rng.int(4, 6), Lw = H * mix(0.14, 0.08, t)
      for (let i = 0; i < m; i++) { const b = i / m * TAU + j, d = norm(add(add(mul(x, Math.cos(b)), mul(z, Math.sin(b))), mul(f.dir, 0.45))); petiole(G, f, d, Lw, { open: stage(rng, t * 0.8), droop: 0.04, size: Lw * 0.55, depth: 2 }) }
    }
  }
  return G.done()
}
const wandAt = (l, t) => { const f = clamp(t) * (l.nodes.length - 1), i = Math.min(l.nodes.length - 2, Math.floor(f)), u = f - i, a = l.nodes[i].p, b = l.nodes[i + 1].p; return { p: [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)], dir: norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]) } }
