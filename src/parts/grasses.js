// 12 alien grass, sedge, turf and seagrass builders for rich biome groundcover.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from './roots.js'

const UP = [0, 1, 0]

/** Shared curved grass ribbon along a 3D spine with twist-scaled resolution, central keel fold, markings, and restrained tip glow. */
function grassRibbon(ctx, m, base, az, L, W, { arch = 0.65, droop = 0.4, twist = 0, ripple = 0, glowTip = 0.45, flex = 0.35, ph = 0, thin = true, sides = 4, sharp = 0 } = {}) {
  const { pal, lit } = ctx, out = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)]
  const N = Math.max(ctx.k(10, 5), Math.min(28, Math.ceil(Math.abs(twist) * 10) + 4)), pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const r = L * arch * (t * 0.8 + t * t * 0.35)
    const y = Math.max(0.004, L * (t * 0.96 - droop * t * t * t))
    const swayX = ripple ? Math.sin(t * TAU * 2.5 + ph * 6) * W * ripple * t : 0
    pts.push(add(base, add(mul(out, r), add(mul(side, swayX), [0, y, 0]))))
  }
  const at = v => pts[Math.min(N, Math.round(clamp(v) * N))]
  m.at()
  surface(m, sides, N, (u, v) => {
    const p = at(v), s = (u - 0.5) * 2
    const taper = Math.max(0.02, (1 - v ** (sharp ? 0.9 : 1.35)) * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, v * 1.15))))
    const w = W * 0.5 * taper
    const ang = twist * v * TAU
    const sx = Math.cos(ang), sy = Math.sin(ang)
    const off = add(mul(side, s * w * sx), mul(out, s * w * sy * 0.55))
    // Shallow V-keel central fold for crisp natural specular catch along each blade
    const fold = (0.18 - Math.abs(s) * 0.32) * w * (1 - v * 0.55)
    return add(p, [off[0], off[1] + fold, off[2]])
  }, {
    thin,
    paint: (u, v, p) => {
      const edge = Math.abs(u - 0.5) * 2, midrib = Math.max(0, 1 - edge * 3)
      const baseCol = mixc3(pal.leafAt(clamp(0.14 + v * 0.56)), pal.rim, edge * 0.26 + smooth(0.76, 1, v) * 0.28)
      const col = ctx.mark(mixc3(baseCol, pal.stemAt(0.35), midrib * 0.22), p, v)
      m.root(p, UP, false).bind(flex * v, ph).flex(L * flex * 0.35, v, ph)
        .skin(sharp ? 0.28 : 0.62, sharp ? 0.88 : 0.58, sharp ? 0.24 : 0.06)
        .ink(col, (0.48 + 0.52 * v) * ctx.ground(p))
        .glow(pal.glow, smooth(0.76, 1, v) * glowTip * 0.85 * lit)
    },
  })
  return pts[N]
}

const mixc3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Lean fibrous basal crown + earth-clinging rootlets (replaces heavy glowing ROOTS.web, saving ~85% root tris). */
function tuftFeet(ctx, m, H, r = H * 0.12) {
  const { pal } = ctx, rr = ctx.fork('roots').rng, from = m.n
  const crownR = clamp(r * 0.72, H * 0.03, H * 0.18)
  m.at().bind(0, 0).flex(0).glow()
  turned(m, [0, 0, 0], UP, crownR, [[0, 0], [1.05, 0.08], [0.92, 0.24], [0.55, 0.34], [0, 0.36]], {
    sides: ctx.sides(10),
    paint: v => m.skin(0.25, 0.3).ink(pal.stemAt(0.14 + v * 0.22), 0.45 + 0.35 * v).glow(),
  })
  const nRoots = rr.int(5, 8)
  for (let i = 0; i < nRoots; i++) {
    const a = i / nRoots * TAU + rr.range(-0.25, 0.25), reach = crownR * rr.range(1.3, 2.2)
    const pts = [
      [Math.cos(a) * crownR * 0.55, crownR * 0.16, Math.sin(a) * crownR * 0.55],
      [Math.cos(a + 0.12) * reach * 0.6, crownR * 0.05, Math.sin(a + 0.12) * reach * 0.6],
      [Math.cos(a) * reach, 0.003, Math.sin(a) * reach],
    ]
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'point',
      radius: t => crownR * mix(0.24, 0.04, t),
      paint: t => m.root([0, 0, 0], UP, false).bind(0, 0).flex(0).skin(0.22, 0.28).ink(pal.stemAt(0.12 + t * 0.18), 0.42 + 0.28 * (1 - t)).glow(),
    })
  }
  m.markRoot(from, [0, 0, 0])
  m.at()
}

