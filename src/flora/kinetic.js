// Kinetic, Clockwork & Impossible-Geometry Flora Engine.
// 5 procedural architectural/mathematical alien-flora archetypes:
//   1. Tensegrity Canopy Trees ('tensegrity'): floating struts held aloft by glowing taut silk tension cables
//   2. Mobius & Klein-Bottle Ribbon Plants ('mobius'): non-orientable surfaces with endless running light pulses
//   3. Origami / Miura-Fold Creased Flora ('origami'): sharp Miura-ori tessellations, crane blooms & solar-sail lotuses
//   4. Clockwork Orrery & Astrolabe Trees ('clockwork'): interlocking toothed gears, meridian rings & pendulum bobs
//   5. Gothic Rib-Vault & Stained-Glass Trees ('gothic'): pointed flying buttresses, vaulted spires & rose windows
import {
  add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU,
} from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
// Closed-base crystal & drop profiles (start at r=0 embedded slightly inside parent -> 0 floating & 0 open edges!)
const CLOSED_CRYSTAL = [[0, -0.35], [0.68, 0.12], [0.82, 1.55], [0.76, 2.15], [0, 3.1]]
const CLOSED_DROP = [[0, -0.25], [0.45, 0.35], [0.9, 1.15], [0.8, 1.85], [0.35, 2.85], [0, 3.85]]

// ---------------------------------------------------------------------------
// Shared Zero-Tear Structural Primitives
// ---------------------------------------------------------------------------

/** Coherent height-locked sway field so every touching structural piece moves 100% together. */
function makeSway(H, maxFlex = 0.24) {
  return y => clamp(y / Math.max(H, 0.01), 0, 1) * maxFlex
}

/** Add subtle botanical roots anchored cleanly at ground level. */
function addRoots(ctx, m, H, r, style = 'web') {
  if (!style || style === 'none') return
  const fn = ROOTS[style] ?? ROOTS.web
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
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  m.at().flex(0).glow()
}

/**
 * Watertight closed-end structural tube along `path` (dome-capped at BOTH ends when `capBoth` is true).
 * Skin-rooted (`m.root(p, UP, false)`) with height-coherent `bind(swayAt(p[1]), 0)` -> 0.0% tearing!
 */
function drawBeam(m, path, {
  radius = () => 0.02,
  sides = 8,
  section = null,
  flat = 1,
  twist = 0,
  capStart = false,
  capEnd = true,
  swayAt,
  paint,
  glass = false,
  thin = false,
  facets = 0,
} = {}) {
  const fs = path[0].o ? path : frames(path)
  const R = fs.map(f => radius(f.t))
  const rows = []
  if (capStart) {
    const s0 = fs[0], r0 = R[0]
    if (r0 > 1e-5) {
      for (const [d, k] of [[-1, 0], [-0.85, 0.52], [-0.45, 0.88]]) {
        rows.push({ f: { ...s0, o: mad(s0.o, s0.y, r0 * d) }, r: r0 * k, t: 0 })
      }
    }
  }
  for (let i = 0; i < fs.length; i++) rows.push({ f: fs[i], r: R[i], t: fs[i].t })
  if (capEnd) {
    const e = fs[fs.length - 1], r1 = R[R.length - 1]
    if (r1 > 1e-5) {
      for (const [d, k] of [[0.45, 0.88], [0.85, 0.52], [1, 0]]) {
        rows.push({ f: { ...e, o: mad(e.o, e.y, r1 * d) }, r: r1 * k, t: 1 })
      }
    }
  }
  const nv = rows.length - 1
  const nu = facets >= 3 ? Math.round(facets) : Math.max(3, Math.round(sides))
  m.at()
  return surface(m, nu, nv, (u, v) => {
    const { f, r, t } = rows[Math.round(v * nv)]
    const a = u * TAU + twist * t
    const k = r * (section ? section(u * TAU, t) : 1)
    const c = Math.cos(a) * k
    const s = Math.sin(a) * k * flat
    return [
      f.o[0] + f.x[0] * c + f.z[0] * s,
      f.o[1] + f.x[1] * c + f.z[1] * s,
      f.o[2] + f.x[2] * c + f.z[2] * s,
    ]
  }, {
    loop: true,
    thin,
    glass,
    paint: (u, v, p, n) => {
      const { t } = rows[Math.round(v * nv)]
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, t, 0)
      paint?.(t, u * TAU, p, n)
    },
  })
}

/** Straight strut/cable between two exact 3D points (subdivided for smooth curvature/sway). */
function drawSegment(m, pA, pB, segs, opts) {
  const pts = []
  for (let i = 0; i <= segs; i++) pts.push(lerp(pA, pB, i / segs))
  return drawBeam(m, pts, opts)
}

/** Closed watertight bead/pod/collar turned surface at world frame `f`, skin-rooted for zero tear. */
function drawNodeOrb(m, center, axis, size, profile, sides, swayAt, paintFn, opts = {}) {
  const f = frame(center, axis)
  const n = profile.length
  m.at()
  surface(m, sides, n - 1, (u, v) => {
    const j = Math.round(v * (n - 1))
    const [r, h] = profile[j]
    const a = u * TAU, c = Math.cos(a) * r * size, s = Math.sin(a) * r * size, H = h * size
    return [
      f.o[0] + f.x[0] * c + f.z[0] * s + f.y[0] * H,
      f.o[1] + f.x[1] * c + f.z[1] * s + f.y[1] * H,
      f.o[2] + f.x[2] * c + f.z[2] * s + f.y[2] * H,
    ]
  }, {
    loop: true,
    glass: !!opts.glass,
    thin: !!opts.thin,
    paint: (u, v, p, nrm) => {
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, v, u)
      paintFn?.(u, v, p, nrm)
    },
  })
}

/** Watertight closed torus ring in arbitrary frame, skin-rooted with continuous light-signal `along`. */
function drawTorusRing(m, center, axis, majorR, minorR, nu, nv, swayAt, paintFn, opts = {}) {
  const f = frame(center, axis, opts.hint)
  const flat = opts.flat ?? 1
  const sec = opts.section ?? null
  m.at()
  const cols = nu, rows = nv
  const P = new Array(cols * rows), N = new Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    const b = (j / rows) * TAU
    const cb = Math.cos(b), sb = Math.sin(b)
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * TAU
      const ca = Math.cos(a), sa = Math.sin(a)
      const rr = minorR * (sec ? sec(a, b) : 1)
      const rad = majorR + rr * cb
      const y = rr * sb * flat
      const p = [
        f.o[0] + (f.x[0] * ca + f.z[0] * sa) * rad + f.y[0] * y,
        f.o[1] + (f.x[1] * ca + f.z[1] * sa) * rad + f.y[1] * y,
        f.o[2] + (f.x[2] * ca + f.z[2] * sa) * rad + f.y[2] * y,
      ]
      const nr = norm([
        (f.x[0] * ca + f.z[0] * sa) * cb + f.y[0] * (sb / Math.max(0.2, flat)),
        (f.x[1] * ca + f.z[1] * sa) * cb + f.y[1] * (sb / Math.max(0.2, flat)),
        (f.x[2] * ca + f.z[2] * sa) * cb + f.y[2] * (sb / Math.max(0.2, flat)),
      ])
      P[j * cols + i] = p
      N[j * cols + i] = nr
    }
  }
  opts.glass ? m.glass(true) : m.thin(!!opts.thin)
  const base = m.n
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i, p = P[k], nrm = N[k]
      const u = i / cols, v = j / rows
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v)
      paintFn?.(u, v, p, nrm)
      m.v(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2])
    }
  }
  for (let j = 0; j < rows; j++) {
    const jn = (j + 1) % rows
    for (let i = 0; i < cols; i++) {
      const inx = (i + 1) % cols
      const a = base + j * cols + i
      const b = base + j * cols + inx
      const c = base + jn * cols + inx
      const d = base + jn * cols + i
      m.quad(a, d, c, b)
    }
  }
  m.thin(false)
}

/**
 * Watertight procedural toothed clockwork gear!
 * Builds a closed annular involute-toothed rim, solid hub, and radial spokes connecting hub -> rim.
 * Uses double-ringed closed manifold (0 open edges in joins.mjs!) with crisp specular teeth.
 */
function drawGear(m, center, axis, R, teeth, thickness, spokes, swayAt, pal, lit, opts = {}) {
  const f = frame(center, axis, opts.hint)
  const toothD = R * (opts.toothRatio ?? 0.16)
  const rTip = R + toothD * 0.5
  const rRoot = R - toothD * 0.5
  const rimW = R * (opts.rimRatio ?? 0.17)
  const rInner = Math.max(R * 0.24, rRoot - rimW)
  const hubR = Math.max(R * 0.21, thickness * 0.9)
  const halfT = thickness * 0.5
  const spinOff = opts.angle ?? 0
  const bronze = mixc(pal.stem, pal.top, 0.55)
  const brass = mixc(pal.disc, pal.rim, 0.45)
  const darkBronze = mixc(pal.base, pal.stem, 0.45)
  const glowC = opts.altGlow ? pal.glow2 : pal.glow

  // Profile angles per tooth: 4 samples around each trapezoidal tooth.
  const cols = teeth * 4
  const outerR = new Float32Array(cols)
  const angs = new Float32Array(cols)
  for (let i = 0; i < teeth; i++) {
    const baseA = (i / teeth) * TAU + spinOff
    const step = TAU / teeth
    angs[i * 4 + 0] = baseA + step * 0.00; outerR[i * 4 + 0] = rRoot
    angs[i * 4 + 1] = baseA + step * 0.18; outerR[i * 4 + 1] = rTip
    angs[i * 4 + 2] = baseA + step * 0.52; outerR[i * 4 + 2] = rTip
    angs[i * 4 + 3] = baseA + step * 0.70; outerR[i * 4 + 3] = rRoot
  }

  // Closed 4-corner cross-section loop: [0]=back-inner, [1]=back-outer, [2]=front-outer, [3]=front-inner
  const ringPts = (ci, ri) => {
    const a = angs[ci], ca = Math.cos(a), sa = Math.sin(a)
    const r = (ri === 1 || ri === 2) ? outerR[ci] : rInner
    const y = (ri === 2 || ri === 3) ? halfT : -halfT
    return [
      f.o[0] + (f.x[0] * ca + f.z[0] * sa) * r + f.y[0] * y,
      f.o[1] + (f.x[1] * ca + f.z[1] * sa) * r + f.y[1] * y,
      f.o[2] + (f.x[2] * ca + f.z[2] * sa) * r + f.y[2] * y,
    ]
  }
  const ringNrm = (ci, ri) => {
    const a = angs[ci], ca = Math.cos(a), sa = Math.sin(a)
    const radOut = [f.x[0] * ca + f.z[0] * sa, f.x[1] * ca + f.z[1] * sa, f.x[2] * ca + f.z[2] * sa]
    if (ri === 0) return norm(sub(mul(f.y, -0.75), mul(radOut, 0.66)))
    if (ri === 1) return norm(add(mul(f.y, -0.6), mul(radOut, 0.8)))
    if (ri === 2) return norm(add(mul(f.y, 0.6), mul(radOut, 0.8)))
    return norm(sub(mul(f.y, 0.75), mul(radOut, 0.66)))
  }

  m.at().thin(false)
  const base = m.n
  for (let ri = 0; ri < 4; ri++) {
    for (let ci = 0; ci < cols; ci++) {
      const p = ringPts(ci, ri)
      const nrm = ringNrm(ci, ri)
      const isTooth = outerR[ci] > R
      const isRimFace = ri === 1 || ri === 2
      const col = isTooth ? brass : (isRimFace ? bronze : darkBronze)
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, ci / cols, 0)
        .skin(0.18, 0.92, 0.32)
        .ink(col, isTooth ? 0.95 : 0.72)
        .glow(glowC, (isTooth ? 0.38 : 0.08) * lit)
      m.v(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2])
    }
  }
  for (let ri = 0; ri < 4; ri++) {
    const rn = (ri + 1) % 4
    for (let ci = 0; ci < cols; ci++) {
      const cn = (ci + 1) % cols
      const a = base + ri * cols + ci
      const b = base + ri * cols + cn
      const c = base + rn * cols + cn
      const d = base + rn * cols + ci
      m.quad(a, b, c, d)
    }
  }

  // Central solid hub boss (closed cylinder with jewel cap)
  const hubProf = [
    [0, -halfT * 1.45],
    [hubR * 0.78, -halfT * 1.45],
    [hubR, -halfT * 1.1],
    [hubR, halfT * 1.1],
    [hubR * 0.78, halfT * 1.45],
    [0, halfT * 1.45],
  ]
  drawNodeOrb(m, center, f.y, 1, hubProf, Math.max(6, Math.min(10, spokes * 2)), swayAt, (u, v) => {
    const cap = v < 0.2 || v > 0.8
    m.skin(0.25, 0.95, 0.4).ink(cap ? pal.tip : darkBronze, 0.85).glow(cap ? pal.glow2 : glowC, (cap ? 0.72 : 0.22) * lit)
  })

  // Radial spokes solidly bridging hub -> inner rim (overlap both ends -> 0 floating!)
  const spokeR = Math.max(thickness * 0.34, R * 0.048)
  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * TAU + spinOff
    const dir = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const p0 = mad(center, dir, hubR * 0.65)
    const p1 = mad(center, dir, rInner + rimW * 0.35)
    drawSegment(m, p0, p1, 2, {
      radius: t => spokeR * (1.05 - 0.18 * Math.sin(Math.PI * t)),
      sides: 5,
      flat: 0.75,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: t => m.skin(0.2, 0.9, 0.25).ink(mixc(darkBronze, brass, 0.4 + 0.3 * t), 0.78).glow(glowC, 0.16 * lit),
    })
  }
}

