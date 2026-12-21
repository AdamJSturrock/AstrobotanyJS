// Sparse-Biomes & Earth-Lineage Booster Flora Engine (35 procedural alien botanical families).
// Covers 7 underrepresented botanical domains, EVERY family with 3–4 genuine seed-driven architectural plans,
// rich ctx.mark() + fbm() micro-texture, natural crevice AO, morphology-matched roots/holdfasts, and restrained accent glow:
//   1) Mosses, Hornworts & Bog Micro-Worlds (5): bmsphagnum, bmhornwort, bmbeardmoss, bmliverwort, bmcapmoss
//   2) Deep-Ocean & Alien Seaweeds (5):         bmblisterwrack, bmcoralline, bmsargassum, bmdulse, bmsealettuce
//   3) Bizarre Carnivores & Alien Hunters (5):  bmbladderwort, bmbutterwort, bmcorkscrew, bmharpoonsnare, bmironjaw
//   4) Ancient & Exotic Ferns (5):              bmstaghorn, bmwhiskfern, bmfilmyfern, bmscaletree, bmadderstongue
//   5) Alien Herbs & Salt-Marsh Flora (4):      bmsamphire, bmchamomile, bmdillumbel, bmsporemint
//   6) Weird Desert Alien Succulents (5):       bmpearlvine, bmwelwitschia, bmcaudex, bmpricklypear, bmlivingstone
//   7) Rare & Bizarre Fungi Subtypes (6):       bmbolete, bmtruffle, bmcupfungus, bmrusthorn, bmmilkcap, bmelfinsaddle
//
// Zero-tear & zero-floating architecture:
//   - Grounded mounds/cushions/thalli use skin-rooted `m.root(p, UP, false).bind(0, 0).flex(0)` touching `y = 0`.
//   - Every structural stem/stalk/ribbon uses per-ring `m.root(q, UP, false).bind(flexFn(t), ph).flex(0)` with `keepRoot: true`.
//   - Every attached organ embeds into its host anchor with identical `bind(parentFlex, ph)` and `flex(0)`.
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, spin, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, spiral, surface, tube } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]

const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]
const safeNorm = (v, fb = UP) => { const l = len(v); return l > 1e-6 ? mul(v, 1 / l) : fb }
const segs = (base, det, lo = 4) => Math.max(lo, Math.round(base * (0.52 + 0.48 * clamp(det, 0.2, 1))))

/** Organic textured ink color: blends ctx.mark() with subtle multi-scale fbm mottling so no surface reads flat. */
function texInk(ctx, col, p, t = 0.5, mottle = 0.16) {
  const marked = ctx.mark(col, p, clamp(t))
  if (mottle <= 0) return marked
  const sc = 6.5 / Math.max(0.2, ctx.height)
  const n = fbm(p[0] * sc + 1.3, p[1] * sc + 2.7, p[2] * sc + 0.9, 2)
  return scaleC(marked, clamp(1 + n * mottle, 0.72, 1.24))
}

/** Evaluate point & unit tangent along a polyline at t in [0, 1]. */
function evalPath(pts, t) {
  const n = pts.length - 1
  if (n <= 0) return { p: pts[0] ?? [0, 0, 0], d: UP }
  const f = clamp(t, 0, 1) * n
  const j = Math.min(n - 1, Math.floor(f))
  const s = f - j
  return { p: lerp(pts[j], pts[j + 1], s), d: safeNorm(sub(pts[j + 1], pts[j]), UP) }
}

/** Morphology-matched grounded roots (NEVER uses glowing spiderweb ROOTS.web). */
function biomeRoots(ctx, m, H, r = H * 0.08, style = 'sprawl', origins = [[0, 0, 0]]) {
  const safeStyle = style === 'web' || !ROOTS[style] ? 'sprawl' : style
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.16, o[2]], r: r * 0.55, t: 0.2, flex: 0.06, phase: 0, len: H * 0.16, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  ROOTS[safeStyle](ctx.fork('roots'), m.at().flex(0).glow(), { limbs, tips: [], height: H, length: H })
}

/** Sculpted gnarled organic holdfast (clinging claw-roots hugging seabed or rock, zero glow). */
function drawHoldfast(ctx, m, center, H, r, { arms = 6, reach = H * 0.22, colA, colB } = {}) {
  const { rng, pal, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const c0 = colA ?? scaleC(pal.base, 0.72), c1 = colB ?? pal.stem
  // Sculpted central holdfast knot touching y = 0
  drawMound(ctx, m, center, r * 1.15, r * 0.65, r * 1.15, {
    nu: segs(16, det, 10), nv: 6, seed: rng.range(1, 30), lobes: 5, lobeAmp: 0.22, noiseAmp: 0.2,
    paint: (u, v, p) => m.skin(0.24, 0.42, 0.1).ink(texInk(ctx, mixc(c0, c1, 1 - v), p, 1 - v, 0.2), ctx.ground(p) * (0.55 + 0.4 * (1 - v))).glow(),
  })
  // Spreading clawed haptera tendrils gripping y = 0
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU + rng.range(-0.24, 0.24)
    const L = reach * rng.range(0.76, 1.24)
    const sw = rng.range(-0.32, 0.32)
    const pts = curve([
      [center[0] + Math.cos(a) * r * 0.4, r * 0.35, center[2] + Math.sin(a) * r * 0.4],
      [center[0] + Math.cos(a + sw * 0.5) * L * 0.52, r * 0.26, center[2] + Math.sin(a + sw * 0.5) * L * 0.52],
      [center[0] + Math.cos(a + sw) * L, 0, center[2] + Math.sin(a + sw) * L],
    ], 6)
    drawStemTube(m, pts, {
      sides: 6, cap: 'point',
      section: ang => 1 + 0.14 * Math.sin(ang * 3 + i),
      radius: t => r * mix(0.42, 0.08, t),
      flexFn: () => 0,
      paint: (t, ang, p) => m.skin(0.22, 0.38, 0.08).ink(texInk(ctx, mixc(c1, c0, t), p, t, 0.18), ctx.ground(p) * (0.55 + 0.35 * (1 - t))).glow(),
    })
  }
}

/** Zero-tear world-space stem/stalk/branch tube with per-ring centerline pivots. */
function drawStemTube(m, pts, {
  radius,
  sides = 8,
  section,
  flat = 1,
  twist = 0,
  cap = 'round',
  square = 0,
  facets = 0,
  flexFn = t => t * 0.28,
  ph = 0,
  amp = 0,
  flexPh = 0,
  paint,
} = {}) {
  m.at()
  const N = pts.length - 1
  tube(m, pts, {
    sides,
    section,
    flat,
    twist,
    cap,
    square,
    facets,
    keepRoot: true,
    radius,
    paint: (t, a, p, n) => {
      const f = clamp(t, 0, 1) * N
      const j = Math.min(N - 1, Math.floor(f))
      const q = lerp(pts[j], pts[j + 1], f - j)
      m.root(q, UP, false).bind(flexFn(t), ph).flex(amp, t, flexPh)
      paint?.(t, a, p, n, q)
    },
  })
}

/**
 * Zero-tear sculpted ribbon/blade/frond surface along a 3D polyline.
 * Uses per-row centerline pivot `q` with `part = false` so attachments along the midrib stay 100% locked.
 */
function drawRibbon(m, pts, {
  nu = 6,
  width = t => 0.1 * Math.sin(t * Math.PI),
  arch = 0,
  keel = 0,
  ruffle = 0,
  ruffleFreq = 7,
  twist = 0,
  thin = true,
  glass = false,
  flexFn = t => t * 0.32,
  ph = 0,
  amp = 0,
  flexPh = 0,
  paint,
} = {}) {
  m.at()
  const fs = frames(pts)
  const nv = fs.length - 1
  surface(m, nu, nv, (u, v) => {
    const f = fs[Math.round(v * nv)]
    const s = (u - 0.5) * 2
    const w = width(f.t)
    const ang = twist * f.t
    const ca = Math.cos(ang), sa = Math.sin(ang)
    const rx = add(mul(f.x, ca), mul(f.z, sa))
    const rz = sub(mul(f.z, ca), mul(f.x, sa))
    const edge = Math.abs(s)
    const wave = ruffle * edge * edge * Math.sin(f.t * TAU * ruffleFreq + s * 1.4)
    const cup = -arch * s * s + keel * (1 - edge) * (1 - edge)
    return add(add(f.o, mul(rx, s * w)), mul(rz, (cup + wave) * Math.max(w, 0.01)))
  }, {
    thin,
    glass,
    paint: (u, v, p, n) => {
      const f = fs[Math.round(v * nv)]
      m.root(p, UP, false).bind(flexFn(f.t), ph).flex(amp, f.t, flexPh)
      paint?.(u, v, f.t, p, n, f.o)
    },
  })
}

/**
 * Zero-tear skin-rooted revolved organ (bead, droplet, lantern, crystal, cone, spine) in frame `f`.
 */
function drawTurned(m, f, scale, profile, {
  sides = 7,
  section = null,
  bindFlex = 0,
  ph = 0,
  glass = false,
  thin = false,
  paint,
} = {}) {
  const nv = profile.length - 1
  m.at(f, scale)
  surface(m, sides, nv, (u, v) => {
    const a = u * TAU
    const [r0, y] = profile[Math.round(v * nv)]
    const r = r0 * (section ? section(a, v) : 1)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true,
    glass,
    thin,
    paint: (u, v, p, n) => {
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
      paint?.(v, u * TAU, p, n)
    },
  })
}

/**
 * Grounded skin-rooted mound / cushion / pillow / rocky hummock touching y = 0.
 * Enhanced with multi-octave fbm relief and returns surface evaluator `surf(ang, rNorm)` -> { p, n }.
 */
function drawMound(ctx, m, center, rx, ry, rz, {
  nu = 24,
  nv = 10,
  seed = 1,
  lobes = 5,
  lobeAmp = 0.14,
  noiseAmp = 0.18,
  flatTop = 0,
  paint,
} = {}) {
  m.at()
  const sx = seed * 3.17, sz = seed * 5.41
  const evalPos = (u, v) => {
    const a = u * TAU
    const rN = Math.sin(v * Math.PI * 0.5)
    const yBase = Math.cos(v * Math.PI * 0.5)
    const lobe = 1 + lobeAmp * Math.sin(a * lobes + seed * 2.1) * smooth(0.12, 0.9, rN)
    const nVal = fbm(Math.cos(a) * rN * 2.6 + sx, yBase * 2.6, Math.sin(a) * rN * 2.6 + sz, 3)
    const bump = 1 + noiseAmp * nVal * (1 - smooth(0.84, 1, v))
    const radX = rx * rN * lobe * bump
    const radZ = rz * rN * lobe * bump
    const yProfile = flatTop > 0 ? Math.pow(yBase, 1 - flatTop * 0.55) : yBase
    const y = v >= 0.999 ? 0 : Math.max(0, ry * yProfile * bump)
    return [center[0] + Math.cos(a) * radX, y, center[2] + Math.sin(a) * radZ]
  }
  const G = new Array(nu * (nv + 1))
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) G[j * nu + i] = evalPos(i / nu, j / nv)
  surface(m, nu, nv, (u, v) => {
    const i = Math.round(u * nu) % nu, j = Math.round(v * nv)
    return G[j * nu + i]
  }, {
    loop: true,
    paint: (u, v, p, n) => {
      m.root(p, UP, false).bind(0, 0).flex(0)
      paint?.(u, v, p, n)
    },
  })
  return (ang, rFrac) => {
    const v = Math.asin(clamp(rFrac, 0.02, 0.95)) / (Math.PI * 0.5)
    const u = ((ang / TAU) % 1 + 1) % 1
    const fi = u * nu, fj = v * nv
    const i0 = Math.floor(fi) % nu, i1 = (i0 + 1) % nu
    const j0 = Math.min(nv - 1, Math.floor(fj)), j1 = j0 + 1
    const su = fi - Math.floor(fi), sv = fj - j0
    const a = G[j0 * nu + i0], b = G[j0 * nu + i1], c = G[j1 * nu + i1], d = G[j1 * nu + i0]
    let p, n
    if (sv >= su) {
      p = [a[0] + (d[0] - a[0]) * sv + (c[0] - d[0]) * su, a[1] + (d[1] - a[1]) * sv + (c[1] - d[1]) * su, a[2] + (d[2] - a[2]) * sv + (c[2] - d[2]) * su]
      n = safeNorm(cross(sub(d, a), sub(c, d)), UP)
    } else {
      p = [a[0] + (b[0] - a[0]) * su + (c[0] - b[0]) * sv, a[1] + (b[1] - a[1]) * su + (c[1] - b[1]) * sv, a[2] + (b[2] - a[2]) * su + (c[2] - b[2]) * sv]
      n = safeNorm(cross(sub(c, b), sub(b, a)), UP)
    }
    return { p, n: n[1] < 0 ? mul(n, -1) : n }
  }
}

/**
 * Translucent jewel-like glass droplet / orb / pearl / air-bladder with tiny glowing inner core.
 * Restrained outer glow so droplets stay glassy and clear rather than washing out white!
 */
function drawGlassOrb(ctx, m, pos, dir, r, outerCol, glowCol, {
  sides = 9,
  bindFlex = 0,
  ph = 0,
  stretch = 1.0,
  coreScale = 0.34,
  coreGlow = 0.72,
  outerGlow = 0.08,
  soft = 0.74,
  gloss = 0.98,
  pearl = 0.42,
} = {}) {
  const { lit } = ctx
  const d = safeNorm(dir, UP)
  const f = frame(mad(pos, d, -r * 0.25), d)
  if (coreScale > 0) {
    const coreProf = [[0, 0], [0.24, 0.1], [0.18, 0.42], [coreScale * 0.85, 0.78 * stretch], [coreScale, 1.05 * stretch], [coreScale * 0.7, 1.38 * stretch], [0, 1.56 * stretch]]
    drawTurned(m, f, r, coreProf, {
      sides: Math.max(5, sides - 2),
      bindFlex,
      ph,
      paint: v => m.skin(0.35, 0.75, 0.2).ink(glowCol, 0.92).glow(glowCol, clamp(coreGlow * (0.5 + 0.5 * Math.sin(v * Math.PI)) * lit, 0, 0.88)),
    })
  }
  const prof = PROFILES.ball.map(([pr, py]) => [pr, py * stretch])
  drawTurned(m, f, r, prof, {
    sides,
    bindFlex,
    ph,
    glass: true,
    paint: v => m.skin(soft, gloss, pearl).ink(scaleC(outerCol, 0.88), 0.78 + 0.2 * v).glow(glowCol, clamp(outerGlow * (0.3 + 0.7 * v) * lit, 0, 0.18)),
  })
}

/** Crisp sculpted botanical flower with calyx + sepals, veined curved petals, and glowing stamen dome! */
function drawStarBloom(ctx, m, pos, dir, R, petals, petalCol, centerCol, glowCol, {
  bindFlex = 0,
  ph = 0,
  cup = 0.25,
  width = 0.34,
  reflex = 0,
  domeH = 0.38,
  sides = 8,
} = {}) {
  const { pal, lit } = ctx
  const f = frame(pos, safeNorm(dir, UP))
  // Sculpted green/dark calyx cup + tiny pointed sepals beneath the petals!
  drawTurned(m, f, R * 0.32, [[0.32, -0.45], [0.78, -0.1], [0.95, 0.12], [0.55, 0.22]], {
    sides: Math.max(5, Math.min(8, petals)),
    bindFlex,
    ph,
    paint: v => m.skin(0.3, 0.35, 0.08).ink(scaleC(pal.stem, 0.75), 0.52 + 0.38 * v).glow(),
  })
  // Central stamen receptacle dome (focal nectar glow ONLY in center)
  drawTurned(m, f, R * 0.34, [[0.52, -0.1], [0.94, 0.16], [1.0, 0.82 * domeH + 0.25], [0.64, 1.42 * domeH + 0.35], [0, 1.85 * domeH + 0.4]], {
    sides,
    bindFlex,
    ph,
    paint: (v, a) => {
      const stipple = 0.82 + 0.18 * Math.sin(a * 12 + v * 18)
      m.skin(0.32, 0.62, 0.15).ink(scaleC(mixc(centerCol, glowCol, v * 0.45), stipple), 0.65 + 0.35 * v).glow(glowCol, clamp((0.28 + 0.55 * v) * lit, 0, 0.82))
    },
  })
  // Sculpted veined radiating petals (ZERO neon washout — rich 3D shading!)
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU
    const pf = spin(f, a)
    m.at(pf, R)
    surface(m, 4, 6, (u, v) => {
      const s = (u - 0.5) * 2
      const w = width * Math.sin(Math.pow(v, 0.7) * Math.PI) * (1 - 0.14 * v)
      const r = 0.08 + v * 0.96
      const vein = (1 - s * s) * 0.06 * v + 0.015 * Math.sin(v * 14) * (1 - Math.abs(s))
      const y = cup * v * 0.45 - reflex * v * v * 0.55 + vein
      return [r, y, s * w]
    }, {
      thin: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        const s = Math.abs(u - 0.5) * 2
        const midVein = 1 - smooth(0, 0.22, s)
        const col = texInk(ctx, mixc(scaleC(centerCol, 0.85), petalCol, smooth(0.06, 0.42, v)), p, v, 0.1)
        const throatGlow = (1 - smooth(0, 0.38, v)) * 0.38 * lit + midVein * 0.08 * lit
        m.skin(0.52, 0.46, 0.22).ink(col, 0.56 + 0.44 * v).glow(glowCol, clamp(throatGlow, 0, 0.45))
      },
    })
  }
}

// =================================================================================================
// DOMAIN 1: ALIEN MOSSES, HORNWORTS & BOG MICRO-WORLDS (5 families)
// =================================================================================================

/** 1. bmsphagnum — Plush crystal-dew sphagnum bog domes (4 plans) tufted with dense star capitula. */
function buildSphagnum(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ dome: 3, hummockCluster: 3, tallTower: 2, shelf: 2 }))
  const seed = rng.range(1, 50)
  const baseCol = scaleC(mixc(pal.base, pal.stem, 0.25), 0.72)
  const mossMid = mixc(pal.stem, pal.top, 0.62)
  const mossTip = mixc(pal.top, pal.disc, 0.55)

  const mounds = []
  if (plan === 'hummockCluster') {
    const cnt = rng.int(3, 4)
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + rng.range(-0.3, 0.3)
      const rad = i === 0 ? H * rng.range(0.42, 0.54) : H * rng.range(0.32, 0.44)
      const distR = i === 0 ? H * 0.08 : H * rng.range(0.34, 0.5)
      const ry = i === 0 ? H * rng.range(0.48, 0.64) : H * rng.range(0.32, 0.5)
      mounds.push({ c: [Math.cos(a) * distR, 0, Math.sin(a) * distR], rx: rad, ry, rz: rad * rng.range(0.88, 1.14), tufts: i === 0 ? 78 : 42, dews: i === 0 ? 6 : 3 })
    }
  } else if (plan === 'tallTower') {
    const rx = H * rng.range(0.48, 0.62), ry = H * rng.range(0.78, 0.98)
    mounds.push({ c: [0, 0, 0], rx, ry, rz: rx * rng.range(0.9, 1.1), tufts: 135, dews: 12 })
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + rng.range(-0.3, 0.3)
      mounds.push({ c: [Math.cos(a) * rx * 0.62, 0, Math.sin(a) * rx * 0.62], rx: rx * 0.46, ry: ry * rng.range(0.32, 0.46), rz: rx * 0.44, tufts: 30, dews: 2 })
    }
  } else if (plan === 'shelf') {
    const axisA = rng.range(0, TAU)
    for (let i = 0; i < 3; i++) {
      const step = (i - 1) * H * 0.34
      const rx = H * mix(0.54, 0.38, i / 2), ry = H * mix(0.68, 0.34, i / 2)
      mounds.push({ c: [Math.cos(axisA) * step, 0, Math.sin(axisA) * step], rx, ry, rz: rx * 0.92, tufts: 68 - i * 12, dews: 5 - i })
    }
  } else {
    const rx = H * rng.range(0.64, 0.82), ry = H * rng.range(0.54, 0.7)
    mounds.push({ c: [0, 0, 0], rx, ry, rz: rx * rng.range(0.88, 1.12), tufts: 125, dews: 11 })
    const subN = rng.int(3, 5)
    for (let i = 0; i < subN; i++) {
      const a = (i / subN) * TAU + rng.range(-0.3, 0.3)
      const d = rx * rng.range(0.54, 0.72)
      mounds.push({ c: [Math.cos(a) * d, 0, Math.sin(a) * d], rx: rx * 0.4, ry: ry * rng.range(0.36, 0.54), rz: rx * 0.38, tufts: 28, dews: 2 })
    }
  }

  for (let mi = 0; mi < mounds.length; mi++) {
    const md = mounds[mi]
    const surf = drawMound(ctx, m, md.c, md.rx, md.ry, md.rz, {
      nu: segs(mi === 0 ? 28 : 18, det, 14),
      nv: segs(mi === 0 ? 12 : 8, det, 6),
      seed: seed + mi * 7.3,
      lobes: rng.int(5, 8),
      lobeAmp: 0.16,
      noiseAmp: 0.24,
      paint: (u, v, p) => {
        const h = clamp(p[1] / md.ry, 0, 1)
        const mossTex = 0.5 + 0.5 * fbm(p[0] * 18 / H, p[1] * 18 / H, p[2] * 18 / H, 3)
        // Rich dark velvety peat under-layer so bright overlapping moss shoots pop with deep 3D shadow!
        const col = scaleC(texInk(ctx, mixc(scaleC(baseCol, 0.58), mossMid, h * 0.42 + mossTex * 0.38), p, h, 0.24), 0.74)
        m.skin(0.38, 0.2, 0.06).ink(col, ctx.ground(p) * (0.34 + 0.5 * h * (0.6 + 0.4 * mossTex))).glow()
      },
    })

    // Lush dense overlapping sphagnum star-capitula carpet covering the ENTIRE hummock down to the skirt!
    const tuftCount = segs(md.tufts, det, Math.max(16, Math.round(md.tufts * 0.42)))
    spiral(tuftCount, (i, rN, ang) => {
      const { p, n } = surf(ang, rN * 0.96)
      const dir = steer(n, UP, 0.38)
      const sz = H * rng.range(0.095, 0.145) * (1.12 - 0.24 * rN)
      const f = frame(mad(p, dir, -sz * 0.16), dir)
      const arms = 5
      for (let k = 0; k < arms; k++) {
        const pf = spin(f, (k / arms) * TAU + i * 0.7)
        m.at(pf, sz)
        surface(m, 2, 3, (u, v) => {
          const s = (u - 0.5) * 2
          const w = 0.38 * Math.sin(Math.max(0.08, v) * Math.PI)
          return [v * 1.15, -0.22 * (1 - v) + 0.54 * v - 0.28 * v * v + (1 - s * s) * 0.1, s * w]
        }, {
          thin: true,
          paint: (u, v, pt) => {
            m.root(pt, UP, false).bind(0, (i * 0.13) % 1).flex(0)
            const col = texInk(ctx, mixc(scaleC(mossMid, 0.7), mossTip, Math.pow(v, 0.85)), pt, v, 0.18)
            m.skin(0.46, 0.28, 0.1).ink(col, ctx.ground(pt) * (0.42 + 0.58 * v)).glow(pal.glow, clamp(0.1 * v * v * lit, 0, 0.12))
          },
        })
      }
    })

    // Jewel-like tinted translucent crystal water-droplet stars cradled on raised moss cups!
    const dewCount = segs(md.dews, det, Math.max(2, Math.round(md.dews * 0.55)))
    spiral(dewCount, (i, rN, ang) => {
      const { p, n } = surf(ang + 0.4, rN * 0.74)
      const dir = steer(n, UP, 0.48)
      const orbR = H * rng.range(0.044, 0.08) * (1.16 - 0.38 * rN)
      const cupTop = mad(p, dir, orbR * 0.52)
      drawStemTube(m, [mad(p, dir, -orbR * 0.75), cupTop], {
        sides: 6,
        radius: t => orbR * mix(0.48, 0.66, t),
        flexFn: () => 0,
        paint: (t, a, pt) => m.skin(0.38, 0.34, 0.1).ink(texInk(ctx, mixc(mossMid, mossTip, t), pt, t, 0.15), ctx.ground(pt) * (0.62 + 0.32 * t)).glow(),
      })
      drawGlassOrb(ctx, m, cupTop, dir, orbR, mixc(pal.top, pal.disc, 0.6), i % 3 === 0 ? pal.glow2 : pal.glow, {
        sides: segs(10, det, 7),
        bindFlex: 0,
        ph: (i * 0.19) % 1,
        stretch: 1.08,
        coreScale: 0.28,
        coreGlow: 0.68,
        outerGlow: 0.05,
        soft: 0.7,
        gloss: 0.98,
        pearl: 0.55,
      })
      // Tiny sparkling crystal star-spines at droplet crown
      const f = frame(mad(cupTop, dir, orbR * 0.72), dir)
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + i
        const sd = safeNorm(add(mul(f.x, Math.cos(a) * 0.68), add(mul(f.z, Math.sin(a) * 0.68), mul(dir, 0.72))), dir)
        drawTurned(m, frame(mad(cupTop, dir, orbR * 0.72), sd), orbR * 0.28, PROFILES.crystal, {
          sides: 4,
          bindFlex: 0,
          ph: (i * 0.19) % 1,
          paint: v => m.skin(0.55, 0.95, 0.65).ink(pal.tip, 0.85).glow(pal.glow2, clamp((0.3 + 0.5 * v) * lit, 0, 0.75)),
        })
      }
    })
  }
}

