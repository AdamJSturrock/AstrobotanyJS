// 20 new alien flora builders:
// - 5 creepy anatomical / bio-organ plants: nerveplexus, vasculartree, alveolisac, cochleaspire, opticstalk
// - 5 alien egg & spore plants: ovumclutch, xenohatch, sporecannon, sporeshell, witchegg
// - 10 iconic flowers (incl. full dandelion clock with parachute seeds!): dandelionclock, birdofparadise,
//   bleedingheart, hydrangeacloud, wisteriadrape, callalily, snapdragon, fuchsiadancer, columbinespur, foxglovetower
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { ROOTS } from './roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Lean organic basal crown + short curved anchor rootlets (replaces ubiquitous glowing ROOTS.web). */
function footRoots(ctx, m, H, r = H * 0.12) {
  const { pal } = ctx, rr = ctx.fork('roots').rng, from = m.n
  const collarR = clamp(r * 0.68, H * 0.03, H * 0.17)
  m.at().bind(0, 0).flex(0).glow()
  turned(m, [0, 0, 0], UP, collarR, [[0, 0], [1.04, 0.08], [0.88, 0.26], [0.46, 0.36], [0, 0.38]], {
    sides: ctx.sides(10),
    paint: v => m.skin(0.24, 0.35).ink(pal.stemAt(0.14 + v * 0.24), 0.45 + 0.35 * v).glow(),
  })
  const n = rr.int(5, 8)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr.range(-0.22, 0.22), reach = collarR * rr.range(1.4, 2.3)
    const pts = [
      [Math.cos(a) * collarR * 0.52, collarR * 0.18, Math.sin(a) * collarR * 0.52],
      [Math.cos(a + 0.12) * reach * 0.6, collarR * 0.06, Math.sin(a + 0.12) * reach * 0.6],
      [Math.cos(a) * reach, 0.003, Math.sin(a) * reach],
    ]
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'point',
      radius: t => collarR * mix(0.24, 0.04, t),
      paint: t => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.22, 0.3).ink(pal.stemAt(0.12 + t * 0.2), 0.44 + 0.3 * (1 - t)).glow(),
    })
  }
  m.markRoot(from, [0, 0, 0])
  m.at()
}

function petalBlade(ctx, m, o, dir, L, W, flex, ph, { curl = 0.2, glass = false, glow = 0.35, colA, colB } = {}) {
  const { pal, lit } = ctx
  m.at(frame(o, dir), 1).bind(flex, ph)
  surface(m, 4, 6, (u, v) => {
    const s = (u - 0.5) * 2, env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.58
    const midrib = (0.12 - Math.abs(s) * 0.22) * W * (1 - v * 0.4)
    return [s * W * 0.5 * env, v * L, -v * v * L * curl + midrib]
  }, {
    thin: true, glass,
    paint: (u, v, p) => m.flex(L * 0.22, v, ph).skin(glass ? 0.84 : 0.68, 0.78, 0.18).ink(ctx.mark(mixc(colA ?? pal.discAt(0.22 + v * 0.55), colB ?? pal.tip, v * 0.52), p, v), 0.52 + 0.48 * v).glow(pal.glow, smooth(0.68, 1, v) * glow * 0.8 * lit),
  })
  m.at()
}

// ===========================================================================
// A. CREEPY ANATOMICAL / BIO-ORGAN FLORA (5)
// ===========================================================================

/** NERVEPLEXUS — creepy branching nervous-system tree: myelin-beaded axons & flashing synaptic bulbs. */
export function buildNerveplexus(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const G = new Grower(rng, g), r0 = clamp(H * (g.girth ?? 0.042), H * 0.022, H * 0.075)
  // Central spinal-cord trunk swelling into a glowing ganglion soma
  const trunk = G.limb([0, 0, 0], norm([rng.range(-0.1, 0.1), 1, rng.range(-0.1, 0.1)]), H * 0.36 * sLen, { r0, r1: r0 * 0.85, steps: 8, wander: 0.25, flare: 0.8, tip: false })
  const soma = G.at(trunk, 1), arms = clamp(Math.round(g.arms ?? 7), 4, 11)
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU + rng.range(-0.25, 0.25)
    const d1 = norm([Math.cos(a) * 0.78, rng.range(0.45, 1.0), Math.sin(a) * 0.78])
    const b1 = G.limb(soma.p, d1, H * rng.range(0.32, 0.52), { r0: r0 * 0.42, r1: r0 * 0.14, steps: 9, wander: 0.55, depth: 1, from: soma })
    for (let j = 0; j < 2; j++) {
      const at = G.at(b1, mix(0.48, 0.88, j)), da = a + (j ? 0.85 : -0.85)
      const d2 = norm([Math.cos(da) * 0.85, rng.range(0.15, 0.9), Math.sin(da) * 0.85])
      G.limb(at.p, d2, H * rng.range(0.18, 0.32), { r0: at.r * 0.68, r1: at.r * 0.2, steps: 6, wander: 0.65, depth: 2, from: at })
    }
  }
  const sk = G.done()
  m.recordLimbs(sk.limbs)
  m.at()
  // Glowing soma ganglion bulb at the main junction
  turned(m, mad(soma.p, DOWN, r0 * 1.4), UP, r0 * 1.95, PROFILES.ball, { sides: 10, glass: true, paint: v => m.root(soma.p, UP, false).bind(soma.flex, 0).skin(0.88, 0.92, 0.25).ink(pal.discAt(0.4 + v * 0.4)).glow(pal.glow2, (0.55 + v * 0.45) * lit) })
  // Myelin-sheathed beaded axons pulsing with electric action-potential waves!
  for (const l of sk.limbs) {
    const pts = l.nodes.map(n => n.p)
    tube(m, pts, {
      sides: ctx.sides(l.depth === 0 ? 9 : 6), keepRoot: true, cap: 'round',
      radius: t => {
        const f = clamp(t) * (l.nodes.length - 1), i = Math.min(l.nodes.length - 2, Math.floor(f))
        const r = mix(l.nodes[i].r, l.nodes[i + 1].r, f - i)
        // Segmented myelin sheaths pinched at nodes of Ranvier
        return r * (0.76 + 0.36 * Math.abs(Math.sin(t * Math.PI * (l.depth === 0 ? 5 : 7))) ** 0.5)
      },
      paint: (t, a, p) => {
        const q = l.nodes[Math.round(t * (l.nodes.length - 1))]
        const node = Math.pow(1 - Math.abs(Math.sin(t * Math.PI * (l.depth === 0 ? 5 : 7))), 6)
        m.root(q.p, UP, false).bind(q.flex, q.phase).flex(0).skin(0.68, 0.85, 0.2).ink(mixc(pal.stemAt(0.35 + t * 0.4), pal.tip, node * 0.8), ctx.ground(p)).glow(node > 0.3 ? pal.glow2 : pal.glow, (0.22 + node * 0.78) * lit)
      },
    })
  }
  ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  // Dendritic terminal synapse boutons flashing at every axon tip!
  for (let i = 0; i < sk.tips.length; i++) {
    const tip = sk.tips[i]
    m.at().bind(tip.flex, tip.phase)
    turned(m, tip.p, tip.dir, Math.max(H * 0.025, tip.r * 2.4), PROFILES.ball, {
      sides: 6, paint: v => m.flex(0).skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.65 + v * 0.35) * lit),
    })
  }
  m.at()
}

