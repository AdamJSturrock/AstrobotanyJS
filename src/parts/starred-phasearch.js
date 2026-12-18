// Phasearches: an overarching sky-vine hung with weighted seed-bobs on threads of harmonically graded lengths,
// swinging in and out of step in travelling waves and alternating braids.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU, toWorld } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { leaf, leafShape } from './leaves.js'
import { ride } from './ride.js'
import { even, foot, groundedRoots, mixc, pathAt, seal, shade, SUNK, UP } from './starred.js'

/** Draw an arching woody sky-vine (stem, part=0) plus a glowing companion tendril coiling round its spine. */
function drawVine(ctx, m, pts, r0, r1, f0, f1, { rootStart = true, rootEnd = false, seed = 0, ph = 0.15 } = {}) {
  const { pal, lit } = ctx
  const P = even(pts, Math.max(12, pts.length - 1)), fs = frames(P), at = pathAt(P)
  const flexAt = t => rootEnd ? f1 * Math.sin(t * Math.PI) : mix(f0, f1, t)
  const t0 = m.solid.length
  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(12), cap: rootEnd ? 'none' : 'point',
    radius: t => {
      const base = mix(r0, r1, t ** 0.85)
      const fl0 = rootStart ? 1 + 0.9 * Math.exp(-t * 16) : 1
      const fl1 = rootEnd ? 1 + 0.85 * Math.exp(-(1 - t) * 16) : 1
      return base * fl0 * fl1 * (1 + 0.08 * Math.sin(t * 28 + seed))
    },
    section: (a, t) => 1 + 0.11 * Math.cos(a * 5 + t * 14 + seed),
    paint: (t, a, p) => {
      const f = flexAt(t), ridge = (0.5 + 0.5 * Math.cos(a * 5 + t * 14 + seed)) ** 4
      const c = mixc(pal.stemAt(clamp(0.08 + t * 0.72)), pal.rim, ridge * 0.16)
      m.root(at(t), UP, false).bind(f, ph).flex(0).skin(0.26, 0.45).ink(ctx.mark(c, p, t), (0.62 + 0.38 * (0.5 + 0.5 * Math.sin(a))) * ctx.ground(p)).glow(pal.glow, ridge * 0.15 * lit)
    },
  })
  seal(m, t0)

  // Slender bioluminescent companion vine coiling tightly into the main arch bark (same pivot & flex -> zero slip).
  const coilPts = fs.map(fr => {
    const t = fr.t, a = seed + t * 18, base = mix(r0, r1, t ** 0.85)
    const fl0 = rootStart ? 1 + 0.65 * Math.exp(-t * 16) : 1
    const fl1 = rootEnd ? 1 + 0.65 * Math.exp(-(1 - t) * 16) : 1
    const r = base * fl0 * fl1 * 0.94
    return add(fr.o, add(mul(fr.x, Math.cos(a) * r), mul(fr.z, Math.sin(a) * r)))
  })
  const c0 = m.solid.length
  tube(m, coilPts, {
    keepRoot: true, sides: 5, cap: 'point',
    radius: t => mix(r0, r1, t) * 0.22 * smooth(0, 0.08, t) * (1 - 0.5 * t),
    paint: t => {
      const f = flexAt(t)
      m.root(at(t), UP, false).bind(f, ph).flex(0, t, ph).skin(0.65, 0.75).ink(pal.threadAt(0.2 + t * 0.7)).glow(pal.glow, (0.35 + 0.4 * Math.sin(t * Math.PI)) * lit)
    },
  })
  seal(m, c0)
  return { P, fs, at, flexAt }
}

