// 16 new alien fruit, stone-fruit, melon, nut, and vegetable builders completing Earth harvest equivalents.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { FRUIT_BODIES } from './fruits-pass.js'
import { ROOTS } from './roots.js'
import { ROLE } from '../motion.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

function orchardCanopy(ctx, m, { arms = 5, spread = 0.72, leafW = 0.08, leafL = 0.22, leavesPerTip = 5, glassLeaves = false } = {}) {
  const { rng, g, pal, lit, height: H } = ctx
  const G = new Grower(rng, g), r0 = clamp(H * (g.girth ?? 0.042), H * 0.02, H * 0.08)
  const trunk = G.limb([0, 0, 0], norm([rng.range(-0.1, 0.1), 1, rng.range(-0.1, 0.1)]), H * 0.42, { r0, r1: r0 * 0.68, steps: 10, wander: 0.22, flare: 0.65, tip: false })
  const top = G.at(trunk, 1), a0 = rng.range(0, TAU), boughTips = []
  for (let i = 0; i < arms; i++) {
    const a = a0 + i / arms * TAU + rng.range(-0.22, 0.22)
    const dir = norm([Math.cos(a) * spread, rng.range(0.55, 0.95), Math.sin(a) * spread])
    const b1 = G.limb(top.p, dir, H * rng.range(0.32, 0.48), { r0: top.r * 0.65, r1: top.r * 0.24, steps: 8, wander: 0.3, rise: 0.25, depth: 1, from: top })
    boughTips.push(G.at(b1, 0.68), G.at(b1, 1))
    for (let j = 0; j < 2; j++) {
      const at = G.at(b1, mix(0.45, 0.85, j)), sa = a + (j ? 0.75 : -0.75)
      const sdir = norm([Math.cos(sa) * spread, rng.range(0.35, 0.85), Math.sin(sa) * spread])
      const b2 = G.limb(at.p, sdir, H * rng.range(0.18, 0.3), { r0: at.r * 0.62, r1: at.r * 0.22, steps: 5, wander: 0.3, depth: 2, from: at })
      boughTips.push(G.at(b2, 1))
    }
  }
  const sk = G.done()
  m.recordLimbs(sk.limbs)
  m.at()
  for (const l of sk.limbs) {
    const pts = l.nodes.map(n => n.p)
    tube(m, pts, {
      sides: ctx.sides(l.depth === 0 ? 10 : 6), keepRoot: true, cap: 'round',
      radius: t => { const f = clamp(t) * (l.nodes.length - 1), i = Math.min(l.nodes.length - 2, Math.floor(f)); return mix(l.nodes[i].r, l.nodes[i + 1].r, f - i) },
      paint: (t, a, p) => { const q = l.nodes[Math.round(t * (l.nodes.length - 1))]; m.root(q.p, UP, false).bind(q.flex, q.phase).flex(0).skin(0.28, 0.42).ink(ctx.mark(pal.stemAt(0.18 + t * 0.45), p, t), ctx.ground(p)).glow() },
    })
  }
  ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  // Foliage rosettes at outer tips
  for (let i = 0; i < sk.tips.length; i++) {
    const tip = sk.tips[i]
    for (let k = 0; k < leavesPerTip; k++) {
      const a = k * GOLDEN + i * 1.7, out = norm(add(tip.dir, [Math.cos(a) * 0.9, 0.35, Math.sin(a) * 0.9]))
      const f = frame(tip.p, out), L = H * leafL * rng.range(0.75, 1.2), W = H * leafW
      m.at(f, 1).bind(tip.flex, tip.phase)
      surface(m, 3, 5, (u, v) => {
        const s = (u - 0.5) * 2, w = W * Math.sin(Math.PI * clamp(v)) ** 0.7
        return [s * w, v * L, -v * v * L * 0.16 + Math.abs(s) * w * 0.12]
      }, {
        thin: true, glass: glassLeaves,
        paint: (u, v) => m.flex(L * 0.25, v, tip.phase + k * 0.1).skin(0.65, 0.68).ink(pal.leafAt(0.2 + v * 0.6), 0.58 + 0.42 * v).glow(pal.glow, smooth(0.7, 1, v) * 0.22 * lit),
      })
    }
  }
  m.at()
  return { sk, boughTips, trunk }
}

