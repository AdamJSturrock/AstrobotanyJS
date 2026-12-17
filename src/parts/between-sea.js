// Builders for the sea-going families of team between: clamworts, frillbacks and starcreeps.
import { add, clamp, cross, curve, dot, frame, lerp, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { crown, crownOptions } from './crown.js'
import { hold, knuckle } from './between.js'

const UP = [0, 1, 0]

/** Clamworts: two fluted valves on a hinge, a ruffled lit mantle between them. They shut on the slow beat: quick to close, slow to open. */
export function clamwort(ctx, m) {
  const { rng, pal, height: H } = ctx, kind = ctx.once('kind', r => r.pick(['seated', 'stalked', 'cluster', 'fan', 'seated'])), look = ctx.once('clam', r => ({ ribs: r.int(7, 15), open: r.range(0.8, 1.35), deep: r.range(0.16, 0.26), waves: r.int(9, 16), spots: r.range(2.5, 4.5), pearls: r.int(1, 4), siphon: r.range(0.6, 1), mouth: crownOptions(r, ctx.g, { depth: 0.22, stalk: 0.82, lip: 0.24, centre: 'well', rim: 'bead', rimSize: 0.09, rimCover: 0.9, inner: 0, ruffle: 0.08, lobes: 0, ribs: 18, fill: 0, tendrils: r.int(0, 8), tendrilLength: 1.2, tendrilWidth: 0.05, glowAt: 'throat', clear: false }) })), a0 = rng.range(0, TAU)
  const stalk = (pts, r0, r1, f1) => { m.at(); tube(m, pts, { keepRoot: true, sides: ctx.sides(12), cap: 'round', radius: t => mix(r0, r1, t) * knuckle(t, 4, 0.18) * (1 + 0.7 * Math.exp(-t * 14)), paint: (t, a, p) => m.root(at3(pts, t), UP, false).bind(t * f1, 0.2).flex(0).skin(0.35, 0.5).ink(ctx.mark(pal.stemAt(0.05 + t * 0.55), p, t), ctx.ground(p)).glow(pal.glow, (0.5 + 0.5 * Math.sin(t * 40)) ** 8 * 0.3 * ctx.lit) }) }
  if (kind === 'seated' || kind === 'fan') {
    const Hm = H * (kind === 'fan' ? 0.78 : 0.62), O = [0, H * 0.05, 0], Z = [Math.cos(a0), 0, Math.sin(a0)]
    byssus(ctx, m, O, Hm)
    const tip = [-Math.sin(a0), 0, Math.cos(a0)]; clam(ctx, m, O, norm(add(UP, mul(tip, rng.sign() * rng.range(0.45, 0.8)))), Z, Hm, Hm * (kind === 'fan' ? 0.55 : rng.range(0.8, 1)), kind === 'fan' ? { ...look, open: look.open * 0.7 } : look, 0, kind === 'fan')
  } else if (kind === 'stalked') {
    const Hm = H * 0.42, h = H * rng.range(0.38, 0.5), b = rng.range(0.5, 1), O = [Math.cos(a0 + 1) * H * 0.06, h, Math.sin(a0 + 1) * H * 0.06], Y = norm(add(UP, mul([Math.cos(a0 + 1), 0, Math.sin(a0 + 1)], b)))
    stalk(curve([[0, 0, 0], [0, h * 0.5, 0], mad(O, Y, -Hm * 0.05)], 16), H * 0.05, H * 0.035, 0.3)
    clam(ctx, m, O, Y, norm(cross(Y, [-Math.sin(a0 + 1), 0, Math.cos(a0 + 1)])), Hm, Hm * rng.range(0.8, 1), look, 0.3, false)
  } else {
    const fork = [0, H * 0.26, 0], n = rng.int(2, 4); stalk(curve([[0, 0, 0], [H * 0.02, H * 0.13, 0], fork], 10), H * 0.05, H * 0.04, 0.15)
    for (let i = 0; i < n; i++) { const b = a0 + i / n * TAU + rng.range(-0.3, 0.3), out = [Math.cos(b), 0, Math.sin(b)], h = H * rng.range(0.3, 0.56), O = add([out[0] * H * 0.2, h, out[2] * H * 0.2], [0, 0, 0]), Y = norm(add(UP, mul(out, rng.range(0.6, 1.3)))), Hm = H * rng.range(0.26, 0.34); stalk(curve([fork, add(lerp(fork, O, 0.5), [0, H * 0.06, 0]), mad(O, Y, -Hm * 0.05)], 10), H * 0.03, H * 0.022, 0.35); clam(ctx.fork('c' + i), m, O, Y, norm(cross(Y, [-out[2], 0, out[0]])), Hm, Hm * rng.range(0.8, 1), look, 0.35, false) }
  }
  m.at()
}
const at3 = (pts, t) => { const f = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return lerp(pts[i], pts[i + 1], f - i) }
/** Threads that tie a seated clam to the ground. */
function byssus(ctx, m, O, Hm) {
  const { rng, pal } = ctx
  for (let i = 0, n = rng.int(6, 10); i < n; i++) { const b = rng.range(0, TAU), o = [Math.cos(b), 0, Math.sin(b)], l = Hm * rng.range(0.25, 0.5), pts = curve([O, add(O, add(mul(o, l * 0.4), [0, -O[1] * 0.4, 0])), add([O[0], 0.002, O[2]], mul(o, l))], 10); m.at(); tube(m, pts, { keepRoot: true, sides: 4, cap: 'point', radius: t => Hm * 0.008 * (1.3 - t), paint: (t, a, p) => m.root(p, UP, false).bind(0, 0).flex(0).skin(0.5, 0.6).ink(pal.threadAt(0.2 + t * 0.6), 0.7).glow(pal.glow, t * 0.3 * ctx.lit) }) }
}
/** One clam: hinge at O along Z, gaping towards Y. Valve height Hm, half length W. */
function clam(ctx, m, O, Y, Z, Hm, W, look, bind, fan) {
  const { rng, pal } = ctx, seed = rng.range(0, 99), D = Hm * look.deep, k = fan ? look.ribs + 6 : look.ribs, fl = fan ? 0.05 : 0.032
  m.at().bind(bind, 0.2).flex(0)
  hold(m, O, Y, () => {
    for (const s of [-1, 1]) {
      const U = rotate(Y, Z, -s * look.open / 2), Nv = mul(norm(cross(U, Z)), s), shift = s > 0 ? 0 : Math.PI
      const rib = f => Math.sin(f * k + shift), P = (f, v, off = 0) => { const r = rib(f), q = v * (1 + 0.05 * Math.abs(r) * v ** 4); return add(O, add(add(mul(Z, W * Math.cos(f) * q), mul(U, Hm * Math.sin(f) ** 0.85 * q)), mul(Nv, D * Math.sin(Math.PI * Math.min(1, v ** 0.8)) ** 0.8 * Math.sin(f) ** 0.5 + Hm * fl * r * v ** 1.3 + off))) }
      // The valve: growth lines across, ribs out from the hinge.
      surface(m, ctx.k(72, 28), ctx.k(26, 10), (u, v) => P(u * Math.PI, v), { thin: true, paint: (u, v, p) => { const f = u * Math.PI, r = rib(f), band = 0.5 + 0.5 * Math.sin(v * 40 + fbm(f * 2 + seed, v * 3, s, 2) * 4), c = pal.stemAt(clamp(0.2 + v * 0.6 + band * 0.12)).map((x, i) => mix(x, pal.rim[i], smooth(0.3, 1, r) * 0.3 + smooth(0.85, 1, v) * 0.4)); m.skin(0.15, 0.65, 0.2).ink(ctx.mark(c.map(x => x * (0.75 + 0.25 * band)), p, v), 0.5 + 0.5 * smooth(0, 0.5, v)).glow(pal.glow, smooth(0.96, 1, v) * 0.2 * ctx.lit) } })
      tube(m, Array.from({ length: ctx.k(60, 24) + 1 }, (_, i) => P(mix(0.03, 0.97, i / ctx.k(60, 24)) * Math.PI, 1)), { keepRoot: true, sides: ctx.sides(6), cap: 'round', radius: t => Hm * 0.02 * Math.sin(Math.PI * mix(0.03, 0.97, t)) ** 0.3, paint: () => m.skin(0.3, 0.8).ink(pal.rim).glow(pal.glow2, 0.25 * ctx.lit) })
      // The mantle: lines the valve and rolls out over its lip in a ruffle, spotted and shot with colour.
      const Q = (f, v) => { const over = Math.max(0, v - 1) / 0.16, ps = over * Math.PI * 0.85, ruff = Hm * 0.045 * Math.sin(f * look.waves + s * 2 + seed) * smooth(0.6, 1.16, v); return add(P(f, Math.min(v, 1), -Hm * 0.022), add(mul(U, Hm * 0.07 * Math.sin(ps) + ruff), mul(Nv, Hm * 0.07 * (1 - Math.cos(ps)) + ruff * 0.5))) }
      surface(m, ctx.k(64, 24), ctx.k(22, 9), (u, v) => Q(mix(0.05, 0.95, u) * Math.PI, mix(0.3, 1.16, v)), { thin: true, paint: (u, v, p) => { const f = mix(0.05, 0.95, u) * Math.PI, w = mix(0.3, 1.16, v), [c1] = cells(f * look.spots + seed, w * 2.6, s * 7), spot = smooth(0.42, 0.12, c1), streak = Math.abs(Math.sin(f * look.ribs * 0.5 + noise(f * 3, w * 3, seed) * 2)) ** 6, edge = smooth(0.95, 1.12, w); m.flex(Hm * 0.06, edge, f / Math.PI * 0.5 + (s > 0 ? 0 : 0.5)).skin(0.55, 0.95, 0.9).ink(pal.discAt(clamp(0.1 + w * 0.55 + streak * 0.25)).map((x, i) => mix(x * (0.75 + 0.35 * streak), pal.glow2[i], spot * 0.7))).glow(spot > 0.4 ? pal.glow2 : pal.glow, clamp(spot * 0.6 + edge * 0.35 + streak * 0.15) * ctx.lit) } })
      m.flex(0)
      for (let i = 0; i < look.pearls; i++) { if (!rng.chance(0.6)) continue; const r = Hm * rng.range(0.045, 0.08), c = mad(Q(Math.PI * rng.range(0.35, 0.65), rng.range(0.45, 0.8)), Nv, -r * 0.6); surface(m, ctx.k(20, 10), ctx.k(12, 6), (u, v) => { const a = u * TAU, b = v * Math.PI; return add(c, [Math.cos(a) * Math.sin(b) * r, -Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r]) }, { loop: true, paint: (u, v) => m.skin(0.05, 1, 1).ink(pal.discAt(0.85 + 0.15 * v)).glow(pal.glow2, 0.12 * ctx.lit) }) }
    }
    // The siphon rises from between the halves and opens in a ruffled lit mouth.
    const h = Hm * mix(0.32, 0.52, look.siphon), top = mad(O, Y, h), r = Hm * 0.095
    tube(m, curve([mad(O, Y, Hm * 0.2), add(mad(O, Y, h * 0.6), mul(Z, Hm * 0.04)), top], 10), { keepRoot: true, sides: ctx.sides(12), cap: 'none', radius: t => r * (1.35 - 0.45 * t + 0.08 * Math.sin(t * 26) + 0.35 * smooth(0.75, 1, t)), paint: t => m.flex(Hm * 0.05, t, 0.3).skin(0.6, 0.8).ink(pal.backAt(0.3 + t * 0.6)).glow(pal.glow, smooth(0.6, 1, t) * 0.4 * ctx.lit) })
    crown({ ...ctx, rng: rng.fork('mouth') }, m, frame(top, Y), r * 1.9, look.mouth); m.at()
  })
}