/** VASCULARTREE — creepy intertwined crimson-artery & deep-indigo-vein blood-vessel plant pumping rhythmic pulses. */
export function buildVasculartree(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const r0 = clamp(H * (g.girth ?? 0.045), H * 0.025, H * 0.08), arms = clamp(Math.round(g.arms ?? 6), 4, 9)
  footRoots(ctx, m, H, r0 * 2.2)
  // Twin braided aorta + vena cava trunks spiralling up together!
  for (let vessel = 0; vessel < 2; vessel++) {
    const isArtery = vessel === 0
    const col = isArtery ? [0.78, 0.06, 0.09] : [0.09, 0.14, 0.52]
    const gCol = isArtery ? [1.0, 0.22, 0.16] : [0.25, 0.55, 1.0]
    const N = 16, trunkPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = t * TAU * 1.4 + vessel * Math.PI, sep = r0 * 0.85 * smooth(0.05, 0.3, t)
      trunkPts.push([Math.cos(a) * sep, H * 0.48 * sLen * t, Math.sin(a) * sep])
    }
    m.at()
    tube(m, trunkPts, {
      sides: 8, keepRoot: true, cap: 'round',
      radius: t => r0 * mix(1.05, 0.52, t) * (1 + 0.1 * Math.sin(t * 28)),
      paint: (t, a, p) => { const q = trunkPts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.28, vessel * 0.5).flex(0).skin(0.68, 0.92, 0.18).ink(col, ctx.ground(p)).glow(gCol, (0.25 + 0.35 * Math.sin(t * 18) ** 2) * lit) },
    })
    // Branching capillary arches looping out and splitting into fine wet vessels
    const top = trunkPts[N]
    for (let k = 0; k < arms; k++) {
      const a = k / arms * TAU + vessel * 0.32 + rng.range(-0.15, 0.15), L = H * rng.range(0.32, 0.55)
      const mid = add(top, [Math.cos(a) * L * 0.55, L * 0.52, Math.sin(a) * L * 0.55])
      const end = add(top, [Math.cos(a) * L, L * 0.78, Math.sin(a) * L])
      tube(m, [top, mid, end], {
        sides: 6, keepRoot: true, cap: 'round', radius: t => r0 * mix(0.45, 0.14, t),
        paint: t => { const q = t < 0.5 ? lerp(top, mid, t * 2) : lerp(mid, end, (t - 0.5) * 2); m.root(q, UP, false).bind(0.28 + t * 0.3, vessel * 0.5).flex(0).skin(0.72, 0.94, 0.2).ink(col).glow(gCol, (0.25 + t * 0.6) * lit) },
      })
      // Capillary fork twigs
      for (const s of [-1, 1]) {
        const fa = a + s * 0.65, fEnd = add(end, [Math.cos(fa) * L * 0.38, L * 0.28, Math.sin(fa) * L * 0.38])
        tube(m, [end, lerp(end, fEnd, 0.5), fEnd], { sides: 4, keepRoot: true, cap: 'point', radius: t => r0 * mix(0.16, 0.04, t), paint: t => m.root(lerp(end, fEnd, t), UP, false).bind(0.58 + t * 0.15, vessel * 0.5).flex(0).skin(0.75, 0.95).ink(col).glow(gCol, (0.4 + t * 0.55) * lit) })
      }
    }
  }
  m.at()
}

/** ALVEOLISAC — creepy bronchial air-sac lung bush: translucent ribbed breathing grape-clusters of alveoli. */
export function buildAlveolisac(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), arms = clamp(Math.round(g.arms ?? 6), 4, 9)
  footRoots(ctx, m, H, H * 0.14)
  // Ringed cartilaginous trachea trunk
  const trH = H * 0.42 * sLen
  m.at()
  tube(m, [[0, 0, 0], [0, trH * 0.5, 0], [0, trH, 0]], {
    sides: 10, keepRoot: true, cap: 'round', radius: t => H * 0.068 * (1.15 - t * 0.25) * (1 + 0.14 * Math.sin(t * 36)),
    paint: (t, a, p) => m.root([0, trH * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.55, 0.78).ink(pal.stemAt(0.25 + t * 0.4), ctx.ground(p)).glow(pal.glow, Math.abs(Math.sin(t * 18)) ** 6 * 0.3 * lit),
  })
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU + rng.range(-0.2, 0.2), L = H * rng.range(0.32, 0.54)
    const tip = [Math.cos(a) * L * 0.65, trH + L * 0.72, Math.sin(a) * L * 0.65]
    m.at()
    tube(m, [[0, trH, 0], lerp([0, trH, 0], tip, 0.5), tip], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.032 * (1.1 - t * 0.45) * (1 + 0.12 * Math.sin(t * 24)), paint: t => m.root(lerp([0, trH, 0], tip, t), UP, false).bind(0.2 + t * 0.25, 0).flex(0).skin(0.58, 0.78).ink(pal.stemAt(0.4 + t * 0.35)).glow() })
    // Cluster of translucent breathing alveolar air-sacs at each bronchiole tip!
    m.at().bind(0.45, 0)
    for (let k = 0; k < 7; k++) {
      const ba = k * GOLDEN, br = H * 0.075, off = [Math.cos(ba) * br * 0.62, (k / 6 - 0.3) * br * 1.0, Math.sin(ba) * br * 0.62]
      turned(m, add(tip, off), UP, br * rng.range(0.7, 1.15), PROFILES.ball, {
        sides: 7, glass: true, paint: v => m.flex(0).skin(0.9, 0.88, 0.24).ink(pal.discAt(0.35 + v * 0.5)).glow(pal.glow2, (0.3 + v * 0.6) * lit),
      })
    }
  }
  m.at()
}

