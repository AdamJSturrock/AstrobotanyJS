// Wood- and host-dwelling fungi for gaps-fungi:
//   buildShellfan (oyster-mushrooms), buildRindveil (crust-fungi), buildGallstar (rusts-smuts).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { ramp, tune } from '../core/color.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import {
  attachStem, atPath, cleanPath, evenPath, foot, glassTube, groundRoots, growCurve,
  mixc, myceliumPad, nearestOnPaths, rooted, safeDir, safeFrame, seal, solidTube, tint, UP, woodColours, woodLimb,
} from './gaps-fungi.js'

// ============================================================================
// 1. SHELLFANS — Oyster mushrooms (oyster-mushrooms)
//    Lush tiered rosettes of silky pearlescent shell fans with true decurrent
//    gills running down lateral stubs (plus stout king-oyster clumps) and
//    luminous nacre pearls cradled in gill clefts.
// ============================================================================

const oysterColours = ctx => ctx.once('gf-oyster-col', r => {
  const p = ctx.pal, mode = r.int(0, 2)
  const cap = mode === 0
    ? ramp([tune(p.stem, -0.1, 0.95), tune(p.top, 0.02, 0.92), p.disc, p.rim])
    : mode === 1
      ? ramp([tune(p.disc, -0.22, 1.15), p.disc, tune(p.rim, 0.02, 0.95), p.thread])
      : ramp([tune(p.base, 0.08, 0.78), tune(p.top, 0.04, 0.88), tune(p.rim, -0.02, 0.88), p.thread])
  const gill = ramp([tune(p.rim, -0.26, 0.88), tune(p.rim, -0.05, 0.92), p.thread])
  const stub = ramp([tune(p.base, 0.06, 0.65), tune(p.rim, -0.14, 0.72), p.thread])
  return { cap, gill, stub, pearl: r.range(0.45, 0.78) }
})

/**
 * One silky, eccentric oyster-mushroom shell fan on frame f (+x projects outward, +y up, origin at lateral stub foot).
 * Broad smooth scallop silhouette + gently undulating rolled-in lip + flared lateral stub + deep decurrent gills + pearls.
 */
function oysterFan(ctx, m, f, R, {
  width = 1.12, lobes = 4, wave = 0.045, roll = 0.14, gills = 24,
  stubDrop = 0.24, cup = 0.14, pearls = 4, hero = true,
  pivot = [0, 0, 0], bindFlex = 0, bindPhase = 0, phase = 0, seed = 1, tone = 0,
} = {}) {
  const { rng, pal } = ctx, C = oysterColours(ctx), lit = ctx.lit
  const cx = 0.46, rx = 0.56, rz = 0.62 * width, ph = seed * 3.17
  const nu = ctx.k(hero ? 44 : 26, 14)

  // Broad, silky asymmetrical kidney/oyster-shell outline: full sweeping front & cheeks, pinched attachment cleft.
  const rimR = a => {
    const ca = Math.cos(a), sa = Math.sin(a)
    const oval = 1 / Math.hypot(ca / rx, sa / rz)
    const cleft = smooth(-0.32, -0.96, ca) * 0.28
    const lobe = 1 + (0.048 * Math.cos(a * lobes + ph) + 0.022 * Math.sin(a * (lobes + 2) - ph)) * smooth(-0.5, 0.35, ca)
    return Math.max(0.12, oval * (1 - cleft) * lobe)
  }
  const ripple = (a, s) => wave * (s ** 2.3) * (Math.sin(a * (lobes + 1) + ph * 1.3) + 0.35 * Math.cos(a * (lobes * 2 - 1) - ph)) * smooth(-0.6, 0.3, Math.cos(a))
  const capLift = (a, s) => {
    const ca = Math.cos(a)
    const rise = cup * (0.22 + 0.78 * smooth(-0.65, 0.7, ca)) * Math.sin(s * Math.PI * 0.78)
    const dome = 0.16 * (1 - (s - 0.38) ** 2 * 2.0) * smooth(0, 0.28, s)
    const dropLip = -roll * 0.58 * smooth(0.74, 1, s) ** 1.5
    return rise + dome + dropLip + ripple(a, s)
  }
  const thick = s => 0.15 * (1 - 0.68 * (s ** 0.85)) + 0.032

  const shellPt = (a, s, top) => {
    const rm = rimR(a), r = rm * s
    const ox = mix(0.05, cx, smooth(0, 0.75, s))
    const x = ox + Math.cos(a) * r
    const z = Math.sin(a) * r
    const yMid = mix(-stubDrop * (top ? 0.16 : 1.0), capLift(a, s), Math.pow(s, top ? 0.62 : 0.76))
    const th = thick(s)
    const y = top
      ? yMid + th * (0.68 + 0.26 * (1 - s)) - 0.042 * Math.exp(-s * s * 8)
      : yMid - th * 0.44 * (1 - s * 0.35)
    return [x, y, z]
  }

  // Closed CCW profile: underside hub (s=0 -> 1) -> smooth rolled-in lip -> silky upper cap (s=1 -> 0).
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
    const curl = Math.sin(q.k * Math.PI) * roll * 0.24 * smooth(-0.4, 0.4, Math.cos(a))
    return [mid[0] + rad[0] * (Math.cos(ang) * h + curl * 0.55), mid[1] + Math.sin(ang) * h - curl * 0.72, mid[2] + rad[2] * (Math.cos(ang) * h + curl * 0.55)]
  }

  const flexAt = s => smooth(0.32, 1, s)
  const swayAmt = 0.055

  // Sealed flared lateral stub bridging cleanly back into the rosette core or bark.
  m.at(f, R)
  const stubPts = [[-0.22, -stubDrop * 1.15, 0], [-0.04, -stubDrop * 0.88, 0], [0.1, -stubDrop * 0.34, 0]]
  solidTube(m, stubPts, {
    keepRoot: true, sides: ctx.sides(8), cap: 'round',
    radius: t => mix(0.11, 0.17, t) * (1 + 0.12 * Math.sin(t * 9)),
    paint: t => {
      m.anchor(pivot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(0)
      m.skin(0.45, 0.28, C.pearl * 0.35).ink(C.stub(0.15 + t * 0.75), 0.58 + 0.38 * t).glow()
    },
  })

  // Closed pearlescent oyster shell body.
  surface(m, nu, nv, (u, v) => posOf(u * TAU, rows[Math.round(v * nv)]), {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nv)], a = u * TAU, wp = m.world(p)
      const n = fbm(p[0] * 3.2 + seed, p[1] * 3.2, p[2] * 3.2, 2)
      const fl = flexAt(q.s)
      m.anchor(pivot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(swayAmt, fl, phase)
      if (q.z === 2) {
        const fib = 0.91 + 0.11 * Math.sin(a * 32 + n * 3.5) * smooth(0.15, 0.85, q.s)
        const zone = 0.5 + 0.5 * Math.sin(q.s * 16 + n * 2.0)
        const c = tint(C.cap(clamp(0.1 + q.s * 0.76 + tone + zone * 0.1)), fib)
        const rimGlow = smooth(0.86, 1, q.s) * 0.28
        m.skin(0.56, 0.52, C.pearl * (0.45 + 0.55 * q.s))
        m.ink(ctx.mark(c, wp, q.s), 0.64 + 0.36 * q.s)
        m.glow(pal.glow, rimGlow * lit)
      } else if (q.z === 1) {
        m.skin(0.68, 0.58, C.pearl).ink(C.cap(0.95), 0.94).glow(pal.glow, 0.42 * lit)
      } else {
        m.skin(0.6, 0.34, C.pearl * 0.4).ink(C.gill(0.18 + q.s * 0.56), 0.4 + 0.38 * q.s)
        m.glow(pal.glow, smooth(0.42, 0.96, q.s) * 0.24 * lit)
      }
    },
  })

  // Crisp 3D decurrent gills sweeping from the lateral stub base out to the rolled oyster lip.
  const nGills = Math.max(10, ctx.count(hero ? gills : Math.round(gills * 0.52)))
  const gillSeg = hero ? ctx.k(9, 5) : ctx.k(6, 4)
  for (let i = 0; i < nGills; i++) {
    const f0 = (i + 0.5) / nGills
    const a = mix(-2.45, 2.45, f0)
    const tier = i % 2 === 0 ? 0 : 1
    const sStart = tier === 0 ? 0.04 : 0.42
    const gDepth = (tier === 0 ? 0.105 : 0.062) * (0.68 + 0.32 * Math.cos(a * 0.42))
    surface(m, gillSeg, 2, (u, v) => {
      const s = mix(sStart, 0.96, u)
      const pt = shellPt(a, s, false)
      const env = Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) ** 0.62 * smooth(0, 0.14, 1 - u)
      const crinkle = 0.005 * Math.sin(u * 16 + i * 1.7) * v
      return [pt[0] - Math.sin(a) * crinkle, pt[1] + 0.014 - gDepth * env * v, pt[2] + Math.cos(a) * crinkle]
    }, {
      thin: true,
      paint: (u, v) => {
        const s = mix(sStart, 0.96, u)
        const edge = smooth(0.5, 1, v)
        m.anchor(pivot, UP); m.part = 0
        m.bind(bindFlex, bindPhase).flex(swayAmt, flexAt(s), phase)
        m.skin(0.74, 0.48, C.pearl * 0.9)
        m.ink(C.gill(0.16 + 0.8 * v), 0.34 + 0.62 * v)
        m.glow(edge > 0.72 ? pal.glow2 : pal.glow, edge * (0.34 + 0.54 * smooth(0.22, 0.92, s)) * lit)
      },
    })
  }

  // Luminous nacre oyster pearls cradled on inner decurrent gill clefts of hero shells (closed rooted bead).
  if (hero && pearls > 0) {
    const nP = Math.max(1, ctx.count(pearls))
    const pearlProf = rooted(PROFILES.bead, 0.3)
    for (let i = 0; i < nP; i++) {
      const a = mix(-1.4, 1.4, (i + 0.5) / nP) + rng.range(-0.14, 0.14)
      const s = rng.range(0.32, 0.64), pt = shellPt(a, s, false)
      const pr = rng.range(0.044, 0.07)
      const seat = [pt[0], pt[1] - 0.044, pt[2]]
      turned(m, seat, [0, -1, 0], pr, pearlProf, {
        sides: ctx.sides(8),
        paint: v => {
          m.anchor(pivot, UP); m.part = 0
          m.bind(bindFlex, bindPhase).flex(swayAmt, flexAt(s), phase)
          m.skin(0.7, 1, 0.95).ink(pal.tip, 0.82 + 0.18 * v).glow(pal.glow2, (0.68 + 0.32 * v) * lit)
        },
      })
    }
  }
  m.at()
}

