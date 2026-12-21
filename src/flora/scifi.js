// Sci-Fi Cinema & TV Inspired Flora Engine: 6 procedural alien botanical archetypes
// powering 24 iconic original flora families (Pandora rainforest & reef, symbiotic biome,
// prismatic shimmer, toxic jungle, abyssal ocean, and classic sci-fi legends).
// Hero craft: 3-4 distinct seed plans per family via ctx.once('plan', ...), Grower organic branching,
// rich ctx.mark() + fbm()/cells() surface relief, crisp crystal-clear glass (0 broad washout glow),
// morphology-matched ground anchors, zero Three.js imports, deterministic ctx.rng only, zero-tear & zero-float.
import { add, clamp, cross, curve, dist, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const outDir3 = (a, tilt) => [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]

/** Smooth spectral prismatic RGB color (0..1) for Shimmer & iridescent alien organs. */
function prismCol(u, sat = 0.85) {
  const a = u * TAU
  const r = 0.52 + 0.48 * Math.cos(a)
  const g = 0.52 + 0.48 * Math.cos(a - TAU / 3)
  const b = 0.52 + 0.48 * Math.cos(a - (2 * TAU) / 3)
  return [mix(0.84, r, sat), mix(0.84, g, sat), mix(0.84, b, sat)]
}

/** Sample a polyline pts at normalized parameter t in [0, 1]. */
function samplePath(pts, t) {
  const N = pts.length - 1
  if (N <= 0) return pts[0]
  const f = clamp(t) * N
  const j = Math.min(N - 1, Math.floor(f))
  return lerp(pts[j], pts[j + 1], f - j)
}

/** Organic bark/hide micro-texture combining ctx.mark() with multi-scale fbm relief (no white-out!). */
function barkInk(ctx, m, baseCol, p, t, aoScale = 1, fbmFreq = 7.5) {
  const H = Math.max(0.25, ctx.height)
  const wp = p ? m.world(p) : m.world([0, t * H * 0.25, 0])
  const n = fbm(wp[0] * fbmFreq / H, wp[1] * fbmFreq * 0.7 / H, wp[2] * fbmFreq / H, 3)
  const marked = ctx.mark(baseCol, wp, t)
  const shaded = scaleC(marked, clamp(0.82 + 0.34 * n, 0.42, 1.18))
  const ao = clamp(ctx.ground(wp) * aoScale * (0.78 + 0.28 * smooth(-0.4, 0.5, n)), 0.25, 1)
  return { col: shaded, ao, n, wp }
}

/**
 * Morphology-matched grounded anchor systems (replaces cookie-cutter glowing ROOTS.web!).
 * Styles: 'buttress', 'sprawl', 'stilts', 'loops', 'mound', 'holdfast', 'corm', 'rock'
 */
function anchorFoot(ctx, m, H, style = 'buttress', { r = H * 0.11, origin = [0, 0, 0], moss = false } = {}) {
  const { rng, pal, lit } = ctx
  if (style === 'buttress' || style === 'sprawl' || style === 'stilts' || style === 'loops') {
    const sk = {
      limbs: [{
        nodes: [
          { p: [origin[0], 0, origin[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
          { p: [origin[0], H * 0.24, origin[2]], r: r * 0.56, t: 0.24, flex: 0.08, phase: 0, len: H * 0.24, u: 1 },
        ],
        depth: 0, dir: UP,
      }],
      tips: [], height: H, length: H,
    }
    const fn = ROOTS[style] ?? ROOTS.buttress
    fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
    m.at()
    return
  }

  enterBody(m, [origin[0], 0, origin[2]], UP, 0, 0, 1)
  if (style === 'mound' || style === 'rock') {
    const rad = r * 2.15
    const ht = r * (style === 'rock' ? 1.08 : 0.72)
    const seed = rng.range(0, 50)
    const nu = ctx.k(24, 14), nv = ctx.k(10, 6)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI * 0.5
      const crag = style === 'rock'
        ? 1 + 0.24 * fbm(Math.cos(a) * 2.5 + seed, v * 2.4, Math.sin(a) * 2.5, 3)
        : 1 + 0.2 * Math.sin(a * 6 + seed) * Math.sin(phi * 2) + 0.16 * fbm(Math.cos(a) * 3.5 + seed, v * 2.8, Math.sin(a) * 3.5, 3)
      const rr = rad * Math.cos(phi) ** 0.78 * crag
      const yy = ht * Math.sin(phi) ** 0.88 * (0.86 + 0.22 * Math.cos(a * 4 + seed))
      return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const base = moss ? mixc(scaleC(pal.base, 0.7), pal.leafAt(0.22), 0.35 * v) : mixc(scaleC(pal.base, 0.75), pal.stemAt(0.18), 0.35 + 0.3 * v)
        const { col, ao } = barkInk(ctx, m, base, p, v, 0.4 + 0.6 * v, 11)
        m.flex(0).skin(style === 'rock' ? 0.14 : 0.2, style === 'rock' ? 0.24 : 0.3, 0.04).ink(col, ao).glow()
      },
    })
  } else if (style === 'holdfast') {
    // Lobed marine holdfast disc with radiating fleshy gripping toes
    const rad = r * 1.9
    const ht = r * 0.58
    const lobes = rng.int(6, 9)
    const seed = rng.range(0, 40)
    surface(m, ctx.k(22, 12), ctx.k(8, 5), (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI * 0.5
      const grip = 1 + 0.26 * Math.cos(a * lobes + seed) * (1 - v) ** 0.7
      const rr = rad * Math.cos(phi) ** 0.75 * grip
      const yy = ht * Math.sin(phi) ** 1.15
      return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.3), v * 0.7), p, v, 0.5 + 0.5 * v, 9)
        m.flex(0).skin(0.32, 0.62, 0.12).ink(col, ao).glow()
      },
    })
  } else {
    // 'corm': Sculpted ribbed botanical bulb/corm with short clasping anchor shoots
    const rad = r * 1.35
    const ht = r * 1.05
    const ribs = rng.int(7, 10)
    surface(m, ctx.k(18, 10), ctx.k(9, 5), (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI * 0.85
      const flute = 1 + 0.12 * Math.cos(a * ribs) * Math.sin(phi)
      const rr = rad * Math.sin(phi) ** 0.65 * flute * mix(1.08, 0.42, v)
      const yy = (1 - Math.cos(phi)) * 0.5 * ht
      return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const rib = 0.5 + 0.5 * Math.cos(u * TAU * ribs)
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.35), 0.3 + 0.5 * v), p, v, 0.45 + 0.55 * rib, 10)
        m.flex(0).skin(0.26, 0.48, 0.08).ink(col, ao).glow()
      },
    })
    const nShoots = rng.int(5, 7)
    for (let i = 0; i < nShoots; i++) {
      const a = (i / nShoots) * TAU + rng.range(-0.2, 0.2)
      const L = rad * rng.range(1.25, 1.85)
      const pts = [
        [Math.cos(a) * rad * 0.45, ht * 0.22, Math.sin(a) * rad * 0.45],
        [Math.cos(a + 0.18) * L * 0.58, ht * 0.28, Math.sin(a + 0.18) * L * 0.58],
        [Math.cos(a + 0.25) * L, 0, Math.sin(a + 0.25) * L],
      ]
      tube(m, pts, {
        sides: 5, keepRoot: true, cap: 'point', radius: t => rad * mix(0.24, 0.06, t),
        paint: (t, ang, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.15 + t * 0.25), p, t, 0.6 + 0.4 * (1 - t), 9)
          m.flex(0).skin(0.25, 0.45, 0.05).ink(col, ao).glow()
        },
      })
    }
  }
  m.at()
}

/**
 * Zero-tear structural stem/branch/vine/cable tube.
 * Every ring locks its pivot to pivotFn(t) (defaulting to centerline q(t)) with part=false, flex=0, bind(mix(flex0, flex1, t), ph).
 */
function stemTube(m, pts, {
  r0 = 0.04, r1 = 0.015, radius = null, sides = 8, flex0 = 0, flex1 = 0.35, flexFn = null, ph = 0,
  cap = 'round', section = null, flat = 1, twist = 0, facets = 0, square = 0, pivotFn = null, paint = null,
} = {}) {
  m.at()
  const fs = frames(pts)
  const sampleFrame = t => {
    const u = clamp(t)
    let lo = 0, hi = fs.length - 1
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (fs[mid].t <= u) lo = mid; else hi = mid }
    const a = fs[lo], b = fs[hi], span = Math.max(1e-6, b.t - a.t)
    return lerp(a.o, b.o, clamp((u - a.t) / span))
  }
  const rad = radius ?? (t => mix(r0, r1, t))
  tube(m, fs, {
    sides, keepRoot: true, cap, section, flat, twist, facets, square,
    radius: rad,
    paint: (t, a, p, n) => {
      const q = pivotFn ? pivotFn(t) : sampleFrame(t)
      const fl = flexFn ? flexFn(t) : mix(flex0, flex1, t)
      m.root(q, UP, false).bind(fl, ph).flex(0)
      if (paint) paint(t, a, p, n, fl)
    },
  })
  m.at()
}

/**
 * Draw a Grower limb with zero-tear per-ring pivots, returning exact sampled vertices & flex values
 * so child organs snap at distance 0.000 with exact matching bind(flex, phase)!
 */
function drawGrowerLimb(ctx, m, limb, {
  sides = 8, dense = 2, section = null, flat = 1, twist = 0, cap = 'round',
  facets = 0, square = 0, flexScale = 0.42, paint = null,
} = {}) {
  m.recordLimb(limb)
  const raw = curve(limb.nodes.map(n => [...n.p, n.r, n.flex * flexScale, n.phase, n.t]), Math.max(5, Math.round((limb.nodes.length - 1) * dense * ctx.fine)))
  const pts = raw.map(q => q.slice(0, 3))
  const at = (t, k) => {
    const f = clamp(t) * (raw.length - 1)
    const i = Math.min(raw.length - 2, Math.floor(f))
    return mix(raw[i][k], raw[i + 1][k], f - i)
  }
  m.at()
  tube(m, pts, {
    sides: ctx.sides(sides), keepRoot: true, cap, section, flat, twist, facets, square,
    radius: t => at(t, 3),
    paint: (t, a, p, n) => {
      const q = [at(t, 0), at(t, 1), at(t, 2)]
      const fl = at(t, 4)
      const ph = at(t, 5)
      const T = at(t, 6)
      m.root(q, UP, false).bind(fl, ph).flex(0)
      if (paint) paint(t, T, a, p, n, fl, ph)
    },
  })
  m.at()
  return {
    pts,
    raw,
    atIdx: idx => {
      const q = raw[clamp(idx, 0, raw.length - 1)]
      return { p: [q[0], q[1], q[2]], r: q[3], flex: q[4], ph: q[5], t: q[6] }
    },
  }
}

/**
 * Enter a perennial structural body frame anchored at attachPt with part=false so it never tears
 * while staying 100% locked to its parent stem's bind(bindFlex, bindPh).
 */
function enterBody(m, attachPt, dir, bindFlex, bindPh, scale = 1) {
  m.at(frame(attachPt, dir), scale).anchor(attachPt, UP)
  m.part = 0
  m.bind(bindFlex, bindPh).flex(0)
}

/**
 * Sculpted ribbed curved botanical leaf blade (no flat triangles!).
 * Rooted directly at attachPt with part=false and matching bind(bindFlex, bindPh).
 */
function drawSculptedLeaf(ctx, m, attachPt, dir, L, W, bindFlex, bindPh, {
  arch = 0.34, cup = 0.16, pointed = 0.72, ph = 0, sway = 0.08, col0 = null, col1 = null, glowEdge = 0,
} = {}) {
  const { pal, lit } = ctx
  const c0 = col0 ?? pal.leafAt(0.18)
  const c1 = col1 ?? pal.leafAt(0.75)
  enterBody(m, attachPt, dir, bindFlex, bindPh, 1)
  const nu = ctx.k(6, 4), nv = ctx.k(8, 5)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.02)) ** pointed * (1 + 0.12 * Math.sin(v * Math.PI * 2))
    const midrib = Math.exp(-s * s * 14) * W * 0.11 * (1 - v * 0.7)
    const fold = (1 - s * s) * W * cup * Math.sin(Math.PI * v)
    const wave = Math.sin(v * Math.PI * 3.5) * W * 0.045 * Math.abs(s) * v
    return [s * W * 0.5 * env, v * L, -v * v * L * arch + fold - midrib + wave]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const s = Math.abs(u - 0.5) * 2
      const vein = Math.exp(-s * s * 16)
      const baseC = mixc(mixc(c0, c1, v), pal.rim, vein * 0.25)
      const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.42 + 0.58 * (0.4 + 0.6 * v), 9)
      const gAmt = glowEdge > 0 ? smooth(0.75, 1, v) * glowEdge * lit : 0
      m.flex(L * sway, smooth(0.25, 1, v) ** 1.6, ph)
        .skin(0.42, 0.68, 0.14)
        .ink(col, ao)
        .glow(gAmt > 0.01 ? pal.glow : null, gAmt)
    },
  })
  m.at()
}

/**
 * Delicate fiber-optic weeping/trailing filament attached directly at attachPt.
 * Restrained glow: dark/subtle translucent thread near root -> vivid luminous tip + pearl bead ONLY!
 */
function drawFilament(ctx, m, attachPt, dir, length, r0, bindFlex, bindPh, {
  droop = 0.8, curl = 0, swayAmp = 0.12, ph = 0, sides = 3, segs = 7,
  col0 = null, col1 = null, glowCol = null, glowAmt = 0.78, bead = true, beadR = null,
} = {}) {
  const { pal, lit } = ctx
  const c0 = col0 ?? mixc(pal.stemAt(0.5), pal.threadAt(0.2), 0.5)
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
  // Delicate fiber-optic weeping/trailing filament attached directly at attachPt.
  tube(m, pts, {
    sides, keepRoot: true, cap: 'point',
    radius: t => r0 * mix(1.0, 0.34, t),
    paint: (t, a, p) => {
      const tipLit = smooth(0.4, 1, t) ** 1.35
      m.root(p, UP, false).bind(bindFlex, bindPh).flex(swayAmp, smooth(0.28, 1, t) ** 1.6, ph)
        .skin(0.68, 0.88, 0.28)
        .ink(mixc(c0, c1, t), 0.5 + 0.5 * t)
        .glow(tipLit > 0.02 ? gc : null, tipLit * glowAmt * lit)
    },
  })
  if (bead) {
    const tip = pts[pts.length - 1]
    const br = beadR ?? r0 * 2.5
    turned(m, tip, d, br, [[0, 0], [0.45, 0.45], [0.9, 1.2], [0.75, 2.0], [0, 3.4]], {
      sides: Math.max(4, sides + 1),
      paint: v => m.root(tip, UP, false).bind(bindFlex, bindPh).flex(swayAmp, 1, ph).skin(0.85, 0.96, 0.35).ink(c1, 0.85 + 0.15 * v).glow(pal.glow2, (0.55 + 0.4 * v) * lit),
    })
  }
  m.at()
}

/**
 * Multi-stage sculpted alien blossom (open: 0.15 tight bud .. 1.0 full bloom) with sepals,
 * veined cupped petals (NO broad petal glow washout!), and glowing nectar throat + pollen anthers.
 */
function drawSciFiBloom(ctx, m, attachPt, dir, R, bindFlex, bindPh, {
  petals = 6, whorls = 2, cup = 0.5, curl = 0.25, open = 1.0, rainbow = false,
  hueOff = 0, pointed = true, stamens = 5, ph = 0, pedicel = 0, sepals = true,
} = {}) {
  const { pal, lit } = ctx
  let headPt = attachPt
  if (pedicel > 0) {
    headPt = mad(attachPt, dir, pedicel)
    stemTube(m, [attachPt, headPt], {
      r0: R * 0.11, r1: R * 0.085, sides: 5, flex0: bindFlex, flex1: bindFlex, ph: bindPh,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.leafAt(0.25 + t * 0.3), p, t, 0.65 + 0.35 * t, 10)
        m.skin(0.35, 0.58, 0.08).ink(col, ao).glow()
      },
    })
  }
  const from = m.n
  enterBody(m, headPt, dir, bindFlex, bindPh, R)

  // Sculpted calyx receptacle cup + reflexed sepals
  turned(m, [0, -0.04, 0], UP, 0.26, [[0, 0], [0.88, 0.2], [1, 0.48], [0.58, 0.78], [0, 0.84]], {
    sides: ctx.sides(8),
    paint: v => m.flex(0).skin(0.45, 0.72, 0.15).ink(mixc(pal.throat, pal.tip, v * 0.7), 0.4 + 0.6 * v).glow(v > 0.45 ? pal.glow2 : null, smooth(0.45, 1, v) * 0.65 * lit),
  })

  if (sepals) {
    const nSep = Math.max(3, Math.min(5, petals))
    for (let i = 0; i < nSep; i++) {
      const a = (i / nSep) * TAU + 0.3
      const ca = Math.cos(a), sa = Math.sin(a)
      const tilt = mix(0.42, 1.28, open)
      const pY = [ca * Math.sin(tilt), Math.cos(tilt), sa * Math.sin(tilt)]
      const pX = [-sa, 0, ca]
      const pZ = cross(pX, pY)
      surface(m, 2, 4, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.02)) ** 0.7
        const lx = s * 0.22 * env, ly = v * 0.65, lz = -v * v * 0.25
        return [pX[0] * lx + pY[0] * ly + pZ[0] * lz, pX[1] * lx + pY[1] * ly + pZ[1] * lz, pX[2] * lx + pY[2] * ly + pZ[2] * lz]
      }, {
        thin: true,
        paint: (u, v) => m.flex(0.03, v, ph).skin(0.32, 0.52, 0.08).ink(pal.leafAt(0.18 + v * 0.35), 0.45 + 0.55 * v).glow(),
      })
    }
  }

  const nu = ctx.k(5, 3), nv = ctx.k(6, 4)
  for (let w = 0; w < whorls; w++) {
    const q = whorls === 1 ? 0.5 : w / (whorls - 1)
    const cnt = Math.max(3, Math.round(petals * mix(1, 0.82, q)))
    const pScale = mix(1.06, 0.62, q)
    const baseTilt = mix(1.18 - cup * 0.62, 0.45 - cup * 0.18, q)
    const tilt = mix(0.24, baseTilt, open)
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + w * (Math.PI / cnt)
      const pCol = rainbow ? prismCol(hueOff + i / cnt + w * 0.2, 0.85) : pal.discAt(clamp(0.2 + q * 0.42))
      const gCol = rainbow ? prismCol(hueOff + i / cnt + 0.15, 0.92) : (w === whorls - 1 ? pal.glow2 : pal.glow)
      const ca = Math.cos(a), sa = Math.sin(a), st = Math.sin(tilt), ct = Math.cos(tilt)
      const pY = [ca * st, ct, sa * st]
      const pX = [-sa, 0, ca]
      const pZ = cross(pX, pY)
      surface(m, nu, nv, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** (pointed ? 0.85 : 0.48)
        const bowl = (1 - s * s) * (0.18 * cup + 0.15 * (1 - open)) * Math.sin(Math.PI * v)
        const ridge = Math.exp(-s * s * 14) * 0.04 * (1 - v * 0.6)
        const lx = s * 0.42 * env * pScale
        const ly = v * 1.14 * pScale
        const lz = (-v * v * curl * 0.44 * open + bowl - ridge) * pScale
        return [
          pX[0] * lx + pY[0] * ly + pZ[0] * lz,
          0.04 + pX[1] * lx + pY[1] * ly + pZ[1] * lz,
          pX[2] * lx + pY[2] * ly + pZ[2] * lz,
        ]
      }, {
        thin: true,
        paint: (u, v) => {
          const edge = Math.abs(u - 0.5) * 2
          const throat = smooth(0.38, 0.02, v)
          const vein = Math.exp(-edge * edge * 14) * smooth(0.1, 0.85, v)
          const col = mixc(mixc(pal.throat, pCol, smooth(0.05, 0.55, v)), pal.tip, smooth(0.7, 1, v) * 0.45 + vein * 0.2)
          // Restrained glow strictly in nectar throat & fine central vein / tip edge!
          const gAmt = (throat * 0.48 + vein * 0.22 + smooth(0.86, 1, v) * 0.25) * lit * open
          m.flex(0.018, smooth(0.28, 1, v) ** 1.6, ph + i * 0.05)
            .skin(0.62, 0.78, rainbow ? 0.55 : 0.18)
            .ink(col, 0.42 + 0.58 * v)
            .glow(gAmt > 0.02 ? gCol : null, gAmt)
        },
      })
    }
  }
  if (stamens > 0 && open > 0.45) {
    for (let i = 0; i < stamens; i++) {
      const a = (i / stamens) * TAU + 0.25
      const spread = 0.24 * open
      const tip = [Math.cos(a) * spread, 0.7 + 0.18 * (i % 2), Math.sin(a) * spread]
      tube(m, [[0, 0.04, 0], lerp([0, 0.04, 0], tip, 0.5), tip], {
        sides: 3, keepRoot: true, cap: 'round', radius: () => 0.022,
        paint: t => m.flex(0.06, t, ph).skin(0.65, 0.85, 0.15).ink(mixc(pal.throat, pal.tip, t), 0.5 + 0.5 * t).glow(t > 0.5 ? pal.glow : null, smooth(0.5, 1, t) * 0.35 * lit),
      })
      turned(m, tip, UP, 0.072, PROFILES.ball, {
        sides: 5,
        paint: () => m.flex(0.06, 1, ph).skin(0.88, 0.96, 0.3).ink(pal.tip).glow(pal.glow2, 0.88 * lit),
      })
    }
  }
  m.at()
  m.markRole(from, ROLE.FLOWER)
}

