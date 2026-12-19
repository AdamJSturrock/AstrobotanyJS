// Deep-Sea Horror & Cryptid Anatomy Flora Engine.
// Five procedural abyssal & cryptid botanical-organ archetypes compiled into AstrobotanyJS builders:
//   1) skeleton     — Ossified ribcages cradling beating heart-fruits, vertebral bamboo, pelvic arches, skull chalices
//   2) ctenophore   — Translucent comb-jelly glass lobes lined with 8 longitudinal rainbow-iridescent cilia paddle rows
//   3) predator     — Porcelain-fanged snap-jaws, viperfish fang baskets, spiny gullets & overarching anglerfish lure rods
//   4) cordyceps    — Crimson-gold branching spore antlers & club towers erupting from calcified insect-chrysalis husks
//   5) siphonophore — Drifting & stalked translucent gas-float bells trailing chandelier curtains of glowing zooid beads
//
// Zero-tear & zero-floating guarantee:
//   - Every structural spine/stalk/arch uses per-ring `m.root(q, UP, false).bind(flexAt(t), ph).flex(0)` with `keepRoot: true`.
//   - Every child organ (rib, fang, cilia paddle, antler, zooid curtain, heart vessel, lure) snaps to its parent's surface
//     with matching `bind(parentFlex, ph)` and keeps `along = 0` across its attachment collar before flexing smoothly toward tips.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const BONE = [0.92, 0.89, 0.82]
const BONE_DARK = [0.64, 0.59, 0.52]
const PORCELAIN = [0.98, 0.97, 0.94]
const CHITIN_LIGHT = [0.58, 0.49, 0.39]
const CHITIN_DARK = [0.22, 0.17, 0.14]

const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Smooth spectral rainbow RGB (linear-friendly vibrant bioluminescent hues) for ctenophore comb cilia. */
function rainbowRGB(t) {
  const h = ((t % 1) + 1) % 1 * TAU
  return [
    clamp(0.52 + 0.48 * Math.cos(h), 0.04, 1),
    clamp(0.52 + 0.48 * Math.cos(h - TAU / 3), 0.04, 1),
    clamp(0.52 + 0.48 * Math.cos(h - TAU * 2 / 3), 0.04, 1),
  ]
}

/** Evaluate point & unit tangent along a polyline at t in [0, 1]. */
function evalPath(pts, t) {
  const n = pts.length - 1
  if (n <= 0) return { p: pts[0] ?? [0, 0, 0], d: UP }
  const f = clamp(t, 0, 1) * n
  const j = Math.min(n - 1, Math.floor(f))
  const s = f - j
  const p = lerp(pts[j], pts[j + 1], s)
  const d = norm(sub(pts[j + 1], pts[j]))
  return { p, d }
}

/** Grounded root pass supporting multiple foot origins. */
function abyssalRoots(ctx, m, H, r = H * 0.1, style = 'web', origins = [[0, 0, 0]]) {
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.18, o[2]], r: r * 0.55, t: 0.2, flex: 0.08, phase: 0, len: H * 0.18, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  const sk = { limbs, tips: [], height: H, length: H }
  const fn = ROOTS[style] ?? ROOTS.web
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

/**
 * Draw a zero-tear stem/branch/rib tube in world space.
 * Per-ring `m.root(q, UP, false)` + `bind(flexFn(t), ph)` + `flex(amp, alongFn(t), flexPh)`.
 * Default `alongFn` holds `along === 0` over the attachment collar (`t <= 0.28`) so joints stay 100% locked even in storms!
 */
function drawStemTube(m, pts, {
  radius,
  sides = 8,
  section,
  flat = 1,
  twist = 0,
  cap = 'round',
  flexFn = t => t * 0.3,
  ph = 0,
  amp = 0,
  flexPh = 0,
  alongFn = t => smooth(0.28, 1, t) ** 2,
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
    keepRoot: true,
    radius,
    paint: (t, a, p, n) => {
      const f = clamp(t, 0, 1) * N
      const j = Math.min(N - 1, Math.floor(f))
      const q = lerp(pts[j], pts[j + 1], f - j)
      const al = amp > 0 ? alongFn(t) : 0
      m.root(q, UP, false).bind(flexFn(t), ph).flex(amp, al, flexPh)
      paint?.(t, a, p, n, q)
    },
  })
}

/**
 * Draw a curved needle-sharp porcelain fang anchored directly onto a host surface vertex `basePos`.
 * Ring 0 sits directly at `basePos` (zero gap!) and rings flex with `0` so jaw & fang move in exact lockstep.
 */
function drawPorcelainFang(m, basePos, dir, length, radius, bendDir, bindFlex, ph, lit, glowCol, sides = 5) {
  const d = norm(dir)
  const b = bendDir ? norm(bendDir) : perp(d)
  const pts = [basePos]
  const segs = 4
  for (let i = 1; i <= segs; i++) {
    const t = i / segs
    pts.push(add(mad(basePos, d, t * length), mul(b, t * t * length * 0.34)))
  }
  drawStemTube(m, pts, {
    sides,
    cap: 'point',
    radius: t => radius * (1 - t) ** 0.72 * (1 + 0.1 * smooth(0, 0.25, t) * (1 - t)),
    flexFn: () => bindFlex,
    ph,
    paint: t => {
      const col = mixc(BONE_DARK, PORCELAIN, smooth(0, 0.35, t))
      m.skin(0.22, 0.96, 0.14).ink(col, 0.55 + 0.45 * t).glow(glowCol, smooth(0.65, 1, t) * 0.28 * lit)
    },
  })
}

/**
 * Draw a pulsing ribbed bioluminescent heart-fruit anchored at `center` (stem-rooted for 0-tear breathing/sway).
 */
function drawHeartFruit(ctx, m, center, R, bindFlex, ph) {
  const { pal, lit } = ctx
  const nu = ctx.k(16, 10), nv = ctx.k(12, 7)
  m.at(frame(center, UP), R)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  // Heart-fruit (skin-rooted `m.root(p, UP, false)` so attached arterial vessels stay 0%-tear locked during breathing/throbbing)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const taper = mix(0.42, 1.08, smooth(0, 0.68, v)) * (1 - 0.18 * smooth(0.82, 1, v))
    const biLobe = 1 + 0.18 * Math.cos(a * 2) * smooth(0.35, 0.85, v)
    const veinRidge = 1 + 0.055 * Math.sin(a * 7 + v * 5) * cp
    const rx = cp * taper * biLobe * veinRidge * 0.86
    const rz = cp * taper * (1 - 0.14 * Math.cos(a * 2) * smooth(0.35, 0.85, v)) * veinRidge * 0.72
    const y = sp * 1.15 - 0.12 * Math.cos(a * 2) * smooth(0.75, 1, v)
    return [Math.cos(a) * rx, y, Math.sin(a) * rz]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU
      const vein = Math.pow(0.5 + 0.5 * Math.sin(a * 7 + v * 5), 6)
      const col = mixc(pal.throat, pal.discAt(0.25 + v * 0.65), 0.55 + 0.35 * v)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.78, 0.95, 0.18)
        .ink(col, 0.55 + 0.45 * v)
        .glow(vein > 0.45 ? pal.glow2 : pal.glow, (0.38 + vein * 0.62 + smooth(0.3, 0.75, v) * 0.25) * lit)
    },
  })
  m.at()
}

/**
 * Draw an anglerfish bioluminescent esca decoy lantern fused directly onto `anchorPos` (zero floating pieces).
 */
function drawEscaLantern(ctx, m, anchorPos, hangDir, R, bindFlex, ph) {
  const { pal, lit } = ctx
  const d = norm(hangDir)
  const center = mad(anchorPos, d, R * 0.92)
  const topPole = mad(center, UP, R * 1.14)
  const botPole = mad(center, DOWN, R * 1.14)
  // Neck collar fusing rod tip directly into both outer bulb skin AND inner core
  drawStemTube(m, [anchorPos, lerp(anchorPos, center, 0.45), center], {
    sides: ctx.sides(6),
    radius: t => R * mix(0.24, 0.48, t),
    flexFn: () => bindFlex,
    ph,
    paint: t => m.skin(0.6, 0.9, 0.2).ink(pal.stemAt(0.4 + t * 0.5), 0.7).glow(pal.glow, (0.4 + t * 0.6) * lit),
  })
  // Inner blazing filament nucleus (anchored to center, stem-rooted so 0 drift)
  const nu = ctx.k(12, 8), nv = ctx.k(8, 5)
  m.at(frame(center, UP), R * 0.58)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, phi = (v - 0.5) * Math.PI, cp = Math.cos(phi)
    const r = 1 + 0.14 * Math.sin(a * 5 + v * 6) * cp
    return [Math.cos(a) * cp * r, Math.sin(phi) * 1.18, Math.sin(a) * cp * r]
  }, {
    loop: true,
    paint: (u, v, p) => m.root(p, UP, false).bind(bindFlex, ph).flex(0)
      .skin(0.92, 0.98, 0.3)
      .ink(pal.tip, 0.95)
      .glow(pal.glow2, (0.95 + 0.05 * v) * lit),
  })
  // Translucent glass outer esca bulb enclosing the nucleus (skin-rooted for zero breathing shear)
  m.at(frame(center, UP), R)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, phi = (v - 0.5) * Math.PI, cp = Math.cos(phi)
    const teardrop = mix(0.88, 1.12, smooth(0, 0.55, v)) * (1 + 0.08 * Math.cos(a * 6) * cp)
    return [Math.cos(a) * cp * teardrop, Math.sin(phi) * 1.16, Math.sin(a) * cp * teardrop]
  }, {
    loop: true,
    glass: true,
    paint: (u, v, p) => {
      const rib = Math.pow(Math.abs(Math.cos(u * TAU * 3)), 4)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.92, 0.98, 0.55)
        .ink(mixc(pal.discAt(0.5), pal.tip, 0.55), 0.85)
        .glow(pal.glow, (0.55 + rib * 0.45) * lit)
    },
  })
  m.at()
  // Axial bridge locking outer bulb poles (topPole & botPole) directly to center
  drawStemTube(m, [topPole, center, botPole], {
    sides: 4,
    cap: 'round',
    radius: () => R * 0.14,
    flexFn: () => bindFlex,
    ph,
    paint: () => m.skin(0.9, 0.98, 0.3).ink(pal.tip, 0.95).glow(pal.glow2, 0.95 * lit),
  })
  // Delicate glowing lure whiskers sprouting directly from botPole (zero gap, locked collar!)
  const wCount = ctx.k(6, 4)
  for (let i = 0; i < wCount; i++) {
    const wa = (i / wCount) * TAU + 0.4
    const wLen = Math.min(R * (1.1 + 0.35 * (i % 2)), Math.max(R * 0.5, botPole[1] - 0.04))
    const p1 = add(botPole, [Math.cos(wa) * R * 0.45, -wLen * 0.45, Math.sin(wa) * R * 0.45])
    const p2 = add(botPole, [Math.cos(wa + 0.3) * R * 0.75, -wLen, Math.sin(wa + 0.3) * R * 0.75])
    drawStemTube(m, [botPole, lerp(botPole, p1, 0.5), p1, p2], {
      sides: 3,
      cap: 'point',
      radius: t => R * mix(0.08, 0.02, t),
      flexFn: () => bindFlex,
      ph,
      amp: R * 0.12,
      flexPh: ph + i * 0.14,
      alongFn: t => smooth(0.4, 1, t) ** 2,
      paint: t => m.skin(0.85, 0.95, 0.3).ink(pal.threadAt(t), 0.85).glow(pal.glow2, (0.5 + 0.5 * t) * lit),
    })
  }
}

