// Families 5-9: Moth orchids (orchidmask), Lilytowers, Veilpoppies, Crownlotuses, Sunwheels.
import { add, clamp, cross, curve, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { tune } from '../core/color.js'
import { PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { ORGANS } from './organs.js'
import {
  aroundFrame, atPath, basalFoliage, cleanPath, clearOf, dressCalyx, faceFrame,
  fanVein, foot, groundRoots, holdPivot, iridColor, mixc,
  safeFrame, sculptPetal, sculptStalk, stamen, stemLeaf, tint, UP,
} from './blooms2.js'

// ===========================================================================
// 5. MOTH ORCHIDS (orchidmask) — moth wings & faces, lit lips, trailing spurs
// ===========================================================================

function orchidOptions(rng, ctx) {
  const pal = ctx.pal, g = ctx.g
  return {
    wingSpan: rng.range(0.95, 1.25),
    tailLen: clamp(g.tails ?? rng.range(1.1, 2.0), 0.7, 2.3),
    spurLen: clamp(g.spurs ?? rng.range(1.3, 2.3), 0.8, 2.6),
    twinSpurs: rng.chance(0.45),
    eyespot: rng.chance(0.85),
    lipFringe: rng.chance(0.55),
    wingRuffle: rng.range(0.06, 0.2),
    lipColor: rng.chance(0.5) ? pal.glow2 : pal.glow,
    spotColor: tune(pal.disc, -0.35, 1.4),
    seed: rng.range(0, 99),
  }
}

/** One moth orchid of radius R on faceFrame f (looking out along +y, dorsal brow toward +z). */
export function orchidMaskHead(ctx, m, f, R, o, { open = 1, phase = 0, res = 1 } = {}) {
  const { rng, pal, lit, height: H } = ctx
  const nu = Math.max(5, Math.round(9 * res)), nv = Math.max(7, Math.round(12 * res))
  holdPivot(m, f.o, f.y, () => {
    // Ovary swelling behind the flower clasping the pedicel.
    m.at(f, R * 0.08)
    turned(m, [0, -1.6, 0], UP, 1, [[0, 0], [0.7, 0.4], [1.1, 1.2], [0.85, 2.1], [0, 2.4]], {
      sides: ctx.sides(8),
      paint: v => m.flex(0).skin(0.4, 0.55).ink(mixc(pal.stemAt(0.85), pal.backAt(0.3), v), 0.6 + 0.4 * v).glow(),
    })
    m.at()

    if (open < 0.35) {
      // Closed winged moth bud.
      const budSh = { width: 0.46, at: 0.45, tip: 'point', cup: 1.35, reflex: -0.3, twist: 0.25 }
      for (let i = 0; i < 3; i++) {
        sculptPetal(ctx, m, aroundFrame(f, i / 3 * TAU + Math.PI / 2, 0.22 + open * 0.4, R * 0.05, 0), R * 0.65, budSh, {
          phase: phase + i / 3, sway: 0.05, nu: 5, nv: 7,
          paint: (s, y) => m.skin(0.65, 0.45).ink(mixc(pal.leafAt(0.35), pal.backAt(0.55), smooth(0.2, 0.9, y)), 0.55 + 0.45 * y).glow(pal.glow, smooth(0.75, 1, y) * 0.25 * lit),
        })
      }
      return
    }

    // 1. Dorsal hood-sepal curving forward like a crowned brow.
    const hoodSh = { width: 0.34, at: 0.52, tip: 'point', cup: 0.55, reflex: 0.15, curl: -0.55, keel: 0.5, ruffle: o.wingRuffle * 0.6, waves: 4 }
    sculptPetal(ctx, m, aroundFrame(f, Math.PI * 0.5, 1.22, R * 0.04, R * 0.02), R * 0.88, hoodSh, {
      phase, sway: 0.08, nu, nv,
      paint: (s, y) => {
        const vn = fanVein(s, y, 5), mid = 1 - smooth(0, 0.18, Math.abs(s))
        const c = mixc(pal.discAt(clamp(0.18 + y * 0.72)), pal.rim, vn * 0.35 + mid * 0.2)
        m.skin(0.78, 0.45, 0.2).ink(c, 0.55 + 0.45 * y).glow(pal.glow, clamp((1 - y) ** 2 * 0.35 + mid * 0.22) * lit)
      },
    })

    // 2. Paired wide moth forewings with luminous ocellus eyespots.
    const foreSh = { width: 0.58, at: 0.62, tip: 'round', cup: 0.16, reflex: 0.18, swirl: 0.28, ruffle: o.wingRuffle, waves: 4, keel: 0.2 }
    for (const sg of [1, -1]) {
      const a = sg > 0 ? 0.14 : Math.PI - 0.14
      sculptPetal(ctx, m, aroundFrame(f, a, 1.48, R * 0.05, R * 0.03), R * o.wingSpan, foreSh, {
        phase: (phase + 0.15 * sg + 1) % 1, sway: 0.11, mirror: sg, nu: Math.max(6, Math.round(10 * res)), nv,
        paint: (s, y) => {
          const vn = fanVein(s, y, 6), edge = smooth(0.84, 1, Math.max(Math.abs(s), y))
          const dSpot = Math.hypot((s - sg * 0.08) * 1.15, (y - 0.56) * 1.45)
          const eyeRing = o.eyespot ? smooth(0.32, 0.22, dSpot) * smooth(0.08, 0.18, dSpot) : 0
          const eyeCore = o.eyespot ? 1 - smooth(0.09, 0.16, dSpot) : 0
          let c = mixc(pal.discAt(clamp(0.15 + y * 0.78)), pal.rim, vn * 0.3 + edge * 0.35)
          c = mixc(c, o.spotColor, eyeRing * 0.85)
          c = mixc(c, pal.tip, eyeCore * 0.9)
          const g = clamp(eyeCore * 0.88 + edge * 0.32 + (1 - smooth(0, 0.32, y)) * 0.35) * lit
          m.skin(0.82, 0.48, 0.28).ink(c, 0.55 + 0.45 * y).glow(eyeCore > 0.3 ? pal.glow2 : pal.glow, g)
        },
      })
    }

    // 3. Paired swallowtail hindwings tapering into graceful curving tails.
    const hindSh = { width: 0.26, at: 0.36, tip: 'acute', cup: 0.25, reflex: 0.35, curl: 0.75, swirl: -0.15, twist: 0.45, keel: 0.45 }
    for (const sg of [1, -1]) {
      const a = -Math.PI * 0.5 + sg * 0.62
      sculptPetal(ctx, m, aroundFrame(f, a, 1.42, R * 0.04, -R * 0.02), R * o.tailLen * 0.85, hindSh, {
        phase: (phase + 0.3 * sg + 1) % 1, sway: 0.14, mirror: sg, nu: Math.max(4, Math.round(6 * res)), nv,
        paint: (s, y) => {
          const vn = fanVein(s, y, 3), tipG = smooth(0.68, 1, y)
          const c = mixc(pal.backAt(clamp(0.2 + y * 0.75)), pal.rim, vn * 0.3 + tipG * 0.45)
          m.skin(0.76, 0.5, 0.25).ink(c, 0.55 + 0.45 * y).glow(pal.glow, clamp(tipG * 0.55 + (1 - y) ** 3 * 0.25) * lit)
        },
      })
    }

    // 4. Blazing sculpted labellum lip (landing face) with raised glowing calli & twin curling moth-antennae.
    const lipSh = { width: 0.56, at: 0.62, tip: 'notch', notch: 0.16, cup: 0.92, cupEnd: -0.05, reflex: 0.52, curl: 0.35, ruffle: o.lipFringe ? 0.26 : 0.12, waves: 6, keel: 0.15 }
    const lipAt = sculptPetal(ctx, m, aroundFrame(f, -Math.PI * 0.5, 1.02, R * 0.05, -R * 0.02), R * 1.08, lipSh, {
      phase: (phase + 0.5) % 1, sway: 0.09, nu: Math.max(6, Math.round(10 * res)), nv: Math.max(8, Math.round(12 * res)),
      paint: (s, y) => {
        const q = Math.abs(s), guide = Math.exp(-(((q - 0.22) / 0.07) ** 2)) * (1 - y * 0.5) + Math.exp(-((q / 0.06) ** 2))
        const throat = 1 - smooth(0, 0.48, y), edge = smooth(0.8, 1, Math.max(q, y))
        let c = mixc(pal.throat, pal.discAt(clamp(0.25 + y * 0.65)), smooth(0.15, 0.82, y))
        c = mixc(c, pal.tip, clamp(guide * 0.5 + throat * 0.35))
        m.skin(0.85, 0.65, 0.3).ink(c, 0.55 + 0.45 * y).glow(o.lipColor, clamp(throat * 0.92 + guide * 0.6 + edge * 0.45) * lit)
      },
    })
    // Twin curved moth-antennae cirri sweeping from the lip jaw, sharing its sway at the base.
    for (const sg of [1, -1]) {
      const p0 = lipAt(0.5 + sg * 0.14, 0.68), outA = norm(add(mul(f.x, sg * 0.85), add(mul(f.y, 0.55), mul(f.z, -0.35))))
      const Lc = R * 0.58, pts = []
      let p = p0, d = outA
      for (let j = 0; j <= 7; j++) { const t = j / 7; pts.push(p); p = mad(p, d, Lc / 7); d = norm(rotate(d, f.z, sg * 0.28 * (0.4 + t))) }
      m.at()
      tube(m, cleanPath(pts), {
        keepRoot: true, sides: 4, cap: 'none', radius: t => R * 0.015 * (1.2 - 0.6 * t),
        paint: t => m.flex(R * 1.08 * 0.09, mix(0.68, 1, t), (phase + 0.5) % 1).skin(0.7, 0.85).ink(pal.threadAt(t)).glow(pal.glow2, (0.35 + 0.6 * t) * lit),
      })
      const tip = pts[7], td = norm(sub(tip, pts[6]))
      turned(m, mad(tip, td, -R * 0.014), td, R * 0.025, PROFILES.club, {
        sides: 5, paint: () => m.flex(R * 1.08 * 0.09, 1, (phase + 0.5) % 1).skin(0.7, 0.95).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
      })
    }

    // 5. Sculpted column-face arching over the lit throat with twin glowing anther-eyes.
    const c0 = mad(f.o, f.z, R * 0.05), cPts = []
    let cp = c0, cd = norm(add(mul(f.y, 0.88), mul(f.z, 0.38)))
    for (let j = 0; j <= 6; j++) { cPts.push(cp); cp = mad(cp, cd, R * 0.34 / 6); cd = norm(add(cd, mul(f.z, -0.18))) }
    m.at()
    tube(m, cleanPath(cPts), {
      keepRoot: true, sides: ctx.sides(8), cap: 'round', radius: t => R * mix(0.085, 0.058, t) * (1 + 0.38 * smooth(0.65, 1, t)),
      paint: t => m.flex(0).skin(0.55, 0.72, 0.2).ink(mixc(pal.throat, pal.rim, t), 0.65 + 0.35 * t).glow(pal.glow, (0.25 + 0.5 * t) * lit),
    })
    for (const sg of [-1, 1]) {
      const ep = add(cPts[5], add(mul(f.x, sg * R * 0.065), mul(f.z, R * 0.03)))
      turned(m, ep, f.y, R * 0.032, PROFILES.ball, {
        sides: 6, paint: () => m.flex(0).skin(0.35, 0.95, 0.4).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
      })
    }

    // 6. Long graceful trailing nectar spurs sweeping downward behind the throat, glowing with nectar at the tip!
    const room = Math.max(0.15, f.o[1] - H * 0.05)
    const spurL = Math.min(R * o.spurLen, room * 0.95)
    if (spurL > R * 0.35) {
      const countS = o.twinSpurs ? 2 : 1
      for (let k = 0; k < countS; k++) {
        const sg = countS === 1 ? 0 : k === 0 ? 1 : -1
        const sPts = [], steps = ctx.k(12, 6)
        let sp = add(mad(f.o, f.z, -R * 0.04), mul(f.x, sg * R * 0.03))
        let sd = norm(add(mul(f.y, -0.45), add(mul(f.z, -0.75), mul(f.x, sg * 0.35))))
        for (let j = 0; j <= steps; j++) {
          const t = j / steps
          sPts.push(sp)
          sp = mad(sp, sd, spurL / steps)
          sd = steer(sd, norm([sd[0] * 0.25, -1, sd[2] * 0.25]), 0.22 * (0.4 + t))
          if (sp[1] < H * 0.06) sd = steer(sd, norm([sd[0] || f.x[0], 0.08, sd[2] || f.x[2]]), 0.5)
          if (sp[1] < H * 0.035) sp = [sp[0], H * 0.035, sp[2]]
        }
        const cleanSp = cleanPath(sPts)
        m.at()
        tube(m, cleanSp, {
          keepRoot: true, sides: ctx.sides(6), cap: 'round',
          radius: t => R * mix(0.055, 0.014, t ** 0.72) * (1 + 0.55 * smooth(0.84, 1, t)),
          paint: t => m.flex(spurL * 0.16, t, phase).skin(0.75, 0.7, 0.2).ink(mixc(pal.backAt(0.4), pal.tip, smooth(0.65, 1, t)), 0.65 + 0.35 * t)
            .glow(pal.glow2, smooth(0.55, 1, t) ** 1.6 * 0.95 * lit),
        })
        const spEnd = cleanSp.at(-1), spDir = norm(sub(spEnd, cleanSp[Math.max(0, cleanSp.length - 2)]))
        turned(m, mad(spEnd, spDir, -R * 0.015), spDir, R * 0.028, PROFILES.drop, {
          sides: 6, paint: v => m.flex(spurL * 0.16, 1, phase).skin(0.65, 1, 0.45).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * v) * lit),
        })
      }
    }
  })
  m.at()
}

