// Sparse-Biomes & Earth-Lineage Booster Flora Engine (35 procedural alien botanical families).
// Covers 7 underrepresented botanical domains:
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
//   - Every attached organ embeds into its host anchor with identical `bind(parentFlex, ph)` and `flex(0)` (or local `flex` starting at `v = 0`).
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, spin, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]

const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]
const segs = (base, det, lo = 4) => Math.max(lo, Math.round(base * (0.52 + 0.48 * clamp(det, 0.2, 1))))

/** Evaluate point & unit tangent along a polyline at t in [0, 1]. */
function evalPath(pts, t) {
  const n = pts.length - 1
  if (n <= 0) return { p: pts[0] ?? [0, 0, 0], d: UP }
  const f = clamp(t, 0, 1) * n
  const j = Math.min(n - 1, Math.floor(f))
  const s = f - j
  return { p: lerp(pts[j], pts[j + 1], s), d: norm(sub(pts[j + 1], pts[j])) }
}

/** Grounded root pass supporting multiple origins. */
function biomeRoots(ctx, m, H, r = H * 0.08, style = 'web', origins = [[0, 0, 0]]) {
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.16, o[2]], r: r * 0.55, t: 0.2, flex: 0.06, phase: 0, len: H * 0.16, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  const fn = ROOTS[style] ?? ROOTS.web
  fn(ctx.fork('roots'), m.at().flex(0).glow(), { limbs, tips: [], height: H, length: H })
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
    const s = (u - 0.5) * 2 // -1..1 across blade width
    const w = width(f.t)
    const ang = twist * f.t
    const ca = Math.cos(ang), sa = Math.sin(ang)
    const rx = add(mul(f.x, ca), mul(f.z, sa))
    const rz = sub(mul(f.z, ca), mul(f.x, sa))
    const edge = Math.abs(s)
    const wave = ruffle * edge * edge * Math.sin(f.t * TAU * ruffleFreq + s * 1.4)
    const cup = -arch * s * s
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
 * Every vertex binds cleanly to `bindFlex` with `m.root(p, UP, false)` -> 0% tear in winter/breathing/beating/sway!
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
 * Grounded skin-rooted mound / cushion / pillow / thallus dome touching y = 0.
 * Returns surface evaluator `surf(ang, rNorm)` -> { p, n } so children plant directly on its skin with 0 gap.
 */
function drawMound(m, center, rx, ry, rz, {
  nu = 20,
  nv = 9,
  seed = 1,
  lobes = 5,
  lobeAmp = 0.14,
  noiseAmp = 0.14,
  flatTop = 0,
  paint,
} = {}) {
  m.at()
  const sx = seed * 3.17, sz = seed * 5.41
  const evalPos = (u, v) => {
    const a = u * TAU
    const rN = Math.sin(v * Math.PI * 0.5) // 0 at apex .. 1 at ground rim
    const yBase = Math.cos(v * Math.PI * 0.5)
    const lobe = 1 + lobeAmp * Math.sin(a * lobes + seed * 2.1) * smooth(0.15, 0.9, rN)
    const nVal = noise(Math.cos(a) * rN * 2.4 + sx, yBase * 2.4, Math.sin(a) * rN * 2.4 + sz)
    const bump = 1 + noiseAmp * nVal * (1 - smooth(0.82, 1, v))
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
    // Match surface() quad(a, d, c, b) triangulation: (a, d, c) when sv >= su else (a, c, b)
    let p, n
    if (sv >= su) {
      p = [a[0] + (d[0] - a[0]) * sv + (c[0] - d[0]) * su, a[1] + (d[1] - a[1]) * sv + (c[1] - d[1]) * su, a[2] + (d[2] - a[2]) * sv + (c[2] - d[2]) * su]
      n = norm(cross(sub(d, a), sub(c, d)))
    } else {
      p = [a[0] + (b[0] - a[0]) * su + (c[0] - b[0]) * sv, a[1] + (b[1] - a[1]) * su + (c[1] - b[1]) * sv, a[2] + (b[2] - a[2]) * su + (c[2] - b[2]) * sv]
      n = norm(cross(sub(c, b), sub(b, a)))
    }
    return { p, n: n[1] < 0 ? mul(n, -1) : n }
  }
}

/**
 * Translucent glass droplet / orb / pearl / air-bladder with optional glowing inner core.
 * Embeds base cleanly into `pos` along `-dir` and binds tightly to `parentFlex` with 0% tear.
 */
function drawGlassOrb(m, pos, dir, r, outerCol, glowCol, {
  sides = 8,
  bindFlex = 0,
  ph = 0,
  stretch = 1.0,
  coreScale = 0.48,
  coreGlow = 0.85,
  outerGlow = 0.25,
  soft = 0.65,
  gloss = 0.95,
  pearl = 0.45,
} = {}) {
  const d = norm(dir)
  const f = frame(mad(pos, d, -r * 0.25), d)
  if (coreScale > 0) {
    // Anchored teardrop-nucleus rooted right at [0, 0, 0] so it physically connects to the orb base (0 static float!)
    const coreProf = [[0, 0], [0.28, 0.08], [0.22, 0.38], [coreScale * 0.85, 0.72 * stretch], [coreScale, 1.05 * stretch], [coreScale * 0.72, 1.42 * stretch], [0, 1.62 * stretch]]
    drawTurned(m, f, r, coreProf, {
      sides: Math.max(5, sides - 2),
      bindFlex,
      ph,
      paint: v => m.skin(0.35, 0.7, 0.2).ink(glowCol, 0.95).glow(glowCol, coreGlow * (0.65 + 0.35 * Math.sin(v * Math.PI))),
    })
  }
  const prof = PROFILES.ball.map(([pr, py]) => [pr, py * stretch])
  drawTurned(m, f, r, prof, {
    sides,
    bindFlex,
    ph,
    glass: true,
    paint: v => m.skin(soft, gloss, pearl).ink(outerCol, 0.92).glow(glowCol, outerGlow * (0.4 + 0.6 * v)),
  })
}

/** Crisp botanical star / daisy / spurred blossom anchored at `pos` with zero-tear bind. */
function drawStarBloom(m, pos, dir, R, petals, petalCol, centerCol, glowCol, {
  bindFlex = 0,
  ph = 0,
  cup = 0.25,
  width = 0.34,
  reflex = 0,
  domeH = 0.35,
  sides = 6,
} = {}) {
  const f = frame(pos, norm(dir))
  // Central glowing dome receptacle (skin-rooted for 0% winter/beating tear)
  drawTurned(m, f, R * 0.34, [[0.55, -0.15], [0.95, 0.15], [1.0, 0.8 * domeH + 0.25], [0.65, 1.4 * domeH + 0.35], [0, 1.85 * domeH + 0.4]], {
    sides,
    bindFlex,
    ph,
    paint: v => m.skin(0.28, 0.65, 0.15).ink(mixc(centerCol, glowCol, v * 0.55), 0.75 + 0.25 * v).glow(glowCol, 0.35 + 0.55 * v),
  })
  // Radiating petals (skin-rooted for 0% winter/beating tear)
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU
    const pf = spin(f, a)
    m.at(pf, R)
    surface(m, 3, 5, (u, v) => {
      const s = (u - 0.5) * 2
      const w = width * Math.sin(Math.pow(v, 0.72) * Math.PI) * (1 - 0.15 * v)
      const r = 0.08 + v * 0.96
      const y = cup * v * 0.45 - reflex * v * v * 0.55 + (1 - s * s) * 0.05 * v
      return [r, y, s * w]
    }, {
      thin: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        m.skin(0.55, 0.5, 0.25).ink(mixc(centerCol, petalCol, smooth(0.05, 0.4, v)), 0.78 + 0.22 * v).glow(glowCol, 0.15 + 0.45 * v * v)
      },
    })
  }
}

// =================================================================================================
// DOMAIN 1: ALIEN MOSSES, HORNWORTS & BOG MICRO-WORLDS (5 families)
// =================================================================================================

/** 1. bmsphagnum — Crystal-dew sphagnum bog dome cradling glowing translucent water-droplet stars. */
function buildSphagnum(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rx = H * rng.range(0.68, 0.88), ry = H * rng.range(0.55, 0.72), rz = rx * rng.range(0.88, 1.12)
  const seed = rng.range(1, 50)
  const baseCol = mixc(pal.base, pal.stem, 0.35)
  const mossMid = mixc(pal.stem, pal.top, 0.65)
  const mossTip = mixc(pal.disc, pal.rim, 0.5)

  // Plush multi-lobed bog dome
  const surf = drawMound(m, [0, 0, 0], rx, ry, rz, {
    nu: segs(24, det, 14),
    nv: segs(11, det, 7),
    seed,
    lobes: rng.int(5, 8),
    lobeAmp: 0.16,
    noiseAmp: 0.18,
    paint: (u, v, p) => {
      const h = clamp(p[1] / ry, 0, 1)
      const patch = 0.5 + 0.5 * noise(p[0] * 6, p[1] * 6, p[2] * 6)
      m.skin(0.45, 0.3, 0.12).ink(mixc(baseCol, mossMid, h * 0.7 + patch * 0.3), 0.55 + 0.45 * h).glow(pal.glow, 0.08 * h * patch)
    },
  })

  // Secondary shoulder mounds hugging the main cushion
  const subCount = rng.int(3, 5)
  for (let i = 0; i < subCount; i++) {
    const a = (i / subCount) * TAU + rng.range(-0.3, 0.3)
    const d = rx * rng.range(0.52, 0.72)
    drawMound(m, [Math.cos(a) * d, 0, Math.sin(a) * d], rx * 0.42, ry * rng.range(0.38, 0.56), rx * 0.4, {
      nu: segs(14, det, 10),
      nv: segs(7, det, 5),
      seed: seed + i * 7.1,
      lobes: 4,
      lobeAmp: 0.14,
      noiseAmp: 0.15,
      paint: (u, v, p) => {
        const h = clamp(p[1] / (ry * 0.55), 0, 1)
        m.skin(0.45, 0.3, 0.1).ink(mixc(baseCol, mossMid, 0.25 + 0.65 * h), 0.55 + 0.45 * h).glow(pal.glow, 0.06 * h)
      },
    })
  }

  // Dense sphagnum star-headed capitula rosettes across the cushion
  const tuftCount = segs(46, det, 22)
  spiral(tuftCount, (i, rN, ang) => {
    const { p, n } = surf(ang, rN * 0.88)
    const sz = H * rng.range(0.055, 0.095) * (1.15 - 0.35 * rN)
    const f = frame(p, steer(n, UP, 0.35))
    const arms = 5
    for (let k = 0; k < arms; k++) {
      const pf = spin(f, (k / arms) * TAU + i * 0.7)
      m.at(pf, sz)
      surface(m, 2, 3, (u, v) => {
        const s = (u - 0.5) * 2
        const w = 0.28 * Math.sin(Math.max(0.08, v) * Math.PI)
        return [v * 1.1, -0.32 * (1 - v) + 0.45 * v - 0.18 * v * v + (1 - s * s) * 0.08, s * w]
      }, {
        thin: true,
        paint: (u, v, pt) => {
          m.root(pt, UP, false).bind(0, (i * 0.13) % 1).flex(0)
          m.skin(0.55, 0.4, 0.2).ink(mixc(mossMid, mossTip, v), 0.7 + 0.3 * v).glow(pal.glow, 0.12 + 0.32 * v * v)
        },
      })
    }
  })

  // Translucent crystal water-droplet stars cradled on raised moss cups
  const dewCount = segs(14, det, 8)
  spiral(dewCount, (i, rN, ang) => {
    const { p, n } = surf(ang + 0.4, rN * 0.78)
    const dir = steer(n, UP, 0.45)
    const orbR = H * rng.range(0.058, 0.105) * (1.18 - 0.4 * rN)
    const cupTop = mad(p, dir, orbR * 0.55)
    // Raised mossy pedestal cup holding the droplet
    drawStemTube(m, [mad(p, dir, -orbR * 0.75), cupTop], {
      sides: 6,
      radius: t => orbR * mix(0.45, 0.68, t),
      flexFn: () => 0,
      paint: t => m.skin(0.4, 0.4, 0.15).ink(mixc(mossMid, mossTip, t), 0.75 + 0.2 * t).glow(pal.glow, 0.15 * t),
    })
    // Glowing water-droplet star with crystalline core
    drawGlassOrb(m, cupTop, dir, orbR, pal.rim, i % 3 === 0 ? pal.glow2 : pal.glow, {
      sides: segs(10, det, 7),
      bindFlex: 0,
      ph: (i * 0.19) % 1,
      stretch: 1.08,
      coreScale: 0.46,
      coreGlow: 0.95,
      outerGlow: 0.38,
      soft: 0.75,
      gloss: 0.98,
      pearl: 0.65,
    })
    // Tiny crystal star spikes peeking from the droplet crown
    const f = frame(mad(cupTop, dir, orbR * 0.72), dir)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + i
      const sd = norm(add(mul(f.x, Math.cos(a) * 0.7), add(mul(f.z, Math.sin(a) * 0.7), mul(dir, 0.7))))
      drawTurned(m, frame(mad(cupTop, dir, orbR * 0.72), sd), orbR * 0.35, PROFILES.crystal, {
        sides: 4,
        bindFlex: 0,
        ph: (i * 0.19) % 1,
        paint: v => m.skin(0.65, 0.95, 0.7).ink(pal.tip, 0.95).glow(pal.glow2, 0.55 + 0.45 * v),
      })
    }
  })
}

/** 2. bmhornwort — Twisting emerald-and-gold splitting hornwort spore-antler forest. */
function buildHornwort(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rad = H * rng.range(0.52, 0.68)
  const seed = rng.range(1, 50)

  // Low ruffled translucent emerald thallus rosette hugging ground
  const surf = drawMound(m, [0, 0, 0], rad, H * 0.14, rad, {
    nu: segs(26, det, 16),
    nv: segs(8, det, 5),
    seed,
    lobes: rng.int(7, 11),
    lobeAmp: 0.28,
    noiseAmp: 0.2,
    flatTop: 0.6,
    paint: (u, v, p) => {
      const rN = Math.hypot(p[0], p[2]) / rad
      m.skin(0.55, 0.45, 0.18).ink(mixc(pal.base, pal.top, 0.35 + 0.55 * rN), 0.6 + 0.4 * (1 - v)).glow(pal.glow, 0.14 * rN)
    },
  })

  // Twisting emerald-and-gold splitting hornwort sporophyte antlers
  const hornCount = segs(18, det, 11)
  spiral(hornCount, (i, rN, ang) => {
    const { p } = surf(ang, rN * 0.78)
    const ph = (i * 0.17) % 1
    const hLen = H * rng.range(0.58, 1.05) * (1.15 - 0.45 * rN)
    const lean = rN * 0.38 + rng.range(0.05, 0.22)
    const baseR = H * rng.range(0.018, 0.028)
    const splitT = rng.range(0.38, 0.56)
    const twistDir = i % 2 === 0 ? 1 : -1
    const maxFlex = 0.28 + 0.14 * (hLen / H)

    // Basal involucre sheath cup rooted cleanly into the thallus mat (y = 0)
    const sheathTop = [p[0], p[1] + hLen * 0.12, p[2]]
    drawStemTube(m, [[p[0], 0, p[2]], sheathTop], {
      sides: 6,
      cap: 'none',
      radius: t => baseR * mix(1.85, 1.15, t),
      flexFn: t => t * maxFlex * 0.12,
      ph,
      paint: t => m.skin(0.5, 0.45, 0.15).ink(mixc(pal.stem, pal.top, t), 0.72 + 0.2 * t).glow(pal.glow, 0.1 * t),
    })

    // Unsplit lower horn shaft up to splitT
    const lowPts = []
    const lowN = segs(7, det, 4)
    for (let k = 0; k <= lowN; k++) {
      const u = k / lowN
      const t = u * splitT
      const sw = Math.sin(t * 5.2 + i) * H * 0.045 * t
      lowPts.push([
        p[0] + Math.cos(ang) * lean * hLen * t + Math.cos(ang + 1.57) * sw,
        p[1] + hLen * t,
        p[2] + Math.sin(ang) * lean * hLen * t + Math.sin(ang + 1.57) * sw,
      ])
    }
    drawStemTube(m, lowPts, {
      sides: 6,
      cap: 'none',
      radius: t => baseR * mix(1.05, 0.85, t),
      flexFn: t => t * splitT * maxFlex,
      ph,
      paint: t => m.skin(0.45, 0.55, 0.2).ink(mixc(pal.top, pal.disc, t * 0.6), 0.75 + 0.25 * t).glow(pal.glow, 0.12 + 0.28 * t),
    })

    const joint = lowPts[lowPts.length - 1]
    const jointFlex = splitT * maxFlex
    const jDir = norm(sub(joint, lowPts[lowPts.length - 2]))
    const sideAx = perp(jDir)
    const sideAx2 = cross(jDir, sideAx)

    // Twin splitting golden-glowing twisting spore-antler valves!
    const upN = segs(9, det, 5)
    for (const sign of [-1, 1]) {
      const vPts = []
      for (let k = 0; k <= upN; k++) {
        const u = k / upN
        const spread = H * 0.095 * Math.pow(u, 1.35)
        const tw = u * TAU * 0.85 * twistDir
        const radial = add(mul(sideAx, Math.cos(tw) * sign), mul(sideAx2, Math.sin(tw) * sign))
        const rise = hLen * (1 - splitT) * u
        vPts.push(add(mad(joint, jDir, rise), mul(radial, spread)))
      }
      drawStemTube(m, vPts, {
        sides: 5,
        flat: 0.45,
        twist: twistDir * 2.2,
        cap: 'point',
        radius: u => baseR * mix(0.72, 0.16, u),
        flexFn: u => mix(jointFlex, maxFlex, u),
        ph,
        paint: u => m.skin(0.38, 0.65, 0.35).ink(mixc(pal.disc, pal.tip, u), 0.8 + 0.2 * u).glow(pal.glow2, 0.32 + 0.68 * u),
      })
    }

    // Central luminous golden columella spore-filament between the split valves
    const colPts = [
      joint,
      mad(joint, jDir, hLen * (1 - splitT) * 0.42),
      mad(joint, steer(jDir, UP, 0.4), hLen * (1 - splitT) * 0.82),
    ]
    drawStemTube(m, colPts, {
      sides: 4,
      cap: 'point',
      radius: u => baseR * mix(0.28, 0.08, u),
      flexFn: u => mix(jointFlex, maxFlex * 0.92, u),
      ph,
      paint: u => m.skin(0.3, 0.8, 0.4).ink(pal.tip, 1).glow(pal.glow, 0.55 + 0.45 * u),
    })
  })
}

/** 3. bmbeardmoss — Bioluminescent pale beard-moss chandelier draping from gnarled arched roots. */
function buildBeardmoss(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const archCount = rng.int(3, 4)
  const boughPtsAll = []

  // Gnarled arched root-boughs rising solidly from y = 0 into a cantilevered chandelier canopy
  const origins = []
  for (let i = 0; i < archCount; i++) {
    const a = (i / archCount) * TAU + rng.range(-0.25, 0.25)
    const footR = H * rng.range(0.24, 0.36)
    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    origins.push(foot)
    const midR = H * rng.range(0.14, 0.26)
    const apexH = H * rng.range(0.76, 0.98)
    const reachR = H * rng.range(0.36, 0.54)
    const outA = a + rng.range(0.6, 1.3)
    const ctrl = [
      foot,
      [Math.cos(a) * footR * 0.72, apexH * 0.42, Math.sin(a) * footR * 0.72],
      [Math.cos(a + 0.3) * midR, apexH * 0.88, Math.sin(a + 0.3) * midR],
      [Math.cos(outA) * reachR * 0.65, apexH * 0.98, Math.sin(outA) * reachR * 0.65],
      [Math.cos(outA) * reachR, apexH * 0.78, Math.sin(outA) * reachR],
    ]
    const pts = curve(ctrl, segs(14, det, 9))
    const baseRad = H * rng.range(0.048, 0.068)
    const maxFlex = 0.22
    const ph = (i * 0.27) % 1
    drawStemTube(m, pts, {
      sides: segs(9, det, 6),
      section: (ang, t) => 1 + 0.14 * Math.sin(ang * 4 + t * 9 + i),
      radius: t => baseRad * mix(1.35, 0.22, Math.pow(t, 0.78)),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.2, 0.35, 0.05).ink(mixc(pal.base, pal.stem, t * 0.85), 0.55 + 0.35 * t).glow(pal.glow, 0.06 * smooth(0.4, 1, t)),
    })
    boughPtsAll.push({ pts, maxFlex, ph, baseRad })
  }
  biomeRoots(ctx, m, H, H * 0.065, 'web', origins)

  // Cascading bioluminescent pale beard-moss tassels hanging downward from the arches
  const strandPerBough = segs(11, det, 7)
  for (let b = 0; b < boughPtsAll.length; b++) {
    const { pts, maxFlex, ph, baseRad } = boughPtsAll[b]
    for (let s = 0; s < strandPerBough; s++) {
      const t = mix(0.32, 0.96, s / Math.max(1, strandPerBough - 1))
      const { p } = evalPath(pts, t)
      const parentFlex = t * maxFlex
      const dropLen = Math.min(p[1] * rng.range(0.55, 0.88), H * rng.range(0.34, 0.72))
      if (dropLen < H * 0.12) continue
      const offA = rng.range(0, TAU)
      const anchor = [p[0], p[1], p[2]]
      const sw = H * rng.range(0.018, 0.042)
      const nPts = segs(8, det, 5)
      const sPts = []
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        sPts.push([
          anchor[0] + Math.sin(u * 5.5 + s * 1.9 + b) * sw * u,
          anchor[1] - dropLen * u,
          anchor[2] + Math.cos(u * 4.8 + s * 2.3 + b) * sw * u,
        ])
      }
      const strandR = H * rng.range(0.0085, 0.015)
      drawStemTube(m, sPts, {
        sides: 5,
        cap: 'point',
        radius: u => strandR * (1 - 0.72 * u) * (1 + 0.35 * Math.sin(u * 14 + s)),
        flexFn: u => mix(parentFlex, parentFlex + 0.14, u),
        ph,
        paint: u => m.skin(0.65, 0.45, 0.35).ink(mixc(pal.disc, pal.thread, u), 0.78 + 0.22 * u).glow(u > 0.55 ? pal.glow2 : pal.glow, 0.25 + 0.65 * u),
      })
      // Forked side-wisps branching off the tassel
      for (let w = 0; w < 2; w++) {
        const wt = 0.28 + w * 0.32
        const wp = evalPath(sPts, wt).p
        const wa = offA + (w === 0 ? 1.1 : -1.1)
        const wLen = dropLen * rng.range(0.28, 0.44)
        const wPts = [
          wp,
          [wp[0] + Math.cos(wa) * wLen * 0.22, wp[1] - wLen * 0.48, wp[2] + Math.sin(wa) * wLen * 0.22],
          [wp[0] + Math.cos(wa) * wLen * 0.28, wp[1] - wLen, wp[2] + Math.sin(wa) * wLen * 0.28],
        ]
        const wFlex0 = mix(parentFlex, parentFlex + 0.14, wt)
        drawStemTube(m, wPts, {
          sides: 4,
          cap: 'point',
          radius: u => strandR * 0.58 * (1 - 0.8 * u),
          flexFn: u => mix(wFlex0, wFlex0 + 0.08, u),
          ph,
          paint: u => m.skin(0.68, 0.45, 0.35).ink(mixc(pal.rim, pal.tip, u), 0.85 + 0.15 * u).glow(pal.glow, 0.35 + 0.55 * u),
        })
      }
    }
  }
}