function hangCustomFruit(ctx, m, anchor, R, kindOrDraw, stalkL = R * 0.85, ph = 0) {
  const { pal } = ctx, c = add(anchor.p, [0, -(stalkL + R), 0]), bPh = anchor.phase ?? 0
  if (c[1] < R * 0.35) return
  m.at().bind(anchor.flex ?? 0.5, bPh)
  tube(m, [anchor.p, lerp(anchor.p, c, 0.5), add(c, [0, R * 0.65, 0])], {
    sides: 4, cap: 'round', radius: () => Math.max(0.005, R * 0.09),
    paint: () => m.flex(0).skin(0.28, 0.42).ink(pal.stemAt(0.45)).glow(),
  })
  // Small leafy calyx collar capping the fruit attachment point
  turned(m, add(c, [0, R * 0.62, 0]), DOWN, R * 0.36, [[0, 0], [0.95, 0.14], [1, 0.35], [0.35, 0.25], [0, 0.12]], {
    sides: 5, paint: v => m.flex(0).skin(0.35, 0.45).ink(pal.leafAt(0.22 + v * 0.2), 0.7).glow(),
  })
  const fruitFrom = m.n
  m.at(frame(c, UP), R).bind(anchor.flex ?? 0.5, bPh).flex(0)
  if (typeof kindOrDraw === 'string') FRUIT_BODIES[kindOrDraw](ctx, m, clamp(ctx.g.ripeness ?? 0.78, 0.2, 1), ph * 17)
  else kindOrDraw(ctx, m, ph)
  if (m.n > fruitFrom) m.markRole(fruitFrom, ROLE.FRUIT)
  m.at()
}

function broadleafRosette(ctx, m, center, n, L, W, { tilt0 = 0.55, tilt1 = 1.25, curl = 0.25, glow = 0.3, flex = 0.15, ph = null } = {}) {
  const { rng, pal, lit } = ctx, a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const q = i / Math.max(1, n - 1), a = a0 + i * GOLDEN, tilt = mix(tilt0, tilt1, q)
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const f = frame(center, dir), ll = L * rng.range(0.8, 1.15), ww = W * rng.range(0.82, 1.15), lp = ph ?? i * 0.08
    m.at(f, 1).bind(flex, lp)
    surface(m, 4, ctx.k(8, 4), (u, v) => {
      const s = (u - 0.5) * 2, env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.62
      return [s * ww * 0.5 * env, v * ll, -v * v * ll * curl + Math.abs(s) * ww * 0.12]
    }, {
      thin: true,
      paint: (u, v) => {
        const vein = Math.abs(u - 0.5) < 0.12 ? 1 : 0
        m.flex(ll * 0.14, v, lp).skin(0.62, 0.68).ink(pal.leafAt(0.18 + v * 0.58), 0.56 + 0.44 * v).glow(pal.glow, (vein * 0.35 + smooth(0.75, 1, v) * glow) * lit)
      },
    })
  }
  m.at()
}

// 1. AVOCADO (fruitavocado)
export function buildAvocado(ctx, m) {
  ctx.fruited = true
  const { boughTips } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 5), 3, 8), spread: ctx.g.spread ?? 0.72, leafW: 0.09, leafL: 0.24 })
  const R = ctx.height * 0.052 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.6)
  for (let i = 0; i < boughTips.length; i++) hangCustomFruit(ctx, m, boughTips[i], R, 'avocado', R * 1.1, i * 0.13)
}

