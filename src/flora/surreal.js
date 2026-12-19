// Alchemical, Musical & Architectural Surrealism Flora Engine.
// 4 procedural surreal botanical archetypes compiling 20 distinct families:
//   1. alchemical — Alembic flasks, Graham spiral condensers, swan retorts, mercury-chrome droplets, twin siphons
//   2. musical    — Coiled French-horn bells, cathedral pipe organs, marimba fronds, lyre-harps, carillon spires
//   3. citadel    — Tiered lantern pagodas, spire citadels, hexagonal honeycomb hives, hanging terraces, bone belfries
//   4. glasswork  — Waisted glass hourglasses, spore ampoules, Tiffany leaded stained-glass domes, chalices & rose windows
//
// Zero-tear guarantee:
//   - Grounded trunks/stems write per-ring `m.root(q, UP, false).bind(t * stemFlex, ph).flex(0)` starting below y = 0.
//   - Closed architectural/glass/musical assemblies share ONE rigid anchor frame `beginAssembly(m, f, scale, bindFlex, ph)`
//     with `m.head(false)` and `m.flex(0)`, locking internal glass/ribs/cores/strings/pearls to 0% internal drift and
//     binding cleanly to the supporting stem via PlantMesh `ride`.
import { add, clamp, cross, curve, frame, GOLDEN, len, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { tune } from '../core/color.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

// Curated surreal material tones harmonized with the active plant palette
const brassTone = pal => mixc(mixc(pal.disc, pal.top, 0.45), [0.88, 0.64, 0.2], 0.45)
const bronzeTone = pal => mixc(pal.stem, [0.34, 0.21, 0.09], 0.42)
const leadTone = pal => mixc(pal.base, [0.05, 0.055, 0.07], 0.55)
const mercuryTone = pal => mixc(pal.rim, [0.92, 0.96, 1.0], 0.62)
const glassTone = pal => mixc(pal.rim, pal.disc, 0.35)
const boneTone = pal => mixc(pal.rim, [0.88, 0.84, 0.76], 0.48)

// Reusable closed lathe profiles: [[r, y], ...] starting and ending at r = 0 (watertight, 0 open edges)
const PROF_FLASK = [
  [0, 0], [0.42, 0.04], [0.78, 0.18], [0.98, 0.42], [1.0, 0.68], [0.88, 0.95],
  [0.58, 1.18], [0.3, 1.38], [0.24, 1.62], [0.24, 1.85], [0.34, 1.94], [0.22, 1.98], [0, 1.98],
]
const PROF_HOURGLASS = [
  [0, 0], [0.64, 0.04], [0.84, 0.16], [0.88, 0.42], [0.72, 0.7], [0.32, 0.92],
  [0.14, 1.0], [0.32, 1.08], [0.72, 1.3], [0.88, 1.58], [0.84, 1.84], [0.64, 1.96], [0, 2.0],
]
const PROF_AMPOULE = [
  [0, 0], [0.38, 0.08], [0.76, 0.3], [0.88, 0.58], [0.64, 0.86], [0.34, 1.06],
  [0.56, 1.28], [0.62, 1.54], [0.38, 1.78], [0.24, 1.96], [0.32, 2.06], [0, 2.1],
]
const PROF_BELL = [
  [0, 0], [0.28, 0.03], [0.44, 0.16], [0.48, 0.42], [0.56, 0.76], [0.76, 1.12],
  [1.0, 1.34], [0.94, 1.38], [0.68, 1.12], [0.44, 0.72], [0.32, 0.34], [0.16, 0.1], [0, 0.08],
]
const PROF_RETORT_BULB = [
  [0, 0], [0.5, 0.05], [0.88, 0.24], [1.02, 0.54], [0.94, 0.86], [0.64, 1.12], [0.3, 1.3], [0, 1.38],
]
const PROF_DROP = [
  [0, 0], [0.28, 0.18], [0.62, 0.52], [0.96, 0.95], [1.0, 1.32], [0.78, 1.66], [0.38, 1.86], [0, 1.92],
]
const PROF_CAP = [
  [0, 0], [0.92, 0.06], [1.0, 0.22], [0.88, 0.34], [0.55, 0.44], [0.24, 0.62], [0, 0.78],
]

/** Grounded root web radiating cleanly from the foot of a grounded plant. */
function drawRoots(ctx, m, H, r, foot = [0, 0, 0]) {
  const rad = Math.min(r, H * 0.085)
  const sk = {
    limbs: [{
      nodes: [
        { p: [foot[0], 0, foot[2]], r: rad, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [foot[0], H * 0.2, foot[2]], r: rad * 0.55, t: 0.2, flex: 0.06, phase: 0, len: H * 0.2, u: 1 },
      ],
      depth: 0, dir: UP,
    }],
    tips: [], height: H, length: H,
  }
  ROOTS.web(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

/** Sample interpolated point and frame along a frames() polyline at arc-length t in [0, 1]. */
function sampleFrames(fs, t) {
  let k = 0
  while (k < fs.length - 2 && fs[k + 1].t < t - 1e-6) k++
  const f0 = fs[k], f1 = fs[Math.min(fs.length - 1, k + 1)]
  const span = Math.max(1e-6, f1.t - f0.t)
  const u = clamp((t - f0.t) / span)
  const o = lerp(f0.o, f1.o, u)
  const y = norm(lerp(f0.y, f1.y, u))
  return frame(o, y, f0.x)
}

/**
 * Zero-tear grounded structural stem/trunk tube:
 * Writes per-ring `m.root(q, UP, false).bind(t * stemFlex, ph).flex(0)` so every ring sways smoothly
 * and child assemblies can match `t * stemFlex` at any attachment point with 0% drift.
 */
function drawBoundStem(ctx, m, pts, r0, r1, stemFlex, ph, opts = {}) {
  const { pal, lit } = ctx
  const fs = frames(pts)
  const style = opts.style ?? 'wood'
  const sides = opts.sides ?? ctx.sides(8)
  const flutes = opts.flutes ?? 5
  const flare = opts.flare ?? 0.35
  const facets = opts.facets ?? 0
  m.at()
  tube(m, fs, {
    sides, cap: opts.cap ?? 'round', keepRoot: true, facets,
    radius: t => mix(r0, r1, t) * (1 + flare * (1 - smooth(0, 0.22, t))),
    section: flutes ? (a, t) => 1 + (0.06 + 0.06 * (1 - t)) * Math.cos(a * flutes + t * 5) : undefined,
    paint: (t, a) => {
      const f = sampleFrames(fs, t)
      const rib = 0.5 + 0.5 * Math.cos(a * (flutes || 4) + t * 5)
      let col, soft = 0.28, gloss = 0.65, pearl = 0.14, gAmt = rib * t * 0.15 * lit, gCol = pal.glow
      if (style === 'brass') {
        col = mixc(bronzeTone(pal), brassTone(pal), 0.3 + 0.55 * t + rib * 0.15)
        soft = 0.16; gloss = 0.94; pearl = 0.42
      } else if (style === 'lead') {
        col = mixc(leadTone(pal), bronzeTone(pal), 0.2 + 0.3 * t + rib * 0.12)
        soft = 0.12; gloss = 0.82; pearl = 0.18; gAmt = 0
      } else if (style === 'bone') {
        col = mixc(pal.stemAt(0.25 + t * 0.45), boneTone(pal), 0.45 + rib * 0.25)
        soft = 0.34; gloss = 0.58; pearl = 0.12
      } else if (style === 'mercury') {
        col = mixc(leadTone(pal), mercuryTone(pal), 0.25 + 0.65 * t)
        soft = 0.08; gloss = 0.98; pearl = 0.82; gCol = pal.glow2; gAmt = smooth(0.55, 1, t) * 0.22 * lit
      } else {
        col = pal.stemAt(0.16 + t * 0.62 + rib * 0.08)
      }
      m.root(f.o, UP, false).bind(t * stemFlex, ph).flex(0).skin(soft, gloss, pearl).ink(col, 0.58 + 0.42 * t).glow(gCol, gAmt)
    },
  })
  m.at()
  return fs
}

/**
 * Open a rigid, zero-tear architectural assembly attached at frame `f` with scale `scale`.
 * Uses `part = false` (architectural glass/brass/stone/wood does not collapse in winter) and locks all internal
 * sub-parts to the exact same `(root = f.o, axis = UP, part = false, bind, flex = 0)` so internal drift is 0.00%.
 */
function beginAssembly(m, f, scale, bindFlex, ph) {
  m.at(f, scale).head(false)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
}

/** Draw a closed lathe surface (either clear glass or solid) in the current assembly coordinate space. */
function drawLathe(m, p, dir, size, profile, { sides = 12, glass = false, paint, section } = {}) {
  const f = frame(p, dir)
  const nv = profile.length - 1
  if (!glass) {
    turned(m, p, dir, size, profile, { sides, paint, section })
    return
  }
  surface(m, sides, nv, (u, v) => {
    const idx = Math.min(nv, Math.round(v * nv))
    const [r, h] = profile[idx]
    const a = u * TAU
    const k = r * size * (section ? section(a, v) : 1)
    const H = h * size
    const c = Math.cos(a) * k, s = Math.sin(a) * k
    return [
      f.o[0] + f.x[0] * c + f.z[0] * s + f.y[0] * H,
      f.o[1] + f.x[1] * c + f.z[1] * s + f.y[1] * H,
      f.o[2] + f.x[2] * c + f.z[2] * s + f.y[2] * H,
    ]
  }, {
    loop: true, glass: true,
    paint: paint ? (u, v) => paint(v, u * TAU) : undefined,
  })
}

/** Closed 4-sided rectangular beam / marimba tone bar / bracket between p0 and p1 in current assembly space. */
function drawBeam(m, p0, p1, halfW, halfH, paintFn, upHint = UP) {
  const axis = sub(p1, p0)
  const L = len(axis)
  if (L < 1e-6) return
  const fwd = mul(axis, 1 / L)
  let side = cross(fwd, upHint)
  if (len(side) < 1e-4) side = cross(fwd, [1, 0, 0])
  side = norm(side)
  const up = norm(cross(side, fwd))

  // Build watertight closed 4-sided box with intermediate length segments so touching supports see close vertices
  const corners = [
    [-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH],
  ]
  const rows = [
    { o: p0, s: 0, t: 0 },
    { o: p0, s: 1, t: 0.02 },
    { o: lerp(p0, p1, 0.25), s: 1, t: 0.25 },
    { o: lerp(p0, p1, 0.5), s: 1, t: 0.5 },
    { o: lerp(p0, p1, 0.75), s: 1, t: 0.75 },
    { o: p1, s: 1, t: 0.98 },
    { o: p1, s: 0, t: 1 },
  ]
  const nv = rows.length - 1
  surface(m, 4, nv, (u, v) => {
    const r = rows[Math.min(nv, Math.round(v * nv))]
    const c = corners[Math.round(u * 4) % 4]
    return add(r.o, add(mul(side, c[0] * r.s), mul(up, c[1] * r.s)))
  }, {
    loop: true,
    paint: (u, v) => paintFn(v, u),
  })
}

/** Closed extruded regular polygon cylinder/tier/pagoda block in current assembly space. */
function drawPolyTier(m, p, dir, radius, height, sides, { flare = 1, eave = 0, paint, thinRoof = false } = {}) {
  const prof = eave > 0
    ? [
      [0, 0], [radius * 0.72, 0.02 * height], [radius * 0.95, 0.14 * height],
      [radius * (1 + eave), 0.28 * height], [radius * (1 + eave * 0.85), 0.36 * height],
      [radius * flare, 0.75 * height], [radius * flare * 0.55, 0.96 * height], [0, height],
    ]
    : [
      [0, 0], [radius, 0.03 * height], [radius * flare, 0.96 * height], [0, height],
    ]
  const scaled = prof.map(([r, y]) => [r, y])
  turned(m, p, dir, 1, scaled, { sides, paint })
}

/** Draw an arched brass/iron wire strut between two points in the current assembly space. */
function drawStrut(m, pts, r, sides, paintFn) {
  tube(m, pts, {
    sides, cap: 'round', keepRoot: true,
    radius: () => r,
    paint: paintFn,
  })
}

// ============================================================================
// ARCHETYPE 1: ALCHEMICAL ALEMBIC & GLASS CONDENSER FLORA
// ============================================================================

function drawBoilingFlask(ctx, m, center, R, opts = {}) {
  const { pal, lit } = ctx
  const sides = ctx.k(16, 10)
  const liquidLevel = opts.liquidLevel ?? 0.52
  const elixirHue = opts.elixirHue ?? 0
  const elixirCol = elixirHue ? tune(pal.glow2, 0, 1.1, elixirHue) : pal.glow2
  const vaporCol = elixirHue ? tune(pal.glow, 0, 1.05, elixirHue * 0.5) : pal.glow

  // Internal pedicel stalk physically anchoring the glowing elixir core & bubbles to the flask bottom!
  drawStrut(m, [
    [center[0], center[1], center[2]],
    [center[0], center[1] + R * 0.45, center[2]],
    [center[0], center[1] + R * 0.95, center[2]],
  ], R * 0.065, 5, t => {
    m.skin(0.65, 0.9, 0.35).ink(mixc(pal.throat, elixirCol, t)).glow(elixirCol, (0.45 + 0.45 * t) * lit)
  })

  // Glowing liquid elixir pool inside the lower half of the round-bottom flask
  const liqProf = [
    [0, 0.08], [0.58, 0.14], [0.84, 0.32], [0.88, 0.54], [0.82, 0.54 + liquidLevel * 0.38],
    [0.52, 0.54 + liquidLevel * 0.44], [0, 0.54 + liquidLevel * 0.42],
  ]
  drawLathe(m, center, UP, R, liqProf, {
    sides: Math.max(8, sides - 2), glass: false,
    paint: v => {
      const meniscus = smooth(0.62, 0.92, v)
      m.skin(0.84, 0.96, 0.25).ink(mixc(pal.throat, elixirCol, 0.35 + v * 0.6)).glow(meniscus > 0.4 ? vaporCol : elixirCol, (0.65 + 0.35 * meniscus) * lit)
    },
  })

  // Rising glowing vapor beads bridged along the axial stalk
  for (let b = 0; b < 3; b++) {
    const by = center[1] + R * (0.9 + b * 0.22)
    drawLathe(m, [center[0], by - R * 0.09, center[2]], UP, R * (0.13 - b * 0.025), PROFILES.ball, {
      sides: 6,
      paint: v => m.skin(0.86, 0.96, 0.4).ink(pal.tip).glow(vaporCol, (0.7 + 0.3 * v) * lit),
    })
  }

  // Brass cradle collar at base & neck ring
  drawLathe(m, [center[0], center[1], center[2]], UP, R * 0.55, [
    [0, 0], [0.82, 0.06], [0.98, 0.24], [0.88, 0.42], [0, 0.44],
  ], {
    sides: Math.max(8, sides - 2),
    paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
  })
  drawLathe(m, [center[0], center[1] + R * 1.48, center[2]], UP, R * 0.34, [
    [0, 0], [0.95, 0.08], [1.05, 0.28], [0.95, 0.48], [0, 0.52],
  ], {
    sides: Math.max(8, sides - 2),
    paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), 0.3 + v * 0.6)).glow(pal.glow2, v * 0.2 * lit),
  })

  // Outer translucent round-bottom glass boiling flask
  drawLathe(m, center, UP, R, PROF_FLASK, {
    sides, glass: true,
    paint: (v, a) => {
      const seam = Math.pow(Math.abs(Math.cos(a * 2)), 10) * 0.22
      const rimGlow = (smooth(0.78, 1, v) * 0.35 + seam) * lit
      m.skin(0.88, 0.99, 0.52).ink(mixc(glassTone(pal), pal.rim, 0.35 + v * 0.45), 0.85).glow(vaporCol, 0.14 * lit + rimGlow)
    },
  })
}

