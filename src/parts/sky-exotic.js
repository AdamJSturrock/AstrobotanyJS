// 18 exotic alien flora builders:
// - Floating / flying sky flora (zeppelincanopy, thermalsail, gyrotower, petaljelly, maglevshard, sporenebuloid)
// - Harmonic / octave / exoplanet resonant-chain flora (chordbloom, octaveharp, orbitring, resonancetree) — @syntonate
// - Cell-division / mitosis flora (mitosispod, cytospire) — @MasanoriYoshii
// - Microbial / petri-dish / vacuole flora (amoebabloom, diatomwheel, vacuolepad) — @yibaili530
// - Liquid-glass & liquid-chrome / obsidian shattered-shell flora (splashbloom, chromebloom, shatterfern) — @TormanJeremy & @pxlpshr
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from './roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Exoplanet orbital resonant-chain integer ratios from Orbital Chords Plate 21 (@syntonate). */
export const RESONANCE_CHAINS = {
  jupiter:    { name: 'Jupiter',    ratios: [1, 2, 4] },
  kepler60:   { name: 'Kepler-60',  ratios: [3, 4, 5] },
  kepler223:  { name: 'Kepler-223', ratios: [3, 4, 6, 8] },
  kepler80:   { name: 'Kepler-80',  ratios: [2, 3, 4, 6, 9] },
  toi178:     { name: 'TOI-178',    ratios: [3, 4, 6, 9, 18] },
  trappist1:  { name: 'TRAPPIST-1', ratios: [2, 3, 4, 6, 9] },
}
const CHAIN_KEYS = Object.keys(RESONANCE_CHAINS)

/** Compact sculpted basal pedestal + root claws (replaces ubiquitous glowing ROOTS.web). */
function softRoot(ctx, m, H, r = H * 0.12) {
  const { pal } = ctx, rr = ctx.fork('roots').rng, from = m.n
  const footR = clamp(r * 0.72, H * 0.03, H * 0.18)
  m.at().bind(0, 0).flex(0).glow()
  turned(m, [0, 0, 0], UP, footR, [[0, 0], [1.04, 0.08], [0.88, 0.26], [0.46, 0.38], [0, 0.4]], {
    sides: ctx.sides(9),
    paint: v => m.skin(0.25, 0.45).ink(pal.stemAt(0.14 + v * 0.25), 0.46 + 0.34 * v).glow(),
  })
  const n = rr.int(4, 7)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr.range(-0.2, 0.2), reach = footR * rr.range(1.4, 2.2)
    const pts = [
      [Math.cos(a) * footR * 0.55, footR * 0.2, Math.sin(a) * footR * 0.55],
      [Math.cos(a + 0.1) * reach * 0.62, footR * 0.07, Math.sin(a + 0.1) * reach * 0.62],
      [Math.cos(a) * reach, 0.004, Math.sin(a) * reach],
    ]
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'point',
      radius: t => footR * mix(0.24, 0.04, t),
      paint: t => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.24, 0.42).ink(pal.stemAt(0.12 + t * 0.22), 0.45 + 0.3 * (1 - t)).glow(),
    })
  }
  m.markRoot(from, [0, 0, 0])
  m.at()
}

// ---------------------------------------------------------------------------
// 1. FLOATING / FLYING SKY FLORA
// ---------------------------------------------------------------------------

/** ZEPPELINCANOPY — buoyant ribbed translucent gas-dome lifting a hanging vine garden aloft. */
export function buildZeppelin(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, cY = H * 0.78, R = H * 0.28
  ctx.body = { c: [0, cY, 0], r: H * 0.48 }
  m.at(frame([0, cY, 0], UP), R)
  surface(m, ctx.k(24, 12), ctx.k(14, 8), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const rib = 1 + 0.09 * Math.abs(Math.cos(a * 6)) * sb
    return [Math.cos(a) * sb * rib * 1.12, -Math.cos(b) * 0.85, Math.sin(a) * sb * rib * 1.12]
  }, {
    loop: true, glass: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * 6)) ** 8
      m.flex(H * 0.06, 0.2, 0).skin(0.85, 0.9, 0.28).ink(mixc(pal.discAt(0.3 + v * 0.5), pal.rim, rib * 0.5)).glow(pal.glow, (rib * 0.65 + smooth(0.4, 0, v) * 0.55) * lit)
    },
  })
  // Internal glowing thermal core
  turned(m, [0, -0.35, 0], UP, 0.45, PROFILES.ball, { sides: 8, paint: v => m.skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.65 + v * 0.35) * lit) })
  // Hanging luminous vine garden trailing beneath the gas dome
  m.at()
  const nV = ctx.count(10) + 6
  for (let i = 0; i < nV; i++) {
    const a = i / nV * TAU, r = R * 0.62, L = Math.min(H * rng.range(0.28, 0.48), cY - R * 0.7 - H * 0.08), ph = i * 0.1
    const p0 = [Math.cos(a) * r, cY - R * 0.65, Math.sin(a) * r]
    const pts = [], N = 8
    for (let j = 0; j <= N; j++) {
      const t = j / N
      pts.push([p0[0] + Math.sin(t * 4 + i) * R * 0.12, p0[1] - L * t, p0[2] + Math.cos(t * 3.5 + i) * R * 0.12])
    }
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.014 * (1.2 - t * 0.75), paint: t => m.root(p0, DOWN, false).bind(0.3, ph).flex(L * 0.45, t, ph).skin(0.68, 0.75).ink(pal.threadAt(t)).glow(pal.glow, t * 0.65 * lit) })
    turned(m, pts[N], DOWN, H * 0.032, PROFILES.ball, { sides: 5, paint: () => m.flex(L * 0.45, 1, ph).skin(0.8, 0.95).ink(pal.tip).glow(pal.glow2, 0.85 * lit) })
  }
  m.at()
}