/** Faceted hexagonal quartz crystal shard (crisp glass with restrained focal tip glow — ZERO white-out!). */
function drawCrystalShard(ctx, m, attachPt, dir, length, radius, bindFlex, bindPh, {
  rainbow = false, hue = 0, glass = true, glowAmt = 0.65,
} = {}) {
  const { pal, lit } = ctx
  enterBody(m, attachPt, dir, bindFlex, bindPh, 1)
  const pts = [[0, 0, 0], [0, length * 0.78, 0], [0, length, 0]]
  const cBase = rainbow ? mixc(pal.base, prismCol(hue, 0.55), 0.45) : mixc(pal.base, pal.disc, 0.4)
  const cTip = rainbow ? prismCol(hue + 0.28, 0.9) : pal.tip
  const gCol = rainbow ? prismCol(hue + 0.18, 0.95) : pal.glow
  tube(m, pts, {
    sides: 6, facets: 6, keepRoot: true, cap: 'point', thin: glass,
    radius: t => t < 0.78 ? radius * mix(0.95, 0.82, t / 0.78) : radius * 0.82 * (1 - (t - 0.78) / 0.22),
    paint: t => {
      const tipG = smooth(0.68, 1, t) ** 1.8
      m.flex(0).skin(glass ? 0.82 : 0.45, 0.98, rainbow ? 0.92 : 0.68)
        .ink(mixc(cBase, cTip, t), 0.52 + 0.48 * t)
        .glow(tipG > 0.02 ? gCol : null, tipG * glowAmt * lit)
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
  const plan = ctx.once('plan', r => r.weighted({ ancient: 1.1, twinarch: 1.0, coastal: 1.0, bonsai: 1.0 }))
  const windA = rng.range(0, TAU)
  const barkBase = isSea ? mixc(pal.base, pal.stemAt(0.35), 0.55) : mixc(pal.base, pal.stemAt(0.28), 0.42)
  const barkTop = isSea ? pal.stemAt(0.65) : mixc(pal.stemAt(0.45), pal.disc, 0.35)

  const paintWillowBark = (t, a, p, ridgeFreq = 5) => {
    const groove = 0.5 + 0.5 * Math.cos(a * ridgeFreq + t * 5)
    const baseC = mixc(barkBase, barkTop, smooth(0.1, 0.95, t) * 0.85)
    const { col, ao } = barkInk(ctx, m, baseC, p, t, 0.42 + 0.58 * groove, 8)
    // ZERO trunk white-out glow! Only subtle narrow recessed neural vein gleam!
    const vein = Math.pow(Math.max(0, -Math.cos(a * ridgeFreq + t * 5)), 16) * smooth(0.2, 0.9, t)
    m.skin(0.24, 0.46, 0.14).ink(col, ao).glow(vein > 0.15 ? pal.glow : null, vein * 0.22 * lit)
  }

  /** Helper: braid N organic strands along a curved trunk spine, sharing centerline pivots for zero-tear sway. */
  const drawBraidedTrunk = (spinePts, rSpine0, rSpine1, strands, twists, flex0, flex1, ph) => {
    const N = spinePts.length - 1
    // Dark recessed inner heartwood core so gaps between braided strands have deep 3D shadow!
    stemTube(m, spinePts, {
      r0: rSpine0 * 0.62, r1: rSpine1 * 0.55, sides: ctx.sides(7), flex0, flex1, ph,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, scaleC(barkBase, 0.55), p, t, 0.35 + 0.35 * t, 9)
        m.skin(0.18, 0.32, 0.05).ink(col, ao).glow()
      },
    })
    for (let i = 0; i < strands; i++) {
      const a0 = (i / strands) * TAU + rng.range(-0.15, 0.15)
      const pts = []
      for (let j = 0; j <= N; j++) {
        const t = j / N
        const c = spinePts[j]
        const next = spinePts[Math.min(N, j + 1)]
        const prev = spinePts[Math.max(0, j - 1)]
        const tf = frame(c, norm(sub(next, prev)))
        const a = a0 + t * TAU * twists
        const splay = 1 + 0.55 * Math.exp(-t * 6.5)
        const rad = mix(rSpine0, rSpine1, t) * 0.85 * splay * (1 - smooth(0.85, 1, t) * 0.65)
        pts.push(add(c, add(mul(tf.x, Math.cos(a) * rad), mul(tf.z, Math.sin(a) * rad))))
      }
      pts[N] = spinePts[N]
      stemTube(m, pts, {
        r0: rSpine0 * (isSea ? 0.36 : 0.42), r1: rSpine1 * 0.46, sides: ctx.sides(6),
        flex0, flex1, ph, pivotFn: t => samplePath(spinePts, t),
        paint: (t, a, p) => paintWillowBark(t, a, p, 4),
      })
    }
  }

  /** Helper: grow an asymmetric weeping bough via Grower + hang delicate glow-tipped filament curtains! */
  const growWeepingBough = (startPt, dir, reach, r0, parentFlex, ph, { droop = 1.65, nFil = 6, subFork = true } = {}) => {
    const G = new Grower(rng, ctx.g)
    const sideAxis = norm(cross(dir, UP))
    const limb = G.limb(startPt, dir, reach, {
      r0, r1: r0 * 0.24, steps: ctx.k(11, 7), wander: 0.42,
      bend: [sideAxis, -droop], rise: isSea ? 0.15 : -0.32, depth: 1,
    })
    G.done()
    const drawn = drawGrowerLimb(ctx, m, limb, {
      sides: 6, dense: 2, flexScale: 0.14,
      paint: (t, T, a, p, n, fl) => {
        m.bind(clamp(parentFlex + fl, 0, 0.42), ph)
        paintWillowBark(0.45 + 0.55 * t, a, p, 3)
      },
    })
    const Lpts = drawn.pts
    const M = Lpts.length - 1
    // Optional asymmetric secondary weeping sub-twig for lush multi-tier canopy!
    if (subFork && reach > H * 0.26) {
      const sIdx = Math.round(M * rng.range(0.42, 0.68))
      const sn = drawn.atIdx(sIdx)
      const sDir = norm(add(limb.dir, [rng.range(-0.65, 0.65), rng.range(0.1, 0.45), rng.range(-0.65, 0.65)]))
      growWeepingBough(sn.p, sDir, reach * rng.range(0.46, 0.64), sn.r * 0.72, clamp(parentFlex + sn.flex, 0, 0.42), ph, {
        droop: droop * 0.78, nFil: Math.max(3, Math.round(nFil * 0.6)), subFork: false,
      })
    }
    // Hanging fiber-optic filament curtain snapped to exact bough vertices!
    const count = Math.max(4, Math.min(10, Math.round(ctx.count(nFil + 2) + 3)))
    for (let k = 0; k < count; k++) {
      const idx = Math.max(1, Math.min(M, Math.round(mix(1, M, k / Math.max(1, count - 1)))))
      const sn = drawn.atIdx(idx)
      const t = idx / M
      const fl = clamp(parentFlex + sn.flex, 0, 0.42)
      const fLen = Math.min(sn.p[1] - H * 0.26, H * rng.range(0.28, 0.48) * mix(0.75, 1.08, t))
      if (fLen < H * 0.1) continue
      const useAlt = (k + Math.round(ph * 11)) % 3 === 0
      drawFilament(ctx, m, sn.p, norm([Math.cos(windA) * (plan === 'coastal' ? 0.32 : 0.1), -0.96, Math.sin(windA) * (plan === 'coastal' ? 0.32 : 0.1)]), fLen, H * 0.004, fl, ph, {
        droop: isSea ? -0.15 : 0.86,
        curl: isSea ? 0.2 : 0.14,
        swayAmp: H * 0.022,
        ph,
        sides: 3, segs: ctx.k(6, 4),
        col0: mixc(barkTop, pal.threadAt(0.35), 0.6),
        col1: pal.tip,
        glowCol: useAlt ? pal.glow2 : pal.glow,
        glowAmt: 0.88,
        bead: true,
        beadR: H * (isSea ? 0.014 : 0.0095),
      })
    }
    if (isSea) {
      const nBlad = Math.max(1, Math.round(ctx.count(3)))
      for (let k = 0; k < nBlad; k++) {
        const idx = Math.max(2, Math.min(M - 1, Math.round(mix(2, M - 1, (k + 0.5) / nBlad))))
        const sn = drawn.atIdx(idx)
        const fl = clamp(parentFlex + sn.flex, 0, 0.65)
        const bR = H * rng.range(0.028, 0.044)
        const stalkH = bR * 1.5
        enterBody(m, sn.p, UP, fl, ph, 1)
        tube(m, [[0, 0, 0], [0, stalkH, 0]], {
          sides: 4, keepRoot: true, cap: 'round', radius: () => H * 0.005,
          paint: () => m.flex(0).skin(0.45, 0.72, 0.15).ink(pal.stemAt(0.6), 0.7).glow(),
        })
        // Crisp glass bladder (0 outer glow) framing a tiny glowing gas pearl!
        turned(m, [0, stalkH - bR * 0.12, 0], UP, bR, PROFILES.ball, {
          sides: ctx.sides(8), glass: true,
          paint: () => m.flex(0).skin(0.96, 0.98, 0.38).ink(mixc(pal.base, pal.disc, 0.35), 0.85).glow(),
        })
        turned(m, [0, stalkH + bR * 0.1, 0], UP, bR * 0.42, PROFILES.ball, {
          sides: 5,
          paint: v => m.flex(0).skin(0.88, 0.96, 0.25).ink(pal.tip).glow(k % 2 ? pal.glow2 : pal.glow, (0.65 + 0.35 * v) * lit),
        })
        m.at()
      }
    }
  }

  if (plan === 'ancient') {
    anchorFoot(ctx, m, H, isSea ? 'holdfast' : 'buttress', { r: H * 0.14 })
    const trunkH = H * rng.range(0.5, 0.58)
    const leanX = Math.cos(windA) * H * rng.range(0.06, 0.13)
    const leanZ = Math.sin(windA) * H * rng.range(0.06, 0.13)
    const N = ctx.k(14, 10)
    const spine = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      spine.push([leanX * t * t + Math.sin(t * 4 + windA) * H * 0.025, t * trunkH, leanZ * t * t + Math.cos(t * 3.5) * H * 0.025])
    }
    drawBraidedTrunk(spine, H * 0.12, H * 0.065, isSea ? 5 : 6, isSea ? 0.75 : 1.05, 0, 0.26, 0)
    const hub = spine[N]
    const nBoughs = Math.max(5, Math.min(8, Math.round(ctx.count(7) + 4)))
    for (let b = 0; b < nBoughs; b++) {
      const a = windA + (b / nBoughs) * TAU + rng.range(-0.28, 0.28)
      const elev = rng.range(0.45, 0.88)
      const reach = H * rng.range(0.38, 0.56) * (b % 2 === 0 ? 1.05 : 0.82)
      growWeepingBough(hub, outDir3(a, elev), reach, H * rng.range(0.028, 0.038), 0.26, 0, { droop: rng.range(1.4, 2.0), nFil: 7, subFork: b < 4 })
    }
  } else if (plan === 'twinarch') {
    const span = H * rng.range(0.24, 0.34)
    const archH = H * rng.range(0.56, 0.66)
    const cx = Math.cos(windA), sz = Math.sin(windA)
    const fA = [-cx * span, 0, -sz * span]
    const fB = [cx * span, 0, sz * span]
    const crown = [cx * H * 0.04, archH, sz * H * 0.04]
    anchorFoot(ctx, m, H, isSea ? 'holdfast' : 'buttress', { r: H * 0.11, origin: fA })
    anchorFoot(ctx, m, H, isSea ? 'sprawl' : 'buttress', { r: H * 0.1, origin: fB })
    for (let s = 0; s < 2; s++) {
      const foot = s === 0 ? fA : fB
      const N = ctx.k(14, 9)
      const spine = []
      for (let j = 0; j <= N; j++) {
        const t = j / N
        const p = lerp(foot, crown, t)
        const bow = Math.sin(t * Math.PI) * H * (s === 0 ? 0.12 : -0.09)
        spine.push([p[0] - sz * bow, p[1] + Math.sin(t * Math.PI) * H * 0.09, p[2] + cx * bow])
      }
      spine[N] = crown
      drawBraidedTrunk(spine, H * 0.088, H * 0.048, 4, 0.7 * (s ? -1 : 1), 0, 0.24, 0)
      // Mid-arch overhanging veil boughs
      const midPt = spine[Math.round(N * 0.68)]
      const outA = windA + (s === 0 ? Math.PI : 0) + rng.range(-0.5, 0.5)
      growWeepingBough(midPt, outDir3(outA, 0.78), H * rng.range(0.32, 0.44), H * 0.026, 0.16, 0, { droop: 1.6, nFil: 6, subFork: false })
    }
    const nCrown = Math.max(4, Math.min(7, Math.round(ctx.count(6) + 3)))
    for (let b = 0; b < nCrown; b++) {
      const a = windA + (b / nCrown) * TAU + rng.range(-0.25, 0.25)
      growWeepingBough(crown, outDir3(a, rng.range(0.5, 0.92)), H * rng.range(0.34, 0.52), H * 0.026, 0.24, 0, { droop: 1.8, nFil: 6, subFork: b < 3 })
    }
  } else if (plan === 'coastal') {
    // Windswept leaning cliffside willow: heavy exposed buttress + sprawl roots & sweeping leeward canopy!
    anchorFoot(ctx, m, H, 'buttress', { r: H * 0.13 })
    anchorFoot(ctx, m, H, 'sprawl', { r: H * 0.11 })
    const trunkL = H * rng.range(0.62, 0.74)
    const leanR = H * rng.range(0.28, 0.42)
    const N = ctx.k(16, 10)
    const spine = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const r = leanR * (t ** 1.15)
      const y = trunkL * Math.sin(t * Math.PI * 0.52)
      spine.push([Math.cos(windA) * r, y, Math.sin(windA) * r])
    }
    drawBraidedTrunk(spine, H * 0.11, H * 0.052, 5, 0.85, 0, 0.3, 0)
    // Staggered sweeping leeward boughs along upper half of leaning trunk
    const nBoughs = Math.max(5, Math.min(8, Math.round(ctx.count(7) + 4)))
    for (let b = 0; b < nBoughs; b++) {
      const tAttach = b < 2 ? mix(0.56, 0.78, b) : 1.0
      const idx = Math.round(tAttach * N)
      const pt = spine[idx]
      const spread = (b - (nBoughs - 1) * 0.5) * 0.42
      const a = windA + spread + rng.range(-0.18, 0.18)
      const elev = rng.range(0.65, 1.12)
      growWeepingBough(pt, outDir3(a, elev), H * rng.range(0.36, 0.56), H * 0.028, tAttach * 0.3, 0, { droop: rng.range(1.25, 1.85), nFil: 6, subFork: b < 3 })
    }
  } else {
    // 'bonsai': Mossy stone-root mound cradling 3 staggered asymmetric braided trunks!
    anchorFoot(ctx, m, H, 'mound', { r: H * 0.16, moss: true })
    const stems = [
      { ang: windA, off: H * 0.05, h: H * 0.62, lean: H * 0.18, r0: H * 0.088, boughs: 4 },
      { ang: windA + 2.25, off: H * 0.14, h: H * 0.44, lean: H * 0.24, r0: H * 0.064, boughs: 3 },
      { ang: windA - 2.1, off: H * 0.15, h: H * 0.32, lean: H * 0.22, r0: H * 0.052, boughs: 2 },
    ]
    for (let si = 0; si < stems.length; si++) {
      const st = stems[si]
      const N = ctx.k(12, 8)
      const spine = []
      const ox = Math.cos(st.ang) * st.off, oz = Math.sin(st.ang) * st.off
      for (let j = 0; j <= N; j++) {
        const t = j / N
        spine.push([ox + Math.cos(st.ang) * st.lean * t * t, t * st.h, oz + Math.sin(st.ang) * st.lean * t * t])
      }
      drawBraidedTrunk(spine, st.r0, st.r0 * 0.5, 4, 0.65 * (si % 2 ? -1 : 1), 0, 0.24, si * 0.17)
      const hub = spine[N]
      for (let b = 0; b < st.boughs; b++) {
        const a = st.ang + (b / st.boughs) * TAU + rng.range(-0.3, 0.3)
        growWeepingBough(hub, outDir3(a, rng.range(0.55, 1.0)), H * rng.range(0.24, 0.4) * mix(1, 0.72, si / 2), st.r0 * 0.34, 0.24, si * 0.17, {
          droop: rng.range(1.3, 1.85), nFil: 5, subFork: si === 0 && b < 2,
        })
      }
    }
  }
}

function buildWhipSpiral(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ fountain: 1, sentinel: 1, cascade: 1 }))
  anchorFoot(ctx, m, H, plan === 'cascade' ? 'mound' : 'corm', { r: H * 0.11, moss: plan === 'cascade' })

  // Sculpted curved basal fern-bracts framing the corkscrew coils (ZERO flat triangles!)
  const nBracts = ctx.k(8, 5)
  for (let i = 0; i < nBracts; i++) {
    const a = (i / nBracts) * TAU + rng.range(-0.15, 0.15)
    const dir = outDir3(a, rng.range(0.75, 1.15))
    const L = H * rng.range(0.22, 0.34)
    drawSculptedLeaf(ctx, m, [Math.cos(a) * H * 0.06, H * 0.03, Math.sin(a) * H * 0.06], dir, L, L * 0.32, 0.04, 0, {
      arch: 0.42, cup: 0.2, ph: i * 0.13, col0: pal.base, col1: pal.discAt(0.45), glowEdge: 0.25,
    })
  }

  const whipConfigs = plan === 'sentinel'
    ? [
        { a0: rng.range(0, TAU), h: H * 1.02, turns: rng.range(2.4, 3.0), coilR: H * 0.15, lean: 0.05, off: [0, 0, 0] },
        { a0: 1.8, h: H * 0.48, turns: 1.8, coilR: H * 0.09, lean: 0.22, off: [H * 0.18, 0, H * 0.08] },
        { a0: 4.1, h: H * 0.36, turns: 1.6, coilR: H * 0.08, lean: 0.28, off: [-H * 0.16, 0, -H * 0.1] },
      ]
    : plan === 'cascade'
      ? Array.from({ length: 4 }, (_, w) => {
          const a = (w / 4) * TAU + rng.range(-0.2, 0.2)
          return { a0: a, h: H * rng.range(0.62, 0.92), turns: rng.range(2.0, 2.6), coilR: H * rng.range(0.11, 0.15), lean: rng.range(0.32, 0.48), off: [Math.cos(a) * H * 0.16, 0, Math.sin(a) * H * 0.16] }
        })
      : Array.from({ length: rng.int(4, 5) }, (_, w) => {
          const a = (w / 4) * TAU + rng.range(-0.25, 0.25)
          return { a0: a, h: H * (w === 0 ? 1.0 : rng.range(0.58, 0.85)), turns: rng.range(2.2, 2.8), coilR: H * (w === 0 ? 0.13 : rng.range(0.08, 0.11)), lean: w === 0 ? 0.08 : rng.range(0.22, 0.36), off: w === 0 ? [0, 0, 0] : [Math.cos(a) * H * 0.18, 0, Math.sin(a) * H * 0.18] }
        })

  for (let w = 0; w < whipConfigs.length; w++) {
    const cfg = whipConfigs[w]
    const N = ctx.k(32, 18)
    const ph = w * 0.21
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const ang = cfg.a0 + t * cfg.turns * TAU
      const env = smooth(0, 0.12, t) * (1 - t * 0.72)
      const r = cfg.coilR * env
      const lx = Math.cos(cfg.a0) * cfg.h * cfg.lean * t * t
      const lz = Math.sin(cfg.a0) * cfg.h * cfg.lean * t * t
      pts.push([cfg.off[0] + lx + Math.cos(ang) * r, t * cfg.h, cfg.off[2] + lz + Math.sin(ang) * r])
    }
    stemTube(m, pts, {
      r0: H * 0.024, r1: H * 0.005, sides: ctx.sides(6), flex0: 0, flex1: 0.16, ph,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.stemAt(0.2), pal.discAt(0.65), t), p, t, 0.5 + 0.5 * t, 9)
        m.skin(0.35, 0.65, 0.12).ink(col, ao).glow(t > 0.72 ? pal.glow2 : null, smooth(0.72, 1, t) * 0.45 * lit)
      },
    })
    const fs = frames(pts)
    const nPin = ctx.k(20, 12)
    for (let k = 1; k < nPin; k++) {
      const idx = Math.min(N - 1, Math.max(2, Math.round(mix(0.14, 0.96, k / nPin) * N)))
      const t = idx / N
      const pt = pts[idx]
      const ang = cfg.a0 + t * cfg.turns * TAU
      const fl = fs[idx].t * 0.16
      const outD = norm([Math.cos(ang) * 0.98, 0.14, Math.sin(ang) * 0.98])
      const pLen = H * mix(0.068, 0.026, t)
      enterBody(m, pt, outD, fl, ph, 1)
      surface(m, 3, 4, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.72
        return [s * pLen * 0.34 * env, v * pLen, -v * v * pLen * 0.22 + (1 - s * s) * pLen * 0.05]
      }, {
        thin: true,
        paint: (u, v) => {
          const tipG = smooth(0.62, 1, v)
          m.flex(pLen * 0.08, smooth(0.35, 1, v) ** 1.6, ph)
            .skin(0.55, 0.8, 0.18)
            .ink(mixc(pal.discAt(0.35), pal.rim, v), 0.48 + 0.52 * v)
            .glow(tipG > 0.05 ? pal.glow : null, tipG * 0.65 * lit)
        },
      })
    }
    m.at()
  }
}

