// Floor- and fruiting-body fungi for gaps-fungi:
//   buildSporeshot (pin-moulds), buildBleedgill (milkcaps), buildFlutesaddle (elfin-saddles).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { ramp, tune } from '../core/color.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { atPath, cleanPath, evenPath, foot, glassTube, groundRoots, growCurve, mixc, myceliumPad, safeDir, safeFrame, tint, UP } from './gaps-fungi.js'

// ============================================================================
// 4. SPORESHOTS — Pin moulds and spore cannons (pin-moulds)
//    Glassy hair-thin sporangiophores erupting in miniature starburst forests,
//    topped with Pilobolus focusing dew-lenses + jet-black spore projectiles
//    or Phycomyces crystal spore spheres and shaft dew-beads.
// ============================================================================

const mouldColours = ctx => ctx.once('gf-mould-col', r => {
  const p = ctx.pal
  return {
    clod: ramp([tint(p.base, 0.45), tint(p.stem, 0.52), tune(p.top, -0.18, 0.55)]),
    glass: ramp([tune(p.rim, -0.04, 0.55), tune(p.thread, 0, 0.4), p.thread]),
    cap: ramp([tint(p.base, 0.1), tint(p.base, 0.22), tune(p.stem, -0.25, 0.5)]),
    ocellus: ramp([p.glow, p.glow2, p.tip]),
  }
})

/** Stamp one shared motion law onto every vertex written since `from`, so stalk, dew-beads, glass lens, core and black cap move as one unbroken body. */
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

/** Dark textured organic humus/peat substrate clod sitting squarely on y = 0. Returns sampleSurf(dir) -> { p, n }. */
function mouldClod(ctx, m, center, R, heightRatio, { seed = 1 } = {}) {
  const { pal, height: H } = ctx, C = mouldColours(ctx), lit = ctx.lit
  const rx = R, ry = R * heightRatio, rz = R * (0.92 + 0.16 * Math.sin(seed))
  const lump = d => 1 + 0.18 * fbm(d[0] * 2.4 + seed, d[1] * 2.4, d[2] * 2.4, 3) + 0.08 * Math.sin(Math.atan2(d[2], d[0]) * 5 + seed)
  const nu = ctx.k(28, 12), nv = ctx.k(14, 7)
  // Counterclockwise closed mound: bottom center -> bottom rim -> dome -> top apex.
  const rows = [{ b: 0, rk: 0, yk: 0 }, { b: 0, rk: 0.98, yk: 0.02 }]
  for (let i = 1; i <= nv; i++) {
    const t = i / nv, b = t * Math.PI * 0.5
    rows.push({ b, rk: Math.cos(b), yk: Math.sin(b) })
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
      m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.22, 0.18)
      m.ink(ctx.mark(C.clod(clamp(0.18 + rim * 0.55 + n * 0.35)), p, v), ctx.ground(p) * (0.52 + 0.45 * rim))
      m.glow(pal.glow, smooth(0.65, 1, n + 0.5) * 0.16 * lit)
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
 * basal trophocyst collar -> glassy phototropic stalk (+ clinging dew-beads) -> crystal lens vesicle or spore-sphere
 * -> glowing inner ocellus/kernel seated on stalk tip -> glossy obsidian projectile dome (for cannon).
 */
function pinUnit(ctx, m, baseP, startDir, sunDir, L, rStalk, {
  cannon = true, headScale = 1, dew = 1, hostFlex = 0, hostPhase = 0, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = mouldColours(ctx), lit = ctx.lit
  const from = m.n, d0 = safeDir(startDir)
  // Phototropic curve bending smoothly from radial emergence direction toward sunDir.
  const steps = hero ? ctx.k(8, 5) : ctx.k(6, 4)
  const sp = growCurve(rng, mad(baseP, d0, -rStalk * 1.4), d0, L, { goal: sunDir, pull: cannon ? 1.55 : 0.95, wander: 0.12, steps, floor: rStalk * 3 })
  const top = sp.top, dir = sp.dir, headR = rStalk * (cannon ? 5.6 : 4.8) * headScale

  // Tiny swollen basal trophocyst collar anchoring the glassy hair into the substrate.
  m.at()
  turned(m, mad(baseP, d0, -rStalk * 0.8), d0, rStalk * 2.1, [[0, 0], [0.95, 0.25], [1.1, 0.75], [0.55, 1.35], [0, 1.65]], {
    sides: 5,
    paint: v => m.skin(0.65, 0.88, 0.2).ink(C.glass(0.3 + v * 0.5), 0.75 + 0.25 * v).glow(pal.glow, 0.28 * (1 - v * 0.5) * lit),
  })

  // Glassy translucent sporangiophore shaft swelling slightly as it enters the lens vesicle.
  glassTube(m, sp.pts, {
    keepRoot: true, sides: hero ? ctx.sides(6) : 5, cap: 'none',
    radius: t => rStalk * (1.25 - t * 0.45 + 0.85 * smooth(0.84, 1, t) ** 1.6),
    paint: t => {
      m.skin(0.88, 1, 0.24).ink(C.glass(0.35 + t * 0.55), 0.92)
      m.glow(pal.glow, (0.12 + 0.28 * smooth(0.7, 1, t)) * lit)
    },
  })

  // Optional clinging crystalline dew-droplets seated directly onto the glassy shaft.
  if (dew > 0 && hero) {
    for (let i = 0; i < dew; i++) {
      const t = rng.range(0.28, 0.72), q = atPath(sp.pts, t), side = perp(q.d)
      const a = seed * 3 + i * 2.4, out = safeDir(add(mul(side, Math.cos(a)), mul(cross(q.d, side), Math.sin(a))))
      const dr = rStalk * rng.range(1.4, 2.2)
      turned(m, mad(q.p, out, rStalk * 0.35), out, dr, PROFILES.ball, {
        sides: 6,
        paint: v => m.skin(0.86, 1, 0.42).ink(pal.thread, 0.95).glow(pal.glow2, 0.24 * v * lit),
      })
    }
  }

  const headF = safeFrame(mad(top, dir, -headR * 0.14), dir)
  m.at(headF, headR)
  if (cannon) {
    // Pilobolus spore cannon:
    // 1. Bright glowing carotenoid ocellus light-sensor collar seated right on the stalk neck inside the glass lens.
    turned(m, [0, 0.02, 0], UP, 0.52, [[0, 0], [0.72, 0.12], [0.92, 0.48], [0.65, 0.82], [0, 0.98]], {
      sides: ctx.sides(7),
      paint: v => m.skin(0.75, 0.95, 0.2).ink(C.ocellus(0.2 + v * 0.75), 0.95).glow(v > 0.5 ? pal.glow2 : pal.glow, (0.68 + 0.32 * v) * lit),
    })
    // 2. Swollen crystal-clear teardrop focusing vesicle (glass: true).
    const nu = hero ? ctx.k(14, 8) : 9, nv = hero ? ctx.k(9, 5) : 6
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const pinch = mix(0.68, 1.06, smooth(0, 0.58, v)) * (1 - 0.12 * smooth(0.82, 1, v))
      return [Math.cos(a) * sb * pinch, (1 - Math.cos(b)) * 0.88, Math.sin(a) * sb * pinch]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const ring = Math.exp(-((v - 0.26) ** 2) * 32)
        m.skin(0.9, 1, 0.38).ink(mixc(C.glass(0.65), pal.tip, ring * 0.65), 1)
        m.glow(ring > 0.3 ? pal.glow2 : pal.glow, clamp(0.16 + ring * 0.72 + smooth(0.75, 1, v) * 0.25) * lit)
      },
    })
    // 3. Mirror-glossy obsidian-black sporangium projectile hat seated squarely on the vesicle crown!
    const hatProf = [[0, 0], [0.78, 0.04], [1.05, 0.18], [0.96, 0.48], [0.62, 0.76], [0, 0.88]]
    turned(m, [0, 1.54, 0], UP, 0.76, hatProf, {
      sides: hero ? ctx.sides(10) : 7,
      paint: v => {
        const rim = smooth(0.18, 0.02, v)
        m.skin(0.18, 1, 0.48).ink(mixc(C.cap(v * 0.8), pal.glow, rim * 0.4), 0.85 + 0.15 * v)
        m.glow(pal.glow, rim * 0.62 * lit)
      },
    })
  } else {
    // Phycomyces / bonnet pin mould:
    // 1. Glowing inner spore-kernel seated straight on the stalk tip inside the dew-sphere.
    turned(m, [0, 0.04, 0], UP, 0.56, PROFILES.ball, {
      sides: ctx.sides(7),
      paint: v => m.skin(0.75, 0.9, 0.25).ink(pal.tip, 0.92).glow(pal.glow2, (0.62 + 0.38 * v) * lit),
    })
    // 2. Shimmering translucent crystal spore-sphere wrapping the kernel.
    const nu = hero ? ctx.k(14, 8) : 9, nv = hero ? ctx.k(9, 5) : 6
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(a) * sb * 0.96, (1 - Math.cos(b)) * 0.94, Math.sin(a) * sb * 0.96]
    }, {
      loop: true, glass: true,
      paint: (u, v) => m.skin(0.88, 1, 0.48).ink(C.glass(0.45 + v * 0.5), 1).glow(pal.glow, (0.22 + 0.38 * smooth(0.65, 1, v)) * lit),
    })
  }
  m.at()

  // Lock every vertex of this pin unit to ONE continuous arc-length motion law from baseP!
  const totalL = L + headR * (cannon ? 2.2 : 1.9)
  stampPin(m, from, baseP, d0, totalL, L * 0.22, phase, hostFlex, hostPhase)
}

