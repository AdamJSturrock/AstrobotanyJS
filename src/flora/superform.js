// 3D Gielis Superformula, Ernst Haeckel Skeletal Lattice & Sculptural Colony Engine.
// Builds high-relief superformula tests, lacy open silica cages, split thick-walled geodes & bivalves,
// logarithmic ammonite coils, areole-spined star cacti, fluted gourds, and multi-plan botanical colonies.
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const outDir = (a, tilt) => [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]

// Closed-base sculpted profiles (ring 0 at [0, 0] or slightly embedded so contact distance = 0.000)
const PROF_NEEDLE = [[0, -0.06], [0.52, 0.0], [0.68, 0.14], [0.42, 0.45], [0.22, 1.9], [0.10, 4.2], [0.03, 6.2], [0, 7.2]]
const PROF_SPICULE = [[0, -0.05], [0.38, 0.04], [0.22, 1.4], [0.09, 3.3], [0, 4.6]]
const PROF_THORN = [[0, -0.06], [0.72, 0.05], [0.56, 0.45], [0.30, 1.6], [0.11, 3.0], [0, 3.9]]
const PROF_HORN = [[0, -0.05], [0.85, 0.08], [0.65, 0.55], [0.35, 1.25], [0.12, 1.85], [0, 2.2]]
const PROF_AREOLE = [[0, -0.04], [0.92, 0.05], [1.0, 0.28], [0.72, 0.52], [0, 0.6]]
const PROF_CUP = [[0, -0.05], [0.68, 0.08], [1.0, 0.65], [1.08, 1.0], [0.85, 1.05], [0.66, 0.72], [0.32, 0.36], [0, 0.28]]
const PROF_PLATE = [[0, -0.04], [0.85, 0.06], [1.05, 0.22], [0.82, 0.40], [0.35, 0.48], [0, 0.50]]
const PROF_CRYSTAL = [[0, -0.08], [0.82, 0.0], [0.92, 0.85], [0.84, 2.15], [0.44, 2.75], [0, 3.35]]
const PROF_PEARL = [[0, -0.04], [0.64, 0.16], [0.98, 0.64], [1.0, 1.05], [0.82, 1.60], [0.42, 1.92], [0, 2.04]]

/**
 * True Gielis 2D superformula radius:
 *   r(theta) = ( |cos(m * theta / 4) / a|^n2 + |sin(m * theta / 4) / b|^n3 )^(-1 / n1)
 */
export function superRadius(theta, m, n1, n2, n3, a = 1, b = 1) {
  const aa = Math.max(1e-4, Math.abs(a))
  const bb = Math.max(1e-4, Math.abs(b))
  const en1 = Math.abs(n1) < 1e-3 ? (n1 < 0 ? -1e-3 : 1e-3) : n1
  const t = m * theta * 0.25
  let c = Math.abs(Math.cos(t)) / aa
  let s = Math.abs(Math.sin(t)) / bb
  if (n2 <= 0 && c < 1e-5) c = 1e-5
  if (n3 <= 0 && s < 1e-5) s = 1e-5
  const t1 = c === 0 ? 0 : Math.pow(c, n2)
  const t2 = s === 0 ? 0 : Math.pow(s, n3)
  const sum = t1 + t2
  if (!Number.isFinite(sum) || sum <= 1e-9) return 0.1
  const r = Math.pow(sum, -1 / en1)
  if (!Number.isFinite(r)) return 0.1
  return clamp(r, 0.1, 2.15)
}

/** Set exact zero-tear frame & pivot on PlantMesh `m`. */
function applyAnchor(m, f, R, anim = {}) {
  const worldRoot = anim.worldRoot ?? [0, 0, 0]
  const bindFlex = anim.bindFlex ?? 0
  const bindPhase = anim.bindPhase ?? 0
  const isPart = anim.part ?? false
  m.at(f, R)
  m.r = [worldRoot[0], worldRoot[1], worldRoot[2], 0, 1, 0]
  m.part = isPart ? 1 : 0
  m.held = true
  m.bind(bindFlex, bindPhase).flex(0)
}

/** Precompute normalized bounds + high-relief position evaluator for a 3D superformula shell. */
function measureShell(spec) {
  const [m1, n11, n12, n13, a1 = 1, b1 = 1] = spec.s1 ?? [5, 1, 1, 1]
  const [m2, n21, n22, n23, a2 = 1, b2 = 1] = spec.s2 ?? [2, 1.8, 1.8, 1.8]
  const [sx, sy, sz] = spec.scale ?? [1, 1, 1]
  const twist = spec.twist ?? 0
  const sculpt = spec.sculpt ?? 'fluted'
  const ribCount = Math.max(3, Math.round(spec.flutes ?? m1))
  const fluteAmp = spec.fluteAmp ?? (sculpt === 'fluted' || sculpt === 'cactus' ? 0.16 : sculpt === 'ribbed' ? 0.13 : 0.06)
  const terraceFreq = spec.terraceFreq ?? (sculpt === 'terraced' ? 7 : sculpt === 'sutured' ? 6 : 0)
  const terraceAmp = spec.terraceAmp ?? (terraceFreq ? 0.075 : 0)
  const poreFreq = spec.poreFreq ?? (sculpt === 'pored' || sculpt === 'hexCrater' ? 4.4 : 0)
  const poreDepth = spec.poreDepth ?? (sculpt === 'hexCrater' ? 0.14 : sculpt === 'pored' ? 0.11 : 0)
  const spikes = spec.spikes ?? 0, spikeAmp = spec.spikeAmp ?? 0
  const seedOff = spec.seedOff ?? 1.7
  const waist = spec.waist ?? 0 // hourglass bottle-gourd pinch
  const flare = spec.rimFlare ?? 0

  const evalField = (u, v) => {
    const theta = u * TAU - Math.PI
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const twistA = twist * (v - 0.5) * TAU
    const r1 = superRadius(theta + twistA, m1, n11, n12, n13, a1, b1)
    const r2 = superRadius(phi, m2, n21, n22, n23, a2, b2)

    // Primary meridian ribs & deep valleys
    const ribCos = Math.cos((theta + twistA * 0.55) * ribCount * 0.5)
    const ribSharp = Math.pow(Math.abs(ribCos), sculpt === 'cactus' ? 5 : sculpt === 'ribbed' ? 7 : 4)
    const valley = 1 - ribSharp
    let mod = 1
    let relief = 0 // -1 deep recess .. +1 raised crest

    if (sculpt === 'cactus') {
      mod += fluteAmp * (ribSharp * 1.15 - valley * 0.55) * Math.pow(cp, 0.7)
      // Subtle transverse areole notches along ribs
      const notch = Math.sin(v * 22) * 0.018 * ribSharp * cp
      mod += notch
      relief = ribSharp * 0.85 - valley * 0.65
    } else if (sculpt === 'fluted' || sculpt === 'ribbed') {
      mod += fluteAmp * (ribSharp - 0.42 * valley) * Math.pow(cp, 0.8)
      relief = ribSharp * 0.8 - valley * 0.55
    } else if (sculpt === 'pored' || sculpt === 'hexCrater') {
      const ux = cp * Math.cos(theta), uy = sp, uz = cp * Math.sin(theta)
      const [f1, f2] = cells(ux * poreFreq + seedOff, uy * poreFreq + seedOff * 0.7, uz * poreFreq - seedOff * 0.4)
      const pit = smooth(0.38, 0.10, f1)
      const rim = smooth(0.14, 0.0, f2 - f1)
      mod += (rim * 0.08 - pit * poreDepth) * (0.25 + 0.75 * cp)
      mod += fluteAmp * (ribSharp - 0.35) * cp
      relief = rim * 0.85 - pit * 1.05
    } else if (sculpt === 'terraced' || sculpt === 'sutured') {
      const wave = sculpt === 'sutured' ? Math.sin(v * Math.PI * terraceFreq + 0.65 * Math.sin(theta * ribCount)) : Math.sin(v * Math.PI * terraceFreq)
      const stepCrest = Math.pow(0.5 + 0.5 * wave, 2.2)
      mod += terraceAmp * (stepCrest - 0.45) * (0.35 + 0.65 * cp)
      mod += fluteAmp * (ribSharp - 0.35) * cp
      relief = (stepCrest - 0.5) * 0.9 + (ribSharp - 0.45) * 0.5
    } else if (sculpt === 'horned') {
      mod += fluteAmp * (ribSharp - 0.4) * cp
      const wart = Math.pow(Math.max(0, Math.cos((theta + twistA * 0.4) * ribCount) * Math.sin(v * Math.PI * 7)), 4) * cp
      mod += 0.14 * wart
      relief = ribSharp * 0.6 + wart * 0.9 - valley * 0.45
    } else if (sculpt === 'faceted') {
      const bevel = Math.pow(Math.abs(Math.sin(v * Math.PI * Math.max(2, Math.round(m2)))), 0.7)
      mod += 0.06 * (ribSharp - 0.3) * bevel
      relief = ribSharp * 0.75 - 0.25
    }

    if (spikes && spikeAmp) {
      const spk = Math.pow(Math.abs(Math.sin(theta * spikes * 0.5) * Math.cos(phi * spikes * 0.5)), 2.6)
      mod += spikeAmp * spk
      relief += spk * 0.7
    }
    if (waist > 0) {
      // Bottle gourd / calabash double-bulb hourglass silhouette
      const pinch = Math.exp(-Math.pow((v - 0.56) * 5.2, 2))
      mod *= 1 - waist * pinch * 0.52
    }
    if (flare > 0) {
      mod *= 1 + flare * smooth(0.65, 0.96, v) * 0.35
    }

    const rr = r1 * r2 * Math.max(0.22, mod)
    const x = rr * cp * Math.cos(theta) * sx
    const y = r2 * sp * sy * (1 + (mod - 1) * 0.22)
    const z = rr * cp * Math.sin(theta) * sz
    return { p: [x, y, z], relief: clamp(relief, -1, 1), ribSharp, valley }
  }

  let maxR = 1e-4, minY = Infinity, maxY = -Infinity
  for (let j = 0; j <= 16; j++) {
    for (let i = 0; i < 32; i++) {
      const { p } = evalField(i / 32, j / 16)
      const d = Math.hypot(p[0], p[1], p[2])
      if (d > maxR) maxR = d
      if (p[1] < minY) minY = p[1]
      if (p[1] > maxY) maxY = p[1]
    }
  }
  return { evalField, normK: 1 / maxR, minY: minY / maxR, maxY: maxY / maxR, m1, m2, ribCount }
}

/**
 * High-relief 3D Gielis Superformula Shell with organic `ctx.mark()` texturing, deep crevice AO,
 * restrained focal glow, optional recessed crater/inner core, and zero-tear surface ornaments.
 */
