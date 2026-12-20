// Impossible Physics & Optical Flora Engine for AstrobotanyJS.
// Five mathematical physics & optics procedural 3D flora generators:
//   1. Ferrofluid / Magnetic-Field Flora (`ferrofluid`) — dipole flux arcs r = R sin^2(theta) & liquid-chrome Rosensweig spikes
//   2. Minimal-Surface & Soap-Film Flora (`minimal`)   — Enneper surfaces, hyperbolic catenoids, Scherk/gyroid saddles & Plateau foam
//   3. Lichtenberg Lightning Flora (`lichtenberg`)     — fractal dielectric-breakdown bolts frozen in glowing glass + corona star tips
//   4. Fresnel / Crystal-Lens Altars (`lens`)          — biconvex crystal lenses, stepped Fresnel prism rings, crystal tripods & caustic beams
//   5. Cymatic Chladni-Plate Blooms (`chladni`)        — standing-wave cos(nx)cos(my)-cos(mx)cos(ny) nodal sand ridges & tuning-fork fronds
//
// Zero-tear & zero-floating invariants:
//   - Every load-bearing strut, arch, tripod, bolt, and surface uses a continuous height-based sway field
//     `bind(flexAt(y, H, sway), 0)` with skin `m.root(p, UP, false)` and `m.flex(0)`, locking every multi-point junction.
//   - Free cantilevered tips (ferrofluid spikes, corona rays, tuning-fork tines) start strictly at `along = 0` on their parent anchor.
//   - Every sub-part connects directly via shared anchor vertices down to grounded roots/plinths (`minY <= 0.01 * H`) with 0 floating islands.
import { add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { frames, outline, surface } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const flexAt = (y, H, maxFlex = 0.28) => clamp(y / Math.max(H, 1e-4), 0, 1) * maxFlex

/** Remove near-duplicate consecutive points so parallel-transport frames never see zero tangents. */
function cleanPath(pts, eps = 1e-4) {
  const out = []
  for (const p of pts) {
    if (!out.length || dist(out[out.length - 1], p) > eps) out.push(p)
  }
  if (out.length < 2) {
    const p0 = out[0] ?? [0, 0, 0]
    return [p0, [p0[0], p0[1] + Math.max(eps * 10, 1e-3), p0[2]]]
  }
  return out
}

/** Grounded root web anchored at one or more foot origins on y = 0. */
function physicsRoots(ctx, m, H, r = H * 0.1, origins = [[0, 0, 0]], kind = 'web') {
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.18, o[2]], r: r * 0.55, t: 0.2, flex: 0.08, phase: 0, len: H * 0.18, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  const sk = { limbs, tips: [], height: H, length: H }
  const fn = ROOTS[kind] ?? ROOTS.web
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

/** Spectral thin-film interference tint blended into the plant palette for soap films & crystal dispersion. */
function filmColor(pal, phase, sat = 0.55) {
  const r = 0.5 + 0.5 * Math.cos(phase * TAU)
  const g = 0.5 + 0.5 * Math.cos(phase * TAU + 2.094)
  const b = 0.5 + 0.5 * Math.cos(phase * TAU + 4.189)
  const base = mixc(pal.disc, pal.rim, 0.5 + 0.5 * Math.sin(phase * TAU * 0.5))
  const spec = [
    mix(pal.glow[0], pal.glow2[0], r) * 0.6 + r * 0.4,
    mix(pal.glow[1], pal.glow2[1], g) * 0.6 + g * 0.4,
    mix(pal.glow[2], pal.glow2[2], b) * 0.6 + b * 0.4,
  ]
  return mixc(base, spec, sat)
}

/**
 * Zero-tear world-space tube supporting solid, thin, and true translucent glass (`glass: true`),
 * optional polygonal facets (`facets`), and exact per-vertex skin rooting + height-based sway.
 */
function drawRod(m, rawPts, {
  radius, sides = 8, facets = 0, glass = false, thin = false, cap = 'round',
  H = 1, sway = 0.24, paint,
} = {}) {
  const pts = cleanPath(rawPts)
  const fs = frames(pts)
  const R = fs.map(f => Math.max(1e-5, typeof radius === 'function' ? radius(f.t) : radius))
  const rows = fs.map((f, i) => ({ f, r: R[i], t: f.t }))
  if (cap === 'round') {
    const e = fs[fs.length - 1], r = R[R.length - 1]
    if (r > 1e-5) {
      for (const [d, k] of [[0.55, 0.82], [0.9, 0.42], [1, 0]]) {
        rows.push({ f: { ...e, o: mad(e.o, e.y, r * d) }, r: r * k, t: 1 })
      }
    }
  } else if (cap === 'point') {
    const e = fs[fs.length - 1], r = R[R.length - 1]
    rows.push({ f: { ...e, o: mad(e.o, e.y, r * 1.8) }, r: 0, t: 1 })
  }
  const nv = rows.length - 1
  const ring = facets >= 3 ? outline(sides, 0, facets) : null
  const cols = ring ? ring.cols : sides

  m.at()
  surface(m, cols, nv, (u, v) => {
    const row = rows[Math.min(nv, Math.round(v * nv))]
    const { f, r } = row
    let cx, cz
    if (ring) {
      const [rx, rz] = ring.at(Math.round(u * cols), 0)
      cx = rx * r; cz = rz * r
    } else {
      const a = u * TAU
      cx = Math.cos(a) * r; cz = Math.sin(a) * r
    }
    return [
      f.o[0] + f.x[0] * cx + f.z[0] * cz,
      f.o[1] + f.x[1] * cx + f.z[1] * cz,
      f.o[2] + f.x[2] * cx + f.z[2] * cz,
    ]
  }, {
    loop: true, thin, glass,
    paint: (u, v, p, n) => {
      const row = rows[Math.min(nv, Math.round(v * nv))]
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
      paint?.(row.t, u * TAU, p, n, row.f.o)
    },
  })
}

/** Zero-tear world-space closed sphere/ellipsoid aligned with frame `f` (defaults to world UP). */
function drawSphere(m, center, rx, ry, rz, nu, nv, { H = 1, sway = 0.24, glass = false, thin = false, axis = UP, paint } = {}) {
  const f = axis === UP ? null : frame(center, axis)
  m.at()
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const lx = Math.cos(a) * cp * rx, ly = sp * ry, lz = Math.sin(a) * cp * rz
    if (!f) return [center[0] + lx, center[1] + ly, center[2] + lz]
    return [
      f.o[0] + f.x[0] * lx + f.y[0] * ly + f.z[0] * lz,
      f.o[1] + f.x[1] * lx + f.y[1] * ly + f.z[1] * lz,
      f.o[2] + f.x[2] * lx + f.y[2] * ly + f.z[2] * lz,
    ]
  }, {
    loop: true, glass, thin,
    paint: (u, v, p, n) => {
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
      paint?.(u, v, p, n)
    },
  })
}

/**
 * Cantilevered liquid-chrome Rosensweig spike or glowing plasma corona ray anchored at `base`
 * along unit direction `dir`. Ring 0 sits EXACTLY at `base` (0.000 vertex contact) and `flex` starts at `along = 0`.
 */
function drawSpike(m, base, dir, lenS, rBase, {
  sides = 6, segs = 4, power = 1.55, H = 1, sway = 0.24,
  flexAmp = 0, phase = 0, glass = false, paint,
} = {}) {
  const f = frame(base, dir)
  m.at()
  surface(m, sides, segs, (u, v) => {
    const a = u * TAU
    const r = v === 0 ? 0 : rBase * Math.pow(Math.max(0, 1 - v), power) * (v < 0.2 ? 1.08 : 1)
    const h = v === 0 ? 0 : lenS * v
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r
    return [
      f.o[0] + f.x[0] * cx + f.y[0] * h + f.z[0] * cz,
      f.o[1] + f.x[1] * cx + f.y[1] * h + f.z[1] * cz,
      f.o[2] + f.x[2] * cx + f.y[2] * h + f.z[2] * cz,
    ]
  }, {
    loop: true, glass,
    paint: (u, v, p, n) => {
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(flexAmp, v, phase)
      paint?.(u, v, p, n)
    },
  })
}

// ============================================================================
// 1. FERROFLUID / MAGNETIC-FIELD FLORA (`ferrofluid`)
// ============================================================================

/** Draw a gleaming liquid-chrome magnetic dipole field loop r = R * sin^2(theta) studded with Rosensweig spikes. */
function drawDipoleLoop(ctx, m, pS, pN, azDir, loopR, H, sway, opts = {}) {
  const { pal, lit, rng } = ctx
  const mid = lerp(pS, pN, 0.5)
  const axis = norm(sub(pN, pS))
  const halfL = dist(pS, pN) * 0.5
  const segs = ctx.k(20, 12)
  const pts = []
  const dirs = []
  for (let i = 0; i <= segs; i++) {
    const s = i / segs
    const th = s * Math.PI
    const st = Math.sin(th), ct = Math.cos(th)
    // Exact magnetic dipole flux law r = R * sin^2(theta): rho = r * sin(theta) = R * sin^3(theta)
    const rDip = loopR * st * st
    const rho = rDip * st
    const axial = halfL * ct + rDip * 0.24 * ct
    const pt = add(add(mid, mul(axis, axial)), mul(azDir, rho))
    pts.push(pt)
    const dTh = Math.max(0.02, Math.min(Math.PI - 0.02, th - 0.04))
    const tang = norm(sub(
      add(add(mid, mul(axis, halfL * Math.cos(dTh))), mul(azDir, loopR * Math.sin(dTh) ** 3)),
      pt,
    ))
    const outN = norm(add(mul(azDir, 0.88), mul(tang, 0.12 * (ct >= 0 ? 1 : -1))))
    dirs.push({ pt, outN, st, s })
  }

  const rArc = (opts.arcR ?? 0.015) * H
  const chromeDark = mixc(pal.base, [0.05, 0.06, 0.09], 0.55)
  const chromeSpec = mixc(pal.rim, [0.85, 0.9, 0.96], 0.45)
  const arcSides = ctx.sides(8)
  const cleanPts = cleanPath(pts)
  const arcFrames = frames(cleanPts)

  drawRod(m, cleanPts, {
    radius: t => rArc * (0.72 + 0.55 * Math.sin(t * Math.PI)),
    sides: arcSides, H, sway, cap: 'none',
    paint: (t, a, p, n) => {
      const sheen = clamp(0.5 + 0.5 * dot(n, norm([0.4, 0.85, 0.35])))
      const rim = Math.sin(t * Math.PI) ** 1.4
      const col = mixc(chromeDark, chromeSpec, 0.18 + 0.55 * sheen * sheen)
      m.skin(0.05, 0.99, 0.88).ink(col, 0.65 + 0.35 * rim)
        .glow(pal.glow, (0.08 + 0.28 * (1 - rim) + 0.18 * Math.pow(sheen, 4)) * lit)
    },
  })

  // Bristling liquid-chrome Rosensweig ferrofluid spikes snapped to exact ring vertices of the dipole arc!
  const spikeCount = Math.max(4, ctx.k(opts.spikes ?? 9, 5))
  const spikeLen = (opts.spikeLen ?? 0.085) * H
  const spSides = ctx.sides(6)
  for (let k = 0; k < spikeCount; k++) {
    const f = mix(0.16, 0.84, (k + 0.5) / spikeCount)
    const idx = Math.min(arcFrames.length - 2, Math.max(1, Math.round(f * (arcFrames.length - 1))))
    const rf = arcFrames[idx]
    const dirInfo = dirs[Math.min(dirs.length - 1, Math.round(rf.t * (dirs.length - 1)))]
    const { outN, st } = dirInfo
    const amp = Math.pow(st, 1.1) * rng.range(0.8, 1.18)
    const L = spikeLen * amp
    const rLocal = rArc * (0.72 + 0.55 * Math.sin(rf.t * Math.PI))
    // Pick the exact vertex on ring `rf` most aligned with `outN` (0.000 contact distance!)
    let bestDot = -2, base = rf.o
    for (let s = 0; s < arcSides; s++) {
      const a = (s / arcSides) * TAU
      const vDir = add(mul(rf.x, Math.cos(a)), mul(rf.z, Math.sin(a)))
      const d = dot(vDir, outN)
      if (d > bestDot) { bestDot = d; base = mad(rf.o, vDir, rLocal) }
    }
    drawSpike(m, base, outN, L, rLocal * 1.15, {
      sides: spSides, segs: 4, power: 1.6, H, sway,
      flexAmp: L * 0.08, phase: (k * 0.19) % 1,
      paint: (u, v, p, n) => {
        const sh = clamp(0.5 + 0.5 * dot(n, UP))
        const col = mixc(chromeDark, chromeSpec, 0.14 + 0.72 * Math.pow(v, 1.2) + 0.14 * sh)
        m.skin(0.04, 0.99, 0.92).ink(col, 0.55 + 0.45 * v)
          .glow(v > 0.65 ? pal.glow2 : pal.glow, smooth(0.55, 1, v) * 0.78 * lit)
      },
    })
  }
}