/** COCHLEASPIRE — inner-ear spiral bone-horn lined with glowing hair-cell cilia that sense vibration. */
export function buildCochleaspire(ctx, m) {
  const { g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), N = ctx.k(34, 18)
  footRoots(ctx, m, H, H * 0.16)
  const pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * TAU * 2.4, rad = H * mix(0.38, 0.03, t)
    pts.push([Math.cos(a) * rad * smooth(0, 0.15, t), H * 0.08 + t * H * 0.88 * sLen, Math.sin(a) * rad * smooth(0, 0.15, t)])
  }
  m.at()
  tube(m, pts, {
    sides: ctx.sides(11), keepRoot: true, cap: 'round',
    radius: t => H * mix(0.14, 0.024, t) * (1 + 0.08 * Math.sin(t * 48)),
    paint: (t, a, p) => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.3, 0).flex(0).skin(0.45, 0.86, 0.28).ink(mixc(pal.rim, pal.discAt(0.35 + t * 0.5), 0.45), ctx.ground(p)).glow(pal.glow, smooth(0.55, 1, t) * 0.45 * lit) },
  })
  // Spiral ridge of sensitive glowing hair-cell cilia running along the outside of the cochlea!
  for (let i = 2; i < N; i += 2) {
    const t = i / N, q = pts[i], a = t * TAU * 2.4, dir = norm([Math.cos(a), 0.45, Math.sin(a)])
    m.at().bind(t * 0.3, 0)
    turned(m, q, dir, H * mix(0.032, 0.012, t), [[0, 0], [0.85, 0.4], [0.45, 3.8], [0, 5.2]], {
      sides: 4, paint: v => m.flex(H * 0.08, v, t).skin(0.75, 0.92).ink(pal.tip).glow(pal.glow2, (0.35 + v * 0.65) * lit),
    })
  }
  m.at()
}

/** OPTICSTALK — creepy stalked bioluminescent eye-bulb colony: wet veined stalks ending in lidded glowing eyes. */
export function buildOpticstalk(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(7) + 5
  footRoots(ctx, m, H, H * 0.16)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = H * 0.14 * Math.sqrt((i + 0.5) / n), L = H * sLen * (i === 0 ? 1.0 : rng.range(0.48, 0.92)), ph = i * 0.13
    const out = [Math.cos(a), 0, Math.sin(a)], tip = [out[0] * (r + L * 0.32), L, out[2] * (r + L * 0.32)]
    const pts = [[out[0] * r, 0, out[2] * r], [out[0] * (r + L * 0.12), L * 0.55, out[2] * (r + L * 0.12)], tip]
    m.at()
    tube(m, pts, { sides: 7, keepRoot: true, cap: 'round', radius: t => H * 0.034 * (1.2 - t * 0.45), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.45, ph).flex(0).skin(0.62, 0.88).ink(pal.stemAt(0.2 + t * 0.45)).glow(pal.glow, t * 0.25 * lit) } })
    // Wet cupped eyelid housing a glossy glowing iris orb & slit pupil!
    const lookDir = norm([out[0] * 0.85, 0.35, out[2] * 0.85]), eyeR = H * mix(0.11, 0.068, i / n)
    m.at(frame(tip, lookDir), eyeR).bind(0.45, ph)
    turned(m, [0, -0.45, 0], UP, 1.08, [[0, 0], [0.85, 0.2], [1.05, 0.65], [0.95, 0.95], [0.75, 0.88], [0, 0.35]], { sides: 9, paint: v => m.flex(0).skin(0.45, 0.72).ink(pal.stemAt(0.35 + v * 0.3)).glow() })
    surface(m, 12, 8, (u, v) => {
      const ang = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(ang) * sb * 0.88, -Math.cos(b) * 0.88 + 0.3, Math.sin(ang) * sb * 0.88]
    }, {
      loop: true,
      paint: (u, v) => {
        const iris = smooth(0.55, 0.85, v), pupil = smooth(0.86, 0.96, v)
        const col = pupil > 0.5 ? [0.02, 0.02, 0.03] : iris > 0.3 ? pal.tip : [0.88, 0.84, 0.78]
        m.flex(0).skin(0.75, 0.98, 0.3).ink(col).glow(pal.glow2, iris * (1 - pupil) * 0.95 * lit)
      },
    })
  }
  m.at()
}

// ===========================================================================
// B. ALIEN EGG & SPORE FLORA (5)
// ===========================================================================

/** OVUMCLUTCH — nest of translucent glowing jelly egg-sacs cradling coiled luminous embryos inside. */
export function buildOvumclutch(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, n = ctx.count(7) + 5, rad = H * 0.44
  footRoots(ctx, m, H, rad * 0.75)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = i === 0 ? 0 : rad * Math.sqrt(i / n), ph = i * 0.14
    const eR = H * (i === 0 ? 0.34 : rng.range(0.16, 0.28)), base = [Math.cos(a) * r, 0, Math.sin(a) * r]
    const dir = norm([Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22])
    m.at(frame(base, dir), eR).bind(0.18, ph)
    // Coiled glowing embryo spiral anchored to the egg floor inside the clear egg!
    const ePts = [[0, 0.05, 0]]
    for (let k = 1; k <= 10; k++) { const t = k / 10, ea = t * TAU * 1.4; ePts.push([Math.cos(ea) * 0.35 * (1 - t * 0.35), 0.25 + t * 1.25, Math.sin(ea) * 0.35 * (1 - t * 0.35)]) }
    tube(m, ePts, { sides: 5, cap: 'round', radius: t => mix(0.18, 0.06, t), paint: t => m.flex(0).skin(0.85, 0.92).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * (1 - t)) * lit) })
    // Translucent veined egg-sac membrane
    surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU, b = v * Math.PI, sb = Math.sin(b), taper = mix(1.08, 0.72, v)
      return [Math.cos(ang) * sb * taper * 0.85, 1.05 - Math.cos(b) * 1.15, Math.sin(ang) * sb * taper * 0.85]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const vein = Math.abs(Math.sin(u * TAU * 4 + v * 6)) ** 10
        m.flex(0).skin(0.92, 0.95, 0.32).ink(mixc(pal.discAt(0.25 + v * 0.5), pal.rim, vein * 0.5)).glow(pal.glow, (0.2 + vein * 0.55) * lit)
      },
    })
  }
  m.at()
}

