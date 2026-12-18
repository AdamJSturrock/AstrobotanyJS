// Floor- and fruiting-body fungi for gaps-fungi:
//   buildSporeshot (pin-moulds), buildBleedgill (milkcaps), buildFlutesaddle (elfin-saddles).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { ramp, tune } from '../core/color.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import {
  atPath, cleanPath, evenPath, foot, glassTube, groundRoots, growCurve,
  mixc, myceliumPad, rooted, safeDir, safeFrame, seal, solidTube, tint, UP,
} from './gaps-fungi.js'

// ============================================================================
// 4. SPORESHOTS — Pin moulds and spore cannons (pin-moulds)
//    Glassy hair-thin sporangiophores sweeping phototropically toward the light,
//    tipped with Pilobolus crystal focusing dew-lenses + obsidian projectiles
//    or Phycomyces sparkling spore-spheres, or bursting from a colonized cap.
// ============================================================================

const mouldColours = ctx => ctx.once('gf-mould-col', r => {
  const p = ctx.pal
  return {
    clod: ramp([tint(p.base, 0.42), tint(p.stem, 0.48), tune(p.top, -0.2, 0.52)]),
    glass: ramp([tune(p.rim, -0.06, 0.48), tune(p.thread, 0, 0.35), p.thread]),
    cap: ramp([tint(p.base, 0.08), tint(p.base, 0.18), tune(p.stem, -0.28, 0.42)]),
    ocellus: ramp([p.glow, p.glow2, p.tip]),
  }
})

/** Stamp one shared motion law onto every vertex written since `from`, so stalk, dew-beads, glass lens, ocellus and black cap move as one unbroken body. */
function stampPin(m, from, baseP, axis, totalL, sway, ph, hostFlex, hostPhase) {
  const P = m.posA, R = m.rootA, B = m.bindA, S = m.skinA
  const ax = safeDir(axis), invL = 1 / Math.max(1e-4, totalL)
  const pFrac = ph - Math.floor(ph), hFrac = hostPhase - Math.floor(hostPhase)
  for (let i = from; i < m.n; i++) {
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2]
    const al = clamp(Math.hypot(px - baseP[0], py - baseP[1], pz - baseP[2]) * invL)
    const j = i * 7
    R[j] = baseP[0]; R[j + 1] = baseP[1]; R[j + 2] = baseP[2]
    R[j + 3] = ax[0]; R[j + 4] = ax[1]; R[j + 5] = ax[2]; R[j + 6] = 1
    B[i * 4] = hostFlex; B[i * 4 + 1] = hFrac; B[i * 4 + 2] = sway; B[i * 4 + 3] = pFrac
    S[i * 4 + 3] = al
  }
}

/** Watertight dark textured organic humus/peat substrate clod sitting squarely on y = 0. Returns on(a, elev) -> { p, n }. */
function mouldClod(ctx, m, center, R, heightRatio, { seed = 1 } = {}) {
  const { pal, height: H } = ctx, C = mouldColours(ctx), lit = ctx.lit
  const rx = R, ry = R * heightRatio, rz = R * (0.9 + 0.18 * Math.sin(seed))
  const lump = d => 1 + 0.2 * fbm(d[0] * 2.4 + seed, d[1] * 2.4, d[2] * 2.4, 3) + 0.08 * Math.sin(Math.atan2(d[2], d[0]) * 5 + seed)
  const nu = ctx.k(28, 12), nv = ctx.k(14, 7)
  // Closed CCW mound: bottom center -> bottom outer rim -> dome inward to top apex.
  const rows = [{ rk: 0, yk: 0 }, { rk: 0.98, yk: 0.015 }]
  for (let i = 1; i <= nv; i++) {
    const b = i / nv * Math.PI * 0.5
    rows.push({ rk: Math.cos(b), yk: Math.sin(b) })
  }
  const N = rows.length - 1
  m.at()
  surface(m, nu, N, (u, v) => {
    const q = rows[Math.round(v * N)], a = u * TAU
    const d = [Math.cos(a) * Math.max(0.01, q.rk), Math.max(0.05, q.yk), Math.sin(a) * Math.max(0.01, q.rk)]
    const k = q.rk > 0 ? lump(safeDir(d)) : lump(UP)
    return [center[0] + Math.cos(a) * rx * q.rk * k, Math.max(0, ry * q.yk * k), center[2] + Math.sin(a) * rz * q.rk * k]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const n = fbm(p[0] / R * 4 + seed, p[1] / R * 4, p[2] / R * 4, 2)
      const rim = smooth(0.45, 0.95, v)
      m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.2, 0.16)
      m.ink(ctx.mark(C.clod(clamp(0.16 + rim * 0.52 + n * 0.35)), p, v), ctx.ground(p) * (0.48 + 0.45 * rim))
      m.glow(pal.glow, smooth(0.68, 1, n + 0.5) * 0.14 * lit)
    },
  })
  m.at()
  return {
    on(a, elev) {
      const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(elev), se = Math.sin(elev)
      const d = safeDir([ca * ce, se, sa * ce]), k = lump(d)
      const p = [center[0] + ca * ce * rx * k, Math.max(H * 0.015, se * ry * k), center[2] + sa * ce * rz * k]
      const n = safeDir([ca * ce / rx, se / ry, sa * ce / rz])
      return { p, n }
    },
  }
}

/**
 * One complete pin-mould / Pilobolus spore-cannon unit:
 * basal trophocyst collar -> crystal phototropic stalk (kept dark/clear so heads blaze like constellations at night)
 * -> clinging dew-beads -> glowing carotenoid ocellus collar + crystal focusing vesicle + mirror-glossy obsidian projectile cap.
 */