export function drawSuperShell(ctx, m, f, R, spec, anim = {}) {
  const { pal, lit, rng } = ctx
  const anchor = spec.anchor ?? anim.anchor ?? 'base'
  const crater = clamp(spec.crater ?? 0, 0, 0.85)
  const glass = !!spec.glass
  const facet = !!spec.facet
  const sculpt = spec.sculpt ?? 'fluted'
  const pearl = spec.pearl ?? (glass ? 0.52 : facet ? 0.42 : 0.14)
  const gloss = spec.gloss ?? (glass ? 0.90 : facet ? 0.86 : sculpt === 'cactus' ? 0.34 : 0.54)
  const soft = spec.soft ?? (glass ? 0.78 : sculpt === 'cactus' ? 0.28 : 0.38)
  const toneShift = anim.toneShift ?? 0
  const grounded = !spec.drift
  const seedOff = spec.seedOff ?? 1.7

  const info = measureShell(spec)
  const yOff = anchor === 'base' ? -info.minY - 0.015 : 0
  const spanY = Math.max(0.28, info.maxY - info.minY)

  const evalAll = (u, v) => {
    const res = info.evalField(u, v)
    let x = res.p[0] * info.normK
    let y = res.p[1] * info.normK + yOff
    let z = res.p[2] * info.normK
    let inCrater = 0
    if (crater > 0 && v > 0.66) {
      inCrater = smooth(0.66, 1, v)
      y -= Math.pow(inCrater, 1.3) * crater * spanY * 0.56
    }
    return { p: [x, y, z], relief: res.relief, ribSharp: res.ribSharp, valley: res.valley, inCrater }
  }

  const evalSample = (u, v) => {
    const a0 = evalAll(u, v)
    const eps = 0.014
    const pu = sub(evalAll((u + eps) % 1, v).p, evalAll((u - eps + 1) % 1, v).p)
    const pv = sub(evalAll(u, Math.min(0.99, v + eps)).p, evalAll(u, Math.max(0.01, v - eps)).p)
    const cr = cross(pv, pu)
    const n = len(cr) > 1e-6 ? norm(cr) : norm([a0.p[0], a0.p[1] - yOff, a0.p[2]])
    return { ...a0, n }
  }

  applyAnchor(m, f, R, anim)
  const shellStart = m.n

  // Crisp column alignment to lobe count
  const mInt = Math.max(3, Math.round(info.m1))
  let nu = facet
    ? Math.max(6, mInt * (ctx.detail > 0.45 ? 2 : 1))
    : Math.max(info.ribCount * 3, ctx.k(40, 18))
  if (facet && nu < 8) nu *= 2
  const nv = facet ? ctx.k(14, 7) : ctx.k(24, 11)

  // 1) Optional inner luminous core / crystal / berry inside glass or cratered shells (bridged 0.000 to base pole!)
  if (spec.core && !anim.noCore) {
    const coreY = anchor === 'base' ? spanY * 0.50 : 0
    const stemBot = anchor === 'base' ? (info.minY + yOff) : info.minY
    const coreBot = coreY - 0.24
    const midY = mix(stemBot, coreBot, 0.5)
    tube(m, [[0, stemBot, 0], [0, mix(stemBot, midY, 0.5), 0], [0, midY, 0], [0, mix(midY, coreBot, 0.5), 0], [0, coreBot, 0]], {
      sides: 5, cap: 'none', keepRoot: true,
      radius: t => (t < 0.02 || t > 0.98) ? 0.003 : 0.055,
      paint: t => m.flex(0).skin(0.35, 0.55, 0.1).ink(pal.base, 0.5 + 0.3 * t).glow(),
    })
    if (spec.core === 'crystal') {
      drawLocalCrystalCluster(ctx, m, [0, coreBot, 0], UP, 0.30, 5, seedOff)
    } else if (spec.core === 'star') {
      turned(m, [0, coreBot, 0], UP, 0.28, PROF_PEARL, {
        sides: 10,
        section: a => 0.62 + 0.48 * Math.abs(Math.cos(a * 2.5)),
        paint: v => m.flex(0).skin(0.62, 0.92, 0.35).ink(mixc(pal.throat, pal.tip, v), 0.75 + 0.25 * v).glow(pal.glow2, (0.48 + v * 0.48) * lit),
      })
    } else {
      turned(m, [0, coreBot, 0], UP, 0.28, PROF_PEARL, {
        sides: ctx.sides(10),
        paint: v => m.flex(0).skin(0.68, 0.94, 0.45).ink(mixc(pal.throat, pal.tip, 0.35 + v * 0.55), 0.7 + 0.3 * v).glow(pal.glow2, (0.45 + v * 0.48) * lit),
      })
    }
  }

  // 2) Main sculpted 3D Superformula Surface — REAL 3D lighting, ctx.mark(), crevice AO, restrained focal glow!
  surface(m, nu, nv, (u, v) => evalAll(u, v).p, {
    loop: true,
    glass,
    paint: (u, v, p, n) => {
      const s = evalAll(u, v)
      const wP = m.world(p)
      const micro = fbm(wP[0] * 11 / ctx.height + seedOff, wP[1] * 11 / ctx.height, wP[2] * 11 / ctx.height, 3)
      const sunUp = clamp(n[1] * 0.5 + 0.5)

      // Rich colour stratification: deep dark valleys -> mid flanks -> pale rimmed crests
      const darkBase = shade(pal.base, 0.58)
      const midTone = glass
        ? pal.discAt(clamp(0.28 + v * 0.52 + toneShift + micro * 0.14))
        : sculpt === 'cactus' || sculpt === 'fluted' || sculpt === 'horned'
          ? pal.stemAt(clamp(0.20 + v * 0.56 + toneShift + micro * 0.16))
          : pal.backAt(clamp(0.18 + v * 0.58 + toneShift + micro * 0.16))
      const flankCol = mixc(darkBase, midTone, clamp(0.32 + 0.68 * (s.relief * 0.5 + 0.5)))
      const crestCol = mixc(flankCol, pal.rim, clamp(smooth(0.22, 0.95, s.relief) * 0.58 + (facet ? 0.18 : 0)))
      const craterCol = s.inCrater > 0.05 ? mixc(crestCol, pal.throat, smooth(0.15, 0.9, s.inCrater) * 0.82) : crestCol
      const marked = ctx.mark(craterCol, wP, clamp(v * 0.85 + 0.1))

      // Strong 3D crevice ambient occlusion (valleys & pores drop to 0.28..0.44!)
      const gAO = grounded ? ctx.ground(wP) : 1
      const reliefAO = clamp(0.46 + 0.54 * smooth(-0.75, 0.65, s.relief), 0.28, 1.0)
      const craterAO = s.inCrater > 0 ? mix(1, 0.42, smooth(0.1, 0.72, s.inCrater)) : 1
      const ao = clamp(reliefAO * (0.72 + 0.28 * sunUp) * craterAO * gAO, 0.25, 1.0)

      // STRICTLY RESTRAINED GLOW: ZERO on broad outer shells! Only deep crater throat, razor fissures, or hex polyp pits
      let gAmt = 0
      let gCol = pal.glow2
      if (s.inCrater > 0.48) {
        gAmt = smooth(0.48, 0.95, s.inCrater) * 0.78 * lit
      } else if (sculpt === 'hexCrater' && s.relief < -0.58) {
        gAmt = smooth(-0.58, -0.95, s.relief) * 0.72 * lit
      } else if (spec.fissureGlow) {
        const a = u * TAU - Math.PI
        const tw = (spec.twist ?? 0) * (v - 0.5) * TAU
        const crack = Math.pow(Math.abs(Math.sin((a + tw * 0.5) * info.ribCount * 0.5)), 30) * Math.sin(v * Math.PI)
        gAmt = crack * 0.72 * lit
        gCol = pal.glow
      } else if (glass) {
        gAmt = smooth(0.84, 1.0, s.ribSharp) * 0.10 * lit
        gCol = pal.glow
      }

      m.flex(0).skin(soft, clamp(gloss + s.relief * 0.15), pearl).ink(marked, ao)
      if (gAmt > 0.015) m.glow(gCol, gAmt); else m.glow()
    },
  })

  // 3) High-Craft Surface Ornaments (anchored inside exact shell vertices for 0.000 contact & zero-tear!)
  const orn = anim.noOrnaments ? null : spec.ornament
  if (orn) {
    const gridSite = (uRaw, vRaw) => {
      const iu = ((Math.round(uRaw * nu) % nu) + nu) % nu
      const iv = clamp(Math.round(vRaw * nv), grounded ? Math.max(2, Math.ceil(nv * 0.24)) : 2, nv - 2)
      const s = evalSample(iu / nu, iv / nv)
      if (grounded && m.world(s.p)[1] < ctx.height * 0.025) return null
      return s
    }

    if (orn === 'areoles') {
      // Sculpted desert cactus areole tufts along every rib crest with radiating needle spine fans (ZERO glow!)
      const ribs = info.ribCount
      const isHero = R > ctx.height * 0.24
      const tiers = ctx.detail > 0.45 ? (isHero ? 5 : 3) : (isHero ? 3 : 2)
      const tw = spec.twist ?? 0
      for (let rIdx = 0; rIdx < ribs; rIdx++) {
        for (let tIdx = 0; tIdx < tiers; tIdx++) {
          const vT = mix(0.24, 0.84, tIdx / Math.max(1, tiers - 1))
          const twistA = tw * (vT - 0.5) * TAU
          const theta = (rIdx / ribs) * TAU - twistA * 0.55
          const uT = ((theta + Math.PI) / TAU % 1 + 1) % 1
          const s = gridSite(uT, vT)
          if (!s) continue
          const baseP = mad(s.p, s.n, -0.02)
          // Woolly pale felt areole cushion
          turned(m, baseP, s.n, 0.068, PROF_AREOLE, {
            sides: ctx.detail > 0.45 ? 6 : 5,
            paint: q => m.flex(0).skin(0.22, 0.18, 0).ink(mixc(pal.rim, [0.92, 0.88, 0.78], 0.55), 0.65 + 0.35 * q).glow(),
          })
          // Radiating fan of crisp dark/amber cactus needles
          const spines = ctx.detail > 0.45 ? (isHero ? 4 : 3) : (isHero ? 3 : 2)
          const px = perp(s.n), pz = cross(s.n, px)
          for (let k = 0; k < spines; k++) {
            const ang = (k / spines) * TAU + rIdx * 0.7 + tIdx * 0.5
            const spread = k === 0 ? 0.18 : 0.68
            const sd = norm(add(mul(s.n, Math.cos(spread)), mul(add(mul(px, Math.cos(ang)), mul(pz, Math.sin(ang))), Math.sin(spread))))
            const spSz = (k === 0 ? 0.052 : 0.038) * (spec.spineScale ?? 1)
            turned(m, baseP, sd, spSz, PROF_SPICULE, {
              sides: 3,
              paint: q => m.flex(0).skin(0.18, 0.55, 0.08).ink(mixc(shade(pal.base, 0.65), pal.rim, 0.25 + q * 0.6), 0.55 + 0.45 * q).glow(),
            })
          }
        }
      }
    } else if (orn === 'urchinSpines') {
      // Rhythmic Ernst Haeckel / Cidaris meridian rows of primary banded spines + secondary spine collar + boss buttons!
      const ribs = info.ribCount
      const isHero = R > ctx.height * 0.22
      const rows = ctx.detail > 0.45 ? (isHero ? 5 : 3) : (isHero ? 3 : 2)
      const spScale = spec.spineScale ?? 1
      const tw = spec.twist ?? 0
      for (let rIdx = 0; rIdx < ribs; rIdx++) {
        for (let j = 0; j < rows; j++) {
          const vT = mix(grounded ? 0.28 : 0.16, 0.88, j / Math.max(1, rows - 1))
          const twistA = tw * (vT - 0.5) * TAU
          const theta = (rIdx / ribs) * TAU - twistA * 0.55
          const uT = ((theta + Math.PI) / TAU % 1 + 1) % 1
          const s = gridSite(uT, vT)
          if (!s) continue
          const dir = grounded && s.n[1] < -0.05 ? norm([s.n[0], 0.16, s.n[2]]) : s.n
          const baseP = mad(s.p, dir, -0.03)
          const isPrimary = j > 0 && j < rows - 1
          // Sculpted calcareous boss tubercle at spine socket
          turned(m, baseP, dir, 0.068, PROF_AREOLE, {
            sides: 6,
            paint: q => m.flex(0).skin(0.28, 0.55, 0.12).ink(mixc(shade(pal.base, 0.65), pal.rim, q * 0.7), 0.45 + 0.5 * q).glow(),
          })
          // Primary long banded spine
          const sz = (isPrimary ? 0.145 : 0.095) * spScale * mix(0.84, 1.22, ((rIdx * 7 + j * 3) * 0.618) % 1)
          turned(m, baseP, dir, sz, isPrimary ? PROF_NEEDLE : PROF_SPICULE, {
            sides: isPrimary ? 5 : 4,
            paint: q => {
              const band = 0.5 + 0.5 * Math.sin(q * 22 + rIdx)
              const col = mixc(shade(pal.backAt(0.18 + q * 0.45), 0.68), pal.rim, q * 0.45 + band * 0.35)
              m.flex(0).skin(0.28, 0.78, pearl + 0.15).ink(col, 0.45 + 0.55 * q)
              if (isPrimary && q > 0.85) m.glow(pal.glow2, smooth(0.85, 1, q) * 0.55 * lit); else m.glow()
            },
          })
          // Flanking shorter secondary spicule on alternating rows
          if (isHero && (rIdx + j) % 2 === 0) {
            const px = perp(dir)
            const sDir = norm(add(dir, mul(px, 0.42)))
            turned(m, baseP, sDir, 0.064 * spScale, PROF_SPICULE, {
              sides: 3,
              paint: q => m.flex(0).skin(0.26, 0.68, 0.12).ink(mixc(shade(pal.base, 0.7), pal.backAt(0.5), q), 0.45 + 0.5 * q).glow(),
            })
          }
        }
      }
    } else if (orn === 'thorns') {
      // Crown-of-thorns diadem ring of curved armored thorns around crater rim + lower flanks
      const rings = 2
      const perRing = Math.max(6, Math.round(info.ribCount * (ctx.detail > 0.45 ? 1.5 : 1)))
      for (let rk = 0; rk < rings; rk++) {
        const vT = rk === 0 ? 0.64 : 0.42
        for (let i = 0; i < perRing; i++) {
          const s = gridSite((i + rk * 0.5) / perRing, vT)
          if (!s) continue
          const dir = norm(add(s.n, mul(UP, rk === 0 ? 0.45 : 0.1)))
          const sz = (rk === 0 ? 0.11 : 0.085) * (spec.spineScale ?? 1)
          turned(m, mad(s.p, dir, -0.03), dir, sz, PROF_THORN, {
            sides: 5,
            paint: q => {
              const col = mixc(shade(pal.base, 0.6), mixc(pal.discAt(0.55), pal.tip, q), 0.35 + q * 0.65)
              m.flex(0).skin(0.32, 0.72, 0.2).ink(col, 0.45 + 0.55 * q)
              if (q > 0.85) m.glow(pal.glow2, smooth(0.85, 1, q) * 0.6 * lit); else m.glow()
            },
          })
        }
      }
    } else if (orn === 'horns') {
      // Kiwano / horned melon conical rind tubercles along flute crests (ZERO glow!)
      const ribs = info.ribCount
      const rows = ctx.detail > 0.45 ? 4 : 3
      for (let rIdx = 0; rIdx < ribs; rIdx++) {
        for (let j = 0; j < rows; j++) {
          const s = gridSite((rIdx + (j % 2) * 0.5) / ribs, mix(0.28, 0.80, j / Math.max(1, rows - 1)))
          if (!s) continue
          turned(m, mad(s.p, s.n, -0.025), s.n, 0.085 * mix(0.8, 1.2, (rIdx + j) % 2), PROF_HORN, {
            sides: 5,
            paint: q => m.flex(0).skin(0.32, 0.52, 0.06).ink(mixc(pal.stemAt(0.35), pal.rim, 0.2 + q * 0.7), 0.5 + 0.5 * q).glow(),
          })
        }
      }
    } else if (orn === 'cups') {
      // Sculpted polyp/barnacle craters with dark exterior and tiny luminous inner heart
      const count = Math.max(6, Math.round((spec.ornamentCount ?? 12) * (0.5 + 0.5 * ctx.detail)))
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.34, 0.82, (i + 0.5) / count))
        if (!s) continue
        turned(m, mad(s.p, s.n, -0.025), s.n, 0.14, PROF_CUP, {
          sides: ctx.sides(7),
          paint: q => {
            const inside = q > 0.62
            const col = inside ? pal.throat : mixc(shade(pal.base, 0.65), pal.backAt(0.55), q)
            m.flex(0).skin(0.36, 0.58, 0.15).ink(col, inside ? 0.85 : 0.48 + 0.45 * q)
            if (q > 0.78) m.glow(pal.glow2, smooth(0.78, 1, q) * 0.75 * lit); else m.glow()
          },
        })
      }
    } else if (orn === 'plates') {
      // Armored overlapping beveled plates (ZERO glow on plates!)
      const count = Math.max(6, Math.round((spec.ornamentCount ?? 12) * (0.5 + 0.5 * ctx.detail)))
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.34, 0.82, (i + 0.5) / count))
        if (!s) continue
        const dir = norm(add(s.n, mul(UP, 0.3)))
        turned(m, mad(s.p, dir, -0.03), dir, 0.21, PROF_PLATE, {
          sides: 5,
          paint: q => m.flex(0).skin(0.28, 0.78, 0.35).ink(mixc(shade(pal.base, 0.6), pal.backAt(0.45 + q * 0.4), q), 0.45 + 0.55 * q).glow(),
        })
      }
    } else if (orn === 'cilia' || orn === 'tendrils') {
      const isTendril = orn === 'tendrils'
      const count = Math.max(5, Math.round((spec.ornamentCount ?? (isTendril ? 9 : 16)) * (0.5 + 0.5 * ctx.detail)))
      const ph0 = anim.bindPhase ?? 0
      for (let i = 0; i < count; i++) {
        const vT = isTendril ? (spec.drift ? 0.36 : 0.52) : mix(0.36, 0.86, (i + 0.5) / count)
        const s = gridSite(isTendril ? i / count : (i * GOLDEN / TAU) % 1, vT)
        if (!s) continue
        const ph = (ph0 + i * 0.11) % 1
        const L = isTendril ? (spec.drift ? 1.15 : 0.78) : 0.34
        const dir = isTendril ? norm([s.n[0] * 0.85, spec.drift ? -0.78 : -0.22, s.n[2] * 0.85]) : s.n
        const side = norm(perp(dir))
        const pts = []
        const segs = isTendril ? 6 : 4
        for (let j = 0; j <= segs; j++) {
          const t = j / segs
          const curl = Math.sin(t * Math.PI * 1.6 + i * 1.3) * (isTendril ? 0.16 : 0.05) * t
          pts.push(add(mad(s.p, s.n, -0.025), add(mul(dir, t * L), mul(side, curl))))
        }
        tube(m, pts, {
          sides: 4, cap: 'point', keepRoot: true,
          radius: t => mix(isTendril ? 0.044 : 0.032, 0.009, t),
          paint: t => {
            m.flex(isTendril ? 0.14 : 0.07, t, ph).skin(0.55, 0.65, 0.18).ink(pal.threadAt(0.25 + t * 0.65), 0.55 + 0.45 * t)
            if (t > 0.72) m.glow(pal.glow2, smooth(0.72, 1, t) * 0.68 * lit); else m.glow()
          },
        })
      }
    }
  }

  m.markRole(shellStart, ROLE.STEM)
  m.at()
  return { spanY, minY: info.minY + yOff, maxY: info.maxY + yOff }
}

/** Local-space crystal cluster helper (inherits current m.at frame & anchor!). */
function drawLocalCrystalCluster(ctx, m, baseP, upDir, scale, count, seedOff = 0) {
  const { pal, lit } = ctx
  const f = frame(baseP, upDir)
  // Solid mineral matrix base uniting every crystal prism in rings 0/1/2 with 0.000 contact!
  turned(m, mad(baseP, upDir, -scale * 0.08), upDir, scale * 0.74, PROF_AREOLE, {
    sides: 7,
    paint: q => m.flex(0).skin(0.32, 0.62, 0.25).ink(shade(pal.throat, 0.68), 0.5 + 0.4 * q).glow(),
  })
  for (let i = 0; i < count; i++) {
    const a = i * GOLDEN + seedOff
    const ring = i === 0 ? 0 : i < Math.ceil(count * 0.45) ? 1 : 2
    const tilt = ring === 0 ? 0.05 : ring === 1 ? mix(0.22, 0.48, ((i * 0.73 + seedOff) % 1)) : mix(0.52, 0.92, ((i * 0.59 + seedOff) % 1))
    const radOff = ring === 0 ? 0 : ring === 1 ? scale * 0.35 : scale * 0.62
    const dir = norm(add(mul(f.y, Math.cos(tilt)), mul(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), Math.sin(tilt))))
    const sz = scale * (ring === 0 ? 1.12 : ring === 1 ? mix(0.62, 0.92, ((i * 0.41 + seedOff) % 1)) : mix(0.36, 0.62, ((i * 0.83 + seedOff) % 1)))
    const p0 = mad(add(baseP, add(mul(f.x, Math.cos(a) * radOff), mul(f.z, Math.sin(a) * radOff))), dir, -sz * 0.22)
    turned(m, p0, dir, sz, PROF_CRYSTAL, {
      sides: 6,
      paint: q => {
        const deepBase = shade(pal.throat, 0.65)
        const midCrystal = pal.discAt(clamp(0.38 + (i % 3) * 0.14 + q * 0.42))
        const col = mixc(deepBase, mixc(midCrystal, pal.tip, q * 0.75), 0.25 + q * 0.75)
        m.flex(0).skin(0.56, 0.98, 0.64).ink(col, 0.58 + 0.42 * q)
        if (q > 0.22) m.glow(pal.glow2, smooth(0.22, 0.95, q) * 0.76 * lit); else m.glow()
      },
    })
  }
}

/**
 * True Ernst Haeckel Open Silica Lattice Skeleton (`drawHaeckelCage`):
 * Sculpted meridian arches + wavy superformula equatorial/tropical rings + contrasting dark/lit inner core
 * + radial silica bridge spokes + dramatic multi-tiered primary & secondary needle spines!
 */
