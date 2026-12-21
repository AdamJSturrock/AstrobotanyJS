// Parametric Fur, Wool, Fleece, Feather & Mane Flora Engine for AstrobotanyJS.
// Supports 7 tactile fur textures:
//   'shag' | 'curly' | 'plush' | 'mane' | 'feather' | 'caterpillar' | 'frostfur'
// and 8 distinct botanical silhouettes (each with 4 seed-driven architectural plans):
//   'dome' | 'yetiTree' | 'caterpillarSpire' | 'pompomBush' | 'maneTower' | 'fleeceVine' | 'plushCactus' | 'mothPlume'
//
// Zero-tear animation guarantee:
//   Every structural trunk, limb, dome, or bulb uses per-ring m.root(q, UP, false).bind(flexAtNode, ph).flex(0).
//   Every fur lock, fleece ringlet, plush tuft, whisker, frost prism, or feather barb rooted at point q embeds slightly
//   inside the skin and uses the EXACT same m.bind(flexAtNode, ph) while starting its own m.flex(hairAmp, v, hairPh)
//   at v = 0 (along = 0 at root -> 1 at tip), so every hair root stays 100% welded to the skin as tips ripple in wind.
import { add, clamp, cross, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, spiral, surface, tube, turned } from '../core/shapes.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]

const safeNorm = (v, fallback = UP) => {
  const l = len(v)
  return l > 1e-6 ? mul(v, 1 / l) : fallback
}
const tint = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
const darken = (c, k) => [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]

/** Record minimal rootstock stub and grow natural grounding roots at y = 0 (never spiderweb). */
function groundRoots(ctx, m, H, r, style = 'sprawl') {
  if (style === 'none') return
  const safeStyle = style === 'web' ? 'sprawl' : style
  const sk = {
    limbs: [{
      nodes: [
        { p: [0, 0, 0], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [0, Math.max(r * 1.1, H * 0.14), 0], r: r * 0.72, t: 0.14, flex: 0.04, phase: 0, len: H * 0.14, u: 1 },
      ],
      depth: 0, dir: UP,
    }],
    tips: [], height: H, length: H,
  }
  const fn = ROOTS[safeStyle] ?? ROOTS.sprawl
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  m.at()
}

/**
 * Sleek tapered thin ribbon strip (2 segs = 3 tris, 3 segs = 5 tris, 4 segs = 7 tris).
 * Guaranteed unit normals even on tight curls; v runs 0 (root) -> 1 (tip).
 */
function furRibbon(m, pts, sides, widths, paint) {
  const k = pts.length, last = k - 1
  if (k < 3) return
  m.thin(true)
  const base = m.n
  for (let j = 0; j < last; j++) {
    const t = sub(pts[j + 1], pts[Math.max(0, j - 1)])
    const s = sides[j]
    const nn = safeNorm(cross(s, t), UP)
    const hw = j === 0 ? widths[0] * 0.34 : widths[j], p = pts[j]
    paint(j / last, p)
    m.v(p[0] - s[0] * hw, p[1] - s[1] * hw, p[2] - s[2] * hw, nn[0], nn[1], nn[2])
    m.v(p[0] + s[0] * hw, p[1] + s[1] * hw, p[2] + s[2] * hw, nn[0], nn[1], nn[2])
  }
  const tp = pts[last]
  const tn = safeNorm(cross(sides[last - 1], sub(tp, pts[last - 1])), UP)
  paint(1, tp)
  const tip = m.v(tp[0], tp[1], tp[2], tn[0], tn[1], tn[2])
  for (let j = 0; j < last - 1; j++) {
    const r0 = base + j * 2, r1 = r0 + 2
    m.quad(r0, r1, r1 + 1, r0 + 1)
  }
  const rL = base + (last - 1) * 2
  m.tri(rL, tip, rL + 1)
  m.thin(false)
}

/**
 * Sleek 3-sided tapered crystalline prism (solid outward-facing normals, 9 tris for 2 rings + tip).
 * Used for frostfur crystal needles & faceted guard quills.
 */
function furPrism(m, pts, radii, paint) {
  const k = pts.length, last = k - 1
  if (k < 3) return
  m.thin(false)
  const base = m.n
  let X = null
  for (let j = 0; j < last; j++) {
    const p = pts[j]
    const T = safeNorm(sub(pts[j + 1], pts[Math.max(0, j - 1)]), UP)
    if (!X) X = perp(T)
    else X = safeNorm(sub(X, mul(T, dot(X, T))), perp(T))
    const Z = safeNorm(cross(X, T), perp(T))
    const rad = radii[j]
    paint(j / last, p)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU, ca = Math.cos(a), sa = Math.sin(a)
      const nx = X[0] * ca + Z[0] * sa, ny = X[1] * ca + Z[1] * sa, nz = X[2] * ca + Z[2] * sa
      m.v(p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad, nx, ny, nz)
    }
  }
  const tp = pts[last]
  const tn = safeNorm(sub(tp, pts[last - 1]), UP)
  paint(1, tp)
  const tip = m.v(tp[0], tp[1], tp[2], tn[0], tn[1], tn[2])
  for (let j = 0; j < last - 1; j++) {
    const r0 = base + j * 3, r1 = r0 + 3
    for (let i = 0; i < 3; i++) {
      const n = (i + 1) % 3
      m.quad(r0 + i, r1 + i, r1 + n, r0 + n)
    }
  }
  const rL = base + (last - 1) * 3
  for (let i = 0; i < 3; i++) m.tri(rL + i, tip, rL + (i + 1) % 3)
}

/** Two-tone alien coat marking evaluator: returns { dark, light, spot } in 0..1. */
function coatPattern(p, H, s, pattern, scale, seed) {
  const sc = (scale ?? 1.1) / Math.max(0.15, H)
  const x = p[0] * sc, y = p[1] * sc, z = p[2] * sc
  if (pattern === 'bands') {
    const b = s.band ?? (0.5 + 0.5 * Math.sin((s.t ?? y) * TAU * 4.5 + seed))
    return { dark: smooth(0.55, 0.25, b), light: smooth(0.45, 0.78, b), spot: smooth(0.65, 0.95, b) }
  }
  if (pattern === 'stripes') {
    const w = fbm(x * 3.1 + seed, y * 2.2, z * 3.1 + seed, 2) * 0.45
    const v = Math.sin((x * 5.2 + y * 2.8 + w * 2.4) * Math.PI)
    return { dark: smooth(0.08, 0.62, -v), light: smooth(0.08, 0.62, v), spot: smooth(0.42, 0.92, v) }
  }
  if (pattern === 'rosettes') {
    const [f1] = cells(x * 3.8 + seed, y * 3.2, z * 3.8 + seed)
    const ring = smooth(0.17, 0.27, f1) * (1 - smooth(0.3, 0.42, f1))
    const core = 1 - smooth(0.15, 0.25, f1)
    const ground = smooth(0.36, 0.48, f1)
    return { dark: ring, light: ground, spot: core }
  }
  if (pattern === 'dapple') {
    const n = fbm(x * 3.6 + seed, y * 3.2 + seed * 0.3, z * 3.6 + seed, 3)
    return { dark: smooth(0.05, 0.36, -n), light: smooth(0.05, 0.36, n), spot: smooth(0.18, 0.48, n) }
  }
  if (pattern === 'frost') {
    const top = smooth(0.25, 0.95, clamp(p[1] / Math.max(0.1, H)))
    const n = fbm(x * 4.2 + seed, y * 4.2, z * 4.2 + seed, 2)
    return { dark: smooth(0.6, 0.1, top + n * 0.2), light: smooth(0.2, 0.85, top + n * 0.25), spot: smooth(0.55, 0.95, top + n * 0.3) }
  }
  if (pattern === 'iridescent') {
    const wave = 0.5 + 0.5 * Math.sin((s.t ?? y) * 11 + (s.u ?? 0) * TAU * 2 + seed)
    return { dark: 0.22 * (1 - wave), light: 0.45 + 0.55 * wave, spot: smooth(0.58, 0.95, wave) }
  }
  const grad = clamp((s.t ?? p[1] / Math.max(0.1, H)) * 0.85 + 0.15)
  const mottle = 0.5 + 0.5 * fbm(x * 3.2 + seed, y * 3.2, z * 3.2 + seed, 2)
  return { dark: 0.38 * (1 - grad * 0.7) + 0.18 * (1 - mottle), light: grad * 0.75 + mottle * 0.25, spot: smooth(0.66, 1, grad * 0.8 + mottle * 0.2) }
}

/** Resolve root/mid/tip colors and material properties for a hair sample, enriched with ctx.mark(). */
function furPalette(ctx, pat, texture, s) {
  const { pal } = ctx
  const darkRoot = darken(tint(pal.base, pal.stem, 0.22), 0.72)
  const lightRoot = tint(pal.stem, pal.top, 0.42)
  const darkTip = tint(pal.stemAt(0.45), pal.disc, 0.42)
  const lightTip = tint(pal.discAt(0.68), pal.rim, 0.52)
  const tone = clamp(pat.light * 0.8 + pat.spot * 0.65 - pat.dark * 0.65 + 0.18)

  let rootC = tint(darkRoot, lightRoot, tone)
  let tipC = tint(darkTip, lightTip, tone)
  let glowC = pat.spot > 0.42 ? pal.glow2 : pal.glow
  let soft = 0.76, gloss = 0.3, pearl = 0.08

  if (texture === 'curly') {
    rootC = darken(tint(pal.base, pal.stem, 0.32 + tone * 0.3), 0.78)
    tipC = tint(pal.discAt(0.55), pal.thread, 0.42 + pat.spot * 0.35)
    soft = 0.82; gloss = 0.2; pearl = 0.06
  } else if (texture === 'plush') {
    if (pat.spot > 0.08) tipC = tint(tipC, tint(pal.discAt(0.72), pal.tip, 0.48), clamp(pat.spot * 0.78))
    soft = 0.84; gloss = 0.24; pearl = 0.1
  } else if (texture === 'mane') {
    rootC = darken(tint(pal.base, pal.throat, 0.48), 0.76)
    tipC = s.zone === 'whisker' ? tint(pal.thread, pal.tip, 0.62) : tint(pal.discAt(0.7), pal.rim, 0.62)
    glowC = s.zone === 'whisker' ? pal.glow2 : pal.glow
    soft = 0.78; gloss = 0.5; pearl = 0.22
  } else if (texture === 'feather') {
    rootC = darken(tint(pal.base, pal.stem, 0.52), 0.78)
    tipC = s.zone === 'eyeFringe'
      ? tint(pal.discAt(0.72), pal.rim, 0.68)
      : s.zone === 'barbule'
        ? tint(pal.top, pal.rim, 0.55)
        : tint(pal.top, pal.discAt(0.65), 0.55 + pat.light * 0.35)
    glowC = s.zone === 'eyeFringe' ? pal.glow2 : pal.glow
    soft = 0.65; gloss = 0.62; pearl = 0.58
  } else if (texture === 'caterpillar') {
    const hi = s.zone === 'dorsal' ? 1 : pat.spot
    rootC = darken(tint(pal.base, pal.stem, 0.32), 0.74)
    tipC = hi > 0.48 ? tint(pal.tip, pal.rim, 0.58) : tint(pal.base, pal.top, 0.48)
    glowC = s.zone === 'dorsal' ? pal.glow2 : pal.glow
    soft = 0.75; gloss = 0.34; pearl = 0.14
  } else if (texture === 'frostfur') {
    rootC = darken(tint(pal.base, pal.top, 0.38), 0.78)
    tipC = tint(pal.rim, pal.thread, 0.72)
    glowC = pal.glow
    soft = 0.58; gloss = 0.86; pearl = 0.42
  }

  // Apply species-wide organic coat marking (mottled / spotted / marbled / banded)
  rootC = ctx.mark(rootC, s.p, (s.t ?? 0.3) * 0.7)
  tipC = ctx.mark(tipC, s.p, clamp((s.t ?? 0.5) + 0.15))
  return { rootC, tipC, glowC, soft, gloss, pearl }
}