/**
 * Centered/sub-eccentric King Oyster cap (Pleurotus eryngii) crowning a stout velvety curving stem cleanly:
 * plump velvety dome with a shallow central dimple, broad rolled-in silky lip, deep decurrent gill ridges
 * sweeping down the upper stem, and glowing nacre pearls nestled under the gill arch.
 */
function kingOyster(ctx, m, sp, stemR, capR, {
  lobes = 5, wave = 0.04, gills = 26, pearls = 4, hero = true,
  flMax = 0.22, phase = 0, seed = 1, tone = 0,
} = {}) {
  const { rng, pal } = ctx, C = oysterColours(ctx), lit = ctx.lit
  const pts = sp.pts, fs = sp.fs, N = pts.length - 1
  const atS = t => {
    const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, A = fs[i], B = fs[i + 1]
    return { o: lerp(A.o, B.o, k), x: safeDir(lerp(A.x, B.x, k), A.x), y: safeDir(lerp(A.y, B.y, k), A.y), z: safeDir(lerp(A.z, B.z, k), A.z) }
  }

  // Stout velvety club-shaped king-oyster stem: bulbous lower belly tapering cleanly into the cap core (flat-sealed inside so nothing pokes through top!).
  m.at()
  solidTube(m, pts, {
    keepRoot: true, sides: ctx.sides(12), cap: 'none',
    radius: t => stemR * (1.06 + 0.24 * Math.sin(t * Math.PI * 0.85) + 0.34 * Math.exp(-t * 11) - 0.52 * smooth(0.72, 1, t)),
    section: a => 1 + 0.045 * Math.cos(a * 7 + seed),
    paint: (t, a, p) => {
      const f = atS(t)
      m.root(f.o, f.y, false).bind(t * flMax, phase).flex(0).skin(0.45, 0.3, C.pearl * 0.35)
      m.ink(ctx.mark(C.stub(0.14 + t * 0.78), p, t), ctx.ground(p) * (0.68 + 0.32 * t))
      m.glow(pal.glow, smooth(0.74, 1, t) * 0.22 * lit)
    },
  })

  // Cap crowns squarely OVER sp.top, slightly eccentric for unmistakable oyster character!
  const capAxis = safeDir(add(sp.dir, [0, 0.42, 0]))
  const capPos = mad(sp.top, sp.dir, stemR * 0.02)
  const capF = safeFrame(capPos, capAxis)
  const capH = capR * 0.46, rs = clamp(stemR * 0.56 / capR, 0.14, 0.36)
  const ph = seed * 2.13

  const undPt = s => ({ r: mix(rs, 0.94, s ** 0.88), y: mix(-0.4, 0.04, s ** 0.72) * (capH / capR) })
  const topPt = s => ({
    r: mix(0, 0.95, s),
    y: (mix(0.46, 0.9, Math.sin(s * Math.PI * 0.66) ** 0.85) - 0.08 * Math.exp(-s * s * 10)) * (capH / capR),
  })
  const nU = ctx.k(hero ? 8 : 5, 4), nL = 5, nT = ctx.k(hero ? 11 : 7, 5), rows = []
  rows.push({ r: 0, y: -0.46 * (capH / capR), z: 0, s: 0 })
  for (let i = 0; i <= nU; i++) { const s = i / nU, q = undPt(s); rows.push({ r: q.r, y: q.y, z: 0, s }) }
  const loLip = undPt(1), hiLip = topPt(1), midY = (loLip.y + hiLip.y) * 0.5, lipH = (hiLip.y - loLip.y) * 0.5
  for (let i = 1; i < nL; i++) {
    const k = i / nL, ang = -Math.PI * 0.5 + k * Math.PI
    rows.push({ r: 0.95 + Math.cos(ang) * 0.08, y: midY + Math.sin(ang) * lipH - Math.sin(k * Math.PI) * 0.025, z: 1, s: 1, k })
  }
  for (let i = nT; i >= 0; i--) { const s = i / nT, q = topPt(s); rows.push({ r: q.r, y: q.y, z: 2, s }) }

  // Eccentricity shifts outer rim gracefully off-center while keeping hub centered on the stem top.
  const warp = (a, s, r, y) => {
    const ecc = 0.14 * smooth(0.18, 0.95, s)
    const lobe = 1 + 0.055 * Math.cos(a * lobes + ph) * (s ** 1.8) + 0.025 * Math.sin(a * (lobes + 2) - ph) * (s ** 2)
    const wav = wave * 0.7 * Math.sin(a * lobes + ph) * (s ** 2.2)
    return [Math.cos(a) * r * lobe + ecc, y + wav, Math.sin(a) * r * lobe]
  }

  const nv = rows.length - 1, nu = ctx.k(hero ? 42 : 26, 14)
  m.at(capF, capR)
  surface(m, nu, nv, (u, v) => {
    const q = rows[Math.round(v * nv)], a = u * TAU
    return warp(a, q.s, q.r, q.y)
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nv)], a = u * TAU, wp = m.world(p)
      const fl = smooth(0.45, 1, q.s)
      m.anchor(sp.top, UP); m.part = 0
      m.bind(flMax, phase).flex(0.035, fl, phase)
      if (q.z === 2) {
        const zone = 0.5 + 0.5 * Math.sin(q.s * 14 + seed)
        const c = C.cap(clamp(0.12 + q.s * 0.72 + tone + zone * 0.08))
        m.skin(0.54, 0.46, C.pearl * (0.4 + 0.6 * q.s))
        m.ink(ctx.mark(c, wp, q.s), 0.66 + 0.34 * q.s)
        m.glow(pal.glow, smooth(0.84, 1, q.s) * 0.28 * lit)
      } else if (q.z === 1) {
        m.skin(0.66, 0.55, C.pearl).ink(C.cap(0.95), 0.94).glow(pal.glow, 0.4 * lit)
      } else {
        m.skin(0.62, 0.34, C.pearl * 0.4).ink(C.gill(0.2 + q.s * 0.55), 0.42 + 0.38 * q.s)
        m.glow(pal.glow, smooth(0.45, 0.95, q.s) * 0.25 * lit)
      }
    },
  })

  // Crisp decurrent gills sweeping from the upper stem waist out to the rolled-in cap margin.
  const nG = Math.max(12, ctx.count(hero ? gills : Math.round(gills * 0.5)))
  const gSeg = hero ? ctx.k(9, 5) : 5
  for (let i = 0; i < nG; i++) {
    const a = i / nG * TAU + rng.range(-0.015, 0.015)
    const tier = i % 2 === 0 ? 0 : 1
    const s0 = tier === 0 ? 0.02 : 0.44
    const depth = tier === 0 ? 0.115 : 0.068
    surface(m, gSeg, 2, (u, v) => {
      const s = mix(s0, 0.94, u), q = undPt(s), pt = warp(a, s, q.r, q.y)
      const env = Math.sin(Math.PI * clamp(u * 0.95 + 0.03)) ** 0.58 * smooth(0, 0.14, 1 - u)
      return [pt[0], pt[1] + 0.016 - depth * env * v, pt[2]]
    }, {
      thin: true,
      paint: (u, v) => {
        const s = mix(s0, 0.94, u), edge = smooth(0.52, 1, v)
        m.anchor(sp.top, UP); m.part = 0
        m.bind(flMax, phase).flex(0.035, smooth(0.45, 1, s), phase)
        m.skin(0.72, 0.46, C.pearl * 0.85)
        m.ink(C.gill(0.16 + 0.78 * v), 0.36 + 0.6 * v)
        m.glow(edge > 0.72 ? pal.glow2 : pal.glow, edge * (0.34 + 0.5 * smooth(0.2, 0.92, s)) * lit)
      },
    })
  }

  // Luminous nacre pearls cradled under the hero king-oyster cap gills.
  if (hero && pearls > 0) {
    const nP = Math.max(1, ctx.count(pearls)), pearlProf = rooted(PROFILES.bead, 0.3)
    for (let i = 0; i < nP; i++) {
      const a = i / nP * TAU + seed, s = rng.range(0.45, 0.72), q = undPt(s), pt = warp(a, s, q.r, q.y)
      turned(m, [pt[0], pt[1] - 0.048, pt[2]], [0, -1, 0], rng.range(0.055, 0.085), pearlProf, {
        sides: ctx.sides(7),
        paint: v => {
          m.anchor(sp.top, UP); m.part = 0
          m.bind(flMax, phase).flex(0.035, smooth(0.45, 1, s), phase)
          m.skin(0.7, 1, 0.95).ink(pal.tip, 0.82 + 0.18 * v).glow(pal.glow2, (0.7 + 0.3 * v) * lit)
        },
      })
    }
  }
  m.at()
}

