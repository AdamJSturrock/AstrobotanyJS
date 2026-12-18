// Wood- and host-dwelling fungi for gaps-fungi:
//   buildShellfan (oyster-mushrooms), buildRindveil (crust-fungi), buildGallstar (rusts-smuts).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { ramp, tune } from '../core/color.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { atPath, cleanPath, evenPath, foot, glassTube, groundRoots, growCurve, mixc, myceliumPad, safeDir, safeFrame, tint, UP, woodLimb } from './gaps-fungi.js'

// ============================================================================
// 1. SHELLFANS — Oyster mushrooms (oyster-mushrooms)
//    Tiered rosettes of soft pearlescent shell fans with true decurrent gills
//    running down lateral stubs and luminous oyster pearls cradled in gill clefts.
// ============================================================================

const oysterColours = ctx => ctx.once('gf-oyster-col', r => {
  const p = ctx.pal, mode = r.int(0, 2)
  const cap = mode === 0
    ? ramp([tune(p.stem, -0.05, 0.95), tune(p.top, 0.04, 0.9), p.disc, p.rim])
    : mode === 1
      ? ramp([tune(p.disc, -0.18, 1.1), p.disc, tune(p.rim, 0.02, 0.95), p.thread])
      : ramp([tune(p.base, 0.1, 0.75), tune(p.top, 0.05, 0.85), tune(p.rim, -0.02, 0.85), p.thread])
  const gill = ramp([tune(p.rim, -0.22, 0.85), tune(p.rim, -0.04, 0.9), p.thread])
  const stub = ramp([tune(p.base, 0.08, 0.65), tune(p.rim, -0.15, 0.7), p.thread])
  return { cap, gill, stub, pearl: r.range(0.28, 0.56) }
})

/**
 * One soft, eccentric oyster-mushroom shell fan on frame f (+x projects outward, +y up, origin at the lateral stub foot).
 * Closed solid cap + rolled-in oyster rim + flared lateral stub + true 3D decurrent gills + cradled nacre pearls.
 * Anchored to `pivot` (part = 0) with `along = 0` at the stub base so rosettes never slip off dead timber.
 */
function oysterFan(ctx, m, f, R, {
  width = 1.05, lobes = 5, wave = 0.075, roll = 0.12, gills = 24,
  stubDrop = 0.24, cup = 0.16, pearls = 4, hero = true,
  pivot = [0, 0, 0], bindFlex = 0, bindPhase = 0, phase = 0, seed = 1, tone = 0,
} = {}) {
  const { rng, pal } = ctx, C = oysterColours(ctx), lit = ctx.lit
  const cx = 0.44, rx = 0.56, rz = 0.58 * width, ph = seed * 3.17
  const nu = ctx.k(hero ? 44 : 26, 14)

  // Kidney/scallop outline around [cx, 0, 0]: broad oyster front/cheeks, pinched back cleft over stub.
  const rimR = a => {
    const ca = Math.cos(a), sa = Math.sin(a)
    const oval = 1 / Math.hypot(ca / rx, sa / rz)
    const cleft = smooth(-0.35, -0.98, ca) * 0.26
    const lobe = 1 + (0.085 * Math.cos(a * lobes + ph) + 0.038 * Math.sin(a * (lobes * 2 - 1) - ph)) * smooth(-0.5, 0.35, ca)
    return Math.max(0.12, oval * (1 - cleft) * lobe)
  }
  const ripple = (a, s) => wave * (s ** 2.1) * (Math.sin(a * (lobes + 2) + ph * 1.4) + 0.4 * Math.cos(a * (lobes * 2 + 1) - ph)) * smooth(-0.65, 0.35, Math.cos(a))
  const capLift = (a, s) => {
    const ca = Math.cos(a)
    const rise = cup * (0.28 + 0.72 * smooth(-0.6, 0.75, ca)) * Math.sin(s * Math.PI * 0.74)
    const dome = 0.13 * (1 - (s - 0.42) ** 2 * 2.1) * smooth(0, 0.3, s)
    const dropLip = -roll * 0.52 * smooth(0.76, 1, s) ** 1.6
    return rise + dome + dropLip + ripple(a, s)
  }
  const thick = s => 0.15 * (1 - 0.68 * (s ** 0.85)) + 0.032

  // Local point on underside (top = false) or upper cap (top = true) at angle a and radial fraction s in 0..1.
  const shellPt = (a, s, top) => {
    const rm = rimR(a), r = rm * s
    // Blend hub smoothly from lateral stub foot [0.06, -stubDrop, 0] at s = 0 to eccentric fan centre [cx, 0, 0].
    const ox = mix(0.06, cx, smooth(0, 0.78, s))
    const x = ox + Math.cos(a) * r
    const z = Math.sin(a) * r
    const yMid = mix(-stubDrop * (top ? 0.18 : 1.0), capLift(a, s), Math.pow(s, top ? 0.65 : 0.78))
    const th = thick(s)
    const y = top
      ? yMid + th * (0.68 + 0.25 * (1 - s)) - 0.045 * Math.exp(-s * s * 9)
      : yMid - th * 0.45 * (1 - s * 0.35)
    return [x, y, z]
  }

  // Counterclockwise closed profile: bottom hub (s=0 -> 1) -> rolled-in lip -> top cap (s=1 -> 0).
  const nU = ctx.k(hero ? 9 : 6, 4), nL = 4, nT = ctx.k(hero ? 10 : 6, 4), rows = []
  for (let i = 0; i <= nU; i++) rows.push({ z: 0, s: i / nU })
  for (let i = 1; i < nL; i++) rows.push({ z: 1, s: 1, k: i / nL })
  for (let i = nT; i >= 0; i--) rows.push({ z: 2, s: i / nT })
  const nv = rows.length - 1

  const posOf = (a, q) => {
    if (q.z === 0) return shellPt(a, q.s, false)
    if (q.z === 2) return shellPt(a, q.s, true)
    const lo = shellPt(a, 1, false), hi = shellPt(a, 1, true), mid = lerp(lo, hi, 0.5)
    const rad = safeDir([mid[0] - cx, 0, mid[2]]), h = dist(hi, lo) * 0.52, ang = -Math.PI * 0.5 + q.k * Math.PI
    // Characteristic rolled-in lip curl along outer margin.
    const curl = Math.sin(q.k * Math.PI) * roll * 0.22 * smooth(-0.4, 0.4, Math.cos(a))
    return [mid[0] + rad[0] * (Math.cos(ang) * h + curl * 0.6), mid[1] + Math.sin(ang) * h - curl * 0.7, mid[2] + rad[2] * (Math.cos(ang) * h + curl * 0.6)]
  }

  const flexAt = s => smooth(0.22, 1, s)
  const swayAmt = 0.075 // local units of R, scaled by m.at(f, R)

  // Flared lateral stub bridging smoothly back into the timber/cushion.
  m.at(f, R)
  const stubPts = [[-0.22, -stubDrop * 1.18, 0], [-0.04, -stubDrop * 0.92, 0], [0.1, -stubDrop * 0.35, 0]]
  tube(m, stubPts, {
    keepRoot: true, sides: ctx.sides(8), cap: 'round',
    radius: t => mix(0.11, 0.17, t) * (1 + 0.14 * Math.sin(t * 9)),
    paint: (t, ang, p) => {
      m.anchor(pivot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(0)
      m.skin(0.45, 0.28, C.pearl * 0.3).ink(C.stub(0.15 + t * 0.75), 0.58 + 0.38 * t).glow()
    },
  })

  // Closed pearlescent shell body.
  surface(m, nu, nv, (u, v) => posOf(u * TAU, rows[Math.round(v * nv)]), {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nv)], a = u * TAU, wp = m.world(p)
      const n = fbm(p[0] * 3.4 + seed, p[1] * 3.4, p[2] * 3.4, 2)
      const fl = flexAt(q.s)
      m.anchor(pivot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(swayAmt, fl, phase + u * 0.15)
      if (q.z === 2) {
        const fib = 0.9 + 0.12 * Math.sin(a * 36 + n * 4) * smooth(0.15, 0.85, q.s)
        const zone = 0.5 + 0.5 * Math.sin(q.s * 14 + n * 2.2)
        const c = tint(C.cap(clamp(0.14 + q.s * 0.72 + tone + zone * 0.1)), fib)
        const rimGlow = smooth(0.86, 1, q.s) * 0.24
        m.skin(0.56, 0.48, C.pearl * (0.45 + 0.55 * q.s))
        m.ink(ctx.mark(c, wp, q.s), 0.68 + 0.32 * q.s)
        m.glow(pal.glow, rimGlow * lit)
      } else if (q.z === 1) {
        m.skin(0.66, 0.55, C.pearl).ink(C.cap(0.95), 0.92).glow(pal.glow, 0.34 * lit)
      } else {
        m.skin(0.6, 0.32, C.pearl * 0.35).ink(C.gill(0.2 + q.s * 0.55), 0.42 + 0.35 * q.s)
        m.glow(pal.glow, smooth(0.45, 0.95, q.s) * 0.2 * lit)
      }
    },
  })

  // True 3D decurrent gills sweeping from the lateral stub base out to the rolled shell rim.
  const nGills = Math.max(10, ctx.count(hero ? gills : Math.round(gills * 0.55)))
  const gillSeg = hero ? ctx.k(9, 5) : ctx.k(6, 4)
  for (let i = 0; i < nGills; i++) {
    const f0 = (i + 0.5) / nGills
    const a = mix(-2.45, 2.45, f0)
    const tier = i % 2 === 0 ? 0 : 1
    const sStart = tier === 0 ? 0.04 : 0.42
    const gDepth = (tier === 0 ? 0.095 : 0.058) * (0.68 + 0.32 * Math.cos(a * 0.42))
    surface(m, gillSeg, 2, (u, v) => {
      const s = mix(sStart, 0.96, u)
      const pt = shellPt(a, s, false)
      const env = Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) ** 0.62 * smooth(0, 0.14, 1 - u)
      const crinkle = 0.008 * Math.sin(u * 18 + i * 1.7) * v
      return [pt[0] - Math.sin(a) * crinkle, pt[1] + 0.014 - gDepth * env * v, pt[2] + Math.cos(a) * crinkle]
    }, {
      thin: true,
      paint: (u, v) => {
        const s = mix(sStart, 0.96, u)
        const edge = smooth(0.55, 1, v)
        m.anchor(pivot, UP); m.part = 0
        m.bind(bindFlex, bindPhase).flex(swayAmt, flexAt(s), phase + f0 * 0.15)
        m.skin(0.72, 0.45, C.pearl * 0.85)
        m.ink(C.gill(0.18 + 0.78 * v), 0.35 + 0.58 * v)
        m.glow(edge > 0.75 ? pal.glow2 : pal.glow, edge * (0.28 + 0.48 * smooth(0.25, 0.9, s)) * lit)
      },
    })
  }

  // Luminous nacre oyster pearls cradled directly on inner decurrent gill blades of hero shells.
  if (hero && pearls > 0) {
    const nP = Math.max(1, ctx.count(pearls))
    for (let i = 0; i < nP; i++) {
      const a = mix(-1.45, 1.45, (i + 0.5) / nP) + rng.range(-0.14, 0.14)
      const s = rng.range(0.32, 0.64), pt = shellPt(a, s, false)
      const pr = rng.range(0.038, 0.064)
      const seat = [pt[0], pt[1] - 0.042, pt[2]]
      turned(m, seat, [0, -1, 0], pr, PROFILES.bead, {
        sides: ctx.sides(8),
        paint: v => {
          m.anchor(pivot, UP); m.part = 0
          m.bind(bindFlex, bindPhase).flex(swayAmt, flexAt(s), phase)
          m.skin(0.68, 1, 0.9).ink(pal.tip, 0.8 + 0.2 * v).glow(pal.glow2, (0.62 + 0.38 * v) * lit)
        },
      })
    }
  }
  m.at()
}