export function buildRibbonsteppe(ctx, m) {
  const { rng, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.45, 1.05, g.spread ?? 0.6)
  const habit = ctx.once('habit', r => r.pick(['clump', 'crescent', 'fan']))
  const n = ctx.count(28) + 12, rad = H * 0.14 * sp
  tuftFeet(ctx, m, H, rad * 0.85)
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n
    const a = habit === 'fan' ? (q - 0.5) * 1.9 + rng.range(-0.1, 0.1)
      : habit === 'crescent' ? q * Math.PI * 1.35 + rng.range(-0.14, 0.14)
      : i * GOLDEN + rng.range(-0.18, 0.18)
    const r = rad * Math.sqrt(q)
    const young = i % 5 === 0
    const L = H * sLen * (young ? rng.range(0.35, 0.58) : rng.range(0.68, 1.12))
    const W = H * rng.range(0.055, 0.095) * (young ? 0.72 : 1)
    grassRibbon(ctx, m, [Math.cos(a) * r, 0, Math.sin(a) * r], a, L, W, {
      arch: (young ? 0.22 : mix(0.32, 0.72, sp)) * rng.range(0.8, 1.2), droop: young ? 0.15 : 0.38, twist: rng.range(1.0, 2.2) * (i % 2 ? 1 : -1), glowTip: 0.52, ph: i * 0.07,
    })
  }
  m.at()
}

export function buildWhiskergrass(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.35, 1.05, g.spread ?? 0.6)
  const n = ctx.count(36) + 16, rad = H * 0.12 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.09
    const L = H * sLen * rng.range(0.55, 1.08), out = [Math.cos(a), 0, Math.sin(a)]
    const pts = [], N = ctx.k(8, 4)
    for (let j = 0; j <= N; j++) {
      const t = j / N, rr = L * sp * 0.72 * t * t, yy = L * (t * 0.94 - 0.22 * t * t * t)
      pts.push([out[0] * (r + rr), Math.max(0.004, yy), out[2] * (r + rr)])
    }
    const r0 = Math.max(0.004, H * (g.girth ?? 0.014) * 0.55)
    m.at()
    tube(m, pts, {
      sides: 4, keepRoot: true, cap: 'point',
      radius: t => r0 * (1.2 - t * 0.85),
      paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.55, ph).flex(L * 0.38, t, ph).skin(0.68, 0.82).ink(pal.leafAt(0.2 + t * 0.6), 0.55 + 0.45 * t).glow(pal.glow, t * t * 0.5 * lit) },
    })
    const tip = pts[N], dir = norm(sub(tip, pts[N - 1]))
    m.at().bind(0.55, ph)
    turned(m, tip, dir, r0 * 2.5, PROFILES.ball, {
      sides: 5, paint: v => m.flex(L * 0.38, 1, ph).skin(0.75, 0.95).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
    })
  }
  m.at()
}