/** Glossy swollen orchid pseudobulbs + paired leathery leaves + creeping silver aerial roots at the foot. */
function orchidBase(ctx, m, H, r0) {
  const { rng, pal } = ctx, nb = rng.int(2, 3), a0 = rng.range(0, TAU)
  m.at().bind(0, 0).flex(0).glow()
  for (let i = 0; i < nb; i++) {
    const a = a0 + i / nb * TAU, off = i ? H * 0.035 : 0, br = Math.max(r0 * 2.8, H * 0.028) * (i ? 0.78 : 1)
    const p = [Math.cos(a) * off, -br * 0.2, Math.sin(a) * off]
    turned(m, p, norm([Math.cos(a) * 0.15, 1, Math.sin(a) * 0.15]), br, [[0, 0], [0.7, 0.3], [1.05, 1.1], [0.88, 2.0], [0.42, 2.7], [0, 3.0]], {
      sides: ctx.sides(10), section: t => 1 + 0.06 * Math.cos(t * 7),
      paint: v => m.root(p, UP, false).skin(0.32, 0.78, 0.12).ink(mixc(pal.stemAt(0.15 + v * 0.4), pal.leafAt(0.35), 0.5), 0.6 + 0.4 * v).glow(),
    })
  }
  basalFoliage(ctx, m, [0, 0, 0], { n: rng.int(4, 6), len: H * rng.range(0.28, 0.4), width: 0.26, tilt: 1.08, kind: 'spoon', gloss: 0.78, r0: r0 * 0.9 })
  // Silver-green aerial orchid roots arching over the soil.
  const silver = mixc(pal.stemAt(0.25), [0.58, 0.64, 0.6], 0.5)
  for (let i = 0, nr = rng.int(4, 7); i < nr; i++) {
    const a = a0 + i * GOLDEN, L = H * rng.range(0.16, 0.3), w = Math.max(r0 * 0.55, H * 0.005), pts = []
    let p = [Math.cos(a) * H * 0.014, H * 0.024, Math.sin(a) * H * 0.014], d = norm([Math.cos(a), -0.35, Math.sin(a)])
    for (let j = 0; j <= 10; j++) {
      pts.push([p[0], Math.max(w * 0.85, p[1]), p[2]])
      p = mad(p, d, L / 10); d = norm(rotate([d[0], d[1] * 0.4, d[2]], UP, rng.range(-0.35, 0.35)))
    }
    tube(m, cleanPath(pts), {
      keepRoot: true, sides: 6, cap: 'round', radius: t => w * (1 - 0.3 * t),
      paint: t => m.root([pts[Math.round(t * 10)][0], 0, pts[Math.round(t * 10)][2]], UP, false).skin(0.3, 0.55).ink(mixc(silver, pal.leafAt(0.7), smooth(0.8, 1, t)), 0.7 + 0.3 * t).glow(),
    })
  }
}

export function buildOrchidmask(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cascade: 3, twin_flight: 2.6, emperor: 2.4, branching: 2.2 }))
  const o = ctx.once('orchidmask', r => orchidOptions(r, ctx))
  const r0 = clamp(H * g.girth, H * 0.006, H * 0.016), a0 = rng.range(0, TAU), sz = clamp(g.tipSize ?? 1, 0.8, 1.3)
  orchidBase(ctx, m, H, r0)

  const addSpike = (az, hFrac, reachFrac, nBlooms, Rbase, res) => {
    const X = [Math.cos(az), 0, Math.sin(az)], Z = [-X[2], 0, X[0]]
    const h = H * hFrac, reach = H * reachFrac
    const pts = curve([[0, 0, 0], add(mul(X, reach * 0.14), [0, h * 0.52, 0]), add(mul(X, reach * 0.58), [0, h, 0]), add(mul(X, reach * 1.05), [0, h * 0.82, 0]), add(mul(X, reach * 1.24), [0, h * 0.52, 0])], ctx.k(28, 12))
    const st = sculptStalk(ctx, m, pts, r0 * 1.15, r0 * 0.42, { f0: 0, f1: 0.48, ph: az / TAU, ribs: 5, dark: 0.8 })
    const total = nBlooms + 2
    for (let i = 0; i < total; i++) {
      const u = i / Math.max(1, total - 1), t = mix(0.36, 0.98, u), s = atPath(st.pts, t)
      const isBud = i >= nBlooms, sg = i % 2 ? 1 : -1
      const R = Rbase * mix(1.04, 0.68, u) * (isBud ? 0.58 : 1)
      const faceD = norm(add(mul(Z, sg * 0.78), add(mul(X, 0.48), [0, -0.1, 0])))
      const pedEnd = add(s.p, mul(norm(add(faceD, [0, -0.2, 0])), R * 0.52))
      if (pedEnd[1] < H * 0.14) continue
      sculptStalk(ctx, m, [s.p, lerp(s.p, pedEnd, 0.5), pedEnd], r0 * 0.45, r0 * 0.35, { f0: t * 0.48, f1: t * 0.48 + 0.03, ph: az / TAU, flare: 0, sides: 5, inside: r0 * 0.6 })
      m.bind(t * 0.48 + 0.03, az / TAU)
      orchidMaskHead(ctx.fork(`om${Math.round(az * 9)}_${i}`), m, faceFrame(pedEnd, faceD), R, o, { open: isBud ? 0.2 : 1, phase: (az / TAU + i * 0.13) % 1, res })
    }
  }

  if (plan === 'emperor') {
    // 1-2 colossal imperial moth orchids perched on stout gracefully bowed stems.
    const k = rng.int(1, 2)
    for (let i = 0; i < k; i++) {
      const a = a0 + i * 2.6, R = H * (i === 0 ? 0.29 : 0.2) * sz
      const h = H * (i === 0 ? 0.78 : 0.54), sp = H * (i === 0 ? 0.12 : 0.28)
      const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
      const faceD = norm([Math.cos(a) * 0.85, 0.42, Math.sin(a) * 0.85])
      const pts = curve([[0, 0, 0], [top[0] * 0.35, h * 0.5, top[2] * 0.35], mad(top, faceD, -R * 0.28), top], ctx.k(20, 8))
      sculptStalk(ctx, m, pts, r0 * 1.4, r0 * 0.65, { f0: 0, f1: 0.38, ph: a / TAU, dark: 0.78 })
      m.bind(0.38, a / TAU)
      orchidMaskHead(ctx.fork('emp' + i), m, faceFrame(top, faceD), R, { ...o, wingSpan: o.wingSpan * 1.15, twinSpurs: true }, { open: 1, phase: a / TAU, res: 1 })
    }
  } else if (plan === 'twin_flight') {
    const nb = clamp(Math.round((g.flowers ?? 6) * 0.65), 3, 5)
    addSpike(a0, 0.9, 0.36 * mix(0.8, 1.2, g.spread), nb, H * 0.135 * sz, 0.72)
    addSpike(a0 + Math.PI + rng.range(-0.35, 0.35), 0.78, 0.34 * mix(0.8, 1.2, g.spread), Math.max(3, nb - 1), H * 0.12 * sz, 0.7)
  } else if (plan === 'branching') {
    const nb = clamp(Math.round((g.flowers ?? 6) * 0.55), 3, 4)
    for (let i = 0; i < 3; i++) addSpike(a0 + i / 3 * TAU + rng.range(-0.2, 0.2), mix(0.92, 0.68, i / 2), mix(0.28, 0.38, i / 2), nb, H * mix(0.125, 0.1, i / 2) * sz, 0.62)
  } else {
    // Cascade: one sweeping master orchid spray of 5-7 moth blooms + trailing buds.
    const nb = clamp(Math.round(g.flowers ?? 6), 4, 7)
    addSpike(a0, 0.92, 0.42 * mix(0.8, 1.2, g.spread), nb, H * 0.155 * sz, 0.85)
  }
  m.at()
}

