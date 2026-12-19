// Cosmic, Magma & Glitch-Space Flora Engine for AstrobotanyJS.
// Four procedural 3D archetypes with zero-tear motion and zero static floating pieces:
//   1. makeAccretionBuilder  — Relativistic accretion-disc & polar-jet trees, quasars, wormholes, nebulae, supernovae, ringed planets & comet blooms
//   2. makeGeothermalBuilder — Pyroclastic hexagonal basalt vents, hydrothermal smokers, lava calderas & frosty nitrogen cryo-geyser spires
//   3. makeEscherBuilder     — Impossible Penrose triangle crowns, continuous Escher loop staircases, recursive ziggurat arbors & nested monolith frames
//   4. makeGlitchBuilder     — Stepped crystalline voxel canopies, scanline databend spires, pulsar dipole beacons & spiral-galaxy prism pinwheels
import {
  add, clamp, cross, curve, dist, dot, frame, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU,
} from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { closedTube, even, heatColor, HOLE_TINTS, recordLens, seal } from '../parts/singularity.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]

/** Build an orthonormal tilted axis from vertical by `tilt` radians along azimuth `az`. */
function tiltedAxis(az, tilt) {
  const s = Math.sin(tilt), c = Math.cos(tilt)
  return norm([Math.cos(az) * s, c, Math.sin(az) * s])
}

/**
 * Draw an outward-wound oriented 3D box with exact unit face normals.
 * `f` must be a right-handed frame `{ o, x, y, z }` where `cross(x, y) === z`.
 * `paint(faceId, u, v, p, n)` sets ink/glow/skin/root/bind/flex before each vertex.
 */
function drawBox(m, f, hx, hy, hz, paint, { glass = false } = {}) {
  const { o, x, y, z } = f
  const pt = (sx, sy, sz) => [
    o[0] + x[0] * sx * hx + y[0] * sy * hy + z[0] * sz * hz,
    o[1] + x[1] * sx * hx + y[1] * sy * hy + z[1] * sz * hz,
    o[2] + x[2] * sx * hx + y[2] * sy * hy + z[2] * sz * hz,
  ]
  // Each face: [faceId, normal, uAxis, vAxis, centerSign] with cross(uAxis, vAxis) = normal
  const faces = [
    ['px', x, z, y, [1, 0, 0]],
    ['nx', mul(x, -1), mul(z, -1), y, [-1, 0, 0]],
    ['py', y, x, mul(z, -1), [0, 1, 0]],
    ['ny', mul(y, -1), x, z, [0, -1, 0]],
    ['pz', z, mul(x, -1), y, [0, 0, 1]],
    ['nz', mul(z, -1), x, y, [0, 0, -1]],
  ]
  // Note: cross(x, z) = -y, so verify each face's corner order directly via cross(u, v) = normal:
  // px: cross(y, z) = +x -> U = y, V = z
  // nx: cross(z, y) = -x -> U = z, V = y
  // py: cross(z, x) = +y -> U = z, V = x
  // ny: cross(x, z) = -y -> U = x, V = z
  // pz: cross(x, y) = +z -> U = x, V = y
  // nz: cross(y, x) = -z -> U = y, V = x
  const faceDefs = [
    ['px', x, [0, 1, 0], [0, 0, 1], [1, 0, 0]],
    ['nx', mul(x, -1), [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    ['py', y, [0, 0, 1], [1, 0, 0], [0, 1, 0]],
    ['ny', mul(y, -1), [1, 0, 0], [0, 0, 1], [0, -1, 0]],
    ['pz', z, [1, 0, 0], [0, 1, 0], [0, 0, 1]],
    ['nz', mul(z, -1), [0, 1, 0], [1, 0, 0], [0, 0, -1]],
  ]
  void faces
  if (glass) m.glass(true)
  else m.thin(false)
  for (const [fid, n, uS, vS, cS] of faceDefs) {
    const corners = [
      [cS[0] - uS[0] - vS[0], cS[1] - uS[1] - vS[1], cS[2] - uS[2] - vS[2], 0, 0],
      [cS[0] + uS[0] - vS[0], cS[1] + uS[1] - vS[1], cS[2] + uS[2] - vS[2], 1, 0],
      [cS[0] + uS[0] + vS[0], cS[1] + uS[1] + vS[1], cS[2] + uS[2] + vS[2], 1, 1],
      [cS[0] - uS[0] + vS[0], cS[1] - uS[1] + vS[1], cS[2] - uS[2] + vS[2], 0, 1],
    ]
    const idx = []
    for (const [sx, sy, sz, u, v] of corners) {
      const p = pt(sx, sy, sz)
      paint(fid, u, v, p, n)
      idx.push(m.v(p[0], p[1], p[2], n[0], n[1], n[2]))
    }
    m.quad(idx[0], idx[1], idx[2], idx[3])
  }
  if (glass) m.glass(false)
}

/**
 * Draw a crisp square/rectangular structural beam between p0 and p1 (slightly extended at both ends for watertight joints).
 */
function drawBeam(m, p0, p1, halfW, halfD, hint, paint, { extend = 0, glass = false } = {}) {
  const diff = sub(p1, p0)
  const L = len(diff)
  if (L < 1e-5) return
  const dir = mul(diff, 1 / L)
  const mid = lerp(p0, p1, 0.5)
  const f = frame(mid, dir, hint)
  drawBox(m, f, halfW, L * 0.5 + extend, halfD, paint, { glass })
}

/**
 * Draw a faceted polygonal/hexagonal column (flat-shaded sides, optional beveled or spire cap) from p0 to p1.
 * Guaranteed outward normals and clean per-ring height parameter `t` in [0, 1].
 */
function drawFacetColumn(m, p0, p1, r0, r1, sides, segs, paint, {
  twist = 0, capTop = 'flat', capBot = 'flat', spireH = 0, bulge = 0, glass = false, hint = null,
} = {}) {
  const diff = sub(p1, p0)
  const L = len(diff)
  if (L < 1e-5) return
  const dir = mul(diff, 1 / L)
  const f = frame(p0, dir, hint)
  if (glass) m.glass(true)
  else m.thin(false)

  const ringPt = (k, sIdx, rad, hFrac) => {
    const a = (sIdx / sides) * TAU + twist * hFrac
    const ca = Math.cos(a), sa = Math.sin(a)
    const y = hFrac * L
    return [
      f.o[0] + f.x[0] * ca * rad + f.z[0] * sa * rad + f.y[0] * y,
      f.o[1] + f.x[1] * ca * rad + f.z[1] * sa * rad + f.y[1] * y,
      f.o[2] + f.x[2] * ca * rad + f.z[2] * sa * rad + f.y[2] * y,
    ]
  }
  const radAt = t => Math.max(1e-4, mix(r0, r1, t) * (1 + bulge * Math.sin(t * Math.PI)))

  // Flat-shaded faceted side quads
  for (let j = 0; j < segs; j++) {
    const t0 = j / segs, t1 = (j + 1) / segs
    const ra = radAt(t0), rb = radAt(t1)
    for (let i = 0; i < sides; i++) {
      const a0 = ringPt(j, i, ra, t0)
      const a1 = ringPt(j + 1, i, rb, t1)
      const b1 = ringPt(j + 1, (i + 1) % sides, rb, t1)
      const b0 = ringPt(j, (i + 1) % sides, ra, t0)
      const e1 = sub(a1, a0), e2 = sub(b0, a0)
      const cr = cross(e1, e2)
      const n = len(cr) > 1e-9 ? norm(cr) : f.x
      const u = (i + 0.5) / sides
      paint(t0, u, a0, n, 'side'); const v0 = m.v(a0[0], a0[1], a0[2], n[0], n[1], n[2])
      paint(t1, u, a1, n, 'side'); const v1 = m.v(a1[0], a1[1], a1[2], n[0], n[1], n[2])
      paint(t1, u, b1, n, 'side'); const v2 = m.v(b1[0], b1[1], b1[2], n[0], n[1], n[2])
      paint(t0, u, b0, n, 'side'); const v3 = m.v(b0[0], b0[1], b0[2], n[0], n[1], n[2])
      m.quad(v0, v1, v2, v3)
    }
  }

  // Top cap
  if (capTop === 'flat') {
    const topC = mad(p0, dir, L)
    const n = dir
    paint(1, 0.5, topC, n, 'top')
    const cIdx = m.v(topC[0], topC[1], topC[2], n[0], n[1], n[2])
    const ringIdx = []
    for (let i = 0; i < sides; i++) {
      const p = ringPt(segs, i, radAt(1), 1)
      paint(1, i / sides, p, n, 'top')
      ringIdx.push(m.v(p[0], p[1], p[2], n[0], n[1], n[2]))
    }
    for (let i = 0; i < sides; i++) m.tri(cIdx, ringIdx[(i + 1) % sides], ringIdx[i])
  } else if (capTop === 'spire') {
    const apex = mad(p0, dir, L + (spireH || r1 * 1.45))
    for (let i = 0; i < sides; i++) {
      const pa = ringPt(segs, i, radAt(1), 1)
      const pb = ringPt(segs, (i + 1) % sides, radAt(1), 1)
      const cr = cross(sub(apex, pa), sub(pb, pa))
      const n = len(cr) > 1e-9 ? norm(cr) : dir
      const u = (i + 0.5) / sides
      paint(1, u, pa, n, 'spire'); const ia = m.v(pa[0], pa[1], pa[2], n[0], n[1], n[2])
      paint(1, u, apex, n, 'spire'); const ic = m.v(apex[0], apex[1], apex[2], n[0], n[1], n[2])
      paint(1, u, pb, n, 'spire'); const ib = m.v(pb[0], pb[1], pb[2], n[0], n[1], n[2])
      m.tri(ia, ic, ib)
    }
  }

  // Bottom cap
  if (capBot === 'flat') {
    const n = mul(dir, -1)
    paint(0, 0.5, p0, n, 'bot')
    const cIdx = m.v(p0[0], p0[1], p0[2], n[0], n[1], n[2])
    const ringIdx = []
    for (let i = 0; i < sides; i++) {
      const p = ringPt(0, i, radAt(0), 0)
      paint(0, i / sides, p, n, 'bot')
      ringIdx.push(m.v(p[0], p[1], p[2], n[0], n[1], n[2]))
    }
    for (let i = 0; i < sides; i++) m.tri(cIdx, ringIdx[i], ringIdx[(i + 1) % sides])
  }
  if (glass) m.glass(false)
}

/**
 * Draw a smooth curved structural stalk in world space with per-ring zero-tear binding.
 * Returns the evenly resampled centerline points `P` so children attach at exact coordinates & flex!
 */
function cosmicStalk(ctx, m, pts, r0, r1, {
  f0 = 0, f1 = 0.25, ph = 0, ribs = 6, ribAmp = 0.1, dark = 0.35, glow = 0.28, glowCol,
  sides = 8, flare = 0.55, twist = 0, cap = 'round', pearl = 0.22,
} = {}) {
  const { pal, lit, height: H } = ctx
  const P = even(pts, Math.max(6, pts.length - 1))
  const fs = frames(P), N = P.length - 1
  const tri0 = m.solid.length
  const gc = glowCol ?? pal.glow
  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(sides), cap, twist,
    radius: t => Math.max(H * 0.003, mix(r0, r1, t ** 0.85) * (1 + flare * Math.exp(-t * 11))),
    section: ribs ? a => 1 - ribAmp * Math.abs(Math.cos(a * ribs * 0.5)) ** 2 : undefined,
    paint: (t, a, p) => {
      const f = mix(f0, f1, t)
      const c = pal.stemAt(clamp(0.08 + t * 0.65)).map(v => v * dark)
      const ridge = ribs ? smooth(0.74, 1, Math.abs(Math.sin(a * ribs * 0.5))) : 0
      const q = P[Math.min(N, Math.round(t * N))]
      m.root(q, UP, false).bind(f, ph).flex(0)
        .skin(0.28, 0.62, pearl)
        .ink(ctx.mark(c, p, t), clamp(0.45 + 0.55 * smooth(0, H * 0.14, p[1])))
        .glow(gc, (smooth(0.55, 1, t) * glow + ridge * glow * 0.6) * lit)
    },
  })
  seal(m, tri0)
  return P
}

/**
 * Draw grounded radiating buttress roots or a stepped basalt plinth at y = 0 so minY === 0 and 0 floating pieces.
 */
