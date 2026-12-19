// Parametric Fur, Wool, Fleece, Feather & Mane Flora Engine for AstrobotanyJS.
// Supports 7 tactile fur textures:
//   'shag' | 'curly' | 'plush' | 'mane' | 'feather' | 'caterpillar' | 'frostfur'
// and 8 distinct botanical silhouettes:
//   'dome' | 'yetiTree' | 'caterpillarSpire' | 'pompomBush' | 'maneTower' | 'fleeceVine' | 'plushCactus' | 'mothPlume'
//
// Zero-tear animation guarantee:
//   Every structural trunk, limb, dome, or bulb uses per-ring m.root(q, UP, false).bind(flexAtNode, ph).flex(0).
//   Every fur lock, fleece ringlet, plush tuft, whisker, frost prism, or feather barb rooted at point q embeds slightly
//   inside the skin and uses the EXACT same m.bind(flexAtNode, ph) while starting its own m.flex(hairAmp, v, hairPh)
//   at v = 0 (along = 0 at root -> 1 at tip), so every hair root stays 100% welded to the skin as tips ripple in wind.
import { add, clamp, cross, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]

const safeNorm = (v, fallback = UP) => {
  const l = len(v)
  return l > 1e-6 ? mul(v, 1 / l) : fallback
}
const tint = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]

/** Record minimal rootstock stub and grow grounding roots at y = 0. */
function groundRoots(ctx, m, H, r, style = 'sprawl') {
  if (style === 'none') return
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
  const fn = ROOTS[style] ?? ROOTS.sprawl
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
    const hw = widths[j], p = pts[j]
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
    return { dark: 0.15 * (1 - wave), light: 0.5 + 0.5 * wave, spot: smooth(0.58, 0.95, wave) }
  }
  const grad = clamp((s.t ?? p[1] / Math.max(0.1, H)) * 0.85 + 0.15)
  return { dark: 0.35 * (1 - grad), light: grad, spot: smooth(0.68, 1, grad) }
}