export function buildSporeshot(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cushion: 3.2, bonnet: 2.6, cluster: 2.4, canopy: 2.2 }))
  const style = ctx.once('style', r => r.weighted({ cannon: 3.2, mixed: 2.6, pin: 1.8 }))
  const a0 = rng.range(0, TAU), nPins = Math.round(clamp(g.pins ?? 62, 24, 96))
  const spread = clamp(g.spread ?? 0.65, 0.2, 1), headScale = clamp(g.lensSize ?? 1.05, 0.72, 1.45)
  const sunDir = safeDir([Math.cos(a0) * 0.28, 1, Math.sin(a0) * 0.28]), seed = rng.range(1, 80)
  const isCannon = i => style === 'cannon' ? true : style === 'pin' ? false : i % 3 !== 2

  if (plan === 'bonnet') {
    // Bonnet mould (Spinellus): a weathered dark host mushroom crowned with an explosive halo of glassy pin-mould needles!
    const C = mouldColours(ctx), stemH = H * 0.54, capR = H * 0.24, capH = H * 0.18, r0 = H * 0.036
    const sp = growCurve(rng, [0, 0, 0], safeDir([Math.cos(a0) * 0.18, 1, Math.sin(a0) * 0.18]), stemH, { goal: UP, pull: 1.4, wander: 0.22, steps: ctx.k(14, 7) })
    groundRoots(ctx, m, foot(r0 * 1.5))
    myceliumPad(ctx, m, [0, 0, 0], r0 * 2.2, { cords: 5, reach: 1.6, glow: 0.22, seed })
    m.at()
    tube(m, sp.pts, {
      keepRoot: true, sides: ctx.sides(12), cap: 'round',
      radius: t => r0 * mix(1.3, 0.75, t) * (1 + 0.35 * Math.exp(-t * 12)),
      paint: (t, a, p) => m.root(sp.pts[Math.min(sp.pts.length - 1, Math.round(t * (sp.pts.length - 1)))], UP, false).bind(t * 0.14, 0.1).flex(0).skin(0.28, 0.2).ink(C.clod(0.2 + t * 0.55), ctx.ground(p)).glow(),
    })
    // Host dark mushroom dome (closed counterclockwise profile, part = 0 anchored at sp.top).
    const capF = safeFrame(mad(sp.top, sp.dir, -capH * 0.12), safeDir(add(sp.dir, [0, 0.65, 0])))
    const nu = ctx.k(28, 12), nT = 7, rows = [{ r: r0 * 0.6, y: -capH * 0.08 }, { r: capR * 0.94, y: -capH * 0.06 }, { r: capR, y: capH * 0.08 }]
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
        m.skin(0.26, 0.24).ink(ctx.mark(C.clod(0.25 + v * 0.5), m.world(p), v), 0.55 + 0.45 * v).glow()
      },
    })
    m.at()
    // Radiant crystal pincushion halo bursting radially all over the dark host cap!
    const total = ctx.count(nPins)
    spiral(total, (i, q, a) => {
      const elev = mix(Math.PI * 0.47, 0.14, q), w = 1 + 0.06 * Math.sin(a * 5 + seed)
      const loc = [Math.cos(a) * capR * Math.cos(elev) * w, capH * (0.08 + 0.92 * Math.sin(elev) ** 0.78), Math.sin(a) * capR * Math.cos(elev) * w]
      const wp = add(capF.o, add(mul(capF.x, loc[0]), add(mul(capF.y, loc[1]), mul(capF.z, loc[2]))))
      const outD = safeDir(add(mul(capF.x, Math.cos(a) * Math.cos(elev)), add(mul(capF.y, Math.sin(elev) * 1.15), mul(capF.z, Math.sin(a) * Math.cos(elev)))))
      const L = H * mix(0.36, 0.2, q) * rng.range(0.78, 1.24)
      pinUnit(ctx, m, wp, outD, safeDir(add(outD, mul(sunDir, 0.45))), L, H * mix(0.0052, 0.0032, q), {
        cannon: isCannon(i), headScale: headScale * mix(1.05, 0.72, q), dew: i % 4 === 0 ? 1 : 0,
        hostFlex: 0.14, hostPhase: 0.1, phase: (i * 0.13) % 1, seed: seed + i * 1.9, hero: i < total * 0.45,
      })
    }, a0)
    return
  }

  if (plan === 'cluster') {
    // Three mossy humus clods bridged by arched glowing Rhizopus stolon runners, each firing a sheaf of cannons!
    const clods = []
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.1 + rng.range(-0.25, 0.25), d = i === 0 ? 0 : H * rng.range(0.24, 0.36) * (0.65 + spread * 0.45)
      const r = H * (i === 0 ? 0.185 : rng.range(0.115, 0.15)), p = [Math.cos(a) * d, 0, Math.sin(a) * d]
      clods.push({ p, r, s: mouldClod(ctx, m, p, r, rng.range(0.62, 0.85), { seed: seed + i * 13 }) })
    }
    // Arched glowing stolons bridging clod to clod above the soil (part = 0 grounded stems).
    for (let i = 1; i < clods.length; i++) {
      const A = clods[0].p, B = clods[i].p, archH = H * rng.range(0.12, 0.22)
      const pts = curve([[A[0], clods[0].r * 0.42, A[2]], [mix(A[0], B[0], 0.5), archH, mix(A[2], B[2], 0.5)], [B[0], clods[i].r * 0.4, B[2]]], ctx.k(12, 6))
      m.at()
      tube(m, pts, {
        keepRoot: true, sides: 5, cap: 'none', radius: t => H * 0.0065 * (1.15 - 0.3 * Math.sin(Math.PI * t)),
        paint: (t, ang, p) => m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.65, 0.8).ink(pal.threadAt(0.3 + t * 0.6), 0.85).glow(pal.glow, 0.42 * ctx.lit),
      })
    }
    clods.forEach((c, ci) => {
      const k = Math.max(8, ctx.count(Math.round(nPins * (ci === 0 ? 0.48 : 0.26))))
      spiral(k, (i, q, a) => {
        const elev = mix(Math.PI * 0.46, 0.22, q), on = c.s.on(a, elev)
        const L = H * mix(0.76, 0.34, q) * (ci === 0 ? 1 : 0.78) * rng.range(0.8, 1.18)
        pinUnit(ctx, m, on.p, on.n, sunDir, L, H * mix(0.0062, 0.0036, q), {
          cannon: isCannon(i + ci), headScale: headScale * mix(1.12, 0.72, q), dew: i % 3 === 0 ? 1 : 0,
          phase: (i * 0.17 + ci * 0.31) % 1, seed: seed + ci * 31 + i * 2.3, hero: i < k * 0.5,
        })
      }, a0 + ci)
    })
    return
  }

  if (plan === 'canopy') {
    // Tall sweeping Phycomyces glass-hair fountain rising from a low dark velvety mycelium pad!
    const padR = H * 0.22
    myceliumPad(ctx, m, [0, 0, 0], padR, { cords: 7, reach: 1.9, glow: 0.32, dark: 0.45, seed })
    const clod = mouldClod(ctx, m, [0, 0, 0], padR * 0.78, 0.45, { seed })
    const total = ctx.count(Math.round(nPins * 0.92))
    spiral(total, (i, q, a) => {
      const elev = mix(Math.PI * 0.48, 0.25, q), on = clod.on(a, elev)
      const splay = safeDir([Math.cos(a) * q * mix(0.35, 0.95, spread), 1, Math.sin(a) * q * mix(0.35, 0.95, spread)])
      const L = H * mix(0.92, 0.34, q ** 0.9) * rng.range(0.82, 1.14)
      pinUnit(ctx, m, on.p, splay, safeDir(add(UP, mul(splay, 0.32))), L, H * mix(0.0056, 0.003, q), {
        cannon: style === 'cannon' ? i % 2 === 0 : false, headScale: headScale * mix(1.18, 0.72, q),
        dew: i < total * 0.45 ? 2 : 1, phase: (i * 0.11) % 1, seed: seed + i * 2.7, hero: i < total * 0.5,
      })
    }, a0)
    return
  }

  // Default plan 'cushion': dark mossy humus mound erupting in a dramatic radiating starburst forest of spore cannons!
  const clodR = H * 0.23
  myceliumPad(ctx, m, [0, 0, 0], clodR * 1.28, { cords: 6, reach: 1.65, glow: 0.28, dark: 0.5, seed })
  const clod = mouldClod(ctx, m, [0, 0, 0], clodR, rng.range(0.68, 0.9), { seed })
  const total = ctx.count(nPins)
  spiral(total, (i, q, a) => {
    const elev = mix(Math.PI * 0.48, 0.18, q), on = clod.on(a, elev)
    const hero = i < total * 0.46
    const L = H * (hero ? mix(0.74, 0.46, q) : mix(0.42, 0.22, q)) * rng.range(0.82, 1.18)
    const rSt = H * (hero ? mix(0.0068, 0.0044, q) : mix(0.0042, 0.0028, q))
    pinUnit(ctx, m, on.p, on.n, sunDir, L, rSt, {
      cannon: hero ? isCannon(i) : style === 'cannon' && i % 2 === 0,
      headScale: headScale * (hero ? mix(1.18, 0.85, q) : 0.74),
      dew: hero && i % 3 === 0 ? 1 : 0, phase: (i * 0.13) % 1, seed: seed + i * 2.1, hero,
    })
  }, a0)
}

