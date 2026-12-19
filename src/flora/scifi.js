// Sci-Fi Cinema & TV Inspired Flora Engine: 6 procedural alien botanical archetypes
// powering 24 iconic original flora families (Pandora rainforest & reef, symbiotic biome,
// prismatic shimmer, toxic jungle, abyssal ocean, and classic sci-fi legends).
// Zero Three.js imports, deterministic ctx.rng only, zero-tear animation & zero floating pieces.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, smooth, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Smooth spectral prismatic RGB color (0..1) for Shimmer & iridescent alien organs. */
function prismCol(u, sat = 0.85) {
  const a = u * TAU
  const r = 0.52 + 0.48 * Math.cos(a)
  const g = 0.52 + 0.48 * Math.cos(a - TAU / 3)
  const b = 0.52 + 0.48 * Math.cos(a - (2 * TAU) / 3)
  return [mix(0.88, r, sat), mix(0.88, g, sat), mix(0.88, b, sat)]
}

/** Sample a polyline pts at normalized parameter t in [0, 1]. */
function samplePath(pts, t) {
  const N = pts.length - 1
  if (N <= 0) return pts[0]
  const f = clamp(t) * N
  const j = Math.min(N - 1, Math.floor(f))
  return lerp(pts[j], pts[j + 1], f - j)
}

/** Add a grounded root system using ROOTS[style] at the plant's foot. */
function addRoots(ctx, m, H, style = 'web', r = H * 0.1) {
  const sk = {
    limbs: [{
      nodes: [
        { p: [0, 0, 0], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [0, H * 0.22, 0], r: r * 0.55, t: 0.22, flex: 0.08, phase: 0, len: H * 0.22, u: 1 },
      ],
      depth: 0,
      dir: UP,
    }],
    tips: [],
    height: H,
    length: H,
  }
  const fn = ROOTS[style] ?? ROOTS.web
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  m.at()
}

/**
 * Zero-tear structural stem/branch/vine/cable tube.
 * Every ring locks its pivot to pivotFn(t) (defaulting to centerline q(t)) with part=false, flex=0, bind(mix(flex0, flex1, t), ph).
 */
function stemTube(m, pts, {
  r0 = 0.04, r1 = 0.015, radius = null, sides = 8, flex0 = 0, flex1 = 0.35, ph = 0,
  cap = 'round', section = null, flat = 1, twist = 0, facets = 0, square = 0, pivotFn = null, paint = null,
} = {}) {
  m.at()
  const rad = radius ?? (t => mix(r0, r1, t))
  tube(m, pts, {
    sides, keepRoot: true, cap, section, flat, twist, facets, square,
    radius: rad,
    paint: (t, a, p, n) => {
      const q = pivotFn ? pivotFn(t) : samplePath(pts, t)
      const fl = mix(flex0, flex1, t)
      m.root(q, UP, false).bind(fl, ph).flex(0)
      if (paint) paint(t, a, p, n, fl)
    },
  })
  m.at()
}

/**
 * Enter a perennial structural body frame anchored at attachPt with part=false so it never tears in winter/beating
 * while staying 100% locked to its parent stem's bind(bindFlex, bindPh).
 */
function enterBody(m, attachPt, dir, bindFlex, bindPh, scale = 1) {
  m.at(frame(attachPt, dir), scale).root([0, 0, 0], UP, false).bind(bindFlex, bindPh).flex(0)
}

/**
 * Zero-tear glowing hanging/trailing silk filament or whip tendril attached directly at attachPt.
 * Uses perennial part=false rooted at attachPt so neighboring curtains never tear in winter,
 * while ramping flex(swayAmp, t, ph) from t=0 (0 drift at joint) to t=1 (fluid wind/water ripple).
 */
function drawFilament(ctx, m, attachPt, dir, length, r0, bindFlex, bindPh, {
  droop = 0.8, curl = 0, swayAmp = 0.14, ph = 0, sides = 3, segs = 7,
  col0 = null, col1 = null, glowCol = null, glowAmt = 0.85, bead = true, beadR = null, glass = false,
} = {}) {
  const { pal, lit } = ctx
  const c0 = col0 ?? pal.threadAt(0.2)
  const c1 = col1 ?? pal.tip
  const gc = glowCol ?? pal.glow
  const pts = []
  let p = [0, 0, 0]
  let d = [0, 1, 0]
  const f = frame(attachPt, dir)
  const gLocal = [-(f.x[1]), -(f.y[1]), -(f.z[1])]
  const step = length / segs
  for (let i = 0; i <= segs; i++) {
    pts.push(p)
    const t = i / segs
    const curlX = curl ? Math.sin(t * TAU * 1.4 + ph * 6) * curl * 0.22 : 0
    const curlZ = curl ? Math.cos(t * TAU * 1.4 + ph * 6) * curl * 0.22 : 0
    d = norm(add(add(d, mul(gLocal, droop * 0.3)), [curlX, 0, curlZ]))
    p = mad(p, d, step)
  }
  enterBody(m, attachPt, dir, bindFlex, bindPh, 1)
  tube(m, pts, {
    sides, keepRoot: true, cap: 'point', thin: glass,
    radius: t => r0 * mix(1.0, 0.28, t),
    paint: t => {
      m.flex(swayAmp, t, ph).skin(glass ? 0.88 : 0.72, 0.92, 0.35)
        .ink(mixc(c0, c1, t), 0.7 + 0.3 * t)
        .glow(gc, (0.28 + 0.72 * t) * glowAmt * lit)
    },
  })
  if (bead) {
    const tip = pts[pts.length - 1]
    const br = beadR ?? r0 * 2.4
    turned(m, tip, d, br, PROFILES.drop, {
      sides: Math.max(4, sides + 1),
      paint: v => m.flex(swayAmp, 1, ph).skin(0.88, 0.96, 0.4).ink(c1).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
  }
  m.at()
}

/** Reusable glowing layered blossom/lotus/wildflower head attached cleanly at attachPt (zero-tear). */
function drawSciFiBloom(ctx, m, attachPt, dir, R, bindFlex, bindPh, {
  petals = 6, whorls = 2, cup = 0.5, curl = 0.25, glass = false, rainbow = false,
  hueOff = 0, pointed = true, stamens = 5, ph = 0, pedicel = 0,
} = {}) {
  const { pal, lit } = ctx
  let headPt = attachPt
  if (pedicel > 0) {
    headPt = mad(attachPt, dir, pedicel)
    stemTube(m, [attachPt, headPt], {
      r0: R * 0.12, r1: R * 0.09, sides: 4, flex0: bindFlex, flex1: bindFlex, ph: bindPh,
      paint: t => m.skin(0.55, 0.78).ink(pal.leafAt(0.35 + t * 0.3)).glow(pal.glow, 0.3 * t * lit),
    })
  }
  const f = frame(headPt, dir)
  const from = m.n
  // Keep entire bloom in one shared frame + pivot so petals/receptacle/stamens stay 100% locked!
  enterBody(m, headPt, dir, bindFlex, bindPh, R)
  turned(m, [0, -0.02, 0], UP, 0.28, [[0, 0], [0.9, 0.18], [1, 0.45], [0.55, 0.72], [0, 0.78]], {
    sides: ctx.sides(8),
    paint: v => m.flex(0).skin(0.65, 0.85, 0.25).ink(mixc(pal.throat, pal.tip, v)).glow(pal.glow2, (0.45 + 0.55 * v) * lit),
  })
  const nu = ctx.k(4, 3), nv = ctx.k(5, 3)
  for (let w = 0; w < whorls; w++) {
    const q = whorls === 1 ? 0.5 : w / (whorls - 1)
    const cnt = Math.max(3, Math.round(petals * mix(1, 0.82, q)))
    const pScale = mix(1.05, 0.62, q)
    const tilt = mix(1.16 - cup * 0.66, 0.48 - cup * 0.22, q)
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + w * (Math.PI / cnt)
      const pCol = rainbow ? prismCol(hueOff + i / cnt + w * 0.2, 0.82) : pal.discAt(clamp(0.25 + q * 0.35))
      const gCol = rainbow ? prismCol(hueOff + i / cnt + 0.15, 0.9) : (w === whorls - 1 ? pal.glow2 : pal.glow)
      const ca = Math.cos(a), sa = Math.sin(a), st = Math.sin(tilt), ct = Math.cos(tilt)
      // Write petal directly in bloom's shared local frame (zero axis mismatch between petals & receptacle!)
      const pY = [ca * st, ct, sa * st]
      const pX = [-sa, 0, ca]
      const pZ = cross(pX, pY)
      surface(m, nu, nv, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** (pointed ? 0.85 : 0.48)
        const bowl = (1 - s * s) * (0.14 * cup) * Math.sin(Math.PI * v)
        const lx = s * 0.4 * env * pScale
        const ly = v * 1.12 * pScale
        const lz = (-v * v * curl * 0.42 + bowl) * pScale
        return [
          pX[0] * lx + pY[0] * ly + pZ[0] * lz,
          0.04 + pX[1] * lx + pY[1] * ly + pZ[1] * lz,
          pX[2] * lx + pY[2] * ly + pZ[2] * lz,
        ]
      }, {
        thin: true, glass,
        paint: (u, v) => {
          const edge = Math.abs(u - 0.5) * 2
          m.flex(0.08, v, ph + i * 0.05)
            .skin(glass ? 0.9 : 0.72, 0.88, rainbow ? 0.65 : 0.25)
            .ink(mixc(pCol, pal.tip, v * 0.35 + edge * 0.2), 0.6 + 0.4 * v)
            .glow(gCol, (smooth(0.45, 1, v) * 0.6 + edge * 0.25) * lit)
        },
      })
    }
  }
  if (stamens > 0) {
    for (let i = 0; i < stamens; i++) {
      const a = (i / stamens) * TAU + 0.25
      const tip = [Math.cos(a) * 0.26, 0.72 + 0.16 * (i % 2), Math.sin(a) * 0.26]
      tube(m, [[0, 0.04, 0], lerp([0, 0.04, 0], tip, 0.5), tip], {
        sides: 3, keepRoot: true, cap: 'round', radius: () => 0.026,
        paint: t => m.flex(0.08, t, ph).skin(0.8, 0.92).ink(pal.tip).glow(pal.glow, t * 0.75 * lit),
      })
      turned(m, tip, UP, 0.075, PROFILES.ball, {
        sides: 4,
        paint: () => m.flex(0.08, 1, ph).skin(0.9, 0.98).ink(pal.tip).glow(pal.glow2, 0.98 * lit),
      })
    }
  }
  m.at()
  m.markRole(from, ROLE.FLOWER)
}