/** THERMALSAIL — soaring translucent manta-wing glider frond with trailing rudder ribbons. */
export function buildThermalsail(ctx, m) {
  const { pal, lit, height: H } = ctx, cY = H * 0.58, W = H * 0.95, L = H * 0.72
  ctx.body = { c: [0, cY, 0], r: H * 0.6 }
  m.at(frame([0, cY, 0], [0, 0, 1]), 1)
  surface(m, ctx.k(18, 10), ctx.k(12, 6), (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    const chord = Math.sin(Math.PI * clamp(1 - ax * 0.88)) ** 0.7
    const sweep = ax * ax * L * 0.48
    const lift = Math.sin(ax * Math.PI) * H * 0.12 - ax * ax * H * 0.08 + Math.sin(v * Math.PI) * H * 0.06 * (1 - ax)
    return [s * W * 0.5, (v - 0.5) * L * chord - sweep, lift]
  }, {
    thin: true, glass: true,
    paint: (u, v) => {
      const ax = Math.abs(u - 0.5) * 2, vein = Math.abs(Math.sin(ax * 22)) ** 10
      m.flex(H * 0.28, ax, 0).skin(0.86, 0.88, 0.32).ink(mixc(pal.discAt(0.25 + v * 0.55), pal.rim, ax * 0.5)).glow(pal.glow, (vein * 0.55 + smooth(0.65, 1, ax) * 0.7) * lit)
    },
  })
  // Twin glowing trailing rudder ribbons
  m.at()
  for (const s of [-1, 1]) {
    const pts = [], N = 10
    for (let i = 0; i <= N; i++) {
      const t = i / N
      pts.push([s * W * 0.14 * (1 - t * 0.3), cY - t * H * 0.25 + Math.sin(t * 5) * H * 0.04, -L * 0.4 - t * H * 0.65])
    }
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.015 * (1.2 - t * 0.85), paint: t => m.root(pts[0], [0, 0, -1], false).bind(0.4, s > 0 ? 0 : 0.5).flex(H * 0.35, t, 0).skin(0.75, 0.9).ink(pal.threadAt(t)).glow(pal.glow2, (0.35 + t * 0.65) * lit) })
  }
  m.at()
}

/** GYROTOWER — counter-rotating double-tier samara rotor plant spinning steadily aloft. */
export function buildGyrotower(ctx, m) {
  const { pal, lit, height: H } = ctx, cY = H * 0.58
  ctx.body = { c: [0, cY, 0], r: H * 0.55 }
  m.at()
  turned(m, [0, cY - H * 0.26, 0], UP, H * 0.085, [[0, 0], [0.55, 0.5], [1, 2.2], [0.85, 4.2], [0.45, 5.8], [0, 6.4]], {
    sides: 8, paint: v => m.skin(0.6, 0.85, 0.2).ink(pal.stemAt(0.3 + v * 0.5)).glow(pal.glow2, smooth(0.4, 0.9, v) * 0.75 * lit),
  })
  for (const [tierY, blades, pitch, rSpan] of [[cY + H * 0.18, 5, 0.35, H * 0.52], [cY - H * 0.08, 4, -0.35, H * 0.42]]) {
    for (let i = 0; i < blades; i++) {
      const a = i / blades * TAU + (pitch > 0 ? 0 : 0.4)
      const dir = norm([Math.cos(a), 0.12 * Math.sign(pitch), Math.sin(a)])
      m.at(frame([0, tierY, 0], dir), 1).bind(0.35, i * 0.1)
      surface(m, 4, 7, (u, v) => {
        const s = (u - 0.5) * 2, w = H * 0.095 * Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.6
        return [s * w, v * rSpan, s * w * pitch + Math.sin(v * Math.PI) * H * 0.04]
      }, { thin: true, paint: (u, v) => m.flex(H * 0.15, v, i * 0.1).skin(0.75, 0.88, 0.24).ink(pal.discAt(0.25 + v * 0.65)).glow(pal.glow, (smooth(0.6, 1, v) * 0.7 + Math.abs(u - 0.5) * 0.4) * lit) })
    }
  }
  m.at()
}

