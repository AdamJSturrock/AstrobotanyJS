// 17 alien herb, spice, crop, cycad, mycoheterotroph, epiphyte, seaweed, alpine, and spore-cluster builders
// (incorporating Codevember 17-kelp ruffled sugar kelp and 16-spore foxfire clusters).
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from './roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Lean earth-clinging root collar + short curved rootlets (replaces ubiquitous ROOTS.web). */
function baseRoots(ctx, m, H, r = H * 0.1) {
  const { pal } = ctx, rr = ctx.fork('roots').rng, from = m.n
  const collarR = clamp(r * 0.65, H * 0.025, H * 0.16)
  m.at().bind(0, 0).flex(0).glow()
  turned(m, [0, 0, 0], UP, collarR, [[0, 0], [1.0, 0.1], [0.85, 0.28], [0.45, 0.36], [0, 0.38]], {
    sides: ctx.sides(10),
    paint: v => m.skin(0.24, 0.32).ink(pal.stemAt(0.14 + v * 0.24), 0.46 + 0.34 * v).glow(),
  })
  const n = rr.int(5, 8)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr.range(-0.22, 0.22), reach = collarR * rr.range(1.4, 2.3)
    const pts = [
      [Math.cos(a) * collarR * 0.5, collarR * 0.18, Math.sin(a) * collarR * 0.5],
      [Math.cos(a + 0.14) * reach * 0.58, collarR * 0.06, Math.sin(a + 0.14) * reach * 0.58],
      [Math.cos(a) * reach, 0.003, Math.sin(a) * reach],
    ]
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'point',
      radius: t => collarR * mix(0.24, 0.04, t),
      paint: t => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.22, 0.28).ink(pal.stemAt(0.12 + t * 0.2), 0.45 + 0.3 * (1 - t)).glow(),
    })
  }
  m.markRoot(from, [0, 0, 0])
  m.at()
}

/** Sculpted botanical leaf with midrib ridge, shape variation (elliptic/lance/cordate/serrate), markings, and restrained tip glow. */
function smallLeaf(ctx, m, o, dir, L, W, flex, ph, glow = 0.25, shape = 'elliptic') {
  const { pal, lit } = ctx
  m.at(frame(o, dir), 1).bind(flex, ph)
  surface(m, 4, 6, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    const baseEnv = shape === 'cordate' ? Math.sin(Math.PI * clamp(v ** 0.72 * 0.96 + 0.02)) ** 0.55
      : shape === 'lance' ? Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.85
      : Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.62
    const serrate = shape === 'serrate' ? 1 + 0.16 * Math.sin(v * 22) * smooth(0.15, 0.85, v) : 1
    const w = W * 0.5 * baseEnv * serrate
    const midrib = (0.14 - ax * 0.26) * W * (1 - v * 0.5)
    return [s * w, v * L, -v * v * L * 0.16 + midrib]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const col = ctx.mark(pal.leafAt(0.18 + v * 0.56), p, v)
      m.flex(L * 0.22, v, ph).skin(0.62, 0.68).ink(col, 0.54 + 0.46 * v).glow(pal.glow, smooth(0.74, 1, v) * glow * 0.75 * lit)
    },
  })
  m.at()
}

// 1. LAVENDER (herblavender)
export function buildLavender(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const n = ctx.count(14) + 8, rad = H * 0.18
  baseRoots(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.08
    const L = H * sLen * rng.range(0.65, 1.06), lean = mix(0.08, 0.45, r / Math.max(0.01, rad))
    const pts = [[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + L * lean * 0.4), L * 0.52, Math.sin(a) * (r + L * lean * 0.4)], [Math.cos(a) * (r + L * lean), L, Math.sin(a) * (r + L * lean)]]
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'round', radius: t => H * 0.012 * (1.2 - t * 0.5), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.45, ph).flex(0).skin(0.5, 0.55).ink(pal.leafAt(0.22 + t * 0.35)).glow() } })
    // Tiered glowing violet flower whorls along upper third
    for (let w = 0; w < 5; w++) {
      const t = mix(0.64, 0.98, w / 4), q = lerp(pts[1], pts[2], clamp((t - 0.52) / 0.48))
      m.at().bind(t * 0.45, ph)
      for (let k = 0; k < 4; k++) {
        const wa = a + k * 1.57 + w * 0.7, d = norm([Math.cos(wa), 0.5, Math.sin(wa)])
        turned(m, q, d, H * 0.028 * (1.15 - w * 0.1), PROFILES.ball, { sides: 4, paint: v => m.flex(0).skin(0.7, 0.85).ink(pal.discAt(0.4 + v * 0.55)).glow(pal.glow2, (0.45 + v * 0.5) * lit) })
      }
    }
  }
  m.at()
}