/** Lush overlapping oyster-shell rosette erupting from one fused fleshy basal stump welded into dead bark. */
function oysterRosette(ctx, m, anchor, outDir, R, {
  count = 8, lobes = 4, gills = 24, wave = 0.045, width = 1.12,
  pivot = [0, 0, 0], bindFlex = 0, bindPhase = 0, phase = 0, seed = 1,
} = {}) {
  const { rng, pal } = ctx, C = oysterColours(ctx)
  const coreH = R * 0.5, sideV = cross(UP, outDir)
  const corePts = [
    mad(anchor, outDir, -R * 0.18),
    add(mad(anchor, outDir, R * 0.03), [0, coreH * 0.38, 0]),
    add(mad(anchor, outDir, R * 0.08), [0, coreH * 0.92, 0]),
  ]
  m.at()
  solidTube(m, corePts, {
    keepRoot: true, sides: ctx.sides(10), cap: 'round',
    radius: t => R * mix(0.24, 0.13, t) * (1 + 0.12 * Math.sin(t * 9 + seed)),
    paint: t => {
      m.anchor(pivot, UP); m.part = 0; m.bind(bindFlex, bindPhase).flex(0)
      m.skin(0.5, 0.25).ink(C.stub(0.18 + t * 0.72), 0.52 + 0.44 * t).glow(pal.glow, 0.16 * t * ctx.lit)
    },
  })

  // Lush stepping roof-tile tiers: broad sweeping lower hero shells -> overlapping medium mid-shells -> young upper shells.
  const n = Math.max(4, Math.round(count))
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1)
    const yaw = (i % 2 ? 1 : -1) * mix(0.14, 1.32, Math.pow(t, 0.74)) + rng.range(-0.14, 0.14)
    const dir = safeDir(rotate(outDir, UP, yaw))
    const spineP = atPath(corePts, clamp(t * 0.96)).p
    const sideShift = Math.sin(yaw) * R * 0.1
    const pos = add(spineP, add(mul(sideV, sideShift), mul(dir, R * 0.06)))
    if (pos[1] < R * 0.15) continue
    const fanR = R * mix(1.18, 0.44, Math.pow(t, 0.85)) * rng.range(0.88, 1.12)
    const pitch = mix(-0.04, 0.24, t) + rng.range(-0.06, 0.06)
    const upTilt = safeDir(add(UP, mul(dir, -pitch)))
    const fanF = safeFrame(pos, upTilt, dir)
    oysterFan(ctx, m, fanF, fanR, {
      width: width * rng.range(0.92, 1.18), lobes, wave, gills,
      stubDrop: mix(0.24, 0.16, t), cup: mix(0.12, 0.22, t),
      pearls: i < 2 ? 4 : i < 4 ? 2 : 0, hero: i < 4,
      pivot, bindFlex, bindPhase, phase, seed: seed + i * 3.7, tone: (t - 0.5) * 0.18,
    })
  }
}

export function buildShellfan(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bouquet: 3.4, log: 2.8, arch: 2.4, king: 2.2 }))
  const a0 = rng.range(0, TAU), lobes = Math.round(clamp(g.lobes ?? 4, 3, 7))
  const gills = Math.round(clamp(g.gills ?? 24, 14, 34)), wave = clamp(g.ruffle ?? 0.045, 0.02, 0.09)
  const width = clamp(g.fanWidth ?? 1.12, 0.85, 1.38), count = clamp(g.fans ?? 18, 10, 28)
  const seed = rng.range(1, 70)

  if (plan === 'king') {
    // King-oyster clump: stout velvety curving club-stems each crowned seamlessly by a wide rolled cap & decurrent gills!
    const nSt = clamp(Math.round(count * 0.36), 4, 7), footR = H * 0.15
    groundRoots(ctx, m, foot(footR))
    myceliumPad(ctx, m, [0, 0, 0], footR * 1.45, { cords: 6, reach: 1.75, glow: 0.32, seed })
    for (let i = 0; i < nSt; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / nSt), a = a0 + i * GOLDEN + rng.range(-0.18, 0.18)
      const h = H * mix(0.88, 0.36, q ** 0.88) * rng.range(0.88, 1.1)
      const base = [Math.cos(a) * footR * q * 0.72, 0, Math.sin(a) * footR * q * 0.72]
      const out = safeDir([Math.cos(a) * (0.14 + q * 0.68 * clamp(g.spread ?? 0.6, 0.2, 1)), 1, Math.sin(a) * (0.14 + q * 0.68 * clamp(g.spread ?? 0.6, 0.2, 1))])
      const sp = growCurve(rng, base, out, h * 0.76, { goal: safeDir([Math.cos(a) * 0.26, 1, Math.sin(a) * 0.26]), pull: 1.8, wander: 0.14, steps: ctx.k(14, 7) })
      const sr = h * rng.range(0.088, 0.125), capR = h * rng.range(0.32, 0.44)
      kingOyster(ctx, m, sp, sr, capR, {
        lobes, wave, gills: Math.round(gills * 0.92), pearls: i < 3 ? 4 : 0, hero: i < 3,
        flMax: clamp(h / H * 0.24, 0.08, 0.26), phase: i / nSt, seed: seed + i * 5.1, tone: (q - 0.3) * 0.16,
      })
    }
    return
  }

  if (plan === 'log') {
    // Fallen moss-dark deadwood log set diagonally so lush cascading oyster bouquets dominate the silhouette!
    const diagA = rng.range(-0.45, 0.45) + (rng.chance(0.5) ? 0.35 : -0.35)
    const dir = [Math.cos(diagA), 0, Math.sin(diagA)], side = [-dir[2], 0, dir[0]]
    const r = H * 0.19, L = H * mix(1.25, 1.65, clamp(g.spread ?? 0.6, 0.2, 1)), centre = [0, 0, 0]
    const pts = curve([
      mad([0, r * 0.88, 0], dir, -L * 0.48),
      mad([0, r * 0.98, 0], add(mul(dir, -L * 0.14), mul(side, r * 0.2)), 1),
      mad([0, r * 0.95, 0], add(mul(dir, L * 0.2), mul(side, -r * 0.16)), 1),
      mad([0, r * 0.84, 0], dir, L * 0.48),
    ], ctx.k(24, 10))
    const log = woodLimb(ctx, m, pts, t => r * mix(1.06, 0.8, t), { centre, seed, veinGlow: 0.24, capStart: 'round', capEnd: 'broken' })
    const st = log.surf(0.28, 0.85)
    woodLimb(ctx, m, [st.f.o, mad(st.p, safeDir(add(st.n, [0, 0.92, 0])), H * 0.24)], t => r * mix(0.36, 0.18, t), { centre, seed: seed + 9, sides: 10, steps: 8, capStart: 'flat', capEnd: 'broken' })
    const clusters = 4
    for (let c = 0; c < clusters; c++) {
      const t = mix(0.16, 0.84, c / (clusters - 1))
      const ang = c % 2 === 0 ? 0.35 : (c === 1 ? -0.45 : Math.PI * 0.68)
      const s = log.surf(t, ang)
      const out = safeDir([s.n[0] + side[0] * (c % 2 === 0 ? 0.35 : -0.2), 0.22, s.n[2] + side[2] * (c % 2 === 0 ? 0.35 : -0.2)])
      oysterRosette(ctx, m, mad(s.p, s.n, -r * 0.08), out, H * mix(0.4, 0.26, Math.abs(t - 0.5) * 1.4), {
        count: Math.max(4, Math.round(count / clusters) + (c === 1 ? 2 : 1)), lobes, gills, wave, width,
        pivot: centre, phase: c / clusters, seed: seed + c * 11,
      })
    }
    return
  }

  if (plan === 'arch') {
    const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
    const span = H * mix(0.46, 0.68, clamp(g.spread ?? 0.6, 0.2, 1)), w = H * 0.095, centre = [-dir[0] * span * 0.6, 0, -dir[2] * span * 0.6]
    const pts = curve([
      mad([0, 0, 0], dir, -span * 0.85),
      add(mul(dir, -span * 0.7), [0, H * 0.44, 0]),
      add(mul(dir, -span * 0.14), add([0, H * 0.86, 0], mul(side, H * 0.08))),
      add(mul(dir, span * 0.52), add([0, H * 0.82, 0], mul(side, -H * 0.06))),
      add(mul(dir, span * 0.94), [0, H * 0.62, 0]),
    ], ctx.k(28, 12))
    const bough = woodLimb(ctx, m, pts, t => w * mix(1.24, 0.42, t ** 0.85) * (1 + 0.55 * Math.exp(-t * 14)), { centre, seed, veinGlow: 0.26, capStart: 'flat', capEnd: 'broken' })
    groundRoots(ctx, m, foot(w * 1.4, pts[0]))
    const nFans = Math.round(clamp(count, 11, 20))
    for (let i = 0; i < nFans; i++) {
      const t = mix(0.2, 0.94, i / Math.max(1, nFans - 1))
      const ang = (i % 2 ? 0.52 : -0.52) + rng.range(-0.3, 0.3)
      const s = bough.surf(t, ang)
      const out = safeDir([s.n[0] + side[0] * (i % 2 ? 0.42 : -0.42), 0.1, s.n[2] + side[2] * (i % 2 ? 0.42 : -0.42)])
      const fanR = H * mix(0.36, 0.14, Math.abs(t - 0.5) * 1.55) * rng.range(0.88, 1.14)
      oysterFan(ctx, m, safeFrame(mad(s.p, s.n, -w * 0.12), UP, out), fanR, {
        width, lobes, wave, gills, stubDrop: 0.22, cup: 0.14,
        pearls: i % 3 === 0 ? 3 : 0, hero: i % 2 === 0,
        pivot: centre, phase: (i / nFans) * 0.4, seed: seed + i * 4.3, tone: (t - 0.5) * 0.2,
      })
    }
    return
  }

  // Default plan 'bouquet': weathered leaning dead snag erupting in 3-4 lush cascading oyster rosettes.
  const lean = [Math.cos(a0) * H * 0.2, 0, Math.sin(a0) * H * 0.2], r = H * 0.145, centre = [0, 0, 0]
  const pts = curve([[0, 0, 0], [lean[0] * 0.35, H * 0.34, lean[2] * 0.35], [lean[0] * 0.85, H * 0.7, lean[2] * 0.85], [lean[0], H * 0.96, lean[2]]], ctx.k(24, 10))
  const snag = woodLimb(ctx, m, pts, t => r * mix(1.18, 0.66, t) * (1 + 0.45 * Math.exp(-t * 12)), { centre, seed, veinGlow: 0.26, capStart: 'flat', capEnd: 'broken' })
  const fork = snag.surf(0.56, a0 + 2.3)
  woodLimb(ctx, m, [fork.f.o, mad(fork.p, safeDir(add(fork.n, [0, 0.72, 0])), H * 0.28)], t => r * mix(0.44, 0.2, t), { centre, seed: seed + 17, sides: 10, steps: 8, capStart: 'flat', capEnd: 'broken' })
  groundRoots(ctx, m, foot(r * 1.35))
  const tiers = 4
  for (let i = 0; i < tiers; i++) {
    const t = mix(0.2, 0.82, i / (tiers - 1))
    const az = a0 + i * 1.55 + rng.range(-0.18, 0.18)
    const s = snag.surf(t, az), out = safeDir([s.n[0], 0.08, s.n[2]])
    oysterRosette(ctx, m, mad(s.p, s.n, -r * 0.1), out, H * mix(0.4, 0.23, i / tiers), {
      count: Math.max(4, Math.round(count / tiers) + (i < 2 ? 2 : 0)), lobes, gills, wave, width,
      pivot: centre, phase: i / tiers, seed: seed + i * 9.3,
    })
  }
}

