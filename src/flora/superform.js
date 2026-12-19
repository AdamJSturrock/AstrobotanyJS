// 3D Gielis Superformula Shell Generator & Declarative Colony Recipe Engine.
// Builds parametric alien & Earth-inspired shells, urchins, radiolaria, gourds, cacti,
// crystal eggs, lantern pods, totems, arches, nests, and starburst colonies with zero-tear motion.
import { add, clamp, cross, frame, GOLDEN, len, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROLE } from '../motion.js'
import { ROOTS } from '../parts/roots.js'
import { FRUIT_BODIES } from '../parts/fruits-pass.js'

const UP = [0, 1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

// Closed-base ornament profiles: vertex ring 0 sits at [0, 0] (exact shell grid contact, distance 0.000!)
const ORN_SPINE = [[0, 0], [0.48, 0.12], [0.32, 1.2], [0.16, 2.6], [0, 4.0]]
const ORN_ROD = [[0, 0], [0.68, 0.12], [0.8, 1.6], [0.76, 2.2], [0, 3.2]]
const ORN_CILIA = [[0, 0], [0.4, 0.12], [0.3, 1.0], [0.15, 2.0], [0, 2.9]]
const ORN_CUP = [[0, 0], [0.45, 0.25], [0.95, 0.85], [1, 1.05], [0.72, 1.0], [0.3, 0.45], [0, 0.32]]
const ORN_PLATE = [[0, 0], [0.88, 0.12], [1, 0.3], [0.75, 0.46], [0, 0.5]]

/**
 * True Gielis 2D superformula radius:
 *   r(theta) = ( |cos(m * theta / 4) / a|^n2 + |sin(m * theta / 4) / b|^n3 )^(-1 / n1)
 * Safely guarded against division by zero, zero^negative, NaN, and extreme spikes.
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
  if (!Number.isFinite(sum) || sum <= 1e-9) return 0.08
  const r = Math.pow(sum, -1 / en1)
  if (!Number.isFinite(r)) return 0.08
  return clamp(r, 0.08, 2.2)
}

/** Precompute exact normalization bounds for a 3D superformula shell so every recipe has clean unit radius & base height. */
function measureShell(spec) {
  const [m1, n11, n12, n13, a1 = 1, b1 = 1] = spec.s1 ?? [5, 1, 1, 1]
  const [m2, n21, n22, n23, a2 = 1, b2 = 1] = spec.s2 ?? [2, 1.8, 1.8, 1.8]
  const [sx, sy, sz] = spec.scale ?? [1, 1, 1]
  const twist = spec.twist ?? 0
  const flutes = spec.flutes ?? 0, fluteAmp = spec.fluteAmp ?? 0
  const spikes = spec.spikes ?? 0, spikeAmp = spec.spikeAmp ?? 0
  const sculptedRibs = spec.ornament === 'ribs'
  const ribCount = Math.min(12, Math.max(5, Math.round(m1)))

  const raw = (u, v) => {
    const theta = u * TAU - Math.PI
    const phi = (v - 0.5) * Math.PI
    const cp = Math.cos(phi), sp = Math.sin(phi)
    const twistA = twist * (v - 0.5) * TAU
    const r1 = superRadius(theta + twistA, m1, n11, n12, n13, a1, b1)
    const r2 = superRadius(phi, m2, n21, n22, n23, a2, b2)
    let mod = 1
    if (flutes && fluteAmp) mod += fluteAmp * Math.cos(theta * flutes + twist * v * 4) * cp
    if (spikes && spikeAmp) mod += spikeAmp * Math.pow(Math.abs(Math.sin(theta * spikes * 0.5) * Math.cos(phi * spikes * 0.5)), 2.2)
    if (sculptedRibs) {
      // Sculpt crisp raised meridian/helical ribs directly into the watertight superformula shell!
      const ribCrest = Math.pow(Math.abs(Math.cos((theta + twistA * 0.5) * ribCount * 0.5)), 10) * cp
      mod += 0.14 * ribCrest
    }
    const rr = r1 * r2 * mod
    return [rr * cp * Math.cos(theta) * sx, r2 * sp * sy * (1 + (mod - 1) * 0.25), rr * cp * Math.sin(theta) * sz]
  }

  let maxR = 1e-4, minY = Infinity, maxY = -Infinity
  for (let j = 0; j <= 16; j++) {
    for (let i = 0; i < 32; i++) {
      const p = raw(i / 32, j / 16)
      const d = Math.hypot(p[0], p[1], p[2])
      if (d > maxR) maxR = d
      if (p[1] < minY) minY = p[1]
      if (p[1] > maxY) maxY = p[1]
    }
  }
  return { raw, normK: 1 / maxR, minY: minY / maxR, maxY: maxY / maxR, m1, m2, ribCount }
}

/**
 * Draw one 3D Gielis superformula shell + optional inner core + surface ornaments in frame `f` at radius `R`.
 * Zero-tear guarantee: every vertex inside `m.at(f, R)` shares the exact `(root, axis, part, bind)`.
 * Ornaments snap to real shell grid vertices with a closed [0, 0] base at exact distance 0 from the shell.
 */
export function drawSuperShell(ctx, m, f, R, spec, anim = {}) {
  const { pal, lit } = ctx
  const bindFlex = anim.bindFlex ?? 0
  const bindPhase = anim.bindPhase ?? 0
  const isPart = anim.part ?? false
  const worldRoot = anim.worldRoot ?? null
  const anchor = spec.anchor ?? anim.anchor ?? 'base'
  const crater = clamp(spec.crater ?? 0, 0, 0.85)
  const glass = !!spec.glass
  const facet = !!spec.facet
  const pearl = spec.pearl ?? (glass ? 0.55 : 0.22)
  const gloss = spec.gloss ?? (glass ? 0.94 : facet ? 0.88 : 0.72)
  const soft = spec.soft ?? (glass ? 0.86 : 0.52)
  const seamGlow = spec.seamGlow ?? 0.55
  const seamFreq = spec.seamFreq ?? Math.max(2, Math.round(spec.s1?.[0] ?? 5))
  const toneShift = anim.toneShift ?? 0
  const grounded = !spec.drift
  const sculptedRibs = spec.ornament === 'ribs'

  const info = measureShell(spec)
  const yOff = anchor === 'base' ? -info.minY - 0.012 : 0
  const spanY = Math.max(0.25, info.maxY - info.minY)

  const evalPos = (u, v) => {
    const q = info.raw(u, v)
    let x = q[0] * info.normK
    let y = q[1] * info.normK + yOff
    let z = q[2] * info.normK
    if (crater > 0 && v > 0.68) {
      const dip = Math.pow(smooth(0.68, 1, v), 1.35) * crater * spanY * 0.52
      y -= dip
    }
    return [x, y, z]
  }

  const evalSample = (u, v) => {
    const p = evalPos(u, v)
    const eps = 0.015
    const pu = sub(evalPos((u + eps) % 1, v), evalPos((u - eps + 1) % 1, v))
    const pv = sub(evalPos(u, Math.min(0.99, v + eps)), evalPos(u, Math.max(0.01, v - eps)))
    const cr = cross(pv, pu)
    const n = len(cr) > 1e-6 ? norm(cr) : norm([p[0], p[1] - yOff, p[2]])
    return { p, n }
  }

  const applyFrame = () => {
    m.at(f, R)
    if (worldRoot) {
      m.r = [worldRoot[0], worldRoot[1], worldRoot[2], 0, 1, 0]
      m.part = isPart ? 1 : 0
      m.held = true
    } else if (!isPart) {
      m.root([0, 0, 0], UP, false)
    }
    m.bind(bindFlex, bindPhase).flex(0)
  }

  applyFrame()
  const shellStart = m.n

  // Resolution: faceted shells align to lobe multiples; sculpted ribs use enough columns for crisp ridges
  let nu = facet
    ? Math.max(6, Math.round(info.m1) * (ctx.detail > 0.45 ? 2 : 1))
    : sculptedRibs ? Math.max(info.ribCount * 3, ctx.k(36, 18)) : ctx.k(30, 14)
  if (facet && nu < 8) nu *= 2
  const nv = facet ? ctx.k(12, 7) : ctx.k(18, 9)

  // 1) Optional embedded glowing core or fruit inside the shell (bridged directly to shell base pole & core bottom)
  if (spec.core && !anim.noCore) {
    const coreH = spanY * 0.38
    const coreY = anchor === 'base' ? spanY * 0.52 : 0
    const coreBot = spec.core === 'crystal' ? coreY - coreH * 0.42 : spec.core === 'star' ? coreY - 0.26 : coreY - 0.28
    const stemBottom = anchor === 'base' ? (info.minY + yOff) : info.minY
    const pedTop = typeof spec.core === 'string' && FRUIT_BODIES[spec.core] ? coreY : coreBot
    const midY = mix(stemBottom, pedTop, 0.5)
    // Pedicel starts at exact shell bottom pole & ends at exact core bottom vertex (0.000 distance contact!)
    tube(m, [[0, stemBottom, 0], [0, mix(stemBottom, midY, 0.5), 0], [0, midY, 0], [0, mix(midY, pedTop, 0.5), 0], [0, pedTop, 0]], {
      sides: 4, cap: 'none', keepRoot: true,
      radius: t => (t < 0.02 || t > 0.98) ? 0.002 : 0.068,
      paint: t => m.flex(0).skin(0.65, 0.85, pearl * 0.5).ink(pal.throat).glow(pal.glow2, (0.45 + t * 0.4) * lit),
    })
    if (typeof spec.core === 'string' && FRUIT_BODIES[spec.core]) {
      const prev = m.n
      const coreScale = R * 0.26
      const coreWorld = m.world([0, coreY, 0])
      const rootCopy = m.r.slice(), partCopy = m.part
      m.at(frame(coreWorld, f.y), coreScale)
      m.r = rootCopy; m.part = partCopy; m.held = true
      m.bind(bindFlex, bindPhase).flex(0)
      FRUIT_BODIES[spec.core](ctx, m, 0.82, (bindPhase * 13 + prev * 0.01) % 1)
      applyFrame()
    } else if (spec.core === 'crystal') {
      turned(m, [0, coreBot, 0], UP, 0.34, [[0, 0], [0.75, 0.65], [0.85, 1.3], [0, 2.2]], {
        sides: 6,
        paint: v => m.flex(0).skin(0.72, 0.96, 0.5).ink(mixc(pal.throat, pal.tip, v)).glow(pal.glow2, (0.55 + v * 0.45) * lit),
      })
    } else if (spec.core === 'star') {
      turned(m, [0, coreBot, 0], UP, 0.3, PROFILES.ball, {
        sides: 10,
        section: a => 0.65 + 0.5 * Math.abs(Math.cos(a * 2.5)),
        paint: v => m.flex(0).skin(0.78, 0.92, 0.35).ink(pal.tip).glow(pal.glow2, (0.6 + v * 0.4) * lit),
      })
    } else {
      turned(m, [0, coreBot, 0], UP, 0.3, PROFILES.ball, {
        sides: ctx.sides(8),
        paint: v => m.flex(0).skin(0.84, 0.96, 0.4).ink(mixc(pal.throat, pal.tip, 0.35 + v * 0.55)).glow(pal.glow2, (0.55 + v * 0.45) * lit),
      })
    }
  }

  // 2) Main 3D Gielis Superformula Surface
  surface(m, nu, nv, (u, v) => evalPos(u, v), {
    loop: true,
    glass,
    paint: (u, v) => {
      const a = u * TAU - Math.PI
      const twistA = (spec.twist ?? 0) * (v - 0.5) * TAU
      const freq = sculptedRibs ? info.ribCount : seamFreq
      const seam = Math.pow(Math.abs(Math.cos((a + twistA * 0.5) * freq * 0.5)), sculptedRibs ? 8 : facet ? 8 : 12) * Math.sin(v * Math.PI)
      const band = Math.pow(Math.abs(Math.cos((v - 0.5) * Math.PI * Math.max(2, Math.round(info.m2)))), 10)
      const ridge = clamp(seam * (sculptedRibs ? 1.0 : 0.85) + band * 0.35)
      const craterGlow = crater > 0 ? smooth(0.68, 0.96, v) * 0.85 : 0
      const baseCol = glass
        ? mixc(pal.discAt(clamp(0.25 + v * 0.6 + toneShift)), pal.rim, ridge * 0.55 + 0.15)
        : mixc(pal.backAt(clamp(0.18 + v * 0.62 + toneShift)), pal.discAt(clamp(0.35 + v * 0.55)), 0.45 + ridge * 0.45)
      const col = mixc(baseCol, pal.tip, clamp(ridge * (sculptedRibs ? 0.72 : 0.55) + craterGlow * 0.6))
      const ao = clamp(0.58 + 0.42 * smooth(0, 0.55, v) - (crater > 0 ? smooth(0.78, 1, v) * 0.25 : 0), 0.35, 1)
      const gAmt = clamp(ridge * Math.max(seamGlow, sculptedRibs ? 0.82 : 0) + craterGlow * 0.75 + (glass ? 0.14 : 0.05) + smooth(0.86, 1, v) * 0.22) * lit
      m.flex(0).skin(soft - ridge * 0.15, gloss, pearl).ink(col, ao).glow(ridge > 0.5 || craterGlow > 0.3 ? pal.glow2 : pal.glow, gAmt)
    },
  })

  // 3) Optional Surface Ornaments — anchored at EXACT shell grid vertices (0.000 distance contact, zero-tear!)
  const orn = anim.noOrnaments || sculptedRibs ? null : spec.ornament
  if (orn) {
    const countBase = spec.ornamentCount ?? (orn === 'cilia' ? 24 : orn === 'spines' ? 18 : 14)
    const count = Math.max(5, Math.round(countBase * (0.45 + 0.55 * ctx.detail)))

    const gridSite = (uRaw, vRaw) => {
      const iu = ((Math.round(uRaw * nu) % nu) + nu) % nu
      const iv = clamp(Math.round(vRaw * nv), grounded ? Math.max(2, Math.ceil(nv * 0.3)) : 2, nv - 2)
      const s = evalSample(iu / nu, iv / nv)
      if (grounded) {
        const w = m.world(s.p)
        if (w[1] < ctx.height * 0.03) return null
      }
      return s
    }

    if (orn === 'spines' || orn === 'rods') {
      const prof = orn === 'rods' ? ORN_ROD : ORN_SPINE
      const sides = orn === 'rods' ? 6 : 4
      const sz = orn === 'rods' ? 0.12 : 0.1
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.34, 0.84, (i + 0.5) / count))
        if (!s) continue
        const outDir = grounded && s.n[1] < -0.1 ? norm([s.n[0], 0.15, s.n[2]]) : s.n
        turned(m, s.p, outDir, sz * mix(0.85, 1.2, (i % 3) * 0.5), prof, {
          sides,
          paint: q => m.flex(0).skin(orn === 'rods' ? 0.45 : 0.5, 0.9, pearl + 0.15).ink(mixc(pal.rim, pal.tip, q)).glow(pal.glow2, q * q * 0.85 * lit),
        })
      }
    } else if (orn === 'beads') {
      for (let i = 0; i < count; i++) {
        const ring = i % 2
        const vT = crater > 0.25 ? mix(0.62, 0.74, ring) : mix(0.42, 0.62, ring)
        const s = gridSite((i / count + ring * 0.04) % 1, vT)
        if (!s) continue
        turned(m, s.p, s.n, 0.095, PROFILES.ball, {
          sides: ctx.sides(6),
          paint: q => m.flex(0).skin(0.75, 0.96, 0.45).ink(pal.nubAt(0.35 + q * 0.6)).glow(pal.glow2, (0.4 + q * 0.55) * lit),
        })
      }
    } else if (orn === 'cups') {
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.35, 0.82, (i + 0.5) / count))
        if (!s) continue
        turned(m, s.p, s.n, 0.15, ORN_CUP, {
          sides: ctx.sides(7),
          paint: q => m.flex(0).skin(0.65, 0.78, 0.2).ink(q > 0.6 ? pal.throat : pal.discAt(0.3 + q * 0.6)).glow(pal.glow2, smooth(0.5, 1, q) * 0.8 * lit),
        })
      }
    } else if (orn === 'plates') {
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.36, 0.8, (i + 0.5) / count))
        if (!s) continue
        const dir = norm(add(s.n, mul(UP, 0.35)))
        turned(m, s.p, dir, 0.21, ORN_PLATE, {
          sides: 5,
          paint: q => m.flex(0).skin(0.42, 0.92, 0.5).ink(mixc(pal.discAt(0.4 + q * 0.5), pal.rim, q)).glow(pal.glow, q * 0.55 * lit),
        })
      }
    } else if (orn === 'cilia') {
      for (let i = 0; i < count; i++) {
        const s = gridSite((i * GOLDEN / TAU) % 1, mix(0.36, 0.84, (i + 0.5) / count))
        if (!s) continue
        const ph = (bindPhase + i * 0.09) % 1
        turned(m, s.p, s.n, 0.095, ORN_CILIA, {
          sides: 4,
          paint: q => m.flex(0.14, q, ph).skin(0.75, 0.72, 0.25).ink(pal.threadAt(0.2 + q * 0.75)).glow(pal.glow, q * q * 0.72 * lit),
        })
      }
    } else if (orn === 'tendrils') {
      const tCount = Math.max(4, Math.min(8, Math.round(count * 0.55)))
      for (let i = 0; i < tCount; i++) {
        const s = gridSite(i / tCount, spec.drift ? 0.38 : 0.56)
        if (!s) continue
        const ph = (bindPhase + i * 0.13) % 1
        const L = spec.drift ? 1.05 : 0.72
        const out = norm([s.n[0] * 0.9, spec.drift ? -0.65 : -0.18, s.n[2] * 0.9])
        const side = [-out[2], 0, out[0]]
        const pts = []
        for (let j = 0; j <= 5; j++) {
          const t = j / 5
          const curl = Math.sin(t * Math.PI * 1.5 + i) * 0.14 * t
          pts.push(add(s.p, add(mul(out, t * L), mul(side, curl))))
        }
        tube(m, pts, {
          sides: 4, cap: 'point', keepRoot: true,
          radius: t => mix(0.05, 0.012, t),
          paint: t => m.flex(0.18, t, ph).skin(0.76, 0.82, 0.28).ink(pal.threadAt(0.2 + t * 0.75)).glow(pal.glow2, (0.2 + t * 0.75) * lit),
        })
      }
    }
  }

  if (!isPart) m.markRole(shellStart, ROLE.STEM)
  m.at()
  return { spanY, minY: info.minY + yOff, maxY: info.maxY + yOff }
}