/**
 * Draw parametric fur/fleece/plume/plush coat across a set of host surface samples.
 * Every hair roots slightly inside the host skin and inherits the exact host (s.flex, s.phase)
 * while applying its own ripple m.flex(hairAmp, v, hairPh) starting at v = 0 (zero tear!).
 */
export function drawFurCoat(ctx, m, samples, opts = {}) {
  const { rng, pal, lit, height: H, detail } = ctx
  const texture = opts.texture ?? 'shag'
  const pattern = opts.pattern ?? 'solid'
  const patternScale = opts.patternScale ?? 1.15
  const seed = opts.seed ?? rng.range(0, 60)
  const lenScale = (opts.furLen ?? 1) * clamp(ctx.g.coverLength ?? 1, 0.4, 2.2)
  const widthBoost = mix(1.26, 1.0, detail)
  const glowBoost = Math.min(opts.glow ?? 0.45, 0.55)
  const curlTurns = opts.curlTurns ?? clamp((ctx.g.curl ?? 0.75) * 1.45, 0.75, 1.85)
  const isWater = !!opts.water

  const furFrom = m.n
  m.head(false)
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]
    const n = safeNorm(s.n, UP)
    const tang = safeNorm(sub(s.dir ?? UP, mul(n, dot(s.dir ?? UP, n))), perp(n))
    const pat = coatPattern(s.p, H, s, pattern, patternScale, seed)
    const { rootC, tipC, glowC, soft, gloss, pearl } = furPalette(ctx, pat, texture, s)

    // Embed hair root right inside host skin (<= 0.008 H) so every hair intersects its parent surface cleanly!
    const embed = Math.min((s.r ?? H * 0.08) * 0.14, H * 0.008)
    const r0 = mad(s.p, n, -embed)
    const rootP = [r0[0], Math.max(0.002 * H, r0[1]), r0[2]]
    const hairPh = (s.phase ?? 0) + ((s.u ?? i * 0.13) * 0.47 + (s.t ?? 0) * 0.35)
    const localLen = (s.hairLen ?? 1) * lenScale * rng.range(0.78, 1.24)
    const liftAxis = safeNorm(add(mul(n, 0.78), mul(tang, 0.35)), UP)
    const aoBase = ctx.ground(rootP)

    m.at().root(rootP, liftAxis, true)
    m.held = true

    if (texture === 'shag') {
      // Long cascading shaggy locks draping downwards with soft organic S-waves.
      const L = H * 0.175 * localLen
      const hw0 = clamp(H * 0.014, 0.0038, H * 0.03) * widthBoost * (s.widthScale ?? 1) * rng.range(0.85, 1.2)
      const segs = detail > 0.45 ? 3 : 2
      const droop = opts.shagDroop ?? 0.88
      const side0 = safeNorm(cross(n, UP), perp(n))
      const rollA = rng.range(-0.45, 0.45)
      let p = rootP
      let d = safeNorm(add(mul(n, 0.72), add(mul(tang, 0.24), mul(DOWN, 0.28 * droop))), n)
      const goal = safeNorm(add(mul(DOWN, droop), add(mul(n, 0.22), mul(tang, 0.2))), DOWN)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        const wave = Math.sin(q * Math.PI * 1.8 + i * 1.1) * L * 0.08
        const sVec = safeNorm(rotate(side0, d, rollA + q * 0.35), perp(d))
        p = add(mad(p, d, L / segs), mul(sVec, wave))
        if (p[1] < 0.004 * H) p = [p[0], 0.004 * H, p[2]]
        pts.push(p)
        sides.push(sVec)
        widths.push(hw0 * (1 - ((k - 1) / segs) * 0.6))
        d = safeNorm(steer(d, goal, 0.92 / segs), goal)
      }
      const amp = Math.min(H * 0.14, L * (isWater ? 0.52 : 0.36))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.1, 0.92, v))
        const gA = smooth(0.68, 1, v) * glowBoost * 0.52 * (0.4 + 0.6 * pat.light) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, aoBase * (0.34 + 0.66 * v)).glow(glowC, clamp(gA, 0, 0.42))
      })
    } else if (texture === 'curly') {
      // Tight spiralling curly mohair / sheep-fleece ringlets coiled in 3D helices.
      const L = H * 0.125 * localLen
      const coilR = L * mix(0.26, 0.38, rng.next())
      const hw0 = clamp(H * 0.0185, 0.0042, H * 0.036) * widthBoost * (s.widthScale ?? 1)
      const segs = detail > 0.4 ? 4 : 3
      const axis = safeNorm(add(mul(n, 0.78), add(mul(DOWN, 0.22), mul(tang, 0.18))), n)
      const uAx = perp(axis), vAx = safeNorm(cross(axis, uAx), perp(axis))
      const hand = (i & 1) ? 1 : -1
      const a0 = rng.range(0, TAU)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        const ang = a0 + hand * q * TAU * curlTurns
        const rad = coilR * Math.sin(q * Math.PI * 0.88 + 0.18)
        const off = add(mul(uAx, Math.cos(ang) * rad), mul(vAx, Math.sin(ang) * rad))
        let p = add(mad(rootP, axis, L * q), off)
        if (p[1] < 0.004 * H) p = [p[0], 0.004 * H, p[2]]
        pts.push(p)
        const sVec = safeNorm(add(mul(uAx, -Math.sin(ang)), mul(vAx, Math.cos(ang))), uAx)
        sides.push(sVec)
        widths.push(hw0 * mix(1.0, 0.46, (k - 1) / segs))
      }
      const amp = Math.min(H * 0.075, L * 0.32)
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.12, 0.9, v))
        const gA = smooth(0.72, 1, v) * glowBoost * 0.45 * (0.35 + 0.65 * pat.spot) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, aoBase * (0.38 + 0.62 * v)).glow(glowC, clamp(gA, 0, 0.35))
      })
    } else if (texture === 'plush') {
      // Dense soft velvet pile & subtle arched guard tufts hugging limbs/domes/cacti.
      const isGuard = s.zone === 'guard' || s.zone === 'rib' || s.zone === 'tip'
      const L = H * (isGuard ? 0.12 : 0.088) * localLen
      const hw0 = clamp(H * (isGuard ? 0.0125 : 0.0185), 0.0038, H * 0.036) * widthBoost * (s.widthScale ?? 1)
      const segs = 2
      const lift = isGuard ? 0.78 : (opts.plushLift ?? 0.56)
      const sVec0 = safeNorm(cross(tang, n), perp(n))
      let p = rootP
      let d = safeNorm(add(mul(n, lift), mul(tang, 1 - lift * 0.42)), n)
      const goal = safeNorm(add(mul(tang, 0.82), mul(n, lift * 0.5)), tang)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        p = mad(p, d, L / segs)
        if (p[1] < 0.004 * H) p = [p[0], 0.004 * H, p[2]]
        pts.push(p)
        sides.push(safeNorm(rotate(sVec0, d, (k - 1) * 0.3 * ((i & 1) ? 1 : -1)), sVec0))
        widths.push(hw0 * (1 - ((k - 1) / segs) * 0.52))
        d = safeNorm(steer(d, goal, 0.65 / segs), goal)
      }
      const amp = Math.min(H * 0.09, L * (isWater ? 0.62 : 0.44))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.1, 0.92, v))
        const gA = smooth(0.65, 1, v) * glowBoost * (isGuard ? 0.68 : (0.22 + 0.38 * pat.spot)) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, aoBase * (0.38 + 0.62 * v)).glow(glowC, clamp(gA, 0, 0.48))
      })
    } else if (texture === 'mane') {
      // Dramatic radial lion-mane collars & glowing fiber-optic whisker filaments!
      const isWhisker = s.zone === 'whisker'
      const isCollar = s.zone === 'collar' || s.zone === 'head'
      const L = H * (isWhisker ? 0.28 : isCollar ? 0.24 : 0.13) * localLen
      const hw0 = clamp(H * (isWhisker ? 0.0072 : isCollar ? 0.018 : 0.015), 0.0028, H * 0.036) * widthBoost * (s.widthScale ?? 1)
      const segs = isWhisker ? 3 : (detail > 0.4 ? 3 : 2)
      const sVec0 = safeNorm(cross(n, UP), perp(n))
      let p = rootP
      let d = safeNorm(add(mul(n, 0.88), add(mul(tang, isCollar ? 0.28 : 0.15), mul(UP, isWhisker ? 0.22 : -0.1))), n)
      const goal = isWhisker
        ? safeNorm(add(mul(n, 0.82), mul(DOWN, 0.38)), n)
        : safeNorm(add(mul(n, 0.58), add(mul(DOWN, isCollar ? 0.46 : 0.72), mul(tang, 0.25))), n)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        p = mad(p, d, L / segs)
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        sides.push(safeNorm(rotate(sVec0, d, q * 0.4 * ((i & 1) ? 1 : -1)), sVec0))
        // Fiber-optic whiskers flare into a glowing diamond bead right before their sharp tip (continuous, 0% tear!).
        const w = isWhisker
          ? (k === segs ? hw0 * 2.1 : hw0 * mix(1.0, 0.52, (k - 1) / segs))
          : hw0 * (1 - ((k - 1) / segs) * 0.58)
        widths.push(w)
        d = safeNorm(steer(d, goal, 0.8 / segs), goal)
      }
      const amp = Math.min(H * 0.16, L * (isWhisker ? 0.52 : 0.36))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.08, 0.9, v))
        const tipFlash = isWhisker ? smooth(0.68, 1, v) * 0.95 : smooth(0.66, 1, v) * glowBoost * 0.58
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, isWhisker ? 0.9 : gloss, isWhisker ? 0.45 : pearl).ink(c, aoBase * (0.36 + 0.64 * v)).glow(glowC, clamp(tipFlash * lit, 0, isWhisker ? 0.92 : 0.42))
      })
    } else if (texture === 'feather') {
      // Hero-quality delicate curved feather barbs (silky tapered filaments, never clunky triangles!).
      const isEyeFringe = s.zone === 'eyeFringe'
      const isBarbule = s.zone === 'barbule'
      const isBase = s.zone === 'base'
      const L = H * (isEyeFringe ? 0.115 : isBarbule ? 0.044 : isBase ? 0.072 : 0.128) * localLen
      const hw0 = clamp(H * (isEyeFringe ? 0.0068 : isBarbule ? 0.0042 : isBase ? 0.011 : 0.0092), 0.0024, H * 0.025) * widthBoost * (s.widthScale ?? 1)
      const segs = isBarbule ? 2 : (detail > 0.38 ? 3 : 2)
      let p = rootP
      let d = isEyeFringe
        ? n
        : isBase
          ? safeNorm(add(mul(n, 0.82), mul(UP, 0.35)), n)
          : safeNorm(add(mul(n, 0.64), mul(tang, 0.72)), n)
      const goal = isEyeFringe
        ? safeNorm(add(mul(n, 0.76), mul(DOWN, 0.36)), n)
        : isBase
          ? safeNorm(add(mul(n, 0.62), mul(UP, 0.55)), n)
          : safeNorm(add(mul(tang, 0.86), add(mul(n, 0.32), mul(DOWN, 0.22))), tang)
      // Align ribbon flat across the feather plane so adjacent barbs weave into a seamless silky vane!
      const sVec0 = safeNorm(cross(d, s.planeN ?? UP), perp(d))
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        p = mad(p, d, L / segs)
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        sides.push(sVec0)
        widths.push(hw0 * mix(1.0, 0.24, (k - 1) / segs))
        d = safeNorm(steer(d, goal, (isEyeFringe ? 0.55 : 0.82) / segs), goal)
      }
      const amp = Math.min(H * 0.11, L * 0.42)
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.1, 0.92, v))
        // Restrained pearlescent shimmer ONLY near barb tips — zero white-out!
        const gA = isEyeFringe
          ? smooth(0.55, 1, v) * 0.52 * lit
          : isBase
            ? 0
            : smooth(0.68, 1, v) * glowBoost * 0.48 * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, aoBase * (0.38 + 0.62 * v)).glow(glowC, clamp(gA, 0, 0.52))
      })
    } else if (texture === 'caterpillar') {
      // Segmented woolly-bear bristle rings + bold contrasting neon dorsal mohawk tufts!
      const isDorsal = s.zone === 'dorsal'
      const L = H * (isDorsal ? 0.165 : 0.085) * localLen
      const hw0 = clamp(H * (isDorsal ? 0.0135 : 0.011), 0.003, H * 0.028) * widthBoost * (s.widthScale ?? 1)
      const segs = 2
      const sVec0 = safeNorm(cross(n, tang), perp(n))
      let p = rootP
      let d = safeNorm(add(mul(n, isDorsal ? 0.94 : 0.86), mul(tang, isDorsal ? 0.14 : 0.22)), n)
      const goal = safeNorm(add(mul(n, 0.72), mul(UP, isDorsal ? 0.45 : -0.1)), n)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        p = mad(p, d, L / segs)
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        sides.push(sVec0)
        widths.push(hw0 * mix(1.0, 0.35, (k - 1) / segs))
        d = safeNorm(steer(d, goal, 0.55 / segs), goal)
      }
      const amp = Math.min(H * 0.11, L * (isDorsal ? 0.46 : 0.32))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.14, 0.9, v))
        const gA = smooth(0.58, 1, v) * (isDorsal ? 0.72 : (pat.spot > 0.52 ? 0.48 : 0.08)) * glowBoost * 1.2 * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, aoBase * (0.38 + 0.62 * v)).glow(glowC, clamp(gA, 0, 0.78))
      })
    } else if (texture === 'frostfur') {
      // Layered arctic yeti shag + crystalline 3-sided frost prisms catching icy glint!
      const isCrystal = s.zone === 'frost' || (i % 5 === 0)
      const L = H * (isCrystal ? 0.165 : 0.15) * localLen
      const segs = 2
      let p = rootP
      let d = safeNorm(add(mul(n, isCrystal ? 0.88 : 0.68), add(mul(DOWN, isCrystal ? 0.08 : 0.45), mul(tang, 0.2))), n)
      const goal = isCrystal
        ? safeNorm(add(mul(n, 0.75), mul(UP, 0.25)), n)
        : safeNorm(add(mul(DOWN, 0.76), mul(n, 0.34)), DOWN)
      const pts = [rootP]
      for (let k = 1; k <= segs; k++) {
        p = mad(p, d, L / segs)
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        d = safeNorm(steer(d, goal, 0.7 / segs), goal)
      }
      const amp = Math.min(H * 0.095, L * (isCrystal ? 0.22 : 0.36))
      if (isCrystal) {
        const rBase = clamp(H * 0.009, 0.0024, H * 0.02) * mix(1.32, 1.0, detail)
        furPrism(m, pts, [rBase, rBase * 0.58], v => {
          const c = tint(rootC, pal.rim, smooth(0.18, 0.9, v))
          const gA = smooth(0.55, 1, v) * (0.55 + 0.45 * pat.spot) * glowBoost * 1.15 * lit
          m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(0.48, 0.94, 0.55).ink(c, aoBase * (0.48 + 0.52 * v)).glow(pal.glow, clamp(gA, 0, 0.72))
        })
      } else {
        const hw0 = clamp(H * 0.014, 0.0034, H * 0.03) * widthBoost * (s.widthScale ?? 1)
        const sVec0 = safeNorm(cross(d, UP), perp(d))
        furRibbon(m, pts, [sVec0, sVec0], [hw0, hw0 * 0.46], v => {
          const c = tint(rootC, tipC, smooth(0.12, 0.92, v))
          const gA = smooth(0.68, 1, v) * glowBoost * 0.45 * lit
          m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(0.72, 0.62, 0.24).ink(c, aoBase * (0.4 + 0.6 * v)).glow(pal.glow, clamp(gA, 0, 0.38))
        })
      }
    }

    m.held = false
  }
  m.markRole(furFrom, ROLE.STEM)
  m.head(null)
  m.at()
}