// 2. PEACH (fruitpeach)
export function buildPeach(ctx, m) {
  ctx.fruited = true
  const { boughTips } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 5), 3, 8), spread: ctx.g.spread ?? 0.78, leafW: 0.05, leafL: 0.22 })
  const R = ctx.height * 0.048 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.6)
  for (let i = 0; i < boughTips.length; i++) hangCustomFruit(ctx, m, boughTips[i], R, 'drupe', R * 0.6, i * 0.11)
}

// 3. WATERMELON (fruitwatermelon)
export function buildWatermelon(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.4, 2.0), vines = clamp(Math.round(g.arms ?? 5), 3, 8)
  const ripe = clamp(g.ripeness ?? 0.78, 0.2, 1), melonR = H * 0.34 * clamp(g.fruitSize ?? 1, 0.6, 1.5)
  const reach = H * 1.55 * sLen
  for (let v = 0; v < vines; v++) {
    const a = v / vines * TAU + rng.range(-0.2, 0.2), pts = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, rr = reach * t, aa = a + Math.sin(t * 5 + v) * 0.22
      pts.push([Math.cos(aa) * rr, Math.max(0.015, H * 0.05 * Math.sin(Math.PI * t) + 0.015), Math.sin(aa) * rr])
    }
    m.at()
    tube(m, pts, {
      sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.026 * (1.2 - t * 0.65),
      paint: t => { const q = pts[Math.round(t * 10)]; m.root(q, UP, false).bind(0.05, v * 0.17).flex(0).skin(0.45, 0.55).ink(pal.stemAt(0.3 + t * 0.4)).glow(pal.glow, 0.12 * lit) },
    })
    for (let k = 2; k <= 8; k += 3) broadleafRosette(ctx, m, pts[k], 3, H * 0.26, H * 0.18, { tilt0: 0.7, tilt1: 1.1 })
    if (v < 3) {
      const p = pts[6 + (v % 3)], r = melonR * mix(1.0, 0.72, v / 3)
      const fruitFrom = m.n
      m.at(frame([p[0], r * 0.88, p[2]], UP), r).bind(0.04, v * 0.25)
      // High angular sampling (>= 3x stripe frequency) prevents stripe aliasing + adds stem depression and blossom scar
      surface(m, ctx.k(32, 20), ctx.k(14, 8), (u, vv) => {
        const ang = u * TAU, b = vv * Math.PI, sb = Math.sin(b)
        const rib = 1 + 0.042 * Math.cos(ang * 8) * sb
        const dimple = 1 - 0.12 * (Math.exp(-((vv * 7) ** 2)) + Math.exp(-(((1 - vv) * 7) ** 2)))
        return [Math.cos(ang) * sb * rib * 1.22, -Math.cos(b) * 0.92 * dimple, Math.sin(ang) * sb * rib * 0.96]
      }, {
        loop: true,
        paint: (u, vv, wp) => {
          const ang = u * TAU, stripe = smooth(0.25, 0.75, Math.sin(ang * 8 + Math.sin(vv * 14) * 0.55))
          const crack = Math.exp(-(((ang - 1.5) * 4) ** 2)) * smooth(0.45, 1, ripe) * Math.sin(vv * Math.PI)
          const base = ctx.mark(mixc(pal.leafAt(0.16), pal.leafAt(0.66), stripe), wp, vv)
          m.skin(0.32 + crack * 0.55, crack > 0.25 ? 0.55 : 0.88).ink(mixc(base, pal.tip, crack * 0.9), 0.58 + 0.42 * vv).glow(pal.glow2, (crack * 0.88 + stripe * 0.06 * ripe) * lit)
        },
      })
      if (m.n > fruitFrom) m.markRole(fruitFrom, ROLE.FRUIT)
    }
  }
  m.at()
}

