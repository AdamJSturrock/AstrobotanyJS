// Broadleaf trees answered: peeling birches, brood oaks, lowering banyans, jelly blossom, fire maples, ribbon gums, silk puffs.
import { add, clamp, cross, dot, GOLDEN, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { stock } from '../grow.js'
import { around, foot, line, walk, wood } from './earthtrees.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const WHITE = [0.82, 0.8, 0.76], CHAR = [0.035, 0.03, 0.03]

/**
 * A strip of something flat along pts: a very flat closed tube, so its two faces can be painted apart (a = 0..TAU round it,
 * the outer face has sin(a) > 0). side0 is the way its width lies at the start; twist turns it along its length.
 */
export function strip(ctx, m, pts, side0, W, { twist = 0, flat = 0.14, paint, sides = 8 } = {}) {
  const fs = frames(pts), f0 = fs[0], s = norm(sub(side0, mul(f0.y, dot(side0, f0.y)))), a0 = Math.atan2(dot(cross(f0.x, s), f0.y), dot(f0.x, s))
  const fr = fs.map(f => { const x = rotate(f.x, f.y, a0 + twist * f.t); return { ...f, x, z: cross(x, f.y) } })
  return tube(m, fr, { keepRoot: true, sides: ctx.sides(sides), flat, cap: 'none', radius: t => W(t) * 0.5, paint })
}

/** A curl of bark that has let go: it lies on the trunk, lifts off, streams and rolls up at its end. Two faces: pale outside, coloured inside. */
function peel(ctx, m, q, len, wide, ph, { outer, inner }) {
  const { rng, pal } = ctx, up = q.dir, n = q.n, roll = rng.range(4, 8) * rng.sign(), goal = norm(add(add(mul(up, 0.75), mul(n, 0.7)), mul(ctx.drift, 0.3))), N = ctx.k(22, 10), side = cross(up, n), wf = rng.range(1, 2.2), wq = rng.range(0, TAU)
  let d = norm(add(mul(up, 0.75), mul(n, 0.45)))
  const pts = walk(mad(q.p, n, -q.r * 0.04), d, len, N, (e, t) => t > 0.6 ? rotate(e, side, roll * (t - 0.6) * 2.4 / N) : add(steer(e, goal, 0.1 + t * 0.1), mul(side, Math.sin(t * wf * TAU + wq) * 0.14)))
  m.at().bind(q.flex, q.phase).root(q.p, n); m.held = true
  strip(ctx, m, pts, side, t => wide * (1 - t * 0.7) * (0.7 + 0.3 * smooth(0, 0.1, t)) * (1 + 0.12 * Math.sin(t * 31 + wq)), { twist: rng.range(-1.2, 1.2), flat: 0.08, paint: (t, a) => { const out = Math.sin(a) > 0, edge = Math.abs(Math.cos(a)) ** 10; m.flex(len * 0.38, t, ph).skin(out ? 0.35 : 0.75, out ? 0.35 : 0.7, out ? 0.15 : 0).ink(out ? outer(t) : inner(t), 0.55 + 0.45 * smooth(0, 0.3, t)).glow(pal.glow, (edge * (0.25 + 0.6 * t) + (out ? 0 : t ** 3 * 0.25)) * ctx.lit) } })
  m.held = false
}

/** A twig that arches out and weeps, with a lit catkin hanging from its end, swinging as one. */
function catkin(ctx, m, q, d, L, ph, kind) {
  const { rng, pal } = ctx, N = ctx.k(9, 5), cl = L * rng.range(0.55, 0.9), tot = L + cl, w = L * 0.024
  const pts = walk(q.p, norm(add(d, [0, 0.4, 0])), L, N, (e, t) => steer(e, DOWN, 0.1 + t * 0.12))
  const end = pts[N]; m.at().bind(q.flex, q.phase).root(q.p, d); m.held = true
  tube(m, pts, { sides: 4, radius: t => w * (1.2 - t * 0.7), paint: t => m.flex(tot * 0.3, t * L / tot, ph).skin(0.3, 0.4).ink(pal.stemAt(0.7 + t * 0.3)).glow() })
  const beads = ctx.count(kind === 'chain' ? 9 : 6) + 2
  for (let i = 0; i < beads; i++) { const s = (i + 0.5) / beads, p = mad(end, DOWN, cl * s), k = kind === 'chain' ? w * 2.2 * (1.2 - s * 0.5) : w * 1.6 * Math.sin(Math.PI * (0.15 + s * 0.8)) + w; turned(m, mad(p, DOWN, -k), DOWN, k, PROFILES.ball, { sides: 5, paint: v => m.flex(tot * 0.3, (L + cl * s) / tot, ph).skin(0.7, 0.8).ink(pal.nubAt(0.2 + s * 0.8)).glow(i === beads - 1 ? pal.glow2 : pal.glow, (i === beads - 1 ? 0.9 : 0.25 + s * 0.35) * ctx.lit) }) }
  if (kind === 'tassel') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, o = mad(end, DOWN, cl), e = norm([Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4]); tube(m, [o, mad(o, e, cl * 0.25), mad(o, e, cl * 0.5)], { sides: 3, cap: 'point', radius: t => w * 0.5 * (1 - t), paint: t => m.flex(tot * 0.3, 1, ph).skin(0.6, 0.5).ink(pal.threadAt(t)).glow(pal.glow2, t * 0.7 * ctx.lit) }) }
  m.held = false
}