/** XENOHATCH — iconic leathery ribbed alien eggs peeling open at the crown into four glowing petals! */
export function buildXenohatch(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, n = ctx.count(4) + 3, rad = H * 0.4
  footRoots(ctx, m, H, rad * 0.8)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = i === 0 ? 0 : rad * Math.sqrt(i / n), ph = i * 0.17
    const eR = H * (i === 0 ? 0.36 : rng.range(0.18, 0.28)), base = [Math.cos(a) * r, 0, Math.sin(a) * r]
    m.at(frame(base, UP), eR).bind(0.15, ph)
    // Ribbed leathery lower egg barrel
    surface(m, ctx.k(16, 10), ctx.k(8, 5), (u, v) => {
      const ang = u * TAU, b = v * Math.PI * 0.72, sb = Math.sin(b), rib = 1 + 0.08 * Math.cos(ang * 8) * sb
      return [Math.cos(ang) * sb * rib * 0.85, 1.0 - Math.cos(b) * 1.15, Math.sin(ang) * sb * rib * 0.85]
    }, {
      loop: true,
      paint: (u, v) => m.skin(0.32, 0.78).ink(pal.stemAt(0.2 + v * 0.45), 0.5 + 0.5 * v).glow(pal.glow, smooth(0.65, 1, v) * 0.55 * lit),
    })
    // Blazing bioluminescent interior spore core
    turned(m, [0, 0.95, 0], UP, 0.48, PROFILES.ball, { sides: 7, paint: v => m.skin(0.9, 0.95).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * v) * lit) })
    // 4 curling fleshy hatch-petals peeling open from the crown!
    for (let k = 0; k < 4; k++) {
      const pa = k / 4 * TAU + a, dir = norm([Math.cos(pa) * 0.78, 0.72, Math.sin(pa) * 0.78])
      petalBlade(ctx, m, add(base, [Math.cos(pa) * eR * 0.42, eR * 1.38, Math.sin(pa) * eR * 0.42]), dir, eR * 0.95, eR * 0.52, 0.15, ph, { curl: 0.58, glow: 0.75 })
    }
  }
  m.at()
}

/** SPORECANNON — pressurized translucent spore-mortars aiming glowing spore launch-orbs skyward. */
export function buildSporecannon(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(7) + 5
  footRoots(ctx, m, H, H * 0.18)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = H * 0.2 * Math.sqrt((i + 0.5) / n), ph = i * 0.11, L = H * sLen * rng.range(0.55, 1.05)
    const dir = norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]), top = mad([Math.cos(a) * r, 0, Math.sin(a) * r], dir, L)
    m.at()
    // Swollen pressurized glass nozzle stalk
    const baseP = [Math.cos(a) * r, 0, Math.sin(a) * r]
    turned(m, baseP, dir, L * 0.14, [[0, 0], [0.7, 0.5], [0.45, 3.8], [1.05, 5.8], [0.95, 6.8], [0.55, 7.1], [0, 6.5]], {
      sides: 8, glass: true, paint: v => m.root(lerp(baseP, top, v), UP, false).bind(v * 0.3, ph).flex(0).skin(0.9, 0.95, 0.28).ink(pal.discAt(0.25 + v * 0.55)).glow(pal.glow, smooth(0.6, 1, v) * 0.75 * lit),
    })
    // Poised blazing spore projectile orb perched in the muzzle!
    m.at().bind(0.3, ph)
    turned(m, mad(top, dir, -L * 0.08), dir, L * 0.11, PROFILES.ball, { sides: 7, paint: v => m.flex(0).skin(0.85, 0.98).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit) })
  }
  m.at()
}

/** SPORESHELL — cluster of calcified geometric egg-pods cracked open along blazing fissures. */
export function buildSporeshell(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, n = ctx.count(6) + 4, rad = H * 0.42
  footRoots(ctx, m, H, rad * 0.75)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = i === 0 ? 0 : rad * Math.sqrt(i / n), eR = H * (i === 0 ? 0.35 : rng.range(0.16, 0.26))
    const base = [Math.cos(a) * r, 0, Math.sin(a) * r]
    m.at(frame(base, norm([Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2])), eR).bind(0.1, i * 0.15)
    surface(m, 10, 8, (u, v) => {
      const ang = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const plate = 1 + 0.06 * Math.cos(ang * 5 + v * 9)
      return [Math.cos(ang) * sb * plate * 0.85, 1.0 - Math.cos(b) * 1.15, Math.sin(ang) * sb * plate * 0.85]
    }, {
      loop: true,
      paint: (u, v) => {
        const crack = smooth(0.82, 0.99, Math.abs(Math.cos(u * TAU * 2.5 + Math.sin(v * 8))))
        m.skin(0.25 + crack * 0.65, 0.75).ink(mixc(pal.rim, pal.tip, crack * 0.9)).glow(pal.glow2, crack * 0.95 * lit)
      },
    })
  }
  m.at()
}

/** WITCHEGG — bursting alien volva egg releasing an intricate glowing lattice-basket spore cage. */
export function buildWitchegg(ctx, m) {
  const { pal, lit, height: H } = ctx, R = H * 0.36
  footRoots(ctx, m, H, R * 0.9)
  // Split volva cup at base
  m.at()
  turned(m, [0, 0, 0], UP, R, [[0, 0], [0.95, 0.2], [1.05, 0.65], [0.88, 1.0], [0.7, 0.92], [0.55, 0.4], [0, 0.32]], {
    sides: 12, paint: v => m.root([0, R * 0.4, 0], UP, false).bind(0.08, 0).flex(0).skin(0.55, 0.72).ink(pal.stemAt(0.25 + v * 0.45)).glow(),
  })
  // Emerging glowing geodesic spore-lattice cage rooted inside the volva!
  const cY = H * 0.5, cR = H * 0.36, ribs = 8
  for (let i = 0; i < ribs; i++) {
    const a = i / ribs * TAU, pts = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, b = t * Math.PI, aa = a + Math.sin(b) * 0.55
      pts.push([Math.cos(aa) * Math.sin(b) * cR, cY - Math.cos(b) * cR * 1.05, Math.sin(aa) * Math.sin(b) * cR])
    }
    m.at().bind(0.08, 0)
    tube(m, pts, { sides: 5, cap: 'round', radius: () => H * 0.022, paint: t => m.flex(H * 0.05, t, 0).skin(0.75, 0.88).ink(pal.discAt(0.35 + t * 0.55)).glow(pal.glow, (0.35 + Math.sin(t * Math.PI) * 0.6) * lit) })
  }
  m.at().bind(0.08, 0)
  turned(m, [0, cY - cR * 0.6, 0], UP, cR * 0.38, PROFILES.ball, { sides: 8, paint: v => m.flex(0).skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.65 + v * 0.35) * lit) })
  m.at()
}