/** 2. bmhornwort — Twisting emerald-and-gold splitting hornwort spore-antler colonies (4 plans). */
function buildHornwort(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ rosette: 3, colony: 2, spireCluster: 2, sprawl: 2 }))
  const rad = H * (plan === 'sprawl' ? rng.range(0.68, 0.86) : plan === 'spireCluster' ? rng.range(0.4, 0.52) : rng.range(0.52, 0.68))
  const seed = rng.range(1, 50)

  const patches = plan === 'colony'
    ? [
        { c: [0, 0, 0], r: rad * 0.72, h: H * 0.14, horns: 11 },
        { c: [rad * 0.78, 0, rad * 0.28], r: rad * 0.48, h: H * 0.11, horns: 5 },
        { c: [-rad * 0.68, 0, rad * 0.45], r: rad * 0.46, h: H * 0.1, horns: 5 },
      ]
    : [{ c: [0, 0, 0], r: rad, h: H * (plan === 'spireCluster' ? 0.18 : 0.13), horns: plan === 'spireCluster' ? 22 : 17 }]

  for (let pi = 0; pi < patches.length; pi++) {
    const ptch = patches[pi]
    const surf = drawMound(ctx, m, ptch.c, ptch.r, ptch.h, ptch.r * rng.range(0.9, 1.1), {
      nu: segs(28, det, 16),
      nv: segs(8, det, 5),
      seed: seed + pi * 5.7,
      lobes: rng.int(7, 11),
      lobeAmp: 0.28,
      noiseAmp: 0.2,
      flatTop: 0.58,
      paint: (u, v, p) => {
        const rN = Math.hypot(p[0] - ptch.c[0], p[2] - ptch.c[2]) / ptch.r
        const col = texInk(ctx, mixc(scaleC(pal.base, 0.74), pal.top, 0.28 + 0.55 * rN), p, rN, 0.2)
        m.skin(0.48, 0.42, 0.15).ink(col, ctx.ground(p) * (0.5 + 0.45 * (1 - v))).glow()
      },
    })

    // Ruffled translucent emerald thallus lobes fanning round the mat edge
    const lobeN = plan === 'sprawl' ? 10 : 6
    for (let l = 0; l < lobeN; l++) {
      const la = (l / lobeN) * TAU + rng.range(-0.18, 0.18) + pi
      const lLen = ptch.r * rng.range(0.75, 1.15)
      const lPts = [
        [ptch.c[0] + Math.cos(la) * ptch.r * 0.2, ptch.h * 0.5, ptch.c[2] + Math.sin(la) * ptch.r * 0.2],
        [ptch.c[0] + Math.cos(la) * lLen * 0.65, ptch.h * 0.45, ptch.c[2] + Math.sin(la) * lLen * 0.65],
        [ptch.c[0] + Math.cos(la) * lLen, ptch.h * 0.22, ptch.c[2] + Math.sin(la) * lLen],
      ]
      drawRibbon(m, lPts, {
        nu: 5, width: u => ptch.r * 0.22 * Math.sin(Math.pow(u, 0.65) * Math.PI * 0.92),
        arch: -0.22, ruffle: 0.38, ruffleFreq: 4, thin: true, flexFn: () => 0,
        paint: (u, v, t, p) => m.skin(0.55, 0.45, 0.16).ink(texInk(ctx, mixc(pal.stem, pal.top, 0.35 + 0.55 * t), p, t, 0.16), ctx.ground(p) * (0.58 + 0.42 * t)).glow(),
      })
    }

    const hornCount = segs(ptch.horns, det, Math.max(7, Math.round(ptch.horns * 0.55)))
    spiral(hornCount, (i, rN, ang) => {
      const { p } = surf(ang, rN * 0.78)
      const ph = (i * 0.17 + pi * 0.3) % 1
      const hScale = plan === 'spireCluster' ? rng.range(0.75, 1.18) : plan === 'sprawl' ? rng.range(0.46, 0.85) : rng.range(0.58, 1.04)
      const hLen = H * hScale * (1.14 - 0.42 * rN)
      const lean = rN * (plan === 'sprawl' ? 0.55 : 0.36) + rng.range(0.06, 0.22)
      const baseR = H * rng.range(0.017, 0.026)
      const splitT = rng.range(0.36, 0.56)
      const twistDir = i % 2 === 0 ? 1 : -1
      const maxFlex = 0.28 + 0.14 * (hLen / H)

      // Basal involucre sheath cup rooted cleanly into y = 0
      const sheathTop = [p[0], p[1] + hLen * 0.13, p[2]]
      drawStemTube(m, [[p[0], 0, p[2]], sheathTop], {
        sides: 6, cap: 'none',
        radius: t => baseR * mix(1.85, 1.12, t),
        flexFn: t => t * maxFlex * 0.12, ph,
        paint: (t, a, pt) => m.skin(0.42, 0.4, 0.12).ink(texInk(ctx, mixc(pal.base, pal.stem, t), pt, t, 0.14), ctx.ground(pt) * (0.6 + 0.35 * t)).glow(),
      })

      const lowPts = []
      const lowN = segs(8, det, 5)
      for (let k = 0; k <= lowN; k++) {
        const u = k / lowN, t = u * splitT
        const sw = Math.sin(t * 5.2 + i) * H * 0.045 * t
        lowPts.push([
          p[0] + Math.cos(ang) * lean * hLen * t + Math.cos(ang + 1.57) * sw,
          p[1] + hLen * t,
          p[2] + Math.sin(ang) * lean * hLen * t + Math.sin(ang + 1.57) * sw,
        ])
      }
      drawStemTube(m, lowPts, {
        sides: 6, cap: 'none',
        radius: t => baseR * mix(1.05, 0.85, t),
        flexFn: t => t * splitT * maxFlex, ph,
        paint: (t, a, pt) => m.skin(0.4, 0.5, 0.18).ink(texInk(ctx, mixc(pal.stem, pal.top, t * 0.85), pt, t, 0.14), ctx.ground(pt) * (0.68 + 0.32 * t)).glow(),
      })

      const joint = lowPts[lowPts.length - 1]
      const jointFlex = splitT * maxFlex
      const jDir = safeNorm(sub(joint, lowPts[lowPts.length - 2]), UP)
      const sideAx = perp(jDir), sideAx2 = cross(jDir, sideAx)

      // Twin splitting twisting spore-antler valves (dark olive outer, golden inner edge)
      const upN = segs(10, det, 6)
      for (const sign of [-1, 1]) {
        const vPts = []
        for (let k = 0; k <= upN; k++) {
          const u = k / upN
          const spread = H * 0.1 * Math.pow(u, 1.32)
          const tw = u * TAU * 0.85 * twistDir
          const radial = add(mul(sideAx, Math.cos(tw) * sign), mul(sideAx2, Math.sin(tw) * sign))
          vPts.push(add(mad(joint, jDir, hLen * (1 - splitT) * u), mul(radial, spread)))
        }
        drawStemTube(m, vPts, {
          sides: 5, flat: 0.45, twist: twistDir * 2.2, cap: 'point',
          radius: u => baseR * mix(0.72, 0.15, u),
          flexFn: u => mix(jointFlex, maxFlex, u), ph,
          paint: (u, a, pt) => m.skin(0.38, 0.58, 0.25).ink(texInk(ctx, mixc(pal.top, pal.disc, u), pt, u, 0.14), 0.72 + 0.28 * u).glow(pal.glow2, clamp(0.45 * u * u * lit, 0, 0.48)),
        })
      }

      // Luminous golden central columella spore-filament (focal accent glow!)
      const colPts = [
        joint,
        mad(joint, jDir, hLen * (1 - splitT) * 0.42),
        mad(joint, steer(jDir, UP, 0.4), hLen * (1 - splitT) * 0.82),
      ]
      drawStemTube(m, colPts, {
        sides: 4, cap: 'point',
        radius: u => baseR * mix(0.28, 0.08, u),
        flexFn: u => mix(jointFlex, maxFlex * 0.92, u), ph,
        paint: u => m.skin(0.32, 0.8, 0.35).ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.42 + 0.5 * u) * lit, 0, 0.85)),
      })
    })
  }
}

/** 3. bmbeardmoss — Bioluminescent pale beard-moss curtains draping from gnarled bog-wood (4 plans). */
function buildBeardmoss(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ chandelier: 3, cantilever: 3, twinArch: 2, willowCrown: 2 }))
  const boughPtsAll = []
  const origins = []
  const barkDark = scaleC(pal.base, 0.55)
  const barkMid = scaleC(mixc(pal.base, pal.stem, 0.55), 0.74)

  const paintBark = (t, a, p) => {
    const furrow = 0.75 + 0.25 * Math.sin(a * 6 + t * 14)
    m.skin(0.18, 0.24, 0.04).ink(texInk(ctx, mixc(barkDark, barkMid, t * 0.8), p, t, 0.24), ctx.ground(p) * (0.48 + 0.42 * furrow)).glow()
  }

  if (plan === 'cantilever') {
    // Dramatic single leaning gnarled snag overhanging a lush curtain waterfall!
    const a = rng.range(0, TAU)
    const foot = [Math.cos(a) * H * 0.24, 0, Math.sin(a) * H * 0.24]
    origins.push(foot)
    const opp = a + Math.PI
    const ctrl = [
      foot,
      [foot[0] * 0.5, H * 0.45, foot[2] * 0.5],
      [Math.cos(opp) * H * 0.14, H * 0.88, Math.sin(opp) * H * 0.14],
      [Math.cos(opp) * H * 0.48, H * 0.96, Math.sin(opp) * H * 0.48],
      [Math.cos(opp) * H * 0.68, H * 0.78, Math.sin(opp) * H * 0.68],
    ]
    const pts = curve(ctrl, segs(18, det, 11))
    const baseRad = H * 0.075
    drawStemTube(m, pts, {
      sides: segs(10, det, 7),
      section: (ang, t) => 1 + 0.16 * Math.sin(ang * 5 + t * 10),
      radius: t => baseRad * mix(1.38, 0.2, Math.pow(t, 0.76)),
      flexFn: t => t * 0.2, ph: 0, paint: paintBark,
    })
    boughPtsAll.push({ pts, maxFlex: 0.2, ph: 0, fromT: 0.34 })
    // Two secondary lateral snags for rich silhouette
    for (const sgn of [-1, 1]) {
      const fk = evalPath(pts, 0.52 + sgn * 0.08).p
      const sa = opp + sgn * 0.85
      const sPts = curve([fk, [fk[0] + Math.cos(sa) * H * 0.24, fk[1] + H * 0.08, fk[2] + Math.sin(sa) * H * 0.24], [fk[0] + Math.cos(sa) * H * 0.42, fk[1] - H * 0.06, fk[2] + Math.sin(sa) * H * 0.42]], 9)
      drawStemTube(m, sPts, { sides: 7, radius: t => baseRad * mix(0.45, 0.12, t), flexFn: t => mix(0.1, 0.22, t), ph: 0, paint: paintBark })
      boughPtsAll.push({ pts: sPts, maxFlex: 0.22, ph: 0, fromT: 0.18 })
    }
    biomeRoots(ctx, m, H, baseRad * 1.1, 'buttress', origins)
  } else if (plan === 'willowCrown') {
    // Stout mossy central bog trunk with radial weeping chandelier boughs
    const trunkPts = curve([[0, 0, 0], [H * 0.04, H * 0.36, -H * 0.03], [-H * 0.02, H * 0.76, H * 0.02]], 10)
    const baseRad = H * 0.082
    drawStemTube(m, trunkPts, {
      sides: 10, section: (ang, t) => 1 + 0.14 * Math.sin(ang * 5 + t * 8),
      radius: t => baseRad * mix(1.32, 0.52, t), flexFn: t => t * 0.16, ph: 0, paint: paintBark,
    })
    biomeRoots(ctx, m, H, baseRad * 1.15, 'buttress', [[0, 0, 0]])
    const top = trunkPts[trunkPts.length - 1]
    const nB = rng.int(4, 5)
    for (let i = 0; i < nB; i++) {
      const a = (i / nB) * TAU + rng.range(-0.22, 0.22)
      const reach = H * rng.range(0.38, 0.54)
      const pts = curve([top, [Math.cos(a) * reach * 0.5, top[1] + H * 0.18, Math.sin(a) * reach * 0.5], [Math.cos(a) * reach, top[1] + H * 0.04, Math.sin(a) * reach]], 10)
      drawStemTube(m, pts, { sides: 7, radius: t => baseRad * mix(0.48, 0.14, t), flexFn: t => mix(0.16, 0.26, t), ph: 0, paint: paintBark })
      boughPtsAll.push({ pts, maxFlex: 0.26, ph: 0, fromT: 0.16 })
    }
  } else {
    const archCount = plan === 'twinArch' ? 2 : rng.int(3, 4)
    for (let i = 0; i < archCount; i++) {
      const a = (i / archCount) * TAU + rng.range(-0.24, 0.24)
      const footR = H * rng.range(0.24, 0.36)
      const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
      origins.push(foot)
      const midR = H * rng.range(0.12, 0.24)
      const apexH = H * rng.range(0.78, 0.98)
      const reachR = H * rng.range(0.38, 0.56)
      const outA = a + (plan === 'twinArch' ? Math.PI * 0.72 : rng.range(0.6, 1.3))
      const ctrl = [
        foot,
        [Math.cos(a) * footR * 0.7, apexH * 0.44, Math.sin(a) * footR * 0.7],
        [Math.cos(a + 0.3) * midR, apexH * 0.88, Math.sin(a + 0.3) * midR],
        [Math.cos(outA) * reachR * 0.65, apexH * 0.98, Math.sin(outA) * reachR * 0.65],
        [Math.cos(outA) * reachR, apexH * 0.76, Math.sin(outA) * reachR],
      ]
      const pts = curve(ctrl, segs(16, det, 10))
      const baseRad = H * rng.range(0.052, 0.072)
      const ph = (i * 0.27) % 1
      drawStemTube(m, pts, {
        sides: segs(9, det, 6),
        section: (ang, t) => 1 + 0.15 * Math.sin(ang * 4 + t * 9 + i),
        radius: t => baseRad * mix(1.35, 0.2, Math.pow(t, 0.78)),
        flexFn: t => t * 0.22, ph, paint: paintBark,
      })
      boughPtsAll.push({ pts, maxFlex: 0.22, ph, fromT: 0.32 })
    }
    biomeRoots(ctx, m, H, H * 0.068, 'sprawl', origins)
  }

  // Cascading layered pale-jade beard-moss curtains hanging downward with delicate filamentous side-wisps!
  const strandPerBough = segs(13, det, 8)
  for (let b = 0; b < boughPtsAll.length; b++) {
    const { pts, maxFlex, ph, fromT } = boughPtsAll[b]
    for (let s = 0; s < strandPerBough; s++) {
      const t = mix(fromT, 0.96, s / Math.max(1, strandPerBough - 1))
      const { p } = evalPath(pts, t)
      const parentFlex = t * maxFlex
      const dropLen = Math.min(p[1] * rng.range(0.56, 0.88), H * rng.range(0.32, 0.72))
      if (dropLen < H * 0.12) continue
      const offA = rng.range(0, TAU)
      const sw = H * rng.range(0.016, 0.038)
      const nPts = segs(9, det, 5)
      const sPts = []
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        sPts.push([
          p[0] + Math.sin(u * 5.8 + s * 1.9 + b) * sw * u,
          p[1] - dropLen * u,
          p[2] + Math.cos(u * 5.0 + s * 2.3 + b) * sw * u,
        ])
      }
      const strandR = H * rng.range(0.0075, 0.0135)
      drawStemTube(m, sPts, {
        sides: 5, cap: 'point',
        radius: u => strandR * (1 - 0.74 * u) * (1 + 0.38 * Math.sin(u * 16 + s)),
        flexFn: u => mix(parentFlex, parentFlex + 0.14, u), ph,
        paint: (u, a, pt) => {
          const col = texInk(ctx, mixc(scaleC(pal.top, 0.85), pal.thread, u), pt, u, 0.12)
          m.skin(0.62, 0.35, 0.25).ink(col, 0.56 + 0.44 * u).glow(u > 0.65 ? pal.glow2 : pal.glow, clamp(0.52 * u * u * lit, 0, 0.52))
        },
      })
      for (let w = 0; w < 3; w++) {
        const wt = 0.22 + w * 0.26
        const wp = evalPath(sPts, wt).p
        const wa = offA + (w % 2 === 0 ? 1.15 : -1.15) + w * 0.4
        const wLen = dropLen * rng.range(0.24, 0.42)
        const wPts = [
          wp,
          [wp[0] + Math.cos(wa) * wLen * 0.24, wp[1] - wLen * 0.48, wp[2] + Math.sin(wa) * wLen * 0.24],
          [wp[0] + Math.cos(wa) * wLen * 0.3, wp[1] - wLen, wp[2] + Math.sin(wa) * wLen * 0.3],
        ]
        const wFlex0 = mix(parentFlex, parentFlex + 0.14, wt)
        drawStemTube(m, wPts, {
          sides: 4, cap: 'point',
          radius: u => strandR * 0.52 * (1 - 0.82 * u),
          flexFn: u => mix(wFlex0, wFlex0 + 0.08, u), ph,
          paint: (u, a, pt) => m.skin(0.65, 0.38, 0.25).ink(texInk(ctx, mixc(pal.disc, pal.rim, u), pt, u, 0.1), 0.65 + 0.35 * u).glow(pal.glow, clamp(0.45 * u * u * lit, 0, 0.48)),
        })
      }
    }
  }
}

/** 4. bmliverwort — Terraced umbrella-capped gemma-cup liverwort colonies (4 plans). */
function buildLiverwort(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ terrace: 3, rosette: 2, mound: 2, grove: 2 }))
  const rad = H * (plan === 'rosette' ? rng.range(0.84, 1.02) : rng.range(0.7, 0.9))
  const seed = rng.range(1, 50)
  const coreH = H * (plan === 'mound' ? 0.3 : 0.14)

  const surf = drawMound(ctx, m, [0, 0, 0], rad * 0.65, coreH, rad * 0.65, {
    nu: segs(24, det, 14), nv: segs(8, det, 5), seed, lobes: 6, lobeAmp: 0.18, noiseAmp: 0.18, flatTop: plan === 'mound' ? 0.2 : 0.68,
    paint: (u, v, p) => m.skin(0.36, 0.3, 0.08).ink(texInk(ctx, mixc(scaleC(pal.base, 0.74), pal.stem, 0.35 + 0.5 * (1 - v)), p, 1 - v, 0.2), ctx.ground(p) * (0.48 + 0.48 * (1 - v))).glow(),
  })

  // Overlapping dichotomously-forked scaly thallus ribbons
  const ribbonCount = segs(plan === 'rosette' ? 15 : 12, det, 8)
  const cupSites = []
  for (let i = 0; i < ribbonCount; i++) {
    const a = (i / ribbonCount) * TAU + rng.range(-0.15, 0.15)
    const tier = i % 2
    const rLen = rad * rng.range(0.65, 1.08) * (tier === 0 ? 1.0 : 0.74)
    const y0 = tier === 0 ? coreH * 0.45 : coreH * 0.85
    const pts = [
      [Math.cos(a) * rad * 0.1, y0, Math.sin(a) * rad * 0.1],
      [Math.cos(a) * rLen * 0.48, y0 + H * 0.03, Math.sin(a) * rLen * 0.48],
      [Math.cos(a) * rLen * 0.82, y0 * 0.7 + H * 0.02, Math.sin(a) * rLen * 0.82],
      [Math.cos(a) * rLen, H * 0.04, Math.sin(a) * rLen],
    ]
    const wMax = H * rng.range(0.11, 0.16)
    drawRibbon(m, pts, {
      nu: 6, width: t => wMax * (0.42 + 0.58 * Math.sin(Math.pow(t, 0.68) * Math.PI * 0.92)),
      arch: -0.25, keel: 0.12, ruffle: 0.24, ruffleFreq: 4, thin: true, flexFn: () => 0,
      paint: (u, v, t, p) => {
        const edge = Math.abs(u - 0.5) * 2
        const [f1] = cells(p[0] * 18 / H, p[1] * 8 / H, p[2] * 18 / H)
        const scaleTex = 0.8 + 0.2 * smooth(0.15, 0.45, f1)
        const col = scaleC(texInk(ctx, mixc(pal.stem, pal.top, 0.28 + 0.55 * t + 0.15 * edge), p, t, 0.16), scaleTex)
        m.skin(0.42, 0.4, 0.15).ink(col, ctx.ground(p) * (0.52 + 0.48 * t)).glow(pal.glow, clamp(0.18 * edge * t * lit, 0, 0.2))
      },
    })
    if (i % 2 === 0 || cupSites.length < 7) {
      const cp = evalPath(pts, rng.range(0.35, 0.68)).p
      cupSites.push([cp[0], cp[1], cp[2]])
    }
  }

  // Scalloped gemma cups holding shimmering micro-gemmae jewels
  for (let i = 0; i < cupSites.length; i++) {
    const cp = cupSites[i]
    const cupR = H * rng.range(0.052, 0.078)
    m.at(frame([cp[0], Math.max(0, cp[1] - cupR * 0.22), cp[2]], UP), cupR)
    surface(m, segs(14, det, 9), 5, (u, v) => {
      const a = u * TAU
      const r = mix(0.38, 1.05, Math.pow(v, 0.7)) * (1 + 0.13 * Math.sin(a * 7))
      const y = v * 0.95 + (v > 0.85 ? 0.12 * Math.sin(a * 7) : 0)
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(0, (i * 0.19) % 1).flex(0)
        m.skin(0.5, 0.48, 0.2).ink(texInk(ctx, mixc(pal.stem, pal.rim, v * 0.8), pt, v, 0.12), 0.56 + 0.44 * v).glow(pal.glow, clamp(0.34 * v * v * lit, 0, 0.36))
      },
    })
    for (let g = 0; g < 4; g++) {
      const ga = (g / 4) * TAU + i, gr = cupR * 0.3
      drawTurned(m, frame([cp[0] + Math.cos(ga) * gr, Math.max(0, cp[1] - cupR * 0.06), cp[2] + Math.sin(ga) * gr], UP), cupR * 0.23, PROFILES.bead, {
        sides: 5, bindFlex: 0, ph: (i * 0.19) % 1,
        paint: () => m.skin(0.58, 0.85, 0.35).ink(pal.tip, 0.95).glow(pal.glow2, clamp(0.75 * lit, 0, 0.82)),
      })
    }
  }

  // Towering 9-rayed star-umbrella archegoniophores (+ shorter young unopened umbrellas!)
  const umbCount = segs(plan === 'grove' ? 15 : 12, det, 8)
  spiral(umbCount, (i, rN, ang) => {
    const { p } = surf(ang + 0.2, rN * 0.82)
    const ph = (i * 0.21) % 1
    const isYoung = i > umbCount * 0.72
    const sH = H * (isYoung ? rng.range(0.28, 0.48) : rng.range(0.56, 0.98)) * (1.14 - 0.36 * rN)
    const topPos = [p[0] + Math.cos(ang) * H * 0.1 * rN, p[1] + sH, p[2] + Math.sin(ang) * H * 0.1 * rN]
    const midPos = [mix(p[0], topPos[0], 0.5) + Math.sin(i * 2.1) * H * 0.025, p[1] + sH * 0.52, mix(p[2], topPos[2], 0.5)]
    const pts = curve([[p[0], 0, p[2]], midPos, topPos], segs(8, det, 5))
    const maxFlex = 0.24
    const sR = H * rng.range(0.012, 0.018)
    drawStemTube(m, pts, {
      sides: 6, radius: t => sR * mix(1.32, 0.82, t), flexFn: t => t * maxFlex, ph,
      paint: (t, a, pt) => m.skin(0.48, 0.45, 0.15).ink(texInk(ctx, mixc(pal.stem, pal.top, t), pt, t, 0.12), ctx.ground(pt) * (0.62 + 0.35 * t)).glow(),
    })

    const capR = H * (isYoung ? rng.range(0.055, 0.075) : rng.range(0.095, 0.148)) * (1.1 - 0.22 * rN)
    const capF = frame(topPos, UP)
    drawTurned(m, capF, capR * 0.48, [[0.35, -0.1], [0.95, 0.15], [1.0, 0.45], [0.65, 0.75], [0, 0.9]], {
      sides: 9, bindFlex: maxFlex, ph,
      paint: (v, a, pt) => m.skin(0.45, 0.45, 0.18).ink(texInk(ctx, mixc(pal.top, pal.disc, v), pt, v, 0.15), 0.65 + 0.35 * v).glow(pal.glow, clamp(0.25 * (1 - v) * lit, 0, 0.28)),
    })
    const rays = 9
    for (let k = 0; k < rays; k++) {
      const ra = (k / rays) * TAU + i * 0.4
      const droop = isYoung ? -capR * 0.52 : -capR * 0.28
      const rPts = [
        [topPos[0], topPos[1] + capR * 0.12, topPos[2]],
        [topPos[0] + Math.cos(ra) * capR * 0.62, topPos[1] + capR * (isYoung ? -0.1 : 0.06), topPos[2] + Math.sin(ra) * capR * 0.62],
        [topPos[0] + Math.cos(ra) * capR * (isYoung ? 0.78 : 1.06), topPos[1] + droop, topPos[2] + Math.sin(ra) * capR * (isYoung ? 0.78 : 1.06)],
      ]
      drawStemTube(m, rPts, {
        sides: 5, cap: 'round',
        radius: u => capR * mix(0.16, 0.07, u), flexFn: () => maxFlex, ph,
        paint: (u, a, pt) => m.skin(0.48, 0.5, 0.2).ink(texInk(ctx, mixc(pal.disc, pal.rim, u), pt, u, 0.12), 0.68 + 0.32 * u).glow(pal.glow2, clamp(0.42 * u * u * lit, 0, 0.46)),
      })
    }
  })
}

/** 5. bmcapmoss — Towering glowing lantern spore-capsule micro-forest rising from velvet pillows (4 plans). */
function buildCapmoss(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ pillowForest: 3, twinMound: 2, tallCanopy: 2, clustered: 2 }))
  const seed = rng.range(1, 50)

  const mounds = plan === 'twinMound'
    ? [
        { c: [-H * 0.26, 0, 0], rx: H * 0.42, ry: H * 0.28, caps: 13 },
        { c: [H * 0.28, 0, H * 0.08], rx: H * 0.36, ry: H * 0.24, caps: 10 },
      ]
    : plan === 'clustered'
      ? [
          { c: [0, 0, 0], rx: H * 0.44, ry: H * 0.32, caps: 12 },
          { c: [H * 0.38, 0, H * 0.2], rx: H * 0.28, ry: H * 0.22, caps: 5 },
          { c: [-H * 0.34, 0, -H * 0.24], rx: H * 0.3, ry: H * 0.2, caps: 5 },
        ]
      : [{ c: [0, 0, 0], rx: H * (plan === 'tallCanopy' ? 0.46 : 0.64), ry: H * 0.3, caps: plan === 'tallCanopy' ? 24 : 21 }]

  for (let mi = 0; mi < mounds.length; mi++) {
    const md = mounds[mi]
    const surf = drawMound(ctx, m, md.c, md.rx, md.ry, md.rx * rng.range(0.9, 1.1), {
      nu: segs(24, det, 14), nv: segs(10, det, 6), seed: seed + mi * 6.4, lobes: 6, lobeAmp: 0.16, noiseAmp: 0.2,
      paint: (u, v, p) => {
        const h = clamp(p[1] / md.ry, 0, 1)
        m.skin(0.36, 0.2, 0.06).ink(texInk(ctx, mixc(scaleC(pal.base, 0.7), pal.stem, 0.22 + 0.7 * h), p, h, 0.2), ctx.ground(p) * (0.44 + 0.52 * h)).glow()
      },
    })

    // Dense velvet haircap phyllid needle-tufts covering the pillow!
    const tuftN = segs(mi === 0 ? 44 : 22, det, 18)
    spiral(tuftN, (i, rN, ang) => {
      const { p, n } = surf(ang, rN * 0.92)
      const f = frame(mad(p, n, -H * 0.028), steer(n, UP, 0.42))
      drawTurned(m, f, H * rng.range(0.042, 0.068), [[0.58, 0], [0.88, 0.45], [0.36, 1.15], [0, 1.7]], {
        sides: 5, section: a => 1 + 0.42 * Math.cos(a * 5), bindFlex: 0, ph: (i * 0.11) % 1,
        paint: (v, a, pt) => m.skin(0.42, 0.28, 0.08).ink(texInk(ctx, mixc(pal.stem, pal.top, v), pt, v, 0.16), ctx.ground(pt) * (0.52 + 0.48 * v)).glow(),
      })
    })

    // Slender curving copper-amber seta stalks crowned with glowing fluted nodding lantern spore-capsules!
    const capCount = segs(md.caps, det, Math.max(6, Math.round(md.caps * 0.55)))
    spiral(capCount, (i, rN, ang) => {
      const { p } = surf(ang + 0.3, rN * 0.8)
      const ph = (i * 0.19 + mi * 0.3) % 1
      const hMul = plan === 'tallCanopy' ? rng.range(0.72, 1.14) : rng.range(0.54, 0.94)
      const sH = H * hMul * (1.12 - 0.34 * rN)
      const lean = H * rng.range(0.08, 0.22) * (0.3 + 0.8 * rN)
      const maxFlex = 0.3
      const tipP = [p[0] + Math.cos(ang) * lean, p[1] + sH, p[2] + Math.sin(ang) * lean]
      const neckP = [tipP[0] + Math.cos(ang) * H * 0.055, tipP[1] - H * 0.036, tipP[2] + Math.sin(ang) * H * 0.055]
      const pts = curve([
        [p[0], Math.max(0, p[1] - H * 0.014), p[2]],
        [p[0], p[1] + H * 0.01, p[2]],
        [mix(p[0], tipP[0], 0.45), p[1] + sH * 0.55, mix(p[2], tipP[2], 0.45)],
        [tipP[0] - Math.cos(ang) * H * 0.015, tipP[1] + H * 0.036, tipP[2] - Math.sin(ang) * H * 0.015],
        neckP,
      ], segs(10, det, 6))
      const setaR = H * rng.range(0.0085, 0.0125)
      drawStemTube(m, pts, {
        sides: 5, cap: 'none', radius: t => setaR * mix(1.3, 0.72, t), flexFn: t => t * maxFlex, ph,
        paint: (t, a, pt) => m.skin(0.28, 0.62, 0.18).ink(texInk(ctx, mixc(pal.base, pal.top, 0.3 + 0.7 * t), pt, t, 0.12), ctx.ground(pt) * (0.64 + 0.34 * t)).glow(),
      })

      const nodDir = safeNorm([Math.cos(ang) * 0.85, -0.55, Math.sin(ang) * 0.85], DOWN)
      const capSz = H * rng.range(0.054, 0.082) * (1.08 - 0.24 * rN)
      const capF = frame(mad(neckP, nodDir, -capSz * 0.18), nodDir)
      drawTurned(m, capF, capSz, [[0.22, 0], [0.46, 0.3], [0.92, 0.95], [0.96, 1.55], [0.68, 2.05], [0.42, 2.25], [0, 2.3]], {
        sides: segs(10, det, 6), section: a => 1 + 0.16 * Math.cos(a * 6), bindFlex: maxFlex, ph,
        paint: (v, a, pt) => {
          const flute = 0.5 + 0.5 * Math.cos(a * 6)
          const glowBand = Math.sin(v * Math.PI) * (1 - flute * 0.55)
          m.skin(0.55, 0.72, 0.28).ink(texInk(ctx, mixc(pal.top, pal.disc, v), pt, v, 0.12), 0.65 + 0.35 * flute).glow(i % 2 === 0 ? pal.glow : pal.glow2, clamp((0.25 + 0.62 * glowBand) * lit, 0, 0.78))
        },
      })
      drawTurned(m, frame(mad(neckP, nodDir, capSz * 1.76), nodDir), capSz * 0.66, [[0.82, 0], [0.62, 0.4], [0.22, 1.15], [0, 1.75]], {
        sides: 6, bindFlex: maxFlex, ph,
        paint: (v, a, pt) => m.skin(0.35, 0.65, 0.22).ink(texInk(ctx, mixc(pal.stem, pal.rim, v), pt, v, 0.1), 0.72 + 0.28 * v).glow(pal.glow2, clamp(0.48 * v * lit, 0, 0.55)),
      })
    })
  }
}