export function drawHaeckelCage(ctx, m, f, R, spec, anim = {}) {
  const { pal, lit } = ctx
  const start = m.n
  applyAnchor(m, f, R, anim)

  const ribs = Math.max(4, Math.min(10, Math.round(spec.cageRibs ?? spec.s1?.[0] ?? 6)))
  const [m1, n11, n12, n13] = spec.s1 ?? [ribs, 0.5, 1.35, 1.35]
  const [sx, sy, sz] = spec.scale ?? [1, 1, 1]
  const twist = spec.twist ?? 0
  const glass = !!spec.glass
  const coreScale = spec.coreScale ?? 0.42
  const spineLen = spec.spineLen ?? 0.85
  const ringCount = spec.ringCount ?? 2
  const openBottom = !!spec.openBottom
  const tripod = spec.tripod ?? 0
  const trails = spec.trails ?? 0
  const seedOff = spec.seedOff ?? 2.3
  const baseShiftY = (spec.anchor ?? (spec.drift ? 'center' : 'base')) === 'base' ? sy : 0

  // Profile point on outer Haeckel cage (normalized to ~1; shifted +sy when anchored at base!)
  const cagePt = (theta, v) => {
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const tw = twist * (v - 0.5) * TAU * 0.5
    const r1 = 0.68 + 0.32 * clamp(superRadius(theta + tw, m1, n11, n12, n13), 0.35, 1.45)
    const rr = r1 * (openBottom ? mix(1.18, 0.96, smooth(0, 0.5, v)) : 1)
    return [rr * cp * Math.cos(theta) * sx, sp * sy + baseShiftY, rr * cp * Math.sin(theta) * sz]
  }

  // 1) Contrasting Inner Sculpted Core (deep pored capsule or glowing crystalline nucleus)
  const coreY = (openBottom ? 0.16 * sy : 0) + baseShiftY
  if (spec.coreStyle === 'crystal') {
    drawLocalCrystalCluster(ctx, m, [0, coreY - coreScale * 0.45, 0], UP, coreScale * 0.72, 6, seedOff)
  } else {
    const cNu = ctx.k(24, 12), cNv = ctx.k(14, 8)
    surface(m, cNu, cNv, (u, v) => {
      const th = u * TAU - Math.PI, ph = (v - 0.5) * Math.PI
      const ux = Math.cos(ph) * Math.cos(th), uy = Math.sin(ph), uz = Math.cos(ph) * Math.sin(th)
      const [f1, f2] = cells(ux * 3.8 + seedOff, uy * 3.8, uz * 3.8)
      const rr = coreScale * (1 - 0.16 * smooth(0.36, 0.12, f1) + 0.06 * smooth(0.14, 0, f2 - f1))
      return [ux * rr * sx, coreY + uy * rr * sy, uz * rr * sz]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const th = u * TAU - Math.PI, ph = (v - 0.5) * Math.PI
        const ux = Math.cos(ph) * Math.cos(th), uy = Math.sin(ph), uz = Math.cos(ph) * Math.sin(th)
        const [f1] = cells(ux * 3.8 + seedOff, uy * 3.8, uz * 3.8)
        const pit = smooth(0.36, 0.10, f1)
        const col = mixc(shade(pal.throat, 0.65), pal.tip, pit * 0.85)
        m.flex(0).skin(0.52, 0.85, 0.4).ink(col, 0.55 + 0.45 * pit)
        // Bright luminous heart shines out ONLY from inside the inner core pores!
        if (pit > 0.25) m.glow(pal.glow2, (0.35 + pit * 0.6) * lit); else m.glow(pal.glow, 0.15 * lit)
      },
    })
  }

  // 2) Polar Silica Hub Caps + Internal Axial Pillar (anchors inner core solidly to cage poles, 0.000 contact!)
  const northP = cagePt(0, 1)
  const southP = openBottom ? [0, coreY - coreScale * 0.75, 0] : cagePt(0, 0)
  tube(m, [southP, [0, mix(southP[1], northP[1], 0.5), 0], northP], {
    sides: 5, cap: 'none', keepRoot: true,
    radius: t => mix(0.055, 0.042, Math.abs(t - 0.5) * 2),
    paint: t => m.flex(0).skin(0.35, 0.82, 0.35).ink(shade(pal.backAt(0.35 + t * 0.3), 0.72), 0.55 + 0.35 * t).glow(),
  })

  const ribPaint = (t, a, p) => {
    const wP = m.world(p)
    const node = Math.pow(Math.abs(Math.sin(t * Math.PI * (ringCount + 1))), 4)
    const col = ctx.mark(mixc(shade(pal.backAt(0.32), 0.78), pal.rim, 0.38 + node * 0.42), wP, t)
    const ao = clamp((0.48 + 0.52 * smooth(-0.6, 0.7, a ? Math.sin(a) : 0.5)) * (spec.drift ? 1 : ctx.ground(wP)), 0.35, 1)
    m.flex(0).skin(glass ? 0.55 : 0.30, 0.88, glass ? 0.55 : 0.32).ink(col, ao)
    if (glass) m.glow(pal.glow, 0.07 * lit); else m.glow()
  }

  // 3) Sculpted Meridian Silica Arches (sweeping from pole to pole around the open interior!)
  const archSegs = ctx.k(16, 9)
  const vMin = openBottom ? 0.18 : 0.0
  const ringVs = ringCount === 1 ? [0.5] : ringCount === 2 ? [0.34, 0.66] : [0.28, 0.5, 0.72]
  const junctionPts = []

  for (let i = 0; i < ribs; i++) {
    const th = (i / ribs) * TAU
    const pts = []
    for (let j = 0; j <= archSegs; j++) {
      const v = mix(vMin, 1.0, j / archSegs)
      pts.push(cagePt(th, v))
    }
    tube(m, pts, {
      sides: ctx.sides(6), cap: 'round', keepRoot: true,
      radius: t => {
        const swell = 1 + 0.38 * Math.pow(Math.sin(t * Math.PI), 1.4)
        return (spec.ribRadius ?? 0.052) * swell
      },
      paint: ribPaint,
    })

    // Radial silica bridge spoke from inner core to equator of each arch (100% solid truss!)
    const eqP = cagePt(th, 0.5)
    const inDir = norm(sub(eqP, [0, coreY, 0]))
    const innerP = mad([0, coreY, 0], inDir, coreScale * 0.72)
    tube(m, [innerP, lerp(innerP, eqP, 0.5), eqP], {
      sides: 4, cap: 'none', keepRoot: true,
      radius: t => mix(0.038, 0.028, t),
      paint: t => m.flex(0).skin(0.32, 0.85, 0.35).ink(mixc(pal.throat, pal.rim, t), 0.55 + 0.4 * t).glow(),
    })

    for (const rv of ringVs) junctionPts.push({ p: cagePt(th, rv), th, rv, i })
  }

  // 4) Equatorial & Tropical Superformula Lattice Rings + Diagonal Haeckel Cross-Trusses!
  const ringSegs = Math.max(ribs * 3, ctx.k(32, 16))
  for (let rIdx = 0; rIdx < ringVs.length; rIdx++) {
    const rv = ringVs[rIdx]
    const pts = []
    for (let j = 0; j <= ringSegs; j++) {
      const th = (j / ringSegs) * TAU
      const p = cagePt(th, rv)
      const wave = Math.sin(th * ribs) * 0.04 * sy
      pts.push([p[0], p[1] + wave, p[2]])
    }
    tube(m, pts, {
      sides: ctx.sides(6), cap: 'none', keepRoot: true,
      radius: () => (spec.ribRadius ?? 0.052) * (rIdx === Math.floor(ringVs.length / 2) ? 1.05 : 0.80),
      paint: ribPaint,
    })
  }
  // Ornate inner concentric silica basket ring + diagonal geodesic lattice struts (true Haeckel double-cage!)
  if (ctx.detail > 0.35 && ringVs.length >= 2) {
    const midSegs = Math.max(ribs * 2, 16)
    const innerPts = []
    for (let j = 0; j <= midSegs; j++) {
      const th = (j / midSegs) * TAU
      const p = cagePt(th, 0.5)
      innerPts.push([p[0] * 0.66, coreY + Math.cos(th * ribs) * 0.06 * sy, p[2] * 0.66])
    }
    tube(m, innerPts, {
      sides: 5, cap: 'none', keepRoot: true, radius: () => (spec.ribRadius ?? 0.052) * 0.68, paint: ribPaint,
    })
    for (let i = 0; i < ribs; i++) {
      const th0 = (i / ribs) * TAU, th1 = ((i + 1) / ribs) * TAU
      const pA = cagePt(th0, ringVs[0]), pB = cagePt(th1, ringVs[ringVs.length - 1])
      const pMid = cagePt((th0 + th1) * 0.5, 0.5)
      tube(m, [pA, pMid, pB], {
        sides: 4, cap: 'none', keepRoot: true, radius: () => (spec.ribRadius ?? 0.052) * 0.56, paint: ribPaint,
      })
    }
  }

  // 5) Multi-Tiered Tapered Needle Spines + Basal Boss Collars + Secondary Spicules!
  for (let idx = 0; idx < junctionPts.length; idx++) {
    const { p, rv, i } = junctionPts[idx]
    const dir = norm([p[0], (p[1] - coreY) * 0.85, p[2]])
    const isMajor = Math.abs(rv - 0.5) < 0.2 || i % 2 === 0
    const sz = (isMajor ? 0.155 : 0.092) * spineLen * mix(0.84, 1.22, (idx * 0.618) % 1)
    if (isMajor) {
      turned(m, mad(p, dir, -0.02), dir, 0.09, PROF_AREOLE, {
        sides: 6,
        paint: q => m.flex(0).skin(0.35, 0.88, 0.42).ink(mixc(shade(pal.backAt(0.32), 0.72), pal.rim, q), 0.55 + 0.42 * q).glow(),
      })
    }
    turned(m, mad(p, dir, -0.045), dir, sz, isMajor ? PROF_NEEDLE : PROF_SPICULE, {
      sides: isMajor ? 5 : 4,
      paint: q => {
        const col = mixc(shade(pal.backAt(0.28), 0.72), pal.rim, 0.3 + q * 0.65)
        m.flex(0).skin(glass ? 0.55 : 0.28, 0.90, 0.45).ink(col, 0.5 + 0.5 * q)
        if (isMajor && q > 0.84) m.glow(pal.glow2, smooth(0.84, 1, q) * 0.72 * lit); else m.glow()
      },
    })
  }

  // Apical & Basal Polar Needle Spires
  const topDir = UP
  turned(m, mad(northP, topDir, -0.05), topDir, 0.17 * spineLen, PROF_NEEDLE, {
    sides: 6,
    paint: q => {
      m.flex(0).skin(0.42, 0.92, 0.48).ink(mixc(pal.backAt(0.35), pal.rim, q), 0.55 + 0.45 * q)
      if (q > 0.82) m.glow(pal.glow2, smooth(0.82, 1, q) * 0.82 * lit); else m.glow()
    },
  })
  if (!openBottom && spec.drift) {
    const botDir = [0, -1, 0]
    turned(m, mad(southP, botDir, -0.05), botDir, 0.15 * spineLen, PROF_NEEDLE, {
      sides: 6,
      paint: q => {
        m.flex(0).skin(0.42, 0.92, 0.48).ink(mixc(pal.backAt(0.35), pal.rim, q), 0.55 + 0.45 * q)
        if (q > 0.82) m.glow(pal.glow2, smooth(0.82, 1, q) * 0.75 * lit); else m.glow()
      },
    })
  }

  // 6) Optional Sweeping Haeckel Tripod Horns (for `triPod` radiolaria / `aetherpod`)
  if (tripod > 0) {
    for (let k = 0; k < tripod; k++) {
      const a = (k / tripod) * TAU + 0.25
      const p0 = cagePt(a, 0.26)
      const pts = []
      const maxDrop = Math.min(1.08 * sy, Math.max(0.55, (f.o[1] / Math.max(1e-4, R)) - 0.32))
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        const spread = 1 + t * 0.88 + Math.sin(t * Math.PI) * 0.22
        const drop = -t * maxDrop
        const sweep = Math.sin(t * Math.PI) * 0.16
        pts.push([
          p0[0] * spread - Math.sin(a) * sweep,
          p0[1] + drop,
          p0[2] * spread + Math.cos(a) * sweep,
        ])
      }
      tube(m, pts, {
        sides: ctx.sides(6), cap: 'point', keepRoot: true,
        radius: t => mix(0.088, 0.014, Math.pow(t, 0.85)),
        paint: t => {
          m.flex(0).skin(0.35, 0.88, 0.45).ink(mixc(shade(pal.backAt(0.28), 0.75), pal.rim, t * 0.8), 0.48 + 0.52 * (1 - t * 0.35))
          if (t > 0.85) m.glow(pal.glow2, smooth(0.85, 1, t) * 0.65 * lit); else m.glow()
        },
      })
    }
  }

  // 7) Optional Delicate Trailing Silica / Bioluminescent Filaments (flex starts at t = 0!)
  if (trails > 0) {
    const ph0 = anim.bindPhase ?? 0.15
    const safeDrop = Math.min(spec.trailLen ?? 1.12, Math.max(0.48, (f.o[1] / Math.max(1e-4, R)) - 0.35))
    for (let k = 0; k < trails; k++) {
      const a = (k / trails) * TAU + 0.18
      const p0 = cagePt(a, openBottom ? 0.22 : 0.30)
      const ph = (ph0 + k * 0.13) % 1
      const L = safeDrop * mix(0.75, 1.05, (k * 0.618) % 1)
      const pts = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        const sway = Math.sin(t * Math.PI * 2 + k * 1.1) * 0.15 * t
        pts.push([p0[0] * (1 + t * 0.22) + Math.cos(a + 1.5) * sway, p0[1] - t * L, p0[2] * (1 + t * 0.22) + Math.sin(a + 1.5) * sway])
      }
      tube(m, pts, {
        sides: 4, cap: 'point', keepRoot: true,
        radius: t => mix(0.032, 0.007, t) * (1 + 0.28 * Math.sin(t * 24 + k)),
        paint: t => {
          m.flex(0.12, t * t, ph).skin(0.62, 0.78, 0.3).ink(pal.threadAt(0.25 + t * 0.7), 0.6 + 0.4 * t)
          if (t > 0.68) m.glow(pal.glow2, smooth(0.68, 1, t) * 0.75 * lit); else m.glow()
        },
      })
    }
  }

  m.markRole(start, ROLE.STEM)
  m.at()
}

/**
 * Watertight Thick-Walled Split Shell Valve / Geode Half / Fluted Clam Valve / Bird's-Nest Cup.
 * Folds v: 0..0.48 (rough dark textured outer rind) -> 0.48..0.56 (thick beveled rim) -> 0.56..1.0 (inner cavity lining)
 * producing 100% outward solid normals and ZERO open edges!
 */
export function drawThickValve(ctx, m, f, R, spec = {}, anim = {}) {
  const { pal, lit } = ctx
  const start = m.n
  applyAnchor(m, f, R, anim)

  const ribs = Math.max(5, Math.round(spec.flutes ?? spec.s1?.[0] ?? 9))
  const fluteAmp = spec.fluteAmp ?? 0.12
  const depth = spec.depth ?? 0.82 // how deep the bowl/valve is
  const rimCut = spec.rimCut ?? 0.72 // fraction of hemisphere height reached by rim (0.55 shallow clam .. 0.95 deep cup)
  const wall = spec.wall ?? 0.16
  const jagged = spec.jagged ?? 0.08
  const [sx, sy, sz] = spec.scale ?? [1, 1, 1]
  const seedOff = spec.seedOff ?? 3.1
  const rough = spec.rough ?? 0.09
  const innerGlow = spec.innerGlow ?? 0
  const grounded = !spec.drift

  const nu = ctx.k(38, 16)
  const nv = ctx.k(24, 11)

  const evalValve = (u, v) => {
    const th = u * TAU - Math.PI
    const rib = Math.pow(Math.abs(Math.cos(th * ribs * 0.5)), 3.2)
    const slash = (spec.diagonalCut ?? 0) * Math.sin(th) // angled diagonal cutaway on cracked egg geodes!
    const jag = jagged * (Math.sin(th * 3 + seedOff) * 0.5 + Math.cos(th * 5 - seedOff * 1.3) * 0.5)
    const rimAngle = clamp(rimCut * Math.PI * 0.92 + jag + slash, 0.68, Math.PI * 0.90)

    let phi, rad, isInner = 0, isRim = 0
    if (v <= 0.46) {
      // Outer shell wall: south pole (-PI/2) up to rim
      const t = v / 0.46
      phi = -Math.PI * 0.5 + t * rimAngle
      const crag = rough * fbm(Math.cos(th) * 3.2 + seedOff, t * 3.2, Math.sin(th) * 3.2, 3) * Math.sin(t * Math.PI)
      rad = 1 + fluteAmp * (rib - 0.4) * Math.sin(t * Math.PI * 0.85) + crag
    } else if (v <= 0.56) {
      // Thick beveled mineral/shell lip folding smoothly over to inner wall
      const t = (v - 0.46) / 0.10
      const bevel = Math.sin(t * Math.PI)
      phi = -Math.PI * 0.5 + rimAngle + bevel * 0.045
      const outerR = 1 + fluteAmp * (rib - 0.4) * Math.sin(Math.PI * 0.85)
      rad = mix(outerR, Math.max(0.25, outerR - wall), t)
      isRim = 1
    } else {
      // Concave inner cavity descending cleanly to closed inner bottom pole
      const t = (v - 0.56) / 0.44
      const rev = 1 - t
      phi = -Math.PI * 0.5 + rev * rimAngle
      const innerR = (1 - wall) + fluteAmp * 0.35 * (rib - 0.4) * Math.sin(rev * Math.PI * 0.85)
      rad = Math.max(0.18, innerR)
      isInner = 1
    }

    const cp = Math.cos(phi), sp = Math.sin(phi)
    // Shift so outer base pole sits right at y = 0
    const y = (sp + 1) * 0.5 * depth * sy + (isInner ? wall * 0.35 * sy * (1 - smooth(0, 0.35, (v - 0.56) / 0.44)) : 0)
    const x = rad * cp * Math.cos(th) * sx
    const z = rad * cp * Math.sin(th) * sz
    return { p: [x, y, z], rib, isInner, isRim, tOut: v <= 0.46 ? v / 0.46 : 1 - (v - 0.56) / 0.44 }
  }

  surface(m, nu, nv, (u, v) => evalValve(u, v).p, {
    loop: true,
    paint: (u, v, p, n) => {
      const s = evalValve(u, v)
      const wP = m.world(p)
      const micro = fbm(wP[0] * 12 / ctx.height + seedOff, wP[1] * 12 / ctx.height, wP[2] * 12 / ctx.height, 3)
      const gAO = grounded ? ctx.ground(wP) : 1

      if (s.isInner) {
        // Lustrous nacre / deep dark mineral cavity lining
        const deep = smooth(0.60, 0.98, v)
        const baseIn = mixc(pal.discAt(0.45 + micro * 0.12), pal.throat, deep * 0.72)
        const col = ctx.mark(baseIn, wP, 0.5)
        const ao = clamp(mix(0.88, 0.38, deep), 0.32, 1)
        m.flex(0).skin(0.55, 0.88, spec.pearl ?? 0.55).ink(col, ao)
        if (innerGlow > 0 && deep > 0.3) m.glow(pal.glow2, smooth(0.3, 0.95, deep) * innerGlow * lit); else m.glow()
      } else if (s.isRim) {
        // Crisp mineral/scalloped rim band
        const col = ctx.mark(mixc(pal.rim, pal.backAt(0.55), 0.35), wP, 0.75)
        m.flex(0).skin(0.35, 0.72, 0.28).ink(col, 0.88 * gAO).glow()
      } else {
        // Dark, rough, richly weathered outer rock/bark/shell rind (ZERO glow!)
        const darkRind = shade(pal.base, 0.52)
        const midRind = shade(pal.backAt(clamp(0.18 + s.tOut * 0.45 + micro * 0.22)), 0.76)
        const col = ctx.mark(mixc(darkRind, midRind, 0.28 + s.rib * 0.58), wP, s.tOut)
        const ao = clamp((0.36 + 0.56 * s.rib) * (0.68 + 0.32 * clamp(n[1] * 0.5 + 0.5)) * gAO, 0.26, 1)
        m.flex(0).skin(0.22, spec.outerGloss ?? 0.32, 0.08).ink(col, ao).glow()
      }
    },
  })

  m.markRole(start, ROLE.STEM)
  m.at()
}