// 4. PAPAYA (fruitpapaya)
export function buildPapaya(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.4, 2.0)
  const trunkH = H * 0.76 * sLen, r0 = clamp(H * (g.girth ?? 0.045), H * 0.025, H * 0.08)
  const pts = [], N = 12
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push([Math.sin(t * 1.8) * H * 0.03, trunkH * t, Math.cos(t * 1.5) * H * 0.02]) }
  const top = pts[N]
  m.at()
  tube(m, pts, {
    sides: ctx.sides(10), keepRoot: true, cap: 'round',
    radius: t => r0 * mix(1.35, 0.68, t) * (1 + 0.06 * Math.sin(t * 42)),
    paint: (t, a, p) => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.25, 0).flex(0).skin(0.35, 0.55).ink(pal.stemAt(0.2 + t * 0.5), ctx.ground(p)).glow(pal.glow, 0.12 * t * lit) },
  })
  // Spiral collar of clustered glowing papaya melons tucked directly beneath the leaf crown
  const nF = ctx.count(10) + 6, fR = H * 0.072 * clamp(g.fruitSize ?? 1, 0.6, 1.5)
  for (let i = 0; i < nF; i++) {
    const t = mix(0.68, 0.93, i / nF), a = i * GOLDEN, p = pts[Math.round(t * N)]
    const dir = norm([Math.cos(a), -0.35, Math.sin(a)]), c = mad(p, dir, r0 * 1.0 + fR * 0.9)
    m.at(frame(c, norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4])), fR).bind(0.22, i * 0.07)
    FRUIT_BODIES.mango(ctx, m, clamp(g.ripeness ?? 0.8, 0.2, 1), i * 1.7)
  }
  // Crown of long-petioled palmate papaya leaves
  broadleafRosette(ctx, m, top, ctx.count(10) + 7, H * 0.42, H * 0.18, { tilt0: 0.45, tilt1: 1.15, curl: 0.35, glow: 0.45 })
  m.at()
}

// 5. JACKFRUIT (fruitjackfruit)
export function buildJackfruit(ctx, m) {
  ctx.fruited = true
  const { trunk } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 5), 3, 7), spread: 0.78, leafW: 0.11, leafL: 0.24 })
  const nF = ctx.count(6) + 4, R = ctx.height * 0.088 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.5)
  for (let i = 0; i < nF; i++) {
    const t = mix(0.28, 0.88, i / nF), q = trunk.nodes[Math.min(trunk.nodes.length - 1, Math.round(t * (trunk.nodes.length - 1)))]
    const a = i * GOLDEN, dir = norm([Math.cos(a), -0.25, Math.sin(a)]), p = mad(q.p, dir, q.r * 0.95)
    hangCustomFruit(ctx, m, { p, flex: q.flex }, R, 'durian', R * 0.35, i * 0.14)
  }
}

// 6. CASHEW (nutcashew) — glowing false-apple tipped with curved kidney nut!
export function buildCashew(ctx, m) {
  ctx.fruited = true
  const { pal, lit } = ctx, { boughTips } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 5), 3, 7), spread: 0.85, leafW: 0.09, leafL: 0.2 })
  const R = ctx.height * 0.052 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.5)
  for (let i = 0; i < boughTips.length; i++) {
    hangCustomFruit(ctx, m, boughTips[i], R, (c2, m2, ph) => {
      // Glowing pear-shaped cashew apple
      FRUIT_BODIES.pear(c2, m2, clamp(ctx.g.ripeness ?? 0.82, 0.2, 1), ph * 11)
      // Iconic curved alien kidney-shell nut hanging right beneath the cashew apple!
      const pts = [[0, -1.25, 0], [0.35, -1.55, 0], [0.48, -1.95, 0], [0.16, -2.2, 0]]
      tube(m2, pts, { sides: 6, cap: 'round', radius: t => 0.24 * (0.7 + 0.45 * Math.sin(t * Math.PI)), paint: t => m2.skin(0.25, 0.85).ink(pal.stemAt(0.22 + t * 0.35)).glow(pal.glow, t * 0.55 * lit) })
    }, R * 0.65, i * 0.13)
  }
}