function cosmicBase(ctx, m, baseR, H, style, { dark = 0.32, glowCol, ribs = 6 } = {}) {
  const { rng, pal, lit } = ctx
  const gc = glowCol ?? pal.glow
  const darkCol = pal.base.map(v => 0.015 + v * dark)
  m.at()

  if (style === 'plinth') {
    // Stepped hexagonal/octagonal basalt architectural pedestal
    const tiers = 3
    for (let i = 0; i < tiers; i++) {
      const y0 = i * H * 0.032
      const y1 = (i + 1) * H * 0.034
      const rad = baseR * mix(1.9, 1.08, i / (tiers - 1))
      drawFacetColumn(m, [0, y0, 0], [0, y1, 0], rad, rad * 0.96, ribs, 1, (t, u, p, n, kind) => {
        const edge = kind === 'top' ? 0.55 : smooth(0.75, 1, t) * 0.45
        m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0)
          .skin(0.22, 0.72, 0.25)
          .ink(mixc(darkCol, pal.stem, 0.2 + i * 0.15), 0.55 + 0.35 * (i / tiers))
          .glow(gc, edge * 0.38 * lit)
      })
    }
  } else if (style === 'crystals') {
    // Radiating grounded crystal buttress shards around the foot
    const n = ctx.k(7, 5)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng.range(-0.18, 0.18)
      const tilt = rng.range(0.32, 0.62)
      const lenC = H * rng.range(0.11, 0.19)
      const rC = baseR * rng.range(0.45, 0.75)
      const p0 = [Math.cos(a) * baseR * 0.42, 0, Math.sin(a) * baseR * 0.42]
      const p1 = add(p0, [Math.cos(a) * Math.sin(tilt) * lenC, Math.cos(tilt) * lenC, Math.sin(a) * Math.sin(tilt) * lenC])
      drawFacetColumn(m, p0, p1, rC, rC * 0.55, 6, 2, (t, u, p, n, kind) => {
        m.root([p0[0], 0, p0[2]], UP, false).bind(t * 0.03, 0).flex(0)
          .skin(0.62, 0.92, 0.45)
          .ink(mixc(pal.base, pal.disc, 0.25 + t * 0.55), 0.6 + 0.4 * t)
          .glow(gc, (kind === 'spire' ? 0.72 : 0.25 + t * 0.4) * lit)
      }, { capTop: 'spire', capBot: 'flat', spireH: rC * 1.1 })
    }
    // Central foot disc sealing y=0
    drawFacetColumn(m, [0, 0, 0], [0, H * 0.055, 0], baseR * 1.35, baseR * 0.95, 6, 1, (t, u, p) => {
      m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0)
        .skin(0.45, 0.85, 0.35).ink(pal.base, 0.58).glow(gc, 0.25 * lit)
    })
  } else {
    // Organic clawed obsidian root buttresses anchored cleanly at y = 0
    const n = ctx.k(6, 4)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng.range(-0.22, 0.22)
      const reach = Math.max(baseR * 2.5, H * rng.range(0.14, 0.22))
      const rise = H * rng.range(0.08, 0.14)
      const out = [Math.cos(a), 0, Math.sin(a)]
      const pts = curve([
        [out[0] * baseR * 0.25, rise, out[2] * baseR * 0.25],
        [out[0] * reach * 0.52, rise * 0.55, out[2] * reach * 0.52],
        [out[0] * reach * 0.88, H * 0.018, out[2] * reach * 0.88],
        [out[0] * reach, 0.002, out[2] * reach],
      ], ctx.k(8, 5))
      const tri0 = m.solid.length
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(6), cap: 'round',
        radius: t => Math.max(H * 0.004, baseR * mix(0.68, 0.16, t)),
        paint: (t, ang, p) => {
          m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0)
            .skin(0.28, 0.62, 0.2).ink(mixc(darkCol, pal.stem, 0.25 * (1 - t)), 0.5 + 0.4 * (1 - t))
            .glow(gc, smooth(0.55, 1, Math.cos(ang)) * (1 - t * 0.6) * 0.32 * lit)
        },
      })
      seal(m, tri0)
    }
  }
}

/** Draw a smooth UV sphere at `center` with radius `[rx, ry, rz]` aligned to frame `f`. */
function drawEllipsoid(m, f, rx, ry, rz, nu, nv, paint, { glass = false } = {}) {
  surface(m, nu, nv, (u, v) => {
    const th = u * TAU
    const ph = (v - 0.5) * Math.PI
    const cp = Math.cos(ph), sp = Math.sin(ph)
    const lx = Math.cos(th) * cp * rx
    const ly = sp * ry
    const lz = Math.sin(th) * cp * rz
    return [
      f.o[0] + f.x[0] * lx + f.y[0] * ly + f.z[0] * lz,
      f.o[1] + f.x[1] * lx + f.y[1] * ly + f.z[1] * lz,
      f.o[2] + f.x[2] * lx + f.y[2] * ly + f.z[2] * lz,
    ]
  }, { loop: true, glass, paint })
}