// ============================================================================
// 2. RINDVEILS — Crust fungi (crust-fungi)
//    Organic coalescing painted velvety sheets and spreading rinds hugging
//    dead bark, crossed by meandering dendritic glowing veins, merulioid
//    wart-clusters, exudate droplets and peeling concentrically-zoned curtains.
// ============================================================================

const crustColours = ctx => ctx.once('gf-crust-col', r => {
  const p = ctx.pal, s = r.int(0, 2)
  const rind = s === 0
    ? ramp([tune(p.stem, -0.06, 1.32), tune(p.top, 0.02, 1.28), p.disc, p.rim])
    : s === 1
      ? ramp([tune(p.base, 0.08, 1.25), tune(p.disc, -0.14, 1.35), p.disc, p.rim])
      : ramp([tune(p.throat, -0.06, 1.24), tune(p.disc, -0.04, 1.32), p.rim, p.thread])
  return { rind, margin: tune(p.thread, 0.02, 1.15), wart: ramp([tune(p.disc, -0.12, 1.25), p.rim, p.tip]) }
})

/**
 * Watertight organic amoeboid resupinate crust sheet mapped directly onto a woodLimb's parametric bark (t, a).
 * Uses smooth fbm-warped continent contours (never spiky flower petals!) and meandering dendritic hyphal veins,
 * tucks closed strictly inside the bark, and peels along selected arcs into broad ruffled parchment curtains.
 */
function crustPatch(ctx, m, host, t0, a0, spanT, spanA, {
  centre = [0, 0, 0], thickness = 0.012, warts = 26, lipReach = 0.12, lipSide = -1,
  zones = 7, seed = 1, phase = 0,
} = {}) {
  const { rng, pal, height: H } = ctx, C = crustColours(ctx), lit = ctx.lit
  const ph = seed * 2.7, nu = ctx.k(44, 16), nIn = ctx.k(9, 5)
  // Flowing organic amoeboid contour like real spreading lichen/crust maps.
  const edgeR = phi => {
    const cx = Math.cos(phi), sx = Math.sin(phi)
    const warp = fbm(cx * 1.15 + seed, sx * 1.15 + seed * 0.7, seed * 0.3, 2)
    return clamp(1 + 0.16 * warp + 0.07 * Math.sin(phi * 2 + ph) + 0.045 * Math.cos(phi * 3 - ph * 1.3), 0.74, 1.28)
  }
  // Dendritic meandering mycelial ridge-veins (no radial flower stripes!).
  const veinVal = (rt, ra, r) => {
    const u1 = fbm(rt * 11 + seed, ra * 2.4, seed, 3)
    const u2 = fbm(rt * 20 - seed * 0.5, ra * 4.5 + u1 * 1.6, seed + 5, 2)
    const v1 = (1 - smooth(0.02, 0.16, Math.abs(u1))) * 0.9
    const v2 = (1 - smooth(0.02, 0.14, Math.abs(u2))) * 0.65
    return clamp(Math.max(v1, v2) * smooth(0.05, 0.25, r) * (1 - smooth(0.86, 1, r)))
  }
  // Closed CCW profile: center pole -> spreading velvety crust -> pale raised margin -> tucked closed pole inside bark!
  const rows = []
  for (let i = 0; i <= nIn; i++) rows.push({ r: i / nIn * 0.96, h: 1, edge: 0 })
  rows.push({ r: 1.0, h: 1.18, edge: 1 }, { r: 1.022, h: 0.35, edge: 1 }, { r: 1.01, h: -0.78, edge: 2 }, { r: 0, h: -0.95, edge: 2 })
  const nv = rows.length - 1

  const maxSpan = Math.max(0.05, Math.min(t0 - 0.05, 0.95 - t0) / 1.35)
  const safeSpanT = Math.min(spanT, maxSpan)
  const sample = (phi, r, hK) => {
    const er = edgeR(phi), rt = clamp(t0 + Math.cos(phi) * safeSpanT * r * er, 0.04, 0.96)
    const ra = a0 + Math.sin(phi) * spanA * r * er
    const s = host.surf(rt, ra)
    const vn = veinVal(rt, ra, clamp(r))
    const zWave = 0.2 * Math.sin(r * zones * Math.PI + fbm(rt * 6, ra * 2, seed, 2) * 2.2) * smooth(0.12, 0.94, r)
    const lift = thickness * (hK * (0.8 + 0.26 * (1 - clamp(r) * 0.35) + zWave) + (hK > 0 ? vn * 0.78 : 0))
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
      const band = 0.5 + 0.5 * Math.sin(q.r * zones * Math.PI + fbm(info.rt * 7 + seed, info.ra * 2.2, 0, 2) * 2.4)
      const rim = smooth(0.82, 1, q.r)
      const baseC = mixc(C.rind(clamp(0.1 + q.r * 0.56 + band * 0.24)), C.margin, rim * 0.82)
      const col = mixc(baseC, pal.glow, info.vn * 0.52)
      m.root(centre, UP, false).bind(0, 0).flex(0)
      m.skin(0.32 + rim * 0.36 + info.vn * 0.22, 0.22 + info.vn * 0.48, 0.08)
      m.ink(ctx.mark(col, p, q.r), 0.6 + 0.4 * smooth(0.12, 0.96, q.r))
      m.glow(rim > 0.65 ? pal.glow2 : pal.glow, clamp(info.vn * 0.78 + (q.edge === 1 ? 0.58 : rim * 0.28)) * lit)
    },
  })

  // Selective clustered odontioid spore-papillae & tiny bleeding exudate beads leaving quiet velvety crust around them.
  const nW = ctx.count(warts), nubProf = rooted(PROFILES.nub, 0.35), dropProf = rooted(PROFILES.drop, 0.3)
  for (let i = 0; i < nW; i++) {
    const q = Math.sqrt((i + 0.4) / nW) * 0.78, phi = i * GOLDEN + seed
    const cl = noise(Math.cos(phi) * 2.2 + seed, Math.sin(phi) * 2.2, q * 3.5)
    if (cl < 0.04) continue
    const info = sample(phi, q, 0.92), sz = thickness * rng.range(0.42, 0.92)
    if (info.p[1] < H * 0.025) continue
    const bleed = i % 5 === 0
    turned(m, mad(info.p, info.s.n, -sz * 0.35), info.s.n, sz * (bleed ? 0.78 : 1), bleed ? dropProf : nubProf, {
      sides: 5,
      paint: v => {
        m.root(centre, UP, false).bind(0, 0).flex(0)
        m.skin(bleed ? 0.78 : 0.42, bleed ? 0.98 : 0.45).ink(bleed ? pal.tip : C.wart(0.2 + v * 0.75), 0.62 + 0.38 * v)
        m.glow(pal.glow2, (bleed ? 0.65 : v * v * 0.34) * lit)
      },
    })
  }

  // Broad, concentrically zoned effused-reflexed parchment curtains peeling gracefully off the crust border!
  if (lipReach > H * 0.015) {
    const nCurtains = lipReach > H * 0.09 ? 2 : 1
    for (let ci = 0; ci < nCurtains; ci++) {
      const arcCenter = (lipSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + (ci === 0 ? 0 : (lipSide > 0 ? -1.45 : 1.45))
      const arcHalf = rng.range(0.75, 1.28) * (ci === 0 ? 1 : 0.72), uSteps = ctx.k(28, 12), vSteps = ctx.k(8, 4)
      const waves = rng.int(4, 7), reachK = lipReach * (ci === 0 ? 1 : 0.72)
      const lipAt = (u, v) => {
        const phi = arcCenter + (u - 0.5) * 2 * arcHalf
        const base = sample(phi, 0.94, 0.88), s = base.s
        const env = Math.sin(Math.PI * u) ** 0.65
        const reach = reachK * env
        // Step outward horizontally like oak curtain crust / false turkey tail, then drape gently downward.
        const outD = safeDir(add(mul(s.n, 0.9), [0, lipSide * 0.16 - 0.14, 0]))
        const curlD = safeDir(add(outD, [0, -0.58, 0]))
        const ruffle = reach * 0.15 * Math.sin(u * waves * Math.PI + seed + ci * 2) * (v ** 1.4)
        const p = add(
          mad(base.p, s.n, -thickness * 0.32 * (1 - v)),
          add(mul(outD, reach * v * 0.76), add(mul(curlD, reach * v * v * 0.38), mul(s.tS, ruffle))),
        )
        return { p: [p[0], Math.max(H * 0.01, p[1]), p[2]], env, u, v, phi }
      }
      surface(m, uSteps, vSteps, (u, v) => lipAt(u, v).p, {
        thin: true,
        paint: (u, v, p) => {
          const band = 0.5 + 0.5 * Math.sin(v * 18 + u * 4 + seed), hem = smooth(0.76, 1, v)
          const c = mixc(C.rind(clamp(0.18 + v * 0.58 + band * 0.24)), C.margin, hem * 0.85)
          m.root(centre, UP, false).bind(0, 0).flex(reachK * 0.14, v, phase + u * 0.3)
          m.skin(0.62, 0.42, 0.14).ink(ctx.mark(c, p, v), 0.62 + 0.38 * v)
          m.glow(hem > 0.58 ? pal.glow2 : pal.glow, (hem * 0.74 + band * 0.16 * v) * lit)
        },
      })
      const nBeads = ctx.count(ci === 0 ? 7 : 4)
      for (let i = 0; i < nBeads; i++) {
        const u = mix(0.14, 0.86, (i + 0.5) / nBeads), tip = lipAt(u, 0.98)
        if (tip.p[1] < H * 0.025) continue
        const br = clamp(reachK * 0.088 * tip.env, H * 0.005, H * 0.018)
        turned(m, tip.p, [0, -1, 0], br, dropProf, {
          sides: 6,
          paint: v => {
            m.root(centre, UP, false).bind(0, 0).flex(reachK * 0.14, 0.98, phase + u * 0.3)
            m.skin(0.78, 1, 0.25).ink(pal.tip, 0.85 + 0.15 * v).glow(pal.glow2, (0.68 + 0.32 * v) * lit)
          },
        })
      }
    }
  }
  m.at()
}

