// Parametric Botanical Flower Engine: compiles declarative floral formulas into museum-grade alien flower families.
// Features 8 distinct sculpted bloom archetypes (layered cup/peony/tulip/hibiscus/poppy, true zygomorphic iris/pansy/pea/spur,
// high-res funnel/bell/checkbell/snowdrop/datura, recurved spotted lily, Fibonacci composite daisy/dahlia/mum/marigold,
// King Protea / Torch Ginger bract chalices, Banksia bottle-brush spikes, and Heliconia lobster-claw racemes),
// 4 dramatic architectural growth plans per seed via Grower + limbTube, multi-stage buds + open blooms,
// 5 sculptural non-glowing foliage systems, room() spatial clearance (zero inter-organ clipping or animated tears),
// and morphology-matched ground anchors (zero ROOTS.web).
import { add, clamp, cross, dist, dot, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'
import { limbTube } from '../parts/stems.js'
import { along, around, droop, nodeAt, out, quiet, room, stalkPath, stemTube, UP } from '../parts/orders3.js'

const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]

/** Choose a safe local frame for a curved blade/leaf growing from base along dir, facing roughly up/out. */
function bladeFrame(o, dir, roll = 0) {
  const y = norm(dir)
  let z = sub(UP, mul(y, dot(UP, y)))
  z = Math.hypot(z[0], z[1], z[2]) < 1e-4 ? perp(y) : norm(z)
  if (roll) z = norm(rotate(z, y, roll))
  return { o, y, z, x: cross(y, z) }
}

/** Approximate collision sphere cloud for a curved leaf on frame f of length L and width W. */
function leafSpheres(f, L, W, arch = 0.32, style = '') {
  const pts = []
  if (style === 'palmate') {
    // Palmate lupine leaf has a wide starburst disc of 7 leaflets around its petiole tip!
    const c = add(f.o, add(mul(f.y, L * 0.52), mul(f.z, -0.05 * L)))
    pts.push({ p: c, r: L * 0.46, far: true })
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * TAU
      pts.push({ p: add(c, add(mul(f.x, Math.cos(a) * L * 0.36), mul(f.z, Math.sin(a) * L * 0.36))), r: L * 0.2, far: true })
    }
    return pts
  }
  for (let i = 1; i <= 5; i++) {
    const v = i / 5
    const y = v * L
    const z = -arch * (v ** 1.85) * L
    const p = add(f.o, add(mul(f.y, y), mul(f.z, z)))
    const w = W * 0.52 * Math.sin(Math.PI * clamp(v * 0.92 + 0.04)) ** 0.55
    pts.push({ p, r: Math.max(w * 0.85, L * 0.08), far: i >= 2 })
  }
  return pts
}

/** Approximate collision sphere cloud for a bloom of radius R at frame f. */
function bloomSpheres(f, R, spec) {
  const arch = spec.archetype ?? 'layered'
  const hMul = arch === 'banksia' ? 2.35 : arch === 'bell' ? 1.7 : arch === 'heliconia' ? 2.0 : arch === 'protea' ? 1.48 : arch === 'lily' ? 1.45 : 1.32
  const rMul = arch === 'banksia' ? 0.95 : arch === 'heliconia' ? 0.56 : arch === 'bell' ? 1.18 : arch === 'lily' ? 1.42 : 1.34
  const out = [
    { p: mad(f.o, f.y, R * 0.16), r: R * rMul * 0.85, far: true },
    { p: mad(f.o, f.y, R * hMul * 0.42), r: R * rMul * 0.98, far: true },
    { p: mad(f.o, f.y, R * hMul * 0.78), r: R * rMul * 1.02, far: true },
  ]
  if ((spec.spurs ?? 0) > 0.2) out.push({ p: mad(f.o, f.z, -R * (spec.spurs ?? 0.8) * 0.95), r: R * 0.52, far: true })
  return out
}

// ============================================================================
// 1. GROUND ANCHORS (morphology-matched, ZERO glowing ROOTS.web!)
// ============================================================================
function drawGroundAnchor(ctx, m, sk, H, baseKind) {
  const { rng, pal } = ctx
  const foot = sk.limbs[0]?.nodes[0]?.p ?? [0, 0, 0]
  const rFoot = Math.max(sk.limbs[0]?.nodes[0]?.r ?? H * 0.03, H * 0.025)
  const f0 = [foot[0], 0, foot[2]]
  const from = m.n

  if (baseKind === 'sprawl') {
    quiet(m, 0, () => ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk))
    m.at(frame([f0[0], -H * 0.008, f0[2]], UP), H * 0.09).bind(0, 0)
    turned(m, [0, 0, 0], UP, 1, [[0, 0], [1.1, 0.06], [0.95, 0.28], [0.55, 0.45], [0, 0.5]], {
      sides: ctx.sides(12),
      paint: (v, p) => m.flex(0).skin(0.18, 0.32).ink(ctx.mark(pal.stemAt(0.05 + v * 0.18), m.world(p ?? [0, 0, 0]), v), 0.45 + 0.35 * v).glow(),
    })
    m.at()
  } else if (baseKind === 'buttress') {
    quiet(m, 0, () => ROOTS.buttress(ctx.fork('roots'), m.at().flex(0).glow(), sk))
    m.at(frame([f0[0], -H * 0.006, f0[2]], UP), Math.max(rFoot * 2.1, H * 0.065)).bind(0, 0)
    turned(m, [0, 0, 0], UP, 1, [[0, 0], [1.15, 0.08], [0.9, 0.38], [0.45, 0.65], [0, 0.72]], {
      sides: ctx.sides(12),
      paint: v => m.flex(0).skin(0.18, 0.3).ink(pal.stemAt(0.06 + v * 0.22), 0.45 + 0.4 * v).glow(),
    })
    m.at()
  } else if (baseKind === 'corm') {
    const bR = clamp(rFoot * 2.3, H * 0.044, H * 0.1)
    m.at(frame([f0[0], -H * 0.012, f0[2]], UP), bR).bind(0, 0)
    surface(m, ctx.k(18, 10), ctx.k(10, 6), (u, v) => {
      const a = u * TAU
      const rad = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.75 * (1.05 - 0.18 * v) * (1 + 0.07 * Math.cos(a * 7 + v * 2))
      return [Math.cos(a) * rad, v * 1.1, Math.sin(a) * rad]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const rib = Math.abs(Math.cos(u * TAU * 3.5)) ** 4
        const col = mixc(pal.base, pal.stemAt(0.32), 0.35 + v * 0.45 + rib * 0.2)
        m.flex(0).skin(0.22, 0.38).ink(ctx.mark(col, m.world(p), v), 0.42 + 0.48 * smooth(0, 0.6, v)).glow()
      },
    })
    const toes = ctx.count(7) + 4
    for (let i = 0; i < toes; i++) {
      const a = i / toes * TAU + rng.range(-0.2, 0.2), L = rng.range(1.1, 1.9)
      const pts = [[Math.cos(a) * 0.65, 0.2, Math.sin(a) * 0.65], [Math.cos(a) * (0.85 + L * 0.45), 0.14, Math.sin(a) * (0.85 + L * 0.45)], [Math.cos(a) * (0.85 + L), 0.01, Math.sin(a) * (0.85 + L)]]
      tube(m, pts, { sides: 4, cap: 'point', radius: t => mix(0.13, 0.02, t), paint: t => m.flex(0).skin(0.18, 0.3).ink(pal.stemAt(0.05 + t * 0.2), 0.45 + 0.35 * (1 - t)).glow() })
    }
    m.at()
  } else {
    const mR = clamp(H * 0.09, 0.04, 0.17)
    m.at(frame([f0[0], -H * 0.008, f0[2]], UP), mR).bind(0, 0)
    surface(m, ctx.k(16, 8), ctx.k(8, 5), (u, v) => {
      const a = u * TAU
      const rad = Math.sin(Math.PI * clamp(v * 0.95 + 0.03)) ** 0.55 * (1.15 - v * 0.35) * (1 + 0.12 * Math.sin(a * 5 + v * 3))
      return [Math.cos(a) * rad, v * 0.48, Math.sin(a) * rad]
    }, {
      loop: true,
      paint: (u, v, p) => m.flex(0).skin(0.2, 0.3).ink(ctx.mark(mixc(pal.base, pal.leafAt(0.12), 0.45 + v * 0.35), m.world(p), v), 0.42 + 0.45 * v).glow(),
    })
    const toes = ctx.count(6) + 3
    for (let i = 0; i < toes; i++) {
      const a = i * GOLDEN + rng.range(-0.2, 0.2), L = rng.range(0.9, 1.7)
      const pts = [[Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72], [Math.cos(a) * (0.8 + L * 0.5), 0.1, Math.sin(a) * (0.8 + L * 0.5)], [Math.cos(a) * (0.8 + L), 0.01, Math.sin(a) * (0.8 + L)]]
      tube(m, pts, { sides: 4, cap: 'point', radius: t => mix(0.11, 0.02, t), paint: t => m.flex(0).skin(0.18, 0.3).ink(pal.stemAt(0.05 + t * 0.18), 0.45 + 0.3 * (1 - t)).glow() })
    }
    m.at()
  }
  if (m.n > from) m.markRoot(from, f0, false)
}

// ============================================================================
// 2. HIGH-CRAFT BOTANICAL FOLIAGE (ZERO glow, sculpted midribs/veins/serrations)
// ============================================================================
function drawSingleLeaf(ctx, m, f, L, W, style, flex, ph, rng, arch = 0.32) {
  const { pal } = ctx
  const twist = rng.range(-0.28, 0.28)
  const seed = rng.range(0, 50)
  const from = m.n
  m.at(f, L).bind(flex, ph)

  if (style === 'palmate') {
    const petL = 0.46
    tube(m, [[0, -0.02, 0], [0, petL * 0.55, -0.02], [0, petL, -0.05]], {
      sides: 4, cap: 'round', radius: t => mix(0.024, 0.014, t),
      paint: t => m.flex(0.08, t * 0.4, ph).skin(0.32, 0.42).ink(pal.leafAt(0.08 + t * 0.18), 0.55 + 0.35 * t).glow(),
    })
    const nL = 7, nu = 3, nv = ctx.k(6, 4)
    for (let j = 0; j < nL; j++) {
      const a = (j / nL) * TAU + 0.2, lLen = 0.48 * (0.85 + 0.25 * Math.cos(a)), lW = 0.12
      const ox = Math.cos(a), oz = Math.sin(a)
      surface(m, nu, nv, (u, v) => {
        const s = (u - 0.5) * 2
        const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.03)) ** 0.72
        const r = v * lLen, droopY = -v * v * 0.14 + Math.abs(s) * 0.025
        return [ox * r - oz * s * lW * 0.5 * env, petL + droopY + r * 0.22, -0.05 + oz * r + ox * s * lW * 0.5 * env]
      }, {
        thin: true,
        paint: (u, v, p) => {
          const mid = 1 - smooth(0, 0.28, Math.abs(u - 0.5) * 2)
          const col = mixc(pal.leafAt(0.1 + v * 0.26), pal.leafAt(0.42), mid * 0.45)
          m.flex(0.12, 0.4 + v * 0.6, ph + j * 0.04).skin(0.45, 0.45).ink(ctx.mark(col, m.world(p), 0.55), 0.5 + 0.48 * v).glow()
        },
      })
    }
    m.at()
    if (m.n > from) m.markRole(from, ROLE.LEAF)
    return
  }

  const hasPetiole = style === 'heart' || style === 'lobed' || style === 'glossy' || style === 'serrated' || style === 'fern' || style === 'rosette' || style === 'paddle'
  const y0 = hasPetiole ? (style === 'paddle' ? 0.14 : style === 'heart' ? 0.2 : 0.13) : 0.0
  if (hasPetiole) {
    tube(m, [[0, -0.02, 0], [0, y0 * 0.55, 0.008], [0, y0 + 0.04, 0.012]], {
      sides: 4, cap: 'none', radius: t => mix(0.026, 0.015, t),
      paint: t => m.flex(0.08, t * 0.2, ph).skin(0.3, 0.45).ink(pal.leafAt(0.08 + t * 0.15), 0.52 + 0.35 * t).glow(),
    })
  }

  const nu = ctx.k(style === 'sword' || style === 'lance' ? 5 : 8, 4)
  const nv = ctx.k(style === 'banksia' || style === 'fern' ? 14 : 10, 5)
  const wRat = W / L

  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    let env = 1
    if (style === 'sword') env = (0.32 + 0.68 * Math.sin(Math.PI * clamp(v * 0.88 + 0.08)) ** 0.55) * (1 - v ** 2.4)
    else if (style === 'lance') env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.72 * (1 - 0.25 * v)
    else if (style === 'paddle') {
      const split = 1 - 0.28 * Math.exp(-((v - 0.42) ** 2) * 260) - 0.22 * Math.exp(-((v - 0.73) ** 2) * 320)
      env = Math.sin(Math.PI * clamp(v * 0.94 + 0.04)) ** 0.46 * split
    } else if (style === 'heart') env = (Math.sin(Math.PI * clamp(v * 0.97 + 0.02)) ** 0.42 + 0.45 * Math.exp(-((v - 0.16) ** 2) * 32)) * (1 - v * 0.22)
    else if (style === 'fern') env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.6 * (0.22 + 0.78 * Math.abs(Math.sin(v * Math.PI * 8.5)) ** 0.65)
    else if (style === 'banksia') env = Math.sin(Math.PI * clamp(v * 0.94 + 0.04)) ** 0.45 * (0.52 + 0.48 * Math.abs(Math.sin(v * Math.PI * 11)) ** 0.5)
    else if (style === 'lobed') env = Math.sin(Math.PI * clamp(v * 0.95 + 0.03)) ** 0.5 * (0.58 + 0.42 * Math.abs(Math.sin(v * Math.PI * 3.5)) ** 0.6)
    else if (style === 'serrated') env = Math.sin(Math.PI * clamp(v * 0.95 + 0.03)) ** 0.52 * (0.82 + 0.18 * Math.abs(Math.sin(v * Math.PI * 9)))
    else env = Math.sin(Math.PI * clamp(v * 0.95 + 0.03)) ** 0.52

    const halfW = wRat * 0.5 * env
    const xRaw = s * halfW
    const yDip = style === 'heart' ? -0.14 * Math.exp(-((v - 0.06) ** 2) * 50) * (1 - ax * ax) : 0
    const yBlade = y0 + v * (1 - y0) + yDip
    const vChannel = (style === 'sword' || style === 'paddle' || style === 'glossy' ? 0.26 : 0.16) * (ax ** 1.35) * wRat * (1 - v * 0.45)
    const archZ = -arch * (v ** 1.85) + 0.035 * Math.sin(v * Math.PI)
    const undul = (style === 'serrated' || style === 'lobed' ? 0.022 : 0.01) * Math.sin(v * 14 + seed) * ax * v
    const zRaw = archZ + vChannel + undul
    const tw = twist * v * v, ct = Math.cos(tw), st = Math.sin(tw)
    return [xRaw * ct - zRaw * st, yBlade, xRaw * st + zRaw * ct]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const midrib = 1 - smooth(0, 0.14, ax)
      const veins = Math.abs(Math.sin((v * (style === 'paddle' ? 14 : 8) - ax * 1.1) * Math.PI)) ** 10 * (1 - ax * 0.4)
      const stria = style === 'sword' ? Math.abs(Math.sin(ax * Math.PI * 6)) ** 8 * 0.22 : 0
      const baseTone = style === 'glossy' || style === 'leathery' ? 0.06 : 0.11
      let col = pal.leafAt(clamp(baseTone + v * 0.28 + ax * 0.08))
      col = mixc(col, pal.leafAt(0.46), midrib * 0.42 + veins * 0.24 + stria)
      const mottle = fbm(p[0] * 7 + seed, p[1] * 7, p[2] * 7, 2) * 0.18
      col = scaleC(col, clamp(0.86 + mottle, 0.55, 1.15))
      const wp = m.world(p)
      const ao = clamp((0.42 + 0.58 * smooth(0, 0.42, v)) * (0.85 + 0.15 * ax) * ctx.ground(wp), 0.25, 1)
      const gloss = style === 'glossy' || style === 'paddle' ? 0.72 : style === 'leathery' ? 0.58 : 0.45
      m.flex(0.13, v, ph).skin(0.42, gloss, 0.04).ink(ctx.mark(col, wp, 0.45), ao).glow()
    },
  })
  m.at()
  if (m.n > from) m.markRole(from, ROLE.LEAF)
}