// =================================================================================================
// 1. ACCRETION-DISC & POLAR-JET TREES (accretion, quasar, wormhole, nebula, supernova, ringplanet, comet)
// =================================================================================================
export function makeAccretionBuilder(spec) {
  return function buildAccretion(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const kind = spec.kind ?? 'accretion'
    const a0 = rng.range(0, TAU)
    const stemScale = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const headScale = clamp(g.tipSize ?? 1, 0.65, 1.45)
    const r0 = clamp(H * (spec.girth ?? 0.036), H * 0.016, H * 0.068)
    const stemFlex = spec.stemFlex ?? 0.16
    const heat = clamp(g.discHeat ?? spec.heat ?? 0.62)
    const tint = spec.tint ?? (rng.chance(0.35) ? rng.pick(HOLE_TINTS.slice(1)) : [1, 1, 1])
    const gc1 = spec.useHeat ? heatColor(heat, tint) : pal.glow
    const gc2 = spec.useHeat ? heatColor(clamp(heat + 0.25), tint) : pal.glow2
    const darkCol = pal.base.map(v => 0.015 + v * 0.26)
    const coreCol = spec.voidCore ? [0.008, 0.008, 0.014] : pal.throat

    // Grounded roots / pedestal
    cosmicBase(ctx, m, r0 * 1.15, H, spec.baseStyle ?? 'roots', { dark: 0.32, glowCol: gc1 })

    const coreY = H * clamp((spec.coreY ?? 0.56) * mix(0.84, 1.1, (stemScale - 0.45) / 1.55), 0.36, 0.72)
    const coreR = H * (spec.coreR ?? 0.095) * headScale
    const leanR = H * (spec.lean ?? 0.04)
    const C = [Math.cos(a0) * leanR, coreY, Math.sin(a0) * leanR]
    const crownAnchor = [C[0], C[1] - coreR * 0.95, C[2]]

    const tiltMag = (spec.discTilt ?? 0.32) * (rng.chance(0.5) ? 1 : -1)
    const discAxis = tiltedAxis(a0 + 0.55, Math.abs(tiltMag))
    const dF = frame(C, discAxis)

    // Helper: lock rigid crown organs to the exact top-of-trunk sway (`bind(stemFlex, 0)`, `flex(0)`)
    const lockCrown = (p = crownAnchor) => m.root(p, UP, false).bind(stemFlex, 0).flex(0)

    // --- TRUNK TOPOLOGY ---
    if (kind === 'wormhole') {
      // Twin-chalice hyperbolic spacetime throat rooted at y=0, narrowing to waist C, flaring to upper mouth!
      const waistR = coreR * 1.15
      const mouthR = H * 0.28 * headScale
      const topY = Math.min(H * 0.96, coreY + H * 0.38)
      const nRibs = ctx.k(10, 7)
      const segs = ctx.k(24, 14)
      for (let i = 0; i < nRibs; i++) {
        const ang0 = a0 + (i / nRibs) * TAU
        const pts = Array.from({ length: segs + 1 }, (_, k) => {
          const t = k / segs
          const s = (t - 0.5) * 2
          const rad = mix(waistR, mouthR, s * s) * (t < 0.1 ? mix(0.85, 1.0, t / 0.1) : 1)
          const ang = ang0 + t * Math.PI * 0.85
          return [Math.cos(ang) * rad, t * topY, Math.sin(ang) * rad]
        })
        const tri0 = m.solid.length
        tube(m, pts, {
          keepRoot: true, sides: ctx.sides(6), cap: 'round',
          radius: t => Math.max(H * 0.005, r0 * mix(0.58, 0.32, Math.abs(t - 0.5) * 2)),
          paint: (t, ang, p) => {
            const waistGlow = Math.exp(-(((t - 0.5) * 3.6) ** 2))
            const fl = clamp(p[1] / topY) * stemFlex
            m.root([0, p[1], 0], UP, false).bind(fl, 0).flex(0)
              .skin(0.28, 0.82, 0.38)
              .ink(mixc(darkCol, pal.disc, waistGlow * 0.55), 0.55 + 0.45 * waistGlow)
              .glow(waistGlow > 0.45 ? gc2 : gc1, (0.25 + 0.72 * waistGlow) * lit)
          },
        })
        seal(m, tri0)
      }
      // Upper and lower luminous mouth rings welded directly across all meridian ribs
      for (const [yy, rr] of [[H * 0.04, mouthR * 0.92], [coreY, waistR * 1.02], [topY, mouthR * 0.99]]) {
        const rSegs = ctx.k(28, 16)
        const rPts = Array.from({ length: rSegs }, (_, i) => {
          const a = (i / rSegs) * TAU
          return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
        })
        closedTube(m, rPts, {
          keepRoot: true, sides: ctx.sides(6),
          radius: () => Math.max(H * 0.006, r0 * 0.42),
          paint: (t, ang, p) => {
            m.root([0, p[1], 0], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
              .skin(0.32, 0.88, 0.45).ink(pal.rim, 0.75).glow(gc2, 0.72 * lit)
          },
        })
      }
      // Translucent spacetime throat membrane spanning between lower and upper mouths
      surface(m, ctx.k(24, 14), ctx.k(16, 10), (u, v) => {
        const s = (v - 0.5) * 2
        const rad = mix(waistR * 0.92, mouthR * 0.94, s * s)
        const a = u * TAU + v * Math.PI * 0.5
        return [Math.cos(a) * rad, mix(H * 0.04, topY, v), Math.sin(a) * rad]
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => {
          const wg = Math.exp(-(((v - 0.5) * 3.4) ** 2))
          const grid = Math.pow(Math.abs(Math.cos(u * TAU * nRibs * 0.5)), 12)
          m.root([0, p[1], 0], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
            .skin(0.84, 0.92, 0.55).ink(mixc(pal.disc, pal.rim, wg), 0.75)
            .glow(wg > 0.5 ? gc2 : gc1, clamp(wg * 0.65 + grid * 0.45) * lit)
        },
      })
      // Central event-horizon throat seed bridged by 4 equatorial spokes to the waist ring
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * TAU
        const pOut = [Math.cos(a) * waistR * 1.02, coreY, Math.sin(a) * waistR * 1.02]
        const tri0 = m.solid.length
        tube(m, [C, lerp(C, pOut, 0.5), pOut], {
          keepRoot: true, sides: 5, cap: 'round',
          radius: () => Math.max(H * 0.004, r0 * 0.28),
          paint: (t, ang, p) => {
            m.root([0, p[1], 0], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
              .skin(0.25, 0.8, 0.35).ink(darkCol, 0.7).glow(gc2, (0.4 + 0.5 * t) * lit)
          },
        })
        seal(m, tri0)
      }
      const hostVert = m.n
      drawEllipsoid(m, frame(C, UP), coreR * 0.62, coreR * 0.62, coreR * 0.62, ctx.k(16, 10), ctx.k(10, 6), (u, v, p) => {
        m.root([0, p[1], 0], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
          .skin(0.1, 0.98, 0.5).ink([0.006, 0.006, 0.012], 0.9).glow(gc2, 0.14 * lit)
      })
      if (spec.lens) {
        recordLens(ctx, {
          p: C, r: coreR * 0.65, axis: UP, heat, spin: 1.15, tint, discOut: 3.1,
          seed: rng.range(0, 90), host: hostVert, along: 0,
        })
      }
      m.at()
      return
    }

    if (kind === 'quasar') {
      // Twin braided magnetic-field trunks twisting up to the quasar engine core
      const segs = ctx.k(24, 12)
      for (let s = 0; s < 2; s++) {
        const pts = Array.from({ length: segs + 1 }, (_, i) => {
          const t = i / segs
          const rad = r0 * 1.55 * Math.sin(t * Math.PI * 0.92) * (1 - t * 0.35)
          const ang = a0 + s * Math.PI + t * TAU * 1.65
          return [mix(0, C[0], t) + Math.cos(ang) * rad, t * C[1], mix(0, C[2], t) + Math.sin(ang) * rad]
        })
        cosmicStalk(ctx, m, pts, r0 * 0.92, r0 * 0.45, {
          f0: 0, f1: stemFlex, ph: 0, ribs: 5, dark: 0.3, glow: 0.45, glowCol: gc1, sides: 7, flare: 0.65,
        })
      }
    } else if (kind === 'nebula') {
      // Three "Pillars of Creation" fluted molecular-cloud columns converging under the nebula crown
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k / 3) * TAU
        const spreadR = k === 0 ? 0 : H * 0.095
        const topP = add(C, [Math.cos(a) * coreR * 0.55, -coreR * 0.5, Math.sin(a) * coreR * 0.55])
        const pts = curve([
          [Math.cos(a) * spreadR, 0, Math.sin(a) * spreadR],
          [Math.cos(a) * spreadR * 1.15, coreY * 0.45, Math.sin(a) * spreadR * 1.15],
          topP,
          C,
        ], ctx.k(16, 9))
        cosmicStalk(ctx, m, pts, r0 * (k === 0 ? 1.25 : 0.85), r0 * 0.52, {
          f0: 0, f1: stemFlex, ph: 0, ribs: 7, ribAmp: 0.16, dark: 0.34, glow: 0.35, glowCol: gc1, sides: 8, flare: 0.7,
        })
      }
    } else {
      // Sweeping sculpted obsidian trunk climbing cleanly from y = 0 directly into C
      const swayDir = [Math.cos(a0 + 1.1), 0, Math.sin(a0 + 1.1)]
      const pts = curve([
        [0, 0, 0],
        [swayDir[0] * H * 0.055, coreY * 0.34, swayDir[2] * H * 0.055],
        [C[0] - swayDir[0] * H * 0.03, coreY * 0.72, C[2] - swayDir[2] * H * 0.03],
        crownAnchor,
        C,
      ], ctx.k(20, 11))
      cosmicStalk(ctx, m, pts, r0 * 1.2, r0 * 0.52, {
        f0: 0, f1: stemFlex, ph: 0, ribs: 6, dark: 0.34, glow: 0.35, glowCol: gc1, sides: 8, flare: 0.65,
      })
    }

    // --- CORE SPHERE / EVENT HORIZON / BANDED PLANET / COMET NUCLEUS ---
    const hostVert = m.n
    const oblate = kind === 'ringplanet' ? 0.76 : 1.0
    const nuCore = ctx.k(20, 12), nvCore = ctx.k(12, 7)
    drawEllipsoid(m, dF, coreR, coreR * oblate, coreR, nuCore, nvCore, (u, v, p) => {
      lockCrown(p)
      if (kind === 'ringplanet') {
        // Banded atmospheric gas-giant stripes + glowing storm eye
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 9 + Math.sin(u * TAU * 2) * 0.35)
        const storm = Math.exp(-(((v - 0.42) * 8) ** 2 + (Math.sin((u - 0.25) * Math.PI) * 5) ** 2))
        const col = mixc(mixc(pal.stem, pal.disc, band), pal.tip, storm * 0.75)
        m.skin(0.45, 0.78, 0.38).ink(col, 0.72 + 0.28 * band).glow(storm > 0.35 ? gc2 : gc1, (0.14 + 0.65 * storm) * lit)
      } else if (kind === 'comet') {
        const crack = Math.pow(Math.abs(Math.sin(u * TAU * 4 + v * 5)), 8)
        m.skin(0.52, 0.9, 0.45).ink(mixc(pal.base, pal.rim, 0.35 + crack * 0.6), 0.72)
          .glow(gc2, (0.38 + 0.6 * crack) * lit)
      } else if (spec.voidCore) {
        // Dark obsidian event-horizon seed with subtle glowing photon rim
        const eq = 1 - Math.abs(v - 0.5) * 2
        m.skin(0.08, 0.98, 0.55).ink(coreCol, 0.95).glow(gc2, smooth(0.75, 1, eq) * 0.32 * lit)
      } else {
        const pulse = Math.sin(v * Math.PI)
        m.skin(0.68, 0.9, 0.42).ink(mixc(pal.throat, pal.tip, pulse), 0.85).glow(gc2, (0.55 + 0.45 * pulse) * lit)
      }
    })

    if (spec.lens) {
      recordLens(ctx, {
        p: C, r: coreR * 0.92, axis: discAxis, heat, spin: spec.spin ?? 1.25, tint,
        discOut: spec.discOut ?? 3.6, seed: rng.range(0, 90), host: hostVert, along: 0,
      })
    }

    // --- RELATIVISTIC SPIRAL-ARM ACCRETION DISC / PLANETARY RINGS / COMET TAILS ---
    if (kind === 'ringplanet') {
      // 3 concentric tilted Cassini-gap flat ring bands bridged by 4 swept shepherd-moon struts!
      const rings = [
        [coreR * 1.38, coreR * 1.92, 0.72],
        [coreR * 2.08, coreR * 2.86, 0.92],
        [coreR * 3.04, coreR * 3.45, 0.55],
      ]
      const rOuter = rings[rings.length - 1][1]
      // 4 equatorial shepherd-moon struts spanning from inside coreR to rOuter
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * TAU
        const pIn = add(C, add(mul(dF.x, Math.cos(a) * coreR * 0.8), mul(dF.z, Math.sin(a) * coreR * 0.8)))
        const pOut = add(C, add(mul(dF.x, Math.cos(a) * rOuter * 0.98), mul(dF.z, Math.sin(a) * rOuter * 0.98)))
        const tri0 = m.solid.length
        tube(m, [pIn, lerp(pIn, pOut, 0.5), pOut], {
          keepRoot: true, sides: 5, cap: 'round',
          radius: t => Math.max(H * 0.003, coreR * mix(0.11, 0.055, t)),
          paint: (t, ang, p) => {
            lockCrown(p)
            m.skin(0.32, 0.82, 0.35).ink(darkCol, 0.72).glow(gc1, (0.28 + 0.45 * t) * lit)
          },
        })
        seal(m, tri0)
        // Tiny glowing shepherd moon sitting right on the Cassini gap strut!
        const moonP = lerp(pIn, pOut, 0.62)
        drawEllipsoid(m, frame(moonP, UP), coreR * 0.14, coreR * 0.14, coreR * 0.14, 8, 6, (u, v, p) => {
          lockCrown(p)
          m.skin(0.55, 0.92, 0.45).ink(pal.tip, 0.9).glow(gc2, 0.78 * lit)
        })
      }
      // Concentric flat double-sided iridescent ring discs
      for (let ri = 0; ri < rings.length; ri++) {
        const [rIn, rOut, bright] = rings[ri]
        surface(m, ctx.k(32, 18), 3, (u, v) => {
          const a = u * TAU
          const rad = mix(rIn, rOut, v)
          const waveY = Math.sin(a * 4 + ri) * coreR * 0.025
          return add(C, add(add(mul(dF.x, Math.cos(a) * rad), mul(dF.z, Math.sin(a) * rad)), mul(dF.y, waveY)))
        }, {
          loop: true, thin: true,
          paint: (u, v, p) => {
            lockCrown(p)
            const ringlets = 0.5 + 0.5 * Math.sin(v * Math.PI * 5 + ri * 1.4)
            const edge = 1 - Math.abs(v - 0.5) * 1.8
            const col = mixc(pal.disc, pal.rim, ringlets * 0.7 + ri * 0.12)
            m.skin(0.75, 0.88, 0.55).ink(col, 0.78).glow(ri === 1 ? gc2 : gc1, clamp((0.28 + 0.55 * ringlets) * bright * (0.6 + 0.4 * edge)) * lit)
          },
        })
      }
    } else if (kind === 'comet') {
      // Twin sweeping curved cometary tails (sharp glowing ion plume + wider curved dust veil) anchored inside nucleus!
      const sweepDir = norm([Math.cos(a0) * 0.75, 0.66, Math.sin(a0) * 0.75])
      const tailF = frame(C, sweepDir)
      const tailLen = H * 0.52 * headScale
      // Narrow blue-white ion tail + helical core filament
      for (let strand = 0; strand < 3; strand++) {
        const sAng = (strand / 3) * TAU
        const wMax = coreR * (strand === 0 ? 1.15 : 0.78)
        const lenK = strand === 0 ? 1.0 : 0.86
        surface(m, ctx.k(6, 4), ctx.k(16, 9), (u, v) => {
          const s = (u - 0.5) * 2
          const w = mix(coreR * 0.45, wMax, Math.pow(v, 0.72)) * (1 - v * 0.25)
          const curveX = Math.sin(v * Math.PI * 0.75) * tailLen * (strand === 0 ? 0.08 : 0.22) * (strand === 2 ? -1 : 1)
          const curveZ = Math.cos(sAng) * s * w + Math.sin(v * Math.PI * 2 + strand) * coreR * 0.18 * v
          const off = add(add(mul(tailF.y, v * tailLen * lenK), mul(tailF.x, curveX + Math.sin(sAng) * s * w)), mul(tailF.z, curveZ))
          return add(C, off)
        }, {
          thin: true,
          paint: (u, v, p) => {
            const x = Math.abs(u - 0.5) * 2
            const coreBeam = 1 - smooth(0, 0.65, x)
            m.root(C, sweepDir, true).bind(stemFlex, 0).flex(H * 0.055, v, strand * 0.31)
              .skin(0.82, 0.88, 0.5).ink(mixc(pal.tip, pal.disc, v), 0.85)
              .glow(strand === 0 ? gc2 : gc1, clamp((1 - v * 0.55) * (0.45 + 0.55 * coreBeam)) * lit)
          },
        })
      }
      // Translucent glass coma hood enveloping the front of the comet nucleus
      drawEllipsoid(m, tailF, coreR * 1.48, coreR * 1.65, coreR * 1.48, ctx.k(16, 10), ctx.k(10, 6), (u, v, p) => {
        lockCrown(p)
        m.skin(0.88, 0.94, 0.62).ink(pal.rim, 0.78).glow(gc1, (0.35 + 0.45 * (1 - v)) * lit)
      }, { glass: true })
    } else if (kind === 'nebula' || kind === 'supernova') {
      // Multi-layered translucent glass nebula / supernova shock shells + equatorial filament ribs + tethered proto-stars
      const shellR = H * (kind === 'supernova' ? 0.27 : 0.25) * headScale
      const nShells = 2
      for (let sh = 0; sh < nShells; sh++) {
        const sR = shellR * (sh === 0 ? 0.72 : 1.0)
        const pinch = kind === 'nebula' ? 0.38 : 0.12
        surface(m, ctx.k(24, 14), ctx.k(16, 10), (u, v) => {
          const th = u * TAU, ph = (v - 0.5) * Math.PI
          const cp = Math.cos(ph), sp = Math.sin(ph)
          const ruffle = 1 + 0.14 * Math.sin(th * 5 + sh * 2.1) * cp + 0.1 * Math.cos(ph * 4)
          const waist = 1 - pinch * Math.exp(-(((v - 0.5) * 4.2) ** 2))
          const rr = sR * ruffle * waist
          return add(C, add(add(mul(dF.x, Math.cos(th) * cp * rr), mul(dF.z, Math.sin(th) * cp * rr)), mul(dF.y, sp * sR * (kind === 'nebula' ? 1.22 : 0.96) * ruffle)))
        }, {
          loop: true, glass: true,
          paint: (u, v, p) => {
            lockCrown(p)
            const ridge = Math.pow(Math.abs(Math.sin(u * TAU * 5 + v * 4)), 6)
            m.skin(0.86, 0.92, 0.58)
              .ink(mixc(pal.disc, pal.rim, sh * 0.4 + ridge * 0.5), 0.8)
              .glow(sh === 0 ? gc2 : gc1, clamp(0.32 + ridge * 0.58) * lit)
          },
        })
      }
      // Radiating shock-wave filament struts connecting core -> outer shell + tethered glowing proto-star nodes
      const nRays = ctx.k(10, 6)
      for (let i = 0; i < nRays; i++) {
        const a = a0 + (i / nRays) * TAU
        const elev = ((i % 3) - 1) * 0.45
        const rayDir = norm(add(add(mul(dF.x, Math.cos(a) * Math.cos(elev)), mul(dF.z, Math.sin(a) * Math.cos(elev))), mul(dF.y, Math.sin(elev))))
        const rLen = shellR * (kind === 'supernova' ? rng.range(1.08, 1.36) : rng.range(0.75, 1.05))
        const pOut = mad(C, rayDir, rLen)
        const tri0 = m.solid.length
        tube(m, [C, mad(C, rayDir, rLen * 0.5), pOut], {
          keepRoot: true, sides: 5, cap: 'point',
          radius: t => Math.max(H * 0.003, r0 * mix(0.36, 0.08, t)),
          paint: (t, ang, p) => {
            lockCrown(p)
            m.skin(0.42, 0.85, 0.4).ink(mixc(darkCol, pal.tip, t), 0.78).glow(gc2, (0.35 + 0.62 * t) * lit)
          },
        })
        seal(m, tri0)
        // Glowing proto-star knot seated cleanly on the ray
        const starP = mad(C, rayDir, rLen * 0.72)
        drawEllipsoid(m, frame(starP, rayDir), coreR * 0.22, coreR * 0.22, coreR * 0.22, 8, 6, (u, v, p) => {
          lockCrown(p)
          m.skin(0.6, 0.95, 0.45).ink(pal.tip, 0.95).glow(gc2, 0.9 * lit)
        })
      }
    } else {
      // ACCRETION & QUASAR: Relativistic glowing spiral-arm canopy discs rooted inside coreR!
      const nArms = spec.arms ?? 5
      const discOut = H * (spec.discOut ?? 0.36) * headScale
      const turns = spec.turns ?? 1.15
      const rIn = coreR * 0.74
      for (let i = 0; i < nArms; i++) {
        const armA = a0 + (i / nArms) * TAU
        const wMax = discOut * (spec.armWidth ?? 0.24)
        surface(m, ctx.k(6, 4), ctx.k(18, 10), (u, v) => {
          const s = (u - 0.5) * 2
          const rad = mix(rIn, discOut, Math.pow(v, 0.9))
          const ang = armA + v * TAU * turns
          const w = wMax * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.88)) ** 0.65 * (1 - v * 0.18)
          const ca = Math.cos(ang), sa = Math.sin(ang)
          // Spiral arm sweeps tangentially with gentle relativistic warp
          const rx = ca * rad - sa * s * w * 0.48
          const rz = sa * rad + ca * s * w * 0.48
          const ry = Math.sin(v * Math.PI * 2 + i) * coreR * 0.16 + s * w * 0.12
          return add(C, add(add(mul(dF.x, rx), mul(dF.z, rz)), mul(dF.y, ry)))
        }, {
          thin: true,
          paint: (u, v, p) => {
            const edge = Math.abs(u - 0.5) * 2
            const hot = (1 - v * 0.65) * (1 - edge * 0.55)
            // Rooted strictly inside core at v=0 -> flex(amp, v, ph) has ZERO drift at v=0!
            m.root(C, discAxis, true).bind(stemFlex, 0).flex(H * 0.032, v, i / nArms)
              .skin(0.68, 0.86, 0.48)
              .ink(mixc(pal.tip, mixc(pal.disc, pal.stem, v), clamp(v * 0.85 + edge * 0.25)), 0.72 + 0.28 * (1 - v))
              .glow(v < 0.35 ? gc2 : gc1, clamp(0.35 + hot * 0.65) * lit)
          },
        })
      }

      // Inner blazing photon collar ring bridged solidly into core via 4 short struts
      const photonR = coreR * 1.42
      const pSegs = ctx.k(28, 16)
      const pLoop = Array.from({ length: pSegs }, (_, i) => {
        const a = (i / pSegs) * TAU
        return add(C, add(mul(dF.x, Math.cos(a) * photonR), mul(dF.z, Math.sin(a) * photonR)))
      })
      closedTube(m, pLoop, {
        keepRoot: true, sides: ctx.sides(6), flat: 0.45,
        radius: () => Math.max(H * 0.005, coreR * 0.12),
        paint: (t, ang, p) => {
          lockCrown(p)
          m.skin(0.45, 0.95, 0.55).ink(pal.tip, 0.92).glow(gc2, 0.88 * lit)
        },
      })
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * TAU
        const pOut = add(C, add(mul(dF.x, Math.cos(a) * photonR), mul(dF.z, Math.sin(a) * photonR)))
        const tri0 = m.solid.length
        tube(m, [C, lerp(C, pOut, 0.5), pOut], {
          keepRoot: true, sides: 5, cap: 'round',
          radius: () => Math.max(H * 0.003, coreR * 0.09),
          paint: (t, ang, p) => {
            lockCrown(p)
            m.skin(0.3, 0.82, 0.35).ink(darkCol, 0.75).glow(gc1, (0.3 + 0.5 * t) * lit)
          },
        })
        seal(m, tri0)
      }
    }

    // --- TWIN BLAZING POLAR PLASMA JETS (for accretion, quasar, supernova) ---
    if (spec.polarJets) {
      const jetUp = H * (spec.jetLen ?? 0.38) * headScale
      const jetDown = Math.min(coreY * 0.72, jetUp * 0.62)
      const jetR0 = Math.max(H * 0.006, coreR * 0.24)
      const jetR1 = Math.max(H * 0.004, coreR * (kind === 'quasar' ? 0.52 : 0.36))
      for (const [sign, jLen] of [[1, jetUp], [-1, jetDown]]) {
        const jDir = mul(dF.y, sign)
        const jSegs = ctx.k(12, 7)
        const jPts = Array.from({ length: jSegs + 1 }, (_, i) => {
          const t = i / jSegs
          return mad(C, jDir, t * jLen)
        })
        // Inner bright collimated plasma core
        const tri0 = m.solid.length
        tube(m, jPts, {
          keepRoot: true, sides: ctx.sides(7), cap: 'point',
          radius: t => mix(jetR0, jetR1 * 0.38, t) * (1 + 0.18 * Math.sin(t * Math.PI * 5)),
          paint: (t, ang, p) => {
            m.root(p, jDir, false).bind(stemFlex, 0).flex(H * 0.005, t, sign > 0 ? 0.1 : 0.6)
              .skin(0.75, 0.96, 0.55).ink(mixc(pal.tip, pal.rim, t), 0.95)
              .glow(gc2, (0.92 - t * 0.28) * lit)
          },
        })
        seal(m, tri0)

        // Outer translucent shock sheath cone
        const jF = frame(C, jDir)
        surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
          const a = u * TAU + v * Math.PI * 1.4
          const rad = mix(jetR0 * 0.95, jetR1, Math.pow(v, 0.85)) * (1 + 0.12 * Math.sin(v * Math.PI * 4))
          const y = v * jLen * 0.96
          return add(jF.o, add(add(mul(jF.x, Math.cos(a) * rad), mul(jF.z, Math.sin(a) * rad)), mul(jF.y, y)))
        }, {
          loop: true, glass: true,
          paint: (u, v, p) => {
            m.root(p, jDir, false).bind(stemFlex, 0).flex(H * 0.005, v, sign > 0 ? 0.1 : 0.6)
              .skin(0.88, 0.92, 0.6).ink(pal.rim, 0.82)
              .glow(gc1, clamp((0.75 - v * 0.4) * (0.65 + 0.35 * Math.cos(u * TAU * 3))) * lit)
          },
        })

        // Helical magnetic pinch coil tightly wrapping & touching the upper plasma jet
        if (sign > 0 && kind === 'quasar') {
          const cSegs = ctx.k(26, 14)
          const cPts = Array.from({ length: cSegs + 1 }, (_, i) => {
            const t = i / cSegs
            const ang = a0 + t * TAU * 3.0
            const rad = mix(jetR0 * 0.9, jetR1 * 0.92, t)
            return add(jF.o, add(add(mul(jF.x, Math.cos(ang) * rad), mul(jF.z, Math.sin(ang) * rad)), mul(jF.y, t * jLen * 0.88)))
          })
          const tri1 = m.solid.length
          tube(m, cPts, {
            keepRoot: true, sides: 5, cap: 'round',
            radius: () => Math.max(H * 0.003, coreR * 0.065),
            paint: (t, ang, p) => {
              m.root(p, jDir, false).bind(stemFlex, 0).flex(H * 0.005, t, 0.1)
                .skin(0.32, 0.88, 0.45).ink(pal.tip, 0.9).glow(gc2, 0.82 * lit)
            },
          })
          seal(m, tri1)
        }
      }
    }

    // --- TETHERED GRAVITATIONAL HALO RINGS (strictly strut-bridged to C, 0 floating pieces!) ---
    const haloCount = spec.haloRings ?? 0
    for (let hr = 0; hr < haloCount; hr++) {
      const hR = coreR * mix(1.95, 2.75, haloCount > 1 ? hr / (haloCount - 1) : 0.35)
      const hAxis = tiltedAxis(a0 + 1.2 + hr * 1.45, 0.68 + hr * 0.35)
      const hF = frame(C, hAxis)
      const hSegs = ctx.k(28, 16)
      const hLoop = Array.from({ length: hSegs }, (_, i) => {
        const a = (i / hSegs) * TAU
        return add(C, add(mul(hF.x, Math.cos(a) * hR), mul(hF.z, Math.sin(a) * hR)))
      })
      closedTube(m, hLoop, {
        keepRoot: true, sides: ctx.sides(6), flat: 0.72,
        radius: () => Math.max(H * 0.004, coreR * 0.085),
        paint: (t, ang, p) => {
          lockCrown(p)
          const hi = smooth(0.4, 1, Math.sin(t * TAU * 3))
          m.skin(0.28, 0.88, 0.48).ink(mixc(darkCol, pal.rim, 0.35 + hi * 0.5), 0.75)
            .glow(hr % 2 === 0 ? gc1 : gc2, (0.35 + 0.55 * hi) * lit)
        },
      })
      // 3 curved radial magnetic tether struts solidly bridging core C to the halo ring
      for (let s = 0; s < 3; s++) {
        const a = a0 + hr * 0.7 + (s / 3) * TAU
        const pRing = add(C, add(mul(hF.x, Math.cos(a) * hR), mul(hF.z, Math.sin(a) * hR)))
        const midP = add(lerp(C, pRing, 0.5), mul(hF.y, coreR * 0.22 * (s % 2 ? 1 : -1)))
        const tri0 = m.solid.length
        tube(m, curve([C, midP, pRing], ctx.k(8, 5)), {
          keepRoot: true, sides: 5, cap: 'round',
          radius: t => Math.max(H * 0.0028, coreR * mix(0.08, 0.055, t)),
          paint: (t, ang, p) => {
            lockCrown(p)
            m.skin(0.28, 0.8, 0.35).ink(darkCol, 0.7).glow(gc1, (0.28 + 0.52 * t) * lit)
          },
        })
        seal(m, tri0)
        // Glowing orbital node seated squarely on the ring strut junction
        drawEllipsoid(m, frame(pRing, UP), coreR * 0.13, coreR * 0.13, coreR * 0.13, 8, 5, (u, v, p) => {
          lockCrown(p)
          m.skin(0.55, 0.95, 0.5).ink(pal.tip, 0.92).glow(gc2, 0.85 * lit)
        })
      }
    }

    m.at()
  }
}

