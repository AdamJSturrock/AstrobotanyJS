// Alchemical, Musical & Architectural Surrealism Flora Engine (HERO CRAFT EDITION).
// 4 procedural surreal botanical archetypes compiling 20 distinct families, each with 4 genuinely
// distinct architectural seed plans (`ctx.once('plan', ...)`), patinated material shading with
// `ctx.mark()` + `fbm()`/`cells()` micro-texture, morphology-matched ground footings (zero cookie-cutter
// glowing root webs), and restrained focal luminescence.
//
//   1. alchemical — suralembic, surcondenser, surretort, surmercury, sursiphonflask
//   2. musical    — surfrenchhorn, surpipeorgan, surmarimba, surlyrebloom, surbelltower
//   3. citadel    — surpagoda, surcitadel, surhoneycomb, surterrace, surbelfry
//   4. glasswork  — surhourglass, surampoule, surtiffany, surstainedcup, surkaleidoscope
//
// Zero-tear guarantee:
//   - Every structural trunk & branch writes per-ring `m.root(q, UP, false).bind(mix(f0, f1, t), ph).flex(0)`
//     continuously matching its parent's `(flex, ph)` at `t = 0`.
//   - Closed architectural/glass/musical assemblies share ONE rigid anchor frame `beginAssembly(m, f, scale, bindFlex, ph)`
//     with `m.head(false)` and `m.flex(0)`, locking internal parts to 0% internal drift.
import { add, clamp, cross, curve, frame, GOLDEN, len, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { tune } from '../core/color.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube as rawTube, turned } from '../core/shapes.js'

/** Assembly-aware tube wrapper: automatically locks vertices to exact rigid world pivot `P === R` when inside beginAssembly(). */
function tube(m, pts, opts) {
  if (!m._asm) return rawTube(m, pts, opts)
  const userPaint = opts.paint
  return rawTube(m, pts, {
    ...opts, keepRoot: true,
    paint: (t, a, p, n) => {
      lockRigid(m, p)
      userPaint?.(t, a, p, n)
    },
  })
}

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k]

// Curated patinated surreal material palettes harmonized with the active plant palette
const brassTone = pal => mixc(mixc(pal.disc, pal.top, 0.42), [0.76, 0.54, 0.16], 0.52)
const bronzeTone = pal => mixc(pal.stem, [0.22, 0.13, 0.055], 0.56)
const patinaTone = pal => mixc(pal.stem, [0.14, 0.34, 0.28], 0.48)
const copperTone = pal => mixc(pal.disc, [0.58, 0.26, 0.12], 0.54)
const leadTone = pal => mixc(pal.base, [0.045, 0.048, 0.06], 0.68)
const mercuryTone = pal => mixc(pal.rim, [0.86, 0.91, 0.96], 0.62)
const glassTone = pal => mixc(pal.rim, pal.disc, 0.32)
const boneTone = pal => mixc(pal.rim, [0.78, 0.72, 0.62], 0.52)
const rosewoodTone = pal => mixc(pal.stem, [0.26, 0.1, 0.065], 0.58)
const slateTone = pal => mixc(pal.base, [0.09, 0.1, 0.125], 0.62)

/** Patinated surface tint with subtle 3D fbm oxidation/grain + ctx.mark() + ground AO. */
function patinaColor(ctx, m, baseCol, accentCol, p, t = 0.5, scale = 5.5, mixAmt = 0.28) {
  const wp = m.world(p ?? [0, t * ctx.height * 0.3, 0])
  const H = Math.max(0.25, ctx.height)
  const n = fbm(wp[0] * scale / H + 3.1, wp[1] * scale / H + 1.7, wp[2] * scale / H + 5.3, 3)
  const blotch = smooth(-0.25, 0.45, n)
  const c = mixc(baseCol, accentCol, blotch * mixAmt)
  return ctx.mark(c, wp, clamp(t))
}

/** Grounded AO + subtle height relief shade at local point p. */
function shadeAO(ctx, m, p, lift = 0.58) {
  const wp = m.world(p)
  return clamp(ctx.ground(wp) * mix(lift, 1.0, smooth(0, ctx.height * 0.22, wp[1])))
}

// Reusable closed lathe profiles: [[r, y], ...] starting and ending at r = 0 (watertight, 0 open edges)
const PROF_FLASK = [
  [0, 0], [0.42, 0.04], [0.78, 0.18], [0.98, 0.42], [1.0, 0.68], [0.88, 0.95],
  [0.58, 1.18], [0.3, 1.38], [0.24, 1.62], [0.24, 1.85], [0.34, 1.94], [0.22, 1.98], [0, 1.98],
]
const PROF_PEAR_FLASK = [
  [0, 0], [0.36, 0.05], [0.68, 0.22], [0.96, 0.56], [1.02, 0.92], [0.84, 1.24],
  [0.48, 1.48], [0.24, 1.72], [0.22, 1.96], [0.32, 2.04], [0.2, 2.08], [0, 2.08],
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
 * Morphology-matched, grounded sculptural footings (NO cookie-cutter glowing spiderwebs!).
 * Styles: 'tripod' | 'buttress' | 'plinth' | 'sprawl' | 'nouveau'
 */
function drawSurrealBase(ctx, m, H, r, style = 'buttress', foot = [0, 0, 0]) {
  const { rng, pal } = ctx
  const rad = clamp(r, H * 0.04, H * 0.16)
  const fx = foot[0], fz = foot[2]
  const a0 = rng.range(0, TAU)
  m._asm = null
  m.at()

  if (style === 'tripod') {
    // Sculpted patinated cast-iron/brass alchemical tripod/tetrapod claw stand
    const legs = rng.chance(0.45) ? 4 : 3
    const reach = Math.max(rad * 2.5, H * rng.range(0.14, 0.2))
    const hubH = H * 0.075
    turned(m, [fx, -H * 0.004, fz], UP, 1, [
      [0, 0], [rad * 1.25, H * 0.01], [rad * 1.38, hubH * 0.45],
      [rad * 1.05, hubH * 0.88], [rad * 0.88, hubH], [0, hubH * 1.02],
    ], {
      sides: 10,
      paint: v => {
        const p = [fx, v * hubH, fz]
        m.root(p, UP, false).bind(0, 0).flex(0).skin(0.18, 0.88, 0.34)
          .ink(patinaColor(ctx, m, bronzeTone(pal), patinaTone(pal), p, v, 6, 0.35), 0.55 + 0.4 * v).glow()
      },
    })
    for (let i = 0; i < legs; i++) {
      const a = a0 + (i / legs) * TAU
      const dx = Math.cos(a), dz = Math.sin(a)
      const pts = curve([
        [fx + dx * rad * 0.55, hubH * 0.82, fz + dz * rad * 0.55],
        [fx + dx * reach * 0.48, hubH * 0.92, fz + dz * reach * 0.48],
        [fx + dx * reach * 0.86, H * 0.032, fz + dz * reach * 0.86],
        [fx + dx * reach, H * 0.008, fz + dz * reach],
      ], ctx.k(10, 6))
      tube(m, pts, {
        sides: ctx.sides(7), cap: 'round', keepRoot: true,
        radius: t => rad * mix(0.42, 0.22, t) * (1 + 0.35 * smooth(0.82, 1, t)),
        paint: (t, ang, p) => {
          m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.16, 0.9, 0.36)
            .ink(patinaColor(ctx, m, leadTone(pal), bronzeTone(pal), p, t, 7, 0.45), 0.5 + 0.42 * (1 - t * 0.3)).glow()
        },
      })
      // Cast-brass claw pad anchoring foot firmly to ground
      turned(m, [fx + dx * reach, -H * 0.003, fz + dz * reach], UP, rad * 0.42, [
        [0, 0], [1.0, 0.08], [0.85, 0.35], [0.42, 0.65], [0, 0.72],
      ], {
        sides: 6,
        paint: v => m.root([fx + dx * reach, 0, fz + dz * reach], UP, false).bind(0, 0).flex(0)
          .skin(0.18, 0.92, 0.4).ink(mixc(bronzeTone(pal), brassTone(pal), v * 0.7), 0.55 + 0.35 * v).glow(),
      })
    }
    return
  }

  if (style === 'plinth') {
    // Carved tiered hexagonal/octagonal dark stone & bronze architectural pedestal
    const sides = rng.pick([6, 8])
    const tiers = 3
    let curY = -H * 0.005
    for (let i = 0; i < tiers; i++) {
      const q = i / (tiers - 1)
      const tR = rad * mix(2.25, 1.15, q)
      const tH = H * mix(0.036, 0.026, q)
      turned(m, [fx, curY, fz], UP, 1, [
        [0, 0], [tR, tH * 0.08], [tR * 1.02, tH * 0.74], [tR * 0.9, tH * 0.96], [0, tH],
      ], {
        sides,
        paint: v => {
          const p = [fx, curY + v * tH, fz]
          const c = patinaColor(ctx, m, slateTone(pal), bronzeTone(pal), p, q * 0.5 + v * 0.3, 6, 0.32)
          m.root([fx, 0, fz], UP, false).bind(0, 0).flex(0).skin(0.22, 0.68, 0.14)
            .ink(c, 0.52 + 0.38 * (q * 0.5 + v * 0.5)).glow()
        },
      })
      curY += tH * 0.92
    }
    return
  }

  if (style === 'nouveau') {
    // Art Nouveau whiplash patinated bronze scrollwork feet with curved pad finials
    const legs = rng.int(4, 6)
    const reach = Math.max(rad * 2.6, H * rng.range(0.14, 0.21))
    turned(m, [fx, -H * 0.004, fz], UP, rad * 1.35, [
      [0, 0], [1.0, 0.12], [0.85, 0.45], [0.68, 0.85], [0, 0.95],
    ], {
      sides: 10,
      section: a => 1 + 0.12 * Math.cos(a * legs),
      paint: v => m.root([fx, 0, fz], UP, false).bind(0, 0).flex(0).skin(0.18, 0.86, 0.32)
        .ink(patinaColor(ctx, m, bronzeTone(pal), patinaTone(pal), [fx, v * rad, fz], v, 6, 0.42), 0.52 + 0.38 * v).glow(),
    })
    for (let i = 0; i < legs; i++) {
      const a = a0 + (i / legs) * TAU + rng.range(-0.12, 0.12)
      const curveSign = i % 2 === 0 ? 1 : -1
      const pts = []
      const nS = ctx.k(12, 7)
      for (let j = 0; j <= nS; j++) {
        const t = j / nS
        const ang = a + curveSign * Math.sin(t * Math.PI * 1.1) * 0.42
        const rr = mix(rad * 0.55, reach, Math.pow(t, 0.88))
        const yy = (1 - t) * (1 - t) * H * 0.075 + Math.sin(t * Math.PI) * H * 0.022 + H * 0.004
        pts.push([fx + Math.cos(ang) * rr, yy, fz + Math.sin(ang) * rr])
      }
      tube(m, pts, {
        sides: ctx.sides(6), cap: 'round', keepRoot: true,
        radius: t => rad * mix(0.46, 0.12, t) * (1 + 0.4 * Math.exp(-(((t - 0.92) * 8) ** 2))),
        paint: (t, ang, p) => {
          m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.18, 0.88, 0.34)
            .ink(patinaColor(ctx, m, leadTone(pal), patinaTone(pal), p, t, 7, 0.38), 0.52 + 0.36 * (1 - t * 0.4)).glow()
        },
      })
    }
    return
  }

  if (style === 'sprawl') {
    // Dark gnarled knuckled sprawling root tendrils hugging the earth (zero neon glow)
    const legs = rng.int(5, 7)
    const reach = Math.max(rad * 2.8, H * rng.range(0.16, 0.25))
    for (let i = 0; i < legs; i++) {
      const a = a0 + (i / legs) * TAU + rng.range(-0.22, 0.22)
      const bend = rng.range(-0.65, 0.65)
      const l = reach * rng.range(0.75, 1.18)
      const nS = ctx.k(12, 7)
      const pts = []
      for (let j = 0; j <= nS; j++) {
        const t = j / nS
        const ang = a + bend * t * t + Math.sin(t * 5 + i) * 0.12
        const rr = rad * 0.42 + l * t
        const yy = (1 - t) ** 2.1 * H * 0.09 + Math.max(0, Math.sin(t * Math.PI * 2 + i)) * rad * 0.14 + H * 0.002
        pts.push([fx + Math.cos(ang) * rr, yy, fz + Math.sin(ang) * rr])
      }
      tube(m, pts, {
        sides: ctx.sides(7), cap: 'point', keepRoot: true,
        radius: t => Math.max(H * 0.004, rad * mix(0.56, 0.08, t ** 0.85) * (1 + 0.14 * Math.sin(t * 15 + i))),
        paint: (t, ang, p) => {
          m.root([p[0], 0, p[2]], UP, false).bind(0, 0).flex(0).skin(0.28, 0.5, 0.1)
            .ink(patinaColor(ctx, m, pal.stemAt(0.08 + t * 0.22), bronzeTone(pal), p, t, 6, 0.35), 0.48 + 0.4 * (1 - t * 0.35)).glow()
        },
      })
    }
    return
  }

  // Default 'buttress': Tall furrowed living bone-wood buttress root fins snaking away from the trunk
  const fins = rng.int(5, 7)
  const reach = Math.max(rad * 2.7, H * rng.range(0.17, 0.26))
  for (let i = 0; i < fins; i++) {
    const a = a0 + (i / fins) * TAU + rng.range(-0.2, 0.2)
    const bend = rng.range(-0.8, 0.8)
    const l = reach * rng.range(0.78, 1.15)
    const hi = H * rng.range(0.11, 0.19)
    const spine = v => {
      const ang = a + bend * v * v + Math.sin(v * 5 + i) * 0.12
      return [fx + Math.cos(ang) * (rad * 0.35 + l * v), fz + Math.sin(ang) * (rad * 0.35 + l * v), ang]
    }
    surface(m, ctx.k(14, 8), ctx.k(12, 7), (u, v) => {
      const [x, z, ang] = spine(v)
      const th = u * TAU
      const h = hi * (1 - v) ** 1.65 + H * 0.005
      const w = rad * 0.26 * (1 - v * 0.72)
      const up = Math.sin(th) * 0.5 + 0.5
      const k = Math.cos(th) * w * (1.55 - up * 1.1)
      return [x - Math.sin(ang) * k, up * h - H * 0.003, z + Math.cos(ang) * k]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const crest = Math.sin(u * TAU) * 0.5 + 0.5
        const baseC = mixc(pal.stemAt(0.08 + v * 0.28), boneTone(pal), 0.28 * crest)
        m.root([fx, 0, fz], UP, false).bind(0, 0).flex(0).skin(0.28, 0.52, 0.1)
          .ink(patinaColor(ctx, m, baseC, bronzeTone(pal), p, v, 6, 0.3), 0.48 + 0.45 * smooth(0, hi * 0.55, p[1])).glow()
      },
    })
  }
}

/**
 * Zero-tear grounded/branched structural stem/trunk tube:
 * Writes per-ring `m.root(q, UP, false).bind(mix(f0, f1, t), ph).flex(0)` so every ring sways smoothly
 * and child branches/assemblies match exact `(flex, ph)` at any attachment point with 0% drift!
 */
function drawBoundStem(ctx, m, pts, r0, r1, f1, ph = 0, opts = {}) {
  const { pal } = ctx
  m._asm = null
  const densePts = pts.length < 4 ? curve(pts.length === 2 ? [pts[0], lerp(pts[0], pts[1], 0.5), pts[1]] : pts, 6) : pts
  const fs = frames(densePts)
  const f0 = opts.f0 ?? 0
  const style = opts.style ?? 'wood'
  const sides = opts.sides ?? ctx.sides(9)
  const flutes = opts.flutes ?? 5
  const flare = opts.flare ?? 0.34
  const facets = opts.facets ?? 0
  m.at()
  tube(m, fs, {
    sides, cap: opts.cap ?? 'round', keepRoot: true, facets,
    radius: t => mix(r0, r1, t) * (1 + flare * (1 - smooth(0, 0.22, t))),
    section: flutes ? (a, t) => 1 + (0.055 + 0.055 * (1 - t)) * Math.cos(a * flutes + t * 4.5) : undefined,
    paint: (t, a, p) => {
      const f = sampleFrames(fs, t)
      const rib = 0.5 + 0.5 * Math.cos(a * (flutes || 4) + t * 4.5)
      let col, accent, soft = 0.28, gloss = 0.58, pearl = 0.12
      if (style === 'brass') {
        col = mixc(bronzeTone(pal), brassTone(pal), 0.24 + 0.48 * t + rib * 0.18)
        accent = patinaTone(pal)
        soft = 0.18; gloss = 0.9; pearl = 0.36
      } else if (style === 'copper') {
        col = mixc(bronzeTone(pal), copperTone(pal), 0.28 + 0.46 * t + rib * 0.16)
        accent = patinaTone(pal)
        soft = 0.2; gloss = 0.88; pearl = 0.34
      } else if (style === 'lead') {
        col = mixc(leadTone(pal), bronzeTone(pal), 0.18 + 0.24 * t + rib * 0.14)
        accent = patinaTone(pal)
        soft = 0.14; gloss = 0.78; pearl = 0.18
      } else if (style === 'bone') {
        col = mixc(pal.stemAt(0.18 + t * 0.38), boneTone(pal), 0.42 + rib * 0.22)
        accent = bronzeTone(pal)
        soft = 0.34; gloss = 0.52; pearl = 0.1
      } else if (style === 'mercury') {
        col = mixc(leadTone(pal), mercuryTone(pal), 0.22 + 0.58 * t)
        accent = slateTone(pal)
        soft = 0.1; gloss = 0.96; pearl = 0.76
      } else {
        col = pal.stemAt(0.14 + t * 0.54 + rib * 0.08)
        accent = bronzeTone(pal)
      }
      const marked = patinaColor(ctx, m, col, accent, p, t, 6.5, 0.32)
      const ao = clamp(ctx.ground(p) * (0.58 + 0.42 * t) * (0.82 + 0.18 * rib))
      m.root(f.o, UP, false).bind(mix(f0, f1, t), ph).flex(0).skin(soft, gloss, pearl).ink(marked, ao).glow()
    },
  })
  // Clear assembly flag at end of drawBoundStem / after assembly usage
  m.at()
  return fs
}

/**
 * Open a rigid, zero-tear architectural assembly attached at frame `f` with scale `scale`.
 * Every vertex written inside the assembly sets its pivot to its own world position (`P === R`, axis = UP, part = false)
 * with the exact parent `(bindFlex, ph)` and `flex = 0`, preventing radial breath/throb expansion drift
 * and locking all internal parts to 0.00% drift under wind, restless, wave, breath, throb, beat, and winter.
 */
function beginAssembly(m, f, scale, bindFlex, ph) {
  m.at(f, scale).head(false)
  m._asm = { bind: bindFlex, ph }
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
}

/** End rigid assembly mode and reset mesh transform. */
function endAssembly(m) {
  m._asm = null
  m.at()
}

/** Lock the current vertex to exact rigid-body world pivot `P === R` inside an active assembly. */
function lockRigid(m, p) {
  const a = m._asm
  if (!a) return
  const wp = m.world(p)
  m.r[0] = wp[0]; m.r[1] = wp[1]; m.r[2] = wp[2]
  m.r[3] = 0; m.r[4] = 1; m.r[5] = 0
  m.part = 0
  m.bind(a.bind, a.ph).flex(0)
}

/** Temporarily open a nested sub-frame inside the current rigid assembly without breaking root/bind! */
function withSubFrame(m, localOrigin, dir, fn, hint = null) {
  const savedF = m.f, savedK = m.k, savedR = m.r.slice(), savedPart = m.part, savedHeld = m.held
  const worldO = m.world(localOrigin)
  const worldDir = norm([
    savedF.x[0] * dir[0] + savedF.y[0] * dir[1] + savedF.z[0] * dir[2],
    savedF.x[1] * dir[0] + savedF.y[1] * dir[1] + savedF.z[1] * dir[2],
    savedF.x[2] * dir[0] + savedF.y[2] * dir[1] + savedF.z[2] * dir[2],
  ])
  const worldHint = hint ? norm([
    savedF.x[0] * hint[0] + savedF.y[0] * hint[1] + savedF.z[0] * hint[2],
    savedF.x[1] * hint[0] + savedF.y[1] * hint[1] + savedF.z[1] * hint[2],
    savedF.x[2] * hint[0] + savedF.y[2] * hint[1] + savedF.z[2] * hint[2],
  ]) : undefined
  m.at(frame(worldO, worldDir, worldHint), savedK).head(false)
  m.r = savedR; m.part = savedPart; m.held = true
  fn()
  m.f = savedF; m.k = savedK; m.r = savedR; m.part = savedPart; m.held = savedHeld
}

/** Draw a closed lathe surface (either clear glass or solid) in the current assembly coordinate space. */
function drawLathe(m, p, dir, size, profile, { sides = 12, glass = false, paint, section } = {}) {
  const f = frame(p, dir)
  const nv = profile.length - 1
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
    loop: true, glass: !!glass,
    paint: (u, v, pt) => {
      lockRigid(m, pt)
      paint?.(v, u * TAU, pt)
    },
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
    paint: (u, v, pt) => {
      lockRigid(m, pt)
      paintFn(v, u, pt)
    },
  })
}

/** Subdivide sparse strut polylines so mid-span attachments always share nearby vertices, and lock rigid assembly pivots. */
function drawStrut(m, pts, r, sides, paintFn) {
  let dense = pts
  if (pts.length <= 3) {
    dense = []
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]
      const segs = Math.max(3, Math.min(8, Math.ceil(len(sub(b, a)) / Math.max(0.025, r * 4))))
      for (let k = 0; k < segs; k++) dense.push(lerp(a, b, k / segs))
    }
    dense.push(pts[pts.length - 1])
  }
  tube(m, dense, {
    sides, cap: 'round', keepRoot: true,
    radius: () => r,
    paint: (t, a, p) => {
      lockRigid(m, p)
      paintFn(t, a, p)
    },
  })
}

/** Rigid-assembly-safe tube wrapper so curved glass/brass tubes inside assemblies have 0.00% internal drift. */
function asmTube(m, pts, opts) {
  const userPaint = opts.paint
  return tube(m, pts, {
    ...opts, keepRoot: true,
    paint: (t, a, p, n) => {
      lockRigid(m, p)
      userPaint?.(t, a, p, n)
    },
  })
}

/** Paint helper for patinated brass/bronze fittings (0 glow, rich dark-to-gold shading). */
function paintBrass(ctx, m, v, p = [0, 0, 0], darkBias = 0) {
  const { pal } = ctx
  const c = mixc(bronzeTone(pal), brassTone(pal), clamp(0.18 + v * 0.65 - darkBias * 0.2))
  const mk = patinaColor(ctx, m, c, patinaTone(pal), p, v, 7, 0.28)
  m.skin(0.18, 0.92, 0.42).ink(mk, 0.56 + 0.42 * v).glow()
}

/** Paint helper for dark wrought-iron / antique leadwork (0 glow). */
function paintLead(ctx, m, v, p = [0, 0, 0]) {
  const { pal } = ctx
  const c = mixc(leadTone(pal), bronzeTone(pal), 0.14 + v * 0.22)
  const mk = patinaColor(ctx, m, c, patinaTone(pal), p, v, 7.5, 0.24)
  m.skin(0.14, 0.82, 0.18).ink(mk, 0.55 + 0.35 * v).glow()
}