function buildWoodsprite(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ medusa: 1, twinbell: 1, lantern: 1 }))
  const hubY = H * 0.62
  const hub = [0, hubY, 0]
  const capR = H * (plan === 'lantern' ? 0.18 : 0.25)
  const capApexY = capR * (plan === 'lantern' ? 1.15 : 0.52)
  ctx.body = { c: [0, H * 0.55, 0], r: H * 0.46 }

  enterBody(m, hub, UP, 0.16, 0, 1)
  // Glowing opalescent inner pearl nucleus (focal glow!)
  turned(m, [0, -capR * 0.2, 0], UP, capR * 0.34, PROFILES.ball, {
    sides: ctx.sides(10),
    paint: v => m.flex(0).skin(0.9, 0.98, 0.5).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
  })

  // Crystal-clear blown-glass medusa bell (ZERO broad glow washout! Sharp dark-edged Fresnel glass!)
  const ribs = plan === 'lantern' ? 8 : 12
  surface(m, ctx.k(24, 14), ctx.k(12, 7), (u, v) => {
    const a = u * TAU
    const fluting = 1 + 0.09 * Math.cos(a * ribs) * smooth(0.25, 1, v)
    const r = plan === 'lantern'
      ? capR * Math.sin(v * Math.PI * 0.92) ** 0.85 * fluting
      : capR * Math.sin(v * Math.PI * 0.58) * fluting
    const y = plan === 'lantern'
      ? mix(capApexY, -capApexY * 0.68, v)
      : capApexY * Math.cos(v * Math.PI * 0.58)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, thin: true, glass: true,
    paint: (u, v) => {
      const canal = Math.pow(Math.abs(Math.cos(u * TAU * ribs * 0.5)), 16)
      const rim = smooth(0.86, 1, v)
      m.flex(0).skin(0.97, 0.98, 0.42)
        .ink(mixc(pal.base, pal.disc, 0.3 + 0.4 * v), 0.75 + 0.25 * v)
        .glow((canal > 0.25 || rim > 0.2) ? pal.glow : null, (canal * 0.35 + rim * 0.42) * lit)
    },
  })

  // Optional lower ruffled glass petticoat tier for twinbell plan
  if (plan === 'twinbell') {
    surface(m, ctx.k(20, 12), ctx.k(8, 5), (u, v) => {
      const a = u * TAU
      const r = capR * mix(0.45, 0.82, v) * (1 + 0.14 * Math.cos(a * 10) * v)
      const y = -capR * 0.18 - v * capR * 0.65
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true, glass: true,
      paint: (u, v) => {
        const rim = smooth(0.78, 1, v)
        m.flex(0).skin(0.96, 0.98, 0.45).ink(mixc(pal.base, pal.rim, 0.35 + 0.4 * v), 0.8).glow(rim > 0.1 ? pal.glow2 : null, rim * 0.45 * lit)
      },
    })
  }
  m.at()

  // Upper dandelion halo of fine radial silk-spikes (dim threads -> glowing pearl tips ONLY!)
  const apexPt = [0, hubY + (plan === 'lantern' ? capApexY * 0.85 : capApexY), 0]
  const nRays = ctx.k(plan === 'lantern' ? 26 : 20, 12)
  for (let i = 0; i < nRays; i++) {
    const a = i * GOLDEN
    const elev = plan === 'lantern'
      ? mix(-0.1, 1.35, (i + 0.5) / nRays)
      : mix(0.55, 1.44, Math.sqrt((i + 0.5) / nRays))
    const dir = norm([Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev)])
    const rLen = H * rng.range(0.18, 0.32)
    drawFilament(ctx, m, apexPt, dir, rLen, H * 0.0034, 0.16, 0, {
      droop: -0.05, curl: 0.08, swayAmp: H * 0.036, ph: i * 0.07, sides: 3, segs: 4,
      col0: pal.discAt(0.5), col1: pal.tip, glowCol: pal.glow, glowAmt: 0.85, bead: true, beadR: H * 0.0085,
    })
  }

  // Trailing billowing translucent silk ribbons below central core
  const lowerPt = [0, hubY - capR * (plan === 'lantern' ? 0.55 : 0.18), 0]
  const nRib = Math.max(7, Math.min(14, Math.round(ctx.count(11) + 5)))
  for (let i = 0; i < nRib; i++) {
    const a = (i / nRib) * TAU
    const rLen = H * rng.range(0.42, 0.68)
    const dir = norm([Math.cos(a) * 0.14, -0.99, Math.sin(a) * 0.14])
    const startPt = add(lowerPt, [Math.cos(a) * capR * 0.1, 0, Math.sin(a) * capR * 0.1])
    enterBody(m, startPt, dir, 0.16, 0, 1)
    const wMax = H * rng.range(0.015, 0.026)
    const ph = i / nRib
    surface(m, 3, ctx.k(10, 6), (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.55
      const wave = Math.sin(v * TAU * 1.4 + i) * H * 0.034 * v
      return [s * wMax * env + wave, v * rLen, Math.cos(v * TAU + i) * H * 0.022 * v]
    }, {
      thin: true,
      paint: (u, v) => {
        const edge = Math.abs(u - 0.5) * 2
        const tipG = smooth(0.65, 1, v) * 0.45 + smooth(0.8, 1, edge) * 0.25
        m.flex(H * 0.075, smooth(0.22, 1, v) ** 1.5, ph)
          .skin(0.78, 0.88, 0.45)
          .ink(mixc(pal.discAt(0.45), pal.tip, v * 0.65), 0.55 + 0.45 * v)
          .glow(tipG > 0.05 ? (i % 3 === 0 ? pal.glow2 : pal.glow) : null, tipG * lit)
      },
    })
  }
  m.at()
}

function buildShelfStair(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ spiral: 1, forked: 1, stump: 1 }))
  anchorFoot(ctx, m, H, plan === 'stump' ? 'mound' : 'buttress', { r: H * 0.14, moss: true })

  const leanA = rng.range(0, TAU)
  const hosts = []
  if (plan === 'spiral') {
    const N = ctx.k(18, 11)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const sw = Math.sin(t * Math.PI * 1.4) * H * 0.075 + t * t * H * 0.08
      pts.push([Math.cos(leanA) * sw, t * H * 0.94, Math.sin(leanA) * sw])
    }
    stemTube(m, pts, {
      r0: H * 0.12, r1: H * 0.044, sides: ctx.sides(10), flex0: 0, flex1: 0.2, ph: 0,
      section: (a, t) => 1 + 0.11 * Math.sin(a * 5 + t * 4),
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.12 + t * 0.38), p, t, 0.45 + 0.55 * t, 9)
        m.skin(0.2, 0.36, 0.06).ink(col, ao).glow()
      },
    })
    hosts.push({ pts, r0: H * 0.12, r1: H * 0.044, f0: 0, f1: 0.2 })
  } else if (plan === 'forked') {
    const G = new Grower(rng, ctx.g)
    const trunk = G.limb([0, 0, 0], outDir3(leanA, 0.16), H * 0.46, { r0: H * 0.125, r1: H * 0.078, steps: 9, wander: 0.32, tip: false })
    const forkNode = trunk.nodes[trunk.nodes.length - 1]
    const b1 = G.limb(forkNode.p, outDir3(leanA + 0.7, 0.52), H * 0.5, { r0: H * 0.074, r1: H * 0.032, steps: 9, wander: 0.35, from: forkNode, depth: 1 })
    const b2 = G.limb(forkNode.p, outDir3(leanA + Math.PI + 0.3, 0.62), H * 0.42, { r0: H * 0.064, r1: H * 0.028, steps: 8, wander: 0.38, from: forkNode, depth: 1 })
    const sk = G.done()
    for (const l of sk.limbs) {
      const dr = drawGrowerLimb(ctx, m, l, {
        sides: 9, dense: 2, flexScale: 0.22, section: (a, t) => 1 + 0.1 * Math.sin(a * 5 + t * 5),
        paint: (t, T, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.14 + T * 0.38), p, T, 0.45 + 0.55 * T, 9)
          m.skin(0.22, 0.38, 0.06).ink(col, ao).glow()
        },
      })
      hosts.push({ pts: dr.pts, r0: l.nodes[0].r, r1: l.nodes[l.nodes.length - 1].r, f0: l.nodes[0].flex * 0.22, f1: l.nodes[l.nodes.length - 1].flex * 0.22 })
    }
  } else {
    // 'stump': Wide fluted ancient gnarled stump
    const N = ctx.k(12, 8)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      pts.push([Math.cos(leanA) * H * 0.04 * t, t * H * 0.68, Math.sin(leanA) * H * 0.04 * t])
    }
    stemTube(m, pts, {
      r0: H * 0.2, r1: H * 0.125, sides: ctx.sides(12), flex0: 0, flex1: 0.12, ph: 0,
      section: (a, t) => 1 + 0.16 * Math.cos(a * 7 + t * 2),
      paint: (t, a, p) => {
        const rib = 0.5 + 0.5 * Math.cos(a * 7 + t * 2)
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.1 + t * 0.35), p, t, 0.4 + 0.6 * rib, 8)
        m.skin(0.2, 0.35, 0.05).ink(col, ao).glow()
      },
    })
    hosts.push({ pts, r0: H * 0.2, r1: H * 0.125, f0: 0, f1: 0.12 })
  }

  // Overlapping zoned scalloped shelf-conks (rich dark-to-teal concentric bands, glow STRICTLY on crisp margin & gill edges!)
  const nShelves = Math.max(9, Math.min(18, Math.round(ctx.count(15) + 7)))
  const aStart = rng.range(0, TAU)
  for (let i = 0; i < nShelves; i++) {
    const host = hosts[i % hosts.length]
    const frac = Math.floor(i / hosts.length) / Math.max(1, Math.ceil(nShelves / hosts.length) - 1)
    const t = mix(0.24, 0.94, frac)
    const pt = samplePath(host.pts, t)
    const a = aStart + i * (plan === 'stump' ? GOLDEN : 0.78)
    const fl = mix(host.f0, host.f1, t)
    const trR = mix(host.r0, host.r1, t)
    const attach = add(pt, [Math.cos(a) * trR * 0.75, 0, Math.sin(a) * trR * 0.75])
    const outD = norm([Math.cos(a), 0.1, Math.sin(a)])
    const shelfL = H * mix(0.29, 0.14, t * 0.75) * rng.range(0.75, 1.18)
    const shelfW = shelfL * rng.range(1.1, 1.45)
    const shelfThick = shelfL * 0.17

    enterBody(m, attach, outD, fl, 0, 1)
    const nu = ctx.k(12, 8), nv = ctx.k(7, 4)
    surface(m, nu, nv, (u, v) => {
      const ang = (u - 0.5) * Math.PI * 1.18
      const ruffle = 1 + 0.11 * Math.sin(u * Math.PI * 9 + i) * smooth(0.35, 1, v)
      const rad = v * shelfL * ruffle
      const x = Math.sin(ang) * rad * (shelfW / shelfL) * 0.56
      const y = Math.cos(ang) * rad
      const arch = Math.sin(v * Math.PI) * shelfThick * 0.7 + Math.sin(u * Math.PI * 7 + i) * shelfThick * 0.25 * v
      return [x, y, arch]
    }, {
      thin: true,
      paint: (u, v, p) => {
        const band = 0.5 + 0.5 * Math.sin(v * TAU * 4)
        const rim = smooth(0.82, 1, v)
        const baseC = mixc(mixc(pal.base, pal.discAt(0.25 + v * 0.55), 0.35 + 0.55 * band), pal.tip, rim * 0.65)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.45 + 0.55 * v, 10)
        m.flex(0).skin(0.45, 0.72, 0.22).ink(col, ao).glow(rim > 0.08 ? pal.glow2 : null, rim * 0.65 * lit)
      },
    })
    surface(m, nu, 4, (u, v) => {
      const ang = (u - 0.5) * Math.PI * 1.12
      const rad = v * shelfL * 0.96
      const gill = Math.abs(Math.sin(u * Math.PI * 14)) * shelfThick * 0.2 * v
      const x = Math.sin(ang) * rad * (shelfW / shelfL) * 0.54
      const y = Math.cos(ang) * rad
      const z = -shelfThick * (1 - v) * 0.95 - gill
      return [x, y, z]
    }, {
      thin: true,
      paint: (u, v) => {
        const gill = Math.pow(Math.abs(Math.sin(u * Math.PI * 14)), 4)
        m.flex(0).skin(0.75, 0.85, 0.25)
          .ink(mixc(pal.throat, pal.rim, v * 0.6), 0.45 + 0.55 * v)
          .glow(pal.glow, (0.25 + 0.55 * gill) * lit)
      },
    })
    m.at()
  }
}

function buildNectarChalice(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ royal: 1, cluster: 1, hanging: 1 }))
  anchorFoot(ctx, m, H, plan === 'hanging' ? 'sprawl' : 'corm', { r: H * 0.13 })

  // Sculpted ribbed guard leaves cupping the base
  const nLeaves = ctx.k(7, 5)
  for (let i = 0; i < nLeaves; i++) {
    const a = (i / nLeaves) * TAU + rng.range(-0.12, 0.12)
    const L = H * rng.range(0.3, 0.44)
    drawSculptedLeaf(ctx, m, [Math.cos(a) * H * 0.08, H * 0.02, Math.sin(a) * H * 0.08], outDir3(a, rng.range(0.75, 1.05)), L, L * 0.36, 0.05, 0, {
      arch: 0.42, cup: 0.22, ph: i * 0.15, col0: pal.leafAt(0.15), col1: pal.leafAt(0.65),
    })
  }

  /** Draw one sculpted fluted chalice pitcher (closed bud or open nectar chalice). */
  const drawChaliceVessel = (basePt, dir, cH, maxR, fl, ph, open = 1.0) => {
    const flutes = 10
    const nuC = ctx.k(24, 14), nvC = ctx.k(14, 8)
    const wallR = (a, v) => {
      const baseR = mix(maxR * 0.22, maxR, smooth(0, 0.92, v) ** 0.85) * (1 + 0.24 * Math.sin(v * Math.PI * 1.15))
      const lip = open > 0.5 ? smooth(0.8, 1, v) * maxR * 0.28 : -smooth(0.65, 1, v) * baseR * 0.72
      const flute = 1 + 0.14 * Math.cos(a * flutes) * smooth(0.15, 0.95, v)
      return Math.max(0.004, (baseR + lip) * flute)
    }
    enterBody(m, basePt, dir, fl, ph, 1)
    surface(m, nuC, nvC, (u, v) => {
      const a = u * TAU
      const rimWave = Math.sin(a * flutes * 0.5) * cH * 0.05 * smooth(0.72, 1, v) * open
      const r = wallR(a, v)
      return [Math.cos(a) * r, v * cH + rimWave, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const vein = Math.pow(Math.abs(Math.cos(u * TAU * flutes * 0.5)), 10)
        const rim = smooth(0.84, 1, v)
        const baseC = mixc(mixc(pal.base, pal.discAt(0.25 + v * 0.6), 0.35 + 0.65 * v), pal.tip, rim * 0.45)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.42 + 0.58 * v, 8)
        // Restrained glow on crisp meridian ribs & glowing nectar lip ONLY!
        const gAmt = (vein * 0.32 + rim * 0.52 * open) * lit
        m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.62, 0.86, 0.32).ink(col, ao).glow(gAmt > 0.03 ? (rim > 0.4 ? pal.glow2 : pal.glow) : null, gAmt)
      },
    })
    if (open > 0.6) {
      const poolV = Math.round(0.56 * nvC) / nvC
      const poolY = cH * poolV
      surface(m, nuC, 4, (u, v) => {
        const a = u * TAU
        const r = v * wallR(a, poolV)
        const ripple = Math.sin(v * TAU * 2) * cH * 0.01 * (1 - v)
        return [Math.cos(a) * r, poolY + ripple, Math.sin(a) * r]
      }, {
        loop: true, thin: true, glass: true,
        paint: (u, v, p) => m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.92, 0.98, 0.55)
          .ink(mixc(pal.disc, pal.glow2, 0.55), 0.85)
          .glow(pal.glow2, (0.45 + 0.45 * (1 - v)) * lit),
      })
      const nSpire = 5
      for (let i = 0; i < nSpire; i++) {
        const a = (i / nSpire) * TAU
        const rr = maxR * (i === 0 ? 0 : 0.28)
        const topY = cH * (i === 0 ? 0.86 : 0.68)
        const pts = [[0, cH * 0.08, 0], [Math.cos(a) * rr * 0.5, poolY * 0.65, Math.sin(a) * rr * 0.5], [Math.cos(a) * rr, topY, Math.sin(a) * rr]]
        tube(m, pts, {
          sides: 4, keepRoot: true, cap: 'round', radius: t => maxR * mix(0.04, 0.018, t),
          paint: t => m.flex(0).skin(0.75, 0.9, 0.3).ink(pal.tip).glow(pal.glow2, (0.35 + 0.55 * t) * lit),
        })
        turned(m, lerp(pts[1], pts[2], 0.96), UP, maxR * (i === 0 ? 0.13 : 0.085), PROFILES.drop, {
          sides: 6, paint: () => m.flex(0).skin(0.92, 1, 0.5).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
        })
      }
    }
    m.at()
  }

  if (plan === 'royal') {
    const leanA = rng.range(0, TAU)
    const neckH = H * 0.24
    const pts = [[0, 0, 0], [Math.cos(leanA) * H * 0.04, neckH * 0.5, Math.sin(leanA) * H * 0.04], [Math.cos(leanA) * H * 0.03, neckH, Math.sin(leanA) * H * 0.03]]
    stemTube(m, pts, {
      r0: H * 0.105, r1: H * 0.072, sides: ctx.sides(12), flex0: 0, flex1: 0.14, ph: 0,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + t * 0.4), p, t, 0.55 + 0.45 * t, 9)
        m.skin(0.32, 0.58, 0.12).ink(col, ao).glow()
      },
    })
    drawChaliceVessel(pts[2], norm([Math.cos(leanA) * 0.08, 1, Math.sin(leanA) * 0.08]), H * 0.76, H * 0.35, 0.14, 0, 1.0)
  } else if (plan === 'cluster') {
    const vessels = [
      { a: rng.range(0, TAU), h: H * 0.72, r: H * 0.28, neck: H * 0.24, tilt: 0.12, open: 1.0 },
      { a: 2.1, h: H * 0.52, r: H * 0.2, neck: H * 0.2, tilt: 0.36, open: 0.9 },
      { a: 4.3, h: H * 0.38, r: H * 0.14, neck: H * 0.16, tilt: 0.44, open: 0.28 },
    ]
    for (let i = 0; i < vessels.length; i++) {
      const v = vessels[i]
      const base = [Math.cos(v.a) * (i ? H * 0.1 : 0), 0, Math.sin(v.a) * (i ? H * 0.1 : 0)]
      const top = add(base, [Math.cos(v.a) * v.neck * v.tilt, v.neck, Math.sin(v.a) * v.neck * v.tilt])
      stemTube(m, [base, lerp(base, top, 0.5), top], {
        r0: v.r * 0.32, r1: v.r * 0.24, sides: ctx.sides(8), flex0: 0, flex1: 0.14, ph: i * 0.2,
        paint: (t, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.2 + t * 0.4), p, t, 0.55 + 0.45 * t, 9)
          m.skin(0.32, 0.58, 0.12).ink(col, ao).glow()
        },
      })
      drawChaliceVessel(top, outDir3(v.a, v.tilt * 0.7), v.h, v.r, 0.14, i * 0.2, v.open)
    }
  } else {
    // 'hanging': Sinuous crane-neck stalk suspending a dramatic angled trumpet-chalice!
    const G = new Grower(rng, ctx.g)
    const a = rng.range(0, TAU)
    const side = [-Math.sin(a), 0, Math.cos(a)]
    const limb = G.limb([0, 0, 0], outDir3(a, 0.25), H * 1.12, {
      r0: H * 0.068, r1: H * 0.032, steps: 14, wander: 0.25, bend: [side, -1.75],
    })
    const sk = G.done()
    const dr = drawGrowerLimb(ctx, m, sk.limbs[0], {
      sides: 9, dense: 2, flexScale: 0.26,
      paint: (t, T, ang, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + T * 0.45), p, T, 0.55 + 0.45 * T, 9)
        m.skin(0.3, 0.55, 0.12).ink(col, ao).glow()
      },
    })
    const tip = dr.atIdx(dr.pts.length - 1)
    const hangDir = norm([Math.cos(a) * 0.48, -0.88, Math.sin(a) * 0.48])
    drawChaliceVessel(tip.p, hangDir, H * 0.48, H * 0.25, tip.flex, tip.ph, 1.0)
  }
}