/** Resolve root/mid/tip colors and material properties for a hair sample. */
function furPalette(pal, pat, texture, s) {
  const darkRoot = tint(pal.base, pal.stem, 0.28)
  const lightRoot = tint(pal.stem, pal.top, 0.45)
  const darkTip = tint(pal.stemAt(0.45), pal.disc, 0.42)
  const lightTip = tint(pal.discAt(0.7), pal.rim, 0.55)
  const tone = clamp(pat.light * 0.8 + pat.spot * 0.65 - pat.dark * 0.6 + 0.2)

  let rootC = tint(darkRoot, lightRoot, tone)
  let tipC = tint(darkTip, lightTip, tone)
  let glowC = pat.spot > 0.42 ? pal.glow2 : pal.glow
  let soft = 0.8, gloss = 0.32, pearl = 0.08

  if (texture === 'curly') {
    rootC = tint(pal.stem, pal.disc, 0.28 + tone * 0.35)
    tipC = tint(pal.discAt(0.55), pal.thread, 0.45 + pat.spot * 0.35)
    soft = 0.86; gloss = 0.2; pearl = 0.06
  } else if (texture === 'plush') {
    if (pat.spot > 0.08) tipC = tint(tipC, tint(pal.discAt(0.75), pal.tip, 0.5), clamp(pat.spot * 0.8))
    soft = 0.88; gloss = 0.24; pearl = 0.1
  } else if (texture === 'mane') {
    rootC = tint(pal.base, pal.throat, 0.5)
    tipC = s.zone === 'whisker' ? tint(pal.thread, pal.tip, 0.65) : tint(pal.discAt(0.72), pal.rim, 0.65)
    glowC = s.zone === 'whisker' ? pal.glow2 : pal.glow
    soft = 0.82; gloss = 0.52; pearl = 0.24
  } else if (texture === 'feather') {
    rootC = tint(pal.stem, pal.top, 0.55)
    tipC = s.zone === 'eye' ? tint(pal.tip, pal.rim, 0.72) : tint(pal.discAt(0.65), pal.rim, 0.62)
    glowC = s.zone === 'eye' ? pal.glow2 : pal.glow
    soft = 0.72; gloss = 0.68; pearl = 0.62
  } else if (texture === 'caterpillar') {
    const hi = s.zone === 'dorsal' ? 1 : pat.spot
    rootC = tint(pal.base, pal.stem, 0.35)
    tipC = hi > 0.48 ? tint(pal.tip, pal.rim, 0.6) : tint(pal.base, pal.top, 0.48)
    glowC = s.zone === 'dorsal' ? pal.glow2 : pal.glow
    soft = 0.78; gloss = 0.34; pearl = 0.14
  } else if (texture === 'frostfur') {
    rootC = tint(pal.base, pal.top, 0.42)
    tipC = tint(pal.rim, pal.thread, 0.75)
    glowC = pal.glow
    soft = 0.62; gloss = 0.86; pearl = 0.42
  }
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
  const widthBoost = mix(1.68, 1.0, detail)
  const glowBoost = opts.glow ?? 0.55
  const curlTurns = opts.curlTurns ?? clamp((ctx.g.curl ?? 0.75) * 1.45, 0.75, 1.85)
  const isWater = !!opts.water

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]
    const n = safeNorm(s.n, UP)
    const tang = safeNorm(sub(s.dir ?? UP, mul(n, dot(s.dir ?? UP, n))), perp(n))
    const pat = coatPattern(s.p, H, s, pattern, patternScale, seed)
    const { rootC, tipC, glowC, soft, gloss, pearl } = furPalette(pal, pat, texture, s)

    // Embed hair root slightly inside host skin so zero hairs ever float above faceted tubes/domes.
    const embed = Math.min((s.r ?? H * 0.08) * 0.28, H * 0.015)
    const r0 = mad(s.p, n, -embed)
    const rootP = [r0[0], Math.max(0.002 * H, r0[1]), r0[2]]
    const hairPh = (s.phase ?? 0) + ((s.u ?? i * 0.13) * 0.47 + (s.t ?? 0) * 0.35)
    const localLen = (s.hairLen ?? 1) * lenScale * rng.range(0.78, 1.24)
    const liftAxis = safeNorm(add(mul(n, 0.78), mul(tang, 0.35)), UP)

    m.at().root(rootP, liftAxis, true)
    m.held = true

    if (texture === 'shag') {
      // Long cascading shaggy locks draping downwards with soft organic S-waves.
      const L = H * 0.17 * localLen
      const hw0 = clamp(H * 0.0145, 0.004, H * 0.032) * widthBoost * (s.widthScale ?? 1) * rng.range(0.85, 1.2)
      const segs = detail > 0.45 ? 3 : 2
      const droop = opts.shagDroop ?? 0.88
      const side0 = safeNorm(cross(n, UP), perp(n))
      const rollA = rng.range(-0.45, 0.45)
      let p = rootP
      let d = safeNorm(add(mul(n, 0.72), add(mul(tang, 0.22), mul(DOWN, 0.28 * droop))), n)
      const goal = safeNorm(add(mul(DOWN, droop), add(mul(n, 0.24), mul(tang, 0.18))), DOWN)
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        const wave = Math.sin(q * Math.PI * 1.8 + i * 1.1) * L * 0.08
        const sVec = safeNorm(rotate(side0, d, rollA + q * 0.35), perp(d))
        p = add(mad(p, d, L / segs), mul(sVec, wave))
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        sides.push(sVec)
        widths.push(hw0 * (1 - ((k - 1) / segs) * 0.58))
        d = safeNorm(steer(d, goal, 0.92 / segs), goal)
      }
      const amp = Math.min(H * 0.14, L * (isWater ? 0.52 : 0.36))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.08, 0.92, v))
        const gA = smooth(0.45, 1, v) * glowBoost * (0.45 + 0.55 * pat.light) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, 0.42 + 0.58 * v).glow(glowC, clamp(gA))
      })
    } else if (texture === 'curly') {
      // Tight spiralling curly mohair / sheep-fleece ringlets coiled in 3D helices.
      const L = H * 0.125 * localLen
      const coilR = L * mix(0.26, 0.38, rng.next())
      const hw0 = clamp(H * 0.019, 0.0045, H * 0.038) * widthBoost * (s.widthScale ?? 1)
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
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        const sVec = safeNorm(add(mul(uAx, -Math.sin(ang)), mul(vAx, Math.cos(ang))), uAx)
        sides.push(sVec)
        widths.push(hw0 * mix(1.0, 0.46, (k - 1) / segs))
      }
      const amp = Math.min(H * 0.075, L * 0.32)
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.1, 0.9, v))
        const gA = smooth(0.5, 1, v) * glowBoost * (0.35 + 0.55 * pat.spot) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, 0.46 + 0.54 * v).glow(glowC, clamp(gA))
      })
    } else if (texture === 'plush') {
      // Dense soft velvet pile & subtle arched guard tufts hugging limbs/domes/cacti.
      const isGuard = s.zone === 'guard' || s.zone === 'rib' || s.zone === 'tip'
      const L = H * (isGuard ? 0.125 : 0.088) * localLen
      const hw0 = clamp(H * (isGuard ? 0.013 : 0.0195), 0.004, H * 0.038) * widthBoost * (s.widthScale ?? 1)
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
        const c = tint(rootC, tipC, smooth(0.08, 0.92, v))
        const gA = smooth(0.42, 1, v) * glowBoost * (isGuard ? 0.92 : (0.32 + 0.5 * pat.spot + 0.25 * pat.light)) * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, 0.45 + 0.55 * v).glow(glowC, clamp(gA))
      })
    } else if (texture === 'mane') {
      // Dramatic radial lion-mane collars & glowing fiber-optic whisker filaments!
      const isWhisker = s.zone === 'whisker'
      const isCollar = s.zone === 'collar' || s.zone === 'head'
      const L = H * (isWhisker ? 0.28 : isCollar ? 0.24 : 0.13) * localLen
      const hw0 = clamp(H * (isWhisker ? 0.008 : isCollar ? 0.02 : 0.016), 0.003, H * 0.04) * widthBoost * (s.widthScale ?? 1)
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
          ? (k === segs ? hw0 * 2.15 : hw0 * mix(1.0, 0.55, (k - 1) / segs))
          : hw0 * (1 - ((k - 1) / segs) * 0.55)
        widths.push(w)
        d = safeNorm(steer(d, goal, 0.8 / segs), goal)
      }
      const amp = Math.min(H * 0.16, L * (isWhisker ? 0.52 : 0.36))
      furRibbon(m, pts, sides, widths, v => {
        const c = tint(rootC, tipC, smooth(0.06, 0.9, v))
        const tipFlash = isWhisker ? smooth(0.55, 1, v) * 1.15 : smooth(0.45, 1, v) * glowBoost
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, isWhisker ? 0.9 : gloss, isWhisker ? 0.45 : pearl).ink(c, 0.44 + 0.56 * v).glow(glowC, clamp(tipFlash * lit))
      })
    } else if (texture === 'feather') {
      // Iridescent peacock / luna-moth feather barbs & glowing eye-spot vane flares.
      const isEye = s.zone === 'eye'
      const L = H * (isEye ? 0.14 : 0.115) * localLen
      const hw0 = clamp(H * (isEye ? 0.02 : 0.011), 0.003, H * 0.036) * widthBoost * (s.widthScale ?? 1)
      const segs = detail > 0.42 ? 3 : 2
      let p = rootP
      let d = safeNorm(add(mul(n, 0.74), mul(tang, 0.58)), n)
      const goal = safeNorm(add(mul(tang, 0.72), add(mul(n, 0.48), mul(DOWN, 0.2))), tang)
      const sVec0 = safeNorm(cross(d, UP), perp(d))
      const pts = [rootP], sides = [], widths = []
      for (let k = 1; k <= segs; k++) {
        const q = k / segs
        p = mad(p, d, L / segs)
        if (p[1] < 0.005 * H) p = [p[0], 0.005 * H, p[2]]
        pts.push(p)
        sides.push(sVec0)
        // Eye-spot feathers swell into a broad scalloped teardrop vane!
        widths.push(isEye ? hw0 * (0.55 + 0.95 * Math.sin(q * Math.PI * 0.85)) : hw0 * mix(1.0, 0.38, (k - 1) / segs))
        d = safeNorm(steer(d, goal, 0.72 / segs), goal)
      }
      const amp = Math.min(H * 0.13, L * 0.44)
      furRibbon(m, pts, sides, widths, v => {
        let c = tint(rootC, tipC, smooth(0.08, 0.9, v))
        let gC = glowC
        let gA = smooth(0.45, 1, v) * glowBoost * 0.85
        if (isEye) {
          // Concentric peacock eye-spot ocellus: dark sapphire pupil -> blazing gold/cyan halo!
          const pupil = smooth(0.42, 0.62, v) * (1 - smooth(0.72, 0.88, v))
          const halo = smooth(0.68, 0.96, v)
          c = tint(tint(c, pal.throat, pupil * 0.85), pal.rim, halo * 0.85)
          gC = pupil > 0.35 ? pal.glow : pal.glow2
          gA = (0.35 + pupil * 0.6 + halo * 0.85) * lit
        } else {
          gA *= lit
        }
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, 0.48 + 0.52 * v).glow(gC, clamp(gA))
      })
    } else if (texture === 'caterpillar') {
      // Segmented woolly-bear bristle rings + bold contrasting neon dorsal mohawk tufts!
      const isDorsal = s.zone === 'dorsal'
      const L = H * (isDorsal ? 0.165 : 0.085) * localLen
      const hw0 = clamp(H * (isDorsal ? 0.014 : 0.0115), 0.003, H * 0.03) * widthBoost * (s.widthScale ?? 1)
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
        const c = tint(rootC, tipC, smooth(0.12, 0.9, v))
        const gA = smooth(0.45, 1, v) * (isDorsal ? 0.95 : (pat.spot > 0.45 ? 0.72 : 0.14)) * glowBoost * 1.2 * lit
        m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(soft, gloss, pearl).ink(c, 0.44 + 0.56 * v).glow(glowC, clamp(gA))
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
        const rBase = clamp(H * 0.0095, 0.0025, H * 0.022) * mix(1.35, 1.0, detail)
        furPrism(m, pts, [rBase, rBase * 0.6], v => {
          const c = tint(rootC, pal.rim, smooth(0.15, 0.88, v))
          const gA = smooth(0.4, 1, v) * (0.65 + 0.35 * pat.spot) * glowBoost * 1.2 * lit
          m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(0.52, 0.94, 0.55).ink(c, 0.55 + 0.45 * v).glow(pal.glow, clamp(gA))
        })
      } else {
        const hw0 = clamp(H * 0.0145, 0.0035, H * 0.032) * widthBoost * (s.widthScale ?? 1)
        const sVec0 = safeNorm(cross(d, UP), perp(d))
        furRibbon(m, pts, [sVec0, sVec0], [hw0, hw0 * 0.48], v => {
          const c = tint(rootC, tipC, smooth(0.1, 0.92, v))
          const gA = smooth(0.52, 1, v) * glowBoost * 0.78 * lit
          m.bind(s.flex, s.phase).flex(amp, v, hairPh).skin(0.76, 0.65, 0.25).ink(c, 0.46 + 0.54 * v).glow(pal.glow, clamp(gA))
        })
      }
    }

    m.held = false
  }
  m.at()
}