// 2. ROSEMARY (herbrosemary)
export function buildRosemary(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(10) + 6
  baseRoots(ctx, m, H, H * 0.14)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, L = H * sLen * rng.range(0.55, 1.05), ph = i * 0.1
    const out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[0, 0, 0], add(mul(out, L * 0.22), [0, L * 0.5, 0]), add(mul(out, L * 0.45), [0, L * 0.96, 0])]
    m.at()
    tube(m, pts, { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.02 * (1.2 - t * 0.65), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.35, ph).flex(0).skin(0.35, 0.5).ink(pal.stemAt(0.2 + t * 0.4)).glow() } })
    for (let k = 1; k <= 7; k++) {
      const t = k / 7.5, q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2)
      for (let j = 0; j < 4; j++) {
        const na = a + j * 1.57 + k * 0.6, nd = norm([Math.cos(na), 0.45, Math.sin(na)])
        smallLeaf(ctx, m, q, nd, H * 0.14, H * 0.024, t * 0.35, ph, 0.35, 'lance')
      }
    }
  }
  m.at()
}

// 3. BASIL (herbbasil)
export function buildBasil(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(7) + 4
  baseRoots(ctx, m, H, H * 0.12)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, L = H * sLen * rng.range(0.62, 1.05), ph = i * 0.11
    const top = [Math.cos(a) * L * 0.32, L, Math.sin(a) * L * 0.32]
    const pts = [[0, 0, 0], [Math.cos(a) * L * 0.15, L * 0.52, Math.sin(a) * L * 0.15], top]
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'round', radius: t => H * 0.022 * (1.15 - t * 0.5), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.3, ph).flex(0).skin(0.55, 0.72).ink(pal.leafAt(0.2 + t * 0.4)).glow() } })
    for (let k = 1; k <= 4; k++) {
      const t = k / 4.5, q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2)
      const la = a + (k % 2 ? Math.PI * 0.5 : 0)
      for (const s of [-1, 1]) smallLeaf(ctx, m, q, norm([Math.cos(la) * s, 0.45, Math.sin(la) * s]), H * 0.24 * (1.1 - t * 0.25), H * 0.16, t * 0.3, ph, 0.28, 'cordate')
    }
  }
  m.at()
}

// 4. VANILLA (spicevanilla) — thick climbing orchid vine hung with glowing black-gold vanilla pods
export function buildVanilla(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  const pts = [], N = 22
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 1.6; pts.push([Math.cos(a) * H * 0.15 * smooth(0, 0.15, t), hTot * t, Math.sin(a) * H * 0.15 * smooth(0, 0.15, t)]) }
  m.at()
  tube(m, pts, { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.028 * (1.15 - t * 0.35), paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.3, 0).flex(0).skin(0.45, 0.72).ink(pal.stemAt(0.25 + t * 0.4)).glow(pal.glow, 0.15 * lit) } })
  for (let i = 4; i < N; i += 3) {
    const p = pts[i], a = i * GOLDEN
    smallLeaf(ctx, m, p, norm([Math.cos(a), 0.35, Math.sin(a)]), H * 0.22, H * 0.09, i / N * 0.3, i * 0.1, 0.35)
    // Cluster of 3 hanging long glossy vanilla pods!
    for (let k = 0; k < 3; k++) {
      const pa = a + 1.8 + k * 0.55, pEnd = add(p, [Math.cos(pa) * H * 0.08, -H * 0.24, Math.sin(pa) * H * 0.08])
      if (pEnd[1] < H * 0.04) continue
      m.at().bind(i / N * 0.3, i * 0.1)
      tube(m, [p, lerp(p, pEnd, 0.5), pEnd], { sides: 5, cap: 'point', radius: u => H * 0.015 * (1 - u * 0.55), paint: u => m.flex(H * 0.06, u, i * 0.1).skin(0.35, 0.92).ink(pal.stemAt(0.15 + u * 0.35)).glow(pal.glow2, (0.25 + u * 0.7) * lit) })
    }
  }
  m.at()
}

