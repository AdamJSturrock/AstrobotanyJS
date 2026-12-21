// Impossible Physics & Optical Flora Engine for AstrobotanyJS — Hero Edition.
// Five mathematical physics & optics procedural 3D flora generators with 4 distinct seed plans per variant:
//   1. Ferrofluid / Magnetic-Field Flora (`ferrofluid`) — dipole flux arcs r = R sin^2(theta) & liquid-chrome Rosensweig spikes
//   2. Minimal-Surface & Soap-Film Flora (`minimal`)   — Enneper surfaces, hyperbolic catenoids, Scherk/gyroid saddles & Plateau foam
//   3. Lichtenberg Lightning Flora (`lichtenberg`)     — charred fulgurite bark crust split by incandescent plasma veins & corona tips
//   4. Fresnel / Crystal-Lens Altars (`lens`)          — dark patinated bronze armatures, stepped Fresnel crystal rings & caustic beams
//   5. Cymatic Chladni-Plate Blooms (`chladni`)        — standing-wave cos(nx)cos(my)-cos(mx)cos(ny) golden nodal ridges & tuning forks
//
// Zero-tear & zero-floating invariants:
//   - Every load-bearing strut, arch, tripod, bolt, and surface uses a continuous height-based sway field
//     `bind(flexAt(p[1], H, sway), 0)` with skin `m.root(p, UP, false)` and `m.flex(0)`, locking every multi-point junction.
//   - Free cantilevered tips (ferrofluid spikes, corona rays, tuning-fork tines) start strictly at `along = 0` on their parent anchor.
//   - Every sub-part connects directly via shared anchor vertices down to grounded mineral footings (`minY <= 0.01 * H`) with 0 floating islands.
import {
  add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU,
} from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, outline, surface } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const flexAt = (y, H, maxFlex = 0.24) => clamp(y / Math.max(H, 1e-4), 0, 1) * maxFlex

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

/** Smooth 3D S-curved or leaning stalk from p0 to p1 with organic bow and optional twist. */
function makeCurve(p0, p1, segs, bowVec = [0, 0, 0], sVec = [0, 0, 0]) {
  const pts = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const b = Math.sin(Math.PI * t)
    const s = Math.sin(TAU * t) * (1 - t * 0.35)
    const q = lerp(p0, p1, t)
    pts.push([
      q[0] + bowVec[0] * b + sVec[0] * s,
      Math.max(i === 0 ? Math.min(p0[1], 0) : 0.002, q[1] + bowVec[1] * b + sVec[1] * s),
      q[2] + bowVec[2] * b + sVec[2] * s,
    ])
  }
  return pts
}

/**
 * Zero-tear world-space tube supporting solid, thin, and true translucent glass (`glass: true`),
 * optional polygonal facets (`facets`), cross-section fluting (`section`), and exact per-vertex skin rooting.
 */
