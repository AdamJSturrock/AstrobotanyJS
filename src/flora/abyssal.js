// Deep-Sea Horror & Cryptid Anatomy Flora Engine.
// Five procedural abyssal & cryptid botanical-organ archetypes compiled into AstrobotanyJS builders:
//   1) skeleton     — Ossified ribcages cradling veined beating hearts, vertebral bamboo, pelvic arches, skull chalices
//   2) ctenophore   — Crystal-clear comb-jelly glass lobes (0 broad neon washout!) lined with 8 narrow rainbow cilia rows
//   3) predator     — Porcelain-fanged snap-jaws, viperfish fang baskets, spiny gullets & overarching anglerfish lure rods
//   4) cordyceps    — Crimson-gold branching spore antlers & club towers erupting from calcified insect-chrysalis husks
//   5) siphonophore — Drifting & stalked crystal-clear gas-float bells trailing chandelier curtains of glowing zooid beads
//
// Hero craft: 3-4 distinct seed plans per mode via ctx.once('plan', ...), gnarled boneclaw/holdfast/buttress anchors,
// real bone/chitin/flesh 3D relief shading (ctx.mark() + fbm()/cells() + ctx.ground()), zero-tear & zero-float compliant.
import { add, clamp, cross, curve, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const DOWN = [0, -1, 0]
const BONE = [0.88, 0.84, 0.74]
const BONE_DARK = [0.46, 0.41, 0.35]
const PORCELAIN = [0.97, 0.95, 0.9]
const CHITIN_LIGHT = [0.54, 0.44, 0.34]
const CHITIN_DARK = [0.18, 0.13, 0.1]
const HEART_DARK = [0.42, 0.03, 0.05]
const HEART_RED = [0.88, 0.09, 0.1]

const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const outDir3 = (a, tilt) => [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]

/** Smooth spectral rainbow RGB (vibrant bioluminescent hues) for narrow ctenophore comb cilia. */
function rainbowRGB(t) {
  const h = ((t % 1) + 1) % 1 * TAU
  return [
    clamp(0.52 + 0.48 * Math.cos(h), 0.04, 1),
    clamp(0.52 + 0.48 * Math.cos(h - TAU / 3), 0.04, 1),
    clamp(0.52 + 0.48 * Math.cos(h - TAU * 2 / 3), 0.04, 1),
  ]
}

/** Organic bone/chitin/hide relief shading using ctx.mark() + fbm() + ctx.ground(). */
function organInk(ctx, m, baseCol, p, t, aoScale = 1, freq = 8.5) {
  const H = Math.max(0.25, ctx.height)
  const wp = p ? m.world(p) : m.world([0, t * H * 0.25, 0])
  const n = fbm(wp[0] * freq / H, wp[1] * freq * 0.75 / H, wp[2] * freq / H, 3)
  const marked = ctx.mark(baseCol, wp, t)
  const col = scaleC(marked, clamp(0.8 + 0.36 * n, 0.38, 1.16))
  const ao = clamp(ctx.ground(wp) * aoScale * (0.76 + 0.28 * smooth(-0.4, 0.5, n)), 0.22, 1)
  return { col, ao, n, wp }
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

/**
 * Morphology-matched abyssal ground anchors (replaces cookie-cutter glowing ROOTS.web!).
 * Styles: 'boneclaw', 'holdfast', 'buttress', 'sprawl', 'mound'
 */
function abyssalAnchor(ctx, m, H, r = H * 0.11, style = 'boneclaw', origins = [[0, 0, 0]]) {
  const { rng, pal } = ctx
  if (style === 'buttress' || style === 'sprawl') {
    const limbs = origins.map(o => ({
      nodes: [
        { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [o[0], H * 0.2, o[2]], r: r * 0.55, t: 0.2, flex: 0.08, phase: 0, len: H * 0.2, u: 1 },
      ],
      depth: 0, dir: UP,
    }))
    const sk = { limbs, tips: [], height: H, length: H }
    const fn = ROOTS[style] ?? ROOTS.sprawl
    fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
    m.at()
    return
  }

  for (let oi = 0; oi < origins.length; oi++) {
    const o = origins[oi]
    const ox = o[0], oz = o[2]
    if (style === 'boneclaw') {
      // Splayed gnarled ossified bone-root talons digging into the abyssal floor!
      const nClaws = origins.length > 1 ? 4 : rng.int(5, 7)
      const a0 = rng.range(0, TAU)
      // Calcified central root-knuckle
      m.at(frame([ox, 0, oz], UP), 1).root([0, 0, 0], UP, false).bind(0, 0).flex(0)
      turned(m, [0, 0, 0], UP, r * 1.15, [[0, 0], [1, 0.14], [0.86, 0.45], [0.5, 0.72], [0, 0.78]], {
        sides: ctx.sides(10),
        paint: (v, a, p) => {
          const { col, ao } = organInk(ctx, m, mixc(BONE_DARK, BONE, 0.25 + 0.55 * v), p, v, 0.45 + 0.55 * v, 10)
          m.flex(0).skin(0.22, 0.56, 0.08).ink(col, ao).glow()
        },
      })
      m.at()
      for (let i = 0; i < nClaws; i++) {
        const a = a0 + (i / nClaws) * TAU + rng.range(-0.22, 0.22)
        const L = r * rng.range(2.2, 3.4)
        const archH = r * rng.range(0.55, 1.15)
        const p0 = [ox + Math.cos(a) * r * 0.32, r * 0.42, oz + Math.sin(a) * r * 0.32]
        const p1 = [ox + Math.cos(a + 0.14) * L * 0.48, archH, oz + Math.sin(a + 0.14) * L * 0.48]
        const p2 = [ox + Math.cos(a + 0.22) * L * 0.85, r * 0.16, oz + Math.sin(a + 0.22) * L * 0.85]
        const p3 = [ox + Math.cos(a + 0.26) * L, 0, oz + Math.sin(a + 0.26) * L]
        drawStemTube(m, [p0, p1, p2, p3], {
          sides: ctx.sides(6), flat: 0.68, cap: 'point',
          radius: t => r * mix(0.42, 0.08, t) * (1 + 0.24 * Math.abs(Math.sin(t * 3 * Math.PI))),
          flexFn: () => 0, ph: 0,
          paint: (t, ang, p) => {
            const { col, ao } = organInk(ctx, m, mixc(BONE_DARK, BONE, 0.3 + 0.55 * (1 - t * 0.5)), p, t, 0.42 + 0.58 * (1 - t * 0.35), 10)
            m.skin(0.22, 0.6, 0.08).ink(col, ao).glow()
          },
        })
      }
    } else if (style === 'holdfast') {
      // Ribbed fleshy abyssal marine holdfast disc with radiating grip-lobes
      const rad = r * 1.9, ht = r * 0.65, lobes = rng.int(6, 9), seed = rng.range(0, 40)
      m.at(frame([ox, 0, oz], UP), 1).root([0, 0, 0], UP, false).bind(0, 0).flex(0)
      surface(m, ctx.k(22, 12), ctx.k(8, 5), (u, v) => {
        const a = u * TAU, phi = v * Math.PI * 0.5
        const grip = 1 + 0.26 * Math.cos(a * lobes + seed) * (1 - v) ** 0.7
        const rr = rad * Math.cos(phi) ** 0.74 * grip
        return [Math.cos(a) * rr, ht * Math.sin(phi) ** 1.15, Math.sin(a) * rr]
      }, {
        loop: true,
        paint: (u, v, p) => {
          const { col, ao } = organInk(ctx, m, mixc(pal.base, pal.stemAt(0.32), 0.35 + 0.55 * v), p, v, 0.45 + 0.55 * v, 9)
          m.flex(0).skin(0.35, 0.68, 0.14).ink(col, ao).glow()
        },
      })
      m.at()
    } else {
      // 'mound': Sculpted rocky seabed/rot-mound
      const rad = r * 2.2, ht = r * 0.85, seed = rng.range(0, 50)
      m.at(frame([ox, 0, oz], UP), 1).root([0, 0, 0], UP, false).bind(0, 0).flex(0)
      surface(m, ctx.k(20, 12), ctx.k(8, 5), (u, v) => {
        const a = u * TAU, phi = v * Math.PI * 0.5
        const crag = 1 + 0.2 * fbm(Math.cos(a) * 2.2 + seed, v * 2, Math.sin(a) * 2.2, 3)
        return [Math.cos(a) * rad * Math.cos(phi) ** 0.8 * crag, ht * Math.sin(phi) ** 0.9, Math.sin(a) * rad * Math.cos(phi) ** 0.8 * crag]
      }, {
        loop: true,
        paint: (u, v, p) => {
          const { col, ao } = organInk(ctx, m, mixc(CHITIN_DARK, pal.base, 0.45 + 0.35 * v), p, v, 0.45 + 0.55 * v, 10)
          m.flex(0).skin(0.18, 0.38, 0.06).ink(col, ao).glow()
        },
      })
      m.at()
    }
  }
}

/**
 * Draw a zero-tear stem/branch/rib tube in world space.
 * Per-ring `m.root(q, UP, false)` + `bind(flexFn(t), ph)` + `flex(amp, alongFn(t), flexPh)`.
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
    sides, section, flat, twist, cap, keepRoot: true, radius,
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
 * Draw a curved needle-sharp glossy porcelain fang anchored directly onto a host surface vertex `basePos`.
 * ZERO white-out glow on fangs — crisp glossy enamel specular highlights!
 */
function drawPorcelainFang(m, basePos, dir, length, radius, bendDir, bindFlex, ph, lit, glowCol, sides = 5) {
  const d = norm(dir)
  const b = bendDir ? norm(bendDir) : perp(d)
  const pts = [basePos]
  const segs = 4
  for (let i = 1; i <= segs; i++) {
    const t = i / segs
    pts.push(add(mad(basePos, d, t * length), mul(b, t * t * length * 0.36)))
  }
  drawStemTube(m, pts, {
    sides, cap: 'point',
    radius: t => radius * (1 - t) ** 0.72 * (1 + 0.1 * smooth(0, 0.25, t) * (1 - t)),
    flexFn: () => bindFlex, ph,
    paint: t => {
      const col = mixc(BONE_DARK, PORCELAIN, smooth(0, 0.38, t))
      m.skin(0.18, 0.96, 0.14).ink(col, 0.45 + 0.55 * t).glow()
    },
  })
}

/**
 * Draw a deeply veined, anatomical crimson pulsing heart-fruit anchored at `center` (stem-rooted for 0-tear!).
 * Deep dark-crimson ventricle tissue with vivid glowing coronary vein network!
 */
function drawHeartFruit(ctx, m, center, R, bindFlex, ph) {
  const { pal, lit } = ctx
  const nu = ctx.k(18, 12), nv = ctx.k(14, 8)
  m.at(frame(center, UP), R)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const taper = mix(0.36, 1.12, smooth(0, 0.66, v)) * (1 - 0.18 * smooth(0.82, 1, v))
    const biLobe = 1 + 0.2 * Math.cos(a * 2) * smooth(0.32, 0.88, v)
    const veinRidge = 1 + 0.068 * Math.sin(a * 8 + v * 6) * cp
    const rx = cp * taper * biLobe * veinRidge * 0.86
    const rz = cp * taper * (1 - 0.15 * Math.cos(a * 2) * smooth(0.32, 0.88, v)) * veinRidge * 0.72
    const y = sp * 1.18 - 0.14 * Math.cos(a * 2) * smooth(0.75, 1, v)
    return [Math.cos(a) * rx, y, Math.sin(a) * rz]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU
      const vein = Math.pow(0.5 + 0.5 * Math.sin(a * 8 + v * 6), 8)
      const flesh = mixc(HEART_DARK, mixc(HEART_RED, pal.discAt(0.55), 0.32), 0.35 + 0.55 * v)
      const { col, ao } = organInk(ctx, m, flesh, p, v, 0.45 + 0.55 * v, 10)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.62, 0.92, 0.16)
        .ink(col, ao)
        .glow(vein > 0.28 ? pal.glow2 : pal.glow, (0.14 + vein * 0.78) * lit)
    },
  })
  m.at()
}

/**
 * Draw an anglerfish bioluminescent esca decoy lantern fused directly onto `anchorPos` (zero floating!).
 * Crystal-clear outer glass bulb (0 outer glow washout!) framing a blazing filament core inside!
 */
function drawEscaLantern(ctx, m, anchorPos, hangDir, R, bindFlex, ph) {
  const { pal, lit } = ctx
  const d = norm(hangDir)
  const center = mad(anchorPos, d, R * 0.92)
  const topPole = mad(center, UP, R * 1.14)
  const botPole = mad(center, DOWN, R * 1.14)

  drawStemTube(m, [anchorPos, lerp(anchorPos, center, 0.45), center], {
    sides: ctx.sides(6), radius: t => R * mix(0.22, 0.44, t), flexFn: () => bindFlex, ph,
    paint: t => m.skin(0.38, 0.78, 0.15).ink(pal.stemAt(0.25 + t * 0.45), 0.55 + 0.45 * t).glow(),
  })

  // Blazing inner bioluminescent filament nucleus (focal glow!)
  const nu = ctx.k(12, 8), nv = ctx.k(8, 5)
  m.at(frame(center, UP), R * 0.54)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, phi = (v - 0.5) * Math.PI, cp = Math.cos(phi)
    const r = 1 + 0.16 * Math.sin(a * 5 + v * 6) * cp
    return [Math.cos(a) * cp * r, Math.sin(phi) * 1.18, Math.sin(a) * cp * r]
  }, {
    loop: true,
    paint: (u, v, p) => m.root(p, UP, false).bind(bindFlex, ph).flex(0)
      .skin(0.9, 0.98, 0.3).ink(pal.tip, 0.95).glow(pal.glow2, (0.85 + 0.15 * v) * lit),
  })

  // Crystal-clear outer esca glass bulb (0 broad glow!)
  m.at(frame(center, UP), R)
  m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, phi = (v - 0.5) * Math.PI, cp = Math.cos(phi)
    const teardrop = mix(0.88, 1.12, smooth(0, 0.55, v)) * (1 + 0.08 * Math.cos(a * 6) * cp)
    return [Math.cos(a) * cp * teardrop, Math.sin(phi) * 1.16, Math.sin(a) * cp * teardrop]
  }, {
    loop: true, glass: true,
    paint: (u, v, p) => m.root(p, UP, false).bind(bindFlex, ph).flex(0)
      .skin(0.97, 0.98, 0.42).ink(mixc(pal.base, pal.disc, 0.25), 0.78).glow(),
  })
  m.at()

  // Axial bridge locking poles directly to center
  drawStemTube(m, [topPole, center, botPole], {
    sides: 4, cap: 'round', radius: () => R * 0.12, flexFn: () => bindFlex, ph,
    paint: () => m.skin(0.85, 0.95, 0.3).ink(pal.tip, 0.9).glow(pal.glow2, 0.8 * lit),
  })

  // Delicate glowing-tipped lure whiskers sprouting from botPole
  const wCount = ctx.k(6, 4)
  for (let i = 0; i < wCount; i++) {
    const wa = (i / wCount) * TAU + 0.4
    const wLen = Math.min(R * (1.1 + 0.35 * (i % 2)), Math.max(R * 0.5, botPole[1] - 0.04))
    const p1 = add(botPole, [Math.cos(wa) * R * 0.45, -wLen * 0.45, Math.sin(wa) * R * 0.45])
    const p2 = add(botPole, [Math.cos(wa + 0.3) * R * 0.75, -wLen, Math.sin(wa + 0.3) * R * 0.75])
    drawStemTube(m, [botPole, lerp(botPole, p1, 0.5), p1, p2], {
      sides: 3, cap: 'point', radius: t => R * mix(0.075, 0.02, t),
      flexFn: () => bindFlex, ph, amp: R * 0.11, flexPh: ph + i * 0.14,
      alongFn: t => smooth(0.4, 1, t) ** 2,
      paint: t => m.skin(0.75, 0.9, 0.25).ink(pal.threadAt(t), 0.7 + 0.3 * t).glow(t > 0.55 ? pal.glow2 : null, smooth(0.55, 1, t) * 0.85 * lit),
    })
  }
}

