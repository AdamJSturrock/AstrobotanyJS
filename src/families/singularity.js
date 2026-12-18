// Singularity families: alien flora that grow miniature black holes with real gravitational
// lensing, blazing photon rings and spinning multi-coloured accretion discs.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import {
  add, clamp, cross, curve, dist, dot, frame, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU,
} from '../core/math.js'
import { surface, tube } from '../core/shapes.js'
import {
  basalStraps, closedTube, even, foot, groundRoots, heatColor, HOLE_TINTS, seal, singularityOrgan, stalk,
} from '../parts/singularity.js'

const UP = [0, 1, 0]

/** Build an orthonormal disc frame tilted from vertical by `tilt` along azimuth `az`. */
function tiltedAxis(az, tilt) {
  const s = Math.sin(tilt), c = Math.cos(tilt)
  return norm([Math.cos(az) * s, c, Math.sin(az) * s])
}

/** Smoothly curved glossy alien leaf rooted directly at f.o (zero stalk gap -> zero floating). */
function canopyLeaf(ctx, m, f, size, { width = 0.34, curl = 0.32, cup = 0.26, dark = 0.45, glowCol, phase = 0 } = {}) {
  const { pal, lit } = ctx, gc = glowCol ?? pal.glow
  const cols = ctx.k(4, 2), rows = ctx.k(7, 4)
  m.at(f, size)
  surface(m, cols, rows, (u, v) => {
    const s = (u - 0.5) * 2
    const w = width * Math.sin(Math.PI * Math.min(1, v * 0.96)) ** 0.72 * (1 - v * 0.18)
    const x = s * w * 0.5
    const y = v
    const z = Math.abs(s) ** 1.5 * w * cup * 0.6 + curl * v * v * 0.42
    return [x, y, z]
  }, {
    thin: true, paint: (u, v, p) => {
      const x = Math.abs(u - 0.5) * 2
      const mid = 1 - smooth(0, 0.18, x), edge = smooth(0.8, 1, x)
      const col = pal.leafAt(clamp(0.14 + v * 0.55 + x * 0.2)).map(c => c * dark)
      m.flex(0.14, v, phase).skin(0.55, 0.65, 0.24)
        .ink(ctx.mark(col, [f.o[0] + p[0], f.o[1] + p[1], f.o[2] + p[2]], v), 0.6 + 0.4 * v)
        .glow(gc, clamp(mid * 0.45 + edge * 0.35) * 0.55 * lit)
    },
  })
  m.at()
}

/**
 * Veined dorsal lensing hood arching behind a Gravitywell's horizon so its lit veins bend visibly
 * into an Einstein ring behind the black sphere. Shares the bloom's exact pivot B so it never tears.
 */
function lensingHood(ctx, m, B, cupP, C, discAxis, r, { pivAxis, flex, phase, swing, span, armPhase, heat, tint }) {
  const { pal, lit } = ctx
  const gc = heatColor(heat, tint)
  const darkCol = pal.stemAt(0.12).map(c => 0.02 + c * 0.26)
  const backDir = norm(cross(perp(discAxis), discAxis))
  const sideDir = norm(cross(discAxis, backDir))
  const cols = ctx.k(10, 6), rows = ctx.k(12, 6)
  m.at()
  surface(m, cols, rows, (u, v) => {
    const s = (u - 0.5) * 2
    // Start buried in the calyx cup at v = 0, arch cleanly behind the hole at 2.15 r and curve over its crown.
    const archAng = mix(-0.95, 1.38, v)
    const rad = mix(r * 0.28, r * 2.28, smooth(0, 0.32, v)) * (1 + 0.14 * Math.sin(v * Math.PI))
    const halfW = r * 1.55 * Math.sin(Math.PI * Math.min(1, v * 0.96)) ** 0.7
    const back = Math.cos(archAng) * rad, up = Math.sin(archAng) * rad
    const curveBack = s * s * halfW * 0.32
    const pCup = lerp(cupP, C, smooth(0, 0.28, v))
    return add(pCup, add(add(mul(backDir, back + curveBack), mul(discAxis, up)), mul(sideDir, s * halfW)))
  }, {
    thin: true, paint: (u, v, p) => {
      const s = (u - 0.5) * 2, x = Math.abs(s)
      const vein = Math.abs(Math.sin(s * Math.PI * 5)) ** 10 * smooth(0.15, 0.85, v)
      const edge = smooth(0.84, 1, x)
      const al = clamp(dist(p, B) / span, 0, 1)
      m.anchor(B, pivAxis).bind(flex, phase).flex(swing, al, armPhase)
        .skin(0.45, 0.62, 0.32).ink(ctx.mark(darkCol, p, v), 0.55 + 0.45 * v)
        .glow(gc, clamp(vein * 0.85 + edge * 0.45) * (0.55 + 0.45 * lit))
    },
  })
  m.at()
}