// =================================================================================================
// 2. PYROCLASTIC BASALT-VENT & CRYO-GEYSER FLORA (magmavent, basaltchimney, caldera, cryogeyser, frostplume)
// =================================================================================================
export function makeGeothermalBuilder(spec) {
  return function buildGeothermal(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const kind = spec.kind ?? 'magmavent'
    const isCryo = !!spec.cryo
    const a0 = rng.range(0, TAU)
    const stemScale = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const headScale = clamp(g.tipSize ?? 1, 0.65, 1.45)
    const stemFlex = spec.stemFlex ?? (isCryo ? 0.1 : 0.06)

    const rockDark = isCryo
      ? mixc(pal.base, [0.06, 0.16, 0.28], 0.55)
      : mixc(pal.base, [0.035, 0.032, 0.038], 0.72)
    const rockMid = isCryo
      ? mixc(pal.stem, [0.42, 0.74, 0.92], 0.45)
      : mixc(pal.stem, [0.1, 0.09, 0.11], 0.55)
    const gc1 = pal.glow
    const gc2 = pal.glow2

    m.at()

    if (kind === 'caldera') {
      // Terraced volcanic shield caldera ring-dike enclosing a rippling incandescent lava lake + arching magma fountains!
      const calderaR = H * 0.34 * headScale
      const rimH = H * clamp(0.46 * mix(0.82, 1.15, (stemScale - 0.45) / 1.55), 0.32, 0.62)
      const poolY = rimH * 0.74

      // Outer terraced hexagonal basalt crater wall (12 overlapping stepped basalt prisms grounded at y=0)
      const nCols = ctx.k(12, 9)
      for (let i = 0; i < nCols; i++) {
        const a = a0 + (i / nCols) * TAU
        const hCol = rimH * rng.range(0.76, 1.16)
        const rCol = calderaR * rng.range(0.28, 0.38)
        const distR = calderaR * rng.range(0.78, 0.92)
        const bx = Math.cos(a) * distR, bz = Math.sin(a) * distR
        drawFacetColumn(m, [bx, 0, bz], [bx * 0.94, hCol, bz * 0.94], rCol * 1.18, rCol * 0.88, 6, 3, (t, u, p, n, ck) => {
          const seam = smooth(0.68, 1, Math.abs(Math.sin(u * TAU * 3)))
          const hot = smooth(0.45, 1, t) * (ck === 'top' ? 0.85 : seam * 0.75)
          m.root([bx, 0, bz], UP, false).bind(t * stemFlex, 0).flex(0)
            .skin(0.18, 0.55, 0.12)
            .ink(mixc(rockDark, pal.disc, hot * 0.65), 0.45 + 0.55 * t)
            .glow(hot > 0.45 ? gc2 : gc1, hot * 0.9 * lit)
        }, { capTop: i % 3 === 0 ? 'spire' : 'flat', spireH: rCol * 0.75 })
      }

      // Solid basalt base foundation disc connecting every wall prism at y = 0..poolY
      drawFacetColumn(m, [0, 0, 0], [0, poolY, 0], calderaR * 0.92, calderaR * 0.86, 12, 2, (t, u, p) => {
        m.root([0, 0, 0], UP, false).bind(t * stemFlex * 0.7, 0).flex(0)
          .skin(0.2, 0.5, 0.1).ink(rockDark, 0.55).glow(gc1, smooth(0.75, 1, t) * 0.45 * lit)
      })

      // Rippling incandescent lava-lake surface inside the caldera bowl
      surface(m, ctx.k(24, 14), ctx.k(10, 6), (u, v) => {
        const a = u * TAU
        const r = v * calderaR * 0.85
        const ripple = Math.sin(v * Math.PI * 5 + a * 2) * H * 0.015 * (1 - v * 0.5)
        return [Math.cos(a) * r, poolY + H * 0.01 + ripple, Math.sin(a) * r]
      }, {
        loop: true,
        paint: (u, v, p) => {
          const crust = smooth(0.45, 0.95, Math.abs(Math.sin(v * Math.PI * 4 + Math.cos(u * TAU * 3) * 0.7)))
          const hot = 1 - crust * 0.68
          m.root([0, poolY, 0], UP, false).bind(0.74 * stemFlex, 0).flex(0)
            .skin(0.42, 0.85, 0.18)
            .ink(mixc(rockDark, mixc(pal.disc, pal.tip, hot), hot), 0.88)
            .glow(hot > 0.6 ? gc2 : gc1, clamp(0.38 + hot * 0.62) * lit)
        },
      })

      // 3-4 blazing parabolic molten lava-fountain arcs leaping from the pool center to the crater rim!
      const nArcs = ctx.k(4, 3)
      for (let i = 0; i < nArcs; i++) {
        const a = a0 + (i / nArcs) * TAU + rng.range(-0.25, 0.25)
        const peakH = poolY + H * rng.range(0.32, 0.52)
        const endR = calderaR * 0.82
        const pts = curve([
          [Math.cos(a) * calderaR * 0.08, poolY - H * 0.02, Math.sin(a) * calderaR * 0.08],
          [Math.cos(a) * endR * 0.34, peakH, Math.sin(a) * endR * 0.34],
          [Math.cos(a) * endR * 0.78, peakH * 0.84, Math.sin(a) * endR * 0.78],
          [Math.cos(a) * endR, poolY - H * 0.01, Math.sin(a) * endR],
        ], ctx.k(16, 9))
        const tri0 = m.solid.length
        tube(m, pts, {
          keepRoot: true, sides: 6, cap: 'round',
          radius: t => H * 0.022 * (0.55 + 0.65 * Math.sin(t * Math.PI)),
          paint: (t, ang, p) => {
            const arcFlex = Math.sin(t * Math.PI)
            m.root([0, poolY, 0], UP, true).bind(0.74 * stemFlex, 0).flex(H * 0.024, arcFlex, i / nArcs)
              .skin(0.65, 0.92, 0.25).ink(mixc(pal.tip, pal.disc, Math.abs(t - 0.5) * 1.4), 0.95)
              .glow(gc2, (0.78 + 0.22 * arcFlex) * lit)
          },
        })
        seal(m, tri0)
      }
      m.at()
      return
    }

    if (kind === 'frostplume') {
      // Branching frozen cryo-crystal & hoarfrost plume tree rising from crystalline ice roots!
      const r0 = H * 0.055 * headScale
      const topY = H * clamp(0.84 * mix(0.82, 1.12, (stemScale - 0.45) / 1.55), 0.62, 0.95)
      cosmicBase(ctx, m, r0 * 1.25, H, 'crystals', { glowCol: gc1 })

      // Central faceted glacial crystal spire trunk
      drawFacetColumn(m, [0, 0, 0], [0, topY, 0], r0 * 1.18, r0 * 0.34, 6, 8, (t, u, p, n, ck) => {
        const vein = Math.pow(Math.abs(Math.sin(u * TAU * 3 + t * 4)), 8)
        m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
          .skin(0.72, 0.95, 0.58)
          .ink(mixc(rockDark, pal.rim, 0.28 + t * 0.52 + vein * 0.2), 0.65 + 0.35 * t)
          .glow(vein > 0.5 || ck === 'spire' ? gc2 : gc1, clamp(0.22 + vein * 0.6 + t * 0.28) * lit)
      }, { twist: 0.45, capTop: 'spire', spireH: H * 0.14 })

      // Tiered whorls of angled translucent crystal branches & feathery rime-ice fans
      const tiers = ctx.k(4, 3)
      for (let ti = 0; ti < tiers; ti++) {
        const ty = mix(0.28, 0.84, ti / Math.max(1, tiers - 1))
        const y0 = topY * ty
        const nArms = ti === tiers - 1 ? 5 : 4
        const armLen = H * mix(0.32, 0.17, ti / tiers) * headScale
        const bFlex = ty * stemFlex
        for (let k = 0; k < nArms; k++) {
          const a = a0 + ti * 0.85 + (k / nArms) * TAU + rng.range(-0.14, 0.14)
          const pitch = mix(0.72, 0.42, ti / tiers)
          const dir = norm([Math.cos(a) * Math.sin(pitch), Math.cos(pitch), Math.sin(a) * Math.sin(pitch)])
          const p0 = [0, y0, 0]
          const p1 = mad(p0, dir, armLen)
          const rArm = Math.max(H * 0.008, r0 * mix(0.45, 0.22, ti / tiers))
          drawFacetColumn(m, p0, p1, rArm, rArm * 0.38, 6, 3, (t, u, p, n, ck) => {
            m.root(p0, dir, false).bind(bFlex, 0).flex(H * 0.014, t, (ti * 0.27 + k * 0.19) % 1)
              .skin(0.78, 0.96, 0.62).ink(mixc(rockMid, pal.tip, 0.35 + t * 0.6), 0.78)
              .glow(ck === 'spire' ? gc2 : gc1, (0.35 + t * 0.55) * lit)
          }, { capTop: 'spire', spireH: rArm * 1.4, glass: ti % 2 === 1 })

          // Feathery rime-ice crystal side needles anchored right onto the branch shaft!
          const nFronds = ctx.k(4, 2)
          for (let fIdx = 0; fIdx < nFronds; fIdx++) {
            const ft = mix(0.32, 0.82, fIdx / Math.max(1, nFronds - 1))
            const fp = lerp(p0, p1, ft)
            for (const sideS of [-1, 1]) {
              const sideDir = norm(add(mul(dir, 0.55), mul([-Math.sin(a) * sideS, 0.35, Math.cos(a) * sideS], 0.82)))
              const needleLen = armLen * mix(0.46, 0.22, ft)
              const np1 = mad(fp, sideDir, needleLen)
              drawFacetColumn(m, fp, np1, rArm * 0.38, rArm * 0.1, 4, 1, (t, u, p) => {
                m.root(p0, dir, false).bind(bFlex, 0).flex(H * 0.014, ft, (ti * 0.27 + k * 0.19) % 1)
                  .skin(0.84, 0.96, 0.65).ink(pal.tip, 0.85).glow(gc2, (0.45 + t * 0.45) * lit)
              }, { capTop: 'spire', spireH: rArm * 0.6 })
            }
          }
        }
      }
      m.at()
      return
    }

    // --- MAGMA VENT, BASALT CHIMNEY & CRYO-GEYSER SPIRE ---
    const coreH = H * clamp((spec.chimneyH ?? 0.62) * mix(0.84, 1.14, (stemScale - 0.45) / 1.55), 0.42, 0.78)
    const coreR = H * (spec.chimneyR ?? 0.12) * headScale
    const nOuter = spec.columns ?? 7

    // 1) Central hexagonal volcanic/cryo chimney spire grounded cleanly at y = 0
    drawFacetColumn(m, [0, 0, 0], [0, coreH, 0], coreR * 1.18, coreR * (isCryo ? 0.56 : 0.76), 6, 6, (t, u, p, n, ck) => {
      const fissure = Math.pow(Math.abs(Math.cos(u * TAU * 3 + t * 1.4)), 14)
      const throatGlow = ck === 'top' ? 0.95 : smooth(0.68, 1, t) * 0.52
      const hot = clamp(fissure * (0.45 + 0.55 * t) + throatGlow)
      m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
        .skin(isCryo ? 0.65 : 0.2, isCryo ? 0.94 : 0.58, isCryo ? 0.55 : 0.12)
        .ink(mixc(rockDark, mixc(rockMid, pal.tip, hot), hot * 0.75 + (isCryo ? 0.25 : 0)), 0.48 + 0.52 * t)
        .glow(hot > 0.5 ? gc2 : gc1, clamp(hot * 0.92 + (isCryo ? 0.16 : 0)) * lit)
    }, { twist: isCryo ? 0.35 : 0.08, bulge: kind === 'basaltchimney' ? 0.08 : -0.05 })

    // 2) Clustered staggered hexagonal columnar-basalt / ice buttress prisms overlapping the central chimney
    for (let i = 0; i < nOuter; i++) {
      const a = a0 + (i / nOuter) * TAU + rng.range(-0.12, 0.12)
      const colH = coreH * rng.range(0.32, 0.86)
      const colR = coreR * rng.range(0.46, 0.72)
      // Distance strictly < coreR + colR * 0.65 so every prism fuses watertight into the central column!
      const distR = coreR * rng.range(0.68, 0.96)
      const cx = Math.cos(a) * distR, cz = Math.sin(a) * distR
      const leanOut = isCryo ? 0.04 : 0.02
      drawFacetColumn(
        m,
        [cx, 0, cz],
        [cx * (1 - leanOut), colH, cz * (1 - leanOut)],
        colR * 1.12, colR * (isCryo ? 0.68 : 0.92), 6, 4,
        (t, u, p, n, ck) => {
          const crack = Math.pow(Math.abs(Math.sin(u * TAU * 3 + i)), 12)
          const topHot = ck === 'top' || ck === 'spire' ? 0.65 : 0
          const glowAmt = clamp(crack * 0.72 * (0.4 + 0.6 * t) + topHot)
          m.root([0, p[1], 0], UP, false).bind((p[1] / coreH) * stemFlex, 0).flex(0)
            .skin(isCryo ? 0.68 : 0.18, isCryo ? 0.94 : 0.54, isCryo ? 0.55 : 0.1)
            .ink(mixc(rockDark, isCryo ? pal.rim : pal.disc, glowAmt * 0.6 + (isCryo ? 0.25 : 0)), 0.45 + 0.5 * t)
            .glow(glowAmt > 0.5 ? gc2 : gc1, glowAmt * 0.88 * lit)
        },
        { capTop: isCryo ? 'spire' : 'flat', spireH: colR * 1.25 },
      )

      // Glowing magma / frost fissure rib running straight up the seam between outer prism and central chimney!
      const seamP0 = [cx * 0.62, H * 0.02, cz * 0.62]
      const seamP1 = [cx * 0.58, colH * 0.96, cz * 0.58]
      const tri0 = m.solid.length
      tube(m, curve([seamP0, lerp(seamP0, seamP1, 0.5), seamP1], 6), {
        keepRoot: true, sides: 5, cap: 'round',
        radius: t => Math.max(H * 0.004, coreR * mix(0.11, 0.06, t)),
        paint: (t, ang, p) => {
          m.root([0, p[1], 0], UP, false).bind((p[1] / coreH) * stemFlex, 0).flex(0)
            .skin(0.6, 0.92, 0.35).ink(pal.tip, 0.92).glow(gc2, (0.65 + 0.35 * t) * lit)
        },
      })
      seal(m, tri0)
    }

    // 3) Hydrothermal mineral flanges (for basaltchimney)
    if (kind === 'basaltchimney') {
      const nFlanges = 3
      for (let fi = 0; fi < nFlanges; fi++) {
        const fy = coreH * mix(0.38, 0.88, fi / (nFlanges - 1))
        const fR = coreR * mix(1.65, 1.28, fi / (nFlanges - 1))
        drawFacetColumn(m, [0, fy - H * 0.02, 0], [0, fy + H * 0.015, 0], fR * 0.82, fR, 8, 1, (t, u, p, n, ck) => {
          m.root([0, fy, 0], UP, false).bind((fy / coreH) * stemFlex, 0).flex(0)
            .skin(0.28, 0.68, 0.2).ink(mixc(rockMid, pal.disc, ck === 'top' ? 0.55 : 0.25), 0.72)
            .glow(gc1, (ck === 'top' ? 0.62 : 0.28) * lit)
        })
      }
    }

    // 4) Erupting Pyroclastic Ash Plumes OR Supersonic Cryo-Geyser Ice-Crystal Sprays!
    const throatP = [0, coreH - H * 0.025, 0]
    const plumeH = H * clamp(1 - coreH / H + 0.08, 0.24, 0.44)
    if (isCryo) {
      // Supersonic central nitrogen cryo-jet + glittering hexagonal ice-crystal spray burst!
      const jetPts = curve([throatP, [0, coreH + plumeH * 0.52, 0], [0, coreH + plumeH, 0]], ctx.k(10, 6))
      const tri0 = m.solid.length
      tube(m, jetPts, {
        keepRoot: true, sides: ctx.sides(7), cap: 'point',
        radius: t => Math.max(H * 0.005, coreR * mix(0.42, 0.14, t) * (1 + 0.25 * Math.sin(t * Math.PI * 3))),
        paint: (t, ang, p) => {
          m.root(throatP, UP, true).bind(stemFlex, 0).flex(H * 0.026, t, 0.15)
            .skin(0.84, 0.98, 0.65).ink(pal.tip, 0.94).glow(gc2, (0.88 - t * 0.22) * lit)
        },
      })
      seal(m, tri0)

      // Translucent expanding cryo-vapor cone
      surface(m, ctx.k(16, 10), ctx.k(10, 6), (u, v) => {
        const a = u * TAU + v * 1.1
        const rad = mix(coreR * 0.44, coreR * 2.15, Math.pow(v, 0.78)) * (1 + 0.12 * Math.sin(a * 6))
        return [Math.cos(a) * rad, throatP[1] + v * plumeH * 0.92, Math.sin(a) * rad]
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => {
          m.root(throatP, UP, true).bind(stemFlex, 0).flex(H * 0.026, v, 0.15)
            .skin(0.88, 0.95, 0.62).ink(pal.rim, 0.82).glow(gc1, (0.68 - v * 0.35) * lit)
        },
      })

      // Radiating glittering hexagonal ice-crystal spray needles erupting directly from the upper plume core!
      const nSprays = ctx.k(10, 6)
      for (let i = 0; i < nSprays; i++) {
        const a = a0 + (i / nSprays) * TAU + rng.range(-0.12, 0.12)
        const sFrac = mix(0.32, 0.85, (i % 3) / 2)
        const baseP = [0, throatP[1] + plumeH * sFrac, 0]
        const pitch = rng.range(0.45, 0.95)
        const dir = norm([Math.cos(a) * Math.sin(pitch), Math.cos(pitch), Math.sin(a) * Math.sin(pitch)])
        const sLen = H * rng.range(0.14, 0.25) * headScale
        const sR = Math.max(H * 0.007, coreR * 0.16)
        drawFacetColumn(m, baseP, mad(baseP, dir, sLen), sR, sR * 0.35, 6, 2, (t, u, p, n, ck) => {
          m.root(throatP, UP, true).bind(stemFlex, 0).flex(H * 0.026, clamp(sFrac + t * 0.18), 0.15)
            .skin(0.82, 0.98, 0.68).ink(mixc(pal.rim, pal.tip, t), 0.9)
            .glow(ck === 'spire' ? gc2 : gc1, (0.52 + 0.45 * t) * lit)
        }, { capTop: 'spire', spireH: sR * 1.4, glass: i % 2 === 1 })
      }
    } else {
      // Billowing sculpted pyroclastic ash plumes + incandescent ember arcs bursting from the magma throat!
      const nPlumes = ctx.k(6, 4)
      for (let i = 0; i < nPlumes; i++) {
        const a = a0 + (i / nPlumes) * TAU + rng.range(-0.18, 0.18)
        const reach = H * rng.range(0.16, 0.28) * headScale
        const pTop = coreH + plumeH * rng.range(0.75, 1.05)
        const pPts = curve([
          throatP,
          [Math.cos(a) * reach * 0.32, coreH + plumeH * 0.42, Math.sin(a) * reach * 0.32],
          [Math.cos(a) * reach * 0.78, pTop, Math.sin(a) * reach * 0.78],
          [Math.cos(a) * reach, pTop - H * 0.06, Math.sin(a) * reach],
        ], ctx.k(12, 7))
        const tri0 = m.solid.length
        tube(m, pPts, {
          keepRoot: true, sides: ctx.sides(7), cap: 'round',
          radius: t => coreR * mix(0.32, 0.56, Math.sin(t * Math.PI * 0.85)) * (1 + 0.24 * Math.sin(t * Math.PI * 5 + i)),
          paint: (t, ang, p) => {
            const innerGlow = Math.exp(-t * 2.4)
            const rimEmber = smooth(0.5, 1, Math.cos(ang)) * (1 - t * 0.5)
            m.root(throatP, UP, true).bind(stemFlex, 0).flex(H * 0.032, t, i / nPlumes)
              .skin(0.35, 0.48, 0.12)
              .ink(mixc(pal.disc, rockDark, smooth(0.08, 0.72, t)), 0.52 + 0.42 * innerGlow)
              .glow(innerGlow > 0.45 ? gc2 : gc1, clamp(innerGlow * 0.92 + rimEmber * 0.42) * lit)
          },
        })
        seal(m, tri0)
      }
      // Central magma cauldron cap glowing white-hot right inside the vent mouth
      drawEllipsoid(m, frame([0, coreH - H * 0.01, 0], UP), coreR * 0.72, coreR * 0.35, coreR * 0.72, 12, 6, (u, v, p) => {
        m.root(throatP, UP, false).bind(stemFlex, 0).flex(0)
          .skin(0.6, 0.92, 0.2).ink(pal.tip, 0.95).glow(gc2, 0.95 * lit)
      })
    }

    m.at()
  }
}