// ============================================================================
// 1. RIBCAGE & SPINAL-COLUMN FLORA (`skeleton`)
// ============================================================================
function buildSkeleton(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.9)
  const tipS = clamp(g.tipSize ?? 1, 0.65, 1.45)
  const hTot = H * sLen
  const mode = spec.mode ?? 'ribcage'
  const boneTone = mixc(BONE, pal.tip, 0.2)
  const boneShade = mixc(BONE_DARK, pal.stemAt(0.35), 0.32)
  const stemFlex = spec.stemFlex ?? 0.26

  if (mode === 'ribcage') {
    abyssalRoots(ctx, m, H, H * 0.12, 'sprawl')
    const N = ctx.k(20, 12)
    const archBack = H * 0.18 * rng.range(0.85, 1.2)
    const leanFwd = H * 0.14 * rng.range(0.8, 1.2)
    const spinePts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const z = -Math.sin(t * Math.PI) * archBack + smooth(0.55, 1, t) * leanFwd
      const x = Math.sin(t * Math.PI * 1.5) * H * 0.03
      spinePts.push([x, t * hTot * 0.95, z])
    }
    const vertCount = spec.vertebrae ?? 11
    const baseR = H * 0.052
    const spineRadAt = t => {
      const seg = Math.abs(Math.sin(t * vertCount * Math.PI))
      const flare = 1 + 0.75 * smooth(0.16, 0, t)
      const condyle = 0.68 + 0.48 * Math.pow(seg, 0.55)
      return baseR * mix(1.05, 0.42, t) * flare * condyle
    }
    drawStemTube(m, spinePts, {
      sides: ctx.sides(10),
      cap: 'round',
      radius: spineRadAt,
      section: (a, t) => 1 + 0.24 * Math.pow(Math.max(0, -Math.sin(a)), 3) * (0.6 + 0.4 * Math.sin(t * vertCount * TAU)),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: (t, a) => {
        const disc = Math.pow(Math.abs(Math.cos(t * vertCount * Math.PI)), 6)
        const dorsal = Math.pow(Math.max(0, -Math.sin(a)), 3)
        const col = mixc(boneShade, boneTone, 0.35 + 0.65 * (1 - disc))
        m.skin(0.28, 0.62, 0.08)
          .ink(col, 0.52 + 0.48 * t)
          .glow(disc > 0.38 ? pal.glow : pal.glow2, (disc * 0.85 + dorsal * 0.18) * lit)
      },
    })

    // Curved bone-white ribcage pairs arcing forward from exact spine rings to a central sternum keel
    const ribPairs = spec.ribPairs ?? 7
    const cageY0 = 0.28, cageY1 = 0.84
    const sternumPts = []
    const sternumFlexes = []
    const cageR = H * 0.25 * tipS
    for (let i = 0; i < ribPairs; i++) {
      const u = ribPairs > 1 ? i / (ribPairs - 1) : 0.5
      const tSpine = Math.round(mix(cageY0, cageY1, u) * N) / N
      const sp = spinePts[Math.round(tSpine * N)]
      const env = Math.sin(Math.PI * (0.14 + u * 0.76)) ** 0.62
      const rx = cageR * env * 1.05
      const rz = cageR * env * 1.32
      const droop = -H * 0.045 * (1 - u * 0.55)
      const frontPt = [sp[0], sp[1] + droop, sp[2] + rz]
      const rFlex = tSpine * stemFlex
      sternumPts.push(frontPt)
      sternumFlexes.push(rFlex)

      for (const side of [-1, 1]) {
        const ribPts = []
        const rSegs = ctx.k(10, 7)
        for (let k = 0; k <= rSegs; k++) {
          const s = k / rSegs
          const ang = s * Math.PI
          const px = sp[0] + side * Math.sin(ang) * rx
          const pz = sp[2] + (1 - Math.cos(ang)) * 0.5 * rz
          const py = sp[1] + droop * Math.sin(s * Math.PI * 0.5) - Math.sin(ang) * H * 0.025
          ribPts.push([px, py, pz])
        }
        drawStemTube(m, ribPts, {
          sides: ctx.sides(6),
          flat: 0.58,
          cap: 'round',
          radius: s => H * 0.017 * (0.75 + 0.35 * Math.sin(s * Math.PI)) * (0.72 + 0.28 * env),
          flexFn: () => rFlex,
          ph: 0,
          paint: s => {
            const tipGlow = smooth(0.72, 1, s) * 0.45
            m.skin(0.24, 0.72, 0.1).ink(mixc(boneShade, boneTone, 0.45 + 0.55 * Math.sin(s * Math.PI)), 0.6 + 0.4 * s).glow(pal.glow, tipGlow * lit)
          },
        })
      }
      // Dorsal spinous bone spur with a collar point on spine skin
      const spR = spineRadAt(tSpine)
      const spurSkin = add(sp, [0, 0, -spR * 0.95])
      const spurEnd = add(sp, [0, H * 0.02, -H * (0.09 + 0.05 * env)])
      drawStemTube(m, [sp, spurSkin, lerp(spurSkin, spurEnd, 0.5), spurEnd], {
        sides: 4,
        cap: 'point',
        radius: s => H * 0.015 * (1 - s * 0.8),
        flexFn: () => rFlex,
        ph: 0,
        paint: s => m.skin(0.26, 0.65, 0.08).ink(mixc(boneShade, boneTone, s), 0.7).glow(pal.glow2, smooth(0.5, 1, s) * 0.45 * lit),
      })
    }

    if (sternumPts.length >= 2) {
      drawStemTube(m, sternumPts, {
        sides: ctx.sides(6),
        flat: 0.65,
        cap: 'round',
        radius: s => H * 0.022 * (0.65 + 0.5 * Math.sin(s * Math.PI)),
        flexFn: s => mix(sternumFlexes[0], sternumFlexes[sternumFlexes.length - 1], s),
        ph: 0,
        paint: s => m.skin(0.35, 0.78, 0.14).ink(mixc(boneTone, pal.rim, 0.35), 0.75).glow(pal.glow, (0.35 + 0.4 * Math.sin(s * Math.PI)) * lit),
      })
    }

    // Pulsing bioluminescent heart-fruit suspended inside the ribcage, tethered by 3 arterial vessels
    const tMid = (cageY0 + cageY1) * 0.5
    const { p: spMid } = evalPath(spinePts, tMid)
    const heartCenter = [spMid[0], spMid[1] - H * 0.02, spMid[2] + cageR * 0.58]
    const heartR = cageR * 0.44
    const heartFlex = tMid * stemFlex
    drawHeartFruit(ctx, m, heartCenter, heartR, heartFlex, 0)

    const tHi = Math.round(mix(cageY0, cageY1, 0.78) * N) / N
    const tLo = Math.round(mix(cageY0, cageY1, 0.22) * N) / N
    const spHi = spinePts[Math.round(tHi * N)]
    const spLo = spinePts[Math.round(tLo * N)]
    const sternMid = sternumPts[Math.floor(sternumPts.length * 0.5)]
    const vessels = [
      { pts: [spHi, add(spHi, [0, 0, spineRadAt(tHi)]), add(heartCenter, [0, heartR * 1.02, 0]), add(heartCenter, [0, heartR * 0.55, 0])], f0: tHi * stemFlex, f1: heartFlex, r: H * 0.022 },
      { pts: [spLo, add(spLo, [0, 0, spineRadAt(tLo)]), add(heartCenter, [0, -heartR * 1.02, 0]), add(heartCenter, [0, -heartR * 0.55, 0])], f0: tLo * stemFlex, f1: heartFlex, r: H * 0.018 },
      { pts: [sternMid, add(heartCenter, [0, 0, heartR * 0.72]), heartCenter], f0: heartFlex, f1: heartFlex, r: H * 0.015 },
    ]
    for (const v of vessels) {
      drawStemTube(m, v.pts, {
        sides: ctx.sides(6),
        cap: 'round',
        radius: () => v.r,
        flexFn: s => mix(v.f0, v.f1, s),
        ph: 0,
        paint: s => m.skin(0.75, 0.92, 0.15).ink(pal.throat, 0.65 + 0.35 * s).glow(pal.glow2, (0.45 + 0.45 * s) * lit),
      })
    }
  } else if (mode === 'spinecane') {
    const canes = spec.canes ?? 4
    const origins = []
    for (let c = 0; c < canes; c++) {
      const ca = c * GOLDEN + rng.range(-0.2, 0.2)
      const cr = c === 0 ? 0 : H * rng.range(0.08, 0.18)
      const ox = Math.cos(ca) * cr, oz = Math.sin(ca) * cr
      origins.push([ox, 0, oz])
      const cH = hTot * (c === 0 ? 0.98 : rng.range(0.62, 0.88))
      const segs = spec.vertebrae ?? 10
      const N = ctx.k(24, 16)
      const ph = c * 0.19
      const swayX = Math.cos(ca) * H * rng.range(0.06, 0.18)
      const swayZ = Math.sin(ca) * H * rng.range(0.06, 0.18)
      const pts = []
      for (let i = 0; i <= N; i++) {
        const t = i / N
        pts.push([ox + swayX * t * t + Math.sin(t * 5 + c) * H * 0.025, t * cH, oz + swayZ * t * t + Math.cos(t * 4 + c) * H * 0.025])
      }
      const r0 = H * (c === 0 ? 0.044 : 0.033)
      const radAt = t => {
        const ring = Math.abs(Math.sin(t * segs * Math.PI))
        const condyle = 0.56 + 0.62 * Math.pow(ring, 0.45)
        return r0 * mix(1.15, 0.46, t) * condyle
      }
      drawStemTube(m, pts, {
        sides: ctx.sides(9),
        cap: 'round',
        radius: radAt,
        flexFn: t => t * stemFlex,
        ph,
        paint: t => {
          const marrow = Math.pow(Math.abs(Math.cos(t * segs * Math.PI)), 8)
          const col = mixc(boneTone, pal.glow, marrow * 0.75)
          m.skin(0.28 + marrow * 0.5, 0.72 + marrow * 0.22, 0.12)
            .ink(col, 0.55 + 0.45 * t)
            .glow(marrow > 0.25 ? pal.glow : pal.glow2, (marrow * 0.98 + 0.08) * lit)
        },
      })
      // Paired vertebral rib-spurs snapped to exact spine rings with an intermediate ring on the spine skin!
      const spurNodes = Math.min(segs - 1, ctx.k(7, 4))
      for (let k = 1; k <= spurNodes; k++) {
        const idx = Math.min(N - 1, Math.max(2, Math.round(mix(0.24, 0.9, k / spurNodes) * N)))
        const t = idx / N
        const q = pts[idx]
        const skinR = radAt(t)
        const aNode = ca + k * 0.85
        const nFlex = t * stemFlex
        for (const sgn of [-1, 1]) {
          const horiz = [Math.cos(aNode) * sgn, 0, Math.sin(aNode) * sgn]
          const dir = norm([horiz[0], 0.45 + 0.25 * t, horiz[2]])
          const skinPt = mad(q, horiz, skinR * 0.95)
          const sLen2 = H * mix(0.11, 0.19, t) * tipS
          const mid = add(mad(skinPt, dir, sLen2 * 0.5), [0, H * 0.015, 0])
          const end = mad(skinPt, dir, sLen2)
          drawStemTube(m, [q, skinPt, mid, end], {
            sides: 4,
            cap: 'point',
            radius: s => H * 0.012 * (1 - s * 0.78),
            flexFn: () => nFlex,
            ph,
            amp: H * 0.014,
            flexPh: ph + k * 0.12,
            alongFn: s => smooth(0.45, 1, s) ** 2,
            paint: s => m.skin(0.32, 0.75, 0.12).ink(mixc(boneTone, pal.rim, s * 0.6), 0.75).glow(pal.glow2, smooth(0.45, 1, s) * 0.8 * lit),
          })
        }
      }
      // Crown ganglion nerve-plume at the tip of each vertebra cane
      const top = pts[N]
      const nRays = ctx.k(6, 4)
      for (let r = 0; r < nRays; r++) {
        const ra = (r / nRays) * TAU + c
        const rLen = H * 0.14 * tipS
        const end = add(top, [Math.cos(ra) * rLen * 0.75, rLen * 0.85, Math.sin(ra) * rLen * 0.75])
        drawStemTube(m, [top, lerp(top, end, 0.35), lerp(top, end, 0.68), end], {
          sides: 3,
          cap: 'point',
          radius: s => H * mix(0.0085, 0.0025, s),
          flexFn: () => stemFlex,
          ph,
          amp: H * 0.02,
          flexPh: ph + r * 0.15,
          alongFn: s => smooth(0.4, 1, s) ** 2,
          paint: s => m.skin(0.85, 0.95, 0.25).ink(pal.threadAt(s), 0.9).glow(pal.glow, (0.45 + 0.55 * s) * lit),
        })
      }
    }
    abyssalRoots(ctx, m, H, H * 0.1, 'web', origins.slice(0, 3))
  } else if (mode === 'marrowarch') {
    const span = H * 0.36 * rng.range(0.88, 1.15)
    const archH = hTot * 0.88
    abyssalRoots(ctx, m, H, H * 0.11, 'buttress', [[-span, 0, 0], [span, 0, 0]])
    const N = ctx.k(26, 16)
    const archPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const ang = t * Math.PI
      const x = -Math.cos(ang) * span
      const y = Math.pow(Math.sin(ang), 0.82) * archH
      const z = Math.sin(ang * 2) * H * 0.07
      archPts.push([x, y, z])
    }
    const archFlex = t => Math.sin(t * Math.PI) * stemFlex
    const archRadAt = t => {
      const seg = 0.78 + 0.28 * Math.abs(Math.sin(t * 14 * Math.PI))
      const keystone = 1 + 0.55 * Math.exp(-((t - 0.5) ** 2) * 32)
      const feet = 1 + 0.65 * (smooth(0.14, 0, t) + smooth(0.86, 1, t))
      return H * 0.042 * seg * keystone * feet
    }
    drawStemTube(m, archPts, {
      sides: ctx.sides(10),
      cap: 'round',
      radius: archRadAt,
      flexFn: archFlex,
      ph: 0,
      paint: t => {
        const seam = Math.pow(Math.abs(Math.cos(t * 14 * Math.PI)), 7)
        m.skin(0.28, 0.68, 0.1).ink(mixc(boneShade, boneTone, 0.4 + 0.6 * (1 - seam)), 0.55 + 0.45 * Math.sin(t * Math.PI)).glow(pal.glow, (seam * 0.75 + 0.15 * Math.sin(t * Math.PI)) * lit)
      },
    })
    // Radiating calcified bone-coral ribs snapped to exact arch rings with skin collar points!
    const nTines = ctx.k(11, 7)
    for (let i = 0; i < nTines; i++) {
      const idx = Math.round(mix(0.14, 0.86, i / (nTines - 1)) * N)
      const t = idx / N
      const q = archPts[idx]
      const out = norm([q[0], q[1] * 0.7 + H * 0.25, q[2]])
      const skinPt = mad(q, out, archRadAt(t) * 0.92)
      const tLen = H * (0.14 + 0.14 * Math.sin(t * Math.PI)) * tipS
      const tip = mad(skinPt, out, tLen)
      const tFlex = archFlex(t)
      drawStemTube(m, [q, skinPt, lerp(skinPt, tip, 0.5), tip], {
        sides: 5,
        cap: 'point',
        radius: s => H * 0.018 * (1 - s * 0.75),
        flexFn: () => tFlex,
        ph: 0,
        paint: s => m.skin(0.3, 0.72, 0.12).ink(mixc(boneTone, pal.discAt(0.7), s * 0.45), 0.75).glow(pal.glow2, smooth(0.4, 1, s) * 0.85 * lit),
      })
    }
    // Pendant marrow-lantern hung directly beneath the arch keystone via twin sinew cords with exact arch & heart skin contacts
    const midIdx = Math.round(N * 0.5)
    const apex = archPts[midIdx]
    const sacCenter = add(apex, [0, -H * 0.22, 0])
    const sacR = H * 0.11 * tipS
    for (const sx of [-1, 1]) {
      const aIdx = clamp(midIdx + sx * 2, 1, N - 1)
      const aT = aIdx / N
      const aPt = archPts[aIdx]
      const aSkin = add(aPt, [0, -archRadAt(aT) * 0.9, 0])
      const sSkin = add(sacCenter, [sx * sacR * 0.35, sacR * 1.0, 0])
      drawStemTube(m, [aPt, aSkin, lerp(aSkin, sSkin, 0.5), sSkin, add(sacCenter, [0, sacR * 0.45, 0])], {
        sides: 5,
        cap: 'round',
        radius: () => H * 0.015,
        flexFn: s => mix(archFlex(aT), stemFlex, s),
        ph: 0,
        paint: s => m.skin(0.7, 0.9, 0.2).ink(pal.throat, 0.75).glow(pal.glow, (0.4 + 0.5 * s) * lit),
      })
    }
    drawHeartFruit(ctx, m, sacCenter, sacR, stemFlex, 0)
  } else {
    // 'skullcup': Twisted cervical spine rising into a sculpted fossilized skull-calyx goblet
    abyssalRoots(ctx, m, H, H * 0.11, 'sprawl')
    const N = ctx.k(16, 10)
    const stalkH = hTot * 0.56
    const stalkPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      stalkPts.push([Math.sin(t * 3.8) * H * 0.05 * t, t * stalkH, Math.cos(t * 3.1) * H * 0.04 * t])
    }
    drawStemTube(m, stalkPts, {
      sides: ctx.sides(10),
      cap: 'round',
      radius: t => H * 0.052 * (1 + 0.55 * smooth(0.18, 0, t) + 0.4 * smooth(0.8, 1, t)) * (0.78 + 0.28 * Math.abs(Math.sin(t * 8 * Math.PI))),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => {
        const disc = Math.pow(Math.abs(Math.cos(t * 8 * Math.PI)), 6)
        m.skin(0.28, 0.65, 0.1).ink(mixc(boneShade, boneTone, 0.4 + 0.6 * t), 0.55 + 0.45 * t).glow(pal.glow, disc * 0.75 * lit)
      },
    })
    const top = stalkPts[N]
    const cupR = H * 0.28 * tipS
    const cupH = H * 0.34 * tipS
    const nu = ctx.k(24, 16), nv = ctx.k(12, 8)
    m.at(frame(top, UP), 1)
    m.root([0, 0, 0], UP, false).bind(stemFlex, 0).flex(0)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const rim = Math.sin(v * Math.PI * 0.86)
      const rBase = mix(H * 0.04, cupR, Math.pow(v, 0.62))
      const brow = 1 + 0.14 * Math.cos(a * 2) * smooth(0.3, 0.9, v) + 0.07 * Math.cos(a * 5) * smooth(0.55, 1, v)
      const scallop = Math.cos(a * 6) * cupH * 0.08 * smooth(0.7, 1, v)
      return [Math.cos(a) * rBase * brow, v * cupH + scallop - (1 - rim) * cupH * 0.06, Math.sin(a) * rBase * brow * 0.9]
    }, {
      loop: true,
      thin: true,
      paint: (u, v, p) => {
        const a = u * TAU
        const suture = Math.pow(Math.abs(Math.sin(a * 3 + Math.sin(v * 14) * 0.45)), 16)
        const rimGlow = smooth(0.84, 1, v)
        m.root(p, UP, false).bind(stemFlex, 0).flex(0)
          .skin(0.28, 0.75, 0.12)
          .ink(mixc(boneShade, boneTone, 0.35 + 0.65 * v), 0.48 + 0.52 * v)
          .glow(suture > 0.3 ? pal.glow2 : pal.glow, (suture * 0.9 + rimGlow * 0.4) * lit)
      },
    })
    // Translucent glowing brain-nectar dome rooted right on the cup floor (`v=0` at `[0,0,0]`) flaring out to inner wall!
    surface(m, ctx.k(16, 12), ctx.k(7, 5), (u, v) => {
      const a = u * TAU
      const r = v * cupR * 0.72
      const y = mix(0, cupH * 0.44, Math.pow(v, 0.45)) + Math.sin(v * Math.PI) * cupH * 0.08
      return [Math.cos(a) * r, y, Math.sin(a) * r * 0.88]
    }, {
      loop: true,
      glass: true,
      paint: (u, v, p) => m.root(p, UP, false).bind(stemFlex, 0).flex(0)
        .skin(0.9, 0.96, 0.45)
        .ink(pal.discAt(0.3 + v * 0.5), 0.85)
        .glow(pal.glow, (0.55 + 0.45 * (1 - v)) * lit),
    })
    m.at()
    // Optic-nerve spore stalks erupting directly out of `top` (the exact skull-cup floor!)
    const stalks = ctx.k(7, 5)
    for (let i = 0; i < stalks; i++) {
      const sa = i * GOLDEN
      const sr = cupR * 0.24 * Math.sqrt((i + 0.5) / stalks)
      const mid = add(top, [Math.cos(sa) * sr, cupH * 0.48, Math.sin(sa) * sr])
      const tip = add(top, [Math.cos(sa) * (sr + cupR * 0.36), cupH * rng.range(0.92, 1.32), Math.sin(sa) * (sr + cupR * 0.36)])
      drawStemTube(m, [top, mid, tip], {
        sides: 4,
        cap: 'round',
        radius: t => H * mix(0.015, 0.0085, t) * (1 + 1.55 * smooth(0.84, 1, t)),
        flexFn: () => stemFlex,
        ph: 0,
        amp: H * 0.016,
        flexPh: i * 0.17,
        alongFn: t => smooth(0.5, 1, t) ** 2,
        paint: t => m.skin(0.8, 0.96, 0.25).ink(mixc(pal.throat, pal.tip, t), 0.75 + 0.25 * t).glow(pal.glow2, (0.35 + 0.65 * t) * lit),
      })
    }
  }
}