function pinUnit(ctx, m, baseP, startDir, sunDir, L, rStalk, {
  cannon = true, headScale = 1, dew = 1, pull = 1.65,
  hostFlex = 0, hostPhase = 0, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = mouldColours(ctx), lit = ctx.lit
  const from = m.n, d0 = safeDir(startDir)
  const steps = hero ? ctx.k(9, 5) : ctx.k(6, 4)
  const sp = growCurve(rng, mad(baseP, d0, -rStalk * 1.4), d0, L, { goal: sunDir, pull, wander: 0.11, steps, floor: rStalk * 3 })
  const top = sp.top, dir = sp.dir, headR = rStalk * (cannon ? 6.0 : 5.0) * headScale

  // Swollen basal trophocyst collar anchoring the crystal hair into the substrate.
  m.at()
  turned(m, mad(baseP, d0, -rStalk * 0.8), d0, rStalk * 2.15, [[0, 0], [0.95, 0.25], [1.1, 0.75], [0.55, 1.35], [0, 1.65]], {
    sides: 5,
    paint: v => m.skin(0.65, 0.88, 0.2).ink(C.glass(0.25 + v * 0.45), 0.72 + 0.28 * v).glow(pal.glow, 0.22 * (1 - v * 0.6) * lit),
  })

  // Delicate translucent glass sporangiophore shaft: subtle glow only right below the neck so night silhouette reads crisp!
  glassTube(m, sp.pts, {
    keepRoot: true, sides: hero ? ctx.sides(6) : 5, cap: 'round',
    radius: t => rStalk * (1.18 - t * 0.46 + 0.92 * smooth(0.84, 1, t) ** 1.6),
    paint: t => {
      m.skin(0.93, 1, 0.28).ink(C.glass(0.22 + t * 0.58), 0.9)
      m.glow(pal.glow, (0.04 + 0.24 * smooth(0.78, 1, t) ** 1.6) * lit)
    },
  })

  // Clinging crystal dew-droplets catching the light along hero shafts.
  if (dew > 0 && hero) {
    for (let i = 0; i < dew; i++) {
      const t = mix(0.26, 0.76, (i + 0.5) / dew) + rng.range(-0.08, 0.08)
      const q = atPath(sp.pts, clamp(t, 0.2, 0.82)), side = perp(q.d)
      const a = seed * 3 + i * 2.4, out = safeDir(add(mul(side, Math.cos(a)), mul(cross(q.d, side), Math.sin(a))))
      const dr = rStalk * rng.range(1.45, 2.35)
      turned(m, mad(q.p, out, rStalk * 0.32), out, dr, PROFILES.ball, {
        sides: 6,
        paint: v => m.skin(0.9, 1, 0.48).ink(pal.thread, 0.95).glow(pal.glow2, 0.34 * v * lit),
      })
    }
  }

  const headF = safeFrame(mad(top, dir, -headR * 0.14), dir)
  m.at(headF, headR)
  if (cannon) {
    // 1. Bright glowing carotenoid ocellus light-sensor collar seated at the neck inside the crystal lens!
    turned(m, [0, 0.02, 0], UP, 0.58, [[0, 0], [0.76, 0.12], [0.98, 0.46], [0.68, 0.82], [0, 0.98]], {
      sides: ctx.sides(8),
      paint: v => m.skin(0.75, 0.96, 0.22).ink(C.ocellus(0.2 + v * 0.78), 0.96).glow(v > 0.45 ? pal.glow2 : pal.glow, (0.78 + 0.22 * v) * lit),
    })
    // 2. Crystal-clear swollen teardrop focusing vesicle (glass: true).
    const nu = hero ? ctx.k(14, 8) : 9, nv = hero ? ctx.k(9, 5) : 6
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const pinch = mix(0.66, 1.08, smooth(0, 0.56, v)) * (1 - 0.12 * smooth(0.82, 1, v))
      return [Math.cos(a) * sb * pinch, (1 - Math.cos(b)) * 0.9, Math.sin(a) * sb * pinch]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const ring = Math.exp(-((v - 0.24) ** 2) * 34)
        const collar = smooth(0.8, 0.96, v)
        m.skin(0.94, 1, 0.42).ink(mixc(C.glass(0.55), pal.tip, ring * 0.7), 1)
        m.glow(ring > 0.28 ? pal.glow2 : pal.glow, clamp(0.1 + ring * 0.82 + collar * 0.34) * lit)
      },
    })
    // 3. Mirror-glossy obsidian sporangium projectile dome perched squarely on top of the pressure lens!
    const hatProf = [[0, 0], [0.8, 0.04], [1.08, 0.18], [0.98, 0.5], [0.64, 0.78], [0, 0.9]]
    turned(m, [0, 1.56, 0], UP, 0.78, hatProf, {
      sides: hero ? ctx.sides(10) : 7,
      paint: v => {
        const rim = smooth(0.18, 0.02, v)
        m.skin(0.14, 1, 0.55).ink(mixc(C.cap(v * 0.75), pal.glow, rim * 0.45), 0.88 + 0.12 * v)
        m.glow(pal.glow, rim * 0.68 * lit)
      },
    })
  } else {
    // Phycomyces / bonnet crystal dew-sphere cradling a blazing suspended inner spore-kernel.
    turned(m, [0, 0.06, 0], UP, 0.58, PROFILES.ball, {
      sides: ctx.sides(7),
      paint: v => m.skin(0.75, 0.92, 0.25).ink(pal.tip, 0.95).glow(pal.glow2, (0.72 + 0.28 * v) * lit),
    })
    const nu = hero ? ctx.k(14, 8) : 9, nv = hero ? ctx.k(9, 5) : 6
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(a) * sb * 0.98, (1 - Math.cos(b)) * 0.96, Math.sin(a) * sb * 0.98]
    }, {
      loop: true, glass: true,
      paint: (u, v) => m.skin(0.92, 1, 0.52).ink(C.glass(0.4 + v * 0.52), 1).glow(pal.glow, (0.14 + 0.36 * smooth(0.65, 1, v)) * lit),
    })
  }
  m.at()

  // Lock every vertex of this pin unit to ONE continuous arc-length motion law from baseP!
  const totalL = L + headR * (cannon ? 2.25 : 1.95)
  stampPin(m, from, baseP, d0, totalL, L * 0.2, phase, hostFlex, hostPhase)
}