/** Cluster rosette of overlapping oyster fans erupting from one fused fleshy basal clump welded into the timber. */
function oysterRosette(ctx, m, anchor, outDir, R, {
  count = 8, lobes = 5, gills = 24, wave = 0.075, width = 1.05,
  pivot = [0, 0, 0], bindFlex = 0, bindPhase = 0, seed = 1,
} = {}) {
  const { rng, pal } = ctx, C = oysterColours(ctx)
  const coreH = R * 0.44, sideV = cross(UP, outDir)
  // Fused fleshy white-mycelium cluster core anchored deep in the bark so every lateral fan stub grows out of it.
  const corePts = [
    mad(anchor, outDir, -R * 0.16),
    add(mad(anchor, outDir, R * 0.02), [0, coreH * 0.35, 0]),
    add(mad(anchor, outDir, R * 0.06), [0, coreH * 0.85, 0]),
  ]
  m.at()
  tube(m, corePts, {
    keepRoot: true, sides: ctx.sides(10), cap: 'round',
    radius: t => R * mix(0.22, 0.13, t) * (1 + 0.14 * Math.sin(t * 9 + seed)),
    paint: t => {
      m.anchor(pivot, UP); m.part = 0; m.bind(bindFlex, bindPhase).flex(0)
      m.skin(0.5, 0.25).ink(C.stub(0.18 + t * 0.72), 0.52 + 0.44 * t).glow(pal.glow, 0.14 * t * ctx.lit)
    },
  })

  // Tiered overlapping fans: largest sweeping wide at the lower/front tier, progressively smaller stepping up the fused core.
  const n = Math.max(3, Math.round(count))
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1)
    const yaw = (i % 2 ? 1 : -1) * mix(0.12, 1.24, Math.pow(t, 0.72)) + rng.range(-0.16, 0.16)
    const dir = safeDir(rotate(outDir, UP, yaw))
    const spineP = atPath(corePts, clamp(t * 0.95)).p
    const sideShift = Math.sin(yaw) * R * 0.08
    const pos = add(spineP, add(mul(sideV, sideShift), mul(dir, R * 0.05)))
    if (pos[1] < R * 0.16) continue
    const fanR = R * mix(1.06, 0.4, Math.pow(t, 0.85)) * rng.range(0.86, 1.14)
    const pitch = mix(-0.08, 0.22, t) + rng.range(-0.08, 0.08)
    const upTilt = safeDir(add(UP, mul(dir, -pitch)))
    const fanF = safeFrame(pos, upTilt, dir)
    oysterFan(ctx, m, fanF, fanR, {
      width: width * rng.range(0.88, 1.16), lobes, wave, gills,
      stubDrop: mix(0.24, 0.16, t), cup: mix(0.14, 0.26, t),
      pearls: i < 2 ? 4 : i < 4 ? 2 : 0, hero: i < 4,
      pivot, bindFlex, bindPhase, phase: (i / n + seed * 0.13) % 1, seed: seed + i * 3.7, tone: (t - 0.5) * 0.16,
    })
  }
}