// ---------------------------------------------------------------------------
// Helper: sample fur attachment sites evenly along a structural limb's tube
// ---------------------------------------------------------------------------
function sampleLimbFur(ctx, nodes, count, samples, {
  from = 0.08, to = 0.98, zone = 'body', hairLen = 1, widthScale = 1,
  bandFreq = 0, dorsalDir = null, ribCount = 0, ribAmp = 0.16,
} = {}) {
  const { rng } = ctx
  const pts = nodes.map(n => n.p)
  const fs = frames(pts)
  const last = nodes.length - 1
  for (let i = 0; i < count; i++) {
    const t = clamp(mix(from, to, (i + rng.range(0.1, 0.9)) / Math.max(1, count)), 0.02, 0.995)
    // Locate exact arc-length ring matching tube(m, fs, ...) so radius & center match 100%!
    let idx = 0
    while (idx < last - 1 && fs[idx + 1].t < t) idx++
    const span = Math.max(1e-6, fs[idx + 1].t - fs[idx].t)
    const frac = clamp((t - fs[idx].t) / span)
    const n0 = nodes[idx], n1 = nodes[idx + 1]
    const f = fs[idx]
    const center = lerp(n0.p, n1.p, frac)
    const fi = t * last, ri = Math.min(last - 1, Math.floor(fi))
    const rad = mix(nodes[ri].r, nodes[ri + 1].r, fi - ri)
    const flex = mix(n0.flex, n1.flex, frac)
    const phase = n0.phase
    const a = (i * GOLDEN + rng.range(-0.22, 0.22)) % TAU
    const ribMul = ribCount > 0 ? (1 + (ribAmp ?? 0.16) * Math.cos(a * ribCount)) : 1
    const radAt = rad * ribMul * (ribCount > 0 ? 0.95 : 0.88)
    const nVec = safeNorm(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), UP)
    const p = mad(center, nVec, radAt)
    const band = bandFreq > 0 ? (0.5 + 0.5 * Math.sin(t * TAU * bandFreq)) : 0.5
    let z = zone
    if (dorsalDir && dot(nVec, dorsalDir) > 0.62) z = 'dorsal'
    samples.push({
      p, n: nVec, dir: f.y, flex, phase, t, u: ((a % TAU) + TAU) % TAU / TAU,
      r: radAt, zone: z, band,
      hairLen: typeof hairLen === 'function' ? hairLen(t, a) : hairLen,
      widthScale,
    })
  }
}

/** Draw a structural limb tube with zero-tear per-ring root & bind and rich dark-undercoat shading. */
function drawBodyLimb(ctx, m, nodes, { sides = 10, ribCount = 0, ribAmp = 0.16, bandFreq = 0, cap = 'round', skinSoft = 0.48 } = {}) {
  const { pal, lit } = ctx
  const pts = nodes.map(n => n.p)
  const fs = frames(pts)
  const last = nodes.length - 1
  m.at()
  tube(m, fs, {
    sides: ribCount > 0 ? Math.max(ribCount * 3, ctx.sides(sides)) : Math.max(sides >= 10 ? 10 : 6, ctx.sides(sides)), keepRoot: true, cap,
    radius: t => {
      const fi = clamp(t) * last, i = Math.min(last - 1, Math.floor(fi))
      return mix(nodes[i].r, nodes[i + 1].r, fi - i)
    },
    section: ribCount > 0 ? a => 1 + ribAmp * Math.cos(a * ribCount) : undefined,
    paint: (t, a, p) => {
      const fi = clamp(t) * last, i = Math.min(last - 1, Math.floor(fi)), frac = fi - i
      const fl = mix(nodes[i].flex, nodes[i + 1].flex, frac)
      const ph = nodes[i].phase
      const band = bandFreq > 0 ? smooth(0.45, 0.85, 0.5 + 0.5 * Math.sin(t * TAU * bandFreq)) : 0
      const ribShade = ribCount > 0 ? (0.72 + 0.28 * Math.cos(a * ribCount)) : 1
      const c = bandFreq > 0
        ? tint(darken(tint(pal.base, pal.stem, 0.42), 0.78), pal.discAt(0.55), band * 0.68)
        : darken(pal.stemAt(0.12 + t * 0.58), 0.82)
      m.root(p, UP, false).bind(fl, ph).flex(0).skin(skinSoft, 0.18).ink(ctx.mark(c, p, t), ctx.ground(p) * ribShade).glow(band > 0.55 ? pal.glow2 : pal.glow, band > 0.55 ? band * 0.2 * lit : 0)
    },
  })
}

// ---------------------------------------------------------------------------
// 8 Distinct Furry Plant Silhouettes (Each with 4 Genuine Seed Plans!)
// ---------------------------------------------------------------------------