// 5. SAFFRON CROCUS (spicesaffron) — grass tuft cup thrusting 3 blazing crimson-gold stigma threads
export function buildSaffron(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(16) + 10
  baseRoots(ctx, m, H, H * 0.1)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, L = H * 0.78 * rng.range(0.65, 1.05)
    smallLeaf(ctx, m, [Math.cos(a) * H * 0.05, 0, Math.sin(a) * H * 0.05], norm([Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55]), L, H * 0.028, 0.25, i * 0.07, 0.35)
  }
  const cupY = H * 0.45 * sLen
  m.at()
  tube(m, [[0, 0, 0], [0, cupY * 0.5, 0], [0, cupY, 0]], { sides: 6, keepRoot: true, cap: 'round', radius: () => H * 0.032, paint: t => m.root([0, cupY * t, 0], UP, false).bind(t * 0.2, 0).flex(0).skin(0.7, 0.8).ink(pal.discAt(0.3 + t * 0.4)).glow() })
  // 6 glowing translucent crocus cup petals
  for (let p = 0; p < 6; p++) {
    const a = p / 6 * TAU, dir = norm([Math.cos(a) * 0.58, 0.82, Math.sin(a) * 0.58])
    m.at(frame([0, cupY, 0], dir), 1).bind(0.25, p * 0.1)
    surface(m, 4, 6, (u, v) => {
      const s = (u - 0.5) * 2, w = H * 0.14 * Math.sin(Math.PI * clamp(v)) ** 0.65
      return [s * w, v * H * 0.46, Math.abs(s) * w * 0.25 - v * v * H * 0.06]
    }, { thin: true, paint: (u, v) => m.flex(H * 0.08, v, p * 0.1).skin(0.75, 0.85, 0.2).ink(pal.discAt(0.35 + v * 0.55)).glow(pal.glow, (0.2 + v * 0.55) * lit) })
  }
  // Iconic 3 blazing crimson-gold saffron stigma threads arching high out of the cup!
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + 0.5
    const pts = [[0, cupY, 0], [Math.cos(a) * H * 0.12, cupY + H * 0.38, Math.sin(a) * H * 0.12], [Math.cos(a) * H * 0.32, cupY + H * 0.48, Math.sin(a) * H * 0.32], [Math.cos(a) * H * 0.44, cupY + H * 0.3, Math.sin(a) * H * 0.44]]
    m.at().bind(0.3, k * 0.2)
    tube(m, pts, { sides: 5, cap: 'round', radius: t => H * mix(0.012, 0.028, t), paint: t => m.flex(H * 0.1, t, k * 0.2).skin(0.8, 0.92).ink(pal.tip).glow(pal.glow2, (0.6 + t * 0.4) * lit) })
  }
  m.at()
}

// 6. BLACK PEPPER VINE (spicepepper)
export function buildPeppervine(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  const pts = [], N = 20
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 1.9; pts.push([Math.cos(a) * H * 0.16 * smooth(0, 0.18, t), hTot * t, Math.sin(a) * H * 0.16 * smooth(0, 0.18, t)]) }
  m.at()
  tube(m, pts, { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.022 * (1.2 - t * 0.45), paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.3, 0).flex(0).skin(0.35, 0.55).ink(pal.stemAt(0.25 + t * 0.4)).glow() } })
  for (let i = 4; i < N; i += 3) {
    const p = pts[i], a = i * GOLDEN
    smallLeaf(ctx, m, p, norm([Math.cos(a), 0.35, Math.sin(a)]), H * 0.2, H * 0.14, i / N * 0.3, i * 0.1, 0.3)
    // Hanging peppercorn spike beaded with glowing orbs on a central hanging stem
    const spikeTop = add(p, [Math.cos(a + 2.2) * H * 0.03, -H * 0.02, Math.sin(a + 2.2) * H * 0.03])
    const spikeBot = add(spikeTop, [0, -H * 0.2, 0])
    if (spikeBot[1] < H * 0.03) continue
    m.at().bind(i / N * 0.3, 0)
    tube(m, [p, spikeTop, spikeBot], { sides: 3, cap: 'round', radius: () => H * 0.006, paint: () => m.flex(0).skin(0.4, 0.55).ink(pal.stemAt(0.3)).glow() })
    for (let k = 0; k < 6; k++) {
      const q = lerp(spikeTop, spikeBot, k / 5)
      turned(m, q, DOWN, H * 0.018, PROFILES.ball, { sides: 4, paint: v => m.flex(0).skin(0.55, 0.9).ink(k % 2 ? pal.discAt(0.7) : pal.stemAt(0.2)).glow(pal.glow2, (k % 2 ? 0.85 : 0.25) * lit) })
    }
  }
  m.at()
}