export function buildShellfan(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bouquet: 3, log: 2.6, king: 2.5, arch: 2.2 }))
  const a0 = rng.range(0, TAU), lobes = Math.round(clamp(g.lobes ?? 5, 3, 8))
  const gills = Math.round(clamp(g.gills ?? 24, 14, 34)), wave = clamp(g.ruffle ?? 0.075, 0.03, 0.14)
  const width = clamp(g.fanWidth ?? 1.05, 0.78, 1.32), count = clamp(g.fans ?? 16, 8, 26)
  const seed = rng.range(1, 70)

  if (plan === 'king') {
    // King-oyster clump: stout velvety curving stems flaring seamlessly into thick-rimmed cupped shell fans.
    const C = oysterColours(ctx), nSt = clamp(Math.round(count * 0.44), 4, 8), footR = H * 0.15
    groundRoots(ctx, m, foot(footR))
    myceliumPad(ctx, m, [0, 0, 0], footR * 1.45, { cords: 6, reach: 1.8, glow: 0.3, seed })
    for (let i = 0; i < nSt; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / nSt), a = a0 + i * GOLDEN + rng.range(-0.18, 0.18)
      const h = H * mix(0.92, 0.38, q ** 0.85) * rng.range(0.86, 1.1)
      const base = [Math.cos(a) * footR * q * 0.65, 0, Math.sin(a) * footR * q * 0.65]
      const out = safeDir([Math.cos(a) * (0.14 + q * 0.72 * clamp(g.spread ?? 0.6, 0.2, 1)), 1, Math.sin(a) * (0.14 + q * 0.72 * clamp(g.spread ?? 0.6, 0.2, 1))])
      const sp = growCurve(rng, base, out, h * 0.76, { goal: safeDir([Math.cos(a) * 0.24, 1, Math.sin(a) * 0.24]), pull: 1.8, wander: 0.14, steps: ctx.k(14, 7) })
      const sr = h * rng.range(0.088, 0.125), flMax = clamp(h / H * 0.28, 0.08, 0.3), ph = i / nSt
      m.at()
      tube(m, sp.pts, {
        keepRoot: true, sides: ctx.sides(12), cap: 'round',
        radius: t => sr * (1.18 - 0.15 * t + 0.48 * Math.exp(-t * 10) + 0.42 * smooth(0.72, 1, t) ** 1.5),
        section: ang => 1 + 0.055 * Math.cos(ang * 7 + i),
        paint: (t, ang, p) => {
          const j = Math.min(sp.pts.length - 1, Math.round(t * (sp.pts.length - 1)))
          m.root(sp.pts[j], sp.fs[j].y, false).bind(t * flMax, ph).flex(0).skin(0.45, 0.3, C.pearl * 0.35)
          m.ink(ctx.mark(C.stub(0.18 + t * 0.78), p, t), ctx.ground(p) * (0.72 + 0.28 * t))
          m.glow(pal.glow, smooth(0.78, 1, t) * 0.22 * ctx.lit)
        },
      })
      const capR = h * rng.range(0.32, 0.44), aim = safeDir([Math.cos(a) * 0.85, 0.12, Math.sin(a) * 0.85])
      const capPos = mad(sp.top, sp.dir, -capR * 0.05)
      const fanF = safeFrame(capPos, safeDir(add(sp.dir, [0, 0.5, 0])), aim)
      oysterFan(ctx, m, fanF, capR, {
        width: width * 0.94, lobes, wave, gills: Math.round(gills * 0.9),
        stubDrop: 0.32, cup: 0.22, pearls: i < 3 ? 4 : 0, hero: i < 3,
        pivot: sp.top, bindFlex: flMax, bindPhase: ph, phase: ph, seed: seed + i * 5.1, tone: (q - 0.3) * 0.15,
      })
    }
    return
  }

  if (plan === 'log') {
    const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
    const r = H * 0.22, L = H * mix(1.25, 1.75, clamp(g.spread ?? 0.6, 0.2, 1)), centre = [0, 0, 0]
    const pts = curve([
      mad([0, r * 0.92, 0], dir, -L * 0.5),
      mad([0, r * 0.98, 0], add(mul(dir, -L * 0.14), mul(side, r * 0.22)), 1),
      mad([0, r * 0.94, 0], add(mul(dir, L * 0.2), mul(side, -r * 0.18)), 1),
      mad([0, r * 0.86, 0], dir, L * 0.5),
    ], ctx.k(24, 10))
    const log = woodLimb(ctx, m, pts, t => r * mix(1.06, 0.82, t), { centre, seed, veinGlow: 0.28, capStart: 'round', capEnd: 'broken' })
    // Broken side stub on the log for silhouette drama.
    const st = log.surf(0.32, 0.9)
    woodLimb(ctx, m, [st.f.o, mad(st.p, safeDir(add(st.n, [0, 0.9, 0])), H * 0.24)], t => r * mix(0.38, 0.2, t), { centre, seed: seed + 9, sides: 10, steps: 8, capStart: 'flat', capEnd: 'broken' })
    const clusters = 3
    for (let c = 0; c < clusters; c++) {
      const t = mix(0.22, 0.82, c / (clusters - 1)), flip = c % 2 === 0 ? 1 : -1
      const s = log.surf(t, flip > 0 ? 0.25 : Math.PI - 0.25)
      const out = safeDir([s.n[0], 0.12, s.n[2]])
      oysterRosette(ctx, m, mad(s.p, s.n, -r * 0.08), out, H * mix(0.34, 0.22, c * 0.28), {
        count: Math.round(count / clusters) + (c === 1 ? 2 : 0), lobes, gills, wave, width,
        pivot: centre, seed: seed + c * 11,
      })
    }
    return
  }

  if (plan === 'arch') {
    const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
    const span = H * mix(0.45, 0.66, clamp(g.spread ?? 0.6, 0.2, 1)), w = H * 0.095, centre = [-dir[0] * span * 0.6, 0, -dir[2] * span * 0.6]
    const pts = curve([
      mad([0, 0, 0], dir, -span * 0.85),
      add(mul(dir, -span * 0.72), [0, H * 0.44, 0]),
      add(mul(dir, -span * 0.15), add([0, H * 0.86, 0], mul(side, H * 0.08))),
      add(mul(dir, span * 0.52), add([0, H * 0.82, 0], mul(side, -H * 0.06))),
      add(mul(dir, span * 0.95), [0, H * 0.62, 0]),
    ], ctx.k(28, 12))
    const bough = woodLimb(ctx, m, pts, t => w * mix(1.25, 0.42, t ** 0.85) * (1 + 0.6 * Math.exp(-t * 14)), { centre, seed, veinGlow: 0.3, capStart: 'flat', capEnd: 'broken' })
    groundRoots(ctx, m, foot(w * 1.4, pts[0]))
    const nFans = Math.round(clamp(count, 10, 20))
    for (let i = 0; i < nFans; i++) {
      const t = mix(0.22, 0.94, i / Math.max(1, nFans - 1))
      const ang = (i % 2 ? 0.55 : -0.55) + rng.range(-0.35, 0.35)
      const s = bough.surf(t, ang)
      const out = safeDir([s.n[0] + side[0] * (i % 2 ? 0.4 : -0.4), 0.15, s.n[2] + side[2] * (i % 2 ? 0.4 : -0.4)])
      const fanR = H * mix(0.32, 0.12, Math.abs(t - 0.52) * 1.65) * rng.range(0.84, 1.14)
      oysterFan(ctx, m, safeFrame(mad(s.p, s.n, -w * 0.12), UP, out), fanR, {
        width, lobes, wave, gills, stubDrop: 0.22, cup: 0.16,
        pearls: i % 3 === 0 ? 3 : 0, hero: i % 2 === 0,
        pivot: centre, phase: i / nFans, seed: seed + i * 4.3, tone: (t - 0.5) * 0.2,
      })
    }
    return
  }

  // Default plan 'bouquet': weathered leaning dead snag erupting in 2-3 lush cascading oyster rosettes.
  const lean = [Math.cos(a0) * H * 0.22, 0, Math.sin(a0) * H * 0.22], r = H * 0.155, centre = [0, 0, 0]
  const pts = curve([[0, 0, 0], [lean[0] * 0.35, H * 0.34, lean[2] * 0.35], [lean[0] * 0.85, H * 0.7, lean[2] * 0.85], [lean[0], H * 0.96, lean[2]]], ctx.k(24, 10))
  const snag = woodLimb(ctx, m, pts, t => r * mix(1.18, 0.68, t) * (1 + 0.45 * Math.exp(-t * 12)), { centre, seed, veinGlow: 0.3, capStart: 'flat', capEnd: 'broken' })
  // Broken side fork on the snag.
  const fork = snag.surf(0.56, a0 + 2.3)
  woodLimb(ctx, m, [fork.f.o, mad(fork.p, safeDir(add(fork.n, [0, 0.72, 0])), H * 0.28)], t => r * mix(0.46, 0.22, t), { centre, seed: seed + 17, sides: 10, steps: 8, capStart: 'flat', capEnd: 'broken' })
  groundRoots(ctx, m, foot(r * 1.35))
  const tiers = 3
  for (let i = 0; i < tiers; i++) {
    const t = mix(0.24, 0.78, i / (tiers - 1))
    const az = a0 + i * 1.45 + rng.range(-0.2, 0.2)
    const s = snag.surf(t, az), out = safeDir([s.n[0], 0.08, s.n[2]])
    oysterRosette(ctx, m, mad(s.p, s.n, -r * 0.1), out, H * mix(0.36, 0.23, i / tiers), {
      count: Math.max(4, Math.round(count / tiers) + (i === 0 ? 2 : 0)), lobes, gills, wave, width,
      pivot: centre, seed: seed + i * 9.3,
    })
  }
}