function buildVenomQuill(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ urchin: 1, column: 1, cluster: 1 }))
  anchorFoot(ctx, m, H, plan === 'column' ? 'rock' : 'holdfast', { r: H * 0.14 })

  const drawBulbUnit = (origin, dir, bulbR, bulbH, nQuills, ph) => {
    const nu = ctx.k(20, 12), nv = ctx.k(12, 7)
    const flutes = plan === 'column' ? 12 : 10
    const f = frame(origin, dir)
    const localPos = (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI
      const ribs = 1 + 0.14 * Math.cos(a * flutes) * Math.sin(phi)
      const prof = plan === 'column'
        ? Math.sin(phi) ** 0.45 * mix(0.85, 0.96, v)
        : Math.sin(phi) ** 0.78 * mix(0.74, 1.06, Math.sin(v * Math.PI * 0.85))
      const r = bulbR * prof * ribs
      const y = (1 - Math.cos(phi)) * 0.5 * bulbH
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }
    const worldPos = (u, v) => {
      const lp = localPos(u, v)
      return add(f.o, add(mul(f.x, lp[0]), add(mul(f.y, lp[1]), mul(f.z, lp[2]))))
    }

    enterBody(m, origin, dir, 0.1, ph, 1)
    // Solid richly textured dark-ribbed hide (NO neon white-out!) with luminous crevices!
    surface(m, nu, nv, localPos, {
      loop: true,
      paint: (u, v, p) => {
        const groove = Math.pow(Math.max(0, -Math.cos(u * TAU * flutes)), 6)
        const baseC = mixc(pal.base, pal.discAt(0.25 + v * 0.45), 0.35 + 0.55 * v)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.38 + 0.62 * (1 - groove * 0.55), 9)
        m.root(p, UP, false).bind(0.1, ph).flex(0).skin(0.38, 0.72, 0.25).ink(col, ao).glow(groove > 0.35 ? pal.glow : null, groove * 0.45 * lit)
      },
    })
    m.at()

    // Faceted iridescent glass venom quills snapped EXACTLY to real bulb grid vertices (glow STRICTLY on venom drop tip!)
    for (let i = 0; i < nQuills; i++) {
      const u = Math.round(((i * GOLDEN) % TAU) / TAU * nu) / nu
      const vRaw = mix(0.26, 0.92, (i + 0.5) / nQuills)
      const v = Math.round(vRaw * nv) / nv
      const attach = worldPos(u, v)
      const a = u * TAU
      const phi = v * Math.PI
      const localDir = norm([Math.cos(a) * Math.sin(phi), Math.max(0.18, -Math.cos(phi) * 0.82 + 0.36), Math.sin(a) * Math.sin(phi)])
      const wDir = norm(add(mul(f.x, localDir[0]), add(mul(f.y, localDir[1]), mul(f.z, localDir[2]))))
      const qLen = H * rng.range(0.28, 0.48) * mix(0.75, 1.15, v) * (bulbR / (H * 0.3))
      const qRad = H * rng.range(0.013, 0.021)
      enterBody(m, attach, wDir, 0.1, ph, 1)
      const col = prismCol(i / nQuills + 0.35, 0.75)
      tube(m, [[0, 0, 0], [0, qLen * 0.7, 0], [0, qLen, 0]], {
        sides: 5, facets: 5, keepRoot: true, cap: 'point', thin: true,
        radius: t => qRad * (1 - t * 0.92),
        paint: t => {
          const tipG = smooth(0.75, 1, t)
          m.flex(qLen * 0.04, smooth(0.3, 1, t) ** 1.5, (ph + i * 0.07) % 1)
            .skin(0.78, 0.96, 0.85)
            .ink(mixc(pal.base, col, 0.35 + 0.65 * t), 0.5 + 0.5 * t)
            .glow(tipG > 0.05 ? pal.glow2 : null, tipG * 0.65 * lit)
        },
      })
      turned(m, [0, qLen * 0.93, 0], UP, qRad * 1.4, PROFILES.drop, {
        sides: 4,
        paint: () => m.flex(qLen * 0.04, 1, (ph + i * 0.07) % 1).skin(0.9, 1, 0.45).ink(pal.glow2).glow(pal.glow2, 0.95 * lit),
      })
    }
    m.at()
  }

  if (plan === 'urchin') {
    drawBulbUnit([0, 0, 0], UP, H * 0.33, H * 0.52, Math.max(18, Math.min(32, Math.round(ctx.count(26) + 14))), 0)
  } else if (plan === 'column') {
    drawBulbUnit([0, 0, 0], norm([rng.range(-0.08, 0.08), 1, rng.range(-0.08, 0.08)]), H * 0.22, H * 0.82, Math.max(18, Math.min(28, Math.round(ctx.count(24) + 12))), 0)
    const a = rng.range(0, TAU)
    drawBulbUnit([Math.cos(a) * H * 0.16, 0, Math.sin(a) * H * 0.16], outDir3(a, 0.38), H * 0.13, H * 0.32, Math.max(8, Math.round(ctx.count(10) + 5)), 0.25)
  } else {
    drawBulbUnit([0, 0, 0], norm([0.06, 1, 0]), H * 0.26, H * 0.52, Math.max(14, Math.round(ctx.count(18) + 10)), 0)
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI + rng.range(-0.3, 0.3)
      drawBulbUnit([Math.cos(a) * H * 0.32, 0, Math.sin(a) * H * 0.32], outDir3(a, rng.range(0.32, 0.48)), H * 0.16, H * 0.34, Math.max(8, Math.round(ctx.count(10) + 5)), 0)
    }
  }
}

function buildBioWheel(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ pagoda: 1, tilted: 1, candelabra: 1 }))
  anchorFoot(ctx, m, H, plan === 'candelabra' ? 'buttress' : 'sprawl', { r: H * 0.11 })

  const drawWheel = (hub, hubDir, R, vanes, fl, ph, ti) => {
    const hf = frame(hub, hubDir)
    enterBody(m, hub, hubDir, fl, ph, 1)
    // Sculpted dark-ringed hub with glowing central axle pearl
    turned(m, [0, -R * 0.06, 0], UP, R * 0.18, [[0, 0], [1, 0.32], [0.92, 0.72], [0, 1.05]], {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.42, 0.78, 0.35).ink(mixc(pal.base, pal.tip, v * 0.8), 0.5 + 0.5 * v).glow(v > 0.65 ? pal.glow2 : null, smooth(0.65, 1, v) * 0.75 * lit),
    })
    // Crisp dark metallic-organic outer rim ring with subtle iridescent highlight
    const nRim = ctx.k(28, 16)
    const rimPts = []
    for (let i = 0; i <= nRim; i++) {
      const a = (i / nRim) * TAU
      rimPts.push([Math.cos(a) * R * 0.94, Math.sin(a * 3) * R * 0.025, Math.sin(a) * R * 0.94])
    }
    tube(m, rimPts, {
      sides: 4, keepRoot: true, cap: 'none', radius: () => R * 0.024,
      paint: (u, a, p) => m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.55, 0.9, 0.72).ink(mixc(pal.base, prismCol(u + ti * 0.3, 0.8), 0.65), 0.75).glow(pal.glow, 0.25 * lit),
    })
    for (let i = 0; i < vanes; i++) {
      const a = (i / vanes) * TAU + ti * 0.4
      const vDir = norm(add(mul(hf.x, Math.cos(a)), mul(hf.z, Math.sin(a))))
      const vCol = prismCol(i / vanes + ti * 0.25, 0.78)
      enterBody(m, hub, vDir, fl, ph, 1)
      // Solid structural spoke rib
      tube(m, [[0, 0, 0], [0, R * 0.94, 0]], {
        sides: 4, keepRoot: true, cap: 'round', radius: t => R * mix(0.024, 0.012, t),
        paint: (t, ang, p) => m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.32, 0.65, 0.2).ink(mixc(pal.base, pal.stemAt(0.5), t), 0.6 + 0.4 * t).glow(),
      })
      // Thin iridescent translucent frond vane (0 broad washout glow — glow ONLY on fine outer lip!)
      surface(m, 3, 5, (u, v) => {
        const s = (u - 0.5) * 2
        const fanW = mix(R * 0.025, R * (TAU / vanes) * 0.48, v ** 0.85)
        const pitch = s * fanW * 0.26
        return [s * fanW, v * R * 0.96, pitch + Math.sin(v * Math.PI) * R * 0.035]
      }, {
        thin: true,
        paint: (u, v, p) => {
          const edge = smooth(0.8, 1, v)
          m.root(p, UP, false).bind(fl, ph).flex(0)
            .skin(0.68, 0.88, 0.82)
            .ink(mixc(mixc(pal.base, vCol, 0.55 + 0.45 * v), pal.tip, edge * 0.4), 0.48 + 0.52 * v)
            .glow(edge > 0.08 ? pal.glow2 : null, edge * 0.58 * lit)
        },
      })
    }
    m.at()
  }

  const leanA = rng.range(0, TAU)
  if (plan === 'pagoda') {
    const N = ctx.k(14, 9)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const off = Math.sin(t * Math.PI * 0.9) * H * 0.1
      pts.push([Math.cos(leanA) * off, t * H * 0.94, Math.sin(leanA) * off])
    }
    stemTube(m, pts, {
      r0: H * 0.04, r1: H * 0.016, sides: ctx.sides(8), flex0: 0, flex1: 0.34, ph: 0,
      paint: (t, a, p) => {
        const band = Math.pow(Math.abs(Math.sin(t * TAU * 6)), 10)
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.2 + t * 0.5), p, t, 0.55 + 0.45 * t, 9)
        m.skin(0.34, 0.62, 0.18).ink(col, ao).glow(band > 0.25 ? pal.glow : null, band * 0.35 * lit)
      },
    })
    const tiers = [
      { t: 0.97, R: H * 0.42, vanes: 14, tilt: 0.08 },
      { t: 0.72, R: H * 0.3, vanes: 12, tilt: 0.12 },
      { t: 0.48, R: H * 0.21, vanes: 10, tilt: 0.15 },
    ]
    tiers.forEach((tr, ti) => drawWheel(samplePath(pts, tr.t), norm([Math.cos(leanA) * tr.tilt, 1, Math.sin(leanA) * tr.tilt]), tr.R, tr.vanes, tr.t * 0.34, 0, ti))
  } else if (plan === 'tilted') {
    const G = new Grower(rng, ctx.g)
    const limb = G.limb([0, 0, 0], outDir3(leanA, 0.48), H * 1.02, { r0: H * 0.046, r1: H * 0.018, steps: 12, wander: 0.28, rise: -0.22 })
    const sk = G.done()
    const dr = drawGrowerLimb(ctx, m, sk.limbs[0], {
      sides: 8, dense: 2, flexScale: 0.34,
      paint: (t, T, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + T * 0.5), p, T, 0.5 + 0.5 * T, 9)
        m.skin(0.32, 0.58, 0.18).ink(col, ao).glow()
      },
    })
    const q1 = dr.atIdx(dr.pts.length - 1), q2 = dr.atIdx(Math.round(dr.pts.length * 0.62))
    drawWheel(q1.p, outDir3(leanA, 0.45), H * 0.44, 15, q1.flex, q1.ph, 0)
    drawWheel(q2.p, outDir3(leanA + 0.5, 0.35), H * 0.31, 12, q2.flex, q2.ph, 1)
  } else {
    const G = new Grower(rng, ctx.g)
    const trunk = G.limb([0, 0, 0], outDir3(leanA, 0.14), H * 0.46, { r0: H * 0.052, r1: H * 0.034, steps: 8, wander: 0.24, tip: false })
    const f = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < 3; i++) {
      const a = leanA + (i / 3) * TAU + rng.range(-0.2, 0.2)
      G.limb(f.p, outDir3(a, rng.range(0.5, 0.85)), H * rng.range(0.38, 0.52), { r0: f.r * 0.72, r1: H * 0.015, steps: 8, wander: 0.26, rise: 0.35, from: f, depth: 1 })
    }
    const sk = G.done()
    for (let li = 0; li < sk.limbs.length; li++) {
      const dr = drawGrowerLimb(ctx, m, sk.limbs[li], {
        sides: 8, dense: 2, flexScale: 0.32,
        paint: (t, T, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + T * 0.5), p, T, 0.55 + 0.45 * T, 9)
          m.skin(0.32, 0.6, 0.18).ink(col, ao).glow()
        },
      })
      if (li > 0) {
        const tip = dr.atIdx(dr.pts.length - 1)
        drawWheel(tip.p, norm([tip.p[0] * 0.4, 1, tip.p[2] * 0.4]), H * rng.range(0.24, 0.33), 12, tip.flex, tip.ph, li)
      }
    }
  }
}

// ============================================================================
// ARCHETYPE 2: SYMBIOTIC BIOME / SCAVENGERS REIGN-INSPIRED (4 families)
// ============================================================================

function buildWallLung(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ colony: 1, arch: 1, tower: 1 }))
  anchorFoot(ctx, m, H, plan === 'tower' ? 'sprawl' : 'holdfast', { r: H * 0.15 })

  /** Draw one anatomical ribbed breathing lung-sac with dark recessed gill-slits (glow STRICTLY inside slits!). */
  const drawLungSac = (attach, dir, sacH, sacR, fl, ph) => {
    enterBody(m, attach, dir, fl, ph, 1)
    surface(m, ctx.k(20, 12), ctx.k(14, 8), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const belly = Math.sin(phi) ** 0.72 * mix(0.6, 1.16, smooth(0.15, 0.65, v))
      const gillSlits = 1 - 0.16 * Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 8) * smooth(0.2, 0.85, v)
      const vRibs = 1 + 0.08 * Math.cos(ang * 8) * Math.sin(phi)
      const r = sacR * belly * gillSlits * vRibs
      const y = (1 - Math.cos(phi)) * 0.5 * sacH
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const slit = Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 10) * smooth(0.2, 0.85, v)
        const baseC = mixc(pal.base, pal.discAt(0.25 + v * 0.5), 0.35 + 0.55 * v)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.42 + 0.58 * (1 - slit * 0.45), 9)
        m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.55, 0.78, 0.16).ink(col, ao).glow(slit > 0.2 ? pal.glow2 : null, slit * 0.82 * lit)
      },
    })
    m.at()
  }

  if (plan === 'colony') {
    const cushionR = H * 0.3, cushionH = H * 0.16
    enterBody(m, [0, 0, 0], UP, 0.05, 0, 1)
    turned(m, [0, 0, 0], UP, 1, [[0, 0], [cushionR, cushionH * 0.25], [cushionR * 0.92, cushionH * 0.72], [cushionR * 0.55, cushionH], [0, cushionH * 1.05]], {
      sides: ctx.sides(12),
      paint: (v, a, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stem, v), p, v, 0.45 + 0.55 * v, 9)
        m.flex(0).skin(0.45, 0.68, 0.12).ink(col, ao).glow()
      },
    })
    m.at()
    const sacs = rng.int(5, 7)
    for (let i = 0; i < sacs; i++) {
      const isMain = i === 0
      const a = i * GOLDEN + rng.range(-0.18, 0.18)
      const distR = isMain ? 0 : H * rng.range(0.14, 0.24)
      const attach = [Math.cos(a) * distR, cushionH * 0.45, Math.sin(a) * distR]
      const tilt = isMain ? 0.08 : rng.range(0.32, 0.64)
      const sacH = H * (isMain ? 0.86 : rng.range(0.42, 0.72))
      drawLungSac(attach, outDir3(a, tilt), sacH, sacH * rng.range(0.3, 0.4), 0.1, i * 0.16)
    }
  } else if (plan === 'arch') {
    // Central ribbed trachea chimney flanked by paired towering breathing lung-lobes!
    const N = ctx.k(12, 8)
    const pts = Array.from({ length: N + 1 }, (_, j) => { const t = j / N; return [Math.sin(t * 2.5) * H * 0.04, t * H * 0.92, 0] })
    stemTube(m, pts, {
      radius: t => H * mix(0.1, 0.055, t) * (1 + 0.14 * Math.sin(t * TAU * 8)),
      sides: ctx.sides(10), flex0: 0, flex1: 0.2, ph: 0,
      paint: (t, a, p) => {
        const ring = Math.pow(Math.abs(Math.sin(t * TAU * 8)), 8)
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + t * 0.5), p, t, 0.45 + 0.55 * t, 9)
        m.skin(0.42, 0.72, 0.14).ink(col, ao).glow(ring > 0.35 ? pal.glow : null, ring * 0.32 * lit)
      },
    })
    for (const side of [-1, 1]) {
      const pLo = samplePath(pts, 0.22), pHi = samplePath(pts, 0.52)
      drawLungSac(pLo, norm([side * 0.48, 0.88, 0.08 * side]), H * 0.72, H * 0.24, 0.22 * 0.2, 0)
      drawLungSac(pHi, norm([side * 0.65, 0.75, -0.15]), H * 0.45, H * 0.16, 0.52 * 0.2, 0)
    }
  } else {
    // 'tower': Sinuous muscular trachea stalk with alternating cantilevered air-sacs
    const a0 = rng.range(0, TAU)
    const N = ctx.k(16, 10)
    const pts = Array.from({ length: N + 1 }, (_, j) => {
      const t = j / N
      return [Math.cos(a0 + t * 2) * H * 0.08 * Math.sin(t * Math.PI), t * H * 0.88, Math.sin(a0 + t * 2) * H * 0.08 * Math.sin(t * Math.PI)]
    })
    stemTube(m, pts, {
      r0: H * 0.085, r1: H * 0.042, sides: ctx.sides(10), flex0: 0, flex1: 0.22, ph: 0,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.15 + t * 0.5), p, t, 0.45 + 0.55 * t, 9)
        m.skin(0.42, 0.7, 0.12).ink(col, ao).glow()
      },
    })
    for (let i = 0; i < 5; i++) {
      const t = mix(0.24, 0.94, i / 4)
      const pt = samplePath(pts, t)
      const a = a0 + i * GOLDEN
      drawLungSac(pt, outDir3(a, i === 4 ? 0.14 : rng.range(0.65, 1.0)), H * mix(0.48, 0.32, i / 4), H * mix(0.17, 0.12, i / 4), t * 0.22, 0)
    }
  }
}

/**
 * HERO OVERHAUL: `sfpuppetorchid` (Glassmarionette)
 * Crisp ultra-clear blown-glass terrarium bulb (ZERO outer white-out glow!) framed by dark-veined
 * meridian ribs + reflexed sepals, showcasing an unmistakable vivid sculpted multi-petaled orchid dancer inside!
 * 3 distinct seed plans: solitary glass lantern, branching 3-4 bulb chandelier, clustered forest-floor bulbs!
 */