/** 4. bmliverwort — Terraced umbrella-capped gemma-cup liverwort carpet. */
function buildLiverwort(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rad = H * rng.range(0.75, 0.95)
  const seed = rng.range(1, 50)

  // Grounded terraced mossy core mat
  const surf = drawMound(m, [0, 0, 0], rad * 0.65, H * 0.14, rad * 0.65, {
    nu: segs(20, det, 12),
    nv: segs(7, det, 5),
    seed,
    lobes: 6,
    lobeAmp: 0.18,
    noiseAmp: 0.14,
    flatTop: 0.7,
    paint: (u, v, p) => m.skin(0.4, 0.35, 0.1).ink(mixc(pal.base, pal.stem, 0.4 + 0.5 * (1 - v)), 0.65 + 0.3 * (1 - v)).glow(pal.glow, 0.08 * (1 - v)),
  })

  // Overlapping terraced dichotomously-forked scaly thallus ribbons radiating outward
  const ribbonCount = segs(12, det, 8)
  const cupSites = []
  for (let i = 0; i < ribbonCount; i++) {
    const a = (i / ribbonCount) * TAU + rng.range(-0.15, 0.15)
    const tier = i % 2
    const rLen = rad * rng.range(0.65, 1.05) * (tier === 0 ? 1.0 : 0.72)
    const y0 = tier === 0 ? H * 0.06 : H * 0.12
    const pts = [
      [Math.cos(a) * rad * 0.12, y0, Math.sin(a) * rad * 0.12],
      [Math.cos(a) * rLen * 0.48, y0 + H * 0.03, Math.sin(a) * rLen * 0.48],
      [Math.cos(a) * rLen * 0.82, y0 * 0.75 + H * 0.02, Math.sin(a) * rLen * 0.82],
      [Math.cos(a) * rLen, H * 0.04, Math.sin(a) * rLen],
    ]
    const wMax = H * rng.range(0.11, 0.16)
    drawRibbon(m, pts, {
      nu: 5,
      width: t => wMax * (0.45 + 0.55 * Math.sin(Math.pow(t, 0.7) * Math.PI * 0.92)),
      arch: -0.25,
      ruffle: 0.22,
      ruffleFreq: 4,
      thin: true,
      flexFn: () => 0,
      paint: (u, v, t) => {
        const edge = Math.abs(u - 0.5) * 2
        m.skin(0.45, 0.45, 0.18).ink(mixc(pal.stem, pal.disc, 0.3 + 0.55 * t + 0.15 * edge), 0.65 + 0.35 * t).glow(pal.glow, 0.1 + 0.28 * edge * t)
      },
    })
    // Record gemma-cup site on upper ribbon face
    if (i % 2 === 0 || cupSites.length < 7) {
      const cp = evalPath(pts, rng.range(0.35, 0.68)).p
      cupSites.push([cp[0], cp[1], cp[2]])
    }
  }

  // Scalloped glowing gemma cups holding shimmering micro-gemmae jewels
  for (let i = 0; i < cupSites.length; i++) {
    const cp = cupSites[i]
    const cupR = H * rng.range(0.055, 0.082)
    m.at(frame([cp[0], Math.max(0, cp[1] - cupR * 0.25), cp[2]], UP), cupR)
    surface(m, segs(12, det, 8), 5, (u, v) => {
      const a = u * TAU
      const r = mix(0.38, 1.05, Math.pow(v, 0.7)) * (1 + 0.12 * Math.sin(a * 7))
      const y = v * 0.95 + (v > 0.85 ? 0.12 * Math.sin(a * 7) : 0)
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true,
      thin: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(0, (i * 0.19) % 1).flex(0)
        m.skin(0.55, 0.55, 0.25).ink(mixc(pal.top, pal.rim, v), 0.7 + 0.3 * v).glow(pal.glow, 0.25 + 0.55 * v * v)
      },
    })
    // Luminous gemmae jewels inside the cup
    for (let g = 0; g < 4; g++) {
      const ga = (g / 4) * TAU + i
      const gr = cupR * 0.3
      drawTurned(m, frame([cp[0] + Math.cos(ga) * gr, Math.max(0, cp[1] - cupR * 0.08), cp[2] + Math.sin(ga) * gr], UP), cupR * 0.24, PROFILES.bead, {
        sides: 5,
        bindFlex: 0,
        ph: (i * 0.19) % 1,
        paint: () => m.skin(0.6, 0.85, 0.4).ink(pal.tip, 1).glow(pal.glow2, 0.85),
      })
    }
  }

  // Towering umbrella-capped archegoniophores (iconic 9-rayed liverwort star-umbrellas!)
  const umbCount = segs(12, det, 8)
  spiral(umbCount, (i, rN, ang) => {
    const { p } = surf(ang + 0.2, rN * 0.82)
    const ph = (i * 0.21) % 1
    const sH = H * rng.range(0.52, 0.96) * (1.14 - 0.4 * rN)
    const topPos = [p[0] + Math.cos(ang) * H * 0.08 * rN, p[1] + sH, p[2] + Math.sin(ang) * H * 0.08 * rN]
    const midPos = [mix(p[0], topPos[0], 0.5) + Math.sin(i * 2.1) * H * 0.025, p[1] + sH * 0.52, mix(p[2], topPos[2], 0.5)]
    const pts = curve([[p[0], 0, p[2]], midPos, topPos], segs(7, det, 4))
    const maxFlex = 0.24
    const sR = H * rng.range(0.012, 0.019)
    drawStemTube(m, pts, {
      sides: 6,
      radius: t => sR * mix(1.3, 0.85, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.55, 0.55, 0.2).ink(mixc(pal.top, pal.rim, t), 0.75 + 0.25 * t).glow(pal.glow, 0.18 + 0.35 * t),
    })

    // Umbrella star-cap (central boss + 9 drooping radiating finger-rays)
    const capR = H * rng.range(0.095, 0.145) * (1.1 - 0.25 * rN)
    const capF = frame(topPos, UP)
    drawTurned(m, capF, capR * 0.48, [[0.35, -0.1], [0.95, 0.15], [1.0, 0.45], [0.65, 0.75], [0, 0.9]], {
      sides: 9,
      bindFlex: maxFlex,
      ph,
      paint: v => m.skin(0.5, 0.5, 0.2).ink(mixc(pal.top, pal.disc, v), 0.78 + 0.22 * v).glow(pal.glow, 0.25 + 0.4 * (1 - v)),
    })
    const rays = 9
    for (let k = 0; k < rays; k++) {
      const ra = (k / rays) * TAU + i * 0.4
      const rPts = [
        [topPos[0], topPos[1] + capR * 0.12, topPos[2]],
        [topPos[0] + Math.cos(ra) * capR * 0.62, topPos[1] + capR * 0.06, topPos[2] + Math.sin(ra) * capR * 0.62],
        [topPos[0] + Math.cos(ra) * capR * 1.05, topPos[1] - capR * 0.28, topPos[2] + Math.sin(ra) * capR * 1.05],
      ]
      drawStemTube(m, rPts, {
        sides: 5,
        cap: 'round',
        radius: u => capR * mix(0.16, 0.07, u),
        flexFn: () => maxFlex,
        ph,
        paint: u => m.skin(0.5, 0.55, 0.25).ink(mixc(pal.disc, pal.rim, u), 0.8 + 0.2 * u).glow(pal.glow2, 0.3 + 0.55 * u),
      })
    }
  })
}

/** 5. bmcapmoss — Towering glowing lantern spore-capsule micro-forest rising from a velvet moss pillow. */
function buildCapmoss(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rx = H * rng.range(0.56, 0.72), ry = H * rng.range(0.26, 0.36)
  const seed = rng.range(1, 50)

  // Velvet multi-mound moss pillow
  const surf = drawMound(m, [0, 0, 0], rx, ry, rx * rng.range(0.9, 1.1), {
    nu: segs(22, det, 14),
    nv: segs(9, det, 6),
    seed,
    lobes: 6,
    lobeAmp: 0.15,
    noiseAmp: 0.16,
    paint: (u, v, p) => {
      const h = clamp(p[1] / ry, 0, 1)
      m.skin(0.38, 0.22, 0.08).ink(mixc(pal.base, pal.stem, 0.25 + 0.7 * h), 0.5 + 0.45 * h).glow(pal.glow, 0.06 * h)
    },
  })

  // Tiny velvet phyllid needle-tufts covering the pillow
  const tuftN = segs(34, det, 18)
  spiral(tuftN, (i, rN, ang) => {
    const { p, n } = surf(ang, rN * 0.9)
    const f = frame(mad(p, n, -H * 0.032), steer(n, UP, 0.4))
    drawTurned(m, f, H * rng.range(0.038, 0.06), [[0.55, 0], [0.85, 0.45], [0.35, 1.15], [0, 1.65]], {
      sides: 5,
      section: a => 1 + 0.38 * Math.cos(a * 5),
      bindFlex: 0,
      ph: (i * 0.11) % 1,
      paint: v => m.skin(0.45, 0.3, 0.1).ink(mixc(pal.stem, pal.top, v), 0.65 + 0.35 * v).glow(pal.glow, 0.12 * v),
    })
  })

  // Towering slender copper-amber seta stalks crowned with glowing nodding lantern spore-capsules
  const capCount = segs(22, det, 13)
  spiral(capCount, (i, rN, ang) => {
    const { p } = surf(ang + 0.3, rN * 0.8)
    const ph = (i * 0.19) % 1
    const sH = H * rng.range(0.56, 0.96) * (1.12 - 0.34 * rN)
    const lean = H * rng.range(0.08, 0.22) * (0.3 + 0.8 * rN)
    const maxFlex = 0.3
    const tipP = [p[0] + Math.cos(ang) * lean, p[1] + sH, p[2] + Math.sin(ang) * lean]
    const neckP = [tipP[0] + Math.cos(ang) * H * 0.055, tipP[1] - H * 0.035, tipP[2] + Math.sin(ang) * H * 0.055]
    const pts = curve([
      [p[0], Math.max(0, p[1] - H * 0.014), p[2]],
      [p[0], p[1] + H * 0.01, p[2]],
      [mix(p[0], tipP[0], 0.45), p[1] + sH * 0.55, mix(p[2], tipP[2], 0.45)],
      [tipP[0] - Math.cos(ang) * H * 0.015, tipP[1] + H * 0.035, tipP[2] - Math.sin(ang) * H * 0.015],
      neckP,
    ], segs(9, det, 6))
    const setaR = H * rng.range(0.009, 0.013)
    drawStemTube(m, pts, {
      sides: 5,
      cap: 'none',
      radius: t => setaR * mix(1.3, 0.75, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.3, 0.65, 0.2).ink(mixc(pal.top, pal.disc, t), 0.72 + 0.25 * t).glow(pal.glow, 0.12 + 0.25 * t),
    })

    // Fluted glowing lantern spore-capsule nodding at the crook of the seta
    const nodDir = norm([Math.cos(ang) * 0.85, -0.55, Math.sin(ang) * 0.85])
    const capSz = H * rng.range(0.055, 0.082) * (1.08 - 0.25 * rN)
    const capF = frame(mad(neckP, nodDir, -capSz * 0.18), nodDir)
    // Inner glowing lantern urn
    drawTurned(m, capF, capSz, [[0.22, 0], [0.45, 0.3], [0.92, 0.95], [0.95, 1.55], [0.68, 2.05], [0.42, 2.25], [0, 2.3]], {
      sides: segs(8, det, 6),
      section: a => 1 + 0.14 * Math.cos(a * 6),
      bindFlex: maxFlex,
      ph,
      paint: v => m.skin(0.65, 0.75, 0.35).ink(mixc(pal.disc, pal.tip, v), 0.85 + 0.15 * v).glow(i % 2 === 0 ? pal.glow : pal.glow2, 0.45 + 0.55 * Math.sin(v * Math.PI)),
    })
    // Pointed golden calyptra hood / operculum beak at tip of lantern
    drawTurned(m, frame(mad(neckP, nodDir, capSz * 1.75), nodDir), capSz * 0.68, [[0.82, 0], [0.62, 0.4], [0.22, 1.15], [0, 1.75]], {
      sides: 6,
      bindFlex: maxFlex,
      ph,
      paint: v => m.skin(0.4, 0.7, 0.3).ink(mixc(pal.rim, pal.tip, v), 0.9).glow(pal.glow2, 0.4 + 0.5 * v),
    })
  })
}

// =================================================================================================
// DOMAIN 2: DEEP-OCEAN & ALIEN SEAWEEDS (5 families, water: true)
// =================================================================================================

/** 6. bmblisterwrack — Translucent floating gas-blister kelp curtain studded with glowing air-pods. */
function buildBlisterwrack(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Clinging rocky holdfast disc at seabed y = 0
  drawMound(m, [0, 0, 0], H * 0.15, H * 0.08, H * 0.15, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5, lobeAmp: 0.22,
    paint: (u, v) => m.skin(0.25, 0.55, 0.15).ink(mixc(pal.base, pal.stem, 1 - v), 0.65 + 0.3 * (1 - v)),
  })
  biomeRoots(ctx, m, H, H * 0.06, 'web', [[0, 0, 0]])

  const frondN = rng.int(5, 7)
  for (let i = 0; i < frondN; i++) {
    const a = (i / frondN) * TAU + rng.range(-0.22, 0.22)
    const ph = (i * 0.19) % 1
    const fH = H * rng.range(0.68, 1.05)
    const spread = H * rng.range(0.18, 0.34)
    const maxFlex = 0.48

    // Build main undulating ribbon path up to fork point (t = 0.52)
    const buildBranch = (start, baseA, bLen, flex0, flex1, wScale, depth) => {
      const nPts = segs(10, det, 6)
      const pts = []
      const sw = H * 0.065 * (depth === 0 ? 1 : 0.7)
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        const x = start[0] + Math.cos(baseA) * spread * u * (depth === 0 ? 0.65 : 0.75) + Math.sin(u * 4.5 + i + depth) * sw * u
        const y = start[1] + bLen * u
        const z = start[2] + Math.sin(baseA) * spread * u * (depth === 0 ? 0.65 : 0.75) + Math.cos(u * 4.2 + i + depth) * sw * u
        pts.push([x, y, z])
      }
      const bladeW = H * rng.range(0.052, 0.078) * wScale
      // Translucent kelp curtain ribbon
      drawRibbon(m, pts, {
        nu: segs(6, det, 4),
        width: u => bladeW * (0.38 + 0.62 * Math.sin(Math.pow(u, 0.6) * Math.PI * 0.92)),
        arch: 0.14,
        ruffle: 0.42,
        ruffleFreq: 5.5,
        twist: (i % 2 ? 1 : -1) * 1.1,
        thin: true,
        flexFn: u => mix(flex0, flex1, u),
        ph,
        paint: (u, v, t) => {
          const edge = Math.abs(u - 0.5) * 2
          const col = mixc(pal.stem, pal.disc, 0.25 + 0.55 * t + 0.2 * edge)
          m.skin(0.68, 0.7, 0.32).ink(col, 0.7 + 0.3 * t).glow(pal.glow, 0.14 + 0.36 * edge * t)
        },
      })
      // Thickened midrib tube along ribbon center
      drawStemTube(m, pts, {
        sides: 5,
        radius: u => bladeW * mix(0.24, 0.11, u),
        flexFn: u => mix(flex0, flex1, u),
        ph,
        paint: u => m.skin(0.4, 0.6, 0.2).ink(mixc(pal.base, pal.top, u), 0.75 + 0.2 * u).glow(pal.glow, 0.15 * u),
      })
      // Paired glowing translucent air-blister gas pods flanking the midrib
      const podPairs = depth === 0 ? 2 : 2
      for (let pIdx = 0; pIdx < podPairs; pIdx++) {
        const pt = mix(0.32, 0.78, pIdx / Math.max(1, podPairs - 1))
        const { p, d } = evalPath(pts, pt)
        const side = perp(d)
        const pFlex = mix(flex0, flex1, pt)
        const podR = bladeW * rng.range(0.42, 0.58)
        for (const sgn of [-1, 1]) {
          const podDir = norm(add(mul(side, sgn * 0.85), mul(d, 0.45)))
          const podPos = mad(p, side, sgn * bladeW * 0.25)
          drawGlassOrb(m, podPos, podDir, podR, pal.rim, pIdx % 2 === 0 ? pal.glow : pal.glow2, {
            sides: segs(8, det, 6),
            bindFlex: pFlex,
            ph,
            stretch: 1.25,
            coreScale: 0.44,
            coreGlow: 0.92,
            outerGlow: 0.42,
            soft: 0.72,
            gloss: 0.95,
            pearl: 0.55,
          })
        }
      }
      // Fork into twin buoyant upper fronds
      if (depth === 0) {
        const tip = pts[pts.length - 1]
        for (const sgn of [-1, 1]) {
          buildBranch(tip, baseA + sgn * rng.range(0.35, 0.58), fH * rng.range(0.42, 0.54), flex1, maxFlex, 0.76, 1)
        }
      }
    }

    buildBranch([Math.cos(a) * H * 0.04, H * 0.03, Math.sin(a) * H * 0.04], a, fH * 0.52, 0, maxFlex * 0.52, 1.0, 0)
  }
}

/** 7. bmcoralline — Calcified neon-pink fractal coralline sea-lace fans. */
function buildCoralline(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Calcified pink crustose holdfast base
  drawMound(m, [0, 0, 0], H * 0.24, H * 0.09, H * 0.24, {
    nu: 16, nv: 6, seed: rng.range(1, 30), lobes: 7, lobeAmp: 0.24,
    paint: (u, v) => m.skin(0.22, 0.48, 0.25).ink(mixc(pal.base, pal.disc, 0.35 + 0.45 * (1 - v)), 0.72 + 0.25 * (1 - v)).glow(pal.glow, 0.12 * (1 - v)),
  })

  // Upright layered fan-planes of recursively bifurcating jointed calcareous sea-lace
  const fanCount = rng.int(5, 7)
  const maxDepth = det > 0.45 ? 4 : 3
  for (let f = 0; f < fanCount; f++) {
    const fanA = (f / fanCount) * TAU + rng.range(-0.2, 0.2)
    const fanTilt = rng.range(0.14, 0.36)
    const ph = (f * 0.23) % 1
    const planeX = [Math.cos(fanA), 0, Math.sin(fanA)]
    const planeZ = [-Math.sin(fanA), 0, Math.cos(fanA)]
    const upDir = norm(add(UP, mul(planeZ, fanTilt)))
    const baseP = mad([0, H * 0.04, 0], planeZ, H * 0.07)

    const recurse = (origin, dir, lenSeg, rad, depth, flex0) => {
      const segFlexSpan = 0.075
      const flex1 = flex0 + segFlexSpan
      const mid = mad(origin, dir, lenSeg * 0.5)
      const end = mad(origin, dir, lenSeg)
      // Articulated calcified coral-lace segment (pinched chalky joints + flat scalloped fan cross-section)
      drawStemTube(m, [origin, mid, end], {
        sides: depth < 2 ? 6 : 5,
        flat: 0.48,
        cap: depth >= maxDepth ? 'round' : 'none',
        radius: t => rad * (0.78 + 0.28 * Math.sin(t * Math.PI)) * (1 - 0.15 * t),
        flexFn: t => mix(flex0, flex1, t),
        ph,
        paint: t => {
          const tip = depth >= maxDepth ? t : 0
          const col = mixc(pal.disc, pal.tip, (depth / maxDepth) * 0.65 + tip * 0.35)
          m.skin(0.28, 0.52, 0.35).ink(col, 0.75 + 0.25 * (depth / maxDepth)).glow(pal.glow, 0.18 + 0.65 * (depth / maxDepth) * (0.5 + 0.5 * t))
        },
      })
      if (depth >= maxDepth) {
        // White-glowing calcified growth-tip pearl on every terminal fork
        drawTurned(m, frame(mad(end, dir, -rad * 0.25), dir), rad * 1.15, PROFILES.bead, {
          sides: 5,
          bindFlex: flex1,
          ph,
          paint: v => m.skin(0.35, 0.65, 0.4).ink(pal.tip, 1).glow(pal.glow2, 0.65 + 0.35 * v),
        })
        return
      }
      const spreadA = rng.range(0.36, 0.54) * (1 - depth * 0.08)
      const childLen = lenSeg * rng.range(0.72, 0.84)
      const childRad = rad * 0.76
      for (const sgn of [-1, 1]) {
        const rotAx = norm(cross(dir, planeX))
        const cDir = norm(add(rotate(dir, rotAx, sgn * spreadA), mul(planeZ, rng.range(-0.08, 0.08))))
        recurse(end, cDir, childLen, childRad, depth + 1, flex1)
      }
    }

    recurse(baseP, upDir, H * rng.range(0.24, 0.32), H * rng.range(0.026, 0.036), 0, 0)
  }
}