// ============================================================================
// 2. COMB-JELLY (CTENOPHORE) RAINBOW-CILIA FLORA (`ctenophore`)
// ============================================================================
/**
 * Line one meridian comb-row (`rowIdx` of 8) with stacked rainbow-iridescent comb-plate cilia paddles.
 * Every paddle base (`v = 0`) sits directly on an exact lobe vertex (`distance = 0`) and shares `(bindFlex, ph)`.
 */
function drawRainbowCombRow(ctx, m, sampleFn, rowIdx, nPaddles, pLen, pWidth, bindFlex, ph, seedShift = 0, isDrift = false) {
  const { lit } = ctx
  const paddleAmp = isDrift ? 0 : pLen * 0.12
  for (let k = 0; k < nPaddles; k++) {
    const s = mix(0.1, 0.9, k / Math.max(1, nPaddles - 1))
    const { p, n, tang } = sampleFn(s)
    const rainCol = rainbowRGB(rowIdx / 8 + s * 0.78 + seedShift)
    const pf = frame(p, norm(add(mul(n, 0.82), mul(tang, 0.57))))
    const env = Math.sin(Math.PI * clamp(s * 0.94 + 0.03)) ** 0.45
    const L = pLen * (0.65 + 0.45 * env)
    const W = pWidth * (0.7 + 0.35 * env)
    m.at(pf, 1)
    m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
    surface(m, 2, 3, (u, v) => {
      const q = (u - 0.5) * 2
      const flare = mix(0.42, 1.0, Math.pow(v, 0.55)) * (1 - 0.18 * v * v)
      return [q * W * 0.5 * flare, v * L, -v * v * L * 0.22 + (1 - q * q) * W * 0.08 * v]
    }, {
      thin: true,
      paint: (u, v, pt) => {
        const edge = Math.abs(u - 0.5) * 2
        const c = mixc(rainCol, [1, 1, 1], smooth(0.55, 1, v) * 0.45)
        const al = paddleAmp > 0 ? smooth(0.45, 1, v) ** 2 : 0
        m.root(pt, UP, false)
          .bind(bindFlex, ph)
          .flex(paddleAmp, al, ph + rowIdx * 0.125 + s * 0.35)
          .skin(0.88, 0.98, 0.95)
          .ink(c, 0.75 + 0.25 * v)
          .glow(rainCol, (0.55 + 0.45 * v + edge * 0.18) * lit)
      },
    })
  }
  m.at()
}