// ============================================================================
// 5. BLEEDGILLS — Milkcaps and bleeding gills (milkcaps)
//    Stout concentrically zoned funnel caps on pitted scrobiculate stems,
//    weeping bright glowing latex milk in plump beads and stretched teardrops.
// ============================================================================

const milkColours = ctx => ctx.once('gf-milk-col', r => {
  const p = ctx.pal, mode = r.int(0, 2)
  const cap = mode === 0
    ? ramp([tune(p.stem, -0.06, 1.25), tune(p.disc, -0.1, 1.3), p.disc, p.rim])
    : mode === 1
      ? ramp([tune(p.base, 0.08, 1.15), tune(p.top, 0.02, 1.2), p.disc, tune(p.rim, 0.02, 1.1)])
      : ramp([tune(p.disc, -0.16, 1.2), p.disc, p.rim, p.thread])
  const gill = ramp([tune(p.disc, -0.18, 1.05), tune(p.rim, -0.06, 1.05), p.thread])
  const stem = ramp([tune(p.base, 0.06, 0.9), tune(p.top, 0.02, 0.95), tune(p.rim, -0.08, 0.9)])
  const milk = tune(r.chance(0.55) ? p.glow2 : p.glow, 0.04, 1.35)
  return { cap, gill, stem, milk }
})