function buildPuppetOrchid(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ solitary: 1.1, chandelier: 1.1, cluster: 1.0 }))
  anchorFoot(ctx, m, H, plan === 'cluster' ? 'mound' : 'corm', { r: H * 0.11, moss: plan === 'cluster' })

  // Basal sculpted orchid leaves gracefully fanning low around the corm (clear of elevated pods!)
  const nLeaves = plan === 'cluster' ? 6 : 5
  for (let i = 0; i < nLeaves; i++) {
    const a = (i / nLeaves) * TAU + rng.range(-0.18, 0.18)
    const L = H * rng.range(0.18, 0.26)
    drawSculptedLeaf(ctx, m, [Math.cos(a) * H * 0.055, H * 0.025, Math.sin(a) * H * 0.055], outDir3(a, rng.range(1.05, 1.25)), L, L * 0.32, 0.02, 0, {
      arch: 0.55, cup: 0.2, sway: 0.04, ph: i * 0.14, col0: pal.leafAt(0.15), col1: pal.leafAt(0.62),
    })
  }

  /** Draw one crystal-clear veined glass terrarium bulb containing a vivid sculpted dancing orchid puppet! */
  const drawTerrariumPod = (attachPt, dir, bulbR, bulbH, bindFlex, ph, { bud = false, dancerPose = 0 } = {}) => {
    enterBody(m, attachPt, dir, bindFlex, ph, 1)

    // 1. Sculpted dark-emerald calyx cup + 5 gracefully reflexed sepals hugging the bulb base
    turned(m, [0, -bulbR * 0.12, 0], UP, bulbR * 0.36, [[0, 0], [0.95, 0.25], [1, 0.58], [0.55, 0.8], [0, 0.72]], {
      sides: ctx.sides(8),
      paint: (v, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.leafAt(0.2 + v * 0.35), p, v, 0.5 + 0.5 * v, 10)
        m.flex(0).skin(0.32, 0.58, 0.12).ink(col, ao).glow()
      },
    })
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + dancerPose
      const ca = Math.cos(a), sa = Math.sin(a)
      const pY = norm([ca * 0.84, 0.54, sa * 0.84])
      const pX = [-sa, 0, ca]
      const pZ = cross(pX, pY)
      surface(m, 3, 5, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.02)) ** 0.68
        const lx = s * bulbR * 0.34 * env, ly = v * bulbR * 1.02, lz = -v * v * bulbR * 0.42 + (1 - s * s) * bulbR * 0.08
        return [pX[0] * lx + pY[0] * ly + pZ[0] * lz, pX[1] * lx + pY[1] * ly + pZ[1] * lz, pX[2] * lx + pY[2] * ly + pZ[2] * lz]
      }, {
        thin: true,
        paint: (u, v) => m.flex(0).skin(0.38, 0.62, 0.15).ink(mixc(pal.base, pal.leafAt(0.45), 0.35 + 0.65 * v), 0.45 + 0.55 * v).glow(),
      })
    }

    // 2. Sculpted dark veined meridian cage-ribs framing the blown glass (makes silhouette unmistakable!)
    const nRibs = 6
    for (let i = 0; i < nRibs; i++) {
      const a = (i / nRibs) * TAU
      const rPts = []
      const N = ctx.k(14, 8)
      for (let j = 0; j <= N; j++) {
        const v = j / N
        const phi = v * Math.PI
        const r = bulbR * Math.sin(phi) ** 0.86 * (1 + 0.03 * Math.cos(a * nRibs))
        const y = (1 - Math.cos(phi)) * 0.5 * bulbH
        rPts.push([Math.cos(a) * r, y, Math.sin(a) * r])
      }
      tube(m, rPts, {
        sides: 4, keepRoot: true, cap: 'none',
        radius: t => bulbR * mix(0.036, 0.018, Math.sin(t * Math.PI) * 0.5 + 0.5 * t),
        paint: t => m.flex(0).skin(0.28, 0.72, 0.25).ink(mixc(pal.base, pal.stemAt(0.4), 0.4 + 0.4 * t), 0.5 + 0.5 * t).glow(),
      })
    }
    // Delicate dark finial crown bud at top of glass bulb
    turned(m, [0, bulbH * 0.96, 0], UP, bulbR * 0.14, [[0, 0], [0.9, 0.22], [0.55, 0.75], [0, 1.35]], {
      sides: 6, paint: v => m.flex(0).skin(0.35, 0.75, 0.2).ink(mixc(pal.base, pal.stemAt(0.5), v), 0.6 + 0.4 * v).glow(),
    })

    // 3. ULTRA-CLEAR blown glass dome: soft=0.98, glow=0 -> ~90% crystal transparent center, crisp Fresnel rim!
    surface(m, ctx.k(24, 14), ctx.k(14, 8), (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI
      const r = bulbR * Math.sin(phi) ** 0.86 * (1 + 0.025 * Math.cos(a * nRibs) * Math.sin(phi))
      const y = (1 - Math.cos(phi)) * 0.5 * bulbH
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        m.flex(0).skin(0.98, 0.98, 0.35).ink(mixc(pal.base, pal.disc, 0.22), 0.75).glow()
      },
    })

    // 4. VIVID SCULPTED GLOWING ORCHID-DANCER PUPPET standing unmistakably inside the clear glass!
    const pH = bulbH * (bud ? 0.56 : 0.74)
    const dancerC = mixc(pal.discAt(0.65), pal.glow2, 0.42)
    const swayA = dancerPose
    const torsoPts = [
      [0, 0, 0],
      [Math.cos(swayA) * bulbR * 0.08, pH * 0.32, Math.sin(swayA) * bulbR * 0.08],
      [-Math.cos(swayA) * bulbR * 0.06, pH * 0.64, -Math.sin(swayA) * bulbR * 0.06],
      [Math.cos(swayA) * bulbR * 0.04, pH * 0.84, Math.sin(swayA) * bulbR * 0.04],
    ]
    tube(m, torsoPts, {
      sides: 6, keepRoot: true, cap: 'round',
      radius: t => bulbR * mix(0.095, 0.055, t) * (1 + 0.35 * Math.sin(t * Math.PI)),
      paint: t => m.flex(bulbR * 0.04, t, ph).skin(0.68, 0.88, 0.25).ink(mixc(pal.throat, dancerC, t), 0.65 + 0.35 * t).glow(pal.glow, (0.35 + 0.4 * t) * lit),
    })

    // Sculpted orchid head + curled golden crown petals
    const headPt = torsoPts[3]
    turned(m, headPt, UP, bulbR * 0.145, PROFILES.ball, {
      sides: 7,
      paint: v => m.flex(bulbR * 0.04, 0.9, ph).skin(0.85, 0.96, 0.35).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    for (let c = 0; c < 3; c++) {
      const ca = swayA + (c / 3) * TAU
      const tip = add(headPt, [Math.cos(ca) * bulbR * 0.22, bulbR * 0.24, Math.sin(ca) * bulbR * 0.22])
      tube(m, [headPt, lerp(headPt, tip, 0.55), tip], {
        sides: 3, keepRoot: true, cap: 'point', radius: t => bulbR * mix(0.032, 0.008, t),
        paint: t => m.flex(bulbR * 0.05, 0.95, ph).skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * t) * lit),
      })
    }

    // Graceful raised dancer arms arching upward & outward with luminous fingertip droplets
    const shPt = torsoPts[2]
    const nArms = bud ? 2 : 4
    for (let i = 0; i < nArms; i++) {
      const a = swayA + (i / nArms) * TAU + 0.35
      const lift = i % 2 === 0 ? 0.34 : 0.1
      const reach = bulbR * (bud ? 0.34 : 0.56)
      const armEnd = [shPt[0] + Math.cos(a) * reach, shPt[1] + bulbR * lift, shPt[2] + Math.sin(a) * reach]
      const elbow = lerp(shPt, armEnd, 0.52)
      elbow[1] += bulbR * (i % 2 === 0 ? 0.18 : -0.1)
      tube(m, [shPt, elbow, armEnd], {
        sides: 4, keepRoot: true, cap: 'round', radius: t => bulbR * mix(0.042, 0.016, t),
        paint: t => m.flex(bulbR * 0.05, mix(0.64, 1, t), ph).skin(0.75, 0.9, 0.25).ink(mixc(dancerC, pal.tip, t)).glow(pal.glow, (0.42 + 0.45 * t) * lit),
      })
      turned(m, armEnd, UP, bulbR * 0.062, PROFILES.drop, {
        sides: 5,
        paint: () => m.flex(bulbR * 0.05, 1, ph).skin(0.92, 1, 0.4).ink(pal.tip).glow(pal.glow2, 0.95 * lit),
      })
    }

    // Multi-petaled vivid orchid dancer tutu + spotted labellum lip!
    const waistPt = lerp(torsoPts[1], torsoPts[2], 0.62)
    const nPet = bud ? 4 : 6
    for (let i = 0; i < nPet; i++) {
      const a = swayA + (i / nPet) * TAU
      const ca = Math.cos(a), sa = Math.sin(a)
      const isLip = i === 0
      const pY = norm([ca * (bud ? 0.45 : 0.86), bud ? 0.65 : (isLip ? -0.52 : -0.22), sa * (bud ? 0.45 : 0.86)])
      const pX = [-sa, 0, ca]
      const pZ = cross(pX, pY)
      const pL = bulbR * (isLip ? 0.58 : 0.48) * (bud ? 0.72 : 1)
      surface(m, 4, 5, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.56
        const ruffle = isLip ? Math.sin(u * Math.PI * 5) * pL * 0.08 * v : 0
        const lx = s * (isLip ? 0.56 : 0.44) * pL * env
        const ly = v * pL
        const lz = -v * v * 0.24 * pL + (1 - s * s) * 0.12 * pL + ruffle
        return [
          waistPt[0] + pX[0] * lx + pY[0] * ly + pZ[0] * lz,
          waistPt[1] + pX[1] * lx + pY[1] * ly + pZ[1] * lz,
          waistPt[2] + pX[2] * lx + pY[2] * ly + pZ[2] * lz,
        ]
      }, {
        thin: true,
        paint: (u, v) => {
          const spot = isLip ? smooth(0.4, 0.9, Math.sin(u * 18) * Math.sin(v * 14)) : 0
          const col = mixc(mixc(pal.throat, dancerC, 0.35 + 0.65 * v), pal.tip, smooth(0.65, 1, v) * 0.55 + spot * 0.45)
          m.flex(bulbR * 0.04, mix(0.55, 0.92, v), ph)
            .skin(0.76, 0.9, 0.35)
            .ink(col, 0.55 + 0.45 * v)
            .glow(isLip ? pal.glow2 : pal.glow, (0.35 + 0.55 * v) * lit)
        },
      })
    }
    m.at()
  }

  const leanA = rng.range(0, TAU)
  if (plan === 'solitary') {
    const G = new Grower(rng, ctx.g)
    const side = [-Math.sin(leanA), 0, Math.cos(leanA)]
    const limb = G.limb([0, 0, 0], outDir3(leanA, 0.28), H * 0.56, {
      r0: H * 0.044, r1: H * 0.025, steps: 10, wander: 0.28, bend: [side, -0.55],
    })
    const sk = G.done()
    const dr = drawGrowerLimb(ctx, m, sk.limbs[0], {
      sides: 8, dense: 2, flexScale: 0.28,
      paint: (t, T, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + T * 0.45), p, T, 0.55 + 0.45 * T, 9)
        m.skin(0.32, 0.62, 0.14).ink(col, ao).glow()
      },
    })
    const tip = dr.atIdx(dr.pts.length - 1)
    drawTerrariumPod(tip.p, norm([Math.cos(leanA) * 0.16, 1, Math.sin(leanA) * 0.16]), H * 0.26, H * 0.46, tip.flex, tip.ph, { dancerPose: leanA })
  } else if (plan === 'chandelier') {
    // Graceful branching multi-bulb chandelier with 3-4 staggered pods + 1 young bud!
    const G = new Grower(rng, ctx.g)
    const main = G.limb([0, 0, 0], outDir3(leanA, 0.18), H * 0.64, { r0: H * 0.048, r1: H * 0.024, steps: 10, wander: 0.26, tip: false })
    const nPods = rng.int(3, 4)
    const branches = []
    for (let i = 0; i < nPods; i++) {
      const tAt = mix(0.54, 1.0, i / (nPods - 1))
      const q = G.at(main, tAt)
      const a = leanA + i * GOLDEN + rng.range(-0.25, 0.25)
      const side = [-Math.sin(a), 0, Math.cos(a)]
      const b = G.limb(q.p, outDir3(a, rng.range(0.55, 0.92)), H * rng.range(0.24, 0.36), {
        r0: q.r * 0.72, r1: H * 0.016, steps: 8, wander: 0.22, bend: [side, i === nPods - 1 ? -0.35 : -0.9], from: q, depth: 1,
      })
      branches.push({ limb: b, a, bud: i === 0 })
    }
    const sk = G.done()
    drawGrowerLimb(ctx, m, sk.limbs[0], {
      sides: 8, dense: 2, flexScale: 0.28,
      paint: (t, T, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + T * 0.45), p, T, 0.5 + 0.5 * T, 9)
        m.skin(0.32, 0.62, 0.14).ink(col, ao).glow()
      },
    })
    for (let i = 0; i < branches.length; i++) {
      const br = branches[i]
      const dr = drawGrowerLimb(ctx, m, br.limb, {
        sides: 6, dense: 2, flexScale: 0.28,
        paint: (t, T, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.28 + T * 0.45), p, T, 0.55 + 0.45 * T, 9)
          m.skin(0.32, 0.62, 0.14).ink(col, ao).glow()
        },
      })
      const tip = dr.atIdx(dr.pts.length - 1)
      const sc = br.bud ? 0.62 : (i === branches.length - 1 ? 0.92 : rng.range(0.72, 0.84))
      drawTerrariumPod(tip.p, norm([Math.cos(br.a) * 0.24, 1, Math.sin(br.a) * 0.24]), H * 0.2 * sc, H * 0.35 * sc, tip.flex, tip.ph, { bud: br.bud, dancerPose: br.a })
    }
  } else {
    // 'cluster': Forest-floor terrarium grove of 3-4 staggered short curved stems cradling clear bulbs
    const nBulbs = rng.int(3, 4)
    for (let i = 0; i < nBulbs; i++) {
      const isHero = i === 0
      const a = leanA + i * GOLDEN
      const rr = isHero ? 0 : H * rng.range(0.16, 0.25)
      const stH = H * (isHero ? 0.44 : rng.range(0.24, 0.36))
      const base = [Math.cos(a) * rr * 0.5, 0, Math.sin(a) * rr * 0.5]
      const top = [Math.cos(a) * rr, stH, Math.sin(a) * rr]
      const mid = lerp(base, top, 0.5)
      mid[0] += Math.cos(a + 1.2) * H * 0.04
      stemTube(m, [base, mid, top], {
        r0: H * (isHero ? 0.038 : 0.026), r1: H * (isHero ? 0.024 : 0.017), sides: ctx.sides(7), flex0: 0, flex1: 0.16, ph: 0,
        paint: (t, ang, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + t * 0.45), p, t, 0.5 + 0.5 * t, 9)
          m.skin(0.32, 0.6, 0.14).ink(col, ao).glow()
        },
      })
      const sc = isHero ? 0.96 : (i === nBulbs - 1 ? 0.58 : rng.range(0.68, 0.8))
      drawTerrariumPod(top, outDir3(a, isHero ? 0.08 : 0.32), H * 0.22 * sc, H * 0.39 * sc, 0.16, 0, { bud: i === nBulbs - 1, dancerPose: a })
    }
  }
}

function buildSporeGlo(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ canopy: 1, cluster: 1, arch: 1 }))
  anchorFoot(ctx, m, H, plan === 'cluster' ? 'mound' : 'sprawl', { r: H * 0.14, moss: true })

  const count = Math.max(6, Math.min(10, Math.round(ctx.count(8) + 4)))
  const nodes = []
  for (let i = 0; i < count; i++) {
    const isHero = i === 0
    const a = i * GOLDEN + rng.range(-0.18, 0.18)
    const rad = isHero ? 0 : H * (plan === 'cluster' ? rng.range(0.14, 0.34) : rng.range(0.22, 0.46))
    const topY = H * (plan === 'cluster'
      ? (isHero ? 0.58 : rng.range(0.2, 0.48))
      : (isHero ? 0.86 : rng.range(0.34, 0.78)))
    const globeR = H * (isHero ? 0.165 : rng.range(0.075, 0.13))
    const base = [Math.cos(a) * rad * (plan === 'arch' ? 0.95 : 0.34), 0, Math.sin(a) * rad * (plan === 'arch' ? 0.95 : 0.34)]
    const top = plan === 'arch' && !isHero
      ? [Math.cos(a) * rad * 0.45, topY, Math.sin(a) * rad * 0.45]
      : [Math.cos(a) * rad, topY, Math.sin(a) * rad]
    const mid = lerp(base, top, 0.52)
    mid[0] += Math.cos(a + (plan === 'arch' ? 0 : 1.1)) * H * (plan === 'arch' ? 0.1 : 0.04)
    mid[2] += Math.sin(a + (plan === 'arch' ? 0 : 1.1)) * H * (plan === 'arch' ? 0.1 : 0.04)
    const fl = clamp(topY / H * 0.3, 0.1, 0.3)
    nodes.push({ top, globeR, fl })

    stemTube(m, [base, mid, top], {
      r0: H * 0.026, r1: H * 0.015, sides: ctx.sides(6), flex0: 0, flex1: fl, ph: 0,
      paint: (t, ang, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.22 + t * 0.45), p, t, 0.5 + 0.5 * t, 9)
        m.skin(0.45, 0.72, 0.18).ink(col, ao).glow()
      },
    })

    // Crystal-clear dark-veined amber outer spore-globe (0 outer glow washout!) framing blazing inner amber kernel!
    enterBody(m, top, UP, fl, 0, 1)
    surface(m, ctx.k(16, 10), ctx.k(12, 6), (u, v) => {
      const ang = u * TAU
      const phi = v * Math.PI
      const bump = 1 + 0.08 * Math.cos(ang * 6) * Math.sin(phi * 3)
      const r = globeR * Math.sin(phi) * bump
      const y = (1 - Math.cos(phi)) * 0.5 * globeR * 1.9
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const vein = Math.pow(Math.abs(Math.sin(u * TAU * 3 + v * 6)), 12)
        m.flex(0).skin(0.95, 0.98, 0.35)
          .ink(mixc(pal.base, pal.disc, 0.3 + 0.35 * v), 0.78)
          .glow(vein > 0.35 ? pal.glow : null, vein * 0.35 * lit)
      },
    })
    turned(m, [0, globeR * 0.08, 0], UP, globeR * 0.58, PROFILES.ball, {
      sides: ctx.sides(8),
      paint: v => m.flex(0).skin(0.88, 0.98, 0.3).ink(mixc(pal.disc, pal.tip, v)).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    m.at()
  }

  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i], b = nodes[i === 1 ? 0 : (i - 1) % nodes.length]
    const sag = lerp(a.top, b.top, 0.5)
    sag[1] -= H * 0.085
    stemTube(m, [a.top, sag, b.top], {
      r0: H * 0.007, r1: H * 0.007, sides: 4, flex0: a.fl, flex1: b.fl, ph: 0,
      paint: t => m.skin(0.7, 0.85, 0.25).ink(pal.threadAt(0.4), 0.75).glow(pal.glow, 0.28 * Math.sin(t * Math.PI) * lit),
    })
  }
}

function buildLotusVine(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ helix: 1, arch: 1, fountain: 1 }))
  anchorFoot(ctx, m, H, plan === 'fountain' ? 'mound' : 'loops', { r: H * 0.12, moss: true })

  const vineFlex = 0.3
  const primaryPaths = []
  const leanA = rng.range(0, TAU)

  if (plan === 'helix') {
    const N = ctx.k(28, 16)
    const turns = rng.range(1.7, 2.4)
    for (let s = 0; s < 2; s++) {
      const pts = []
      const a0 = leanA + s * Math.PI
      for (let j = 0; j <= N; j++) {
        const t = j / N
        const a = a0 + t * turns * TAU
        const rad = H * mix(0.16, 0.05, t) * (1 + 0.14 * Math.sin(t * Math.PI * 2))
        pts.push([Math.cos(a) * rad, t * H * 0.92, Math.sin(a) * rad])
      }
      if (s === 0) primaryPaths.push({ pts, ph: 0 })
      stemTube(m, pts, {
        r0: H * (s === 0 ? 0.034 : 0.022), r1: H * 0.009, sides: ctx.sides(6), flex0: 0, flex1: vineFlex, ph: 0,
        pivotFn: t => [0, t * H * 0.92, 0],
        paint: (t, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.leafAt(0.16 + t * 0.45), p, t, 0.5 + 0.5 * t, 9)
          m.skin(0.35, 0.65, 0.15).ink(col, ao).glow()
        },
      })
    }
  } else if (plan === 'arch') {
    // Sweeping liana bower-arch rising and bowing over
    const N = ctx.k(24, 14)
    const span = H * rng.range(0.38, 0.52)
    for (let s = 0; s < 2; s++) {
      const pts = []
      for (let j = 0; j <= N; j++) {
        const t = j / N
        const ang = t * Math.PI * 0.88
        const r = span * (1 - Math.cos(ang)) * 0.55
        const twist = Math.sin(t * TAU * 2.2 + s * Math.PI) * H * 0.032
        pts.push([Math.cos(leanA) * r - Math.sin(leanA) * twist, Math.sin(ang) * H * 0.82, Math.sin(leanA) * r + Math.cos(leanA) * twist])
      }
      if (s === 0) primaryPaths.push({ pts, ph: 0 })
      stemTube(m, pts, {
        r0: H * (s === 0 ? 0.036 : 0.022), r1: H * 0.01, sides: ctx.sides(6), flex0: 0, flex1: vineFlex, ph: 0,
        paint: (t, a, p) => {
          const { col, ao } = barkInk(ctx, m, pal.leafAt(0.18 + t * 0.45), p, t, 0.5 + 0.5 * t, 9)
          m.skin(0.35, 0.65, 0.15).ink(col, ao).glow()
        },
      })
    }
  } else {
    // 'fountain': 3 diverging sinuous lotus vine stems fanning outward
    for (let s = 0; s < 3; s++) {
      const a = leanA + (s / 3) * TAU + rng.range(-0.2, 0.2)
      const G = new Grower(rng, ctx.g)
      const hS = H * (s === 0 ? 0.94 : rng.range(0.62, 0.8))
      const limb = G.limb([Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], outDir3(a, s === 0 ? 0.16 : rng.range(0.45, 0.72)), hS, {
        r0: H * 0.034, r1: H * 0.012, steps: 12, wander: 0.38, rise: 0.25,
      })
      const sk = G.done()
      const dr = drawGrowerLimb(ctx, m, sk.limbs[0], {
        sides: 6, dense: 2, flexScale: vineFlex,
        paint: (t, T, ang, p) => {
          const { col, ao } = barkInk(ctx, m, pal.leafAt(0.18 + T * 0.45), p, T, 0.5 + 0.5 * T, 9)
          m.skin(0.35, 0.65, 0.15).ink(col, ao).glow()
        },
      })
      primaryPaths.push({ pts: dr.pts, ph: sk.limbs[0].nodes[0].phase })
    }
  }

  // Sculpted leaves + multi-stage layered lotus blooms (buds + half-open + radiant full lotuses!)
  for (let pi = 0; pi < primaryPaths.length; pi++) {
    const { pts, ph } = primaryPaths[pi]
    const nLeaves = Math.max(3, Math.round(ctx.count(5) / primaryPaths.length + 2))
    for (let k = 0; k < nLeaves; k++) {
      const t = mix(0.32, 0.82, k / Math.max(1, nLeaves - 1))
      const pt = samplePath(pts, t)
      const a = leanA + k * GOLDEN + pi * 2
      drawSculptedLeaf(ctx, m, pt, outDir3(a, 1.05), H * rng.range(0.11, 0.16), H * 0.07, t * vineFlex, ph, {
        arch: 0.42, cup: 0.2, sway: 0.03, ph, col0: pal.leafAt(0.15), col1: pal.leafAt(0.65),
      })
    }
    const nBlooms = primaryPaths.length > 1 ? 2 : Math.max(5, Math.min(7, Math.round(ctx.count(6) + 3)))
    for (let i = 0; i < nBlooms; i++) {
      const isTop = i === nBlooms - 1
      const t = isTop ? 1.0 : mix(0.28, 0.82, i / Math.max(1, nBlooms - 2))
      const pt = samplePath(pts, t)
      const a = leanA + i * GOLDEN + pi * 2.1
      const outD = isTop ? UP : outDir3(a, 0.85)
      const open = isTop ? 1.0 : (i === 0 ? 0.35 : rng.range(0.68, 0.95))
      drawSciFiBloom(ctx, m, pt, outD, H * (isTop ? 0.21 : mix(0.15, 0.11, t)), t * vineFlex, ph, {
        petals: 8, whorls: 3, cup: 0.62, curl: -0.12, open, pointed: true, stamens: 7, ph: i * 0.13, pedicel: isTop ? 0 : H * 0.04,
      })
    }
  }
}