// 7. WHEAT (cropwheat)
export function buildWheat(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(18) + 10, rad = H * 0.16
  baseRoots(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.07
    const L = H * sLen * rng.range(0.68, 1.06), lean = mix(0.1, 0.38, r / Math.max(0.01, rad))
    const p0 = [Math.cos(a) * r, 0, Math.sin(a) * r], p1 = [Math.cos(a) * (r + L * lean * 0.45), L * 0.55, Math.sin(a) * (r + L * lean * 0.45)], p2 = [Math.cos(a) * (r + L * lean), L * 0.96, Math.sin(a) * (r + L * lean)]
    m.at()
    tube(m, [p0, p1, p2], { sides: 4, keepRoot: true, cap: 'round', radius: t => H * 0.01 * (1.2 - t * 0.45), paint: t => { const q = t < 0.5 ? lerp(p0, p1, t * 2) : lerp(p1, p2, (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.45, ph).flex(0).skin(0.45, 0.6).ink(pal.leafAt(0.35 + t * 0.45)).glow() } })
    // Braided wheat ear + luminous awns
    const dir = norm(sub(p2, p1))
    for (let k = 0; k < 6; k++) {
      const tk = clamp(1 - k * 0.04, 0.7, 1), q = mad(p2, dir, -H * 0.03 * k), ka = a + k * Math.PI
      const gd = norm(add(dir, [Math.cos(ka) * 0.45, 0.15, Math.sin(ka) * 0.45]))
      m.at().bind(tk * 0.45, ph)
      turned(m, q, gd, H * 0.022, PROFILES.ball, { sides: 4, paint: v => m.flex(0).skin(0.55, 0.8).ink(pal.tip).glow(pal.glow, (0.35 + v * 0.55) * lit) })
    }
  }
  m.at()
}

// 8. RICE (croprice) — gracefully drooping culms heavy with cascading glowing pearl grains
export function buildRice(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(16) + 10, rad = H * 0.14
  baseRoots(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.08, L = H * sLen * rng.range(0.68, 1.06)
    const out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[out[0] * r, 0, out[2] * r], [out[0] * (r + L * 0.16), L * 0.65, out[2] * (r + L * 0.16)], [out[0] * (r + L * 0.44), L * 0.92, out[2] * (r + L * 0.44)], [out[0] * (r + L * 0.66), L * 0.62, out[2] * (r + L * 0.66)]]
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.009 * (1.2 - t * 0.6), paint: t => { const f = t * 3, j = Math.min(2, Math.floor(f)), q = lerp(pts[j], pts[j + 1], f - j); m.root(q, UP, false).bind(t * 0.55, ph).flex(0).skin(0.55, 0.65).ink(pal.leafAt(0.25 + t * 0.55)).glow() } })
    for (let k = 0; k < 6; k++) {
      const u = k / 5, q = lerp(pts[2], pts[3], u), tk = mix(0.67, 1, u)
      m.at().bind(tk * 0.55, ph)
      turned(m, q, DOWN, H * 0.02, PROFILES.ball, { sides: 4, glass: true, paint: v => m.flex(H * 0.03, v, ph).skin(0.8, 0.95).ink(pal.tip).glow(pal.glow2, (0.45 + v * 0.5) * lit) })
    }
  }
  m.at()
}

// 9. HOPS (crophops) — climbing vine draped with papery lantern-like hop strobile cones
export function buildHops(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
  const pts = [], N = 22
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * TAU * 2.2; pts.push([Math.cos(a) * H * 0.18 * smooth(0, 0.15, t), hTot * t, Math.sin(a) * H * 0.18 * smooth(0, 0.15, t)]) }
  m.at()
  tube(m, pts, { sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.022 * (1.2 - t * 0.45), paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.35, 0).flex(0).skin(0.45, 0.55).ink(pal.stemAt(0.25 + t * 0.4)).glow() } })
  for (let i = 3; i < N; i += 2) {
    const p = pts[i], a = i * GOLDEN
    smallLeaf(ctx, m, p, norm([Math.cos(a), 0.3, Math.sin(a)]), H * 0.2, H * 0.16, i / N * 0.35, i * 0.09, 0.28)
    // Papery overlapping-scale translucent hop strobile cone on a short stem
    const cAt = add(p, [Math.cos(a + 2) * H * 0.05, -H * 0.03, Math.sin(a + 2) * H * 0.05])
    m.at().bind(i / N * 0.35, 0)
    tube(m, [p, cAt], { sides: 3, cap: 'none', radius: () => H * 0.006, paint: () => m.flex(0).skin(0.4, 0.5).ink(pal.stemAt(0.4)).glow() })
    turned(m, cAt, DOWN, H * 0.052, [[0, 0], [0.65, 0.35], [1, 0.9], [0.82, 1.55], [0.42, 2.05], [0, 2.3]], {
      sides: 6, glass: true, paint: v => m.flex(H * 0.05, v, 0).skin(0.8, 0.82).ink(pal.leafAt(0.45 + v * 0.45)).glow(pal.glow, (0.25 + Math.abs(Math.sin(v * 18)) * 0.55) * lit),
    })
  }
  m.at()
}

