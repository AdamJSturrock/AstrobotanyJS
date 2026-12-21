// Cosmic, Magma & Glitch-Space Flora Engine for AstrobotanyJS (HERO CRAFT EDITION).
// Four procedural 3D archetypes compiling 20 distinct families — each with 4 genuinely distinct
// architectural seed plans (`ctx.once('plan', ...)`), dark obsidian/basalt mineral shading with
// `ctx.mark()` + `fbm()` micro-texture + `ctx.ground()` AO, restrained focal luminescence,
// zero static floating pieces, and zero-tear motion.
//
//   1. makeAccretionBuilder  — cosaccretion, cosquasar, coswormhole, cosnebula, cossupernova, cosringplanet, coscometbloom
//   2. makeGeothermalBuilder — cosmagmavent, cosbasaltchimney, coscaldera, coscryogeyser, cosfrostplume
//   3. makeEscherBuilder     — cospenrose, cosescherstair, cosziggurat, cosmonolith
//   4. makeGlitchBuilder     — cospulsar, cosvoxel, cosglitchtree, cosprismslice
import {
  add, clamp, cross, curve, dist, frame, len, lerp, mad, mix, mul, norm, smooth, sub, TAU,
} from '../core/math.js'
import { fbm } from '../core/noise.js'
import { frames, surface, tube } from '../core/shapes.js'
import { closedTube, even, heatColor, HOLE_TINTS, recordLens, seal } from '../parts/singularity.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Deterministic 4-plan selector ensuring consecutive seeds (e.g. 1..4) showcase all 4 architectural plans. */
function pickPlan4(ctx, key) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0
  const seedNum = Math.abs(typeof ctx.genome.seed === 'number' ? Math.floor(ctx.genome.seed) : (h ^ String(ctx.genome.seed).length))
  return ctx.once('plan:' + key, () => ['a', 'b', 'c', 'd'][(seedNum + Math.abs(h)) % 4])
}

/** Build an orthonormal tilted axis from vertical by `tilt` radians along azimuth `az`. */
function tiltedAxis(az, tilt) {
  const s = Math.sin(tilt), c = Math.cos(tilt)
  return norm([Math.cos(az) * s, c, Math.sin(az) * s])
}

/** Mineral / basalt / obsidian surface variation using 3D fbm grain + ctx.mark(). */
function mineralColor(ctx, baseCol, accentCol, p, t = 0.5, scale = 6.5, mixAmt = 0.28) {
  const H = Math.max(0.25, ctx.height)
  const n = fbm(p[0] * scale / H + 2.7, p[1] * scale / H + 4.1, p[2] * scale / H + 1.3, 3)
  const c = mixc(baseCol, accentCol, smooth(-0.25, 0.5, n) * mixAmt)
  return ctx.mark(c, p, clamp(t))
}

/**
 * Draw an outward-wound oriented 3D box with exact unit face normals.
 * `f` must be a right-handed frame `{ o, x, y, z }` where `cross(x, y) === z`.
 */
function drawBox(m, f, hx, hy, hz, paint, { glass = false } = {}) {
  const { o, x, y, z } = f
  const pt = (sx, sy, sz) => [
    o[0] + x[0] * sx * hx + y[0] * sy * hy + z[0] * sz * hz,
    o[1] + x[1] * sx * hx + y[1] * sy * hy + z[1] * sz * hz,
    o[2] + x[2] * sx * hx + y[2] * sy * hy + z[2] * sz * hz,
  ]
  const faceDefs = [
    ['px', x, [0, 1, 0], [0, 0, 1], [1, 0, 0]],
    ['nx', mul(x, -1), [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    ['py', y, [0, 0, 1], [1, 0, 0], [0, 1, 0]],
    ['ny', mul(y, -1), [1, 0, 0], [0, 0, 1], [0, -1, 0]],
    ['pz', z, [1, 0, 0], [0, 1, 0], [0, 0, 1]],
    ['nz', mul(z, -1), [0, 1, 0], [1, 0, 0], [0, 0, -1]],
  ]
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

/** Draw a crisp rectangular structural beam between p0 and p1. */
function drawBeam(m, p0, p1, halfW, halfD, hint, paint, { extend = 0, glass = false } = {}) {
  const diff = sub(p1, p0)
  const L = len(diff)
  if (L < 1e-5) return
  const dir = mul(diff, 1 / L)
  const mid = lerp(p0, p1, 0.5)
  const f = frame(mid, dir, hint)
  drawBox(m, f, halfW, L * 0.5 + extend, halfD, paint, { glass })
}

/** Draw a faceted polygonal/hexagonal column from p0 to p1 with flat-shaded outward normals. */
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

  const ringPt = (sIdx, rad, hFrac) => {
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

  for (let j = 0; j < segs; j++) {
    const t0 = j / segs, t1 = (j + 1) / segs
    const ra = radAt(t0), rb = radAt(t1)
    for (let i = 0; i < sides; i++) {
      const a0 = ringPt(i, ra, t0)
      const a1 = ringPt(i, rb, t1)
      const b1 = ringPt((i + 1) % sides, rb, t1)
      const b0 = ringPt((i + 1) % sides, ra, t0)
      const cr = cross(sub(a1, a0), sub(b0, a0))
      const n = len(cr) > 1e-9 ? norm(cr) : f.x
      const u = (i + 0.5) / sides
      paint(t0, u, a0, n, 'side'); const v0 = m.v(a0[0], a0[1], a0[2], n[0], n[1], n[2])
      paint(t1, u, a1, n, 'side'); const v1 = m.v(a1[0], a1[1], a1[2], n[0], n[1], n[2])
      paint(t1, u, b1, n, 'side'); const v2 = m.v(b1[0], b1[1], b1[2], n[0], n[1], n[2])
      paint(t0, u, b0, n, 'side'); const v3 = m.v(b0[0], b0[1], b0[2], n[0], n[1], n[2])
      m.quad(v0, v1, v2, v3)
    }
  }

  if (capTop === 'flat') {
    const topC = mad(p0, dir, L), n = dir
    paint(1, 0.5, topC, n, 'top')
    const cIdx = m.v(topC[0], topC[1], topC[2], n[0], n[1], n[2])
    const ringIdx = []
    for (let i = 0; i < sides; i++) {
      const p = ringPt(i, radAt(1), 1)
      paint(1, i / sides, p, n, 'top')
      ringIdx.push(m.v(p[0], p[1], p[2], n[0], n[1], n[2]))
    }
    for (let i = 0; i < sides; i++) m.tri(cIdx, ringIdx[(i + 1) % sides], ringIdx[i])
  } else if (capTop === 'spire') {
    const apex = mad(p0, dir, L + (spireH || r1 * 1.45))
    for (let i = 0; i < sides; i++) {
      const pa = ringPt(i, radAt(1), 1), pb = ringPt((i + 1) % sides, radAt(1), 1)
      const cr = cross(sub(apex, pa), sub(pb, pa))
      const n = len(cr) > 1e-9 ? norm(cr) : dir
      const u = (i + 0.5) / sides
      paint(1, u, pa, n, 'spire'); const ia = m.v(pa[0], pa[1], pa[2], n[0], n[1], n[2])
      paint(1, u, apex, n, 'spire'); const ic = m.v(apex[0], apex[1], apex[2], n[0], n[1], n[2])
      paint(1, u, pb, n, 'spire'); const ib = m.v(pb[0], pb[1], pb[2], n[0], n[1], n[2])
      m.tri(ia, ic, ib)
    }
  }

  if (capBot === 'flat') {
    const n = mul(dir, -1)
    paint(0, 0.5, p0, n, 'bot')
    const cIdx = m.v(p0[0], p0[1], p0[2], n[0], n[1], n[2])
    const ringIdx = []
    for (let i = 0; i < sides; i++) {
      const p = ringPt(i, radAt(0), 0)
      paint(0, i / sides, p, n, 'bot')
      ringIdx.push(m.v(p[0], p[1], p[2], n[0], n[1], n[2]))
    }
    for (let i = 0; i < sides; i++) m.tri(cIdx, ringIdx[i], ringIdx[(i + 1) % sides])
  }
  if (glass) m.glass(false)
}

/**
 * Draw a smooth curved dark obsidian/charred structural stalk with per-ring zero-tear binding.
 * ZERO white-out glow on structural bark (only subtle hairline ridge glint if requested).
 */
function cosmicStalk(ctx, m, pts, r0, r1, {
  f0 = 0, f1 = 0.2, ph = 0, ribs = 6, ribAmp = 0.12, dark = 0.28, veinGlow = 0.08, glowCol,
  sides = 8, flare = 0.52, twist = 0, cap = 'round', pearl = 0.2,
} = {}) {
  const { pal, lit, height: H } = ctx
  const P = even(pts, Math.max(6, pts.length - 1))
  const fs = frames(P), N = P.length - 1
  const tri0 = m.solid.length
  const gc = glowCol ?? pal.glow
  const darkBase = pal.base.map(v => 0.015 + v * dark)
  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(sides), cap, twist,
    radius: t => Math.max(H * 0.003, mix(r0, r1, t ** 0.85) * (1 + flare * Math.exp(-t * 11))),
    section: ribs ? a => 1 - ribAmp * Math.abs(Math.cos(a * ribs * 0.5)) ** 2 : undefined,
    paint: (t, a, p) => {
      const f = mix(f0, f1, t)
      const c = mixc(darkBase, pal.stemAt(clamp(0.08 + t * 0.5)).map(v => v * (dark + 0.16)), 0.35 + t * 0.45)
      const groove = ribs ? smooth(0.86, 1, Math.abs(Math.cos(a * ribs * 0.5))) : 0
      const q = P[Math.min(N, Math.round(t * N))]
      m.root(q, UP, false).bind(f, ph).flex(0)
        .skin(0.24, 0.58, pearl)
        .ink(mineralColor(ctx, c, pal.stem, p, t, 7, 0.28), clamp(ctx.ground(p) * (0.52 + 0.45 * t)))
        .glow(gc, groove * veinGlow * smooth(0.25, 1, t) * lit)
    },
  })
  seal(m, tri0)
  return P
}

/**
 * Morphology-matched dark grounded footings (ZERO glowing spiderwebs / ZERO washed-out plinths!).
 * Styles: 'roots' | 'plinth' | 'crystals' | 'basalt'
 */
function cosmicBase(ctx, m, baseR, H, style, { dark = 0.26, glowCol, ribs = 6 } = {}) {
  const { rng, pal, lit } = ctx
  const gc = glowCol ?? pal.glow
  const darkCol = pal.base.map(v => 0.015 + v * dark)
  const a0 = rng.range(0, TAU)
  m.at()

  if (style === 'basalt') {
    // Interlocked dark hexagonal basalt paving slabs at y = 0 (zero broad glow!)
    const nSlabs = ctx.k(8, 6)
    for (let i = 0; i < nSlabs; i++) {
      const a = a0 + (i / nSlabs) * TAU + rng.range(-0.18, 0.18)
      const d = i === 0 ? 0 : baseR * rng.range(0.95, 1.85)
      const sx = Math.cos(a) * d, sz = Math.sin(a) * d
      const sR = baseR * (i === 0 ? 1.45 : rng.range(0.65, 1.05))
      const sH = H * (i === 0 ? 0.055 : rng.range(0.022, 0.048))
      drawFacetColumn(m, [sx, -H * 0.004, sz], [sx, sH, sz], sR, sR * 0.94, 6, 1, (t, u, p) => {
        m.root(p, UP, false).bind(0, 0).flex(0)
          .skin(0.18, 0.44, 0.08)
          .ink(mineralColor(ctx, darkCol, pal.stem, p, t, 8, 0.24), 0.48 + 0.4 * t).glow()
      })
    }
    return
  }

  if (style === 'plinth') {
    // Stepped beveled dark basalt architectural temple pedestal (0 broad glow, hairline rim inlay only)
    const tiers = 3
    for (let i = 0; i < tiers; i++) {
      const y0 = i * H * 0.03 - H * 0.004
      const y1 = (i + 1) * H * 0.032
      const rad = baseR * mix(1.95, 1.08, i / (tiers - 1))
      drawFacetColumn(m, [0, y0, 0], [0, y1, 0], rad, rad * 0.96, ribs, 1, (t, u, p, n, kind) => {
        const edge = kind === 'top' ? 0 : smooth(0.88, 1, t)
        m.root(p, UP, false).bind(0, 0).flex(0)
          .skin(0.2, 0.65, 0.16)
          .ink(mineralColor(ctx, darkCol, pal.stem, p, i / tiers, 6, 0.28), 0.5 + 0.35 * (i / tiers))
          .glow(gc, edge * 0.14 * lit)
      })
    }
    return
  }

  if (style === 'crystals') {
    // Dark smoky mineral/ice crystal buttress shards (crisp facets, luminous tips only!)
    const n = ctx.k(7, 5)
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18)
      const tilt = rng.range(0.34, 0.65)
      const lenC = H * rng.range(0.1, 0.18)
      const rC = baseR * rng.range(0.45, 0.72)
      const p0 = [Math.cos(a) * baseR * 0.38, -H * 0.004, Math.sin(a) * baseR * 0.38]
      const p1 = add(p0, [Math.cos(a) * Math.sin(tilt) * lenC, Math.cos(tilt) * lenC, Math.sin(a) * Math.sin(tilt) * lenC])
      drawFacetColumn(m, p0, p1, rC, rC * 0.52, 6, 2, (t, u, p, n, kind) => {
        m.root([p0[0], 0, p0[2]], UP, false).bind(t * 0.025, 0).flex(0)
          .skin(0.55, 0.9, 0.42)
          .ink(mineralColor(ctx, darkCol, pal.disc, p, t, 7, 0.45), 0.52 + 0.42 * t)
          .glow(gc, (kind === 'spire' ? 0.52 : smooth(0.75, 1, t) * 0.2) * lit)
      }, { capTop: 'spire', capBot: 'flat', spireH: rC * 1.1 })
    }
    drawFacetColumn(m, [0, -H * 0.004, 0], [0, H * 0.052, 0], baseR * 1.32, baseR * 0.95, 6, 1, (t, u, p) => {
      m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0)
        .skin(0.35, 0.78, 0.25).ink(darkCol, 0.54).glow()
    })
    return
  }

  // Default 'roots': Gnarled dark charred obsidian root buttress claws grounded cleanly at y = 0
  const n = ctx.k(6, 4)
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + rng.range(-0.24, 0.24)
    const reach = Math.max(baseR * 2.5, H * rng.range(0.14, 0.22))
    const rise = H * rng.range(0.08, 0.14)
    const out = [Math.cos(a), 0, Math.sin(a)]
    const pts = curve([
      [out[0] * baseR * 0.22, rise, out[2] * baseR * 0.22],
      [out[0] * reach * 0.52, rise * 0.52, out[2] * reach * 0.52],
      [out[0] * reach * 0.88, H * 0.016, out[2] * reach * 0.88],
      [out[0] * reach, 0.001, out[2] * reach],
    ], ctx.k(8, 5))
    const tri0 = m.solid.length
    tube(m, pts, {
      keepRoot: true, sides: ctx.sides(6), cap: 'round',
      radius: t => Math.max(H * 0.004, baseR * mix(0.68, 0.16, t)),
      paint: (t, ang, p) => {
        m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0)
          .skin(0.24, 0.56, 0.16)
          .ink(mineralColor(ctx, darkCol, pal.stem, p, t, 7, 0.25), clamp(ctx.ground(p) * (0.55 + 0.35 * (1 - t))))
          .glow()
      },
    })
    seal(m, tri0)
  }
}