/**
 * Split Geode or Hinged Giant Bivalve (`drawSplitGeodeOrClam`):
 * Either a thick-walled cracked geode cup overflowing with faceted crystals, OR two hinged valves
 * angled open around a solid mineral/shell umbo revealing glowing crystals or lustrous pearls!
 */
export function drawSplitGeodeOrClam(ctx, m, f, R, spec = {}, anim = {}) {
  const { pal, lit } = ctx
  const mode = spec.splitMode ?? 'bivalve' // 'bivalve' | 'geodeCup' | 'nestCup'
  const seedOff = spec.seedOff ?? 2.1

  if (mode === 'bivalve') {
    const isGeode = spec.fill === 'crystals'
    const openAngle = clamp(spec.openAngle ?? (isGeode ? 0.82 : 0.98), 0.62, 1.15)
    // Solid sculpted umbo/mineral base uniting both halves cleanly above ground!
    const liftY = isGeode ? 0.14 : 0.24
    applyAnchor(m, f, R, anim)
    tube(m, [[0, -0.02, 0], [0, liftY * 0.55, 0], [0, liftY + 0.08, 0]], {
      sides: 8, cap: 'round', keepRoot: true,
      radius: t => mix(0.42, 0.28, t),
      paint: q => m.flex(0).skin(0.22, 0.32, 0.08).ink(shade(pal.base, 0.55), 0.44 + 0.42 * q).glow(),
    })
    m.at()

    // Two opposing hinged thick-walled fluted halves (tall upright cleaved egg halves for geodes, wide fluted shells for clams!)
    const hingePos = mad(f.o, f.y, R * liftY)
    for (const sgn of [-1, 1]) {
      const tilt = openAngle * (isGeode ? 0.42 : 0.52) * sgn
      const vDir = norm(add(mul(f.y, Math.cos(tilt)), mul(f.z, Math.sin(tilt))))
      const vF = frame(hingePos, vDir, f.x)
      drawThickValve(ctx, m, vF, R * (isGeode ? 1.02 : 0.94), {
        flutes: spec.flutes ?? (isGeode ? 7 : 12),
        fluteAmp: spec.fluteAmp ?? (isGeode ? 0.08 : 0.16),
        depth: isGeode ? 1.55 : (spec.depth ?? 0.72),
        rimCut: isGeode ? 0.82 : 0.68,
        diagonalCut: isGeode ? 0.28 * sgn : 0,
        wall: isGeode ? 0.22 : 0.15,
        jagged: isGeode ? 0.14 : (spec.jagged ?? 0.05),
        rough: isGeode ? 0.15 : (spec.rough ?? 0.07),
        scale: isGeode ? [0.84, 1.32, 0.78] : [1.26, 0.92, 0.86],
        pearl: spec.pearl ?? 0.68,
        innerGlow: spec.innerGlow ?? (isGeode ? 0.38 : 0.25),
        seedOff: seedOff + sgn * 1.7,
        drift: spec.drift,
      }, anim)
    }

    // Inner heart between the open valves: either bursting 15-point crystal druse OR giant pearl + clutch!
    applyAnchor(m, frame(hingePos, f.y, f.x), R, anim)
    if (isGeode) {
      drawLocalCrystalCluster(ctx, m, [0, 0.46, 0], UP, 0.56, ctx.detail > 0.45 ? 15 : 9, seedOff)
    } else {
      const pearls = spec.pearls ?? 4
      for (let i = 0; i < pearls; i++) {
        const a = i * GOLDEN + seedOff
        const rad = i === 0 ? 0 : 0.24
        const pSz = i === 0 ? 0.25 : mix(0.11, 0.16, (i * 0.618) % 1)
        const px = Math.cos(a) * rad, pz = Math.sin(a) * rad * 0.6
        const baseY = 0.08
        tube(m, [[0, 0.0, 0], [px * 0.6, baseY * 0.6, pz * 0.6], [px, baseY + pSz * 0.4, pz]], {
          sides: 5, cap: 'none', keepRoot: true, radius: () => pSz * 0.35,
          paint: t => m.flex(0).skin(0.55, 0.7, 0.2).ink(pal.throat, 0.6 + 0.3 * t).glow(),
        })
        turned(m, [px, baseY, pz], UP, pSz, PROF_PEARL, {
          sides: ctx.sides(12),
          paint: q => {
            const col = mixc(pal.discAt(0.55 + q * 0.35), pal.tip, 0.4 + q * 0.5)
            m.flex(0).skin(0.75, 0.98, 0.85).ink(col, 0.78 + 0.22 * q).glow(pal.glow2, (0.35 + q * 0.52) * lit)
          },
        })
      }
    }
    m.at()
    return
  }

  // 'geodeCup' or 'nestCup': tall cracked vertical mineral egg geode OR deep fluted bird's-nest cup!
  const isNest = mode === 'nestCup'
  drawThickValve(ctx, m, f, R, {
    flutes: spec.flutes ?? (isNest ? 10 : 7),
    fluteAmp: spec.fluteAmp ?? (isNest ? 0.12 : 0.08),
    depth: spec.depth ?? (isNest ? 1.24 : 1.48),
    rimCut: isNest ? 0.84 : 0.68,
    diagonalCut: isNest ? 0.08 : 0.34,
    wall: isNest ? 0.14 : 0.22,
    jagged: isNest ? 0.05 : 0.16,
    rough: isNest ? 0.08 : 0.16,
    scale: isNest ? [0.96, 1.12, 0.96] : [0.88, 1.28, 0.88],
    pearl: isNest ? 0.32 : 0.55,
    innerGlow: isNest ? 0.18 : 0.42,
    seedOff,
    drift: spec.drift,
  }, anim)

  applyAnchor(m, f, R, anim)
  if (isNest) {
    // Clutch of glistening smooth peridiole orbs seated in the nest floor with fine tether cords
    const orbs = spec.pearls ?? 6
    const floorY = 0.26 * (spec.scale?.[1] ?? 1.05)
    for (let i = 0; i < orbs; i++) {
      const a = i * GOLDEN + seedOff
      const rad = i === 0 ? 0 : mix(0.24, 0.44, Math.sqrt(i / orbs))
      const oSz = i === 0 ? 0.22 : mix(0.14, 0.19, (i * 0.618) % 1)
      const ox = Math.cos(a) * rad, oz = Math.sin(a) * rad
      const oy = floorY + (i === 0 ? 0.04 : 0.09)
      tube(m, [[0, 0.02, 0], [ox * 0.5, oy * 0.5, oz * 0.5], [ox, oy + oSz * 0.4, oz]], {
        sides: 4, cap: 'none', keepRoot: true, radius: () => 0.036,
        paint: t => m.flex(0).skin(0.45, 0.65, 0.15).ink(pal.stemAt(0.4 + t * 0.3), 0.55 + 0.35 * t).glow(),
      })
      turned(m, [ox, oy, oz], norm([ox * 0.25, 1, oz * 0.25]), oSz, PROF_PEARL, {
        sides: ctx.sides(10),
        paint: q => {
          const col = mixc(pal.discAt(0.42 + q * 0.42), pal.tip, q * 0.65)
          m.flex(0).skin(0.76, 0.96, 0.72).ink(col, 0.72 + 0.28 * q)
          if (q > 0.35) m.glow(pal.glow2, smooth(0.35, 1, q) * 0.65 * lit); else m.glow()
        },
      })
    }
  } else {
    // Sparkling 14-point druzy cluster of hexagonal crystals bursting boldly out of the cracked egg geode!
    tube(m, [[0, 0.06, 0], [0, 0.55, 0]], {
      sides: 6, cap: 'none', keepRoot: true, radius: () => 0.32,
      paint: t => m.flex(0).skin(0.45, 0.85, 0.4).ink(shade(pal.throat, 0.75), 0.5 + 0.4 * t).glow(pal.glow2, 0.35 * t * lit),
    })
    drawLocalCrystalCluster(ctx, m, [0, 0.50, 0], norm([0, 0.94, -0.28]), 0.46, ctx.detail > 0.45 ? 14 : 8, seedOff)
  }
  m.at()
}

/**
 * True Logarithmic Spiral Ammonite / Nautilus / Turret Conch Shell (`drawAmmoniteCoil`):
 * Watertight apex + superformula fluted whorl cross-section + raised transverse growth ribs & undulating sutures
 * + closed recessed nacre aperture with emerging luminous buds/siphon tentacles!
 */
export function drawAmmoniteCoil(ctx, m, f, R, spec = {}, anim = {}) {
  const { pal, lit } = ctx
  const start = m.n
  applyAnchor(m, f, R, anim)

  const whorls = spec.whorls ?? 2.1
  const growth = spec.growth ?? 0.24 // logarithmic growth rate per radian
  const helixPitch = spec.helixPitch ?? 0 // 0 = planar ammonite/nautilus coil; >0 = ascending turret conch
  const ribs = Math.max(12, Math.round(spec.transverseRibs ?? 28))
  const secM = Math.max(4, Math.round(spec.secM ?? 6))
  const seedOff = spec.seedOff ?? 1.9
  const grounded = !spec.drift

  const nu = ctx.k(18, 9)
  const nv = ctx.k(56, 24)

  // Precompute spiral spine points & normalized scale so the coil sits cleanly from y = 0 upward
  const maxTh = whorls * TAU
  const rawCenter = t => {
    const th = t * maxTh
    const rad = 0.08 * Math.exp(growth * th)
    const x = rad * Math.cos(th)
    const y = helixPitch > 0 ? t * helixPitch * 2.2 : rad * Math.sin(th)
    const z = helixPitch > 0 ? rad * Math.sin(th) : 0
    const tubeR = rad * (helixPitch > 0 ? 0.56 : 0.52) * smooth(0, 0.08, t)
    return { p: [x, y, z], tubeR, th }
  }

  let maxD = 1e-4, minY = Infinity
  for (let j = 0; j <= 32; j++) {
    const s = rawCenter(j / 32)
    maxD = Math.max(maxD, Math.hypot(s.p[0], s.p[1], s.p[2]) + s.tubeR)
    minY = Math.min(minY, s.p[1] - s.tubeR)
  }
  const nk = 1 / maxD
  const yShift = (spec.anchor ?? 'base') === 'base' ? -minY * nk - 0.02 : 0

  const spinePts = []
  const spineMeta = []
  const mainSteps = nv - 4 // last 4 rows fold inward into a closed recessed aperture throat!
  for (let j = 0; j <= mainSteps; j++) {
    const t = j / mainSteps
    const s = rawCenter(t)
    spinePts.push([s.p[0] * nk, s.p[1] * nk + yShift, s.p[2] * nk])
    spineMeta.push({ r: s.tubeR * nk, t, th: s.th })
  }
  const fs = frames(spinePts)
  const mouthF = fs[fs.length - 1]
  const mouthR = spineMeta[spineMeta.length - 1].r

  const evalCoil = (u, v) => {
    const a = u * TAU
    const secMod = 0.86 + 0.16 * superRadius(a, secM, 1.4, 1.8, 1.8)
    const jFloat = v * nv
    if (jFloat <= mainSteps) {
      const idx = clamp(Math.round(jFloat), 0, mainSteps)
      const cf = fs[idx]
      const meta = spineMeta[idx]
      const ribWave = Math.pow(Math.abs(Math.sin(meta.t * ribs * Math.PI + 0.35 * Math.sin(a * 2))), 2.6)
      const flareMouth = 1 + 0.18 * smooth(0.88, 1, meta.t)
      const rad = meta.r * secMod * (0.90 + 0.15 * ribWave) * flareMouth
      const c = Math.cos(a) * rad, s = Math.sin(a) * rad * (helixPitch > 0 ? 1 : 0.88)
      return {
        p: [cf.o[0] + cf.x[0] * c + cf.z[0] * s, cf.o[1] + cf.x[1] * c + cf.z[1] * s, cf.o[2] + cf.x[2] * c + cf.z[2] * s],
        rib: ribWave, t: meta.t, inMouth: 0,
      }
    }
    // Fold inward at the aperture mouth into a recessed concave nacre chamber closing cleanly at center!
    const mt = (jFloat - mainSteps) / 4
    const rad = mouthR * secMod * 1.12 * mix(1.0, 0.0, mt)
    const inset = -mouthR * 0.55 * smooth(0.15, 1.0, mt)
    const c = Math.cos(a) * rad, s = Math.sin(a) * rad * (helixPitch > 0 ? 1 : 0.88)
    const o = mad(mouthF.o, mouthF.y, inset)
    return {
      p: [o[0] + mouthF.x[0] * c + mouthF.z[0] * s, o[1] + mouthF.x[1] * c + mouthF.z[1] * s, o[2] + mouthF.x[2] * c + mouthF.z[2] * s],
      rib: 0.5, t: 1, inMouth: mt,
    }
  }

  surface(m, nu, nv, (u, v) => evalCoil(u, v).p, {
    loop: true,
    paint: (u, v, p, n) => {
      const s = evalCoil(u, v)
      const wP = m.world(p)
      const gAO = grounded ? ctx.ground(wP) : 1
      if (s.inMouth > 0.1) {
        const col = mixc(pal.rim, pal.throat, smooth(0.15, 0.9, s.inMouth))
        m.flex(0).skin(0.62, 0.92, 0.72).ink(col, mix(0.85, 0.35, s.inMouth))
        if (s.inMouth > 0.55) m.glow(pal.glow2, smooth(0.55, 1, s.inMouth) * 0.75 * lit); else m.glow()
      } else {
        // Ammonite suture & rib shading: dark recessed grooves, warm pearlescent crests, ctx.mark() banding!
        const darkGroove = shade(pal.base, 0.52)
        const shellTone = mixc(pal.backAt(clamp(0.18 + s.t * 0.62)), pal.rim, s.rib * 0.55)
        const col = ctx.mark(mixc(darkGroove, shellTone, 0.28 + s.rib * 0.72), wP, s.t)
        const ao = clamp((0.36 + 0.64 * s.rib) * (0.7 + 0.3 * clamp(n[1] * 0.5 + 0.5)) * gAO, 0.28, 1)
        m.flex(0).skin(0.32, 0.74, spec.pearl ?? 0.52).ink(col, ao).glow()
      }
    },
  })

  // Emerging luminous nautilus siphon buds / tiny tentacles inside the aperture mouth (0.000 contact!)
  if (spec.siphons !== false) {
    const count = ctx.detail > 0.45 ? 5 : 3
    const ph0 = anim.bindPhase ?? 0
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + seedOff
      const baseP = mad(mouthF.o, mouthF.y, -mouthR * 0.22)
      const outD = norm(add(mul(mouthF.y, 0.85), add(mul(mouthF.x, Math.cos(a) * 0.45), mul(mouthF.z, Math.sin(a) * 0.45))))
      const L = mouthR * mix(0.95, 1.55, (i * 0.618) % 1)
      const pts = [
        baseP,
        mad(baseP, outD, L * 0.45),
        add(mad(baseP, outD, L), mul(mouthF.x, Math.sin(a * 2) * L * 0.2)),
      ]
      tube(m, pts, {
        sides: 4, cap: 'point', keepRoot: true,
        radius: t => mouthR * mix(0.14, 0.035, t),
        paint: t => {
          m.flex(0.10, t, (ph0 + i * 0.14) % 1).skin(0.65, 0.82, 0.35).ink(pal.threadAt(0.3 + t * 0.65), 0.6 + 0.4 * t)
          if (t > 0.65) m.glow(pal.glow2, smooth(0.65, 1, t) * 0.78 * lit); else m.glow()
        },
      })
    }
  }

  m.markRole(start, ROLE.STEM)
  m.at()
}