function drawRod(m, rawPts, {
  radius, sides = 8, facets = 0, section = null, glass = false, thin = false,
  cap = 'round', capStart = false, H = 1, sway = 0.22, paint,
} = {}) {
  const pts = cleanPath(rawPts)
  const fs = frames(pts)
  const R = fs.map(f => Math.max(1e-5, typeof radius === 'function' ? radius(f.t) : radius))
  const rows = []
  if (capStart) {
    const s0 = fs[0], r0 = R[0]
    if (r0 > 1e-5) {
      for (const [d, k] of [[-1, 0], [-0.82, 0.55], [-0.45, 0.88]]) {
        rows.push({ f: { ...s0, o: mad(s0.o, s0.y, r0 * d) }, r: r0 * k, t: 0 })
      }
    }
  }
  for (let i = 0; i < fs.length; i++) rows.push({ f: fs[i], r: R[i], t: fs[i].t })
  if (cap === 'round') {
    const e = fs[fs.length - 1], r = R[R.length - 1]
    if (r > 1e-5) {
      for (const [d, k] of [[0.5, 0.84], [0.88, 0.45], [1, 0]]) {
        rows.push({ f: { ...e, o: mad(e.o, e.y, r * d) }, r: r * k, t: 1 })
      }
    }
  } else if (cap === 'point') {
    const e = fs[fs.length - 1], r = R[R.length - 1]
    rows.push({ f: { ...e, o: mad(e.o, e.y, r * 1.9) }, r: 0, t: 1 })
  }
  const nv = rows.length - 1
  const ring = facets >= 3 ? outline(sides, 0, facets) : null
  const cols = ring ? ring.cols : sides

  m.at()
  surface(m, cols, nv, (u, v) => {
    const row = rows[Math.min(nv, Math.round(v * nv))]
    const { f, r, t } = row
    let cx, cz
    if (ring) {
      const [rx, rz, a] = ring.at(Math.round(u * cols), 0)
      const k = r * (section ? section(a, t) : 1)
      cx = rx * k; cz = rz * k
    } else {
      const a = u * TAU
      const k = r * (section ? section(a, t) : 1)
      cx = Math.cos(a) * k; cz = Math.sin(a) * k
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
function drawSphere(m, center, rx, ry, rz, nu, nv, { H = 1, sway = 0.22, glass = false, thin = false, axis = UP, paint } = {}) {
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
 * Cantilevered liquid-chrome Rosensweig spike or plasma corona ray anchored at `base` along `dir`.
 * Ring 0 sits EXACTLY at `base` (0.000 vertex contact) and `flex` starts strictly at `along = 0`.
 */
function drawSpike(m, base, dir, lenS, rBase, {
  sides = 6, segs = 4, power = 1.65, H = 1, sway = 0.22,
  flexAmp = 0, phase = 0, glass = false, paint,
} = {}) {
  const f = frame(base, dir)
  m.at()
  surface(m, sides, segs, (u, v) => {
    const a = u * TAU
    const r = v === 0 ? 0 : rBase * Math.pow(Math.max(0, 1 - v), power) * (v < 0.22 ? 1.12 : 1)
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

/**
 * Sculpted ribbed botanical calyx/sword leaf for organic physics species (Enneper, soap clusters, Chladni).
 * Thin double-sided curved leaf with dark-to-light gradient, midrib crease, `ctx.mark()`, and ZERO washout glow.
 */
function drawBotanicalLeaf(ctx, m, base, dir, L, W, { H = 1, sway = 0.22, arch = 0.26, phase = 0 } = {}) {
  const { pal } = ctx
  const f = frame(base, dir, UP)
  const nu = 6, nv = ctx.k(8, 5)
  const darkBase = scaleC(mixc(pal.base, pal.stem, 0.5), 0.52)
  const leafMid = mixc(pal.stem, pal.top, 0.45)
  m.at()
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.72 * (1 - 0.18 * v)
    const lx = s * W * 0.5 * env
    const ly = v * L
    const cup = (1 - s * s) * W * 0.12 * env - Math.abs(s) * W * 0.04 * env
    const lz = -v * v * L * arch + cup
    return [
      f.o[0] + f.x[0] * lx + f.y[0] * ly + f.z[0] * lz,
      f.o[1] + f.x[1] * lx + f.y[1] * ly + f.z[1] * lz,
      f.o[2] + f.x[2] * lx + f.y[2] * ly + f.z[2] * lz,
    ]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const edge = Math.abs(u - 0.5) * 2
      const rib = Math.exp(-(((u - 0.5) * 14) ** 2))
      const col = mixc(darkBase, mixc(leafMid, pal.rim, edge * 0.35 + rib * 0.22), smooth(0.05, 0.95, v))
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(L * 0.04, smooth(0.2, 1, v), phase)
        .skin(0.32, 0.52, 0.12)
        .ink(ctx.mark(col, p, v), ctx.ground(p) * (0.48 + 0.52 * v))
        .glow()
    },
  })
}

/**
 * Morphology-matched dark grounded anchor (NEVER `ROOTS.web`!):
 *   'obsidian'  — craggy sculpted volcanic basalt caldera mound + fluted dark ridges
 *   'claws'     — curved dark metallic/mineral anchor talons gripping the earth + sprawl roots
 *   'corm'      — stepped faceted hexagonal obsidian/bronze plinth
 *   'sprawl'    — gnarled dark `ROOTS.sprawl` + basal collar
 *   'buttress'  — sculpted dark `ROOTS.buttress` fins
 */
function drawPhysicsBase(ctx, m, H, R, style = 'obsidian', origins = [[0, 0, 0]], sway = 0.2) {
  const { pal, rng } = ctx
  const darkRock = scaleC(mixc(pal.base, [0.05, 0.055, 0.07], 0.65), 0.72)
  const midRock = scaleC(mixc(pal.base, pal.stem, 0.45), 0.78)
  const seed = rng.range(0, 40)

  if (style === 'obsidian' || style === 'corm') {
    const isCorm = style === 'corm'
    const nu = isCorm ? 12 : ctx.k(24, 14)
    const nv = isCorm ? 6 : ctx.k(10, 6)
    const hMound = H * (isCorm ? 0.085 : 0.105)
    for (const o of origins) {
      m.at()
      // NOTE: flip: true ensures cross(dv, du) points UPWARD (+Y) on radial surfaces!
      surface(m, nu, nv, (u, v) => {
        const a = u * TAU
        const lobe = isCorm
          ? 1 + 0.06 * Math.cos(a * 6)
          : 1 + 0.16 * fbm(Math.cos(a) * 1.8 + seed, Math.sin(a) * 1.8, o[0] * 3, 3) + 0.08 * Math.cos(a * 5 + seed)
        const rad = R * v * lobe
        const step = isCorm
          ? (v < 0.42 ? 1.0 : v < 0.76 ? 0.68 : mix(0.68, 0, (v - 0.76) / 0.24))
          : Math.pow(Math.max(0, 1 - v * v), 0.85)
        const crag = isCorm ? 0 : 0.22 * fbm(Math.cos(a) * 3 * v + seed, v * 4, Math.sin(a) * 3 * v, 3) * (1 - v)
        const y = Math.max(-H * 0.012, o[1] + hMound * (step + crag) * (1 - smooth(0.92, 1, v)) - smooth(0.92, 1, v) * H * 0.01)
        return [o[0] + Math.cos(a) * rad, y, o[2] + Math.sin(a) * rad]
      }, {
        loop: true, flip: true,
        paint: (u, v, p, n) => {
          const up = clamp(dot(n, UP) * 0.5 + 0.5)
          const [c1, c2] = cells(p[0] * 14 / H + seed, p[1] * 14 / H, p[2] * 14 / H)
          const crack = smooth(0.06, 0.22, c2 - c1)
          const col = mixc(darkRock, midRock, 0.18 + 0.45 * up * crack)
          m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
            .skin(0.12, isCorm ? 0.78 : 0.62, isCorm ? 0.32 : 0.15)
            .ink(ctx.mark(col, p, v), ctx.ground(p) * (0.45 + 0.55 * crack * (0.45 + 0.55 * up)))
            .glow()
        },
      })
    }
    if (!isCorm && origins.length === 1) {
      const sk = {
        limbs: [{
          nodes: [
            { p: [origins[0][0], 0, origins[0][2]], r: R * 0.55, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
            { p: [origins[0][0], H * 0.14, origins[0][2]], r: R * 0.28, t: 0.16, flex: 0.05, phase: 0, len: H * 0.14, u: 1 },
          ],
          depth: 0, dir: UP,
        }],
        tips: [], height: H, length: H,
      }
      ROOTS.buttress(ctx.fork('roots'), m.at().flex(0).glow(), sk)
      m.at().flex(0).glow()
    }
    return
  }

  if (style === 'claws') {
    for (const o of origins) {
      const claws = rng.int(4, 6)
      const a0 = rng.range(0, TAU)
      // Central dark collar hub grounded at y = -0.01 * H
      drawRod(m, [[o[0], -H * 0.012, o[2]], [o[0], H * 0.04, o[2]], [o[0], H * 0.085, o[2]]], {
        radius: t => R * mix(0.42, 0.22, t), sides: ctx.sides(8), facets: 6, H, sway, cap: 'round',
        paint: (t, a, p, n) => {
          const sh = clamp(dot(n, UP) * 0.5 + 0.5)
          m.skin(0.1, 0.85, 0.35).ink(ctx.mark(mixc(darkRock, midRock, 0.2 + 0.5 * sh), p, t), ctx.ground(p) * (0.5 + 0.5 * t)).glow()
        },
      })
      for (let i = 0; i < claws; i++) {
        const a = a0 + (i / claws) * TAU + rng.range(-0.22, 0.22)
        const reach = R * rng.range(1.05, 1.48)
        const archH = H * rng.range(0.055, 0.115)
        const pts = [
          [o[0], H * 0.072, o[2]],
          [o[0] + Math.cos(a) * reach * 0.42, archH, o[2] + Math.sin(a) * reach * 0.42],
          [o[0] + Math.cos(a) * reach * 0.82, archH * 0.45, o[2] + Math.sin(a) * reach * 0.82],
          [o[0] + Math.cos(a) * reach, -H * 0.012, o[2] + Math.sin(a) * reach],
        ]
        drawRod(m, pts, {
          radius: t => R * mix(0.18, 0.06, t), sides: 6, facets: 6, H, sway, cap: 'point',
          paint: (t, ang, p, n) => {
            const sh = clamp(dot(n, UP) * 0.5 + 0.5)
            m.skin(0.1, 0.88, 0.4).ink(ctx.mark(mixc(darkRock, midRock, 0.2 + 0.55 * sh), p, t), ctx.ground(p) * (0.45 + 0.55 * (1 - t * 0.3))).glow()
          },
        })
      }
    }
    return
  }

  // 'sprawl' or 'buttress'
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r: Math.max(H * 0.05, R * 0.48), t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.18, o[2]], r: Math.max(H * 0.025, R * 0.24), t: 0.2, flex: 0.06, phase: 0, len: H * 0.18, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  const sk = { limbs, tips: [], height: H, length: H }
  const fn = ROOTS[style] ?? ROOTS.sprawl
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  m.at().flex(0).glow()
}

/** Restrained spectral thin-film interference tint (NO neon blow-out!). */
function filmColor(pal, phase, sat = 0.42) {
  const r = 0.5 + 0.5 * Math.cos(phase * TAU)
  const g = 0.5 + 0.5 * Math.cos(phase * TAU + 2.094)
  const b = 0.5 + 0.5 * Math.cos(phase * TAU + 4.189)
  const base = mixc(pal.disc, pal.rim, 0.5 + 0.5 * Math.sin(phase * TAU * 0.5))
  const spec = [
    mix(pal.disc[0], pal.glow2[0], r) * 0.55 + r * 0.35,
    mix(pal.disc[1], pal.glow2[1], g) * 0.55 + g * 0.35,
    mix(pal.disc[2], pal.glow2[2], b) * 0.55 + b * 0.35,
  ]
  return mixc(base, spec, sat)
}

// ============================================================================
// 1. FERROFLUID / MAGNETIC-FIELD FLORA (`ferrofluid`)
// ============================================================================

/** Deep liquid-chrome ferrofluid material helper: jet-obsidian liquid mercury with razor-sharp specular highlights! */
function paintChrome(ctx, m, p, n, t = 0.5, tipGlow = 0, isNorth = true) {
  const { pal, lit } = ctx
  const dark = mixc(scaleC(pal.base, 0.28), [0.015, 0.018, 0.032], 0.72)
  const midTint = mixc(scaleC(pal.stem, 0.48), [0.16, 0.2, 0.28], 0.55)
  const spec = mixc(pal.rim, [0.88, 0.93, 1.0], 0.65)
  const lightDir = norm([0.42, 0.84, 0.34])
  const ndl = clamp(dot(n, lightDir) * 0.5 + 0.5)
  const sharpSpec = Math.pow(ndl, 5.5)
  const fres = Math.pow(1 - Math.abs(dot(n, norm([0.35, 0.65, 0.68]))), 2.8)
  const grain = 0.5 + 0.5 * fbm(p[0] * 18 / ctx.height, p[1] * 18 / ctx.height, p[2] * 18 / ctx.height, 2)
  const baseC = mixc(dark, midTint, clamp(0.12 * ndl + 0.22 * fres + 0.08 * grain))
  const col = mixc(baseC, spec, clamp(0.68 * sharpSpec + 0.32 * fres * ndl))
  m.skin(0.03, 0.99, 0.96).ink(ctx.mark(col, p, t), ctx.ground(p) * (0.38 + 0.62 * ndl))
  if (tipGlow > 0.01) m.glow(isNorth ? pal.glow2 : pal.glow, tipGlow * lit)
  else m.glow()
}

/**
 * Draw a sweeping liquid-chrome magnetic dipole field loop r = R * sin^2(theta) studded with
 * dense sharp Rosensweig spike clusters. Supports twist/skew so loops aren't rigid symmetric ovals!
 */
function drawDipoleLoop(ctx, m, pS, pN, azDir, loopR, H, sway, opts = {}) {
  const { rng } = ctx
  const mid = lerp(pS, pN, 0.5)
  const axis = norm(sub(pN, pS))
  const side = norm(cross(axis, azDir))
  const halfL = dist(pS, pN) * 0.5
  const skew = opts.skew ?? 0
  const twist = opts.twist ?? 0
  const segs = ctx.k(20, 11)
  const pts = []
  const dirs = []
  for (let i = 0; i <= segs; i++) {
    const s = i / segs
    const th = s * Math.PI
    const st = Math.sin(th), ct = Math.cos(th)
    const rDip = loopR * st * st * (1 + skew * (s - 0.5))
    const rho = rDip * st
    const axial = halfL * ct + rDip * 0.22 * ct
    const twA = twist * (s - 0.5)
    const radDir = add(mul(azDir, Math.cos(twA)), mul(side, Math.sin(twA)))
    const pt = add(add(mid, mul(axis, axial)), mul(radDir, rho))
    pts.push(pt)
    const outN = norm(add(mul(radDir, 0.86), mul(axis, 0.26 * ct)))
    dirs.push({ pt, outN, st, s })
  }

  const rArc = (opts.arcR ?? 0.016) * H
  const arcSides = ctx.sides(8)
  const cleanPts = cleanPath(pts)
  const arcFrames = frames(cleanPts)

  drawRod(m, cleanPts, {
    radius: t => rArc * (0.68 + 0.62 * Math.sin(t * Math.PI)),
    sides: arcSides, H, sway, cap: 'none',
    paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
  })

  // Dense sharp Rosensweig ferrofluid spikes snapped to EXACT ring vertices of the dipole arc!
  const spikeCount = Math.max(5, ctx.k(opts.spikes ?? 11, 5))
  const spikeLen = (opts.spikeLen ?? 0.095) * H
  const spSides = ctx.sides(6)
  for (let k = 0; k < spikeCount; k++) {
    const f = mix(0.14, 0.86, (k + 0.5) / spikeCount)
    const idx = Math.min(arcFrames.length - 2, Math.max(1, Math.round(f * (arcFrames.length - 1))))
    const rf = arcFrames[idx]
    const dirInfo = dirs[Math.min(dirs.length - 1, Math.round(rf.t * (dirs.length - 1)))]
    const { outN, st } = dirInfo
    const amp = Math.pow(st, 0.95) * rng.range(0.75, 1.32)
    const L = spikeLen * amp
    const rLocal = rArc * (0.68 + 0.62 * Math.sin(rf.t * Math.PI))
    let bestDot = -2, base = rf.o
    for (let s = 0; s < arcSides; s++) {
      const a = (s / arcSides) * TAU
      const vDir = add(mul(rf.x, Math.cos(a)), mul(rf.z, Math.sin(a)))
      const d = dot(vDir, outN)
      if (d > bestDot) { bestDot = d; base = mad(rf.o, vDir, rLocal) }
    }
    drawSpike(m, base, outN, L, rLocal * 1.22, {
      sides: spSides, segs: 4, power: 1.7, H, sway,
      flexAmp: L * 0.006, phase: (k * 0.19) % 1,
      paint: (u, v, p, n) => paintChrome(ctx, m, p, n, v, smooth(0.8, 1, v) * 0.45, k % 2 === 0),
    })
  }
}

/**
 * Sculpted dark obsidian/liquid-chrome ferrofluid caldera pool at `center` (OUTWARD normals via `flip: true`!)
 * studded with dense tiered Rosensweig spikes snapped to exact grid vertices.
 */
function drawFerroPool(ctx, m, center, R, poolH, H, sway, spikeRings = 2) {
  const { rng } = ctx
  const nu = ctx.k(28, 14), nv = ctx.k(12, 6)
  const freq = Math.round(rng.range(5, 9))
  const seed = rng.range(0, 50)

  const evalPool = (u, v) => {
    const a = u * TAU
    const irreg = 1 + 0.14 * fbm(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, center[0] * 2, 2)
    const rad = R * v * irreg
    const dome = Math.pow(Math.cos(v * Math.PI * 0.5), 1.08)
    const ripple = (1 - smooth(0.84, 1, v)) * (0.18 * Math.sin(v * 15) + 0.16 * Math.cos(a * freq) * smooth(0.15, 0.78, v))
    const y = Math.max(-H * 0.01, center[1] + poolH * (dome + ripple * 0.48) * (1 - smooth(0.92, 1, v)) - smooth(0.92, 1, v) * H * 0.008)
    return [center[0] + Math.cos(a) * rad, y, center[2] + Math.sin(a) * rad]
  }

  m.at()
  // CRITICAL: flip: true ensures normals point UPWARD (+Y), eliminating the inverted flat-green pancake bug!
  surface(m, nu, nv, evalPool, {
    loop: true, flip: true,
    paint: (u, v, p, n) => {
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
      paintChrome(ctx, m, p, n, v, 0)
    },
  })

  // Dense tiered Rosensweig ferrofluid spikes snapped to exact pool vertices
  const spSides = ctx.sides(6)
  for (let ring = 0; ring < spikeRings; ring++) {
    const j = Math.max(1, Math.min(nv - 1, Math.round(mix(0.24, 0.8, spikeRings === 1 ? 0.52 : ring / (spikeRings - 1)) * nv)))
    const v = j / nv
    const stride = Math.max(1, Math.round(nu / Math.max(7, Math.round((8 + ring * 5) * ctx.fine))))
    for (let i = 0; i < nu; i += stride) {
      const u = i / nu
      const a = u * TAU
      const base = evalPool(u, v)
      const tilt = v * 0.56 + rng.range(-0.08, 0.1)
      const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
      const L = poolH * mix(1.55, 0.82, v) * rng.range(0.78, 1.32)
      const rb = R * mix(0.11, 0.058, v)
      drawSpike(m, base, dir, L, rb, {
        sides: spSides, segs: 4, power: 1.75, H, sway,
        flexAmp: 0, phase: (u + ring * 0.27) % 1,
        paint: (su, sv, p, n) => paintChrome(ctx, m, p, n, sv, smooth(0.84, 1, sv) * 0.35, ring % 2 === 0),
      })
    }
  }
  return evalPool
}

/**
 * Compact dark-metallic magnetic pole core with crisp equatorial glowing plasma spark collar
 * (replaces the giant blown-out neon lollipop sphere!).
 */
function drawPoleCore(ctx, m, center, R, H, sway, isNorth = true, axis = UP) {
  const { pal, lit } = ctx
  const gCol = isNorth ? pal.glow2 : pal.glow
  // Dark metallic core orb with razor-narrow incandescent equatorial polarity band!
  drawSphere(m, center, R, R * 0.92, R, ctx.k(16, 8), ctx.k(10, 6), {
    H, sway, axis,
    paint: (u, v, p, n) => {
      const eq = Math.exp(-(((v - 0.5) * 9.5) ** 2))
      if (eq > 0.28) {
        m.skin(0.55, 0.98, 0.75).ink(mixc(pal.tip, gCol, 0.55), 1).glow(gCol, eq * 0.92 * lit)
      } else {
        paintChrome(ctx, m, p, n, v, eq * 0.4, isNorth)
      }
    },
  })
}

export function makeFerrofluidBuilder(spec) {
  return (ctx, m) => {
    const { rng, height: H, g } = ctx
    const variant = spec.variant ?? 'spire'
    const sway = spec.sway ?? 0.22
    const spreadK = g.spread ? mix(0.82, 1.24, g.spread) : 1

    if (variant === 'spire') {
      const plan = ctx.once('plan', r => r.weighted({ fountain: 3, twinpole: 3, coral: 3, monolith: 2 }))
      const yaw = rng.range(0, TAU)
      const leanDir = [Math.cos(yaw), 0, Math.sin(yaw)]
      const sideDir = [-Math.sin(yaw), 0, Math.cos(yaw)]

      if (plan === 'fountain') {
        // Sweeping asymmetric S-bend ferrofluid fountain erupting from a jagged obsidian caldera
        const poolR = H * 0.28 * spreadK
        drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.14, H, sway, 2)
        drawPhysicsBase(ctx, m, H, poolR * 1.12, 'obsidian', [[0, 0, 0]], sway)

        const lean = H * rng.range(0.14, 0.26)
        const pS = add([0, H * 0.2, 0], mul(leanDir, lean * 0.2))
        const pN = add([0, H * 0.86, 0], mul(leanDir, lean))
        const rS = H * 0.056, rN = H * 0.064
        const spinePts = makeCurve([0, -H * 0.01, 0], pN, ctx.k(14, 8), add(mul(leanDir, -lean * 0.35), mul(sideDir, H * 0.06)), mul(sideDir, H * 0.04))
        drawRod(m, spinePts, {
          radius: t => H * (0.048 * (1 - t * 0.55) + 0.014 * Math.sin(t * Math.PI * 3)),
          sides: ctx.sides(10), section: a => 1 + 0.12 * Math.cos(a * 5), H, sway, cap: 'point',
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })
        const sIdx = Math.max(1, Math.round(spinePts.length * 0.24))
        const pSReal = spinePts[sIdx]
        const dirTop = norm(sub(pN, spinePts[spinePts.length - 2]))
        drawPoleCore(ctx, m, pSReal, rS, H, sway, false, UP)
        drawPoleCore(ctx, m, pN, rN, H, sway, true, dirTop)

        // Asymmetric sweeping fountain dipole arcs — longer on the leeward side!
        const loops = Math.max(5, Math.round((spec.loops ?? 8) * ctx.fine))
        for (let i = 0; i < loops; i++) {
          const a = yaw + (i / loops) * TAU + rng.range(-0.18, 0.18)
          const az = [Math.cos(a), 0, Math.sin(a)]
          const bias = 0.72 + 0.55 * clamp(dot(az, leanDir) * 0.5 + 0.5)
          const reach = H * rng.range(0.24, 0.36) * bias * spreadK
          drawDipoleLoop(ctx, m, pSReal, pN, az, reach, H, sway, {
            arcR: 0.013, spikes: 10, spikeLen: 0.095, skew: rng.range(-0.35, 0.45), twist: rng.range(-0.4, 0.4),
          })
        }
        // Jagged ferrofluid crown plume radiating from North pole
        const crestN = rng.int(5, 8)
        for (let k = 0; k < crestN; k++) {
          const ca = (k / crestN) * TAU + yaw
          const tilt = k === 0 ? 0.08 : rng.range(0.32, 0.85)
          const sDir = norm([Math.cos(ca) * Math.sin(tilt), Math.cos(tilt), Math.sin(ca) * Math.sin(tilt)])
          const sBase = mad(pN, sDir, rN * 0.88)
          drawSpike(m, sBase, sDir, H * (k === 0 ? 0.18 : rng.range(0.09, 0.15)), H * 0.022, {
            sides: 6, segs: 4, power: 1.75, H, sway, flexAmp: H * 0.012, phase: k * 0.17,
            paint: (u, v, p, n) => paintChrome(ctx, m, p, n, v, smooth(0.75, 1, v) * 0.65, true),
          })
        }
      } else if (plan === 'twinpole') {
        // Dramatic asymmetric twin-pole dipole spires bridged by skewed cross-pole flux loops!
        const span = H * rng.range(0.18, 0.28) * spreadK
        const oA = mul(leanDir, -span * 0.55), oB = mul(leanDir, span * 0.85)
        drawFerroPool(ctx, m, oA, H * 0.22, H * 0.12, H, sway, 2)
        drawFerroPool(ctx, m, oB, H * 0.17, H * 0.09, H, sway, 1)
        drawPhysicsBase(ctx, m, H, H * 0.2, 'claws', [oA, oB], sway)
        // Grounded dark iron bridge linking both basalt pools
        drawRod(m, [oA, add(lerp(oA, oB, 0.5), [0, H * 0.025, 0]), oB], {
          radius: H * 0.028, sides: 7, H, sway, cap: 'none',
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })

        const pA = add(oA, add([0, H * 0.88, 0], mul(leanDir, -H * 0.06)))
        const pB = add(oB, add([0, H * rng.range(0.52, 0.68), 0], mul(leanDir, H * 0.08)))
        const spineA = makeCurve([oA[0], -H * 0.01, oA[2]], pA, 10, mul(sideDir, H * 0.06))
        const spineB = makeCurve([oB[0], -H * 0.01, oB[2]], pB, 9, mul(sideDir, -H * 0.05))
        drawRod(m, spineA, { radius: t => H * mix(0.048, 0.02, t), sides: ctx.sides(10), section: a => 1 + 0.12 * Math.cos(a * 6), H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })
        drawRod(m, spineB, { radius: t => H * mix(0.038, 0.018, t), sides: ctx.sides(8), H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })

        drawPoleCore(ctx, m, pA, H * 0.062, H, sway, true, UP)
        drawPoleCore(ctx, m, pB, H * 0.052, H, sway, false, UP)

        // Sweeping asymmetric cross-pole flux loops leaping from tall North spire to companion South spire!
        const bridges = Math.max(4, Math.round(6 * ctx.fine))
        for (let i = 0; i < bridges; i++) {
          const tiltA = mix(-1.15, 1.15, bridges === 1 ? 0.5 : i / (bridges - 1))
          const az = norm(add(mul(UP, Math.cos(tiltA)), mul(sideDir, Math.sin(tiltA))))
          drawDipoleLoop(ctx, m, pB, pA, az, H * rng.range(0.24, 0.36), H, sway, {
            arcR: 0.013, spikes: 9, spikeLen: 0.085, skew: rng.range(-0.25, 0.35),
          })
        }
        // Local dipole curls around tall spire
        for (let i = 0; i < 3; i++) {
          const a = yaw + Math.PI + (i - 1) * 0.85
          drawDipoleLoop(ctx, m, spineA[3], pA, [Math.cos(a), 0, Math.sin(a)], H * 0.24, H, sway, {
            arcR: 0.011, spikes: 7, spikeLen: 0.075,
          })
        }
      } else if (plan === 'coral') {
        // Gnarled branching magnetic-field coral: iron limbs forking asymmetrically with bristling urchin-spike heads!
        const poolR = H * 0.24 * spreadK
        drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.11, H, sway, 1)
        drawPhysicsBase(ctx, m, H, poolR * 1.15, 'claws', [[0, 0, 0]], sway)

        const trunkTop = add([0, H * 0.38, 0], mul(leanDir, H * rng.range(0.05, 0.14)))
        drawRod(m, makeCurve([0, -H * 0.01, 0], trunkTop, 8, mul(sideDir, H * 0.05)), {
          radius: t => H * mix(0.058, 0.032, t), sides: ctx.sides(10), section: a => 1 + 0.15 * Math.cos(a * 5), H, sway,
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })
        const arms = rng.int(4, 6)
        for (let i = 0; i < arms; i++) {
          const a = yaw + (i / arms) * TAU + rng.range(-0.28, 0.28)
          const tilt = rng.range(0.28, 0.78)
          const L = H * rng.range(0.36, 0.62)
          const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
          const endP = mad(trunkTop, dir, L)
          const midBow = add(mul(UP, H * rng.range(-0.04, 0.08)), mul([-Math.sin(a), 0, Math.cos(a)], H * rng.range(-0.06, 0.06)))
          const armPts = makeCurve(trunkTop, endP, 8, midBow)
          drawRod(m, armPts, {
            radius: t => H * mix(0.028, 0.013, t), sides: 7, H, sway,
            paint: (t, ang, p, n) => paintChrome(ctx, m, p, n, t, 0),
          })
          const rPole = H * rng.range(0.038, 0.052)
          drawPoleCore(ctx, m, endP, rPole, H, sway, i % 2 === 0, dir)
          // Dense urchin cluster of sharp ferrofluid spikes + 2 local dipole loops per bough
          const f = frame(endP, dir)
          for (let k = 0; k < 2; k++) {
            const la = a + (k === 0 ? 0.65 : -0.65)
            const az = norm(add(mul(f.x, Math.cos(la)), mul(f.z, Math.sin(la))))
            drawDipoleLoop(ctx, m, armPts[3], endP, az, L * 0.36, H, sway, { arcR: 0.01, spikes: 6, spikeLen: 0.07 })
          }
          for (let s = 0; s < 7; s++) {
            const sa = s * GOLDEN + i
            const el = rng.range(-0.1, 0.88)
            const cp = Math.sqrt(Math.max(0.05, 1 - el * el))
            const sd = norm(add(add(mul(f.x, Math.cos(sa) * cp), mul(f.z, Math.sin(sa) * cp)), mul(f.y, el)))
            drawSpike(m, mad(endP, sd, rPole * 0.85), sd, H * rng.range(0.08, 0.14), H * 0.018, {
              sides: 5, segs: 3, power: 1.7, H, sway, flexAmp: H * 0.008, phase: (s * 0.19 + i * 0.3) % 1,
              paint: (u, v, p, n) => paintChrome(ctx, m, p, n, v, smooth(0.78, 1, v) * 0.55, i % 2 === 0),
            })
          }
        }
      } else {
        // 'monolith': Twisted helical torque-spire with tight spiral dipole ribbons & tiered Rosensweig collars
        const poolR = H * 0.25 * spreadK
        drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.13, H, sway, 2)
        drawPhysicsBase(ctx, m, H, poolR * 1.05, 'corm', [[0, 0, 0]], sway)

        const topP = add([0, H * 0.94, 0], mul(leanDir, H * rng.range(0.04, 0.12)))
        const spine = makeCurve([0, -H * 0.01, 0], topP, 14, mul(sideDir, H * 0.035))
        drawRod(m, spine, {
          radius: t => H * (0.054 * Math.pow(1 - t * 0.78, 0.8) + 0.012 * Math.sin(t * Math.PI * 5)),
          sides: ctx.sides(12), section: (a, t) => 1 + 0.18 * Math.cos(a * 6 + t * 5), H, sway, cap: 'point',
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })
        drawPoleCore(ctx, m, spine[4], H * 0.054, H, sway, false, UP)
        drawPoleCore(ctx, m, spine[11], H * 0.052, H, sway, true, UP)

        const helices = Math.max(4, Math.round(6 * ctx.fine))
        for (let i = 0; i < helices; i++) {
          const a = yaw + (i / helices) * TAU
          drawDipoleLoop(ctx, m, spine[2], spine[12], [Math.cos(a), 0, Math.sin(a)], H * (0.19 + (i % 2) * 0.09), H, sway, {
            arcR: 0.013, spikes: 12, spikeLen: 0.09, twist: rng.sign() * rng.range(1.1, 1.8),
          })
        }
      }
    } else if (variant === 'bush') {
      const plan = ctx.once('plan', r => r.weighted({ thicket: 3, urchin: 3, candelabra: 3, windswept: 2 }))
      const yaw = rng.range(0, TAU)
      const windDir = [Math.cos(yaw), 0, Math.sin(yaw)]

      if (plan === 'urchin') {
        // Sprawling cluster of 3-5 overlapping bristling ferrofluid caldera domes bridged by leaping flux arcs!
        const count = rng.int(3, 5)
        const centers = [[0, 0, 0]]
        drawFerroPool(ctx, m, [0, 0, 0], H * 0.34, H * 0.24, H, sway, 3)
        for (let i = 1; i < count; i++) {
          const a = yaw + ((i - 1) / (count - 1)) * TAU + rng.range(-0.3, 0.3)
          const d = H * rng.range(0.24, 0.38)
          const c = [Math.cos(a) * d, 0, Math.sin(a) * d]
          centers.push(c)
          drawFerroPool(ctx, m, c, H * rng.range(0.18, 0.25), H * rng.range(0.12, 0.19), H, sway, 2)
          // Low spiked magnetic arc leaping from mother dome to daughter dome
          const p0 = [0, H * 0.22, 0], p1 = [c[0], H * 0.14, c[2]]
          drawRod(m, [[0, 0, 0], c], { radius: H * 0.024, sides: 6, H, sway, cap: 'none', paint: (t, ang, p, n) => paintChrome(ctx, m, p, n, t, 0) })
          drawDipoleLoop(ctx, m, p0, p1, UP, H * rng.range(0.22, 0.34), H, sway, { arcR: 0.013, spikes: 8, spikeLen: 0.08 })
        }
        drawPoleCore(ctx, m, [0, H * 0.26, 0], H * 0.068, H, sway, true, UP)
        drawPhysicsBase(ctx, m, H, H * 0.24, 'obsidian', centers.slice(0, 2), sway)
      } else if (plan === 'candelabra') {
        // Curved candelabra of 4-6 sweeping iron arms each bearing an open spiked dipole blossom
        drawPhysicsBase(ctx, m, H, H * 0.24, 'claws', [[0, 0, 0]], sway)
        drawFerroPool(ctx, m, [0, 0, 0], H * 0.2, H * 0.09, H, sway, 1)
        const hub = [Math.cos(yaw) * H * 0.06, H * 0.28, Math.sin(yaw) * H * 0.06]
        drawRod(m, [[0, -H * 0.01, 0], hub], { radius: t => H * mix(0.056, 0.036, t), sides: 9, H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })
        drawPoleCore(ctx, m, hub, H * 0.058, H, sway, false, UP)

        const arms = rng.int(4, 6)
        for (let i = 0; i < arms; i++) {
          const a = yaw + (i / arms) * TAU + rng.range(-0.22, 0.22)
          const rOut = H * rng.range(0.28, 0.44) * spreadK
          const yTop = H * rng.range(0.62, 0.92)
          const tip = [Math.cos(a) * rOut, yTop, Math.sin(a) * rOut]
          const bow = [Math.cos(a) * rOut * 0.45, -H * 0.14, Math.sin(a) * rOut * 0.45]
          const pts = makeCurve(hub, tip, 9, bow)
          drawRod(m, pts, { radius: t => H * mix(0.028, 0.015, t), sides: 7, H, sway, paint: (t, ang, p, n) => paintChrome(ctx, m, p, n, t, 0) })
          drawPoleCore(ctx, m, tip, H * 0.046, H, sway, true, UP)
          const f = frame(tip, UP)
          for (let k = 0; k < 3; k++) {
            const la = a + (k / 3) * TAU
            const az = add(mul(f.x, Math.cos(la)), mul(f.z, Math.sin(la)))
            drawDipoleLoop(ctx, m, pts[5], tip, az, H * rng.range(0.14, 0.22), H, sway, { arcR: 0.01, spikes: 6, spikeLen: 0.065 })
          }
        }
      } else {
        // 'thicket' or 'windswept': Multi-pole irregular ferrofluid bush with strong lean/asymmetry
        const isWind = plan === 'windswept'
        const poolR = H * 0.26 * spreadK
        drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.12, H, sway, 2)
        drawPhysicsBase(ctx, m, H, poolR * 1.1, isWind ? 'sprawl' : 'obsidian', [[0, 0, 0]], sway)

        const poles = rng.int(4, 6)
        for (let b = 0; b < poles; b++) {
          const a = yaw + (b / poles) * TAU + rng.range(-0.3, 0.3)
          const tilt = isWind ? rng.range(0.18, 0.48) : rng.range(0.28, 0.68)
          const baseDir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
          const dir = isWind ? norm(add(baseDir, mul(windDir, 0.72))) : baseDir
          const L = H * rng.range(0.54, 0.94)
          const p0 = [Math.cos(a) * poolR * 0.28, 0, Math.sin(a) * poolR * 0.28]
          const pN = mad(p0, dir, L)
          const pts = makeCurve(p0, pN, 9, isWind ? mul(windDir, H * 0.09) : [0, H * 0.04, 0])
          drawRod(m, pts, {
            radius: t => H * mix(0.032, 0.015, t), sides: 8, H, sway,
            paint: (t, ang, p, n) => paintChrome(ctx, m, p, n, t, 0),
          })
          const pS = pts[3]
          drawPoleCore(ctx, m, pS, H * 0.04, H, sway, false, dir)
          drawPoleCore(ctx, m, pN, H * 0.05, H, sway, true, dir)
          const f = frame(pS, dir)
          const loops = Math.max(3, Math.round(4 * ctx.fine))
          for (let k = 0; k < loops; k++) {
            const la = (k / loops) * TAU + b * 0.7
            const az = norm(add(mul(f.x, Math.cos(la)), mul(f.z, Math.sin(la))))
            drawDipoleLoop(ctx, m, pS, pN, az, L * rng.range(0.26, 0.38), H, sway, {
              arcR: 0.011, spikes: 7, spikeLen: 0.072, skew: isWind ? 0.35 : 0,
            })
          }
        }
      }
    } else if (variant === 'crown') {
      const plan = ctx.once('plan', r => r.weighted({ caldera: 3, diadem: 3, geyser: 3, twinring: 2 }))
      const yaw = rng.range(0, TAU)

      if (plan === 'diadem') {
        // Sculpted tiered dark-chrome iron lotus crown of curved ferrofluid blades!
        const poolR = H * 0.44 * spreadK
        drawFerroPool(ctx, m, [0, 0, 0], poolR, H * 0.22, H, sway, 2)
        drawPhysicsBase(ctx, m, H, poolR * 1.05, 'corm', [[0, 0, 0]], sway)
        const tiers = 3
        for (let ti = 0; ti < tiers; ti++) {
          const n = 7 + ti * 3
          const rRing = poolR * mix(0.32, 0.84, ti / (tiers - 1))
          const bladeH = H * mix(0.86, 0.48, ti / (tiers - 1))
          for (let i = 0; i < n; i++) {
            const a = yaw + (i / n) * TAU + ti * 0.4
            const base = [Math.cos(a) * rRing, H * 0.08 * (1 - ti * 0.25), Math.sin(a) * rRing]
            const tip = [Math.cos(a) * (rRing + H * (0.06 + ti * 0.08)), bladeH, Math.sin(a) * (rRing + H * (0.06 + ti * 0.08))]
            const bow = [Math.cos(a) * H * 0.06, -H * 0.04, Math.sin(a) * H * 0.06]
            drawRod(m, makeCurve(base, tip, 7, bow), {
              radius: t => H * mix(0.036 - ti * 0.006, 0.002, t ** 1.3), sides: 6, H, sway, cap: 'point',
              paint: (t, ang, p, nrm) => paintChrome(ctx, m, p, nrm, t, smooth(0.82, 1, t) * 0.5, ti === 0),
            })
          }
        }
        drawPoleCore(ctx, m, [0, H * 0.28, 0], H * 0.09, H, sway, true, UP)
      } else if (plan === 'twinring') {
        // Overlapping mother & daughter volcanic ferrofluid basins linked by spiked magnetic bridge arcs!
        const off = [Math.cos(yaw) * H * 0.36, 0, Math.sin(yaw) * H * 0.36]
        const evalA = drawFerroPool(ctx, m, [0, 0, 0], H * 0.42, H * 0.28, H, sway, 3)
        const evalB = drawFerroPool(ctx, m, off, H * 0.28, H * 0.19, H, sway, 2)
        drawPhysicsBase(ctx, m, H, H * 0.32, 'obsidian', [[0, 0, 0], off], sway)
        const cA = [0, H * 0.38, 0], cB = [off[0], H * 0.28, off[2]]
        drawRod(m, [[0, 0, 0], cA], { radius: t => H * mix(0.07, 0.035, t), sides: 8, H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })
        drawRod(m, [off, cB], { radius: t => H * mix(0.05, 0.025, t), sides: 8, H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })
        drawPoleCore(ctx, m, cA, H * 0.085, H, sway, true, UP)
        drawPoleCore(ctx, m, cB, H * 0.062, H, sway, false, UP)
        for (let i = 0; i < 5; i++) {
          const a = yaw + (i / 5) * TAU
          drawDipoleLoop(ctx, m, evalA(i / 5, 0.8), cA, norm([Math.cos(a) * 0.45, 0.9, Math.sin(a) * 0.45]), H * 0.26, H, sway, { arcR: 0.014, spikes: 7, spikeLen: 0.085 })
        }
        for (let k = -1; k <= 1; k++) {
          const az = norm([Math.cos(yaw + Math.PI * 0.5) * k * 0.6, 0.92, Math.sin(yaw + Math.PI * 0.5) * k * 0.6])
          drawDipoleLoop(ctx, m, cA, cB, az, H * 0.3, H, sway, { arcR: 0.015, spikes: 8, spikeLen: 0.08 })
        }
        void evalB
      } else {
        // 'caldera' or 'geyser'
        const isGeyser = plan === 'geyser'
        const poolR = H * (isGeyser ? 0.36 : 0.52) * spreadK
        const domeH = H * (isGeyser ? 0.44 : 0.3)
        const evalPool = drawFerroPool(ctx, m, [0, 0, 0], poolR, domeH, H, sway, 3)
        drawPhysicsBase(ctx, m, H, poolR * 0.9, isGeyser ? 'claws' : 'obsidian', [[0, 0, 0]], sway)

        const offset = isGeyser ? [Math.cos(yaw) * H * 0.08, 0, Math.sin(yaw) * H * 0.08] : [0, 0, 0]
        const coreP = [offset[0], domeH * (isGeyser ? 1.55 : 1.28), offset[2]]
        const rCore = H * (isGeyser ? 0.08 : 0.1)
        drawRod(m, [[0, 0, 0], [offset[0] * 0.5, domeH, offset[2] * 0.5], coreP], {
          radius: t => H * mix(0.08, 0.032, t), sides: ctx.sides(10), H, sway,
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })
        drawPoleCore(ctx, m, coreP, rCore, H, sway, true, UP)

        const nu = ctx.k(28, 14)
        const stride = Math.max(1, Math.round(nu / Math.max(6, Math.round((spec.loops ?? 8) * ctx.fine))))
        for (let i = 0; i < nu; i += stride) {
          const u = i / nu, a = u * TAU
          const rimP = evalPool(u, 0.84)
          const az = norm([Math.cos(a) * 0.45, 0.9, Math.sin(a) * 0.45])
          drawDipoleLoop(ctx, m, rimP, coreP, az, H * rng.range(0.24, 0.36), H, sway, {
            arcR: 0.014, spikes: 7, spikeLen: 0.09, twist: isGeyser ? 0.65 : 0,
          })
        }
      }
    } else {
      // 'arch': 4 dramatic seed plans ('cathedral', 'triarch', 'cantilever', 'ribbonbridge')
      const plan = ctx.once('plan', r => r.weighted({ cathedral: 3, triarch: 3, cantilever: 3, ribbonbridge: 2 }))
      const yaw = rng.range(0, TAU)
      const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
      const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]

      if (plan === 'triarch') {
        // Three-pillar tripod magnetic sanctuary with 3 intersecting overhead dipole arches!
        const rad = H * 0.34 * spreadK
        const feet = [], tops = []
        const keystone = [0, H * 0.86, 0]
        for (let i = 0; i < 3; i++) {
          const a = yaw + (i / 3) * TAU + rng.range(-0.15, 0.15)
          const f0 = [Math.cos(a) * rad, 0, Math.sin(a) * rad]
          const t0 = [Math.cos(a) * rad * 0.72, H * rng.range(0.46, 0.64), Math.sin(a) * rad * 0.72]
          feet.push(f0); tops.push(t0)
          drawFerroPool(ctx, m, f0, H * 0.17, H * 0.09, H, sway, 1)
          drawRod(m, makeCurve([f0[0], -H * 0.01, f0[2]], t0, 7, [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04]), {
            radius: t => H * mix(0.052, 0.026, t), sides: 8, H, sway, paint: (t, ang, p, n) => paintChrome(ctx, m, p, n, t, 0),
          })
          drawPoleCore(ctx, m, t0, H * 0.058, H, sway, i === 0, UP)
          // Connect pillar tops up to keystone via sweeping dipole arcs!
          for (const sideS of [-0.55, 0, 0.55]) {
            const az = norm(add(mul(UP, 0.85), mul([-Math.sin(a), 0, Math.cos(a)], sideS)))
            drawDipoleLoop(ctx, m, t0, keystone, az, H * 0.24, H, sway, { arcR: 0.013, spikes: 7, spikeLen: 0.075 })
          }
        }
        drawPoleCore(ctx, m, keystone, H * 0.07, H, sway, true, UP)
        drawPhysicsBase(ctx, m, H, H * 0.16, 'claws', feet, sway)
        // Ground tie-bars uniting all 3 pools
        for (let i = 0; i < 3; i++) {
          drawRod(m, [feet[i], add(lerp(feet[i], feet[(i + 1) % 3], 0.5), [0, H * 0.018, 0]), feet[(i + 1) % 3]], {
            radius: H * 0.02, sides: 6, H, sway, cap: 'none', paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
          })
        }
      } else if (plan === 'cantilever') {
        // Dramatic sweeping single-sided magnetic hook arch curving far over an offset companion pool!
        const span = H * 0.42 * spreadK
        const pL0 = mul(dirX, -span * 0.45), pR0 = mul(dirX, span * 0.65)
        drawFerroPool(ctx, m, pL0, H * 0.24, H * 0.12, H, sway, 2)
        drawFerroPool(ctx, m, pR0, H * 0.15, H * 0.08, H, sway, 1)
        drawPhysicsBase(ctx, m, H, H * 0.2, 'obsidian', [pL0, pR0], sway)
        drawRod(m, [pL0, lerp(pL0, pR0, 0.5), pR0], { radius: H * 0.026, sides: 7, H, sway, cap: 'none', paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })

        const pHook = add(mul(dirX, span * 0.28), [0, H * 0.88, 0])
        const pLow = add(pR0, [0, H * 0.24, 0])
        const hookSpine = makeCurve([pL0[0], -H * 0.01, pL0[2]], pHook, 12, add(mul(dirX, -H * 0.18), [0, H * 0.16, 0]))
        drawRod(m, hookSpine, {
          radius: t => H * mix(0.064, 0.024, t), sides: 10, section: a => 1 + 0.14 * Math.cos(a * 5), H, sway,
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })
        drawRod(m, [pR0, pLow], { radius: t => H * mix(0.044, 0.026, t), sides: 8, H, sway, paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0) })
        drawPoleCore(ctx, m, pHook, H * 0.068, H, sway, true, UP)
        drawPoleCore(ctx, m, pLow, H * 0.056, H, sway, false, UP)

        for (let i = 0; i < 6; i++) {
          const tiltA = mix(-0.95, 0.95, i / 5)
          const az = norm(add(mul(dirX, Math.cos(tiltA) * 0.72), add(mul(UP, 0.55), mul(dirZ, Math.sin(tiltA)))))
          drawDipoleLoop(ctx, m, pLow, pHook, az, H * rng.range(0.24, 0.38), H, sway, { arcR: 0.013, spikes: 8, spikeLen: 0.085 })
        }
      } else {
        // 'cathedral' (asymmetric tall + squat twin poles) or 'ribbonbridge' (wide sprawling span)
        const isWide = plan === 'ribbonbridge'
        const span = H * (isWide ? 0.44 : 0.36) * spreadK
        const pL0 = mul(dirX, -span), pR0 = mul(dirX, span)
        drawFerroPool(ctx, m, pL0, H * 0.21, H * 0.1, H, sway, 2)
        drawFerroPool(ctx, m, pR0, H * 0.19, H * 0.09, H, sway, 1)
        drawPhysicsBase(ctx, m, H, H * 0.18, isWide ? 'claws' : 'obsidian', [pL0, pR0], sway)
        drawRod(m, [pL0, add(lerp(pL0, pR0, 0.5), [0, H * 0.025, 0]), pR0], {
          radius: t => H * (0.032 - 0.008 * Math.sin(t * Math.PI)), sides: 8, H, sway, cap: 'none',
          paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
        })

        const hL = H * (isWide ? 0.36 : 0.62)
        const hR = H * (isWide ? 0.32 : 0.42)
        const pL = add(mul(dirX, -span * 0.82), [0, hL, 0])
        const pR = add(mul(dirX, span * 0.86), [0, hR, 0])
        for (const [b0, top, north] of [[pL0, pL, true], [pR0, pR, false]]) {
          drawRod(m, makeCurve([b0[0], -H * 0.01, b0[2]], top, 8, mul(dirZ, north ? H * 0.04 : -H * 0.04)), {
            radius: t => H * mix(0.056, 0.028, t), sides: 10, section: a => 1 + 0.12 * Math.cos(a * 6), H, sway,
            paint: (t, a, p, n) => paintChrome(ctx, m, p, n, t, 0),
          })
          drawPoleCore(ctx, m, top, H * 0.064, H, sway, north, UP)
        }
        const arches = Math.max(5, Math.round((spec.loops ?? 7) * ctx.fine))
        for (let i = 0; i < arches; i++) {
          const tiltA = mix(-1.05, 1.05, arches === 1 ? 0.5 : i / (arches - 1))
          const az = norm(add(mul(UP, Math.cos(tiltA)), mul(dirZ, Math.sin(tiltA))))
          const reach = H * (isWide ? 0.38 : 0.46) * (1 - Math.abs(tiltA) * 0.16) * rng.range(0.9, 1.12)
          drawDipoleLoop(ctx, m, pL, pR, az, reach, H, sway, {
            arcR: 0.014, spikes: 9, spikeLen: 0.088, skew: isWide ? 0 : 0.22,
          })
        }
      }
    }
  }
}

