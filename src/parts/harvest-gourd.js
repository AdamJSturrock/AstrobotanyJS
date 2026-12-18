// Gourdfields: runners that creep over the ground from one crown, great leaves held up on stalks, trumpet flowers, and
// swollen fruit lying in the leaf shade. Some fruit has split, and the flesh inside is lit.
import { add, clamp, cross, curve, frame, GOLDEN, lerp, mad, mix, mul, norm, smooth, sub, table, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { hang, onTip } from './harvest.js'

/** A great crinkled leaf with shallow lobes and pale mottling along the veins. Grows along +y of f, face +z. */
function broadLeaf(ctx, m, f, size, o, tone = 0) {
  const pal = ctx.pal, k = o.lobes, Th = Math.PI * 0.88, lobe = th => Math.abs(Math.cos(th / Th * Math.PI * k / 2)), R = th => (0.45 + 0.55 * Math.cos(th * 0.5)) * (1 - o.depth + o.depth * lobe(th) ** 0.5) * (1 + 0.04 * Math.sin(th * 34))
  m.at(f, size)
  surface(m, ctx.k(30, 10), ctx.k(8, 4), (u, v) => { const th = (u - 0.5) * 2 * Th, r = v * R(th) * 0.62, x = Math.sin(th) * r, y = Math.cos(th) * r + 0.05; return [x, y, o.cup * r * r * 1.2 + o.crinkle * Math.sin(th * k * 3.1) * Math.sin(v * 11) * v * 0.06 - 0.1 * y * y + 0.06 * Math.sin(v * Math.PI) * v] },
    { thin: true, paint: (u, v, p) => { const th = (u - 0.5) * 2 * Th, vein = lobe(th) ** 50, mott = smooth(0.25, 0.6, fbm(p[0] * 7 + tone * 30, p[1] * 7, 0, 2) + vein * 0.6) * o.mottle; m.skin(0.55, 0.35).ink(lerp(lerp(pal.leafAt(clamp(0.32 + v * 0.18 + tone)), pal.rim, mott * 0.45), pal.rim, vein * 0.4 * (1 - v * 0.4)), 0.6 + 0.4 * v).glow(pal.glow, vein * 0.25 * ctx.lit) } })
  m.at()
}

/** A trumpet flower with five pointed lobes that curl back, lit in the throat. Grows along d. */
function trumpet(ctx, m, p, d, L, ph) {
  const pal = ctx.pal, f = frame(p, d); m.at(f, L)
  surface(m, ctx.k(30, 10), ctx.k(10, 5), (u, v) => { const a = u * TAU, lob = Math.abs(Math.cos(a * 2.5)) ** 0.7, r = 0.06 + 0.42 * v ** 2.2 * (1 + 0.3 * lob * v ** 3), y = v * (1 - 0.25 * v ** 4 * lob); return [Math.cos(a) * r, y - 0.18 * v ** 6 * lob, Math.sin(a) * r] },
    { thin: true, paint: (u, v) => { const lob = Math.abs(Math.cos(u * TAU * 2.5)), vein = Math.abs(Math.cos(u * TAU * 5)) ** 20; m.flex(0.12, v, ph).skin(0.85, 0.5).ink(lerp(pal.discAt(clamp(0.15 + v * 0.75)), pal.rim, vein * 0.3), 0.5 + 0.5 * v).glow(pal.glow, ((1 - v) ** 2 * 0.8 + vein * 0.2) * ctx.lit) } })
  m.flex(0.06, 0.5, ph); turned(m, [0, 0.05, 0], [0, 1, 0], 0.06, PROFILES.club, { sides: ctx.sides(6), paint: v => m.skin(0.6, 0.7).ink(pal.nubAt(0.4 + v * 0.6)).glow(pal.glow2, v * 0.9 * ctx.lit) })
  m.at()
}

/** Fruit bodies in a unit frame: +y is the long axis (or up, for round ones). s: { seed, crack, tone }. */
const SKINS = {
  pumpkin: (o, s) => ({ pos: (a, b, d) => { const rib = Math.abs(Math.cos(a * o.ribs / 2)), k = (1 - o.groove * (1 - rib ** 0.5) * Math.sin(b) ** 0.6) * (1 - 0.3 * Math.exp(-((Math.PI - b) ** 2) * 4) - 0.22 * Math.exp(-b * b * 4)); return [d[0] * k, d[1] * k * o.squash, d[2] * k] }, tone: (a, b, p) => { const rib = Math.abs(Math.cos(a * o.ribs / 2)); return [0.35 + rib * 0.45, rib ** 4, 0, (1 - rib) ** 2 * 0.45] } }),
  melon: (o, s) => ({ pos: (a, b, d) => { const [f1, f2] = cells(d[0] * 5 + s.seed * 7, d[1] * 5, d[2] * 5), net = smooth(0.1, 0.02, f2 - f1); return mul([d[0], d[1] * 0.92, d[2]], 1 + 0.018 * net + 0.03 * Math.abs(Math.cos(a * 5)) ** 3) }, tone: (a, b, p) => { const [f1, f2] = cells(p[0] * 5 + s.seed * 7, p[1] / 0.92 * 5, p[2] * 5), net = smooth(0.1, 0.02, f2 - f1); return [0.4 + 0.3 * fbm(p[0] * 3, p[1] * 3, p[2] * 3, 2), net, net] } }),
  stripe: (o, s) => ({ pos: (a, b, d) => [d[0], d[1] * o.long, d[2]], tone: (a, b, p) => { const st = smooth(-0.2, 0.3, Math.sin(a * o.ribs + fbm(p[0] * 2 + s.seed, p[1] * 2, p[2] * 2, 3) * 4)); return [0.2 + st * 0.6, st * 0.3, 0, (1 - st) * 0.55] } }),
  gourd: (o, s) => ({ pos: (a, b, d) => { const v = b / Math.PI, r = table([[0, 0], [0.06, 0.62], [0.25, 1], [0.45, 0.9], [0.62, 0.5], [0.8, 0.42], [0.95, 0.28], [1, 0]], v) * (1 + 0.06 * Math.max(0, noise(d[0] * 6 + s.seed * 5, d[1] * 6, d[2] * 6)) * o.warts); return [Math.cos(a) * r, (v - 0.4) * 2.6, Math.sin(a) * r] }, tone: (a, b, p) => { const st = smooth(0.2, 0.7, Math.sin(a * o.ribs / 2) ** 2); return [0.3 + b / Math.PI * 0.35 + st * 0.2, st * 0.2, 0, (1 - st) * 0.5 + (1 - b / Math.PI) * 0.2] } }),
}
function fruitBody(ctx, m, o, s) {
  const pal = ctx.pal, sk = SKINS[o.fruit](o, s), cu = s.crack ? s.seed * 9 % TAU : 0, cv = [0.32, 0.78]
  const crack = (a, b) => { if (!s.crack) return 0; const v = b / Math.PI, da = Math.abs(((a - cu + Math.PI) % TAU + TAU) % TAU - Math.PI), w = 0.32 * Math.sin(Math.PI * clamp((v - cv[0]) / (cv[1] - cv[0]))) * (1 + 0.35 * Math.sin(v * 37 + s.seed)); return smooth(w, w * 0.4, da) }
  surface(m, ctx.k(64, 18), ctx.k(30, 10), (u, v) => { const a = u * TAU, b = v * Math.PI, d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)], p = sk.pos(a, b, d), c = crack(a, b); return mul(p, 1 - c * 0.2) },
    { loop: true, paint: (u, v, p) => { const a = u * TAU, b = v * Math.PI, [t, hi, lit = 0, dk = 0] = sk.tone(a, b, p), c = crack(a, b), col = lerp(lerp(lerp(pal.backAt(clamp(t + s.tone)), pal.stemAt(0.55), dk), pal.rim, hi * 0.5), pal.throat, c); m.skin(0.4 + c * 0.4, 0.7 - c * 0.2, 0.05).ink(col, (0.5 + 0.5 * smooth(-1, 0.3, p[1])) * (1 - c * 0.25)).glow(c ? pal.glow : pal.glow2, (c * 0.95 + lit * 0.35) * ctx.lit) } })
  if (s.crack) for (let i = 0; i < 9; i++) { const v = mix(cv[0] + 0.08, cv[1] - 0.08, i / 8), b = v * Math.PI, a = cu + (i % 2 ? 0.06 : -0.06), d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)], p = mul(sk.pos(a, b, d), 0.82); turned(m, p, norm(d), 0.05, PROFILES.drop, { sides: ctx.sides(5), paint: () => m.skin(0.6, 0.8).ink(pal.tip).glow(pal.glow2, 0.95 * ctx.lit) }) }
}