/** Faceted hexagonal quartz crystal shard anchored cleanly at attachPt (perennial part=false). */
function drawCrystalShard(ctx, m, attachPt, dir, length, radius, bindFlex, bindPh, {
  rainbow = false, hue = 0, glass = true, glowAmt = 0.85,
} = {}) {
  const { pal, lit } = ctx
  enterBody(m, attachPt, dir, bindFlex, bindPh, 1)
  const pts = [[0, 0, 0], [0, length * 0.78, 0], [0, length, 0]]
  const cBase = rainbow ? prismCol(hue, 0.45) : mixc(pal.disc, pal.tip, 0.5)
  const cTip = rainbow ? prismCol(hue + 0.28, 0.92) : pal.tip
  const gCol = rainbow ? prismCol(hue + 0.18, 0.95) : pal.glow
  tube(m, pts, {
    sides: 6, facets: 6, keepRoot: true, cap: 'point', thin: glass,
    radius: t => t < 0.78 ? radius * mix(0.95, 0.82, t / 0.78) : radius * 0.82 * (1 - (t - 0.78) / 0.22),
    paint: t => {
      m.flex(0).skin(glass ? 0.92 : 0.55, 0.98, rainbow ? 0.95 : 0.72)
        .ink(mixc(cBase, cTip, t), 0.78 + 0.22 * t)
        .glow(gCol, (0.22 + 0.78 * smooth(0.35, 1, t)) * glowAmt * lit)
    },
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 1: PANDORA RAINFOREST & REEF (8 iconic families)
// ============================================================================

function buildSpiritWillow(ctx, m, variant = 'land') {
  const { rng, pal, lit, height: H } = ctx
  const isSea = variant === 'sea'
  const strands = isSea ? 4 : 6
  const trunkH = H * (isSea ? 0.52 : 0.56)
  const boughs = Math.max(5, Math.min(10, Math.round(ctx.count(isSea ? 7 : 9) + 4)))

  addRoots(ctx, m, H, isSea ? 'sprawl' : 'buttress', H * 0.14)

  // Braided luminous spiral trunk strands sharing ONE central trunk axis pivot so the braid breathes as one!
  const crownHub = [0, trunkH, 0]
  const hubFlex = 0.28
  for (let i = 0; i < strands; i++) {
    const a0 = (i / strands) * TAU
    const N = ctx.k(16, 10)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * TAU * (isSea ? 0.75 : 1.05)
      const rad = H * (isSea ? 0.08 : 0.105) * (1 - t * 0.78) * (1 + 0.22 * Math.sin(t * Math.PI))
      pts.push([Math.cos(a) * rad, t * trunkH, Math.sin(a) * rad])
    }
    pts[N] = crownHub
    stemTube(m, pts, {
      r0: H * (isSea ? 0.036 : 0.045), r1: H * (isSea ? 0.024 : 0.032),
      sides: ctx.sides(7), flex0: 0, flex1: hubFlex, ph: 0,
      pivotFn: t => [0, t * trunkH, 0],
      paint: (t, a, p) => {
        const pale = mixc(pal.disc, pal.tip, 0.45 + 0.35 * t)
        const col = isSea ? mixc(pal.stemAt(0.3 + t * 0.5), pal.disc, 0.5) : pale
        m.skin(0.55, 0.78, 0.35).ink(ctx.mark(col, p, t), 0.65 + 0.35 * t)
          .glow(isSea ? pal.glow : pal.glow2, (0.28 + 0.45 * Math.sin(t * Math.PI)) * lit)
      },
    })
  }

  // Arched weeping boughs radiating into a luminous umbrella canopy
  for (let b = 0; b < boughs; b++) {
    const a = (b / boughs) * TAU + rng.range(-0.12, 0.12)
    const reach = H * rng.range(0.36, 0.52)
    const archH = H * rng.range(0.24, 0.38)
    const droopEnd = H * rng.range(0.05, 0.14)
    const N = ctx.k(12, 8)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const r = reach * t
      const y = trunkH + Math.sin(t * Math.PI * 0.82) * archH - t * t * droopEnd
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
    const bFlex1 = 0.52
    stemTube(m, pts, {
      r0: H * 0.028, r1: H * 0.008, sides: ctx.sides(6),
      flex0: hubFlex, flex1: bFlex1, ph: 0,
      paint: t => {
        const col = isSea ? mixc(pal.top, pal.disc, t) : mixc(pal.disc, pal.tip, 0.5 + 0.4 * t)
        m.skin(0.6, 0.82, 0.38).ink(col, 0.7 + 0.3 * t).glow(pal.glow, (0.35 + 0.45 * t) * lit)
      },
    })

    // Dense curtain of glowing fiber-optic weeping light-filaments snapped to bough vertices!
    const nFil = Math.max(4, Math.min(9, Math.round(ctx.count(isSea ? 6 : 9) + 3)))
    for (let k = 0; k < nFil; k++) {
      const idx = Math.max(2, Math.min(N, Math.round(mix(2, N, k / Math.max(1, nFil - 1)))))
      const t = idx / N
      const pt = pts[idx]
      const fl = mix(hubFlex, bFlex1, t)
      const fLen = H * rng.range(0.28, 0.52) * mix(0.75, 1.08, t)
      const useAlt = (b + k) % 3 === 0
      drawFilament(ctx, m, pt, norm([Math.cos(a) * 0.14, -0.99, Math.sin(a) * 0.14]), fLen, H * 0.0044, fl, 0, {
        droop: isSea ? -0.2 : 0.88,
        curl: isSea ? 0.3 : 0.14,
        swayAmp: H * (isSea ? 0.075 : 0.05),
        ph: (b * 0.13 + k * 0.17) % 1,
        sides: 3, segs: ctx.k(7, 4),
        col0: useAlt ? pal.glow2 : pal.tip,
        col1: pal.tip,
        glowCol: useAlt ? pal.glow2 : pal.glow,
        glowAmt: 0.95,
        bead: true,
        beadR: H * (isSea ? 0.014 : 0.009),
        glass: true,
      })
    }

    // For sea spirit: add buoyant translucent pearl breath-bladders on short stalks snapped to bough vertices
    if (isSea) {
      const nBlad = Math.max(2, Math.min(4, Math.round(ctx.count(3) + 1)))
      for (let k = 0; k < nBlad; k++) {
        const idx = Math.max(2, Math.min(N - 1, Math.round(mix(3, N - 1, k / nBlad))))
        const t = idx / N
        const pt = pts[idx]
        const fl = mix(hubFlex, bFlex1, t)
        const bR = H * rng.range(0.032, 0.052)
        const stalkH = bR * 1.4
        enterBody(m, pt, UP, fl, 0, 1)
        tube(m, [[0, 0, 0], [0, stalkH * 0.5, 0], [0, stalkH, 0]], {
          sides: 4, keepRoot: true, cap: 'round', radius: () => H * 0.0055,
          paint: () => m.flex(0).skin(0.75, 0.9).ink(pal.rim).glow(pal.glow, 0.5 * lit),
        })
        turned(m, [0, stalkH - bR * 0.15, 0], UP, bR, PROFILES.ball, {
          sides: ctx.sides(8),
          paint: v => m.flex(0).skin(0.92, 0.98, 0.72).ink(mixc(pal.disc, pal.tip, v)).glow(k % 2 ? pal.glow2 : pal.glow, (0.55 + 0.45 * v) * lit),
        })
        m.at()
      }
    }
  }
}

function buildWhipSpiral(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.09)

  // Glowing fleshy basal rosette bracts cleanly spaced around the retraction burrow (zero overlap!)
  const nBracts = ctx.k(8, 6)
  for (let i = 0; i < nBracts; i++) {
    const a = (i / nBracts) * TAU
    const dir = norm([Math.cos(a) * 0.82, 0.58, Math.sin(a) * 0.82])
    const L = H * rng.range(0.18, 0.25)
    enterBody(m, [Math.cos(a) * H * 0.065, H * 0.01, Math.sin(a) * H * 0.065], dir, 0.05, 0, 1)
    surface(m, 3, 5, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.62
      return [s * L * 0.22 * env, v * L, -v * v * L * 0.26 + (1 - s * s) * L * 0.05]
    }, {
      thin: true,
      paint: (u, v) => m.flex(L * 0.1, v, i * 0.12).skin(0.65, 0.85, 0.25)
        .ink(mixc(pal.base, pal.disc, v), 0.55 + 0.45 * v)
        .glow(pal.glow, smooth(0.45, 1, v) * 0.7 * lit),
    })
  }
  m.at()

  // 3-4 vivid crimson-orange helical corkscrew whip-ferns with glowing outer pinna frills
  const whips = rng.int(3, 4)
  for (let w = 0; w < whips; w++) {
    const a0 = (w / whips) * TAU
    const hW = H * (w === 0 ? 1.0 : rng.range(0.65, 0.86))
    const turns = rng.range(2.6, 3.6)
    const coilR = H * rng.range(0.1, 0.145) * (w === 0 ? 1 : 0.78)
    const baseOff = w === 0 ? [0, 0, 0] : [Math.cos(a0) * H * 0.16, 0, Math.sin(a0) * H * 0.16]
    const N = ctx.k(34, 20)
    const ph = w * 0.21
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const ang = a0 + t * turns * TAU
      const env = smooth(0, 0.12, t) * (1 - t * 0.78)
      const r = coilR * env
      pts.push([baseOff[0] + Math.cos(ang) * r, t * hW, baseOff[2] + Math.sin(ang) * r])
    }
    stemTube(m, pts, {
      r0: H * 0.025, r1: H * 0.005, sides: ctx.sides(6), flex0: 0, flex1: 0.62, ph,
      paint: t => {
        m.skin(0.62, 0.88, 0.2).ink(mixc(pal.stem, pal.disc, t), 0.6 + 0.4 * t)
          .glow(t > 0.6 ? pal.glow2 : pal.glow, (0.35 + 0.65 * t) * lit)
      },
    })

    // Glowing serrated fern-pinnae frills projecting outward from the helix (perennial part=false so zero winter tear!)
    const nPin = ctx.k(22, 14)
    for (let k = 1; k < nPin; k++) {
      const t = mix(0.14, 0.96, k / nPin)
      const pt = samplePath(pts, t)
      const ang = a0 + t * turns * TAU
      const fl = t * 0.62
      const outDir = norm([Math.cos(ang) * 0.94, 0.34, Math.sin(ang) * 0.94])
      const pLen = H * mix(0.12, 0.042, t)
      enterBody(m, pt, outDir, fl, ph, 1)
      surface(m, 2, 4, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.75
        return [s * pLen * 0.32 * env, v * pLen, -v * v * pLen * 0.18]
      }, {
        thin: true,
        paint: (u, v) => m.flex(pLen * 0.16, v, (ph + k * 0.04) % 1)
          .skin(0.75, 0.9, 0.3)
          .ink(mixc(pal.disc, pal.rim, v), 0.65 + 0.35 * v)
          .glow(pal.glow, (0.4 + 0.6 * v) * lit),
      })
    }
    m.at()
  }
}

function buildWoodsprite(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const hubY = H * 0.62
  const hub = [0, hubY, 0]
  const capR = H * 0.24
  ctx.body = { c: [0, H * 0.55, 0], r: H * 0.46 }

  // Glowing opalescent central nucleus core + bell umbrella in ONE perennial hub frame!
  enterBody(m, hub, UP, 0.18, 0, 1)
  turned(m, [0, -capR * 0.22, 0], UP, capR * 0.38, PROFILES.ball, {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.95, 0.98, 0.75).ink(pal.tip).glow(pal.glow, (0.75 + 0.25 * v) * lit),
  })

  // Translucent white-cyan medusa bell-umbrella cap curving smoothly outward and downward from the apex
  const capApexY = capR * 0.5
  surface(m, ctx.k(18, 10), ctx.k(10, 6), (u, v) => {
    const a = u * TAU
    const fluting = 1 + 0.08 * Math.cos(a * 12) * smooth(0.3, 1, v)
    const r = capR * Math.sin(v * Math.PI * 0.58) * fluting
    const y = capApexY * Math.cos(v * Math.PI * 0.58)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, thin: true, glass: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * 6)) ** 6
      m.flex(0).skin(0.94, 0.96, 0.82)
        .ink(mixc(pal.tip, pal.disc, v * 0.5), 0.78 + 0.22 * v)
        .glow(v > 0.75 ? pal.glow2 : pal.glow, (0.45 + 0.4 * rib + 0.35 * smooth(0.7, 1, v)) * lit)
    },
  })
  m.at()

  // Upper dandelion halo of fine radial glowing silk-spikes originating from the cap apex (never crossing the cap rim!)
  const apexPt = [0, hubY + capApexY, 0]
  const nRays = ctx.k(22, 14)
  for (let i = 0; i < nRays; i++) {
    const a = i * GOLDEN
    const elev = mix(0.52, 1.44, Math.sqrt((i + 0.5) / nRays))
    const dir = norm([Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev)])
    const rLen = H * rng.range(0.18, 0.32)
    drawFilament(ctx, m, apexPt, dir, rLen, H * 0.0038, 0.18, 0, {
      droop: -0.05, curl: 0.08, swayAmp: H * 0.04, ph: i * 0.07, sides: 3, segs: 4,
      col0: pal.tip, col1: pal.tip, glowCol: pal.glow, glowAmt: 0.95, bead: true, beadR: H * 0.0085, glass: true,
    })
  }

  // Trailing luminous billowing silk ribbons below the central core (never crossing the bell rim!)
  const lowerPt = [0, hubY - capR * 0.18, 0]
  const nRib = Math.max(8, Math.min(16, Math.round(ctx.count(12) + 6)))
  for (let i = 0; i < nRib; i++) {
    const a = (i / nRib) * TAU
    const rLen = H * rng.range(0.46, 0.72)
    const dir = norm([Math.cos(a) * 0.15, -0.99, Math.sin(a) * 0.15])
    const startPt = add(lowerPt, [Math.cos(a) * capR * 0.12, 0, Math.sin(a) * capR * 0.12])
    enterBody(m, startPt, dir, 0.18, 0, 1)
    const wMax = H * rng.range(0.016, 0.028)
    const ph = (i / nRib)
    surface(m, 3, ctx.k(10, 6), (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.55
      const wave = Math.sin(v * TAU * 1.4 + i) * H * 0.036 * v
      return [s * wMax * env + wave, v * rLen, Math.cos(v * TAU + i) * H * 0.024 * v]
    }, {
      thin: true, glass: true,
      paint: (u, v) => {
        m.flex(H * 0.085, v, ph).skin(0.92, 0.96, 0.75)
          .ink(mixc(pal.tip, pal.rim, v), 0.75 + 0.25 * v)
          .glow(i % 3 === 0 ? pal.glow2 : pal.glow, (0.5 + 0.5 * smooth(0.2, 1, v)) * lit)
      },
    })
  }
  m.at()
}