ORGANS.orchidmask = (ctx, m, f, R) => orchidMaskHead(ctx, m, faceFrame(f.o, f.y), R * 1.05, ctx.once('orchidmask', r => orchidOptions(r, ctx)), { phase: ctx.rng.next(), res: 0.8 })

// ===========================================================================
// 6. LILYTOWERS — tall stacks of upward-opening trumpet lilies tier on tier
// ===========================================================================

function lilyOptions(rng, ctx) {
  const pal = ctx.pal, g = ctx.g
  return {
    tiers: clamp(Math.round(g.tiers ?? rng.int(4, 6)), 3, 6),
    perTier: clamp(Math.round(g.arms ?? rng.int(3, 5)), 3, 6),
    flare: rng.range(0.55, 1.1),
    curl: rng.range(0.55, 1.45),
    ruffle: rng.chance(0.6) ? rng.range(0.08, 0.22) : 0,
    spots: rng.chance(0.7),
    spotColor: tune(pal.disc, -0.35, 1.4),
    throatGlow: rng.range(0.65, 1),
    seed: rng.range(0, 99),
  }
}

/** One upward-opening 6-tepaled trumpet lily of length R on frame f (grows along +y). */
export function trumpetLilyHead(ctx, m, f, R, o, { open = 1, phase = 0, res = 1 } = {}) {
  const { rng, pal, lit } = ctx
  const nu = Math.max(4, Math.round(6 * res)), nv = Math.max(6, Math.round(10 * res))
  holdPivot(m, f.o, f.y, () => {
    // Solid fleshy receptacle + glowing ovary floor inside the trumpet throat (anchors pedicel, tepals, stamens and style cleanly!).
    m.at(f, R)
    turned(m, [0, -0.07, 0], UP, 0.095, [[0, 0], [0.52, 0.25], [0.92, 0.95], [1.02, 1.8], [0.75, 2.5], [0, 2.75]], {
      sides: ctx.sides(10), section: a => 1 + 0.06 * Math.cos(a * 6),
      paint: v => m.flex(0).skin(0.55, 0.65, 0.15)
        .ink(mixc(pal.leafAt(0.4), pal.throat, smooth(0.35, 1, v)), 0.6 + 0.4 * v)
        .glow(pal.glow, smooth(0.5, 1, v) * 0.65 * o.throatGlow * open * lit),
    })
    // Fluted glowing trumpet throat tube swallowing the receptacle.
    surface(m, ctx.sides(12), ctx.k(6, 4), (u, v) => {
      const a = u * TAU, r = mix(0.032, 0.16 * mix(0.55, 1, open), v ** 1.3) * (1 + 0.08 * Math.cos(a * 6))
      return [Math.cos(a) * r, -0.06 + v * 0.37, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v) => m.flex(0).skin(0.75, 0.55, 0.15)
        .ink(mixc(pal.leafAt(0.45), pal.discAt(0.15 + v * 0.35), smooth(0.15, 0.9, v)), 0.6 + 0.4 * v)
        .glow(pal.glow, smooth(0.25, 1, v) * 0.55 * o.throatGlow * open * lit),
    })
    m.at()

    // 6 real trumpet tepals (3 outer + 3 broader ruffled inner), joined around the trumpet throat and flaring/recurving at the mouth.
    for (let i = 0; i < 6; i++) {
      const inner = i % 2 === 1, a = i / 6 * TAU + phase * 3
      const tilt = mix(0.1, (inner ? 0.58 : 0.72) * (0.7 + 0.3 * o.flare), open)
      const sh = {
        width: inner ? 0.36 : 0.28, at: 0.52, tip: 'point', claw: 0.1, clawLen: 0.12,
        cup: mix(1.05, inner ? 0.52 : 0.42, open), cupEnd: mix(0.85, -0.15, open),
        reflex: mix(-0.18, 0.45 + o.flare * 0.45, open),
        curl: open > 0.4 ? o.curl * open : -0.15,
        ruffle: inner ? o.ruffle * open : o.ruffle * 0.35 * open, waves: 5, keel: inner ? 0.3 : 0.55,
      }
      sculptPetal(ctx, m, aroundFrame(f, a, tilt, R * 0.1, R * 0.24), R * (inner ? 0.88 : 0.94), sh, {
        phase: (phase + i / 6) % 1, sway: 0.09, nu, nv,
        paint: (s, y, p) => {
          const vn = fanVein(s, y, 4), q = Math.abs(s)
          const throat = (1 - smooth(0, 0.46, y)) ** 1.6
          const mid = Math.exp(-((q / 0.1) ** 2)) * (1 - y * 0.35)
          let c = mixc(pal.throat, pal.discAt(clamp(0.18 + y * 0.76)), smooth(0.08, 0.72, y))
          c = mixc(c, pal.rim, vn * 0.25 + smooth(0.82, 1, Math.max(q, y)) * 0.3)
          if (o.spots && open > 0.5 && y > 0.12 && y < 0.56) {
            const w = m.world(p), [d] = cells(w[0] / R * 12 + o.seed, w[1] / R * 12, w[2] / R * 12)
            c = mixc(c, o.spotColor, (1 - smooth(0.18, 0.3, d)) * smooth(0.12, 0.24, y) * (1 - smooth(0.45, 0.58, y)) * 0.75)
          }
          const g = clamp(throat * o.throatGlow + mid * 0.32 * open) * lit
          m.skin(0.84, 0.46, 0.18).ink(c, 0.48 + 0.52 * y).glow(throat > 0.4 ? pal.glow : pal.glow2, g)
        },
      })
    }

    // 6 graceful upturned lily stamens + central 3-lobed glowing stigma rooted firmly inside the ovary floor.
    if (open > 0.5) {
      const origin = mad(f.o, f.y, R * 0.14)
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) / 6 * TAU + phase * 3, q = aroundFrame({ ...f, o: origin }, a, 0.24, R * 0.036, 0)
        stamen(ctx, m, q.o, q.y, R * 0.85 * rng.range(0.92, 1.06), {
          r: R * 0.013, steps: 6, droop: 0.05, curl: -0.35, axis: q.x,
          antherScale: 3.1, antherKind: 'anther', phase: (phase + i / 6) % 1, sway: 0.12, antherGlow: 0.95,
        })
      }
      const sty = stamen(ctx, m, origin, f.y, R * 0.98, {
        r: R * 0.016, steps: 6, droop: 0, curl: 0, antherScale: 2.2, antherKind: 'ball',
        phase, sway: 0.08, filGlow: 0.4, antherGlow: 1,
      })
      // 3-lobed glowing stigma pads.
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU, q = aroundFrame(safeFrame(sty.end, sty.dir), a, 1.0, 0, 0)
        turned(m, q.o, q.y, R * 0.028, PROFILES.bead, {
          sides: 5, paint: () => m.flex(R * 0.98 * 0.08, 1, phase).skin(0.65, 0.9).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
        })
      }
    }
  })
  m.at()
}

/** Populate one lily tower stalk with stacked vertical whorls of upward-opening trumpet lilies + whorled leaves + apical buds. */
function populateLilyTower(ctx, m, st, r0, Rbase, o, { tiers = o.tiers, perTier = o.perTier, startT = 0.28, res = 0.78 } = {}) {
  const { rng, height: H } = ctx, a0 = rng.range(0, TAU), fMin = st.f0 ?? 0, fMax = st.bind[0]
  // Whorled lance leaves below and between the lower lily tiers.
  for (let w = 0; w < 3; w++) {
    const t = mix(0.1, startT + 0.12, w / 2), s = atPath(st.pts, t), nl = rng.int(4, 6), fl = mix(fMin, fMax, t)
    for (let i = 0; i < nl; i++) {
      const a = a0 + w * 0.6 + i / nl * TAU, out = [Math.cos(a), 0, Math.sin(a)]
      stemLeaf(ctx, m, { p: s.p, dir: s.d, r: r0 * mix(1.1, 0.6, t), flex: fl, phase: st.bind[1] }, out, H * mix(0.18, 0.11, w / 2), { width: 0.16, up: 0.4, reflex: 0.55, gloss: 0.65 })
    }
  }
  // Stacked vertical whorls of upward-opening trumpet lilies!
  for (let j = 0; j < tiers; j++) {
    const u = tiers > 1 ? j / (tiers - 1) : 0.5, t = mix(startT, 0.94, u), s = atPath(st.pts, t), fl = mix(fMin, fMax, t)
    const count = Math.max(2, Math.round(mix(perTier, Math.max(2, perTier - 2), u * 0.75)))
    const R = Rbase * mix(1.05, 0.62, u)
    const isTop = j === tiers - 1 && tiers >= 4
    for (let i = 0; i < count; i++) {
      const a = a0 + j * 0.58 + i / count * TAU + rng.range(-0.08, 0.08), out = [Math.cos(a), 0, Math.sin(a)]
      const pedL = R * mix(0.55, 0.34, u)
      const pedMid = add(s.p, add(mul(out, pedL * 0.6), [0, pedL * 0.22, 0]))
      const pedEnd = add(s.p, add(mul(out, pedL), [0, pedL * 0.62, 0]))
      // Upturned trumpet direction: opens upward and outward (35°-60° off vertical) so every tier crowns the one below!
      const dir = norm(add(mul(out, mix(0.92, 0.55, u)), [0, mix(0.72, 1.05, u), 0]))
      sculptStalk(ctx, m, [s.p, pedMid, pedEnd], r0 * 0.42, r0 * 0.32, { f0: fl, f1: fl + 0.03, ph: st.bind[1], flare: 0, sides: 5, inside: r0 * 0.6 })
      m.bind(fl + 0.03, st.bind[1])
      trumpetLilyHead(ctx.fork(`lt${j}_${i}`), m, safeFrame(pedEnd, dir, UP), R * rng.range(0.94, 1.06), o, { open: isTop ? 0.28 : mix(1, 0.78, u), phase: a / TAU, res })
    }
  }
  // Crown apical bud right on the tower tip.
  m.bind(fMax, st.bind[1])
  trumpetLilyHead(ctx.fork('apex'), m, safeFrame(st.top, st.dir), Rbase * 0.5, o, { open: 0.18, phase: 0, res: 0.6 })
}