export function buildCrystalturf(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.4, 1.15, g.spread ?? 0.65)
  const n = ctx.count(38) + 18, rad = H * 0.32 * sp
  tuftFeet(ctx, m, H, rad * 0.65)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.22, 0.22), r = rad * Math.sqrt((i + 0.5) / n), tilt = mix(0.12, 0.72, r / Math.max(0.01, rad))
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const L = H * sLen * mix(1.02, 0.45, r / Math.max(0.01, rad)) * rng.range(0.75, 1.18), w = L * rng.range(0.075, 0.12)
    m.at().bind(0.08, i * 0.05)
    turned(m, [Math.cos(a) * r, 0, Math.sin(a) * r], dir, w, [[0, 0], [1, 0.15], [0.85, 6.2], [0.45, 8.4], [0, 9.5]], {
      sides: 4, glass: i % 3 === 0,
      paint: v => m.flex(L * 0.08, v, i * 0.05).skin(0.32, 0.96, 0.38).ink(mixc3(pal.leafAt(0.25 + v * 0.5), pal.rim, v * 0.55), 0.55 + 0.45 * v).glow(pal.glow, v * v * 0.72 * lit),
    })
  }
  m.at()
}

export function buildSpringblade(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.45, 1.05, g.spread ?? 0.6)
  const n = ctx.count(18) + 8, rad = H * 0.16 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.11
    const L = H * sLen * rng.range(0.6, 1.06), turns = rng.range(2.2, 4.2), coilR = H * rng.range(0.035, 0.068)
    const out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
    const N = ctx.k(22, 12), pts = []
    for (let j = 0; j <= N; j++) {
      const t = j / N, ang = t * TAU * turns, env = Math.sin(Math.PI * clamp(t * 1.1)) * (1 - t * 0.35)
      const cx = r + L * 0.42 * sp * t, cy = L * (t * 0.92 - 0.18 * t * t)
      const off = add(mul(out, Math.cos(ang) * coilR * env), mul(side, Math.sin(ang) * coilR * env))
      pts.push([out[0] * cx + off[0], Math.max(0.006, cy), out[2] * cx + off[2]])
    }
    const r0 = Math.max(0.005, H * 0.015)
    m.at()
    tube(m, pts, {
      sides: 5, keepRoot: true, cap: 'point',
      radius: t => r0 * (1.2 - t * 0.72),
      paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.65, ph).flex(L * 0.42, t, ph).skin(0.55, 0.78).ink(pal.leafAt(0.18 + t * 0.65), 0.55 + 0.45 * t).glow(pal.glow, smooth(0.65, 1, t) * 0.65 * lit) },
    })
  }
  m.at()
}

export function buildChimegrass(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.35, 1.0, g.spread ?? 0.55)
  const n = ctx.count(16) + 8, rad = H * 0.18 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.12
    const L = H * sLen * rng.range(0.58, 1.08), lean = sp * 0.28 * rng.range(0.4, 1.2)
    const pts = [], N = ctx.k(10, 5), r0 = clamp(H * (g.girth ?? 0.022), H * 0.012, H * 0.04)
    for (let j = 0; j <= N; j++) {
      const t = j / N
      pts.push([Math.cos(a) * (r + L * lean * t * t), L * t, Math.sin(a) * (r + L * lean * t * t)])
    }
    m.at()
    tube(m, pts, {
      sides: ctx.sides(7), keepRoot: true, cap: 'round', glass: true,
      radius: t => r0 * mix(1.1, 0.62, t) * (1 + 0.16 * Math.abs(Math.sin(t * Math.PI * 5)) ** 10),
      paint: t => {
        const node = Math.abs(Math.sin(t * Math.PI * 5)) ** 14
        const q = pts[Math.round(t * N)]
        m.root(q, UP, false).bind(t * 0.45, ph).flex(L * 0.26, t, ph).skin(0.84, 0.94, 0.24).ink(pal.leafAt(0.2 + t * 0.55), 0.58 + 0.42 * t).glow(node > 0.3 ? pal.glow2 : pal.glow, (node * 0.85 + smooth(0.8, 1, t) * 0.65) * lit)
      },
    })
  }
  m.at()
}