// =================================================================================================
// 3. ESCHER / PENROSE & IMPOSSIBLE-FRAME FLORA (penrose, escherstair, ziggurat, monolith)
// =================================================================================================
export function makeEscherBuilder(spec) {
  return function buildEscher(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const kind = spec.kind ?? 'penrose'
    const a0 = rng.range(0, TAU)
    const stemScale = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const headScale = clamp(g.tipSize ?? 1, 0.65, 1.45)
    const stemFlex = spec.stemFlex ?? 0.1
    const r0 = H * (spec.girth ?? 0.044)
    const gc1 = pal.glow, gc2 = pal.glow2
    const stoneDark = mixc(pal.base, [0.05, 0.05, 0.07], 0.5)
    const stoneLight = mixc(pal.stem, pal.disc, 0.52)

    // Grounded stepped architectural basalt plinth (minY = 0)
    cosmicBase(ctx, m, r0 * 1.35, H, 'plinth', { dark: 0.36, glowCol: gc1, ribs: 6 })

    const crownY = H * clamp((spec.crownY ?? 0.52) * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.38, 0.66)
    const crownP = [0, crownY, 0]

    // Helper: every rigid architectural crown piece binds identically to crown top (`bind(stemFlex, 0)`, `flex(0)`) -> 0.00% tear!
    const lockArch = (p = crownP) => m.root(p, UP, false).bind(stemFlex, 0).flex(0)

    // Twisted fluted basalt architectural stem rising from plinth to crownP
    const stemSegs = ctx.k(16, 10)
    const stemPts = Array.from({ length: stemSegs + 1 }, (_, i) => {
      const t = i / stemSegs
      const wobble = Math.sin(t * Math.PI) * H * 0.025
      return [Math.cos(a0 + t * 2.2) * wobble, t * crownY, Math.sin(a0 + t * 2.2) * wobble]
    })
    cosmicStalk(ctx, m, stemPts, r0 * 1.15, r0 * 0.72, {
      f0: 0, f1: stemFlex, ph: 0, ribs: 6, ribAmp: 0.14, dark: 0.42, glow: 0.32, glowCol: gc1, sides: 8, twist: 1.4, flare: 0.45,
    })

    if (kind === 'penrose') {
      // Sculptural Impossible Penrose Triangle Crown (+ inner nested glowing crystal node & tripod cradle!)
      const triR = H * 0.29 * headScale
      const barW = Math.max(H * 0.024, triR * 0.145)
      const center = [0, crownY + triR * 0.88, 0]
      const pAxis = norm([Math.cos(a0) * 0.88, 0.32, Math.sin(a0) * 0.88])
      const pF = frame(center, pAxis, UP)

      // 3 Penrose vertices arranged in an equilateral triangle in (pF.x, pF.z) with an Escher depth-step offset along pF.y!
      const verts = [0, 1, 2].map(i => {
        const a = (i / 3) * TAU - Math.PI * 0.5
        const depthStep = (i - 1) * barW * 1.15
        return add(center, add(add(mul(pF.x, Math.cos(a) * triR), mul(pF.z, Math.sin(a) * triR)), mul(pF.y, depthStep)))
      })

      // 3 crisp beveled structural Penrose bars + mitered corner joints + luminous stepped conduits
      for (let i = 0; i < 3; i++) {
        const A = verts[i], B = verts[(i + 1) % 3]
        const paintBar = (fid, u, v, p) => {
          lockArch(p)
          const edge = smooth(0.76, 1, Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2)
          const isLitFace = fid === 'py' || fid === 'pz'
          m.skin(0.24, 0.82, 0.35)
            .ink(mixc(stoneDark, isLitFace ? stoneLight : pal.stem, 0.35 + edge * 0.45), 0.65 + 0.35 * v)
            .glow(edge > 0.5 ? gc2 : gc1, clamp(edge * 0.72 + (isLitFace ? 0.14 : 0.04)) * lit)
        }
        drawBeam(m, A, B, barW, barW, pF.y, paintBar, { extend: barW * 0.9 })
        // Stepped Escher illusion corner cube at each vertex
        drawBox(m, frame(A, pF.y, pF.x), barW * 1.18, barW * 1.18, barW * 1.18, (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.3, 0.88, 0.42).ink(pal.rim, 0.82).glow(gc2, 0.55 * lit)
        })
        // Stepped inner notch cubes climbing along each Penrose bar
        for (let s = 1; s <= 3; s++) {
          const stP = lerp(A, B, s / 4)
          const shift = add(stP, mul(pF.y, barW * 0.72 * (i % 2 ? 1 : -1)))
          drawBox(m, frame(shift, pF.y, sub(B, A)), barW * 0.52, barW * 0.52, barW * 0.52, (fid, u, v, p) => {
            lockArch(p)
            m.skin(0.35, 0.86, 0.4).ink(mixc(pal.disc, pal.tip, s / 3), 0.84).glow(gc1, 0.62 * lit)
          })
        }
      }

      // Tripod cradle struts solidly anchoring crownP (top of twisted stem) to the bottom Penrose bar & center crystal!
      for (const target of [verts[0], lerp(verts[0], verts[1], 0.35), lerp(verts[0], verts[2], 0.35), center]) {
        drawBeam(m, crownP, target, barW * 0.38, barW * 0.38, UP, (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.24, 0.76, 0.3).ink(stoneDark, 0.68).glow(gc1, 0.35 * lit)
        }, { extend: barW * 0.25 })
      }

      // Central suspended faceted Penrose crystal heart connected via 3 radial beams to the triangle bars!
      const heartR = triR * 0.24
      for (let i = 0; i < 3; i++) {
        const barMid = lerp(verts[i], verts[(i + 1) % 3], 0.5)
        drawBeam(m, center, barMid, barW * 0.22, barW * 0.22, pF.y, (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.45, 0.9, 0.45).ink(pal.rim, 0.85).glow(gc2, 0.72 * lit)
        })
      }
      drawFacetColumn(m, add(center, [0, -heartR * 0.9, 0]), add(center, [0, heartR * 0.9, 0]), heartR * 0.05, heartR * 0.82, 6, 1, (t, u, p) => {
        lockArch(p)
        m.skin(0.75, 0.96, 0.6).ink(pal.tip, 0.92).glow(gc2, 0.86 * lit)
      }, { capTop: 'spire', capBot: 'flat', spireH: heartR * 0.95 })
    } else if (kind === 'escherstair') {
      // Impossible continuous Escher ascending-loop staircase crown anchored by 4 arched cantilevered brackets!
      const loopR = H * 0.27 * headScale
      const stairY = crownY + H * 0.15
      const stepW = H * 0.068 * headScale
      const stepH = H * 0.022
      const nCorners = 4
      const corners = Array.from({ length: nCorners }, (_, i) => {
        const a = a0 + (i / nCorners) * TAU + Math.PI * 0.25
        // Gentle Penrose elevation modulation so each flight visibly ascends then warps across the landing!
        const dy = ((i % 2 === 0 ? -1 : 1) * H * 0.038)
        return [Math.cos(a) * loopR, stairY + dy, Math.sin(a) * loopR]
      })

      // 4 sweeping arched buttress brackets connecting top of central stem to every staircase corner landing!
      for (let i = 0; i < nCorners; i++) {
        const land = corners[i]
        const archPts = curve([
          [0, crownY * 0.82, 0],
          [land[0] * 0.48, crownY + (land[1] - crownY) * 0.45, land[2] * 0.48],
          [land[0], land[1] - stepH * 0.6, land[2]],
        ], ctx.k(10, 6))
        const tri0 = m.solid.length
        tube(m, archPts, {
          keepRoot: true, sides: 6, cap: 'round',
          radius: t => Math.max(H * 0.008, r0 * mix(0.62, 0.38, t)),
          paint: (t, ang, p) => {
            lockArch(p)
            m.skin(0.24, 0.74, 0.28).ink(mixc(stoneDark, stoneLight, t * 0.45), 0.6 + 0.35 * t)
              .glow(gc1, smooth(0.55, 1, t) * 0.45 * lit)
          },
        })
        seal(m, tri0)

        // Corner landing slab + glowing balustrade post + hanging crystalline under-lantern
        drawBox(m, frame(land, UP, [Math.cos(a0), 0, Math.sin(a0)]), stepW * 0.68, stepH * 0.85, stepW * 0.68, (fid, u, v, p) => {
          lockArch(p)
          const topGlow = fid === 'py' ? 0.5 : 0.15
          m.skin(0.26, 0.78, 0.32).ink(mixc(stoneDark, pal.rim, topGlow), 0.76).glow(gc1, topGlow * 0.68 * lit)
        })
        // Balustrade glowing beacon post atop corner landing
        const postTop = add(land, [0, H * 0.075, 0])
        drawBeam(m, land, postTop, stepH * 0.38, stepH * 0.38, [1, 0, 0], (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.42, 0.9, 0.45).ink(pal.tip, 0.88).glow(gc2, (0.4 + 0.55 * v) * lit)
        })
      }

      // 4 flights of crisp overlapping 3D stone & glow stair treads linking corner[i] -> corner[i+1]
      const stepsPerFlight = ctx.k(6, 4)
      for (let i = 0; i < nCorners; i++) {
        const A = corners[i], B = corners[(i + 1) % nCorners]
        const runDir = norm([B[0] - A[0], 0, B[2] - A[2]])
        const fLen = dist(A, B)
        const treadD = (fLen / stepsPerFlight) * 0.66
        // Continuous structural stringer beam underneath the flight (guarantees 100% solid connectivity!)
        drawBeam(m, add(A, [0, -stepH * 0.55, 0]), add(B, [0, -stepH * 0.55, 0]), stepW * 0.46, stepH * 0.55, UP, (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.22, 0.72, 0.25).ink(stoneDark, 0.65).glow(gc1, 0.28 * lit)
        }, { extend: stepW * 0.2 })

        for (let s = 0; s < stepsPerFlight; s++) {
          const t = (s + 0.5) / stepsPerFlight
          // Visual staircase rhythm: slight upward sawtooth ramp fused into the sloped stringer
          const stepP = add(lerp(A, B, t), [0, stepH * 0.45 * (s / stepsPerFlight) * (i % 2 === 0 ? 1 : -0.4), 0])
          const sF = frame(stepP, UP, runDir)
          drawBox(m, sF, treadD, stepH * 0.68, stepW * 0.52, (fid, u, v, p) => {
            lockArch(p)
            const litEdge = fid === 'py' ? 0.62 : 0.14
            m.skin(0.28, 0.82, 0.35).ink(mixc(stoneDark, pal.disc, litEdge), 0.72 + 0.24 * litEdge)
              .glow(fid === 'py' ? gc2 : gc1, litEdge * 0.75 * lit)
          })
        }
      }

      // Central elevated obelisk spire rising straight from crownP through the staircase courtyard
      drawFacetColumn(m, crownP, [0, stairY + H * 0.24, 0], r0 * 0.75, r0 * 0.22, 4, 3, (t, u, p, n, ck) => {
        lockArch(p)
        m.skin(0.32, 0.88, 0.42).ink(mixc(stoneDark, pal.tip, t * 0.7), 0.78)
          .glow(ck === 'spire' ? gc2 : gc1, (0.3 + 0.65 * t) * lit)
      }, { capTop: 'spire', spireH: H * 0.08 })
    } else if (kind === 'ziggurat') {
      // Recursive Stepped Ziggurat Arbor: central crown ziggurat + 4 cantilevered branching arms each holding a stepped pyramid!
      const drawZiggurat = (baseP, baseW, totalH, tiers, ph) => {
        let curY = baseP[1]
        const tierH = totalH / tiers
        for (let t = 0; t < tiers; t++) {
          const frac = t / Math.max(1, tiers - 1)
          const w = baseW * mix(1.0, 0.3, frac)
          const center = [baseP[0], curY + tierH * 0.5, baseP[2]]
          const zF = frame(center, UP, [Math.cos(a0 + ph), 0, Math.sin(a0 + ph)])
          drawBox(m, zF, w, tierH * 0.56, w, (fid, u, v, p) => {
            lockArch(p)
            const edge = fid === 'py' ? 0.6 : smooth(0.75, 1, Math.abs(u - 0.5) * 2) * 0.55
            m.skin(0.24, 0.78, 0.32)
              .ink(mixc(stoneDark, mixc(stoneLight, pal.tip, frac), 0.28 + edge * 0.55), 0.62 + 0.35 * frac)
              .glow(t === tiers - 1 ? gc2 : gc1, clamp(edge * 0.68 + frac * 0.35) * lit)
          })
          curY += tierH * 0.92
        }
        // Glowing stepped crystal altar finial crowning the top tier
        drawFacetColumn(m, [baseP[0], curY - tierH * 0.1, baseP[2]], [baseP[0], curY + tierH * 0.85, baseP[2]], baseW * 0.22, baseW * 0.08, 4, 1, (t, u, p) => {
          lockArch(p)
          m.skin(0.6, 0.95, 0.52).ink(pal.tip, 0.94).glow(gc2, 0.9 * lit)
        }, { capTop: 'spire', spireH: tierH * 0.65 })
      }

      // Main central stepped ziggurat crown atop the trunk
      drawZiggurat([0, crownY - H * 0.02, 0], H * 0.18 * headScale, H * 0.28 * headScale, 4, 0)

      // 4 orthogonal cantilevered stepped limbs holding secondary recursive ziggurat terraces!
      const nArms = 4
      for (let i = 0; i < nArms; i++) {
        const a = a0 + (i / nArms) * TAU
        const reach = H * rng.range(0.24, 0.32) * headScale
        const elbow = [Math.cos(a) * reach * 0.68, crownY * 0.88, Math.sin(a) * reach * 0.68]
        const terraceP = [Math.cos(a) * reach, crownY + H * rng.range(0.02, 0.14), Math.sin(a) * reach]
        drawBeam(m, [0, crownY * 0.74, 0], elbow, r0 * 0.48, r0 * 0.48, UP, (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.22, 0.74, 0.28).ink(stoneDark, 0.68).glow(gc1, 0.32 * lit)
        }, { extend: r0 * 0.35 })
        drawBeam(m, elbow, terraceP, r0 * 0.4, r0 * 0.4, [Math.cos(a), 0, Math.sin(a)], (fid, u, v, p) => {
          lockArch(p)
          m.skin(0.24, 0.78, 0.3).ink(mixc(stoneDark, stoneLight, 0.35), 0.72).glow(gc1, 0.42 * lit)
        }, { extend: r0 * 0.35 })
        drawZiggurat(add(terraceP, [0, -H * 0.015, 0]), H * 0.115 * headScale, H * 0.18 * headScale, 3, i * 0.7)
      }
    } else {
      // MONOLITH: Split obsidian obelisk opening into 3 nested rotated architectural portal frames + crystal core!
      const center = [0, crownY + H * 0.22 * headScale, 0]
      const frameSizes = [H * 0.24 * headScale, H * 0.17 * headScale, H * 0.105 * headScale]
      const prevCorners = []

      for (let fi = 0; fi < frameSizes.length; fi++) {
        const sz = frameSizes[fi]
        const barR = Math.max(H * 0.011, sz * 0.1)
        const tiltA = a0 + fi * 0.78
        const axY = tiltedAxis(tiltA, fi * 0.42)
        const fF = frame(center, axY)
        const pts = [
          add(center, add(mul(fF.x, -sz), mul(fF.y, -sz))),
          add(center, add(mul(fF.x, sz), mul(fF.y, -sz))),
          add(center, add(mul(fF.x, sz), mul(fF.y, sz))),
          add(center, add(mul(fF.x, -sz), mul(fF.y, sz))),
        ]
        for (let e = 0; e < 4; e++) {
          drawBeam(m, pts[e], pts[(e + 1) % 4], barR, barR, fF.z, (fid, u, v, p) => {
            lockArch(p)
            const rim = smooth(0.7, 1, Math.abs(u - 0.5) * 2)
            m.skin(0.25, 0.86, 0.42)
              .ink(mixc(stoneDark, pal.rim, 0.25 + fi * 0.22 + rim * 0.4), 0.7 + 0.25 * fi / 2)
              .glow(fi === 2 ? gc2 : gc1, clamp(0.28 + rim * 0.55 + fi * 0.18) * lit)
          }, { extend: barR * 0.88 })
        }
        // Bridge outer frame cleanly down to crownP; bridge inner frames cleanly to enclosing frame's corners!
        if (fi === 0) {
          drawBeam(m, crownP, pts[0], barR * 0.9, barR * 0.9, UP, (fid, u, v, p) => {
            lockArch(p); m.skin(0.22, 0.75, 0.3).ink(stoneDark, 0.7).glow(gc1, 0.38 * lit)
          }, { extend: barR * 0.4 })
          drawBeam(m, crownP, pts[1], barR * 0.9, barR * 0.9, UP, (fid, u, v, p) => {
            lockArch(p); m.skin(0.22, 0.75, 0.3).ink(stoneDark, 0.7).glow(gc1, 0.38 * lit)
          }, { extend: barR * 0.4 })
        } else {
          for (let c = 0; c < 4; c += 2) {
            drawBeam(m, prevCorners[c], pts[c], barR * 0.45, barR * 0.45, fF.z, (fid, u, v, p) => {
              lockArch(p); m.skin(0.45, 0.92, 0.48).ink(pal.tip, 0.88).glow(gc2, 0.76 * lit)
            }, { extend: barR * 0.2 })
          }
        }
        prevCorners.length = 0
        prevCorners.push(...pts)
      }

      // Inner luminous faceted octahedron crystal bridged to the innermost portal frame
      const octR = frameSizes[2] * 0.58
      for (const c of [0, 2]) {
        drawBeam(m, center, prevCorners[c], octR * 0.16, octR * 0.16, UP, (fid, u, v, p) => {
          lockArch(p); m.skin(0.55, 0.94, 0.5).ink(pal.tip, 0.9).glow(gc2, 0.82 * lit)
        })
      }
      drawFacetColumn(m, add(center, [0, -octR, 0]), center, octR * 0.04, octR * 0.85, 4, 1, (t, u, p) => {
        lockArch(p); m.skin(0.75, 0.96, 0.62).ink(pal.tip, 0.94).glow(gc2, 0.92 * lit)
      }, { capTop: 'spire', spireH: octR })
    }

    m.at()
  }
}