export function buildLilytower(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ pagoda: 3, candelabra: 2.6, grove: 2.4, spiral_column: 2.4 }))
  const o = ctx.once('lilytower', r => lilyOptions(r, ctx))
  const r0 = clamp(H * g.girth, H * 0.01, H * 0.026), a0 = rng.range(0, TAU), sz = clamp(g.tipSize ?? 1, 0.8, 1.28)
  groundRoots(ctx, m, foot(r0 * 0.9))
  basalFoliage(ctx, m, [0, 0, 0], { n: 8, len: H * 0.24, width: 0.16, tilt: 0.92, kind: 'lance', gloss: 0.68, r0: r0 * 1.4 })

  if (plan === 'pagoda') {
    const lean = [Math.cos(a0) * H * 0.05, 0, Math.sin(a0) * H * 0.05]
    const st = sculptStalk(ctx, m, curve([[0, 0, 0], [lean[0] * 0.4, H * 0.45, lean[2] * 0.4], [lean[0], H * 0.92, lean[2]]], ctx.k(26, 12)), r0 * 1.35, r0 * 0.42, { f0: 0, f1: 0.42, ph: 0.1, ribs: 8, dark: 0.78 })
    populateLilyTower(ctx, m, st, r0, H * 0.165 * sz, o, { tiers: clamp(o.tiers, 4, 6), perTier: clamp(o.perTier, 3, 5), startT: 0.3, res: 0.76 })
  } else if (plan === 'candelabra') {
    const main = sculptStalk(ctx, m, curve([[0, 0, 0], [0, H * 0.48, 0], [Math.cos(a0) * H * 0.03, H * 0.94, Math.sin(a0) * H * 0.03]], ctx.k(24, 10)), r0 * 1.45, r0 * 0.42, { f0: 0, f1: 0.42, ph: 0.1, ribs: 8, dark: 0.76 })
    populateLilyTower(ctx.fork('main'), m, main, r0, H * 0.145 * sz, o, { tiers: 4, perTier: 3, startT: 0.44, res: 0.68 })
    const branches = rng.int(2, 3)
    for (let i = 0; i < branches; i++) {
      const a = a0 + i / branches * TAU + 0.5, out = [Math.cos(a), 0, Math.sin(a)], bt = 0.28 + i * 0.06, q = atPath(main.pts, bt)
      const reach = H * rng.range(0.22, 0.32), top = add(q.p, add(mul(out, reach), [0, H * rng.range(0.42, 0.52), 0]))
      const bSt = sculptStalk(ctx, m, curve([q.p, add(q.p, add(mul(out, reach * 0.8), [0, H * 0.12, 0])), add(q.p, add(mul(out, reach), [0, H * 0.3, 0])), top], ctx.k(16, 7)), r0 * 0.85, r0 * 0.36, { f0: bt * 0.42, f1: 0.44, ph: 0.1, flare: 0.1, inside: r0 * 1.1 })
      populateLilyTower(ctx.fork('br' + i), m, bSt, r0 * 0.75, H * 0.115 * sz, o, { tiers: 2, perTier: 3, startT: 0.48, res: 0.6 })
    }
  } else if (plan === 'grove') {
    const k = rng.int(3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), h = H * (i === 0 ? 0.94 : rng.range(0.62, 0.8))
      const sp = i === 0 ? 0 : H * rng.range(0.14, 0.24)
      const st = sculptStalk(ctx, m, curve([[Math.cos(a) * sp * 0.3, 0, Math.sin(a) * sp * 0.3], [Math.cos(a) * sp * 0.85, h * 0.5, Math.sin(a) * sp * 0.85], [Math.cos(a) * sp, h, Math.sin(a) * sp]], ctx.k(20, 9)), r0 * (i === 0 ? 1.15 : 0.85), r0 * 0.36, { f0: 0, f1: 0.44, ph: a / TAU, ribs: 7, dark: 0.78 })
      populateLilyTower(ctx.fork('gr' + i), m, st, r0 * 0.85, H * (i === 0 ? 0.135 : 0.11) * sz, o, { tiers: i === 0 ? 4 : 3, perTier: 3, startT: 0.36, res: 0.62 })
    }
  } else {
    // Spiral column: continuous golden-angle staircase of huge upward trumpet lilies climbing one curved column.
    const st = sculptStalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.07, H * 0.45, Math.sin(a0) * H * 0.07], [Math.cos(a0 + 0.5) * H * 0.04, H * 0.94, Math.sin(a0 + 0.5) * H * 0.04]], ctx.k(28, 12)), r0 * 1.4, r0 * 0.44, { f0: 0, f1: 0.44, ph: 0.15, ribs: 8, dark: 0.78 })
    const n = clamp(Math.round(o.tiers * 3.2), 11, 17)
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1), t = mix(0.24, 0.96, u), s = atPath(st.pts, t), a = a0 + i * GOLDEN
      const out = [Math.cos(a), 0, Math.sin(a)], R = H * mix(0.185, 0.1, u) * sz, pedL = R * 0.48
      const pedEnd = add(s.p, add(mul(out, pedL), [0, pedL * 0.55, 0]))
      const dir = norm(add(mul(out, mix(0.85, 0.45, u)), [0, mix(0.8, 1.1, u), 0]))
      sculptStalk(ctx, m, [s.p, lerp(s.p, pedEnd, 0.5), pedEnd], r0 * 0.42, r0 * 0.32, { f0: t * 0.44, f1: t * 0.44 + 0.03, ph: 0.15, flare: 0, sides: 5, inside: r0 * 0.6 })
      m.bind(t * 0.44 + 0.03, 0.15)
      trumpetLilyHead(ctx.fork('sc' + i), m, safeFrame(pedEnd, dir, UP), R, o, { open: u > 0.85 ? 0.25 : mix(1, 0.75, u), phase: a / TAU, res: 0.7 })
    }
  }
  m.at()
}

ORGANS.lilytower = (ctx, m, f, R) => trumpetLilyHead(ctx, m, f, R * 1.15, ctx.once('lilytower', r => lilyOptions(r, ctx)), { phase: ctx.rng.next(), res: 0.85 })

// ===========================================================================
// 7. VEILPOPPIES — crumpled silk thin-film petals, dark velvet crown of stamens
// ===========================================================================

function poppyOptions(rng, ctx) {
  const g = ctx.g, pal = ctx.pal
  return {
    layers: rng.weighted({ 2: 4, 3: 3 }),
    perLayer: rng.pick([4, 5, 6]),
    crinkle: clamp(g.crinkle ?? rng.range(0.75, 1.35), 0.45, 1.5),
    ruffle: rng.range(0.22, 0.42),
    stamens: clamp(Math.round(g.stamens ?? rng.int(44, 68)), 28, 76),
    pearl: rng.range(0.46, 0.78),
    blotch: rng.chance(0.7),
    darkInk: tint(pal.base, 0.32),
    seed: rng.range(0, 99),
  }
}