/** Sparse sky-leaves along the upper spine of the arch (pointing upward/outward, clear of hanging threads). */
function spineLeaves(ctx, m, vine, r0, r1, f0, f1, lo, count, ph = 0.15) {
  const { rng, height: H } = ctx
  for (let i = 0; i < count; i++) {
    const t = mix(0.14, 0.9, (i + 0.35) / count)
    const idx = Math.min(vine.fs.length - 1, Math.round(t * (vine.fs.length - 1)))
    const fr = vine.fs[idx], rv = mix(r0, r1, t ** 0.85)
    const cr = cross(fr.y, UP), side = len(cr) > 0.1 ? norm(cr) : fr.x
    const sgn = i % 2 ? 1 : -1
    const dir = norm(add(mul(UP, 0.65), add(mul(side, sgn * rng.range(0.65, 1.15)), mul(fr.y, rng.range(-0.15, 0.3)))))
    const zRaw = sub(fr.y, mul(dir, dot(fr.y, dir))), z = len(zRaw) > 0.1 ? norm(zRaw) : perp(dir), x = cross(dir, z)
    const o = add(fr.o, mul(UP, rv * 0.35)), L = H * rng.range(0.055, 0.095) * (1.1 - t * 0.3)
    m.at().bind(vine.flexAt(t), ph)
    leaf(ctx, m, { o, y: dir, z, x }, L, { ...lo, wide: Math.min(lo.wide, 0.48), curl: Math.min(lo.curl, 0.35) }, { phase: ph + i * 0.07, tone: 0.1 + t * 0.25, stalk: -0.02 })
  }
  m.at()
}