/** One stout milkcap: pitted scrobiculate stem + zoned depressed funnel cap + decurrent gills + weeping luminous latex drops. */
function milkMushroom(ctx, m, base, leanDir, stemH, stemR, capR, capH, {
  zones = 6, gills = 38, wool = false, tilt = 0.25, flexMax = 0.24, phase = 0, seed = 1, hero = true,
  hasPool = false, puddle = true,
} = {}) {
  const { rng, pal, height: H } = ctx, C = milkColours(ctx), lit = ctx.lit
  const dStart = safeDir(add(UP, mul(leanDir, 0.38)))
  const sp = growCurve(rng, base, dStart, stemH, { goal: safeDir(add(UP, mul(leanDir, tilt))), pull: 1.6, wander: 0.14, steps: ctx.k(14, 7) })
  const fs = sp.fs, N = sp.pts.length - 1

  // 8-14 recessed glossy scrobicules (pothole dimples) characteristic of Lactarius stems.
  const nPit = hero ? 12 : 6
  const pits = Array.from({ length: nPit }, (_, i) => ({
    t: mix(0.16, 0.82, (i + 0.5) / nPit) + rng.range(-0.04, 0.04),
    a: i * GOLDEN + seed,
    rT: rng.range(0.065, 0.115),
    rA: rng.range(0.32, 0.55),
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

  // Stout scrobiculate stem (part = 0, swelling smoothly with breath, flaring at top to meet decurrent gills).
  const nuS = ctx.k(hero ? 28 : 18, 10), nvS = ctx.k(hero ? 18 : 12, 7)
  const atS = t => {
    const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, A = fs[i], B = fs[i + 1]
    return { o: lerp(A.o, B.o, k), x: safeDir(lerp(A.x, B.x, k), A.x), y: safeDir(lerp(A.y, B.y, k), A.y), z: safeDir(lerp(A.z, B.z, k), A.z) }
  }
  m.at()
  surface(m, nuS, nvS, (u, v) => {
    const f = atS(v), a = u * TAU, pit = pitAt(v, a)
    const prof = 1.15 - 0.14 * v + 0.35 * Math.exp(-v * 14) + 0.38 * smooth(0.76, 1, v) ** 1.7
    const r = stemR * prof * (1 - 0.22 * pit + 0.03 * Math.sin(a * 9 + v * 6))
    const p = add(f.o, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)))
    return [p[0], Math.max(0, p[1]), p[2]]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const f = atS(v), a = u * TAU, pit = pitAt(v, a)
      const c = mixc(C.stem(clamp(0.14 + v * 0.78)), tint(C.cap(0.25), 0.72), pit * 0.82)
      m.root(f.o, f.y, false).bind(v * flexMax, phase).flex(0)
      m.skin(0.32 + pit * 0.22, 0.25 + pit * 0.6)
      m.ink(ctx.mark(c, p, v), ctx.ground(p) * (0.72 + 0.28 * v) * (1 - pit * 0.26))
      m.glow(pal.glow2, pit * 0.22 * lit)
    },
  })

  // Depressed funnel cap with bold rolled-in margin and concentric colour zones.
  const capTop = sp.top
  const capAxis = safeDir(add(sp.dir, mul(leanDir, tilt * 0.45)))
  const capF = safeFrame(capTop, capAxis)
  const rs = clamp(stemR * 1.12 / capR, 0.12, 0.42)
  // Bruised gill arcs where bright glowing latex wells out!
  const bruises = Array.from({ length: hero ? 3 : 2 }, (_, i) => ({ a: i * 2.15 + seed, w: rng.range(0.45, 0.85) }))
  const bruiseAt = a => {
    let b = 0
    for (const q of bruises) {
      let da = (a - q.a + Math.PI) % TAU; if (da < 0) da += TAU; da -= Math.PI
      b = Math.max(b, Math.exp(-((da / q.w) ** 2)))
    }
    return b
  }

  const undPt = s => ({
    r: mix(rs * 0.92, 0.93, s ** 0.92),
    y: mix(-capH * 0.36, capH * 0.34, s ** 0.72) / capR,
  })
  const topPt = s => ({
    r: mix(0, 0.94, s),
    y: (mix(capH * 0.12, capH * 0.56, Math.sin(s * Math.PI * 0.64) ** 1.3) + capH * 0.1 * Math.sin(s * Math.PI)) / capR,
  })
  const nU = ctx.k(hero ? 8 : 5, 4), nL = 5, nT = ctx.k(hero ? 11 : 7, 5), rows = []
  rows.push({ r: rs * 0.65, y: -capH * 0.44 / capR, z: 0, s: 0 })
  for (let i = 0; i <= nU; i++) { const s = i / nU, q = undPt(s); rows.push({ r: q.r, y: q.y, z: 0, s }) }
  const loLip = undPt(1), hiLip = topPt(1), midLipY = (loLip.y + hiLip.y) * 0.5, lipH = (hiLip.y - loLip.y) * 0.5
  for (let i = 1; i < nL; i++) {
    const k = i / nL, ang = -Math.PI * 0.5 + k * Math.PI
    // Characteristic rolled-in plump Lactarius rim.
    rows.push({ r: 0.94 + Math.cos(ang) * 0.085, y: midLipY + Math.sin(ang) * lipH - Math.sin(k * Math.PI) * 0.026, z: 1, s: 1, k })
  }
  for (let i = nT; i >= 0; i--) { const s = i / nT, q = topPt(s); rows.push({ r: q.r, y: q.y, z: 2, s }) }
  const nvC = rows.length - 1, nuC = ctx.k(hero ? 48 : 28, 16)

  const capWarp = (a, s, r, y) => {
    const lobe = 1 + 0.055 * Math.sin(a * 4 + seed) * (s ** 1.8) + 0.025 * Math.cos(a * 7 - seed) * (s ** 2.2)
    const wav = 0.028 * Math.sin(a * 5 + seed * 1.4) * (s ** 2.2)
    return [r * lobe, y + wav]
  }

  m.at(capF, capR)
  surface(m, nuC, nvC, (u, v) => {
    const q = rows[Math.round(v * nvC)], a = u * TAU
    const [r, y] = capWarp(a, q.s, q.r, q.y)
    const zRidge = q.z === 2 ? 0.008 * Math.sin(q.s * zones * TAU + seed) * smooth(0.1, 0.9, q.s) : 0
    return [Math.cos(a) * r, y + zRidge, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = rows[Math.round(v * nvC)], a = u * TAU, wp = m.world(p), br = bruiseAt(a)
      m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
      if (q.z === 2 || q.z === 1) {
        // Bold concentric Lactarius target zones!
        const n = fbm(Math.cos(a) * 2.2 + seed, q.s * 3.5, Math.sin(a) * 2.2, 2)
        const band = 0.5 + 0.5 * Math.sin(q.s * zones * TAU + n * 1.4 + seed)
        const ringMix = smooth(0.28, 0.72, band)
        const c0 = mixc(C.cap(clamp(0.12 + q.s * 0.55)), C.cap(clamp(0.45 + q.s * 0.52)), ringMix)
        const bruiseEdge = q.z === 1 ? br * 0.52 : br * smooth(0.76, 1, q.s) * 0.35
        const col = mixc(c0, C.milk, bruiseEdge)
        m.skin(0.45 + bruiseEdge * 0.3, 0.38 + ringMix * 0.2 + bruiseEdge * 0.45, 0.08)
        m.ink(ctx.mark(col, wp, q.s), (0.68 + 0.32 * q.s) * (0.85 + 0.15 * ringMix))
        m.glow(pal.glow2, bruiseEdge * 0.65 * lit)
      } else {
        const c = mixc(C.gill(0.2 + q.s * 0.55), C.milk, br * 0.45)
        m.skin(0.58, 0.42).ink(c, 0.45 + 0.35 * q.s).glow(pal.glow2, br * 0.35 * lit)
      }
    },
  })

  // Optional glowing pool of collected latex milk sitting cleanly inside the sunken central funnel bowl!
  if (hasPool) {
    const poolY = capH * 0.28 / capR, poolR = 0.29
    surface(m, ctx.k(20, 10), 4, (u, v) => {
      const a = u * TAU, r = poolR * v
      return [Math.cos(a) * r, poolY + 0.008 * Math.cos(v * Math.PI * 0.5), Math.sin(a) * r]
    }, {
      loop: true, flip: true,
      paint: (u, v) => {
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
        m.skin(0.82, 1, 0.28).ink(C.milk, 0.95).glow(pal.glow2, (0.65 + 0.35 * (1 - v)) * lit)
      },
    })
  }

  // True 3D decurrent gills sweeping down onto the upper stem, bleeding luminous latex along bruised arcs!
  const nGills = Math.max(14, ctx.count(hero ? gills : Math.round(gills * 0.52)))
  const gSteps = hero ? ctx.k(9, 5) : 5
  const dropSites = []
  for (let i = 0; i < nGills; i++) {
    const a = i / nGills * TAU + rng.range(-0.012, 0.012)
    const tier = i % 2 === 0 ? 0 : 1
    const s0 = tier === 0 ? 0.02 : 0.44
    const depth = (tier === 0 ? 0.145 : 0.088) * (capH / capR + 0.55)
    const br = bruiseAt(a)
    surface(m, gSteps, 2, (u, v) => {
      const s = mix(s0, 0.94, u), q = undPt(s), [r, y] = capWarp(a, s, q.r, q.y)
      const env = Math.sin(Math.PI * clamp(u * 0.94 + 0.04)) ** 0.55 * smooth(0, 0.12, 1 - u)
      return [Math.cos(a) * r, y + 0.018 - depth * env * v, Math.sin(a) * r]
    }, {
      thin: true,
      paint: (u, v) => {
        const s = mix(s0, 0.94, u), wet = br * smooth(0.35, 1, v)
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0)
        m.skin(0.66, 0.38 + wet * 0.58).ink(mixc(C.gill(0.16 + 0.76 * v), C.milk, wet * 0.88), 0.36 + 0.58 * v)
        m.glow(pal.glow2, (wet * 0.85 + smooth(0.75, 1, v) * 0.14) * lit)
      },
    })
    // Record bruised gill edge sites for plump weeping milk beads and stretched hanging teardrops!
    if (tier === 0 && br > 0.32) {
      const s = rng.range(0.35, 0.88), q = undPt(s), [r, y] = capWarp(a, s, q.r, q.y)
      const env = Math.sin(Math.PI * clamp((s - s0) / (0.94 - s0))) ** 0.55
      const pt = [Math.cos(a) * r, y - depth * env * 0.92, Math.sin(a) * r]
      dropSites.push({ pt, a, br, stretched: br > 0.65 && i % 4 === 0 })
    }
  }

  // Optional shaggy curled margin wool (Woolly milkcap style) seated directly into the rolled margin!
  if (wool) {
    const nW = ctx.count(hero ? 58 : 28)
    const hairProf = [[0, -0.25], [0.85, 0], [0.65, 1.5], [0.32, 3.2], [0, 4.4]]
    for (let i = 0; i < nW; i++) {
      const a = i / nW * TAU + rng.range(-0.04, 0.04), [r, y] = capWarp(a, 1, 0.97, midLipY - lipH * 0.25)
      const p = [Math.cos(a) * r, y, Math.sin(a) * r]
      const out = safeDir([Math.cos(a) * 0.55, -0.85, Math.sin(a) * 0.55])
      const sz = rng.range(0.036, 0.068)
      turned(m, p, out, sz, hairProf, {
        sides: 4, bend: v => [-Math.cos(a) * v * v * sz * 1.4, -v * sz * 0.6, -Math.sin(a) * v * v * sz * 1.4],
        paint: v => {
          m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(0.08, v, a / TAU)
          m.skin(0.62, 0.25).ink(C.gill(0.45 + v * 0.52), 0.65 + 0.35 * v).glow(pal.glow, v * v * 0.22 * lit)
        },
      })
    }
  }

  // THE SIGNATURE: Plump bleeding milk beads and long viscous stretched hanging teardrops weeping off the gills!
  const dropProf = [[0, -0.18], [0.24, 0], [0.16, 1.35], [0.58, 2.35], [0.88, 3.1], [0.72, 3.72], [0, 4.05]]
  const downLoc = safeDir([dot([0, -1, 0], capF.x), dot([0, -1, 0], capF.y), dot([0, -1, 0], capF.z)])
  const puddles = []
  for (let i = 0; i < dropSites.length; i++) {
    const d = dropSites[i], wp = m.world(d.pt)
    if (wp[1] < H * 0.05) continue
    const stretch = d.stretched && wp[1] > capR * 0.42
    const sz = stretch ? Math.min(rng.range(0.065, 0.115), (wp[1] - H * 0.025) / (capR * 4.2)) : rng.range(0.042, 0.072)
    if (sz < 0.025) continue
    turned(m, [d.pt[0], d.pt[1] + 0.018, d.pt[2]], downLoc, sz, stretch ? dropProf : PROFILES.bead, {
      sides: ctx.sides(7),
      paint: v => {
        m.anchor(capTop, UP); m.part = 0; m.bind(flexMax, phase).flex(stretch ? sz * 0.9 : sz * 0.35, v, (d.a / TAU + i * 0.17) % 1)
        m.skin(0.84, 1, 0.28).ink(C.milk, 0.9 + 0.1 * v).glow(pal.glow2, (0.58 + 0.42 * v) * lit)
      },
    })
    if (stretch && puddle && puddles.length < 3) puddles.push({ x: wp[0], z: wp[2], r: capR * rng.range(0.11, 0.18) })
  }
  m.at()

  // Glossy glowing puddles of dripped milk resting firmly on y = 0 directly below the heaviest weeping gills!
  for (const pd of puddles) {
    surface(m, ctx.k(16, 8), 4, (u, v) => {
      const a = u * TAU, r = pd.r * v * (1 + 0.16 * Math.sin(a * 4 + seed))
      return [pd.x + Math.cos(a) * r, 0.002 * H + pd.r * 0.09 * Math.cos(v * Math.PI * 0.5) ** 1.4, pd.z + Math.sin(a) * r]
    }, {
      loop: true, flip: true,
      paint: (u, v, p) => m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.82, 1, 0.28).ink(C.milk, 0.92).glow(pal.glow2, (0.72 * (1 - v * 0.45)) * lit),
    })
  }
  return { capTop, capR, capH }
}