export function buildRindveil(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ underside: 3, slab: 2.8, fallen: 2.6, cradle: 2.2 }))
  const a0 = rng.range(0, TAU), patches = Math.round(clamp(g.patches ?? 5, 4, 9))
  const curtain = clamp(g.curtain ?? 0.13, 0.05, 0.22), warts = Math.round(clamp(g.warts ?? 26, 8, 48))
  const seed = rng.range(1, 80), spread = clamp(g.spread ?? 0.6, 0.2, 1)

  if (plan === 'slab') {
    // Curved peeled ancient bark shield standing upright with organic sheared crest and coalescing painted crust maps!
    const r = H * mix(0.24, 0.32, spread), centre = [0, 0, 0]
    const lean = [Math.cos(a0) * H * 0.12, 0, Math.sin(a0) * H * 0.12]
    const pts = curve([[0, 0, 0], [lean[0] * 0.4, H * 0.34, lean[2] * 0.4], [lean[0] * 0.88, H * 0.72, lean[2] * 0.88], [lean[0], H * 0.96, lean[2]]], ctx.k(24, 10))
    const slab = woodLimb(ctx, m, pts, t => r * mix(1.16, 0.72, t ** 0.9) * (1 + 0.24 * Math.exp(-t * 10)), { centre, seed, sides: 30, steps: 26, flat: 0.36, curveArc: 0.32, capStart: 'flat', capEnd: 'broken', veinGlow: 0.2 })
    groundRoots(ctx, m, foot(r * 0.85))
    for (let i = 0; i < patches; i++) {
      const t = mix(0.16, 0.82, (i + 0.5) / patches) + rng.range(-0.04, 0.04)
      const ang = (i % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + rng.range(-0.35, 0.35)
      crustPatch(ctx, m, slab, t, ang, rng.range(0.18, 0.28), rng.range(0.85, 1.35), {
        centre, thickness: H * rng.range(0.012, 0.019), warts: Math.round(warts * 0.75),
        lipReach: H * curtain * rng.range(0.75, 1.25), lipSide: i % 2 ? 1 : -1,
        zones: rng.int(6, 10), seed: seed + i * 7.3, phase: i / patches,
      })
    }
    return
  }

  if (plan === 'fallen') {
    // Tilted cleft fallen log propped up on a curved gnarled dead root-knee so its painted underside & flanks shine!
    const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
    const r = H * 0.2, L = H * mix(1.22, 1.65, spread), centre = [0, 0, 0]
    const pts = curve([
      mad([0, r * 0.82, 0], dir, -L * 0.48),
      mad([0, H * 0.34, 0], dir, -L * 0.1),
      mad([0, H * 0.58, 0], dir, L * 0.24),
      mad([0, H * 0.72, 0], dir, L * 0.52),
    ], ctx.k(24, 10))
    const log = woodLimb(ctx, m, pts, t => r * mix(1.12, 0.7, t), { centre, seed, veinGlow: 0.22, capStart: 'round', capEnd: 'broken' })
    // Curved natural dead root-knee propping the raised bough firmly onto y = 0.
    const prop = log.surf(0.6, Math.PI)
    const kneeFoot = add([prop.p[0], 0, prop.p[2]], add(mul(side, r * 1.15), mul(dir, r * 0.35)))
    const kneeMid = add(lerp(kneeFoot, prop.f.o, 0.55), mul(side, r * 0.45))
    woodLimb(ctx, m, curve([kneeFoot, kneeMid, prop.f.o], 10), t => r * mix(0.46, 0.28, t) * (1 + 0.4 * Math.exp(-t * 10)), { centre, seed: seed + 13, sides: 10, steps: 10, capStart: 'flat', capEnd: 'round' })
    groundRoots(ctx, m, foot(r * 0.9, kneeFoot), { label: 'proproots', share: 0.5 })
    for (let i = 0; i < patches; i++) {
      const t = mix(0.16, 0.86, (i + 0.5) / patches)
      const ang = (i % 2 === 0 ? 0.35 : -0.65) + rng.range(-0.45, 0.45)
      crustPatch(ctx, m, log, t, ang, rng.range(0.18, 0.28), rng.range(0.95, 1.45), {
        centre, thickness: H * rng.range(0.011, 0.018), warts: Math.round(warts * 0.75),
        lipReach: H * curtain * rng.range(0.7, 1.15), lipSide: -1,
        zones: rng.int(6, 10), seed: seed + i * 6.7, phase: i / patches,
      })
    }
    return
  }

  if (plan === 'cradle') {
    // Asymmetric twin leaning dead snag + shorter crooked fork framing broad crust sheets and parchment curtains.
    const side = [Math.cos(a0), 0, Math.sin(a0)], r = H * 0.145, centre = [0, 0, 0]
    const trunks = [-1, 1].map((s, idx) => {
      const h = H * (idx === 0 ? 0.98 : rng.range(0.56, 0.7))
      const outK = idx === 0 ? 0.95 : 1.75
      const pts = curve([
        [side[0] * s * r * 0.3, 0, side[2] * s * r * 0.3],
        [side[0] * s * r * outK * 0.85, h * 0.4, side[2] * s * r * outK * 0.85],
        [side[0] * s * r * outK * 1.35, h * 0.76, side[2] * s * r * outK * 1.35],
        [side[0] * s * r * outK * 1.5, h, side[2] * s * r * outK * 1.5],
      ], ctx.k(20, 9))
      return woodLimb(ctx, m, pts, t => r * (idx === 0 ? 1.15 : 0.9) * mix(1.12, 0.52, t), { centre, seed: seed + idx * 19, sides: 20, steps: 20, capStart: 'flat', capEnd: 'broken', veinGlow: 0.22 })
    })
    groundRoots(ctx, m, foot(r * 1.5))
    for (let i = 0; i < patches; i++) {
      const host = trunks[i % 2], t = mix(0.2, 0.8, Math.floor(i / 2) / Math.max(1, Math.ceil(patches / 2) - 1))
      const ang = a0 + (i % 2 ? 0.65 : -0.65) + rng.range(-0.5, 0.5)
      crustPatch(ctx, m, host, t, ang, rng.range(0.2, 0.3), rng.range(0.95, 1.45), {
        centre, thickness: H * rng.range(0.011, 0.018), warts: Math.round(warts * 0.75),
        lipReach: H * curtain * rng.range(0.7, 1.15), lipSide: -1,
        zones: rng.int(5, 9), seed: seed + i * 8.1, phase: i / patches,
      })
    }
    return
  }

  // Default plan 'underside': sweeping diagonal arched dead bough displaying its crusted underside & hanging curtains!
  const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
  const span = H * mix(0.55, 0.76, spread), w = H * 0.135, centre = [-dir[0] * span * 0.55, 0, -dir[2] * span * 0.55]
  const pts = curve([
    mad([0, 0, 0], dir, -span * 0.85),
    add(mul(dir, -span * 0.65), [0, H * 0.42, 0]),
    add(mul(dir, -span * 0.08), add([0, H * 0.84, 0], mul(side, H * 0.07))),
    add(mul(dir, span * 0.55), add([0, H * 0.88, 0], mul(side, -H * 0.05))),
    add(mul(dir, span * 0.95), [0, H * 0.72, 0]),
  ], ctx.k(28, 12))
  const limb = woodLimb(ctx, m, pts, t => w * mix(1.22, 0.52, t ** 0.85) * (1 + 0.5 * Math.exp(-t * 14)), { centre, seed, sides: 24, steps: 26, capStart: 'flat', capEnd: 'broken', veinGlow: 0.22 })
  groundRoots(ctx, m, foot(w * 1.4, pts[0]))
  for (let i = 0; i < patches; i++) {
    const t = mix(0.2, 0.86, (i + 0.5) / patches)
    const f = limb.at(t)
    const downA = Math.atan2(dot([0, -1, 0], f.z), dot([0, -1, 0], f.x))
    const ang = downA + (i % 2 ? 0.52 : -0.52) + rng.range(-0.32, 0.32)
    crustPatch(ctx, m, limb, t, ang, rng.range(0.17, 0.27), rng.range(1.0, 1.55), {
      centre, thickness: H * rng.range(0.012, 0.019), warts: Math.round(warts * 0.8),
      lipReach: H * curtain * rng.range(0.8, 1.3), lipSide: -1,
      zones: rng.int(6, 10), seed: seed + i * 7.9, phase: i / patches,
    })
  }
}