// ---------------------------------------------------------------------------
// Helper: sample fur attachment sites evenly along a structural limb's tube
// ---------------------------------------------------------------------------
function sampleLimbFur(ctx, nodes, count, samples, {
  from = 0.08, to = 0.98, zone = 'body', hairLen = 1, widthScale = 1,
  bandFreq = 0, dorsalDir = null, ribCount = 0,
} = {}) {
  const { rng } = ctx
  const pts = nodes.map(n => n.p)
  const fs = frames(pts)
  const last = nodes.length - 1
  for (let i = 0; i < count; i++) {
    const t = clamp(mix(from, to, (i + rng.range(0.1, 0.9)) / Math.max(1, count)), 0.02, 0.995)
    const fi = t * last
    const idx = Math.min(last - 1, Math.floor(fi)), frac = fi - idx
    const n0 = nodes[idx], n1 = nodes[idx + 1]
    const f = fs[Math.min(fs.length - 1, Math.round(fi))]
    const center = lerp(n0.p, n1.p, frac)
    const rad = mix(n0.r, n1.r, frac)
    const flex = mix(n0.flex, n1.flex, frac)
    const phase = n0.phase
    const a = (i * GOLDEN + rng.range(-0.22, 0.22)) % TAU
    const ribMul = ribCount > 0 ? (1 + 0.16 * Math.cos(a * ribCount)) : 1
    const radAt = rad * ribMul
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

/** Draw a structural limb tube with zero-tear per-ring root & bind. */
function drawBodyLimb(ctx, m, nodes, { sides = 10, ribCount = 0, ribAmp = 0.16, bandFreq = 0, cap = 'round', skinSoft = 0.55 } = {}) {
  const { pal, lit } = ctx
  const pts = nodes.map(n => n.p)
  const fs = frames(pts)
  const last = nodes.length - 1
  m.at()
  tube(m, fs, {
    sides: ctx.sides(sides), keepRoot: true, cap,
    radius: t => {
      const fi = clamp(t) * last, i = Math.min(last - 1, Math.floor(fi))
      return mix(nodes[i].r, nodes[i + 1].r, fi - i)
    },
    section: ribCount > 0 ? a => 1 + ribAmp * Math.cos(a * ribCount) : undefined,
    paint: (t, a, p) => {
      const fi = clamp(t) * last, i = Math.min(last - 1, Math.floor(fi)), frac = fi - i
      const q = lerp(nodes[i].p, nodes[i + 1].p, frac)
      const fl = mix(nodes[i].flex, nodes[i + 1].flex, frac)
      const ph = nodes[i].phase
      const band = bandFreq > 0 ? smooth(0.45, 0.85, 0.5 + 0.5 * Math.sin(t * TAU * bandFreq)) : 0
      const c = bandFreq > 0
        ? tint(tint(pal.base, pal.stem, 0.45), pal.discAt(0.55), band * 0.72)
        : pal.stemAt(0.15 + t * 0.65)
      m.root(q, UP, false).bind(fl, ph).flex(0).skin(skinSoft, 0.15).ink(c, ctx.ground(p)).glow(band > 0.5 ? pal.glow2 : pal.glow, (band * 0.32 + t * 0.08) * lit)
    },
  })
}

// ---------------------------------------------------------------------------
// 8 Distinct Furry Plant Silhouettes
// ---------------------------------------------------------------------------

/** 1. 'dome': Sculpted multi-whorl living pelt / angora / frost cushion mound. */
function buildDome(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const spread = clamp(ctx.g.spread ?? 0.62, 0.25, 1.15)
  const patchR = H * mix(0.76, 1.28, spread) * (spec.domeRadius ?? 1)
  const patchH = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.45) * (spec.domeHeight ?? 0.74)
  const seed = rng.range(0, 80)
  const lobes = spec.lobes ?? rng.int(2, 4)
  const axisA = rng.range(0, TAU), ca = Math.cos(axisA), sa = Math.sin(axisA)
  const spin0 = rng.sign()

  const whorls = [{ x: -ca * patchR * 0.12, z: -sa * patchR * 0.12, spin: spin0 * 1.15, rad: patchR * 0.36 }]
  for (let i = 1; i < lobes; i++) {
    const a = (i / (lobes - 1)) * TAU + axisA + rng.range(-0.25, 0.25), q = rng.range(0.32, 0.48)
    whorls.push({ x: Math.cos(a) * patchR * q, z: Math.sin(a) * patchR * q, spin: (i % 2 ? -1 : 1) * spin0, rad: patchR * 0.32 })
  }

  const edgeScale = a => 0.92 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.cos(a * 5 - seed * 1.4)
  const heightAt = (x, z) => {
    const q = Math.hypot(x, z) / (patchR * edgeScale(Math.atan2(z, x)))
    if (q >= 1) return 0
    let h = patchH * Math.max(0, 1 - q * q) ** 0.72
    let boss = 0
    for (let i = 0; i < whorls.length; i++) {
      const w = whorls[i], d2 = (x - w.x) ** 2 + (z - w.z) ** 2
      boss += (i === 0 ? 0.18 : 0.14) * Math.exp(-d2 / (w.rad * w.rad))
    }
    const n = 1 + 0.08 * fbm(x / patchR * 2.4 + seed, 0.3, z / patchR * 2.4 + seed, 2)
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
      fx += (dx * 0.55 - dz * w.spin * 1.1) / r * wt
      fz += (dz * 0.55 + dx * w.spin * 1.1) / r * wt
    }
    return safeNorm([fx, 0, fz], [ca, 0, sa])
  }
  const strokePh = (x, z) => clamp((Math.hypot(x - whorls[0].x, z - whorls[0].z) / (patchR * 1.15)) * 0.85, 0.02, 0.98)

  // Closed sculpted hide dome + bottom sole at y = 0 (dense enough so every hair sits on the skin within finish() tol).
  const nu = ctx.k(48, 36), nv = ctx.k(18, 12)
  m.at().root([0, 0, 0], UP, false)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, sc = edgeScale(a), q = Math.cos(v * Math.PI * 0.5) * 0.998
    const x = Math.cos(a) * q * sc * patchR, z = Math.sin(a) * q * sc * patchR
    return [x, v === 0 ? 0 : Math.max(0.002 * H, heightAt(x, z)), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const ph = strokePh(p[0], p[2])
      m.root([0, 0, 0], UP, false).bind(0.025, ph).flex(0).skin(0.55, 0.14).ink(tint(pal.base, pal.stem, 0.25 + 0.45 * v), 0.42 + 0.52 * v).glow(pal.glow, v * 0.14 * lit)
    },
  })
  surface(m, nu, 2, (u, v) => {
    const a = u * TAU, sc = edgeScale(a), q = (1 - v) * 0.998
    return [Math.cos(a) * q * sc * patchR, 0, Math.sin(a) * q * sc * patchR]
  }, {
    loop: true, flip: true,
    paint: () => m.root([0, 0, 0], UP, false).bind(0.025, 0.5).flex(0).skin(0.35, 0.25).ink(pal.base, 0.35).glow(),
  })

  // Dense fur coat planted directly across the dome following the swirl flow.
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const nTotal = Math.round((spec.hairs ?? 2400) * density * mix(0.38, 1.0, detail))
  const samples = []
  spiral(nTotal, (i, q, a) => {
    const ja = a + rng.range(-0.18, 0.18), sc = edgeScale(ja), r = q * 0.96
    const x = Math.cos(ja) * r * sc * patchR, z = Math.sin(ja) * r * sc * patchR
    const y = heightAt(x, z)
    if (y < 0.003 * H && q > 0.92) return
    const surfN = normalAt(x, z)
    const fl = flowAt(x, z)
    const ph = strokePh(x, z)
    const isGuard = (i % 7 === 0)
    samples.push({
      p: [x, y, z], n: surfN, dir: fl,
      flex: 0.025, phase: ph, t: clamp(y / Math.max(0.05, patchH)), u: ((ja % TAU) + TAU) % TAU / TAU,
      r: patchH * 0.18,
      zone: spec.texture === 'frostfur' && isGuard ? 'frost' : isGuard ? 'guard' : 'body',
      hairLen: mix(1.12, 0.72, q) * (isGuard ? 1.3 : 1),
    })
  })
  drawFurCoat(ctx, m, samples, { ...spec, seed })
}