export function buildBleedgill(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ troop: 3, tilted: 2.8, shelfcluster: 2.5, woolly: 2.4 }))
  const a0 = rng.range(0, TAU), zones = Math.round(clamp(g.zones ?? 6, 3, 10))
  const gills = Math.round(clamp(g.gills ?? 38, 22, 54)), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  groundRoots(ctx, m, foot(H * 0.14))
  myceliumPad(ctx, m, [0, 0, 0], H * 0.18, { cords: 5, reach: 1.6, glow: 0.25, seed })

  if (plan === 'tilted') {
    // Dramatic leaning giant displaying full bleeding gills & dripping straight into a smaller junior's glowing funnel pool!
    const d = [Math.cos(a0), 0, Math.sin(a0)]
    milkMushroom(ctx, m, [-d[0] * H * 0.14, 0, -d[2] * H * 0.14], d, H * 0.72, H * 0.092, H * 0.39, H * 0.22, {
      zones, gills, wool: rng.chance(0.35), tilt: 0.62, flexMax: 0.24, phase: 0.1, seed, hero: true, hasPool: false, puddle: true,
    })
    milkMushroom(ctx, m, [d[0] * H * 0.24, 0, d[2] * H * 0.24], [-d[0] * 0.2, 0, -d[2] * 0.2], H * 0.34, H * 0.068, H * 0.25, H * 0.16, {
      zones, gills: Math.round(gills * 0.78), wool: rng.chance(0.35), tilt: 0.14, flexMax: 0.14, phase: 0.55, seed: seed + 11, hero: true, hasPool: true, puddle: false,
    })
    return
  }

  if (plan === 'shelfcluster') {
    const n = rng.int(4, 6)
    for (let i = 0; i < n; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / n), a = a0 + i * GOLDEN + rng.range(-0.18, 0.18)
      const sc = mix(1, 0.44, q ** 0.85) * rng.range(0.88, 1.08), off = H * q * (0.14 + spread * 0.14)
      milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.25 + q * 0.65), 0, Math.sin(a) * (0.25 + q * 0.65)], H * 0.7 * sc, H * 0.088 * sc, H * 0.34 * sc, H * 0.2 * sc, {
        zones, gills, wool: false, tilt: 0.22 + q * 0.28, flexMax: 0.24 * sc, phase: i / n, seed: seed + i * 7.3, hero: i < 2, hasPool: i > 0, puddle: i === 0,
      })
    }
    return
  }

  if (plan === 'woolly') {
    const n = rng.int(2, 3)
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.3 + rng.range(-0.25, 0.25), sc = i === 0 ? 1 : mix(0.68, 0.48, i / n)
      const off = i === 0 ? 0 : H * rng.range(0.24, 0.36) * (0.7 + spread * 0.4)
      milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.18 + i * 0.22), 0, Math.sin(a) * (0.18 + i * 0.22)], H * 0.56 * sc, H * 0.098 * sc, H * 0.38 * sc, H * 0.23 * sc, {
        zones: zones + 1, gills, wool: true, tilt: 0.28, flexMax: 0.2 * sc, phase: i / n, seed: seed + i * 9.1, hero: i < 2, hasPool: i === 0, puddle: i === 0,
      })
    }
    return
  }

  // Default plan 'troop': one grand mature zoned funnel elder + 2-3 staggered younger cupped milkcaps.
  const n = rng.int(3, 4)
  for (let i = 0; i < n; i++) {
    const q = i === 0 ? 0 : Math.sqrt(i / n), a = a0 + i * GOLDEN
    const sc = i === 0 ? 1 : mix(0.68, 0.36, q), off = i === 0 ? 0 : H * mix(0.22, 0.36, q) * (0.65 + spread * 0.45)
    milkMushroom(ctx, m, [Math.cos(a) * off, 0, Math.sin(a) * off], [Math.cos(a) * (0.2 + q * 0.38), 0, Math.sin(a) * (0.2 + q * 0.38)], H * 0.68 * sc, H * 0.092 * sc, H * 0.38 * sc, H * 0.22 * sc, {
      zones, gills, wool: rng.chance(0.25), tilt: i === 0 ? 0.34 : 0.22, flexMax: 0.24 * sc, phase: i / n, seed: seed + i * 8.3, hero: i < 2, hasPool: i === 0, puddle: i === 0,
    })
  }
}