// ============================================================================
// 2. RINDVEILS — Crust fungi (crust-fungi)
//    Thin painted velvety sheets and spreading rinds hugging dead bark, with
//    glowing capillary veins, warted spore clusters and peeling parchment curtains.
// ============================================================================

const crustColours = ctx => ctx.once('gf-crust-col', r => {
  const p = ctx.pal, s = r.int(0, 2)
  const rind = s === 0
    ? ramp([tune(p.stem, -0.06, 1.3), tune(p.top, 0.02, 1.25), p.disc, p.rim])
    : s === 1
      ? ramp([tune(p.base, 0.08, 1.25), tune(p.disc, -0.14, 1.35), p.disc, p.rim])
      : ramp([tune(p.throat, -0.06, 1.2), tune(p.disc, -0.04, 1.3), p.rim, p.thread])
  return { rind, margin: tune(p.thread, 0.02, 1.15), wart: ramp([tune(p.disc, -0.1, 1.25), p.rim, p.tip]) }
})

/**
 * A closed thick-edged resupinate crust sheet mapped directly onto a woodLimb's parametric bark (t, a).
 * Smoothly tucks its scalloped margin back into the bark so it never floats, then peels off along
 * selected curtain arcs into delicate double-sided effused-reflexed parchment lips with glowing dew-beads.
 */
function crustPatch(ctx, m, host, t0, a0, spanT, spanA, {
  centre = [0, 0, 0], thickness = 0.012, warts = 28, lipReach = 0.11, lipSide = -1,
  zones = 7, seed = 1, phase = 0,
} = {}) {
  const { rng, pal, height: H } = ctx, C = crustColours(ctx), lit = ctx.lit
  const lobes = rng.int(5, 8), ph = seed * 2.7
  const nu = ctx.k(42, 16), nIn = ctx.k(9, 5)
  const edgeR = phi => 1 + 0.24 * Math.sin(phi * lobes + ph) + 0.11 * Math.cos(phi * (lobes + 3) - ph * 1.3) + 0.06 * noise(Math.cos(phi) * 2.5 + seed, Math.sin(phi) * 2.5, seed)
  const veinVal = (r, phi) => {
    const v1 = Math.abs(Math.cos(phi * 4 + Math.sin(r * 7 + seed) * 0.8)) ** 10
    const v2 = Math.abs(Math.cos(phi * 8 - r * 5 + seed)) ** 12 * smooth(0.3, 0.85, r)
    return clamp(Math.max(v1, v2 * 0.75) * smooth(0.06, 0.35, r) * (1 - smooth(0.88, 1, r)))
  }
  // Rows: center (0) -> outer velvety sheet (0.94) -> raised growing rim (1.0) -> beveled tuck into bark (1.02, -sink).
  const rows = []
  for (let i = 0; i <= nIn; i++) rows.push({ r: i / nIn * 0.96, h: 1, edge: 0 })
  rows.push({ r: 1.0, h: 1.15, edge: 1 }, { r: 1.025, h: 0.4, edge: 1 }, { r: 1.015, h: -0.75, edge: 2 })
  const nv = rows.length - 1

  const maxSpan = Math.max(0.05, Math.min(t0 - 0.06, 0.94 - t0) / 1.45)
  const safeSpanT = Math.min(spanT, maxSpan)
  const sample = (phi, r, hK) => {
    const er = edgeR(phi), rt = clamp(t0 + Math.cos(phi) * safeSpanT * r * er, 0.04, 0.96)
    const ra = a0 + Math.sin(phi) * spanA * r * er
    const s = host.surf(rt, ra)
    const vn = veinVal(clamp(r), phi)
    const zWave = 0.22 * Math.sin(r * zones * Math.PI + seed) * smooth(0.15, 0.95, r)
    const lift = thickness * (hK * (0.82 + 0.26 * (1 - clamp(r) * 0.4) + zWave) + (hK > 0 ? vn * 0.72 : 0))
    return { p: mad(s.p, s.n, lift), s, vn, r: clamp(r), rt, ra }
  }

  m.at()
  surface(m, nu, nv, (u, v) => {
    const q = rows[Math.round(v * nv)], p = sample(u * TAU, q.r, q.h).p
    return [p[0], Math.max(H * 0.004, p[1]), p[2]]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nv)], phi = u * TAU, info = sample(phi, q.r, q.h)
      const band = 0.5 + 0.5 * Math.sin(q.r * zones * Math.PI + 0.8 * noise(Math.cos(phi) * 2 + seed, Math.sin(phi) * 2, 0))
      const rim = smooth(0.8, 1, q.r)
      const baseC = mixc(C.rind(clamp(0.12 + q.r * 0.58 + band * 0.24)), C.margin, rim * 0.78)
      const col = mixc(baseC, pal.glow, info.vn * 0.45)
      m.root(centre, UP, false).bind(0, 0).flex(0)
      m.skin(0.32 + rim * 0.35 + info.vn * 0.2, 0.24 + info.vn * 0.45, 0.08)
      m.ink(ctx.mark(col, p, q.r), 0.62 + 0.38 * smooth(0.15, 0.95, q.r))
      m.glow(rim > 0.65 ? pal.glow2 : pal.glow, clamp(info.vn * 0.72 + (q.edge === 1 ? 0.55 : rim * 0.28)) * lit)
    },
  })

  // Clustered odontioid wart-papillae across the mature heart of the crust patch (leaving quiet borders).
  const nW = ctx.count(warts)
  for (let i = 0; i < nW; i++) {
    const q = Math.sqrt((i + 0.4) / nW) * 0.72, phi = i * GOLDEN + seed
    if (noise(Math.cos(phi) * 2.5 + seed, Math.sin(phi) * 2.5, q * 4) < -0.1) continue
    const info = sample(phi, q, 0.92), sz = thickness * rng.range(0.55, 1.35)
    if (info.p[1] < H * 0.025) continue
    turned(m, mad(info.p, info.s.n, -sz * 0.35), info.s.n, sz, PROFILES.nub, {
      sides: 5,
      paint: v => {
        m.root(centre, UP, false).bind(0, 0).flex(0)
        m.skin(0.45, 0.55).ink(C.wart(0.2 + v * 0.75), 0.6 + 0.4 * v).glow(pal.glow2, v * v * 0.38 * lit)
      },
    })
  }

  // Effused-reflexed curling parchment curtains peeling cleanly off the crust border!
  if (lipReach > H * 0.015) {
    const arcCenter = lipSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
    const arcHalf = rng.range(0.68, 1.18), uSteps = ctx.k(28, 12), vSteps = ctx.k(8, 4)
    const waves = rng.int(5, 9)
    const lipAt = (u, v) => {
      const phi = arcCenter + (u - 0.5) * 2 * arcHalf
      const base = sample(phi, 0.94, 0.85), s = base.s
      const env = Math.sin(Math.PI * u) ** 0.72
      const reach = lipReach * env
      // Peel outward along the bark normal and curl gracefully downward/outward like oak curtain crust.
      const outD = safeDir(add(mul(s.n, 0.85), [0, lipSide * 0.25 - 0.25, 0]))
      const curlD = safeDir(add(outD, [0, -0.72, 0]))
      const ruffle = reach * 0.18 * Math.sin(u * waves * Math.PI + seed) * (v ** 1.4)
      const p = add(
        mad(base.p, s.n, -thickness * 0.35 * (1 - v)),
        add(mul(outD, reach * v * 0.72), add(mul(curlD, reach * v * v * 0.42), mul(s.tS, ruffle))),
      )
      return { p: [p[0], Math.max(H * 0.01, p[1]), p[2]], env, u, v, phi }
    }
    surface(m, uSteps, vSteps, (u, v) => lipAt(u, v).p, {
      thin: true,
      paint: (u, v, p) => {
        const band = 0.5 + 0.5 * Math.sin(v * 14 + u * 5 + seed), hem = smooth(0.75, 1, v)
        const c = mixc(C.rind(clamp(0.25 + v * 0.55 + band * 0.2)), C.margin, hem * 0.82)
        m.root(centre, UP, false).bind(0, 0).flex(lipReach * 0.16, v, phase + u * 0.35)
        m.skin(0.62, 0.42, 0.12).ink(ctx.mark(c, p, v), 0.65 + 0.35 * v)
        m.glow(hem > 0.6 ? pal.glow2 : pal.glow, (hem * 0.72 + band * 0.14 * v) * lit)
      },
    })
    // Luminous micro dew-beads seated directly along the curling curtain hem (matching hem's exact flex!).
    const nBeads = ctx.count(7)
    for (let i = 0; i < nBeads; i++) {
      const u = mix(0.14, 0.86, (i + 0.5) / nBeads), tip = lipAt(u, 0.98)
      if (tip.p[1] < H * 0.025) continue
      const br = clamp(lipReach * 0.095 * tip.env, H * 0.005, H * 0.02)
      turned(m, tip.p, [0, -1, 0], br, PROFILES.drop, {
        sides: 6,
        paint: v => {
          m.root(centre, UP, false).bind(0, 0).flex(lipReach * 0.16, 0.98, phase + u * 0.35)
          m.skin(0.75, 1, 0.25).ink(pal.tip, 0.85 + 0.15 * v).glow(pal.glow2, (0.65 + 0.35 * v) * lit)
        },
      })
    }
  }
  m.at()
}