// ===========================================================================
// C. ICONIC FLOWERS + FULL ALIEN DANDELION CLOCK (10)
// ===========================================================================

/** DANDELIONCLOCK — notched ground rosette + glowing hollow stalk + intricate radial globe of stemmed parachute seeds! */
export function buildDandelionclock(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.2)
  const stalkH = H * 0.76 * sLen, headR = H * 0.25 * clamp(g.tipSize ?? 1, 0.65, 1.5)
  footRoots(ctx, m, H, H * 0.1)
  // Saw-notched dandelion leaf rosette hugging the ground
  const nL = ctx.count(12) + 8
  for (let i = 0; i < nL; i++) {
    const a = i * GOLDEN, dir = norm([Math.cos(a), 0.35, Math.sin(a)]), L = H * 0.38 * rng.range(0.75, 1.18)
    m.at(frame([0, H * 0.015, 0], dir), 1).bind(0.1, i * 0.06)
    surface(m, 4, 8, (u, v) => {
      const s = (u - 0.5) * 2, tooth = 1 + 0.38 * Math.sin(v * 26) * smooth(0.15, 0.85, v)
      const w = H * 0.065 * Math.sin(Math.PI * clamp(v)) ** 0.55 * tooth
      return [s * w, v * L, -v * v * L * 0.15]
    }, { thin: true, paint: (u, v) => m.flex(L * 0.12, v, i * 0.06).skin(0.55, 0.65).ink(pal.leafAt(0.2 + v * 0.55)).glow(pal.glow, smooth(0.75, 1, v) * 0.3 * lit) })
  }
  // Hollow glowing milk-sap dandelion stalk
  const top = [H * 0.04, stalkH, 0]
  m.at()
  tube(m, [[0, 0, 0], [H * 0.015, stalkH * 0.5, 0], top], {
    sides: 8, keepRoot: true, cap: 'round', glass: true, radius: t => H * 0.022 * (1.15 - t * 0.25),
    paint: t => m.root(lerp([0, 0, 0], top, t), UP, false).bind(t * 0.42, 0).flex(0).skin(0.84, 0.9).ink(pal.leafAt(0.3 + t * 0.4)).glow(pal.glow, (0.25 + t * 0.4) * lit),
  })
  // Central seeded receptacle sphere
  m.at().bind(0.42, 0)
  turned(m, add(top, [0, -headR * 0.22, 0]), UP, headR * 0.24, PROFILES.ball, { sides: 8, paint: v => m.flex(0).skin(0.55, 0.8).ink(pal.stemAt(0.45)).glow(pal.glow2, (0.45 + v * 0.45) * lit) })
  // Intricate Fibonacci sphere of individual stemmed parachute-seeds (achene + beak stalk + glowing pappus umbrella)!
  const seeds = ctx.count(42) + 28
  for (let i = 0; i < seeds; i++) {
    const a = i * GOLDEN, y = 1 - 2 * ((i + 0.5) / seeds), rr = Math.sqrt(Math.max(0, 1 - y * y))
    const dir = [Math.cos(a) * rr, y, Math.sin(a) * rr]
    if (y < -0.78) continue // leave collar clear for main stalk
    const p0 = mad(top, dir, headR * 0.16), p1 = mad(top, dir, headR * 0.96), sph = i * 0.03
    m.at().bind(0.42, 0)
    // Seed achene + delicate beak stalk (0 flex at base p0, gentle flutter at p1!)
    tube(m, [p0, p1], { sides: 3, cap: 'none', radius: t => headR * mix(0.055, 0.012, clamp(t * 2.5)), paint: t => m.flex(H * 0.04, t, sph).skin(0.75, 0.9).ink(t < 0.35 ? pal.stemAt(0.5) : pal.tip).glow(pal.glow, t * 0.55 * lit) })
    // Translucent pappus parachute disc crown at the tip of every seed (matches beak tip flex!)
    turned(m, mad(p1, dir, -headR * 0.03), dir, headR * 0.18, [[0, 0], [0.75, 0.14], [1, 0.22], [0.82, 0.26], [0, 0.06]], {
      sides: 6, glass: true, paint: v => m.flex(H * 0.04, 1, sph).skin(0.95, 0.95, 0.35).ink(pal.tip).glow(pal.glow2, (0.45 + v * 0.55) * lit),
    })
  }
  m.at()
}

/** BIRDOFPARADISE — banana-like leaf fan shooting vivid beak-spathes erupting neon vertical wing petals. */
export function buildBirdofparadise(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), leaves = ctx.count(8) + 5
  footRoots(ctx, m, H, H * 0.14)
  for (let i = 0; i < leaves; i++) {
    const a = (i / (leaves - 1) - 0.5) * 1.4, dir = norm([Math.sin(a) * 0.65, 0.85, Math.cos(a) * 0.25])
    petalBlade(ctx, m, [0, 0, 0], dir, H * rng.range(0.62, 0.95), H * 0.16, 0.25, i * 0.08, { curl: 0.25, colA: pal.leafAt(0.25), colB: pal.leafAt(0.65), glow: 0.22 })
  }
  for (let s = 0; s < 3; s++) {
    const a = (s - 1) * 0.55, L = H * sLen * mix(0.85, 1.05, s === 1 ? 1 : 0), top = [Math.sin(a) * H * 0.24, L, Math.cos(a) * H * 0.1]
    m.at()
    tube(m, [[0, 0, 0], lerp([0, 0, 0], top, 0.5), top], { sides: 6, keepRoot: true, cap: 'round', radius: () => H * 0.022, paint: t => m.root(lerp([0, 0, 0], top, t), UP, false).bind(t * 0.3, s * 0.2).flex(0).skin(0.55, 0.72).ink(pal.leafAt(0.3 + t * 0.4)).glow() })
    // Horizontal canoe-shaped beak spathe
    const beakDir = norm([Math.cos(a), 0.18, Math.sin(a)])
    petalBlade(ctx, m, top, beakDir, H * 0.32, H * 0.09, 0.3, s * 0.2, { curl: -0.1, colA: pal.stemAt(0.3), colB: pal.discAt(0.6), glow: 0.45 })
    // 4 blazing upright crest petals bursting out of the beak!
    for (let k = 0; k < 4; k++) {
      const pDir = norm(add(UP, mul(beakDir, mix(-0.1, 0.55, k / 3))))
      petalBlade(ctx, m, mad(top, beakDir, H * (0.06 + k * 0.045)), pDir, H * 0.24 * (1.1 - k * 0.12), H * 0.065, 0.3, s * 0.2, { curl: -0.15, colA: k === 3 ? pal.glow2 : pal.tip, colB: pal.discAt(0.85), glow: 0.92 })
    }
  }
  m.at()
}

