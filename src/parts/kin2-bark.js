// Team kin2: what grows on, out of and off the bark of a kin tree. Every piece starts inside the bark it grows from.
import { add, clamp, cross, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { blend, hex } from '../core/color.js'
import { surface } from '../core/shapes.js'
import { around, boughs, pt } from './kin2.js'

/** Limbs worth dressing: trunk, leaders and main limbs thicker than `min` of the height, each with a weight by its bark area. */
export function bigLimbs(T, H, min = 0.01, deep = 1) {
  return boughs(T).filter(l => l.depth === 0 || l.leader || (l.depth <= deep && l.nodes[0].r > H * min)).map(l => ({ l, w: l.nodes[0].r * l.nodes[l.nodes.length - 1].len }))
}
/** Pick a limb point by bark area: { q, l }. */
export function barkPoint(rng, list, t0 = 0.06, t1 = 0.9) {
  let s = rng.next() * list.reduce((a, b) => a + b.w, 0), e = list[0]
  for (const x of list) if ((s -= x.w) <= 0) { e = x; break }
  const deep = e.l.depth > 0 && !e.l.leader, t = rng.range(t0, deep ? Math.min(t1, 0.75) : t1)
  return { q: pt(e.l, t), l: e.l, t }
}

/**
 * Plates of bark that lift off the limb like wings: flush and dull on an Earthly tree, lifted, clear and veined further gone.
 * Each hangs from its top edge on the bark, curved round the limb, and flutters from there.
 */
export function flakes(ctx, m, T, A, sp, { count = 80, lift = 1, size = 1, rng = ctx.rng } = {}) {
  const pal = ctx.pal, H = ctx.height, list = bigLimbs(T, H, 0.008), n = ctx.count(count), earth = blend(hex(sp.colours[2]), [0.16, 0.13, 0.09], 0.5), pale = hex(sp.colours[3]), go = smooth(0.1, 0.8, A)
  for (let i = 0; i < n; i++) {
    const { q } = barkPoint(rng, list, 0.04, 0.92), a = rng.range(0, TAU), out = around(q, a), tan = cross(q.dir, out), R = q.r, h = Math.min(R * rng.range(1.4, 2.8) * (1 + 0.6 * A), H * 0.08) * size, w = Math.min(R * rng.range(1.3, 2.3), R * 2.8) * size
    const ang = (0.04 + 1.25 * A * lift) * rng.range(0.45, 1), curl = rng.range(0.1, 0.5) * A, base = mad(q.p, out, R * 0.93), ph = rng.next(), seed = rng.range(0, 9), fresh = rng.next()
    // Bark, not leaf: every vertex is rooted on the limb's axis level with it, so it breathes with the wood instead of sliding on it.
    m.bind(q.flex, q.phase); m.at()
    surface(m, ctx.k(6, 4), ctx.k(5, 3), (u, v) => {
      const X = (u - 0.5) * 2, round = Math.sin(Math.PI * (0.08 + 0.86 * v)) ** 0.55, wing = (0.3 + 0.7 * v ** 0.6) * Math.sin(Math.PI * (0.04 + 0.92 * v)) ** 0.25, edge = mix(round, wing, go) * (1 + 0.18 * Math.sin(v * 7 + seed) * Math.abs(X)), x = X * w * 0.5 * edge, phi = x / R
      const y = v * h, px = Math.sin(phi) * R, pz = (Math.cos(phi) - 1) * R, ly = y * Math.cos(ang), lz = pz + y * Math.sin(ang) + curl * v * v * h - R * 0.3 * (1 - v) ** 4 // the hinge sinks into the bark, deep enough for ribbed grooves
      return add(add(mad(base, tan, px), mul(q.dir, -ly)), mul(out, lz))
    }, { thin: true, paint: (u, v) => {
      const X = Math.abs(u - 0.5) * 2, vein = Math.abs(Math.sin(X * 6 + v * 2 + seed)) ** 14 * smooth(0.1, 0.4, v), rim = smooth(0.75, 0.98, Math.max(v, X))
      const c = blend(blend(earth, pale, fresh * 0.45 + v * 0.15), blend(pal.discAt(clamp(0.3 + X * 0.3)), pal.rim, 0.25 + 0.55 * v), go)
      m.root(mad(q.p, q.dir, -v * h * Math.cos(ang)), q.dir, false).flex(h * (0.04 + 0.3 * A), v, ph).skin(mix(0.15, 0.9, go), mix(0.25, 0.7, go)).ink(c, 0.6 + 0.4 * v).glow(pal.glow, (vein * 0.8 + rim * 0.45) * go * ctx.lit)
    } })
  }
  m.at()
}