/**
 * Sculpted Botanical Calyx Crown (5–7 pointed keeled sepals embracing a pod/flower base, ZERO glow!).
 */
function drawCalyx(ctx, m, f, R, sepals, anim = {}) {
  const { pal } = ctx
  const start = m.n
  applyAnchor(m, f, R, anim)
  for (let i = 0; i < sepals; i++) {
    const a = (i / sepals) * TAU + 0.2
    const sf = frame([Math.cos(a) * 0.03, 0.0, Math.sin(a) * 0.03], norm([Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62]))
    surface(m, 4, 5, (u, v) => {
      const x = (u - 0.5) * 2
      const w = Math.sin(Math.pow(v, 0.75) * Math.PI) * 0.34 + 0.04 * (1 - v)
      const curl = v * v * 0.32
      const lx = x * w, ly = v * 0.92, lz = curl - (1 - Math.abs(x)) * 0.08
      return [
        sf.o[0] + sf.x[0] * lx + sf.y[0] * ly + sf.z[0] * lz,
        sf.o[1] + sf.x[1] * lx + sf.y[1] * ly + sf.z[1] * lz,
        sf.o[2] + sf.x[2] * lx + sf.y[2] * ly + sf.z[2] * lz,
      ]
    }, {
      thin: true,
      paint: (u, v, p) => {
        const col = ctx.mark(pal.leafAt(0.18 + v * 0.45), m.world(p), v)
        m.flex(0).skin(0.32, 0.45, 0.06).ink(col, 0.48 + 0.52 * v).glow()
      },
    })
  }
  m.markRole(start, ROLE.STEM)
  m.at()
}

/**
 * Sculpted Curved Botanical Leaf with central keel & lateral veining (ZERO glow, cubic tip flex for zero-tear!).
 */
function drawCurvedLeaf(ctx, m, f, L, W, anim = {}, opts = {}) {
  const { pal } = ctx
  const start = m.n
  applyAnchor(m, f, L, anim)
  const wRatio = W / Math.max(1e-4, L)
  const droop = opts.droop ?? 0.38
  const cup = opts.cup ?? 0.18
  const ph = anim.leafPhase ?? 0.2
  const lobes = opts.lobes ?? 0
  surface(m, ctx.k(8, 5), ctx.k(10, 6), (u, v) => {
    const x = (u - 0.5) * 2
    const profile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (lobes ? 1 - 0.28 * Math.pow(Math.abs(Math.sin(v * Math.PI * lobes)), 2.5) : 1)
    const halfW = profile * wRatio * 0.5 + 0.015 * (1 - v)
    const lx = x * halfW
    const ly = v - droop * v * v * 0.28
    const lz = Math.abs(x) * halfW * cup + droop * v * v * 0.55
    return [lx, ly, lz]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const wP = m.world(p)
      const midrib = 1 - smooth(0, 0.16, ax)
      const vein = Math.pow(Math.abs(Math.sin((v * 7 - ax * 1.1) * Math.PI)), 10) * (1 - ax * 0.5)
      const col = ctx.mark(mixc(pal.leafAt(clamp(0.16 + v * 0.52 + ax * 0.18)), pal.rim, (midrib * 0.28 + vein * 0.22)), wP, v)
      const ao = clamp((0.45 + 0.55 * v) * (1 - midrib * 0.18) * ctx.ground(wP), 0.32, 1)
      m.flex(0.018, v * v * v, ph).skin(0.45, 0.55, 0.08).ink(col, ao).glow()
    },
  })
  m.markRole(start, ROLE.STEM)
  m.at()
}

/** Basal rosette of curved ribbed botanical leaves (seated cleanly at origin, ZERO glow!). */
function drawLeafRosette(ctx, m, origin, H, count, rng, opts = {}) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rng.range(-0.22, 0.22)
    const tilt = rng.range(0.58, 1.05)
    const dir = outDir(a, tilt)
    const L = H * rng.range(0.24, 0.42) * (opts.scale ?? 1)
    const W = L * rng.range(0.26, 0.48)
    const base = [origin[0] + Math.cos(a) * H * 0.02, origin[1] + H * 0.008, origin[2] + Math.sin(a) * H * 0.02]
    drawCurvedLeaf(ctx, m, frame(base, dir, UP), L, W, {
      worldRoot: origin, bindFlex: 0, bindPhase: 0, leafPhase: (i * 0.17) % 1,
    }, { droop: rng.range(0.32, 0.65), lobes: opts.lobes ?? 0 })
  }
}

/** Apical sculpted desert cactus blossom (outer sepals + double petal whorl + glowing inner stamen heart!). */
function drawCactusFlower(ctx, m, f, R, rng, anim = {}) {
  const { pal, lit } = ctx
  const start = m.n
  applyAnchor(m, f, R, anim)
  const petals = rng.int(8, 12)
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? petals : Math.max(6, petals - 2)
    for (let i = 0; i < n; i++) {
      const a = (i + layer * 0.5) / n * TAU
      const tilt = layer === 0 ? 0.88 : 0.52
      const sf = frame([Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14], outDir(a, tilt))
      surface(m, 5, 6, (u, v) => {
        const x = (u - 0.5) * 2
        const w = Math.sin(Math.pow(v, 0.68) * Math.PI) * (layer === 0 ? 0.32 : 0.25)
        const lx = x * w, ly = v * (layer === 0 ? 1.05 : 0.82), lz = (x * x) * 0.14 + v * v * 0.25
        return [
          sf.o[0] + sf.x[0] * lx + sf.y[0] * ly + sf.z[0] * lz,
          sf.o[1] + sf.x[1] * lx + sf.y[1] * ly + sf.z[1] * lz,
          sf.o[2] + sf.x[2] * lx + sf.y[2] * ly + sf.z[2] * lz,
        ]
      }, {
        thin: true,
        paint: (u, v, p) => {
          const col = mixc(pal.throat, layer === 0 ? pal.discAt(0.45 + v * 0.45) : pal.tip, 0.25 + v * 0.72)
          m.flex(0).skin(0.68, 0.62, 0.18).ink(ctx.mark(col, m.world(p), v), 0.55 + 0.45 * v)
          if (v < 0.28) m.glow(pal.glow2, (1 - v / 0.28) * 0.62 * lit); else m.glow()
        },
      })
    }
  }
  // Glowing pollen anther cluster deep in the flower throat
  for (let i = 0; i < 7; i++) {
    const a = i * GOLDEN
    const rad = i === 0 ? 0 : 0.16
    turned(m, [Math.cos(a) * rad, 0.04, Math.sin(a) * rad], norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), 0.12, PROFILES.club, {
      sides: 5,
      paint: q => m.flex(0).skin(0.75, 0.85, 0.25).ink(pal.tip, 0.8 + 0.2 * q).glow(pal.glow2, (0.45 + q * 0.5) * lit),
    })
  }
  m.markRole(start, ROLE.STEM)
  m.at()
}

/**
 * Varied, Ecology-Matched Ground Anchor (`drawBaseAnchor`) — NO cookie-cutter glowing `ROOTS.web`!
 * Styles: 'rock' | 'holdfast' | 'corm' | 'buttress' | 'sprawl' | 'stilts' | 'loops' | 'rosette'
 */