// ============================================================================
// 6. FLUTESADDLES — Elfin saddles and false morels (elfin-saddles)
//    Deeply fluted, chambered lacunose stalks with glowing hollow slots,
//    hoisting origami-folded saddle wing-caps or billowing Gyromitra brain-lobes.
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
 * Architectural chambered/lacunose Helvella stalk: glowing central spore-nerve core wrapped in
 * 5-8 sharp weaving vertical rib-flanges and anastomosing cross-bridges creating REAL vertical gothic cavities!
 */
function lacunoseStalk(ctx, m, pts, r0, r1, {
  ribs = 6, flexMax = 0.26, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const P = evenPath(pts, ctx.k(hero ? 18 : 11, 8)), fs = frames(P), N = fs.length - 1
  const atF = t => {
    const u = clamp(t) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, A = fs[i], B = fs[i + 1]
    return { o: lerp(A.o, B.o, k), x: safeDir(lerp(A.x, B.x, k), A.x), y: safeDir(lerp(A.y, B.y, k), A.y), z: safeDir(lerp(A.z, B.z, k), A.z) }
  }
  const radEnv = t => mix(r0, r1, t ** 0.72) * (1 + 0.52 * Math.exp(-t * 11) + 0.14 * Math.sin(t * Math.PI) + 0.18 * smooth(0.82, 1, t))

  // 1. Glowing inner spore-nerve core running up the hollow center so light pours out between the outer ribs!
  m.at()
  tube(m, P, {
    keepRoot: true, sides: ctx.sides(8), cap: 'round',
    radius: t => radEnv(t) * (0.42 + 0.08 * Math.sin(t * 22 + seed)),
    paint: (t, a, p) => {
      const f = atF(t)
      m.root(f.o, f.y, false).bind(t * flexMax, phase).flex(0).skin(0.62, 0.55)
      m.ink(mixc(C.rib(0.15 + t * 0.5), pal.throat, 0.45), 0.52 + 0.45 * t)
      m.glow(pal.glow, (0.32 + 0.56 * Math.sin(t * Math.PI) ** 0.7) * lit)
    },
  })

  // 2. 5-8 sharp weaving vertical outer rib-flanges creating real open vertical lacunae!
  const nRibs = clamp(Math.round(ribs), 5, 9), ribPaths = []
  for (let i = 0; i < nRibs; i++) {
    const aBase = i / nRibs * TAU + seed * 0.7
    const weaveFreq = rng.range(1.6, 2.8) * Math.PI, phR = rng.range(0, TAU)
    const rPts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N, f = fs[j], R = radEnv(t)
      const a = aBase + 0.24 * Math.sin(t * weaveFreq + phR) * Math.sin(t * Math.PI)
      // Pull ribs inward at foot and cap join, arch outward in middle to open tall gothic slots.
      const outR = R * (0.76 + 0.34 * Math.sin(t * Math.PI * 0.92 + 0.12) + 0.14 * Math.cos(t * weaveFreq * 1.4 + i))
      const p = add(f.o, add(mul(f.x, Math.cos(a) * outR), mul(f.z, Math.sin(a) * outR)))
      rPts.push([p[0], Math.max(0, p[1]), p[2]])
    }
    ribPaths.push(rPts)
    const rFs = frames(cleanPath(rPts))
    tube(m, rFs, {
      keepRoot: true, sides: hero ? ctx.sides(7) : 5, flat: 0.42, cap: 'round',
      radius: t => radEnv(t) * (0.28 + 0.08 * Math.sin(t * 14 + i)),
      paint: (t, a, p) => {
        const f = atF(t), edge = 0.5 + 0.5 * Math.cos(a)
        m.root(f.o, f.y, false).bind(t * flexMax, phase).flex(0).skin(0.38, 0.28)
        m.ink(ctx.mark(C.rib(clamp(0.18 + t * 0.52 + edge * 0.28)), p, t), ctx.ground(p) * (0.58 + 0.42 * edge))
        m.glow(pal.glow, (1 - edge) * smooth(0.12, 0.85, t) * 0.25 * lit)
      },
    })
  }

  // 3. Anastomosing cross-bridges fusing adjacent ribs to enclose cathedral-like vertical pockets (lacunae)!
  const nBr = hero ? Math.min(nRibs + 2, 8) : Math.min(nRibs, 4)
  for (let i = 0; i < nBr; i++) {
    const rA = ribPaths[i % nRibs], rB = ribPaths[(i + 1) % nRibs]
    const tA = rng.range(0.18, 0.78), tB = clamp(tA + rng.range(-0.14, 0.14), 0.14, 0.86)
    const pA = atPath(rA, tA).p, pB = atPath(rB, tB).p, tMid = (tA + tB) * 0.5, fM = atF(tMid)
    const outMid = safeDir(sub(lerp(pA, pB, 0.5), fM.o))
    const pMid = mad(fM.o, outMid, radEnv(tMid) * 0.94)
    const bPts = curve([pA, pMid, pB], 6)
    tube(m, bPts, {
      keepRoot: true, sides: 5, flat: 0.45, cap: 'none',
      radius: t => radEnv(tMid) * 0.2 * (1 - 0.22 * Math.sin(Math.PI * t)),
      paint: (t, a, p) => {
        const tm = mix(tA, tB, t), fm = atF(tm)
        m.root(fm.o, fm.y, false).bind(tm * flexMax, phase).flex(0).skin(0.38, 0.28)
        m.ink(C.rib(0.35 + tm * 0.45), 0.72).glow()
      },
    })
  }
  m.at()
  return { top: P[N], dir: fs[N].y, fs }
}