/** 8. bmsargassum — Buoyant golden-amber berry-studded sargassum reef-raft. */
function buildSargassum(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Reef-tether holdfast
  drawMound(m, [0, 0, 0], H * 0.14, H * 0.07, H * 0.14, {
    nu: 12, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.28, 0.5, 0.15).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })

  const axisN = rng.int(5, 7)
  for (let i = 0; i < axisN; i++) {
    const a = (i / axisN) * TAU + rng.range(-0.25, 0.25)
    const ph = (i * 0.21) % 1
    const aH = H * rng.range(0.72, 1.02)
    const spread = H * rng.range(0.26, 0.44)
    const maxFlex = 0.45
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a + 0.3) * spread * 0.35, aH * 0.36, Math.sin(a + 0.3) * spread * 0.35],
      [Math.cos(a + 0.7) * spread * 0.85, aH * 0.75, Math.sin(a + 0.7) * spread * 0.85],
      [Math.cos(a + 1.0) * spread, aH * 0.96, Math.sin(a + 1.0) * spread],
    ], segs(12, det, 7))
    const r0 = H * rng.range(0.014, 0.021)
    drawStemTube(m, pts, {
      sides: 6,
      radius: t => r0 * mix(1.3, 0.45, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.35, 0.55, 0.2).ink(mixc(pal.stem, pal.top, t), 0.7 + 0.25 * t).glow(pal.glow, 0.15 * t),
    })

    // Along each buoyant axis: wavy serrated golden lance-blades + stalked luminous amber gas-berry floats
    const nodes = segs(7, det, 4)
    for (let k = 1; k <= nodes; k++) {
      const nt = mix(0.24, 0.95, k / nodes)
      const { p, d } = evalPath(pts, nt)
      const nFlex = nt * maxFlex
      const sideA = a + k * GOLDEN
      const outDir = norm([Math.cos(sideA), 0.35, Math.sin(sideA)])

      // Wavy serrated sargassum lance-blade
      const bLen = H * rng.range(0.16, 0.26) * (1.15 - 0.3 * nt)
      const bPts = [
        p,
        mad(p, steer(outDir, UP, 0.2), bLen * 0.5),
        mad(p, steer(outDir, UP, 0.45), bLen),
      ]
      drawRibbon(m, bPts, {
        nu: 4,
        width: u => bLen * 0.24 * Math.sin(Math.pow(u, 0.65) * Math.PI) * (1 + 0.25 * Math.sin(u * 22)),
        ruffle: 0.38,
        ruffleFreq: 5,
        thin: true,
        flexFn: () => nFlex,
        ph,
        paint: (u, v, t) => m.skin(0.55, 0.6, 0.25).ink(mixc(pal.top, pal.disc, t), 0.75 + 0.25 * t).glow(pal.glow, 0.15 + 0.35 * t),
      })

      // Buoyant stalked amber gas-berry float (pneumatocyst) rising upward from the axil
      const berryDir = norm(add(UP, mul(outDir, 0.45)))
      const stalkLen = H * rng.range(0.045, 0.085)
      const berryPos = mad(p, berryDir, stalkLen)
      drawStemTube(m, [p, berryPos], {
        sides: 4, cap: 'none', radius: () => H * 0.0055, flexFn: () => nFlex, ph,
        paint: () => m.ink(pal.top, 0.85),
      })
      const berryR = H * rng.range(0.032, 0.052)
      drawGlassOrb(m, berryPos, berryDir, berryR, pal.disc, k % 2 === 0 ? pal.glow : pal.glow2, {
        sides: segs(8, det, 6),
        bindFlex: nFlex,
        ph,
        stretch: 1.02,
        coreScale: 0.52,
        coreGlow: 0.95,
        outerGlow: 0.48,
        soft: 0.68,
        gloss: 0.96,
        pearl: 0.45,
      })
    }
  }
}

/** 9. bmdulse — Iridescent crimson-violet ruffled dulse ribbon forest. */
function buildDulse(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.16, H * 0.075, H * 0.16, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.3, 0.6, 0.35).ink(mixc(pal.base, pal.stem, 1 - v), 0.68),
  })

  const frondN = segs(11, det, 8)
  for (let i = 0; i < frondN; i++) {
    const a = (i / frondN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.17) % 1
    const fH = H * rng.range(0.62, 1.04)
    const spread = H * rng.range(0.22, 0.42)
    const maxFlex = 0.46
    const nPts = segs(14, det, 9)
    const pts = []
    for (let k = 0; k <= nPts; k++) {
      const u = k / nPts
      const sw = Math.sin(u * 4.2 + i * 1.4) * H * 0.06 * u
      pts.push([
        Math.cos(a) * (H * 0.04 + spread * Math.pow(u, 1.15)) - Math.sin(a) * sw,
        H * 0.02 + fH * u,
        Math.sin(a) * (H * 0.04 + spread * Math.pow(u, 1.15)) + Math.cos(a) * sw,
      ])
    }
    const maxW = H * rng.range(0.11, 0.18)
    // Broad iridescent palmately-lobed ruffled crimson-violet dulse blade
    drawRibbon(m, pts, {
      nu: segs(8, det, 5),
      width: u => maxW * (0.14 + 0.86 * Math.sin(Math.pow(u, 0.55) * Math.PI * 0.94)) * (1 + 0.16 * Math.sin(u * 16 + i)),
      arch: 0.18,
      ruffle: 0.55,
      ruffleFreq: 6.5,
      twist: (i % 2 === 0 ? 1 : -1) * rng.range(0.8, 1.6),
      thin: true,
      flexFn: u => u * maxFlex,
      ph,
      paint: (u, v, t) => {
        const edge = Math.abs(u - 0.5) * 2
        const col = mixc(mixc(pal.stem, pal.disc, t), pal.rim, edge * 0.65)
        m.skin(0.62, 0.78, 0.78).ink(col, 0.65 + 0.35 * t).glow(edge > 0.6 ? pal.glow2 : pal.glow, 0.12 + 0.48 * edge * edge * (0.4 + 0.6 * t))
      },
    })
    // Forked palmate finger-lobe splitting off the upper edge
    const forkT = rng.range(0.45, 0.65)
    const { p, d } = evalPath(pts, forkT)
    const side = perp(d)
    const sgn = i % 2 === 0 ? 1 : -1
    const lLen = fH * rng.range(0.28, 0.42)
    const lPts = [
      p,
      add(mad(p, d, lLen * 0.5), mul(side, sgn * lLen * 0.36)),
      add(mad(p, d, lLen * 0.95), mul(side, sgn * lLen * 0.62)),
    ]
    drawRibbon(m, lPts, {
      nu: 5,
      width: u => maxW * 0.46 * Math.sin(Math.pow(u, 0.6) * Math.PI),
      ruffle: 0.48,
      ruffleFreq: 4,
      thin: true,
      flexFn: u => mix(forkT * maxFlex, maxFlex, u),
      ph,
      paint: (u, v, t) => {
        const edge = Math.abs(u - 0.5) * 2
        m.skin(0.65, 0.8, 0.82).ink(mixc(pal.disc, pal.rim, 0.4 + 0.6 * edge), 0.75 + 0.25 * t).glow(pal.glow, 0.2 + 0.45 * edge * t)
      },
    })
  }
}

/** 10. bmsealettuce — Translucent emerald pleated sea-lettuce spiral ribbons. */
function buildSealettuce(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.18, H * 0.08, H * 0.18, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 6,
    paint: (u, v) => m.skin(0.45, 0.5, 0.2).ink(mixc(pal.base, pal.stem, 1 - v), 0.65),
  })

  const ribN = segs(10, det, 7)
  for (let i = 0; i < ribN; i++) {
    const a = (i / ribN) * TAU + rng.range(-0.15, 0.15)
    const ph = (i * 0.19) % 1
    const rH = H * rng.range(0.62, 1.04)
    const spread = H * rng.range(0.24, 0.44)
    const dirSign = i % 2 === 0 ? 1 : -1
    const maxFlex = 0.48
    const nPts = segs(16, det, 10)
    const pts = []
    for (let k = 0; k <= nPts; k++) {
      const u = k / nPts
      const helixA = a + dirSign * u * 1.9
      const r = H * 0.04 + spread * Math.pow(u, 0.85)
      pts.push([Math.cos(helixA) * r, H * 0.02 + rH * u, Math.sin(helixA) * r])
    }
    const maxW = H * rng.range(0.13, 0.21)
    // Translucent pleated emerald-chartreuse spiral ribbon (alternating glass & veil layers!)
    drawRibbon(m, pts, {
      nu: segs(8, det, 5),
      width: u => maxW * (0.18 + 0.82 * Math.sin(Math.pow(u, 0.52) * Math.PI * 0.94)),
      arch: 0.24,
      ruffle: 0.72,
      ruffleFreq: 8.5,
      twist: dirSign * rng.range(2.2, 3.8),
      thin: i % 2 === 0,
      glass: i % 2 === 1,
      flexFn: u => u * maxFlex,
      ph,
      paint: (u, v, t) => {
        const edge = Math.abs(u - 0.5) * 2
        const pleat = 0.5 + 0.5 * Math.sin(t * 28 + u * 10)
        const col = mixc(pal.top, pal.rim, 0.35 * t + 0.45 * edge + 0.2 * pleat)
        m.skin(0.75, 0.72, 0.42).ink(col, 0.72 + 0.28 * t).glow(edge > 0.65 ? pal.glow2 : pal.glow, 0.16 + 0.52 * edge * (0.4 + 0.6 * pleat))
      },
    })
  }
}

// =================================================================================================
// DOMAIN 3: BIZARRE CARNIVORES & ALIEN HUNTERS (5 families)
// =================================================================================================

/** 11. bmbladderwort — Underwater clear pressurized vacuum-suction trap-globes pulsing on glowing filament vines. */
function buildBladderwort(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Submerged stolon tangle anchored on the bed
  drawMound(m, [0, 0, 0], H * 0.18, H * 0.07, H * 0.18, {
    nu: 12, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.35, 0.5, 0.2).ink(mixc(pal.base, pal.stem, 1 - v), 0.65),
  })

  // 6-8 glowing underwater filament vines studded with clear pressurized vacuum trap-globes
  const vineN = rng.int(6, 8)
  for (let i = 0; i < vineN; i++) {
    const a = (i / vineN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.19) % 1
    const vH = H * rng.range(0.65, 0.94)
    const spread = H * rng.range(0.24, 0.42)
    const maxFlex = 0.42
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a + 0.4) * spread * 0.45, vH * 0.35, Math.sin(a + 0.4) * spread * 0.45],
      [Math.cos(a - 0.25) * spread * 0.85, vH * 0.7, Math.sin(a - 0.25) * spread * 0.85],
      [Math.cos(a + 0.2) * spread, vH, Math.sin(a + 0.2) * spread],
    ], segs(12, det, 7))
    drawStemTube(m, pts, {
      sides: 5,
      radius: t => H * mix(0.014, 0.006, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.5, 0.65, 0.3).ink(mixc(pal.stem, pal.rim, t), 0.75 + 0.25 * t).glow(pal.glow, 0.28 + 0.42 * t),
    })

    // Vacuum trap-globes + feathery forked filaments along each vine
    const trapN = det > 0.4 ? 3 : 2
    for (let k = 0; k < trapN; k++) {
      const kt = mix(0.28, 0.88, k / Math.max(1, trapN - 1))
      const { p, d } = evalPath(pts, kt)
      const tFlex = kt * maxFlex
      const sideA = a + k * 2.1 + 0.7
      const outDir = norm([Math.cos(sideA), 0.25, Math.sin(sideA)])
      const stalkEnd = mad(p, outDir, H * 0.045)
      drawStemTube(m, [p, stalkEnd], {
        sides: 4, cap: 'none', radius: () => H * 0.005, flexFn: () => tFlex, ph,
        paint: () => m.ink(pal.top, 0.85).glow(pal.glow, 0.4),
      })
      // Pressurized clear glass vacuum bladder with glowing digest-core
      const orbR = H * rng.range(0.052, 0.076)
      drawGlassOrb(m, stalkEnd, outDir, orbR, pal.rim, k % 2 === 0 ? pal.glow : pal.glow2, {
        sides: segs(9, det, 6),
        bindFlex: tFlex,
        ph,
        stretch: 1.18,
        coreScale: 0.44,
        coreGlow: 0.96,
        outerGlow: 0.35,
        soft: 0.78,
        gloss: 0.98,
        pearl: 0.6,
      })
      // Trigger-bristle antennae flanking the trapdoor mouth
      const mouthP = mad(stalkEnd, outDir, orbR * 1.65)
      const sideAx = perp(outDir)
      for (const sgn of [-1, 1]) {
        const bDir = norm(add(mul(outDir, 0.7), mul(sideAx, sgn * 0.7)))
        drawStemTube(m, [mouthP, mad(mouthP, bDir, orbR * 1.1)], {
          sides: 4, cap: 'point', radius: u => orbR * 0.08 * (1 - 0.7 * u), flexFn: () => tFlex, ph,
          paint: u => m.ink(pal.tip, 1).glow(pal.glow2, 0.55 + 0.45 * u),
        })
      }
      // Feathery submerged micro-frond on opposite side
      const fDir = mul(outDir, -1)
      drawStemTube(m, [p, mad(p, steer(fDir, UP, 0.3), H * 0.11)], {
        sides: 4, cap: 'point', radius: u => H * 0.007 * (1 - 0.7 * u), flexFn: () => tFlex, ph,
        paint: u => m.ink(pal.disc, 0.85).glow(pal.glow, 0.35 * u),
      })
    }
  }

  // 2-3 erect emergent scape stalks topped with spurred carnivore jewel blooms
  const scapeN = rng.int(2, 3)
  for (let i = 0; i < scapeN; i++) {
    const a = (i / scapeN) * TAU + 0.5
    const sH = H * rng.range(0.86, 1.06)
    const ph = (i * 0.31) % 1
    const maxFlex = 0.34
    const pts = curve([
      [Math.cos(a) * H * 0.03, H * 0.02, Math.sin(a) * H * 0.03],
      [Math.cos(a) * H * 0.08, sH * 0.5, Math.sin(a) * H * 0.08],
      [Math.cos(a) * H * 0.14, sH, Math.sin(a) * H * 0.14],
    ], 8)
    drawStemTube(m, pts, {
      sides: 5, radius: t => H * mix(0.012, 0.007, t), flexFn: t => t * maxFlex, ph,
      paint: t => m.ink(mixc(pal.top, pal.rim, t), 0.85).glow(pal.glow, 0.22 * t),
    })
    drawStarBloom(m, pts[pts.length - 1], norm([Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4]), H * 0.1, 5, pal.disc, pal.throat, pal.glow2, {
      bindFlex: maxFlex, ph, cup: 0.35, width: 0.45,
    })
  }
}

/** 12. bmbutterwort — Neon star-rosette coated in glistening giant ruby sticky-dew droplets. */
function buildButterwort(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rosetteR = H * rng.range(0.75, 0.96)
  const leafN = rng.int(11, 14)

  // Grounded basal heart core
  drawMound(m, [0, 0, 0], rosetteR * 0.22, H * 0.12, rosetteR * 0.22, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.45, 0.7, 0.2).ink(mixc(pal.base, pal.top, 1 - v), 0.75).glow(pal.glow, 0.15 * (1 - v)),
  })

  // Fleshy curled-margin star-rosette tongue leaves studded with giant ruby sticky-dew droplets
  const dewCol = [0.98, 0.14, 0.26]
  const dewGlow = [1.0, 0.22, 0.34]
  for (let i = 0; i < leafN; i++) {
    const tier = i < 5 ? 1 : 0
    const a = i * GOLDEN + rng.range(-0.1, 0.1)
    const lLen = rosetteR * (tier === 0 ? rng.range(0.82, 1.05) : rng.range(0.5, 0.68))
    const ph = (i * 0.13) % 1
    const maxFlex = 0.08
    const pts = curve([
      [Math.cos(a) * rosetteR * 0.06, H * (tier === 0 ? 0.04 : 0.09), Math.sin(a) * rosetteR * 0.06],
      [Math.cos(a) * lLen * 0.45, H * (tier === 0 ? 0.08 : 0.17), Math.sin(a) * lLen * 0.45],
      [Math.cos(a) * lLen * 0.85, H * (tier === 0 ? 0.06 : 0.18), Math.sin(a) * lLen * 0.85],
      [Math.cos(a) * lLen, H * (tier === 0 ? 0.09 : 0.22), Math.sin(a) * lLen],
    ], segs(8, det, 5))
    const lW = lLen * rng.range(0.24, 0.31)
    drawRibbon(m, pts, {
      nu: 6,
      width: u => lW * Math.sin(Math.pow(u, 0.52) * Math.PI * 0.94),
      arch: -0.34, // upturned fleshy leaf rims!
      ruffle: 0.08,
      thin: true,
      flexFn: u => u * maxFlex,
      ph,
      paint: (u, v, t) => {
        const edge = Math.abs(u - 0.5) * 2
        m.skin(0.58, 0.88, 0.25).ink(mixc(pal.top, pal.disc, 0.3 + 0.5 * t + 0.2 * edge), 0.72 + 0.28 * t).glow(pal.glow, 0.18 + 0.35 * edge)
      },
    })
    // Giant glistening ruby sticky-dew droplets seated right along the leaf face
    const dewN = det > 0.4 ? 5 : 3
    for (let dIdx = 0; dIdx < dewN; dIdx++) {
      const dt = mix(0.26, 0.86, dIdx / Math.max(1, dewN - 1))
      const { p, d } = evalPath(pts, dt)
      const side = perp(d)
      const sFrac = (dIdx % 2 === 0 ? 1 : -1) * 0.28
      const off = sFrac * lW * Math.sin(Math.pow(dt, 0.52) * Math.PI * 0.94)
      const dr = H * rng.range(0.026, 0.044)
      const beadBase = add(mad(p, side, off), mul(UP, -dr * 0.15))
      drawGlassOrb(m, beadBase, UP, dr, dewCol, dewGlow, {
        sides: 6,
        bindFlex: dt * maxFlex,
        ph,
        stretch: 1.15,
        coreScale: 0.45,
        coreGlow: 0.98,
        outerGlow: 0.52,
        soft: 0.72,
        gloss: 0.99,
        pearl: 0.5,
      })
    }
  }

  // 2-3 tall arching butterwort flower scapes with spurred jewel blossoms
  const scapeN = rng.int(2, 3)
  for (let i = 0; i < scapeN; i++) {
    const a = (i / scapeN) * TAU + rng.range(-0.3, 0.3)
    const sH = H * rng.range(0.76, 1.02)
    const ph = (i * 0.29) % 1
    const maxFlex = 0.26
    const topP = [Math.cos(a) * rosetteR * 0.34, sH, Math.sin(a) * rosetteR * 0.34]
    const pts = curve([
      [Math.cos(a) * rosetteR * 0.05, H * 0.06, Math.sin(a) * rosetteR * 0.05],
      [Math.cos(a) * rosetteR * 0.12, sH * 0.58, Math.sin(a) * rosetteR * 0.12],
      [topP[0], sH * 1.03, topP[2]],
      [topP[0] + Math.cos(a) * H * 0.06, sH * 0.94, topP[2] + Math.sin(a) * H * 0.06],
    ], segs(9, det, 6))
    drawStemTube(m, pts, {
      sides: 5, radius: t => H * mix(0.016, 0.009, t), flexFn: t => t * maxFlex, ph,
      paint: t => m.skin(0.4, 0.65, 0.2).ink(mixc(pal.stem, pal.top, t), 0.78).glow(pal.glow, 0.18 * t),
    })
    const fPos = pts[pts.length - 1]
    const fDir = norm([Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8])
    drawStarBloom(m, fPos, fDir, H * 0.16, 5, pal.disc, pal.throat, pal.glow2, {
      bindFlex: maxFlex, ph, cup: 0.3, width: 0.44,
    })
    // Nectar spur behind bloom
    drawStemTube(m, [fPos, mad(fPos, mul(fDir, -1), H * 0.11)], {
      sides: 4, cap: 'point', radius: u => H * 0.014 * (1 - 0.8 * u), flexFn: () => maxFlex, ph,
      paint: u => m.ink(mixc(pal.disc, pal.tip, u), 0.9).glow(pal.glow2, 0.45 * u),
    })
  }
}