/** 2. 'yetiTree': Stout gnarled alpine tree with arched boughs draped in heavy fur/fleece curtains. */
function buildYetiTree(ctx, m, spec) {
  const { rng, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const boughCount = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 5), 3, 8)
  const trunkR = hTot * 0.088
  const leanA = rng.range(0, TAU), leanAmt = hTot * 0.08

  // Main gnarled trunk (phase = 0 so every attached bough moves identically at its fork!).
  const trunkNodes = []
  const tN = 10
  for (let i = 0; i <= tN; i++) {
    const t = i / tN
    const swayX = Math.cos(leanA) * leanAmt * Math.sin(t * Math.PI * 0.85) + Math.sin(t * 4.2) * hTot * 0.025
    const swayZ = Math.sin(leanA) * leanAmt * Math.sin(t * Math.PI * 0.85) + Math.cos(t * 3.7) * hTot * 0.025
    trunkNodes.push({
      p: [swayX, t * hTot * 0.74, swayZ],
      r: trunkR * mix(1.22, 0.42, t),
      t, flex: t * 0.34, phase: 0,
    })
  }
  drawBodyLimb(ctx, m, trunkNodes, { sides: 10 })
  groundRoots(ctx, m, hTot, trunkR * 1.15, spec.rootStyle ?? 'buttress')

  const samples = []
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)
  sampleLimbFur(ctx, trunkNodes, Math.round(340 * scale), samples, { from: 0.12, to: 0.96, hairLen: 0.98 })

  // Sweeping arched boughs + secondary forks, all inheriting trunk phase = 0 & exact fork flex!
  for (let k = 0; k < boughCount; k++) {
    const a = (k / boughCount) * TAU + rng.range(-0.24, 0.24)
    const forkT = mix(0.48, 0.95, (k + 0.5) / boughCount)
    const fi = forkT * tN, idx = Math.min(tN - 1, Math.floor(fi))
    const baseP = lerp(trunkNodes[idx].p, trunkNodes[idx + 1].p, fi - idx)
    const baseFlex = mix(trunkNodes[idx].flex, trunkNodes[idx + 1].flex, fi - idx)
    const baseR = mix(trunkNodes[idx].r, trunkNodes[idx + 1].r, fi - idx) * 0.78
    const L = hTot * mix(0.34, 0.56, spread) * rng.range(0.82, 1.16)
    const outDir = [Math.cos(a), 0, Math.sin(a)]
    const bNodes = []
    const bN = 8
    for (let j = 0; j <= bN; j++) {
      const t = j / bN
      const archY = Math.sin(t * Math.PI * 0.85) * L * 0.42 + t * L * 0.18 - t * t * L * (spec.texture === 'shag' ? 0.36 : 0.12)
      const p = add(baseP, add(mul(outDir, L * t), [0, archY, 0]))
      bNodes.push({
        p: [p[0], Math.max(hTot * 0.12, p[1]), p[2]],
        r: baseR * mix(1.0, 0.32, t),
        t, flex: baseFlex + t * 0.24, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, bNodes, { sides: 8 })
    sampleLimbFur(ctx, bNodes, Math.round((spec.boughHairs ?? 290) * scale), samples, {
      from: 0.08, to: 0.98, hairLen: t => mix(1.05, 1.38, t),
    })

    // Add a plump fur crown cap at each bough tip so the canopy reads lush and cloud-like!
    const tip = bNodes[bN]
    const capN = Math.round(36 * scale)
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

/** 3. 'caterpillarSpire': Segmented fuzzy wooly-bear pillar or bushy curving foxtail spire. */
function buildCaterpillarSpire(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const segments = spec.segments ?? rng.int(8, 12)
  const baseR = hTot * (spec.girth ?? 0.11)
  const bendA = rng.range(0, TAU), bendX = Math.cos(bendA), bendZ = Math.sin(bendA)
  const sCurve = hTot * mix(0.12, 0.24, clamp(ctx.g.spread ?? 0.55))
  const dorsalDir = norm([bendX, 0.2, bendZ])

  // Single continuous segmented bulbous tube from y = 0 to apex -> 0 seams, 100% connected!
  const N = 28
  const nodes = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const lat = Math.sin(t * Math.PI * 1.15) * sCurve * (0.4 + 0.6 * t)
    const segBulge = spec.segmented !== false ? (0.76 + 0.3 * Math.abs(Math.sin(t * segments * Math.PI))) : 1
    const env = Math.sin(Math.pow(clamp(t * 0.92 + 0.08), 0.72) * Math.PI * 0.88 + 0.18)
    const r = baseR * mix(1.0, 0.34, t * t) * segBulge * clamp(env, 0.35, 1.2)
    nodes.push({
      p: [bendX * lat, t * hTot, bendZ * lat],
      r, t, flex: t * 0.44, phase: 0,
    })
  }
  drawBodyLimb(ctx, m, nodes, { sides: 12, bandFreq: spec.bandFreq ?? (segments * 0.5), skinSoft: 0.65 })
  groundRoots(ctx, m, hTot, baseR * 0.95, 'sprawl')

  const samples = []
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)
  sampleLimbFur(ctx, nodes, Math.round((spec.hairs ?? 1850) * scale), samples, {
    from: 0.05, to: 0.98,
    bandFreq: spec.bandFreq ?? (segments * 0.5),
    dorsalDir: spec.dorsalMohawk ? dorsalDir : null,
    hairLen: t => spec.foxtail ? mix(0.75, 1.45, Math.sin(t * Math.PI)) : mix(0.85, 1.15, Math.sin(t * Math.PI)),
  })

  // Prominent dorsal mohawk bristle ridge on caterpillar species
  if (spec.dorsalMohawk) {
    const nMohawk = Math.round(140 * scale)
    for (let i = 0; i < nMohawk; i++) {
      const t = mix(0.12, 0.96, (i + 0.5) / nMohawk)
      const fi = t * N, idx = Math.min(N - 1, Math.floor(fi)), frac = fi - idx
      const c = lerp(nodes[idx].p, nodes[idx + 1].p, frac)
      const r = mix(nodes[idx].r, nodes[idx + 1].r, frac)
      const fl = mix(nodes[idx].flex, nodes[idx + 1].flex, frac)
      const nVec = safeNorm(add(dorsalDir, [rng.range(-0.22, 0.22), rng.range(0.05, 0.3), rng.range(-0.22, 0.22)]), dorsalDir)
      samples.push({
        p: mad(c, nVec, r), n: nVec, dir: UP, flex: fl, phase: 0, t, u: t, r,
        zone: 'dorsal', band: 1, hairLen: 1.25,
      })
    }
  }

  // Glowing crown / fox-tail brush tip & optional feathery caterpillar antennae!
  const tip = nodes[N]
  const tipN = Math.round(54 * scale)
  spiral(tipN, (i, q, ga) => {
    const el = q * Math.PI * 0.55
    const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
    samples.push({
      p: mad(tip.p, nVec, tip.r * 0.92), n: nVec, dir: UP,
      flex: tip.flex, phase: 0, t: 1, u: (ga % TAU) / TAU, r: tip.r,
      zone: spec.foxtail ? 'tip' : 'dorsal', band: 1, hairLen: spec.foxtail ? 1.35 : 1.0,
    })
  })

  if (spec.antennae) {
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
      drawBodyLimb(ctx, m, aNodes, { sides: 6, skinSoft: 0.75 })
      // Feathery glowing barbs along each antenna!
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
          furRibbon(m, pts, [sv, sv], [hTot * 0.008, hTot * 0.004], v => {
            m.bind(afl, 0).flex(bL * 0.45, v, q + bs * 0.2).skin(0.85, 0.65, 0.25).ink(tint(pal.disc, pal.tip, v), 0.6 + 0.4 * v).glow(pal.glow2, (0.4 + 0.6 * v) * lit)
          })
          m.held = false
        }
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 4. 'pompomBush': Branching stems hoisting plush / curly / fiber-optic fluffy pompom globes! */
function buildPompomBush(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const stems = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 6), 3, 10)
  const tipScale = clamp(ctx.g.tipSize ?? 1, 0.6, 1.6)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.32, 1.0, detail)

  groundRoots(ctx, m, hTot, hTot * 0.075, 'web')
  const samples = []

  // Small velvety basal mound tying all stems together at y = 0.
  const footR = hTot * 0.1
  m.at().root([0, 0, 0], UP, false)
  turned(m, [0, 0, 0], UP, footR, [[1.05, 0], [1.12, 0.35], [0.85, 0.72], [0, 0.95]], {
    sides: ctx.sides(10),
    paint: v => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.55, 0.3).ink(tint(pal.base, pal.stem, v * 0.65), 0.45 + 0.5 * v).glow(),
  })

  for (let k = 0; k < stems; k++) {
    const a = k * GOLDEN + rng.range(-0.22, 0.22)
    const tierH = hTot * (k === 0 ? 0.96 : mix(0.56, 0.92, rng.next()))
    const reach = hTot * mix(0.18, 0.48, spread) * (k === 0 ? 0.32 : rng.range(0.65, 1.12))
    const ph = k * 0.19
    const sNodes = []
    const sN = 8
    for (let j = 0; j <= sN; j++) {
      const t = j / sN
      const rOut = reach * Math.pow(t, 0.78)
      const bow = Math.sin(t * Math.PI) * reach * 0.14
      sNodes.push({
        p: [Math.cos(a) * (rOut + bow), t * tierH, Math.sin(a) * (rOut + bow)],
        r: hTot * 0.024 * mix(1.3, 0.55, t),
        t, flex: t * 0.48, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, sNodes, { sides: 7, cap: 'none' })
    sampleLimbFur(ctx, sNodes, Math.round(28 * scale), samples, { from: 0.15, to: 0.85, hairLen: 0.52, widthScale: 0.85 })

    // Terminal plush pompom sphere centered right at sNodes[sN].p with EXACT tip (flex, ph)!
    const tip = sNodes[sN]
    const puffR = hTot * (spec.puffR ?? 0.145) * tipScale * (k === 0 ? 1.15 : rng.range(0.76, 1.08))
    const center = tip.p
    const nu = ctx.k(14, 8), nv = ctx.k(8, 5)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const phi = u * TAU, th = v * Math.PI
      const r = puffR * (0.94 + 0.08 * Math.sin(phi * 3 + th * 4 + k))
      return [center[0] + Math.cos(phi) * Math.sin(th) * r, center[1] + Math.cos(th) * r, center[2] + Math.sin(phi) * Math.sin(th) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        m.root(center, UP, false).bind(tip.flex, ph).flex(0).skin(0.72, 0.32).ink(tint(pal.stem, pal.discAt(0.45 + 0.4 * v), 0.7), 0.55 + 0.45 * v).glow(pal.glow, 0.25 * lit)
      },
    })

    // Radiating dense pompom tufts / curls / fiber-optic whiskers covering the entire sphere!
    const puffHairs = Math.round((spec.puffHairs ?? 190) * scale * (k === 0 ? 1.15 : 0.92))
    for (let i = 0; i < puffHairs; i++) {
      // Fibonacci sphere distribution for ultra-even fluffy pompom volume!
      const y = 1 - (i + 0.5) / puffHairs * 2
      const radXZ = Math.sqrt(Math.max(0, 1 - y * y))
      const ga = i * GOLDEN + k * 1.7
      const nVec = norm([Math.cos(ga) * radXZ, y, Math.sin(ga) * radXZ])
      const p = mad(center, nVec, puffR * 0.96)
      samples.push({
        p, n: nVec, dir: perp(nVec),
        flex: tip.flex, phase: ph, t: 0.5 + 0.5 * y, u: (ga % TAU) / TAU,
        r: puffR * 0.35,
        zone: spec.texture === 'mane' ? ((i % 3 === 0) ? 'whisker' : 'collar') : 'crown',
        hairLen: spec.texture === 'mane' ? 0.92 : 0.86,
      })
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 5. 'maneTower': Upright velvety stalks crowned by glowing eyes & explosive radial lion-mane collars. */
function buildManeTower(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.55, 0.2, 1.1)
  const tipScale = clamp(ctx.g.tipSize ?? 1, 0.6, 1.6)
  const stalks = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 3), 1, 5)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.34, 1.0, detail)

  groundRoots(ctx, m, hTot, hTot * 0.085, 'sprawl')
  const samples = []

  for (let k = 0; k < stalks; k++) {
    const isHero = k === 0
    const a = isHero ? rng.range(0, TAU) : (k / Math.max(1, stalks - 1)) * TAU + rng.range(-0.3, 0.3)
    const sH = hTot * (isHero ? 1.0 : rng.range(0.58, 0.82))
    const reach = hTot * (isHero ? 0.08 : mix(0.18, 0.36, spread))
    const ph = k * 0.27
    const sNodes = []
    const sN = 10
    for (let j = 0; j <= sN; j++) {
      const t = j / sN
      const rOut = reach * Math.pow(t, 0.85)
      sNodes.push({
        p: [Math.cos(a) * rOut, t * sH, Math.sin(a) * rOut],
        r: hTot * (isHero ? 0.062 : 0.044) * mix(1.25, 0.68, t),
        t, flex: t * 0.42, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, sNodes, { sides: 10, cap: 'none' })
    sampleLimbFur(ctx, sNodes, Math.round((isHero ? 380 : 185) * scale), samples, {
      from: 0.08, to: 0.92, zone: 'body', hairLen: isHero ? 1.05 : 0.88,
    })

    // Sculpted calyx cup + blazing central eye/disc at stalk tip
    const tip = sNodes[sN]
    const headDir = safeNorm([Math.cos(a) * 0.36, 0.92, Math.sin(a) * 0.36], UP)
    const hf = frame(tip.p, headDir)
    const headR = hTot * (isHero ? 0.165 : 0.115) * tipScale

    // Calyx bowl + glowing eye dome, welded at tip.p with exact (tip.flex, ph)
    m.at().root(tip.p, UP, false); m.held = true
    turned(m, mad(tip.p, headDir, -headR * 0.35), headDir, headR, [
      [0.32, 0], [0.88, 0.32], [1.02, 0.56], [0.76, 0.72], [0.35, 0.84], [0, 0.9],
    ], {
      sides: ctx.sides(14),
      paint: v => {
        const isEye = v > 0.52
        const c = isEye ? tint(pal.throat, pal.tip, (v - 0.52) / 0.48) : tint(pal.base, pal.stem, v)
        m.root(tip.p, UP, false).bind(tip.flex, ph).flex(0).skin(isEye ? 0.88 : 0.55, isEye ? 0.92 : 0.35, isEye ? 0.35 : 0).ink(c, 0.55 + 0.45 * v).glow(isEye ? pal.glow2 : pal.glow, (isEye ? 0.78 : 0.12) * lit)
      },
    })
    m.held = false

    // Multi-tier explosive radial lion-mane collar & glowing sensory whiskers!
    const tiers = 3
    for (let tr = 0; tr < tiers; tr++) {
      const q = tr / (tiers - 1)
      const ringN = Math.round((isHero ? 96 : 56) * scale * mix(1.15, 0.78, q))
      for (let i = 0; i < ringN; i++) {
        const ga = (i / ringN) * TAU + tr * 0.41 + rng.range(-0.04, 0.04)
        const radial = safeNorm(add(mul(hf.x, Math.cos(ga)), mul(hf.z, Math.sin(ga))), hf.x)
        const tilt = mix(-0.18, 0.48, q)
        const nVec = safeNorm(add(mul(radial, Math.cos(tilt)), mul(headDir, Math.sin(tilt))), radial)
        const p = add(mad(tip.p, headDir, headR * mix(0.08, 0.42, q)), mul(radial, headR * mix(0.95, 0.68, q)))
        const isWhisker = spec.whiskerHeavy ? (tr === 2 || i % 3 === 0) : (tr === 2 && i % 2 === 0)
        samples.push({
          p, n: nVec, dir: headDir, flex: tip.flex, phase: ph,
          t: 0.7 + 0.3 * q, u: ga / TAU, r: headR * 0.35,
          zone: isWhisker ? 'whisker' : 'collar',
          hairLen: (isHero ? 1.18 : 0.88) * mix(1.15, 0.82, q),
        })
      }
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 6. 'fleeceVine': Spiralling fuzzy liana draped in shaggy/frost curtains & optional glowing silk lanterns. */
function buildFleeceVine(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.75)
  const spread = clamp(ctx.g.spread ?? 0.6, 0.25, 1.15)
  const turns = clamp(spec.turns ?? 1.65, 0.9, 2.8)
  const baseR = hTot * 0.072
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.42, 1.0, detail)

  // Main coiling vine trunk (phase = 0)
  const N = 28, nodes = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const a = t * TAU * turns
    const rad = hTot * mix(0.24, 0.05, t) * mix(0.55, 1.25, spread) * smooth(0, 0.16, t)
    nodes.push({
      p: [Math.cos(a) * rad, t * hTot, Math.sin(a) * rad],
      r: baseR * mix(1.18, 0.32, t),
      t, flex: t * 0.46, phase: 0,
    })
  }
  drawBodyLimb(ctx, m, nodes, { sides: 10 })
  groundRoots(ctx, m, hTot, baseR * 1.1, 'sprawl')

  const samples = []
  sampleLimbFur(ctx, nodes, Math.round(1120 * scale), samples, {
    from: 0.08, to: 0.98, hairLen: t => mix(0.88, 1.35, t),
  })

  // 3–5 arching drooping side-runners & optional glowing fur-rimmed silk lanterns!
  const runners = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 4), 2, 6)
  for (let k = 0; k < runners; k++) {
    const forkT = mix(0.32, 0.88, (k + 0.5) / runners)
    const fi = forkT * N, idx = Math.min(N - 1, Math.floor(fi))
    const baseP = lerp(nodes[idx].p, nodes[idx + 1].p, fi - idx)
    const baseFlex = mix(nodes[idx].flex, nodes[idx + 1].flex, fi - idx)
    const a = forkT * TAU * turns + rng.range(-0.5, 0.5)
    const outDir = norm([Math.cos(a), 0, Math.sin(a)])
    const L = hTot * rng.range(0.26, 0.44)
    const rNodes = []
    for (let j = 0; j <= 7; j++) {
      const t = j / 7
      const p = add(baseP, add(mul(outDir, L * t), [0, Math.sin(t * Math.PI * 0.8) * L * 0.25 - t * t * L * 0.52, 0]))
      rNodes.push({
        p: [p[0], Math.max(hTot * 0.09, p[1]), p[2]],
        r: baseR * 0.52 * mix(1.0, 0.35, t),
        t, flex: baseFlex + t * 0.16, phase: 0,
      })
    }
    drawBodyLimb(ctx, m, rNodes, { sides: 7 })
    sampleLimbFur(ctx, rNodes, Math.round(110 * scale), samples, { from: 0.1, to: 0.96, hairLen: 1.08 })

    // Optional hanging glowing silk lantern pod welded at runner tip (exact tip flex, phase 0!)
    if (spec.lanterns) {
      const tip = rNodes[7]
      const podR = hTot * 0.072 * clamp(ctx.g.tipSize ?? 1, 0.6, 1.5)
      m.at().root(tip.p, DOWN, true); m.held = true
      turned(m, tip.p, DOWN, podR, [[0.18, 0], [0.68, 0.45], [1.0, 1.05], [0.84, 1.68], [0.32, 2.05], [0, 2.2]], {
        sides: ctx.sides(10),
        paint: v => {
          const glowRing = Math.sin(v * Math.PI)
          m.bind(tip.flex, 0).flex(podR * 0.45, v, k * 0.23).skin(0.88, 0.78, 0.32).ink(tint(pal.discAt(0.4 + 0.5 * v), pal.tip, glowRing * 0.6), 0.6 + 0.4 * v).glow(pal.glow2, (0.35 + glowRing * 0.65) * lit)
        },
      })
      m.held = false
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 7. 'plushCactus': Ribbed velvet saguaro, woolly barrel bulb, or forked velvet stag-antler/coral! */
function buildPlushCactus(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const mode = spec.cactusMode ?? 'saguaro'
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.6, 0.25, 1.15)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.34, 1.0, detail)
  const samples = []

  if (mode === 'barrel') {
    // Squat plump ribbed desert barrel bulb upholstered in dense curly wool!
    const R = hTot * 0.44 * mix(0.75, 1.18, spread)
    const bH = hTot * 0.88
    const ribs = spec.ribs ?? 10
    const N = 24, nodes = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const r = R * Math.max(0.06, Math.sin(t * Math.PI * 0.92 + 0.14) ** 0.75)
      nodes.push({ p: [0, t * bH, 0], r, t, flex: t * 0.14, phase: 0 })
    }
    drawBodyLimb(ctx, m, nodes, { sides: 34, ribCount: ribs, ribAmp: 0.14, skinSoft: 0.68 })
    sampleLimbFur(ctx, nodes, Math.round(1650 * scale), samples, {
      from: 0.06, to: 0.96, ribCount: ribs, hairLen: t => mix(0.85, 1.25, t),
    })
    // Glowing woolly crown rosette at top!
    const topP = [0, bH * 0.96, 0]
    m.at().root(topP, UP, false); m.held = true
    turned(m, [0, bH * 0.9, 0], UP, R * 0.34, [[0, 0], [0.95, 0.22], [1, 0.52], [0.55, 0.72], [0, 0.76]], {
      sides: ctx.sides(12),
      paint: v => m.root(topP, UP, false).bind(0.14, 0).flex(0).skin(0.85, 0.65).ink(tint(pal.throat, pal.tip, v), 0.65 + 0.35 * v).glow(pal.glow2, (0.45 + 0.5 * v) * lit),
    })
    m.held = false
  } else if (mode === 'antler') {
    // Dichotomously forking velvet stag-antler bush / submerged velvet stagcoral!
    const arms = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 4), 2, 7)
    const trunkR = hTot * 0.072
    groundRoots(ctx, m, hTot, trunkR * 1.15, spec.water ? 'web' : 'buttress')

    const growFork = (baseP, dir, L, r0, baseFlex, depth) => {
      const fNodes = []
      const fN = 6
      const bend = safeNorm([rng.range(-0.35, 0.35), 0.55, rng.range(-0.35, 0.35)], UP)
      let p = baseP, d = dir
      for (let j = 0; j <= fN; j++) {
        const t = j / fN
        if (j > 0) {
          p = mad(p, d, L / fN)
          d = safeNorm(steer(d, bend, 0.32 / fN), UP)
        }
        fNodes.push({
          p: [p[0], Math.max(hTot * 0.02, p[1]), p[2]],
          r: r0 * mix(1.0, 0.58, t),
          t, flex: baseFlex + t * (0.14 + depth * 0.08), phase: 0,
        })
      }
      drawBodyLimb(ctx, m, fNodes, { sides: depth === 0 ? 10 : 7, skinSoft: 0.78 })
      sampleLimbFur(ctx, fNodes, Math.round((depth === 0 ? 180 : depth === 1 ? 115 : 85) * scale), samples, {
        from: 0.08, to: 0.98, hairLen: depth === 2 ? 0.95 : 0.78,
        zone: depth === 2 ? 'tip' : 'body',
      })
      const tip = fNodes[fN]
      if (depth < 2) {
        const side = perp(d)
        for (const sgn of [-1, 1]) {
          const nd = safeNorm(add(mul(d, 0.74), add(mul(side, sgn * mix(0.45, 0.75, spread)), mul(UP, 0.25))), UP)
          growFork(tip.p, nd, L * rng.range(0.62, 0.78), tip.r * 0.88, tip.flex, depth + 1)
        }
      } else {
        // Luminous velvet growing tip bud!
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

    // Short main trunk then radiating antler tines
    const baseNodes = [
      { p: [0, 0, 0], r: trunkR * 1.15, t: 0, flex: 0, phase: 0 },
      { p: [0, hTot * 0.16, 0], r: trunkR * 0.92, t: 0.16, flex: 0.05, phase: 0 },
      { p: [0, hTot * 0.28, 0], r: trunkR * 0.82, t: 0.28, flex: 0.1, phase: 0 },
    ]
    drawBodyLimb(ctx, m, baseNodes, { sides: 10, skinSoft: 0.75 })
    sampleLimbFur(ctx, baseNodes, Math.round(130 * scale), samples, { from: 0.1, to: 0.95, hairLen: 0.78 })
    const hub = baseNodes[2]
    for (let k = 0; k < arms; k++) {
      const a = (k / arms) * TAU + rng.range(-0.22, 0.22)
      const dir = safeNorm([Math.cos(a) * mix(0.35, 0.72, spread), 0.78, Math.sin(a) * mix(0.35, 0.72, spread)], UP)
      growFork(hub.p, dir, hTot * rng.range(0.3, 0.42), trunkR * 0.72, hub.flex, 1)
    }
  } else {
    // Classic ribbed velvet saguaro column + curved raised cactus arms!
    const ribs = spec.ribs ?? 8
    const mainR = hTot * 0.125
    const tN = 14, tNodes = []
    for (let i = 0; i <= tN; i++) {
      const t = i / tN
      const r = mainR * (0.85 + 0.22 * Math.sin(t * Math.PI)) * (1 - 0.15 * t)
      tNodes.push({ p: [Math.sin(t * 2.4) * hTot * 0.02, t * hTot, Math.cos(t * 2.1) * hTot * 0.02], r, t, flex: t * 0.22, phase: 0 })
    }
    drawBodyLimb(ctx, m, tNodes, { sides: 20, ribCount: ribs, ribAmp: 0.17, skinSoft: 0.82 })
    groundRoots(ctx, m, hTot, mainR * 0.95, 'sprawl')
    sampleLimbFur(ctx, tNodes, Math.round(1450 * scale), samples, { from: 0.05, to: 0.98, ribCount: ribs, hairLen: 1.05 })

    const armCount = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 3), 2, 6)
    for (let k = 0; k < armCount; k++) {
      const a = (k / armCount) * TAU + rng.range(-0.25, 0.25)
      const forkT = mix(0.34, 0.66, (k + 0.5) / armCount)
      const fi = forkT * tN, idx = Math.min(tN - 1, Math.floor(fi))
      const baseP = lerp(tNodes[idx].p, tNodes[idx + 1].p, fi - idx)
      const baseFlex = mix(tNodes[idx].flex, tNodes[idx + 1].flex, fi - idx)
      const outDir = [Math.cos(a), 0, Math.sin(a)]
      const elbowOut = hTot * mix(0.18, 0.3, spread)
      const armH = hTot * rng.range(0.34, 0.52)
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
      drawBodyLimb(ctx, m, aNodes, { sides: 16, ribCount: ribs, ribAmp: 0.16, skinSoft: 0.82 })
      sampleLimbFur(ctx, aNodes, Math.round(440 * scale), samples, { from: 0.1, to: 0.98, ribCount: ribs, hairLen: 0.98 })
    }
  }

  drawFurCoat(ctx, m, samples, { ...spec, seed: rng.range(0, 60) })
}