// ============================================================================
// 3. GALLSTARS — Rusts and smut fungi (rusts-smuts)
//    Dark pitted woody cedar-apple rust galls exploding with plump fluted
//    translucent gelatinous spore-horns, and clustered glossy silvery-slate
//    corn-smut tumours splitting open with blazing spore-fissures.
//    All pieces project onto their host stem spine (part = 0) for zero slip!
// ============================================================================

const rustColours = ctx => ctx.once('gf-rust-col', r => {
  const p = ctx.pal, W = woodColours(ctx)
  return {
    gall: ramp([tint(W.bark(0.15), 0.75), W.bark(0.45), mixc(W.bark(0.85), tune(p.stem, -0.15, 0.75), 0.35)]),
    horn: ramp([tune(p.disc, -0.06, 1.42), p.disc, p.rim, p.tip]),
    smut: ramp([tune(p.base, 0.14, 0.42), tune(p.rim, -0.18, 0.46), tune(p.thread, -0.06, 0.36)]),
    crack: ramp([tint(p.base, 0.14), tune(p.throat, -0.08, 1.35), p.glow2]),
    husk: ramp([W.bark(0.45), W.bare(0.5), W.bare(0.88)]),
  }
})

/**
 * One plump, undulating fluted gelatinous telial spore-horn bursting out of a gall dimple or split tumour,
 * with a glowing braided inner spore-canal. Uses part = 0 anchored to `baseRoot` and `smooth(0.22, 1, arcT)`
 * so the horn root and collar stay 100% welded with zero slip under breathing, throbbing, beating, and swaying!
 */
function telialHorn(ctx, m, exitP, dir, L, r0, {
  curl = 0.8, baseRoot = exitP, bindFlex = 0.16, bindPhase = 0.1, phase = 0, seed = 1,
} = {}) {
  const { rng, pal } = ctx, C = rustColours(ctx), lit = ctx.lit
  const d0 = safeDir(dir), side1 = perp(d0), side2 = cross(d0, side1)
  const ph1 = rng.range(0, TAU), ph2 = rng.range(0, TAU)
  const steps = ctx.k(11, 6), pts = [mad(exitP, d0, -r0 * 0.55), exitP]
  let p = exitP, d = d0
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const w1 = Math.sin(t * 5.0 + ph1) * curl * 0.44
    const w2 = Math.cos(t * 4.2 + ph2) * curl * 0.34
    d = safeDir(add(d, add(mul(side1, w1 / steps * 3.0), add(mul(side2, w2 / steps * 3.0), [0, -0.32 * t / steps * 2.4, 0]))))
    p = mad(p, d, L / steps)
    pts.push(p)
  }
  const clean = cleanPath(pts), sway = L * 0.15
  const corePts = clean.slice(0, Math.max(3, clean.length - 1))
  const coreScale = (corePts.length - 1) / Math.max(1, clean.length - 1)
  // Stay completely locked (`along = 0`) through the buried base and peridial collar lip!
  const hornAlong = t => smooth(0.22, 1, t)

  // Inner glowing braided spore-canal (watertight solidTube sharing exact baseRoot & arc-length along).
  m.at()
  solidTube(m, corePts, {
    keepRoot: true, sides: 4, cap: 'point',
    radius: t => r0 * 0.38 * (1 - t * 0.65) * (1 + 0.24 * Math.sin(t * 22 + seed)),
    paint: t => {
      const s = t * coreScale
      m.anchor(baseRoot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(sway, hornAlong(s), phase)
      m.skin(0.78, 0.88).ink(pal.tip, 0.92).glow(s > 0.55 ? pal.glow2 : pal.glow, (0.48 + 0.52 * s) * lit)
    },
  })

  // Plump wet fluted translucent gelatinous outer spore-horn (closed glassTube sharing exact baseRoot & along).
  glassTube(m, clean, {
    keepRoot: true, sides: ctx.sides(8), cap: 'point', twist: rng.range(-1.8, 1.8),
    radius: t => r0 * 1.24 * (1.16 - t * 0.88) * (1 + 0.24 * Math.exp(-t * 14) + 0.11 * Math.sin(t * 17 + seed)),
    section: a => 1 + 0.16 * Math.cos(a * 5),
    paint: (t, a) => {
      const flute = 0.5 + 0.5 * Math.cos(a * 5)
      m.anchor(baseRoot, UP); m.part = 0
      m.bind(bindFlex, bindPhase).flex(sway, hornAlong(t), phase)
      m.skin(mix(0.56, 0.82, t), 1, 0.22)
      m.ink(C.horn(clamp(0.14 + t * 0.72 + flute * 0.14)), 0.76 + 0.24 * t)
      m.glow(t > 0.58 ? pal.glow2 : pal.glow, (0.14 + t * 0.72) * lit)
    },
  })
  m.at()
}

/**
 * Dark, gnarled, pitted woody cedar-apple rust gall erupting through flared peridial collars into
 * plump curling translucent gelatinous spore-horns. Welds directly onto `hostPaths` via `attachStem` for zero slip!
 */