/** One crumpled-silk veilpoppy of radius R on frame f (grows along +y). */
export function veilPoppyHead(ctx, m, f, R, o, { open = 1, phase = 0, res = 1 } = {}) {
  const { rng, pal, lit } = ctx, rainbow = iridColor(ctx, 'poppy-film', 120)
  const rCap = R * 0.16, nu = Math.max(6, Math.round(11 * res)), nv = Math.max(7, Math.round(12 * res))
  holdPivot(m, f.o, f.y, () => {
    if (open < 0.35) {
      // Heavy bristled nodding unopened poppy calyx bud with silk peeking through a seam!
      m.at(f, R * 0.36)
      surface(m, ctx.sides(14), ctx.k(10, 6), (u, v) => {
        const a = u * TAU, b = v * Math.PI, seam = Math.abs(Math.sin(a)) < 0.16 ? 0.9 : 1
        const r = Math.sin(b) * (0.85 + 0.15 * Math.sin(b * 2)) * seam
        return [Math.cos(a) * r, (1 - Math.cos(b)) * 1.15 - 0.1, Math.sin(a) * r]
      }, {
        loop: true,
        paint: (u, v) => {
          const seam = smooth(0.18, 0.04, Math.abs(Math.sin(u * TAU))) * smooth(0.25, 0.85, v)
          m.flex(0.08, v, phase).skin(0.35 + seam * 0.55, 0.4 + seam * 0.5, seam * 0.7)
            .ink(mixc(tint(pal.leafAt(0.2 + v * 0.35), 0.72), pal.discAt(0.75), seam), 0.55 + 0.45 * v)
            .glow(pal.glow, seam * 0.6 * lit)
        },
      })
      m.at()
      return
    }

    // Dark receptacle cup wide enough to cradle the silk petals and full stamen crown cleanly.
    dressCalyx(ctx, m, f, rCap * 1.12, { sepals: 0, dark: 0.65, phase })

    // 2-3 layered whorls of huge crumpled thin-film silk petals.
    for (let layer = 0; layer < o.layers; layer++) {
      const k = o.perLayer, frac = o.layers > 1 ? layer / (o.layers - 1) : 0
      const tilt = mix(1.36, 0.76, frac) * mix(0.45, 1, open)
      const L = R * mix(1.06, 0.78, frac)
      for (let i = 0; i < k; i++) {
        const a = (i + layer * 0.52) / k * TAU + rng.range(-0.1, 0.1) + phase * 2
        const sh = {
          width: mix(0.74, 0.62, frac), at: 0.66, tip: rng.pick(['round', 'square', 'notch']), notch: 0.08,
          claw: 0.08, clawLen: 0.04, cup: mix(0.42, 0.75, frac), cupEnd: mix(-0.1, 0.25, frac),
          reflex: mix(0.32, -0.08, frac), curl: rng.range(-0.2, 0.35),
          ruffle: o.ruffle, waves: rng.range(4.5, 7.5), crinkle: o.crinkle, crinkleFreq: rng.range(6, 9),
          keel: 0.08, seed: o.seed + i * 2.7 + layer * 7.1,
        }
        sculptPetal(ctx, m, aroundFrame(f, a, tilt, rCap * (0.65 - frac * 0.15), rCap * (0.2 + frac * 0.14)), L * rng.range(0.94, 1.06), sh, {
          phase: (phase + a / TAU) % 1, sway: 0.15, nu, nv,
          paint: (s, y, p) => {
            const q = Math.abs(s), edge = smooth(0.78, 1, Math.max(q, y))
            const crease = Math.abs(Math.sin(s * 14 + y * 11 + o.seed + i)) ** 3
            const blotch = o.blotch ? (1 - smooth(0.08, 0.34, y + q * 0.16)) : 0
            const film = rainbow(y * 0.8 + s * 0.4 + crease * 0.25 + layer * 0.3)
            let c = mixc(pal.discAt(clamp(0.28 + y * 0.68)), film, 0.36)
            c = mixc(c, o.darkInk, blotch * 0.88)
            c = mixc(c, pal.tip, edge * 0.32)
            const g = clamp((edge * 0.55 + crease * 0.18 * smooth(0.3, 1, y)) * (1 - blotch * 0.9)) * lit
            m.skin(0.95 - blotch * 0.55, 0.52 + crease * 0.35, o.pearl * (1 - blotch * 0.7))
              .ink(c, 0.52 + 0.48 * smooth(0, 0.35, y))
              .glow(edge > 0.5 ? pal.glow2 : pal.glow, g)
          },
        })
      }
    }

    // Centerpiece: Dark ribbed velvet poppy capsule urn with glowing stigmatic star slits!
    m.at(f, rCap)
    const capProf = [[0, 0], [0.55, 0.1], [0.95, 0.55], [1.05, 1.08], [0.85, 1.48], [1.08, 1.68], [0.82, 1.78], [0, 1.82]]
    turned(m, [0, 0.08, 0], UP, 1, capProf, {
      sides: ctx.sides(16), section: (t, v) => 1 + (v > 0.7 ? 0.12 : 0.06) * Math.cos(t * 10),
      paint: v => {
        const starTop = smooth(0.84, 1, v)
        m.flex(0).skin(0.18 + starTop * 0.4, 0.45 + starTop * 0.4, 0.15)
          .ink(mixc(o.darkInk, pal.throat, starTop * 0.55), 0.45 + 0.55 * v)
          .glow(pal.glow, starTop * 0.75 * lit)
      },
    })
    m.at()

    // Dense dark crown of velvety obsidian stamens tipped with sparkling luminous pollen anthers!
    const ns = Math.max(16, ctx.count(Math.round(o.stamens * res)))
    for (let i = 0; i < ns; i++) {
      const ring = i / ns, a = i * GOLDEN + o.seed
      const tilt = mix(0.28, 0.92, ring ** 0.7), rad = rCap * mix(0.66, 0.96, ring)
      const q = aroundFrame(f, a, tilt, rad, rCap * 0.4)
      const L = R * mix(0.32, 0.44, ring) * rng.range(0.88, 1.12)
      stamen(ctx, m, q.o, q.y, L, {
        r: R * 0.0085, steps: 5, droop: 0.08, curl: -0.45, axis: q.x,
        antherScale: 2.3, antherKind: 'bead', phase: (phase + a / TAU) % 1, sway: 0.12,
        filInk: () => o.darkInk, antherInk: v => mixc(o.darkInk, pal.tip, smooth(0.35, 1, v)),
        filGlow: 0, antherGlow: 0.85,
      })
    }
  })
  m.at()
}

export function buildVeilpoppy(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ goblet: 2.8, meadow_clump: 3, parasol: 2.2, branching_poppy: 2.2 }))
  const o = ctx.once('veilpoppy', r => poppyOptions(r, ctx))
  const r0 = clamp(H * g.girth, H * 0.006, H * 0.016), a0 = rng.range(0, TAU), sz = clamp(g.tipSize ?? 1, 0.8, 1.3)
  groundRoots(ctx, m, foot(r0 * 0.9))
  basalFoliage(ctx, m, [0, 0, 0], { n: rng.int(7, 12), len: H * rng.range(0.24, 0.36), width: 0.22, tilt: 1.05, kind: 'lance', dark: 0.72, r0: r0 * 1.4 })

  const addNoddingBud = (az, hFrac, spFrac) => {
    const h = H * hFrac, sp = H * spFrac, out = [Math.cos(az), 0, Math.sin(az)]
    const hookTop = [out[0] * sp, h, out[2] * sp], tip = add(hookTop, add(mul(out, H * 0.07), [0, -H * 0.08, 0]))
    sculptStalk(ctx, m, curve([[out[0] * r0 * 0.45, 0, out[2] * r0 * 0.45], [out[0] * sp * 0.4, h * 0.55, out[2] * sp * 0.4], [out[0] * sp * 0.85, h * 1.02, out[2] * sp * 0.85], hookTop, tip], ctx.k(18, 8)), r0 * 0.85, r0 * 0.42, { f0: 0, f1: 0.46, ph: az / TAU, ribs: 5, dark: 0.72 })
    m.bind(0.46, az / TAU)
    veilPoppyHead(ctx.fork('pbud' + Math.round(az * 9)), m, safeFrame(tip, norm(add(mul(out, 0.3), [0, -1, 0]))), H * 0.14 * sz, o, { open: 0.15, phase: az / TAU, res: 0.7 })
  }

  if (plan === 'goblet' || plan === 'parasol') {
    const k = plan === 'parasol' ? rng.int(2, 3) : rng.int(1, 2), placed = []
    for (let i = 0; i < k; i++) {
      const a = a0 + i * 2.5, R = H * (i === 0 ? (plan === 'parasol' ? 0.36 : 0.32) : 0.22) * sz
      const h = H * (i === 0 ? 0.82 : 0.6), sp = H * (i === 0 ? 0.08 : 0.26)
      const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
      if (!clearOf(placed, top, R * 0.88, H * 0.02)) continue
      placed.push({ p: top, r: R * 0.88 })
      const face = norm([Math.cos(a) * (plan === 'parasol' ? 0.25 : 0.45), 1, Math.sin(a) * (plan === 'parasol' ? 0.25 : 0.45)])
      sculptStalk(ctx, m, curve([[Math.cos(a) * r0 * 0.45, 0, Math.sin(a) * r0 * 0.45], [top[0] * 0.35, h * 0.45, top[2] * 0.35], mad(top, face, -R * 0.2), top], ctx.k(20, 8)), r0 * 1.2, r0 * 0.55, { f0: 0, f1: 0.45, ph: a / TAU, dark: 0.75 })
      m.bind(0.45, a / TAU)
      veilPoppyHead(ctx.fork('vp' + i), m, safeFrame(top, face), R, plan === 'parasol' ? { ...o, layers: 3 } : o, { open: 1, phase: a / TAU, res: i === 0 ? 1 : 0.75 })
    }
    addNoddingBud(a0 + 1.5, 0.52, 0.22)
    if (rng.chance(0.55)) addNoddingBud(a0 - 1.6, 0.42, 0.26)
  } else if (plan === 'branching_poppy') {
    const forkP = [0, H * 0.34, 0], k = clamp(Math.round(g.arms ?? 5), 4, 6), placed = []
    sculptStalk(ctx, m, curve([[0, 0, 0], [0, H * 0.17, 0], forkP], ctx.k(12, 6)), r0 * 1.5, r0 * 1.0, { f0: 0, f1: 0.14, ph: 0.1, dark: 0.74 })
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), R = H * mix(0.22, 0.16, i / k) * sz
      const sp = H * mix(0.2, 0.42, g.spread) * (i === 0 ? 0.4 : rng.range(0.8, 1.1)), h = H * (i === 0 ? 0.86 : rng.range(0.58, 0.8))
      const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
      if (!clearOf(placed, top, R * 0.88, H * 0.018)) continue
      placed.push({ p: top, r: R * 0.88 })
      const face = norm([Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45])
      sculptStalk(ctx, m, curve([forkP, add(lerp(forkP, top, 0.5), [0, H * 0.04, 0]), mad(top, face, -R * 0.18), top], ctx.k(14, 6)), r0 * 0.85, r0 * 0.45, { f0: 0.14, f1: 0.42, ph: 0.1, flare: 0.1, inside: r0 * 1.1, dark: 0.75 })
      m.bind(0.42, 0.1)
      veilPoppyHead(ctx.fork('bp' + i), m, safeFrame(top, face), R, o, { open: i === k - 1 ? 0.15 : 1, phase: i / k, res: 0.68 })
    }
  } else {
    // Meadow clump: 4-6 slender swaying stems with open silk poppies + nodding buds.
    const k = clamp(Math.round(g.arms ?? 5), 4, 6), placed = []
    for (let i = 0; i < k; i++) {
      const q = k > 1 ? i / (k - 1) : 0, a = a0 + i * GOLDEN
      const R = H * mix(0.24, 0.15, q) * sz, sp = H * mix(0.06, 0.36, q) * (0.72 + 0.45 * g.spread)
      const h = H * mix(0.86, 0.46, q) * rng.range(0.92, 1.06)
      const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
      if (!clearOf(placed, top, R * 0.9, H * 0.02)) continue
      placed.push({ p: top, r: R * 0.9 })
      if (i >= k - 1) { addNoddingBud(a, h / H, sp / H); continue }
      const face = norm([Math.cos(a) * mix(0.22, 0.65, q), 1, Math.sin(a) * mix(0.22, 0.65, q)])
      sculptStalk(ctx, m, curve([[Math.cos(a) * r0 * 0.45, 0, Math.sin(a) * r0 * 0.45], [top[0] * 0.4, h * 0.48, top[2] * 0.4], mad(top, face, -R * 0.16), top], ctx.k(16, 7)), r0 * mix(1.15, 0.75, q), r0 * 0.46, { f0: 0, f1: 0.46, ph: a / TAU, dark: 0.75 })
      m.bind(0.46, a / TAU)
      veilPoppyHead(ctx.fork('mc' + i), m, safeFrame(top, face), R, o, { open: 1, phase: a / TAU, res: 0.68 })
    }
  }
  m.at()
}