// =================================================================================================
// 4. VOXEL-GLITCH & PULSAR-BEACON FLORA (pulsar, voxel, glitchtree, prismslice)
// =================================================================================================
export function makeGlitchBuilder(spec) {
  return function buildGlitch(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const kind = spec.kind ?? 'voxel'
    const a0 = rng.range(0, TAU)
    const stemScale = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const headScale = clamp(g.tipSize ?? 1, 0.65, 1.45)
    const stemFlex = spec.stemFlex ?? 0.12
    const gc1 = pal.glow, gc2 = pal.glow2
    const darkCol = pal.base.map(v => 0.02 + v * 0.34)

    m.at()

    if (kind === 'pulsar') {
      // Magnetar / Pulsar Twin-Cone Beacon Flora with curved dipole magnetic field-line arches & ribbed neutron core!
      const r0 = H * 0.036
      const coreY = H * clamp(0.54 * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.4, 0.66)
      const coreR = H * 0.088 * headScale
      const C = [0, coreY, 0]
      const magTilt = 0.58
      const magAxis = tiltedAxis(a0, magTilt)
      const mF = frame(C, magAxis)

      cosmicBase(ctx, m, r0 * 1.25, H, 'crystals', { glowCol: gc1 })

      // Sleek faceted crystalline pedestal column rising straight into neutron core
      drawFacetColumn(m, [0, 0, 0], C, r0 * 1.25, r0 * 0.58, 8, 6, (t, u, p) => {
        const stripe = Math.pow(Math.abs(Math.sin(u * TAU * 4 + t * 5)), 8)
        m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
          .skin(0.32, 0.88, 0.45).ink(mixc(darkCol, pal.stem, 0.3 + t * 0.5), 0.55 + 0.45 * t)
          .glow(gc1, (0.22 + stripe * 0.55 + t * 0.25) * lit)
      })

      const lockCore = (p = C) => m.root(p, UP, false).bind(stemFlex, 0).flex(0)

      // Rapidly-ribbed incandescent neutron-star core
      drawEllipsoid(m, mF, coreR, coreR, coreR, ctx.k(20, 12), ctx.k(12, 7), (u, v, p) => {
        lockCore(p)
        const rib = Math.pow(Math.abs(Math.cos(u * TAU * 6)), 8)
        const pole = Math.abs(v - 0.5) * 2
        m.skin(0.68, 0.96, 0.6).ink(mixc(pal.disc, pal.tip, clamp(pole + rib * 0.5)), 0.92)
          .glow(pole > 0.6 ? gc2 : gc1, clamp(0.55 + pole * 0.45 + rib * 0.35) * lit)
      })

      // 6 sweeping luminous closed dipole magnetic field-line arches looping from north pole to south pole!
      const nLoops = ctx.k(6, 4)
      const loopR = coreR * 2.85
      for (let i = 0; i < nLoops; i++) {
        const az = (i / nLoops) * TAU
        const out = add(mul(mF.x, Math.cos(az)), mul(mF.z, Math.sin(az)))
        const segs = ctx.k(20, 12)
        // True dipole curve r = R_max * sin^2(theta) from north pole (theta=0.05) to south pole (theta=pi-0.05)
        const pts = Array.from({ length: segs + 1 }, (_, k) => {
          const th = mix(0.08, Math.PI - 0.08, k / segs)
          const rr = Math.max(coreR * 0.72, loopR * Math.sin(th) ** 2)
          return add(C, add(mul(out, Math.sin(th) * rr), mul(mF.y, Math.cos(th) * rr)))
        })
        const tri0 = m.solid.length
        tube(m, pts, {
          keepRoot: true, sides: 5, cap: 'round',
          radius: t => Math.max(H * 0.0035, coreR * 0.082 * (0.75 + 0.45 * Math.sin(t * Math.PI))),
          paint: (t, ang, p) => {
            lockCore(p)
            const eq = Math.sin(t * Math.PI)
            m.skin(0.55, 0.94, 0.55).ink(mixc(pal.tip, pal.disc, eq), 0.85)
              .glow(i % 2 === 0 ? gc1 : gc2, (0.48 + 0.48 * (1 - eq * 0.5)) * lit)
          },
        })
        seal(m, tri0)
      }

      // Twin blazing tilted conical pulsar lighthouse beacons shooting from both magnetic poles!
      const beamLenUp = H * 0.42 * headScale
      const beamLenDown = Math.min(beamLenUp * 0.62, coreY * 0.56)
      for (const [sign, beamLen] of [[1, beamLenUp], [-1, beamLenDown]]) {
        const bDir = mul(magAxis, sign)
        const bF = frame(C, bDir)
        // Inner coherent laser core
        const tri0 = m.solid.length
        tube(m, [C, mad(C, bDir, beamLen * 0.5), mad(C, bDir, beamLen)], {
          keepRoot: true, sides: 6, cap: 'point',
          radius: t => Math.max(H * 0.004, coreR * mix(0.28, 0.08, t)),
          paint: (t, ang, p) => {
            m.root(C, bDir, false).bind(stemFlex, 0).flex(H * 0.006, t, sign > 0 ? 0.1 : 0.6)
              .skin(0.8, 0.98, 0.62).ink(pal.tip, 0.96).glow(gc2, (0.95 - t * 0.25) * lit)
          },
        })
        seal(m, tri0)
        // Wide translucent flaring pulsar lighthouse cone
        surface(m, ctx.k(16, 10), ctx.k(10, 6), (u, v) => {
          const a = u * TAU
          const rad = mix(coreR * 0.28, coreR * 1.35, Math.pow(v, 0.85))
          return add(C, add(add(mul(bF.x, Math.cos(a) * rad), mul(bF.z, Math.sin(a) * rad)), mul(bF.y, v * beamLen)))
        }, {
          loop: true, glass: true,
          paint: (u, v, p) => {
            const band = 0.5 + 0.5 * Math.cos(v * Math.PI * 6)
            m.root(C, bDir, false).bind(stemFlex, 0).flex(H * 0.006, v, sign > 0 ? 0.1 : 0.6)
              .skin(0.88, 0.94, 0.65).ink(mixc(pal.tip, pal.rim, v), 0.86)
              .glow(gc1, clamp((0.82 - v * 0.45) * (0.65 + 0.35 * band)) * lit)
          },
        })
      }
      m.at()
      return
    }

    if (kind === 'voxel') {
      // Stepped Crystalline Voxel-Cluster Tree: discrete cubic voxel trunk + stepped orthogonal branches + volumetric voxel canopy clusters!
      const vox = H * clamp(0.058 * headScale, 0.04, 0.078)
      const trunkSteps = clamp(Math.round(8 * mix(0.8, 1.15, (stemScale - 0.45) / 1.55)), 6, 10)
      const voxF = (cx, cy, cz) => ({ o: [cx, cy, cz], x: [1, 0, 0], y: UP, z: [0, 0, 1] })
      const totalTrunkH = trunkSteps * vox * 0.95
      const paintVox = (_flexVal, isLeaf, tone) => (fid, u, v, p) => {
        const border = smooth(0.76, 1, Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2)
        const baseC = isLeaf ? mixc(pal.disc, pal.rim, tone) : mixc(darkCol, pal.stem, tone)
        // Continuous height-based stem sway + local pivot p so faces never breathe apart (0.00% tear!)
        const contFlex = clamp(p[1] / totalTrunkH, 0, 1) * stemFlex
        m.root(p, UP, false).bind(contFlex, 0).flex(0)
          .skin(isLeaf ? 0.52 : 0.25, 0.86, isLeaf ? 0.45 : 0.22)
          .ink(mixc(baseC, pal.tip, border * (isLeaf ? 0.55 : 0.3)), 0.62 + 0.35 * (fid === 'py' ? 1 : 0.6))
          .glow(isLeaf ? (tone > 0.6 ? gc2 : gc1) : gc1, clamp((isLeaf ? 0.24 : 0.08) + border * (isLeaf ? 0.68 : 0.45)) * lit)
      }

      // Grounded stepped 3x3 cross voxel root pad at y = 0 (minY = 0!)
      const rootPads = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]
      for (const [gx, gz] of rootPads) {
        const hR = (gx === 0 && gz === 0) ? 1.1 : 0.65
        drawBox(m, voxF(gx * vox * 0.92, vox * hR * 0.5, gz * vox * 0.92), vox * 0.54, vox * hR * 0.5, vox * 0.54, paintVox(0, false, 0.15))
      }

      // Stepped pixelated voxel trunk climbing upward with subtle discrete horizontal shifts
      let tx = 0, tz = 0
      const trunkTops = []
      for (let s = 0; s < trunkSteps; s++) {
        const t = s / Math.max(1, trunkSteps - 1)
        if (s > 1 && s % 3 === 0) {
          tx += rng.pick([-1, 0, 1]) * vox * 0.35
          tz += rng.pick([-1, 0, 1]) * vox * 0.35
        }
        const cy = (s + 0.5) * vox * 0.95
        const rad = vox * mix(0.68, 0.46, t)
        drawBox(m, voxF(tx, cy, tz), rad, vox * 0.52, rad, paintVox(t * stemFlex, false, 0.2 + t * 0.55))
        trunkTops.push([tx, cy, tz, t * stemFlex])
      }

      const [topX, topY, topZ, topFlex] = trunkTops[trunkTops.length - 1]

      // Helper: build a 100% connected volumetric cluster of overlapping voxel cubes around (cx, cy, cz)
      const buildCluster = (cx, cy, cz, radCells, clusterFlex, seedOff) => {
        for (let dy = 0; dy <= radCells; dy++) {
          const span = dy === radCells ? Math.max(0, radCells - 1) : radCells
          for (let dx = -span; dx <= span; dx++) {
            for (let dz = -span; dz <= span; dz++) {
              const man = Math.abs(dx) + Math.abs(dz) + dy * 0.8
              if (man > radCells * 1.42) continue
              // Keep adjacent center core solid so zero disconnected voxels!
              if (man > radCells * 0.95 && ((dx * 7 + dz * 13 + dy * 5 + seedOff) & 3) === 0) continue
              const tone = clamp((dy + 0.5) / (radCells + 1) + ((dx + dz) * 0.08))
              const bx = cx + dx * vox * 0.88
              const by = cy + dy * vox * 0.88
              const bz = cz + dz * vox * 0.88
              const glassVox = dy === radCells && ((dx + dz) & 1) === 0
              drawBox(m, voxF(bx, by, bz), vox * 0.49, vox * 0.49, vox * 0.49, paintVox(clusterFlex, true, tone), { glass: glassVox })
            }
          }
        }
      }

      // Main apical voxel canopy cluster fused straight onto the trunk top
      buildCluster(topX, topY + vox * 0.75, topZ, 2, topFlex, 1)

      // 4 orthogonal stepped voxel limbs branching out from upper trunk levels, each crowned by a voxel canopy cluster!
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      for (let bi = 0; bi < dirs.length; bi++) {
        const [dx, dz] = dirs[bi]
        const startIdx = clamp(trunkSteps - 2 - (bi % 2), 2, trunkSteps - 1)
        const [sx, sy, sz, sFlex] = trunkTops[startIdx]
        const stepsOut = rng.int(2, 3)
        let bx = sx, by = sy, bz = sz
        for (let k = 1; k <= stepsOut; k++) {
          bx += dx * vox * 0.82
          bz += dz * vox * 0.82
          if (k >= 2) by += vox * 0.62
          const fB = mix(sFlex, topFlex, k / stepsOut)
          drawBox(m, voxF(bx, by, bz), vox * 0.44, vox * 0.44, vox * 0.44, paintVox(fB, false, 0.65))
        }
        buildCluster(bx, by + vox * 0.72, bz, 1, topFlex, bi * 7 + 3)
      }
      m.at()
      return
    }

    if (kind === 'glitchtree') {
      // Displaced Prismatic Scanline-Slice Spire: 9 horizontally sheared crystal strata bridged by vertical glowing data-bus struts!
      const slices = ctx.k(10, 8)
      const totalH = H * clamp(0.92 * mix(0.84, 1.1, (stemScale - 0.45) / 1.55), 0.7, 0.98)
      const sliceH = totalH / slices
      const maxR = H * 0.24 * headScale

      // Grounded crystalline base slab (slice 0 sits squarely at y = 0!)
      let prevC = [0, 0, 0]
      let prevR = maxR * 0.68
      const rgbShift = [
        [1.0, 0.22, 0.48],
        [0.18, 0.96, 0.88],
        [0.62, 0.35, 1.0],
      ]

      for (let i = 0; i < slices; i++) {
        const t = i / Math.max(1, slices - 1)
        const y0 = i * sliceH
        const y1 = y0 + sliceH * 0.66
        // Silhouette tapers like a sleek bonsai/cyber-pine, then flares into a wide prismatic crown!
        const profile = i === 0 ? 0.68 : i < 3 ? mix(0.42, 0.3, i / 3) : Math.sin(((t - 0.2) / 0.8) * Math.PI * 0.92) * 0.95 + 0.24
        const rad = Math.max(H * 0.038, maxR * profile)
        // Scanline horizontal shear offset (zero on base slice 0 so firmly grounded; bounded so vertical overlap stays strong!)
        const shearMag = i === 0 ? 0 : Math.min(rad, prevR) * rng.range(0.18, 0.62)
        const shearA = a0 + i * 1.9 + rng.range(-0.4, 0.4)
        const cx = Math.cos(shearA) * shearMag
        const cz = Math.sin(shearA) * shearMag
        const curC = [cx, y0, cz]
        const fl = t * stemFlex
        const prismCol = rgbShift[i % 3]

        // Bridge previous slice top -> current slice bottom with 3-4 glowing vertical data-bus struts (0 floating pieces!)
        if (i > 0) {
          const bridgeR = Math.min(prevR, rad) * 0.52
          const midX = (prevC[0] + cx) * 0.5, midZ = (prevC[2] + cz) * 0.5
          // Central solid data-spine connector
          drawFacetColumn(m, [midX, y0 - sliceH * 0.42, midZ], [midX, y0 + sliceH * 0.08, midZ], bridgeR * 0.42, bridgeR * 0.38, 6, 1, (bt, bu, p) => {
            m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0)
              .skin(0.35, 0.88, 0.45).ink(darkCol, 0.72).glow(gc1, 0.48 * lit)
          })
          // 3 luminous RGB glitch-bus laser pins linking slice surfaces
          for (let b = 0; b < 3; b++) {
            const ba = a0 + i + (b / 3) * TAU
            const px = midX + Math.cos(ba) * bridgeR * 0.78
            const pz = midZ + Math.sin(ba) * bridgeR * 0.78
            drawBeam(m, [px, y0 - sliceH * 0.4, pz], [px, y0 + sliceH * 0.08, pz], H * 0.006, H * 0.006, [1, 0, 0], (fid, u, v, p) => {
              m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0)
                .skin(0.7, 0.96, 0.6).ink(prismCol, 0.92).glow(prismCol, 0.88 * lit)
            })
          }
        }

        // Main crystalline faceted prism slice
        const sides = i % 2 === 0 ? 6 : 8
        drawFacetColumn(m, curC, [cx, y1, cz], rad, rad * 0.95, sides, 1, (st, su, p, n, ck) => {
          const isRim = ck === 'side'
          m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0)
            .skin(i % 3 === 1 ? 0.8 : 0.48, 0.95, 0.62)
            .ink(mixc(mixc(darkCol, pal.disc, t), prismCol, isRim ? 0.45 : 0.18), 0.72 + 0.25 * t)
            .glow(isRim ? prismCol : gc2, (isRim ? 0.72 : 0.28) * lit)
        }, { capTop: i === slices - 1 ? 'spire' : 'flat', spireH: sliceH * 0.85, glass: i % 3 === 1 })

        // Secondary chromatic "glitch echo" thin offset flange fused to one side of the slice
        if (i >= 2 && i < slices - 1) {
          const echoOff = [Math.cos(shearA + 0.9) * rad * 0.48, 0, Math.sin(shearA + 0.9) * rad * 0.48]
          const echoC = [cx + echoOff[0], y0 + sliceH * 0.34, cz + echoOff[2]]
          drawBox(m, frame(echoC, UP, [Math.cos(shearA), 0, Math.sin(shearA)]), rad * 0.56, sliceH * 0.14, rad * 0.38, (fid, u, v, p) => {
            m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0)
              .skin(0.75, 0.96, 0.68).ink(prismCol, 0.9).glow(prismCol, 0.82 * lit)
          }, { glass: true })
        }

        prevC = curC
        prevR = rad
      }
      m.at()
      return
    }

    // --- PRISMSLICE: Spiral-Galaxy Spore Pinwheel & Iridescent Crystal Prism Flora ---
    const r0 = H * 0.036
    const crownY = H * clamp(0.58 * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.42, 0.72)
    const C = [0, crownY, 0]
    cosmicBase(ctx, m, r0 * 1.2, H, 'crystals', { glowCol: gc1 })

    // Faceted twisted iridescent prism stalk
    drawFacetColumn(m, [0, 0, 0], C, r0 * 1.2, r0 * 0.55, 6, 7, (t, u, p) => {
      const edge = Math.pow(Math.abs(Math.cos(u * TAU * 3)), 10)
      m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
        .skin(0.55, 0.94, 0.62).ink(mixc(darkCol, pal.disc, 0.25 + t * 0.6), 0.6 + 0.4 * t)
        .glow(edge > 0.5 ? gc2 : gc1, (0.25 + edge * 0.55 + t * 0.2) * lit)
    }, { twist: 0.95 })

    // Tilted galactic bar-core & sweeping 5-arm logarithmic spiral-galaxy spore pinwheel!
    const pinAxis = tiltedAxis(a0, 0.48)
    const pF = frame(C, pinAxis)
    const coreR = H * 0.08 * headScale
    const pinR = H * 0.38 * headScale
    const nArms = 5

    // Galactic core nucleus
    drawEllipsoid(m, pF, coreR * 1.35, coreR * 0.68, coreR * 0.95, 14, 8, (u, v, p) => {
      m.root(C, UP, false).bind(stemFlex, 0).flex(0)
        .skin(0.75, 0.96, 0.62).ink(pal.tip, 0.95).glow(gc2, 0.92 * lit)
    })

    // 5 sweeping spiral-galaxy spore arms (each with a solid crystal spine + stepped prismatic tiles + thin glass nebula sail + glowing spore knots!)
    for (let i = 0; i < nArms; i++) {
      const armA = a0 + (i / nArms) * TAU
      const armSegs = ctx.k(16, 10)
      const armPts = Array.from({ length: armSegs + 1 }, (_, k) => {
        const t = k / armSegs
        const rad = mix(coreR * 0.55, pinR, Math.pow(t, 0.88))
        const ang = armA + t * Math.PI * 1.35
        const elev = Math.sin(t * Math.PI) * coreR * 0.42
        return add(C, add(add(mul(pF.x, Math.cos(ang) * rad), mul(pF.z, Math.sin(ang) * rad)), mul(pF.y, elev)))
      })
      const tri0 = m.solid.length
      tube(m, armPts, {
        keepRoot: true, sides: 5, cap: 'point',
        radius: t => Math.max(H * 0.004, r0 * mix(0.45, 0.1, t)),
        paint: (t, ang, p) => {
          m.root(C, pinAxis, false).bind(stemFlex, 0).flex(H * 0.015, t, i / nArms)
            .skin(0.62, 0.94, 0.6).ink(mixc(pal.tip, pal.disc, t), 0.86)
            .glow(t < 0.4 ? gc2 : gc1, (0.85 - t * 0.35) * lit)
        },
      })
      seal(m, tri0)

      // Stepped prismatic crystal slice tiles & glowing star-spore beads mounted squarely along the spiral arm!
      const nTiles = ctx.k(6, 4)
      for (let ti = 1; ti <= nTiles; ti++) {
        const frac = ti / (nTiles + 0.5)
        const idx = clamp(Math.round(frac * armSegs), 1, armSegs - 1)
        const tp = armPts[idx]
        const tang = norm(sub(armPts[idx + 1], armPts[idx - 1]))
        const tF = frame(tp, pF.y, tang)
        const tLen = (pinR / nTiles) * 0.52
        const tW = coreR * mix(0.68, 0.28, frac)
        drawBox(m, tF, tLen, coreR * 0.09, tW, (fid, u, v, p) => {
          m.root(C, pinAxis, false).bind(stemFlex, 0).flex(H * 0.015, frac, i / nArms)
            .skin(0.84, 0.96, 0.68).ink(mixc(pal.rim, pal.disc, frac), 0.88)
            .glow(ti % 2 === 0 ? gc2 : gc1, (0.52 + 0.42 * (1 - frac * 0.5)) * lit)
        }, { glass: ti % 2 === 1 })
        // Glowing star-knot spore bead on top of alternate tiles
        if (ti % 2 === 1) {
          const beadP = mad(tp, pF.y, coreR * 0.14)
          const bR = coreR * mix(0.2, 0.11, frac)
          drawEllipsoid(m, frame(beadP, pF.y), bR, bR, bR, 7, 5, (u, v, p) => {
            m.root(C, pinAxis, false).bind(stemFlex, 0).flex(H * 0.015, frac, i / nArms)
              .skin(0.72, 0.98, 0.55).ink(pal.tip, 0.96).glow(gc2, 0.94 * lit)
          })
        }
      }
    }

    m.at()
  }
}