/** PETALJELLY — Beyond the Bloom (@senemsad): translucent glass orchid entangled with luminous jellyfish tendrils. */
export function buildPetaljelly(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, cY = H * 0.62, R = H * 0.32
  ctx.body = { c: [0, cY, 0], r: H * 0.58 }
  // Translucent orchid-bell crown of 6 layered undulating glass petals
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, tier = i % 2, dir = norm([Math.cos(a) * (tier ? 0.85 : 0.55), tier ? 0.52 : 0.82, Math.sin(a) * (tier ? 0.85 : 0.55)])
    m.at(frame([0, cY, 0], dir), 1).bind(0.25, 0)
    surface(m, 6, 9, (u, v) => {
      const s = (u - 0.5) * 2, env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.52
      const wave = Math.sin(u * Math.PI * 3 + v * 6) * R * 0.14 * v
      return [s * R * 0.65 * env, v * R * 1.35, -v * v * R * 0.35 + wave]
    }, {
      thin: true, glass: true,
      paint: (u, v) => {
        const edge = Math.abs(u - 0.5) * 2
        m.flex(R * 0.28, v, i * 0.12).skin(0.92, 0.94, 0.42).ink(mixc(pal.discAt(0.35 + v * 0.5), pal.tip, edge * 0.55)).glow(edge > 0.65 ? pal.glow2 : pal.glow, (0.28 + edge * 0.55 + v * 0.35) * lit)
      },
    })
  }
  // Luminous pearl heart inside the blossom
  m.at().bind(0.25, 0)
  turned(m, [0, cY - R * 0.12, 0], UP, R * 0.24, PROFILES.ball, { sides: 8, paint: v => m.flex(0).skin(0.85, 0.96, 0.3).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * v) * lit) })
  // Swirling glass jellyfish tendrils drifting beneath
  const nT = ctx.count(12) + 8
  for (let i = 0; i < nT; i++) {
    const a = i * GOLDEN, r0 = R * 0.12, L = H * rng.range(0.38, 0.62), ph = i * 0.08
    const pts = [], N = 10
    for (let j = 0; j <= N; j++) {
      const t = j / N, spiral = a + t * 2.4
      pts.push([Math.cos(spiral) * (r0 + t * R * 0.28), cY - R * 0.04 - L * t, Math.sin(spiral) * (r0 + t * R * 0.28)])
    }
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', glass: true, radius: t => H * 0.012 * (1.25 - t * 0.88), paint: t => m.root(pts[0], DOWN, false).bind(0.25, 0).flex(L * 0.38, t, ph).skin(0.92, 0.95, 0.35).ink(pal.threadAt(t)).glow(pal.glow, (0.25 + t * 0.72) * lit) })
  }
  m.at()
}

/** MAGLEVSHARD — levitating crystal halo petals orbiting a glowing suspended core ring. */
export function buildMaglevshard(ctx, m) {
  const { pal, lit, height: H } = ctx, cY = H * 0.58, R = H * 0.34
  ctx.body = { c: [0, cY, 0], r: H * 0.52 }
  // Inner floating torus core ring
  m.at(frame([0, cY, 0], UP), R)
  surface(m, ctx.k(20, 12), 7, (u, v) => {
    const a = u * TAU, b = v * TAU, rr = 0.48 + 0.1 * Math.cos(b)
    return [Math.cos(a) * rr, 0.1 * Math.sin(b), Math.sin(a) * rr]
  }, { loop: true, paint: (u, v) => m.skin(0.45, 0.96, 0.38).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * Math.sin(u * TAU * 4)) * lit) })
  // Orbiting faceted crystal shards linked by fine magnetic energy threads
  const n = ctx.count(8) + 6
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, r = R * 0.92, yOff = Math.sin(i * 2.1) * R * 0.28
    const p = [Math.cos(a) * r, cY + yOff, Math.sin(a) * r], dir = norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35])
    m.at().bind(0.25, i * 0.12)
    tube(m, [[Math.cos(a) * R * 0.48, cY, Math.sin(a) * R * 0.48], p], { sides: 3, cap: 'round', radius: () => H * 0.006, paint: () => m.skin(0.9, 0.95).ink(pal.glow).glow(pal.glow, 0.85 * lit) })
    turned(m, mad(p, dir, -R * 0.35), dir, R * 0.14, [[0, 0], [1, 1.4], [0.85, 3.6], [0, 5.2]], {
      sides: 4, glass: i % 2 === 0, paint: v => m.flex(R * 0.12, v, i * 0.12).skin(0.4, 0.98, 0.42).ink(pal.discAt(0.25 + v * 0.65)).glow(pal.glow, smooth(0.6, 1, v) * 0.85 * lit),
    })
  }
  m.at()
}

/** SPORENEBULOID — buoyant drifting cloud of backlit spore-bladders bridged by silk arcs. */
export function buildSporenebuloid(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, cY = H * 0.56, R = H * 0.38
  ctx.body = { c: [0, cY, 0], r: H * 0.55 }
  const n = ctx.count(10) + 7, nodes = [[0, cY, 0]]
  for (let i = 1; i < n; i++) {
    const a = i * GOLDEN, b = Math.acos(1 - 2 * (i / n)), rr = R * rng.range(0.45, 1.0)
    nodes.push([Math.cos(a) * Math.sin(b) * rr, cY + Math.cos(b) * rr * 0.82, Math.sin(a) * Math.sin(b) * rr])
  }
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i], r = H * (i === 0 ? 0.15 : rng.range(0.055, 0.115))
    m.at().bind(0.25, 0)
    if (i > 0) tube(m, [nodes[0], lerp(nodes[0], p, 0.5), p], { sides: 3, cap: 'round', radius: () => H * 0.008, paint: () => m.flex(0).skin(0.8, 0.9).ink(pal.threadAt(0.5)).glow(pal.glow, 0.55 * lit) })
    turned(m, [p[0], p[1] - r, p[2]], UP, r, PROFILES.ball, { sides: 8, glass: true, paint: v => m.flex(0).skin(0.9, 0.94, 0.25).ink(pal.discAt(0.3 + v * 0.55)).glow(i % 2 ? pal.glow2 : pal.glow, (0.35 + v * 0.6) * lit) })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 2. HARMONIC / OCTAVE / RESONANCE-CHAIN FLORA (@syntonate Orbital Chords)