export function buildSporeshot(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bonnet: 3.2, cushion: 3.0, cluster: 2.6, canopy: 2.6 }))
  const style = ctx.once('style', r => r.weighted({ cannon: 3.2, mixed: 2.6, pin: 1.8 }))
  const a0 = rng.range(0, TAU), nPins = Math.round(clamp(g.pins ?? 60, 26, 92))
  const spread = clamp(g.spread ?? 0.65, 0.2, 1), headScale = clamp(g.lensSize ?? 1.08, 0.75, 1.45)
  // Distinct phototropic tilt so cannons visibly lean together toward an alien sun!
  const sunTilt = rng.range(0.45, 0.85)
  const sunDir = safeDir([Math.cos(a0) * sunTilt, 1, Math.sin(a0) * sunTilt]), seed = rng.range(1, 80)
  const isCannon = i => style === 'cannon' ? true : style === 'pin' ? false : i % 3 !== 2

  if (plan === 'bonnet') {
    // Bonnet mould (Spinellus): graceful dark host woodland mushroom exploding in a full spherical crystal starburst halo!
    const C = mouldColours(ctx), stemH = H * 0.52, capR = H * 0.25, capH = H * 0.19, r0 = H * 0.036
    const sp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.22, 1, Math.sin(a0) * 0.22]), stemH, { goal: UP, pull: 1.4, wander: 0.24, steps: ctx.k(14, 7) })
    groundRoots(ctx, m, foot(r0 * 1.5))
    myceliumPad(ctx, m, [0, 0, 0], r0 * 2.2, { cords: 5, reach: 1.55, glow: 0.24, seed })
    m.at()
    solidTube(m, sp.pts, {
      keepRoot: true, sides: ctx.sides(12), cap: 'round',
      radius: t => r0 * mix(1.3, 0.72, t) * (1 + 0.35 * Math.exp(-t * 12)),
      paint: (t, a, p) => m.root(sp.pts[Math.min(sp.pts.length - 1, Math.round(t * (sp.pts.length - 1)))], UP, false).bind(t * 0.14, 0.1).flex(0).skin(0.26, 0.2).ink(C.clod(0.2 + t * 0.55), ctx.ground(p)).glow(),
    })
    // Watertight dark bell host cap (starts at r = 0 bottom pole!).
    const capF = safeFrame(mad(sp.top, sp.dir, -capH * 0.12), safeDir(add(sp.dir, [0, 0.65, 0])))
    const nu = ctx.k(28, 12), nT = 7
    const rows = [{ r: 0, y: -capH * 0.1 }, { r: r0 * 0.65, y: -capH * 0.08 }, { r: capR * 0.94, y: -capH * 0.06 }, { r: capR, y: capH * 0.08 }]
    for (let i = 1; i <= nT; i++) { const ang = i / nT * Math.PI * 0.5; rows.push({ r: capR * Math.cos(ang), y: capH * (0.08 + 0.92 * Math.sin(ang) ** 0.78) }) }
    m.at(capF, 1)
    surface(m, nu, rows.length - 1, (u, v) => {
      const q = rows[Math.round(v * (rows.length - 1))], a = u * TAU
      const w = 1 + 0.06 * Math.sin(a * 5 + seed)
      return [Math.cos(a) * q.r * w, q.y, Math.sin(a) * q.r * w]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.anchor(sp.top, UP); m.part = 0; m.bind(0.14, 0.1).flex(0)
        m.skin(0.24, 0.22).ink(ctx.mark(C.clod(0.22 + v * 0.5), m.world(p), v), 0.52 + 0.48 * v).glow()
      },
    })
    // Delicate host gills visible beneath the dark bonnet cap.
    const nG = ctx.count(18)
    for (let i = 0; i < nG; i++) {
      const a = i / nG * TAU, w = 1 + 0.06 * Math.sin(a * 5 + seed)
      surface(m, 4, 2, (u, v) => {
        const r = mix(r0 * 0.7, capR * 0.92 * w, u)
        return [Math.cos(a) * r, -capH * 0.05 - capH * 0.16 * Math.sin(Math.PI * u) * v, Math.sin(a) * r]
      }, {
        thin: true,
        paint: (u, v) => { m.anchor(sp.top, UP); m.part = 0; m.bind(0.14, 0.1).flex(0).skin(0.4, 0.25).ink(C.clod(0.35 + v * 0.45), 0.42 + 0.42 * v).glow() },
      })
    }
    m.at()
    // Radiant crystal pincushion starburst bursting radially in all directions from the host cap!
    const total = ctx.count(nPins)
    spiral(total, (i, q, a) => {
      const elev = mix(Math.PI * 0.48, 0.08, q), w = 1 + 0.06 * Math.sin(a * 5 + seed)
      const loc = [Math.cos(a) * capR * Math.cos(elev) * w, capH * (0.08 + 0.92 * Math.sin(elev) ** 0.78), Math.sin(a) * capR * Math.cos(elev) * w]
      const wp = add(capF.o, add(mul(capF.x, loc[0]), add(mul(capF.y, loc[1]), mul(capF.z, loc[2]))))
      const outD = safeDir(add(mul(capF.x, Math.cos(a) * Math.cos(elev)), add(mul(capF.y, Math.sin(elev)), mul(capF.z, Math.sin(a) * Math.cos(elev)))))
      const hero = i < total * 0.45
      const L = H * (hero ? mix(0.4, 0.26, q) : mix(0.24, 0.14, q)) * rng.range(0.8, 1.2)
      pinUnit(ctx, m, wp, outD, safeDir(add(outD, [0, 0.22, 0])), L, H * (hero ? 0.0052 : 0.0032), {
        cannon: isCannon(i), headScale: headScale * (hero ? mix(1.12, 0.82, q) : 0.7), dew: hero && i % 4 === 0 ? 1 : 0, pull: 0.45,
        hostFlex: 0.14, hostPhase: 0.1, phase: (i * 0.13) % 1, seed: seed + i * 1.9, hero,
      })
    }, a0)
    return
  }

  if (plan === 'cluster') {
    // Three stepped mossy humus clods linked by sweeping high-arched Rhizopus stolons, each firing a tilted fan of cannons!
    const clods = []
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.15 + rng.range(-0.22, 0.22), d = i === 0 ? 0 : H * rng.range(0.28, 0.4) * (0.65 + spread * 0.45)
      const r = H * (i === 0 ? 0.18 : rng.range(0.11, 0.145)), p = [Math.cos(a) * d, 0, Math.sin(a) * d]
      clods.push({ p, r, s: mouldClod(ctx, m, p, r, rng.range(0.62, 0.88), { seed: seed + i * 13 }), aim: safeDir([Math.cos(a) * 0.45 + sunDir[0] * 0.5, 1, Math.sin(a) * 0.45 + sunDir[2] * 0.5]) })
    }
    // Sweeping arched Rhizopus stolons (watertight solidTube with round ends buried inside each clod!).
    for (let i = 1; i < clods.length; i++) {
      const A = clods[0].p, B = clods[i].p, archH = H * rng.range(0.2, 0.34)
      const pts = curve([[A[0], clods[0].r * 0.35, A[2]], [mix(A[0], B[0], 0.5), archH, mix(A[2], B[2], 0.5)], [B[0], clods[i].r * 0.32, B[2]]], ctx.k(14, 6))
      m.at()
      solidTube(m, pts, {
        keepRoot: true, sides: 5, cap: 'round', radius: t => H * 0.0072 * (1.2 - 0.35 * Math.sin(Math.PI * t)),
        paint: (t, ang, p) => m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.65, 0.82).ink(pal.threadAt(0.25 + t * 0.65), 0.85).glow(pal.glow, 0.34 * ctx.lit),
      })
    }
    clods.forEach((c, ci) => {
      const k = Math.max(8, ctx.count(Math.round(nPins * (ci === 0 ? 0.48 : 0.26))))
      spiral(k, (i, q, a) => {
        const elev = mix(Math.PI * 0.46, 0.22, q), on = c.s.on(a, elev)
        const hero = i < k * 0.46
        const L = H * (hero ? mix(0.78, 0.46, q) : mix(0.38, 0.2, q)) * (ci === 0 ? 1 : 0.78) * rng.range(0.82, 1.18)
        pinUnit(ctx, m, on.p, on.n, c.aim, L, H * (hero ? mix(0.0062, 0.004, q) : 0.0032), {
          cannon: isCannon(i + ci), headScale: headScale * (hero ? mix(1.16, 0.82, q) : 0.7), dew: hero && i % 3 === 0 ? 1 : 0, pull: 1.7,
          phase: (i * 0.17 + ci * 0.31) % 1, seed: seed + ci * 31 + i * 2.3, hero,
        })
      }, a0 + ci)
    })
    return
  }

  if (plan === 'canopy') {
    // Tall gracefully arching Phycomyces fiber-optic glass fountain rising from a dark felted pad with sparkling dew-beads!
    const padR = H * 0.22
    myceliumPad(ctx, m, [0, 0, 0], padR, { cords: 7, reach: 1.85, glow: 0.28, dark: 0.42, seed })
    const clod = mouldClod(ctx, m, [0, 0, 0], padR * 0.76, 0.46, { seed })
    const total = ctx.count(Math.round(nPins * 0.9))
    spiral(total, (i, q, a) => {
      const elev = mix(Math.PI * 0.48, 0.22, q), on = clod.on(a, elev)
      const splayAmt = mix(0.25, 1.15, q) * (0.65 + spread * 0.45)
      const splay = safeDir([Math.cos(a) * splayAmt, 1, Math.sin(a) * splayAmt])
      const archGoal = safeDir([Math.cos(a) * (0.65 + q * 0.85), mix(0.95, 0.32, q), Math.sin(a) * (0.65 + q * 0.85)])
      const hero = i < total * 0.48
      const L = H * (hero ? mix(0.94, 0.48, q ** 0.9) : mix(0.46, 0.22, q)) * rng.range(0.84, 1.14)
      pinUnit(ctx, m, on.p, splay, archGoal, L, H * (hero ? mix(0.0056, 0.0034, q) : 0.0028), {
        cannon: style === 'cannon' ? i % 2 === 0 : false, headScale: headScale * (hero ? mix(1.22, 0.8, q) : 0.72),
        dew: hero ? 2 : 0, pull: 1.85, phase: (i * 0.11) % 1, seed: seed + i * 2.7, hero,
      })
    }, a0)
    return
  }

  // Default plan 'cushion': dark mossy humus mound firing a dramatic phototropically-bent battery of spore cannons!
  const clodR = H * 0.23
  myceliumPad(ctx, m, [0, 0, 0], clodR * 1.25, { cords: 6, reach: 1.6, glow: 0.26, dark: 0.45, seed })
  const clod = mouldClod(ctx, m, [0, 0, 0], clodR, rng.range(0.68, 0.92), { seed })
  const total = ctx.count(nPins)
  spiral(total, (i, q, a) => {
    const elev = mix(Math.PI * 0.48, 0.16, q), on = clod.on(a, elev)
    const hero = i < total * 0.42
    const L = H * (hero ? mix(0.82, 0.5, q) : mix(0.36, 0.18, q)) * rng.range(0.84, 1.18)
    const rSt = H * (hero ? mix(0.0068, 0.0044, q) : mix(0.004, 0.0026, q))
    pinUnit(ctx, m, on.p, on.n, sunDir, L, rSt, {
      cannon: hero ? isCannon(i) : style === 'cannon' && i % 2 === 0,
      headScale: headScale * (hero ? mix(1.24, 0.86, q) : 0.72),
      dew: hero && i % 3 === 0 ? 1 : 0, pull: hero ? 2.1 : 1.15,
      phase: (i * 0.13) % 1, seed: seed + i * 2.1, hero,
    })
  }, a0)
}

// ============================================================================
// 5. BLEEDGILLS — Milkcaps and bleeding gills (milkcaps)
//    Stout concentrically target-zoned funnel caps on pitted scrobiculate
//    stems, weeping luminous latex milk in plump beads, stretched hanging
//    teardrops, funnel pools and organic glossy ground puddles.
// ============================================================================

const milkColours = ctx => ctx.once('gf-milk-col', r => {
  const p = ctx.pal, mode = r.int(0, 2)
  // High-contrast dark-and-bright target-zone pairs so Lactarius concentric rings pop from every camera angle!
  const capDark = mode === 0
    ? ramp([tint(p.base, 0.65), tune(p.stem, -0.14, 1.35), tune(p.disc, -0.22, 1.35)])
    : mode === 1
      ? ramp([tune(p.base, 0.04, 1.2), tune(p.top, -0.14, 1.3), tune(p.disc, -0.2, 1.25)])
      : ramp([tint(p.throat, 0.72), tune(p.disc, -0.24, 1.35), tune(p.stem, -0.06, 1.25)])
  const capBright = mode === 0
    ? ramp([tune(p.disc, -0.04, 1.32), p.disc, p.rim])
    : mode === 1
      ? ramp([p.top, p.disc, p.rim])
      : ramp([p.disc, p.rim, p.thread])
  const gill = ramp([tune(p.disc, -0.22, 1.05), tune(p.rim, -0.06, 1.05), p.thread])
  const stem = ramp([tune(p.base, 0.06, 0.92), tune(p.top, 0.02, 0.98), tune(p.rim, -0.08, 0.92)])
  const milk = tune(r.chance(0.55) ? p.glow2 : p.glow, 0.04, 1.38)
  return { capDark, capBright, gill, stem, milk }
})