/** Sculpted grounded ferrofluid pool dome at origin (y = 0) with exact grid-snapped Rosensweig spikes. */
function drawFerroPool(ctx, m, center, R, poolH, H, sway, spikeRings = 1) {
  const { pal, lit, rng } = ctx
  const chromeDark = mixc(pal.base, [0.04, 0.05, 0.08], 0.6)
  const chromeSpec = mixc(pal.rim, [0.85, 0.92, 0.98], 0.45)
  const nu = ctx.k(24, 12), nv = ctx.k(10, 6)
  const freq = Math.round(rng.range(6, 10))

  const evalPool = (u, v) => {
    const a = u * TAU
    const rad = R * v
    const dome = Math.cos(v * Math.PI * 0.5) ** 1.15
    const ripple = (1 - smooth(0.85, 1, v)) * (0.16 * Math.sin(v * 14) + 0.14 * Math.cos(a * freq) * smooth(0.15, 0.75, v))
    const y = Math.max(0, center[1] + poolH * (dome + ripple * 0.45) * (1 - smooth(0.92, 1, v)))
    return [center[0] + Math.cos(a) * rad, y, center[2] + Math.sin(a) * rad]
  }

  m.at()
  surface(m, nu, nv, evalPool, {
    loop: true,
    paint: (u, v, p, n) => {
      const sh = clamp(0.5 + 0.5 * dot(n, UP))
      const col = mixc(chromeDark, chromeSpec, 0.12 + 0.6 * sh * sh)
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.05, 0.99, 0.9).ink(col, 0.5 + 0.5 * sh)
        .glow(pal.glow, (smooth(0.35, 0, v) * 0.5 + smooth(0.8, 1, v) * 0.25) * lit)
    },
  })

  // Snap every Rosensweig spike base EXACTLY onto a real grid vertex (i/nu, j/nv) of the pool surface (distance 0.000!)
  const spSides = ctx.sides(6)
  for (let ring = 0; ring < spikeRings; ring++) {
    const j = Math.max(1, Math.min(nv - 1, Math.round(mix(0.28, 0.78, spikeRings === 1 ? 0.5 : ring / (spikeRings - 1)) * nv)))
    const v = j / nv
    const stride = Math.max(1, Math.round(nu / Math.max(6, Math.round((6 + ring * 4) * ctx.fine))))
    for (let i = 0; i < nu; i += stride) {
      const u = i / nu
      const a = u * TAU
      const base = evalPool(u, v)
      const tilt = v * 0.92
      const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
      const L = poolH * mix(1.42, 0.78, v) * rng.range(0.85, 1.18)
      const rb = R * mix(0.105, 0.062, v)
      drawSpike(m, base, dir, L, rb, {
        sides: spSides, segs: 4, power: 1.65, H, sway,
        flexAmp: L * 0.08, phase: (u + ring * 0.27) % 1,
        paint: (su, sv) => {
          const col = mixc(chromeDark, chromeSpec, 0.15 + 0.75 * sv)
          m.skin(0.04, 0.99, 0.92).ink(col, 0.55 + 0.45 * sv)
            .glow(pal.glow2, smooth(0.55, 1, sv) * 0.85 * lit)
        },
      })
    }
  }
  return evalPool
}

/** Glowing magnetic pole core orb oriented along `axis` so its bottom/top poles sit directly on the spine vertices. */
function drawPoleCore(ctx, m, center, R, H, sway, isNorth = true, axis = UP) {
  const { pal, lit } = ctx
  const gCol = isNorth ? pal.glow2 : pal.glow
  drawSphere(m, center, R, R, R, ctx.k(16, 8), ctx.k(10, 6), {
    H, sway, axis,
    paint: (u, v) => {
      const band = Math.abs(Math.sin(v * Math.PI * 3))
      m.skin(0.45, 0.95, 0.65).ink(mixc(pal.tip, gCol, 0.45 + 0.4 * band), 1)
        .glow(gCol, (0.72 + 0.28 * band) * lit)
    },
  })
}

export function makeFerrofluidBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H, g } = ctx
    const variant = spec.variant ?? 'spire'
    const sway = spec.sway ?? 0.22
    const chromeDark = mixc(pal.base, [0.05, 0.06, 0.09], 0.58)
    const chromeSpec = mixc(pal.rim, [0.86, 0.91, 0.97], 0.45)

    if (variant === 'spire') {
      const poolR = H * 0.24 * (g.spread ? mix(0.82, 1.22, g.spread) : 1)
      drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.11, H, sway, 1)
      physicsRoots(ctx, m, H, poolR * 0.5)

      const rS = H * 0.072, rN = H * 0.082
      const pS = [0, H * 0.16, 0]
      const pN = [0, H * 0.88, 0]
      // Spine explicitly includes exact pole contact points (center ± rPole) for 0.000 vertex contact!
      drawRod(m, [
        [0, 0, 0], [0, H * 0.11, 0], [0, pS[1] - rS, 0], pS, [0, pS[1] + rS, 0],
        [0, H * 0.52, 0], [0, pN[1] - rN, 0], pN, [0, pN[1] + rN, 0],
      ], {
        radius: t => H * (0.04 - 0.016 * Math.sin(t * Math.PI) + 0.008 * smooth(0.85, 1, t)),
        sides: ctx.sides(10), H, sway, cap: 'none',
        paint: (t, a, p, n) => {
          const sh = clamp(0.5 + 0.5 * dot(n, UP))
          m.skin(0.05, 0.99, 0.9).ink(mixc(chromeDark, chromeSpec, 0.16 + 0.5 * sh))
            .glow(pal.glow, (0.25 * Math.exp(-((t - 0.16) ** 2) * 40) + 0.45 * smooth(0.82, 1, t)) * lit)
        },
      })
      drawPoleCore(ctx, m, pS, rS, H, sway, false, UP)
      drawPoleCore(ctx, m, pN, rN, H, sway, true, UP)

      const loops = Math.max(5, Math.round((spec.loops ?? 8) * ctx.fine))
      const a0 = rng.range(0, TAU)
      for (let i = 0; i < loops; i++) {
        const a = a0 + (i / loops) * TAU
        const az = [Math.cos(a), 0, Math.sin(a)]
        const reach = H * (0.28 + (i % 2) * 0.1) * rng.range(0.9, 1.12)
        // Loop starts on South pole top & ends on North pole bottom (exact spine-ring contact!)
        drawDipoleLoop(ctx, m, [0, pS[1] + rS * 0.95, 0], [0, pN[1] - rN * 0.95, 0], az, reach, H, sway, {
          arcR: 0.014, spikes: spec.spikes ?? 9, spikeLen: 0.085,
        })
      }
      // Crown apex ferrofluid spike finial sitting on exact North pole apex
      drawSpike(m, [0, pN[1] + rN, 0], UP, H * 0.14, H * 0.03, {
        sides: ctx.sides(8), segs: 5, power: 1.7, H, sway, flexAmp: H * 0.012, phase: 0.1,
        paint: (u, v) => m.skin(0.04, 0.99, 0.92).ink(mixc(chromeDark, chromeSpec, 0.2 + 0.75 * v)).glow(pal.glow2, smooth(0.45, 1, v) * 0.9 * lit),
      })
    } else if (variant === 'bush') {
      const poolR = H * 0.28
      drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.12, H, sway, 1)
      physicsRoots(ctx, m, H, poolR * 0.55)

      const rHub = H * 0.072
      drawRod(m, [[0, 0, 0], [0, H * 0.14 - rHub, 0], [0, H * 0.14, 0], [0, H * 0.14 + rHub, 0]], {
        radius: H * 0.042, sides: ctx.sides(8), H, sway, cap: 'none',
        paint: () => m.skin(0.05, 0.99, 0.9).ink(chromeDark).glow(pal.glow, 0.35 * lit),
      })
      drawPoleCore(ctx, m, [0, H * 0.14, 0], rHub, H, sway, false, UP)

      const poles = spec.poles ?? 4
      const a0 = rng.range(0, TAU)
      for (let b = 0; b < poles; b++) {
        const a = a0 + (b / poles) * TAU + rng.range(-0.18, 0.18)
        const tilt = rng.range(0.32, 0.58)
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        const L = H * rng.range(0.72, 0.94)
        const pOrigin = [0, H * 0.12, 0]
        const rS = H * 0.046, rN = H * 0.058
        const pS = mad(pOrigin, dir, L * 0.22)
        const pN = mad(pOrigin, dir, L)
        drawRod(m, [
          [0, 0, 0], pOrigin, mad(pS, dir, -rS), pS, mad(pS, dir, rS),
          mad(pN, dir, -rN), pN, mad(pN, dir, rN),
        ], {
          radius: t => H * mix(0.032, 0.018, t),
          sides: ctx.sides(8), H, sway, cap: 'none',
          paint: (t, ang, p, n) => m.skin(0.05, 0.99, 0.9).ink(mixc(chromeDark, chromeSpec, 0.18 + 0.45 * clamp(n[1] * 0.5 + 0.5))).glow(pal.glow, smooth(0.75, 1, t) * 0.5 * lit),
        })
        drawPoleCore(ctx, m, pS, rS, H, sway, false, dir)
        drawPoleCore(ctx, m, pN, rN, H, sway, true, dir)

        const f = frame(pS, dir)
        const loops = Math.max(3, Math.round(4 * ctx.fine))
        for (let k = 0; k < loops; k++) {
          const la = (k / loops) * TAU + b * 0.6
          const az = norm(add(mul(f.x, Math.cos(la)), mul(f.z, Math.sin(la))))
          drawDipoleLoop(ctx, m, mad(pS, dir, rS * 0.92), mad(pN, dir, -rN * 0.92), az, L * 0.34 * rng.range(0.86, 1.12), H, sway, {
            arcR: 0.011, spikes: 6, spikeLen: 0.065,
          })
        }
      }
    } else if (variant === 'crown') {
      const poolR = H * 0.52
      const domeH = H * 0.32
      const evalPool = drawFerroPool(ctx, m, [0, 0, 0], poolR, domeH, H, sway, 3)
      physicsRoots(ctx, m, H, poolR * 0.45)

      const rCore = H * 0.11
      const coreP = [0, domeH * 1.24, 0]
      drawRod(m, [[0, 0, 0], [0, domeH, 0], [0, coreP[1] - rCore, 0], coreP, [0, coreP[1] + rCore, 0]], {
        radius: t => H * mix(0.075, 0.032, t), sides: ctx.sides(10), H, sway, cap: 'none',
        paint: (t) => m.skin(0.05, 0.99, 0.9).ink(mixc(chromeDark, chromeSpec, 0.25 + 0.35 * t)).glow(pal.glow, 0.35 * t * lit),
      })
      drawPoleCore(ctx, m, coreP, rCore, H, sway, true, UP)

      // Sweeping magnetic flux hoops anchored directly on pool rim vertices -> central monopole apex
      const nu = ctx.k(24, 12)
      const stride = Math.max(1, Math.round(nu / Math.max(6, Math.round((spec.loops ?? 8) * ctx.fine))))
      for (let i = 0; i < nu; i += stride) {
        const u = i / nu
        const a = u * TAU
        const rimP = evalPool(u, 0.85)
        const az = norm([Math.cos(a) * 0.42, 0.91, Math.sin(a) * 0.42])
        drawDipoleLoop(ctx, m, rimP, [0, coreP[1] + rCore * 0.95, 0], az, H * 0.3 * rng.range(0.92, 1.1), H, sway, {
          arcR: 0.015, spikes: 6, spikeLen: 0.085,
        })
      }
    } else {
      // 'arch': Twin grounded magnetic monolith poles bridged overhead by soaring spiked dipole flux arches
      const span = H * 0.36
      const pL0 = [-span, 0, 0], pR0 = [span, 0, 0]
      drawFerroPool(ctx, m, pL0, H * 0.2, H * 0.09, H, sway, 1)
      drawFerroPool(ctx, m, pR0, H * 0.2, H * 0.09, H, sway, 1)
      physicsRoots(ctx, m, H, H * 0.1, [pL0, pR0])

      // Grounded flux bridge bar connecting the two pools along y = 0
      drawRod(m, [pL0, [-span * 0.5, H * 0.02, 0], [0, H * 0.028, 0], [span * 0.5, H * 0.02, 0], pR0], {
        radius: t => H * (0.032 - 0.01 * Math.sin(t * Math.PI)), sides: ctx.sides(8), H, sway, cap: 'none',
        paint: (t) => m.skin(0.05, 0.99, 0.9).ink(chromeDark).glow(pal.glow, (0.25 + 0.35 * Math.sin(t * Math.PI)) * lit),
      })

      const poleH = H * 0.48, rPole = H * 0.078
      const pL = [-span * 0.86, poleH, 0], pR = [span * 0.86, poleH, 0]
      for (const [base, top, north] of [[pL0, pL, false], [pR0, pR, true]]) {
        const dir = norm(sub(top, base))
        drawRod(m, [base, lerp(base, top, 0.45), mad(top, dir, -rPole), top, mad(top, dir, rPole)], {
          radius: t => H * mix(0.056, 0.03, t), sides: ctx.sides(10), H, sway, cap: 'none',
          paint: (t, a, p, n) => m.skin(0.05, 0.99, 0.9).ink(mixc(chromeDark, chromeSpec, 0.16 + 0.5 * clamp(n[1] * 0.5 + 0.5))).glow(north ? pal.glow2 : pal.glow, smooth(0.65, 1, t) * 0.55 * lit),
        })
        drawPoleCore(ctx, m, top, rPole, H, sway, north, dir)
      }

      const arches = Math.max(5, Math.round((spec.loops ?? 7) * ctx.fine))
      const pLA = mad(pL, norm(sub(pL, pL0)), rPole * 0.95)
      const pRA = mad(pR, norm(sub(pR, pR0)), rPole * 0.95)
      for (let i = 0; i < arches; i++) {
        const tiltA = mix(-1.02, 1.02, arches === 1 ? 0.5 : i / (arches - 1))
        const az = norm([0, Math.cos(tiltA), Math.sin(tiltA)])
        const reach = H * (0.44 - Math.abs(tiltA) * 0.08) * rng.range(0.92, 1.08)
        drawDipoleLoop(ctx, m, pLA, pRA, az, reach, H, sway, {
          arcR: 0.015, spikes: 8, spikeLen: 0.08,
        })
      }
    }
  }
}