export function buildRindveil(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ underside: 3, slab: 2.8, fallen: 2.4, cradle: 2.2 }))
  const a0 = rng.range(0, TAU), patches = Math.round(clamp(g.patches ?? 5, 3, 9))
  const curtain = clamp(g.curtain ?? 0.12, 0.04, 0.22), warts = Math.round(clamp(g.warts ?? 26, 8, 52))
  const seed = rng.range(1, 80), spread = clamp(g.spread ?? 0.6, 0.2, 1)

  if (plan === 'slab') {
    // Broad flattened slab of peeling ancient bark standing vertically, faces painted with crust maps & curtains.
    const r = H * mix(0.24, 0.32, spread), centre = [0, 0, 0]
    const lean = [Math.cos(a0) * H * 0.1, 0, Math.sin(a0) * H * 0.1]
    const pts = curve([[0, 0, 0], [lean[0] * 0.4, H * 0.35, lean[2] * 0.4], [lean[0] * 0.9, H * 0.72, lean[2] * 0.9], [lean[0], H * 0.96, lean[2]]], ctx.k(24, 10))
    const slab = woodLimb(ctx, m, pts, t => r * mix(1.16, 0.74, t ** 0.9) * (1 + 0.24 * Math.exp(-t * 10)), { centre, seed, sides: 30, steps: 26, flat: 0.42, capStart: 'flat', capEnd: 'broken', veinGlow: 0.22 })
    groundRoots(ctx, m, foot(r * 0.85))
    for (let i = 0; i < patches; i++) {
      const t = mix(0.18, 0.84, (i + 0.5) / patches) + rng.range(-0.04, 0.04)
      const ang = (i % 2 ? Math.PI * 0.5 : -Math.PI * 0.5) + rng.range(-0.45, 0.45)
      crustPatch(ctx, m, slab, t, ang, rng.range(0.14, 0.24), rng.range(0.65, 1.15), {
        centre, thickness: H * rng.range(0.013, 0.021), warts: Math.round(warts * 0.8),
        lipReach: H * curtain * rng.range(0.65, 1.15), lipSide: i % 2 ? 1 : -1,
        zones: rng.int(5, 9), seed: seed + i * 7.3, phase: i / patches,
      })
    }
    return
  }

  if (plan === 'fallen') {
    // Tilted cleft fallen log propped up on a gnarled root-knee so its broad underside & flanks show off crust patches.
    const dir = [Math.cos(a0), 0, Math.sin(a0)], r = H * 0.21, L = H * mix(1.2, 1.65, spread), centre = [0, 0, 0]
    const pts = curve([
      mad([0, r * 0.85, 0], dir, -L * 0.48),
      mad([0, H * 0.36, 0], dir, -L * 0.1),
      mad([0, H * 0.58, 0], dir, L * 0.24),
      mad([0, H * 0.72, 0], dir, L * 0.52),
    ], ctx.k(24, 10))
    const log = woodLimb(ctx, m, pts, t => r * mix(1.12, 0.72, t), { centre, seed, veinGlow: 0.24, capStart: 'round', capEnd: 'broken' })
    // Propping dead root-leg under the raised section so the tilted log is firmly grounded.
    const prop = log.surf(0.62, Math.PI)
    woodLimb(ctx, m, [[prop.p[0] + dir[2] * r * 0.6, 0, prop.p[2] - dir[0] * r * 0.6], prop.f.o], t => r * mix(0.44, 0.32, t), { centre, seed: seed + 13, sides: 10, steps: 8, capStart: 'flat', capEnd: 'round' })
    for (let i = 0; i < patches; i++) {
      const t = mix(0.16, 0.86, (i + 0.5) / patches)
      const ang = (i % 2 === 0 ? 0.4 : -0.6) + rng.range(-0.55, 0.55)
      crustPatch(ctx, m, log, t, ang, rng.range(0.14, 0.23), rng.range(0.75, 1.25), {
        centre, thickness: H * rng.range(0.011, 0.019), warts: Math.round(warts * 0.8),
        lipReach: H * curtain * rng.range(0.6, 1.1), lipSide: -1,
        zones: rng.int(5, 9), seed: seed + i * 6.7, phase: i / patches,
      })
    }
    return
  }

  if (plan === 'cradle') {
    // Split twin forked dead snag framing a crust-lined hollow cleft.
    const side = [Math.cos(a0), 0, Math.sin(a0)], r = H * 0.14, centre = [0, 0, 0]
    const trunks = [-1, 1].map((s, idx) => {
      const h = H * (idx === 0 ? 0.96 : rng.range(0.72, 0.86))
      const pts = curve([
        [side[0] * s * r * 0.35, 0, side[2] * s * r * 0.35],
        [side[0] * s * r * 1.15, h * 0.42, side[2] * s * r * 1.15],
        [side[0] * s * r * 1.65, h * 0.78, side[2] * s * r * 1.65],
        [side[0] * s * r * 1.45, h, side[2] * s * r * 1.45],
      ], ctx.k(20, 9))
      return woodLimb(ctx, m, pts, t => r * mix(1.15, 0.58, t), { centre, seed: seed + idx * 19, sides: 20, steps: 20, capStart: 'flat', capEnd: 'broken', veinGlow: 0.25 })
    })
    groundRoots(ctx, m, foot(r * 1.5))
    for (let i = 0; i < patches; i++) {
      const host = trunks[i % 2], t = mix(0.2, 0.82, Math.floor(i / 2) / Math.max(1, Math.ceil(patches / 2) - 1))
      const ang = a0 + (i % 2 ? 0.7 : -0.7) + rng.range(-0.6, 0.6)
      crustPatch(ctx, m, host, t, ang, rng.range(0.16, 0.26), rng.range(0.75, 1.25), {
        centre, thickness: H * rng.range(0.011, 0.018), warts: Math.round(warts * 0.75),
        lipReach: H * curtain * rng.range(0.65, 1.05), lipSide: -1,
        zones: rng.int(5, 8), seed: seed + i * 8.1, phase: i / patches,
      })
    }
    return
  }

  // Default plan 'underside': sweeping diagonal arched dead limb displaying its crusted underside & hanging curtains!
  const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
  const span = H * mix(0.55, 0.76, spread), w = H * 0.135, centre = [-dir[0] * span * 0.55, 0, -dir[2] * span * 0.55]
  const pts = curve([
    mad([0, 0, 0], dir, -span * 0.85),
    add(mul(dir, -span * 0.65), [0, H * 0.42, 0]),
    add(mul(dir, -span * 0.08), add([0, H * 0.84, 0], mul(side, H * 0.07))),
    add(mul(dir, span * 0.55), add([0, H * 0.88, 0], mul(side, -H * 0.05))),
    add(mul(dir, span * 0.95), [0, H * 0.72, 0]),
  ], ctx.k(28, 12))
  const limb = woodLimb(ctx, m, pts, t => w * mix(1.22, 0.52, t ** 0.85) * (1 + 0.5 * Math.exp(-t * 14)), { centre, seed, sides: 24, steps: 26, capStart: 'flat', capEnd: 'broken', veinGlow: 0.25 })
  groundRoots(ctx, m, foot(w * 1.4, pts[0]))
  // Aim crust sheets right across the visible flanks and hanging underside of the arched bough.
  for (let i = 0; i < patches; i++) {
    const t = mix(0.22, 0.88, (i + 0.5) / patches)
    const f = limb.at(t)
    const downA = Math.atan2(dot([0, -1, 0], f.z), dot([0, -1, 0], f.x))
    const ang = downA + (i % 2 ? 0.55 : -0.55) + rng.range(-0.35, 0.35)
    crustPatch(ctx, m, limb, t, ang, rng.range(0.13, 0.22), rng.range(0.85, 1.35), {
      centre, thickness: H * rng.range(0.012, 0.02), warts: Math.round(warts * 0.85),
      lipReach: H * curtain * rng.range(0.75, 1.25), lipSide: -1,
      zones: rng.int(5, 9), seed: seed + i * 7.9, phase: i / patches,
    })
  }
}