/** Draw a smooth UV ellipsoid aligned to frame `f`. */
function drawEllipsoid(m, f, rx, ry, rz, nu, nv, paint, { glass = false } = {}) {
  surface(m, nu, nv, (u, v) => {
    const th = u * TAU, ph = (v - 0.5) * Math.PI
    const cp = Math.cos(ph), sp = Math.sin(ph)
    const lx = Math.cos(th) * cp * rx, ly = sp * ry, lz = Math.sin(th) * cp * rz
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
    const stemFlex = spec.stemFlex ?? 0.15
    const heat = clamp(g.discHeat ?? spec.heat ?? 0.62)
    const tint = spec.tint ?? (rng.chance(0.35) ? rng.pick(HOLE_TINTS.slice(1)) : [1, 1, 1])
    const gc1 = spec.useHeat ? heatColor(heat, tint) : pal.glow
    const gc2 = spec.useHeat ? heatColor(clamp(heat + 0.25), tint) : pal.glow2
    const darkCol = pal.base.map(v => 0.015 + v * 0.24)
    const coreCol = spec.voidCore ? [0.008, 0.008, 0.014] : pal.throat

    // Select 1 of 4 dramatic architectural seed plans for this family!
    const plan = pickPlan4(ctx, kind)

    // Helper: draw one complete Accretion / Singularity Disc Head at center C with frame dF and bind flex `bFlex`
    const drawAccretionHead = (C, dF, cR, bFlex, opts = {}) => {
      const lockC = (p = C) => m.root(p, UP, false).bind(bFlex, 0).flex(0)
      const nArms = opts.arms ?? spec.arms ?? 5
      const discOut = opts.discOut ?? H * (spec.discOut ?? 0.36) * headScale
      const turns = opts.turns ?? spec.turns ?? 1.18
      const rIn = cR * 0.78
      const hostV = m.n

      // Dark obsidian event-horizon core with crisp thin photon rim
      drawEllipsoid(m, dF, cR, cR, cR, ctx.k(18, 11), ctx.k(11, 6), (u, v, p) => {
        lockC(p)
        const eq = 1 - Math.abs(v - 0.5) * 2
        m.skin(0.08, 0.98, 0.55).ink(coreCol, 0.96).glow(gc2, smooth(0.82, 1, eq) * 0.42 * lit)
      })
      if (opts.lens !== false && spec.lens) {
        recordLens(ctx, { p: C, r: cR * 0.92, axis: dF.y, heat, spin: spec.spin ?? 1.25, tint, discOut: 3.5, seed: rng.range(0, 90), host: hostV, along: 0 })
      }

      // Crisp luminous inner spiral arms shading cleanly from hot inner ring into dark cosmic dust edges!
      for (let i = 0; i < nArms; i++) {
        const armA = a0 + (i / nArms) * TAU
        const wMax = discOut * (spec.armWidth ?? 0.22)
        surface(m, ctx.k(6, 4), ctx.k(18, 10), (u, v) => {
          const s = (u - 0.5) * 2
          const rad = mix(rIn, discOut, Math.pow(v, 0.9))
          const ang = armA + v * TAU * turns
          const w = wMax * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.88)) ** 0.65 * (1 - v * 0.2)
          const ca = Math.cos(ang), sa = Math.sin(ang)
          const rx = ca * rad - sa * s * w * 0.46
          const rz = sa * rad + ca * s * w * 0.46
          const ry = Math.sin(v * Math.PI * 2 + i) * cR * 0.14 + s * w * 0.1
          return add(C, add(add(mul(dF.x, rx), mul(dF.z, rz)), mul(dF.y, ry)))
        }, {
          thin: true,
          paint: (u, v, p) => {
            const edge = Math.abs(u - 0.5) * 2
            const spine = 1 - smooth(0, 0.72, edge)
            const innerHot = Math.pow(1 - v, 1.35)
            const dustCol = mixc(pal.disc, darkCol, smooth(0.28, 0.95, v))
            const col = mixc(dustCol, pal.tip, innerHot * spine * 0.85)
            m.root(C, dF.y, false).bind(bFlex, 0).flex(H * 0.026, v, i / nArms)
              .skin(0.62, 0.86, 0.44).ink(col, 0.55 + 0.45 * (1 - v * 0.65))
              .glow(v < 0.3 ? gc2 : gc1, clamp(innerHot * 0.72 + spine * (1 - v * 0.7) * 0.35) * lit)
          },
        })
      }

      // Crisp blazing inner photon collar bridged solidly into core via 4 dark struts
      const photonR = cR * 1.42, pSegs = ctx.k(26, 14)
      const pLoop = Array.from({ length: pSegs }, (_, i) => {
        const a = (i / pSegs) * TAU
        return add(C, add(mul(dF.x, Math.cos(a) * photonR), mul(dF.z, Math.sin(a) * photonR)))
      })
      closedTube(m, pLoop, {
        keepRoot: true, sides: ctx.sides(6), flat: 0.45,
        radius: () => Math.max(H * 0.0045, cR * 0.105),
        paint: (t, ang, p) => { lockC(p); m.skin(0.45, 0.96, 0.55).ink(pal.tip, 0.95).glow(gc2, 0.86 * lit) },
      })
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * TAU
        const pOut = add(C, add(mul(dF.x, Math.cos(a) * photonR), mul(dF.z, Math.sin(a) * photonR)))
        const tri0 = m.solid.length
        tube(m, [C, lerp(C, pOut, 0.5), pOut], {
          keepRoot: true, sides: 5, cap: 'round', radius: () => Math.max(H * 0.003, cR * 0.08),
          paint: (t, ang, p) => { lockC(p); m.skin(0.24, 0.72, 0.25).ink(darkCol, 0.68).glow() },
        })
        seal(m, tri0)
      }

      // Optional polar jets
      if (opts.jets) {
        const jetUp = H * (opts.jetLen ?? spec.jetLen ?? 0.36) * headScale
        const jetDown = Math.min(C[1] * 0.68, jetUp * 0.58)
        const jetR0 = Math.max(H * 0.005, cR * 0.21), jetR1 = Math.max(H * 0.004, cR * 0.34)
        for (const [sign, jLen] of [[1, jetUp], [-1, jetDown]]) {
          const jDir = mul(dF.y, sign), jF = frame(C, jDir)
          const jN = ctx.k(12, 7)
          const jPts = Array.from({ length: jN + 1 }, (_, i) => mad(C, jDir, (i / jN) * jLen))
          const tri0 = m.solid.length
          tube(m, jPts, {
            keepRoot: true, sides: ctx.sides(7), cap: 'point',
            radius: t => mix(jetR0, jetR1 * 0.34, t) * (1 + 0.16 * Math.sin(t * Math.PI * 5)),
            paint: (t, ang, p) => {
              m.root(p, jDir, false).bind(bFlex, 0).flex(H * 0.004, t, sign > 0 ? 0.1 : 0.6)
                .skin(0.75, 0.96, 0.55).ink(mixc(pal.tip, pal.rim, t), 0.95)
                .glow(gc2, (0.86 - t * 0.32) * lit)
            },
          })
          seal(m, tri0)
          surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
            const a = u * TAU + v * Math.PI * 1.4
            const rad = mix(jetR0 * 0.85, jetR1 * 0.92, Math.pow(v, 0.85))
            return add(jF.o, add(add(mul(jF.x, Math.cos(a) * rad), mul(jF.z, Math.sin(a) * rad)), mul(jF.y, v * jLen * 0.96)))
          }, {
            loop: true, glass: true,
            paint: (u, v, p) => {
              m.root(p, jDir, false).bind(bFlex, 0).flex(H * 0.004, v, sign > 0 ? 0.1 : 0.6)
                .skin(0.84, 0.92, 0.45).ink(mixc(darkCol, pal.rim, 0.55), 0.65)
                .glow(gc1, clamp((0.26 - v * 0.18) * (0.65 + 0.35 * Math.cos(u * TAU * 3))) * lit)
            },
          })
          if (sign > 0 && opts.pinchCoil) {
            const cSegs = ctx.k(24, 14)
            const cPts = Array.from({ length: cSegs + 1 }, (_, i) => {
              const t = i / cSegs, ang = a0 + t * TAU * 3.0, rad = mix(jetR0 * 0.9, jetR1 * 0.92, t)
              return add(jF.o, add(add(mul(jF.x, Math.cos(ang) * rad), mul(jF.z, Math.sin(ang) * rad)), mul(jF.y, t * jLen * 0.88)))
            })
            const tri1 = m.solid.length
            tube(m, cPts, {
              keepRoot: true, sides: 5, cap: 'round', radius: () => Math.max(H * 0.003, cR * 0.06),
              paint: (t, ang, p) => m.root(p, jDir, false).bind(bFlex, 0).flex(H * 0.004, t, 0.1).skin(0.32, 0.88, 0.45).ink(pal.tip, 0.9).glow(gc2, 0.78 * lit),
            })
            seal(m, tri1)
          }
        }
      }

      // Optional tethered orbital halo rings (dark metallic ring with bright orbital jewel knots!)
      const haloN = opts.halos ?? 0
      for (let hr = 0; hr < haloN; hr++) {
        const hR = cR * mix(1.95, 2.75, haloN > 1 ? hr / (haloN - 1) : 0.35)
        const hAxis = tiltedAxis(a0 + 1.2 + hr * 1.45, 0.68 + hr * 0.35)
        const hF = frame(C, hAxis), hSegs = ctx.k(26, 14)
        const hLoop = Array.from({ length: hSegs }, (_, i) => add(C, add(mul(hF.x, Math.cos((i / hSegs) * TAU) * hR), mul(hF.z, Math.sin((i / hSegs) * TAU) * hR))))
        closedTube(m, hLoop, {
          keepRoot: true, sides: ctx.sides(6), flat: 0.72, radius: () => Math.max(H * 0.0038, cR * 0.075),
          paint: (t, ang, p) => {
            lockC(p)
            const hi = smooth(0.55, 1, Math.sin(t * TAU * 3))
            m.skin(0.24, 0.86, 0.42).ink(mixc(darkCol, pal.rim, 0.25 + hi * 0.45), 0.72).glow(hr % 2 === 0 ? gc1 : gc2, hi * 0.55 * lit)
          },
        })
        for (let s = 0; s < 3; s++) {
          const a = a0 + hr * 0.7 + (s / 3) * TAU
          const pRing = add(C, add(mul(hF.x, Math.cos(a) * hR), mul(hF.z, Math.sin(a) * hR)))
          const midP = add(lerp(C, pRing, 0.5), mul(hF.y, cR * 0.2 * (s % 2 ? 1 : -1)))
          const tri0 = m.solid.length
          tube(m, curve([C, midP, pRing], ctx.k(8, 5)), {
            keepRoot: true, sides: 5, cap: 'round', radius: t => Math.max(H * 0.0026, cR * mix(0.07, 0.048, t)),
            paint: (t, ang, p) => { lockC(p); m.skin(0.22, 0.74, 0.25).ink(darkCol, 0.68).glow() },
          })
          seal(m, tri0)
          drawEllipsoid(m, frame(pRing, UP), cR * 0.125, cR * 0.125, cR * 0.125, 8, 5, (u, v, p) => {
            lockC(p); m.skin(0.55, 0.95, 0.5).ink(pal.tip, 0.92).glow(gc2, 0.85 * lit)
          })
        }
      }
    }

    const coreY = H * clamp((spec.coreY ?? 0.56) * mix(0.84, 1.1, (stemScale - 0.45) / 1.55), 0.36, 0.72)
    const coreR = H * (spec.coreR ?? 0.095) * headScale
    const leanR = H * (spec.lean ?? 0.04)
    const C = [Math.cos(a0) * leanR, coreY, Math.sin(a0) * leanR]
    const tiltMag = (spec.discTilt ?? 0.32) * (rng.chance(0.5) ? 1 : -1)
    const discAxis = tiltedAxis(a0 + 0.55, Math.abs(tiltMag))
    const dF = frame(C, discAxis)
    const lockCrown = (p = C) => m.root(p, UP, false).bind(stemFlex, 0).flex(0)

    // ----- 1A. WORMHOLE: 4 plans (a: chalice, b: arch bridge, c: stacked double-waist, d: leaning funnel) -----
    if (kind === 'wormhole') {
      cosmicBase(ctx, m, r0 * 1.25, H, plan === 'b' ? 'basalt' : 'plinth', { glowCol: gc1 })

      if (plan === 'b') {
        // Dramatic curving Einstein-Rosen bridge arch springing from two grounded anchors!
        const span = H * 0.32 * headScale, archH = H * 0.78
        const nRibs = ctx.k(8, 6), segs = ctx.k(24, 14)
        const archPt = t => [mix(-span, span, t), Math.sin(t * Math.PI) * archH, Math.sin(t * Math.PI * 2) * H * 0.04]
        const spinePts = Array.from({ length: segs + 1 }, (_, k) => archPt(k / segs))
        const afs = frames(spinePts)
        for (let i = 0; i < nRibs; i++) {
          const ang0 = (i / nRibs) * TAU
          const pts = afs.map((f, k) => {
            const t = k / segs, s = (t - 0.5) * 2
            const rad = mix(coreR * 0.85, H * 0.16 * headScale, s * s)
            const ang = ang0 + t * Math.PI * 0.9
            return add(f.o, add(mul(f.x, Math.cos(ang) * rad), mul(f.z, Math.sin(ang) * rad)))
          })
          const tri0 = m.solid.length
          tube(m, pts, {
            keepRoot: true, sides: 5, cap: 'round', radius: () => Math.max(H * 0.005, r0 * 0.4),
            paint: (t, ang, p) => {
              const wg = Math.exp(-(((t - 0.5) * 3.8) ** 2))
              m.root([p[0], p[1], p[2]], UP, false).bind(clamp(p[1] / archH) * stemFlex, 0).flex(0)
                .skin(0.24, 0.78, 0.3).ink(mineralColor(ctx, darkCol, pal.disc, p, t, 7, 0.35), 0.55 + 0.4 * wg).glow(gc2, wg * 0.65 * lit)
            },
          })
          seal(m, tri0)
        }
        // Central crest event-horizon jewel bridged to crest ribs
        const crestC = archPt(0.5), crestF = afs[Math.floor(segs / 2)]
        const crestR = coreR * 0.92
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU, pOut = add(crestC, add(mul(crestF.x, Math.cos(a) * crestR), mul(crestF.z, Math.sin(a) * crestR)))
          const tri0 = m.solid.length
          tube(m, [crestC, pOut], { keepRoot: true, sides: 5, cap: 'round', radius: () => r0 * 0.25, paint: (t, ang, p) => m.root(p, UP, false).bind(stemFlex, 0).flex(0).skin(0.25, 0.75, 0.3).ink(darkCol).glow(gc2, t * 0.5 * lit) })
          seal(m, tri0)
        }
        drawEllipsoid(m, frame(crestC, UP), coreR * 0.52, coreR * 0.52, coreR * 0.52, 14, 8, (u, v, p) => {
          m.root(p, UP, false).bind(stemFlex, 0).flex(0).skin(0.08, 0.98, 0.5).ink([0.006, 0.006, 0.012], 0.95).glow(gc2, 0.28 * lit)
        })
        m.at()
        return
      }

      // Plans a (hyperbolic chalice), c (double-waisted stacked tower), d (leaning oblique warped funnel)
      const waistR = coreR * (plan === 'c' ? 0.95 : 1.15)
      const mouthR = H * (plan === 'c' ? 0.23 : 0.28) * headScale
      const topY = Math.min(H * 0.96, coreY + H * 0.38)
      const nRibs = ctx.k(10, 7), segs = ctx.k(24, 14)
      const leanX = plan === 'd' ? Math.cos(a0) * H * 0.18 : 0
      const leanZ = plan === 'd' ? Math.sin(a0) * H * 0.18 : 0
      const radAtT = t => plan === 'c'
        ? mix(waistR * 0.85, mouthR, Math.pow(Math.abs(Math.cos(t * TAU)), 1.4))
        : mix(waistR, mouthR, ((t - 0.5) * 2) ** 2) * (t < 0.1 ? mix(0.85, 1.0, t / 0.1) : 1)

      for (let i = 0; i < nRibs; i++) {
        const ang0 = a0 + (i / nRibs) * TAU
        const pts = Array.from({ length: segs + 1 }, (_, k) => {
          const t = k / segs, rad = radAtT(t), ang = ang0 + t * Math.PI * (plan === 'd' ? 1.2 : 0.85)
          return [leanX * t + Math.cos(ang) * rad, t * topY, leanZ * t + Math.sin(ang) * rad]
        })
        const tri0 = m.solid.length
        tube(m, pts, {
          keepRoot: true, sides: ctx.sides(6), cap: 'round',
          radius: t => Math.max(H * 0.005, r0 * mix(0.55, 0.3, Math.abs(t - 0.5) * 2)),
          paint: (t, ang, p) => {
            const wg = plan === 'c' ? Math.sin(t * TAU) ** 4 : Math.exp(-(((t - 0.5) * 3.8) ** 2))
            m.root([leanX * t, p[1], leanZ * t], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
              .skin(0.24, 0.78, 0.32).ink(mineralColor(ctx, darkCol, pal.disc, p, t, 7, 0.32), 0.52 + 0.45 * wg)
              .glow(gc2, wg * 0.58 * lit)
          },
        })
        seal(m, tri0)
      }
      const ringLevels = plan === 'c' ? [0.05, 0.25, 0.5, 0.75, 0.98] : [0.05, 0.5, 0.99]
      for (const rt of ringLevels) {
        const rr = radAtT(rt) * 1.01, yy = rt * topY, rSegs = ctx.k(26, 14)
        const rPts = Array.from({ length: rSegs }, (_, i) => [leanX * rt + Math.cos((i / rSegs) * TAU) * rr, yy, leanZ * rt + Math.sin((i / rSegs) * TAU) * rr])
        closedTube(m, rPts, {
          keepRoot: true, sides: 6, radius: () => Math.max(H * 0.0055, r0 * 0.38),
          paint: (t, ang, p) => m.root([leanX * rt, yy, leanZ * rt], UP, false).bind(clamp(yy / topY) * stemFlex, 0).flex(0).skin(0.3, 0.88, 0.42).ink(pal.rim, 0.78).glow(gc2, (rt > 0.2 && rt < 0.8 ? 0.78 : 0.42) * lit),
        })
      }
      surface(m, ctx.k(22, 13), ctx.k(14, 9), (u, v) => {
        const rad = radAtT(v) * 0.94, a = u * TAU + v * Math.PI * 0.5
        return [leanX * v + Math.cos(a) * rad, mix(H * 0.04, topY, v), leanZ * v + Math.sin(a) * rad]
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => {
          const wg = Math.exp(-(((v - 0.5) * 3.6) ** 2))
          const grid = Math.pow(Math.abs(Math.cos(u * TAU * nRibs * 0.5)), 14)
          m.root([leanX * v, p[1], leanZ * v], UP, false).bind(clamp(p[1] / topY) * stemFlex, 0).flex(0)
            .skin(0.84, 0.94, 0.48).ink(mixc(darkCol, pal.rim, 0.35 + wg * 0.45), 0.72)
            .glow(wg > 0.5 ? gc2 : gc1, clamp(wg * 0.45 + grid * 0.28) * lit)
        },
      })
      const coreP = [leanX * 0.5, topY * 0.5, leanZ * 0.5]
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * TAU, pOut = [coreP[0] + Math.cos(a) * radAtT(0.5), coreP[1], coreP[2] + Math.sin(a) * radAtT(0.5)]
        const tri0 = m.solid.length
        tube(m, [coreP, lerp(coreP, pOut, 0.5), pOut], { keepRoot: true, sides: 5, cap: 'round', radius: () => r0 * 0.26, paint: (t, ang, p) => m.root(coreP, UP, false).bind(0.5 * stemFlex, 0).flex(0).skin(0.22, 0.78, 0.3).ink(darkCol).glow(gc2, t * 0.42 * lit) })
        seal(m, tri0)
      }
      const hostV = m.n
      drawEllipsoid(m, frame(coreP, UP), coreR * 0.6, coreR * 0.6, coreR * 0.6, 14, 9, (u, v, p) => {
        m.root(coreP, UP, false).bind(0.5 * stemFlex, 0).flex(0).skin(0.08, 0.98, 0.5).ink([0.006, 0.006, 0.012], 0.95).glow(gc2, 0.18 * lit)
      })
      if (spec.lens) recordLens(ctx, { p: coreP, r: coreR * 0.62, axis: UP, heat, spin: 1.15, tint, discOut: 3.1, seed: rng.range(0, 90), host: hostV, along: 0 })
      m.at()
      return
    }

    // ----- 1B. ACCRETION & QUASAR: 4 dramatic plans each! -----
    if (kind === 'accretion' || kind === 'quasar') {
      cosmicBase(ctx, m, r0 * 1.15, H, plan === 'c' ? 'plinth' : (spec.baseStyle ?? 'roots'), { glowCol: gc1 })

      if (plan === 'b') {
        // BINARY BLACK-HOLE / BINARY QUASAR TREE: gnarled forked trunk holding TWO tilted orbiting accretion discs!
        const forkY = coreY * 0.55
        const trunkPts = curve([[0, -H * 0.005, 0], [Math.cos(a0) * H * 0.03, forkY * 0.5, Math.sin(a0) * H * 0.03], [0, forkY, 0]], 8)
        cosmicStalk(ctx, m, trunkPts, r0 * 1.25, r0 * 0.78, { f0: 0, f1: stemFlex * 0.5, ribs: 6, flare: 0.6 })
        const fFork = stemFlex * 0.5
        const c1 = [Math.cos(a0) * H * 0.16, coreY * 1.12, Math.sin(a0) * H * 0.16]
        const c2 = [-Math.cos(a0) * H * 0.2, coreY * 0.84, -Math.sin(a0) * H * 0.2]
        cosmicStalk(ctx, m, curve([[0, forkY, 0], lerp([0, forkY, 0], c1, 0.5), c1], 9), r0 * 0.72, r0 * 0.42, { f0: fFork, f1: stemFlex, ribs: 5, flare: 0.1 })
        cosmicStalk(ctx, m, curve([[0, forkY, 0], lerp([0, forkY, 0], c2, 0.5), c2], 9), r0 * 0.62, r0 * 0.34, { f0: fFork, f1: stemFlex * 0.86, ribs: 5, flare: 0.1 })
        drawAccretionHead(c1, frame(c1, tiltedAxis(a0 + 0.4, 0.38)), coreR * 0.92, stemFlex, { discOut: H * 0.29 * headScale, jets: true, jetLen: 0.32, halos: 1, pinchCoil: kind === 'quasar' })
        drawAccretionHead(c2, frame(c2, tiltedAxis(a0 - 1.1, 0.55)), coreR * 0.64, stemFlex * 0.86, { discOut: H * 0.21 * headScale, jets: kind === 'quasar', jetLen: 0.22, halos: 0, lens: false })
        m.at()
        return
      }

      if (plan === 'c') {
        // TOWERING POLAR-JET SPIRE: twin braided or triple magnetic trunks + double-deck spiral disc skirts!
        const nStrands = kind === 'quasar' ? 3 : 2
        const segs = ctx.k(22, 12)
        for (let s = 0; s < nStrands; s++) {
          const pts = Array.from({ length: segs + 1 }, (_, i) => {
            const t = i / segs, rad = r0 * 1.5 * Math.sin(t * Math.PI * 0.92) * (1 - t * 0.35)
            const ang = a0 + (s / nStrands) * TAU + t * TAU * 1.65
            return [Math.cos(ang) * rad, t * coreY, Math.sin(ang) * rad]
          })
          cosmicStalk(ctx, m, pts, r0 * 0.85, r0 * 0.4, { f0: 0, f1: stemFlex, ribs: 5, flare: 0.6 })
        }
        drawAccretionHead([0, coreY, 0], frame([0, coreY, 0], tiltedAxis(a0, 0.18)), coreR * 0.96, stemFlex, { discOut: H * 0.34 * headScale, jets: true, jetLen: 0.46, halos: 1, pinchCoil: true })
        // Lower secondary accretion skirt disc around trunk mid-height
        const lowC = [0, coreY * 0.62, 0]
        drawAccretionHead(lowC, frame(lowC, tiltedAxis(a0 + 1.5, 0.24)), coreR * 0.55, stemFlex * 0.62, { discOut: H * 0.22 * headScale, jets: false, halos: 0, lens: false, arms: 4 })
        m.at()
        return
      }

      if (plan === 'd') {
        // DRAMATICALLY LEANING COSMIC ARC: sweeping curved obsidian bough tilting the spiral canopy sharply sideways + orbiting satellite node!
        const dx = Math.cos(a0), dz = Math.sin(a0)
        const cLean = [dx * H * 0.22, coreY * 1.06, dz * H * 0.22]
        const pts = curve([[0, -H * 0.005, 0], [-dx * H * 0.09, coreY * 0.36, -dz * H * 0.09], [dx * H * 0.08, coreY * 0.74, dz * H * 0.08], cLean], 14)
        cosmicStalk(ctx, m, pts, r0 * 1.24, r0 * 0.48, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.65 })
        drawAccretionHead(cLean, frame(cLean, tiltedAxis(a0, 0.84)), coreR * 1.04, stemFlex, { discOut: H * 0.39 * headScale, jets: true, jetLen: 0.38, halos: 1, pinchCoil: kind === 'quasar' })
        // Low counter-balancing satellite singularity bud on opposite side of trunk
        const satBase = [-dx * H * 0.04, coreY * 0.44, -dz * H * 0.04]
        const satPos = [-dx * H * 0.2, coreY * 0.56, -dz * H * 0.2]
        cosmicStalk(ctx, m, curve([satBase, lerp(satBase, satPos, 0.5), satPos], 7), r0 * 0.46, r0 * 0.24, { f0: 0.44 * stemFlex, f1: 0.58 * stemFlex, ribs: 4, flare: 0.1 })
        drawAccretionHead(satPos, frame(satPos, tiltedAxis(a0 + 2.4, 0.5)), coreR * 0.46, 0.58 * stemFlex, { discOut: H * 0.15 * headScale, arms: 4, jets: false, halos: 0, lens: false })
        m.at()
        return
      }

      // Plan 'a': Classic monumental tilted accretion canopy / braided quasar spire
      if (kind === 'quasar') {
        const segs = ctx.k(22, 12)
        for (let s = 0; s < 2; s++) {
          const pts = Array.from({ length: segs + 1 }, (_, i) => {
            const t = i / segs, rad = r0 * 1.5 * Math.sin(t * Math.PI * 0.92) * (1 - t * 0.35)
            const ang = a0 + s * Math.PI + t * TAU * 1.65
            return [mix(0, C[0], t) + Math.cos(ang) * rad, t * C[1], mix(0, C[2], t) + Math.sin(ang) * rad]
          })
          cosmicStalk(ctx, m, pts, r0 * 0.9, r0 * 0.44, { f0: 0, f1: stemFlex, ribs: 5, flare: 0.65 })
        }
      } else {
        const swayDir = [Math.cos(a0 + 1.1), 0, Math.sin(a0 + 1.1)]
        const pts = curve([[0, -H * 0.005, 0], [swayDir[0] * H * 0.055, coreY * 0.34, swayDir[2] * H * 0.055], [C[0] - swayDir[0] * H * 0.03, coreY * 0.72, C[2] - swayDir[2] * H * 0.03], C], 14)
        cosmicStalk(ctx, m, pts, r0 * 1.2, r0 * 0.5, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.65 })
      }
      drawAccretionHead(C, dF, coreR, stemFlex, { jets: !!spec.polarJets, halos: spec.haloRings ?? 1, pinchCoil: kind === 'quasar' })
      m.at()
      return
    }

    // ----- 1C. RINGPLANET: 4 plans (a: saturn, b: orrery tree, c: vertical polar rings, d: twin crossed rings) -----
    if (kind === 'ringplanet') {
      cosmicBase(ctx, m, r0 * 1.2, H, plan === 'd' ? 'plinth' : 'roots', { glowCol: gc1 })

      const drawPlanetHead = (pos, ax, pR, bFlex, doubleRing = false) => {
        const pF = frame(pos, ax)
        const lockP = (p = pos) => m.root(p, UP, false).bind(bFlex, 0).flex(0)
        drawEllipsoid(m, pF, pR, pR * 0.78, pR, ctx.k(18, 12), ctx.k(12, 7), (u, v, p) => {
          lockP(p)
          const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 9 + Math.sin(u * TAU * 2) * 0.35)
          const storm = Math.exp(-(((v - 0.42) * 8) ** 2 + (Math.sin((u - 0.25) * Math.PI) * 5) ** 2))
          const col = mixc(mixc(pal.stemAt(0.25), pal.disc, band), pal.tip, storm * 0.72)
          m.skin(0.38, 0.74, 0.3).ink(mineralColor(ctx, col, pal.base, p, v, 8, 0.2), 0.6 + 0.38 * band)
            .glow(gc2, storm * 0.68 * lit)
        })
        const ringPlanes = doubleRing ? [pF, frame(pos, norm(add(mul(pF.x, 0.88), mul(pF.y, 0.46))))] : [pF]
        for (let pi = 0; pi < ringPlanes.length; pi++) {
          const rf = ringPlanes[pi]
          const rings = pi === 0
            ? [[pR * 1.38, pR * 1.92], [pR * 2.08, pR * 2.86], [pR * 3.04, pR * 3.42]]
            : [[pR * 1.75, pR * 2.45]]
          const rOutMax = rings[rings.length - 1][1]
          for (let i = 0; i < 4; i++) {
            const a = a0 + (i / 4) * TAU + pi * 0.7
            const pIn = add(pos, add(mul(rf.x, Math.cos(a) * pR * 0.8), mul(rf.z, Math.sin(a) * pR * 0.8)))
            const pOut = add(pos, add(mul(rf.x, Math.cos(a) * rOutMax * 0.98), mul(rf.z, Math.sin(a) * rOutMax * 0.98)))
            const tri0 = m.solid.length
            tube(m, [pIn, lerp(pIn, pOut, 0.5), pOut], { keepRoot: true, sides: 5, cap: 'round', radius: t => Math.max(H * 0.003, pR * mix(0.1, 0.05, t)), paint: (t, ang, p) => { lockP(p); m.skin(0.24, 0.76, 0.25).ink(darkCol, 0.68).glow() } })
            seal(m, tri0)
            const moonP = lerp(pIn, pOut, 0.62)
            drawEllipsoid(m, frame(moonP, UP), pR * 0.13, pR * 0.13, pR * 0.13, 8, 6, (u, v, p) => { lockP(p); m.skin(0.55, 0.92, 0.45).ink(pal.tip, 0.92).glow(gc2, 0.75 * lit) })
          }
          for (let ri = 0; ri < rings.length; ri++) {
            const [rIn, rOut] = rings[ri]
            surface(m, ctx.k(30, 16), 3, (u, v) => {
              const a = u * TAU, rad = mix(rIn, rOut, v)
              return add(pos, add(mul(rf.x, Math.cos(a) * rad), mul(rf.z, Math.sin(a) * rad)))
            }, {
              loop: true, thin: true,
              paint: (u, v, p) => {
                lockP(p)
                const ringlets = 0.5 + 0.5 * Math.sin(v * Math.PI * 5 + ri * 1.4)
                const col = mixc(mixc(darkCol, pal.disc, 0.55), pal.rim, ringlets * 0.65)
                m.skin(0.7, 0.86, 0.5).ink(col, 0.62 + 0.35 * ringlets).glow(ri === 1 ? gc2 : gc1, (0.14 + 0.36 * ringlets) * lit)
              },
            })
          }
        }
      }

      if (plan === 'b') {
        // Branching Planetary Orrery Tree: central ringed gas giant + 2 satellite ringed moons on curved orbital arms!
        const trunkPts = curve([[0, -H * 0.005, 0], [0, coreY * 0.5, 0], [0, coreY * 1.04, 0]], 10)
        cosmicStalk(ctx, m, trunkPts, r0 * 1.25, r0 * 0.52, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.6 })
        drawPlanetHead([0, coreY * 1.04, 0], tiltedAxis(a0, 0.34), coreR * 0.92, stemFlex, false)
        for (let k = 0; k < 2; k++) {
          const a = a0 + k * Math.PI + 0.5, tA = k === 0 ? 0.56 : 0.72
          const baseP = [0, coreY * tA, 0]
          const satP = [Math.cos(a) * H * 0.27, coreY * (tA + 0.16), Math.sin(a) * H * 0.27]
          cosmicStalk(ctx, m, curve([baseP, lerp(baseP, satP, 0.5), satP], 8), r0 * 0.45, r0 * 0.24, { f0: tA * stemFlex, f1: stemFlex * 0.92, ribs: 4, flare: 0.1 })
          drawPlanetHead(satP, tiltedAxis(a + 0.8, 0.52), coreR * (k === 0 ? 0.5 : 0.42), stemFlex * 0.92, false)
        }
        m.at()
        return
      }

      const swayDir = [Math.cos(a0 + 1.1), 0, Math.sin(a0 + 1.1)]
      cosmicStalk(ctx, m, curve([[0, -H * 0.005, 0], [swayDir[0] * H * 0.06, coreY * 0.36, swayDir[2] * H * 0.06], C], 12), r0 * 1.2, r0 * 0.52, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.62 })
      const pAxis = plan === 'c' ? tiltedAxis(a0, 1.25) : discAxis
      drawPlanetHead(C, pAxis, coreR, stemFlex, plan === 'd')
      m.at()
      return
    }

    // ----- 1D. COMET: 4 plans (a: swept, b: meteor bouquet, c: parabolic arc, d: forked binary comet) -----
    if (kind === 'comet') {
      cosmicBase(ctx, m, r0 * 1.2, H, 'crystals', { glowCol: gc1 })

      const drawCometHead = (pos, sweepDir, cR, tailLen, bFlex, ph = 0) => {
        const tailF = frame(pos, sweepDir)
        drawEllipsoid(m, tailF, cR, cR, cR, 14, 9, (u, v, p) => {
          const crack = Math.pow(Math.abs(Math.sin(u * TAU * 4 + v * 5)), 10)
          m.root(pos, UP, false).bind(bFlex, ph).flex(0).skin(0.45, 0.88, 0.4)
            .ink(mixc(darkCol, pal.rim, 0.28 + crack * 0.65), 0.68).glow(gc2, (0.24 + 0.68 * crack) * lit)
        })
        for (let strand = 0; strand < 3; strand++) {
          const sAng = (strand / 3) * TAU, wMax = cR * (strand === 0 ? 1.12 : 0.72), lenK = strand === 0 ? 1.0 : 0.85
          surface(m, ctx.k(6, 4), ctx.k(15, 9), (u, v) => {
            const s = (u - 0.5) * 2
            const w = mix(cR * 0.42, wMax, Math.pow(v, 0.72)) * (1 - v * 0.25)
            const curveX = Math.sin(v * Math.PI * 0.75) * tailLen * (strand === 0 ? 0.08 : 0.22) * (strand === 2 ? -1 : 1)
            const curveZ = Math.cos(sAng) * s * w + Math.sin(v * Math.PI * 2 + strand) * cR * 0.16 * v
            return add(pos, add(add(mul(tailF.y, v * tailLen * lenK), mul(tailF.x, curveX + Math.sin(sAng) * s * w)), mul(tailF.z, curveZ)))
          }, {
            thin: true,
            paint: (u, v) => {
              const coreBeam = 1 - smooth(0, 0.65, Math.abs(u - 0.5) * 2)
              m.root(pos, sweepDir, false).bind(bFlex, ph).flex(H * 0.016, v, 0)
                .skin(0.8, 0.88, 0.48).ink(mixc(pal.tip, pal.disc, v), 0.82)
                .glow(strand === 0 ? gc2 : gc1, clamp((1 - v * 0.65) * (0.28 + 0.58 * coreBeam)) * lit)
            },
          })
        }
        drawEllipsoid(m, tailF, cR * 1.44, cR * 1.6, cR * 1.44, 14, 8, (u, v, p) => {
          m.root(pos, UP, false).bind(bFlex, ph).flex(0).skin(0.84, 0.94, 0.54).ink(pal.rim, 0.72).glow(gc1, (0.14 + 0.28 * (1 - v)) * lit)
        }, { glass: true })
      }

      if (plan === 'b') {
        // Meteor-shower bouquet of 3 parallel streaking comets at staggered heights!
        const dir = norm([Math.cos(a0) * 0.62, 0.78, Math.sin(a0) * 0.62])
        for (let i = 0; i < 3; i++) {
          const ang = a0 + (i / 3) * TAU, rOff = i === 0 ? 0 : H * 0.13
          const yI = coreY * mix(0.75, 1.12, i === 0 ? 1 : (3 - i) / 3)
          const pI = [Math.cos(ang) * rOff, yI, Math.sin(ang) * rOff]
          cosmicStalk(ctx, m, curve([[0, -H * 0.005, 0], lerp([0, 0, 0], pI, 0.5), pI], 9), r0 * (i === 0 ? 1.0 : 0.72), r0 * 0.38, { f0: 0, f1: stemFlex, ph: 0, ribs: 5, flare: 0.4 })
          drawCometHead(pI, dir, coreR * (i === 0 ? 0.95 : 0.68), H * (i === 0 ? 0.46 : 0.34) * headScale, stemFlex, 0)
        }
        m.at()
        return
      }
      if (plan === 'd') {
        // Forked binary twin-comet whose paired tails sweep outward in V-formation
        const forkP = [0, coreY * 0.55, 0]
        cosmicStalk(ctx, m, [[0, -H * 0.005, 0], [0, coreY * 0.28, 0], forkP], r0 * 1.2, r0 * 0.72, { f0: 0, f1: stemFlex * 0.5, ribs: 6, flare: 0.55 })
        for (const s of [-1, 1]) {
          const dx = Math.cos(a0) * s, dz = Math.sin(a0) * s
          const pE = [dx * H * 0.15, coreY * (s > 0 ? 1.05 : 0.86), dz * H * 0.15]
          cosmicStalk(ctx, m, curve([forkP, lerp(forkP, pE, 0.5), pE], 8), r0 * 0.68, r0 * 0.36, { f0: stemFlex * 0.5, f1: stemFlex, ribs: 5, flare: 0.1 })
          drawCometHead(pE, norm([dx * 0.58, 0.82, dz * 0.58]), coreR * (s > 0 ? 0.88 : 0.72), H * 0.42 * headScale, stemFlex, 0)
        }
        m.at()
        return
      }
      const dx = Math.cos(a0), dz = Math.sin(a0)
      const cPos = plan === 'c' ? [dx * H * 0.14, coreY * 0.92, dz * H * 0.14] : C
      cosmicStalk(ctx, m, curve([[0, -H * 0.005, 0], [-dx * H * 0.05, coreY * 0.36, -dz * H * 0.05], cPos], 12), r0 * 1.18, r0 * 0.5, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.6 })
      drawCometHead(cPos, norm([dx * (plan === 'c' ? 0.9 : 0.74), plan === 'c' ? 0.44 : 0.68, dz * (plan === 'c' ? 0.9 : 0.74)]), coreR, H * 0.52 * headScale, stemFlex, 0)
      m.at()
      return
    }

    // ----- 1E. NEBULA & SUPERNOVA: 4 distinct plans each! -----
    cosmicBase(ctx, m, r0 * 1.2, H, spec.baseStyle ?? 'roots', { glowCol: gc1 })

    if (kind === 'nebula' && plan === 'd') {
      // Asymmetric cluster of 3 staggered "Pillars of Creation" dust spires each crowned by a miniature glowing protostar cocoon!
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k / 3) * TAU, rSp = k === 0 ? 0.02 : H * 0.16
        const topY = coreY * (k === 0 ? 1.18 : mix(0.74, 0.96, k / 2))
        const pTop = [Math.cos(a) * rSp, topY, Math.sin(a) * rSp]
        cosmicStalk(ctx, m, curve([[Math.cos(a) * rSp * 0.4, -H * 0.005, Math.sin(a) * rSp * 0.4], [Math.cos(a) * rSp * 0.9, topY * 0.5, Math.sin(a) * rSp * 0.9], pTop], 12), r0 * (k === 0 ? 1.2 : 0.85), r0 * 0.44, { f0: 0, f1: stemFlex, ph: k * 0.2, ribs: 7, ribAmp: 0.18, flare: 0.65 })
        const sR = H * (k === 0 ? 0.16 : 0.115) * headScale
        drawEllipsoid(m, frame(pTop, UP), sR * 0.48, sR * 0.48, sR * 0.48, 12, 7, (u, v, p) => { m.root(pTop, UP, false).bind(stemFlex, k * 0.2).flex(0).skin(0.65, 0.95, 0.45).ink(pal.tip).glow(gc2, 0.85 * lit) })
        drawEllipsoid(m, frame(pTop, UP), sR, sR * 1.22, sR, 16, 10, (u, v, p) => {
          const ridge = Math.pow(Math.abs(Math.sin(u * TAU * 5 + v * 4)), 6)
          m.root(pTop, UP, false).bind(stemFlex, k * 0.2).flex(0).skin(0.84, 0.92, 0.5).ink(mixc(pal.disc, pal.rim, ridge * 0.6), 0.76).glow(gc1, (0.18 + ridge * 0.36) * lit)
        }, { glass: true })
      }
      m.at()
      return
    }

    // Trunk topology for nebula & supernova plans a/b/c
    if (kind === 'nebula' && plan === 'a') {
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k / 3) * TAU, spreadR = k === 0 ? 0 : H * 0.095
        const topP = add(C, [Math.cos(a) * coreR * 0.55, -coreR * 0.5, Math.sin(a) * coreR * 0.55])
        cosmicStalk(ctx, m, curve([[Math.cos(a) * spreadR, -H * 0.005, Math.sin(a) * spreadR], [Math.cos(a) * spreadR * 1.15, coreY * 0.45, Math.sin(a) * spreadR * 1.15], topP, C], 12), r0 * (k === 0 ? 1.25 : 0.82), r0 * 0.48, { f0: 0, f1: stemFlex, ribs: 7, ribAmp: 0.16, flare: 0.7 })
      }
    } else {
      const swayDir = [Math.cos(a0 + 1.1), 0, Math.sin(a0 + 1.1)]
      cosmicStalk(ctx, m, curve([[0, -H * 0.005, 0], [swayDir[0] * H * 0.06, coreY * 0.35, swayDir[2] * H * 0.06], C], 12), r0 * 1.22, r0 * 0.5, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.65 })
    }

    // Core star
    drawEllipsoid(m, dF, coreR * 0.9, coreR * 0.9, coreR * 0.9, 14, 8, (u, v, p) => {
      lockCrown(p); m.skin(0.68, 0.92, 0.45).ink(mixc(pal.throat, pal.tip, Math.sin(v * Math.PI)), 0.88).glow(gc2, (0.55 + 0.4 * Math.sin(v * Math.PI)) * lit)
    })

    const shellR = H * (kind === 'supernova' ? 0.27 : 0.25) * headScale
    const pinch = plan === 'b' ? 0.68 : kind === 'nebula' ? 0.38 : 0.12
    const yStretch = plan === 'b' ? 1.48 : plan === 'c' ? 0.68 : (kind === 'nebula' ? 1.22 : 0.96)
    for (let sh = 0; sh < 2; sh++) {
      const sR = shellR * (sh === 0 ? 0.72 : 1.0)
      surface(m, ctx.k(22, 13), ctx.k(14, 9), (u, v) => {
        const th = u * TAU, ph = (v - 0.5) * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph)
        const ruffle = 1 + 0.16 * Math.sin(th * (plan === 'c' ? 7 : 5) + sh * 2.1) * cp + 0.1 * Math.cos(ph * 4)
        const waist = 1 - pinch * Math.exp(-(((v - 0.5) * 4.2) ** 2))
        const rr = sR * ruffle * waist
        return add(C, add(add(mul(dF.x, Math.cos(th) * cp * rr), mul(dF.z, Math.sin(th) * cp * rr)), mul(dF.y, sp * sR * yStretch * ruffle)))
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => {
          lockCrown(p)
          const ridge = Math.pow(Math.abs(Math.sin(u * TAU * 5 + v * 4)), 7)
          m.skin(0.84, 0.92, 0.52).ink(mixc(pal.disc, pal.rim, sh * 0.35 + ridge * 0.55), 0.76)
            .glow(sh === 0 ? gc2 : gc1, clamp(0.16 + ridge * 0.48) * lit)
        },
      })
    }

    const nRays = ctx.k(10, 6)
    for (let i = 0; i < nRays; i++) {
      const a = a0 + (i / nRays) * TAU, elev = ((i % 3) - 1) * (plan === 'b' ? 0.62 : 0.42)
      const rayDir = norm(add(add(mul(dF.x, Math.cos(a) * Math.cos(elev)), mul(dF.z, Math.sin(a) * Math.cos(elev))), mul(dF.y, Math.sin(elev))))
      const rLen = shellR * (kind === 'supernova' ? rng.range(1.06, 1.34) : rng.range(0.75, 1.02))
      const tri0 = m.solid.length
      tube(m, [C, mad(C, rayDir, rLen * 0.5), mad(C, rayDir, rLen)], {
        keepRoot: true, sides: 5, cap: 'point', radius: t => Math.max(H * 0.003, r0 * mix(0.34, 0.07, t)),
        paint: (t, ang, p) => { lockCrown(p); m.skin(0.34, 0.82, 0.35).ink(mixc(darkCol, pal.tip, t * 0.7), 0.76).glow(gc2, smooth(0.45, 1, t) * 0.68 * lit) },
      })
      seal(m, tri0)
      drawEllipsoid(m, frame(mad(C, rayDir, rLen * 0.72), rayDir), coreR * 0.2, coreR * 0.2, coreR * 0.2, 8, 6, (u, v, p) => {
        lockCrown(p); m.skin(0.6, 0.95, 0.45).ink(pal.tip, 0.95).glow(gc2, 0.88 * lit)
      })
    }
    if (spec.polarJets) {
      drawAccretionHead(C, dF, coreR * 0.62, stemFlex, { discOut: shellR * 0.5, arms: 0, jets: true, jetLen: spec.jetLen ?? 0.32, halos: 1, lens: false })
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
    const plan = pickPlan4(ctx, kind)

    // Deep dark matte volcanic basalt vs. frosty glacier rock (ZERO neon washout on outer stone faces!)
    const rockDark = isCryo
      ? mixc(pal.base, [0.04, 0.13, 0.24], 0.62)
      : mixc(pal.base, [0.028, 0.026, 0.032], 0.88)
    const rockMid = isCryo
      ? mixc(pal.stem, [0.36, 0.68, 0.88], 0.48)
      : mixc(pal.stem, [0.095, 0.088, 0.102], 0.84)
    const ashDark = [0.055, 0.05, 0.058]
    const lavaCol = [1.0, 0.38, 0.06]
    const gc1 = isCryo ? pal.glow : mixc(pal.glow, lavaCol, 0.55)
    const gc2 = isCryo ? pal.glow2 : mixc(pal.glow2, [1.0, 0.68, 0.14], 0.5)

    m.at()

    // ----- 2A. CALDERA: 4 plans (a: ringdike, b: two-tiered terraced cascade, c: breached horseshoe crags, d: central lava-dome spire) -----
    if (kind === 'caldera') {
      const calderaR = H * 0.34 * headScale
      const rimH = H * clamp(0.46 * mix(0.82, 1.15, (stemScale - 0.45) / 1.55), 0.32, 0.62)
      const poolY = rimH * 0.74
      const nCols = ctx.k(12, 9)

      for (let i = 0; i < nCols; i++) {
        const u = i / nCols, a = a0 + u * TAU
        // Plan 'c' breaches one side into a dramatic asymmetric horseshoe cliff!
        const horseshoe = plan === 'c' ? mix(0.42, 1.38, 0.5 + 0.5 * Math.cos(u * TAU)) : 1.0
        const hCol = rimH * rng.range(0.76, 1.14) * horseshoe
        const rCol = calderaR * rng.range(0.28, 0.38)
        const distR = calderaR * rng.range(0.76, 0.9)
        const bx = Math.cos(a) * distR, bz = Math.sin(a) * distR
        drawFacetColumn(m, [bx, -H * 0.004, bz], [bx * 0.94, hCol, bz * 0.94], rCol * 1.18, rCol * 0.88, 6, 3, (t, uu, p, n, ck) => {
          const crack = Math.pow(Math.abs(Math.sin(uu * TAU * 3)), 20) * smooth(0.6, 1, t)
          m.root([bx, 0, bz], UP, false).bind(t * stemFlex, 0).flex(0)
            .skin(0.14, 0.38, 0.06)
            .ink(mixc(rockDark, rockMid, 0.25 + 0.5 * t), clamp(ctx.ground(p) * (0.42 + 0.52 * t)))
            .glow(gc1, crack * 0.72 * lit)
        }, { capTop: i % 3 === 0 ? 'spire' : 'flat', spireH: rCol * 0.75 })
      }
      drawFacetColumn(m, [0, -H * 0.004, 0], [0, poolY, 0], calderaR * 0.92, calderaR * 0.86, 12, 2, (t, u, p) => {
        m.root([0, 0, 0], UP, false).bind(t * stemFlex * 0.7, 0).flex(0)
          .skin(0.18, 0.44, 0.08).ink(rockDark, 0.5).glow()
      })
      // Incandescent crusted lava lake surface (dark cooled basalt plates with blazing molten cracks!)
      surface(m, ctx.k(24, 14), ctx.k(10, 6), (u, v) => {
        const a = u * TAU, r = v * calderaR * 0.85
        const ripple = Math.sin(v * Math.PI * 5 + a * 2) * H * 0.014 * (1 - v * 0.5)
        return [Math.cos(a) * r, poolY + H * 0.01 + ripple, Math.sin(a) * r]
      }, {
        loop: true,
        paint: (u, v) => {
          const plate = smooth(0.32, 0.85, Math.abs(Math.sin(v * Math.PI * 4 + Math.cos(u * TAU * 3) * 0.8)))
          const hot = 1 - plate * 0.82
          m.root([0, poolY, 0], UP, false).bind(0.74 * stemFlex, 0).flex(0)
            .skin(0.36, 0.82, 0.16)
            .ink(mixc(rockDark, mixc(pal.disc, pal.tip, hot), hot), 0.78 + 0.2 * hot)
            .glow(hot > 0.62 ? gc2 : gc1, smooth(0.28, 0.95, hot) * 0.94 * lit)
        },
      })

      if (plan === 'b') {
        // Upper nested caldera chalice overflowing lava falls into the main lake!
        const upY = poolY + H * 0.26, upR = calderaR * 0.52
        drawFacetColumn(m, [0, poolY - H * 0.04, 0], [0, upY, 0], upR * 0.85, upR * 1.04, 6, 3, (t, u, p) => {
          m.root([0, p[1], 0], UP, false).bind((p[1] / H) * stemFlex, 0).flex(0)
            .skin(0.16, 0.45, 0.08).ink(mineralColor(ctx, rockDark, rockMid, p, t, 8, 0.3), 0.52 + 0.42 * t).glow()
        })
        drawEllipsoid(m, frame([0, upY, 0], UP), upR * 0.88, H * 0.025, upR * 0.88, 12, 5, (u, v, p) => {
          m.root([0, upY, 0], UP, false).bind((upY / H) * stemFlex, 0).flex(0).skin(0.6, 0.92, 0.2).ink(pal.tip).glow(gc2, 0.92 * lit)
        })
        for (let i = 0; i < 3; i++) {
          const a = a0 + (i / 3) * TAU
          const pPts = curve([[Math.cos(a) * upR * 0.8, upY, Math.sin(a) * upR * 0.8], [Math.cos(a) * upR * 1.15, (upY + poolY) * 0.55, Math.sin(a) * upR * 1.15], [Math.cos(a) * upR * 1.2, poolY - H * 0.01, Math.sin(a) * upR * 1.2]], 9)
          const tri0 = m.solid.length
          tube(m, pPts, { keepRoot: true, sides: 5, cap: 'round', radius: () => H * 0.018, paint: (t, ang, p) => m.root(p, UP, false).bind((p[1] / H) * stemFlex, 0).flex(0).skin(0.65, 0.92, 0.2).ink(pal.tip).glow(gc2, (0.9 - t * 0.15) * lit) })
          seal(m, tri0)
        }
      } else if (plan === 'd') {
        // Resurgent central jagged hexagonal basalt lava-dome spire rising out of the blazing pool!
        const spireH = H * 0.88
        drawFacetColumn(m, [0, poolY - H * 0.04, 0], [0, spireH, 0], calderaR * 0.36, calderaR * 0.14, 6, 5, (t, u, p, n, ck) => {
          const seam = Math.pow(Math.abs(Math.cos(u * TAU * 3)), 18)
          m.root([0, p[1], 0], UP, false).bind((p[1] / spireH) * stemFlex, 0).flex(0)
            .skin(0.18, 0.48, 0.1).ink(mineralColor(ctx, rockDark, rockMid, p, t, 8, 0.3), 0.5 + 0.45 * t)
            .glow(gc2, (seam * 0.72 + (ck === 'spire' ? 0.5 : 0)) * lit)
        }, { capTop: 'spire', spireH: H * 0.1 })
      } else {
        // Blazing parabolic molten lava-fountain arcs leaping from the pool!
        const nArcs = ctx.k(4, 3)
        for (let i = 0; i < nArcs; i++) {
          const a = a0 + (i / nArcs) * TAU + rng.range(-0.22, 0.22)
          const peakH = poolY + H * rng.range(0.32, 0.5), endR = calderaR * 0.8
          const pts = curve([
            [Math.cos(a) * calderaR * 0.08, poolY - H * 0.02, Math.sin(a) * calderaR * 0.08],
            [Math.cos(a) * endR * 0.34, peakH, Math.sin(a) * endR * 0.34],
            [Math.cos(a) * endR * 0.78, peakH * 0.84, Math.sin(a) * endR * 0.78],
            [Math.cos(a) * endR, poolY - H * 0.01, Math.sin(a) * endR],
          ], ctx.k(15, 9))
          const tri0 = m.solid.length
          tube(m, pts, {
            keepRoot: true, sides: 6, cap: 'round', radius: t => H * 0.02 * (0.55 + 0.6 * Math.sin(t * Math.PI)),
            paint: t => {
              const arcF = Math.sin(t * Math.PI)
              m.root([0, poolY, 0], UP, false).bind(0.74 * stemFlex, 0).flex(H * 0.02, arcF, i / nArcs)
                .skin(0.65, 0.92, 0.25).ink(mixc(pal.tip, pal.disc, Math.abs(t - 0.5) * 1.4), 0.95).glow(gc2, (0.78 + 0.2 * arcF) * lit)
            },
          })
          seal(m, tri0)
        }
      }
      m.at()
      return
    }

    // ----- 2B. FROSTPLUME: 4 plans (a: tiered spire, b: forked antler fans, c: weeping icicle boughs, d: crystal spire grove) -----
    if (kind === 'frostplume') {
      const r0 = H * 0.055 * headScale
      const topY = H * clamp(0.84 * mix(0.82, 1.12, (stemScale - 0.45) / 1.55), 0.62, 0.95)
      cosmicBase(ctx, m, r0 * 1.25, H, 'crystals', { glowCol: gc1 })

      if (plan === 'd') {
        // Multi-stemmed grove of 4 leaning glacial crystal spires with glittering frost collars!
        for (let i = 0; i < 4; i++) {
          const a = a0 + (i / 4) * TAU + rng.range(-0.2, 0.2)
          const hI = topY * (i === 0 ? 1.02 : rng.range(0.55, 0.86))
          const tilt = i === 0 ? 0.08 : rng.range(0.18, 0.36)
          const topP = [Math.cos(a) * Math.sin(tilt) * hI, Math.cos(tilt) * hI, Math.sin(a) * Math.sin(tilt) * hI]
          drawFacetColumn(m, [0, -H * 0.004, 0], topP, r0 * (i === 0 ? 1.1 : 0.72), r0 * 0.26, 6, 6, (t, u, p, n, ck) => {
            const vein = Math.pow(Math.abs(Math.sin(u * TAU * 3 + t * 3)), 12)
            m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
              .skin(0.65, 0.95, 0.54).ink(mineralColor(ctx, rockDark, pal.rim, p, t, 7, 0.5), 0.55 + 0.42 * t)
              .glow(ck === 'spire' ? gc2 : gc1, (vein * 0.45 + (ck === 'spire' ? 0.58 : 0)) * lit)
          }, { twist: 0.4, capTop: 'spire', spireH: H * 0.12 })
        }
        m.at()
        return
      }

      if (plan === 'b') {
        // Forked asymmetric crystalline staghorn frost-tree sweeping outward into hoarfrost fans!
        const forkY = topY * 0.44
        drawFacetColumn(m, [0, -H * 0.004, 0], [0, forkY, 0], r0 * 1.2, r0 * 0.72, 6, 4, (t, u, p) => {
          m.root([0, p[1], 0], UP, false).bind(t * stemFlex * 0.45, 0).flex(0)
            .skin(0.62, 0.94, 0.52).ink(mineralColor(ctx, rockDark, rockMid, p, t, 7, 0.42), 0.55 + 0.4 * t).glow()
        })
        for (let k = 0; k < 3; k++) {
          const a = a0 + (k / 3) * TAU, armL = H * mix(0.46, 0.36, k / 2) * headScale
          const dir = norm([Math.cos(a) * 0.58, 0.82, Math.sin(a) * 0.58])
          const p0 = [0, forkY, 0], p1 = mad(p0, dir, armL)
          drawFacetColumn(m, p0, p1, r0 * 0.64, r0 * 0.22, 6, 4, (t, u, p, n, ck) => {
            m.root(p0, dir, false).bind(0.45 * stemFlex, 0).flex(H * 0.012, t, k * 0.28)
              .skin(0.7, 0.96, 0.58).ink(mixc(rockMid, pal.tip, 0.25 + t * 0.55), 0.65 + 0.32 * t)
              .glow(ck === 'spire' ? gc2 : gc1, (smooth(0.65, 1, t) * 0.48 + (ck === 'spire' ? 0.35 : 0)) * lit)
          }, { capTop: 'spire', spireH: r0 * 1.4 })
          for (let fIdx = 0; fIdx < 4; fIdx++) {
            const ft = mix(0.32, 0.85, fIdx / 3), fp = lerp(p0, p1, ft)
            for (const s of [-1, 1]) {
              const sDir = norm(add(mul(dir, 0.5), mul([-Math.sin(a) * s, 0.45, Math.cos(a) * s], 0.85)))
              drawFacetColumn(m, fp, mad(fp, sDir, armL * mix(0.44, 0.2, ft)), r0 * 0.24, r0 * 0.07, 4, 1, (t, u, p) => {
                m.root(p0, dir, false).bind(0.45 * stemFlex, 0).flex(H * 0.012, ft, k * 0.28)
                  .skin(0.8, 0.96, 0.62).ink(pal.rim, 0.82).glow(gc2, t * 0.55 * lit)
              }, { capTop: 'spire', spireH: r0 * 0.5, glass: fIdx % 2 === 1 })
            }
          }
        }
        m.at()
        return
      }

      // Plans 'a' (tiered crystal whorls) & 'c' (weeping arched frost boughs with hanging icicles!)
      drawFacetColumn(m, [0, -H * 0.004, 0], [0, topY, 0], r0 * 1.18, r0 * 0.34, 6, 8, (t, u, p, n, ck) => {
        const vein = Math.pow(Math.abs(Math.sin(u * TAU * 3 + t * 4)), 12)
        m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
          .skin(0.65, 0.95, 0.54).ink(mineralColor(ctx, rockDark, pal.rim, p, t, 7, 0.45), 0.56 + 0.42 * t)
          .glow(ck === 'spire' ? gc2 : gc1, (vein * 0.42 + (ck === 'spire' ? 0.52 : 0)) * lit)
      }, { twist: 0.45, capTop: 'spire', spireH: H * 0.14 })

      const tiers = ctx.k(4, 3)
      for (let ti = 0; ti < tiers; ti++) {
        const ty = mix(0.32, 0.84, ti / Math.max(1, tiers - 1)), y0 = topY * ty
        const nArms = ti === tiers - 1 ? 5 : 4, armLen = H * mix(0.32, 0.17, ti / tiers) * headScale, bFlex = ty * stemFlex
        for (let k = 0; k < nArms; k++) {
          const a = a0 + ti * 0.85 + (k / nArms) * TAU + rng.range(-0.14, 0.14)
          const pitch = plan === 'c' ? mix(1.38, 0.95, ti / tiers) : mix(0.72, 0.42, ti / tiers)
          const dir = norm([Math.cos(a) * Math.sin(pitch), Math.cos(pitch), Math.sin(a) * Math.sin(pitch)])
          const p0 = [0, y0, 0], p1 = mad(p0, dir, armLen), rArm = Math.max(H * 0.008, r0 * mix(0.45, 0.22, ti / tiers))
          drawFacetColumn(m, p0, p1, rArm, rArm * 0.36, 6, 3, (t, u, p, n, ck) => {
            m.root(p0, dir, false).bind(bFlex, 0).flex(H * 0.014, t, (ti * 0.27 + k * 0.19) % 1)
              .skin(0.74, 0.96, 0.6).ink(mixc(rockMid, pal.tip, 0.28 + t * 0.55), 0.72)
              .glow(ck === 'spire' ? gc2 : gc1, (smooth(0.55, 1, t) * 0.42 + (ck === 'spire' ? 0.35 : 0)) * lit)
          }, { capTop: 'spire', spireH: rArm * 1.4, glass: ti % 2 === 1 })
          const nFronds = ctx.k(4, 2)
          for (let fIdx = 0; fIdx < nFronds; fIdx++) {
            const ft = mix(0.32, 0.84, fIdx / Math.max(1, nFronds - 1)), fp = lerp(p0, p1, ft)
            if (plan === 'c') {
              // Hanging crystal icicle stalactite beneath weeping frost branch!
              const icL = armLen * mix(0.45, 0.22, ft)
              drawFacetColumn(m, fp, [fp[0], fp[1] - icL, fp[2]], rArm * 0.32, rArm * 0.06, 4, 1, (t, u, p) => {
                m.root(p0, dir, false).bind(bFlex, 0).flex(H * 0.014, ft, (ti * 0.27 + k * 0.19) % 1)
                  .skin(0.84, 0.98, 0.65).ink(pal.tip, 0.86).glow(gc2, t * 0.62 * lit)
              }, { capTop: 'spire', spireH: rArm * 0.5, glass: true })
            } else {
              for (const sideS of [-1, 1]) {
                const sideDir = norm(add(mul(dir, 0.55), mul([-Math.sin(a) * sideS, 0.35, Math.cos(a) * sideS], 0.82)))
                drawFacetColumn(m, fp, mad(fp, sideDir, armLen * mix(0.44, 0.2, ft)), rArm * 0.36, rArm * 0.1, 4, 1, (t, u, p) => {
                  m.root(p0, dir, false).bind(bFlex, 0).flex(H * 0.014, ft, (ti * 0.27 + k * 0.19) % 1)
                    .skin(0.82, 0.96, 0.62).ink(pal.rim, 0.84).glow(gc2, t * 0.55 * lit)
                }, { capTop: 'spire', spireH: rArm * 0.6 })
              }
            }
          }
        }
      }
      m.at()
      return
    }

    // ----- 2C. MAGMA VENT, BASALT CHIMNEY & CRYO-GEYSER SPIRE: 4 distinct plans each! -----
    const coreH = H * clamp((spec.chimneyH ?? 0.62) * mix(0.84, 1.14, (stemScale - 0.45) / 1.55), 0.42, 0.78)
    const coreR = H * (spec.chimneyR ?? 0.12) * headScale
    const nOuter = spec.columns ?? 7

    // Helper: draw one complete basalt/cryo vent stack at offset (ox, oz) with height hC & radius rC
    const drawVentStack = (ox, oz, hC, rC, cols, opts = {}) => {
      const leanX = opts.leanX ?? 0, leanZ = opts.leanZ ?? 0
      const topC = [ox + leanX, hC, oz + leanZ]
      drawFacetColumn(m, [ox, -H * 0.004, oz], topC, rC * 1.18, rC * (isCryo ? 0.56 : 0.76), 6, 6, (t, u, p, n, ck) => {
        const throat = ck === 'top' ? 0.92 : smooth(0.9, 1, t) * 0.42
        const basaltC = isCryo
          ? mineralColor(ctx, rockDark, pal.rim, p, t, 8, 0.38)
          : mixc(rockDark, rockMid, 0.2 + 0.55 * smooth(-0.2, 0.5, fbm(p[0] * 7 / H, p[1] * 7 / H, p[2] * 7 / H, 3)))
        m.root(p, UP, false).bind(clamp(p[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(0)
          .skin(isCryo ? 0.62 : 0.14, isCryo ? 0.94 : 0.38, isCryo ? 0.5 : 0.06)
          .ink(basaltC, clamp(ctx.ground(p) * (0.44 + 0.5 * t)))
          .glow(throat > 0.5 ? gc2 : gc1, throat * 0.92 * lit)
      }, { twist: isCryo ? 0.35 : 0.08, bulge: kind === 'basaltchimney' ? 0.08 : -0.05 })

      for (let i = 0; i < cols; i++) {
        const a = a0 + (i / cols) * TAU + rng.range(-0.12, 0.12)
        const colH = hC * rng.range(0.32, 0.86)
        const colR = rC * rng.range(0.46, 0.72)
        const distR = rC * rng.range(0.68, 0.94)
        const cx = ox + Math.cos(a) * distR, cz = oz + Math.sin(a) * distR
        drawFacetColumn(m, [cx, -H * 0.004, cz], [cx + leanX * (colH / hC) * 0.85, colH, cz + leanZ * (colH / hC) * 0.85], colR * 1.12, colR * (isCryo ? 0.68 : 0.92), 6, 4, (t, u, p, n, ck) => {
          const topHot = ck === 'spire' ? 0.65 : 0
          const basaltC = isCryo
            ? mineralColor(ctx, rockDark, pal.rim, p, t, 8, 0.35)
            : mixc(rockDark, rockMid, 0.18 + 0.5 * smooth(-0.2, 0.5, fbm(p[0] * 7 / H + i, p[1] * 7 / H, p[2] * 7 / H, 3)))
          m.root(p, UP, false).bind(clamp(p[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(0)
            .skin(isCryo ? 0.64 : 0.14, isCryo ? 0.94 : 0.38, isCryo ? 0.5 : 0.06)
            .ink(basaltC, clamp(ctx.ground(p) * (0.42 + 0.52 * t)))
            .glow(gc2, topHot * 0.82 * lit)
        }, { capTop: isCryo ? 'spire' : 'flat', spireH: colR * 1.25 })

        // Razor-thin blazing molten magma / frost fissure vein nestled strictly inside the deep vertical seam!
        const seamP0 = [ox + Math.cos(a) * distR * 0.58, H * 0.02, oz + Math.sin(a) * distR * 0.58]
        const seamP1 = [ox + Math.cos(a) * distR * 0.56 + leanX * (colH / hC) * 0.85, colH * 0.96, oz + Math.sin(a) * distR * 0.56 + leanZ * (colH / hC) * 0.85]
        const tri0 = m.solid.length
        tube(m, curve([seamP0, lerp(seamP0, seamP1, 0.5), seamP1], 6), {
          keepRoot: true, sides: 5, cap: 'round', radius: t => Math.max(H * 0.0035, rC * mix(0.085, 0.045, t)),
          paint: (t, ang, p) => m.root(p, UP, false).bind(clamp(p[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(0).skin(0.65, 0.92, 0.25).ink(gc2, 0.96).glow(gc2, (0.78 + 0.2 * t) * lit),
        })
        seal(m, tri0)
      }

      if (opts.flanges) {
        const nF = opts.flanges
        for (let fi = 0; fi < nF; fi++) {
          const frac = mix(0.36, 0.88, fi / Math.max(1, nF - 1)), fy = hC * frac
          const fR = rC * mix(1.75, 1.28, fi / Math.max(1, nF - 1))
          const fx = ox + leanX * frac, fz = oz + leanZ * frac
          drawFacetColumn(m, [fx, fy - H * 0.018, fz], [fx, fy + H * 0.015, fz], fR * 0.82, fR, 8, 1, (t, u, p, n, ck) => {
            m.root([ox, fy, oz], UP, false).bind(frac * stemFlex, 0).flex(0)
              .skin(0.24, 0.58, 0.14).ink(mineralColor(ctx, rockDark, rockMid, p, t, 8, 0.35), 0.56 + 0.35 * t)
              .glow(gc1, (ck === 'bot' ? 0.55 : 0) * lit)
          })
        }
      }

      // Erupting plumes at topC
      const throatP = [topC[0], topC[1] - H * 0.02, topC[2]]
      const plumeH = H * clamp(opts.plumeScale ?? (1 - hC / H + 0.06), 0.22, 0.42)
      if (isCryo) {
        const jetDir = opts.jetDir ?? UP
        const jetEnd = mad(throatP, jetDir, plumeH)
        const tri0 = m.solid.length
        tube(m, curve([throatP, lerp(throatP, jetEnd, 0.5), jetEnd], ctx.k(10, 6)), {
          keepRoot: true, sides: ctx.sides(7), cap: 'point',
          radius: t => Math.max(H * 0.005, rC * mix(0.4, 0.12, t) * (1 + 0.22 * Math.sin(t * Math.PI * 3))),
          paint: t => m.root(throatP, jetDir, true).bind(stemFlex, 0).flex(H * 0.022, t, 0.15).skin(0.84, 0.98, 0.62).ink(pal.tip, 0.94).glow(gc2, (0.85 - t * 0.25) * lit),
        })
        seal(m, tri0)
        const jF = frame(throatP, jetDir)
        surface(m, ctx.k(14, 9), ctx.k(9, 6), (u, v) => {
          const a = u * TAU + v * 1.1, rad = mix(rC * 0.42, rC * 2.0, Math.pow(v, 0.78)) * (1 + 0.12 * Math.sin(a * 6))
          return add(jF.o, add(add(mul(jF.x, Math.cos(a) * rad), mul(jF.z, Math.sin(a) * rad)), mul(jF.y, v * plumeH * 0.92)))
        }, {
          loop: true, glass: true,
          paint: (u, v) => m.root(throatP, jetDir, true).bind(stemFlex, 0).flex(H * 0.022, v, 0.15).skin(0.86, 0.95, 0.58).ink(pal.rim, 0.76).glow(gc1, (0.45 - v * 0.25) * lit),
        })
        const nSprays = ctx.k(8, 5)
        for (let i = 0; i < nSprays; i++) {
          const a = a0 + (i / nSprays) * TAU, sFrac = mix(0.32, 0.85, (i % 3) / 2), baseP = mad(throatP, jetDir, plumeH * sFrac)
          const pitch = rng.range(0.48, 0.92), dir = norm(add(mul(jF.y, Math.cos(pitch)), add(mul(jF.x, Math.cos(a) * Math.sin(pitch)), mul(jF.z, Math.sin(a) * Math.sin(pitch)))))
          const sR = Math.max(H * 0.006, rC * 0.15)
          drawFacetColumn(m, baseP, mad(baseP, dir, H * rng.range(0.13, 0.22) * headScale), sR, sR * 0.34, 6, 2, (t, u, p, n, ck) => {
            m.root(throatP, jetDir, true).bind(stemFlex, 0).flex(H * 0.022, clamp(sFrac + t * 0.18), 0.15)
              .skin(0.8, 0.98, 0.64).ink(mixc(pal.rim, pal.tip, t), 0.88).glow(ck === 'spire' ? gc2 : gc1, (0.38 + 0.45 * t) * lit)
          }, { capTop: 'spire', spireH: sR * 1.4, glass: i % 2 === 1 })
        }
      } else {
        // Sculpted graceful arching molten lava-fountain streams + asymmetric lumpy dark-soot pyroclastic eruption crown!
        const nJets = ctx.k(5, 4)
        for (let i = 0; i < nJets; i++) {
          const a = a0 + (i / nJets) * TAU + rng.range(-0.2, 0.2)
          const reach = H * rng.range(0.16, 0.28) * headScale
          const peakY = topC[1] + plumeH * rng.range(0.55, 0.92)
          const dropY = Math.max(H * 0.06, topC[1] - H * rng.range(0.12, 0.24))
          const jPts = curve([
            throatP,
            [throatP[0] + Math.cos(a) * reach * 0.28, topC[1] + (peakY - topC[1]) * 0.85, throatP[2] + Math.sin(a) * reach * 0.28],
            [throatP[0] + Math.cos(a) * reach * 0.68, peakY, throatP[2] + Math.sin(a) * reach * 0.68],
            [throatP[0] + Math.cos(a) * reach * 0.96, mix(peakY, dropY, 0.55), throatP[2] + Math.sin(a) * reach * 0.96],
            [throatP[0] + Math.cos(a) * reach, dropY, throatP[2] + Math.sin(a) * reach],
          ], ctx.k(14, 8))
          const tri0 = m.solid.length
          tube(m, jPts, {
            keepRoot: true, sides: 6, cap: 'point',
            radius: t => Math.max(H * 0.0035, rC * mix(0.16, 0.045, t) * (0.85 + 0.3 * Math.sin(t * Math.PI))),
            paint: (t, ang, p) => {
              const hot = 1 - t * 0.5
              m.root(p, UP, false).bind(clamp(topC[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(H * 0.014, t, 0)
                .skin(0.68, 0.92, 0.22).ink(mixc(gc1, gc2, hot), 0.95)
                .glow(hot > 0.62 ? gc2 : gc1, (0.65 + 0.3 * hot) * lit)
            },
          })
          seal(m, tri0)
        }
        // Asymmetric billowing volcanic charcoal-ash cloud cluster (sculpted lumpy lobes, dark soot top, warm molten underglow!)
        const nLobes = ctx.k(6, 4)
        for (let ci = 0; ci < nLobes; ci++) {
          const frac = ci / Math.max(1, nLobes - 1)
          const ca = a0 + ci * 2.35
          const radOff = ci === 0 ? 0 : rC * mix(0.28, 0.78, frac)
          const cy = topC[1] + plumeH * mix(0.14, 0.72, Math.pow(frac, 0.82))
          const cRad = rC * mix(0.62, 1.05, Math.sin(frac * Math.PI * 0.8 + 0.35))
          const lC = [topC[0] + Math.cos(ca) * radOff, cy, topC[2] + Math.sin(ca) * radOff]
          surface(m, ctx.k(12, 8), ctx.k(8, 5), (u, v) => {
            const th = u * TAU, ph = (v - 0.5) * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph)
            const billow = 1 + 0.18 * Math.sin(th * 3 + ci) * cp + 0.14 * Math.cos(th * 5 - ph * 3 + ci * 1.7)
            const rx = cRad * billow, ry = cRad * 0.74 * billow
            return [lC[0] + Math.cos(th) * cp * rx, lC[1] + sp * ry, lC[2] + Math.sin(th) * cp * rx]
          }, {
            loop: true,
            paint: (u, v, p) => {
              const underlit = Math.pow(1 - v, 2.8) * Math.max(0, 1 - frac * 0.78)
              const sootTone = mixc([0.032, 0.03, 0.036], [0.095, 0.088, 0.095], 0.3 + 0.7 * v)
              m.root(p, UP, false).bind(clamp(topC[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(H * 0.012, frac, 0)
                .skin(0.32, 0.18, 0.04)
                .ink(mixc(sootTone, gc1, underlit * 0.6), 0.45 + 0.45 * v)
                .glow(underlit > 0.38 ? gc2 : gc1, underlit * 0.82 * lit)
            },
          })
        }
        drawEllipsoid(m, frame([topC[0], topC[1] - H * 0.01, topC[2]], UP), rC * 0.7, rC * 0.34, rC * 0.7, 10, 5, (u, v, p) => {
          m.root(p, UP, false).bind(clamp(topC[1] / Math.max(0.1, coreH)) * stemFlex, 0).flex(0).skin(0.6, 0.92, 0.2).ink(gc2, 0.96).glow(gc2, 0.95 * lit)
        })
      }
    }

    if (plan === 'b') {
      // Twin unequal basalt/cryo vent towers bridged by a glowing lava-arc or crossed ice jets!
      const dx = Math.cos(a0), dz = Math.sin(a0), sep = coreR * 1.38
      drawVentStack(-dx * sep, -dz * sep, coreH * 1.06, coreR * 0.88, 5, { flanges: kind === 'basaltchimney' ? 3 : 0, jetDir: isCryo ? norm([dx * 0.32, 0.95, dz * 0.32]) : UP })
      drawVentStack(dx * sep, dz * sep, coreH * 0.72, coreR * 0.72, 4, { flanges: kind === 'basaltchimney' ? 2 : 0, jetDir: isCryo ? norm([-dx * 0.35, 0.94, -dz * 0.35]) : UP })
      cosmicBase(ctx, m, coreR * 1.6, H, 'basalt', { glowCol: gc1 })
      m.at()
      return
    }
    if (plan === 'c') {
      // Stepped fissure ridge of 3 linear terraced chimneys rising progressively!
      const dx = Math.cos(a0), dz = Math.sin(a0)
      for (let i = -1; i <= 1; i++) {
        const sc = i === 0 ? 1.02 : i > 0 ? 0.78 : 0.56
        drawVentStack(dx * i * coreR * 1.45, dz * i * coreR * 1.45, coreH * sc, coreR * mix(0.68, 0.86, sc), 4, { flanges: kind === 'basaltchimney' ? (i === 0 ? 4 : 2) : 0 })
      }
      m.at()
      return
    }
    if (plan === 'd') {
      // Broad stepped shield-volcano dome studded with concentric hexagonal basalt tiers & radial molten lava rivers!
      const tiers = 3
      for (let ti = 0; ti < tiers; ti++) {
        const q = ti / (tiers - 1)
        const tR = coreR * mix(2.35, 1.05, q), tH = coreH * mix(0.28, 0.72, q)
        drawFacetColumn(m, [0, -H * 0.004, 0], [0, tH, 0], tR, tR * 0.88, 8, 2, (t, u, p) => {
          m.root([0, p[1], 0], UP, false).bind((p[1] / coreH) * stemFlex, 0).flex(0)
            .skin(isCryo ? 0.6 : 0.14, isCryo ? 0.94 : 0.38, isCryo ? 0.5 : 0.06)
            .ink(isCryo ? mineralColor(ctx, rockDark, pal.rim, p, t, 8, 0.35) : mixc(rockDark, rockMid, 0.2 + 0.45 * q), clamp(ctx.ground(p) * (0.48 + 0.45 * t))).glow()
        })
      }
      // 4 blazing lava / cryo channels spilling down the stepped shield flanks
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k / 4) * TAU, rTop = coreR * 0.82, rBot = coreR * 2.32
        const lPts = curve([
          [Math.cos(a) * rTop, coreH * 0.72, Math.sin(a) * rTop],
          [Math.cos(a) * mix(rTop, rBot, 0.45), coreH * 0.48, Math.sin(a) * mix(rTop, rBot, 0.45)],
          [Math.cos(a) * rBot, H * 0.03, Math.sin(a) * rBot],
        ], 9)
        const tri0 = m.solid.length
        tube(m, lPts, {
          keepRoot: true, sides: 5, cap: 'round', radius: t => Math.max(H * 0.004, coreR * mix(0.11, 0.065, t)),
          paint: (t, ang, p) => m.root([0, p[1], 0], UP, false).bind((p[1] / coreH) * stemFlex, 0).flex(0).skin(0.68, 0.92, 0.25).ink(gc2, 0.95).glow(gc2, (0.9 - t * 0.25) * lit),
        })
        seal(m, tri0)
      }
      drawVentStack(0, 0, coreH * 0.76, coreR * 0.82, 5, { flanges: kind === 'basaltchimney' ? 2 : 0, plumeScale: 0.36 })
      m.at()
      return
    }

    // Plan 'a': Classic monumental hexagonal basalt vent / hydrothermal smoker / cryo-geyser
    drawVentStack(0, 0, coreH, coreR, nOuter, { flanges: kind === 'basaltchimney' ? 3 : 0 })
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
    const stemFlex = spec.stemFlex ?? 0.09
    const r0 = H * (spec.girth ?? 0.044)
    const gc1 = pal.glow, gc2 = pal.glow2
    const stoneDark = mixc(pal.base, [0.055, 0.058, 0.072], 0.65)
    const stoneMid = mixc(pal.stem, [0.22, 0.21, 0.25], 0.5)
    const stoneLight = mixc(pal.disc, [0.46, 0.44, 0.42], 0.48)
    const plan = pickPlan4(ctx, kind)

    cosmicBase(ctx, m, r0 * 1.35, H, plan === 'c' ? 'basalt' : 'plinth', { dark: 0.3, glowCol: gc1, ribs: 6 })

    const crownY = H * clamp((spec.crownY ?? 0.52) * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.38, 0.66)
    const crownP = [0, crownY, 0]
    const lockArch = (p = crownP, fl = stemFlex) => m.root(p, UP, false).bind(fl, 0).flex(0)

    // Museum-grade architectural basalt/mineral stone shading (ZERO neon box washout!)
    const paintArchFace = (fl, tone = 0.4) => (fid, u, v, p) => {
      lockArch(p, fl)
      const faceShade = fid === 'py' ? 1.0 : fid === 'ny' ? 0.34 : (fid === 'px' || fid === 'pz') ? 0.78 : 0.54
      const baseC = mineralColor(ctx, stoneDark, fid === 'py' ? stoneLight : stoneMid, p, v, 7, 0.42 + tone * 0.25)
      m.skin(0.2, 0.72, 0.22).ink(baseC, clamp(0.45 + 0.55 * faceShade)).glow()
    }

    // Stem topology varied by plan
    const stemSegs = ctx.k(14, 9)
    const leanX = plan === 'c' ? Math.cos(a0) * H * 0.14 : 0
    const leanZ = plan === 'c' ? Math.sin(a0) * H * 0.14 : 0
    const stemTop = [leanX, crownY, leanZ]
    const stemPts = Array.from({ length: stemSegs + 1 }, (_, i) => {
      const t = i / stemSegs, wob = Math.sin(t * Math.PI) * H * 0.024
      return [leanX * t + Math.cos(a0 + t * 2.2) * wob, t * crownY, leanZ * t + Math.sin(a0 + t * 2.2) * wob]
    })
    cosmicStalk(ctx, m, stemPts, r0 * 1.15, r0 * 0.72, { f0: 0, f1: stemFlex, ribs: 6, ribAmp: 0.14, dark: 0.32, veinGlow: 0.1, glowCol: gc1, sides: 8, twist: 1.4, flare: 0.45 })

    // ----- 3A. PENROSE: 4 plans (a: classic tribar, b: double interlocking hexagram, c: forked twin-tribar tree, d: broad stepped monument arch) -----
    if (kind === 'penrose') {
      const drawTribar = (center, triR, pAxis, fl, inv = 1) => {
        const barW = Math.max(H * 0.02, triR * 0.145)
        const pF = frame(center, pAxis, UP)
        const verts = [0, 1, 2].map(i => {
          const a = (i / 3) * TAU - Math.PI * 0.5 * inv
          return add(center, add(add(mul(pF.x, Math.cos(a) * triR), mul(pF.z, Math.sin(a) * triR)), mul(pF.y, (i - 1) * barW * 1.1)))
        })
        for (let i = 0; i < 3; i++) {
          const A = verts[i], B = verts[(i + 1) % 3]
          drawBeam(m, A, B, barW, barW, pF.y, paintArchFace(fl, 0.35), { extend: barW * 0.88 })
          // Crisp thin glowing inlaid rune conduit running along the center of each stone Penrose bar!
          drawBeam(m, A, B, barW * 0.22, barW * 1.06, pF.y, (fid, u, v, p) => {
            lockArch(p, fl); m.skin(0.65, 0.94, 0.45).ink(pal.tip).glow(gc1, 0.72 * lit)
          }, { extend: barW * 0.4 })
          drawBox(m, frame(A, pF.y, pF.x), barW * 1.18, barW * 1.18, barW * 1.18, paintArchFace(fl, 0.65))
          for (let s = 1; s <= 3; s++) {
            const shift = add(lerp(A, B, s / 4), mul(pF.y, barW * 0.72 * (i % 2 ? 1 : -1)))
            drawBox(m, frame(shift, pF.y, sub(B, A)), barW * 0.46, barW * 0.46, barW * 0.46, paintArchFace(fl, 0.55))
          }
        }
        for (let i = 0; i < 3; i++) {
          drawBeam(m, center, lerp(verts[i], verts[(i + 1) % 3], 0.5), barW * 0.18, barW * 0.18, pF.y, paintArchFace(fl, 0.4))
        }
        const hR = triR * 0.24
        drawFacetColumn(m, add(center, [0, -hR * 0.9, 0]), add(center, [0, hR * 0.9, 0]), hR * 0.05, hR * 0.82, 6, 1, (t, u, p) => {
          lockArch(p, fl); m.skin(0.75, 0.96, 0.6).ink(pal.tip, 0.95).glow(gc2, 0.9 * lit)
        }, { capTop: 'spire', capBot: 'flat', spireH: hR * 0.95 })
        return verts
      }

      const viewAz = 0.55 + rng.range(-0.35, 0.35)
      const pAxis = norm([Math.sin(viewAz) * 0.88, 0.28, Math.cos(viewAz) * 0.88])

      if (plan === 'c') {
        // Forked twin-tribar Escher tree holding TWO staggered impossible Penrose triangles!
        const r1 = H * 0.22 * headScale, r2 = H * 0.16 * headScale
        const c1 = add(stemTop, [H * 0.14, H * 0.24, 0])
        const c2 = add(stemTop, [-H * 0.18, H * 0.12, H * 0.06])
        drawBeam(m, stemTop, add(c1, [0, -r1 * 0.7, 0]), r0 * 0.48, r0 * 0.48, UP, paintArchFace(stemFlex, 0.3))
        drawBeam(m, stemTop, add(c2, [0, -r2 * 0.7, 0]), r0 * 0.42, r0 * 0.42, UP, paintArchFace(stemFlex, 0.3))
        const v1 = drawTribar(c1, r1, pAxis, stemFlex, 1)
        const v2 = drawTribar(c2, r2, norm([Math.sin(viewAz - 0.6) * 0.86, 0.34, Math.cos(viewAz - 0.6) * 0.86]), stemFlex, -1)
        drawBeam(m, add(c1, [0, -r1 * 0.7, 0]), v1[0], r0 * 0.35, r0 * 0.35, UP, paintArchFace(stemFlex, 0.25))
        drawBeam(m, add(c2, [0, -r2 * 0.7, 0]), v2[1], r0 * 0.32, r0 * 0.32, UP, paintArchFace(stemFlex, 0.25))
        m.at()
        return
      }

      if (plan === 'd') {
        // Monumental broad terraced basalt arch-pedestal framing a huge Penrose triangle + crowning spire!
        const triR = H * 0.32 * headScale
        const center = add(stemTop, [0, triR * 0.82, 0])
        // Stepped ziggurat collar beneath the Penrose arch
        for (let k = 0; k < 2; k++) {
          const w = H * mix(0.2, 0.13, k) * headScale
          drawBox(m, frame(add(stemTop, [0, k * H * 0.045, 0]), UP, [1, 0, 0]), w, H * 0.028, w, paintArchFace(stemFlex, 0.4 + k * 0.2))
        }
        const v0 = drawTribar(center, triR, pAxis, stemFlex, 1)
        for (const target of [v0[0], lerp(v0[0], v0[1], 0.4), lerp(v0[0], v0[2], 0.4), center]) {
          drawBeam(m, stemTop, target, r0 * 0.42, r0 * 0.42, UP, paintArchFace(stemFlex, 0.25), { extend: r0 * 0.2 })
        }
        m.at()
        return
      }

      const triR = H * 0.29 * headScale
      const center = add(stemTop, [0, triR * 0.88, 0])
      const v0 = drawTribar(center, triR, pAxis, stemFlex, 1)
      for (const target of [v0[0], lerp(v0[0], v0[1], 0.35), lerp(v0[0], v0[2], 0.35), center]) {
        drawBeam(m, stemTop, target, r0 * 0.36, r0 * 0.36, UP, paintArchFace(stemFlex, 0.2), { extend: r0 * 0.2 })
      }
      if (plan === 'b') {
        // Interlocking inverted Penrose triangle forming an impossible 3D hexagram star crown!
        drawTribar(center, triR * 0.84, norm([Math.sin(viewAz + 0.45) * 0.86, 0.34, Math.cos(viewAz + 0.45) * 0.86]), stemFlex, -1)
      }
      m.at()
      return
    }

    // ----- 3B. ESCHER STAIR: 4 plans (a: courtyard loop, b: soaring double-helix stair, c: leaning asymmetric split-terraces, d: inverted gravity flights) -----
    if (kind === 'escherstair') {
      const stepW = H * 0.066 * headScale, stepH = H * 0.02

      if (plan === 'b') {
        // Tall soaring impossible double-helix Escher staircase spiraling up around a central dark obelisk core!
        const helixH = H * 0.52, rH = H * 0.22 * headScale, nSteps = ctx.k(20, 14)
        drawFacetColumn(m, stemTop, add(stemTop, [0, helixH, 0]), r0 * 0.75, r0 * 0.32, 6, 4, (t, u, p) => {
          lockArch(p); m.skin(0.22, 0.72, 0.22).ink(mineralColor(ctx, stoneDark, stoneLight, p, t, 7, 0.35), 0.55 + 0.4 * t).glow()
        }, { capTop: 'spire', spireH: H * 0.08 })
        for (let s = 0; s < nSteps; s++) {
          const t = s / (nSteps - 1), a = a0 + t * TAU * 1.75, y = stemTop[1] + t * helixH * 0.92
          const stepP = [stemTop[0] + Math.cos(a) * rH, y, stemTop[2] + Math.sin(a) * rH]
          // Cantilevered radial bracket anchoring every tread solidly to central obelisk!
          drawBeam(m, [stemTop[0], y, stemTop[2]], stepP, stepH * 0.55, stepH * 0.55, UP, paintArchFace(stemFlex, 0.25))
          drawBox(m, frame(stepP, UP, [-Math.sin(a), 0, Math.cos(a)]), stepW * 0.55, stepH * 0.65, stepW * 0.92, paintArchFace(stemFlex, 0.65))
        }
        m.at()
        return
      }

      const loopR = H * 0.27 * headScale, stairY = stemTop[1] + H * 0.14, nCorners = 4
      const corners = Array.from({ length: nCorners }, (_, i) => {
        const a = a0 + (i / nCorners) * TAU + Math.PI * 0.25
        const dy = (i % 2 === 0 ? -1 : 1) * H * (plan === 'd' ? 0.075 : 0.038)
        return [stemTop[0] + Math.cos(a) * loopR, stairY + dy, stemTop[2] + Math.sin(a) * loopR]
      })
      for (let i = 0; i < nCorners; i++) {
        const land = corners[i]
        const archPts = curve([[stemTop[0], stemTop[1] * 0.85, stemTop[2]], lerp(stemTop, land, 0.5), [land[0], land[1] - stepH * 0.6, land[2]]], ctx.k(9, 6))
        const tri0 = m.solid.length
        tube(m, archPts, { keepRoot: true, sides: 6, cap: 'round', radius: t => Math.max(H * 0.008, r0 * mix(0.6, 0.36, t)), paint: (t, ang, p) => { lockArch(p); m.skin(0.22, 0.72, 0.24).ink(mineralColor(ctx, stoneDark, stoneLight, p, t, 7, 0.35), 0.56 + 0.36 * t).glow() } })
        seal(m, tri0)
        drawBox(m, frame(land, UP, [Math.cos(a0), 0, Math.sin(a0)]), stepW * 0.66, stepH * 0.85, stepW * 0.66, paintArchFace(stemFlex, 0.5))
        drawBeam(m, land, add(land, [0, H * 0.072, 0]), stepH * 0.35, stepH * 0.35, [1, 0, 0], (fid, u, v, p) => {
          lockArch(p); m.skin(0.45, 0.9, 0.45).ink(pal.tip, 0.9).glow(gc2, (0.35 + 0.55 * v) * lit)
        })
      }
      const stepsPerFlight = ctx.k(6, 4)
      for (let i = 0; i < nCorners; i++) {
        const A = corners[i], B = corners[(i + 1) % nCorners]
        const runDir = norm([B[0] - A[0], 0, B[2] - A[2]]), treadD = (dist(A, B) / stepsPerFlight) * 0.66
        drawBeam(m, add(A, [0, -stepH * 0.55, 0]), add(B, [0, -stepH * 0.55, 0]), stepW * 0.44, stepH * 0.52, UP, paintArchFace(stemFlex, 0.25), { extend: stepW * 0.2 })
        for (let s = 0; s < stepsPerFlight; s++) {
          const t = (s + 0.5) / stepsPerFlight
          const stepP = add(lerp(A, B, t), [0, stepH * 0.45 * (s / stepsPerFlight) * (i % 2 === 0 ? 1 : -0.4), 0])
          drawBox(m, frame(stepP, UP, runDir), treadD, stepH * 0.66, stepW * 0.5, paintArchFace(stemFlex, 0.58))
        }
        // Plan 'd' adds inverted upside-down Escher stair treads clinging underneath alternate flights!
        if (plan === 'd' && i % 2 === 0) {
          for (let s = 0; s < stepsPerFlight; s++) {
            const t = (s + 0.5) / stepsPerFlight
            const stepP = add(lerp(A, B, t), [0, -stepH * 1.4, 0])
            drawBox(m, frame(stepP, UP, runDir), treadD * 0.85, stepH * 0.6, stepW * 0.46, paintArchFace(stemFlex, 0.4))
          }
        }
      }
      drawFacetColumn(m, stemTop, [stemTop[0], stairY + H * 0.24, stemTop[2]], r0 * 0.72, r0 * 0.2, 4, 3, (t, u, p, n, ck) => {
        lockArch(p); m.skin(0.3, 0.86, 0.38).ink(mineralColor(ctx, stoneDark, pal.tip, p, t, 7, 0.4), 0.68).glow(gc2, (ck === 'spire' ? 0.78 : smooth(0.7, 1, t) * 0.3) * lit)
      }, { capTop: 'spire', spireH: H * 0.08 })
      m.at()
      return
    }

    // ----- 3C. ZIGGURAT: 4 plans (a: 4-arm recursive arbor, b: tall 6-tier Babylonian monument, c: asymmetric cantilevered bonsai-ziggurat, d: dramatic inverted upside-down ziggurat canopy) -----
    if (kind === 'ziggurat') {
      const drawZiggurat = (baseP, baseW, totalH, tiers, ph, inverted = false) => {
        let curY = baseP[1]
        const tierH = totalH / tiers
        for (let t = 0; t < tiers; t++) {
          const frac = t / Math.max(1, tiers - 1)
          const w = baseW * (inverted ? mix(0.34, 1.08, frac) : mix(1.0, 0.3, frac))
          const center = [baseP[0], curY + tierH * 0.5, baseP[2]]
          drawBox(m, frame(center, UP, [Math.cos(a0 + ph), 0, Math.sin(a0 + ph)]), w, tierH * 0.56, w, paintArchFace(stemFlex, 0.3 + frac * 0.4))
          curY += tierH * 0.92
        }
        drawFacetColumn(m, [baseP[0], curY - tierH * 0.1, baseP[2]], [baseP[0], curY + tierH * 0.85, baseP[2]], baseW * 0.22, baseW * 0.08, 4, 1, (t, u, p) => {
          lockArch(p); m.skin(0.6, 0.95, 0.52).ink(pal.tip, 0.94).glow(gc2, 0.88 * lit)
        }, { capTop: 'spire', spireH: tierH * 0.65 })
      }

      if (plan === 'b') {
        // Monumental 6-tier Babylonian stepped pyramid spire with glowing central staircase strips!
        drawZiggurat([0, crownY * 0.68, 0], H * 0.28 * headScale, H * 0.48 * headScale, 6, 0, false)
        m.at()
        return
      }
      if (plan === 'd') {
        // Dramatic inverted flared sky-ziggurat canopy!
        drawZiggurat(add(stemTop, [0, -H * 0.02, 0]), H * 0.27 * headScale, H * 0.36 * headScale, 5, 0, true)
        m.at()
        return
      }
      drawZiggurat(add(stemTop, [0, -H * 0.02, 0]), H * 0.17 * headScale, H * 0.27 * headScale, 4, 0, false)
      const nArms = plan === 'c' ? 3 : 4
      for (let i = 0; i < nArms; i++) {
        const a = a0 + (i / nArms) * TAU + (plan === 'c' ? 0.4 : 0)
        const reach = H * rng.range(0.24, 0.32) * headScale
        const elbow = [stemTop[0] + Math.cos(a) * reach * 0.68, stemTop[1] * 0.88, stemTop[2] + Math.sin(a) * reach * 0.68]
        const terraceP = [stemTop[0] + Math.cos(a) * reach, stemTop[1] + H * rng.range(0.02, 0.16), stemTop[2] + Math.sin(a) * reach]
        drawBeam(m, [stemTop[0], stemTop[1] * 0.74, stemTop[2]], elbow, r0 * 0.46, r0 * 0.46, UP, paintArchFace(stemFlex, 0.25), { extend: r0 * 0.32 })
        drawBeam(m, elbow, terraceP, r0 * 0.38, r0 * 0.38, [Math.cos(a), 0, Math.sin(a)], paintArchFace(stemFlex, 0.35), { extend: r0 * 0.32 })
        drawZiggurat(add(terraceP, [0, -H * 0.015, 0]), H * 0.11 * headScale, H * 0.17 * headScale, 3, i * 0.7, false)
      }
      m.at()
      return
    }

    // ----- 3D. MONOLITH: 4 plans (a: nested rotated portals, b: cleft split obsidian obelisk with glowing rift, c: branching triad of portal frames, d: perspective archway tunnel) -----
    if (plan === 'b') {
      // Cleft obsidian obelisk split cleanly down the middle by a luminous plasma crystal rift bridged by tension struts!
      const obH = H * 0.48 * headScale, halfW = H * 0.075 * headScale, gap = H * 0.055 * headScale
      for (const s of [-1, 1]) {
        const pBot = add(stemTop, [s * gap, -H * 0.02, 0]), pTop = add(stemTop, [s * gap * 1.28, obH, 0])
        drawBeam(m, stemTop, pBot, halfW * 0.65, halfW * 0.65, UP, paintArchFace(stemFlex, 0.25))
        drawBeam(m, pBot, pTop, halfW * 0.55, halfW * 0.9, [0, 0, 1], paintArchFace(stemFlex, 0.42))
      }
      for (let k = 0; k < 4; k++) {
        const fy = mix(0.18, 0.86, k / 3), y = stemTop[1] + obH * fy
        const gX = mix(gap, gap * 1.28, fy)
        drawBeam(m, [stemTop[0] - gX, y, stemTop[2]], [stemTop[0] + gX, y, stemTop[2]], H * 0.01, H * 0.01, UP, (fid, u, v, p) => {
          lockArch(p); m.skin(0.65, 0.95, 0.5).ink(pal.tip).glow(gc2, 0.88 * lit)
        })
      }
      drawFacetColumn(m, add(stemTop, [0, obH * 0.22, 0]), add(stemTop, [0, obH * 0.72, 0]), H * 0.02, H * 0.048, 4, 2, (t, u, p) => {
        lockArch(p); m.skin(0.8, 0.98, 0.6).ink(pal.tip).glow(gc2, 0.92 * lit)
      }, { capTop: 'spire', spireH: H * 0.08 })
      m.at()
      return
    }

    const drawPortalGroup = (center, anchorP, sizes, rotStep, fl) => {
      const prevCorners = []
      for (let fi = 0; fi < sizes.length; fi++) {
        const sz = sizes[fi], barR = Math.max(H * 0.01, sz * 0.095)
        const axY = tiltedAxis(a0 + fi * rotStep, fi * 0.42)
        const fF = frame(center, axY)
        const pts = [
          add(center, add(mul(fF.x, -sz), mul(fF.y, -sz))), add(center, add(mul(fF.x, sz), mul(fF.y, -sz))),
          add(center, add(mul(fF.x, sz), mul(fF.y, sz))), add(center, add(mul(fF.x, -sz), mul(fF.y, sz))),
        ]
        for (let e = 0; e < 4; e++) drawBeam(m, pts[e], pts[(e + 1) % 4], barR, barR, fF.z, paintArchFace(fl, 0.3 + fi * 0.2), { extend: barR * 0.86 })
        if (fi === 0) {
          drawBeam(m, anchorP, pts[0], barR * 0.85, barR * 0.85, UP, paintArchFace(fl, 0.2), { extend: barR * 0.35 })
          drawBeam(m, anchorP, pts[1], barR * 0.85, barR * 0.85, UP, paintArchFace(fl, 0.2), { extend: barR * 0.35 })
        } else {
          for (let c = 0; c < 4; c += 2) drawBeam(m, prevCorners[c], pts[c], barR * 0.42, barR * 0.42, fF.z, (fid, u, v, p) => { lockArch(p, fl); m.skin(0.45, 0.92, 0.48).ink(pal.tip).glow(gc2, 0.72 * lit) }, { extend: barR * 0.2 })
        }
        prevCorners.length = 0; prevCorners.push(...pts)
      }
      const octR = sizes[sizes.length - 1] * 0.56
      for (const c of [0, 2]) drawBeam(m, center, prevCorners[c], octR * 0.15, octR * 0.15, UP, (fid, u, v, p) => { lockArch(p, fl); m.skin(0.55, 0.94, 0.5).ink(pal.tip).glow(gc2, 0.8 * lit) })
      drawFacetColumn(m, add(center, [0, -octR, 0]), center, octR * 0.04, octR * 0.84, 4, 1, (t, u, p) => { lockArch(p, fl); m.skin(0.75, 0.96, 0.62).ink(pal.tip).glow(gc2, 0.9 * lit) }, { capTop: 'spire', spireH: octR })
    }

    if (plan === 'c') {
      // Branching triad of 3 staggered portal monolith frames!
      drawPortalGroup(add(stemTop, [0, H * 0.24 * headScale, 0]), stemTop, [H * 0.2 * headScale, H * 0.12 * headScale], 0.8, stemFlex)
      for (const s of [-1, 1]) {
        const sideAnchor = add(stemTop, [s * H * 0.22 * headScale, H * 0.08, 0])
        drawBeam(m, stemTop, sideAnchor, r0 * 0.45, r0 * 0.45, UP, paintArchFace(stemFlex, 0.25))
        drawPortalGroup(add(sideAnchor, [0, H * 0.14 * headScale, 0]), sideAnchor, [H * 0.12 * headScale], 0.5, stemFlex)
      }
      m.at()
      return
    }
    const sizes = plan === 'd' ? [H * 0.26 * headScale, H * 0.2 * headScale, H * 0.14 * headScale, H * 0.085 * headScale] : [H * 0.24 * headScale, H * 0.17 * headScale, H * 0.105 * headScale]
    drawPortalGroup(add(stemTop, [0, H * 0.22 * headScale, 0]), stemTop, sizes, plan === 'd' ? 0.12 : 0.78, stemFlex)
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
    const stemFlex = spec.stemFlex ?? 0.11
    const gc1 = pal.glow, gc2 = pal.glow2
    const darkCol = pal.base.map(v => 0.018 + v * 0.28)
    const plan = pickPlan4(ctx, kind)

    m.at()

    // ----- 4A. PULSAR: 4 plans (a: dipole beacon, b: forked binary pulsar, c: sweeping tilted lighthouse, d: 8-arch magnetic field cage) -----
    if (kind === 'pulsar') {
      const r0 = H * 0.036
      const coreY = H * clamp(0.54 * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.4, 0.66)
      const coreR = H * 0.088 * headScale
      cosmicBase(ctx, m, r0 * 1.25, H, plan === 'd' ? 'plinth' : 'crystals', { glowCol: gc1 })

      const drawPulsarHead = (C, magAxis, cR, bFlex, nLoops, beamMult = 1.0) => {
        const mF = frame(C, magAxis)
        const lockC = (p = C) => m.root(p, UP, false).bind(bFlex, 0).flex(0)
        drawEllipsoid(m, mF, cR, cR, cR, ctx.k(18, 12), ctx.k(11, 7), (u, v, p) => {
          lockC(p)
          const rib = Math.pow(Math.abs(Math.cos(u * TAU * 6)), 10), pole = Math.abs(v - 0.5) * 2
          m.skin(0.58, 0.96, 0.55).ink(mixc(darkCol, pal.tip, clamp(pole + rib * 0.45)), 0.82)
            .glow(pole > 0.6 ? gc2 : gc1, clamp(0.32 + pole * 0.58 + rib * 0.28) * lit)
        })
        const loopR = cR * 2.8
        for (let i = 0; i < nLoops; i++) {
          const az = (i / nLoops) * TAU, out = add(mul(mF.x, Math.cos(az)), mul(mF.z, Math.sin(az)))
          const segs = ctx.k(18, 11)
          const pts = Array.from({ length: segs + 1 }, (_, k) => {
            const th = mix(0.08, Math.PI - 0.08, k / segs), rr = Math.max(cR * 0.72, loopR * Math.sin(th) ** 2)
            return add(C, add(mul(out, Math.sin(th) * rr), mul(mF.y, Math.cos(th) * rr)))
          })
          const tri0 = m.solid.length
          tube(m, pts, {
            keepRoot: true, sides: 5, cap: 'round', radius: t => Math.max(H * 0.0032, cR * 0.075 * (0.72 + 0.45 * Math.sin(t * Math.PI))),
            paint: (t, ang, p) => {
              lockC(p); const eq = Math.sin(t * Math.PI)
              m.skin(0.45, 0.92, 0.5).ink(mixc(pal.tip, darkCol, eq * 0.55), 0.82).glow(i % 2 === 0 ? gc1 : gc2, (0.32 + 0.55 * (1 - eq * 0.55)) * lit)
            },
          })
          seal(m, tri0)
        }
        const beamUp = H * 0.4 * headScale * beamMult, beamDown = Math.min(beamUp * 0.6, C[1] * 0.54)
        for (const [sign, bLen] of [[1, beamUp], [-1, beamDown]]) {
          const bDir = mul(magAxis, sign), bF = frame(C, bDir)
          const tri0 = m.solid.length
          tube(m, [C, mad(C, bDir, bLen * 0.5), mad(C, bDir, bLen)], {
            keepRoot: true, sides: 6, cap: 'point', radius: t => Math.max(H * 0.0038, cR * mix(0.25, 0.07, t)),
            paint: t => m.root(C, bDir, false).bind(bFlex, 0).flex(H * 0.005, t, sign > 0 ? 0.1 : 0.6).skin(0.8, 0.98, 0.6).ink(pal.tip, 0.96).glow(gc2, (0.9 - t * 0.25) * lit),
          })
          seal(m, tri0)
          surface(m, ctx.k(14, 9), ctx.k(9, 6), (u, v) => {
            const a = u * TAU, rad = mix(cR * 0.26, cR * 1.3, Math.pow(v, 0.85))
            return add(C, add(add(mul(bF.x, Math.cos(a) * rad), mul(bF.z, Math.sin(a) * rad)), mul(bF.y, v * bLen)))
          }, {
            loop: true, glass: true,
            paint: (u, v) => {
              const band = 0.5 + 0.5 * Math.cos(v * Math.PI * 6)
              m.root(C, bDir, false).bind(bFlex, 0).flex(H * 0.005, v, sign > 0 ? 0.1 : 0.6)
                .skin(0.86, 0.94, 0.6).ink(mixc(pal.tip, pal.rim, v), 0.78).glow(gc1, clamp((0.52 - v * 0.3) * (0.65 + 0.35 * band)) * lit)
            },
          })
        }
      }

      if (plan === 'b') {
        // Forked binary pulsar!
        const forkP = [0, coreY * 0.56, 0]
        cosmicStalk(ctx, m, [[0, -H * 0.004, 0], [0, coreY * 0.28, 0], forkP], r0 * 1.25, r0 * 0.76, { f0: 0, f1: stemFlex * 0.5, ribs: 6, flare: 0.5 })
        const c1 = [Math.cos(a0) * H * 0.16, coreY * 1.1, Math.sin(a0) * H * 0.16]
        const c2 = [-Math.cos(a0) * H * 0.18, coreY * 0.82, -Math.sin(a0) * H * 0.18]
        cosmicStalk(ctx, m, curve([forkP, lerp(forkP, c1, 0.5), c1], 8), r0 * 0.72, r0 * 0.4, { f0: stemFlex * 0.5, f1: stemFlex, ribs: 5, flare: 0.1 })
        cosmicStalk(ctx, m, curve([forkP, lerp(forkP, c2, 0.5), c2], 8), r0 * 0.6, r0 * 0.34, { f0: stemFlex * 0.5, f1: stemFlex * 0.85, ribs: 5, flare: 0.1 })
        drawPulsarHead(c1, tiltedAxis(a0, 0.45), coreR * 0.85, stemFlex, 4, 0.85)
        drawPulsarHead(c2, tiltedAxis(a0 + 2.2, 0.72), coreR * 0.62, stemFlex * 0.85, 4, 0.65)
        m.at()
        return
      }

      const C = plan === 'c' ? [Math.cos(a0) * H * 0.14, coreY, Math.sin(a0) * H * 0.14] : [0, coreY, 0]
      if (plan === 'c') {
        cosmicStalk(ctx, m, curve([[0, -H * 0.004, 0], [-Math.cos(a0) * H * 0.05, coreY * 0.42, -Math.sin(a0) * H * 0.05], C], 12), r0 * 1.22, r0 * 0.54, { f0: 0, f1: stemFlex, ribs: 6, flare: 0.55 })
      } else {
        drawFacetColumn(m, [0, -H * 0.004, 0], C, r0 * 1.25, r0 * 0.56, 8, 6, (t, u, p) => {
          const stripe = Math.pow(Math.abs(Math.sin(u * TAU * 4 + t * 5)), 14)
          m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
            .skin(0.28, 0.86, 0.38).ink(mineralColor(ctx, darkCol, pal.stem, p, t, 7, 0.35), 0.52 + 0.44 * t)
            .glow(gc1, stripe * 0.42 * lit)
        })
      }
      drawPulsarHead(C, tiltedAxis(a0, plan === 'c' ? 1.05 : 0.56), coreR, stemFlex, plan === 'd' ? ctx.k(8, 6) : ctx.k(6, 4), plan === 'c' ? 1.22 : 1.0)
      m.at()
      return
    }

    // ----- 4B. VOXEL: 4 plans (a: stepped canopy tree, b: windswept asymmetric voxel bonsai, c: tall pixel-cypress spire, d: multi-trunk banyan) -----
    if (kind === 'voxel') {
      const vox = H * clamp(0.056 * headScale, 0.038, 0.075)
      const trunkSteps = clamp(Math.round((plan === 'c' ? 10 : 8) * mix(0.8, 1.15, (stemScale - 0.45) / 1.55)), 6, 11)
      const voxF = (cx, cy, cz) => ({ o: [cx, cy, cz], x: [1, 0, 0], y: UP, z: [0, 0, 1] })
      const totalTrunkH = trunkSteps * vox * 0.95
      const paintVox = (isLeaf, tone) => (fid, u, v, p) => {
        const faceShade = fid === 'py' ? 1.0 : fid === 'ny' ? 0.35 : (fid === 'px' || fid === 'pz') ? 0.78 : 0.56
        const baseC = isLeaf
          ? mineralColor(ctx, mixc(darkCol, pal.disc, 0.45 + tone * 0.45), pal.rim, p, tone, 8, 0.32)
          : mineralColor(ctx, darkCol, pal.stem, p, tone, 8, 0.3)
        const contFlex = clamp(p[1] / totalTrunkH, 0, 1) * stemFlex
        m.root(p, UP, false).bind(contFlex, 0).flex(0)
          .skin(isLeaf ? 0.44 : 0.2, 0.84, isLeaf ? 0.36 : 0.14)
          .ink(baseC, clamp(ctx.ground(p) * (0.42 + 0.58 * faceShade)))
          .glow(isLeaf ? (tone > 0.72 ? gc2 : gc1) : gc1, isLeaf && fid === 'py' && tone > 0.68 ? 0.42 * lit : 0)
      }

      const rootPads = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]
      for (const [gx, gz] of rootPads) {
        const hR = gx === 0 && gz === 0 ? 1.1 : 0.62
        drawBox(m, voxF(gx * vox * 0.92, vox * hR * 0.5, gz * vox * 0.92), vox * 0.54, vox * hR * 0.5, vox * 0.54, paintVox(false, 0.12))
      }

      let tx = 0, tz = 0
      const trunkTops = []
      const leanDirX = plan === 'b' ? 1 : 0
      for (let s = 0; s < trunkSteps; s++) {
        const t = s / Math.max(1, trunkSteps - 1)
        if (plan === 'b' && s > 1) tx += leanDirX * vox * 0.48
        else if (s > 1 && s % 3 === 0) { tx += rng.pick([-1, 0, 1]) * vox * 0.34; tz += rng.pick([-1, 0, 1]) * vox * 0.34 }
        const cy = (s + 0.5) * vox * 0.95
        const rad = vox * mix(0.66, 0.44, t)
        drawBox(m, voxF(tx, cy, tz), rad, vox * 0.52, rad, paintVox(false, 0.18 + t * 0.5))
        trunkTops.push([tx, cy, tz])
      }

      const buildCluster = (cx, cy, cz, radCells, seedOff, flat = false) => {
        const maxDy = flat ? 1 : radCells
        for (let dy = 0; dy <= maxDy; dy++) {
          const span = dy === maxDy ? Math.max(0, radCells - 1) : radCells
          for (let dx = -span; dx <= span; dx++) {
            for (let dz = -span; dz <= span; dz++) {
              const man = Math.abs(dx) + Math.abs(dz) + dy * 0.8
              if (man > radCells * 1.4) continue
              if (man > radCells * 0.95 && ((dx * 7 + dz * 13 + dy * 5 + seedOff) & 3) === 0) continue
              const tone = clamp((dy + 0.5) / (maxDy + 1) + (dx + dz) * 0.08)
              drawBox(m, voxF(cx + dx * vox * 0.88, cy + dy * vox * 0.88, cz + dz * vox * 0.88), vox * 0.49, vox * 0.49, vox * 0.49, paintVox(true, tone), { glass: dy === maxDy && ((dx + dz) & 1) === 0 })
            }
          }
        }
      }

      const [topX, topY, topZ] = trunkTops[trunkTops.length - 1]
      if (plan === 'c') {
        // Tall tapered pixel-cypress spire!
        for (let s = 3; s < trunkSteps; s++) {
          const [sx, sy, sz] = trunkTops[s]
          const rC = s < trunkSteps - 3 ? 2 : 1
          buildCluster(sx, sy, sz, rC, s * 5, true)
        }
        buildCluster(topX, topY + vox * 0.8, topZ, 1, 9, false)
        m.at()
        return
      }

      buildCluster(topX, topY + vox * 0.72, topZ, 2, 1, plan === 'b')
      const dirs = plan === 'b' ? [[1, 0], [1, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]
      for (let bi = 0; bi < dirs.length; bi++) {
        const [dx, dz] = dirs[bi]
        const startIdx = clamp(trunkSteps - 2 - (bi % 3), 2, trunkSteps - 1)
        const [sx, sy, sz] = trunkTops[startIdx]
        const stepsOut = rng.int(2, 3)
        let bx = sx, by = sy, bz = sz
        for (let k = 1; k <= stepsOut; k++) {
          bx += dx * vox * 0.82; bz += dz * vox * 0.82
          if (k >= 2) by += vox * 0.58
          drawBox(m, voxF(bx, by, bz), vox * 0.43, vox * 0.43, vox * 0.43, paintVox(false, 0.55))
        }
        buildCluster(bx, by + vox * 0.7, bz, plan === 'b' ? 2 : 1, bi * 7 + 3, plan === 'b')
        // Plan 'd' drops aerial voxel root pillars straight down to y = 0!
        if (plan === 'd' && bi < 3) {
          const nDrop = Math.max(2, Math.round(by / (vox * 0.9)))
          for (let d = 0; d <= nDrop; d++) {
            const dy = mix(by, vox * 0.45, d / nDrop)
            drawBox(m, voxF(bx, dy, bz), vox * 0.32, vox * 0.52, vox * 0.32, paintVox(false, 0.25))
          }
        }
      }
      m.at()
      return
    }

    // ----- 4C. GLITCHTREE: 4 plans (a: scanline spire, b: twin parallel databend columns, c: diagonal cascade, d: basalt trunk + wide fragmented glitch canopy) -----
    if (kind === 'glitchtree') {
      const slices = ctx.k(10, 8)
      const totalH = H * clamp(0.92 * mix(0.84, 1.1, (stemScale - 0.45) / 1.55), 0.7, 0.98)
      const sliceH = totalH / slices, maxR = H * 0.24 * headScale
      const rgbShift = [[1.0, 0.22, 0.48], [0.18, 0.96, 0.88], [0.62, 0.35, 1.0]]

      const drawSliceColumn = (offX, offZ, nSl, rScale, diagBias = 0) => {
        let prevC = [offX, 0, offZ], prevR = maxR * 0.68 * rScale
        for (let i = 0; i < nSl; i++) {
          const t = i / Math.max(1, nSl - 1), y0 = i * sliceH, y1 = y0 + sliceH * 0.66
          const profile = i === 0 ? 0.68 : i < 3 ? mix(0.42, 0.3, i / 3) : Math.sin(((t - 0.2) / 0.8) * Math.PI * 0.92) * (plan === 'd' ? 1.25 : 0.95) + 0.24
          const rad = Math.max(H * 0.036, maxR * profile * rScale)
          const shearMag = i === 0 ? 0 : Math.min(rad, prevR) * rng.range(0.18, 0.58)
          const shearA = diagBias ? a0 : (a0 + i * 1.9 + rng.range(-0.35, 0.35))
          const cx = (diagBias ? prevC[0] + Math.cos(shearA) * shearMag * 0.55 : offX + Math.cos(shearA) * shearMag)
          const cz = (diagBias ? prevC[2] + Math.sin(shearA) * shearMag * 0.55 : offZ + Math.sin(shearA) * shearMag)
          const curC = [cx, y0, cz], prismCol = rgbShift[i % 3]

          if (i > 0) {
            const bridgeR = Math.min(prevR, rad) * 0.52, midX = (prevC[0] + cx) * 0.5, midZ = (prevC[2] + cz) * 0.5
            drawFacetColumn(m, [midX, y0 - sliceH * 0.42, midZ], [midX, y0 + sliceH * 0.08, midZ], bridgeR * 0.4, bridgeR * 0.36, 6, 1, (bt, bu, p) => {
              m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0).skin(0.28, 0.82, 0.3).ink(darkCol, 0.68).glow()
            })
            for (let b = 0; b < 3; b++) {
              const ba = a0 + i + (b / 3) * TAU
              const px = midX + Math.cos(ba) * bridgeR * 0.76, pz = midZ + Math.sin(ba) * bridgeR * 0.76
              drawBeam(m, [px, y0 - sliceH * 0.4, pz], [px, y0 + sliceH * 0.08, pz], H * 0.0055, H * 0.0055, [1, 0, 0], (fid, u, v, p) => {
                m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0).skin(0.7, 0.96, 0.6).ink(prismCol, 0.92).glow(prismCol, 0.86 * lit)
              })
            }
          }
          drawFacetColumn(m, curC, [cx, y1, cz], rad, rad * 0.95, i % 2 === 0 ? 6 : 8, 1, (st, su, p, n, ck) => {
            const isRim = ck === 'side'
            m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0)
              .skin(i % 3 === 1 ? 0.76 : 0.38, 0.92, 0.55)
              .ink(mineralColor(ctx, mixc(darkCol, pal.disc, t * 0.5), prismCol, p, t, 8, isRim ? 0.45 : 0.16), 0.58 + 0.36 * t)
              .glow(isRim ? prismCol : gc2, (isRim ? 0.48 : 0.06) * lit)
          }, { capTop: i === nSl - 1 ? 'spire' : 'flat', spireH: sliceH * 0.85, glass: i % 3 === 1 })
          if (i >= 2 && i < nSl - 1) {
            const echoC = [cx + Math.cos(shearA + 0.9) * rad * 0.46, y0 + sliceH * 0.34, cz + Math.sin(shearA + 0.9) * rad * 0.46]
            drawBox(m, frame(echoC, UP, [Math.cos(shearA), 0, Math.sin(shearA)]), rad * 0.54, sliceH * 0.13, rad * 0.36, (fid, u, v, p) => {
              m.root(p, UP, false).bind(clamp(p[1] / totalH) * stemFlex, 0).flex(0).skin(0.75, 0.96, 0.62).ink(prismCol, 0.86).glow(prismCol, 0.55 * lit)
            }, { glass: true })
          }
          prevC = curC; prevR = rad
        }
      }

      if (plan === 'b') {
        const dx = Math.cos(a0) * maxR * 0.65, dz = Math.sin(a0) * maxR * 0.65
        drawSliceColumn(-dx, -dz, slices, 0.74, 0)
        drawSliceColumn(dx, dz, Math.max(5, slices - 2), 0.62, 0)
      } else {
        drawSliceColumn(0, 0, slices, 1.0, plan === 'c' ? 1 : 0)
      }
      m.at()
      return
    }

    // ----- 4D. PRISMSLICE: 4 plans (a: 5-arm pinwheel, b: stacked double counter-rotating pinwheels, c: forked 3-bloom prism bouquet, d: sweeping barred-spiral twin-ribbon galaxy) -----
    const r0 = H * 0.036
    const crownY = H * clamp(0.58 * mix(0.84, 1.12, (stemScale - 0.45) / 1.55), 0.42, 0.72)
    const coreR = H * 0.078 * headScale
    cosmicBase(ctx, m, r0 * 1.2, H, 'crystals', { glowCol: gc1 })

    const drawPinwheel = (C, pinAxis, cR, pinR, nArms, dirSign, bFlex, ph = 0) => {
      const pF = frame(C, pinAxis)
      drawEllipsoid(m, pF, cR * 1.32, cR * 0.66, cR * 0.92, 14, 8, (u, v, p) => {
        m.root(C, UP, false).bind(bFlex, ph).flex(0).skin(0.72, 0.96, 0.58).ink(pal.tip, 0.94).glow(gc2, 0.88 * lit)
      })
      for (let i = 0; i < nArms; i++) {
        const armA = a0 + (i / nArms) * TAU, armSegs = ctx.k(15, 10)
        const armPts = Array.from({ length: armSegs + 1 }, (_, k) => {
          const t = k / armSegs, rad = mix(cR * 0.55, pinR, Math.pow(t, 0.88))
          const ang = armA + dirSign * t * Math.PI * (nArms === 2 ? 1.85 : 1.35)
          return add(C, add(add(mul(pF.x, Math.cos(ang) * rad), mul(pF.z, Math.sin(ang) * rad)), mul(pF.y, Math.sin(t * Math.PI) * cR * 0.4)))
        })
        const tri0 = m.solid.length
        tube(m, armPts, {
          keepRoot: true, sides: 5, cap: 'point', radius: t => Math.max(H * 0.004, r0 * mix(0.42, 0.09, t)),
          paint: t => m.root(C, pinAxis, false).bind(bFlex, ph).flex(H * 0.014, t, i / nArms).skin(0.55, 0.92, 0.54).ink(mixc(pal.tip, darkCol, t * 0.55), 0.84).glow(t < 0.4 ? gc2 : gc1, (0.68 - t * 0.35) * lit),
        })
        seal(m, tri0)
        const nTiles = ctx.k(6, 4)
        for (let ti = 1; ti <= nTiles; ti++) {
          const frac = ti / (nTiles + 0.5), idx = clamp(Math.round(frac * armSegs), 1, armSegs - 1)
          const tp = armPts[idx], tF = frame(tp, pF.y, norm(sub(armPts[idx + 1], armPts[idx - 1])))
          drawBox(m, tF, (pinR / nTiles) * 0.5, cR * 0.085, cR * mix(0.65, 0.26, frac), (fid, u, v, p) => {
            const top = fid === 'py' ? 1 : 0
            m.root(C, pinAxis, false).bind(bFlex, ph).flex(H * 0.014, frac, i / nArms)
              .skin(0.76, 0.96, 0.6).ink(mixc(darkCol, pal.rim, 0.35 + top * 0.45), 0.68 + 0.28 * top)
              .glow(ti % 2 === 0 ? gc2 : gc1, (top ? 0.35 : 0.08) * lit)
          }, { glass: ti % 2 === 1 })
          if (ti % 2 === 1) {
            const bR = cR * mix(0.19, 0.1, frac)
            drawEllipsoid(m, frame(mad(tp, pF.y, cR * 0.13), pF.y), bR, bR, bR, 7, 5, (u, v, p) => {
              m.root(C, pinAxis, false).bind(bFlex, ph).flex(H * 0.014, frac, i / nArms).skin(0.72, 0.98, 0.55).ink(pal.tip, 0.96).glow(gc2, 0.92 * lit)
            })
          }
        }
      }
    }

    if (plan === 'c') {
      // Forked crystal trunk bearing 3 smaller tilted iridescent prism-fan flowers!
      const forkP = [0, crownY * 0.55, 0]
      cosmicStalk(ctx, m, [[0, -H * 0.004, 0], [0, crownY * 0.28, 0], forkP], r0 * 1.2, r0 * 0.72, { f0: 0, f1: stemFlex * 0.5, ribs: 6, flare: 0.55 })
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k / 3) * TAU, rSp = k === 0 ? 0.04 : H * 0.18
        const pE = [Math.cos(a) * rSp, crownY * (k === 0 ? 1.15 : mix(0.82, 0.96, k / 2)), Math.sin(a) * rSp]
        cosmicStalk(ctx, m, curve([forkP, lerp(forkP, pE, 0.5), pE], 8), r0 * 0.65, r0 * 0.34, { f0: stemFlex * 0.5, f1: stemFlex, ribs: 5, flare: 0.1 })
        drawPinwheel(pE, tiltedAxis(a, 0.52), coreR * (k === 0 ? 0.8 : 0.62), H * (k === 0 ? 0.28 : 0.21) * headScale, 4, k % 2 ? -1 : 1, stemFlex)
      }
      m.at()
      return
    }

    const C = [0, crownY, 0]
    drawFacetColumn(m, [0, -H * 0.004, 0], C, r0 * 1.2, r0 * 0.54, 6, 7, (t, u, p) => {
      const edge = Math.pow(Math.abs(Math.cos(u * TAU * 3)), 14)
      m.root([0, p[1], 0], UP, false).bind(t * stemFlex, 0).flex(0)
        .skin(0.45, 0.92, 0.54).ink(mineralColor(ctx, darkCol, pal.disc, p, t, 7, 0.38), 0.54 + 0.42 * t)
        .glow(edge > 0.5 ? gc2 : gc1, edge * 0.42 * lit)
    }, { twist: 0.95 })

    if (plan === 'b') {
      // Twin stacked counter-rotating spiral prism pinwheels!
      drawPinwheel([0, crownY * 0.68, 0], tiltedAxis(a0, 0.32), coreR * 0.72, H * 0.28 * headScale, 4, -1, stemFlex * 0.68)
      drawPinwheel(C, tiltedAxis(a0 + 1.2, 0.42), coreR * 0.92, H * 0.35 * headScale, 5, 1, stemFlex)
    } else if (plan === 'd') {
      // Sweeping barred-spiral twin-ribbon prism galaxy!
      drawPinwheel(C, tiltedAxis(a0, 0.58), coreR * 1.15, H * 0.44 * headScale, 2, 1, stemFlex)
    } else {
      drawPinwheel(C, tiltedAxis(a0, 0.48), coreR, H * 0.38 * headScale, 5, 1, stemFlex)
    }
    m.at()
  }
}