/** One stout watertight milkcap: pitted scrobiculate stem + boldly zoned smooth funnel cap + decurrent gills + weeping latex drops. */
function milkMushroom(ctx, m, base, leanDir, stemH, stemR, capR, capH, {
  zones = 6, gills = 38, wool = false, tilt = 0.25, flexMax = 0.24, phase = 0, seed = 1, hero = true,
  hasPool = false, puddle = true,
} = {}) {
  const { rng, pal, height: H } = ctx, C = milkColours(ctx), lit = ctx.lit
  const dStart = safeDir(add(UP, mul(leanDir, 0.36)))
  const sp = growCurve(rng, base, dStart, stemH, { goal: safeDir(add(UP, mul(leanDir, tilt))), pull: 1.6, wander: 0.14, steps: ctx.k(14, 7) })
  const fs = sp.fs, N = sp.pts.length - 1

  // 8-14 recessed glossy scrobicules (oval pothole dimples) characteristic of Lactarius stems.
  const nPit = hero ? 12 : 6
  const pits = Array.from({ length: nPit }, (_, i) => ({
    t: mix(0.16, 0.82, (i + 0.5) / nPit) + rng.range(-0.04, 0.04),
    a: i * GOLDEN + seed,
    rT: rng.range(0.065, 0.115),
    rA: rng.range(0.32, 0.52),
  }))
  const pitAt = (t, a) => {
    let d = 0
    for (const q of pits) {
      let da = (a - q.a + Math.PI) % TAU; if (da < 0) da += TAU; da -= Math.PI
      const e = Math.hypot((t - q.t) / q.rT, da / q.rA)
      if (e < 1) d = Math.max(d, (1 - e * e) ** 1.6)
    }
    return d
  }

  // Watertight stout scrobiculate stem (closed at both bottom foot and top inside cap!).
  const nuS = ctx.k(hero ? 28 : 18, 10), nvS = ctx.k(hero ? 18 : 12, 7)
  const atS = t => {
    const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, A = fs[i], B = fs[i + 1]
    return { o: lerp(A.o, B.o, k), x: safeDir(lerp(A.x, B.x, k), A.x), y: safeDir(lerp(A.y, B.y, k), A.y), z: safeDir(lerp(A.z, B.z, k), A.z) }
  }
  const stemRows = [{ t: 0, rk: 0 }]
  for (let i = 0; i <= nvS; i++) stemRows.push({ t: i / nvS, rk: 1 })
  stemRows.push({ t: 1, rk: 0 })
  const nvSR = stemRows.length - 1
  m.at()
  surface(m, nuS, nvSR, (u, v) => {
    const q = stemRows[Math.round(v * nvSR)], f = atS(q.t), a = u * TAU, pit = q.rk ? pitAt(q.t, a) : 0
    const prof = 1.15 - 0.14 * q.t + 0.36 * Math.exp(-q.t * 14) + 0.4 * smooth(0.76, 1, q.t) ** 1.7
    const r = stemR * prof * q.rk * (1 - 0.24 * pit + 0.025 * Math.sin(a * 9 + q.t * 6))
    const p = add(f.o, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)))
    return [p[0], Math.max(0, p[1]), p[2]]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = stemRows[Math.round(v * nvSR)], f = atS(q.t), a = u * TAU, pit = q.rk ? pitAt(q.t, a) : 0
      const c = mixc(C.stem(clamp(0.14 + q.t * 0.78)), tint(C.capDark(0.35), 0.72), pit * 0.84)
      m.root(f.o, f.y, false).bind(q.t * flexMax, phase).flex(0)
      m.skin(0.32 + pit * 0.24, 0.24 + pit * 0.65)
      m.ink(ctx.mark(c, p, q.t), ctx.ground(p) * (0.72 + 0.28 * q.t) * (1 - pit * 0.3))
      m.glow(pal.glow2, pit * 0.24 * lit)
    },
  })

  // Gracefully sculpted sunken funnel cap with plump rolled-in margin and bold concentric colour zones!
  const capTop = sp.top
  const capAxis = safeDir(add(sp.dir, mul(leanDir, tilt * 0.45)))
  const capF = safeFrame(capTop, capAxis)
  const rs = clamp(stemR * 1.1 / capR, 0.12, 0.42)
  const bruises = Array.from({ length: hero ? 3 : 2 }, (_, i) => ({ a: i * 2.15 + seed, w: rng.range(0.48, 0.85) }))
  const bruiseAt = a => {
    let b = 0
    for (const q of bruises) {
      let da = (a - q.a + Math.PI) % TAU; if (da < 0) da += TAU; da -= Math.PI
      b = Math.max(b, Math.exp(-((da / q.w) ** 2)))
    }
    return b
  }

  const undPt = s => ({
    r: mix(rs * 0.9, 0.93, s ** 0.9),
    y: mix(-capH * 0.36, capH * 0.32, s ** 0.72) / capR,
  })
  // Deep smooth central funnel bowl rising into a rounded shoulder before curling gracefully into the rolled rim.
  const topPt = s => ({
    r: mix(0, 0.94, s),
    y: (mix(capH * 0.06, capH * 0.56, Math.sin(s * Math.PI * 0.62) ** 1.45) + capH * 0.16 * Math.sin(s * Math.PI) ** 1.2) / capR,
  })
  const nU = ctx.k(hero ? 8 : 5, 4), nL = 5, nT = ctx.k(hero ? 12 : 7, 5), rows = []
  rows.push({ r: 0, y: -capH * 0.46 / capR, z: 0, s: 0 })
  rows.push({ r: rs * 0.65, y: -capH * 0.44 / capR, z: 0, s: 0 })
  for (let i = 0; i <= nU; i++) { const s = i / nU, q = undPt(s); rows.push({ r: q.r, y: q.y, z: 0, s }) }
  const loLip = undPt(1), hiLip = topPt(1), midLipY = (loLip.y + hiLip.y) * 0.5, lipH = (hiLip.y - loLip.y) * 0.5
  for (let i = 1; i < nL; i++) {
    const k = i / nL, ang = -Math.PI * 0.5 + k * Math.PI
    rows.push({ r: 0.94 + Math.cos(ang) * 0.088, y: midLipY + Math.sin(ang) * lipH - Math.sin(k * Math.PI) * 0.028, z: 1, s: 1, k })
  }
  for (let i = nT; i >= 0; i--) { const s = i / nT, q = topPt(s); rows.push({ r: q.r, y: q.y, z: 2, s }) }
  const nvC = rows.length - 1, nuC = ctx.k(hero ? 48 : 28, 16)

  const capWarp = (a, s, r, y) => {
    const lobe = 1 + 0.052 * Math.sin(a * 4 + seed) * (s ** 1.8) + 0.024 * Math.cos(a * 7 - seed) * (s ** 2.2)
    const wav = 0.026 * Math.sin(a * 5 + seed * 1.4) * (s ** 2.2)
    return [r * lobe, y + wav]
  }

  m.at(capF, capR)
  surface(m, nuC, nvC, (u, v) => {
    const q = rows[Math.round(v * nvC)], a = u * TAU
    const [r, y] = capWarp(a, q.s, q.r, q.y)
    const zRidge = q.z === 2 ? 0.009 * Math.sin(q.s * zones * TAU + seed) * smooth(0.1, 0.92, q.s) : 0
    return [Math.cos(a) * r, y + zRidge, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nvC)], a = u * TAU, wp = m.world(p), br = bruiseAt(a)
      m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
      if (q.z === 2 || q.z === 1) {
        // Bold high-contrast concentric Lactarius target zones!
        const n = fbm(Math.cos(a) * 2.2 + seed, q.s * 3.5, Math.sin(a) * 2.2, 2)
        const band = 0.5 + 0.5 * Math.sin(q.s * zones * TAU + n * 1.2 + seed)
        const ringMix = smooth(0.24, 0.76, band)
        const c0 = mixc(C.capDark(clamp(0.15 + q.s * 0.7)), C.capBright(clamp(0.2 + q.s * 0.75)), ringMix)
        const bruiseEdge = q.z === 1 ? br * 0.55 : br * smooth(0.78, 1, q.s) * 0.32
        const col = mixc(c0, C.milk, bruiseEdge)
        m.skin(0.45 + bruiseEdge * 0.3, 0.38 + ringMix * 0.22 + bruiseEdge * 0.45, 0.08)
        m.ink(ctx.mark(col, wp, q.s), (0.62 + 0.38 * q.s) * (0.76 + 0.24 * ringMix))
        m.glow(pal.glow2, bruiseEdge * 0.68 * lit)
      } else {
        const c = mixc(C.gill(0.18 + q.s * 0.55), C.milk, br * 0.48)
        m.skin(0.58, 0.42).ink(c, 0.42 + 0.38 * q.s).glow(pal.glow2, br * 0.38 * lit)
      }
    },
  })

  // Watertight glowing pool of collected latex milk sitting cleanly inside the sunken central funnel bowl!
  if (hasPool) {
    const poolY = capH * 0.25 / capR, poolR = 0.3
    const pRows = [{ r: 0, y: poolY - 0.02 }, { r: poolR, y: poolY - 0.01 }, { r: poolR, y: poolY }, { r: poolR * 0.55, y: poolY + 0.008 }, { r: 0, y: poolY + 0.012 }]
    surface(m, ctx.k(20, 10), pRows.length - 1, (u, v) => {
      const q = pRows[Math.round(v * (pRows.length - 1))], a = u * TAU
      return [Math.cos(a) * q.r, q.y, Math.sin(a) * q.r]
    }, {
      loop: true,
      paint: (u, v) => {
        const q = pRows[Math.round(v * (pRows.length - 1))]
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
        m.skin(0.84, 1, 0.3).ink(C.milk, 0.96).glow(pal.glow2, (0.65 + 0.35 * (1 - q.r / poolR)) * lit)
      },
    })
  }

  // Crisp 3D decurrent gills sweeping down onto the upper stem, bleeding luminous latex along bruised arcs!
  const nGills = Math.max(16, ctx.count(hero ? gills : Math.round(gills * 0.52)))
  const gSteps = hero ? ctx.k(9, 5) : 5
  const dropSites = []
  for (let i = 0; i < nGills; i++) {
    const a = i / nGills * TAU + rng.range(-0.012, 0.012)
    const tier = i % 2 === 0 ? 0 : 1
    const s0 = tier === 0 ? 0.04 : 0.44
    const depth = (tier === 0 ? 0.148 : 0.088) * (capH / capR + 0.55)
    const br = bruiseAt(a)
    surface(m, gSteps, 2, (u, v) => {
      const s = mix(s0, 0.94, u), q = undPt(s), [r, y] = capWarp(a, s, q.r, q.y)
      const env = Math.sin(Math.PI * clamp(u * 0.94 + 0.04)) ** 0.55 * smooth(0, 0.12, 1 - u)
      return [Math.cos(a) * r, y + 0.018 - depth * env * v, Math.sin(a) * r]
    }, {
      thin: true,
      paint: (u, v) => {
        const wet = br * smooth(0.32, 1, v)
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
        m.skin(0.66, 0.38 + wet * 0.6).ink(mixc(C.gill(0.14 + 0.78 * v), C.milk, wet * 0.9), 0.34 + 0.6 * v)
        m.glow(pal.glow2, (wet * 0.88 + smooth(0.75, 1, v) * 0.14) * lit)
      },
    })
    if (tier === 0 && br > 0.28) {
      const s = rng.range(0.32, 0.88), q = undPt(s), [r, y] = capWarp(a, s, q.r, q.y)
      const env = Math.sin(Math.PI * clamp((s - s0) / (0.94 - s0))) ** 0.55
      const pt = [Math.cos(a) * r, y - depth * env * 0.92, Math.sin(a) * r]
      dropSites.push({ pt, a, br, stretched: br > 0.6 && i % 4 === 0 })
    }
  }

  // Optional soft inward-curling fuzzy velvet beard hugging ONLY the rolled lip on the woolly plan (no jagged icicles!).
  if (wool) {
    const nW = ctx.count(hero ? 42 : 22)
    const curlProf = [[0, -0.2], [0.75, 0], [0.62, 0.85], [0.32, 1.55], [0, 2.0]]
    for (let i = 0; i < nW; i++) {
      const a = i / nW * TAU + rng.range(-0.04, 0.04), [r, y] = capWarp(a, 1, 0.99, midLipY - lipH * 0.12)
      const p = [Math.cos(a) * r, y, Math.sin(a) * r]
      // Tuck smoothly inward around the rolled lip like Lactarius torminosus wool.
      const out = safeDir([-Math.cos(a) * 0.75, -0.65, -Math.sin(a) * 0.75])
      const sz = rng.range(0.022, 0.038)
      turned(m, p, out, sz, curlProf, {
        sides: 4, bend: v => [-Math.cos(a) * v * v * sz * 1.4, v * v * sz * 0.75, -Math.sin(a) * v * v * sz * 1.4],
        paint: v => {
          m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0.03, v, a / TAU)
          m.skin(0.68, 0.2).ink(C.gill(0.55 + v * 0.42), 0.72 + 0.28 * v).glow(pal.glow, v * 0.16 * lit)
        },
      })
    }
  }

  // THE SIGNATURE: Plump bleeding milk beads (closed rooted beads!) & long viscous stretched hanging teardrops weeping off gills!
  const dropProf = [[0, -0.2], [0.24, 0], [0.16, 1.35], [0.58, 2.35], [0.88, 3.1], [0.72, 3.72], [0, 4.05]]
  const beadProf = rooted(PROFILES.bead, 0.28)
  const downLoc = safeDir([dot([0, -1, 0], capF.x), dot([0, -1, 0], capF.y), dot([0, -1, 0], capF.z)])
  const puddles = []
  for (let i = 0; i < dropSites.length; i++) {
    const d = dropSites[i], wp = m.world(d.pt)
    if (wp[1] < H * 0.05) continue
    const stretch = d.stretched && wp[1] > capR * 0.4
    const sz = stretch ? Math.min(rng.range(0.068, 0.12), (wp[1] - H * 0.025) / (capR * 4.2)) : rng.range(0.044, 0.074)
    if (sz < 0.025) continue
    turned(m, [d.pt[0], d.pt[1] + 0.018, d.pt[2]], downLoc, sz, stretch ? dropProf : beadProf, {
      sides: ctx.sides(7),
      paint: v => {
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(stretch ? sz * 0.65 : sz * 0.22, smooth(0.18, 1, v), (d.a / TAU + i * 0.17) % 1)
        m.skin(0.86, 1, 0.3).ink(C.milk, 0.92 + 0.08 * v).glow(pal.glow2, (0.62 + 0.38 * v) * lit)
      },
    })
    if (stretch && puddle && puddles.length < 3) puddles.push({ x: wp[0], z: wp[2], r: capR * rng.range(0.14, 0.22) })
  }
  m.at()

  // Watertight organic glossy puddles of dripped luminous latex resting flush on y = 0 directly below weeping gills!
  for (let pi = 0; pi < puddles.length; pi++) {
    const pd = puddles[pi], pSeed = seed + pi * 11.3
    const pRows = [{ q: 0, y: 0 }, { q: 1, y: 0 }, { q: 1, y: 0.002 * H }, { q: 0.72, y: 0.003 * H + pd.r * 0.075 }, { q: 0.35, y: 0.003 * H + pd.r * 0.105 }, { q: 0, y: 0.003 * H + pd.r * 0.115 }]
    surface(m, ctx.k(22, 10), pRows.length - 1, (u, v) => {
      const row = pRows[Math.round(v * (pRows.length - 1))], a = u * TAU
      const lobe = 1 + 0.2 * Math.sin(a * 3 + pSeed) + 0.12 * Math.cos(a * 5 - pSeed * 1.4) + 0.07 * Math.sin(a * 7 + pSeed)
      const r = pd.r * row.q * lobe
      return [pd.x + Math.cos(a) * r, row.y, pd.z + Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const row = pRows[Math.round(v * (pRows.length - 1))]
        m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.86, 1, 0.32).ink(C.milk, 0.95).glow(pal.glow2, (0.78 * (1 - row.q * 0.42)) * lit)
      },
    })
  }
  return { capTop, capR, capH }
}