// ============================================================================
// ARCHETYPE 1: ALCHEMICAL ALEMBIC & GLASS CONDENSER FLORA
// ============================================================================

function drawBoilingFlask(ctx, m, center, R, opts = {}) {
  const { pal, lit } = ctx
  const sides = ctx.k(16, 10)
  const liquidLevel = opts.liquidLevel ?? 0.52
  const elixirHue = opts.elixirHue ?? 0
  const pear = !!opts.pear
  const elixirCol = elixirHue ? tune(pal.glow2, 0, 1.05, elixirHue) : pal.glow2
  const deepElixir = elixirHue ? tune(pal.discAt(0.35), 0, 1.0, elixirHue) : pal.throat
  const vaporCol = elixirHue ? tune(pal.glow, 0, 1.0, elixirHue * 0.5) : pal.glow

  // Internal pedicel stalk anchoring the glowing elixir core & rising bubbles (zero floating!)
  drawStrut(m, [
    [center[0], center[1], center[2]],
    [center[0], center[1] + R * 0.48, center[2]],
    [center[0], center[1] + R * 1.15, center[2]],
  ], R * 0.052, 5, t => {
    m.skin(0.55, 0.9, 0.3).ink(mixc(deepElixir, elixirCol, t)).glow(elixirCol, (0.35 + 0.4 * t) * lit)
  })

  // Deeply shaded glowing elixir pool inside lower flask (vivid internal core, crisp meniscus glow)
  const liqProf = [
    [0, 0.08], [0.56, 0.14], [0.82, 0.32], [0.86, 0.52], [0.78, 0.52 + liquidLevel * 0.36],
    [0.48, 0.52 + liquidLevel * 0.42], [0, 0.52 + liquidLevel * 0.4],
  ]
  drawLathe(m, center, UP, R, liqProf, {
    sides: Math.max(8, sides - 2), glass: false,
    paint: v => {
      const meniscus = smooth(0.65, 0.95, v)
      const col = mixc(deepElixir, elixirCol, 0.3 + v * 0.65)
      m.skin(0.75, 0.96, 0.25).ink(col, 0.55 + 0.45 * v)
        .glow(meniscus > 0.45 ? vaporCol : elixirCol, (0.48 + 0.42 * meniscus) * lit)
    },
  })

  // Rising glowing vapor bubbles threaded along the axial stalk
  for (let b = 0; b < 3; b++) {
    const by = center[1] + R * (0.94 + b * 0.2)
    drawLathe(m, [center[0], by - R * 0.08, center[2]], UP, R * (0.115 - b * 0.022), PROFILES.ball, {
      sides: 6,
      paint: v => m.skin(0.84, 0.96, 0.4).ink(pal.tip).glow(vaporCol, (0.65 + 0.3 * v) * lit),
    })
  }

  // Patinated dark bronze cradle cup at base + riveted brass meridian cage + neck flange collar (0 glow!)
  drawLathe(m, [center[0], center[1] - R * 0.04, center[2]], UP, R * 0.58, [
    [0, 0], [0.82, 0.06], [1.02, 0.24], [0.92, 0.44], [0, 0.46],
  ], {
    sides: Math.max(8, sides - 2),
    paint: v => paintBrass(ctx, m, v, [center[0], center[1] + v * R * 0.3, center[2]], 0.25),
  })
  // 2 equatorial/meridian thin brass cage bands hugging the bulb for authentic museum glassware craft
  if (opts.caged !== false) {
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI * 0.5
      const cPts = []
      const nB = 10
      for (let j = 0; j <= nB; j++) {
        const th = mix(-0.35, 1.15, j / nB)
        const rr = R * 1.015 * Math.cos(th)
        const yy = center[1] + R * (0.58 + Math.sin(th) * 0.56)
        cPts.push([center[0] + Math.cos(a) * rr, yy, center[2] + Math.sin(a) * rr])
      }
      drawStrut(m, cPts, R * 0.026, 4, t => paintBrass(ctx, m, t, cPts[Math.min(nB, Math.round(t * nB))], 0.15))
    }
  }
  drawLathe(m, [center[0], center[1] + R * (pear ? 1.56 : 1.48), center[2]], UP, R * 0.34, [
    [0, 0], [0.95, 0.08], [1.08, 0.28], [0.95, 0.48], [0, 0.52],
  ], {
    sides: Math.max(8, sides - 2),
    paint: v => paintBrass(ctx, m, 0.35 + v * 0.6, [center[0], center[1] + R * 1.5, center[2]]),
  })

  // Crisp clear outer blown-glass flask (restrained thin glass glint, ZERO neon washout!)
  drawLathe(m, center, UP, R, pear ? PROF_PEAR_FLASK : PROF_FLASK, {
    sides, glass: true,
    paint: (v, a) => {
      const specBar = Math.pow(Math.abs(Math.cos(a * 2 + 0.4)), 14) * 0.14
      const rimHint = smooth(0.84, 1, v) * 0.08
      const gCol = mixc(slateTone(pal), glassTone(pal), 0.38 + v * 0.42)
      m.skin(0.84, 0.99, 0.42).ink(gCol, 0.65 + 0.3 * v).glow(vaporCol, (specBar + rimHint) * lit)
    },
  })
}