// ---------------------------------------------------------------------------

/** CHORDBLOOM — epicyclic orbital-resonance rosette whose concentric whorls obey real exoplanet integer ratios. */
export function buildChordbloom(ctx, m) {
  const { pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const chainKey = ctx.once('chain', r => r.pick(CHAIN_KEYS))
  const ratios = RESONANCE_CHAINS[chainKey].ratios
  const stalkH = H * 0.48 * sLen, R = H * 0.42
  softRoot(ctx, m, H, H * 0.1)
  m.at()
  tube(m, [[0, 0, 0], [0, stalkH * 0.5, 0], [0, stalkH, 0]], { sides: 8, keepRoot: true, cap: 'round', radius: t => H * 0.032 * (1.2 - t * 0.45), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.45, 0.72).ink(pal.stemAt(0.25 + t * 0.5)).glow(pal.glow, t * 0.35 * lit) })
  // Concentric epicyclic orbital-chord rosettes (one tier per integer in the resonant chain!)
  const f = frame([0, stalkH, 0], norm([0.15, 0.95, 0.1]))
  for (let ri = 0; ri < ratios.length; ri++) {
    const q = (ri + 1) / ratios.length, k = ratios[ri], ringR = R * mix(0.28, 1.0, q), tierY = ri * H * 0.06
    const N = ctx.k(40, 22), pts = []
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, wave = 1 + 0.16 * Math.cos(a * k)
      pts.push([Math.cos(a) * ringR * wave, tierY + Math.sin(a * k) * H * 0.035, Math.sin(a) * ringR * wave])
    }
    m.at(f, 1).bind(0.2, 0)
    tube(m, pts, { sides: 5, cap: 'none', radius: () => H * mix(0.022, 0.012, q), paint: t => m.flex(0).skin(0.75, 0.92, 0.3).ink(pal.discAt(q)).glow(ri % 2 ? pal.glow2 : pal.glow, (0.45 + 0.55 * Math.abs(Math.cos(t * TAU * k))) * lit) })
    // Phase-locked resonance nodes (planets) + radial spokes connecting back to core
    for (let p = 0; p < Math.min(k, 9); p++) {
      const a = p / Math.min(k, 9) * TAU, nodeP = [Math.cos(a) * ringR * 1.12, tierY, Math.sin(a) * ringR * 1.12]
      tube(m, [[0, tierY * 0.5, 0], nodeP], { sides: 3, cap: 'round', radius: () => H * 0.007, paint: () => m.flex(0).skin(0.6, 0.85).ink(pal.rim).glow(pal.glow, 0.4 * lit) })
      turned(m, nodeP, UP, H * mix(0.036, 0.02, q), PROFILES.ball, { sides: 6, paint: v => m.flex(0).skin(0.85, 0.96).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit) })
    }
  }
  m.at()
}

/** OCTAVEHARP — graceful curved arch strung with glowing overtone harmonic chords (1 : 1/2 : 1/3 : 1/4 : 1/5). */
export function buildOctaveharp(ctx, m) {
  const { pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  softRoot(ctx, m, H, H * 0.14)
  const N = 16, spine = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * Math.PI * 1.18
    spine.push([Math.sin(a) * H * 0.42 - H * 0.14, hTot * (0.04 + 0.92 * Math.sin(t * Math.PI * 0.65)), Math.cos(a) * H * 0.08])
  }
  m.at()
  tube(m, spine, { sides: 8, keepRoot: true, cap: 'round', radius: t => H * 0.045 * (1.25 - t * 0.68), paint: t => { const q = spine[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.2, 0).flex(0).skin(0.45, 0.85, 0.25).ink(pal.stemAt(0.2 + t * 0.55)).glow(pal.glow, 0.22 * lit) } })
  // Harmonic string chords spanning from arch back to soundboard foot
  const strings = 9
  for (let i = 1; i <= strings; i++) {
    const idx = Math.min(N - 1, Math.round(mix(3, N - 1, i / strings)))
    const topP = spine[idx], botP = [mix(-H * 0.12, H * 0.28, i / strings), H * 0.04, 0]
    const ph = (i % 4) / 4 // octave/fourth/fifth phase locking
    m.at()
    tube(m, [botP, lerp(botP, topP, 0.5), topP], { sides: 4, keepRoot: true, cap: 'round', radius: () => H * 0.0085, paint: t => m.root(botP, UP, false).bind(0.15, ph).flex(H * 0.04 * Math.sin(t * Math.PI), t, ph).skin(0.85, 0.95).ink(pal.tip).glow(i % 2 ? pal.glow2 : pal.glow, (0.55 + 0.45 * Math.sin(t * Math.PI * i)) * lit) })
  }
  m.at()
}