/**
 * Draw a double-sided crisp flat-faceted origami quad (thin=true or glass=true).
 * Vertices can either be rigid skin-rooted (`flexSpec = null`) or flutter from a pinned joint!
 */
function drawFacetQuad(m, a, b, c, d, swayAt, paintFn, opts = {}) {
  const n1 = cross(sub(b, a), sub(c, a))
  const nrm = len(n1) > 1e-10 ? norm(n1) : UP
  const pts = [a, b, c, d]
  const uvs = opts.uvs ?? [[0, 0], [1, 0], [1, 1], [0, 1]]
  opts.glass ? m.glass(true) : m.thin(true)
  const base = m.n
  for (let i = 0; i < 4; i++) {
    const p = pts[i], [u, v] = uvs[i]
    if (opts.flexRoot) {
      const fl = opts.flexRoot
      const al = opts.alongs ? opts.alongs[i] : v
      m.root(p, UP, false).bind(fl.bind, 0).flex(fl.amp, al, fl.phase)
    } else {
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, v, u)
    }
    paintFn?.(u, v, p, nrm, i)
    m.v(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2])
  }
  m.quad(base, base + 1, base + 2, base + 3)
  m.thin(false)
}

function drawFacetTri(m, a, b, c, swayAt, paintFn, opts = {}) {
  const n1 = cross(sub(b, a), sub(c, a))
  const nrm = len(n1) > 1e-10 ? norm(n1) : UP
  const pts = [a, b, c]
  const uvs = opts.uvs ?? [[0, 0], [1, 0], [0.5, 1]]
  opts.glass ? m.glass(true) : m.thin(true)
  const base = m.n
  for (let i = 0; i < 3; i++) {
    const p = pts[i], [u, v] = uvs[i]
    if (opts.flexRoot) {
      const fl = opts.flexRoot
      const al = opts.alongs ? opts.alongs[i] : v
      m.root(p, UP, false).bind(fl.bind, 0).flex(fl.amp, al, fl.phase)
    } else {
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, v, u)
    }
    paintFn?.(u, v, p, nrm, i)
    m.v(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2])
  }
  m.tri(base, base + 1, base + 2)
  m.thin(false)
}

/** Glowing canopy pod with fluttering silk petals/fronds attached cleanly at `p0`. */
function drawCanopyPod(ctx, m, p0, dir, R, swayAt, ph, glass = false) {
  const { pal, lit } = ctx
  const f = frame(p0, dir)
  const sides = ctx.sides(10)
  // Core dome pod embedded right into strut tip
  drawNodeOrb(m, mad(p0, f.y, -R * 0.14), f.y, R, [
    [0, 0], [0.65, 0.12], [1.0, 0.45], [0.88, 0.85], [0.45, 1.1], [0, 1.18],
  ], sides, swayAt, (u, v) => {
    const rib = Math.abs(Math.cos(u * TAU * 4)) ** 5
    m.skin(glass ? 0.86 : 0.62, 0.88, 0.35)
      .ink(mixc(pal.throat, pal.discAt(0.3 + v * 0.65), 0.3 + 0.7 * v), 0.55 + 0.45 * v)
      .glow(v > 0.55 ? pal.glow2 : pal.glow, (0.3 + rib * 0.45 + smooth(0.6, 1, v) * 0.4) * lit)
  }, { glass })

  // Radiating luminous canopy sails/petals anchored at p0 with gentle zero-tear tip flutter
  const petals = Math.max(4, Math.min(7, ctx.k(6, 4)))
  const bindP0 = swayAt(p0[1])
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + ph * 3.1
    const rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const pDir = norm(add(mul(rad, 0.88), mul(f.y, 0.48)))
    const pf = frame(p0, pDir, f.y)
    const L = R * 2.15, W = R * 0.78
    m.at()
    surface(m, 3, 4, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.65
      const lx = s * W * env
      const ly = v * L
      const lz = -v * v * R * 0.35 + (1 - s * s) * R * 0.14 * env
      return [
        pf.o[0] + pf.x[0] * lx + pf.y[0] * ly + pf.z[0] * lz,
        pf.o[1] + pf.x[1] * lx + pf.y[1] * ly + pf.z[1] * lz,
        pf.o[2] + pf.x[2] * lx + pf.y[2] * ly + pf.z[2] * lz,
      ]
    }, {
      thin: true,
      glass,
      paint: (u, v, p) => {
        const edge = Math.abs(u - 0.5) * 2
        // Zero-tear tip flutter: skin-rooted (`part = false`) with `along` starting at 0 on the attached base!
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(R * 0.16, smooth(0.32, 1, v), ph + i * 0.13)
          .skin(glass ? 0.88 : 0.72, 0.84, 0.28)
          .ink(mixc(pal.discAt(0.25 + v * 0.65), pal.rim, edge * 0.35), 0.6 + 0.4 * v)
          .glow(pal.glow, (smooth(0.55, 1, v) * 0.55 + edge * 0.25) * lit)
      },
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 1. TENSEGRITY CANOPY TREES ('tensegrity')
// ---------------------------------------------------------------------------

function buildTensegrity(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'tower'
  const swayAt = makeSway(H, 0.22)
  const strutSides = ctx.sides(8)
  const cableSides = Math.max(4, ctx.sides(5))
  const cableR = H * 0.0052
  const strutR = H * (0.022 + (g.girth ?? 0.05) * 0.1)
  const tipK = g.tipSize ?? 1

  const paintStrut = (t, a, p) => {
    const collar = smooth(0.14, 0, t) + smooth(0.86, 1, t)
    const ridge = Math.abs(Math.cos(a * 3)) ** 4
    m.skin(0.28, 0.84, 0.22)
      .ink(mixc(pal.stemAt(clamp(p[1] / H, 0, 1)), pal.rim, collar * 0.65), 0.55 + 0.45 * clamp(p[1] / H, 0, 1))
      .glow(collar > 0.25 ? pal.glow2 : pal.glow, (collar * 0.78 + ridge * 0.16) * lit)
  }

  const paintCable = (t) => {
    m.skin(0.88, 0.96, 0.42)
      .ink(pal.threadAt(t), 0.95)
      .glow(pal.glow, (0.68 + 0.32 * Math.sin(Math.PI * t)) * lit)
  }

  const drawStrut = (p0, p1, rScale = 1) => {
    const d = sub(p1, p0), L = len(d)
    if (L < 1e-4) return
    const dir = mul(d, 1 / L)
    // Extend slightly inside caps for bold architectural silhouette
    drawSegment(m, p0, p1, 4, {
      radius: t => strutR * rScale * (0.85 + 0.28 * Math.sin(Math.PI * t)),
      sides: strutSides,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintStrut,
    })
    // Glowing tension-anchor collars at both strut ends
    for (const endP of [p0, p1]) {
      drawNodeOrb(m, mad(endP, dir, -strutR * 0.6 * rScale), dir, strutR * rScale * 1.32, [
        [0, 0], [0.95, 0.22], [1.0, 0.55], [0.85, 0.85], [0, 1.05],
      ], Math.max(5, strutSides - 2), swayAt, (u, v) => {
        m.skin(0.4, 0.94, 0.35).ink(pal.tip, 0.92).glow(pal.glow2, (0.55 + 0.35 * v) * lit)
      })
    }
  }

  const drawCable = (p0, p1, rMul = 1) => {
    drawSegment(m, p0, p1, 4, {
      radius: () => cableR * rMul,
      sides: cableSides,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintCable,
    })
  }

  if (style === 'tower' || style === 'needle') {
    const isNeedle = style === 'needle'
    const nPerRing = isNeedle ? 4 : 3
    const tiers = isNeedle ? 4 : 3
    const baseR = H * (isNeedle ? 0.24 : 0.27)
    const twistStep = (TAU / nPerRing) * (isNeedle ? 0.56 : 0.62)

    // Grounded base anchor ring & splayed anchor spars firmly embedded into ground (y = -0.02*H)
    const baseNodes = []
    for (let i = 0; i < nPerRing; i++) {
      const a = (i / nPerRing) * TAU + rng.range(-0.04, 0.04)
      const gFoot = [Math.cos(a) * baseR * 1.16, -H * 0.015, Math.sin(a) * baseR * 1.16]
      const anchorTop = [Math.cos(a) * baseR * 0.92, H * 0.16, Math.sin(a) * baseR * 0.92]
      baseNodes.push(anchorTop)
      drawSegment(m, gFoot, anchorTop, 4, {
        radius: t => strutR * mix(1.38, 0.92, t),
        sides: strutSides,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintStrut,
      })
      // Ground brace strut into central hub
      drawSegment(m, [0, -H * 0.01, 0], gFoot, 2, {
        radius: t => strutR * mix(1.2, 0.85, t),
        sides: strutSides,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintStrut,
      })
    }
    // Perimeter base tension cables
    for (let i = 0; i < nPerRing; i++) drawCable(baseNodes[i], baseNodes[(i + 1) % nPerRing], 1.1)

    // Ascending floating tensegrity strut tiers!
    let prevTop = baseNodes
    let finalTop = baseNodes
    let finalDirs = []
    for (let tier = 0; tier < tiers; tier++) {
      const frac0 = tier / tiers, frac1 = (tier + 1) / tiers
      const yBot = H * mix(0.11, 0.66, frac0)
      const yTop = H * mix(0.42, 0.94, frac1)
      const rBot = baseR * mix(0.86, isNeedle ? 0.34 : 0.62, frac0)
      const rTop = baseR * mix(0.78, isNeedle ? 0.24 : 0.56, frac1)
      const aBase = tier * (TAU / (nPerRing * 2))
      const botPts = [], topPts = []
      const tierDirs = []

      for (let i = 0; i < nPerRing; i++) {
        const a0 = aBase + (i / nPerRing) * TAU
        const a1 = a0 + twistStep * (tier % 2 === 0 ? 1 : -1)
        const pBot = [Math.cos(a0) * rBot, yBot, Math.sin(a0) * rBot]
        const pTop = [Math.cos(a1) * rTop, yTop, Math.sin(a1) * rTop]
        botPts.push(pBot)
        topPts.push(pTop)
        tierDirs.push(norm(sub(pTop, pBot)))
        // Floating compression strut (never directly touches prevTop — suspended purely by tension cables!)
        drawStrut(pBot, pTop, mix(1.0, 0.64, frac1))
      }

      // Horizontal ring cables uniting lower ends & upper ends of this tier
      for (let i = 0; i < nPerRing; i++) {
        drawCable(botPts[i], botPts[(i + 1) % nPerRing])
        drawCable(topPts[i], topPts[(i + 1) % nPerRing])
        // Vertical/diagonal tension slings suspending this tier's bottoms from prevTop!
        drawCable(prevTop[i], botPts[i], 1.15)
        drawCable(prevTop[i], botPts[(i + 1) % nPerRing], 0.95)
        // Cross-bracing tension cables from prevTop up to this tier's tops
        drawCable(prevTop[i], topPts[i], 0.9)
      }

      prevTop = topPts
      finalTop = topPts
      finalDirs = tierDirs
    }

    // Crown canopy pods or glowing needle pinnacle
    if (isNeedle) {
      const apex = [0, H * 1.0, 0]
      for (let i = 0; i < nPerRing; i++) drawCable(finalTop[i], apex, 1.1)
      drawCanopyPod(ctx, m, apex, UP, H * 0.085 * tipK, swayAt, 0.2, true)
      for (let i = 0; i < nPerRing; i++) {
        drawNodeOrb(m, finalTop[i], finalDirs[i], H * 0.036 * tipK, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
          m.skin(0.75, 0.95, 0.5).ink(pal.tip, 0.95).glow(pal.glow2, (0.65 + 0.35 * v) * lit)
        }, { glass: true })
      }
    } else {
      for (let i = 0; i < nPerRing; i++) {
        drawCanopyPod(ctx, m, finalTop[i], norm(add(finalDirs[i], mul(UP, 0.6))), H * 0.095 * tipK, swayAt, i * 0.27, !!spec.glass)
      }
    }
    addRoots(ctx, m, H, strutR * 1.6, 'buttress')
  } else if (style === 'canopy') {
    // Wide savanna tensegrity canopy tree: central root-pylon + hovering umbrella struts + cable harps
    const mastTop = [0, H * 0.78, 0]
    const mastMid = [0, H * 0.42, 0]
    drawSegment(m, [0, -H * 0.02, 0], mastTop, 8, {
      radius: t => strutR * mix(1.9, 0.72, t),
      sides: strutSides,
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintStrut,
    })
    const nArms = Math.max(4, Math.min(6, Math.round(4 + (g.arms ?? 4) * 0.22)))
    const anchors = [], innerPts = [], outerPts = []
    for (let i = 0; i < nArms; i++) {
      const a = (i / nArms) * TAU + rng.range(-0.05, 0.05)
      const gP = [Math.cos(a) * H * 0.24, -H * 0.015, Math.sin(a) * H * 0.24]
      const aP = [Math.cos(a) * H * 0.22, H * 0.25, Math.sin(a) * H * 0.22]
      anchors.push(aP)
      // Curved buttress anchor leg joining central mast
      drawBeam(m, [gP, lerp(gP, aP, 0.55), aP, mastMid], {
        radius: t => strutR * mix(1.15, 0.65, t),
        sides: strutSides,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintStrut,
      })

      // Floating outward-sweeping canopy strut suspended aloft!
      const pIn = [Math.cos(a + 0.14) * H * 0.15, H * 0.58, Math.sin(a + 0.14) * H * 0.15]
      const pOut = [Math.cos(a) * H * 0.46, H * 0.86, Math.sin(a) * H * 0.46]
      innerPts.push(pIn)
      outerPts.push(pOut)
      drawStrut(pIn, pOut, 0.85)

      // Taut glowing silk cable harp suspending the floating umbrella strut!
      drawCable(mastTop, pIn, 1.15)
      drawCable(mastTop, lerp(pIn, pOut, 0.55), 1.05)
      drawCable(mastTop, pOut, 1.1)
      drawCable(aP, pIn, 1.0)
      drawCable(aP, pOut, 0.95)
      drawCanopyPod(ctx, m, pOut, norm(add(sub(pOut, pIn), mul(UP, 0.5))), H * 0.092 * tipK, swayAt, i * 0.19, !!spec.glass)
    }
    // Perimeter & inner ring silk cables uniting the canopy crown + translucent silk canopy sails!
    for (let i = 0; i < nArms; i++) {
      const j = (i + 1) % nArms
      drawCable(innerPts[i], innerPts[j], 0.95)
      drawCable(outerPts[i], outerPts[j], 1.1)
      drawFacetQuad(m, innerPts[i], innerPts[j], outerPts[j], outerPts[i], swayAt, (u, v) => {
        m.skin(0.86, 0.9, 0.35).ink(mixc(pal.disc, pal.rim, v), 0.75).glow(pal.glow, (0.25 + v * 0.45) * lit)
      }, { glass: true })
    }
    drawCanopyPod(ctx, m, mastTop, UP, H * 0.11 * tipK, swayAt, 0.5, true)
    addRoots(ctx, m, H, strutR * 2.1, 'web')
  } else {
    // 'bridge': Twin-pylon cable-stayed silk arch with suspended floating deck-struts & lantern pods
    const span = H * 0.36
    const pylons = []
    for (const side of [-1, 1]) {
      const p0 = [side * span, -H * 0.02, 0]
      const p1 = [side * span * 0.88, H * 0.46, side * H * 0.04]
      const p2 = [side * span * 0.64, H * 0.92, 0]
      pylons.push({ base: [side * span * 0.92, H * 0.16, 0], mid: p1, top: p2 })
      drawBeam(m, [p0, lerp(p0, p1, 0.5), p1, lerp(p1, p2, 0.5), p2], {
        radius: t => strutR * mix(1.75, 0.72, t),
        sides: strutSides,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintStrut,
      })
      // Twin flanking ground braces per pylon
      for (const zs of [-1, 1]) {
        const foot = [side * span * 1.15, -H * 0.015, zs * H * 0.16]
        drawSegment(m, foot, p1, 4, {
          radius: t => strutR * mix(1.05, 0.58, t),
          sides: strutSides,
          capStart: false,
          capEnd: true,
          swayAt,
          paint: paintStrut,
        })
      }
      drawCanopyPod(ctx, m, p2, UP, H * 0.08 * tipK, swayAt, side > 0 ? 0.3 : 0.8, true)
    }

    // Top suspension catenary cable between twin pylons
    const catPts = []
    const deckCount = 5
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const x = mix(-span * 0.64, span * 0.64, t)
      const sag = Math.sin(Math.PI * t) * H * 0.18
      catPts.push([x, H * 0.92 - sag, 0])
    }
    drawBeam(m, catPts, { radius: () => cableR * 1.45, sides: cableSides, capStart: true, capEnd: true, swayAt, paint: paintCable })

    // Suspended floating cross-struts along an arched mid-air spine held by harp cables!
    const prevEnds = []
    for (let i = 0; i < deckCount; i++) {
      const t = (i + 0.5) / deckCount
      const x = mix(-span * 0.58, span * 0.58, t)
      const y = H * (0.44 + 0.16 * Math.sin(Math.PI * t))
      const halfZ = H * (0.14 + 0.06 * Math.sin(Math.PI * t))
      const tiltY = H * 0.05 * (i % 2 === 0 ? 1 : -1)
      const pL = [x, y - tiltY, -halfZ]
      const pR = [x, y + tiltY, halfZ]
      drawStrut(pL, pR, 0.72)
      // Cable hangers up to pylon tops & down to pylon bases
      const catP = catPts[Math.round(t * 12)]
      drawCable(catP, pL, 1.0)
      drawCable(catP, pR, 1.0)
      drawCable(pylons[0].top, pL, 0.85)
      drawCable(pylons[1].top, pR, 0.85)
      drawCable(pylons[t < 0.5 ? 0 : 1].base, pL, 0.85)
      drawCable(pylons[t < 0.5 ? 0 : 1].base, pR, 0.85)
      if (prevEnds.length) {
        drawCable(prevEnds[0], pL, 1.05)
        drawCable(prevEnds[1], pR, 1.05)
      }
      prevEnds[0] = pL; prevEnds[1] = pR
      // Glowing lantern pod suspended right on the strut midpoint
      drawCanopyPod(ctx, m, lerp(pL, pR, 0.5), UP, H * 0.068 * tipK, swayAt, i * 0.21, true)
    }
    addRoots(ctx, m, H, strutR * 1.8, 'web')
  }
}