// ============================================================================
// 1. RIBCAGE & SPINAL-COLUMN FLORA (`skeleton`)
// ============================================================================
function buildSkeleton(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.7, 1.4)
  const hTot = H * sLen
  const mode = spec.mode ?? 'ribcage'
  const boneTone = mixc(BONE, pal.tip, 0.14)
  const boneShade = mixc(BONE_DARK, pal.base, 0.28)
  const stemFlex = spec.stemFlex ?? 0.25

  /** Shared anatomical bone painter: aged ivory with dark crevice AO & fbm texture, ZERO white-out glow! */
  const paintBone = (t, a, p, aoMul = 1, discMask = 0) => {
    const base = mixc(boneShade, boneTone, 0.32 + 0.68 * (1 - discMask * 0.75))
    const { col, ao } = organInk(ctx, m, base, p, t, aoMul * (0.42 + 0.58 * (1 - discMask * 0.6)), 9)
    // ZERO glow on bone itself! Tiny focal marrow seam ONLY when discMask > 0.55!
    m.skin(0.2, 0.58, 0.07).ink(col, ao).glow(discMask > 0.55 ? pal.glow : null, smooth(0.55, 1, discMask) * 0.38 * lit)
  }

  /** Helper: build one articulated vertebral spine + curved flattened ribcage + spinous processes + sternum. */
  const drawRibCageColumn = (spinePts, vertCount, ribPairs, cageY0, cageY1, cageR, flex0, flex1, ph, {
    yaw = 0, ribSwept = 0, ribFlat = 0.44, spiralTwist = 0, drawSternum = true, openFront = false,
  } = {}) => {
    const N = spinePts.length - 1
    const baseR = H * 0.054
    const spineRadAt = t => {
      const seg = Math.abs(Math.sin(t * vertCount * Math.PI))
      const flare = 1 + 0.72 * smooth(0.16, 0, t)
      const condyle = 0.64 + 0.52 * Math.pow(seg, 0.52)
      return baseR * mix(1.06, 0.4, t) * flare * condyle
    }
    drawStemTube(m, spinePts, {
      sides: ctx.sides(10), cap: 'round', radius: spineRadAt,
      section: (a, t) => 1 + 0.28 * Math.pow(Math.max(0, -Math.sin(a)), 3) * (0.55 + 0.45 * Math.sin(t * vertCount * TAU)),
      flexFn: t => mix(flex0, flex1, t), ph,
      paint: (t, a, p) => {
        const disc = Math.pow(Math.abs(Math.cos(t * vertCount * Math.PI)), 10)
        paintBone(t, a, p, 0.55 + 0.45 * t, disc)
      },
    })

    const sternumPts = []
    const sternumFlexes = []
    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    for (let i = 0; i < ribPairs; i++) {
      const u = ribPairs > 1 ? i / (ribPairs - 1) : 0.5
      const tSpine = Math.round(mix(cageY0, cageY1, u) * N) / N
      const sp = spinePts[Math.round(tSpine * N)]
      const env = Math.sin(Math.PI * (0.14 + u * 0.76)) ** 0.58
      const rx = cageR * env * 1.08
      const rz = cageR * env * 1.36
      const droop = -H * (0.055 + ribSwept) * (1 - u * 0.45)
      const ribYaw = yaw + u * spiralTwist
      const rcy = Math.cos(ribYaw), rsy = Math.sin(ribYaw)
      const fwdDir = [rsy, 0, rcy]
      const rightDir = [rcy, 0, -rsy]
      const rFlex = mix(flex0, flex1, tSpine)
      const frontPt = add(sp, add(mul(fwdDir, rz), [0, droop, 0]))
      sternumPts.push(frontPt)
      sternumFlexes.push(rFlex)

      for (const side of [-1, 1]) {
        const ribPts = []
        const rSegs = ctx.k(11, 7)
        const maxAng = openFront ? Math.PI * 0.82 : Math.PI
        for (let k = 0; k <= rSegs; k++) {
          const s = k / rSegs
          const ang = s * maxAng
          const lat = side * Math.sin(ang) * rx
          const fwd = (1 - Math.cos(ang)) * 0.5 * rz
          const py = sp[1] + droop * Math.sin(s * Math.PI * 0.55) - Math.sin(ang) * H * 0.032
          const px = sp[0] + rightDir[0] * lat + fwdDir[0] * fwd
          const pz = sp[2] + rightDir[2] * lat + fwdDir[2] * fwd
          ribPts.push([px, py, pz])
        }
        drawStemTube(m, ribPts, {
          sides: ctx.sides(7), flat: ribFlat, cap: openFront ? 'point' : 'round',
          radius: s => H * 0.025 * (0.72 + 0.45 * Math.sin(s * Math.PI)) * (0.72 + 0.28 * env),
          flexFn: () => rFlex, ph,
          paint: (s, ang, p) => paintBone(s, ang, p, 0.48 + 0.52 * Math.sin(s * Math.PI), 0),
        })
      }

      // Sculpted dorsal spinous bone process spur projecting backward from each vertebra
      const spR = spineRadAt(tSpine)
      const backDir = [-fwdDir[0], 0, -fwdDir[2]]
      const spurSkin = mad(sp, backDir, spR * 0.92)
      const spurEnd = add(mad(sp, backDir, H * (0.1 + 0.06 * env)), [0, -H * 0.03, 0])
      drawStemTube(m, [sp, spurSkin, lerp(spurSkin, spurEnd, 0.5), spurEnd], {
        sides: 5, flat: 0.48, cap: 'point',
        radius: s => H * 0.02 * (1 - s * 0.78),
        flexFn: () => rFlex, ph,
        paint: (s, ang, p) => paintBone(s, ang, p, 0.5 + 0.5 * s, 0),
      })
    }

    if (drawSternum && !openFront && sternumPts.length >= 2) {
      drawStemTube(m, sternumPts, {
        sides: ctx.sides(7), flat: 0.52, cap: 'round',
        radius: s => H * 0.026 * (0.65 + 0.5 * Math.sin(s * Math.PI)),
        flexFn: s => mix(sternumFlexes[0], sternumFlexes[sternumFlexes.length - 1], s), ph,
        paint: (s, ang, p) => paintBone(s, ang, p, 0.55 + 0.45 * Math.sin(s * Math.PI), 0),
      })
    }
    return { spineRadAt, sternumPts, fwdDir: [sy, 0, cy] }
  }

  if (mode === 'ribcage') {
    const plan = ctx.once('plan', r => r.weighted({ thoracic: 1.1, hunched: 1.1, twin: 1.0, spiral: 1.0 }))
    const yaw = rng.range(0, TAU)
    const cy = Math.cos(yaw), sy = Math.sin(yaw)

    if (plan === 'thoracic') {
      // Plan 1: Asymmetric curved S-spine thoracic ribcage leaning dramatically on splayed bone-claw roots!
      abyssalAnchor(ctx, m, H, H * 0.12, 'boneclaw')
      const N = ctx.k(20, 12)
      const archBack = H * rng.range(0.18, 0.28)
      const leanFwd = H * rng.range(0.14, 0.24)
      const sideLean = H * rng.range(-0.14, 0.14)
      const spinePts = []
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const fz = -Math.sin(t * Math.PI) * archBack + smooth(0.5, 1, t) * leanFwd
        const fx = sideLean * t * t + Math.sin(t * Math.PI * 1.5) * H * 0.035
        spinePts.push([fx * cy + fz * sy, t * hTot * 0.96, -fx * sy + fz * cy])
      }
      const cageR = H * 0.26 * tipS
      const { spineRadAt, sternumPts, fwdDir } = drawRibCageColumn(spinePts, spec.vertebrae ?? 11, spec.ribPairs ?? 7, 0.26, 0.84, cageR, 0, stemFlex, 0, { yaw })
      const tMid = 0.55
      const { p: spMid } = evalPath(spinePts, tMid)
      const heartCenter = add(mad(spMid, fwdDir, cageR * 0.58), [0, -H * 0.02, 0])
      const heartR = cageR * 0.46
      const heartFlex = tMid * stemFlex
      drawHeartFruit(ctx, m, heartCenter, heartR, heartFlex, 0)
      const tHi = Math.round(0.76 * N) / N, tLo = Math.round(0.34 * N) / N
      const spHi = spinePts[Math.round(tHi * N)], spLo = spinePts[Math.round(tLo * N)]
      const sternMid = sternumPts[Math.floor(sternumPts.length * 0.5)]
      for (const v of [
        { pts: [spHi, mad(spHi, fwdDir, spineRadAt(tHi)), add(heartCenter, [0, heartR * 1.02, 0]), add(heartCenter, [0, heartR * 0.5, 0])], f0: tHi * stemFlex, f1: heartFlex, r: H * 0.022 },
        { pts: [spLo, mad(spLo, fwdDir, spineRadAt(tLo)), add(heartCenter, [0, -heartR * 1.02, 0]), add(heartCenter, [0, -heartR * 0.5, 0])], f0: tLo * stemFlex, f1: heartFlex, r: H * 0.018 },
        { pts: [sternMid, mad(heartCenter, fwdDir, heartR * 0.65), heartCenter], f0: heartFlex, f1: heartFlex, r: H * 0.014 },
      ]) {
        drawStemTube(m, v.pts, {
          sides: ctx.sides(6), cap: 'round', radius: () => v.r, flexFn: s => mix(v.f0, v.f1, s), ph: 0,
          paint: s => m.skin(0.55, 0.85, 0.14).ink(mixc(HEART_DARK, HEART_RED, 0.4 + 0.5 * s), 0.55 + 0.45 * s).glow(pal.glow2, (0.25 + 0.45 * s) * lit),
        })
      }
    } else if (plan === 'hunched') {
      // Plan 2: Predatory hunched-over thoracic arch bowing sharply forward, ribs splayed like an open claw-cage!
      abyssalAnchor(ctx, m, H, H * 0.13, 'boneclaw')
      const N = ctx.k(20, 12)
      const spinePts = []
      const reach = H * rng.range(0.36, 0.48)
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const fz = -Math.sin(t * Math.PI * 0.6) * H * 0.14 + Math.pow(t, 1.55) * reach
        const y = Math.sin(t * Math.PI * 0.64) * hTot * 0.88
        spinePts.push([fz * sy, y, fz * cy])
      }
      const cageR = H * 0.27 * tipS
      const { spineRadAt, fwdDir } = drawRibCageColumn(spinePts, 10, 6, 0.28, 0.86, cageR, 0, stemFlex, 0, { yaw, ribSwept: 0.08, openFront: true })
      const tMid = 0.62
      const spMid = spinePts[Math.round(tMid * N)]
      const heartCenter = add(mad(spMid, fwdDir, cageR * 0.45), [0, -H * 0.16, 0])
      const heartR = cageR * 0.48
      drawHeartFruit(ctx, m, heartCenter, heartR, tMid * stemFlex, 0)
      for (const fOff of [0.5, 0.74]) {
        const idx = Math.round(fOff * N), sp = spinePts[idx]
        drawStemTube(m, [sp, mad(sp, fwdDir, spineRadAt(idx / N)), add(heartCenter, [0, heartR * 0.9, 0]), heartCenter], {
          sides: 6, cap: 'round', radius: () => H * 0.02, flexFn: s => mix((idx / N) * stemFlex, tMid * stemFlex, s), ph: 0,
          paint: s => m.skin(0.55, 0.85, 0.14).ink(mixc(HEART_DARK, HEART_RED, 0.4 + 0.5 * s), 0.55 + 0.45 * s).glow(pal.glow2, (0.25 + 0.45 * s) * lit),
        })
      }
    } else if (plan === 'twin') {
      // Plan 3: Twin interlocking opposing vertebral spines embracing ONE colossal central pulsing heart!
      const sep = H * 0.28
      const fA = [-sy * sep, 0, -cy * sep], fB = [sy * sep, 0, cy * sep]
      abyssalAnchor(ctx, m, H, H * 0.1, 'boneclaw', [fA, fB])
      const N = ctx.k(18, 12)
      const cageR = H * 0.21 * tipS
      const heartCenter = [0, hTot * 0.52, 0]
      const heartR = H * 0.15 * tipS
      drawHeartFruit(ctx, m, heartCenter, heartR, stemFlex * 0.55, 0)
      for (let s = 0; s < 2; s++) {
        const sgn = s === 0 ? -1 : 1
        const spinePts = []
        for (let i = 0; i <= N; i++) {
          const t = i / N
          const rad = sep * (1 - 0.55 * Math.sin(t * Math.PI * 0.85))
          spinePts.push([sy * sgn * rad, t * hTot * 0.92, cy * sgn * rad])
        }
        drawRibCageColumn(spinePts, 9, 5, 0.26, 0.8, cageR, 0, stemFlex, 0, { yaw: yaw + (s === 0 ? 0 : Math.PI), openFront: true })
        const idx = Math.round(0.56 * N), sp = spinePts[idx]
        drawStemTube(m, [sp, lerp(sp, heartCenter, 0.5), heartCenter], {
          sides: 5, cap: 'round', radius: () => H * 0.019, flexFn: u => mix((idx / N) * stemFlex, stemFlex * 0.55, u), ph: 0,
          paint: u => m.skin(0.55, 0.85, 0.14).ink(mixc(HEART_DARK, HEART_RED, 0.4 + 0.5 * u), 0.55 + 0.45 * u).glow(pal.glow2, (0.25 + 0.45 * u) * lit),
        })
      }
    } else {
      // Plan 4: Twisted spiral helical ossuary column with flaring wing-ribs & twin staggered heart-fruits!
      abyssalAnchor(ctx, m, H, H * 0.12, 'boneclaw')
      const N = ctx.k(22, 14)
      const spinePts = []
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const a = yaw + t * TAU * 0.85
        const sw = H * 0.095 * Math.sin(t * Math.PI)
        spinePts.push([Math.cos(a) * sw, t * hTot * 0.98, Math.sin(a) * sw])
      }
      const cageR = H * 0.25 * tipS
      drawRibCageColumn(spinePts, 12, 8, 0.22, 0.88, cageR, 0, stemFlex, 0, { yaw, spiralTwist: TAU * 0.72, drawSternum: false, openFront: true })
      for (const frac of [0.42, 0.7]) {
        const idx = Math.round(frac * N), sp = spinePts[idx]
        const ha = yaw + frac * TAU * 0.72
        const hc = add(sp, [Math.sin(ha) * cageR * 0.46, 0, Math.cos(ha) * cageR * 0.46])
        const hR = cageR * (frac < 0.5 ? 0.48 : 0.38)
        drawHeartFruit(ctx, m, hc, hR, frac * stemFlex, 0)
        drawStemTube(m, [sp, lerp(sp, hc, 0.5), hc], {
          sides: 5, cap: 'round', radius: () => H * 0.018, flexFn: () => frac * stemFlex, ph: 0,
          paint: s => m.skin(0.55, 0.85, 0.14).ink(HEART_RED, 0.65).glow(pal.glow2, (0.3 + 0.45 * s) * lit),
        })
      }
    }
  } else if (mode === 'spinecane') {
    const plan = ctx.once('plan', r => r.weighted({ grove: 1, arch: 1, forked: 1 }))
    const canes = plan === 'forked' ? 3 : (spec.canes ?? 4)
    const origins = []
    for (let c = 0; c < canes; c++) {
      const ca = c * GOLDEN + rng.range(-0.22, 0.22)
      const cr = c === 0 ? 0 : H * rng.range(0.09, 0.2)
      const ox = Math.cos(ca) * cr, oz = Math.sin(ca) * cr
      origins.push([ox, 0, oz])
      const cH = hTot * (c === 0 ? 0.98 : rng.range(0.58, 0.86))
      const segs = spec.vertebrae ?? 10
      const N = ctx.k(24, 16)
      const ph = c * 0.19
      const bow = plan === 'arch' ? rng.range(0.24, 0.38) : rng.range(0.06, 0.18)
      const swayX = Math.cos(ca) * H * bow, swayZ = Math.sin(ca) * H * bow
      const pts = []
      for (let i = 0; i <= N; i++) {
        const t = i / N
        pts.push([ox + swayX * t * t + Math.sin(t * 5 + c) * H * 0.024, t * cH, oz + swayZ * t * t + Math.cos(t * 4 + c) * H * 0.024])
      }
      const r0 = H * (c === 0 ? 0.044 : 0.032)
      const radAt = t => r0 * mix(1.15, 0.44, t) * (0.56 + 0.62 * Math.pow(Math.abs(Math.sin(t * segs * Math.PI)), 0.45))
      drawStemTube(m, pts, {
        sides: ctx.sides(9), cap: 'round', radius: radAt, flexFn: t => t * stemFlex, ph,
        paint: (t, a, p) => {
          const marrow = Math.pow(Math.abs(Math.cos(t * segs * Math.PI)), 10)
          paintBone(t, a, p, 0.55 + 0.45 * t, marrow)
        },
      })
      const spurNodes = Math.min(segs - 1, ctx.k(7, 4))
      for (let k = 1; k <= spurNodes; k++) {
        const idx = Math.min(N - 1, Math.max(2, Math.round(mix(0.24, 0.9, k / spurNodes) * N)))
        const t = idx / N, q = pts[idx], skinR = radAt(t), aNode = ca + k * 0.85, nFlex = t * stemFlex
        for (const sgn of [-1, 1]) {
          const horiz = [Math.cos(aNode) * sgn, 0, Math.sin(aNode) * sgn]
          const dir = norm([horiz[0], 0.45 + 0.25 * t, horiz[2]])
          const skinPt = mad(q, horiz, skinR * 0.92)
          const sLen2 = H * mix(0.11, 0.19, t) * tipS
          const mid = add(mad(skinPt, dir, sLen2 * 0.5), [0, H * 0.015, 0])
          const end = mad(skinPt, dir, sLen2)
          drawStemTube(m, [q, skinPt, mid, end], {
            sides: 4, cap: 'point', radius: s => H * 0.013 * (1 - s * 0.78),
            flexFn: () => nFlex, ph, amp: H * 0.012, flexPh: ph + k * 0.12, alongFn: s => smooth(0.45, 1, s) ** 2,
            paint: (s, a, p) => paintBone(s, a, p, 0.6 + 0.4 * s, 0),
          })
        }
      }
      if (plan === 'forked' && c === 0) {
        const fIdx = Math.round(N * 0.58), fPt = pts[fIdx], fFl = (fIdx / N) * stemFlex
        for (const sa of [ca + 1.4, ca - 1.4]) {
          const bEnd = add(fPt, [Math.cos(sa) * H * 0.26, H * 0.34, Math.sin(sa) * H * 0.26])
          const bMid = lerp(fPt, bEnd, 0.5); bMid[1] -= H * 0.04
          drawStemTube(m, [fPt, bMid, bEnd], {
            sides: 7, cap: 'round', radius: s => H * 0.026 * mix(1, 0.5, s) * (0.65 + 0.45 * Math.abs(Math.sin(s * 5 * Math.PI))),
            flexFn: s => mix(fFl, stemFlex, s), ph,
            paint: (s, a, p) => paintBone(s, a, p, 0.6 + 0.4 * s, Math.pow(Math.abs(Math.cos(s * 5 * Math.PI)), 10)),
          })
        }
      }
      const top = pts[N], nRays = ctx.k(6, 4)
      for (let r = 0; r < nRays; r++) {
        const ra = (r / nRays) * TAU + c, rLen = H * 0.14 * tipS
        const end = add(top, [Math.cos(ra) * rLen * 0.75, rLen * 0.85, Math.sin(ra) * rLen * 0.75])
        drawStemTube(m, [top, lerp(top, end, 0.35), lerp(top, end, 0.68), end], {
          sides: 3, cap: 'point', radius: s => H * mix(0.008, 0.0025, s),
          flexFn: () => stemFlex, ph, amp: H * 0.018, flexPh: ph + r * 0.15, alongFn: s => smooth(0.4, 1, s) ** 2,
          paint: s => m.skin(0.75, 0.92, 0.25).ink(pal.threadAt(s), 0.7 + 0.3 * s).glow(s > 0.55 ? pal.glow : null, smooth(0.55, 1, s) * 0.85 * lit),
        })
      }
    }
    abyssalAnchor(ctx, m, H, H * 0.1, 'boneclaw', origins.slice(0, 3))
  } else if (mode === 'marrowarch') {
    const plan = ctx.once('plan', r => r.weighted({ portal: 1, tripod: 1, cantilever: 1 }))
    const yaw = rng.range(0, TAU)
    if (plan === 'tripod') {
      const span = H * 0.34, archH = hTot * 0.86, apex = [0, archH, 0]
      const feet = Array.from({ length: 3 }, (_, i) => [Math.cos(yaw + (i / 3) * TAU) * span, 0, Math.sin(yaw + (i / 3) * TAU) * span])
      abyssalAnchor(ctx, m, H, H * 0.095, 'boneclaw', feet)
      for (let i = 0; i < 3; i++) {
        const f = feet[i], N = ctx.k(16, 10)
        const pts = Array.from({ length: N + 1 }, (_, j) => {
          const t = j / N, p = lerp(f, apex, t)
          return [p[0] * (1 + 0.25 * Math.sin(t * Math.PI)), Math.pow(t, 0.78) * archH, p[2] * (1 + 0.25 * Math.sin(t * Math.PI))]
        })
        pts[N] = apex
        drawStemTube(m, pts, {
          sides: ctx.sides(8), cap: 'round',
          radius: t => H * 0.04 * (0.76 + 0.3 * Math.abs(Math.sin(t * 9 * Math.PI))) * (1 + 0.55 * smooth(0.16, 0, t)),
          flexFn: t => t * stemFlex, ph: 0,
          paint: (t, a, p) => paintBone(t, a, p, 0.5 + 0.5 * t, Math.pow(Math.abs(Math.cos(t * 9 * Math.PI)), 10)),
        })
      }
      const sacCenter = [0, archH - H * 0.24, 0], sacR = H * 0.12 * tipS
      drawStemTube(m, [apex, lerp(apex, sacCenter, 0.5), sacCenter], {
        sides: 5, cap: 'round', radius: () => H * 0.017, flexFn: () => stemFlex, ph: 0,
        paint: s => m.skin(0.6, 0.88, 0.15).ink(HEART_RED, 0.75).glow(pal.glow2, (0.3 + 0.45 * s) * lit),
      })
      drawHeartFruit(ctx, m, sacCenter, sacR, stemFlex, 0)
    } else if (plan === 'cantilever') {
      abyssalAnchor(ctx, m, H, H * 0.13, 'boneclaw')
      const N = ctx.k(20, 12), reach = H * 0.44, archH = hTot * 0.88
      const pts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N
        return [Math.cos(yaw) * reach * (t ** 1.2), Math.sin(t * Math.PI * 0.65) * archH, Math.sin(yaw) * reach * (t ** 1.2)]
      })
      drawStemTube(m, pts, {
        sides: ctx.sides(10), cap: 'round',
        radius: t => H * mix(0.068, 0.022, t) * (0.76 + 0.28 * Math.abs(Math.sin(t * 12 * Math.PI))),
        flexFn: t => t * stemFlex, ph: 0,
        paint: (t, a, p) => paintBone(t, a, p, 0.5 + 0.5 * t, Math.pow(Math.abs(Math.cos(t * 12 * Math.PI)), 10)),
      })
      for (let i = 2; i < N - 1; i += 2) {
        const q = pts[i], t = i / N, out = norm([-Math.cos(yaw) * 0.3, 0.92, -Math.sin(yaw) * 0.3])
        const tip = mad(q, out, H * mix(0.18, 0.08, t) * tipS)
        drawStemTube(m, [q, lerp(q, tip, 0.5), tip], {
          sides: 4, flat: 0.5, cap: 'point', radius: s => H * 0.016 * (1 - s * 0.75), flexFn: () => t * stemFlex, ph: 0,
          paint: (s, a, p) => paintBone(s, a, p, 0.6 + 0.4 * s, 0),
        })
      }
      const end = pts[N], sacCenter = add(end, [0, -H * 0.2, 0])
      drawStemTube(m, [end, lerp(end, sacCenter, 0.5), sacCenter], {
        sides: 5, cap: 'round', radius: () => H * 0.015, flexFn: () => stemFlex, ph: 0,
        paint: s => m.skin(0.6, 0.88, 0.15).ink(HEART_RED, 0.75).glow(pal.glow2, (0.3 + 0.45 * s) * lit),
      })
      drawHeartFruit(ctx, m, sacCenter, H * 0.11 * tipS, stemFlex, 0)
    } else {
      const span = H * 0.36 * rng.range(0.88, 1.15), archH = hTot * 0.88
      const cx = Math.cos(yaw), sz = Math.sin(yaw)
      abyssalAnchor(ctx, m, H, H * 0.11, 'boneclaw', [[-cx * span, 0, -sz * span], [cx * span, 0, sz * span]])
      const N = ctx.k(24, 14)
      const archPts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N, ang = t * Math.PI, r = -Math.cos(ang) * span, z = Math.sin(ang * 2) * H * 0.08
        return [cx * r - sz * z, Math.pow(Math.sin(ang), 0.82) * archH, sz * r + cx * z]
      })
      const archFlex = t => Math.sin(t * Math.PI) * stemFlex
      const archRadAt = t => H * 0.044 * (0.76 + 0.28 * Math.abs(Math.sin(t * 14 * Math.PI))) * (1 + 0.5 * Math.exp(-((t - 0.5) ** 2) * 30)) * (1 + 0.6 * (smooth(0.14, 0, t) + smooth(0.86, 1, t)))
      drawStemTube(m, archPts, {
        sides: ctx.sides(10), cap: 'round', radius: archRadAt, flexFn: archFlex, ph: 0,
        paint: (t, a, p) => paintBone(t, a, p, 0.5 + 0.5 * Math.sin(t * Math.PI), Math.pow(Math.abs(Math.cos(t * 14 * Math.PI)), 10)),
      })
      const nTines = ctx.k(11, 7)
      for (let i = 0; i < nTines; i++) {
        const idx = Math.round(mix(0.14, 0.86, i / (nTines - 1)) * N), t = idx / N, q = archPts[idx]
        const out = norm([q[0], q[1] * 0.7 + H * 0.25, q[2]]), skinPt = mad(q, out, archRadAt(t) * 0.9)
        const tip = mad(skinPt, out, H * (0.14 + 0.14 * Math.sin(t * Math.PI)) * tipS)
        drawStemTube(m, [q, skinPt, lerp(skinPt, tip, 0.5), tip], {
          sides: 5, flat: 0.52, cap: 'point', radius: s => H * 0.018 * (1 - s * 0.75), flexFn: () => archFlex(t), ph: 0,
          paint: (s, a, p) => paintBone(s, a, p, 0.6 + 0.4 * s, 0),
        })
      }
      const midIdx = Math.round(N * 0.5), apex = archPts[midIdx], sacCenter = add(apex, [0, -H * 0.22, 0]), sacR = H * 0.115 * tipS
      for (const sx of [-1, 1]) {
        const aIdx = clamp(midIdx + sx * 2, 1, N - 1), aT = aIdx / N, aPt = archPts[aIdx]
        const aSkin = add(aPt, [0, -archRadAt(aT) * 0.88, 0]), sSkin = add(sacCenter, [sx * cx * sacR * 0.35, sacR * 1.0, sx * sz * sacR * 0.35])
        drawStemTube(m, [aPt, aSkin, lerp(aSkin, sSkin, 0.5), sSkin, add(sacCenter, [0, sacR * 0.45, 0])], {
          sides: 5, cap: 'round', radius: () => H * 0.015, flexFn: s => mix(archFlex(aT), stemFlex, s), ph: 0,
          paint: s => m.skin(0.62, 0.88, 0.15).ink(HEART_RED, 0.7).glow(pal.glow2, (0.3 + 0.45 * s) * lit),
        })
      }
      drawHeartFruit(ctx, m, sacCenter, sacR, stemFlex, 0)
    }
  } else {
    // 'skullcup': 3 plans (goblet, twin, altar)
    const plan = ctx.once('plan', r => r.weighted({ goblet: 1, twin: 1, altar: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.12, 'boneclaw')

    const drawSkullGoblet = (top, dir, cupR, cupH, fl, ph, stalks) => {
      const f = frame(top, dir)
      const nu = ctx.k(24, 14), nv = ctx.k(12, 8)
      m.at(f, 1).root([0, 0, 0], UP, false).bind(fl, ph).flex(0)
      surface(m, nu, nv, (u, v) => {
        const a = u * TAU, rim = Math.sin(v * Math.PI * 0.86)
        const rBase = mix(cupR * 0.15, cupR, Math.pow(v, 0.62))
        const brow = 1 + 0.16 * Math.cos(a * 2) * smooth(0.3, 0.9, v) + 0.08 * Math.cos(a * 5) * smooth(0.55, 1, v)
        const scallop = Math.cos(a * 6) * cupH * 0.09 * smooth(0.68, 1, v)
        return [Math.cos(a) * rBase * brow, v * cupH + scallop - (1 - rim) * cupH * 0.06, Math.sin(a) * rBase * brow * 0.9]
      }, {
        loop: true, thin: true,
        paint: (u, v, p) => {
          const a = u * TAU
          const suture = Math.pow(Math.abs(Math.sin(a * 3 + Math.sin(v * 14) * 0.45)), 18)
          const { col, ao } = organInk(ctx, m, mixc(boneShade, boneTone, 0.35 + 0.65 * v), p, v, 0.42 + 0.58 * v, 9)
          m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.22, 0.68, 0.1).ink(col, ao).glow(suture > 0.25 ? pal.glow2 : null, suture * 0.78 * lit)
        },
      })
      surface(m, ctx.k(14, 10), ctx.k(6, 4), (u, v) => {
        const a = u * TAU, r = v * cupR * 0.72
        const y = mix(0, cupH * 0.44, Math.pow(v, 0.45)) + Math.sin(v * Math.PI) * cupH * 0.08
        return [Math.cos(a) * r, y, Math.sin(a) * r * 0.88]
      }, {
        loop: true, glass: true,
        paint: (u, v, p) => m.root(p, UP, false).bind(fl, ph).flex(0).skin(0.94, 0.98, 0.35).ink(pal.discAt(0.3 + v * 0.4), 0.78).glow(pal.glow, (0.35 + 0.35 * (1 - v)) * lit),
      })
      m.at()

      for (let i = 0; i < stalks; i++) {
        const sa = i * GOLDEN, sr = cupR * 0.22 * Math.sqrt((i + 0.5) / stalks)
        const midL = [Math.cos(sa) * sr, cupH * 0.48, Math.sin(sa) * sr]
        const tipL = [Math.cos(sa) * (sr + cupR * 0.36), cupH * rng.range(0.95, 1.38), Math.sin(sa) * (sr + cupR * 0.36)]
        const toW = q => add(f.o, add(mul(f.x, q[0]), add(mul(f.y, q[1]), mul(f.z, q[2]))))
        drawStemTube(m, [top, toW(midL), toW(tipL)], {
          sides: 4, cap: 'round',
          radius: t => H * mix(0.014, 0.008, t) * (1 + 1.65 * smooth(0.84, 1, t)),
          flexFn: () => fl, ph, amp: H * 0.016, flexPh: ph + i * 0.17, alongFn: t => smooth(0.5, 1, t) ** 2,
          paint: t => m.skin(0.65, 0.92, 0.22).ink(mixc(pal.throat, pal.tip, t), 0.55 + 0.45 * t).glow(t > 0.65 ? pal.glow2 : null, smooth(0.65, 1, t) * 0.88 * lit),
        })
      }
    }

    const yaw = rng.range(0, TAU)
    if (plan === 'altar') {
      drawSkullGoblet([0, H * 0.08, 0], UP, H * 0.35 * tipS, H * 0.42 * tipS, 0.08, 0, ctx.k(9, 6))
    } else if (plan === 'twin') {
      const sPts = Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [Math.cos(yaw) * H * 0.05 * t, t * hTot * 0.52, Math.sin(yaw) * H * 0.05 * t] })
      drawStemTube(m, sPts, {
        sides: ctx.sides(9), cap: 'round',
        radius: t => H * 0.05 * (1 + 0.5 * smooth(0.2, 0, t)) * (0.75 + 0.3 * Math.abs(Math.sin(t * 7 * Math.PI))),
        flexFn: t => t * stemFlex, ph: 0,
        paint: (t, a, p) => paintBone(t, a, p, 0.55 + 0.45 * t, Math.pow(Math.abs(Math.cos(t * 7 * Math.PI)), 10)),
      })
      drawSkullGoblet(sPts[11], outDir3(yaw, 0.14), H * 0.26 * tipS, H * 0.32 * tipS, stemFlex, 0, ctx.k(6, 4))
      const fork = sPts[6], sideEnd = add(fork, [Math.cos(yaw + 2.4) * H * 0.24, H * 0.2, Math.sin(yaw + 2.4) * H * 0.24])
      drawStemTube(m, [fork, lerp(fork, sideEnd, 0.5), sideEnd], {
        sides: 7, cap: 'round', radius: t => H * 0.032 * (0.76 + 0.26 * Math.abs(Math.sin(t * 4 * Math.PI))),
        flexFn: t => mix(0.55 * stemFlex, stemFlex, t), ph: 0,
        paint: (t, a, p) => paintBone(t, a, p, 0.6 + 0.4 * t, 0),
      })
      drawSkullGoblet(sideEnd, outDir3(yaw + 2.4, 0.34), H * 0.18 * tipS, H * 0.22 * tipS, stemFlex, 0.2, 4)
    } else {
      const N = ctx.k(16, 10), stalkH = hTot * 0.56
      const stalkPts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N
        return [Math.sin(t * 3.8 + yaw) * H * 0.06 * t, t * stalkH, Math.cos(t * 3.1 + yaw) * H * 0.05 * t]
      })
      drawStemTube(m, stalkPts, {
        sides: ctx.sides(10), cap: 'round',
        radius: t => H * 0.052 * (1 + 0.55 * smooth(0.18, 0, t) + 0.4 * smooth(0.8, 1, t)) * (0.75 + 0.3 * Math.abs(Math.sin(t * 8 * Math.PI))),
        flexFn: t => t * stemFlex, ph: 0,
        paint: (t, a, p) => paintBone(t, a, p, 0.52 + 0.48 * t, Math.pow(Math.abs(Math.cos(t * 8 * Math.PI)), 10)),
      })
      drawSkullGoblet(stalkPts[N], UP, H * 0.28 * tipS, H * 0.34 * tipS, stemFlex, 0, ctx.k(7, 5))
    }
  }
}