/** Grounded roots helper using compact ROOTS.web radiating cleanly from the base center. */
function drawSuperRoots(ctx, m, H, r, kind = 'web', foot = [0, 0, 0]) {
  const fn = ROOTS[kind] ?? ROOTS.web
  const sk = {
    limbs: [{
      nodes: [
        { p: [foot[0], 0, foot[2]], r: Math.min(r, H * 0.08), t: 0, flex: 0, phase: 0, len: 0, u: 0 },
        { p: [foot[0], H * 0.22, foot[2]], r: Math.min(r, H * 0.08) * 0.55, t: 0.22, flex: 0.08, phase: 0, len: H * 0.22, u: 1 },
      ],
      depth: 0, dir: UP,
    }],
    tips: [], height: H, length: H,
  }
  fn(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

/** Zero-tear stem tube: exact arc-length parallel-transport frames with per-ring root & bind and flex(0). */
function drawBoundStem(ctx, m, pts, r0, r1, ph, flexFn) {
  const { pal, lit } = ctx
  const fs = frames(pts)
  m.at()
  tube(m, fs, {
    sides: ctx.sides(8), keepRoot: true, cap: 'round',
    radius: t => mix(r0, r1, t),
    paint: (t, a) => {
      // Find exact frame matching arc-length t
      let k = 0
      while (k < fs.length - 1 && fs[k + 1].t < t - 1e-6) k++
      const f0 = fs[k], f1 = fs[Math.min(fs.length - 1, k + 1)]
      const span = Math.max(1e-6, f1.t - f0.t)
      const q = lerp(f0.o, f1.o, clamp((t - f0.t) / span))
      const rib = 0.5 + 0.5 * Math.sin(a * 5 + t * 10)
      m.root(q, UP, false).bind(flexFn(t), ph).flex(0).skin(0.48, 0.68, 0.14).ink(pal.stemAt(0.18 + t * 0.58 + rib * 0.08), 0.62 + 0.38 * t).glow(pal.glow, rib * t * 0.2 * lit)
    },
  })
  m.at()
  return fs
}

/**
 * Declarative Colony & Morphology Recipe Compiler:
 * Turns a compact superformula + colony recipe into a complete deterministic AstrobotanyJS `build(ctx, m)` function.
 *
 * Supported colony modes:
 *   'single' | 'cluster' | 'totem' | 'stalked' | 'nest' | 'floating' | 'arch' | 'starburst'
 */
export function makeSuperBuilder(spec) {
  return function buildSuperColony(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const colony = spec.colony ?? 'single'
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const tipS = clamp(g.tipSize ?? 1, 0.65, 1.5)
    const hTot = H * sLen
    const drift = !!spec.drift || colony === 'floating'
    const origin = [0, 0, 0]

    // -----------------------------------------------------------------------
    // 1. SINGLE: One bold grounded superformula monolith/urchin/cactus/gem
    // -----------------------------------------------------------------------
    if (colony === 'single') {
      const R = H * (spec.radius ?? 0.44) * tipS
      drawSuperRoots(ctx, m, H, R * 0.18, 'web')
      drawSuperShell(ctx, m, frame([0, -H * 0.006, 0], UP), R, { ...spec, anchor: 'base' }, {
        bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin,
      })
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 2. CLUSTER: Colony of varied superformula shells united on a grounded hub
    // -----------------------------------------------------------------------
    if (colony === 'cluster') {
      const R0 = H * (spec.radius ?? 0.34) * tipS
      drawSuperRoots(ctx, m, H, R0 * 0.2, 'web')
      drawSuperShell(ctx, m, frame([0, -H * 0.006, 0], UP), R0, { ...spec, anchor: 'base' }, {
        bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin,
      })
      const count = spec.members ?? 5
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + rng.range(-0.14, 0.14)
        const distR = R0 * rng.range(0.56, 0.8)
        const rSub = R0 * rng.range(0.46, 0.68)
        const tilt = rng.range(0.14, 0.26)
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        const base = [Math.cos(a) * distR, rSub * 0.06, Math.sin(a) * distR]
        drawSuperShell(ctx, m, frame(base, dir), rSub, { ...spec, anchor: 'base' }, {
          bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin, toneShift: (i % 3 - 1) * 0.1,
        })
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 3. TOTEM: Stacked spire of superformula tiers threaded by a continuous spine
    // -----------------------------------------------------------------------
    if (colony === 'totem') {
      const tiers = spec.tiers ?? 4
      const R0 = H * (spec.radius ?? 0.26) * tipS
      const stemFlex = 0.18
      drawSuperRoots(ctx, m, H, R0 * 0.22, 'web')

      const info = measureShell(spec)
      const unitH = Math.max(0.4, info.maxY - info.minY)
      const spinePts = [[0, -H * 0.006, 0]]
      const tierInfo = []
      let y = 0
      for (let i = 0; i < tiers; i++) {
        const q = i / Math.max(1, tiers - 1)
        const r = R0 * mix(1.0, 0.48, q)
        const shellH = r * unitH
        const swayX = Math.sin(q * Math.PI * 1.1) * H * 0.035
        const swayZ = Math.cos(q * Math.PI) * H * 0.02 * q
        const baseP = [swayX, y, swayZ]
        tierInfo.push({ p: baseP, r, q, spineIdx: i })
        if (i > 0) spinePts.push(baseP)
        // Clear collar gap between stacked tiers so upper shells bind cleanly to the spine, never lower rims
        y += shellH * 1.16 + H * 0.045 * Math.max(0.85, sLen)
      }
      spinePts.push([spinePts[spinePts.length - 1][0], y - H * 0.02, spinePts[spinePts.length - 1][2]])

      // Spine carries exact arc-length flex; tier i reads exact fs[i].t!
      const fs = drawBoundStem(ctx, m, spinePts, R0 * 0.28, R0 * 0.12, 0.1, t => t * stemFlex)

      for (let i = 0; i < tierInfo.length; i++) {
        const { p, r, q, spineIdx } = tierInfo[i]
        const tExact = fs[spineIdx].t
        const dir = norm([Math.sin(q * 2.2) * 0.07, 1, Math.cos(q * 1.8) * 0.05])
        drawSuperShell(ctx, m, frame(p, dir), r, { ...spec, anchor: 'base' }, {
          bindFlex: tExact * stemFlex, bindPhase: 0.1, part: false, worldRoot: p, toneShift: (q - 0.5) * 0.2,
          noOrnaments: i > 0 && spec.ornament === 'cups',
        })
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 4. STALKED: Graceful stalks crowned by (or hanging) superformula shells
    // -----------------------------------------------------------------------
    if (colony === 'stalked') {
      const stalks = spec.stalks ?? 3
      const pendulous = !!spec.pendulous
      const R0 = H * (spec.radius ?? 0.21) * tipS
      const stemFlex = 0.28
      drawSuperRoots(ctx, m, H, H * 0.07, 'web')

      for (let i = 0; i < stalks; i++) {
        const a = (i / stalks) * TAU + rng.range(-0.1, 0.1)
        const baseR = i === 0 ? 0 : H * 0.11
        const L = hTot * (i === 0 ? 0.84 : rng.range(0.58, 0.78))
        const ph = (i * 0.19) % 1
        const p0 = [Math.cos(a) * baseR, -H * 0.006, Math.sin(a) * baseR]
        const reach = baseR + H * (pendulous ? 0.28 : 0.2)
        const rHead = R0 * (i === 0 ? 1 : rng.range(0.72, 0.86))

        let pts, tipPt, headPos, headDir
        if (pendulous) {
          const p1 = [Math.cos(a) * (baseR + H * 0.07), L * 0.58, Math.sin(a) * (baseR + H * 0.07)]
          const p2 = [Math.cos(a) * (reach * 0.78), L, Math.sin(a) * (reach * 0.78)]
          const p3 = [Math.cos(a) * reach, L - rHead * 0.42, Math.sin(a) * reach]
          pts = [p0, p1, p2, p3]
          tipPt = p3
          headDir = norm([Math.cos(a) * 0.16, -1, Math.sin(a) * 0.16])
          headPos = mad(p3, headDir, -rHead * 0.05)
        } else {
          const p1 = [Math.cos(a) * (baseR + H * 0.07), L * 0.52, Math.sin(a) * (baseR + H * 0.07)]
          const p2 = [Math.cos(a) * reach, L, Math.sin(a) * reach]
          pts = [p0, p1, p2]
          tipPt = p2
          headDir = norm([Math.cos(a) * 0.24, 0.96, Math.sin(a) * 0.24])
          headPos = mad(p2, headDir, -rHead * 0.05)
        }

        drawBoundStem(ctx, m, pts, H * 0.028, H * 0.015, ph, t => t * stemFlex)
        drawSuperShell(ctx, m, frame(headPos, headDir), rHead, { ...spec, anchor: 'base' }, {
          bindFlex: stemFlex, bindPhase: ph, part: false, worldRoot: tipPt, toneShift: (i % 3 - 1) * 0.12,
        })
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 5. NEST: Sculpted grounded superformula bowl cradling a clutch of eggs/orbs
    // -----------------------------------------------------------------------
    if (colony === 'nest') {
      const R0 = H * (spec.radius ?? 0.42) * tipS
      drawSuperRoots(ctx, m, H, R0 * 0.2, 'web')
      const bowlSpec = {
        ...spec,
        scale: [spec.scale?.[0] ?? 1.28, (spec.scale?.[1] ?? 0.72) * 0.78, spec.scale?.[2] ?? 1.28],
        crater: Math.max(0.55, spec.crater ?? 0.6),
        core: null,
        anchor: 'base',
      }
      const bowl = drawSuperShell(ctx, m, frame([0, -H * 0.006, 0], UP), R0, bowlSpec, {
        bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin,
      })

      // Clutch of superformula eggs/gems seated firmly down into the nest floor (grounded + bridged to origin!)
      const eggs = spec.members ?? 5
      const floorY = Math.max(H * 0.03, bowl.spanY * R0 * 0.14)
      const eggSpec = {
        s1: spec.eggS1 ?? [spec.s1?.[0] ?? 6, 1.5, 1.6, 1.6],
        s2: spec.eggS2 ?? [2, 1.4, 1.8, 1.2],
        scale: [0.78, 1.24, 0.78],
        facet: spec.facet,
        glass: spec.eggGlass ?? true,
        pearl: 0.85,
        seamGlow: 0.75,
        core: spec.core ?? 'orb',
        ornament: null,
        anchor: 'base',
      }
      for (let i = 0; i < eggs; i++) {
        const a = i * GOLDEN
        const rad = i === 0 ? 0 : R0 * mix(0.22, 0.36, i / eggs)
        const eR = R0 * (i === 0 ? 0.34 : rng.range(0.22, 0.28))
        const dir = norm([Math.cos(a) * (i === 0 ? 0.04 : 0.18), 1, Math.sin(a) * (i === 0 ? 0.04 : 0.18)])
        const p = [Math.cos(a) * rad, floorY, Math.sin(a) * rad]
        // Short fleshy nest-stalk connecting egg base directly down to grounded floor [p.x, 0, p.z]
        const stStart = m.n
        m.at().root(origin, UP, false).bind(0, 0).flex(0); m.held = true
        tube(m, [[p[0] * 0.6, 0, p[2] * 0.6], [p[0] * 0.85, floorY * 0.55, p[2] * 0.85], p], {
          sides: 5, cap: 'round', keepRoot: true, radius: () => eR * 0.24,
          paint: t => m.skin(0.55, 0.72, 0.2).ink(pal.stemAt(0.25 + t * 0.45)).glow(pal.glow, t * 0.3 * lit),
        })
        m.markRole(stStart, ROLE.STEM)
        m.held = false
        drawSuperShell(ctx, m, frame(p, dir), eR, eggSpec, {
          bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin, toneShift: (i % 3 - 1) * 0.14,
        })
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 6. FLOATING: Rootless drifter (radiolaria, diatom, nebula egg, aether pod)
    // -----------------------------------------------------------------------
    if (colony === 'floating' || drift) {
      const R = H * (spec.radius ?? 0.36) * tipS
      const center = [0, H * 0.56, 0]
      ctx.body = { c: center, r: R * 1.15 }

      drawSuperShell(ctx, m, frame(center, UP), R, { ...spec, anchor: 'center', drift: true }, {
        bindFlex: 0, bindPhase: 0.15, part: false, worldRoot: center,
      })

      const sats = spec.satellites ?? 4
      if (sats > 0) {
        for (let i = 0; i < sats; i++) {
          const a = i / sats * TAU + 0.35
          const dir = norm([Math.cos(a), Math.sin(i * 1.7) * 0.2, Math.sin(a)])
          const pIn = mad(center, dir, R * 0.5)
          const pOut = mad(center, dir, R * 1.24)
          m.at().root(center, UP, false).bind(0, 0.15).flex(0); m.held = true
          tube(m, [pIn, lerp(pIn, pOut, 0.5), pOut], {
            sides: 4, cap: 'round', keepRoot: true,
            radius: t => R * mix(0.055, 0.032, t),
            paint: t => m.skin(0.65, 0.9, 0.4).ink(pal.rim).glow(pal.glow, (0.35 + t * 0.5) * lit),
          })
          m.held = false
          m.at(frame(pOut, dir), R * 0.22)
          m.r = [center[0], center[1], center[2], 0, 1, 0]; m.part = 0; m.held = true
          m.bind(0, 0.15).flex(0)
          turned(m, [0, -0.8, 0], UP, 0.85, PROFILES.ball, {
            sides: ctx.sides(8),
            section: ang => 0.72 + 0.35 * Math.abs(Math.cos(ang * Math.max(3, Math.round((spec.s1?.[0] ?? 5) * 0.5)))),
            paint: v => m.skin(0.75, 0.95, 0.5).ink(pal.nubAt(0.3 + v * 0.65)).glow(pal.glow2, (0.45 + v * 0.5) * lit),
          })
          m.at()
        }
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 7. ARCH: Grounded vaulted botanical arches studded with superformula pods
    // -----------------------------------------------------------------------
    if (colony === 'arch') {
      const arches = spec.arches ?? 2
      const span = H * 0.46
      const archH = hTot * 0.82
      const stemFlex = 0.18
      const R0 = H * (spec.radius ?? 0.17) * tipS
      const pendulous = !!spec.pendulous
      drawSuperRoots(ctx, m, H, H * 0.07, 'web')

      for (let k = 0; k < arches; k++) {
        const yaw = (k / arches) * Math.PI + 0.25
        const cx = Math.cos(yaw), cz = Math.sin(yaw)
        const ph = (k * 0.23) % 1
        const segs = 12
        const pts = []
        const evalArch = t => {
          const s = (t - 0.5) * 2
          const x = cx * s * span
          const z = cz * s * span
          const y = Math.sin(t * Math.PI) * archH * (k === 0 ? 1 : 0.84) - H * 0.006 * (1 - Math.sin(t * Math.PI))
          return [x, y, z]
        }
        for (let j = 0; j <= segs; j++) pts.push(evalArch(j / segs))
        const swayAt = t => Math.sin(t * Math.PI) * stemFlex
        const fs = drawBoundStem(ctx, m, pts, H * 0.032, H * 0.032, ph, swayAt)

        // Place pods cleanly along the arch flanks (+ 1 keystone pod on arch 0); pendulous pods hang from upper arch
        const podNodes = pendulous
          ? (k === 0 ? [4, 6, 8] : [4, 8])
          : (k === 0 ? [2, 4, 6, 8, 10] : [2, 4, 8, 10])
        for (let idx = 0; idx < podNodes.length; idx++) {
          const j = podNodes[idx]
          const t = fs[j].t
          const p = fs[j].o
          const midWeight = Math.sin(t * Math.PI)
          let rPod = R0 * mix(0.72, 1.02, midWeight)
          if (pendulous) rPod = Math.min(rPod, Math.max(H * 0.08, (p[1] - H * 0.14) / 2.1))
          const outDir = pendulous
            ? norm([cx * (t - 0.5) * 0.22, -1, cz * (t - 0.5) * 0.22])
            : norm([cx * (t - 0.5) * 0.6, 1, cz * (t - 0.5) * 0.6])
          const attach = mad(p, outDir, -rPod * 0.04)
          drawSuperShell(ctx, m, frame(attach, outDir), rPod, { ...spec, anchor: 'base' }, {
            bindFlex: swayAt(t), bindPhase: ph, part: false, worldRoot: p, toneShift: (idx % 3 - 1) * 0.12,
          })
        }
      }
      m.at()
      return
    }

    // -----------------------------------------------------------------------
    // 8. STARBURST: Grounded central superformula dome radiating tipped rays
    // -----------------------------------------------------------------------
    const rays = spec.rays ?? 6
    const R0 = H * (spec.radius ?? 0.27) * tipS
    const armFlex = 0.22
    drawSuperRoots(ctx, m, H, R0 * 0.2, 'web')
    drawSuperShell(ctx, m, frame([0, -H * 0.006, 0], UP), R0, { ...spec, anchor: 'base' }, {
      bindFlex: 0, bindPhase: 0, part: false, worldRoot: origin,
    })

    const hub = [0, R0 * 0.45, 0]
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU + rng.range(-0.08, 0.08)
      const elev = mix(0.46, 0.9, (i % 2) * 0.55 + rng.range(0, 0.2))
      const dir = norm([Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev)])
      const L = hTot * rng.range(0.42, 0.64)
      const ph = (i * 0.17) % 1
      // Root each ray directly at grounded origin [0, 0, 0] -> hub -> tip so every ray is grounded & connected
      const p0 = [0, 0, 0]
      const pMid = mad(hub, dir, R0 * 0.42)
      const p1 = add(mad(hub, dir, L * 0.62), [0, L * 0.06, 0])
      const p2 = mad(hub, dir, L)
      drawBoundStem(ctx, m, [p0, pMid, p1, p2], R0 * 0.14, R0 * 0.075, ph, t => t * armFlex)
      const tipR = R0 * rng.range(0.44, 0.56)
      const tipPos = mad(p2, dir, -tipR * 0.04)
      drawSuperShell(ctx, m, frame(tipPos, dir), tipR, { ...spec, anchor: 'base' }, {
        bindFlex: armFlex, bindPhase: ph, part: false, worldRoot: p2, toneShift: (i % 3 - 1) * 0.12,
      })
    }
    m.at()
  }
}