/** Draw one translucent comb-jelly bell/lobe with inner pharynx core, 4 radial canal bridges, and 8 rainbow cilia rows. */
function drawCtenophoreBody(ctx, m, center, rx, ry, rz, bindFlex, ph, opts = {}) {
  const { pal, lit } = ctx
  // Ensure `nu` is a clean multiple of 8 so all 8 comb rows align 100% with exact meridian grid columns!
  const nu = ctx.detail > 0.4 ? 24 : 16
  const nv = ctx.k(14, 10)
  const bellOpen = opts.openBottom ?? 0.22
  const lobeFlare = opts.lobeFlare ?? 0.2
  const paddleCount = ctx.k(opts.paddles ?? 12, 8)
  const seedShift = opts.seedShift ?? 0
  const isDrift = !!opts.isDrift

  const evalLobe = (u, v) => {
    const a = u * TAU
    const phi = mix(-Math.PI * (0.48 - bellOpen * 0.28), Math.PI * 0.49, v)
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const rib = 1 + 0.085 * Math.cos(a * 8) * cp
    const oral = 1 + lobeFlare * Math.cos(a * 2) * smooth(0.45, 0, v)
    return [
      center[0] + Math.cos(a) * cp * rx * rib * oral,
      center[1] + sp * ry,
      center[2] + Math.sin(a) * cp * rz * rib * oral,
    ]
  }

  m.at()
  m.root(center, UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, evalLobe, {
    loop: true,
    glass: true,
    paint: (u, v, p) => {
      const combBand = Math.pow(Math.max(0, Math.cos(u * TAU * 8)), 6)
      const col = mixc(pal.discAt(0.25 + v * 0.65), pal.tip, 0.35 + combBand * 0.4)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.92, 0.98, 0.78)
        .ink(col, 0.72 + 0.28 * v)
        .glow(combBand > 0.35 ? rainbowRGB(u + v * 0.6 + seedShift) : pal.glow, (0.28 + combBand * 0.68) * lit)
    },
  })

  // Glowing inner pharynx / statocyst stomach tube bridged cleanly to top & bottom poles
  const coreTop = evalLobe(0, 1)
  const coreBot = evalLobe(0, 0)
  const botMid = [center[0], mix(center[1], coreBot[1], 0.55), center[2]]
  drawStemTube(m, [coreTop, center, botMid], {
    sides: ctx.sides(8),
    cap: 'round',
    radius: t => Math.min(rx, rz) * (0.14 + 0.22 * Math.sin(t * Math.PI)),
    flexFn: () => bindFlex,
    ph,
    paint: t => m.skin(0.85, 0.96, 0.45).ink(mixc(pal.throat, pal.tip, t), 0.85).glow(pal.glow2, (0.6 + 0.4 * Math.sin(t * Math.PI)) * lit),
  })
  // 4 glowing radial canal struts bridging inner core directly to exact meridian wall vertices
  const vMidGrid = Math.round(0.55 * nv) / nv
  for (let c = 0; c < 4; c++) {
    const cu = c * 0.25
    const wallPt = evalLobe(cu, vMidGrid)
    drawStemTube(m, [center, lerp(center, wallPt, 0.5), wallPt], {
      sides: 4,
      cap: 'round',
      radius: () => Math.min(rx, rz) * 0.048,
      flexFn: () => bindFlex,
      ph,
      paint: t => m.skin(0.9, 0.96, 0.4).ink(pal.tip, 0.9).glow(pal.glow, (0.5 + 0.45 * t) * lit),
    })
  }

  // 8 longitudinal rainbow-iridescent comb-plate cilia rows!
  const pLen = Math.min(rx, rz) * (opts.paddleLen ?? 0.28)
  const pW = Math.min(rx, rz) * (opts.paddleWidth ?? 0.22)
  for (let row = 0; row < 8; row++) {
    const uRow = row / 8
    drawRainbowCombRow(ctx, m, s => {
      const sGrid = Math.round(s * nv) / nv
      const p = evalLobe(uRow, sGrid)
      const pNext = evalLobe(uRow, Math.min(1, sGrid + 1 / nv))
      const pPrev = evalLobe(uRow, Math.max(0, sGrid - 1 / nv))
      const tang = norm(sub(pNext, pPrev))
      const n = norm([p[0] - center[0], (p[1] - center[1]) * 0.55, p[2] - center[2]])
      return { p, n, tang }
    }, row, paddleCount, pLen, pW, bindFlex, ph, seedShift, isDrift)
  }
  return { evalLobe, nu, nv }
}

function buildCtenophore(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.9)
  const tipS = clamp(g.tipSize ?? 1, 0.65, 1.45)
  const hTot = H * sLen
  const mode = spec.mode ?? 'beroe'
  const seedShift = rng.next()

  if (mode === 'beroe' || mode === 'lobate') {
    // Free-drifting deep-sea comb-jelly (set ctx.body for rootless hover/roam/spin)
    const rx = H * (mode === 'lobate' ? 0.24 : 0.27) * tipS
    const ry = H * (mode === 'lobate' ? 0.29 : 0.34) * tipS
    const rz = H * (mode === 'lobate' ? 0.2 : 0.27) * tipS
    const bodyY = Math.max(hTot * 0.72, ry * 1.95)
    ctx.body = { c: [0, bodyY, 0], r: Math.max(rx, ry) * 1.45 }
    const { evalLobe, nv } = drawCtenophoreBody(ctx, m, [0, bodyY, 0], rx, ry, rz, 0.12, 0, {
      lobeFlare: mode === 'lobate' ? 0.35 : 0.16,
      paddles: mode === 'lobate' ? 11 : 12,
      paddleLen: mode === 'lobate' ? 0.28 : 0.25,
      seedShift,
      isDrift: true,
    })

    // Sweeping translucent oral wing-lobes welded onto the side meridians (`along = 0` on collar!)
    const wingScale = mode === 'lobate' ? 1.48 : 0.84
    const vWing = Math.round(0.35 * nv) / nv
    for (const side of [-1, 1]) {
      const uAttach = side > 0 ? 0.0 : 0.5
      const basePt = evalLobe(uAttach, vWing)
      m.at()
      m.root([0, bodyY, 0], UP, false).bind(0.12, 0).flex(0)
      const wNu = ctx.k(10, 6), wNv = ctx.k(10, 6)
      surface(m, wNu, wNv, (u, v) => {
        const s = (u - 0.5) * 2
        const outX = side * v * rx * 1.4 * wingScale
        const fanZ = s * rz * (0.35 + 1.25 * Math.pow(v, 0.65)) * wingScale
        const archY = Math.sin(v * Math.PI * 0.85) * ry * 0.36 - v * v * ry * (mode === 'lobate' ? 0.75 : 0.82)
        const ruffle = Math.sin(u * Math.PI * 5 + side) * rx * 0.12 * v * v
        return [basePt[0] + outX, basePt[1] + archY + ruffle, basePt[2] + fanZ]
      }, {
        glass: true,
        paint: (u, v, p) => {
          const edge = Math.abs(u - 0.5) * 2
          const rain = rainbowRGB(v * 0.6 + u * 0.4 + seedShift)
          m.root(p, UP, false)
            .bind(0.12, 0)
            .flex(0)
            .skin(0.94, 0.98, 0.88)
            .ink(mixc(pal.discAt(0.4 + v * 0.5), rain, 0.35), 0.8)
            .glow(edge > 0.7 || v > 0.78 ? rain : pal.glow, (0.32 + (edge + v) * 0.32) * lit)
        },
      })
    }

    // Trailing beaded comb-tentacles anchored directly to exact lower bell rim vertices (0 gap, locked collar!)
    const tCount = mode === 'lobate' ? 4 : 2
    for (let i = 0; i < tCount; i++) {
      const tu = (Math.round(((i + 0.5) / tCount) * 16) % 16) / 16
      const p0 = evalLobe(tu, 0)
      const tLen = Math.min(hTot * rng.range(0.38, 0.48), Math.max(H * 0.18, p0[1] - H * 0.06))
      const segs = ctx.k(12, 8)
      const pts = []
      for (let k = 0; k <= segs; k++) {
        const t = k / segs
        pts.push([
          p0[0] + Math.sin(t * 6.5 + i * 2) * rx * 0.24 * t,
          p0[1] - t * tLen,
          p0[2] + Math.cos(t * 5.2 + i * 2) * rz * 0.24 * t,
        ])
      }
      drawStemTube(m, pts, {
        sides: 4,
        cap: 'point',
        radius: t => H * mix(0.014, 0.004, t) * (1 + 0.55 * Math.pow(Math.abs(Math.sin(t * 10 * Math.PI)), 4)),
        flexFn: () => 0.12,
        ph: 0,
        amp: H * 0.022,
        flexPh: i * 0.23,
        alongFn: t => smooth(0.45, 1, t) ** 2,
        paint: t => {
          const bead = Math.pow(Math.abs(Math.sin(t * 10 * Math.PI)), 4)
          m.skin(0.88, 0.96, 0.65).ink(pal.threadAt(t), 0.85).glow(bead > 0.45 ? rainbowRGB(t + i * 0.25 + seedShift) : pal.glow, (0.4 + bead * 0.55) * lit)
        },
      })
    }
  } else if (mode === 'stalked') {
    abyssalRoots(ctx, m, H, H * 0.1, 'web')
    const stalkH = hTot * 0.48
    const N = ctx.k(12, 8)
    const pts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      pts.push([Math.sin(t * 2.6) * H * 0.05 * t, t * stalkH, Math.cos(t * 2.1) * H * 0.04 * t])
    }
    const stemFlex = 0.24
    drawStemTube(m, pts, {
      sides: ctx.sides(9),
      cap: 'round',
      radius: t => H * 0.036 * (1 + 0.75 * smooth(0.18, 0, t) + 0.55 * smooth(0.82, 1, t)),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => m.skin(0.82, 0.95, 0.52).ink(pal.stemAt(0.2 + t * 0.7), 0.7 + 0.3 * t).glow(pal.glow, (0.25 + 0.45 * t) * lit),
    })
    const top = pts[N]
    const rx = H * 0.27 * tipS, ry = H * 0.32 * tipS
    const bellCenter = add(top, [0, ry * 0.96, 0])
    const { evalLobe, nv } = drawCtenophoreBody(ctx, m, bellCenter, rx, ry, rx, stemFlex, 0, {
      openBottom: 0.02,
      lobeFlare: 0.14,
      paddles: 11,
      paddleLen: 0.28,
      seedShift,
      isDrift: false,
    })
    // 4 curling aurora oral-arms sweeping up from exact upper chalice vertices
    const vArm = Math.round(0.82 * nv) / nv
    for (let i = 0; i < 4; i++) {
      const au = i * 0.25 + 0.125
      const p0 = evalLobe(au, vArm)
      const a = au * TAU
      const armPts = []
      for (let k = 0; k <= 7; k++) {
        const s = k / 7
        const curl = s * 1.4
        armPts.push([
          p0[0] + Math.cos(a + curl * 0.4) * rx * 0.85 * s,
          p0[1] + ry * (0.55 * Math.sin(s * Math.PI * 0.75) - 0.15 * s * s),
          p0[2] + Math.sin(a + curl * 0.4) * rx * 0.85 * s,
        ])
      }
      drawStemTube(m, armPts, {
        sides: 5,
        flat: 0.45,
        cap: 'point',
        radius: s => H * 0.022 * (1 - s * 0.75),
        flexFn: () => stemFlex,
        ph: 0,
        amp: H * 0.018,
        flexPh: i * 0.25,
        alongFn: s => smooth(0.45, 1, s) ** 2,
        paint: s => m.skin(0.9, 0.96, 0.85).ink(rainbowRGB(i * 0.25 + s * 0.4 + seedShift), 0.85).glow(rainbowRGB(i * 0.25 + s * 0.5 + seedShift), (0.5 + 0.45 * s) * lit),
      })
    }
  } else {
    // 'crown': Rooted bouquet of 3 translucent glass comb-bulbs crowned with flaring rainbow cilia halos
    const bulbs = spec.bulbs ?? 3
    const origins = []
    for (let b = 0; b < bulbs; b++) {
      const ba = b * GOLDEN + 0.3
      const br = b === 0 ? 0 : H * 0.22
      const ox = Math.cos(ba) * br, oz = Math.sin(ba) * br
      origins.push([ox, 0, oz])
      const sc = b === 0 ? 1.0 : rng.range(0.68, 0.84)
      const stH = hTot * 0.34 * sc
      const ph = b * 0.24
      const stemFlex = 0.2
      const top = [ox + Math.cos(ba) * H * 0.08 * (b > 0 ? 1 : 0), stH, oz + Math.sin(ba) * H * 0.08 * (b > 0 ? 1 : 0)]
      drawStemTube(m, [[ox, 0, oz], lerp([ox, 0, oz], top, 0.5), top], {
        sides: ctx.sides(8),
        cap: 'round',
        radius: t => H * 0.042 * sc * (1 + 0.5 * smooth(0.2, 0, t)),
        flexFn: t => t * stemFlex,
        ph,
        paint: t => m.skin(0.84, 0.95, 0.45).ink(pal.stemAt(0.2 + t * 0.6), 0.72).glow(pal.glow, (0.25 + 0.4 * t) * lit),
      })
      const rx = H * 0.21 * sc * tipS, ry = H * 0.25 * sc * tipS
      drawCtenophoreBody(ctx, m, add(top, [0, ry * 0.95, 0]), rx, ry, rx, stemFlex, ph, {
        openBottom: 0.02,
        lobeFlare: 0.12,
        paddles: 9,
        paddleLen: 0.3,
        paddleWidth: 0.24,
        seedShift: seedShift + b * 0.31,
        isDrift: false,
      })
    }
    abyssalRoots(ctx, m, H, H * 0.1, 'web', origins)
  }
}