// 10. SUNFLOWER CROP (cropsunflower)
export function buildSunflower(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), stalkH = H * 0.84 * sLen
  const top = [H * 0.06, stalkH, 0], faceDir = norm([0.45, 0.32, 0.15])
  baseRoots(ctx, m, H, H * 0.1)
  m.at()
  tube(m, [[0, 0, 0], [H * 0.02, stalkH * 0.55, 0], top], { sides: 8, keepRoot: true, cap: 'round', radius: t => H * 0.036 * (1.25 - t * 0.55), paint: t => m.root([0, stalkH * t, 0], UP, false).bind(t * 0.3, 0).flex(0).skin(0.4, 0.5).ink(pal.stemAt(0.2 + t * 0.4)).glow() })
    for (let i = 1; i <= 5; i++) {
    const t = mix(0.22, 0.72, i / 5), a = i * GOLDEN
    smallLeaf(ctx, m, [0, stalkH * t, 0], norm([Math.cos(a), 0.4, Math.sin(a)]), H * 0.28, H * 0.22, t * 0.25, i * 0.1, 0.18, 'serrate')
  }
  // Monumental Fibonacci solar seed disc + blazing ray petals!
  const discR = H * 0.22, f = frame(top, faceDir)
  m.at(f, discR).bind(0.3, 0)
  turned(m, [0, 0, 0], UP, 1, [[0, -0.2], [0.96, 0], [1, 0.18], [0.75, 0.28], [0, 0.32]], {
    sides: ctx.sides(18), paint: v => m.flex(0).skin(0.45, 0.75).ink(mixc(pal.throat, pal.discAt(0.6), v)).glow(pal.glow2, smooth(0.4, 1, v) * 0.85 * lit),
  })
  const nPet = ctx.count(20) + 14
  for (let i = 0; i < nPet; i++) {
    const a = i / nPet * TAU
    m.at(frame(add(top, add(mul(f.x, Math.cos(a) * discR * 0.78), mul(f.z, Math.sin(a) * discR * 0.78))), norm(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))))), 1).bind(0.3, 0)
    surface(m, 3, 5, (u, v) => {
      const s = (u - 0.5) * 2, w = discR * 0.18 * Math.sin(Math.PI * clamp(v)) ** 0.65
      return [s * w, v * discR * 0.98, -v * v * discR * 0.14]
    }, { thin: true, paint: (u, v) => m.flex(H * 0.07, v, i * 0.05).skin(0.75, 0.85).ink(pal.tip).glow(pal.glow, (0.35 + v * 0.6) * lit) })
  }
  m.at()
}

// 11. CYCAD (cycadcrown) — dedicated ancient alien cycad: diamond-armoured caudex + blazing central cone + stiff feather crown
export function buildCycad(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
  const trunkH = H * 0.58 * sLen, r0 = clamp(H * (g.girth ?? 0.12), H * 0.06, H * 0.18)
  baseRoots(ctx, m, H, r0)
  m.at()
  surface(m, ctx.k(16, 10), ctx.k(12, 6), (u, v) => {
    const a = u * TAU, armour = 1 + 0.11 * Math.abs(Math.sin(a * 6 + v * 16) * Math.sin(a * 6 - v * 16))
    const r = r0 * mix(1.22, 0.85, v) * armour
    return [Math.cos(a) * r, trunkH * v, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const scale = Math.abs(Math.sin(u * TAU * 6 + v * 16) * Math.sin(u * TAU * 6 - v * 16))
      m.root([0, trunkH * v, 0], UP, false).bind(v * 0.12, 0).flex(0).skin(0.22, 0.45).ink(pal.stemAt(0.18 + scale * 0.45), ctx.ground(p)).glow(pal.glow, smooth(0.7, 1, scale) * 0.25 * lit)
    },
  })
  // Blazing central cycad strobilus cone at summit!
  m.at().bind(0.12, 0)
  turned(m, [0, trunkH * 0.96, 0], UP, r0 * 0.72, [[0, 0], [0.85, 0.35], [1, 1.15], [0.68, 2.1], [0, 2.6]], {
    sides: 8, paint: v => m.skin(0.55, 0.78).ink(mixc(pal.discAt(0.5), pal.tip, v)).glow(pal.glow2, (0.35 + v * 0.65) * lit),
  })
  // Stiff radiating crown of ancient pinnate fronds
  const nF = ctx.count(14) + 10
  for (let i = 0; i < nF; i++) {
    const a = i * GOLDEN, L = H * 0.58 * rng.range(0.82, 1.15), out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[0, trunkH, 0], add(mul(out, L * 0.55), [0, trunkH + L * 0.34, 0]), add(mul(out, L), [0, trunkH + L * 0.08, 0])]
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.014 * (1.1 - t * 0.7), paint: t => m.root(pts[1], UP, false).bind(0.12 + t * 0.2, i * 0.06).flex(L * 0.15, t, i * 0.06).skin(0.42, 0.65).ink(pal.leafAt(0.2 + t * 0.5)).glow() })
    for (let k = 1; k <= 7; k++) {
      const t = k / 7.5, q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2)
      const side = [-Math.sin(a), 0, Math.cos(a)]
      for (const s of [-1, 1]) smallLeaf(ctx, m, q, norm(add(mul(side, s), add(mul(out, 0.35), [0, 0.2, 0]))), L * 0.24 * Math.sin(Math.PI * t), L * 0.045, 0.22, i * 0.06, 0.35)
    }
  }
  m.at()
}