// 7. WALNUT (nutwalnut) — fissured husk splitting to reveal glowing brain-convoluted nut
export function buildWalnut(ctx, m) {
  ctx.fruited = true
  const { boughTips } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 6), 4, 8), spread: 0.82, leafW: 0.07, leafL: 0.24 })
  const R = ctx.height * 0.046 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.5)
  for (let i = 0; i < boughTips.length; i++) hangCustomFruit(ctx, m, boughTips[i], R, 'nut', R * 0.45, i * 0.11)
}

// 8. PEANUT (nutpeanut) — bushy legume arching glowing pegs DOWN to ground-hugging ribbed pods!
export function buildPeanut(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 1.8)
  const arms = clamp(Math.round(g.arms ?? 6), 4, 10), R = H * 0.65
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU + rng.range(-0.2, 0.2), out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[0, 0, 0], add(mul(out, R * 0.42), [0, H * 0.45 * sLen, 0]), add(mul(out, R * 0.82), [0, H * 0.62 * sLen, 0])]
    m.at()
    tube(m, pts, { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.025 * (1.2 - t * 0.5), paint: t => { const q = pts[Math.min(2, Math.round(t * 2))]; m.root(q, UP, false).bind(t * 0.3, i * 0.1).flex(0).skin(0.5, 0.55).ink(pal.leafAt(0.2 + t * 0.4)).glow() } })
    broadleafRosette(ctx, m, pts[2], 4, H * 0.28, H * 0.12, { tilt0: 0.35, tilt1: 0.95 })
    // Geocarpic peg arching DOWN to ground-level peanut pod!
    const pegEnd = [out[0] * R * 0.72, H * 0.08, out[2] * R * 0.72]
    const pPts = [pts[1], add(lerp(pts[1], pegEnd, 0.5), [0, H * 0.06, 0]), pegEnd]
    m.at()
    tube(m, pPts, { sides: 4, keepRoot: true, cap: 'round', radius: () => H * 0.012, paint: t => m.root(pPts[1], UP, false).bind(0.1, i * 0.1).flex(0).skin(0.45, 0.65).ink(pal.stemAt(0.4)).glow(pal.glow, t * 0.55 * lit) })
    m.at(frame(pegEnd, norm([out[0], -0.25, out[2]])), H * 0.075).bind(0.05, i * 0.1)
    FRUIT_BODIES.pod(ctx, m, 0.85, i * 2.3)
  }
  m.at()
}

// 9. BRUSSELS SPROUTS (vegbrussels) — stout stalk studded in spirals of glowing mini-rosettes!
export function buildBrussels(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const stalkH = H * 0.82 * sLen, r0 = clamp(H * (g.girth ?? 0.055), H * 0.03, H * 0.09)
  const pts = [[0, 0, 0], [0, stalkH * 0.5, 0], [0, stalkH, 0]]
  m.at()
  tube(m, pts, { sides: ctx.sides(10), keepRoot: true, cap: 'round', radius: t => r0 * mix(1.2, 0.75, t), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.18, 0).flex(0).skin(0.42, 0.55).ink(pal.stemAt(0.25 + t * 0.4)).glow() })
  const nBuds = ctx.count(24) + 14, bR = r0 * 0.92
  for (let i = 0; i < nBuds; i++) {
    const t = mix(0.14, 0.88, i / nBuds), a = i * GOLDEN
    const p = [Math.cos(a) * r0 * 0.85, stalkH * t, Math.sin(a) * r0 * 0.85], d = norm([Math.cos(a), 0.35, Math.sin(a)])
    m.at().bind(t * 0.18, i * 0.05)
    turned(m, p, d, bR, PROFILES.ball, { sides: 6, paint: v => m.skin(0.55, 0.75).ink(pal.leafAt(0.25 + v * 0.65), 0.55 + 0.45 * v).glow(pal.glow, smooth(0.55, 1, v) * 0.65 * lit) })
  }
  broadleafRosette(ctx, m, [0, stalkH, 0], ctx.count(10) + 6, H * 0.42, H * 0.24, { tilt0: 0.45, tilt1: 1.15, glow: 0.42 })
  m.at()
}