/** Place basal foliage cleanly around the base using `space` room() clearance so zero leaves slice through stems, blooms, or each other! */
function drawBasalFoliage(ctx, m, base, H, style, nBase, space, minR = H * 0.055, maxLenMul = 1) {
  const { rng } = ctx
  const n = Math.max(5, Math.min(18, ctx.count(nBase) + 5))
  const a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const q = i / Math.max(1, n - 1)
    let baseTilt, L0, wRat, arch
    if (style === 'sword') {
      baseTilt = mix(0.42, 0.96, q)
      L0 = H * mix(0.52, 0.32, q * 0.6) * maxLenMul * rng.range(0.84, 1.12)
      wRat = rng.range(0.12, 0.19); arch = rng.range(0.32, 0.56)
    } else if (style === 'paddle') {
      baseTilt = mix(0.52, 1.06, q)
      L0 = H * mix(0.52, 0.34, q * 0.5) * maxLenMul * rng.range(0.84, 1.12)
      wRat = rng.range(0.32, 0.44); arch = rng.range(0.36, 0.58)
    } else if (style === 'heart') {
      baseTilt = mix(0.62, 1.24, q)
      L0 = H * mix(0.34, 0.24, q * 0.4) * maxLenMul * rng.range(0.84, 1.14)
      wRat = rng.range(0.66, 0.84); arch = rng.range(0.28, 0.48)
    } else if (style === 'palmate') {
      baseTilt = mix(0.56, 1.12, q)
      L0 = H * rng.range(0.3, 0.42) * maxLenMul
      wRat = 0.58; arch = 0.25
    } else if (style === 'fern') {
      baseTilt = mix(0.54, 1.18, q)
      L0 = H * rng.range(0.34, 0.48) * maxLenMul
      wRat = rng.range(0.32, 0.44); arch = rng.range(0.28, 0.46)
    } else if (style === 'banksia') {
      baseTilt = mix(0.55, 1.14, q)
      L0 = H * rng.range(0.3, 0.42) * maxLenMul
      wRat = rng.range(0.22, 0.3); arch = rng.range(0.24, 0.4)
    } else {
      baseTilt = mix(0.6, 1.22, q)
      L0 = H * mix(0.38, 0.25, q * 0.5) * maxLenMul * rng.range(0.82, 1.14)
      wRat = rng.range(0.46, 0.64); arch = rng.range(0.26, 0.46)
    }
    const rOff = minR + H * mix(0.0, 0.038, q)
    let placed = false
    for (const sc of [1, 0.8, 0.64]) {
      for (const da of [0, 0.35, -0.35, 0.72, -0.72, 1.2, -1.2]) {
        const a = a0 + i * GOLDEN + da
        const tilt = clamp(baseTilt + (sc < 1 ? 0.14 : 0), 0.36, 1.38)
        const dir = out(a, tilt)
        const origin = add(base, [Math.cos(a) * rOff, 0.002 * H, Math.sin(a) * rOff])
        const lf = bladeFrame(origin, dir, rng.range(-0.18, 0.18))
        const L = L0 * sc, W = L * wRat
        const cloud = leafSpheres(lf, L, W, arch, style)
        if (!space.fits(cloud)) continue
        space.add(cloud)
        drawSingleLeaf(ctx, m, lf, L, W, style, 0, i * 0.09, rng, arch)
        placed = true
        break
      }
      if (placed) break
    }
  }
}

/** Place cauline (stem) leaves cleanly with `space` clearance so zero stem leaves intersect blooms or other leaves! */
function drawStemLeaves(ctx, m, limb, H, style, density, space) {
  const { rng } = ctx
  const lenL = limb.nodes.at(-1).len - limb.nodes[0].len
  if (lenL < H * 0.18) return
  const gap = clamp(H * 0.16 / density, H * 0.11, H * 0.32)
  const aBase = rng.range(0, TAU)
  along(limb, 0.22, 0.76, gap, (q, i, n) => {
    const k = i / Math.max(1, n)
    const L0 = H * mix(0.22, 0.11, k) * rng.range(0.86, 1.12)
    const wRat = style === 'sword' || style === 'lance' ? 0.22 : style === 'heart' ? 0.72 : style === 'fern' ? 0.36 : 0.48
    const arch = rng.range(0.24, 0.42)
    for (const sc of [1, 0.76]) {
      for (const turn of [0, 0.6, -0.6, 1.3, -1.3, 2.2]) {
        const a = aBase + i * GOLDEN * 1.4 + turn
        const side = around(q.dir, a)
        const dir = norm(add(mul(side, 0.9), mul(q.dir, 0.42)))
        const pStart = mad(q.p, side, q.r * 0.88)
        const lf = bladeFrame(pStart, dir, rng.range(-0.15, 0.15))
        const L = L0 * sc, W = L * wRat
        const cloud = leafSpheres(lf, L, W, arch, style)
        if (!space.fits(cloud, limb)) continue
        space.add(cloud)
        drawSingleLeaf(ctx, m, lf, L, W, style, q.flex, q.phase + i * 0.07, rng, arch)
        return
      }
    }
  })
}

// ============================================================================
// 3. SHARED FLOWER ANATOMY PRIMITIVES (all drawn inside ONE m.at(f, R)!)
// ============================================================================

/** Closed fleshy receptacle & calyx sepals, ZERO glow, rich organic shading. */
function drawReceptacleAndCalyx(ctx, m, { rBase = 0.11, rTop = 0.22, h = 0.22, sepals = 5, sepLen = 0.45, sepFlare = 0.55, sepWidth = 0.16, open = 1, ph = 0, lod = 1 } = {}) {
  const { pal } = ctx
  turned(m, [0, -0.02, 0], UP, 1, [
    [0, 0], [rBase * 0.35, 0.02], [rBase, 0.05], [rTop * 1.06, h * 0.55], [rTop * 0.92, h + 0.02], [rTop * 0.45, h + 0.06], [0, h + 0.08],
  ], {
    sides: ctx.sides(Math.max(6, Math.round(10 * lod))),
    paint: v => m.flex(0.03, 0, ph).skin(0.32, 0.42).ink(pal.leafAt(0.08 + v * 0.22), 0.48 + 0.42 * v).glow(),
  })
  if (sepals <= 0) return
  const nu = 2, nv = Math.max(3, ctx.k(Math.round(5 * lod), 3))
  const flare = mix(0.22, sepFlare, smooth(0, 1, open))
  for (let i = 0; i < sepals; i++) {
    const a = (i + 0.5) / sepals * TAU, ca = Math.cos(a), sa = Math.sin(a)
    surface(m, nu, nv, (u, v) => {
      const s = (u - 0.5) * 2
      const env = Math.sin(Math.PI * clamp(v * 0.85 + 0.12)) ** 0.7 * (1 - v * 0.55)
      const rad = mix(rTop * 0.72, rTop * 0.75 + sepLen * flare, v ** 1.15)
      const y = h * 0.55 + sepLen * v * (1 - flare * 0.45) - flare * v * v * sepLen * 0.28
      const w = sepWidth * env
      return [ca * rad - sa * s * w, y, sa * rad + ca * s * w]
    }, {
      thin: true,
      paint: (u, v, p) => m.flex(0.07, v * 0.5, ph + i * 0.05).skin(0.36, 0.42).ink(ctx.mark(pal.leafAt(0.12 + v * 0.28), m.world(p), 0.4), 0.48 + 0.5 * v).glow(),
    })
  }
}

/**
 * Draw ONE sculpted botanical petal directly in the current flower frame m.at(f, R)!
 * Every vertex shares the flower's exact pivot f.o & axis f.y (ZERO internal tears!).
 */
function drawPetalInFrame(ctx, m, {
  a = 0, r0 = 0.06, y0 = 0.12, tilt = 0.8, len = 1.0, width = 0.55,
  cup = 0.35, curl = 0.2, sCurve = 0, ruffle = 0, crinkle = 0,
  pointed = 0.5, notch = 0, twist = 0, quill = 0, keel = 0.06,
  nu = 6, nv = 8, ph = 0, flexAmp = 0.14,
  colorFn, glowFn, gloss = 0.48, soft = 0.64, pearl = 0.08, seed = 0,
}) {
  const st = Math.sin(tilt), ct = Math.cos(tilt), ca = Math.cos(a), sa = Math.sin(a)
  const py = [ca * st, ct, sa * st]
  const px = [-sa, 0, ca]
  const pz = cross(px, py)
  const ox = ca * r0, oz = sa * r0

  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    const baseClaw = mix(0.16, 1.0, smooth(0, 0.22, v))
    const tipShape = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** pointed
    const notchCut = notch > 0 ? (1 - notch * (1 - ax * ax) * smooth(0.75, 1, v)) : 1
    const w = width * 0.5 * baseClaw * tipShape * notchCut

    let xLocal, zCup
    if (quill > 0.01) {
      const ang = s * Math.PI * clamp(quill, 0.2, 0.92)
      const rad = Math.max(0.015, w * 0.55)
      xLocal = Math.sin(ang) * rad
      zCup = (1 - Math.cos(ang)) * rad * 0.85
    } else {
      xLocal = s * w
      zCup = (1 - s * s) * (-cup * 0.26 * Math.sin(Math.PI * v)) + keel * (1 - smooth(0, 0.35, ax)) * Math.sin(Math.PI * v)
    }

    const yAlong = v * len * notchCut
    const bendZ = -curl * (v ** 2.1) * len * 0.46 + sCurve * Math.sin(v * Math.PI * 1.4) * len * 0.18
    const ruf = ruffle > 0 ? (Math.sin(u * Math.PI * 5 + seed) * 0.65 + Math.sin(u * Math.PI * 9 - seed * 1.3) * 0.35) * ruffle * 0.14 * len * (v ** 1.35) * (0.35 + 0.65 * ax) : 0
    const crk = crinkle > 0 ? Math.sin(u * Math.PI * 7 + v * 11 + seed) * crinkle * 0.045 * len * v : 0

    let lx = xLocal, lz = zCup + bendZ + ruf + crk
    if (twist) {
      const tw = twist * v * 0.75, ctw = Math.cos(tw), stw = Math.sin(tw)
      const nx = lx * ctw - lz * stw, nz = lx * stw + lz * ctw
      lx = nx; lz = nz
    }
    return [
      ox + px[0] * lx + py[0] * yAlong + pz[0] * lz,
      y0 + px[1] * lx + py[1] * yAlong + pz[1] * lz,
      oz + px[2] * lx + py[2] * yAlong + pz[2] * lz,
    ]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const wp = m.world(p)
      const [col, ao] = colorFn(u, v, p, wp)
      const g = glowFn ? glowFn(u, v, p) : null
      m.flex(flexAmp, v, ph).skin(soft, gloss, pearl).ink(ctx.mark(col, wp, 0.72), ao)
      g && g[1] > 0.005 ? m.glow(g[0], g[1]) : m.glow()
    },
  })
}

/** Draw luminous stamens + anthers inside the current flower frame m.at(f, R). */
function drawStamensInFrame(ctx, m, { count = 6, len = 0.65, spread = 0.24, y0 = 0.12, curlOut = 0.25, ph = 0, darkFil = false, tAnther = false, antherScale = 1, lod = 1 } = {}) {
  const { pal, lit } = ctx
  const n = Math.max(3, Math.round(count * clamp(lod, 0.5, 1)))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.35, ca = Math.cos(a), sa = Math.sin(a)
    const L = len * (0.86 + 0.24 * ((i * 7) % 3) / 2)
    const rMid = spread * 0.52, rTip = spread * (0.95 + curlOut * 0.55)
    const p0 = [ca * 0.04, y0, sa * 0.04]
    const p1 = [ca * rMid, y0 + L * 0.54, sa * rMid]
    const p2 = [ca * rTip, y0 + L * (0.95 - curlOut * 0.12), sa * rTip]
    const p3 = [ca * (rTip + curlOut * 0.14), y0 + L * (1.02 + curlOut * 0.12), sa * (rTip + curlOut * 0.14)]
    const filCol = darkFil ? mixc(pal.base, pal.throat, 0.35) : pal.threadAt(0.45)
    tube(m, [p0, p1, p2, p3], {
      sides: 3, cap: 'round', radius: t => mix(0.024, 0.014, t),
      paint: t => {
        m.flex(0.12, t, ph + i * 0.04).skin(0.55, 0.6).ink(mixc(filCol, pal.tip, t * (darkFil ? 0.2 : 0.65)), 0.55 + 0.45 * t)
        t > 0.65 ? m.glow(pal.glow, (t - 0.65) * 0.75 * lit) : m.glow()
      },
    })
    const aR = 0.056 * antherScale
    if (tAnther) {
      const tx = -sa, tz = ca
      const bar = [[p3[0] - tx * aR * 1.4, p3[1], p3[2] - tz * aR * 1.4], p3, [p3[0] + tx * aR * 1.4, p3[1], p3[2] + tz * aR * 1.4]]
      tube(m, bar, {
        sides: 5, cap: 'round', radius: t => aR * 0.52 * (0.65 + 0.45 * Math.sin(Math.PI * t)),
        paint: () => m.flex(0.12, 1, ph + i * 0.04).skin(0.65, 0.8).ink(pal.tip, 0.92).glow(pal.glow2, 0.82 * lit),
      })
    } else {
      turned(m, p3, norm(sub(p3, p2)), aR, PROFILES.drop, {
        sides: 5,
        paint: v => m.flex(0.12, 1, ph + i * 0.04).skin(0.7, 0.85).ink(mixc(pal.rim, pal.tip, v), 0.85 + 0.15 * v).glow(pal.glow2, (0.62 + 0.28 * v) * lit),
      })
    }
  }
}

// ============================================================================
// 4. EIGHT DISTINCT SCULPTED BOTANICAL BLOOM ARCHETYPES
// ============================================================================