// ============================================================================
// 3. PORCELAIN-TOOTH & ANGLER-LURE HUNTERS (`predator`)
// ============================================================================
/** Draw one hinged bi-lobed porcelain-fanged snap-jaw head anchored at `hingePos` facing `aimDir`. */
function drawSnapJawHead(ctx, m, hingePos, aimDir, R, bindFlex, ph, opts = {}) {
  const { pal, lit } = ctx
  const f = frame(hingePos, aimDir)
  const jawOpen = opts.jawOpen ?? 0.62
  const fangPairs = opts.fangPairs ?? 6
  const nu = ctx.k(10, 6)
  // Align `nv` with `fangPairs` so EVERY fang snaps onto an exact rim grid vertex (distance = 0.000)!
  const nv = Math.max(fangPairs, ctx.k(8, 6))

  for (const jawSgn of [-1, 1]) {
    const tilt = jawSgn * jawOpen
    const jDir = norm(add(mul(f.y, Math.cos(tilt)), mul(f.z, Math.sin(tilt))))
    const jf = frame(hingePos, jDir, f.x)

    const evalJaw = (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.52
      const w = s * 0.88 * env
      const y = v * 1.48
      const bowl = jawSgn * (1 - s * s) * 0.42 * Math.sin(Math.PI * v)
      const curl = -jawSgn * v * v * 0.24
      return [w, y, bowl + curl]
    }

    m.at(jf, R)
    m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
    surface(m, nu, nv, evalJaw, {
      thin: true,
      paint: (u, v, p) => {
        const edge = Math.abs(u - 0.5) * 2
        const innerGlow = (1 - edge) * smooth(0.15, 0.85, v)
        const col = mixc(pal.base, pal.discAt(0.35 + v * 0.55), 0.35 + innerGlow * 0.55)
        m.root(p, UP, false).bind(bindFlex, ph).flex(0)
          .skin(0.62, 0.92, 0.16)
          .ink(col, 0.42 + 0.58 * v)
          .glow(edge > 0.72 ? pal.glow : pal.glow2, (innerGlow * 0.58 + edge * 0.25) * lit)
      },
    })
    m.at()

    // Plant curved porcelain fangs at EXACT jaw rim vertices (`u = 0` and `u = 1`, `v = row / nv`)!
    for (let k = 0; k < fangPairs; k++) {
      const row = Math.min(nv - 1, Math.max(1, Math.round(mix(0.22, 0.92, k / Math.max(1, fangPairs - 1)) * nv)))
      const v = row / nv
      for (const side of [-1, 1]) {
        const uRim = side < 0 ? 0 : 1
        const lp = evalJaw(uRim, v)
        const wp = add(jf.o, add(mul(jf.x, lp[0] * R), add(mul(jf.y, lp[1] * R), mul(jf.z, lp[2] * R))))
        const toothDir = norm(add(mul(jf.z, -jawSgn * 0.92), add(mul(jf.x, -side * 0.25), mul(jf.y, 0.22))))
        const toothBend = norm(sub(mul(jf.y, -0.65), mul(jf.x, side * 0.5)))
        const tLen = R * mix(0.34, 0.6, Math.sin(v * Math.PI)) * (k === fangPairs - 1 ? 1.15 : 1)
        const tRad = R * mix(0.068, 0.044, v)
        drawPorcelainFang(m, wp, toothDir, tLen, tRad, toothBend, bindFlex, ph, lit, pal.glow2, 5)
      }
    }
  }

  // Glowing fleshy tongue-palate ridge right inside the hinge throat (attached directly to hingePos)
  const tongueEnd = mad(hingePos, f.y, R * 0.78)
  drawStemTube(m, [hingePos, lerp(hingePos, tongueEnd, 0.5), tongueEnd], {
    sides: 6,
    flat: 0.55,
    cap: 'round',
    radius: t => R * 0.26 * Math.sin(Math.PI * (0.15 + t * 0.78)),
    flexFn: () => bindFlex,
    ph,
    paint: t => m.skin(0.76, 0.96, 0.2).ink(pal.throat, 0.6 + 0.4 * t).glow(pal.glow2, (0.45 + 0.55 * t) * lit),
  })
}

function buildPredator(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.9)
  const tipS = clamp(g.tipSize ?? 1, 0.65, 1.45)
  const hTot = H * sLen
  const mode = spec.mode ?? 'angler'
  const stemFlex = spec.stemFlex ?? 0.25

  if (mode === 'angler') {
    abyssalRoots(ctx, m, H, H * 0.12, 'sprawl')
    const N = ctx.k(16, 10)
    const stalkH = Math.max(hTot * 0.64, H * 0.48)
    const stalkPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      stalkPts.push([
        Math.sin(t * 2.4) * H * 0.04,
        t * stalkH,
        -Math.sin(t * Math.PI) * H * 0.14 + smooth(0.5, 1, t) * H * 0.1,
      ])
    }
    const stalkRad = t => H * 0.056 * (1 + 0.65 * smooth(0.18, 0, t) + 0.28 * smooth(0.75, 1, t))
    drawStemTube(m, stalkPts, {
      sides: ctx.sides(10),
      cap: 'round',
      radius: stalkRad,
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => m.skin(0.45, 0.85, 0.12).ink(pal.stemAt(0.15 + t * 0.65), 0.5 + 0.5 * t).glow(pal.glow, smooth(0.6, 1, t) * 0.35 * lit),
    })

    const headPos = stalkPts[N]
    const headR = H * 0.23 * tipS * Math.min(1, stalkH / (H * 0.52))
    const aim = norm([0, 0.28, 0.96])
    drawSnapJawHead(ctx, m, headPos, aim, headR, stemFlex, 0, { jawOpen: 0.62, fangPairs: 6 })

    // Arching dorsal illicium / esca fishing rod erupting from exact stalk ring `N - 1`
    const rodIdx = Math.max(2, N - 1)
    const rodBase = stalkPts[rodIdx]
    const rodFlex0 = (rodIdx / N) * stemFlex
    const rodApex = add(headPos, [0, H * 0.42 * tipS, headR * 0.62])
    const rodTip = add(headPos, [0, H * 0.14 * tipS, headR * 1.92])
    const rodPts = []
    const rSegs = ctx.k(14, 10)
    for (let i = 0; i <= rSegs; i++) {
      const t = i / rSegs, u = 1 - t
      rodPts.push([
        u * u * rodBase[0] + 2 * u * t * rodApex[0] + t * t * rodTip[0],
        u * u * rodBase[1] + 2 * u * t * rodApex[1] + t * t * rodTip[1],
        u * u * rodBase[2] + 2 * u * t * rodApex[2] + t * t * rodTip[2],
      ])
    }
    const lureFlex = stemFlex * 1.05
    drawStemTube(m, rodPts, {
      sides: ctx.sides(6),
      cap: 'round',
      radius: t => H * mix(0.024, 0.009, t),
      flexFn: t => mix(rodFlex0, lureFlex, t),
      ph: 0,
      paint: t => m.skin(0.55, 0.9, 0.22).ink(mixc(pal.stemAt(0.5), pal.tip, t * 0.65), 0.7 + 0.3 * t).glow(pal.glow, (0.25 + 0.65 * t) * lit),
    })
    drawEscaLantern(ctx, m, rodTip, DOWN, H * 0.072 * tipS, lureFlex, 0)
  } else if (mode === 'toothmaw') {
    const heads = spec.heads ?? 3
    abyssalRoots(ctx, m, H, H * 0.12, 'buttress')
    for (let i = 0; i < heads; i++) {
      const a = i * GOLDEN + rng.range(-0.2, 0.2)
      const ph = i * 0.22
      const sc = i === 0 ? 1.0 : rng.range(0.72, 0.88)
      const top = [Math.cos(a) * H * (i === 0 ? 0.06 : 0.24), Math.max(H * 0.42, hTot * 0.66 * sc), Math.sin(a) * H * (i === 0 ? 0.06 : 0.24)]
      const mid = [top[0] * 0.45, top[1] * 0.54, top[2] * 0.45]
      drawStemTube(m, [[0, 0, 0], mid, top], {
        sides: ctx.sides(8),
        cap: 'round',
        radius: t => H * 0.044 * sc * (1 + 0.45 * smooth(0.2, 0, t)),
        flexFn: t => t * stemFlex,
        ph,
        paint: t => m.skin(0.45, 0.85, 0.14).ink(pal.stemAt(0.15 + t * 0.7), 0.55 + 0.45 * t).glow(pal.glow, smooth(0.65, 1, t) * 0.35 * lit),
      })
      const aim = norm([Math.cos(a) * 0.65, 0.75, Math.sin(a) * 0.65])
      drawSnapJawHead(ctx, m, top, aim, H * 0.22 * sc * tipS, stemFlex, ph, { jawOpen: 0.7, fangPairs: 6 })
    }
  } else if (mode === 'fangbasket') {
    abyssalRoots(ctx, m, H, H * 0.12, 'sprawl')
    const fangs = spec.fangs ?? 14
    const cupH = hTot * 0.32
    const cupR = H * 0.26 * tipS
    // Align cup `nu` to exact `fangs` multiple so every fang base sits at distance 0.000 from a cup rim vertex!
    const nu = fangs * (ctx.detail > 0.4 ? 2 : 1)
    const nv = ctx.k(9, 6)
    const evalCup = (u, v) => {
      const a = u * TAU
      const r = mix(H * 0.08, cupR, Math.pow(v, 0.58)) * (1 + 0.07 * Math.cos(a * fangs) * smooth(0.3, 1, v))
      return [Math.cos(a) * r, v * cupH, Math.sin(a) * r]
    }
    m.at()
    m.root([0, 0, 0], UP, false).bind(0, 0).flex(0)
    surface(m, nu, nv, evalCup, {
      loop: true,
      thin: true,
      paint: (u, v, p) => {
        const rib = Math.pow(Math.abs(Math.cos(u * TAU * (fangs * 0.5))), 4)
        m.root(p, UP, false).bind(v * 0.14, 0).flex(0)
          .skin(0.45, 0.88, 0.15)
          .ink(mixc(pal.base, pal.stemAt(0.6), v * 0.8), 0.45 + 0.55 * v)
          .glow(pal.glow, (rib * 0.35 + smooth(0.7, 1, v) * 0.35) * lit)
      },
    })
    // 14 long arching interlocking porcelain fang-ribs starting right on exact cup rim vertices!
    const cageH = hTot * 0.64
    for (let i = 0; i < fangs; i++) {
      const u = i / fangs
      const a = u * TAU
      const rimPt = evalCup(u, 1)
      const rimR = Math.hypot(rimPt[0], rimPt[2])
      const twist = (i % 2 === 0 ? 1 : -1) * 0.32
      const pts = [rimPt]
      const segs = ctx.k(10, 7)
      for (let k = 1; k <= segs; k++) {
        const t = k / segs
        const r = rimR * (1.0 + 0.24 * Math.sin(t * Math.PI * 0.82) - 0.86 * Math.pow(t, 1.45))
        const ang = a + twist * t * t
        pts.push([Math.cos(ang) * r, rimPt[1] + t * cageH, Math.sin(ang) * r])
      }
      drawStemTube(m, pts, {
        sides: 5,
        cap: 'point',
        radius: t => H * 0.022 * (1 - t) ** 0.68,
        flexFn: t => mix(0.14, stemFlex, t),
        ph: 0,
        paint: t => m.skin(0.22, 0.96, 0.14).ink(mixc(BONE_DARK, PORCELAIN, smooth(0, 0.35, t)), 0.55 + 0.45 * t).glow(pal.glow2, smooth(0.65, 1, t) * 0.42 * lit),
      })
    }
    // Central coiled lure-stalk anchored right at ground [0,0,0] rising up into the center of the fang cage!
    const lPts = []
    for (let k = 0; k <= 10; k++) {
      const t = k / 10
      const ca = t * TAU * 1.1
      const cr = cupR * 0.14 * Math.sin(t * Math.PI)
      lPts.push([Math.cos(ca) * cr, t * (cageH * 0.58 + cupH * 0.85), Math.sin(ca) * cr])
    }
    drawStemTube(m, lPts, {
      sides: 5,
      cap: 'round',
      radius: t => H * mix(0.022, 0.01, t),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => m.skin(0.75, 0.92, 0.22).ink(pal.throat, 0.75).glow(pal.glow, (0.35 + 0.6 * t) * lit),
    })
    drawEscaLantern(ctx, m, lPts[lPts.length - 1], UP, H * 0.082 * tipS, stemFlex, 0)
  } else {
    // 'gullet': Translucent ribbed pitcher-gullet ringed with inward-pointing downward porcelain barbs + dorsal lure cowl
    abyssalRoots(ctx, m, H, H * 0.12, 'web')
    const pH = hTot * 0.78
    const pR = H * 0.24 * tipS
    const tCount = spec.fangs ?? 14
    const nu = tCount * (ctx.detail > 0.4 ? 2 : 1)
    const nv = ctx.k(14, 9)
    const evalGullet = (u, v) => {
      const a = u * TAU
      const belly = Math.sin(Math.PI * clamp(v * 0.82 + 0.08)) ** 0.65
      const neck = 1 - 0.28 * Math.exp(-((v - 0.74) ** 2) * 40)
      const lip = 1 + 0.34 * smooth(0.78, 1, v)
      const ribs = 1 + 0.075 * Math.cos(a * 10) * smooth(0.1, 0.95, v)
      const r = mix(H * 0.06, pR, belly) * neck * lip * ribs
      return [Math.cos(a) * r, v * pH, Math.sin(a) * r]
    }
    m.at()
    surface(m, nu, nv, evalGullet, {
      loop: true,
      thin: true,
      paint: (u, v, p) => {
        const rib = Math.pow(Math.abs(Math.cos(u * TAU * 5)), 6)
        const col = mixc(pal.base, pal.discAt(0.2 + v * 0.7), 0.3 + 0.65 * v)
        m.root(p, UP, false).bind(v * stemFlex, 0).flex(0)
          .skin(0.68, 0.9, 0.18)
          .ink(col, 0.45 + 0.55 * v)
          .glow(v > 0.78 ? pal.glow2 : pal.glow, (rib * 0.45 + smooth(0.72, 1, v) * 0.55) * lit)
      },
    })
    // Ring of inward-and-downward pointing porcelain gullet-teeth snapped to exact peristome rim vertices!
    for (let i = 0; i < tCount; i++) {
      const u = i / tCount
      const a = u * TAU
      const p0 = evalGullet(u, 1)
      const dir = norm([-Math.cos(a) * 0.82, -0.58, -Math.sin(a) * 0.82])
      drawPorcelainFang(m, p0, dir, pR * 0.55, H * 0.015, DOWN, stemFlex, 0, lit, pal.glow2, 4)
    }
    const cowlBase = evalGullet(0.75, 1)
    const rimR = Math.hypot(cowlBase[0], cowlBase[2])
    const cowlApex = [cowlBase[0], pH + H * 0.24 * tipS, cowlBase[2] * 0.15]
    const cowlTip = [0, pH + H * 0.16 * tipS, rimR * 0.45]
    const cPts = []
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, u = 1 - t
      cPts.push([
        u * u * cowlBase[0] + 2 * u * t * cowlApex[0] + t * t * cowlTip[0],
        u * u * cowlBase[1] + 2 * u * t * cowlApex[1] + t * t * cowlTip[1],
        u * u * cowlBase[2] + 2 * u * t * cowlApex[2] + t * t * cowlTip[2],
      ])
    }
    drawStemTube(m, cPts, {
      sides: ctx.sides(8),
      flat: 0.42,
      cap: 'round',
      radius: t => pR * (0.28 + 0.35 * Math.sin(t * Math.PI)),
      flexFn: () => stemFlex,
      ph: 0,
      paint: t => m.skin(0.65, 0.88, 0.2).ink(pal.discAt(0.35 + t * 0.55), 0.75).glow(pal.glow, (0.25 + 0.5 * t) * lit),
    })
    drawEscaLantern(ctx, m, cowlTip, DOWN, H * 0.068 * tipS, stemFlex, 0)
  }
}