// 10. RHUBARB (vegrhubarb) — glowing ruby ribbed stalks flaring into broad shield leaves
export function buildRhubarb(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(10) + 6
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.15, 0.15), L = H * sLen * rng.range(0.65, 1.05), ph = i * 0.09
    const out = [Math.cos(a), 0, Math.sin(a)], top = add(mul(out, L * 0.42), [0, L * 0.85, 0])
    const pts = [[0, 0, 0], add(mul(out, L * 0.18), [0, L * 0.48, 0]), top]
    m.at()
    tube(m, pts, {
      sides: 7, keepRoot: true, cap: 'round', radius: t => H * 0.036 * mix(1.25, 0.75, t),
      paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.35, ph).flex(0).skin(0.65, 0.85).ink(pal.discAt(0.35 + t * 0.5)).glow(pal.glow2, (0.3 + t * 0.45) * lit) },
    })
    broadleafRosette(ctx, m, top, 1, H * 0.36, H * 0.34, { tilt0: 0.95, tilt1: 1.15, curl: 0.35, glow: 0.35, flex: 0.35, ph })
  }
  m.at()
}

// 11. CUCUMBER (vegcucumber) — spiralling vine hung with warty translucent seed-tube gourds
export function buildCucumber(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  const pts = [], N = 22
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 1.8; pts.push([Math.cos(a) * H * 0.16 * smooth(0, 0.2, t), hTot * t, Math.sin(a) * H * 0.16 * smooth(0, 0.2, t)]) }
  m.at()
  tube(m, pts, { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.025 * (1.2 - t * 0.45), paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.35, 0).flex(0).skin(0.45, 0.55).ink(pal.stemAt(0.3 + t * 0.4)).glow() } })
  for (let i = 4; i < N; i += 3) {
    const p = pts[i], a = i * GOLDEN
    broadleafRosette(ctx, m, p, 2, H * 0.22, H * 0.18, { tilt0: 0.8, tilt1: 1.2 })
    hangCustomFruit(ctx, m, { p, flex: i / N * 0.35 }, H * 0.068 * clamp(g.fruitSize ?? 1, 0.6, 1.5), (c2, m2) => {
      surface(m2, 10, 8, (u, v) => {
        const ang = u * TAU, b = v * Math.PI, sb = Math.sin(b)
        const wart = 1 + 0.09 * Math.abs(Math.sin(ang * 7 + v * 16)) ** 6
        return [Math.cos(ang) * sb * 0.44 * wart, -Math.cos(b) * 1.65, Math.sin(ang) * sb * 0.44 * wart]
      }, {
        loop: true, glass: true,
        paint: (u, v) => m2.skin(0.75, 0.88).ink(pal.leafAt(0.25 + v * 0.55)).glow(pal.glow, Math.abs(Math.sin(u * TAU * 3)) ** 8 * 0.65 * lit),
      })
    }, H * 0.05, i * 0.12)
  }
  m.at()
}

// 12. OKRA (vegokra) — upright flowering stalk studded with upturned 5-ridged glowing seed horns
export function buildOkra(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stalkH = H * 0.88 * sLen
  const pts = [[0, 0, 0], [0, stalkH * 0.5, 0], [0, stalkH, 0]]
  m.at()
  tube(m, pts, { sides: 7, keepRoot: true, cap: 'round', radius: t => H * 0.032 * (1.25 - t * 0.5), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.25, 0).flex(0).skin(0.42, 0.55).ink(pal.stemAt(0.25 + t * 0.45)).glow() })
  const n = ctx.count(10) + 6
  for (let i = 0; i < n; i++) {
    const t = mix(0.22, 0.92, i / n), a = i * GOLDEN, p = [0, stalkH * t, 0]
    const dir = norm([Math.cos(a) * 0.55, 0.85, Math.sin(a) * 0.55])
    const hornPts = [p, mad(p, dir, H * 0.12), mad(mad(p, dir, H * 0.12), UP, H * 0.12)]
    m.at().bind(t * 0.25, 0)
    tube(m, hornPts, {
      sides: 5, cap: 'point', radius: u => H * 0.032 * (1 - u * 0.88) * Math.sin(Math.PI * clamp(0.12 + u * 0.84)) ** 0.45,
      section: ang => 1 + 0.18 * Math.cos(ang * 5),
      paint: (u, ang) => m.flex(0).skin(0.55, 0.78).ink(pal.leafAt(0.3 + u * 0.6)).glow(pal.glow, (Math.max(0, Math.cos(ang * 5)) ** 4 * 0.6 + u * u * 0.5) * lit),
    })
  }
  broadleafRosette(ctx, m, [0, stalkH * 0.45, 0], 6, H * 0.34, H * 0.22, { tilt0: 0.65, tilt1: 1.15, flex: 0.11, ph: 0 })
  m.at()
}