// ---------------------------------------------------------------------------
// 2. MOBIUS & KLEIN-BOTTLE RIBBON PLANTS ('mobius')
// ---------------------------------------------------------------------------

function buildMobius(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'mobius'
  const swayAt = makeSway(H, 0.18)
  const glass = !!spec.glass
  const tipK = g.tipSize ?? 1

  // Sculpted fluted botanical root-chalice pedestal holding the impossible surface cleanly off the ground
  const drawPedestal = (cradlePts, pedTopY) => {
    const pedR = H * 0.085
    const segs = ctx.sides(10)
    // Central fluted pedestal column
    drawBeam(m, [[0, -H * 0.02, 0], [0, pedTopY * 0.45, 0], [0, pedTopY, 0]], {
      radius: t => pedR * (1.25 - 0.65 * Math.sin(Math.PI * 0.5 * t)),
      sides: segs,
      section: a => 1 + 0.12 * Math.cos(a * 5),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: (t, a) => {
        const rib = Math.abs(Math.cos(a * 5)) ** 4
        m.skin(0.35, 0.85, 0.25)
          .ink(pal.stemAt(t * 0.65), 0.5 + 0.5 * t)
          .glow(pal.glow, (rib * 0.28 + t * 0.22) * lit)
      },
    })
    // Curved claw arms rising from pedestal collar straight into the surface anchor points (0 floating!)
    const collar = [0, pedTopY * 0.82, 0]
    for (const target of cradlePts) {
      const mid = add(lerp(collar, target, 0.52), [0, -H * 0.02, 0])
      drawBeam(m, [collar, mid, target], {
        radius: t => H * mix(0.032, 0.015, t),
        sides: Math.max(5, ctx.sides(7)),
        capStart: true,
        capEnd: true,
        swayAt,
        paint: t => m.skin(0.35, 0.88, 0.3).ink(pal.stemAt(0.4 + t * 0.55), 0.72 + 0.25 * t).glow(pal.glow2, (0.2 + 0.55 * t) * lit),
      })
    }
    addRoots(ctx, m, H, pedR * 1.15, 'web')
  }

  if (style === 'mobius') {
    const R = H * 0.27 * tipK
    const halfW = H * (spec.width ?? 0.115) * tipK
    const cy = H * 0.58
    const tilt = 0.42 + rng.range(-0.1, 0.1)
    const ct = Math.cos(tilt), st = Math.sin(tilt)
    const twists = spec.halfTwists ?? 1 // odd = true 1-sided Mobius strip!

    const mobiusPt = (u, s) => {
      const theta = u * TAU
      const h = theta * 0.5 * twists
      const rad = R + s * halfW * Math.cos(h)
      const lx = rad * Math.cos(theta)
      const ly = s * halfW * Math.sin(h)
      const lz = rad * Math.sin(theta)
      // Tilt gracefully so viewer sees the dramatic 3D twist immediately
      return [lx, cy + ly * ct - lz * st, ly * st + lz * ct]
    }

    // Find the lowest points along the Mobius strip to cradle them with pedestal claws!
    const anchors = []
    let minMobY = Infinity
    for (let k = 0; k < 3; k++) {
      const uTarget = (k === 0 ? 0.25 : k === 1 ? 0.18 : 0.32)
      const p = mobiusPt(uTarget, 0)
      anchors.push(p)
      if (p[1] < minMobY) minMobY = p[1]
    }
    drawPedestal(anchors, Math.max(H * 0.16, minMobY - H * 0.06))

    // True mathematical Mobius surface (`loop: false` avoids normal-flip seam across the half-twist!)
    const nu = ctx.k(56, 32), nv = ctx.k(10, 6)
    m.at()
    surface(m, nu, nv, (u, v) => mobiusPt(u, (v - 0.5) * 2), {
      loop: false,
      thin: !glass,
      glass,
      paint: (u, v, p) => {
        const edge = Math.abs(v - 0.5) * 2
        const vein = Math.abs(Math.cos(v * Math.PI * 3)) ** 6
        // `m.flex(0, u, v)` drives endless running light pulses around the single surface with 0% geometry tear!
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v * 0.5)
          .skin(glass ? 0.88 : 0.72, 0.94, 0.65)
          .ink(mixc(pal.discAt(0.2 + 0.6 * edge), pal.rim, edge * 0.45), 0.7 + 0.3 * edge)
          .glow(edge > 0.72 ? pal.glow2 : pal.glow, (0.28 + vein * 0.45 + smooth(0.65, 1, edge) * 0.55) * lit)
      },
    })

    // Continuous 4-pi glowing boundary filament tracing the SINGLE continuous edge of the Mobius strip!
    const edgeSteps = ctx.k(72, 40)
    const edgePath = []
    for (let i = 0; i <= edgeSteps; i++) {
      const u2 = (i / edgeSteps) * 2 // 0..2 covers 4*pi (both apparent sides -> one closed loop!)
      edgePath.push(mobiusPt(u2, 1))
    }
    drawBeam(m, edgePath, {
      radius: () => H * 0.011,
      sides: Math.max(4, ctx.sides(6)),
      capStart: false,
      capEnd: false,
      swayAt,
      paint: t => {
        m.flex(0, t, 0).skin(0.85, 0.96, 0.55).ink(pal.tip, 0.95).glow(pal.glow2, 0.92 * lit)
      },
    })
  } else if (style === 'klein') {
    // True mathematical figure-8 immersion of a Klein bottle in R^3!
    const R = H * 0.21 * tipK
    const r = H * 0.115 * tipK
    const cy = H * 0.58
    const kleinPt = (u, v) => {
      const U = u * TAU, V = v * TAU
      const ch = Math.cos(U * 0.5), sh = Math.sin(U * 0.5)
      const sv = Math.sin(V), s2v = Math.sin(2 * V)
      const rad = R + (ch * sv - sh * s2v) * r
      const lx = rad * Math.cos(U)
      const lz = rad * Math.sin(U)
      const ly = (sh * sv + ch * s2v) * r * 1.48
      return [lx, cy + ly, lz]
    }

    // Find 4 anchor contact points on the lower belly of the Klein bottle
    const anchors = [
      kleinPt(0.12, 0.75),
      kleinPt(0.38, 0.75),
      kleinPt(0.62, 0.25),
      kleinPt(0.88, 0.25),
    ]
    const minY = Math.min(...anchors.map(p => p[1]))
    drawPedestal(anchors, Math.max(H * 0.14, minY - H * 0.05))

    const nu = ctx.k(40, 24), nv = ctx.k(22, 14)
    m.at()
    surface(m, nu, nv, (u, v) => kleinPt(u, v), {
      loop: false,
      glass: true,
      paint: (u, v, p) => {
        const helix = Math.abs(Math.sin((u * 3 + v * 2) * Math.PI)) ** 8
        const ring = Math.abs(Math.cos(v * TAU * 2)) ** 10
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, (u + v) % 1, u)
          .skin(0.9, 0.96, 0.78)
          .ink(mixc(pal.discAt(0.25 + 0.5 * Math.sin(v * Math.PI)), pal.rim, helix * 0.5), 0.75 + 0.25 * helix)
          .glow(helix > 0.4 ? pal.glow2 : pal.glow, (0.22 + helix * 0.65 + ring * 0.35) * lit)
      },
    })

    // Helical glowing bioluminescent energy veins embedded directly along the Klein bottle surface!
    for (let k = 0; k < 2; k++) {
      const steps = ctx.k(54, 32), pts = []
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        pts.push(kleinPt(t, (t * 2 + k * 0.5) % 1))
      }
      drawBeam(m, pts, {
        radius: () => H * 0.0085,
        sides: 5,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: t => m.flex(0, t, k * 0.5).skin(0.85, 0.96, 0.5).ink(pal.tip, 0.95).glow(k === 0 ? pal.glow : pal.glow2, 0.9 * lit),
      })
    }
  } else if (style === 'knot') {
    // Sculpted (2, 3) Trefoil Torus-Knot twisting Mobius ribbon!
    const R = H * 0.21 * tipK
    const aK = H * 0.095 * tipK
    const halfW = H * 0.062 * tipK
    const cy = H * 0.58
    const knotCenter = u => {
      const t = u * TAU
      const r = R + aK * Math.cos(3 * t)
      return [r * Math.cos(2 * t), cy + aK * 1.45 * Math.sin(3 * t), r * Math.sin(2 * t)]
    }

    const steps = ctx.k(72, 42)
    const cPath = []
    for (let i = 0; i <= steps; i++) cPath.push(knotCenter(i / steps))
    const fs = frames(cPath)

    // 3 lowest lobes of the trefoil knot (sin(3t) = -1 at u = 1/4, 7/12, 11/12)
    const anchors = [0.25, 7 / 12, 11 / 12].map(u => knotCenter(u))
    const minY = Math.min(...anchors.map(p => p[1]))
    drawPedestal(anchors, Math.max(H * 0.14, minY - H * 0.06))

    // Twisted ribbon surface sweeping along the trefoil knot (3 half-twists -> single continuous surface!)
    const nv = ctx.k(8, 5)
    m.at()
    surface(m, steps, nv, (u, v) => {
      const idx = Math.min(steps, Math.round(u * steps))
      const f = fs[idx]
      const s = (v - 0.5) * 2
      const tw = u * Math.PI * 3
      const dir = add(mul(f.x, Math.cos(tw)), mul(f.z, Math.sin(tw)))
      return mad(f.o, dir, s * halfW)
    }, {
      loop: false,
      thin: !glass,
      glass,
      paint: (u, v, p) => {
        const edge = Math.abs(v - 0.5) * 2
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v)
          .skin(glass ? 0.88 : 0.72, 0.94, 0.6)
          .ink(mixc(pal.discAt(u), pal.rim, edge * 0.5), 0.7 + 0.3 * edge)
          .glow(edge > 0.7 ? pal.glow2 : pal.glow, (0.28 + smooth(0.55, 1, edge) * 0.65) * lit)
      },
    })

    // Glowing continuous spine tube along the trefoil core
    drawBeam(m, cPath, {
      radius: () => H * 0.012,
      sides: 5,
      capStart: false,
      capEnd: false,
      swayAt,
      paint: t => m.flex(0, t, 0).skin(0.8, 0.95, 0.45).ink(pal.tip, 0.92).glow(pal.glow2, 0.85 * lit),
    })
  } else {
    // 'toroid': Twisted poly-lobed Mobius glass toroid with helical bioluminescent light-channels
    const R = H * 0.22 * tipK
    const r = H * 0.105 * tipK
    const cy = H * 0.56
    const tilt = 0.52
    const ct = Math.cos(tilt), st = Math.sin(tilt)
    const torPt = (u, v) => {
      const U = u * TAU, V = v * TAU
      const lobe = 1 + 0.24 * Math.cos(3 * V + 2 * U)
      const rad = R + r * lobe * Math.cos(V)
      const lx = rad * Math.cos(U)
      const ly = r * lobe * Math.sin(V)
      const lz = rad * Math.sin(U)
      return [lx, cy + ly * ct - lz * st, ly * st + lz * ct]
    }
    const anchors = [0.22, 0.28, 0.72, 0.78].map(u => torPt(u, 0.75))
    const minY = Math.min(...anchors.map(p => p[1]))
    drawPedestal(anchors, Math.max(H * 0.14, minY - H * 0.05))

    const nu = ctx.k(42, 26), nv = ctx.k(20, 12)
    m.at()
    surface(m, nu, nv, (u, v) => torPt(u, v), {
      loop: true,
      glass: true,
      paint: (u, v, p) => {
        const crest = Math.pow(0.5 + 0.5 * Math.cos((3 * v + 2 * u) * TAU), 4)
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v)
          .skin(0.9, 0.96, 0.75)
          .ink(mixc(pal.discAt(0.2 + 0.6 * crest), pal.tip, crest * 0.4), 0.7 + 0.3 * crest)
          .glow(crest > 0.65 ? pal.glow2 : pal.glow, (0.2 + crest * 0.72) * lit)
      },
    })
    // 3 helical glowing meridian tubes + axial core spindle uniting the toroid eye!
    const axisDir = norm([0, ct, st])
    drawSegment(m, mad([0, cy, 0], axisDir, -r * 1.4), mad([0, cy, 0], axisDir, r * 1.4), 4, {
      radius: t => H * 0.016 * (0.6 + 0.8 * Math.sin(Math.PI * t)),
      sides: 6,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: t => m.skin(0.8, 0.95, 0.5).ink(pal.tip, 0.95).glow(pal.glow2, (0.6 + 0.4 * Math.sin(Math.PI * t)) * lit),
    })
    // Connect axial spindle to toroid inner ring via 3 glowing spoke filaments so 0 floating!
    for (let k = 0; k < 3; k++) {
      const u = k / 3
      drawSegment(m, [0, cy, 0], torPt(u, 0.5), 3, {
        radius: () => H * 0.008,
        sides: 4,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: t => m.skin(0.85, 0.95, 0.4).ink(pal.thread, 0.95).glow(pal.glow, (0.55 + 0.4 * t) * lit),
      })
    }
  }
}