function buildAlchemical(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'alembic'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.22

  // -------------------------------------------------------------------------
  // 1a. ALEMBIC: 4 distinct seed plans!
  // -------------------------------------------------------------------------
  if (variant === 'alembic') {
    const plan = ctx.once('plan', r => r.weighted({ monument: 3, distilltree: 3, gooseneck: 3, racktower: 3 }))

    if (plan === 'distilltree') {
      // Multi-flask branching distillation tree: 3-4 unequal boiling flasks linked by curved glass siphons!
      drawSurrealBase(ctx, m, H, H * 0.095, 'sprawl')
      const leanA = rng.range(0, TAU)
      const trunkPts = curve([
        [0, -H * 0.006, 0],
        [Math.cos(leanA) * H * 0.04, hTot * 0.2, Math.sin(leanA) * H * 0.04],
        [-Math.cos(leanA) * H * 0.03, hTot * 0.42, -Math.sin(leanA) * H * 0.03],
        [0, hTot * 0.58, 0],
      ], 12)
      const fs = drawBoundStem(ctx, m, trunkPts, H * 0.068, H * 0.034, stemFlex, 0, { style: 'copper', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R0 = H * 0.165 * tipS

      // Crown hero boiling flask + helm
      beginAssembly(m, frame(topF.o, UP, [1, 0, 0]), 1, stemFlex, 0)
      drawBoilingFlask(ctx, m, [0, 0, 0], R0, { liquidLevel: 0.64 })
      drawLathe(m, [0, R0 * 1.88, 0], UP, R0 * 0.4, [
        [0, 0], [0.75, 0.12], [1.0, 0.45], [0.88, 0.82], [0.42, 1.08], [0, 1.16],
      ], { sides: 10, paint: v => paintBrass(ctx, m, v, [0, R0 * 2, 0]) })
      m.at()

      // 3-4 branching distillation arms holding staggered boiling flasks + siphon return tubes
      const nArms = rng.int(3, 4)
      for (let i = 0; i < nArms; i++) {
        const tA = mix(0.36, 0.78, i / Math.max(1, nArms - 1))
        const pf = sampleFrames(fs, tA)
        const a = leanA + (i / nArms) * TAU + rng.range(-0.22, 0.22)
        const reach = H * mix(0.28, 0.2, i / nArms) * tipS
        const rise = H * mix(0.06, 0.16, (i % 2) * 0.7 + 0.15)
        const fArm0 = tA * stemFlex
        const fArm1 = clamp(fArm0 + 0.06)
        const bPts = curve([
          pf.o,
          add(pf.o, [Math.cos(a) * reach * 0.5, rise * 0.35, Math.sin(a) * reach * 0.5]),
          add(pf.o, [Math.cos(a) * reach, rise, Math.sin(a) * reach]),
        ], 8)
        const bfs = drawBoundStem(ctx, m, bPts, H * 0.028, H * 0.018, fArm1, 0, { f0: fArm0, style: 'brass', flutes: 4, flare: 0.15 })
        const tipF = bfs[bfs.length - 1]
        const fR = R0 * mix(0.76, 0.58, i / nArms)

        beginAssembly(m, frame(tipF.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, fArm1, 0)
        drawBoilingFlask(ctx, m, [0, 0, 0], fR, { liquidLevel: 0.45 + (i % 2) * 0.22, elixirHue: (i + 1) * 65, pear: i % 2 === 1 })
        // Curved glass siphon arch curving inward toward central trunk
        const sPts = curve([
          [0, fR * 1.88, 0],
          [-fR * 0.25, fR * 2.45, 0],
          [-reach * 0.55, fR * 2.25, 0],
          [-reach * 0.92, fR * 1.15, 0],
        ], 10)
        tube(m, sPts, {
          sides: 6, cap: 'round', keepRoot: true,
          radius: t => fR * mix(0.12, 0.065, t),
          paint: t => {
            const c = tune(pal.glow2, 0, 1.0, (i + 1) * 65)
            m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), c, 0.45), 0.78).glow(c, (0.28 + 0.45 * Math.sin(t * Math.PI)) * lit)
          },
        })
        m.at()
      }
      return
    }

    if (plan === 'gooseneck') {
      // Dramatic asymmetric leaning arched crane-arm holding a tilted pear alembic + tiered catch basin!
      drawSurrealBase(ctx, m, H, H * 0.09, 'tripod')
      const leanA = rng.range(0, TAU)
      const dx = Math.cos(leanA), dz = Math.sin(leanA)
      const archReach = H * 0.24
      const stemPts = curve([
        [0, -H * 0.006, 0],
        [dx * archReach * 0.22, hTot * 0.22, dz * archReach * 0.22],
        [dx * archReach * 0.75, hTot * 0.46, dz * archReach * 0.75],
        [dx * archReach, hTot * 0.58, dz * archReach],
      ], 12)
      const fs = drawBoundStem(ctx, m, stemPts, H * 0.058, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R = H * 0.21 * tipS

      beginAssembly(m, frame(topF.o, UP, [-dx, 0, -dz]), 1, stemFlex, 0)
      withSubFrame(m, [0, 0, 0], norm([-0.24, 0.97, 0]), () => {
        drawBoilingFlask(ctx, m, [0, 0, 0], R, { liquidLevel: 0.68, pear: true })
        // Tall pointed gothic brass alembic helm
        drawLathe(m, [0, R * 1.98, 0], UP, R * 0.44, [
          [0, 0], [0.76, 0.1], [1.02, 0.4], [0.85, 0.85], [0.35, 1.3], [0, 1.55],
        ], { sides: 10, paint: v => paintBrass(ctx, m, v, [0, R * 2.1, 0]) })
      })
      // Sweeping long double-looped goose-neck curving across to the opposite side
      const neckPts = curve([
        [-R * 0.5, R * 2.22, 0],
        [R * 0.15, R * 2.68, R * 0.18],
        [R * 0.95, R * 2.48, -R * 0.12],
        [R * 1.65, R * 1.62, 0],
        [R * 1.92, R * 0.62, 0],
      ], 16)
      tube(m, neckPts, {
        sides: ctx.sides(7), cap: 'round', keepRoot: true,
        radius: t => R * mix(0.14, 0.052, t),
        paint: t => {
          const isBrass = t < 0.22
          m.skin(isBrass ? 0.18 : 0.84, 0.97, 0.45)
            .ink(isBrass ? brassTone(pal) : mixc(glassTone(pal), pal.glow2, t * 0.55), 0.8)
            .glow(pal.glow2, isBrass ? 0 : (0.22 + 0.52 * t) * lit)
        },
      })
      const sp = neckPts[neckPts.length - 1]
      const cupPos = [sp[0], sp[1] - R * 0.55, sp[2]]
      // Curved wrought-iron cantilever crane brace back to the flask foot
      drawStrut(m, curve([[0, R * 0.05, 0], [R * 0.88, -R * 0.18, 0], [R * 1.6, cupPos[1] - R * 0.15, 0], cupPos], 10), R * 0.055, 6, t => paintLead(ctx, m, t))
      drawStrut(m, [sp, [cupPos[0], cupPos[1] + R * 0.18, cupPos[2]]], R * 0.025, 5, () => {
        m.skin(0.86, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, 0.85 * lit)
      })
      drawLathe(m, cupPos, UP, R * 0.42, [
        [0, 0], [0.5, 0.08], [0.9, 0.36], [1.04, 0.78], [0.84, 0.84], [0.46, 0.46], [0, 0.38],
      ], {
        sides: 10,
        paint: v => v > 0.65
          ? m.skin(0.84, 0.96, 0.3).ink(pal.glow2).glow(pal.glow2, 0.78 * lit)
          : paintBrass(ctx, m, v, cupPos),
      })
      m.at()
      return
    }

    if (plan === 'racktower') {
      // Coiled laboratory gantry rack tower: twin vertical brass rails holding 2 stacked flasks + helical coil!
      drawSurrealBase(ctx, m, H, H * 0.095, 'plinth')
      const baseH = hTot * 0.12
      const fs = drawBoundStem(ctx, m, [[0, -H * 0.005, 0], [0, baseH * 0.5, 0], [0, baseH, 0]], H * 0.075, H * 0.055, stemFlex * 0.6, 0, { style: 'lead', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R = H * 0.165 * tipS
      const towerH = hTot * 0.76

      beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.6, 0)
      // Twin dark-bronze gantry rails + crossbars
      for (const s of [-1, 1]) {
        drawStrut(m, [[s * R * 1.18, 0, 0], [s * R * 1.12, towerH * 0.5, 0], [s * R * 0.86, towerH, 0]], R * 0.075, 6, t => paintLead(ctx, m, t))
      }
      for (const fy of [0.06, 0.48, 0.94]) {
        const w = mix(1.18, 0.86, fy) * R
        drawStrut(m, [[-w, towerH * fy, 0], [0, towerH * fy, 0], [w, towerH * fy, 0]], R * 0.06, 6, t => paintBrass(ctx, m, t))
      }
      // Lower primary boiling flask + upper secondary distillation flask
      drawBoilingFlask(ctx, m, [0, towerH * 0.06, 0], R * 0.92, { liquidLevel: 0.72, elixirHue: 0 })
      drawBoilingFlask(ctx, m, [0, towerH * 0.48, 0], R * 0.72, { liquidLevel: 0.52, elixirHue: 110, pear: true })
      // Helical vapor transfer tube coiling around the upper gantry connecting lower -> upper flask!
      const cPts = []
      const nC = ctx.k(32, 20)
      for (let i = 0; i <= nC; i++) {
        const t = i / nC
        const a = t * 2.5 * TAU
        const rad = R * (0.95 * Math.sin(t * Math.PI) + 0.18)
        cPts.push([Math.cos(a) * rad, mix(towerH * 0.38, towerH * 0.86, t), Math.sin(a) * rad])
      }
      tube(m, cPts, {
        sides: 5, cap: 'round', keepRoot: true,
        radius: () => R * 0.075,
        paint: t => {
          const c = mixc(pal.glow2, tune(pal.glow2, 0, 1.0, 110), t)
          m.skin(0.84, 0.98, 0.4).ink(mixc(glassTone(pal), c, 0.5)).glow(c, (0.35 + 0.45 * Math.sin(t * Math.PI)) * lit)
        },
      })
      // Finial pressure sphere atop the gantry arch
      drawLathe(m, [0, towerH * 0.9, 0], UP, R * 0.36, PROFILES.ball, {
        sides: 8, paint: v => paintBrass(ctx, m, v, [0, towerH, 0]),
      })
      m.at()
      return
    }

    // Plan 4: 'monument' — Monumental ornate cathedral alembic with curved brass stalk, helm, goose-neck & twin side chalice
    drawSurrealBase(ctx, m, H, H * 0.088, 'tripod')
    const leanA = rng.range(0, TAU)
    const lean = H * 0.11
    const stemPts = curve([
      [0, -H * 0.008, 0],
      [Math.cos(leanA) * lean * 0.35, hTot * 0.14, Math.sin(leanA) * lean * 0.35],
      [Math.cos(leanA) * lean * 0.72, hTot * 0.28, Math.sin(leanA) * lean * 0.72],
      [Math.cos(leanA) * lean * 0.4, hTot * 0.42, Math.sin(leanA) * lean * 0.4],
    ], 10)
    const fs = drawBoundStem(ctx, m, stemPts, H * 0.056, H * 0.032, stemFlex, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.23 * tipS

    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex, 0)
    drawBoilingFlask(ctx, m, [0, 0, 0], R, { liquidLevel: 0.62 })
    const helmY = R * 1.9
    drawLathe(m, [0, helmY - R * 0.05, 0], UP, R * 0.44, [
      [0, 0], [0.72, 0.1], [1.04, 0.42], [0.92, 0.78], [0.46, 1.04], [0.18, 1.24], [0, 1.38],
    ], {
      sides: ctx.k(14, 8),
      paint: v => paintBrass(ctx, m, 0.22 + v * 0.72, [0, helmY + v * R * 0.4, 0]),
    })
    const neckPts = curve([
      [0, helmY + R * 0.32, 0],
      [R * 0.28, helmY + R * 0.74, 0],
      [R * 0.94, helmY + R * 0.76, 0],
      [R * 1.48, helmY + R * 0.2, 0],
      [R * 1.72, helmY - R * 0.62, 0],
    ], 14)
    tube(m, neckPts, {
      sides: ctx.sides(8), cap: 'round', keepRoot: true,
      radius: t => R * mix(0.155, 0.052, t),
      paint: t => t < 0.25
        ? paintBrass(ctx, m, 0.3 + t * 2)
        : m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), pal.glow2, t * 0.5), 0.8).glow(pal.glow2, (0.18 + 0.55 * t) * lit),
    })
    const spoutTip = neckPts[neckPts.length - 1]
    drawLathe(m, spoutTip, DOWN, R * 0.15, PROF_DROP, {
      sides: 8,
      paint: v => m.skin(0.86, 0.99, 0.5).ink(mixc(pal.tip, pal.glow2, v)).glow(pal.glow2, (0.65 + 0.32 * v) * lit),
    })
    const cupPos = [spoutTip[0], spoutTip[1] - R * 0.52, spoutTip[2]]
    drawStrut(m, curve([[0, R * 0.1, 0], [R * 0.65, -R * 0.02, 0], [R * 1.32, cupPos[1] - R * 0.14, 0], cupPos], 10), R * 0.05, 6, t => paintBrass(ctx, m, t))
    drawStrut(m, [spoutTip, [cupPos[0], cupPos[1] + R * 0.18, cupPos[2]]], R * 0.025, 5, () => {
      m.skin(0.88, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, 0.88 * lit)
    })
    drawLathe(m, cupPos, UP, R * 0.36, [
      [0, 0], [0.46, 0.08], [0.85, 0.38], [1.02, 0.78], [0.82, 0.84], [0.45, 0.5], [0, 0.42],
    ], {
      sides: 10,
      paint: v => v > 0.68
        ? m.skin(0.84, 0.96, 0.3).ink(pal.glow2).glow(pal.glow2, 0.78 * lit)
        : paintBrass(ctx, m, v, cupPos),
    })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 1b. CONDENSER: 4 distinct plans (spire, twincolumn, branched, toroid)
  // -------------------------------------------------------------------------
  if (variant === 'condenser') {
    const plan = ctx.once('plan', r => r.weighted({ spire: 3, twincolumn: 3, branched: 3, toroid: 3 }))
    const drawCondenserColumn = (R, colH, turns, hueShift = 0) => {
      const c1 = hueShift ? tune(pal.glow2, 0, 1.0, hueShift) : pal.glow2
      const c2 = hueShift ? tune(pal.glow, 0, 1.0, hueShift * 0.6) : pal.glow
      const y0 = 0, y1 = colH
      const nCoil = ctx.k(52, 30)
      const coilPts = []
      for (let i = 0; i <= nCoil; i++) {
        const t = i / nCoil
        const a = t * turns * TAU
        const env = smooth(0, 0.08, t) * (1 - smooth(0.92, 1, t))
        const cr = R * 0.54 * env
        coilPts.push([Math.cos(a) * cr, mix(y0, y1, t), Math.sin(a) * cr])
      }
      tube(m, coilPts, {
        sides: ctx.sides(6), cap: 'round', keepRoot: true,
        radius: () => R * 0.11,
        paint: t => {
          const col = mixc(c1, c2, t)
          m.skin(0.82, 0.98, 0.42).ink(mixc(pal.tip, col, 0.65)).glow(col, (0.55 + 0.38 * Math.sin(t * Math.PI)) * lit)
        },
      })
      for (const cy of [y0 + R * 0.06, y1 - R * 0.08]) {
        drawLathe(m, [0, cy - R * 0.12, 0], UP, R * 0.96, [
          [0, 0], [0.96, 0.06], [1.06, 0.24], [0.96, 0.42], [0, 0.46],
        ], { sides: 10, paint: v => paintBrass(ctx, m, 0.25 + v * 0.65) })
      }
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + 0.4
        const rx = Math.cos(a) * R * 0.94, rz = Math.sin(a) * R * 0.94
        drawStrut(m, [[rx, y0, rz], [rx, y1, rz]], R * 0.05, 5, t => paintLead(ctx, m, t))
      }
      const jacketProf = [[0, 0], [0.76, 0.02], [0.88, 0.06], [0.88, 0.94], [0.76, 0.98], [0, 1.0]]
      drawLathe(m, [0, y0, 0], UP, 1, jacketProf.map(([r, y]) => [r * R, y * colH]), {
        sides: ctx.k(14, 9), glass: true,
        paint: (v, a) => {
          const glint = Math.pow(Math.abs(Math.cos(a * 2 + v * 2.5)), 14) * 0.15
          m.skin(0.86, 0.99, 0.44).ink(mixc(slateTone(pal), glassTone(pal), 0.5), 0.72).glow(c2, glint * lit)
        },
      })
      drawLathe(m, [0, y1 - R * 0.04, 0], UP, R * 0.42, PROFILES.ball, {
        sides: 8, paint: v => m.skin(0.82, 0.96, 0.4).ink(mixc(pal.disc, pal.tip, v)).glow(c1, (0.55 + 0.35 * v) * lit),
      })
    }

    if (plan === 'twincolumn') {
      // Twin staggered glass condenser columns bridged by overhead vapor arch
      drawSurrealBase(ctx, m, H, H * 0.095, 'plinth')
      const fs = drawBoundStem(ctx, m, [[0, -H * 0.005, 0], [0, hTot * 0.14, 0]], H * 0.078, H * 0.056, stemFlex * 0.65, 0, { style: 'lead', flutes: 6 })
      const baseF = fs[fs.length - 1]
      const R = H * 0.13 * tipS
      beginAssembly(m, frame(baseF.o, UP), 1, stemFlex * 0.65, 0)
      drawStrut(m, [[-R * 1.45, R * 0.2, 0], [0, 0, 0], [R * 1.45, R * 0.55, 0]], R * 0.16, 6, t => paintBrass(ctx, m, t))
      withSubFrame(m, [-R * 1.45, R * 0.2, 0], UP, () => {
        drawBoilingFlask(ctx, m, [0, 0, 0], R * 0.85, { liquidLevel: 0.7 })
        withSubFrame(m, [0, R * 1.4, 0], UP, () => drawCondenserColumn(R * 0.92, hTot * 0.54, 5, 0))
      })
      withSubFrame(m, [R * 1.45, R * 0.55, 0], UP, () => {
        drawBoilingFlask(ctx, m, [0, 0, 0], R * 0.72, { liquidLevel: 0.5, elixirHue: 120 })
        withSubFrame(m, [0, R * 1.2, 0], UP, () => drawCondenserColumn(R * 0.78, hTot * 0.42, 4, 120))
      })
      // Overhead glass vapor bridge joining both column tops
      const brPts = curve([
        [-R * 1.45, R * 1.6 + hTot * 0.54, 0],
        [-R * 0.6, R * 2.1 + hTot * 0.62, 0],
        [R * 0.65, R * 2.0 + hTot * 0.58, 0],
        [R * 1.45, R * 1.75 + hTot * 0.42, 0],
      ], 14)
      tube(m, brPts, {
        sides: 6, cap: 'round', keepRoot: true, radius: () => R * 0.14,
        paint: t => m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), pal.glow2, 0.45)).glow(pal.glow2, (0.35 + 0.45 * Math.sin(t * Math.PI)) * lit),
      })
      m.at()
      return
    }

    if (plan === 'branched') {
      // Central boiler trunk forking into 3 tilted radiating Graham condenser arms
      drawSurrealBase(ctx, m, H, H * 0.09, 'tripod')
      const fs = drawBoundStem(ctx, m, [[0, -H * 0.005, 0], [0, hTot * 0.24, 0]], H * 0.072, H * 0.05, stemFlex * 0.75, 0, { style: 'brass', flutes: 6 })
      const baseF = fs[fs.length - 1]
      const R = H * 0.135 * tipS
      beginAssembly(m, frame(baseF.o, UP), 1, stemFlex * 0.75, 0)
      drawBoilingFlask(ctx, m, [0, 0, 0], R * 1.15, { liquidLevel: 0.72 })
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rng.range(-0.15, 0.15)
        const tilt = i === 0 ? 0.12 : 0.42
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        withSubFrame(m, [Math.cos(a) * R * 0.28, R * 1.65, Math.sin(a) * R * 0.28], dir, () => {
          drawCondenserColumn(R * (i === 0 ? 0.88 : 0.72), hTot * (i === 0 ? 0.48 : 0.38), i === 0 ? 5 : 4, i * 55)
        })
      }
      m.at()
      return
    }

    if (plan === 'toroid') {
      // Leaning serpentine Allihn-style beaded condenser column + side reflux flask!
      drawSurrealBase(ctx, m, H, H * 0.088, 'nouveau')
      const leanA = rng.range(0, TAU)
      const fs = drawBoundStem(ctx, m, curve([
        [0, -H * 0.005, 0],
        [Math.cos(leanA) * H * 0.06, hTot * 0.16, Math.sin(leanA) * H * 0.06],
        [Math.cos(leanA) * H * 0.09, hTot * 0.28, Math.sin(leanA) * H * 0.09],
      ], 8), H * 0.068, H * 0.044, stemFlex * 0.85, 0, { style: 'copper', flutes: 6 })
      const baseF = fs[fs.length - 1]
      const R = H * 0.15 * tipS
      const colH = hTot * 0.56
      beginAssembly(m, frame(baseF.o, UP, [Math.cos(leanA), 0, Math.sin(leanA)]), 1, stemFlex * 0.85, 0)
      drawBoilingFlask(ctx, m, [0, 0, 0], R * 0.9, { liquidLevel: 0.65, pear: true })
      // Beaded Allihn inner bulb-column inside tilted glass sleeve
      withSubFrame(m, [0, R * 1.48, 0], norm([-0.22, 0.97, 0]), () => {
        drawStrut(m, [[0, 0, 0], [0, colH, 0]], R * 0.08, 6, t => {
          m.skin(0.84, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, (0.55 + 0.35 * t) * lit)
        })
        for (let b = 0; b < 5; b++) {
          const by = mix(colH * 0.12, colH * 0.84, b / 4)
          drawLathe(m, [0, by - R * 0.28, 0], UP, R * 0.34, PROFILES.ball, {
            sides: 9,
            paint: v => m.skin(0.8, 0.96, 0.42).ink(mixc(pal.disc, pal.glow2, 0.4 + v * 0.5)).glow(pal.glow2, (0.5 + 0.4 * Math.sin(v * Math.PI)) * lit),
          })
        }
        drawLathe(m, [0, 0, 0], UP, 1, [[0, 0], [0.85 * R, 0.04 * colH], [0.9 * R, 0.96 * colH], [0, colH]], {
          sides: ctx.k(14, 9), glass: true,
          paint: (v, a) => m.skin(0.86, 0.99, 0.45).ink(glassTone(pal), 0.72).glow(pal.glow, Math.pow(Math.abs(Math.cos(a * 2)), 12) * 0.16 * lit),
        })
        for (const cy of [colH * 0.04, colH * 0.94]) {
          drawLathe(m, [0, cy - R * 0.1, 0], UP, R * 0.96, [[0, 0], [0.96, 0.08], [1.05, 0.3], [0.95, 0.5], [0, 0.54]], {
            sides: 10, paint: v => paintBrass(ctx, m, v),
          })
        }
      })
      m.at()
      return
    }

    // Plan 4: 'spire' — Classic tall Graham spiral cooling coil inside clear condenser jacket + coolant nozzles
    drawSurrealBase(ctx, m, H, H * 0.09, 'tripod')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.015, hTot * 0.09, 0], [0, hTot * 0.19, 0]], 6), H * 0.072, H * 0.048, stemFlex * 0.75, 0, { style: 'brass', flutes: 6 })
    const baseF = fs[fs.length - 1]
    const R = H * 0.16 * tipS
    const colH = hTot * 0.62
    beginAssembly(m, frame(baseF.o, UP, baseF.x), 1, stemFlex * 0.75, 0)
    drawBoilingFlask(ctx, m, [0, 0, 0], R * 0.82, { liquidLevel: 0.7 })
    const y0 = R * 1.35
    withSubFrame(m, [0, y0, 0], UP, () => drawCondenserColumn(R, colH, spec.turns ?? 6, 0))
    for (const [sideSign, ny] of [[1, y0 + colH * 0.24], [-1, y0 + colH * 0.76]]) {
      const nPts = curve([[0, ny, 0], [sideSign * R * 0.95, ny, 0], [sideSign * R * 1.48, ny + sideSign * R * 0.16, 0], [sideSign * R * 1.65, ny - R * 0.36, 0]], 8)
      tube(m, nPts, {
        sides: 6, cap: 'round', keepRoot: true, radius: t => R * mix(0.12, 0.07, t),
        paint: t => t < 0.3 ? paintBrass(ctx, m, t * 2) : m.skin(0.84, 0.98, 0.45).ink(glassTone(pal), 0.78).glow(pal.glow, 0.28 * t * lit),
      })
    }
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 1c. RETORT: 4 distinct plans (bouquet, cascade, archway, candelabra)
  // -------------------------------------------------------------------------
  if (variant === 'retort') {
    const plan = ctx.once('plan', r => r.weighted({ bouquet: 3, cascade: 3, archway: 3, candelabra: 3 }))

    const drawSingleRetort = (R, hueOff, spoutDir = 1) => {
      drawLathe(m, [0, -R * 0.06, 0], UP, R * 0.64, [
        [0, 0], [0.88, 0.1], [1.02, 0.32], [0.85, 0.5], [0, 0.48],
      ], { sides: 10, paint: v => paintBrass(ctx, m, v, [0, 0, 0], 0.2) })
      drawStrut(m, [[0, 0, 0], [0, R * 0.72, 0]], R * 0.075, 5, t => {
        const eCol = tune(pal.glow2, 0, 1.0, hueOff)
        m.skin(0.78, 0.95, 0.3).ink(eCol).glow(eCol, (0.5 + 0.4 * t) * lit)
      })
      drawLathe(m, [0, R * 0.1, 0], UP, R * 0.72, [
        [0, 0], [0.76, 0.16], [0.96, 0.46], [0.84, 0.76], [0.42, 0.92], [0, 0.94],
      ], {
        sides: 10,
        paint: v => {
          const eCol = tune(pal.glow2, 0, 1.02, hueOff)
          m.skin(0.78, 0.96, 0.25).ink(mixc(pal.throat, eCol, 0.35 + v * 0.6), 0.6 + 0.4 * v).glow(eCol, (0.55 + 0.35 * v) * lit)
        },
      })
      drawLathe(m, [0, 0, 0], UP, R, PROF_RETORT_BULB, {
        sides: ctx.k(14, 9), glass: true,
        paint: (v, a) => m.skin(0.85, 0.99, 0.44).ink(mixc(slateTone(pal), glassTone(pal), 0.45 + v * 0.35), 0.74)
          .glow(pal.glow, Math.pow(Math.abs(Math.cos(a * 2)), 12) * 0.14 * lit),
      })
      const swanPts = curve([
        [0, R * 1.18, 0],
        [spoutDir * R * 0.34, R * 1.48, 0],
        [spoutDir * R * 0.95, R * 1.32, 0],
        [spoutDir * R * 1.45, R * 0.66, 0],
        [spoutDir * R * 1.66, -R * 0.28, 0],
      ], 12)
      tube(m, swanPts, {
        sides: ctx.sides(7), cap: 'round', keepRoot: true,
        radius: t => R * mix(0.26, 0.052, Math.pow(t, 0.75)),
        paint: t => m.skin(0.84, 0.98, 0.46).ink(mixc(glassTone(pal), pal.tip, t * 0.45), 0.8).glow(pal.glow2, (0.14 + 0.55 * t) * lit),
      })
      drawLathe(m, swanPts[swanPts.length - 1], DOWN, R * 0.15, PROF_DROP, {
        sides: 7, paint: v => m.skin(0.86, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, (0.68 + 0.28 * v) * lit),
      })
    }

    if (plan === 'cascade') {
      // Tiered waterfall retort cascade: 3 staggered retorts pouring progressively downward!
      drawSurrealBase(ctx, m, H, H * 0.095, 'sprawl')
      const yaw = rng.range(0, TAU)
      const dx = Math.cos(yaw), dz = Math.sin(yaw)
      const fs = drawBoundStem(ctx, m, curve([
        [0, -H * 0.006, 0], [-dx * H * 0.08, hTot * 0.32, -dz * H * 0.08], [-dx * H * 0.05, hTot * 0.68, -dz * H * 0.05],
      ], 10), H * 0.062, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 6 })
      for (let i = 0; i < 3; i++) {
        const tA = mix(0.35, 1.0, (2 - i) / 2)
        const pf = sampleFrames(fs, tA)
        const reach = H * mix(0.02, 0.28, i / 2)
        const fA = tA * stemFlex
        beginAssembly(m, frame(pf.o, UP, [dx, 0, dz]), 1, fA, 0)
        if (reach > H * 0.03) {
          drawStrut(m, curve([[0, 0, 0], [reach * 0.5, -H * 0.04, 0], [reach, 0, 0]], 7), H * 0.022, 6, t => paintLead(ctx, m, t))
        }
        withSubFrame(m, [reach, 0, 0], UP, () => drawSingleRetort(H * mix(0.16, 0.125, i / 2) * tipS, i * 52, 1))
        m.at()
      }
      return
    }

    if (plan === 'archway') {
      // Twin facing arched swan-neck retorts pouring toward a central glowing crucible!
      drawSurrealBase(ctx, m, H, H * 0.092, 'tripod')
      const yaw = rng.range(0, TAU)
      const dx = Math.cos(yaw), dz = Math.sin(yaw)
      const fs = drawBoundStem(ctx, m, [[0, -H * 0.006, 0], [0, hTot * 0.22, 0]], H * 0.068, H * 0.048, stemFlex * 0.7, 0, { style: 'brass', flutes: 6 })
      const baseF = fs[fs.length - 1]
      const R = H * 0.155 * tipS
      beginAssembly(m, frame(baseF.o, UP, [dx, 0, dz]), 1, stemFlex * 0.7, 0)
      // Central glowing crucible basin
      drawLathe(m, [0, 0, 0], UP, R * 0.75, [
        [0, 0], [0.55, 0.1], [1.0, 0.45], [1.08, 0.78], [0.84, 0.82], [0.48, 0.42], [0, 0.36],
      ], {
        sides: 10,
        paint: v => v > 0.65 ? m.skin(0.84, 0.96, 0.35).ink(pal.glow2).glow(pal.glow2, 0.86 * lit) : paintBrass(ctx, m, v),
      })
      for (const s of [-1, 1]) {
        const armEnd = [s * R * 1.65, R * 0.85, 0]
        drawStrut(m, curve([[0, 0, 0], [s * R * 0.95, R * 0.18, 0], armEnd], 8), R * 0.12, 6, t => paintLead(ctx, m, t))
        withSubFrame(m, armEnd, UP, () => drawSingleRetort(R * (s > 0 ? 0.95 : 0.82), s > 0 ? 0 : 95, -s))
      }
      m.at()
      return
    }

    if (plan === 'candelabra') {
      // Tall dark iron candelabra holding 4-5 delicate pear retorts on curved arms
      drawSurrealBase(ctx, m, H, H * 0.088, 'nouveau')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.02, hTot * 0.28, 0], [0, hTot * 0.54, 0]], 9), H * 0.056, H * 0.028, stemFlex, 0, { style: 'lead', flutes: 6 })
      const topF = fs[fs.length - 1]
      beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)
      drawSingleRetort(H * 0.145 * tipS, 0, 1)
      m.at()
      const nArms = 4
      for (let i = 0; i < nArms; i++) {
        const tA = mix(0.42, 0.82, i / (nArms - 1))
        const pf = sampleFrames(fs, tA)
        const a = (i / nArms) * TAU + rng.range(-0.2, 0.2)
        const reach = H * 0.24 * tipS
        const rise = H * 0.12
        beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
        drawStrut(m, curve([[0, 0, 0], [reach * 0.55, rise * 0.35, 0], [reach, rise, 0]], 7), H * 0.018, 6, t => paintLead(ctx, m, t))
        withSubFrame(m, [reach, rise, 0], UP, () => drawSingleRetort(H * 0.115 * tipS, (i + 1) * 48, 1))
        m.at()
      }
      return
    }

    // Plan 4: 'bouquet' — Multi-stemmed bouquet of 3-4 unequal leaning swan-neck retorts
    drawSurrealBase(ctx, m, H, H * 0.09, 'sprawl')
    const count = spec.count ?? 3
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rng.range(-0.22, 0.22)
      const sc = mix(0.78, 1.12, i === 0 ? 1 : (count - i) / count)
      const hI = hTot * mix(0.42, 0.64, i === 0 ? 1 : (count - i) / count)
      const reach = H * 0.17 * (i === 0 ? 0.5 : 1.08)
      const ph = i * 0.24
      const pts = curve([
        [0, -H * 0.006, 0],
        [Math.cos(a) * reach * 0.4, hI * 0.38, Math.sin(a) * reach * 0.4],
        [Math.cos(a) * reach * 0.9, hI * 0.78, Math.sin(a) * reach * 0.9],
        [Math.cos(a) * reach, hI, Math.sin(a) * reach],
      ], 9)
      const fs = drawBoundStem(ctx, m, pts, H * 0.048 * sc, H * 0.028 * sc, stemFlex, ph, { style: 'lead', flutes: 5 })
      const topF = fs[fs.length - 1]
      beginAssembly(m, frame(topF.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, stemFlex, ph)
      drawSingleRetort(H * 0.17 * tipS * sc, i * 44, 1)
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 1d. MERCURY: 4 distinct plans (candelabra, fountain, weeping, cluster)
  // -------------------------------------------------------------------------
  if (variant === 'mercury') {
    const plan = ctx.once('plan', r => r.weighted({ candelabra: 3, fountain: 3, weeping: 3, cluster: 3 }))
    const paintChrome = (v, glint = 0) => {
      const col = mixc(slateTone(pal), mercuryTone(pal), 0.38 + 0.58 * v)
      m.skin(0.06, 1.0, 0.94).ink(col, 0.65 + 0.35 * v).glow(pal.glow2, glint * 0.32 * lit)
    }

    if (plan === 'fountain') {
      // Elevated obsidian-brass chalice pouring arching chrome mercury streams into lower stepped saucers!
      drawSurrealBase(ctx, m, H, H * 0.095, 'plinth')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.36, 0], [0, hTot * 0.68, 0]], 9), H * 0.066, H * 0.036, stemFlex * 0.7, 0, { style: 'mercury', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R = H * 0.18 * tipS
      beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.7, 0)
      drawLathe(m, [0, -R * 0.06, 0], UP, R * 0.95, [[0, 0], [0.45, 0.08], [1.0, 0.42], [1.1, 0.72], [0.85, 0.76], [0, 0.35]], { sides: 12, paint: v => paintBrass(ctx, m, v) })
      drawLathe(m, [0, R * 0.25, 0], UP, R * 0.9, [
        [0, 0], [0.88, 0.15], [1.04, 0.5], [0.8, 0.92], [0.32, 1.25], [0.48, 1.58], [0, 1.85],
      ], { sides: ctx.k(16, 10), paint: v => paintChrome(v, Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 10)) })
      // 4 arching chrome pour ribbons descending to lower catch saucers braced to the shaft
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4
        const dx = Math.cos(a), dz = Math.sin(a)
        const cupP = [dx * R * 1.48, -R * 1.15, dz * R * 1.48]
        const pourPts = curve([[dx * R * 0.65, R * 0.62, dz * R * 0.65], [dx * R * 1.22, R * 0.72, dz * R * 1.22], [dx * R * 1.48, -R * 0.2, dz * R * 1.48], cupP], 10)
        tube(m, pourPts, { sides: 6, cap: 'round', keepRoot: true, radius: t => R * mix(0.11, 0.065, t), paint: t => paintChrome(0.5 + 0.5 * Math.sin(t * Math.PI), 0.3) })
        drawStrut(m, [[0, -R * 1.35, 0], [dx * R * 0.75, -R * 1.35, dz * R * 0.75], cupP], R * 0.09, 5, t => paintLead(ctx, m, t))
        drawLathe(m, [cupP[0], cupP[1] - R * 0.14, cupP[2]], UP, R * 0.52, [[0, 0], [0.9, 0.2], [1.02, 0.42], [0.6, 0.45], [0, 0.32]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
        drawLathe(m, cupP, DOWN, R * 0.42, PROF_DROP, { sides: 8, paint: v => paintChrome(v, smooth(0.7, 1, v)) })
      }
      m.at()
      return
    }

    if (plan === 'weeping') {
      // Graceful weeping willow-brass boughs heavy with elongated mirror-chrome teardrops!
      drawSurrealBase(ctx, m, H, H * 0.09, 'nouveau')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.04, hTot * 0.34, 0], [-H * 0.02, hTot * 0.72, H * 0.02]], 10), H * 0.062, H * 0.03, stemFlex, 0, { style: 'lead', flutes: 6 })
      const boughs = 6
      for (let i = 0; i < boughs; i++) {
        const tA = mix(0.48, 0.96, i / (boughs - 1))
        const pf = sampleFrames(fs, tA)
        const a = i * GOLDEN + rng.range(-0.15, 0.15)
        const reach = H * mix(0.32, 0.2, i / boughs) * tipS
        const archH = H * 0.14
        const dropH = H * 0.2
        beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
        const armPts = curve([[0, 0, 0], [reach * 0.45, archH, 0], [reach * 0.88, archH * 0.35, 0], [reach, -dropH * 0.55, 0]], 10)
        tube(m, armPts, { sides: 6, cap: 'round', keepRoot: true, radius: t => H * mix(0.022, 0.009, t), paint: t => paintLead(ctx, m, t) })
        const tip = armPts[armPts.length - 1]
        drawLathe(m, tip, DOWN, H * mix(0.11, 0.075, i / boughs) * tipS, PROF_DROP, { sides: 10, paint: v => paintChrome(v, smooth(0.65, 1, v)) })
        // Mid-arch chrome dew bead
        drawLathe(m, armPts[5], DOWN, H * 0.055 * tipS, PROF_DROP, { sides: 8, paint: v => paintChrome(v, 0.25) })
        m.at()
      }
      return
    }

    if (plan === 'cluster') {
      // Multi-stemmed asymmetric quicksilver-bulb grove rising from dark iron roots
      drawSurrealBase(ctx, m, H, H * 0.095, 'sprawl')
      const count = rng.int(4, 5)
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + rng.range(-0.25, 0.25)
        const sc = i === 0 ? 1.08 : mix(0.62, 0.9, i / count)
        const hI = hTot * mix(0.42, 0.72, i === 0 ? 1 : (count - i) / count)
        const reach = H * (i === 0 ? 0.05 : rng.range(0.15, 0.26))
        const ph = i * 0.2
        const fs = drawBoundStem(ctx, m, curve([
          [0, -H * 0.006, 0], [Math.cos(a) * reach * 0.5, hI * 0.45, Math.sin(a) * reach * 0.5], [Math.cos(a) * reach, hI, Math.sin(a) * reach],
        ], 9), H * 0.044 * sc, H * 0.024 * sc, stemFlex, ph, { style: 'mercury', flutes: 5 })
        const topF = fs[fs.length - 1]
        const R = H * 0.14 * sc * tipS
        beginAssembly(m, frame(topF.o, UP), 1, stemFlex, ph)
        drawLathe(m, [0, -R * 0.08, 0], UP, R * 0.76, [[0, 0], [0.9, 0.14], [1.04, 0.36], [0.7, 0.42], [0, 0.32]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
        drawLathe(m, [0, R * 0.12, 0], UP, R * 0.92, [
          [0, 0], [0.85, 0.16], [1.02, 0.52], [0.78, 0.94], [0.35, 1.24], [0.5, 1.56], [0, 1.78],
        ], { sides: 12, paint: v => paintChrome(v, smooth(0.65, 1, v)) })
        m.at()
      }
      return
    }

    // Plan 4: 'candelabra' — Classic obsidian-brass candelabra holding mirror-chrome droplet fruits
    drawSurrealBase(ctx, m, H, H * 0.09, 'tripod')
    const branches = spec.branches ?? 5
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.02, hTot * 0.22, 0], [-H * 0.015, hTot * 0.45, H * 0.015], [0, hTot * 0.62, 0]], 10), H * 0.058, H * 0.032, stemFlex, 0, { style: 'mercury', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.18 * tipS
    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex, 0)
    drawLathe(m, [0, -R * 0.08, 0], UP, R * 0.82, [[0, 0], [0.42, 0.08], [0.95, 0.36], [1.08, 0.68], [0.9, 0.74], [0.48, 0.46], [0, 0.38]], { sides: 12, paint: v => paintBrass(ctx, m, v) })
    drawLathe(m, [0, R * 0.24, 0], UP, R * 0.85, [
      [0, 0], [0.85, 0.12], [1.02, 0.45], [0.86, 0.82], [0.36, 1.06], [0.16, 1.24], [0.48, 1.48], [0.56, 1.74], [0.36, 1.96], [0, 2.04],
    ], { sides: ctx.k(16, 10), paint: v => paintChrome(v, Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 10)) })
    m.at()
    for (let i = 0; i < branches; i++) {
      const tA = mix(0.32, 0.78, i / Math.max(1, branches - 1))
      const a = i * GOLDEN + rng.range(-0.15, 0.15)
      const pf = sampleFrames(fs, tA)
      const armL = H * mix(0.24, 0.38, 1 - tA * 0.5)
      const armH = H * mix(0.14, 0.24, (i % 2) * 0.6 + 0.2)
      beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
      const armPts = curve([[0, 0, 0], [armL * 0.45, armH * 0.55, 0], [armL * 0.88, armH * 0.92, 0], [armL, armH, 0]], 8)
      tube(m, armPts, { sides: 6, cap: 'round', keepRoot: true, radius: t => H * mix(0.024, 0.012, t), paint: t => paintLead(ctx, m, t) })
      const tip = armPts[armPts.length - 1]
      const dR = R * mix(0.45, 0.68, (i % 3) * 0.45)
      drawLathe(m, [tip[0], tip[1] - dR * 0.14, tip[2]], UP, dR * 0.72, [[0, 0], [0.9, 0.16], [1.0, 0.36], [0.65, 0.42], [0, 0.32]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
      drawLathe(m, [tip[0], tip[1] + dR * 0.08, tip[2]], UP, dR * 0.78, PROFILES.ball, { sides: 10, paint: v => paintChrome(v, smooth(0.7, 1, v)) })
      drawLathe(m, [tip[0], tip[1] - dR * 0.08, tip[2]], DOWN, dR * 0.68, PROF_DROP, { sides: 8, paint: v => paintChrome(v, smooth(0.65, 1, v)) })
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 1e. SIPHON: 4 distinct plans (twin, triad, cantilever, helix)
  // -------------------------------------------------------------------------
  const plan = ctx.once('plan', r => r.weighted({ twin: 3, triad: 3, cantilever: 3, helix: 3 }))
  drawSurrealBase(ctx, m, H, H * 0.09, plan === 'helix' ? 'plinth' : 'tripod')
  const fs = drawBoundStem(ctx, m, [[0, -H * 0.006, 0], [0, hTot * 0.16, 0]], H * 0.066, H * 0.048, stemFlex * 0.7, 0, { style: 'brass', flutes: 6 })
  const baseF = fs[fs.length - 1]
  const R = H * 0.19 * tipS
  beginAssembly(m, frame(baseF.o, UP, baseF.x), 1, stemFlex * 0.7, 0)

  if (plan === 'triad') {
    // 3-vessel stepped siphon cascade (low -> mid -> high) chained by twin arching glass siphons!
    const p1 = [-R * 1.45, R * 0.1, 0], p2 = [0, R * 0.78, -R * 0.25], p3 = [R * 1.38, R * 1.42, R * 0.15]
    for (const p of [p1, p2, p3]) drawStrut(m, curve([[0, 0, 0], [p[0] * 0.55, p[1] * 0.35, p[2] * 0.55], p], 7), R * 0.1, 6, t => paintLead(ctx, m, t))
    drawBoilingFlask(ctx, m, p1, R * 0.82, { liquidLevel: 0.78, elixirHue: 0 })
    drawBoilingFlask(ctx, m, p2, R * 0.74, { liquidLevel: 0.58, elixirHue: 95, pear: true })
    drawBoilingFlask(ctx, m, p3, R * 0.64, { liquidLevel: 0.42, elixirHue: 185 })
    for (const [A, B, rA, rB, hA, hB] of [[p1, p2, 0.82, 0.74, 0, 95], [p2, p3, 0.74, 0.64, 95, 185]]) {
      const sPts = curve([
        [A[0], A[1] + R * rA * 1.85, A[2]],
        [lerp(A, B, 0.35)[0], Math.max(A[1], B[1]) + R * 2.15, lerp(A, B, 0.35)[2]],
        [lerp(A, B, 0.7)[0], Math.max(A[1], B[1]) + R * 1.98, lerp(A, B, 0.7)[2]],
        [B[0], B[1] + R * rB * 1.82, B[2]],
      ], 14)
      tube(m, sPts, {
        sides: 6, cap: 'round', keepRoot: true, radius: () => R * 0.095,
        paint: t => {
          const fc = mixc(tune(pal.glow2, 0, 1.0, hA), tune(pal.glow2, 0, 1.0, hB), t)
          m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), fc, 0.5)).glow(fc, (0.35 + 0.45 * Math.sin(t * Math.PI)) * lit)
        },
      })
    }
    m.at()
    return
  }

  if (plan === 'cantilever') {
    // Wide balance-beam siphon: large central boiler balancing 2 suspended glass receiver orbs on curved yoke arms
    drawBoilingFlask(ctx, m, [0, R * 0.1, 0], R * 1.02, { liquidLevel: 0.74 })
    const yokeY = R * 2.25
    drawStrut(m, [[-R * 1.68, yokeY - R * 0.1, 0], [0, yokeY + R * 0.15, 0], [R * 1.68, yokeY - R * 0.1, 0]], R * 0.09, 6, t => paintBrass(ctx, m, t))
    drawStrut(m, [[0, R * 1.85, 0], [0, yokeY + R * 0.25, 0]], R * 0.11, 6, t => paintBrass(ctx, m, t))
    for (const s of [-1, 1]) {
      const fPos = [s * R * 1.55, R * (s > 0 ? 0.55 : 0.95), 0]
      drawStrut(m, [[s * R * 1.55, yokeY - R * 0.08, 0], [fPos[0], fPos[1] + R * 1.25, 0]], R * 0.05, 5, t => paintLead(ctx, m, t))
      drawBoilingFlask(ctx, m, fPos, R * 0.64, { liquidLevel: 0.52, elixirHue: s > 0 ? 120 : -90 })
      const sPts = curve([[0, R * 1.98, 0], [s * R * 0.72, yokeY + R * 0.48, 0], [fPos[0], fPos[1] + R * 1.28, 0]], 12)
      tube(m, sPts, {
        sides: 6, cap: 'round', keepRoot: true, radius: () => R * 0.088,
        paint: t => m.skin(0.84, 0.98, 0.45).ink(glassTone(pal), 0.8).glow(pal.glow2, (0.3 + 0.45 * Math.sin(t * Math.PI)) * lit),
      })
    }
    m.at()
    return
  }

  if (plan === 'helix') {
    // Vertically stacked double-deck siphon tower with figure-8 looping glass transfer pipes!
    const lowP = [0, 0, 0], hiP = [0, R * 2.15, 0]
    for (const s of [-1, 1]) {
      drawStrut(m, curve([[s * R * 0.55, 0, 0], [s * R * 1.18, R * 1.1, 0], [s * R * 0.48, R * 2.2, 0]], 10), R * 0.08, 6, t => paintLead(ctx, m, t))
    }
    drawBoilingFlask(ctx, m, lowP, R * 0.95, { liquidLevel: 0.72, elixirHue: 0 })
    drawBoilingFlask(ctx, m, hiP, R * 0.72, { liquidLevel: 0.55, elixirHue: 140, pear: true })
    for (const side of [-1, 1]) {
      const lPts = curve([
        [0, R * 1.72, 0],
        [side * R * 1.35, R * 1.92, side * R * 0.45],
        [side * R * 1.42, R * 3.1, -side * R * 0.35],
        [0, R * 3.55, 0],
      ], 16)
      tube(m, lPts, {
        sides: 6, cap: 'round', keepRoot: true, radius: () => R * 0.09,
        paint: t => {
          const c = mixc(pal.glow2, tune(pal.glow2, 0, 1.0, 140), t)
          m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), c, 0.5)).glow(c, (0.35 + 0.45 * Math.sin(t * Math.PI)) * lit)
        },
      })
    }
    m.at()
    return
  }

  // Plan 4: 'twin' — Classic staggered twin-chambered siphon linked by U-bend & helical equalizer
  const leftPos = [-R * 1.15, R * 0.15, 0]
  const rightPos = [R * 1.12, R * 0.95, 0]
  drawStrut(m, curve([[0, 0, 0], [-R * 0.65, R * 0.06, 0], leftPos], 7), R * 0.11, 6, t => paintBrass(ctx, m, t))
  drawStrut(m, curve([[0, 0, 0], [R * 0.55, R * 0.25, 0], [R * 0.92, R * 0.62, 0], rightPos], 8), R * 0.11, 6, t => paintBrass(ctx, m, t))
  drawBoilingFlask(ctx, m, leftPos, R * 0.96, { liquidLevel: 0.74, elixirHue: 0 })
  drawBoilingFlask(ctx, m, rightPos, R * 0.78, { liquidLevel: 0.48, elixirHue: 135 })
  const siphonPts = curve([
    [leftPos[0], leftPos[1] + R * 1.72, 0], [leftPos[0] - R * 0.12, leftPos[1] + R * 2.55, 0],
    [0, rightPos[1] + R * 2.35, 0], [rightPos[0] + R * 0.08, rightPos[1] + R * 2.1, 0], [rightPos[0], rightPos[1] + R * 1.44, 0],
  ], 16)
  tube(m, siphonPts, {
    sides: ctx.sides(7), cap: 'round', keepRoot: true, radius: () => R * 0.115,
    paint: t => {
      const flowCol = mixc(pal.glow2, tune(pal.glow2, 0, 1.0, 135), t)
      m.skin(0.84, 0.98, 0.45).ink(mixc(glassTone(pal), flowCol, 0.5)).glow(flowCol, (0.35 + 0.42 * Math.sin(t * Math.PI)) * lit)
    },
  })
  const eqPts = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const p = lerp([leftPos[0] + R * 0.45, leftPos[1] + R * 0.72, 0], [rightPos[0] - R * 0.35, rightPos[1] + R * 0.55, 0], t)
    const env = Math.sin(t * Math.PI), a = t * 3 * TAU
    eqPts.push([p[0], p[1] + Math.sin(a) * R * 0.22 * env, Math.cos(a) * R * 0.22 * env])
  }
  tube(m, eqPts, { sides: 5, cap: 'round', keepRoot: true, radius: () => R * 0.052, paint: t => paintBrass(ctx, m, t) })
  m.at()
}