/** ORBITRING — floating concentric harmonic gimbal rings with glowing integer-ratio resonance beads. */
export function buildOrbitring(ctx, m) {
  const { pal, lit, height: H } = ctx, cY = H * 0.56, R = H * 0.44
  ctx.body = { c: [0, cY, 0], r: H * 0.55 }
  const chainKey = ctx.once('chain', r => r.pick(CHAIN_KEYS))
  const ratios = RESONANCE_CHAINS[chainKey].ratios.slice(0, 4)
  // Glowing central star-seed
  m.at().bind(0.15, 0)
  turned(m, [0, cY - R * 0.14, 0], UP, R * 0.14, PROFILES.ball, { sides: 8, paint: v => m.flex(0).skin(0.9, 0.98).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit) })
  for (let i = 0; i < ratios.length; i++) {
    const q = (i + 1) / ratios.length, r = R * mix(0.34, 1.0, q), tilt = i * 0.52
    const ax = norm([Math.sin(tilt), Math.cos(tilt), Math.sin(tilt * 1.7) * 0.4])
    const f = frame([0, cY, 0], ax)
    m.at(f, r).bind(0.15, 0)
    surface(m, ctx.k(24, 14), 6, (u, v) => {
      const a = u * TAU, b = v * TAU, rr = 1 + 0.045 * Math.cos(b)
      return [Math.cos(a) * rr, 0.045 * Math.sin(b), Math.sin(a) * rr]
    }, { loop: true, paint: (u, v) => m.flex(0).skin(0.65, 0.95, 0.35).ink(pal.discAt(q)).glow(i % 2 ? pal.glow : pal.glow2, (0.4 + 0.6 * Math.abs(Math.cos(u * TAU * ratios[i]))) * lit) })
    for (let k = 0; k < Math.min(ratios[i], 6); k++) {
      const a = k / Math.min(ratios[i], 6) * TAU
      if (k < 2) tube(m, [[0, 0, 0], [Math.cos(a), 0, Math.sin(a)]], { sides: 3, cap: 'none', radius: () => 0.015, paint: () => m.flex(0).skin(0.7, 0.9).ink(pal.rim).glow(pal.glow, 0.45 * lit) })
      turned(m, [Math.cos(a), 0, Math.sin(a)], UP, 0.1, PROFILES.ball, { sides: 6, paint: () => m.flex(0).skin(0.85, 0.96).ink(pal.tip).glow(pal.glow2, 0.95 * lit) })
    }
  }
  m.at()
}