// =================================================================================================
// DOMAIN 2: DEEP-OCEAN & ALIEN SEAWEEDS (5 families, water: true)
// =================================================================================================

/** 6. bmblisterwrack — Translucent floating gas-blister kelp curtain studded with glowing air-pods (4 plans). */
function buildBlisterwrack(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ curtain: 3, fountain: 2, drifting: 2, bush: 2 }))
  const driftA = rng.range(0, TAU)

  // Gnarled oceanic claw-holdfast gripping the reef (NO spiderweb ROOTS.web!)
  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.11, { arms: 7, reach: H * 0.22 })

  const frondN = plan === 'bush' ? rng.int(7, 9) : rng.int(5, 7)
  for (let i = 0; i < frondN; i++) {
    const a = plan === 'drifting' ? driftA + rng.range(-0.75, 0.75) : (i / frondN) * TAU + rng.range(-0.22, 0.22)
    const ph = (i * 0.19) % 1
    const fH = H * (plan === 'bush' ? rng.range(0.55, 0.85) : rng.range(0.72, 1.06))
    const spread = H * (plan === 'fountain' ? rng.range(0.32, 0.52) : plan === 'drifting' ? rng.range(0.36, 0.56) : rng.range(0.18, 0.34))
    const maxFlex = 0.48

    const buildBranch = (start, baseA, bLen, flex0, flex1, wScale, depth) => {
      const nPts = segs(11, det, 7)
      const pts = []
      const sw = H * 0.062 * (depth === 0 ? 1 : 0.7)
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        const x = start[0] + Math.cos(baseA) * spread * u * (depth === 0 ? 0.65 : 0.75) + Math.sin(u * 4.5 + i + depth) * sw * u
        const y = start[1] + bLen * u
        const z = start[2] + Math.sin(baseA) * spread * u * (depth === 0 ? 0.65 : 0.75) + Math.cos(u * 4.2 + i + depth) * sw * u
        pts.push([x, y, z])
      }
      const bladeW = H * rng.range(0.054, 0.08) * wScale
      drawRibbon(m, pts, {
        nu: segs(8, det, 5),
        width: u => bladeW * (0.36 + 0.64 * Math.sin(Math.pow(u, 0.6) * Math.PI * 0.92)),
        arch: 0.15, keel: 0.18, ruffle: 0.44, ruffleFreq: 5.5,
        twist: (i % 2 ? 1 : -1) * 1.15, thin: true,
        flexFn: u => mix(flex0, flex1, u), ph,
        paint: (u, v, t, p) => {
          const edge = Math.abs(u - 0.5) * 2
          const col = texInk(ctx, mixc(scaleC(pal.stem, 0.82), pal.disc, 0.22 + 0.55 * t + 0.2 * edge), p, t, 0.18)
          m.skin(0.62, 0.68, 0.28).ink(col, ctx.ground(p) * (0.58 + 0.42 * t)).glow(pal.glow, clamp(0.16 * edge * t * lit, 0, 0.2))
        },
      })
      drawStemTube(m, pts, {
        sides: 5, radius: u => bladeW * mix(0.24, 0.11, u), flexFn: u => mix(flex0, flex1, u), ph,
        paint: (u, a, p) => m.skin(0.36, 0.55, 0.16).ink(texInk(ctx, mixc(pal.base, pal.top, u), p, u, 0.14), ctx.ground(p) * (0.65 + 0.3 * u)).glow(),
      })
      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const pt = mix(0.32, 0.78, pIdx)
        const { p, d } = evalPath(pts, pt)
        const side = perp(d), pFlex = mix(flex0, flex1, pt)
        const podR = bladeW * rng.range(0.44, 0.58)
        for (const sgn of [-1, 1]) {
          const podDir = safeNorm(add(mul(side, sgn * 0.85), mul(d, 0.45)), UP)
          const podPos = mad(p, side, sgn * bladeW * 0.24)
          drawGlassOrb(ctx, m, podPos, podDir, podR, pal.disc, pIdx % 2 === 0 ? pal.glow : pal.glow2, {
            sides: segs(9, det, 6), bindFlex: pFlex, ph, stretch: 1.24, coreScale: 0.36, coreGlow: 0.78, outerGlow: 0.1,
          })
        }
      }
      if (depth === 0) {
        const tip = pts[pts.length - 1]
        for (const sgn of [-1, 1]) {
          buildBranch(tip, baseA + sgn * rng.range(0.34, 0.58), fH * rng.range(0.42, 0.54), flex1, maxFlex, 0.76, 1)
        }
      }
    }

    buildBranch([Math.cos(a) * H * 0.04, H * 0.03, Math.sin(a) * H * 0.04], a, fH * 0.52, 0, maxFlex * 0.52, 1.0, 0)
  }
}

/** 7. bmcoralline — Calcified pink-violet fractal coralline sea-lace fans (4 plans). */
function buildCoralline(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ fans: 3, bowl: 2, plume: 2, colony: 2 }))

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.14, { arms: 6, reach: H * 0.24, colA: scaleC(pal.base, 0.72), colB: pal.disc })

  const fanCount = plan === 'bowl' ? 8 : plan === 'plume' ? 4 : rng.int(5, 7)
  const maxDepth = det > 0.42 ? 4 : 3
  for (let f = 0; f < fanCount; f++) {
    const fanA = (f / fanCount) * TAU + rng.range(-0.2, 0.2)
    const fanTilt = plan === 'bowl' ? rng.range(0.44, 0.62) : plan === 'plume' ? rng.range(0.05, 0.16) : rng.range(0.16, 0.36)
    const ph = 0
    const planeX = [Math.cos(fanA), 0, Math.sin(fanA)]
    const planeZ = [-Math.sin(fanA), 0, Math.cos(fanA)]
    const upDir = safeNorm(add(UP, mul(planeZ, fanTilt)), UP)
    const offset = plan === 'colony' ? H * rng.range(0.04, 0.12) : H * 0.04
    const baseP = mad([0, H * 0.02, 0], planeZ, offset)

    const recurse = (origin, dir, lenSeg, rad, depth, flex0) => {
      const flex1 = flex0 + 0.075
      const mid = mad(origin, dir, lenSeg * 0.5), end = mad(origin, dir, lenSeg)
      drawStemTube(m, [origin, mid, end], {
        sides: depth < 2 ? 6 : 5, flat: 0.48, cap: depth >= maxDepth ? 'round' : 'none',
        radius: t => rad * (0.76 + 0.3 * Math.sin(t * Math.PI)) * (1 - 0.15 * t),
        flexFn: t => mix(flex0, flex1, t), ph,
        paint: (t, a, p) => {
          const depthF = depth / maxDepth
          const col = texInk(ctx, mixc(scaleC(pal.stem, 0.85), mixc(pal.disc, pal.rim, depthF), 0.35 + 0.65 * depthF), p, depthF, 0.14)
          m.skin(0.24, 0.42, 0.25).ink(col, ctx.ground(p) * (0.62 + 0.38 * depthF)).glow(pal.glow, clamp(depth >= maxDepth ? 0.36 * t * lit : 0, 0, 0.42))
        },
      })
      if (depth >= maxDepth) {
        drawTurned(m, frame(mad(end, dir, -rad * 0.25), dir), rad * 1.15, PROFILES.bead, {
          sides: 5, bindFlex: flex1, ph,
          paint: v => m.skin(0.32, 0.62, 0.35).ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.35 + 0.45 * v) * lit, 0, 0.72)),
        })
        return
      }
      const spreadA = (plan === 'plume' ? rng.range(0.24, 0.36) : rng.range(0.36, 0.54)) * (1 - depth * 0.08)
      const childLen = lenSeg * rng.range(0.72, 0.84)
      for (const sgn of [-1, 1]) {
        const rotAx = safeNorm(cross(dir, planeX), UP)
        const cDir = safeNorm(add(rotate(dir, rotAx, sgn * spreadA), mul(planeZ, rng.range(-0.08, 0.08))), UP)
        recurse(end, cDir, childLen, rad * 0.76, depth + 1, flex1)
      }
    }

    recurse(baseP, upDir, H * (plan === 'plume' ? rng.range(0.28, 0.35) : rng.range(0.23, 0.31)), H * rng.range(0.025, 0.035), 0, 0)
  }
}

/** 8. bmsargassum — Buoyant golden-amber berry-studded sargassum reef-raft (4 plans). */
function buildSargassum(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ raft: 3, column: 2, swept: 2, cluster: 2 }))
  const driftA = rng.range(0, TAU)

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.1, { arms: 6, reach: H * 0.18 })

  const axisN = plan === 'cluster' ? rng.int(7, 9) : rng.int(5, 7)
  for (let i = 0; i < axisN; i++) {
    const a = plan === 'swept' ? driftA + rng.range(-0.7, 0.7) : (i / axisN) * TAU + rng.range(-0.24, 0.24)
    const ph = (i * 0.21) % 1
    const aH = H * (plan === 'column' ? rng.range(0.84, 1.12) : plan === 'cluster' ? rng.range(0.55, 0.84) : rng.range(0.72, 1.02))
    const spread = H * (plan === 'column' ? rng.range(0.14, 0.24) : plan === 'swept' ? rng.range(0.42, 0.62) : rng.range(0.26, 0.44))
    const maxFlex = 0.45
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a + 0.3) * spread * 0.35, aH * 0.36, Math.sin(a + 0.3) * spread * 0.35],
      [Math.cos(a + 0.7) * spread * 0.85, aH * 0.75, Math.sin(a + 0.7) * spread * 0.85],
      [Math.cos(a + 1.0) * spread, aH * 0.96, Math.sin(a + 1.0) * spread],
    ], segs(12, det, 7))
    const r0 = H * rng.range(0.014, 0.021)
    drawStemTube(m, pts, {
      sides: 6, radius: t => r0 * mix(1.3, 0.45, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.32, 0.5, 0.15).ink(texInk(ctx, mixc(pal.base, pal.stem, 0.3 + 0.7 * t), p, t, 0.14), ctx.ground(p) * (0.62 + 0.35 * t)).glow(),
    })

    const nodes = segs(7, det, 4)
    for (let k = 1; k <= nodes; k++) {
      const nt = mix(0.24, 0.95, k / nodes)
      const { p } = evalPath(pts, nt)
      const nFlex = nt * maxFlex
      const sideA = a + k * GOLDEN
      const outDir = safeNorm([Math.cos(sideA), 0.35, Math.sin(sideA)], UP)

      const bLen = H * rng.range(0.16, 0.26) * (1.15 - 0.3 * nt)
      const bPts = [p, mad(p, steer(outDir, UP, 0.2), bLen * 0.5), mad(p, steer(outDir, UP, 0.45), bLen)]
      drawRibbon(m, bPts, {
        nu: 5, width: u => bLen * 0.25 * Math.sin(Math.pow(u, 0.65) * Math.PI) * (1 + 0.24 * Math.sin(u * 22)),
        keel: 0.15, ruffle: 0.38, ruffleFreq: 5, thin: true, flexFn: () => nFlex, ph,
        paint: (u, v, t, pt) => m.skin(0.5, 0.55, 0.2).ink(texInk(ctx, mixc(pal.top, pal.disc, t), pt, t, 0.16), 0.65 + 0.35 * t).glow(pal.glow, clamp(0.14 * t * lit, 0, 0.16)),
      })

      const berryDir = safeNorm(add(UP, mul(outDir, 0.45)), UP)
      const berryPos = mad(p, berryDir, H * rng.range(0.045, 0.085))
      drawStemTube(m, [p, berryPos], {
        sides: 4, cap: 'none', radius: () => H * 0.0055, flexFn: () => nFlex, ph,
        paint: () => m.ink(pal.stem, 0.78).glow(),
      })
      const berryR = H * rng.range(0.032, 0.05)
      drawGlassOrb(ctx, m, berryPos, berryDir, berryR, pal.disc, k % 2 === 0 ? pal.glow : pal.glow2, {
        sides: segs(8, det, 6), bindFlex: nFlex, ph, stretch: 1.02, coreScale: 0.38, coreGlow: 0.82, outerGlow: 0.1,
      })
    }
  }
}

/** 9. bmdulse — Iridescent crimson-violet ruffled dulse ribbon forest (4 plans). */
function buildDulse(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ forest: 3, palmate: 2, swept: 2, rosette: 2 }))
  const driftA = rng.range(0, TAU)

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.11, { arms: 6, reach: H * 0.2 })

  const frondN = segs(plan === 'rosette' ? 14 : 11, det, 8)
  for (let i = 0; i < frondN; i++) {
    const a = plan === 'swept' ? driftA + rng.range(-0.7, 0.7) : (i / frondN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.17) % 1
    const fH = H * (plan === 'rosette' ? rng.range(0.45, 0.72) : rng.range(0.64, 1.05))
    const spread = H * (plan === 'rosette' ? rng.range(0.44, 0.68) : plan === 'swept' ? rng.range(0.42, 0.62) : rng.range(0.22, 0.42))
    const maxFlex = 0.46
    const nPts = segs(15, det, 9)
    const pts = []
    for (let k = 0; k <= nPts; k++) {
      const u = k / nPts
      const sw = Math.sin(u * 4.2 + i * 1.4) * H * 0.06 * u
      pts.push([
        Math.cos(a) * (H * 0.04 + spread * Math.pow(u, 1.1)) - Math.sin(a) * sw,
        H * 0.02 + fH * (plan === 'rosette' ? Math.sin(u * Math.PI * 0.65) : u),
        Math.sin(a) * (H * 0.04 + spread * Math.pow(u, 1.1)) + Math.cos(a) * sw,
      ])
    }
    const maxW = H * (plan === 'palmate' ? rng.range(0.14, 0.22) : rng.range(0.11, 0.18))
    drawRibbon(m, pts, {
      nu: segs(9, det, 5),
      width: u => maxW * (0.14 + 0.86 * Math.sin(Math.pow(u, 0.55) * Math.PI * 0.94)) * (1 + 0.16 * Math.sin(u * 16 + i)),
      arch: 0.18, keel: 0.1, ruffle: 0.56, ruffleFreq: 6.5,
      twist: (i % 2 === 0 ? 1 : -1) * rng.range(0.8, 1.6), thin: true,
      flexFn: u => u * maxFlex, ph,
      paint: (u, v, t, p) => {
        const edge = Math.abs(u - 0.5) * 2
        const col = texInk(ctx, mixc(mixc(scaleC(pal.base, 0.82), pal.disc, t), pal.rim, edge * 0.52), p, t, 0.18)
        m.skin(0.58, 0.72, 0.72).ink(col, ctx.ground(p) * (0.52 + 0.48 * t)).glow(edge > 0.68 ? pal.glow2 : pal.glow, clamp(0.32 * Math.pow(edge, 3) * (0.4 + 0.6 * t) * lit, 0, 0.36))
      },
    })
    const lobes = plan === 'palmate' ? 2 : 1
    for (let lb = 0; lb < lobes; lb++) {
      const forkT = rng.range(0.42, 0.66)
      const { p, d } = evalPath(pts, forkT)
      const side = perp(d), sgn = (i + lb) % 2 === 0 ? 1 : -1
      const lLen = fH * rng.range(0.28, 0.44)
      const lPts = [p, add(mad(p, d, lLen * 0.5), mul(side, sgn * lLen * 0.36)), add(mad(p, d, lLen * 0.95), mul(side, sgn * lLen * 0.62))]
      drawRibbon(m, lPts, {
        nu: 5, width: u => maxW * 0.46 * Math.sin(Math.pow(u, 0.6) * Math.PI),
        ruffle: 0.48, ruffleFreq: 4, thin: true, flexFn: u => mix(forkT * maxFlex, maxFlex, u), ph,
        paint: (u, v, t, pt) => {
          const edge = Math.abs(u - 0.5) * 2
          m.skin(0.6, 0.75, 0.76).ink(texInk(ctx, mixc(pal.disc, pal.rim, 0.35 + 0.55 * edge), pt, t, 0.15), 0.65 + 0.35 * t).glow(pal.glow, clamp(0.28 * edge * edge * t * lit, 0, 0.32))
        },
      })
    }
  }
}

/** 10. bmsealettuce — Translucent emerald pleated sea-lettuce spiral ribbons (4 plans). */
function buildSealettuce(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ spiral: 3, rosette: 2, curtain: 2, twin: 2 }))

  const centers = plan === 'twin' ? [[-H * 0.22, 0, 0], [H * 0.24, 0, H * 0.08]] : [[0, 0, 0]]
  for (let ci = 0; ci < centers.length; ci++) {
    const c = centers[ci]
    drawHoldfast(ctx, m, c, H, H * 0.11, { arms: 5, reach: H * 0.18 })
    const ribN = segs(plan === 'twin' ? 7 : plan === 'rosette' ? 12 : 10, det, 6)
    for (let i = 0; i < ribN; i++) {
      const a = (i / ribN) * TAU + rng.range(-0.15, 0.15)
      const ph = (i * 0.19 + ci * 0.35) % 1
      const rH = H * (plan === 'rosette' ? rng.range(0.44, 0.68) : plan === 'curtain' ? rng.range(0.8, 1.12) : rng.range(0.62, 1.02))
      const spread = H * (plan === 'rosette' ? rng.range(0.38, 0.58) : rng.range(0.22, 0.42))
      const dirSign = i % 2 === 0 ? 1 : -1
      const maxFlex = 0.48
      const nPts = segs(17, det, 10)
      const pts = []
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        const helixA = a + dirSign * u * (plan === 'curtain' ? 1.1 : 1.95)
        const r = H * 0.04 + spread * Math.pow(u, 0.85)
        pts.push([c[0] + Math.cos(helixA) * r, H * 0.02 + rH * u, c[2] + Math.sin(helixA) * r])
      }
      const maxW = H * (plan === 'rosette' ? rng.range(0.16, 0.24) : rng.range(0.13, 0.2))
      drawRibbon(m, pts, {
        nu: segs(9, det, 5),
        width: u => maxW * (0.18 + 0.82 * Math.sin(Math.pow(u, 0.52) * Math.PI * 0.94)),
        arch: 0.24, ruffle: 0.74, ruffleFreq: 8.5,
        twist: dirSign * rng.range(2.0, 3.6), thin: i % 2 === 0, glass: i % 2 === 1,
        flexFn: u => u * maxFlex, ph,
        paint: (u, v, t, p) => {
          const edge = Math.abs(u - 0.5) * 2
          const pleat = 0.5 + 0.5 * Math.sin(t * 28 + u * 10)
          const col = texInk(ctx, mixc(scaleC(pal.stem, 0.84), mixc(pal.top, pal.rim, 0.55), 0.35 * t + 0.45 * edge + 0.2 * pleat), p, t, 0.16)
          m.skin(0.68, 0.66, 0.36).ink(col, ctx.ground(p) * (0.58 + 0.42 * t)).glow(edge > 0.72 ? pal.glow2 : pal.glow, clamp(0.28 * edge * edge * (0.4 + 0.6 * pleat) * lit, 0, 0.34))
        },
      })
    }
  }
}

// =================================================================================================
// DOMAIN 3: BIZARRE CARNIVORES & ALIEN HUNTERS (5 families)
// =================================================================================================

/** 11. bmbladderwort — Underwater pressurized glass vacuum-suction trap-globes on filament vines (4 plans). */
function buildBladderwort(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ meadow: 3, column: 2, arch: 2, cluster: 2 }))
  const driftA = rng.range(0, TAU)

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.11, { arms: 6, reach: H * 0.2 })

  const vineN = plan === 'cluster' ? 8 : rng.int(6, 7)
  for (let i = 0; i < vineN; i++) {
    const a = plan === 'arch' ? driftA + rng.range(-0.68, 0.68) : (i / vineN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.19) % 1
    const vH = H * (plan === 'column' ? rng.range(0.76, 1.05) : rng.range(0.62, 0.94))
    const spread = H * (plan === 'column' ? rng.range(0.14, 0.24) : plan === 'arch' ? rng.range(0.36, 0.54) : rng.range(0.24, 0.42))
    const maxFlex = 0.42
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a + 0.4) * spread * 0.45, vH * 0.35, Math.sin(a + 0.4) * spread * 0.45],
      [Math.cos(a - 0.25) * spread * 0.85, vH * 0.7, Math.sin(a - 0.25) * spread * 0.85],
      [Math.cos(a + 0.2) * spread, vH, Math.sin(a + 0.2) * spread],
    ], segs(12, det, 7))
    drawStemTube(m, pts, {
      sides: 5, radius: t => H * mix(0.013, 0.0055, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.42, 0.58, 0.24).ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.14), ctx.ground(p) * (0.65 + 0.35 * t)).glow(pal.glow, clamp(0.18 * t * lit, 0, 0.22)),
    })

    const trapN = det > 0.4 ? 3 : 2
    for (let k = 0; k < trapN; k++) {
      const kt = mix(0.28, 0.88, k / Math.max(1, trapN - 1))
      const { p } = evalPath(pts, kt)
      const tFlex = kt * maxFlex
      const sideA = a + k * 2.1 + 0.7
      const outDir = safeNorm([Math.cos(sideA), 0.25, Math.sin(sideA)], UP)
      const stalkEnd = mad(p, outDir, H * 0.045)
      drawStemTube(m, [p, stalkEnd], {
        sides: 4, cap: 'none', radius: () => H * 0.0045, flexFn: () => tFlex, ph,
        paint: () => m.ink(pal.top, 0.82).glow(),
      })
      const orbR = H * rng.range(0.05, 0.074)
      drawGlassOrb(ctx, m, stalkEnd, outDir, orbR, pal.rim, k % 2 === 0 ? pal.glow : pal.glow2, {
        sides: segs(9, det, 6), bindFlex: tFlex, ph, stretch: 1.18, coreScale: 0.36, coreGlow: 0.85, outerGlow: 0.1,
      })
      const mouthP = mad(stalkEnd, outDir, orbR * 1.62)
      const sideAx = perp(outDir)
      for (const sgn of [-1, 1]) {
        const bDir = safeNorm(add(mul(outDir, 0.7), mul(sideAx, sgn * 0.7)), outDir)
        drawStemTube(m, [mouthP, mad(mouthP, bDir, orbR * 1.05)], {
          sides: 4, cap: 'point', radius: u => orbR * 0.075 * (1 - 0.7 * u), flexFn: () => tFlex, ph,
          paint: u => m.ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.35 + 0.45 * u) * lit, 0, 0.75)),
        })
      }
      const fDir = mul(outDir, -1)
      drawStemTube(m, [p, mad(p, steer(fDir, UP, 0.3), H * 0.11)], {
        sides: 4, cap: 'point', radius: u => H * 0.0065 * (1 - 0.72 * u), flexFn: () => tFlex, ph,
        paint: (u, ang, pt) => m.ink(texInk(ctx, pal.top, pt, u, 0.12), 0.75).glow(),
      })
    }
  }

  const scapeN = plan === 'cluster' ? 3 : rng.int(2, 3)
  for (let i = 0; i < scapeN; i++) {
    const a = (i / scapeN) * TAU + 0.5
    const sH = H * rng.range(0.86, 1.08)
    const ph = (i * 0.31) % 1
    const maxFlex = 0.34
    const pts = curve([
      [Math.cos(a) * H * 0.03, H * 0.02, Math.sin(a) * H * 0.03],
      [Math.cos(a) * H * 0.08, sH * 0.5, Math.sin(a) * H * 0.08],
      [Math.cos(a) * H * 0.14, sH, Math.sin(a) * H * 0.14],
    ], 8)
    drawStemTube(m, pts, {
      sides: 5, radius: t => H * mix(0.012, 0.0068, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.12), 0.8).glow(),
    })
    drawStarBloom(ctx, m, pts[pts.length - 1], safeNorm([Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4], UP), H * 0.11, 5, pal.disc, pal.throat, pal.glow2, {
      bindFlex: maxFlex, ph, cup: 0.35, width: 0.45,
    })
  }
}

/** 12. bmbutterwort — Fleshy star-rosette coated in jewel ruby sticky-dew droplets + spurred blooms (4 plans). */
function buildButterwort(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ star: 3, bowl: 2, colony: 2, spire: 2 }))
  const dewCol = [0.92, 0.1, 0.22]
  const dewGlow = [1.0, 0.2, 0.3]

  const rosettes = plan === 'colony'
    ? [
        { c: [0, 0, 0], sc: 0.9, leaves: 10, scapes: 2 },
        { c: [H * 0.48, 0, H * 0.18], sc: 0.56, leaves: 7, scapes: 1 },
        { c: [-H * 0.42, 0, H * 0.3], sc: 0.52, leaves: 7, scapes: 0 },
      ]
    : [{ c: [0, 0, 0], sc: 1.0, leaves: rng.int(11, 14), scapes: plan === 'spire' ? rng.int(4, 5) : rng.int(2, 3) }]

  for (let ri = 0; ri < rosettes.length; ri++) {
    const ros = rosettes[ri]
    const rosetteR = H * rng.range(0.72, 0.92) * ros.sc * (plan === 'spire' ? 0.8 : 1)
    drawMound(ctx, m, ros.c, rosetteR * 0.22, H * 0.11 * ros.sc, rosetteR * 0.22, {
      nu: 14, nv: 5, seed: rng.range(1, 20) + ri * 4, lobes: 5,
      paint: (u, v, p) => m.skin(0.4, 0.6, 0.15).ink(texInk(ctx, mixc(scaleC(pal.base, 0.75), pal.stem, 1 - v), p, 1 - v, 0.16), ctx.ground(p) * 0.75).glow(),
    })

    for (let i = 0; i < ros.leaves; i++) {
      const tier = i < 4 ? 1 : 0
      const a = i * GOLDEN + rng.range(-0.1, 0.1) + ri
      const lLen = rosetteR * (tier === 0 ? rng.range(0.82, 1.04) : rng.range(0.5, 0.68))
      const ph = (i * 0.13 + ri * 0.3) % 1
      const maxFlex = 0.08
      const bowlLift = plan === 'bowl' ? 2.1 : 1.0
      const pts = curve([
        [ros.c[0] + Math.cos(a) * rosetteR * 0.06, H * (tier === 0 ? 0.04 : 0.09) * ros.sc, ros.c[2] + Math.sin(a) * rosetteR * 0.06],
        [ros.c[0] + Math.cos(a) * lLen * 0.45, H * (tier === 0 ? 0.08 : 0.17) * bowlLift * ros.sc, ros.c[2] + Math.sin(a) * lLen * 0.45],
        [ros.c[0] + Math.cos(a) * lLen * 0.85, H * (tier === 0 ? 0.07 : 0.19) * bowlLift * ros.sc, ros.c[2] + Math.sin(a) * lLen * 0.85],
        [ros.c[0] + Math.cos(a) * lLen, H * (tier === 0 ? 0.11 : 0.24) * bowlLift * ros.sc, ros.c[2] + Math.sin(a) * lLen],
      ], segs(9, det, 6))
      const lW = lLen * rng.range(0.24, 0.32)
      drawRibbon(m, pts, {
        nu: 7, width: u => lW * Math.sin(Math.pow(u, 0.52) * Math.PI * 0.94),
        arch: -0.36, keel: 0.12, ruffle: 0.07, thin: true, flexFn: u => u * maxFlex, ph,
        paint: (u, v, t, p) => {
          const edge = Math.abs(u - 0.5) * 2
          const col = texInk(ctx, mixc(scaleC(pal.stem, 0.88), pal.top, 0.35 + 0.45 * t + 0.2 * edge), p, t, 0.15)
          m.skin(0.5, 0.85, 0.22).ink(col, ctx.ground(p) * (0.58 + 0.42 * t)).glow(pal.glow, clamp(0.14 * edge * edge * lit, 0, 0.16))
        },
      })
      const dewN = det > 0.4 ? 5 : 3
      for (let dIdx = 0; dIdx < dewN; dIdx++) {
        const dt = mix(0.26, 0.86, dIdx / Math.max(1, dewN - 1))
        const { p, d } = evalPath(pts, dt)
        const side = perp(d), sFrac = (dIdx % 2 === 0 ? 1 : -1) * 0.28
        const off = sFrac * lW * Math.sin(Math.pow(dt, 0.52) * Math.PI * 0.94)
        const dr = H * rng.range(0.024, 0.04) * ros.sc
        const beadBase = add(mad(p, side, off), mul(UP, -dr * 0.15))
        drawGlassOrb(ctx, m, beadBase, UP, dr, dewCol, dewGlow, {
          sides: 6, bindFlex: dt * maxFlex, ph, stretch: 1.15, coreScale: 0.38, coreGlow: 0.85, outerGlow: 0.12,
        })
      }
    }

    for (let i = 0; i < ros.scapes; i++) {
      const a = (i / Math.max(1, ros.scapes)) * TAU + rng.range(-0.3, 0.3) + ri
      const sH = H * (plan === 'spire' ? rng.range(0.72, 1.12) : rng.range(0.74, 1.02)) * ros.sc
      const ph = (i * 0.29 + ri * 0.2) % 1
      const maxFlex = 0.26
      const topP = [ros.c[0] + Math.cos(a) * rosetteR * 0.34, sH, ros.c[2] + Math.sin(a) * rosetteR * 0.34]
      const pts = curve([
        [ros.c[0] + Math.cos(a) * rosetteR * 0.05, H * 0.06 * ros.sc, ros.c[2] + Math.sin(a) * rosetteR * 0.05],
        [ros.c[0] + Math.cos(a) * rosetteR * 0.12, sH * 0.58, ros.c[2] + Math.sin(a) * rosetteR * 0.12],
        [topP[0], sH * 1.03, topP[2]],
        [topP[0] + Math.cos(a) * H * 0.06, sH * 0.94, topP[2] + Math.sin(a) * H * 0.06],
      ], segs(9, det, 6))
      drawStemTube(m, pts, {
        sides: 5, radius: t => H * mix(0.015, 0.0085, t) * ros.sc, flexFn: t => t * maxFlex, ph,
        paint: (t, ang, p) => m.skin(0.38, 0.58, 0.15).ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.12), ctx.ground(p) * 0.8).glow(),
      })
      const fPos = pts[pts.length - 1]
      const fDir = safeNorm([Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8], UP)
      drawStarBloom(ctx, m, fPos, fDir, H * 0.16 * ros.sc, 5, pal.disc, pal.throat, pal.glow2, {
        bindFlex: maxFlex, ph, cup: 0.3, width: 0.44,
      })
      drawStemTube(m, [fPos, mad(fPos, mul(fDir, -1), H * 0.1 * ros.sc)], {
        sides: 4, cap: 'point', radius: u => H * 0.013 * (1 - 0.8 * u) * ros.sc, flexFn: () => maxFlex, ph,
        paint: u => m.ink(mixc(pal.disc, pal.throat, u), 0.85).glow(pal.glow2, clamp(0.28 * u * lit, 0, 0.32)),
      })
    }
  }
}