ORGANS.veilpoppy = (ctx, m, f, R) => veilPoppyHead(ctx, m, f, R * 1.1, ctx.once('veilpoppy', r => poppyOptions(r, ctx)), { phase: ctx.rng.next(), res: 0.78 })

// ===========================================================================
// 8. CROWNLOTUSES ('mire') — glass-petaled lotuses & seed heads full of lights
// ===========================================================================

function crownLotusOptions(rng, ctx) {
  const g = ctx.g
  return {
    petals: clamp(Math.round(g.petals ?? rng.int(22, 32)), 16, 36),
    seeds: clamp(Math.round(g.seeds ?? rng.int(12, 20)), 9, 22),
    padRim: rng.range(0.06, 0.13),
    glassSoft: rng.range(0.76, 0.87),
    pearl: rng.range(0.48, 0.85),
    crownSpikes: rng.pick([7, 8, 9, 10]),
    seed: rng.range(0, 99),
  }
}

/** Sculpted scalloped seed-crown brimming with glowing jewel lantern-seeds (call inside holdPivot). */
function crownSeedPod(ctx, m, f, r, o, { young = true, phase = 0 } = {}) {
  const { pal, lit } = ctx, spikes = o.crownSpikes
  m.at(f, r)
  // Flared chaliced crown body with pointed rim crenellations and dark recessed seed-bed floor.
  const rows = [
    [0.01, -0.18, 0], [0.42, 0.02, 0], [0.68, 0.42, 0], [0.96, 0.86, 0],
    [1.12, 1.15, 1], [1.02, 1.24, 1], [0.88, 1.02, 2], [0.55, 0.94, 2], [0.01, 0.92, 2],
  ]
  surface(m, ctx.k(spikes * 4, 16), rows.length - 1, (u, v) => {
    const a = u * TAU, q = rows[Math.round(v * (rows.length - 1))]
    const crownPt = q[2] === 1 ? Math.max(0, Math.cos(a * spikes * 0.5)) ** 2.2 * 0.28 : 0
    const fl = 1 + 0.06 * Math.cos(a * spikes)
    return [Math.cos(a) * q[0] * fl, q[1] + crownPt, Math.sin(a) * q[0] * fl]
  }, {
    loop: true,
    paint: (u, v) => {
      const q = rows[Math.round(v * (rows.length - 1))], rim = q[2] === 1, floor = q[2] === 2
      const c = floor ? pal.throat : rim ? pal.rim : mixc(pal.stemAt(0.45), pal.discAt(0.35), smooth(0, 1, q[1]))
      m.flex(0).skin(floor ? 0.55 : 0.35, 0.72, rim ? 0.45 : 0.15).ink(c, floor ? 0.55 : 0.65 + 0.35 * v)
        .glow(pal.glow, (floor ? 0.62 : rim ? 0.45 : 0.08) * lit)
    },
  })
  // Golden-angle array of blazing lantern-seeds perched proudly in rimmed jewel sockets across the sloped crown floor!
  const floorY = rr => rr < 0.55 ? mix(0.92, 0.94, rr / 0.55) : mix(0.94, 1.02, clamp((rr - 0.55) / 0.33))
  spiral(ctx.count(o.seeds), (i, q, a) => {
    const rr = q * 0.74, px = Math.cos(a) * rr, pz = Math.sin(a) * rr, fy = floorY(rr)
    turned(m, [px, fy - 0.03, pz], UP, 0.145, [[1, 0], [1.12, 0.36], [0.8, 0.62], [0, 0.56]], {
      sides: 6, paint: () => m.flex(0).skin(0.35, 0.7).ink(tint(pal.throat, 0.65), 0.5).glow(pal.glow, 0.45 * lit),
    })
    turned(m, [px, fy + 0.01, pz], UP, 0.11, PROFILES.ball, {
      sides: 6, paint: v => m.flex(0).skin(0.6, 1, 0.45).ink(mixc(pal.tip, pal.glow2, v * 0.5), 1).glow(i % 2 ? pal.glow2 : pal.glow, (0.78 + 0.22 * v) * lit),
    })
  })
  m.at()
  // Halo of delicate glowing stamens encircling the seed-crown when in flower.
  if (young) {
    const ns = ctx.count(24)
    for (let i = 0; i < ns; i++) {
      const a = i * GOLDEN, q = aroundFrame(f, a, mix(0.68, 1.05, i / ns), r * 0.5, r * 0.18)
      stamen(ctx, m, q.o, q.y, r * 1.32 * ctx.rng.range(0.85, 1.12), {
        r: r * 0.032, steps: 5, curl: -0.22, axis: q.x, antherScale: 2.2, antherKind: 'drop',
        phase: (phase + a / TAU) % 1, sway: 0.1, filGlow: 0.3, antherGlow: 0.9,
      })
    }
  }
}

/** One blown-glass crownlotus flower of radius R on frame f. */
export function crownLotusHead(ctx, m, f, R, o, { open = 1, podOnly = false, phase = 0, res = 1 } = {}) {
  const { rng, pal, lit } = ctx
  holdPivot(m, f.o, f.y, () => {
    dressCalyx(ctx, m, f, R * 0.13, {
      sepals: podOnly ? 4 : 5, sepalLen: podOnly ? 1.8 : 4.2, sepalTilt: podOnly ? 2.1 : 1.5, sepalW: 0.3, dark: 0.72, glow: 0.15, phase,
    })
    crownSeedPod(ctx, m, { ...f, o: mad(f.o, f.y, R * 0.09) }, R * (podOnly ? 0.42 : 0.28), o, { young: !podOnly && open > 0.5, phase })
    if (podOnly) return

    // Golden-angle bowl of translucent blown-glass petals with luminous veins and glowing rims.
    const n = Math.max(10, ctx.count(Math.round(o.petals * res * mix(0.4, 1, open))))
    const nu = Math.max(4, Math.round(6 * res)), nv = Math.max(6, Math.round(9 * res))
    for (let i = 0; i < n; i++) {
      const k = i / Math.max(1, n - 1), a = i * GOLDEN + phase * TAU
      const tilt = mix(1.42, 0.32, k ** 0.78) * mix(0.32, 1, open)
      const L = R * mix(1.04, 0.68, k ** 0.8) * rng.range(0.95, 1.05)
      const sh = {
        width: mix(0.38, 0.32, k), at: 0.52, tip: 'point', claw: 0.08, clawLen: 0.03,
        cup: mix(0.65, 1.15, k), reflex: mix(0.22, -0.22, k) * open, keel: 0.38, pleats: 3,
      }
      sculptPetal(ctx, m, aroundFrame(f, a, tilt, R * mix(0.14, 0.07, k), R * mix(0.05, 0.12, k)), L, sh, {
        phase: (phase + a / TAU) % 1, sway: 0.06, nu, nv, glass: true,
        paint: (s, y) => {
          const vn = fanVein(s, y, 5), q = Math.abs(s)
          const rim = smooth(0.8, 1, Math.max(q, y)), throat = (1 - smooth(0, 0.36, y)) ** 2
          const c = mixc(pal.discAt(clamp(0.24 + y * 0.66 + k * 0.12)), pal.rim, rim * 0.62 + vn * 0.32)
          m.skin(clamp(o.glassSoft - vn * 0.24 - rim * 0.2, 0.38, 0.92), 1, o.pearl)
            .ink(c, 1).glow(rim > 0.45 ? pal.glow2 : pal.glow, clamp(rim * 0.72 + vn * 0.36 + throat * 0.55) * lit)
        },
      })
    }
  })
  m.at()
}

/** Architectural mire pad with notched sinus, upturned glossy rim and glowing radiating vein network (stem part = 0). */
function mirePad(ctx, m, c, R, o, { tilt = UP, phase = 0, flex = 0.04 } = {}) {
  const { pal, rng, lit } = ctx, a0 = rng.range(0, TAU), sinGap = 0.24, y = norm(tilt), x = perp(y), z = cross(x, y)
  const nu = ctx.k(36, 16), nv = ctx.k(11, 6), nV = 15
  m.at().bind(flex, phase).root(c, y, false)
  surface(m, nu, nv, (u, v) => {
    const a = a0 + sinGap * 0.5 + u * (TAU - sinGap), q = 1 - (1 - v) ** 1.5
    const rimUp = smooth(0.84, 1, q)
    const r = R * (q < 0.84 ? q : 0.84 + (q - 0.84) * 0.42) * (1 + 0.025 * Math.sin(a * 5 + o.seed))
    const h = R * (0.04 * q * q + o.padRim * rimUp + 0.012 * Math.sin(a * nV) * smooth(0.15, 0.8, q))
    return add(c, add(add(mul(x, Math.cos(a) * r), mul(z, Math.sin(a) * r)), mul(y, h)))
  }, {
    loop: false, thin: true,
    paint: (u, v, p) => {
      const a = a0 + sinGap * 0.5 + u * (TAU - sinGap), q = 1 - (1 - v) ** 1.5
      const vein = Math.abs(Math.cos(a * nV * 0.5)) ** 14 * smooth(0.05, 0.25, q)
      const wall = smooth(0.84, 0.98, q), n = fbm(p[0] / R * 3 + o.seed, p[1] / R * 3, p[2] / R * 3, 2)
      let col = mixc(pal.leafAt(clamp(0.08 + q * 0.28 + n * 0.12)), pal.rim, vein * 0.45 + wall * 0.55)
      m.root(c, y, false).flex(R * 0.04, q, phase).skin(0.42 + wall * 0.38, 0.72 + wall * 0.25, wall * 0.45)
        .ink(col, 0.58 + 0.42 * smooth(0, 0.3, q)).glow(pal.glow, clamp(vein * 0.35 + wall * 0.42) * lit)
    },
  })
  m.at()
}