/** 1. 'dome': Sculpted multi-whorl living pelt / angora / frost cushion mound (4 plans). */
function buildDome(ctx, m, spec) {
  const { rng, pal, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cushion: 3, beehive: 2, twinBeast: 2, terrace: 2 }))
  const spread = clamp(ctx.g.spread ?? 0.62, 0.25, 1.15)
  const patchR = H * mix(0.76, 1.24, spread) * (spec.domeRadius ?? 1) * (plan === 'beehive' ? 0.78 : plan === 'twinBeast' ? 1.16 : 1.0)
  const patchH = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.45) * (spec.domeHeight ?? 0.74) * (plan === 'beehive' ? 1.38 : plan === 'terrace' ? 1.12 : 1.0)
  const seed = rng.range(0, 80)
  const lobes = plan === 'twinBeast' ? 2 : plan === 'beehive' ? 3 : (spec.lobes ?? rng.int(3, 5))
  const axisA = rng.range(0, TAU), ca = Math.cos(axisA), sa = Math.sin(axisA)
  const spin0 = rng.sign()

  const whorls = plan === 'twinBeast'
    ? [
        { x: -ca * patchR * 0.36, z: -sa * patchR * 0.36, spin: spin0 * 1.2, rad: patchR * 0.42, amp: 0.34 },
        { x: ca * patchR * 0.34, z: sa * patchR * 0.34, spin: -spin0 * 1.1, rad: patchR * 0.36, amp: 0.26 },
      ]
    : [{ x: -ca * patchR * 0.1, z: -sa * patchR * 0.1, spin: spin0 * 1.15, rad: patchR * 0.36, amp: 0.22 }]

  if (plan !== 'twinBeast') {
    for (let i = 1; i < lobes; i++) {
      const a = (i / (lobes - 1)) * TAU + axisA + rng.range(-0.25, 0.25), q = rng.range(0.32, 0.48)
      whorls.push({ x: Math.cos(a) * patchR * q, z: Math.sin(a) * patchR * q, spin: (i % 2 ? -1 : 1) * spin0, rad: patchR * 0.32, amp: 0.16 })
    }
  }

  const edgeScale = a => {
    if (plan === 'twinBeast') return 0.76 + 0.28 * Math.abs(Math.cos(a - axisA)) + 0.04 * Math.sin(a * 4 + seed)
    return 0.9 + 0.08 * Math.sin(a * 3 + seed) + 0.05 * Math.cos(a * 5 - seed * 1.4)
  }
  const heightAt = (x, z) => {
    const q = Math.hypot(x, z) / (patchR * edgeScale(Math.atan2(z, x)))
    if (q >= 1) return 0
    let h = plan === 'beehive'
      ? patchH * Math.pow(Math.max(0, 1 - q * q), 1.15)
      : patchH * Math.pow(Math.max(0, 1 - q * q), 0.7)
    if (plan === 'terrace') h *= 0.88 + 0.16 * Math.sin(q * Math.PI * 3.5)
    let boss = 0
    for (let i = 0; i < whorls.length; i++) {
      const w = whorls[i], d2 = (x - w.x) ** 2 + (z - w.z) ** 2
      boss += w.amp * Math.exp(-d2 / (w.rad * w.rad))
    }
    if (plan === 'twinBeast') {
      // Saddle dip between the twin sleeping-beast humps
      const along = (x * ca + z * sa) / patchR
      boss -= 0.24 * Math.exp(-(along * along) * 14)
    }
    const n = 1 + 0.09 * fbm(x / patchR * 2.4 + seed, 0.3, z / patchR * 2.4 + seed, 2)
    return Math.max(0, h * (1 + boss) * n)
  }
  const normalAt = (x, z) => {
    const e = patchR * 0.018
    return safeNorm([heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)], UP)
  }
  const flowAt = (x, z) => {
    let fx = 0, fz = 0
    for (const w of whorls) {
      const dx = x - w.x, dz = z - w.z, r = Math.hypot(dx, dz) + patchR * 0.03
      const wt = 1 / (r * r + (patchR * 0.14) ** 2)
      fx += (dx * 0.55 - dz * w.spin * 1.15) / r * wt
      fz += (dz * 0.55 + dx * w.spin * 1.15) / r * wt
    }
    return safeNorm([fx, 0, fz], [ca, 0, sa])
  }
  const strokePh = (x, z) => clamp((Math.hypot(x - whorls[0].x, z - whorls[0].z) / (patchR * 1.15)) * 0.85, 0.02, 0.98)

  // Closed sculpted hide dome + bottom sole at y = 0
  const nu = ctx.k(48, 32), nv = ctx.k(18, 12)
  m.at().root([0, 0, 0], UP, false)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, sc = edgeScale(a), q = Math.cos(v * Math.PI * 0.5) * 0.998
    const x = Math.cos(a) * q * sc * patchR, z = Math.sin(a) * q * sc * patchR
    return [x, v === 0 ? 0 : Math.max(0.002 * H, heightAt(x, z)), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const ph = strokePh(p[0], p[2])
      const col = ctx.mark(darken(tint(pal.base, pal.stem, 0.2 + 0.42 * v), 0.72), p, v)
      m.root([0, 0, 0], UP, false).bind(0.025, ph).flex(0).skin(0.5, 0.14).ink(col, 0.34 + 0.52 * v).glow()
    },
  })
  surface(m, nu, 2, (u, v) => {
    const a = u * TAU, sc = edgeScale(a), q = (1 - v) * 0.998
    return [Math.cos(a) * q * sc * patchR, 0, Math.sin(a) * q * sc * patchR]
  }, {
    loop: true, flip: true,
    paint: () => m.root([0, 0, 0], UP, false).bind(0.025, 0.5).flex(0).skin(0.35, 0.25).ink(pal.base, 0.3).glow(),
  })

  // Dense fur coat planted all the way to the outer skirt so NO bald rim ever shows!
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const nTotal = Math.round((spec.hairs ?? 2450) * density * mix(0.4, 1.0, detail))
  const samples = []
  spiral(nTotal, (i, q, a) => {
    const ja = a + rng.range(-0.18, 0.18), sc = edgeScale(ja), r = q * 0.985
    const x = Math.cos(ja) * r * sc * patchR, z = Math.sin(ja) * r * sc * patchR
    const y = Math.max(0.006 * H, heightAt(x, z))
    const surfN = normalAt(x, z)
    const fl = flowAt(x, z)
    const ph = strokePh(x, z)
    const isGuard = (i % 7 === 0)
    const skirtBoost = smooth(0.74, 0.98, q) * 0.32
    samples.push({
      p: [x, y, z], n: surfN, dir: fl,
      flex: 0.025, phase: ph, t: clamp(y / Math.max(0.05, patchH)), u: ((ja % TAU) + TAU) % TAU / TAU,
      r: patchH * 0.16,
      zone: spec.texture === 'frostfur' && isGuard ? 'frost' : isGuard ? 'guard' : 'body',
      hairLen: mix(1.16, 0.94, q) * (1 + skirtBoost) * (isGuard ? 1.25 : 1),
    })
  })
  drawFurCoat(ctx, m, samples, { ...spec, seed })
}