/** 13. bmcorkscrew — Translucent spiralling corkscrew labyrinth-traps with glowing bristle gates (4 plans). */
function buildCorkscrew(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ grove: 3, fountain: 2, monolith: 2, tangle: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.26, H * 0.1, H * 0.26, {
    nu: 16, nv: 5, seed: rng.range(1, 20), lobes: 7, lobeAmp: 0.22,
    paint: (u, v, p) => m.skin(0.4, 0.45, 0.16).ink(texInk(ctx, mixc(scaleC(pal.base, 0.74), pal.top, 1 - v), p, 1 - v, 0.18), ctx.ground(p) * 0.72).glow(),
  })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const lPts = [[0, H * 0.05, 0], [Math.cos(a) * H * 0.22, H * 0.09, Math.sin(a) * H * 0.22], [Math.cos(a) * H * 0.36, H * 0.04, Math.sin(a) * H * 0.36]]
    drawRibbon(m, lPts, {
      nu: 5, width: u => H * 0.068 * Math.sin(u * Math.PI), arch: -0.22, keel: 0.1, thin: true, flexFn: () => 0,
      paint: (u, v, t, p) => m.skin(0.38, 0.48, 0.14).ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.15), ctx.ground(p) * (0.62 + 0.35 * t)).glow(),
    })
  }

  const trapN = plan === 'monolith' ? 4 : rng.int(5, 7)
  for (let i = 0; i < trapN; i++) {
    const isHero = plan === 'monolith' && i === 0
    const a = (i / trapN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.21) % 1
    const tH = H * (isHero ? 1.12 : plan === 'monolith' ? rng.range(0.48, 0.72) : rng.range(0.64, 1.02))
    const spread = H * (isHero ? 0.04 : plan === 'fountain' ? rng.range(0.32, 0.5) : rng.range(0.18, 0.34))
    const maxFlex = 0.28

    const utricleP = [Math.cos(a) * spread * 0.45, tH * 0.34, Math.sin(a) * spread * 0.45]
    const stalkPts = curve([[Math.cos(a) * H * 0.05, H * 0.04, Math.sin(a) * H * 0.05], [utricleP[0] * 0.5, tH * 0.18, utricleP[2] * 0.5], utricleP], 6)
    const uFlex = maxFlex * 0.34
    drawStemTube(m, stalkPts, {
      sides: 6, radius: t => H * mix(0.018, 0.024, t) * (isHero ? 1.35 : 1), flexFn: t => t * uFlex, ph,
      paint: (t, ang, p) => m.skin(0.42, 0.58, 0.2).ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.14), ctx.ground(p) * 0.78).glow(),
    })

    const uDir = safeNorm([Math.cos(a) * (plan === 'fountain' ? 0.55 : isHero ? 0.06 : 0.34), 0.92, Math.sin(a) * (plan === 'fountain' ? 0.55 : isHero ? 0.06 : 0.34)], UP)
    const uR = H * rng.range(0.056, 0.078) * (isHero ? 1.42 : 1)
    drawGlassOrb(ctx, m, utricleP, uDir, uR, pal.disc, pal.glow2, {
      sides: segs(10, det, 6), bindFlex: uFlex, ph, stretch: 1.35, coreScale: 0.38, coreGlow: 0.85, outerGlow: 0.1,
    })

    const neckP = mad(utricleP, uDir, uR * 1.42)
    const armLen = tH * 0.62
    const helR = H * rng.range(0.042, 0.062) * (isHero ? 1.38 : 1)
    const side1 = perp(uDir), side2 = cross(uDir, side1)
    const turns = plan === 'tangle' ? 3.4 : 2.6
    const nHel = segs(20, det, 12)
    for (const sgn of [-1, 1]) {
      const hPts = []
      for (let k = 0; k <= nHel; k++) {
        const u = k / nHel
        const ang = u * TAU * turns + (sgn > 0 ? 0 : Math.PI)
        const rr = helR * smooth(0, 0.22, u) * (1 - 0.32 * u)
        const along = mad(neckP, steer(uDir, UP, 0.32), armLen * u)
        hPts.push(add(along, add(mul(side1, Math.cos(ang) * rr), mul(side2, Math.sin(ang) * rr))))
      }
      drawRibbon(m, hPts, {
        nu: 4, width: u => H * 0.025 * (1 - 0.45 * u) * (isHero ? 1.25 : 1), arch: 0.35, twist: sgn * 3.2,
        thin: false, glass: true, flexFn: u => mix(uFlex, maxFlex, u), ph,
        paint: (u, v, t, p) => m.skin(0.68, 0.9, 0.55).ink(texInk(ctx, mixc(pal.stem, pal.rim, t), p, t, 0.14), 0.78).glow(pal.glow, clamp((0.1 + 0.32 * t * t) * lit, 0, 0.36)),
      })
      const gateN = det > 0.4 ? 5 : 3
      for (let g = 1; g <= gateN; g++) {
        const gt = g / (gateN + 0.5)
        const { p, d } = evalPath(hPts, gt)
        const inward = safeNorm(sub(mad(neckP, steer(uDir, UP, 0.32), armLen * gt), p), UP)
        const bDir = safeNorm(add(mul(inward, 0.75), mul(d, -0.65)), inward)
        drawTurned(m, frame(mad(p, bDir, -H * 0.008), bDir), H * 0.014, PROFILES.spine, {
          sides: 4, bindFlex: mix(uFlex, maxFlex, gt), ph,
          paint: v => m.skin(0.45, 0.85, 0.4).ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.45 + 0.4 * v) * lit, 0, 0.8)),
        })
      }
    }
  }
}

/** 14. bmharpoonsnare — Arching whip-stalks armed with glowing barbed harpoon-tendrils (4 plans). */
function buildHarpoonsnare(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ fountain: 3, caged: 2, sentinel: 2, sprawl: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.24, H * 0.18, H * 0.24, {
    nu: segs(20, det, 12), nv: 7, seed: rng.range(1, 25), lobes: 6, lobeAmp: 0.18, noiseAmp: 0.2,
    paint: (u, v, p) => {
      const h = clamp(p[1] / (H * 0.18), 0, 1)
      m.skin(0.2, 0.62, 0.24).ink(texInk(ctx, mixc(scaleC(pal.base, 0.68), pal.stem, h * 0.8), p, h, 0.2), ctx.ground(p) * (0.48 + 0.48 * h)).glow()
    },
  })
  biomeRoots(ctx, m, H, H * 0.075, 'buttress', [[0, 0, 0]])

  const whipN = plan === 'sentinel' ? 6 : rng.int(6, 8)
  for (let i = 0; i < whipN; i++) {
    const isSent = plan === 'sentinel' && i === 0
    const a = (i / whipN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const wH = H * (isSent ? 1.15 : plan === 'sprawl' ? rng.range(0.52, 0.72) : rng.range(0.72, 1.02))
    const reach = H * (isSent ? 0.22 : plan === 'sprawl' ? rng.range(0.54, 0.76) : plan === 'caged' ? rng.range(0.24, 0.36) : rng.range(0.36, 0.58))
    const maxFlex = 0.32
    const endR = plan === 'caged' ? reach * 0.38 : reach * 1.04
    const pts = curve([
      [Math.cos(a) * H * 0.08, H * 0.08, Math.sin(a) * H * 0.08],
      [Math.cos(a) * reach * 0.34, wH * 0.62, Math.sin(a) * reach * 0.34],
      [Math.cos(a) * reach * 0.85, wH * 1.02, Math.sin(a) * reach * 0.85],
      [Math.cos(a) * endR, wH * (plan === 'sprawl' ? 0.48 : 0.74), Math.sin(a) * endR],
    ], segs(13, det, 8))
    const r0 = H * rng.range(0.025, 0.035) * (isSent ? 1.25 : 1)
    drawStemTube(m, pts, {
      sides: 7, section: (ang, t) => 1 + 0.14 * Math.cos(ang * 3 + t * 5),
      radius: t => r0 * mix(1.25, 0.22, Math.pow(t, 0.75)),
      flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.22, 0.68, 0.28).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.top, t), p, t, 0.18), ctx.ground(p) * (0.55 + 0.45 * t)).glow(pal.glow, clamp(0.18 * t * t * lit, 0, 0.22)),
    })

    const { p: tipP, d: tipD } = evalPath(pts, 1)
    const side1 = perp(tipD), side2 = cross(tipD, side1)
    const spearL = H * (isSent ? 0.14 : 0.11)
    drawTurned(m, frame(mad(tipP, tipD, -spearL * 0.2), tipD), spearL * 0.28, [[0.35, 0], [0.95, 0.8], [0.6, 2.0], [0, 3.8]], {
      sides: 4, bindFlex: maxFlex, ph,
      paint: v => m.skin(0.4, 0.9, 0.55).ink(mixc(pal.disc, pal.tip, v), 0.9).glow(pal.glow2, clamp((0.35 + 0.52 * v) * lit, 0, 0.82)),
    })
    for (let k = 0; k < 3; k++) {
      const ba = (k / 3) * TAU
      const radDir = add(mul(side1, Math.cos(ba)), mul(side2, Math.sin(ba)))
      const barbDir = safeNorm(add(mul(radDir, 0.68), mul(tipD, -0.74)), tipD)
      const bStart = mad(tipP, tipD, spearL * 0.12)
      drawTurned(m, frame(mad(bStart, barbDir, -spearL * 0.06), barbDir), spearL * 0.2, PROFILES.spine, {
        sides: 4, bindFlex: maxFlex, ph,
        paint: v => m.skin(0.45, 0.95, 0.6).ink(pal.tip, 0.95).glow(pal.glow, clamp((0.4 + 0.45 * v) * lit, 0, 0.8)),
      })
    }

    const tendN = det > 0.4 ? 5 : 3
    for (let k = 0; k < tendN; k++) {
      const kt = mix(0.36, 0.88, k / Math.max(1, tendN - 1))
      const { p, d } = evalPath(pts, kt)
      const kFlex = kt * maxFlex
      const out = safeNorm([Math.cos(a) * (plan === 'caged' ? -0.5 : 1), -0.65, Math.sin(a) * (plan === 'caged' ? -0.5 : 1)], DOWN)
      const tLen = H * rng.range(0.16, 0.26)
      const tEnd = mad(p, out, tLen)
      const tMid = add(lerp(p, tEnd, 0.5), mul(perp(d), (k % 2 ? 1 : -1) * tLen * 0.16))
      drawStemTube(m, [p, tMid, tEnd], {
        sides: 4, cap: 'point', radius: u => H * mix(0.011, 0.004, u), flexFn: () => kFlex, ph,
        paint: (u, ang, pt) => m.skin(0.4, 0.78, 0.35).ink(texInk(ctx, mixc(pal.stem, pal.disc, u), pt, u, 0.12), 0.78).glow(pal.glow, clamp(0.42 * u * u * lit, 0, 0.46)),
      })
      const td = safeNorm(sub(tEnd, tMid), DOWN), ts = perp(td)
      for (const sgn of [-1, 1]) {
        const bd = safeNorm(add(mul(ts, sgn * 0.65), mul(td, -0.76)), td)
        drawTurned(m, frame(mad(lerp(tMid, tEnd, 0.72), bd, -H * 0.008), bd), H * 0.014, PROFILES.spine, {
          sides: 4, bindFlex: kFlex, ph,
          paint: v => m.ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.45 + 0.45 * v) * lit, 0, 0.82)),
        })
      }
    }
  }
}

/** 15. bmironjaw — Metallic iridescent split-jaw snap-traps bristling with glowing needle teeth (4 plans). */
function buildIronjaw(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ crown: 3, hydra: 2, rosette: 2, twin: 2 }))

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.13, { arms: 6, reach: H * 0.24, colA: scaleC(pal.base, 0.65), colB: pal.stem })

  const jawN = plan === 'twin' ? 4 : plan === 'rosette' ? 7 : rng.int(5, 7)
  for (let i = 0; i < jawN; i++) {
    const a = (i / jawN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.21) % 1
    const isHero = i === 0 || (plan === 'twin' && i === 1)
    const isYoung = plan === 'twin' && i >= 2
    const tall = plan === 'rosette' ? rng.range(0.32, 0.54) : plan === 'hydra' ? rng.range(0.75, 1.08) : isHero ? rng.range(0.95, 1.08) : rng.range(0.54, 0.88)
    const jH = H * tall
    const spread = H * (plan === 'rosette' ? rng.range(0.42, 0.66) : isHero && plan === 'crown' ? 0.08 : rng.range(0.24, 0.44))
    const maxFlex = 0.24
    const topP = [Math.cos(a) * spread, jH * 0.82, Math.sin(a) * spread]
    const pts = curve([
      [Math.cos(a) * H * 0.06, H * 0.04, Math.sin(a) * H * 0.06],
      [Math.cos(a) * spread * 0.55, jH * (plan === 'hydra' ? 0.62 : 0.46), Math.sin(a) * spread * 0.55],
      topP,
    ], segs(9, det, 5))

    drawRibbon(m, pts, {
      nu: 5, width: u => H * mix(0.056, 0.032, u) * (1 + 0.25 * Math.sin(u * Math.PI)),
      arch: -0.25, keel: 0.12, thin: true, flexFn: u => u * maxFlex, ph,
      paint: (u, v, t, p) => m.skin(0.16, 0.9, 0.8).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.top, t), p, t, 0.16), ctx.ground(p) * (0.58 + 0.4 * t)).glow(),
    })
    drawStemTube(m, pts, {
      sides: 6, radius: t => H * mix(0.024, 0.017, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.14, 0.9, 0.8).ink(texInk(ctx, mixc(scaleC(pal.base, 0.7), pal.stem, t), p, t, 0.14), ctx.ground(p) * 0.72).glow(),
    })

    const aimDir = safeNorm([Math.cos(a) * (isHero && plan === 'crown' ? 0.18 : 0.72), 0.72, Math.sin(a) * (isHero && plan === 'crown' ? 0.18 : 0.72)], UP)
    const headF = frame(topP, aimDir)
    const trapL = H * rng.range(0.22, 0.3) * (isHero ? 1.2 : isYoung ? 0.68 : 0.94)
    const openA = isYoung ? 0.22 : rng.range(0.5, 0.84)
    const toothN = det > 0.4 ? 9 : 6

    for (const sgn of [-1, 1]) {
      const lobeF = {
        o: topP,
        x: rotate(headF.x, headF.z, sgn * openA),
        y: rotate(headF.y, headF.z, sgn * openA),
        z: headF.z,
      }
      m.at(lobeF, trapL)
      surface(m, segs(10, det, 6), segs(7, det, 4), (u, v) => {
        const s = (u - 0.5) * 2
        const w = 0.62 * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.96)
        const cup = 0.25 * Math.sin(v * Math.PI) * (1 - s * s * 0.65)
        const rib = 0.036 * Math.sin(u * TAU * 6) * v
        return [sgn * (cup + rib), v * 1.06, s * w]
      }, {
        thin: true,
        paint: (u, v, p, n) => {
          m.root(p, UP, false).bind(maxFlex, ph).flex(0)
          const inner = dot(n, lobeF.x) * sgn < 0
          const outerC = texInk(ctx, mixc(scaleC(pal.base, 0.65), pal.top, 0.35 + 0.5 * v), p, v, 0.18)
          const innerC = mixc(pal.throat, pal.disc, v * 0.75)
          const nectarCenter = inner ? (1 - Math.abs(u - 0.5) * 2) * Math.sin(v * Math.PI) : 0
          m.skin(inner ? 0.38 : 0.14, 0.95, inner ? 0.32 : 0.88)
            .ink(inner ? innerC : outerC, 0.58 + 0.42 * v)
            .glow(pal.glow2, clamp(nectarCenter * 0.68 * lit, 0, 0.72))
        },
      })

      for (let t = 0; t < toothN; t++) {
        const u = mix(0.14, 0.86, t / Math.max(1, toothN - 1))
        const s = (u - 0.5) * 2, vRim = 0.92
        const wRim = 0.62 * Math.sin(Math.pow(vRim, 0.62) * Math.PI * 0.96)
        const rimWorld = add(lobeF.o, add(mul(lobeF.x, sgn * 0.1 * trapL), add(mul(lobeF.y, vRim * 1.06 * trapL), mul(lobeF.z, s * wRim * trapL))))
        const toothDir = safeNorm(add(mul(lobeF.y, 0.52), mul(lobeF.x, -sgn * 0.86)), lobeF.y)
        const toothL = trapL * (0.34 - 0.1 * Math.abs(s))
        drawTurned(m, frame(mad(rimWorld, toothDir, -toothL * 0.12), toothDir), toothL * 0.24, PROFILES.spine, {
          sides: 4, bindFlex: maxFlex, ph,
          paint: v => m.skin(0.32, 0.95, 0.65).ink(pal.tip, 0.92).glow(pal.glow, clamp((0.22 + 0.55 * v) * lit, 0, 0.7)),
        })
      }
    }
  }
}

// =================================================================================================
// DOMAIN 4: ANCIENT & EXOTIC FERNS (5 families)
// =================================================================================================

/** 16. bmstaghorn — HERO OVERHAUL! Velvet-furred forked elk-antler staghorn fern on gnarled mossy wood & veined papery shield-basket (4 plans). */
function buildStaghorn(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ epiphyte: 3, crown: 3, cascade: 2, twinBasket: 2 }))

  const barkDark = scaleC(pal.base, 0.48)
  const barkWarm = scaleC(mixc(pal.base, pal.throat, 0.45), 0.72)
  const shieldTan = mixc(scaleC(pal.base, 0.78), [0.46, 0.36, 0.22], 0.52)
  const shieldEdge = mixc(pal.stem, [0.58, 0.52, 0.34], 0.42)
  const frondDark = scaleC(mixc(pal.base, pal.stem, 0.58), 0.78)
  const frondVelvet = mixc(pal.stem, pal.top, 0.68)
  const frondSilver = mixc(pal.top, pal.rim, 0.36)
  const sporeRusset = mixc(pal.throat, [0.58, 0.26, 0.1], 0.55)

  /** Build one complete staghorn shield-basket + gracefully arching multi-forked elk-antler crown at `hub`. */
  const drawBasketCrown = (hub, scaleK, frondCount, cascadeMode, baseFlex, phOff) => {
    const bR = H * 0.155 * scaleK

    // Sculpted dark mossy root-ball heart tucked inside the shield basket (zero green pancake!)
    drawTurned(m, frame([hub[0], hub[1] - bR * 0.55, hub[2]], UP), bR, [[0.45, 0], [0.92, 0.45], [0.88, 0.92], [0.4, 1.15], [0, 1.2]], {
      sides: segs(14, det, 9), bindFlex: baseFlex, ph: phOff,
      paint: (v, a, p) => m.skin(0.3, 0.22, 0.05).ink(texInk(ctx, mixc(barkDark, frondDark, v * 0.6), p, v, 0.24), ctx.ground(p) * (0.42 + 0.45 * v)).glow(),
    })

    // Sleek overlapping curved papery kidney-shaped SHIELD FRONDS hugging the basket tightly!
    const shieldN = rng.int(5, 7)
    for (let i = 0; i < shieldN; i++) {
      const a = (i / shieldN) * TAU + rng.range(-0.16, 0.16) + phOff * 4
      const layer = i % 2
      const sScale = bR * rng.range(1.18, 1.44) * (layer === 0 ? 1.04 : 0.88)
      const sf = spin(frame([hub[0] + Math.cos(a) * bR * 0.14, hub[1] + (layer ? bR * 0.12 : -bR * 0.08), hub[2] + Math.sin(a) * bR * 0.14], UP), a)
      const nu = segs(14, det, 9), nv = segs(10, det, 6)
      m.at(sf, sScale)
      surface(m, nu, nv, (u, v) => {
        const s = (u - 0.5) * 2
        const wrapA = s * 1.16
        const crownLobe = 1 + 0.2 * Math.sin(u * Math.PI * 3.0) * smooth(0.45, 1, v)
        const rad = (0.46 + 0.34 * Math.sin(v * Math.PI * 0.72) + 0.14 * v * v) * (1 - 0.08 * s * s)
        const y = (v - 0.3) * 1.12 * crownLobe - 0.18 * s * s * (1 - v * 0.4)
        const veinRidge = 0.022 * Math.pow(Math.abs(Math.sin(s * 9 + v * 5)), 3) * smooth(0.15, 0.95, v)
        const x = Math.cos(wrapA) * (rad + veinRidge)
        const z = Math.sin(wrapA) * (rad + veinRidge)
        return [x, y, z]
      }, {
        thin: true,
        paint: (u, v, pt) => {
          m.root(pt, UP, false).bind(baseFlex, phOff).flex(0)
          const s = (u - 0.5) * 2
          const vein = Math.pow(Math.abs(Math.sin(s * 9 + v * 5)), 5)
          const baseC = layer === 0 ? mixc(shieldTan, shieldEdge, v * 0.82) : mixc(shieldEdge, frondVelvet, v * 0.55)
          const col = texInk(ctx, mixc(baseC, barkWarm, vein * 0.35), pt, v, 0.22)
          m.skin(0.36, 0.26, 0.06).ink(col, ctx.ground(pt) * (0.44 + 0.52 * v) * (0.85 + 0.15 * (1 - vein))).glow()
        },
      })
    }

    // Sweeping colossal gracefully curved 3x-forked velvet elk-antler FERTILE FRONDS!
    const drawAntler = (start, dir, bLen, w0, depth, maxDepth, flex0, ph, curvePlane) => {
      const flexSpan = depth === 0 ? 0.12 : depth === 1 ? 0.1 : 0.09
      const flex1 = flex0 + flexSpan
      const nPts = segs(depth === 0 ? 12 : 9, det, 6)
      const pts = []
      let p = start, d = safeNorm(dir, UP)
      // Arch boldly upward from the basket, then cascade outward & gracefully droop at antler tips!
      const droopRate = cascadeMode ? (depth === 0 ? 0.28 : 0.78) : (depth === 0 ? 0.1 : depth === 1 ? 0.36 : 0.68)
      const outHoriz = safeNorm([d[0], 0, d[2]], [1, 0, 0])
      const goal = safeNorm(add(mul(outHoriz, 0.76), mul(DOWN, cascadeMode ? 0.9 : depth >= 2 ? 0.62 : 0.06)), DOWN)
      for (let k = 0; k <= nPts; k++) {
        pts.push(p)
        p = mad(p, d, bLen / nPts)
        d = safeNorm(steer(d, goal, droopRate / nPts), goal)
      }
      const end = pts[pts.length - 1]
      const endDir = safeNorm(sub(end, pts[pts.length - 2]), d)

      drawRibbon(m, pts, {
        nu: segs(8, det, 5),
        width: u => {
          if (depth >= maxDepth) {
            return w0 * Math.pow(Math.sin(Math.min(0.995, 0.26 + u * 0.74) * Math.PI), 0.52)
          }
          return w0 * (0.74 + 0.46 * smooth(0.32, 1, u))
        },
        arch: 0.22,
        keel: 0.24,
        ruffle: 0.07,
        ruffleFreq: 3.5,
        thin: true,
        flexFn: u => mix(flex0, flex1, u),
        ph,
        paint: (u, v, t, pt, n) => {
          const edge = Math.abs(u - 0.5) * 2
          const midRib = 1 - smooth(0, 0.22, edge)
          const isUnderside = n[1] < -0.15
          const sporePatch = depth >= maxDepth ? smooth(0.48, 0.92, t) * (1 - edge * 0.4) : 0
          let baseCol = mixc(frondDark, frondVelvet, 0.3 + 0.55 * (depth / Math.max(1, maxDepth)) + 0.15 * t)
          baseCol = mixc(baseCol, frondSilver, midRib * 0.35 + (1 - edge) * 0.12)
          if (isUnderside) baseCol = scaleC(baseCol, 0.74)
          if (sporePatch > 0.05) baseCol = mixc(baseCol, sporeRusset, sporePatch * (isUnderside ? 0.92 : 0.42))
          const col = texInk(ctx, baseCol, pt, t, 0.18)
          const gAmt = sporePatch > 0.25 ? sporePatch * 0.24 * lit : 0
          m.skin(0.46, 0.24, 0.14).ink(col, ctx.ground(pt) * (0.58 + 0.42 * (0.4 + 0.6 * t))).glow(pal.glow2, clamp(gAmt, 0, 0.26))
        },
      })

      if (depth < maxDepth) {
        drawStemTube(m, pts, {
          sides: 4, cap: 'none',
          radius: u => w0 * mix(0.18, 0.09, u),
          flexFn: u => mix(flex0, flex1, u), ph,
          paint: (u, a, pt) => m.skin(0.32, 0.25, 0.08).ink(texInk(ctx, frondDark, pt, u, 0.12), 0.72).glow(),
        })
      }

      if (depth >= maxDepth) return
      const side = safeNorm(cross(endDir, UP), perp(endDir))
      const spreadA = rng.range(0.36, 0.54)
      for (const sgn of [-1, 1]) {
        const cDir = safeNorm(add(mul(endDir, Math.cos(spreadA)), mul(side, sgn * Math.sin(spreadA))), endDir)
        drawAntler(end, cDir, bLen * rng.range(0.76, 0.88), w0 * 0.74, depth + 1, maxDepth, flex1, ph, curvePlane)
      }
    }

    for (let i = 0; i < frondCount; i++) {
      const a = (i / frondCount) * TAU + rng.range(-0.2, 0.2) + phOff * 3
      const ph = (i * 0.19 + phOff) % 1
      const baseP = [hub[0] + Math.cos(a) * bR * 0.24, hub[1] + bR * 0.28, hub[2] + Math.sin(a) * bR * 0.24]
      const elev = cascadeMode ? rng.range(0.68, 1.02) : rng.range(1.15, 1.65)
      const dir = safeNorm([Math.cos(a) * rng.range(0.38, 0.68), elev, Math.sin(a) * rng.range(0.38, 0.68)], UP)
      const segL = H * (cascadeMode ? rng.range(0.46, 0.6) : rng.range(0.4, 0.52)) * scaleK
      drawAntler(baseP, dir, segL, H * rng.range(0.064, 0.088) * scaleK, 0, 2, baseFlex + 0.04, ph, a)
    }
  }

  // Mount the staghorn on a gnarled mossy woody snag / forked epiphyte trunk (NEVER a flat green pancake!)
  if (plan === 'epiphyte' || plan === 'cascade') {
    const leanA = rng.range(0, TAU)
    const snagH = H * (plan === 'cascade' ? 0.58 : 0.44)
    const snagPts = curve([
      [-Math.cos(leanA) * H * 0.14, 0, -Math.sin(leanA) * H * 0.14],
      [0, snagH * 0.52, 0],
      [Math.cos(leanA) * H * 0.12, snagH, Math.sin(leanA) * H * 0.12],
      [Math.cos(leanA) * H * 0.22, snagH * 1.16, Math.sin(leanA) * H * 0.22],
    ], 10)
    const snagR = H * 0.1
    drawStemTube(m, snagPts, {
      sides: 10, cap: 'round',
      section: (a, t) => 1 + 0.15 * Math.sin(a * 5 + t * 8),
      radius: t => snagR * mix(1.25, 0.48, t),
      flexFn: t => t * 0.05, ph: 0,
      paint: (t, a, p) => {
        const bark = 0.72 + 0.28 * Math.sin(a * 6 + t * 14)
        m.skin(0.18, 0.22, 0.04).ink(texInk(ctx, mixc(barkDark, barkWarm, t * 0.75), p, t, 0.24), ctx.ground(p) * (0.45 + 0.45 * bark)).glow()
      },
    })
    biomeRoots(ctx, m, H, snagR * 1.15, 'buttress', [[-Math.cos(leanA) * H * 0.14, 0, -Math.sin(leanA) * H * 0.14]])
    const mountP = evalPath(snagPts, 0.78).p
    drawBasketCrown(mountP, 1.0, rng.int(5, 7), plan === 'cascade', 0.04, 0)
  } else if (plan === 'twinBasket') {
    const a = rng.range(0, TAU)
    const trunkPts = curve([[0, 0, 0], [0, H * 0.22, 0], [Math.cos(a) * H * 0.18, H * 0.44, Math.sin(a) * H * 0.18]], 8)
    const sidePts = curve([[0, H * 0.18, 0], [-Math.cos(a) * H * 0.22, H * 0.3, -Math.sin(a) * H * 0.22]], 6)
    const r0 = H * 0.09
    const pBark = (t, ang, p) => m.skin(0.18, 0.22, 0.04).ink(texInk(ctx, mixc(barkDark, barkWarm, t * 0.7), p, t, 0.22), ctx.ground(p) * 0.75).glow()
    drawStemTube(m, trunkPts, { sides: 9, radius: t => r0 * mix(1.25, 0.55, t), flexFn: t => t * 0.05, ph: 0, paint: pBark })
    drawStemTube(m, sidePts, { sides: 7, radius: t => r0 * mix(0.75, 0.45, t), flexFn: t => mix(0.02, 0.05, t), ph: 0, paint: pBark })
    biomeRoots(ctx, m, H, r0 * 1.1, 'sprawl', [[0, 0, 0]])
    drawBasketCrown(trunkPts[trunkPts.length - 1], 0.88, 5, false, 0.05, 0)
    drawBasketCrown(sidePts[sidePts.length - 1], 0.68, 4, true, 0.05, 0.35)
  } else {
    // 'crown': gnarly buttress root-knot lifting a wide royal staghorn chandelier!
    const stumpPts = [[0, 0, 0], [0, H * 0.16, 0], [0, H * 0.32, 0]]
    drawStemTube(m, stumpPts, {
      sides: 12, section: (a, t) => 1 + 0.14 * Math.sin(a * 6 + t * 5),
      radius: t => H * mix(0.15, 0.11, t), flexFn: () => 0.02, ph: 0,
      paint: (t, a, p) => m.skin(0.2, 0.22, 0.04).ink(texInk(ctx, mixc(barkDark, barkWarm, t * 0.7), p, t, 0.24), ctx.ground(p) * (0.48 + 0.4 * t)).glow(),
    })
    biomeRoots(ctx, m, H, H * 0.12, 'buttress', [[0, 0, 0]])
    drawBasketCrown([0, H * 0.32, 0], 1.04, rng.int(6, 7), false, 0.02, 0)
  }
}