/** ARCHETYPE 1: Layered Cup / Peony / Ranunculus / Camellia / Magnolia / Tulip / Poppy / Hibiscus / Plumeria / Bougainvillea / Gardenia */
function drawLayeredBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const mode = spec.mode ?? 'peony'
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 80)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  drawReceptacleAndCalyx(ctx, m, {
    rBase: 0.1, rTop: mode === 'tulip' || mode === 'magnolia' ? 0.16 : 0.22,
    h: 0.18, sepals: mode === 'tulip' ? 0 : mode === 'poppy' ? 2 : mode === 'bougainvillea' ? 3 : 5,
    sepLen: mode === 'peony' || mode === 'ranunculus' ? 0.48 : 0.38,
    sepFlare: mode === 'poppy' ? 1.15 : 0.68, open: op, ph, lod,
  })

  if (mode === 'bougainvillea') {
    const nu = ctx.k(Math.round(7 * lod), 4), nv = ctx.k(Math.round(8 * lod), 4)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + seed * 0.1
      drawPetalInFrame(ctx, m, {
        a, r0: 0.06, y0: 0.12, tilt: mix(0.28, 0.88, op), len: 1.18, width: 0.92,
        cup: 0.22, curl: 0.12, ruffle: 0.45, crinkle: 0.65, pointed: 0.58, keel: 0.08,
        nu, nv, ph: ph + i * 0.08, seed: seed + i * 3, soft: 0.78, gloss: 0.42,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const vein = Math.abs(Math.sin((v * 7 - ax * 1.4) * Math.PI)) ** 12
          const mid = 1 - smooth(0, 0.1, ax)
          let col = mixc(pal.backAt(0.28 + v * 0.42), pal.discAt(0.45 + v * 0.45), 0.55 + 0.35 * v)
          col = mixc(col, pal.throat, (vein * 0.35 + mid * 0.25) * (1 - v * 0.4))
          return [col, 0.45 + 0.55 * smooth(0, 0.38, v)]
        },
        glowFn: (u, v) => [pal.glow, (smooth(0.7, 1, v) * 0.12) * op * lit],
      })
    }
    if (op > 0.25) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.5, cx = Math.cos(a) * 0.1, cz = Math.sin(a) * 0.1
        tube(m, [[cx * 0.4, 0.1, cz * 0.4], [cx, 0.42, cz], [cx * 1.25, 0.68, cz * 1.25]], {
          sides: 5, cap: 'round', radius: t => mix(0.045, 0.08, t ** 2),
          paint: t => m.flex(0.08, t, ph).skin(0.65, 0.6).ink(mixc(pal.leafAt(0.25), pal.tip, t), 0.6 + 0.4 * t).glow(pal.glow2, smooth(0.55, 1, t) * 0.82 * lit),
        })
      }
    }
    m.at(); if (m.n > from) m.markRole(from, ROLE.FLOWER); return
  }

  let whorls = spec.whorls ?? 2, petals = spec.petals ?? 6
  let baseCup = spec.cup ?? 0.6, baseRuffle = spec.ruffle ?? 0.25
  if (mode === 'tulip') { whorls = 2; petals = 3; baseCup = 0.92; baseRuffle = 0.06 }
  else if (mode === 'peony') { whorls = Math.min(4, Math.max(3, Math.round(4 * lod))); petals = 9; baseCup = 0.74; baseRuffle = 0.85 }
  else if (mode === 'ranunculus') { whorls = Math.min(5, Math.max(3, Math.round(5 * lod))); petals = 9; baseCup = 0.92; baseRuffle = 0.35 }
  else if (mode === 'camellia') { whorls = Math.min(4, Math.max(3, Math.round(4 * lod))); petals = 7; baseCup = 0.55; baseRuffle = 0.1 }
  else if (mode === 'gardenia') { whorls = Math.min(4, Math.max(3, Math.round(4 * lod))); petals = 6; baseCup = 0.48; baseRuffle = 0.12 }
  else if (mode === 'magnolia') { whorls = 2; petals = 5; baseCup = 0.78; baseRuffle = 0.08 }
  else if (mode === 'hibiscus') { whorls = 1; petals = 5; baseCup = 0.26; baseRuffle = 0.55 }
  else if (mode === 'poppy') { whorls = 2; petals = 3; baseCup = 0.62; baseRuffle = 0.88 }
  else if (mode === 'plumeria') { whorls = 1; petals = 5; baseCup = 0.22; baseRuffle = 0.05 }

  const nu = ctx.k(Math.round((whorls > 2 ? 5 : 7) * lod), 3)
  const nv = ctx.k(Math.round((whorls > 2 ? 7 : 9) * lod), 4)

  for (let w = 0; w < whorls; w++) {
    const q = whorls === 1 ? 0.5 : w / (whorls - 1)
    const cnt = Math.max(3, Math.round(petals * mix(1.0, mode === 'ranunculus' ? 0.72 : 0.86, q)))
    const wLen = mix(1.14, mode === 'ranunculus' || mode === 'peony' ? 0.54 : 0.86, q) * (mode === 'tulip' ? 1.32 : 1.0)
    const wWid = (spec.petalWidth ?? 0.74) * mix(1.12, 0.72, q) * (mode === 'tulip' ? 0.98 : mode === 'poppy' ? 1.34 : mode === 'hibiscus' ? 1.2 : 1.0)
    const openTilt = mode === 'tulip' ? mix(0.56, 0.34, q) : mix(1.24 - baseCup * 0.66, 0.26 + (1 - baseCup) * 0.28, q)
    const budTilt = mix(0.24, 0.09, q)
    const tilt = clamp(mix(budTilt, openTilt, op), 0.08, 1.42)
    const curl = mode === 'tulip' ? mix(-0.46, -0.32, op)
      : mode === 'ranunculus' ? mix(-0.48, -0.35 - q * 0.32, op)
        : mode === 'peony' ? mix(-0.35, mix(0.26, -0.46, q), op)
          : mode === 'hibiscus' ? mix(0.05, 0.38, op)
            : mode === 'plumeria' ? 0.14
              : mix(-0.28, mix(0.18, -0.24, q), op)
    const twist = mode === 'plumeria' ? 0.68 : mode === 'gardenia' ? 0.52 : mode === 'camellia' ? 0.18 : 0
    const crinkle = mode === 'poppy' ? 0.95 : mode === 'hibiscus' ? 0.45 : mode === 'peony' ? 0.35 : 0

    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + w * (Math.PI / cnt + (mode === 'gardenia' || mode === 'camellia' ? 0.35 : 0))
      const rOff = mix(0.12, 0.04, q)
      const yOff = 0.12 + q * 0.07
      drawPetalInFrame(ctx, m, {
        a, r0: rOff, y0: yOff, tilt: tilt + (i % 2 ? 0.03 : -0.03),
        len: wLen, width: wWid,
        cup: mix(baseCup * 0.78, baseCup * 1.15, q),
        curl, ruffle: baseRuffle * (0.65 + 0.55 * q) * op, crinkle,
        pointed: mode === 'tulip' ? 0.64 : mode === 'magnolia' ? 0.58 : 0.42,
        notch: mode === 'camellia' ? 0.12 : 0,
        twist, keel: mode === 'magnolia' || mode === 'tulip' ? 0.1 : 0.05,
        nu, nv, ph: ph + i * 0.03 + w * 0.07, seed: seed + i * 2.1 + w * 5.3,
        gloss: mode === 'camellia' || mode === 'magnolia' || mode === 'tulip' || mode === 'plumeria' ? 0.68 : 0.42,
        soft: mode === 'poppy' ? 0.8 : 0.62,
        colorFn: (u, v, p) => {
          const ax = Math.abs(u - 0.5) * 2
          const [f1] = cells(p[0] * 6 + seed, p[1] * 6, p[2] * 6)
          const mottle = smooth(0.45, 0.15, f1) * 0.18
          const vein = Math.abs(Math.sin(ax * Math.PI * (mode === 'hibiscus' ? 6 : 4))) ** 8 * (1 - v * 0.35)
          let col = pal.discAt(clamp(0.18 + q * 0.18 + v * 0.62))
          const throat = 1 - smooth(0.05, mode === 'hibiscus' || mode === 'poppy' ? 0.38 : 0.28, v)
          if (mode === 'poppy') {
            const blotch = smooth(0.36, 0.14, v) * smooth(0.75, 0.25, ax)
            col = mixc(col, [0.03, 0.02, 0.04], blotch * 0.92)
          } else if (mode === 'hibiscus') {
            col = mixc(col, mixc(pal.base, pal.throat, 0.4), throat * 0.82)
            col = mixc(col, pal.throat, vein * 0.32)
          } else if (mode === 'plumeria') {
            col = mixc(col, pal.tip, throat * 0.88)
          } else if (mode === 'tulip') {
            const flame = (1 - smooth(0, 0.42, ax)) * smooth(0.85, 0.1, v)
            col = mixc(col, pal.backAt(0.18), flame * 0.5)
          } else {
            col = mixc(col, pal.throat, throat * 0.65)
            col = mixc(col, pal.backAt(0.25 + v * 0.5), mottle + (1 - q) * 0.18)
          }
          col = mixc(col, pal.rim, smooth(0.72, 1, ax) * v * 0.28)
          const ao = clamp((0.36 + 0.64 * smooth(0, 0.48, v)) * (0.76 + 0.24 * (1 - q * 0.55)), 0.28, 1)
          return [col, ao]
        },
        glowFn: (u, v) => {
          if (mode === 'plumeria') return [pal.glow2, smooth(0.36, 0, v) * 0.52 * op * lit]
          const edge = smooth(0.82, 1, Math.abs(u - 0.5) * 2)
          return [w === whorls - 1 ? pal.glow2 : pal.glow, (smooth(0.75, 1, v) * 0.12 + edge * 0.06) * op * lit]
        },
      })
    }
  }

  if (op > 0.32) {
    if (mode === 'hibiscus') {
      const colL = 1.48 * op
      tube(m, [[0, 0.18, 0], [0.015, colL * 0.3, 0.01], [0.035, colL * 0.65, 0.025], [0.06, colL, 0.05]], {
        sides: 6, cap: 'round', radius: t => mix(0.065, 0.028, t),
        paint: t => m.flex(0.16, t, ph).skin(0.55, 0.65).ink(mixc(pal.throat, pal.disc, t), 0.6 + 0.4 * t).glow(pal.glow, smooth(0.6, 1, t) * 0.25 * lit),
      })
      for (let i = 0; i < 12; i++) {
        const t = mix(0.42, 0.88, i / 11), a = i * GOLDEN
        const p0 = [0.06 * t, colL * t, 0.05 * t]
        const p1 = [p0[0] + Math.cos(a) * 0.14, p0[1] + 0.04, p0[2] + Math.sin(a) * 0.14]
        tube(m, [p0, p1], { sides: 3, cap: 'none', radius: () => 0.012, paint: () => m.flex(0.16, t, ph).ink(pal.tip).glow() })
        turned(m, p1, UP, 0.042, PROFILES.ball, { sides: 5, paint: () => m.flex(0.16, t, ph).skin(0.7, 0.85).ink(pal.tip).glow(pal.glow2, 0.88 * lit) })
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU
        turned(m, [0.06 + Math.cos(a) * 0.035, colL - 0.01, 0.05 + Math.sin(a) * 0.035], UP, 0.052, PROFILES.ball, {
          sides: 5, paint: () => m.flex(0.16, 1, ph).skin(0.5, 0.7).ink(pal.throat).glow(pal.glow2, 0.72 * lit),
        })
      }
    } else if (mode === 'poppy') {
      turned(m, [0, 0.12, 0], UP, 0.34, [[0, 0], [0.65, 0.12], [0.95, 0.45], [0.92, 0.82], [0.75, 0.96], [0, 1.0]], {
        sides: ctx.sides(10),
        paint: v => m.flex(0.05, v * 0.3, ph).skin(0.3, 0.45).ink(mixc(pal.base, pal.leafAt(0.28), 0.35 + v * 0.3), 0.45 + 0.45 * v).glow(),
      })
      drawStamensInFrame(ctx, m, { count: 14, len: 0.48, spread: 0.44, y0: 0.16, darkFil: true, antherScale: 0.95, ph, lod })
    } else if (mode !== 'ranunculus' && mode !== 'camellia' && mode !== 'gardenia') {
      drawStamensInFrame(ctx, m, {
        count: mode === 'peony' ? 12 : 6,
        len: mode === 'tulip' ? 0.6 : 0.48,
        spread: mode === 'peony' ? 0.28 : 0.18,
        y0: 0.14, darkFil: mode === 'tulip', ph, lod,
      })
    } else if (op > 0.7) {
      turned(m, [0, 0.22, 0], UP, 0.11, PROFILES.ball, { sides: 6, paint: v => m.flex(0.08, 0.4, ph).skin(0.65, 0.8).ink(pal.tip).glow(pal.glow2, (0.55 + 0.35 * v) * lit) })
    }
  }

  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 2: True Zygomorphic Blooms — Bearded Iris, Pansy/Violet, Sweet Pea/Lupine, Delphinium/Gladiolus */
function drawZygomorphicBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const kind = spec.zygo ?? 'iris'
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 80)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  const nu = ctx.k(Math.round(7 * lod), 3), nv = ctx.k(Math.round(9 * lod), 4)

  if (kind === 'iris') {
    drawReceptacleAndCalyx(ctx, m, { rBase: 0.11, rTop: 0.18, h: 0.28, sepals: 3, sepLen: 0.42, sepFlare: 0.28, sepWidth: 0.18, open: op, ph, lod })
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU
      drawPetalInFrame(ctx, m, {
        a, r0: 0.08, y0: 0.24, tilt: mix(0.28, 1.18, op), len: 1.32, width: 0.9,
        cup: -0.18, curl: mix(-0.15, 0.96, op), sCurve: 0.28 * op, ruffle: 0.95 * op, pointed: 0.44, keel: 0.1,
        nu, nv, ph: ph + i * 0.08, seed: seed + i * 3.1, gloss: 0.48, soft: 0.68,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const vein = Math.abs(Math.sin(ax * Math.PI * 9 + v * 3)) ** 6 * smooth(0.85, 0.15, v)
          const signalPatch = smooth(0.54, 0.15, v) * smooth(0.55, 0.05, ax)
          let col = mixc(pal.backAt(0.25 + v * 0.55), pal.discAt(0.35 + v * 0.55), 0.65)
          col = mixc(col, pal.throat, vein * 0.55)
          col = mixc(col, pal.tip, signalPatch * 0.72)
          return [col, 0.42 + 0.58 * smooth(0, 0.42, v)]
        },
        glowFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const signal = smooth(0.46, 0.12, v) * smooth(0.35, 0, ax)
          return [pal.glow2, (signal * 0.38 + smooth(0.8, 1, v) * 0.08) * op * lit]
        },
      })
      if (op > 0.4) {
        const ca = Math.cos(a), sa = Math.sin(a), nH = Math.max(4, Math.round(8 * lod))
        for (let k = 0; k < nH; k++) {
          const t = mix(0.14, 0.55, k / (nH - 1))
          const pBase = [ca * (0.1 + t * 0.9), 0.3 + t * 0.34 - t * t * 0.54, sa * (0.1 + t * 0.9)]
          turned(m, pBase, norm([ca * 0.35, 1, sa * 0.35]), 0.055 * (1.15 - t * 0.4), PROFILES.drop, {
            sides: 4, paint: v => m.flex(0.12, t, ph + i * 0.08).skin(0.7, 0.85).ink(pal.tip, 0.85 + 0.15 * v).glow(pal.glow2, (0.6 + 0.36 * v) * lit),
          })
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.5) / 3) * TAU
      drawPetalInFrame(ctx, m, {
        a, r0: 0.06, y0: 0.28, tilt: mix(0.14, 0.42, op), len: 1.18, width: 0.86,
        cup: 0.62, curl: mix(-0.42, -0.62, op), ruffle: 0.82 * op, pointed: 0.44, keel: 0.07,
        nu, nv, ph: ph + i * 0.08 + 0.15, seed: seed + i * 5.2, gloss: 0.52, soft: 0.72,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          let col = pal.discAt(clamp(0.32 + v * 0.62))
          col = mixc(col, pal.rim, smooth(0.7, 1, ax) * 0.35)
          return [col, 0.45 + 0.55 * smooth(0, 0.45, v)]
        },
        glowFn: (u, v) => [pal.glow, smooth(0.75, 1, v) * 0.12 * op * lit],
      })
    }
    if (op > 0.35) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU
        drawPetalInFrame(ctx, m, {
          a, r0: 0.03, y0: 0.3, tilt: 0.85, len: 0.62, width: 0.3, cup: -0.25, curl: 0.38,
          ruffle: 0.18, pointed: 0.5, notch: 0.22, nu: 3, nv: 5, ph: ph + i * 0.08,
          colorFn: (u, v) => [mixc(pal.discAt(0.6), pal.rim, v * 0.5), 0.55 + 0.45 * v],
          glowFn: () => null,
        })
      }
    }
  } else if (kind === 'pansy' || kind === 'violet') {
    const isPansy = kind === 'pansy'
    drawReceptacleAndCalyx(ctx, m, { rBase: 0.09, rTop: 0.16, h: 0.14, sepals: 5, sepLen: 0.42, sepFlare: 0.85, sepWidth: 0.14, open: op, ph, lod })
    const spurL = isPansy ? 0.48 : 0.78
    tube(m, [[0, 0.06, -0.06], [0, -0.08, -0.08 - spurL * 0.55], [0, -0.24, -0.08 - spurL]], {
      sides: 5, cap: 'round', radius: t => mix(0.11, 0.035, t),
      paint: t => m.flex(0.08, t, ph).skin(0.55, 0.55).ink(pal.backAt(0.2 + t * 0.45), 0.5 + 0.4 * (1 - t)).glow(),
    })
    const defs = [
      { a: Math.PI * 0.82, tilt: mix(0.25, 1.05, op), len: isPansy ? 0.98 : 0.88, wid: isPansy ? 0.96 : 0.58, role: 'upper' },
      { a: Math.PI * 1.18, tilt: mix(0.25, 1.05, op), len: isPansy ? 0.98 : 0.88, wid: isPansy ? 0.96 : 0.58, role: 'upper' },
      { a: Math.PI * 0.46, tilt: mix(0.3, 1.24, op), len: isPansy ? 0.94 : 0.82, wid: isPansy ? 0.88 : 0.54, role: 'wing' },
      { a: Math.PI * 1.54, tilt: mix(0.3, 1.24, op), len: isPansy ? 0.94 : 0.82, wid: isPansy ? 0.88 : 0.54, role: 'wing' },
      { a: 0, tilt: mix(0.34, 1.38, op), len: isPansy ? 1.22 : 1.04, wid: isPansy ? 1.22 : 0.72, role: 'lip' },
    ]
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i]
      drawPetalInFrame(ctx, m, {
        a: d.a, r0: 0.05, y0: 0.14 + (d.role === 'upper' ? 0.04 : 0),
        tilt: d.tilt, len: d.len, width: d.wid,
        cup: d.role === 'lip' ? 0.14 : 0.25, curl: d.role === 'upper' ? 0.28 : 0.14,
        ruffle: (isPansy ? 0.58 : 0.18) * op, pointed: 0.36, notch: d.role === 'lip' && isPansy ? 0.12 : 0,
        nu, nv, ph: ph + i * 0.04, seed: seed + i * 2.3, gloss: 0.36, soft: 0.7,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const blotch = (d.role === 'lip' || d.role === 'wing') ? smooth(0.56, 0.18, v) * smooth(0.72, 0.18, ax) : 0
          const whiskers = (d.role === 'lip' || d.role === 'wing') ? Math.abs(Math.sin(ax * Math.PI * 8)) ** 10 * smooth(0.68, 0.08, v) : 0
          const eye = d.role === 'lip' ? smooth(0.24, 0.04, v) * smooth(0.35, 0, ax) : 0
          let col = d.role === 'upper' ? mixc(pal.backAt(0.18 + v * 0.55), pal.throat, 0.32) : pal.discAt(clamp(0.25 + v * 0.7))
          col = mixc(col, [0.05, 0.02, 0.08], (blotch * (isPansy ? 0.86 : 0.32) + whiskers * 0.58))
          col = mixc(col, pal.tip, eye * 0.95)
          return [col, 0.42 + 0.58 * smooth(0, 0.4, v)]
        },
        glowFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const eye = smooth(0.26, 0, v) * smooth(0.4, 0, ax)
          return [pal.glow2, (eye * 0.85 + smooth(0.8, 1, v) * 0.07) * op * lit]
        },
      })
    }
    turned(m, [0, 0.16, 0], UP, 0.09, PROFILES.ball, { sides: 6, paint: () => m.flex(0.06, 0.3, ph).ink(pal.tip).glow(pal.glow2, 0.85 * lit) })
  } else if (kind === 'pea') {
    drawReceptacleAndCalyx(ctx, m, { rBase: 0.1, rTop: 0.17, h: 0.18, sepals: 5, sepLen: 0.34, sepFlare: 0.35, sepWidth: 0.13, open: op, ph, lod })
    drawPetalInFrame(ctx, m, {
      a: Math.PI, r0: 0.04, y0: 0.18, tilt: mix(0.22, 0.72, op), len: 1.18, width: 1.22,
      cup: -0.22, curl: mix(-0.15, 0.58, op), ruffle: (spec.ruffle ?? 0.5) * op, pointed: 0.36, notch: 0.16,
      nu, nv, ph, seed, gloss: 0.48,
      colorFn: (u, v) => {
        const ax = Math.abs(u - 0.5) * 2
        const eye = smooth(0.32, 0.06, v) * smooth(0.42, 0, ax)
        let col = mixc(pal.discAt(0.28 + v * 0.65), pal.rim, smooth(0.7, 1, ax) * 0.35)
        col = mixc(col, pal.tip, eye * 0.75)
        return [col, 0.42 + 0.58 * smooth(0, 0.45, v)]
      },
      glowFn: (u, v) => [pal.glow2, smooth(0.32, 0, v) * 0.42 * op * lit],
    })
    for (const s of [-1, 1]) {
      drawPetalInFrame(ctx, m, {
        a: s * 0.88, r0: 0.06, y0: 0.16, tilt: mix(0.24, 0.65, op), len: 0.92, width: 0.56,
        cup: 0.48, curl: 0.12, ruffle: (spec.ruffle ?? 0.35) * 0.6 * op, pointed: 0.48,
        nu: Math.max(3, nu - 2), nv: Math.max(4, nv - 2), ph: ph + 0.05, seed: seed + s * 2,
        colorFn: (u, v) => [mixc(pal.backAt(0.32 + v * 0.5), pal.discAt(0.5 + v * 0.4), 0.55), 0.42 + 0.58 * v],
        glowFn: (u, v) => [pal.glow, smooth(0.75, 1, v) * 0.1 * op * lit],
      })
    }
    drawPetalInFrame(ctx, m, {
      a: 0, r0: 0.05, y0: 0.14, tilt: 0.58, len: 0.84, width: 0.52,
      cup: 0.95, curl: -0.52, pointed: 0.65, nu: Math.max(3, nu - 2), nv: Math.max(4, nv - 2), ph: ph + 0.1,
      colorFn: (u, v) => [mixc(pal.throat, pal.tip, v * 0.75), 0.48 + 0.52 * v],
      glowFn: (u, v) => [pal.glow2, smooth(0.65, 1, v) * 0.45 * op * lit],
    })
  } else {
    const hasSpur = kind === 'spur' || (spec.spurs ?? 0) > 0.2
    drawReceptacleAndCalyx(ctx, m, { rBase: 0.1, rTop: 0.18, h: 0.18, sepals: 3, sepLen: 0.36, sepFlare: 0.4, sepWidth: 0.15, open: op, ph, lod })
    if (hasSpur) {
      const sL = (spec.spurs ?? 0.95) * 1.15
      tube(m, [[0, 0.1, -0.05], [0, -0.05, -0.15 - sL * 0.45], [0, -0.35, -0.15 - sL]], {
        sides: 5, cap: 'round', radius: t => mix(0.12, 0.025, t),
        paint: t => m.flex(0.08, t, ph).skin(0.55, 0.55).ink(pal.backAt(0.22 + t * 0.5), 0.5 + 0.45 * (1 - t)).glow(pal.glow, t * 0.16 * lit),
      })
    }
    const cnt = kind === 'gladiolus' ? 6 : 5
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU, isHood = Math.cos(a) < -0.2
      drawPetalInFrame(ctx, m, {
        a, r0: 0.06, y0: 0.16,
        tilt: clamp(mix(0.22, (kind === 'gladiolus' ? 0.78 : 1.05) + (isHood ? -0.22 : 0.16), op), 0.15, 1.38),
        len: (isHood ? 1.16 : 0.96) * (kind === 'gladiolus' ? 1.12 : 1.0),
        width: isHood ? 0.78 : 0.66,
        cup: isHood ? 0.45 : 0.24, curl: isHood ? 0.18 : 0.42 * op,
        ruffle: (spec.ruffle ?? 0.5) * op, pointed: 0.54,
        nu: Math.max(3, nu - 1), nv: Math.max(4, nv - 1), ph: ph + i * 0.04, seed: seed + i * 2.4,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const stripe = !isHood ? (1 - smooth(0, 0.26, ax)) * smooth(0.75, 0.1, v) : 0
          let col = pal.discAt(clamp(0.22 + v * 0.72))
          col = mixc(col, pal.tip, stripe * 0.78)
          return [col, 0.4 + 0.6 * smooth(0, 0.45, v)]
        },
        glowFn: (u, v) => [pal.glow, smooth(0.75, 1, v) * 0.12 * op * lit],
      })
    }
    if (op > 0.35) {
      if (kind === 'spur') {
        turned(m, [0, 0.2, 0], UP, 0.2, [[0, 0], [0.95, 0.3], [0.85, 0.75], [0, 1.0]], {
          sides: 6, paint: v => m.flex(0.06, 0.3, ph).skin(0.55, 0.7).ink(mixc(pal.throat, pal.tip, v * 0.8), 0.55 + 0.45 * v).glow(pal.glow2, (0.45 + 0.45 * v) * lit),
        })
      } else {
        drawStamensInFrame(ctx, m, { count: 4, len: 0.72, spread: 0.2, y0: 0.18, ph, lod })
      }
    }
  }

  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 3: High-Res Funnel / Bell / Checkbell / Snowdrop / Morning Glory / Moonflower / Datura / Star */
function drawFunnelBellBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const mode = spec.bellMode ?? 'bluebell'
  const op = smooth(0, 1, open)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  drawReceptacleAndCalyx(ctx, m, {
    rBase: 0.1, rTop: mode === 'morningglory' || mode === 'moonflower' ? 0.16 : 0.14,
    h: mode === 'datura' ? 0.22 : 0.18,
    sepals: mode === 'snowdrop' || mode === 'checkbell' ? 0 : 5,
    sepLen: mode === 'datura' ? 0.62 : mode === 'morningglory' ? 0.45 : 0.3,
    sepFlare: mode === 'datura' ? 0.22 : 0.32, open: op, ph, lod,
  })

  if (mode === 'snowdrop') {
    const nu = ctx.k(Math.round(6 * lod), 3), nv = ctx.k(Math.round(8 * lod), 4)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU
      drawPetalInFrame(ctx, m, {
        a, r0: 0.05, y0: 0.18, tilt: mix(0.18, 0.56, op), len: 1.24, width: 0.56,
        cup: 0.52, curl: -0.22, pointed: 0.52, keel: 0.06, nu, nv, ph: ph + i * 0.06, gloss: 0.62, soft: 0.72,
        colorFn: (u, v) => [mixc(pal.rim, pal.discAt(0.75 + v * 0.25), 0.35), 0.55 + 0.45 * smooth(0, 0.4, v)],
        glowFn: (u, v) => [pal.glow, smooth(0.7, 1, v) * 0.12 * op * lit],
      })
    }
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.5) / 3) * TAU
      drawPetalInFrame(ctx, m, {
        a, r0: 0.04, y0: 0.18, tilt: mix(0.08, 0.22, op), len: 0.74, width: 0.44,
        cup: 0.65, curl: -0.15, pointed: 0.36, notch: 0.22, nu: Math.max(3, nu - 1), nv: Math.max(4, nv - 1), ph: ph + i * 0.06,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const horseshoe = smooth(0.55, 0.88, v) * smooth(0.85, 0.2, ax)
          return [mixc(pal.rim, pal.leafAt(0.45), horseshoe * 0.82), 0.48 + 0.52 * v]
        },
        glowFn: (u, v) => [pal.glow2, smooth(0.6, 0.92, v) * 0.48 * op * lit],
      })
    }
    m.at(); if (m.n > from) m.markRole(from, ROLE.FLOWER); return
  }

  const nLobes = spec.petals ?? (mode === 'morningglory' || mode === 'moonflower' || mode === 'datura' ? 5 : 6)
  const nu = ctx.k(Math.round((nLobes * 6) * lod), 16)
  const nv = ctx.k(Math.round(14 * lod), 7)

  surface(m, nu, nv, (u, v) => {
    const a = u * TAU
    const cLobe = Math.cos(a * nLobes)
    const starFold = Math.abs(Math.cos(a * nLobes * 0.5))
    let r, y

    if (mode === 'checkbell') {
      // Graceful elongated nodding Snake's Head Fritillary tulip-lantern bell with subtle 6-sided shoulders & pointed scalloped tips!
      const sq = 1 + 0.06 * cLobe
      const shoulder = smooth(0, 0.26, v) ** 0.58
      const mouth = mix(0.46, 0.64, op)
      const tipPoint = smooth(0.76, 1, v) * (0.14 * (starFold ** 1.4))
      r = mix(0.11, mouth, shoulder) * (1 + 0.14 * Math.sin(v * Math.PI) - 0.1 * smooth(0.7, 1, v)) * sq
      y = 0.12 + v * 1.54 + tipPoint
    } else if (mode === 'morningglory' || mode === 'moonflower') {
      const tubeL = mode === 'moonflower' ? 0.95 : 0.65
      const flare = mix(0.28, mode === 'moonflower' ? 1.32 : 1.18, op)
      const pleat = (0.04 + 0.07 * smooth(0.35, 1, v)) * cLobe
      r = mix(0.12, flare, v ** (1.75 - op * 0.45)) * (1 + pleat)
      y = 0.14 + tubeL * smooth(0, 0.72, v) + (1 - v * 0.35) * 0.45 * v - (v ** 3) * 0.22 * op
    } else if (mode === 'datura') {
      const tail = (starFold ** 6) * smooth(0.68, 1, v) * op
      const flare = mix(0.32, 1.05, op)
      r = mix(0.12, flare, v ** 1.55) * (1 + 0.12 * cLobe * smooth(0.3, 1, v)) + tail * 0.52
      y = 0.16 + v * 1.68 - (v ** 3.5) * 0.24 * op - tail * 0.28
    } else if (mode === 'star') {
      const vt = 0.52
      if (v <= vt) {
        const s = v / vt
        r = mix(0.09, 0.18, s ** 1.3)
        y = 0.12 + s * 0.85
      } else {
        const s = (v - vt) / (1 - vt)
        const lobeEnv = 0.22 + 0.78 * (Math.abs(Math.cos((a - s * 0.35) * nLobes * 0.5)) ** 1.35)
        r = mix(0.18, (0.2 + 0.98 * lobeEnv) * mix(0.28, 1, op), s)
        y = 0.97 + mix(0.65 * s, 0.08 * s - 0.12 * s * s, op)
      }
    } else {
      const tipS = smooth(0.58, 1, v)
      const lobeCut = 1 - (1 - starFold ** 1.2) * tipS * (mode === 'hyacinth' ? 0.65 : 0.48)
      const scroll = tipS * tipS * (mode === 'hyacinth' ? 0.68 : mode === 'bluebell' ? 0.52 : 0.36) * op
      const baseW = mode === 'freesia' ? 0.85 : 0.58
      r = (mix(0.12, baseW * mix(0.45, 1, op), v ** 1.25) + scroll * lobeCut) * (1 + 0.07 * cLobe * v)
      y = 0.14 + v * (mode === 'freesia' ? 1.28 : 1.35) - scroll * 0.65 * lobeCut
    }
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true, thin: true,
    paint: (u, v, p) => {
      const a = u * TAU
      const starRib = Math.abs(Math.cos(a * nLobes * 0.5)) ** 12
      let col, gCol = pal.glow, gAmt = 0
      if (mode === 'checkbell') {
        // Crisp high-contrast checkerboard tessellation!
        const chk = Math.sin(u * TAU * 12) * Math.sin(v * Math.PI * 9)
        const lightSq = smooth(-0.12, 0.16, chk)
        const cDark = mixc(pal.base, pal.backAt(0.15), 0.55)
        const cPale = mixc(pal.discAt(0.62), pal.rim, 0.45)
        col = mixc(cDark, cPale, lightSq)
        col = mixc(col, pal.leafAt(0.32), smooth(0.16, 0, v) * 0.65)
        gAmt = lightSq * 0.12 * op * lit
      } else if (mode === 'morningglory' || mode === 'moonflower') {
        const throat = 1 - smooth(0.08, 0.45, v)
        col = mixc(pal.discAt(clamp(0.28 + v * 0.68)), pal.throat, throat * 0.78)
        col = mixc(col, pal.rim, starRib * (0.45 + 0.4 * v))
        gCol = v < 0.4 ? pal.glow2 : pal.glow
        gAmt = (throat * 0.36 + starRib * 0.24) * op * lit
      } else if (mode === 'datura') {
        col = mixc(pal.backAt(0.32 + v * 0.55), pal.rim, smooth(0.5, 1, v) * 0.55 + starRib * 0.3)
        col = mixc(col, pal.leafAt(0.25), smooth(0.28, 0, v) * 0.55)
        gAmt = (starRib * 0.14 + smooth(0.75, 1, v) * 0.18) * op * lit
      } else {
        const throat = 1 - smooth(0.1, 0.45, v)
        col = mixc(pal.discAt(clamp(0.22 + v * 0.72)), pal.throat, throat * 0.58)
        col = mixc(col, pal.rim, starRib * 0.32 + smooth(0.78, 1, v) * 0.25)
        gCol = v < 0.35 ? pal.glow2 : pal.glow
        gAmt = (throat * 0.25 + smooth(0.78, 1, v) * 0.12) * op * lit
      }
      const ao = clamp(0.36 + 0.64 * smooth(0, 0.46, v), 0.28, 1)
      m.flex(0.14, v, ph + u * 0.2).skin(0.66, 0.54, 0.1).ink(ctx.mark(col, m.world(p), 0.68), ao)
      gAmt > 0.005 ? m.glow(gCol, gAmt) : m.glow()
    },
  })

  if (op > 0.35) {
    drawStamensInFrame(ctx, m, {
      count: mode === 'morningglory' || mode === 'datura' ? 5 : 6,
      len: mode === 'datura' ? 1.18 : mode === 'checkbell' ? 1.02 : 0.78,
      spread: mode === 'checkbell' ? 0.18 : 0.2, y0: mode === 'datura' ? 0.22 : 0.18, curlOut: 0.15, ph, lod,
    })
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 4: Sculpted Lilies — Tiger Lily, Stargazer, Amaryllis */
function drawLilyBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const mode = spec.lilyMode ?? 'stargazer'
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 80)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  drawReceptacleAndCalyx(ctx, m, { rBase: 0.11, rTop: 0.16, h: 0.18, sepals: 0, open: op, ph, lod })

  const nu = ctx.k(Math.round(7 * lod), 4), nv = ctx.k(Math.round(10 * lod), 5)
  for (let w = 0; w < 2; w++) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + w * (Math.PI / 3)
      const tilt = mode === 'tiger' ? mix(0.24, 1.08, op) : mode === 'stargazer' ? mix(0.22, 0.96, op) : mix(0.2, 0.76, op)
      const curl = mode === 'tiger' ? mix(-0.1, 1.45, op) : mode === 'stargazer' ? mix(-0.15, 0.56, op) : mix(-0.12, 0.34, op)
      drawPetalInFrame(ctx, m, {
        a, r0: 0.06, y0: 0.14 + w * 0.03, tilt,
        len: mode === 'amaryllis' ? 1.32 : 1.24,
        width: (w === 1 ? 0.64 : 0.56) * (mode === 'tiger' ? 0.82 : mode === 'amaryllis' ? 1.12 : 1.0),
        cup: mode === 'amaryllis' ? 0.38 : 0.16, curl,
        sCurve: mode === 'stargazer' ? 0.12 : 0,
        ruffle: (mode === 'stargazer' ? 0.48 : 0.18) * op,
        pointed: 0.68, keel: 0.12,
        nu, nv, ph: ph + (w * 3 + i) * 0.04, seed: seed + w * 4 + i * 2, gloss: 0.56, soft: 0.64,
        colorFn: (u, v, p) => {
          const ax = Math.abs(u - 0.5) * 2
          const midStripe = 1 - smooth(0, 0.24, ax)
          const edgeBand = smooth(0.68, 1, ax)
          const [f1] = cells(p[0] * 14 + seed, p[1] * 14, p[2] * 14)
          const spotZone = smooth(0.08, 0.22, v) * (1 - smooth(mode === 'tiger' ? 0.78 : 0.58, 0.92, v))
          const spot = (mode === 'tiger' || mode === 'stargazer') ? smooth(0.28, 0.15, f1) * spotZone : 0
          let col = pal.discAt(clamp(0.26 + v * 0.62))
          if (mode === 'stargazer') {
            col = mixc(col, pal.rim, edgeBand * 0.75)
            col = mixc(col, pal.throat, midStripe * (1 - v * 0.4) * 0.58)
          } else if (mode === 'amaryllis') {
            col = mixc(col, pal.leafAt(0.48), smooth(0.45, 0.04, v) * 0.65)
            col = mixc(col, pal.rim, midStripe * 0.45)
          }
          col = mixc(col, [0.06, 0.02, 0.03], spot * (mode === 'tiger' ? 0.92 : 0.72))
          return [col, 0.4 + 0.6 * smooth(0, 0.42, v)]
        },
        glowFn: (u, v) => {
          const mid = 1 - smooth(0, 0.16, Math.abs(u - 0.5) * 2)
          return [pal.glow, (mid * smooth(0.55, 0, v) * 0.28 + smooth(0.8, 1, v) * 0.08) * op * lit]
        },
      })
    }
  }

  if (op > 0.35) {
    drawStamensInFrame(ctx, m, {
      count: 6, len: mode === 'tiger' ? 1.28 : 1.15, spread: 0.34, y0: 0.14,
      curlOut: 0.36, tAnther: true, antherScale: 1.35, ph, lod,
    })
    tube(m, [[0, 0.14, 0], [0.06, 0.65, 0.04], [0.18, 1.28, 0.1]], {
      sides: 4, cap: 'round', radius: t => mix(0.032, 0.018, t),
      paint: t => m.flex(0.14, t, ph).skin(0.55, 0.6).ink(mixc(pal.leafAt(0.35), pal.tip, t), 0.6 + 0.4 * t).glow(pal.glow, t * 0.25 * lit),
    })
    turned(m, [0.18, 1.28, 0.1], UP, 0.068, PROFILES.ball, { sides: 5, paint: () => m.flex(0.14, 1, ph).ink(pal.tip).glow(pal.glow2, 0.82 * lit) })
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 5: Composite Daisies / Dahlia / Chrysanthemum / Marigold / Zinnia / Cosmos / Anemone / Forget-me-not */
function drawCompositeBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const style = spec.rayStyle ?? 'flat'
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 80)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  if (style === 'forget') {
    drawReceptacleAndCalyx(ctx, m, { rBase: 0.1, rTop: 0.16, h: 0.14, sepals: 5, sepLen: 0.32, sepFlare: 0.45, sepWidth: 0.12, open: op, ph, lod })
    const nu = ctx.k(Math.round(28 * lod), 15), nv = ctx.k(Math.round(7 * lod), 4)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const lobe = 0.58 + 0.42 * (Math.abs(Math.cos(a * 2.5)) ** 0.55)
      const r = mix(0.08, 1.05 * lobe * mix(0.35, 1, op), v)
      const y = 0.16 + mix(0.65 * v, 0.1 * Math.sin(Math.PI * v) - 0.06 * v * v, op)
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const eye = Math.exp(-(((v - 0.22) / 0.09) ** 2))
        const col = mixc(pal.discAt(0.38 + v * 0.58), pal.tip, eye * 0.92)
        m.flex(0.11, v, ph + u * 0.1).skin(0.68, 0.5, 0.08).ink(ctx.mark(col, m.world(p), 0.5), 0.5 + 0.5 * smooth(0, 0.3, v))
        eye > 0.15 ? m.glow(pal.glow2, eye * 0.88 * op * lit) : m.glow(pal.glow, smooth(0.75, 1, v) * 0.08 * op * lit)
      },
    })
    m.at(); if (m.n > from) m.markRole(from, ROLE.FLOWER); return
  }

  drawReceptacleAndCalyx(ctx, m, {
    rBase: 0.12, rTop: clamp((spec.disc ?? 0.3) * 1.15, 0.22, 0.42), h: 0.2,
    sepals: style === 'anemone' ? 0 : 8, sepLen: 0.42, sepFlare: 0.95, sepWidth: 0.14, open: op, ph, lod,
  })

  const discR = spec.disc ?? 0.3
  const discH = style === 'zinnia' ? 0.38 : style === 'anemone' ? 0.32 : 0.24
  surface(m, ctx.k(Math.round(18 * lod), 10), ctx.k(Math.round(9 * lod), 5), (u, v) => {
    const a = u * TAU
    const r = discR * Math.sin(v * Math.PI * 0.5)
    const bump = 0.025 * Math.sin(a * 13 + v * 28) * Math.sin(a * 8 - v * 20) * (1 - v * 0.3)
    const y = 0.16 + discH * Math.cos(v * Math.PI * 0.5) + bump
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const [f1] = cells(p[0] * 18 + seed, p[1] * 18, p[2] * 18)
      const pit = smooth(0.32, 0.15, f1)
      const fertileRing = Math.exp(-(((v - 0.68) / 0.16) ** 2))
      const col = style === 'anemone'
        ? mixc([0.05, 0.04, 0.07], pal.throat, 0.28 + pit * 0.3)
        : mixc(mixc(pal.base, pal.throat, 0.55), pal.tip, fertileRing * 0.78 + pit * 0.22)
      const ao = clamp(0.45 + 0.55 * (1 - v * 0.45) * (0.75 + 0.25 * pit), 0.3, 1)
      m.flex(0.05, 0.2, ph).skin(0.48, 0.52).ink(col, ao)
      fertileRing > 0.25 && style !== 'anemone' ? m.glow(pal.glow2, fertileRing * 0.78 * op * lit) : m.glow()
    },
  })

  if (style === 'anemone') {
    const cnt = spec.petals ?? 7
    const nu = ctx.k(Math.round(6 * lod), 3), nv = ctx.k(Math.round(8 * lod), 4)
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + seed * 0.1
      drawPetalInFrame(ctx, m, {
        a, r0: discR * 0.58, y0: 0.14, tilt: mix(0.28, 1.08, op), len: 1.08, width: 0.76,
        cup: 0.42, curl: 0.08, ruffle: 0.22 * op, pointed: 0.42, nu, nv, ph: ph + i * 0.04, seed: seed + i,
        colorFn: (u, v) => [mixc(pal.discAt(0.28 + v * 0.68), pal.rim, smooth(0.24, 0.05, v) * 0.55), 0.45 + 0.55 * smooth(0, 0.4, v)],
        glowFn: (u, v) => [pal.glow, smooth(0.75, 1, v) * 0.1 * op * lit],
      })
    }
    if (op > 0.3) drawStamensInFrame(ctx, m, { count: 16, len: 0.44, spread: discR * 1.18, y0: 0.18, darkFil: true, antherScale: 0.9, ph, lod })
    m.at(); if (m.n > from) m.markRole(from, ROLE.FLOWER); return
  }

  const whorls = style === 'cosmos' ? 1 : style === 'flat' ? 3 : Math.min(4, Math.max(2, Math.round((spec.whorls ?? 3) * lod)))
  const baseCnt = style === 'cosmos' ? 8 : Math.max(7, Math.round((spec.petals ?? 12) * clamp(lod, 0.65, 1)))
  const nu = style === 'quill' ? ctx.k(Math.round(5 * lod), 3) : ctx.k(Math.round(4 * lod), 3)
  const nv = ctx.k(Math.round(7 * lod), 4)

  for (let w = 0; w < whorls; w++) {
    const q = whorls === 1 ? 0 : w / (whorls - 1)
    const cnt = Math.max(6, Math.round(baseCnt * mix(1.0, 0.62, q)))
    const len = mix(1.08, style === 'quill' || style === 'ruffle' ? 0.52 : 0.72, q) * (style === 'spider' ? 1.24 : 1.0)
    const wid = style === 'spider' ? 0.17 : style === 'quill' ? 0.34 : style === 'cosmos' ? 0.68 : style === 'ruffle' ? 0.52 : 0.42
    const tilt = clamp(mix(mix(0.32, 1.44, op), mix(0.14, style === 'quill' || style === 'ruffle' ? 0.48 : 0.96, op), q), 0.14, 1.52)
    const curl = style === 'spider' ? -0.58 * op : style === 'quill' ? -0.22 * q : style === 'flat' ? 0.18 * op : 0.12
    const quill = style === 'quill' ? mix(0.68, 0.88, q) : style === 'spider' ? 0.42 : 0

    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + w * GOLDEN
      drawPetalInFrame(ctx, m, {
        a, r0: mix(discR * 0.72, discR * 0.26, q), y0: 0.15 + q * 0.1,
        tilt, len, width: wid * mix(1.05, 0.8, q),
        cup: style === 'cosmos' ? 0.2 : 0.36, curl, quill,
        ruffle: (style === 'ruffle' ? 0.95 : style === 'cosmos' ? 0.2 : 0.1) * op,
        pointed: style === 'quill' || style === 'spider' ? 0.78 : 0.44,
        notch: style === 'cosmos' || style === 'ruffle' ? 0.18 : 0.08,
        keel: style === 'cosmos' ? 0.08 : 0.04,
        nu, nv, ph: ph + i * 0.02 + w * 0.06, seed: seed + i * 1.7 + w * 4.1,
        colorFn: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2
          const flute = style === 'cosmos' ? Math.abs(Math.sin(ax * Math.PI * 3)) ** 4 * 0.16 : 0
          let col = pal.discAt(clamp(0.16 + q * 0.22 + v * 0.62))
          col = mixc(col, pal.throat, smooth(0.32, 0, v) * 0.58 + flute)
          col = mixc(col, pal.rim, smooth(0.75, 1, v) * 0.3)
          return [col, 0.38 + 0.62 * smooth(0, 0.45, v)]
        },
        glowFn: (u, v) => [w === whorls - 1 ? pal.glow2 : pal.glow, smooth(0.75, 1, v) * (style === 'spider' ? 0.2 : 0.1) * op * lit],
      })
    }
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 6: King Protea Chalice & Torch Ginger Flame Cone */
function drawProteaBloom(ctx, m, f, R, spec, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const mode = spec.proteaMode ?? 'king'
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 80)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  drawReceptacleAndCalyx(ctx, m, { rBase: 0.18, rTop: 0.38, h: 0.3, sepals: 0, open: op, ph, lod })

  if (mode === 'ginger') {
    const nu = ctx.k(Math.round(5 * lod), 3), nv = ctx.k(Math.round(7 * lod), 4)
    for (let w = 0; w < 2; w++) {
      const cnt = w === 0 ? 9 : 8
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * TAU + w * 0.35
        drawPetalInFrame(ctx, m, {
          a, r0: 0.22, y0: 0.22 + w * 0.08,
          tilt: mix(0.45, w === 0 ? 1.25 : 0.92, op), len: w === 0 ? 1.05 : 0.92, width: 0.48,
          cup: 0.42, curl: w === 0 ? 0.36 : 0.14, pointed: 0.72, keel: 0.09,
          nu, nv, ph: ph + i * 0.04, seed: seed + i, gloss: 0.82, soft: 0.48,
          colorFn: (u, v) => {
            const edge = smooth(0.72, 1, Math.abs(u - 0.5) * 2)
            let col = mixc(pal.backAt(0.28 + v * 0.5), pal.discAt(0.35 + v * 0.5), 0.6)
            col = mixc(col, pal.rim, edge * 0.72)
            return [col, 0.42 + 0.58 * smooth(0, 0.4, v)]
          },
          glowFn: (u, v) => [pal.glow, smooth(0.82, 1, v) * 0.12 * op * lit],
        })
      }
    }
    const tiers = Math.max(4, Math.round(6 * lod))
    for (let t = 0; t < tiers; t++) {
      const q = t / (tiers - 1), cnt = Math.max(5, Math.round(mix(9, 5, q)))
      const yT = 0.34 + q * 0.88, rT = mix(0.28, 0.06, q ** 1.15)
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * TAU + t * GOLDEN
        drawPetalInFrame(ctx, m, {
          a, r0: rT, y0: yT, tilt: mix(0.48, 0.12, q), len: mix(0.56, 0.3, q), width: mix(0.34, 0.18, q),
          cup: 0.62, curl: -0.18, pointed: 0.76, nu: 3, nv: 5, ph: ph + t * 0.04, gloss: 0.84, soft: 0.45,
          colorFn: (u, v) => [mixc(pal.discAt(0.25 + q * 0.45 + v * 0.25), pal.rim, smooth(0.68, 1, Math.abs(u - 0.5) * 2) * 0.78), 0.45 + 0.55 * v],
          glowFn: () => null,
        })
      }
      if (op > 0.35 && t >= 1 && t <= tiers - 2) {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + t * 1.1
          turned(m, [Math.cos(a) * (rT + 0.12), yT + 0.14, Math.sin(a) * (rT + 0.12)], norm([Math.cos(a), 0.6, Math.sin(a)]), 0.06, PROFILES.drop, {
            sides: 4, paint: v => m.flex(0.08, 0.5, ph).ink(pal.tip).glow(pal.glow2, (0.55 + 0.4 * v) * lit),
          })
        }
      }
    }
    m.at(); if (m.n > from) m.markRole(from, ROLE.FLOWER); return
  }

  const nu = ctx.k(Math.round(5 * lod), 3), nv = ctx.k(Math.round(8 * lod), 4)
  const bractWhorls = [
    { cnt: 10, len: 0.72, wid: 0.34, tilt: mix(0.38, 1.02, op), y0: 0.22, r0: 0.3, dark: 0.45 },
    { cnt: 11, len: 1.12, wid: 0.4, tilt: mix(0.26, 0.72, op), y0: 0.26, r0: 0.28, dark: 0.22 },
    { cnt: 11, len: 1.32, wid: 0.38, tilt: mix(0.16, 0.46, op), y0: 0.3, r0: 0.24, dark: 0.05 },
  ]
  for (let w = 0; w < bractWhorls.length; w++) {
    const bw = bractWhorls[w], cnt = Math.max(6, Math.round(bw.cnt * clamp(lod, 0.7, 1)))
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * TAU + w * GOLDEN
      drawPetalInFrame(ctx, m, {
        a, r0: bw.r0, y0: bw.y0, tilt: bw.tilt, len: bw.len, width: bw.wid,
        cup: 0.62, curl: w === 2 ? -0.14 : 0.08, pointed: 0.85, keel: 0.1,
        nu, nv, ph: ph + i * 0.03 + w * 0.07, seed: seed + w * 4 + i, gloss: 0.38, soft: 0.42,
        colorFn: (u, v, p) => {
          const ax = Math.abs(u - 0.5) * 2
          const [f1] = cells(p[0] * 8 + seed, p[1] * 8, p[2] * 8)
          let col = mixc(pal.backAt(0.2 + v * 0.6), pal.discAt(0.28 + v * 0.62), 1 - bw.dark)
          col = mixc(col, pal.base, bw.dark * 0.35 + smooth(0.3, 0, v) * 0.4)
          col = mixc(col, pal.rim, smooth(0.74, 1, ax) * 0.5 + smooth(0.3, 0.15, f1) * 0.12)
          return [col, 0.38 + 0.62 * smooth(0, 0.48, v)]
        },
        glowFn: (u, v) => [pal.glow, smooth(0.84, 1, v) * 0.12 * op * lit],
      })
    }
  }

  const coneR = 0.42 * mix(0.6, 1, op), coneH = 0.96 * mix(0.65, 1, op)
  surface(m, ctx.k(Math.round(18 * lod), 10), ctx.k(Math.round(10 * lod), 6), (u, v) => {
    const a = u * TAU
    const r = coneR * Math.sin(v * Math.PI * 0.5) * (1.05 - 0.15 * (1 - v))
    const fuzz = 0.028 * Math.sin(a * 17 + v * 31)
    const y = 0.28 + coneH * (Math.cos(v * Math.PI * 0.5) ** 0.78) + fuzz
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const [f1] = cells(p[0] * 14 + seed, p[1] * 14, p[2] * 14)
      const col = mixc(pal.rim, pal.throat, v * 0.55 + smooth(0.3, 0.12, f1) * 0.25)
      m.flex(0.05, 0.25, ph).skin(0.65, 0.35).ink(col, 0.52 + 0.48 * (1 - v * 0.5)).glow(pal.glow2, (1 - v) ** 2 * 0.35 * op * lit)
    },
  })

  if (op > 0.35) {
    const nB = Math.max(10, Math.round(20 * lod))
    for (let i = 0; i < nB; i++) {
      const a = i * GOLDEN, r = coneR * mix(0.25, 0.92, Math.sqrt((i + 0.5) / nB))
      const y0 = 0.28 + coneH * Math.cos(clamp(r / coneR) * Math.PI * 0.5) * 0.95
      const tip = [Math.cos(a) * (r + 0.07), y0 + 0.28, Math.sin(a) * (r + 0.07)]
      tube(m, [[Math.cos(a) * r, y0, Math.sin(a) * r], tip], {
        sides: 3, cap: 'point', radius: t => mix(0.022, 0.008, t),
        paint: t => m.flex(0.09, t, ph + i * 0.04).skin(0.6, 0.7).ink(mixc(pal.rim, pal.tip, t)).glow(pal.glow2, (t ** 2) * 0.75 * lit),
      })
    }
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 7: Banksia Cylindrical Bottle-Brush Spike with Spiralled Hooked Styles */
function drawBanksiaTorch(ctx, m, f, R, open, flex, ph, lod) {
  const { pal, lit, rng } = ctx
  const op = smooth(0, 1, open)
  const seed = rng.range(0, 60)
  const from = m.n
  m.at(f, R).bind(flex, ph)

  drawReceptacleAndCalyx(ctx, m, { rBase: 0.16, rTop: 0.28, h: 0.22, sepals: 7, sepLen: 0.35, sepFlare: 0.65, sepWidth: 0.14, open: op, ph, lod })

  const Hcob = 2.15, Rcob = 0.34
  surface(m, ctx.k(Math.round(16 * lod), 9), ctx.k(Math.round(14 * lod), 7), (u, v) => {
    const a = u * TAU
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.36
    const rib = 1 + 0.08 * Math.sin(a * 12 + v * 28)
    const r = Rcob * env * rib
    return [Math.cos(a) * r, 0.18 + v * Hcob, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const [f1] = cells(p[0] * 14 + seed, p[1] * 14, p[2] * 14)
      const col = mixc(pal.base, pal.discAt(0.25 + v * 0.55), 0.45 + 0.35 * smooth(0.32, 0.12, f1))
      m.flex(0.07, v * 0.5, ph).skin(0.42, 0.4).ink(ctx.mark(col, m.world(p), v), 0.42 + 0.5 * smooth(0, 0.25, v)).glow()
    },
  })

  const nStyles = Math.max(28, Math.round(ctx.count(72) * lod))
  for (let i = 0; i < nStyles; i++) {
    const v = mix(0.08, 0.93, i / (nStyles - 1))
    const a = i * GOLDEN * 1.6 + seed, ca = Math.cos(a), sa = Math.sin(a)
    const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.38
    const r0 = Rcob * env * 0.85, y0 = 0.18 + v * Hcob
    const unfurl = smooth(0.95, 0.35, v) * op
    const reach = mix(0.18, 0.64, unfurl) * env
    const p0 = [ca * r0, y0, sa * r0]
    const p1 = [ca * (r0 + reach * 0.58), y0 + mix(0.12, 0.06, unfurl), sa * (r0 + reach * 0.58)]
    const p2 = [ca * (r0 + reach), y0 + mix(0.18, -0.08, unfurl), sa * (r0 + reach)]
    const p3 = [ca * (r0 + reach * 0.92), y0 + mix(0.22, 0.12, unfurl), sa * (r0 + reach * 0.92)]
    tube(m, [p0, p1, p2, p3], {
      sides: 3, cap: 'round', radius: t => mix(0.028, 0.014, t),
      paint: t => {
        const col = mixc(pal.discAt(0.25 + v * 0.5), pal.tip, t * 0.72)
        m.flex(0.1, v * 0.6 + t * 0.4, ph + v * 0.1).skin(0.55, 0.65).ink(col, 0.48 + 0.52 * t)
        t > 0.7 && unfurl > 0.25 ? m.glow(pal.glow2, (t - 0.7) * 2.5 * unfurl * lit) : m.glow()
      },
    })
    if (unfurl > 0.32 && i % 2 === 0) {
      turned(m, p3, UP, 0.036, PROFILES.ball, {
        sides: 4, paint: () => m.flex(0.1, 1, ph + v * 0.1).ink(pal.tip).glow(pal.glow2, 0.84 * lit),
      })
    }
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** ARCHETYPE 8: Heliconia Lobster-Claw — Sleek Sculpted Hollow Boat/Beak Bract + Contrasting Keel Rim + Inner Florets */
function drawHeliconiaBract(ctx, m, f, R, flex, ph, lod) {
  const { pal, lit } = ctx
  const from = m.n
  m.at(f, R).bind(flex, ph)

  const nu = ctx.k(Math.round(8 * lod), 5), nv = ctx.k(Math.round(10 * lod), 5)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    // Sleek pointed lobster-claw beak!
    const widthEnv = Math.sin(Math.PI * clamp(v * 0.92 + 0.06)) ** 0.55 * (1.06 - v * 0.52)
    const depth = 0.38 * widthEnv
    const x = s * 0.26 * widthEnv
    const y = -0.02 + v * 2.05
    const curveZ = 0.26 * Math.sin(Math.PI * v) + 0.26 * (v ** 2.2)
    const z = curveZ - depth * (1 - ax ** 1.65)
    return [x, y, z]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const rimBand = smooth(0.72, 0.96, ax)
      const tipGreen = smooth(0.78, 0.98, v) * smooth(0.4, 0.9, ax)
      let col = mixc(pal.discAt(0.26 + v * 0.45), pal.backAt(0.24 + v * 0.4), 0.35)
      col = mixc(col, pal.tip, rimBand * 0.88)
      col = mixc(col, pal.leafAt(0.45), tipGreen * 0.75)
      const ao = clamp(0.42 + 0.58 * (0.45 + 0.55 * ax) * smooth(0, 0.25, v), 0.3, 1)
      m.flex(0.09, v, ph).skin(0.48, 0.82, 0.08).ink(ctx.mark(col, m.world(p), 0.5), ao)
      rimBand > 0.6 ? m.glow(pal.glow2, (rimBand - 0.6) * 0.45 * lit) : m.glow()
    },
  })

  for (let i = 0; i < 3; i++) {
    const t = 0.22 + i * 0.18
    const p0 = [0, t * 1.55, -0.18]
    const p1 = [(i - 1) * 0.05, t * 1.55 + 0.22, 0.34]
    tube(m, [p0, lerp(p0, p1, 0.5), p1], {
      sides: 4, cap: 'round', radius: s => mix(0.042, 0.055, s),
      paint: s => m.flex(0.09, t + s * 0.2, ph).skin(0.65, 0.7).ink(mixc(pal.leafAt(0.38), pal.tip, s), 0.65 + 0.35 * s).glow(pal.glow2, smooth(0.45, 1, s) * 0.82 * lit),
    })
  }
  m.at()
  if (m.n > from) m.markRole(from, ROLE.FLOWER)
}