// ============================================================================
// 2. MINIMAL-SURFACE & SOAP-FILM FLORA (`minimal`)
// ============================================================================

/**
 * True mathematical generalized Enneper minimal surface (order n = 3 or 4):
 *   X = r cos(phi) - (r^(2n-1) / (2n-1)) cos((2n-1) phi)
 *   Z = r sin(phi) + (r^(2n-1) / (2n-1)) sin((2n-1) phi)
 *   Y = (2 r^n / n) cos(n phi)
 */
function drawEnneperBlossom(ctx, m, f, scale, order, H, sway, phaseOff = 0) {
  const { pal, lit } = ctx
  const n = Math.max(2, Math.round(order))
  const m2 = 2 * n - 1
  const rMax = n >= 4 ? 0.86 : 0.96
  const nu = ctx.k(32, 16), nv = ctx.k(12, 6)

  const evalLocal = (u, v) => {
    const phi = u * TAU
    const r = v * rMax
    const rp = Math.pow(r, m2) / m2
    const x = r * Math.cos(phi) - rp * Math.cos(m2 * phi)
    const z = r * Math.sin(phi) + rp * Math.sin(m2 * phi)
    const y = (2 * Math.pow(r, n) / n) * Math.cos(n * phi) + r * r * 0.18
    return [x * scale, y * scale, z * scale]
  }
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]

  m.at()
  surface(m, nu, nv, (u, v) => toW(evalLocal(u, v)), {
    loop: true, glass: true,
    paint: (u, v, p, nor) => {
      const filmP = v * 0.9 + Math.abs(dot(nor, UP)) * 0.65 + phaseOff
      const col = filmColor(pal, filmP, 0.62)
      const rim = smooth(0.78, 1, v)
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.84, 0.99, 0.98).ink(col, 0.72 + 0.28 * v)
        .glow(rim > 0.4 ? pal.glow2 : pal.glow, (0.18 + 0.55 * rim + 0.22 * (1 - v)) * lit)
    },
  })

  // Gleaming Plateau wire frame tracing the exact outer boundary r = rMax
  const rimPts = []
  for (let i = 0; i <= nu; i++) rimPts.push(toW(evalLocal(i / nu, 1)))
  drawRod(m, rimPts, {
    radius: scale * 0.022, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: () => m.skin(0.12, 0.98, 0.85).ink(mixc(pal.rim, pal.tip, 0.5)).glow(pal.glow2, 0.58 * lit),
  })

  // Central iridescent dew pearl sitting with its bottom pole directly on f.o!
  const pr = scale * 0.11
  drawSphere(m, mad(f.o, f.y, pr), pr, pr, pr, ctx.k(12, 6), ctx.k(8, 5), {
    H, sway, axis: f.y,
    paint: (u, v) => m.skin(0.65, 0.98, 0.92).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
  })
}