// 13. FENNEL (vegfennel) — layered glowing bulb bursting into tall feathery umbel plumes
export function buildFennel(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), bulbR = H * 0.22
  m.at()
  surface(m, ctx.k(14, 8), ctx.k(8, 5), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), layer = 1 + 0.12 * Math.cos(a * 6) * sb
    return [Math.cos(a) * sb * bulbR * layer * 1.15, bulbR * (0.95 - Math.cos(b) * 0.92), Math.sin(a) * sb * bulbR * layer * 0.78]
  }, {
    loop: true,
    paint: (u, v) => m.root([0, bulbR * v, 0], UP, false).bind(0.05, 0).flex(0).skin(0.68, 0.82).ink(mixc(pal.tip, pal.leafAt(0.45), v * 0.65)).glow(pal.glow, (1 - v) * 0.45 * lit),
  })
  const stalks = ctx.count(6) + 4
  for (let i = 0; i < stalks; i++) {
    const a = i * GOLDEN, L = H * 0.78 * sLen * rng.range(0.75, 1.08)
    const tip = [Math.cos(a) * H * 0.18, bulbR * 1.4 + L, Math.sin(a) * H * 0.18]
    m.at()
    const fPts = [[0, bulbR * 1.15, 0], [Math.cos(a) * H * 0.08, bulbR * 1.3 + L * 0.5, Math.sin(a) * H * 0.08], tip]
    tube(m, fPts, {
      sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.02 * (1.2 - t * 0.65),
      paint: t => { const q = t < 0.5 ? lerp(fPts[0], fPts[1], t * 2) : lerp(fPts[1], fPts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.35, i * 0.1).flex(0).skin(0.55, 0.65).ink(pal.leafAt(0.25 + t * 0.5)).glow() },
    })
    // Golden glowing umbel florets on rays at summit
    m.at().bind(0.35, i * 0.1)
    for (let k = 0; k < 7; k++) {
      const ua = k / 7 * TAU, uTip = add(tip, [Math.cos(ua) * H * 0.08, H * 0.06, Math.sin(ua) * H * 0.08])
      tube(m, [tip, uTip], { sides: 3, cap: 'none', radius: () => H * 0.006, paint: () => m.flex(0).skin(0.5, 0.65).ink(pal.leafAt(0.45)).glow() })
      turned(m, uTip, UP, H * 0.025, PROFILES.ball, { sides: 5, paint: () => m.flex(0).skin(0.75, 0.9).ink(pal.tip).glow(pal.glow2, 0.85 * lit) })
    }
  }
  m.at()
}