export function buildSporeplume(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.45, 1.1, g.spread ?? 0.65)
  const n = ctx.count(24) + 12, rad = H * 0.16 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.09
    const L = H * sLen * rng.range(0.6, 1.05)
    const tip = grassRibbon(ctx, m, [Math.cos(a) * r, 0, Math.sin(a) * r], a, L, H * 0.048, { arch: sp * 0.72, droop: 0.42, glowTip: 0.72, ph })
    if (i % 2 === 0) {
      m.at().bind(0.35, ph)
      for (let k = 0; k < 3; k++) {
        const sa = a + k * 2.1, d = norm([Math.cos(sa) * 0.6, 0.8, Math.sin(sa) * 0.6])
        turned(m, tip, d, H * 0.022, PROFILES.ball, {
          sides: 5, paint: () => m.flex(L * 0.35 * 0.35, 1, ph).skin(0.75, 0.9).ink(pal.tip).glow(pal.glow2, 0.85 * lit),
        })
      }
    }
  }
  m.at()
}

export function buildVelvetsward(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.4, 2.0), sp = mix(0.6, 1.25, g.spread ?? 0.75)
  const R = H * 0.85 * sp, moundH = H * 0.34
  // Grounded mossy turf mound beneath the carpet of micro-blades
  m.at()
  surface(m, ctx.k(16, 8), ctx.k(8, 5), (u, v) => {
    const a = u * TAU, rr = R * Math.sin(v * Math.PI * 0.5), yy = Math.cos(v * Math.PI * 0.5) * moundH * (0.85 + 0.15 * Math.sin(a * 4 + v * 5))
    return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
  }, {
    loop: true,
    paint: (u, v, p) => m.root(p, UP, false).bind(0, 0).flex(0).skin(0.4, 0.35).ink(pal.stemAt(0.2 + (1 - v) * 0.35), ctx.ground(p)).glow(),
  })
  const n = ctx.count(75) + 35
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), q = Math.sqrt((i + 0.5) / n), rr = R * 0.9 * q
    const y0 = Math.max(0, Math.cos(Math.asin(Math.min(0.98, q))) * moundH * 0.68)
    const L = H * sLen * mix(0.68, 0.34, q) * rng.range(0.75, 1.2)
    grassRibbon(ctx, m, [Math.cos(a) * rr, y0, Math.sin(a) * rr], a + rng.range(-0.4, 0.4), L, L * 0.16, {
      arch: 0.42, droop: 0.28, glowTip: 0.55, ph: i * 0.04, sides: 2,
    })
  }
  m.at()
}

export function buildTussockcrown(ctx, m) {
  const { rng, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.55, 1.2, g.spread ?? 0.7)
  const n = ctx.count(42) + 20, rad = H * 0.2 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.15, 0.15), q = (i + 0.5) / n, r = rad * Math.sqrt(q)
    const L = H * sLen * mix(1.05, 0.65, q) * rng.range(0.85, 1.15)
    grassRibbon(ctx, m, [Math.cos(a) * r, 0, Math.sin(a) * r], a, L, H * 0.045, {
      arch: mix(0.35, 1.05, q) * sp, droop: mix(0.25, 0.75, q), ripple: 0.35, glowTip: 0.62, ph: i * 0.06,
    })
  }
  m.at()
}

export function buildKelpprairie(ctx, m) {
  const { rng, g, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.45, 1.1, g.spread ?? 0.65)
  const n = ctx.count(18) + 8, rad = H * 0.16 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n)
    const L = H * sLen * rng.range(0.65, 1.08), W = L * rng.range(0.14, 0.22)
    grassRibbon(ctx, m, [Math.cos(a) * r, 0, Math.sin(a) * r], a, L, W, {
      arch: sp * 0.68, droop: 0.45, ripple: 0.85, glowTip: 0.75, ph: i * 0.11, sides: 4,
    })
  }
  m.at()
}