export function makeMinimalBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'enneper'
    const sway = spec.sway ?? 0.26

    if (variant === 'enneper') {
      physicsRoots(ctx, m, H, H * 0.09)
      const order = spec.order ?? 3
      drawSphere(m, [0, H * 0.03, 0], H * 0.12, H * 0.045, H * 0.12, ctx.k(16, 8), ctx.k(8, 5), {
        H, sway,
        paint: (u, v) => m.skin(0.2, 0.95, 0.8).ink(mixc(pal.base, pal.rim, 0.35 + 0.4 * v)).glow(pal.glow, 0.35 * lit),
      })

      const heads = spec.heads ?? 3
      const a0 = rng.range(0, TAU)
      for (let i = 0; i < heads; i++) {
        const isHero = i === 0
        const a = a0 + (i / heads) * TAU + rng.range(-0.2, 0.2)
        const hTop = H * (isHero ? 0.84 : rng.range(0.52, 0.7))
        const reach = H * (isHero ? 0.07 : rng.range(0.22, 0.34))
        const pts = []
        const N = ctx.k(14, 8)
        for (let j = 0; j <= N; j++) {
          const t = j / N
          const bow = Math.sin(t * Math.PI) * H * 0.06
          pts.push([Math.cos(a) * (reach * t * t + bow), hTop * t, Math.sin(a) * (reach * t * t + bow)])
        }
        drawRod(m, pts, {
          radius: t => H * mix(0.024, 0.011, t), sides: ctx.sides(8), H, sway,
          paint: (t) => m.skin(0.14, 0.98, 0.86).ink(mixc(pal.stemAt(0.2 + t * 0.7), pal.rim, 0.35)).glow(pal.glow, (0.15 + 0.35 * t) * lit),
        })
        const tip = pts[N]
        const dir = norm(add(sub(tip, pts[N - 1]), [Math.cos(a) * 0.25, 0.55, Math.sin(a) * 0.25]))
        const sc = H * (isHero ? 0.25 : rng.range(0.16, 0.21))
        drawEnneperBlossom(ctx, m, frame(tip, dir), sc, isHero ? order : Math.max(3, order - 1), H, sway, i * 0.31)
      }
    } else if (variant === 'catenoid') {
      const tiers = spec.tiers ?? 2
      const baseR = H * 0.28
      physicsRoots(ctx, m, H, baseR * 0.5)

      const nu = ctx.k(28, 14), nv = ctx.k(14, 7)
      const tierH = H * 0.92 / tiers
      const ribs = Math.max(4, ctx.k(6, 4))
      const ribPaths = Array.from({ length: ribs }, () => [])

      for (let ti = 0; ti < tiers; ti++) {
        const y0 = ti * tierH
        const cWaist = H * mix(0.115, 0.085, ti / Math.max(1, tiers - 1))
        const vSpan = 1.38
        const yMid = y0 + tierH * 0.5
        const yScale = (tierH * 0.52) / vSpan

        m.at()
        surface(m, nu, nv, (u, v) => {
          const a = u * TAU
          const vv = mix(-vSpan, vSpan, v)
          const r = cWaist * Math.cosh(vv)
          const y = Math.max(0, yMid + vv * yScale)
          return [Math.cos(a) * r, y, Math.sin(a) * r]
        }, {
          loop: true, glass: true,
          paint: (u, v, p, n) => {
            const waist = 1 - Math.abs(v * 2 - 1)
            const col = filmColor(pal, v * 1.1 + Math.abs(n[1]) * 0.55 + ti * 0.35, 0.65)
            m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
              .skin(0.84, 0.99, 0.98).ink(col, 0.7 + 0.3 * (1 - waist))
              .glow(waist > 0.55 ? pal.glow2 : pal.glow, (0.2 + 0.55 * (1 - waist) + 0.3 * waist * waist) * lit)
          },
        })

        for (const vv of [-vSpan, 0, vSpan]) {
          const r = cWaist * Math.cosh(vv)
          const y = Math.max(0.004 * H, yMid + vv * yScale)
          const ringPts = []
          for (let i = 0; i <= nu; i++) {
            const a = (i / nu) * TAU
            ringPts.push([Math.cos(a) * r, y, Math.sin(a) * r])
          }
          drawRod(m, ringPts, {
            radius: H * (vv === 0 ? 0.008 : 0.011), sides: ctx.sides(6), H, sway, cap: 'none',
            paint: () => m.skin(0.14, 0.98, 0.88).ink(mixc(pal.rim, pal.tip, 0.45)).glow(pal.glow2, 0.55 * lit),
          })
        }

        for (let k = 0; k < ribs; k++) {
          const steps = 6
          for (let j = 0; j <= steps; j++) {
            const frac = j / steps
            const vv = mix(-vSpan, vSpan, frac)
            const a = (k / ribs) * TAU + (ti + frac) * 0.55
            const r = cWaist * Math.cosh(vv)
            const y = Math.max(0, yMid + vv * yScale)
            ribPaths[k].push([Math.cos(a) * r, y, Math.sin(a) * r])
          }
        }
      }

      for (const path of ribPaths) {
        drawRod(m, path, {
          radius: t => H * mix(0.014, 0.008, t), sides: ctx.sides(6), H, sway, cap: 'none',
          paint: (t) => m.skin(0.12, 0.98, 0.88).ink(mixc(pal.stemAt(0.25 + t * 0.65), pal.rim, 0.4)).glow(pal.glow, (0.2 + 0.4 * t) * lit),
        })
      }

      // Glowing central refraction filament + focal pearl with exact bottom-pole contact at H * 0.83!
      const pR = H * 0.062
      const pBot = H * 0.83
      drawRod(m, [[0, 0, 0], [0, H * 0.42, 0], [0, pBot, 0]], {
        radius: t => H * (0.013 + 0.008 * Math.sin(t * Math.PI * tiers)), sides: ctx.sides(6), H, sway, cap: 'none',
        paint: (t) => m.skin(0.6, 0.98, 0.85).ink(pal.tip).glow(pal.glow2, (0.55 + 0.4 * t) * lit),
      })
      drawSphere(m, [0, pBot + pR, 0], pR, pR, pR, ctx.k(14, 7), ctx.k(9, 5), {
        H, sway, paint: () => m.skin(0.75, 0.99, 0.95).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
      })
    } else if (variant === 'gyroid') {
      physicsRoots(ctx, m, H, H * 0.11)
      const nu = ctx.k(18, 9), nv = ctx.k(24, 12)
      const blades = spec.blades ?? 3
      const twist = spec.twist ?? 1.45
      const maxR = H * 0.34

      drawRod(m, [[0, 0, 0], [0, H * 0.48, 0], [0, H * 0.94, 0]], {
        radius: t => H * mix(0.032, 0.012, t), sides: ctx.sides(8), H, sway,
        paint: (t) => m.skin(0.14, 0.98, 0.88).ink(mixc(pal.stemAt(t), pal.rim, 0.35)).glow(pal.glow, (0.25 + 0.45 * t) * lit),
      })

      for (let b = 0; b < blades; b++) {
        const a0 = (b / blades) * TAU
        const evalPt = (u, v) => {
          const s = (u - 0.5) * 2
          const ang = a0 + v * TAU * twist * 0.45
          const env = Math.sin(Math.PI * clamp(v * 0.92 + 0.06)) ** 0.55
          const r = s * maxR * env
          const sx = clamp(s * 1.18, -1.25, 1.25)
          const gy = Math.sin(v * TAU * 2.5 + b * 2.1) * Math.cos(sx * 1.35) + Math.log(Math.cos(sx * 0.85) / Math.cos(clamp(Math.sin(v * Math.PI * 3) * 0.78, -1.1, 1.1))) * 0.42
          const off = gy * H * 0.085 * env
          const ca = Math.cos(ang), sa = Math.sin(ang)
          return [ca * r - sa * off, Math.max(0, v * H * 0.94 + Math.cos(sx * Math.PI) * H * 0.03 * env), sa * r + ca * off]
        }

        m.at()
        surface(m, nu, nv, evalPt, {
          glass: true,
          paint: (u, v, p, n) => {
            const edge = Math.abs(u * 2 - 1)
            const col = filmColor(pal, v * 1.2 + edge * 0.65 + Math.abs(n[1]) * 0.4 + b * 0.33, 0.65)
            m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
              .skin(0.84, 0.99, 0.98).ink(col, 0.65 + 0.35 * edge)
              .glow(edge > 0.7 ? pal.glow2 : pal.glow, (0.16 + 0.52 * edge * edge) * lit)
          },
        })

        for (const uEdge of [0, 1]) {
          const ePts = []
          for (let j = 0; j <= nv; j++) ePts.push(evalPt(uEdge, j / nv))
          drawRod(m, ePts, {
            radius: H * 0.0085, sides: ctx.sides(5), H, sway, cap: 'none',
            paint: (t) => m.skin(0.14, 0.98, 0.88).ink(mixc(pal.rim, pal.tip, 0.5)).glow(pal.glow2, (0.35 + 0.4 * t) * lit),
          })
        }
      }
    } else {
      // 'soapcluster': Branched metallic soap-wand colony where EVERY bubble & satellite sits with its pole on a wand tip!
      physicsRoots(ctx, m, H, H * 0.1)
      const baseR = H * 0.13
      const nu = ctx.k(16, 8), nv = ctx.k(10, 6)

      // Grounded basal foam triad touching y = 0 directly
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU
        const r = baseR * rng.range(0.78, 1.02)
        const c = [Math.cos(a) * r * 0.62, r * 0.88, Math.sin(a) * r * 0.62]
        drawSphere(m, c, r, r * 0.88, r, nu, nv, {
          H, sway, glass: true,
          paint: (u, v, p, n) => m.skin(0.86, 0.99, 1.0).ink(filmColor(pal, v + u * 0.5 + i * 0.3, 0.7)).glow(pal.glow, (0.15 + 0.35 * (1 - Math.abs(dot(n, UP)))) * lit),
        })
      }

      const wands = Math.max(3, Math.round((spec.wands ?? 5) * ctx.fine))
      const a0 = rng.range(0, TAU)

      for (let w = 0; w < wands; w++) {
        const a = a0 + (w / wands) * TAU + rng.range(-0.2, 0.2)
        const isCenter = w === 0
        const hTip = H * (isCenter ? 0.64 : rng.range(0.38, 0.58))
        const rad = H * (isCenter ? 0.05 : rng.range(0.16, 0.28))
        const tip = [Math.cos(a) * rad, hTip, Math.sin(a) * rad]
        drawRod(m, [[0, 0, 0], [Math.cos(a) * rad * 0.45, hTip * 0.52, Math.sin(a) * rad * 0.45], tip], {
          radius: t => H * mix(0.02, 0.009, t), sides: ctx.sides(7), H, sway, cap: 'none',
          paint: (t) => m.skin(0.14, 0.98, 0.86).ink(mixc(pal.stemAt(0.25 + t * 0.7), pal.rim, 0.4)).glow(pal.glow, (0.2 + 0.35 * t) * lit),
        })

        // Primary Plateau soap bubble: bottom pole sits EXACTLY on `tip` (distance 0.000!)
        const R = H * (isCenter ? 0.165 : rng.range(0.105, 0.145))
        const c0 = [tip[0], tip[1] + R, tip[2]]
        drawSphere(m, c0, R, R, R, nu, nv, {
          H, sway, glass: true,
          paint: (u, v, p, n) => {
            const fres = 1 - Math.abs(dot(n, norm([0.3, 0.8, 0.5])))
            m.skin(0.86, 0.99, 1.0).ink(filmColor(pal, v * 1.3 + fres * 0.7 + w * 0.27, 0.72))
              .glow(fres > 0.55 ? pal.glow2 : pal.glow, (0.14 + 0.55 * fres * fres) * lit)
          },
        })
        // Plateau meridian wire loop passing directly through `tip` (the south pole of the bubble!)
        const ringPts = []
        const nr = ctx.k(16, 8)
        for (let k = 0; k <= nr; k++) {
          const ka = (k / nr) * TAU - Math.PI * 0.5
          ringPts.push([c0[0] + Math.cos(a) * Math.cos(ka) * R, c0[1] + Math.sin(ka) * R, c0[2] + Math.sin(a) * Math.cos(ka) * R])
        }
        drawRod(m, ringPts, {
          radius: H * 0.007, sides: ctx.sides(5), H, sway, cap: 'none',
          paint: () => m.skin(0.12, 0.98, 0.88).ink(pal.tip).glow(pal.glow2, 0.55 * lit),
        })
        // Glowing refraction nucleus sitting with its bottom pole right on `tip`!
        const rn = R * 0.26
        drawSphere(m, [tip[0], tip[1] + rn, tip[2]], rn, rn, rn, ctx.k(10, 6), ctx.k(6, 4), {
          H, sway, paint: () => m.skin(0.75, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
        })

        // 2..3 satellite Plateau bubbles each borne on a delicate forked wire twig from `tip` directly to its pole!
        const sats = isCenter ? 3 : 2
        for (let s = 0; s < sats; s++) {
          const sa = a + (s - 0.5) * 2.1 + rng.range(-0.25, 0.25)
          const el = rng.range(0.15, 0.65)
          const rS = R * rng.range(0.42, 0.64)
          const dir = norm([Math.cos(sa) * Math.cos(el), Math.sin(el), Math.sin(sa) * Math.cos(el)])
          const twigTip = mad(tip, dir, R * 0.92)
          drawRod(m, [tip, lerp(tip, twigTip, 0.5), twigTip], {
            radius: H * 0.006, sides: ctx.sides(5), H, sway, cap: 'none',
            paint: () => m.skin(0.14, 0.98, 0.88).ink(pal.rim).glow(pal.glow2, 0.45 * lit),
          })
          const cS = mad(twigTip, dir, rS)
          drawSphere(m, cS, rS, rS, rS, ctx.k(12, 7), ctx.k(8, 5), {
            H, sway, glass: true, axis: dir,
            paint: (u, v, p, n) => {
              const fr = 1 - Math.abs(dot(n, UP))
              m.skin(0.86, 0.99, 1.0).ink(filmColor(pal, v + u * 0.7 + s * 0.41 + w * 0.2, 0.75))
                .glow(pal.glow2, (0.16 + 0.52 * fr * fr) * lit)
            },
          })
        }
      }
    }
  }
}

// ============================================================================
// 3. LICHTENBERG LIGHTNING FLORA (`lichtenberg`)
// ============================================================================