export function buildBleedgill(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ troop: 3.2, tilted: 3.0, shelfcluster: 2.6, woolly: 2.0 }))
  const a0 = rng.range(0, TAU), zones = Math.round(clamp(g.zones ?? 6, 4, 10))
  const gills = Math.round(clamp(g.gills ?? 38, 22, 54)), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  groundRoots(ctx, m, foot(H * 0.14))
  myceliumPad(ctx, m, [0, 0, 0], H * 0.18, { cords: 5, reach: 1.55, glow: 0.25, seed })

  if (plan === 'tilted') {
    // Dramatic leaning elder displaying full bleeding gills & dripping straight into a smaller junior's glowing funnel pool!
    const d = [Math.cos(a0), 0, Math.sin(a0)]
    milkMushroom(ctx, m, [-d[0] * H * 0.14, 0, -d[2] * H * 0.14], d, H * 0.72, H * 0.092, H * 0.4, H * 0.23, {
      zones, gills, wool: false, tilt: 0.62, flexMax: 0.22, phase: 0.1, seed, hero: true, hasPool: false, puddle: true,
    })
    milkMushroom(ctx, m, [d[0] * H * 0.24, 0, d[2] * H * 0.24], [-d[0] * 0.2, 0, -d[2] * 0.2], H * 0.34, H * 0.068, H * 0.26, H * 0.16, {
      zones, gills: Math.round(gills * 0.78), wool: false, tilt: 0.14, flexMax: 0.14, phase: 0.55, seed: seed + 11, hero: true, hasPool: true, puddle: false,
    })
    return
  }

  if (plan === 'shelfcluster') {
    const n = rng.int(4, 6)
    for (let i = 0; i < n; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / n), a = a0 + i * GOLDEN + rng.range(-0.18, 0.18)
      const sc = mix(1, 0.44, q ** 0.85) * rng.range(0.88, 1.08), off = H * q * (0.14 + spread * 0.14)
      milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.25 + q * 0.65), 0, Math.sin(a) * (0.25 + q * 0.65)], H * 0.7 * sc, H * 0.088 * sc, H * 0.35 * sc, H * 0.21 * sc, {
        zones, gills, wool: false, tilt: 0.22 + q * 0.28, flexMax: 0.22 * sc, phase: i / n, seed: seed + i * 7.3, hero: i < 2, hasPool: i > 0, puddle: i === 0,
      })
    }
    return
  }

  if (plan === 'woolly') {
    const n = rng.int(2, 3)
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.3 + rng.range(-0.25, 0.25), sc = i === 0 ? 1 : mix(0.68, 0.48, i / n)
      const off = i === 0 ? 0 : H * rng.range(0.24, 0.36) * (0.7 + spread * 0.4)
      milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.18 + i * 0.22), 0, Math.sin(a) * (0.18 + i * 0.22)], H * 0.56 * sc, H * 0.098 * sc, H * 0.39 * sc, H * 0.23 * sc, {
        zones: zones + 1, gills, wool: true, tilt: 0.28, flexMax: 0.18 * sc, phase: i / n, seed: seed + i * 9.1, hero: i < 2, hasPool: i === 0, puddle: i === 0,
      })
    }
    return
  }

  // Default plan 'troop': one grand mature zoned funnel elder + 2-3 staggered younger cupped milkcaps.
  const n = rng.int(3, 4)
  for (let i = 0; i < n; i++) {
    const q = i === 0 ? 0 : Math.sqrt(i / n), a = a0 + i * GOLDEN
    const sc = i === 0 ? 1 : mix(0.68, 0.36, q), off = i === 0 ? 0 : H * mix(0.22, 0.36, q) * (0.65 + spread * 0.45)
    milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.2 + q * 0.38), 0, Math.sin(a) * (0.2 + q * 0.38)], H * 0.68 * sc, H * 0.092 * sc, H * 0.39 * sc, H * 0.23 * sc, {
      zones, gills, wool: false, tilt: i === 0 ? 0.34 : 0.22, flexMax: 0.22 * sc, phase: i / n, seed: seed + i * 8.3, hero: i < 2, hasPool: i === 0, puddle: i === 0,
    })
  }
}