// ============================================================================
// ARCHETYPE 3: PRISMATIC SHIMMER / ANNIHILATION-INSPIRED (3 families)
// ============================================================================

function buildPrismTree(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cathedral: 1, spire: 1, geode: 1 }))
  const leanA = rng.range(0, TAU)
  anchorFoot(ctx, m, H, 'rock', { r: H * (plan === 'geode' ? 0.19 : 0.13) })

  const nBase = ctx.k(8, 5)
  for (let i = 0; i < nBase; i++) {
    const a = leanA + (i / nBase) * TAU + rng.range(-0.15, 0.15)
    drawCrystalShard(ctx, m, [Math.cos(a) * H * 0.07, 0, Math.sin(a) * H * 0.07], outDir3(a, rng.range(0.55, 0.95)), H * rng.range(0.15, 0.28), H * rng.range(0.028, 0.044), 0, 0, {
      rainbow: true, hue: i / nBase, glass: true, glowAmt: 0.55,
    })
  }

  const growCrystal = (p0, dir, L, r0, depth, flex0, hueBase) => {
    const flex1 = clamp(flex0 + 0.1, 0, 0.32)
    const pMid = mad(p0, norm(add(dir, [rng.range(-0.16, 0.16), 0.08, rng.range(-0.16, 0.16)])), L * 0.5)
    const p1 = mad(pMid, dir, L * 0.52)
    stemTube(m, [p0, pMid, p1], {
      r0, r1: r0 * 0.65, sides: 6, facets: 6, flex0, flex1, ph: 0, cap: 'point',
      paint: (t, a, p) => {
        const col = mixc(pal.base, prismCol(hueBase + t * 0.25, 0.55 + depth * 0.15), 0.35 + depth * 0.22)
        const { col: c2, ao } = barkInk(ctx, m, col, p, t, 0.52 + 0.48 * t, 7)
        const tipG = depth >= 2 ? smooth(0.55, 1, t) * 0.45 : 0
        m.skin(0.68, 0.98, 0.85).ink(c2, ao).glow(tipG > 0.02 ? prismCol(hueBase + t * 0.2, 0.9) : null, tipG * lit)
      },
    })
    if (depth >= 2) {
      for (let i = 0; i < 4; i++) {
        const a = i * GOLDEN + hueBase * TAU
        const sDir = norm(add(mul(dir, 0.7), [Math.cos(a) * 0.58, 0.32, Math.sin(a) * 0.58]))
        drawCrystalShard(ctx, m, p1, sDir, L * rng.range(0.42, 0.72), r0 * 0.54, flex1, 0, {
          rainbow: true, hue: (hueBase + i * 0.22) % 1, glass: true, glowAmt: 0.72,
        })
      }
      return
    }
    const kids = depth === 0 ? (plan === 'spire' ? 2 : rng.int(3, 4)) : 2
    for (let i = 0; i < kids; i++) {
      const a = leanA + (i / kids) * TAU + depth * 0.9 + rng.range(-0.28, 0.28)
      const spread = depth === 0 ? (plan === 'spire' ? 0.38 : 0.62) : 0.68
      const kDir = norm(add(mul(dir, 0.68), [Math.cos(a) * spread, 0.24, Math.sin(a) * spread]))
      growCrystal(p1, kDir, L * rng.range(0.6, 0.76), r0 * 0.66, depth + 1, flex1, (hueBase + i * 0.18) % 1)
    }
  }

  if (plan === 'geode') {
    for (let i = 0; i < 3; i++) {
      const a = leanA + (i / 3) * TAU
      growCrystal([Math.cos(a) * H * 0.1, 0, Math.sin(a) * H * 0.1], outDir3(a, rng.range(0.28, 0.52)), H * (i === 0 ? 0.38 : 0.3), H * (i === 0 ? 0.072 : 0.056), 0, 0, (rng.next() + i * 0.33) % 1)
    }
  } else {
    growCrystal([0, 0, 0], outDir3(leanA, plan === 'spire' ? 0.24 : 0.08), H * (plan === 'spire' ? 0.48 : 0.4), H * 0.086, 0, 0, rng.next())
  }
}

function buildTopiaryBloom(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ dancer: 1, arch: 1, cloud: 1 }))
  anchorFoot(ctx, m, H, plan === 'cloud' ? 'mound' : 'buttress', { r: H * 0.12, moss: true })

  const G = new Grower(rng, ctx.g)
  const leanA = rng.range(0, TAU)
  if (plan === 'dancer') {
    const trunk = G.limb([0, 0, 0], outDir3(leanA, 0.2), H * 0.56, { r0: H * 0.09, r1: H * 0.048, steps: 10, wander: 0.38, tip: false })
    const mid = G.at(trunk, 0.72), top = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < 4; i++) {
      const a = leanA + i * GOLDEN + rng.range(-0.2, 0.2)
      const q = i < 2 ? mid : top
      const b = G.limb(q.p, outDir3(a, rng.range(0.65, 1.05)), H * rng.range(0.32, 0.48), { r0: q.r * 0.68, r1: H * 0.015, steps: 8, wander: 0.45, rise: 0.35, from: q, depth: 1 })
      const q2 = G.at(b, 0.65)
      G.limb(q2.p, outDir3(a + 0.8, 0.55), H * 0.22, { r0: q2.r * 0.7, r1: H * 0.012, steps: 5, wander: 0.4, rise: 0.4, from: q2, depth: 2 })
    }
  } else if (plan === 'arch') {
    const span = H * 0.26
    for (const s of [-1, 1]) {
      const foot = [Math.cos(leanA) * span * s, 0, Math.sin(leanA) * span * s]
      const side = [-Math.sin(leanA) * s, 0, Math.cos(leanA) * s]
      const l = G.limb(foot, norm([-Math.cos(leanA) * s * 0.28, 0.96, -Math.sin(leanA) * s * 0.28]), H * 0.92, {
        r0: H * 0.072, r1: H * 0.022, steps: 12, wander: 0.32, bend: [side, 1.15],
      })
      for (const frac of [0.45, 0.75]) {
        const q = G.at(l, frac)
        G.limb(q.p, outDir3(leanA + s * 1.4 + frac, 0.75), H * 0.28, { r0: q.r * 0.65, r1: H * 0.014, steps: 6, wander: 0.45, rise: 0.35, from: q, depth: 1 })
      }
    }
  } else {
    // 'cloud': Bonsai cloud-pruned asymmetric pads
    const trunk = G.limb([0, 0, 0], outDir3(leanA, 0.32), H * 0.68, { r0: H * 0.088, r1: H * 0.036, steps: 12, wander: 0.52 })
    for (let i = 0; i < 4; i++) {
      const q = G.at(trunk, mix(0.45, 0.96, i / 3))
      const a = leanA + i * 1.9 + rng.range(-0.3, 0.3)
      G.limb(q.p, outDir3(a, 1.15), H * rng.range(0.28, 0.42), { r0: q.r * 0.68, r1: H * 0.018, steps: 7, wander: 0.35, rise: 0.15, from: q, depth: 1 })
    }
  }

  const sk = G.done()
  const drawnLimbs = sk.limbs.map(l => drawGrowerLimb(ctx, m, l, {
    sides: l.depth ? 7 : 10, dense: 2, flexScale: 0.24, section: (a, t) => 1 + 0.08 * Math.sin(a * 6 + t * 4),
    paint: (t, T, a, p) => {
      const { col, ao } = barkInk(ctx, m, pal.leafAt(0.12 + T * 0.38), p, T, 0.45 + 0.55 * T, 9)
      m.skin(0.26, 0.42, 0.08).ink(col, ao).glow()
    },
  }))

  // Leafy rosette tufts + multicolored prismatic wildflower clusters along branches!
  const nClusters = Math.max(12, Math.min(20, Math.round(ctx.count(16) + 8)))
  for (let i = 0; i < nClusters; i++) {
    const dr = drawnLimbs[i % drawnLimbs.length]
    const idx = Math.min(dr.pts.length - 1, Math.max(1, Math.round(mix(0.35, 1.0, ((i * 0.37) % 1)) * (dr.pts.length - 1))))
    const sn = dr.atIdx(idx)
    const a = i * GOLDEN
    const dir = outDir3(a, rng.range(0.45, 0.9))
    drawSculptedLeaf(ctx, m, sn.p, outDir3(a + 1.4, 1.05), H * 0.12, H * 0.06, sn.flex, sn.ph, {
      arch: 0.32, ph: i * 0.1, col0: pal.leafAt(0.16), col1: pal.leafAt(0.6),
    })
    drawSciFiBloom(ctx, m, sn.p, dir, H * rng.range(0.085, 0.13), sn.flex, sn.ph, {
      petals: 5, whorls: 1, cup: 0.38, curl: 0.18, open: i % 4 === 0 ? 0.45 : 1.0,
      rainbow: true, hueOff: (i * 0.19) % 1, pointed: false, stamens: 4, ph: i * 0.09, pedicel: H * 0.036,
    })
  }
}

function buildMandalaLichen(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ rosette: 1, shelf: 1, chalice: 1 }))

  const drawRosette = (origin, dir, scaleR, tiers, ph) => {
    const footR = scaleR * 0.34, footH = scaleR * 0.4
    const tierRing = ti => {
      const q = tiers > 1 ? ti / (tiers - 1) : 0.5
      return [footR * mix(0.95, 0.34, q), footH * mix(0.18, 0.96, q)]
    }
    const footProf = [[0, 0], [footR, footH * 0.06]]
    for (let ti = 0; ti < tiers; ti++) footProf.push(tierRing(ti))
    footProf.push([0, footH * 1.04])

    const nuM = ctx.k(30, 16)
    enterBody(m, origin, dir, 0.04, ph, 1)
    turned(m, [0, 0, 0], UP, 1, footProf, {
      sides: nuM,
      paint: (v, a, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stem, v * 0.7), p, v, 0.45 + 0.55 * v, 10)
        m.flex(0).skin(0.2, 0.4, 0.12).ink(col, ao).glow()
      },
    })

    for (let ti = 0; ti < tiers; ti++) {
      const q = tiers > 1 ? ti / (tiers - 1) : 0.5
      const [r0, y0] = tierRing(ti)
      const r1 = scaleR * mix(plan === 'chalice' ? 0.62 : 0.92, 0.3, q)
      const lobes = 8 + ti * 2
      surface(m, nuM, ctx.k(7, 4), (u, v) => {
        const a = u * TAU
        const scallop = 1 + 0.18 * Math.cos(a * lobes + ti * 0.8) * smooth(0.3, 1, v)
        const r = mix(r0, r1, v) * (v === 0 ? 1 : scallop)
        const cupLift = Math.sin(v * Math.PI * (plan === 'chalice' ? 0.55 : 0.76)) * scaleR * mix(plan === 'chalice' ? 0.55 : 0.16, plan === 'chalice' ? 0.75 : 0.28, q)
        const ruffle = Math.sin(a * lobes * 2 + ti) * scaleR * 0.036 * smooth(0.45, 1, v)
        return [Math.cos(a) * r, y0 + cupLift + ruffle, Math.sin(a) * r]
      }, {
        loop: true, thin: true,
        paint: (u, v, p) => {
          const rainbow = prismCol(q * 0.8 + v * 0.38 + u * 0.14, 0.85)
          const rim = smooth(0.84, 1, v)
          const baseC = mixc(mixc(pal.base, rainbow, 0.42 + 0.58 * v), pal.tip, rim * 0.5)
          const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.45 + 0.55 * v, 9)
          m.flex(scaleR * 0.028, smooth(0.35, 1, v) ** 1.6, q)
            .skin(0.55, 0.88, 0.88)
            .ink(col, ao)
            .glow(rim > 0.08 ? prismCol(q * 0.85 + v * 0.45, 0.95) : null, rim * 0.65 * lit)
        },
      })
    }
    turned(m, [0, footH * 1.04, 0], UP, scaleR * 0.12, PROFILES.ball, {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.88, 0.98, 0.65).ink(pal.tip).glow(pal.glow2, (0.55 + 0.4 * v) * lit),
    })
    m.at()
  }

  if (plan === 'shelf') {
    anchorFoot(ctx, m, H, 'rock', { r: H * 0.26, moss: true })
    const a0 = rng.range(0, TAU)
    drawRosette([0, H * 0.16, 0], outDir3(a0, 0.22), H * 0.72, 4, 0)
    drawRosette([Math.cos(a0 + 2.2) * H * 0.24, H * 0.08, Math.sin(a0 + 2.2) * H * 0.24], outDir3(a0 + 2.2, 0.55), H * 0.48, 3, 0.3)
    drawRosette([Math.cos(a0 - 2.1) * H * 0.22, H * 0.05, Math.sin(a0 - 2.1) * H * 0.22], outDir3(a0 - 2.1, 0.62), H * 0.42, 3, 0.6)
  } else {
    drawRosette([0, 0, 0], UP, H * 0.92, 5, 0)
  }
}

// ============================================================================
// ARCHETYPE 4: TOXIC JUNGLE / NAUSICAÄ-INSPIRED (3 families)
// ============================================================================

function buildSporeTower(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cathedral: 1, twin: 1, tiered: 1 }))
  anchorFoot(ctx, m, H, 'buttress', { r: H * 0.16 })

  const drawSporeCap = (capBase, dir, capR, capH, stemFlex, ph, nCurtain) => {
    const nuG = ctx.k(26, 14), nvG = 5
    const f = frame(capBase, dir)
    const gillLocal = (u, v) => {
      const a = u * TAU
      const ribs = 1 + 0.1 * Math.cos(a * 14) * smooth(0.2, 1, v)
      const r = mix(0, capR * Math.sin(Math.PI * 0.56) * ribs, v)
      const gill = Math.abs(Math.sin(a * 14)) * capR * 0.04 * v * (1 - v * 0.85)
      return [Math.cos(a) * r, -capH * 0.12 * v - gill, Math.sin(a) * r]
    }
    enterBody(m, capBase, dir, stemFlex, ph, 1)
    surface(m, nuG, ctx.k(12, 7), (u, v) => {
      const a = u * TAU
      const ribs = 1 + 0.1 * Math.cos(a * 14) * smooth(0.2, 1, v)
      const r = capR * Math.sin(v * Math.PI * 0.56) * ribs
      const y = capH * (1 - Math.sin(v * Math.PI * 0.52) ** 1.45) - capH * 0.12 * v
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const rib = 0.5 + 0.5 * Math.cos(u * TAU * 14)
        const rim = smooth(0.84, 1, v)
        const baseC = mixc(mixc(pal.base, pal.disc, 0.3 + 0.55 * v), pal.tip, rim * 0.45)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.4 + 0.6 * rib, 8)
        m.root(p, UP, false).bind(stemFlex, ph).flex(0).skin(0.32, 0.52, 0.15).ink(col, ao).glow(rim > 0.12 ? pal.glow2 : null, rim * 0.45 * lit)
      },
    })
    surface(m, nuG, nvG, gillLocal, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const gill = Math.pow(Math.abs(Math.sin(u * TAU * 14)), 4)
        m.root(p, UP, false).bind(stemFlex, ph).flex(0).skin(0.7, 0.82, 0.25).ink(mixc(pal.throat, pal.tip, 0.35 + 0.65 * v), 0.5 + 0.5 * v).glow(pal.glow, (0.2 + 0.45 * gill) * lit)
      },
    })
    m.at()

    for (let i = 0; i < nCurtain; i++) {
      const u = Math.round(((i / nCurtain) % 1) * nuG) / nuG
      const vIdx = i % 2 === 0 ? nvG : nvG - 1
      const lp = gillLocal(u, vIdx / nvG)
      const pt = add(f.o, add(mul(f.x, lp[0]), add(mul(f.y, lp[1]), mul(f.z, lp[2]))))
      const fLen = Math.min(pt[1] - H * 0.12, H * rng.range(0.22, 0.44))
      if (fLen < H * 0.08) continue
      drawFilament(ctx, m, pt, DOWN, fLen, H * 0.0034, stemFlex, ph, {
        droop: 0.95, curl: 0.1, swayAmp: H * 0.022, ph, sides: 3, segs: ctx.k(6, 4),
        col0: pal.stemAt(0.6), col1: pal.tip, glowCol: i % 2 ? pal.glow : pal.glow2, glowAmt: 0.82,
        bead: true, beadR: H * 0.01,
      })
    }
  }

  const leanA = rng.range(0, TAU)
  const N = ctx.k(16, 10)
  const stemH = H * 0.78
  const pts = Array.from({ length: N + 1 }, (_, j) => {
    const t = j / N
    const sw = Math.sin(t * Math.PI * 0.9) * H * 0.075 + t * t * H * 0.05
    return [Math.cos(leanA) * sw, t * stemH, Math.sin(leanA) * sw]
  })
  stemTube(m, pts, {
    radius: t => H * mix(0.145, 0.072, smooth(0, 0.85, t)) * (1 + 0.22 * smooth(0.82, 1, t)),
    sides: ctx.sides(14), flex0: 0, flex1: 0.18, ph: 0,
    section: (a, t) => 1 + 0.16 * Math.cos(a * 9 + t * 1.6),
    paint: (t, a, p) => {
      const rib = 0.5 + 0.5 * Math.cos(a * 9 + t * 1.6)
      const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.45), 0.35 + 0.45 * t), p, t, 0.38 + 0.62 * rib, 8)
      m.skin(0.22, 0.4, 0.1).ink(col, ao).glow()
    },
  })

  const nC = Math.max(16, Math.min(30, Math.round(ctx.count(24) + 12)))
  drawSporeCap(pts[N], norm([Math.cos(leanA) * 0.1, 1, Math.sin(leanA) * 0.1]), H * 0.44, H * 0.26, 0.18, 0, nC)

  if (plan === 'twin') {
    const bPt = samplePath(pts, 0.44)
    const a2 = leanA + Math.PI * 0.85
    const end = add(bPt, [Math.cos(a2) * H * 0.26, H * 0.24, Math.sin(a2) * H * 0.26])
    const mid = lerp(bPt, end, 0.5); mid[1] -= H * 0.04
    stemTube(m, [bPt, mid, end], {
      r0: H * 0.072, r1: H * 0.045, sides: ctx.sides(10), flex0: 0.08, flex1: 0.18, ph: 0,
      section: a => 1 + 0.12 * Math.cos(a * 7),
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.45), 0.4 + 0.4 * t), p, t, 0.45 + 0.55 * t, 8)
        m.skin(0.22, 0.4, 0.1).ink(col, ao).glow()
      },
    })
    drawSporeCap(end, outDir3(a2, 0.24), H * 0.28, H * 0.18, 0.18, 0, Math.round(nC * 0.55))
  } else if (plan === 'tiered') {
    drawSporeCap(samplePath(pts, 0.56), UP, H * 0.32, H * 0.18, 0.1, 0, Math.round(nC * 0.5))
    drawSporeCap(samplePath(pts, 0.34), UP, H * 0.22, H * 0.13, 0.06, 0, Math.round(nC * 0.3))
  }
}