// ============================================================================
// 4. CORDYCEPS HUSK-ANTLER SYMBIONTS (`cordyceps`)
// ============================================================================
/** Draw a grounded, segmented calcified alien insect-chrysalis husk with 6 stiffened chitin legs planted at y = 0. */
function drawInsectHusk(ctx, m, center, lenH, radH, yaw = 0, upright = false) {
  const { pal, lit } = ctx
  const cx = Math.cos(yaw), sx = Math.sin(yaw)
  const rotY = p => [center[0] + p[0] * cx - p[2] * sx, center[1] + p[1], center[2] + p[0] * sx + p[2] * cx]
  const nu = ctx.k(16, 12), nv = ctx.k(14, 10)
  const huskLight = mixc(CHITIN_LIGHT, BONE, 0.42)
  const huskDark = mixc(CHITIN_DARK, pal.base, 0.38)

  const evalHusk = (u, v) => {
    const a = u * TAU
    const seg = 1 + 0.1 * Math.abs(Math.sin(v * 7 * Math.PI))
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.52
    const rx = radH * env * seg * (1 + 0.14 * Math.cos(a * 2))
    const ry = radH * env * seg * (upright ? 1.0 : 0.74)
    if (upright) {
      const crack = smooth(0.7, 1, v) * (0.22 + 0.16 * Math.cos(a * 4))
      return rotY([Math.cos(a) * rx * (1 + crack), v * lenH, Math.sin(a) * rx * (1 + crack)])
    }
    const z = (v - 0.5) * lenH
    const archY = radH * 0.72 + Math.sin(v * Math.PI) * radH * 0.42
    const dorsalSplit = Math.pow(Math.max(0, Math.sin(a)), 6) * 0.16 * smooth(0.2, 0.8, v)
    return rotY([Math.cos(a) * rx, Math.max(0.005, archY + Math.sin(a) * ry - dorsalSplit * radH), z])
  }

  m.at()
  surface(m, nu, nv, evalHusk, {
    loop: true,
    paint: (u, v, p) => {
      const segGroove = Math.pow(Math.abs(Math.cos(v * 7 * Math.PI)), 6)
      const dorsalSeam = upright ? smooth(0.74, 1, v) : Math.pow(Math.max(0, Math.sin(u * TAU)), 8) * smooth(0.2, 0.85, v)
      const col = mixc(huskDark, huskLight, 0.35 + 0.55 * (1 - segGroove))
      m.root(p, UP, false).bind(0, 0).flex(0)
        .skin(0.24, 0.78, 0.16)
        .ink(col, 0.48 + 0.52 * (1 - segGroove * 0.5))
        .glow(pal.glow, dorsalSeam * 0.85 * lit)
    },
  })

  if (!upright) {
    // 6 bent calcified chitin legs snapped directly to exact lateral husk vertices and planted at y = 0!
    for (let pair = 0; pair < 3; pair++) {
      const vLeg = Math.round(mix(0.22, 0.78, pair / 2) * nv) / nv
      for (const side of [-1, 1]) {
        const uLeg = side > 0 ? 0.0 : 0.5
        const hip = evalHusk(uLeg, vLeg)
        const zOff = (vLeg - 0.5) * lenH
        const knee = rotY([side * radH * 1.65, radH * 1.15, zOff + (pair - 1) * radH * 0.45])
        const foot = rotY([side * radH * 2.15, 0, zOff + (pair - 1) * radH * 0.8])
        drawStemTube(m, [hip, knee, foot], {
          sides: 4,
          cap: 'point',
          radius: t => radH * mix(0.15, 0.055, t),
          flexFn: () => 0,
          ph: 0,
          paint: t => m.skin(0.22, 0.75, 0.12).ink(mixc(huskDark, huskLight, 0.45 + 0.35 * (1 - t)), 0.65).glow(),
        })
      }
    }
  } else {
    // 4 splayed split carapace petals snapped directly to exact upper rim vertices of the standing chrysalis
    const vRim = Math.round(0.8 * nv) / nv
    for (let i = 0; i < 4; i++) {
      const u = i * 0.25
      const a = yaw + u * TAU
      const p0 = evalHusk(u, vRim)
      const p1 = [center[0] + Math.cos(a) * radH * 1.35, lenH * 1.04, center[2] + Math.sin(a) * radH * 1.35]
      const p2 = [center[0] + Math.cos(a) * radH * 1.72, lenH * 0.96, center[2] + Math.sin(a) * radH * 1.72]
      drawStemTube(m, [p0, p1, p2], {
        sides: 5,
        flat: 0.38,
        cap: 'point',
        radius: t => radH * mix(0.06, 0.38, smooth(0, 0.25, t)) * mix(1.0, 0.35, t),
        flexFn: () => 0,
        ph: 0,
        paint: t => m.skin(0.24, 0.78, 0.16).ink(mixc(huskDark, huskLight, 0.4 + 0.5 * t), 0.7).glow(pal.glow, smooth(0.5, 1, t) * 0.35 * lit),
      })
    }
  }
  return { evalHusk, nu, nv }
}