/** RESONANCETREE — branching octave tree whose tier counts step in musical ratios, hung with glowing chime bells. */
export function buildResonancetree(ctx, m) {
  const { pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  softRoot(ctx, m, H, H * 0.12)
  const tiers = [3, 4, 5, 6]
  m.at()
  tube(m, [[0, 0, 0], [0, hTot * 0.5, 0], [0, hTot * 0.95, 0]], { sides: 8, keepRoot: true, cap: 'round', radius: t => H * 0.042 * (1.25 - t * 0.68), paint: t => m.root([0, hTot * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.4, 0.72).ink(pal.stemAt(0.2 + t * 0.5)).glow(pal.glow, 0.18 * lit) })
  for (let ti = 0; ti < tiers.length; ti++) {
    const q = (ti + 1) / tiers.length, y = hTot * mix(0.32, 0.9, ti / (tiers.length - 1)), n = tiers[ti], L = H * mix(0.44, 0.18, q)
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + ti * 0.5, tip = [Math.cos(a) * L, y + L * 0.18, Math.sin(a) * L]
      const yF = y / hTot * 0.2
      m.at()
      tube(m, [[0, y, 0], lerp([0, y, 0], tip, 0.5), tip], { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.018 * (1.2 - t * 0.6), paint: t => m.root(lerp([0, y, 0], tip, t), UP, false).bind(yF, 0).flex(0).skin(0.5, 0.75).ink(pal.stemAt(0.4 + t * 0.4)).glow() })
      // Hanging harmonic glass chime bell!
      m.at().bind(yF, 0)
      turned(m, tip, DOWN, H * mix(0.068, 0.036, q), [[0, 0], [0.45, 0.3], [0.85, 1.35], [1, 1.75], [0.75, 1.8], [0.25, 0.7], [0, 0.45]], {
        sides: 8, glass: true, paint: v => m.flex(H * 0.04, v, k / n).skin(0.9, 0.96, 0.32).ink(pal.discAt(q)).glow(ti % 2 ? pal.glow2 : pal.glow, (0.4 + v * 0.6) * lit),
      })
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 3. CELL-DIVISION / MITOSIS FLORA (@MasanoriYoshii)
// ---------------------------------------------------------------------------

/** MITOSISPOD — subsurface-scattered cluster of dividing translucent cell spheres pinching apart in rhythm. */
export function buildMitosispod(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, R = H * 0.46, cells = ctx.count(12) + 8
  softRoot(ctx, m, H, H * 0.14)
  m.at()
  tube(m, [[0, 0, 0], [0, H * 0.72, 0]], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.06 * (1.1 - t * 0.5), paint: t => m.root([0, H * 0.72 * t, 0], UP, false).bind(0.12, 0).flex(0).skin(0.75, 0.85).ink(pal.stemAt(0.3 + t * 0.4)).glow(pal.glow, 0.25 * lit) })
  for (let i = 0; i < cells; i++) {
    const a = i * GOLDEN, q = i / cells, r = R * 0.55 * Math.sqrt(q), y = H * mix(0.22, 0.74, 1 - q * 0.65)
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, rad = H * mix(0.22, 0.1, q) * rng.range(0.85, 1.15)
    const pinch = i % 2 === 0 ? 0.45 : 0.2
    const dir = norm([Math.cos(a + 0.5), 0.75, Math.sin(a + 0.5)])
    // Inner contrasting dark-rimmed nucleus with crisp glowing core
    m.at(frame([cx, y, cz], dir), rad).bind(0.12, 0)
    turned(m, [0, -0.35, 0], UP, 0.38, PROFILES.ball, { sides: 7, paint: v => m.flex(0).skin(0.7, 0.92).ink(mixc(pal.throat, pal.tip, v * 0.7)).glow(pal.glow2, (0.35 + v * 0.55) * lit) })
    // Dividing translucent cell membrane with cytokinetic cleavage pinch — dark-edged so inner nuclei stay legible!
    surface(m, ctx.k(16, 10), ctx.k(12, 6), (u, v) => {
      const ang = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const waist = 1 - pinch * Math.exp(-(((v - 0.5) * 4.5) ** 2))
      return [Math.cos(ang) * sb * waist, -Math.cos(b) * (1 + pinch * 0.55), Math.sin(ang) * sb * waist]
    }, {
      loop: true, glass: true,
      paint: (u, v, wp) => {
        const furrow = Math.exp(-(((v - 0.5) * 5) ** 2))
        m.flex(0).skin(0.88, 0.9, 0.22).ink(ctx.mark(mixc(pal.discAt(0.28 + q * 0.42), pal.rim, furrow * 0.45), wp, v), 0.65 + 0.35 * v).glow(pal.glow, furrow * 0.55 * lit)
      },
    })
  }
  m.at()
}

/** CYTOSPIRE — rising twin-cell mitosis tower with glowing cytokinetic bridges. */
export function buildCytospire(ctx, m) {
  const { pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen, steps = 7
  softRoot(ctx, m, H, H * 0.12)
  m.at()
  tube(m, [[0, 0, 0], [0, hTot * 0.9, 0]], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.04 * (1.2 - t * 0.5), paint: t => m.root([0, hTot * 0.9 * t, 0], UP, false).bind(t * 0.25, 0).flex(0).skin(0.7, 0.85).ink(pal.stemAt(0.3 + t * 0.4)).glow(pal.glow, 0.25 * lit) })
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1), y = hTot * mix(0.12, 0.92, t), r = H * mix(0.18, 0.075, t), a = i * GOLDEN
    const sep = r * 0.82
    for (const s of [-1, 1]) {
      const cx = Math.cos(a) * sep * s, cz = Math.sin(a) * sep * s
      m.at().bind(t * 0.25, 0)
      turned(m, [cx, y - r, cz], UP, r, PROFILES.ball, { sides: 10, glass: true, paint: v => m.flex(0).skin(0.86, 0.9, 0.24).ink(pal.discAt(0.22 + t * 0.55), 0.65 + 0.35 * v).glow(pal.glow, smooth(0.7, 1, v) * 0.35 * lit) })
      turned(m, [cx, y - r * 0.4, cz], UP, r * 0.42, PROFILES.ball, { sides: 7, paint: v => m.flex(0).skin(0.65, 0.92).ink(mixc(pal.throat, pal.tip, v * 0.7)).glow(pal.glow2, (0.35 + v * 0.55) * lit) })
    }
    // Glowing cytokinetic bridge joining the dividing pair
    m.at().bind(t * 0.25, 0)
    tube(m, [[-Math.cos(a) * sep, y, -Math.sin(a) * sep], [Math.cos(a) * sep, y, Math.sin(a) * sep]], { sides: 6, cap: 'round', radius: u => r * (0.48 - 0.24 * Math.sin(u * Math.PI)), paint: u => m.flex(0).skin(0.85, 0.9).ink(pal.tip).glow(pal.glow2, (0.5 + 0.45 * Math.sin(u * Math.PI)) * lit) })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 4. MICROBIAL / PETRI-DISH / VACUOLE FLORA (@yibaili530)
// ---------------------------------------------------------------------------

/** AMOEBABLOOM — clear glass-membrane amoeba enclosing glowing fibrous striations & refractive vacuoles. */
export function buildAmoebabloom(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, R = H * 0.68
  // Outer translucent rippled amoeba membrane seated on the ground
  m.at(frame([0, R * 0.4, 0], UP), R).bind(0.08, 0)
  surface(m, ctx.k(24, 14), ctx.k(12, 6), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const lobe = 1 + 0.22 * Math.sin(a * 3 + 0.6) + 0.12 * Math.cos(a * 5 - 1.1)
    return [Math.cos(a) * sb * lobe, -Math.cos(b) * 0.42, Math.sin(a) * sb * lobe]
  }, {
    loop: true, glass: true,
    paint: (u, v, wp) => {
      const stri = Math.abs(Math.sin(u * TAU * 12 + v * 8)) ** 4
      m.flex(0).skin(0.88, 0.94, 0.3).ink(ctx.mark(mixc(pal.discAt(0.28 + v * 0.38), pal.rim, stri * 0.4), wp, v), 0.62 + 0.38 * v).glow(pal.glow, stri * 0.38 * lit)
    },
  })
  // Internal contrasting dark-edged organelles + anchored refractive vacuole orbs!
  m.at().bind(0.08, 0)
  for (let i = 0; i < 8; i++) {
    const a = i * GOLDEN, r = R * rng.range(0.14, 0.56), vr = R * rng.range(0.09, 0.18)
    const p = [Math.cos(a) * r, R * 0.16, Math.sin(a) * r]
    turned(m, [p[0], 0, p[2]], UP, vr, PROFILES.ball, { sides: 8, glass: i % 2 === 0, paint: v => m.flex(0).skin(0.75, 0.96, 0.32).ink(i % 2 ? pal.throat : pal.tip, 0.6 + 0.4 * v).glow(i % 2 ? pal.glow2 : pal.glow, smooth(0.4, 1, v) * 0.65 * lit) })
  }
  m.at()
}

/** DIATOMWHEEL — radial glassy silica diatom disc etched with symmetry ribs & glowing organelle droplets. */
export function buildDiatomwheel(ctx, m) {
  const { pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stalkH = H * 0.42 * sLen, R = H * 0.46
  softRoot(ctx, m, H, H * 0.1)
  m.at()
  tube(m, [[0, 0, 0], [0, stalkH, 0]], { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.025 * (1.2 - t * 0.4), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.85, 0.94).ink(pal.rim).glow(pal.glow, 0.25 * lit) })
  m.at(frame([0, stalkH + R * 0.45, 0], norm([0.15, 0.35, 0.92])), R).bind(0.25, 0)
  surface(m, ctx.k(28, 16), ctx.k(10, 6), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const flute = 1 + 0.08 * Math.cos(a * 16) * sb
    return [Math.cos(a) * sb * flute, -Math.cos(b) * 0.22, Math.sin(a) * sb * flute]
  }, {
    loop: true, glass: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * 16)) ** 6
      m.flex(H * 0.06, 1, 0).skin(0.94, 0.98, 0.45).ink(mixc(pal.discAt(0.4), pal.tip, rib * 0.7)).glow(pal.glow, (rib * 0.75 + smooth(0.75, 1, Math.sin(v * Math.PI)) * 0.4) * lit)
    },
  })
  // Internal golden diatom organelles
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU
    turned(m, [Math.cos(a) * 0.52, -0.08, Math.sin(a) * 0.52], UP, 0.11, PROFILES.ball, { sides: 6, paint: () => m.skin(0.88, 0.95).ink(pal.tip).glow(pal.glow2, 0.92 * lit) })
  }
  m.at()
}