// =================================================================================================
// 1. GRAVITYWELLS — a sculptural stalk holding one great black hole, petals and dust spiralling in.
// =================================================================================================
defineFamily({
  id: 'gravitywell', poster: 401, name: 'Gravitywells', habitat: 'between',
  echo: 'a solitary stalk crowning a miniature event horizon',
  about: 'A dark fluted stalk that holds a single large black hole aloft, light from its veined dorsal hood and surroundings bent round the sphere into a blazing Einstein ring while glowing petals and dust spiral inward along its disc.',
  height: [1.1, 4.8], skins: { plain: 3, marbled: 2, banded: 2 }, roots: { web: 3, sprawl: 2, loops: 1 },
  nouns: ['well', 'horizon', 'singularity', 'corona', 'eclipse', 'collapse'],
  genes: {
    girth: [0.015, 0.032], holeCount: [1, 2], holeSize: [0.85, 1.35],
    discHeat: [0.08, 0.96], discSpin: [-1.8, 1.8], discTilt: [-0.85, 0.85],
    run: [0.65, 1], ring: [0.35, 0.85], dots: [0.25, 0.7], signal: [-1.15, -0.35], train: [2.2, 4.6], sharp: [0.45, 0.85],
    breath: [0, 0.24], beat: [0.04, 0.22], tempo: [0.14, 0.42], restless: [0.2, 0.72], wave: [0.15, 0.52],
  },
  build(ctx, m) {
    const { rng, g, height: H } = ctx
    const plan = ctx.once('plan', r => r.weighted({ sentinel: 3.2, cradle: 2.6, crook: 2.3, binary: 2.1 }))
    const sz = clamp(g.holeSize ?? 1, 0.55, 1.65)
    const r0 = clamp(H * g.girth, H * 0.011, H * 0.042)
    const heat = clamp(g.discHeat ?? 0.58)
    const tint = ctx.once('tint', r => r.chance(0.32) ? r.pick(HOLE_TINTS.slice(1)) : [1, 1, 1])
    const gc = heatColor(heat, tint)
    const a0 = rng.range(0, TAU)
    const tilt = clamp(g.discTilt ?? 0.38, -1.05, 1.05)
    const spinRate = Math.abs(g.discSpin ?? 1) < 0.15 ? 0.85 : g.discSpin

    if (plan === 'cradle') {
      // 3-5 splayed buttress stalks gather upward under one monumental central black hole.
      const r = clamp(H * 0.145 * sz, H * 0.08, H * 0.21)
      const C = [0, Math.max(r * 2.65, H * 0.6), 0]
      const dir = norm([Math.cos(a0) * 0.12, 1, Math.sin(a0) * 0.12])
      const B = mad(C, dir, -r * 1.75)
      const claws = rng.int(3, 5), footR = Math.max(r * 1.35, H * 0.24)
      for (let i = 0; i < claws; i++) {
        const a = a0 + i / claws * TAU + rng.range(-0.14, 0.14)
        const out = [Math.cos(a), 0, Math.sin(a)], fP = [B[0] + out[0] * footR, 0, B[2] + out[2] * footR]
        const pts = curve([
          fP,
          [fP[0] + out[0] * footR * 0.22, B[1] * 0.42, fP[2] + out[2] * footR * 0.22],
          [mix(fP[0], B[0], 0.58), B[1] * 0.86, mix(fP[2], B[2], 0.58)],
          mad(B, dir, -r * 0.35),
          B,
        ], ctx.k(22, 10))
        stalk(ctx, m, pts, r0 * 0.95, r0 * 0.44, { f0: 0, f1: 0.3, ph: 0.2, dark: 0.38, glow: 0.38, glowCol: gc })
        groundRoots(ctx.fork('cr' + i), m, stock, foot(r0 * 1.15, fP))
      }
      const axis = tiltedAxis(a0 + 0.5, 0.55 + Math.abs(tilt) * 0.55)
      m.bind(0.3, 0.2)
      singularityOrgan(ctx.fork('gw'), m, frame(B, dir), r / 0.34, {
        style: 'head', r, base: B, center: C, dir, axis, neckLen: r * 0.32, neckR: r0 * 0.65,
        heat, spin: spinRate, tint, discOut: rng.range(3.6, 4.3), claws: rng.int(5, 6), petals: ctx.count(12), debris: ctx.count(7),
        flex: 0.3, phase: 0.2,
      })
    } else if (plan === 'binary') {
      // Forked stalk bearing a blazing primary hole and a cooler counter-spinning companion.
      const r1 = clamp(H * 0.115 * sz, H * 0.065, H * 0.17)
      const r2 = r1 * rng.range(0.58, 0.74)
      const forkP = [0, H * 0.26, 0]
      const C1 = [Math.cos(a0) * H * 0.22, Math.max(r1 * 2.5, H * 0.72), Math.sin(a0) * H * 0.22]
      const C2 = [-Math.cos(a0) * H * 0.28, Math.max(r2 * 2.5, H * 0.52), -Math.sin(a0) * H * 0.28]
      const dir1 = norm([Math.cos(a0) * 0.28, 1, Math.sin(a0) * 0.28])
      const dir2 = norm([-Math.cos(a0) * 0.35, 1, -Math.sin(a0) * 0.35])
      const B1 = mad(C1, dir1, -r1 * 1.75), B2 = mad(C2, dir2, -r2 * 1.72)

      groundRoots(ctx, m, stock, foot(r0 * 1.7))
      stalk(ctx, m, curve([[0, 0, 0], [0, H * 0.13, 0], forkP], ctx.k(10, 5)), r0 * 1.25, r0 * 0.95, { f0: 0, f1: 0.14, ph: 0.1, dark: 0.42, glowCol: gc })
      stalk(ctx, m, curve([forkP, add(lerp(forkP, B1, 0.5), [Math.cos(a0) * H * 0.05, 0, Math.sin(a0) * H * 0.05]), mad(B1, dir1, -r1 * 0.5), B1], ctx.k(18, 8)), r0 * 0.88, r0 * 0.42, { f0: 0.14, f1: 0.38, ph: 0.22, dark: 0.4, flare: 0.1, inside: r0 * 1.1, glow: 0.35, glowCol: gc })
      const heat2 = clamp(1 - heat * 0.85, 0.06, 0.92)
      const tint2 = rng.chance(0.45) ? rng.pick(HOLE_TINTS.slice(1)) : [1, 1, 1]
      stalk(ctx, m, curve([forkP, add(lerp(forkP, B2, 0.5), [-Math.cos(a0) * H * 0.05, -H * 0.03, -Math.sin(a0) * H * 0.05]), mad(B2, dir2, -r2 * 0.5), B2], ctx.k(16, 8)), r0 * 0.74, r0 * 0.34, { f0: 0.14, f1: 0.3, ph: 0.62, dark: 0.4, flare: 0.1, inside: r0 * 1.1, glow: 0.32, glowCol: heatColor(heat2, tint2) })
      basalStraps(ctx, m, [0, 0, 0], rng.int(4, 6), H * 0.2, H * 0.024, { ph0: 0.1, dark: 0.42, glowCol: gc })

      const ax1 = tiltedAxis(a0 + 0.4, 0.58 + Math.abs(tilt) * 0.45)
      const ax2 = tiltedAxis(a0 - 0.8, 0.62 + Math.abs(tilt) * 0.45)
      m.bind(0.38, 0.22)
      singularityOrgan(ctx.fork('gw1'), m, frame(B1, dir1), r1 / 0.34, {
        style: 'head', r: r1, base: B1, center: C1, dir: dir1, axis: ax1, neckLen: r1 * 0.32, neckR: r0 * 0.45,
        heat, spin: spinRate, tint, discOut: rng.range(3.2, 3.8), petals: ctx.count(10), debris: ctx.count(5), flex: 0.38, phase: 0.22,
      })
      m.bind(0.3, 0.62)
      singularityOrgan(ctx.fork('gw2'), m, frame(B2, dir2), r2 / 0.34, {
        style: 'head', r: r2, base: B2, center: C2, dir: dir2, axis: ax2, neckLen: r2 * 0.3, neckR: r0 * 0.36,
        heat: heat2, spin: -spinRate * 1.15, tint: tint2, discOut: rng.range(3.0, 3.5), petals: ctx.count(7), debris: ctx.count(4), flex: 0.3, phase: 0.62,
      })
    } else if (plan === 'crook') {
      // Shepherd's-crook stalk arching over and suspending one big black hole beneath a reversed calyx.
      const r = clamp(H * 0.13 * sz, H * 0.075, H * 0.19)
      const out = [Math.cos(a0), 0, Math.sin(a0)]
      const B = [out[0] * H * 0.26, Math.max(r * 3.5, H * 0.8), out[2] * H * 0.26]
      const apex = [out[0] * H * 0.1, Math.max(B[1] + r * 0.55, H * 0.95), out[2] * H * 0.1]
      const dir = norm([out[0] * 0.14, -1, out[2] * 0.14])
      const C = mad(B, dir, r * 1.85)
      groundRoots(ctx, m, stock, foot(r0 * 1.65))
      const pts = curve([
        [0, 0, 0],
        [-out[0] * H * 0.08, apex[1] * 0.36, -out[2] * H * 0.08],
        [-out[0] * H * 0.04, apex[1] * 0.8, -out[2] * H * 0.04],
        apex,
        [out[0] * H * 0.26, apex[1] * 0.95, out[2] * H * 0.26],
        B,
      ], ctx.k(28, 12))
      stalk(ctx, m, pts, r0 * 1.2, r0 * 0.44, { f0: 0, f1: 0.42, ph: 0.2, dark: 0.4, glow: 0.38, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(5, 7), H * 0.22, H * 0.025, { ph0: 0.1, dark: 0.44, glowCol: gc })
      const axis = tiltedAxis(a0 + 0.9, 0.62 + Math.abs(tilt) * 0.5)
      m.bind(0.42, 0.2)
      singularityOrgan(ctx.fork('gw'), m, frame(B, dir), r / 0.34, {
        style: 'head', r, base: B, center: C, dir, axis, neckLen: r * 0.38, neckR: r0 * 0.46,
        heat, spin: spinRate, tint, discOut: rng.range(3.5, 4.2), petals: ctx.count(11), debris: ctx.count(6), flex: 0.42, phase: 0.2,
      })
    } else {
      // Sentinel: sinuous ribbed stalk + grand singularity + veined dorsal hood curving behind the horizon to lens visibly.
      const r = clamp(H * 0.138 * sz, H * 0.08, H * 0.21)
      const lean = [Math.cos(a0) * H * 0.09, 0, Math.sin(a0) * H * 0.09]
      const C = [lean[0], Math.max(r * 2.55, H * 0.66), lean[2]]
      const dir = norm([Math.cos(a0) * 0.22, 1, Math.sin(a0) * 0.22])
      const B = mad(C, dir, -r * 1.8)
      const cupP = mad(B, dir, r * 0.36)
      groundRoots(ctx, m, stock, foot(r0 * 1.65))
      const pts = curve([
        [0, 0, 0],
        [-lean[0] * 0.65, B[1] * 0.32, -lean[2] * 0.65],
        [lean[0] * 0.45, B[1] * 0.66, lean[2] * 0.45],
        mad(B, dir, -r * 0.48),
        B,
      ], ctx.k(26, 12))
      stalk(ctx, m, pts, r0 * 1.18, r0 * 0.46, { f0: 0, f1: 0.36, ph: 0.2, dark: 0.4, glow: 0.36, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(4, 7), H * 0.22, H * 0.025, { ph0: 0.15, dark: 0.42, glowCol: gc })

      const axis = tiltedAxis(a0 + 0.35, 0.56 + Math.abs(tilt) * 0.52)
      const armPhase = rng.next(), swing = 0.045 * r, discOut = rng.range(3.6, 4.3)
      const span = Math.max(dist(C, B) + r * discOut * 0.9, r * 2.5)
      m.bind(0.36, 0.2)
      singularityOrgan(ctx.fork('gw'), m, frame(B, dir), r / 0.34, {
        style: 'head', r, base: B, cup: cupP, center: C, dir, axis, neckLen: r * 0.36, neckR: r0 * 0.48,
        heat, spin: spinRate, tint, discOut, petals: ctx.count(12), debris: ctx.count(7),
        flex: 0.36, phase: 0.2, armPhase, swing,
      })
      lensingHood(ctx.fork('hood'), m, B, cupP, C, axis, r, {
        pivAxis: norm(sub(C, B)), flex: 0.36, phase: 0.2, swing, span, armPhase, heat, tint,
      })
    }
    m.at()
  },
})

// =================================================================================================
// 2. HOLEFRUITS — an alien orchard tree whose hanging fruit are mini black holes of many colours.
// =================================================================================================
defineFamily({
  id: 'holefruit', poster: 402, name: 'Holefruits', habitat: 'between',
  echo: 'an orchard tree heavy with hanging singularities',
  about: 'A gnarled dark-barked tree beneath whose glossy foliage pads hang miniature black holes like luminous orchard fruit in many colours, each spinning its own bright tilted accretion disc.',
  height: [2.0, 6.2], skins: { plain: 3, mottled: 2, marbled: 2 }, roots: { sprawl: 3, buttress: 2, web: 1 },
  nouns: ['fruit', 'orchard', 'bough', 'plum', 'fig', 'boughwell'],
  genes: {
    girth: [0.024, 0.046], arms: [4, 7], spread: [0.45, 0.9],
    holeCount: [5, 11], holeSize: [0.75, 1.32], discHeat: [0.22, 0.88], discSpin: [-1.8, 1.8], discTilt: [-0.95, 0.95],
    run: [0.35, 0.82], spark: [0.28, 0.78], signal: [-0.75, -0.2], train: [1.8, 4.2], sharp: [0.4, 0.8],
    breath: [0, 0.18], beat: [0, 0.18], restless: [0.12, 0.45], tempo: [0.15, 0.4],
  },
  build(ctx, m) {
    const { rng, g, height: H } = ctx
    const plan = ctx.once('plan', r => r.weighted({ orchard: 3.2, weeping: 2.5, candelabra: 2.2, bonsai: 2.2 }))
    const r0 = clamp(H * g.girth, H * 0.018, H * 0.056)
    const sz = clamp(g.holeSize ?? 1, 0.55, 1.6)
    const wantFruits = Math.round(clamp(g.holeCount ?? 7, 3, 12))
    const spread = clamp(g.spread ?? 0.68, 0.35, 1)
    const nBoughs = clamp(Math.round(g.arms ?? 5), 4, 7)
    const spinBase = Math.abs(g.discSpin ?? 1) < 0.15 ? 0.9 : g.discSpin
    const a0 = rng.range(0, TAU)

    // Shuffle cosmic hues so every tree grows a rich bouquet of different-coloured mini black holes.
    const hues = [...HOLE_TINTS.slice(1)]
    for (let i = hues.length - 1; i > 0; i--) { const j = rng.int(0, i); [hues[i], hues[j]] = [hues[j], hues[i]] }

    groundRoots(ctx, m, stock, foot(r0 * 1.9))

    // Collect candidate fruit hooks along the undersides of boughs and leaf clusters along their upper tips.
    const hooks = []
    const addBough = (pts, rb0, rb1, f0, f1, ph, inside, fruitSites, leafSites) => {
      const P = stalk(ctx, m, pts, rb0, rb1, { f0, f1, ph, dark: 0.38, ribs: 5, glow: 0.18, flare: inside ? 0.1 : 0.7, inside, sides: 8 })
      const N = P.length - 1
      for (const s of fruitSites) {
        const idx = clamp(Math.round(s * N), 2, N - 1)
        hooks.push({ p: P[idx], flex: mix(f0, f1, idx / N), phase: ph, rStem: mix(rb0, rb1, idx / N) })
      }
      // Glossy dark leaves fan upward & outward from upper twigs so hanging fruits underneath stay unobstructed.
      for (const s of leafSites) {
        const idx = clamp(Math.round(s * N), 2, N)
        const p = P[idx], fB = mix(f0, f1, idx / N), rB = mix(rb0, rb1, idx / N)
        const tang = norm(sub(P[Math.min(N, idx + 1)], P[Math.max(0, idx - 1)]))
        const sprays = ctx.count(plan === 'bonsai' ? 4 : 3)
        for (let k = 0; k < sprays; k++) {
          const ang = (k / sprays - 0.5) * 1.9 + rng.range(-0.2, 0.2)
          const side = perp(tang), dir = norm(add(add(mul(tang, 0.55), mul(side, Math.sin(ang) * 0.72)), [0, 0.62 + rng.range(0, 0.3), 0]))
          const leafBase = mad(p, dir, rB * 0.65)
          m.bind(fB, ph)
          canopyLeaf(ctx.fork('lf'), m, frame(leafBase, dir), H * rng.range(0.085, 0.145), {
            width: rng.range(0.32, 0.48), curl: rng.range(0.18, 0.42), dark: 0.42, phase: (ph + k * 0.23) % 1,
          })
        }
      }
    }

    if (plan === 'candelabra') {
      // Multi-trunk candelabra rising from one root crown into open sweeping forks.
      const trunks = clamp(Math.round(nBoughs * 0.65), 3, 4)
      for (let i = 0; i < trunks; i++) {
        const a = a0 + i / trunks * TAU + rng.range(-0.2, 0.2), out = [Math.cos(a), 0, Math.sin(a)]
        const reach = H * (0.28 + 0.16 * spread) * rng.range(0.82, 1.16)
        const topY = H * rng.range(0.76, 0.96)
        const pts = curve([
          [0, 0, 0],
          [out[0] * reach * 0.42, topY * 0.28, out[2] * reach * 0.42],
          [out[0] * reach * 0.92, topY * 0.62, out[2] * reach * 0.92],
          [out[0] * reach, topY, out[2] * reach],
        ], ctx.k(20, 9))
        addBough(pts, r0 * 0.85, r0 * 0.24, 0, 0.42, i / trunks, 0, [0.52, 0.78], [0.82, 0.98])
        // Outer lateral twig per trunk for extra hanging fruit clearance.
        const forkP = pts[Math.round(pts.length * 0.56)], sideA = a + (i % 2 ? 0.65 : -0.65)
        const twEnd = add(forkP, [Math.cos(sideA) * reach * 0.65, H * 0.16, Math.sin(sideA) * reach * 0.65])
        addBough(curve([forkP, lerp(forkP, twEnd, 0.5), twEnd], ctx.k(12, 6)), r0 * 0.46, r0 * 0.16, 0.22, 0.44, (i + 0.4) / trunks, r0 * 0.55, [0.58, 0.86], [0.95])
      }
    } else if (plan === 'bonsai') {
      // Sculptural wind-swept leaning S-trunk with cantilevered horizontal boughs.
      const lean = [Math.cos(a0), 0, Math.sin(a0)], side = [-lean[2], 0, lean[0]]
      const trunkPts = curve([
        [0, 0, 0],
        [lean[0] * H * 0.16, H * 0.24, lean[2] * H * 0.16],
        [-lean[0] * H * 0.08 + side[0] * H * 0.08, H * 0.54, -lean[2] * H * 0.08 + side[2] * H * 0.08],
        [lean[0] * H * 0.18, H * 0.84, lean[2] * H * 0.18],
      ], ctx.k(22, 10))
      const tP = stalk(ctx, m, trunkPts, r0 * 1.25, r0 * 0.42, { f0: 0, f1: 0.28, ph: 0.1, dark: 0.36, ribs: 6, glow: 0.15 })
      const tiers = clamp(nBoughs, 4, 6)
      for (let i = 0; i < tiers; i++) {
        const t = mix(0.42, 0.95, i / Math.max(1, tiers - 1))
        const base = tP[Math.round(t * (tP.length - 1))]
        const a = a0 + i * 2.15 + rng.range(-0.22, 0.22)
        const L = H * mix(0.42, 0.22, i / tiers) * (0.75 + 0.35 * spread)
        const dir = [Math.cos(a), 0, Math.sin(a)]
        const pts = curve([
          base,
          add(base, [dir[0] * L * 0.45, H * 0.06, dir[2] * L * 0.45]),
          add(base, [dir[0] * L, H * 0.04, dir[2] * L]),
        ], ctx.k(14, 7))
        addBough(pts, r0 * mix(0.6, 0.3, t), r0 * 0.16, t * 0.28, t * 0.28 + 0.22, i / tiers, r0 * 0.7, [0.5, 0.82], [0.68, 0.96])
      }
    } else {
      // Orchard & Weeping: central trunk ascending to crown fork, radiating spreading or weeping boughs.
      const crownY = H * (plan === 'weeping' ? 0.54 : 0.42)
      const trunkPts = curve([
        [0, 0, 0],
        [Math.cos(a0) * H * 0.05, crownY * 0.5, Math.sin(a0) * H * 0.05],
        [0, crownY, 0],
      ], ctx.k(16, 8))
      const tP = stalk(ctx, m, trunkPts, r0 * 1.22, r0 * 0.76, { f0: 0, f1: 0.22, ph: 0.1, dark: 0.36, ribs: 6, glow: 0.16 })
      const forkBase = tP[tP.length - 1]
      for (let i = 0; i < nBoughs; i++) {
        const a = a0 + i / nBoughs * TAU + rng.range(-0.18, 0.18), out = [Math.cos(a), 0, Math.sin(a)]
        const reach = H * (0.3 + 0.18 * spread) * rng.range(0.84, 1.15)
        const rise = H * (plan === 'weeping' ? rng.range(0.32, 0.44) : rng.range(0.36, 0.5))
        const tipDrop = plan === 'weeping' ? -H * rng.range(0.14, 0.24) : H * rng.range(-0.02, 0.08)
        const start = tP[Math.round(mix(0.74, 1, (i % 3) / 2) * (tP.length - 1))]
        const pts = curve([
          start,
          add(forkBase, [out[0] * reach * 0.38, rise * 0.72, out[2] * reach * 0.38]),
          add(forkBase, [out[0] * reach * 0.8, rise, out[2] * reach * 0.8]),
          add(forkBase, [out[0] * reach, rise + tipDrop, out[2] * reach]),
        ], ctx.k(18, 8))
        addBough(pts, r0 * 0.62, r0 * 0.18, 0.2, 0.46, i / nBoughs, r0 * 0.8, [0.46, 0.74, 0.92], [0.65, 0.95])
      }
    }

    // Hang multi-coloured mini black holes from well-spaced bough hooks.
    const placed = []
    // Sort hooks deterministically with a gentle shuffle so fruits distribute evenly across all boughs.
    for (let i = hooks.length - 1; i > 0; i--) { const j = rng.int(0, i); [hooks[i], hooks[j]] = [hooks[j], hooks[i]] }

    const baseR = clamp(H * 0.054 * sz / Math.max(1, Math.sqrt(wantFruits) * 0.38), H * 0.03, H * 0.088)
    for (const hk of hooks) {
      if (placed.length >= wantFruits) break
      const r = baseR * rng.range(0.82, 1.18)
      const hangLen = r * rng.range(1.75, 2.55)
      const hangDir = norm([rng.range(-0.14, 0.14), -1, rng.range(-0.14, 0.14)])
      // Anchor right at the lower surface of the branch (0.4 * rStem buried so joins.mjs and tears.mjs stay locked).
      const B = add(hk.p, [0, -hk.rStem * 0.45, 0])
      const C = mad(B, hangDir, hangLen)
      if (C[1] < r * 2.1) continue
      const minGap = placed.length < 3 ? 2.75 : 3.4
      if (placed.some(q => dist(q.c, C) < (q.r + r) * minGap)) continue

      const idx = placed.length
      const tint = hues[idx % hues.length]
      const heat = clamp(mix(0.18, 0.92, (idx + 0.5) / Math.max(1, wantFruits)) + rng.range(-0.12, 0.12))
      const spin = spinBase * (idx % 2 === 0 ? 1 : -1) * rng.range(0.8, 1.25)
      const tiltA = rng.range(0, TAU), tiltMag = clamp(Math.abs(g.discTilt ?? 0.45) + rng.range(0.15, 0.55), 0.3, 1.15)
      const axis = tiltedAxis(tiltA, tiltMag)

      m.bind(hk.flex, hk.phase)
      singularityOrgan(ctx.fork('fr' + idx), m, frame(B, hangDir), r / 0.38, {
        style: 'fruit', r, base: B, center: C, dir: hangDir, axis,
        neckLen: Math.max(r * 0.45, hangLen - r * 1.48), neckR: Math.max(H * 0.0028, r * 0.16),
        heat, spin, tint, discOut: rng.range(2.85, 3.45), petals: ctx.count(5), debris: ctx.count(2),
        flex: hk.flex, phase: hk.phase,
      })
      placed.push({ c: C, r })
    }
    m.at()
  },
})

// =================================================================================================
// 3. SINGULARITY VINES — braided vines strung with tiny black holes like beads, their discs touching.
// =================================================================================================
defineFamily({
  id: 'singularityvine', poster: 403, name: 'Singularity vines', habitat: 'between',
  echo: 'climbing lianas strung with touching miniature singularities',
  about: 'Intertwining dark vines beaded along their length with tiny counter-spinning black holes whose glowing accretion discs kiss edge to edge like a chain of miniature galaxies.',
  height: [1.2, 4.4], skins: { plain: 3, banded: 3, spotted: 1 }, roots: { web: 3, loops: 2, sprawl: 1 },
  nouns: ['vine', 'liana', 'rosary', 'chain', 'garland', 'coil'],
  genes: {
    girth: [0.012, 0.024], holeCount: [6, 12], holeSize: [0.7, 1.35],
    discHeat: [0.15, 0.92], discSpin: [-2.0, 2.0], discTilt: [-0.9, 0.9],
    run: [0.72, 1], dots: [0.42, 0.9], signal: [-1.15, 1.15], train: [3, 6], sharp: [0.5, 0.9],
    breath: [0, 0.2], beat: [0.04, 0.18], restless: [0.25, 0.85], wave: [0.2, 0.65], tempo: [0.18, 0.45],
  },
  build(ctx, m) {
    const { rng, g, height: H } = ctx
    const plan = ctx.once('plan', r => r.weighted({ helix: 3.1, arch: 2.6, garland: 2.3, spiral_tower: 2.3 }))
    const r0 = clamp(H * g.girth, H * 0.009, H * 0.03)
    const sz = clamp(g.holeSize ?? 1, 0.6, 1.5)
    const count = Math.round(clamp(g.holeCount ?? 9, 5, 12))
    const spinBase = Math.abs(g.discSpin ?? 1) < 0.18 ? 1.1 : g.discSpin
    const multiTint = ctx.once('multi', r => r.chance(0.45))
    const baseTint = ctx.once('vtint', r => r.chance(0.35) ? r.pick(HOLE_TINTS.slice(1)) : [1, 1, 1])
    const a0 = rng.range(0, TAU)
    const discOut = 2.95

    /** String `n` bead-holes along a vine spline P[i0..i1] with touching accretion discs. */
    const sharedPlaced = []
    const stringBeads = (P, i0, i1, n, { f0 = 0.08, f1 = 0.46, ph = 0.2, rCap = H * 0.068, heatA = 0.12, heatB = 0.94, shrinkTop = false } = {}) => {
      const subP = P.slice(i0, i1 + 1)
      let arc = 0; for (let i = 1; i < subP.length; i++) arc += dist(subP[i], subP[i - 1])
      const spacing = arc / Math.max(1, n)
      // Pick shadow radius r so neighbouring discs (radius r * discOut) kiss edge-to-edge while physical cradles stay clear.
      const rIdeal = spacing / (2 * discOut * 0.97)
      const rBase = clamp(rIdeal * mix(0.85, 1.12, clamp((sz - 0.6) / 0.9)), H * 0.02, rCap)

      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n
        const idx = clamp(Math.round(mix(i0, i1, u)), 1, P.length - 2)
        const p = P[idx]
        const tang = norm(sub(P[Math.min(P.length - 1, idx + 1)], P[Math.max(0, idx - 1)]))
        const outH = len([p[0], 0, p[2]]) > 1e-4 ? norm([p[0], 0, p[2]]) : [Math.cos(a0 + k), 0, Math.sin(a0 + k)]
        let outDir = sub(outH, mul(tang, dot(outH, tang)))
        outDir = len(outDir) > 1e-4 ? norm(outDir) : perp(tang)
        const r = rBase * (shrinkTop ? mix(1.16, 0.72, u) : rng.range(0.92, 1.08))
        const C = mad(p, outDir, r * 1.92)
        if (C[1] < r * 1.55) continue
        // Ensure physical botanical cradles (radius ~1.55 r) never collide across this or neighbouring vines.
        if (sharedPlaced.some(q => dist(q.c, C) < (q.r + r) * 2.25)) continue

        const heat = clamp(mix(heatA, heatB, u) + (g.discHeat - 0.55) * 0.35)
        const tint = multiTint ? HOLE_TINTS[1 + (sharedPlaced.length % (HOLE_TINTS.length - 1))] : baseTint
        // Orient discs tangent-tilted along the vine so adjacent discs line up and kiss cleanly.
        const discAxis = norm(add(mul(outDir, 0.45 * Math.cos(k * 0.7)), add(mul(cross(tang, outDir), 0.78), mul(tang, 0.32))))
        const flex = mix(f0, f1, idx / Math.max(1, P.length - 1))
        m.bind(flex, ph)
        singularityOrgan(ctx.fork('vb' + sharedPlaced.length), m, frame(p, outDir), r / 0.36, {
          style: 'bead', r, base: p, center: C, dir: outDir, axis: discAxis,
          neckLen: r * 0.44, neckR: Math.max(H * 0.0024, r0 * 0.38),
          heat, spin: spinBase * (sharedPlaced.length % 2 === 0 ? 1 : -1), tint, discOut,
          petals: ctx.count(4), debris: 0, flex, phase: ph,
        })
        sharedPlaced.push({ c: C, r })
      }
    }

    const gc = heatColor(clamp(g.discHeat ?? 0.55), baseTint)

    if (plan === 'arch') {
      // Sweeping double-rooted catenary vine-arch with braided secondary tendril and kissing bead-holes.
      const span = H * rng.range(0.55, 0.78), archH = H * 0.92
      const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
      const nPts = ctx.k(34, 16)
      const mainPts = Array.from({ length: nPts + 1 }, (_, i) => {
        const t = i / nPts, s = (t - 0.5) * 2
        const y = Math.max(0, (1 - s * s) * archH)
        const swayS = Math.sin(t * Math.PI * 2) * H * 0.06
        return [dir[0] * s * span * 0.5 + side[0] * swayS, y, dir[2] * s * span * 0.5 + side[2] * swayS]
      })
      const twinPts = mainPts.map((p, i) => {
        const t = i / nPts, ang = t * TAU * 3.5, rad = r0 * 1.35 * Math.sin(t * Math.PI)
        return add(p, add(mul(side, Math.cos(ang) * rad), [0, Math.sin(ang) * rad, 0]))
      })
      groundRoots(ctx.fork('ra'), m, stock, foot(r0 * 1.4, mainPts[0]))
      groundRoots(ctx.fork('rb'), m, stock, foot(r0 * 1.4, mainPts[mainPts.length - 1]))
      const P = stalk(ctx, m, mainPts, r0 * 1.1, r0 * 1.05, { f0: 0, f1: 0.22, ph: 0.2, dark: 0.36, ribs: 5, glow: 0.32, glowCol: gc, flare: 0.25 })
      stalk(ctx, m, twinPts, r0 * 0.62, r0 * 0.58, { f0: 0, f1: 0.22, ph: 0.2, dark: 0.44, ribs: 4, glow: 0.42, glowCol: gc, flare: 0.2 })
      // Climb leaves on the lower legs of the arch, clear of the beaded span.
      for (const idx of [2, 3, P.length - 4, P.length - 3]) {
        const p = P[clamp(idx, 1, P.length - 2)]
        const lDir = norm([side[0] * (idx % 2 ? 1 : -1) * 0.85, 0.55, side[2] * (idx % 2 ? 1 : -1) * 0.85])
        m.bind(0.06, 0.2); canopyLeaf(ctx.fork('al' + idx), m, frame(mad(p, lDir, r0 * 0.55), lDir), H * 0.1, { width: 0.42, dark: 0.45, glowCol: gc })
      }
      stringBeads(P, Math.round(P.length * 0.14), Math.round(P.length * 0.86), count, { f0: 0.05, f1: 0.22, ph: 0.2 })
    } else if (plan === 'garland') {
      // Twin dark curved posts linked by two festooned sagging singularity garlands.
      const halfSpan = H * rng.range(0.32, 0.44), postH = H * 0.92
      const dir = [Math.cos(a0), 0, Math.sin(a0)], side = [-dir[2], 0, dir[0]]
      const L0 = mul(dir, -halfSpan), R0 = mul(dir, halfSpan)
      const Ltop = add(L0, [-dir[0] * H * 0.06, postH, -dir[2] * H * 0.06])
      const Rtop = add(R0, [dir[0] * H * 0.06, postH * 0.94, dir[2] * H * 0.06])
      groundRoots(ctx.fork('gl'), m, stock, foot(r0 * 1.5, L0))
      groundRoots(ctx.fork('gr'), m, stock, foot(r0 * 1.5, R0))
      const PL = stalk(ctx, m, curve([L0, add(lerp(L0, Ltop, 0.5), mul(side, H * 0.05)), Ltop], ctx.k(18, 8)), r0 * 1.25, r0 * 0.48, { f0: 0, f1: 0.24, ph: 0.2, dark: 0.35, glow: 0.25, glowCol: gc })
      const PR = stalk(ctx, m, curve([R0, add(lerp(R0, Rtop, 0.5), mul(side, -H * 0.05)), Rtop], ctx.k(18, 8)), r0 * 1.22, r0 * 0.46, { f0: 0, f1: 0.24, ph: 0.2, dark: 0.35, glow: 0.25, glowCol: gc })
      const nTop = Math.ceil(count * 0.58), nBot = Math.max(3, count - nTop)
      const swag = (pA, pB, sag, depthOff, n, hA, hB, swFlex) => {
        const seg = ctx.k(24, 12)
        const pts = Array.from({ length: seg + 1 }, (_, i) => {
          const t = i / seg, droop = Math.sin(t * Math.PI) * sag
          return add(lerp(pA, pB, t), add([0, -droop, 0], mul(side, Math.sin(t * Math.PI) * depthOff)))
        })
        const P = stalk(ctx, m, pts, r0 * 0.55, r0 * 0.55, { f0: swFlex, f1: swFlex, ph: 0.2, dark: 0.4, ribs: 4, glow: 0.35, glowCol: gc, flare: 0.05, inside: r0 * 0.4 })
        stringBeads(P, 2, P.length - 3, n, { f0: swFlex, f1: swFlex, ph: 0.2, rCap: H * 0.058, heatA: hA, heatB: hB })
      }
      swag(PL[Math.round(PL.length * 0.88)], PR[Math.round(PR.length * 0.88)], H * 0.24, H * 0.06, nTop, 0.18, 0.94, 0.21)
      swag(PL[Math.round(PL.length * 0.52)], PR[Math.round(PR.length * 0.52)], H * 0.19, -H * 0.06, nBot, 0.92, 0.16, 0.125)
    } else if (plan === 'spiral_tower') {
      // Three slender intertwining vines rising in a tapering spiral tower clasped with staggered touching holes.
      const nVines = 3, baseR = H * 0.17, turns = 1.65
      // Basal holdfast collar joining all three vines solidly into one connected body.
      const ringSegs = ctx.k(18, 10)
      const ringPts = Array.from({ length: ringSegs }, (_, i) => {
        const a = i / ringSegs * TAU
        return [Math.cos(a) * baseR, r0 * 0.9, Math.sin(a) * baseR]
      })
      m.at()
      closedTube(m, ringPts, {
        keepRoot: true, sides: ctx.sides(6), radius: () => r0 * 1.1,
        paint: (t, a, p) => { m.root([p[0], 0, p[2]], UP, false).bind(0.02, 0.1).flex(0).skin(0.3, 0.55, 0.15).ink([0.05, 0.05, 0.07], 0.55).glow(gc, 0.22 * ctx.lit) },
      })
      const perVine = Math.max(3, Math.round(count / nVines))
      for (let v = 0; v < nVines; v++) {
        const seg = ctx.k(28, 12), ang0 = a0 + v / nVines * TAU
        const pts = Array.from({ length: seg + 1 }, (_, i) => {
          const t = i / seg, rad = baseR * mix(1.0, 0.14, t ** 0.85)
          const ang = ang0 + t * TAU * turns
          return [Math.cos(ang) * rad, t * H * 0.95, Math.sin(ang) * rad]
        })
        groundRoots(ctx.fork('sr' + v), m, stock, foot(r0 * 1.15, pts[0]))
        const P = stalk(ctx, m, pts, r0 * 0.9, r0 * 0.34, { f0: 0, f1: 0.44, ph: v / nVines, dark: 0.38, ribs: 4, glow: 0.35, glowCol: gc })
        stringBeads(P, 3, P.length - 3, perVine, { f0: 0.06, f1: 0.42, ph: v / nVines, rCap: H * 0.056, heatA: 0.1 + v * 0.12, heatB: 0.95, shrinkTop: true })
      }
    } else {
      // Helix: braided double-helix climbing liana rising aloft, beaded with touching mini black holes.
      const turns = rng.range(1.5, 2.3), radMax = H * rng.range(0.11, 0.17), seg = ctx.k(34, 16)
      groundRoots(ctx, m, stock, foot(r0 * 1.65))
      const mkStrand = (phaseOff, ampScale) => Array.from({ length: seg + 1 }, (_, i) => {
        const t = i / seg
        const env = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) * 0.72 + 0.28 * (1 - t * 0.55)
        const rad = radMax * ampScale * env * smooth(0, 0.1, t)
        const ang = a0 + phaseOff + t * TAU * turns
        const lean = Math.sin(t * Math.PI) * H * 0.06
        return [Math.cos(ang) * rad + Math.cos(a0) * lean, t * H * 0.94, Math.sin(ang) * rad + Math.sin(a0) * lean]
      })
      const P1 = stalk(ctx, m, mkStrand(0, 1.0), r0 * 1.08, r0 * 0.38, { f0: 0, f1: 0.46, ph: 0.2, dark: 0.36, ribs: 5, glow: 0.35, glowCol: gc })
      const P2 = stalk(ctx, m, mkStrand(Math.PI, 0.88), r0 * 0.82, r0 * 0.3, { f0: 0, f1: 0.46, ph: 0.2, dark: 0.44, ribs: 4, glow: 0.45, glowCol: gc })
      // Small dark climbing leaves along the companion strand.
      for (let k = 0; k < ctx.count(5); k++) {
        const idx = clamp(Math.round(mix(0.16, 0.86, k / 5) * (P2.length - 1)), 2, P2.length - 2)
        const p = P2[idx], out = norm([p[0], 0.45, p[2]])
        m.bind(mix(0, 0.46, idx / (P2.length - 1)), 0.2)
        canopyLeaf(ctx.fork('hl' + k), m, frame(mad(p, out, r0 * 0.35), out), H * rng.range(0.08, 0.12), { width: 0.42, dark: 0.44, glowCol: gc, phase: k * 0.2 })
      }
      stringBeads(P1, 3, P1.length - 3, count, { f0: 0.06, f1: 0.44, ph: 0.2, shrinkTop: true })
    }
    m.at()
  },
})