/** 17. bmwhiskfern — Geometric golden-tipped forked dichotomous whisk-fern starburst (4 plans). */
function buildWhiskfern(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ starburst: 3, broom: 2, sprawl: 2, tuft: 2 }))

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.11, { arms: 6, reach: H * 0.18 })

  const maxDepth = 3
  const stemN = plan === 'tuft' ? 6 : plan === 'broom' ? 5 : rng.int(4, 5)

  const fork = (origin, dir, segL, rad, depth, flex0, ph, rotBasis) => {
    const flex1 = flex0 + 0.085
    const end = mad(origin, dir, segL), mid = lerp(origin, end, 0.5)
    drawStemTube(m, [origin, mid, end], {
      sides: 6, section: a => 1 + 0.24 * Math.cos(a * 3), cap: depth >= maxDepth ? 'point' : 'none',
      radius: t => rad * mix(1.05, depth >= maxDepth ? 0.28 : 0.82, t),
      flexFn: t => mix(flex0, flex1, t), ph,
      paint: (t, a, p) => {
        const flute = 0.76 + 0.24 * Math.cos(a * 3)
        m.skin(0.32, 0.6, 0.18).ink(texInk(ctx, mixc(pal.stem, pal.top, (depth + t) / (maxDepth + 1)), p, depth / maxDepth, 0.14), ctx.ground(p) * (0.62 + 0.38 * flute)).glow()
      },
    })

    if (depth >= 1) {
      const beadPos = lerp(origin, end, 0.68), bFlex = mix(flex0, flex1, 0.68)
      const side = perp(dir), bOut = mad(beadPos, side, rad * 0.82)
      const bR = H * rng.range(0.02, 0.028) * (1.15 - 0.15 * depth)
      for (let k = 0; k < 3; k++) {
        const ka = (k / 3) * TAU
        const off = add(mul(side, Math.cos(ka) * bR * 0.42), mul(cross(dir, side), Math.sin(ka) * bR * 0.42))
        drawTurned(m, frame(mad(add(bOut, off), side, -bR * 0.2), side), bR * 0.72, PROFILES.ball, {
          sides: 6, bindFlex: bFlex, ph,
          paint: v => m.skin(0.5, 0.85, 0.3).ink(mixc(pal.disc, pal.tip, v), 0.92).glow(pal.glow2, clamp((0.35 + 0.48 * v) * lit, 0, 0.78)),
        })
      }
    }

    if (depth >= maxDepth) {
      drawTurned(m, frame(mad(end, dir, -rad * 0.2), dir), rad * 1.15, PROFILES.drop, {
        sides: 5, bindFlex: flex1, ph,
        paint: v => m.skin(0.45, 0.82, 0.3).ink(pal.tip, 0.95).glow(pal.glow2, clamp((0.38 + 0.42 * v) * lit, 0, 0.74)),
      })
      return
    }

    const forkPlane = depth % 2 === 0 ? rotBasis : safeNorm(cross(dir, rotBasis), rotBasis)
    const spreadA = plan === 'broom' ? rng.range(0.18, 0.28) : plan === 'sprawl' ? rng.range(0.44, 0.6) : rng.range(0.32, 0.46)
    for (const sgn of [-1, 1]) {
      const cDir = safeNorm(add(mul(dir, Math.cos(spreadA)), mul(forkPlane, sgn * Math.sin(spreadA))), UP)
      const steerGoal = plan === 'sprawl' && depth >= 2 ? DOWN : UP
      const steerAmt = plan === 'broom' ? 0.34 : 0.16
      fork(end, steer(cDir, steerGoal, steerAmt), segL * rng.range(0.76, 0.88), rad * 0.76, depth + 1, flex1, ph, forkPlane)
    }
  }

  for (let i = 0; i < stemN; i++) {
    const a = (i / stemN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.17) % 1
    const baseOff = plan === 'tuft' ? H * rng.range(0.08, 0.18) : H * 0.05
    const baseP = [Math.cos(a) * baseOff, H * 0.04, Math.sin(a) * baseOff]
    const tilt = plan === 'broom' ? 0.12 : plan === 'sprawl' ? 0.56 : rng.range(0.18, 0.42)
    const dir = safeNorm([Math.cos(a) * tilt, 1.0, Math.sin(a) * tilt], UP)
    const basis = safeNorm([-Math.sin(a), 0, Math.cos(a)], [1, 0, 0])
    fork(baseP, dir, H * (plan === 'broom' ? rng.range(0.32, 0.4) : rng.range(0.26, 0.34)), H * rng.range(0.021, 0.029), 0, 0, ph, basis)
  }
}

/** 18. bmfilmyfern — Single-cell-thick iridescent glass-vein filmy lace fern (4 plans). */
function buildFilmyfern(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ arch: 3, fan: 2, cascade: 2, colony: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * (plan === 'cascade' ? 0.28 : 0.18), H * (plan === 'cascade' ? 0.24 : 0.08), H * (plan === 'cascade' ? 0.26 : 0.18), {
    nu: 16, nv: 6, seed: rng.range(1, 20), lobes: 5, noiseAmp: 0.22,
    paint: (u, v, p) => m.skin(0.28, 0.35, 0.1).ink(texInk(ctx, mixc(scaleC(pal.base, 0.65), pal.stem, 1 - v), p, 1 - v, 0.22), ctx.ground(p) * (0.48 + 0.45 * (1 - v))).glow(),
  })

  const frondN = plan === 'colony' ? 8 : rng.int(5, 7)
  for (let i = 0; i < frondN; i++) {
    const a = (i / frondN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const fH = H * (plan === 'fan' ? rng.range(0.78, 1.08) : rng.range(0.62, 1.0))
    const reach = H * (plan === 'fan' ? rng.range(0.18, 0.3) : plan === 'cascade' ? rng.range(0.46, 0.68) : rng.range(0.36, 0.54))
    const maxFlex = 0.36
    const yStart = plan === 'cascade' ? H * 0.2 : H * 0.03
    const pts = curve([
      [Math.cos(a) * H * 0.04, yStart, Math.sin(a) * H * 0.04],
      [Math.cos(a) * reach * 0.26, yStart + fH * 0.52, Math.sin(a) * reach * 0.26],
      [Math.cos(a) * reach * 0.68, yStart + fH * (plan === 'cascade' ? 0.72 : 0.92), Math.sin(a) * reach * 0.68],
      [Math.cos(a) * reach * 1.04, yStart + fH * (plan === 'cascade' ? 0.26 : 0.72), Math.sin(a) * reach * 1.04],
    ], segs(14, det, 8))

    drawStemTube(m, pts, {
      sides: 5, cap: 'point', radius: t => H * mix(0.011, 0.0036, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.35, 0.8, 0.45).ink(texInk(ctx, mixc(scaleC(pal.base, 0.7), pal.top, t), p, t, 0.12), 0.8).glow(pal.glow, clamp(0.32 * t * lit, 0, 0.36)),
    })

    const pinnaePairs = segs(10, det, 6)
    for (let k = 0; k < pinnaePairs; k++) {
      const pt = mix(0.2, 0.94, k / Math.max(1, pinnaePairs - 1))
      const { p, d } = evalPath(pts, pt)
      const pFlex = pt * maxFlex
      const side = safeNorm(cross(d, UP), perp(d))
      const env = Math.sin(Math.pow(clamp((pt - 0.14) / 0.88, 0.05, 0.98), 0.65) * Math.PI)
      const pLen = H * rng.range(0.16, 0.24) * env
      if (pLen < H * 0.03) continue
      for (const sgn of [-1, 1]) {
        const pDir = safeNorm(add(mul(side, sgn * 0.86), mul(d, 0.5)), side)
        const pPts = [p, mad(p, pDir, pLen * 0.52), mad(p, steer(pDir, DOWN, 0.14), pLen)]
        drawRibbon(m, pPts, {
          nu: 5, width: u => pLen * 0.28 * Math.sin(u * Math.PI) * (1 + 0.36 * Math.sin(u * 18)),
          ruffle: 0.28, ruffleFreq: 4, thin: false, glass: true, flexFn: () => pFlex, ph,
          paint: (u, v, t, qp) => {
            const vein = 1 - Math.abs(u - 0.5) * 2
            const col = texInk(ctx, mixc(pal.stem, pal.rim, 0.3 + 0.65 * t), qp, t, 0.12)
            m.skin(0.76, 0.9, 0.85).ink(col, 0.78).glow(vein > 0.62 ? pal.glow2 : pal.glow, clamp((0.08 + 0.42 * vein * vein) * lit, 0, 0.48))
          },
        })
        drawStemTube(m, [p, pPts[2]], {
          sides: 4, cap: 'point', radius: u => H * 0.0038 * (1 - 0.65 * u), flexFn: () => pFlex, ph,
          paint: u => m.ink(pal.rim, 0.92).glow(pal.glow, clamp((0.3 + 0.45 * u) * lit, 0, 0.68)),
        })
      }
    }
  }
}

/** 19. bmscaletree — Ancient Carboniferous diamond-armoured giant clubmoss tower (4 plans). */
function buildScaletree(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ tower: 3, twinCrown: 2, ancient: 2, sapling: 2 }))
  const trunkH = H * (plan === 'twinCrown' ? rng.range(0.42, 0.52) : plan === 'sapling' ? rng.range(0.7, 0.8) : rng.range(0.58, 0.68))
  const baseR = H * (plan === 'ancient' ? rng.range(0.115, 0.145) : plan === 'sapling' ? rng.range(0.068, 0.086) : rng.range(0.086, 0.112))
  const topR = baseR * 0.48
  const maxTrunkFlex = 0.22

  // Stigmaria dichotomous prop-roots gripping the swamp floor
  const rootN = plan === 'ancient' ? 6 : 4
  for (let i = 0; i < rootN; i++) {
    const a = (i / rootN) * TAU + rng.range(-0.2, 0.2)
    const rLen = H * (plan === 'ancient' ? rng.range(0.3, 0.42) : rng.range(0.24, 0.34))
    const rPts = curve([
      [Math.cos(a) * baseR * 0.45, H * 0.09, Math.sin(a) * baseR * 0.45],
      [Math.cos(a) * rLen * 0.55, H * 0.04, Math.sin(a) * rLen * 0.55],
      [Math.cos(a) * rLen, 0, Math.sin(a) * rLen],
    ], 6)
    drawStemTube(m, rPts, {
      sides: 7, radius: t => baseR * mix(0.58, 0.16, t), flexFn: () => 0,
      paint: (t, ang, p) => m.skin(0.2, 0.32, 0.06).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.stem, 1 - t), p, t, 0.2), ctx.ground(p) * 0.72).glow(),
    })
  }

  // Tall columnar Carboniferous trunk with crisp helical diamond leaf-cushion armour!
  const tPts = []
  const tN = segs(20, det, 12)
  const leanX = rng.range(-0.05, 0.05) * H, leanZ = rng.range(-0.05, 0.05) * H
  for (let k = 0; k <= tN; k++) {
    const u = k / tN
    tPts.push([leanX * u * u, trunkH * u, leanZ * u * u])
  }
  const diaFreqA = 10, diaFreqT = 18
  drawStemTube(m, tPts, {
    sides: segs(20, det, 12), cap: 'none',
    section: (a, t) => {
      const d1 = Math.abs(Math.sin(a * diaFreqA * 0.5 + t * TAU * diaFreqT * 0.5))
      const d2 = Math.abs(Math.sin(a * diaFreqA * 0.5 - t * TAU * diaFreqT * 0.5))
      return 1 + 0.1 * (d1 * d2)
    },
    radius: t => mix(baseR, topR, Math.pow(t, 0.72)) * (1 + 0.36 * Math.pow(1 - t, 5)),
    flexFn: t => t * maxTrunkFlex,
    paint: (t, a, p) => {
      const d1 = Math.abs(Math.sin(a * diaFreqA * 0.5 + t * TAU * diaFreqT * 0.5))
      const d2 = Math.abs(Math.sin(a * diaFreqA * 0.5 - t * TAU * diaFreqT * 0.5))
      const cushion = d1 * d2
      const seam = 1 - smooth(0.06, 0.32, cushion)
      const col = texInk(ctx, mixc(scaleC(pal.base, 0.68), mixc(pal.stem, pal.top, cushion * 0.65), 0.25 + 0.75 * t), p, t, 0.18)
      m.skin(0.2, 0.42, 0.14).ink(col, ctx.ground(p) * (0.48 + 0.5 * cushion)).glow(pal.glow, clamp(0.22 * seam * t * lit, 0, 0.24))
    },
  })

  const crownTop = tPts[tPts.length - 1]
  const crownDepth = plan === 'twinCrown' ? 3 : 2
  const crownFork = (origin, dir, bLen, rad, depth, flex0, ph, rotBasis) => {
    const flex1 = flex0 + 0.08
    const end = mad(origin, dir, bLen), mid = lerp(origin, end, 0.5)
    drawStemTube(m, [origin, mid, end], {
      sides: 6, cap: 'round', radius: t => rad * mix(1.0, 0.72, t), flexFn: t => mix(flex0, flex1, t), ph,
      paint: (t, a, p) => m.skin(0.26, 0.4, 0.12).ink(texInk(ctx, mixc(pal.base, pal.stem, 0.4 + 0.5 * t), p, t, 0.16), 0.72).glow(),
    })

    if (depth >= crownDepth) {
      const tuftN = segs(14, det, 8), f = frame(end, dir)
      for (let k = 0; k < tuftN; k++) {
        const ka = k * GOLDEN, ringT = k / tuftN
        const base = mad(origin, dir, bLen * (0.42 + 0.58 * ringT))
        const nDir = safeNorm(add(mul(dir, 0.55), add(mul(f.x, Math.cos(ka) * 0.84), mul(f.z, Math.sin(ka) * 0.84))), dir)
        const nLen = H * rng.range(0.085, 0.13)
        drawStemTube(m, [base, mad(base, nDir, nLen)], {
          sides: 4, cap: 'point', radius: u => H * 0.008 * (1 - 0.75 * u), flexFn: () => mix(flex0, flex1, 0.42 + 0.58 * ringT), ph,
          paint: (u, a, pt) => m.skin(0.42, 0.46, 0.16).ink(texInk(ctx, mixc(pal.stem, pal.top, u), pt, u, 0.14), 0.72 + 0.25 * u).glow(),
        })
      }
      const coneL = H * rng.range(0.11, 0.16), coneP = mad(end, DOWN, coneL)
      drawStemTube(m, [end, lerp(end, coneP, 0.5), coneP], {
        sides: 6, cap: 'point', section: (a, t) => 1 + 0.18 * Math.sin(a * 6 + t * 24),
        radius: u => H * 0.022 * Math.sin(Math.pow(u, 0.6) * Math.PI * 0.95),
        flexFn: () => flex1, ph,
        paint: (u, a, pt) => m.skin(0.42, 0.68, 0.28).ink(texInk(ctx, mixc(pal.disc, pal.tip, u), pt, u, 0.12), 0.85).glow(pal.glow2, clamp((0.3 + 0.48 * u) * lit, 0, 0.72)),
      })
      return
    }

    const ax = depth % 2 === 0 ? rotBasis : safeNorm(cross(dir, rotBasis), rotBasis)
    const spreadA = plan === 'ancient' ? 0.68 : depth === 0 ? 0.56 : 0.46
    for (const sgn of [-1, 1]) {
      const cDir = safeNorm(add(mul(dir, Math.cos(spreadA)), mul(ax, sgn * Math.sin(spreadA))), UP)
      crownFork(end, steer(cDir, UP, plan === 'ancient' ? 0.12 : 0.28), bLen * 0.76, rad * 0.72, depth + 1, flex1, ph, ax)
    }
  }

  const initA = rng.range(0, TAU), basis = [Math.cos(initA), 0, Math.sin(initA)]
  const bLen0 = H * (plan === 'twinCrown' ? 0.16 : plan === 'ancient' ? 0.22 : 0.18)
  for (const sgn of [-1, 1]) {
    const d0 = safeNorm(add(mul(UP, 0.82), mul(basis, sgn * 0.58)), UP)
    crownFork(crownTop, d0, bLen0, topR * 0.82, 0, maxTrunkFlex, sgn > 0 ? 0.1 : 0.6, safeNorm([-basis[2], 0, basis[0]], [1, 0, 0]))
  }
}

/** 20. bmadderstongue — Glossy shield-blade thrusting a glowing beaded spore-spike spear (4 plans). */
function buildAdderstongue(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ clump: 3, solitary: 2, ring: 2, twin: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.18, H * 0.07, H * 0.18, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v, p) => m.skin(0.32, 0.45, 0.12).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.stem, 1 - v), p, 1 - v, 0.18), ctx.ground(p) * 0.7).glow(),
  })

  const unitN = plan === 'solitary' ? 1 : plan === 'twin' ? 2 : plan === 'ring' ? 6 : rng.int(4, 5)
  for (let i = 0; i < unitN; i++) {
    const a = (i / unitN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.21) % 1
    const sc = plan === 'solitary' ? 1.15 : i === 0 ? 1.04 : rng.range(0.72, 0.96)
    const uH = H * sc
    const footR = plan === 'solitary' ? 0 : i === 0 && plan === 'clump' ? H * 0.02 : H * rng.range(0.08, 0.16)
    const foot = [Math.cos(a) * footR, H * 0.03, Math.sin(a) * footR]
    const sheathTop = [foot[0] + Math.cos(a) * H * 0.03, uH * 0.26, foot[2] + Math.sin(a) * H * 0.03]
    const maxFlex = 0.26, sheathFlex = maxFlex * 0.26

    drawStemTube(m, [foot, sheathTop], {
      sides: 6, cap: 'none', radius: t => H * mix(0.024, 0.018, t) * sc, flexFn: t => t * sheathFlex, ph,
      paint: (t, ang, p) => m.skin(0.34, 0.7, 0.18).ink(texInk(ctx, mixc(pal.base, pal.stem, t), p, t, 0.14), ctx.ground(p) * 0.78).glow(),
    })

    const bLen = uH * (plan === 'solitary' ? 0.64 : rng.range(0.46, 0.58))
    const bPts = curve([
      sheathTop,
      [sheathTop[0] + Math.cos(a) * bLen * 0.38, sheathTop[1] + bLen * 0.44, sheathTop[2] + Math.sin(a) * bLen * 0.38],
      [sheathTop[0] + Math.cos(a) * bLen * 0.85, sheathTop[1] + bLen * 0.56, sheathTop[2] + Math.sin(a) * bLen * 0.85],
      [sheathTop[0] + Math.cos(a) * bLen * 1.12, sheathTop[1] + bLen * 0.34, sheathTop[2] + Math.sin(a) * bLen * 1.12],
    ], segs(10, det, 6))
    const bW = bLen * (plan === 'solitary' ? 0.48 : rng.range(0.32, 0.42))
    drawRibbon(m, bPts, {
      nu: 7, width: u => bW * Math.sin(Math.pow(u, 0.56) * Math.PI * 0.96),
      arch: -0.34, keel: 0.16, thin: true, flexFn: u => mix(sheathFlex, maxFlex * 0.72, u), ph,
      paint: (u, v, t, p) => {
        const mid = 1 - Math.abs(u - 0.5) * 2
        const col = texInk(ctx, mixc(scaleC(pal.stem, 0.85), pal.top, 0.3 + 0.55 * t + 0.15 * mid), p, t, 0.16)
        m.skin(0.4, 0.88, 0.25).ink(col, ctx.ground(p) * (0.58 + 0.42 * t)).glow()
      },
    })

    const spearTilt = plan === 'ring' ? H * 0.16 : H * 0.05
    const spearTop = [sheathTop[0] + Math.cos(a) * spearTilt, uH, sheathTop[2] + Math.sin(a) * spearTilt]
    const spPts = curve([sheathTop, lerp(sheathTop, spearTop, 0.5), spearTop], segs(10, det, 7))
    drawStemTube(m, spPts, {
      sides: 5, cap: 'point', radius: t => H * mix(0.015, 0.005, t) * sc, flexFn: t => mix(sheathFlex, maxFlex, t), ph,
      paint: (t, ang, p) => m.skin(0.38, 0.72, 0.25).ink(texInk(ctx, mixc(pal.top, pal.disc, t), p, t, 0.12), 0.78 + 0.22 * t).glow(pal.glow2, clamp(0.24 * smooth(0.45, 1, t) * lit, 0, 0.28)),
    })

    const beadRows = segs(11, det, 6), sideAx = [-Math.sin(a), 0, Math.cos(a)]
    for (let k = 0; k < beadRows; k++) {
      const kt = mix(0.48, 0.93, k / Math.max(1, beadRows - 1))
      const { p } = evalPath(spPts, kt), bFlex = mix(sheathFlex, maxFlex, kt)
      const env = Math.sin(Math.pow((kt - 0.44) / 0.54, 0.7) * Math.PI)
      const bR = H * 0.021 * sc * (0.55 + 0.65 * env)
      for (const sgn of [-1, 1]) {
        const bp = mad(p, sideAx, sgn * bR * 0.55)
        drawTurned(m, frame(bp, mul(sideAx, sgn)), bR, PROFILES.ball, {
          sides: 6, bindFlex: bFlex, ph,
          paint: v => m.skin(0.5, 0.88, 0.3).ink(mixc(pal.disc, pal.tip, v), 0.92).glow(pal.glow2, clamp((0.38 + 0.48 * v) * lit, 0, 0.8)),
        })
      }
    }
  }
}

// =================================================================================================
// DOMAIN 5: ALIEN HERBS & SALT-MARSH FLORA (4 families)
// =================================================================================================