// ============================================================================
// 6. FLUTESADDLES — Elfin saddles and false morels (elfin-saddles)
//    Deeply fluted, chambered lacunose stalks with broad gothic buttress ribs
//    around a glowing lantern core, hoisting origami-folded elfin saddle wings
//    or deeply wrinkled cerebral-folded Gyromitra false-morel caps.
// ============================================================================

const saddleColours = ctx => ctx.once('gf-saddle-col', r => {
  const p = ctx.pal, pale = r.chance(0.45)
  const rib = pale
    ? ramp([tune(p.rim, -0.22, 0.55), tune(p.rim, -0.04, 0.45), p.thread])
    : ramp([tune(p.base, 0.06, 0.65), tune(p.stem, 0.02, 0.65), tune(p.rim, -0.1, 0.6)])
  const top = pale
    ? ramp([tune(p.rim, -0.14, 0.58), tune(p.disc, -0.02, 0.65), p.thread])
    : ramp([tint(p.base, 0.48), tune(p.stem, -0.12, 0.85), tune(p.top, -0.04, 0.95), p.disc])
  const under = ramp([tune(p.rim, -0.2, 0.6), p.rim, p.thread])
  return { rib, top, under, pale }
})

/**
 * Watertight architectural chambered/lacunose Helvella stalk: glowing central spore-nerve lantern core
 * wrapped in 5-8 broad blade-flanged weaving vertical buttress ribs and flush anastomosing bridges
 * carving tall gothic lacunae out of one sculpted column!
 */
function lacunoseStalk(ctx, m, pts, r0, r1, {
  ribs = 6, flexMax = 0.24, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const P = evenPath(pts, ctx.k(hero ? 18 : 11, 8)), fs = frames(P), N = fs.length - 1
  const atF = t => {
    const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, A = fs[i], B = fs[i + 1]
    return { o: lerp(A.o, B.o, k), x: safeDir(lerp(A.x, B.x, k), A.x), y: safeDir(lerp(A.y, B.y, k), A.y), z: safeDir(lerp(A.z, B.z, k), A.z) }
  }
  const radEnv = t => mix(r0, r1, t ** 0.72) * (1 + 0.52 * Math.exp(-t * 11) + 0.14 * Math.sin(t * Math.PI) + 0.2 * smooth(0.82, 1, t))

  // 1. Glowing inner spore-nerve lantern core (watertight solidTube).
  m.at()
  solidTube(m, P, {
    keepRoot: true, sides: ctx.sides(8), cap: 'round',
    radius: t => radEnv(t) * (0.46 + 0.08 * Math.sin(t * 22 + seed)),
    paint: (t, a, p) => {
      const f = atF(t)
      m.root(f.o, f.y, false).bind(t * flexMax, phase).flex(0).skin(0.62, 0.55)
      m.ink(mixc(C.rib(0.15 + t * 0.5), pal.throat, 0.48), 0.52 + 0.45 * t)
      m.glow(pal.glow, (0.34 + 0.58 * Math.sin(t * Math.PI) ** 0.7) * lit)
    },
  })

  // 2. 5-8 broad sculpted vertical buttress-flanges merging into the core and opening real gothic vertical cavities!
  const nRibs = clamp(Math.round(ribs), 5, 9), ribPaths = []
  for (let i = 0; i < nRibs; i++) {
    const aBase = i / nRibs * TAU + seed * 0.7
    const weaveFreq = rng.range(1.6, 2.6) * Math.PI, phR = rng.range(0, TAU)
    const rPts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N, f = fs[j], R = radEnv(t)
      const a = aBase + 0.22 * Math.sin(t * weaveFreq + phR) * Math.sin(t * Math.PI)
      // Stay well fused at foot and cap crown, arch outward in middle to carve clean vertical gothic slots.
      const outR = R * (0.68 + 0.34 * Math.sin(t * Math.PI * 0.92 + 0.12) + 0.12 * Math.cos(t * weaveFreq * 1.4 + i))
      const p = add(f.o, add(mul(f.x, Math.cos(a) * outR), mul(f.z, Math.sin(a) * outR)))
      rPts.push([p[0], Math.max(0, p[1]), p[2]])
    }
    ribPaths.push(rPts)
    const rFs = frames(cleanPath(rPts))
    solidTube(m, rFs, {
      keepRoot: true, sides: hero ? ctx.sides(8) : 6, flat: 0.48, cap: 'round',
      radius: t => radEnv(t) * (0.36 + 0.09 * Math.sin(t * 14 + i)),
      section: a => 1 + 0.22 * Math.cos(a * 2),
      paint: (t, a, p) => {
        const f = atF(t), edge = 0.5 + 0.5 * Math.cos(a)
        m.root(f.o, f.y, false).bind(t * flexMax, phase).flex(0).skin(0.38, 0.28)
        m.ink(ctx.mark(C.rib(clamp(0.18 + t * 0.52 + edge * 0.28)), p, t), ctx.ground(p) * (0.58 + 0.42 * edge))
        m.glow(pal.glow, (1 - edge) * smooth(0.12, 0.85, t) * 0.24 * lit)
      },
    })
  }

  // 3. Flush wide anastomosing cross-bridges fusing adjacent ribs into sculpted gothic chambers (watertight solidTube).
  const nBr = hero ? Math.min(nRibs + 3, 9) : Math.min(nRibs, 5)
  for (let i = 0; i < nBr; i++) {
    const rA = ribPaths[i % nRibs], rB = ribPaths[(i + 1) % nRibs]
    const tA = rng.range(0.18, 0.78), tB = clamp(tA + rng.range(-0.14, 0.14), 0.14, 0.86)
    const pA = atPath(rA, tA).p, pB = atPath(rB, tB).p, tMid = (tA + tB) * 0.5, fM = atF(tMid)
    const outMid = safeDir(sub(lerp(pA, pB, 0.5), fM.o))
    const pMid = mad(fM.o, outMid, radEnv(tMid) * 0.88)
    const bPts = curve([pA, pMid, pB], 6)
    solidTube(m, bPts, {
      keepRoot: true, sides: 6, flat: 0.52, cap: 'round',
      radius: t => radEnv(tMid) * 0.26 * (1 - 0.18 * Math.sin(Math.PI * t)),
      paint: (t, a, p) => {
        const tm = mix(tA, tB, t), fm = atF(tm)
        m.root(fm.o, fm.y, false).bind(tm * flexMax, phase).flex(0).skin(0.38, 0.28)
        m.ink(C.rib(0.35 + tm * 0.45), 0.74).glow()
      },
    })
  }
  m.at()
  return { top: P[N], dir: fs[N].y, fs }
}