// 12. GHOST PIPE (ghostpipe) — translucent chlorophyll-free mycoheterotroph nodding glass bells
export function buildGhostpipe(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(9) + 6, rad = H * 0.22
  baseRoots(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.11, L = H * sLen * rng.range(0.52, 1.05)
    const out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [[out[0] * r, 0, out[2] * r], [out[0] * (r + L * 0.08), L * 0.65, out[2] * (r + L * 0.08)], [out[0] * (r + L * 0.18), L, out[2] * (r + L * 0.18)], [out[0] * (r + L * 0.26), L * 0.84, out[2] * (r + L * 0.26)]]
    m.at()
    tube(m, pts, { sides: 6, keepRoot: true, cap: 'round', glass: true, radius: t => H * 0.022 * (1.1 - t * 0.35), paint: t => { const f = t * 3, j = Math.min(2, Math.floor(f)), q = lerp(pts[j], pts[j + 1], f - j); m.root(q, UP, false).bind(t * 0.35, ph).flex(0).skin(0.92, 0.94, 0.32).ink(pal.tip, 0.7 + 0.3 * t).glow(pal.glow, (0.28 + t * 0.45) * lit) } })
    // Nodding waxy-glass bell pipe head
    m.at().bind(0.35, ph)
    turned(m, pts[3], DOWN, H * 0.085, [[0, 0], [0.52, 0.25], [0.95, 0.95], [1, 1.35], [0.75, 1.4], [0.35, 0.65], [0, 0.4]], {
      sides: 8, glass: true, paint: v => m.flex(H * 0.04, v, ph).skin(0.94, 0.96, 0.35).ink(pal.tip).glow(pal.glow2, (0.45 + v * 0.55) * lit),
    })
  }
  m.at()
}

// 13. RAFFLESIA (rafflesiacrater) — colossal rootless parasitic ground-flower caldera
export function buildRafflesia(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, R = H * 0.85
  // Central spiked glowing caldera bowl
  m.at()
  turned(m, [0, 0, 0], UP, R * 0.58, [[0, 0], [0.95, 0.12], [1, 0.48], [0.85, 0.62], [0.55, 0.56], [0.42, 0.22], [0, 0.18]], {
    sides: ctx.sides(16), paint: v => m.root([0, R * 0.15, 0], UP, false).bind(0.1, 0).flex(0).skin(0.45, 0.65).ink(mixc(pal.throat, pal.discAt(0.5), v)).glow(pal.glow2, smooth(0.45, 1, v) * 0.85 * lit),
  })
  // 5 massive warted fleshy petals splayed wide
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, dir = norm([Math.cos(a), 0.22, Math.sin(a)])
    m.at(frame([Math.cos(a) * R * 0.36, R * 0.24, Math.sin(a) * R * 0.36], dir), 1).bind(0.1, 0)
    surface(m, 6, 8, (u, v) => {
      const s = (u - 0.5) * 2, w = R * 0.46 * Math.sin(Math.PI * clamp(v * 0.94 + 0.04)) ** 0.55
      const wart = 0.03 * R * Math.abs(Math.sin(u * 18) * Math.sin(v * 14)) ** 4
      return [s * w, v * R * 0.72, -v * v * R * 0.26 + wart]
    }, {
      thin: true,
      paint: (u, v) => {
        const spot = smooth(0.65, 0.95, Math.abs(Math.sin(u * 18) * Math.sin(v * 14)))
        m.flex(R * 0.14, v, i * 0.2).skin(0.5, 0.72).ink(mixc(pal.discAt(0.3 + v * 0.5), pal.tip, spot * 0.85)).glow(pal.glow, spot * 0.75 * lit)
      },
    })
  }
  // Spikes rising inside the central bowl
  for (let k = 0; k < 12; k++) {
    const a = k * GOLDEN, r = R * 0.2 * Math.sqrt((k + 0.5) / 12)
    m.at().bind(0.12, k * 0.08)
    turned(m, [Math.cos(a) * r, R * 0.12, Math.sin(a) * r], UP, R * 0.055, [[0, 0], [0.85, 0.4], [0.55, 2.2], [0, 3.2]], {
      sides: 5, paint: v => m.skin(0.65, 0.85).ink(pal.tip).glow(pal.glow2, (0.4 + v * 0.6) * lit),
    })
  }
  m.at()
}