/** BLEEDINGHEART — arching stem hung with rows of luminous split heart-pendant blossoms dripping glowing nectar. */
export function buildBleedingheart(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stems = 4
  footRoots(ctx, m, H, H * 0.14)
  for (let s = 0; s < stems; s++) {
    const a = s / stems * TAU + 0.3, L = H * sLen * rng.range(0.75, 1.06), out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[0, 0, 0], add(mul(out, L * 0.28), [0, L * 0.75, 0]), add(mul(out, L * 0.72), [0, L * 0.95, 0]), add(mul(out, L * 1.05), [0, L * 0.68, 0])]
    m.at()
    tube(m, pts, { sides: 5, keepRoot: true, cap: 'point', radius: t => H * 0.016 * (1.2 - t * 0.7), paint: t => { const f = t * 3, j = Math.min(2, Math.floor(f)), q = lerp(pts[j], pts[j + 1], f - j); m.root(q, UP, false).bind(t * 0.45, s * 0.2).flex(0).skin(0.55, 0.7).ink(pal.leafAt(0.25 + t * 0.45)).glow() } })
    // 5 pendant heart lockets hanging neatly in a row along the arched stem!
    for (let k = 0; k < 5; k++) {
      const t = mix(0.42, 0.92, k / 4), q = t < 0.66 ? lerp(pts[1], pts[2], (t - 0.33) * 3) : lerp(pts[2], pts[3], (t - 0.66) * 3)
      const hR = H * mix(0.068, 0.036, k / 4), hC = add(q, [0, -hR * 1.15, 0])
      m.at().bind(t * 0.45, s * 0.2)
      tube(m, [q, hC], { sides: 3, cap: 'round', radius: () => H * 0.006, paint: () => m.flex(0).skin(0.5, 0.7).ink(pal.stemAt(0.5)).glow() })
      // Twin puffed heart lobes + blazing white inner teardrop
      for (const side of [-1, 1]) turned(m, add(hC, [side * hR * 0.32, hR * 0.25, 0]), DOWN, hR * 0.68, PROFILES.ball, { sides: 6, glass: true, paint: v => m.flex(0).skin(0.86, 0.92).ink(pal.discAt(0.55 + v * 0.35)).glow(pal.glow, (0.35 + v * 0.5) * lit) })
      turned(m, add(hC, [0, -hR * 0.45, 0]), DOWN, hR * 0.4, PROFILES.drop, { sides: 5, paint: () => m.flex(0).skin(0.9, 0.96).ink(pal.tip).glow(pal.glow2, 0.95 * lit) })
    }
  }
  m.at()
}

/** HYDRANGEACLOUD — woody bush crowned with huge spherical bouquets of glowing 4-petalled florets. */
export function buildHydrangeacloud(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stems = clamp(Math.round(g.arms ?? 5), 3, 8)
  footRoots(ctx, m, H, H * 0.16)
  for (let i = 0; i < stems; i++) {
    const a = i * GOLDEN, L = H * sLen * rng.range(0.62, 1.02), r = H * 0.28 * Math.sqrt((i + 0.5) / stems)
    const top = [Math.cos(a) * r * 1.4, L, Math.sin(a) * r * 1.4], ph = i * 0.14
    m.at()
    tube(m, [[0, 0, 0], [Math.cos(a) * r * 0.6, L * 0.52, Math.sin(a) * r * 0.6], top], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.025 * (1.2 - t * 0.45), paint: t => m.root(lerp([0, 0, 0], top, t), UP, false).bind(t * 0.3, ph).flex(0).skin(0.45, 0.6).ink(pal.stemAt(0.25 + t * 0.4)).glow() })
    for (let k = 0; k < 3; k++) petalBlade(ctx, m, lerp([0, 0, 0], top, 0.55), norm([Math.cos(a + k * 2.1), 0.45, Math.sin(a + k * 2.1)]), H * 0.24, H * 0.16, 0.165, ph, { colA: pal.leafAt(0.25), colB: pal.leafAt(0.6), glow: 0.2 })
    // Giant globular cluster of glowing florets anchored on a central corymb ball!
    const bR = H * 0.18, florets = ctx.count(18) + 12
    m.at().bind(0.3, ph)
    // Green calyx cup supporting the corymb cluster
    turned(m, add(top, [0, -bR * 0.72, 0]), UP, bR * 0.74, PROFILES.ball, { sides: 8, paint: () => m.flex(0).skin(0.42, 0.55).ink(pal.leafAt(0.32), 0.55).glow() })
    for (let f = 0; f < florets; f++) {
      const fa = f * GOLDEN, y = mix(-0.35, 1, f / florets), rr = Math.sqrt(Math.max(0, 1 - y * y))
      const dir = [Math.cos(fa) * rr, y, Math.sin(fa) * rr], fp = mad(top, dir, bR * 0.76)
      const maturity = f / Math.max(1, florets - 1), flR = H * mix(0.052, 0.036, maturity)
      m.at().bind(0.3, ph)
      // Sculpted 4-lobed cupped hydrangea floret (instead of a flat 4-sided diamond)
      turned(m, fp, dir, flR, [[0, 0], [0.28, 0.16], [0.85, 0.34], [1.0, 0.24], [0.55, 0.14], [0, 0.22]], {
        sides: 8,
        section: a => 0.68 + 0.38 * Math.abs(Math.cos(a * 2 + fa)),
        paint: v => m.flex(0).skin(0.72, 0.84).ink(pal.discAt(0.24 + maturity * 0.6), 0.56 + 0.44 * v).glow(f % 4 === 0 ? pal.glow2 : pal.glow, smooth(0.55, 1, v) * 0.45 * lit),
      })
    }
  }
  m.at()
}