function buildShelfStair(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'buttress', H * 0.13)

  // Gnarled mossy host trunk rising gracefully with slight sinuous bend
  const N = ctx.k(18, 12)
  const leanA = rng.range(0, TAU)
  const pts = []
  for (let j = 0; j <= N; j++) {
    const t = j / N
    const sw = Math.sin(t * Math.PI * 1.5) * H * 0.06
    pts.push([Math.cos(leanA) * sw, t * H * 0.94, Math.sin(leanA) * sw])
  }
  const trunkFlex = 0.22
  stemTube(m, pts, {
    r0: H * 0.115, r1: H * 0.042, sides: ctx.sides(10), flex0: 0, flex1: trunkFlex, ph: 0,
    section: (a, t) => 1 + 0.09 * Math.sin(a * 5 + t * 4),
    paint: (t, a, p) => {
      m.skin(0.25, 0.45, 0.1).ink(ctx.mark(pal.stemAt(0.15 + t * 0.45), p, t), 0.55 + 0.45 * t)
        .glow(pal.glow, smooth(0.65, 1, Math.sin(a * 5 + t * 8)) * 0.25 * lit)
    },
  })

  // Giant overlapping neon-cyan bioluminescent canopy shelf-fungi spiralling up like a staircase (perennial part=false!)
  const nShelves = Math.max(9, Math.min(18, Math.round(ctx.count(14) + 7)))
  const aStart = rng.range(0, TAU)
  for (let i = 0; i < nShelves; i++) {
    const t = mix(0.18, 0.96, i / (nShelves - 1))
    const pt = samplePath(pts, t)
    const a = aStart + i * 0.72
    const fl = t * trunkFlex
    const trR = mix(H * 0.115, H * 0.042, t)
    const attach = add(pt, [Math.cos(a) * trR * 0.78, 0, Math.sin(a) * trR * 0.78])
    const outDir = norm([Math.cos(a), 0.12, Math.sin(a)])
    const shelfL = H * mix(0.28, 0.15, t * 0.8) * rng.range(0.88, 1.12)
    const shelfW = shelfL * rng.range(1.05, 1.35)
    const shelfThick = shelfL * 0.16

    enterBody(m, attach, outDir, fl, 0, 1)
    const nu = ctx.k(12, 8), nv = ctx.k(7, 4)
    surface(m, nu, nv, (u, v) => {
      const ang = (u - 0.5) * Math.PI * 1.15
      const ruffle = 1 + 0.1 * Math.sin(u * Math.PI * 9 + i) * smooth(0.4, 1, v)
      const rad = v * shelfL * ruffle
      const x = Math.sin(ang) * rad * (shelfW / shelfL) * 0.58
      const y = Math.cos(ang) * rad
      const arch = Math.sin(v * Math.PI) * shelfThick * 0.65 + Math.sin(u * Math.PI * 7 + i) * shelfThick * 0.25 * v
      return [x, y, arch]
    }, {
      thin: true,
      paint: (u, v) => {
        const band = 0.5 + 0.5 * Math.sin(v * TAU * 3.5)
        const rim = smooth(0.75, 1, v)
        m.flex(0).skin(0.78, 0.9, 0.45)
          .ink(mixc(pal.discAt(0.25 + v * 0.65), pal.tip, rim * 0.65), 0.6 + 0.4 * v)
          .glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.35 + 0.38 * band + 0.55 * rim) * lit)
      },
    })
    surface(m, nu, 4, (u, v) => {
      const ang = (u - 0.5) * Math.PI * 1.1
      const rad = v * shelfL * 0.96
      const gill = Math.abs(Math.sin(u * Math.PI * 14)) * shelfThick * 0.18 * v
      const x = Math.sin(ang) * rad * (shelfW / shelfL) * 0.56
      const y = Math.cos(ang) * rad
      const z = -shelfThick * (1 - v) * 0.95 - gill
      return [x, y, z]
    }, {
      thin: true,
      paint: (u, v) => {
        const gill = Math.abs(Math.sin(u * Math.PI * 14))
        m.flex(0).skin(0.85, 0.92, 0.4)
          .ink(mixc(pal.throat, pal.rim, v * 0.7), 0.55 + 0.45 * v)
          .glow(pal.glow, (0.55 + 0.45 * gill) * lit)
      },
    })
    m.at()
  }
}

function buildNectarChalice(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'sprawl', H * 0.14)

  // Curled guard leaves cupping the base of the chalice (cleanly spaced!)
  const nLeaves = ctx.k(7, 5)
  for (let i = 0; i < nLeaves; i++) {
    const a = (i / nLeaves) * TAU
    const L = H * rng.range(0.32, 0.44)
    const dir = norm([Math.cos(a) * 0.82, 0.58, Math.sin(a) * 0.82])
    enterBody(m, [Math.cos(a) * H * 0.085, H * 0.015, Math.sin(a) * H * 0.085], dir, 0.05, 0, 1)
    surface(m, 3, 6, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.55
      return [s * L * 0.24 * env, v * L, -v * v * L * 0.34 + (1 - s * s) * L * 0.07]
    }, {
      thin: true,
      paint: (u, v) => m.flex(L * 0.08, v, i * 0.14).skin(0.6, 0.82, 0.25)
        .ink(pal.leafAt(0.2 + v * 0.65), 0.55 + 0.45 * v)
        .glow(pal.glow, smooth(0.6, 1, v) * 0.45 * lit),
    })
  }
  m.at()

  // Short sturdy pedestal neck rising from ground into the massive fluted chalice pitcher
  const neckH = H * 0.22
  const chaliceH = H * 0.78
  const neckFlex = 0.14
  const nuC = ctx.k(28, 16), nvC = ctx.k(14, 8)
  stemTube(m, [[0, 0, 0], [0, neckH * 0.5, 0], [0, neckH, 0]], {
    r0: H * 0.11, r1: H * 0.075, sides: nuC, flex0: 0, flex1: neckFlex, ph: 0,
    paint: t => m.skin(0.45, 0.75, 0.2).ink(pal.stemAt(0.2 + t * 0.5), 0.6 + 0.4 * t).glow(pal.glow, 0.25 * t * lit),
  })

  // Massive glowing violet-magenta 10-fluted translucent chalice wall (perennial part=false!)
  const flutes = 10
  const maxR = H * 0.36
  const wallR = (a, v) => {
    const baseR = mix(H * 0.075, maxR, smooth(0, 0.92, v) ** 0.85) * (1 + 0.26 * Math.sin(v * Math.PI * 1.15))
    const lipFlare = smooth(0.82, 1, v) * H * 0.09
    const flute = 1 + 0.14 * Math.cos(a * flutes) * smooth(0.15, 0.95, v)
    return (baseR + lipFlare) * flute
  }
  enterBody(m, [0, neckH, 0], UP, neckFlex, 0, 1)
  surface(m, nuC, nvC, (u, v) => {
    const a = u * TAU
    const rimWave = Math.sin(a * flutes * 0.5) * H * 0.04 * smooth(0.75, 1, v)
    const r = wallR(a, v)
    return [Math.cos(a) * r, v * chaliceH + rimWave, Math.sin(a) * r]
  }, {
    loop: true, thin: true, glass: true,
    paint: (u, v) => {
      const vein = Math.abs(Math.cos(u * TAU * flutes * 0.5)) ** 6
      const rim = smooth(0.8, 1, v)
      m.flex(0).skin(0.88, 0.95, 0.55)
        .ink(mixc(pal.discAt(0.2 + v * 0.7), pal.tip, rim * 0.55), 0.6 + 0.4 * v)
        .glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.35 + 0.45 * vein + 0.55 * rim) * lit)
    },
  })

  // Luminous pooling nectar dew meniscus matched EXACTLY to a real chalice vertex ring!
  const poolV = Math.round(0.56 * nvC) / nvC
  const poolY = chaliceH * poolV
  surface(m, nuC, 5, (u, v) => {
    const a = u * TAU
    const r = v * wallR(a, poolV)
    const ripple = Math.sin(v * TAU * 2) * H * 0.008 * (1 - v)
    return [Math.cos(a) * r, poolY + ripple, Math.sin(a) * r]
  }, {
    loop: true, thin: true, glass: true,
    paint: (u, v) => m.flex(0).skin(0.96, 1.0, 0.72)
      .ink(mixc(pal.tip, pal.glow2, 0.65)).glow(pal.glow2, (0.75 + 0.25 * (1 - v)) * lit),
  })

  // Glowing nectar-dew spire & dewdrop pearls rising from the neck cap apex [0, H * 0.075, 0] through the pool
  const nSpire = 6
  const spireBase = [0, H * 0.075, 0]
  for (let i = 0; i < nSpire; i++) {
    const a = (i / nSpire) * TAU
    const rr = maxR * (i === 0 ? 0 : 0.28)
    const topY = chaliceH * (i === 0 ? 0.88 : 0.72)
    const pts = [spireBase, [Math.cos(a) * rr * 0.5, poolY * 0.62, Math.sin(a) * rr * 0.5], [Math.cos(a) * rr, topY, Math.sin(a) * rr]]
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'round', radius: t => H * mix(0.015, 0.007, t),
      paint: t => m.flex(0).skin(0.85, 0.96, 0.45).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * t) * lit),
    })
    turned(m, lerp(pts[1], pts[2], 0.96), UP, H * (i === 0 ? 0.048 : 0.03), PROFILES.drop, {
      sides: 6,
      paint: () => m.flex(0).skin(0.94, 1.0, 0.68).ink(pal.tip).glow(pal.glow2, 0.98 * lit),
    })
  }
  m.at()
}

function buildVenomQuill(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'sprawl', H * 0.14)

  const bulbR = H * 0.32
  const bulbH = H * 0.56
  const bulbPos = (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI
    const ribs = 1 + 0.12 * Math.cos(a * 10) * Math.sin(phi)
    const r = bulbR * Math.sin(phi) ** 0.78 * ribs * mix(0.7, 1.08, Math.sin(v * Math.PI * 0.85))
    const y = (1 - Math.cos(phi)) * 0.5 * bulbH
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }

  // Swollen translucent ribbed venom bulb + inner venom core seated solidly at y=0 (perennial part=false!)
  const nu = ctx.k(22, 12), nv = ctx.k(14, 8)
  enterBody(m, [0, 0, 0], UP, 0.12, 0, 1)
  surface(m, nu, nv, bulbPos, {
    loop: true, glass: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * 5)) ** 5
      m.flex(0).skin(0.88, 0.96, 0.65)
        .ink(mixc(pal.base, pal.disc, 0.25 + 0.75 * v), 0.55 + 0.45 * v)
        .glow(pal.glow, (0.3 + 0.55 * rib + 0.3 * smooth(0.65, 1, v)) * lit)
    },
  })
  // Inner glowing venom sac core seated directly on y=0!
  turned(m, [0, 0, 0], UP, bulbR * 0.58, PROFILES.ball, {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.92, 0.98, 0.4).ink(pal.glow2).glow(pal.glow2, (0.7 + 0.3 * v) * lit),
  })
  m.at()

  // Radial venomous iridescent glass quills snapped EXACTLY to real bulb grid vertices (distance = 0.000!)
  const nQuills = Math.max(18, Math.min(34, Math.round(ctx.count(28) + 14)))
  for (let i = 0; i < nQuills; i++) {
    const u = Math.round(((i * GOLDEN) % TAU) / TAU * nu) / nu
    const vRaw = mix(0.28, 0.92, (i + 0.5) / nQuills)
    const v = Math.round(vRaw * nv) / nv
    const attach = bulbPos(u, v)
    const a = u * TAU
    const phi = v * Math.PI
    const dir = norm([Math.cos(a) * Math.sin(phi), Math.max(0.2, -Math.cos(phi) * 0.85 + 0.35), Math.sin(a) * Math.sin(phi)])
    const qLen = H * rng.range(0.32, 0.54) * mix(0.75, 1.15, v)
    const qRad = H * rng.range(0.015, 0.024)
    enterBody(m, attach, dir, 0.12, 0, 1)
    const col = prismCol(i / nQuills + 0.35, 0.78)
    tube(m, [[0, 0, 0], [0, qLen * 0.7, 0], [0, qLen, 0]], {
      sides: 5, facets: 5, keepRoot: true, cap: 'point', thin: true,
      radius: t => qRad * (1 - t * 0.92),
      paint: t => m.flex(qLen * 0.05, t, i * 0.07)
        .skin(0.92, 1.0, 0.9)
        .ink(mixc(col, pal.tip, t * 0.55), 0.75 + 0.25 * t)
        .glow(t > 0.7 ? pal.glow2 : pal.glow, (0.35 + 0.65 * t) * lit),
    })
    turned(m, [0, qLen * 0.94, 0], UP, qRad * 1.45, PROFILES.drop, {
      sides: 4,
      paint: () => m.flex(qLen * 0.05, 1, i * 0.07).skin(0.95, 1.0, 0.6).ink(pal.glow2).glow(pal.glow2, 0.98 * lit),
    })
  }
  m.at()
}