/** VACUOLEPAD — clear meniscus-rimmed petri pad cradling luminous vacuoles and microbe spheres. */
export function buildVacuolepad(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, R = H * 0.75
  m.at(frame([0, 0, 0], UP), R).bind(0.05, 0)
  turned(m, [0, 0, 0], UP, 1, [[0, 0], [0.95, 0.02], [1, 0.26], [0.92, 0.28], [0.88, 0.08], [0, 0.06]], {
    sides: ctx.sides(20), glass: true, paint: v => m.flex(0).skin(0.92, 0.96, 0.35).ink(pal.rim).glow(pal.glow, smooth(0.45, 0.85, v) * 0.65 * lit),
  })
  const n = ctx.count(12) + 8
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = 0.76 * Math.sqrt((i + 0.5) / n), vr = mix(0.2, 0.06, r) * rng.range(0.8, 1.2)
    turned(m, [Math.cos(a) * r, 0.04, Math.sin(a) * r], UP, vr, PROFILES.ball, { sides: 7, glass: i % 3 !== 0, paint: v => m.flex(0).skin(0.9, 0.96, 0.32).ink(pal.discAt(0.3 + r * 0.6)).glow(i % 2 ? pal.glow2 : pal.glow, (0.45 + v * 0.55) * lit) })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 5. LIQUID-GLASS & LIQUID-CHROME / OBSIDIAN SHATTERED-SHELL FLORA (@TormanJeremy & @pxlpshr)
// ---------------------------------------------------------------------------

/** SPLASHBLOOM — @TormanJeremy: sculptural iridescent liquid-glass organic splash ribbons & suspended droplets. */
export function buildSplashbloom(ctx, m) {
  const { rng, pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), ribbons = ctx.count(7) + 5
  softRoot(ctx, m, H, H * 0.12)
  for (let i = 0; i < ribbons; i++) {
    const a = i / ribbons * TAU + rng.range(-0.18, 0.18), L = H * sLen * rng.range(0.65, 1.08), ph = i * 0.13
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
    const N = ctx.k(14, 8), pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N, curl = Math.sin(t * Math.PI * 1.4) * L * 0.36
      pts.push([out[0] * curl + side[0] * Math.sin(t * 5 + i) * L * 0.14, L * (t * 0.92 - 0.14 * t * t * t), out[2] * curl + side[2] * Math.sin(t * 5 + i) * L * 0.14])
    }
    const at = v => pts[Math.min(N, Math.round(clamp(v) * N))]
    m.at()
    surface(m, 5, N, (u, v) => {
      const p = at(v), s = (u - 0.5) * 2, w = H * 0.14 * Math.sin(Math.PI * clamp(v * 0.94 + 0.03)) ** 0.55
      const twist = v * TAU * 0.65, sx = Math.cos(twist), sy = Math.sin(twist)
      return add(p, add(mul(side, s * w * sx), mul(out, s * w * sy * 0.6)))
    }, {
      thin: true, glass: true,
      paint: (u, v, p) => {
        const edge = Math.abs(u - 0.5) * 2
        m.root(p, UP, false).bind(v * 0.45, ph).flex(L * 0.22, v, ph).skin(0.92, 0.98, 0.58).ink(mixc(pal.discAt(0.25 + v * 0.6), pal.tip, edge * 0.5)).glow(pal.glow, (edge * 0.45 + smooth(0.7, 1, v) * 0.55) * lit)
      },
    })
    // Translucent liquid-glass droplet poised at the ribbon tip
    m.at().bind(0.45, ph)
    turned(m, pts[N], UP, H * 0.042, PROFILES.ball, { sides: 7, glass: true, paint: v => m.flex(L * 0.22, 1, ph).skin(0.94, 0.99, 0.62).ink(pal.tip).glow(pal.glow2, (0.55 + v * 0.45) * lit) })
  }
  m.at()
}