/** 13. bmcorkscrew — Translucent spiralling corkscrew labyrinth-traps with glowing one-way bristle gates. */
function buildCorkscrew(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Grounded basal emerald rosette
  drawMound(m, [0, 0, 0], H * 0.26, H * 0.1, H * 0.26, {
    nu: 16, nv: 5, seed: rng.range(1, 20), lobes: 7, lobeAmp: 0.22,
    paint: (u, v) => m.skin(0.45, 0.5, 0.2).ink(mixc(pal.base, pal.top, 1 - v), 0.72).glow(pal.glow, 0.14 * (1 - v)),
  })
  // Small basal spoon leaves
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU
    const lPts = [[0, H * 0.05, 0], [Math.cos(a) * H * 0.22, H * 0.09, Math.sin(a) * H * 0.22], [Math.cos(a) * H * 0.34, H * 0.04, Math.sin(a) * H * 0.34]]
    drawRibbon(m, lPts, {
      nu: 4, width: u => H * 0.065 * Math.sin(u * Math.PI), arch: -0.2, thin: true, flexFn: () => 0,
      paint: (u, v, t) => m.skin(0.4, 0.5, 0.15).ink(mixc(pal.stem, pal.top, t), 0.75).glow(pal.glow, 0.12 * t),
    })
  }

  // Towering translucent spiralling corkscrew labyrinth-traps
  const trapN = rng.int(5, 7)
  for (let i = 0; i < trapN; i++) {
    const a = (i / trapN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.21) % 1
    const tH = H * rng.range(0.64, 1.02)
    const spread = H * rng.range(0.18, 0.34)
    const maxFlex = 0.28

    // Stalk up to bulbous translucent digestion utricle chamber
    const utricleP = [Math.cos(a) * spread * 0.45, tH * 0.34, Math.sin(a) * spread * 0.45]
    const stalkPts = curve([[Math.cos(a) * H * 0.05, H * 0.04, Math.sin(a) * H * 0.05], [utricleP[0] * 0.5, tH * 0.18, utricleP[2] * 0.5], utricleP], 6)
    const uFlex = maxFlex * 0.34
    drawStemTube(m, stalkPts, {
      sides: 6, radius: t => H * mix(0.018, 0.024, t), flexFn: t => t * uFlex, ph,
      paint: t => m.skin(0.5, 0.65, 0.25).ink(mixc(pal.stem, pal.top, t), 0.78).glow(pal.glow, 0.2 * t),
    })

    // Bulbous glowing digestion utricle chamber
    const uDir = norm([Math.cos(a) * 0.35, 0.94, Math.sin(a) * 0.35])
    const uR = H * rng.range(0.056, 0.078)
    drawGlassOrb(m, utricleP, uDir, uR, pal.disc, pal.glow2, {
      sides: segs(9, det, 6), bindFlex: uFlex, ph, stretch: 1.35, coreScale: 0.48, coreGlow: 0.95, outerGlow: 0.4, soft: 0.72, gloss: 0.95, pearl: 0.55,
    })

    // Twin spiralling corkscrew labyrinth arms twisting around a glowing central helix axis
    const neckP = mad(utricleP, uDir, uR * 1.45)
    const armLen = tH * 0.62
    const helR = H * rng.range(0.042, 0.062)
    const side1 = perp(uDir), side2 = cross(uDir, side1)
    const turns = 2.6
    const nHel = segs(18, det, 12)
    for (const sgn of [-1, 1]) {
      const hPts = []
      for (let k = 0; k <= nHel; k++) {
        const u = k / nHel
        const ang = u * TAU * turns + (sgn > 0 ? 0 : Math.PI)
        const rr = helR * smooth(0, 0.22, u) * (1 - 0.32 * u)
        const along = mad(neckP, steer(uDir, UP, 0.35), armLen * u)
        hPts.push(add(along, add(mul(side1, Math.cos(ang) * rr), mul(side2, Math.sin(ang) * rr))))
      }
      // Translucent glass ribbon corkscrew arm
      drawRibbon(m, hPts, {
        nu: 4,
        width: u => H * 0.026 * (1 - 0.45 * u),
        arch: 0.35,
        twist: sgn * 3.2,
        thin: false,
        glass: true,
        flexFn: u => mix(uFlex, maxFlex, u),
        ph,
        paint: (u, v, t) => m.skin(0.72, 0.92, 0.6).ink(mixc(pal.disc, pal.rim, t), 0.85).glow(pal.glow, 0.28 + 0.55 * t),
      })
      // Glowing one-way bristle-gate rings lining the spiral entrance
      const gateN = det > 0.4 ? 5 : 3
      for (let g = 1; g <= gateN; g++) {
        const gt = g / (gateN + 0.5)
        const { p, d } = evalPath(hPts, gt)
        const inward = norm(sub(mad(neckP, steer(uDir, UP, 0.35), armLen * gt), p))
        const bDir = norm(add(mul(inward, 0.75), mul(d, -0.65)))
        drawTurned(m, frame(mad(p, bDir, -H * 0.008), bDir), H * 0.014, PROFILES.spine, {
          sides: 4,
          bindFlex: mix(uFlex, maxFlex, gt),
          ph,
          paint: v => m.skin(0.5, 0.85, 0.4).ink(pal.tip, 1).glow(pal.glow2, 0.65 + 0.35 * v),
        })
      }
    }
  }
}

/** 14. bmharpoonsnare — Arching whip-stalks armed with glowing barbed harpoon-tendrils. */
function buildHarpoonsnare(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Muscular dark-armoured basal bulb grounded at y = 0
  drawMound(m, [0, 0, 0], H * 0.24, H * 0.18, H * 0.24, {
    nu: segs(18, det, 12), nv: 7, seed: rng.range(1, 25), lobes: 6, lobeAmp: 0.16,
    paint: (u, v, p) => {
      const h = clamp(p[1] / (H * 0.18), 0, 1)
      m.skin(0.22, 0.65, 0.28).ink(mixc(pal.base, pal.stem, h * 0.8), 0.55 + 0.4 * h).glow(pal.glow, 0.12 * h)
    },
  })
  biomeRoots(ctx, m, H, H * 0.075, 'claw', [[0, 0, 0]])

  // Sweeping tension-arched predatory whip-stalks armed with glowing barbed harpoon-tendrils
  const whipN = rng.int(6, 8)
  for (let i = 0; i < whipN; i++) {
    const a = (i / whipN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const wH = H * rng.range(0.72, 1.04)
    const reach = H * rng.range(0.36, 0.58)
    const maxFlex = 0.32
    const pts = curve([
      [Math.cos(a) * H * 0.08, H * 0.08, Math.sin(a) * H * 0.08],
      [Math.cos(a) * reach * 0.28, wH * 0.62, Math.sin(a) * reach * 0.28],
      [Math.cos(a) * reach * 0.72, wH * 1.02, Math.sin(a) * reach * 0.72],
      [Math.cos(a) * reach * 1.04, wH * 0.74, Math.sin(a) * reach * 1.04],
    ], segs(12, det, 8))
    const r0 = H * rng.range(0.026, 0.036)
    drawStemTube(m, pts, {
      sides: 7,
      section: (ang, t) => 1 + 0.12 * Math.cos(ang * 3 + t * 5),
      radius: t => r0 * mix(1.25, 0.22, Math.pow(t, 0.75)),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.25, 0.68, 0.32).ink(mixc(pal.base, pal.top, t), 0.65 + 0.35 * t).glow(pal.glow, 0.15 + 0.45 * t * t),
    })

    // Radiant barbed harpoon spearhead at the whip tip
    const { p: tipP, d: tipD } = evalPath(pts, 1)
    const side1 = perp(tipD), side2 = cross(tipD, side1)
    const spearL = H * 0.11
    drawTurned(m, frame(mad(tipP, tipD, -spearL * 0.2), tipD), spearL * 0.28, [[0.35, 0], [0.95, 0.8], [0.6, 2.0], [0, 3.8]], {
      sides: 4,
      bindFlex: maxFlex,
      ph,
      paint: v => m.skin(0.45, 0.9, 0.55).ink(mixc(pal.disc, pal.tip, v), 0.95).glow(pal.glow2, 0.55 + 0.45 * v),
    })
    // Backward-swept crystal harpoon barbs on the spearhead
    for (let k = 0; k < 3; k++) {
      const ba = (k / 3) * TAU
      const radDir = add(mul(side1, Math.cos(ba)), mul(side2, Math.sin(ba)))
      const barbDir = norm(add(mul(radDir, 0.68), mul(tipD, -0.74)))
      const bStart = mad(tipP, tipD, spearL * 0.12)
      drawTurned(m, frame(mad(bStart, barbDir, -spearL * 0.06), barbDir), spearL * 0.2, PROFILES.spine, {
        sides: 4,
        bindFlex: maxFlex,
        ph,
        paint: v => m.skin(0.5, 0.95, 0.6).ink(pal.tip, 1).glow(pal.glow, 0.6 + 0.4 * v),
      })
    }

    // Armed glowing barbed harpoon-tendrils hanging/striking along the outer arc
    const tendN = det > 0.4 ? 5 : 3
    for (let k = 0; k < tendN; k++) {
      const kt = mix(0.36, 0.88, k / Math.max(1, tendN - 1))
      const { p, d } = evalPath(pts, kt)
      const kFlex = kt * maxFlex
      const out = norm([Math.cos(a), -0.65, Math.sin(a)])
      const tLen = H * rng.range(0.16, 0.26)
      const tEnd = mad(p, out, tLen)
      const tMid = add(lerp(p, tEnd, 0.5), mul(perp(d), (k % 2 ? 1 : -1) * tLen * 0.16))
      drawStemTube(m, [p, tMid, tEnd], {
        sides: 4, cap: 'point',
        radius: u => H * mix(0.011, 0.004, u),
        flexFn: () => kFlex,
        ph,
        paint: u => m.skin(0.45, 0.78, 0.4).ink(mixc(pal.disc, pal.tip, u), 0.85).glow(pal.glow, 0.35 + 0.6 * u),
      })
      // Twin backward-swept barbs near tendril tip
      const td = norm(sub(tEnd, tMid))
      const ts = perp(td)
      for (const sgn of [-1, 1]) {
        const bd = norm(add(mul(ts, sgn * 0.65), mul(td, -0.76)))
        drawTurned(m, frame(mad(lerp(tMid, tEnd, 0.72), bd, -H * 0.008), bd), H * 0.014, PROFILES.spine, {
          sides: 4,
          bindFlex: kFlex,
          ph,
          paint: v => m.ink(pal.tip, 1).glow(pal.glow2, 0.7 + 0.3 * v),
        })
      }
    }
  }
}

/** 15. bmironjaw — Metallic iridescent split-jaw snap-traps bristling with glowing needle teeth. */
function buildIronjaw(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Grounded rosette crown
  drawMound(m, [0, 0, 0], H * 0.22, H * 0.11, H * 0.22, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.18, 0.85, 0.75).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })

  const jawN = rng.int(5, 7)
  for (let i = 0; i < jawN; i++) {
    const a = (i / jawN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.21) % 1
    const tall = i === 0 ? 1.02 : rng.range(0.56, 0.92)
    const jH = H * tall
    const spread = H * (i === 0 ? 0.08 : rng.range(0.24, 0.44))
    const maxFlex = 0.24
    const topP = [Math.cos(a) * spread, jH * 0.82, Math.sin(a) * spread]
    const pts = curve([
      [Math.cos(a) * H * 0.06, H * 0.04, Math.sin(a) * H * 0.06],
      [Math.cos(a) * spread * 0.55, jH * 0.46, Math.sin(a) * spread * 0.55],
      topP,
    ], segs(8, det, 5))

    // Winged metallic-iridescent petiole blade
    drawRibbon(m, pts, {
      nu: 5,
      width: u => H * mix(0.055, 0.032, u) * (1 + 0.25 * Math.sin(u * Math.PI)),
      arch: -0.25,
      thin: true,
      flexFn: u => u * maxFlex,
      ph,
      paint: (u, v, t) => m.skin(0.18, 0.92, 0.85).ink(mixc(pal.base, pal.top, t), 0.68 + 0.3 * t).glow(pal.glow, 0.1 * t),
    })
    drawStemTube(m, pts, {
      sides: 6, radius: t => H * mix(0.024, 0.018, t), flexFn: t => t * maxFlex, ph,
      paint: t => m.skin(0.16, 0.92, 0.82).ink(mixc(pal.base, pal.stem, t), 0.75),
    })

    // Hinged metallic split-jaw snap-trap head!
    const aimDir = norm([Math.cos(a) * (i === 0 ? 0.18 : 0.72), 0.72, Math.sin(a) * (i === 0 ? 0.18 : 0.72)])
    const headF = frame(topP, aimDir)
    const trapL = H * rng.range(0.22, 0.3) * (i === 0 ? 1.15 : 0.94)
    const openA = rng.range(0.52, 0.85) // jaw gape half-angle
    const toothN = det > 0.4 ? 8 : 6

    for (const sgn of [-1, 1]) {
      const lobeF = {
        o: topP,
        x: rotate(headF.x, headF.z, sgn * openA),
        y: rotate(headF.y, headF.z, sgn * openA),
        z: headF.z,
      }
      m.at(lobeF, trapL)
      // Sculpted ribbed metallic clamshell jaw-lobe (outer iridescent armour, inner glowing lure-red throat!)
      surface(m, segs(8, det, 6), segs(6, det, 4), (u, v) => {
        const s = (u - 0.5) * 2 // -1..1 from back to front of jaw
        const w = 0.62 * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.96)
        const cup = 0.24 * Math.sin(v * Math.PI) * (1 - s * s * 0.65)
        const rib = 0.032 * Math.sin(u * TAU * 6) * v
        return [sgn * (cup + rib), v * 1.05, s * w]
      }, {
        thin: true,
        paint: (u, v, p, n) => {
          m.root(p, UP, false).bind(maxFlex, ph).flex(0)
          const inner = sgn * n[0] < 0 // facing inward toward prey
          const col = inner ? mixc(pal.throat, pal.disc, v) : mixc(pal.base, pal.top, 0.4 + 0.5 * v)
          m.skin(inner ? 0.4 : 0.14, 0.95, inner ? 0.35 : 0.9)
            .ink(col, 0.72 + 0.28 * v)
            .glow(inner ? pal.glow2 : pal.glow, inner ? 0.42 + 0.5 * (1 - v) : 0.12 + 0.25 * v)
        },
      })

      // Interlocking glowing needle teeth bristling along the jaw rim!
      for (let t = 0; t < toothN; t++) {
        const u = mix(0.14, 0.86, t / Math.max(1, toothN - 1))
        const s = (u - 0.5) * 2
        const vRim = 0.92
        const wRim = 0.62 * Math.sin(Math.pow(vRim, 0.62) * Math.PI * 0.96)
        const rimLocal = [sgn * 0.1, vRim * 1.05, s * wRim]
        const rimWorld = add(lobeF.o, add(mul(lobeF.x, rimLocal[0] * trapL), add(mul(lobeF.y, rimLocal[1] * trapL), mul(lobeF.z, rimLocal[2] * trapL))))
        // Teeth angle inward to interlock like steel cages!
        const toothDir = norm(add(mul(lobeF.y, 0.55), mul(lobeF.x, -sgn * 0.85)))
        const toothL = trapL * (0.34 - 0.1 * Math.abs(s))
        drawTurned(m, frame(mad(rimWorld, toothDir, -toothL * 0.12), toothDir), toothL * 0.25, PROFILES.spine, {
          sides: 4,
          bindFlex: maxFlex,
          ph,
          paint: v => m.skin(0.35, 0.95, 0.65).ink(pal.tip, 1).glow(pal.glow, 0.55 + 0.45 * v),
        })
      }
    }
  }
}

// =================================================================================================
// DOMAIN 4: ANCIENT & EXOTIC FERNS (5 families)
// =================================================================================================

/** 16. bmstaghorn — Colossal velvet-furred forked elk-antler staghorn fern erupting from a shield-basket. */
function buildStaghorn(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Gnarled mossy pedestal anchoring the shield-basket at y = 0
  const pedR = H * 0.26, pedH = H * 0.28
  drawMound(m, [0, 0, 0], pedR, pedH, pedR, {
    nu: 16, nv: 7, seed: rng.range(1, 25), lobes: 5, lobeAmp: 0.14,
    paint: (u, v, p) => m.skin(0.3, 0.25, 0.08).ink(mixc(pal.base, pal.stem, clamp(p[1] / pedH, 0, 1)), 0.55 + 0.35 * (1 - v)),
  })
  biomeRoots(ctx, m, H, H * 0.075, 'web', [[0, 0, 0]])

  // Overlapping papery scalloped shield-frond basket cupping the crown!
  const shieldN = rng.int(5, 7)
  const shieldCol = mixc(pal.base, pal.throat, 0.55)
  for (let i = 0; i < shieldN; i++) {
    const a = (i / shieldN) * TAU + rng.range(-0.18, 0.18)
    const sf = spin(frame([Math.cos(a) * pedR * 0.3, pedH * 0.45, Math.sin(a) * pedR * 0.3], UP), a)
    const sR = H * rng.range(0.28, 0.38)
    m.at(sf, sR)
    surface(m, segs(8, det, 5), segs(6, det, 4), (u, v) => {
      const s = (u - 0.5) * 2
      const scallop = 1 + 0.12 * Math.sin(u * TAU * 4) * smooth(0.55, 1, v)
      const w = 0.85 * Math.sin(Math.pow(v, 0.65) * Math.PI * 0.88) * scallop
      const out = 0.28 + 0.45 * Math.sin(v * Math.PI * 0.65) + 0.12 * v * v
      const y = (v - 0.22) * 1.15 - 0.18 * s * s * v
      return [out, y, s * w]
    }, {
      thin: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(0.05, (i * 0.17) % 1).flex(0)
        const vein = 0.5 + 0.5 * Math.cos(u * 26 + v * 6)
        m.skin(0.32, 0.35, 0.12).ink(mixc(shieldCol, pal.rim, v * 0.55 + vein * 0.2), 0.6 + 0.35 * v).glow(pal.glow, 0.12 * v * v)
      },
    })
  }

  // Colossal velvet-furred forked elk-antler fertile fronds erupting upward & arching outward
  const frondN = rng.int(5, 7)
  const drawAntler = (start, dir, upHint, bLen, w0, depth, maxDepth, flex0, ph) => {
    const flexSpan = depth === 0 ? 0.14 : depth === 1 ? 0.1 : 0.08
    const flex1 = flex0 + flexSpan
    const droopDir = depth === 0 ? steer(dir, UP, 0.35) : steer(dir, [dir[0], -0.25, dir[2]], 0.28)
    const mid = mad(start, dir, bLen * 0.52)
    const end = mad(start, droopDir, bLen)
    const pts = curve([start, mid, end], segs(7, det, 4))
    drawRibbon(m, pts, {
      nu: 5,
      width: u => w0 * (depth >= maxDepth ? mix(1.0, 0.22, u * u) : mix(0.78, 1.18, u)),
      arch: 0.16,
      ruffle: 0.1,
      thin: true,
      flexFn: u => mix(flex0, flex1, u),
      ph,
      paint: (u, v, t) => {
        const tipGlow = depth >= maxDepth ? smooth(0.45, 1, t) : 0
        const col = mixc(mixc(pal.stem, pal.disc, 0.35 + 0.45 * (depth / maxDepth)), pal.throat, tipGlow * 0.6)
        m.skin(0.48, 0.28, 0.22).ink(col, 0.72 + 0.25 * t).glow(tipGlow > 0.2 ? pal.glow2 : pal.glow, 0.1 + 0.58 * tipGlow)
      },
    })
    if (depth >= maxDepth) return
    const side = norm(cross(droopDir, upHint))
    const spreadA = rng.range(0.32, 0.52)
    for (const sgn of [-1, 1]) {
      const cDir = norm(add(mul(droopDir, Math.cos(spreadA)), mul(side, sgn * Math.sin(spreadA))))
      drawAntler(end, cDir, upHint, bLen * rng.range(0.68, 0.82), w0 * 0.72, depth + 1, maxDepth, flex1, ph)
    }
  }

  for (let i = 0; i < frondN; i++) {
    const a = (i / frondN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.19) % 1
    const baseP = [Math.cos(a) * pedR * 0.34, pedH * 0.78, Math.sin(a) * pedR * 0.34]
    const dir = norm([Math.cos(a) * rng.range(0.42, 0.75), rng.range(0.75, 1.0), Math.sin(a) * rng.range(0.42, 0.75)])
    drawAntler(baseP, dir, UP, H * rng.range(0.32, 0.44), H * rng.range(0.068, 0.095), 0, det > 0.4 ? 2 : 2, 0.04, ph)
  }
}