// ============================================================================
// 3. GALLSTARS — Rusts and smut fungi (rusts-smuts)
//    Pitted woody galls exploding with translucent curling gelatinous spore-horns
//    (cedar-apple rust) and clustered glossy split silvery-slate smut tumours.
// ============================================================================

const rustColours = ctx => ctx.once('gf-rust-col', r => {
  const p = ctx.pal
  return {
    gall: ramp([tint(p.base, 0.72), tune(p.stem, -0.1, 0.72), tune(p.top, -0.08, 0.82)]),
    horn: ramp([tune(p.disc, -0.06, 1.35), p.disc, p.rim, p.tip]),
    smut: ramp([tune(p.base, 0.14, 0.45), tune(p.rim, -0.18, 0.48), tune(p.thread, -0.06, 0.38)]),
    crack: ramp([tint(p.base, 0.35), tune(p.throat, -0.06, 1.25), p.glow2]),
    husk: ramp([tune(p.base, 0.08, 0.5), tune(p.top, -0.1, 0.42), tune(p.rim, -0.18, 0.36)]),
  }
})

/** One undulating fluted gelatinous telial spore-horn bursting out of a gall dimple, with a glowing braided inner canal. */
function telialHorn(ctx, m, exitP, dir, L, r0, {
  curl = 0.75, bindFlex = 0.18, bindPhase = 0.1, phase = 0, seed = 1,
} = {}) {
  const { rng, pal } = ctx, C = rustColours(ctx), lit = ctx.lit
  const d0 = safeDir(dir), side1 = perp(d0), side2 = cross(d0, side1)
  const ph1 = rng.range(0, TAU), ph2 = rng.range(0, TAU)
  const steps = ctx.k(11, 6), pts = [mad(exitP, d0, -r0 * 0.75)]
  let p = exitP, d = d0
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const w1 = Math.sin(t * 5.2 + ph1) * curl * 0.42
    const w2 = Math.cos(t * 4.4 + ph2) * curl * 0.32
    d = safeDir(add(d, add(mul(side1, w1 / steps * 3.2), add(mul(side2, w2 / steps * 3.2), [0, -0.28 * t / steps * 2.5, 0]))))
    p = mad(p, d, L / steps)
    pts.push(p)
  }
  const clean = cleanPath(pts), sway = L * 0.24

  // Inner glowing braided spore-canal inside the translucent horn, sharing the exact same pivot & flex(t).
  m.at()
  const corePts = clean.slice(0, Math.max(3, clean.length - 1))
  tube(m, corePts, {
    keepRoot: true, sides: 4, cap: 'point',
    radius: t => r0 * 0.36 * (1 - t * 0.65) * (1 + 0.25 * Math.sin(t * 22 + seed)),
    paint: t => {
      m.anchor(exitP, d0).bind(bindFlex, bindPhase).flex(sway, t * 0.9, phase)
      m.skin(0.75, 0.85).ink(pal.tip, 0.9).glow(t > 0.55 ? pal.glow2 : pal.glow, (0.45 + 0.55 * t) * lit)
    },
  })

  // Outer wet fluted translucent gelatinous spore-horn.
  glassTube(m, clean, {
    keepRoot: true, sides: ctx.sides(8), cap: 'point', twist: rng.range(-1.8, 1.8),
    radius: t => r0 * (1.15 - t * 0.88) * (1 + 0.28 * Math.exp(-t * 14) + 0.1 * Math.sin(t * 18 + seed)),
    section: a => 1 + 0.14 * Math.cos(a * 5),
    paint: (t, a) => {
      const flute = 0.5 + 0.5 * Math.cos(a * 5)
      m.anchor(exitP, d0).bind(bindFlex, bindPhase).flex(sway, t, phase)
      m.skin(mix(0.58, 0.82, t), 0.98, 0.18)
      m.ink(C.horn(clamp(0.15 + t * 0.72 + flute * 0.12)), 0.78 + 0.22 * t)
      m.glow(t > 0.62 ? pal.glow2 : pal.glow, (0.2 + t * 0.65) * lit)
    },
  })
  m.at()
}

/** Pitted woody cedar-apple rust gall erupting radially through flared peridial collars into curling gelatinous horns. */
function rustGall(ctx, m, center, R, {
  horns = 22, hornLen = 2.6, curl = 0.75, bindFlex = 0.15, bindPhase = 0.1, seed = 1, skipDir = null,
} = {}) {
  const { rng, pal, height: H } = ctx, C = rustColours(ctx), lit = ctx.lit
  const nH = Math.max(8, ctx.count(horns)), exits = []
  for (let i = 0; i < nH; i++) {
    const y = 1 - (i + 0.5) / nH * 1.82, rr = Math.sqrt(Math.max(0.001, 1 - y * y)), a = i * GOLDEN + seed
    const d = safeDir([Math.cos(a) * rr, y, Math.sin(a) * rr])
    if (skipDir && dot(d, skipDir) > 0.78) continue
    exits.push({ d, r: R * rng.range(0.14, 0.21), ph: (i * 0.29 + seed) % 1 })
  }

  // Pitted woody gall sphere with recessed dimples where every horn bursts out.
  const nu = ctx.k(30, 14), nv = ctx.k(18, 9)
  const radAt = d => {
    let r = 1 + 0.08 * fbm(d[0] * 2.8 + seed, d[1] * 2.8, d[2] * 2.8, 3)
    for (const e of exits) {
      const al = dot(d, e.d)
      if (al > 0.86) r -= smooth(0.86, 0.99, al) * 0.14
    }
    return R * r
  }
  m.at()
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const d = [Math.cos(a) * sb, -Math.cos(b), Math.sin(a) * sb], rr = radAt(d)
    const p = mad(center, d, rr)
    return [p[0], Math.max(H * 0.008, p[1]), p[2]]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const d = safeDir(sub(p, center)), n = fbm(d[0] * 4 + seed, d[1] * 4, d[2] * 4, 2)
      let pit = 0
      for (const e of exits) pit = Math.max(pit, smooth(0.88, 0.99, dot(d, e.d)))
      const col = mixc(C.gall(clamp(0.2 + (n + 0.5) * 0.6)), C.horn(0.35), pit * 0.72)
      m.root(center, UP, false).bind(bindFlex, bindPhase).flex(0).skin(0.18 + pit * 0.3, 0.28 + pit * 0.35)
      m.ink(ctx.mark(col, p, v), 0.52 + 0.45 * smooth(-0.7, 0.6, d[1]) * (1 - pit * 0.35))
      m.glow(pal.glow, pit * 0.48 * lit)
    },
  })

  // Flared split peridial collars + curling gelatinous spore-horns erupting from every crater.
  const cupProf = [[0, -0.35], [0.95, -0.2], [1.18, 0.25], [1.28, 0.65], [0.95, 0.68], [0.75, 0.25], [0, 0.1]]
  for (let i = 0; i < exits.length; i++) {
    const e = exits[i], rr = radAt(e.d), seat = mad(center, e.d, rr * 0.96)
    if (seat[1] < H * 0.02) continue
    turned(m, seat, e.d, e.r * 0.85, cupProf, {
      sides: 6, section: t => 1 + 0.16 * Math.cos(t * 5),
      paint: v => {
        m.root(center, UP, false).bind(bindFlex, bindPhase).flex(0)
        m.skin(0.32, 0.35).ink(C.gall(0.45 + v * 0.5), 0.6 + 0.4 * v).glow(pal.glow, v * 0.25 * lit)
      },
    })
    const L = R * hornLen * rng.range(0.68, 1.28)
    telialHorn(ctx, m, seat, e.d, L, e.r * 0.78, { curl, bindFlex, bindPhase, phase: e.ph, seed: seed + i * 3.1 })
  }
}