function buildSlimeVat(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ stilt: 1, twin: 1, squat: 1 }))

  const drawVatUnit = (center, vatR, vatH, fl, ph, chimneys = 1) => {
    enterBody(m, center, UP, fl, ph, 1)
    // Crystal-clear dark-ribbed bladder wall (ZERO outer washout glow!) so golden inner fluid glows clearly inside!
    surface(m, ctx.k(22, 12), ctx.k(14, 8), (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI
      const ribs = 1 + 0.1 * Math.cos(a * 7) * Math.sin(phi)
      const bulge = Math.sin(phi) ** 0.72 * mix(0.88, 1.12, Math.sin(v * Math.PI))
      const r = vatR * bulge * ribs
      const y = (1 - Math.cos(phi)) * 0.5 * vatH
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const rib = Math.pow(Math.abs(Math.cos(u * TAU * 3.5)), 16)
        m.flex(0).skin(0.96, 0.98, 0.35).ink(mixc(pal.base, pal.stem, 0.35 + 0.3 * v), 0.78).glow(rib > 0.35 ? pal.glow : null, rib * 0.25 * lit)
      },
    })
    // Solid dark-bark anatomical ribs hugging the glass vat
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU
      const rPts = Array.from({ length: 9 }, (_, j) => {
        const v = j / 8, phi = v * Math.PI
        const r = vatR * Math.sin(phi) ** 0.72 * mix(0.88, 1.12, Math.sin(v * Math.PI)) * 1.07
        return [Math.cos(a) * r, (1 - Math.cos(phi)) * 0.5 * vatH, Math.sin(a) * r]
      })
      tube(m, rPts, {
        sides: 4, keepRoot: true, cap: 'none', radius: () => vatR * 0.055,
        paint: (t, ang, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + t * 0.35), p, t, 0.45 + 0.55 * t, 9)
          m.flex(0).skin(0.28, 0.52, 0.1).ink(col, ao).glow()
        },
      })
    }
    // Luminous sloshing inner amber fluid sac (vivid focal glow!)
    const fluidH = vatH * 0.68, fluidR = vatR * 0.78
    surface(m, ctx.k(16, 10), ctx.k(10, 6), (u, v) => {
      const a = u * TAU, phi = v * Math.PI
      const r = fluidR * Math.sin(phi) ** 0.75 * (1 + 0.08 * Math.sin(a * 5 + v * 6))
      return [Math.cos(a) * r, vatH * 0.03 + (1 - Math.cos(phi)) * 0.5 * fluidH, Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const bub = 0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 9)
        m.flex(0).skin(0.85, 0.96, 0.3).ink(mixc(pal.disc, pal.tip, 0.25 + 0.65 * v)).glow(pal.glow2, (0.55 + 0.35 * bub) * lit)
      },
    })
    for (let c = 0; c < chimneys; c++) {
      const ca = c * 2.1
      const cOff = chimneys === 1 ? [0, vatH * 0.92, 0] : [Math.cos(ca) * vatR * 0.35, vatH * 0.84, Math.sin(ca) * vatR * 0.35]
      turned(m, cOff, chimneys === 1 ? UP : outDir3(ca, 0.28), vatR * 0.42, [[0, 0], [0.55, 0.15], [0.42, 0.75], [0.78, 1.1], [0.52, 1.15], [0.28, 0.5], [0, 0.3]], {
        sides: ctx.sides(10),
        paint: v => m.flex(0).skin(0.45, 0.72, 0.18).ink(mixc(pal.stem, pal.rim, v), 0.5 + 0.5 * v).glow(v > 0.7 ? pal.glow2 : null, smooth(0.7, 1, v) * 0.55 * lit),
      })
    }
    m.at()
  }

  const vatY = H * (plan === 'squat' ? 0.14 : 0.36)
  const vatR = H * (plan === 'squat' ? 0.4 : 0.33)
  const vatH = H * (plan === 'squat' ? 0.52 : 0.52)
  const stilts = plan === 'squat' ? 6 : 7
  for (let i = 0; i < stilts; i++) {
    const a = (i / stilts) * TAU + rng.range(-0.15, 0.15)
    const footR = H * rng.range(0.36, 0.48)
    const pts = [
      [Math.cos(a) * footR, 0, Math.sin(a) * footR],
      [Math.cos(a) * footR * 0.72, vatY * 0.76 + H * 0.06, Math.sin(a) * footR * 0.72],
      [Math.cos(a) * vatR * 0.62, vatY + vatH * 0.16, Math.sin(a) * vatR * 0.62],
    ]
    stemTube(m, pts, {
      r0: H * 0.042, r1: H * 0.032, sides: ctx.sides(7), flex0: 0, flex1: 0.14, ph: 0,
      paint: (t, ang, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.15 + t * 0.4), p, t, 0.45 + 0.55 * t, 9)
        m.skin(0.28, 0.52, 0.1).ink(col, ao).glow()
      },
    })
  }
  drawVatUnit([0, vatY, 0], vatR, vatH, 0.14, 0, plan === 'squat' ? 3 : 1)

  if (plan === 'twin') {
    const a2 = rng.range(0, TAU)
    const c2 = [Math.cos(a2) * H * 0.36, H * 0.24, Math.sin(a2) * H * 0.36]
    for (let k = 0; k < 3; k++) {
      const ka = a2 + (k - 1) * 1.2
      stemTube(m, [[c2[0] + Math.cos(ka) * H * 0.22, 0, c2[2] + Math.sin(ka) * H * 0.22], [c2[0] + Math.cos(ka) * H * 0.12, c2[1] + H * 0.06, c2[2] + Math.sin(ka) * H * 0.12]], {
        r0: H * 0.028, r1: H * 0.022, sides: 6, flex0: 0, flex1: 0.12, ph: 0.2,
        paint: (t, ang, p) => {
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.18 + t * 0.35), p, t, 0.5 + 0.5 * t, 9)
          m.skin(0.28, 0.52, 0.1).ink(col, ao).glow()
        },
      })
    }
    drawVatUnit(c2, H * 0.2, H * 0.34, 0.12, 0.2, 1)
    // Connecting siphon hose bridging both vats
    const pA = [Math.cos(a2) * vatR * 0.72, vatY + vatH * 0.48, Math.sin(a2) * vatR * 0.72]
    const pB = [c2[0] - Math.cos(a2) * H * 0.14, c2[1] + H * 0.2, c2[2] - Math.sin(a2) * H * 0.14]
    const mid = lerp(pA, pB, 0.5); mid[1] += H * 0.08
    stemTube(m, [pA, mid, pB], {
      r0: H * 0.024, r1: H * 0.02, sides: 6, flex0: 0.14, flex1: 0.12, ph: 0,
      paint: t => m.skin(0.7, 0.9, 0.25).ink(pal.disc).glow(pal.glow2, 0.5 * lit),
    })
  }
}

function buildCrystalRoot(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ vault: 1, grotto: 1, spire: 1 }))
  const domeH = H * (plan === 'spire' ? 0.94 : 0.84)
  const domeR = H * (plan === 'spire' ? 0.34 : 0.46)
  const hubFlex = 0.14
  const leanA = rng.range(0, TAU)
  const crownPt = [Math.cos(leanA) * (plan === 'grotto' ? H * 0.12 : 0), domeH, Math.sin(leanA) * (plan === 'grotto' ? H * 0.12 : 0)]

  const arches = plan === 'grotto' ? 5 : 7
  for (let i = 0; i < arches; i++) {
    const a0 = plan === 'grotto'
      ? leanA + Math.PI + ((i / (arches - 1)) - 0.5) * Math.PI * 1.35
      : (i / arches) * TAU + rng.range(-0.15, 0.15)
    const N = ctx.k(14, 8)
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = a0 + t * (plan === 'spire' ? 1.85 : 0.52)
      const r = domeR * Math.cos(t * Math.PI * 0.5) ** 0.78
      const y = domeH * Math.sin(t * Math.PI * 0.5) ** 0.92
      pts.push([crownPt[0] * t + Math.cos(a) * r, y, crownPt[2] * t + Math.sin(a) * r])
    }
    pts[N] = crownPt
    stemTube(m, pts, {
      r0: H * 0.056, r1: H * 0.026, sides: ctx.sides(7), flex0: 0, flex1: hubFlex, ph: 0,
      section: (ang, t) => 1 + 0.14 * Math.sin(ang * 4 + t * 5),
      paint: (t, ang, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.45), 0.3 + 0.5 * t), p, t, 0.45 + 0.55 * t, 8)
        m.skin(0.24, 0.48, 0.14).ink(col, ao).glow()
      },
    })
  }
  if (plan === 'spire') {
    drawCrystalShard(ctx, m, crownPt, UP, H * 0.24, H * 0.048, hubFlex, 0, { rainbow: false, glass: true, glowAmt: 0.75 })
  }

  // Purified azure sand mound at y=0
  anchorFoot(ctx, m, H, 'rock', { r: domeR * 0.38 })
  const nCryst = Math.max(9, Math.min(16, Math.round(ctx.count(13) + 7)))
  for (let i = 0; i < nCryst; i++) {
    const a = i * GOLDEN
    const rr = domeR * 0.54 * Math.sqrt((i + 0.5) / nCryst)
    drawCrystalShard(ctx, m, [Math.cos(a) * rr, 0, Math.sin(a) * rr], outDir3(a, 0.24), H * rng.range(0.16, 0.32), H * rng.range(0.022, 0.038), 0, 0, {
      rainbow: false, glass: true, glowAmt: 0.75,
    })
  }
  for (let i = 0; i < 4; i++) {
    const a = leanA + (i / 4) * TAU + 0.4
    const rr = i === 0 ? 0 : domeR * 0.28
    const bH = H * (i === 0 ? 0.44 : rng.range(0.24, 0.36))
    const top = [Math.cos(a) * rr, bH, Math.sin(a) * rr]
    stemTube(m, [[Math.cos(a) * rr * 0.5, 0, Math.sin(a) * rr * 0.5], top], {
      r0: H * 0.017, r1: H * 0.011, sides: 5, flex0: 0, flex1: 0.12, ph: 0,
      paint: t => m.skin(0.45, 0.72, 0.2).ink(pal.stemAt(0.4 + t * 0.4), 0.65 + 0.35 * t).glow(),
    })
    drawSciFiBloom(ctx, m, top, outDir3(a, 0.18), H * (i === 0 ? 0.15 : 0.11), 0.12, 0, {
      petals: 6, whorls: 2, cup: 0.52, curl: 0.2, open: i === 3 ? 0.45 : 1.0, pointed: true, stamens: 5, ph: i * 0.2,
    })
  }
}

// ============================================================================
// ARCHETYPE 5: ABYSSAL OCEAN / SUBNAUTICA-INSPIRED (4 aquatic families)
// ============================================================================

function buildBloodOil(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ trio: 1, arch: 1, pillar: 1 }))
  anchorFoot(ctx, m, H, 'holdfast', { r: H * 0.15 })
  const leanA = rng.range(0, TAU)
  const boneCol = mixc([0.76, 0.78, 0.8], pal.tip, 0.3)

  const paintBoneVine = (t, a, p) => {
    const rib = 0.5 + 0.5 * Math.cos(a * 5 + t * 6)
    const { col, ao } = barkInk(ctx, m, boneCol, p, t, 0.4 + 0.6 * rib, 8)
    m.skin(0.28, 0.58, 0.18).ink(col, ao).glow()
  }

  const drawPustules = (pts, flex0, flex1, ph, a0, nPust) => {
    const crimson = [0.68, 0.02, 0.06], brightRed = [1.0, 0.14, 0.08]
    for (let k = 0; k < nPust; k++) {
      const t = mix(0.15, 0.92, k / Math.max(1, nPust - 1))
      const pt = samplePath(pts, t)
      const fl = mix(flex0, flex1, t)
      const ang = a0 + k * GOLDEN
      const dir = norm([Math.cos(ang) * 0.9, 0.28, Math.sin(ang) * 0.9])
      const sacR = H * rng.range(0.044, 0.068) * mix(1.08, 0.7, t)
      enterBody(m, pt, dir, fl, ph, 1)
      turned(m, [0, -sacR * 0.1, 0], UP, sacR, [[0, 0], [0.72, 0.3], [1, 0.95], [0.92, 1.55], [0.5, 1.92], [0, 2.05]], {
        sides: ctx.sides(8),
        paint: u => {
          const core = smooth(0.45, 0.95, u)
          m.flex(0).skin(0.75, 0.98, 0.28).ink(mixc(crimson, brightRed, u * 0.55), 0.5 + 0.5 * u).glow(core > 0.05 ? brightRed : null, core * 0.78 * lit)
        },
      })
      m.at()
    }
  }

  const configs = plan === 'pillar'
    ? [{ a0: leanA, h: H * 1.0, sway: H * 0.08, lean: 0.08, r0: H * 0.048, off: 0, pust: 10 }]
    : plan === 'arch'
      ? [
          { a0: leanA, h: H * 0.95, sway: H * 0.09, lean: 0.42, r0: H * 0.038, off: H * 0.06, pust: 8 },
          { a0: leanA + 0.7, h: H * 0.72, sway: H * 0.08, lean: 0.52, r0: H * 0.03, off: H * 0.1, pust: 6 },
        ]
      : Array.from({ length: 3 }, (_, v) => ({
          a0: leanA + (v / 3) * TAU, h: H * (v === 0 ? 1.0 : rng.range(0.68, 0.88)), sway: H * 0.11, lean: v === 0 ? 0.1 : 0.26, r0: H * (v === 0 ? 0.038 : 0.03), off: H * 0.1, pust: 7,
        }))

  configs.forEach((cfg, v) => {
    const N = ctx.k(22, 14)
    const ph = v * 0.23
    const pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N
      const a = cfg.a0 + t * TAU * 0.92
      const sw = cfg.sway * Math.sin(t * Math.PI)
      pts.push([
        Math.cos(cfg.a0) * (cfg.off + cfg.h * cfg.lean * t * t) + Math.cos(a) * sw,
        t * cfg.h,
        Math.sin(cfg.a0) * (cfg.off + cfg.h * cfg.lean * t * t) + Math.sin(a) * sw,
      ])
    }
    stemTube(m, pts, {
      radius: t => cfg.r0 * mix(1, 0.3, t) * (1 + 0.18 * Math.sin(t * TAU * 7)),
      sides: ctx.sides(7), flex0: 0, flex1: 0.4, ph, paint: paintBoneVine,
    })
    drawPustules(pts, 0, 0.4, ph, cfg.a0, Math.max(5, Math.round(ctx.count(cfg.pust) + 3)))
    if (plan === 'pillar') {
      for (let s = 0; s < 4; s++) {
        const t = mix(0.28, 0.78, s / 3)
        const p0 = samplePath(pts, t)
        const sa = leanA + s * GOLDEN
        const p1 = add(p0, [Math.cos(sa) * H * 0.26, H * 0.15, Math.sin(sa) * H * 0.26])
        stemTube(m, [p0, lerp(p0, p1, 0.5), p1], {
          r0: H * 0.022, r1: H * 0.01, sides: 6, flex0: t * 0.4, flex1: 0.42, ph, paint: paintBoneVine,
        })
        drawPustules([lerp(p0, p1, 0.45), p1], mix(t * 0.4, 0.42, 0.45), 0.42, ph, sa, 3)
      }
    }
  })
}

function buildBulbBush(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ dome: 1, coral: 1, urn: 1 }))
  anchorFoot(ctx, m, H, 'holdfast', { r: H * 0.16 })

  const drawSpongeUnit = (origin, domeR, domeH, nBulbs, ph, isUrn = false) => {
    const nu = ctx.k(20, 12), nv = ctx.k(12, 7)
    const domePos = (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI * 0.5
      const sponge = 1 + 0.09 * Math.sin(a * 9 + v * 10) * Math.cos(a * 5 - v * 8)
      const r = isUrn
        ? domeR * mix(0.45, 1.05, Math.sin(v * Math.PI * 0.65)) * sponge
        : domeR * Math.cos(phi) ** 0.78 * sponge
      const y = isUrn ? v * domeH : domeH * Math.sin(phi) ** 0.92 * (0.95 + 0.08 * Math.sin(a * 6))
      return [origin[0] + Math.cos(a) * r, origin[1] + y, origin[2] + Math.sin(a) * r]
    }
    m.at().root(origin, UP, false).bind(0.08, ph).flex(0)
    surface(m, nu, nv, domePos, {
      loop: true, thin: isUrn,
      paint: (u, v, p) => {
        const [f1] = cells(p[0] * 14 / H, p[1] * 14 / H, p[2] * 14 / H)
        const pore = smooth(0.32, 0.12, f1)
        const baseC = mixc(pal.base, pal.discAt(0.3 + v * 0.4), 0.35 + 0.55 * v)
        const { col, ao } = barkInk(ctx, m, baseC, p, v, 0.42 + 0.58 * (1 - pore * 0.5), 9)
        // ZERO dome white-out! Subtle glowing deep sponge pores only!
        m.root(p, UP, false).bind(0.08, ph).flex(0).skin(0.38, 0.62, 0.22).ink(col, ao).glow(pore > 0.45 ? pal.glow2 : null, pore * 0.28 * lit)
      },
    })
    m.at()

    for (let i = 0; i < nBulbs; i++) {
      const u = (Math.round(((i * GOLDEN) % TAU) / TAU * nu) % nu) / nu
      const vRaw = isUrn ? mix(0.68, 1.0, (i + 0.5) / nBulbs) : mix(0.22, 0.92, (i + 0.5) / nBulbs)
      const v = Math.round(vRaw * nv) / nv
      const attach = domePos(u, v)
      const a = u * TAU
      const phi = v * Math.PI * 0.5
      const dir = isUrn
        ? norm([Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72])
        : norm([Math.cos(a) * Math.cos(phi), Math.max(0.35, Math.sin(phi)), Math.sin(a) * Math.cos(phi)])
      const stalkL = H * rng.range(0.18, 0.34)
      const bulbR = H * rng.range(0.03, 0.048)
      const bph = (ph + i * 0.07) % 1
      enterBody(m, attach, dir, 0.08, ph, 1)
      tube(m, [[0, -H * 0.02, 0], [0, 0, 0], [0, stalkL * 0.55, 0], [0, stalkL, 0]], {
        sides: 4, keepRoot: true, cap: 'round', radius: t => H * (t < 0.12 ? 0.002 : mix(0.011, 0.006, t)),
        paint: t => m.flex(stalkL * 0.09, smooth(0.32, 1, t) ** 1.5, bph).skin(0.55, 0.78, 0.25).ink(mixc(pal.base, pal.disc, 0.35 + 0.55 * t), 0.55 + 0.45 * t).glow(t > 0.6 ? pal.glow : null, smooth(0.6, 1, t) * 0.45 * lit),
      })
      turned(m, [0, stalkL, 0], UP, bulbR, [[0, 0], [0.48, 0.45], [0.92, 1.2], [0.82, 1.9], [0.35, 2.85], [0, 3.8]], {
        sides: 6,
        paint: w => m.flex(stalkL * 0.09, 1, bph).skin(0.88, 0.98, 0.45).ink(pal.tip).glow(pal.glow, (0.65 + 0.35 * w) * lit),
      })
    }
    m.at()
  }

  if (plan === 'coral') {
    const a = rng.range(0, TAU)
    drawSpongeUnit([0, 0, 0], H * 0.34, H * 0.46, Math.max(14, Math.round(ctx.count(20) + 10)), 0)
    drawSpongeUnit([Math.cos(a) * H * 0.26, 0, Math.sin(a) * H * 0.26], H * 0.22, H * 0.3, Math.max(8, Math.round(ctx.count(10) + 6)), 0.35)
    drawSpongeUnit([Math.cos(a + 2.4) * H * 0.24, 0, Math.sin(a + 2.4) * H * 0.24], H * 0.18, H * 0.26, Math.max(6, Math.round(ctx.count(8) + 4)), 0.7)
  } else if (plan === 'urn') {
    drawSpongeUnit([0, 0, 0], H * 0.32, H * 0.62, Math.max(18, Math.round(ctx.count(24) + 12)), 0, true)
  } else {
    drawSpongeUnit([0, 0, 0], H * 0.42, H * 0.5, Math.max(20, Math.round(ctx.count(30) + 14)), 0)
  }
}

function buildCoveTree(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ sanctuary: 1, arch: 1, grove: 1 }))
  const cradleY = H * 0.24
  const leanA = rng.range(0, TAU)

  const paintGhostBark = (t, a, p) => {
    const vein = Math.pow(Math.abs(Math.cos(a * 4 + t * 5)), 12)
    const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.55), 0.3 + 0.55 * t), p, t, 0.42 + 0.58 * t, 8)
    m.skin(0.45, 0.72, 0.28).ink(col, ao).glow(vein > 0.3 ? pal.glow : null, vein * 0.32 * lit)
  }

  // Root-cradle nest basin + crystal-clear sanctuary eggs with blazing inner embryos!
  enterBody(m, [0, 0, 0], UP, 0.04, 0, 1)
  turned(m, [0, 0, 0], UP, 1, [[0, 0], [H * 0.3, H * 0.04], [H * 0.26, cradleY * 0.55], [H * 0.21, cradleY * 0.84], [0, cradleY * 0.76]], {
    sides: ctx.sides(12),
    paint: (v, a, p) => {
      const { col, ao } = barkInk(ctx, m, mixc(pal.base, pal.stemAt(0.4), v), p, v, 0.45 + 0.55 * v, 9)
      m.flex(0).skin(0.38, 0.65, 0.2).ink(col, ao).glow()
    },
  })
  m.at()

  const nEggs = plan === 'grove' ? 5 : 4
  for (let i = 0; i < nEggs; i++) {
    const a = leanA + (i / nEggs) * TAU + 0.35
    const rr = i === 0 ? 0 : H * 0.125
    const eggH = H * (i === 0 ? 0.25 : 0.19)
    const eggR = eggH * 0.42
    const eDir = outDir3(a, i === 0 ? 0.06 : 0.25)
    enterBody(m, [Math.cos(a) * rr, cradleY * 0.68, Math.sin(a) * rr], eDir, 0.04, 0, 1)
    // Ultra-clear glass egg shell (0 broad glow!)
    surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU, phi = v * Math.PI
      const r = eggR * Math.sin(phi) * mix(1.06, 0.86, v)
      return [Math.cos(ang) * r, (1 - Math.cos(phi)) * 0.5 * eggH, Math.sin(ang) * r]
    }, {
      loop: true, glass: true,
      paint: () => m.flex(0).skin(0.97, 0.98, 0.42).ink(mixc(pal.base, pal.disc, 0.28), 0.78).glow(),
    })
    // Blazing glowing golden-cyan inner embryo pearl!
    turned(m, [0, 0, 0], UP, eggR * 0.55, PROFILES.drop, {
      sides: 6, paint: v => m.flex(0).skin(0.88, 0.98, 0.3).ink(pal.glow2).glow(pal.glow2, (0.68 + 0.32 * v) * lit),
    })
  }
  m.at()

  const hubs = plan === 'grove'
    ? [
        { hub: [Math.cos(leanA) * H * 0.12, H * 0.62, Math.sin(leanA) * H * 0.12], roots: 4, boughs: 5 },
        { hub: [-Math.cos(leanA) * H * 0.18, H * 0.46, -Math.sin(leanA) * H * 0.18], roots: 3, boughs: 4 },
      ]
    : [{ hub: [Math.cos(leanA) * (plan === 'arch' ? H * 0.22 : 0), H * 0.58, Math.sin(leanA) * (plan === 'arch' ? H * 0.22 : 0)], roots: 6, boughs: 6 }]

  for (let hi = 0; hi < hubs.length; hi++) {
    const { hub, roots, boughs } = hubs[hi]
    for (let i = 0; i < roots; i++) {
      const a0 = leanA + (i / roots) * TAU + hi * 0.7
      const footR = H * rng.range(0.38, 0.48)
      const N = ctx.k(14, 9)
      const pts = []
      for (let j = 0; j <= N; j++) {
        const t = j / N
        const a = a0 + t * TAU * 0.42
        const r = footR * (1 - t) ** 1.05 + H * 0.12 * Math.sin(t * Math.PI)
        pts.push([hub[0] * t + Math.cos(a) * r, t * hub[1], hub[2] * t + Math.sin(a) * r])
      }
      pts[N] = hub
      stemTube(m, pts, {
        r0: H * 0.05, r1: H * 0.026, sides: ctx.sides(7), flex0: 0, flex1: 0.28, ph: 0,
        pivotFn: t => [hub[0] * t, t * hub[1], hub[2] * t], paint: paintGhostBark,
      })
    }
    for (let b = 0; b < boughs; b++) {
      const a = leanA + (b / boughs) * TAU + rng.range(-0.22, 0.22)
      const reach = H * rng.range(0.32, 0.48), lift = H * rng.range(0.24, 0.38)
      const N = ctx.k(10, 6)
      const pts = Array.from({ length: N + 1 }, (_, j) => {
        const t = j / N
        return [hub[0] + Math.cos(a) * reach * t, hub[1] + Math.sin(t * Math.PI * 0.76) * lift, hub[2] + Math.sin(a) * reach * t]
      })
      stemTube(m, pts, { r0: H * 0.028, r1: H * 0.008, sides: ctx.sides(6), flex0: 0.28, flex1: 0.44, ph: 0, paint: paintGhostBark })
      const nFil = Math.max(3, Math.min(6, Math.round(ctx.count(5) + 2)))
      for (let k = 0; k < nFil; k++) {
        const idx = Math.max(2, Math.min(N, Math.round(mix(2, N, k / Math.max(1, nFil - 1)))))
        const fLen = Math.min(pts[idx][1] - H * 0.32, H * rng.range(0.18, 0.32))
        if (fLen < H * 0.08) continue
        drawFilament(ctx, m, pts[idx], norm([Math.cos(a) * 0.18, -0.98, Math.sin(a) * 0.18]), fLen, H * 0.004, mix(0.28, 0.44, idx / N), 0, {
          droop: -0.15, curl: 0.24, swayAmp: H * 0.026, ph: 0, sides: 3, segs: 5,
          col0: pal.stemAt(0.6), col1: pal.tip, glowCol: pal.glow, glowAmt: 0.85, bead: true, beadR: H * 0.011,
        })
      }
    }
  }
}