function buildBioWheel(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.1)

  const N = ctx.k(14, 8)
  const leanA = rng.range(0, TAU)
  const pts = []
  for (let j = 0; j <= N; j++) {
    const t = j / N
    const off = Math.sin(t * Math.PI * 0.85) * H * 0.09
    pts.push([Math.cos(leanA) * off, t * H * 0.92, Math.sin(leanA) * off])
  }
  const stalkFlex = 0.36
  stemTube(m, pts, {
    r0: H * 0.036, r1: H * 0.015, sides: ctx.sides(8), flex0: 0, flex1: stalkFlex, ph: 0,
    paint: t => {
      const band = 0.5 + 0.5 * Math.sin(t * TAU * 8)
      m.skin(0.6, 0.85, 0.35).ink(pal.stemAt(0.2 + t * 0.7), 0.65 + 0.35 * t)
        .glow(pal.glow, (0.28 + 0.42 * band) * lit)
    },
  })

  const tiers = [
    { t: 0.96, R: H * 0.42, vanes: 14, tilt: 0.08 },
    { t: 0.72, R: H * 0.3, vanes: 12, tilt: 0.12 },
    { t: 0.5, R: H * 0.2, vanes: 10, tilt: 0.15 },
  ]
  for (let ti = 0; ti < tiers.length; ti++) {
    const { t, R, vanes, tilt } = tiers[ti]
    const hub = samplePath(pts, t)
    const fl = t * stalkFlex
    const hubDir = norm([Math.cos(leanA) * tilt, 1, Math.sin(leanA) * tilt])
    const hf = frame(hub, hubDir)

    enterBody(m, hub, hubDir, fl, 0, 1)
    turned(m, [0, -R * 0.06, 0], UP, R * 0.18, [[0, 0], [1, 0.35], [0.95, 0.75], [0, 1.1]], {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.88, 0.96, 0.7).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })

    const nRim = ctx.k(28, 16)
    const rimPts = []
    for (let i = 0; i <= nRim; i++) {
      const a = (i / nRim) * TAU
      rimPts.push([Math.cos(a) * R * 0.92, Math.sin(a * 3) * R * 0.025, Math.sin(a) * R * 0.92])
    }
    tube(m, rimPts, {
      sides: 4, keepRoot: true, cap: 'none', radius: () => R * 0.025,
      paint: u => m.flex(0).skin(0.9, 0.98, 0.85).ink(prismCol(u + ti * 0.3, 0.7)).glow(pal.glow, 0.85 * lit),
    })

    for (let i = 0; i < vanes; i++) {
      const a = (i / vanes) * TAU + ti * 0.4
      const vDir = norm(add(mul(hf.x, Math.cos(a)), mul(hf.z, Math.sin(a))))
      const vCol = prismCol(i / vanes + ti * 0.25, 0.78)
      enterBody(m, hub, vDir, fl, 0, 1)
      surface(m, 3, 5, (u, v) => {
        const s = (u - 0.5) * 2
        const fanW = mix(R * 0.03, R * (TAU / vanes) * 0.52, v ** 0.85)
        const pitch = s * fanW * 0.28
        return [s * fanW, v * R, pitch + Math.sin(v * Math.PI) * R * 0.04]
      }, {
        thin: true, glass: true,
        paint: (u, v) => {
          const edge = smooth(0.75, 1, v)
          m.flex(R * 0.04, v, (i / vanes) % 1)
            .skin(0.9, 0.98, 0.9)
            .ink(mixc(vCol, pal.tip, edge * 0.5), 0.68 + 0.32 * v)
            .glow(edge > 0.5 ? pal.glow2 : pal.glow, (0.35 + 0.65 * edge) * lit)
        },
      })
    }
    m.at()
  }
}

// ============================================================================
// ARCHETYPE 2: SYMBIOTIC BIOME / SCAVENGERS REIGN-INSPIRED (4 families)
// ============================================================================

function buildWallLung(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.14)

  // Vascular fleshy basal cushion anchoring all lung-sacs directly to y=0
  const cushionR = H * 0.3
  const cushionH = H * 0.16
  enterBody(m, [0, 0, 0], UP, 0.05, 0, 1)
  turned(m, [0, 0, 0], UP, 1, [[0, 0], [cushionR, cushionH * 0.25], [cushionR * 0.92, cushionH * 0.72], [cushionR * 0.55, cushionH], [0, cushionH * 1.05]], {
    sides: ctx.sides(12),
    paint: v => m.flex(0).skin(0.6, 0.88, 0.25).ink(mixc(pal.base, pal.stem, v), 0.6 + 0.4 * v).glow(pal.glow, 0.25 * v * lit),
  })
  m.at()

  // 5-7 inflating translucent fleshy breathing air-sac domes with glowing gill-slits
  const sacs = rng.int(5, 7)
  for (let i = 0; i < sacs; i++) {
    const isMain = i === 0
    const a = i * GOLDEN + rng.range(-0.15, 0.15)
    const distR = isMain ? 0 : H * rng.range(0.14, 0.23)
    const attach = [Math.cos(a) * distR, cushionH * 0.45, Math.sin(a) * distR]
    const tilt = isMain ? 0.06 : rng.range(0.28, 0.56)
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const sacH = H * (isMain ? 0.86 : rng.range(0.46, 0.72))
    const sacR = sacH * rng.range(0.32, 0.42)
    const ph = i * 0.16

    enterBody(m, attach, dir, 0.1, ph, 1)
    surface(m, ctx.k(20, 12), ctx.k(14, 8), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const belly = Math.sin(phi) ** 0.72 * mix(0.58, 1.15, smooth(0.15, 0.65, v))
      const gillSlits = 1 - 0.14 * Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 8) * smooth(0.2, 0.85, v)
      const vRibs = 1 + 0.07 * Math.cos(ang * 8) * Math.sin(phi)
      const r = sacR * belly * gillSlits * vRibs
      const y = (1 - Math.cos(phi)) * 0.5 * sacH
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const slit = Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 8) * smooth(0.2, 0.85, v)
        const vein = Math.pow(Math.abs(Math.cos(u * TAU * 4)), 10)
        m.flex(0).skin(0.88, 0.96, 0.35)
          .ink(mixc(pal.stem, pal.disc, 0.35 + 0.65 * v), 0.55 + 0.45 * v)
          .glow(slit > 0.35 ? pal.glow2 : pal.glow, (0.25 + 0.75 * slit + 0.4 * vein) * lit)
      },
    })
    // Inner glowing lung-alveoli heart seated directly on [0, 0, 0] (zero floating gap!)
    turned(m, [0, 0, 0], UP, sacR * 0.56, PROFILES.ball, {
      sides: ctx.sides(8),
      paint: v => m.flex(0).skin(0.85, 0.94, 0.2).ink(pal.throat).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    m.at()
  }
}

function buildPuppetOrchid(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.1)

  const stalkH = H * 0.52
  const bulbR = H * 0.25
  const bulbH = H * 0.48
  const stalkFlex = 0.28
  const leanA = rng.range(0, TAU)
  const pts = [
    [0, 0, 0],
    [Math.cos(leanA) * H * 0.08, stalkH * 0.45, Math.sin(leanA) * H * 0.08],
    [Math.cos(leanA) * H * 0.04, stalkH * 0.82, Math.sin(leanA) * H * 0.04],
    [0, stalkH, 0],
  ]
  stemTube(m, pts, {
    r0: H * 0.042, r1: H * 0.026, sides: ctx.sides(8), flex0: 0, flex1: stalkFlex, ph: 0,
    paint: t => m.skin(0.55, 0.85, 0.3).ink(pal.stemAt(0.2 + t * 0.65), 0.65 + 0.35 * t).glow(pal.glow, 0.3 * t * lit),
  })

  // Calyx sepals + clear blown-glass bulb + inner dancing flower-puppet ALL in one unified perennial frame!
  const bulbBase = pts[pts.length - 1]
  enterBody(m, bulbBase, UP, stalkFlex, 0, 1)

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU
    const ca = Math.cos(a), sa = Math.sin(a)
    const pY = norm([ca * 0.82, 0.58, sa * 0.82])
    const pX = [-sa, 0, ca]
    const pZ = [pX[1] * pY[2] - pX[2] * pY[1], pX[2] * pY[0] - pX[0] * pY[2], pX[0] * pY[1] - pX[1] * pY[0]]
    surface(m, 3, 4, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.65
      const lx = s * bulbR * 0.34 * env, ly = v * bulbR * 0.92, lz = -v * v * bulbR * 0.36
      return [pX[0] * lx + pY[0] * ly + pZ[0] * lz, pX[1] * lx + pY[1] * ly + pZ[1] * lz, pX[2] * lx + pY[2] * ly + pZ[2] * lz]
    }, {
      thin: true,
      paint: (u, v) => m.flex(0).skin(0.65, 0.88, 0.35).ink(pal.leafAt(0.3 + v * 0.6)).glow(pal.glow, 0.4 * v * lit),
    })
  }

  // Crystal-clear blown-glass terrarium bulb enclosure
  surface(m, ctx.k(22, 12), ctx.k(14, 8), (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI
    const r = bulbR * Math.sin(phi) ** 0.86 * (1 + 0.04 * Math.cos(a * 6) * Math.sin(phi))
    const y = (1 - Math.cos(phi)) * 0.5 * bulbH
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, glass: true,
    paint: (u, v) => {
      const seam = Math.pow(Math.abs(Math.cos(u * TAU * 3)), 14)
      const capGlow = smooth(0.84, 1, v)
      m.flex(0).skin(0.96, 1.0, 0.85)
        .ink(mixc(pal.tip, pal.disc, 0.2), 0.88)
        .glow(capGlow > 0.4 ? pal.glow2 : pal.glow, (0.18 + 0.55 * seam + 0.5 * capGlow) * lit)
    },
  })

  // Intricate glowing dancing-filament flower-puppet standing inside the glass bulb!
  const pH = bulbH * 0.66
  const torsoPts = [[0, 0, 0], [bulbR * 0.05, pH * 0.35, 0], [-bulbR * 0.04, pH * 0.68, 0], [0, pH * 0.85, 0]]
  tube(m, torsoPts, {
    sides: 5, keepRoot: true, cap: 'round', radius: t => bulbR * mix(0.08, 0.045, t) * (1 + 0.45 * Math.sin(t * Math.PI)),
    paint: t => m.flex(bulbR * 0.05, t, 0.2).skin(0.88, 0.96, 0.5).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * t) * lit),
  })
  const headPt = torsoPts[3]
  turned(m, headPt, UP, bulbR * 0.14, PROFILES.ball, {
    sides: 6,
    paint: () => m.flex(bulbR * 0.05, 0.9, 0.2).skin(0.95, 1.0, 0.65).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
  })
  const waistPt = torsoPts[2]
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4
    const armEnd = [waistPt[0] + Math.cos(a) * bulbR * 0.44, waistPt[1] + bulbR * (i % 2 ? 0.26 : -0.16), waistPt[2] + Math.sin(a) * bulbR * 0.44]
    const mid = lerp(waistPt, armEnd, 0.5)
    mid[1] += bulbR * 0.12
    tube(m, [waistPt, mid, armEnd], {
      sides: 3, keepRoot: true, cap: 'round', radius: t => bulbR * mix(0.03, 0.012, t),
      paint: t => m.flex(bulbR * 0.06, mix(0.68, 1, t), 0.2).skin(0.9, 0.98).ink(pal.tip).glow(pal.glow, (0.75 + 0.25 * t) * lit),
    })
    turned(m, armEnd, UP, bulbR * 0.055, PROFILES.drop, {
      sides: 4,
      paint: () => m.flex(bulbR * 0.06, 1, 0.2).skin(0.95, 1.0).ink(pal.tip).glow(pal.glow2, 1.0 * lit),
    })
  }
  // Delicate glowing petal tutu written right in the puppet's unified frame (zero tear!)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    const ca = Math.cos(a), sa = Math.sin(a)
    const pY = norm([ca * 0.85, -0.35, sa * 0.85])
    const pX = [-sa, 0, ca]
    const pZ = [pX[1] * pY[2] - pX[2] * pY[1], pX[2] * pY[0] - pX[0] * pY[2], pX[0] * pY[1] - pX[1] * pY[0]]
    const pL = bulbR * 0.34
    surface(m, 3, 4, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.6
      const lx = s * 0.45 * pL * env, ly = v * pL, lz = -v * v * 0.22 * pL
      return [
        waistPt[0] + pX[0] * lx + pY[0] * ly + pZ[0] * lz,
        waistPt[1] + pX[1] * lx + pY[1] * ly + pZ[1] * lz,
        waistPt[2] + pX[2] * lx + pY[2] * ly + pZ[2] * lz,
      ]
    }, {
      thin: true, glass: true,
      paint: (u, v) => m.flex(bulbR * 0.05, mix(0.68, 0.9, v), 0.2).skin(0.92, 0.98, 0.6).ink(pal.discAt(0.4 + v * 0.5)).glow(pal.glow, (0.65 + 0.35 * v) * lit),
    })
  }
  m.at()
}