/** Peelbirches: white trunks in a clump, dark dashes and lit chevrons on the bark, ribbons of it peeling off and swimming, weeping twigs with catkins. */
export function peelbirch(ctx, m) {
  const { rng, g, pal, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ clump: 3, pair: 2, single: 2, leaner: 2 })), n = { clump: rng.int(3, 5), pair: 2, single: 1, leaner: rng.int(1, 2) }[plan], o = rng.range(0, 99), cat = ctx.once('catkin', r => r.pick(['chain', 'tassel', 'bead']))
  const twiggy = []
  const white = WHITE.map((x, i) => mix(x, pal.rim[i], 0.25)), inner = t => pal.discAt(0.15 + t * 0.75), outer = t => { const c = pal.backAt(0.4 + t * 0.5); return white.map((x, i) => mix(x, c[i], smooth(0.15, 0.85, t) * 0.85)) }, r0 = H * g.girth * (n > 2 ? 0.75 : 1)
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + rng.range(-0.3, 0.3), spread = n > 1 ? r0 * 1.4 : 0, tilt = plan === 'leaner' ? rng.range(0.35, 0.6) : n > 1 ? rng.range(0.08, 0.28) : rng.range(0, 0.08), L = H * (k === 0 ? 1 : rng.range(0.7, 0.95)) / Math.cos(tilt * 0.7), out = [Math.cos(a), 0, Math.sin(a)], b0 = [out[0] * spread, 0, out[2] * spread], wob = rng.range(0, 9)
    const bow = plan === 'leaner' ? -0.25 : rng.range(-0.08, 0.08)
    const axis = t => add(b0, [out[0] * (Math.sin(tilt) * L * t + bow * L * t * t) + Math.sin(t * 5 + wob) * L * 0.012, Math.cos(tilt) * L * t * (1 - (plan === 'leaner' ? 0.18 * t * t : 0)), out[2] * (Math.sin(tilt) * L * t + bow * L * t * t) + Math.cos(t * 4 + wob) * L * 0.012])
    const joints = [], R = t => r0 * (1 - t * 0.85) * (1 + 0.8 * Math.exp(-t * 16))
    const bark = (t, a, p) => {
      const ln = noise(Math.cos(a) * 1.6 + o + k * 7, p[1] / r0 * 2.2, Math.sin(a) * 1.6), dash = smooth(0.38, 0.62, ln) * smooth(0.02, 0.1, t), sole = 1 - smooth(0.02, 0.14, t) + smooth(0.05, 0.5, noise(a * 2 + o, p[1] / r0 * 0.7, 3)) * (1 - smooth(0.05, 0.3, t)) * 0.6
      let chev = 0; for (const j of joints) { const dy = (p[1] - j.y) / j.r, da = Math.atan2(Math.sin(a - j.a), Math.cos(a - j.a)) * R(t) / j.r; if (dy < 0.3 && dy > -3) chev = Math.max(chev, smooth(0.32, 0.08, Math.abs(dy + 0.9 + Math.abs(da) * 0.65 - 0.4)) * smooth(2.6, 1.6, Math.abs(da))) }
      const c = white.map((x, i) => mix(mix(x, CHAR[i], clamp(dash * 0.85 + sole * 0.9)), CHAR[i] * 0.6, chev))
      return c
    }
    const glowAt = (t, a, p) => { let chev = 0; for (const j of joints) { const dy = (p[1] - j.y) / j.r, da = Math.atan2(Math.sin(a - j.a), Math.cos(a - j.a)) * R(t) / j.r; if (dy < 0.3 && dy > -3) chev = Math.max(chev, smooth(0.14, 0.02, Math.abs(dy + 0.9 + Math.abs(da) * 0.65 - 0.4)) * smooth(2.4, 1.4, Math.abs(da))) } return [pal.glow, chev * 0.9 * ctx.lit] }
    // Branches first, so the trunk knows where to put its chevrons.
    const nb = Math.round(g.boughs * (k ? 0.75 : 1)), bs = []
    for (let i = 0; i < nb; i++) { const t = mix(g.clear, 0.94, (i + rng.range(0.2, 0.8)) / nb), ba = a + i * GOLDEN * 1.5 + rng.range(-0.3, 0.3), p = axis(t); joints.push({ y: p[1], a: Math.atan2(Math.sin(ba), Math.cos(ba)), r: R(t), t }); bs.push({ t, ba }) }
    const trunk = wood(ctx, m, line(ctx.k(44, 16), axis), R, { sides: 16, bind: t => [t * 0.9, k * 0.21], skin: [0.25, 0.3], color: bark, glow: glowAt })
    // Root flares: short, white turning charcoal, sinking into the ground.
    for (let i = 0, nr = rng.int(4, 6); i < nr; i++) { const ra = a + i / nr * TAU + rng.range(-0.3, 0.3), dir = [Math.cos(ra), 0, Math.sin(ra)], rl = r0 * rng.range(3, 6); wood(ctx, m, line(ctx.k(8, 5), t => add(b0, [dir[0] * (r0 * 0.5 + rl * t), r0 * 1.6 * (1 - t) ** 2, dir[2] * (r0 * 0.5 + rl * t)])), t => r0 * 0.45 * (1 - t * 0.8), { sides: 7, cap: 'point', bind: () => [0, 0], skin: [0.25, 0.3], color: t => white.map((x, c) => mix(x, CHAR[c], 0.4 + t * 0.5)) }) }
    // Peeling ribbons: crowded at mid height, where the bark is thinnest.
    const np = ctx.count(Math.round(g.peel * (k ? 0.6 : 1)))
    for (let i = 0; i < np; i++) { const t = mix(0.06, g.clear + 0.12, rng.next() ** 0.8), q = trunk.out(t, rng.range(0, TAU)), len = H * g.peelLength * rng.range(0.55, 1.25) * (1.2 - t * 0.5); peel(ctx, m, q, len, R(t) * rng.range(1.1, 2), i * 0.137 + k * 0.3, { outer, inner }) }
    for (const { t, ba } of bs) {
      const q = trunk.at(t), d0 = norm(add(mul(q.dir, 0.55), mul([Math.cos(ba), 0, Math.sin(ba)], 0.85))), l = H * g.reach * (1.15 - t * 0.7) * rng.range(0.8, 1.15), rb = q.r * 0.48, ph = q.phase + t * 0.3
      const pts = walk(mad(q.p, d0, -q.r * 0.3), d0, l, ctx.k(12, 6), (e, s) => add(steer(e, UP, 0.05 - s * 0.12 * g.weep), mul(rng.dir(), 0.06)))
      const br = wood(ctx, m, pts, s => rb * (1 - s * 0.8) * (1 + 0.5 * Math.exp(-s * 10)), { sides: 8, bind: s => [q.flex + s * 0.35, ph], skin: [0.25, 0.3], color: (s, a, p) => white.map((x, i) => mix(x, CHAR[i], s * 0.75 + smooth(0.45, 0.62, noise(a + o, p[1] / rb, 1)) * 0.6 * (1 - s))) })
      if (rng.chance(0.5)) { const s = rng.range(0.1, 0.4), w = br.out(s, rng.range(0, TAU)); peel(ctx, m, w, H * g.peelLength * 0.6, rb * 1.4, ph + 0.5, { outer, inner }) }
      const limbs = [{ br, l }]
      for (let f = 0, nf = rng.int(1, 3); f < nf; f++) { const s = rng.range(0.3, 0.7), w = br.at(s), d = norm(add(around(w.dir, rng.range(0, TAU)), mul(w.dir, 0.9))), ll = l * rng.range(0.4, 0.6); limbs.push({ br: wood(ctx, m, walk(w.p, d, ll, ctx.k(8, 5), (e, u) => steer(e, DOWN, 0.04 + u * 0.08 * g.weep)), u => w.r * 0.7 * (1 - u * 0.75), { sides: 6, bind: u => [w.flex + u * 0.25, ph], skin: [0.25, 0.3], color: (u, a, p) => white.map((x, i) => mix(x, CHAR[i], 0.45 + u * 0.4)) }), l: ll }) }
      for (const { br: b, l: ll } of limbs) twiggy.push({ b, want: g.twigs * ll / H * 14 + 1, ph })
    }
  }
  // Catkins last, shared out under one budget so a big clump costs no more than a lone tree.
  const want = twiggy.reduce((a, q) => a + q.want, 0), share = Math.min(1, ctx.count(310) / want)
  for (const { b, want: w0, ph } of twiggy) { const nt = Math.max(1, Math.round(w0 * share)); for (let j = 0; j < nt; j++) { const s = mix(0.25, 1, (j + rng.next()) / nt), w = b.at(s), side = norm(cross(w.dir, UP)), d = norm(add(add(w.dir, mul(side, rng.range(-1, 1))), [0, -0.1, 0])); catkin(ctx, m, w, d, H * rng.range(0.06, 0.12) * g.twigLength, ph + j * 0.09, cat) } }
  m.at()
}