/** Draw a blazing corona-discharge star burst at a terminal lightning tip. */
function drawCoronaStar(ctx, m, tip, dir, R, H, sway, phase) {
  const { pal, lit, rng } = ctx
  const rCore = R * 0.22
  drawSphere(m, mad(tip, dir, rCore * 0.85), rCore, rCore, rCore, ctx.k(10, 6), ctx.k(6, 4), {
    H, sway, axis: dir, paint: () => m.skin(0.8, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
  })
  const rays = Math.max(5, Math.round(7 * ctx.fine))
  const f = frame(tip, dir)
  const spSides = ctx.sides(4)
  for (let i = 0; i < rays; i++) {
    const a = i * GOLDEN + phase * TAU
    const elev = i === 0 ? 0.92 : rng.range(-0.35, 0.65)
    const cp = Math.sqrt(Math.max(0.04, 1 - elev * elev))
    const rDir = norm(add(add(mul(f.x, Math.cos(a) * cp), mul(f.z, Math.sin(a) * cp)), mul(f.y, elev)))
    const L = R * (i === 0 ? 1.25 : rng.range(0.65, 1.15))
    drawSpike(m, tip, rDir, L, R * 0.13, {
      sides: spSides, segs: 3, power: 1.4, H, sway,
      flexAmp: L * 0.12, phase: (phase + i * 0.17) % 1,
      paint: (u, v) => m.skin(0.75, 0.98, 0.65).ink(mixc(pal.tip, pal.glow2, v)).glow(v < 0.5 ? pal.glow2 : pal.glow, (0.98 - 0.18 * v) * lit),
    })
  }
}

/**
 * Draw one jagged dielectric-breakdown bolt segment as TWO locked concentric layers:
 *   - Inner blazing plasma filament core (solid)
 *   - Outer frozen translucent fulgurite-glass sheath (glass)
 */
function drawBoltSegment(ctx, m, pts, rCore, H, sway, depth = 0) {
  const { pal, lit } = ctx
  const rGlass = rCore * 2.25
  const coreSides = ctx.sides(depth === 0 ? 6 : 5)
  const glassSides = ctx.sides(depth === 0 ? 8 : 6)

  drawRod(m, pts, {
    radius: t => rCore * mix(1.0, 0.72, t), sides: coreSides, H, sway, cap: 'point',
    paint: (t) => m.skin(0.75, 0.96, 0.4).ink(mixc(pal.tip, pal.glow2, 0.35 + 0.45 * t)).glow(pal.glow2, (0.92 + 0.08 * t) * lit),
  })
  drawRod(m, pts, {
    radius: t => rGlass * mix(1.0, 0.72, t), sides: glassSides, facets: depth === 0 ? 6 : 0, glass: true, H, sway, cap: 'round',
    paint: (t, a, p, n) => {
      const fr = 1 - Math.abs(dot(n, UP))
      m.skin(0.84, 0.98, 0.72).ink(mixc(pal.disc, pal.rim, 0.45 + 0.4 * fr))
        .glow(pal.glow, (0.28 + 0.42 * fr + 0.18 * t) * lit)
    },
  })
}

/** Recursive deterministic 3D dielectric-breakdown Lichtenberg fractal tree. */
function growLichtenberg(ctx, m, start, dir, totalLen, r0, depth, maxDepth, H, sway, opts, budget) {
  if (budget.left <= 0 || depth > maxDepth || totalLen < H * 0.05) return
  budget.left--
  const { rng } = ctx
  const steps = Math.max(3, Math.min(6, Math.round((opts.steps ?? 5) - depth * 0.6)))
  const kink = opts.kink ?? 0.32
  const bias = opts.bias ?? [0, 0.25, 0]
  const stepL = totalLen / steps

  const pts = [start]
  let p = start
  let d = norm(dir)
  for (let i = 1; i <= steps; i++) {
    const f = frame(p, d)
    const ja = rng.range(0, TAU)
    const jm = kink * rng.range(0.45, 1.15)
    const nextD = norm(add(add(d, add(mul(f.x, Math.cos(ja) * jm), mul(f.z, Math.sin(ja) * jm))), mul(bias, 0.28)))
    p = mad(p, nextD, stepL)
    if (p[1] < H * 0.04) p = [p[0], H * 0.04, p[2]]
    pts.push(p)
    d = nextD

    if (depth < maxDepth && i >= 2 && i < steps && budget.left > 1 && rng.chance(opts.midFork ?? 0.48)) {
      const ff = frame(p, d)
      const fa = rng.range(0, TAU)
      const spread = rng.range(0.55, 0.95)
      const fDir = norm(add(mul(d, Math.cos(spread)), add(mul(ff.x, Math.cos(fa) * Math.sin(spread)), mul(ff.z, Math.sin(fa) * Math.sin(spread)))))
      growLichtenberg(ctx, m, p, fDir, totalLen * rng.range(0.48, 0.68), r0 * 0.65, depth + 1, maxDepth, H, sway, opts, budget)
    }
  }

  drawBoltSegment(ctx, m, pts, r0, H, sway, depth)

  if (depth < maxDepth && budget.left > 0) {
    const forks = depth === 0 ? 2 : (rng.chance(0.72) ? 2 : 1)
    const f = frame(p, d)
    const baseA = rng.range(0, TAU)
    for (let k = 0; k < forks; k++) {
      const fa = baseA + (k / forks) * TAU + rng.range(-0.4, 0.4)
      const sp = rng.range(0.42, 0.85) * (opts.forkSpread ?? 1)
      const fDir = norm(add(mul(d, Math.cos(sp)), add(mul(f.x, Math.cos(fa) * Math.sin(sp)), mul(f.z, Math.sin(fa) * Math.sin(sp)))))
      growLichtenberg(ctx, m, p, fDir, totalLen * rng.range(0.58, 0.78), r0 * 0.68, depth + 1, maxDepth, H, sway, opts, budget)
    }
  } else {
    drawCoronaStar(ctx, m, p, d, H * mix(0.065, 0.042, depth / Math.max(1, maxDepth)), H, sway, rng.next())
  }
}

export function makeLichtenbergBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'spire'
    const sway = spec.sway ?? 0.22
    const maxSegs = Math.max(12, Math.round((spec.maxSegs ?? 28) * Math.max(0.55, ctx.fine)))
    const budget = { left: maxSegs }

    const baseR = H * (variant === 'bush' ? 0.24 : 0.17)
    physicsRoots(ctx, m, H, baseR * 0.55)
    drawSphere(m, [0, H * 0.025, 0], baseR, H * 0.065, baseR, ctx.k(16, 8), ctx.k(8, 5), {
      H, sway, glass: true,
      paint: (u, v) => m.skin(0.75, 0.98, 0.75).ink(mixc(pal.base, pal.rim, 0.3 + 0.5 * v)).glow(pal.glow, (0.35 + 0.5 * v) * lit),
    })

    if (variant === 'spire') {
      growLichtenberg(ctx, m, [0, 0, 0], UP, H * 0.44, H * 0.022, 0, 3, H, sway, {
        steps: 5, kink: 0.34, bias: [0, 0.42, 0], midFork: 0.55, forkSpread: 0.95,
      }, budget)
    } else if (variant === 'bush') {
      const trunks = Math.max(3, Math.round((spec.trunks ?? 5) * ctx.fine))
      const a0 = rng.range(0, TAU)
      for (let i = 0; i < trunks; i++) {
        const a = a0 + (i / trunks) * TAU + rng.range(-0.2, 0.2)
        const tilt = rng.range(0.32, 0.68)
        const start = [Math.cos(a) * baseR * 0.4, 0, Math.sin(a) * baseR * 0.4]
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        growLichtenberg(ctx, m, start, dir, H * rng.range(0.34, 0.48), H * 0.017, 0, 2, H, sway, {
          steps: 4, kink: 0.38, bias: [Math.cos(a) * 0.22, 0.24, Math.sin(a) * 0.22], midFork: 0.5, forkSpread: 1.05,
        }, budget)
      }
    } else if (variant === 'tree') {
      const trunkPts = [[0, 0, 0]]
      let tp = [0, 0, 0]
      for (let i = 1; i <= 5; i++) {
        tp = [tp[0] + rng.range(-0.04, 0.04) * H, (i / 5) * H * 0.54, tp[2] + rng.range(-0.04, 0.04) * H]
        trunkPts.push(tp)
      }
      drawBoltSegment(ctx, m, trunkPts, H * 0.026, H, sway, 0)

      const boughs = Math.max(4, Math.round(6 * ctx.fine))
      const a0 = rng.range(0, TAU)
      for (let i = 0; i < boughs; i++) {
        const a = a0 + (i / boughs) * TAU + rng.range(-0.2, 0.2)
        const dir = norm([Math.cos(a) * 0.84, 0.54, Math.sin(a) * 0.84])
        growLichtenberg(ctx, m, tp, dir, H * rng.range(0.28, 0.38), H * 0.016, 1, 3, H, sway, {
          steps: 4, kink: 0.36, bias: [Math.cos(a) * 0.35, 0.1, Math.sin(a) * 0.35], midFork: 0.45, forkSpread: 1.15,
        }, budget)
      }
    } else {
      const fronds = Math.max(3, Math.round((spec.fronds ?? 4) * ctx.fine))
      const a0 = rng.range(0, TAU)
      for (let fi = 0; fi < fronds; fi++) {
        const a = a0 + (fi / fronds) * TAU
        const radDir = [Math.cos(a), 0, Math.sin(a)]
        const sideDir = [-Math.sin(a), 0, Math.cos(a)]
        const N = ctx.k(10, 6)
        const spine = []
        for (let j = 0; j <= N; j++) {
          const t = j / N
          const jig = (j === 0 ? 0 : (j % 2 === 0 ? 1 : -1) * H * 0.015 * Math.sin(t * Math.PI))
          const reach = H * 0.48 * Math.pow(t, 1.25)
          const y = H * 0.9 * Math.sin(t * Math.PI * 0.56)
          spine.push(add(add(mul(radDir, reach), [0, y, 0]), mul(sideDir, jig)))
        }
        drawBoltSegment(ctx, m, spine, H * 0.016, H, sway, 0)
        drawCoronaStar(ctx, m, spine[N], norm(sub(spine[N], spine[N - 1])), H * 0.055, H, sway, fi * 0.23)

        const pairs = Math.max(4, Math.round(6 * ctx.fine))
        for (let k = 1; k <= pairs; k++) {
          const f = mix(0.22, 0.86, (k - 0.5) / pairs)
          const idx = Math.min(N - 1, Math.max(1, Math.round(f * N)))
          const anchor = spine[idx]
          const tang = norm(sub(spine[idx + 1], spine[idx - 1]))
          const env = Math.sin(Math.PI * clamp(f))
          const pLen = H * 0.22 * env
          for (const sgn of [-1, 1]) {
            const pDir = norm(add(mul(sideDir, sgn * 0.78), mul(tang, 0.62)))
            const mid = mad(anchor, norm(add(pDir, [0, 0.18, 0])), pLen * 0.52)
            const tip = mad(mid, norm(add(pDir, mul(sideDir, sgn * 0.22))), pLen * 0.52)
            drawBoltSegment(ctx, m, [anchor, mid, tip], H * 0.0085 * (0.65 + 0.45 * env), H, sway, 1)
            if (k % 2 === 0) drawCoronaStar(ctx, m, tip, pDir, H * 0.032 * env, H, sway, (fi + k * 0.13) % 1)
          }
        }
      }
    }
  }
}

// ============================================================================
// 4. FRESNEL / CRYSTAL-LENS ALTARS (`lens`)
// ============================================================================