/** Recursive branching cordyceps spore antler with swollen perithecial fruiting clubs & surface-locked spore bumps. */
function drawCordycepsBranch(ctx, m, startPos, dir, length, r0, depth, maxDepth, flex0, flex1, ph, clubTip = true, collarHold = 0) {
  const { rng, pal, lit } = ctx
  const segs = ctx.k(10, 7)
  const pts = [startPos]
  let cur = startPos
  let d = norm(dir)
  const wander = 0.24
  for (let i = 1; i <= segs; i++) {
    d = norm(add(d, [rng.range(-wander, wander), 0.16, rng.range(-wander, wander)]))
    cur = mad(cur, d, length / segs)
    pts.push(cur)
  }
  const isTip = depth >= maxDepth
  const radAt = t => {
    const base = mix(r0, isTip ? r0 * 0.55 : r0 * 0.68, t)
    const club = (isTip && clubTip) ? 1 + 0.72 * Math.sin(Math.PI * smooth(0.52, 1, t)) : 1
    const bumps = (isTip && clubTip) ? 1 + 0.14 * Math.sin(t * 28) * smooth(0.55, 0.96, t) : 1
    return base * club * bumps
  }
  const branchFlex = t => mix(flex0, flex1, collarHold > 0 ? smooth(collarHold, 1, t) : t)
  drawStemTube(m, pts, {
    sides: ctx.sides(isTip ? 7 : 8),
    cap: 'round',
    radius: radAt,
    flexFn: branchFlex,
    ph,
    paint: t => {
      const fertile = isTip ? smooth(0.45, 0.92, t) : smooth(0.65, 1, t) * 0.35
      const col = mixc(pal.stemAt(0.25 + t * 0.55), pal.discAt(0.72), 0.35 + fertile * 0.6)
      m.skin(0.48 + fertile * 0.32, 0.82, 0.12)
        .ink(col, 0.52 + 0.48 * t)
        .glow(fertile > 0.45 ? pal.glow2 : pal.glow, (0.2 + fertile * 0.78) * lit)
    },
  })

  // Spore-nodule perithecia beads snapped directly onto exact club tube rings at exact outer radius!
  if (isTip && clubTip) {
    const nBeads = ctx.k(9, 6)
    for (let b = 0; b < nBeads; b++) {
      const idx = Math.min(segs - 1, Math.max(1, Math.round(mix(0.58, 0.92, b / Math.max(1, nBeads - 1)) * segs)))
      const bt = idx / segs
      const bp = pts[idx]
      const bd = norm(sub(pts[Math.min(segs, idx + 1)], pts[Math.max(0, idx - 1)]))
      const ba = b * GOLDEN
      const bf = frame(bp, bd)
      const out = norm(add(mul(bf.x, Math.cos(ba)), mul(bf.z, Math.sin(ba))))
      const surfPt = mad(bp, out, radAt(bt) * 0.85)
      const bFlex = branchFlex(bt)
      m.at(frame(surfPt, out), r0 * 0.34)
      m.root([0, 0, 0], UP, false).bind(bFlex, ph).flex(0)
      turned(m, [0, 0, 0], UP, 1, [[0, 0], [0.85, 0.35], [1, 0.85], [0.65, 1.35], [0, 1.6]], {
        sides: 5,
        paint: v => m.root([0, 0, 0], UP, false).bind(bFlex, ph).flex(0)
          .skin(0.85, 0.96, 0.25).ink(pal.tip, 0.9).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
      })
    }
    m.at()
  }

  if (depth < maxDepth) {
    const forks = 2
    const splitIdx = Math.min(segs - 1, Math.max(2, Math.round(rng.range(0.62, 0.86) * segs)))
    const splitT = splitIdx / segs
    const sp = pts[splitIdx]
    const sd = norm(sub(pts[Math.min(segs, splitIdx + 1)], pts[Math.max(0, splitIdx - 1)]))
    const sFlex = branchFlex(splitT)
    const sf = frame(sp, sd)
    for (let f = 0; f < forks; f++) {
      const fa = (f / forks) * TAU + rng.range(-0.4, 0.4) + depth * 1.1
      const cDir = norm(add(mul(sd, 0.72), add(mul(sf.x, Math.cos(fa) * 0.68), mul(sf.z, Math.sin(fa) * 0.68))))
      drawCordycepsBranch(ctx, m, sp, cDir, length * rng.range(0.58, 0.76), r0 * 0.68, depth + 1, maxDepth, sFlex, Math.min(0.42, sFlex + 0.14), ph, clubTip, 0)
    }
  }
}

function buildCordyceps(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.9)
  const tipS = clamp(g.tipSize ?? 1, 0.65, 1.45)
  const hTot = H * sLen
  const mode = spec.mode ?? 'antler'

  if (mode === 'antler' || mode === 'stag') {
    const huskLen = H * (mode === 'stag' ? 0.52 : 0.44)
    const huskRad = H * (mode === 'stag' ? 0.16 : 0.13)
    const yaw = rng.range(0, TAU)
    abyssalRoots(ctx, m, H, H * 0.09, 'web')
    const { evalHusk, nv } = drawInsectHusk(ctx, m, [0, 0, 0], huskLen, huskRad, yaw, false)

    const stalks = mode === 'stag' ? 4 : 3
    for (let i = 0; i < stalks; i++) {
      const u = stalks > 1 ? i / (stalks - 1) : 0.5
      const vSeam = Math.round(mix(0.28, 0.74, u) * nv) / nv
      // Exact dorsal carapace seam vertex (distance = 0.000 to husk!)
      const rootPt = evalHusk(0.25, vSeam)
      const spreadA = yaw + (i - (stalks - 1) * 0.5) * 0.75 + rng.range(-0.2, 0.2)
      const dir = norm([Math.cos(spreadA) * 0.36, 0.92, Math.sin(spreadA) * 0.36])
      const brLen = hTot * (mode === 'stag' ? 0.48 : 0.62) * rng.range(0.82, 1.15)
      drawCordycepsBranch(ctx, m, rootPt, dir, brLen, H * 0.032 * tipS, 0, mode === 'stag' ? 2 : 1, 0, 0.24, i * 0.2, true, 0.18)
    }
  } else if (mode === 'chrysalis') {
    const huskH = hTot * 0.42
    const huskR = H * 0.18 * tipS
    abyssalRoots(ctx, m, H, H * 0.11, 'web')
    drawInsectHusk(ctx, m, [0, 0, 0], huskH, huskR, rng.range(0, TAU), true)

    const towers = spec.towers ?? 5
    for (let i = 0; i < towers; i++) {
      const a = i * GOLDEN
      const r = i === 0 ? 0 : huskR * 0.38
      // Anchor at y = 0 inside the standing chrysalis and hold bind = 0 until above the split rim (`collarHold = 0.52`)!
      const start = [Math.cos(a) * r, 0, Math.sin(a) * r]
      const dir = norm([Math.cos(a) * (i === 0 ? 0.04 : 0.26), 0.96, Math.sin(a) * (i === 0 ? 0.04 : 0.26)])
      const lenT = hTot * (i === 0 ? 0.95 : rng.range(0.72, 0.88))
      drawCordycepsBranch(ctx, m, start, dir, lenT, H * (i === 0 ? 0.045 : 0.033) * tipS, 0, 1, 0, 0.26, i * 0.18, true, 0.55)
    }
  } else {
    // 'sporehorn': Cluster of 3 calcified grub-shells pierced by thick twisted ridged spore-horns trailing veil filaments
    const shells = 3
    const origins = []
    for (let s = 0; s < shells; s++) {
      const sa = s * GOLDEN + 0.5
      const sr = s === 0 ? 0 : H * 0.22
      const pos = [Math.cos(sa) * sr, 0, Math.sin(sa) * sr]
      origins.push(pos)
      const sc = s === 0 ? 1.0 : rng.range(0.7, 0.85)
      const { evalHusk, nv } = drawInsectHusk(ctx, m, pos, H * 0.32 * sc, H * 0.12 * sc, sa + 1.1, false)
      const seamPt = evalHusk(0.25, Math.round(0.5 * nv) / nv)
      const hornH = hTot * (s === 0 ? 0.84 : rng.range(0.56, 0.74))
      const ph = s * 0.27
      const N = ctx.k(14, 10)
      const pts = [seamPt]
      for (let k = 1; k <= N; k++) {
        const t = k / N
        const twistA = sa + t * 2.4
        pts.push([
          seamPt[0] + Math.cos(twistA) * H * 0.075 * t,
          seamPt[1] + t * hornH,
          seamPt[2] + Math.sin(twistA) * H * 0.075 * t,
        ])
      }
      drawStemTube(m, pts, {
        sides: ctx.sides(9),
        twist: 2.5,
        cap: 'round',
        radius: t => H * 0.044 * sc * mix(1.05, 0.58, t) * (1 + 0.55 * Math.sin(Math.PI * smooth(0.55, 1, t))),
        section: (a, t) => 1 + 0.16 * Math.cos(a * 5) * smooth(0.15, 0.9, t),
        flexFn: t => smooth(0.15, 1, t) * 0.24,
        ph,
        paint: t => {
          const tipG = smooth(0.45, 0.95, t)
          m.skin(0.45 + tipG * 0.4, 0.86, 0.15).ink(mixc(pal.stemAt(0.2 + t * 0.6), pal.discAt(0.75), tipG), 0.55 + 0.45 * t).glow(tipG > 0.45 ? pal.glow2 : pal.glow, (0.2 + tipG * 0.8) * lit)
        },
      })
      // Trailing glowing spore-veil filaments sprouting directly from exact horn summit `top` (0 gap!)
      const top = pts[N]
      const vCount = ctx.k(5, 3)
      for (let v = 0; v < vCount; v++) {
        const va = (v / vCount) * TAU + s
        const vLen = Math.min(hornH * rng.range(0.32, 0.46), Math.max(H * 0.15, top[1] - H * 0.08))
        const p1 = add(top, [Math.cos(va) * H * 0.07, -vLen * 0.22, Math.sin(va) * H * 0.07])
        const p2 = add(top, [Math.cos(va) * H * 0.11, -vLen * 0.58, Math.sin(va) * H * 0.11])
        const p3 = add(top, [Math.cos(va + 0.35) * H * 0.08, -vLen, Math.sin(va + 0.35) * H * 0.08])
        drawStemTube(m, [top, p1, p2, p3], {
          sides: 3,
          cap: 'point',
          radius: t => H * mix(0.0085, 0.0025, t),
          flexFn: () => 0.24,
          ph,
          amp: H * 0.018,
          flexPh: ph + v * 0.19,
          alongFn: t => smooth(0.48, 1, t) ** 2,
          paint: t => m.skin(0.85, 0.95, 0.28).ink(pal.threadAt(t), 0.85).glow(pal.glow, (0.45 + 0.5 * t) * lit),
        })
      }
    }
    abyssalRoots(ctx, m, H, H * 0.09, 'web', origins)
  }
}

// ============================================================================
// 5. SIPHONOPHORE COLONIAL CURTAINS (`siphonophore`)
// ============================================================================
/**
 * Draw one translucent siphonophore gas-float / nectophore bell with an internal gas-gland core
 * bridged directly to `apexPos` and trailing stinging zooid bead-chains snapped to exact bell rim & gland tip!
 */
