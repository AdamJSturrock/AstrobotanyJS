// Builders for the families of team between that live in the air: flocktrees and lureworts.
import { stock } from '../grow.js'
import { add, clamp, cross, curve, dot, frame, lerp, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { onStems } from './covers.js'
import { hold } from './between.js'

const UP = [0, 1, 0]
const SEED = [[0, 0], [0.55, 0.35], [0.9, 1], [1, 1.8], [0.8, 2.8], [0.45, 3.6], [0, 4]]
const CHORD = { leaf: u => 0.75 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.95)) ** 0.7, moth: u => 0.95 * (1 - u ** 4) ** 0.6 * (1 - 0.38 * Math.exp(-(((u - 0.55) / 0.12) ** 2))) + 0.04, dart: u => 0.36 * (1 - u * u) ** 0.5 + 0.05, fan: u => (0.45 + 0.6 * Math.sin(Math.PI * u * 0.5) ** 0.8) * Math.sqrt(Math.max(0, 1 - u ** 8)) + 0.03 }

/** Flocktrees: bare branches whose leaves are perched things. Their paired wings beat out of step, and some have already lifted off. */
export function flocktree(ctx, m) {
  const { rng, g } = ctx, sk = stock.skeleton(ctx); stock.stem(ctx, m, sk); stock.roots(ctx, m, sk)
  const W = ctx.once('wing', r => ({ kind: r.pick(['leaf', 'moth', 'dart', 'fan']), span: r.range(2.2, 3.4), sweep: r.range(0, 0.45), veins: r.int(5, 9), open: r.range(0.25, 1.05), tuft: r.chance(0.5) }))
  const spots = sk.tips.map(t => ({ p: t.p, f: t.flex, ph: t.phase }))
  onStems(ctx.fork('perch'), sk, ctx.count(g.flock), s => { if (s.n[1] > 0.25) spots.push({ p: mad(s.p, s.n, s.r * 0.15), f: s.flex, ph: s.phase }) }, { from: 0.4, minDepth: 1 })
  spots.forEach((s, i) => flit(ctx.fork('f' + i), m, s, W, rng.chance(g.lift), i))
  m.at()
}
/** One perched thing: a seed of a body gripping the twig, two veined wings in a V. Free ones hover nearby with their wings spread. */
function flit(ctx, m, s, W, free, i) {
  const { rng, pal } = ctx, H = ctx.height, sz = H * 0.022 * ctx.g.tipSize * rng.range(0.75, 1.25), ph = rng.next(), a = rng.range(0, TAU), hd = [Math.cos(a), 0, Math.sin(a)], side = cross(hd, UP)
  const c = free ? add(s.p, [rng.range(-1, 1) * H * 0.1, H * rng.range(0.04, 0.16), rng.range(-1, 1) * H * 0.1]) : add(s.p, [0, sz * 0.55, 0]), bl = sz * 2.1, br = sz * 0.5, fl = free ? H * 0.08 : 0, base = free ? 0.5 : 0
  m.at().bind(s.f, s.ph)
  hold(m, c, UP, () => turned(m, mad(c, hd, -bl * 0.5), hd, br, SEED, { sides: ctx.sides(8), section: (t, v) => 1 - 0.12 * Math.max(0, -Math.sin(t)), paint: v => m.flex(fl, base, ph).skin(0.6, 0.8).ink(pal.backAt(clamp(0.25 + v * 0.6))).glow(pal.glow2, Math.sin(Math.PI * v) ** 2 * 0.5 * ctx.lit) }))
  if (W.tuft) for (let k = 0; k < 5; k++) { const d = norm(add(hd, add(mul(UP, 0.4 + k * 0.1), mul(side, (k - 2) * 0.25)))); turned(m, mad(c, hd, bl * 0.42), d, sz * 0.04, [[1, 0], [0.6, 10], [0, 18]], { sides: 3, paint: v => m.flex(fl, base, ph).skin(0.6, 0.4).ink(pal.threadAt(v)).glow(pal.glow2, v ** 2 * 0.6 * ctx.lit) }) }
  if (!free) for (let k = 0; k < 3; k++) { const o = add(mad(c, hd, (k - 1) * bl * 0.22), [0, -br * 0.6, 0]); m.flex(0); tube(m, [o, add(lerp(o, s.p, 0.5), mul(side, (k % 2 ? 1 : -1) * sz * 0.15)), add(s.p, mul(hd, (k - 1) * sz * 0.2))], { sides: 3, cap: 'point', radius: t => sz * 0.06 * (1 - t * 0.6), paint: () => m.skin(0.3, 0.5).ink(pal.stemAt(0.6)).glow() }) }
  for (const sg of [-1, 1]) {
    const th = free ? rng.range(1.05, 1.45) : W.open * rng.range(0.55, 1.45), wd = norm(add(mul(UP, Math.cos(th)), mul(side, sg * Math.sin(th)))), nIn = mul(cross(hd, wd), -sg), span = sz * W.span * rng.range(0.9, 1.1), h0 = add(c, add([0, br * 0.45, 0], mul(side, sg * br * 0.25))), chord = CHORD[W.kind]
    m.root(h0, nIn, true); m.held = true
    surface(m, ctx.k(12, 5), ctx.k(9, 4), (u, v) => { const ch = chord(u) * span, x = (v - 0.5) * ch - W.sweep * u * u * span, cam = Math.sin(Math.PI * v) * ch * 0.07 + u * u * span * 0.05; return add(h0, add(mul(wd, u * span), add(mul(hd, x), mul(nIn, cam)))) }, {
      thin: true, paint: (u, v) => { const e = Math.abs(v - 0.5) * 2, vein = Math.abs(Math.sin((v - 0.5) * W.veins * Math.PI + u * 0.8)) ** 22 * (0.4 + 0.6 * u), cross2 = Math.abs(Math.sin(u * 5 * Math.PI)) ** 30 * 0.6, edge = Math.max(smooth(0.86, 1, u), smooth(0.82, 1, e)); m.flex(span * 1.1 + fl, base + (1 - base) * u, ph).skin(0.92, 0.5, 0.25).ink(pal.discAt(clamp(0.2 + u * 0.55 + e * 0.1)).map((x, k) => mix(mix(x, pal.throat[k], (1 - smooth(0, 0.35, u)) * 0.6) * (1 - vein * 0.5), pal.rim[k], edge * 0.7))).glow(pal.glow, clamp((vein + cross2) * 0.35 + edge * 0.45) * ctx.lit) },
    })
    m.held = false
  }
}