/** 21. bmsamphire — Jointed translucent jade-coral salt-marsh samphire crusted with salt crystals (4 plans). */
function buildSamphire(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ candelabra: 3, tallSpire: 2, sprawl: 2, cluster: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * (plan === 'sprawl' ? 0.34 : 0.2), H * 0.075, H * (plan === 'sprawl' ? 0.32 : 0.2), {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v, p) => m.skin(0.28, 0.55, 0.22).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.stem, 1 - v), p, 1 - v, 0.2), ctx.ground(p) * 0.7).glow(),
  })

  const drawJointed = (origin, dir, segL, rad, depth, maxDepth, flex0, ph, planeAx) => {
    const flex1 = flex0 + 0.065
    const end = mad(origin, dir, segL)
    const pts = []
    for (let k = 0; k <= 6; k++) pts.push(lerp(origin, end, k / 6))
    drawStemTube(m, pts, {
      sides: 7, cap: 'round',
      radius: t => rad * (0.64 + 0.42 * Math.sin(t * Math.PI)) * (1 - 0.12 * t),
      flexFn: t => mix(flex0, flex1, t), ph,
      paint: (t, a, p) => {
        const jointPinch = 1 - Math.sin(t * Math.PI)
        const col = texInk(ctx, mixc(pal.top, depth >= maxDepth ? pal.disc : pal.rim, 0.25 + 0.5 * t), p, t, 0.14)
        m.skin(0.6, 0.82, 0.35).ink(col, ctx.ground(p) * (0.66 + 0.34 * t)).glow(depth >= maxDepth ? pal.glow2 : pal.glow, clamp((0.28 * jointPinch + 0.12 * (depth / maxDepth)) * lit, 0, 0.36))
      },
    })

    const saltN = det > 0.4 ? 3 : 2, f = frame(end, dir)
    for (let s = 0; s < saltN; s++) {
      const sa = (s / saltN) * TAU + depth * 1.3 + ph * 6
      const sDir = safeNorm(add(mul(f.x, Math.cos(sa)), mul(f.z, Math.sin(sa))), f.x)
      const sp = mad(end, sDir, rad * 0.55)
      drawTurned(m, frame(sp, steer(sDir, UP, 0.35)), rad * rng.range(0.5, 0.84), PROFILES.crystal, {
        sides: 4, bindFlex: flex1, ph,
        paint: v => m.skin(0.7, 0.98, 0.85).ink([0.92, 0.95, 0.98], 0.92).glow(pal.glow, clamp((0.28 + 0.42 * v) * lit, 0, 0.65)),
      })
    }

    if (depth >= maxDepth) return

    const nextAx = safeNorm(cross(dir, planeAx), perp(dir))
    drawJointed(end, steer(dir, UP, plan === 'sprawl' ? 0.22 : 0.48), segL * 0.84, rad * 0.86, depth + 1, maxDepth, flex1, ph, nextAx)
    const armAngle = plan === 'tallSpire' ? rng.range(0.38, 0.55) : rng.range(0.64, 0.92)
    for (const sgn of [-1, 1]) {
      const armDir = safeNorm(add(mul(dir, Math.cos(armAngle)), mul(planeAx, sgn * Math.sin(armAngle))), UP)
      const elbow = mad(end, armDir, segL * 0.45)
      drawStemTube(m, [end, elbow], {
        sides: 6, cap: 'round', radius: t => rad * 0.76 * (0.72 + 0.3 * Math.sin(t * Math.PI)), flexFn: () => flex1, ph,
        paint: (t, a, p) => m.skin(0.58, 0.78, 0.32).ink(texInk(ctx, mixc(pal.top, pal.disc, t), p, t, 0.12), 0.76).glow(),
      })
      drawJointed(elbow, steer(armDir, UP, plan === 'sprawl' ? 0.42 : 0.74), segL * 0.76, rad * 0.78, depth + 1, maxDepth, flex1, ph, nextAx)
    }
  }

  const stalkN = plan === 'cluster' ? 6 : plan === 'tallSpire' ? 3 : rng.int(3, 5)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.22, 0.22)
    const ph = (i * 0.23) % 1
    const baseOff = plan === 'sprawl' ? H * 0.16 : H * 0.06
    const baseP = [Math.cos(a) * baseOff, H * 0.04, Math.sin(a) * baseOff]
    const tilt = plan === 'sprawl' ? 0.62 : plan === 'tallSpire' ? 0.1 : 0.24
    const dir = safeNorm([Math.cos(a) * tilt, 1.0, Math.sin(a) * tilt], UP)
    const ax = safeNorm([-Math.sin(a), 0, Math.cos(a)], [1, 0, 0])
    drawJointed(baseP, dir, H * (plan === 'tallSpire' ? rng.range(0.28, 0.34) : rng.range(0.22, 0.3)), H * rng.range(0.026, 0.036), 0, 2, 0, ph, ax)
  }
}

/** 22. bmchamomile — Golden glowing sun-dome chamomile cushion with crisp white ray halos (4 plans). */
function buildChamomile(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ cushion: 3, meadow: 2, twinMound: 2, wild: 2 }))
  const seed = rng.range(1, 30)
  const goldCol = [0.96, 0.76, 0.14]
  const rayCol = [0.94, 0.93, 0.89]

  const mounds = plan === 'twinMound'
    ? [{ c: [-H * 0.28, 0, 0], rad: H * 0.44, ry: H * 0.26, blooms: 10 }, { c: [H * 0.3, 0, H * 0.1], rad: H * 0.38, ry: H * 0.22, blooms: 8 }]
    : [{ c: [0, 0, 0], rad: H * (plan === 'meadow' ? 0.52 : rng.range(0.64, 0.82)), ry: H * (plan === 'meadow' ? 0.18 : rng.range(0.24, 0.34)), blooms: plan === 'meadow' ? 19 : 17 }]

  for (let mi = 0; mi < mounds.length; mi++) {
    const md = mounds[mi]
    const surf = drawMound(ctx, m, md.c, md.rad, md.ry, md.rad * rng.range(0.92, 1.08), {
      nu: segs(22, det, 12), nv: 7, seed: seed + mi * 5.2, lobes: 6, lobeAmp: 0.16, noiseAmp: 0.18,
      paint: (u, v, p) => {
        const h = clamp(p[1] / md.ry, 0, 1)
        m.skin(0.38, 0.3, 0.08).ink(texInk(ctx, mixc(scaleC(pal.base, 0.72), pal.stem, 0.25 + 0.65 * h), p, h, 0.2), ctx.ground(p) * (0.48 + 0.48 * h)).glow()
      },
    })

    const fernN = segs(mi === 0 ? 20 : 12, det, 10)
    for (let i = 0; i < fernN; i++) {
      const a = (i / fernN) * TAU + rng.range(-0.15, 0.15)
      const { p } = surf(a, rng.range(0.45, 0.84))
      const pIn = [mix(md.c[0], p[0], 0.85), Math.max(0, p[1] * 0.82), mix(md.c[2], p[2], 0.85)]
      const lLen = H * rng.range(0.22, 0.34)
      const pts = [pIn, p, [p[0] + Math.cos(a) * lLen * 0.55, p[1] + lLen * 0.38, p[2] + Math.sin(a) * lLen * 0.55], [p[0] + Math.cos(a) * lLen, p[1] + lLen * 0.18, p[2] + Math.sin(a) * lLen]]
      drawRibbon(m, pts, {
        nu: 4, width: u => H * 0.045 * Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.abs(Math.sin(u * 18))), thin: true, flexFn: () => 0,
        paint: (u, v, t, pt) => m.skin(0.42, 0.35, 0.1).ink(texInk(ctx, mixc(pal.stem, pal.top, t), pt, t, 0.15), ctx.ground(pt) * (0.62 + 0.35 * t)).glow(),
      })
    }

    const bloomN = segs(md.blooms, det, Math.max(7, Math.round(md.blooms * 0.58)))
    const windA = rng.range(0, TAU)
    spiral(bloomN, (i, rN, ang) => {
      const { p } = surf(ang, rN * 0.82)
      const ph = (i * 0.19 + mi * 0.25) % 1
      const isBud = i > bloomN * 0.78
      const hMul = plan === 'meadow' ? rng.range(0.62, 1.12) : rng.range(0.48, 0.94)
      const sH = H * hMul * (1.12 - 0.36 * rN) * (isBud ? 0.72 : 1)
      const outR = H * 0.18 * rN
      const windOff = plan === 'wild' ? H * 0.18 * (sH / H) : 0
      const topP = [p[0] + Math.cos(ang) * outR + Math.cos(windA) * windOff, p[1] + sH, p[2] + Math.sin(ang) * outR + Math.sin(windA) * windOff]
      const pts = curve([[mix(md.c[0], p[0], 0.92), 0, mix(md.c[2], p[2], 0.92)], [p[0], p[1] + H * 0.01, p[2]], [mix(p[0], topP[0], 0.45), p[1] + sH * 0.54, mix(p[2], topP[2], 0.45)], topP], 7)
      const maxFlex = 0.28
      drawStemTube(m, pts, {
        sides: 5, cap: 'none', radius: t => H * mix(0.013, 0.0075, t), flexFn: t => t * maxFlex, ph,
        paint: (t, a, pt) => m.skin(0.38, 0.4, 0.1).ink(texInk(ctx, mixc(pal.stem, pal.top, t), pt, t, 0.12), ctx.ground(pt) * 0.76).glow(),
      })
      const aim = safeNorm([Math.cos(ang) * 0.26 * rN + Math.cos(windA) * (plan === 'wild' ? 0.35 : 0), 1.0, Math.sin(ang) * 0.26 * rN + Math.sin(windA) * (plan === 'wild' ? 0.35 : 0)], UP)
      const bR = H * rng.range(0.11, 0.155) * (1.1 - 0.24 * rN)
      if (isBud) {
        drawTurned(m, frame(topP, aim), bR * 0.36, [[0.35, -0.2], [0.95, 0.3], [0.7, 0.95], [0, 1.3]], {
          sides: 7, bindFlex: maxFlex, ph,
          paint: v => m.skin(0.4, 0.5, 0.12).ink(mixc(pal.stem, goldCol, smooth(0.35, 0.9, v)), 0.7 + 0.3 * v).glow(pal.glow, clamp(0.32 * v * ctx.lit, 0, 0.36)),
        })
      } else {
        drawStarBloom(ctx, m, topP, aim, bR, det > 0.4 ? 11 : 8, rayCol, goldCol, pal.glow, {
          bindFlex: maxFlex, ph, cup: 0.08, reflex: 0.42, width: 0.22, domeH: 1.08, sides: 8,
        })
      }
    })
  }
}

/** 23. bmdillumbel — Towering delicate glowing lace-umbel herb chandeliers (4 plans). */
function buildDillumbel(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ chandelier: 3, fountain: 2, giant: 2, grove: 2 }))

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.11, { arms: 6, reach: H * 0.18 })

  const stalkN = plan === 'giant' ? 3 : plan === 'grove' ? 8 : rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const isHero = i === 0
    const a = (i / stalkN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.21) % 1
    const sH = H * (plan === 'giant' && isHero ? 1.12 : isHero ? rng.range(0.92, 1.04) : rng.range(0.54, 0.88))
    const spread = H * (plan === 'giant' && isHero ? 0.04 : plan === 'fountain' ? rng.range(0.3, 0.52) : isHero ? 0.05 : rng.range(0.18, 0.36))
    const topP = [Math.cos(a) * spread, sH, Math.sin(a) * spread]
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a) * spread * 0.45, sH * 0.54, Math.sin(a) * spread * 0.45],
      topP,
    ], segs(11, det, 6))
    const maxFlex = 0.28
    const sRad = plan === 'giant' && isHero ? 1.45 : 1.0
    drawStemTube(m, pts, {
      sides: 7, section: ang => 1 + 0.14 * Math.cos(ang * 6),
      radius: t => H * mix(0.017, 0.0082, t) * sRad, flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.34, 0.48, 0.12).ink(texInk(ctx, mixc(pal.base, pal.top, 0.25 + 0.75 * t), p, t, 0.14), ctx.ground(p) * (0.64 + 0.32 * t)).glow(),
    })

    for (let w = 0; w < 2; w++) {
      const wt = 0.28 + w * 0.26, { p } = evalPath(pts, wt), wFlex = wt * maxFlex
      for (let k = 0; k < 6; k++) {
        const ka = a + (k / 6) * TAU + w, wLen = H * rng.range(0.11, 0.18)
        const wEnd = [p[0] + Math.cos(ka) * wLen, p[1] + wLen * 0.28, p[2] + Math.sin(ka) * wLen]
        drawStemTube(m, [p, lerp(p, wEnd, 0.5), wEnd], {
          sides: 4, cap: 'point', radius: u => H * 0.0042 * (1 - 0.72 * u), flexFn: () => wFlex, ph,
          paint: (u, ang, pt) => m.ink(texInk(ctx, mixc(pal.stem, pal.top, u), pt, u, 0.12), 0.76).glow(),
        })
      }
    }

    const spokeN = det > 0.4 ? (plan === 'giant' && isHero ? 13 : 10) : 7
    const umbR = H * rng.range(0.14, 0.22) * (plan === 'giant' && isHero ? 1.5 : isHero ? 1.15 : 0.92)
    for (let k = 0; k < spokeN; k++) {
      const ka = (k / spokeN) * TAU + i * 0.4
      const ringScale = k % 3 === 0 ? 0.56 : 1.0
      const spokeEnd = [
        topP[0] + Math.cos(ka) * umbR * ringScale,
        topP[1] + umbR * (0.52 + 0.22 * (1 - ringScale)),
        topP[2] + Math.sin(ka) * umbR * ringScale,
      ]
      drawStemTube(m, [topP, spokeEnd], {
        sides: 4, cap: 'none', radius: () => H * 0.004, flexFn: () => maxFlex, ph,
        paint: t => m.ink(mixc(pal.stem, pal.top, t), 0.82).glow(),
      })
      const subN = 5, subR = umbR * 0.25
      for (let j = 0; j < subN; j++) {
        const ja = (j / subN) * TAU + k
        const fp = [spokeEnd[0] + Math.cos(ja) * subR, spokeEnd[1] + subR * 0.55, spokeEnd[2] + Math.sin(ja) * subR]
        drawStemTube(m, [spokeEnd, fp], {
          sides: 3, cap: 'none', radius: () => H * 0.0022, flexFn: () => maxFlex, ph,
          paint: () => m.ink(pal.top, 0.86).glow(),
        })
        drawTurned(m, frame([fp[0], fp[1] - H * 0.002, fp[2]], UP), H * 0.017, [[0.35, 0], [1.0, 0.45], [0.65, 0.85], [0, 1.0]], {
          sides: 5, bindFlex: maxFlex, ph,
          paint: v => m.skin(0.55, 0.82, 0.3).ink(mixc(pal.disc, pal.tip, v), 0.95).glow(j % 2 === 0 ? pal.glow : pal.glow2, clamp((0.38 + 0.48 * v) * lit, 0, 0.8)),
        })
      }
    }
  }
}

/** 24. bmsporemint — Square-stemmed bioluminescent tiered-whorl alien mint bush (4 plans). */
function buildSporemint(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ pagoda: 3, sprawl: 2, spire: 2, clump: 2 }))

  drawHoldfast(ctx, m, [0, 0, 0], H, H * 0.12, { arms: 6, reach: H * 0.2 })

  const stalkN = plan === 'spire' ? 4 : plan === 'sprawl' ? 7 : rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const sH = H * (plan === 'spire' ? rng.range(0.86, 1.12) : i === 0 ? rng.range(0.92, 1.04) : rng.range(0.58, 0.88))
    const spread = H * (plan === 'sprawl' ? rng.range(0.32, 0.52) : plan === 'spire' ? rng.range(0.08, 0.18) : i === 0 ? 0.04 : rng.range(0.18, 0.34))
    const maxFlex = 0.26
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.03, Math.sin(a) * H * 0.04],
      [Math.cos(a) * spread * 0.52, sH * 0.45, Math.sin(a) * spread * 0.52],
      [Math.cos(a) * spread, sH, Math.sin(a) * spread],
    ], segs(11, det, 6))

    drawStemTube(m, pts, {
      sides: 8, square: 0.92, radius: t => H * mix(0.022, 0.0085, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.3, 0.48, 0.16).ink(texInk(ctx, mixc(scaleC(pal.base, 0.74), pal.stem, 0.3 + 0.7 * t), p, t, 0.16), ctx.ground(p) * (0.6 + 0.38 * t)).glow(),
    })

    const tierN = plan === 'spire' ? (det > 0.4 ? 6 : 5) : (det > 0.4 ? 5 : 4)
    for (let k = 0; k < tierN; k++) {
      const kt = mix(0.22, 0.92, k / Math.max(1, tierN - 1))
      const { p } = evalPath(pts, kt), kFlex = kt * maxFlex
      const pairA = a + (k % 2) * (Math.PI * 0.5), scaleK = 1.05 - 0.52 * (k / tierN)

      if (k < tierN - 1) {
        const lLen = H * rng.range(0.15, 0.22) * scaleK
        for (const sgn of [-1, 1]) {
          const la = pairA + (sgn > 0 ? 0 : Math.PI)
          const lDir = safeNorm([Math.cos(la) * 0.9, 0.3, Math.sin(la) * 0.9], UP)
          const lPts = [p, mad(p, lDir, lLen * 0.5), mad(p, steer(lDir, DOWN, 0.25), lLen)]
          drawRibbon(m, lPts, {
            nu: 6, width: u => lLen * 0.36 * Math.sin(Math.pow(u, 0.58) * Math.PI) * (1 + 0.16 * Math.sin(u * 20)),
            arch: -0.22, keel: 0.16, ruffle: 0.14, thin: true, flexFn: () => kFlex, ph,
            paint: (u, v, t, qp) => {
              const vein = 1 - Math.abs(u - 0.5) * 2
              const col = texInk(ctx, mixc(scaleC(pal.stem, 0.82), pal.top, 0.25 + 0.65 * t + 0.1 * vein), qp, t, 0.18)
              m.skin(0.4, 0.48, 0.16).ink(col, ctx.ground(qp) * (0.58 + 0.42 * t)).glow()
            },
          })
        }
      }

      if (k >= 1) {
        const flN = 6, flR = H * 0.048 * scaleK
        for (let f = 0; f < flN; f++) {
          const fa = (f / flN) * TAU + k * 0.5
          const fDir = safeNorm([Math.cos(fa) * 0.86, 0.42, Math.sin(fa) * 0.86], UP)
          const fp = mad(p, fDir, H * 0.01)
          drawTurned(m, frame(fp, fDir), flR, [[0.25, -0.1], [0.45, 0.5], [0.92, 1.2], [0.68, 1.75], [0, 1.9]], {
            sides: 5, bindFlex: kFlex, ph,
            paint: v => m.skin(0.58, 0.7, 0.3).ink(mixc(pal.disc, pal.rim, v), 0.86).glow(k % 2 === 0 ? pal.glow2 : pal.glow, clamp((0.28 + 0.52 * v) * lit, 0, 0.72)),
          })
        }
      }
    }
  }
}

// =================================================================================================
// DOMAIN 6: WEIRD DESERT ALIEN SUCCULENTS (5 families)
// =================================================================================================

/** 25. bmpearlvine — Cascading string-of-pearls waterfall of glowing translucent jade marbles (4 plans). */
function buildPearlvine(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ pedestal: 3, cliff: 2, bowl: 2, twinSpire: 2 }))
  const rockDark = scaleC(pal.base, 0.62)
  const rockMid = scaleC(mixc(pal.base, pal.stem, 0.55), 0.78)

  const paintRock = (t, a, p) => {
    const crag = 0.72 + 0.28 * Math.sin(a * 5 + t * 8)
    m.skin(0.18, 0.28, 0.06).ink(texInk(ctx, mixc(rockDark, rockMid, 0.2 + 0.65 * t), p, t, 0.24), ctx.ground(p) * (0.45 + 0.48 * crag)).glow()
  }

  const crowns = []
  if (plan === 'twinSpire') {
    const a = rng.range(0, TAU)
    for (let s = 0; s < 2; s++) {
      const sgn = s === 0 ? -1 : 1
      const pedH = H * (s === 0 ? 0.84 : 0.64)
      const ox = Math.cos(a) * H * 0.16 * sgn, oz = Math.sin(a) * H * 0.16 * sgn
      const pedPts = curve([[ox, 0, oz], [ox * 1.1, pedH * 0.5, oz * 1.1], [ox * 1.35, pedH, oz * 1.35]], 9)
      drawStemTube(m, pedPts, { sides: 10, section: (ang, t) => 1 + 0.14 * Math.sin(ang * 5 + t * 4), radius: t => H * mix(0.18, 0.1, t), flexFn: t => t * 0.06, ph: s * 0.3, paint: paintRock })
      crowns.push({ p: pedPts[pedPts.length - 1], pedH, r: H * 0.11, vines: s === 0 ? 10 : 8, flex: 0.06, ph: s * 0.3 })
    }
    biomeRoots(ctx, m, H, H * 0.08, 'sprawl', [[0, 0, 0]])
  } else if (plan === 'cliff') {
    const a = rng.range(0, TAU), pedH = H * 0.84
    const pedPts = curve([[0, 0, 0], [Math.cos(a) * H * 0.12, pedH * 0.45, Math.sin(a) * H * 0.12], [Math.cos(a) * H * 0.34, pedH, Math.sin(a) * H * 0.34]], 10)
    drawStemTube(m, pedPts, { sides: 12, section: (ang, t) => 1 + 0.15 * Math.sin(ang * 5 + t * 5), radius: t => H * mix(0.24, 0.14, t), flexFn: t => t * 0.08, ph: 0, paint: paintRock })
    biomeRoots(ctx, m, H, H * 0.095, 'buttress', [[0, 0, 0]])
    crowns.push({ p: pedPts[pedPts.length - 1], pedH, r: H * 0.15, vines: 16, flex: 0.08, ph: 0 })
  } else if (plan === 'bowl') {
    const pedH = H * 0.56
    const pedPts = curve([[0, 0, 0], [0, pedH * 0.5, 0], [0, pedH, 0]], 8)
    drawStemTube(m, pedPts, { sides: 14, section: (ang, t) => 1 + 0.1 * Math.sin(ang * 6 + t * 3), radius: t => H * mix(0.26, 0.32, Math.pow(t, 0.7)), flexFn: t => t * 0.05, ph: 0, paint: paintRock })
    crowns.push({ p: [0, pedH, 0], pedH, r: H * 0.28, vines: 18, flex: 0.05, ph: 0 })
  } else {
    const pedH = H * rng.range(0.72, 0.84)
    const pedPts = curve([[0, 0, 0], [H * 0.05, pedH * 0.35, H * 0.03], [-H * 0.03, pedH * 0.72, H * 0.04], [0, pedH, 0]], segs(10, det, 7))
    drawStemTube(m, pedPts, {
      sides: segs(12, det, 8), section: (a, t) => 1 + 0.14 * Math.sin(a * 5 + t * 4) + 0.08 * Math.cos(a * 3 - t * 6),
      radius: t => H * mix(0.24, 0.13, Math.pow(t, 0.75)) * (1 + 0.15 * Math.sin(t * Math.PI)),
      flexFn: t => t * 0.08, ph: 0, paint: paintRock,
    })
    biomeRoots(ctx, m, H, H * 0.09, 'buttress', [[0, 0, 0]])
    crowns.push({ p: pedPts[pedPts.length - 1], pedH, r: H * 0.14, vines: 15, flex: 0.08, ph: 0 })
  }

  for (let ci = 0; ci < crowns.length; ci++) {
    const cr = crowns[ci]
    drawTurned(m, frame([cr.p[0], cr.p[1] - H * 0.02, cr.p[2]], UP), cr.r, [[0.85, 0], [1.05, 0.38], [0.85, 0.85], [0, 1.1]], {
      sides: 12, bindFlex: cr.flex, ph: cr.ph,
      paint: (v, a, pt) => m.skin(0.45, 0.62, 0.18).ink(texInk(ctx, mixc(pal.stem, pal.top, v), pt, v, 0.16), 0.62 + 0.35 * v).glow(),
    })
    const vineN = segs(cr.vines, det, Math.max(7, Math.round(cr.vines * 0.62)))
    for (let i = 0; i < vineN; i++) {
      const a = (i / vineN) * TAU + rng.range(-0.14, 0.14)
      const ph = cr.ph
      const outR = cr.r * rng.range(1.18, 1.85)
      const dropH = cr.pedH * rng.range(0.58, 0.94)
      const rimP = [cr.p[0], cr.p[1], cr.p[2]]
      const elbowP = [cr.p[0] + Math.cos(a) * outR * 0.94, cr.p[1] - H * 0.04, cr.p[2] + Math.sin(a) * outR * 0.94]
      const botP = [cr.p[0] + Math.cos(a) * outR * 1.12, Math.max(H * 0.05, cr.p[1] - dropH), cr.p[2] + Math.sin(a) * outR * 1.12]
      const vPts = curve([rimP, elbowP, lerp(elbowP, botP, 0.52), botP], segs(10, det, 6))
      drawStemTube(m, vPts, {
        sides: 4, cap: 'point', radius: () => H * 0.0055, flexFn: u => mix(cr.flex, cr.flex + 0.14, u), ph,
        paint: (u, ang, pt) => m.ink(texInk(ctx, mixc(pal.stem, pal.top, u), pt, u, 0.1), 0.78).glow(),
      })
      const beadN = det > 0.4 ? 8 : 5
      for (let k = 1; k <= beadN; k++) {
        const kt = mix(0.14, 0.96, k / beadN), { p } = evalPath(vPts, kt)
        const outDir = safeNorm([Math.cos(a) * 0.85, -0.35, Math.sin(a) * 0.85], DOWN)
        const bR = H * rng.range(0.025, 0.036) * (1.12 - 0.42 * kt)
        drawGlassOrb(ctx, m, p, outDir, bR, mixc(pal.top, pal.disc, 0.55), k % 3 === 0 ? pal.glow2 : pal.glow, {
          sides: 7, bindFlex: mix(cr.flex, cr.flex + 0.14, kt), ph, stretch: 1.05, coreScale: 0.34, coreGlow: 0.75, outerGlow: 0.08,
        })
      }
    }
  }
}

/** 26. bmwelwitschia — HERO OVERHAUL! Thousand-year fissured woody turnip-crown with smoothly coiling tattered leather straps & scarlet cones (4 plans). */
function buildWelwitschia(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ classic: 3, arch: 2, ancient: 3, young: 2 }))
  const crownR = H * (plan === 'ancient' ? rng.range(0.48, 0.58) : plan === 'young' ? rng.range(0.32, 0.4) : rng.range(0.4, 0.5))
  const crownH = H * (plan === 'arch' ? rng.range(0.58, 0.72) : rng.range(0.44, 0.56))

  const barkDark = scaleC(pal.base, 0.48)
  const barkCorky = mixc(scaleC(pal.base, 0.78), [0.36, 0.26, 0.18], 0.5)
  const leatherBase = mixc(pal.stem, [0.32, 0.38, 0.22], 0.4)
  const leatherMid = mixc(pal.top, [0.46, 0.44, 0.26], 0.35)
  const leatherDry = mixc(pal.throat, [0.58, 0.32, 0.16], 0.5)
  const coneRed = mixc(pal.disc, [0.76, 0.2, 0.14], 0.45)

  // Deeply fissured ancient corky woody turnip-crown embedded solidly in desert rock at y = 0 (ZERO washout!)
  drawMound(ctx, m, [0, 0, 0], crownR, crownH, crownR * 0.82, {
    nu: segs(28, det, 16), nv: segs(11, det, 7), seed: rng.range(1, 30), lobes: 8, lobeAmp: 0.16, noiseAmp: 0.24, flatTop: 0.52,
    paint: (u, v, p) => {
      const h = clamp(p[1] / crownH, 0, 1)
      const [f1, f2] = cells(p[0] * 10 / H, p[1] * 8 / H, p[2] * 10 / H)
      const fissure = smooth(0.04, 0.24, f2 - f1)
      const col = texInk(ctx, mixc(barkDark, barkCorky, h * 0.55 + fissure * 0.35), p, h, 0.22)
      m.skin(0.16, 0.22, 0.04).ink(col, ctx.ground(p) * (0.4 + 0.52 * fissure * (0.5 + 0.5 * h))).glow()
    },
  })

  // TWO monumental opposite strap-leaves arching cleanly from the crown crater, coiling smoothly without kinks!
  const axisA = rng.range(0, TAU)
  const stripsPerLeaf = plan === 'young' ? 2 : plan === 'ancient' ? (det > 0.4 ? 5 : 4) : (det > 0.4 ? 4 : 3)
  for (const sideSgn of [-1, 1]) {
    const baseA = axisA + (sideSgn > 0 ? 0 : Math.PI)
    const ph = sideSgn > 0 ? 0.15 : 0.65
    for (let s = 0; s < stripsPerLeaf; s++) {
      const stripOff = stripsPerLeaf > 1 ? (s / (stripsPerLeaf - 1) - 0.5) * 2 : 0
      const fanA = baseA + stripOff * (plan === 'young' ? 0.18 : 0.38)
      const sLen = H * (plan === 'ancient' ? rng.range(1.25, 1.65) : plan === 'young' ? rng.range(0.85, 1.08) : rng.range(1.1, 1.48)) * (1.06 - 0.1 * Math.abs(stripOff))
      // FIXED: draw deterministic smooth coil parameters ONCE per strip (NOT inside the k loop!)
      const coilTurns = rng.range(0.65, 1.35) * (plan === 'ancient' ? 1.35 : plan === 'young' ? 0.45 : 1.0)
      const coilDir = (s % 2 === 0 ? 1 : -1) * sideSgn
      const wavePhase = rng.range(0, TAU)
      const nPts = segs(26, det, 14)
      const pts = []
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        const ang = fanA + coilDir * Math.pow(u, 1.55) * coilTurns
        const r = crownR * 0.2 + sLen * Math.pow(u, 0.86)
        const lift = plan === 'young'
          ? crownH * 0.85 + H * 0.44 * Math.sin(u * Math.PI * 0.88) - H * 0.28 * u * u
          : crownH * 0.92 * (1 - smooth(0.05, 0.46, u)) + H * 0.26 * Math.sin(u * Math.PI * 2.1 + wavePhase) * (1 - u * 0.3) + H * 0.16 * Math.pow(u, 2.0)
        pts.push([Math.cos(ang) * r, Math.max(H * 0.04, lift), Math.sin(ang) * r])
      }
      const stripW = H * (plan === 'young' ? rng.range(0.14, 0.18) : rng.range(0.105, 0.14)) * (1 - 0.1 * Math.abs(stripOff))
      drawRibbon(m, pts, {
        nu: segs(7, det, 5),
        width: u => stripW * mix(1.06, plan === 'young' ? 0.56 : 0.28, Math.pow(u, 1.35)),
        arch: 0.22,
        keel: 0.12,
        ruffle: plan === 'young' ? 0.14 : 0.28,
        ruffleFreq: 3.5,
        twist: coilDir * (plan === 'ancient' ? 2.1 : 1.15),
        thin: true,
        flexFn: u => u * 0.1,
        ph,
        paint: (u, v, t, p, n) => {
          const edge = Math.abs(u - 0.5) * 2
          // Crisp parallel longitudinal strap-leaf venation!
          const ribVein = 0.84 + 0.16 * Math.cos(u * TAU * 8)
          const weathered = smooth(0.58, 0.98, t)
          let baseCol = mixc(leatherBase, leatherMid, t * 0.72)
          baseCol = mixc(baseCol, leatherDry, weathered * 0.85 + edge * 0.25)
          if (n[1] < -0.1) baseCol = scaleC(baseCol, 0.76)
          const col = scaleC(texInk(ctx, baseCol, p, t, 0.18), ribVein)
          // ZERO whiteout on desert leather straps — subtle ember vein glint only at dry shredded edge!
          m.skin(0.28, 0.38, 0.12).ink(col, ctx.ground(p) * (0.58 + 0.42 * (1 - t * 0.25))).glow(pal.glow2, clamp(0.18 * weathered * edge * lit, 0, 0.2))
        },
      })
    }
  }

  // Branched woody cone-stalks carrying scaled scarlet-amber strobilus cones rising from the crater!
  const stalkN = plan === 'ancient' ? 8 : plan === 'young' ? 4 : rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.19) % 1
    const baseP = [Math.cos(a) * crownR * 0.3, 0, Math.sin(a) * crownR * 0.3]
    const exitP = [Math.cos(a) * crownR * 0.34, crownH * 0.85, Math.sin(a) * crownR * 0.34]
    const sH = H * rng.range(0.46, 0.72)
    const forkP = [exitP[0] + Math.cos(a) * H * 0.12, exitP[1] + sH * 0.55, exitP[2] + Math.sin(a) * H * 0.12]
    const maxFlex = 0.18
    drawStemTube(m, [baseP, exitP, forkP], {
      sides: 5, cap: 'none', radius: t => H * mix(0.016, 0.011, t), flexFn: t => t * maxFlex * 0.55, ph,
      paint: (t, ang, p) => m.skin(0.24, 0.32, 0.06).ink(texInk(ctx, mixc(barkDark, barkCorky, t), p, t, 0.14), ctx.ground(p) * 0.78).glow(),
    })
    for (const sgn of [-1, 1]) {
      const ca = a + sgn * 0.45
      const tipP = [forkP[0] + Math.cos(ca) * H * 0.1, forkP[1] + sH * 0.45, forkP[2] + Math.sin(ca) * H * 0.1]
      drawStemTube(m, [forkP, tipP], {
        sides: 4, cap: 'none', radius: () => H * 0.0085, flexFn: t => mix(maxFlex * 0.55, maxFlex, t), ph,
        paint: (t, ang, p) => m.ink(texInk(ctx, barkCorky, p, t, 0.12), 0.8).glow(),
      })
      drawTurned(m, frame([tipP[0], tipP[1] - H * 0.006, tipP[2]], UP), H * 0.044, [[0.35, 0], [0.85, 0.5], [0.95, 1.3], [0.6, 2.2], [0, 2.8]], {
        sides: 7, section: (ang, v) => 1 + 0.18 * Math.sin(ang * 6 + v * 18), bindFlex: maxFlex, ph,
        paint: (v, ang, pt) => {
          const bract = 0.5 + 0.5 * Math.sin(ang * 6 + v * 18)
          m.skin(0.4, 0.65, 0.2).ink(texInk(ctx, mixc(coneRed, pal.rim, v * 0.45 + bract * 0.25), pt, v, 0.14), 0.65 + 0.35 * bract).glow(pal.glow2, clamp((0.18 + 0.48 * v * bract) * lit, 0, 0.62))
        },
      })
    }
  }
}