/** 17. bmwhiskfern — Geometric golden-tipped forked dichotomous whisk-fern starburst. */
function buildWhiskfern(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Creeping emerald rhizome knot grounded at y = 0
  drawMound(m, [0, 0, 0], H * 0.18, H * 0.08, H * 0.18, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.35, 0.45, 0.12).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })
  biomeRoots(ctx, m, H, H * 0.055, 'web', [[0, 0, 0]])

  const maxDepth = 3
  const stemN = rng.int(4, 5)

  const fork = (origin, dir, segL, rad, depth, flex0, ph, rotBasis) => {
    const flex1 = flex0 + 0.085
    const end = mad(origin, dir, segL)
    const mid = lerp(origin, end, 0.5)
    // Sharp-angled 3-fluted dichotomous whisk-fern shoot
    drawStemTube(m, [origin, mid, end], {
      sides: 6,
      section: a => 1 + 0.22 * Math.cos(a * 3),
      cap: depth >= maxDepth ? 'point' : 'none',
      radius: t => rad * mix(1.05, depth >= maxDepth ? 0.28 : 0.82, t),
      flexFn: t => mix(flex0, flex1, t),
      ph,
      paint: t => m.skin(0.35, 0.65, 0.22).ink(mixc(pal.stem, pal.top, (depth + t) / (maxDepth + 1)), 0.75 + 0.25 * t).glow(pal.glow, 0.14 + 0.35 * (depth / maxDepth)),
    })

    // Triple-lobed golden glowing synangia spore-beads perched on upper forks!
    if (depth >= 1) {
      const beadPos = lerp(origin, end, 0.68)
      const bFlex = mix(flex0, flex1, 0.68)
      const side = perp(dir)
      const bOut = mad(beadPos, side, rad * 0.82)
      const bR = H * rng.range(0.02, 0.029) * (1.15 - 0.15 * depth)
      for (let k = 0; k < 3; k++) {
        const ka = (k / 3) * TAU
        const off = add(mul(side, Math.cos(ka) * bR * 0.42), mul(cross(dir, side), Math.sin(ka) * bR * 0.42))
        drawTurned(m, frame(mad(add(bOut, off), side, -bR * 0.2), side), bR * 0.72, PROFILES.ball, {
          sides: 5,
          bindFlex: bFlex,
          ph,
          paint: v => m.skin(0.55, 0.85, 0.35).ink(mixc(pal.disc, pal.tip, v), 0.95).glow(pal.glow2, 0.62 + 0.38 * v),
        })
      }
    }

    if (depth >= maxDepth) {
      // Glowing golden tip cap
      drawTurned(m, frame(mad(end, dir, -rad * 0.2), dir), rad * 1.15, PROFILES.drop, {
        sides: 5,
        bindFlex: flex1,
        ph,
        paint: v => m.skin(0.5, 0.85, 0.35).ink(pal.tip, 1).glow(pal.glow2, 0.6 + 0.4 * v),
      })
      return
    }

    // Crisp geometric 90°-alternating Y-fork plane!
    const forkPlane = depth % 2 === 0 ? rotBasis : norm(cross(dir, rotBasis))
    const spreadA = rng.range(0.32, 0.46)
    for (const sgn of [-1, 1]) {
      const cDir = norm(add(mul(dir, Math.cos(spreadA)), mul(forkPlane, sgn * Math.sin(spreadA))))
      fork(end, steer(cDir, UP, 0.16), segL * rng.range(0.76, 0.88), rad * 0.76, depth + 1, flex1, ph, forkPlane)
    }
  }

  for (let i = 0; i < stemN; i++) {
    const a = (i / stemN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.17) % 1
    const baseP = [Math.cos(a) * H * 0.05, H * 0.04, Math.sin(a) * H * 0.05]
    const dir = norm([Math.cos(a) * rng.range(0.18, 0.42), 1.0, Math.sin(a) * rng.range(0.18, 0.42)])
    const basis = norm([-Math.sin(a), 0, Math.cos(a)])
    fork(baseP, dir, H * rng.range(0.28, 0.36), H * rng.range(0.022, 0.03), 0, 0, ph, basis)
  }
}

/** 18. bmfilmyfern — Single-cell-thick iridescent glass-vein filmy lace fern. */
function buildFilmyfern(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.16, H * 0.06, H * 0.16, {
    nu: 12, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.3, 0.45, 0.2).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })

  const frondN = rng.int(5, 7)
  for (let i = 0; i < frondN; i++) {
    const a = (i / frondN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const fH = H * rng.range(0.62, 1.02)
    const reach = H * rng.range(0.36, 0.56)
    const maxFlex = 0.36
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a) * reach * 0.25, fH * 0.52, Math.sin(a) * reach * 0.25],
      [Math.cos(a) * reach * 0.68, fH * 0.94, Math.sin(a) * reach * 0.68],
      [Math.cos(a) * reach * 1.04, fH * 0.72, Math.sin(a) * reach * 1.04],
    ], segs(12, det, 8))

    // Dark hair-wire rachis with glowing central vein
    drawStemTube(m, pts, {
      sides: 5, cap: 'point',
      radius: t => H * mix(0.012, 0.004, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.4, 0.85, 0.55).ink(mixc(pal.base, pal.rim, t), 0.85).glow(pal.glow, 0.32 + 0.55 * t),
    })

    // Single-cell-thick translucent iridescent glass lace pinnae flanking the rachis!
    const pinnaePairs = segs(8, det, 5)
    for (let k = 0; k < pinnaePairs; k++) {
      const pt = mix(0.24, 0.94, k / Math.max(1, pinnaePairs - 1))
      const { p, d } = evalPath(pts, pt)
      const pFlex = pt * maxFlex
      const side = norm(cross(d, UP))
      const env = Math.sin(Math.pow(clamp((pt - 0.16) / 0.86, 0.05, 0.98), 0.65) * Math.PI)
      const pLen = H * rng.range(0.16, 0.24) * env
      if (pLen < H * 0.03) continue
      for (const sgn of [-1, 1]) {
        const pDir = norm(add(mul(side, sgn * 0.86), mul(d, 0.5)))
        const pPts = [p, mad(p, pDir, pLen * 0.52), mad(p, steer(pDir, DOWN, 0.12), pLen)]
        drawRibbon(m, pPts, {
          nu: 4,
          width: u => pLen * 0.28 * Math.sin(u * Math.PI) * (1 + 0.36 * Math.sin(u * 18)),
          ruffle: 0.28,
          ruffleFreq: 4,
          thin: false,
          glass: true,
          flexFn: () => pFlex,
          ph,
          paint: (u, v, t) => {
            const vein = 1 - Math.abs(u - 0.5) * 2
            const col = mixc(pal.disc, pal.rim, 0.35 + 0.65 * t)
            m.skin(0.82, 0.9, 0.88).ink(col, 0.88).glow(vein > 0.6 ? pal.glow2 : pal.glow, 0.2 + 0.58 * vein * vein + 0.22 * t)
          },
        })
        // Glowing vein rib inside the glass pinna
        drawStemTube(m, [p, pPts[2]], {
          sides: 4, cap: 'point', radius: u => H * 0.004 * (1 - 0.65 * u), flexFn: () => pFlex, ph,
          paint: u => m.ink(pal.tip, 1).glow(pal.glow, 0.55 + 0.45 * u),
        })
      }
    }
  }
}

/** 19. bmscaletree — Ancient Carboniferous diamond-armoured giant clubmoss tower (Lepidodendron). */
function buildScaletree(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const trunkH = H * rng.range(0.62, 0.72)
  const baseR = H * rng.range(0.088, 0.115)
  const topR = baseR * 0.48
  const maxTrunkFlex = 0.22

  // Spreading Stigmaria dichotomous prop-roots gripping the swamp floor (y = 0)
  const rootN = 4
  for (let i = 0; i < rootN; i++) {
    const a = (i / rootN) * TAU + rng.range(-0.2, 0.2)
    const rLen = H * rng.range(0.24, 0.34)
    const rPts = curve([
      [Math.cos(a) * baseR * 0.45, H * 0.09, Math.sin(a) * baseR * 0.45],
      [Math.cos(a) * rLen * 0.55, H * 0.04, Math.sin(a) * rLen * 0.55],
      [Math.cos(a) * rLen, 0, Math.sin(a) * rLen],
    ], 6)
    drawStemTube(m, rPts, {
      sides: 6, radius: t => baseR * mix(0.55, 0.16, t), flexFn: () => 0,
      paint: t => m.skin(0.2, 0.35, 0.08).ink(mixc(pal.base, pal.stem, 1 - t), 0.65),
    })
  }

  // Tall columnar Carboniferous trunk sculpted with crisp helical diamond-scale armour!
  const tPts = []
  const tN = segs(18, det, 12)
  const leanX = rng.range(-0.04, 0.04) * H, leanZ = rng.range(-0.04, 0.04) * H
  for (let k = 0; k <= tN; k++) {
    const u = k / tN
    tPts.push([leanX * u * u, trunkH * u, leanZ * u * u])
  }
  const diaFreqA = 10, diaFreqT = 18
  drawStemTube(m, tPts, {
    sides: segs(18, det, 12),
    cap: 'none',
    section: (a, t) => {
      // Helical diamond leaf-cushion relief (cross-hatched ridges!)
      const d1 = Math.abs(Math.sin(a * diaFreqA * 0.5 + t * TAU * diaFreqT * 0.5))
      const d2 = Math.abs(Math.sin(a * diaFreqA * 0.5 - t * TAU * diaFreqT * 0.5))
      return 1 + 0.095 * (d1 * d2)
    },
    radius: t => mix(baseR, topR, Math.pow(t, 0.72)) * (1 + 0.35 * Math.pow(1 - t, 5)),
    flexFn: t => t * maxTrunkFlex,
    paint: (t, a) => {
      const d1 = Math.abs(Math.sin(a * diaFreqA * 0.5 + t * TAU * diaFreqT * 0.5))
      const d2 = Math.abs(Math.sin(a * diaFreqA * 0.5 - t * TAU * diaFreqT * 0.5))
      const seam = 1 - smooth(0.08, 0.38, d1 * d2)
      const col = mixc(mixc(pal.base, pal.stem, 0.25 + 0.65 * t), pal.top, d1 * d2 * 0.55)
      m.skin(0.22, 0.45, 0.18).ink(col, 0.62 + 0.35 * (d1 * d2)).glow(pal.glow, 0.06 + 0.38 * seam * (0.35 + 0.65 * t))
    },
  })

  // Symmetric dichotomous Y-forking crown branches tipped with needle tufts & hanging glowing spore cones!
  const crownTop = tPts[tPts.length - 1]
  const crownFork = (origin, dir, bLen, rad, depth, flex0, ph, rotBasis) => {
    const flex1 = flex0 + 0.08
    const end = mad(origin, dir, bLen)
    const mid = lerp(origin, end, 0.5)
    drawStemTube(m, [origin, mid, end], {
      sides: 6, cap: 'round',
      radius: t => rad * mix(1.0, 0.72, t),
      flexFn: t => mix(flex0, flex1, t),
      ph,
      paint: t => m.skin(0.28, 0.45, 0.15).ink(mixc(pal.stem, pal.top, 0.4 + 0.5 * t), 0.75).glow(pal.glow, 0.14 * t),
    })

    if (depth >= 2) {
      // Bottle-brush clubmoss needle-tuft crown around terminal branch
      const tuftN = segs(12, det, 8)
      const f = frame(end, dir)
      for (let k = 0; k < tuftN; k++) {
        const ka = k * GOLDEN
        const ringT = k / tuftN
        const base = mad(origin, dir, bLen * (0.45 + 0.55 * ringT))
        const nDir = norm(add(mul(dir, 0.55), add(mul(f.x, Math.cos(ka) * 0.84), mul(f.z, Math.sin(ka) * 0.84))))
        const nLen = H * rng.range(0.085, 0.13)
        drawStemTube(m, [base, mad(base, nDir, nLen)], {
          sides: 4, cap: 'point', radius: u => H * 0.008 * (1 - 0.75 * u), flexFn: () => mix(flex0, flex1, 0.45 + 0.55 * ringT), ph,
          paint: u => m.skin(0.45, 0.5, 0.2).ink(mixc(pal.top, pal.disc, u), 0.8).glow(pal.glow, 0.18 + 0.35 * u),
        })
      }
      // Hanging glowing Carboniferous strobilus spore-cone dangling from the branch tip!
      const coneL = H * rng.range(0.11, 0.16)
      const coneP = mad(end, DOWN, coneL)
      drawStemTube(m, [end, lerp(end, coneP, 0.5), coneP], {
        sides: 6, cap: 'point',
        section: (a, t) => 1 + 0.18 * Math.sin(a * 6 + t * 24),
        radius: u => H * 0.022 * Math.sin(Math.pow(u, 0.6) * Math.PI * 0.95),
        flexFn: () => flex1,
        ph,
        paint: u => m.skin(0.45, 0.7, 0.3).ink(mixc(pal.disc, pal.tip, u), 0.9).glow(pal.glow2, 0.48 + 0.5 * u),
      })
      return
    }

    const ax = depth % 2 === 0 ? rotBasis : norm(cross(dir, rotBasis))
    const spreadA = depth === 0 ? 0.56 : 0.46
    for (const sgn of [-1, 1]) {
      const cDir = norm(add(mul(dir, Math.cos(spreadA)), mul(ax, sgn * Math.sin(spreadA))))
      crownFork(end, steer(cDir, UP, 0.25), bLen * 0.76, rad * 0.72, depth + 1, flex1, ph, ax)
    }
  }

  // Initial dichotomous split of the giant trunk into two main crown arms
  const initA = rng.range(0, TAU)
  const basis = [Math.cos(initA), 0, Math.sin(initA)]
  for (const sgn of [-1, 1]) {
    const d0 = norm(add(mul(UP, 0.82), mul(basis, sgn * 0.58)))
    crownFork(crownTop, d0, H * 0.18, topR * 0.82, 0, maxTrunkFlex, sgn > 0 ? 0.1 : 0.6, norm([-basis[2], 0, basis[0]]))
  }
}

/** 20. bmadderstongue — Glossy shield-blade thrusting a glowing beaded spore-spike spear. */
function buildAdderstongue(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.18, H * 0.07, H * 0.18, {
    nu: 12, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.35, 0.55, 0.15).ink(mixc(pal.base, pal.stem, 1 - v), 0.72),
  })

  const unitN = rng.int(4, 6)
  for (let i = 0; i < unitN; i++) {
    const a = (i / unitN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.21) % 1
    const sc = i === 0 ? 1.04 : rng.range(0.72, 0.96)
    const uH = H * sc
    const footR = i === 0 ? H * 0.02 : H * rng.range(0.08, 0.15)
    const foot = [Math.cos(a) * footR, H * 0.03, Math.sin(a) * footR]
    const sheathTop = [foot[0] + Math.cos(a) * H * 0.03, uH * 0.26, foot[2] + Math.sin(a) * H * 0.03]
    const maxFlex = 0.26
    const sheathFlex = maxFlex * 0.26

    // Shared basal stipe sheath rising from ground
    drawStemTube(m, [foot, sheathTop], {
      sides: 6, cap: 'none', radius: t => H * mix(0.024, 0.018, t) * sc, flexFn: t => t * sheathFlex, ph,
      paint: t => m.skin(0.35, 0.75, 0.2).ink(mixc(pal.base, pal.stem, t), 0.75),
    })

    // Glossy fleshy shield-blade curving gracefully outward from the sheath
    const bLen = uH * rng.range(0.46, 0.58)
    const bPts = curve([
      sheathTop,
      [sheathTop[0] + Math.cos(a) * bLen * 0.38, sheathTop[1] + bLen * 0.44, sheathTop[2] + Math.sin(a) * bLen * 0.38],
      [sheathTop[0] + Math.cos(a) * bLen * 0.85, sheathTop[1] + bLen * 0.56, sheathTop[2] + Math.sin(a) * bLen * 0.85],
      [sheathTop[0] + Math.cos(a) * bLen * 1.12, sheathTop[1] + bLen * 0.34, sheathTop[2] + Math.sin(a) * bLen * 1.12],
    ], segs(9, det, 6))
    const bW = bLen * rng.range(0.32, 0.42)
    drawRibbon(m, bPts, {
      nu: 6,
      width: u => bW * Math.sin(Math.pow(u, 0.56) * Math.PI * 0.96),
      arch: -0.32,
      thin: true,
      flexFn: u => mix(sheathFlex, maxFlex * 0.72, u),
      ph,
      paint: (u, v, t) => {
        const mid = 1 - Math.abs(u - 0.5) * 2
        m.skin(0.42, 0.92, 0.32).ink(mixc(pal.stem, pal.top, 0.35 + 0.55 * t + 0.1 * mid), 0.72 + 0.28 * t).glow(pal.glow, 0.1 + 0.25 * mid * t)
      },
    })

    // Erect glowing beaded spore-spike spear thrusting straight out of the shield-blade axil!
    const spearTop = [sheathTop[0] + Math.cos(a) * H * 0.05, uH, sheathTop[2] + Math.sin(a) * H * 0.05]
    const spPts = curve([sheathTop, lerp(sheathTop, spearTop, 0.5), spearTop], segs(10, det, 7))
    drawStemTube(m, spPts, {
      sides: 5, cap: 'point',
      radius: t => H * mix(0.015, 0.005, t) * sc,
      flexFn: t => mix(sheathFlex, maxFlex, t),
      ph,
      paint: t => m.skin(0.4, 0.78, 0.3).ink(mixc(pal.top, pal.tip, t), 0.82 + 0.18 * t).glow(pal.glow2, 0.22 + 0.65 * smooth(0.42, 1, t)),
    })

    // Double-ranked vertical rows of luminous golden-amber beaded sporangia along upper half of spear!
    const beadRows = segs(10, det, 6)
    const sideAx = [-Math.sin(a), 0, Math.cos(a)]
    for (let k = 0; k < beadRows; k++) {
      const kt = mix(0.48, 0.93, k / Math.max(1, beadRows - 1))
      const { p } = evalPath(spPts, kt)
      const bFlex = mix(sheathFlex, maxFlex, kt)
      const env = Math.sin(Math.pow((kt - 0.44) / 0.54, 0.7) * Math.PI)
      const bR = H * 0.021 * sc * (0.55 + 0.65 * env)
      for (const sgn of [-1, 1]) {
        const bp = mad(p, sideAx, sgn * bR * 0.55)
        drawTurned(m, frame(bp, mul(sideAx, sgn)), bR, PROFILES.ball, {
          sides: 6,
          bindFlex: bFlex,
          ph,
          paint: v => m.skin(0.55, 0.88, 0.35).ink(mixc(pal.disc, pal.tip, v), 0.95).glow(pal.glow2, 0.58 + 0.42 * v),
        })
      }
    }
  }
}

// =================================================================================================
// DOMAIN 5: ALIEN HERBS & SALT-MARSH FLORA (4 families)
// =================================================================================================

/** 21. bmsamphire — Jointed translucent jade-coral salt-marsh samphire crusted with glittering crystal salt. */
function buildSamphire(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Salt-crusted marsh root collar at y = 0
  drawMound(m, [0, 0, 0], H * 0.2, H * 0.075, H * 0.2, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.3, 0.65, 0.35).ink(mixc(pal.base, pal.tip, 0.3 + 0.4 * (1 - v)), 0.72).glow(pal.glow, 0.14 * (1 - v)),
  })

  const drawJointed = (origin, dir, segL, rad, depth, maxDepth, flex0, ph, planeAx) => {
    const flex1 = flex0 + 0.065
    const end = mad(origin, dir, segL)
    const segsCount = 6
    const pts = []
    for (let k = 0; k <= segsCount; k++) pts.push(lerp(origin, end, k / segsCount))
    // Succulent jointed translucent glasswort internode (swollen barrel between pinched joints!)
    drawStemTube(m, pts, {
      sides: 7,
      cap: 'round',
      radius: t => rad * (0.64 + 0.42 * Math.sin(t * Math.PI)) * (1 - 0.12 * t),
      flexFn: t => mix(flex0, flex1, t),
      ph,
      paint: t => {
        const jointPinch = 1 - Math.sin(t * Math.PI)
        const col = mixc(pal.top, depth >= maxDepth ? pal.disc : pal.rim, 0.3 + 0.5 * t)
        m.skin(0.68, 0.85, 0.4).ink(col, 0.78 + 0.22 * t).glow(depth >= maxDepth ? pal.glow2 : pal.glow, 0.18 + 0.45 * jointPinch + 0.22 * (depth / maxDepth))
      },
    })

    // Glittering faceted crystal salt clusters crusting the pinched internode collar!
    const saltN = det > 0.4 ? 3 : 2
    const f = frame(end, dir)
    for (let s = 0; s < saltN; s++) {
      const sa = (s / saltN) * TAU + depth * 1.3 + ph * 6
      const sDir = norm(add(mul(f.x, Math.cos(sa)), mul(f.z, Math.sin(sa))))
      const sp = mad(end, sDir, rad * 0.55)
      drawTurned(m, frame(sp, steer(sDir, UP, 0.35)), rad * rng.range(0.55, 0.9), PROFILES.crystal, {
        sides: 4,
        bindFlex: flex1,
        ph,
        paint: v => m.skin(0.75, 0.98, 0.85).ink([0.96, 0.98, 1.0], 1).glow(pal.glow, 0.52 + 0.48 * v),
      })
    }

    if (depth >= maxDepth) return

    // Crisp opposite candelabra branch pair + central leader continuing upward
    const nextAx = norm(cross(dir, planeAx))
    if (depth < maxDepth) {
      drawJointed(end, steer(dir, UP, 0.45), segL * 0.84, rad * 0.86, depth + 1, maxDepth, flex1, ph, nextAx)
    }
    const armAngle = rng.range(0.62, 0.88)
    for (const sgn of [-1, 1]) {
      const armDir = norm(add(mul(dir, Math.cos(armAngle)), mul(planeAx, sgn * Math.sin(armAngle))))
      const elbow = mad(end, armDir, segL * 0.45)
      drawStemTube(m, [end, elbow], {
        sides: 6, cap: 'round', radius: t => rad * 0.76 * (0.72 + 0.3 * Math.sin(t * Math.PI)), flexFn: () => flex1, ph,
        paint: t => m.skin(0.65, 0.82, 0.38).ink(mixc(pal.top, pal.disc, t), 0.82).glow(pal.glow, 0.22),
      })
      // Candelabra elbow turns upright like classic samphire!
      drawJointed(elbow, steer(armDir, UP, 0.72), segL * 0.76, rad * 0.78, depth + 1, maxDepth, flex1, ph, nextAx)
    }
  }

  const stalkN = rng.int(3, 5)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.22, 0.22)
    const ph = (i * 0.23) % 1
    const baseP = [Math.cos(a) * H * 0.06, H * 0.04, Math.sin(a) * H * 0.06]
    const dir = norm([Math.cos(a) * 0.24, 1.0, Math.sin(a) * 0.24])
    const ax = norm([-Math.sin(a), 0, Math.cos(a)])
    drawJointed(baseP, dir, H * rng.range(0.24, 0.31), H * rng.range(0.028, 0.038), 0, 2, 0, ph, ax)
  }
}