function buildSporeGlo(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.12)

  const count = Math.max(6, Math.min(11, Math.round(ctx.count(9) + 4)))
  const nodes = []
  for (let i = 0; i < count; i++) {
    const isHero = i === 0
    const a = i * GOLDEN + rng.range(-0.14, 0.14)
    const rad = isHero ? 0 : H * rng.range(0.2, 0.44)
    const topY = H * (isHero ? 0.84 : rng.range(0.32, 0.78))
    const globeR = H * (isHero ? 0.165 : rng.range(0.082, 0.135))
    const top = [Math.cos(a) * rad, topY, Math.sin(a) * rad]
    const base = [Math.cos(a) * rad * 0.32, 0, Math.sin(a) * rad * 0.32]
    const mid = [mix(base[0], top[0], 0.52) + Math.cos(a + 1.2) * H * 0.04, topY * 0.52, mix(base[2], top[2], 0.52) + Math.sin(a + 1.2) * H * 0.04]
    const fl = clamp(topY / H * 0.34, 0.12, 0.34)
    nodes.push({ top, globeR, fl })

    stemTube(m, [base, mid, top], {
      r0: H * 0.026, r1: H * 0.015, sides: ctx.sides(6), flex0: 0, flex1: fl, ph: 0,
      paint: t => m.skin(0.84, 0.92, 0.3).ink(mixc(pal.tip, pal.disc, 0.35 + 0.35 * t), 0.7 + 0.3 * t).glow(pal.glow, (0.35 + 0.4 * t) * lit),
    })

    // Perennial glowing amber-orange explosive spore-globe seated directly on stalk tip (part=false!)
    enterBody(m, top, UP, fl, 0, 1)
    surface(m, ctx.k(16, 10), ctx.k(12, 6), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const bump = 1 + 0.07 * Math.cos(ang * 6) * Math.sin(phi * 3)
      const r = globeR * Math.sin(phi) * bump
      const y = (1 - Math.cos(phi)) * 0.5 * globeR * 1.92
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const vein = Math.pow(Math.abs(Math.sin(u * TAU * 3 + v * 6)), 8)
        m.flex(0).skin(0.92, 0.98, 0.45)
          .ink(mixc(pal.disc, pal.tip, v * 0.5), 0.72 + 0.28 * v)
          .glow(pal.glow, (0.62 + 0.38 * vein) * lit)
      },
    })
    // Inner glowing incandescent spore-kernel seated at [0, 0.05*globeR, 0] (touching base, zero float!)
    turned(m, [0, globeR * 0.05, 0], UP, globeR * 0.62, PROFILES.ball, {
      sides: ctx.sides(8),
      paint: v => m.flex(0).skin(0.95, 1.0, 0.35).ink(pal.tip).glow(pal.glow2, (0.85 + 0.15 * v) * lit),
    })
    m.at()
  }

  // Translucent glowing mycelium hyphal bridges linking neighboring stalks cleanly at top!
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i], b = nodes[i === 1 ? 0 : (i - 1) % nodes.length]
    const p0 = a.top
    const p1 = b.top
    const sag = lerp(p0, p1, 0.5)
    sag[1] -= H * 0.08
    stemTube(m, [p0, sag, p1], {
      r0: H * 0.008, r1: H * 0.008, sides: 4, flex0: a.fl, flex1: b.fl, ph: 0,
      paint: t => m.skin(0.86, 0.94, 0.35).ink(pal.tip).glow(pal.glow, (0.45 + 0.4 * Math.sin(t * Math.PI)) * lit),
    })
  }
}

function buildLotusVine(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'loops', H * 0.12)

  const N = ctx.k(30, 18)
  const turns = rng.range(1.8, 2.4)
  const vineFlex = 0.32
  const vinePts = []
  for (let s = 0; s < 2; s++) {
    const pts = []
    const a0 = s * Math.PI
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * turns * TAU
      const rad = H * mix(0.16, 0.055, t) * (1 + 0.15 * Math.sin(t * Math.PI * 2))
      pts.push([Math.cos(a) * rad, t * H * 0.92, Math.sin(a) * rad])
    }
    if (s === 0) vinePts.push(...pts)
    stemTube(m, pts, {
      r0: H * (s === 0 ? 0.032 : 0.022), r1: H * 0.009, sides: ctx.sides(6),
      flex0: 0, flex1: vineFlex, ph: 0,
      pivotFn: t => [0, t * H * 0.92, 0],
      paint: (t, a) => m.skin(0.5, 0.82, 0.28).ink(pal.leafAt(0.18 + t * 0.65), 0.6 + 0.4 * t)
        .glow(pal.glow, (0.25 + 0.5 * smooth(0.5, 1, Math.sin(a * 3 + t * 10))) * lit),
    })
  }

  // Bursting geometric layered lotus blossoms along the spiral vine + crown hero lotus
  const nBlooms = Math.max(5, Math.min(7, Math.round(ctx.count(6) + 3)))
  for (let i = 0; i < nBlooms; i++) {
    const isTop = i === nBlooms - 1
    const t = isTop ? 1.0 : mix(0.24, 0.84, i / Math.max(1, nBlooms - 2))
    const pt = samplePath(vinePts, t)
    const fl = t * vineFlex
    const ang = t * turns * TAU
    const outDir = isTop ? UP : norm([Math.cos(ang) * 0.86, 0.52, Math.sin(ang) * 0.86])
    const bR = H * (isTop ? 0.22 : mix(0.15, 0.12, t))
    drawSciFiBloom(ctx, m, pt, outDir, bR, fl, 0, {
      petals: 8, whorls: 3, cup: 0.64, curl: -0.15, glass: true, pointed: true, stamens: 7, ph: i * 0.13, pedicel: isTop ? 0 : H * 0.04,
    })
  }
}

// ============================================================================
// ARCHETYPE 3: PRISMATIC SHIMMER / ANNIHILATION-INSPIRED (3 families)
// ============================================================================

function buildPrismTree(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  // Crystalline basal geode shard cluster anchoring directly on y=0 (perennial part=false!)
  const nBase = ctx.k(9, 6)
  for (let i = 0; i < nBase; i++) {
    const a = (i / nBase) * TAU
    const dir = norm([Math.cos(a) * 0.68, 0.74, Math.sin(a) * 0.68])
    drawCrystalShard(ctx, m, [Math.cos(a) * H * 0.055, 0, Math.sin(a) * H * 0.055], dir, H * rng.range(0.16, 0.28), H * rng.range(0.032, 0.048), 0, 0, {
      rainbow: true, hue: i / nBase, glass: true, glowAmt: 0.85,
    })
  }

  const growCrystal = (p0, dir, L, r0, depth, flex0, hueBase) => {
    const flex1 = clamp(flex0 + 0.11, 0, 0.36)
    const pMid = mad(p0, norm(add(dir, [rng.range(-0.12, 0.12), 0.1, rng.range(-0.12, 0.12)])), L * 0.5)
    const p1 = mad(pMid, dir, L * 0.52)
    stemTube(m, [p0, pMid, p1], {
      r0, r1: r0 * 0.64, sides: 6, facets: 6, flex0, flex1, ph: 0, cap: 'point',
      paint: t => {
        const col = mixc(pal.tip, prismCol(hueBase + t * 0.25, 0.55 + depth * 0.15), 0.35 + depth * 0.2)
        m.skin(0.92, 1.0, 0.92).ink(col, 0.8 + 0.2 * t).glow(prismCol(hueBase + t * 0.2, 0.9), (0.28 + 0.5 * t) * lit)
      },
    })
    if (depth >= 2) {
      const shards = 4
      for (let i = 0; i < shards; i++) {
        const a = i * GOLDEN + hueBase * TAU
        const sDir = norm(add(mul(dir, 0.72), [Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.55]))
        drawCrystalShard(ctx, m, p1, sDir, L * rng.range(0.45, 0.72), r0 * 0.55, flex1, 0, {
          rainbow: true, hue: (hueBase + i * 0.22) % 1, glass: true, glowAmt: 0.98,
        })
      }
      return
    }
    const kids = depth === 0 ? rng.int(3, 4) : 2
    for (let i = 0; i < kids; i++) {
      const a = (i / kids) * TAU + depth * 0.9 + rng.range(-0.22, 0.22)
      const spread = depth === 0 ? 0.58 : 0.66
      const kDir = norm(add(mul(dir, 0.68), [Math.cos(a) * spread, 0.25, Math.sin(a) * spread]))
      growCrystal(p1, kDir, L * rng.range(0.62, 0.76), r0 * 0.66, depth + 1, flex1, (hueBase + i * 0.18) % 1)
    }
  }
  growCrystal([0, 0, 0], UP, H * 0.42, H * 0.088, 0, 0, rng.next())
}

function buildTopiaryBloom(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'buttress', H * 0.11)

  const waistY = H * 0.44
  const shoulderY = H * 0.68
  const trunkPts = [
    [0, 0, 0],
    [H * 0.03, waistY * 0.55, 0],
    [-H * 0.02, waistY, 0],
    [0, shoulderY, 0],
    [0, H * 0.88, 0],
  ]
  const trunkFlex = 0.22
  stemTube(m, trunkPts, {
    radius: t => H * (0.092 * (1 - t * 0.48) * (1 - 0.18 * Math.sin(t * Math.PI))),
    sides: ctx.sides(10), flex0: 0, flex1: trunkFlex, ph: 0,
    section: (a, t) => 1 + 0.08 * Math.sin(a * 7 + t * 5),
    paint: (t, a, p) => m.skin(0.32, 0.45, 0.12).ink(ctx.mark(pal.leafAt(0.15 + t * 0.45), p, t), 0.55 + 0.45 * t).glow(pal.glow, 0.18 * lit),
  })

  const limbAnchors = []
  const boughDefs = [
    { t0: 0.66, ang: 0.0, reach: H * 0.44, lift: H * 0.24 },
    { t0: 0.66, ang: Math.PI, reach: H * 0.44, lift: H * 0.24 },
    { t0: 0.72, ang: Math.PI * 0.5, reach: H * 0.34, lift: H * 0.2 },
    { t0: 0.72, ang: Math.PI * 1.5, reach: H * 0.34, lift: H * 0.2 },
    { t0: 0.92, ang: 0.6, reach: H * 0.26, lift: H * 0.18 },
    { t0: 0.92, ang: 3.7, reach: H * 0.26, lift: H * 0.18 },
  ]
  for (let b = 0; b < boughDefs.length; b++) {
    const d = boughDefs[b]
    const p0 = samplePath(trunkPts, d.t0)
    const f0 = d.t0 * trunkFlex
    const f1 = clamp(f0 + 0.18, 0, 0.42)
    const pts = []
    for (let j = 0; j <= 6; j++) {
      const u = j / 6
      const r = d.reach * u
      const y = p0[1] + Math.sin(u * Math.PI * 0.72) * d.lift + u * H * 0.08
      pts.push([p0[0] + Math.cos(d.ang) * r, y, p0[2] + Math.sin(d.ang) * r])
    }
    stemTube(m, pts, {
      r0: H * 0.044, r1: H * 0.014, sides: ctx.sides(7), flex0: f0, flex1: f1, ph: 0,
      paint: (t, a, p) => m.skin(0.35, 0.48, 0.12).ink(ctx.mark(pal.leafAt(0.25 + t * 0.5), p, t), 0.6 + 0.4 * t).glow(pal.glow, 0.2 * t * lit),
    })
    limbAnchors.push({ pts, f0, f1 })
  }

  // Bursting multicolored prismatic wildflower clusters on short pedicels along the silhouette!
  const allPaths = [{ pts: trunkPts, f0: 0, f1: trunkFlex }, ...limbAnchors]
  const nClusters = Math.max(12, Math.min(20, Math.round(ctx.count(16) + 8)))
  for (let i = 0; i < nClusters; i++) {
    const seg = allPaths[i % allPaths.length]
    const t = mix(0.34, 0.98, ((i * 0.37) % 1))
    const pt = samplePath(seg.pts, t)
    const fl = mix(seg.f0, seg.f1, t)
    const a = i * GOLDEN
    const dir = norm([Math.cos(a) * 0.78, 0.64, Math.sin(a) * 0.78])
    drawSciFiBloom(ctx, m, pt, dir, H * rng.range(0.085, 0.13), fl, 0, {
      petals: 5, whorls: 1, cup: 0.35, curl: 0.2, rainbow: true, hueOff: (i * 0.19) % 1, pointed: false, stamens: 4, ph: i * 0.09, pedicel: H * 0.045,
    })
  }
}