export function buildTendrilmat(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.4, 2.0), sp = mix(0.55, 1.25, g.spread ?? 0.75)
  const runners = clamp(Math.round(g.arms ?? 6), 4, 10), reach = H * 1.15 * sp
  tuftFeet(ctx, m, H, H * 0.1)
  for (let k = 0; k < runners; k++) {
    const a = k / runners * TAU + rng.range(-0.25, 0.25), pts = []
    for (let j = 0; j <= 8; j++) {
      const t = j / 8, rr = reach * t, aa = a + Math.sin(t * 4 + k) * 0.24
      pts.push([Math.cos(aa) * rr, H * 0.03 * Math.sin(Math.PI * t) + 0.012, Math.sin(aa) * rr])
    }
    m.at()
    tube(m, pts, {
      sides: 5, keepRoot: true, cap: 'round', radius: t => H * 0.022 * (1.1 - t * 0.5),
      paint: t => { const q = pts[Math.round(t * 8)]; m.root(q, UP, false).bind(0, k * 0.15).flex(0).skin(0.45, 0.65).ink(pal.stemAt(0.3 + t * 0.4)).glow(pal.glow, 0.45 * lit) },
    })
    for (let s = 1; s <= 3; s++) {
      const node = pts[s * 2]
      for (let b = 0; b < 4; b++) {
        grassRibbon(ctx, m, node, a + b * 1.57 + s, H * sLen * mix(0.75, 0.42, s / 3), H * 0.045, {
          arch: 0.48, droop: 0.3, glowTip: 0.58, ph: k * 0.15 + s * 0.07, sides: 2,
        })
      }
    }
  }
  m.at()
}

export function buildStargrass(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.4, 2.2), sp = mix(0.45, 1.1, g.spread ?? 0.65)
  const n = ctx.count(16) + 8, rad = H * 0.22 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.1
    const L = H * sLen * rng.range(0.6, 1.08), pts = [], N = ctx.k(10, 5)
    for (let j = 0; j <= N; j++) {
      const t = j / N, drift = Math.sin(t * 4 + ph * 6) * L * 0.12
      pts.push([Math.cos(a) * r + drift, L * t, Math.sin(a) * r + Math.cos(t * 3 + ph * 6) * L * 0.1])
    }
    m.at()
    tube(m, pts, {
      sides: 5, keepRoot: true, cap: 'point', radius: t => H * 0.014 * (1.2 - t * 0.7),
      paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(t * 0.65, ph).flex(0).skin(0.7, 0.72).ink(pal.leafAt(0.2 + t * 0.55)).glow(pal.glow, t * 0.4 * lit) },
    })
    for (let w = 1; w <= 3; w++) {
      const tw = w / 3.4, q = pts[Math.round(tw * N)]
      for (let b = 0; b < 5; b++) {
        grassRibbon(ctx, m, q, a + b / 5 * TAU + w, L * 0.22, L * 0.036, { arch: 0.95, droop: 0.15, glowTip: 0.78, flex: tw * 0.65, ph, sides: 2 })
      }
    }
  }
  m.at()
}

export function buildFenplume(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx, sLen = clamp(g.stemLength ?? 1, 0.35, 2.2), sp = mix(0.4, 1.05, g.spread ?? 0.6)
  const n = ctx.count(18) + 10, rad = H * 0.16 * sp
  tuftFeet(ctx, m, H, rad)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.2, 0.2), r = rad * Math.sqrt((i + 0.5) / n), ph = i * 0.08
    const L = H * sLen * rng.range(0.58, 1.06)
    const tip = grassRibbon(ctx, m, [Math.cos(a) * r, 0, Math.sin(a) * r], a, L, H * 0.036, { arch: sp * 0.55, droop: 0.32, glowTip: 0.45, ph, sides: 2 })
    if (i < n * 0.65) {
      m.at().bind(0.35, ph)
      turned(m, tip, UP, H * 0.055 * rng.range(0.75, 1.25), PROFILES.ball, {
        sides: 6, glass: true,
        paint: v => m.flex(L * 0.35 * 0.35, 1, ph).skin(0.9, 0.85, 0.25).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * v) * lit),
      })
    }
  }
  m.at()
}