// 14. TARO (vegtaro) — ringed corms lifting colossal glowing heart-shield elephant-ear leaves
export function buildTaro(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(7) + 4
  // Grounded ringed corm
  m.at()
  turned(m, [0, 0, 0], UP, H * 0.14, [[0, 0], [0.95, 0.3], [1.05, 0.75], [0.78, 1.15], [0, 1.3]], {
    sides: 10, paint: v => m.root([0, H * 0.14 * v, 0], UP, false).bind(0, 0).flex(0).skin(0.35, 0.5).ink(pal.stemAt(0.2 + v * 0.3)).glow(pal.glow, Math.abs(Math.sin(v * 20)) ** 10 * 0.35 * lit),
  })
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, L = H * 0.72 * sLen * rng.range(0.72, 1.08), out = [Math.cos(a), 0, Math.sin(a)]
    const top = add(mul(out, L * 0.48), [0, L * 0.86, 0])
    m.at()
    const tPts = [[0, H * 0.1, 0], add(mul(out, L * 0.2), [0, L * 0.52, 0]), top]
    tube(m, tPts, {
      sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.028 * (1.2 - t * 0.55),
      paint: t => { const q = t < 0.5 ? lerp(tPts[0], tPts[1], t * 2) : lerp(tPts[1], tPts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.32, i * 0.12).flex(0).skin(0.55, 0.7).ink(pal.leafAt(0.18 + t * 0.4)).glow() },
    })
    broadleafRosette(ctx, m, top, 1, H * 0.46, H * 0.38, { tilt0: 0.85, tilt1: 1.15, curl: 0.38, glow: 0.55, flex: 0.32, ph: i * 0.12 })
  }
  m.at()
}

// 15. LOTUS ROOT (veglotusroot) — perforated wheel-chambered aquatic rhizomes + glowing chalices
export function buildLotusroot(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), segs = 4
  for (let s = 0; s < segs; s++) {
    const a = s / segs * TAU + 0.3, p0 = [Math.cos(a) * H * 0.25, H * 0.1, Math.sin(a) * H * 0.25]
    const dir = norm([Math.cos(a), 0.15, Math.sin(a)])
    m.at().bind(0.05, s * 0.2)
    turned(m, [0, H * 0.08, 0], dir, H * 0.12, [[0, 0], [0.7, 0.35], [1, 1.1], [0.72, 1.85], [0.22, 2.2], [0.75, 2.6], [1, 3.3], [0, 3.8]], {
      sides: 9, paint: v => m.skin(0.5, 0.72).ink(pal.stemAt(0.3 + v * 0.4)).glow(pal.glow, Math.abs(Math.sin(v * 18)) ** 8 * 0.55 * lit),
    })
    // Upright stalks lifting chalice lotus pads
    const top = [p0[0] * 1.4, H * 0.88 * sLen * rng.range(0.75, 1.05), p0[2] * 1.4]
    m.at()
    tube(m, [p0, lerp(p0, top, 0.5), top], { sides: 5, keepRoot: true, cap: 'round', radius: () => H * 0.02, paint: t => m.root(lerp(p0, top, t), UP, false).bind(t * 0.35, s * 0.2).flex(0).skin(0.55, 0.65).ink(pal.leafAt(0.25 + t * 0.4)).glow() })
    m.at().bind(0.35, s * 0.2)
    turned(m, top, UP, H * 0.22, [[0, 0], [0.55, 0.04], [1, 0.14], [0.92, 0.22], [0.35, 0.08], [0, 0.06]], {
      sides: ctx.sides(12), paint: v => m.flex(0).skin(0.68, 0.82).ink(pal.discAt(0.25 + v * 0.65)).glow(pal.glow2, smooth(0.55, 1, v) * 0.65 * lit),
    })
  }
  m.at()
}

// 16. SOYBEAN (vegsoybean) — bushy legume hung with glowing 3-seed translucent pods
export function buildSoybean(ctx, m) {
  ctx.fruited = true
  const { boughTips } = orchardCanopy(ctx, m, { arms: clamp(Math.round(ctx.g.arms ?? 6), 4, 9), spread: 0.82, leafW: 0.08, leafL: 0.18, leavesPerTip: 3 })
  const R = ctx.height * 0.068 * clamp(ctx.g.fruitSize ?? 1, 0.6, 1.5)
  for (let i = 0; i < boughTips.length; i++) hangCustomFruit(ctx, m, boughTips[i], R, 'pod', R * 0.4, i * 0.12)
}