/** WISTERIADRAPE — gnarled canopy vine cascading with luminous waterfall tassels of pendulous blooms. */
export function buildWisteriadrape(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * 0.85 * sLen
  footRoots(ctx, m, H, H * 0.16)
  // Twisted woody trunk arching into an overhead pergola bough
  const trunk = [[0, 0, 0], [H * 0.06, hTot * 0.45, H * 0.04], [H * 0.04, hTot, 0]]
  m.at()
  tube(m, trunk, { sides: 9, keepRoot: true, cap: 'round', radius: t => H * 0.055 * (1.25 - t * 0.5), paint: t => m.root([0, hTot * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.32, 0.5).ink(pal.stemAt(0.2 + t * 0.4)).glow() })
  const arms = 6
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU, L = H * 0.48, end = add(trunk[2], [Math.cos(a) * L, H * 0.08, Math.sin(a) * L])
    m.at()
    tube(m, [trunk[2], lerp(trunk[2], end, 0.5), end], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.026 * (1.1 - t * 0.55), paint: t => m.root(lerp(trunk[2], end, t), UP, false).bind(0.2, 0).flex(0).skin(0.35, 0.5).ink(pal.stemAt(0.3 + t * 0.35)).glow() })
    // 2 cascading luminous wisteria raceme curtains per bough!
    for (let r = 0; r < 2; r++) {
      const p0 = lerp(trunk[2], end, mix(0.45, 0.95, r)), drop = H * rng.range(0.38, 0.58), ph = i * 0.14 + r * 0.2
      m.at().bind(0.2, 0)
      tube(m, [p0, add(p0, [0, -drop, 0])], { sides: 3, cap: 'none', radius: () => H * 0.008, paint: t => m.flex(drop * 0.18, t, ph).skin(0.5, 0.65).ink(pal.stemAt(0.4)).glow() })
      for (let k = 0; k < 8; k++) {
        const t = k / 7, q = add(p0, [0, -drop * t, 0]), br = H * mix(0.055, 0.022, t)
        turned(m, q, DOWN, br, PROFILES.ball, { sides: 5, glass: true, paint: v => m.flex(drop * 0.18, t, ph).skin(0.86, 0.92).ink(pal.discAt(0.25 + t * 0.65)).glow(t > 0.6 ? pal.glow2 : pal.glow, (0.35 + t * 0.6) * lit) })
      }
    }
  }
  m.at()
}

/** CALLALILY — sculptural single furled horn-spathe wrapping a blazing golden spadix candle. */
export function buildCallalily(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(4) + 3
  footRoots(ctx, m, H, H * 0.12)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = H * 0.14 * Math.sqrt(i / n), L = H * sLen * (i === 0 ? 1.0 : rng.range(0.65, 0.94)), ph = i * 0.15
    const top = [Math.cos(a) * (r + H * 0.1), L * 0.74, Math.sin(a) * (r + H * 0.1)]
    m.at()
    const cBase = [Math.cos(a) * r, 0, Math.sin(a) * r]
    tube(m, [cBase, lerp(cBase, top, 0.5), top], { sides: 7, keepRoot: true, cap: 'round', radius: t => H * 0.024 * (1.2 - t * 0.35), paint: t => m.root(lerp(cBase, top, t), UP, false).bind(t * 0.32, ph).flex(0).skin(0.62, 0.78).ink(pal.leafAt(0.2 + t * 0.4)).glow() })
    // Furled spiral horn-spathe!
    const sR = H * 0.18
    m.at(frame(top, norm([Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25])), sR).bind(0.32, ph)
    surface(m, ctx.k(16, 10), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU * 0.92, flare = mix(0.16, 1.05, v ** 1.25), lip = smooth(0.65, 1, v) * Math.sin(u * Math.PI) * 0.48
      return [Math.cos(ang) * flare, v * 1.95 - lip * 0.35, Math.sin(ang) * flare + lip]
    }, { thin: true, paint: (u, v) => m.flex(0.18, v, ph).skin(0.84, 0.92, 0.26).ink(mixc(pal.discAt(0.3), pal.tip, v * 0.7)).glow(pal.glow, (0.2 + v * 0.55) * lit) })
    // Blazing central spadix candle!
    turned(m, [0, 0.0, 0], UP, 0.16, [[0, 0], [0.95, 1.5], [0.85, 7.2], [0, 8.4]], { sides: 6, paint: v => m.flex(0).skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.65 + v * 0.35) * lit) })
  }
  m.at()
}

/** SNAPDRAGON — towering flower spire studded with hinged luminous dragon-mouth blooms. */
export function buildSnapdragon(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), spikes = 4
  footRoots(ctx, m, H, H * 0.12)
  for (let s = 0; s < spikes; s++) {
    const a = s * GOLDEN, r = s === 0 ? 0 : H * 0.12, L = H * sLen * (s === 0 ? 1.0 : rng.range(0.68, 0.92)), ph = s * 0.15
    const top = [Math.cos(a) * (r + H * 0.08), L, Math.sin(a) * (r + H * 0.08)]
    m.at()
    const sBase = [Math.cos(a) * r, 0, Math.sin(a) * r]
    tube(m, [sBase, lerp(sBase, top, 0.5), top], { sides: 6, keepRoot: true, cap: 'point', radius: t => H * 0.02 * (1.2 - t * 0.65), paint: t => m.root(lerp(sBase, top, t), UP, false).bind(t * 0.35, ph).flex(0).skin(0.5, 0.65).ink(pal.leafAt(0.2 + t * 0.45)).glow() })
    for (let k = 0; k < 9; k++) {
      const t = mix(0.32, 0.96, k / 8), q = lerp([Math.cos(a) * r, 0, Math.sin(a) * r], top, t), ba = a + k * GOLDEN
      const dir = norm([Math.cos(ba), 0.25, Math.sin(ba)]), sz = H * mix(0.085, 0.036, k / 8)
      // Upper hood + lower glowing hinged jaw petal
      petalBlade(ctx, m, q, norm(add(dir, [0, 0.45, 0])), sz, sz * 0.65, t * 0.35, ph, { curl: 0.45, glow: 0.72 })
      petalBlade(ctx, m, q, norm(add(dir, [0, -0.25, 0])), sz * 0.9, sz * 0.65, t * 0.35, ph, { curl: -0.35, colA: pal.tip, colB: pal.discAt(0.75), glow: 0.9 })
    }
  }
  m.at()
}