function buildAlchemical(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'alembic'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.24

  drawRoots(ctx, m, H, H * 0.085)

  // -------------------------------------------------------------------------
  // 1a. ALEMBIC: Tripod-rooted curved brass stalk + boiling flask + goose-neck helm & dripping collector
  // -------------------------------------------------------------------------
  if (variant === 'alembic') {
    const leanA = rng.range(0, TAU)
    const lean = H * 0.12
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [Math.cos(leanA) * lean * 0.35, hTot * 0.14, Math.sin(leanA) * lean * 0.35],
      [Math.cos(leanA) * lean * 0.75, hTot * 0.28, Math.sin(leanA) * lean * 0.75],
      [Math.cos(leanA) * lean * 0.45, hTot * 0.42, Math.sin(leanA) * lean * 0.45],
    ], 10)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.055, H * 0.032, stemFlex, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.23 * tipS

    // Entire boiling flask + goose-neck alembic helm + side drip chalice inside ONE rigid assembly
    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex, 0)
    drawBoilingFlask(ctx, m, [0, 0, 0], R, { liquidLevel: 0.62 })

    // Brass alembic dome cap atop the flask neck
    const helmY = R * 1.9
    drawLathe(m, [0, helmY - R * 0.05, 0], UP, R * 0.42, [
      [0, 0], [0.72, 0.1], [1.0, 0.42], [0.92, 0.78], [0.46, 1.04], [0, 1.12],
    ], {
      sides: ctx.k(14, 8),
      paint: v => m.skin(0.22, 0.95, 0.48).ink(mixc(bronzeTone(pal), brassTone(pal), 0.25 + v * 0.65)).glow(pal.glow, v * 0.18 * lit),
    })

    // Sweeping goose-neck distillation tube arching outward & down into a glowing collector spout
    const neckPts = curve([
      [0, helmY + R * 0.32, 0],
      [R * 0.25, helmY + R * 0.72, 0],
      [R * 0.92, helmY + R * 0.76, 0],
      [R * 1.48, helmY + R * 0.22, 0],
      [R * 1.72, helmY - R * 0.62, 0],
    ], 14)
    tube(m, neckPts, {
      sides: ctx.sides(8), cap: 'round', keepRoot: true,
      radius: t => R * mix(0.16, 0.055, t),
      paint: t => m.skin(0.84, 0.98, 0.5).ink(mixc(brassTone(pal), glassTone(pal), smooth(0.15, 0.55, t))).glow(pal.glow2, (0.28 + 0.55 * t) * lit),
    })

    // Luminous condensed elixir drop hanging at the spout tip + brass support brace from flask collar to lower collector
    const spoutTip = neckPts[neckPts.length - 1]
    drawLathe(m, spoutTip, DOWN, R * 0.16, PROF_DROP, {
      sides: 8,
      paint: v => m.skin(0.86, 0.99, 0.55).ink(mixc(pal.tip, pal.glow2, v)).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    // Receiver cup braced rigidly back to the flask base collar
    const cupPos = [spoutTip[0], spoutTip[1] - R * 0.52, spoutTip[2]]
    const bracePts = curve([
      [0, R * 0.12, 0],
      [R * 0.65, R * 0.02, 0],
      [R * 1.3, cupPos[1] - R * 0.12, 0],
      [cupPos[0], cupPos[1], cupPos[2]],
    ], 10)
    drawStrut(m, bracePts, R * 0.048, 6, t => m.skin(0.18, 0.94, 0.4).ink(mixc(bronzeTone(pal), brassTone(pal), t)).glow(pal.glow, 0))
    // Glowing liquid thread connecting spout drop directly into the receiver cup (0 floating!)
    drawStrut(m, [spoutTip, [cupPos[0], cupPos[1] + R * 0.18, cupPos[2]]], R * 0.028, 5, t => {
      m.skin(0.88, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, 0.92 * lit)
    })
    drawLathe(m, cupPos, UP, R * 0.34, [
      [0, 0], [0.46, 0.08], [0.85, 0.38], [1.0, 0.78], [0.82, 0.84], [0.45, 0.5], [0, 0.42],
    ], {
      sides: 10,
      paint: v => m.skin(0.24, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow2, smooth(0.45, 0.9, v) * 0.55 * lit),
    })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 1b. CONDENSER: Tall Graham spiral cooling coil inside a clear glass condenser jacket!
  // -------------------------------------------------------------------------
  if (variant === 'condenser') {
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.02, hTot * 0.09, -H * 0.01],
      [0, hTot * 0.19, 0],
    ], 6)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.072, H * 0.048, stemFlex * 0.8, 0, { style: 'brass', flutes: 6 })
    const baseF = fs[fs.length - 1]
    const R = H * 0.16 * tipS
    const colH = hTot * 0.64

    beginAssembly(m, frame(baseF.o, UP, baseF.x), 1, stemFlex * 0.8, 0)

    // Base boiler bulb
    drawBoilingFlask(ctx, m, [0, 0, 0], R * 0.82, { liquidLevel: 0.7 })

    // Inner helical Graham-condenser glass coil winding 6 tight turns from boiler neck to apex!
    const y0 = R * 1.35, y1 = y0 + colH
    const turns = spec.turns ?? 6
    const nCoil = ctx.k(68, 42)
    const coilPts = []
    for (let i = 0; i <= nCoil; i++) {
      const t = i / nCoil
      const a = t * turns * TAU
      const env = smooth(0, 0.08, t) * (1 - smooth(0.92, 1, t))
      const cr = R * 0.56 * env
      coilPts.push([Math.cos(a) * cr, mix(y0, y1, t), Math.sin(a) * cr])
    }
    tube(m, coilPts, {
      sides: ctx.sides(6), cap: 'round', keepRoot: true,
      radius: () => R * 0.125,
      paint: t => {
        const col = mixc(pal.glow2, pal.glow, t)
        m.skin(0.84, 0.98, 0.45).ink(mixc(pal.tip, col, 0.6)).glow(col, (0.58 + 0.38 * Math.sin(t * Math.PI)) * lit)
      },
    })

    // Brass condenser end-collars + 3 vertical brass tie-rods framing the outer glass jacket
    for (const cy of [y0 + R * 0.06, y1 - R * 0.08]) {
      drawLathe(m, [0, cy - R * 0.12, 0], UP, R * 0.96, [
        [0, 0], [0.96, 0.06], [1.04, 0.24], [0.96, 0.42], [0, 0.46],
      ], {
        sides: 12,
        paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), 0.3 + v * 0.6)).glow(pal.glow, 0),
      })
    }
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.4
      const rx = Math.cos(a) * R * 0.94, rz = Math.sin(a) * R * 0.94
      drawStrut(m, [[rx, y0, rz], [rx, y1, rz]], R * 0.055, 5, t => {
        m.skin(0.18, 0.92, 0.38).ink(mixc(bronzeTone(pal), brassTone(pal), 0.3 + 0.5 * t)).glow(pal.glow, 0)
      })
    }

    // Side coolant inlet/outlet glass nozzles connecting back into the brass collars
    for (const [sideSign, ny] of [[1, y0 + colH * 0.22], [-1, y0 + colH * 0.78]]) {
      const nPts = curve([
        [0, ny, 0],
        [sideSign * R * 0.95, ny, 0],
        [sideSign * R * 1.48, ny + sideSign * R * 0.18, 0],
        [sideSign * R * 1.65, ny - R * 0.38, 0],
      ], 8)
      tube(m, nPts, {
        sides: 6, cap: 'round', keepRoot: true,
        radius: t => R * mix(0.13, 0.075, t),
        paint: t => m.skin(0.82, 0.96, 0.48).ink(mixc(brassTone(pal), glassTone(pal), t)).glow(pal.glow, (0.2 + 0.5 * t) * lit),
      })
    }

    // Clear cylindrical outer glass condenser jacket enclosing the glowing spiral coil
    const jacketProf = [
      [0, 0], [0.76, 0.02], [0.88, 0.06], [0.88, 0.94], [0.76, 0.98], [0, 1.0],
    ]
    drawLathe(m, [0, y0, 0], UP, 1, jacketProf.map(([r, y]) => [r * R, y * colH]), {
      sides: ctx.k(16, 10), glass: true,
      paint: (v, a) => {
        const glint = Math.pow(Math.abs(Math.cos(a * 2 + v * 3)), 10) * 0.28
        m.skin(0.9, 0.99, 0.55).ink(mixc(glassTone(pal), pal.rim, 0.5), 0.88).glow(pal.glow, (0.12 + glint) * lit)
      },
    })

    // Glowing reflux orb finial crowning the top
    drawLathe(m, [0, y1 - R * 0.04, 0], UP, R * 0.48, PROFILES.ball, {
      sides: 10,
      paint: v => m.skin(0.84, 0.98, 0.45).ink(mixc(pal.disc, pal.tip, v)).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 1c. RETORT: Bouquet of 2-3 leaning swan-neck distillation retorts pouring into catch chalices
  // -------------------------------------------------------------------------
  if (variant === 'retort') {
    const count = spec.count ?? 3
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rng.range(-0.18, 0.18)
      const sc = mix(0.82, 1.08, i === 0 ? 1 : i / count)
      const hI = hTot * mix(0.45, 0.62, i === 0 ? 1 : (count - i) / count)
      const reach = H * 0.16 * (i === 0 ? 0.55 : 1.05)
      const ph = i * 0.27
      const pts = curve([
        [0, -H * 0.01, 0],
        [Math.cos(a) * reach * 0.4, hI * 0.38, Math.sin(a) * reach * 0.4],
        [Math.cos(a) * reach * 0.9, hI * 0.78, Math.sin(a) * reach * 0.9],
        [Math.cos(a) * reach, hI, Math.sin(a) * reach],
      ], 9)
      const fs = drawBoundStem(ctx, m, pts, H * 0.046 * sc, H * 0.028 * sc, stemFlex, ph, { style: 'lead', flutes: 5 })
      const topF = fs[fs.length - 1]
      const R = H * 0.175 * tipS * sc

      beginAssembly(m, frame(topF.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, stemFlex, ph)

      // Brass cradle cup & tilted glass retort bulb
      drawLathe(m, [0, -R * 0.06, 0], UP, R * 0.62, [
        [0, 0], [0.88, 0.1], [1.0, 0.32], [0.85, 0.5], [0, 0.48],
      ], {
        sides: 10,
        paint: v => m.skin(0.2, 0.94, 0.42).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
      })

      // Glowing elixir heart bridged to the cradle base
      drawStrut(m, [[0, 0, 0], [0, R * 0.72, 0]], R * 0.08, 5, t => {
        m.skin(0.82, 0.95, 0.3).ink(pal.glow2).glow(pal.glow2, (0.6 + 0.4 * t) * lit)
      })
      drawLathe(m, [0, R * 0.1, 0], UP, R * 0.72, [
        [0, 0], [0.76, 0.16], [0.96, 0.46], [0.84, 0.76], [0.42, 0.92], [0, 0.94],
      ], {
        sides: 10,
        paint: v => {
          const eCol = tune(pal.glow2, 0, 1.05, i * 42)
          m.skin(0.84, 0.96, 0.25).ink(mixc(pal.throat, eCol, 0.4 + v * 0.55)).glow(eCol, (0.72 + 0.28 * v) * lit)
        },
      })

      // Outer translucent retort bulb
      drawLathe(m, [0, 0, 0], UP, R, PROF_RETORT_BULB, {
        sides: ctx.k(14, 9), glass: true,
        paint: v => m.skin(0.88, 0.99, 0.5).ink(mixc(glassTone(pal), pal.rim, 0.4 + v * 0.45), 0.86).glow(pal.glow, (0.14 + 0.22 * v) * lit),
      })

      // Sweeping elongated tapered swan-neck curving outward and downward along +X
      const swanPts = curve([
        [0, R * 1.18, 0],
        [R * 0.32, R * 1.46, 0],
        [R * 0.92, R * 1.32, 0],
        [R * 1.42, R * 0.68, 0],
        [R * 1.66, -R * 0.28, 0],
      ], 12)
      tube(m, swanPts, {
        sides: ctx.sides(7), cap: 'round', keepRoot: true,
        radius: t => R * mix(0.28, 0.055, Math.pow(t, 0.75)),
        paint: t => m.skin(0.86, 0.98, 0.5).ink(mixc(glassTone(pal), pal.tip, t * 0.6)).glow(pal.glow2, (0.2 + 0.65 * t) * lit),
      })

      // Glowing droplet hanging from the swan tip
      drawLathe(m, swanPts[swanPts.length - 1], DOWN, R * 0.16, PROF_DROP, {
        sides: 7,
        paint: v => m.skin(0.86, 0.98, 0.55).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * v) * lit),
      })
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 1d. MERCURY: Branching obsidian-brass candelabra holding mirror-chrome quicksilver droplet fruits
  // -------------------------------------------------------------------------
  if (variant === 'mercury') {
    const branches = spec.branches ?? 5
    // Central trunk rising to an ornate crucible crown
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.02, hTot * 0.22, 0],
      [-H * 0.015, hTot * 0.45, H * 0.015],
      [0, hTot * 0.62, 0],
    ], 10)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.058, H * 0.032, stemFlex, 0, { style: 'mercury', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.18 * tipS

    // Crown crucible + bulging liquid-mercury chrome orb + pinched drip-beads
    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex, 0)
    drawLathe(m, [0, -R * 0.08, 0], UP, R * 0.82, [
      [0, 0], [0.42, 0.08], [0.95, 0.36], [1.08, 0.68], [0.9, 0.74], [0.48, 0.46], [0, 0.38],
    ], {
      sides: 12,
      paint: v => m.skin(0.18, 0.94, 0.45).ink(mixc(leadTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
    })
    // Gleaming liquid-mercury quicksilver dome & rising pinched chrome tower
    drawLathe(m, [0, R * 0.24, 0], UP, R * 0.85, [
      [0, 0], [0.85, 0.12], [1.02, 0.45], [0.86, 0.82], [0.36, 1.06],
      [0.16, 1.24], [0.48, 1.48], [0.56, 1.74], [0.36, 1.96], [0, 2.04],
    ], {
      sides: ctx.k(16, 10),
      paint: v => {
        const ring = Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 8)
        m.skin(0.06, 1.0, 0.94).ink(mixc(mercuryTone(pal), pal.tip, ring * 0.45)).glow(pal.glow2, (0.14 + ring * 0.55) * lit)
      },
    })
    m.at()

    // Branching crucible arms with hanging & perched mercury-chrome fruit drops
    for (let i = 0; i < branches; i++) {
      const tAttach = mix(0.32, 0.78, i / Math.max(1, branches - 1))
      const a = i * GOLDEN + rng.range(-0.15, 0.15)
      const pf = sampleFrames(fs, tAttach)
      const armL = H * mix(0.24, 0.38, 1 - tAttach * 0.5)
      const armH = H * mix(0.14, 0.24, (i % 2) * 0.6 + 0.2)
      const bFlex = tAttach * stemFlex
      const ph = i * 0.19

      beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, bFlex, ph)
      const armPts = curve([
        [0, 0, 0],
        [armL * 0.45, armH * 0.55, 0],
        [armL * 0.88, armH * 0.92, 0],
        [armL, armH, 0],
      ], 8)
      tube(m, armPts, {
        sides: 6, cap: 'round', keepRoot: true,
        radius: t => H * mix(0.024, 0.012, t),
        paint: t => m.skin(0.16, 0.94, 0.55).ink(mixc(leadTone(pal), brassTone(pal), 0.25 + 0.65 * t)).glow(pal.glow, 0),
      })
      const tip = armPts[armPts.length - 1]
      const dR = R * mix(0.45, 0.68, (i % 3) * 0.45)
      // Brass collar saucer
      drawLathe(m, [tip[0], tip[1] - dR * 0.14, tip[2]], UP, dR * 0.72, [
        [0, 0], [0.9, 0.16], [1.0, 0.36], [0.65, 0.42], [0, 0.32],
      ], {
        sides: 8,
        paint: v => m.skin(0.2, 0.94, 0.42).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
      })
      // Perched + dripping chrome mercury teardrop fruits
      drawLathe(m, [tip[0], tip[1] + dR * 0.08, tip[2]], UP, dR * 0.78, PROFILES.ball, {
        sides: 10,
        paint: v => m.skin(0.06, 1.0, 0.95).ink(mercuryTone(pal)).glow(pal.glow2, (0.12 + smooth(0.6, 1, v) * 0.45) * lit),
      })
      drawLathe(m, [tip[0], tip[1] - dR * 0.08, tip[2]], DOWN, dR * 0.68, PROF_DROP, {
        sides: 8,
        paint: v => m.skin(0.06, 1.0, 0.95).ink(mixc(mercuryTone(pal), pal.tip, v * 0.5)).glow(pal.glow, (0.1 + 0.5 * v) * lit),
      })
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 1e. SIPHON: Twin-chambered alchemical siphon apparatus joined by a high looping U-bend & pressure coil
  // -------------------------------------------------------------------------
  const stemPts = curve([
    [0, -H * 0.01, 0],
    [0, hTot * 0.08, 0],
    [0, hTot * 0.16, 0],
  ], 5)
  const fs = drawBoundStem(ctx, m, stemPts, H * 0.065, H * 0.048, stemFlex * 0.75, 0, { style: 'brass', flutes: 6 })
  const baseF = fs[fs.length - 1]
  const R = H * 0.2 * tipS

  beginAssembly(m, frame(baseF.o, UP, baseF.x), 1, stemFlex * 0.75, 0)

  // Sturdy horizontal brass cross-cradle supporting both chambers at staggered heights
  const leftPos = [-R * 1.15, R * 0.15, 0]
  const rightPos = [R * 1.12, R * 0.95, 0]
  drawStrut(m, curve([[0, 0, 0], [-R * 0.65, R * 0.06, 0], leftPos], 7), R * 0.11, 6, t => {
    m.skin(0.18, 0.94, 0.44).ink(mixc(bronzeTone(pal), brassTone(pal), t)).glow(pal.glow, 0)
  })
  drawStrut(m, curve([[0, 0, 0], [R * 0.55, R * 0.25, 0], [R * 0.92, R * 0.62, 0], rightPos], 8), R * 0.11, 6, t => {
    m.skin(0.18, 0.94, 0.44).ink(mixc(bronzeTone(pal), brassTone(pal), t)).glow(pal.glow, 0)
  })

  // Lower boiling chamber (warm glow) & higher condensation chamber (shifted jewel hue)
  drawBoilingFlask(ctx, m, leftPos, R * 0.96, { liquidLevel: 0.74, elixirHue: 0 })
  drawBoilingFlask(ctx, m, rightPos, R * 0.78, { liquidLevel: 0.48, elixirHue: 135 })

  // High arched glass U-bend siphon connecting left flask neck up and over into right flask neck
  const siphonPts = curve([
    [leftPos[0], leftPos[1] + R * 1.72, 0],
    [leftPos[0] - R * 0.12, leftPos[1] + R * 2.55, 0],
    [0, rightPos[1] + R * 2.35, 0],
    [rightPos[0] + R * 0.08, rightPos[1] + R * 2.1, 0],
    [rightPos[0], rightPos[1] + R * 1.44, 0],
  ], 16)
  tube(m, siphonPts, {
    sides: ctx.sides(7), cap: 'round', keepRoot: true,
    radius: () => R * 0.12,
    paint: t => {
      const flowCol = mixc(pal.glow2, tune(pal.glow2, 0, 1.05, 135), t)
      m.skin(0.86, 0.98, 0.5).ink(mixc(glassTone(pal), flowCol, 0.5)).glow(flowCol, (0.45 + 0.4 * Math.sin(t * Math.PI)) * lit)
    },
  })

  // Secondary helical vapor-equalizer bridge connecting mid-chambers
  const eqPts = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const p = lerp([leftPos[0] + R * 0.45, leftPos[1] + R * 0.72, 0], [rightPos[0] - R * 0.35, rightPos[1] + R * 0.55, 0], t)
    const env = Math.sin(t * Math.PI)
    const a = t * 3 * TAU
    eqPts.push([p[0], p[1] + Math.sin(a) * R * 0.22 * env, Math.cos(a) * R * 0.22 * env])
  }
  tube(m, eqPts, {
    sides: 5, cap: 'round', keepRoot: true,
    radius: () => R * 0.055,
    paint: t => m.skin(0.24, 0.96, 0.45).ink(brassTone(pal)).glow(pal.glow, Math.sin(t * Math.PI) * 0.5 * lit),
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 2: BRASS-HORN, MARIMBA & PIPE-ORGAN FLORA
// ============================================================================

function drawFrenchHornAssembly(ctx, m, R, coils = 1.85) {
  const { pal, lit } = ctx
  const nCoil = ctx.k(42, 26)
  const hornPts = []
  // Lead-in straight section from [0, 0, 0] smoothly entering the vertical circular coil loop
  for (let i = 0; i <= nCoil; i++) {
    const t = i / nCoil
    if (t < 0.14) {
      const u = t / 0.14
      hornPts.push([0, u * R * 0.72, 0])
    } else {
      const u = (t - 0.14) / 0.86
      const a = -Math.PI * 0.5 + u * coils * TAU
      const coilR = R * mix(0.68, 0.94, u * 0.75)
      const zShift = mix(-0.16, 0.28, u) * R
      const cx = R * 0.18 + Math.cos(a) * coilR
      const cy = R * 1.42 + Math.sin(a) * coilR
      hornPts.push([cx, cy, zShift])
    }
  }
  // Extend the final tangent smoothly into the wide flaring exponential brass bell!
  const fs = frames(hornPts)
  const endF = fs[fs.length - 1]
  const bellStart = endF.o
  const bellDir = norm(add(endF.y, mul([0.35, 0.25, 0.3], 0.45)))

  tube(m, fs, {
    sides: ctx.sides(8), cap: 'round', keepRoot: true,
    radius: t => R * mix(0.085, 0.24, Math.pow(t, 1.7)),
    paint: (t, a) => {
      const sheen = 0.5 + 0.5 * Math.cos(a * 2 + t * 8)
      m.skin(0.16, 0.97, 0.48).ink(mixc(bronzeTone(pal), brassTone(pal), 0.35 + 0.5 * t + sheen * 0.15), 0.7 + 0.3 * t).glow(pal.glow2, smooth(0.75, 1, t) * 0.38 * lit)
    },
  })

  // Exponentially flaring brass bell with recessed glowing resonant throat!
  const bellProf = [
    [0, 0], [0.24, 0.02], [0.29, 0.22], [0.42, 0.48], [0.68, 0.74], [1.02, 0.96],
    [1.12, 1.04], [1.04, 1.07], [0.76, 0.86], [0.44, 0.56], [0.22, 0.24], [0, 0.16],
  ]
  drawLathe(m, mad(bellStart, bellDir, -R * 0.05), bellDir, R * 0.92, bellProf, {
    sides: ctx.k(16, 10),
    paint: v => {
      const inside = smooth(0.55, 0.95, v)
      const col = inside > 0.2 ? mixc(brassTone(pal), pal.glow2, inside * 0.8) : mixc(bronzeTone(pal), brassTone(pal), 0.45 + v * 0.55)
      m.skin(0.18 + inside * 0.55, 0.97, 0.48).ink(col, 0.65 + 0.35 * (1 - inside * 0.3)).glow(pal.glow2, inside * 0.92 * lit)
    },
  })

  // Three brass rotary-valve spore-keys mounted on cross-braces inside the horn coil
  const center = [R * 0.18, R * 1.42, 0]
  for (let k = 0; k < 3; k++) {
    const offX = (k - 1) * R * 0.24
    const pA = [center[0] + offX, center[1] - R * 0.72, 0]
    const pB = [center[0] + offX, center[1] + R * 0.76, 0]
    drawStrut(m, [pA, pB], R * 0.045, 5, t => m.skin(0.18, 0.95, 0.42).ink(bronzeTone(pal)).glow(pal.glow, 0))
    drawLathe(m, [center[0] + offX, center[1] - R * 0.08, 0], [0, 0, 1], R * 0.14, [
      [0, -0.4], [0.88, -0.35], [1.0, 0.35], [0.78, 0.62], [0, 0.68],
    ], {
      sides: 8,
      paint: v => m.skin(0.24, 0.96, 0.5).ink(mixc(brassTone(pal), pal.tip, v * 0.5)).glow(pal.glow, smooth(0.5, 1, v) * 0.72 * lit),
    })
  }
}

function buildMusical(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'frenchhorn'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.22

  drawRoots(ctx, m, H, H * 0.09)

  // -------------------------------------------------------------------------
  // 2a. FRENCH HORN: Coiled brass French-horn spiral bells & rotary-valve keys
  // -------------------------------------------------------------------------
  if (variant === 'frenchhorn') {
    const horns = spec.horns ?? 2
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.03, hTot * 0.18, 0],
      [-H * 0.02, hTot * 0.34, H * 0.02],
    ], 8)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.062, H * 0.038, stemFlex, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.25 * tipS

    // Primary hero French horn
    beginAssembly(m, frame(topF.o, UP, [1, 0, 0]), 1, stemFlex, 0)
    drawFrenchHornAssembly(ctx, m, R, 1.85)
    m.at()

    // Secondary harmony horn branching from mid-stem (matches main trunk phase 0 for zero restless drift!)
    if (horns > 1) {
      const pf = sampleFrames(fs, 0.58)
      const a = rng.range(2.2, 3.8)
      const hFlex = 0.58 * stemFlex
      beginAssembly(m, frame(pf.o, norm([Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5]), [Math.cos(a), 0, Math.sin(a)]), 1, hFlex, 0)
      drawFrenchHornAssembly(ctx, m, R * 0.64, 1.6)
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 2b. PIPE ORGAN: Cathedral cluster of tiered basalt & brass organ pipes with glowing reed vents
  // -------------------------------------------------------------------------
  if (variant === 'pipeorgan') {
    const pipes = spec.pipes ?? 11
    const baseH = hTot * 0.14
    const rackW = H * 0.34 * tipS

    // Sculpted windchest pedestal grounded solidly below y = 0 (part = false, root at origin)
    m.at()
    const chestProf = [
      [0, -H * 0.01], [rackW * 1.12, 0.01 * H], [rackW * 1.06, baseH * 0.55],
      [rackW * 1.18, baseH * 0.92], [rackW * 1.02, baseH * 1.05], [0, baseH * 1.06],
    ]
    turned(m, [0, 0, 0], UP, 1, chestProf, {
      sides: 8,
      section: a => 0.82 + 0.18 * Math.cos(a * 4),
      paint: v => {
        const y = v * baseH
        m.root([0, y, 0], UP, false).bind((y / hTot) * stemFlex * 0.6, 0).flex(0)
          .skin(0.24, 0.74, 0.14).ink(mixc(leadTone(pal), bronzeTone(pal), v * 0.7), 0.65 + 0.35 * v).glow(pal.glow, smooth(0.7, 1, v) * 0.18 * lit)
      },
    })

    // Arranging pipes in a dramatic cathedral symmetric V-arch / amphitheater semicircle!
    // All pipes rise as grounded-pedestal stem tubes sharing the exact same per-height sway bind(y/hTot * flex, 0)!
    const half = Math.floor(pipes / 2)
    const pipeRBase = clamp(rackW * 0.15, H * 0.025, H * 0.068)
    for (let i = 0; i < pipes; i++) {
      const rank = i - half // -half .. +half
      const normRank = half ? Math.abs(rank) / half : 0
      // Cathedral facade profile: tall flanking towers + central choir spire + dipping valley ranks
      const facade = i === half ? 1.0 : mix(0.46, 0.88, Math.pow(normRank, 0.75))
      const pH = hTot * mix(0.38, 0.92, facade)
      const pR = pipeRBase * mix(0.68, 1.18, facade)
      const arcA = (rank / Math.max(1, half)) * 1.25
      const ringR = rackW * mix(0.32, 0.88, Math.pow(normRank, 0.65))
      const px = i === half ? 0 : Math.sin(arcA) * ringR
      const pz = i === half ? -rackW * 0.18 : (Math.cos(arcA) - 0.55) * rackW * 0.55

      const yStart = baseH * 0.86
      const yEnd = yStart + pH
      const nSeg = 8
      const pPts = []
      for (let j = 0; j <= nSeg; j++) pPts.push([px, mix(yStart, yEnd, j / nSeg), pz])

      const isBrass = i % 2 === 0
      const pipeFs = frames(pPts)
      m.at()
      tube(m, pipeFs, {
        sides: 6, facets: 6, cap: 'point', keepRoot: true,
        radius: t => pR * (t < 0.08 ? mix(0.75, 1.0, t / 0.08) : t > 0.9 ? mix(1.0, 1.16, (t - 0.9) / 0.1) : 1.0),
        paint: (t, a) => {
          const y = mix(yStart, yEnd, t)
          const yNorm = clamp(y / hTot)
          // Glowing acoustic labium reed-mouth band around t = 0.22..0.34 facing +Z!
          const mouthY = Math.abs(t - 0.28) < 0.075
          const mouthFront = Math.sin(a) > 0.15
          const isReed = mouthY && mouthFront
          const baseCol = isBrass ? mixc(bronzeTone(pal), brassTone(pal), 0.35 + 0.5 * t) : mixc(leadTone(pal), pal.stemAt(0.25 + t * 0.55), 0.55)
          const col = isReed ? pal.glow2 : baseCol
          const gAmt = isReed ? 0.95 * lit : (smooth(0.84, 1, t) * 0.42 + (mouthY ? 0.25 : 0)) * lit
          m.root([0, y, 0], UP, false).bind(yNorm * stemFlex * 0.6, 0).flex(0)
            .skin(isReed ? 0.85 : 0.18, isBrass ? 0.94 : 0.78, isBrass ? 0.45 : 0.18)
            .ink(col, 0.68 + 0.32 * t)
            .glow(isReed || isBrass ? pal.glow2 : pal.glow, gAmt)
        },
      })

      // Carved brass collar lip framing each pipe's glowing reed mouth (shares exact pipe root & sway!)
      const yMouth = mix(yStart, yEnd, 0.28)
      const mNorm = clamp(yMouth / hTot)
      m.at(frame([px, yMouth, pz], UP), 1).head(false)
      m.r = [0, yMouth, 0, 0, 1, 0]; m.part = 0; m.held = true
      m.bind(mNorm * stemFlex * 0.6, 0).flex(0)
      drawLathe(m, [0, -pR * 0.35, 0], UP, pR * 1.18, [
        [0, 0], [0.95, 0.05], [1.08, 0.28], [0.95, 0.52], [0, 0.56],
      ], {
        sides: 6,
        paint: v => m.skin(0.18, 0.96, 0.48).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow2, (0.35 + 0.45 * Math.sin(v * Math.PI)) * lit),
      })
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 2c. MARIMBA: Arching twin resonance rails carrying graduated rosewood tone-bars & hanging brass resonators
  // -------------------------------------------------------------------------
  if (variant === 'marimba') {
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [0, hTot * 0.16, 0],
      [0, hTot * 0.32, 0],
    ], 7)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.068, H * 0.044, stemFlex * 0.85, 0, { style: 'wood', flutes: 5 })
    const topF = fs[fs.length - 1]
    const nFronds = spec.fronds ?? 2
    const nBars = spec.bars ?? 11

    for (let fIdx = 0; fIdx < nFronds; fIdx++) {
      const yaw = (fIdx / nFronds) * TAU + (nFronds === 2 ? 0.35 : 0)
      const sc = fIdx === 0 ? 1.0 : 0.78
      const frondL = H * 0.66 * tipS * sc
      const ph = fIdx * 0.25

      beginAssembly(m, frame(topF.o, UP, [Math.cos(yaw), 0, Math.sin(yaw)]), 1, stemFlex * 0.85, ph)

      // Twin gracefully arching rail spines curving outward along +X and rising gently
      const railL = [], railR = []
      const nRail = 12
      for (let i = 0; i <= nRail; i++) {
        const t = i / nRail
        const x = t * frondL
        const y = Math.sin(t * Math.PI * 0.72) * frondL * 0.52 + t * frondL * 0.14
        const halfSpan = H * mix(0.085, 0.036, t) * sc
        railL.push([x, y, -halfSpan])
        railR.push([x, y, halfSpan])
      }
      // Join both rails back to the central stem origin [0, 0, 0]
      railL[0] = [0, 0, 0]
      railR[0] = [0, 0, 0]

      for (const rail of [railL, railR]) {
        tube(m, rail, {
          sides: 6, cap: 'round', keepRoot: true,
          radius: t => H * mix(0.026, 0.012, t) * sc,
          paint: t => m.skin(0.24, 0.78, 0.18).ink(pal.stemAt(0.22 + t * 0.55)).glow(pal.glow, 0),
        })
      }

      // Graduated chromatic marimba tone-bars bridged across the twin rails + tubular brass resonators hanging beneath!
      const fsL = frames(railL), fsR = frames(railR)
      for (let b = 0; b < nBars; b++) {
        const t = mix(0.14, 0.94, b / Math.max(1, nBars - 1))
        const pL = sampleFrames(fsL, t).o
        const pR = sampleFrames(fsR, t).o
        const mid = lerp(pL, pR, 0.5)
        const barHalfLen = H * mix(0.21, 0.075, b / Math.max(1, nBars - 1)) * tipS * sc
        const barW = H * mix(0.022, 0.013, t) * sc
        const barH = H * 0.014 * sc
        const p0 = [mid[0], mid[1] + barH * 0.35, -barHalfLen]
        const p1 = [mid[0], mid[1] + barH * 0.35, barHalfLen]
        const barHue = (b / nBars) * 48 - 20
        const barCol = tune(pal.discAt(0.25 + (b / nBars) * 0.65), 0, 1.05, barHue)

        drawBeam(m, p0, p1, barW, barH, (v, u) => {
          const edge = Math.abs(v - 0.5) * 2
          m.skin(0.32, 0.88, 0.25).ink(mixc(barCol, pal.tip, edge * 0.35)).glow(pal.glow2, (0.18 + 0.52 * smooth(0.5, 1, edge)) * lit)
        })

        // Hanging cylindrical brass resonator tube directly beneath every tone bar (longer on bass bars!)
        const resL = H * mix(0.26, 0.075, b / Math.max(1, nBars - 1)) * sc
        const resR = H * mix(0.02, 0.012, t) * sc
        const resPts = []
        for (let k = 0; k <= 5; k++) resPts.push([mid[0], mix(mid[1] + barH * 0.35, mid[1] - resL, k / 5), 0])
        tube(m, resPts, {
          sides: 6, cap: 'round', keepRoot: true,
          radius: () => resR,
          paint: q => m.skin(0.16, 0.96, 0.48).ink(mixc(bronzeTone(pal), brassTone(pal), 0.35 + q * 0.55)).glow(pal.glow, smooth(0.65, 1, q) * 0.45 * lit),
        })
      }

      // Glowing bioluminescent mallet-bud finial at the tip of the marimba frond
      const tipMid = lerp(railL[railL.length - 1], railR[railR.length - 1], 0.5)
      drawStrut(m, [railL[railL.length - 1], tipMid, railR[railR.length - 1]], H * 0.012 * sc, 5, () => {
        m.skin(0.22, 0.9, 0.35).ink(brassTone(pal)).glow(pal.glow, 0)
      })
      drawLathe(m, tipMid, UP, H * 0.048 * sc, PROFILES.ball, {
        sides: 8,
        paint: v => m.skin(0.84, 0.96, 0.4).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
      })
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 2d. LYRE HARP: Symmetrical twin-horned acoustic lyre frame with taut luminous harp strings
  // -------------------------------------------------------------------------
  if (variant === 'lyre') {
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [0, hTot * 0.12, 0],
      [0, hTot * 0.24, 0],
    ], 6)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.068, H * 0.048, stemFlex * 0.8, 0, { style: 'bone', flutes: 6 })
    const topF = fs[fs.length - 1]
    const lyreH = hTot * 0.68
    const lyreW = H * 0.34 * tipS

    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex * 0.8, 0)

    // Sculpted gourd-like acoustic soundbox at the base of the lyre
    drawLathe(m, [0, -H * 0.02, 0], UP, H * 0.16 * tipS, [
      [0, 0], [0.62, 0.1], [1.18, 0.42], [1.26, 0.82], [0.96, 1.18], [0.46, 1.38], [0, 1.44],
    ], {
      sides: 12,
      section: a => 0.72 + 0.32 * Math.abs(Math.cos(a)), // flattened front-to-back soundbox
      paint: v => {
        const ring = smooth(0.35, 0.65, v) * (1 - smooth(0.65, 0.9, v))
        m.skin(0.32, 0.82, 0.28).ink(mixc(pal.stemAt(0.28 + v * 0.5), brassTone(pal), 0.35)).glow(pal.glow2, ring * 0.55 * lit)
      },
    })

    // Twin symmetrical S-curved horn arms sweeping outward and curling into spiral volutes at the apex
    const yokeY = lyreH * 0.84
    const yokeHalfW = lyreW * 0.76
    for (const side of [-1, 1]) {
      const armPts = curve([
        [side * lyreW * 0.32, H * 0.08, 0],
        [side * lyreW * 0.96, lyreH * 0.28, 0],
        [side * lyreW * 1.05, lyreH * 0.58, 0],
        [side * yokeHalfW, yokeY, 0],
        [side * (yokeHalfW + lyreW * 0.2), lyreH * 0.96, 0],
        [side * (yokeHalfW - lyreW * 0.06), lyreH * 1.02, 0],
        [side * (yokeHalfW - lyreW * 0.14), lyreH * 0.92, 0],
      ], 16)
      tube(m, armPts, {
        sides: ctx.sides(8), cap: 'round', keepRoot: true,
        radius: t => H * mix(0.036, 0.015, t) * tipS,
        paint: t => m.skin(0.26, 0.88, 0.35).ink(mixc(boneTone(pal), brassTone(pal), t * 0.72)).glow(pal.glow, smooth(0.75, 1, t) * 0.45 * lit),
      })
    }

    // Ornate horizontal brass yoke crossbar + glowing center tuning crest
    const yokePts = [[-yokeHalfW * 1.12, yokeY, 0], [0, yokeY + H * 0.02, 0], [yokeHalfW * 1.12, yokeY, 0]]
    drawStrut(m, yokePts, H * 0.022 * tipS, 7, t => {
      m.skin(0.18, 0.96, 0.48).ink(mixc(bronzeTone(pal), brassTone(pal), 0.4 + 0.5 * Math.sin(t * Math.PI))).glow(pal.glow2, Math.sin(t * Math.PI) * 0.4 * lit)
    })
    drawLathe(m, [0, yokeY - H * 0.01, 0], UP, H * 0.055 * tipS, PROFILES.crystal, {
      sides: 6,
      paint: v => m.skin(0.84, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })

    // 7-9 taut bioluminescent harp strings stretched cleanly from soundbox bridge to top yoke!
    const nStrings = spec.strings ?? 9
    for (let s = 0; s < nStrings; s++) {
      const f = (s / Math.max(1, nStrings - 1) - 0.5) * 2
      const sxTop = f * yokeHalfW * 0.78
      const sxBot = f * lyreW * 0.36
      const yBot = H * 0.17 * tipS
      const sPts = [
        [sxBot, yBot, 0],
        [mix(sxBot, sxTop, 0.5), mix(yBot, yokeY, 0.5), 0],
        [sxTop, yokeY, 0],
      ]
      const sCol = tune(pal.glow2, 0, 1.05, f * 35)
      tube(m, sPts, {
        sides: 4, cap: 'round', keepRoot: true,
        radius: () => H * 0.0065,
        paint: t => m.skin(0.88, 0.98, 0.5).ink(mixc(pal.tip, sCol, 0.65)).glow(sCol, (0.65 + 0.35 * Math.sin(t * Math.PI)) * lit),
      })
      // Brass tuning peg bead on the yoke for each string
      drawLathe(m, [sxTop, yokeY - H * 0.015, 0], UP, H * 0.022, PROFILES.bead, {
        sides: 6,
        paint: () => m.skin(0.18, 0.96, 0.45).ink(brassTone(pal)).glow(pal.glow, 0.2 * lit),
      })
    }
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 2e. BELLTOWER (Carillon Spire): Gothic belfry spire with tiered cross-arms & hanging octave bells
  // -------------------------------------------------------------------------
  const trunkPts = curve([
    [0, -H * 0.01, 0],
    [H * 0.015, hTot * 0.3, 0],
    [-H * 0.01, hTot * 0.65, H * 0.01],
    [0, hTot * 0.94, 0],
  ], 12)
  const fs = drawBoundStem(ctx, m, trunkPts, H * 0.064, H * 0.022, stemFlex, 0, { style: 'lead', flutes: 6 })
  const tiers = spec.tiers ?? 3

  for (let ti = 0; ti < tiers; ti++) {
    const tAttach = mix(0.38, 0.86, ti / Math.max(1, tiers - 1))
    const pf = sampleFrames(fs, tAttach)
    const armSpan = H * mix(0.34, 0.16, ti / Math.max(1, tiers - 1)) * tipS
    const bellScale = H * mix(0.125, 0.072, ti / Math.max(1, tiers - 1)) * tipS
    const arms = ti === tiers - 1 ? 2 : 3
    const baseYaw = ti * 0.95 + rng.range(-0.15, 0.15)
    const tFlex = tAttach * stemFlex

    beginAssembly(m, frame(pf.o, UP), 1, tFlex, 0)
    // Ornate central collar ring on the spire
    drawLathe(m, [0, -H * 0.025, 0], UP, H * 0.055 * (1 - ti * 0.15), [
      [0, 0], [0.95, 0.1], [1.08, 0.45], [0.92, 0.82], [0, 0.9],
    ], {
      sides: 8,
      paint: v => m.skin(0.18, 0.94, 0.42).ink(mixc(leadTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
    })

    for (let aIdx = 0; aIdx < arms; aIdx++) {
      const a = baseYaw + (aIdx / arms) * TAU
      const dx = Math.cos(a), dz = Math.sin(a)
      const tip = [dx * armSpan, H * 0.04, dz * armSpan]
      // Arched cantilevered belfry arm + lower diagonal brace anchored right at the assembly origin
      drawStrut(m, curve([[0, 0, 0], [dx * armSpan * 0.55, H * 0.055, dz * armSpan * 0.55], tip], 7), H * 0.017, 6, t => {
        m.skin(0.18, 0.92, 0.35).ink(mixc(leadTone(pal), brassTone(pal), t * 0.7)).glow(pal.glow, 0)
      })
      drawStrut(m, [[0, 0, 0], [dx * armSpan * 0.38, -H * 0.025, dz * armSpan * 0.38], [dx * armSpan * 0.68, H * 0.028, dz * armSpan * 0.68]], H * 0.011, 5, () => {
        m.skin(0.16, 0.9, 0.3).ink(leadTone(pal)).glow(pal.glow, 0)
      })

      // Hanging carillon bell + rigid internal clapper rod & glowing clapper orb!
      drawLathe(m, tip, DOWN, bellScale, PROF_BELL, {
        sides: ctx.k(14, 9),
        paint: v => {
          const rim = smooth(0.45, 0.62, v) * (1 - smooth(0.65, 0.82, v))
          const inner = smooth(0.65, 1, v)
          const col = mixc(brassTone(pal), pal.glow2, inner * 0.5 + rim * 0.35)
          m.skin(0.18 + inner * 0.45, 0.96, 0.48).ink(col).glow(pal.glow2, (rim * 0.45 + inner * 0.7) * lit)
        },
      })
      const clapperEnd = [tip[0], tip[1] - bellScale * 1.46, tip[2]]
      drawStrut(m, [tip, clapperEnd], bellScale * 0.075, 5, () => {
        m.skin(0.16, 0.95, 0.4).ink(bronzeTone(pal)).glow(pal.glow, 0)
      })
      drawLathe(m, [clapperEnd[0], clapperEnd[1] + bellScale * 0.18, clapperEnd[2]], DOWN, bellScale * 0.24, PROFILES.ball, {
        sides: 7,
        paint: v => m.skin(0.86, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit),
      })
    }
    m.at()
  }

  // Spire finial crowning the carillon
  const apexF = fs[fs.length - 1]
  beginAssembly(m, frame(apexF.o, UP), 1, stemFlex, 0)
  drawLathe(m, [0, -H * 0.01, 0], UP, H * 0.09 * tipS, [
    [0, 0], [0.55, 0.14], [0.42, 0.36], [0.22, 0.72], [0.34, 1.0], [0.16, 1.38], [0, 1.95],
  ], {
    sides: 6,
    paint: v => m.skin(0.22, 0.95, 0.45).ink(mixc(brassTone(pal), pal.tip, v)).glow(pal.glow2, smooth(0.4, 1, v) * 0.85 * lit),
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 3: TERRACED PAGODA & BEEHIVE-CITADEL TREES
// ============================================================================

function buildCitadel(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.65)
  const tipS = clamp(g.tipSize ?? 1, 0.75, 1.35)
  const variant = spec.variant ?? 'pagoda'
  const hTot = H * mix(0.86, 1.12, clamp((sLen - 0.55) / 1.1))
  const stemFlex = 0.16 // Architectural monumental wood/stone sway

  drawRoots(ctx, m, H, H * 0.11)

  // -------------------------------------------------------------------------
  // 3a. PAGODA: Multi-tiered living bone-bark lantern pagoda with sweeping eaves & sorin spire
  // -------------------------------------------------------------------------
  if (variant === 'pagoda') {
    const tiers = spec.tiers ?? 5
    const sides = spec.sides ?? 6 // 4 (square), 6 (hex), or 8 (octagonal) pagoda!
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.018, hTot * 0.3, -H * 0.012],
      [-H * 0.014, hTot * 0.62, H * 0.012],
      [0, hTot * 0.92, 0],
    ], 14)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.095, H * 0.036, stemFlex, 0, { style: 'bone', flutes: 6, flare: 0.48 })

    for (let ti = 0; ti < tiers; ti++) {
      const q = ti / Math.max(1, tiers - 1)
      const tAttach = mix(0.24, 0.84, q)
      const pf = sampleFrames(fs, tAttach)
      const eaveR = H * mix(0.32, 0.135, q) * tipS
      const tierH = hTot * mix(0.115, 0.075, q)
      const tFlex = tAttach * stemFlex

      beginAssembly(m, frame(pf.o, UP), 1, tFlex, 0)

      // Glowing paper-lantern inner pavilion sanctum core wrapping the trunk right at pf.o
      drawLathe(m, [0, 0, 0], UP, 1, [
        [0, 0], [eaveR * 0.54, 0.04 * tierH], [eaveR * 0.54, 0.56 * tierH], [0, 0.6 * tierH],
      ], {
        sides,
        paint: v => {
          const glowBand = Math.sin(v * Math.PI)
          m.skin(0.84, 0.9, 0.25).ink(mixc(pal.throat, pal.glow2, 0.45 + glowBand * 0.5)).glow(pal.glow2, (0.55 + 0.42 * glowBand) * lit)
        },
      })

      // Dark wooden corner colonnade ribs & cantilevered eaves deck underneath
      for (let c = 0; c < sides; c++) {
        const a = (c / sides) * TAU
        const px = Math.cos(a) * eaveR * 0.58, pz = Math.sin(a) * eaveR * 0.58
        drawStrut(m, [[px, 0, pz], [px, tierH * 0.58, pz]], eaveR * 0.055, 5, () => {
          m.skin(0.26, 0.65, 0.1).ink(leadTone(pal)).glow(pal.glow, 0)
        })
        // Diagonal corbel bracket supporting each sweeping roof corner
        drawStrut(m, [[px * 0.72, tierH * 0.22, pz * 0.72], [Math.cos(a) * eaveR * 0.96, tierH * 0.64, Math.sin(a) * eaveR * 0.96]], eaveR * 0.045, 5, () => {
          m.skin(0.24, 0.68, 0.12).ink(bronzeTone(pal)).glow(pal.glow, 0)
        })
      }

      // Sweeping upturned pagoda roof eaves (curved concave slope + upturned corner tips!)
      const roofProf = [
        [0, tierH * 0.5],
        [eaveR * 0.62, tierH * 0.52],
        [eaveR * 0.94, tierH * 0.58],
        [eaveR * 1.12, tierH * 0.7], // upturned sweeping eave edge!
        [eaveR * 0.98, tierH * 0.76],
        [eaveR * 0.62, tierH * 0.92],
        [eaveR * 0.34, tierH * 1.12],
        [0, tierH * 1.2],
      ]
      drawLathe(m, [0, 0, 0], UP, 1, roofProf, {
        sides,
        section: a => 1 + 0.12 * Math.pow(Math.abs(Math.cos(a * sides * 0.5)), 6),
        paint: v => {
          const eaveEdge = smooth(0.22, 0.42, v) * (1 - smooth(0.45, 0.65, v))
          const col = mixc(pal.stemAt(0.14 + v * 0.55), pal.rim, eaveEdge * 0.38)
          m.skin(0.28, 0.74, 0.22).ink(col, 0.65 + 0.35 * v).glow(pal.glow, eaveEdge * 0.55 * lit)
        },
      })
      m.at()
    }

    // Ringed bronze Sorin spire finial crowning the pagoda apex
    const apexF = fs[fs.length - 1]
    beginAssembly(m, frame(apexF.o, UP), 1, stemFlex, 0)
    drawLathe(m, [0, -H * 0.02, 0], UP, H * 0.13 * tipS, [
      [0, 0], [0.34, 0.08], [0.22, 0.24], [0.38, 0.42], [0.18, 0.58],
      [0.32, 0.76], [0.14, 0.96], [0.24, 1.18], [0.08, 1.48], [0, 1.85],
    ], {
      sides: 8,
      paint: v => m.skin(0.2, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow2, smooth(0.45, 1, v) * 0.85 * lit),
    })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 3b. CITADEL: Living fortress tree with flying-buttress boughs, cylindrical watchtowers & conical roofs
  // -------------------------------------------------------------------------
  if (variant === 'citadel') {
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.015, hTot * 0.28, 0],
      [-H * 0.012, hTot * 0.58, H * 0.012],
      [0, hTot * 0.82, 0],
    ], 12)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.115, H * 0.058, stemFlex, 0, { style: 'wood', flutes: 7, flare: 0.52 })

    // Helper to draw one citadel turret (cylindrical stone-bark tower + glowing clerestory windows + conical spire roof)
    const drawTurret = (origin, r, h, hasKeep) => {
      // Corbel plinth tapering seamlessly into tower shaft
      drawLathe(m, origin, UP, 1, [
        [0, 0], [r * 0.52, h * 0.08], [r * 0.92, h * 0.24], [r * 1.0, h * 0.3],
        [r * 0.96, h * 0.72], [r * 1.08, h * 0.76], [r * 1.08, h * 0.84], [r * 0.92, h * 0.86], [0, h * 0.86],
      ], {
        sides: 8,
        paint: v => {
          const parapet = smooth(0.68, 0.85, v)
          m.skin(0.32, 0.62, 0.12).ink(mixc(pal.stemAt(0.2 + v * 0.5), boneTone(pal), 0.3 + parapet * 0.25), 0.62 + 0.38 * v).glow(pal.glow, 0)
        },
      })
      // Glowing arched clerestory lantern band tucked under the parapet
      drawLathe(m, [origin[0], origin[1] + h * 0.52, origin[2]], UP, 1, [
        [0, 0], [r * 1.02, h * 0.02], [r * 1.02, h * 0.16], [0, h * 0.18],
      ], {
        sides: 8,
        section: a => 0.94 + 0.12 * Math.pow(Math.abs(Math.cos(a * 4)), 6),
        paint: () => m.skin(0.84, 0.92, 0.25).ink(pal.glow2).glow(pal.glow2, 0.88 * lit),
      })
      // Steep fairytale conical turret roof with spire tip
      const roofH = h * (hasKeep ? 0.92 : 0.68)
      drawLathe(m, [origin[0], origin[1] + h * 0.82, origin[2]], UP, 1, [
        [0, 0], [r * 1.24, roofH * 0.06], [r * 1.12, roofH * 0.18],
        [r * 0.58, roofH * 0.56], [r * 0.16, roofH * 0.88], [0, roofH],
      ], {
        sides: 8,
        paint: v => {
          const tipG = smooth(0.65, 1, v)
          m.skin(0.26, 0.78, 0.28).ink(mixc(leadTone(pal), pal.discAt(0.35 + v * 0.5), 0.55)).glow(pal.glow, (0.12 + tipG * 0.6) * lit)
        },
      })
    }

    // Central citadel keep crowning the main trunk
    const apexF = fs[fs.length - 1]
    beginAssembly(m, frame(apexF.o, UP), 1, stemFlex, 0)
    drawTurret([0, -H * 0.08, 0], H * 0.145 * tipS, hTot * 0.24, true)
    m.at()

    // 4-5 cantilevered watchtower turrets perched on arched wooden flying-buttress boughs around the trunk
    const turrets = spec.turrets ?? 5
    for (let i = 0; i < turrets; i++) {
      const q = i / Math.max(1, turrets - 1)
      const tAttach = mix(0.36, 0.72, q)
      const pf = sampleFrames(fs, tAttach)
      const a = i * GOLDEN + rng.range(-0.12, 0.12)
      const dx = Math.cos(a), dz = Math.sin(a)
      const reach = H * mix(0.28, 0.19, q) * tipS
      const rise = H * mix(0.12, 0.16, (i % 2) * 0.5 + 0.2)
      const tFlex = tAttach * stemFlex

      beginAssembly(m, frame(pf.o, UP), 1, tFlex, 0)
      // Main bough + lower curved brace anchored right at pf.o (zero vertical root mismatch with trunk!)
      const boughEnd = [dx * reach, rise, dz * reach]
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.55, rise * 0.65, dz * reach * 0.55], boughEnd], 7), H * 0.032, 6, t => {
        m.skin(0.32, 0.58, 0.1).ink(pal.stemAt(0.2 + t * 0.5)).glow(pal.glow, 0)
      })
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.42, -H * 0.045, dz * reach * 0.42], [dx * reach * 0.78, rise * 0.52, dz * reach * 0.78]], 6), H * 0.02, 5, () => {
        m.skin(0.3, 0.55, 0.08).ink(pal.stemAt(0.15)).glow(pal.glow, 0)
      })
      drawTurret([boughEnd[0], boughEnd[1] - H * 0.03, boughEnd[2]], H * mix(0.09, 0.068, q) * tipS, hTot * mix(0.17, 0.12, q), false)
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 3c. HONEYCOMB: Architectural hexagonal bee-citadel with deeply recessed glowing wax cells
  // -------------------------------------------------------------------------
  if (variant === 'honeycomb') {
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.015, hTot * 0.16, 0],
      [0, hTot * 0.3, 0],
    ], 7)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.085, H * 0.056, stemFlex, 0, { style: 'wood', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.22 * tipS

    // Entire stacked hexagonal beehive citadel sits in ONE rigid assembly atop the pedestal trunk
    beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)

    // Central warm-glowing core column so every hex chamber bridges into a unified structural heart
    drawLathe(m, [0, -R * 0.12, 0], UP, 1, [
      [0, 0], [R * 0.68, R * 0.12], [R * 0.88, R * 0.65], [R * 0.76, R * 1.45],
      [R * 0.52, R * 2.15], [R * 0.24, R * 2.55], [0, R * 2.68],
    ], {
      sides: 6,
      paint: v => m.skin(0.55, 0.82, 0.18).ink(mixc(bronzeTone(pal), pal.discAt(0.35 + v * 0.55), 0.65)).glow(pal.glow2, (0.35 + 0.35 * Math.sin(v * Math.PI)) * lit),
    })

    // Extruded hexagonal bee-cells arrayed radially across 5 tiered hive rings!
    const drawHexChamber = (pos, dir, cellR, depth) => {
      // Outer hexagonal wax bezel + recessed glowing honey core inside the rim
      const prof = [
        [0, 0], [cellR * 0.95, depth * 0.06], [cellR * 1.0, depth * 0.92],
        [cellR * 0.86, depth], [cellR * 0.68, depth * 0.96], [cellR * 0.62, depth * 0.42], [0, depth * 0.36],
      ]
      drawLathe(m, pos, dir, 1, prof, {
        sides: 6,
        paint: v => {
          const isHoney = v > 0.66
          const col = isHoney ? pal.glow2 : mixc(bronzeTone(pal), pal.discAt(0.55), 0.55 + v * 0.35)
          m.skin(isHoney ? 0.88 : 0.45, isHoney ? 0.96 : 0.76, isHoney ? 0.3 : 0.14)
            .ink(col, isHoney ? 1.0 : 0.72 + 0.28 * v)
            .glow(isHoney ? pal.glow2 : pal.glow, (isHoney ? 0.94 : 0.12) * lit)
        },
      })
    }

    const ringSpecs = [
      { y: R * 0.32, rad: R * 0.62, n: 6, cellR: R * 0.34, depth: R * 0.46, tilt: 0.18 },
      { y: R * 0.82, rad: R * 0.76, n: 7, cellR: R * 0.36, depth: R * 0.52, tilt: 0.08 },
      { y: R * 1.36, rad: R * 0.68, n: 6, cellR: R * 0.33, depth: R * 0.48, tilt: 0.15 },
      { y: R * 1.88, rad: R * 0.5, n: 5, cellR: R * 0.28, depth: R * 0.42, tilt: 0.32 },
      { y: R * 2.34, rad: R * 0.26, n: 4, cellR: R * 0.22, depth: R * 0.34, tilt: 0.55 },
    ]
    for (let ri = 0; ri < ringSpecs.length; ri++) {
      const rs = ringSpecs[ri]
      for (let k = 0; k < rs.n; k++) {
        const a = (k / rs.n) * TAU + ri * 0.52
        const dir = norm([Math.cos(a), rs.tilt, Math.sin(a)])
        const p = [Math.cos(a) * rs.rad * 0.76, rs.y, Math.sin(a) * rs.rad * 0.76]
        drawHexChamber(p, dir, rs.cellR, rs.depth)
      }
    }
    // Apex vertical crown hex cell
    drawHexChamber([0, R * 2.48, 0], UP, R * 0.26, R * 0.38)
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 3d. TERRACE: Spiral bone-wood trunk carrying broad cantilevered hanging balconies & glowing terrace lanterns
  // -------------------------------------------------------------------------
  if (variant === 'terrace') {
    const decks = spec.decks ?? 6
    const trunkPts = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const a = t * 1.45 * TAU
      const rSpiral = H * 0.065 * Math.sin(t * Math.PI)
      trunkPts.push([Math.cos(a) * rSpiral, mix(-H * 0.01, hTot * 0.9, t), Math.sin(a) * rSpiral])
    }
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.092, H * 0.036, stemFlex, 0, { style: 'bone', flutes: 6, flare: 0.45 })

    for (let di = 0; di < decks; di++) {
      const q = di / Math.max(1, decks - 1)
      const tAttach = mix(0.24, 0.92, q)
      const pf = sampleFrames(fs, tAttach)
      const a = di * GOLDEN + rng.range(-0.15, 0.15)
      const dx = Math.cos(a), dz = Math.sin(a)
      const offset = H * mix(0.18, 0.07, q) * tipS
      const deckR = H * mix(0.24, 0.12, q) * tipS
      const deckH = H * 0.055 * tipS
      const tFlex = tAttach * stemFlex

      beginAssembly(m, frame(pf.o, UP), 1, tFlex, 0)
      const center = [dx * offset, deckH * 0.25, dz * offset]

      // Sculpted cantilever corbel bracket arching cleanly from pf.o out beneath the terrace floor
      drawStrut(m, curve([[0, 0, 0], [dx * offset * 0.48, -deckH * 0.65, dz * offset * 0.48], center], 7), H * 0.028 * (1 - q * 0.3), 6, t => {
        m.skin(0.32, 0.64, 0.12).ink(mixc(pal.stemAt(0.22 + t * 0.45), boneTone(pal), 0.35)).glow(pal.glow, 0)
      })

      // Stepped architectural terrace platter with raised balustrade rim & glowing recessed garden pool!
      drawLathe(m, [center[0], center[1] - deckH * 0.4, center[2]], UP, 1, [
        [0, 0], [deckR * 0.45, deckH * 0.18], [deckR * 0.88, deckH * 0.48], [deckR * 1.04, deckH * 0.82],
        [deckR * 1.0, deckH * 1.15], [deckR * 0.86, deckH * 1.18], [deckR * 0.82, deckH * 0.84], [0, deckH * 0.82],
      ], {
        sides: 10,
        paint: v => {
          const pool = v > 0.72
          const col = pool ? pal.glow : mixc(boneTone(pal), pal.discAt(0.35 + v * 0.5), 0.48)
          m.skin(pool ? 0.84 : 0.34, pool ? 0.96 : 0.68, pool ? 0.35 : 0.14).ink(col).glow(pool ? pal.glow : pal.glow2, (pool ? 0.72 : 0.08) * lit)
        },
      })

      // 2-3 miniature glowing terrace lantern bollards standing directly on the balcony rim!
      const nLamps = di % 2 === 0 ? 3 : 2
      for (let li = 0; li < nLamps; li++) {
        const la = a + (li - (nLamps - 1) * 0.5) * 0.95
        const lx = center[0] + Math.cos(la) * deckR * 0.74
        const lz = center[2] + Math.sin(la) * deckR * 0.74
        const ly = center[1] + deckH * 0.42
        drawLathe(m, [lx, ly, lz], UP, deckR * 0.16, [
          [0, 0], [0.45, 0.12], [0.32, 0.75], [0.68, 1.1], [0.55, 1.55], [0.82, 1.75], [0, 2.15],
        ], {
          sides: 6,
          paint: v => {
            const bulb = v > 0.35 && v < 0.75
            m.skin(bulb ? 0.86 : 0.25, 0.92, 0.28).ink(bulb ? pal.glow2 : leadTone(pal)).glow(pal.glow2, (bulb ? 0.95 : 0.1) * lit)
          },
        })
      }
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 3e. BELFRY: Gothic bone rib-vault cathedral tower with 3 stacked hollow lancet chambers & glowing thuribles
  // -------------------------------------------------------------------------
  const floors = spec.floors ?? 3
  const baseH = hTot * 0.22
  const spinePts = curve([
    [0, -H * 0.01, 0],
    [0, baseH * 0.5, 0],
    [0, baseH, 0],
  ], 6)
  const fs = drawBoundStem(ctx, m, spinePts, H * 0.088, H * 0.054, stemFlex * 0.55, 0, { style: 'bone', flutes: 6, flare: 0.52 })
  const topBase = fs[fs.length - 1]

  // Entire 3-story stacked hollow lancet-arch bone belfry rises as ONE unified zero-tear gothic tower atop the base plinth!
  beginAssembly(m, frame(topBase.o, UP), 1, stemFlex * 0.55, 0)
  let curY = 0
  for (let fi = 0; fi < floors; fi++) {
    const q = fi / Math.max(1, floors - 1)
    const archR = H * mix(0.24, 0.13, q) * tipS
    const archH = hTot * mix(0.26, 0.2, q)
    const ribs = 4
    const yaw = fi * (Math.PI / 4)

    // Base keystone floor plate for this vault chamber
    drawLathe(m, [0, curY, 0], UP, archR * 0.72, [
      [0, 0], [0.95, 0.06], [1.04, 0.16], [0.85, 0.24], [0, 0.26],
    ], {
      sides: 8,
      paint: v => m.skin(0.32, 0.65, 0.12).ink(mixc(pal.stemAt(0.25), boneTone(pal), 0.55)).glow(pal.glow, 0),
    })

    // Four pointed gothic bone lancet-vault ribs curving outward then converging to the upper keystone
    for (let ri = 0; ri < ribs; ri++) {
      const a = yaw + (ri / ribs) * TAU
      const dx = Math.cos(a), dz = Math.sin(a)
      const ribPts = curve([
        [dx * archR * 0.58, curY + archR * 0.05, dz * archR * 0.58],
        [dx * archR * 1.04, curY + archH * 0.38, dz * archR * 1.04],
        [dx * archR * 0.72, curY + archH * 0.78, dz * archR * 0.72],
        [0, curY + archH, 0],
      ], 10)
      tube(m, ribPts, {
        sides: 6, cap: 'round', keepRoot: true,
        radius: t => H * mix(0.028, 0.015, t) * (1 - q * 0.25),
        paint: t => m.skin(0.34, 0.68, 0.16).ink(mixc(boneTone(pal), pal.rim, t * 0.35)).glow(pal.glow, smooth(0.7, 1, t) * 0.25 * lit),
      })
      // Needle pinnacle turret crowning each corner rib elbow
      drawLathe(m, [dx * archR * 0.98, curY + archH * 0.42, dz * archR * 0.98], UP, archR * 0.18, [
        [0, 0], [0.55, 0.18], [0.42, 0.95], [0.22, 1.8], [0, 2.6],
      ], {
        sides: 5,
        paint: v => m.skin(0.32, 0.75, 0.2).ink(mixc(boneTone(pal), pal.tip, v * 0.45)).glow(pal.glow2, smooth(0.6, 1, v) * 0.65 * lit),
      })
    }

    // Glowing thurible heart lantern suspended directly on a bronze chain rod from the upper vault keystone
    const chainPts = []
    for (let k = 0; k <= 5; k++) chainPts.push([0, mix(curY + archH, curY + archH * 0.46, k / 5), 0])
    drawStrut(m, chainPts, H * 0.01, 5, () => m.skin(0.18, 0.95, 0.45).ink(brassTone(pal)).glow(pal.glow, 0))
    drawLathe(m, [0, curY + archH * 0.32, 0], UP, archR * 0.32, [
      [0, 0], [0.35, 0.2], [0.85, 0.68], [0.95, 1.05], [0.65, 1.45], [0.25, 1.72], [0, 1.85],
    ], {
      sides: 8,
      paint: v => m.skin(0.86, 0.96, 0.4).ink(mixc(pal.throat, pal.glow2, 0.45 + v * 0.5)).glow(pal.glow2, (0.72 + 0.28 * Math.sin(v * Math.PI)) * lit),
    })
    curY += archH * 0.96
  }
  // Gothic finial spire crowning the top vault keystone
  drawLathe(m, [0, curY, 0], UP, H * 0.08 * tipS, [
    [0, 0], [0.48, 0.12], [0.32, 0.75], [0.16, 1.45], [0, 2.2],
  ], {
    sides: 6,
    paint: v => m.skin(0.32, 0.78, 0.22).ink(mixc(boneTone(pal), pal.tip, v * 0.6)).glow(pal.glow2, smooth(0.45, 1, v) * 0.85 * lit),
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 4: HOURGLASS AMPOULE & TIFFANY STAINED-GLASS FLORA
// ============================================================================

/**
 * Draw a leaded Tiffany stained-glass dome/chalice/window assembly in current assembly space.
 * Dark leaded structural ribs (`solid`) frame alternating jewel-toned translucent glass petal panes (`glass: true`).
 */
function drawTiffanyDome(ctx, m, R, domeH, panes, opts = {}) {
  const { pal, lit } = ctx
  const invert = !!opts.invert // false = parasol dome hanging down; true = upright chalice cup
  const scallop = opts.scallop ?? 0.12
  const hueStep = opts.hueStep ?? 48
  const nV = ctx.k(9, 6)

  // Eval point on the dome/chalice shell at angle a, meridian v (0 = pole/apex, 1 = rim)
  const shellPt = (a, v) => {
    const r = R * (invert ? mix(0.2, 1.0, Math.pow(v, 0.65)) : Math.sin(v * Math.PI * 0.52))
    const wave = 1 + scallop * Math.abs(Math.sin(a * panes * 0.5)) * smooth(0.55, 1, v)
    const y = invert
      ? v * domeH
      : domeH * (1 - (1 - Math.cos(v * Math.PI * 0.52)) * 1.05) - scallop * R * 0.35 * Math.abs(Math.sin(a * panes * 0.5)) * smooth(0.65, 1, v)
    return [Math.cos(a) * r * wave, y, Math.sin(a) * r * wave]
  }

  // 1) Dark leaded structural meridian ribs + concentric latitude rings + scalloped outer bezel
  for (let i = 0; i < panes; i++) {
    const a = (i / panes) * TAU
    const pts = []
    for (let j = 0; j <= nV; j++) pts.push(shellPt(a, j / nV))
    tube(m, pts, {
      sides: 5, cap: 'round', keepRoot: true,
      radius: () => R * 0.028,
      paint: () => m.skin(0.14, 0.85, 0.16).ink(leadTone(pal), 0.82).glow(pal.glow, 0),
    })
  }
  for (const vRing of [0.42, 0.74, 1.0]) {
    const ringPts = []
    const nR = panes * 2
    for (let k = 0; k <= nR; k++) ringPts.push(shellPt((k / nR) * TAU, vRing))
    tube(m, ringPts, {
      sides: 5, cap: 'round', keepRoot: true,
      radius: () => R * (vRing === 1.0 ? 0.036 : 0.022),
      paint: () => m.skin(0.14, 0.85, 0.16).ink(leadTone(pal), 0.8).glow(pal.glow, 0),
    })
  }

  // 2) Luminous jewel-toned Tiffany stained-glass petal panes framed cleanly between every pair of leaded ribs!
  // Slight angular overlap (+4%) embeds pane edges directly inside the leaded ribs so 0 floating pieces!
  for (let i = 0; i < panes; i++) {
    const a0 = ((i - 0.04) / panes) * TAU
    const a1 = ((i + 1.04) / panes) * TAU
    const hueShift = ((i % 4) - 1.5) * hueStep
    const jewelBase = tune(pal.discAt(0.45), 0.04, 1.2, hueShift)
    const jewelRim = tune(pal.glow2, 0.02, 1.15, hueShift * 0.85)
    surface(m, 3, nV, (u, v) => shellPt(mix(a0, a1, u), mix(0.06, 0.99, v)), {
      glass: true,
      paint: (u, v) => {
        const leadNear = Math.abs(u - 0.5) * 2
        const col = mixc(jewelBase, jewelRim, v * 0.65 + (1 - leadNear) * 0.25)
        const gAmt = (0.38 + 0.42 * (1 - leadNear * 0.45) + smooth(0.7, 1, v) * 0.2) * lit
        m.skin(0.84, 0.97, 0.38).ink(col, 0.88).glow(jewelRim, gAmt)
      },
    })
  }

  // 3) Glowing inner lantern / pistil core anchored to the apex/base hub
  const coreY = invert ? domeH * 0.32 : domeH * 0.42
  drawStrut(m, [[0, invert ? 0 : domeH, 0], [0, coreY, 0]], R * 0.055, 6, () => {
    m.skin(0.2, 0.94, 0.4).ink(brassTone(pal)).glow(pal.glow, 0)
  })
  drawLathe(m, [0, coreY - R * 0.2, 0], UP, R * 0.26, PROFILES.ball, {
    sides: 10,
    paint: v => m.skin(0.88, 0.96, 0.35).ink(pal.tip).glow(pal.glow2, (0.78 + 0.22 * v) * lit),
  })
}

function buildGlasswork(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'hourglass'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.22

  drawRoots(ctx, m, H, H * 0.085)

  // -------------------------------------------------------------------------
  // 4a. HOURGLASS: Waisted clear glass hourglass bulb trickling luminous spore-pearls inside brass struts
  // -------------------------------------------------------------------------
  if (variant === 'hourglass') {
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [0, hTot * 0.1, 0],
      [0, hTot * 0.2, 0],
    ], 6)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.068, H * 0.048, stemFlex * 0.75, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.22 * tipS
    const hgH = R * 2.0

    beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.75, 0)

    // Bottom & top ornate cast-brass chronometer end-plates
    drawLathe(m, [0, -R * 0.08, 0], UP, R * 0.92, [
      [0, 0], [0.85, 0.04], [1.06, 0.14], [1.02, 0.24], [0.82, 0.28], [0, 0.3],
    ], {
      sides: 12,
      paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
    })
    drawLathe(m, [0, hgH - R * 0.04, 0], UP, R * 0.92, [
      [0, 0], [0.88, 0.04], [1.06, 0.14], [0.95, 0.28], [0.46, 0.44], [0.22, 0.68], [0, 0.95],
    ], {
      sides: 12,
      paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), 0.3 + v * 0.65)).glow(pal.glow2, smooth(0.65, 1, v) * 0.65 * lit),
    })

    // 4 fluted curved bronze side-struts framing the hourglass bulb
    const struts = spec.struts ?? 4
    for (let s = 0; s < struts; s++) {
      const a = (s / struts) * TAU + Math.PI * 0.25
      const dx = Math.cos(a), dz = Math.sin(a)
      const sPts = curve([
        [dx * R * 0.86, R * 0.08, dz * R * 0.86],
        [dx * R * 0.98, hgH * 0.32, dz * R * 0.98],
        [dx * R * 0.72, hgH * 0.5, dz * R * 0.72],
        [dx * R * 0.98, hgH * 0.68, dz * R * 0.98],
        [dx * R * 0.86, hgH + R * 0.04, dz * R * 0.86],
      ], 10)
      drawStrut(m, sPts, R * 0.052, 6, t => {
        m.skin(0.18, 0.94, 0.42).ink(mixc(leadTone(pal), brassTone(pal), 0.35 + 0.5 * Math.sin(t * Math.PI))).glow(pal.glow, 0)
      })
    }

    // Continuous subdivided glowing axial trickle-stream + upper spore-sand reservoir + lower conical spore mound + falling pearls!
    // Subdivided into 12 segments so every spore-pearl sits directly on a dense trickle vertex (0 floating!)
    const tricklePts = []
    for (let k = 0; k <= 12; k++) tricklePts.push([0, mix(R * 0.06, hgH, k / 12), 0])
    drawStrut(m, tricklePts, R * 0.036, 6, t => {
      m.skin(0.88, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * Math.sin(t * Math.PI * 4)) * lit)
    })
    // Lower conical mound of glowing fallen spore-sand resting on bottom bulb
    drawLathe(m, [0, R * 0.08, 0], UP, R * 0.74, [
      [0, 0], [0.92, 0.08], [0.98, 0.28], [0.68, 0.58], [0.3, 0.82], [0, 0.92],
    ], {
      sides: 10,
      paint: v => m.skin(0.84, 0.94, 0.32).ink(mixc(pal.throat, pal.glow2, 0.4 + v * 0.55)).glow(pal.glow2, (0.7 + 0.3 * v) * lit),
    })
    // Upper glowing spore-sand funnel emptying into the narrow pinch waist
    drawLathe(m, [0, hgH * 0.52, 0], UP, R * 0.72, [
      [0, 0], [0.22, 0.12], [0.64, 0.42], [0.9, 0.68], [0.72, 0.76], [0, 0.72],
    ], {
      sides: 10,
      paint: v => m.skin(0.84, 0.94, 0.32).ink(mixc(pal.glow2, pal.glow, v)).glow(pal.glow, (0.65 + 0.35 * v) * lit),
    })
    // 4 luminous falling spore-pearls threaded along the central trickle filament!
    for (let p = 0; p < 4; p++) {
      const py = mix(hgH * 0.26, hgH * 0.56, p / 3)
      drawLathe(m, [0, py - R * 0.06, 0], UP, R * 0.072, PROFILES.ball, {
        sides: 6,
        paint: () => m.skin(0.9, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, 0.98 * lit),
      })
    }

    // Outer waisted clear glass hourglass ampoule (`glass: true`)
    drawLathe(m, [0, 0, 0], UP, R, PROF_HOURGLASS, {
      sides: ctx.k(16, 10), glass: true,
      paint: (v, a) => {
        const waist = 1 - Math.abs(v - 0.5) * 2
        const specG = Math.pow(Math.abs(Math.cos(a * 2)), 10) * 0.25
        m.skin(0.9, 0.99, 0.55).ink(mixc(glassTone(pal), pal.rim, 0.45 + waist * 0.35), 0.88).glow(pal.glow, (0.12 + waist * 0.24 + specG) * lit)
      },
    })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 4b. AMPOULE: Candelabra bush holding 4-5 pinched apothecary glass phials filled with strung luminous spore-pearls
  // -------------------------------------------------------------------------
  if (variant === 'ampoule') {
    const count = spec.count ?? 4
    const trunkPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.015, hTot * 0.22, 0],
      [0, hTot * 0.45, 0],
    ], 8)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.056, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 5 })

    const drawAmpoule = (aR, hueShift) => {
      // Brass stopper cap at base/top + axial spine stringing 4 glowing pearls inside the clear glass phial
      drawLathe(m, [0, -aR * 0.08, 0], UP, aR * 0.46, PROF_CAP, {
        sides: 8,
        paint: v => m.skin(0.18, 0.94, 0.42).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
      })
      drawStrut(m, [[0, 0, 0], [0, aR * 2.08, 0]], aR * 0.045, 5, t => {
        m.skin(0.84, 0.96, 0.4).ink(pal.tip).glow(pal.glow2, (0.55 + 0.35 * t) * lit)
      })
      const pCol = tune(pal.glow2, 0, 1.1, hueShift)
      for (let k = 0; k < 4; k++) {
        const py = aR * mix(0.32, 1.62, k / 3)
        const pr = aR * (k === 1 ? 0.34 : k === 2 ? 0.24 : 0.28)
        drawLathe(m, [0, py - pr, 0], UP, pr, PROFILES.ball, {
          sides: 8,
          paint: v => m.skin(0.86, 0.98, 0.48).ink(mixc(pal.tip, pCol, 0.55)).glow(pCol, (0.72 + 0.28 * v) * lit),
        })
      }
      // Top brass cork stopper
      drawLathe(m, [0, aR * 1.98, 0], UP, aR * 0.36, PROF_CAP, {
        sides: 8,
        paint: v => m.skin(0.18, 0.95, 0.45).ink(mixc(bronzeTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
      })
      // Outer blown-glass double-bulb apothecary ampoule
      drawLathe(m, [0, 0, 0], UP, aR, PROF_AMPOULE, {
        sides: ctx.k(14, 9), glass: true,
        paint: v => m.skin(0.9, 0.99, 0.54).ink(mixc(glassTone(pal), pal.rim, 0.4 + v * 0.4), 0.88).glow(pCol, (0.16 + 0.22 * Math.sin(v * Math.PI)) * lit),
      })
    }

    // Apex hero ampoule
    const topF = fs[fs.length - 1]
    beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)
    drawAmpoule(H * 0.165 * tipS, 0)
    m.at()

    // Branching candelabra ampoules
    for (let i = 0; i < count; i++) {
      const tAttach = mix(0.42, 0.85, i / Math.max(1, count - 1))
      const pf = sampleFrames(fs, tAttach)
      const a = (i / count) * TAU + rng.range(-0.18, 0.18)
      const dx = Math.cos(a), dz = Math.sin(a)
      const reach = H * mix(0.26, 0.18, i / Math.max(1, count - 1)) * tipS
      const rise = H * mix(0.14, 0.22, (i % 2) * 0.6 + 0.2)
      const bFlex = tAttach * stemFlex
      const ph = 0

      beginAssembly(m, frame(pf.o, UP), 1, bFlex, ph)
      const tip = [dx * reach, rise, dz * reach]
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.55, rise * 0.4, dz * reach * 0.55], tip], 7), H * 0.018, 6, t => {
        m.skin(0.16, 0.9, 0.3).ink(mixc(leadTone(pal), brassTone(pal), t * 0.7)).glow(pal.glow, 0)
      })
      // Build tilted ampoule at tip by translating into tip position inside the same rigid assembly
      const aR = H * mix(0.12, 0.095, i / Math.max(1, count - 1)) * tipS
      const savedF = m.f, savedK = m.k, savedR = m.r.slice(), savedPart = m.part
      const worldTip = m.world(tip)
      const tiltDir = norm([dx * 0.24, 0.96, dz * 0.24])
      m.at(frame(worldTip, tiltDir), 1).head(false)
      m.r = savedR; m.part = savedPart; m.held = true
      m.bind(bFlex, ph).flex(0)
      drawAmpoule(aR, (i + 1) * 58)
      m.f = savedF; m.k = savedK; m.r = savedR; m.part = savedPart; m.held = true
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 4c. TIFFANY PARASOL: Art Nouveau whiplash bronze stem & scalloped Tiffany leaded stained-glass lamp dome!
  // -------------------------------------------------------------------------
  if (variant === 'tiffany') {
    const leanA = rng.range(0, TAU)
    const lean = H * 0.08
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [Math.cos(leanA) * lean, hTot * 0.28, Math.sin(leanA) * lean],
      [-Math.cos(leanA) * lean * 0.7, hTot * 0.56, -Math.sin(leanA) * lean * 0.7],
      [0, hTot * 0.76, 0],
    ], 12)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.068, H * 0.03, stemFlex, 0, { style: 'lead', flutes: 6, flare: 0.55 })
    const topF = fs[fs.length - 1]
    const R = H * 0.36 * tipS
    const domeH = H * 0.22 * tipS
    const panes = spec.panes ?? 14

    beginAssembly(m, frame([topF.o[0], topF.o[1] - domeH * 0.45, topF.o[2]], UP), 1, stemFlex, 0)
    // Bronze finial spire crowning the top of the Tiffany shade
    drawLathe(m, [0, domeH - R * 0.04, 0], UP, R * 0.24, [
      [0, 0], [0.85, 0.1], [0.65, 0.35], [0.35, 0.78], [0, 1.35],
    ], {
      sides: 8,
      paint: v => m.skin(0.18, 0.94, 0.42).ink(mixc(leadTone(pal), brassTone(pal), v)).glow(pal.glow, 0),
    })
    drawTiffanyDome(ctx, m, R, domeH, panes, { invert: false, scallop: 0.12, hueStep: 46 })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 4d. STAINED CUP: Upright gothic leaded-rib stained-glass tulip chalice + flanking leaded buds
  // -------------------------------------------------------------------------
  if (variant === 'stainedcup') {
    const stemPts = curve([
      [0, -H * 0.01, 0],
      [H * 0.02, hTot * 0.24, 0],
      [0, hTot * 0.46, 0],
    ], 9)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.06, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.24 * tipS
    const cupH = H * 0.34 * tipS

    beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)
    // Ornate leaded calyx base
    drawLathe(m, [0, -R * 0.14, 0], UP, R * 0.45, [
      [0, 0], [0.65, 0.16], [1.0, 0.55], [0.75, 0.72], [0, 0.65],
    ], {
      sides: 8,
      paint: v => m.skin(0.16, 0.9, 0.32).ink(mixc(leadTone(pal), brassTone(pal), v * 0.7)).glow(pal.glow, 0),
    })
    drawTiffanyDome(ctx, m, R, cupH, spec.panes ?? 10, { invert: true, scallop: 0.16, hueStep: 52 })
    m.at()

    // Two flanking smaller stained-glass buds on curved filigree side-stems
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI + rng.range(-0.35, 0.35)
      const pf = sampleFrames(fs, 0.56)
      const dx = Math.cos(a), dz = Math.sin(a)
      const bFlex = 0.56 * stemFlex
      const reach = H * 0.21 * tipS
      const rise = H * 0.16 * tipS

      beginAssembly(m, frame(pf.o, UP), 1, bFlex, 0)
      const tip = [dx * reach, rise, dz * reach]
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.58, rise * 0.45, dz * reach * 0.58], tip], 7), H * 0.016, 5, () => {
        m.skin(0.16, 0.88, 0.25).ink(leadTone(pal)).glow(pal.glow, 0)
      })
      const savedF = m.f, savedK = m.k, savedR = m.r.slice(), savedPart = m.part
      const worldTip = m.world(tip)
      m.at(frame(worldTip, norm([dx * 0.32, 0.94, dz * 0.32])), 1).head(false)
      m.r = savedR; m.part = savedPart; m.held = true
      m.bind(bFlex, 0).flex(0)
      drawTiffanyDome(ctx, m, R * 0.48, cupH * 0.48, 6, { invert: true, scallop: 0.12, hueStep: 68 })
      m.f = savedF; m.k = savedK; m.r = savedR; m.part = savedPart; m.held = true
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 4e. KALEIDOSCOPE (Rose Window): Vertical gothic cathedral rose-window mandala bloom!
  // -------------------------------------------------------------------------
  const stemPts = curve([
    [0, -H * 0.01, 0],
    [0, hTot * 0.22, -H * 0.015],
    [0, hTot * 0.42, 0],
  ], 9)
  const fs = drawBoundStem(ctx, m, stemPts, H * 0.068, H * 0.036, stemFlex, 0, { style: 'lead', flutes: 6 })
  const topF = fs[fs.length - 1]
  const wheelR = H * 0.32 * tipS
  const spokes = spec.spokes ?? 12

  // Entire vertical rose-window wheel sits in ONE rigid assembly anchored at the top fork of the stem
  beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)

  const wheelC = [0, wheelR * 1.02, 0]
  // Forked gothic iron cradle embracing the bottom arc of the rose-window rim
  for (const side of [-1, 1]) {
    const aRim = -Math.PI * 0.5 + side * 0.62
    const rimPt = [wheelC[0] + Math.cos(aRim) * wheelR, wheelC[1] + Math.sin(aRim) * wheelR, 0]
    drawStrut(m, curve([[0, -H * 0.01, 0], [side * wheelR * 0.36, wheelR * 0.12, 0], rimPt], 7), wheelR * 0.07, 6, () => {
      m.skin(0.14, 0.86, 0.2).ink(leadTone(pal)).glow(pal.glow, 0)
    })
  }
  // Vertical central spine up into the blazing oculus hub
  drawStrut(m, [[0, 0, 0], wheelC], wheelR * 0.065, 6, () => {
    m.skin(0.14, 0.86, 0.2).ink(leadTone(pal)).glow(pal.glow, 0)
  })

  // Concentric dark leaded gothic tracery rings (inner oculus bezel, mid trefoil ring, outer wheel bezel)
  for (const [rFrac, thick] of [[0.26, 0.038], [0.64, 0.032], [1.0, 0.055]]) {
    const r = wheelR * rFrac
    const rPts = []
    const segs = spokes * 2
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * TAU
      const lobe = rFrac === 1.0 ? 1 + 0.05 * Math.abs(Math.sin(a * spokes * 0.5)) : 1
      rPts.push([wheelC[0] + Math.cos(a) * r * lobe, wheelC[1] + Math.sin(a) * r * lobe, 0])
    }
    tube(m, rPts, {
      sides: 6, cap: 'round', keepRoot: true,
      radius: () => wheelR * thick,
      paint: () => m.skin(0.14, 0.86, 0.18).ink(leadTone(pal), 0.84).glow(pal.glow, 0),
    })
  }

  // Radial leaded tracery spokes + prismatic double-ring Tiffany stained-glass petal panes!
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU
    const rimP = [wheelC[0] + Math.cos(a) * wheelR, wheelC[1] + Math.sin(a) * wheelR, 0]
    drawStrut(m, [wheelC, rimP], wheelR * 0.028, 5, () => {
      m.skin(0.14, 0.86, 0.18).ink(leadTone(pal), 0.82).glow(pal.glow, 0)
    })

    // Inner & outer prismatic stained-glass petal panes between spoke i and i+1
    const a0 = ((i - 0.03) / spokes) * TAU
    const a1 = ((i + 1.03) / spokes) * TAU
    for (const [rA, rB, ringIdx] of [[0.24, 0.65, 0], [0.63, 1.01, 1]]) {
      const hShift = ((i + ringIdx * 2) % 6) * 44 - 90
      const paneCol = tune(pal.discAt(0.4 + ringIdx * 0.35), 0.04, 1.25, hShift)
      const paneGlow = tune(pal.glow2, 0.02, 1.15, hShift * 0.8)
      surface(m, 3, 3, (u, v) => {
        const ang = mix(a0, a1, u)
        const rad = wheelR * mix(rA, rB, v)
        const zFacet = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * wheelR * 0.06 * (ringIdx === 0 ? 1 : -1)
        return [wheelC[0] + Math.cos(ang) * rad, wheelC[1] + Math.sin(ang) * rad, zFacet]
      }, {
        glass: true,
        paint: (u, v) => {
          const center = Math.sin(u * Math.PI)
          m.skin(0.84, 0.98, 0.42).ink(mixc(paneCol, paneGlow, v * 0.55), 0.9).glow(paneGlow, (0.45 + 0.45 * center) * lit)
        },
      })
    }
  }

  // Blazing central oculus jewel lens (double-convex lens facing +Z/-Z)
  drawLathe(m, [wheelC[0], wheelC[1], -wheelR * 0.14], [0, 0, 1], wheelR * 0.25, [
    [0, 0], [0.72, 0.18], [1.0, 0.56], [0.72, 0.94], [0, 1.12],
  ], {
    sides: 12,
    paint: v => m.skin(0.88, 0.99, 0.52).ink(mixc(pal.glow2, pal.tip, Math.sin(v * Math.PI))).glow(pal.glow2, (0.78 + 0.22 * Math.sin(v * Math.PI)) * lit),
  })
  m.at()
}

/**
 * Compile a declarative surreal archetype recipe into a deterministic AstrobotanyJS `build(ctx, m)` function.
 */
export function makeSurrealBuilder(spec) {
  return function buildSurrealFlora(ctx, m) {
    switch (spec.archetype) {
      case 'alchemical': return buildAlchemical(ctx, m, spec)
      case 'musical': return buildMusical(ctx, m, spec)
      case 'citadel': return buildCitadel(ctx, m, spec)
      case 'glasswork': return buildGlasswork(ctx, m, spec)
      default: return buildAlchemical(ctx, m, spec)
    }
  }
}