/** CHROMEBLOOM — @pxlpshr: exploded obsidian & liquid-chrome curved shards tangled with dark filaments & crimson crevice glow. */
export function buildChromebloom(ctx, m) {
  const { rng, pal, lit, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const cY = H * 0.52 * sLen, R = H * 0.42
  softRoot(ctx, m, H, H * 0.12)
  // Dark obsidian core stalk glowing crimson inside its fissures
  m.at()
  tube(m, [[0, 0, 0], [0, cY * 0.55, 0], [0, cY, 0]], { sides: 7, keepRoot: true, cap: 'round', radius: t => H * 0.055 * (1.2 - t * 0.4), paint: t => m.root([0, cY * t, 0], UP, false).bind(t * 0.15, 0).flex(0).skin(0.18, 0.98, 0.45).ink([0.04, 0.04, 0.06]).glow(pal.glow2, smooth(0.55, 1, t) * 0.85 * lit) })
  // Sweeping exploded liquid-chrome & glossy obsidian curved shell shards!
  const shards = ctx.count(10) + 7
  for (let i = 0; i < shards; i++) {
    const a = i * GOLDEN, isChrome = i % 2 === 0, tilt = mix(0.32, 1.38, i / shards)
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const L = R * rng.range(0.75, 1.38), W = R * rng.range(0.24, 0.46)
    m.at(frame([0, cY, 0], dir), 1).bind(0.25, i * 0.11)
    surface(m, 5, 8, (u, v) => {
      const s = (u - 0.5) * 2, env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.48
      const arch = Math.sin(v * Math.PI) * W * 0.45
      return [s * W * env, v * L, -s * s * W * 0.35 + arch]
    }, {
      thin: true,
      paint: (u, v) => {
        const edge = Math.abs(u - 0.5) * 2
        const col = isChrome ? [0.78, 0.84, 0.92] : [0.05, 0.05, 0.08]
        m.flex(R * 0.18, v, i * 0.11).skin(isChrome ? 0.12 : 0.18, 0.99, isChrome ? 0.65 : 0.25).ink(col, 0.5 + 0.5 * v).glow(pal.glow2, (smooth(0.18, 0, v) * 0.95 + smooth(0.82, 1, edge) * 0.35) * lit)
      },
    })
  }
  // Swirling cybernetic filaments wrapping the core
  for (let k = 0; k < 8; k++) {
    const a0 = k / 8 * TAU, pts = [], N = 12
    for (let j = 0; j <= N; j++) {
      const t = j / N, a = a0 + t * TAU * 0.85, rr = R * mix(0.22, 0.88, t)
      pts.push([Math.cos(a) * rr, cY + Math.sin(t * Math.PI * 2 + k) * R * 0.42, Math.sin(a) * rr])
    }
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.01 * (1.2 - t * 0.8), paint: t => m.root([0, cY, 0], UP, false).bind(0.35, k * 0.12).flex(R * 0.28, t, k * 0.12).skin(0.2, 0.98, 0.5).ink([0.12, 0.14, 0.18]).glow(pal.glow2, smooth(0.7, 1, t) * 0.8 * lit) })
  }
  m.at()
}

/** SHATTERFERN — @pxlpshr: floating kinetic halo of razor dark-glass & silver-chrome curved arcs around a crimson heart. */
export function buildShatterfern(ctx, m) {
  const { rng, pal, lit, height: H } = ctx, cY = H * 0.58, R = H * 0.44
  ctx.body = { c: [0, cY, 0], r: H * 0.58 }
  // Ember-crimson glowing inner heart orb
  m.at().bind(0.15, 0)
  turned(m, [0, cY - R * 0.18, 0], UP, R * 0.18, PROFILES.ball, { sides: 8, paint: v => m.skin(0.75, 0.96).ink(pal.glow2).glow(pal.glow2, (0.75 + 0.25 * v) * lit) })
  const n = ctx.count(12) + 8
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, isChrome = i % 3 !== 0, b = mix(-0.75, 0.95, i / n)
    const dir = norm([Math.cos(a), b, Math.sin(a)])
    const L = R * rng.range(0.68, 1.25), W = R * rng.range(0.14, 0.28)
    m.at(frame([0, cY, 0], dir), 1).bind(0.3, i * 0.09)
    surface(m, 4, 7, (u, v) => {
      const s = (u - 0.5) * 2, env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** 0.5
      return [s * W * env, v * L, Math.sin(v * Math.PI) * W * 0.65 - s * s * W * 0.2]
    }, {
      thin: true, glass: !isChrome,
      paint: (u, v) => {
        const col = isChrome ? [0.82, 0.88, 0.96] : [0.06, 0.07, 0.1]
        m.flex(R * 0.22, v, i * 0.09).skin(isChrome ? 0.1 : 0.72, 0.99, isChrome ? 0.72 : 0.4).ink(col, 0.55 + 0.45 * v).glow(pal.glow2, (smooth(0.22, 0, v) * 0.95 + smooth(0.85, 1, v) * 0.4) * lit)
      },
    })
  }
  m.at()
}