function buildMandalaLichen(ctx, m) {
  const { pal, lit, height: H } = ctx
  const footR = H * 0.28
  const footH = H * 0.34
  const tiers = 5
  const tierRing = ti => {
    const q = ti / (tiers - 1)
    return [footR * mix(0.96, 0.34, q), footH * mix(0.18, 0.96, q)]
  }
  const footProf = [[0, 0], [footR, footH * 0.05]]
  for (let ti = 0; ti < tiers; ti++) footProf.push(tierRing(ti))
  footProf.push([0, footH * 1.04])

  const nuM = ctx.k(32, 18)
  enterBody(m, [0, 0, 0], UP, 0.04, 0, 1)
  turned(m, [0, 0, 0], UP, 1, footProf, {
    sides: nuM,
    paint: v => m.flex(0).skin(0.22, 0.55, 0.3).ink(mixc(pal.base, pal.stem, v), 0.55 + 0.45 * v).glow(pal.glow, 0.22 * v * lit),
  })

  // 5 concentric iridescent rainbow-ringed mandala-lichen ruffled rosettes snapped EXACTLY to stone foot rings!
  for (let ti = 0; ti < tiers; ti++) {
    const q = ti / (tiers - 1)
    const [r0, y0] = tierRing(ti)
    const r1 = H * mix(0.86, 0.28, q)
    const lobes = 8 + ti * 2
    const nv = ctx.k(7, 4)
    surface(m, nuM, nv, (u, v) => {
      const a = u * TAU
      const scallop = 1 + 0.18 * Math.cos(a * lobes + ti * 0.8) * smooth(0.3, 1, v)
      const r = mix(r0, r1, v) * (v === 0 ? 1 : scallop)
      const cupLift = Math.sin(v * Math.PI * 0.75) * H * mix(0.14, 0.26, q)
      const ruffle = Math.sin(a * lobes * 2 + ti) * H * 0.032 * smooth(0.45, 1, v)
      return [Math.cos(a) * r, y0 + cupLift + ruffle, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v) => {
        const rainbow = prismCol(q * 0.85 + v * 0.42 + u * 0.15, 0.88)
        const rim = smooth(0.75, 1, v)
        m.flex(H * 0.03, v, q)
          .skin(0.76, 0.92, 0.92)
          .ink(mixc(rainbow, pal.tip, rim * 0.45), 0.62 + 0.38 * v)
          .glow(prismCol(q * 0.85 + v * 0.5, 0.95), (0.35 + 0.65 * rim) * lit)
      },
    })
  }
  turned(m, [0, footH * 1.04, 0], UP, H * 0.11, PROFILES.ball, {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.95, 1.0, 0.95).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit),
  })
  m.at()
}

// ============================================================================
// ARCHETYPE 4: TOXIC JUNGLE / NAUSICAÄ-INSPIRED (3 families)
// ============================================================================

function buildSporeTower(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'buttress', H * 0.15)

  const stemH = H * 0.76
  const stemFlex = 0.2
  const N = ctx.k(16, 10)
  const pts = []
  for (let j = 0; j <= N; j++) {
    const t = j / N
    pts.push([Math.sin(t * Math.PI) * H * 0.03, t * stemH, 0])
  }
  stemTube(m, pts, {
    radius: t => H * mix(0.14, 0.075, smooth(0, 0.85, t)) * (1 + 0.22 * smooth(0.82, 1, t)),
    sides: ctx.sides(14), flex0: 0, flex1: stemFlex, ph: 0,
    section: (a, t) => 1 + 0.14 * Math.cos(a * 9 + t * 1.6),
    paint: (t, a, p) => {
      const rib = Math.max(0, Math.cos(a * 9 + t * 1.6))
      m.skin(0.28, 0.48, 0.22).ink(ctx.mark(mixc(pal.base, pal.disc, 0.35 + 0.45 * t), p, t), 0.55 + 0.45 * rib)
        .glow(pal.glow, smooth(0.7, 1, rib) * 0.32 * lit)
    },
  })

  // Colossal vaulted ribbed cathedral-dome fungal spore cap (perennial part=false!)
  const capBase = pts[N]
  const capR = H * 0.44
  const capH = H * 0.26
  const nuG = ctx.k(28, 16), nvG = 5
  const gillPos = (u, v) => {
    const a = u * TAU
    const r = mix(H * 0.08, capR * 0.96, v)
    const gill = Math.abs(Math.sin(a * 14)) * H * 0.022 * v
    return [Math.cos(a) * r, -capH * 0.1 * v - gill, Math.sin(a) * r]
  }
  enterBody(m, capBase, UP, stemFlex, 0, 1)
  surface(m, nuG, ctx.k(12, 7), (u, v) => {
    const a = u * TAU
    const ribs = 1 + 0.09 * Math.cos(a * 14) * smooth(0.2, 1, v)
    const r = capR * Math.sin(v * Math.PI * 0.56) * ribs
    const y = capH * (1 - Math.sin(v * Math.PI * 0.52) ** 1.45) - capH * 0.12 * v
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, thin: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * 7)) ** 6
      const rim = smooth(0.75, 1, v)
      m.flex(0).skin(0.45, 0.65, 0.25)
        .ink(mixc(pal.disc, pal.tip, 0.25 + 0.55 * v), 0.55 + 0.45 * v)
        .glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.28 + 0.48 * rib + 0.45 * rim) * lit)
    },
  })
  surface(m, nuG, nvG, gillPos, {
    loop: true, thin: true,
    paint: (u, v) => {
      const gill = Math.abs(Math.sin(u * TAU * 14))
      m.flex(0).skin(0.82, 0.9, 0.35).ink(pal.tip).glow(pal.glow, (0.55 + 0.45 * gill) * lit)
    },
  })
  m.at()

  // Shimmering curtain of snow-like crystal spore filaments snapped EXACTLY to cap gill grid vertices!
  const nCurtain = Math.max(20, Math.min(38, Math.round(ctx.count(30) + 14)))
  for (let i = 0; i < nCurtain; i++) {
    const u = Math.round(((i / nCurtain) % 1) * nuG) / nuG
    const vIdx = i % 2 === 0 ? nvG : nvG - 1
    const localPt = gillPos(u, vIdx / nvG)
    const pt = add(capBase, localPt)
    const fLen = H * rng.range(0.28, 0.52)
    drawFilament(ctx, m, pt, DOWN, fLen, H * 0.0038, stemFlex, 0, {
      droop: 0.95, curl: 0.1, swayAmp: H * 0.04, ph: (i / nCurtain), sides: 3, segs: ctx.k(6, 4),
      col0: pal.tip, col1: pal.tip, glowCol: i % 2 ? pal.glow : pal.glow2, glowAmt: 0.95,
      bead: true, beadR: H * 0.011, glass: true,
    })
  }
}

function buildSlimeVat(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const vatY = H * 0.34
  const vatR = H * 0.34
  const vatH = H * 0.54
  const vatFlex = 0.14

  const stilts = 7
  for (let i = 0; i < stilts; i++) {
    const a = (i / stilts) * TAU + rng.range(-0.14, 0.14)
    const footR = H * rng.range(0.36, 0.46)
    const kneeR = footR * 0.72
    const joinR = vatR * 0.62
    const pts = [
      [Math.cos(a) * footR, 0, Math.sin(a) * footR],
      [Math.cos(a) * kneeR, vatY * 0.72, Math.sin(a) * kneeR],
      [Math.cos(a) * joinR, vatY + vatH * 0.12, Math.sin(a) * joinR],
    ]
    stemTube(m, pts, {
      r0: H * 0.04, r1: H * 0.032, sides: ctx.sides(7), flex0: 0, flex1: vatFlex, ph: 0,
      paint: (t, ang, p) => m.skin(0.35, 0.65, 0.15).ink(ctx.mark(pal.stemAt(0.15 + t * 0.5), p, t), 0.55 + 0.45 * t).glow(pal.glow, 0.25 * t * lit),
    })
  }

  enterBody(m, [0, vatY, 0], UP, vatFlex, 0, 1)
  surface(m, ctx.k(24, 14), ctx.k(14, 8), (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI
    const ribs = 1 + 0.09 * Math.cos(a * 7) * Math.sin(phi)
    const bulge = Math.sin(phi) ** 0.72 * mix(0.88, 1.12, Math.sin(v * Math.PI))
    const r = vatR * bulge * ribs
    const y = (1 - Math.cos(phi)) * 0.5 * vatH
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, glass: true,
    paint: (u, v) => {
      const rib = Math.pow(Math.abs(Math.cos(u * TAU * 3.5)), 8)
      m.flex(0).skin(0.92, 0.98, 0.52)
        .ink(mixc(pal.stem, pal.disc, 0.35 + 0.55 * v), 0.7 + 0.3 * v)
        .glow(pal.glow, (0.35 + 0.45 * rib) * lit)
    },
  })

  const fluidH = vatH * 0.68
  const fluidR = vatR * 0.8
  surface(m, ctx.k(18, 10), ctx.k(10, 6), (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI
    const r = fluidR * Math.sin(phi) ** 0.75 * (1 + 0.08 * Math.sin(a * 5 + v * 6))
    const y = vatH * 0.02 + (1 - Math.cos(phi)) * 0.5 * fluidH
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v) => {
      const bub = 0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 9)
      m.flex(0).skin(0.95, 1.0, 0.4)
        .ink(mixc(pal.disc, pal.tip, 0.3 + 0.6 * v))
        .glow(pal.glow2, (0.75 + 0.25 * bub) * lit)
    },
  })

  turned(m, [0, vatH * 0.92, 0], UP, H * 0.14, [[0, 0], [0.55, 0.15], [0.42, 0.75], [0.78, 1.1], [0.52, 1.15], [0.28, 0.5], [0, 0.3]], {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.7, 0.9, 0.35).ink(pal.rim).glow(pal.glow2, (0.45 + 0.55 * v) * lit),
  })
  m.at()
}

function buildCrystalRoot(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const domeH = H * 0.88
  const domeR = H * 0.46
  const hubFlex = 0.14
  const crownPt = [0, domeH, 0]

  const arches = 7
  for (let i = 0; i < arches; i++) {
    const a0 = (i / arches) * TAU + rng.range(-0.1, 0.1)
    const N = ctx.k(14, 8)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * 0.5
      const r = domeR * Math.cos(t * Math.PI * 0.5) ** 0.76
      const y = domeH * Math.sin(t * Math.PI * 0.5) ** 0.92
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
    pts[N] = crownPt
    stemTube(m, pts, {
      r0: H * 0.056, r1: H * 0.028, sides: ctx.sides(7), flex0: 0, flex1: hubFlex, ph: 0,
      section: (ang, t) => 1 + 0.12 * Math.sin(ang * 4 + t * 5),
      paint: (t, ang, p) => m.skin(0.35, 0.65, 0.3).ink(ctx.mark(mixc(pal.stem, pal.tip, 0.35 + 0.4 * t), p, t), 0.6 + 0.4 * t)
        .glow(pal.glow, (0.25 + 0.35 * t) * lit),
    })
  }

  // Sparkling azure purified crystal-sand bed mound on the cavern floor (y=0)
  enterBody(m, [0, 0, 0], UP, 0, 0, 1)
  turned(m, [0, 0, 0], UP, 1, [[0, 0], [domeR * 0.96, H * 0.03], [domeR * 0.72, H * 0.09], [domeR * 0.36, H * 0.14], [0, H * 0.15]], {
    sides: ctx.sides(14),
    paint: v => m.flex(0).skin(0.85, 0.96, 0.8).ink(mixc(pal.disc, pal.tip, v)).glow(pal.glow, (0.45 + 0.45 * v) * lit),
  })
  m.at()

  // Faceted azure quartz crystal spikes rooted cleanly at y=0 INSIDE the cavern (never crossing the outer arches!)
  const nCryst = Math.max(10, Math.min(18, Math.round(ctx.count(14) + 8)))
  for (let i = 0; i < nCryst; i++) {
    const a = i * GOLDEN
    const rr = domeR * 0.56 * Math.sqrt((i + 0.5) / nCryst)
    const dir = norm([Math.cos(a) * 0.22, 0.97, Math.sin(a) * 0.22])
    drawCrystalShard(ctx, m, [Math.cos(a) * rr, 0, Math.sin(a) * rr], dir, H * rng.range(0.18, 0.34), H * rng.range(0.024, 0.042), 0, 0, {
      rainbow: false, glass: true, glowAmt: 0.92,
    })
  }

  // 4 radiant luminous subterranean blooms rooted directly at y=0 inside the purified cavern
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4
    const rr = i === 0 ? 0 : domeR * 0.3
    const bH = H * (i === 0 ? 0.46 : rng.range(0.28, 0.38))
    const top = [Math.cos(a) * rr, bH, Math.sin(a) * rr]
    stemTube(m, [[Math.cos(a) * rr * 0.5, 0, Math.sin(a) * rr * 0.5], top], {
      r0: H * 0.018, r1: H * 0.012, sides: 5, flex0: 0, flex1: 0.14, ph: 0,
      paint: t => m.skin(0.75, 0.92, 0.4).ink(pal.tip).glow(pal.glow, (0.5 + 0.5 * t) * lit),
    })
    drawSciFiBloom(ctx, m, top, norm([Math.cos(a) * 0.18, 0.98, Math.sin(a) * 0.18]), H * (i === 0 ? 0.15 : 0.11), 0.14, 0, {
      petals: 6, whorls: 2, cup: 0.55, curl: 0.2, glass: true, pointed: true, stamens: 5, ph: i * 0.2,
    })
  }
}