// 14. TILLANDSIA AIR PLANT (airtillandsia) — silvery curling tubular epiphyte rosette + fiery central torch
export function buildTillandsia(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, n = ctx.count(18) + 12, R = H * 0.65
  for (let i = 0; i < n; i++) {
    const q = i / n, a = i * GOLDEN, tilt = mix(0.25, 1.45, q), ph = i * 0.07
    const out = [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]
    const side = [-Math.sin(a), 0, Math.cos(a)], L = R * mix(1.05, 0.62, q)
    const pts = [], N = 8
    for (let j = 0; j <= N; j++) {
      const t = j / N, curl = t * t * 0.45
      pts.push(add(mul(out, L * t), add(mul(side, Math.sin(t * 4 + i) * L * 0.14), [0, H * 0.25 - curl * L * 0.45, 0])))
    }
    m.at()
    tube(m, pts, { sides: 5, keepRoot: true, cap: 'point', radius: t => H * 0.026 * (1.2 - t * 0.85), paint: t => m.root(pts[2], UP, false).bind(t * 0.45, ph).flex(L * 0.28, t, ph).skin(0.55, 0.78, 0.28).ink(mixc(pal.leafAt(0.45), pal.rim, 0.45 + t * 0.35)).glow(pal.glow, t * t * 0.55 * lit) })
  }
  // Central fiery floral bract spike
  m.at().bind(0.25, 0)
  turned(m, [0, H * 0.25, 0], UP, H * 0.08, [[0, 0], [0.85, 0.6], [1, 2.2], [0.6, 4.2], [0, 5.4]], {
    sides: 6, paint: v => m.flex(H * 0.1, v, 0).skin(0.7, 0.88).ink(pal.discAt(0.45 + v * 0.5)).glow(pal.glow2, (0.45 + v * 0.55) * lit),
  })
  m.at()
}

// 15. SUGAR KELP (sugarkelp) — inspired by Codevember 17-kelp: holdfast + float pneumatocysts + quartic-ruffled translucent blades
export function buildSugarkelp(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.2), stipes = clamp(Math.round(g.arms ?? 4), 2, 7)
  baseRoots(ctx, m, H, H * 0.14)
  for (let s = 0; s < stipes; s++) {
    const a = s / stipes * TAU + rng.range(-0.3, 0.3), L = H * sLen * rng.range(0.7, 1.08), ph = s * 0.22
    const N = ctx.k(16, 10), pts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N, sw = Math.sin(t * 4.5 + s * 1.7) * H * 0.14 * t
      pts.push([Math.cos(a) * H * 0.12 * t + sw, L * t, Math.sin(a) * H * 0.12 * t + Math.cos(t * 3.5 + s) * H * 0.1 * t])
    }
    m.at()
    tube(m, pts, { sides: 6, keepRoot: true, cap: 'round', radius: t => H * 0.018 * (1.2 - t * 0.55), paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.72, ph).flex(0).skin(0.65, 0.82).ink(pal.stemAt(0.25 + t * 0.45)).glow(pal.glow, t * 0.25 * lit) } })
    // Golden-angle pneumatocyst float bladders + quartic-ruffled translucent blades along stipe!
    for (let k = 2; k <= N; k += 2) {
      const t = k / N, q = pts[k], ba = a + k * GOLDEN, out = [Math.cos(ba), 0.15, Math.sin(ba)]
      const bladderTip = mad(q, norm(out), H * 0.042)
      m.at().bind(t * 0.72, ph)
      turned(m, q, norm(out), H * 0.028, PROFILES.ball, { sides: 6, glass: true, paint: v => m.flex(0).skin(0.85, 0.94).ink(pal.tip).glow(pal.glow2, (0.4 + v * 0.55) * lit) })
      const bL = H * 0.32 * mix(0.65, 1.15, t), bW = bL * 0.26
      m.at(frame(bladderTip, norm(add(out, [0, 0.45, 0]))), 1).bind(t * 0.72, ph)
      surface(m, 4, ctx.k(10, 5), (u, v) => {
        const sx = (u - 0.5) * 2, ax = Math.abs(sx), env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** 0.55
        const ruffle = Math.sin(v * 22 + k * 2) * (ax ** 3) * bW * 0.32
        return [sx * bW * 0.5 * env, v * bL, ruffle]
      }, { thin: true, paint: (u, v) => m.flex(bL * 0.32, v, ph + k * 0.08).skin(0.82, 0.78).ink(pal.leafAt(0.2 + v * 0.6), 0.58 + 0.42 * v).glow(pal.glow, (Math.abs(u - 0.5) * 0.55 + smooth(0.7, 1, v) * 0.5) * lit) })
    }
  }
  m.at()
}