/**
 * Watertight thick-walled origami-folded Helvella elfin saddle cap:
 * asymmetric 2- or 3-lobed hyperbolic saddle wings soaring upward on one crest and draping down beside the fluted column.
 */
function saddleCap(ctx, m, top, axis, R, {
  lobes = 2, fold = 0.64, flexMax = 0.24, phase = 0, seed = 1, hero = true,
} = {}) {
  const { pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const f = safeFrame(top, axis), ph = seed * 2.31, k = clamp(Math.round(lobes), 2, 3)
  const nu = ctx.k(hero ? 52 : 30, 18), nS = ctx.k(hero ? 9 : 6, 4), nL = 4

  // Asymmetric origami saddle mid-surface: soaring twisted wing-peaks and curled overhanging saddle-flaps.
  const midPt = (a, s) => {
    const s2 = s * s, w1 = Math.cos(a * k + ph), w2 = Math.sin(a * k * 2 + ph * 1.4)
    const asym = 1 + 0.16 * Math.cos(a + ph * 0.7) * smooth(0.2, 1, s)
    const lobeR = (0.88 + 0.16 * w1 * (s ** 1.4) + 0.08 * Math.cos(a * (k * 2 + 1) - ph) * s2) * (0.94 + 0.08 * Math.sin(a + ph))
    const r = s * lobeR * (1 - 0.14 * Math.max(0, w1) * (s ** 2.4))
    const arch = 0.1 * (1 - s * 0.35) + fold * (0.58 * w1 * asym * s2 + 0.14 * w2 * (s ** 2.6))
    const curl = -0.16 * Math.max(0, -w1) * (s ** 3)
    return [Math.cos(a) * r, arch + curl, Math.sin(a) * r]
  }
  const thick = s => 0.11 * (1 - 0.58 * (s ** 0.85)) + 0.032

  const rows = []
  for (let i = 0; i <= nS; i++) rows.push({ z: 0, s: i / nS })
  for (let i = 1; i < nL; i++) rows.push({ z: 1, s: 1, k: i / nL })
  for (let i = nS; i >= 0; i--) rows.push({ z: 2, s: i / nS })
  const nv = rows.length - 1

  const posOf = (a, q) => {
    const p = midPt(a, q.s), th = thick(q.s)
    const vein = q.z === 0 ? 0.024 * (Math.abs(Math.cos(a * 6 + ph)) ** 6) * Math.sin(Math.PI * q.s) : 0
    if (q.z === 0) return [p[0], p[1] - th * 0.48 - vein, p[2]]
    if (q.z === 2) return [p[0], p[1] + th * 0.52, p[2]]
    const ang = -Math.PI * 0.5 + q.k * Math.PI, rad = safeDir([p[0], 0, p[2]])
    return [p[0] + rad[0] * Math.cos(ang) * th * 0.5, p[1] + Math.sin(ang) * th * 0.5, p[2] + rad[2] * Math.cos(ang) * th * 0.5]
  }

  m.at(f, R)
  surface(m, nu, nv, (u, v) => posOf(u * TAU, rows[Math.round(v * nv)]), {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nv)], a = u * TAU, wp = m.world(p)
      const peak = smooth(0.15, 0.92, Math.cos(a * k + ph)) * smooth(0.55, 1, q.s)
      const sway = smooth(0.24, 1, q.s)
      m.anchor(top, UP); m.part = 0; m.bind(flexMax, phase).flex(0.1, sway, phase + u * 0.25)
      if (q.z === 2) {
        const n = fbm(p[0] * 3.2 + seed, p[1] * 3.2, p[2] * 3.2, 2)
        const c = mixc(C.top(clamp(0.16 + q.s * 0.58 + n * 0.2)), pal.rim, peak * 0.45)
        m.skin(0.36, 0.24, 0.08).ink(ctx.mark(c, wp, q.s), 0.58 + 0.42 * q.s)
        m.glow(pal.glow, peak * 0.34 * lit)
      } else if (q.z === 1) {
        m.skin(0.55, 0.45).ink(pal.rim, 0.92).glow(pal.glow2, (0.34 + peak * 0.58) * lit)
      } else {
        const vein = Math.abs(Math.cos(a * 6 + ph)) ** 7 * smooth(0.08, 0.85, q.s)
        m.skin(0.58, 0.34).ink(mixc(C.under(0.2 + q.s * 0.65), pal.tip, vein * 0.55), 0.48 + 0.42 * q.s)
        m.glow(pal.glow, (vein * 0.56 + smooth(0.8, 1, q.s) * 0.25) * lit)
      }
    },
  })
  m.at()
}

/**
 * Overhanging Gyromitra false-morel cerebral-fold cap:
 * deeply creased, meandering brain-wrinkled hood-folds billowing asymmetrically over the fluted stalk
 * (strong domain-warped gyri/sulci grooves glowing softly inside the dark creases, never smooth round balls!).
 */