/** FUCHSIADANCER — arching shrub hung with flared ballerina-skirt bells and long glowing stamens. */
export function buildFuchsiadancer(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), arms = 5
  footRoots(ctx, m, H, H * 0.14)
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU + 0.2, L = H * sLen * rng.range(0.68, 1.05), out = [Math.cos(a), 0, Math.sin(a)], ph = i * 0.14
    const pts = [[0, 0, 0], add(mul(out, L * 0.35), [0, L * 0.72, 0]), add(mul(out, L * 0.85), [0, L * 0.68, 0])]
    m.at()
    tube(m, pts, { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.02 * (1.2 - t * 0.55), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.35, ph).flex(0).skin(0.45, 0.6).ink(pal.stemAt(0.25 + t * 0.4)).glow() } })
    for (let k = 0; k < 2; k++) {
      const tk = mix(0.72, 0.98, k), q = lerp(pts[1], pts[2], mix(0.45, 0.96, k)), bR = H * 0.11, pAt = add(q, [0, -bR * 0.35, 0])
      m.at().bind(tk * 0.35, ph)
      tube(m, [q, pAt], { sides: 3, cap: 'none', radius: () => H * 0.007, paint: () => m.flex(0).skin(0.45, 0.6).ink(pal.stemAt(0.4)).glow() })
      // Flared upturned outer sepals + hanging pleated skirt bell + long glowing stamen wand!
      for (let s = 0; s < 4; s++) petalBlade(ctx, m, pAt, norm([Math.cos(s * 1.57 + a), 0.55, Math.sin(s * 1.57 + a)]), bR * 1.4, bR * 0.45, tk * 0.35, ph, { curl: -0.25, colA: pal.discAt(0.7), glow: 0.75 })
      m.at().bind(tk * 0.35, ph)
      turned(m, pAt, DOWN, bR * 0.78, [[0, 0], [0.45, 0.3], [0.95, 1.2], [1, 1.55], [0.65, 1.45], [0, 0.45]], { sides: 9, glass: true, paint: v => m.flex(H * 0.04, v, ph).skin(0.88, 0.94, 0.28).ink(pal.discAt(0.35 + v * 0.55)).glow(pal.glow, (0.3 + v * 0.6) * lit) })
      tube(m, [pAt, add(q, [0, -bR * 2.1, 0])], { sides: 3, cap: 'round', radius: () => bR * 0.06, paint: t => m.flex(H * 0.05, t, ph).skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.5 + t * 0.5) * lit) })
    }
  }
  m.at()
}

/** COLUMBINESPUR — twin-tiered star blossoms shooting 5 curved luminous nectar spurs backward. */
export function buildColumbinespur(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stems = 5
  footRoots(ctx, m, H, H * 0.12)
  for (let i = 0; i < stems; i++) {
    const a = i * GOLDEN, L = H * sLen * rng.range(0.65, 1.05), top = [Math.cos(a) * H * 0.24, L, Math.sin(a) * H * 0.24], ph = i * 0.13
    m.at()
    tube(m, [[0, 0, 0], [Math.cos(a) * H * 0.1, L * 0.55, Math.sin(a) * H * 0.1], top], { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.015 * (1.2 - t * 0.5), paint: t => m.root(lerp([0, 0, 0], top, t), UP, false).bind(t * 0.35, ph).flex(0).skin(0.5, 0.65).ink(pal.leafAt(0.25 + t * 0.4)).glow() })
    const bR = H * 0.16
    for (let k = 0; k < 5; k++) {
      const pa = k / 5 * TAU + a
      // Outer spreading star petal
      petalBlade(ctx, m, top, norm([Math.cos(pa), 0.15, Math.sin(pa)]), bR * 1.35, bR * 0.55, 0.35, ph, { curl: 0.25, glow: 0.72 })
      // Iconic backward-curving glowing columbine nectar spur!
      const sPts = [top, add(top, [Math.cos(pa + 0.62) * bR * 0.45, bR * 0.65, Math.sin(pa + 0.62) * bR * 0.45]), add(top, [Math.cos(pa + 0.62) * bR * 0.25, bR * 1.25, Math.sin(pa + 0.62) * bR * 0.25])]
      m.at().bind(0.35, ph)
      tube(m, sPts, { sides: 4, cap: 'round', radius: t => bR * mix(0.14, 0.04, t), paint: t => m.flex(bR * 0.25, t, ph).skin(0.8, 0.92).ink(pal.tip).glow(pal.glow2, (0.45 + t * 0.55) * lit) })
    }
  }
  m.at()
}

/** FOXGLOVETOWER — towering spire hung with spotted glowing tubular thimble bells. */
export function buildFoxglovetower(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stalkH = H * 0.94 * sLen
  footRoots(ctx, m, H, H * 0.14)
  for (let i = 0; i < 10; i++) petalBlade(ctx, m, [0, H * 0.02, 0], norm([Math.cos(i * GOLDEN), 0.42, Math.sin(i * GOLDEN)]), H * 0.32, H * 0.12, 0.12, i * 0.08, { colA: pal.leafAt(0.22), colB: pal.leafAt(0.55), glow: 0.2 })
  m.at()
  tube(m, [[0, 0, 0], [0, stalkH * 0.5, 0], [0, stalkH, 0]], { sides: 8, keepRoot: true, cap: 'point', radius: t => H * 0.032 * (1.25 - t * 0.72), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.35, 0).flex(0).skin(0.45, 0.6).ink(pal.stemAt(0.2 + t * 0.45)).glow() })
  const bells = ctx.count(16) + 12
  for (let i = 0; i < bells; i++) {
    const t = mix(0.26, 0.95, i / bells), a = i * GOLDEN, p = [0, stalkH * t, 0]
    const dir = norm([Math.cos(a) * 0.85, -0.52, Math.sin(a) * 0.85]), bR = H * mix(0.085, 0.034, i / bells)
    m.at().bind(t * 0.35, 0)
    turned(m, p, dir, bR, [[0, 0], [0.45, 0.25], [0.88, 1.3], [1, 1.9], [0.75, 1.95], [0.3, 0.7], [0, 0.35]], {
      sides: 8, glass: true, paint: v => m.flex(H * 0.04, v, i * 0.06).skin(0.88, 0.92).ink(mixc(pal.discAt(0.35 + v * 0.5), pal.tip, smooth(0.6, 1, v) * 0.6)).glow(pal.glow2, (0.3 + smooth(0.55, 1, v) * 0.7) * lit),
    })
  }
  m.at()
}