// ============================================================================
// ARCHETYPE 2: BRASS-HORN, MARIMBA & PIPE-ORGAN FLORA
// ============================================================================

function drawFrenchHornAssembly(ctx, m, R, coils = 1.85, bellScale = 0.92) {
  const { pal, lit } = ctx
  const nCoil = ctx.k(40, 24)
  const hornPts = []
  for (let i = 0; i <= nCoil; i++) {
    const t = i / nCoil
    if (t < 0.14) {
      hornPts.push([0, (t / 0.14) * R * 0.72, 0])
    } else {
      const u = (t - 0.14) / 0.86
      const a = -Math.PI * 0.5 + u * coils * TAU
      const coilR = R * mix(0.68, 0.94, u * 0.75)
      const zShift = mix(-0.16, 0.28, u) * R
      hornPts.push([R * 0.18 + Math.cos(a) * coilR, R * 1.42 + Math.sin(a) * coilR, zShift])
    }
  }
  const fs = frames(hornPts)
  const endF = fs[fs.length - 1]
  const bellStart = endF.o
  const bellDir = norm(add(endF.y, mul([0.35, 0.25, 0.3], 0.45)))

  tube(m, fs, {
    sides: ctx.sides(8), cap: 'round', keepRoot: true,
    radius: t => R * mix(0.085, 0.23, Math.pow(t, 1.7)),
    paint: (t, a, p) => {
      const sheen = 0.5 + 0.5 * Math.cos(a * 2 + t * 6)
      const col = patinaColor(ctx, m, mixc(bronzeTone(pal), brassTone(pal), 0.28 + 0.5 * t + sheen * 0.16), patinaTone(pal), p, t, 7, 0.24)
      m.skin(0.16, 0.95, 0.46).ink(col, 0.62 + 0.36 * t).glow()
    },
  })

  const bellProf = [
    [0, 0], [0.24, 0.02], [0.29, 0.22], [0.42, 0.48], [0.68, 0.74], [1.02, 0.96],
    [1.12, 1.04], [1.04, 1.07], [0.76, 0.86], [0.44, 0.56], [0.22, 0.24], [0, 0.16],
  ]
  drawLathe(m, mad(bellStart, bellDir, -R * 0.05), bellDir, R * bellScale, bellProf, {
    sides: ctx.k(16, 10),
    paint: (v, a, p) => {
      const inside = smooth(0.58, 0.96, v)
      const outerC = patinaColor(ctx, m, mixc(bronzeTone(pal), brassTone(pal), 0.35 + v * 0.55), patinaTone(pal), p, v, 6, 0.22)
      const col = inside > 0.15 ? mixc(brassTone(pal), pal.glow2, inside * 0.8) : outerC
      m.skin(0.18 + inside * 0.52, 0.96, 0.46).ink(col, 0.62 + 0.36 * (1 - inside * 0.2)).glow(pal.glow2, inside * 0.85 * lit)
    },
  })

  // 3 rotary spore-valve keys on dark bronze cross-stays inside the coil
  const center = [R * 0.18, R * 1.42, 0]
  for (let k = 0; k < 3; k++) {
    const offX = (k - 1) * R * 0.24
    drawStrut(m, [[center[0] + offX, center[1] - R * 0.72, 0], [center[0] + offX, center[1] + R * 0.76, 0]], R * 0.042, 5, t => paintLead(ctx, m, t))
    drawLathe(m, [center[0] + offX, center[1] - R * 0.08, 0], [0, 0, 1], R * 0.135, [
      [0, -0.4], [0.88, -0.35], [1.0, 0.35], [0.78, 0.62], [0, 0.68],
    ], {
      sides: 8,
      paint: v => m.skin(0.24, 0.94, 0.48).ink(mixc(brassTone(pal), pal.tip, v * 0.45)).glow(pal.glow, smooth(0.65, 1, v) * 0.65 * lit),
    })
  }
}