function drawSiphonBell(ctx, m, apexPos, R, bellH, bindFlex, ph, opts = {}) {
  const { rng, pal, lit } = ctx
  const curtainCount = opts.curtains ?? ctx.k(10, 6)
  // Ensure `nu` is an exact multiple of `curtainCount` so every outer curtain snaps to a rim vertex at distance 0.000!
  const nu = Math.max(12, curtainCount * (curtainCount < 8 ? 2 : 1))
  const nv = ctx.k(10, 6)
  const ribs = opts.ribs ?? 8
  const crest = !!opts.crest
  const isDrift = !!opts.isDrift
  const maxDrop = Math.max(R * 0.5, apexPos[1] - bellH - 0.05)
  const curtainLen = Math.min(opts.curtainLen ?? R * 2.6, maxDrop)

  const evalBell = (u, v) => {
    const a = u * TAU
    const profile = Math.sin(Math.PI * (1 - v) * 0.54) ** 0.78
    const flare = 1 + 0.18 * smooth(0.28, 0, v)
    const flute = 1 + 0.085 * Math.cos(a * ribs) * (1 - v * 0.7)
    const crestLift = crest ? Math.pow(Math.abs(Math.cos(a)), 6) * bellH * 0.28 * smooth(0.55, 1, v) : 0
    return [
      apexPos[0] + Math.cos(a) * R * profile * flare * flute,
      apexPos[1] - (1 - v) * bellH + crestLift,
      apexPos[2] + Math.sin(a) * R * profile * flare * flute,
    ]
  }

  m.at()
  m.root(apexPos, UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, evalBell, {
    loop: true,
    glass: true,
    paint: (u, v, p) => {
      const ribG = Math.pow(Math.abs(Math.cos(u * TAU * (ribs * 0.5))), 6)
      const rimG = smooth(0.24, 0, v)
      const col = mixc(pal.discAt(0.25 + v * 0.65), pal.tip, 0.35 + rimG * 0.35)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.92, 0.98, 0.72)
        .ink(col, 0.72 + 0.28 * v)
        .glow(rimG > 0.35 ? pal.glow2 : pal.glow, (0.28 + ribG * 0.42 + rimG * 0.55) * lit)
    },
  })

  // Internal glowing pneumatophore gas-gland / manubrium hanging directly from apexPos inside the bell
  const glandBot = [apexPos[0], apexPos[1] - bellH * 0.72, apexPos[2]]
  drawStemTube(m, [apexPos, lerp(apexPos, glandBot, 0.5), glandBot], {
    sides: ctx.sides(7),
    cap: 'round',
    radius: t => R * (0.14 + 0.26 * Math.sin(t * Math.PI)),
    flexFn: () => bindFlex,
    ph,
    paint: t => m.skin(0.84, 0.96, 0.35).ink(mixc(pal.throat, pal.tip, t), 0.85).glow(pal.glow2, (0.65 + 0.35 * Math.sin(t * Math.PI)) * lit),
  })

  // Trailing chandelier curtains: outer threads snap directly to `evalBell(u, 0)`, inner threads snap directly to `glandBot`!
  // On drifting siphonophores (`isDrift`), keep `along` capped gently (`0.18`) so trailing curtains ripple smoothly without
  // lagging into neighboring nectophore bells under strong hover/spin!
  const curtainAmp = isDrift ? R * 0.05 : R * 0.1
  const alongMax = isDrift ? 0.16 : 0.75
  for (let i = 0; i < curtainCount; i++) {
    const u = i / curtainCount
    const isOuter = i % 2 === 0
    const p0 = isOuter ? evalBell(u, 0) : glandBot
    const cLen = curtainLen * (isOuter ? rng.range(0.78, 1.0) : rng.range(0.52, 0.78))
    const segs = ctx.k(10, 7)
    const pts = [p0]
    const a = u * TAU
    const swayDir = isOuter ? rng.range(0.14, 0.24) : rng.range(0.12, 0.22)
    for (let k = 1; k <= segs; k++) {
      const t = k / segs
      pts.push([
        p0[0] + Math.cos(a + t * 1.6) * R * swayDir * t + Math.sin(t * 7 + i) * R * 0.05 * t,
        p0[1] - t * cLen,
        p0[2] + Math.sin(a + t * 1.6) * R * swayDir * t + Math.cos(t * 6 + i) * R * 0.05 * t,
      ])
    }
    const beadFreq = isOuter ? 9 : 6
    drawStemTube(m, pts, {
      sides: 4,
      cap: 'point',
      radius: t => R * mix(0.055, 0.018, t) * (1 + 1.35 * Math.pow(Math.abs(Math.sin(t * beadFreq * Math.PI)), 6)),
      flexFn: () => bindFlex,
      ph,
      amp: curtainAmp,
      flexPh: ph + i * 0.13,
      alongFn: t => (smooth(0.45, 1, t) ** 2) * alongMax,
      paint: t => {
        const bead = Math.pow(Math.abs(Math.sin(t * beadFreq * Math.PI)), 6)
        const col = mixc(pal.threadAt(t), pal.tip, bead * 0.6)
        m.skin(0.88, 0.96, 0.45).ink(col, 0.82 + 0.18 * bead).glow(bead > 0.35 ? pal.glow2 : pal.glow, (0.35 + bead * 0.65) * lit)
      },
    })
  }
}

function buildSiphonophore(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.5, 1.9)
  const tipS = clamp(g.tipSize ?? 1, 0.65, 1.45)
  const hTot = H * sLen
  const mode = spec.mode ?? 'physonect'
  const stemFlex = spec.stemFlex ?? 0.25

  if (mode === 'physonect') {
    const floatR = H * 0.24 * tipS
    const floatH = H * 0.24 * tipS
    const topY = Math.max(hTot * 0.92, floatH * 2.8)
    ctx.body = { c: [0, topY * 0.58, 0], r: H * 0.48 }

    // Central luminous axial stolon anchored right at `[0, topY, 0]` (exact pneumatophore apex!)
    const stolonBotY = topY * 0.44
    const sN = 10
    const stolonPts = []
    for (let k = 0; k <= sN; k++) {
      const t = k / sN
      stolonPts.push([Math.sin(t * 3.2) * H * 0.03 * t, mix(topY, stolonBotY, t), Math.cos(t * 2.7) * H * 0.03 * t])
    }
    drawStemTube(m, stolonPts, {
      sides: 6,
      cap: 'round',
      radius: t => H * mix(0.024, 0.014, t),
      flexFn: () => 0.12,
      ph: 0,
      paint: t => m.skin(0.82, 0.96, 0.35).ink(pal.tip, 0.85).glow(pal.glow2, (0.55 + 0.4 * t) * lit),
    })

    drawSiphonBell(ctx, m, [0, topY, 0], floatR, floatH, 0.12, 0, {
      crest: true,
      ribs: 10,
      curtains: ctx.k(12, 8),
      curtainLen: topY * 0.56,
      isDrift: true,
    })

    const nPairs = spec.nectophores ?? 3
    for (let p = 0; p < nPairs; p++) {
      const idx = Math.round(mix(0.35, 0.9, p / Math.max(1, nPairs - 1)) * sN)
      const sp = stolonPts[idx]
      const bR = floatR * mix(0.56, 0.38, p / Math.max(1, nPairs - 1))
      const bAngle = p * 1.45
      for (const sgn of [-1, 1]) {
        const bellPos = add(sp, [Math.cos(bAngle) * sgn * bR * 0.88, 0, Math.sin(bAngle) * sgn * bR * 0.88])
        drawStemTube(m, [sp, lerp(sp, bellPos, 0.5), bellPos], {
          sides: 4,
          cap: 'round',
          radius: () => H * 0.013,
          flexFn: () => 0.12,
          ph: 0,
          paint: () => m.skin(0.85, 0.95, 0.3).ink(pal.tip, 0.85).glow(pal.glow, 0.7 * lit),
        })
        drawSiphonBell(ctx, m, bellPos, bR, bR * 1.05, 0.12, p * 0.18 + (sgn > 0 ? 0.09 : 0), {
          ribs: 6,
          curtains: ctx.k(4, 4),
          curtainLen: topY * 0.28,
          isDrift: true,
        })
      }
    }
  } else if (mode === 'zooidveil') {
    abyssalRoots(ctx, m, H, H * 0.11, 'web')
    const N = ctx.k(18, 10)
    const archX = H * 0.24 * rng.range(0.85, 1.15)
    const stalkH = Math.max(hTot * 0.86, H * 0.65)
    const stalkPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      stalkPts.push([
        Math.sin(t * Math.PI * 0.65) * archX,
        t * stalkH + Math.sin(t * Math.PI) * H * 0.12,
        Math.sin(t * 2.5) * H * 0.05,
      ])
    }
    drawStemTube(m, stalkPts, {
      sides: ctx.sides(8),
      cap: 'round',
      radius: t => H * 0.032 * (1 + 0.65 * smooth(0.16, 0, t)) * mix(1.0, 0.62, t),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => m.skin(0.82, 0.96, 0.45).ink(pal.stemAt(0.2 + t * 0.7), 0.72 + 0.28 * t).glow(pal.glow, (0.25 + 0.55 * t) * lit),
    })
    const top = stalkPts[N]
    const bellR = H * 0.3 * tipS
    drawSiphonBell(ctx, m, top, bellR, H * 0.24 * tipS, stemFlex, 0, {
      crest: true,
      ribs: 10,
      curtains: ctx.k(14, 8),
      curtainLen: top[1] * 0.58,
      isDrift: false,
    })
  } else if (mode === 'nectochain') {
    const count = spec.nectophores ?? 5
    const chainPts = []
    const N = ctx.k(20, 12)
    const baseLift = Math.max(hTot, H * 0.85)
    for (let i = 0; i <= N; i++) {
      const t = i / N
      chainPts.push([
        (t - 0.5) * H * 0.68,
        mix(baseLift * 0.9, baseLift * 0.48, t) + Math.sin(t * TAU) * H * 0.07,
        Math.sin(t * Math.PI * 1.6) * H * 0.18,
      ])
    }
    ctx.body = { c: [0, baseLift * 0.64, 0], r: H * 0.52 }
    drawStemTube(m, chainPts, {
      sides: 6,
      cap: 'round',
      radius: t => H * 0.018 * (0.7 + 0.4 * Math.sin(t * Math.PI)),
      flexFn: () => 0.14,
      ph: 0,
      paint: t => m.skin(0.88, 0.98, 0.55).ink(pal.tip, 0.9).glow(pal.glow2, (0.65 + 0.35 * Math.sin(t * Math.PI)) * lit),
    })
    for (let i = 0; i < count; i++) {
      const idx = Math.round(mix(0.06, 0.94, i / Math.max(1, count - 1)) * N)
      const p = chainPts[idx]
      const sc = mix(1.06, 0.66, i / Math.max(1, count - 1))
      // Place bell apex directly on exact stolon vertex `p` (zero gap!)
      drawSiphonBell(ctx, m, p, H * 0.15 * sc * tipS, H * 0.19 * sc * tipS, 0.14, i * 0.16, {
        crest: i === 0,
        ribs: 6,
        curtains: ctx.k(6, 4),
        curtainLen: baseLift * 0.32 * sc,
        isDrift: true,
      })
    }
  } else {
    abyssalRoots(ctx, m, H, H * 0.12, 'buttress')
    const N = ctx.k(16, 10)
    const mastH = Math.max(hTot * 0.92, H * 0.72)
    const mastPts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      mastPts.push([Math.sin(t * 2.2) * H * 0.03 * t, t * mastH, Math.cos(t * 1.9) * H * 0.03 * t])
    }
    drawStemTube(m, mastPts, {
      sides: ctx.sides(9),
      cap: 'round',
      radius: t => H * 0.038 * (1 + 0.65 * smooth(0.16, 0, t)) * mix(1.0, 0.45, t),
      flexFn: t => t * stemFlex,
      ph: 0,
      paint: t => m.skin(0.84, 0.96, 0.48).ink(pal.stemAt(0.2 + t * 0.72), 0.75 + 0.25 * t).glow(pal.glow, (0.3 + 0.5 * t) * lit),
    })
    drawSiphonBell(ctx, m, mastPts[N], H * 0.22 * tipS, H * 0.2 * tipS, stemFlex, 0, {
      crest: true,
      ribs: 8,
      curtains: ctx.k(8, 6),
      curtainLen: mastH * 0.36,
      isDrift: false,
    })
    const tiers = [
      { t: 0.7, count: 4, reach: H * 0.32, bellR: H * 0.13 * tipS, drop: mastH * 0.32, rot: 0.2 },
      { t: 0.5, count: 5, reach: H * 0.4, bellR: H * 0.115 * tipS, drop: mastH * 0.25, rot: 0.85 },
    ]
    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti]
      const hubIdx = Math.round(tr.t * N)
      const hub = mastPts[hubIdx]
      const hubFlex = (hubIdx / N) * stemFlex
      for (let i = 0; i < tr.count; i++) {
        const a = tr.rot + (i / tr.count) * TAU
        const pMid = add(hub, [Math.cos(a) * tr.reach * 0.58, H * 0.09, Math.sin(a) * tr.reach * 0.58])
        const pEnd = add(hub, [Math.cos(a) * tr.reach, H * 0.02, Math.sin(a) * tr.reach])
        drawStemTube(m, [hub, pMid, pEnd], {
          sides: 5,
          cap: 'round',
          radius: s => H * mix(0.016, 0.009, s),
          flexFn: () => hubFlex,
          ph: 0,
          paint: s => m.skin(0.85, 0.96, 0.45).ink(pal.stemAt(0.45 + s * 0.45), 0.8).glow(pal.glow, (0.35 + 0.45 * s) * lit),
        })
        drawSiphonBell(ctx, m, pEnd, tr.bellR, tr.bellR * 1.05, hubFlex, ti * 0.3 + i * 0.15, {
          ribs: 6,
          curtains: ctx.k(6, 4),
          curtainLen: tr.drop,
          isDrift: false,
        })
      }
    }
  }
}

/** Compile a declarative abyssal horror/cryptid flora spec into an AstrobotanyJS build(ctx, m) function. */
export function makeAbyssalBuilder(spec) {
  return function buildAbyssalFlora(ctx, m) {
    const kind = spec.kind
    if (kind === 'skeleton') buildSkeleton(ctx, m, spec)
    else if (kind === 'ctenophore') buildCtenophore(ctx, m, spec)
    else if (kind === 'predator') buildPredator(ctx, m, spec)
    else if (kind === 'cordyceps') buildCordyceps(ctx, m, spec)
    else if (kind === 'siphonophore') buildSiphonophore(ctx, m, spec)
    m.at()
  }
}