// ============================================================================
// 2. COMB-JELLY (CTENOPHORE) RAINBOW-CILIA FLORA (`ctenophore`)
// HERO GLASS FIX: soft=0.98, glow=0 on broad glass dome -> crystal-clear dark-edged
// glass refraction with razor-sharp vivid narrow rainbow comb-plate rows!
// ============================================================================
function drawRainbowCombRow(ctx, m, sampleFn, rowIdx, nPaddles, pLen, pWidth, bindFlex, ph, seedShift = 0, isDrift = false) {
  const { lit } = ctx
  const paddleAmp = isDrift ? 0 : pLen * 0.1
  for (let k = 0; k < nPaddles; k++) {
    const s = mix(0.1, 0.9, k / Math.max(1, nPaddles - 1))
    const { p, n, tang } = sampleFn(s)
    const rainCol = rainbowRGB(rowIdx / 8 + s * 0.78 + seedShift)
    const pf = frame(p, norm(add(mul(n, 0.82), mul(tang, 0.57))))
    const env = Math.sin(Math.PI * clamp(s * 0.94 + 0.03)) ** 0.45
    const L = pLen * (0.65 + 0.45 * env)
    const W = pWidth * (0.62 + 0.35 * env)
    m.at(pf, 1)
    m.root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
    surface(m, 2, 3, (u, v) => {
      const q = (u - 0.5) * 2
      const flare = mix(0.42, 1.0, Math.pow(v, 0.55)) * (1 - 0.18 * v * v)
      return [q * W * 0.5 * flare, v * L, -v * v * L * 0.22 + (1 - q * q) * W * 0.08 * v]
    }, {
      thin: true,
      paint: (u, v, pt) => {
        const tipG = smooth(0.42, 1, v)
        const c = mixc(scaleC(rainCol, 0.55), rainCol, 0.35 + 0.65 * v)
        const al = paddleAmp > 0 ? smooth(0.45, 1, v) ** 2 : 0
        m.root(pt, UP, false)
          .bind(bindFlex, ph)
          .flex(paddleAmp, al, ph + rowIdx * 0.125 + s * 0.35)
          .skin(0.68, 0.96, 0.92)
          .ink(c, 0.55 + 0.45 * v)
          .glow(tipG > 0.08 ? rainCol : null, tipG * 0.65 * lit)
      },
    })
  }
  m.at()
}