function drawBaseAnchor(ctx, m, H, R, style, rng, foot = [0, 0, 0]) {
  const { pal } = ctx
  const f0 = [foot[0], 0, foot[2]]

  if (style === 'rock') {
    // Craggy sculpted volcanic basalt / limestone boulder cluster (true rounded rock volumes, ZERO glow!)
    const start = m.n
    const stones = rng.int(3, 5)
    const seedOff = rng.range(0, 50)
    const basalt = [0.22, 0.21, 0.22]
    const slate = [0.32, 0.30, 0.29]
    for (let s = 0; s < stones; s++) {
      const a = s * GOLDEN + seedOff
      const dist = s === 0 ? 0 : R * rng.range(0.42, 0.78)
      const rad = R * (s === 0 ? rng.range(0.82, 1.05) : rng.range(0.38, 0.62))
      const hi = Math.max(R * 0.26, H * (s === 0 ? rng.range(0.11, 0.17) : rng.range(0.07, 0.12)))
      const cx = f0[0] + Math.cos(a) * dist, cz = f0[2] + Math.sin(a) * dist
      m.at(frame([cx, -H * 0.008, cz], UP), 1)
      m.r = [f0[0], 0, f0[2], 0, 1, 0]; m.part = 0; m.held = true; m.bind(0, 0).flex(0)
      surface(m, ctx.k(18, 9), ctx.k(10, 6), (u, v) => {
        const th = u * TAU
        const dome = Math.sin(v * Math.PI * 0.5)
        const latR = Math.pow(Math.cos(v * Math.PI * 0.5), 0.58)
        const n1 = fbm(Math.cos(th) * 2.6 + seedOff + s * 5, v * 2.8, Math.sin(th) * 2.6, 3)
        const rr = rad * latR * (0.84 + 0.34 * n1)
        const yy = hi * Math.pow(dome, 0.78) * (0.80 + 0.36 * n1)
        return [Math.cos(th) * rr, yy, Math.sin(th) * rr]
      }, {
        loop: true,
        paint: (u, v, p, n) => {
          const wP = m.world(p)
          const micro = fbm(wP[0] * 14 / H + seedOff, wP[1] * 14 / H, wP[2] * 14 / H, 3)
          const rockHue = mixc(basalt, slate, clamp(0.4 + micro * 0.75))
          const col = mixc(rockHue, shade(pal.base, 0.42), 0.18)
          const ao = clamp((0.28 + 0.68 * clamp(n[1] * 0.5 + 0.5)) * ctx.ground(wP), 0.22, 0.94)
          m.flex(0).skin(0.14, 0.24, 0.04).ink(col, ao).glow()
        },
      })
    }
    m.markRole(start, ROLE.STEM)
    m.at()
    return
  }

  if (style === 'holdfast' || style === 'corm') {
    // Gnarled gripping reef holdfast claws OR fleshy ribbed basal corm with root toes (ZERO glow!)
    const start = m.n
    const claws = rng.int(5, 9)
    m.at().root(f0, UP, false).bind(0, 0).flex(0); m.held = true
    if (style === 'corm') {
      turned(m, [f0[0], -H * 0.008, f0[2]], UP, R * 0.52, [[0, 0], [0.95, 0.06], [1.05, 0.26], [0.78, 0.52], [0.32, 0.62], [0, 0.64]], {
        sides: ctx.sides(12),
        section: a => 1 + 0.12 * Math.cos(a * 7),
        paint: q => m.flex(0).skin(0.25, 0.35, 0.04).ink(shade(pal.stemAt(0.14 + q * 0.25), 0.72), 0.45 + 0.45 * q).glow(),
      })
    }
    for (let i = 0; i < claws; i++) {
      const a = (i / claws) * TAU + rng.range(-0.22, 0.22)
      const reach = Math.max(R * rng.range(0.85, 1.45), H * rng.range(0.14, 0.28))
      const archH = H * rng.range(0.03, style === 'holdfast' ? 0.09 : 0.05)
      const r0 = clamp(R * 0.16, H * 0.012, H * 0.036)
      const curveSide = rng.range(-0.22, 0.22)
      const pts = []
      for (let j = 0; j <= 6; j++) {
        const t = j / 6
        const ang = a + curveSide * t * t
        const rad = R * 0.15 + reach * t
        const yy = mix(archH, -H * 0.005, Math.pow(t, 1.45)) + Math.sin(t * Math.PI) * archH * 0.45
        pts.push([f0[0] + Math.cos(ang) * rad, yy, f0[2] + Math.sin(ang) * rad])
      }
      tube(m, pts, {
        sides: ctx.sides(7), cap: 'point', keepRoot: true,
        radius: t => r0 * mix(1.05, 0.18, Math.pow(t, 0.8)) * (1 + 0.12 * Math.sin(t * 16 + i)),
        paint: (t, ang, p) => {
          const col = ctx.mark(shade(pal.stemAt(0.12 + t * 0.32), 0.72), p, t)
          m.flex(0).skin(0.24, 0.42, 0.06).ink(col, clamp((0.42 + 0.48 * (1 - t * 0.4)) * ctx.ground(p), 0.3, 0.92)).glow()
        },
      })
    }
    m.markRole(start, ROLE.STEM)
    m.held = false; m.at()
    return
  }

  if (style === 'rosette') {
    drawBaseAnchor(ctx, m, H, R * 0.7, 'corm', rng, foot)
    drawLeafRosette(ctx, m, f0, H, rng.int(5, 9), rng)
    return
  }

  // Fallback to natural stock root styles (buttress / sprawl / stilts / loops — NEVER web!)
  const safeKind = style === 'buttress' || style === 'sprawl' || style === 'stilts' || style === 'loops' ? style : 'sprawl'
  const fn = ROOTS[safeKind] ?? ROOTS.sprawl
  const sk = {
    limbs: [{
      nodes: [
        { p: [f0[0], 0, f0[2]], r: Math.min(R, H * 0.085), t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [f0[0], H * 0.24, f0[2]], r: Math.min(R, H * 0.085) * 0.55, t: 0.24, flex: 0.06, phase: 0, len: H * 0.24, u: 1 },
      ],
      depth: 0, dir: UP,
    }],
    tips: [], height: H, length: H,
  }
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

/**
 * Zero-Tear Organic Stem / Vine / Stalk Tube (`drawOrganicLimb`):
 * Uses exact arc-length parallel-transport frames, `UP` axis, `ctx.mark()`, fluted bark shading, ZERO glow!
 */
function drawOrganicLimb(ctx, m, pts, r0, r1, ph, flexFn, opts = {}) {
  const { pal } = ctx
  const fs = frames(pts)
  const fluteN = opts.flutes ?? 5
  const darkK = opts.dark ?? 0.82
  m.at()
  tube(m, fs, {
    sides: ctx.sides(opts.sides ?? 8), keepRoot: true, cap: opts.cap ?? 'round',
    radius: t => {
      const base = mix(r0, r1, Math.pow(t, opts.taper ?? 0.85))
      const flare = opts.flare ? 1 + opts.flare * Math.exp(-t * 8) : 1
      return base * flare * (1 + 0.06 * Math.sin(t * 18 + ph * 14))
    },
    section: a => 1 - 0.08 * Math.abs(Math.cos(a * fluteN * 0.5)),
    paint: (t, a, p) => {
      let k = 0
      while (k < fs.length - 1 && fs[k + 1].t < t - 1e-6) k++
      const f0 = fs[k], f1 = fs[Math.min(fs.length - 1, k + 1)]
      const span = Math.max(1e-6, f1.t - f0.t)
      const q = lerp(f0.o, f1.o, clamp((t - f0.t) / span))
      const rib = 0.5 + 0.5 * Math.sin(a * fluteN + t * 8)
      const col = ctx.mark(shade(pal.stemAt(clamp(0.15 + t * 0.55 + rib * 0.08)), darkK), p, t)
      const ao = clamp((0.46 + 0.48 * rib) * (0.65 + 0.35 * t) * ctx.ground(p), 0.3, 1)
      m.root(q, UP, false).bind(flexFn(t), ph).flex(0).skin(0.28, 0.45, 0.06).ink(col, ao).glow()
    },
  })
  m.at()
  return fs
}

/**
 * Draw all limbs of a `Grower` skeleton using zero-tear `drawOrganicLimb`, recording limbs & returning tip anchors.
 */
function drawGrowerTree(ctx, m, sk, maxFlex = 0.26, opts = {}) {
  m.recordLimbs(sk.limbs)
  const tipAnchors = []
  const tipSet = new Map()
  for (const tp of sk.tips) tipSet.set(tp.limb, tp)

  for (const l of sk.limbs) {
    const raw = curve(l.nodes.map(n => [...n.p, n.r, n.flex, n.phase]), Math.max(6, Math.round((l.nodes.length - 1) * 2 * ctx.fine)))
    const pts = raw.map(q => q.slice(0, 3))
    const ph = l.nodes[0].phase ?? 0
    const fStart = l.nodes[0].flex * maxFlex
    const fEnd = l.nodes[l.nodes.length - 1].flex * maxFlex
    const fs = drawOrganicLimb(ctx, m, pts, l.nodes[0].r, l.nodes[l.nodes.length - 1].r, ph, t => mix(fStart, fEnd, t), {
      flare: l.depth === 0 ? 0.55 : 0,
      sides: l.depth === 0 ? 9 : 7,
      ...opts,
    })
    const tp = tipSet.get(l)
    if (tp) {
      const endF = fs[fs.length - 1]
      const leafIdx = Math.max(1, Math.min(fs.length - 2, Math.round(fs.length * 0.74)))
      const leafF = fs[leafIdx]
      tipAnchors.push({
        p: endF.o, dir: endF.y, flex: fEnd, phase: ph, r: l.nodes[l.nodes.length - 1].r, depth: l.depth, limb: l,
        leafP: leafF.o, leafDir: leafF.y, leafFlex: mix(fStart, fEnd, leafF.t),
      })
    }
  }
  return tipAnchors
}

/** Draw a tight young botanical bud (for multi-stage anatomy alongside mature open pods/blooms!). */
function drawStageBud(ctx, m, f, R, spec, anim = {}) {
  if (spec.archetype === 'ammonite' || spec.archetype === 'helixshell') {
    drawAmmoniteCoil(ctx, m, f, R * 0.82, {
      whorls: 1.8, growth: 0.20, helixPitch: spec.archetype === 'helixshell' ? 0.6 : 0,
      transverseRibs: 16, secM: 5, siphons: false, anchor: 'base',
    }, anim)
    return
  }
  drawCalyx(ctx, m, f, R * 0.92, Math.max(4, Math.min(6, Math.round(spec.s1?.[0] ?? 5))), anim)
  drawSuperShell(ctx, m, f, R * 0.76, {
    ...spec,
    s2: [2, 1.4, 2.2, 1.1],
    scale: [0.68, 1.38, 0.68],
    crater: 0,
    ornament: null,
    core: null,
    anchor: 'base',
  }, { ...anim, noOrnaments: true, noCore: true })
}

/**
 * Draw one primary sculptural organ according to `spec.archetype` (dispatches to Haeckel cage, split geode/clam,
 * logarithmic ammonite coil, or sculpted superformula shell + calyx/cactus flower!).
 */
function drawOrgan(ctx, m, f, R, spec, morph, anim = {}, opts = {}) {
  const { rng } = ctx
  const arch = spec.archetype
  const isBud = !!opts.bud
  if (isBud) {
    drawStageBud(ctx, m, f, R, spec, anim)
    return
  }

  // Mutate s1 symmetry subtly per seed morph
  const m1 = morph.m1 ?? spec.s1?.[0] ?? 5
  const modSpec = {
    ...spec,
    s1: [m1, spec.s1?.[1] ?? 1, spec.s1?.[2] ?? 1, spec.s1?.[3] ?? 1],
    twist: (spec.twist ?? 0) + (morph.twistAdd ?? 0),
    spineScale: morph.spineScale ?? 1,
    seedOff: (morph.seedOff ?? 1.7) + (anim.toneShift ?? 0) * 11,
  }

  if (arch === 'radiolaria' || arch === 'glasssponge' || arch === 'nebulaegg' || arch === 'aetherpod' || arch === 'lantern') {
    const isLantern = arch === 'lantern'
    if (isLantern) drawCalyx(ctx, m, f, R * 0.72, 5, anim)
    drawHaeckelCage(ctx, m, f, R, {
      ...modSpec,
      cageRibs: isLantern ? Math.max(5, Math.min(8, m1)) : m1,
      ribRadius: isLantern ? 0.044 : arch === 'aetherpod' ? 0.048 : 0.052,
      ringCount: isLantern ? 2 : opts.ringCount ?? morph.ringCount ?? 2,
      spineLen: isLantern ? 0.16 : opts.spineLen ?? morph.spineLen ?? 0.85,
      coreStyle: arch === 'glasssponge' || arch === 'nebulaegg' ? 'crystal' : 'pored',
      coreScale: isLantern ? 0.36 : 0.42,
      openBottom: opts.openBottom ?? false,
      tripod: opts.tripod ?? 0,
      trails: opts.trails ?? 0,
    }, anim)
    return
  }

  if (arch === 'diatom') {
    // Ornate terraced silica diatom frustule + concentric lacy outer rim ring & radial needle coronet!
    const discSpec = {
      ...modSpec,
      sculpt: 'pored',
      scale: opts.boat ? [1.65, 0.34, 0.62] : [1.32, 0.34, 1.32],
      fluteAmp: 0.14,
      poreFreq: 5.2,
      poreDepth: 0.11,
      ornament: 'urchinSpines',
      ornamentCount: Math.max(10, m1 * 2),
      spineScale: 0.62 * (morph.spineScale ?? 1),
      glass: true,
    }
    drawSuperShell(ctx, m, f, R, discSpec, anim)
    // Add crisp terraced equatorial silica hoop & radial bridge spokes (0.000 contact!)
    applyAnchor(m, f, R, anim)
    const segs = ctx.k(32, 16)
    const rx = opts.boat ? 1.05 : 0.94, rz = opts.boat ? 0.50 : 0.94
    const ringPts = []
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * TAU
      const rad = 0.86 + 0.14 * superRadius(th, m1, 0.6, 1.5, 1.5)
      ringPts.push([rad * Math.cos(th) * rx, 0, rad * Math.sin(th) * rz])
    }
    tube(m, ringPts, {
      sides: 5, cap: 'none', keepRoot: true, radius: () => 0.048,
      paint: t => m.flex(0).skin(0.55, 0.92, 0.55).ink(mixc(ctx.pal.backAt(0.45), ctx.pal.rim, 0.6), 0.78).glow(),
    })
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU
      const rad = 0.86 + 0.14 * superRadius(a, m1, 0.6, 1.5, 1.5)
      tube(m, [[0, 0, 0], [rad * Math.cos(a) * rx, 0, rad * Math.sin(a) * rz]], {
        sides: 4, cap: 'none', keepRoot: true, radius: () => 0.036,
        paint: () => m.flex(0).skin(0.55, 0.92, 0.55).ink(ctx.pal.rim, 0.75).glow(),
      })
    }
    m.at()
    return
  }

  if (arch === 'geode' || arch === 'bivalve' || arch === 'birdnest') {
    drawSplitGeodeOrClam(ctx, m, f, R, {
      splitMode: arch === 'bivalve' ? 'bivalve' : arch === 'birdnest' ? 'nestCup' : (opts.splitMode ?? 'geodeCup'),
      fill: arch === 'geode' ? 'crystals' : 'pearls',
      flutes: arch === 'bivalve' ? Math.max(10, m1) : m1,
      fluteAmp: arch === 'bivalve' ? 0.15 : 0.10,
      openAngle: morph.openAngle ?? 1.05,
      pearls: arch === 'birdnest' ? rng.int(5, 8) : rng.int(3, 5),
      scale: spec.scale ?? [1.05, 0.96, 1.05],
      jagged: arch === 'geode' ? 0.16 : 0.05,
      rough: arch === 'geode' ? 0.14 : 0.07,
      seedOff: modSpec.seedOff,
      drift: spec.drift,
    }, anim)
    return
  }

  if (arch === 'ammonite' || arch === 'helixshell') {
    drawAmmoniteCoil(ctx, m, f, R, {
      whorls: arch === 'helixshell' ? rng.range(2.6, 3.6) : rng.range(1.85, 2.45),
      growth: arch === 'helixshell' ? 0.13 : 0.24,
      helixPitch: arch === 'helixshell' ? rng.range(0.68, 1.05) : (opts.helixPitch ?? 0),
      transverseRibs: arch === 'helixshell' ? rng.int(18, 28) : rng.int(22, 34),
      secM: m1,
      pearl: spec.pearl ?? 0.55,
      seedOff: modSpec.seedOff,
      anchor: spec.anchor ?? 'base',
      siphons: opts.siphons !== false,
    }, anim)
    return
  }

  if (arch === 'crystalegg' || arch === 'sporegem') {
    if (opts.splitCrystal) {
      drawSplitGeodeOrClam(ctx, m, f, R, {
        splitMode: 'geodeCup', fill: 'crystals', flutes: 6, jagged: 0.18, rough: 0.14, seedOff: modSpec.seedOff,
      }, anim)
      return
    }
    // Monumental faceted crystal egg/gem flanked by angled collar crystal shards
    drawSuperShell(ctx, m, f, R, { ...modSpec, sculpt: 'faceted', facet: true, ornament: null }, anim)
    applyAnchor(m, f, R, anim)
    drawLocalCrystalCluster(ctx, m, [0, 0.06, 0], UP, 0.42, ctx.detail > 0.45 ? 6 : 4, modSpec.seedOff)
    m.at()
    return
  }

  if (arch === 'cactus' || arch === 'barrelcactus') {
    const info = drawSuperShell(ctx, m, f, R, {
      ...modSpec,
      sculpt: 'cactus',
      fluteAmp: arch === 'cactus' ? 0.22 : 0.17,
      ornament: 'areoles',
      scale: opts.columnar ? [0.76, 1.55, 0.76] : (modSpec.scale ?? [1.14, 0.96, 1.14]),
    }, anim)
    // Crown hero cactus domes with 1-3 sculpted desert blossoms!
    if (opts.flower !== false && R > ctx.height * 0.18) {
      const topP = mad(f.o, f.y, R * (info.maxY - 0.05))
      const blooms = opts.blooms ?? rng.int(1, 3)
      for (let b = 0; b < blooms; b++) {
        const a = b * GOLDEN + modSpec.seedOff
        const rad = b === 0 ? 0 : R * 0.24
        const bf = frame(add(topP, add(mul(f.x, Math.cos(a) * rad), mul(f.z, Math.sin(a) * rad))), norm(add(f.y, mul(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), b === 0 ? 0.05 : 0.35))))
        drawCactusFlower(ctx, m, bf, R * (b === 0 ? 0.36 : 0.25), rng, anim)
      }
    }
    return
  }

  if (arch === 'starfruit' || arch === 'pentabloom' || arch === 'chrysalis' || arch === 'gourd' || arch === 'melon' || arch === 'calabash') {
    if (arch === 'starfruit' || arch === 'pentabloom' || arch === 'chrysalis') {
      drawCalyx(ctx, m, f, R * 0.74, Math.max(4, Math.min(6, m1)), anim)
    }
    drawSuperShell(ctx, m, f, R, {
      ...modSpec,
      sculpt: arch === 'melon' ? 'horned' : arch === 'chrysalis' ? 'terraced' : 'fluted',
      waist: arch === 'calabash' ? 0.85 : 0,
      fluteAmp: arch === 'starfruit' ? 0.22 : arch === 'gourd' ? 0.18 : 0.14,
      ornament: arch === 'melon' ? 'horns' : arch === 'pentabloom' ? 'cilia' : null,
      crater: arch === 'pentabloom' ? 0.54 : (modSpec.crater ?? 0),
      fissureGlow: arch === 'chrysalis',
    }, anim)
    return
  }

  if (arch === 'urchin' || arch === 'crownurchin') {
    drawSuperShell(ctx, m, f, R, {
      ...modSpec,
      sculpt: 'pored',
      poreFreq: 4.8,
      poreDepth: 0.11,
      fluteAmp: 0.13,
      ornament: arch === 'crownurchin' ? 'thorns' : 'urchinSpines',
      crater: arch === 'crownurchin' ? 0.44 : 0.12,
      core: arch === 'crownurchin' ? 'star' : null,
    }, anim)
    return
  }

  if (arch === 'earthstar') {
    // Split recurved leathery earthstar exoperidium rays cradling a deeply pored spore dome!
    drawSuperShell(ctx, m, f, R * 0.84, {
      ...modSpec,
      sculpt: 'pored',
      poreFreq: 5.2,
      poreDepth: 0.13,
      crater: 0.35,
      ornament: 'cilia',
      ornamentCount: 16,
    }, anim)
    // 5-8 recurved thick star petals hugging the base of the spore sac
    const rays = Math.max(5, Math.min(8, m1))
    const petalLen = R > ctx.height * 0.26 ? 1.44 : 1.12
    applyAnchor(m, f, R, anim)
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU
      const rf = frame([0, 0.04, 0], norm([Math.cos(a), 0.22, Math.sin(a)]), UP)
      surface(m, 5, 8, (u, v) => {
        const x = (u - 0.5) * 2
        const w = Math.sin(Math.pow(v, 0.6) * Math.PI) * 0.42
        const lx = x * w
        const ly = v * petalLen
        const lz = Math.sin(v * Math.PI * 0.85) * 0.36 - v * v * 0.44 + (1 - Math.abs(x)) * 0.08
        return [
          rf.o[0] + rf.x[0] * lx + rf.y[0] * ly + rf.z[0] * lz,
          rf.o[1] + rf.x[1] * lx + rf.y[1] * ly + rf.z[1] * lz,
          rf.o[2] + rf.x[2] * lx + rf.y[2] * ly + rf.z[2] * lz,
        ]
      }, {
        thin: true,
        paint: (u, v, p) => {
          const wP = m.world(p)
          const col = ctx.mark(mixc(shade(ctx.pal.base, 0.55), ctx.pal.backAt(0.32 + v * 0.45), 0.35 + v * 0.55), wP, v)
          m.flex(0).skin(0.28, 0.36, 0.06).ink(col, clamp((0.42 + 0.52 * v) * ctx.ground(wP), 0.3, 1)).glow()
        },
      })
    }
    m.at()
    return
  }

  if (arch === 'hexacoral') {
    drawSuperShell(ctx, m, f, R, {
      ...modSpec,
      sculpt: 'hexCrater',
      poreFreq: 4.6,
      poreDepth: 0.16,
      crater: 0.24,
      ornament: 'cups',
      ornamentCount: 10,
    }, anim)
    return
  }

  // Default sculpted superformula shell (prismpod, octapod, triskelpod, sporesphere, shelltotem)
  drawSuperShell(ctx, m, f, R, {
    ...modSpec,
    sculpt: arch === 'prismpod' ? 'faceted' : arch === 'shelltotem' ? 'terraced' : arch === 'octapod' ? 'ribbed' : 'fluted',
    fissureGlow: arch === 'octapod' || arch === 'triskelpod',
  }, anim)
}

/**
 * Declarative Multi-Plan Hero Colony Compiler (`makeSuperBuilder`):
 * Every family switches across 3–4 genuinely dramatic silhouettes per seed via `ctx.once('plan', ...)`
 * + per-seed symmetry/posture/ornament morphs, zero-tear `Grower` skeletons, and morphology-matched anchors!
 */