// ---------------------------------------------------------------------------
// 3. ORIGAMI / MIURA-FOLD CREASED FLORA ('origami')
// ---------------------------------------------------------------------------

function buildOrigami(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'miura'
  const swayAt = makeSway(H, 0.2)
  const tipK = g.tipSize ?? 1
  const glass = !!spec.glass

  /** Paint one flat origami facet with crisp crease glow & mountain/valley tonal contrast. */
  const paintOrigami = (shade, ridge, u, v) => {
    const col = mixc(pal.discAt(clamp(0.15 + v * 0.72, 0, 1)), pal.rim, ridge * 0.55 + shade * 0.25)
    m.skin(glass ? 0.86 : 0.46, 0.88, 0.42)
      .ink(col, 0.55 + 0.45 * shade)
      .glow(ridge > 0.65 ? pal.glow2 : pal.glow, (ridge * 0.62 + smooth(0.75, 1, v) * 0.32) * lit)
  }

  /** Draw a true Miura-ori pleated herringbone sheet in frame `f`. */
  const drawMiuraSheet = (f, W, L, cols, rows, {
    arch = 0.22,
    flare = 1.35,
    pleatD = 0.075,
    zig = 0.04,
    flexAmp = 0,
    phase = 0,
  } = {}) => {
    const grid = []
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const rowPts = []
      const wRow = W * mix(0.26, flare, v ** 0.72)
      const zShift = (j % 2 === 1 ? zig : -zig) * W
      const bendZ = -v * v * L * arch
      for (let i = 0; i <= cols; i++) {
        const u = i / cols
        const s = (u - 0.5) * 2
        const pleat = (i % 2 === 1 ? 1 : -1) * pleatD * W * (0.35 + 0.65 * Math.sin(Math.PI * clamp(v * 0.9 + 0.05)))
        const lx = s * wRow * 0.5 + zShift * (1 - Math.abs(s) * 0.25)
        const ly = v * L + (i % 2 === 1 ? 0.025 : -0.025) * L * (v > 0 ? 1 : 0)
        const lz = bendZ + pleat + (1 - s * s) * W * 0.08 * v
        rowPts.push([
          f.o[0] + f.x[0] * lx + f.y[0] * ly + f.z[0] * lz,
          f.o[1] + f.x[1] * lx + f.y[1] * ly + f.z[1] * lz,
          f.o[2] + f.x[2] * lx + f.y[2] * ly + f.z[2] * lz,
        ])
      }
      grid.push(rowPts)
    }
    const flexRoot = flexAmp > 0 ? { p: f.o, axis: f.y, part: true, bind: swayAt(f.o[1]), amp: flexAmp, phase } : null
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows, v1 = (j + 1) / rows
      for (let i = 0; i < cols; i++) {
        const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i]
        const shade = ((i + j) % 2 === 0) ? 0.92 : 0.62
        const u0 = i / cols, u1 = (i + 1) / cols
        drawFacetQuad(m, a, b, c, d, swayAt, (u, v, _p, _n, vi) => {
          const isMountain = (vi === 1 || vi === 2) ? ((i + 1) % 2 === 1) : (i % 2 === 1)
          const ridge = isMountain ? 0.85 : 0.18
          paintOrigami(shade, ridge, u, v)
        }, {
          glass,
          uvs: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]],
          flexRoot,
          alongs: [v0, v0, v1, v1],
        })
      }
    }
  }

  if (style === 'miura') {
    // Cylindrical/chalice wrapped Miura-ori tessellated origami tower!
    const nAround = Math.max(8, Math.round(ctx.k(14, 8) / 2) * 2) // must be even for herringbone parity!
    const nRows = ctx.k(10, 6)
    const baseR = H * 0.19 * tipK
    const grid = []
    for (let j = 0; j <= nRows; j++) {
      const v = j / nRows
      const y = mix(-H * 0.01, H * 0.95, v)
      const rBase = baseR * (0.72 + 0.55 * v * v + 0.18 * Math.sin(v * Math.PI * 2))
      const aOff = (j % 2 === 1 ? 0.42 : 0) * (TAU / nAround)
      const row = []
      for (let i = 0; i < nAround; i++) {
        const a = (i / nAround) * TAU + aOff
        const pleat = (i % 2 === 1 ? 1.24 : 0.78)
        const r = rBase * pleat
        row.push([Math.cos(a) * r, y, Math.sin(a) * r])
      }
      grid.push(row)
    }
    for (let j = 0; j < nRows; j++) {
      const v0 = j / nRows, v1 = (j + 1) / nRows
      for (let i = 0; i < nAround; i++) {
        const inx = (i + 1) % nAround
        const a = grid[j][i], b = grid[j][inx], c = grid[j + 1][inx], d = grid[j + 1][i]
        const shade = ((i + j) % 2 === 0) ? 0.94 : 0.64
        drawFacetQuad(m, a, b, c, d, swayAt, (u, v, _p, _n, vi) => {
          const ridge = ((vi === 0 || vi === 3) ? i : inx) % 2 === 1 ? 0.9 : 0.15
          paintOrigami(shade, ridge, u, v)
        }, { glass, uvs: [[i / nAround, v0], [inx / nAround, v0], [inx / nAround, v1], [i / nAround, v1]] })
      }
    }
    // Folded origami crystal spore-buds tucked into top mountain vertices + inner faceted core spire
    drawBeam(m, [[0, -H * 0.015, 0], [0, H * 0.55, 0], [0, H * 0.98, 0]], {
      radius: t => H * mix(0.08, 0.018, t),
      facets: 5,
      capStart: false,
      capEnd: true,
      swayAt,
      paint: t => m.skin(0.35, 0.9, 0.4).ink(pal.stemAt(t), 0.75).glow(pal.glow2, smooth(0.45, 1, t) * 0.75 * lit),
    })
    for (let i = 1; i < nAround; i += 2) {
      const topP = grid[nRows][i]
      // Strut connecting outer rim to core so 100% rigid and connected
      drawSegment(m, [0, H * 0.85, 0], topP, 2, {
        radius: () => H * 0.01,
        facets: 4,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: t => m.skin(0.4, 0.9, 0.35).ink(pal.rim, 0.88).glow(pal.glow, (0.35 + 0.5 * t) * lit),
      })
      drawNodeOrb(m, topP, norm([topP[0], H * 0.35, topP[2]]), H * 0.035 * tipK, CLOSED_CRYSTAL, 4, swayAt, (u, v) => {
        m.skin(0.7, 0.96, 0.55).ink(pal.tip, 0.95).glow(pal.glow2, (0.55 + 0.45 * v) * lit)
      })
    }
    addRoots(ctx, m, H, H * 0.09, 'buttress')
  } else if (style === 'fan') {
    // Radiating colony of grand Miura-fold pleated accordion fans from a faceted geometric base!
    const nFans = Math.max(4, Math.min(7, ctx.k(6, 4)))
    const cols = Math.max(6, Math.round(ctx.k(8, 6) / 2) * 2)
    const rows = ctx.k(6, 4)
    // Faceted polygonal basal bulb rooted in ground
    drawNodeOrb(m, [0, -H * 0.015, 0], UP, H * 0.14, [
      [0, 0], [0.92, 0.08], [1.0, 0.52], [0.68, 0.98], [0, 1.15],
    ], 6, swayAt, (u, v) => {
      m.skin(0.32, 0.86, 0.3).ink(pal.stemAt(v * 0.6), 0.72).glow(pal.glow, 0.25 * v * lit)
    })
    for (let k = 0; k < nFans; k++) {
      const a = k * GOLDEN + rng.range(-0.1, 0.1)
      const tilt = mix(0.22, 0.72, k / Math.max(1, nFans - 1))
      const stalkL = H * mix(0.38, 0.24, k / Math.max(1, nFans - 1))
      const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
      const baseP = [Math.cos(a) * H * 0.04, H * 0.04, Math.sin(a) * H * 0.04]
      const fanO = mad(baseP, dir, stalkL)
      drawSegment(m, baseP, fanO, 3, {
        radius: t => H * mix(0.026, 0.016, t),
        facets: 4,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: t => m.skin(0.3, 0.88, 0.25).ink(pal.stemAt(0.2 + t * 0.65), 0.75).glow(pal.glow, 0.2 * t * lit),
      })
      const fanL = H * mix(0.62, 0.44, k / Math.max(1, nFans - 1)) * tipK
      const fanW = fanL * 0.76
      const f = frame(fanO, dir, UP)
      drawMiuraSheet(f, fanW, fanL, cols, rows, {
        arch: 0.24,
        flare: 1.48,
        pleatD: 0.095,
        zig: 0.045,
        flexAmp: H * 0.028,
        phase: k * 0.17,
      })
    }
    addRoots(ctx, m, H, H * 0.08, 'web')
  } else if (style === 'crane') {
    // Unmistakable Origami Paper-Crane Blossoms on pleated triangular stalks!
    const nCranes = Math.max(2, Math.min(4, Math.round(2 + (g.arms ?? 4) * 0.25)))
    // Basal folded origami sword leaves
    const nLeaves = ctx.k(6, 4)
    for (let i = 0; i < nLeaves; i++) {
      const a = (i / nLeaves) * TAU + 0.35
      const lDir = norm([Math.cos(a) * 0.68, 0.73, Math.sin(a) * 0.68])
      drawMiuraSheet(frame([0, H * 0.015, 0], lDir, UP), H * 0.11, H * 0.34, 2, 3, {
        arch: 0.2, flare: 0.35, pleatD: 0.18, zig: 0, flexAmp: H * 0.02, phase: i * 0.15,
      })
    }
    for (let k = 0; k < nCranes; k++) {
      const a = (k / nCranes) * TAU + rng.range(-0.12, 0.12)
      const hFrac = k === 0 ? 0.78 : mix(0.56, 0.72, k / nCranes)
      const spread = k === 0 ? H * 0.04 : H * 0.18
      const p0 = [0, -H * 0.015, 0]
      const p1 = [Math.cos(a) * spread * 0.55, H * hFrac * 0.52, Math.sin(a) * spread * 0.55]
      const p2 = [Math.cos(a) * spread, H * hFrac, Math.sin(a) * spread]
      drawBeam(m, [p0, p1, p2], {
        radius: t => H * mix(0.026, 0.013, t),
        facets: 3,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: t => m.skin(0.32, 0.88, 0.28).ink(pal.stemAt(t * 0.85), 0.75).glow(pal.glow, 0.25 * t * lit),
      })

      // Folded Paper-Crane Flower seated right on p2!
      const S = H * (k === 0 ? 0.24 : 0.19) * tipK
      const cf = frame(p2, UP, [Math.cos(a), 0, Math.sin(a)])
      const pt = (x, y, z) => [
        cf.o[0] + cf.x[0] * x * S + cf.y[0] * y * S + cf.z[0] * z * S,
        cf.o[1] + cf.x[1] * x * S + cf.y[1] * y * S + cf.z[1] * z * S,
        cf.o[2] + cf.x[2] * x * S + cf.y[2] * y * S + cf.z[2] * z * S,
      ]
      const belly = pt(0, -0.04, 0)
      const apex = pt(0, 0.42, 0)
      const front = pt(0.52, 0.16, 0)
      const back = pt(-0.52, 0.16, 0)
      const sideL = pt(0, 0.14, 0.36)
      const sideR = pt(0, 0.14, -0.36)
      // Central folded diamond-pyramid crane body (8 crisp facets)
      const bodyTris = [
        [belly, front, sideL], [belly, sideL, back], [belly, back, sideR], [belly, sideR, front],
        [apex, sideL, front], [apex, back, sideL], [apex, sideR, back], [apex, front, sideR],
      ]
      bodyTris.forEach(([A, B, C], ti) => {
        drawFacetTri(m, A, B, C, swayAt, (u, v) => paintOrigami(ti < 4 ? 0.68 : 0.94, v * 0.8, u, v), { glass })
      })
      // Swept creased origami crane wings (with gentle wing-flutter pinned at the body seam!)
      const flL = { p: sideL, axis: cf.z, part: true, bind: swayAt(sideL[1]), amp: S * 0.16, phase: k * 0.3 }
      const flR = { p: sideR, axis: mul(cf.z, -1), part: true, bind: swayAt(sideR[1]), amp: S * 0.16, phase: k * 0.3 + 0.5 }
      const wingCreaseL = pt(0.08, 0.48, 0.85), wingTipL = pt(-0.18, 0.72, 1.38)
      const wingCreaseR = pt(0.08, 0.48, -0.85), wingTipR = pt(-0.18, 0.72, -1.38)
      drawFacetTri(m, front, sideL, wingCreaseL, swayAt, (u, v) => paintOrigami(0.95, 0.85, u, v), { glass, flexRoot: flL, alongs: [0, 0, 0.55] })
      drawFacetTri(m, sideL, back, wingCreaseL, swayAt, (u, v) => paintOrigami(0.72, 0.55, u, v), { glass, flexRoot: flL, alongs: [0, 0, 0.55] })
      drawFacetTri(m, front, wingCreaseL, wingTipL, swayAt, (u, v) => paintOrigami(0.96, 0.92, u, v), { glass, flexRoot: flL, alongs: [0, 0.55, 1] })
      drawFacetTri(m, back, wingTipL, wingCreaseL, swayAt, (u, v) => paintOrigami(0.68, 0.62, u, v), { glass, flexRoot: flL, alongs: [0, 1, 0.55] })

      drawFacetTri(m, front, wingCreaseR, sideR, swayAt, (u, v) => paintOrigami(0.95, 0.85, u, v), { glass, flexRoot: flR, alongs: [0, 0.55, 0] })
      drawFacetTri(m, sideR, wingCreaseR, back, swayAt, (u, v) => paintOrigami(0.72, 0.55, u, v), { glass, flexRoot: flR, alongs: [0, 0.55, 0] })
      drawFacetTri(m, front, wingTipR, wingCreaseR, swayAt, (u, v) => paintOrigami(0.96, 0.92, u, v), { glass, flexRoot: flR, alongs: [0, 1, 0.55] })
      drawFacetTri(m, back, wingCreaseR, wingTipR, swayAt, (u, v) => paintOrigami(0.68, 0.62, u, v), { glass, flexRoot: flR, alongs: [0, 0.55, 1] })

      // Folded crane neck + pointed origami head/beak & soaring tail blade!
      const neckTop = pt(0.78, 0.96, 0), beakTip = pt(1.12, 0.84, 0), neckL = pt(0.46, 0.44, 0.1), neckR = pt(0.46, 0.44, -0.1)
      drawFacetTri(m, front, neckL, neckTop, swayAt, (u, v) => paintOrigami(0.92, 0.88, u, v), { glass })
      drawFacetTri(m, front, neckTop, neckR, swayAt, (u, v) => paintOrigami(0.74, 0.72, u, v), { glass })
      drawFacetTri(m, neckL, neckTop, beakTip, swayAt, (u, v) => paintOrigami(0.96, 0.95, u, v), { glass })
      drawFacetTri(m, neckR, beakTip, neckTop, swayAt, (u, v) => paintOrigami(0.8, 0.85, u, v), { glass })

      const tailTip = pt(-1.05, 0.98, 0), tailL = pt(-0.44, 0.4, 0.1), tailR = pt(-0.44, 0.4, -0.1)
      drawFacetTri(m, back, tailTip, tailL, swayAt, (u, v) => paintOrigami(0.9, 0.85, u, v), { glass })
      drawFacetTri(m, back, tailR, tailTip, swayAt, (u, v) => paintOrigami(0.7, 0.7, u, v), { glass })
    }
    addRoots(ctx, m, H, H * 0.06, 'web')
  } else {
    // 'sail': Multi-tiered Faceted Solar-Sail Origami Lotus Canopy!
    const stemTop = [0, H * 0.66, 0]
    drawSegment(m, [0, -H * 0.02, 0], stemTop, 12, {
      radius: t => H * mix(0.055, 0.036, t),
      facets: 6,
      capStart: false,
      capEnd: true,
      swayAt,
      paint: t => m.skin(0.3, 0.9, 0.35).ink(pal.stemAt(t), 0.75).glow(pal.glow, 0.25 * t * lit),
    })
    // Luminous geometric crystal emitter core embedded solidly at lotus center
    drawNodeOrb(m, mad(stemTop, UP, -H * 0.03), UP, H * 0.095 * tipK, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
      m.skin(0.82, 0.96, 0.65).ink(pal.tip, 0.96).glow(pal.glow2, (0.68 + 0.32 * v) * lit)
    }, { glass: true })

    // 3 concentric whorls of crisp Miura-pleated kite solar-sail petals
    const whorls = [
      { n: 8, tilt: 1.18, L: H * 0.46 * tipK, W: H * 0.24 * tipK, y: H * 0.56, ph: 0 },
      { n: 6, tilt: 0.78, L: H * 0.38 * tipK, W: H * 0.2 * tipK, y: H * 0.6, ph: 0.5 },
      { n: 4, tilt: 0.42, L: H * 0.27 * tipK, W: H * 0.14 * tipK, y: H * 0.64, ph: 0.25 },
    ]
    for (let wi = 0; wi < whorls.length; wi++) {
      const w = whorls[wi]
      const stemR = H * mix(0.055, 0.036, clamp((w.y + H * 0.02) / (H * 0.68), 0, 1))
      for (let i = 0; i < w.n; i++) {
        const a = (i / w.n) * TAU + wi * (Math.PI / w.n)
        // Seat petal base right on the outer face of the faceted stem so exact vertex contact!
        const origin = [Math.cos(a) * stemR * 0.85, w.y, Math.sin(a) * stemR * 0.85]
        const dir = norm([Math.cos(a) * Math.sin(w.tilt), Math.cos(w.tilt), Math.sin(a) * Math.sin(w.tilt)])
        const f = frame(origin, dir, UP)
        const fl = { p: origin, axis: dir, part: true, bind: swayAt(origin[1]), amp: H * 0.025, phase: w.ph + i * 0.12 }
        const pBase = f.o
        const pMidC = mad(f.o, f.y, w.L * 0.54)
        const pMidRidge = mad(pMidC, f.z, w.W * 0.18)
        const pSideL = add(mad(f.o, f.y, w.L * 0.48), mad(mul(f.x, -w.W * 0.55), f.z, -w.W * 0.08))
        const pSideR = add(mad(f.o, f.y, w.L * 0.48), mad(mul(f.x, w.W * 0.55), f.z, -w.W * 0.08))
        const pTip = add(mad(f.o, f.y, w.L), mul(f.z, -w.L * 0.12))
        // 4 crisp diamond-pleated solar-sail facets per petal
        drawFacetTri(m, pBase, pSideL, pMidRidge, swayAt, (u, v) => paintOrigami(0.95, 0.85, u, v), { glass, flexRoot: fl, alongs: [0, 0.45, 0.5] })
        drawFacetTri(m, pBase, pMidRidge, pSideR, swayAt, (u, v) => paintOrigami(0.7, 0.62, u, v), { glass, flexRoot: fl, alongs: [0, 0.5, 0.45] })
        drawFacetTri(m, pSideL, pTip, pMidRidge, swayAt, (u, v) => paintOrigami(0.92, 0.9, u, v), { glass, flexRoot: fl, alongs: [0.45, 1, 0.5] })
        drawFacetTri(m, pMidRidge, pTip, pSideR, swayAt, (u, v) => paintOrigami(0.68, 0.76, u, v), { glass, flexRoot: fl, alongs: [0.5, 1, 0.45] })
      }
    }
    addRoots(ctx, m, H, H * 0.085, 'buttress')
  }
}