// 16. EDELWEISS (edelweissstar) — alpine frost-felt cushion with glowing star-bract flowers
export function buildEdelweiss(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 1.8), n = ctx.count(7) + 4
  baseRoots(ctx, m, H, H * 0.16)
  // Silvery felt rosette at ground
  for (let i = 0; i < 16; i++) {
    const a = i * GOLDEN
    smallLeaf(ctx, m, [Math.cos(a) * H * 0.06, H * 0.02, Math.sin(a) * H * 0.06], norm([Math.cos(a) * 0.9, 0.4, Math.sin(a) * 0.9]), H * 0.36, H * 0.08, 0.1, i * 0.06, 0.3)
  }
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = H * 0.24 * Math.sqrt((i + 0.5) / n), L = H * 0.78 * sLen * rng.range(0.65, 1.05)
    const top = [Math.cos(a) * r, L, Math.sin(a) * r]
    m.at()
    tube(m, [[0, 0, 0], [Math.cos(a) * r * 0.5, L * 0.5, Math.sin(a) * r * 0.5], top], { sides: 5, keepRoot: true, cap: 'round', radius: () => H * 0.018, paint: t => m.root(lerp([0, 0, 0], top, t), UP, false).bind(t * 0.25, i * 0.1).flex(0).skin(0.6, 0.55).ink(pal.rim).glow() })
    // Star of velvety frost-white bracts around golden glowing buttons
    for (let b = 0; b < 9; b++) {
      const ba = b / 9 * TAU + a
      smallLeaf(ctx, m, top, norm([Math.cos(ba), 0.18, Math.sin(ba)]), H * 0.18, H * 0.055, 0.25, i * 0.1, 0.65)
    }
    m.at().bind(0.25, i * 0.1)
    turned(m, top, UP, H * 0.052, PROFILES.ball, { sides: 6, paint: v => m.flex(0).skin(0.75, 0.9).ink(pal.tip).glow(pal.glow2, (0.65 + v * 0.35) * lit) })
  }
  m.at()
}

// 17. FOXFIRE SPORE CLUSTER (foxfirecap) — inspired by Codevember 16-spore: translucent bioluminescent gill caps + glowing mycelium web
export function buildFoxfirecap(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), n = ctx.count(8) + 5, rad = H * 0.35
  // Glowing creeping mycelium web on the forest floor
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU + rng.range(-0.2, 0.2), rr = H * rng.range(0.55, 0.95)
    const pts = [[0, 0.01, 0], [Math.cos(a + 0.18) * rr * 0.5, 0.015, Math.sin(a + 0.18) * rr * 0.5], [Math.cos(a) * rr, 0.01, Math.sin(a) * rr]]
    m.at()
    tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => H * 0.012 * (1.2 - t * 0.8), paint: t => m.root(pts[1], UP, false).bind(0, i * 0.1).flex(0).skin(0.75, 0.85).ink(pal.glow).glow(pal.glow, (0.55 + 0.45 * Math.sin(t * 14)) * lit) })
  }
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, r = i === 0 ? 0 : rad * Math.sqrt(i / n), ph = i * 0.12
    const L = H * sLen * (i === 0 ? 1.0 : rng.range(0.38, 0.85)), capR = L * rng.range(0.24, 0.38)
    const lean = rng.range(0.06, 0.22), top = [Math.cos(a) * (r + L * lean), L, Math.sin(a) * (r + L * lean)]
    const pts = [[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + L * lean * 0.4), L * 0.55, Math.sin(a) * (r + L * lean * 0.4)], top]
    m.at()
    tube(m, pts, { sides: 7, keepRoot: true, cap: 'round', glass: true, radius: t => capR * mix(0.26, 0.14, t), paint: t => { const q = t < 0.5 ? lerp(pts[0], pts[1], t * 2) : lerp(pts[1], pts[2], (t - 0.5) * 2); m.root(q, UP, false).bind(t * 0.35, ph).flex(0).skin(0.84, 0.9).ink(pal.stemAt(0.3 + t * 0.5)).glow(pal.glow, (0.35 + t * 0.5) * lit) } })
    // Thin-rimmed translucent foxfire bell cap with glowing radial gills!
    m.at(frame(top, UP), capR).bind(0.35, ph)
    surface(m, ctx.k(16, 10), ctx.k(8, 5), (u, v) => {
      const ang = u * TAU, rr = Math.sin(v * Math.PI * 0.58) * (1 + 0.06 * Math.cos(ang * 14) * v)
      const yy = Math.cos(v * Math.PI * 0.62) * 0.68 - 0.66
      return [Math.cos(ang) * rr, yy, Math.sin(ang) * rr]
    }, {
      loop: true, thin: true, glass: true,
      paint: (u, v) => {
        const gill = Math.abs(Math.cos(u * TAU * 14)) ** 3
        const rim = smooth(0.65, 1, v)
        m.flex(0.14, v, ph).skin(0.92, 0.94, 0.25).ink(mixc(pal.discAt(0.3 + v * 0.5), pal.tip, rim * 0.65)).glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.35 + gill * 0.4 + rim * 0.6) * lit)
      },
    })
  }
  m.at()
}