/** 2. 'yetiTree': Stout gnarled alpine tree with arched boughs draped in heavy fur/fleece curtains (4 plans). */
function buildYetiTree(ctx, m, spec) {
  const { rng, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ weeping: 3, krummholz: 2, twinTrunk: 2, pagoda: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const boughCount = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 5) + (plan === 'pagoda' ? 2 : 0), 3, 9)
  const trunkR = hTot * (plan === 'krummholz' ? 0.095 : 0.086)
  const leanA = rng.range(0, TAU)
  const leanAmt = hTot * (plan === 'krummholz' ? 0.34 : 0.09)
  const samples = []
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)

  // Build 1 or 2 gnarled trunks (phase = 0 so every attached bough moves identically at its fork!)
  const trunks = []
  const numTrunks = plan === 'twinTrunk' ? 2 : 1
  for (let tr = 0; tr < numTrunks; tr++) {
    const trA = leanA + tr * Math.PI + rng.range(-0.35, 0.35)
    const trLean = plan === 'twinTrunk' ? hTot * rng.range(0.16, 0.24) : leanAmt
    const trH = hTot * (plan === 'twinTrunk' ? (tr === 0 ? 0.78 : 0.64) : plan === 'pagoda' ? 0.86 : 0.74)
    const tNodes = []
    const tN = 10
    for (let i = 0; i <= tN; i++) {
      const t = i / tN
      const swayX = Math.cos(trA) * trLean * Math.pow(t, plan === 'krummholz' ? 1.15 : 0.85) + Math.sin(t * 4.2 + tr) * hTot * 0.025
      const swayZ = Math.sin(trA) * trLean * Math.pow(t, plan === 'krummholz' ? 1.15 : 0.85) + Math.cos(t * 3.7 + tr) * hTot * 0.025
      const y = plan === 'krummholz' ? Math.sin(t * Math.PI * 0.56) * trH : t * trH
      tNodes.push({
        p: [swayX, y, swayZ],
        r: trunkR * (tr === 1 ? 0.78 : 1) * mix(1.22, 0.4, t),
        t, flex: t * 0.32, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, tNodes, { sides: 10 })
    sampleLimbFur(ctx, tNodes, Math.round((numTrunks === 2 ? 220 : 340) * scale), samples, { from: 0.1, to: 0.96, hairLen: 0.98 })
    trunks.push(tNodes)
  }
  groundRoots(ctx, m, hTot, trunkR * 1.18, spec.rootStyle ?? 'buttress')

  // Sweeping arched boughs
  for (let k = 0; k < boughCount; k++) {
    const tNodes = trunks[k % trunks.length]
    const tN = tNodes.length - 1
    const a = plan === 'krummholz'
      ? leanA + rng.range(-0.95, 0.95)
      : (k / boughCount) * TAU + rng.range(-0.24, 0.24)
    const forkT = plan === 'pagoda'
      ? mix(0.36, 0.96, k / Math.max(1, boughCount - 1))
      : mix(0.46, 0.95, (k + 0.5) / boughCount)
    const fi = forkT * tN, idx = Math.min(tN - 1, Math.floor(fi))
    const baseP = lerp(tNodes[idx].p, tNodes[idx + 1].p, fi - idx)
    const baseFlex = mix(tNodes[idx].flex, tNodes[idx + 1].flex, fi - idx)
    const baseR = mix(tNodes[idx].r, tNodes[idx + 1].r, fi - idx) * 0.78
    const tierShrink = plan === 'pagoda' ? mix(1.18, 0.54, (forkT - 0.36) / 0.6) : 1.0
    const L = hTot * mix(0.34, 0.56, spread) * rng.range(0.84, 1.15) * tierShrink
    const outDir = [Math.cos(a), 0, Math.sin(a)]
    const bNodes = []
    const bN = 8
    for (let j = 0; j <= bN; j++) {
      const t = j / bN
      const archY = plan === 'pagoda'
        ? Math.sin(t * Math.PI * 0.7) * L * 0.14 - t * t * L * 0.12
        : Math.sin(t * Math.PI * 0.85) * L * 0.42 + t * L * 0.18 - t * t * L * (spec.texture === 'shag' ? 0.38 : 0.12)
      const p = add(baseP, add(mul(outDir, L * t), [0, archY, 0]))
      bNodes.push({
        p: [p[0], Math.max(hTot * 0.12, p[1]), p[2]],
        r: baseR * mix(1.0, 0.32, t),
        t, flex: baseFlex + t * 0.24, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, bNodes, { sides: 8 })
    sampleLimbFur(ctx, bNodes, Math.round((spec.boughHairs ?? 260) * scale * (plan === 'pagoda' ? 0.8 : 1)), samples, {
      from: 0.08, to: 0.98, hairLen: t => mix(1.05, 1.38, t),
    })

    const tip = bNodes[bN]
    const capN = Math.round(34 * scale)
    spiral(capN, (i, q, ga) => {
      const el = mix(0.15, Math.PI * 0.85, q)
      const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
      samples.push({
        p: mad(tip.p, nVec, tip.r * 0.92), n: nVec, dir: outDir,
        flex: tip.flex, phase: 0, t: 1, u: (ga % TAU) / TAU, r: tip.r,
        zone: 'crown', hairLen: 1.25,
      })
    })
  }
  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 3. 'caterpillarSpire': Segmented fuzzy woolly-bear pillar or bushy foxtail spire (4 plans). */
function buildCaterpillarSpire(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ rearing: 3, arch: 2, cluster: 2, coil: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const segments = spec.segments ?? rng.int(8, 12)
  const baseR = hTot * (spec.girth ?? 0.108)
  const bendA = rng.range(0, TAU)
  const sCurve = hTot * mix(0.14, 0.26, clamp(ctx.g.spread ?? 0.55))
  const samples = []
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)

  const shootSpecs = plan === 'cluster'
    ? [
        { sc: 1.0, a: bendA, off: 0, hairs: 0.72 },
        { sc: 0.66, a: bendA + 2.1, off: baseR * 1.15, hairs: 0.36 },
        { sc: 0.52, a: bendA - 2.0, off: baseR * 1.05, hairs: 0.28 },
      ]
    : [{ sc: 1.0, a: bendA, off: 0, hairs: 1.0 }]

  groundRoots(ctx, m, hTot, baseR * 0.95, 'sprawl')

  for (let si = 0; si < shootSpecs.length; si++) {
    const ss = shootSpecs[si]
    const sh = hTot * ss.sc
    const sr = baseR * Math.pow(ss.sc, 0.85)
    const bendX = Math.cos(ss.a), bendZ = Math.sin(ss.a)
    const dorsalDir = norm([bendX, 0.2, bendZ])
    const footX = bendX * ss.off, footZ = bendZ * ss.off
    const N = 40, nodes = []

    for (let i = 0; i <= N; i++) {
      const t = i / N
      let px, py, pz
      if (plan === 'coil') {
        const ca = ss.a + t * TAU * 1.25
        const cr = sh * 0.16 * smooth(0.08, 0.55, t) * (1 - 0.35 * t)
        px = footX + Math.cos(ca) * cr
        pz = footZ + Math.sin(ca) * cr
        py = t * sh
      } else if (plan === 'arch') {
        const arc = sh * 0.42 * Math.pow(t, 1.35)
        px = footX + bendX * arc
        pz = footZ + bendZ * arc
        py = Math.sin(t * Math.PI * 0.62) * sh * 0.96
      } else {
        const lat = Math.sin(t * Math.PI * 1.15) * sCurve * ss.sc * (0.4 + 0.6 * t) + (si > 0 ? t * sh * 0.32 : 0)
        px = footX + bendX * lat
        pz = footZ + bendZ * lat
        py = t * sh
      }
      const segBulge = spec.segmented !== false ? (0.76 + 0.3 * Math.abs(Math.sin(t * segments * Math.PI))) : 1
      const env = Math.sin(Math.pow(clamp(t * 0.92 + 0.08), 0.72) * Math.PI * 0.88 + 0.18)
      const r = sr * mix(1.0, 0.34, t * t) * segBulge * clamp(env, 0.35, 1.2)
      nodes.push({ p: [px, py, pz], r, t, flex: t * 0.44, phase: si * 0.25 })
    }
    drawBodyLimb(ctx, m, nodes, { sides: 12, bandFreq: spec.bandFreq ?? (segments * 0.5), skinSoft: 0.62 })

    sampleLimbFur(ctx, nodes, Math.round((spec.hairs ?? 1650) * ss.hairs * scale), samples, {
      from: 0.06, to: 0.93,
      bandFreq: spec.bandFreq ?? (segments * 0.5),
      dorsalDir: spec.dorsalMohawk ? dorsalDir : null,
      hairLen: t => spec.foxtail ? mix(0.75, 1.48, Math.sin(t * Math.PI)) : mix(0.85, 1.15, Math.sin(t * Math.PI)),
    })

    if (spec.dorsalMohawk) {
      const fsM = frames(nodes.map(n => n.p))
      const nMohawk = Math.round(125 * ss.hairs * scale)
      for (let i = 0; i < nMohawk; i++) {
        const t = mix(0.12, 0.94, (i + 0.5) / nMohawk)
        let idx = 0
        while (idx < N - 1 && fsM[idx + 1].t < t) idx++
        const frac = clamp((t - fsM[idx].t) / Math.max(1e-6, fsM[idx + 1].t - fsM[idx].t))
        const c = lerp(nodes[idx].p, nodes[idx + 1].p, frac)
        const fi = t * N, ri = Math.min(N - 1, Math.floor(fi))
        const r = mix(nodes[ri].r, nodes[ri + 1].r, fi - ri)
        const fl = mix(nodes[idx].flex, nodes[idx + 1].flex, frac)
        const nVec = safeNorm(add(dorsalDir, [rng.range(-0.22, 0.22), rng.range(0.05, 0.3), rng.range(-0.22, 0.22)]), dorsalDir)
        samples.push({
          p: mad(c, nVec, r * 0.94), n: nVec, dir: UP, flex: fl, phase: si * 0.25, t, u: t, r,
          zone: 'dorsal', band: 1, hairLen: 1.25 * ss.sc,
        })
      }
    }

    const tip = nodes[N]
    const tipN = Math.round(48 * ss.hairs * scale)
    spiral(tipN, (i, q, ga) => {
      const el = q * Math.PI * 0.55
      const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
      samples.push({
        p: mad(tip.p, nVec, tip.r * 0.52), n: nVec, dir: UP,
        flex: tip.flex, phase: si * 0.25, t: 1, u: (ga % TAU) / TAU, r: tip.r,
        zone: spec.foxtail ? 'tip' : 'dorsal', band: 1, hairLen: (spec.foxtail ? 1.35 : 1.0) * ss.sc,
      })
    })

    if (spec.antennae && si === 0) {
      const sideA = perp(dorsalDir)
      for (const sgn of [-1, 1]) {
        const aNodes = []
        const aL = hTot * 0.28
        const dir0 = safeNorm(add(mul(UP, 0.72), add(mul(sideA, sgn * 0.62), mul(dorsalDir, 0.25))), UP)
        for (let j = 0; j <= 6; j++) {
          const q = j / 6
          const curlOut = mad(mul(dir0, aL * q), sideA, sgn * q * q * aL * 0.28)
          const p = add(mad(tip.p, UP, -tip.r * 0.35), add(curlOut, [0, -q * q * aL * 0.24, 0]))
          aNodes.push({ p, r: hTot * 0.014 * mix(1.0, 0.28, q), t: q, flex: tip.flex + q * 0.16, phase: 0 })
        }
        drawBodyLimb(ctx, m, aNodes, { sides: 6, skinSoft: 0.72 })
        const barbCount = Math.round(24 * mix(0.45, 1.0, detail))
        for (let b = 1; b <= barbCount; b++) {
          const q = b / (barbCount + 1), fi = q * 6, idx = Math.min(5, Math.floor(fi)), frac = fi - idx
          const ap = lerp(aNodes[idx].p, aNodes[idx + 1].p, frac)
          const afl = mix(aNodes[idx].flex, aNodes[idx + 1].flex, frac)
          for (const bs of [-1, 1]) {
            const bn = safeNorm(add(mul(dorsalDir, bs * 0.82), mul(UP, 0.45)), UP)
            const bL = hTot * 0.055 * Math.sin(q * Math.PI)
            const pts = [ap, mad(ap, bn, bL * 0.5), mad(ap, bn, bL)]
            const sv = safeNorm(cross(bn, dir0), UP)
            m.at().root(ap, bn, true); m.held = true
            furRibbon(m, pts, [sv, sv], [hTot * 0.007, hTot * 0.0035], v => {
              m.bind(afl, 0).flex(bL * 0.45, v, q + bs * 0.2).skin(0.8, 0.6, 0.25).ink(tint(pal.disc, pal.tip, v), 0.55 + 0.45 * v).glow(pal.glow2, (0.25 + 0.55 * v) * lit)
            })
            m.held = false
          }
        }
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 4. 'pompomBush': Branching stems hoisting plush / curly / fiber-optic fluffy pompom globes (4 plans)! */
function buildPompomBush(ctx, m, spec) {
  const { rng, pal, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bouquet: 3, cascade: 2, candelabra: 2, lowCluster: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65) * (plan === 'lowCluster' ? 0.72 : 1.0)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const stems = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 6), 3, 10)
  const tipScale = clamp(ctx.g.tipSize ?? 1, 0.6, 1.6)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.34, 1.0, detail)

  groundRoots(ctx, m, hTot, hTot * 0.075, plan === 'candelabra' ? 'buttress' : 'sprawl')
  const samples = []

  // Velvety mossy basal corm tying all stems together at y = 0
  const footR = hTot * (plan === 'lowCluster' ? 0.14 : 0.1)
  m.at().root([0, 0, 0], UP, false)
  turned(m, [0, 0, 0], UP, footR, [[1.05, 0], [1.15, 0.35], [0.85, 0.72], [0, 0.95]], {
    sides: ctx.sides(12),
    paint: v => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.45, 0.25).ink(ctx.mark(darken(tint(pal.base, pal.stem, v * 0.6), 0.8), [0, v * footR, 0], v), 0.42 + 0.5 * v).glow(),
  })

  for (let k = 0; k < stems; k++) {
    const a = k * GOLDEN + rng.range(-0.2, 0.2)
    const tierH = plan === 'candelabra'
      ? hTot * (k === 0 ? 1.08 : mix(0.42, 0.84, k / Math.max(1, stems - 1)))
      : plan === 'lowCluster'
        ? hTot * rng.range(0.48, 0.92)
        : hTot * (k === 0 ? 0.98 : mix(0.56, 0.92, rng.next()))
    const reach = hTot * mix(0.2, 0.52, spread) * (k === 0 && plan !== 'cascade' ? 0.25 : plan === 'cascade' ? rng.range(0.85, 1.25) : rng.range(0.62, 1.1))
    const ph = 0
    const sNodes = []
    const sN = 9
    for (let j = 0; j <= sN; j++) {
      const t = j / sN
      const rOut = reach * Math.pow(t, plan === 'cascade' ? 0.7 : 0.82)
      const bow = Math.sin(t * Math.PI) * reach * 0.14
      const y = plan === 'cascade'
        ? Math.sin(t * Math.PI * 0.74) * tierH * 1.08
        : t * tierH
      sNodes.push({
        p: [Math.cos(a) * (rOut + bow), Math.max(hTot * 0.14 * t, y), Math.sin(a) * (rOut + bow)],
        r: hTot * 0.024 * mix(1.3, 0.55, t),
        t, flex: t * 0.48, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, sNodes, { sides: 7, cap: 'none' })
    sampleLimbFur(ctx, sNodes, Math.round(28 * scale), samples, { from: 0.16, to: 0.78, hairLen: 0.52, widthScale: 0.85 })

    // Sculpted botanical calyx cup cradling the pompom sphere (skin-rooted for 0% breath/winter tear)
    const tip = sNodes[sN]
    const tipDir = safeNorm(sub(tip.p, sNodes[sN - 1].p), UP)
    const puffR = hTot * (spec.puffR ?? 0.145) * tipScale * (k === 0 ? 1.18 : rng.range(0.74, 1.08))
    const center = tip.p
    const cf = frame(mad(center, tipDir, -puffR * 0.82), tipDir)
    m.at(cf, puffR * 0.62)
    surface(m, ctx.sides(8), 3, (u, v) => {
      const ca = u * TAU
      const prof = [[0.28, 0], [0.85, 0.35], [1.05, 0.72], [0.55, 0.95]][Math.round(v * 3)]
      return [Math.cos(ca) * prof[0], prof[1], Math.sin(ca) * prof[0]]
    }, {
      loop: true,
      paint: (u, v, p) => m.root(p, UP, false).bind(tip.flex, ph).flex(0).skin(0.35, 0.25).ink(darken(tint(pal.base, pal.stem, v), 0.78), 0.48 + 0.42 * v).glow(),
    })

    // Inner core sphere (smooth higher-res skin-rooted sphere so every pompom hair is 100% embedded!)
    const nu = ctx.k(20, 14), nv = ctx.k(12, 8)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const phi = u * TAU, th = v * Math.PI
      return [center[0] + Math.cos(phi) * Math.sin(th) * puffR, center[1] + Math.cos(th) * puffR, center[2] + Math.sin(phi) * Math.sin(th) * puffR]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(tip.flex, ph).flex(0).skin(0.6, 0.25).ink(ctx.mark(darken(tint(pal.base, pal.discAt(0.4 + 0.35 * v), 0.6), 0.76), p, v), 0.42 + 0.48 * v).glow()
      },
    })

    // Radiating dense pompom tufts / curls / fiber-optic whiskers covering the entire sphere!
    const puffHairs = Math.round((spec.puffHairs ?? 195) * scale * (k === 0 ? 1.15 : 0.92))
    for (let i = 0; i < puffHairs; i++) {
      const y = 1 - (i + 0.5) / puffHairs * 2
      const radXZ = Math.sqrt(Math.max(0, 1 - y * y))
      const ga = i * GOLDEN + k * 1.7
      const nVec = norm([Math.cos(ga) * radXZ, y, Math.sin(ga) * radXZ])
      const p = mad(center, nVec, puffR * 0.985)
      samples.push({
        p, n: nVec, dir: perp(nVec),
        flex: tip.flex, phase: ph, t: 0.5 + 0.5 * y, u: (ga % TAU) / TAU,
        r: puffR * 0.35,
        zone: spec.texture === 'mane' ? ((i % 3 === 0) ? 'whisker' : 'collar') : 'crown',
        hairLen: spec.texture === 'mane' ? 0.94 : 0.86,
      })
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 5. 'maneTower': Upright velvety stalks crowned by glowing eyes & explosive radial lion-mane collars (4 plans). */
function buildManeTower(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ trident: 3, solitary: 2, arch: 2, grove: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.55, 0.2, 1.1)
  const tipScale = clamp(ctx.g.tipSize ?? 1, 0.6, 1.6) * (plan === 'solitary' ? 1.32 : 1.0)
  const stalks = plan === 'solitary' ? 1 : plan === 'grove' ? rng.int(4, 5) : clamp(Math.round(ctx.g.arms ?? spec.arms ?? 3), 2, 5)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.35, 1.0, detail)

  groundRoots(ctx, m, hTot, hTot * 0.085, plan === 'solitary' ? 'buttress' : 'sprawl')
  const samples = []

  for (let k = 0; k < stalks; k++) {
    const isHero = k === 0
    const a = isHero ? rng.range(0, TAU) : (k / Math.max(1, stalks - 1)) * TAU + rng.range(-0.3, 0.3)
    const sH = hTot * (isHero ? 1.0 : rng.range(0.52, 0.82))
    const reach = hTot * (plan === 'arch' && isHero ? 0.34 : isHero ? 0.08 : mix(0.18, 0.38, spread))
    const ph = k * 0.27
    const sNodes = []
    const sN = 10
    for (let j = 0; j <= sN; j++) {
      const t = j / sN
      const rOut = reach * Math.pow(t, plan === 'arch' && isHero ? 1.25 : 0.85)
      const y = plan === 'arch' && isHero ? Math.sin(t * Math.PI * 0.62) * sH : t * sH
      sNodes.push({
        p: [Math.cos(a) * rOut, y, Math.sin(a) * rOut],
        r: hTot * (isHero ? (plan === 'solitary' ? 0.075 : 0.062) : 0.042) * mix(1.25, 0.66, t),
        t, flex: t * 0.42, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, sNodes, { sides: 10, cap: 'none' })
    sampleLimbFur(ctx, sNodes, Math.round((isHero ? 380 : 170) * scale), samples, {
      from: 0.08, to: 0.92, zone: 'body', hairLen: isHero ? 1.05 : 0.86,
    })

    const tip = sNodes[sN]
    const headDir = safeNorm([Math.cos(a) * (plan === 'arch' && isHero ? 0.68 : 0.36), 0.9, Math.sin(a) * (plan === 'arch' && isHero ? 0.68 : 0.36)], UP)
    const hf = frame(tip.p, headDir)
    const headR = hTot * (isHero ? 0.165 : 0.112) * tipScale

    // Calyx bowl + glowing nectar eye dome welded at tip.p
    m.at().root(tip.p, UP, false); m.held = true
    turned(m, mad(tip.p, headDir, -headR * 0.35), headDir, headR, [
      [0.32, 0], [0.88, 0.32], [1.02, 0.56], [0.76, 0.72], [0.35, 0.84], [0, 0.9],
    ], {
      sides: ctx.sides(14),
      paint: v => {
        const isEye = v > 0.52
        const c = isEye ? tint(pal.throat, pal.tip, (v - 0.52) / 0.48) : ctx.mark(darken(tint(pal.base, pal.stem, v), 0.76), tip.p, v)
        m.root(tip.p, UP, false).bind(tip.flex, ph).flex(0).skin(isEye ? 0.82 : 0.45, isEye ? 0.92 : 0.25, isEye ? 0.35 : 0).ink(c, 0.45 + 0.55 * v).glow(isEye ? pal.glow2 : pal.glow, isEye ? (0.45 + 0.45 * smooth(0.55, 0.95, v)) * lit : 0)
      },
    })
    m.held = false

    // Multi-tier explosive radial lion-mane collar & glowing sensory whiskers!
    const tiers = plan === 'solitary' ? 4 : 3
    for (let tr = 0; tr < tiers; tr++) {
      const q = tr / Math.max(1, tiers - 1)
      const ringN = Math.round((isHero ? 92 : 52) * scale * mix(1.15, 0.76, q))
      for (let i = 0; i < ringN; i++) {
        const ga = (i / ringN) * TAU + tr * 0.41 + rng.range(-0.04, 0.04)
        const radial = safeNorm(add(mul(hf.x, Math.cos(ga)), mul(hf.z, Math.sin(ga))), hf.x)
        const tilt = mix(-0.18, 0.48, q)
        const nVec = safeNorm(add(mul(radial, Math.cos(tilt)), mul(headDir, Math.sin(tilt))), radial)
        const p = add(mad(tip.p, headDir, headR * mix(0.1, 0.42, q)), mul(radial, headR * mix(0.88, 0.65, q)))
        const isWhisker = spec.whiskerHeavy ? (tr >= tiers - 1 || i % 3 === 0) : (tr === tiers - 1 && i % 2 === 0)
        samples.push({
          p, n: nVec, dir: headDir, flex: tip.flex, phase: ph,
          t: 0.7 + 0.3 * q, u: ga / TAU, r: headR * 0.35,
          zone: isWhisker ? 'whisker' : 'collar',
          hairLen: (isHero ? 1.18 : 0.86) * mix(1.18, 0.82, q),
        })
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 6. 'fleeceVine': Spiralling fuzzy liana draped in shaggy/frost curtains & glowing silk lanterns (4 plans). */
function buildFleeceVine(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ spiral: 3, arch: 2, twinHelix: 2, weepingPillar: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.75)
  const spread = clamp(ctx.g.spread ?? 0.6, 0.25, 1.15)
  const turns = clamp(spec.turns ?? 1.65, 0.9, 2.8)
  const baseR = hTot * 0.07
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)
  const samples = []

  const mainVines = []
  const vineCount = plan === 'twinHelix' ? 2 : 1
  const archA = rng.range(0, TAU)

  for (let vi = 0; vi < vineCount; vi++) {
    const N = 28, nodes = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      let p
      if (plan === 'arch') {
        const reach = hTot * 0.68 * mix(0.7, 1.15, spread)
        const r = reach * Math.pow(t, 0.88)
        const y = Math.sin(t * Math.PI * 0.72) * hTot * 0.96
        p = [Math.cos(archA) * r + Math.sin(t * 5) * hTot * 0.04, Math.max(hTot * 0.14 * t, y), Math.sin(archA) * r]
      } else if (plan === 'weepingPillar') {
        const a = t * TAU * 0.65 + archA
        const rad = hTot * 0.06 * Math.sin(t * Math.PI)
        p = [Math.cos(a) * rad, t * hTot, Math.sin(a) * rad]
      } else {
        const a = t * TAU * turns + vi * Math.PI
        const rad = hTot * mix(0.24, 0.05, t) * mix(0.55, 1.25, spread) * smooth(0, 0.16, t)
        p = [Math.cos(a) * rad, t * hTot, Math.sin(a) * rad]
      }
      nodes.push({
        p,
        r: baseR * (vineCount === 2 ? 0.78 : 1) * mix(1.18, 0.32, t),
        t, flex: t * 0.46, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, nodes, { sides: 10 })
    sampleLimbFur(ctx, nodes, Math.round((vineCount === 2 ? 640 : 1060) * scale), samples, {
      from: 0.08, to: 0.98, hairLen: t => mix(0.88, 1.35, t),
    })
    mainVines.push(nodes)
  }
  groundRoots(ctx, m, hTot, baseR * 1.1, plan === 'arch' ? 'buttress' : 'sprawl')

  const runners = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 4) + (plan === 'weepingPillar' ? 2 : 0), 2, 7)
  for (let k = 0; k < runners; k++) {
    const nodes = mainVines[k % mainVines.length]
    const N = nodes.length - 1
    const forkT = mix(0.32, 0.9, (k + 0.5) / runners)
    const fi = forkT * N, idx = Math.min(N - 1, Math.floor(fi))
    const baseP = lerp(nodes[idx].p, nodes[idx + 1].p, fi - idx)
    const baseFlex = mix(nodes[idx].flex, nodes[idx + 1].flex, fi - idx)
    const a = plan === 'weepingPillar' ? (k / runners) * TAU : forkT * TAU * turns + rng.range(-0.5, 0.5)
    const outDir = norm([Math.cos(a), 0, Math.sin(a)])
    const L = hTot * rng.range(0.26, 0.46) * (plan === 'weepingPillar' ? 1.15 : 1)
    const rNodes = []
    for (let j = 0; j <= 7; j++) {
      const t = j / 7
      const p = add(baseP, add(mul(outDir, L * t), [0, Math.sin(t * Math.PI * 0.8) * L * 0.25 - t * t * L * 0.56, 0]))
      rNodes.push({
        p: [p[0], Math.max(hTot * 0.09, p[1]), p[2]],
        r: baseR * 0.52 * mix(1.0, 0.35, t),
        t, flex: baseFlex + t * 0.16, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, rNodes, { sides: 7 })
    sampleLimbFur(ctx, rNodes, Math.round(105 * scale), samples, { from: 0.1, to: 0.96, hairLen: 1.08 })

    if (spec.lanterns) {
      const tip = rNodes[7]
      const podR = hTot * 0.072 * clamp(ctx.g.tipSize ?? 1, 0.6, 1.5)
      m.at().root(tip.p, DOWN, true); m.held = true
      turned(m, tip.p, DOWN, podR, [[0.18, 0], [0.68, 0.45], [1.0, 1.05], [0.84, 1.68], [0.32, 2.05], [0, 2.2]], {
        sides: ctx.sides(10),
        paint: v => {
          const glowRing = Math.sin(v * Math.PI)
          m.bind(tip.flex, 0).flex(podR * 0.45, v, k * 0.23).skin(0.84, 0.78, 0.32).ink(tint(pal.discAt(0.4 + 0.5 * v), pal.tip, glowRing * 0.6), 0.55 + 0.45 * v).glow(pal.glow2, (0.28 + glowRing * 0.62) * lit)
        },
      })
      m.held = false
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 7. 'plushCactus': Ribbed velvet saguaro, woolly barrel bulb, or forked velvet stag-antler/coral (4 plans each)! */
function buildPlushCactus(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const mode = spec.cactusMode ?? 'saguaro'
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.6, 0.25, 1.15)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.35, 1.0, detail)
  const samples = []

  if (mode === 'barrel') {
    const plan = ctx.once('plan', r => r.weighted({ solitary: 3, colony: 3, column: 2, twin: 2 }))
    const ribs = spec.ribs ?? 10
    const specs = plan === 'colony'
      ? [
          { x: 0, z: 0, rSc: 0.92, hSc: 0.96, hShare: 0.52 },
          { x: hTot * 0.38, z: hTot * 0.14, rSc: 0.58, hSc: 0.64, hShare: 0.26 },
          { x: -hTot * 0.32, z: hTot * 0.26, rSc: 0.52, hSc: 0.56, hShare: 0.22 },
          { x: -hTot * 0.12, z: -hTot * 0.36, rSc: 0.44, hSc: 0.48, hShare: 0.18 },
        ]
      : plan === 'twin'
        ? [
            { x: -hTot * 0.22, z: 0, rSc: 0.85, hSc: 0.95, hShare: 0.56 },
            { x: hTot * 0.24, z: hTot * 0.08, rSc: 0.72, hSc: 0.78, hShare: 0.48 },
          ]
        : [{ x: 0, z: 0, rSc: plan === 'column' ? 0.72 : 1.0, hSc: plan === 'column' ? 1.32 : 0.9, hShare: 1.0 }]

    for (let bi = 0; bi < specs.length; bi++) {
      const b = specs[bi]
      const R = hTot * 0.42 * mix(0.76, 1.14, spread) * b.rSc
      const bH = hTot * b.hSc
      const N = 22, nodes = []
      const leanX = plan === 'twin' ? (bi === 0 ? -0.1 : 0.12) * hTot : 0
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const r = R * Math.max(0.06, Math.sin(t * Math.PI * 0.92 + 0.14) ** (plan === 'column' ? 0.42 : 0.75))
        nodes.push({ p: [b.x + leanX * t * t, t * bH, b.z], r, t, flex: t * 0.14, phase: bi * 0.23 })
      }
      drawBodyLimb(ctx, m, nodes, { sides: 30, ribCount: ribs, ribAmp: 0.15, skinSoft: 0.6 })
      sampleLimbFur(ctx, nodes, Math.round(1500 * b.hShare * scale), samples, {
        from: 0.06, to: 0.96, ribCount: ribs, ribAmp: 0.15, hairLen: t => mix(0.85, 1.24, t) * Math.sqrt(b.rSc),
      })
      const topP = nodes[N].p
      m.at().root(topP, UP, false); m.held = true
      turned(m, [topP[0], topP[1] - R * 0.12, topP[2]], UP, R * 0.34, [[0, 0], [0.95, 0.22], [1, 0.52], [0.55, 0.72], [0, 0.76]], {
        sides: ctx.sides(12),
        paint: v => m.root(topP, UP, false).bind(0.14, bi * 0.23).flex(0).skin(0.8, 0.6).ink(tint(pal.throat, pal.tip, v), 0.6 + 0.4 * v).glow(pal.glow2, (0.35 + 0.5 * v) * lit),
      })
      m.held = false
    }
  } else if (mode === 'antler') {
    const plan = ctx.once('plan', r => r.weighted({ stag: 3, seaFan: 2, thicket: 2, spire: 2 }))
    const arms = plan === 'thicket' ? rng.int(5, 7) : plan === 'seaFan' ? rng.int(3, 4) : clamp(Math.round(ctx.g.arms ?? spec.arms ?? 4), 2, 7)
    const trunkR = hTot * (plan === 'spire' ? 0.064 : 0.072)
    groundRoots(ctx, m, hTot, trunkR * 1.15, spec.water ? 'sprawl' : 'buttress')
    const fanA = rng.range(0, TAU), fanX = [Math.cos(fanA), 0, Math.sin(fanA)]

    const growFork = (baseP, dir, L, r0, baseFlex, depth) => {
      const fNodes = []
      const fN = 6
      const bend = plan === 'spire' ? UP : safeNorm([rng.range(-0.35, 0.35), 0.58, rng.range(-0.35, 0.35)], UP)
      let p = baseP, d = dir
      for (let j = 0; j <= fN; j++) {
        const t = j / fN
        if (j > 0) {
          p = mad(p, d, L / fN)
          d = safeNorm(steer(d, bend, (plan === 'spire' ? 0.52 : 0.32) / fN), UP)
        }
        fNodes.push({
          p: [p[0], Math.max(hTot * 0.02, p[1]), p[2]],
          r: r0 * mix(1.0, 0.58, t),
          t, flex: baseFlex + t * (0.14 + depth * 0.08), phase: 0,
        })
      }
      drawBodyLimb(ctx, m, fNodes, { sides: depth === 0 ? 10 : 7, skinSoft: 0.72 })
      sampleLimbFur(ctx, fNodes, Math.round((depth === 0 ? 180 : depth === 1 ? 115 : 85) * scale), samples, {
        from: 0.08, to: 0.98, hairLen: depth === 2 ? 0.95 : 0.78,
        zone: depth === 2 ? 'tip' : 'body',
      })
      const tip = fNodes[fN]
      if (depth < 2) {
        const side = plan === 'seaFan' ? fanX : perp(d)
        const sAmp = plan === 'spire' ? 0.34 : mix(0.45, 0.75, spread)
        for (const sgn of [-1, 1]) {
          const nd = safeNorm(add(mul(d, 0.76), add(mul(side, sgn * sAmp), mul(UP, 0.28))), UP)
          growFork(tip.p, nd, L * rng.range(0.64, 0.8), tip.r * 0.88, tip.flex, depth + 1)
        }
      } else {
        const tipCapN = Math.round(18 * scale)
        spiral(tipCapN, (i, q, ga) => {
          const el = q * Math.PI * 0.5
          const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
          samples.push({
            p: mad(tip.p, nVec, tip.r * 0.9), n: nVec, dir: d,
            flex: tip.flex, phase: 0, t: 1, u: (ga % TAU) / TAU, r: tip.r,
            zone: 'tip', hairLen: 1.05,
          })
        })
      }
    }

    const baseH = plan === 'thicket' ? hTot * 0.14 : hTot * 0.28
    const baseNodes = [
      { p: [0, 0, 0], r: trunkR * 1.18, t: 0, flex: 0, phase: 0 },
      { p: [0, baseH * 0.55, 0], r: trunkR * 0.94, t: 0.14, flex: 0.05, phase: 0 },
      { p: [0, baseH, 0], r: trunkR * 0.82, t: 0.28, flex: 0.1, phase: 0 },
    ]
    drawBodyLimb(ctx, m, baseNodes, { sides: 10, skinSoft: 0.7 })
    sampleLimbFur(ctx, baseNodes, Math.round(130 * scale), samples, { from: 0.1, to: 0.95, hairLen: 0.78 })
    const hub = baseNodes[2]
    for (let k = 0; k < arms; k++) {
      let dir
      if (plan === 'seaFan') {
        const s = (k / Math.max(1, arms - 1) - 0.5) * 1.4
        dir = safeNorm(add(mul(UP, 0.85), mul(fanX, s)), UP)
      } else {
        const a = (k / arms) * TAU + rng.range(-0.22, 0.22)
        const sp = plan === 'spire' ? 0.24 : mix(0.38, 0.74, spread)
        dir = safeNorm([Math.cos(a) * sp, 0.8, Math.sin(a) * sp], UP)
      }
      growFork(hub.p, dir, hTot * rng.range(0.3, 0.44), trunkR * 0.72, hub.flex, 1)
    }
  } else {
    // Velvet saguaro (4 distinct desert cactus plans!)
    const plan = ctx.once('plan', r => r.weighted({ classic: 3, candelabra: 2, leaning: 2, organPipe: 2 }))
    const ribs = spec.ribs ?? 8
    const mainR = hTot * (plan === 'organPipe' ? 0.088 : 0.125)
    groundRoots(ctx, m, hTot, mainR * 0.95, 'sprawl')

    if (plan === 'organPipe') {
      // Multi-column ribbed velvet organ-pipe cluster rising from one basal foot!
      const pipes = rng.int(4, 6)
      for (let k = 0; k < pipes; k++) {
        const a = (k / pipes) * TAU + rng.range(-0.2, 0.2)
        const pH = hTot * (k === 0 ? 1.04 : rng.range(0.58, 0.9))
        const elbow = k === 0 ? hTot * 0.03 : hTot * rng.range(0.14, 0.28)
        const pNodes = []
        const pN = 12
        for (let j = 0; j <= pN; j++) {
          const t = j / pN
          const out = elbow * smooth(0, 0.34, t)
          pNodes.push({
            p: [Math.cos(a) * out, t * pH, Math.sin(a) * out],
            r: mainR * (k === 0 ? 1.12 : 0.85) * (0.82 + 0.2 * Math.sin(t * Math.PI)),
            t, flex: t * 0.24, phase: k * 0.19,
          })
        }
        drawBodyLimb(ctx, m, pNodes, { sides: 24, ribCount: ribs, ribAmp: 0.15, skinSoft: 0.75 })
        sampleLimbFur(ctx, pNodes, Math.round((k === 0 ? 620 : 380) * scale), samples, { from: 0.06, to: 0.98, ribCount: ribs, ribAmp: 0.15, hairLen: 0.95 })
      }
    } else {
      const leanA = rng.range(0, TAU)
      const leanAmt = plan === 'leaning' ? hTot * 0.22 : 0
      const tN = 14, tNodes = []
      for (let i = 0; i <= tN; i++) {
        const t = i / tN
        const r = mainR * (0.85 + 0.22 * Math.sin(t * Math.PI)) * (1 - 0.14 * t)
        tNodes.push({
          p: [Math.cos(leanA) * leanAmt * t * t + Math.sin(t * 2.4) * hTot * 0.02, t * hTot, Math.sin(leanA) * leanAmt * t * t + Math.cos(t * 2.1) * hTot * 0.02],
          r, t, flex: t * 0.22, phase: 0,
        })
      }
      drawBodyLimb(ctx, m, tNodes, { sides: 26, ribCount: ribs, ribAmp: 0.15, skinSoft: 0.78 })
      sampleLimbFur(ctx, tNodes, Math.round(1350 * scale), samples, { from: 0.05, to: 0.98, ribCount: ribs, ribAmp: 0.15, hairLen: 1.02 })

      const armCount = plan === 'candelabra' ? rng.int(4, 6) : clamp(Math.round(ctx.g.arms ?? spec.arms ?? 3), 2, 5)
      for (let k = 0; k < armCount; k++) {
        const a = (k / armCount) * TAU + rng.range(-0.25, 0.25)
        const forkT = plan === 'candelabra' ? mix(0.38, 0.56, k / Math.max(1, armCount - 1)) : mix(0.34, 0.66, (k + 0.5) / armCount)
        const fi = forkT * tN, idx = Math.min(tN - 1, Math.floor(fi))
        const baseP = lerp(tNodes[idx].p, tNodes[idx + 1].p, fi - idx)
        const baseFlex = mix(tNodes[idx].flex, tNodes[idx + 1].flex, fi - idx)
        const outDir = [Math.cos(a), 0, Math.sin(a)]
        const elbowOut = hTot * mix(0.18, 0.34, spread) * (plan === 'candelabra' ? 1.15 : 1)
        const armH = hTot * rng.range(0.34, 0.54)
        const aNodes = []
        const aN = 10
        for (let j = 0; j <= aN; j++) {
          const t = j / aN
          const out = elbowOut * smooth(0, 0.48, t)
          const up = armH * Math.pow(Math.max(0, (t - 0.22) / 0.78), 1.25)
          aNodes.push({
            p: add(baseP, add(mul(outDir, out), [0, up, 0])),
            r: mainR * 0.68 * mix(0.72, 0.92, smooth(0.2, 0.85, t)),
            t, flex: baseFlex + t * 0.16, phase: 0,
          })
        }
        drawBodyLimb(ctx, m, aNodes, { sides: 22, ribCount: ribs, ribAmp: 0.15, skinSoft: 0.78 })
        sampleLimbFur(ctx, aNodes, Math.round(400 * scale), samples, { from: 0.1, to: 0.98, ribCount: ribs, ribAmp: 0.15, hairLen: 0.96 })
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/**
 * Sculpted concentric iridescent peacock ocellus eye-spot medallion at the gracefully arched plume tip.
 * Uses smooth curved feather surface + layered concentric iris/pupil rings (ZERO jagged triangles or whiteout!).
 */
function drawPeacockOcellus(ctx, m, tipP, tipTan, sideDir, eyeW, eyeL, flex, ph) {
  const { pal, lit } = ctx
  const upN = safeNorm(cross(sideDir, tipTan), UP)
  const f = { o: mad(tipP, tipTan, -eyeL * 0.12), x: sideDir, y: tipTan, z: upN }
  const nu = ctx.k(14, 8), nv = ctx.k(12, 7)

  const bronze = tint(pal.base, pal.top, 0.65)
  const tealRing = tint(pal.discAt(0.72), pal.rim, 0.48)
  const goldHalo = tint(pal.rim, pal.tip, 0.55)
  const deepPupil = darken(tint(pal.base, pal.throat, 0.45), 0.32)

  m.at(f, 1)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2 // -1..1 across medallion width
    // Classic rounded-teardrop peacock eye-spot silhouette with slight notched base!
    const env = Math.sin(Math.pow(clamp(v, 0.001, 0.999), 0.62) * Math.PI)
    const w = eyeW * env * (1 + 0.06 * Math.cos(v * Math.PI * 2))
    const archZ = -eyeW * 0.18 * (s * s) - eyeL * 0.14 * (v * v)
    return [s * w, v * eyeL, archZ]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const s = (u - 0.5) * 2
      // Concentric elliptical distance from eye-spot center at (0, 0.56)
      const dx = s * 1.15
      const dy = (v - 0.56) * 2.05
      const rEye = Math.hypot(dx, dy)
      // Tiny dark heart-pupil -> turquoise-gold iris -> bronze-emerald outer feather vane
      const inPupil = 1 - smooth(0.2, 0.34, rEye)
      const inIris = smooth(0.24, 0.38, rEye) * (1 - smooth(0.54, 0.68, rEye))
      const inGold = smooth(0.56, 0.68, rEye) * (1 - smooth(0.78, 0.92, rEye))
      const glint = 1 - smooth(0.05, 0.16, Math.hypot(dx - 0.08, dy - 0.12))
      const barbLine = 0.88 + 0.12 * Math.sin(Math.atan2(dy, dx) * 28)

      let col = tint(bronze, tealRing, inIris * 0.9)
      col = tint(col, goldHalo, inGold * 0.72)
      col = tint(col, deepPupil, inPupil * 0.94)
      col = tint(col, pal.tip, glint * 0.95)
      col = darken(col, barbLine)

      const glowAmt = (inIris * 0.48 + inGold * 0.28 + glint * 0.85) * lit
      const gCol = glint > 0.3 || inGold > 0.4 ? pal.glow2 : pal.glow
      m.root(p, UP, false).bind(flex, ph).flex(0).skin(0.62, 0.78, 0.76).ink(col, 0.68 + 0.32 * (1 - inPupil * 0.5)).glow(gCol, clamp(glowAmt, 0, 0.78))
    },
  })
}

/** 8. 'mothPlume': Fountain of gracefully arched iridescent peacock / bipectinate luna-moth fronds (4 plans)! */
function buildMothPlume(ctx, m, spec) {
  const { rng, pal, height: H, detail } = ctx
  const plan = ctx.once('plan', r => r.weighted({ fountain: 3, fanDisplay: 3, waterfall: 2, tieredCrown: 2 }))
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const fronds = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 7) + (plan === 'fanDisplay' ? 2 : 0), 4, 12)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.4, 1.0, detail)
  const fanAxis = rng.range(0, TAU)

  // Organic sprawling/buttress basal roots — NEVER glowing spiderweb!
  groundRoots(ctx, m, hTot, hTot * 0.085, plan === 'fanDisplay' ? 'buttress' : 'sprawl')
  const samples = []

  // Plump sculpted velvet basal moth-thorax bulb grounded at y = 0
  const bulbR = hTot * 0.135
  m.at().root([0, 0, 0], UP, false)
  turned(m, [0, 0, 0], UP, bulbR, [[0.88, 0], [1.14, 0.42], [1.02, 0.9], [0.62, 1.3], [0, 1.48]], {
    sides: ctx.sides(14),
    paint: v => m.root([0, 0, 0], UP, false).bind(0.02, 0).flex(0).skin(0.6, 0.24).ink(ctx.mark(darken(tint(pal.base, pal.stem, 0.3 + 0.45 * v), 0.78), [0, v * bulbR, 0], v), 0.38 + 0.54 * v).glow(),
  })
  // Soft velvety down hugging the basal thorax bulb
  const downN = Math.round(145 * scale)
  spiral(downN, (i, q, ga) => {
    const el = mix(0.22, Math.PI * 0.62, q)
    const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
    samples.push({
      p: [nVec[0] * bulbR * 1.02, Math.max(0.01 * hTot, nVec[1] * bulbR * 1.3 + bulbR * 0.22), nVec[2] * bulbR * 1.02],
      n: nVec, dir: UP, flex: 0.02, phase: 0, t: 0.1, u: (ga % TAU) / TAU, r: bulbR * 0.38,
      zone: 'base', hairLen: 0.58,
    })
  })

  const isPeacock = spec.eyeSpots !== false
  for (let k = 0; k < fronds; k++) {
    const ringQ = k / Math.max(1, fronds - 1)
    let a, fH, reach, droopAmt
    if (plan === 'fanDisplay') {
      // Dramatic theatrical flat peacock tail display fan!
      const fanFrac = (ringQ - 0.5) * 2 // -1..1
      a = fanAxis + fanFrac * 1.18
      fH = hTot * (1.06 - 0.24 * fanFrac * fanFrac) * rng.range(0.94, 1.04)
      reach = hTot * (0.16 + 0.54 * Math.abs(fanFrac)) * mix(0.75, 1.15, spread)
      droopAmt = 0.16 + 0.12 * Math.abs(fanFrac)
    } else if (plan === 'waterfall') {
      // Sweeping asymmetric cascading waterfall of long plumes!
      a = fanAxis + (ringQ - 0.5) * 1.55 + rng.range(-0.14, 0.14)
      fH = hTot * mix(0.72, 1.08, 1 - ringQ * 0.35)
      reach = hTot * mix(0.45, 0.78, spread) * rng.range(0.86, 1.16)
      droopAmt = 0.38
    } else if (plan === 'tieredCrown') {
      // Inner upright regal plumes + outer cascading skirt
      const inner = k < Math.ceil(fronds * 0.42)
      a = k * GOLDEN + rng.range(-0.16, 0.16)
      fH = hTot * (inner ? rng.range(0.95, 1.12) : rng.range(0.64, 0.82))
      reach = hTot * (inner ? 0.26 : 0.62) * mix(0.75, 1.15, spread)
      droopAmt = inner ? 0.14 : 0.34
    } else {
      a = k * GOLDEN + rng.range(-0.16, 0.16)
      fH = hTot * mix(1.04, 0.76, ringQ * 0.52) * rng.range(0.92, 1.08)
      reach = hTot * mix(0.32, 0.64, spread) * mix(0.58, 1.16, ringQ)
      droopAmt = 0.24
    }

    const ph = k * 0.17
    const outDir = [Math.cos(a), 0, Math.sin(a)]
    const sideDir = [-Math.sin(a), 0, Math.cos(a)]

    const fNodes = []
    const fN = 14
    for (let j = 0; j <= fN; j++) {
      const t = j / fN
      const rOut = reach * Math.pow(t, 1.12)
      const y = Math.sin(t * Math.PI * (0.52 + droopAmt * 0.34)) * fH * (1 + droopAmt * 0.14)
      fNodes.push({
        p: [outDir[0] * rOut, Math.max(0.02 * hTot, y), outDir[2] * rOut],
        r: hTot * 0.0125 * mix(1.35, 0.24, t),
        t, flex: t * 0.52, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, fNodes, { sides: 6, cap: 'point', skinSoft: 0.55 })

    // Dense silky bilateral feather barbs sweeping gracefully along both sides of the curved rachis!
    const pairs = Math.round((spec.barbPairs ?? 36) * scale * 1.18)
    for (let b = 0; b < pairs; b++) {
      const t = mix(0.14, isPeacock ? 0.92 : 0.96, b / Math.max(1, pairs - 1))
      const fi = t * fN, idx = Math.min(fN - 1, Math.floor(fi)), frac = fi - idx
      const q = lerp(fNodes[idx].p, fNodes[idx + 1].p, frac)
      const fl = mix(fNodes[idx].flex, fNodes[idx + 1].flex, frac)
      const r = mix(fNodes[idx].r, fNodes[idx + 1].r, frac)
      const tan = safeNorm(sub(fNodes[Math.min(fN, idx + 1)].p, fNodes[Math.max(0, idx)].p), UP)
      const planeN = safeNorm(cross(sideDir, tan), UP)
      const env = isPeacock
        ? (0.42 + 0.76 * Math.sin(Math.pow(clamp((t - 0.1) / 0.88), 0.72) * Math.PI * 0.9))
        : Math.sin(Math.pow(clamp((t - 0.12) / 0.86), 0.68) * Math.PI)
      for (const sgn of [-1, 1]) {
        const bNorm = safeNorm(add(mul(sideDir, sgn * 0.88), add(mul(tan, 0.44), mul(planeN, 0.1))), sideDir)
        samples.push({
          p: q, n: bNorm, dir: tan, planeN,
          flex: fl, phase: ph, t, u: (b / pairs + (sgn > 0 ? 0.5 : 0)) % 1,
          r: r * 0.85,
          zone: 'body',
          hairLen: (spec.barbLen ?? 1.24) * clamp(env, 0.36, 1.38),
          widthScale: isPeacock ? 1.08 : 0.95,
        })
        // Secondary fine barbules on luna-moth antennae for unmistakable bipectinate feather lace!
        if (!isPeacock && detail > 0.35 && b % 2 === 0 && env > 0.4) {
          const midBarb = mad(q, bNorm, hTot * 0.048 * env)
          const subNorm = safeNorm(add(mul(tan, 0.85), mul(sideDir, sgn * 0.45)), tan)
          samples.push({
            p: midBarb, n: subNorm, dir: bNorm, planeN,
            flex: fl, phase: ph, t, u: b / pairs,
            r: r * 0.5, zone: 'barbule', hairLen: 0.9 * env, widthScale: 0.8,
          })
        }
      }
    }

    // Hero sculpted iridescent peacock eye-spot medallion + fine radiating golden-emerald halo fringe!
    if (isPeacock) {
      const tip = fNodes[fN]
      const rawTan = safeNorm(sub(tip.p, fNodes[fN - 1].p), UP)
      // Orient the ocellus vertically/drooping outward so its concentric peacock eye-spot faces the viewer proudly!
      const tipTan = safeNorm(steer(rawTan, safeNorm(add(mul(outDir, 0.35), mul(DOWN, 0.94)), DOWN), 0.58), DOWN)
      const planeN = safeNorm(cross(sideDir, tipTan), outDir)
      const eyeW = hTot * rng.range(0.088, 0.112) * clamp(ctx.g.tipSize ?? 1, 0.75, 1.35)
      const eyeL = eyeW * 1.92
      drawPeacockOcellus(ctx, m, tip.p, tipTan, sideDir, eyeW, eyeL, tip.flex, ph)

      // Delicate radiant feather fringe rooted right on the ocellus medallion surface (0 floating!)
      const eyeN = Math.round(18 * mix(0.5, 1.0, detail))
      const eyeOrigin = mad(tip.p, tipTan, -eyeL * 0.12)
      for (let e = 0; e < eyeN; e++) {
        const ef = e / Math.max(1, eyeN - 1)
        const ea = mix(-1.35, 1.35, ef)
        const vOnEye = clamp(0.48 + 0.42 * Math.cos(ea), 0.15, 0.92)
        const sOnEye = Math.sin(ea) * 0.78
        const env = Math.sin(Math.pow(vOnEye, 0.62) * Math.PI)
        const archZ = -eyeW * 0.18 * (sOnEye * sOnEye) - eyeL * 0.14 * (vOnEye * vOnEye)
        const rootOnEye = add(add(mad(eyeOrigin, tipTan, vOnEye * eyeL), mul(sideDir, sOnEye * eyeW * env)), mul(planeN, archZ))
        const nVec = safeNorm(add(mul(tipTan, Math.cos(ea)), mul(sideDir, Math.sin(ea))), tipTan)
        samples.push({
          p: rootOnEye, n: nVec, dir: tipTan, planeN,
          flex: tip.flex, phase: ph, t: 1, u: ef, r: tip.r * 0.5,
          zone: 'eyeFringe',
          hairLen: 0.95 * (0.72 + 0.45 * Math.cos(ea * 0.7)),
          widthScale: 0.88,
        })
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

// ---------------------------------------------------------------------------
// Declarative Fur Flora Compiler
// ---------------------------------------------------------------------------
const SILHOUETTES = {
  dome: buildDome,
  yetiTree: buildYetiTree,
  caterpillarSpire: buildCaterpillarSpire,
  pompomBush: buildPompomBush,
  maneTower: buildManeTower,
  fleeceVine: buildFleeceVine,
  plushCactus: buildPlushCactus,
  mothPlume: buildMothPlume,
}

/**
 * Compile a declarative fur flora specification into a complete AstrobotanyJS family build(ctx, m) function.
 */
export function makeFurBuilder(spec) {
  const buildSil = SILHOUETTES[spec.silhouette] ?? buildDome
  return function buildFurFlora(ctx, m) {
    buildSil(ctx, m, spec)
    m.at()
  }
}