/**
 * Closed, thick-walled origami-folded Helvella elfin saddle cap:
 * 2- or 3-lobed hyperbolic saddle wings soaring upward and drooping in curled flaps beside the fluted column.
 */
function saddleCap(ctx, m, top, axis, R, {
  lobes = 2, fold = 0.62, flexMax = 0.26, phase = 0, seed = 1, hero = true,
} = {}) {
  const { pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const f = safeFrame(top, axis), ph = seed * 2.31, k = clamp(Math.round(lobes), 2, 3)
  const nu = ctx.k(hero ? 52 : 30, 18), nS = ctx.k(hero ? 9 : 6, 4), nL = 4

  // Saddle mid-surface: dramatic soaring wing-peaks (cos(k*a) > 0) and curled drooping saddle-flaps (cos(k*a) < 0).
  const midPt = (a, s) => {
    const s2 = s * s, w1 = Math.cos(a * k + ph), w2 = Math.sin(a * k * 2 + ph * 1.4)
    const lobeR = 0.88 + 0.16 * w1 * (s ** 1.4) + 0.08 * Math.cos(a * (k * 2 + 1) - ph) * s2
    const r = s * lobeR * (1 - 0.14 * Math.max(0, w1) * (s ** 2.4))
    const arch = 0.1 * (1 - s * 0.35) + fold * (0.58 * w1 * s2 + 0.13 * w2 * (s ** 2.6))
    const curl = -0.14 * Math.max(0, -w1) * (s ** 3)
    return [Math.cos(a) * r, arch + curl, Math.sin(a) * r]
  }
  const thick = s => 0.11 * (1 - 0.58 * (s ** 0.85)) + 0.032

  // Counterclockwise closed profile: underside (s=0 -> 1) -> crisp rolled edge -> upper velvet saddle (s=1 -> 0).
  const rows = []
  for (let i = 0; i <= nS; i++) rows.push({ z: 0, s: i / nS })
  for (let i = 1; i < nL; i++) rows.push({ z: 1, s: 1, k: i / nL })
  for (let i = nS; i >= 0; i--) rows.push({ z: 2, s: i / nS })
  const nv = rows.length - 1

  const posOf = (a, q) => {
    const p = midPt(a, q.s), th = thick(q.s)
    const vein = q.z === 0 ? 0.018 * (Math.abs(Math.cos(a * 6 + ph)) ** 6) * Math.sin(Math.PI * q.s) : 0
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
      m.anchor(top, UP); m.part = 0; m.bind(flexMax, phase).flex(0.11, sway, phase + u * 0.25)
      if (q.z === 2) {
        const n = fbm(p[0] * 3.2 + seed, p[1] * 3.2, p[2] * 3.2, 2)
        const c = mixc(C.top(clamp(0.16 + q.s * 0.58 + n * 0.2)), pal.rim, peak * 0.45)
        m.skin(0.36, 0.24, 0.08).ink(ctx.mark(c, wp, q.s), 0.58 + 0.42 * q.s)
        m.glow(pal.glow, peak * 0.34 * lit)
      } else if (q.z === 1) {
        m.skin(0.55, 0.45).ink(pal.rim, 0.92).glow(pal.glow2, (0.32 + peak * 0.58) * lit)
      } else {
        const vein = Math.abs(Math.cos(a * 6 + ph)) ** 8 * smooth(0.08, 0.85, q.s)
        m.skin(0.58, 0.34).ink(mixc(C.under(0.2 + q.s * 0.65), pal.tip, vein * 0.5), 0.48 + 0.42 * q.s)
        m.glow(pal.glow, (vein * 0.52 + smooth(0.8, 1, q.s) * 0.25) * lit)
      }
    },
  })
  m.at()
}

/**
 * Overhanging Gyromitra false-morel brain-lobed cap:
 * central domed core layered with 7-10 billowing, deeply creased cerebral cushion-lobes (distinct from honeycomb morels!).
 */