/** 22. bmchamomile — Golden glowing sun-dome chamomile cushion with ray halos. */
function buildChamomile(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const rad = H * rng.range(0.66, 0.84), ry = H * rng.range(0.24, 0.34)
  const seed = rng.range(1, 30)

  // Low feathery-foliage chamomile cushion grounded at y = 0
  const surf = drawMound(m, [0, 0, 0], rad, ry, rad * rng.range(0.92, 1.08), {
    nu: segs(20, det, 12), nv: 7, seed, lobes: 6, lobeAmp: 0.16, noiseAmp: 0.16,
    paint: (u, v, p) => {
      const h = clamp(p[1] / ry, 0, 1)
      m.skin(0.4, 0.35, 0.1).ink(mixc(pal.base, pal.stem, 0.3 + 0.6 * h), 0.55 + 0.4 * h)
    },
  })

  // Wispy feathery fern-like foliage sprays radiating around the cushion base
  const fernN = segs(18, det, 12)
  for (let i = 0; i < fernN; i++) {
    const a = (i / fernN) * TAU + rng.range(-0.15, 0.15)
    const { p } = surf(a, rng.range(0.45, 0.82))
    const pIn = [p[0] * 0.88, Math.max(0, p[1] * 0.82), p[2] * 0.88]
    const lLen = H * rng.range(0.22, 0.34)
    const pts = [pIn, p, [p[0] + Math.cos(a) * lLen * 0.55, p[1] + lLen * 0.38, p[2] + Math.sin(a) * lLen * 0.55], [p[0] + Math.cos(a) * lLen, p[1] + lLen * 0.18, p[2] + Math.sin(a) * lLen]]
    drawRibbon(m, pts, {
      nu: 4, width: u => H * 0.045 * Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.abs(Math.sin(u * 18))), thin: true, flexFn: () => 0,
      paint: (u, v, t) => m.skin(0.45, 0.4, 0.12).ink(mixc(pal.stem, pal.top, t), 0.72 + 0.25 * t),
    })
  }

  // Slender swaying chamomile stems crowned with prominent golden sun-domes & snow-white ray halos!
  const bloomN = segs(17, det, 11)
  const goldCol = [1.0, 0.82, 0.18]
  const rayCol = [0.99, 0.98, 0.94]
  spiral(bloomN, (i, rN, ang) => {
    const { p } = surf(ang, rN * 0.82)
    const ph = (i * 0.19) % 1
    const sH = H * rng.range(0.48, 0.94) * (1.14 - 0.38 * rN)
    const outR = H * 0.16 * rN
    const topP = [p[0] + Math.cos(ang) * outR, p[1] + sH, p[2] + Math.sin(ang) * outR]
    const pts = curve([[p[0] * 0.92, 0, p[2] * 0.92], [p[0], p[1] + H * 0.01, p[2]], [mix(p[0], topP[0], 0.45), p[1] + sH * 0.54, mix(p[2], topP[2], 0.45)], topP], 7)
    const maxFlex = 0.28
    drawStemTube(m, pts, {
      sides: 5, cap: 'none', radius: t => H * mix(0.013, 0.008, t), flexFn: t => t * maxFlex, ph,
      paint: t => m.skin(0.4, 0.45, 0.12).ink(mixc(pal.stem, pal.top, t), 0.78),
    })
    const aim = norm([Math.cos(ang) * 0.26 * rN, 1.0, Math.sin(ang) * 0.26 * rN])
    const bR = H * rng.range(0.11, 0.155) * (1.1 - 0.25 * rN)
    drawStarBloom(m, topP, aim, bR, det > 0.4 ? 11 : 8, rayCol, goldCol, pal.glow, {
      bindFlex: maxFlex, ph, cup: 0.08, reflex: 0.42, width: 0.22, domeH: 1.05, sides: 8,
    })
  })
}

/** 23. bmdillumbel — Towering delicate glowing lace-umbel herb chandeliers. */
function buildDillumbel(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.15, H * 0.06, H * 0.15, {
    nu: 12, nv: 5, seed: rng.range(1, 20), lobes: 5,
    paint: (u, v) => m.skin(0.35, 0.45, 0.12).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })
  biomeRoots(ctx, m, H, H * 0.05, 'web', [[0, 0, 0]])

  // Towering ribbed herb stalks topped with compound lace-umbel chandeliers!
  const stalkN = rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.21) % 1
    const sH = H * (i === 0 ? rng.range(0.92, 1.04) : rng.range(0.58, 0.88))
    const spread = H * (i === 0 ? 0.05 : rng.range(0.18, 0.36))
    const topP = [Math.cos(a) * spread, sH, Math.sin(a) * spread]
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.02, Math.sin(a) * H * 0.04],
      [Math.cos(a) * spread * 0.45, sH * 0.52, Math.sin(a) * spread * 0.45],
      topP,
    ], segs(10, det, 6))
    const maxFlex = 0.28
    drawStemTube(m, pts, {
      sides: 6,
      section: ang => 1 + 0.12 * Math.cos(ang * 6),
      radius: t => H * mix(0.017, 0.0085, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.38, 0.52, 0.15).ink(mixc(pal.stem, pal.top, t), 0.75 + 0.2 * t).glow(pal.glow, 0.12 * t),
    })

    // Wispy thread-foliage whorls along mid-stalk
    for (let w = 0; w < 2; w++) {
      const wt = 0.28 + w * 0.26
      const { p } = evalPath(pts, wt)
      const wFlex = wt * maxFlex
      for (let k = 0; k < 5; k++) {
        const ka = a + (k / 5) * TAU + w
        const wLen = H * rng.range(0.11, 0.17)
        const wEnd = [p[0] + Math.cos(ka) * wLen, p[1] + wLen * 0.28, p[2] + Math.sin(ka) * wLen]
        drawStemTube(m, [p, lerp(p, wEnd, 0.5), wEnd], {
          sides: 4, cap: 'point', radius: u => H * 0.0045 * (1 - 0.7 * u), flexFn: () => wFlex, ph,
          paint: u => m.ink(mixc(pal.top, pal.rim, u), 0.8).glow(pal.glow, 0.18 * u),
        })
      }
    }

    // Compound Lace-Umbel Chandelier! Primary spokes -> Secondary umbellets -> Glowing floret stars
    const spokeN = det > 0.4 ? 10 : 7
    const umbR = H * rng.range(0.14, 0.22) * (i === 0 ? 1.15 : 0.92)
    for (let k = 0; k < spokeN; k++) {
      const ka = (k / spokeN) * TAU + i * 0.4
      const ringScale = k % 3 === 0 ? 0.56 : 1.0
      const spokeEnd = [
        topP[0] + Math.cos(ka) * umbR * ringScale,
        topP[1] + umbR * (0.52 + 0.22 * (1 - ringScale)),
        topP[2] + Math.sin(ka) * umbR * ringScale,
      ]
      drawStemTube(m, [topP, spokeEnd], {
        sides: 4, cap: 'none', radius: () => H * 0.0042, flexFn: () => maxFlex, ph,
        paint: t => m.ink(mixc(pal.top, pal.disc, t), 0.85).glow(pal.glow, 0.25 + 0.35 * t),
      })
      // Secondary umbellet cluster of glowing micro-floret stars at every spoke tip
      const subN = 5
      const subR = umbR * 0.25
      for (let j = 0; j < subN; j++) {
        const ja = (j / subN) * TAU + k
        const fp = [spokeEnd[0] + Math.cos(ja) * subR, spokeEnd[1] + subR * 0.55, spokeEnd[2] + Math.sin(ja) * subR]
        drawStemTube(m, [spokeEnd, fp], {
          sides: 3, cap: 'none', radius: () => H * 0.0024, flexFn: () => maxFlex, ph,
          paint: () => m.ink(pal.rim, 0.9).glow(pal.glow, 0.45),
        })
        drawTurned(m, frame([fp[0], fp[1] - H * 0.002, fp[2]], UP), H * 0.017, [[0.35, 0], [1.0, 0.45], [0.65, 0.85], [0, 1.0]], {
          sides: 5,
          bindFlex: maxFlex,
          ph,
          paint: v => m.skin(0.6, 0.85, 0.35).ink(mixc(pal.disc, pal.tip, v), 1).glow(j % 2 === 0 ? pal.glow : pal.glow2, 0.65 + 0.35 * v),
        })
      }
    }
  }
}

/** 24. bmsporemint — Square-stemmed bioluminescent tiered-whorl alien mint bush. */
function buildSporemint(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  drawMound(m, [0, 0, 0], H * 0.2, H * 0.08, H * 0.2, {
    nu: 14, nv: 5, seed: rng.range(1, 20), lobes: 4,
    paint: (u, v) => m.skin(0.3, 0.4, 0.15).ink(mixc(pal.base, pal.stem, 1 - v), 0.7),
  })
  biomeRoots(ctx, m, H, H * 0.06, 'web', [[0, 0, 0]])

  // 5-7 distinctively SQUARE-STEMMED upright stalks with decussate leaves & pagoda-tiered glowing flower whorls!
  const stalkN = rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.18, 0.18)
    const ph = (i * 0.19) % 1
    const sH = H * (i === 0 ? rng.range(0.92, 1.04) : rng.range(0.62, 0.9))
    const spread = H * (i === 0 ? 0.04 : rng.range(0.18, 0.34))
    const maxFlex = 0.26
    const pts = curve([
      [Math.cos(a) * H * 0.04, H * 0.03, Math.sin(a) * H * 0.04],
      [Math.cos(a) * spread * 0.52, sH * 0.45, Math.sin(a) * spread * 0.52],
      [Math.cos(a) * spread, sH, Math.sin(a) * spread],
    ], segs(10, det, 6))

    // Square stem cross-section (`square: 0.88` — iconic Lamiaceae mint family trait!)
    drawStemTube(m, pts, {
      sides: 8,
      square: 0.88,
      radius: t => H * mix(0.022, 0.0085, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.32, 0.55, 0.22).ink(mixc(pal.base, pal.top, t), 0.72 + 0.25 * t).glow(pal.glow, 0.14 + 0.28 * t),
    })

    // Decussate (90°-alternating) pairs of scalloped mint leaves + stacked pagoda bioluminescent whorl rings!
    const tierN = det > 0.4 ? 5 : 4
    for (let k = 0; k < tierN; k++) {
      const kt = mix(0.24, 0.92, k / Math.max(1, tierN - 1))
      const { p, d } = evalPath(pts, kt)
      const kFlex = kt * maxFlex
      const pairA = a + (k % 2) * (Math.PI * 0.5)
      const scaleK = 1.05 - 0.55 * (k / tierN)

      // Opposite scalloped mint leaves (lower & mid tiers)
      if (k < tierN - 1) {
        const lLen = H * rng.range(0.15, 0.21) * scaleK
        for (const sgn of [-1, 1]) {
          const la = pairA + (sgn > 0 ? 0 : Math.PI)
          const lDir = norm([Math.cos(la) * 0.9, 0.3, Math.sin(la) * 0.9])
          const lPts = [p, mad(p, lDir, lLen * 0.5), mad(p, steer(lDir, DOWN, 0.25), lLen)]
          drawRibbon(m, lPts, {
            nu: 5,
            width: u => lLen * 0.34 * Math.sin(Math.pow(u, 0.58) * Math.PI) * (1 + 0.16 * Math.sin(u * 20)),
            arch: -0.22,
            ruffle: 0.14,
            thin: true,
            flexFn: () => kFlex,
            ph,
            paint: (u, v, t) => {
              const vein = 1 - Math.abs(u - 0.5) * 2
              m.skin(0.42, 0.55, 0.22).ink(mixc(pal.stem, pal.top, 0.3 + 0.6 * t), 0.72 + 0.25 * t).glow(pal.glow, 0.12 + 0.28 * vein)
            },
          })
        }
      }

      // Pagoda bioluminescent flower whorl (verticillaster) ringing the upper nodes!
      if (k >= 1) {
        const flN = 6
        const flR = H * 0.048 * scaleK
        for (let f = 0; f < flN; f++) {
          const fa = (f / flN) * TAU + k * 0.5
          const fDir = norm([Math.cos(fa) * 0.86, 0.42, Math.sin(fa) * 0.86])
          const fp = mad(p, fDir, H * 0.01)
          drawTurned(m, frame(fp, fDir), flR, [[0.25, -0.1], [0.45, 0.5], [0.92, 1.2], [0.68, 1.75], [0, 1.9]], {
            sides: 5,
            bindFlex: kFlex,
            ph,
            paint: v => m.skin(0.62, 0.72, 0.35).ink(mixc(pal.disc, pal.rim, v), 0.9).glow(k % 2 === 0 ? pal.glow2 : pal.glow, 0.45 + 0.55 * v),
          })
        }
      }
    }
  }
}

// =================================================================================================
// DOMAIN 6: WEIRD DESERT ALIEN SUCCULENTS (5 families)
// =================================================================================================

/** 25. bmpearlvine — Cascading string-of-pearls waterfall of glowing translucent jade marbles. */
function buildPearlvine(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Sculptural weathered desert outcrop / caudex pedestal rising solidly from y = 0
  const pedH = H * rng.range(0.72, 0.84)
  const pedPts = curve([
    [0, 0, 0],
    [H * 0.05, pedH * 0.35, H * 0.03],
    [-H * 0.03, pedH * 0.72, H * 0.04],
    [0, pedH, 0],
  ], segs(10, det, 7))
  const maxPedFlex = 0.08
  drawStemTube(m, pedPts, {
    sides: segs(12, det, 8),
    section: (a, t) => 1 + 0.14 * Math.sin(a * 5 + t * 4) + 0.08 * Math.cos(a * 3 - t * 6),
    radius: t => H * mix(0.24, 0.13, Math.pow(t, 0.75)) * (1 + 0.15 * Math.sin(t * Math.PI)),
    flexFn: t => t * maxPedFlex,
    paint: t => m.skin(0.2, 0.35, 0.08).ink(mixc(pal.base, pal.stem, 0.25 + 0.65 * t), 0.55 + 0.4 * t),
  })
  biomeRoots(ctx, m, H, H * 0.09, 'claw', [[0, 0, 0]])

  // Succulent crown cushion atop the pedestal
  const crownP = pedPts[pedPts.length - 1]
  drawTurned(m, frame([crownP[0], crownP[1] - H * 0.02, crownP[2]], UP), H * 0.14, [[0.85, 0], [1.05, 0.38], [0.85, 0.85], [0, 1.1]], {
    sides: 10,
    bindFlex: maxPedFlex,
    ph: 0,
    paint: v => m.skin(0.55, 0.7, 0.25).ink(mixc(pal.stem, pal.top, v), 0.75 + 0.2 * v).glow(pal.glow, 0.18 * v),
  })

  // Cascading string-of-pearls waterfall draping over the pedestal rim!
  const vineN = segs(15, det, 10)
  for (let i = 0; i < vineN; i++) {
    const a = (i / vineN) * TAU + rng.range(-0.14, 0.14)
    const ph = (i * 0.17) % 1
    const outR = H * rng.range(0.16, 0.28)
    const dropH = pedH * rng.range(0.58, 0.94)
    const rimP = [crownP[0] + Math.cos(a) * H * 0.11, crownP[1] + H * 0.04, crownP[2] + Math.sin(a) * H * 0.11]
    const elbowP = [crownP[0] + Math.cos(a) * outR * 0.92, crownP[1] - H * 0.04, crownP[2] + Math.sin(a) * outR * 0.92]
    const botP = [crownP[0] + Math.cos(a) * outR * 1.12, Math.max(H * 0.05, crownP[1] - dropH), crownP[2] + Math.sin(a) * outR * 1.12]
    const vPts = curve([rimP, elbowP, lerp(elbowP, botP, 0.52), botP], segs(10, det, 6))
    drawStemTube(m, vPts, {
      sides: 4, cap: 'point',
      radius: () => H * 0.006,
      flexFn: u => mix(maxPedFlex, maxPedFlex + 0.14, u),
      ph,
      paint: u => m.ink(mixc(pal.top, pal.rim, u), 0.85).glow(pal.glow, 0.22 * u),
    })

    // Glowing translucent jade marble-pearls strung along every waterfall strand!
    const beadN = det > 0.4 ? 8 : 5
    for (let k = 1; k <= beadN; k++) {
      const kt = mix(0.14, 0.96, k / beadN)
      const { p } = evalPath(vPts, kt)
      const outDir = norm([Math.cos(a) * 0.85, -0.35, Math.sin(a) * 0.85])
      const bR = H * rng.range(0.026, 0.038) * (1.12 - 0.42 * kt)
      const kFlex = mix(maxPedFlex, maxPedFlex + 0.14, kt)
      drawGlassOrb(m, p, outDir, bR, pal.disc, k % 3 === 0 ? pal.glow2 : pal.glow, {
        sides: 7,
        bindFlex: kFlex,
        ph,
        stretch: 1.05,
        coreScale: 0.46,
        coreGlow: 0.92,
        outerGlow: 0.4,
        soft: 0.72,
        gloss: 0.96,
        pearl: 0.45,
      })
    }
  }
}