function gyromitraCap(ctx, m, top, axis, R, {
  flexMax = 0.22, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const f = safeFrame(top, axis)

  // Deep domain-warped cerebral gyri/sulci fold height (0 = deep narrow crease, 1 = plump meandering ridge).
  const brainFold = (q, sSeed) => {
    const w1 = fbm(q[0] * 2.1 + sSeed, q[1] * 2.1, q[2] * 2.1, 3) * 2.2
    const w2 = fbm(q[0] * 3.4 - sSeed, q[1] * 3.4 + w1 * 0.5, q[2] * 3.4, 2) * 1.6
    const g1 = Math.abs(Math.sin(q[0] * 6.5 + q[2] * 4.2 + w1))
    const g2 = Math.abs(Math.sin(q[1] * 6.0 - q[0] * 3.8 + w2))
    return clamp(Math.min(g1, g2 * 0.88 + 0.14))
  }

  const drawFoldedHood = (loc, lAxis, rX, rY, rZ, sSeed, nu, nv) => {
    const lf = safeFrame(loc, lAxis)
    m.at(f, R)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const q = [Math.cos(a) * sb, -Math.cos(b), Math.sin(a) * sb]
      // Strong meandering ridge-and-sulcus displacement + overhanging hood asymmetry!
      const g = brainFold(q, sSeed)
      const gyrus = 0.66 + 0.42 * (g ** 0.52)
      const undul = 1 + 0.16 * Math.sin(a * 3 + b * 2 + sSeed) * sb
      const skirt = q[1] < 0 ? 1 + 0.18 * (-q[1]) : 1
      const lp = [q[0] * rX * gyrus * undul * skirt, q[1] * rY * gyrus, q[2] * rZ * gyrus * undul * skirt]
      return add(lf.o, add(mul(lf.x, lp[0]), add(mul(lf.y, lp[1]), mul(lf.z, lp[2]))))
    }, {
      loop: true,
      paint: (u, v, p) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
        const q = [Math.cos(a) * sb, -Math.cos(b), Math.sin(a) * sb]
        const g = brainFold(q, sSeed), valley = 1 - smooth(0.04, 0.42, g), wp = m.world(p)
        const c = mixc(C.top(clamp(0.18 + (1 - valley) * 0.55 + v * 0.2)), tint(pal.throat, 0.72), valley * 0.78)
        m.anchor(top, UP); m.part = 0; m.bind(flexMax, phase).flex(0.03, smooth(0.25, 1, len(p)), phase)
        m.skin(0.28 + valley * 0.36, 0.28 + (1 - valley) * 0.22)
        m.ink(ctx.mark(c, wp, v), (0.42 + 0.58 * smooth(-0.7, 0.6, q[1])) * (1 - valley * 0.52))
        m.glow(pal.glow, valley * valley * 0.78 * lit)
      },
    })
    m.at()
  }

  // Broad, deeply crumpled central false-morel brain-hood + 4-6 draped overhanging cerebral folds!
  drawFoldedHood([0, 0.28, 0], UP, 0.88, 0.72, 0.84, seed, ctx.k(hero ? 36 : 22, 12), ctx.k(hero ? 24 : 14, 9))
  const nLobes = hero ? 5 : 3
  for (let i = 0; i < nLobes; i++) {
    const a = i * GOLDEN + seed, hi = i === nLobes - 1
    const rad = hi ? rng.range(0.12, 0.26) : rng.range(0.36, 0.54)
    const y = hi ? rng.range(0.48, 0.66) : rng.range(0.02, 0.24)
    const loc = [Math.cos(a) * rad, y, Math.sin(a) * rad]
    const lAxis = safeDir([Math.cos(a + 0.7) * 0.65, hi ? 0.88 : 0.42, Math.sin(a + 0.7) * 0.65])
    const s = hi ? rng.range(0.42, 0.52) : rng.range(0.46, 0.62)
    drawFoldedHood(loc, lAxis, s * 1.18, s * 0.72, s * 0.92, seed + (i + 1) * 5.7, ctx.k(hero ? 24 : 16, 10), ctx.k(hero ? 16 : 10, 7))
  }
}

export function buildFlutesaddle(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ mitre: 3.2, brain: 2.6, choir: 2.5, double: 2.2 }))
  const a0 = rng.range(0, TAU), ribs = Math.round(clamp(g.ribs ?? 6, 5, 9))
  const fold = clamp(g.fold ?? 0.64, 0.35, 0.95), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  groundRoots(ctx, m, foot(H * 0.13))
  myceliumPad(ctx, m, [0, 0, 0], H * 0.16, { cords: 5, reach: 1.55, glow: 0.3, seed })

  const growOne = ({ base, dir, h, rF, capF, isBrain, lobes, ph, s, hero }) => {
    if (dist(base, [0, 0, 0]) > H * 0.12) myceliumPad(ctx, m, base, h * rF * 2.1, { cords: 2, reach: 1.4, glow: 0.22, seed: s })
    const stemH = h * (isBrain ? 0.6 : 0.68)
    const sp = growCurve(rng, base, safeDir(dir), stemH, { goal: safeDir(add(UP, mul(dir, 0.22))), pull: 1.5, wander: 0.18, steps: ctx.k(14, 7) })
    const sr = h * rF, fl = clamp(h / H * 0.24, 0.1, 0.26)
    const st = lacunoseStalk(ctx, m, sp.pts, sr * 1.18, sr * 0.84, { ribs, flexMax: fl, phase: ph, seed: s, hero })
    const capR = h * capF, capTop = mad(st.top, st.dir, isBrain ? -capR * 0.1 : -capR * 0.04)
    if (isBrain) gyromitraCap(ctx, m, capTop, st.dir, capR, { flexMax: fl, phase: ph, seed: s, hero })
    else saddleCap(ctx, m, capTop, st.dir, capR, { lobes, fold, flexMax: fl, phase: ph, seed: s, hero })
  }

  if (plan === 'double') {
    const sep = H * 0.12, joinY = H * 0.64, joinP = [Math.cos(a0) * H * 0.04, joinY, Math.sin(a0) * H * 0.04]
    const side = [Math.cos(a0 + 1.57), 0, Math.sin(a0 + 1.57)]
    for (const sgn of [-1, 1]) {
      const pts = curve([
        [side[0] * sgn * sep, 0, side[2] * sgn * sep],
        [side[0] * sgn * sep * 1.15, joinY * 0.38, side[2] * sgn * sep * 1.15],
        [side[0] * sgn * sep * 0.42 + joinP[0] * 0.6, joinY * 0.78, side[2] * sgn * sep * 0.42 + joinP[2] * 0.6],
        joinP,
      ], ctx.k(16, 8))
      lacunoseStalk(ctx, m, pts, H * 0.074, H * 0.058, { ribs: Math.max(5, ribs - 1), flexMax: 0.22, phase: 0.1, seed: seed + (sgn > 0 ? 7 : 0), hero: true })
    }
    const capR = H * 0.38
    saddleCap(ctx, m, mad(joinP, UP, -capR * 0.12), UP, capR, { lobes: 3, fold: fold * 1.08, flexMax: 0.22, phase: 0.1, seed, hero: true })
    saddleCap(ctx, m, mad(joinP, UP, capR * 0.02), UP, capR * 0.54, { lobes: 2, fold: fold * 0.95, flexMax: 0.22, phase: 0.1, seed: seed + 13, hero: false })
    return
  }

  if (plan === 'brain') {
    const n = rng.int(2, 3)
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.25 + rng.range(-0.2, 0.2), sc = i === 0 ? 1 : mix(0.68, 0.46, i / n)
      const off = i === 0 ? 0 : H * rng.range(0.18, 0.28) * (0.65 + spread * 0.45)
      growOne({
        base: [Math.cos(a) * off, 0, Math.sin(a) * off],
        dir: [Math.cos(a) * (0.14 + i * 0.22), 1, Math.sin(a) * (0.14 + i * 0.22)],
        h: H * sc, rF: 0.095, capF: 0.35, isBrain: true, lobes: 2, ph: i / n, s: seed + i * 9.7, hero: i === 0,
      })
    }
    return
  }

  if (plan === 'choir') {
    const n = rng.int(4, 6)
    for (let i = 0; i < n; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / n), a = a0 + i * GOLDEN
      const sc = mix(1, 0.46, q ** 0.85) * rng.range(0.88, 1.08)
      const off = H * q * (0.16 + spread * 0.16)
      growOne({
        base: [Math.cos(a) * off, 0, Math.sin(a) * off],
        dir: [Math.cos(a) * (0.1 + q * 0.46 * spread), 1, Math.sin(a) * (0.1 + q * 0.46 * spread)],
        h: H * sc, rF: 0.068, capF: 0.29, isBrain: false, lobes: i % 3 === 0 ? 3 : 2, ph: i / n, s: seed + i * 6.3, hero: i < 2,
      })
    }
    return
  }

  // Default plan 'mitre': tall heroic chambered elfin saddle + 1-2 angled companion saddles at its foot.
  const n = rng.int(2, 3), heroLobes = rng.chance(0.55) ? 2 : 3
  for (let i = 0; i < n; i++) {
    const a = a0 + i * 2.2 + rng.range(-0.25, 0.25), sc = i === 0 ? 1 : mix(0.64, 0.44, i / n)
    const off = i === 0 ? 0 : H * rng.range(0.17, 0.26) * (0.65 + spread * 0.45)
    growOne({
      base: [Math.cos(a) * off, 0, Math.sin(a) * off],
      dir: [Math.cos(a) * (0.14 + i * 0.28), 1, Math.sin(a) * (0.14 + i * 0.28)],
      h: H * sc, rF: i === 0 ? 0.088 : 0.074, capF: i === 0 ? 0.34 : 0.3,
      isBrain: false, lobes: i === 0 ? heroLobes : (heroLobes === 2 ? 3 : 2), ph: i / n, s: seed + i * 11.3, hero: i === 0,
    })
  }
}