function rustGall(ctx, m, center, R, hostPaths, {
  horns = 20, hornLen = 2.6, curl = 0.8, seed = 1, skipDir = null,
} = {}) {
  const { rng, pal, height: H } = ctx, C = rustColours(ctx), lit = ctx.lit
  const nH = Math.max(8, ctx.count(horns)), exits = []
  for (let i = 0; i < nH; i++) {
    const y = 1 - (i + 0.5) / nH * 1.82, rr = Math.sqrt(Math.max(0.001, 1 - y * y)), a = i * GOLDEN + seed
    const d = safeDir([Math.cos(a) * rr, y, Math.sin(a) * rr])
    if (skipDir && dot(d, skipDir) > 0.74) continue
    if (exits.some(e => dot(e.d, d) > 0.85)) continue
    exits.push({ d, r: R * rng.range(0.15, 0.22), ph: (i * 0.29 + seed) % 1 })
  }

  const nu = ctx.k(30, 14), nv = ctx.k(18, 9)
  const radAt = d => {
    let r = 1 + 0.085 * fbm(d[0] * 2.8 + seed, d[1] * 2.8, d[2] * 2.8, 3)
    for (const e of exits) {
      const al = dot(d, e.d)
      if (al > 0.86) r -= smooth(0.86, 0.99, al) * 0.16
    }
    return R * r
  }

  // Dark gnarled woody gall sphere + peridial collars welded to hostPaths!
  const gallFrom = m.n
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
      for (const e of exits) pit = Math.max(pit, smooth(0.9, 0.995, dot(d, e.d)))
      const col = mixc(C.gall(clamp(0.16 + (n + 0.5) * 0.65)), C.horn(0.32), pit * 0.68)
      m.flex(0).skin(0.14 + pit * 0.26, 0.22 + pit * 0.35)
      m.ink(col, 0.42 + 0.5 * smooth(-0.7, 0.6, d[1]) * (1 - pit * 0.4))
      m.glow(pal.glow, pit * 0.44 * lit)
    },
  })

  const cupProf = [[0, -0.35], [0.95, -0.2], [1.18, 0.24], [1.3, 0.62], [0.94, 0.66], [0.74, 0.24], [0, 0.1]]
  const hornSeats = []
  for (let i = 0; i < exits.length; i++) {
    const e = exits[i], rr = radAt(e.d), seat = mad(center, e.d, rr * 0.96)
    if (seat[1] < H * 0.02) continue
    turned(m, seat, e.d, e.r * 0.88, cupProf, {
      sides: 6, section: t => 1 + 0.18 * Math.cos(t * 5),
      paint: v => {
        m.flex(0).skin(0.28, 0.32).ink(C.gall(0.38 + v * 0.54), 0.55 + 0.45 * v).glow(pal.glow, v * 0.26 * lit)
      },
    })
    hornSeats.push({ e, seat, i })
  }
  attachStem(m, gallFrom, hostPaths)

  // Every gelatinous horn inherits the EXACT host stem pivot & flex of its collar seat!
  for (const { e, seat, i } of hornSeats) {
    const hit = nearestOnPaths(seat, hostPaths)
    const L = R * hornLen * rng.range(0.7, 1.26)
    telialHorn(ctx, m, seat, e.d, L, e.r * 0.8, {
      curl, baseRoot: hit.p, bindFlex: hit.flex, bindPhase: hit.phase, phase: e.ph, seed: seed + i * 3.1,
    })
  }
}

/**
 * Clustered glossy silvery-slate corn-smut tumours (Ustilago maydis) bulging in a tapering ear along a host stalk,
 * framed by long ribbed dry papery husks and splitting along dark-soot blazing spore fissures.
 * Every tumour and husk projects onto `hostPaths` for zero slip!
 */
function smutCob(ctx, m, pts, t0, t1, rHost, hostPaths, {
  tumours = 18, tongues = 4, seed = 1,
} = {}) {
  const { rng, pal, height: H } = ctx, C = rustColours(ctx), lit = ctx.lit
  const fs = frames(cleanPath(pts)), N = fs.length - 1
  const atF = t => fs[Math.min(N, Math.max(0, Math.round(clamp(t) * N)))]

  // Tall torn papery ribbed host husks wrapping the base of the smut cob and flaring gracefully outward clear of the tumours.
  const nHusk = rng.int(5, 7), baseF = atF(t0)
  const huskFrom = m.n
  for (let i = 0; i < nHusk; i++) {
    const a = i / nHusk * TAU + seed + rng.range(-0.18, 0.18)
    const out = safeDir(add(mul(baseF.x, Math.cos(a)), mul(baseF.z, Math.sin(a))))
    const side = safeDir(cross(baseF.y, out))
    const L = rHost * rng.range(5.6, 8.2), W = rHost * rng.range(1.15, 1.75)
    m.at()
    surface(m, 6, ctx.k(10, 5), (u, v) => {
      const s = u * 2 - 1, wv = W * Math.sin(Math.PI * clamp(0.06 + v * 0.94)) ** 0.65
      const cup = (1 - s * s) * W * 0.22 * (1 - v * 0.5)
      const peel = L * (0.3 * v + 0.88 * v * v) * 0.78
      const rise = L * v * (0.95 - 0.55 * v)
      const p = add(baseF.o, add(mul(out, rHost * 0.86 + peel - cup), add(mul(baseF.y, rise), mul(side, s * wv))))
      return [p[0], Math.max(H * 0.008, p[1]), p[2]]
    }, {
      thin: true,
      paint: (u, v) => {
        const rib = 0.5 + 0.5 * Math.cos((u - 0.5) * 18)
        m.flex(L * 0.09, smooth(0.45, 1, v), i / nHusk)
        m.skin(0.28, 0.16).ink(C.husk(clamp(0.18 + v * 0.68 + rib * 0.12)), 0.52 + 0.48 * v).glow()
      },
    })
  }
  attachStem(m, huskFrom, hostPaths)

  // Crowded bloated glossy smut-blister kernels tapering cleanly like a swollen mutated grain cob!
  const nT = Math.max(9, ctx.count(tumours)), splitCrests = []
  const tumFrom = m.n
  for (let i = 0; i < nT; i++) {
    const u = i / Math.max(1, nT - 1), t = mix(t0 + 0.05, t1, u)
    const f = atF(t), a = i * GOLDEN + seed
    const out = safeDir(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))))
    const tilt = safeDir(add(out, mul(f.y, rng.range(-0.08, 0.42))))
    const env = Math.sin(Math.PI * clamp(u * 0.86 + 0.08)) ** 0.6
    const r = rHost * rng.range(1.15, 1.98) * (0.62 + 0.52 * env)
    const seat = mad(f.o, out, rHost * 0.52), split = i % 2 === 0
    const stretch = 1.18 + 0.22 * (i % 2)
    const nu = ctx.k(18, 9), nv = ctx.k(12, 6), bf = safeFrame(seat, tilt)
    m.at(bf, r)
    surface(m, nu, nv, (uu, vv) => {
      const ang = uu * TAU, b = vv * Math.PI, sb = Math.sin(b)
      const cleft = split ? Math.exp(-((Math.sin(ang) * 4.4) ** 2)) * smooth(0.32, 0.92, vv) * 0.34 : 0
      const k = 1 - cleft + 0.07 * Math.sin(ang * 3 + i) * sb + 0.05 * Math.cos(b * 3 + seed) * sb
      return [Math.cos(ang) * sb * k, (1 - Math.cos(b)) * 0.82 * stretch * k - 0.16, Math.sin(ang) * sb * k]
    }, {
      loop: true,
      paint: (uu, vv, p) => {
        const ang = uu * TAU, wp = m.world(p)
        const crack = split ? smooth(0.3, 0.92, vv) * Math.exp(-((Math.sin(ang) * 5.0) ** 2)) : 0
        const lip = split ? smooth(0.3, 0.92, vv) * Math.exp(-(((Math.abs(Math.sin(ang)) - 0.22) * 7.5) ** 2)) : 0
        const skinC = mixc(C.smut(clamp(0.16 + vv * 0.68)), C.crack(0.15 + crack * 0.8), clamp(crack * 0.96 + lip * 0.45))
        m.flex(0).skin(0.34 + crack * 0.44, 0.96 - crack * 0.55, 0.46 * (1 - crack))
        m.ink(ctx.mark(skinC, wp, vv), 0.54 + 0.46 * vv * (1 - crack * 0.52))
        m.glow(crack > 0.32 ? pal.glow2 : pal.glow, clamp(crack * 0.92 + lip * 0.25) * lit)
      },
    })
    m.at()
    // Record the outer apex of split tumours so rust-tongues erupt OUTSIDE the tumour skin (never slicing through it!).
    if (split && u > 0.18 && u < 0.86) {
      const apex = mad(seat, tilt, r * (1.42 * stretch - 0.16))
      splitCrests.push({ apex, dir: safeDir(add(tilt, [0, 0.25, 0])), i })
    }
  }
  attachStem(m, tumFrom, hostPaths)

  // Short curling translucent rust-tongues erupting cleanly OUT of the split smut tumour crowns!
  const nH = Math.min(splitCrests.length, Math.max(2, ctx.count(tongues)))
  for (let k = 0; k < nH; k++) {
    const s = splitCrests[Math.floor(k * splitCrests.length / nH)]
    const hit = nearestOnPaths(s.apex, hostPaths)
    telialHorn(ctx, m, s.apex, s.dir, rHost * rng.range(2.2, 3.6), rHost * 0.32, {
      curl: 0.9, baseRoot: hit.p, bindFlex: hit.flex, bindPhase: hit.phase, phase: (k / nH + 0.25) % 1, seed: seed + k * 5,
    })
  }
}

