// Kinetic, Clockwork & Impossible-Geometry Flora Engine — Hero Edition.
// 5 procedural architectural/mathematical alien-flora archetypes with 4 distinct seed plans per style:
//   1. Tensegrity Canopy Trees ('tensegrity'): floating dark struts suspended by fine taut silk cables & veined canopy sails
//   2. Mobius & Klein-Bottle Ribbon Plants ('mobius'): non-orientable surfaces with crisp shading & narrow edge filaments
//   3. Origami / Miura-Fold Creased Flora ('origami'): sharp Miura-ori tessellations, crane flocks & solar-sail lotuses
//   4. Clockwork Orrery & Astrolabe Trees ('clockwork'): patinated bronze/brass interlocking gears, armillary rings & pendulums
//   5. Gothic Rib-Vault & Stained-Glass Trees ('gothic'): carved dark stone flying buttresses, vaulted spires & jewel rose windows
import {
  add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU,
} from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, surface } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const CLOSED_CRYSTAL = [[0, -0.35], [0.68, 0.12], [0.82, 1.55], [0.76, 2.15], [0, 3.1]]
const CLOSED_DROP = [[0, -0.25], [0.45, 0.35], [0.9, 1.15], [0.8, 1.85], [0.35, 2.85], [0, 3.85]]

// ---------------------------------------------------------------------------
// Shared Zero-Tear Structural Primitives & Material Shaders
// ---------------------------------------------------------------------------

function makeSway(H, maxFlex = 0.22) {
  return y => clamp(y / Math.max(H, 0.01), 0, 1) * maxFlex
}

function makeCurve(p0, p1, segs, bowVec = [0, 0, 0]) {
  const pts = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const b = Math.sin(Math.PI * t)
    const q = lerp(p0, p1, t)
    pts.push([q[0] + bowVec[0] * b, q[1] + bowVec[1] * b, q[2] + bowVec[2] * b])
  }
  return pts
}

/** Morphology-matched dark grounded anchor (NEVER cookie-cutter `ROOTS.web`!). */
function addKineticBase(ctx, m, H, r, style = 'buttress', origins = [[0, 0, 0]], swayAt = null) {
  const { pal, rng } = ctx
  const darkBase = scaleC(mixc(pal.base, [0.05, 0.05, 0.06], 0.65), 0.68)
  const midBase = scaleC(mixc(pal.base, pal.stem, 0.5), 0.78)
  const sw = swayAt ?? makeSway(H, 0.18)

  if (style === 'plinth') {
    const nu = 12, nv = 5
    for (const o of origins) {
      m.at()
      // flip: true -> outward +Y normal on radial disk!
      surface(m, nu, nv, (u, v) => {
        const a = u * TAU
        const lobe = 1 + 0.08 * Math.cos(a * 6)
        const rad = r * 2.2 * v * lobe
        const step = v < 0.45 ? 1.0 : v < 0.78 ? 0.62 : mix(0.62, 0, (v - 0.78) / 0.22)
        const y = Math.max(-H * 0.012, H * 0.075 * step * (1 - smooth(0.92, 1, v)) - smooth(0.92, 1, v) * H * 0.01)
        return [o[0] + Math.cos(a) * rad, y, o[2] + Math.sin(a) * rad]
      }, {
        loop: true, flip: true,
        paint: (u, v, p, n) => {
          const sh = clamp(dot(n, norm([0.38, 0.85, 0.35])) * 0.5 + 0.5)
          m.root(p, UP, false).bind(sw(p[1]), 0).flex(0)
            .skin(0.14, 0.72, 0.22)
            .ink(ctx.mark(mixc(darkBase, midBase, 0.18 + 0.5 * sh), p, v), ctx.ground(p) * (0.45 + 0.55 * sh))
            .glow()
        },
      })
    }
    return
  }

  if (style === 'claws') {
    for (const o of origins) {
      const nClaws = rng.int(4, 6), a0 = rng.range(0, TAU)
      for (let i = 0; i < nClaws; i++) {
        const a = a0 + (i / nClaws) * TAU + rng.range(-0.2, 0.2)
        const reach = r * rng.range(2.2, 3.1)
        const hArch = H * rng.range(0.055, 0.11)
        drawBeam(m, [
          [o[0], H * 0.07, o[2]],
          [o[0] + Math.cos(a) * reach * 0.45, hArch, o[2] + Math.sin(a) * reach * 0.45],
          [o[0] + Math.cos(a) * reach, -H * 0.015, o[2] + Math.sin(a) * reach],
        ], {
          radius: t => r * mix(0.68, 0.24, t), facets: 6, capStart: true, capEnd: true, swayAt: sw,
          paint: (t, ang, p, n) => {
            const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
            m.skin(0.14, 0.84, 0.3).ink(ctx.mark(mixc(darkBase, midBase, 0.18 + 0.55 * sh), p, t), ctx.ground(p) * (0.45 + 0.55 * sh)).glow()
          },
        })
      }
    }
    return
  }

  const fn = ROOTS[style] ?? ROOTS.buttress
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r: Math.max(H * 0.04, r), t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.2, o[2]], r: Math.max(H * 0.02, r * 0.52), t: 0.2, flex: 0.06, phase: 0, len: H * 0.2, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  fn(ctx.fork('roots'), m.at().flex(0).glow(), { limbs, tips: [], height: H, length: H })
  m.at().flex(0).glow()
}

/** Watertight closed-end structural tube along `path`, skin-rooted with height-coherent sway. */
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
  const R = fs.map(f => Math.max(1e-5, radius(f.t)))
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
    loop: true, thin, glass,
    paint: (u, v, p, n) => {
      const { t } = rows[Math.round(v * nv)]
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, t, 0)
      paint?.(t, u * TAU, p, n)
    },
  })
}

function drawSegment(m, pA, pB, segs, opts) {
  const pts = []
  for (let i = 0; i <= segs; i++) pts.push(lerp(pA, pB, i / segs))
  return drawBeam(m, pts, opts)
}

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
    loop: true, glass: !!opts.glass, thin: !!opts.thin,
    paint: (u, v, p, nrm) => {
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, v, u)
      paintFn?.(u, v, p, nrm)
    },
  })
}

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
      P[j * cols + i] = [
        f.o[0] + (f.x[0] * ca + f.z[0] * sa) * rad + f.y[0] * y,
        f.o[1] + (f.x[1] * ca + f.z[1] * sa) * rad + f.y[1] * y,
        f.o[2] + (f.x[2] * ca + f.z[2] * sa) * rad + f.y[2] * y,
      ]
      N[j * cols + i] = norm([
        (f.x[0] * ca + f.z[0] * sa) * cb + f.y[0] * (sb / Math.max(0.2, flat)),
        (f.x[1] * ca + f.z[1] * sa) * cb + f.y[1] * (sb / Math.max(0.2, flat)),
        (f.x[2] * ca + f.z[2] * sa) * cb + f.y[2] * (sb / Math.max(0.2, flat)),
      ])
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
      m.quad(base + j * cols + i, base + jn * cols + i, base + jn * cols + inx, base + j * cols + inx)
    }
  }
  m.thin(false)
}

/**
 * Watertight procedural toothed clockwork gear in museum-grade patinated bronze & antique brass!
 * ZERO glow on rims, teeth, and spokes — crisp metallic contrast, patina mottling, and glowing jewel hub ONLY!
 */
function drawGear(ctx, m, center, axis, R, teeth, thickness, spokes, swayAt, opts = {}) {
  const { pal, lit, height: H } = ctx
  const f = frame(center, axis, opts.hint)
  const toothD = R * (opts.toothRatio ?? 0.16)
  const rTip = R + toothD * 0.5
  const rRoot = R - toothD * 0.5
  const rimW = R * (opts.rimRatio ?? 0.18)
  const rInner = Math.max(R * 0.24, rRoot - rimW)
  const hubR = Math.max(R * 0.21, thickness * 0.9)
  const halfT = thickness * 0.5
  const spinOff = opts.angle ?? 0

  const darkBronze = scaleC(mixc(pal.base, [0.06, 0.048, 0.038], 0.58), 0.65)
  const midBronze = scaleC(mixc(pal.stem, pal.top, 0.45), 0.82)
  const antiqueBrass = mixc(pal.top, pal.rim, 0.48)
  const jewelGlow = opts.altGlow ? pal.glow2 : pal.glow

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
      const isOuter = ri === 1 || ri === 2
      const sh = clamp(dot(nrm, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
      const patina = 0.5 + 0.5 * fbm(p[0] * 14 / H, p[1] * 14 / H, p[2] * 14 / H, 2)
      const col = isTooth
        ? mixc(midBronze, antiqueBrass, 0.45 + 0.4 * sh)
        : (isOuter ? mixc(darkBronze, midBronze, 0.25 + 0.55 * sh * patina) : darkBronze)
      m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, ci / cols, 0)
        .skin(0.12, 0.92, 0.42)
        .ink(ctx.mark(col, p, ci / cols), ctx.ground(p) * (isTooth ? 0.65 + 0.35 * sh : 0.45 + 0.55 * sh))
        .glow()
      m.v(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2])
    }
  }
  for (let ri = 0; ri < 4; ri++) {
    const rn = (ri + 1) % 4
    for (let ci = 0; ci < cols; ci++) {
      const cn = (ci + 1) % cols
      m.quad(base + ri * cols + ci, base + rn * cols + ci, base + rn * cols + cn, base + ri * cols + cn)
    }
  }

  // Dark bronze hub boss with small glowing jewel bearing set right in the center cap!
  const hubProf = [
    [0, -halfT * 1.45], [hubR * 0.78, -halfT * 1.45], [hubR, -halfT * 1.1],
    [hubR, halfT * 1.1], [hubR * 0.78, halfT * 1.45], [0, halfT * 1.45],
  ]
  drawNodeOrb(m, center, f.y, 1, hubProf, Math.max(6, Math.min(10, spokes * 2)), swayAt, (u, v, p, n) => {
    const jewel = v < 0.16 || v > 0.84
    if (jewel) {
      m.skin(0.55, 0.96, 0.5).ink(mixc(pal.tip, jewelGlow, 0.35), 1).glow(jewelGlow, 0.78 * lit)
    } else {
      const sh = clamp(dot(n, UP) * 0.5 + 0.5)
      m.skin(0.14, 0.9, 0.38).ink(ctx.mark(mixc(darkBronze, midBronze, 0.25 + 0.5 * sh), p, v), 0.5 + 0.5 * sh).glow()
    }
  })

  // Solid brushed-bronze radial spokes starting directly from `center` for 0.000 vertex contact!
  const spokeR = Math.max(thickness * 0.34, R * 0.048)
  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * TAU + spinOff
    const dir = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    drawSegment(m, center, mad(center, dir, rInner + rimW * 0.35), 2, {
      radius: t => spokeR * (1.05 - 0.18 * Math.sin(Math.PI * t)),
      sides: 5, flat: 0.75, capStart: true, capEnd: true, swayAt,
      paint: (t, ang, p, n) => {
        const sh = clamp(dot(n, UP) * 0.5 + 0.5)
        m.skin(0.14, 0.9, 0.35).ink(ctx.mark(mixc(darkBronze, antiqueBrass, 0.25 + 0.5 * sh), p, t), 0.5 + 0.5 * sh).glow()
      },
    })
  }
}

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

/**
 * Sculpted botanical sail-crown pod for tensegrity crowns!
 * Replaces the giant blown-out white neon puff with a dark fluted calyx cup,
 * gracefully arched ribbed/veined petal sails (ZERO washout glow!), and a single tiny glowing nectar core!
 */