export function makeSuperBuilder(spec) {
  return function buildSuperHero(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.55, 1.75)
    const tipS = clamp(g.tipSize ?? 1, 0.72, 1.38)
    const hTot = H * sLen
    const drift = !!spec.drift
    const origin = [0, 0, 0]

    // 1) Select 1 of 3-4 genuinely distinct architectural plans per seed!
    const planWeights = spec.plans ?? (drift
      ? { sphereCage: 3, triPod: 3, spindle: 2, crownBell: 2 }
      : { monolith: 3, cluster: 3, candelabra: 2, arch: 2 })
    const plan = ctx.once('plan', r => r.weighted(planWeights))

    // 2) Per-seed morphological trait mutations (symmetry, twist, lean, spine scale, aperture)
    const [mMin, mMax] = spec.mRange ?? [Math.max(3, (spec.s1?.[0] ?? 5) - 1), (spec.s1?.[0] ?? 5) + 2]
    const morph = ctx.once('morph', r => ({
      m1: r.int(mMin, mMax),
      twistAdd: r.range(-0.35, 0.45),
      spineScale: r.range(0.78, 1.32),
      spineLen: r.range(0.68, 1.25),
      ringCount: r.int(1, 3),
      openAngle: r.range(0.75, 1.48),
      lean: r.range(0.08, 0.34),
      leanYaw: r.range(0, TAU),
      seedOff: r.range(0.5, 45),
    }))

    const baseStyle = spec.baseAnchor ?? 'rock'

    // =========================================================================
    // A. FLOATING / ADRIFT PLANS (Radiolaria, Diatoms, Nebula Egg, Spore Sphere, Aether Pod)
    //    All parts connected into ONE single zero-tear component around `center`!
    // =========================================================================
    if (drift) {
      const R = H * (spec.radius ?? 0.35) * tipS
      const center = [0, H * 0.66, 0]
      ctx.body = { c: center, r: R * 1.45 }
      const anim = { worldRoot: center, bindFlex: 0, bindPhase: 0.15, part: false }

      if (plan === 'triPod' || plan === 'crownBell' || plan === 'cometEgg' || plan === 'jellyBurr') {
        const isTripod = plan === 'triPod'
        const isBell = plan === 'crownBell' || plan === 'jellyBurr'
        const tiltF = frame(center, outDir(morph.leanYaw, isTripod ? 0.14 : 0.24))
        drawOrgan(ctx, m, tiltF, R * 0.96, { ...spec, anchor: 'center' }, morph, anim, {
          openBottom: isBell,
          tripod: isTripod ? rng.int(3, 4) : 0,
          trails: isBell ? rng.int(6, 10) : plan === 'cometEgg' ? rng.int(5, 8) : 0,
          ringCount: isTripod ? 2 : 3,
          spineLen: isTripod ? 1.15 : 0.85,
        })
        m.at()
        return
      }

      if (plan === 'spindle' || plan === 'tandemPod' || plan === 'chain') {
        // Multi-body linked drifter chain / stacked biconical spindle joined by sculpted silica axle!
        const links = plan === 'chain' ? rng.int(2, 4) : 2
        const axisDir = outDir(morph.leanYaw, rng.range(0.55, 1.05))
        const span = R * (links === 2 ? 1.18 : 1.55)
        const pA = mad(center, axisDir, -span * 0.5)
        const pB = mad(center, axisDir, span * 0.5)
        // Central connecting silica axle
        m.at().root(center, UP, false).bind(0, 0.15).flex(0); m.held = true
        tube(m, [pA, center, pB], {
          sides: 6, cap: 'round', keepRoot: true, radius: t => R * mix(0.05, 0.08, Math.sin(t * Math.PI)),
          paint: t => m.flex(0).skin(0.4, 0.88, 0.45).ink(mixc(pal.backAt(0.35), pal.rim, 0.5), 0.72).glow(),
        })
        m.held = false; m.at()
        for (let i = 0; i < links; i++) {
          const t = links === 1 ? 0.5 : i / (links - 1)
          const pos = lerp(pA, pB, t)
          const sz = R * (i === 0 ? 0.76 : mix(0.52, 0.68, (i * 0.618) % 1))
          const fL = frame(pos, axisDir)
          drawOrgan(ctx, m, fL, sz, {
            ...spec,
            anchor: 'center',
            scale: plan === 'spindle' ? [0.80, 1.18, 0.80] : spec.scale,
          }, morph, { ...anim, toneShift: (i - 0.5) * 0.15 }, { spineLen: 0.88, ringCount: 2 })
        }
        m.at()
        return
      }

      if (plan === 'twinOrbit' || plan === 'twinDrift' || plan === 'swarmPod' || plan === 'ringedSpore' || plan === 'ringGlider') {
        // Hero central drifter + tilted lacy orbital halo ring OR bridged satellite swarm!
        const fMain = frame(center, outDir(morph.leanYaw, 0.18))
        drawOrgan(ctx, m, fMain, R * 0.92, { ...spec, anchor: 'center' }, morph, anim, { spineLen: 0.9 })
        const sats = rng.int(3, 6)
        const orbitR = R * 1.38
        const ringF = frame(center, outDir(morph.leanYaw + 0.8, rng.range(0.35, 0.85)))
        // Tilted orbital silica ring bridging all satellites into 1 connected component!
        m.at(ringF, 1).root(center, UP, false).bind(0, 0.15).flex(0); m.held = true
        const segs = ctx.k(32, 16)
        const rPts = Array.from({ length: segs + 1 }, (_, j) => {
          const a = (j / segs) * TAU
          return [Math.cos(a) * orbitR, Math.sin(a * 3) * R * 0.08, Math.sin(a) * orbitR]
        })
        tube(m, rPts, {
          sides: 5, cap: 'none', keepRoot: true, radius: () => R * 0.036,
          paint: t => m.flex(0).skin(0.45, 0.9, 0.48).ink(mixc(pal.backAt(0.35), pal.rim, 0.65), 0.75).glow(),
        })
        for (let i = 0; i < sats; i++) {
          const a = (i / sats) * TAU + 0.3
          const pOut = [Math.cos(a) * orbitR, Math.sin(a * 3) * R * 0.08, Math.sin(a) * orbitR]
          // Radial spoke bridging center -> orbital ring
          tube(m, [[0, 0, 0], mul(pOut, 0.5), pOut], {
            sides: 4, cap: 'none', keepRoot: true, radius: t => R * mix(0.04, 0.024, t),
            paint: t => m.flex(0).skin(0.4, 0.86, 0.38).ink(pal.rim, 0.65 + 0.3 * t).glow(),
          })
          const wOut = m.world(pOut)
          const satDir = norm(sub(wOut, center))
          m.held = false; m.at()
          drawSuperShell(ctx, m, frame(wOut, satDir), R * rng.range(0.24, 0.34), {
            ...spec, anchor: 'center', ornament: null, core: null, sculpt: 'faceted',
          }, { ...anim, noOrnaments: true, noCore: true, toneShift: (i % 3 - 1) * 0.14 })
          m.at(ringF, 1).root(center, UP, false).bind(0, 0.15).flex(0); m.held = true
        }
        m.held = false; m.at()
        return
      }

      // Default hero drifter (`sphereCage`, `wheel`, `triStar`, `boat`, `orbitalCage`, `splitOvum`, `polyBurr`, `wingGlider`)
      const isBoat = plan === 'boat'
      const isTri = plan === 'triStar'
      const fHero = frame(center, outDir(morph.leanYaw, rng.range(0.12, 0.36)))
      drawOrgan(ctx, m, fHero, R * 1.05, {
        ...spec,
        anchor: 'center',
        s1: isTri ? [rng.pick([3, 4]), 0.34, 1.35, 1.35] : spec.s1,
      }, { ...morph, m1: isTri ? rng.pick([3, 4]) : morph.m1 }, anim, {
        boat: isBoat,
        trails: plan === 'polyBurr' || plan === 'wingGlider' || plan === 'orbitalCage' ? rng.int(4, 7) : 0,
        spineLen: 1.05,
        ringCount: 2,
      })
      m.at()
      return
    }

    // =========================================================================
    // B. GROUNDED PLANS (3–4 Dramatically Different Silhouettes Per Family!)
    // =========================================================================

    // --- PLAN 1: MONUMENTAL SOLO / HERO DOME / GIANT CLAM / OPEN GEODE HALVES / MONUMENT COIL ---
    if (plan === 'monolith' || plan === 'heroDome' || plan === 'highCrown' || plan === 'giantClam' || plan === 'openHalves'
      || plan === 'monumentCoil' || plan === 'diadem' || plan === 'earthstar' || plan === 'monumentChalice'
      || plan === 'monolithBarrel' || plan === 'monolithShard' || plan === 'hornedHero' || plan === 'heroBottle'
      || plan === 'turbanMonolith' || plan === 'solitaryChalice' || plan === 'vaseBasket' || plan === 'starTest'
      || plan === 'cleftCrystal' || plan === 'splitPrism') {
      const R = H * (spec.radius ?? 0.44) * tipS
      const isTall = plan === 'monolithShard' || plan === 'vaseBasket' || plan === 'cleftCrystal' || plan === 'heroBottle'
      const anchorKind = plan === 'solitaryChalice' || plan === 'hornedHero' || plan === 'turbanMonolith' ? 'rosette' : baseStyle
      drawBaseAnchor(ctx, m, H, R * 0.78, anchorKind, rng, origin)

      const dir = outDir(morph.leanYaw, morph.lean * 0.55)
      const basePos = [0, H * (anchorKind === 'rock' ? 0.045 : -0.004), 0]
      const scaleMod = plan === 'starTest' ? [1.45, 0.48, 1.45]
        : plan === 'highCrown' ? [1.08, 1.06, 1.08]
          : isTall ? [0.88, 1.46, 0.88]
            : spec.scale

      drawOrgan(ctx, m, frame(basePos, dir), R, { ...spec, scale: scaleMod, anchor: 'base' }, morph, {
        worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false,
      }, {
        splitMode: plan === 'openHalves' || plan === 'giantClam' ? 'bivalve' : (plan === 'monumentChalice' ? 'nestCup' : 'geodeCup'),
        splitCrystal: plan === 'cleftCrystal' || plan === 'splitPrism',
        columnar: plan === 'vaseBasket',
        blooms: rng.int(2, 4),
      })

      // Optional asymmetric flanking juveniles / buds / shards for organic scale contrast!
      if (plan === 'monolithShard' || plan === 'hornedHero' || plan === 'turbanMonolith' || plan === 'solitaryChalice' || plan === 'heroBottle') {
        const subs = rng.int(2, 3)
        for (let i = 0; i < subs; i++) {
          const a = morph.leanYaw + Math.PI * 0.6 + i * 1.9 + rng.range(-0.2, 0.2)
          const distR = R * rng.range(0.68, 0.96)
          const subR = R * rng.range(0.36, 0.52)
          const subPos = [Math.cos(a) * distR, H * 0.01, Math.sin(a) * distR]
          drawOrgan(ctx, m, frame(subPos, outDir(a, rng.range(0.22, 0.42))), subR, { ...spec, anchor: 'base' }, morph, {
            worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false, toneShift: (i - 1) * 0.14,
          }, { bud: i === subs - 1 && plan === 'solitaryChalice', flower: false })
        }
      }
      m.at()
      return
    }

    // --- PLAN 2: ASYMMETRIC REEF / DRUSE / MOUND / PATCH CLUSTER ---
    if (plan === 'cluster' || plan === 'reefCluster' || plan === 'splitClutch' || plan === 'druseCluster'
      || plan === 'reefTrio' || plan === 'spireCluster' || plan === 'colonyMound' || plan === 'clusteredMound'
      || plan === 'burrCluster' || plan === 'moundColony' || plan === 'barrelClump' || plan === 'vineCluster'
      || plan === 'melonPatch' || plan === 'desertCluster' || plan === 'carapaceMound' || plan === 'reefBoulder'
      || plan === 'nestCluster' || plan === 'crownCluster' || plan === 'nestBowl' || plan === 'reefStack') {
      const R0 = H * (spec.radius ?? 0.34) * tipS
      const isVine = plan === 'vineCluster' || plan === 'melonPatch' || plan === 'desertCluster'
      drawBaseAnchor(ctx, m, H, R0 * 0.95, isVine ? 'rosette' : baseStyle, rng, origin)

      // Hero central member (tilted organically)
      const heroDir = outDir(morph.leanYaw, morph.lean * 0.7)
      drawOrgan(ctx, m, frame([0, H * 0.02, 0], heroDir), R0 * 1.05, { ...spec, anchor: 'base' }, morph, {
        worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false,
      }, {
        splitMode: plan === 'splitClutch' || plan === 'nestBowl' ? 'geodeCup' : (spec.archetype === 'bivalve' ? 'bivalve' : spec.archetype === 'birdnest' ? 'nestCup' : 'geodeCup'),
        blooms: rng.int(1, 3),
      })

      // Asymmetric halo of graduated pups, tilted shells, and tight young buds
      const count = rng.int(3, 6)
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + morph.leanYaw + rng.range(-0.28, 0.28)
        const distR = R0 * rng.range(0.62, 1.05)
        const rSub = R0 * rng.range(0.38, 0.72)
        const tilt = rng.range(0.18, 0.56)
        const pSub = [Math.cos(a) * distR, H * 0.008, Math.sin(a) * distR]

        // Connecting vine or root-bridge sharing exact `origin` root for 0.00% tear!
        m.at().root(origin, UP, false).bind(0, 0).flex(0); m.held = true
        tube(m, [[0, H * 0.02, 0], [pSub[0] * 0.5, H * 0.045, pSub[2] * 0.5], pSub], {
          sides: ctx.sides(7), cap: 'round', keepRoot: true,
          radius: t => mix(R0 * 0.14, rSub * 0.16, t),
          paint: (t, a, p) => m.flex(0).skin(0.28, 0.45, 0.06).ink(ctx.mark(shade(pal.stemAt(0.15 + t * 0.45), 0.72), p, t), 0.55 + 0.35 * t).glow(),
        })
        m.held = false; m.at()

        const isYoungBud = i === count - 1 && (spec.archetype === 'earthstar' || spec.archetype === 'gourd' || spec.archetype === 'melon' || spec.archetype === 'birdnest')
        drawOrgan(ctx, m, frame(pSub, outDir(a, tilt)), rSub, { ...spec, anchor: 'base' }, morph, {
          worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false, toneShift: (i % 3 - 1) * 0.13,
        }, {
          bud: isYoungBud,
          flower: i < 2,
          splitMode: i % 2 === 0 && spec.archetype === 'geode' ? 'geodeCup' : 'bivalve',
          helixPitch: plan === 'spireCluster' && i % 2 === 1 ? 0.55 : 0,
        })
      }

      if (isVine) {
        // Sprawling curling vine tendrils radiating out around the gourd/melon patch (unified origin root!)
        m.at().root(origin, UP, false).bind(0, 0).flex(0); m.held = true
        for (let v = 0; v < 4; v++) {
          const a = v * GOLDEN + morph.leanYaw
          const pts = []
          for (let j = 0; j <= 7; j++) {
            const t = j / 7
            const ang = a + t * 1.4 * (v % 2 ? 1 : -1)
            const rr = R0 * (0.4 + t * 1.45)
            pts.push([Math.cos(ang) * rr, H * (0.02 + Math.sin(t * Math.PI) * 0.06 * (1 - t * 0.4)), Math.sin(ang) * rr])
          }
          tube(m, pts, {
            sides: ctx.sides(6), cap: 'point', keepRoot: true,
            radius: t => mix(H * 0.018, H * 0.005, t),
            paint: (t, a2, p) => m.flex(0).skin(0.28, 0.45, 0.06).ink(ctx.mark(shade(pal.stemAt(0.18 + t * 0.5), 0.76), p, t), 0.55 + 0.4 * t).glow(),
          })
        }
        m.held = false; m.at()
      }
      m.at()
      return
    }

    // --- PLAN 3: LEANING TOTEM / AUGER SPIRE / CAIRN / BARNACLE TOWER / TWIN SPIRES ---
    if (plan === 'totem' || plan === 'augerSpire' || plan === 'twinTurrets' || plan === 'barnacleSpire'
      || plan === 'tieredSpire' || plan === 'cairn' || plan === 'clamTower' || plan === 'tieredTotem'
      || plan === 'twinPillars' || plan === 'twinSpire' || plan === 'twinSpires' || plan === 'stackedSquash'
      || plan === 'bottleTotem' || plan === 'prismSpire' || plan === 'armoredTotem' || plan === 'spiralTotem'
      || plan === 'towerCoral' || plan === 'shelfNests' || plan === 'columnarStar') {
      const isTwin = plan === 'twinTurrets' || plan === 'twinPillars' || plan === 'twinSpire' || plan === 'twinSpires' || plan === 'columnarStar'
      const stemFlex = 0.16
      const R0 = H * (spec.radius ?? 0.28) * tipS
      drawBaseAnchor(ctx, m, H, R0 * 0.85, baseStyle, rng, origin)

      if (isTwin) {
        // Dramatic leaning pair/trio of tall sculpted columns/spires rising from shared rock/holdfast base!
        const towers = plan === 'columnarStar' ? rng.int(2, 3) : rng.int(2, 3)
        for (let k = 0; k < towers; k++) {
          const a = morph.leanYaw + (k / towers) * TAU + rng.range(-0.3, 0.3)
          const tilt = k === 0 ? rng.range(0.06, 0.16) : rng.range(0.24, 0.46)
          const sz = R0 * (k === 0 ? 1.25 : rng.range(0.68, 0.92))
          const pos = [Math.cos(a) * R0 * (k === 0 ? 0.06 : 0.48), H * 0.015, Math.sin(a) * R0 * (k === 0 ? 0.06 : 0.48)]
          drawOrgan(ctx, m, frame(pos, outDir(a, tilt)), sz, {
            ...spec,
            scale: [0.82, 1.55, 0.82],
            anchor: 'base',
          }, morph, {
            worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false, toneShift: (k - 1) * 0.15,
          }, { columnar: true, blooms: k === 0 ? 2 : 1 })
        }
        m.at()
        return
      }

      // Seamless organic stacked cairn / coral / gourd / barnacle tower (unified origin pivot -> 0.00% tear, NO L-brackets!)
      const tiers = rng.int(3, 4)
      const info = measureShell(spec)
      const unitH = Math.max(0.55, info.maxY - info.minY)
      const isGeode = spec.archetype === 'geode'
      const spinePts = [[0, -H * 0.008, 0]]
      const nodes = []
      let y = H * 0.04
      const leanX = Math.cos(morph.leanYaw) * H * 0.10
      const leanZ = Math.sin(morph.leanYaw) * H * 0.10
      for (let i = 0; i < tiers; i++) {
        const q = i / Math.max(1, tiers - 1)
        const r = R0 * mix(1.08, 0.56, q)
        const sway = Math.sin(q * Math.PI * 1.15)
        const p = [leanX * q + sway * H * 0.045, y, leanZ * q + Math.cos(q * Math.PI) * H * 0.03 * q]
        nodes.push({ p, r, q })
        spinePts.push(p)
        y += r * (isGeode ? 1.15 : unitH * 0.92) + H * 0.025
      }

      // Sculpted organic core neck column uniting stacked tiers directly (unified origin root -> 0.00% tear!)
      const smoothSpine = curve(spinePts, Math.max(16, tiers * 6))
      m.at().root(origin, UP, false).bind(0, 0).flex(0); m.held = true
      tube(m, smoothSpine, {
        sides: ctx.sides(8), cap: 'round', keepRoot: true,
        radius: t => R0 * mix(0.36, 0.14, t) * (1 + 0.14 * Math.sin(t * Math.PI * tiers * 2)),
        paint: (t, a, qp) => m.flex(0).skin(0.26, 0.42, 0.06).ink(ctx.mark(shade(pal.stemAt(0.16 + t * 0.45), 0.72), qp, t), clamp((0.46 + 0.48 * (0.5 + 0.5 * Math.sin(a * 5))) * ctx.ground(qp), 0.3, 1)).glow(),
      })
      for (const nd of nodes) {
        turned(m, [nd.p[0], nd.p[1] - nd.r * 0.08, nd.p[2]], UP, nd.r * 0.36, PROF_AREOLE, {
          sides: 8,
          paint: q => m.flex(0).skin(0.28, 0.45, 0.06).ink(shade(pal.stemAt(0.22 + nd.q * 0.4), 0.72), 0.5 + 0.45 * q).glow(),
        })
      }
      m.held = false; m.at()

      for (let i = 0; i < nodes.length; i++) {
        const { p, r, q } = nodes[i]
        const tiltA = morph.leanYaw + i * 2.1
        const dir = norm([Math.cos(tiltA) * (isGeode ? 0.24 : 0.16), 1, Math.sin(tiltA) * (isGeode ? 0.24 : 0.16)])
        drawOrgan(ctx, m, frame(p, dir), r, { ...spec, anchor: 'base' }, morph, {
          worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false, toneShift: (q - 0.5) * 0.22,
          noOrnaments: i > 0 && spec.ornament === 'cups',
        }, { flower: i === nodes.length - 1, splitMode: spec.archetype === 'birdnest' ? 'nestCup' : 'geodeCup' })
      }
      m.at()
      return
    }

    // --- PLAN 4: VAULTED BOTANICAL / CORAL ARCHES (Wide graceful arches anchored right at BOTH feet!) ---
    if (plan === 'arch' || plan === 'vaultedArch' || plan === 'archSpire' || plan === 'pagodaArch'
      || plan === 'canopyArch' || plan === 'lanternArch' || plan === 'trellisArch' || plan === 'vineArch'
      || plan === 'archTrellis' || plan === 'starArch' || plan === 'vaultArch' || plan === 'swampArch'
      || plan === 'archCluster') {
      const arches = rng.int(1, 2)
      const pendulous = !!spec.pendulous || plan === 'canopyArch' || plan === 'lanternArch' || plan === 'archTrellis'
      const span = H * rng.range(0.52, 0.66)
      const archH = Math.min(hTot * 0.76, H * rng.range(0.52, 0.72))
      const stemFlex = 0.14
      const R0 = H * (spec.radius ?? 0.22) * tipS
      const isBotanical = plan === 'canopyArch' || plan === 'lanternArch' || plan === 'trellisArch' || plan === 'vineArch' || plan === 'archTrellis' || plan === 'starArch'

      for (let k = 0; k < arches; k++) {
        const yaw = morph.leanYaw + (k / arches) * Math.PI * 0.78 + rng.range(-0.18, 0.18)
        const cx = Math.cos(yaw), cz = Math.sin(yaw)
        const ph = (k * 0.27) % 1
        const segs = 16
        const pts = []
        const asym = rng.range(-0.14, 0.14)
        for (let j = 0; j <= segs; j++) {
          const t = j / segs
          const s = (t - 0.5) * 2
          const wobble = Math.sin(t * Math.PI * 2) * H * 0.045
          const x = cx * s * span - cz * wobble
          const z = cz * s * span + cx * wobble
          const archCurve = Math.pow(Math.sin(t * Math.PI), 0.82)
          const y = archCurve * archH * (k === 0 ? 1 : 0.82) * (1 + asym * s) - H * 0.008 * (1 - archCurve)
          pts.push([x, y, z])
        }
        // Anchor rocky crags / holdfasts / leaf rosettes RIGHT AT BOTH ARCH FEET (never floating in the center!)
        const footA = [pts[0][0], 0, pts[0][2]], footB = [pts[segs][0], 0, pts[segs][2]]
        drawBaseAnchor(ctx, m, H, H * 0.14, isBotanical ? 'corm' : baseStyle, rng, footA)
        drawBaseAnchor(ctx, m, H, H * 0.14, isBotanical ? 'corm' : baseStyle, rng, footB)
        if (isBotanical && k === 0) drawLeafRosette(ctx, m, footA, H * 0.78, rng.int(4, 6), rng)

        const swayAt = t => Math.sin(t * Math.PI) * stemFlex
        const fs = drawOrganicLimb(ctx, m, pts, H * 0.044, H * 0.044, ph, swayAt, { dark: 0.74, flare: 0.35 })

        const podNodes = pendulous ? (k === 0 ? [4, 8, 12] : [4, 12]) : (k === 0 ? [3, 6, 9, 13] : [4, 12])
        for (let idx = 0; idx < podNodes.length; idx++) {
          const j = podNodes[idx]
          const t = fs[j].t
          const p = fs[j].o
          const midW = Math.sin(t * Math.PI)
          let rPod = R0 * mix(0.68, 1.04, midW)
          if (pendulous) rPod = Math.min(rPod, Math.max(H * 0.08, (p[1] - H * 0.18) / 2.4))
          const dir = pendulous
            ? norm([cx * (t - 0.5) * 0.15, -1, cz * (t - 0.5) * 0.15])
            : norm([cx * (t - 0.5) * 0.55, 1, cz * (t - 0.5) * 0.55])
          const pedEnd = mad(p, dir, rPod * 0.18 + H * 0.02)
          m.at().root(p, UP, false).bind(swayAt(t), ph).flex(0); m.held = true
          tube(m, [p, lerp(p, pedEnd, 0.5), pedEnd], {
            sides: 6, cap: 'round', keepRoot: true, radius: () => H * 0.018,
            paint: qt => m.flex(0).skin(0.28, 0.45, 0.06).ink(shade(pal.stemAt(0.3 + qt * 0.4), 0.76), 0.6 + 0.35 * qt).glow(),
          })
          m.held = false; m.at()
          drawOrgan(ctx, m, frame(pedEnd, dir), rPod, { ...spec, anchor: 'base' }, morph, {
            worldRoot: p, bindFlex: swayAt(t), bindPhase: ph, part: false, toneShift: (idx % 3 - 1) * 0.13,
          }, { bud: idx === podNodes.length - 1 && isBotanical })

          if (isBotanical && idx % 2 === 0) {
            const leafDir = norm([-cz * (idx % 4 === 0 ? 1 : -1), 0.42, cx * (idx % 4 === 0 ? 1 : -1)])
            drawCurvedLeaf(ctx, m, frame(p, leafDir, UP), rPod * 0.95, rPod * 0.38, {
              worldRoot: p, bindFlex: swayAt(t), bindPhase: ph, leafPhase: (ph + idx * 0.17) % 1,
            })
          }
        }
      }
      m.at()
      return
    }

    // --- PLAN 5: STARBURST / RADIATING ARMS ---
    if (plan === 'starburst') {
      const rays = rng.int(5, 8)
      const R0 = H * (spec.radius ?? 0.27) * tipS
      const armFlex = 0.22
      drawBaseAnchor(ctx, m, H, R0 * 0.85, baseStyle, rng, origin)
      drawOrgan(ctx, m, frame([0, H * 0.01, 0], UP), R0 * 1.05, { ...spec, anchor: 'base' }, morph, {
        worldRoot: origin, bindFlex: 0, bindPhase: 0, part: false,
      })

      const hub = [0, R0 * 0.42, 0]
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * TAU + morph.leanYaw + rng.range(-0.12, 0.12)
        const elev = mix(0.46, 0.94, (i % 2) * 0.55 + rng.range(0, 0.20))
        const dir = norm([Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev)])
        const L = hTot * rng.range(0.46, 0.72)
        const ph = (i * 0.17) % 1
        const p0 = [0, -H * 0.005, 0]
        const p1 = mad(hub, dir, R0 * 0.55)
        const p2 = add(mad(hub, dir, L * 0.65), [0, L * 0.09, 0])
        const p3 = mad(hub, dir, L)
        // Zero flex inside central earthstar/hub petals (t < 0.48) so ray matches central dome with 0.00% tear!
        drawOrganicLimb(ctx, m, [p0, p1, p2, p3], R0 * 0.13, R0 * 0.055, ph, t => smooth(0.48, 1.0, t) * armFlex, { dark: 0.76 })
        const tipR = R0 * rng.range(0.38, 0.54)
        drawOrgan(ctx, m, frame(p3, dir), tipR, { ...spec, anchor: 'base' }, morph, {
          worldRoot: p3, bindFlex: armFlex, bindPhase: ph, part: false, toneShift: (i % 3 - 1) * 0.14,
        }, { bud: i % 3 === 2 })
      }
      m.at()
      return
    }

    // --- PLAN 6: ORGANIC `Grower` CANDELABRA / WEEPING BOUGH / BOUQUET / STALKED SPRAY ---
    // (Covers: candelabra, weepingBough, weepingLanterns, bouquet, spireSpray, sprayCluster,
    //  crownedStalk, scepter, stalkedPuff, stalkedScallop, stalkedCoils, coralCandelabra,
    //  fanColony, clusterNest, solitaryBell, stalkedMelon, hangingCalabash, stalkedPrisms,
    //  pendulousChime, whirlStalks, tableCoral, branchingStag, stalkedCups)
    const pendulous = !!spec.pendulous || plan === 'weepingBough' || plan === 'weepingLanterns'
      || plan === 'hangingCalabash' || plan === 'pendulousChime' || plan === 'solitaryBell'
    const isSpray = plan === 'spireSpray' || plan === 'sprayCluster' || plan === 'solitaryBell' || plan === 'crownedStalk'
    const isBotanical = spec.archetype === 'starfruit' || spec.archetype === 'pentabloom' || spec.archetype === 'lantern'
      || spec.archetype === 'chrysalis' || spec.archetype === 'gourd' || spec.archetype === 'calabash' || spec.archetype === 'melon'

    const R0 = H * (spec.radius ?? 0.22) * tipS
    const stemFlex = 0.24
    drawBaseAnchor(ctx, m, H, H * 0.16, isBotanical ? 'rosette' : baseStyle, rng, origin)

    // Grow an organic asymmetric branching `Grower` skeleton!
    const G = new Grower(rng, { stemLength: sLen })
    const girth = H * (plan === 'tableCoral' || plan === 'branchingStag' ? 0.044 : 0.026)

    if (isSpray) {
      // Single dramatic arching hero stem with side pedicels / alternating pods + buds!
      const yaw = morph.leanYaw
      const side = [-Math.sin(yaw), 0, Math.cos(yaw)]
      const main = G.limb([0, -H * 0.008, 0], outDir(yaw, rng.range(0.18, 0.36)), H * 0.88, {
        r0: girth * 1.15, r1: girth * 0.42, steps: 12, wander: 0.25,
        bend: [side, -(pendulous ? 1.45 : 0.65)], flare: 0.5, tip: true,
      })
      const branches = plan === 'crownedStalk' ? 0 : rng.int(2, 3)
      for (let i = 0; i < branches; i++) {
        const idx = clamp(Math.round(mix(0.48, 0.82, i / Math.max(1, branches - 1)) * (main.nodes.length - 1)), 2, main.nodes.length - 2)
        const fNode = main.nodes[idx]
        const ba = yaw + (i % 2 === 0 ? 1.25 : -1.25) + rng.range(-0.2, 0.2)
        G.limb(fNode.p, outDir(ba, rng.range(0.72, 1.05)), H * rng.range(0.28, 0.42), {
          r0: fNode.r * 0.72, r1: fNode.r * 0.35, steps: 6, wander: 0.22,
          rise: pendulous ? -0.55 : 0.35, depth: 1, from: fNode, tip: true,
        })
      }
    } else {
      // Multi-branching organic candelabra / bouquet / weeping bough with crisp negative space!
      const trunkSplit = plan === 'bouquet' || plan === 'stalkedScallop' || plan === 'stalkedPrisms' || plan === 'stalkedCups' ? 0.18 : rng.range(0.32, 0.48)
      const arms = rng.int(3, 5)
      const trunk = G.limb([0, -H * 0.008, 0], outDir(morph.leanYaw, morph.lean * 0.65), H * trunkSplit, {
        r0: girth * 1.25, r1: girth * 0.82, steps: 8, wander: 0.20, flare: 0.65, tip: false,
      })
      const forkP = trunk.nodes[trunk.nodes.length - 1]
      for (let i = 0; i < arms; i++) {
        const a = morph.leanYaw + (i / arms) * TAU + rng.range(-0.20, 0.20)
        const tilt = rng.range(0.62, 0.98)
        const side = [-Math.sin(a), 0, Math.cos(a)]
        const L = H * rng.range(0.48, 0.76) * (i === 0 ? 1.12 : 1)
        const b = G.limb(forkP.p, outDir(a, tilt), L, {
          r0: forkP.r * rng.range(0.68, 0.85), r1: girth * 0.38, steps: 9, wander: 0.26,
          bend: pendulous ? [mul(side, -1), -rng.range(0.95, 1.45)] : undefined,
          rise: pendulous ? -0.25 : 0.42,
          depth: 1, from: forkP, tip: true,
        })
        // Occasional secondary twig branching clearly outward from an exact node (0.000 curve contact!)
        if (i < 2 && rng.chance(0.55)) {
          const mIdx = clamp(Math.round(rng.range(0.50, 0.72) * (b.nodes.length - 1)), 2, b.nodes.length - 2)
          const mid = b.nodes[mIdx]
          G.limb(mid.p, outDir(a + rng.range(0.85, 1.35) * rng.sign(), 0.92), L * 0.48, {
            r0: mid.r * 0.7, r1: girth * 0.26, steps: 5, wander: 0.22,
            rise: pendulous ? -0.35 : 0.42, depth: 2, from: mid, tip: true,
          })
        }
      }
    }

    const sk = G.done()
    const tips = drawGrowerTree(ctx, m, sk, stemFlex, { dark: 0.76 })

    // Place hero open organs on primary tips with collision-aware sizing so neighboring pods never clash!
    tips.sort((a, b) => b.p[1] - a.p[1])
    const placed = []
    for (let i = 0; i < tips.length; i++) {
      const tp = tips[i]
      const isSecondaryBud = tp.depth >= 2 || (i === tips.length - 1 && tips.length >= 4 && isBotanical)
      let rHead = R0 * (i === 0 ? 1.02 : tp.depth >= 2 ? 0.54 : rng.range(0.66, 0.85))
      if (pendulous) rHead = Math.min(rHead, Math.max(H * 0.08, (tp.p[1] - H * 0.16) / 2.6), spec.archetype === 'lantern' ? H * 0.15 : H * 0.23)
      const outXZ = Math.hypot(tp.p[0], tp.p[2]) > 1e-4 ? [tp.p[0] / Math.hypot(tp.p[0], tp.p[2]), 0, tp.p[2] / Math.hypot(tp.p[0], tp.p[2])] : [1, 0, 0]
      const headDir = pendulous
        ? norm([outXZ[0] * 0.20, -1, outXZ[2] * 0.20])
        : plan === 'tableCoral'
          ? UP
          : norm(add(tp.dir, [outXZ[0] * 0.25, 0.42, outXZ[2] * 0.25]))
      const pedEnd = add(mad(tp.p, headDir, pendulous ? H * 0.075 : H * 0.02), mul(outXZ, pendulous ? H * 0.08 : 0))
      const centerEst = mad(pedEnd, headDir, rHead * 0.7)
      // Shrink gracefully if another pod is nearby so neighboring organs never collide or tear!
      for (const prev of placed) {
        const d = len(sub(centerEst, prev.c))
        const maxR = d * 0.62 - prev.r * 0.65
        if (maxR < rHead) rHead = Math.max(H * 0.065, maxR)
      }
      placed.push({ c: mad(pedEnd, headDir, rHead * 0.7), r: rHead })

      m.at().root(tp.p, UP, false).bind(tp.flex, tp.phase).flex(0); m.held = true
      tube(m, [tp.p, lerp(tp.p, pedEnd, 0.5), pedEnd], {
        sides: 5, cap: 'round', keepRoot: true, radius: () => Math.max(tp.r * 0.75, H * 0.011),
        paint: qt => m.flex(0).skin(0.28, 0.45, 0.06).ink(shade(pal.stemAt(0.3 + qt * 0.4), 0.78), 0.6 + 0.35 * qt).glow(),
      })
      m.held = false; m.at()

      drawOrgan(ctx, m, frame(pedEnd, headDir), rHead, {
        ...spec,
        scale: plan === 'tableCoral' ? [1.55, 0.44, 1.55] : spec.scale,
        anchor: 'base',
      }, morph, {
        worldRoot: tp.p, bindFlex: tp.flex, bindPhase: tp.phase, part: false, toneShift: (i % 3 - 1) * 0.13,
      }, { bud: isSecondaryBud, flower: i < 2 })

      // Pair botanical stalks with sculpted curved leaves directly on the rendered curve point `tp.leafP`!
      if (isBotanical && !isSecondaryBud && tp.leafP) {
        const lSide = norm(perp(tp.leafDir))
        drawCurvedLeaf(ctx, m, frame(tp.leafP, norm(add(lSide, [0, 0.45, 0])), UP), rHead * 0.95, rHead * 0.38, {
          worldRoot: tp.leafP, bindFlex: tp.leafFlex, bindPhase: tp.phase, leafPhase: (tp.phase + i * 0.2) % 1,
        })
      }
    }
    m.at()
  }
}