/** Draw one weighted seed-bob hanging along `dir` (pointing downward along the taut thread) from `top`. */
function drawBob(ctx, m, top, dir, Rb, kind, ph, idx) {
  const { pal, lit } = ctx
  // Frame with +y pointing DOWN along the thread from top to tip.
  const f = frame(top, dir), L = Rb * (kind === 'bell' ? 2.2 : 2.8)

  // Dressed woody calyx collar where the silk thread enters the bob's crown.
  m.at(f, Rb)
  turned(m, [0, -0.15, 0], UP, 0.38, [[0, -0.2], [0.55, 0], [1.05, 0.55], [0.85, 1.1], [0, 1.25]], {
    sides: ctx.sides(8),
    paint: v => m.skin(0.32, 0.55).ink(pal.stemAt(0.18 + v * 0.45), 0.7 + 0.3 * v).glow(pal.glow, v * 0.2 * lit),
  })

  if (kind === 'lantern') {
    // Glowing inner seed-kernel suspended inside a clear ribbed glass teardrop!
    const corePts = [[0, 0.15, 0], [0, 0.7, 0], [0, 1.35, 0]]
    tube(m, corePts, {
      keepRoot: true, sides: 4, cap: 'none', radius: () => 0.075,
      paint: t => m.skin(0.7, 0.85).ink(pal.threadAt(t)).glow(pal.glow, 0.55 * lit),
    })
    turned(m, [0, 0.95, 0], UP, 0.46, PROFILES.ball, {
      sides: ctx.sides(10),
      paint: v => m.skin(0.85, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit),
    })
    // Ribbed clear glass teardrop shell enclosing the lit seed.
    surface(m, ctx.k(24, 10), ctx.k(16, 8), (u, v) => {
      const a = u * TAU, prof = Math.sin(Math.PI * clamp(0.05 + v * 0.93)) ** 0.72 * (0.85 + 0.28 * Math.sin(v * Math.PI * 0.85))
      const r = prof * (1 + 0.06 * Math.cos(a * 6)) * smooth(0, 0.08, v) ** 0.5 * smooth(1, 0.92, v) ** 0.5
      return [Math.cos(a) * r, v * 2.55, Math.sin(a) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v, p) => {
        const rib = Math.abs(Math.cos(u * TAU * 3)) ** 16
        m.skin(0.94 - rib * 0.35, 1, 0.38).ink(pal.discAt(clamp(0.35 + v * 0.55)), 1).glow(pal.glow, clamp(rib * 0.55 + smooth(0.85, 1, v) * 0.7) * lit)
      },
    })
  } else if (kind === 'bell') {
    // Fluted chime-bell opening downward with a luminous seed-clapper hanging inside!
    const nv = ctx.k(16, 8), nu = ctx.k(26, 12)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const bellR = mix(0.24, 1.02, v ** 0.78) * (1 + 0.16 * smooth(0.7, 1, v)) * (1 + 0.07 * Math.cos(a * 7) * v)
      const y = v * 2.15 + smooth(0.8, 1, v) * 0.12 * Math.cos(a * 7)
      return [Math.cos(a) * bellR, y, Math.sin(a) * bellR]
    }, {
      loop: true, thin: true,
      paint: (u, v, p) => {
        const rib = Math.abs(Math.cos(u * TAU * 3.5)) ** 12, rim = smooth(0.8, 1, v)
        const c = mixc(pal.backAt(clamp(0.22 + v * 0.6)), pal.rim, rim * 0.55 + rib * 0.22)
        m.skin(0.68, 0.78, 0.24).ink(ctx.mark(c, m.world(p), v), 0.65 + 0.35 * v).glow(rim > 0.5 ? pal.glow2 : pal.glow, clamp(rim * 0.8 + rib * 0.25) * lit)
      },
    })
    // Luminous clapper hanging from inside the bell crown.
    tube(m, [[0, 0.15, 0], [0, 1.15, 0], [0, 2.05, 0]], {
      keepRoot: true, sides: 4, cap: 'none', radius: () => 0.065,
      paint: t => m.skin(0.75, 0.85).ink(pal.threadAt(t)).glow(pal.glow, 0.4 * lit),
    })
    turned(m, [0, 1.85, 0], UP, 0.36, PROFILES.drop, {
      sides: ctx.sides(9),
      paint: v => m.skin(0.82, 0.98, 0.35).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
  } else if (kind === 'spindle') {
    // Twisted helical plumb-top with glowing spiral grooves tapering to a lit dew-drop!
    surface(m, ctx.k(24, 10), ctx.k(18, 8), (u, v) => {
      const a = u * TAU
      const prof = (v < 0.35 ? mix(0.22, 1.0, (v / 0.35) ** 0.7) : mix(1.0, 0.0, ((v - 0.35) / 0.65) ** 1.15)) * smooth(0, 0.06, v) ** 0.5
      const groove = 1 + 0.16 * Math.cos(a * 4 + v * 12) * Math.sin(v * Math.PI)
      return [Math.cos(a) * prof * groove, v * 2.75, Math.sin(a) * prof * groove]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const g0 = Math.max(0, -Math.cos(u * TAU * 4 + v * 12)) ** 6 * Math.sin(v * Math.PI)
        const tip = smooth(0.78, 1, v)
        const c = mixc(pal.discAt(clamp(0.18 + v * 0.65)), pal.tip, tip * 0.65)
        m.skin(0.45 + g0 * 0.35, 0.82, 0.25).ink(ctx.mark(c, m.world(p), v), 0.65 + 0.35 * (1 - g0 * 0.5)).glow(tip > 0.5 ? pal.glow2 : pal.glow, clamp(g0 * 0.85 + tip * 0.9) * lit)
      },
    })
  } else {
    // 'plummet': Weighted fluted seed-plummet with glowing equatorial lantern-band and 5 translucent stabilizing fins!
    surface(m, ctx.k(24, 10), ctx.k(16, 8), (u, v) => {
      const a = u * TAU
      const prof = Math.sin(Math.PI * clamp(0.04 + v * 0.94)) ** 0.7 * (1.15 - 0.55 * v) * smooth(0, 0.08, v) ** 0.45 * smooth(1, 0.9, v) ** 0.5
      const fl = 1 + 0.06 * Math.cos(a * 5)
      return [Math.cos(a) * prof * fl, v * 2.65, Math.sin(a) * prof * fl]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const dv = (v - 0.44) / 0.11, band = Math.exp(-dv * dv), tip = smooth(0.8, 1, v)
        const c = mixc(pal.backAt(clamp(0.16 + v * 0.55)), pal.rim, band * 0.65 + tip * 0.5)
        m.skin(0.4 + band * 0.45, 0.78, 0.22).ink(ctx.mark(c, m.world(p), v), 0.65 + 0.35 * (1 - v * 0.3)).glow(band > 0.35 ? pal.glow : pal.glow2, clamp(band * 0.95 + tip * 0.85) * lit)
      },
    })
    // Five graceful translucent stabilizing wing-fins tucked firmly inside the plummet core.
    const fins = 5
    for (let k = 0; k < fins; k++) {
      const a = k / fins * TAU + idx * 0.4, ca = Math.cos(a), sa = Math.sin(a)
      surface(m, 3, ctx.k(10, 5), (u, v) => {
        const rIn = 0.22 * Math.sin(Math.PI * mix(0.14, 0.86, v))
        const rOut = (1.35 * Math.sin(v * Math.PI) ** 0.75 + 0.32) * (1.1 - v * 0.35)
        const r = mix(rIn, rOut, u), y = mix(0.32, 2.32, v)
        return [ca * r, y, sa * r]
      }, {
        thin: true,
        paint: (u, v) => {
          const edge = smooth(0.7, 1, u)
          m.skin(0.86, 0.65, 0.2).ink(pal.discAt(clamp(0.35 + v * 0.45 + edge * 0.2))).glow(pal.glow, edge * 0.55 * lit)
        },
      })
    }
  }
  m.at()
  return L
}