/** Draw one crystal-clear comb-jelly bell/lobe with dark-edged glass refraction, visible inner pharynx, & 8 rainbow cilia rows! */
function drawCtenophoreBody(ctx, m, center, rx, ry, rz, bindFlex, ph, opts = {}) {
  const { pal, lit } = ctx
  const nu = ctx.detail > 0.4 ? 24 : 16
  const nv = ctx.k(14, 10)
  const bellOpen = opts.openBottom ?? 0.22
  const lobeFlare = opts.lobeFlare ?? 0.2
  const paddleCount = ctx.k(opts.paddles ?? 12, 8)
  const seedShift = opts.seedShift ?? 0
  const isDrift = !!opts.isDrift
  const spindle = opts.spindle ?? 1.0

  const evalLobe = (u, v) => {
    const a = u * TAU
    const phi = mix(-Math.PI * (0.48 - bellOpen * 0.28), Math.PI * 0.49, v)
    const cp = Math.cos(phi) ** spindle, sp = Math.sin(phi)
    const rib = 1 + 0.085 * Math.cos(a * 8) * cp
    const oral = 1 + lobeFlare * Math.cos(a * 2) * smooth(0.45, 0, v)
    return [
      center[0] + Math.cos(a) * cp * rx * rib * oral,
      center[1] + sp * ry,
      center[2] + Math.sin(a) * cp * rz * rib * oral,
    ]
  }

  // 1. CRYSTAL-CLEAR outer glass lobe: soft=0.98, ZERO broad glow -> crisp dark-edged deep-sea glass refraction!
  m.at()
  m.root(center, UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, evalLobe, {
    loop: true, glass: true,
    paint: (u, v, p) => {
      const track = Math.pow(Math.max(0, Math.cos(u * TAU * 8)), 16)
      const col = mixc(scaleC(pal.base, 0.72), pal.discAt(0.35 + v * 0.4), 0.35 + track * 0.45)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.98, 0.98, 0.48)
        .ink(col, 0.72 + 0.28 * v)
        .glow(track > 0.55 ? rainbowRGB(u + v * 0.5 + seedShift) : null, smooth(0.55, 1, track) * 0.28 * lit)
    },
  })

  // 2. Sculpted dark-velvet inner pharynx / statocyst organ + glowing focal jewel visible cleanly through the glass!
  const coreTop = evalLobe(0, 1), coreBot = evalLobe(0, 0)
  const botMid = [center[0], mix(center[1], coreBot[1], 0.55), center[2]]
  drawStemTube(m, [coreTop, center, botMid], {
    sides: ctx.sides(8), cap: 'round',
    radius: t => Math.min(rx, rz) * (0.14 + 0.24 * Math.sin(t * Math.PI)),
    flexFn: () => bindFlex, ph,
    paint: t => {
      const jewel = Math.exp(-((t - 0.5) ** 2) * 18)
      m.skin(0.55, 0.9, 0.28)
        .ink(mixc(pal.throat, pal.discAt(0.65), 0.35 + 0.55 * jewel), 0.5 + 0.5 * jewel)
        .glow(jewel > 0.25 ? pal.glow2 : null, jewel * 0.72 * lit)
    },
  })

  // 4 thin dark-iridescent radial canal struts bridging core directly to exact meridian wall vertices
  const vMidGrid = Math.round(0.55 * nv) / nv
  for (let c = 0; c < 4; c++) {
    const wallPt = evalLobe(c * 0.25, vMidGrid)
    drawStemTube(m, [center, lerp(center, wallPt, 0.5), wallPt], {
      sides: 4, cap: 'round', radius: () => Math.min(rx, rz) * 0.04, flexFn: () => bindFlex, ph,
      paint: t => m.skin(0.65, 0.92, 0.35).ink(mixc(pal.throat, pal.rim, t), 0.65 + 0.35 * t).glow(t > 0.65 ? pal.glow : null, smooth(0.65, 1, t) * 0.32 * lit),
    })
  }

  // 3. 8 narrow longitudinal rainbow-iridescent comb-plate cilia rows!
  const pLen = Math.min(rx, rz) * (opts.paddleLen ?? 0.26)
  const pW = Math.min(rx, rz) * (opts.paddleWidth ?? 0.2)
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
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.7, 1.4)
  const hTot = H * sLen
  const mode = spec.mode ?? 'beroe'
  const seedShift = rng.next()

  if (mode === 'beroe' || mode === 'lobate') {
    const plan = ctx.once('plan', r => r.weighted({ ovoid: 1.1, spindle: 1.0, flared: 1.0 }))
    const isLob = mode === 'lobate'
    const rx = H * (plan === 'spindle' ? 0.19 : plan === 'flared' ? 0.31 : (isLob ? 0.24 : 0.26)) * tipS
    const ry = H * (plan === 'spindle' ? 0.42 : plan === 'flared' ? 0.26 : (isLob ? 0.29 : 0.34)) * tipS
    const rz = rx * (isLob ? 0.82 : 1.0)
    const bodyY = Math.max(hTot * 0.68, ry * 1.85)
    ctx.body = { c: [0, bodyY, 0], r: Math.max(rx, ry) * 1.45 }

    const { evalLobe, nv } = drawCtenophoreBody(ctx, m, [0, bodyY, 0], rx, ry, rz, 0.12, 0, {
      lobeFlare: isLob ? 0.36 : (plan === 'flared' ? 0.28 : 0.14),
      spindle: plan === 'spindle' ? 1.25 : 0.95,
      paddles: plan === 'spindle' ? 14 : 11,
      paddleLen: plan === 'flared' ? 0.3 : 0.25,
      seedShift, isDrift: true,
    })

    // Crystal-clear sweeping oral wing-lobes (ZERO broad glow! Subtle iridescent rim edge ONLY!)
    const wingScale = isLob ? (plan === 'flared' ? 1.65 : 1.4) : (plan === 'spindle' ? 0.65 : 0.92)
    const vWing = Math.round((plan === 'spindle' ? 0.45 : 0.35) * nv) / nv
    for (const side of [-1, 1]) {
      const basePt = evalLobe(side > 0 ? 0.0 : 0.5, vWing)
      m.at()
      m.root([0, bodyY, 0], UP, false).bind(0.12, 0).flex(0)
      surface(m, ctx.k(10, 6), ctx.k(10, 6), (u, v) => {
        const s = (u - 0.5) * 2
        const outX = side * v * rx * 1.4 * wingScale
        const fanZ = s * rz * (0.35 + 1.25 * Math.pow(v, 0.65)) * wingScale
        const archY = Math.sin(v * Math.PI * 0.85) * ry * (plan === 'spindle' ? -0.15 : 0.34) - v * v * ry * (isLob ? 0.72 : 0.82)
        const ruffle = Math.sin(u * Math.PI * 5 + side) * rx * 0.12 * v * v
        return [basePt[0] + outX, basePt[1] + archY + ruffle, basePt[2] + fanZ]
      }, {
        glass: true,
        paint: (u, v, p) => {
          const edge = Math.abs(u - 0.5) * 2
          const rim = smooth(0.8, 1, Math.max(edge, v))
          const rain = rainbowRGB(v * 0.6 + u * 0.4 + seedShift)
          m.root(p, UP, false).bind(0.12, 0).flex(0)
            .skin(0.97, 0.98, 0.65)
            .ink(mixc(scaleC(pal.base, 0.75), rain, 0.28 + rim * 0.45), 0.78)
            .glow(rim > 0.15 ? rain : null, rim * 0.45 * lit)
        },
      })
    }

    // Trailing beaded comb-tentacles anchored directly to exact lower rim vertices
    const tCount = isLob || plan === 'flared' ? 4 : 2
    for (let i = 0; i < tCount; i++) {
      const tu = (Math.round(((i + 0.5) / tCount) * 16) % 16) / 16
      const p0 = evalLobe(tu, 0)
      const tLen = Math.min(hTot * rng.range(0.36, 0.48), Math.max(H * 0.18, p0[1] - H * 0.06))
      const segs = ctx.k(12, 8)
      const pts = Array.from({ length: segs + 1 }, (_, k) => {
        const t = k / segs
        return [p0[0] + Math.sin(t * 6.5 + i * 2) * rx * 0.24 * t, p0[1] - t * tLen, p0[2] + Math.cos(t * 5.2 + i * 2) * rz * 0.24 * t]
      })
      drawStemTube(m, pts, {
        sides: 4, cap: 'point',
        radius: t => H * mix(0.013, 0.004, t) * (1 + 0.55 * Math.pow(Math.abs(Math.sin(t * 10 * Math.PI)), 4)),
        flexFn: () => 0.12, ph: 0, amp: H * 0.02, flexPh: i * 0.23, alongFn: t => smooth(0.45, 1, t) ** 2,
        paint: t => {
          const bead = Math.pow(Math.abs(Math.sin(t * 10 * Math.PI)), 6)
          m.skin(0.72, 0.94, 0.5).ink(pal.threadAt(t), 0.65 + 0.35 * bead).glow(bead > 0.35 ? rainbowRGB(t + i * 0.25 + seedShift) : null, bead * 0.72 * lit)
        },
      })
    }
  } else if (mode === 'stalked') {
    const plan = ctx.once('plan', r => r.weighted({ goblet: 1, lantern: 1, forked: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.11, 'holdfast')
    const yaw = rng.range(0, TAU), stemFlex = 0.24

    const addOralArms = (evalLobe, nv, rx, ry, fl, ph) => {
      const vArm = Math.round(0.82 * nv) / nv
      for (let i = 0; i < 4; i++) {
        const au = i * 0.25 + 0.125, p0 = evalLobe(au, vArm), a = au * TAU
        const armPts = Array.from({ length: 8 }, (_, k) => {
          const s = k / 7, curl = s * 1.4
          return [p0[0] + Math.cos(a + curl * 0.4) * rx * 0.85 * s, p0[1] + ry * (0.52 * Math.sin(s * Math.PI * 0.75) - 0.15 * s * s), p0[2] + Math.sin(a + curl * 0.4) * rx * 0.85 * s]
        })
        drawStemTube(m, armPts, {
          sides: 5, flat: 0.45, cap: 'point', radius: s => H * 0.02 * (1 - s * 0.75),
          flexFn: () => fl, ph, amp: H * 0.016, flexPh: ph + i * 0.25, alongFn: s => smooth(0.45, 1, s) ** 2,
          paint: s => {
            const rain = rainbowRGB(i * 0.25 + s * 0.4 + seedShift)
            m.skin(0.72, 0.95, 0.82).ink(mixc(pal.base, rain, 0.4 + 0.6 * s), 0.55 + 0.45 * s).glow(s > 0.55 ? rain : null, smooth(0.55, 1, s) * 0.65 * lit)
          },
        })
      }
    }

    if (plan === 'lantern') {
      const rx = H * 0.24 * tipS, ry = H * 0.28 * tipS
      const N = ctx.k(16, 10), archH = Math.max(hTot * 0.92, ry * 3.2)
      const pts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N
        return [Math.cos(yaw) * H * 0.34 * (t ** 1.3), Math.sin(t * Math.PI * 0.72) * archH, Math.sin(yaw) * H * 0.34 * (t ** 1.3)]
      })
      drawStemTube(m, pts, {
        sides: ctx.sides(8), cap: 'round', radius: t => H * mix(0.04, 0.018, t), flexFn: t => t * stemFlex, ph: 0,
        paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.5), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
      })
      drawCtenophoreBody(ctx, m, add(pts[N], [0, -ry * 0.92, 0]), rx, ry, rx, stemFlex, 0, { openBottom: 0.14, paddles: 10, seedShift })
    } else if (plan === 'forked') {
      const stalkH = hTot * 0.42, forkPt = [Math.cos(yaw) * H * 0.04, stalkH, Math.sin(yaw) * H * 0.04]
      drawStemTube(m, [[0, 0, 0], lerp([0, 0, 0], forkPt, 0.5), forkPt], {
        sides: ctx.sides(8), cap: 'round', radius: t => H * mix(0.046, 0.03, t), flexFn: t => t * 0.16, ph: 0,
        paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.4), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
      })
      for (let s = 0; s < 2; s++) {
        const a = yaw + s * Math.PI + 0.3, sc = s === 0 ? 1.0 : 0.76
        const top = add(forkPt, [Math.cos(a) * H * 0.22, H * 0.22 * sc, Math.sin(a) * H * 0.22])
        drawStemTube(m, [forkPt, lerp(forkPt, top, 0.5), top], {
          sides: 7, cap: 'round', radius: t => H * mix(0.028, 0.02, t) * sc, flexFn: t => mix(0.16, stemFlex, t), ph: s * 0.2,
          paint: (t, ang, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.35 + t * 0.4), p, t, 0.6 + 0.4 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
        })
        const rx = H * 0.2 * sc * tipS, ry = H * 0.24 * sc * tipS
        const res = drawCtenophoreBody(ctx, m, add(top, [0, ry * 0.94, 0]), rx, ry, rx, stemFlex, s * 0.2, { openBottom: 0.02, paddles: 9, seedShift: seedShift + s * 0.35 })
        addOralArms(res.evalLobe, res.nv, rx, ry, stemFlex, s * 0.2)
      }
    } else {
      const stalkH = hTot * 0.48, N = ctx.k(12, 8)
      const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [Math.sin(t * 2.6 + yaw) * H * 0.06 * t, t * stalkH, Math.cos(t * 2.1 + yaw) * H * 0.05 * t] })
      drawStemTube(m, pts, {
        sides: ctx.sides(9), cap: 'round', radius: t => H * 0.036 * (1 + 0.7 * smooth(0.18, 0, t) + 0.5 * smooth(0.82, 1, t)), flexFn: t => t * stemFlex, ph: 0,
        paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.5), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
      })
      const rx = H * 0.26 * tipS, ry = H * 0.31 * tipS
      const res = drawCtenophoreBody(ctx, m, add(pts[N], [0, ry * 0.96, 0]), rx, ry, rx, stemFlex, 0, { openBottom: 0.02, lobeFlare: 0.14, paddles: 11, seedShift })
      addOralArms(res.evalLobe, res.nv, rx, ry, stemFlex, 0)
    }
  } else {
    // 'crown': 3 plans (bouquet, diadem, arch)
    const plan = ctx.once('plan', r => r.weighted({ bouquet: 1, diadem: 1, arch: 1 }))
    const bulbs = plan === 'diadem' ? 5 : (spec.bulbs ?? 3)
    const origins = []
    for (let b = 0; b < bulbs; b++) {
      const ba = b * GOLDEN + 0.3
      const br = b === 0 ? 0 : H * (plan === 'diadem' ? 0.26 : 0.21)
      const ox = Math.cos(ba) * br, oz = Math.sin(ba) * br
      if (b < 3) origins.push([ox, 0, oz])
      const sc = b === 0 ? (plan === 'diadem' ? 1.15 : 1.0) : (plan === 'diadem' ? rng.range(0.45, 0.62) : rng.range(0.68, 0.85))
      const stH = hTot * (plan === 'arch' ? mix(0.24, 0.54, b / Math.max(1, bulbs - 1)) : 0.34 * sc)
      const ph = b * 0.22
      const top = [ox + Math.cos(ba) * H * (b > 0 ? 0.09 : 0), stH, oz + Math.sin(ba) * H * (b > 0 ? 0.09 : 0)]
      drawStemTube(m, [[ox, 0, oz], lerp([ox, 0, oz], top, 0.5), top], {
        sides: ctx.sides(8), cap: 'round', radius: t => H * 0.04 * sc * (1 + 0.5 * smooth(0.2, 0, t)), flexFn: t => t * 0.2, ph,
        paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.45), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.85, 0.25).ink(col, ao).glow() },
      })
      const rx = H * 0.2 * sc * tipS, ry = H * 0.24 * sc * tipS
      drawCtenophoreBody(ctx, m, add(top, [0, ry * 0.94, 0]), rx, ry, rx, 0.2, ph, {
        openBottom: 0.02, lobeFlare: 0.12, paddles: 8, paddleLen: 0.28, seedShift: seedShift + b * 0.31,
      })
    }
    abyssalAnchor(ctx, m, H, H * 0.1, 'holdfast', origins)
  }
}