// ============================================================================
// 2. MINIMAL-SURFACE & SOAP-FILM FLORA (`minimal`)
// ============================================================================

/** Dark patinated bronze / gunmetal Plateau wireframe paint (ZERO glow!). */
function paintWireFrame(ctx, m, p, n, t = 0.5) {
  const { pal } = ctx
  const darkBronze = scaleC(mixc(pal.base, pal.stem, 0.55), 0.55)
  const specRim = mixc(pal.top, pal.rim, 0.45)
  const sh = clamp(dot(n, norm([0.35, 0.85, 0.35])) * 0.5 + 0.5)
  m.skin(0.08, 0.94, 0.72).ink(ctx.mark(mixc(darkBronze, specRim, 0.15 + 0.52 * sh * sh), p, t), ctx.ground(p) * (0.45 + 0.55 * sh)).glow()
}

/**
 * True generalized Enneper minimal surface (order n = 3 or 4) with delicate thin-film glass,
 * dark patinated bronze Plateau boundary wire, and tiny focal dew pearl!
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
    const y = (2 * Math.pow(r, n) / n) * Math.cos(n * phi) + r * r * 0.2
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
      const fres = 1 - Math.abs(dot(nor, norm([0.3, 0.78, 0.55])))
      const col = filmColor(pal, v * 0.85 + fres * 0.6 + phaseOff, 0.52)
      const rim = smooth(0.8, 1, v)
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.86, 0.99, 0.96).ink(ctx.mark(col, p, v), 0.58 + 0.42 * (0.4 + 0.6 * v))
        .glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.04 + 0.14 * fres * fres + 0.12 * rim) * lit)
    },
  })

  // Dark metallic Plateau wire frame tracing the exact outer boundary r = rMax (crisp silhouette!)
  const rimPts = []
  for (let i = 0; i <= nu; i++) rimPts.push(toW(evalLocal(i / nu, 1)))
  drawRod(m, rimPts, {
    radius: scale * 0.024, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: (t, a, p, nor) => paintWireFrame(ctx, m, p, nor, t),
  })

  // Tiny jewel-like central dew pearl (ONLY focal glow!)
  const pr = scale * 0.095
  drawSphere(m, mad(f.o, f.y, pr), pr, pr, pr, ctx.k(12, 6), ctx.k(8, 5), {
    H, sway, axis: f.y,
    paint: (u, v) => m.skin(0.65, 0.98, 0.92).ink(pal.tip).glow(pal.glow2, (0.68 + 0.26 * v) * lit),
  })
}

export function makeMinimalBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'enneper'
    const sway = spec.sway ?? 0.24

    if (variant === 'enneper') {
      const plan = ctx.once('plan', r => r.weighted({ bouquet: 3, weeping: 3, rosette: 3, candelabra: 2 }))
      const order = spec.order ?? 3
      const yaw = rng.range(0, TAU)
      drawPhysicsBase(ctx, m, H, H * 0.14, plan === 'rosette' ? 'corm' : 'sprawl', [[0, 0, 0]], sway)

      // Basal sculpted dark botanical sword-leaves cradling the stems
      const leafCount = plan === 'rosette' ? rng.int(7, 10) : rng.int(4, 6)
      for (let i = 0; i < leafCount; i++) {
        const a = yaw + (i / leafCount) * TAU + rng.range(-0.2, 0.2)
        const tilt = rng.range(0.55, 1.05)
        const lDir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        drawBotanicalLeaf(ctx, m, [0, H * 0.015, 0], lDir, H * rng.range(0.24, 0.38), H * rng.range(0.06, 0.1), {
          H, sway, arch: 0.32, phase: i * 0.17,
        })
      }

      if (plan === 'weeping') {
        // Sweeping arched weeping stalk hanging cascading Enneper ribbon blossoms like translucent orchids!
        const archDir = [Math.cos(yaw), 0, Math.sin(yaw)]
        const tipEnd = add([0, H * 0.56, 0], mul(archDir, H * 0.42))
        const pts = makeCurve([0, -H * 0.01, 0], tipEnd, ctx.k(16, 10), add([0, H * 0.48, 0], mul(archDir, -H * 0.08)))
        drawRod(m, pts, {
          radius: t => H * mix(0.028, 0.009, t), sides: ctx.sides(8), H, sway,
          paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t),
        })
        const drops = rng.int(3, 5)
        for (let i = 0; i < drops; i++) {
          const idx = Math.min(pts.length - 1, Math.round(mix(0.45, 0.98, i / Math.max(1, drops - 1)) * (pts.length - 1)))
          const anc = pts[idx]
          const pedL = H * mix(0.14, 0.07, i / Math.max(1, drops - 1))
          const blPos = [anc[0], anc[1] - pedL, anc[2]]
          drawRod(m, [anc, blPos], { radius: H * 0.007, sides: 5, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
          const sc = H * mix(0.21, 0.12, i / Math.max(1, drops - 1))
          drawEnneperBlossom(ctx, m, frame(blPos, norm([archDir[0] * 0.35, -0.92, archDir[2] * 0.35])), sc, i === 0 ? order + 1 : order, H, sway, i * 0.29)
        }
      } else if (plan === 'candelabra') {
        // Forking bronze stalk carrying paired staggered opposing Enneper saddles
        const forkP = [Math.cos(yaw) * H * 0.05, H * 0.36, Math.sin(yaw) * H * 0.05]
        drawRod(m, makeCurve([0, -H * 0.01, 0], forkP, 8, [Math.cos(yaw) * H * 0.04, 0, Math.sin(yaw) * H * 0.04]), {
          radius: t => H * mix(0.032, 0.02, t), sides: 8, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t),
        })
        const pairs = rng.int(3, 5)
        for (let i = 0; i < pairs; i++) {
          const a = yaw + (i / pairs) * TAU + rng.range(-0.2, 0.2)
          const rOut = H * rng.range(0.18, 0.34)
          const yTop = H * rng.range(0.56, 0.9)
          const tip = [Math.cos(a) * rOut, yTop, Math.sin(a) * rOut]
          const pts = makeCurve(forkP, tip, 8, [Math.cos(a) * H * 0.08, -H * 0.04, Math.sin(a) * H * 0.08])
          drawRod(m, pts, { radius: t => H * mix(0.018, 0.009, t), sides: 7, H, sway, paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t) })
          const aim = norm([Math.cos(a) * 0.45, 0.88, Math.sin(a) * 0.45])
          drawEnneperBlossom(ctx, m, frame(tip, aim), H * rng.range(0.14, 0.22), i === 0 ? 4 : 3, H, sway, i * 0.27)
        }
      } else {
        // 'bouquet' or 'rosette'
        const isRosette = plan === 'rosette'
        const heads = isRosette ? rng.int(3, 5) : rng.int(3, 5)
        for (let i = 0; i < heads; i++) {
          const isHero = i === 0
          const a = yaw + (i / heads) * TAU + rng.range(-0.24, 0.24)
          const hTop = H * (isRosette ? (isHero ? 0.52 : rng.range(0.28, 0.44)) : (isHero ? 0.88 : rng.range(0.46, 0.74)))
          const reach = H * (isHero ? rng.range(0.05, 0.14) : rng.range(0.2, 0.36))
          const tip = [Math.cos(a) * reach, hTop, Math.sin(a) * reach]
          const pts = makeCurve([0, -H * 0.01, 0], tip, ctx.k(12, 7), [Math.cos(a) * H * 0.07, 0, Math.sin(a) * H * 0.07])
          drawRod(m, pts, {
            radius: t => H * mix(0.026, 0.011, t), sides: ctx.sides(8), H, sway,
            paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t),
          })
          const dir = norm(add(sub(tip, pts[pts.length - 2]), [Math.cos(a) * 0.35, 0.55, Math.sin(a) * 0.35]))
          const sc = H * (isHero ? (isRosette ? 0.28 : 0.25) : rng.range(0.14, 0.21))
          drawEnneperBlossom(ctx, m, frame(tip, dir), sc, isHero ? order + (rng.chance(0.45) ? 1 : 0) : 3, H, sway, i * 0.31)
        }
      }
    } else if (variant === 'catenoid') {
      const plan = ctx.once('plan', r => r.weighted({ chalice: 3, twin: 3, branched: 3, lantern: 2 }))
      const yaw = rng.range(0, TAU)
      const leanDir = [Math.cos(yaw), 0, Math.sin(yaw)]

      /** Helper to draw one hyperbolic catenoid hourglass along arbitrary frame `f` with dark Plateau rings & spiral ribs. */
      const drawOneCatenoid = (f, heightC, waistR, vSpan = 1.32, ribCount = 5, twist = 0.65, phaseOff = 0) => {
        const nu = ctx.k(26, 14), nv = ctx.k(12, 6)
        const yScale = (heightC * 0.5) / vSpan
        const toW = p => [
          f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
          f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
          f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
        ]
        m.at()
        surface(m, nu, nv, (u, v) => {
          const a = u * TAU
          const vv = mix(-vSpan, vSpan, v)
          const r = waistR * Math.cosh(vv)
          return toW([Math.cos(a) * r, heightC * 0.5 + vv * yScale, Math.sin(a) * r])
        }, {
          loop: true, glass: true,
          paint: (u, v, p, n) => {
            const waist = 1 - Math.abs(v * 2 - 1)
            const fres = 1 - Math.abs(dot(n, norm([0.3, 0.7, 0.6])))
            const col = filmColor(pal, v * 1.1 + fres * 0.55 + phaseOff, 0.52)
            m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
              .skin(0.86, 0.99, 0.96).ink(ctx.mark(col, p, v), 0.6 + 0.4 * (1 - waist * 0.4))
              .glow(waist > 0.6 ? pal.glow2 : pal.glow, (0.04 + 0.14 * fres * fres + 0.08 * waist * waist) * lit)
          },
        })
        for (const vv of [-vSpan, vSpan]) {
          const r = waistR * Math.cosh(vv)
          const yy = heightC * 0.5 + vv * yScale
          const ringPts = []
          for (let i = 0; i <= nu; i++) { const a = (i / nu) * TAU; ringPts.push(toW([Math.cos(a) * r, yy, Math.sin(a) * r])) }
          drawRod(m, ringPts, { radius: H * 0.01, sides: 6, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        }
        for (let k = 0; k < ribCount; k++) {
          const ribPts = []
          for (let j = 0; j <= 8; j++) {
            const frac = j / 8, vv = mix(-vSpan, vSpan, frac), a = (k / ribCount) * TAU + frac * twist
            const r = waistR * Math.cosh(vv)
            ribPts.push(toW([Math.cos(a) * r, heightC * 0.5 + vv * yScale, Math.sin(a) * r]))
          }
          drawRod(m, ribPts, { radius: H * 0.009, sides: 5, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        }
        // Radial bronze cradle spokes uniting central filament cleanly to bottom & top Plateau rings (0 floating!)
        for (const vv of [-vSpan, vSpan]) {
          const r = waistR * Math.cosh(vv)
          const yy = heightC * 0.5 + vv * yScale
          const hub = toW([0, yy, 0])
          for (let s = 0; s < 3; s++) {
            const a = (s / 3) * TAU
            drawRod(m, [hub, toW([Math.cos(a) * r, yy, Math.sin(a) * r])], {
              radius: H * 0.0075, sides: 5, H, sway, cap: 'none', paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t),
            })
          }
        }
        // Fine central glowing refraction thread (subdivided so joins.mjs always connects waist & ends!) & jewel waist pearl
        const pBot = f.o, pMid = mad(f.o, f.y, heightC * 0.5), pTop = mad(f.o, f.y, heightC)
        drawRod(m, makeCurve(pBot, pTop, 8), {
          radius: H * 0.007, sides: 5, H, sway, cap: 'none',
          paint: () => m.skin(0.6, 0.98, 0.85).ink(pal.tip).glow(pal.glow2, 0.72 * lit),
        })
        const pr = waistR * 0.34
        drawSphere(m, pMid, pr, pr, pr, 10, 6, { H, sway, axis: f.y, paint: () => m.skin(0.75, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 0.88 * lit) })
        // Connect waist pearl solidly to catenoid glass waist so 0 floating even on tall lanterns!
        for (let s = 0; s < 3; s++) {
          const a = (s / 3) * TAU
          drawRod(m, [pMid, toW([Math.cos(a) * waistR, heightC * 0.5, Math.sin(a) * waistR])], {
            radius: H * 0.0055, sides: 4, H, sway, cap: 'none', paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t),
          })
        }
        return pTop
      }

      if (plan === 'twin') {
        const off = mul(leanDir, H * 0.24)
        const oA = mul(off, -0.55), oB = mul(off, 0.85)
        drawPhysicsBase(ctx, m, H, H * 0.16, 'corm', [oA, oB], sway)
        drawRod(m, [oA, oB], { radius: H * 0.02, sides: 6, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        drawRod(m, [[oA[0], -H * 0.015, oA[2]], [oA[0], H * 0.06, oA[2]]], { radius: H * 0.032, sides: 7, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        drawRod(m, [[oB[0], -H * 0.015, oB[2]], [oB[0], H * 0.06, oB[2]]], { radius: H * 0.028, sides: 7, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        const dirA = norm(add(UP, mul(leanDir, -0.14)))
        const dirB = norm(add(UP, mul(leanDir, 0.24)))
        const t1 = drawOneCatenoid(frame([oA[0], H * 0.06, oA[2]], dirA), H * 0.44, H * 0.095, 1.3, 5, 0.7, 0)
        drawOneCatenoid(frame(t1, norm(add(dirA, mul(leanDir, 0.1)))), H * 0.38, H * 0.072, 1.25, 5, -0.7, 0.35)
        drawOneCatenoid(frame([oB[0], H * 0.06, oB[2]], dirB), H * 0.52, H * 0.088, 1.32, 5, 0.55, 0.6)
      } else if (plan === 'branched') {
        drawPhysicsBase(ctx, m, H, H * 0.18, 'claws', [[0, 0, 0]], sway)
        const forkP = [Math.cos(yaw) * H * 0.05, H * 0.34, Math.sin(yaw) * H * 0.05]
        drawRod(m, [[0, -H * 0.015, 0], forkP], { radius: t => H * mix(0.036, 0.022, t), sides: 8, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        const branches = rng.int(3, 4)
        for (let i = 0; i < branches; i++) {
          const a = yaw + (i / branches) * TAU + rng.range(-0.2, 0.2)
          const tilt = rng.range(0.32, 0.68)
          const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
          const endP = mad(forkP, dir, H * rng.range(0.18, 0.28))
          drawRod(m, [forkP, endP], { radius: H * 0.015, sides: 6, H, sway, paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t) })
          drawOneCatenoid(frame(endP, dir), H * rng.range(0.32, 0.44), H * rng.range(0.065, 0.088), 1.25, 5, 0.6 * (i % 2 ? 1 : -1), i * 0.25)
        }
      } else if (plan === 'lantern') {
        drawPhysicsBase(ctx, m, H, H * 0.26, 'claws', [[0, 0, 0]], sway)
        const dir = norm(add(UP, mul(leanDir, rng.range(0.05, 0.18))))
        drawRod(m, [[0, -H * 0.015, 0], [0, H * 0.12, 0]], { radius: H * 0.042, sides: 8, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        drawOneCatenoid(frame([0, H * 0.12, 0], dir), H * 0.78, H * 0.145, 1.38, 7, 1.15, 0.15)
      } else {
        // 'chalice': Asymmetric leaning 2-3 tier hyperbolic pagoda
        drawPhysicsBase(ctx, m, H, H * 0.22, 'corm', [[0, 0, 0]], sway)
        drawRod(m, [[0, -H * 0.015, 0], [0, H * 0.06, 0]], { radius: H * 0.042, sides: 8, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        const tiers = rng.int(2, 3)
        let cur = [0, H * 0.06, 0]
        const lean = rng.range(0.08, 0.22)
        for (let ti = 0; ti < tiers; ti++) {
          const dir = norm(add(UP, mul(leanDir, lean * (ti % 2 === 0 ? 1 : -0.45))))
          const hT = H * 0.84 / tiers
          const wR = H * mix(0.12, 0.072, ti / Math.max(1, tiers - 1))
          cur = drawOneCatenoid(frame(cur, dir), hT, wR, 1.32, 6, 0.65 * (ti % 2 ? -1 : 1), ti * 0.35)
        }
      }
    } else if (variant === 'gyroid') {
      const plan = ctx.once('plan', r => r.weighted({ helix: 3, fan: 3, arch: 3, cluster: 2 }))
      const yaw = rng.range(0, TAU)
      const leanDir = [Math.cos(yaw), 0, Math.sin(yaw)]

      /** Draw one twisted Scherk/gyroid minimal-surface ribbon along spine path `pts`. */
      const drawGyroidRibbon = (pts, maxW, twistTurns, bladeCount, phaseOff = 0) => {
        const fs = frames(cleanPath(pts))
        const nu = ctx.k(16, 8), nv = fs.length - 1
        drawRod(m, pts, {
          radius: t => H * mix(0.026, 0.01, t), sides: 7, H, sway,
          paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t),
        })
        for (let b = 0; b < bladeCount; b++) {
          const a0 = (b / bladeCount) * TAU + phaseOff * TAU
          const evalPt = (u, v) => {
            const idx = Math.min(nv, Math.round(v * nv))
            const f = fs[idx]
            const s = (u - 0.5) * 2
            const env = Math.sin(Math.PI * clamp(v * 0.92 + 0.04)) ** 0.58
            const ang = a0 + v * TAU * twistTurns
            const r = s * maxW * env
            const sx = clamp(s * 1.15, -1.2, 1.2)
            const gy = Math.sin(v * TAU * 2.2 + b * 2.1) * Math.cos(sx * 1.3) * 0.55
            const off = gy * maxW * 0.32 * env
            const ca = Math.cos(ang), sa = Math.sin(ang)
            const dx = add(mul(f.x, ca), mul(f.z, sa))
            const dz = add(mul(f.x, -sa), mul(f.z, ca))
            return add(add(f.o, mul(dx, r)), mul(dz, off))
          }
          m.at()
          surface(m, nu, nv, evalPt, {
            glass: true,
            paint: (u, v, p, n) => {
              const edge = Math.abs(u * 2 - 1)
              const fres = 1 - Math.abs(dot(n, norm([0.3, 0.75, 0.58])))
              const col = filmColor(pal, v * 1.1 + edge * 0.5 + phaseOff + b * 0.33, 0.54)
              m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
                .skin(0.86, 0.99, 0.96).ink(ctx.mark(col, p, v), 0.58 + 0.42 * edge)
                .glow(edge > 0.78 ? pal.glow2 : pal.glow, (0.04 + 0.14 * fres * fres + 0.12 * smooth(0.8, 1, edge)) * lit)
            },
          })
          for (const uEdge of [0, 1]) {
            const ePts = []
            for (let j = 0; j <= nv; j++) ePts.push(evalPt(uEdge, j / nv))
            drawRod(m, ePts, { radius: H * 0.0075, sides: 5, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
          }
        }
      }

      if (plan === 'arch') {
        const span = H * 0.34
        const pL = mul(leanDir, -span), pR = mul(leanDir, span)
        drawPhysicsBase(ctx, m, H, H * 0.16, 'claws', [pL, pR], sway)
        const pts = makeCurve([pL[0], -H * 0.01, pL[2]], [pR[0], -H * 0.01, pR[2]], ctx.k(22, 12), [0, H * 0.88, 0])
        drawGyroidRibbon(pts, H * 0.22, 0.85, 2, 0.1)
      } else if (plan === 'cluster') {
        drawPhysicsBase(ctx, m, H, H * 0.2, 'sprawl', [[0, 0, 0]], sway)
        const cnt = rng.int(3, 4)
        for (let i = 0; i < cnt; i++) {
          const a = yaw + (i / cnt) * TAU + rng.range(-0.25, 0.25)
          const r = i === 0 ? H * 0.04 : H * rng.range(0.14, 0.26)
          const h = H * (i === 0 ? 0.94 : rng.range(0.54, 0.78))
          const pts = makeCurve([0, -H * 0.01, 0], [Math.cos(a) * r, h, Math.sin(a) * r], ctx.k(16, 9), [Math.cos(a) * H * 0.08, 0, Math.sin(a) * H * 0.08])
          drawGyroidRibbon(pts, H * (i === 0 ? 0.22 : 0.15), rng.range(0.55, 1.15), 2, i * 0.28)
        }
      } else if (plan === 'fan') {
        drawPhysicsBase(ctx, m, H, H * 0.2, 'obsidian', [[0, 0, 0]], sway)
        const cnt = 3
        for (let i = 0; i < cnt; i++) {
          const sgn = i - 1
          const tip = add(mul(leanDir, sgn * H * 0.28), [0, H * (i === 1 ? 0.92 : 0.72), 0])
          const pts = makeCurve([0, -H * 0.01, 0], tip, ctx.k(16, 10), mul(leanDir, sgn * H * 0.08))
          drawGyroidRibbon(pts, H * (i === 1 ? 0.26 : 0.19), 0.65 * (sgn === 0 ? 1 : sgn), 2, i * 0.31)
        }
      } else {
        // 'helix': Leaning tall 3-blade twisted gyroid spire
        drawPhysicsBase(ctx, m, H, H * 0.18, 'corm', [[0, 0, 0]], sway)
        const top = add([0, H * 0.94, 0], mul(leanDir, H * rng.range(0.08, 0.2)))
        const pts = makeCurve([0, -H * 0.01, 0], top, ctx.k(22, 12), mul([-leanDir[2], 0, leanDir[0]], H * 0.06))
        drawGyroidRibbon(pts, H * 0.32, rng.range(0.75, 1.25), spec.blades ?? 3, 0)
      }
    } else {
      // 'soapcluster': 4 dramatic Plateau foam plans ('colony', 'cascade', 'mound', 'spire')
      const plan = ctx.once('plan', r => r.weighted({ colony: 3, cascade: 3, mound: 3, spire: 2 }))
      const yaw = rng.range(0, TAU)
      const nu = ctx.k(16, 8), nv = ctx.k(10, 6)

      const drawBubble = (c, R, axis = UP, phase = 0, ringDir = null) => {
        drawSphere(m, c, R, R, R, nu, nv, {
          H, sway, glass: true, axis,
          paint: (u, v, p, n) => {
            const fres = 1 - Math.abs(dot(n, norm([0.3, 0.78, 0.55])))
            m.skin(0.86, 0.99, 1.0).ink(filmColor(pal, v * 1.2 + fres * 0.65 + phase, 0.62), 0.72 + 0.28 * fres)
              .glow(fres > 0.6 ? pal.glow2 : pal.glow, (0.04 + 0.18 * fres * fres) * lit)
          },
        })
        if (ringDir) {
          const rf = frame(c, ringDir)
          const nr = ctx.k(16, 8), rPts = []
          for (let k = 0; k <= nr; k++) { const ka = (k / nr) * TAU; rPts.push(add(c, add(mul(rf.x, Math.cos(ka) * R), mul(rf.z, Math.sin(ka) * R)))) }
          drawRod(m, rPts, { radius: H * 0.006, sides: 5, H, sway, cap: 'none', paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        }
      }

      if (plan === 'cascade') {
        // Sweeping arched bronze wand suspending a stepped cascade of graduated iridescent Plateau bubbles!
        drawPhysicsBase(ctx, m, H, H * 0.16, 'sprawl', [[0, 0, 0]], sway)
        const dir = [Math.cos(yaw), 0, Math.sin(yaw)]
        const tip = add([0, H * 0.54, 0], mul(dir, H * 0.4))
        const pts = makeCurve([0, -H * 0.01, 0], tip, 14, [0, H * 0.44, 0])
        drawRod(m, pts, { radius: t => H * mix(0.024, 0.008, t), sides: 7, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        const cnt = 5
        for (let i = 0; i < cnt; i++) {
          const idx = Math.min(pts.length - 1, Math.round(mix(0.32, 0.98, i / (cnt - 1)) * (pts.length - 1)))
          const anc = pts[idx]
          const R = H * mix(0.15, 0.078, i / (cnt - 1))
          const c = [anc[0], anc[1] - R, anc[2]]
          drawBubble(c, R, UP, i * 0.23, [-dir[2], 0, dir[0]])
          drawSphere(m, [anc[0], anc[1] - R * 0.22, anc[2]], R * 0.22, R * 0.22, R * 0.22, 8, 5, {
            H, sway, paint: () => m.skin(0.75, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 0.85 * lit),
          })
        }
      } else if (plan === 'mound') {
        // Organic Plateau foam reef of 7-10 intersecting bubbles over a dark mineral base!
        drawPhysicsBase(ctx, m, H, H * 0.28, 'obsidian', [[0, 0, 0]], sway)
        const count = rng.int(7, 10)
        for (let i = 0; i < count; i++) {
          const f = i / Math.max(1, count - 1)
          const a = yaw + i * GOLDEN
          const rad = H * 0.28 * Math.sqrt(f)
          const R = H * mix(0.19, 0.095, f) * rng.range(0.86, 1.15)
          const y = H * mix(0.34, 0.14, f)
          const base = [Math.cos(a) * rad, 0, Math.sin(a) * rad]
          const c = [base[0], y, base[2]]
          drawRod(m, [[base[0], -H * 0.01, base[2]], c], { radius: H * 0.01, sides: 5, H, sway, paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t) })
          drawBubble(c, R, UP, i * 0.19, [Math.cos(a), 0.3, Math.sin(a)])
        }
      } else if (plan === 'spire') {
        // Tall slender stacked bubble-column caged inside 3 helical bronze ribs!
        drawPhysicsBase(ctx, m, H, H * 0.18, 'corm', [[0, 0, 0]], sway)
        const dir = [Math.cos(yaw), 0, Math.sin(yaw)]
        const top = add([0, H * 0.9, 0], mul(dir, H * 0.08))
        const pts = makeCurve([0, -H * 0.01, 0], top, 12, mul([-dir[2], 0, dir[0]], H * 0.04))
        drawRod(m, pts, { radius: t => H * mix(0.022, 0.008, t), sides: 7, H, sway, paint: (t, a, p, n) => paintWireFrame(ctx, m, p, n, t) })
        const tiers = 4
        for (let i = 0; i < tiers; i++) {
          const idx = Math.min(pts.length - 1, Math.round(mix(0.22, 0.94, i / (tiers - 1)) * (pts.length - 1)))
          const R = H * mix(0.16, 0.095, i / (tiers - 1))
          drawBubble(pts[idx], R, UP, i * 0.27, dir)
        }
      } else {
        // 'colony': Asymmetric branching soap-wand tree
        drawPhysicsBase(ctx, m, H, H * 0.16, 'sprawl', [[0, 0, 0]], sway)
        const wands = Math.max(4, Math.round((spec.wands ?? 5) * ctx.fine))
        for (let w = 0; w < wands; w++) {
          const a = yaw + (w / wands) * TAU + rng.range(-0.26, 0.26)
          const isCenter = w === 0
          const hTip = H * (isCenter ? 0.68 : rng.range(0.34, 0.6))
          const rad = H * (isCenter ? 0.06 : rng.range(0.16, 0.3))
          const tip = [Math.cos(a) * rad, hTip, Math.sin(a) * rad]
          drawRod(m, makeCurve([0, -H * 0.01, 0], tip, 8, [Math.cos(a) * H * 0.06, 0, Math.sin(a) * H * 0.06]), {
            radius: t => H * mix(0.022, 0.009, t), sides: 7, H, sway, paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t),
          })
          const R = H * (isCenter ? 0.165 : rng.range(0.095, 0.145))
          drawBubble([tip[0], tip[1] + R, tip[2]], R, UP, w * 0.27, [-Math.sin(a), 0, Math.cos(a)])
          const rn = R * 0.22
          drawSphere(m, [tip[0], tip[1] + rn, tip[2]], rn, rn, rn, 8, 5, {
            H, sway, paint: () => m.skin(0.75, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 0.85 * lit),
          })
          for (let s = 0; s < 2; s++) {
            const sa = a + (s === 0 ? 1.15 : -1.15)
            const rS = R * rng.range(0.42, 0.6)
            const sDir = norm([Math.cos(sa) * 0.82, rng.range(0.2, 0.65), Math.sin(sa) * 0.82])
            const twigTip = mad(tip, sDir, R * 0.92)
            drawRod(m, [tip, twigTip], { radius: H * 0.006, sides: 5, H, sway, paint: (t, ang, p, n) => paintWireFrame(ctx, m, p, n, t) })
            drawBubble(mad(twigTip, sDir, rS), rS, sDir, w * 0.2 + s * 0.41)
          }
        }
      }
    }
  }
}

// ============================================================================
// 3. LICHTENBERG LIGHTNING FLORA (`lichtenberg`)
// ============================================================================

/** Draw a crisp crystalline corona-discharge star burst at a terminal lightning tip. */
function drawCoronaStar(ctx, m, tip, dir, R, H, sway, phase) {
  const { pal, lit, rng } = ctx
  const rCore = R * 0.2
  drawSphere(m, mad(tip, dir, rCore * 0.8), rCore, rCore, rCore, ctx.k(10, 6), ctx.k(6, 4), {
    H, sway, axis: dir, paint: () => m.skin(0.75, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
  })
  const rays = Math.max(4, Math.round(6 * ctx.fine))
  const f = frame(tip, dir)
  const spSides = ctx.sides(4)
  for (let i = 0; i < rays; i++) {
    const a = i * GOLDEN + phase * TAU
    const elev = i === 0 ? 0.92 : rng.range(-0.25, 0.68)
    const cp = Math.sqrt(Math.max(0.05, 1 - elev * elev))
    const rDir = norm(add(add(mul(f.x, Math.cos(a) * cp), mul(f.z, Math.sin(a) * cp)), mul(f.y, elev)))
    const L = R * (i === 0 ? 1.25 : rng.range(0.62, 1.1))
    drawSpike(m, tip, rDir, L, R * 0.11, {
      sides: spSides, segs: 3, power: 1.5, H, sway,
      flexAmp: L * 0.1, phase: (phase + i * 0.17) % 1,
      paint: (u, v) => m.skin(0.7, 0.98, 0.6).ink(mixc(pal.tip, pal.glow2, v)).glow(v < 0.55 ? pal.glow2 : pal.glow, (0.9 - 0.35 * v) * lit),
    })
  }
}

/**
 * Draw one jagged Lichtenberg dielectric-breakdown bolt as charred dark fulgurite bark
 * (sculpted craggy dark basalt, ZERO glow) split by a fine incandescent plasma vein!
 */
function drawBoltSegment(ctx, m, pts, rCore, H, sway, depth = 0) {
  const { pal, lit } = ctx
  const barkDark = scaleC(mixc(pal.base, [0.04, 0.045, 0.065], 0.68), 0.72)
  const barkMid = scaleC(mixc(pal.stem, pal.top, 0.35), 0.78)
  const rBark = rCore * 1.95
  const barkSides = ctx.sides(depth === 0 ? 8 : 6)

  // Outer craggy charred fulgurite bark with narrow luminous plasma fissure running along one face!
  drawRod(m, pts, {
    radius: t => rBark * mix(1.05, 0.68, t), sides: barkSides, facets: depth === 0 ? 6 : 0,
    section: (a, t) => 1 + 0.16 * Math.sin(a * 3 + t * 9) + 0.08 * Math.cos(a * 5 - t * 6),
    H, sway, cap: 'point',
    paint: (t, a, p, n) => {
      const fissure = Math.pow(Math.max(0, Math.cos(a + t * 5.2)), 14)
      const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
      if (fissure > 0.35) {
        m.skin(0.65, 0.98, 0.45).ink(mixc(pal.tip, pal.glow2, 0.4), 1).glow(pal.glow2, fissure * 0.92 * lit)
      } else {
        const col = mixc(barkDark, barkMid, 0.14 + 0.55 * sh)
        m.skin(0.14, 0.72, 0.22).ink(ctx.mark(col, p, t), ctx.ground(p) * (0.42 + 0.58 * sh)).glow()
      }
    },
  })
}

/** Recursive deterministic 3D dielectric-breakdown Lichtenberg fractal tree. */
function growLichtenberg(ctx, m, start, dir, totalLen, r0, depth, maxDepth, H, sway, opts, budget) {
  if (budget.left <= 0 || depth > maxDepth || totalLen < H * 0.05) return
  budget.left--
  const { rng } = ctx
  const steps = Math.max(3, Math.min(6, Math.round((opts.steps ?? 5) - depth * 0.6)))
  const kink = opts.kink ?? 0.34
  const bias = opts.bias ?? [0, 0.25, 0]
  const stepL = totalLen / steps

  const pts = [start]
  let p = start, d = norm(dir)
  for (let i = 1; i <= steps; i++) {
    const f = frame(p, d)
    const ja = rng.range(0, TAU), jm = kink * rng.range(0.45, 1.15)
    const nextD = norm(add(add(d, add(mul(f.x, Math.cos(ja) * jm), mul(f.z, Math.sin(ja) * jm))), mul(bias, 0.32)))
    p = mad(p, nextD, stepL)
    if (p[1] < H * 0.04) p = [p[0], H * 0.04, p[2]]
    pts.push(p)
    d = nextD

    if (depth < maxDepth && i >= 2 && i < steps && budget.left > 1 && rng.chance(opts.midFork ?? 0.48)) {
      const ff = frame(p, d), fa = rng.range(0, TAU), spread = rng.range(0.52, 0.95)
      const fDir = norm(add(mul(d, Math.cos(spread)), add(mul(ff.x, Math.cos(fa) * Math.sin(spread)), mul(ff.z, Math.sin(fa) * Math.sin(spread)))))
      growLichtenberg(ctx, m, p, fDir, totalLen * rng.range(0.48, 0.68), r0 * 0.65, depth + 1, maxDepth, H, sway, opts, budget)
    }
  }
  drawBoltSegment(ctx, m, pts, r0, H, sway, depth)

  if (depth < maxDepth && budget.left > 0) {
    const forks = depth === 0 ? 2 : (rng.chance(0.7) ? 2 : 1)
    const f = frame(p, d), baseA = rng.range(0, TAU)
    for (let k = 0; k < forks; k++) {
      const fa = baseA + (k / forks) * TAU + rng.range(-0.4, 0.4)
      const sp = rng.range(0.42, 0.85) * (opts.forkSpread ?? 1)
      const fDir = norm(add(mul(d, Math.cos(sp)), add(mul(f.x, Math.cos(fa) * Math.sin(sp)), mul(f.z, Math.sin(fa) * Math.sin(sp)))))
      growLichtenberg(ctx, m, p, fDir, totalLen * rng.range(0.58, 0.78), r0 * 0.68, depth + 1, maxDepth, H, sway, opts, budget)
    }
  } else {
    drawCoronaStar(ctx, m, p, d, H * mix(0.062, 0.038, depth / Math.max(1, maxDepth)), H, sway, rng.next())
  }
}

export function makeLichtenbergBuilder(spec) {
  return (ctx, m) => {
    const { rng, height: H } = ctx
    const variant = spec.variant ?? 'spire'
    const sway = spec.sway ?? 0.22
    const maxSegs = Math.max(12, Math.round((spec.maxSegs ?? 28) * Math.max(0.55, ctx.fine)))
    const budget = { left: maxSegs }
    const yaw = rng.range(0, TAU)
    const leanDir = [Math.cos(yaw), 0, Math.sin(yaw)]

    if (variant === 'spire') {
      const plan = ctx.once('plan', r => r.weighted({ strike: 3, twinbolt: 3, windfork: 3, trident: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.2, plan === 'trident' ? 'claws' : 'obsidian', [[0, 0, 0]], sway)
      if (plan === 'twinbolt') {
        for (const s of [-1, 1]) {
          const st = mul(leanDir, s * H * 0.06)
          const d0 = norm(add(UP, mul(leanDir, s * 0.22)))
          growLichtenberg(ctx, m, st, d0, H * 0.42, H * 0.018, 0, 3, H, sway, { steps: 5, kink: 0.36, bias: [0, 0.35, 0], midFork: 0.45 }, budget)
        }
      } else if (plan === 'windfork') {
        const d0 = norm(add(UP, mul(leanDir, 0.55)))
        growLichtenberg(ctx, m, [0, 0, 0], d0, H * 0.46, H * 0.022, 0, 3, H, sway, {
          steps: 5, kink: 0.38, bias: add(mul(leanDir, 0.65), [0, 0.2, 0]), midFork: 0.6, forkSpread: 0.85,
        }, budget)
      } else if (plan === 'trident') {
        for (let i = 0; i < 3; i++) {
          const a = yaw + (i / 3) * TAU + rng.range(-0.2, 0.2)
          const d0 = norm([Math.cos(a) * 0.45, 0.9, Math.sin(a) * 0.45])
          growLichtenberg(ctx, m, [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], d0, H * rng.range(0.36, 0.48), H * 0.017, 0, 2, H, sway, {
            steps: 4, kink: 0.34, bias: [Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15], midFork: 0.5,
          }, budget)
        }
      } else {
        growLichtenberg(ctx, m, [0, 0, 0], norm(add(UP, mul(leanDir, 0.18))), H * 0.44, H * 0.023, 0, 3, H, sway, {
          steps: 5, kink: 0.36, bias: [0, 0.4, 0], midFork: 0.55, forkSpread: 0.95,
        }, budget)
      }
    } else if (variant === 'bush') {
      const plan = ctx.once('plan', r => r.weighted({ thicket: 3, dome: 3, fountain: 3, fan: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.24, plan === 'dome' ? 'obsidian' : 'sprawl', [[0, 0, 0]], sway)
      const trunks = Math.max(3, Math.round((plan === 'fan' ? 4 : spec.trunks ?? 5) * ctx.fine))
      for (let i = 0; i < trunks; i++) {
        const a = plan === 'fan'
          ? yaw + mix(-1.1, 1.1, trunks === 1 ? 0.5 : i / (trunks - 1))
          : yaw + (i / trunks) * TAU + rng.range(-0.24, 0.24)
        const tilt = plan === 'dome' ? rng.range(0.55, 0.95) : plan === 'fountain' ? rng.range(0.18, 0.48) : rng.range(0.32, 0.72)
        const start = [Math.cos(a) * H * 0.07, 0, Math.sin(a) * H * 0.07]
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        growLichtenberg(ctx, m, start, dir, H * rng.range(0.32, 0.48), H * 0.017, 0, 2, H, sway, {
          steps: 4, kink: 0.38, bias: [Math.cos(a) * 0.25, plan === 'dome' ? 0.05 : 0.28, Math.sin(a) * 0.25], midFork: 0.48, forkSpread: 1.05,
        }, budget)
      }
    } else if (variant === 'tree') {
      const plan = ctx.once('plan', r => r.weighted({ umbrella: 3, weeping: 3, leaning: 3, candelabra: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.22, plan === 'umbrella' ? 'buttress' : 'obsidian', [[0, 0, 0]], sway)
      const trunkH = H * (plan === 'weeping' ? 0.62 : 0.52)
      const leanAmt = plan === 'leaning' ? H * 0.26 : H * rng.range(0.04, 0.12)
      const tp = add([0, trunkH, 0], mul(leanDir, leanAmt))
      const trunkPts = makeCurve([0, -H * 0.01, 0], tp, 7, mul([-leanDir[2], 0, leanDir[0]], H * 0.05))
      for (let i = 1; i < trunkPts.length - 1; i++) {
        trunkPts[i] = add(trunkPts[i], [rng.range(-0.025, 0.025) * H, 0, rng.range(-0.025, 0.025) * H])
      }
      drawBoltSegment(ctx, m, trunkPts, H * 0.028, H, sway, 0)

      const boughs = Math.max(4, Math.round(6 * ctx.fine))
      for (let i = 0; i < boughs; i++) {
        const a = yaw + (i / boughs) * TAU + rng.range(-0.22, 0.22)
        const dir = plan === 'weeping'
          ? norm([Math.cos(a) * 0.88, 0.45, Math.sin(a) * 0.88])
          : plan === 'candelabra'
            ? norm([Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62])
            : norm([Math.cos(a) * 0.86, 0.5, Math.sin(a) * 0.86])
        const bias = plan === 'weeping' ? [Math.cos(a) * 0.4, -0.45, Math.sin(a) * 0.4] : [Math.cos(a) * 0.35, 0.16, Math.sin(a) * 0.35]
        growLichtenberg(ctx, m, tp, dir, H * rng.range(0.28, 0.4), H * 0.016, 1, 3, H, sway, {
          steps: 4, kink: 0.36, bias, midFork: 0.46, forkSpread: 1.1,
        }, budget)
      }
    } else {
      // 'fern': 4 distinct plans ('rosette', 'fan', 'cascade', 'spiral')
      const plan = ctx.once('plan', r => r.weighted({ rosette: 3, fan: 3, cascade: 3, spiral: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.18, 'sprawl', [[0, 0, 0]], sway)
      const fronds = Math.max(3, Math.round((plan === 'fan' ? 5 : spec.fronds ?? 4) * ctx.fine))
      for (let fi = 0; fi < fronds; fi++) {
        const frac = fronds === 1 ? 0.5 : fi / (fronds - 1)
        const a = plan === 'fan'
          ? yaw + mix(-1.05, 1.05, frac)
          : plan === 'cascade'
            ? yaw + mix(-0.65, 0.65, frac)
            : yaw + (fi / fronds) * TAU + rng.range(-0.18, 0.18)
        const radDir = [Math.cos(a), 0, Math.sin(a)]
        const sideDir = [-Math.sin(a), 0, Math.cos(a)]
        const N = ctx.k(10, 6)
        const fScale = plan === 'spiral' ? mix(0.58, 1.02, frac) : rng.range(0.82, 1.08)
        const spine = []
        for (let j = 0; j <= N; j++) {
          const t = j / N
          const jig = j === 0 ? 0 : (j % 2 === 0 ? 1 : -1) * H * 0.016 * Math.sin(t * Math.PI)
          const reach = H * (plan === 'cascade' ? 0.56 : 0.46) * Math.pow(t, 1.2) * fScale
          const y = H * (plan === 'cascade' ? 0.82 * Math.sin(t * Math.PI * 0.72) : 0.92 * Math.sin(t * Math.PI * 0.55)) * fScale
          spine.push(add(add(mul(radDir, reach), [0, Math.max(0, y), 0]), mul(sideDir, jig)))
        }
        drawBoltSegment(ctx, m, spine, H * 0.016, H, sway, 0)
        drawCoronaStar(ctx, m, spine[N], norm(sub(spine[N], spine[N - 1])), H * 0.05, H, sway, fi * 0.23)

        const pairs = Math.max(4, Math.round(6 * ctx.fine))
        for (let k = 1; k <= pairs; k++) {
          const f = mix(0.22, 0.86, (k - 0.5) / pairs)
          const idx = Math.min(N - 1, Math.max(1, Math.round(f * N)))
          const anchor = spine[idx]
          const tang = norm(sub(spine[idx + 1], spine[idx - 1]))
          const env = Math.sin(Math.PI * clamp(f))
          const pLen = H * 0.2 * env * fScale
          for (const sgn of [-1, 1]) {
            const pDir = norm(add(mul(sideDir, sgn * 0.78), mul(tang, 0.62)))
            const mid = mad(anchor, norm(add(pDir, [0, 0.16, 0])), pLen * 0.52)
            const tip = mad(mid, norm(add(pDir, mul(sideDir, sgn * 0.22))), pLen * 0.52)
            drawBoltSegment(ctx, m, [anchor, mid, tip], H * 0.008 * (0.65 + 0.45 * env), H, sway, 1)
            if (k % 2 === 0) drawCoronaStar(ctx, m, tip, pDir, H * 0.028 * env, H, sway, (fi + k * 0.13) % 1)
          }
        }
      }
    }
  }
}

// ============================================================================
// 4. FRESNEL / CRYSTAL-LENS ALTARS (`lens`)
// ============================================================================

/** Dark patinated bronze / mineral armature shading for optical altars (ZERO glow!). */
function paintAltarBronze(ctx, m, p, n, t = 0.5) {
  const { pal } = ctx
  const dark = scaleC(mixc(pal.base, [0.06, 0.055, 0.05], 0.55), 0.62)
  const mid = mixc(pal.stem, pal.top, 0.45)
  const sh = clamp(dot(n, norm([0.4, 0.84, 0.36])) * 0.5 + 0.5)
  m.skin(0.14, 0.88, 0.42).ink(ctx.mark(mixc(dark, mid, 0.18 + 0.58 * sh), p, t), ctx.ground(p) * (0.45 + 0.55 * sh)).glow()
}

/** Biconvex optical crystal lens + stepped Fresnel prism rings + dark bronze bezel & crystal spokes. */
function drawFresnelAssembly(ctx, m, f, R, { rings = 3, focal = 1.5, H = 1, sway = 0.2, spokes = 3, angleOffset = 0 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]

  const nu = Math.max(spokes * 4, Math.ceil(ctx.k(24, 12) / spokes) * spokes)
  const coreR = rings > 0 ? R * 0.38 : R
  const coreH = coreR * 0.34

  // 1) Central biconvex optical crystal lens (clean restrained optical glass, NO white-out!)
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
      const fres = 1 - Math.abs(dot(n, norm([0.3, 0.8, 0.5])))
      const col = filmColor(pal, edge * 0.75 + fres * 0.4, 0.48)
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.88, 0.99, 0.88).ink(col, 0.7 + 0.3 * edge)
        .glow(pal.glow, (0.04 + 0.14 * fres * fres) * lit)
    },
  })

  // 2) Concentric sawtooth Fresnel prism rings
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
          const crest = smooth(0.48, 0.76, v) * (1 - smooth(0.84, 1, v))
          const col = filmColor(pal, k * 0.28 + v * 0.65, 0.52)
          m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
            .skin(0.86, 0.99, 0.88).ink(col, 0.68 + 0.32 * crest)
            .glow(k % 2 === 0 ? pal.glow : pal.glow2, (0.04 + 0.24 * crest) * lit)
        },
      })
    }
  }
  spokeStops.push(R)

  // 3) Dark patinated bronze faceted outer bezel & radial spokes (ZERO glow -> sharp contrast!)
  const bezelPts = []
  for (let i = 0; i <= nu; i++) {
    const a = angleOffset + (i / nu) * TAU
    bezelPts.push(toW([Math.cos(a) * R, 0, Math.sin(a) * R]))
  }
  drawRod(m, bezelPts, {
    radius: R * 0.056, sides: 6, facets: 6, H, sway, cap: 'none',
    paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
  })

  for (let s = 0; s < spokes; s++) {
    const a = angleOffset + (s / spokes) * TAU
    const pts = spokeStops.map(rr => toW([Math.cos(a) * rr, -R * 0.03, Math.sin(a) * rr]))
    drawRod(m, pts, {
      radius: R * 0.028, sides: 6, facets: 6, H, sway, cap: 'none',
      paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t),
    })
  }
  return { coreH }
}

/** Focused double-cone caustic light-beam core connecting emitter `pBot` to lens underside `pTop`. */
function drawCausticBeam(ctx, m, pBot, pTop, rEnd, rWaist, focusT, H, sway) {
  const { pal, lit } = ctx
  const axis = norm(sub(pTop, pBot))
  const totalL = dist(pBot, pTop)
  const focusP = lerp(pBot, pTop, focusT)
  const orbR = Math.min(rWaist * 1.65, totalL * 0.14)
  const pOrbLo = mad(focusP, axis, -orbR), pOrbHi = mad(focusP, axis, orbR)
  const segs = ctx.k(10, 6), pts = []
  for (let i = 0; i <= segs; i++) pts.push(lerp(pBot, pTop, i / segs))

  // Translucent outer caustic hourglass cone (restrained glow so inner beam pops!)
  drawRod(m, pts, {
    radius: t => rWaist + (rEnd - rWaist) * Math.pow(Math.abs(t - focusT) / Math.max(focusT, 1 - focusT), 1.35),
    sides: ctx.sides(10), glass: true, H, sway, cap: 'none',
    paint: (t) => {
      const f = Math.exp(-((t - focusT) ** 2) * 18)
      m.skin(0.9, 0.98, 0.72).ink(mixc(pal.disc, pal.tip, 0.35 + 0.55 * f))
        .glow(f > 0.45 ? pal.glow2 : pal.glow, (0.14 + 0.32 * f) * lit)
    },
  })
  // Fine focused luminous focal filament + focal gem
  drawRod(m, [pBot, pOrbLo, focusP, pOrbHi, pTop], {
    radius: t => rWaist * (0.32 + 0.25 * Math.exp(-((t - focusT) ** 2) * 14)),
    sides: 6, H, sway, cap: 'none',
    paint: () => m.skin(0.8, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, 0.88 * lit),
  })
  drawSphere(m, focusP, orbR * 0.88, orbR, orbR * 0.88, ctx.k(10, 6), ctx.k(6, 4), {
    H, sway, axis, paint: () => m.skin(0.85, 0.99, 0.85).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
  })
}

export function makeLensBuilder(spec) {
  return (ctx, m) => {
    const { rng, pal, lit, height: H } = ctx
    const variant = spec.variant ?? 'fresnel'
    const sway = spec.sway ?? 0.18
    const yaw = rng.range(0, TAU)
    const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
    const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]
    const plinthR = H * (variant === 'cup' ? 0.22 : 0.26)
    const plinthTopY = H * 0.082

    if (variant === 'fresnel') {
      const plan = ctx.once('plan', r => r.weighted({ tripod: 3, cantilever: 3, twin: 3, pagoda: 2 }))
      drawPhysicsBase(ctx, m, H, plinthR, plan === 'cantilever' ? 'claws' : 'corm', [[0, 0, 0]], sway)

      if (plan === 'cantilever') {
        // Dramatic sweeping bronze crane-arm holding a steeply tilted Fresnel lens over an altar gem!
        const lensPos = add([0, H * 0.78, 0], mul(dirX, H * 0.16))
        const lensR = H * 0.32
        const lDir = norm(add(UP, mul(dirX, -0.42)))
        const lf = frame(lensPos, lDir, dirZ)
        const { coreH } = drawFresnelAssembly(ctx, m, lf, lensR, { rings: 3, focal: 1.4, H, sway, spokes: 4, angleOffset: yaw })
        drawCausticBeam(ctx, m, [0, plinthTopY, 0], mad(lensPos, lDir, -coreH), lensR * 0.3, H * 0.02, 0.45, H, sway)
        const bezelGrip = add(lensPos, mul(lf.x, -lensR))
        const crane = makeCurve(mul(dirX, -plinthR * 0.7), bezelGrip, 12, add(mul(dirX, -H * 0.24), [0, H * 0.16, 0]))
        drawRod(m, crane, { radius: t => H * mix(0.042, 0.018, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        // Secondary brace strut from plinth to bezel side
        drawRod(m, [mul(dirZ, plinthR * 0.65), add(lensPos, mul(lf.z, lensR))], {
          radius: t => H * mix(0.022, 0.012, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
      } else if (plan === 'twin') {
        // Two staggered angled Fresnel lenses linked by a zigzag refracted caustic light beam!
        const p1 = add([0, H * 0.46, 0], mul(dirX, -H * 0.16))
        const p2 = add([0, H * 0.82, 0], mul(dirX, H * 0.14))
        const r1 = H * 0.24, r2 = H * 0.28
        const f1 = frame(p1, norm(add(UP, mul(dirX, 0.38))), dirZ)
        const f2 = frame(p2, norm(add(UP, mul(dirX, -0.32))), dirZ)
        const h1 = drawFresnelAssembly(ctx, m, f1, r1, { rings: 2, focal: 1.4, H, sway, spokes: 3 }).coreH
        const h2 = drawFresnelAssembly(ctx, m, f2, r2, { rings: 3, focal: 1.4, H, sway, spokes: 3 }).coreH
        drawCausticBeam(ctx, m, [0, plinthTopY, 0], mad(p1, f1.y, -h1), r1 * 0.28, H * 0.018, 0.48, H, sway)
        drawCausticBeam(ctx, m, mad(p1, f1.y, h1), mad(p2, f2.y, -h2), r2 * 0.28, H * 0.018, 0.5, H, sway)
        drawRod(m, makeCurve(mul(dirX, -plinthR * 0.72), add(p1, mul(f1.x, -r1)), 8, mul(dirX, -H * 0.08)), {
          radius: t => H * mix(0.032, 0.016, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        drawRod(m, makeCurve(mul(dirX, plinthR * 0.72), add(p2, mul(f2.x, r2)), 10, mul(dirX, H * 0.12)), {
          radius: t => H * mix(0.032, 0.016, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
      } else {
        // 'tripod' (tilted altar lens on curved bronze claw tripod) or 'pagoda' (nested double-lens)
        const isPagoda = plan === 'pagoda'
        const lensY = H * 0.76, lensR = H * 0.34, legs = isPagoda ? 4 : (spec.legs ?? 3)
        const tilt = isPagoda ? 0.08 : rng.range(0.16, 0.34)
        const lDir = norm([Math.cos(yaw) * Math.sin(tilt), Math.cos(tilt), Math.sin(yaw) * Math.sin(tilt)])
        const lf = frame([0, lensY, 0], lDir, dirZ)
        const { coreH } = drawFresnelAssembly(ctx, m, lf, lensR, { rings: 3, focal: 1.5, H, sway, spokes: legs, angleOffset: yaw })
        if (isPagoda) {
          const loY = H * 0.44, loR = H * 0.24
          const lf2 = frame([0, loY, 0], UP, dirZ)
          const h2 = drawFresnelAssembly(ctx, m, lf2, loR, { rings: 2, focal: 1.3, H, sway, spokes: legs, angleOffset: yaw }).coreH
          drawCausticBeam(ctx, m, [0, plinthTopY, 0], [0, loY - h2, 0], loR * 0.3, H * 0.02, 0.5, H, sway)
          drawCausticBeam(ctx, m, [0, loY + h2, 0], mad([0, lensY, 0], lDir, -coreH), lensR * 0.3, H * 0.022, 0.48, H, sway)
        } else {
          drawCausticBeam(ctx, m, [0, plinthTopY, 0], mad([0, lensY, 0], lDir, -coreH), lensR * 0.32, H * 0.022, 0.45, H, sway)
        }
        for (let i = 0; i < legs; i++) {
          const a = yaw + (i / legs) * TAU
          const grip = add(lf.o, add(mul(lf.x, Math.cos(a) * lensR), mul(lf.z, Math.sin(a) * lensR)))
          const foot = [Math.cos(a) * plinthR * 0.85, -H * 0.01, Math.sin(a) * plinthR * 0.85]
          drawRod(m, makeCurve(foot, grip, 10, [Math.cos(a) * H * 0.1, 0, Math.sin(a) * H * 0.1]), {
            radius: t => H * mix(0.03, 0.015, t), sides: 6, facets: 6, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t),
          })
          drawSpike(m, grip, norm(add(lDir, [Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.3])), H * 0.14, H * 0.02, {
            sides: 6, segs: 3, power: 1.2, H, sway, glass: true,
            paint: (u, v) => m.skin(0.84, 0.99, 0.88).ink(mixc(pal.rim, pal.tip, v)).glow(pal.glow2, smooth(0.6, 1, v) * 0.45 * lit),
          })
        }
      }
    } else if (variant === 'obelisk') {
      const plan = ctx.once('plan', r => r.weighted({ condenser: 3, leaning: 3, twin: 3, scepter: 2 }))
      drawPhysicsBase(ctx, m, H, plinthR, plan === 'scepter' ? 'claws' : 'corm', [[0, 0, 0]], sway)

      if (plan === 'scepter') {
        // Tall crooked bronze staff crowned by a monumental vertical Fresnel halo!
        const headP = add([0, H * 0.72, 0], mul(dirX, H * 0.08))
        const R = H * 0.25
        drawRod(m, makeCurve([0, -H * 0.01, 0], [headP[0], headP[1] - R, headP[2]], 10, mul(dirX, -H * 0.06)), {
          radius: t => H * mix(0.044, 0.022, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        drawFresnelAssembly(ctx, m, frame(headP, dirZ, UP), R, { rings: 3, focal: 1.2, H, sway, spokes: 6 })
        drawSpike(m, [headP[0], headP[1] + R, headP[2]], UP, H * 0.18, H * 0.024, {
          sides: 6, segs: 3, power: 1.2, H, sway, glass: true,
          paint: (u, v) => m.skin(0.85, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, smooth(0.45, 1, v) * 0.75 * lit),
        })
      } else if (plan === 'twin') {
        const oA = mul(dirX, -H * 0.16), oB = mul(dirX, H * 0.18)
        drawRod(m, [oA, oB], { radius: H * 0.026, sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        for (const [o, hMul, rMul] of [[oA, 1.0, 1.0], [oB, 0.72, 0.78]]) {
          const t1 = [o[0], H * 0.42 * hMul, o[2]], t2 = [o[0], H * 0.76 * hMul, o[2]]
          const h1 = drawFresnelAssembly(ctx, m, frame(t1, UP, dirX), H * 0.22 * rMul, { rings: 2, focal: 1.3, H, sway, spokes: 4 }).coreH
          const h2 = drawFresnelAssembly(ctx, m, frame(t2, UP, dirX), H * 0.15 * rMul, { rings: 1, focal: 1.3, H, sway, spokes: 4 }).coreH
          drawCausticBeam(ctx, m, [o[0], H * 0.05, o[2]], [o[0], t1[1] - h1, o[2]], H * 0.07 * rMul, H * 0.018, 0.5, H, sway)
          drawCausticBeam(ctx, m, [o[0], t1[1] + h1, o[2]], [o[0], t2[1] - h2, o[2]], H * 0.055 * rMul, H * 0.014, 0.5, H, sway)
          for (let i = 0; i < 4; i++) {
            const a = yaw + (i / 4) * TAU
            drawRod(m, [
              [o[0] + Math.cos(a) * H * 0.14 * rMul, -H * 0.01, o[2] + Math.sin(a) * H * 0.14 * rMul],
              [o[0] + Math.cos(a) * H * 0.22 * rMul, t1[1], o[2] + Math.sin(a) * H * 0.22 * rMul],
              [o[0] + Math.cos(a) * H * 0.15 * rMul, t2[1], o[2] + Math.sin(a) * H * 0.15 * rMul],
              [o[0], t2[1] + h2, o[2]],
            ], { radius: t => H * mix(0.022, 0.01, t), sides: 6, facets: 6, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t) })
          }
        }
      } else {
        const isLean = plan === 'leaning'
        const leanStep = isLean ? H * 0.09 : 0
        const tiers = [
          { o: mul(dirX, leanStep * 0.4), y: H * 0.36, r: H * 0.28, rings: 2 },
          { o: mul(dirX, leanStep * 1.1), y: H * 0.64, r: H * 0.22, rings: 2 },
          { o: mul(dirX, leanStep * 1.9), y: H * 0.86, r: H * 0.14, rings: 1 },
        ]
        const hs = []
        for (const ti of tiers) {
          const { coreH } = drawFresnelAssembly(ctx, m, frame([ti.o[0], ti.y, ti.o[2]], UP, dirX), ti.r, { rings: ti.rings, focal: 1.3, H, sway, spokes: 4, angleOffset: yaw })
          hs.push(coreH)
        }
        drawCausticBeam(ctx, m, [0, plinthTopY, 0], [tiers[0].o[0], tiers[0].y - hs[0], tiers[0].o[2]], tiers[0].r * 0.32, H * 0.022, 0.5, H, sway)
        drawCausticBeam(ctx, m, [tiers[0].o[0], tiers[0].y + hs[0], tiers[0].o[2]], [tiers[1].o[0], tiers[1].y - hs[1], tiers[1].o[2]], tiers[1].r * 0.3, H * 0.018, 0.5, H, sway)
        drawCausticBeam(ctx, m, [tiers[1].o[0], tiers[1].y + hs[1], tiers[1].o[2]], [tiers[2].o[0], tiers[2].y - hs[2], tiers[2].o[2]], tiers[2].r * 0.32, H * 0.015, 0.5, H, sway)
        for (let i = 0; i < 4; i++) {
          const a = yaw + (i / 4) * TAU
          drawRod(m, [
            [Math.cos(a) * plinthR * 0.85, -H * 0.01, Math.sin(a) * plinthR * 0.85],
            [tiers[0].o[0] + Math.cos(a) * tiers[0].r, tiers[0].y, tiers[0].o[2] + Math.sin(a) * tiers[0].r],
            [tiers[1].o[0] + Math.cos(a) * tiers[1].r, tiers[1].y, tiers[1].o[2] + Math.sin(a) * tiers[1].r],
            [tiers[2].o[0] + Math.cos(a) * tiers[2].r, tiers[2].y, tiers[2].o[2] + Math.sin(a) * tiers[2].r],
            [tiers[2].o[0], tiers[2].y + hs[2], tiers[2].o[2]],
          ], { radius: t => H * mix(0.024, 0.01, t), sides: 6, facets: 6, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        }
      }
    } else if (variant === 'bloom') {
      const plan = ctx.once('plan', r => r.weighted({ heliostat: 3, bouquet: 3, arch: 3, cluster: 2 }))
      drawPhysicsBase(ctx, m, H, plinthR, plan === 'bouquet' ? 'sprawl' : 'corm', [[0, 0, 0]], sway)
      const rCore = H * 0.075
      const coreP = plan === 'arch' ? add([0, H * 0.44, 0], mul(dirX, H * 0.08)) : [0, H * (plan === 'cluster' ? 0.36 : 0.52), 0]
      drawRod(m, [[0, -H * 0.01, 0], [0, plinthTopY, 0], coreP], {
        radius: t => H * mix(0.038, 0.016, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
      })
      drawSphere(m, coreP, rCore, rCore, rCore, ctx.k(14, 7), ctx.k(9, 5), {
        H, sway, paint: () => m.skin(0.85, 0.99, 0.9).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
      })

      const cnt = plan === 'arch' ? 4 : rng.int(3, 5)
      for (let i = 0; i < cnt; i++) {
        const a = plan === 'arch'
          ? yaw + mix(-1.25, 1.25, i / Math.max(1, cnt - 1))
          : yaw + (i / cnt) * TAU + rng.range(-0.22, 0.22)
        const hL = plan === 'cluster' ? rng.range(0.48, 0.68) : plan === 'bouquet' ? mix(0.58, 0.9, i / Math.max(1, cnt - 1)) : rng.range(0.68, 0.88)
        const radL = plan === 'cluster' ? H * 0.28 : H * rng.range(0.28, 0.38)
        const lPos = [Math.cos(a) * radL, H * hL, Math.sin(a) * radL]
        const aim = norm(sub(coreP, lPos))
        const lFrame = frame(lPos, mul(aim, -1))
        const lR = H * (i === 0 && plan === 'bouquet' ? 0.22 : rng.range(0.15, 0.19))
        const bezelGrip = add(lPos, mul(lFrame.x, lR))
        drawRod(m, makeCurve([Math.cos(a) * plinthR * 0.72, -H * 0.01, Math.sin(a) * plinthR * 0.72], bezelGrip, 9, [Math.cos(a) * H * 0.1, 0, Math.sin(a) * H * 0.1]), {
          radius: t => H * mix(0.026, 0.013, t), sides: 6, facets: 6, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        const { coreH } = drawFresnelAssembly(ctx, m, lFrame, lR, { rings: 2, focal: 1.4, H, sway, spokes: 3 })
        drawCausticBeam(ctx, m, coreP, mad(lPos, lFrame.y, -coreH), lR * 0.28, H * 0.014, 0.34, H, sway)
      }
    } else {
      // 'cup': 4 plans ('chalice', 'twin', 'tilted', 'lantern')
      const plan = ctx.once('plan', r => r.weighted({ chalice: 3, twin: 3, tilted: 3, lantern: 2 }))
      drawPhysicsBase(ctx, m, H, plinthR, plan === 'tilted' ? 'claws' : 'corm', [[0, 0, 0]], sway)

      const drawCup = (baseP, dir, cupH, cupR, ribs = 6) => {
        const f = frame(baseP, dir)
        const toW = p => [
          f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
          f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
          f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
        ]
        const nu = 24, nv = ctx.k(12, 6)
        m.at()
        surface(m, nu, nv, (u, v) => {
          const a = u * TAU, r = cupR * Math.pow(v, 0.65), y = cupH * v * v
          return toW([Math.cos(a) * r, y, Math.sin(a) * r])
        }, {
          loop: true, glass: true,
          paint: (u, v, p, n) => {
            const fresStep = Math.pow(Math.abs(Math.sin(v * Math.PI * 5)), 6)
            const col = filmColor(pal, v * 1.1 + Math.abs(n[1]) * 0.4, 0.52)
            m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
              .skin(0.86, 0.99, 0.92).ink(col, 0.68 + 0.32 * v)
              .glow(fresStep > 0.5 ? pal.glow2 : pal.glow, (0.04 + 0.22 * fresStep) * lit)
          },
        })
        const topP = toW([0, cupH, 0])
        const { coreH } = drawFresnelAssembly(ctx, m, frame(topP, f.y, f.x), cupR, { rings: 2, focal: 1.2, H, sway, spokes: ribs })
        drawCausticBeam(ctx, m, baseP, mad(topP, f.y, -coreH), cupR * 0.26, H * 0.022, 0.48, H, sway)
        for (let i = 0; i < ribs; i++) {
          const a = (i / ribs) * TAU, pts = []
          for (let j = 0; j <= 8; j++) {
            const t = j / 8
            pts.push(toW([Math.cos(a) * cupR * Math.pow(t, 0.65), cupH * t * t, Math.sin(a) * cupR * Math.pow(t, 0.65)]))
          }
          drawRod(m, pts, { radius: t => H * mix(0.02, 0.012, t), sides: 6, facets: 6, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        }
      }

      if (plan === 'twin') {
        const pA = add([0, H * 0.34, 0], mul(dirX, -H * 0.14))
        const pB = add([0, H * 0.22, 0], mul(dirX, H * 0.2))
        drawRod(m, [[0, -H * 0.01, 0], pA], { radius: t => H * mix(0.036, 0.022, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        drawRod(m, [[0, -H * 0.01, 0], pB], { radius: t => H * mix(0.03, 0.018, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        drawCup(pA, norm(add(UP, mul(dirX, -0.15))), H * 0.48, H * 0.28, 6)
        drawCup(pB, norm(add(UP, mul(dirX, 0.26))), H * 0.38, H * 0.21, 5)
      } else if (plan === 'tilted') {
        const baseP = add([0, H * 0.32, 0], mul(dirX, H * 0.06))
        const dir = norm(add(UP, mul(dirX, 0.42)))
        drawRod(m, makeCurve([0, -H * 0.01, 0], baseP, 8, mul(dirX, -H * 0.06)), {
          radius: t => H * mix(0.046, 0.024, t), sides: 6, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        drawCup(baseP, dir, H * 0.5, H * 0.35, 6)
      } else {
        const baseP = [0, H * 0.3, 0]
        drawRod(m, [[0, -H * 0.01, 0], baseP], { radius: t => H * mix(0.048, 0.026, t), sides: 8, facets: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        drawCup(baseP, UP, H * (plan === 'lantern' ? 0.56 : 0.48), H * (plan === 'lantern' ? 0.32 : 0.36), 6)
        if (plan === 'lantern') {
          // Crown arch canopy curving over the chalice top
          const topY = H * 0.86, apex = [0, H * 1.0, 0]
          for (let i = 0; i < 3; i++) {
            const a = yaw + (i / 3) * TAU
            const rimP = [Math.cos(a) * H * 0.32, topY, Math.sin(a) * H * 0.32]
            drawRod(m, makeCurve(rimP, apex, 7, [Math.cos(a) * H * 0.04, H * 0.06, Math.sin(a) * H * 0.04]), {
              radius: H * 0.012, sides: 5, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t),
            })
          }
        }
      }
    }
  }
}

// ============================================================================
// 5. CYMATIC CHLADNI-PLATE BLOOMS (`chladni`)
// ============================================================================

/** Exact 2D Chladni standing-wave eigenfunction: W(x, y) = cos(n pi x)cos(m pi y) - cos(m pi x)cos(n pi y). */
function chladniWave(x, y, n, m) {
  return Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)
}

/**
 * Sculpted Chladni resonant plate with CORRECT outward normals (`flip: true` on top, `flip: false` on bottom!),
 * deep dark patinated slate/bronze acoustic plate (`glow = 0`) contrasted sharply against raised golden/luminous
 * cymatic sand-wave nodal ridges!
 */
function drawChladniPlate(ctx, m, f, R, { n = 2, mMode = 5, cup = 0.16, doubleFace = false, H = 1, sway = 0.22 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]

  const nu = ctx.k(42, 24)
  const nv = ctx.k(16, 9)
  const ridgeH = R * 0.125
  const thick = R * 0.068
  const plateDark = scaleC(mixc(pal.base, [0.055, 0.05, 0.06], 0.62), 0.62)
  const plateMid = scaleC(mixc(pal.base, pal.stem, 0.5), 0.78)
  const sandGold = mixc(pal.tip, pal.glow2, 0.35)

  const evalFace = (u, v, sgn) => {
    const a = u * TAU
    const rr = v
    const lobe = 1 + 0.06 * Math.cos(a * (n + mMode)) * smooth(0.45, 1, rr)
    const x = Math.cos(a) * rr * lobe
    const z = Math.sin(a) * rr * lobe
    const W = chladniWave(x * 0.92, z * 0.92, n, mMode)
    const nodal = Math.exp(-((W / 0.17) ** 2))
    const dish = rr * rr * R * cup
    const relief = (sgn > 0 || doubleFace) ? (nodal * ridgeH - W * ridgeH * 0.22) * smooth(0.04, 0.14, rr) * (1 - smooth(0.93, 1, rr)) : 0
    const y = dish + sgn * (thick * 0.5 * (1 - 0.32 * rr * rr) + relief)
    return { p: toW([x * R, y, z * R]), nodal, W, rr }
  }

  // Top cymatic sand-ridge face (flip: true -> outward +f.y normal!)
  m.at()
  surface(m, nu, nv, (u, v) => evalFace(u, v, 1).p, {
    loop: true, flip: true,
    paint: (u, v, p, nor) => {
      const { nodal, rr } = evalFace(u, v, 1)
      const sh = clamp(dot(nor, norm([0.35, 0.85, 0.38])) * 0.5 + 0.5)
      const [c1] = cells(p[0] * 24 / H, p[1] * 24 / H, p[2] * 24 / H)
      const grain = 0.85 + 0.15 * c1
      const plateC = mixc(plateDark, plateMid, 0.25 + 0.45 * sh)
      const col = mixc(plateC, sandGold, smooth(0.28, 0.88, nodal))
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.14 + 0.32 * nodal, 0.88 - 0.24 * nodal, 0.42)
        .ink(ctx.mark(col, p, rr), (0.46 + 0.54 * Math.max(sh, nodal)) * grain)
      const gAmt = smooth(0.55, 0.98, nodal) * 0.78 * lit
      if (gAmt > 0.02) m.glow(pal.glow2, gAmt)
      else m.glow()
    },
  })

  // Bottom acoustic face (flip: false -> outward -f.y normal!)
  m.at()
  surface(m, nu, nv, (u, v) => evalFace(u, v, -1).p, {
    loop: true, flip: false,
    paint: (u, v, p, nor) => {
      const { nodal, rr } = evalFace(u, v, -1)
      const showN = doubleFace ? nodal : 0
      const sh = clamp(dot(nor, norm([0.35, 0.85, 0.38])) * 0.5 + 0.5)
      const plateC = mixc(plateDark, plateMid, 0.2 + 0.45 * sh)
      const col = mixc(plateC, sandGold, smooth(0.32, 0.9, showN))
      m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(0)
        .skin(0.14 + 0.3 * showN, 0.88, 0.42)
        .ink(ctx.mark(col, p, rr), 0.42 + 0.58 * Math.max(sh, showN))
      const gAmt = smooth(0.58, 0.98, showN) * 0.72 * lit
      if (gAmt > 0.02) m.glow(pal.glow2, gAmt)
      else m.glow()
    },
  })

  // Solid dark brushed-bronze acoustic rim closing top & bottom faces seamlessly (ZERO glow!)
  const rimPts = []
  for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * TAU
    const lobe = 1 + 0.06 * Math.cos(a * (n + mMode))
    rimPts.push(toW([Math.cos(a) * R * lobe, R * cup, Math.sin(a) * R * lobe]))
  }
  drawRod(m, rimPts, {
    radius: thick * 0.56, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: (t, a, p, nrm) => paintAltarBronze(ctx, m, p, nrm, t),
  })
  return { rimPts, nu }
}

/** Vibrating brushed-bronze U-shaped tuning-fork frond (ZERO broad glow; tiny glowing nodal ring near tine tips!). */
function drawTuningFork(ctx, m, f, forkL, spreadW, rTine, { H = 1, sway = 0.22, phase = 0, flexStart = 0.32, flexScale = 0.07 } = {}) {
  const { pal, lit } = ctx
  const toW = p => [
    f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
    f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
    f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
  ]
  const bronzeDark = scaleC(mixc(pal.base, pal.stem, 0.5), 0.6)
  const bronzeHi = mixc(pal.top, pal.rim, 0.45)
  const amp = forkL * flexScale
  const yokeY = forkL * 0.16

  drawRod(m, [toW([0, 0, 0]), toW([0, yokeY * 0.5, 0]), toW([0, yokeY, 0])], {
    radius: rTine * 1.2, sides: ctx.sides(6), H, sway, cap: 'none',
    paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
  })

  const sides = ctx.sides(6)
  const segs = ctx.k(12, 8)
  for (const sgn of [-1, 1]) {
    const pts = []
    for (let j = 0; j <= segs; j++) {
      const t = j / segs
      if (t < 0.3) {
        const u = t / 0.3, ang = u * Math.PI * 0.5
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
      const rad = rTine * mix(1.05, 0.7, row.t)
      const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad
      return [
        row.o[0] + row.x[0] * cx + row.z[0] * cz,
        row.o[1] + row.x[1] * cx + row.z[1] * cz,
        row.o[2] + row.x[2] * cx + row.z[2] * cz,
      ]
    }, {
      loop: true,
      paint: (u, v, p, n) => {
        const along = smooth(flexStart, 1.0, v)
        const nodeRing = Math.exp(-((v - 0.82) ** 2) * 85)
        const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
        m.root(p, UP, false).bind(flexAt(p[1], H, sway), 0).flex(amp, along, (phase + (sgn > 0 ? 0.5 : 0)) % 1)
          .skin(0.1, 0.95, 0.65).ink(ctx.mark(mixc(bronzeDark, bronzeHi, 0.2 + 0.55 * sh + 0.25 * nodeRing), p, v), 0.5 + 0.5 * sh)
        if (nodeRing > 0.25) m.glow(pal.glow2, nodeRing * 0.82 * lit)
        else m.glow()
      },
    })
  }
}

export function makeChladniBuilder(spec) {
  return (ctx, m) => {
    const { rng, height: H } = ctx
    const variant = spec.variant ?? 'plate'
    const sway = spec.sway ?? 0.22
    const yaw = rng.range(0, TAU)
    const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
    const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]
    // Vary harmonic Chladni eigenmodes per seed so every seed reveals a unique sand mandala!
    const modes = [[2, 5], [3, 5], [2, 7], [3, 4], [3, 7], [4, 7]]
    const [nMode, mMode] = rng.pick(modes)

    if (variant === 'plate') {
      const plan = ctx.once('plan', r => r.weighted({ pedestal: 3, tiered: 3, tiltedfan: 3, cluster: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.2, plan === 'tiltedfan' ? 'claws' : plan === 'cluster' ? 'sprawl' : 'corm', [[0, 0, 0]], sway)

      if (plan === 'tiered') {
        // 2-3 staggered overlapping Chladni discs climbing a curved branching bronze stem like resonant shelves!
        const topP = add([0, H * 0.82, 0], mul(dirX, H * 0.14))
        const spine = makeCurve([0, -H * 0.01, 0], topP, 12, mul(dirX, -H * 0.08))
        drawRod(m, spine, { radius: t => H * mix(0.056, 0.022, t), sides: 10, section: a => 1 + 0.14 * Math.cos(a * 6), H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        const tiers = 3
        for (let ti = 0; ti < tiers; ti++) {
          const idx = Math.round(mix(0.36, 0.96, ti / (tiers - 1)) * (spine.length - 1))
          const anc = spine[idx]
          const a = yaw + ti * 2.15
          const off = [Math.cos(a) * H * (ti === tiers - 1 ? 0.04 : 0.18), H * 0.05, Math.sin(a) * H * (ti === tiers - 1 ? 0.04 : 0.18)]
          const pC = add(anc, off)
          drawRod(m, [anc, pC], { radius: H * 0.022, sides: 7, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t) })
          const pR = H * mix(0.32, 0.22, ti / (tiers - 1))
          const pDir = norm([Math.cos(a) * 0.26, 0.95, Math.sin(a) * 0.26])
          const [nn, mm] = modes[(ti + 1) % modes.length]
          const { rimPts, nu } = drawChladniPlate(ctx, m, frame(pC, pDir), pR, { n: nn, mMode: mm, cup: 0.14, H, sway })
          const stride = Math.max(1, Math.round(nu / 4))
          for (let i = 0; i < nu; i += stride) {
            const b = rimPts[i], out = norm(sub(b, pC))
            drawTuningFork(ctx, m, frame(b, norm(add(out, mul(UP, 0.85)))), H * 0.18, H * 0.048, H * 0.0085, { H, sway, phase: (i / nu + ti * 0.3) % 1 })
          }
        }
      } else if (plan === 'tiltedfan') {
        // Dramatically steeply tilted giant Chladni acoustic dish braced by curved bronze tripod struts!
        const plateC = add([0, H * 0.56, 0], mul(dirX, H * 0.06))
        const plateR = H * 0.42
        const dishDir = norm(add(mul(UP, 0.58), mul(dirX, 0.81)))
        const pf = frame(plateC, dishDir, dirZ)
        const { rimPts, nu } = drawChladniPlate(ctx, m, pf, plateR, { n: nMode, mMode, cup: 0.12, doubleFace: true, H, sway })
        // Curved bronze cradle pedestal + 2 flanking brace struts
        drawRod(m, makeCurve([0, -H * 0.01, 0], plateC, 9, mul(dirX, -H * 0.12)), {
          radius: t => H * mix(0.058, 0.028, t), sides: 9, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        for (const sgn of [-1, 1]) {
          const idx = Math.round(((sgn > 0 ? 0.25 : 0.75)) * nu) % nu
          drawRod(m, makeCurve(mul(dirZ, sgn * H * 0.18), rimPts[idx], 7, mul(dirZ, sgn * H * 0.06)), {
            radius: t => H * mix(0.028, 0.014, t), sides: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
          })
        }
        const stride = Math.max(1, Math.round(nu / 7))
        for (let i = 0; i < nu; i += stride) {
          const b = rimPts[i]
          if (b[1] < plateC[1] - plateR * 0.35) continue
          const out = norm(add(sub(b, plateC), [0, plateR * 0.25, 0]))
          drawTuningFork(ctx, m, frame(b, out), H * 0.22, H * 0.055, H * 0.009, { H, sway, phase: i / nu })
        }
      } else if (plan === 'cluster') {
        // Bouquet of 3 unequal Chladni plates angled outward on sweeping curved bronze stalks!
        for (let i = 0; i < 3; i++) {
          const a = yaw + (i / 3) * TAU + rng.range(-0.2, 0.2)
          const h = H * (i === 0 ? 0.72 : rng.range(0.42, 0.58))
          const reach = H * (i === 0 ? 0.08 : rng.range(0.22, 0.3))
          const pos = [Math.cos(a) * reach, h, Math.sin(a) * reach]
          const r = H * (i === 0 ? 0.32 : rng.range(0.2, 0.25))
          drawRod(m, makeCurve([0, -H * 0.01, 0], pos, 9, [Math.cos(a) * H * 0.08, 0, Math.sin(a) * H * 0.08]), {
            radius: t => H * mix(0.044, 0.02, t), sides: 8, H, sway, paint: (t, ang, p, n) => paintAltarBronze(ctx, m, p, n, t),
          })
          const pDir = norm([Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42])
          const [nn, mm] = modes[(i + 2) % modes.length]
          const { rimPts, nu } = drawChladniPlate(ctx, m, frame(pos, pDir), r, { n: nn, mMode: mm, cup: 0.14, H, sway })
          for (let k = 0; k < 4; k++) {
            const idx = Math.round((k / 4) * nu) % nu
            const b = rimPts[idx], out = norm(sub(b, pos))
            drawTuningFork(ctx, m, frame(b, norm(add(out, mul(UP, 0.7)))), H * 0.17, H * 0.042, H * 0.008, { H, sway, phase: (k * 0.25 + i * 0.3) % 1 })
          }
        }
      } else {
        // 'pedestal': Tilted sculpted Chladni plate on sweeping fluted bronze stalk + asymmetric tuning-fork coronet
        const plateC = add([0, H * 0.64, 0], mul(dirX, H * rng.range(0.04, 0.12)))
        const plateR = H * 0.42
        const tiltDir = norm(add(UP, mul(dirX, rng.range(0.18, 0.38))))
        drawRod(m, makeCurve([0, -H * 0.01, 0], mad(plateC, tiltDir, -plateR * 0.03), 10, mul(dirX, -H * 0.06)), {
          radius: t => H * (0.088 * (1 - t) ** 1.3 + 0.03 + 0.032 * smooth(0.68, 0.95, t)),
          sides: ctx.sides(12), section: a => 1 + 0.14 * Math.cos(a * 6), H, sway, cap: 'none',
          paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        const { rimPts, nu } = drawChladniPlate(ctx, m, frame(plateC, tiltDir, dirZ), plateR, { n: nMode, mMode, cup: 0.16, H, sway })
        const stride = Math.max(1, Math.round(nu / Math.max(6, Math.round((spec.forks ?? 7) * ctx.fine))))
        for (let i = 0; i < nu; i += stride) {
          const base = rimPts[i]
          const out = norm(sub(base, plateC))
          const dir = norm(add(mul(out, 0.55), mul(tiltDir, 0.84)))
          drawTuningFork(ctx, m, frame(base, dir), H * rng.range(0.22, 0.3), H * 0.064, H * 0.01, { H, sway, phase: i / nu })
        }
      }
    } else if (variant === 'fan') {
      const plan = ctx.once('plan', r => r.weighted({ triptych: 3, cascade: 3, rosette: 3, spiral: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.18, plan === 'rosette' ? 'corm' : 'sprawl', [[0, 0, 0]], sway)

      const discs = plan === 'cascade'
        ? [
          { pos: add([0, H * 0.72, 0], mul(dirX, -H * 0.16)), dir: norm(add(mul(dirZ, 0.88), [0, 0.45, 0])), r: H * 0.28, m: modes[0] },
          { pos: add([0, H * 0.54, 0], mul(dirX, H * 0.08)), dir: norm(add(mul(dirZ, 0.88), [0, 0.42, 0])), r: H * 0.24, m: modes[1] },
          { pos: add([0, H * 0.36, 0], mul(dirX, H * 0.28)), dir: norm(add(mul(dirZ, 0.88), [0, 0.38, 0])), r: H * 0.19, m: modes[2] },
        ]
        : plan === 'rosette'
          ? Array.from({ length: 4 }, (_, i) => {
            const a = yaw + (i / 4) * TAU
            return { pos: [Math.cos(a) * H * 0.22, H * (0.42 + (i % 2) * 0.16), Math.sin(a) * H * 0.22], dir: norm([Math.cos(a) * 0.82, 0.56, Math.sin(a) * 0.82]), r: H * (i % 2 ? 0.24 : 0.2), m: modes[i % modes.length] }
          })
          : plan === 'spiral'
            ? Array.from({ length: 4 }, (_, i) => {
              const a = yaw + i * 1.15
              return { pos: [Math.cos(a) * H * (0.08 + i * 0.06), H * mix(0.32, 0.78, i / 3), Math.sin(a) * H * (0.08 + i * 0.06)], dir: norm([Math.cos(a) * 0.65, 0.74, Math.sin(a) * 0.65]), r: H * mix(0.26, 0.16, i / 3), m: modes[i % modes.length] }
            })
            : [
              { pos: add([0, H * 0.6, 0], mul(dirZ, H * 0.04)), dir: norm(add(mul(dirZ, 0.92), [0, 0.38, 0])), r: H * 0.32, m: [nMode, mMode] },
              { pos: add(mul(dirX, -H * 0.31), [0, H * 0.44, 0]), dir: norm(add(mul(dirZ, 0.82), add(mul(dirX, -0.44), [0, 0.34, 0]))), r: H * 0.22, m: modes[1] },
              { pos: add(mul(dirX, H * 0.31), [0, H * 0.46, 0]), dir: norm(add(mul(dirZ, 0.82), add(mul(dirX, 0.44), [0, 0.34, 0]))), r: H * 0.21, m: modes[2] },
            ]

      for (let i = 0; i < discs.length; i++) {
        const s = discs[i]
        drawRod(m, makeCurve([0, -H * 0.01, 0], s.pos, 8, [s.pos[0] * 0.18, -H * 0.04, s.pos[2] * 0.18]), {
          radius: t => H * mix(0.046, 0.02, t), sides: 8, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        const { rimPts, nu } = drawChladniPlate(ctx, m, frame(s.pos, s.dir), s.r, { n: s.m[0], mMode: s.m[1], cup: 0.1, doubleFace: true, H, sway })
        const upper = []
        for (let idx = 0; idx < nu; idx++) if (rimPts[idx][1] > s.pos[1] + s.r * 0.32) upper.push(idx)
        const cnt = i === 0 ? 5 : 3
        for (let k = 0; k < cnt && upper.length; k++) {
          const idx = upper[Math.min(upper.length - 1, Math.round((k + 0.5) / cnt * upper.length))]
          const anchor = rimPts[idx]
          const outD = norm(add(sub(anchor, s.pos), [0, s.r * 0.35, 0]))
          drawTuningFork(ctx, m, frame(anchor, outD), H * 0.17, H * 0.044, H * 0.008, { H, sway, phase: (i * 0.3 + k * 0.15) % 1, flexScale: 0.06 })
        }
      }
    } else if (variant === 'fork') {
      const plan = ctx.once('plan', r => r.weighted({ monolith: 3, chorus: 3, arch: 3, branched: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.24, plan === 'chorus' ? 'corm' : 'claws', [[0, 0, 0]], sway)

      if (plan === 'chorus') {
        // Sweeping organ-pipe chorus of 5-7 graduated tuning forks rising from a sculpted Chladni soundboard!
        const { rimPts, nu } = drawChladniPlate(ctx, m, frame([0, H * 0.06, 0], UP, dirX), H * 0.36, { n: nMode, mMode, cup: 0.05, H, sway })
        const cnt = rng.int(5, 7)
        for (let k = 0; k < cnt; k++) {
          const frac = k / Math.max(1, cnt - 1)
          const xOff = mix(-H * 0.26, H * 0.26, frac)
          const base = add([0, H * 0.075, 0], mul(dirX, xOff))
          const forkL = H * (0.48 + 0.44 * Math.sin(frac * Math.PI * 0.85 + 0.25))
          const tilt = mix(-0.22, 0.22, frac)
          const dir = norm(add(UP, mul(dirX, tilt)))
          drawTuningFork(ctx, m, frame(base, dir, dirZ), forkL, H * mix(0.08, 0.15, Math.sin(frac * Math.PI)), H * 0.013, { H, sway, phase: frac, flexStart: 0.45, flexScale: 0.05 })
        }
        void rimPts; void nu
      } else if (plan === 'branched') {
        // Tree-like bronze stem branching into fractal tuning-fork boughs cradling small Chladni medallions!
        const trunkTop = add([0, H * 0.34, 0], mul(dirX, H * 0.06))
        drawRod(m, makeCurve([0, -H * 0.01, 0], trunkTop, 8, mul(dirZ, H * 0.04)), {
          radius: t => H * mix(0.052, 0.028, t), sides: 8, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        drawChladniPlate(ctx, m, frame(trunkTop, UP, dirX), H * 0.2, { n: nMode, mMode, cup: 0.08, H, sway })
        const arms = rng.int(4, 5)
        for (let i = 0; i < arms; i++) {
          const a = yaw + (i / arms) * TAU + rng.range(-0.2, 0.2)
          const tilt = rng.range(0.32, 0.65)
          const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
          const base = add(trunkTop, [Math.cos(a) * H * 0.14, 0, Math.sin(a) * H * 0.14])
          drawTuningFork(ctx, m, frame(base, dir), H * rng.range(0.46, 0.64), H * rng.range(0.11, 0.16), H * 0.013, { H, sway, phase: i * 0.22, flexStart: 0.42, flexScale: 0.055 })
        }
      } else {
        // 'monolith' or 'arch'
        const baseR = H * 0.32
        const { rimPts, nu } = drawChladniPlate(ctx, m, frame([0, H * 0.055, 0], UP, dirX), baseR, { n: nMode, mMode, cup: 0.06, H, sway })
        const forkL = H * 0.9
        const mainTilt = plan === 'arch' ? 0.18 : 0.05
        const mainDir = norm(add(UP, mul(dirX, mainTilt)))
        const mf = frame([0, H * 0.05, 0], mainDir, dirZ)
        drawTuningFork(ctx, m, mf, forkL, H * 0.28, H * 0.02, { H, sway, phase: 0, flexStart: 0.56, flexScale: 0.05 })
        const discP = mad(mf.o, mf.y, H * 0.44), discR = H * 0.14
        drawRod(m, [mad(mf.o, mf.y, H * 0.15), discP], { radius: H * 0.012, sides: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        drawRod(m, [mad(discP, mf.x, -H * 0.14), discP, mad(discP, mf.x, H * 0.14)], { radius: H * 0.012, sides: 6, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        drawChladniPlate(ctx, m, frame(discP, mf.z, mf.x), discR, { n: 2, mMode: 4, cup: 0.04, doubleFace: true, H, sway })

        const stride = Math.max(1, Math.round(nu / 4))
        for (let k = 0; k < 4; k++) {
          const idx = (k * stride + Math.round(nu / 8)) % nu
          const base = rimPts[idx], out = norm([base[0], 0, base[2]])
          drawTuningFork(ctx, m, frame(base, norm([out[0] * 0.48, 0.88, out[2] * 0.48])), H * rng.range(0.46, 0.64), H * 0.13, H * 0.012, { H, sway, phase: k * 0.25, flexScale: 0.05 })
        }
      }
    } else {
      // 'wheel': 4 dramatic plans ('mandala', 'twinwheel', 'tilted', 'tower')
      const plan = ctx.once('plan', r => r.weighted({ mandala: 3, twinwheel: 3, tilted: 3, tower: 2 }))
      drawPhysicsBase(ctx, m, H, H * 0.22, plan === 'tilted' ? 'claws' : 'corm', [[0, 0, 0]], sway)

      if (plan === 'twinwheel') {
        // Interlocking perpendicular double Chladni wheels on a central bronze axle!
        const c = [0, H * 0.54, 0], R = H * 0.34
        drawRod(m, [[0, -H * 0.01, 0], [0, c[1] - R * 0.9, 0], c], { radius: t => H * mix(0.058, 0.026, t), sides: 8, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t) })
        const w1 = drawChladniPlate(ctx, m, frame(c, dirZ, dirX), R, { n: nMode, mMode, cup: 0.03, doubleFace: true, H, sway })
        drawChladniPlate(ctx, m, frame(c, dirX, dirZ), R * 0.84, { n: modes[2][0], mMode: modes[2][1], cup: 0.03, doubleFace: true, H, sway })
        const stride = Math.max(1, Math.round(w1.nu / 6))
        for (let i = 0; i < w1.nu; i += stride) {
          const anc = w1.rimPts[i]
          if (anc[1] < c[1] - R * 0.45) continue
          drawTuningFork(ctx, m, frame(anc, norm(sub(anc, c))), H * 0.17, H * 0.044, H * 0.0085, { H, sway, phase: i / w1.nu, flexScale: 0.06 })
        }
      } else if (plan === 'tower') {
        // Stacked vertical pair of graduated Chladni wheels along a slightly leaning curved mast!
        const c1 = [0, H * 0.36, 0], c2 = add([0, H * 0.74, 0], mul(dirX, H * 0.06))
        drawRod(m, makeCurve([0, -H * 0.01, 0], c2, 10, mul(dirX, -H * 0.04)), {
          radius: t => H * mix(0.056, 0.022, t), sides: 9, H, sway, paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        drawChladniPlate(ctx, m, frame(c1, dirZ, dirX), H * 0.28, { n: nMode, mMode, cup: 0.04, doubleFace: true, H, sway })
        const w2 = drawChladniPlate(ctx, m, frame(c2, dirZ, dirX), H * 0.2, { n: 2, mMode: 5, cup: 0.04, doubleFace: true, H, sway })
        const stride = Math.max(1, Math.round(w2.nu / 6))
        for (let i = 0; i < w2.nu; i += stride) {
          const anc = w2.rimPts[i]
          if (anc[1] < c2[1] - H * 0.08) continue
          drawTuningFork(ctx, m, frame(anc, norm(sub(anc, c2))), H * 0.15, H * 0.038, H * 0.008, { H, sway, phase: i / w2.nu, flexScale: 0.06 })
        }
      } else {
        // 'mandala' or 'tilted'
        const isTilted = plan === 'tilted'
        const wheelC = isTilted ? add([0, H * 0.56, 0], mul(dirX, H * 0.1)) : [0, H * 0.52, 0]
        const wheelR = H * 0.36
        const wf = frame(wheelC, isTilted ? norm(add(mul(dirZ, 0.85), [0, 0.52, 0])) : dirZ, dirX)
        const { rimPts, nu } = drawChladniPlate(ctx, m, wf, wheelR, { n: nMode, mMode, cup: 0.04, doubleFace: true, H, sway })

        let leftP = rimPts[0], rightP = rimPts[0], botP = rimPts[0]
        for (let i = 0; i < nu; i++) {
          const p = rimPts[i]
          if (dot(sub(p, wheelC), dirX) < dot(sub(leftP, wheelC), dirX)) leftP = p
          if (dot(sub(p, wheelC), dirX) > dot(sub(rightP, wheelC), dirX)) rightP = p
          if (p[1] < botP[1]) botP = p
        }
        drawRod(m, makeCurve([0, -H * 0.01, 0], botP, 7, mul(dirX, isTilted ? -H * 0.08 : 0)), {
          radius: t => H * mix(0.06, 0.028, t), sides: 10, H, sway, cap: 'none', paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
        })
        for (const [sgn, target] of [[-1, leftP], [1, rightP]]) {
          drawRod(m, makeCurve(mul(dirX, sgn * H * 0.16), target, 7, mul(dirX, sgn * H * 0.08)), {
            radius: t => H * mix(0.034, 0.018, t), sides: 7, H, sway, cap: 'none', paint: (t, a, p, n) => paintAltarBronze(ctx, m, p, n, t),
          })
        }
        const stride = Math.max(1, Math.round(nu / Math.max(8, Math.round((spec.forks ?? 8) * ctx.fine))))
        for (let i = 0; i < nu; i += stride) {
          const anchor = rimPts[i]
          if (anchor[1] < wheelC[1] - wheelR * 0.52) continue
          drawTuningFork(ctx, m, frame(anchor, norm(sub(anchor, wheelC))), H * 0.19, H * 0.048, H * 0.0085, { H, sway, phase: i / nu, flexScale: 0.06 })
        }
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