/** Clustered glossy, taut silvery-plum corn-smut tumours bulging from a host stalk with glowing spore-cracks and peeling husks. */
function smutCob(ctx, m, pts, t0, t1, rHost, {
  tumours = 18, tongues = 6, bindFlex = 0.2, bindPhase = 0.1, seed = 1,
} = {}) {
  const { rng, pal, height: H } = ctx, C = rustColours(ctx), lit = ctx.lit
  const fs = frames(cleanPath(pts)), N = fs.length - 1
  const atF = t => fs[Math.min(N, Math.max(0, Math.round(clamp(t) * N)))]

  // Torn dried papery host husk-bracts flaring back around the base of the smut eruption.
  const nHusk = rng.int(4, 6), baseF = atF(t0)
  for (let i = 0; i < nHusk; i++) {
    const a = i / nHusk * TAU + seed + rng.range(-0.2, 0.2)
    const out = safeDir(add(mul(baseF.x, Math.cos(a)), mul(baseF.z, Math.sin(a))))
    const side = safeDir(cross(baseF.y, out))
    const L = rHost * rng.range(4.2, 6.4), W = rHost * rng.range(0.95, 1.45)
    m.at()
    surface(m, 5, ctx.k(9, 5), (u, v) => {
      const s = u * 2 - 1, wv = W * Math.sin(Math.PI * clamp(0.14 + v * 0.86)) ** 0.7
      const peel = L * (0.25 * v + 0.75 * v * v) * 0.72
      const rise = L * v * (0.88 - 0.42 * v)
      const p = add(baseF.o, add(mul(out, rHost * 0.82 + peel), add(mul(baseF.y, rise), mul(side, s * wv))))
      return [p[0], Math.max(H * 0.008, p[1]), p[2]]
    }, {
      thin: true,
      paint: (u, v, p) => {
        m.root(baseF.o, UP, false).bind(t0 * bindFlex, bindPhase).flex(L * 0.12, v, i / nHusk)
        m.skin(0.35, 0.18).ink(C.husk(0.2 + v * 0.72), 0.55 + 0.45 * v).glow()
      },
    })
  }

  // Crowded bloated glossy smut-blister lobes bulging out along the upper cob.
  const nT = Math.max(8, ctx.count(tumours))
  for (let i = 0; i < nT; i++) {
    const u = i / Math.max(1, nT - 1), t = mix(t0 + 0.04, t1, u)
    const f = atF(t), a = i * GOLDEN + seed
    const out = safeDir(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))))
    const tilt = safeDir(add(out, mul(f.y, rng.range(-0.15, 0.45))))
    const env = Math.sin(Math.PI * clamp(u * 0.88 + 0.08)) ** 0.55
    const r = rHost * rng.range(1.15, 2.05) * (0.65 + 0.48 * env)
    const seat = mad(f.o, out, rHost * 0.55), split = i % 3 === 0
    const fl = t * bindFlex, nu = ctx.k(18, 9), nv = ctx.k(12, 6)
    const bf = safeFrame(seat, tilt)
    m.at(bf, r)
    surface(m, nu, nv, (uu, vv) => {
      const ang = uu * TAU, b = vv * Math.PI, sb = Math.sin(b)
      const cleft = split ? Math.exp(-((Math.sin(ang) * 4.2) ** 2)) * smooth(0.35, 0.88, vv) * 0.24 : 0
      const k = 1 - cleft + 0.08 * Math.sin(ang * 3 + i) * sb + 0.06 * Math.cos(b * 3 + seed) * sb
      const stretch = 1.15 + 0.2 * (i % 2)
      return [Math.cos(ang) * sb * k, (1 - Math.cos(b)) * 0.82 * stretch * k - 0.18, Math.sin(ang) * sb * k]
    }, {
      loop: true,
      paint: (uu, vv, p) => {
        const ang = uu * TAU, wp = m.world(p)
        const crack = split ? smooth(0.35, 0.88, vv) * Math.exp(-((Math.sin(ang) * 4.8) ** 2)) : 0
        const vein = Math.abs(Math.sin(ang * 4 + vv * 6 + i)) ** 10 * smooth(0.2, 0.85, vv)
        const skinC = mixc(C.smut(clamp(0.18 + vv * 0.65)), C.crack(0.2 + crack * 0.75), crack * 0.92)
        m.anchor(f.o, UP); m.part = 0; m.bind(fl, bindPhase).flex(0)
        m.skin(0.38 + crack * 0.4, 0.92 - crack * 0.45, 0.42 * (1 - crack))
        m.ink(ctx.mark(skinC, wp, vv), 0.58 + 0.42 * vv * (1 - crack * 0.3))
        m.glow(crack > 0.3 ? pal.glow2 : pal.glow, clamp(crack * 0.88 + vein * 0.22) * lit)
      },
    })
    m.at()
  }

  // Short vibrant translucent rust-tongues forcing out between the split smut tumours.
  const nH = Math.max(2, ctx.count(tongues))
  for (let i = 0; i < nH; i++) {
    const t = mix(t0 + 0.14, t1 - 0.06, (i + 0.5) / nH), f = atF(t)
    const a = i * GOLDEN * 1.7 + seed + 0.5, out = safeDir(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))))
    const exit = mad(f.o, out, rHost * 0.85)
    telialHorn(ctx, m, exit, safeDir(add(out, [0, 0.35, 0])), rHost * rng.range(3.2, 5.4), rHost * 0.36, {
      curl: 0.85, bindFlex: t * bindFlex, bindPhase, phase: (i / nH + 0.3) % 1, seed: seed + i * 5,
    })
  }
}