// ============================================================================
// 3. PORCELAIN-TOOTH & ANGLER-LURE HUNTERS (`predator`)
// ============================================================================
function drawSnapJawHead(ctx, m, hingePos, aimDir, R, bindFlex, ph, opts = {}) {
  const { pal, lit } = ctx
  const f = frame(hingePos, aimDir)
  const jawOpen = opts.jawOpen ?? 0.62
  const fangPairs = opts.fangPairs ?? 6
  const nu = ctx.k(10, 6)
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

    m.at(jf, R).root([0, 0, 0], UP, false).bind(bindFlex, ph).flex(0)
    surface(m, nu, nv, evalJaw, {
      thin: true,
      paint: (u, v, p) => {
        const edge = Math.abs(u - 0.5) * 2
        const inner = (1 - edge) * smooth(0.15, 0.82, v)
        const baseC = mixc(pal.base, pal.discAt(0.32 + v * 0.45), 0.3 + inner * 0.55)
        const { col, ao } = organInk(ctx, m, baseC, p, v, 0.38 + 0.62 * v, 10)
        // Dark predator hide with glow ONLY deep inside the throat center!
        m.root(p, UP, false).bind(bindFlex, ph).flex(0)
          .skin(0.42, 0.82, 0.14).ink(col, ao)
          .glow(inner > 0.45 ? pal.glow2 : null, smooth(0.45, 1, inner) * 0.48 * lit)
      },
    })
    m.at()

    for (let k = 0; k < fangPairs; k++) {
      const row = Math.min(nv - 1, Math.max(1, Math.round(mix(0.22, 0.92, k / Math.max(1, fangPairs - 1)) * nv)))
      const v = row / nv
      for (const side of [-1, 1]) {
        const lp = evalJaw(side < 0 ? 0 : 1, v)
        const wp = add(jf.o, add(mul(jf.x, lp[0] * R), add(mul(jf.y, lp[1] * R), mul(jf.z, lp[2] * R))))
        const toothDir = norm(add(mul(jf.z, -jawSgn * 0.92), add(mul(jf.x, -side * 0.25), mul(jf.y, 0.22))))
        const toothBend = norm(sub(mul(jf.y, -0.65), mul(jf.x, side * 0.5)))
        const tLen = R * mix(0.34, 0.62, Math.sin(v * Math.PI)) * (k === fangPairs - 1 ? 1.18 : 1)
        drawPorcelainFang(m, wp, toothDir, tLen, R * mix(0.068, 0.044, v), toothBend, bindFlex, ph, lit, pal.glow2, 5)
      }
    }
  }

  const tongueEnd = mad(hingePos, f.y, R * 0.78)
  drawStemTube(m, [hingePos, lerp(hingePos, tongueEnd, 0.5), tongueEnd], {
    sides: 6, flat: 0.55, cap: 'round',
    radius: t => R * 0.26 * Math.sin(Math.PI * (0.15 + t * 0.78)),
    flexFn: () => bindFlex, ph,
    paint: t => m.skin(0.68, 0.92, 0.18).ink(mixc(HEART_DARK, pal.throat, t), 0.55 + 0.45 * t).glow(pal.glow2, (0.35 + 0.5 * t) * lit),
  })
}