function drawSculptedSailPod(ctx, m, p0, dir, R, swayAt, ph, glass = false) {
  const { pal, lit } = ctx
  const f = frame(p0, dir)
  const sides = ctx.sides(10)
  const calyxDark = scaleC(mixc(pal.base, pal.stem, 0.55), 0.55)
  const calyxHi = mixc(pal.stem, pal.top, 0.45)

  // 1) Sculpted dark ribbed calyx cup seated solidly on strut tip (ZERO glow!)
  drawNodeOrb(m, mad(p0, f.y, -R * 0.16), f.y, R * 0.65, [
    [0, 0], [0.52, 0.16], [0.95, 0.62], [1.05, 0.95], [0.62, 1.02], [0, 0.78],
  ], sides, swayAt, (u, v, p, n) => {
    const flute = 0.5 + 0.5 * Math.cos(u * TAU * 5)
    const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
    m.skin(0.18, 0.76, 0.25)
      .ink(ctx.mark(mixc(calyxDark, calyxHi, 0.15 + 0.55 * v * sh + 0.15 * flute), p, v), 0.42 + 0.58 * v)
      .glow()
  })

  // 2) Tiny focal luminous nectar pearl nestled deep inside the calyx (ONLY glowing focal point!)
  const pR = R * 0.26
  drawNodeOrb(m, mad(p0, f.y, R * 0.32), f.y, pR, PROFILES.ball, 8, swayAt, (u, v) => {
    m.skin(0.68, 0.96, 0.6).ink(pal.tip, 1).glow(pal.glow2, (0.65 + 0.3 * v) * lit)
  })

  // 3) Radiating sculpted veined canopy sails/petals (real curved organic petals, ZERO white-out!)
  const petals = Math.max(4, Math.min(7, ctx.k(6, 4)))
  const petalDark = mixc(pal.throat, pal.base, 0.38)
  const petalMid = pal.discAt(0.52)
  const petalRim = mixc(pal.rim, pal.top, 0.35)
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU + ph * 3.1
    const rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const pDir = norm(add(mul(rad, 0.84), mul(f.y, 0.54)))
    const pf = frame(mad(p0, f.y, R * 0.24), pDir, f.y)
    const L = R * 2.25, W = R * 0.76
    m.at()
    surface(m, 6, 7, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.72 * (1 - 0.15 * v)
      const ruffle = Math.sin(v * Math.PI * 3 + i) * R * 0.05 * Math.abs(s) * v
      const lx = s * W * env
      const ly = v * L
      const lz = -v * v * R * 0.42 + (1 - s * s) * R * 0.16 * env + ruffle
      return [
        pf.o[0] + pf.x[0] * lx + pf.y[0] * ly + pf.z[0] * lz,
        pf.o[1] + pf.x[1] * lx + pf.y[1] * ly + pf.z[1] * lz,
        pf.o[2] + pf.x[2] * lx + pf.y[2] * ly + pf.z[2] * lz,
      ]
    }, {
      thin: !glass, glass,
      paint: (u, v, p, n) => {
        const edge = Math.abs(u - 0.5) * 2
        const midrib = Math.exp(-(((u - 0.5) * 16) ** 2))
        const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
        const col = mixc(petalDark, mixc(petalMid, petalRim, edge * 0.45 + midrib * 0.28), smooth(0.08, 0.92, v))
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(R * 0.14, smooth(0.32, 1, v), ph + i * 0.13)
          .skin(glass ? 0.84 : 0.42, 0.72, 0.28)
          .ink(ctx.mark(col, p, v), 0.42 + 0.58 * (0.35 + 0.65 * v) * (0.65 + 0.35 * sh))
        // Subtle narrow midrib vein glint ONLY (<= 0.18 * lit) — NEVER neon washout!
        if (midrib > 0.35 && v < 0.82) m.glow(pal.glow, midrib * 0.18 * lit)
        else m.glow()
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
  const swayAt = makeSway(H, 0.2)
  const strutSides = ctx.sides(8)
  const cableSides = Math.max(4, ctx.sides(5))
  const cableR = H * 0.0038
  const strutR = H * (0.02 + (g.girth ?? 0.05) * 0.08)
  const tipK = g.tipSize ?? 1
  const yaw = rng.range(0, TAU)
  const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
  const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]

  const strutDark = scaleC(mixc(pal.base, [0.05, 0.055, 0.07], 0.62), 0.66)
  const strutMid = scaleC(mixc(pal.stem, pal.top, 0.42), 0.82)
  const ferruleBrass = mixc(pal.top, pal.rim, 0.48)

  /** Crisp dark metallic/ironwood compression strut paint (ZERO glow!). */
  const paintStrut = (t, a, p, n) => {
    const collar = smooth(0.1, 0, t) + smooth(0.9, 1, t)
    const flute = 0.5 + 0.5 * Math.cos(a * 4)
    const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
    const col = mixc(mixc(strutDark, strutMid, 0.2 + 0.55 * sh + 0.12 * flute), ferruleBrass, collar * 0.65)
    m.skin(0.14, 0.88, 0.34)
      .ink(ctx.mark(col, p, t), ctx.ground(p) * (0.44 + 0.56 * sh))
      .glow()
  }

  /** Ultra-fine taut pearlescent silk tension cable (delicate glint, NEVER blinding neon!). */
  const paintCable = (t, a, p) => {
    m.skin(0.68, 0.94, 0.48)
      .ink(mixc(pal.rim, pal.tip, 0.45), 0.88)
      .glow(pal.glow, (0.12 + 0.12 * Math.sin(Math.PI * t)) * lit)
  }

  const drawStrut = (p0, p1, rScale = 1) => {
    const d = sub(p1, p0), L = len(d)
    if (L < 1e-4) return
    const dir = mul(d, 1 / L)
    drawSegment(m, p0, p1, 4, {
      radius: t => strutR * rScale * (0.82 + 0.32 * Math.sin(Math.PI * t)),
      sides: strutSides, section: a => 1 + 0.08 * Math.cos(a * 4),
      capStart: true, capEnd: true, swayAt, paint: paintStrut,
    })
    // Crisp dark brass end-ferrule collars (ZERO glow!)
    for (const endP of [p0, p1]) {
      drawNodeOrb(m, mad(endP, dir, -strutR * 0.55 * rScale), dir, strutR * rScale * 1.24, [
        [0, 0], [0.95, 0.24], [1.0, 0.55], [0.85, 0.85], [0, 1.05],
      ], Math.max(5, strutSides - 2), swayAt, (u, v, p, n) => {
        const sh = clamp(dot(n, UP) * 0.5 + 0.5)
        m.skin(0.16, 0.92, 0.42).ink(mixc(strutDark, ferruleBrass, 0.35 + 0.55 * sh), 0.55 + 0.45 * sh).glow()
      })
    }
  }

  const drawCable = (p0, p1, rMul = 1) => {
    drawSegment(m, p0, p1, 4, {
      radius: () => cableR * rMul, sides: cableSides, capStart: true, capEnd: true, swayAt, paint: paintCable,
    })
  }

  /** Helper to build one leaning/twisting tensegrity prism column from `origin` along `leanVec`. */
  const drawTensegrityColumn = (origin, hCol, baseR, nPerRing, tiers, leanVec, twistDir = 1, crownType = 'sails') => {
    const baseNodes = []
    for (let i = 0; i < nPerRing; i++) {
      const a = yaw + (i / nPerRing) * TAU
      const gFoot = [origin[0] + Math.cos(a) * baseR * 1.18, origin[1] - H * 0.015, origin[2] + Math.sin(a) * baseR * 1.18]
      const anchorTop = [origin[0] + Math.cos(a) * baseR * 0.92 + leanVec[0] * 0.08, origin[1] + hCol * 0.16, origin[2] + Math.sin(a) * baseR * 0.92 + leanVec[2] * 0.08]
      baseNodes.push(anchorTop)
      drawSegment(m, gFoot, anchorTop, 4, { radius: t => strutR * mix(1.35, 0.88, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
      drawSegment(m, [origin[0], origin[1] - H * 0.01, origin[2]], gFoot, 2, { radius: t => strutR * mix(1.15, 0.82, t), sides: strutSides, capStart: true, capEnd: true, swayAt, paint: paintStrut })
    }
    for (let i = 0; i < nPerRing; i++) drawCable(baseNodes[i], baseNodes[(i + 1) % nPerRing], 1.05)

    let prevTop = baseNodes, finalTop = baseNodes, finalDirs = []
    const twistStep = (TAU / nPerRing) * 0.62 * twistDir
    for (let tier = 0; tier < tiers; tier++) {
      const f0 = tier / tiers, f1 = (tier + 1) / tiers
      const yBot = origin[1] + hCol * mix(0.11, 0.66, f0)
      const yTop = origin[1] + hCol * mix(0.42, 0.94, f1)
      const rBot = baseR * mix(0.88, crownType === 'needle' ? 0.3 : 0.58, f0)
      const rTop = baseR * mix(0.78, crownType === 'needle' ? 0.2 : 0.52, f1)
      const cBot = [origin[0] + leanVec[0] * (f0 * f0 * 0.85), yBot, origin[2] + leanVec[2] * (f0 * f0 * 0.85)]
      const cTop = [origin[0] + leanVec[0] * (f1 * f1), yTop, origin[2] + leanVec[2] * (f1 * f1)]
      const aBase = yaw + tier * (TAU / (nPerRing * 2)) * twistDir
      const botPts = [], topPts = [], tierDirs = []

      for (let i = 0; i < nPerRing; i++) {
        const a0 = aBase + (i / nPerRing) * TAU
        const a1 = a0 + twistStep * (tier % 2 === 0 ? 1 : -1)
        const pBot = [cBot[0] + Math.cos(a0) * rBot, yBot, cBot[2] + Math.sin(a0) * rBot]
        const pTop = [cTop[0] + Math.cos(a1) * rTop, yTop, cTop[2] + Math.sin(a1) * rTop]
        botPts.push(pBot); topPts.push(pTop); tierDirs.push(norm(sub(pTop, pBot)))
        drawStrut(pBot, pTop, mix(1.0, 0.62, f1))
      }
      for (let i = 0; i < nPerRing; i++) {
        drawCable(botPts[i], botPts[(i + 1) % nPerRing])
        drawCable(topPts[i], topPts[(i + 1) % nPerRing])
        drawCable(prevTop[i], botPts[i], 1.1)
        drawCable(prevTop[i], botPts[(i + 1) % nPerRing], 0.95)
        drawCable(prevTop[i], topPts[i], 0.9)
      }
      prevTop = topPts; finalTop = topPts; finalDirs = tierDirs
    }

    if (crownType === 'needle') {
      const apex = [origin[0] + leanVec[0] * 1.12, origin[1] + hCol * 1.02, origin[2] + leanVec[2] * 1.12]
      for (let i = 0; i < nPerRing; i++) drawCable(finalTop[i], apex, 1.05)
      drawSculptedSailPod(ctx, m, apex, UP, hCol * 0.08 * tipK, swayAt, 0.2, false)
      for (let i = 0; i < nPerRing; i++) {
        drawNodeOrb(m, finalTop[i], finalDirs[i], hCol * 0.032 * tipK, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
          m.skin(0.65, 0.95, 0.5).ink(pal.tip, 0.95).glow(pal.glow2, smooth(0.45, 1, v) * 0.72 * lit)
        }, { glass: true })
      }
    } else {
      for (let i = 0; i < nPerRing; i++) {
        drawSculptedSailPod(ctx, m, finalTop[i], norm(add(finalDirs[i], mul(UP, 0.55))), hCol * 0.095 * tipK, swayAt, i * 0.27, !!spec.glass && i % 2 === 0)
      }
    }
    return { finalTop, finalDirs }
  }

  if (style === 'tower' || style === 'needle') {
    const isNeedle = style === 'needle'
    const plan = ctx.once('plan', r => isNeedle
      ? r.weighted({ spire: 3, cluster: 3, whip: 3, diamond: 2 })
      : r.weighted({ cantilever: 3, helix: 3, branching: 3, pavilion: 2 }))

    if (plan === 'branching' || plan === 'cluster') {
      // Multi-tower tensegrity grove: tall primary tower + 2 staggered leaning satellite tensegrity spires!
      const mainLean = mul(dirX, H * rng.range(0.08, 0.18))
      drawTensegrityColumn([0, 0, 0], H, H * (isNeedle ? 0.18 : 0.22), 3, isNeedle ? 4 : 3, mainLean, 1, isNeedle ? 'needle' : 'sails')
      for (let k = 0; k < 2; k++) {
        const a = yaw + (k === 0 ? 2.1 : -2.1) + rng.range(-0.25, 0.25)
        const off = [Math.cos(a) * H * rng.range(0.18, 0.26), 0, Math.sin(a) * H * rng.range(0.18, 0.26)]
        drawSegment(m, [0, H * 0.01, 0], [off[0], H * 0.01, off[2]], 2, { radius: () => strutR * 0.95, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStrut })
        const subLean = [Math.cos(a) * H * rng.range(0.12, 0.24), 0, Math.sin(a) * H * rng.range(0.12, 0.24)]
        drawTensegrityColumn(off, H * rng.range(0.56, 0.78), H * (isNeedle ? 0.12 : 0.15), 3, 2, subLean, k === 0 ? -1 : 1, isNeedle ? 'needle' : 'sails')
      }
      addKineticBase(ctx, m, H, strutR * 1.8, 'claws', [[0, 0, 0]], swayAt)
    } else if (plan === 'pavilion' || plan === 'diamond') {
      // Wide low-slung tensegrity dome pavilion (or fusiform diamond cage for needle!)
      const isPav = plan === 'pavilion'
      const nArms = isPav ? 5 : 4
      const rMid = H * (isPav ? 0.42 : 0.3)
      const yMid = H * (isPav ? 0.44 : 0.52)
      const yTop = H * (isPav ? 0.78 : 0.96)
      const basePts = [], midPts = [], topPts = []
      for (let i = 0; i < nArms; i++) {
        const a = yaw + (i / nArms) * TAU
        const bP = [Math.cos(a) * H * 0.24, -H * 0.015, Math.sin(a) * H * 0.24]
        const bTop = [Math.cos(a) * H * 0.2, H * 0.15, Math.sin(a) * H * 0.2]
        const mP = [Math.cos(a + 0.35) * rMid, yMid, Math.sin(a + 0.35) * rMid]
        const tP = [Math.cos(a - 0.15) * H * (isPav ? 0.26 : 0.1), yTop, Math.sin(a - 0.15) * H * (isPav ? 0.26 : 0.1)]
        basePts.push(bTop); midPts.push(mP); topPts.push(tP)
        drawSegment(m, [0, -H * 0.01, 0], bP, 2, { radius: () => strutR, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStrut })
        drawSegment(m, bP, bTop, 3, { radius: t => strutR * mix(1.3, 0.9, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
        // Floating compression booms sweeping outward and upward!
        drawStrut(bTop, mP, 0.92)
        drawStrut(lerp(bTop, mP, 0.45), tP, 0.78)
        drawSculptedSailPod(ctx, m, mP, norm([Math.cos(a + 0.35) * 0.7, 0.7, Math.sin(a + 0.35) * 0.7]), H * 0.088 * tipK, swayAt, i * 0.2, false)
      }
      const apex = [0, yTop + H * 0.08, 0]
      for (let i = 0; i < nArms; i++) {
        const j = (i + 1) % nArms
        drawCable(basePts[i], basePts[j])
        drawCable(midPts[i], midPts[j], 1.15)
        drawCable(topPts[i], topPts[j])
        drawCable(midPts[i], topPts[j], 0.95)
        drawCable(topPts[i], apex, 1.05)
      }
      drawSculptedSailPod(ctx, m, apex, UP, H * 0.11 * tipK, swayAt, 0.5, true)
      addKineticBase(ctx, m, H, strutR * 2.0, 'plinth', [[0, 0, 0]], swayAt)
    } else if (plan === 'cantilever' || plan === 'whip') {
      // Dramatically leaning cantilevered tensegrity tower sweeping sideways!
      const leanMag = H * rng.range(0.24, 0.38)
      drawTensegrityColumn([0, 0, 0], H, H * (isNeedle ? 0.2 : 0.25), isNeedle ? 3 : 4, isNeedle ? 4 : 3, mul(dirX, leanMag), rng.sign(), isNeedle ? 'needle' : 'sails')
      addKineticBase(ctx, m, H, strutR * 1.9, 'buttress', [[0, 0, 0]], swayAt)
    } else {
      // 'helix' / 'spire': Tall twisting 4-strut helical tensegrity prism with varied twist & taper
      drawTensegrityColumn([0, 0, 0], H, H * (isNeedle ? 0.22 : 0.27), isNeedle ? 4 : 3, isNeedle ? 4 : 4, mul(dirX, H * rng.range(0.06, 0.14)), rng.sign(), isNeedle ? 'needle' : 'sails')
      addKineticBase(ctx, m, H, strutR * 1.8, 'claws', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'canopy') {
    const plan = ctx.once('plan', r => r.weighted({ savanna: 3, twincrown: 3, weeping: 3, tripod: 2 }))
    const drawUmbrella = (origin, hMast, rSpan, leanVec, nArms) => {
      const mastTop = add([origin[0], origin[1] + hMast, origin[2]], leanVec)
      const mastMid = add([origin[0], origin[1] + hMast * 0.52, origin[2]], mul(leanVec, 0.45))
      drawBeam(m, makeCurve([origin[0], origin[1] - H * 0.02, origin[2]], mastTop, 8, mul([-leanVec[2], 0, leanVec[0]], 0.22)), {
        radius: t => strutR * mix(1.85, 0.72, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut,
      })
      const innerPts = [], outerPts = []
      for (let i = 0; i < nArms; i++) {
        const a = yaw + (i / nArms) * TAU + rng.range(-0.14, 0.14)
        const gP = [origin[0] + Math.cos(a) * rSpan * 0.5, origin[1] - H * 0.015, origin[2] + Math.sin(a) * rSpan * 0.5]
        const aP = [origin[0] + Math.cos(a) * rSpan * 0.45, origin[1] + hMast * 0.3, origin[2] + Math.sin(a) * rSpan * 0.45]
        drawBeam(m, [gP, aP, mastMid], { radius: t => strutR * mix(1.05, 0.6, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
        const pIn = add(mastTop, [Math.cos(a + 0.16) * rSpan * 0.32, -hMast * 0.22, Math.sin(a + 0.16) * rSpan * 0.32])
        const pOut = add(mastTop, [Math.cos(a) * rSpan, hMast * 0.12, Math.sin(a) * rSpan])
        innerPts.push(pIn); outerPts.push(pOut)
        drawStrut(pIn, pOut, 0.82)
        drawCable(mastTop, pIn, 1.1); drawCable(mastTop, lerp(pIn, pOut, 0.55)); drawCable(mastTop, pOut, 1.05)
        drawCable(aP, pIn); drawCable(aP, pOut, 0.9)
        drawSculptedSailPod(ctx, m, pOut, norm(add(sub(pOut, pIn), mul(UP, 0.5))), H * 0.088 * tipK, swayAt, i * 0.19, false)
      }
      for (let i = 0; i < nArms; i++) {
        const j = (i + 1) % nArms
        drawCable(innerPts[i], innerPts[j])
        drawCable(outerPts[i], outerPts[j], 1.1)
        // Restrained translucent veined silk canopy sail (NO white-out glow!)
        drawFacetQuad(m, innerPts[i], innerPts[j], outerPts[j], outerPts[i], swayAt, (u, v, p, n) => {
          const sh = clamp(dot(n, UP) * 0.5 + 0.5)
          m.skin(0.76, 0.84, 0.28).ink(ctx.mark(mixc(pal.throat, pal.disc, 0.35 + 0.55 * v), p, v), 0.52 + 0.48 * sh).glow(pal.glow, 0.08 * v * lit)
        }, { glass: true })
      }
      drawSculptedSailPod(ctx, m, mastTop, UP, H * 0.1 * tipK, swayAt, 0.5, false)
    }

    if (plan === 'twincrown') {
      drawUmbrella([0, 0, 0], H * 0.8, H * 0.38, mul(dirX, -H * 0.12), 5)
      drawUmbrella(mul(dirX, H * 0.16), H * 0.54, H * 0.28, mul(dirX, H * 0.18), 4)
      addKineticBase(ctx, m, H, strutR * 2.1, 'sprawl', [[0, 0, 0]], swayAt)
    } else if (plan === 'tripod') {
      // 3 arched outer masts suspending a central floating starburst canopy ring in mid-air!
      const rad = H * 0.34, tops = [], ringIn = [], ringOut = []
      const centerTop = [0, H * 0.82, 0]
      for (let i = 0; i < 3; i++) {
        const a = yaw + (i / 3) * TAU
        const foot = [Math.cos(a) * rad, -H * 0.015, Math.sin(a) * rad]
        const top = [Math.cos(a) * rad * 0.72, H * 0.78, Math.sin(a) * rad * 0.72]
        tops.push(top)
        drawBeam(m, makeCurve(foot, top, 8, [Math.cos(a) * H * 0.08, 0, Math.sin(a) * H * 0.08]), {
          radius: t => strutR * mix(1.45, 0.72, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut,
        })
        drawSegment(m, [0, -H * 0.01, 0], foot, 2, { radius: () => strutR * 0.9, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStrut })
        drawCable(top, centerTop, 1.15)
        drawSculptedSailPod(ctx, m, top, UP, H * 0.085 * tipK, swayAt, i * 0.3, false)
      }
      for (let i = 0; i < 6; i++) {
        const a = yaw + (i / 6) * TAU + 0.3
        const pIn = [Math.cos(a) * H * 0.12, H * 0.64, Math.sin(a) * H * 0.12]
        const pOut = [Math.cos(a) * H * 0.34, H * 0.86, Math.sin(a) * H * 0.34]
        ringIn.push(pIn); ringOut.push(pOut)
        drawStrut(pIn, pOut, 0.76)
        drawCable(tops[i % 3], pIn); drawCable(tops[i % 3], pOut)
        drawCable(centerTop, pIn)
        drawSculptedSailPod(ctx, m, pOut, UP, H * 0.072 * tipK, swayAt, i * 0.16, false)
      }
      for (let i = 0; i < 6; i++) { drawCable(ringIn[i], ringIn[(i + 1) % 6]); drawCable(ringOut[i], ringOut[(i + 1) % 6]) }
      addKineticBase(ctx, m, H, strutR * 1.8, 'claws', [[0, 0, 0]], swayAt)
    } else if (plan === 'weeping') {
      // Sweeping arched central mast suspending tiered floating wind-chime struts along its curve!
      const tip = add([0, H * 0.64, 0], mul(dirX, H * 0.44))
      const mast = makeCurve([0, -H * 0.02, 0], tip, 14, [0, H * 0.46, 0])
      drawBeam(m, mast, { radius: t => strutR * mix(1.9, 0.58, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
      const tiers = 4
      for (let i = 0; i < tiers; i++) {
        const idx = Math.round(mix(0.42, 0.96, i / (tiers - 1)) * (mast.length - 1))
        const anc = mast[idx]
        const spanZ = H * mix(0.24, 0.13, i / (tiers - 1))
        const dropY = H * mix(0.2, 0.12, i / (tiers - 1))
        const pL = add(anc, add([0, -dropY, 0], mul(dirZ, -spanZ)))
        const pR = add(anc, add([0, -dropY * 0.85, 0], mul(dirZ, spanZ)))
        drawStrut(pL, pR, 0.72)
        drawCable(anc, pL); drawCable(anc, pR)
        drawSculptedSailPod(ctx, m, pL, norm(add(mul(dirZ, -0.7), [0, -0.6, 0])), H * 0.072 * tipK, swayAt, i * 0.2, false)
        drawSculptedSailPod(ctx, m, pR, norm(add(mul(dirZ, 0.7), [0, -0.6, 0])), H * 0.072 * tipK, swayAt, i * 0.2 + 0.5, false)
      }
      addKineticBase(ctx, m, H, strutR * 2.0, 'buttress', [[0, 0, 0]], swayAt)
    } else {
      drawUmbrella([0, 0, 0], H * 0.78, H * 0.45, mul(dirX, H * rng.range(0.08, 0.18)), Math.max(4, Math.min(6, rng.int(4, 6))))
      addKineticBase(ctx, m, H, strutR * 2.1, 'buttress', [[0, 0, 0]], swayAt)
    }
  } else {
    // 'bridge': 4 distinct plans ('twinarch', 'tribridge', 'cantilever', 'doubledeck')
    const plan = ctx.once('plan', r => r.weighted({ twinarch: 3, tribridge: 3, cantilever: 3, doubledeck: 2 }))

    if (plan === 'cantilever') {
      // Dramatic single leaning main pylon suspending a long cantilevered floating cable-harp arm!
      const pBase = mul(dirX, -H * 0.24)
      const pTop = add(mul(dirX, -H * 0.36), [0, H * 0.94, 0])
      const pMid = add(mul(dirX, -H * 0.3), [0, H * 0.48, 0])
      drawBeam(m, [[pBase[0], -H * 0.02, pBase[2]], pMid, pTop], {
        radius: t => strutR * mix(1.85, 0.72, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut,
      })
      for (const s of [-1, 1]) {
        const foot = add(pBase, add(mul(dirX, -H * 0.16), mul(dirZ, s * H * 0.18)))
        drawSegment(m, [foot[0], -H * 0.015, foot[2]], pMid, 4, { radius: t => strutR * mix(1.05, 0.55, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
      }
      drawSculptedSailPod(ctx, m, pTop, UP, H * 0.088 * tipK, swayAt, 0.2, false)
      let prevL = null, prevR = null
      for (let i = 0; i < 4; i++) {
        const f = (i + 1) / 4
        const c = add(mul(dirX, mix(-H * 0.1, H * 0.44, f)), [0, H * mix(0.42, 0.64, f), 0])
        const hz = H * mix(0.18, 0.1, f)
        const pL = add(c, mul(dirZ, -hz)), pR = add(c, mul(dirZ, hz))
        drawStrut(pL, pR, 0.72)
        drawCable(pTop, pL); drawCable(pTop, pR); drawCable(pMid, pL, 0.85); drawCable(pMid, pR, 0.85)
        if (prevL) { drawCable(prevL, pL); drawCable(prevR, pR) }
        prevL = pL; prevR = pR
        drawSculptedSailPod(ctx, m, c, UP, H * 0.068 * tipK, swayAt, i * 0.22, false)
      }
      addKineticBase(ctx, m, H, strutR * 2.0, 'claws', [pBase], swayAt)
    } else if (plan === 'tribridge') {
      // Three-pylon triangular cable-stayed sanctuary with suspended radial floating booms!
      const rad = H * 0.36, pylons = []
      const center = [0, H * 0.62, 0]
      for (let i = 0; i < 3; i++) {
        const a = yaw + (i / 3) * TAU
        const p0 = [Math.cos(a) * rad, -H * 0.02, Math.sin(a) * rad]
        const p1 = [Math.cos(a) * rad * 0.76, H * (0.82 + (i === 0 ? 0.1 : 0)), Math.sin(a) * rad * 0.76]
        pylons.push({ base: [p0[0], H * 0.14, p0[2]], top: p1 })
        drawBeam(m, makeCurve(p0, p1, 6, [Math.cos(a) * H * 0.05, 0, Math.sin(a) * H * 0.05]), {
          radius: t => strutR * mix(1.6, 0.7, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut,
        })
        drawSegment(m, [0, -H * 0.01, 0], p0, 2, { radius: () => strutR * 0.9, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStrut })
        drawSculptedSailPod(ctx, m, p1, UP, H * 0.075 * tipK, swayAt, i * 0.3, false)
      }
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3
        drawCable(pylons[i].top, pylons[j].top, 1.15)
        const mid = lerp(pylons[i].top, pylons[j].top, 0.5)
        const pA = lerp(center, [mid[0], H * 0.48, mid[2]], 0.85)
        const pB = [center[0], H * 0.54 + (i - 1) * H * 0.04, center[2]]
        drawStrut(pA, pB, 0.7)
        drawCable(pylons[i].top, pA); drawCable(pylons[j].top, pA); drawCable(pylons[i].top, pB)
        drawCable(pylons[i].base, pA, 0.85)
        drawSculptedSailPod(ctx, m, pA, UP, H * 0.065 * tipK, swayAt, i * 0.25, false)
      }
      addKineticBase(ctx, m, H, strutR * 1.8, 'claws', [[0, 0, 0]], swayAt)
    } else {
      // 'twinarch' (asymmetric tall + short pylons) or 'doubledeck' (two stacked floating strut decks)
      const isDouble = plan === 'doubledeck'
      const span = H * 0.38
      const pylons = []
      for (const [idx, side] of [-1, 1].entries()) {
        const hPy = H * (idx === 0 ? 0.94 : (isDouble ? 0.9 : 0.74))
        const p0 = add(mul(dirX, side * span), [0, -H * 0.02, 0])
        const p1 = add(mul(dirX, side * span * 0.86), [0, hPy * 0.5, 0])
        const p2 = add(mul(dirX, side * span * 0.62), [0, hPy, 0])
        pylons.push({ base: add(mul(dirX, side * span * 0.9), [0, H * 0.16, 0]), mid: p1, top: p2 })
        drawBeam(m, [p0, p1, p2], { radius: t => strutR * mix(1.72, 0.72, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
        for (const zs of [-1, 1]) {
          const foot = add(mul(dirX, side * span * 1.12), add(mul(dirZ, zs * H * 0.16), [0, -H * 0.015, 0]))
          drawSegment(m, foot, p1, 4, { radius: t => strutR * mix(1.02, 0.56, t), sides: strutSides, capStart: false, capEnd: true, swayAt, paint: paintStrut })
        }
        drawSculptedSailPod(ctx, m, p2, UP, H * 0.08 * tipK, swayAt, idx * 0.4, false)
      }
      // Ground tie-bar uniting twin pylons cleanly
      drawSegment(m, mul(dirX, -span), mul(dirX, span), 4, { radius: () => strutR * 0.8, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStrut })
      const decks = isDouble ? [0.38, 0.64] : [0.46]
      for (const yBase of decks) {
        let prev = null
        for (let i = 0; i < 5; i++) {
          const t = (i + 0.5) / 5
          const c = add(mul(dirX, mix(-span * 0.58, span * 0.58, t)), [0, H * (yBase + 0.14 * Math.sin(Math.PI * t)), 0])
          const hz = H * (0.14 + 0.05 * Math.sin(Math.PI * t))
          const pL = add(c, mul(dirZ, -hz)), pR = add(c, mul(dirZ, hz))
          drawStrut(pL, pR, 0.7)
          drawCable(pylons[0].top, pL); drawCable(pylons[1].top, pR)
          drawCable(pylons[t < 0.5 ? 0 : 1].base, pL, 0.85); drawCable(pylons[t < 0.5 ? 0 : 1].base, pR, 0.85)
          if (prev) { drawCable(prev[0], pL); drawCable(prev[1], pR) }
          prev = [pL, pR]
          if (yBase === decks[decks.length - 1]) drawSculptedSailPod(ctx, m, c, UP, H * 0.066 * tipK, swayAt, i * 0.21, false)
        }
      }
      addKineticBase(ctx, m, H, strutR * 1.8, 'buttress', [mul(dirX, -span), mul(dirX, span)], swayAt)
    }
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
  const yaw = rng.range(0, TAU)
  const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
  const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]

  const pedDark = scaleC(mixc(pal.base, [0.05, 0.05, 0.07], 0.62), 0.64)
  const pedMid = scaleC(mixc(pal.stem, pal.top, 0.45), 0.82)

  const paintPedestal = (t, a, p, n) => {
    const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
    const rib = 0.5 + 0.5 * Math.cos(a * 5)
    m.skin(0.16, 0.84, 0.28)
      .ink(ctx.mark(mixc(pedDark, pedMid, 0.2 + 0.52 * sh + 0.14 * rib), p, t), ctx.ground(p) * (0.45 + 0.55 * sh))
      .glow()
  }

  const drawPedestal = (cradlePts, pedTopY, baseStyle = 'claws', leanOff = [0, 0, 0]) => {
    const pedR = H * 0.072
    const collar = [leanOff[0], pedTopY * 0.86, leanOff[2]]
    drawBeam(m, makeCurve([0, -H * 0.02, 0], collar, 7, mul([-leanOff[2], 0, leanOff[0]], 0.35)), {
      radius: t => pedR * (1.2 - 0.58 * Math.sin(Math.PI * 0.5 * t)),
      sides: ctx.sides(10), section: a => 1 + 0.14 * Math.cos(a * 5),
      capStart: false, capEnd: true, swayAt, paint: paintPedestal,
    })
    for (const target of cradlePts) {
      drawBeam(m, [collar, add(lerp(collar, target, 0.52), [0, -H * 0.02, 0]), target], {
        radius: t => H * mix(0.028, 0.013, t), sides: Math.max(5, ctx.sides(7)),
        capStart: true, capEnd: true, swayAt, paint: paintPedestal,
      })
    }
    addKineticBase(ctx, m, H, pedR * 1.1, baseStyle, [[0, 0, 0]], swayAt)
  }

  /** Helper: draw one sculptural Mobius ribbon centered at `center`, tilted by `tilt`, `twists` half-twists. */
  const drawMobiusRibbon = (center, R, halfW, tilt, twists, rotY = 0) => {
    const ct = Math.cos(tilt), st = Math.sin(tilt), cyY = Math.cos(rotY), syY = Math.sin(rotY)
    const mobiusPt = (u, s) => {
      const theta = u * TAU, h = theta * 0.5 * twists
      const rad = R + s * halfW * Math.cos(h)
      const x0 = rad * Math.cos(theta), y0 = s * halfW * Math.sin(h), z0 = rad * Math.sin(theta)
      const y1 = y0 * ct - z0 * st, z1 = y0 * st + z0 * ct
      return [center[0] + x0 * cyY - z1 * syY, center[1] + y1, center[2] + x0 * syY + z1 * cyY]
    }
    const nu = ctx.k(52, 28), nv = ctx.k(10, 6)
    const ribbonDark = scaleC(mixc(pal.throat, pal.base, 0.45), 0.72)
    m.at()
    surface(m, nu, nv, (u, v) => mobiusPt(u, (v - 0.5) * 2), {
      loop: false, thin: !glass, glass,
      paint: (u, v, p, n) => {
        const edge = Math.abs(v - 0.5) * 2
        const sh = clamp(dot(n, norm([0.38, 0.84, 0.38])) * 0.5 + 0.5)
        const col = mixc(ribbonDark, mixc(pal.discAt(0.2 + 0.65 * edge), pal.rim, edge * 0.35), 0.3 + 0.7 * sh)
        m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v * 0.5)
          .skin(glass ? 0.86 : 0.44, 0.88, 0.58)
          .ink(ctx.mark(col, p, u), 0.48 + 0.52 * sh)
          .glow(pal.glow, (0.04 + 0.08 * smooth(0.75, 1, edge)) * lit)
      },
    })
    // Crisp continuous 4-pi glowing boundary edge filament (the signature focal accent!)
    const edgeSteps = ctx.k(68, 36), edgePath = []
    for (let i = 0; i <= edgeSteps; i++) edgePath.push(mobiusPt((i / edgeSteps) * 2, 1))
    drawBeam(m, edgePath, {
      radius: () => H * 0.0085, sides: 5, capStart: false, capEnd: false, swayAt,
      paint: t => m.flex(0, t, 0).skin(0.75, 0.96, 0.55).ink(pal.tip, 0.96).glow(pal.glow2, 0.82 * lit),
    })
    return mobiusPt
  }

  if (style === 'mobius') {
    const plan = ctx.once('plan', r => r.weighted({ leaning: 3, double: 3, tripletwist: 3, arch: 2 }))
    if (plan === 'double') {
      // Twin staggered Mobius ribbons on a forked curving bronze stalk!
      const cA = add([0, H * 0.68, 0], mul(dirX, -H * 0.12))
      const cB = add([0, H * 0.46, 0], mul(dirX, H * 0.2))
      const pA = drawMobiusRibbon(cA, H * 0.22 * tipK, H * 0.095 * tipK, 0.55, 1, yaw)
      const pB = drawMobiusRibbon(cB, H * 0.16 * tipK, H * 0.072 * tipK, -0.62, 3, yaw + 0.7)
      drawPedestal([pA(0.25, 0), pA(0.32, 0), pB(0.25, 0), pB(0.75, 0)], H * 0.24, 'sprawl', mul(dirX, H * 0.04))
    } else if (plan === 'arch') {
      // Monumental vertical Mobius gateway rising directly from twin grounded plinths!
      const R = H * 0.34 * tipK, cy = H * 0.52
      const pt = drawMobiusRibbon([0, cy, 0], R, H * 0.105 * tipK, 1.32, 1, yaw)
      const aL = pt(0.22, 0), aR = pt(0.28, 0)
      const fL = [aL[0] * 1.15, -H * 0.015, aL[2] * 1.15], fR = [aR[0] * 1.15, -H * 0.015, aR[2] * 1.15]
      drawBeam(m, [fL, aL], { radius: t => H * mix(0.05, 0.024, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintPedestal })
      drawBeam(m, [fR, aR], { radius: t => H * mix(0.05, 0.024, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintPedestal })
      addKineticBase(ctx, m, H, H * 0.07, 'plinth', [fL, fR], swayAt)
    } else {
      const isTriple = plan === 'tripletwist'
      const R = H * 0.27 * tipK, halfW = H * (isTriple ? 0.105 : 0.12) * tipK
      const cy = H * 0.58, leanOff = mul(dirX, H * rng.range(0.04, 0.12))
      const pt = drawMobiusRibbon([leanOff[0], cy, leanOff[2]], R, halfW, isTriple ? 0.38 : rng.range(0.45, 0.78), isTriple ? 3 : 1, yaw)
      const anchors = [0.22, 0.25, 0.28].map(u => pt(u, 0))
      drawPedestal(anchors, Math.max(H * 0.16, Math.min(...anchors.map(p => p[1])) - H * 0.06), isTriple ? 'claws' : 'buttress', leanOff)
    }
  } else if (style === 'klein') {
    const plan = ctx.once('plan', r => r.weighted({ vessel: 3, cluster: 3, tall: 3, cradled: 2 }))
    const drawKlein = (center, R, r, stretchY = 1.48, rotY = 0) => {
      const cyY = Math.cos(rotY), syY = Math.sin(rotY)
      const kleinPt = (u, v) => {
        const U = u * TAU, V = v * TAU
        const ch = Math.cos(U * 0.5), sh = Math.sin(U * 0.5), sv = Math.sin(V), s2v = Math.sin(2 * V)
        const rad = R + (ch * sv - sh * s2v) * r
        const x0 = rad * Math.cos(U), z0 = rad * Math.sin(U), y0 = (sh * sv + ch * s2v) * r * stretchY
        return [center[0] + x0 * cyY - z0 * syY, center[1] + y0, center[2] + x0 * syY + z0 * cyY]
      }
      const nu = ctx.k(38, 22), nv = ctx.k(20, 12)
      m.at()
      surface(m, nu, nv, kleinPt, {
        loop: false, glass: true,
        paint: (u, v, p, n) => {
          const fres = 1 - Math.abs(dot(n, norm([0.3, 0.78, 0.55])))
          const helix = Math.abs(Math.sin((u * 3 + v * 2) * Math.PI)) ** 10
          m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, (u + v) % 1, u)
            .skin(0.88, 0.96, 0.78)
            .ink(ctx.mark(mixc(pal.discAt(0.25 + 0.5 * Math.sin(v * Math.PI)), pal.rim, fres * 0.45), p, u), 0.65 + 0.35 * fres)
            .glow(helix > 0.5 ? pal.glow2 : pal.glow, (0.04 + 0.14 * fres * fres + 0.35 * helix) * lit)
        },
      })
      const steps = ctx.k(48, 28), pts = []
      for (let i = 0; i <= steps; i++) pts.push(kleinPt(i / steps, ((i / steps) * 2) % 1))
      drawBeam(m, pts, {
        radius: () => H * 0.0075, sides: 5, capStart: true, capEnd: true, swayAt,
        paint: t => m.flex(0, t, 0).skin(0.75, 0.96, 0.5).ink(pal.tip, 0.95).glow(pal.glow2, 0.8 * lit),
      })
      return kleinPt
    }

    if (plan === 'cluster') {
      const k1 = drawKlein(add([0, H * 0.64, 0], mul(dirX, -H * 0.1)), H * 0.19 * tipK, H * 0.1 * tipK, 1.45, yaw)
      const k2 = drawKlein(add([0, H * 0.44, 0], mul(dirX, H * 0.22)), H * 0.13 * tipK, H * 0.072 * tipK, 1.35, yaw + 1.2)
      drawPedestal([k1(0.15, 0.75), k1(0.62, 0.25), k2(0.15, 0.75), k2(0.62, 0.25)], H * 0.2, 'sprawl')
    } else if (plan === 'tall') {
      const k1 = drawKlein([0, H * 0.58, 0], H * 0.16 * tipK, H * 0.095 * tipK, 2.05, yaw)
      drawPedestal([k1(0.12, 0.75), k1(0.38, 0.75), k1(0.62, 0.25), k1(0.88, 0.25)], H * 0.22, 'plinth')
    } else {
      const lean = plan === 'cradled' ? mul(dirX, H * 0.1) : [0, 0, 0]
      const k1 = drawKlein([lean[0], H * 0.58, lean[2]], H * 0.21 * tipK, H * 0.112 * tipK, plan === 'cradled' ? 1.15 : 1.48, yaw)
      const anc = [k1(0.12, 0.75), k1(0.38, 0.75), k1(0.62, 0.25), k1(0.88, 0.25)]
      drawPedestal(anc, Math.max(H * 0.15, Math.min(...anc.map(p => p[1])) - H * 0.05), 'claws', lean)
    }
  } else if (style === 'knot') {
    const plan = ctx.once('plan', r => r.weighted({ trefoil: 3, cinquefoil: 3, vertical: 3, twin: 2 }))
    const drawKnot = (center, R, aK, halfW, pKnot = 2, qKnot = 3, stretchY = 1.45, rotY = 0) => {
      const cyY = Math.cos(rotY), syY = Math.sin(rotY)
      const knotC = u => {
        const t = u * TAU, r = R + aK * Math.cos(qKnot * t)
        const x0 = r * Math.cos(pKnot * t), z0 = r * Math.sin(pKnot * t), y0 = aK * stretchY * Math.sin(qKnot * t)
        return [center[0] + x0 * cyY - z0 * syY, center[1] + y0, center[2] + x0 * syY + z0 * cyY]
      }
      const steps = ctx.k(68, 38), cPath = []
      for (let i = 0; i <= steps; i++) cPath.push(knotC(i / steps))
      const fs = frames(cPath)
      const nv = ctx.k(8, 5)
      const kDark = scaleC(mixc(pal.throat, pal.base, 0.45), 0.7)
      m.at()
      surface(m, steps, nv, (u, v) => {
        const f = fs[Math.min(steps, Math.round(u * steps))]
        const s = (v - 0.5) * 2, tw = u * Math.PI * qKnot
        return mad(f.o, add(mul(f.x, Math.cos(tw)), mul(f.z, Math.sin(tw))), s * halfW)
      }, {
        loop: false, thin: !glass, glass,
        paint: (u, v, p, n) => {
          const edge = Math.abs(v - 0.5) * 2
          const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
          m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v)
            .skin(glass ? 0.86 : 0.48, 0.88, 0.55)
            .ink(ctx.mark(mixc(kDark, pal.discAt(u), 0.3 + 0.7 * sh), p, u), 0.52 + 0.48 * sh)
            .glow(pal.glow, (0.04 + 0.1 * smooth(0.75, 1, edge)) * lit)
        },
      })
      drawBeam(m, cPath, {
        radius: () => H * 0.009, sides: 5, capStart: false, capEnd: false, swayAt,
        paint: t => m.flex(0, t, 0).skin(0.75, 0.95, 0.45).ink(pal.tip, 0.94).glow(pal.glow2, 0.82 * lit),
      })
      return knotC
    }

    if (plan === 'twin') {
      const k1 = drawKnot(add([0, H * 0.66, 0], mul(dirX, -H * 0.11)), H * 0.17 * tipK, H * 0.08 * tipK, H * 0.052 * tipK, 2, 3, 1.4, yaw)
      const k2 = drawKnot(add([0, H * 0.44, 0], mul(dirX, H * 0.2)), H * 0.13 * tipK, H * 0.06 * tipK, H * 0.042 * tipK, 2, 3, 1.3, yaw + 1.1)
      drawPedestal([k1(0.25), k1(7 / 12), k2(0.25), k2(11 / 12)], H * 0.2, 'sprawl')
    } else if (plan === 'cinquefoil') {
      const k1 = drawKnot([0, H * 0.58, 0], H * 0.22 * tipK, H * 0.092 * tipK, H * 0.05 * tipK, 2, 5, 1.35, yaw)
      drawPedestal([0.15, 0.35, 0.55, 0.75, 0.95].slice(0, 3).map(u => k1(u)), H * 0.24, 'claws')
    } else if (plan === 'vertical') {
      const k1 = drawKnot([0, H * 0.58, 0], H * 0.16 * tipK, H * 0.085 * tipK, H * 0.055 * tipK, 3, 2, 2.35, yaw)
      drawPedestal([0.375, 0.875].map(u => k1(u)), H * 0.24, 'plinth')
    } else {
      const k1 = drawKnot([0, H * 0.58, 0], H * 0.21 * tipK, H * 0.095 * tipK, H * 0.062 * tipK, 2, 3, 1.48, yaw)
      const anc = [0.25, 7 / 12, 11 / 12].map(u => k1(u))
      drawPedestal(anc, Math.max(H * 0.15, Math.min(...anc.map(p => p[1])) - H * 0.06), 'buttress')
    }
  } else {
    // 'toroid': 4 plans ('portal', 'tilted', 'stacked', 'cradle')
    const plan = ctx.once('plan', r => r.weighted({ portal: 3, tilted: 3, stacked: 3, cradle: 2 }))
    const drawToroid = (center, R, r, tilt, lobes = 3, rotY = 0) => {
      const ct = Math.cos(tilt), st = Math.sin(tilt), cyY = Math.cos(rotY), syY = Math.sin(rotY)
      const torPt = (u, v) => {
        const U = u * TAU, V = v * TAU, lobe = 1 + 0.24 * Math.cos(lobes * V + 2 * U)
        const rad = R + r * lobe * Math.cos(V)
        const x0 = rad * Math.cos(U), y0 = r * lobe * Math.sin(V), z0 = rad * Math.sin(U)
        const y1 = y0 * ct - z0 * st, z1 = y0 * st + z0 * ct
        return [center[0] + x0 * cyY - z1 * syY, center[1] + y1, center[2] + x0 * syY + z1 * cyY]
      }
      const nu = ctx.k(40, 24), nv = ctx.k(18, 10)
      m.at()
      surface(m, nu, nv, torPt, {
        loop: true, glass: true,
        paint: (u, v, p, n) => {
          const crest = Math.pow(0.5 + 0.5 * Math.cos((lobes * v + 2 * u) * TAU), 6)
          const fres = 1 - Math.abs(dot(n, norm([0.3, 0.78, 0.55])))
          m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, u, v)
            .skin(0.88, 0.96, 0.75)
            .ink(ctx.mark(mixc(pal.discAt(0.2 + 0.6 * crest), pal.tip, crest * 0.35), p, u), 0.65 + 0.35 * fres)
            .glow(crest > 0.68 ? pal.glow2 : pal.glow, (0.04 + 0.14 * fres * fres + 0.42 * crest) * lit)
        },
      })
      // Dark bronze axial spoke triad uniting center crystal jewel cleanly to toroid rim
      drawNodeOrb(m, mad(center, UP, -r * 0.36), UP, r * 0.36, PROFILES.ball, 8, swayAt, (u, v) => {
        m.skin(0.75, 0.96, 0.55).ink(pal.tip, 0.96).glow(pal.glow2, (0.65 + 0.3 * v) * lit)
      })
      for (let k = 0; k < 3; k++) {
        drawSegment(m, center, torPt(k / 3, 0.5), 3, { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintPedestal })
      }
      return torPt
    }

    if (plan === 'stacked') {
      const t1 = drawToroid([0, H * 0.42, 0], H * 0.22 * tipK, H * 0.095 * tipK, 0.38, 3, yaw)
      const t2 = drawToroid(add([0, H * 0.76, 0], mul(dirX, H * 0.06)), H * 0.15 * tipK, H * 0.068 * tipK, -0.45, 4, yaw + 0.8)
      drawSegment(m, [0, H * 0.42, 0], add([0, H * 0.76, 0], mul(dirX, H * 0.06)), 4, { radius: () => H * 0.016, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintPedestal })
      drawPedestal([t1(0.25, 0.75), t1(0.75, 0.75)], H * 0.18, 'plinth')
      void t2
    } else if (plan === 'portal') {
      const t1 = drawToroid([0, H * 0.56, 0], H * 0.27 * tipK, H * 0.105 * tipK, 1.38, 3, yaw)
      drawPedestal([t1(0.2, 0.75), t1(0.25, 0.75), t1(0.3, 0.75)], H * 0.18, 'claws')
    } else {
      const tilt = plan === 'cradle' ? 0.22 : 0.62
      const t1 = drawToroid([0, H * 0.56, 0], H * 0.23 * tipK, H * 0.102 * tipK, tilt, plan === 'cradle' ? 5 : 3, yaw)
      const anc = [0.22, 0.28, 0.72, 0.78].map(u => t1(u, 0.75))
      drawPedestal(anc, Math.max(H * 0.14, Math.min(...anc.map(p => p[1])) - H * 0.05), plan === 'cradle' ? 'buttress' : 'claws')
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
  const yaw = rng.range(0, TAU)
  const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]

  const paperDark = scaleC(mixc(pal.base, pal.throat, 0.55), 0.72)
  const paperLight = mixc(pal.discAt(0.72), pal.rim, 0.32)
  const stemDark = scaleC(mixc(pal.base, pal.stem, 0.52), 0.66)

  /** Crisp architectural folded origami facet shader (ZERO washout glow! Real mountain-vs-valley 3D relief!). */
  const paintOrigami = (shade, ridge, u, v, p, n) => {
    const ndl = clamp(dot(n, norm([0.42, 0.84, 0.34])) * 0.5 + 0.5)
    const valley = mixc(paperDark, pal.discAt(clamp(0.18 + v * 0.68, 0, 1)), 0.35 + 0.65 * shade)
    const col = mixc(valley, paperLight, ridge * 0.42 + ndl * 0.22)
    m.skin(glass ? 0.84 : 0.28, glass ? 0.92 : 0.45, glass ? 0.45 : 0.14)
      .ink(ctx.mark(col, p, v), ctx.ground(p) * (0.44 + 0.56 * shade * (0.55 + 0.45 * ndl)))
      .glow()
  }

  const paintFoldStem = (t, a, p, n) => {
    const sh = clamp(dot(n, UP) * 0.5 + 0.5)
    m.skin(0.16, 0.68, 0.18).ink(ctx.mark(mixc(stemDark, pal.stemAt(t), 0.35 + 0.45 * sh), p, t), ctx.ground(p) * (0.45 + 0.55 * sh)).glow()
  }

  const drawMiuraSheet = (f, W, L, cols, rows, {
    arch = 0.22, flare = 1.35, pleatD = 0.085, zig = 0.04, flexAmp = 0, phase = 0,
  } = {}) => {
    const grid = []
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, rowPts = []
      const wRow = W * mix(0.24, flare, v ** 0.72)
      const zShift = (j % 2 === 1 ? zig : -zig) * W
      const bendZ = -v * v * L * arch
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, s = (u - 0.5) * 2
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
        const shade = ((i + j) % 2 === 0) ? 0.96 : 0.54
        const u0 = i / cols, u1 = (i + 1) / cols
        drawFacetQuad(m, a, b, c, d, swayAt, (u, v, p, n, vi) => {
          const isMountain = (vi === 1 || vi === 2) ? ((i + 1) % 2 === 1) : (i % 2 === 1)
          paintOrigami(shade, isMountain ? 0.9 : 0.1, u, v, p, n)
        }, { glass, uvs: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], flexRoot, alongs: [v0, v0, v1, v1] })
      }
    }
  }

  /** Helper: build one Miura-ori tessellated tube along an arbitrary curved spine! */
  const drawMiuraColumn = (pts, baseR, flarePow = 1.4, nAround = 12, twist = 0) => {
    const fs = frames(pts), nRows = fs.length - 1
    const grid = []
    for (let j = 0; j <= nRows; j++) {
      const v = j / nRows, f = fs[j]
      const rBase = baseR * (0.72 + 0.58 * Math.pow(v, flarePow) + 0.16 * Math.sin(v * Math.PI * 2))
      const aOff = (j % 2 === 1 ? 0.42 : 0) * (TAU / nAround) + twist * v
      const row = []
      for (let i = 0; i < nAround; i++) {
        const a = (i / nAround) * TAU + aOff
        const r = rBase * (i % 2 === 1 ? 1.26 : 0.76)
        row.push(add(f.o, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r))))
      }
      grid.push(row)
    }
    for (let j = 0; j < nRows; j++) {
      const v0 = j / nRows, v1 = (j + 1) / nRows
      for (let i = 0; i < nAround; i++) {
        const inx = (i + 1) % nAround
        const shade = ((i + j) % 2 === 0) ? 0.95 : 0.55
        drawFacetQuad(m, grid[j][i], grid[j][inx], grid[j + 1][inx], grid[j + 1][i], swayAt, (u, v, p, n, vi) => {
          const ridge = ((vi === 0 || vi === 3) ? i : inx) % 2 === 1 ? 0.9 : 0.1
          paintOrigami(shade, ridge, u, v, p, n)
        }, { glass, uvs: [[i / nAround, v0], [inx / nAround, v0], [inx / nAround, v1], [i / nAround, v1]] })
      }
    }
    // Inner faceted core spire + jewel tip
    drawBeam(m, pts, { radius: t => baseR * mix(0.38, 0.12, t), facets: 5, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
    const topP = pts[nRows]
    drawNodeOrb(m, topP, fs[nRows].y, baseR * 0.28, CLOSED_CRYSTAL, 4, swayAt, (u, v) => {
      m.skin(0.75, 0.96, 0.55).ink(pal.tip, 0.96).glow(pal.glow2, (0.55 + 0.4 * v) * lit)
    })
    for (let i = 1; i < nAround; i += 2) {
      drawSegment(m, pts[Math.max(1, nRows - 1)], grid[nRows][i], 2, { radius: () => H * 0.008, facets: 4, capStart: true, capEnd: true, swayAt, paint: paintFoldStem })
    }
  }

  if (style === 'miura') {
    const plan = ctx.once('plan', r => r.weighted({ spire: 3, cluster: 3, chalice: 3, curved: 2 }))
    const nAround = Math.max(8, Math.round(ctx.k(12, 8) / 2) * 2)
    if (plan === 'cluster') {
      const cnt = 3
      for (let k = 0; k < cnt; k++) {
        const a = yaw + (k / cnt) * TAU + rng.range(-0.22, 0.22)
        const off = k === 0 ? [0, 0, 0] : [Math.cos(a) * H * 0.18, 0, Math.sin(a) * H * 0.18]
        const h = H * (k === 0 ? 0.95 : rng.range(0.54, 0.74))
        const top = [off[0] + Math.cos(a) * H * 0.1, h, off[2] + Math.sin(a) * H * 0.1]
        drawMiuraColumn(makeCurve([off[0], -H * 0.015, off[2]], top, ctx.k(9, 6), [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04]), H * (k === 0 ? 0.14 : 0.1) * tipK, 1.5, nAround, k * 0.4)
      }
      addKineticBase(ctx, m, H, H * 0.09, 'plinth', [[0, 0, 0]], swayAt)
    } else if (plan === 'curved') {
      const top = add([0, H * 0.84, 0], mul(dirX, H * 0.36))
      drawMiuraColumn(makeCurve([0, -H * 0.015, 0], top, ctx.k(11, 7), add(mul(dirX, -H * 0.1), [0, H * 0.12, 0])), H * 0.17 * tipK, 1.2, nAround, 0.9)
      addKineticBase(ctx, m, H, H * 0.09, 'claws', [[0, 0, 0]], swayAt)
    } else if (plan === 'chalice') {
      drawMiuraColumn(makeCurve([0, -H * 0.015, 0], [0, H * 0.9, 0], ctx.k(10, 6)), H * 0.22 * tipK, 2.2, nAround, 0.4)
      addKineticBase(ctx, m, H, H * 0.1, 'buttress', [[0, 0, 0]], swayAt)
    } else {
      const top = add([0, H * 0.96, 0], mul(dirX, H * 0.1))
      drawMiuraColumn(makeCurve([0, -H * 0.015, 0], top, ctx.k(11, 6)), H * 0.17 * tipK, 1.4, nAround, 1.45)
      addKineticBase(ctx, m, H, H * 0.09, 'buttress', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'fan') {
    const plan = ctx.once('plan', r => r.weighted({ rosette: 3, palm: 3, peacock: 3, twin: 2 }))
    const cols = Math.max(6, Math.round(ctx.k(8, 6) / 2) * 2), rows = ctx.k(6, 4)
    if (plan === 'palm') {
      const crown = add([0, H * 0.56, 0], mul(dirX, H * 0.14))
      drawBeam(m, makeCurve([0, -H * 0.015, 0], crown, 9, mul(dirX, -H * 0.06)), {
        radius: t => H * mix(0.056, 0.026, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintFoldStem,
      })
      const nFans = rng.int(5, 7)
      for (let k = 0; k < nFans; k++) {
        const a = yaw + (k / nFans) * TAU + rng.range(-0.15, 0.15)
        const tilt = rng.range(0.55, 1.02)
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        drawMiuraSheet(frame(crown, dir, UP), H * 0.34 * tipK, H * 0.44 * tipK, cols, rows, { arch: 0.34, flare: 1.55, pleatD: 0.1, flexAmp: H * 0.024, phase: k * 0.17 })
      }
      addKineticBase(ctx, m, H, H * 0.08, 'buttress', [[0, 0, 0]], swayAt)
    } else if (plan === 'peacock') {
      const nFans = 5
      for (let k = 0; k < nFans; k++) {
        const frac = k / (nFans - 1)
        const a = yaw + mix(-0.9, 0.9, frac)
        const tilt = mix(0.75, 0.25, Math.sin(frac * Math.PI))
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        const stalkL = H * mix(0.24, 0.42, Math.sin(frac * Math.PI))
        const fanO = mad([0, H * 0.02, 0], dir, stalkL)
        drawSegment(m, [0, -H * 0.01, 0], fanO, 3, { radius: t => H * mix(0.026, 0.014, t), facets: 4, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
        drawMiuraSheet(frame(fanO, dir, UP), H * 0.38 * tipK, H * mix(0.42, 0.58, Math.sin(frac * Math.PI)) * tipK, cols, rows, { arch: 0.18, flare: 1.5, pleatD: 0.095, flexAmp: H * 0.022, phase: k * 0.19 })
      }
      addKineticBase(ctx, m, H, H * 0.08, 'plinth', [[0, 0, 0]], swayAt)
    } else if (plan === 'twin') {
      for (const sgn of [-1, 1]) {
        const dir = norm(add(mul(dirX, sgn * 0.58), [0, 0.82, 0]))
        const fanO = mad([0, H * 0.02, 0], dir, H * (sgn > 0 ? 0.38 : 0.28))
        drawSegment(m, [0, -H * 0.01, 0], fanO, 4, { radius: t => H * mix(0.032, 0.016, t), facets: 5, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
        drawMiuraSheet(frame(fanO, dir, UP), H * 0.44 * tipK, H * (sgn > 0 ? 0.58 : 0.48) * tipK, cols, rows, { arch: 0.28, flare: 1.62, pleatD: 0.1, flexAmp: H * 0.025, phase: sgn > 0 ? 0.1 : 0.6 })
      }
      addKineticBase(ctx, m, H, H * 0.08, 'sprawl', [[0, 0, 0]], swayAt)
    } else {
      const nFans = Math.max(4, Math.min(7, ctx.k(6, 4)))
      for (let k = 0; k < nFans; k++) {
        const a = yaw + k * GOLDEN
        const tilt = mix(0.24, 0.78, k / Math.max(1, nFans - 1))
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        const fanO = mad([0, H * 0.02, 0], dir, H * mix(0.36, 0.22, k / Math.max(1, nFans - 1)))
        drawSegment(m, [0, -H * 0.01, 0], fanO, 3, { radius: t => H * mix(0.026, 0.015, t), facets: 4, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
        const fanL = H * mix(0.6, 0.42, k / Math.max(1, nFans - 1)) * tipK
        drawMiuraSheet(frame(fanO, dir, UP), fanL * 0.76, fanL, cols, rows, { arch: 0.24, flare: 1.48, pleatD: 0.095, flexAmp: H * 0.024, phase: k * 0.17 })
      }
      addKineticBase(ctx, m, H, H * 0.08, 'sprawl', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'crane') {
    const plan = ctx.once('plan', r => r.weighted({ flock: 3, hero: 3, arch: 3, rosette: 2 }))
    const drawOneCrane = (p2, headingA, S, wingLift = 0.72, ph = 0) => {
      const cf = frame(p2, UP, [Math.cos(headingA), 0, Math.sin(headingA)])
      const pt = (x, y, z) => [
        cf.o[0] + cf.x[0] * x * S + cf.y[0] * y * S + cf.z[0] * z * S,
        cf.o[1] + cf.x[1] * x * S + cf.y[1] * y * S + cf.z[1] * z * S,
        cf.o[2] + cf.x[2] * x * S + cf.y[2] * y * S + cf.z[2] * z * S,
      ]
      const belly = pt(0, -0.04, 0), apex = pt(0, 0.42, 0), front = pt(0.52, 0.16, 0), back = pt(-0.52, 0.16, 0), sideL = pt(0, 0.14, 0.36), sideR = pt(0, 0.14, -0.36)
      const bodyTris = [
        [belly, front, sideL], [belly, sideL, back], [belly, back, sideR], [belly, sideR, front],
        [apex, sideL, front], [apex, back, sideL], [apex, sideR, back], [apex, front, sideR],
      ]
      bodyTris.forEach(([A, B, C], ti) => drawFacetTri(m, A, B, C, swayAt, (u, v, p, n) => paintOrigami(ti < 4 ? 0.62 : 0.94, v * 0.75, u, v, p, n), { glass }))
      const flL = { p: sideL, axis: cf.z, part: true, bind: swayAt(sideL[1]), amp: S * 0.14, phase: ph }
      const flR = { p: sideR, axis: mul(cf.z, -1), part: true, bind: swayAt(sideR[1]), amp: S * 0.14, phase: ph + 0.5 }
      const wcL = pt(0.08, wingLift * 0.65, 0.85), wtL = pt(-0.18, wingLift, 1.42)
      const wcR = pt(0.08, wingLift * 0.65, -0.85), wtR = pt(-0.18, wingLift, -1.42)
      drawFacetTri(m, front, sideL, wcL, swayAt, (u, v, p, n) => paintOrigami(0.95, 0.85, u, v, p, n), { glass, flexRoot: flL, alongs: [0, 0, 0.55] })
      drawFacetTri(m, sideL, back, wcL, swayAt, (u, v, p, n) => paintOrigami(0.65, 0.5, u, v, p, n), { glass, flexRoot: flL, alongs: [0, 0, 0.55] })
      drawFacetTri(m, front, wcL, wtL, swayAt, (u, v, p, n) => paintOrigami(0.96, 0.92, u, v, p, n), { glass, flexRoot: flL, alongs: [0, 0.55, 1] })
      drawFacetTri(m, back, wtL, wcL, swayAt, (u, v, p, n) => paintOrigami(0.62, 0.58, u, v, p, n), { glass, flexRoot: flL, alongs: [0, 1, 0.55] })
      drawFacetTri(m, front, wcR, sideR, swayAt, (u, v, p, n) => paintOrigami(0.95, 0.85, u, v, p, n), { glass, flexRoot: flR, alongs: [0, 0.55, 0] })
      drawFacetTri(m, sideR, wcR, back, swayAt, (u, v, p, n) => paintOrigami(0.65, 0.5, u, v, p, n), { glass, flexRoot: flR, alongs: [0, 0.55, 0] })
      drawFacetTri(m, front, wtR, wcR, swayAt, (u, v, p, n) => paintOrigami(0.96, 0.92, u, v, p, n), { glass, flexRoot: flR, alongs: [0, 1, 0.55] })
      drawFacetTri(m, back, wcR, wtR, swayAt, (u, v, p, n) => paintOrigami(0.62, 0.58, u, v, p, n), { glass, flexRoot: flR, alongs: [0, 0.55, 1] })
      const neckTop = pt(0.78, 0.98, 0), beakTip = pt(1.14, 0.84, 0), neckL = pt(0.46, 0.44, 0.1), neckR = pt(0.46, 0.44, -0.1)
      drawFacetTri(m, front, neckL, neckTop, swayAt, (u, v, p, n) => paintOrigami(0.92, 0.88, u, v, p, n), { glass })
      drawFacetTri(m, front, neckTop, neckR, swayAt, (u, v, p, n) => paintOrigami(0.68, 0.72, u, v, p, n), { glass })
      drawFacetTri(m, neckL, neckTop, beakTip, swayAt, (u, v, p, n) => paintOrigami(0.96, 0.95, u, v, p, n), { glass })
      drawFacetTri(m, neckR, beakTip, neckTop, swayAt, (u, v, p, n) => paintOrigami(0.74, 0.82, u, v, p, n), { glass })
      const tailTip = pt(-1.05, 0.98, 0), tailL = pt(-0.44, 0.4, 0.1), tailR = pt(-0.44, 0.4, -0.1)
      drawFacetTri(m, back, tailTip, tailL, swayAt, (u, v, p, n) => paintOrigami(0.9, 0.85, u, v, p, n), { glass })
      drawFacetTri(m, back, tailR, tailTip, swayAt, (u, v, p, n) => paintOrigami(0.64, 0.68, u, v, p, n), { glass })
      // Tiny glowing heart gem perched inside the crane back apex
      drawNodeOrb(m, apex, UP, S * 0.12, PROFILES.ball, 6, swayAt, () => m.skin(0.7, 0.96, 0.5).ink(pal.tip).glow(pal.glow2, 0.8 * lit))
    }

    // Basal pleated origami sword leaves
    const nLeaves = ctx.k(6, 4)
    for (let i = 0; i < nLeaves; i++) {
      const a = yaw + (i / nLeaves) * TAU + 0.35
      drawMiuraSheet(frame([0, H * 0.015, 0], norm([Math.cos(a) * 0.68, 0.73, Math.sin(a) * 0.68]), UP), H * 0.11, H * 0.34, 2, 3, {
        arch: 0.22, flare: 0.35, pleatD: 0.18, zig: 0, flexAmp: H * 0.018, phase: i * 0.15,
      })
    }

    if (plan === 'hero') {
      // One monumental soaring crane + 2 small folded side buds on sweeping faceted stalks!
      const tip = add([0, H * 0.76, 0], mul(dirX, H * 0.14))
      drawBeam(m, makeCurve([0, -H * 0.015, 0], tip, 8, mul(dirX, -H * 0.08)), { radius: t => H * mix(0.028, 0.014, t), facets: 3, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
      drawOneCrane(tip, yaw, H * 0.3 * tipK, 0.82, 0)
      for (const sgn of [-1, 1]) {
        const bTip = add(mul(dirX, -H * 0.1), add([0, H * (sgn > 0 ? 0.52 : 0.4), 0], mul([-dirX[2], 0, dirX[0]], sgn * H * 0.18)))
        drawBeam(m, [[0, -H * 0.015, 0], lerp([0, H * 0.2, 0], bTip, 0.5), bTip], { radius: t => H * mix(0.018, 0.009, t), facets: 3, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
        drawOneCrane(bTip, yaw + sgn * 0.6, H * 0.14 * tipK, 0.45, sgn > 0 ? 0.3 : 0.7)
      }
    } else if (plan === 'arch') {
      // Sweeping arched stalk carrying a descending flight-line of 4 graduated cranes!
      const endP = add([0, H * 0.58, 0], mul(dirX, H * 0.42))
      const stalk = makeCurve([0, -H * 0.015, 0], endP, 12, [0, H * 0.38, 0])
      drawBeam(m, stalk, { radius: t => H * mix(0.026, 0.01, t), facets: 3, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
      for (let k = 0; k < 4; k++) {
        const idx = Math.round(mix(0.38, 1.0, k / 3) * (stalk.length - 1))
        drawOneCrane(stalk[idx], yaw, H * mix(0.22, 0.13, k / 3) * tipK, mix(0.88, 0.48, k / 3), k * 0.25)
      }
    } else {
      const nCranes = plan === 'rosette' ? 4 : rng.int(3, 5)
      for (let k = 0; k < nCranes; k++) {
        const a = yaw + (k / nCranes) * TAU + rng.range(-0.18, 0.18)
        const hFrac = plan === 'rosette' ? rng.range(0.42, 0.58) : (k === 0 ? 0.84 : mix(0.48, 0.74, k / nCranes))
        const spread = plan === 'rosette' ? H * 0.24 : (k === 0 ? H * 0.06 : H * rng.range(0.16, 0.28))
        const p2 = [Math.cos(a) * spread, H * hFrac, Math.sin(a) * spread]
        drawBeam(m, makeCurve([0, -H * 0.015, 0], p2, 7, [Math.cos(a) * H * 0.06, 0, Math.sin(a) * H * 0.06]), {
          radius: t => H * mix(0.025, 0.012, t), facets: 3, capStart: false, capEnd: true, swayAt, paint: paintFoldStem,
        })
        drawOneCrane(p2, a, H * (k === 0 && plan !== 'rosette' ? 0.24 : 0.17) * tipK, rng.range(0.45, 0.9), k * 0.24)
      }
    }
    addKineticBase(ctx, m, H, H * 0.06, 'sprawl', [[0, 0, 0]], swayAt)
  } else {
    // 'sail': 4 plans ('lotus', 'bouquet', 'satellite', 'chalice')
    const plan = ctx.once('plan', r => r.weighted({ lotus: 3, bouquet: 3, satellite: 3, chalice: 2 }))
    const drawSailHead = (pos, dir, sc, open = 1) => {
      const f0 = frame(pos, dir)
      drawNodeOrb(m, mad(pos, f0.y, -sc * 0.06), f0.y, sc * 0.2, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
        m.skin(0.75, 0.96, 0.65).ink(pal.tip, 0.96).glow(pal.glow2, (0.62 + 0.32 * v) * lit)
      }, { glass: true })
      const whorls = [
        { n: 7, tilt: mix(0.45, 1.18, open), L: sc * 1.05, W: sc * 0.54, ph: 0 },
        { n: 5, tilt: mix(0.28, 0.72, open), L: sc * 0.82, W: sc * 0.42, ph: 0.5 },
      ]
      for (let wi = 0; wi < whorls.length; wi++) {
        const w = whorls[wi]
        for (let i = 0; i < w.n; i++) {
          const a = (i / w.n) * TAU + wi * (Math.PI / w.n)
          const rad = add(mul(f0.x, Math.cos(a)), mul(f0.z, Math.sin(a)))
          const pDir = norm(add(mul(rad, Math.sin(w.tilt)), mul(f0.y, Math.cos(w.tilt))))
          const f = frame(pos, pDir, f0.y)
          const fl = { p: pos, axis: pDir, part: true, bind: swayAt(pos[1]), amp: sc * 0.06, phase: w.ph + i * 0.14 }
          const pBase = f.o, pMidC = mad(f.o, f.y, w.L * 0.54), pMidRidge = mad(pMidC, f.z, w.W * 0.18)
          const pSideL = add(mad(f.o, f.y, w.L * 0.48), mad(mul(f.x, -w.W * 0.54), f.z, -w.W * 0.08))
          const pSideR = add(mad(f.o, f.y, w.L * 0.48), mad(mul(f.x, w.W * 0.54), f.z, -w.W * 0.08))
          const pTip = add(mad(f.o, f.y, w.L), mul(f.z, -w.L * 0.12))
          drawFacetTri(m, pBase, pSideL, pMidRidge, swayAt, (u, v, p, n) => paintOrigami(0.95, 0.85, u, v, p, n), { glass, flexRoot: fl, alongs: [0, 0.45, 0.5] })
          drawFacetTri(m, pBase, pMidRidge, pSideR, swayAt, (u, v, p, n) => paintOrigami(0.64, 0.55, u, v, p, n), { glass, flexRoot: fl, alongs: [0, 0.5, 0.45] })
          drawFacetTri(m, pSideL, pTip, pMidRidge, swayAt, (u, v, p, n) => paintOrigami(0.92, 0.9, u, v, p, n), { glass, flexRoot: fl, alongs: [0.45, 1, 0.5] })
          drawFacetTri(m, pMidRidge, pTip, pSideR, swayAt, (u, v, p, n) => paintOrigami(0.62, 0.7, u, v, p, n), { glass, flexRoot: fl, alongs: [0.5, 1, 0.45] })
        }
      }
    }

    if (plan === 'bouquet') {
      // Multi-stage bouquet: 1 wide open lotus + 1 half-open + 1 tight origami bud!
      const stages = [
        { a: yaw, h: 0.72, r: 0.06, sc: 0.36, open: 1.0 },
        { a: yaw + 2.1, h: 0.54, r: 0.22, sc: 0.26, open: 0.65 },
        { a: yaw - 2.1, h: 0.44, r: 0.24, sc: 0.2, open: 0.22 },
      ]
      for (const s of stages) {
        const top = [Math.cos(s.a) * H * s.r, H * s.h, Math.sin(s.a) * H * s.r]
        drawBeam(m, makeCurve([0, -H * 0.015, 0], top, 8, [Math.cos(s.a) * H * 0.07, 0, Math.sin(s.a) * H * 0.07]), {
          radius: t => H * mix(0.042, 0.022, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintFoldStem,
        })
        drawSailHead(top, norm([Math.cos(s.a) * 0.25, 0.96, Math.sin(s.a) * 0.25]), H * s.sc * tipK, s.open)
      }
      addKineticBase(ctx, m, H, H * 0.08, 'sprawl', [[0, 0, 0]], swayAt)
    } else if (plan === 'satellite') {
      // Tall faceted mast carrying 4 grand angled solar-sail wing arrays!
      const top = [0, H * 0.88, 0]
      drawSegment(m, [0, -H * 0.02, 0], top, 10, { radius: t => H * mix(0.048, 0.022, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintFoldStem })
      for (let i = 0; i < 4; i++) {
        const a = yaw + (i / 4) * TAU
        const y = H * (i % 2 === 0 ? 0.66 : 0.48)
        const dir = norm([Math.cos(a) * 0.88, 0.46, Math.sin(a) * 0.88])
        drawMiuraSheet(frame([0, y, 0], dir, UP), H * 0.24 * tipK, H * 0.46 * tipK, 4, 4, { arch: 0.14, flare: 1.22, pleatD: 0.08, flexAmp: H * 0.02, phase: i * 0.25 })
      }
      drawSailHead(top, UP, H * 0.22 * tipK, 0.5)
      addKineticBase(ctx, m, H, H * 0.085, 'claws', [[0, 0, 0]], swayAt)
    } else {
      const top = add([0, H * 0.64, 0], mul(dirX, H * 0.08))
      drawBeam(m, makeCurve([0, -H * 0.02, 0], top, 10, mul(dirX, -H * 0.05)), {
        radius: t => H * mix(0.054, 0.032, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintFoldStem,
      })
      drawSailHead(top, norm(add(UP, mul(dirX, 0.16))), H * 0.44 * tipK, plan === 'chalice' ? 0.45 : 1.0)
      addKineticBase(ctx, m, H, H * 0.085, 'buttress', [[0, 0, 0]], swayAt)
    }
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
  const yaw = rng.range(0, TAU)
  const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
  const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]

  const bronzeDark = scaleC(mixc(pal.base, [0.06, 0.048, 0.036], 0.58), 0.64)
  const bronzeMid = scaleC(mixc(pal.stem, pal.top, 0.48), 0.84)
  const brassHi = mixc(pal.top, pal.rim, 0.48)

  /** Authentic dark patinated bronze & brushed antique brass (ZERO glow!). */
  const paintBrass = (t, a, p, n) => {
    const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
    const pat = 0.5 + 0.5 * fbm(p[0] * 12 / H, p[1] * 12 / H, p[2] * 12 / H, 2)
    m.skin(0.14, 0.92, 0.4)
      .ink(ctx.mark(mixc(bronzeDark, mixc(bronzeMid, brassHi, sh), 0.25 + 0.6 * sh * pat), p, t), ctx.ground(p) * (0.45 + 0.55 * sh))
      .glow()
  }

  /** Hanging brass pendulum rod + glowing faceted crystal lens bob swinging cleanly from `pivotP`. */
  const drawPendulum = (pivotP, rodLen, bobR, phase) => {
    const bindP = swayAt(pivotP[1])
    const amp = Math.min(H * 0.018, rodLen * 0.1)
    const segs = 5
    m.at()
    surface(m, 5, segs + 2, (u, v) => {
      const idx = Math.round(v * (segs + 2)), a = u * TAU
      const r = (idx === 0 || idx === segs + 2) ? 0 : H * 0.006
      const frac = clamp((idx - 1) / segs, 0, 1)
      return [pivotP[0] + Math.cos(a) * r, pivotP[1] - frac * rodLen, pivotP[2] + Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, p, n) => {
        const frac = clamp((v * (segs + 2) - 1) / segs, 0, 1)
        const sh = clamp(dot(n, UP) * 0.5 + 0.5)
        m.root(p, UP, false).bind(bindP, 0).flex(amp, frac * 0.88, phase)
          .skin(0.14, 0.94, 0.38).ink(mixc(bronzeDark, brassHi, 0.35 + 0.5 * sh), 0.65 + 0.35 * sh).glow()
      },
    })
    const bobTop = [pivotP[0], pivotP[1] - rodLen + bobR * 0.25, pivotP[2]]
    const prof = [[0, 0], [0.55, -0.35], [1.0, -1.0], [0.78, -1.65], [0, -2.15]]
    surface(m, ctx.sides(8), prof.length - 1, (u, v) => {
      const [pr, ph] = prof[Math.round(v * (prof.length - 1))], a = u * TAU
      return [bobTop[0] + Math.cos(a) * pr * bobR, bobTop[1] + ph * bobR, bobTop[2] + Math.sin(a) * pr * bobR]
    }, {
      loop: true, glass: true,
      paint: (u, v, p) => {
        m.root(p, UP, false).bind(bindP, 0).flex(amp, mix(0.88, 1.0, v), phase)
          .skin(0.82, 0.96, 0.55).ink(mixc(pal.disc, pal.tip, v), 0.92)
          .glow(pal.glow2, (0.55 + 0.35 * Math.sin(Math.PI * v)) * lit)
      },
    })
  }

  /** Helper: glowing planet orb + dark bronze equatorial ring welded cleanly onto arm tip. */
  const drawPlanetOrb = (orbP, orbR, a, idx) => {
    drawNodeOrb(m, mad(orbP, UP, -orbR), UP, orbR, PROFILES.ball, ctx.sides(8), swayAt, (u, v) => {
      m.skin(0.82, 0.96, 0.6).ink(pal.discAt(v), 0.92).glow(idx % 2 === 0 ? pal.glow : pal.glow2, (0.58 + 0.32 * Math.sin(Math.PI * v)) * lit)
    }, { glass: true })
    const ringAx = norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]), rf = frame(orbP, ringAx)
    drawTorusRing(m, orbP, ringAx, orbR * 1.32, H * 0.0055, 16, 5, swayAt, (u, v, p, n) => paintBrass(u, 0, p, n))
    drawSegment(m, mad(orbP, rf.x, -orbR * 1.32), mad(orbP, rf.x, orbR * 1.32), 2, { radius: () => H * 0.005, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
  }

  if (style === 'orrery') {
    const plan = ctx.once('plan', r => r.weighted({ planetary: 3, branching: 3, cantilever: 3, tower: 2 }))
    if (plan === 'branching') {
      // Forked twin-mast clockwork orrery tree with interlocking vertical + horizontal gears!
      const forkP = [0, H * 0.32, 0]
      drawSegment(m, [0, -H * 0.02, 0], forkP, 6, { radius: t => H * mix(0.068, 0.042, t), sides: 10, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, [0, H * 0.26, 0], UP, H * 0.16 * tipK, 16, H * 0.022, 6, swayAt)
      for (const [bi, sgn] of [-1, 1].entries()) {
        const top = add(mul(dirX, sgn * H * (bi === 0 ? 0.18 : 0.24)), [0, H * (bi === 0 ? 0.88 : 0.68), 0])
        const mast = makeCurve(forkP, top, 8, mul(dirX, sgn * H * 0.08))
        drawBeam(m, mast, { radius: t => H * mix(0.036, 0.016, t), sides: 8, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        const gC = mast[4]
        drawGear(ctx, m, gC, norm(add(UP, mul(dirX, sgn * 0.35))), H * (bi === 0 ? 0.18 : 0.14) * tipK, 14, H * 0.02, 5, swayAt, { altGlow: bi === 1 })
        drawGear(ctx, m, mast[6], dirZ, H * 0.11 * tipK, 12, H * 0.018, 4, swayAt, { altGlow: bi === 0 })
        drawPlanetOrb(top, H * (bi === 0 ? 0.065 : 0.048) * tipK, yaw + bi * 2, bi)
        for (let k = 0; k < 2; k++) {
          const oa = yaw + bi * Math.PI + (k === 0 ? 0.85 : -0.85)
          const oP = add(gC, [Math.cos(oa) * H * 0.24, H * 0.1, Math.sin(oa) * H * 0.24])
          drawBeam(m, [gC, add(lerp(gC, oP, 0.5), [0, -H * 0.04, 0]), oP], { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
          drawPlanetOrb(oP, H * 0.038 * tipK, oa, bi + k)
        }
      }
      addKineticBase(ctx, m, H, H * 0.08, 'claws', [[0, 0, 0]], swayAt)
    } else if (plan === 'cantilever') {
      // Sweeping swan-neck brass crane suspending a grand horizontal celestial gear-wheel & orbiting moons!
      const craneEnd = add([0, H * 0.78, 0], mul(dirX, H * 0.22))
      const neck = makeCurve([0, -H * 0.02, 0], craneEnd, 12, add(mul(dirX, -H * 0.22), [0, H * 0.14, 0]))
      drawBeam(m, neck, { radius: t => H * mix(0.066, 0.022, t), sides: 9, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      const wheelC = add(craneEnd, [0, -H * 0.14, 0])
      drawSegment(m, craneEnd, wheelC, 3, { radius: () => H * 0.016, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, wheelC, UP, H * 0.24 * tipK, 20, H * 0.022, 6, swayAt)
      drawGear(ctx, m, neck[5], dirZ, H * 0.14 * tipK, 14, H * 0.02, 5, swayAt, { altGlow: true })
      for (let i = 0; i < 4; i++) {
        const a = yaw + (i / 4) * TAU
        const oP = add(wheelC, [Math.cos(a) * H * 0.34, H * rng.range(-0.08, 0.16), Math.sin(a) * H * 0.34])
        drawBeam(m, [wheelC, lerp(wheelC, oP, 0.5), oP], { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawPlanetOrb(oP, H * 0.044 * tipK, a, i)
      }
      drawPlanetOrb(craneEnd, H * 0.062 * tipK, yaw, 0)
      addKineticBase(ctx, m, H, H * 0.08, 'buttress', [[0, 0, 0]], swayAt)
    } else {
      // 'planetary' (sweeping leaning shaft + meshing satellites) or 'tower' (narrow 4-tier escapement)
      const isTower = plan === 'tower'
      const lean = isTower ? [0, 0, 0] : mul(dirX, H * rng.range(0.06, 0.14))
      const shaftTop = add([0, H * 0.84, 0], lean)
      const shaft = makeCurve([0, -H * 0.02, 0], shaftTop, 14, mul(dirZ, isTower ? 0 : H * 0.04))
      drawBeam(m, shaft, { radius: t => H * mix(0.066, 0.022, t), sides: ctx.sides(10), capStart: false, capEnd: true, swayAt, paint: paintBrass })

      const tiers = isTower ? [0.24, 0.42, 0.58, 0.72] : [0.28, 0.5, 0.68]
      const radii = isTower ? [0.18, 0.15, 0.12, 0.09] : [0.17, 0.22, 0.14]
      const mainGears = tiers.map((f, gi) => {
        const c = shaft[Math.round(f * (shaft.length - 1))]
        const R = H * radii[gi] * tipK
        drawGear(ctx, m, c, UP, R, 12 + (gi % 2) * 4, H * 0.022, 6, swayAt, { angle: gi * 0.4, altGlow: gi % 2 === 1 })
        return { c, R }
      })

      const nPlanets = isTower ? 3 : rng.int(3, 5)
      for (let i = 0; i < nPlanets; i++) {
        const a = yaw + (i / nPlanets) * TAU + rng.range(-0.18, 0.18)
        const parent = mainGears[i % mainGears.length]
        const satR = H * rng.range(0.08, 0.115) * tipK
        const meshDist = parent.R + satR - H * 0.008
        const gearC = [parent.c[0] + Math.cos(a) * meshDist, parent.c[1], parent.c[2] + Math.sin(a) * meshDist]
        drawBeam(m, [add(parent.c, [0, -H * 0.04, 0]), [gearC[0], parent.c[1] - H * 0.04, gearC[2]], add(gearC, [0, H * 0.03, 0])], {
          radius: () => H * 0.012, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass,
        })
        drawGear(ctx, m, gearC, UP, satR, 10, H * 0.018, 4, swayAt, { angle: a + 0.18, altGlow: i % 2 === 0 })
        const orbP = [parent.c[0] + Math.cos(a) * (meshDist + H * 0.15), parent.c[1] + H * 0.13, parent.c[2] + Math.sin(a) * (meshDist + H * 0.15)]
        drawBeam(m, [gearC, lerp(gearC, orbP, 0.5), orbP], { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawPlanetOrb(orbP, H * 0.044 * tipK, a, i)
      }
      // Crown sun jewel + dark bronze meridian rings
      const sunR = H * 0.075 * tipK, sunC = mad(shaftTop, UP, sunR * 0.85)
      drawNodeOrb(m, mad(shaftTop, UP, -sunR * 0.15), UP, sunR, PROFILES.ball, ctx.sides(10), swayAt, (u, v) => {
        m.skin(0.84, 0.96, 0.65).ink(pal.tip, 0.96).glow(pal.glow2, (0.68 + 0.28 * Math.sin(Math.PI * v)) * lit)
      }, { glass: true })
      drawTorusRing(m, sunC, dirX, sunR * 1.6, H * 0.009, 22, 6, swayAt, (u, v, p, n) => paintBrass(u, 0, p, n))
      drawTorusRing(m, sunC, dirZ, sunR * 1.6, H * 0.009, 22, 6, swayAt, (u, v, p, n) => paintBrass(u, 0, p, n))
      drawSegment(m, mad(shaftTop, UP, -sunR * 0.6), mad(sunC, UP, sunR * 1.65), 4, { radius: () => H * 0.01, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, mad(sunC, dirX, -sunR * 1.6), mad(sunC, dirX, sunR * 1.6), 3, { radius: () => H * 0.008, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, mad(sunC, dirZ, -sunR * 1.6), mad(sunC, dirZ, sunR * 1.6), 3, { radius: () => H * 0.008, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      addKineticBase(ctx, m, H, H * 0.075, isTower ? 'plinth' : 'buttress', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'gearbush') {
    const plan = ctx.once('plan', r => r.weighted({ thicket: 3, wheelwall: 3, cascade: 3, rosette: 2 }))
    if (plan === 'wheelwall') {
      // Dramatic vertical espalier fan of 7 meshing graduated cogs climbing a curved bronze spine!
      const spine = makeCurve([0, -H * 0.02, 0], add([0, H * 0.86, 0], mul(dirX, H * 0.14)), 10, mul(dirX, -H * 0.12))
      drawBeam(m, spine, { radius: t => H * mix(0.052, 0.018, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      const cogs = [
        { p: spine[3], r: 0.17, t: 16 },
        { p: add(spine[5], mul(dirX, -H * 0.18)), r: 0.14, t: 14 },
        { p: add(spine[6], mul(dirX, H * 0.18)), r: 0.13, t: 14 },
        { p: spine[8], r: 0.12, t: 12 },
        { p: add(spine[9], mul(dirX, -H * 0.14)), r: 0.095, t: 10 },
      ]
      cogs.forEach((cg, ci) => {
        drawSegment(m, spine[Math.min(spine.length - 1, ci * 2 + 1)], cg.p, 3, { radius: () => H * 0.015, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawGear(ctx, m, cg.p, dirZ, H * cg.r * tipK, cg.t, H * 0.02, 5, swayAt, { angle: ci * 0.35, altGlow: ci % 2 === 1 })
      })
      addKineticBase(ctx, m, H, H * 0.075, 'plinth', [[0, 0, 0]], swayAt)
    } else if (plan === 'cascade') {
      // Sweeping arching bough trailing descending interlocking cogs
      const endP = add([0, H * 0.56, 0], mul(dirX, H * 0.42))
      const bough = makeCurve([0, -H * 0.02, 0], endP, 12, [0, H * 0.42, 0])
      drawBeam(m, bough, { radius: t => H * mix(0.056, 0.018, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      for (let i = 0; i < 5; i++) {
        const idx = Math.round(mix(0.28, 0.98, i / 4) * (bough.length - 1))
        const r = H * mix(0.16, 0.082, i / 4) * tipK
        drawGear(ctx, m, bough[idx], i % 2 === 0 ? dirZ : UP, r, 10 + (4 - i) * 2, H * 0.02, 5, swayAt, { angle: i * 0.4, altGlow: i % 2 === 1 })
      }
      addKineticBase(ctx, m, H, H * 0.08, 'claws', [[0, 0, 0]], swayAt)
    } else {
      // 'thicket' or 'rosette'
      const isRos = plan === 'rosette'
      drawSegment(m, [0, -H * 0.02, 0], [0, H * (isRos ? 0.34 : 0.56), 0], 8, { radius: t => H * mix(0.062, 0.026, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      const rootC = [0, H * (isRos ? 0.3 : 0.42), 0], R0 = H * 0.16 * tipK
      drawGear(ctx, m, rootC, isRos ? UP : dirZ, R0, 16, H * 0.024, 6, swayAt)
      const nB = isRos ? 5 : 4
      for (let b = 0; b < nB; b++) {
        const a = yaw + (b / nB) * TAU + rng.range(-0.18, 0.18)
        const rad = [Math.cos(a), 0, Math.sin(a)]
        const axis = norm([-Math.sin(a), isRos ? 0.72 : 0.25, Math.cos(a)])
        const R1 = H * rng.range(0.11, 0.14) * tipK, R2 = H * rng.range(0.075, 0.1) * tipK
        const c1 = add([0, H * (isRos ? 0.34 : mix(0.46, 0.64, b / nB)), 0], mul(rad, R0 * 0.78 + R1 * 0.85))
        const c2 = add(c1, add(mul(rad, (R1 + R2) * 0.72), [0, (R1 + R2) * (isRos ? 0.36 : 0.66), 0]))
        drawBeam(m, [[0, H * 0.24, 0], c1, c2], { radius: t => H * mix(0.024, 0.011, t), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawGear(ctx, m, c1, axis, R1, 12, H * 0.02, 5, swayAt, { angle: b * 0.4, altGlow: b % 2 === 1 })
        drawGear(ctx, m, c2, norm(add(axis, mul(UP, 0.45))), R2, 10, H * 0.016, 4, swayAt, { angle: b * 0.7, altGlow: b % 2 === 0 })
        drawNodeOrb(m, c2, UP, H * 0.032 * tipK, CLOSED_DROP, 6, swayAt, (u, v) => m.skin(0.75, 0.96, 0.5).ink(pal.tip).glow(pal.glow2, (0.58 + 0.35 * v) * lit))
      }
      if (!isRos) {
        const topC = [0, H * 0.8, 0]
        drawSegment(m, [0, H * 0.54, 0], topC, 3, { radius: () => H * 0.02, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawGear(ctx, m, topC, UP, H * 0.14 * tipK, 14, H * 0.02, 5, swayAt, { altGlow: true })
      }
      addKineticBase(ctx, m, H, H * 0.075, 'sprawl', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'astrolabe') {
    const plan = ctx.once('plan', r => r.weighted({ armillary: 3, twin: 3, arch: 3, scepter: 2 }))
    const drawArmillary = (center, R, ringNu = ctx.k(32, 20)) => {
      const paintRing = (u, v, p, n) => {
        const tick = Math.pow(Math.abs(Math.cos(u * TAU * 12)), 10)
        const sh = clamp(dot(n, norm([0.4, 0.85, 0.35])) * 0.5 + 0.5)
        m.skin(0.14, 0.94, 0.44).ink(ctx.mark(mixc(bronzeDark, brassHi, 0.25 + 0.55 * sh + 0.2 * tick), p, u), 0.5 + 0.5 * sh)
        if (tick > 0.72) m.glow(pal.glow2, 0.42 * lit)
        else m.glow()
      }
      drawTorusRing(m, center, UP, R, H * 0.015, ringNu, 6, swayAt, paintRing, { flat: 0.55 })
      drawTorusRing(m, center, dirX, R * 0.96, H * 0.013, ringNu, 6, swayAt, paintRing, { flat: 0.65 })
      drawTorusRing(m, center, dirZ, R * 0.84, H * 0.012, ringNu, 6, swayAt, paintRing, { flat: 0.65 })
      const eclAxis = norm(add(mul(UP, 0.88), add(mul(dirX, 0.38), mul(dirZ, 0.26))))
      const ef = frame(center, eclAxis)
      drawTorusRing(m, center, eclAxis, R * 0.72, H * 0.022, ringNu, 6, swayAt, paintRing, { flat: 2.0 })
      drawSegment(m, mad(center, ef.x, -R * 0.72), mad(center, ef.x, R * 0.72), 4, { radius: () => H * 0.0085, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, mad(center, ef.z, -R * 0.72), mad(center, ef.z, R * 0.72), 4, { radius: () => H * 0.0085, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, center, eclAxis, R * 0.45, 14, H * 0.015, 4, swayAt, { altGlow: true })
      const poleAxis = norm(add(mul(UP, 0.94), mul(dirZ, 0.34)))
      drawSegment(m, mad(center, poleAxis, -R * 1.18), mad(center, poleAxis, R * 1.26), 6, { radius: t => H * mix(0.015, 0.008, Math.abs(t - 0.5) * 1.8), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, mad(center, dirX, -R), mad(center, dirX, R), 4, { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, mad(center, dirZ, -R), mad(center, dirZ, R), 4, { radius: () => H * 0.009, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawNodeOrb(m, mad(center, UP, -R * 0.22), UP, R * 0.24, CLOSED_CRYSTAL, 6, swayAt, (u, v) => {
        m.skin(0.82, 0.96, 0.72).ink(pal.tip, 0.96).glow(pal.glow2, (0.65 + 0.3 * v) * lit)
      }, { glass: true })
    }

    if (plan === 'twin') {
      const cA = add([0, H * 0.62, 0], mul(dirX, -H * 0.12)), cB = add([0, H * 0.46, 0], mul(dirX, H * 0.28))
      drawArmillary(cA, H * 0.24 * tipK, ctx.k(28, 18))
      drawArmillary(cB, H * 0.15 * tipK, ctx.k(22, 14))
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.18, 0], cA], { radius: t => H * mix(0.06, 0.02, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      drawBeam(m, [[0, H * 0.18, 0], add(lerp([0, H * 0.18, 0], cB, 0.5), [0, -H * 0.04, 0]), cB], { radius: t => H * mix(0.036, 0.016, t), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      addKineticBase(ctx, m, H, H * 0.075, 'claws', [[0, 0, 0]], swayAt)
    } else if (plan === 'scepter') {
      const headC = add([0, H * 0.74, 0], mul(dirX, H * 0.1))
      drawBeam(m, makeCurve([0, -H * 0.02, 0], headC, 10, mul(dirX, -H * 0.1)), { radius: t => H * mix(0.056, 0.022, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      drawArmillary(headC, H * 0.24 * tipK)
      addKineticBase(ctx, m, H, H * 0.075, 'plinth', [[0, 0, 0]], swayAt)
    } else {
      const R = H * 0.29 * tipK, cy = H * 0.58, center = [0, cy, 0]
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.16, 0]], { radius: t => H * mix(0.082, 0.048, t), sides: 10, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      const nLegs = plan === 'arch' ? 2 : 4
      for (let i = 0; i < nLegs; i++) {
        const a = yaw + (i / nLegs) * TAU
        const foot = [Math.cos(a) * H * 0.22, -H * 0.015, Math.sin(a) * H * 0.22]
        const rimT = [Math.cos(a) * R, cy, Math.sin(a) * R]
        const midC = [Math.cos(a) * R * 0.9, cy - R * 0.72, Math.sin(a) * R * 0.9]
        drawBeam(m, [foot, [0, H * 0.14, 0], midC, rimT], { radius: t => H * mix(0.028, 0.015, t), sides: 6, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      }
      drawArmillary(center, R)
      addKineticBase(ctx, m, H, H * 0.075, 'buttress', [[0, 0, 0]], swayAt)
    }
  } else {
    // 'pendulum': 4 plans ('clocktower', 'tree', 'arch', 'cantilever')
    const plan = ctx.once('plan', r => r.weighted({ clocktower: 3, tree: 3, arch: 3, cantilever: 2 }))
    if (plan === 'tree') {
      // Curved branching bronze gallows-tree with 5 hanging crystal pendulums!
      const top = add([0, H * 0.88, 0], mul(dirX, H * 0.08))
      const trunk = makeCurve([0, -H * 0.02, 0], top, 12, mul(dirX, -H * 0.08))
      drawBeam(m, trunk, { radius: t => H * mix(0.058, 0.02, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, trunk[5], dirZ, H * 0.15 * tipK, 14, H * 0.02, 5, swayAt)
      drawGear(ctx, m, trunk[8], dirZ, H * 0.11 * tipK, 12, H * 0.018, 4, swayAt, { altGlow: true })
      const boughs = 4
      for (let i = 0; i < boughs; i++) {
        const a = yaw + (i / boughs) * TAU + 0.4
        const idx = Math.round(mix(0.45, 0.92, i / (boughs - 1)) * (trunk.length - 1))
        const anc = trunk[idx]
        const tipP = add(anc, [Math.cos(a) * H * rng.range(0.2, 0.3), H * 0.08, Math.sin(a) * H * rng.range(0.2, 0.3)])
        drawBeam(m, [anc, add(lerp(anc, tipP, 0.5), [0, H * 0.05, 0]), tipP], { radius: t => H * mix(0.018, 0.01, t), sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
        drawPendulum(tipP, H * rng.range(0.22, 0.36), H * 0.036 * tipK, i * 0.24)
      }
      addKineticBase(ctx, m, H, H * 0.075, 'sprawl', [[0, 0, 0]], swayAt)
    } else if (plan === 'cantilever') {
      // Leaning curved crane-arm counterbalanced by heavy dark cog & trailing stepped cascade of pendulums!
      const endP = add([0, H * 0.84, 0], mul(dirX, H * 0.36))
      const arm = makeCurve(mul(dirX, -H * 0.18), endP, 12, add(mul(dirX, -H * 0.18), [0, H * 0.22, 0]))
      drawBeam(m, [[arm[0][0], -H * 0.02, arm[0][2]], ...arm.slice(1)], { radius: t => H * mix(0.058, 0.016, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, arm[4], dirZ, H * 0.17 * tipK, 16, H * 0.024, 6, swayAt)
      for (let i = 0; i < 4; i++) {
        const idx = Math.round(mix(0.55, 1.0, i / 3) * (arm.length - 1))
        drawPendulum(arm[idx], H * mix(0.38, 0.22, i / 3), H * mix(0.044, 0.03, i / 3) * tipK, i * 0.22)
      }
      addKineticBase(ctx, m, H, H * 0.08, 'claws', [mul(dirX, -H * 0.18)], swayAt)
    } else if (plan === 'arch') {
      // Sweeping bronze arch framing a giant escapement wheel & triple-pendulum fan!
      const span = H * 0.28, fL = mul(dirX, -span), fR = mul(dirX, span)
      const archPts = makeCurve([fL[0], -H * 0.02, fL[2]], [fR[0], -H * 0.02, fR[2]], 14, [0, H * 0.94, 0])
      drawBeam(m, archPts, { radius: t => H * (0.042 - 0.014 * Math.sin(Math.PI * t)), sides: 7, capStart: false, capEnd: false, swayAt, paint: paintBrass })
      const topC = [0, H * 0.72, 0]
      drawSegment(m, archPts[7], topC, 3, { radius: () => H * 0.016, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, topC, dirZ, H * 0.17 * tipK, 16, H * 0.022, 6, swayAt)
      drawSegment(m, topC, add(topC, mul(dirZ, H * 0.07)), 2, { radius: () => H * 0.01, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawPendulum(add(topC, mul(dirZ, H * 0.068)), H * 0.44, H * 0.048 * tipK, 0)
      drawPendulum(archPts[4], H * 0.3, H * 0.036 * tipK, 0.35)
      drawPendulum(archPts[10], H * 0.3, H * 0.036 * tipK, 0.7)
      addKineticBase(ctx, m, H, H * 0.075, 'plinth', [fL, fR], swayAt)
    } else {
      // 'clocktower': Classic tall escapement gantry with asymmetric cross-beams
      const postX = H * 0.12
      for (const s of [-1, 1]) {
        drawBeam(m, [add(mul(dirX, s * postX * 1.25), [0, -H * 0.02, 0]), add(mul(dirX, s * postX), [0, H * 0.45, 0]), add(mul(dirX, s * postX * 0.7), [0, H * 0.86, 0]), [0, H * 0.96, 0]], {
          radius: t => H * mix(0.036, 0.014, t), sides: 6, capStart: false, capEnd: true, swayAt, paint: paintBrass,
        })
      }
      const yArm1 = H * 0.56, yArm2 = H * 0.78
      drawSegment(m, add(mul(dirX, -H * 0.26), [0, yArm1, 0]), add(mul(dirX, H * 0.26), [0, yArm1, 0]), 5, { radius: () => H * 0.014, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, add(mul(dirX, -H * 0.18), [0, yArm2, 0]), add(mul(dirX, H * 0.18), [0, yArm2, 0]), 4, { radius: () => H * 0.013, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, [0, H * 0.28, 0], [0, H * 0.95, 0], 6, { radius: () => H * 0.015, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawSegment(m, add(mul(dirX, -postX * 1.1), [0, H * 0.28, 0]), add(mul(dirX, postX * 1.1), [0, H * 0.28, 0]), 3, { radius: () => H * 0.016, sides: 6, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawGear(ctx, m, [0, H * 0.72, 0], dirZ, H * 0.16 * tipK, 16, H * 0.022, 6, swayAt)
      drawGear(ctx, m, [0, H * 0.47, 0], dirZ, H * 0.105 * tipK, 12, H * 0.018, 5, swayAt, { angle: 0.22, altGlow: true })
      drawSegment(m, [0, H * 0.72, 0], add([0, H * 0.72, 0], mul(dirZ, H * 0.07)), 2, { radius: () => H * 0.011, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintBrass })
      drawPendulum(add([0, H * 0.72, 0], mul(dirZ, H * 0.068)), H * 0.42, H * 0.048 * tipK, 0)
      drawPendulum(add(mul(dirX, -H * 0.24), [0, yArm1, 0]), H * 0.3, H * 0.038 * tipK, 0.25)
      drawPendulum(add(mul(dirX, H * 0.24), [0, yArm1, 0]), H * 0.3, H * 0.038 * tipK, 0.55)
      drawPendulum(add(mul(dirX, -H * 0.16), [0, yArm2, 0]), H * 0.13, H * 0.028 * tipK, 0.75)
      drawPendulum(add(mul(dirX, H * 0.16), [0, yArm2, 0]), H * 0.13, H * 0.028 * tipK, 0.4)
      addKineticBase(ctx, m, H, H * 0.075, 'buttress', [[0, 0, 0]], swayAt)
    }
  }
}

// ---------------------------------------------------------------------------
// 5. GOTHIC RIB-VAULT & STAINED-GLASS TREES ('gothic')
// ---------------------------------------------------------------------------

function buildGothic(ctx, m, spec) {
  const { rng, pal, lit, height: H, g } = ctx
  const style = spec.style ?? 'vault'
  const swayAt = makeSway(H, 0.14)
  const tipK = g.tipSize ?? 1
  const yaw = rng.range(0, TAU)
  const dirX = [Math.cos(yaw), 0, Math.sin(yaw)]
  const dirZ = [-Math.sin(yaw), 0, Math.cos(yaw)]

  const stoneDark = scaleC(mixc(pal.base, [0.06, 0.06, 0.075], 0.65), 0.64)
  const stoneMid = scaleC(mixc(pal.base, pal.stem, 0.55), 0.82)
  const stoneHi = scaleC(mixc(pal.stem, pal.top, 0.55), 0.88)

  /** Carved weathered dark volcanic/cathedral stone (ZERO glow! Rich vertical AO + `fbm` stonework!). */
  const paintStone = (t, a, p, n) => {
    const h = clamp(p[1] / H, 0, 1)
    const sh = clamp(dot(n, norm([0.4, 0.84, 0.36])) * 0.5 + 0.5)
    const grain = 0.5 + 0.5 * fbm(p[0] * 14 / H, p[1] * 14 / H, p[2] * 14 / H, 3)
    const col = mixc(stoneDark, mixc(stoneMid, stoneHi, h * 0.7 + sh * 0.3), 0.25 + 0.55 * sh * (0.7 + 0.3 * grain))
    m.skin(0.14, 0.48, 0.12)
      .ink(ctx.mark(col, p, h), ctx.ground(p) * (0.4 + 0.6 * (0.35 + 0.65 * h) * (0.55 + 0.45 * sh)))
      .glow()
  }

  const drawPointedArch = (pA, pApex, pB, r, segs = 6) => {
    for (const endP of [pA, pB]) {
      const pts = []
      for (let i = 0; i <= segs; i++) {
        const t = i / segs
        pts.push([
          mix(endP[0], pApex[0], t ** 1.35),
          mix(endP[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82),
          mix(endP[2], pApex[2], t ** 1.35),
        ])
      }
      drawBeam(m, pts, { radius: t => r * (1.08 - 0.28 * t), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStone })
    }
  }

  const drawFlyingButtress = (pOut, pIn, r, segs = 6) => {
    const pts = []
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const p = lerp(pOut, pIn, t)
      pts.push([p[0], p[1] + Math.sin(Math.PI * t) * dist(pOut, pIn) * 0.24, p[2]])
    }
    drawBeam(m, pts, { radius: t => r * (1.1 - 0.25 * t), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStone })
  }

  /** Rich jewel-toned translucent stained-glass lancet pane with dark lead mullions (backlit Chartres jewel look!). */
  const drawLancetGlass = (pLeft, pRight, pApex, hueIndex) => {
    const baseMid = lerp(pLeft, pRight, 0.5)
    const rows = 5
    const gC = hueIndex % 2 === 0 ? pal.glow : pal.glow2
    const colA = mixc(hueIndex % 2 === 0 ? pal.disc : pal.throat, gC, 0.32)
    const colB = mixc(hueIndex % 3 === 0 ? pal.rim : pal.discAt(0.75), pal.glow2, 0.38)
    let prevL = pLeft, prevR = pRight
    for (let j = 1; j <= rows; j++) {
      const t = j / rows
      const curL = [mix(pLeft[0], pApex[0], t ** 1.35), mix(pLeft[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82), mix(pLeft[2], pApex[2], t ** 1.35)]
      const curR = [mix(pRight[0], pApex[0], t ** 1.35), mix(pRight[1], pApex[1], Math.sin(t * Math.PI * 0.5) ** 0.82), mix(pRight[2], pApex[2], t ** 1.35)]
      const col = mixc(colA, colB, t)
      if (j < rows) {
        drawFacetQuad(m, prevL, prevR, curR, curL, swayAt, (u, v) => {
          const lead = Math.abs(u - 0.5) * 2
          const isLead = smooth(0.84, 1, lead)
          m.skin(0.82, 0.96, 0.55).ink(mixc(col, stoneDark, isLead * 0.88), 0.94).glow(gC, (1 - isLead) * (0.42 + 0.28 * t) * lit)
        }, { glass: true })
      } else {
        drawFacetTri(m, prevL, prevR, pApex, swayAt, () => {
          m.skin(0.82, 0.96, 0.58).ink(colB, 0.96).glow(pal.glow2, 0.68 * lit)
        }, { glass: true })
      }
      prevL = curL; prevR = curR
    }
    drawSegment(m, baseMid, pApex, 4, { radius: () => H * 0.006, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintStone })
  }

  /** Circular Gothic Stained-Glass Rose Window with dark stone tracery & jewel glass petals. */
  const drawRoseWindow = (center, normal, R, petals = 10) => {
    const f = frame(center, normal, UP)
    const rimR = Math.max(H * 0.015, R * 0.085)
    drawTorusRing(m, center, f.y, R, rimR, ctx.k(26, 16), 6, swayAt, (u, v, p, n) => paintStone(0.7, u * TAU, p, n))
    drawTorusRing(m, center, f.y, R * 0.42, rimR * 0.62, ctx.k(18, 12), 5, swayAt, (u, v, p, n) => paintStone(0.8, u * TAU, p, n))
    drawNodeOrb(m, mad(center, f.y, -rimR * 0.55), f.y, rimR * 1.3, [
      [0, 0], [0.95, 0.25], [1.0, 0.55], [0.85, 0.85], [0, 1.0],
    ], 8, swayAt, () => m.skin(0.85, 0.96, 0.6).ink(pal.tip, 0.96).glow(pal.glow2, 0.72 * lit), { glass: true })

    for (let i = 0; i < petals; i++) {
      const a0 = (i / petals) * TAU, a1 = ((i + 1) / petals) * TAU, aMid = (a0 + a1) * 0.5
      const dir0 = add(mul(f.x, Math.cos(a0)), mul(f.z, Math.sin(a0)))
      const dir1 = add(mul(f.x, Math.cos(a1)), mul(f.z, Math.sin(a1)))
      const dirM = add(mul(f.x, Math.cos(aMid)), mul(f.z, Math.sin(aMid)))
      drawSegment(m, center, mad(center, dir0, R), 3, { radius: () => rimR * 0.5, sides: 4, capStart: true, capEnd: true, swayAt, paint: paintStone })
      const in0 = mad(center, dir0, R * 0.42), in1 = mad(center, dir1, R * 0.42)
      const out0 = mad(center, dir0, R * 0.96), out1 = mad(center, dir1, R * 0.96), outM = mad(center, dirM, R * 0.98)
      const jewelIn = i % 2 === 0 ? pal.disc : pal.throat
      const jewelOut = i % 3 === 0 ? pal.rim : (i % 2 === 0 ? pal.discAt(0.8) : pal.disc)
      const glowIn = i % 2 === 0 ? pal.glow : pal.glow2
      const glowOut = i % 2 === 0 ? pal.glow2 : pal.glow
      drawFacetTri(m, center, in0, in1, swayAt, (u, v) => m.skin(0.9, 0.96, 0.65).ink(jewelIn, 0.95).glow(glowIn, (0.34 + 0.22 * v) * lit), { glass: true })
      drawFacetTri(m, in0, out0, outM, swayAt, (u, v) => m.skin(0.9, 0.96, 0.68).ink(mixc(jewelIn, jewelOut, v), 0.95).glow(glowOut, (0.32 + 0.22 * v) * lit), { glass: true })
      drawFacetTri(m, in0, outM, in1, swayAt, (u, v) => m.skin(0.9, 0.96, 0.68).ink(jewelOut, 0.96).glow(glowOut, (0.4 + 0.2 * v) * lit), { glass: true })
      drawFacetTri(m, in1, outM, out1, swayAt, (u, v) => m.skin(0.9, 0.96, 0.68).ink(mixc(jewelIn, jewelOut, v), 0.95).glow(glowOut, (0.32 + 0.22 * v) * lit), { glass: true })
    }
  }

  const drawSpire = (baseP, spireH, baseR) => {
    drawBeam(m, [baseP, mad(baseP, UP, spireH * 0.45), mad(baseP, UP, spireH)], {
      radius: t => baseR * Math.pow(1 - t * 0.94, 1.35), facets: 6,
      capStart: baseP[1] > H * 0.01, capEnd: true, swayAt, paint: paintStone,
    })
    drawNodeOrb(m, mad(baseP, UP, spireH * 0.94), UP, baseR * 0.55, CLOSED_CRYSTAL, 4, swayAt, (u, v) => {
      m.skin(0.75, 0.95, 0.5).ink(pal.tip, 0.96).glow(pal.glow2, (0.55 + 0.35 * v) * lit)
    })
  }

  /** Helper: build one vaulted Gothic nave unit centered at `origin` with `nBays`, `hUnit`, `outerR`. */
  const drawVaultUnit = (origin, hUnit, outerR, nBays = 6) => {
    const ribR = hUnit * 0.021
    const keystone = [origin[0], origin[1] + hUnit * 0.78, origin[2]]
    drawBeam(m, [[origin[0], origin[1] - H * 0.02, origin[2]], [origin[0], origin[1] + hUnit * 0.36, origin[2]], keystone], {
      radius: t => hUnit * mix(0.08, 0.04, t), sides: ctx.sides(12), section: a => 1 + 0.16 * Math.cos(a * nBays),
      capStart: false, capEnd: true, swayAt, paint: paintStone,
    })
    drawSpire([origin[0], origin[1] + hUnit * 0.75, origin[2]], hUnit * 0.28, hUnit * 0.054)
    const springers = []
    for (let i = 0; i < nBays; i++) {
      const a = yaw + (i / nBays) * TAU
      const foot = [origin[0] + Math.cos(a) * outerR, origin[1] - H * 0.02, origin[2] + Math.sin(a) * outerR]
      const pierTop = [origin[0] + Math.cos(a) * outerR * 0.94, origin[1] + hUnit * 0.48, origin[2] + Math.sin(a) * outerR * 0.94]
      springers.push(pierTop)
      drawSegment(m, foot, pierTop, 4, { radius: t => hUnit * mix(0.042, 0.026, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawSpire(pierTop, hUnit * 0.14, hUnit * 0.024)
      drawFlyingButtress([origin[0] + Math.cos(a) * outerR * 0.94, origin[1] + hUnit * 0.34, origin[2] + Math.sin(a) * outerR * 0.94], [origin[0], origin[1] + hUnit * 0.56, origin[2]], ribR * 0.85)
      drawFlyingButtress(pierTop, keystone, ribR)
    }
    for (let i = 0; i < nBays; i++) {
      const pL = springers[i], pR = springers[(i + 1) % nBays], mid = lerp(pL, pR, 0.5)
      const apex = [origin[0] + (mid[0] - origin[0]) * 0.86, origin[1] + hUnit * 0.66, origin[2] + (mid[2] - origin[2]) * 0.86]
      drawPointedArch(pL, apex, pR, ribR * 0.78, 5)
      drawSegment(m, apex, keystone, 3, { radius: () => ribR * 0.7, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawLancetGlass(pL, pR, apex, i)
    }
  }

  if (style === 'vault') {
    const plan = ctx.once('plan', r => r.weighted({ cloister: 3, belfry: 3, fanvault: 3, cathedral: 3 }))
    if (plan === 'fanvault') {
      // Dramatic Gothic Chapter-House Umbrella Fan-Vault Tree: massive central clustered stone trunk exploding into 7 soaring concave palm-vault arches!
      const nRibs = rng.int(6, 8)
      const springY = H * 0.44, rimR = H * 0.4 * tipK, rimY = H * 0.76, apexP = [0, H * 0.9, 0]
      drawBeam(m, makeCurve([0, -H * 0.02, 0], [0, springY, 0], 6), {
        radius: t => H * mix(0.11, 0.072, t), sides: ctx.sides(14), section: a => 1 + 0.16 * Math.cos(a * nRibs),
        capStart: false, capEnd: true, swayAt, paint: paintStone,
      })
      drawSegment(m, [0, springY, 0], apexP, 4, { radius: t => H * mix(0.056, 0.032, t), facets: 6, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawSpire([0, H * 0.86, 0], H * 0.24, H * 0.044)
      const rimPts = [], ribCurves = []
      for (let i = 0; i < nRibs; i++) {
        const a = yaw + (i / nRibs) * TAU
        const rOut = [Math.cos(a) * rimR, rimY, Math.sin(a) * rimR]
        rimPts.push(rOut)
        const ribPts = []
        for (let j = 0; j <= 8; j++) {
          const t = j / 8
          ribPts.push([Math.cos(a) * rimR * (t ** 1.45), mix(springY, rimY, Math.sin(t * Math.PI * 0.5) ** 0.78), Math.sin(a) * rimR * (t ** 1.45)])
        }
        ribCurves.push(ribPts)
        drawBeam(m, ribPts, { radius: t => H * mix(0.026, 0.015, t), sides: 6, capStart: true, capEnd: true, swayAt, paint: paintStone })
        drawFlyingButtress(rOut, apexP, H * 0.016)
        drawSpire(rOut, H * 0.14, H * 0.022)
        drawSegment(m, rOut, [rOut[0], rOut[1] - H * 0.1, rOut[2]], 3, { radius: t => H * mix(0.018, 0.005, t), facets: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      }
      for (let i = 0; i < nRibs; i++) {
        const j = (i + 1) % nRibs
        const pL = rimPts[i], pR = rimPts[j], mid = lerp(pL, pR, 0.5)
        const gApex = [mid[0] * 0.94, rimY + H * 0.1, mid[2] * 0.94]
        drawPointedArch(pL, gApex, pR, H * 0.015, 5)
        drawLancetGlass(pL, pR, gApex, i)
        // Curved concave stained-glass fan-vault web hugging the carved stone ribs seamlessly!
        const cL = ribCurves[i], cR = ribCurves[j]
        const gC = i % 2 === 0 ? pal.glow : pal.glow2
        const webCol = mixc(i % 2 === 0 ? pal.disc : pal.throat, gC, 0.25)
        m.at()
        surface(m, 3, 6, (u, v) => {
          const idx = Math.min(8, Math.round(v * 8))
          const q = lerp(cL[idx], cR[idx], u)
          const sag = Math.sin(u * Math.PI) * H * 0.02 * v
          return [q[0], q[1] + sag, q[2]]
        }, {
          glass: true,
          paint: (u, v, p) => {
            const lead = Math.abs(u - 0.5) * 2
            const isLead = smooth(0.86, 1, lead)
            m.root(p, UP, false).bind(swayAt(p[1]), 0).flex(0, v, u)
              .skin(0.84, 0.94, 0.52).ink(mixc(webCol, stoneDark, isLead * 0.85), 0.72 + 0.28 * v)
              .glow(gC, (1 - isLead) * (0.18 + 0.26 * v) * lit)
          },
        })
      }
      addKineticBase(ctx, m, H, H * 0.11, 'buttress', [[0, 0, 0]], swayAt)
    } else if (plan === 'cloister') {
      // Twin-nave vaulted cloister: tall primary cathedral + shorter offset side chapel linked by double leaping flying arches!
      const oA = mul(dirX, -H * 0.14), oB = mul(dirX, H * 0.26)
      drawVaultUnit(oA, H, H * 0.23 * tipK, 5)
      drawVaultUnit(oB, H * 0.64, H * 0.17 * tipK, 4)
      drawFlyingButtress([oB[0], H * 0.46, oB[2]], [oA[0], H * 0.68, oA[2]], H * 0.02)
      drawFlyingButtress([oB[0], H * 0.28, oB[2]], [oA[0], H * 0.44, oA[2]], H * 0.022)
      drawSegment(m, oA, oB, 4, { radius: () => H * 0.032, facets: 6, capStart: true, capEnd: true, swayAt, paint: paintStone })
      addKineticBase(ctx, m, H, H * 0.09, 'buttress', [oA, oB], swayAt)
    } else if (plan === 'belfry') {
      // Ultra-slender towering 2-tier Gothic lantern belfry tower (double-stacked lancet arcades + steep towering needle spire!)
      const rLow = H * 0.22 * tipK, rHi = H * 0.13 * tipK
      const yMid = H * 0.46, yTop = H * 0.78
      drawBeam(m, [[0, -H * 0.02, 0], [0, yMid, 0], [0, yTop, 0]], {
        radius: t => H * mix(0.068, 0.034, t), sides: 8, section: a => 1 + 0.14 * Math.cos(a * 4), capStart: false, capEnd: true, swayAt, paint: paintStone,
      })
      drawSpire([0, yTop - H * 0.02, 0], H * 0.3, H * 0.046)
      const lowP = [], hiP = []
      for (let i = 0; i < 4; i++) {
        const a = yaw + (i / 4) * TAU + Math.PI * 0.25
        const f0 = [Math.cos(a) * rLow, -H * 0.02, Math.sin(a) * rLow]
        const m0 = [Math.cos(a) * rLow * 0.94, yMid, Math.sin(a) * rLow * 0.94]
        const h0 = [Math.cos(a) * rHi, yTop, Math.sin(a) * rHi]
        lowP.push(m0); hiP.push(h0)
        drawSegment(m, f0, m0, 5, { radius: t => H * mix(0.042, 0.024, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
        drawSpire(m0, H * 0.16, H * 0.024)
        drawFlyingButtress(m0, [Math.cos(a) * rHi, yMid + H * 0.14, Math.sin(a) * rHi], H * 0.016)
        drawSegment(m, [Math.cos(a) * rHi, yMid - H * 0.02, Math.sin(a) * rHi], h0, 4, { radius: t => H * mix(0.024, 0.015, t), facets: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
        drawSpire(h0, H * 0.12, H * 0.018)
        drawFlyingButtress(h0, [0, yTop + H * 0.04, 0], H * 0.014)
      }
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        const mLow = lerp(lowP[i], lowP[j], 0.5), aLow = [mLow[0] * 0.92, yMid + H * 0.1, mLow[2] * 0.92]
        drawPointedArch([lowP[i][0], H * 0.12, lowP[i][2]], aLow, [lowP[j][0], H * 0.12, lowP[j][2]], H * 0.016, 5)
        drawLancetGlass([lowP[i][0], H * 0.12, lowP[i][2]], [lowP[j][0], H * 0.12, lowP[j][2]], aLow, i)
        const mHi = lerp(hiP[i], hiP[j], 0.5), aHi = [mHi[0] * 0.92, yTop + H * 0.06, mHi[2] * 0.92]
        drawPointedArch([hiP[i][0], yMid, hiP[i][2]], aHi, [hiP[j][0], yMid, hiP[j][2]], H * 0.013, 5)
        drawLancetGlass([hiP[i][0], yMid, hiP[i][2]], [hiP[j][0], yMid, hiP[j][2]], aHi, i + 1)
      }
      addKineticBase(ctx, m, H, H * 0.085, 'plinth', [[0, 0, 0]], swayAt)
    } else {
      drawVaultUnit([0, 0, 0], H, H * 0.28 * tipK, 6)
      addKineticBase(ctx, m, H, H * 0.09, 'buttress', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'rose') {
    const plan = ctx.once('plan', r => r.weighted({ gable: 3, triptych: 3, stalk: 3, archway: 2 }))
    const nPetals = Math.max(8, Math.min(12, Math.round(ctx.k(10, 8) / 2) * 2))

    if (plan === 'triptych') {
      // Grand central rose window flanked by 2 smaller angled side rose medallions!
      const roseR = H * 0.24 * tipK, roseC = [0, H * 0.64, 0]
      drawBeam(m, [[0, -H * 0.02, 0], [0, roseC[1] - roseR, 0]], { radius: t => H * mix(0.064, 0.036, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawRoseWindow(roseC, dirZ, roseR, nPetals)
      drawSpire([0, roseC[1] + roseR, 0], H * 0.16, H * 0.03)
      for (const sgn of [-1, 1]) {
        const sC = add(mul(dirX, sgn * H * 0.32), [0, H * 0.44, 0])
        const sR = H * 0.15 * tipK
        const sNorm = norm(add(mul(dirZ, 0.82), mul(dirX, sgn * 0.56)))
        drawBeam(m, [add(mul(dirX, sgn * H * 0.2), [0, -H * 0.02, 0]), [sC[0], sC[1] - sR, sC[2]]], { radius: t => H * mix(0.044, 0.024, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
        drawFlyingButtress([sC[0], sC[1] + sR * 0.85, sC[2]], add(roseC, mul(dirX, sgn * roseR * 0.95)), H * 0.018)
        drawRoseWindow(sC, sNorm, sR, 8)
        drawSpire([sC[0], sC[1] + sR, sC[2]], H * 0.12, H * 0.022)
      }
      addKineticBase(ctx, m, H, H * 0.085, 'buttress', [[0, 0, 0]], swayAt)
    } else if (plan === 'stalk') {
      // Gracefully curving organic gothic stone stem crowned by a tilted freestanding stained-glass rose!
      const roseR = H * 0.27 * tipK
      const roseC = add([0, H * 0.64, 0], mul(dirX, H * 0.12))
      const roseNorm = norm(add(mul(dirZ, 0.85), [0, 0.52, 0]))
      const stem = makeCurve([0, -H * 0.02, 0], roseC, 10, mul(dirX, -H * 0.1))
      drawBeam(m, stem, { radius: t => H * mix(0.068, 0.024, t), sides: 10, section: a => 1 + 0.14 * Math.cos(a * 6), capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawRoseWindow(roseC, roseNorm, roseR, nPetals)
      addKineticBase(ctx, m, H, H * 0.085, 'sprawl', [[0, 0, 0]], swayAt)
    } else {
      // 'gable' or 'archway'
      const isArch = plan === 'archway'
      const roseR = H * (isArch ? 0.22 : 0.28) * tipK
      const roseC = [0, H * (isArch ? 0.68 : 0.62), 0]
      const span = roseR * 1.15
      const pL0 = add(mul(dirX, -span * 0.88), [0, -H * 0.02, 0]), pR0 = add(mul(dirX, span * 0.88), [0, -H * 0.02, 0])
      const pL1 = add(mul(dirX, -span), [0, H * (isArch ? 0.64 : 0.56), 0]), pR1 = add(mul(dirX, span), [0, H * (isArch ? 0.64 : 0.56), 0])
      const gableApex = [0, H * 0.99, 0]
      drawBeam(m, [pL0, lerp(pL0, pL1, 0.5), pL1], { radius: t => H * mix(0.048, 0.032, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawBeam(m, [pR0, lerp(pR0, pR1, 0.5), pR1], { radius: t => H * mix(0.048, 0.032, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.22, 0], [0, roseC[1] - roseR, 0]], {
        radius: t => H * mix(0.062, 0.034, t), sides: 8, section: a => 1 + 0.14 * Math.cos(a * 6), capStart: false, capEnd: true, swayAt, paint: paintStone,
      })
      drawPointedArch(pL1, gableApex, pR1, H * 0.026, 7)
      drawSpire(pL1, H * 0.22, H * 0.03); drawSpire(pR1, H * 0.22, H * 0.03); drawSpire(gableApex, H * 0.08, H * 0.02)
      for (const zs of [-1, 1]) drawFlyingButtress(mul(dirZ, zs * H * 0.24), [0, roseC[1] - roseR * 0.92, 0], H * 0.022)
      drawPointedArch(add(mul(dirX, -span * 0.92), [0, H * 0.12, 0]), [0, roseC[1] - roseR * 0.95, 0], add(mul(dirX, span * 0.92), [0, H * 0.12, 0]), H * 0.018, 5)
      drawLancetGlass(add(mul(dirX, -span * 0.9), [0, H * 0.12, 0]), add(mul(dirX, span * 0.9), [0, H * 0.12, 0]), [0, roseC[1] - roseR * 0.95, 0], 1)
      drawRoseWindow(roseC, dirZ, roseR, nPetals)
      drawSegment(m, pL1, add(roseC, mul(dirX, -roseR)), 2, { radius: () => H * 0.02, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawSegment(m, pR1, add(roseC, mul(dirX, roseR)), 2, { radius: () => H * 0.02, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawSegment(m, gableApex, [roseC[0], roseC[1] + roseR, roseC[2]], 2, { radius: () => H * 0.018, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      addKineticBase(ctx, m, H, H * 0.085, 'buttress', [[0, 0, 0]], swayAt)
    }
  } else if (style === 'buttress') {
    const plan = ctx.once('plan', r => r.weighted({ emergent: 3, asymmetric: 3, tripod: 3, grove: 2 }))
    const nPiers = plan === 'tripod' ? 3 : plan === 'asymmetric' ? 5 : 6
    const outerR = H * (plan === 'tripod' ? 0.38 : 0.34) * tipK
    const innerR = H * 0.13 * tipK
    const leanNave = plan === 'asymmetric' ? mul(dirX, H * 0.14) : [0, 0, 0]

    drawBeam(m, makeCurve([0, -H * 0.02, 0], add([0, H * 0.82, 0], leanNave), 9, mul(dirX, plan === 'asymmetric' ? -H * 0.06 : 0)), {
      radius: t => H * mix(0.092, 0.052, t), sides: ctx.sides(12), section: a => 1 + 0.15 * Math.cos(a * nPiers),
      capStart: false, capEnd: true, swayAt, paint: paintStone,
    })
    drawSpire(add([0, H * 0.8, 0], leanNave), H * 0.24, H * 0.06)

    const innerCols = []
    for (let i = 0; i < nPiers; i++) {
      const a = yaw + (i / nPiers) * TAU
      const rStretch = plan === 'asymmetric' ? (1 + 0.35 * clamp(dot([Math.cos(a), 0, Math.sin(a)], dirX))) : 1
      const outFoot = [Math.cos(a) * outerR * rStretch, -H * 0.02, Math.sin(a) * outerR * rStretch]
      const outMid = [Math.cos(a) * outerR * 0.94 * rStretch, H * 0.32, Math.sin(a) * outerR * 0.94 * rStretch]
      const outTop = [Math.cos(a) * outerR * 0.88 * rStretch, H * (plan === 'asymmetric' ? mix(0.46, 0.64, rStretch - 0.8) : 0.56), Math.sin(a) * outerR * 0.88 * rStretch]
      const inLow = add([Math.cos(a) * innerR, H * 0.48, Math.sin(a) * innerR], mul(leanNave, 0.55))
      const inHigh = add([Math.cos(a) * innerR * 0.85, H * 0.72, Math.sin(a) * innerR * 0.85], mul(leanNave, 0.85))
      innerCols.push(inLow)
      drawBeam(m, [outFoot, outMid, outTop], { radius: t => H * mix(0.046, 0.024, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawSpire(outTop, H * 0.17, H * 0.026)
      drawFlyingButtress(outMid, inLow, H * 0.02)
      drawFlyingButtress(outTop, inHigh, H * 0.017)
      drawSegment(m, inLow, inHigh, 3, { radius: () => H * 0.018, facets: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawSegment(m, inHigh, add([0, H * 0.8, 0], leanNave), 2, { radius: () => H * 0.016, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
    }
    for (let i = 0; i < nPiers; i++) {
      const pL = innerCols[i], pR = innerCols[(i + 1) % nPiers], mid = lerp(pL, pR, 0.5)
      const apex = add([mid[0] * 0.92, H * 0.74, mid[2] * 0.92], mul(leanNave, 0.1))
      drawPointedArch(pL, apex, pR, H * 0.014, 5)
      drawLancetGlass(pL, pR, apex, i)
    }
    addKineticBase(ctx, m, H, H * 0.095, plan === 'grove' ? 'sprawl' : 'buttress', [[0, 0, 0]], swayAt)
  } else {
    // 'cathedral': 4 dramatic plans ('choir', 'twinspires', 'acropolis', 'lantern')
    const plan = ctx.once('plan', r => r.weighted({ choir: 3, twinspires: 3, acropolis: 3, lantern: 2 }))

    if (plan === 'twinspires') {
      // Iconic Notre-Dame style twin-tower Gothic cathedral facade with recessed central rose window & central flèche!
      const span = H * 0.22 * tipK
      for (const sgn of [-1, 1]) {
        const base = mul(dirX, sgn * span)
        drawBeam(m, [[base[0], -H * 0.02, base[2]], [base[0], H * 0.42, base[2]], [base[0], H * 0.72, base[2]]], {
          radius: t => H * mix(0.072, 0.048, t), facets: 4, capStart: false, capEnd: true, swayAt, paint: paintStone,
        })
        drawSpire([base[0], H * 0.7, base[2]], H * 0.32, H * 0.05)
        drawFlyingButtress([base[0], H * 0.52, base[2]], [0, H * 0.68, 0], H * 0.018)
      }
      // Central nave shaft + recessed jewel rose window + soaring central flèche!
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.34, 0]], { radius: t => H * mix(0.06, 0.036, t), sides: 8, capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawRoseWindow([0, H * 0.48, 0], dirZ, H * 0.14 * tipK, 8)
      drawSegment(m, add(mul(dirX, -span), [0, H * 0.48, 0]), add(mul(dirX, span), [0, H * 0.48, 0]), 4, { radius: () => H * 0.016, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
      drawPointedArch(add(mul(dirX, -span), [0, H * 0.56, 0]), [0, H * 0.78, 0], add(mul(dirX, span), [0, H * 0.56, 0]), H * 0.02, 6)
      drawSpire([0, H * 0.74, 0], H * 0.26, H * 0.032)
      drawLancetGlass(add(mul(dirX, -span * 0.85), [0, H * 0.08, 0]), add(mul(dirX, span * 0.85), [0, H * 0.08, 0]), [0, H * 0.34, 0], 0)
      addKineticBase(ctx, m, H, H * 0.09, 'buttress', [mul(dirX, -span), mul(dirX, span)], swayAt)
    } else if (plan === 'acropolis') {
      // Asymmetric stepped cluster of 5 unequal spires linked by flying arches!
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.72, 0]], { radius: t => H * mix(0.086, 0.048, t), sides: 10, section: a => 1 + 0.14 * Math.cos(a * 5), capStart: false, capEnd: true, swayAt, paint: paintStone })
      drawSpire([0, H * 0.7, 0], H * 0.34, H * 0.056)
      const count = 4
      const tops = []
      for (let i = 0; i < count; i++) {
        const a = yaw + (i / count) * TAU + rng.range(-0.28, 0.28)
        const rad = H * rng.range(0.18, 0.3) * tipK
        const hT = H * mix(0.38, 0.62, i / (count - 1))
        const cTop = [Math.cos(a) * rad, hT, Math.sin(a) * rad]
        tops.push(cTop)
        drawBeam(m, [[Math.cos(a) * rad, -H * 0.02, Math.sin(a) * rad], cTop], { radius: t => H * mix(0.05, 0.028, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
        drawSpire(cTop, H * rng.range(0.18, 0.28), H * 0.032)
        drawFlyingButtress(cTop, [0, hT + H * 0.12, 0], H * 0.018)
      }
      for (let i = 0; i < count; i++) {
        const pL = tops[i], pR = tops[(i + 1) % count], mid = lerp(pL, pR, 0.5)
        const apex = [mid[0] * 0.94, Math.max(pL[1], pR[1]) + H * 0.1, mid[2] * 0.94]
        drawPointedArch([pL[0], H * 0.2, pL[2]], apex, [pR[0], H * 0.2, pR[2]], H * 0.016, 5)
        drawLancetGlass([pL[0], H * 0.2, pL[2]], [pR[0], H * 0.2, pR[2]], apex, i)
      }
      addKineticBase(ctx, m, H, H * 0.095, 'buttress', [[0, 0, 0]], swayAt)
    } else {
      // 'choir' (4 chapels + roses) or 'lantern' (6-sided open crown cathedral)
      const nChapels = plan === 'lantern' ? 6 : 4
      const chapR = H * (plan === 'lantern' ? 0.28 : 0.23) * tipK
      drawBeam(m, [[0, -H * 0.02, 0], [0, H * 0.42, 0], [0, H * 0.74, 0]], {
        radius: t => H * mix(0.09, 0.052, t), sides: 12, section: a => 1 + 0.14 * Math.cos(a * nChapels),
        capStart: false, capEnd: true, swayAt, paint: paintStone,
      })
      drawSpire([0, H * 0.72, 0], H * 0.32, H * 0.058)
      const chapelTops = []
      for (let i = 0; i < nChapels; i++) {
        const a = yaw + (i / nChapels) * TAU + Math.PI * 0.25
        const cFoot = [Math.cos(a) * chapR, -H * 0.02, Math.sin(a) * chapR]
        const cMid = [Math.cos(a) * chapR, H * 0.34, Math.sin(a) * chapR]
        const cTop = [Math.cos(a) * chapR * 0.95, H * 0.52, Math.sin(a) * chapR * 0.95]
        chapelTops.push(cTop)
        drawBeam(m, [cFoot, cMid, cTop], { radius: t => H * mix(0.052, 0.03, t), facets: 6, capStart: false, capEnd: true, swayAt, paint: paintStone })
        drawSpire(cTop, H * 0.24, H * 0.032)
        drawFlyingButtress(cTop, [0, H * 0.7, 0], H * 0.018)
        drawFlyingButtress(cMid, [0, H * 0.5, 0], H * 0.02)
      }
      for (let i = 0; i < nChapels; i++) {
        const pL = chapelTops[i], pR = chapelTops[(i + 1) % nChapels], mid = lerp(pL, pR, 0.5)
        const normOut = norm([mid[0], 0, mid[2]])
        const gApex = [mid[0] * 0.95, H * 0.66, mid[2] * 0.95]
        drawPointedArch([pL[0], H * 0.22, pL[2]], gApex, [pR[0], H * 0.22, pR[2]], H * 0.017, 5)
        drawLancetGlass([pL[0], H * 0.22, pL[2]], [pR[0], H * 0.22, pR[2]], gApex, i)
        if (plan === 'choir') {
          const roseC = [mid[0] * 0.96, H * 0.48, mid[2] * 0.96]
          drawRoseWindow(roseC, normOut, H * 0.08 * tipK, 6)
          drawSegment(m, [0, H * 0.48, 0], roseC, 2, { radius: () => H * 0.014, sides: 5, capStart: true, capEnd: true, swayAt, paint: paintStone })
        }
      }
      addKineticBase(ctx, m, H, H * 0.095, 'buttress', [[0, 0, 0]], swayAt)
    }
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