/** 27. bmcaudex — Sculptural fat-bellied bonsai jade-caudex bottle tree crowned with rosettes & desert-rose blooms (4 plans). */
function buildCaudex(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ bottle: 3, gnarled: 2, twinBelly: 2, wideRoot: 2 }))
  const barkDark = scaleC(pal.base, 0.62)
  const barkSilver = mixc(pal.stem, pal.rim, 0.32)

  const trunks = []
  if (plan === 'twinBelly') {
    const a = rng.range(0, TAU)
    for (let s = 0; s < 2; s++) {
      const sgn = s === 0 ? -1 : 1
      const bH = H * (s === 0 ? 0.58 : 0.46), bR = H * (s === 0 ? 0.22 : 0.17)
      const ox = Math.cos(a) * H * 0.1 * sgn, oz = Math.sin(a) * H * 0.1 * sgn
      const cPts = curve([[ox, 0, oz], [ox * 1.4, bH * 0.45, oz * 1.4], [ox * 1.7, bH, oz * 1.7]], 10)
      drawStemTube(m, cPts, {
        sides: segs(16, det, 10), section: (ang, t) => 1 + 0.1 * Math.sin(ang * 4 + t * 3 + s),
        radius: t => bR * (0.68 + 0.52 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88)) * (1 - 0.48 * Math.pow(t, 1.6)),
        flexFn: t => t * 0.1, ph: s * 0.25,
        paint: (t, ang, p) => {
        m.root(p, UP, false).bind(t * 0.08, s * 0.25).flex(0)
        m.skin(0.24, 0.54, 0.18).ink(texInk(ctx, mixc(barkDark, barkSilver, t), p, t, 0.2), ctx.ground(p) * (0.55 + 0.42 * t)).glow()
      },
      })
      trunks.push({ shoulder: cPts[cPts.length - 1], bellyR: bR, limbs: s === 0 ? 4 : 3 })
    }
    biomeRoots(ctx, m, H, H * 0.12, 'buttress', [[0, 0, 0]])
  } else {
    const bellyH = H * (plan === 'wideRoot' ? rng.range(0.42, 0.52) : rng.range(0.5, 0.62))
    const bellyR = H * (plan === 'wideRoot' ? rng.range(0.28, 0.36) : rng.range(0.24, 0.32))
    const leanA = rng.range(0, TAU), lean = plan === 'gnarled' ? H * 0.24 : H * 0.04
    const cPts = curve([
      [0, 0, 0],
      [Math.cos(leanA) * lean * 0.45, bellyH * 0.34, Math.sin(leanA) * lean * 0.45],
      [Math.cos(leanA) * lean * 0.85, bellyH * 0.72, Math.sin(leanA) * lean * 0.85],
      [Math.cos(leanA) * lean, bellyH, Math.sin(leanA) * lean],
    ], segs(12, det, 8))
    drawStemTube(m, cPts, {
      sides: segs(18, det, 10), section: (a, t) => 1 + 0.1 * Math.sin(a * 4 + t * 3) + 0.06 * Math.cos(a * 7),
      radius: t => bellyR * (0.68 + 0.52 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88)) * (1 - 0.48 * Math.pow(t, 1.6)),
      flexFn: t => t * 0.1, ph: 0,
      paint: (t, a, p) => {
        m.root(p, UP, false).bind(t * 0.08, 0).flex(0)
        m.skin(0.24, 0.56, 0.18).ink(texInk(ctx, mixc(barkDark, barkSilver, t), p, t, 0.2), ctx.ground(p) * (0.55 + 0.42 * t)).glow()
      },
    })
    biomeRoots(ctx, m, H, bellyR * (plan === 'wideRoot' ? 0.65 : 0.48), plan === 'wideRoot' ? 'stilts' : 'buttress', [[0, 0, 0]])
    trunks.push({ shoulder: cPts[cPts.length - 1], bellyR, limbs: rng.int(5, 7) })
  }

  for (let ti = 0; ti < trunks.length; ti++) {
    const tr = trunks[ti]
    for (let i = 0; i < tr.limbs; i++) {
      const a = (i / tr.limbs) * TAU + rng.range(-0.22, 0.22) + ti
      const ph = ti * 0.25
      const isApex = i === 0
      const lLen = H * (isApex ? rng.range(0.32, 0.42) : rng.range(0.24, 0.38))
      const spread = isApex ? 0.14 : rng.range(0.45, 0.78)
      const start = [tr.shoulder[0], tr.shoulder[1] - H * (isApex ? 0.02 : 0.05), tr.shoulder[2]]
      const mid = [start[0] + Math.cos(a) * lLen * spread * 0.65, start[1] + lLen * 0.52, start[2] + Math.sin(a) * lLen * spread * 0.65]
      const end = [start[0] + Math.cos(a) * lLen * spread, start[1] + lLen * 0.96, start[2] + Math.sin(a) * lLen * spread]
      const lPts = curve([start, mid, end], 7), limbFlex = 0.24
      drawStemTube(m, lPts, {
        sides: 8, cap: 'round', radius: t => tr.bellyR * mix(0.36, 0.14, t), flexFn: t => mix(0.08, limbFlex, t), ph,
        paint: (t, ang, p) => m.skin(0.28, 0.58, 0.18).ink(texInk(ctx, mixc(barkSilver, pal.top, t * 0.7), p, t, 0.14), 0.7 + 0.26 * t).glow(),
      })

      const aim = safeNorm(sub(end, mid), UP), rf = frame(end, steer(aim, UP, 0.55))
      const leafCount = det > 0.4 ? 9 : 6, rosR = H * rng.range(0.1, 0.145)
      for (let k = 0; k < leafCount; k++) {
        const ka = k * GOLDEN, tilt = 0.28 + (k / leafCount) * 0.55, lf = spin(rf, ka)
        m.at(lf, rosR)
        surface(m, 4, 5, (u, v) => {
          const s = (u - 0.5) * 2
          const w = 0.34 * Math.sin(Math.pow(v, 0.65) * Math.PI)
          return [0.04 + v * Math.sin(tilt) * 1.1, v * Math.cos(tilt) * 0.9 + (1 - s * s) * 0.08 * v, s * w]
        }, {
          thin: true,
          paint: (u, v, pt) => {
            m.root(pt, UP, false).bind(limbFlex, ph).flex(0)
            m.skin(0.46, 0.68, 0.2).ink(texInk(ctx, mixc(pal.stem, pal.top, 0.3 + 0.7 * v), pt, v, 0.14), 0.65 + 0.35 * v).glow()
          },
        })
      }

      drawStarBloom(ctx, m, mad(end, rf.y, rosR * 0.25), rf.y, rosR * 0.78, 5, pal.disc, pal.throat, pal.glow2, {
        bindFlex: limbFlex, ph, cup: 0.42, width: 0.44, domeH: 0.4,
      })
    }
  }
}

/** 28. bmpricklypear — Stacked origami-like glowing turquoise paddle-cactus with fruit crowns (4 plans). */
function buildPricklypear(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ sculpture: 3, sprawl: 2, totem: 2, fan: 2 }))

  const drawPaddle = (basePos, dir, planeAx, pLen, pW, pThick, flex0, flex1, ph, crownFruits) => {
    const f = frame(basePos, safeNorm(dir, UP), planeAx)
    const nu = segs(14, det, 8), nv = segs(9, det, 6)
    m.at(f, 1)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const env = Math.sin(Math.pow(v, 0.72) * Math.PI)
      const facet = 1 + 0.075 * Math.cos(a * 6)
      const rx = pW * 0.5 * (0.28 + 0.72 * env) * facet
      const rz = pThick * 0.5 * (0.35 + 0.65 * env) * (1 + 0.12 * Math.cos(a * 4))
      return [Math.cos(a) * rx, v * pLen, Math.sin(a) * rz]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(mix(flex0, flex1, v), ph).flex(0)
        const crease = Math.abs(Math.cos(u * TAU * 3))
        const col = texInk(ctx, mixc(scaleC(pal.stem, 0.85), mixc(pal.top, pal.disc, 0.5), 0.3 + 0.5 * v + 0.2 * crease), p, v, 0.16)
        m.skin(0.45, 0.62, 0.28).ink(col, ctx.ground(p) * (0.58 + 0.42 * v)).glow(pal.glow, clamp(0.12 * crease * v * lit, 0, 0.14))
      },
    })

    const areoleN = det > 0.4 ? 6 : 4
    for (let k = 0; k < areoleN; k++) {
      const vt = mix(0.28, 0.82, k / Math.max(1, areoleN - 1))
      const sOff = (k % 2 === 0 ? 1 : -1) * pW * 0.2 * Math.sin(vt * Math.PI)
      const faceSgn = k % 3 === 0 ? -1 : 1
      const pos = add(add(mad(basePos, f.y, vt * pLen), mul(f.x, sOff)), mul(f.z, faceSgn * pThick * 0.34))
      const sDir = safeNorm(add(mul(f.z, faceSgn * 0.85), mul(f.y, 0.45)), f.y)
      drawTurned(m, frame(pos, sDir), H * 0.018, PROFILES.spine, {
        sides: 4, bindFlex: mix(flex0, flex1, vt), ph,
        paint: v => m.ink(pal.tip, 0.92).glow(pal.glow2, clamp((0.25 + 0.45 * v) * lit, 0, 0.65)),
      })
    }

    if (crownFruits) {
      const fCount = rng.int(2, 3)
      for (let k = 0; k < fCount; k++) {
        const side = (k / Math.max(1, fCount - 1) - 0.5) * 1.1
        const rimPos = add(mad(basePos, f.y, pLen * (0.9 - 0.08 * side * side)), mul(f.x, side * pW * 0.32))
        const fDir = safeNorm(add(mul(f.y, 0.92), mul(f.x, side * 0.42)), f.y)
        const fruitR = H * rng.range(0.036, 0.05)
        drawTurned(m, frame(mad(rimPos, fDir, -fruitR * 0.3), fDir), fruitR, [[0.35, 0], [0.85, 0.55], [0.95, 1.35], [0.68, 1.95], [0.42, 2.05], [0, 1.85]], {
          sides: 7, bindFlex: flex1, ph,
          paint: (v, ang, pt) => m.skin(0.5, 0.74, 0.28).ink(texInk(ctx, mixc(pal.throat, pal.disc, v), pt, v, 0.14), 0.76 + 0.24 * v).glow(pal.glow2, clamp(0.42 * v * lit, 0, 0.48)),
        })
        if (k === 1 || fCount === 2) {
          drawStarBloom(ctx, m, mad(rimPos, fDir, fruitR * 1.8), fDir, fruitR * 1.65, 7, pal.tip, pal.disc, pal.glow2, {
            bindFlex: flex1, ph, cup: 0.32, width: 0.35,
          })
        }
      }
    }

    return {
      top: mad(basePos, f.y, pLen * 0.86),
      left: add(mad(basePos, f.y, pLen * 0.68), mul(f.x, -pW * 0.3)),
      right: add(mad(basePos, f.y, pLen * 0.68), mul(f.x, pW * 0.3)),
      f,
    }
  }

  const p0Len = H * (plan === 'totem' ? 0.34 : 0.38), p0W = H * 0.28, p0Th = H * 0.1
  const a0 = rng.range(0, TAU), ax0 = [Math.cos(a0), 0, Math.sin(a0)]
  const p0 = drawPaddle([0, 0, 0], UP, ax0, p0Len, p0W, p0Th, 0, 0.08, 0, false)

  if (plan === 'totem') {
    const p1 = drawPaddle(p0.top, safeNorm(add(UP, mul(p0.f.x, 0.12)), UP), rotate(ax0, UP, 0.45), p0Len * 0.94, p0W * 0.88, p0Th * 0.86, 0.08, 0.16, 0.2, false)
    const p2 = drawPaddle(p1.top, safeNorm(add(UP, mul(p1.f.x, -0.14)), UP), rotate(ax0, UP, -0.35), p0Len * 0.86, p0W * 0.8, p0Th * 0.78, 0.16, 0.24, 0.2, true)
    drawPaddle(p1.left, safeNorm(add(mul(UP, 0.7), mul(p1.f.x, -0.72)), UP), rotate(ax0, UP, 0.2), p0Len * 0.72, p0W * 0.72, p0Th * 0.72, 0.16, 0.26, 0.5, true)
    drawPaddle(p2.right, safeNorm(add(mul(UP, 0.72), mul(p2.f.x, 0.68)), UP), rotate(ax0, UP, -0.2), p0Len * 0.64, p0W * 0.66, p0Th * 0.68, 0.24, 0.32, 0.7, true)
  } else if (plan === 'sprawl') {
    const b1 = [
      { pos: p0.left, dir: safeNorm(add(mul(UP, 0.48), mul(p0.f.x, -0.88)), UP), ax: ax0, ph: 0.2 },
      { pos: p0.right, dir: safeNorm(add(mul(UP, 0.48), mul(p0.f.x, 0.88)), UP), ax: ax0, ph: 0.5 },
      { pos: p0.top, dir: safeNorm(add(mul(UP, 0.72), mul(p0.f.z, 0.68)), UP), ax: rotate(ax0, UP, 1.45), ph: 0.8 },
    ]
    for (const b of b1) {
      const p1 = drawPaddle(b.pos, b.dir, b.ax, p0Len * 0.88, p0W * 0.88, p0Th * 0.84, 0.08, 0.16, b.ph, false)
      drawPaddle(p1.top, steer(b.dir, UP, 0.55), rotate(b.ax, UP, 0.4), p0Len * 0.76, p0W * 0.76, p0Th * 0.74, 0.16, 0.24, b.ph, true)
    }
  } else {
    const rotStep = plan === 'fan' ? 0.08 : 0.55
    const branches1 = [
      { pos: p0.left, dir: safeNorm(add(mul(UP, 0.76), mul(p0.f.x, -0.64)), UP), ax: rotate(ax0, UP, rotStep), ph: 0.2 },
      { pos: p0.right, dir: safeNorm(add(mul(UP, 0.76), mul(p0.f.x, 0.64)), UP), ax: rotate(ax0, UP, -rotStep), ph: 0.5 },
      { pos: p0.top, dir: safeNorm(add(mul(UP, 0.95), mul(p0.f.z, plan === 'fan' ? 0.06 : 0.3)), UP), ax: rotate(ax0, UP, plan === 'fan' ? 0.1 : 1.35), ph: 0.8 },
    ]
    for (let i = 0; i < branches1.length; i++) {
      const b = branches1[i]
      const p1 = drawPaddle(b.pos, b.dir, b.ax, p0Len * rng.range(0.78, 0.92), p0W * 0.86, p0Th * 0.82, 0.08, 0.18, b.ph, false)
      const subs = [
        { pos: p1.top, dir: steer(b.dir, UP, 0.45), ax: rotate(b.ax, UP, plan === 'fan' ? 0.12 : 0.75) },
        { pos: i % 2 === 0 ? p1.left : p1.right, dir: safeNorm(add(mul(b.dir, 0.72), mul(p1.f.x, i % 2 === 0 ? -0.68 : 0.68)), UP), ax: rotate(b.ax, UP, plan === 'fan' ? -0.1 : -0.65) },
      ]
      for (const sb of subs) {
        drawPaddle(sb.pos, sb.dir, sb.ax, p0Len * rng.range(0.62, 0.76), p0W * 0.7, p0Th * 0.72, 0.18, 0.28, b.ph, true)
      }
    }
  }
}

/** 29. bmlivingstone — Split luminous quartz-window lithops stone-clusters blooming from clefts (4 plans). */
function buildLivingstone(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ colony: 3, mound: 2, giants: 2, ring: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.86, H * (plan === 'mound' ? 0.22 : 0.1), H * 0.86, {
    nu: 20, nv: 6, seed: rng.range(1, 25), lobes: 7, lobeAmp: 0.16, noiseAmp: 0.2, flatTop: plan === 'mound' ? 0.35 : 0.74,
    paint: (u, v, p) => m.skin(0.18, 0.24, 0.04).ink(texInk(ctx, mixc(scaleC(pal.base, 0.65), pal.stem, 0.28 * (1 - v)), p, 1 - v, 0.22), ctx.ground(p) * 0.56).glow(),
  })

  const stoneN = plan === 'giants' ? 5 : plan === 'ring' ? 9 : rng.int(8, 11)
  spiral(stoneN, (i, rN, ang) => {
    const distR = plan === 'ring'
      ? H * rng.range(0.42, 0.64)
      : i === 0 ? 0 : H * rng.range(0.24, 0.68) * Math.sqrt(rN)
    const cx = Math.cos(ang) * distR, cz = Math.sin(ang) * distR
    const sizeSc = plan === 'giants' ? 1.42 : 1.0
    const sH = H * rng.range(0.42, 0.66) * (1.14 - 0.32 * rN) * (plan === 'mound' && i === 0 ? 1.28 : 1) * (plan === 'giants' ? 1.18 : 1)
    const sR = H * rng.range(0.15, 0.23) * (1.1 - 0.24 * rN) * sizeSc
    const cleftA = ang + rng.range(-0.6, 0.6), ca = Math.cos(cleftA), sa = Math.sin(cleftA)
    const ph = (i * 0.19) % 1

    const nu = segs(22, det, 14), nv = segs(11, det, 7)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const rTop = v < 0.7 ? mix(0.68, 1.06, Math.pow(v / 0.7, 0.75)) : mix(1.06, 0.0, (v - 0.7) / 0.3)
      const lx = Math.cos(a) * rTop * sR, lz = Math.sin(a) * rTop * sR * 0.88
      const onTop = smooth(0.66, 0.82, v)
      const cleftDepth = Math.exp(-Math.pow(lz / (sR * 0.18), 2)) * onTop
      const y = v < 0.7 ? sH * (v / 0.7) : sH * (1 + 0.14 * Math.sin(((v - 0.7) / 0.3) * Math.PI) - 0.44 * cleftDepth)
      return [cx + lx * ca - lz * sa, Math.max(0, y), cz + lx * sa + lz * ca]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(0, ph).flex(0)
        const onTop = smooth(0.66, 0.76, v)
        const [f1, f2] = cells(p[0] * 14 / H + i * 2.3, p[1] * 6 / H, p[2] * 14 / H + i * 3.1)
        const vein = 1 - smooth(0.03, 0.2, f2 - f1)
        const sideCol = texInk(ctx, mixc(scaleC(pal.base, 0.7), pal.stem, clamp(p[1] / sH, 0, 1)), p, v, 0.2)
        const winCol = mixc(scaleC(pal.top, 0.82), pal.rim, 0.32 + 0.65 * vein)
        const col = mixc(sideCol, winCol, onTop)
        // Matte stone flanks (0 glow), glowing Voronoi window-veins ONLY on top quartz faces!
        m.skin(mix(0.22, 0.72, onTop), mix(0.28, 0.9, onTop), mix(0.08, 0.62, onTop))
          .ink(col, ctx.ground(p) * (0.56 + 0.44 * onTop))
          .glow(vein > 0.5 ? pal.glow2 : pal.glow, clamp(onTop * (0.08 + 0.65 * vein * vein) * lit, 0, 0.72))
      },
    })

    if (i < (plan === 'giants' ? 4 : 5)) {
      const flBase = [cx, sH * 0.42, cz]
      const flTop = [cx, sH + H * rng.range(0.14, 0.26), cz]
      drawStemTube(m, [flBase, flTop], {
        sides: 5, cap: 'none', radius: () => H * 0.014, flexFn: t => t * 0.12, ph,
        paint: t => m.ink(mixc(pal.stem, pal.top, t), 0.82).glow(),
      })
      drawStarBloom(ctx, m, flTop, UP, sR * rng.range(0.92, 1.28), det > 0.4 ? 14 : 10, i % 2 === 0 ? pal.rim : pal.disc, pal.tip, i % 2 === 0 ? pal.glow : pal.glow2, {
        bindFlex: 0.12, ph, cup: 0.18, width: 0.18, domeH: 0.45,
      })
    }
  })
}

// =================================================================================================
// DOMAIN 7: RARE & BIZARRE FUNGI SUBTYPES (6 families)
// =================================================================================================

/** 30. bmbolete — Chunky glowing-pored velvet-capped giant bolete mushroom cluster (4 plans). */
function buildBolete(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ cluster: 3, monolith: 2, leaning: 2, shelf: 2 }))
  const mushN = plan === 'monolith' ? 3 : plan === 'leaning' ? 2 : rng.int(3, 5)
  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = plan === 'monolith'
      ? (isMain ? 1.15 : rng.range(0.32, 0.48))
      : plan === 'leaning'
        ? (isMain ? 1.05 : 0.84)
        : (isMain ? 1.0 : rng.range(0.46, 0.78))
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.24, 0.24)
    const footR = isMain && plan !== 'leaning' ? 0 : H * rng.range(0.16, 0.34)
    const mH = H * sc * rng.range(0.86, 1.02)
    const stipeH = mH * 0.68
    const baseR = H * 0.13 * sc
    const leanR = plan === 'leaning' ? H * rng.range(0.18, 0.28) : isMain ? H * 0.04 : H * rng.range(0.08, 0.18)
    const ph = (i * 0.23) % 1
    const maxFlex = 0.14

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const sPts = curve([foot, [mix(foot[0], topP[0], 0.42), stipeH * 0.48, mix(foot[2], topP[2], 0.42)], topP], segs(11, det, 7))

    // Chunky swollen bulbous reticulate (net-veined) bolete stipe (ZERO glow!)
    drawStemTube(m, sPts, {
      sides: segs(16, det, 10), cap: 'none',
      section: (ang, t) => 1 + 0.048 * Math.sin(ang * 8 + t * 20) * Math.sin(ang * 8 - t * 20),
      radius: t => baseR * (0.76 + 0.58 * Math.sin(Math.pow(t, 0.65) * Math.PI * 0.92)) * (1 - 0.34 * t),
      flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => {
        const net = Math.abs(Math.sin(ang * 7 + t * 18)) * Math.abs(Math.sin(ang * 7 - t * 18))
        const col = texInk(ctx, mixc(scaleC(pal.rim, 0.88), pal.stem, 0.32 + 0.32 * (1 - t) + 0.32 * (1 - net)), p, t, 0.14)
        m.skin(0.32, 0.36, 0.08).ink(col, ctx.ground(p) * (0.58 + 0.4 * net)).glow()
      },
    })

    // Plush matte velvety cap (ZERO glow) + thick spongy glowing honeycomb-pored underside!
    const capR = H * rng.range(0.28, 0.36) * sc
    const capH = capR * rng.range(0.62, 0.78)
    const capDir = safeNorm([Math.cos(a) * (isMain && plan !== 'leaning' ? 0.08 : 0.28), 1.0, Math.sin(a) * (isMain && plan !== 'leaning' ? 0.08 : 0.28)], UP)
    const cf = frame([topP[0], topP[1] - capH * 0.12, topP[2]], capDir)
    const nu = segs(24, det, 14), nv = segs(13, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU, lob = 1 + 0.06 * Math.sin(ang * 5 + i)
      if (v <= 0.42) {
        const s = v / 0.42
        const r = mix(baseR * 0.45, capR * lob, Math.pow(s, 0.85))
        const poreBump = 0.012 * capR * Math.sin(ang * 24) * Math.sin(s * 20)
        return [Math.cos(ang) * r, -capH * 0.16 * Math.sin(s * Math.PI) + poreBump, Math.sin(ang) * r]
      }
      const s = (v - 0.42) / 0.58
      const r = capR * lob * Math.cos(s * Math.PI * 0.5)
      return [Math.cos(ang) * r, capH * Math.pow(Math.sin(s * Math.PI * 0.5), 0.78), Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        if (v <= 0.44) {
          const honey = 0.5 + 0.5 * Math.sin(u * TAU * 18) * Math.sin(v * 38)
          m.skin(0.7, 0.42, 0.2).ink(mixc(pal.disc, pal.tip, honey * 0.58), 0.78 + 0.22 * honey).glow(pal.glow, clamp((0.32 + 0.48 * honey) * lit, 0, 0.76))
        } else {
          const s = (v - 0.44) / 0.56
          const col = texInk(ctx, mixc(pal.top, scaleC(pal.base, 0.75), 0.2 + 0.65 * s), pt, s, 0.2)
          m.skin(0.3, 0.22, 0.08).ink(col, 0.56 + 0.42 * (1 - s * 0.65)).glow()
        }
      },
    })
  }
}