/** Draw a biconvex optical crystal lens + concentric stepped sawtooth Fresnel prism rings & subdivided crystal spokes. */
function drawFresnelAssembly(ctx, m, f, R, { rings = 3, focal = 1.6, H = 1, sway = 0.2, spokes = 3, angleOffset = 0 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]

  // Align column count `nu` to a multiple of `spokes` so every spoke & tripod leg lands on EXACT ring vertices!
  const nu = Math.max(spokes * 4, Math.ceil(ctx.k(24, 12) / spokes) * spokes)
  const coreR = rings > 0 ? R * 0.38 : R
  const coreH = coreR * 0.34

  // 1) Central biconvex optical crystal lens
  const profLens = [
    [0, -coreH], [coreR * 0.38, -coreH * 0.86], [coreR * 0.74, -coreH * 0.48], [coreR, -coreH * 0.08],
    [coreR, coreH * 0.08], [coreR * 0.74, coreH * 0.48], [coreR * 0.38, coreH * 0.86], [0, coreH],
  ]
  m.at()
  surface(m, nu, profLens.length - 1, (u, v) => {
    const a = angleOffset + u * TAU
    const [rad, yy] = profLens[Math.round(v * (profLens.length - 1))]
    return toW([Math.cos(a) * rad, yy, Math.sin(a) * rad])
  }, {
    loop: true, glass: true,
    paint: (u, v, p, n) => {
      const edge = Math.sin(v * Math.PI)
      const col = filmColor(pal, edge * 0.75 + Math.abs(dot(n, UP)) * 0.45, 0.55)
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.86, 0.99, 0.86).ink(col, 0.75 + 0.25 * edge)
        .glow(edge > 0.6 ? pal.glow2 : pal.glow, (0.28 + 0.55 * (1 - edge) + 0.32 * edge * edge) * lit)
    },
  })

  // 2) Concentric sawtooth Fresnel prism rings (real optical angle alpha = atan(r / focal))
  const spokeStops = [0, coreR]
  if (rings > 0) {
    const rStart = coreR * 1.06
    const ringW = (R - rStart) / rings
    for (let k = 0; k < rings; k++) {
      const r0 = rStart + k * ringW + ringW * 0.08
      const r1 = rStart + (k + 1) * ringW - ringW * 0.04
      const rMid = (r0 + r1) * 0.5
      spokeStops.push(r0, rMid, r1)
      const slope = clamp(Math.atan2(rMid, R * focal), 0.2, 0.85)
      const hStep = Math.min(R * 0.2, (r1 - r0) * Math.tan(slope) * 1.45 + R * 0.045)
      const hBase = -R * 0.04
      const prof = [
        [r0, hBase], [r1, hBase], [r1, hBase + R * 0.03], [r0 + (r1 - r0) * 0.14, hBase + hStep], [r0, hBase + hStep * 0.92], [r0, hBase],
      ]
      m.at()
      surface(m, nu, prof.length - 1, (u, v) => {
        const a = angleOffset + u * TAU
        const [rad, yy] = prof[Math.round(v * (prof.length - 1))]
        return toW([Math.cos(a) * rad, yy, Math.sin(a) * rad])
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => {
          const crest = smooth(0.45, 0.75, v) * (1 - smooth(0.82, 1, v))
          const col = filmColor(pal, k * 0.28 + v * 0.65, 0.6)
          m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
            .skin(0.85, 0.99, 0.88).ink(col, 0.72 + 0.28 * crest)
            .glow(k % 2 === 0 ? pal.glow : pal.glow2, (0.2 + 0.62 * crest) * lit)
        },
      })
    }
  }
  spokeStops.push(R)

  // 3) Outer faceted crystal bezel ring & subdivided radial crystal spokes touching every Fresnel ring vertex!
  const bezelPts = []
  for (let i = 0; i <= nu; i++) {
    const a = angleOffset + (i / nu) * TAU
    bezelPts.push(toW([Math.cos(a) * R, 0, Math.sin(a) * R]))
  }
  drawRod(m, bezelPts, {
    radius: R * 0.052, sides: ctx.sides(6), facets: 6, H, sway, cap: 'none',
    paint: () => m.skin(0.28, 0.98, 0.75).ink(mixc(pal.top, pal.rim, 0.55)).glow(pal.glow, 0.42 * lit),
  })

  for (let s = 0; s < spokes; s++) {
    const a = angleOffset + (s / spokes) * TAU
    const pts = spokeStops.map(rr => toW([Math.cos(a) * rr, -R * 0.03, Math.sin(a) * rr]))
    drawRod(m, pts, {
      radius: R * 0.03, sides: ctx.sides(6), facets: 6, glass: true, H, sway, cap: 'none',
      paint: (t) => m.skin(0.75, 0.98, 0.82).ink(mixc(pal.rim, pal.tip, t)).glow(pal.glow2, 0.45 * lit),
    })
  }
  return { coreH }
}

/** Draw a blazing focused double-cone caustic light-beam core connecting emitter `pBot` to lens underside `pTop`. */
function drawCausticBeam(ctx, m, pBot, pTop, rEnd, rWaist, focusT, H, sway) {
  const { pal, lit } = ctx
  const axis = norm(sub(pTop, pBot))
  const totalL = dist(pBot, pTop)
  const focusP = lerp(pBot, pTop, focusT)
  const orbR = Math.min(rWaist * 1.9, totalL * 0.16)
  const pOrbLo = mad(focusP, axis, -orbR)
  const pOrbHi = mad(focusP, axis, orbR)

  const segs = ctx.k(12, 8)
  const pts = []
  for (let i = 0; i <= segs; i++) pts.push(lerp(pBot, pTop, i / segs))

  // Outer translucent caustic hourglass cone
  drawRod(m, pts, {
    radius: t => rWaist + (rEnd - rWaist) * Math.pow(Math.abs(t - focusT) / Math.max(focusT, 1 - focusT), 1.35),
    sides: ctx.sides(12), glass: true, H, sway, cap: 'none',
    paint: (t) => {
      const f = Math.exp(-((t - focusT) ** 2) * 18)
      m.skin(0.88, 0.98, 0.75).ink(mixc(pal.glow, pal.tip, 0.35 + 0.65 * f))
        .glow(f > 0.4 ? pal.glow2 : pal.glow, (0.55 + 0.45 * f) * lit)
    },
  })
  // Inner blinding focal filament core passing explicitly through both poles of the focal crystal orb!
  drawRod(m, [pBot, pOrbLo, focusP, pOrbHi, pTop], {
    radius: t => rWaist * (0.45 + 0.35 * Math.exp(-((t - focusT) ** 2) * 14)),
    sides: ctx.sides(6), H, sway, cap: 'none',
    paint: () => m.skin(0.85, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
  })
  // Glowing focal crystal core fused right onto the filament at the caustic waist
  drawSphere(m, focusP, orbR * 0.92, orbR, orbR * 0.92, ctx.k(12, 6), ctx.k(8, 5), {
    H, sway, axis, paint: () => m.skin(0.85, 0.99, 0.85).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
  })
}

export function makeLensBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'fresnel'
    const sway = spec.sway ?? 0.18

    // Grounded faceted crystal altar plinth at y = 0 + root web
    const plinthR = H * (variant === 'cup' ? 0.24 : 0.28)
    const plinthTopY = H * 0.08
    physicsRoots(ctx, m, H, plinthR * 0.5)
    m.at()
    const nuP = 12
    const pProf = [[0, 0], [plinthR, 0], [plinthR * 0.9, H * 0.055], [plinthR * 0.52, H * 0.072], [0, plinthTopY]]
    surface(m, nuP, pProf.length - 1, (u, v) => {
      const a = u * TAU
      const [rad, yy] = pProf[Math.round(v * (pProf.length - 1))]
      return [Math.cos(a) * rad, yy, Math.sin(a) * rad]
    }, {
      loop: true,
      paint: (u, v, p) => m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.32, 0.96, 0.72).ink(mixc(pal.base, pal.top, 0.25 + 0.55 * v))
        .glow(pal.glow, smooth(0.55, 1, v) * 0.55 * lit),
    })

    if (variant === 'fresnel') {
      const lensY = H * 0.76
      const lensR = H * 0.34
      const legs = spec.legs ?? 3
      const a0 = rng.range(0, TAU)

      const { coreH } = drawFresnelAssembly(ctx, m, frame([0, lensY, 0], UP, [1, 0, 0]), lensR, { rings: 3, focal: 1.5, H, sway, spokes: legs, angleOffset: a0 })
      // Caustic beam runs directly from plinth center apex (0, plinthTopY, 0) to lens underside pole (0, lensY - coreH, 0)!
      drawCausticBeam(ctx, m, [0, plinthTopY, 0], [0, lensY - coreH, 0], lensR * 0.34, H * 0.024, 0.44, H, sway)

      for (let i = 0; i < legs; i++) {
        const a = a0 + (i / legs) * TAU
        const N = ctx.k(12, 7)
        const pts = []
        for (let j = 0; j <= N; j++) {
          const t = j / N
          const r = mix(plinthR * 0.88, lensR, t) + Math.sin(t * Math.PI) * H * 0.08
          pts.push([Math.cos(a) * r, mix(0, lensY, t), Math.sin(a) * r])
        }
        drawRod(m, pts, {
          radius: t => H * mix(0.028, 0.015, t), sides: 6, facets: 6, H, sway, cap: 'none',
          paint: (t) => m.skin(0.35, 0.97, 0.76).ink(mixc(pal.stemAt(0.2 + t * 0.7), pal.rim, 0.4)).glow(pal.glow, (0.2 + 0.45 * t) * lit),
        })
        // Faceted prismatic crystal finial sitting directly on tripod grip vertex
        const grip = pts[N]
        const finDir = norm([Math.cos(a) * 0.28, 0.96, Math.sin(a) * 0.28])
        drawSpike(m, grip, finDir, H * 0.16, H * 0.022, {
          sides: 6, segs: 3, power: 1.15, H, sway, glass: true,
          paint: (u, v) => m.skin(0.82, 0.99, 0.88).ink(mixc(pal.rim, pal.tip, v)).glow(pal.glow2, (0.4 + 0.55 * v) * lit),
        })
      }
    } else if (variant === 'obelisk') {
      const tiers = [
        { y: H * 0.38, r: H * 0.28, rings: 2 },
        { y: H * 0.66, r: H * 0.22, rings: 2 },
        { y: H * 0.88, r: H * 0.14, rings: 1 },
      ]
      const hs = []
      for (const ti of tiers) {
        const { coreH } = drawFresnelAssembly(ctx, m, frame([0, ti.y, 0], UP, [1, 0, 0]), ti.r, { rings: ti.rings, focal: 1.3, H, sway, spokes: 4 })
        hs.push(coreH)
      }
      drawCausticBeam(ctx, m, [0, plinthTopY, 0], [0, tiers[0].y - hs[0], 0], tiers[0].r * 0.34, H * 0.024, 0.5, H, sway)
      drawCausticBeam(ctx, m, [0, tiers[0].y + hs[0], 0], [0, tiers[1].y - hs[1], 0], tiers[1].r * 0.34, H * 0.02, 0.5, H, sway)
      drawCausticBeam(ctx, m, [0, tiers[1].y + hs[1], 0], [0, tiers[2].y - hs[2], 0], tiers[2].r * 0.35, H * 0.016, 0.5, H, sway)
      drawSpike(m, [0, tiers[2].y + hs[2], 0], UP, H * 0.14, H * 0.022, {
        sides: 6, segs: 3, power: 1.2, H, sway, glass: true,
        paint: (u, v) => m.skin(0.85, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
      })

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU
        const pts = [
          [Math.cos(a) * plinthR * 0.88, 0, Math.sin(a) * plinthR * 0.88],
          [Math.cos(a) * tiers[0].r, tiers[0].y, Math.sin(a) * tiers[0].r],
          [Math.cos(a) * tiers[1].r, tiers[1].y, Math.sin(a) * tiers[1].r],
          [Math.cos(a) * tiers[2].r, tiers[2].y, Math.sin(a) * tiers[2].r],
          [0, tiers[2].y + hs[2], 0],
        ]
        drawRod(m, pts, {
          radius: t => H * mix(0.024, 0.01, t), sides: 6, facets: 6, H, sway,
          paint: (t) => m.skin(0.32, 0.98, 0.78).ink(mixc(pal.stemAt(0.2 + t * 0.7), pal.rim, 0.45)).glow(pal.glow, (0.2 + 0.5 * t) * lit),
        })
      }
    } else if (variant === 'bloom') {
      const rCore = H * 0.095
      const coreP = [0, H * 0.52, 0]
      drawRod(m, [[0, 0, 0], [0, plinthTopY, 0], [0, coreP[1] - rCore * 1.15, 0], [0, coreP[1] - rCore, 0], coreP, [0, coreP[1] + rCore, 0]], {
        radius: t => H * (t > 0.65 ? 0.01 : mix(0.036, 0.011, t / 0.65)), sides: 6, facets: 6, H, sway, cap: 'none',
        paint: (t) => m.skin(0.35, 0.98, 0.8).ink(mixc(pal.stemAt(t), pal.rim, 0.4)).glow(pal.glow, (0.3 + 0.6 * t) * lit),
      })
      drawSphere(m, coreP, rCore, rCore, rCore, ctx.k(16, 8), ctx.k(10, 6), {
        H, sway, paint: () => m.skin(0.85, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
      })

      const cnt = spec.lenses ?? 4
      const a0 = rng.range(0, TAU)
      for (let i = 0; i < cnt; i++) {
        const a = a0 + (i / cnt) * TAU
        const lPos = [Math.cos(a) * H * 0.34, H * rng.range(0.74, 0.88), Math.sin(a) * H * 0.34]
        const aim = norm(sub(coreP, lPos))
        const lFrame = frame(lPos, mul(aim, -1))
        const lR = H * 0.185

        // Stalk grips exact bezel vertex at local angle 0 of lFrame
        const bezelGrip = add(lPos, mul(lFrame.x, lR))
        const stalkPts = [
          [Math.cos(a) * plinthR * 0.82, 0, Math.sin(a) * plinthR * 0.82],
          [Math.cos(a) * H * 0.42, H * 0.42, Math.sin(a) * H * 0.42],
          bezelGrip,
        ]
        drawRod(m, stalkPts, {
          radius: t => H * mix(0.024, 0.013, t), sides: 6, facets: 6, H, sway,
          paint: (t) => m.skin(0.32, 0.98, 0.78).ink(mixc(pal.stemAt(0.2 + t * 0.75), pal.rim, 0.42)).glow(pal.glow, (0.2 + 0.45 * t) * lit),
        })

        const { coreH } = drawFresnelAssembly(ctx, m, lFrame, lR, { rings: 2, focal: 1.4, H, sway, spokes: 3 })
        drawCausticBeam(ctx, m, coreP, mad(lPos, lFrame.y, -coreH), lR * 0.3, H * 0.015, 0.32, H, sway)
      }
    } else {
      // 'cup': Deep parabolic refraction chalice & nested Fresnel rings inside a 6-ribbed crystal tripod basket
      const cupY0 = H * 0.3
      const cupY1 = H * 0.78
      const cupR = H * 0.36
      const nu = 24, nv = ctx.k(12, 6)

      m.at()
      surface(m, nu, nv, (u, v) => {
        const a = u * TAU
        const r = cupR * Math.pow(v, 0.65)
        const y = mix(cupY0, cupY1, v * v)
        return [Math.cos(a) * r, y, Math.sin(a) * r]
      }, {
        loop: true, glass: true,
        paint: (u, v, p, n) => {
          const fresStep = Math.pow(Math.abs(Math.sin(v * Math.PI * 5)), 6)
          const col = filmColor(pal, v * 1.1 + Math.abs(n[1]) * 0.4, 0.62)
          m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
            .skin(0.86, 0.99, 0.92).ink(col, 0.7 + 0.3 * v)
            .glow(fresStep > 0.5 ? pal.glow2 : pal.glow, (0.2 + 0.55 * fresStep + 0.3 * (1 - v)) * lit)
        },
      })

      const { coreH } = drawFresnelAssembly(ctx, m, frame([0, cupY1, 0], UP, [1, 0, 0]), cupR, { rings: 2, focal: 1.2, H, sway, spokes: 6 })
      drawCausticBeam(ctx, m, [0, plinthTopY, 0], [0, cupY0, 0], H * 0.06, H * 0.022, 0.5, H, sway)
      drawCausticBeam(ctx, m, [0, cupY0, 0], [0, cupY1 - coreH, 0], cupR * 0.28, H * 0.028, 0.48, H, sway)

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU
        const N = ctx.k(12, 6)
        const pts = []
        for (let j = 0; j <= N; j++) {
          const t = j / N
          const r = t < 0.35
            ? mix(plinthR * 0.85, cupR * 0.32, t / 0.35)
            : cupR * Math.pow((t - 0.35) / 0.65, 0.65)
          const y = t < 0.35 ? mix(0, cupY0, t / 0.35) : mix(cupY0, cupY1, ((t - 0.35) / 0.65) ** 2)
          pts.push([Math.cos(a) * r, y, Math.sin(a) * r])
        }
        drawRod(m, pts, {
          radius: t => H * mix(0.022, 0.013, t), sides: 6, facets: 6, H, sway,
          paint: (t) => m.skin(0.32, 0.98, 0.78).ink(mixc(pal.stemAt(0.2 + t * 0.7), pal.rim, 0.45)).glow(pal.glow, (0.2 + 0.45 * t) * lit),
        })
      }
    }
  }
}