function gyromitraCap(ctx, m, top, axis, R, {
  flexMax = 0.24, phase = 0, seed = 1, hero = true,
} = {}) {
  const { rng, pal } = ctx, C = saddleColours(ctx), lit = ctx.lit
  const f = safeFrame(top, axis)
  const nLobes = hero ? 9 : 6

  // Central sculpted anchor dome seating smoothly onto the fluted stalk top.
  const drawBrainLobe = (loc, lAxis, rX, rY, rZ, sSeed, nu, nv) => {
    const lf = safeFrame(loc, lAxis)
    const foldF = 5.2
    const crease = q => {
      const w = fbm(q[0] * 2.2 + sSeed, q[1] * 2.2, q[2] * 2.2, 2) * 1.4
      return Math.abs(Math.sin(q[0] * foldF + q[1] * 3.8 + w))
    }
    m.at(f, R)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const q = [Math.cos(a) * sb, -Math.cos(b), Math.sin(a) * sb]
      const g = crease(q), pinch = 0.84 + 0.22 * Math.sqrt(g + 0.05)
      const lp = [q[0] * rX * pinch, q[1] * rY * pinch, q[2] * rZ * pinch]
      return add(lf.o, add(mul(lf.x, lp[0]), add(mul(lf.y, lp[1]), mul(lf.z, lp[2]))))
    }, {
      loop: true,
      paint: (u, v, p) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
        const q = [Math.cos(a) * sb, -Math.cos(b), Math.sin(a) * sb]
        const g = crease(q), valley = 1 - smooth(0.05, 0.45, g), wp = m.world(p)
        const c = mixc(C.top(clamp(0.22 + v * 0.56)), tint(pal.throat, 0.85), valley * 0.65)
        m.anchor(top, UP); m.part = 0; m.bind(flexMax, phase).flex(0.035, smooth(0.2, 1, len(p)), phase)
        m.skin(0.32 + valley * 0.3, 0.36 + (1 - valley) * 0.22)
        m.ink(ctx.mark(c, wp, v), (0.45 + 0.55 * smooth(-0.7, 0.6, q[1])) * (1 - valley * 0.35))
        m.glow(pal.glow, valley * valley * 0.68 * lit)
      },
    })
    m.at()
  }

  // Core crown + overlapping billowing cerebral lobes overhanging the fluted column!
  drawBrainLobe([0, 0.24, 0], UP, 0.68, 0.54, 0.68, seed, ctx.k(hero ? 24 : 16, 10), ctx.k(hero ? 16 : 10, 7))
  for (let i = 0; i < nLobes; i++) {
    const tier = i < 4 ? 0 : 1, a = i * GOLDEN + seed
    const rad = tier === 0 ? rng.range(0.42, 0.58) : rng.range(0.16, 0.38)
    const y = tier === 0 ? rng.range(0.06, 0.26) : rng.range(0.44, 0.68)
    const loc = [Math.cos(a) * rad, y, Math.sin(a) * rad]
    const lAxis = safeDir([Math.cos(a + 0.9) * 0.7, tier === 0 ? 0.45 : 0.85, Math.sin(a + 0.9) * 0.7])
    const s = tier === 0 ? rng.range(0.42, 0.56) : rng.range(0.32, 0.46)
    drawBrainLobe(loc, lAxis, s * 1.12, s * 0.78, s * 0.86, seed + (i + 1) * 4.3, ctx.k(hero ? 18 : 12, 8), ctx.k(hero ? 12 : 8, 6))
  }
}

export function buildFlutesaddle(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ mitre: 3.2, brain: 2.6, choir: 2.5, double: 2.2 }))
  const a0 = rng.range(0, TAU), ribs = Math.round(clamp(g.ribs ?? 6, 5, 9))
  const fold = clamp(g.fold ?? 0.64, 0.35, 0.95), spread = clamp(g.spread ?? 0.6, 0.2, 1)
  const seed = rng.range(1, 80)

  groundRoots(ctx, m, foot(H * 0.13))
  myceliumPad(ctx, m, [0, 0, 0], H * 0.16, { cords: 5, reach: 1.6, glow: 0.3, seed })

  const growOne = ({ base, dir, h, rF, capF, isBrain, lobes, ph, s, hero }) => {
    if (dist(base, [0, 0, 0]) > H * 0.12) myceliumPad(ctx, m, base, h * rF * 2.1, { cords: 2, reach: 1.4, glow: 0.22, seed: s })
    const stemH = h * (isBrain ? 0.62 : 0.68)
    const sp = growCurve(rng, base, safeDir(dir), stemH, { goal: safeDir(add(UP, mul(dir, 0.22))), pull: 1.5, wander: 0.18, steps: ctx.k(14, 7) })
    const sr = h * rF, fl = clamp(h / H * 0.28, 0.1, 0.3)
    const st = lacunoseStalk(ctx, m, sp.pts, sr * 1.18, sr * 0.82, { ribs, flexMax: fl, phase: ph, seed: s, hero })
    const capR = h * capF, capTop = mad(st.top, st.dir, -capR * 0.12)
    if (isBrain) gyromitraCap(ctx, m, capTop, st.dir, capR, { flexMax: fl, phase: ph, seed: s, hero })
    else saddleCap(ctx, m, capTop, st.dir, capR, { lobes, fold, flexMax: fl, phase: ph, seed: s, hero })
  }

  if (plan === 'double') {
    // Braided twin cathedral lacunose columns fusing high up to hoist sweeping triple-lobed saddle wings!
    const sep = H * 0.12, joinY = H * 0.64, joinP = [Math.cos(a0) * H * 0.04, joinY, Math.sin(a0) * H * 0.04]
    const side = [Math.cos(a0 + 1.57), 0, Math.sin(a0 + 1.57)]
    for (const sgn of [-1, 1]) {
      const pts = curve([
        [side[0] * sgn * sep, 0, side[2] * sgn * sep],
        [side[0] * sgn * sep * 1.15, joinY * 0.38, side[2] * sgn * sep * 1.15],
        [side[0] * sgn * sep * 0.42 + joinP[0] * 0.6, joinY * 0.78, side[2] * sgn * sep * 0.42 + joinP[2] * 0.6],
        joinP,
      ], ctx.k(16, 8))
      lacunoseStalk(ctx, m, pts, H * 0.072, H * 0.056, { ribs: Math.max(5, ribs - 1), flexMax: 0.24, phase: 0.1, seed: seed + (sgn > 0 ? 7 : 0), hero: true })
    }
    const capR = H * 0.38
    saddleCap(ctx, m, mad(joinP, UP, -capR * 0.12), UP, capR, { lobes: 3, fold: fold * 1.08, flexMax: 0.24, phase: 0.1, seed, hero: true })
    saddleCap(ctx, m, mad(joinP, UP, capR * 0.02), UP, capR * 0.54, { lobes: 2, fold: fold * 0.95, flexMax: 0.24, phase: 0.1, seed: seed + 13, hero: false })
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
        h: H * sc, rF: 0.095, capF: 0.34, isBrain: true, lobes: 2, ph: i / n, s: seed + i * 9.7, hero: i === 0,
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