/** 26. bmwelwitschia — Colossal thousand-year monster with two shredded glowing leather strap-leaves coiling across desert rock. */
function buildWelwitschia(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const crownR = H * rng.range(0.38, 0.48), crownH = H * rng.range(0.34, 0.44)

  // Deeply fissured ancient woody turnip-crown embedded solidly in desert rock at y = 0
  drawMound(m, [0, 0, 0], crownR, crownH, crownR * 0.82, {
    nu: segs(22, det, 14), nv: segs(9, det, 6), seed: rng.range(1, 30), lobes: 8, lobeAmp: 0.16, noiseAmp: 0.22, flatTop: 0.55,
    paint: (u, v, p) => {
      const h = clamp(p[1] / crownH, 0, 1)
      const fissure = Math.abs(noise(p[0] * 12, p[1] * 8, p[2] * 12))
      m.skin(0.18, 0.28, 0.05).ink(mixc(pal.base, pal.stem, h * 0.65 + fissure * 0.25), 0.48 + 0.45 * h).glow(pal.glow2, 0.08 * smooth(0.65, 1, h))
    },
  })

  // TWO monumental opposite strap-leaves that arch out of the two-lipped crater, coil across the desert, and shred into glowing ribbons!
  const axisA = rng.range(0, TAU)
  const stripsPerLeaf = det > 0.4 ? 4 : 3
  for (const sideSgn of [-1, 1]) {
    const baseA = axisA + (sideSgn > 0 ? 0 : Math.PI)
    const ph = sideSgn > 0 ? 0.15 : 0.65
    for (let s = 0; s < stripsPerLeaf; s++) {
      const stripOff = (s / (stripsPerLeaf - 1) - 0.5) * 2 // -1..1 across the broad strap
      const fanA = baseA + stripOff * 0.36
      const sLen = H * rng.range(1.15, 1.58) * (1.06 - 0.12 * Math.abs(stripOff))
      const nPts = segs(18, det, 12)
      const pts = []
      const coilDir = (s % 2 === 0 ? 1 : -1) * sideSgn
      for (let k = 0; k <= nPts; k++) {
        const u = k / nPts
        // Rise out of the crater lip, arch boldly outward, undulate across ground, and coil up at tattered tips!
        const ang = fanA + coilDir * Math.pow(u, 1.6) * rng.range(0.55, 1.15)
        const r = crownR * 0.22 + sLen * Math.pow(u, 0.88)
        const archY = crownH * 0.62 * (1 - smooth(0.08, 0.55, u)) + H * 0.24 * Math.sin(u * Math.PI * 2.1 + s) * (1 - u * 0.4) + H * 0.12 * Math.pow(u, 2.2)
        const y = Math.max(H * 0.03, archY)
        pts.push([Math.cos(ang) * r, y, Math.sin(ang) * r])
      }
      const stripW = H * rng.range(0.085, 0.12) * (1 - 0.12 * Math.abs(stripOff))
      drawRibbon(m, pts, {
        nu: 5,
        width: u => stripW * mix(1.05, 0.34, Math.pow(u, 1.4)),
        arch: 0.22,
        ruffle: 0.32,
        ruffleFreq: 4.5,
        twist: coilDir * 1.4,
        thin: true,
        flexFn: u => u * 0.12,
        ph,
        paint: (u, v, t) => {
          const edge = Math.abs(u - 0.5) * 2
          const col = mixc(mixc(pal.top, pal.disc, t * 0.75), pal.rim, edge * 0.55)
          m.skin(0.32, 0.48, 0.18).ink(col, 0.65 + 0.35 * (1 - t * 0.3)).glow(t > 0.65 ? pal.glow2 : pal.glow, 0.1 + 0.45 * smooth(0.55, 1, t) + 0.22 * edge)
        },
      })
    }
  }

  // Branched woody cone-stalks bristling with glowing scarlet-amber strobili rising from the central crater!
  const stalkN = rng.int(5, 7)
  for (let i = 0; i < stalkN; i++) {
    const a = (i / stalkN) * TAU + rng.range(-0.2, 0.2)
    const ph = (i * 0.19) % 1
    const baseP = [Math.cos(a) * crownR * 0.3, 0, Math.sin(a) * crownR * 0.3]
    const exitP = [Math.cos(a) * crownR * 0.34, crownH * 0.85, Math.sin(a) * crownR * 0.34]
    const sH = H * rng.range(0.36, 0.62)
    const forkP = [exitP[0] + Math.cos(a) * H * 0.12, exitP[1] + sH * 0.55, exitP[2] + Math.sin(a) * H * 0.12]
    const maxFlex = 0.18
    drawStemTube(m, [baseP, exitP, forkP], {
      sides: 5, cap: 'none', radius: t => H * mix(0.016, 0.011, t), flexFn: t => t * maxFlex * 0.55, ph,
      paint: () => m.ink(pal.stem, 0.78),
    })
    for (const sgn of [-1, 1]) {
      const ca = a + sgn * 0.45
      const tipP = [forkP[0] + Math.cos(ca) * H * 0.1, forkP[1] + sH * 0.45, forkP[2] + Math.sin(ca) * H * 0.1]
      drawStemTube(m, [forkP, tipP], {
        sides: 4, cap: 'none', radius: () => H * 0.009, flexFn: t => mix(maxFlex * 0.55, maxFlex, t), ph,
        paint: () => m.ink(pal.top, 0.82),
      })
      // Glowing scaled strobilus cone at tip
      drawTurned(m, frame([tipP[0], tipP[1] - H * 0.006, tipP[2]], UP), H * 0.042, [[0.35, 0], [0.85, 0.5], [0.95, 1.3], [0.6, 2.2], [0, 2.8]], {
        sides: 6,
        section: (ang, v) => 1 + 0.16 * Math.sin(ang * 6 + v * 18),
        bindFlex: maxFlex,
        ph,
        paint: v => m.skin(0.45, 0.72, 0.3).ink(mixc(pal.disc, pal.tip, v), 0.92).glow(pal.glow2, 0.48 + 0.52 * v),
      })
    }
  }
}

/** 27. bmcaudex — Sculptural fat-bellied bonsai jade-caudex bottle tree crowned with glowing rosette buds. */
function buildCaudex(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)
  const bellyH = H * rng.range(0.5, 0.62)
  const bellyR = H * rng.range(0.24, 0.32)

  // Sculptural fat-bellied bonsai bottle-caudex trunk grounded at y = 0
  const cPts = curve([
    [0, 0, 0],
    [H * 0.03, bellyH * 0.34, -H * 0.02],
    [-H * 0.02, bellyH * 0.72, H * 0.03],
    [0, bellyH, 0],
  ], segs(12, det, 8))
  const maxTrunkFlex = 0.1
  drawStemTube(m, cPts, {
    sides: segs(16, det, 10),
    section: (a, t) => 1 + 0.1 * Math.sin(a * 4 + t * 3) + 0.06 * Math.cos(a * 7),
    radius: t => bellyR * (0.68 + 0.52 * Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88)) * (1 - 0.48 * Math.pow(t, 1.6)),
    flexFn: t => t * maxTrunkFlex,
    paint: t => m.skin(0.28, 0.62, 0.22).ink(mixc(pal.base, mixc(pal.stem, pal.rim, 0.35), t), 0.62 + 0.36 * t).glow(pal.glow, 0.06 * t),
  })
  biomeRoots(ctx, m, H, bellyR * 0.52, 'claw', [[0, 0, 0]])

  // Stubby tapered pachycaul bonsai limbs erupting from the upper bottle shoulder
  const limbN = rng.int(5, 7)
  const shoulder = cPts[cPts.length - 1]
  for (let i = 0; i < limbN; i++) {
    const a = (i / limbN) * TAU + rng.range(-0.22, 0.22)
    const ph = (i * 0.19) % 1
    const isApex = i === 0
    const lLen = H * (isApex ? rng.range(0.32, 0.42) : rng.range(0.24, 0.38))
    const spread = isApex ? 0.14 : rng.range(0.45, 0.78)
    const start = [shoulder[0] + Math.cos(a) * bellyR * 0.28, shoulder[1] - H * (isApex ? 0.02 : 0.08), shoulder[2] + Math.sin(a) * bellyR * 0.28]
    const mid = [start[0] + Math.cos(a) * lLen * spread * 0.65, start[1] + lLen * 0.52, start[2] + Math.sin(a) * lLen * spread * 0.65]
    const end = [start[0] + Math.cos(a) * lLen * spread, start[1] + lLen * 0.96, start[2] + Math.sin(a) * lLen * spread]
    const lPts = curve([start, mid, end], 7)
    const limbFlex = maxTrunkFlex + 0.14
    drawStemTube(m, lPts, {
      sides: 8, cap: 'round',
      radius: t => bellyR * mix(0.36, 0.14, t),
      flexFn: t => mix(maxTrunkFlex, limbFlex, t),
      ph,
      paint: t => m.skin(0.32, 0.65, 0.22).ink(mixc(pal.stem, pal.top, t), 0.72 + 0.25 * t),
    })

    // Tight spiral succulent jade leaf rosette crowning every bonsai limb tip!
    const aim = norm(sub(end, mid))
    const rf = frame(end, steer(aim, UP, 0.55))
    const leafCount = det > 0.4 ? 9 : 6
    const rosR = H * rng.range(0.1, 0.145)
    for (let k = 0; k < leafCount; k++) {
      const ka = k * GOLDEN
      const tilt = 0.28 + (k / leafCount) * 0.55
      const lf = spin(rf, ka)
      m.at(lf, rosR)
      surface(m, 3, 4, (u, v) => {
        const s = (u - 0.5) * 2
        const w = 0.34 * Math.sin(Math.pow(v, 0.65) * Math.PI)
        const r = 0.04 + v * Math.sin(tilt) * 1.1
        const y = v * Math.cos(tilt) * 0.9 + (1 - s * s) * 0.08 * v
        return [r, y, s * w]
      }, {
        thin: true,
        paint: (u, v, pt) => {
          m.root(pt, UP, false).bind(limbFlex, ph).flex(0)
          m.skin(0.55, 0.72, 0.25).ink(mixc(pal.top, pal.disc, v * 0.7), 0.78 + 0.22 * v).glow(pal.glow, 0.14 + 0.28 * v * v)
        },
      })
    }

    // Glowing desert-rose trumpet star bud blooming right in the center of the rosette!
    drawStarBloom(m, mad(end, rf.y, rosR * 0.25), rf.y, rosR * 0.78, 5, pal.disc, pal.throat, pal.glow2, {
      bindFlex: limbFlex, ph, cup: 0.42, width: 0.44, domeH: 0.4,
    })
  }
}

/** 28. bmpricklypear — Stacked origami-like glowing turquoise paddle-cactus studded with neon fruit crowns. */
function buildPricklypear(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  /** Sculpt a single origami-faceted flattened cactus paddle (cladode) with golden-spined areoles. */
  const drawPaddle = (basePos, dir, planeAx, pLen, pW, pThick, flex0, flex1, ph, crownFruits) => {
    const f = frame(basePos, dir, planeAx)
    const nu = segs(12, det, 8), nv = segs(8, det, 6)
    m.at(f, 1)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      // Origami polygonal faceted paddle profile!
      const env = Math.sin(Math.pow(v, 0.72) * Math.PI)
      const facet = 1 + 0.075 * Math.cos(a * 6)
      const rx = pW * 0.5 * (0.28 + 0.72 * env) * facet
      const rz = pThick * 0.5 * (0.35 + 0.65 * env) * (1 + 0.12 * Math.cos(a * 4))
      const y = v * pLen
      return [Math.cos(a) * rx, y, Math.sin(a) * rz]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const hFlex = mix(flex0, flex1, v)
        m.root(p, UP, false).bind(hFlex, ph).flex(0)
        const crease = Math.abs(Math.cos(u * TAU * 3))
        const col = mixc(pal.top, pal.disc, 0.35 + 0.45 * v + 0.2 * crease)
        m.skin(0.52, 0.68, 0.38).ink(col, 0.7 + 0.3 * v).glow(pal.glow, 0.14 + 0.35 * crease * v)
      },
    })

    // Geometric golden-spined areole tufts dotted on both faces of the paddle
    const areoleN = det > 0.4 ? 6 : 4
    for (let k = 0; k < areoleN; k++) {
      const vt = mix(0.28, 0.82, k / Math.max(1, areoleN - 1))
      const sOff = (k % 2 === 0 ? 1 : -1) * pW * 0.2 * Math.sin(vt * Math.PI)
      const faceSgn = k % 3 === 0 ? -1 : 1
      const pos = add(add(mad(basePos, f.y, vt * pLen), mul(f.x, sOff)), mul(f.z, faceSgn * pThick * 0.34))
      const sDir = norm(add(mul(f.z, faceSgn * 0.85), mul(f.y, 0.45)))
      drawTurned(m, frame(pos, sDir), H * 0.018, PROFILES.spine, {
        sides: 4,
        bindFlex: mix(flex0, flex1, vt),
        ph,
        paint: v => m.ink(pal.tip, 1).glow(pal.glow2, 0.4 + 0.5 * v),
      })
    }

    // Neon prickly-pear tuna fruit goblets & glowing star blooms perched on the upper paddle rim!
    if (crownFruits) {
      const fCount = rng.int(2, 3)
      for (let k = 0; k < fCount; k++) {
        const side = (k / Math.max(1, fCount - 1) - 0.5) * 1.1
        const rimPos = add(mad(basePos, f.y, pLen * (0.9 - 0.08 * side * side)), mul(f.x, side * pW * 0.32))
        const fDir = norm(add(mul(f.y, 0.92), mul(f.x, side * 0.42)))
        const fruitR = H * rng.range(0.036, 0.05)
        drawTurned(m, frame(mad(rimPos, fDir, -fruitR * 0.3), fDir), fruitR, [[0.35, 0], [0.85, 0.55], [0.95, 1.35], [0.68, 1.95], [0.42, 2.05], [0, 1.85]], {
          sides: 7,
          bindFlex: flex1,
          ph,
          paint: v => m.skin(0.55, 0.78, 0.35).ink(mixc(pal.throat, pal.rim, v), 0.92).glow(pal.glow2, 0.52 + 0.48 * v),
        })
        if (k === 1 || fCount === 2) {
          drawStarBloom(m, mad(rimPos, fDir, fruitR * 1.8), fDir, fruitR * 1.65, 7, pal.tip, pal.disc, pal.glow2, {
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

  // Basal trunk paddle rooted at y = 0
  const p0Len = H * 0.38, p0W = H * 0.28, p0Th = H * 0.1
  const a0 = rng.range(0, TAU)
  const ax0 = [Math.cos(a0), 0, Math.sin(a0)]
  const p0 = drawPaddle([0, 0, 0], UP, ax0, p0Len, p0W, p0Th, 0, 0.08, 0, false)

  // Tier 1: 2-3 branching paddles sprouting from the basal pad
  const branches1 = [
    { pos: p0.left, dir: norm(add(mul(UP, 0.78), mul(p0.f.x, -0.62))), ax: rotate(ax0, UP, 0.55), ph: 0.2 },
    { pos: p0.right, dir: norm(add(mul(UP, 0.78), mul(p0.f.x, 0.62))), ax: rotate(ax0, UP, -0.55), ph: 0.5 },
    { pos: p0.top, dir: norm(add(mul(UP, 0.95), mul(p0.f.z, 0.3))), ax: rotate(ax0, UP, 1.35), ph: 0.8 },
  ]
  for (let i = 0; i < branches1.length; i++) {
    const b = branches1[i]
    const p1 = drawPaddle(b.pos, b.dir, b.ax, p0Len * rng.range(0.78, 0.92), p0W * 0.86, p0Th * 0.82, 0.08, 0.18, b.ph, false)
    // Tier 2: upper origami paddles crowned with neon fruits & star blooms!
    const subs = [
      { pos: p1.top, dir: steer(b.dir, UP, 0.45), ax: rotate(b.ax, UP, 0.75) },
      { pos: i % 2 === 0 ? p1.left : p1.right, dir: norm(add(mul(b.dir, 0.72), mul(p1.f.x, i % 2 === 0 ? -0.68 : 0.68))), ax: rotate(b.ax, UP, -0.65) },
    ]
    for (const sb of subs) {
      drawPaddle(sb.pos, sb.dir, sb.ax, p0Len * rng.range(0.62, 0.76), p0W * 0.7, p0Th * 0.72, 0.18, 0.28, b.ph, true)
    }
  }
}

/** 29. bmlivingstone — Split luminous quartz-window lithops stone-clusters blooming star flowers from their clefts. */
function buildLivingstone(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Low desert pebble-bed collar hugging y = 0
  drawMound(m, [0, 0, 0], H * 0.86, H * 0.1, H * 0.86, {
    nu: 18, nv: 5, seed: rng.range(1, 25), lobes: 7, lobeAmp: 0.14, flatTop: 0.75,
    paint: (u, v) => m.skin(0.2, 0.28, 0.06).ink(mixc(pal.base, pal.stem, 0.3 * (1 - v)), 0.55),
  })

  // Tight colony of 8-11 plump truncated split-pebble lithops bodies with glowing marbled quartz windows!
  const stoneN = rng.int(8, 11)
  spiral(stoneN, (i, rN, ang) => {
    const distR = i === 0 ? 0 : H * rng.range(0.24, 0.68) * Math.sqrt(rN)
    const cx = Math.cos(ang) * distR, cz = Math.sin(ang) * distR
    const sH = H * rng.range(0.42, 0.68) * (1.16 - 0.34 * rN)
    const sR = H * rng.range(0.16, 0.24) * (1.1 - 0.25 * rN)
    const cleftA = ang + rng.range(-0.6, 0.6)
    const ca = Math.cos(cleftA), sa = Math.sin(cleftA)
    const ph = (i * 0.19) % 1

    // Sculpted split-cleft stone body (two plump fused D-shaped lobes with a deep glowing fissure!)
    const nu = segs(20, det, 14), nv = segs(10, det, 7)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const rTop = v < 0.7 ? mix(0.68, 1.06, Math.pow(v / 0.7, 0.75)) : mix(1.06, 0.0, (v - 0.7) / 0.3)
      const lx = Math.cos(a) * rTop * sR
      const lz = Math.sin(a) * rTop * sR * 0.88
      // Deep central lithops cleft along lz = 0 across the flat top!
      const onTop = smooth(0.66, 0.82, v)
      const cleftDepth = Math.exp(-Math.pow(lz / (sR * 0.18), 2)) * onTop
      const y = v < 0.7
        ? sH * (v / 0.7)
        : sH * (1 + 0.14 * Math.sin(((v - 0.7) / 0.3) * Math.PI) - 0.44 * cleftDepth)
      const wx = cx + lx * ca - lz * sa
      const wz = cz + lx * sa + lz * ca
      return [wx, Math.max(0, y), wz]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(0, ph).flex(0)
        const onTop = smooth(0.66, 0.76, v)
        const [f1, f2] = cells(p[0] * 14 + i * 2.3, p[1] * 6, p[2] * 14 + i * 3.1)
        const vein = 1 - smooth(0.04, 0.22, f2 - f1)
        const sideCol = mixc(pal.base, pal.stem, clamp(p[1] / sH, 0, 1))
        const winCol = mixc(pal.disc, pal.rim, 0.35 + 0.65 * vein)
        const col = mixc(sideCol, winCol, onTop)
        m.skin(mix(0.24, 0.78, onTop), mix(0.35, 0.92, onTop), mix(0.1, 0.65, onTop))
          .ink(col, 0.65 + 0.35 * onTop)
          .glow(vein > 0.5 ? pal.glow2 : pal.glow, onTop * (0.2 + 0.65 * vein))
      },
    })

    // Radiant daisy-star flowers bursting straight out of the central clefts on the 4-5 tallest stones!
    if (i < 5) {
      const flBase = [cx, sH * 0.84, cz]
      const flTop = [cx, sH + H * rng.range(0.14, 0.26), cz]
      drawStemTube(m, [flBase, flTop], {
        sides: 5, cap: 'none', radius: () => H * 0.015, flexFn: t => t * 0.12, ph,
        paint: t => m.ink(mixc(pal.top, pal.disc, t), 0.85),
      })
      drawStarBloom(m, flTop, UP, sR * rng.range(0.95, 1.32), det > 0.4 ? 14 : 10, i % 2 === 0 ? pal.rim : pal.disc, pal.tip, i % 2 === 0 ? pal.glow : pal.glow2, {
        bindFlex: 0.12, ph, cup: 0.18, width: 0.18, domeH: 0.45,
      })
    }
  })
}

// =================================================================================================
// DOMAIN 7: RARE & BIZARRE FUNGI SUBTYPES (6 families)
// =================================================================================================

/** 30. bmbolete — Chunky glowing-pored velvet-capped giant bolete mushroom cluster. */
function buildBolete(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  const mushN = rng.int(3, 5)
  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = isMain ? 1.0 : rng.range(0.48, 0.78)
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.25, 0.25)
    const footR = isMain ? 0 : H * rng.range(0.18, 0.34)
    const mH = H * sc * rng.range(0.86, 1.02)
    const stipeH = mH * 0.68
    const baseR = H * 0.13 * sc
    const leanR = isMain ? H * 0.04 : H * rng.range(0.08, 0.18)
    const ph = (i * 0.23) % 1
    const maxFlex = 0.14

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const sPts = curve([foot, [mix(foot[0], topP[0], 0.42), stipeH * 0.48, mix(foot[2], topP[2], 0.42)], topP], segs(10, det, 7))

    // Chunky swollen bulbous reticulate (net-veined) bolete stipe!
    drawStemTube(m, sPts, {
      sides: segs(14, det, 9),
      cap: 'none',
      section: (ang, t) => 1 + 0.045 * Math.sin(ang * 8 + t * 20) * Math.sin(ang * 8 - t * 20),
      radius: t => baseR * (0.76 + 0.58 * Math.sin(Math.pow(t, 0.65) * Math.PI * 0.92)) * (1 - 0.34 * t),
      flexFn: t => t * maxFlex,
      ph,
      paint: (t, ang) => {
        const net = Math.abs(Math.sin(ang * 7 + t * 18)) * Math.abs(Math.sin(ang * 7 - t * 18))
        const col = mixc(pal.rim, pal.stem, 0.32 + 0.35 * (1 - t) + 0.28 * (1 - net))
        m.skin(0.35, 0.42, 0.1).ink(col, 0.68 + 0.3 * t).glow(pal.glow, 0.12 * smooth(0.65, 1, t))
      },
    })

    // Plush domed velvet cap + thick spongy glowing honeycomb-pored underside!
    const capR = H * rng.range(0.28, 0.36) * sc
    const capH = capR * rng.range(0.62, 0.78)
    const capDir = norm([Math.cos(a) * (isMain ? 0.08 : 0.22), 1.0, Math.sin(a) * (isMain ? 0.08 : 0.22)])
    const cf = frame([topP[0], topP[1] - capH * 0.12, topP[2]], capDir)
    const nu = segs(22, det, 14), nv = segs(12, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU
      const lob = 1 + 0.055 * Math.sin(ang * 5 + i)
      if (v <= 0.42) {
        // Thick spongy glowing pore-tube cushion underside (stipe collar -> rounded rim)
        const s = v / 0.42
        const r = mix(baseR * 0.45, capR * lob, Math.pow(s, 0.85))
        const poreBump = 0.012 * capR * Math.sin(ang * 24) * Math.sin(s * 20)
        const y = -capH * 0.16 * Math.sin(s * Math.PI) + poreBump
        return [Math.cos(ang) * r, y, Math.sin(ang) * r]
      }
      // Plush domed velvet upper cap (rim -> apex)
      const s = (v - 0.42) / 0.58
      const r = capR * lob * Math.cos(s * Math.PI * 0.5)
      const y = capH * Math.pow(Math.sin(s * Math.PI * 0.5), 0.78)
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const isPore = v <= 0.44
        if (isPore) {
          const honey = 0.5 + 0.5 * Math.sin(u * TAU * 18) * Math.sin(v * 38)
          m.skin(0.75, 0.45, 0.22).ink(mixc(pal.disc, pal.tip, honey * 0.65), 0.88 + 0.12 * honey).glow(pal.glow, 0.58 + 0.42 * honey)
        } else {
          const s = (v - 0.44) / 0.56
          m.skin(0.32, 0.25, 0.12).ink(mixc(pal.top, pal.base, 0.25 + 0.65 * s), 0.62 + 0.35 * (1 - s)).glow(pal.glow2, 0.06 * (1 - s))
        }
      },
    })
  }
}