/** Public unified dispatcher: renders one hero alien bloom in local frame f at radius R. */
export function drawParametricBloom(ctx, m, f, R, spec, flex = 0.35, ph = 0, open = 1, lod = 1) {
  const arch = spec.archetype ?? 'layered'
  if (arch === 'zygo') return drawZygomorphicBloom(ctx, m, f, R, spec, open, flex, ph, lod)
  if (arch === 'bell') return drawFunnelBellBloom(ctx, m, f, R, spec, open, flex, ph, lod)
  if (arch === 'lily') return drawLilyBloom(ctx, m, f, R, spec, open, flex, ph, lod)
  if (arch === 'composite') return drawCompositeBloom(ctx, m, f, R, spec, open, flex, ph, lod)
  if (arch === 'protea') return drawProteaBloom(ctx, m, f, R, spec, open, flex, ph, lod)
  if (arch === 'banksia') return drawBanksiaTorch(ctx, m, f, R, open, flex, ph, lod)
  if (arch === 'heliconia') return drawHeliconiaBract(ctx, m, f, R, flex, ph, lod)
  return drawLayeredBloom(ctx, m, f, R, spec, open, flex, ph, lod)
}

// ============================================================================
// 5. FOUR DRAMATIC SEED-DRIVEN ARCHITECTURAL PLANS WITH FULL SPATIAL CLEARANCE
// ============================================================================

function drawPedicelPath(ctx, m, st, w, qFlex, qPhase) {
  m.at().bind(qFlex, qPhase)
  stemTube(m, st.pts, {
    sides: ctx.sides(5), cap: 'round',
    radius: t => w * (1.15 - t * 0.32),
    paint: t => m.flex(0, 0, qPhase).skin(0.32, 0.44).ink(ctx.pal.stemAt(0.45 + t * 0.35), 0.65 + 0.35 * t).glow(),
  })
  m.at()
  return st
}

function drawPedicel(ctx, m, fromPos, outDir, goalDir, L, w, qFlex, qPhase, turn = 2.2) {
  return drawPedicelPath(ctx, m, stalkPath(fromPos, outDir, goalDir, L, turn, 6), w, qFlex, qPhase)
}