export function buildGallstar(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cedarstar: 3.4, smutcob: 2.6, crown: 2.5, witchesbroom: 2.2 }))
  const a0 = rng.range(0, TAU), horns = Math.round(clamp(g.horns ?? 20, 10, 32))
  const hornLen = clamp(g.hornLen ?? 2.6, 1.5, 3.6), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  if (plan === 'smutcob') {
    const nSt = rng.int(2, 3), r0 = H * 0.048
    groundRoots(ctx, m, foot(r0 * 2.2))
    myceliumPad(ctx, m, [0, 0, 0], r0 * 2.4, { cords: 5, reach: 1.65, glow: 0.28, seed })
    for (let i = 0; i < nSt; i++) {
      const a = a0 + i * 2.25 + rng.range(-0.22, 0.22), sc = i === 0 ? 1 : mix(0.76, 0.54, i / nSt)
      const h = H * sc * 0.88, off = i === 0 ? 0 : H * 0.12 * (0.6 + spread * 0.5)
      const base = [Math.cos(a) * off, 0, Math.sin(a) * off]
      const sp = growCurve(rng, base, safeDir([Math.cos(a) * (0.2 + i * 0.24), 1, Math.sin(a) * (0.2 + i * 0.24)]), h, { goal: safeDir([Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18]), pull: 1.4, wander: 0.22, steps: ctx.k(16, 8) })
      const fl = 0.2 * sc, flexAt = t => t * fl, ph = i / nSt
      const host = woodLimb(ctx, m, sp.pts, t => r0 * sc * mix(1.25, 0.7, t), { seed: seed + i * 11, sides: 12, steps: 14, flexAt, phase: ph, capStart: 'flat', capEnd: 'round' })
      smutCob(ctx, m, host.pts, 0.3, 0.92, r0 * sc, [{ pts: host.pts, flexAt, phase: ph }], {
        tumours: Math.round(18 * sc), tongues: Math.round(4 * sc), seed: seed + i * 17,
      })
    }
    return
  }

  if (plan === 'witchesbroom') {
    const r0 = H * 0.068, knotP = [Math.cos(a0) * H * 0.05, H * 0.34, Math.sin(a0) * H * 0.05]
    const trunkPts = curve([[0, 0, 0], [knotP[0] * 0.4, H * 0.16, knotP[2] * 0.4], knotP], ctx.k(12, 6))
    const trunkFlex = t => t * 0.1
    const trunk = woodLimb(ctx, m, trunkPts, t => r0 * mix(1.3, 1.05, t) * (1 + 0.36 * smooth(0.72, 1, t)), { seed, sides: 14, steps: 12, flexAt: trunkFlex, phase: 0.1, capStart: 'flat', capEnd: 'round' })
    groundRoots(ctx, m, foot(r0 * 1.8))

    // Dense contorted broom of 9-12 gnarled twigs erupting upward from the swollen canker-knot.
    const twigs = rng.int(9, 12), allPaths = [{ pts: trunk.pts, flexAt: trunkFlex, phase: 0.1 }], twigData = []
    for (let i = 0; i < twigs; i++) {
      const q = Math.sqrt((i + 0.3) / twigs), a = a0 + i * GOLDEN
      const dir = safeDir([Math.cos(a) * mix(0.22, 0.94 * spread, q), 1, Math.sin(a) * mix(0.22, 0.94 * spread, q)])
      const L = H * mix(0.64, 0.36, q) * rng.range(0.84, 1.14)
      const sp = growCurve(rng, knotP, dir, L, { goal: safeDir([Math.cos(a) * 0.32, 1, Math.sin(a) * 0.32]), pull: 1.5, wander: 0.56, steps: ctx.k(11, 6), floor: H * 0.08 })
      const tFlex = t => 0.1 + t * 0.22
      const limb = woodLimb(ctx, m, sp.pts, t => r0 * mix(0.42, 0.13, t), { seed: seed + i * 7, sides: 8, steps: 10, flexAt: tFlex, phase: 0.1, capStart: 'flat', capEnd: 'round' })
      const seg = { pts: limb.pts, flexAt: tFlex, phase: 0.1 }
      allPaths.push(seg); twigData.push({ limb, seg, i })
    }
    // Swollen canker gall welded across the trunk-and-twig junction so nothing slips at any twig exit!
    rustGall(ctx, m, knotP, r0 * 1.48, allPaths, { horns: Math.round(horns * 0.55), hornLen: hornLen * 0.78, curl: 0.85, seed, skipDir: [0, -1, 0] })
    for (const { limb, seg, i } of twigData) {
      if (i < 3) {
        const tG = rng.range(0.56, 0.84), gP = atPath(limb.pts, tG).p
        rustGall(ctx, m, gP, H * mix(0.098, 0.068, i / 3), [seg], { horns: Math.round(horns * 0.55), hornLen: hornLen * 0.88, curl: 0.9, seed: seed + i * 13 })
      } else {
        const tH = rng.range(0.48, 0.86), at = atPath(limb.pts, tH), hit = nearestOnPaths(at.p, [seg])
        telialHorn(ctx, m, at.p, safeDir(add(perp(at.d), [0, 0.35, 0])), H * rng.range(0.11, 0.18), r0 * 0.24, {
          curl: 0.92, baseRoot: hit.p, bindFlex: hit.flex, bindPhase: hit.phase, phase: i / twigs, seed: seed + i,
        })
      }
    }
    return
  }

  if (plan === 'crown') {
    // Monumental hybrid split gall-crown perched on a twisted stem: smut cob below, woody neck, blazing rust star above!
    const r0 = H * 0.06
    const sp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.22, 1, Math.sin(a0) * 0.22]), H * 0.62, { goal: UP, pull: 1.3, wander: 0.26, steps: ctx.k(16, 8) })
    const flexAt = t => t * 0.16
    const stem = woodLimb(ctx, m, sp.pts, t => r0 * mix(1.32, 0.9, t) * (1 + 0.48 * Math.exp(-t * 12)), { seed, sides: 14, steps: 14, flexAt, phase: 0.1, capStart: 'flat', capEnd: 'round' })
    const hostPaths = [{ pts: stem.pts, flexAt, phase: 0.1 }]
    groundRoots(ctx, m, foot(r0 * 1.9))
    // Keep smutCob cleanly on t = 0.22..0.60 below the crowning gall at sp.top (t = 1.0) so they never overlap or slip!
    smutCob(ctx, m, stem.pts, 0.22, 0.6, r0 * 0.95, hostPaths, { tumours: 13, tongues: 3, seed: seed + 4 })
    rustGall(ctx, m, sp.top, H * 0.155, hostPaths, { horns: Math.round(horns * 1.1), hornLen: hornLen * 1.05, curl: 0.84, seed, skipDir: [0, -1, 0] })
    return
  }

  // Default plan 'cedarstar': gnarled forked dark host branch bearing 3-4 explosive cedar-apple rust horn-stars!
  const r0 = H * 0.054
  const mainSp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.3, 1, Math.sin(a0) * 0.3]), H * 0.84, { goal: safeDir([Math.cos(a0) * 0.22, 1, Math.sin(a0) * 0.22]), pull: 1.1, wander: 0.38, steps: ctx.k(18, 9) })
  const mainFlex = t => t * 0.18
  const mainLimb = woodLimb(ctx, m, mainSp.pts, t => r0 * mix(1.36, 0.42, t) * (1 + 0.55 * Math.exp(-t * 14)), { seed, sides: 14, steps: 16, flexAt: mainFlex, phase: 0.1, capStart: 'flat', capEnd: 'broken' })
  const mainSeg = { pts: mainLimb.pts, flexAt: mainFlex, phase: 0.1 }
  groundRoots(ctx, m, foot(r0 * 1.8))

  // Hero pitted dark gall perched boldly near the upper crown of the main gnarled branch.
  const heroAt = atPath(mainLimb.pts, 0.72)
  rustGall(ctx, m, heroAt.p, H * 0.135, [mainSeg], { horns, hornLen, curl: 0.8, seed })

  // 2-3 spreading gnarled side twigs carrying staggered satellite rust-gall stars!
  const nSide = rng.int(2, 3)
  for (let i = 0; i < nSide; i++) {
    const t = mix(0.32, 0.66, i / Math.max(1, nSide - 1)), b = atPath(mainLimb.pts, t)
    const az = a0 + (i + 1) * 2.15 + rng.range(-0.24, 0.24)
    const dir = safeDir([Math.cos(az) * mix(0.7, 1.08, spread), rng.range(0.28, 0.72), Math.sin(az) * mix(0.7, 1.08, spread)])
    const L = H * rng.range(0.34, 0.52)
    const subSp = growCurve(rng, b.p, dir, L, { goal: safeDir([Math.cos(az) * 0.72, 0.5, Math.sin(az) * 0.72]), pull: 1.1, wander: 0.38, steps: ctx.k(10, 5), floor: H * 0.18 })
    const subFlex = u => t * 0.18 + u * 0.12
    const subLimb = woodLimb(ctx, m, subSp.pts, u => r0 * mix(0.54, 0.2, u), { seed: seed + (i + 1) * 13, sides: 9, steps: 9, flexAt: subFlex, phase: 0.1, capStart: 'flat', capEnd: 'broken' })
    const subSeg = { pts: subLimb.pts, flexAt: subFlex, phase: 0.1 }
    const tG = rng.range(0.58, 0.84), gP = atPath(subLimb.pts, tG).p
    rustGall(ctx, m, gP, H * mix(0.102, 0.072, i / nSide), [subSeg], {
      horns: Math.max(9, Math.round(horns * mix(0.68, 0.48, i / nSide))),
      hornLen: hornLen * rng.range(0.84, 1.05), curl: 0.86, seed: seed + (i + 1) * 19,
    })
  }
}