// ============================================================================
// 5. CYMATIC CHLADNI-PLATE BLOOMS (`chladni`)
// ============================================================================

/**
 * Exact 2D Chladni standing-wave eigenfunction:
 *   W(x, y) = cos(n * pi * x) * cos(m * pi * y) - cos(m * pi * x) * cos(n * pi * y)
 * Nodal lines occur where W(x, y) == 0, accumulating glowing cymatic sand-ridge crests!
 */
function chladniWave(x, y, n, m) {
  return Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)
}

/** Draw one sculpted Chladni resonant plate (top + beveled rim + underside) in frame `f` at radius `R`. */
function drawChladniPlate(ctx, m, f, R, { n = 2, mMode = 5, cup = 0.16, doubleFace = false, H = 1, sway = 0.22 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]

  const nu = ctx.k(40, 24)
  const nv = ctx.k(16, 9)
  const ridgeH = R * 0.115
  const thick = R * 0.065
  const plateDark = mixc(pal.base, pal.stem, 0.45)
  const sandBright = mixc(pal.tip, pal.glow2, 0.35)

  const evalFace = (u, v, sgn) => {
    const a = u * TAU
    const rr = v
    const lobe = 1 + 0.055 * Math.cos(a * (n + mMode)) * smooth(0.5, 1, rr)
    const x = Math.cos(a) * rr * lobe
    const z = Math.sin(a) * rr * lobe
    const W = chladniWave(x * 0.92, z * 0.92, n, mMode)
    const nodal = Math.exp(-((W / 0.19) ** 2))
    const dish = rr * rr * R * cup
    const relief = (sgn > 0 || doubleFace) ? (nodal * ridgeH - W * ridgeH * 0.22) * smooth(0.04, 0.14, rr) * (1 - smooth(0.93, 1, rr)) : 0
    const y = dish + sgn * (thick * 0.5 * (1 - 0.35 * rr * rr) + relief)
    return { p: toW([x * R, y, z * R]), nodal, W, rr }
  }

  // Top cymatic sand-ridge face
  m.at()
  surface(m, nu, nv, (u, v) => evalFace(u, v, 1).p, {
    loop: true,
    paint: (u, v, p) => {
      const { nodal, rr } = evalFace(u, v, 1)
      const rim = smooth(0.88, 1, rr)
      const col = mixc(plateDark, sandBright, clamp(nodal * 0.92 + rim * 0.45))
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.22 + 0.35 * nodal, 0.92 - 0.2 * nodal, 0.65)
        .ink(col, 0.6 + 0.4 * nodal)
        .glow(nodal > 0.35 ? pal.glow2 : pal.glow, (0.08 + 0.88 * nodal + 0.32 * rim) * lit)
    },
  })

  // Bottom acoustic face
  m.at()
  surface(m, nu, nv, (u, v) => evalFace(u, v, -1).p, {
    loop: true, flip: true,
    paint: (u, v, p) => {
      const { nodal, rr } = evalFace(u, v, -1)
      const showN = doubleFace ? nodal : 0
      const col = mixc(plateDark, sandBright, clamp(showN * 0.9 + smooth(0.88, 1, rr) * 0.35))
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.2, 0.94, 0.65).ink(col, 0.55 + 0.45 * showN)
        .glow(showN > 0.35 ? pal.glow2 : pal.glow, (0.08 + 0.82 * showN) * lit)
    },
  })

  // Solid metallic acoustic rim closing top & bottom faces seamlessly
  const rimPts = []
  for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * TAU
    const lobe = 1 + 0.055 * Math.cos(a * (n + mMode))
    rimPts.push(toW([Math.cos(a) * R * lobe, R * cup, Math.sin(a) * R * lobe]))
  }
  drawRod(m, rimPts, {
    radius: thick * 0.55, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: () => m.skin(0.14, 0.98, 0.82).ink(mixc(pal.top, pal.rim, 0.5)).glow(pal.glow, 0.38 * lit),
  })
  return { rimPts, nu }
}

/**
 * Vibrating metallic U-shaped tuning-fork frond anchored at `f.o` growing along `f.y`.
 * Handle & U-yoke stay locked (`along = 0`) on the continuous `flexAt(p[1])` field; twin free tines vibrate above `flexStart`.
 */