/** 8. 'mothPlume': Fountain of arching iridescent peacock / luna-moth feathered fronds from a plush base! */
function buildMothPlume(ctx, m, spec) {
  const { rng, pal, lit, height: H, detail } = ctx
  const hTot = H * clamp(ctx.g.stemLength ?? 1, 0.55, 1.65)
  const spread = clamp(ctx.g.spread ?? 0.65, 0.25, 1.15)
  const fronds = clamp(Math.round(ctx.g.arms ?? spec.arms ?? 7), 4, 12)
  const density = clamp(ctx.g.coverDensity ?? 1, 0.4, 1.8)
  const scale = density * mix(0.36, 1.0, detail)

  groundRoots(ctx, m, hTot, hTot * 0.09, 'web')
  const samples = []

  // Plump velvet basal moth-thorax bulb grounded at y = 0
  const bulbR = hTot * 0.145
  m.at().root([0, 0, 0], UP, false)
  turned(m, [0, 0, 0], UP, bulbR, [[0.85, 0], [1.15, 0.42], [1.05, 0.92], [0.65, 1.32], [0, 1.52]], {
    sides: ctx.sides(12),
    paint: v => m.root([0, 0, 0], UP, false).bind(0.02, 0).flex(0).skin(0.75, 0.32).ink(tint(pal.base, pal.stem, 0.35 + 0.5 * v), 0.42 + 0.58 * v).glow(pal.glow, v * 0.15 * lit),
  })
  // Plush down coating the basal bulb
  const downN = Math.round(160 * scale)
  spiral(downN, (i, q, ga) => {
    const el = mix(0.18, Math.PI * 0.58, q)
    const nVec = norm([Math.cos(ga) * Math.sin(el), Math.cos(el), Math.sin(ga) * Math.sin(el)])
    samples.push({
      p: [nVec[0] * bulbR * 1.05, Math.max(0.01 * hTot, nVec[1] * bulbR * 1.35 + bulbR * 0.25), nVec[2] * bulbR * 1.05],
      n: nVec, dir: UP, flex: 0.02, phase: 0, t: 0.12, u: (ga % TAU) / TAU, r: bulbR * 0.4,
      zone: 'base', hairLen: 0.62,
    })
  })

  // Arching plumed fronds (peacock feathers or broad bipectinate luna-moth antennae!)
  const isPeacock = spec.eyeSpots !== false
  for (let k = 0; k < fronds; k++) {
    const a = k * GOLDEN + rng.range(-0.18, 0.18)
    const ringQ = k / Math.max(1, fronds - 1)
    const fH = hTot * mix(0.98, 0.76, ringQ * 0.55) * rng.range(0.9, 1.08)
    const reach = hTot * mix(0.32, 0.66, spread) * mix(0.62, 1.18, ringQ)
    const ph = k * 0.17
    const outDir = [Math.cos(a), 0, Math.sin(a)]
    const sideDir = [-Math.sin(a), 0, Math.cos(a)]

    const fNodes = []
    const fN = 12
    for (let j = 0; j <= fN; j++) {
      const t = j / fN
      const rOut = reach * Math.pow(t, 1.18)
      const y = Math.sin(t * Math.PI * 0.56) * fH * 1.02
      fNodes.push({
        p: [outDir[0] * rOut, Math.max(0.02 * hTot, y), outDir[2] * rOut],
        r: hTot * 0.015 * mix(1.4, 0.28, t),
        t, flex: t * 0.56, phase: ph,
      })
    }
    drawBodyLimb(ctx, m, fNodes, { sides: 6, cap: 'point', skinSoft: 0.68 })

    // Bilateral layered feather barbs along both sides of the rachis!
    const pairs = Math.round((spec.barbPairs ?? 24) * scale)
    for (let b = 0; b < pairs; b++) {
      const t = mix(0.16, 0.96, b / Math.max(1, pairs - 1))
      const fi = t * fN, idx = Math.min(fN - 1, Math.floor(fi)), frac = fi - idx
      const q = lerp(fNodes[idx].p, fNodes[idx + 1].p, frac)
      const fl = mix(fNodes[idx].flex, fNodes[idx + 1].flex, frac)
      const r = mix(fNodes[idx].r, fNodes[idx + 1].r, frac)
      const tan = safeNorm(sub(fNodes[Math.min(fN, idx + 1)].p, fNodes[Math.max(0, idx)].p), UP)
      const env = isPeacock
        ? (0.45 + 0.55 * smooth(0.16, 0.82, t))
        : Math.sin(Math.pow(clamp((t - 0.14) / 0.84), 0.72) * Math.PI)
      for (const sgn of [-1, 1]) {
        const bNorm = safeNorm(add(mul(sideDir, sgn * 0.88), add(mul(tan, 0.42), mul(outDir, 0.18))), sideDir)
        samples.push({
          p: q, n: bNorm, dir: tan,
          flex: fl, phase: ph, t, u: (b / pairs + (sgn > 0 ? 0.5 : 0)) % 1,
          r: r * 0.9,
          zone: (isPeacock && t > 0.78) ? 'eye' : 'body',
          hairLen: (spec.barbLen ?? 1.15) * clamp(env, 0.35, 1.25),
          widthScale: isPeacock ? 1.05 : 0.88,
        })
      }
    }

    // Dazzling glowing peacock eye-spot fan at the tip of every frond!
    if (isPeacock) {
      const tip = fNodes[fN]
      const tipTan = safeNorm(sub(tip.p, fNodes[fN - 1].p), UP)
      const eyeN = Math.round(14 * mix(0.55, 1.0, detail))
      for (let e = 0; e < eyeN; e++) {
        const ea = mix(-1.25, 1.25, e / Math.max(1, eyeN - 1))
        const nVec = safeNorm(add(mul(tipTan, Math.cos(ea)), mul(sideDir, Math.sin(ea))), tipTan)
        samples.push({
          p: tip.p, n: nVec, dir: tipTan,
          flex: tip.flex, phase: ph, t: 1, u: e / eyeN, r: tip.r,
          zone: 'eye', hairLen: 1.38 * (1 - 0.28 * Math.abs(ea)),
          widthScale: 1.35,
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
 * spec: { silhouette, texture, pattern, patternScale, furLen, glow, arms, lobes, segments, ... }
 */
export function makeFurBuilder(spec) {
  const buildSil = SILHOUETTES[spec.silhouette] ?? buildDome
  return function buildFurFlora(ctx, m) {
    buildSil(ctx, m, spec)
    m.at()
  }
}