function buildAnchorPod(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ mooring: 1, tandem: 1, spindle: 1 }))
  const leanA = rng.range(0, TAU)

  const drawFloatSac = (center, sacR, sacH, fl, ph, cables) => {
    for (let i = 0; i < cables; i++) {
      const a = leanA + (i / cables) * TAU + rng.range(-0.14, 0.14)
      const footR = H * rng.range(0.3, 0.44)
      const foot = [center[0] + Math.cos(a) * footR, 0, center[2] + Math.sin(a) * footR]
      const join = [center[0] + Math.cos(a) * sacR * 0.68, center[1] + sacH * 0.18, center[2] + Math.sin(a) * sacR * 0.68]
      const mid = lerp(foot, join, 0.5)
      anchorFoot(ctx, m, H, 'holdfast', { r: H * 0.04, origin: foot })
      stemTube(m, [foot, mid, join], {
        r0: H * 0.02, r1: H * 0.014, sides: ctx.sides(6), flex0: 0, flex1: fl, ph,
        paint: (t, ang, p) => {
          const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * TAU * 4), 6)
          const { col, ao } = barkInk(ctx, m, pal.stemAt(0.2 + t * 0.45), p, t, 0.55 + 0.45 * t, 9)
          m.skin(0.45, 0.72, 0.2).ink(col, ao).glow(pulse > 0.35 ? pal.glow : null, pulse * 0.35 * lit)
        },
      })
    }

    enterBody(m, center, UP, fl, ph, 1)
    // Crisp clear outer glass float (0 broad glow!) with dark meridian structural ribs
    surface(m, ctx.k(24, 14), ctx.k(14, 8), (u, v) => {
      const a = u * TAU, phi = v * Math.PI
      const ribs = 1 + 0.11 * Math.cos(a * 10) * Math.sin(phi)
      const r = sacR * Math.sin(phi) ** 0.8 * mix(0.86, 1.12, v) * ribs
      return [Math.cos(a) * r, (1 - Math.cos(phi)) * 0.5 * sacH, Math.sin(a) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const rib = Math.pow(Math.abs(Math.cos(u * TAU * 5)), 16)
        m.flex(0).skin(0.96, 0.98, 0.42).ink(mixc(pal.base, pal.disc, 0.28 + 0.3 * v), 0.78).glow(rib > 0.3 ? pal.glow : null, rib * 0.32 * lit)
      },
    })
    // Blazing glowing inner gas-core pearl!
    turned(m, [0, sacH * 0.06, 0], UP, sacR * 0.54, PROFILES.ball, {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.88, 0.98, 0.35).ink(pal.glow2).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
    turned(m, [0, sacH * 0.92, 0], UP, sacR * 0.34, [[0, 0], [0.7, 0.18], [0.55, 0.6], [0.85, 0.95], [0.45, 0.9], [0, 0.35]], {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.5, 0.78, 0.25).ink(mixc(pal.stem, pal.tip, v), 0.55 + 0.45 * v).glow(v > 0.7 ? pal.glow : null, smooth(0.7, 1, v) * 0.45 * lit),
    })
    m.at()

    for (let i = 0; i < 6; i++) {
      const a = leanA + (i / 6) * TAU + 0.5
      const attach = [center[0] + Math.cos(a) * sacR * 0.42, center[1] + sacH * 0.1, center[2] + Math.sin(a) * sacR * 0.42]
      drawFilament(ctx, m, attach, DOWN, H * rng.range(0.18, 0.28), H * 0.007, fl, ph, {
        droop: 0.7, curl: 0.35, swayAmp: H * 0.06, ph: i * 0.16, sides: 3, segs: 5,
        col0: pal.stemAt(0.55), col1: pal.tip, glowCol: pal.glow2, glowAmt: 0.85, bead: true, beadR: H * 0.014,
      })
    }
  }

  if (plan === 'spindle') {
    drawFloatSac([0, H * 0.4, 0], H * 0.24, H * 0.6, 0.3, 0, 5)
  } else if (plan === 'tandem') {
    drawFloatSac([0, H * 0.56, 0], H * 0.31, H * 0.42, 0.3, 0, 5)
    drawFloatSac([Math.cos(leanA) * H * 0.34, H * 0.34, Math.sin(leanA) * H * 0.34], H * 0.2, H * 0.28, 0.24, 0.35, 3)
  } else {
    drawFloatSac([0, H * 0.56, 0], H * 0.34, H * 0.44, 0.32, 0, 6)
  }
}

// ============================================================================
// ARCHETYPE 6: CLASSIC SCI-FI LEGENDS (2 iconic families)
// ============================================================================

function buildWalkerHunter(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ stalker: 1, rearing: 1, croucher: 1 }))
  const hipY = H * (plan === 'croucher' ? 0.28 : plan === 'rearing' ? 0.44 : 0.38)
  const neckTopY = H * (plan === 'croucher' ? 0.58 : plan === 'rearing' ? 0.84 : 0.74)
  const hubFlex = 0.16, topFlex = 0.32
  const aimA = rng.range(0, TAU)
  ctx.body = { c: [0, H * 0.45, 0], r: H * 0.48 }

  const hipPt = [0, hipY, 0]
  const nLegs = plan === 'rearing' ? 4 : 3
  for (let i = 0; i < nLegs; i++) {
    const a = aimA + (i / nLegs) * TAU + (i === 0 ? 0 : rng.range(-0.18, 0.18))
    const stride = i === 0 ? 1.18 : 0.94
    const footR = H * (plan === 'croucher' ? 0.44 : 0.34) * stride
    const kneeR = footR * 0.68
    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const knee = [Math.cos(a) * kneeR, hipY * (plan === 'croucher' ? 1.15 : 0.76), Math.sin(a) * kneeR]
    stemTube(m, [foot, knee, hipPt], {
      r0: H * 0.032, r1: H * 0.052, sides: ctx.sides(7), flex0: 0, flex1: hubFlex, ph: 0,
      section: ang => 1 + 0.14 * Math.cos(ang * 4),
      paint: (t, ang, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.12 + t * 0.45), p, t, 0.45 + 0.55 * t, 9)
        m.skin(0.32, 0.62, 0.12).ink(col, ao).glow()
      },
    })
    enterBody(m, foot, UP, 0, 0, 1)
    turned(m, [0, 0, 0], UP, H * 0.054, [[0, 0], [1, 0.15], [0.7, 0.5], [0, 0.72]], {
      sides: 6, paint: v => m.flex(0).skin(0.28, 0.55).ink(pal.base, 0.5 + 0.5 * v).glow(),
    })
    m.at()
  }

  const fwdX = Math.cos(aimA), fwdZ = Math.sin(aimA)
  const reachFwd = H * (plan === 'croucher' ? 0.24 : plan === 'rearing' ? 0.08 : 0.14)
  const neckPts = [
    hipPt,
    [fwdX * reachFwd * 0.35, mix(hipY, neckTopY, 0.45), fwdZ * reachFwd * 0.35],
    [fwdX * reachFwd * 0.75, mix(hipY, neckTopY, 0.85), fwdZ * reachFwd * 0.75],
    [fwdX * reachFwd, neckTopY, fwdZ * reachFwd],
  ]
  stemTube(m, neckPts, {
    radius: t => H * mix(0.085, 0.048, t) * (1 + 0.18 * Math.sin(t * Math.PI * 5)),
    sides: ctx.sides(9), flex0: hubFlex, flex1: topFlex, ph: 0,
    paint: (t, ang, p) => {
      const seg = Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 10), 6)
      const { col, ao } = barkInk(ctx, m, pal.stemAt(0.22 + t * 0.45), p, t, 0.45 + 0.55 * (1 - seg * 0.4), 9)
      m.skin(0.36, 0.68, 0.16).ink(col, ao).glow(seg > 0.35 ? pal.glow : null, seg * 0.25 * lit)
    },
  })

  const bellBase = neckPts[neckPts.length - 1]
  const bellDir = norm([fwdX * (plan === 'croucher' ? 0.82 : 0.55), plan === 'croucher' ? 0.56 : 0.82, fwdZ * (plan === 'croucher' ? 0.82 : 0.55)])
  const bellR = H * (plan === 'croucher' ? 0.26 : 0.22)
  const bellL = H * 0.3
  enterBody(m, bellBase, bellDir, topFlex, 0, 1)
  surface(m, ctx.k(20, 12), ctx.k(10, 6), (u, v) => {
    const a = u * TAU
    const flare = mix(H * 0.046, bellR, smooth(0, 0.92, v) ** 0.75) * (1 + 0.11 * Math.cos(a * 8) * v)
    return [Math.cos(a) * flare, v * bellL, Math.sin(a) * flare]
  }, {
    loop: true, thin: true,
    paint: (u, v, p) => {
      const stripe = Math.pow(Math.abs(Math.cos(u * TAU * 4)), 8)
      const throat = smooth(0.45, 0.02, v)
      const { col, ao } = barkInk(ctx, m, mixc(pal.throat, pal.disc, v), p, v, 0.42 + 0.58 * v, 9)
      m.flex(0).skin(0.48, 0.78, 0.22).ink(col, ao).glow((throat > 0.1 || stripe > 0.4) ? (throat > 0.2 ? pal.glow2 : pal.glow) : null, (throat * 0.58 + stripe * 0.22) * lit)
    },
  })
  turned(m, [0, bellL * 0.04, 0], UP, bellR * 0.32, PROFILES.club, {
    sides: 6, paint: v => m.flex(0).skin(0.88, 0.98, 0.35).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
  })
  const nTeeth = 12
  for (let i = 0; i < nTeeth; i++) {
    const a = (i / nTeeth) * TAU
    const tBase = [Math.cos(a) * bellR * 0.92, bellL * 0.95, Math.sin(a) * bellR * 0.92]
    const tMid = [Math.cos(a) * bellR * 0.72, bellL * 1.18, Math.sin(a) * bellR * 0.72]
    const tTip = [Math.cos(a) * bellR * 0.48, bellL * 1.12, Math.sin(a) * bellR * 0.48]
    tube(m, [tBase, tMid, tTip], {
      sides: 4, keepRoot: true, cap: 'point', radius: t => H * mix(0.015, 0.002, t),
      paint: t => m.flex(0).skin(0.35, 0.95, 0.18).ink(mixc([0.75, 0.72, 0.65], [0.98, 0.96, 0.92], t), 0.6 + 0.4 * t).glow(t > 0.7 ? pal.glow2 : null, smooth(0.7, 1, t) * 0.35 * lit),
    })
  }
  m.at()

  const nWhips = plan === 'croucher' ? 8 : 6
  for (let i = 0; i < nWhips; i++) {
    const a = aimA + (i / nWhips) * TAU + 0.2
    drawFilament(ctx, m, bellBase, norm([Math.cos(a) * 0.88, 0.14, Math.sin(a) * 0.88]), H * rng.range(0.42, 0.64), H * 0.013, topFlex, 0, {
      droop: 0.48, curl: 0.65, swayAmp: H * 0.085, ph: i * 0.14, sides: 4, segs: ctx.k(9, 5),
      col0: pal.stemAt(0.3), col1: pal.glow2, glowCol: pal.glow, glowAmt: 0.78, bead: true, beadR: H * 0.015,
    })
  }
}

function buildTelvanni(ctx, m) {
  const { rng, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ wizard: 1, twin: 1, cascade: 1 }))
  const leanA = rng.range(0, TAU)
  anchorFoot(ctx, m, H, 'buttress', { r: H * 0.16 })

  const drawWizardCap = (capBase, dir, capR, capH, fl, ph) => {
    enterBody(m, capBase, dir, fl, ph, 1)
    surface(m, ctx.k(26, 14), ctx.k(12, 7), (u, v) => {
      const a = u * TAU
      const pleat = 1 + 0.12 * Math.cos(a * 12) * smooth(0.25, 1, v)
      const r = capR * (v ** 1.25) * pleat
      const y = capH * (1 - v) ** 1.35 - capH * 0.18 * smooth(0.65, 1, v)
      const tipCurl = (1 - v) ** 2.2 * capR * 0.18
      return [Math.cos(a) * r + tipCurl, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const pleat = 0.5 + 0.5 * Math.cos(u * TAU * 12)
        const rim = smooth(0.84, 1, v)
        const { col, ao } = barkInk(ctx, m, mixc(pal.disc, pal.stem, v * 0.45), p, v, 0.42 + 0.58 * pleat, 8)
        m.flex(0).skin(0.32, 0.55, 0.14).ink(col, ao).glow(rim > 0.15 ? pal.glow2 : null, rim * 0.35 * lit)
      },
    })
    m.at()
  }

  const drawLanternPod = (armEnd, podR, endFlex, ph) => {
    const podH = podR * 1.85
    enterBody(m, armEnd, UP, endFlex, ph, 1)
    surface(m, ctx.k(14, 8), ctx.k(10, 6), (u, v) => {
      const ang = u * TAU, phi = v * Math.PI
      const ribs = 1 + 0.12 * Math.cos(ang * 6) * Math.sin(phi)
      const r = podR * Math.sin(phi) ** 0.8 * ribs
      return [Math.cos(ang) * r, (1 - Math.cos(phi)) * 0.5 * podH, Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const win = Math.pow(Math.abs(Math.sin(u * TAU * 3)), 4) * smooth(0.24, 0.45, v) * smooth(0.82, 0.55, v)
        const { col, ao } = barkInk(ctx, m, mixc(pal.stem, pal.tip, win * 0.85), p, v, 0.48 + 0.52 * win, 9)
        m.flex(0).skin(0.35 + win * 0.55, 0.65 + win * 0.3, 0.15).ink(col, ao).glow(win > 0.15 ? pal.glow2 : null, win * 0.92 * lit)
      },
    })
    turned(m, [0, podH * 0.76, 0], UP, podR * 1.25, [[0, 0], [1.05, 0.04], [0.72, 0.42], [0.28, 0.85], [0, 1.15]], {
      sides: ctx.sides(10),
      paint: (v, a, p) => {
        const { col, ao } = barkInk(ctx, m, mixc(pal.disc, pal.stem, v), p, v, 0.45 + 0.55 * v, 9)
        m.flex(0).skin(0.32, 0.52, 0.12).ink(col, ao).glow()
      },
    })
    m.at()
  }

  const towerH = H * 0.82, towerFlex = 0.16, N = ctx.k(20, 12)
  const pts = Array.from({ length: N + 1 }, (_, j) => {
    const t = j / N, spiralA = leanA + t * TAU * 0.85
    const sw = H * 0.055 * Math.sin(t * Math.PI)
    return [Math.cos(spiralA) * sw, t * towerH, Math.sin(spiralA) * sw]
  })
  stemTube(m, pts, {
    radius: t => H * mix(0.155, 0.072, t ** 0.85) * (1 + 0.14 * Math.sin(t * Math.PI * 2.5)),
    sides: ctx.sides(14), flex0: 0, flex1: towerFlex, ph: 0, twist: 2.2,
    section: a => 1 + 0.15 * Math.cos(a * 7),
    paint: (t, a, p) => {
      const rib = 0.5 + 0.5 * Math.cos(a * 7)
      const { col, ao } = barkInk(ctx, m, pal.stemAt(0.12 + t * 0.55), p, t, 0.38 + 0.62 * rib, 8)
      m.skin(0.24, 0.44, 0.1).ink(col, ao).glow()
    },
  })
  drawWizardCap(pts[N], outDir3(leanA, 0.12), H * 0.36, H * 0.26, towerFlex, 0)

  if (plan === 'twin') {
    const sideA = leanA + Math.PI * 0.8
    const foot2 = [Math.cos(sideA) * H * 0.26, 0, Math.sin(sideA) * H * 0.26]
    anchorFoot(ctx, m, H, 'buttress', { r: H * 0.1, origin: foot2 })
    const pts2 = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11
      return [foot2[0] + Math.cos(sideA) * H * 0.08 * t, t * H * 0.56, foot2[2] + Math.sin(sideA) * H * 0.08 * t]
    })
    stemTube(m, pts2, {
      r0: H * 0.095, r1: H * 0.048, sides: ctx.sides(10), flex0: 0, flex1: 0.14, ph: 0.2, twist: -1.8,
      section: a => 1 + 0.14 * Math.cos(a * 6),
      paint: (t, a, p) => {
        const rib = 0.5 + 0.5 * Math.cos(a * 6)
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.14 + t * 0.5), p, t, 0.4 + 0.6 * rib, 8)
        m.skin(0.24, 0.44, 0.1).ink(col, ao).glow()
      },
    })
    drawWizardCap(pts2[pts2.length - 1], outDir3(sideA, 0.18), H * 0.25, H * 0.18, 0.14, 0.2)
    // Organic skybridge linking twin towers
    const bA = samplePath(pts, 0.45), bB = samplePath(pts2, 0.65), bM = lerp(bA, bB, 0.5); bM[1] -= H * 0.04
    stemTube(m, [bA, bM, bB], {
      r0: H * 0.036, r1: H * 0.032, sides: 7, flex0: 0.08, flex1: 0.1, ph: 0,
      paint: (t, a, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.3), p, t, 0.55 + 0.45 * t, 9)
        m.skin(0.26, 0.46, 0.1).ink(col, ao).glow()
      },
    })
  } else if (plan === 'cascade') {
    drawWizardCap(samplePath(pts, 0.64), outDir3(leanA + 2, 0.16), H * 0.28, H * 0.18, 0.11, 0.15)
    drawWizardCap(samplePath(pts, 0.4), outDir3(leanA - 2, 0.18), H * 0.22, H * 0.14, 0.07, 0.3)
  }

  const nPods = plan === 'twin' ? 4 : 5
  for (let i = 0; i < nPods; i++) {
    const t = mix(0.26, 0.78, i / (nPods - 1))
    const pt = samplePath(pts, t)
    const fl = t * towerFlex
    const a = leanA + i * GOLDEN + 0.4
    const armL = H * mix(0.29, 0.19, i / nPods)
    const armEnd = add(pt, [Math.cos(a) * armL, armL * 0.26, Math.sin(a) * armL])
    const armMid = lerp(pt, armEnd, 0.5); armMid[1] -= armL * 0.12
    const endFlex = clamp(fl + 0.08, 0, 0.28)
    stemTube(m, [pt, armMid, armEnd], {
      r0: H * 0.042, r1: H * 0.026, sides: ctx.sides(7), flex0: fl, flex1: endFlex, ph: 0,
      paint: (u, ang, p) => {
        const { col, ao } = barkInk(ctx, m, pal.stemAt(0.25 + u * 0.4), p, u, 0.5 + 0.5 * u, 9)
        m.skin(0.26, 0.46, 0.1).ink(col, ao).glow()
      },
    })
    drawLanternPod(armEnd, H * mix(0.095, 0.072, i / nPods), endFlex, 0)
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