function drawTuningFork(ctx, m, f, forkL, spreadW, rTine, { H = 1, sway = 0.22, phase = 0, flexStart = 0.32, flexScale = 0.08 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]
  const metalCol = mixc(pal.stem, pal.rim, 0.52)
  const amp = forkL * flexScale
  const yokeY = forkL * 0.16

  // Handle stem with exact vertices at [0, 0, 0] (parent contact) and [0, yokeY, 0] (tine fork junction!)
  drawRod(m, [toW([0, 0, 0]), toW([0, yokeY * 0.5, 0]), toW([0, yokeY, 0])], {
    radius: rTine * 1.2, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: () => m.skin(0.12, 0.98, 0.88).ink(metalCol).glow(pal.glow, 0.22 * lit),
  })

  // Twin symmetric U-yoke + parallel vibrating tines starting EXACTLY at [0, yokeY, 0]!
  const sides = ctx.sides(6)
  const segs = ctx.k(12, 8)
  for (const sgn of [-1, 1]) {
    const pts = []
    for (let j = 0; j <= segs; j++) {
      const t = j / segs
      if (t < 0.3) {
        const u = t / 0.3
        const ang = u * Math.PI * 0.5
        pts.push(toW([sgn * Math.sin(ang) * spreadW * 0.5, yokeY + forkL * 0.14 * (1 - Math.cos(ang)), 0]))
      } else {
        const u = (t - 0.3) / 0.7
        pts.push(toW([sgn * spreadW * 0.5, mix(yokeY + forkL * 0.14, forkL, u), 0]))
      }
    }
    const fs = frames(cleanPath(pts))
    const nv = fs.length - 1
    m.at()
    surface(m, sides, nv, (u, v) => {
      const row = fs[Math.min(nv, Math.round(v * nv))]
      const a = u * TAU
      const rad = rTine * mix(1.05, 0.72, row.t)
      const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad
      return [
        row.o[0] + row.x[0] * cx + row.z[0] * cz,
        row.o[1] + row.x[1] * cx + row.z[1] * cz,
        row.o[2] + row.x[2] * cx + row.z[2] * cz,
      ]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const along = smooth(flexStart, 1.0, v)
        const nodeRing = Math.exp(-((v - 0.74) ** 2) * 45)
        m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(amp, along, (phase + (sgn > 0 ? 0.5 : 0)) % 1)
          .skin(0.1, 0.99, 0.9).ink(mixc(metalCol, pal.tip, along * 0.45 + nodeRing * 0.5))
          .glow(v > 0.6 ? pal.glow2 : pal.glow, (0.15 + 0.55 * along * along + 0.4 * nodeRing) * lit)
      },
    })
  }
}

export function makeChladniBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'plate'
    const sway = spec.sway ?? 0.22
    const nMode = spec.n ?? 2
    const mMode = spec.m ?? 5

    physicsRoots(ctx, m, H, H * 0.11)

    if (variant === 'plate') {
      const plateY = H * 0.64
      const plateR = H * 0.42
      const plateBot = plateY - plateR * 0.032

      drawRod(m, [[0, 0, 0], [0, plateY * 0.48, 0], [0, plateBot - H * 0.03, 0], [0, plateBot, 0]], {
        radius: t => t > 0.95 ? H * 0.01 : H * (0.09 * (1 - t) ** 1.3 + 0.032 + 0.035 * smooth(0.65, 0.92, t)),
        sides: ctx.sides(12), H, sway, cap: 'none',
        paint: (t, a) => {
          const flute = 0.5 + 0.5 * Math.cos(a * 6)
          m.skin(0.18, 0.96, 0.78).ink(mixc(pal.base, pal.top, 0.2 + 0.55 * t + 0.2 * flute))
            .glow(pal.glow, (0.15 + 0.45 * flute * t) * lit)
        },
      })

      const { rimPts, nu } = drawChladniPlate(ctx, m, frame([0, plateY, 0], UP), plateR, { n: nMode, mMode, cup: 0.15, H, sway })

      // Snap every rim tuning-fork handle directly onto an exact rim vertex, fanning outward!
      const stride = Math.max(1, Math.round(nu / Math.max(5, Math.round((spec.forks ?? 7) * ctx.fine))))
      for (let i = 0; i < nu; i += stride) {
        const base = rimPts[i]
        const out = norm([base[0], 0, base[2]])
        const tang = [-out[2], 0, out[0]]
        const dir = norm([out[0] * 0.58, 0.81, out[2] * 0.58])
        drawTuningFork(ctx, m, frame(base, dir, tang), H * 0.28, H * 0.068, H * 0.01, { H, sway, phase: i / nu })
      }
    } else if (variant === 'fan') {
      const specs = [
        { pos: [0, H * 0.58, 0.04 * H], dir: norm([0, 0.34, 0.94]), r: H * 0.32, n: nMode, m: mMode },
        { pos: [-H * 0.31, H * 0.44, -H * 0.08], dir: norm([-0.42, 0.34, 0.84]), r: H * 0.21, n: nMode + 1, m: mMode },
        { pos: [H * 0.31, H * 0.44, -H * 0.08], dir: norm([0.42, 0.34, 0.84]), r: H * 0.21, n: nMode + 1, m: mMode },
      ]
      for (let i = 0; i < specs.length; i++) {
        const s = specs[i]
        drawRod(m, [[0, 0, 0], [s.pos[0] * 0.5, s.pos[1] * 0.45, s.pos[2] * 0.5], s.pos], {
          radius: t => H * mix(0.048, 0.022, t), sides: ctx.sides(8), H, sway,
          paint: (t) => m.skin(0.16, 0.96, 0.82).ink(mixc(pal.base, pal.rim, 0.25 + 0.5 * t)).glow(pal.glow, 0.35 * t * lit),
        })
        const pf = frame(s.pos, s.dir)
        const { rimPts, nu } = drawChladniPlate(ctx, m, pf, s.r, { n: s.n, mMode: s.m, cup: 0.1, doubleFace: true, H, sway })

        // Pick exact upper-arc rim vertices (highest Y points on rimPts) for zero-float tuning forks!
        const upper = []
        for (let idx = 0; idx < nu; idx++) {
          if (rimPts[idx][1] > s.pos[1] + s.r * 0.35) upper.push(idx)
        }
        const cnt = i === 0 ? 5 : 3
        for (let k = 0; k < cnt && upper.length; k++) {
          const idx = upper[Math.min(upper.length - 1, Math.round((k + 0.5) / cnt * upper.length))]
          const anchor = rimPts[idx]
          const outD = norm(add(sub(anchor, s.pos), [0, s.r * 0.35, 0]))
          drawTuningFork(ctx, m, frame(anchor, outD), H * 0.18, H * 0.044, H * 0.008, { H, sway, phase: (i * 0.3 + k * 0.15) % 1, flexScale: 0.06 })
        }
      }
    } else if (variant === 'fork') {
      const baseR = H * 0.32
      const { rimPts, nu } = drawChladniPlate(ctx, m, frame([0, H * 0.025, 0], UP), baseR, { n: nMode, mMode, cup: 0.06, H, sway })

      // Central monumental hero tuning fork: bridge sits at discY = 0.46 H so tines flex ONLY above v = 0.56!
      const forkL = H * 0.92
      drawTuningFork(ctx, m, frame([0, H * 0.02, 0], UP), forkL, H * 0.28, H * 0.02, {
        H, sway, phase: 0, flexStart: 0.56, flexScale: 0.055,
      })

      // Subdivided transverse acoustic bridge rod spanning between the hero tines & vertical post to yoke
      const discY = H * 0.44
      const discR = H * 0.135
      drawRod(m, [[0, H * 0.16, 0], [0, discY - discR, 0], [0, discY, 0]], {
        radius: H * 0.011, sides: ctx.sides(6), H, sway, cap: 'none',
        paint: () => m.skin(0.14, 0.98, 0.88).ink(pal.tip).glow(pal.glow2, 0.65 * lit),
      })
      drawRod(m, [[-H * 0.14, discY, 0], [-discR, discY, 0], [0, discY, 0], [discR, discY, 0], [H * 0.14, discY, 0]], {
        radius: H * 0.011, sides: ctx.sides(6), H, sway, cap: 'none',
        paint: () => m.skin(0.14, 0.98, 0.88).ink(pal.tip).glow(pal.glow2, 0.65 * lit),
      })
      drawChladniPlate(ctx, m, frame([0, discY, 0], [0, 0, 1]), discR, { n: 2, mMode: 4, cup: 0.04, doubleFace: true, H, sway })

      // 4 angled flanking harmonic tuning forks fanning cleanly outward from exact rim vertices of the base plate!
      const stride = Math.max(1, Math.round(nu / 4))
      for (let k = 0; k < 4; k++) {
        const idx = (k * stride + Math.round(nu / 8)) % nu
        const base = rimPts[idx]
        const out = norm([base[0], 0, base[2]])
        const tang = [-out[2], 0, out[0]]
        const dir = norm([out[0] * 0.45, 0.89, out[2] * 0.45])
        drawTuningFork(ctx, m, frame(base, dir, tang), H * rng.range(0.52, 0.66), H * 0.14, H * 0.013, { H, sway, phase: k * 0.25, flexScale: 0.055 })
      }
    } else {
      // 'wheel': Standing vertical Chladni acoustic mandala wheel in a twin-armed resonator cradle + radial tuning-fork spokes
      const wheelY = H * 0.52
      const wheelR = H * 0.36
      const wf = frame([0, wheelY, 0], [0, 0, 1])

      const { rimPts, nu } = drawChladniPlate(ctx, m, wf, wheelR, { n: nMode, mMode, cup: 0.04, doubleFace: true, H, sway })

      // Find exact leftmost, rightmost, and bottommost rim vertices so cradle & pedestal connect at distance 0.000!
      let leftP = rimPts[0], rightP = rimPts[0], botP = rimPts[0]
      for (let i = 0; i < nu; i++) {
        const p = rimPts[i]
        if (p[0] < leftP[0]) leftP = p
        if (p[0] > rightP[0]) rightP = p
        if (p[1] < botP[1]) botP = p
      }
      for (const [sgn, target] of [[-1, leftP], [1, rightP]]) {
        drawRod(m, [[sgn * H * 0.16, 0, 0], [sgn * H * 0.26, wheelY * 0.52, 0], target], {
          radius: t => H * mix(0.036, 0.02, t), sides: ctx.sides(8), H, sway, cap: 'none',
          paint: (t) => m.skin(0.15, 0.97, 0.82).ink(mixc(pal.base, pal.rim, 0.25 + 0.55 * t)).glow(pal.glow, (0.2 + 0.4 * t) * lit),
        })
      }
      drawRod(m, [[0, 0, 0], [0, botP[1] * 0.5, 0], botP], {
        radius: t => H * mix(0.062, 0.03, t), sides: ctx.sides(10), H, sway, cap: 'none',
        paint: (t) => m.skin(0.15, 0.96, 0.8).ink(mixc(pal.base, pal.top, 0.3 + 0.5 * t)).glow(pal.glow, 0.3 * t * lit),
      })

      // Halo of radial vibrating tuning-fork spokes anchored on exact upper/side rim vertices!
      const stride = Math.max(1, Math.round(nu / Math.max(8, Math.round((spec.forks ?? 8) * ctx.fine))))
      for (let i = 0; i < nu; i += stride) {
        const anchor = rimPts[i]
        if (anchor[1] < wheelY - wheelR * 0.55) continue // skip bottom pedestal zone
        const rad = norm(sub(anchor, [0, wheelY, 0]))
        drawTuningFork(ctx, m, frame(anchor, rad), H * 0.19, H * 0.048, H * 0.0085, { H, sway, phase: i / nu, flexScale: 0.065 })
      }
    }
  }
}

/** Unified dispatcher compiling any declarative Impossible Physics & Optical Flora recipe into a build(ctx, m) function. */
export function makePhysicsBuilder(spec) {
  if (spec.engine === 'ferrofluid') return makeFerrofluidBuilder(spec)
  if (spec.engine === 'minimal') return makeMinimalBuilder(spec)
  if (spec.engine === 'lichtenberg') return makeLichtenbergBuilder(spec)
  if (spec.engine === 'lens') return makeLensBuilder(spec)
  if (spec.engine === 'chladni') return makeChladniBuilder(spec)
  throw new Error(`Unknown physics flora engine: ${spec.engine}`)
}