// ============================================================================
// ARCHETYPE 5: ABYSSAL OCEAN / SUBNAUTICA-INSPIRED (4 aquatic families)
// ============================================================================

function buildBloodOil(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'sprawl', H * 0.14)

  // 3 cleanly separated ghostly pale twisted skeletal underwater vines studded with deep-crimson oil-sac pustules
  const vines = 3
  for (let v = 0; v < vines; v++) {
    const a0 = (v / vines) * TAU
    const vH = H * (v === 0 ? 1.0 : rng.range(0.74, 0.9))
    const N = ctx.k(24, 14)
    const ph = v * 0.23
    const baseOff = [Math.cos(a0) * H * 0.11, 0, Math.sin(a0) * H * 0.11]
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * TAU * 0.95
      const swayR = H * mix(0.03, 0.12, Math.sin(t * Math.PI))
      pts.push([baseOff[0] + Math.cos(a) * swayR, t * vH, baseOff[2] + Math.sin(a) * swayR])
    }
    const vineFlex = 0.42
    stemTube(m, pts, {
      radius: t => H * mix(0.035, 0.011, t) * (1 + 0.18 * Math.sin(t * TAU * 7)),
      sides: ctx.sides(7), flex0: 0, flex1: vineFlex, ph,
      paint: t => {
        const bone = mixc([0.78, 0.82, 0.86], pal.tip, 0.45)
        m.skin(0.42, 0.72, 0.35).ink(bone, 0.65 + 0.35 * t).glow(pal.glow, 0.12 * lit)
      },
    })

    // Deep-crimson glowing translucent blood-oil pustule sacs (perennial part=false!)
    const nPust = Math.max(6, Math.min(11, Math.round(ctx.count(9) + 4)))
    for (let k = 0; k < nPust; k++) {
      const t = mix(0.14, 0.92, k / (nPust - 1))
      const pt = samplePath(pts, t)
      const fl = t * vineFlex
      const ang = a0 + k * GOLDEN
      const dir = norm([Math.cos(ang) * 0.92, 0.25, Math.sin(ang) * 0.92])
      const sacR = H * rng.range(0.042, 0.064) * mix(1.05, 0.72, t)
      const crimson = [0.78, 0.04, 0.08]
      const brightRed = [1.0, 0.16, 0.12]
      enterBody(m, pt, dir, fl, ph, 1)
      turned(m, [0, -sacR * 0.1, 0], UP, sacR, [[0, 0], [0.72, 0.3], [1, 0.95], [0.92, 1.55], [0.5, 1.92], [0, 2.05]], {
        sides: ctx.sides(8),
        paint: u => m.flex(0).skin(0.88, 1.0, 0.38).ink(mixc(crimson, brightRed, u * 0.55), 0.75 + 0.25 * u).glow(brightRed, (0.55 + 0.45 * u) * lit),
      })
      m.at()
    }
  }
}

function buildBulbBush(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'web', H * 0.14)

  const domeR = H * 0.42
  const domeH = H * 0.52
  const nu = ctx.k(22, 12), nv = ctx.k(12, 7)
  const domePos = (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI * 0.58
    const sponge = 1 + 0.08 * Math.sin(a * 9 + v * 10) * Math.cos(a * 5 - v * 8)
    const r = domeR * Math.sin(phi) * sponge
    const y = domeH * (1 - Math.cos(phi)) * (0.95 + 0.08 * Math.sin(a * 6))
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  enterBody(m, [0, 0, 0], UP, 0.1, 0, 1)
  surface(m, nu, nv, domePos, {
    loop: true,
    paint: (u, v) => {
      const pore = 0.5 + 0.5 * Math.sin(u * TAU * 9 + v * 12)
      m.flex(0).skin(0.55, 0.78, 0.35)
        .ink(mixc(pal.base, pal.disc, 0.25 + 0.65 * v), 0.5 + 0.5 * pore)
        .glow(pal.glow2, (0.2 + 0.35 * pore) * lit)
    },
  })
  m.at()

  // 24-40 swaying translucent tentacle stalks snapped EXACTLY to real dome grid vertices (distance = 0.000!)
  const nBulbs = Math.max(22, Math.min(40, Math.round(ctx.count(34) + 16)))
  for (let i = 0; i < nBulbs; i++) {
    const u = Math.round(((i * GOLDEN) % TAU) / TAU * nu) / nu
    const vRaw = mix(0.24, 0.94, Math.sqrt((i + 0.5) / nBulbs))
    const v = Math.round(vRaw * nv) / nv
    const attach = domePos(u, v)
    const a = u * TAU
    const phi = v * Math.PI * 0.58
    const dir = norm([Math.cos(a) * Math.sin(phi), Math.max(0.32, Math.cos(phi)), Math.sin(a) * Math.sin(phi)])
    const stalkL = H * rng.range(0.18, 0.34)
    const bulbR = H * rng.range(0.032, 0.05)
    const ph = (i * 0.07) % 1
    const tip = [0, stalkL, 0]

    enterBody(m, attach, dir, 0.1, 0, 1)
    tube(m, [[0, 0, 0], [0, stalkL * 0.5, 0], tip], {
      sides: 4, keepRoot: true, cap: 'round', radius: t => H * mix(0.015, 0.01, t),
      paint: t => m.flex(stalkL * 0.14, t, ph).skin(0.8, 0.92, 0.4).ink(pal.discAt(0.4 + t * 0.5)).glow(pal.glow, (0.35 + 0.5 * t) * lit),
    })
    turned(m, [0, stalkL - bulbR * 0.2, 0], UP, bulbR, PROFILES.drop, {
      sides: 6,
      paint: w => m.flex(stalkL * 0.14, 1, ph).skin(0.94, 1.0, 0.65).ink(pal.tip).glow(pal.glow, (0.78 + 0.22 * w) * lit),
    })
    m.at()
  }
}

function buildCoveTree(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const cradleY = H * 0.24
  const trunkTopY = H * 0.56
  const topFlex = 0.3

  const roots = 6
  const trunkHub = [0, trunkTopY, 0]
  for (let i = 0; i < roots; i++) {
    const a0 = (i / roots) * TAU
    const footR = H * rng.range(0.32, 0.44)
    const N = ctx.k(16, 10)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * TAU * 0.45
      const r = footR * (1 - t) ** 1.1 + H * 0.08 * Math.sin(t * Math.PI)
      pts.push([Math.cos(a) * r, t * trunkTopY, Math.sin(a) * r])
    }
    pts[N] = trunkHub
    stemTube(m, pts, {
      r0: H * 0.052, r1: H * 0.028, sides: ctx.sides(7), flex0: 0, flex1: topFlex, ph: 0,
      pivotFn: t => [0, t * trunkTopY, 0],
      paint: t => {
        const cyan = mixc(pal.stem, pal.tip, 0.35 + 0.5 * t)
        m.skin(0.8, 0.94, 0.55).ink(cyan, 0.65 + 0.35 * t).glow(pal.glow, (0.4 + 0.45 * t) * lit)
      },
    })
  }

  // Root-cradle nest platform at y=0..cradleY + 4 giant luminous sanctuary eggs all solidly grounded (part=false!)
  enterBody(m, [0, 0, 0], UP, 0.05, 0, 1)
  turned(m, [0, 0, 0], UP, 1, [[0, 0], [H * 0.28, H * 0.04], [H * 0.25, cradleY * 0.55], [H * 0.2, cradleY * 0.85], [0, cradleY * 0.78]], {
    sides: ctx.sides(12),
    paint: v => m.flex(0).skin(0.7, 0.9, 0.45).ink(mixc(pal.base, pal.disc, v)).glow(pal.glow, (0.35 + 0.35 * v) * lit),
  })
  m.at()

  const nEggs = 4
  for (let i = 0; i < nEggs; i++) {
    const a = (i / nEggs) * TAU + 0.35
    const rr = i === 0 ? 0 : H * 0.12
    const eggH = H * (i === 0 ? 0.26 : 0.21)
    const eggR = eggH * 0.42
    const tilt = i === 0 ? 0.05 : 0.22
    const eDir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    // Seat egg right at cradle surface!
    const eBase = [Math.cos(a) * rr, cradleY * 0.68, Math.sin(a) * rr]
    enterBody(m, eBase, eDir, 0.05, 0, 1)
    surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const r = eggR * Math.sin(phi) * mix(1.06, 0.86, v)
      const y = (1 - Math.cos(phi)) * 0.5 * eggH
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => m.flex(0).skin(0.95, 1.0, 0.72)
        .ink(mixc(pal.disc, pal.tip, 0.5 + 0.4 * v), 0.82)
        .glow(pal.glow, (0.52 + 0.38 * v) * lit),
    })
    // Glowing inner embryo-core rooted cleanly at [0, 0, 0] (zero floating gap!)
    turned(m, [0, 0, 0], UP, eggR * 0.58, PROFILES.drop, {
      sides: 6,
      paint: v => m.flex(0).skin(0.92, 0.98, 0.4).ink(pal.glow2).glow(pal.glow2, (0.8 + 0.2 * v) * lit),
    })
  }
  m.at()

  const boughs = 6
  for (let b = 0; b < boughs; b++) {
    const a = (b / boughs) * TAU + rng.range(-0.15, 0.15)
    const reach = H * rng.range(0.32, 0.46)
    const lift = H * rng.range(0.28, 0.4)
    const N = ctx.k(10, 6)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const r = reach * t
      const y = trunkTopY + Math.sin(t * Math.PI * 0.76) * lift
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
    const bFlex1 = 0.52
    stemTube(m, pts, {
      r0: H * 0.03, r1: H * 0.008, sides: ctx.sides(6), flex0: topFlex, flex1: bFlex1, ph: 0,
      paint: t => m.skin(0.84, 0.95, 0.6).ink(mixc(pal.disc, pal.tip, t)).glow(pal.glow, (0.45 + 0.5 * t) * lit),
    })
    const nFil = Math.max(3, Math.min(7, Math.round(ctx.count(6) + 2)))
    for (let k = 0; k < nFil; k++) {
      const idx = Math.max(2, Math.min(N, Math.round(mix(2, N, k / Math.max(1, nFil - 1)))))
      const t = idx / N
      const pt = pts[idx]
      const fl = mix(topFlex, bFlex1, t)
      drawFilament(ctx, m, pt, norm([Math.cos(a) * 0.2, -0.98, Math.sin(a) * 0.2]), H * rng.range(0.2, 0.38), H * 0.0044, fl, 0, {
        droop: -0.2, curl: 0.35, swayAmp: H * 0.075, ph: (b * 0.15 + k * 0.13) % 1, sides: 3, segs: 5,
        col0: pal.tip, col1: pal.tip, glowCol: pal.glow, glowAmt: 0.95, bead: true, beadR: H * 0.011, glass: true,
      })
    }
  }
}

function buildAnchorPod(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const sacY = H * 0.56
  const sacR = H * 0.34
  const sacH = H * 0.44
  const sacFlex = 0.32

  const cables = 6
  for (let i = 0; i < cables; i++) {
    const a = (i / cables) * TAU + rng.range(-0.12, 0.12)
    const footR = H * rng.range(0.32, 0.46)
    const joinR = sacR * 0.68
    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const join = [Math.cos(a) * joinR, sacY + sacH * 0.18, Math.sin(a) * joinR]
    const mid = lerp(foot, join, 0.5)
    enterBody(m, foot, UP, 0, 0, 1)
    turned(m, [0, 0, 0], UP, H * 0.068, [[0, 0], [1, 0.2], [0.85, 0.52], [0.42, 0.8], [0, 0.9]], {
      sides: 7,
      paint: v => m.flex(0).skin(0.45, 0.72, 0.2).ink(pal.stemAt(0.2 + v * 0.5)).glow(pal.glow, 0.35 * v * lit),
    })
    m.at()

    stemTube(m, [foot, mid, join], {
      r0: H * 0.022, r1: H * 0.016, sides: ctx.sides(6), flex0: 0, flex1: sacFlex, ph: 0,
      paint: t => {
        const pulse = 0.5 + 0.5 * Math.sin(t * TAU * 4)
        m.skin(0.75, 0.92, 0.4).ink(mixc(pal.stem, pal.rim, t)).glow(pal.glow, (0.4 + 0.45 * pulse) * lit)
      },
    })
  }

  enterBody(m, [0, sacY, 0], UP, sacFlex, 0, 1)
  surface(m, ctx.k(26, 14), ctx.k(14, 8), (u, v) => {
    const a = u * TAU
    const phi = v * Math.PI
    const ribs = 1 + 0.11 * Math.cos(a * 12) * Math.sin(phi)
    const r = sacR * Math.sin(phi) ** 0.8 * mix(0.86, 1.12, v) * ribs
    const y = (1 - Math.cos(phi)) * 0.5 * sacH
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, glass: true,
    paint: (u, v) => {
      const rib = Math.pow(Math.abs(Math.cos(u * TAU * 6)), 8)
      m.flex(0).skin(0.9, 0.98, 0.55)
        .ink(mixc(pal.disc, pal.tip, 0.25 + 0.55 * v), 0.65 + 0.35 * v)
        .glow(v > 0.7 ? pal.glow2 : pal.glow, (0.4 + 0.5 * rib + 0.35 * smooth(0.7, 1, v)) * lit)
    },
  })
  turned(m, [0, sacH * 0.04, 0], UP, sacR * 0.58, PROFILES.ball, {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.94, 1.0, 0.45).ink(pal.glow2).glow(pal.glow2, (0.75 + 0.25 * v) * lit),
  })
  turned(m, [0, sacH * 0.92, 0], UP, sacR * 0.36, [[0, 0], [0.7, 0.18], [0.55, 0.6], [0.85, 0.95], [0.45, 0.9], [0, 0.35]], {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.8, 0.94, 0.5).ink(pal.tip).glow(pal.glow, (0.5 + 0.5 * v) * lit),
  })
  m.at()

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5
    const attach = [Math.cos(a) * sacR * 0.42, sacY + sacH * 0.1, Math.sin(a) * sacR * 0.42]
    drawFilament(ctx, m, attach, DOWN, H * rng.range(0.18, 0.28), H * 0.008, sacFlex, 0, {
      droop: 0.7, curl: 0.35, swayAmp: H * 0.07, ph: i * 0.16, sides: 3, segs: 5,
      col0: pal.rim, col1: pal.tip, glowCol: pal.glow2, glowAmt: 0.9, bead: true, beadR: H * 0.015,
    })
  }
}