// =================================================================================================
// 4. TIDALCAGES — ribbed living armillary cages enclosing black holes so the ribs lens visibly.
// =================================================================================================
defineFamily({
  id: 'tidalcage', poster: 404, name: 'Tidalcages', habitat: 'between',
  echo: 'a living armillary cage of veined ribs cradling an event horizon',
  about: 'Open architectural cages of twisted dark luminous-veined meridian ribs enclosing suspended miniature black holes; background ribs bend dramatically round each horizon into glowing Einstein arcs.',
  height: [1.1, 4.6], skins: { plain: 3, banded: 2, marbled: 2 }, roots: { web: 3, buttress: 2, loops: 1 },
  nouns: ['cage', 'armillary', 'reliquary', 'astrolabe', 'lantern', 'sphere'],
  genes: {
    girth: [0.016, 0.032], arms: [5, 9], holeCount: [1, 4], holeSize: [0.8, 1.35],
    discHeat: [0.1, 0.95], discSpin: [-1.8, 1.8], discTilt: [-0.95, 0.95],
    run: [0.65, 1], ring: [0.5, 0.95], signal: [-1.0, 0.8], train: [2.2, 5], sharp: [0.45, 0.85],
    breath: [0, 0.2], beat: [0, 0.18], restless: [0.14, 0.5], wave: [0.15, 0.48], tempo: [0.15, 0.4],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H, lit } = ctx
    const plan = ctx.once('plan', r => r.weighted({ armillary: 3.1, totem: 2.5, lantern_ring: 2.4, chalice_crown: 2.2 }))
    const r0 = clamp(H * g.girth, H * 0.012, H * 0.042)
    const sz = clamp(g.holeSize ?? 1, 0.6, 1.55)
    const nRibs = clamp(Math.round(g.arms ?? 7), 5, 9)
    const heatBase = clamp(g.discHeat ?? 0.58)
    const spinBase = Math.abs(g.discSpin ?? 1) < 0.15 ? 0.9 : g.discSpin
    const tilt = clamp(g.discTilt ?? 0.42, -1.0, 1.0)
    const baseTint = ctx.once('ctint', r => r.chance(0.4) ? r.pick(HOLE_TINTS.slice(1)) : [1, 1, 1])
    const a0 = rng.range(0, TAU)

    /**
     * Build one open ribbed botanical cage around C (all vertices share ONE pivot B so ribs,
     * polar crowns, struts and the suspended black hole move rigidly together with 0% tear).
     */
    const buildCage = (subCtx, B, C, dir, rHole, {
      ribs = nRibs, heat = heatBase, spin = spinBase, tint = baseTint, flex = 0.3, phase = 0.2,
      pivB = B, pivAxis = dir, totalSpan = null, openTop = false, cageScale = 2.35,
    } = {}) => {
      const cF = frame(C, dir)
      const cageR = rHole * cageScale
      const botP = mad(C, dir, -cageR), topP = mad(C, dir, cageR)
      const gc = heatColor(heat, tint)
      const darkCol = pal.stemAt(0.1).map(c => 0.02 + c * 0.22)
      const midCol = pal.stemAt(0.32).map(c => 0.03 + c * 0.36)
      const span = totalSpan ?? Math.max(dist(topP, pivB) + rHole, cageR * 2.4)
      const armPhase = subCtx.rng.next(), swing = 0.015 * rHole
      const setAt = p => {
        const al = clamp(dist(p, pivB) / span, 0, 1)
        m.anchor(pivB, pivAxis).bind(flex, phase).flex(swing, al, armPhase)
      }

      // Connect pivot B to bottom pole botP if separated.
      if (dist(B, botP) > H * 0.005) {
        const t0 = m.solid.length
        const nPts = even(curve([B, lerp(B, botP, 0.5), botP], ctx.k(6, 4)), ctx.k(6, 4))
        tube(m, nPts, {
          keepRoot: true, sides: ctx.sides(7), cap: 'round',
          radius: t => Math.max(H * 0.003, rHole * 0.22) * Math.sqrt(smooth(0, 0.22, t)),
          paint: (t, a, p) => { setAt(p); m.skin(0.24, 0.68, 0.22).ink(darkCol, 0.55 + 0.3 * t).glow(gc, 0.25 * lit) },
        })
        seal(m, t0)
      }

      // Meridian ribs arching cleanly outside the horizon (radius ~2.35 r) so rear ribs bend into Einstein arcs!
      const ribTwist = (spin < 0 ? -1 : 1) * subCtx.rng.range(0.38, 0.72)
      const ribR = Math.max(H * 0.0026, rHole * 0.072)
      const segs = ctx.k(16, 8)
      for (let i = 0; i < ribs; i++) {
        const ang0 = a0 + i / ribs * TAU
        const maxT = openTop ? 0.86 : 1.0
        const pts = Array.from({ length: segs + 1 }, (_, k) => {
          const t = (k / segs) * maxT
          const phi = mix(-Math.PI * 0.5, Math.PI * 0.5, t)
          const rad = Math.cos(phi) * cageR * (1 + 0.05 * Math.sin(t * Math.PI))
          const y = Math.sin(phi) * cageR
          const ang = ang0 + ribTwist * Math.sin(t * Math.PI * 0.5)
          const p = add(C, add(add(mul(cF.x, Math.cos(ang) * rad), mul(cF.z, Math.sin(ang) * rad)), mul(cF.y, y)))
          return openTop && k === segs ? add(p, mul(sub(C, p), 0.14)) : p
        })
        const t0 = m.solid.length
        tube(m, pts, {
          keepRoot: true, sides: ctx.sides(5), cap: 'round',
          radius: t => ribR * Math.sqrt(smooth(0, 0.14, t)) * (openTop ? mix(1.1, 0.32, t) : mix(1.1, 0.82, Math.abs(t - 0.5) * 2)),
          paint: (t, ang, p) => {
            setAt(p)
            // Bright inner ridge facing the black hole so background ribs blaze vividly when gravitationally lensed!
            const innerFace = smooth(0.2, 1, -Math.cos(ang))
            const band = Math.sin(t * Math.PI)
            m.skin(0.24, 0.78, 0.34).ink(lerp(darkCol, midCol, band * 0.6), 0.55 + 0.4 * band)
              .glow(gc, (0.28 + 0.72 * innerFace * band) * (0.65 + 0.35 * lit))
          },
        })
        seal(m, t0)
      }

      // Tilted equatorial armillary ring weaving through the outer meridian ribs.
      const eqAxis = norm(add(mul(dir, Math.cos(tilt * 0.85)), mul(cF.x, Math.sin(tilt * 0.85))))
      const eqF = frame(C, eqAxis)
      const eqSegs = ctx.k(26, 14)
      const eqPts = Array.from({ length: eqSegs }, (_, i) => {
        const a = i / eqSegs * TAU
        return add(C, add(mul(eqF.x, Math.cos(a) * cageR * 1.01), mul(eqF.z, Math.sin(a) * cageR * 1.01)))
      })
      m.at()
      closedTube(m, eqPts, {
        keepRoot: true, sides: ctx.sides(5), flat: 0.6, radius: () => ribR * 0.88,
        paint: (t, ang, p) => {
          setAt(p)
          m.skin(0.22, 0.85, 0.38).ink(darkCol, 0.65).glow(gc, (0.42 + 0.45 * smooth(0.2, 1, -Math.cos(ang))) * lit)
        },
      })

      // Suspend the singularity organ inside the cage using the exact same pivot pivB (pedicel starts at botP).
      const discAxis = tiltedAxis(a0 + 0.55, 0.52 + Math.abs(tilt) * 0.48)
      m.bind(flex, phase)
      singularityOrgan(subCtx.fork('inner'), m, frame(botP, dir), rHole / 0.34, {
        style: 'cage', r: rHole, base: botP, pivot: pivB, pivAxis, span,
        cup: mad(botP, dir, rHole * 0.34), center: C, dir, axis: discAxis,
        neckLen: rHole * 0.34, neckR: ribR * 1.35,
        heat, spin, tint, discOut: subCtx.rng.range(3.1, 3.8), claws: 3, petals: ctx.count(6), debris: ctx.count(3),
        flex, phase, armPhase, swing,
      })
      return { topP, botP, cageR }
    }

    const gc = heatColor(heatBase, baseTint)

    if (plan === 'totem') {
      // 2-3 stacked open ribbed cages sharing one pedestal pivot so adjacent poles never slip or separate.
      const tiers = clamp(Math.round(g.holeCount ?? 3), 2, 3)
      const pedH = H * 0.2
      const B0 = [0, pedH, 0]
      groundRoots(ctx, m, stock, foot(r0 * 1.75))
      stalk(ctx, m, curve([[0, 0, 0], [0, pedH * 0.5, 0], B0], ctx.k(10, 5)), r0 * 1.35, r0 * 0.85, { f0: 0, f1: 0.14, ph: 0.2, dark: 0.38, glow: 0.3, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(4, 6), H * 0.18, H * 0.024, { ph0: 0.1, dark: 0.42, glowCol: gc })

      const avail = H * 0.76
      const weights = Array.from({ length: tiers }, (_, i) => mix(1.18, 0.78, i / Math.max(1, tiers - 1)))
      const sumW = weights.reduce((a, b) => a + b, 0)
      let prevTop = B0
      for (let i = 0; i < tiers; i++) {
        const diam = avail * (weights[i] / sumW)
        const rHole = clamp((diam * 0.5) / 2.28 * mix(0.86, 1.04, clamp((sz - 0.6) / 0.9)), H * 0.042, H * 0.115)
        const cageR = diam * 0.49
        const C = add(prevTop, [Math.sin(i * 1.7 + a0) * H * 0.014, cageR, Math.cos(i * 1.7 + a0) * H * 0.014])
        const hT = clamp(mix(0.14, 0.94, i / Math.max(1, tiers - 1)))
        const tT = rng.chance(0.45) ? HOLE_TINTS[1 + ((i * 2) % (HOLE_TINTS.length - 1))] : baseTint
        const built = buildCage(ctx.fork('tt' + i), prevTop, C, UP, rHole, {
          ribs: Math.max(5, nRibs - i), heat: hT, spin: spinBase * (i % 2 === 0 ? 1 : -1), tint: tT,
          flex: 0.14, phase: 0.2, pivB: B0, pivAxis: UP, totalSpan: H * 0.9, cageScale: cageR / rHole,
        })
        prevTop = built.topP
      }
    } else if (plan === 'lantern_ring') {
      // Broad root crown sending 3-4 graceful stalks outward, each crowned by a miniature luminous ribbed cage.
      const nStalks = clamp(Math.round(g.holeCount ?? 3), 3, 4)
      groundRoots(ctx, m, stock, foot(r0 * 1.85))
      const hub = [0, H * 0.16, 0]
      stalk(ctx, m, curve([[0, 0, 0], [0, H * 0.08, 0], hub], ctx.k(8, 4)), r0 * 1.4, r0 * 1.05, { f0: 0, f1: 0.1, ph: 0.1, dark: 0.38, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(5, 7), H * 0.2, H * 0.024, { ph0: 0.1, dark: 0.42, glowCol: gc })
      for (let i = 0; i < nStalks; i++) {
        const a = a0 + i / nStalks * TAU + rng.range(-0.18, 0.18), out = [Math.cos(a), 0, Math.sin(a)]
        const reach = H * rng.range(0.24, 0.36), topY = H * mix(0.58, 0.84, i / Math.max(1, nStalks - 1))
        const rHole = clamp(H * 0.072 * sz * rng.range(0.85, 1.1), H * 0.044, H * 0.1)
        const dir = norm([out[0] * 0.16, 1, out[2] * 0.16])
        const B = [out[0] * reach, Math.max(hub[1] + H * 0.14, topY - rHole * 2.25), out[2] * reach]
        const C = mad(B, dir, rHole * 2.25)
        const pts = curve([hub, [out[0] * reach * 0.65, mix(hub[1], B[1], 0.5), out[2] * reach * 0.65], mad(B, dir, -rHole * 0.4), B], ctx.k(16, 8))
        const flex = 0.26 + i * 0.04, ph = i / nStalks
        stalk(ctx, m, pts, r0 * 0.78, r0 * 0.34, { f0: 0.1, f1: flex, ph, dark: 0.4, flare: 0.1, inside: r0 * 0.9, glow: 0.35, glowCol: gc })
        const tint = HOLE_TINTS[1 + ((i * 2) % (HOLE_TINTS.length - 1))]
        buildCage(ctx.fork('lr' + i), B, C, dir, rHole, {
          ribs: Math.max(5, nRibs - 1), heat: clamp(mix(0.2, 0.92, i / Math.max(1, nStalks - 1))),
          spin: spinBase * (i % 2 === 0 ? 1 : -1), tint, flex, phase: ph, cageScale: 2.25,
        })
      }
    } else if (plan === 'chalice_crown') {
      // Wide flaring open basket of inward-curling veined ribs cradling a large central well.
      const rHole = clamp(H * 0.13 * sz, H * 0.08, H * 0.185)
      const C = [0, Math.max(rHole * 2.48 + H * 0.18, H * 0.64), 0]
      const B = mad(C, UP, -rHole * 2.48)
      groundRoots(ctx, m, stock, foot(r0 * 1.75))
      stalk(ctx, m, curve([[0, 0, 0], [0, B[1] * 0.5, 0], B], ctx.k(14, 7)), r0 * 1.32, r0 * 0.72, { f0: 0, f1: 0.22, ph: 0.2, dark: 0.36, glow: 0.34, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(5, 8), H * 0.24, H * 0.026, { ph0: 0.15, dark: 0.42, glowCol: gc })
      buildCage(ctx.fork('ch'), B, C, UP, rHole, {
        ribs: Math.max(6, nRibs), heat: heatBase, spin: spinBase, tint: baseTint,
        flex: 0.22, phase: 0.2, openTop: true, cageScale: 2.48,
      })
    } else {
      // Armillary: grand fluted pedestal stalk + iconic globular twisted ribbed observatory around one big hole.
      const rHole = clamp(H * 0.132 * sz, H * 0.08, H * 0.19)
      const lean = [Math.cos(a0) * H * 0.06, 0, Math.sin(a0) * H * 0.06]
      const dir = norm([Math.cos(a0) * 0.14, 1, Math.sin(a0) * 0.14])
      const C = [lean[0], Math.max(rHole * 2.38 + H * 0.2, H * 0.66), lean[2]]
      const B = mad(C, dir, -rHole * 2.38)
      groundRoots(ctx, m, stock, foot(r0 * 1.7))
      const pts = curve([[0, 0, 0], [-lean[0] * 0.5, B[1] * 0.42, -lean[2] * 0.5], mad(B, dir, -rHole * 0.45), B], ctx.k(20, 9))
      stalk(ctx, m, pts, r0 * 1.28, r0 * 0.56, { f0: 0, f1: 0.28, ph: 0.2, dark: 0.36, glow: 0.36, glowCol: gc })
      basalStraps(ctx, m, [0, 0, 0], rng.int(5, 7), H * 0.22, H * 0.026, { ph0: 0.1, dark: 0.42, glowCol: gc })
      buildCage(ctx.fork('arm'), B, C, dir, rHole, {
        ribs: nRibs, heat: heatBase, spin: spinBase, tint: baseTint,
        flex: 0.28, phase: 0.2, cageScale: 2.38,
      })
    }
    m.at()
  },
})