function buildPredator(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.7, 1.4)
  const hTot = H * sLen
  const mode = spec.mode ?? 'angler'
  const stemFlex = spec.stemFlex ?? 0.25
  const yaw = rng.range(0, TAU), cy = Math.cos(yaw), sy = Math.sin(yaw)

  const paintPredatorHide = (t, a, p) => {
    const { col, ao } = organInk(ctx, m, pal.stemAt(0.12 + t * 0.48), p, t, 0.42 + 0.58 * t, 9)
    m.skin(0.36, 0.78, 0.12).ink(col, ao).glow()
  }

  if (mode === 'angler') {
    const plan = ctx.once('plan', r => r.weighted({ ambush: 1, twin: 1, crouch: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.12, plan === 'crouch' ? 'holdfast' : 'sprawl')
    const stalkCount = plan === 'twin' ? 2 : 1
    for (let s = 0; s < stalkCount; s++) {
      const sa = yaw + (s === 0 ? 0 : Math.PI * 0.75)
      const fX = Math.sin(sa), fZ = Math.cos(sa)
      const N = ctx.k(16, 10)
      const stalkH = Math.max(hTot * (plan === 'crouch' ? 0.36 : (s === 0 ? 0.64 : 0.48)), H * 0.32)
      const stalkPts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N
        const f = -Math.sin(t * Math.PI) * H * 0.14 + smooth(0.45, 1, t) * H * 0.12
        return [fX * f + Math.sin(t * 2.4 + s) * H * 0.035, t * stalkH, fZ * f]
      })
      drawStemTube(m, stalkPts, {
        sides: ctx.sides(10), cap: 'round',
        radius: t => H * (s === 0 ? 0.056 : 0.044) * (1 + 0.65 * smooth(0.18, 0, t) + 0.28 * smooth(0.75, 1, t)),
        flexFn: t => t * stemFlex, ph: s * 0.24, paint: paintPredatorHide,
      })
      const headPos = stalkPts[N]
      const headR = H * (plan === 'crouch' ? 0.27 : (s === 0 ? 0.23 : 0.18)) * tipS
      const aim = norm([fX * 0.92, plan === 'crouch' ? 0.52 : 0.28, fZ * 0.92])
      drawSnapJawHead(ctx, m, headPos, aim, headR, stemFlex, s * 0.24, { jawOpen: plan === 'crouch' ? 0.72 : 0.62, fangPairs: 6 })

      const rodIdx = Math.max(2, N - 1), rodBase = stalkPts[rodIdx], rodFlex0 = (rodIdx / N) * stemFlex
      const rodApex = add(headPos, [fX * headR * 0.6, H * (plan === 'crouch' ? 0.56 : 0.42) * tipS, fZ * headR * 0.6])
      const rodTip = add(headPos, [fX * headR * 1.85, H * (plan === 'crouch' ? 0.3 : 0.14) * tipS, fZ * headR * 1.85])
      const rSegs = ctx.k(14, 10)
      const rodPts = Array.from({ length: rSegs + 1 }, (_, i) => {
        const t = i / rSegs, u = 1 - t
        return [u * u * rodBase[0] + 2 * u * t * rodApex[0] + t * t * rodTip[0], u * u * rodBase[1] + 2 * u * t * rodApex[1] + t * t * rodTip[1], u * u * rodBase[2] + 2 * u * t * rodApex[2] + t * t * rodTip[2]]
      })
      const lureFlex = stemFlex * 1.05
      drawStemTube(m, rodPts, {
        sides: ctx.sides(6), cap: 'round', radius: t => H * mix(0.022, 0.0085, t),
        flexFn: t => mix(rodFlex0, lureFlex, t), ph: s * 0.24,
        paint: (t, a, p) => {
          const { col, ao } = organInk(ctx, m, pal.stemAt(0.28 + t * 0.45), p, t, 0.55 + 0.45 * t, 9)
          m.skin(0.42, 0.8, 0.18).ink(col, ao).glow(t > 0.78 ? pal.glow : null, smooth(0.78, 1, t) * 0.45 * lit)
        },
      })
      drawEscaLantern(ctx, m, rodTip, DOWN, H * (s === 0 ? 0.072 : 0.056) * tipS, lureFlex, s * 0.24)
    }
  } else if (mode === 'toothmaw') {
    const plan = ctx.once('plan', r => r.weighted({ hydra: 1, arch: 1, rosette: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.12, plan === 'rosette' ? 'mound' : 'buttress')
    const heads = plan === 'rosette' ? 4 : (spec.heads ?? 3)
    for (let i = 0; i < heads; i++) {
      const a = yaw + i * GOLDEN + rng.range(-0.2, 0.2), ph = i * 0.22
      const sc = i === 0 ? (plan === 'arch' ? 1.18 : 1.0) : rng.range(0.68, 0.86)
      const top = plan === 'rosette'
        ? [Math.cos(a) * H * 0.2, H * rng.range(0.22, 0.34), Math.sin(a) * H * 0.2]
        : [Math.cos(a) * H * (i === 0 ? 0.08 : 0.26), Math.max(H * 0.4, hTot * 0.66 * sc), Math.sin(a) * H * (i === 0 ? 0.08 : 0.26)]
      const mid = [top[0] * 0.48, top[1] * 0.54, top[2] * 0.48]
      drawStemTube(m, [[0, 0, 0], mid, top], {
        sides: ctx.sides(8), cap: 'round', radius: t => H * 0.044 * sc * (1 + 0.45 * smooth(0.2, 0, t)),
        flexFn: t => t * stemFlex, ph, paint: paintPredatorHide,
      })
      drawSnapJawHead(ctx, m, top, outDir3(a, plan === 'rosette' ? 0.65 : 0.72), H * 0.22 * sc * tipS, stemFlex, ph, { jawOpen: 0.72, fangPairs: 6 })
    }
  } else if (mode === 'fangbasket') {
    const plan = ctx.once('plan', r => r.weighted({ cage: 1, leaning: 1, cluster: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.13, 'holdfast')

    const drawBasketUnit = (origin, sc, leanAmt, ph) => {
      const fangs = spec.fangs ?? 14
      const cupH = hTot * 0.32 * sc, cupR = H * 0.26 * sc * tipS
      const nu = fangs * (ctx.detail > 0.4 ? 2 : 1), nv = ctx.k(9, 6)
      const evalCup = (u, v) => {
        const a = u * TAU
        const r = mix(H * 0.08 * sc, cupR, Math.pow(v, 0.58)) * (1 + 0.07 * Math.cos(a * fangs) * smooth(0.3, 1, v))
        return [origin[0] + Math.cos(a) * r + sy * leanAmt * v, origin[1] + v * cupH, origin[2] + Math.sin(a) * r + cy * leanAmt * v]
      }
      m.at().root(origin, UP, false).bind(0, ph).flex(0)
      surface(m, nu, nv, evalCup, {
        loop: true, thin: true,
        paint: (u, v, p) => {
          const rib = 0.5 + 0.5 * Math.cos(u * TAU * fangs)
          const { col, ao } = organInk(ctx, m, mixc(pal.base, pal.stemAt(0.55), v * 0.75), p, v, 0.42 + 0.58 * rib, 9)
          m.root(p, UP, false).bind(v * 0.14, ph).flex(0).skin(0.38, 0.82, 0.14).ink(col, ao).glow()
        },
      })
      const cageH = hTot * 0.64 * sc
      for (let i = 0; i < fangs; i++) {
        const u = i / fangs, a = u * TAU, rimPt = evalCup(u, 1)
        const rimR = Math.hypot(rimPt[0] - origin[0] - sy * leanAmt, rimPt[2] - origin[2] - cy * leanAmt)
        const twist = (i % 2 === 0 ? 1 : -1) * 0.32
        const pts = [rimPt], segs = ctx.k(10, 7)
        for (let k = 1; k <= segs; k++) {
          const t = k / segs
          const r = rimR * (1.0 + 0.24 * Math.sin(t * Math.PI * 0.82) - 0.86 * Math.pow(t, 1.45))
          const ang = a + twist * t * t
          pts.push([origin[0] + sy * leanAmt * (1 + t * 1.4) + Math.cos(ang) * r, rimPt[1] + t * cageH, origin[2] + cy * leanAmt * (1 + t * 1.4) + Math.sin(ang) * r])
        }
        drawStemTube(m, pts, {
          sides: 5, cap: 'point', radius: t => H * 0.021 * sc * (1 - t) ** 0.68, flexFn: t => mix(0.14, stemFlex, t), ph,
          paint: t => m.skin(0.2, 0.96, 0.14).ink(mixc(BONE_DARK, PORCELAIN, smooth(0, 0.38, t)), 0.5 + 0.5 * t).glow(),
        })
      }
      const lPts = Array.from({ length: 11 }, (_, k) => {
        const t = k / 10, ca = t * TAU * 1.1, cr = cupR * 0.14 * Math.sin(t * Math.PI)
        return [origin[0] + sy * leanAmt * (t * 1.8) + Math.cos(ca) * cr, origin[1] + t * (cageH * 0.58 + cupH * 0.85), origin[2] + cy * leanAmt * (t * 1.8) + Math.sin(ca) * cr]
      })
      drawStemTube(m, lPts, {
        sides: 5, cap: 'round', radius: t => H * mix(0.02, 0.009, t) * sc, flexFn: t => t * stemFlex, ph,
        paint: t => m.skin(0.65, 0.88, 0.18).ink(pal.throat, 0.7).glow(t > 0.55 ? pal.glow : null, smooth(0.55, 1, t) * 0.45 * lit),
      })
      drawEscaLantern(ctx, m, lPts[10], UP, H * 0.08 * sc * tipS, stemFlex, ph)
    }

    if (plan === 'cluster') {
      drawBasketUnit([0, 0, 0], 1.0, 0, 0)
      drawBasketUnit([Math.cos(yaw) * H * 0.28, 0, Math.sin(yaw) * H * 0.28], 0.62, H * 0.06, 0.3)
    } else {
      drawBasketUnit([0, 0, 0], 1.0, plan === 'leaning' ? H * 0.14 : 0, 0)
    }
  } else {
    // 'gullet': 3 plans (pitcher, twin, cobra)
    const plan = ctx.once('plan', r => r.weighted({ pitcher: 1, twin: 1, cobra: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.12, 'sprawl')

    const drawGulletPitcher = (origin, sc, leanX, ph) => {
      const pH = hTot * 0.78 * sc, pR = H * 0.24 * sc * tipS, tCount = spec.fangs ?? 14
      const nu = tCount * (ctx.detail > 0.4 ? 2 : 1), nv = ctx.k(14, 9)
      const evalGullet = (u, v) => {
        const a = u * TAU
        const belly = Math.sin(Math.PI * clamp(v * 0.82 + 0.08)) ** 0.65
        const neck = 1 - 0.28 * Math.exp(-((v - 0.74) ** 2) * 40)
        const lip = 1 + (plan === 'cobra' ? 0.52 : 0.34) * smooth(0.76, 1, v)
        const ribs = 1 + 0.085 * Math.cos(a * 10) * smooth(0.1, 0.95, v)
        const r = mix(H * 0.06 * sc, pR, belly) * neck * lip * ribs
        return [origin[0] + leanX * v * v + Math.cos(a) * r, origin[1] + v * pH, origin[2] + Math.sin(a) * r]
      }
      m.at()
      surface(m, nu, nv, evalGullet, {
        loop: true, thin: true,
        paint: (u, v, p) => {
          const rib = Math.pow(Math.abs(Math.cos(u * TAU * 5)), 8)
          const rim = smooth(0.84, 1, v)
          const { col, ao } = organInk(ctx, m, mixc(pal.base, pal.discAt(0.2 + v * 0.6), 0.35 + 0.55 * v), p, v, 0.4 + 0.6 * v, 9)
          m.root(p, UP, false).bind(v * stemFlex, ph).flex(0).skin(0.45, 0.82, 0.16).ink(col, ao)
            .glow((rim > 0.12 || rib > 0.55) ? (rim > 0.35 ? pal.glow2 : pal.glow) : null, (rim * 0.55 + rib * 0.22) * lit)
        },
      })
      for (let i = 0; i < tCount; i++) {
        const u = i / tCount, a = u * TAU, p0 = evalGullet(u, 1)
        drawPorcelainFang(m, p0, norm([-Math.cos(a) * 0.82, -0.58, -Math.sin(a) * 0.82]), pR * 0.55, H * 0.015 * sc, DOWN, stemFlex, ph, lit, pal.glow2, 4)
      }
      const cowlBase = evalGullet(0.75, 1), rimR = pR * 1.1
      const cowlApex = [cowlBase[0], origin[1] + pH + H * 0.25 * sc * tipS, cowlBase[2] * 0.2]
      const cowlTip = [origin[0] + leanX, origin[1] + pH + H * 0.16 * sc * tipS, origin[2] + rimR * 0.45]
      const cPts = Array.from({ length: 9 }, (_, k) => {
        const t = k / 8, u = 1 - t
        return [u * u * cowlBase[0] + 2 * u * t * cowlApex[0] + t * t * cowlTip[0], u * u * cowlBase[1] + 2 * u * t * cowlApex[1] + t * t * cowlTip[1], u * u * cowlBase[2] + 2 * u * t * cowlApex[2] + t * t * cowlTip[2]]
      })
      drawStemTube(m, cPts, {
        sides: ctx.sides(8), flat: 0.42, cap: 'round',
        radius: t => pR * (0.28 + 0.35 * Math.sin(t * Math.PI)), flexFn: () => stemFlex, ph,
        paint: (t, a, p) => {
          const { col, ao } = organInk(ctx, m, pal.discAt(0.3 + t * 0.45), p, t, 0.5 + 0.5 * t, 9)
          m.skin(0.45, 0.8, 0.18).ink(col, ao).glow()
        },
      })
      drawEscaLantern(ctx, m, cowlTip, DOWN, H * 0.068 * sc * tipS, stemFlex, ph)
    }

    if (plan === 'twin') {
      drawGulletPitcher([0, 0, 0], 1.0, H * 0.06, 0)
      drawGulletPitcher([-H * 0.24, 0, H * 0.14], 0.66, -H * 0.08, 0.3)
    } else {
      drawGulletPitcher([0, 0, 0], 1.0, plan === 'cobra' ? H * 0.16 : 0, 0)
    }
  }
}

// ============================================================================
// 4. CORDYCEPS HUSK-ANTLER SYMBIONTS (`cordyceps`)
// ============================================================================
function drawInsectHusk(ctx, m, center, lenH, radH, yaw = 0, upright = false, rearTilt = 0) {
  const { pal, lit } = ctx
  const cx = Math.cos(yaw), sx = Math.sin(yaw)
  const rotY = p => [center[0] + p[0] * cx - p[2] * sx, center[1] + p[1], center[2] + p[0] * sx + p[2] * cx]
  const nu = ctx.k(18, 12), nv = ctx.k(16, 10)
  const huskLight = mixc(CHITIN_LIGHT, BONE, 0.24)
  const huskDark = scaleC(CHITIN_DARK, 0.85)

  const evalHusk = (u, v) => {
    const a = u * TAU
    const seg = 1 + 0.14 * Math.abs(Math.sin(v * 7 * Math.PI))
    // Distinct insect head-thorax-abdomen pinch along v!
    const waist = 1 - 0.22 * Math.exp(-((v - 0.35) ** 2) * 55)
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.55 * waist
    const rx = radH * env * seg * (1 + 0.16 * Math.cos(a * 2))
    const ry = radH * env * seg * (upright ? 1.0 : 0.72)
    if (upright) {
      const crack = smooth(0.7, 1, v) * (0.24 + 0.16 * Math.cos(a * 4))
      return rotY([Math.cos(a) * rx * (1 + crack) + rearTilt * v * lenH, v * lenH, Math.sin(a) * rx * (1 + crack)])
    }
    const z = (v - 0.5) * lenH
    const archY = radH * 0.72 + Math.sin(v * Math.PI) * radH * 0.42 + v * rearTilt * lenH * 0.55
    const dorsalSplit = Math.pow(Math.max(0, Math.sin(a)), 6) * 0.18 * smooth(0.2, 0.8, v)
    return rotY([Math.cos(a) * rx, Math.max(0.005, archY + Math.sin(a) * ry - dorsalSplit * radH), z])
  }

  m.at()
  surface(m, nu, nv, evalHusk, {
    loop: true,
    paint: (u, v, p) => {
      const segGroove = Math.pow(Math.abs(Math.cos(v * 7 * Math.PI)), 6)
      const dorsalSeam = upright ? smooth(0.8, 1, v) : Math.pow(Math.max(0, Math.sin(u * TAU)), 12) * smooth(0.2, 0.85, v)
      const baseC = mixc(huskDark, huskLight, 0.28 + 0.62 * (1 - segGroove))
      const wp = m.world(p)
      const n = fbm(wp[0] * 11 / Math.max(0.25, ctx.height), wp[1] * 9 / Math.max(0.25, ctx.height), wp[2] * 11 / Math.max(0.25, ctx.height), 3)
      const col = scaleC(baseC, clamp(0.78 + 0.36 * n, 0.38, 1.15))
      const ao = clamp(ctx.ground(wp) * (0.38 + 0.62 * (1 - segGroove * 0.55)), 0.22, 1)
      m.root(p, UP, false).bind(0, 0).flex(0)
        .skin(0.18, 0.78, 0.16).ink(col, ao)
        .glow(dorsalSeam > 0.3 ? pal.glow : null, dorsalSeam * 0.65 * lit)
    },
  })

  if (!upright) {
    for (let pair = 0; pair < 3; pair++) {
      const vLeg = Math.round(mix(0.22, 0.78, pair / 2) * nv) / nv
      for (const side of [-1, 1]) {
        const hip = evalHusk(side > 0 ? 0.0 : 0.5, vLeg)
        const zOff = (vLeg - 0.5) * lenH
        const knee = rotY([side * radH * 1.65, radH * 1.18 + vLeg * rearTilt * lenH * 0.35, zOff + (pair - 1) * radH * 0.45])
        const foot = rotY([side * radH * 2.15, 0, zOff + (pair - 1) * radH * 0.8])
        drawStemTube(m, [hip, knee, foot], {
          sides: 4, cap: 'point', radius: t => radH * mix(0.15, 0.055, t), flexFn: () => 0, ph: 0,
          paint: (t, a, p) => {
            const { col, ao } = organInk(ctx, m, mixc(huskDark, huskLight, 0.4 + 0.4 * (1 - t)), p, t, 0.5 + 0.5 * (1 - t * 0.4), 11)
            m.skin(0.2, 0.72, 0.12).ink(col, ao).glow()
          },
        })
      }
    }
  } else {
    const vRim = Math.round(0.8 * nv) / nv
    for (let i = 0; i < 4; i++) {
      const u = i * 0.25, a = yaw + u * TAU, p0 = evalHusk(u, vRim)
      const p1 = [center[0] + rearTilt * lenH + Math.cos(a) * radH * 1.35, lenH * 1.04, center[2] + Math.sin(a) * radH * 1.35]
      const p2 = [center[0] + rearTilt * lenH + Math.cos(a) * radH * 1.72, lenH * 0.96, center[2] + Math.sin(a) * radH * 1.72]
      drawStemTube(m, [p0, p1, p2], {
        sides: 5, flat: 0.38, cap: 'point',
        radius: t => radH * mix(0.06, 0.38, smooth(0, 0.25, t)) * mix(1.0, 0.35, t), flexFn: () => 0, ph: 0,
        paint: (t, ang, p) => {
          const { col, ao } = organInk(ctx, m, mixc(huskDark, huskLight, 0.4 + 0.45 * t), p, t, 0.5 + 0.5 * t, 10)
          m.skin(0.22, 0.74, 0.14).ink(col, ao).glow()
        },
      })
    }
  }
  return { evalHusk, nu, nv }
}

function drawCordycepsBranch(ctx, m, startPos, dir, length, r0, depth, maxDepth, flex0, flex1, ph, clubTip = true, collarHold = 0, windBias = [0, 0, 0]) {
  const { rng, pal, lit } = ctx
  const segs = ctx.k(10, 7)
  const pts = [startPos]
  let cur = startPos, d = norm(dir)
  const wander = 0.28
  for (let i = 1; i <= segs; i++) {
    d = norm(add(add(d, [rng.range(-wander, wander), 0.16, rng.range(-wander, wander)]), windBias))
    cur = mad(cur, d, length / segs)
    pts.push(cur)
  }
  const isTip = depth >= maxDepth
  const radAt = t => {
    const base = mix(r0, isTip ? r0 * 0.55 : r0 * 0.68, t)
    const club = (isTip && clubTip) ? 1 + 0.78 * Math.sin(Math.PI * smooth(0.5, 1, t)) : 1
    const bumps = (isTip && clubTip) ? 1 + 0.15 * Math.sin(t * 28) * smooth(0.55, 0.96, t) : 1
    return base * club * bumps
  }
  const branchFlex = t => mix(flex0, flex1, collarHold > 0 ? smooth(collarHold, 1, t) : t)
  drawStemTube(m, pts, {
    sides: ctx.sides(isTip ? 7 : 8), cap: 'round', radius: radAt, flexFn: branchFlex, ph,
    paint: (t, a, p) => {
      const fertile = isTip ? smooth(0.55, 0.95, t) : 0
      const baseC = mixc(pal.stemAt(0.22 + t * 0.45), pal.discAt(0.75), 0.28 + fertile * 0.65)
      const { col, ao } = organInk(ctx, m, baseC, p, t, 0.45 + 0.55 * t, 10)
      // Real 3D shading on antler stalks; focal glow ONLY on fertile perithecial spore clubs!
      m.skin(0.36 + fertile * 0.35, 0.72, 0.12).ink(col, ao).glow(fertile > 0.1 ? pal.glow2 : null, fertile * 0.62 * lit)
    },
  })

  if (isTip && clubTip) {
    const nBeads = ctx.k(9, 6)
    for (let b = 0; b < nBeads; b++) {
      const idx = Math.min(segs - 1, Math.max(1, Math.round(mix(0.58, 0.92, b / Math.max(1, nBeads - 1)) * segs)))
      const bt = idx / segs, bp = pts[idx]
      const bd = norm(sub(pts[Math.min(segs, idx + 1)], pts[Math.max(0, idx - 1)]))
      const ba = b * GOLDEN, bf = frame(bp, bd)
      const out = norm(add(mul(bf.x, Math.cos(ba)), mul(bf.z, Math.sin(ba))))
      const surfPt = mad(bp, out, radAt(bt) * 0.85), bFlex = branchFlex(bt)
      m.at(frame(surfPt, out), r0 * 0.34).root([0, 0, 0], UP, false).bind(bFlex, ph).flex(0)
      turned(m, [0, 0, 0], UP, 1, [[0, 0], [0.85, 0.35], [1, 0.85], [0.65, 1.35], [0, 1.6]], {
        sides: 5,
        paint: v => m.root([0, 0, 0], UP, false).bind(bFlex, ph).flex(0)
          .skin(0.82, 0.95, 0.22).ink(pal.tip, 0.85 + 0.15 * v).glow(pal.glow2, (0.55 + 0.4 * v) * lit),
      })
    }
    m.at()
  }

  if (depth < maxDepth) {
    const splitIdx = Math.min(segs - 1, Math.max(2, Math.round(rng.range(0.58, 0.84) * segs)))
    const sp = pts[splitIdx], sd = norm(sub(pts[Math.min(segs, splitIdx + 1)], pts[Math.max(0, splitIdx - 1)]))
    const sFlex = branchFlex(splitIdx / segs), sf = frame(sp, sd)
    for (let f = 0; f < 2; f++) {
      const fa = (f / 2) * TAU + rng.range(-0.45, 0.45) + depth * 1.1
      const cDir = norm(add(mul(sd, 0.7), add(mul(sf.x, Math.cos(fa) * 0.7), mul(sf.z, Math.sin(fa) * 0.7))))
      drawCordycepsBranch(ctx, m, sp, cDir, length * rng.range(0.58, 0.78), r0 * 0.68, depth + 1, maxDepth, sFlex, Math.min(0.42, sFlex + 0.14), ph, clubTip, 0, windBias)
    }
  }
}

function buildCordyceps(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.7, 1.4)
  const hTot = H * sLen
  const mode = spec.mode ?? 'antler'

  if (mode === 'antler' || mode === 'stag') {
    const plan = ctx.once('plan', r => r.weighted({ erupt: 1.1, rearing: 1.0, twin: 1.0 }))
    const isStag = mode === 'stag'
    const yaw = rng.range(0, TAU)
    abyssalAnchor(ctx, m, H, H * 0.1, 'mound')

    const huskDefs = plan === 'twin'
      ? [
          { pos: [-Math.cos(yaw) * H * 0.14, 0, -Math.sin(yaw) * H * 0.14], len: H * 0.42, rad: H * 0.13, yaw, tilt: 0, stalks: isStag ? 3 : 2 },
          { pos: [Math.cos(yaw) * H * 0.16, 0, Math.sin(yaw) * H * 0.16], len: H * 0.34, rad: H * 0.11, yaw: yaw + 1.8, tilt: 0.15, stalks: 2 },
        ]
      : [{ pos: [0, 0, 0], len: H * (isStag ? 0.52 : 0.45), rad: H * (isStag ? 0.16 : 0.135), yaw, tilt: plan === 'rearing' ? 0.42 : 0, stalks: isStag ? 4 : 3 }]

    const windBias = plan === 'rearing' ? [Math.cos(yaw) * 0.12, 0.05, Math.sin(yaw) * 0.12] : [0, 0, 0]
    for (let hi = 0; hi < huskDefs.length; hi++) {
      const hd = huskDefs[hi]
      const { evalHusk, nv } = drawInsectHusk(ctx, m, hd.pos, hd.len, hd.rad, hd.yaw, false, hd.tilt)
      for (let i = 0; i < hd.stalks; i++) {
        const u = hd.stalks > 1 ? i / (hd.stalks - 1) : 0.5
        const vSeam = Math.round(mix(0.28, 0.74, u) * nv) / nv
        const rootPt = evalHusk(0.25, vSeam)
        const spreadA = hd.yaw + (i - (hd.stalks - 1) * 0.5) * 0.78 + rng.range(-0.22, 0.22)
        const dir = norm([Math.cos(spreadA) * 0.4, 0.9, Math.sin(spreadA) * 0.4])
        const brLen = hTot * (isStag ? 0.48 : 0.62) * rng.range(0.8, 1.15) * (hi === 0 ? 1 : 0.76)
        drawCordycepsBranch(ctx, m, rootPt, dir, brLen, H * 0.032 * tipS, 0, isStag ? 2 : 1, 0, 0.24, (hi * 0.3 + i * 0.2) % 1, true, 0.18, windBias)
      }
    }
  } else if (mode === 'chrysalis') {
    const plan = ctx.once('plan', r => r.weighted({ tower: 1, leaning: 1, cluster: 1 }))
    const yaw = rng.range(0, TAU)
    abyssalAnchor(ctx, m, H, H * 0.12, plan === 'cluster' ? 'mound' : 'sprawl')
    const pods = plan === 'cluster'
      ? [
          { pos: [0, 0, 0], sc: 1.0, tilt: 0, towers: 4 },
          { pos: [Math.cos(yaw) * H * 0.24, 0, Math.sin(yaw) * H * 0.24], sc: 0.68, tilt: 0.18, towers: 2 },
          { pos: [Math.cos(yaw + 2.5) * H * 0.22, 0, Math.sin(yaw + 2.5) * H * 0.22], sc: 0.58, tilt: -0.15, towers: 2 },
        ]
      : [{ pos: [0, 0, 0], sc: 1.0, tilt: plan === 'leaning' ? 0.28 : 0, towers: spec.towers ?? 5 }]

    for (let pi = 0; pi < pods.length; pi++) {
      const pd = pods[pi]
      const huskH = hTot * 0.42 * pd.sc, huskR = H * 0.18 * pd.sc * tipS
      drawInsectHusk(ctx, m, pd.pos, huskH, huskR, yaw + pi * 1.4, true, pd.tilt)
      for (let i = 0; i < pd.towers; i++) {
        const a = yaw + i * GOLDEN
        const r = i === 0 ? 0 : huskR * 0.36
        const start = [pd.pos[0] + Math.cos(a) * r, 0, pd.pos[2] + Math.sin(a) * r]
        const dir = norm([Math.cos(a) * (i === 0 ? 0.06 : 0.28) + pd.tilt * 0.5, 0.94, Math.sin(a) * (i === 0 ? 0.06 : 0.28)])
        const lenT = hTot * pd.sc * (i === 0 ? 0.95 : rng.range(0.7, 0.88))
        drawCordycepsBranch(ctx, m, start, dir, lenT, H * (i === 0 ? 0.044 : 0.032) * pd.sc * tipS, 0, 1, 0, 0.26, (pi * 0.3 + i * 0.18) % 1, true, 0.55)
      }
    }
  } else {
    // 'sporehorn': 3 plans (cluster, colossus, arch)
    const plan = ctx.once('plan', r => r.weighted({ cluster: 1, colossus: 1, arch: 1 }))
    const yaw = rng.range(0, TAU)
    const shells = plan === 'arch' ? 2 : 3
    const origins = []
    for (let s = 0; s < shells; s++) {
      const sa = yaw + (plan === 'arch' ? s * Math.PI : s * GOLDEN + 0.5)
      const sr = (s === 0 && plan !== 'arch') ? 0 : H * (plan === 'arch' ? 0.24 : 0.22)
      const pos = [Math.cos(sa) * sr, 0, Math.sin(sa) * sr]
      origins.push(pos)
      const sc = plan === 'colossus' ? (s === 0 ? 1.2 : 0.62) : (s === 0 ? 1.0 : rng.range(0.72, 0.88))
      const { evalHusk, nv } = drawInsectHusk(ctx, m, pos, H * 0.32 * sc, H * 0.12 * sc, sa + 1.1, false)
      const seamPt = evalHusk(0.25, Math.round(0.5 * nv) / nv)
      const hornH = hTot * (plan === 'colossus' ? (s === 0 ? 0.96 : 0.46) : (s === 0 ? 0.84 : rng.range(0.56, 0.74)))
      const ph = s * 0.27, N = ctx.k(14, 10)
      const pts = [seamPt]
      for (let k = 1; k <= N; k++) {
        const t = k / N
        const archIn = plan === 'arch' ? -Math.cos(sa) * sr * t * 0.85 : 0
        const archInZ = plan === 'arch' ? -Math.sin(sa) * sr * t * 0.85 : 0
        const twistA = sa + t * 2.4
        pts.push([seamPt[0] + archIn + Math.cos(twistA) * H * 0.072 * t, seamPt[1] + t * hornH, seamPt[2] + archInZ + Math.sin(twistA) * H * 0.072 * t])
      }
      drawStemTube(m, pts, {
        sides: ctx.sides(9), twist: 2.5, cap: 'round',
        radius: t => H * 0.044 * sc * mix(1.05, 0.56, t) * (1 + 0.55 * Math.sin(Math.PI * smooth(0.55, 1, t))),
        section: (a, t) => 1 + 0.18 * Math.cos(a * 5) * smooth(0.15, 0.9, t),
        flexFn: t => smooth(0.15, 1, t) * 0.24, ph,
        paint: (t, a, p) => {
          const tipG = smooth(0.62, 0.96, t)
          const { col, ao } = organInk(ctx, m, mixc(pal.stemAt(0.2 + t * 0.5), pal.discAt(0.75), tipG), p, t, 0.45 + 0.55 * t, 9)
          m.skin(0.38 + tipG * 0.4, 0.78, 0.14).ink(col, ao).glow(tipG > 0.12 ? pal.glow2 : null, tipG * 0.72 * lit)
        },
      })
      const top = pts[N], vCount = ctx.k(5, 3)
      for (let v = 0; v < vCount; v++) {
        const va = (v / vCount) * TAU + s
        const vLen = Math.min(hornH * rng.range(0.32, 0.46), Math.max(H * 0.15, top[1] - H * 0.08))
        const p1 = add(top, [Math.cos(va) * H * 0.07, -vLen * 0.22, Math.sin(va) * H * 0.07])
        const p2 = add(top, [Math.cos(va) * H * 0.11, -vLen * 0.58, Math.sin(va) * H * 0.11])
        const p3 = add(top, [Math.cos(va + 0.35) * H * 0.08, -vLen, Math.sin(va + 0.35) * H * 0.08])
        drawStemTube(m, [top, p1, p2, p3], {
          sides: 3, cap: 'point', radius: t => H * mix(0.008, 0.0024, t),
          flexFn: () => 0.24, ph, amp: H * 0.016, flexPh: ph + v * 0.19, alongFn: t => smooth(0.48, 1, t) ** 2,
          paint: t => m.skin(0.75, 0.92, 0.22).ink(pal.threadAt(t), 0.7 + 0.3 * t).glow(t > 0.55 ? pal.glow : null, smooth(0.55, 1, t) * 0.78 * lit),
        })
      }
    }
    abyssalAnchor(ctx, m, H, H * 0.095, 'sprawl', origins)
  }
}

// ============================================================================
// 5. SIPHONOPHORE COLONIAL CURTAINS (`siphonophore`)
// HERO GLASS FIX: crystal-clear glass float bells (0 broad glow!) with glowing
// internal gas-gland core & rhythmic focal zooid beads!
// ============================================================================
function drawSiphonBell(ctx, m, apexPos, R, bellH, bindFlex, ph, opts = {}) {
  const { rng, pal, lit } = ctx
  const curtainCount = opts.curtains ?? ctx.k(10, 6)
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
    const flute = 1 + 0.09 * Math.cos(a * ribs) * (1 - v * 0.7)
    const crestLift = crest ? Math.pow(Math.abs(Math.cos(a)), 6) * bellH * 0.3 * smooth(0.55, 1, v) : 0
    return [
      apexPos[0] + Math.cos(a) * R * profile * flare * flute,
      apexPos[1] - (1 - v) * bellH + crestLift,
      apexPos[2] + Math.sin(a) * R * profile * flare * flute,
    ]
  }

  // Crystal-clear outer gas-float bell (soft=0.97, ZERO broad washout glow — only crisp rim & fine meridian ribs!)
  m.at().root(apexPos, UP, false).bind(bindFlex, ph).flex(0)
  surface(m, nu, nv, evalBell, {
    loop: true, glass: true,
    paint: (u, v, p) => {
      const ribG = Math.pow(Math.abs(Math.cos(u * TAU * (ribs * 0.5))), 14)
      const rimG = smooth(0.16, 0, v)
      const col = mixc(scaleC(pal.base, 0.75), pal.discAt(0.28 + v * 0.45), 0.35 + rimG * 0.45)
      m.root(p, UP, false).bind(bindFlex, ph).flex(0)
        .skin(0.97, 0.98, 0.48)
        .ink(col, 0.75 + 0.25 * v)
        .glow((ribG > 0.35 || rimG > 0.2) ? (rimG > 0.35 ? pal.glow2 : pal.glow) : null, (ribG * 0.28 + rimG * 0.42) * lit)
    },
  })

  // Vivid glowing internal pneumatophore gas-gland core hanging cleanly from apexPos
  const glandBot = [apexPos[0], apexPos[1] - bellH * 0.72, apexPos[2]]
  drawStemTube(m, [apexPos, lerp(apexPos, glandBot, 0.5), glandBot], {
    sides: ctx.sides(7), cap: 'round', radius: t => R * (0.14 + 0.26 * Math.sin(t * Math.PI)),
    flexFn: () => bindFlex, ph,
    paint: t => m.skin(0.78, 0.95, 0.3).ink(mixc(pal.throat, pal.tip, t), 0.8).glow(pal.glow2, (0.55 + 0.35 * Math.sin(t * Math.PI)) * lit),
  })

  const curtainAmp = isDrift ? R * 0.045 : R * 0.095
  const alongMax = isDrift ? 0.15 : 0.72
  for (let i = 0; i < curtainCount; i++) {
    const u = i / curtainCount, isOuter = i % 2 === 0
    const p0 = isOuter ? evalBell(u, 0) : glandBot
    const cLen = curtainLen * (isOuter ? rng.range(0.78, 1.0) : rng.range(0.52, 0.78))
    const segs = ctx.k(10, 7), pts = [p0], a = u * TAU
    const swayDir = isOuter ? rng.range(0.14, 0.24) : rng.range(0.12, 0.22)
    for (let k = 1; k <= segs; k++) {
      const t = k / segs
      pts.push([p0[0] + Math.cos(a + t * 1.6) * R * swayDir * t + Math.sin(t * 7 + i) * R * 0.05 * t, p0[1] - t * cLen, p0[2] + Math.sin(a + t * 1.6) * R * swayDir * t + Math.cos(t * 6 + i) * R * 0.05 * t])
    }
    const beadFreq = isOuter ? 9 : 6
    drawStemTube(m, pts, {
      sides: 4, cap: 'point',
      radius: t => R * mix(0.052, 0.017, t) * (1 + 1.4 * Math.pow(Math.abs(Math.sin(t * beadFreq * Math.PI)), 6)),
      flexFn: () => bindFlex, ph, amp: curtainAmp, flexPh: ph + i * 0.13,
      alongFn: t => (smooth(0.45, 1, t) ** 2) * alongMax,
      paint: t => {
        const bead = Math.pow(Math.abs(Math.sin(t * beadFreq * Math.PI)), 8)
        m.skin(0.75, 0.94, 0.35).ink(mixc(pal.threadAt(t), pal.tip, bead * 0.65), 0.6 + 0.4 * bead).glow(bead > 0.3 ? pal.glow2 : null, bead * 0.85 * lit)
      },
    })
  }
}

function buildSiphonophore(ctx, m, spec) {
  const { rng, g, pal, lit, height: H } = ctx
  const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
  const tipS = clamp(g.tipSize ?? 1, 0.7, 1.4)
  const hTot = H * sLen
  const mode = spec.mode ?? 'physonect'
  const stemFlex = spec.stemFlex ?? 0.25
  const yaw = rng.range(0, TAU)

  if (mode === 'physonect') {
    const plan = ctx.once('plan', r => r.weighted({ colony: 1, spiral: 1, plume: 1 }))
    const floatR = H * (plan === 'plume' ? 0.3 : 0.24) * tipS
    const floatH = H * 0.24 * tipS
    const topY = Math.max(hTot * 0.92, floatH * 2.8)
    ctx.body = { c: [0, topY * 0.58, 0], r: H * 0.48 }

    const stolonBotY = topY * 0.42, sN = 12
    const stolonPts = Array.from({ length: sN + 1 }, (_, k) => {
      const t = k / sN
      const rad = plan === 'spiral' ? H * 0.08 * t : H * 0.03 * t
      return [Math.sin(t * (plan === 'spiral' ? TAU * 1.2 : 3.2) + yaw) * rad, mix(topY, stolonBotY, t), Math.cos(t * (plan === 'spiral' ? TAU * 1.2 : 2.7) + yaw) * rad]
    })
    drawStemTube(m, stolonPts, {
      sides: 6, cap: 'round', radius: t => H * mix(0.022, 0.013, t), flexFn: () => 0.12, ph: 0,
      paint: t => m.skin(0.68, 0.9, 0.3).ink(mixc(pal.stemAt(0.4), pal.tip, t), 0.75).glow(pal.glow2, (0.35 + 0.3 * t) * lit),
    })
    drawSiphonBell(ctx, m, stolonPts[0], floatR, floatH, 0.12, 0, {
      crest: true, ribs: 10, curtains: ctx.k(plan === 'plume' ? 14 : 11, 8), curtainLen: topY * 0.58, isDrift: true,
    })
    const nPairs = plan === 'plume' ? 2 : (spec.nectophores ?? 3)
    for (let p = 0; p < nPairs; p++) {
      const idx = Math.round(mix(0.35, 0.9, p / Math.max(1, nPairs - 1)) * sN)
      const sp = stolonPts[idx], bR = floatR * mix(0.55, 0.38, p / Math.max(1, nPairs - 1)), bAngle = yaw + p * 1.45
      for (const sgn of [-1, 1]) {
        const bellPos = add(sp, [Math.cos(bAngle) * sgn * bR * 0.88, 0, Math.sin(bAngle) * sgn * bR * 0.88])
        drawStemTube(m, [sp, lerp(sp, bellPos, 0.5), bellPos], {
          sides: 4, cap: 'round', radius: () => H * 0.012, flexFn: () => 0.12, ph: 0,
          paint: () => m.skin(0.75, 0.9, 0.25).ink(pal.tip, 0.8).glow(pal.glow, 0.45 * lit),
        })
        drawSiphonBell(ctx, m, bellPos, bR, bR * 1.05, 0.12, p * 0.18 + (sgn > 0 ? 0.09 : 0), {
          ribs: 6, curtains: ctx.k(4, 4), curtainLen: topY * 0.28, isDrift: true,
        })
      }
    }
  } else if (mode === 'zooidveil') {
    const plan = ctx.once('plan', r => r.weighted({ lantern: 1, twin: 1, cascade: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.11, 'holdfast')
    const N = ctx.k(16, 10)
    const archR = H * (plan === 'cascade' ? 0.34 : 0.24) * rng.range(0.85, 1.15)
    const stalkH = Math.max(hTot * (plan === 'cascade' ? 0.72 : 0.86), H * 0.62)
    const stalkPts = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N
      return [Math.cos(yaw) * Math.sin(t * Math.PI * 0.65) * archR, t * stalkH + Math.sin(t * Math.PI) * H * 0.12, Math.sin(yaw) * Math.sin(t * Math.PI * 0.65) * archR]
    })
    drawStemTube(m, stalkPts, {
      sides: ctx.sides(8), cap: 'round', radius: t => H * 0.032 * (1 + 0.65 * smooth(0.16, 0, t)) * mix(1.0, 0.6, t), flexFn: t => t * stemFlex, ph: 0,
      paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.5), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
    })
    const top = stalkPts[N]
    drawSiphonBell(ctx, m, top, H * (plan === 'cascade' ? 0.36 : 0.29) * tipS, H * 0.24 * tipS, stemFlex, 0, {
      crest: true, ribs: 10, curtains: ctx.k(14, 8), curtainLen: top[1] * 0.58, isDrift: false,
    })
    if (plan === 'twin') {
      const fPt = stalkPts[Math.round(N * 0.56)], a2 = yaw + Math.PI * 0.85
      const end2 = add(fPt, [Math.cos(a2) * H * 0.26, H * 0.22, Math.sin(a2) * H * 0.26])
      drawStemTube(m, [fPt, lerp(fPt, end2, 0.5), end2], {
        sides: 6, cap: 'round', radius: t => H * mix(0.022, 0.014, t), flexFn: t => mix(0.56 * stemFlex, stemFlex, t), ph: 0.2,
        paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.35 + t * 0.4), p, t, 0.6 + 0.4 * t, 9); m.skin(0.55, 0.85, 0.28).ink(col, ao).glow() },
      })
      drawSiphonBell(ctx, m, end2, H * 0.2 * tipS, H * 0.18 * tipS, stemFlex, 0.2, { ribs: 8, curtains: ctx.k(8, 6), curtainLen: end2[1] * 0.52, isDrift: false })
    }
  } else if (mode === 'nectochain') {
    const plan = ctx.once('plan', r => r.weighted({ ribbon: 1, helix: 1, arc: 1 }))
    const count = spec.nectophores ?? 5, N = ctx.k(20, 12), baseLift = Math.max(hTot, H * 0.85)
    const chainPts = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N
      if (plan === 'helix') {
        const a = yaw + t * TAU * 1.25
        return [Math.cos(a) * H * 0.24, mix(baseLift * 0.94, baseLift * 0.36, t), Math.sin(a) * H * 0.24]
      }
      if (plan === 'arc') {
        const a = (t - 0.5) * Math.PI * 1.15
        return [Math.sin(a) * H * 0.38, baseLift * 0.52 + Math.cos(a) * H * 0.34, Math.sin(a * 2) * H * 0.1]
      }
      return [(t - 0.5) * H * 0.68, mix(baseLift * 0.9, baseLift * 0.48, t) + Math.sin(t * TAU) * H * 0.07, Math.sin(t * Math.PI * 1.6) * H * 0.18]
    })
    ctx.body = { c: [0, baseLift * 0.64, 0], r: H * 0.52 }
    drawStemTube(m, chainPts, {
      sides: 6, cap: 'round', radius: t => H * 0.017 * (0.7 + 0.4 * Math.sin(t * Math.PI)), flexFn: () => 0.14, ph: 0,
      paint: t => m.skin(0.72, 0.94, 0.4).ink(pal.tip, 0.85).glow(pal.glow2, (0.4 + 0.35 * Math.sin(t * Math.PI)) * lit),
    })
    for (let i = 0; i < count; i++) {
      const idx = Math.round(mix(0.06, 0.94, i / Math.max(1, count - 1)) * N)
      const p = chainPts[idx], sc = mix(1.06, 0.66, i / Math.max(1, count - 1))
      drawSiphonBell(ctx, m, p, H * 0.15 * sc * tipS, H * 0.19 * sc * tipS, 0.14, i * 0.16, {
        crest: i === 0, ribs: 6, curtains: ctx.k(6, 4), curtainLen: baseLift * 0.32 * sc, isDrift: true,
      })
    }
  } else {
    // 'chandelier': 3 plans (pagoda, willow, spiral)
    const plan = ctx.once('plan', r => r.weighted({ pagoda: 1, willow: 1, spiral: 1 }))
    abyssalAnchor(ctx, m, H, H * 0.12, 'holdfast')
    const N = ctx.k(16, 10), mastH = Math.max(hTot * 0.92, H * 0.72)
    const mastPts = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N
      return [Math.sin(t * 2.2 + yaw) * H * 0.05 * t, t * mastH, Math.cos(t * 1.9 + yaw) * H * 0.05 * t]
    })
    drawStemTube(m, mastPts, {
      sides: ctx.sides(9), cap: 'round', radius: t => H * 0.038 * (1 + 0.65 * smooth(0.16, 0, t)) * mix(1.0, 0.45, t), flexFn: t => t * stemFlex, ph: 0,
      paint: (t, a, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.2 + t * 0.5), p, t, 0.55 + 0.45 * t, 9); m.skin(0.55, 0.86, 0.3).ink(col, ao).glow() },
    })
    drawSiphonBell(ctx, m, mastPts[N], H * 0.22 * tipS, H * 0.2 * tipS, stemFlex, 0, {
      crest: true, ribs: 8, curtains: ctx.k(8, 6), curtainLen: mastH * 0.36, isDrift: false,
    })

    if (plan === 'spiral') {
      for (let i = 0; i < 6; i++) {
        const t = mix(0.32, 0.84, i / 5), hubIdx = Math.round(t * N), hub = mastPts[hubIdx], hubFlex = (hubIdx / N) * stemFlex
        const a = yaw + i * 1.15, reach = H * mix(0.4, 0.22, i / 5)
        const pMid = add(hub, [Math.cos(a) * reach * 0.55, H * 0.08, Math.sin(a) * reach * 0.55])
        const pEnd = add(hub, [Math.cos(a) * reach, H * 0.02, Math.sin(a) * reach])
        drawStemTube(m, [hub, pMid, pEnd], {
          sides: 5, cap: 'round', radius: s => H * mix(0.016, 0.009, s), flexFn: () => hubFlex, ph: 0,
          paint: (s, ang, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.4 + s * 0.4), p, s, 0.6 + 0.4 * s, 9); m.skin(0.6, 0.88, 0.3).ink(col, ao).glow() },
        })
        drawSiphonBell(ctx, m, pEnd, H * mix(0.14, 0.1, i / 5) * tipS, H * 0.13 * tipS, hubFlex, i * 0.16, {
          ribs: 6, curtains: ctx.k(6, 4), curtainLen: mastH * 0.28, isDrift: false,
        })
      }
    } else {
      const tiers = [
        { t: 0.7, count: plan === 'willow' ? 5 : 4, reach: H * (plan === 'willow' ? 0.42 : 0.32), bellR: H * 0.13 * tipS, drop: mastH * 0.32, rot: yaw },
        { t: 0.5, count: 5, reach: H * 0.4, bellR: H * 0.115 * tipS, drop: mastH * 0.25, rot: yaw + 0.7 },
      ]
      for (let ti = 0; ti < tiers.length; ti++) {
        const tr = tiers[ti], hubIdx = Math.round(tr.t * N), hub = mastPts[hubIdx], hubFlex = (hubIdx / N) * stemFlex
        for (let i = 0; i < tr.count; i++) {
          const a = tr.rot + (i / tr.count) * TAU
          const pMid = add(hub, [Math.cos(a) * tr.reach * 0.58, H * (plan === 'willow' ? 0.14 : 0.09), Math.sin(a) * tr.reach * 0.58])
          const pEnd = add(hub, [Math.cos(a) * tr.reach, H * (plan === 'willow' ? -0.06 : 0.02), Math.sin(a) * tr.reach])
          drawStemTube(m, [hub, pMid, pEnd], {
            sides: 5, cap: 'round', radius: s => H * mix(0.016, 0.009, s), flexFn: () => hubFlex, ph: 0,
            paint: (s, ang, p) => { const { col, ao } = organInk(ctx, m, pal.stemAt(0.4 + s * 0.4), p, s, 0.6 + 0.4 * s, 9); m.skin(0.6, 0.88, 0.3).ink(col, ao).glow() },
          })
          drawSiphonBell(ctx, m, pEnd, tr.bellR, tr.bellR * 1.05, hubFlex, ti * 0.3 + i * 0.15, {
            ribs: 6, curtains: ctx.k(6, 4), curtainLen: tr.drop, isDrift: false,
          })
        }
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