/** 31. bmtruffle — Cracked subterranean marble-veined geode truffle spheres glowing along inner veins (4 plans). */
function buildTruffle(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ geodeCluster: 3, giantGeode: 2, ridge: 2, twin: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.88, H * (plan === 'ridge' ? 0.16 : 0.1), H * 0.88, {
    nu: 20, nv: 5, seed: rng.range(1, 20), lobes: 6, flatTop: 0.72,
    paint: (u, v, p) => m.skin(0.22, 0.25, 0.06).ink(texInk(ctx, scaleC(pal.base, 0.58), p, 1 - v, 0.24), ctx.ground(p) * 0.52).glow(),
  })

  const trufN = plan === 'giantGeode' ? 4 : plan === 'twin' ? 2 : rng.int(5, 8)
  const axisA = rng.range(0, TAU)
  spiral(trufN, (i, rN, ang) => {
    const isMain = i === 0
    let cx, cz, R
    if (plan === 'twin') {
      const sgn = i === 0 ? -1 : 1
      cx = Math.cos(axisA) * H * 0.28 * sgn; cz = Math.sin(axisA) * H * 0.28 * sgn
      R = H * (i === 0 ? 0.44 : 0.34)
    } else if (plan === 'ridge') {
      const off = (i / Math.max(1, trufN - 1) - 0.5) * H * 1.1
      cx = Math.cos(axisA) * off + rng.range(-0.08, 0.08) * H
      cz = Math.sin(axisA) * off + rng.range(-0.08, 0.08) * H
      R = H * rng.range(0.22, 0.36) * (1 - 0.25 * Math.abs(off / H))
    } else {
      const distR = isMain ? 0 : H * rng.range(0.28, 0.62) * Math.sqrt(rN)
      cx = Math.cos(ang) * distR; cz = Math.sin(ang) * distR
      R = H * (plan === 'giantGeode' ? (isMain ? 0.52 : rng.range(0.15, 0.22)) : (isMain ? rng.range(0.38, 0.46) : rng.range(0.18, 0.3)))
    }
    const cy = R * 0.66, ph = (i * 0.21) % 1
    const nu = segs(24, det, 14), nv = segs(14, det, 8)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, phi = v * Math.PI
      const nx = Math.sin(phi) * Math.cos(a), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(a)
      const [f1, f2] = cells(nx * 2.8 + i * 3.7, ny * 2.8 + i * 1.9, nz * 2.8 + i * 2.5)
      const crack = 1 - smooth(0.02, 0.18, f2 - f1)
      const wart = 0.085 * Math.sin(a * 9 + phi * 7 + i) * Math.cos(phi * 9 - a * 5)
      const rad = R * (1 + wart - 0.19 * crack)
      return [cx + nx * rad, Math.max(0, cy + ny * rad * 0.88), cz + nz * rad]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(0, ph).flex(0)
        const nx = (p[0] - cx) / R, ny = (p[1] - cy) / (R * 0.88), nz = (p[2] - cz) / R
        const [f1, f2] = cells(nx * 2.8 + i * 3.7, ny * 2.8 + i * 1.9, nz * 2.8 + i * 2.5)
        const crack = 1 - smooth(0.02, 0.2, f2 - f1)
        const shellCol = texInk(ctx, scaleC(mixc(pal.base, pal.stem, 0.28), 0.55), p, v, 0.22)
        const col = mixc(shellCol, pal.tip, crack)
        // Dark obsidian matte crust (0 glow), blazing crystalline marble veins ONLY inside fissures!
        m.skin(mix(0.16, 0.72, crack), mix(0.35, 0.96, crack), mix(0.1, 0.75, crack))
          .ink(col, ctx.ground(p) * (0.44 + 0.56 * crack))
          .glow(i % 2 === 0 ? pal.glow : pal.glow2, clamp(crack * crack * 0.92 * lit, 0, 0.92))
      },
    })

    if (i < (plan === 'giantGeode' ? 1 : 3)) {
      const cCount = plan === 'giantGeode' ? 7 : 4
      for (let k = 0; k < cCount; k++) {
        const ka = (k / cCount) * TAU + i
        const cDir = safeNorm([Math.cos(ka) * 0.45, 0.9, Math.sin(ka) * 0.45], UP)
        drawTurned(m, frame([cx + Math.cos(ka) * R * 0.18, cy + R * 0.48, cz + Math.sin(ka) * R * 0.18], cDir), R * 0.18, PROFILES.crystal, {
          sides: 5, bindFlex: 0, ph,
          paint: v => m.skin(0.68, 0.98, 0.82).ink(pal.tip, 0.92).glow(pal.glow2, clamp((0.38 + 0.52 * v) * lit, 0, 0.85)),
        })
      }
    }
  })
}

/** 32. bmcupfungus — Clustered scarlet-gold translucent goblet cup-fungi brimming with crystal spore-dew (4 plans). */
function buildCupfungus(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ bouquet: 3, chalice: 2, cascading: 2, nest: 2 }))

  drawMound(ctx, m, [0, 0, 0], H * 0.44, H * (plan === 'cascading' ? 0.22 : 0.08), H * 0.44, {
    nu: 18, nv: 6, seed: rng.range(1, 20), lobes: 6, noiseAmp: 0.22,
    paint: (u, v, p) => m.skin(0.26, 0.28, 0.06).ink(texInk(ctx, mixc(scaleC(pal.base, 0.62), pal.stem, 1 - v), p, 1 - v, 0.22), ctx.ground(p) * 0.62).glow(),
  })

  const cupN = plan === 'chalice' ? 6 : rng.int(7, 10)
  spiral(cupN, (i, rN, ang) => {
    const isMain = i === 0
    const sc = plan === 'chalice'
      ? (isMain ? 1.32 : rng.range(0.38, 0.58))
      : (isMain ? 1.05 : rng.range(0.52, 0.9) * (1.1 - 0.24 * rN))
    const distR = isMain ? 0 : H * rng.range(0.18, 0.46) * Math.sqrt(rN)
    const ph = (i * 0.19) % 1
    const sH = H * (plan === 'nest' ? rng.range(0.18, 0.36) : rng.range(0.32, 0.64)) * sc
    const foot = [Math.cos(ang) * distR * 0.55, H * 0.02, Math.sin(ang) * distR * 0.55]
    const cupBase = [Math.cos(ang) * distR, sH, Math.sin(ang) * distR]
    const maxFlex = 0.16

    const sPts = curve([foot, [mix(foot[0], cupBase[0], 0.5), sH * 0.52, mix(foot[2], cupBase[2], 0.5)], cupBase], 6)
    drawStemTube(m, sPts, {
      sides: 7, cap: 'none', radius: t => H * mix(0.035, 0.026, t) * sc, flexFn: t => t * maxFlex, ph,
      paint: (t, a, p) => m.skin(0.45, 0.55, 0.15).ink(texInk(ctx, mixc(pal.stem, pal.top, t), p, t, 0.14), ctx.ground(p) * (0.62 + 0.35 * t)).glow(),
    })

    const cupR = H * rng.range(0.16, 0.24) * sc
    const cupH = cupR * rng.range(0.95, 1.25)
    const tiltDir = safeNorm([Math.cos(ang) * (isMain ? 0.06 : plan === 'cascading' ? 0.52 : 0.34), 1.0, Math.sin(ang) * (isMain ? 0.06 : plan === 'cascading' ? 0.52 : 0.34)], UP)
    const cf = frame([cupBase[0], cupBase[1] - cupH * 0.06, cupBase[2]], tiltDir)
    const nu = segs(22, det, 12), nv = segs(12, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, scallop = 1 + 0.08 * Math.sin(a * 5 + i)
      if (v <= 0.5) {
        const s = v / 0.5, r = cupR * mix(0.16, 1.0, Math.pow(s, 0.62)) * scallop
        return [Math.cos(a) * r, cupH * s + (s > 0.8 ? 0.06 * cupH * Math.sin(a * 5 + i) : 0), Math.sin(a) * r]
      }
      const s = (v - 0.5) / 0.5, r = cupR * 0.92 * (1 - s) * scallop
      return [Math.cos(a) * r, cupH * (1 - 0.82 * Math.pow(s, 0.72)), Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const inner = v > 0.5
        const rim = Math.exp(-Math.pow((v - 0.5) / 0.075, 2))
        const outerCol = texInk(ctx, mixc(scaleC(pal.stem, 0.85), pal.top, v * 2), pt, v, 0.16)
        const innerCol = mixc(pal.disc, pal.tip, (v - 0.5) * 1.35)
        // Matte velvet outer wall (0 glow!), luminous scarlet hymenium & glowing rim inside!
        m.skin(inner ? 0.68 : 0.42, inner ? 0.92 : 0.45, inner ? 0.32 : 0.1)
          .ink(mixc(inner ? innerCol : outerCol, pal.rim, rim * 0.55), inner ? 0.72 + 0.28 * (v - 0.5) * 2 : ctx.ground(pt) * (0.58 + 0.4 * v * 2))
          .glow(pal.glow2, clamp((inner ? 0.25 + 0.42 * (v - 0.5) * 2 : 0.48 * rim) * lit, 0, 0.7))
      },
    })

    const dewP = mad(cupBase, tiltDir, cupH * 0.24)
    drawGlassOrb(ctx, m, dewP, tiltDir, cupR * 0.36, pal.tip, pal.glow2, {
      sides: 7, bindFlex: maxFlex, ph, stretch: 0.72, coreScale: 0.4, coreGlow: 0.84, outerGlow: 0.1,
    })
  })
}

/** 33. bmrusthorn — Erupting orange-gold crystalline cedar-apple rust spore-horns on woody galls (4 plans). */
function buildRusthorn(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ branch: 3, crown: 2, twinBranch: 2, leaning: 2 }))
  const barkDark = scaleC(pal.base, 0.52)
  const barkWarm = scaleC(mixc(pal.base, pal.stem, 0.55), 0.74)

  const paintWood = (t, a, p) => {
    const furrow = 0.74 + 0.26 * Math.sin(a * 5 + t * 12)
    m.skin(0.18, 0.26, 0.04).ink(texInk(ctx, mixc(barkDark, barkWarm, t * 0.8), p, t, 0.22), ctx.ground(p) * (0.48 + 0.44 * furrow)).glow()
  }

  const galls = []
  const maxPedFlex = 0.14
  if (plan === 'crown') {
    const pedPts = curve([[0, 0, 0], [H * 0.02, H * 0.24, -H * 0.02], [0, H * 0.52, 0]], 9)
    drawStemTube(m, pedPts, { sides: 9, section: (a, t) => 1 + 0.14 * Math.sin(a * 5 + t * 7), radius: t => H * mix(0.095, 0.055, t), flexFn: t => t * maxPedFlex, ph: 0, paint: paintWood })
    biomeRoots(ctx, m, H, H * 0.085, 'buttress', [[0, 0, 0]])
    galls.push({ c: [0, H * 0.54, 0], r: H * 0.24, horns: segs(26, det, 15), flex: maxPedFlex })
  } else if (plan === 'twinBranch') {
    const a = rng.range(0, TAU)
    const trunkPts = curve([[0, 0, 0], [0, H * 0.24, 0], [Math.cos(a) * H * 0.18, H * 0.62, Math.sin(a) * H * 0.18]], 9)
    const sidePts = curve([[0, H * 0.22, 0], [-Math.cos(a) * H * 0.22, H * 0.46, -Math.sin(a) * H * 0.22]], 7)
    drawStemTube(m, trunkPts, { sides: 8, radius: t => H * mix(0.085, 0.026, t), flexFn: t => t * maxPedFlex, ph: 0, paint: paintWood })
    drawStemTube(m, sidePts, { sides: 7, radius: t => H * mix(0.055, 0.022, t), flexFn: t => mix(0.04, maxPedFlex, t), ph: 0.3, paint: paintWood })
    biomeRoots(ctx, m, H, H * 0.08, 'sprawl', [[0, 0, 0]])
    galls.push({ c: evalPath(trunkPts, 0.72).p, r: H * 0.18, horns: segs(18, det, 11), flex: maxPedFlex * 0.72 })
    galls.push({ c: evalPath(sidePts, 0.76).p, r: H * 0.14, horns: segs(13, det, 8), flex: maxPedFlex * 0.76 })
  } else {
    const lean = plan === 'leaning' ? 2.4 : 1.0
    const pedPts = curve([
      [-H * 0.08 * lean, 0, H * 0.06],
      [-H * 0.02 * lean, H * 0.24, H * 0.02],
      [H * 0.04 * lean, H * 0.48, 0],
      [H * 0.12 * lean, H * 0.72, -H * 0.06],
    ], segs(10, det, 7))
    drawStemTube(m, pedPts, {
      sides: 8, cap: 'point', section: (a, t) => 1 + 0.14 * Math.sin(a * 4 + t * 8),
      radius: t => H * mix(0.086, 0.024, t), flexFn: t => t * maxPedFlex, ph: 0, paint: paintWood,
    })
    biomeRoots(ctx, m, H, H * 0.075, 'buttress', [[-H * 0.08 * lean, 0, H * 0.06]])
    galls.push({ c: evalPath(pedPts, 0.66).p, r: H * rng.range(0.18, 0.23), horns: segs(22, det, 14), flex: maxPedFlex * 0.66 })
    galls.push({ c: evalPath(pedPts, 0.36).p, r: H * rng.range(0.11, 0.14), horns: segs(10, det, 7), flex: maxPedFlex * 0.36 })
  }

  for (let gIdx = 0; gIdx < galls.length; gIdx++) {
    const g = galls[gIdx], cf = frame(g.c, UP)
    m.at(cf, g.r)
    surface(m, segs(18, det, 10), segs(11, det, 7), (u, v) => {
      const a = u * TAU, phi = v * Math.PI
      const dimple = 1 - 0.11 * Math.pow(Math.abs(Math.sin(a * 5) * Math.sin(phi * 4)), 2)
      return [Math.sin(phi) * Math.cos(a) * dimple, Math.cos(phi) * dimple, Math.sin(phi) * Math.sin(a) * dimple]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(g.flex, gIdx * 0.3).flex(0)
        const dimp = Math.pow(Math.abs(Math.sin(u * TAU * 5) * Math.sin(v * Math.PI * 4)), 2)
        m.skin(0.22, 0.35, 0.1).ink(texInk(ctx, mixc(barkDark, pal.stem, 0.35 + 0.45 * (1 - dimp)), pt, v, 0.18), 0.55 + 0.4 * (1 - dimp)).glow()
      },
    })

    for (let k = 0; k < g.horns; k++) {
      const yNorm = 1 - (k + 0.5) / g.horns * 1.65
      const phi = Math.acos(clamp(yNorm, -0.55, 0.96)), theta = k * GOLDEN + gIdx * 1.7
      const dir = safeNorm([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)], UP)
      const start = mad(g.c, dir, g.r * 0.88)
      const hLen = H * rng.range(0.24, 0.44) * (gIdx === 0 ? 1.0 : 0.74)
      const sw = perp(dir), bendDir = steer(dir, UP, rng.range(0.22, 0.48))
      const hPts = curve([
        start,
        add(mad(start, dir, hLen * 0.42), mul(sw, (k % 2 ? 1 : -1) * hLen * 0.12)),
        add(mad(start, bendDir, hLen * 0.78), mul(sw, (k % 2 ? -1 : 1) * hLen * 0.1)),
        mad(start, bendDir, hLen),
      ], segs(9, det, 5))
      const hR = g.r * rng.range(0.14, 0.2), ph = (k * 0.13 + gIdx * 0.4) % 1
      drawStemTube(m, hPts, {
        sides: 6, facets: 5, cap: 'point',
        radius: t => hR * mix(1.05, 0.12, Math.pow(t, 0.78)) * (1 + 0.18 * Math.sin(t * Math.PI)),
        flexFn: t => mix(g.flex, g.flex + 0.14, t), ph,
        paint: (t, a, pt) => m.skin(0.68, 0.9, 0.4).ink(texInk(ctx, mixc(pal.disc, pal.tip, t * 0.78), pt, t, 0.12), 0.72 + 0.28 * t).glow(k % 3 === 0 ? pal.glow2 : pal.glow, clamp((0.24 + 0.52 * t * t) * lit, 0, 0.72)),
      })
    }
  }
}

/** 34. bmmilkcap — Fluted concentric-zoned funnel milkcap mushrooms weeping glowing latex droplets (4 plans). */
function buildMilkcap(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ cluster: 3, parasol: 2, tiered: 2, twin: 2 }))
  const mushN = plan === 'twin' ? 2 : plan === 'parasol' ? 4 : rng.int(3, 5)
  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = plan === 'parasol'
      ? (isMain ? 1.18 : rng.range(0.36, 0.56))
      : plan === 'twin'
        ? (isMain ? 1.06 : 0.82)
        : (isMain ? 1.02 : rng.range(0.52, 0.82))
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.25, 0.25)
    const footR = isMain && plan !== 'twin' ? 0 : H * rng.range(0.18, 0.34)
    const mH = H * sc * (plan === 'tiered' ? mix(1.05, 0.55, i / Math.max(1, mushN - 1)) : rng.range(0.84, 1.0))
    const stipeH = mH * 0.64, stipeR = H * 0.068 * sc
    const leanR = plan === 'twin' ? H * 0.18 : isMain ? H * 0.03 : H * rng.range(0.08, 0.16)
    const ph = (i * 0.21) % 1, maxFlex = 0.18

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const sPts = curve([foot, [mix(foot[0], topP[0], 0.45), stipeH * 0.5, mix(foot[2], topP[2], 0.45)], topP], 8)
    drawStemTube(m, sPts, {
      sides: 11, cap: 'none', radius: t => stipeR * mix(1.22, 0.88, t), flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => m.skin(0.36, 0.48, 0.14).ink(texInk(ctx, mixc(scaleC(pal.base, 0.8), pal.stem, 0.3 + 0.65 * t), p, t, 0.16), ctx.ground(p) * (0.62 + 0.34 * t)).glow(),
    })

    const capR = H * (plan === 'parasol' && isMain ? 0.42 : rng.range(0.28, 0.36)) * sc
    const funnelH = capR * 0.58
    const capDir = safeNorm([Math.cos(a) * (isMain && plan !== 'twin' ? 0.06 : 0.26), 1.0, Math.sin(a) * (isMain && plan !== 'twin' ? 0.06 : 0.26)], UP)
    const cf = frame([topP[0], topP[1] - funnelH * 0.18, topP[2]], capDir)
    const nu = segs(26, det, 14), nv = segs(13, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU, wave = 1 + 0.08 * Math.sin(ang * 6 + i * 1.4)
      if (v <= 0.45) {
        const s = v / 0.45, r = mix(stipeR * 0.78, capR * wave, Math.pow(s, 0.88))
        const gill = 0.018 * capR * Math.cos(ang * 24) * smooth(0.15, 0.9, s)
        return [Math.cos(ang) * r, funnelH * Math.pow(s, 1.15) - 0.04 * capR * s + gill, Math.sin(ang) * r]
      }
      const s = (v - 0.45) / 0.55, r = capR * wave * (1 - s)
      return [Math.cos(ang) * r, funnelH * (1 - 0.88 * Math.pow(s, 0.65)) + 0.035 * capR * Math.sin(s * 18) * (1 - s), Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        if (v <= 0.46) {
          const ridge = 0.5 + 0.5 * Math.cos(u * TAU * 24)
          m.skin(0.55, 0.62, 0.22).ink(mixc(pal.stem, pal.disc, 0.35 + 0.55 * ridge), 0.65 + 0.35 * ridge).glow(pal.glow, clamp((0.12 + 0.32 * ridge) * lit, 0, 0.42))
        } else {
          const s = (v - 0.46) / 0.54, zone = 0.5 + 0.5 * Math.sin(s * 24)
          const col = texInk(ctx, mixc(scaleC(pal.top, 0.84), pal.disc, 0.2 + 0.52 * zone + 0.2 * (1 - s)), pt, s, 0.16)
          // Matte velvet concentric-zoned upper funnel cap (ZERO neon washout!)
          m.skin(0.4, 0.58, 0.24).ink(col, 0.56 + 0.42 * (1 - s * 0.65)).glow()
        }
      },
    })

    const dropN = det > 0.4 ? 10 : 6
    for (let d = 0; d < dropN; d++) {
      const da = (d / dropN) * TAU + i * 0.7, rFrac = d % 2 === 0 ? 0.78 : 0.52
      const localP = [Math.cos(da) * capR * rFrac, funnelH * Math.pow(rFrac, 1.15) - 0.02 * capR * rFrac, Math.sin(da) * capR * rFrac]
      const worldP = add(cf.o, add(mul(cf.x, localP[0]), add(mul(cf.y, localP[1]), mul(cf.z, localP[2]))))
      const dR = H * rng.range(0.018, 0.028) * sc
      drawTurned(m, frame(mad(worldP, DOWN, -dR * 0.55), DOWN), dR, PROFILES.drop, {
        sides: 6, bindFlex: maxFlex, ph,
        paint: v => m.skin(0.7, 0.98, 0.52).ink(pal.tip, 0.95).glow(d % 2 === 0 ? pal.glow : pal.glow2, clamp((0.45 + 0.45 * v) * lit, 0, 0.82)),
      })
    }
  }
}

/** 35. bmelfinsaddle — HERO OVERHAUL! Gothic fluted lacunose skeletal stipes crowned with rich dark velvet hyperbolic saddles (4 plans). */
function buildElfinsaddle(ctx, m) {
  const { rng, pal, lit, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const plan = ctx.once('plan', r => r.weighted({ gothicCluster: 3, spire: 2, twinDance: 2, crown: 2 }))
  const mushN = plan === 'spire' ? 3 : plan === 'twinDance' ? 2 : plan === 'crown' ? 6 : rng.int(3, 5)
  const boneCol = mixc(scaleC(pal.rim, 0.82), [0.68, 0.66, 0.62], 0.35)
  const cavityCol = scaleC(pal.base, 0.36)
  const velvetDark = scaleC(mixc(pal.base, pal.throat, 0.45), 0.45)
  const velvetMid = scaleC(mixc(pal.throat, pal.disc, 0.42), 0.74)

  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = plan === 'spire'
      ? (isMain ? 1.18 : rng.range(0.42, 0.62))
      : plan === 'twinDance'
        ? (isMain ? 1.06 : 0.86)
        : (isMain ? 1.02 : rng.range(0.54, 0.84))
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.24, 0.24)
    const footR = isMain && plan !== 'twinDance' && plan !== 'crown' ? 0 : H * (plan === 'crown' ? rng.range(0.22, 0.34) : rng.range(0.15, 0.28))
    const mH = H * sc * rng.range(0.86, 1.04)
    const stipeH = mH * 0.68
    const stipeR = H * 0.088 * sc
    const leanR = plan === 'twinDance' ? H * 0.22 : isMain ? H * 0.035 : H * rng.range(0.08, 0.16)
    const ph = (i * 0.23) % 1
    const maxFlex = 0.18

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const midOff = plan === 'twinDance' ? H * 0.08 * (i === 0 ? 1 : -1) : H * 0.025
    const sPts = curve([
      foot,
      [mix(foot[0], topP[0], 0.45) - Math.sin(a) * midOff, stipeH * 0.48, mix(foot[2], topP[2], 0.45) + Math.cos(a) * midOff],
      topP,
    ], segs(14, det, 8))

    // Deeply carved gothic lacunose fluted stipe (pale bone-slate ribs, dark obsidian cavities, subtle whisper-glow ONLY deep in crevices!)
    const fluteN = isMain ? 8 : 7
    drawStemTube(m, sPts, {
      sides: segs(26, det, 16), cap: 'none',
      twist: (i % 2 ? 1 : -1) * (plan === 'twinDance' ? 1.65 : 1.05),
      section: (ang, t) => {
        const rib = Math.pow(0.5 + 0.5 * Math.cos(ang * fluteN), 2.4)
        const pocket = 0.18 * Math.sin(t * 22 + ang * 3)
        return 0.52 + 0.64 * rib + pocket * (1 - rib)
      },
      radius: t => stipeR * mix(1.34, 0.68, t) * (1 + 0.1 * Math.sin(t * Math.PI)),
      flexFn: t => t * maxFlex, ph,
      paint: (t, ang, p) => {
        const rib = Math.pow(0.5 + 0.5 * Math.cos(ang * fluteN), 2.4)
        const col = texInk(ctx, mixc(cavityCol, boneCol, 0.16 + 0.8 * rib), p, t, 0.18)
        const crevice = (1 - rib) * (1 - rib)
        // ZERO neon washout — rich sculptural bone-and-shadow relief with subtle crevice shimmer!
        m.skin(0.24, 0.42, 0.12).ink(col, ctx.ground(p) * (0.34 + 0.64 * rib)).glow(pal.glow, clamp(0.18 * crevice * (0.35 + 0.65 * t) * lit, 0, 0.22))
      },
    })

    // Sculpted billowing dark-velvet 2- and 3-lobed hyperbolic saddle cap with rolled organic margin!
    const lobeCount = i % 2 === 0 ? 2 : 3
    const capR = H * rng.range(0.24, 0.34) * sc
    const capDir = safeNorm([Math.cos(a) * (isMain && plan !== 'twinDance' ? 0.05 : 0.24), 1.0, Math.sin(a) * (isMain && plan !== 'twinDance' ? 0.05 : 0.24)], UP)
    const cf = frame([topP[0], topP[1] - H * 0.025 * sc, topP[2]], capDir)
    const nu = segs(34, det, 18), nv = segs(14, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU
      const lobe = 0.68 + 0.38 * Math.abs(Math.cos(ang * lobeCount * 0.5 + i * 0.9))
      // Graceful inward rolled velvet margin at v > 0.85 so the cap looks plush and sculpted!
      const roll = smooth(0.84, 1, v)
      const rad = capR * Math.pow(v, 0.74) * lobe * (1 - 0.09 * roll)
      const saddleY = capR * 0.7 * Math.pow(v, 1.15) * Math.cos(ang * lobeCount + i * 1.1)
      const domeY = capR * 0.46 * Math.sin(v * Math.PI * 0.8)
      const fold = capR * 0.14 * v * v * Math.sin(ang * (lobeCount + 2) + v * 4.5)
      const twistA = ang + 0.48 * v * (i % 2 ? 1 : -1)
      return [Math.cos(twistA) * rad, domeY + saddleY + fold - capR * 0.1 * roll, Math.sin(twistA) * rad]
    }, {
      loop: true, thin: true,
      paint: (u, v, pt, n) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const rimLine = smooth(0.86, 1, v)
        const foldShade = 0.74 + 0.26 * clamp(n[1] * 0.5 + 0.5)
        const col = texInk(ctx, mixc(velvetDark, velvetMid, 0.22 + 0.68 * v), pt, v, 0.2)
        // Rich dark velvet interior (0 glow) + whisper-thin glowing edge rim ONLY!
        m.skin(0.32, 0.3, 0.2).ink(mixc(col, pal.rim, rimLine * 0.52), (0.42 + 0.56 * v) * foldShade).glow(i % 2 === 0 ? pal.glow : pal.glow2, clamp(0.38 * rimLine * rimLine * lit, 0, 0.42))
      },
    })
  }
}

// =================================================================================================
// DISPATCHER
// =================================================================================================
const BUILDERS = {
  bmsphagnum: buildSphagnum,
  bmhornwort: buildHornwort,
  bmbeardmoss: buildBeardmoss,
  bmliverwort: buildLiverwort,
  bmcapmoss: buildCapmoss,
  bmblisterwrack: buildBlisterwrack,
  bmcoralline: buildCoralline,
  bmsargassum: buildSargassum,
  bmdulse: buildDulse,
  bmsealettuce: buildSealettuce,
  bmbladderwort: buildBladderwort,
  bmbutterwort: buildButterwort,
  bmcorkscrew: buildCorkscrew,
  bmharpoonsnare: buildHarpoonsnare,
  bmironjaw: buildIronjaw,
  bmstaghorn: buildStaghorn,
  bmwhiskfern: buildWhiskfern,
  bmfilmyfern: buildFilmyfern,
  bmscaletree: buildScaletree,
  bmadderstongue: buildAdderstongue,
  bmsamphire: buildSamphire,
  bmchamomile: buildChamomile,
  bmdillumbel: buildDillumbel,
  bmsporemint: buildSporemint,
  bmpearlvine: buildPearlvine,
  bmwelwitschia: buildWelwitschia,
  bmcaudex: buildCaudex,
  bmpricklypear: buildPricklypear,
  bmlivingstone: buildLivingstone,
  bmbolete: buildBolete,
  bmtruffle: buildTruffle,
  bmcupfungus: buildCupfungus,
  bmrusthorn: buildRusthorn,
  bmmilkcap: buildMilkcap,
  bmelfinsaddle: buildElfinsaddle,
}

export function makeBiomeBuilder(id) {
  const fn = BUILDERS[id]
  if (!fn) throw new Error(`Unknown sparse-biome builder "${id}"`)
  return (ctx, m) => fn(ctx, m)
}