export function buildCrownlotus(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ pond: 3, chalice: 2.5, lantern_colony: 2.5, floating_tier: 2.2 }))
  const o = ctx.once('crownlotus', r => crownLotusOptions(r, ctx))
  const r0 = clamp(H * g.girth, H * 0.008, H * 0.02), a0 = rng.range(0, TAU), sz = clamp(g.tipSize ?? 1, 0.8, 1.28)
  groundRoots(ctx, m, foot(r0 * 0.9))
  const addRhizome = (to, ph) => {
    const d = Math.hypot(to[0], to[2])
    if (d < r0 * 1.4) return
    const ry = r0 * 0.42
    sculptStalk(ctx, m, [[0, ry, 0], [to[0] * 0.5, ry * 1.15, to[2] * 0.5], [to[0], ry, to[2]]], r0 * 0.85, r0 * 0.7, { f0: 0, f1: 0, ph, flare: 0, sides: 6, ribs: 5, dark: 0.72 })
  }

  const addPad = (pos, R, raised, ph) => {
    const footP = [pos[0] * 0.42, 0, pos[2] * 0.42], padP = [pos[0], Math.max(H * 0.012, pos[1]), pos[2]]
    addRhizome(footP, ph)
    const st = sculptStalk(ctx, m, curve([footP, [lerp(footP, padP, 0.5)[0], Math.max(H * 0.006, padP[1] * 0.52), lerp(footP, padP, 0.5)[2]], padP], ctx.k(12, 5)), r0 * 0.9, r0 * 0.65, { f0: 0, f1: raised ? 0.24 : 0.04, ph, flare: 0.4, ribs: 6 })
    mirePad(ctx.fork('mp' + Math.round(ph * 99)), m, padP, R, o, { tilt: raised ? norm([rng.range(-0.16, 0.16), 1, rng.range(-0.16, 0.16)]) : UP, phase: ph, flex: st.bind[0] })
  }

  const W = H * mix(0.45, 0.72, g.spread), np = clamp(Math.round(mix(4, 8, g.pads ?? 0.5)), 4, 8)
  for (let i = 0; i < np; i++) {
    const q = Math.sqrt((i + 0.5) / np), a = a0 + i * GOLDEN
    const R = H * mix(0.26, 0.17, q) * rng.range(0.88, 1.1)
    const raised = plan === 'floating_tier' || plan === 'chalice' ? i < np - 1 : i % 2 === 1
    const y = raised ? H * mix(plan === 'floating_tier' ? 0.52 : 0.34, 0.14, q) : H * 0.014
    addPad([Math.cos(a) * q * W, y, Math.sin(a) * q * W], R, raised, a / TAU)
  }

  const heads = [], placed = []
  const want = plan === 'chalice' ? 2 : plan === 'lantern_colony' ? 5 : rng.int(3, 4)
  for (let i = 0; i < want; i++) {
    const a = a0 + 1.1 + i * GOLDEN, isHero = i === 0
    const podOnly = !isHero && (plan === 'lantern_colony' ? i >= 2 : i === want - 1)
    const isBud = !isHero && !podOnly && plan === 'chalice'
    const R = H * (isHero ? (plan === 'chalice' ? 0.34 : 0.26) : podOnly ? 0.19 : 0.2) * sz
    const sp = isHero ? H * 0.05 : Math.max(R * 1.45, H * mix(0.2, 0.42, i / want) * mix(0.8, 1.15, g.spread))
    const h = H * (isHero ? 0.84 : mix(0.7, 0.42, i / want)) * rng.range(0.92, 1.06)
    const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
    if (!clearOf(placed, top, R * 0.9, H * 0.02)) continue
    placed.push({ p: top, r: R * 0.9 })
    heads.push({ a, top, R, podOnly, isBud })
  }
  for (const [i, hd] of heads.entries()) {
    const base = i === 0 ? [0, 0, 0] : [hd.top[0] * 0.35, 0, hd.top[2] * 0.35]
    addRhizome(base, hd.a / TAU)
    const dir = norm([Math.cos(hd.a) * (i === 0 ? 0.12 : 0.26), 1, Math.sin(hd.a) * (i === 0 ? 0.12 : 0.26)])
    sculptStalk(ctx, m, curve([base, add(lerp(base, hd.top, 0.52), [Math.cos(hd.a) * H * 0.04, 0, Math.sin(hd.a) * H * 0.04]), mad(hd.top, dir, -hd.R * 0.14), hd.top], ctx.k(18, 8)), r0 * (i === 0 ? 1.35 : 0.95), r0 * 0.72, { f0: 0, f1: 0.34, ph: hd.a / TAU, ribs: 7, dark: 0.82 })
    m.bind(0.34, hd.a / TAU)
    crownLotusHead(ctx.fork('cl' + i), m, safeFrame(hd.top, dir), hd.R, o, { open: hd.isBud ? 0.28 : 1, podOnly: hd.podOnly, phase: hd.a / TAU, res: i === 0 ? 1 : 0.74 })
  }
  m.at()
}

ORGANS.crownlotus = (ctx, m, f, R) => crownLotusHead(ctx, m, f, R * 1.1, ctx.once('crownlotus', r => crownLotusOptions(r, ctx)), { phase: ctx.rng.next(), res: 0.8 })

// ===========================================================================
// 9. SUNWHEELS ('meadow') — huge Fibonacci spiral composite heads turning to light
// ===========================================================================

function sunwheelOptions(rng, ctx) {
  const g = ctx.g, pal = ctx.pal
  return {
    rays: clamp(Math.round(g.rays ?? rng.int(24, 36)), 18, 42),
    rayLayers: rng.weighted({ 2: 4, 3: 3 }),
    florets: clamp(Math.round(g.florets ?? rng.int(140, 210)), 90, 220),
    discRatio: rng.range(0.46, 0.58),
    dome: rng.range(0.18, 0.38),
    rayTip: rng.pick(['point', 'acute', 'notch']),
    pleats: rng.int(2, 4),
    sunAz: rng.range(-0.45, 1.15),
    sunEl: rng.range(0.42, 0.82),
    veinColor: tune(pal.disc, -0.22, 1.3),
    seed: rng.range(0, 99),
  }
}

/** One giant composite sunwheel head of radius R on frame f (face looks along +y). */
export function sunwheelHead(ctx, m, f, R, o, { scaleCount = 1, phase = 0, res = 1 } = {}) {
  const { rng, pal, lit } = ctx, Rd = R * o.discRatio
  holdPivot(m, f.o, f.y, () => {
    // Rugged involucre bowl backing the composite disc + 2 overlapping rings of pointed green bracts.
    m.at(f, Rd)
    turned(m, [0, -0.32, 0], UP, 1, [[0, 0], [0.22, 0.02], [0.68, 0.14], [1.02, 0.34], [1.06, 0.5], [0.8, 0.52], [0, 0.5]], {
      sides: ctx.sides(20), section: a => 1 + 0.04 * Math.cos(a * 16),
      paint: v => m.flex(0).skin(0.35, 0.42).ink(tint(pal.leafAt(0.12 + v * 0.32), 0.72), 0.55 + 0.45 * v).glow(),
    })
    // Domed fleshy receptacle disc under the Fibonacci florets (r shrinks 1 -> 0 so normal points +Y outward!).
    surface(m, ctx.k(28, 14), ctx.k(8, 4), (u, v) => {
      const a = u * TAU, r = 1 - v, h = 0.18 + Math.cos(r * Math.PI * 0.5) * o.dome
      return [Math.cos(a) * r * 0.98, h, Math.sin(a) * r * 0.98]
    }, {
      loop: true,
      paint: (u, v) => {
        const q = 1 - v, ring = Math.exp(-(((q - 0.58) / 0.18) ** 2))
        m.flex(0).skin(0.45, 0.5).ink(mixc(tint(pal.base, 0.65), pal.throat, 0.35 + ring * 0.5), 0.5 + 0.5 * v)
          .glow(pal.glow, ring * 0.42 * lit)
      },
    })
    m.at()

    // Overlapping involucre bracts around the back of the head.
    const nb = Math.max(10, Math.round(18 * res))
    for (let i = 0; i < nb; i++) {
      const a = i / nb * TAU + phase * 3, outer = i % 2 === 0
      sculptPetal(ctx, m, aroundFrame(f, a, outer ? 1.82 : 1.62, Rd * 0.88, Rd * 0.06), Rd * (outer ? 0.68 : 0.56), {
        width: 0.26, at: 0.36, tip: 'acute', cup: 0.35, reflex: 0.45, curl: 0.35, keel: 0.75,
      }, {
        phase: (phase + a / TAU) % 1, sway: 0.04, nu: 4, nv: 6,
        paint: (s, y) => m.skin(0.4, 0.45).ink(tint(pal.leafAt(0.14 + y * 0.42), 0.76), 0.55 + 0.45 * y).glow(),
      })
    }

    // 2-3 imbricated layers of bold grooved sunwheel ray petals radiating around the Fibonacci disc.
    const nuR = Math.max(4, Math.round(5 * res)), nvR = Math.max(6, Math.round(9 * res))
    for (let layer = 0; layer < o.rayLayers; layer++) {
      const n = Math.max(12, Math.round(o.rays * (layer === 0 ? 1 : 0.85) * res))
      const frac = o.rayLayers > 1 ? layer / (o.rayLayers - 1) : 0
      const tilt = mix(1.52, 1.3, frac), L = (R - Rd * 0.85) * mix(1.08, 0.82, frac)
      const sh = {
        width: mix(0.2, 0.17, frac), at: 0.46, tip: o.rayTip, notch: 0.09,
        cup: 0.24, reflex: mix(0.22, 0.06, frac), curl: rng.range(-0.1, 0.25),
        pleats: o.pleats, keel: 0.45,
      }
      for (let i = 0; i < n; i++) {
        const a = (i + layer * 0.5) / n * TAU + phase * 2
        sculptPetal(ctx, m, aroundFrame(f, a, tilt, Rd * (0.94 - frac * 0.06), Rd * (0.16 + frac * 0.05)), L * rng.range(0.95, 1.05), sh, {
          phase: (phase + a / TAU) % 1, sway: 0.09, nu: nuR, nv: nvR,
          paint: (s, y) => {
            const vn = fanVein(s, y, 4), edge = smooth(0.84, 1, Math.abs(s))
            const baseHot = (1 - smooth(0, 0.34, y)) ** 1.8
            const c = mixc(pal.discAt(clamp(0.22 + y * 0.72)), o.veinColor, vn * 0.28)
            m.skin(0.82, 0.42, 0.12).ink(mixc(c, pal.rim, edge * 0.3 + baseHot * 0.25), 0.55 + 0.45 * y)
              .glow(baseHot > 0.35 ? pal.glow : pal.glow2, clamp(baseHot * 0.65 + edge * 0.24) * lit)
          },
        })
      }
    }

    // Exact Fibonacci golden-angle spiral of florets across the dome (crisp 13/21/34 parastichies!).
    const nf = Math.max(45, ctx.count(Math.round(o.florets * scaleCount)))
    const sides = ctx.sides(5)
    m.at(f, Rd)
    spiral(nf, (i, q, a) => {
      const rr = q * 0.93, h = 0.155 + Math.cos(rr * Math.PI * 0.5) * o.dome
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr
      const d = norm([px * 0.45, 1, pz * 0.45])
      const activeRing = Math.exp(-(((q - 0.58) / 0.18) ** 2))
      const openFloret = q > 0.38 && q < 0.8
      const fSize = 0.072 * Math.sqrt(180 / Math.max(60, nf)) * mix(0.68, 1.25, q ** 0.7) * (1 + activeRing * 0.25)
      const prof = openFloret ? [[0, -0.3], [0.45, 0], [0.58, 0.75], [1.12, 1.45], [0.95, 1.75], [0, 1.5]] : PROFILES.bead
      turned(m, [px, h, pz], d, fSize, prof, {
        sides, section: openFloret ? t => 0.78 + 0.28 * Math.cos(t * 5) : null,
        paint: v => {
          const coreCol = mixc(tint(pal.base, 0.55), pal.throat, smooth(0.15, 0.75, q))
          const tipCol = openFloret ? mixc(pal.tip, pal.glow2, 0.45) : mixc(pal.discAt(0.3 + q * 0.5), pal.rim, v * 0.5)
          const g = (activeRing * (0.45 + 0.55 * v) + (q > 0.8 ? 0.22 * v : 0.1 * (1 - q))) * lit
          m.flex(0).skin(0.45 + activeRing * 0.3, 0.6 + (1 - activeRing) * 0.25, 0.12)
            .ink(mixc(coreCol, tipCol, v), 0.45 + 0.55 * v).glow(activeRing > 0.35 ? pal.glow2 : pal.glow, clamp(g))
        },
      })
    })
    m.at()
  })
  m.at()
}