export function phasearch(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cantilever: 3.4, bridge: 3, spiral: 2.4, double: 2.2 }))
  const bobKind = ctx.once('bob', r => r.weighted({ plummet: 3.2, lantern: 2.8, spindle: 2.4, bell: 2.4 }))
  const waveMode = ctx.once('wave', r => r.weighted({ sine: 3.4, braid: 3, triple: 1.8, sweep: 2 }))
  const lo = ctx.once('leaf', leafShape)

  const a0 = rng.range(0, TAU), seed = rng.range(0, 90)
  const ca = Math.cos(a0), sa = Math.sin(a0)
  const rot = ([x, y, z]) => [x * ca - z * sa, y, x * sa + z * ca]
  const rVine = H * clamp(g.girth ?? 0.024, 0.014, 0.038)
  const rThread = Math.max(H * 0.0032, rVine * 0.14)
  const nBobs = clamp(Math.round(g.bobs ?? 14), 8, 19)
  const span = H * mix(0.46, 0.64, g.spread ?? 0.55)
  const bobScale = clamp(g.tipSize ?? 1, 0.7, 1.3)

  // Collect one or two hanging comb rails: { vine, f0, f1, r0, r1, tStart, tEnd, count, symmetric, phaseShift }
  const combs = [], allVinePts = []

  if (plan === 'bridge') {
    // Soaring twin-footed living sky-bridge arch rooted at both -span and +span.
    const k = rng.range(-0.1, 0.1) * H
    const ctrl = [[-span, 0, 0], [-span * 0.94, H * 0.48, k * 0.5], [-span * 0.48, H * 0.9, k], [0, H * 0.96, 0], [span * 0.48, H * 0.9, -k], [span * 0.94, H * 0.48, -k * 0.5], [span, 0, 0]].map(rot)
    const pts = curve(ctrl, ctx.k(48, 20))
    const vine = drawVine(ctx, m, pts, rVine, rVine * 0.92, 0, 0.25, { rootStart: true, rootEnd: true, seed })
    // Override flex symmetrically on the twin-rooted bridge so both feet stay pinned (flex=0 at both ends, max at crown)!
    allVinePts.push(...vine.P)
    groundedRoots(ctx.fork('r1'), m, foot(rVine * 1.8, ctrl[0]))
    groundedRoots(ctx.fork('r2'), m, foot(rVine * 1.8, ctrl[ctrl.length - 1]))
    spineLeaves(ctx, m, vine, rVine, rVine * 0.92, 0, 0.25, lo, ctx.count(12) + 4)
    combs.push({ vine, f0: 0, f1: 0.25, r0: rVine, r1: rVine * 0.92, tStart: 0.18, tEnd: 0.82, count: nBobs, symmetric: rng.chance(0.55), phaseShift: 0 })
  } else if (plan === 'spiral') {
    // Ascending vine column sweeping out into an elevated circular aerial halo suspending a 3D spiral wave of bobs!
    const Rhalo = H * mix(0.28, 0.38, g.spread ?? 0.5), yHalo = H * rng.range(0.82, 0.93)
    const ctrl = [[0, 0, 0], rot([Rhalo * 0.15, H * 0.32, 0]), rot([Rhalo * 0.55, H * 0.68, Rhalo * 0.25]), rot([Rhalo, yHalo, 0])]
    const nArc = 9, sweep = TAU * 0.82
    for (let i = 1; i <= nArc; i++) {
      const u = i / nArc, a = u * sweep, r = Rhalo * (1 - u * 0.08)
      ctrl.push(rot([Math.cos(a) * r, yHalo + Math.sin(u * Math.PI) * H * 0.04, Math.sin(a) * r]))
    }
    const pts = curve(ctrl, ctx.k(60, 24))
    const vine = drawVine(ctx, m, pts, rVine * 1.15, rVine * 0.36, 0, 0.38, { rootStart: true, seed })
    allVinePts.push(...vine.P)
    groundedRoots(ctx, m, foot(rVine * 2.1))
    spineLeaves(ctx, m, vine, rVine * 1.15, rVine * 0.36, 0, 0.38, lo, ctx.count(12) + 4)
    combs.push({ vine, f0: 0, f1: 0.38, r0: rVine * 1.15, r1: rVine * 0.36, tStart: 0.36, tEnd: 0.96, count: nBobs, symmetric: false, phaseShift: 0 })
  } else if (plan === 'double') {
    // Forked trunk splitting into TWO overarching sky-arches at different heights and angles, each with its own harmonic comb!
    const forkP = rot([0, H * 0.34, 0])
    const trunk = drawVine(ctx, m, curve([[0, 0, 0], rot([H * 0.02, H * 0.17, 0]), forkP], 12), rVine * 1.35, rVine * 1.05, 0, 0.12, { rootStart: true, seed })
    allVinePts.push(...trunk.P)
    groundedRoots(ctx, m, foot(rVine * 2.2))
    const angles = [a0, a0 + rng.range(1.65, 2.55) * rng.sign()]
    const heights = [H * 0.94, H * 0.72]
    for (let b = 0; b < 2; b++) {
      const d = [Math.cos(angles[b]), 0, Math.sin(angles[b])], s = [-d[2], 0, d[0]], sp = span * (b ? 0.85 : 1.05)
      const yh = heights[b]
      const bPts = curve([
        forkP,
        add(forkP, add(mul(d, sp * 0.25), [0, (yh - forkP[1]) * 0.68, 0])),
        add(forkP, add(mul(d, sp * 0.65), add([0, yh - forkP[1], 0], mul(s, H * 0.04)))),
        add(forkP, add(mul(d, sp * 1.08), [0, (yh - forkP[1]) * 0.9, 0])),
        add(forkP, add(mul(d, sp * 1.24), [0, (yh - forkP[1]) * 0.98, 0])),
      ], ctx.k(34, 14))
      const v = drawVine(ctx, m, bPts, rVine * (b ? 0.82 : 0.95), rVine * 0.28, 0.12, 0.42, { rootStart: false, seed: seed + b * 17 })
      allVinePts.push(...v.P)
      spineLeaves(ctx, m, v, rVine * 0.9, rVine * 0.28, 0.12, 0.42, lo, ctx.count(7) + 3)
      combs.push({ vine: v, f0: 0.12, f1: 0.42, r0: rVine * 0.9, r1: rVine * 0.28, tStart: 0.26, tEnd: 0.92, count: Math.max(6, Math.round(nBobs * (b ? 0.5 : 0.6))), symmetric: false, phaseShift: b * 0.5 })
    }
  } else {
    // Classic sweeping cantilevered sky-vine arching across the open air with a curled tip!
    const k = rng.range(-0.08, 0.08) * H
    const ctrl = [
      [-span * 0.92, 0, 0],
      [-span * 0.96, H * 0.36, k * 0.4],
      [-span * 0.68, H * 0.78, k],
      [-span * 0.12, H * 0.94, k * 0.5],
      [span * 0.48, H * 0.9, -k * 0.4],
      [span * 0.94, H * 0.8, -k],
      [span * 1.08, H * 0.88, -k * 0.7],
    ].map(rot)
    const pts = curve(ctrl, ctx.k(48, 20))
    const vine = drawVine(ctx, m, pts, rVine * 1.2, rVine * 0.32, 0, 0.4, { rootStart: true, seed })
    allVinePts.push(...vine.P)
    groundedRoots(ctx, m, foot(rVine * 2.2, ctrl[0]))
    spineLeaves(ctx, m, vine, rVine * 1.2, rVine * 0.32, 0, 0.4, lo, ctx.count(12) + 4)
    combs.push({ vine, f0: 0, f1: 0.4, r0: rVine * 1.2, r1: rVine * 0.32, tStart: 0.27, tEnd: 0.92, count: nBobs, symmetric: false, phaseShift: 0 })
  }

  // Hang the graduated pendulum-wave combs!
  const placedBobs = [] // { c, r } for collision clearance
  const waveCycles = rng.range(1.15, 2.15), wavePhi = rng.range(0, TAU)
  const waveAmpMax = clamp(g.waveSwing ?? rng.range(0.18, 0.34), 0.1, 0.38)
  const reverseGrade = rng.chance(0.45)

  for (const comb of combs) {
    const { vine, f0, f1, r0, r1, tStart, tEnd, count, symmetric, phaseShift } = comb
    const phaseStep = (waveMode === 'braid' ? 0.5 : waveMode === 'triple' ? 0.333 : 1 / Math.max(4, count)) * rng.range(0.85, 1.15)
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5
      const t = mix(tStart, tEnd, u)
      const hPos = vine.at(t), rv = mix(r0, r1, t ** 0.85)
      const hFlex = vine.flexAt(t)
      // Anchor right on the underside of the vine so m.finish() binds directly to the vine stem!
      const hook = [hPos[0], hPos[1] - rv * 0.65, hPos[2]]

      // True harmonic inverse-square length grading: L_i proportional to 1 / (k0 + i)^2!
      const s = symmetric ? Math.abs(u * 2 - 1) : (reverseGrade ? 1 - u : u)
      const freq = mix(1.0, 2.08, s), normInvSq = (1 / (freq * freq) - 1 / (2.08 * 2.08)) / (1 - 1 / (2.08 * 2.08))
      const maxRoom = Math.max(H * 0.12, hook[1] - H * 0.12)
      const minL = Math.min(maxRoom * 0.45, H * 0.13)
      const maxL = Math.min(maxRoom, H * 0.68)
      const Rb0 = H * mix(0.034, 0.049, normInvSq) * bobScale
      const bobLenEst = Rb0 * 2.7
      let Lt = Math.max(H * 0.07, mix(minL, maxL - bobLenEst, normInvSq))

      // Arch tangent and perpendicular swing axis at this hook!
      const tA = vine.at(Math.max(0, t - 0.01)), tB = vine.at(Math.min(1, t + 0.01))
      const tang = norm(sub(tB, tA))
      let swingAxis = cross(tang, UP)
      swingAxis = len(swingAxis) > 1e-4 ? norm(swingAxis) : [1, 0, 0]

      // Compute frozen kinetic wave deflection angle theta_i so the wave reads instantly in a still image!
      let theta = 0
      if (waveMode === 'braid') theta = waveAmpMax * (i % 2 ? 1 : -1) * Math.sin(u * Math.PI * 0.92 + 0.15)
      else if (waveMode === 'triple') theta = waveAmpMax * Math.sin((i % 3) * TAU / 3 + u * 2.4 + wavePhi)
      else if (waveMode === 'sweep') theta = waveAmpMax * 0.95 * Math.cos(u * Math.PI * 0.9 + 0.1)
      else theta = waveAmpMax * Math.sin(u * TAU * waveCycles + wavePhi)

      // Check clearance against previously placed bobs and the vine; trim angle/size if close.
      let Rb = Rb0, dir = norm(add([0, -Math.cos(theta), 0], mul(swingAxis, Math.sin(theta))))
      let bobTop = mad(hook, dir, Lt), bobMid = mad(bobTop, dir, Rb * 1.3)
      for (let tries = 0; tries < 6; tries++) {
        const hitBob = placedBobs.some(o => dist(o.c, bobMid) < (o.r + Rb * 1.4) * 1.12)
        const hitVine = allVinePts.some(q => dist(q, bobMid) < Rb * 1.6 + rVine * 1.5 && dist(q, hook) > Lt * 0.5)
        if (!hitBob && !hitVine && bobTop[1] - Rb * 2.6 > H * 0.04) break
        theta *= 0.62; Rb *= 0.9; Lt = Math.max(H * 0.06, Math.min(Lt, hook[1] - Rb * 2.8 - H * 0.05))
        dir = norm(add([0, -Math.cos(theta), 0], mul(swingAxis, Math.sin(theta))))
        bobTop = mad(hook, dir, Lt); bobMid = mad(bobTop, dir, Rb * 1.3)
      }
      if (bobTop[1] - Rb * 2.6 < H * 0.03) continue
      placedBobs.push({ c: bobMid, r: Rb * 1.35 })

      // Pendulum phase & amplitude graded along the comb for living travelling waves in motion!
      // Thread ramps along 0 -> 1 from hook to bobTop, while the whole weighted bob holds along = 1 (zero shear, zero slip!).
      const ph = ((phaseShift + i * phaseStep + 0.1) % 1 + 1) % 1
      const swingAmp = Math.min(H * 0.2, Lt * 0.28 + H * 0.015)

      // Wrap collar + taut thread + weighted bob in ONE ride() anchored at `hook` (zero slip at vine & bob!).
      m.at().bind(hFlex, 0.15)
      ride(m, p => {
        const d = clamp(dot(sub(p, hook), dir) / Math.max(1e-4, Lt))
        return [swingAmp, d, ph, hook, hFlex, 0.15]
      }, () => {
        // Knotted vine eyelet collar right at hook.
        m.at()
        turned(m, mad(hook, dir, -rVine * 0.25), dir, rVine * 0.42, [[0, -0.2], [0.95, 0], [1.1, 0.45], [0.55, 1.0], [0.22, 1.5], [0, 1.7]], {
          sides: ctx.sides(7),
          paint: v => m.skin(0.35, 0.55).ink(pal.stemAt(0.25 + v * 0.5)).glow(pal.glow, v * 0.35 * lit),
        })
        // Taut graded silk thread running straight from hook into the bob's crown.
        const tPts = Array.from({ length: 7 }, (_, j) => lerp(hook, mad(bobTop, dir, Rb * 0.2), j / 6))
        tube(m, tPts, {
          keepRoot: true, sides: 4, cap: 'none',
          radius: q => rThread * (0.9 + 0.75 * (Math.exp(-q * 14) + Math.exp(-(1 - q) * 14))),
          paint: q => m.skin(0.75, 0.85, 0.2).ink(pal.threadAt(0.15 + q * 0.75)).glow(pal.glow, (0.22 + 0.45 * q) * lit),
        })
        // Tiny luminous nodal bead marking the midpoint of longer threads.
        if (Lt > H * 0.22) {
          const midP = lerp(hook, bobTop, 0.52)
          turned(m, mad(midP, dir, -rThread * 2), dir, rThread * 2.2, PROFILES.ball, {
            sides: 6,
            paint: () => m.skin(0.8, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, 0.75 * lit),
          })
        }
        // Weighted sculptural seed-bob!
        drawBob(ctx.fork('b' + i), m, bobTop, dir, Rb, bobKind, ph, i)
      })
    }
  }
  m.at()
}