export function buildGallstar(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cedarstar: 3.2, smutcob: 2.6, witchesbroom: 2.2, crown: 2.4 }))
  const a0 = rng.range(0, TAU), horns = Math.round(clamp(g.horns ?? 22, 10, 34))
  const hornLen = clamp(g.hornLen ?? 2.6, 1.4, 3.8), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  if (plan === 'smutcob') {
    const nSt = rng.int(2, 3), r0 = H * 0.048
    groundRoots(ctx, m, foot(r0 * 2.2))
    myceliumPad(ctx, m, [0, 0, 0], r0 * 2.5, { cords: 5, reach: 1.7, glow: 0.28, seed })
    for (let i = 0; i < nSt; i++) {
      const a = a0 + i * 2.25 + rng.range(-0.25, 0.25), sc = i === 0 ? 1 : mix(0.76, 0.54, i / nSt)
      const h = H * sc * 0.88, off = i === 0 ? 0 : H * 0.1 * (0.6 + spread * 0.5)
      const base = [Math.cos(a) * off, 0, Math.sin(a) * off]
      const sp = growCurve(rng, base, safeDir([Math.cos(a) * (0.2 + i * 0.22), 1, Math.sin(a) * (0.2 + i * 0.22)]), h, { goal: safeDir([Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18]), pull: 1.4, wander: 0.22, steps: ctx.k(16, 8) })
      const fl = 0.22 * sc
      woodLimb(ctx, m, sp.pts, t => r0 * sc * mix(1.25, 0.72, t), { seed: seed + i * 11, sides: 12, steps: 14, flexAt: t => t * fl, phase: i / nSt, capStart: 'flat', capEnd: 'round' })
      smutCob(ctx, m, sp.pts, 0.34, 0.94, r0 * sc, {
        tumours: Math.round(18 * sc), tongues: Math.round(6 * sc),
        bindFlex: fl, bindPhase: i / nSt, seed: seed + i * 17,
      })
    }
    return
  }

  if (plan === 'witchesbroom') {
    const r0 = H * 0.068, knotP = [Math.cos(a0) * H * 0.06, H * 0.34, Math.sin(a0) * H * 0.06]
    const trunkPts = curve([[0, 0, 0], [knotP[0] * 0.4, H * 0.16, knotP[2] * 0.4], knotP], ctx.k(12, 6))
    woodLimb(ctx, m, trunkPts, t => r0 * mix(1.3, 1.05, t) * (1 + 0.4 * smooth(0.72, 1, t)), { seed, sides: 14, steps: 12, flexAt: t => t * 0.1, phase: 0.1, capStart: 'flat', capEnd: 'round' })
    groundRoots(ctx, m, foot(r0 * 1.8))
    // Swollen canker gall at the fork bursting with short rust horns.
    rustGall(ctx, m, knotP, r0 * 1.65, { horns: Math.round(horns * 0.65), hornLen: hornLen * 0.8, curl: 0.85, bindFlex: 0.1, bindPhase: 0.1, seed, skipDir: [0, -1, 0] })
    // Dense contorted broom of 9-13 gnarled twigs erupting upward from the swollen canker-knot.
    const twigs = rng.int(9, 13)
    for (let i = 0; i < twigs; i++) {
      const q = Math.sqrt((i + 0.3) / twigs), a = a0 + i * GOLDEN
      const dir = safeDir([Math.cos(a) * mix(0.18, 0.92 * spread, q), 1, Math.sin(a) * mix(0.18, 0.92 * spread, q)])
      const L = H * mix(0.64, 0.36, q) * rng.range(0.84, 1.14)
      const sp = growCurve(rng, knotP, dir, L, { goal: safeDir([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), pull: 1.5, wander: 0.58, steps: ctx.k(11, 6), floor: H * 0.08 })
      woodLimb(ctx, m, sp.pts, t => r0 * mix(0.42, 0.13, t), { seed: seed + i * 7, sides: 8, steps: 10, flexAt: t => 0.1 + t * 0.25, phase: 0.1, capStart: 'flat', capEnd: 'round' })
      // Satellite rust-gall stars on 3 of the broom twigs, blister pustules on the rest.
      if (i < 3) {
        const tG = rng.range(0.52, 0.82), gP = atPath(sp.pts, tG).p
        rustGall(ctx, m, gP, H * mix(0.095, 0.068, i / 3), { horns: Math.round(horns * 0.55), hornLen: hornLen * 0.85, curl: 0.9, bindFlex: 0.1 + tG * 0.25, bindPhase: 0.1, seed: seed + i * 13 })
      } else {
        const tH = rng.range(0.45, 0.85), at = atPath(sp.pts, tH)
        telialHorn(ctx, m, at.p, safeDir(add(perp(at.d), [0, 0.3, 0])), H * rng.range(0.1, 0.18), r0 * 0.22, { curl: 0.95, bindFlex: 0.1 + tH * 0.25, bindPhase: 0.1, phase: i / twigs, seed: seed + i })
      }
    }
    return
  }

  if (plan === 'crown') {
    // Monumental hybrid split gall-crown perched on a twisted forked woody stem: smut blisters below, blazing rust horns above!
    const r0 = H * 0.062, topP = [Math.cos(a0) * H * 0.06, H * 0.52, Math.sin(a0) * H * 0.06]
    const sp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.22, 1, Math.sin(a0) * 0.22]), H * 0.54, { goal: UP, pull: 1.3, wander: 0.28, steps: ctx.k(16, 8) })
    woodLimb(ctx, m, sp.pts, t => r0 * mix(1.32, 0.95, t) * (1 + 0.5 * Math.exp(-t * 12)), { seed, sides: 14, steps: 14, flexAt: t => t * 0.16, phase: 0.1, capStart: 'flat', capEnd: 'round' })
    groundRoots(ctx, m, foot(r0 * 1.9))
    smutCob(ctx, m, sp.pts, 0.45, 0.92, r0 * 0.98, { tumours: 14, tongues: 5, bindFlex: 0.16, bindPhase: 0.1, seed: seed + 4 })
    rustGall(ctx, m, sp.top, H * 0.165, { horns: Math.round(horns * 1.15), hornLen: hornLen * 1.05, curl: 0.82, bindFlex: 0.16, bindPhase: 0.1, seed, skipDir: [0, -1, 0] })
    return
  }

  // Default plan 'cedarstar': gnarled forked host branch bearing 2-4 explosive cedar-apple rust horn-stars!
  const r0 = H * 0.056, mainSp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.28, 1, Math.sin(a0) * 0.28]), H * 0.78, { goal: safeDir([Math.cos(a0) * 0.18, 1, Math.sin(a0) * 0.18]), pull: 1.1, wander: 0.35, steps: ctx.k(18, 9) })
  woodLimb(ctx, m, mainSp.pts, t => r0 * mix(1.35, 0.45, t) * (1 + 0.55 * Math.exp(-t * 14)), { seed, sides: 14, steps: 16, flexAt: t => t * 0.18, phase: 0.1, capStart: 'flat', capEnd: 'round' })
  groundRoots(ctx, m, foot(r0 * 1.8))

  // Hero gall perched boldly on the main branch.
  const heroAt = atPath(mainSp.pts, 0.78)
  rustGall(ctx, m, heroAt.p, H * 0.145, { horns, hornLen, curl: 0.78, bindFlex: 0.14, bindPhase: 0.1, seed })

  // 2-3 spreading gnarled side twigs carrying staggered satellite rust-gall stars!
  const nSide = rng.int(2, 3)
  for (let i = 0; i < nSide; i++) {
    const t = mix(0.36, 0.72, i / Math.max(1, nSide - 1)), b = atPath(mainSp.pts, t)
    const az = a0 + (i + 1) * 2.15 + rng.range(-0.25, 0.25)
    const dir = safeDir([Math.cos(az) * mix(0.65, 1.05, spread), rng.range(0.32, 0.75), Math.sin(az) * mix(0.65, 1.05, spread)])
    const L = H * rng.range(0.28, 0.46)
    const subSp = growCurve(rng, b.p, dir, L, { goal: safeDir([Math.cos(az) * 0.65, 0.55, Math.sin(az) * 0.65]), pull: 1.1, wander: 0.35, steps: ctx.k(10, 5), floor: H * 0.18 })
    woodLimb(ctx, m, subSp.pts, u => r0 * mix(0.55, 0.22, u), { seed: seed + (i + 1) * 13, sides: 9, steps: 9, flexAt: u => t * 0.18 + u * 0.12, phase: 0.1, capStart: 'flat', capEnd: 'round' })
    const tG = rng.range(0.62, 0.88), gP = atPath(subSp.pts, tG).p
    rustGall(ctx, m, gP, H * mix(0.105, 0.072, i / nSide), {
      horns: Math.max(9, Math.round(horns * mix(0.7, 0.48, i / nSide))),
      hornLen: hornLen * rng.range(0.82, 1.04), curl: 0.85,
      bindFlex: t * 0.18 + tG * 0.12, bindPhase: 0.1, seed: seed + (i + 1) * 19,
    })
  }
}