export function makeBloomBuilder(spec) {
  return function buildParametricFlower(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.6, 1.8)
    const hTot = H * sLen
    const tipS = clamp(g.tipSize ?? 1, 0.75, 1.38)
    const inf = spec.inflorescence ?? 'solitary'
    const arch = spec.archetype ?? 'layered'
    const foliage = spec.foliage ?? 'rosette'
    const baseKind = spec.base ?? (foliage === 'sword' || foliage === 'lance' ? 'corm' : inf === 'panicle' ? 'sprawl' : 'tuft')

    const G = new Grower(rng.fork('form'))
    const a0 = rng.range(0, TAU)
    const headR = H * (spec.headR ?? 0.22) * tipS
    const stemR = H * (spec.stemR ?? (arch === 'protea' || arch === 'banksia' || arch === 'heliconia' || spec.mode === 'plumeria' ? 0.028 : 0.02))

    // Pick one of 4 genuinely distinct architectural growth plans per seed!
    const plan = ctx.once('plan', r => {
      if (arch === 'heliconia') return r.weighted({ erect: 3, pendant: 3, clump: 2.5, twin: 2 })
      if (arch === 'banksia') return r.weighted({ gnarled: 3, candelabra: 3, sentinel: 2, sprawl: 2.5 })
      if (inf === 'solitary' || inf === 'capitulum') {
        if (baseKind === 'corm') return r.weighted({ hero: 2.6, fountain: 3.2, twin: 2.6, cascade: 2.6 })
        return r.weighted({ hero: 2.5, fountain: 3.2, twin: 2.4, bushy: 2.8 })
      }
      if (inf === 'spike' || inf === 'raceme') return r.weighted({ spire: 3, arching: 3, candelabra: 2.5, cluster: 2.5 })
      if (inf === 'umbel' || inf === 'bellcluster') return r.weighted({ fountain: 3, shepherd: 3, shrub: 2.4, clump: 2.6 })
      if (inf === 'panicle') return r.weighted({ shrub: 3, cascade: 3, standard: 2.5, spray: 2.5 })
      return r.weighted({ cushion: 3, mound: 2.6, trailing: 2.6, tuft: 2.4 })
    })

    const addStem = (start, dir, L, r0, r1, opts = {}) => G.limb(start, dir, L, {
      r0, r1, steps: 12, wander: rng.range(0.14, 0.3), ...opts,
    })

    const limbTags = new Map()
    let maxStemFootR = stemR * 2.2

    // ---- BUILD SKELETON ACCORDING TO ARCHITECTURAL PLAN ----
    if (arch === 'heliconia') {
      const hHeli = hTot * 1.15
      if (plan === 'erect') {
        const n = rng.int(2, 3)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.25, 0.25), r = i === 0 ? 0 : H * 0.08
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, i === 0 ? 0.12 : rng.range(0.28, 0.44)), hHeli * (i === 0 ? 1.0 : rng.range(0.76, 0.9)), stemR * 1.1, stemR * 0.5, { rise: 0.25 })
          limbTags.set(l, { mode: 'erect', a, bracts: rng.int(5, 7) })
        }
      } else if (plan === 'pendant') {
        const n = 2
        for (let i = 0; i < n; i++) {
          const a = a0 + i * Math.PI + rng.range(-0.35, 0.35), r = H * 0.06
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.24, 0.4)), hHeli * rng.range(0.95, 1.12), stemR * 1.1, stemR * 0.45, { curl: rng.range(2.2, 2.7), curlAxis: droop(a), steps: 16 })
          limbTags.set(l, { mode: 'pendant', a, bracts: rng.int(5, 7) })
        }
      } else if (plan === 'clump') {
        const n = rng.int(3, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = H * 0.08
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.28, 0.52)), hHeli * rng.range(0.7, 0.96), stemR * 0.95, stemR * 0.45, { curl: rng.range(0.35, 0.85), curlAxis: droop(a) })
          limbTags.set(l, { mode: 'erect', a, bracts: rng.int(4, 6) })
        }
      } else { // 'twin'
        for (let i = 0; i < 2; i++) {
          const a = a0 + i * Math.PI + rng.range(-0.35, 0.35)
          const l = addStem([Math.cos(a) * H * 0.05, 0, Math.sin(a) * H * 0.05], out(a, i === 0 ? 0.16 : 0.42), hHeli * (i === 0 ? 1.04 : 0.82), stemR * 1.15, stemR * 0.48, { curl: i === 0 ? 0.45 : 2.1, curlAxis: droop(a), steps: 15 })
          limbTags.set(l, { mode: i === 0 ? 'erect' : 'pendant', a, bracts: rng.int(5, 7) })
        }
      }
    } else if (arch === 'banksia') {
      if (plan === 'gnarled') {
        const trunk = addStem([0, 0, 0], out(a0, 0.2), hTot * 0.42, stemR * 1.85, stemR * 1.2, { wander: 0.42, flare: 0.7, tip: false })
        const e = trunk.nodes.at(-1), n = rng.int(3, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), b = addStem(e.p, out(a, rng.range(0.55, 0.98)), hTot * rng.range(0.36, 0.54), e.r * 0.76, stemR * 0.58, { from: e, depth: 1, rise: 0.55, wander: 0.38 })
          limbTags.set(b, { open: i === 0 ? 1 : rng.range(0.45, 1), scale: mix(1.05, 0.78, i / n) })
        }
      } else if (plan === 'candelabra') {
        const main = addStem([0, 0, 0], out(a0, 0.08), hTot * 0.78, stemR * 1.7, stemR * 0.8, { flare: 0.6 })
        limbTags.set(main, { open: 1, scale: 1.08 })
        for (let i = 0; i < 3; i++) {
          const q = G.at(main, mix(0.36, 0.6, i / 2)), a = a0 + (i / 3) * TAU + 0.5
          const b = addStem(q.p, out(a, 0.92), hTot * rng.range(0.34, 0.46), q.r * 0.72, stemR * 0.56, { from: q, depth: 1, rise: 0.9 })
          limbTags.set(b, { open: rng.range(0.35, 0.95), scale: 0.82 })
        }
      } else if (plan === 'sentinel') {
        const trunk = addStem([0, 0, 0], out(a0, 0.16), hTot * 0.78, stemR * 2.0, stemR * 0.95, { wander: 0.34, flare: 0.8, curl: 0.4, curlAxis: droop(a0) })
        limbTags.set(trunk, { open: 1, scale: 1.2 })
        const q = G.at(trunk, 0.52)
        const side = addStem(q.p, out(a0 + Math.PI, 0.78), hTot * 0.36, q.r * 0.65, stemR * 0.55, { from: q, depth: 1, rise: 0.7 })
        limbTags.set(side, { open: 0.42, scale: 0.76 })
      } else { // 'sprawl'
        const n = rng.int(3, 5)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2)
          const l = addStem([Math.cos(a) * stemR * 1.2, 0, Math.sin(a) * stemR * 1.2], out(a, rng.range(0.58, 1.02)), hTot * rng.range(0.46, 0.7), stemR * 1.2, stemR * 0.6, { rise: 0.75, wander: 0.35 })
          limbTags.set(l, { open: rng.range(0.4, 1), scale: rng.range(0.76, 1.02) })
        }
      }
    } else if (inf === 'solitary' || inf === 'capitulum') {
      const isBigHead = (spec.headR ?? 0.22) >= 0.25
      if (plan === 'hero') {
        const lean = rng.range(0.14, 0.34)
        const main = addStem([0, 0, 0], out(a0, lean), hTot * rng.range(0.86, 1.02), stemR * 1.22, stemR * 0.72, { curl: rng.range(0.35, 0.8), curlAxis: droop(a0 + 0.5), rise: 0.32 })
        limbTags.set(main, { open: 1, scale: 1.16 })
        if (rng.chance(0.82)) {
          const q = G.at(main, rng.range(0.28, 0.46)), a2 = a0 + rng.range(2.2, 3.8)
          const bud = addStem(q.p, out(a2, rng.range(0.55, 0.82)), hTot * rng.range(0.32, 0.46), q.r * 0.72, stemR * 0.45, { from: q, depth: 1, rise: 0.48 })
          limbTags.set(bud, { open: rng.range(0.08, 0.34), scale: 0.64 })
        }
      } else if (plan === 'fountain' || plan === 'cascade') {
        // Well-spaced arching bouquet with clear radial separation so big blooms never clip!
        const n = isBigHead ? rng.int(3, 4) : rng.int(4, 5)
        for (let i = 0; i < n; i++) {
          const q = i / Math.max(1, n - 1)
          const a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18)
          const rOff = i === 0 ? 0 : H * 0.055
          maxStemFootR = Math.max(maxStemFootR, rOff)
          const L = hTot * mix(0.98, 0.62, q) * rng.range(0.9, 1.06)
          const tilt = i === 0 ? 0.1 : mix(0.38, plan === 'cascade' ? 0.74 : 0.62, q)
          const l = addStem([Math.cos(a) * rOff, 0, Math.sin(a) * rOff], out(a, tilt), L, stemR * mix(1.08, 0.78, q), stemR * 0.52, { curl: rng.range(0.35, plan === 'cascade' ? 1.25 : 0.9) * (0.35 + 0.65 * q), curlAxis: droop(a) })
          const open = i < 2 ? 1 : i < n - 1 ? rng.range(0.55, 0.92) : rng.range(0.12, 0.36)
          limbTags.set(l, { open, scale: mix(1.02, 0.68, q) })
        }
      } else if (plan === 'twin') {
        const n = rng.chance(0.55) ? 2 : 3
        for (let i = 0; i < n; i++) {
          const a = a0 + i * (TAU / n) + rng.range(-0.25, 0.25), rOff = H * 0.035
          maxStemFootR = Math.max(maxStemFootR, rOff)
          const L = hTot * (i === 0 ? 0.98 : i === 1 ? 0.72 : 0.5)
          const l = addStem([Math.cos(a) * rOff, 0, Math.sin(a) * rOff], out(a, i === 0 ? 0.2 : 0.54), L, stemR * 1.15, stemR * 0.6, { curl: rng.range(0.55, 1.15), curlAxis: droop(a) })
          limbTags.set(l, { open: i === 2 ? 0.22 : i === 1 ? 0.8 : 1, scale: i === 0 ? 1.12 : i === 1 ? 0.88 : 0.64 })
        }
      } else { // 'bushy'
        const nMain = 2
        for (let i = 0; i < nMain; i++) {
          const a = a0 + i * Math.PI + rng.range(-0.25, 0.25), rOff = H * 0.04
          maxStemFootR = Math.max(maxStemFootR, rOff)
          const tr = addStem([Math.cos(a) * rOff, 0, Math.sin(a) * rOff], out(a, rng.range(0.32, 0.52)), hTot * rng.range(0.45, 0.6), stemR * 1.25, stemR * 0.8, { rise: 0.28, tip: false })
          const forks = isBigHead ? 2 : rng.int(2, 3)
          for (let k = 0; k < forks; k++) {
            const q = G.at(tr, mix(0.62, 1.0, k / Math.max(1, forks - 1)))
            const fa = a + (k - (forks - 1) * 0.5) * 1.45 + rng.range(-0.2, 0.2)
            const b = addStem(q.p, out(fa, rng.range(0.42, 0.78)), hTot * rng.range(0.32, 0.48), q.r * 0.78, stemR * 0.48, { from: q, depth: 1, rise: 0.42 })
            limbTags.set(b, { open: k === 0 ? 1 : k === 1 ? rng.range(0.55, 1) : rng.range(0.14, 0.36), scale: k === 0 ? 0.94 : 0.74 })
          }
        }
      }
    } else if (inf === 'spike' || inf === 'raceme') {
      const isFreesia = spec.bellMode === 'freesia'
      if (plan === 'spire') {
        const n = rng.int(2, 3)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = i === 0 ? 0 : H * 0.06
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, i === 0 ? 0.08 : 0.28), hTot * (i === 0 ? 1.02 : rng.range(0.74, 0.88)), stemR * 1.12, stemR * 0.36, { curl: isFreesia ? 1.45 : rng.range(0.15, 0.45), curlAxis: droop(a), steps: 15 })
          limbTags.set(l, { florets: Math.max(5, (spec.florets ?? 9) - i), a })
        }
      } else if (plan === 'arching') {
        const n = rng.int(3, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = H * 0.05
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.24, 0.48)), hTot * rng.range(0.8, 1.04), stemR, stemR * 0.34, { curl: rng.range(1.15, 1.85), curlAxis: droop(a), steps: 16 })
          limbTags.set(l, { florets: Math.max(5, Math.round((spec.florets ?? 8) * 0.8)), a })
        }
      } else if (plan === 'candelabra') {
        const main = addStem([0, 0, 0], out(a0, 0.06), hTot * 1.05, stemR * 1.35, stemR * 0.38, { steps: 16, flare: 0.4 })
        limbTags.set(main, { florets: (spec.florets ?? 9) + 1, a: a0 })
        for (let i = 0; i < 3; i++) {
          const q = G.at(main, mix(0.28, 0.48, i / 2)), a = a0 + (i / 3) * TAU + 0.6
          const b = addStem(q.p, out(a, 0.82), hTot * rng.range(0.44, 0.56), q.r * 0.68, stemR * 0.32, { from: q, depth: 1, rise: 0.82, steps: 12 })
          limbTags.set(b, { florets: Math.max(4, Math.round((spec.florets ?? 8) * 0.62)), a })
        }
      } else { // 'cluster'
        const n = rng.int(4, 5)
        for (let i = 0; i < n; i++) {
          const q = i / Math.max(1, n - 1), a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18), r = H * 0.065
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, mix(0.24, 0.56, q)), hTot * mix(0.9, 0.58, q), stemR * 0.92, stemR * 0.34, { curl: isFreesia ? 1.4 : rng.range(0.3, 0.85), curlAxis: droop(a), steps: 14 })
          limbTags.set(l, { florets: Math.max(4, Math.round((spec.florets ?? 8) * 0.68)), a })
        }
      }
    } else if (inf === 'umbel' || inf === 'bellcluster') {
      const isWoody = spec.mode === 'plumeria' || spec.bellMode === 'datura'
      const isLargeBell = spec.bellMode === 'checkbell' || spec.bellMode === 'datura' || spec.lilyMode === 'tiger'
      const rayCap = isLargeBell ? 2 : (spec.florets ?? 5)
      if (plan === 'shepherd') {
        const n = isLargeBell ? rng.int(2, 3) : rng.int(2, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = i === 0 ? 0 : H * 0.055
          maxStemFootR = Math.max(maxStemFootR, r)
          const curlMax = spec.bellMode === 'datura' ? 1.15 : 1.95
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, i === 0 ? 0.14 : rng.range(0.28, 0.46)), hTot * (i === 0 ? 1.02 : rng.range(0.8, 0.94)), stemR * 1.05, stemR * 0.48, { curl: rng.range(curlMax * 0.72, curlMax), curlAxis: droop(a), steps: 15 })
          limbTags.set(l, { rays: Math.max(1, isLargeBell ? (i === 0 ? 2 : 1) : rayCap - (i > 1 ? 1 : 0)), a })
        }
      } else if (plan === 'shrub' || (isWoody && plan === 'fountain')) {
        const tr = addStem([0, 0, 0], out(a0, 0.12), hTot * 0.52, stemR * 1.85, stemR * 1.25, { flare: 0.7, tip: false })
        const e = tr.nodes.at(-1), forks = 3
        for (let i = 0; i < forks; i++) {
          const a = a0 + (i / forks) * TAU + rng.range(-0.2, 0.2)
          const b = addStem(e.p, out(a, rng.range(0.42, 0.74)), hTot * rng.range(0.38, 0.5), e.r * 0.76, stemR * 0.62, { from: e, depth: 1, rise: 0.45 })
          limbTags.set(b, { rays: Math.max(2, Math.min(rayCap, 4)), a })
        }
      } else if (plan === 'fountain') {
        const n = isLargeBell ? 3 : rng.int(3, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = H * 0.05
          maxStemFootR = Math.max(maxStemFootR, r)
          const curlMax = spec.bellMode === 'datura' ? 0.85 : 1.25
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.24, 0.46)), hTot * rng.range(0.82, 1.02), stemR * 1.05, stemR * 0.54, { curl: rng.range(0.45, curlMax), curlAxis: droop(a), steps: 14 })
          limbTags.set(l, { rays: Math.max(1, isLargeBell ? 2 : Math.round(rayCap * 0.8)), a })
        }
      } else { // 'clump'
        const n = isLargeBell ? rng.int(3, 4) : rng.int(3, 5)
        for (let i = 0; i < n; i++) {
          const q = i / Math.max(1, n - 1), a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18), r = H * 0.06
          maxStemFootR = Math.max(maxStemFootR, r)
          const curlMax = spec.bellMode === 'datura' ? 0.75 : 1.1
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, mix(0.2, 0.48, q)), hTot * mix(0.96, 0.74, q), stemR * 0.98, stemR * 0.5, { curl: rng.range(0.35, curlMax), curlAxis: droop(a) })
          limbTags.set(l, { rays: Math.max(1, isLargeBell ? 1 : Math.round(rayCap * 0.7)), a })
        }
      }
    } else if (inf === 'panicle') {
      if (plan === 'shrub') {
        const growShrub = (p, d, L, r, lv, from) => {
          const last = lv >= 2
          const l = addStem(p, d, L * rng.range(0.86, 1.12), r, r * (last ? 0.55 : 0.76), { from, depth: lv, rise: 0.28, wander: 0.34, steps: last ? 8 : 10, tip: last })
          if (last) { limbTags.set(l, { open: rng.range(0.25, 1) ** 0.65, scale: rng.range(0.82, 1.08) }); return }
          const kMax = lv === 0 ? 3 : 2
          for (let k = 0; k < kMax; k++) {
            const q = G.at(l, mix(0.58, 1.0, k / Math.max(1, kMax - 1)))
            const sDir = norm(add(q.dir, mul(around(q.dir, a0 + k * 2.2 + lv * 1.3 + rng.range(-0.25, 0.25)), rng.range(0.75, 1.15))))
            growShrub(q.p, sDir, L * 0.74, q.r * 0.78, lv + 1, q)
          }
        }
        for (let i = 0; i < 2; i++) growShrub([0, 0, 0], out(a0 + i * Math.PI + rng.range(-0.3, 0.3), rng.range(0.32, 0.54)), hTot * 0.46, stemR * 1.45, 0)
      } else if (plan === 'cascade') {
        const n = rng.int(3, 4)
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.22, 0.22), r = H * 0.045
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.24, 0.48)), hTot * rng.range(0.84, 1.1), stemR * 1.12, stemR * 0.42, { curl: rng.range(1.3, 2.0), curlAxis: droop(a), steps: 15 })
          limbTags.set(l, { cascade: true, count: rng.int(3, 4), a })
        }
      } else if (plan === 'standard') {
        const tr = addStem([0, 0, 0], out(a0, 0.18), hTot * 0.56, stemR * 2.0, stemR * 1.15, { wander: 0.34, flare: 0.8, curl: 0.4, curlAxis: droop(a0), tip: false })
        const e = tr.nodes.at(-1), arms = rng.int(4, 6)
        for (let i = 0; i < arms; i++) {
          const a = a0 + (i / arms) * TAU + rng.range(-0.2, 0.2), b = addStem(e.p, out(a, rng.range(0.55, 1.08)), hTot * rng.range(0.32, 0.48), e.r * 0.65, stemR * 0.44, { from: e, depth: 1, rise: 0.3, steps: 9 })
          limbTags.set(b, { open: i < 2 ? 1 : rng.range(0.22, 1), scale: rng.range(0.78, 1.06) })
        }
      } else { // 'spray'
        const n = rng.int(4, 5)
        for (let i = 0; i < n; i++) {
          const q = i / Math.max(1, n - 1), a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18), r = H * 0.05
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, mix(0.22, 0.58, q)), hTot * mix(0.95, 0.64, q), stemR * 0.9, stemR * 0.38, { curl: rng.range(0.4, 1.0), curlAxis: droop(a) })
          limbTags.set(l, { open: i < 3 ? 1 : rng.range(0.3, 0.9), scale: mix(1.0, 0.76, q) })
          if (i < 2) {
            const nd = G.at(l, rng.range(0.52, 0.7))
            const sb = addStem(nd.p, norm(add(nd.dir, mul(around(nd.dir, a + 1.6), 0.85))), hTot * 0.3, nd.r * 0.72, stemR * 0.34, { from: nd, depth: 1, rise: 0.35, steps: 7 })
            limbTags.set(sb, { open: rng.range(0.12, 0.48), scale: 0.72 })
          }
        }
      }
    } else {
      // 'rosette' (Gardenia, Violet, Pansy)
      if (plan === 'cushion') {
        const n = rng.int(5, 6)
        for (let i = 0; i < n; i++) {
          const q = i / Math.max(1, n - 1), a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18), r = H * 0.065
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, mix(0.25, 0.82, q)), hTot * mix(0.72, 0.48, q) * rng.range(0.9, 1.1), stemR * 0.85, stemR * 0.45, { curl: rng.range(0.35, 0.85), curlAxis: droop(a), steps: 9 })
          limbTags.set(l, { open: i < n - 1 ? rng.range(0.75, 1) : rng.range(0.14, 0.38), scale: mix(1.04, 0.78, q) })
        }
      } else if (plan === 'mound') {
        const tr = addStem([0, 0, 0], out(a0, 0.14), hTot * 0.3, stemR * 1.5, stemR * 1.0, { tip: false, steps: 6 })
        const e = tr.nodes.at(-1), n = 5
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.18, 0.18), b = addStem(e.p, out(a, rng.range(0.45, 0.96)), hTot * rng.range(0.34, 0.5), e.r * 0.65, stemR * 0.45, { from: e, depth: 1, rise: 0.38, steps: 8 })
          limbTags.set(b, { open: i < 4 ? 1 : rng.range(0.18, 0.48), scale: rng.range(0.8, 1.05) })
        }
      } else if (plan === 'trailing') {
        const n = 5
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), r = H * 0.055
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, rng.range(0.55, 0.98)), hTot * rng.range(0.54, 0.78), stemR * 0.85, stemR * 0.42, { curl: rng.range(0.9, 1.45), curlAxis: droop(a), steps: 10 })
          limbTags.set(l, { open: i % 3 === 2 ? 0.3 : 1, scale: rng.range(0.82, 1.05) })
        }
      } else { // 'tuft'
        const n = 4
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + rng.range(-0.2, 0.2), q = i / Math.max(1, n - 1), r = H * 0.05
          maxStemFootR = Math.max(maxStemFootR, r)
          const l = addStem([Math.cos(a) * r, 0, Math.sin(a) * r], out(a, mix(0.16, 0.48, q)), hTot * mix(0.86, 0.6, q), stemR * 0.82, stemR * 0.42, { curl: rng.range(0.45, 0.95), curlAxis: droop(a), steps: 10 })
          limbTags.set(l, { open: i < n - 1 ? 1 : 0.22, scale: mix(1.06, 0.76, q) })
        }
      }
    }

    const sk = G.done()

    // Spatial room() clearance tracker: prevents blooms, leaves & stems from clipping into each other!
    const space = room(H * 0.014).stems(sk.limbs)

    // ---- 1. GROUND ANCHOR (NO ROOTS.web!) ----
    drawGroundAnchor(ctx, m, sk, H, baseKind)

    // ---- 2. SCULPTED ORGANIC STEMS (limbTube with zero glow + mottling + AO!) ----
    const stemSides = ctx.sides(8)
    for (const l of sk.limbs) {
      limbTube(ctx, m, l, {
        sides: l.depth ? Math.max(5, stemSides - 2) : stemSides,
        dense: 2,
        color: (t, T) => pal.stemAt(0.12 + T * 0.68),
      })
    }

    // ---- 3. PLACE BLOOMS FIRST (registering every bloom in `space` so foliage frames them cleanly!) ----
    const totalLimbs = limbTags.size || 1
    let idx = 0

    for (const [limb, tag] of limbTags.entries()) {
      idx++
      const tip = nodeAt(limb, 1)

      if (arch === 'heliconia') {
        const nB = Math.max(4, Math.min(7, ctx.count(tag.bracts ?? 6) + 2))
        const lod = nB * totalLimbs > 12 ? 0.65 : 0.85
        const isPend = tag.mode === 'pendant'
        for (let k = 0; k < nB; k++) {
          const t = mix(isPend ? 0.5 : 0.46, 0.96, k / Math.max(1, nB - 1))
          const q = nodeAt(limb, t)
          const sideSign = k % 2 === 0 ? 1 : -1
          const lat = norm(cross(q.dir, UP))
          const safeLat = Math.hypot(lat[0], lat[1], lat[2]) < 1e-4 ? [1, 0, 0] : lat
          const outDir = norm(add(mul(safeLat, sideSign * 0.92), mul(q.dir, isPend ? 0.16 : 0.42)))
          let bR = headR * mix(1.02, 0.56, k / nB)
          const bFrame = bladeFrame(mad(q.p, outDir, q.r * 0.4), outDir)
          for (const sc of [1, 0.82, 0.68]) {
            const cloud = bloomSpheres(bFrame, bR * sc, spec)
            if (space.fits(cloud, limb) || k === 0) {
              space.add(cloud)
              drawHeliconiaBract(ctx, m, bFrame, bR * sc, q.flex, q.phase + k * 0.05, lod)
              break
            }
          }
        }
      } else if (arch === 'banksia') {
        const lod = totalLimbs > 3 ? 0.62 : 0.82
        const bDir = norm(add(tip.dir, [0, 0.75, 0]))
        const bf = frame(tip.p, bDir)
        let bR = headR * (tag.scale ?? 1)
        for (const sc of [1, 0.85, 0.72]) {
          const cloud = bloomSpheres(bf, bR * sc, spec)
          if (space.fits(cloud, limb) || idx === 1) {
            space.add(cloud)
            drawBanksiaTorch(ctx, m, bf, bR * sc, tag.open ?? 1, tip.flex, tip.phase, lod)
            break
          }
        }
      } else if (inf === 'spike' || inf === 'raceme') {
        const nFl = Math.max(4, Math.round((tag.florets ?? spec.florets ?? 8) * (ctx.detail < 0.4 ? 0.65 : 1)))
        const lod = nFl * totalLimbs > 18 ? 0.5 : 0.68
        const isFreesia = spec.bellMode === 'freesia'
        const isGladiolus = spec.zygo === 'gladiolus'
        for (let k = 0; k < nFl; k++) {
          const frac = k / Math.max(1, nFl - 1)
          const t = mix(isFreesia ? 0.58 : 0.36, 0.97, frac)
          const q = nodeAt(limb, t)
          const open = clamp(1.18 - frac * 1.15 + rng.range(-0.1, 0.1), 0.08, 1)
          const fa = isFreesia ? tag.a : isGladiolus ? tag.a + (k % 2 ? 0.75 : -0.75) : tag.a + k * GOLDEN
          const side = around(q.dir, fa)
          const outDir = isFreesia
            ? norm(add([0, 0.92, 0], mul(q.dir, 0.28)))
            : inf === 'raceme'
              ? norm(add(mul(side, 0.88), [0, -0.18, 0]))
              : norm(add(mul(side, 0.9), mul(q.dir, 0.28)))
          const bR = headR * mix(1.06, 0.52, frac)
          if (inf === 'raceme' && !isFreesia) {
            const st = stalkPath(q.p, outDir, norm(add(outDir, [0, -0.45, 0])), H * 0.072, 2.2, 6)
            const bf = frame(st.end, st.dir)
            for (const sc of [1, 0.78, 0.62]) {
              const cloud = bloomSpheres(bf, bR * sc, spec)
              if (space.fits(cloud, limb)) {
                space.add(cloud)
                drawPedicelPath(ctx, m, st, q.r * 0.45, q.flex, q.phase)
                drawParametricBloom(ctx, m, bf, bR * sc, spec, q.flex, q.phase + k * 0.04, open, lod)
                break
              }
            }
          } else {
            const bf = frame(mad(q.p, outDir, q.r * 0.68), outDir)
            for (const sc of [1, 0.78, 0.62]) {
              const cloud = bloomSpheres(bf, bR * sc, spec)
              if (space.fits(cloud, limb)) {
                space.add(cloud)
                drawParametricBloom(ctx, m, bf, bR * sc, spec, q.flex, q.phase + k * 0.04, open, lod)
                break
              }
            }
          }
        }
      } else if (inf === 'umbel' || inf === 'bellcluster') {
        const nRays = Math.max(1, Math.round((tag.rays ?? spec.florets ?? 4) * (ctx.detail < 0.4 ? 0.75 : 1)))
        const lod = nRays * totalLimbs > 12 ? 0.56 : 0.8
        const isNod = inf === 'bellcluster'
        // Papery umbel spathe collar at summit
        m.at(frame(tip.p, tip.dir), tip.r * 2.2).bind(tip.flex, tip.phase)
        for (let sp = 0; sp < 3; sp++) {
          const sa = (sp / 3) * TAU
          drawPetalInFrame(ctx, m, {
            a: sa, r0: 0.2, y0: -0.15, tilt: 1.45, len: 1.35, width: 0.5, cup: 0.25, curl: 0.4, pointed: 0.8, nu: 2, nv: 4, ph: tip.phase,
            colorFn: (u, v) => [pal.leafAt(0.18 + v * 0.25), 0.55 + 0.45 * v], glowFn: () => null,
          })
        }
        m.at()

        for (let k = 0; k < nRays; k++) {
          const ra = tag.a + (k / nRays) * TAU + (nRays === 1 ? 0 : 0.35)
          const tilt = nRays === 1 ? 0.78 : (isNod ? mix(0.88, 1.35, k / Math.max(1, nRays - 1)) : mix(0.45, 1.18, k / Math.max(1, nRays - 1)))
          const rDir = out(ra, tilt)
          const goal = isNod ? norm([Math.cos(ra) * 0.42, -0.9, Math.sin(ra) * 0.42]) : norm(add(rDir, [0, 0.25, 0]))
          const pedL = Math.max(H * 0.16, headR * (nRays > 2 ? 1.85 : 1.35)) * rng.range(0.9, 1.14)
          const bR0 = headR * rng.range(0.88, 1.08)
          let chosen = null
          for (const sc of [1, 0.82, 0.68]) {
            for (const da of [0, 0.45, -0.45, 0.9, -0.9]) {
              const rA = ra + da, dTry = out(rA, tilt)
              const gTry = isNod ? norm([Math.cos(rA) * 0.42, -0.9, Math.sin(rA) * 0.42]) : norm(add(dTry, [0, 0.25, 0]))
              const st = stalkPath(tip.p, dTry, gTry, pedL, 2.2, 6)
              const lowSafe = isNod && st.end[1] < bR0 * sc * 1.95
              const bDir = isNod
                ? norm([Math.cos(rA) * (lowSafe ? 0.78 : 0.25), lowSafe ? -0.58 : -0.96, Math.sin(rA) * (lowSafe ? 0.78 : 0.25)])
                : st.dir
              const bf = frame(st.end, bDir)
              const cloud = bloomSpheres(bf, bR0 * sc, spec)
              if (space.fits(cloud, limb) || (k === 0 && sc < 0.75)) {
                chosen = { st, bf, bR: bR0 * sc, cloud }
                break
              }
            }
            if (chosen) break
          }
          if (!chosen) continue
          space.add(chosen.cloud)
          drawPedicelPath(ctx, m, chosen.st, tip.r * 0.45, tip.flex, tip.phase)
          const open = k === nRays - 1 && nRays > 3 ? rng.range(0.2, 0.48) : rng.range(0.78, 1)
          drawParametricBloom(ctx, m, chosen.bf, chosen.bR, spec, tip.flex, tip.phase + k * 0.05, open, lod)
        }
      } else if (tag.cascade) {
        const nC = tag.count ?? 4
        const lod = nC * totalLimbs > 12 ? 0.6 : 0.8
        for (let k = 0; k < nC; k++) {
          const t = mix(0.4, 0.98, k / Math.max(1, nC - 1))
          const q = nodeAt(limb, t), side = around(q.dir, tag.a + k * GOLDEN)
          const outD = norm(add(mul(side, 0.8), [0, 0.6, 0]))
          const st = stalkPath(q.p, outD, norm(add(outD, [0, 0.4, 0])), H * 0.09, 2.2, 6)
          const bR = headR * mix(1.04, 0.72, k / nC), bf = frame(st.end, st.dir)
          for (const sc of [1, 0.78, 0.62]) {
            const cloud = bloomSpheres(bf, bR * sc, spec)
            if (space.fits(cloud, limb)) {
              space.add(cloud)
              drawPedicelPath(ctx, m, st, Math.max(q.r * 0.5, H * 0.008), q.flex, q.phase)
              const open = k === nC - 1 ? rng.range(0.15, 0.42) : rng.range(0.68, 1)
              drawParametricBloom(ctx, m, bf, bR * sc, spec, q.flex, q.phase + k * 0.06, open, lod)
              break
            }
          }
        }
      } else {
        // Terminal bloom on solitary / capitulum / shrub / standard / rosette limb!
        const lod = totalLimbs > 6 ? 0.66 : totalLimbs > 3 ? 0.82 : 1.0
        const open = tag.open ?? 1
        const bDir = (spec.mode === 'poppy' && open < 0.35)
          ? norm([tip.dir[0] * 0.5, -0.82, tip.dir[2] * 0.5])
          : norm(add(mul(tip.dir, 0.68), [0, 0.52, 0]))
        const bf = frame(tip.p, bDir)
        const bR0 = headR * (tag.scale ?? 1)
        let drawn = false
        for (const sc of [1, 0.84, 0.68, 0.52]) {
          const cloud = bloomSpheres(bf, bR0 * sc, spec)
          if (space.fits(cloud, limb) || idx === 1) {
            space.add(cloud)
            drawParametricBloom(ctx, m, bf, bR0 * sc, spec, tip.flex, tip.phase + idx * 0.05, sc < 0.6 ? 0.14 : open, lod)
            drawn = true
            break
          }
        }
        if (!drawn) {
          // Draw a compact tight furled bud that stays safely clear of neighbors!
          const bR = bR0 * 0.32
          const cloud = bloomSpheres(bf, bR, spec)
          if (space.fits(cloud, limb)) {
            space.add(cloud)
            drawParametricBloom(ctx, m, bf, bR, spec, tip.flex, tip.phase + idx * 0.05, 0.08, lod)
          }
        }
      }
    }

    // ---- 4. LUSH BOTANICAL FOLIAGE (placed AFTER blooms with `space` clearance -> ZERO clipping & ZERO tears!) ----
    const basalCount = spec.foliageCount ?? (inf === 'rosette' ? 11 : foliage === 'sword' || foliage === 'paddle' ? 9 : 10)
    const maxBasalMul = (inf === 'bellcluster' || arch === 'heliconia') ? 0.86 : 1.0
    drawBasalFoliage(ctx, m, [0, 0, 0], H, foliage, basalCount, space, Math.max(maxStemFootR + stemR * 1.4, H * 0.052), maxBasalMul)

    const leafDensity = inf === 'panicle' || arch === 'banksia' || arch === 'protea' || foliage === 'lance' ? 1.1 : inf === 'rosette' ? 0.5 : 0.72
    for (const l of sk.limbs) {
      if (foliage !== 'sword' || l.depth > 0) drawStemLeaves(ctx, m, l, H, foliage, leafDensity, space)
    }

    m.at()
  }
}