// ============================================================================
// ARCHETYPE 6: CLASSIC SCI-FI LEGENDS (2 iconic families)
// ============================================================================

function buildWalkerHunter(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const hipY = H * 0.38
  const neckTopY = H * 0.74
  const hubFlex = 0.16
  const topFlex = 0.34
  ctx.body = { c: [0, H * 0.45, 0], r: H * 0.48 }

  const hipPt = [0, hipY, 0]
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.3
    const footR = H * 0.34
    const kneeR = H * 0.24
    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const knee = [Math.cos(a) * kneeR, hipY * 0.68, Math.sin(a) * kneeR]
    stemTube(m, [foot, knee, hipPt], {
      r0: H * 0.032, r1: H * 0.052, sides: ctx.sides(7), flex0: 0, flex1: hubFlex, ph: 0,
      section: ang => 1 + 0.12 * Math.cos(ang * 4),
      paint: t => m.skin(0.42, 0.72, 0.2).ink(pal.stemAt(0.12 + t * 0.5), 0.6 + 0.4 * t).glow(pal.glow, 0.22 * t * lit),
    })
    enterBody(m, foot, UP, 0, 0, 1)
    turned(m, [0, 0, 0], UP, H * 0.052, [[0, 0], [1, 0.15], [0.7, 0.5], [0, 0.72]], {
      sides: 6,
      paint: v => m.flex(0).skin(0.35, 0.65).ink(pal.base).glow(pal.glow, 0.2 * v * lit),
    })
    m.at()
  }

  const neckPts = [
    hipPt,
    [H * 0.04, mix(hipY, neckTopY, 0.48), 0],
    [H * 0.08, mix(hipY, neckTopY, 0.85), 0],
    [H * 0.12, neckTopY, 0],
  ]
  stemTube(m, neckPts, {
    radius: t => H * mix(0.085, 0.048, t) * (1 + 0.18 * Math.sin(t * Math.PI * 5)),
    sides: ctx.sides(9), flex0: hubFlex, flex1: topFlex, ph: 0,
    paint: t => {
      const seg = 0.5 + 0.5 * Math.sin(t * Math.PI * 10)
      m.skin(0.48, 0.78, 0.25).ink(pal.stemAt(0.35 + t * 0.5), 0.6 + 0.4 * seg).glow(pal.glow, 0.35 * seg * lit)
    },
  })

  // Menacing glowing toothed carnivore bell hood crowning the hunter's neck (perennial part=false!)
  const bellBase = neckPts[neckPts.length - 1]
  const bellDir = norm([0.55, 0.82, 0])
  const bellR = H * 0.22
  const bellL = H * 0.3
  enterBody(m, bellBase, bellDir, topFlex, 0, 1)
  surface(m, ctx.k(20, 12), ctx.k(10, 6), (u, v) => {
    const a = u * TAU
    const flare = mix(H * 0.046, bellR, smooth(0, 0.92, v) ** 0.75) * (1 + 0.1 * Math.cos(a * 8) * v)
    return [Math.cos(a) * flare, v * bellL, Math.sin(a) * flare]
  }, {
    loop: true, thin: true,
    paint: (u, v) => {
      const stripe = Math.abs(Math.cos(u * TAU * 4)) ** 5
      m.flex(0).skin(0.68, 0.88, 0.35)
        .ink(mixc(pal.throat, pal.disc, v), 0.55 + 0.45 * v)
        .glow(v < 0.45 ? pal.glow2 : pal.glow, (0.45 + 0.45 * stripe + 0.35 * (1 - v)) * lit)
    },
  })
  turned(m, [0, bellL * 0.04, 0], UP, bellR * 0.34, PROFILES.club, {
    sides: 6,
    paint: v => m.flex(0).skin(0.92, 1.0, 0.5).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * v) * lit),
  })
  const nTeeth = 12
  for (let i = 0; i < nTeeth; i++) {
    const a = (i / nTeeth) * TAU
    const tBase = [Math.cos(a) * bellR * 0.92, bellL * 0.95, Math.sin(a) * bellR * 0.92]
    const tMid = [Math.cos(a) * bellR * 0.72, bellL * 1.18, Math.sin(a) * bellR * 0.72]
    const tTip = [Math.cos(a) * bellR * 0.48, bellL * 1.12, Math.sin(a) * bellR * 0.48]
    tube(m, [tBase, tMid, tTip], {
      sides: 4, keepRoot: true, cap: 'point', radius: t => H * mix(0.015, 0.002, t),
      paint: t => m.flex(0).skin(0.85, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * t) * lit),
    })
  }
  m.at()

  const nWhips = 7
  for (let i = 0; i < nWhips; i++) {
    const a = (i / nWhips) * TAU + 0.2
    const wDir = norm([Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88])
    drawFilament(ctx, m, bellBase, wDir, H * rng.range(0.42, 0.62), H * 0.014, topFlex, 0, {
      droop: 0.48, curl: 0.65, swayAmp: H * 0.095, ph: i * 0.14, sides: 4, segs: ctx.k(9, 5),
      col0: pal.stem, col1: pal.glow2, glowCol: pal.glow, glowAmt: 0.92, bead: true, beadR: H * 0.016,
    })
  }
}

function buildTelvanni(ctx, m) {
  const { pal, lit, height: H } = ctx
  addRoots(ctx, m, H, 'buttress', H * 0.16)

  const towerH = H * 0.82
  const towerFlex = 0.16
  const N = ctx.k(20, 12)
  const pts = []
  for (let j = 0; j <= N; j++) {
    const t = j / N
    const spiralA = t * TAU * 0.85
    const sw = H * 0.045 * Math.sin(t * Math.PI)
    pts.push([Math.cos(spiralA) * sw, t * towerH, Math.sin(spiralA) * sw])
  }
  stemTube(m, pts, {
    radius: t => H * mix(0.155, 0.072, t ** 0.85) * (1 + 0.14 * Math.sin(t * Math.PI * 2.5)),
    sides: ctx.sides(14), flex0: 0, flex1: towerFlex, ph: 0, twist: 2.2,
    section: a => 1 + 0.14 * Math.cos(a * 7),
    paint: (t, a, p) => {
      const rib = Math.max(0, Math.cos(a * 7))
      m.skin(0.32, 0.52, 0.18).ink(ctx.mark(pal.stemAt(0.12 + t * 0.65), p, t), 0.55 + 0.45 * rib)
        .glow(pal.glow, smooth(0.75, 1, rib) * 0.25 * lit)
    },
  })

  const capBase = pts[N]
  const capR = H * 0.36
  const capH = H * 0.26
  enterBody(m, capBase, UP, towerFlex, 0, 1)
  surface(m, ctx.k(26, 14), ctx.k(12, 7), (u, v) => {
    const a = u * TAU
    const pleat = 1 + 0.11 * Math.cos(a * 12) * smooth(0.25, 1, v)
    const r = capR * (v ** 1.25) * pleat
    const y = capH * (1 - v) ** 1.35 - capH * 0.18 * smooth(0.65, 1, v)
    const tipCurl = (1 - v) ** 2.2 * H * 0.055
    return [Math.cos(a) * r + tipCurl, y, Math.sin(a) * r]
  }, {
    loop: true, thin: true,
    paint: (u, v) => {
      const pleat = Math.abs(Math.cos(u * TAU * 6)) ** 5
      m.flex(0).skin(0.45, 0.68, 0.22)
        .ink(mixc(pal.disc, pal.stem, v * 0.45), 0.55 + 0.45 * pleat)
        .glow(pal.glow2, (0.2 + 0.45 * pleat + 0.4 * smooth(0.8, 1, v)) * lit)
    },
  })
  m.at()

  const nPods = 5
  for (let i = 0; i < nPods; i++) {
    const t = mix(0.26, 0.78, i / (nPods - 1))
    const pt = samplePath(pts, t)
    const fl = t * towerFlex
    const a = i * GOLDEN + 0.4
    const armL = H * mix(0.28, 0.19, i / nPods)
    const armEnd = add(pt, [Math.cos(a) * armL, armL * 0.28, Math.sin(a) * armL])
    const armMid = lerp(pt, armEnd, 0.5)
    armMid[1] -= armL * 0.12
    const endFlex = clamp(fl + 0.08, 0, 0.3)

    stemTube(m, [pt, armMid, armEnd], {
      r0: H * 0.044, r1: H * 0.028, sides: ctx.sides(7), flex0: fl, flex1: endFlex, ph: 0,
      paint: u => m.skin(0.38, 0.58, 0.2).ink(pal.stemAt(0.3 + u * 0.45)).glow(pal.glow, 0.2 * u * lit),
    })

    const podR = H * mix(0.095, 0.072, i / nPods)
    const podH = podR * 1.85
    enterBody(m, armEnd, UP, endFlex, 0, 1)
    surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const ribs = 1 + 0.12 * Math.cos(ang * 6) * Math.sin(phi)
      const r = podR * Math.sin(phi) ** 0.8 * ribs
      const y = (1 - Math.cos(phi)) * 0.5 * podH
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const win = Math.pow(Math.abs(Math.sin(u * TAU * 3)), 2) * smooth(0.22, 0.45, v) * smooth(0.82, 0.55, v)
        m.flex(0).skin(0.88, 0.96, 0.45)
          .ink(mixc(pal.stem, pal.tip, 0.25 + 0.75 * win), 0.65 + 0.35 * win)
          .glow(pal.glow2, (0.3 + 0.7 * win) * lit)
      },
    })
    turned(m, [0, podH * 0.76, 0], UP, podR * 1.25, [[0, 0], [1.05, 0.04], [0.72, 0.42], [0.28, 0.85], [0, 1.15]], {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.42, 0.65, 0.2).ink(mixc(pal.disc, pal.stem, v)).glow(pal.glow, 0.35 * (1 - v) * lit),
    })
    m.at()
  }
}

// ============================================================================
// PUBLIC DISPATCH FACTORY
// ============================================================================

const BUILDERS = {
  spiritwillow: (ctx, m) => buildSpiritWillow(ctx, m, 'land'),
  whipspiral: buildWhipSpiral,
  woodsprite: buildWoodsprite,
  shelfstair: buildShelfStair,
  seaspirit: (ctx, m) => buildSpiritWillow(ctx, m, 'sea'),
  nectarchalice: buildNectarChalice,
  venomquill: buildVenomQuill,
  biowheel: buildBioWheel,
  walllung: buildWallLung,
  puppetorchid: buildPuppetOrchid,
  sporeglo: buildSporeGlo,
  lotusvine: buildLotusVine,
  prismtree: buildPrismTree,
  topiarybloom: buildTopiaryBloom,
  mandalalichen: buildMandalaLichen,
  sporetower: buildSporeTower,
  slimevat: buildSlimeVat,
  crystalroot: buildCrystalRoot,
  bloodoil: buildBloodOil,
  bulbbush: buildBulbBush,
  covetree: buildCoveTree,
  anchorpod: buildAnchorPod,
  walkerhunter: buildWalkerHunter,
  telvanni: buildTelvanni,
}

/** Compile a declarative sci-fi flora spec into a deterministic AstrobotanyJS build(ctx, m) function. */
export function makeSciFiBuilder(spec) {
  const kind = spec.kind
  const fn = BUILDERS[kind]
  if (!fn) throw new Error(`Unknown sci-fi flora archetype kind "${kind}"`)
  return function buildSciFiFlora(ctx, m) {
    fn(ctx, m, spec)
    m.at()
  }
}