// ---------------------------------------------------------------------------
// 4. CLOCKWORK ORRERY & ASTROLABE TREES ('clockwork')
// ---------------------------------------------------------------------------

function buildClockwork(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'orrery'
  const swayAt = makeSway(H, 0.16)
  const tipK = g.tipSize ?? 1
  const bronze = mixc(pal.stem, pal.top, 0.55)
  const brass = mixc(pal.disc, pal.rim, 0.45)

  const paintBrass = t => {
    m.skin(0.22, 0.94, 0.35).ink(mixc(bronze, brass, 0.35 + 0.55 * t), 0.72 + 0.25 * t).glow(pal.glow, (0.14 + 0.28 * t) * lit)
  }

  /** Hanging clockwork pendulum rod + glowing faceted lens seed-bob swinging cleanly from `pivotP`. */
  const drawPendulum = (pivotP, rodLen, bobR, phase) => {
    const bindP = swayAt(pivotP[1])
    const amp = Math.min(H * 0.042, rodLen * 0.22)
    const segs = 5
    const rodPts = []
    for (let i = 0; i <= segs; i++) rodPts.push([pivotP[0], pivotP[1] - (i / segs) * rodLen, pivotP[2]])
    // Rod uses `m.flex(amp, along, phase)` starting at along=0 at pivotP -> 0.0% detachment!
    // Tapered closed cap at both ends (`v=0` and `v=1`) so 0 open edges!
    m.at()
    surface(m, 5, segs + 2, (u, v) => {
      const idx = Math.round(v * (segs + 2))
      const a = u * TAU
      const r = (idx === 0 || idx === segs + 2) ? 0 : H * 0.0065
      const frac = clamp((idx - 1) / segs, 0, 1)
      const y = pivotP[1] - frac * rodLen
      return [pivotP[0] + Math.cos(a) * r, y, pivotP[2] + Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const frac = clamp((v * (segs + 2) - 1) / segs, 0, 1)
        m.root(p, UP, false).bind(bindP, 0).flex(amp, frac * 0.88, phase)
          .skin(0.2, 0.95, 0.3).ink(brass, 0.85).glow(pal.glow, 0.25 * frac * lit)
      },
    })
    // Glowing lens/teardrop seed-bob anchored solidly at rod tip (`along` continues smoothly 0.88 -> 1.0!)
    const bobTop = [pivotP[0], pivotP[1] - rodLen + bobR * 0.25, pivotP[2]]
    const prof = [[0, 0], [0.55, -0.35], [1.0, -1.0], [0.78, -1.65], [0, -2.15]]
    surface(m, ctx.sides(8), prof.length - 1, (u, v) => {
      const [pr, ph] = prof[Math.round(v * (prof.length - 1))]
      const a = u * TAU
      return [bobTop[0] + Math.cos(a) * pr * bobR, bobTop[1] + ph * bobR, bobTop[2] + Math.sin(a) * pr * bobR]
    }, {
      loop: true,
      glass: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(bindP, 0).flex(amp, mix(0.88, 1.0, v), phase)
          .skin(0.84, 0.96, 0.55)
          .ink(mixc(pal.disc, pal.tip, v), 0.92)
          .glow(pal.glow2, (0.65 + 0.35 * Math.sin(Math.PI * v)) * lit)
      },
    })
  }

  if (style === 'orrery') {
    // Grand Clockwork Planetary Orrery Tree: central shaft, meshing gears, orbiting armatures & meridian crown!
    const shaftTop = [0, H * 0.84, 0]
    drawSegment(m, [0, -H * 0.02, 0], shaftTop, 16, {
      radius: t => H * mix(0.068, 0.022, t),
      sides: ctx.sides(10),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })

    // 3 stacked horizontal/tilted clockwork drive gears along the main mast
    const mainGears = [
      { y: H * 0.26, R: H * 0.17 * tipK, teeth: 16, spokes: 6 },
      { y: H * 0.48, R: H * 0.22 * tipK, teeth: 18, spokes: 6 },
      { y: H * 0.66, R: H * 0.14 * tipK, teeth: 14, spokes: 5 },
    ]
    mainGears.forEach((gr, gi) => {
      drawGear(m, [0, gr.y, 0], UP, gr.R, gr.teeth, H * 0.022, gr.spokes, swayAt, pal, lit, { angle: gi * 0.35, altGlow: gi % 2 === 1 })
    })

    // Interlocking satellite planetary gears + sweeping brass orrery arms holding glowing moons!
    const nPlanets = Math.max(3, Math.min(5, ctx.k(4, 3)))
    for (let i = 0; i < nPlanets; i++) {
      const a = (i / nPlanets) * TAU + rng.range(-0.1, 0.1)
      const parent = mainGears[i % mainGears.length]
      const satR = H * mix(0.085, 0.115, (i % 3) / 2) * tipK
      // Exact meshing center distance = R1 + R2 - toothOverlap so teeth genuinely interlock!
      const meshDist = parent.R + satR - H * 0.008
      const gearC = [Math.cos(a) * meshDist, parent.y, Math.sin(a) * meshDist]
      // Structural brass bracket arm from central mast to satellite gear axle
      const mastPt = [0, parent.y - H * 0.045, 0]
      const axleBot = [gearC[0], parent.y - H * 0.045, gearC[2]]
      drawBeam(m, [mastPt, axleBot, [gearC[0], parent.y + H * 0.035, gearC[2]]], {
        radius: () => H * 0.013,
        sides: 6,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintBrass,
      })
      drawGear(m, gearC, UP, satR, 10, H * 0.018, 4, swayAt, pal, lit, { angle: a + 0.18, altGlow: i % 2 === 0 })

      // Curved brass orrery arm curving outward & upward to a glowing planetary seed-orb!
      const orbP = [Math.cos(a) * (meshDist + H * 0.14), parent.y + H * 0.14, Math.sin(a) * (meshDist + H * 0.14)]
      const midArm = [Math.cos(a) * (meshDist + H * 0.1), parent.y + H * 0.02, Math.sin(a) * (meshDist + H * 0.1)]
      drawBeam(m, [gearC, midArm, orbP], {
        radius: () => H * 0.009,
        sides: 5,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintBrass,
      })
      const orbR = H * 0.045 * tipK
      drawNodeOrb(m, mad(orbP, UP, -orbR), UP, orbR, PROFILES.ball, ctx.sides(8), swayAt, (u, v) => {
        m.skin(0.82, 0.96, 0.6).ink(pal.discAt(v), 0.92).glow(i % 2 === 0 ? pal.glow : pal.glow2, (0.65 + 0.35 * Math.sin(Math.PI * v)) * lit)
      }, { glass: true })
      // Equatorial brass ring joined to planet orb via twin micro-pins so 0 floating!
      const ringAx = norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4])
      const rf = frame(orbP, ringAx)
      drawTorusRing(m, orbP, ringAx, orbR * 1.28, H * 0.006, 18, 5, swayAt, () => {
        m.skin(0.25, 0.94, 0.4).ink(brass, 0.9).glow(pal.glow, 0.45 * lit)
      })
      drawSegment(m, mad(orbP, rf.x, -orbR * 1.28), mad(orbP, rf.x, orbR * 1.28), 2, { radius: () => H * 0.0055, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    }

    // Crown sun-core & twin intersecting meridian rings at shaftTop
    const sunR = H * 0.088 * tipK
    drawNodeOrb(m, mad(shaftTop, UP, -sunR * 0.2), UP, sunR, PROFILES.ball, ctx.sides(10), swayAt, (u, v) => {
      m.skin(0.86, 0.96, 0.65).ink(pal.tip, 0.96).glow(pal.glow2, (0.75 + 0.25 * Math.sin(Math.PI * v)) * lit)
    }, { glass: true })
    const sunC = mad(shaftTop, UP, sunR * 0.8)
    drawTorusRing(m, sunC, [1, 0, 0], sunR * 1.55, H * 0.01, 24, 6, swayAt, () => m.skin(0.25, 0.95, 0.35).ink(brass, 0.9).glow(pal.glow, 0.4 * lit))
    drawTorusRing(m, sunC, [0, 0, 1], sunR * 1.55, H * 0.01, 24, 6, swayAt, () => m.skin(0.25, 0.95, 0.35).ink(brass, 0.9).glow(pal.glow, 0.4 * lit))
    // Axial needle & equatorial cross-pins solidly welding meridian rings to sun-core & shaft!
    drawSegment(m, mad(shaftTop, UP, -sunR * 0.8), mad(sunC, UP, sunR * 1.6), 4, { radius: () => H * 0.011, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, [sunC[0] - sunR * 1.55, sunC[1], sunC[2]], [sunC[0] + sunR * 1.55, sunC[1], sunC[2]], 3, { radius: () => H * 0.0085, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, [sunC[0], sunC[1], sunC[2] - sunR * 1.55], [sunC[0], sunC[1], sunC[2] + sunR * 1.55], 3, { radius: () => H * 0.0085, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    addRoots(ctx, m, H, H * 0.075, 'buttress')
  } else if (style === 'gearbush') {
    // Interlocking vertical & angled clockwork cog-tree shrub!
    const trunkPts = [[0, -H * 0.02, 0], [0, H * 0.24, 0], [0, H * 0.56, 0]]
    drawBeam(m, trunkPts, {
      radius: t => H * mix(0.062, 0.028, t),
      sides: ctx.sides(8),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })
    // Primary central vertical gear + cascading meshing gear branches in 3 planes!
    const nBranches = 4
    const rootC = [0, H * 0.42, 0]
    const R0 = H * 0.16 * tipK
    drawGear(m, rootC, [0, 0, 1], R0, 16, H * 0.024, 6, swayAt, pal, lit, { angle: 0.1 })

    for (let b = 0; b < nBranches; b++) {
      const a = (b / nBranches) * TAU + rng.range(-0.12, 0.12)
      const rad = [Math.cos(a), 0, Math.sin(a)]
      const axis = norm([-Math.sin(a), 0.22, Math.cos(a)])
      // Branching gear chain of 2 interlocking gears per radial arm
      const R1 = H * mix(0.11, 0.14, rng.next()) * tipK
      const R2 = H * mix(0.075, 0.105, rng.next()) * tipK
      const c1 = add([0, H * mix(0.46, 0.62, b / nBranches), 0], mul(rad, R0 * 0.8 + R1 * 0.85))
      const c2 = add(c1, add(mul(rad, (R1 + R2) * 0.72), [0, (R1 + R2) * 0.64, 0]))
      // Drive stalk connecting trunk -> c1 -> c2
      drawBeam(m, [[0, H * 0.26, 0], lerp([0, H * 0.34, 0], c1, 0.5), c1, c2], {
        radius: t => H * mix(0.024, 0.011, t),
        sides: 6,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintBrass,
      })
      drawGear(m, c1, axis, R1, 12, H * 0.02, 5, swayAt, pal, lit, { angle: b * 0.4, altGlow: b % 2 === 1 })
      drawGear(m, c2, norm(add(axis, mul(UP, 0.45))), R2, 10, H * 0.016, 4, swayAt, pal, lit, { angle: b * 0.7 + 0.2, altGlow: b % 2 === 0 })
      // Glowing lantern pip sprouting out of outer gear hub
      drawNodeOrb(m, c2, UP, H * 0.036 * tipK, CLOSED_DROP, 6, swayAt, (u, v) => {
        m.skin(0.8, 0.96, 0.5).ink(pal.tip, 0.95).glow(pal.glow2, (0.65 + 0.35 * v) * lit)
      })
    }
    // Crown horizontal escapement wheel atop the bush
    const topC = [0, H * 0.78, 0]
    drawSegment(m, [0, H * 0.54, 0], topC, 3, { radius: () => H * 0.02, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawGear(m, topC, UP, H * 0.14 * tipK, 14, H * 0.02, 5, swayAt, pal, lit, { altGlow: true })
    addRoots(ctx, m, H, H * 0.075, 'web')
  } else if (style === 'astrolabe') {
    // Regal Botanical Armillary Sphere & Astrolabe Tree!
    const R = H * 0.29 * tipK
    const cy = H * 0.58
    const center = [0, cy, 0]
    // Curved 4-leg tripod cradle pedestal embracing the outer meridian ring
    const baseHub = [0, H * 0.14, 0]
    drawBeam(m, [[0, -H * 0.02, 0], baseHub], {
      radius: t => H * mix(0.085, 0.05, t),
      sides: ctx.sides(10),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU
      const foot = [Math.cos(a) * H * 0.22, -H * 0.015, Math.sin(a) * H * 0.22]
      const rimTouch = [Math.cos(a) * R, cy, Math.sin(a) * R]
      const midC = [Math.cos(a) * R * 0.85, cy - R * 0.72, Math.sin(a) * R * 0.85]
      drawBeam(m, [foot, baseHub, midC, rimTouch], {
        radius: t => H * mix(0.028, 0.016, t),
        sides: 6,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintBrass,
      })
    }

    // Concentric armillary meridian, colure, equatorial & tilted zodiacal ecliptic rings!
    const ringNu = ctx.k(34, 22), ringNv = 6
    const paintRing = (u, v) => {
      const tick = Math.pow(Math.abs(Math.cos(u * TAU * 12)), 8)
      m.skin(0.24, 0.95, 0.42).ink(mixc(bronze, pal.rim, 0.45 + 0.45 * tick), 0.85).glow(tick > 0.6 ? pal.glow2 : pal.glow, (0.2 + tick * 0.65) * lit)
    }
    // 1. Horizontal horizon ring
    drawTorusRing(m, center, UP, R, H * 0.017, ringNu, ringNv, swayAt, paintRing, { flat: 0.55 })
    // 2. Prime meridian ring
    drawTorusRing(m, center, [1, 0, 0], R * 0.96, H * 0.014, ringNu, ringNv, swayAt, paintRing, { flat: 0.65 })
    // 3. Solstitial colure ring
    drawTorusRing(m, center, [0, 0, 1], R * 0.84, H * 0.013, ringNu, ringNv, swayAt, paintRing, { flat: 0.65 })
    // 4. Wide tilted zodiacal ecliptic band + radial strut pins welding it to the central hub!
    const eclAxis = norm([0.38, 0.88, 0.26])
    const ef = frame(center, eclAxis)
    drawTorusRing(m, center, eclAxis, R * 0.72, H * 0.024, ringNu, ringNv, swayAt, paintRing, { flat: 2.1 })
    drawSegment(m, mad(center, ef.x, -R * 0.72), mad(center, ef.x, R * 0.72), 4, { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, mad(center, ef.z, -R * 0.72), mad(center, ef.z, R * 0.72), 4, { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    // 5. Inner glowing brass gear ring
    drawGear(m, center, eclAxis, R * 0.46, 14, H * 0.016, 4, swayAt, pal, lit, { altGlow: true })

    // Piercing polar axis spear & equatorial crossbar welding ALL concentric rings + central crystal core together!
    const poleAxis = norm([0, 0.94, 0.34])
    drawSegment(m, mad(center, poleAxis, -R * 1.18), mad(center, poleAxis, R * 1.28), 6, {
      radius: t => H * mix(0.016, 0.008, Math.abs(t - 0.5) * 1.8),
      sides: 6,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })
    drawSegment(m, [center[0] - R, cy, center[2]], [center[0] + R, cy, center[2]], 5, {
      radius: () => H * 0.01,
      sides: 5,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })
    drawSegment(m, [center[0], cy, center[2] - R], [center[0], cy, center[2] + R], 5, {
      radius: () => H * 0.01,
      sides: 5,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintBrass,
    })
    // Luminous faceted crystal core right at astrolabe center!
    drawNodeOrb(m, mad(center, UP, -H * 0.07 * tipK), UP, H * 0.075 * tipK, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
      m.skin(0.84, 0.96, 0.72).ink(pal.tip, 0.96).glow(pal.glow2, (0.72 + 0.28 * v) * lit)
    }, { glass: true })
    addRoots(ctx, m, H, H * 0.07, 'web')
  } else {
    // 'pendulum': Tall Escapement Clock-Tower & Hanging Pendulum Seed-Bob Tree!
    const postX = H * 0.11
    for (const s of [-1, 1]) {
      drawBeam(m, [[s * postX * 1.25, -H * 0.02, 0], [s * postX, H * 0.45, 0], [s * postX * 0.72, H * 0.86, 0], [0, H * 0.96, 0]], {
        radius: t => H * mix(0.036, 0.014, t),
        sides: 6,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintBrass,
      })
    }
    // Cross-beams & hanging escapement arms
    const yArm1 = H * 0.56, yArm2 = H * 0.78
    drawSegment(m, [-H * 0.26, yArm1, 0], [H * 0.26, yArm1, 0], 5, { radius: () => H * 0.014, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, [-H * 0.18, yArm2, 0], [H * 0.18, yArm2, 0], 4, { radius: () => H * 0.013, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, [0, H * 0.28, 0], [0, H * 0.95, 0], 6, { radius: () => H * 0.015, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    drawSegment(m, [-postX * 1.1, H * 0.28, 0], [postX * 1.1, H * 0.28, 0], 3, { radius: () => H * 0.016, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })

    // Interlocking vertical escapement gears mounted on the clock-tower gantry!
    drawGear(m, [0, H * 0.72, 0], [0, 0, 1], H * 0.16 * tipK, 16, H * 0.022, 6, swayAt, pal, lit)
    drawGear(m, [0, H * 0.47, 0], [0, 0, 1], H * 0.105 * tipK, 12, H * 0.018, 5, swayAt, pal, lit, { angle: 0.22, altGlow: true })

    // Forward brass pivot pin so central pendulum swings cleanly in open air in front of the gears & clear of roots!
    drawSegment(m, [0, H * 0.72, 0], [0, H * 0.72, H * 0.072], 2, { radius: () => H * 0.011, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
    // 5 hanging pendulum seed-bobs swaying cleanly in open air from the cross-beams!
    drawPendulum([0, H * 0.72, H * 0.068], H * 0.42, H * 0.048 * tipK, 0.0)
    drawPendulum([-H * 0.24, yArm1, 0], H * 0.3, H * 0.04 * tipK, 0.25)
    drawPendulum([H * 0.24, yArm1, 0], H * 0.3, H * 0.04 * tipK, 0.55)
    drawPendulum([-H * 0.16, yArm2, 0], H * 0.125, H * 0.03 * tipK, 0.75)
    drawPendulum([H * 0.16, yArm2, 0], H * 0.125, H * 0.03 * tipK, 0.4)
    addRoots(ctx, m, H, H * 0.075, 'buttress')
  }
}

// ---------------------------------------------------------------------------
// 5. GOTHIC RIB-VAULT & STAINED-GLASS TREES ('gothic')
// ---------------------------------------------------------------------------

function buildGothic(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'vault'
  const swayAt = makeSway(H, 0.15)
  const tipK = g.tipSize ?? 1
  const stone = mixc(pal.base, pal.stem, 0.65)
  const stoneHi = mixc(pal.stem, pal.top, 0.7)

  const paintStone = (t, a, p) => {
    const h = clamp(p[1] / H, 0, 1)
    const rib = Math.abs(Math.cos(a * 4)) ** 4
    m.skin(0.25, 0.78, 0.18)
      .ink(mixc(stone, stoneHi, h * 0.8 + rib * 0.2), 0.48 + 0.52 * h)
      .glow(pal.glow, (rib * 0.2 + smooth(0.7, 1, h) * 0.32) * lit)
  }

  /** Draw a soaring Gothic pointed ogive arch from pA up to sharp apex pApex and down to pB. */
  const drawPointedArch = (pA, pApex, pB, r, segs = 6) => {
    for (const endP of [pA, pB]) {
      const pts = []
      const midHoriz = lerp(endP, pApex, 0.5)
      for (let i = 0; i <= segs; i++) {
        const t = i / segs
        // Ogive profile: rises steeply at springer then curves inward sharply into pointed apex
        const x = mix(endP[0], pApex[0], t ** 1.35)
        const z = mix(endP[2], pApex[2], t ** 1.35)
        const y = mix(endP[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82)
        pts.push([x, y, z])
      }
      drawBeam(m, pts, {
        radius: t => r * (1.08 - 0.28 * t),
        sides: 6,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintStone,
      })
    }
  }

  /** Draw a gothic flying buttress arch leaping from outer pier point `pOut` up to nave point `pIn`. */
  const drawFlyingButtress = (pOut, pIn, r, segs = 6) => {
    const pts = []
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const p = lerp(pOut, pIn, t)
      const lift = Math.sin(Math.PI * t) * dist(pOut, pIn) * 0.24
      pts.push([p[0], p[1] + lift, p[2]])
    }
    drawBeam(m, pts, {
      radius: t => r * (1.1 - 0.25 * t),
      sides: 6,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
  }

  /** Draw a jewel-toned translucent stained-glass lancet pane spanning a pointed gothic arch bay! */
  const drawLancetGlass = (pLeft, pRight, pApex, hueIndex) => {
    const baseMid = lerp(pLeft, pRight, 0.5)
    const rows = 5
    const colA = hueIndex % 2 === 0 ? pal.disc : pal.throat
    const colB = hueIndex % 3 === 0 ? pal.rim : pal.tip
    const gC = hueIndex % 2 === 0 ? pal.glow : pal.glow2
    let prevL = pLeft, prevR = pRight
    for (let j = 1; j <= rows; j++) {
      const t = j / rows
      const curL = [
        mix(pLeft[0], pApex[0], t ** 1.35),
        mix(pLeft[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82),
        mix(pLeft[2], pApex[2], t ** 1.35),
      ]
      const curR = [
        mix(pRight[0], pApex[0], t ** 1.35),
        mix(pRight[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82),
        mix(pRight[2], pApex[2], t ** 1.35),
      ]
      const col = mixc(colA, colB, t)
      if (j < rows) {
        drawFacetQuad(m, prevL, prevR, curR, curL, swayAt, (u, v) => {
          const lead = Math.abs(u - 0.5) * 2
          m.skin(0.9, 0.96, 0.65).ink(mixc(col, stone, smooth(0.84, 1, lead) * 0.7), 0.92).glow(gC, (0.58 + 0.35 * (1 - lead)) * lit)
        }, { glass: true })
      } else {
        drawFacetTri(m, prevL, prevR, pApex, swayAt, (u, v) => {
          m.skin(0.9, 0.96, 0.68).ink(colB, 0.95).glow(pal.glow2, 0.85 * lit)
        }, { glass: true })
      }
      prevL = curL; prevR = curR
    }
    // Central vertical dark lead mullion dividing the lancet pane cleanly
    drawSegment(m, baseMid, pApex, 4, {
      radius: () => H * 0.0065,
      sides: 4,
      capStart: true,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
  }

  /** Draw a circular Gothic Stained-Glass Rose Window with dark mullions & jewel-toned glass petals! */
  const drawRoseWindow = (center, normal, R, petals = 10) => {
    const f = frame(center, normal, UP)
    const rimR = Math.max(H * 0.016, R * 0.085)
    // Outer stone rose wheel & inner boss ring
    drawTorusRing(m, center, f.y, R, rimR, ctx.k(28, 18), 6, swayAt, (u, v, p, n) => paintStone(0.7, u * TAU, p))
    drawTorusRing(m, center, f.y, R * 0.42, rimR * 0.62, ctx.k(20, 14), 5, swayAt, (u, v, p, n) => paintStone(0.8, u * TAU, p))
    // Central glowing rose boss hub
    drawNodeOrb(m, mad(center, f.y, -rimR * 0.6), f.y, rimR * 1.4, [
      [0, 0], [0.95, 0.25], [1.0, 0.55], [0.85, 0.85], [0, 1.0],
    ], 8, swayAt, () => m.skin(0.85, 0.96, 0.6).ink(pal.tip, 0.96).glow(pal.glow2, 0.92 * lit), { glass: true })

    // Radial mullions + jewel-toned translucent stained-glass petals inside every bay!
    for (let i = 0; i < petals; i++) {
      const a0 = (i / petals) * TAU
      const a1 = ((i + 1) / petals) * TAU
      const aMid = (a0 + a1) * 0.5
      const dir0 = add(mul(f.x, Math.cos(a0)), mul(f.z, Math.sin(a0)))
      const dir1 = add(mul(f.x, Math.cos(a1)), mul(f.z, Math.sin(a1)))
      const dirM = add(mul(f.x, Math.cos(aMid)), mul(f.z, Math.sin(aMid)))

      // Dark stone radial spoke mullion from center to outer wheel
      drawSegment(m, center, mad(center, dir0, R), 3, {
        radius: () => rimR * 0.52,
        sides: 4,
        capStart: true,
        capEnd: true,
        swayAt,
        paint: paintStone,
      })
      // Inner stained-glass petal wedge (center -> inner ring)
      const in0 = mad(center, dir0, R * 0.42)
      const in1 = mad(center, dir1, R * 0.42)
      const out0 = mad(center, dir0, R * 0.96)
      const out1 = mad(center, dir1, R * 0.96)
      const outM = mad(center, dirM, R * 0.98)
      const jewelIn = i % 2 === 0 ? pal.disc : pal.throat
      const jewelOut = i % 3 === 0 ? pal.rim : (i % 2 === 0 ? pal.tip : pal.disc)
      const glowIn = i % 2 === 0 ? pal.glow : pal.glow2
      const glowOut = i % 2 === 0 ? pal.glow2 : pal.glow

      drawFacetTri(m, center, in0, in1, swayAt, (u, v) => {
        m.skin(0.92, 0.96, 0.72).ink(jewelIn, 0.95).glow(glowIn, (0.65 + 0.3 * v) * lit)
      }, { glass: true })
      // Outer cusped stained-glass petal (two triangles meeting at outer pointed trefoil peak!)
      drawFacetTri(m, in0, out0, outM, swayAt, (u, v) => {
        m.skin(0.92, 0.96, 0.74).ink(mixc(jewelIn, jewelOut, v), 0.95).glow(glowOut, (0.6 + 0.35 * v) * lit)
      }, { glass: true })
      drawFacetTri(m, in0, outM, in1, swayAt, (u, v) => {
        m.skin(0.92, 0.96, 0.74).ink(jewelOut, 0.96).glow(glowOut, (0.72 + 0.25 * v) * lit)
      }, { glass: true })
      drawFacetTri(m, in1, outM, out1, swayAt, (u, v) => {
        m.skin(0.92, 0.96, 0.74).ink(mixc(jewelIn, jewelOut, v), 0.95).glow(glowOut, (0.6 + 0.35 * v) * lit)
      }, { glass: true })
    }
  }

  /** Draw a gothic pinnacle spire with sharp needle finial. */
  const drawSpire = (baseP, spireH, baseR) => {
    drawBeam(m, [baseP, mad(baseP, UP, spireH * 0.45), mad(baseP, UP, spireH)], {
      radius: t => baseR * Math.pow(1 - t * 0.94, 1.35),
      facets: 6,
      capStart: baseP[1] > H * 0.01,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
    drawNodeOrb(m, mad(baseP, UP, spireH * 0.94), UP, baseR * 0.65, CLOSED_CRYSTAL, 4, swayAt, (u, v) => {
      m.skin(0.75, 0.95, 0.5).ink(pal.tip, 0.96).glow(pal.glow2, (0.72 + 0.28 * v) * lit)
    })
  }

  if (style === 'vault') {
    // Classic Gothic Rib-Vaulted Cathedral Tree: central clustered pier, soaring ogive vault ribs, flying buttresses & stained glass!
    const nBays = 6
    const ribR = H * 0.022
    const outerR = H * 0.28 * tipK
    const vaultBaseY = H * 0.34
    const keystone = [0, H * 0.78, 0]

    // Central clustered gothic column shaft (fluted stone section)
    drawBeam(m, [[0, -H * 0.02, 0], [0, vaultBaseY, 0], keystone], {
      radius: t => H * mix(0.082, 0.042, t),
      sides: ctx.sides(12),
      section: a => 1 + 0.16 * Math.cos(a * nBays),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
    // Soaring central gothic needle spire above the rib-vault keystone
    drawSpire([0, H * 0.75, 0], H * 0.28, H * 0.056)

    const springers = []
    for (let i = 0; i < nBays; i++) {
      const a = (i / nBays) * TAU
      const foot = [Math.cos(a) * outerR, -H * 0.02, Math.sin(a) * outerR]
      const pierTop = [Math.cos(a) * outerR * 0.96, H * 0.48, Math.sin(a) * outerR * 0.96]
      springers.push(pierTop)
      // Outer pinnacle pier + mini spire
      drawSegment(m, foot, pierTop, 4, { radius: t => H * mix(0.044, 0.028, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawSpire(pierTop, H * 0.14, H * 0.026)
      // Flying buttress leaping from outer pier into central column
      drawFlyingButtress([Math.cos(a) * outerR * 0.96, H * 0.34, Math.sin(a) * outerR * 0.96], [0, H * 0.56, 0], ribR * 0.85)
      // Soaring rib-vault arch sweeping from outer pier up to the high central keystone!
      drawFlyingButtress(pierTop, keystone, ribR)
    }
    // Perimeter pointed lancet arches & glowing stained-glass windows linking adjacent outer piers!
    for (let i = 0; i < nBays; i++) {
      const pL = springers[i], pR = springers[(i + 1) % nBays]
      const mid = lerp(pL, pR, 0.5)
      const apex = [mid[0] * 0.86, H * 0.66, mid[2] * 0.86]
      drawPointedArch(pL, apex, pR, ribR * 0.78, 5)
      drawSegment(m, apex, keystone, 3, { radius: () => ribR * 0.72, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawLancetGlass(pL, pR, apex, i)
    }
    addRoots(ctx, m, H, H * 0.09, 'buttress')
  } else if (style === 'rose') {
    // Iconic Gothic Stained-Glass Rose-Window Bloom!
    const roseR = H * 0.28 * tipK
    const roseC = [0, H * 0.62, 0]
    const nPetals = Math.max(8, Math.min(12, Math.round(ctx.k(10, 8) / 2) * 2))
    // Twin clustered Gothic tracery stems rising into a pointed arch gable framing the rose window
    const span = roseR * 1.12
    const pL0 = [-span * 0.88, -H * 0.02, 0], pR0 = [span * 0.88, -H * 0.02, 0]
    const pL1 = [-span, H * 0.56, 0], pR1 = [span, H * 0.56, 0]
    const gableApex = [0, H * 0.99, 0]
    drawBeam(m, [pL0, [-span * 0.96, H * 0.28, 0], pL1], { radius: t => H * mix(0.048, 0.032, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
    drawBeam(m, [pR0, [span * 0.96, H * 0.28, 0], pR1], { radius: t => H * mix(0.048, 0.032, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
    // Central clustered pedestal shaft supporting the bottom rim of the rose window
    drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.22, 0], [0, roseC[1] - roseR, 0]], {
      radius: t => H * mix(0.064, 0.036, t),
      sides: 8,
      section: a => 1 + 0.14 * Math.cos(a * 6),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
    // Pointed arch gable & twin side pinnacles framing the rose window
    drawPointedArch(pL1, gableApex, pR1, H * 0.026, 7)
    drawSpire(pL1, H * 0.2, H * 0.03)
    drawSpire(pR1, H * 0.2, H * 0.03)
    drawSpire(gableApex, H * 0.08, H * 0.02)
    // Flanking ground flying buttresses stabilizing the rose frame in Z
    for (const zs of [-1, 1]) {
      drawFlyingButtress([0, -H * 0.015, zs * H * 0.24], [0, roseC[1] - roseR * 0.92, 0], H * 0.022)
    }
    // Lower pointed lancet stained-glass bay below the rose window
    drawPointedArch([-span * 0.92, H * 0.12, 0], [0, roseC[1] - roseR * 0.95, 0], [span * 0.92, H * 0.12, 0], H * 0.018, 5)
    drawLancetGlass([-span * 0.9, H * 0.12, 0], [span * 0.9, H * 0.12, 0], [0, roseC[1] - roseR * 0.95, 0], 1)

    // Monumental translucent Stained-Glass Rose Window!
    drawRoseWindow(roseC, [0, 0, 1], roseR, nPetals)
    // Solidly bridge rose rim left/right/top into the gable arch so 0 floating!
    drawSegment(m, pL1, [roseC[0] - roseR, roseC[1], 0], 2, { radius: () => H * 0.02, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    drawSegment(m, pR1, [roseC[0] + roseR, roseC[1], 0], 2, { radius: () => H * 0.02, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    drawSegment(m, gableApex, [roseC[0], roseC[1] + roseR, 0], 2, { radius: () => H * 0.018, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    addRoots(ctx, m, H, H * 0.085, 'buttress')
  } else if (style === 'buttress') {
    // Double-tiered Monumental Flying-Buttress Cathedral Canopy!
    const nPiers = 6
    const outerR = H * 0.34 * tipK
    const innerR = H * 0.13 * tipK
    // Soaring central lantern tower
    drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.45, 0], [0, H * 0.82, 0]], {
      radius: t => H * mix(0.095, 0.055, t),
      sides: ctx.sides(12),
      section: a => 1 + 0.15 * Math.cos(a * nPiers),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
    drawSpire([0, H * 0.8, 0], H * 0.24, H * 0.062)

    const innerCols = []
    for (let i = 0; i < nPiers; i++) {
      const a = (i / nPiers) * TAU
      const outFoot = [Math.cos(a) * outerR, -H * 0.02, Math.sin(a) * outerR]
      const outMid = [Math.cos(a) * outerR * 0.94, H * 0.32, Math.sin(a) * outerR * 0.94]
      const outTop = [Math.cos(a) * outerR * 0.88, H * 0.56, Math.sin(a) * outerR * 0.88]
      const inLow = [Math.cos(a) * innerR, H * 0.48, Math.sin(a) * innerR]
      const inHigh = [Math.cos(a) * innerR * 0.85, H * 0.72, Math.sin(a) * innerR * 0.85]
      innerCols.push(inLow)

      // Outer buttress pier + towering pinnacle finial
      drawBeam(m, [outFoot, outMid, outTop], {
        radius: t => H * mix(0.046, 0.024, t),
        facets: 6,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintStone,
      })
      drawSpire(outTop, H * 0.17, H * 0.026)

      // DOUBLE-TIERED Gothic flying buttress arches leaping onto the central nave!
      drawFlyingButtress(outMid, inLow, H * 0.02)
      drawFlyingButtress(outTop, inHigh, H * 0.017)
      // Clerestory lantern rib connecting inLow -> inHigh -> central spire
      drawSegment(m, inLow, inHigh, 3, { radius: () => H * 0.018, facets: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawSegment(m, inHigh, [0, H * 0.8, 0], 2, { radius: () => H * 0.016, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    }
    // Glowing stained-glass clerestory lancets ringing the central lantern!
    for (let i = 0; i < nPiers; i++) {
      const pL = innerCols[i], pR = innerCols[(i + 1) % nPiers]
      const mid = lerp(pL, pR, 0.5)
      const apex = [mid[0] * 0.9, H * 0.74, mid[2] * 0.9]
      drawPointedArch(pL, apex, pR, H * 0.014, 5)
      drawLancetGlass(pL, pR, apex, i)
    }
    addRoots(ctx, m, H, H * 0.095, 'buttress')
  } else {
    // 'cathedral': Multi-Spired Stained-Glass Cathedral-Grove Flora!
    // Central main spire + 4 flanking apse/choir spires linked by pointed arcades & miniature rose medallions!
    drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.42, 0], [0, H * 0.74, 0]], {
      radius: t => H * mix(0.09, 0.052, t),
      sides: 12,
      section: a => 1 + 0.14 * Math.cos(a * 4),
      capStart: false,
      capEnd: true,
      swayAt,
      paint: paintStone,
    })
    drawSpire([0, H * 0.72, 0], H * 0.32, H * 0.058)

    const nChapels = 4
    const chapR = H * 0.23 * tipK
    const chapelTops = []
    for (let i = 0; i < nChapels; i++) {
      const a = (i / nChapels) * TAU + Math.PI * 0.25
      const cFoot = [Math.cos(a) * chapR, -H * 0.02, Math.sin(a) * chapR]
      const cMid = [Math.cos(a) * chapR, H * 0.34, Math.sin(a) * chapR]
      const cTop = [Math.cos(a) * chapR * 0.95, H * 0.52, Math.sin(a) * chapR * 0.95]
      chapelTops.push(cTop)
      drawBeam(m, [cFoot, cMid, cTop], {
        radius: t => H * mix(0.054, 0.032, t),
        facets: 6,
        capStart: false,
        capEnd: true,
        swayAt,
        paint: paintStone,
      })
      drawSpire(cTop, H * 0.24, H * 0.034)
      drawFlyingButtress(cTop, [0, H * 0.7, 0], H * 0.018)
      drawFlyingButtress(cMid, [0, H * 0.5, 0], H * 0.02)
    }
    // Pointed gables + stained-glass lancets + miniature rose medallions on all 4 facades!
    for (let i = 0; i < nChapels; i++) {
      const pL = chapelTops[i], pR = chapelTops[(i + 1) % nChapels]
      const mid = lerp(pL, pR, 0.5)
      const normOut = norm([mid[0], 0, mid[2]])
      const gApex = [mid[0] * 0.95, H * 0.66, mid[2] * 0.95]
      drawPointedArch([pL[0], H * 0.22, pL[2]], gApex, [pR[0], H * 0.22, pR[2]], H * 0.018, 6)
      drawLancetGlass([pL[0], H * 0.22, pL[2]], [pR[0], H * 0.22, pR[2]], gApex, i)
      // Miniature glowing stained-glass rose window set right inside each pointed gable!
      const roseC = [mid[0] * 0.96, H * 0.48, mid[2] * 0.96]
      drawRoseWindow(roseC, normOut, H * 0.082 * tipK, 6)
      drawSegment(m, [0, H * 0.48, 0], roseC, 2, { radius: () => H * 0.014, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    }
    addRoots(ctx, m, H, H * 0.095, 'buttress')
  }
}

// ---------------------------------------------------------------------------
// Public Dispatcher
// ---------------------------------------------------------------------------

const BUILDERS = {
  tensegrity: buildTensegrity,
  mobius: buildMobius,
  origami: buildOrigami,
  clockwork: buildClockwork,
  gothic: buildGothic,
}

/** Compile a declarative kinetic / impossible-geometry spec into an AstrobotanyJS build(ctx, m) function. */
export function makeKineticBuilder(spec) {
  const fn = BUILDERS[spec.archetype]
  if (!fn) throw new Error(`Unknown kinetic archetype: ${spec.archetype}`)
  return function buildKineticFlora(ctx, m) {
    fn(ctx, m, spec)
    m.at().flex(0).glow()
  }
}