const plan = ctx => ctx.once('gourd', r => ({ layout: r.weighted({ sprawl: 2, trail: 1.5, mound: 1.5 }), heading: r.range(0, TAU), fruit: r.weighted({ pumpkin: 3, melon: 2, stripe: 2, gourd: 2 }), ribs: r.int(8, 14), groove: r.range(0.08, 0.2), squash: r.range(0.58, 0.82), long: r.range(1.2, 1.7), warts: r.chance(0.5) ? r.range(0.5, 1.5) : 0,
  lobes: r.pick([3, 5, 5, 7]), depth: r.range(0.1, 0.4), cup: r.range(0.05, 0.3), crinkle: r.range(0.3, 1), mottle: r.chance(0.6) ? r.range(0.4, 1) : 0, flowers: r.range(0.15, 0.45), giant: r.chance(0.5) }))

export function gourdfield(ctx, m) {
  const { rng, g, pal, height: H } = ctx, o = plan(ctx), runners = [], nodes = [], rr = H * g.girth, seed = rng.range(0, 99), reach = H * { sprawl: mix(0.9, 1.6, g.spread), trail: mix(1.3, 2, g.spread), mound: mix(0.6, 1, g.spread) }[o.layout], tall = o.layout === 'mound' ? 1.3 : 1
  // Runners walk over the ground from the crown, wandering and forking once.
  const go = (p, a, len, r, level, along, ph) => {
    const N = ctx.k(Math.round(len / H * 10), 6), step = len / N, pts = [p]
    for (let i = 1; i <= N; i++) { a += noise(p[0] / H * 2 + seed, p[2] / H * 2, level * 3) * g.wander * 0.9 + rng.range(-0.12, 0.12); p = [p[0] + Math.cos(a) * step, r * 0.85 + Math.max(0, noise(p[0] / H * 4, seed, p[2] / H * 4)) * r * 1.5, p[2] + Math.sin(a) * step]; pts.push(p) }
    const end = along + len / reach * 0.8; runners.push({ pts, r0: r, r1: r * 0.5, a0: along, a1: end, ph })
    pts.forEach((q, i) => { if (i > 0 && i % 2 === 0) nodes.push({ p: q, dir: norm(sub(q, pts[i - 1])), along: mix(along, end, i / N), ph: ph + i * 0.02, level, i, n: N }) })
    if (level < 1) for (let k = 0, n = rng.int(1, 2); k < n; k++) { const i = Math.round(rng.range(0.35, 0.8) * N); go(pts[i], a + rng.sign() * rng.range(0.6, 1.2), len * rng.range(0.45, 0.7), r * 0.7, level + 1, mix(along, end, i / N), ph + 0.1 * (k + 1)) }
  }
  for (let i = 0, n = Math.round(g.arms) + (o.layout === 'mound' ? 2 : 0); i < n; i++) go([0, rr, 0], o.layout === 'trail' ? o.heading + (i / Math.max(1, n - 1) - 0.5) * 1.1 : i / n * TAU + rng.range(-0.3, 0.3), reach * rng.range(0.7, 1.05), rr, 0, 0, i / n)
  // Runner bodies: five-angled, hairy-dull, the plant's light running out along them.
  for (const R of runners) { const fs = frames(R.pts), n = fs.length - 1; m.at(); tube(m, curve(R.pts, ctx.k(n * 3, 8)), { keepRoot: true, sides: ctx.sides(10), cap: 'round', radius: t => mix(R.r0, R.r1, t) * (1 + 0.3 * Math.exp(-t * 25)), section: a => 1 - 0.12 * Math.abs(Math.cos(a * 2.5)) ** 2,
    paint: (t, a, p) => { const s = mix(R.a0, R.a1, t), ridge = Math.abs(Math.cos(a * 2.5)); m.root(fs[Math.round(t * n)].o, [0, 1, 0], false).bind(0, R.ph).flex(0, s, R.ph).skin(0.35, 0.3).ink(ctx.mark(pal.stemAt(clamp(0.25 + s * 0.6)).map(x => x * (0.75 + 0.25 * ridge)), p, s), ctx.ground(p) * 0.9 + 0.1).glow(pal.glow, (1 - ridge) ** 3 * 0.5 * ctx.lit) } }) }
  // The crown: a knot of short thick stalks where the runners leave.
  for (let i = 0; i < 5; i++) { const a = i * GOLDEN, d = norm([Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6]); m.at().bind(0, 0).flex(0); turned(m, [Math.cos(a) * rr, 0, Math.sin(a) * rr], d, rr * 1.1, [[1, 0], [0.9, 0.8], [0.6, 1.6], [0, 2]], { sides: ctx.sides(8), paint: v => m.skin(0.3, 0.3).ink(pal.stemAt(0.15 + v * 0.3)).glow() }) }
  // Fruit lies along the runners, one maybe a giant; leaves stand at most nodes, flowers at some, tendrils coil.
  const order = nodes.map((nd, i) => ({ nd, i, k: rng.next() + (nd.i > 2 ? 0 : 2) })).sort((a, b) => a.k - b.k), fruitAt = new Set(order.slice(0, Math.round(g.fruit)).map(e => e.i)), Rf = H * 0.27 * g.tipSize
  let first = o.giant
  nodes.forEach((nd, i) => {
    const side = norm(cross(nd.dir, [0, rng.sign(), 0])), ph = nd.ph
    if (fruitAt.has(i)) {
      const R = Rf * (first ? rng.range(1.5, 1.9) : rng.range(0.45, 1)), crack = rng.chance(g.cracked) || first, long = o.fruit === 'stripe' || o.fruit === 'gourd', ax = long ? norm(add(mul(side, 0.4), mul(nd.dir, rng.sign()))) : norm([rng.range(-0.15, 0.15), 1, rng.range(-0.15, 0.15)]), lift = { pumpkin: R * o.squash * 0.86, melon: R * 0.92, stripe: R, gourd: R * 0.95 }[o.fruit], c = add(mad(nd.p, side, R * 1.05 + rr), [0, lift - nd.p[1] - R * 0.04, 0]); first = false
      const f = frame(c, long ? [ax[0], ax[1] * 0.2 + 0.08, ax[2]] : ax, long ? [0, 1, 0] : undefined), stalkTop = long ? mad(c, f.y, R * (o.fruit === 'gourd' ? 1.65 : o.long * 0.95)) : add(c, [0, lift * 0.95, 0])
      m.at().bind(0, ph).flex(0); tube(m, curve([nd.p, add(lerp(nd.p, stalkTop, 0.5), [0, R * 0.35, 0]), stalkTop], ctx.k(8, 4)), { sides: ctx.sides(7), radius: t => rr * mix(0.6, 0.9, t) * (1 + 0.3 * smooth(0.85, 1, t)), section: a => 1 - 0.15 * Math.abs(Math.cos(a * 2.5)), paint: t => m.skin(0.2, 0.3).ink(pal.stemAt(0.45 + t * 0.2)).glow() })
      m.at(f, R).bind(0, ph).flex(0); fruitBody(ctx, m, o, { seed: i * 0.61 + 0.2, crack, tone: rng.range(-0.08, 0.1) }); m.at()
      return
    }
    // A leaf on its curved stalk at most nodes; the leaf faces the sky.
    if (rng.chance(0.3)) return
    const Lp = H * rng.range(0.4, 0.85) * (nd.level ? 0.8 : 1) * tall, top = add(nd.p, [side[0] * Lp * 0.4, Lp, side[2] * Lp * 0.4]), mid = add(add(nd.p, [0, Lp * 0.6, 0]), mul(side, Lp * 0.05)), A = Lp * 0.14, pts = curve([nd.p, mid, top], ctx.k(10, 5))
    m.at(); tube(m, pts, { sides: ctx.sides(6), cap: 'none', radius: t => rr * mix(0.6, 0.3, t), section: a => 1 - 0.12 * Math.abs(Math.cos(a * 2.5)), paint: (t, a, p) => m.bind(0, ph).flex(A, t, ph).skin(0.5, 0.35).ink(pal.leafAt(clamp(0.2 + t * 0.35)), 0.6 + 0.4 * t).glow(pal.glow, t ** 4 * 0.2 * ctx.lit) })
    const y = norm([side[0] + rng.range(-0.3, 0.3), 0.35, side[2] + rng.range(-0.3, 0.3)]), x = norm(cross(y, [0, 1, 0])), size = H * rng.range(0.4, 0.56) * g.leafSize
    m.bind(0, ph); hang(m, top, y, onTip(top, size * 0.6, A, ph, 0.4), () => broadLeaf(ctx, m, frame(top, y, x), size, o, rng.range(-0.08, 0.08)))
    if (rng.chance(o.flowers)) { const fp = mad(nd.p, side, -rr * 2), fd = norm([-side[0] * 0.4, 1, -side[2] * 0.4]), Lf = H * rng.range(0.14, 0.2), fs = Lf * 0.8, ftop = mad(fp, fd, fs); m.at(); tube(m, [fp, lerp(fp, ftop, 0.5), ftop], { sides: 4, cap: 'none', radius: () => rr * 0.25, paint: t => m.bind(0, ph).flex(fs * 0.2, t, ph + 0.3).skin(0.4, 0.4).ink(pal.stemAt(0.6 + t * 0.3)).glow() }); m.bind(0, ph); hang(m, ftop, fd, onTip(ftop, Lf, fs * 0.2, ph + 0.3, 0.3), () => trumpet(ctx, m, ftop, fd, Lf, ph)) }
    if (nd.i % 4 === 2) { const N = ctx.k(24, 10), l = H * rng.range(0.12, 0.22), base = nd.p, d0 = norm(add(mul(side, -1), [0, 0.6, 0])), raw = []; let q = base, e = d0; for (let j = 0; j <= N; j++) { raw.push(q); q = mad(q, e, l / N); e = norm(add(e, [0, -0.06, 0])) } const fs = frames(raw), turns = rng.range(3, 6), pts = fs.map((f, j) => { const t = j / N, a = t * turns * TAU, r = l * 0.08 * smooth(0.3, 0.6, t); return add(f.o, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r))) }); m.at(); tube(m, pts, { sides: 3, cap: 'point', radius: t => rr * 0.12 * (1 - t * 0.6), paint: t => m.bind(0, ph).flex(l * 0.3, t, ph + 0.5).skin(0.5, 0.5).ink(pal.leafAt(0.4 + t * 0.4)).glow(pal.glow2, smooth(0.8, 1, t) * 0.6 * ctx.lit) }) }
  })
}