function buildMusical(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'frenchhorn'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.2

  // -------------------------------------------------------------------------
  // 2a. FRENCH HORN: 4 plans (duet, grove, tuba, fanfare)
  // -------------------------------------------------------------------------
  if (variant === 'frenchhorn') {
    const plan = ctx.once('plan', r => r.weighted({ duet: 3, grove: 3, tuba: 3, fanfare: 3 }))

    if (plan === 'grove') {
      // Asymmetric 3-horn brass thicket rising on separate curved stalks flaring in 3 directions!
      drawSurrealBase(ctx, m, H, H * 0.095, 'nouveau')
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rng.range(-0.22, 0.22)
        const sc = i === 0 ? 0.92 : mix(0.62, 0.78, i / 2)
        const hI = hTot * mix(0.26, 0.42, i === 0 ? 1 : 0.45 + i * 0.2)
        const reach = H * (i === 0 ? 0.06 : 0.18)
        const ph = i * 0.22
        const fs = drawBoundStem(ctx, m, curve([
          [0, -H * 0.006, 0], [Math.cos(a) * reach * 0.5, hI * 0.5, Math.sin(a) * reach * 0.5], [Math.cos(a) * reach, hI, Math.sin(a) * reach],
        ], 8), H * 0.05 * sc, H * 0.032 * sc, stemFlex, ph, { style: 'brass', flutes: 6 })
        const topF = fs[fs.length - 1]
        beginAssembly(m, frame(topF.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, stemFlex, ph)
        drawFrenchHornAssembly(ctx, m, H * 0.22 * tipS * sc, i === 0 ? 1.85 : 1.55)
        m.at()
      }
      return
    }

    if (plan === 'tuba') {
      // Monumental low-coiled contrabass tuba-horn with huge upturned cathedral bell + piccolo sprout!
      drawSurrealBase(ctx, m, H, H * 0.1, 'plinth')
      const fs = drawBoundStem(ctx, m, [[0, -H * 0.006, 0], [0, hTot * 0.22, 0]], H * 0.075, H * 0.052, stemFlex * 0.7, 0, { style: 'brass', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R = H * 0.24 * tipS
      beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.7, 0)
      drawFrenchHornAssembly(ctx, m, R, 1.35, 1.24)
      // Secondary upright small trumpet-bell sprouting off the shoulder
      withSubFrame(m, [-R * 0.72, R * 1.15, 0], norm([-0.45, 0.88, 0.1]), () => {
        drawFrenchHornAssembly(ctx, m, R * 0.45, 1.2, 0.9)
      })
      m.at()
      return
    }

    if (plan === 'fanfare') {
      // Tall forked heraldic twin-bell horn tree with sweeping S-serpentine stems
      drawSurrealBase(ctx, m, H, H * 0.09, 'nouveau')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.04, hTot * 0.24, 0], [-H * 0.03, hTot * 0.48, 0]], 10), H * 0.062, H * 0.036, stemFlex, 0, { style: 'copper', flutes: 6 })
      const topF = fs[fs.length - 1]
      const R = H * 0.21 * tipS
      for (const side of [-1, 1]) {
        const bPts = curve([topF.o, add(topF.o, [side * R * 0.55, R * 0.35, 0]), add(topF.o, [side * R * 0.92, R * 0.65, 0])], 7)
        const bfs = drawBoundStem(ctx, m, bPts, H * 0.036, H * 0.026, stemFlex + 0.04, 0, { f0: stemFlex, style: 'brass', flutes: 5, flare: 0.1 })
        beginAssembly(m, frame(bfs[bfs.length - 1].o, UP, [side, 0, 0]), 1, stemFlex + 0.04, 0)
        drawFrenchHornAssembly(ctx, m, R * (side > 0 ? 0.92 : 0.76), 1.65)
        m.at()
      }
      return
    }

    // Plan 4: 'duet' — Classic primary coiled French horn + harmony side horn
    drawSurrealBase(ctx, m, H, H * 0.09, 'nouveau')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.03, hTot * 0.18, 0], [-H * 0.02, hTot * 0.34, H * 0.02]], 8), H * 0.062, H * 0.038, stemFlex, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.25 * tipS
    beginAssembly(m, frame(topF.o, UP, [1, 0, 0]), 1, stemFlex, 0)
    drawFrenchHornAssembly(ctx, m, R, 1.85)
    m.at()
    const pf = sampleFrames(fs, 0.58)
    const a = rng.range(2.2, 3.8)
    beginAssembly(m, frame(pf.o, norm([Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5]), [Math.cos(a), 0, Math.sin(a)]), 1, 0.58 * stemFlex, 0)
    drawFrenchHornAssembly(ctx, m, R * 0.64, 1.6)
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 2b. PIPE ORGAN: 4 plans (cathedral, cliff, amphitheater, twinwing)
  // -------------------------------------------------------------------------
  if (variant === 'pipeorgan') {
    const plan = ctx.once('plan', r => r.weighted({ cathedral: 3, cliff: 3, amphitheater: 3, twinwing: 3 }))
    const pipes = spec.pipes ?? 11
    const baseH = hTot * 0.14
    const rackW = H * 0.35 * tipS
    drawSurrealBase(ctx, m, H, rackW * 0.55, 'plinth')

    // Carved dark basalt & bronze windchest pedestal
    m._asm = null
    m.at()
    turned(m, [0, 0, 0], UP, 1, [
      [0, -H * 0.005], [rackW * 1.06, 0.01 * H], [rackW * 1.02, baseH * 0.55],
      [rackW * 1.14, baseH * 0.92], [rackW * 0.98, baseH * 1.05], [rackW * 0.52, baseH * 1.06], [0, baseH * 1.06],
    ], {
      sides: 8,
      section: a => 0.84 + 0.16 * Math.cos(a * 4),
      paint: (v, a, p) => {
        const y = v * baseH
        const c = patinaColor(ctx, m, mixc(slateTone(pal), bronzeTone(pal), v * 0.55), patinaTone(pal), p, v, 6, 0.3)
        m.root([0, y, 0], UP, false).bind((y / hTot) * stemFlex * 0.55, 0).flex(0)
          .skin(0.22, 0.72, 0.14).ink(c, 0.55 + 0.4 * v).glow()
      },
    })

    const half = Math.floor(pipes / 2)
    const pipeRBase = clamp(rackW * 0.145, H * 0.024, H * 0.065)
    for (let i = 0; i < pipes; i++) {
      const rank = i - half
      const normRank = half ? Math.abs(rank) / half : 0
      const uRank = i / Math.max(1, pipes - 1)
      let facade, px, pz
      if (plan === 'cliff') {
        // Sweeping asymmetric ascending basalt organ cliff
        facade = mix(0.24, 1.0, Math.pow(uRank, 0.85))
        px = mix(-rackW * 0.88, rackW * 0.88, uRank)
        pz = Math.sin(uRank * Math.PI) * rackW * 0.32 - rackW * 0.12
      } else if (plan === 'amphitheater') {
        // Two concentric semicircular curved tiers of organ pipes
        const inner = i % 2 === 1
        facade = inner ? mix(0.55, 0.96, 1 - normRank * 0.5) : mix(0.32, 0.68, 1 - normRank * 0.4)
        const ang = (rank / Math.max(1, half)) * 1.45
        const rad = rackW * (inner ? 0.48 : 0.86)
        px = Math.sin(ang) * rad
        pz = -Math.cos(ang) * rad * 0.65 + rackW * 0.25
      } else if (plan === 'twinwing') {
        // Split twin flanking baroque towers with low dipping valley choir between them
        facade = mix(0.32, 1.0, Math.pow(normRank, 1.15))
        px = (rank / Math.max(1, half)) * rackW * 0.92
        pz = -normRank * rackW * 0.25 + (i % 2 === 0 ? 0.06 : -0.06) * rackW
      } else {
        // Classic cathedral V-arch with tall central spire & flanking towers
        facade = i === half ? 1.0 : mix(0.42, 0.88, Math.pow(normRank, 0.78))
        const arcA = (rank / Math.max(1, half)) * 1.25
        const ringR = rackW * mix(0.32, 0.88, Math.pow(normRank, 0.65))
        px = i === half ? 0 : Math.sin(arcA) * ringR
        pz = i === half ? -rackW * 0.18 : (Math.cos(arcA) - 0.55) * rackW * 0.55
      }

      const pH = hTot * mix(0.34, 0.9, facade)
      const pR = pipeRBase * mix(0.66, 1.16, facade)
      const yStart = baseH * 0.86, yEnd = yStart + pH
      const pPts = Array.from({ length: 9 }, (_, j) => [px, mix(yStart, yEnd, j / 8), pz])
      const isBrass = i % 2 === 0

      m._asm = null
      m.at()
      tube(m, frames(pPts), {
        sides: 6, facets: 6, cap: 'point', keepRoot: true,
        radius: t => pR * (t < 0.08 ? mix(0.75, 1.0, t / 0.08) : t > 0.9 ? mix(1.0, 1.14, (t - 0.9) / 0.1) : 1.0),
        paint: (t, a, p) => {
          const y = mix(yStart, yEnd, t)
          const yNorm = clamp(y / hTot)
          const mouthY = Math.abs(t - 0.26) < 0.055
          const isReed = mouthY && Math.sin(a) > 0.25
          const baseC = isBrass
            ? patinaColor(ctx, m, mixc(bronzeTone(pal), brassTone(pal), 0.25 + 0.5 * t), patinaTone(pal), p, t, 6, 0.24)
            : patinaColor(ctx, m, mixc(slateTone(pal), pal.stemAt(0.2 + t * 0.4), 0.45), bronzeTone(pal), p, t, 6, 0.22)
          const col = isReed ? pal.glow2 : baseC
          const gAmt = isReed ? 0.92 * lit : 0
          m.root([0, y, 0], UP, false).bind(yNorm * stemFlex * 0.55, 0).flex(0)
            .skin(isReed ? 0.85 : 0.18, isBrass ? 0.92 : 0.72, isBrass ? 0.42 : 0.14)
            .ink(col, 0.56 + 0.42 * t)
            .glow(pal.glow2, gAmt)
        },
      })
      // Carved brass collar lip at reed mouth
      const yMouth = mix(yStart, yEnd, 0.26)
      m.at(frame([px, yMouth, pz], UP), 1).head(false)
      m.r = [0, yMouth, 0, 0, 1, 0]; m.part = 0; m.held = true
      m.bind(clamp(yMouth / hTot) * stemFlex * 0.55, 0).flex(0)
      drawLathe(m, [0, -pR * 0.35, 0], UP, pR * 1.16, [[0, 0], [0.95, 0.05], [1.08, 0.28], [0.95, 0.52], [0, 0.56]], {
        sides: 6, paint: v => paintBrass(ctx, m, v),
      })
      m.at()
    }

    // For 'twinwing', add horizontal overhanging brass chamade trumpet pipes across the front!
    if (plan === 'twinwing') {
      const chY = baseH + hTot * 0.28
      m.at(frame([0, chY, rackW * 0.15], UP), 1).head(false)
      m.r = [0, chY, 0, 0, 1, 0]; m.part = 0; m.held = true
      m.bind(clamp(chY / hTot) * stemFlex * 0.55, 0).flex(0)
      drawStrut(m, [[-rackW * 0.85, 0, 0], [rackW * 0.85, 0, 0]], H * 0.018, 6, t => paintLead(ctx, m, t))
      for (let c = -2; c <= 2; c++) {
        const cx = c * rackW * 0.24
        const lenT = H * mix(0.24, 0.14, Math.abs(c) / 2)
        drawLathe(m, [cx, 0, 0], norm([c * 0.14, 0.12, 1]), lenT, [
          [0, 0], [0.06, 0.05], [0.09, 0.6], [0.22, 0.96], [0.18, 1.0], [0.06, 0.72], [0, 0.65],
        ], {
          sides: 8,
          paint: v => v > 0.72
            ? m.skin(0.84, 0.96, 0.4).ink(pal.glow2).glow(pal.glow2, 0.8 * lit)
            : paintBrass(ctx, m, v),
        })
      }
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 2c. MARIMBA: 4 plans (twinwing, spiral, bouquet, arch)
  // -------------------------------------------------------------------------
  if (variant === 'marimba') {
    const plan = ctx.once('plan', r => r.weighted({ twinwing: 3, spiral: 3, bouquet: 3, arch: 3 }))
    drawSurrealBase(ctx, m, H, H * 0.09, 'sprawl')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.16, 0], [0, hTot * 0.32, 0]], 7), H * 0.068, H * 0.044, stemFlex * 0.82, 0, { style: 'wood', flutes: 5 })
    const topF = fs[fs.length - 1]
    const nBars = spec.bars ?? 11

    const drawMarimbaFrond = (frondL, sc, nB, mode = 'arch') => {
      const railL = [], railR = []
      const nRail = 12
      for (let i = 0; i <= nRail; i++) {
        const t = i / nRail
        let cx, cy, cz = 0
        if (mode === 'spiral') {
          const a = t * Math.PI * 1.45
          const rr = frondL * mix(0.18, 0.46, Math.sin(t * Math.PI * 0.85))
          cx = Math.cos(a) * rr
          cz = Math.sin(a) * rr
          cy = t * frondL * 0.96
        } else if (mode === 'bridge') {
          cx = (t - 0.12) * frondL * 1.12
          cy = Math.sin(t * Math.PI * 0.9) * frondL * 0.62
        } else {
          cx = t * frondL
          cy = Math.sin(t * Math.PI * 0.72) * frondL * 0.52 + t * frondL * 0.14
        }
        const halfSpan = H * mix(0.082, 0.034, t) * sc
        if (mode === 'spiral') {
          const a = t * Math.PI * 1.45
          railL.push([cx - Math.cos(a) * halfSpan, cy, cz - Math.sin(a) * halfSpan])
          railR.push([cx + Math.cos(a) * halfSpan, cy, cz + Math.sin(a) * halfSpan])
        } else {
          railL.push([cx, cy, cz - halfSpan])
          railR.push([cx, cy, cz + halfSpan])
        }
      }
      railL[0] = [0, 0, 0]; railR[0] = [0, 0, 0]
      for (const rail of [railL, railR]) {
        tube(m, rail, {
          sides: 6, cap: 'round', keepRoot: true,
          radius: t => H * mix(0.025, 0.011, t) * sc,
          paint: (t, a, p) => m.skin(0.26, 0.68, 0.14).ink(patinaColor(ctx, m, rosewoodTone(pal), bronzeTone(pal), p, t, 6, 0.3), 0.58 + 0.38 * t).glow(),
        })
      }
      const fsL = frames(railL), fsR = frames(railR)
      for (let b = 0; b < nB; b++) {
        const t = mix(0.14, 0.94, b / Math.max(1, nB - 1))
        const pL = sampleFrames(fsL, t).o, pR = sampleFrames(fsR, t).o
        const mid = lerp(pL, pR, 0.5)
        const dirSide = norm(sub(pR, pL))
        const barHalfLen = H * mix(0.2, 0.072, b / Math.max(1, nB - 1)) * tipS * sc
        const barW = H * mix(0.021, 0.012, t) * sc
        const barH = H * 0.014 * sc
        const p0 = mad([mid[0], mid[1] + barH * 0.35, mid[2]], dirSide, -barHalfLen)
        const p1 = mad([mid[0], mid[1] + barH * 0.35, mid[2]], dirSide, barHalfLen)
        const barHue = (b / nB) * 42 - 18
        const barCol = mixc(rosewoodTone(pal), tune(pal.discAt(0.25 + (b / nB) * 0.55), 0, 1.0, barHue), 0.55)
        drawBeam(m, p0, p1, barW, barH, (v, u, p) => {
          const edge = Math.abs(v - 0.5) * 2
          const mk = patinaColor(ctx, m, barCol, bronzeTone(pal), p, v, 8, 0.25)
          m.skin(0.28, 0.84, 0.22).ink(mk, 0.62 + 0.36 * (1 - edge * 0.25))
            .glow(pal.glow2, smooth(0.76, 1, edge) * 0.42 * lit)
        })
        // Hanging patinated brass resonator tube beneath every tone bar
        const resL = H * mix(0.26, 0.07, b / Math.max(1, nB - 1)) * sc
        const resR = H * mix(0.019, 0.011, t) * sc
        const resPts = Array.from({ length: 5 }, (_, k) => [mid[0], mix(mid[1] + barH * 0.3, mid[1] - resL, k / 4), mid[2]])
        tube(m, resPts, {
          sides: 6, cap: 'round', keepRoot: true, radius: () => resR,
          paint: q => paintBrass(ctx, m, 0.25 + q * 0.65),
        })
      }
      const tipMid = lerp(railL[railL.length - 1], railR[railR.length - 1], 0.5)
      drawStrut(m, [railL[railL.length - 1], tipMid, railR[railR.length - 1]], H * 0.011 * sc, 5, t => paintBrass(ctx, m, t))
      drawLathe(m, tipMid, UP, H * 0.044 * sc, PROFILES.ball, {
        sides: 8, paint: v => m.skin(0.84, 0.96, 0.4).ink(pal.tip).glow(pal.glow2, (0.65 + 0.3 * v) * lit),
      })
    }

    if (plan === 'spiral') {
      beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.82, 0)
      drawMarimbaFrond(H * 0.68 * tipS, 1.0, Math.max(10, nBars + 2), 'spiral')
      m.at()
      return
    }
    if (plan === 'arch') {
      beginAssembly(m, frame(topF.o, UP, [1, 0, 0]), 1, stemFlex * 0.82, 0)
      drawMarimbaFrond(H * 0.72 * tipS, 1.04, Math.max(10, nBars + 1), 'bridge')
      m.at()
      return
    }
    const nFronds = plan === 'bouquet' ? 3 : 2
    for (let fIdx = 0; fIdx < nFronds; fIdx++) {
      const yaw = (fIdx / nFronds) * TAU + 0.35
      const sc = fIdx === 0 ? 1.0 : mix(0.72, 0.84, fIdx / nFronds)
      beginAssembly(m, frame(topF.o, UP, [Math.cos(yaw), 0, Math.sin(yaw)]), 1, stemFlex * 0.82, 0)
      drawMarimbaFrond(H * 0.64 * tipS * sc, sc, nBars - (fIdx > 0 ? 2 : 0), 'arch')
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 2d. LYRE HARP: 4 plans (classical, asymmetric, double, canopy)
  // -------------------------------------------------------------------------
  if (variant === 'lyre') {
    const plan = ctx.once('plan', r => r.weighted({ classical: 3, asymmetric: 3, double: 3, canopy: 3 }))
    drawSurrealBase(ctx, m, H, H * 0.092, 'nouveau')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.12, 0], [0, hTot * 0.24, 0]], 6), H * 0.068, H * 0.046, stemFlex * 0.78, 0, { style: 'bone', flutes: 6 })
    const topF = fs[fs.length - 1]
    const nStrings = spec.strings ?? 9

    const drawLyreFrame = (lyreW, lyreH, asym = false) => {
      // Sculpted dark rosewood/bone acoustic gourd soundbox
      drawLathe(m, [0, -H * 0.02, 0], UP, lyreW * 0.48, [
        [0, 0], [0.62, 0.1], [1.18, 0.42], [1.26, 0.82], [0.96, 1.18], [0.46, 1.38], [0, 1.44],
      ], {
        sides: 12, section: a => 0.72 + 0.32 * Math.abs(Math.cos(a)),
        paint: (v, a, p) => {
          const mk = patinaColor(ctx, m, mixc(rosewoodTone(pal), brassTone(pal), 0.28 + v * 0.35), patinaTone(pal), p, v, 6, 0.28)
          m.skin(0.28, 0.78, 0.22).ink(mk, 0.58 + 0.4 * v).glow()
        },
      })
      const yokeY = lyreH * 0.84
      const yokeL = -lyreW * (asym ? 0.55 : 0.76)
      const yokeR = lyreW * (asym ? 0.96 : 0.76)
      const yokeY_L = asym ? lyreH * 0.98 : yokeY
      const yokeY_R = asym ? lyreH * 0.68 : yokeY

      for (const side of [-1, 1]) {
        const yEnd = side < 0 ? yokeY_L : yokeY_R
        const xEnd = side < 0 ? yokeL : yokeR
        const armPts = curve([
          [side * lyreW * 0.3, H * 0.08, 0],
          [side * lyreW * (asym && side < 0 ? 0.65 : 0.98), yEnd * 0.34, 0],
          [side * lyreW * (asym && side < 0 ? 0.68 : 1.06), yEnd * 0.68, 0],
          [xEnd, yEnd, 0],
          [xEnd + side * lyreW * 0.18, yEnd + lyreH * 0.12, 0],
          [xEnd - side * lyreW * 0.05, yEnd + lyreH * 0.18, 0],
          [xEnd - side * lyreW * 0.12, yEnd + lyreH * 0.08, 0],
        ], 15)
        tube(m, armPts, {
          sides: ctx.sides(8), cap: 'round', keepRoot: true,
          radius: t => H * mix(0.034, 0.014, t) * tipS,
          paint: (t, a, p) => {
            const c = patinaColor(ctx, m, mixc(boneTone(pal), brassTone(pal), t * 0.65), bronzeTone(pal), p, t, 6, 0.26)
            m.skin(0.24, 0.84, 0.32).ink(c, 0.6 + 0.38 * t).glow()
          },
        })
      }
      drawStrut(m, [[yokeL * 1.1, yokeY_L, 0], [lerp([yokeL, yokeY_L, 0], [yokeR, yokeY_R, 0], 0.5)[0], mix(yokeY_L, yokeY_R, 0.5) + H * 0.02, 0], [yokeR * 1.1, yokeY_R, 0]], H * 0.02 * tipS, 7, t => paintBrass(ctx, m, t))
      for (let s = 0; s < nStrings; s++) {
        const u = s / Math.max(1, nStrings - 1)
        const sxTop = mix(yokeL * 0.82, yokeR * 0.82, u)
        const syTop = mix(yokeY_L, yokeY_R, u)
        const sxBot = mix(-lyreW * 0.36, lyreW * 0.36, u)
        const yBot = lyreW * 0.45
        const sCol = tune(pal.glow2, 0, 1.0, (u - 0.5) * 60)
        tube(m, [[sxBot, yBot, 0], [mix(sxBot, sxTop, 0.5), mix(yBot, syTop, 0.5), 0], [sxTop, syTop, 0]], {
          sides: 4, cap: 'round', keepRoot: true, radius: () => H * 0.0055,
          paint: t => m.skin(0.86, 0.98, 0.45).ink(mixc(pal.tip, sCol, 0.65)).glow(sCol, (0.62 + 0.32 * Math.sin(t * Math.PI)) * lit),
        })
        drawLathe(m, [sxTop, syTop - H * 0.012, 0], UP, H * 0.02, PROFILES.bead, { sides: 6, paint: v => paintBrass(ctx, m, v) })
      }
    }

    if (plan === 'double') {
      // Forked twin lyre-harps angled dramatically like twin orchestral blooms
      for (const side of [-1, 1]) {
        const bPts = curve([topF.o, add(topF.o, [side * H * 0.1, H * 0.09, 0]), add(topF.o, [side * H * 0.18, H * 0.16, 0])], 7)
        const bfs = drawBoundStem(ctx, m, bPts, H * 0.04, H * 0.028, stemFlex * 0.88, 0, { f0: stemFlex * 0.78, style: 'bone', flutes: 5, flare: 0.1 })
        const yaw = side > 0 ? 0.35 : -0.35
        beginAssembly(m, frame(bfs[bfs.length - 1].o, norm([side * 0.18, 0.98, 0]), [Math.cos(yaw), 0, Math.sin(yaw)]), 1, stemFlex * 0.88, 0)
        drawLyreFrame(H * (side > 0 ? 0.26 : 0.21) * tipS, hTot * (side > 0 ? 0.56 : 0.46), side < 0)
        m.at()
      }
      return
    }

    if (plan === 'canopy') {
      // Crossed double-wing celestial lyre canopy (two perpendicular lyre frames!)
      beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex * 0.78, 0)
      drawLyreFrame(H * 0.34 * tipS, hTot * 0.66, false)
      withSubFrame(m, [0, 0, 0], UP, () => drawLyreFrame(H * 0.25 * tipS, hTot * 0.54, false), [0, 0, 1])
      m.at()
      return
    }

    beginAssembly(m, frame(topF.o, UP, topF.x), 1, stemFlex * 0.78, 0)
    drawLyreFrame(H * 0.34 * tipS, hTot * 0.68, plan === 'asymmetric')
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 2e. BELLTOWER (Carillon Spire): 4 plans (spire, archway, weeping, pagodachime)
  // -------------------------------------------------------------------------
  const plan = ctx.once('plan', r => r.weighted({ spire: 3, archway: 3, weeping: 3, pagodachime: 3 }))
  const drawCarillonBell = (pos, bellScale) => {
    drawLathe(m, pos, DOWN, bellScale, PROF_BELL, {
      sides: ctx.k(13, 8),
      paint: (v, a, p) => {
        const inner = smooth(0.68, 1, v)
        const c = inner > 0.2 ? mixc(brassTone(pal), pal.glow2, inner * 0.7) : patinaColor(ctx, m, mixc(bronzeTone(pal), brassTone(pal), 0.3 + v * 0.55), patinaTone(pal), p, v, 7, 0.3)
        m.skin(0.18 + inner * 0.45, 0.94, 0.44).ink(c, 0.58 + 0.4 * (1 - inner * 0.2)).glow(pal.glow2, inner * 0.72 * lit)
      },
    })
    const clapperEnd = [pos[0], pos[1] - bellScale * 1.44, pos[2]]
    drawStrut(m, [pos, clapperEnd], bellScale * 0.072, 5, t => paintLead(ctx, m, t))
    drawLathe(m, [clapperEnd[0], clapperEnd[1] + bellScale * 0.16, clapperEnd[2]], DOWN, bellScale * 0.22, PROFILES.ball, {
      sides: 7, paint: v => m.skin(0.86, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, (0.72 + 0.24 * v) * lit),
    })
  }

  if (plan === 'archway') {
    // Twin-pillared mission bell-gable archway holding 3 tiered bronze bells inside gothic openings!
    drawSurrealBase(ctx, m, H, H * 0.11, 'plinth')
    const span = H * 0.24 * tipS
    const archH = hTot * 0.78
    for (const s of [-1, 1]) {
      drawBoundStem(ctx, m, curve([
        [s * span, -H * 0.006, 0], [s * span * 0.96, archH * 0.5, 0], [s * span * 0.62, archH * 0.88, 0], [0, archH, 0],
      ], 12), H * 0.056, H * 0.026, stemFlex * 0.7, 0, { style: 'lead', flutes: 6 })
    }
    for (let ti = 0; ti < 3; ti++) {
      const fy = mix(0.36, 0.82, ti / 2)
      const y = archH * fy
      const halfW = mix(span * 0.95, span * 0.48, ti / 2)
      beginAssembly(m, frame([0, y, 0], UP), 1, fy * stemFlex * 0.7, 0)
      drawStrut(m, [[-halfW, 0, 0], [0, H * 0.03, 0], [halfW, 0, 0]], H * 0.022, 6, t => paintBrass(ctx, m, t))
      const nBells = ti === 2 ? 1 : 2
      for (let b = 0; b < nBells; b++) {
        const bx = nBells === 1 ? 0 : (b === 0 ? -halfW * 0.45 : halfW * 0.45)
        drawCarillonBell([bx, H * 0.01, 0], H * mix(0.115, 0.085, ti / 2) * tipS)
      }
      m.at()
    }
    return
  }

  if (plan === 'weeping') {
    // Graceful curving willow-iron boughs drooping with graduated clusters of hanging bronze bells
    drawSurrealBase(ctx, m, H, H * 0.095, 'nouveau')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.035, hTot * 0.38, 0], [-H * 0.02, hTot * 0.82, H * 0.02]], 12), H * 0.064, H * 0.026, stemFlex, 0, { style: 'lead', flutes: 6 })
    for (let i = 0; i < 6; i++) {
      const tA = mix(0.42, 0.94, i / 5)
      const pf = sampleFrames(fs, tA)
      const a = i * GOLDEN
      const reach = H * mix(0.36, 0.18, i / 5) * tipS
      beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
      const bPts = curve([[0, 0, 0], [reach * 0.5, H * 0.1, 0], [reach * 0.88, H * 0.04, 0], [reach, -H * 0.05, 0]], 9)
      tube(m, bPts, { sides: 6, cap: 'round', keepRoot: true, radius: t => H * mix(0.02, 0.009, t), paint: t => paintLead(ctx, m, t) })
      drawCarillonBell(bPts[bPts.length - 1], H * mix(0.11, 0.068, i / 5) * tipS)
      drawCarillonBell(bPts[5], H * mix(0.082, 0.055, i / 5) * tipS)
      m.at()
    }
    return
  }

  // Plans 'spire' & 'pagodachime'
  drawSurrealBase(ctx, m, H, H * 0.095, plan === 'pagodachime' ? 'buttress' : 'plinth')
  const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.015, hTot * 0.3, 0], [-H * 0.01, hTot * 0.65, H * 0.01], [0, hTot * 0.92, 0]], 12), H * 0.064, H * 0.022, stemFlex, 0, { style: 'lead', flutes: 6 })
  const tiers = spec.tiers ?? 3
  for (let ti = 0; ti < tiers; ti++) {
    const tAttach = mix(0.38, 0.86, ti / Math.max(1, tiers - 1))
    const pf = sampleFrames(fs, tAttach)
    const armSpan = H * mix(0.35, 0.16, ti / Math.max(1, tiers - 1)) * tipS
    const bellScale = H * mix(0.12, 0.072, ti / Math.max(1, tiers - 1)) * tipS
    const arms = plan === 'pagodachime' ? 4 : (ti === tiers - 1 ? 2 : 3)
    const baseYaw = ti * 0.95 + rng.range(-0.15, 0.15)

    beginAssembly(m, frame(pf.o, UP), 1, tAttach * stemFlex, 0)
    if (plan === 'pagodachime') {
      // Wide brass carousel sound-hood roof over each chime tier!
      drawLathe(m, [0, H * 0.03, 0], UP, 1, [
        [0, 0], [armSpan * 1.15, H * 0.02], [armSpan * 1.05, H * 0.055], [armSpan * 0.45, H * 0.1], [0, H * 0.13],
      ], { sides: 8, paint: v => paintBrass(ctx, m, 0.25 + v * 0.65) })
    } else {
      drawLathe(m, [0, -H * 0.025, 0], UP, H * 0.055 * (1 - ti * 0.15), [[0, 0], [0.95, 0.1], [1.08, 0.45], [0.92, 0.82], [0, 0.9]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
    }
    for (let aIdx = 0; aIdx < arms; aIdx++) {
      const a = baseYaw + (aIdx / arms) * TAU
      const dx = Math.cos(a), dz = Math.sin(a)
      const tip = [dx * armSpan, H * 0.04, dz * armSpan]
      drawStrut(m, curve([[0, 0, 0], [dx * armSpan * 0.55, H * 0.055, dz * armSpan * 0.55], tip], 7), H * 0.017, 6, t => paintLead(ctx, m, t))
      drawStrut(m, [[0, 0, 0], [dx * armSpan * 0.38, -H * 0.025, dz * armSpan * 0.38], [dx * armSpan * 0.68, H * 0.028, dz * armSpan * 0.68]], H * 0.011, 5, t => paintLead(ctx, m, t))
      drawCarillonBell(tip, bellScale)
    }
    m.at()
  }
  const apexF = fs[fs.length - 1]
  beginAssembly(m, frame(apexF.o, UP), 1, stemFlex, 0)
  drawLathe(m, [0, -H * 0.01, 0], UP, H * 0.09 * tipS, [[0, 0], [0.55, 0.14], [0.42, 0.36], [0.22, 0.72], [0.34, 1.0], [0.16, 1.38], [0, 1.95]], {
    sides: 6, paint: v => paintBrass(ctx, m, 0.3 + v * 0.7),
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
  const stemFlex = 0.15

  // -------------------------------------------------------------------------
  // 3a. PAGODA: 4 plans (classic, leaning, twin, broad)
  // -------------------------------------------------------------------------
  if (variant === 'pagoda') {
    const plan = ctx.once('plan', r => r.weighted({ classic: 3, leaning: 3, twin: 3, broad: 3 }))
    const sides = plan === 'broad' ? 4 : rng.pick([4, 6, 8])

    const drawPagodaTier = (eaveR, tierH, pSides, hangingLamps = false) => {
      // Recessed warm paper-lantern inner sanctum core
      drawLathe(m, [0, 0, 0], UP, 1, [
        [0, 0], [eaveR * 0.52, 0.04 * tierH], [eaveR * 0.52, 0.56 * tierH], [0, 0.6 * tierH],
      ], {
        sides: pSides,
        paint: v => {
          const band = Math.sin(v * Math.PI)
          m.skin(0.82, 0.88, 0.22).ink(mixc(pal.throat, pal.glow2, 0.4 + band * 0.55), 0.7 + 0.3 * band)
            .glow(pal.glow2, (0.52 + 0.4 * band) * lit)
        },
      })
      // Dark lacquered timber colonnade posts + angled corbel brackets + optional hanging corner lanterns
      for (let c = 0; c < pSides; c++) {
        const a = (c / pSides) * TAU
        const dx = Math.cos(a), dz = Math.sin(a)
        const px = dx * eaveR * 0.56, pz = dz * eaveR * 0.56
        drawStrut(m, [[px, 0, pz], [px, tierH * 0.58, pz]], eaveR * 0.052, 5, t => paintLead(ctx, m, t))
        drawStrut(m, [[px * 0.72, tierH * 0.2, pz * 0.72], [dx * eaveR * 0.96, tierH * 0.64, dz * eaveR * 0.96]], eaveR * 0.042, 5, t => paintBrass(ctx, m, t, [px, 0, pz], 0.3))
        if (hangingLamps && c % 2 === 0) {
          const tipP = [dx * eaveR * 1.04, tierH * 0.68, dz * eaveR * 1.04]
          const lpEnd = [tipP[0], tipP[1] - tierH * 0.34, tipP[2]]
          drawStrut(m, [tipP, lpEnd], eaveR * 0.022, 4, t => paintLead(ctx, m, t))
          drawLathe(m, [lpEnd[0], lpEnd[1] - eaveR * 0.08, lpEnd[2]], UP, eaveR * 0.09, PROFILES.ball, {
            sides: 6, paint: v => m.skin(0.84, 0.95, 0.35).ink(pal.tip).glow(pal.glow2, (0.72 + 0.24 * v) * lit),
          })
        }
      }
      // Sculpted dark tiled sweeping upturned pagoda roof eaves (ZERO neon washout — rich tile patina!)
      const roofProf = [
        [0, tierH * 0.48], [eaveR * 0.6, tierH * 0.5], [eaveR * 0.94, tierH * 0.56],
        [eaveR * 1.16, tierH * 0.72], [eaveR * 1.02, tierH * 0.78],
        [eaveR * 0.64, tierH * 0.94], [eaveR * 0.32, tierH * 1.14], [0, tierH * 1.24],
      ]
      drawLathe(m, [0, 0, 0], UP, 1, roofProf, {
        sides: pSides,
        section: a => 1 + 0.14 * Math.pow(Math.abs(Math.cos(a * pSides * 0.5)), 5),
        paint: (v, a, p) => {
          const ridge = Math.pow(Math.abs(Math.cos(a * pSides * 0.5)), 6)
          const baseC = mixc(slateTone(pal), pal.stemAt(0.14 + v * 0.48), 0.55)
          const col = patinaColor(ctx, m, mixc(baseC, bronzeTone(pal), ridge * 0.35), patinaTone(pal), p, v, 6, 0.28)
          m.skin(0.24, 0.7, 0.18).ink(col, 0.52 + 0.45 * v).glow()
        },
      })
    }

    const drawSorinFinial = (rFin) => {
      drawLathe(m, [0, -H * 0.02, 0], UP, rFin, [
        [0, 0], [0.34, 0.08], [0.22, 0.24], [0.38, 0.42], [0.18, 0.58],
        [0.32, 0.76], [0.14, 0.96], [0.24, 1.18], [0.08, 1.48], [0, 1.85],
      ], { sides: 8, paint: v => paintBrass(ctx, m, 0.25 + v * 0.7) })
    }

    drawSurrealBase(ctx, m, H, H * 0.115, 'buttress')

    if (plan === 'twin') {
      // Forked gnarled trunk splitting into a tall master pagoda + companion pavilion linked by a skybridge!
      const yaw = rng.range(0, TAU)
      const dx = Math.cos(yaw), dz = Math.sin(yaw)
      const baseFs = drawBoundStem(ctx, m, [[0, -H * 0.008, 0], [0, hTot * 0.22, 0]], H * 0.11, H * 0.075, stemFlex * 0.3, 0, { style: 'bone', flutes: 7, flare: 0.55 })
      const forkP = baseFs[baseFs.length - 1].o
      const fFork = stemFlex * 0.3

      // Master tower
      const mPts = curve([forkP, add(forkP, [dx * H * 0.14, hTot * 0.22, dz * H * 0.14]), add(forkP, [dx * H * 0.15, hTot * 0.66, dz * H * 0.15])], 12)
      const mFs = drawBoundStem(ctx, m, mPts, H * 0.072, H * 0.032, stemFlex, 0, { f0: fFork, style: 'bone', flutes: 6, flare: 0.15 })
      for (let ti = 0; ti < 4; ti++) {
        const q = ti / 3, tA = mix(0.24, 0.88, q), pf = sampleFrames(mFs, tA)
        beginAssembly(m, frame(pf.o, UP), 1, mix(fFork, stemFlex, tA), 0)
        drawPagodaTier(H * mix(0.24, 0.12, q) * tipS, hTot * mix(0.11, 0.075, q), sides, ti === 0 || ti === 2)
        m.at()
      }
      beginAssembly(m, frame(mFs[mFs.length - 1].o, UP), 1, stemFlex, 0)
      drawSorinFinial(H * 0.11 * tipS)
      m.at()

      // Companion lower pavilion tower
      const cPts = curve([forkP, add(forkP, [-dx * H * 0.18, hTot * 0.16, -dz * H * 0.18]), add(forkP, [-dx * H * 0.2, hTot * 0.44, -dz * H * 0.2])], 10)
      const cFs = drawBoundStem(ctx, m, cPts, H * 0.056, H * 0.028, stemFlex * 0.8, 0, { f0: fFork, style: 'bone', flutes: 5, flare: 0.15 })
      for (let ti = 0; ti < 2; ti++) {
        const q = ti, tA = mix(0.42, 0.88, q), pf = sampleFrames(cFs, tA)
        beginAssembly(m, frame(pf.o, UP), 1, mix(fFork, stemFlex * 0.8, tA), 0)
        drawPagodaTier(H * mix(0.2, 0.13, q) * tipS, hTot * mix(0.1, 0.08, q), sides, ti === 0)
        m.at()
      }
      beginAssembly(m, frame(cFs[cFs.length - 1].o, UP), 1, stemFlex * 0.8, 0)
      drawSorinFinial(H * 0.085 * tipS)
      m.at()
      return
    }

    if (plan === 'leaning') {
      // Wind-swept curving bonsai-pagoda with cantilevered offset tiers & hanging corner lanterns!
      const leanA = rng.range(0, TAU)
      const dx = Math.cos(leanA), dz = Math.sin(leanA)
      const trunkPts = curve([
        [0, -H * 0.008, 0],
        [dx * H * 0.14, hTot * 0.26, dz * H * 0.14],
        [dx * H * 0.24, hTot * 0.56, dz * H * 0.24],
        [dx * H * 0.12, hTot * 0.88, dz * H * 0.12],
      ], 14)
      const fs = drawBoundStem(ctx, m, trunkPts, H * 0.095, H * 0.036, stemFlex, 0, { style: 'wood', flutes: 6, flare: 0.5 })
      for (let ti = 0; ti < 4; ti++) {
        const q = ti / 3, tA = mix(0.26, 0.86, q), pf = sampleFrames(fs, tA)
        beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
        drawPagodaTier(H * mix(0.29, 0.14, q) * tipS, hTot * mix(0.115, 0.08, q), sides, true)
        m.at()
      }
      beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, 0)
      drawSorinFinial(H * 0.12 * tipS)
      m.at()
      return
    }

    // Plans 'classic' (5-tier tapered) & 'broad' (3-tier wide monumental temple pavilion)
    const tiers = plan === 'broad' ? 3 : (spec.tiers ?? 5)
    const trunkPts = curve([
      [0, -H * 0.008, 0], [H * 0.018, hTot * 0.3, -H * 0.012],
      [-H * 0.014, hTot * 0.62, H * 0.012], [0, hTot * 0.9, 0],
    ], 14)
    const fs = drawBoundStem(ctx, m, trunkPts, H * (plan === 'broad' ? 0.12 : 0.095), H * 0.036, stemFlex, 0, { style: 'bone', flutes: 6, flare: 0.48 })
    for (let ti = 0; ti < tiers; ti++) {
      const q = ti / Math.max(1, tiers - 1)
      const tA = mix(plan === 'broad' ? 0.28 : 0.24, 0.84, q)
      const pf = sampleFrames(fs, tA)
      const eaveR = H * mix(plan === 'broad' ? 0.4 : 0.32, plan === 'broad' ? 0.2 : 0.135, q) * tipS
      const tierH = hTot * mix(plan === 'broad' ? 0.155 : 0.115, plan === 'broad' ? 0.11 : 0.075, q)
      beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
      drawPagodaTier(eaveR, tierH, sides, plan === 'broad' || ti % 2 === 0)
      m.at()
    }
    beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, 0)
    drawSorinFinial(H * 0.13 * tipS)
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 3b. CITADEL: 4 plans (keep, acropolis, cliffspire, walled)
  // -------------------------------------------------------------------------
  if (variant === 'citadel') {
    const plan = ctx.once('plan', r => r.weighted({ keep: 3, acropolis: 3, cliffspire: 3, walled: 3 }))
    drawSurrealBase(ctx, m, H, H * 0.12, 'buttress')

    const drawTurret = (origin, r, h, hasKeep) => {
      drawLathe(m, origin, UP, 1, [
        [0, 0], [r * 0.52, h * 0.08], [r * 0.92, h * 0.24], [r * 1.0, h * 0.3],
        [r * 0.96, h * 0.72], [r * 1.08, h * 0.76], [r * 1.08, h * 0.84], [r * 0.92, h * 0.86], [0, h * 0.86],
      ], {
        sides: 8,
        paint: (v, a, p) => {
          const mk = patinaColor(ctx, m, mixc(pal.stemAt(0.18 + v * 0.42), boneTone(pal), 0.38), slateTone(pal), p, v, 7, 0.32)
          m.skin(0.32, 0.58, 0.1).ink(mk, 0.56 + 0.4 * v).glow()
        },
      })
      // Recessed glowing clerestory windows tucked under parapet
      drawLathe(m, [origin[0], origin[1] + h * 0.54, origin[2]], UP, 1, [
        [0, 0], [r * 1.01, h * 0.02], [r * 1.01, h * 0.14], [0, h * 0.16],
      ], {
        sides: 8, section: a => 0.94 + 0.1 * Math.pow(Math.abs(Math.cos(a * 4)), 8),
        paint: () => m.skin(0.84, 0.92, 0.25).ink(pal.glow2).glow(pal.glow2, 0.85 * lit),
      })
      // Steep fairytale dark-slate conical turret roof (0 broad glow!)
      const roofH = h * (hasKeep ? 0.94 : 0.7)
      drawLathe(m, [origin[0], origin[1] + h * 0.82, origin[2]], UP, 1, [
        [0, 0], [r * 1.24, roofH * 0.06], [r * 1.12, roofH * 0.18],
        [r * 0.58, roofH * 0.56], [r * 0.16, roofH * 0.88], [0, roofH],
      ], {
        sides: 8,
        paint: (v, a, p) => {
          const c = patinaColor(ctx, m, mixc(slateTone(pal), pal.discAt(0.28 + v * 0.4), 0.42), patinaTone(pal), p, v, 7, 0.28)
          m.skin(0.24, 0.74, 0.22).ink(c, 0.55 + 0.42 * v).glow()
        },
      })
    }

    if (plan === 'acropolis') {
      // Forked twin-trunk citadel with two unequal keeps!
      const yaw = rng.range(0, TAU), dx = Math.cos(yaw), dz = Math.sin(yaw)
      const baseFs = drawBoundStem(ctx, m, [[0, -H * 0.008, 0], [0, hTot * 0.25, 0]], H * 0.12, H * 0.085, stemFlex * 0.35, 0, { style: 'wood', flutes: 7, flare: 0.55 })
      const forkP = baseFs[baseFs.length - 1].o, fFork = stemFlex * 0.35
      for (const [sign, hF, rF] of [[1, 0.58, 0.13], [-1, 0.42, 0.1]]) {
        const bPts = curve([forkP, add(forkP, [sign * dx * H * 0.18, hTot * hF * 0.45, sign * dz * H * 0.18]), add(forkP, [sign * dx * H * 0.2, hTot * hF, sign * dz * H * 0.2])], 10)
        const bfs = drawBoundStem(ctx, m, bPts, H * 0.072, H * 0.044, stemFlex, 0, { f0: fFork, style: 'wood', flutes: 6, flare: 0.15 })
        beginAssembly(m, frame(bfs[bfs.length - 1].o, UP), 1, stemFlex, 0)
        drawTurret([0, -H * 0.06, 0], H * rF * tipS, hTot * (sign > 0 ? 0.25 : 0.2), true)
        m.at()
      }
      return
    }

    const trunkPts = curve([
      [0, -H * 0.008, 0], [H * 0.015, hTot * 0.28, 0],
      [-H * 0.012, hTot * 0.58, H * 0.012], [0, hTot * (plan === 'cliffspire' ? 0.88 : 0.78), 0],
    ], 12)
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.115, H * 0.056, stemFlex, 0, { style: 'wood', flutes: 7, flare: 0.52 })
    beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, 0)
    drawTurret([0, -H * 0.08, 0], H * (plan === 'walled' ? 0.165 : 0.14) * tipS, hTot * 0.25, true)
    m.at()

    const turrets = plan === 'walled' ? 5 : plan === 'cliffspire' ? 6 : (spec.turrets ?? 5)
    for (let i = 0; i < turrets; i++) {
      const q = i / Math.max(1, turrets - 1)
      const tA = plan === 'walled' ? 0.46 : mix(0.32, 0.78, q)
      const pf = sampleFrames(fs, tA)
      const a = plan === 'walled' ? (i / turrets) * TAU : i * GOLDEN + rng.range(-0.12, 0.12)
      const dx = Math.cos(a), dz = Math.sin(a)
      const reach = H * (plan === 'cliffspire' ? mix(0.18, 0.12, q) : mix(0.28, 0.2, q)) * tipS
      const rise = H * (plan === 'walled' ? 0.06 : mix(0.11, 0.16, (i % 2) * 0.5 + 0.2))
      beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
      const boughEnd = [dx * reach, rise, dz * reach]
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.55, rise * 0.65, dz * reach * 0.55], boughEnd], 7), H * 0.03, 6, t => {
        m.skin(0.3, 0.56, 0.1).ink(patinaColor(ctx, m, pal.stemAt(0.18 + t * 0.45), bronzeTone(pal), [0, 0, 0], t), 0.6 + 0.35 * t).glow()
      })
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.42, -H * 0.045, dz * reach * 0.42], [dx * reach * 0.78, rise * 0.52, dz * reach * 0.78]], 6), H * 0.018, 5, t => paintLead(ctx, m, t))
      drawTurret([boughEnd[0], boughEnd[1] - H * 0.03, boughEnd[2]], H * mix(0.088, 0.065, q) * tipS, hTot * mix(0.17, 0.12, q), false)
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 3c. HONEYCOMB: 4 plans (hive, branching, arch, spire)
  // -------------------------------------------------------------------------
  if (variant === 'honeycomb') {
    const plan = ctx.once('plan', r => r.weighted({ hive: 3, branching: 3, arch: 3, spire: 3 }))
    drawSurrealBase(ctx, m, H, H * 0.095, 'sprawl')

    const drawHexChamber = (pos, dir, cellR, depth) => {
      const prof = [
        [0, 0], [cellR * 0.95, depth * 0.06], [cellR * 1.0, depth * 0.92],
        [cellR * 0.86, depth], [cellR * 0.68, depth * 0.96], [cellR * 0.62, depth * 0.42], [0, depth * 0.36],
      ]
      drawLathe(m, pos, dir, 1, prof, {
        sides: 6,
        paint: (v, a, p) => {
          const isHoney = v > 0.68
          const waxCol = patinaColor(ctx, m, mixc(bronzeTone(pal), pal.discAt(0.45), 0.5 + v * 0.35), rosewoodTone(pal), p, v, 8, 0.25)
          const col = isHoney ? pal.glow2 : waxCol
          m.skin(isHoney ? 0.86 : 0.42, isHoney ? 0.96 : 0.72, isHoney ? 0.28 : 0.12)
            .ink(col, isHoney ? 1.0 : 0.62 + 0.35 * v)
            .glow(pal.glow2, isHoney ? 0.88 * lit : 0)
        },
      })
    }

    const drawHiveCluster = (R, tallScale = 1.0) => {
      drawLathe(m, [0, -R * 0.1, 0], UP, 1, [
        [0, 0], [R * 0.68, R * 0.12], [R * 0.88, R * 0.65 * tallScale], [R * 0.76, R * 1.45 * tallScale],
        [R * 0.52, R * 2.1 * tallScale], [R * 0.24, R * 2.5 * tallScale], [0, R * 2.62 * tallScale],
      ], {
        sides: 6,
        paint: (v, a, p) => m.skin(0.45, 0.72, 0.14).ink(patinaColor(ctx, m, bronzeTone(pal), pal.discAt(0.45), p, v, 6, 0.45), 0.58 + 0.38 * v).glow(),
      })
      const ringSpecs = [
        { y: R * 0.32 * tallScale, rad: R * 0.62, n: 6, cellR: R * 0.34, depth: R * 0.46, tilt: 0.18 },
        { y: R * 0.84 * tallScale, rad: R * 0.76, n: 7, cellR: R * 0.36, depth: R * 0.52, tilt: 0.08 },
        { y: R * 1.38 * tallScale, rad: R * 0.68, n: 6, cellR: R * 0.33, depth: R * 0.48, tilt: 0.15 },
        { y: R * 1.9 * tallScale, rad: R * 0.48, n: 5, cellR: R * 0.28, depth: R * 0.42, tilt: 0.32 },
        { y: R * 2.34 * tallScale, rad: R * 0.24, n: 4, cellR: R * 0.22, depth: R * 0.34, tilt: 0.55 },
      ]
      for (let ri = 0; ri < ringSpecs.length; ri++) {
        const rs = ringSpecs[ri]
        for (let k = 0; k < rs.n; k++) {
          const a = (k / rs.n) * TAU + ri * 0.52
          drawHexChamber([Math.cos(a) * rs.rad * 0.76, rs.y, Math.sin(a) * rs.rad * 0.76], norm([Math.cos(a), rs.tilt, Math.sin(a)]), rs.cellR, rs.depth)
        }
      }
      drawHexChamber([0, R * 2.46 * tallScale, 0], UP, R * 0.26, R * 0.38)
    }

    if (plan === 'branching') {
      // Forked timber tree holding 3 separate perched honeycomb globes!
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.03, hTot * 0.22, 0], [0, hTot * 0.42, 0]], 8), H * 0.082, H * 0.048, stemFlex * 0.7, 0, { style: 'wood', flutes: 6 })
      const topF = fs[fs.length - 1]
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rng.range(-0.2, 0.2)
        const reach = H * (i === 0 ? 0.06 : 0.22) * tipS
        const rise = H * (i === 0 ? 0.14 : mix(0.06, 0.18, i / 2))
        const bPts = curve([topF.o, add(topF.o, [Math.cos(a) * reach * 0.5, rise * 0.5, Math.sin(a) * reach * 0.5]), add(topF.o, [Math.cos(a) * reach, rise, Math.sin(a) * reach])], 7)
        const bfs = drawBoundStem(ctx, m, bPts, H * 0.042, H * 0.026, stemFlex, 0, { f0: stemFlex * 0.7, style: 'wood', flutes: 5, flare: 0.1 })
        beginAssembly(m, frame(bfs[bfs.length - 1].o, UP), 1, stemFlex, 0)
        drawHiveCluster(H * (i === 0 ? 0.155 : 0.115) * tipS, 0.85)
        m.at()
      }
      return
    }

    if (plan === 'arch') {
      // Sweeping curved bracket-wall of clustered hex cells flaring asymmetrically off a leaning stem!
      const yaw = rng.range(0, TAU), dx = Math.cos(yaw), dz = Math.sin(yaw)
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [dx * H * 0.08, hTot * 0.28, dz * H * 0.08], [dx * H * 0.16, hTot * 0.56, dz * H * 0.16]], 10), H * 0.084, H * 0.042, stemFlex, 0, { style: 'wood', flutes: 6 })
      for (let ti = 0; ti < 4; ti++) {
        const q = ti / 3, tA = mix(0.35, 0.96, q), pf = sampleFrames(fs, tA)
        const R = H * mix(0.14, 0.095, q) * tipS
        beginAssembly(m, frame(pf.o, UP, [dx, 0, dz]), 1, tA * stemFlex, 0)
        for (let k = -2; k <= 2; k++) {
          const ang = k * 0.42
          drawHexChamber([Math.cos(ang) * R * 0.55, 0, Math.sin(ang) * R * 0.55], norm([Math.cos(ang), 0.18, Math.sin(ang)]), R * mix(0.55, 0.35, Math.abs(k) / 2), R * 0.85)
        }
        m.at()
      }
      return
    }

    // Plans 'hive' & 'spire'
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.015, hTot * 0.16, 0], [0, hTot * 0.28, 0]], 7), H * 0.085, H * 0.056, stemFlex, 0, { style: 'wood', flutes: 6 })
    beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, 0)
    drawHiveCluster(H * (plan === 'spire' ? 0.18 : 0.22) * tipS, plan === 'spire' ? 1.38 : 1.0)
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 3d. TERRACE: 4 plans (spiral, cascade, twin, canopy)
  // -------------------------------------------------------------------------
  if (variant === 'terrace') {
    const plan = ctx.once('plan', r => r.weighted({ spiral: 3, cascade: 3, twin: 3, canopy: 3 }))
    drawSurrealBase(ctx, m, H, H * 0.11, 'buttress')

    const drawDeck = (center, deckR, deckH, aRef, nLamps) => {
      drawLathe(m, [center[0], center[1] - deckH * 0.4, center[2]], UP, 1, [
        [0, 0], [deckR * 0.45, deckH * 0.18], [deckR * 0.88, deckH * 0.48], [deckR * 1.04, deckH * 0.82],
        [deckR * 1.0, deckH * 1.15], [deckR * 0.86, deckH * 1.18], [deckR * 0.74, deckH * 0.84], [deckR * 0.42, deckH * 0.83], [0, deckH * 0.82],
      ], {
        sides: 10,
        paint: (v, a, p) => {
          const pool = v > 0.74
          const stoneC = patinaColor(ctx, m, mixc(boneTone(pal), pal.stemAt(0.32), 0.45), patinaTone(pal), p, v, 6, 0.28)
          m.skin(pool ? 0.84 : 0.3, pool ? 0.96 : 0.62, pool ? 0.35 : 0.12)
            .ink(pool ? pal.glow : stoneC, pool ? 0.95 : 0.56 + 0.4 * v)
            .glow(pal.glow, pool ? 0.68 * lit : 0)
        },
      })
      for (let li = 0; li < nLamps; li++) {
        const la = aRef + (li - (nLamps - 1) * 0.5) * 0.95
        const lx = center[0] + Math.cos(la) * deckR * 0.74
        const lz = center[2] + Math.sin(la) * deckR * 0.74
        const ly = center[1] + deckH * 0.42
        drawLathe(m, [lx, ly, lz], UP, deckR * 0.16, [
          [0, 0], [0.45, 0.12], [0.32, 0.75], [0.68, 1.1], [0.55, 1.55], [0.82, 1.75], [0, 2.15],
        ], {
          sides: 6,
          paint: v => {
            const bulb = v > 0.36 && v < 0.74
            m.skin(bulb ? 0.86 : 0.22, 0.9, 0.24).ink(bulb ? pal.glow2 : leadTone(pal)).glow(pal.glow2, bulb ? 0.92 * lit : 0)
          },
        })
      }
    }

    if (plan === 'canopy') {
      // Wide umbrella-trunk lifting 3 expansive centered sky-gardens ringed with glowing bollards
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.008, 0], [0, hTot * 0.45, 0], [0, hTot * 0.86, 0]], 10), H * 0.1, H * 0.044, stemFlex, 0, { style: 'bone', flutes: 7, flare: 0.5 })
      for (let ti = 0; ti < 3; ti++) {
        const q = ti / 2, tA = mix(0.42, 0.96, q), pf = sampleFrames(fs, tA)
        const dR = H * mix(0.36, 0.19, q) * tipS
        beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU + ti * 0.6
          drawStrut(m, [[0, -H * 0.08, 0], [Math.cos(a) * dR * 0.75, 0, Math.sin(a) * dR * 0.75]], H * 0.022, 5, t => paintBrass(ctx, m, t))
        }
        drawDeck([0, 0, 0], dR, H * 0.056 * tipS, ti, 4)
        m.at()
      }
      return
    }

    const decks = spec.decks ?? 6
    const leanA = rng.range(0, TAU)
    const trunkPts = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      if (plan === 'cascade') {
        trunkPts.push([Math.cos(leanA) * t * H * 0.22, mix(-H * 0.008, hTot * 0.88, t), Math.sin(leanA) * t * H * 0.22])
      } else {
        const a = t * 1.45 * TAU, rS = H * 0.065 * Math.sin(t * Math.PI)
        trunkPts.push([Math.cos(a) * rS, mix(-H * 0.008, hTot * 0.9, t), Math.sin(a) * rS])
      }
    }
    const fs = drawBoundStem(ctx, m, trunkPts, H * 0.092, H * 0.036, stemFlex, 0, { style: 'bone', flutes: 6, flare: 0.45 })
    for (let di = 0; di < decks; di++) {
      const q = di / Math.max(1, decks - 1)
      const tA = mix(0.24, 0.92, q), pf = sampleFrames(fs, tA)
      const a = plan === 'cascade' ? leanA + (di % 2 ? 0.55 : -0.55) : plan === 'twin' ? (di % 2) * Math.PI + leanA : di * GOLDEN
      const dx = Math.cos(a), dz = Math.sin(a)
      const offset = H * mix(0.19, 0.08, q) * tipS
      const deckR = H * mix(0.24, 0.12, q) * tipS
      const deckH = H * 0.055 * tipS
      beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
      const center = [dx * offset, deckH * 0.25, dz * offset]
      drawStrut(m, curve([[0, 0, 0], [dx * offset * 0.48, -deckH * 0.65, dz * offset * 0.48], center], 7), H * 0.028 * (1 - q * 0.3), 6, t => {
        m.skin(0.3, 0.6, 0.12).ink(patinaColor(ctx, m, boneTone(pal), bronzeTone(pal), [0, 0, 0], t), 0.6 + 0.35 * t).glow()
      })
      drawDeck(center, deckR, deckH, a, di % 2 === 0 ? 3 : 2)
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 3e. BELFRY: 4 plans (gothic, twin, crown, leaning)
  // -------------------------------------------------------------------------
  const plan = ctx.once('plan', r => r.weighted({ gothic: 3, twin: 3, crown: 3, leaning: 3 }))
  drawSurrealBase(ctx, m, H, H * 0.11, plan === 'crown' ? 'buttress' : 'plinth')

  const drawVaultChamber = (curY, archR, archH, ribs, yaw, q) => {
    drawLathe(m, [0, curY, 0], UP, archR * 0.72, [[0, 0], [0.95, 0.06], [1.04, 0.16], [0.85, 0.24], [0, 0.26]], {
      sides: 8, paint: v => m.skin(0.3, 0.6, 0.1).ink(patinaColor(ctx, m, boneTone(pal), slateTone(pal), [0, curY, 0], v, 6, 0.35), 0.58 + 0.35 * v).glow(),
    })
    for (let ri = 0; ri < ribs; ri++) {
      const a = yaw + (ri / ribs) * TAU, dx = Math.cos(a), dz = Math.sin(a)
      const ribPts = curve([
        [dx * archR * 0.58, curY + archR * 0.05, dz * archR * 0.58],
        [dx * archR * 1.04, curY + archH * 0.38, dz * archR * 1.04],
        [dx * archR * 0.72, curY + archH * 0.78, dz * archR * 0.72],
        [0, curY + archH, 0],
      ], 10)
      tube(m, ribPts, {
        sides: 6, cap: 'round', keepRoot: true,
        radius: t => H * mix(0.028, 0.014, t) * (1 - q * 0.22),
        paint: (t, ang, p) => m.skin(0.32, 0.64, 0.14).ink(patinaColor(ctx, m, boneTone(pal), bronzeTone(pal), p, t, 7, 0.25), 0.6 + 0.38 * t).glow(),
      })
      drawLathe(m, [dx * archR * 0.98, curY + archH * 0.42, dz * archR * 0.98], UP, archR * 0.17, [
        [0, 0], [0.55, 0.18], [0.42, 0.95], [0.22, 1.8], [0, 2.55],
      ], { sides: 5, paint: v => m.skin(0.3, 0.7, 0.18).ink(mixc(boneTone(pal), pal.rim, v * 0.35), 0.6 + 0.38 * v).glow() })
    }
    const chainPts = Array.from({ length: 6 }, (_, k) => [0, mix(curY + archH, curY + archH * 0.46, k / 5), 0])
    drawStrut(m, chainPts, H * 0.009, 5, t => paintBrass(ctx, m, t))
    drawLathe(m, [0, curY + archH * 0.32, 0], UP, archR * 0.32, [
      [0, 0], [0.35, 0.2], [0.85, 0.68], [0.95, 1.05], [0.65, 1.45], [0.25, 1.72], [0, 1.85],
    ], {
      sides: 8, paint: v => m.skin(0.86, 0.96, 0.38).ink(mixc(pal.throat, pal.glow2, 0.45 + v * 0.5)).glow(pal.glow2, (0.72 + 0.25 * Math.sin(v * Math.PI)) * lit),
    })
  }

  const baseH = hTot * 0.2
  const fs = drawBoundStem(ctx, m, [[0, -H * 0.008, 0], [0, baseH * 0.5, 0], [0, baseH, 0]], H * 0.09, H * 0.056, stemFlex * 0.55, 0, { style: 'bone', flutes: 6, flare: 0.52 })
  const topBase = fs[fs.length - 1]
  beginAssembly(m, frame(topBase.o, UP), 1, stemFlex * 0.55, 0)

  if (plan === 'crown') {
    // Monumental wide 6-ribbed bone lantern-crown dome!
    drawVaultChamber(0, H * 0.34 * tipS, hTot * 0.54, 6, 0, 0)
    drawLathe(m, [0, hTot * 0.52, 0], UP, H * 0.1 * tipS, [[0, 0], [0.48, 0.12], [0.32, 0.75], [0.16, 1.45], [0, 2.3]], {
      sides: 6, paint: v => paintBrass(ctx, m, 0.3 + v * 0.7),
    })
    m.at()
    return
  }

  if (plan === 'twin') {
    // Twin gothic bone lancet spires side by side on a shared nave bridge!
    const sp = H * 0.16 * tipS
    drawStrut(m, [[-sp, 0, 0], [0, 0, 0], [sp, 0, 0]], H * 0.045, 6, t => paintLead(ctx, m, t))
    for (const [sign, fls] of [[-1, 3], [1, 2]]) {
      withSubFrame(m, [sign * sp, 0, 0], UP, () => {
        let cy = 0
        for (let fi = 0; fi < fls; fi++) {
          const q = fi / Math.max(1, fls - 1)
          const aH = hTot * mix(0.24, 0.19, q)
          drawVaultChamber(cy, H * mix(0.16, 0.1, q) * tipS, aH, 4, fi * 0.78, q)
          cy += aH * 0.96
        }
        drawLathe(m, [0, cy, 0], UP, H * 0.07 * tipS, [[0, 0], [0.45, 0.15], [0.22, 1.2], [0, 2.2]], { sides: 6, paint: v => paintBrass(ctx, m, v) })
      })
    }
    m.at()
    return
  }

  const floors = spec.floors ?? 3
  let curY = 0
  for (let fi = 0; fi < floors; fi++) {
    const q = fi / Math.max(1, floors - 1)
    const archR = H * mix(0.24, 0.13, q) * tipS
    const archH = hTot * mix(0.26, 0.2, q)
    const yaw = fi * (plan === 'leaning' ? 0.58 : Math.PI / 4)
    drawVaultChamber(curY, archR, archH, plan === 'leaning' ? 5 : 4, yaw, q)
    curY += archH * 0.96
  }
  drawLathe(m, [0, curY, 0], UP, H * 0.08 * tipS, [[0, 0], [0.48, 0.12], [0.32, 0.75], [0.16, 1.45], [0, 2.2]], {
    sides: 6, paint: v => paintBrass(ctx, m, 0.3 + v * 0.7),
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 4: HOURGLASS AMPOULE & TIFFANY STAINED-GLASS FLORA
// ============================================================================

/**
 * Draw a museum-grade leaded Tiffany stained-glass dome/chalice in current assembly space.
 * Dark charcoal-lead structural ribs (`glow = 0`) frame rich saturated jewel-toned translucent glass panes
 * with restrained luminescence (`0.14..0.38 * lit`) so every pane and lead line reads crisply!
 */
function drawTiffanyDome(ctx, m, R, domeH, panes, opts = {}) {
  const { pal, lit } = ctx
  const invert = !!opts.invert
  const scallop = opts.scallop ?? 0.12
  const hueStep = opts.hueStep ?? 48
  const nV = ctx.k(9, 6)

  const shellPt = (a, v) => {
    const r = R * (invert ? mix(0.2, 1.0, Math.pow(v, 0.65)) : Math.sin(v * Math.PI * 0.52))
    const wave = 1 + scallop * Math.abs(Math.sin(a * panes * 0.5)) * smooth(0.55, 1, v)
    const y = invert
      ? v * domeH
      : domeH * (1 - (1 - Math.cos(v * Math.PI * 0.52)) * 1.05) - scallop * R * 0.35 * Math.abs(Math.sin(a * panes * 0.5)) * smooth(0.65, 1, v)
    return [Math.cos(a) * r * wave, y, Math.sin(a) * r * wave]
  }

  // 1) Crisp dark leaded meridian ribs + concentric latitude rings + bold outer scalloped bezel (0 glow!)
  for (let i = 0; i < panes; i++) {
    const a = (i / panes) * TAU
    const pts = Array.from({ length: nV + 1 }, (_, j) => shellPt(a, j / nV))
    asmTube(m, pts, { sides: 5, cap: 'round', radius: () => R * 0.03, paint: t => paintLead(ctx, m, t) })
  }
  for (const vRing of [0.42, 0.74, 1.0]) {
    const nR = panes * 2
    const ringPts = Array.from({ length: nR + 1 }, (_, k) => shellPt((k / nR) * TAU, vRing))
    asmTube(m, ringPts, { sides: 5, cap: 'round', radius: () => R * (vRing === 1.0 ? 0.038 : 0.023), paint: t => paintLead(ctx, m, t) })
  }

  // 2) Rich jewel-toned Tiffany stained-glass petal panes (NO white-out neon!)
  for (let i = 0; i < panes; i++) {
    const a0 = ((i - 0.04) / panes) * TAU
    const a1 = ((i + 1.04) / panes) * TAU
    const hueShift = ((i % 4) - 1.5) * hueStep
    const jewelDark = tune(pal.discAt(0.28), -0.06, 1.25, hueShift)
    const jewelMid = tune(pal.discAt(0.58), 0.0, 1.2, hueShift * 0.9)
    const jewelAccent = tune(pal.glow2, -0.02, 1.15, hueShift * 0.8)
    surface(m, 3, nV, (u, v) => shellPt(mix(a0, a1, u), mix(0.06, 0.99, v)), {
      glass: true,
      paint: (u, v, p) => {
        lockRigid(m, p)
        const leadNear = Math.abs(u - 0.5) * 2
        const centerWarm = (1 - leadNear * 0.72) * (0.45 + 0.55 * (1 - Math.abs(v - 0.52) * 1.4))
        const col = patinaColor(ctx, m, mixc(jewelDark, jewelMid, 0.35 + centerWarm * 0.65), jewelAccent, p, v, 9, 0.25)
        const gAmt = clamp(0.12 + centerWarm * 0.28) * lit
        m.skin(0.76, 0.96, 0.34).ink(col, 0.55 + 0.42 * (1 - leadNear * 0.4)).glow(jewelAccent, gAmt)
      },
    })
  }

  // 3) Glowing inner lantern / pistil core anchored on bronze stem spanning stem mount -> dome apex
  const coreY = invert ? domeH * 0.34 : domeH * 0.42
  drawStrut(m, [[0, 0, 0], [0, coreY, 0], [0, domeH, 0]], R * 0.052, 6, t => paintBrass(ctx, m, t))
  drawLathe(m, [0, coreY - R * 0.18, 0], UP, R * 0.24, PROFILES.ball, {
    sides: 10, paint: v => m.skin(0.86, 0.96, 0.35).ink(pal.tip).glow(pal.glow2, (0.72 + 0.24 * v) * lit),
  })
}

function buildGlasswork(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
  const variant = spec.variant ?? 'hourglass'
  const hTot = H * mix(0.85, 1.15, clamp((sLen - 0.5) / 1.25))
  const stemFlex = 0.2

  // -------------------------------------------------------------------------
  // 4a. HOURGLASS: 4 plans (chronos, twin, triple, tilted)
  // -------------------------------------------------------------------------
  if (variant === 'hourglass') {
    const plan = ctx.once('plan', r => r.weighted({ chronos: 3, twin: 3, triple: 3, tilted: 3 }))

    const drawHourglassUnit = (R, struts = 4, hueShift = 0) => {
      const hgH = R * 2.0
      const sandCol = hueShift ? tune(pal.glow2, 0, 1.0, hueShift) : pal.glow2
      const sandCol2 = hueShift ? tune(pal.glow, 0, 1.0, hueShift * 0.6) : pal.glow
      drawLathe(m, [0, -R * 0.08, 0], UP, R * 0.92, [
        [0, 0], [0.85, 0.04], [1.06, 0.14], [1.02, 0.24], [0.82, 0.28], [0, 0.3],
      ], { sides: 12, paint: v => paintBrass(ctx, m, v) })
      drawLathe(m, [0, hgH - R * 0.04, 0], UP, R * 0.92, [
        [0, 0], [0.88, 0.04], [1.06, 0.14], [0.95, 0.28], [0.46, 0.44], [0.22, 0.68], [0, 0.95],
      ], { sides: 12, paint: v => paintBrass(ctx, m, 0.25 + v * 0.7) })

      for (let s = 0; s < struts; s++) {
        const a = (s / struts) * TAU + Math.PI * 0.25, dx = Math.cos(a), dz = Math.sin(a)
        drawStrut(m, curve([
          [dx * R * 0.82, R * 0.02, dz * R * 0.82], [dx * R * 0.96, hgH * 0.32, dz * R * 0.96],
          [dx * R * 0.72, hgH * 0.5, dz * R * 0.72], [dx * R * 0.96, hgH * 0.68, dz * R * 0.96],
          [dx * R * 0.82, hgH + R * 0.04, dz * R * 0.82],
        ], 10), R * 0.052, 6, t => paintLead(ctx, m, t))
      }

      const tricklePts = Array.from({ length: 13 }, (_, k) => [0, mix(R * 0.06, hgH, k / 12), 0])
      drawStrut(m, tricklePts, R * 0.032, 6, t => m.skin(0.86, 0.98, 0.45).ink(pal.tip).glow(sandCol, (0.72 + 0.24 * Math.sin(t * Math.PI * 4)) * lit))
      drawLathe(m, [0, R * 0.08, 0], UP, R * 0.74, [[0, 0], [0.92, 0.08], [0.98, 0.28], [0.68, 0.58], [0.3, 0.82], [0, 0.92]], {
        sides: 10, paint: v => m.skin(0.8, 0.94, 0.3).ink(mixc(pal.throat, sandCol, 0.35 + v * 0.6)).glow(sandCol, (0.55 + 0.35 * v) * lit),
      })
      drawLathe(m, [0, hgH * 0.52, 0], UP, R * 0.72, [[0, 0], [0.22, 0.12], [0.64, 0.42], [0.9, 0.68], [0.72, 0.76], [0, 0.72]], {
        sides: 10, paint: v => m.skin(0.8, 0.94, 0.3).ink(mixc(sandCol, sandCol2, v)).glow(sandCol2, (0.52 + 0.35 * v) * lit),
      })
      for (let p = 0; p < 4; p++) {
        const py = mix(hgH * 0.26, hgH * 0.56, p / 3)
        drawLathe(m, [0, py - R * 0.06, 0], UP, R * 0.068, PROFILES.ball, {
          sides: 6, paint: () => m.skin(0.88, 0.98, 0.5).ink(pal.tip).glow(sandCol, 0.94 * lit),
        })
      }
      drawLathe(m, [0, 0, 0], UP, R, PROF_HOURGLASS, {
        sides: ctx.k(16, 10), glass: true,
        paint: (v, a) => {
          const specG = Math.pow(Math.abs(Math.cos(a * 2)), 14) * 0.16
          m.skin(0.86, 0.99, 0.46).ink(mixc(slateTone(pal), glassTone(pal), 0.45 + 0.35 * (1 - Math.abs(v - 0.5) * 2)), 0.74).glow(sandCol2, specG * lit)
        },
      })
    }

    drawSurrealBase(ctx, m, H, H * 0.09, plan === 'tilted' ? 'nouveau' : 'plinth')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.1, 0], [0, hTot * 0.2, 0]], 6), H * 0.068, H * 0.048, stemFlex * 0.72, 0, { style: 'brass', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * 0.21 * tipS
    beginAssembly(m, frame(topF.o, UP), 1, stemFlex * 0.72, 0)

    if (plan === 'twin') {
      // Twin asymmetric hourglasses bridged on a curved brass yoke!
      drawStrut(m, [[-R * 1.15, R * 0.12, 0], [0, 0, 0], [R * 1.15, R * 0.55, 0]], R * 0.13, 6, t => paintBrass(ctx, m, t))
      withSubFrame(m, [-R * 1.12, R * 0.12, 0], UP, () => drawHourglassUnit(R * 0.86, 4, 0))
      withSubFrame(m, [R * 1.12, R * 0.55, 0], norm([0.22, 0.97, 0]), () => drawHourglassUnit(R * 0.68, 3, 125))
      m.at()
      return
    }
    if (plan === 'triple') {
      // Stacked double-tier chronos tower framed by an outer brass astrolabe gimbal ring!
      drawHourglassUnit(R * 0.82, 4, 0)
      withSubFrame(m, [0, R * 1.68, 0], UP, () => drawHourglassUnit(R * 0.58, 3, 90))
      const gR = R * 1.38, gC = [0, R * 1.4, 0]
      const gPts = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * TAU
        return [gC[0] + Math.cos(a) * gR, gC[1] + Math.sin(a) * gR, Math.sin(a) * gR * 0.28]
      })
      tube(m, gPts, { sides: 6, cap: 'round', keepRoot: true, radius: () => R * 0.055, paint: t => paintBrass(ctx, m, t) })
      drawStrut(m, [[-gR, gC[1], 0], [gR, gC[1], 0]], R * 0.045, 5, t => paintLead(ctx, m, t))
      m.at()
      return
    }
    if (plan === 'tilted') {
      // Leaning Art Nouveau curved cradle suspending a dramatically tilted hourglass!
      const cPts = curve([[0, 0, 0], [-R * 1.1, R * 0.5, 0], [-R * 1.25, R * 1.65, 0], [-R * 0.2, R * 2.45, 0]], 12)
      tube(m, cPts, { sides: 7, cap: 'round', keepRoot: true, radius: t => R * mix(0.14, 0.065, t), paint: t => paintLead(ctx, m, t) })
      withSubFrame(m, [0, R * 0.22, 0], norm([0.36, 0.93, 0]), () => drawHourglassUnit(R * 0.95, 4, 0))
      m.at()
      return
    }

    drawHourglassUnit(R, spec.struts ?? 4, 0)
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 4b. AMPOULE: 4 plans (candelabra, weeping, cluster, lanternrack)
  // -------------------------------------------------------------------------
  if (variant === 'ampoule') {
    const plan = ctx.once('plan', r => r.weighted({ candelabra: 3, weeping: 3, cluster: 3, lanternrack: 3 }))

    const drawAmpoule = (aR, hueShift, hanging = false) => {
      const dir = hanging ? DOWN : UP
      withSubFrame(m, [0, 0, 0], dir, () => {
        drawLathe(m, [0, -aR * 0.08, 0], UP, aR * 0.46, PROF_CAP, { sides: 8, paint: v => paintBrass(ctx, m, v) })
        drawStrut(m, [[0, 0, 0], [0, aR * 2.08, 0]], aR * 0.042, 5, t => m.skin(0.82, 0.96, 0.4).ink(pal.tip).glow(pal.glow2, (0.5 + 0.35 * t) * lit))
        const pCol = tune(pal.glow2, 0, 1.05, hueShift)
        for (let k = 0; k < 4; k++) {
          const py = aR * mix(0.32, 1.62, k / 3)
          const pr = aR * (k === 1 ? 0.33 : k === 2 ? 0.23 : 0.27)
          drawLathe(m, [0, py - pr, 0], UP, pr, PROFILES.ball, {
            sides: 8, paint: v => m.skin(0.84, 0.98, 0.45).ink(mixc(pal.tip, pCol, 0.55)).glow(pCol, (0.68 + 0.28 * v) * lit),
          })
        }
        drawLathe(m, [0, aR * 1.98, 0], UP, aR * 0.36, PROF_CAP, { sides: 8, paint: v => paintBrass(ctx, m, v) })
        drawLathe(m, [0, 0, 0], UP, aR, PROF_AMPOULE, {
          sides: ctx.k(14, 9), glass: true,
          paint: (v, a) => m.skin(0.86, 0.99, 0.46).ink(mixc(slateTone(pal), glassTone(pal), 0.45 + v * 0.35), 0.74)
            .glow(pCol, Math.pow(Math.abs(Math.cos(a * 2)), 14) * 0.14 * lit),
        })
      })
    }

    if (plan === 'cluster') {
      // Multi-stemmed asymmetric grove of 5 unequal apothecary phials rising from dark roots
      drawSurrealBase(ctx, m, H, H * 0.095, 'sprawl')
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + rng.range(-0.2, 0.2)
        const sc = i === 0 ? 1.05 : mix(0.65, 0.9, i / 4)
        const hI = hTot * mix(0.32, 0.56, i === 0 ? 1 : (5 - i) / 5)
        const reach = H * (i === 0 ? 0.04 : rng.range(0.14, 0.24))
        const ph = i * 0.2
        const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [Math.cos(a) * reach * 0.5, hI * 0.5, Math.sin(a) * reach * 0.5], [Math.cos(a) * reach, hI, Math.sin(a) * reach]], 8), H * 0.04 * sc, H * 0.022 * sc, stemFlex, ph, { style: 'lead', flutes: 5 })
        beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, ph)
        drawAmpoule(H * 0.135 * sc * tipS, i * 52, false)
        m.at()
      }
      return
    }

    if (plan === 'weeping') {
      // Graceful arching willow-iron stems with hanging teardrop glass spore-ampoules!
      drawSurrealBase(ctx, m, H, H * 0.09, 'nouveau')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.03, hTot * 0.42, 0], [-H * 0.02, hTot * 0.8, 0]], 11), H * 0.056, H * 0.026, stemFlex, 0, { style: 'lead', flutes: 6 })
      for (let i = 0; i < 5; i++) {
        const tA = mix(0.48, 0.96, i / 4), pf = sampleFrames(fs, tA), a = i * GOLDEN
        const reach = H * mix(0.32, 0.18, i / 4) * tipS
        beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
        const armPts = curve([[0, 0, 0], [reach * 0.52, H * 0.12, 0], [reach * 0.92, H * 0.06, 0], [reach, -H * 0.02, 0]], 8)
        tube(m, armPts, { sides: 6, cap: 'round', keepRoot: true, radius: t => H * mix(0.02, 0.01, t), paint: t => paintLead(ctx, m, t) })
        withSubFrame(m, armPts[armPts.length - 1], UP, () => drawAmpoule(H * mix(0.115, 0.085, i / 4) * tipS, i * 62, true))
        m.at()
      }
      return
    }

    if (plan === 'lanternrack') {
      // Tall spiral vine-iron trellis studded spirally with glowing apothecary phials!
      drawSurrealBase(ctx, m, H, H * 0.09, 'tripod')
      const spinePts = Array.from({ length: 14 }, (_, i) => {
        const t = i / 13, a = t * 1.4 * TAU, rr = H * 0.05 * Math.sin(t * Math.PI)
        return [Math.cos(a) * rr, mix(-H * 0.006, hTot * 0.88, t), Math.sin(a) * rr]
      })
      const fs = drawBoundStem(ctx, m, spinePts, H * 0.058, H * 0.024, stemFlex, 0, { style: 'brass', flutes: 6 })
      for (let i = 0; i < 5; i++) {
        const tA = mix(0.3, 0.94, i / 4), pf = sampleFrames(fs, tA), a = i * GOLDEN
        const reach = H * mix(0.22, 0.1, i / 4) * tipS
        beginAssembly(m, frame(pf.o, UP, [Math.cos(a), 0, Math.sin(a)]), 1, tA * stemFlex, 0)
        drawStrut(m, [[0, 0, 0], [reach * 0.6, H * 0.04, 0], [reach, 0, 0]], H * 0.015, 5, t => paintBrass(ctx, m, t))
        withSubFrame(m, [reach, 0, 0], UP, () => drawAmpoule(H * mix(0.105, 0.078, i / 4) * tipS, i * 55, i % 2 === 0))
        m.at()
      }
      return
    }

    // Plan 4: 'candelabra'
    drawSurrealBase(ctx, m, H, H * 0.088, 'tripod')
    const count = spec.count ?? 4
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.015, hTot * 0.22, 0], [0, hTot * 0.45, 0]], 8), H * 0.056, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 5 })
    beginAssembly(m, frame(fs[fs.length - 1].o, UP), 1, stemFlex, 0)
    drawAmpoule(H * 0.165 * tipS, 0, false)
    m.at()
    for (let i = 0; i < count; i++) {
      const tA = mix(0.42, 0.85, i / Math.max(1, count - 1)), pf = sampleFrames(fs, tA)
      const a = (i / count) * TAU + rng.range(-0.18, 0.18), dx = Math.cos(a), dz = Math.sin(a)
      const reach = H * mix(0.26, 0.18, i / Math.max(1, count - 1)) * tipS
      const rise = H * mix(0.14, 0.22, (i % 2) * 0.6 + 0.2)
      beginAssembly(m, frame(pf.o, UP), 1, tA * stemFlex, 0)
      const tip = [dx * reach, rise, dz * reach]
      drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.55, rise * 0.4, dz * reach * 0.55], tip], 7), H * 0.018, 6, t => paintLead(ctx, m, t))
      withSubFrame(m, tip, norm([dx * 0.24, 0.96, dz * 0.24]), () => drawAmpoule(H * mix(0.12, 0.095, i / Math.max(1, count - 1)) * tipS, (i + 1) * 58, false))
      m.at()
    }
    return
  }

  // -------------------------------------------------------------------------
  // 4c. TIFFANY PARASOL: 4 plans (parasol, cluster, pagodashade, weeping)
  // -------------------------------------------------------------------------
  if (variant === 'tiffany') {
    const plan = ctx.once('plan', r => r.weighted({ parasol: 3, cluster: 3, pagodashade: 3, weeping: 3 }))
    const panes = spec.panes ?? 14

    if (plan === 'cluster') {
      // Bouquet of 3 unequal Tiffany leaded-glass parasol lamps on intertwined curving whiplash stems!
      drawSurrealBase(ctx, m, H, H * 0.1, 'nouveau')
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rng.range(-0.22, 0.22)
        const sc = i === 0 ? 0.88 : mix(0.58, 0.72, i / 2)
        const hI = hTot * (i === 0 ? 0.78 : mix(0.48, 0.62, i / 2))
        const reach = H * (i === 0 ? 0.06 : 0.22)
        const ph = i * 0.2
        const fs = drawBoundStem(ctx, m, curve([
          [0, -H * 0.006, 0], [Math.cos(a) * reach * 0.7, hI * 0.36, Math.sin(a) * reach * 0.7],
          [Math.cos(a) * reach * 1.1, hI * 0.72, Math.sin(a) * reach * 1.1], [Math.cos(a) * reach, hI, Math.sin(a) * reach],
        ], 10), H * 0.052 * sc, H * 0.024 * sc, stemFlex, ph, { style: 'lead', flutes: 6 })
        const topF = fs[fs.length - 1]
        const R = H * 0.28 * sc * tipS, domeH = H * 0.18 * sc * tipS
        beginAssembly(m, frame([topF.o[0], topF.o[1] - domeH * 0.42, topF.o[2]], UP), 1, stemFlex, ph)
        drawLathe(m, [0, domeH - R * 0.04, 0], UP, R * 0.24, [[0, 0], [0.85, 0.1], [0.65, 0.35], [0.35, 0.78], [0, 1.35]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
        drawTiffanyDome(ctx, m, R, domeH, Math.max(8, Math.round(panes * sc)), { invert: false, scallop: 0.13, hueStep: 48 + i * 12 })
        m.at()
      }
      return
    }

    if (plan === 'pagodashade') {
      // Double-tiered Tiffany pagoda-lamp canopy on dark carved bronze column!
      drawSurrealBase(ctx, m, H, H * 0.098, 'plinth')
      const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.42, 0], [0, hTot * 0.82, 0]], 11), H * 0.07, H * 0.032, stemFlex * 0.8, 0, { style: 'lead', flutes: 6, flare: 0.48 })
      // Lower wide Tiffany shade tier
      const pf1 = sampleFrames(fs, 0.68)
      beginAssembly(m, frame([pf1.o[0], pf1.o[1] - H * 0.08, pf1.o[2]], UP), 1, 0.68 * stemFlex * 0.8, 0)
      drawTiffanyDome(ctx, m, H * 0.36 * tipS, H * 0.18 * tipS, panes, { invert: false, scallop: 0.14, hueStep: 42 })
      m.at()
      // Upper crown Tiffany shade tier + finial
      const topF = fs[fs.length - 1]
      const R2 = H * 0.22 * tipS, dH2 = H * 0.15 * tipS
      beginAssembly(m, frame([topF.o[0], topF.o[1] - dH2 * 0.4, topF.o[2]], UP), 1, stemFlex * 0.8, 0)
      drawLathe(m, [0, dH2 - R2 * 0.04, 0], UP, R2 * 0.28, [[0, 0], [0.85, 0.1], [0.42, 0.65], [0, 1.45]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
      drawTiffanyDome(ctx, m, R2, dH2, 10, { invert: false, scallop: 0.12, hueStep: 56 })
      m.at()
      return
    }

    if (plan === 'weeping') {
      // Gracefully arching Art Nouveau bronze swan-neck suspending a deeply ruffled lily-bell Tiffany shade!
      drawSurrealBase(ctx, m, H, H * 0.095, 'nouveau')
      const leanA = rng.range(0, TAU), dx = Math.cos(leanA), dz = Math.sin(leanA)
      const reach = H * 0.26
      const fs = drawBoundStem(ctx, m, curve([
        [0, -H * 0.006, 0], [-dx * H * 0.04, hTot * 0.34, -dz * H * 0.04],
        [dx * reach * 0.28, hTot * 0.78, dz * reach * 0.28], [dx * reach * 0.88, hTot * 0.88, dz * reach * 0.88],
        [dx * reach, hTot * 0.74, dz * reach],
      ], 14), H * 0.064, H * 0.024, stemFlex, 0, { style: 'lead', flutes: 6, flare: 0.5 })
      const topF = fs[fs.length - 1]
      const R = H * 0.3 * tipS, domeH = H * 0.28 * tipS
      beginAssembly(m, frame([topF.o[0], topF.o[1] - domeH * 0.92, topF.o[2]], UP), 1, stemFlex, 0)
      drawLathe(m, [0, domeH - R * 0.04, 0], UP, R * 0.26, [[0, 0], [0.85, 0.12], [0.55, 0.45], [0, 0.95]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
      drawTiffanyDome(ctx, m, R, domeH, 12, { invert: false, scallop: 0.18, hueStep: 44 })
      m.at()
      return
    }

    // Plan 4: 'parasol' — Classic Art Nouveau whiplash stem + grand scalloped Tiffany stained-glass dome
    drawSurrealBase(ctx, m, H, H * 0.095, 'nouveau')
    const leanA = rng.range(0, TAU), lean = H * 0.08
    const fs = drawBoundStem(ctx, m, curve([
      [0, -H * 0.006, 0], [Math.cos(leanA) * lean, hTot * 0.28, Math.sin(leanA) * lean],
      [-Math.cos(leanA) * lean * 0.7, hTot * 0.56, -Math.sin(leanA) * lean * 0.7], [0, hTot * 0.76, 0],
    ], 12), H * 0.068, H * 0.03, stemFlex, 0, { style: 'lead', flutes: 6, flare: 0.55 })
    const topF = fs[fs.length - 1]
    const R = H * 0.36 * tipS, domeH = H * 0.22 * tipS
    beginAssembly(m, frame([topF.o[0], topF.o[1] - domeH * 0.45, topF.o[2]], UP), 1, stemFlex, 0)
    drawLathe(m, [0, domeH - R * 0.04, 0], UP, R * 0.24, [[0, 0], [0.85, 0.1], [0.65, 0.35], [0.35, 0.78], [0, 1.35]], { sides: 8, paint: v => paintBrass(ctx, m, v) })
    drawTiffanyDome(ctx, m, R, domeH, panes, { invert: false, scallop: 0.12, hueStep: 46 })
    m.at()
    return
  }

  // -------------------------------------------------------------------------
  // 4d. STAINED CUP: 4 plans (chalice, bouquet, goblet, lotus)
  // -------------------------------------------------------------------------
  if (variant === 'stainedcup') {
    const plan = ctx.once('plan', r => r.weighted({ chalice: 3, bouquet: 3, goblet: 3, lotus: 3 }))
    const panes = spec.panes ?? 10

    if (plan === 'bouquet') {
      drawSurrealBase(ctx, m, H, H * 0.095, 'nouveau')
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rng.range(-0.22, 0.22)
        const sc = i === 0 ? 0.92 : mix(0.62, 0.76, i / 2)
        const hI = hTot * (i === 0 ? 0.52 : mix(0.32, 0.44, i / 2))
        const reach = H * (i === 0 ? 0.04 : 0.2)
        const ph = i * 0.22
        const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [Math.cos(a) * reach * 0.5, hI * 0.5, Math.sin(a) * reach * 0.5], [Math.cos(a) * reach, hI, Math.sin(a) * reach]], 9), H * 0.048 * sc, H * 0.026 * sc, stemFlex, ph, { style: 'lead', flutes: 6 })
        beginAssembly(m, frame(fs[fs.length - 1].o, norm([Math.cos(a) * 0.16, 0.98, Math.sin(a) * 0.16])), 1, stemFlex, ph)
        drawTiffanyDome(ctx, m, H * 0.2 * sc * tipS, H * 0.29 * sc * tipS, Math.max(6, Math.round(panes * sc)), { invert: true, scallop: 0.15, hueStep: 52 + i * 16 })
        m.at()
      }
      return
    }

    drawSurrealBase(ctx, m, H, H * 0.09, plan === 'goblet' ? 'plinth' : 'nouveau')
    const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [H * 0.02, hTot * 0.24, 0], [0, hTot * 0.46, 0]], 9), H * 0.06, H * 0.032, stemFlex, 0, { style: 'lead', flutes: 6 })
    const topF = fs[fs.length - 1]
    const R = H * (plan === 'lotus' ? 0.29 : plan === 'goblet' ? 0.2 : 0.24) * tipS
    const cupH = H * (plan === 'goblet' ? 0.42 : plan === 'lotus' ? 0.26 : 0.34) * tipS

    beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)
    drawLathe(m, [0, -R * 0.14, 0], UP, R * 0.46, [[0, 0], [0.65, 0.16], [1.0, 0.55], [0.75, 0.72], [0, 0.65]], { sides: 8, paint: v => paintLead(ctx, m, v) })
    drawTiffanyDome(ctx, m, R, cupH, panes, { invert: true, scallop: 0.16, hueStep: 52 })
    if (plan === 'lotus') {
      // Inner overlapping second jewel-glass petal chalice!
      drawTiffanyDome(ctx, m, R * 0.62, cupH * 1.18, Math.max(6, panes - 2), { invert: true, scallop: 0.14, hueStep: 68 })
    } else if (plan === 'goblet') {
      // Outer gothic flying-buttress lead filigree arches embracing the goblet!
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU
        drawStrut(m, curve([
          [0, -R * 0.08, 0], [Math.cos(a) * R * 1.18, cupH * 0.35, Math.sin(a) * R * 1.18],
          [Math.cos(a) * R * 1.02, cupH * 0.96, Math.sin(a) * R * 1.02],
        ], 9), R * 0.05, 5, t => paintBrass(ctx, m, t))
      }
    }
    m.at()

    if (plan === 'chalice') {
      for (let i = 0; i < 2; i++) {
        const a = i * Math.PI + rng.range(-0.35, 0.35), pf = sampleFrames(fs, 0.56)
        const dx = Math.cos(a), dz = Math.sin(a), reach = H * 0.21 * tipS, rise = H * 0.16 * tipS
        beginAssembly(m, frame(pf.o, UP), 1, 0.56 * stemFlex, 0)
        const tip = [dx * reach, rise, dz * reach]
        drawStrut(m, curve([[0, 0, 0], [dx * reach * 0.58, rise * 0.45, dz * reach * 0.58], tip], 7), H * 0.016, 5, t => paintLead(ctx, m, t))
        withSubFrame(m, tip, norm([dx * 0.32, 0.94, dz * 0.32]), () => drawTiffanyDome(ctx, m, R * 0.48, cupH * 0.48, 6, { invert: true, scallop: 0.12, hueStep: 68 }))
        m.at()
      }
    }
    return
  }

  // -------------------------------------------------------------------------
  // 4e. KALEIDOSCOPE (Rose Window): 4 plans (rose, triptych, twin, arch)
  // -------------------------------------------------------------------------
  const plan = ctx.once('plan', r => r.weighted({ rose: 3, triptych: 3, twin: 3, arch: 3 }))
  drawSurrealBase(ctx, m, H, H * 0.095, plan === 'arch' ? 'plinth' : 'nouveau')

  const drawRoseWheel = (wheelC, wheelR, spokes) => {
    for (const [rFrac, thick] of [[0.26, 0.04], [0.64, 0.034], [1.0, 0.056]]) {
      const r = wheelR * rFrac, segs = spokes * 2
      const rPts = Array.from({ length: segs + 1 }, (_, k) => {
        const a = (k / segs) * TAU
        const lobe = rFrac === 1.0 ? 1 + 0.05 * Math.abs(Math.sin(a * spokes * 0.5)) : 1
        return [wheelC[0] + Math.cos(a) * r * lobe, wheelC[1] + Math.sin(a) * r * lobe, wheelC[2]]
      })
      asmTube(m, rPts, { sides: 6, cap: 'round', radius: () => wheelR * thick, paint: t => paintLead(ctx, m, t) })
    }
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU
      const rimP = [wheelC[0] + Math.cos(a) * wheelR, wheelC[1] + Math.sin(a) * wheelR, wheelC[2]]
      drawStrut(m, [wheelC, rimP], wheelR * 0.028, 5, t => paintLead(ctx, m, t))
      const a0 = ((i - 0.03) / spokes) * TAU, a1 = ((i + 1.03) / spokes) * TAU
      for (const [rA, rB, ringIdx] of [[0.24, 0.65, 0], [0.63, 1.01, 1]]) {
        const hShift = ((i + ringIdx * 2) % 6) * 44 - 90
        const paneDark = tune(pal.discAt(0.3 + ringIdx * 0.25), -0.05, 1.25, hShift)
        const paneGlow = tune(pal.glow2, -0.02, 1.15, hShift * 0.8)
        surface(m, 3, 3, (u, v) => {
          const ang = mix(a0, a1, u), rad = wheelR * mix(rA, rB, v)
          const zFacet = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * wheelR * 0.05 * (ringIdx === 0 ? 1 : -1)
          return [wheelC[0] + Math.cos(ang) * rad, wheelC[1] + Math.sin(ang) * rad, wheelC[2] + zFacet]
        }, {
          glass: true,
          paint: (u, v, p) => {
            lockRigid(m, p)
            const center = Math.sin(u * Math.PI)
            m.skin(0.78, 0.96, 0.36).ink(mixc(paneDark, paneGlow, v * 0.45 + center * 0.25), 0.62 + 0.35 * center)
              .glow(paneGlow, (0.14 + 0.28 * center) * lit)
          },
        })
      }
    }
    drawLathe(m, [wheelC[0], wheelC[1], wheelC[2] - wheelR * 0.14], [0, 0, 1], wheelR * 0.24, [
      [0, 0], [0.72, 0.18], [1.0, 0.56], [0.72, 0.94], [0, 1.12],
    ], {
      sides: 12, paint: v => m.skin(0.86, 0.99, 0.5).ink(mixc(pal.glow2, pal.tip, Math.sin(v * Math.PI))).glow(pal.glow2, (0.72 + 0.24 * Math.sin(v * Math.PI)) * lit),
    })
  }

  const fs = drawBoundStem(ctx, m, curve([[0, -H * 0.006, 0], [0, hTot * 0.22, -H * 0.015], [0, hTot * 0.4, 0]], 9), H * 0.068, H * 0.036, stemFlex, 0, { style: 'lead', flutes: 6 })
  const topF = fs[fs.length - 1]
  const wheelR = H * 0.31 * tipS
  const spokes = spec.spokes ?? 12
  beginAssembly(m, frame(topF.o, UP), 1, stemFlex, 0)

  if (plan === 'triptych') {
    // Central rose window flanked by two smaller tilted side rose-medallions on curved gothic iron arms!
    const wheelC = [0, wheelR * 1.0, 0]
    drawStrut(m, [[0, 0, 0], wheelC], wheelR * 0.065, 6, t => paintLead(ctx, m, t))
    drawRoseWheel(wheelC, wheelR * 0.88, spokes)
    for (const s of [-1, 1]) {
      const sideC = [s * wheelR * 1.48, wheelR * 0.72, -wheelR * 0.22]
      drawStrut(m, curve([[0, wheelR * 0.1, 0], [s * wheelR * 0.82, wheelR * 0.2, 0], sideC], 8), wheelR * 0.055, 6, t => paintLead(ctx, m, t))
      withSubFrame(m, sideC, UP, () => drawRoseWheel([0, 0, 0], wheelR * 0.48, 8), norm([s * 0.85, 0, 0.52]))
    }
    m.at()
    return
  }

  if (plan === 'twin') {
    // Tandem double rose-wheels staggered vertically on a sweeping S-curved wrought-iron spine!
    const c1 = [-wheelR * 0.22, wheelR * 0.72, 0]
    const c2 = [wheelR * 0.28, wheelR * 1.82, 0]
    drawStrut(m, curve([[0, 0, 0], c1, [0, wheelR * 1.28, 0], c2], 12), wheelR * 0.062, 6, t => paintLead(ctx, m, t))
    drawRoseWheel(c1, wheelR * 0.76, 10)
    drawRoseWheel(c2, wheelR * 0.56, 8)
    m.at()
    return
  }

  if (plan === 'arch') {
    // Pointed gothic cathedral arch enclosing a rose oculus atop triple vertical stained-glass lancets!
    const archW = wheelR * 1.05, archH = wheelR * 2.15
    for (const s of [-1, 1]) {
      drawStrut(m, curve([
        [0, 0, 0], [s * archW, wheelR * 0.15, 0], [s * archW, archH * 0.55, 0], [s * archW * 0.62, archH * 0.86, 0], [0, archH, 0],
      ], 14), wheelR * 0.06, 6, t => paintLead(ctx, m, t))
    }
    drawStrut(m, [[-archW, archH * 0.46, 0], [archW, archH * 0.46, 0]], wheelR * 0.045, 5, t => paintLead(ctx, m, t))
    // 3 vertical lancet stained-glass panes beneath the transom
    for (let k = -1; k <= 1; k++) {
      const lx0 = (k - 0.44) * archW * 0.62, lx1 = (k + 0.44) * archW * 0.62
      const hShift = k * 55
      const paneC = tune(pal.discAt(0.45), -0.04, 1.25, hShift)
      const paneG = tune(pal.glow2, -0.02, 1.15, hShift * 0.8)
      surface(m, 3, 4, (u, v) => [mix(lx0, lx1, u), mix(wheelR * 0.16, archH * 0.45, v), 0], {
        glass: true,
        paint: (u, v, p) => {
          lockRigid(m, p)
          const mid = Math.sin(u * Math.PI)
          m.skin(0.78, 0.96, 0.35).ink(mixc(paneC, paneG, v * 0.4), 0.65 + 0.32 * mid).glow(paneG, (0.14 + 0.25 * mid) * lit)
        },
      })
    }
    drawRoseWheel([0, archH * 0.66, 0], archW * 0.58, 10)
    m.at()
    return
  }

  // Plan 4: 'rose' — Classic grand vertical cathedral rose window in wrought-iron forks
  const wheelC = [0, wheelR * 1.02, 0]
  for (const side of [-1, 1]) {
    const aRim = -Math.PI * 0.5 + side * 0.62
    const rimPt = [wheelC[0] + Math.cos(aRim) * wheelR, wheelC[1] + Math.sin(aRim) * wheelR, 0]
    drawStrut(m, curve([[0, -H * 0.01, 0], [side * wheelR * 0.36, wheelR * 0.12, 0], rimPt], 7), wheelR * 0.068, 6, t => paintLead(ctx, m, t))
  }
  drawStrut(m, [[0, 0, 0], wheelC], wheelR * 0.062, 6, t => paintLead(ctx, m, t))
  drawRoseWheel(wheelC, wheelR, spokes)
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