/** 31. bmtruffle — Cracked subterranean marble-veined geode truffle spheres glowing along inner veins. */
function buildTruffle(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Mycelial earth bed hugging y = 0
  drawMound(m, [0, 0, 0], H * 0.88, H * 0.1, H * 0.88, {
    nu: 18, nv: 5, seed: rng.range(1, 20), lobes: 6, flatTop: 0.75,
    paint: (u, v) => m.skin(0.25, 0.3, 0.1).ink(mixc(pal.base, pal.stem, 0.3 * (1 - v)), 0.55).glow(pal.glow, 0.12 * (1 - v)),
  })

  // Cluster of 5-8 chunky warty polygonal obsidian-earth truffle geodes cracked open with glowing marble veins!
  const trufN = rng.int(5, 8)
  spiral(trufN, (i, rN, ang) => {
    const isMain = i === 0
    const distR = isMain ? 0 : H * rng.range(0.26, 0.62) * Math.sqrt(rN)
    const cx = Math.cos(ang) * distR, cz = Math.sin(ang) * distR
    const R = H * (isMain ? rng.range(0.38, 0.46) : rng.range(0.18, 0.3))
    const cy = R * 0.66
    const ph = (i * 0.21) % 1
    const nu = segs(20, det, 14), nv = segs(12, det, 8)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const phi = v * Math.PI // 0 top .. PI bottom
      const nx = Math.sin(phi) * Math.cos(a), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(a)
      // Polygonal pyramidal truffle warts + deep glowing geological Voronoi marble fissures!
      const [f1, f2] = cells(nx * 2.8 + i * 3.7, ny * 2.8 + i * 1.9, nz * 2.8 + i * 2.5)
      const crack = 1 - smooth(0.02, 0.19, f2 - f1)
      const wart = 0.085 * Math.sin(a * 9 + phi * 7 + i) * Math.cos(phi * 9 - a * 5)
      const rad = R * (1 + wart - 0.18 * crack)
      const y = Math.max(0, cy + ny * rad * 0.88)
      return [cx + nx * rad, y, cz + nz * rad]
    }, {
      loop: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(0, ph).flex(0)
        const nx = (p[0] - cx) / R, ny = (p[1] - cy) / (R * 0.88), nz = (p[2] - cz) / R
        const [f1, f2] = cells(nx * 2.8 + i * 3.7, ny * 2.8 + i * 1.9, nz * 2.8 + i * 2.5)
        const crack = 1 - smooth(0.02, 0.22, f2 - f1)
        const col = mixc(mixc(pal.base, pal.stem, 0.35), pal.tip, crack)
        m.skin(mix(0.18, 0.78, crack), mix(0.45, 0.96, crack), mix(0.15, 0.75, crack))
          .ink(col, 0.5 + 0.5 * crack)
          .glow(i % 2 === 0 ? pal.glow : pal.glow2, crack * crack * 0.98)
      },
    })

    // Sparkling crystal spore clusters erupting from the top geode fissure on the 3 largest truffles!
    if (i < 3) {
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * TAU + i
        const cDir = norm([Math.cos(ka) * 0.45, 0.9, Math.sin(ka) * 0.45])
        drawTurned(m, frame([cx + Math.cos(ka) * R * 0.18, cy + R * 0.48, cz + Math.sin(ka) * R * 0.18], cDir), R * 0.18, PROFILES.crystal, {
          sides: 5,
          bindFlex: 0,
          ph,
          paint: v => m.skin(0.75, 0.98, 0.85).ink(pal.tip, 1).glow(pal.glow2, 0.65 + 0.35 * v),
        })
      }
    }
  })
}

/** 32. bmcupfungus — Clustered neon scarlet-gold translucent goblet cup-fungi brimming with glowing spore-dew. */
function buildCupfungus(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Grounded mossy rot base
  drawMound(m, [0, 0, 0], H * 0.42, H * 0.08, H * 0.42, {
    nu: 16, nv: 5, seed: rng.range(1, 20), lobes: 6,
    paint: (u, v) => m.skin(0.3, 0.35, 0.1).ink(mixc(pal.base, pal.stem, 1 - v), 0.65),
  })

  // Lush cluster of 7-10 stalked translucent scarlet-gold goblet cup-fungi brimming with luminous spore-dew!
  const cupN = rng.int(7, 10)
  spiral(cupN, (i, rN, ang) => {
    const isMain = i === 0
    const sc = isMain ? 1.05 : rng.range(0.54, 0.92) * (1.1 - 0.25 * rN)
    const distR = isMain ? 0 : H * rng.range(0.16, 0.46) * Math.sqrt(rN)
    const ph = (i * 0.19) % 1
    const sH = H * rng.range(0.32, 0.66) * sc
    const foot = [Math.cos(ang) * distR * 0.55, H * 0.02, Math.sin(ang) * distR * 0.55]
    const cupBase = [Math.cos(ang) * distR, sH, Math.sin(ang) * distR]
    const maxFlex = 0.16

    // Slender goblet stem
    const sPts = curve([foot, [mix(foot[0], cupBase[0], 0.5), sH * 0.52, mix(foot[2], cupBase[2], 0.5)], cupBase], 6)
    drawStemTube(m, sPts, {
      sides: 7, cap: 'none', radius: t => H * mix(0.036, 0.028, t) * sc, flexFn: t => t * maxFlex, ph,
      paint: t => m.skin(0.55, 0.65, 0.2).ink(mixc(pal.stem, pal.disc, t), 0.78 + 0.2 * t).glow(pal.glow, 0.15 * t),
    })

    // Deeply concave translucent scarlet-gold goblet bowl (outer wall -> scalloped rim -> glossy inner hymenium!)
    const cupR = H * rng.range(0.16, 0.24) * sc
    const cupH = cupR * rng.range(0.95, 1.25)
    const tiltDir = norm([Math.cos(ang) * (isMain ? 0.05 : 0.34), 1.0, Math.sin(ang) * (isMain ? 0.05 : 0.34)])
    const cf = frame([cupBase[0], cupBase[1] - cupH * 0.06, cupBase[2]], tiltDir)
    const nu = segs(20, det, 12), nv = segs(12, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const scallop = 1 + 0.08 * Math.sin(a * 5 + i)
      if (v <= 0.5) {
        // Outer translucent chalice wall
        const s = v / 0.5
        const r = cupR * mix(0.16, 1.0, Math.pow(s, 0.62)) * scallop
        const y = cupH * s + (s > 0.8 ? 0.06 * cupH * Math.sin(a * 5 + i) : 0)
        return [Math.cos(a) * r, y, Math.sin(a) * r]
      }
      // Concave glowing inner hymenium basin plunging down into the goblet!
      const s = (v - 0.5) / 0.5
      const r = cupR * 0.92 * (1 - s) * scallop
      const y = cupH * (1 - 0.82 * Math.pow(s, 0.72))
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const inner = v > 0.5
        const rim = Math.exp(-Math.pow((v - 0.5) / 0.09, 2))
        const col = inner ? mixc(pal.disc, pal.tip, (v - 0.5) * 1.4) : mixc(pal.top, pal.disc, v * 2)
        m.skin(inner ? 0.72 : 0.65, inner ? 0.94 : 0.75, 0.35)
          .ink(mixc(col, pal.rim, rim * 0.7), 0.75 + 0.25 * (inner ? 1 : v * 2))
          .glow(inner || rim > 0.4 ? pal.glow2 : pal.glow, inner ? 0.45 + 0.5 * (v - 0.5) * 2 : 0.18 + 0.65 * rim)
      },
    })

    // Shimmering translucent spore-dew bead brimming inside the goblet basin!
    const dewP = mad(cupBase, tiltDir, cupH * 0.24)
    drawGlassOrb(m, dewP, tiltDir, cupR * 0.38, pal.tip, pal.glow2, {
      sides: 7, bindFlex: maxFlex, ph, stretch: 0.72, coreScale: 0.55, coreGlow: 0.98, outerGlow: 0.52, soft: 0.78, gloss: 0.99, pearl: 0.55,
    })
  })
}

/** 33. bmrusthorn — Erupting orange-gold crystalline cedar-apple rust spore-horns radiating from a woody gall. */
function buildRusthorn(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  // Gnarled woody host-branch pedestal rising solidly from y = 0
  const gallCenter = [0, H * 0.48, 0]
  const pedPts = curve([
    [-H * 0.08, 0, H * 0.06],
    [-H * 0.03, H * 0.24, H * 0.02],
    gallCenter,
    [H * 0.08, H * 0.72, -H * 0.06],
  ], segs(10, det, 7))
  const maxPedFlex = 0.14
  drawStemTube(m, pedPts, {
    sides: 8, cap: 'point',
    section: (a, t) => 1 + 0.12 * Math.sin(a * 4 + t * 8),
    radius: t => H * mix(0.085, 0.024, t),
    flexFn: t => t * maxPedFlex,
    paint: t => m.skin(0.2, 0.32, 0.05).ink(mixc(pal.base, pal.stem, t * 0.8), 0.62 + 0.28 * t),
  })
  biomeRoots(ctx, m, H, H * 0.075, 'claw', [[-H * 0.08, 0, H * 0.06]])

  // Sculpted dimpled dark-bronze cedar-apple galls (1 primary + 1 satellite gall directly on the host stem)
  const satCenter = evalPath(pedPts, 0.38).p
  const galls = [
    { c: gallCenter, r: H * rng.range(0.18, 0.23), horns: segs(22, det, 14), flex: maxPedFlex * 0.65 },
    { c: satCenter, r: H * rng.range(0.11, 0.14), horns: segs(10, det, 7), flex: maxPedFlex * 0.38 },
  ]
  for (let gIdx = 0; gIdx < galls.length; gIdx++) {
    const g = galls[gIdx]
    const cf = frame(g.c, UP)
    m.at(cf, g.r)
    surface(m, segs(16, det, 10), segs(10, det, 7), (u, v) => {
      const a = u * TAU, phi = v * Math.PI
      const dimple = 1 - 0.1 * Math.pow(Math.abs(Math.sin(a * 5) * Math.sin(phi * 4)), 2)
      return [Math.sin(phi) * Math.cos(a) * dimple, Math.cos(phi) * dimple, Math.sin(phi) * Math.sin(a) * dimple]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(g.flex, gIdx * 0.3).flex(0)
        m.skin(0.24, 0.38, 0.12).ink(mixc(pal.base, pal.stem, 0.4 + 0.4 * Math.sin(v * Math.PI)), 0.65).glow(pal.glow, 0.15)
      },
    })

    // Radial erupting orange-gold crystalline translucent gelatinous telial spore-horns!
    for (let k = 0; k < g.horns; k++) {
      const yNorm = 1 - (k + 0.5) / g.horns * 1.65 // top hemisphere down to lower equator
      const phi = Math.acos(clamp(yNorm, -0.55, 0.96))
      const theta = k * GOLDEN + gIdx * 1.7
      const dir = norm([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)])
      const start = mad(g.c, dir, g.r * 0.88)
      const hLen = H * rng.range(0.24, 0.44) * (gIdx === 0 ? 1.0 : 0.74)
      const sw = perp(dir)
      const bendDir = steer(dir, UP, rng.range(0.22, 0.48))
      const hPts = curve([
        start,
        add(mad(start, dir, hLen * 0.42), mul(sw, (k % 2 ? 1 : -1) * hLen * 0.12)),
        add(mad(start, bendDir, hLen * 0.78), mul(sw, (k % 2 ? -1 : 1) * hLen * 0.1)),
        mad(start, bendDir, hLen),
      ], segs(8, det, 5))
      const hR = g.r * rng.range(0.14, 0.21)
      const ph = (k * 0.13 + gIdx * 0.4) % 1
      drawStemTube(m, hPts, {
        sides: 6,
        facets: 5,
        cap: 'point',
        radius: t => hR * mix(1.05, 0.12, Math.pow(t, 0.78)) * (1 + 0.18 * Math.sin(t * Math.PI)),
        flexFn: t => mix(g.flex, g.flex + 0.14, t),
        ph,
        paint: t => m.skin(0.75, 0.92, 0.45).ink(mixc(pal.disc, pal.tip, t * 0.85), 0.88 + 0.12 * t).glow(k % 3 === 0 ? pal.glow2 : pal.glow, 0.48 + 0.52 * t),
      })
    }
  }
}

/** 34. bmmilkcap — Fluted funnel milkcap mushrooms weeping glowing luminous latex droplets from their gills. */
function buildMilkcap(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  const mushN = rng.int(3, 5)
  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = isMain ? 1.02 : rng.range(0.52, 0.82)
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.25, 0.25)
    const footR = isMain ? 0 : H * rng.range(0.18, 0.34)
    const mH = H * sc * rng.range(0.84, 1.0)
    const stipeH = mH * 0.64
    const stipeR = H * 0.068 * sc
    const leanR = isMain ? H * 0.03 : H * rng.range(0.08, 0.16)
    const ph = (i * 0.21) % 1
    const maxFlex = 0.18

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const sPts = curve([foot, [mix(foot[0], topP[0], 0.45), stipeH * 0.5, mix(foot[2], topP[2], 0.45)], topP], 8)
    drawStemTube(m, sPts, {
      sides: 10, cap: 'none',
      radius: t => stipeR * mix(1.22, 0.88, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: t => m.skin(0.42, 0.58, 0.2).ink(mixc(pal.stem, pal.rim, 0.3 + 0.55 * t), 0.72 + 0.25 * t).glow(pal.glow, 0.16 * t),
    })

    // Fluted concentric-zoned funnel milkcap (depressed central funnel + rolled wavy rim!)
    const capR = H * rng.range(0.28, 0.36) * sc
    const funnelH = capR * 0.58
    const capDir = norm([Math.cos(a) * (isMain ? 0.06 : 0.24), 1.0, Math.sin(a) * (isMain ? 0.06 : 0.24)])
    const cf = frame([topP[0], topP[1] - funnelH * 0.18, topP[2]], capDir)
    const nu = segs(24, det, 14), nv = segs(12, det, 8)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU
      const wave = 1 + 0.08 * Math.sin(ang * 6 + i * 1.4)
      if (v <= 0.45) {
        // Underside gill-skirt sloping cleanly upward from stipe to fluted rim
        const s = v / 0.45
        const r = mix(stipeR * 0.78, capR * wave, Math.pow(s, 0.88))
        const gill = 0.018 * capR * Math.cos(ang * 24) * smooth(0.15, 0.9, s)
        const y = funnelH * Math.pow(s, 1.15) - 0.04 * capR * s + gill
        return [Math.cos(ang) * r, y, Math.sin(ang) * r]
      }
      // Deeply depressed concentric-zoned upper funnel basin!
      const s = (v - 0.45) / 0.55
      const r = capR * wave * (1 - s)
      const y = funnelH * (1 - 0.88 * Math.pow(s, 0.65)) + 0.035 * capR * Math.sin(s * 18) * (1 - s)
      return [Math.cos(ang) * r, y, Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const isGill = v <= 0.46
        if (isGill) {
          const ridge = 0.5 + 0.5 * Math.cos(u * TAU * 24)
          m.skin(0.6, 0.68, 0.28).ink(mixc(pal.disc, pal.tip, ridge * 0.6), 0.75 + 0.25 * ridge).glow(pal.glow, 0.25 + 0.45 * ridge)
        } else {
          const s = (v - 0.46) / 0.54
          const zone = 0.5 + 0.5 * Math.sin(s * 24)
          m.skin(0.45, 0.72, 0.35).ink(mixc(pal.top, pal.disc, 0.25 + 0.55 * zone + 0.2 * (1 - s)), 0.72 + 0.28 * (1 - s)).glow(pal.glow2, 0.14 + 0.28 * zone)
        }
      },
    })

    // Weeping glowing luminous latex droplets clinging along the underside gill edges!
    const dropN = det > 0.4 ? 10 : 6
    for (let d = 0; d < dropN; d++) {
      const da = (d / dropN) * TAU + i * 0.7
      const rFrac = d % 2 === 0 ? 0.78 : 0.52
      const localP = [Math.cos(da) * capR * rFrac, funnelH * Math.pow(rFrac, 1.15) - 0.02 * capR * rFrac, Math.sin(da) * capR * rFrac]
      const worldP = add(cf.o, add(mul(cf.x, localP[0]), add(mul(cf.y, localP[1]), mul(cf.z, localP[2]))))
      const dR = H * rng.range(0.018, 0.028) * sc
      drawTurned(m, frame(mad(worldP, DOWN, -dR * 0.55), DOWN), dR, PROFILES.drop, {
        sides: 6,
        bindFlex: maxFlex,
        ph,
        paint: v => m.skin(0.75, 0.98, 0.55).ink(pal.tip, 1).glow(d % 2 === 0 ? pal.glow : pal.glow2, 0.72 + 0.28 * v),
      })
    }
  }
}

/** 35. bmelfinsaddle — Surreal twisted velvet saddle-lobed mushroom perched on a deeply fluted skeletal stipe. */
function buildElfinsaddle(ctx, m) {
  const { rng, pal, height: H, detail } = ctx
  const det = clamp(detail ?? 0.5, 0.2, 1)

  const mushN = rng.int(3, 5)
  for (let i = 0; i < mushN; i++) {
    const isMain = i === 0
    const sc = isMain ? 1.02 : rng.range(0.54, 0.84)
    const a = (i / Math.max(1, mushN - 1)) * TAU + rng.range(-0.25, 0.25)
    const footR = isMain ? 0 : H * rng.range(0.16, 0.3)
    const mH = H * sc * rng.range(0.84, 1.02)
    const stipeH = mH * 0.68
    const stipeR = H * 0.088 * sc
    const leanR = isMain ? H * 0.03 : H * rng.range(0.06, 0.14)
    const ph = (i * 0.23) % 1
    const maxFlex = 0.18

    const foot = [Math.cos(a) * footR, 0, Math.sin(a) * footR]
    const topP = [foot[0] + Math.cos(a) * leanR, stipeH, foot[2] + Math.sin(a) * leanR]
    const sPts = curve([foot, [mix(foot[0], topP[0], 0.45), stipeH * 0.5, mix(foot[2], topP[2], 0.45)], topP], segs(11, det, 7))

    // Deeply fluted, lacunose skeletal-ribbed stipe (iconic Helvella gothic pillar!)
    const fluteN = 7
    drawStemTube(m, sPts, {
      sides: segs(21, det, 14),
      cap: 'none',
      twist: (i % 2 ? 1 : -1) * 0.9,
      section: (ang, t) => {
        const rib = Math.pow(0.5 + 0.5 * Math.cos(ang * fluteN), 2.2)
        const pocket = 0.14 * Math.sin(t * 24 + ang * 3)
        return 0.58 + 0.58 * rib + pocket * (1 - rib)
      },
      radius: t => stipeR * mix(1.32, 0.72, t),
      flexFn: t => t * maxFlex,
      ph,
      paint: (t, ang) => {
        const rib = Math.pow(0.5 + 0.5 * Math.cos(ang * fluteN), 2.2)
        const col = mixc(pal.base, pal.rim, 0.25 + 0.65 * rib)
        m.skin(0.28, 0.5, 0.2).ink(col, 0.52 + 0.45 * rib).glow(pal.glow, 0.35 * (1 - rib) * (0.4 + 0.6 * t))
      },
    })

    // Surreal twisted billowing velvet 2- and 3-lobed hyperbolic saddle-cap perched atop the fluted stipe!
    const lobeCount = i % 2 === 0 ? 2 : 3
    const capR = H * rng.range(0.24, 0.34) * sc
    const capDir = norm([Math.cos(a) * (isMain ? 0.05 : 0.2), 1.0, Math.sin(a) * (isMain ? 0.05 : 0.2)])
    const cf = frame([topP[0], topP[1] - H * 0.02 * sc, topP[2]], capDir)
    const nu = segs(26, det, 16), nv = segs(10, det, 7)
    m.at(cf, 1)
    surface(m, nu, nv, (u, v) => {
      const ang = u * TAU
      // Hyperbolic paraboloid / twisted billowing saddle-lobe geometry!
      const rad = capR * Math.pow(v, 0.76) * (0.72 + 0.36 * Math.abs(Math.cos(ang * lobeCount * 0.5 + i)))
      const saddleY = capR * 0.72 * Math.pow(v, 1.15) * Math.cos(ang * lobeCount + i * 1.1)
      const domeY = capR * 0.42 * Math.sin(v * Math.PI * 0.82)
      const curl = capR * 0.16 * v * v * Math.sin(ang * (lobeCount + 2) + v * 4)
      const twistA = ang + 0.45 * v * (i % 2 ? 1 : -1)
      return [Math.cos(twistA) * rad, domeY + saddleY + curl, Math.sin(twistA) * rad]
    }, {
      loop: true,
      thin: true,
      paint: (u, v, pt) => {
        m.root(pt, UP, false).bind(maxFlex, ph).flex(0)
        const rimGlow = smooth(0.68, 1, v)
        const col = mixc(pal.base, mixc(pal.throat, pal.disc, 0.5), 0.25 + 0.65 * v)
        m.skin(0.35, 0.38, 0.28).ink(mixc(col, pal.rim, rimGlow * 0.75), 0.55 + 0.45 * v).glow(i % 2 === 0 ? pal.glow : pal.glow2, 0.1 + 0.75 * rimGlow * rimGlow)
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