export function buildSunwheel(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ giant: 2.8, candelabra: 3, grove: 2.4, arch_wheel: 2.2 }))
  const o = ctx.once('sunwheel', r => sunwheelOptions(r, ctx))
  const r0 = clamp(H * g.girth, H * 0.014, H * 0.036), sz = clamp(g.tipSize ?? 1, 0.8, 1.3)
  // Every sunwheel on the plant turns harmoniously toward the same light direction!
  const sunDir = norm([Math.sin(o.sunAz) * Math.cos(o.sunEl), Math.sin(o.sunEl), Math.cos(o.sunAz) * Math.cos(o.sunEl)])
  const sunTurn = () => norm(add(sunDir, mul(rng.dir(), 0.12)))
  groundRoots(ctx, m, foot(r0 * 0.9))

  const climbLeaves = (st, n, scaleL = 1) => {
    const a0 = rng.range(0, TAU)
    for (let i = 0; i < n; i++) {
      const t = mix(0.12, 0.76, i / Math.max(1, n - 1)), s = atPath(st.pts, t), a = a0 + i * GOLDEN
      stemLeaf(ctx, m, { p: s.p, dir: s.d, r: r0 * mix(1.1, 0.65, t), flex: t * st.bind[0], phase: st.bind[1] }, [Math.cos(a), 0, Math.sin(a)], H * mix(0.24, 0.13, i / n) * scaleL, { width: 0.26, heart: true, up: 0.45, reflex: 0.48 })
    }
  }

  if (plan === 'giant' || plan === 'arch_wheel') {
    const R = H * 0.32 * sz, arch = plan === 'arch_wheel'
    const top = [Math.sin(o.sunAz) * H * (arch ? 0.24 : 0.08), H * (arch ? 0.74 : 0.8), Math.cos(o.sunAz) * H * (arch ? 0.24 : 0.08)]
    const face = sunTurn()
    const pts = curve([[0, 0, 0], [top[0] * 0.22, H * 0.42, top[2] * 0.22], [top[0] * 0.78, H * (arch ? 0.86 : 0.72), top[2] * 0.78], mad(top, face, -R * 0.22), top], ctx.k(24, 10))
    const st = sculptStalk(ctx, m, pts, r0 * 1.45, r0 * 0.78, { f0: 0, f1: 0.34, ph: 0.1, ribs: 9, dark: 0.76 })
    climbLeaves(st, 6, 1)
    m.bind(0.34, 0.1); sunwheelHead(ctx.fork('sw0'), m, safeFrame(top, face, UP), R, o, { scaleCount: 1.05, phase: 0.1, res: 1 })
    if (arch) {
      // 2 smaller sunwheels rising behind the nodding giant, also turning to the sun.
      for (let i = 0; i < 2; i++) {
        const a = o.sunAz + Math.PI + (i ? 0.7 : -0.7), r2 = R * rng.range(0.45, 0.56)
        const p2 = [Math.cos(a) * H * 0.22, H * rng.range(0.46, 0.6), Math.sin(a) * H * 0.22], f2 = sunTurn()
        sculptStalk(ctx, m, curve([[0, 0, 0], [p2[0] * 0.45, p2[1] * 0.5, p2[2] * 0.45], mad(p2, f2, -r2 * 0.2), p2], ctx.k(14, 6)), r0 * 0.9, r0 * 0.52, { f0: 0, f1: 0.28, ph: 0.4 + i * 0.25, ribs: 7, dark: 0.76 })
        m.bind(0.28, 0.4 + i * 0.25); sunwheelHead(ctx.fork('swa' + i), m, safeFrame(p2, f2, UP), r2, o, { scaleCount: 0.52, phase: 0.4 + i * 0.25, res: 0.72 })
      }
    }
  } else if (plan === 'candelabra') {
    const R0 = H * 0.25 * sz, top0 = [0, H * 0.84, 0], f0 = sunTurn()
    const main = sculptStalk(ctx, m, curve([[0, 0, 0], [0, H * 0.42, 0], mad(top0, f0, -R0 * 0.22), top0], ctx.k(22, 9)), r0 * 1.45, r0 * 0.75, { f0: 0, f1: 0.34, ph: 0.1, ribs: 9, dark: 0.76 })
    climbLeaves(main, 5, 0.9)
    const placed = [{ p: top0, r: R0 * 0.95 }]
    m.bind(0.34, 0.1); sunwheelHead(ctx.fork('swc0'), m, safeFrame(top0, f0, UP), R0, o, { scaleCount: 0.75, phase: 0.1, res: 0.85 })
    const k = clamp(Math.round(g.arms ?? 4), 3, 5)
    for (let i = 0; i < k; i++) {
      const t = mix(0.32, 0.64, i / Math.max(1, k - 1)), s = atPath(main.pts, t), a = o.sunAz + (i - (k - 1) * 0.5) * 1.25 + 0.5
      const R = H * mix(0.165, 0.125, i / k) * sz, sp = H * mix(0.28, 0.42, g.spread)
      const p = [Math.cos(a) * sp, s.p[1] + H * rng.range(0.18, 0.3), Math.sin(a) * sp]
      if (!clearOf(placed, p, R * 0.95, H * 0.02)) continue
      placed.push({ p, r: R * 0.95 })
      const fi = sunTurn()
      sculptStalk(ctx, m, curve([s.p, add(lerp(s.p, p, 0.5), [0, H * 0.04, 0]), mad(p, fi, -R * 0.2), p], ctx.k(14, 6)), r0 * 0.72, r0 * 0.46, { f0: t * 0.34, f1: 0.38, ph: 0.1, flare: 0.1, inside: r0 * 1.1, dark: 0.76 })
      m.bind(0.38, 0.1); sunwheelHead(ctx.fork('swc' + (i + 1)), m, safeFrame(p, fi, UP), R, o, { scaleCount: 0.48, phase: i / k, res: 0.68 })
    }
  } else {
    // Grove: 3-4 tall stalks rising from a leafy base, all faces turned synchronously toward the sun.
    const k = clamp(Math.round(g.arms ?? 4), 3, 4), placed = []
    basalFoliage(ctx, m, [0, 0, 0], { n: 7, len: H * 0.28, width: 0.26, kind: 'heart', r0: r0 * 1.6 })
    for (let i = 0; i < k; i++) {
      const q = k > 1 ? i / (k - 1) : 0, a = o.sunAz + i * GOLDEN + 0.4
      const R = H * mix(0.24, 0.16, q) * sz, sp = H * mix(0.06, 0.34, q) * (0.7 + 0.4 * g.spread)
      const h = H * mix(0.84, 0.52, q) * rng.range(0.92, 1.06)
      const top = [Math.cos(a) * sp, h, Math.sin(a) * sp]
      if (!clearOf(placed, top, R * 0.95, H * 0.02)) continue
      placed.push({ p: top, r: R * 0.95 })
      const face = sunTurn()
      const st = sculptStalk(ctx, m, curve([[Math.cos(a) * r0 * 0.5, 0, Math.sin(a) * r0 * 0.5], [top[0] * 0.45, h * 0.48, top[2] * 0.45], mad(top, face, -R * 0.2), top], ctx.k(18, 8)), r0 * mix(1.25, 0.85, q), r0 * 0.58, { f0: 0, f1: 0.36, ph: a / TAU, ribs: 8, dark: 0.76 })
      climbLeaves(st, 3, 0.8)
      m.bind(0.36, a / TAU); sunwheelHead(ctx.fork('swg' + i), m, safeFrame(top, face, UP), R, o, { scaleCount: i === 0 ? 0.68 : 0.5, phase: a / TAU, res: 0.72 })
    }
  }
  m.at()
}

ORGANS.sunwheel = (ctx, m, f, R) => sunwheelHead(ctx, m, f, R * 1.12, ctx.once('sunwheel', r => sunwheelOptions(r, ctx)), { scaleCount: 0.55, phase: ctx.rng.next(), res: 0.75 })
