// Brassicas, leafy rosettes and fractal-head vegetable families:
// cabbage (opens like a flower), lettuce, broccoli (fractal heads), cauliflower (fractal curds), artichoke.
import { add, clamp, cross, curve, dirToWorld, dist, frame, GOLDEN, lerp, mad, mix, mul, norm, smooth, sub, TAU, toWorld } from '../core/math.js'
import { surface, turned } from '../core/shapes.js'
import { hang, hash2, leafFrame, mixc, ROOTED_BEAD, ROOTED_CLUB, sealedTube, stalk, starFlower, swingFrom, tint, unifyMotion, UP, veinedLeaf } from './veg.js'

// ---- 11. CABBAGE (vegcabbage) — Cabbages that open like flowers ----

/** One sculpted spoon-cupped veined cabbage petal-leaf in the head frame (+y up). */
function cabbageLeaf(ctx, m, a, tier, R, { open = 0.7, savoy = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx
  // tier: 0 = tall cupped inner glowing heart petal, 1 = broad unfurling outer wrapper leaf.
  const tilt = mix(0.14 + open * 0.28, 0.78 + open * 0.42, tier ** 1.15)
  const lenL = R * mix(0.72, 1.38, tier ** 0.85)
  const maxW = R * mix(0.46, 0.92, tier ** 0.72)
  const cup = mix(0.56, 0.28, tier) * (1.12 - open * 0.28)
  const reflex = (tier > 0.38 ? (tier - 0.38) * 0.52 : 0) + open * 0.24
  const nu = ctx.k(10, 5), nv = ctx.k(12, 6)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    // Start at r = 0 right at the head pivot so leaves never touch the stalk below st.tip.
    const rootT = smooth(0, 0.14, v)
    const w = maxW * (0.04 + 0.96 * Math.sin(Math.PI * Math.min(1, 0.04 + v * 0.96)) ** 0.52) * (0.52 + 0.55 * smooth(0.14, 0.74, v)) * rootT
    const bulge = Math.sin(v * Math.PI) * R * 0.28 * (1 - tier * 0.32)
    const curl = v * v * reflex * lenL * 0.48
    const rad = Math.max(0.001, (Math.sin(tilt) * v * lenL + bulge + curl - (1 - ax * ax) * cup * w * 0.36) * (0.1 + 0.9 * rootT))
    const y = Math.cos(tilt) * v * lenL - v * v * reflex * lenL * 0.22 + (1 - ax * ax) * R * 0.1 * v
    const wrapA = a + s * (w / Math.max(rad, R * 0.2)) * 0.92
    const rfl = Math.sin(s * 9 + v * 12 + seed + a * 3) * ax ** 1.4 * smooth(0.52, 1, v) * R * (0.045 + savoy * 0.045)
    const bl = savoy ? Math.sin(s * 16 + v * 28 + seed) * Math.sin(v * 20 + a * 5) * (1 - ax * 0.3) * savoy * R * 0.036 : 0
    const rr = rad + rfl + bl
    return [Math.cos(wrapA) * rr, Math.max(0, y + rfl * 0.42), Math.sin(wrapA) * rr]
  }, {
    thin: true, paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const mid = 1 - smooth(0, 0.15 * (1.2 - v * 0.5), ax)
      const forkVein = Math.abs(Math.sin((v * 5.5 - ax * 1.15) * Math.PI)) ** 14 * (1 - ax * 0.45) * smooth(0.1, 0.3, v)
      const net = savoy ? Math.abs(Math.sin(u * 26 + v * 18) * Math.sin(v * 22)) ** 6 * savoy * 0.48 : 0
      const vein = clamp(Math.max(mid, forkVein, net))
      const edge = smooth(0.76, 1, Math.max(ax, v))
      const inner = 1 - tier
      const leafCol = mixc(pal.leafAt(clamp(0.12 + inner * 0.44 + v * 0.32)), pal.discAt(clamp(0.35 + v * 0.55)), inner * 0.72 + edge * 0.36)
      const col = mixc(leafCol, pal.rim, vein * 0.6)
      m.root(p, UP, false).skin(0.58 + inner * 0.3, 0.54 + inner * 0.25, inner * 0.24)
        .ink(ctx.mark(col, m.world(p), tier), 0.5 + 0.5 * v)
        .glow(inner > 0.55 ? pal.glow2 : pal.glow, clamp(vein * (0.44 + savoy * 0.35) + edge * (0.35 + inner * 0.4) + inner * (1 - v * 0.4) * 0.55) * lit)
    },
  })
}

/** One complete blooming cabbage head on frame f. */
function cabbageHead(ctx, m, f, R, { nLeaves = 24, open = 0.75, savoy = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Radiant inner cabbage heart bud (pole-safe: sin(b) damps angular modulation cleanly to 0 at poles).
  surface(m, ctx.k(16, 8), ctx.k(10, 5), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const r = R * 0.24 * (1 + 0.08 * Math.sin(a * 5 + seed) * sb)
    return [Math.cos(a) * sb * r, R * 0.22 - Math.cos(b) * R * 0.22, Math.sin(a) * sb * r]
  }, {
    loop: true, paint: (u, v) => m.skin(0.85, 0.9, 0.25).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
  })
  if (open > 0.52) {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + seed, d = norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35])
      turned(m, [Math.cos(a) * R * 0.08, R * 0.3, Math.sin(a) * R * 0.08], d, R * 0.078, ROOTED_CLUB, {
        sides: 5, paint: v => m.skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.5 + 0.5 * v) * lit),
      })
    }
  }
  const n = Math.max(14, ctx.count(nLeaves))
  for (let i = 0; i < n; i++) {
    const tier = i / Math.max(1, n - 1), a = i * GOLDEN + seed
    cabbageLeaf(ctx, m, a, tier, R, { open, savoy, seed: seed + i * 0.7 })
  }
  m.at()
}

export function vegcabbage(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ lotus: 3, savoy: 2.5, tall: 2.3, twin: 2.2 }))
  const a0 = rng.range(0, TAU), savoy = plan === 'savoy' ? rng.range(0.65, 1.0) : rng.chance(0.35) ? 0.45 : 0
  const open = plan === 'savoy' ? rng.range(0.3, 0.55) : rng.range(0.65, 0.98)
  const nLeaves = Math.round(clamp(g.arms ?? 10, 6, 14) * 2.4)

  if (plan === 'tall') {
    const sh = H * 0.54, R = H * 0.42 * (g.tipSize ?? 1)
    const st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.04, sh * 0.5, Math.sin(a0) * H * 0.04], [Math.cos(a0) * H * 0.08, sh, Math.sin(a0) * H * 0.08]], ctx.k(14, 6)),
      H * 0.072, H * 0.046, { f0: 0, f1: 0.22, ph0: 0.1, sides: 10, flare: 0.55, glow: t => [pal.glow, 0.25 * t] })
    cabbageHead(ctx, m, frame(st.tip, st.dir), R, { nLeaves, open, savoy, seed: a0 })
    for (let i = 0; i < 3; i++) {
      const t = mix(0.34, 0.68, i / 2), nd = st.at(t), ba = a0 + i * GOLDEN + 1.2
      const bd = norm([Math.cos(ba) * 0.8, 0.55, Math.sin(ba) * 0.8]), br = R * 0.34
      const hp = mad(nd.p, bd, H * 0.065)
      sealedTube(m, [nd.p, hp], { sides: 6, radius: () => H * 0.018, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.5)).glow() })
      cabbageHead(ctx, m, frame(hp, bd), br, { nLeaves: 14, open: open * 0.6, savoy, seed: a0 + i * 4 })
    }
    unifyMotion(m, 0, H, { maxFlex: 0.28, maxAmp: 0.06, ph: 0.15 })
  } else if (plan === 'twin') {
    const R0 = H * 0.42 * (g.tipSize ?? 1), R1 = H * 0.26 * (g.tipSize ?? 1), R2 = H * 0.22 * (g.tipSize ?? 1)
    const d1 = R0 * 1.1 + R1 * 1.1, d2 = R0 * 1.05 + R2 * 1.05
    const heads = [
      { p: [0, 0, 0], R: R0, sh: H * 0.14, op: open, n: nLeaves },
      { p: [Math.cos(a0) * d1, 0, Math.sin(a0) * d1], R: R1, sh: H * 0.09, op: open * 0.48, n: Math.round(nLeaves * 0.65) },
      { p: [Math.cos(a0 + 2.3) * d2, 0, Math.sin(a0 + 2.3) * d2], R: R2, sh: H * 0.08, op: open * 0.38, n: Math.round(nLeaves * 0.6) },
    ]
    heads.forEach((h, i) => {
      const st = stalk(ctx, m, [h.p, [h.p[0], h.sh * 0.5, h.p[2]], [h.p[0], h.sh, h.p[2]]], h.R * 0.2, h.R * 0.14, { f0: 0, f1: 0.05, ph0: 0.15, sides: 8, flare: 0.5 })
      cabbageHead(ctx, m, frame(st.tip, UP), h.R, { nLeaves: h.n, open: h.op, savoy, seed: a0 + i * 3 })
    })
    unifyMotion(m, 0, H, { maxFlex: 0.24, maxAmp: 0.055, ph: 0.15 })
  } else {
    // Solitary lotus/savoy cabbage: slim hidden neck lets the whole flower-head beat & draw shut cleanly on touch (< 0.6% slip).
    const sh = H * 0.13, R = H * 0.52 * (g.tipSize ?? 1), neck = H * 0.011
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], H * 0.068, neck, {
      f0: 0, f1: 0.04, ph0: 0.1, sides: 9, flare: 0.55,
      radius: t => mix(H * 0.068, H * 0.036, t) * (t > 0.72 ? mix(1, neck / (H * 0.036), smooth(0.72, 1, t)) : 1) * (1 + 0.55 * Math.exp(-t * 14)),
    })
    hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.4, H * 0.07, 0.1), () => {
      cabbageHead(ctx, m, frame(st.tip, UP), R, { nLeaves, open, savoy, seed: a0 })
    })
  }
}

// ---- 12. LETTUCE (veglettuce) — Gossamer broad-topped hyperbolic-frilled rosettes ----

/** One translucent ruffled sea-glass lettuce leaf: broad rounded frilled crest, never a pointed spike. */
function lettuceLeaf(ctx, m, a, tier, R, { kind = 'frill', seed = 0 } = {}) {
  const { pal, lit } = ctx
  const romaine = kind === 'romaine', butter = kind === 'butter'
  const tilt = romaine ? mix(0.08, 0.48, tier ** 1.1) : butter ? mix(0.14, 0.96, tier ** 1.1) : mix(0.12, 1.06, tier ** 1.05)
  const lenL = R * (romaine ? mix(0.8, 1.44, tier ** 0.7) : mix(0.56, 1.28, tier ** 0.8))
  const maxW = R * (romaine ? mix(0.28, 0.48, tier ** 0.6) : butter ? mix(0.46, 0.88, tier ** 0.7) : mix(0.42, 0.86, tier ** 0.72))
  const frill = butter ? 0.24 : romaine ? 0.36 : 1.15
  const rBase = R * mix(0.01, 0.07, tier)
  const nu = ctx.k(butter ? 12 : 18, 6), nv = ctx.k(12, 6)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    // Broad fan-rounded top silhouette (widest near v = 0.75..0.92, rounded softly across the very top margin).
    const roundTop = Math.sin(Math.PI * Math.min(1, 0.04 + v ** 0.66 * 0.96)) ** 0.42
    const w = maxW * roundTop * (0.22 + 0.86 * smooth(0.06, 0.72, v))
    // Rich 2-octave hyperbolic frill along the wide curly upper margin!
    const marginPow = smooth(0.26, 0.96, v) ** 1.15 * (0.45 + 0.55 * Math.max(ax ** 1.2, smooth(0.7, 1, v)))
    const b1 = Math.sin(s * 7.5 + v * 9 + seed) * frill
    const b2 = Math.sin(s * 16 - v * 14 + seed * 1.7) * 0.55 * frill
    const buckle = (b1 + b2) * marginPow * R * 0.135
    const rad = rBase + Math.sin(tilt) * v * lenL + v * v * R * (romaine ? 0.08 : 0.24) - (1 - ax * ax) * w * (romaine ? 0.44 : 0.3) + buckle
    const y = Math.cos(tilt) * v * lenL + buckle * 0.52 + (1 - ax * ax) * R * 0.06 * v
    const ang = a + s * (w / Math.max(rad, R * 0.18)) * 0.88
    return [Math.cos(ang) * rad, Math.max(0.008 * R, y), Math.sin(ang) * rad]
  }, {
    thin: true, paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const mid = 1 - smooth(0, 0.15, ax)
      const vein = Math.abs(Math.sin((v * 6 - ax * 1.3) * Math.PI)) ** 16 * (1 - ax * 0.5)
      const rim = smooth(0.66, 1, Math.max(ax, v))
      const inner = 1 - tier
      const c = mixc(mixc(pal.leafAt(clamp(0.2 + inner * 0.35 + v * 0.35)), pal.rim, Math.max(mid, vein) * 0.52), pal.discAt(0.82), rim * 0.55)
      m.root(p, UP, false).skin(0.88, 0.68, 0.22)
        .ink(ctx.mark(c, m.world(p), v), 0.55 + 0.45 * v)
        .glow(rim > 0.4 ? pal.glow2 : pal.glow, clamp(rim * (butter ? 0.58 : 0.92) + mid * (romaine ? 0.68 : 0.42) + vein * 0.35 + inner * 0.35) * lit)
    },
  })
}

function lettuceHead(ctx, m, f, R, { nLeaves = 28, kind = 'frill', seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  turned(m, [0, 0, 0], UP, R * 0.18, [[0, -0.25], [0.5, 0], [0.95, 0.55], [0.82, 1.3], [0, 1.85]], {
    sides: ctx.sides(10), paint: v => m.skin(0.88, 0.85, 0.2).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * v) * lit),
  })
  const n = Math.max(14, ctx.count(nLeaves))
  for (let i = 0; i < n; i++) lettuceLeaf(ctx, m, i * GOLDEN + seed, i / Math.max(1, n - 1), R, { kind, seed: seed + i * 0.9 })
  m.at()
}

export function veglettuce(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ frill: 3, romaine: 2.5, butter: 2.3, patch: 2.2 }))
  const a0 = rng.range(0, TAU), nLeaves = Math.round(clamp(g.arms ?? 11, 6, 14) * 2.4)

  if (plan === 'patch') {
    const kinds = ['frill', 'butter', 'frill']
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.15, sc = i ? rng.range(0.65, 0.82) : 1.0
      const d = i ? H * 0.56 : 0
      const base = [Math.cos(a) * d, 0, Math.sin(a) * d], R = H * 0.42 * sc * (g.tipSize ?? 1)
      const st = stalk(ctx, m, [base, [base[0], H * 0.04, base[2]], [base[0], H * 0.08 * sc, base[2]]], R * 0.16, R * 0.12, { f0: 0, f1: 0.04, ph0: 0.15, sides: 7, flare: 0.4 })
      lettuceHead(ctx, m, frame(st.tip, UP), R, { nLeaves: Math.round(nLeaves * (i ? 0.65 : 0.9)), kind: kinds[i], seed: a0 + i * 5 })
    }
  } else {
    const sh = H * 0.09, R = H * (plan === 'romaine' ? 0.56 : 0.5) * (g.tipSize ?? 1)
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], R * 0.18, R * 0.12, { f0: 0, f1: 0.04, ph0: 0.15, sides: 8, flare: 0.5 })
    lettuceHead(ctx, m, frame(st.tip, UP), R, { nLeaves, kind: plan, seed: a0 })
  }
  unifyMotion(m, 0, H, { maxFlex: 0.24, maxAmp: 0.075, ph: 0.16 })
}

// ---- 13. BROCCOLI (vegbroccoli) — True recursive fractal floret heads & dense Romanesco spires ----

/** One recursive fractal floret dome (sealed twigs + pole-safe dome + winking buds + pedicelled star flowers). */
function brocFloret(ctx, m, base, dir, R, { depth = 1, seed = 0, bloom = 0.18 } = {}) {
  const { rng, pal, lit } = ctx, f = frame(base, dir)
  if (depth > 0) {
    const k = depth === 1 ? rng.int(3, 5) : 3
    for (let i = 0; i < k; i++) {
      const a = i / k * TAU + seed, tilt = mix(0.32, 0.68, (i + 0.5) / k)
      const sd = norm(add(mul(f.y, Math.cos(tilt)), add(mul(f.x, Math.cos(a) * Math.sin(tilt)), mul(f.z, Math.sin(a) * Math.sin(tilt)))))
      const L = R * rng.range(0.68, 0.94), top = mad(base, sd, L)
      sealedTube(m, [base, lerp(base, top, 0.55), top], {
        sides: 5, cap: 'round', radius: t => R * mix(0.24, 0.15, t),
        paint: t => m.skin(0.4, 0.55).ink(pal.stemAt(clamp(0.45 + t * 0.4)), 0.65 + 0.35 * t).glow(pal.glow, t * 0.25 * lit),
      })
      brocFloret(ctx, m, top, sd, R * rng.range(0.56, 0.72), { depth: depth - 1, seed: seed + i * 2.1, bloom })
    }
    const cTop = mad(base, f.y, R * 0.82)
    sealedTube(m, [base, cTop], { sides: 5, radius: t => R * mix(0.22, 0.15, t), paint: () => m.skin(0.4, 0.55).ink(pal.stemAt(0.7)).glow() })
    brocFloret(ctx, m, cTop, f.y, R * 0.65, { depth: depth - 1, seed: seed + 9.3, bloom })
    return
  }
  // Pole-safe terminal broccoli dome (sb^2 guarantees smooth outward normals at both poles!).
  m.at(f, 1)
  surface(m, ctx.k(10, 6), ctx.k(6, 4), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const bump = 1 + 0.1 * Math.sin(a * 5 + seed) * Math.sin(b * 4) * sb * sb
    return [Math.cos(a) * sb * R * 1.02 * bump, (0.35 - Math.cos(b) * 0.62) * R * bump, Math.sin(a) * sb * R * 1.02 * bump]
  }, {
    loop: true, paint: (u, v) => {
      const cr = 0.5 + 0.5 * Math.sin(u * TAU * 5 + seed) * Math.sin(v * Math.PI * 4)
      m.skin(0.42, 0.52).ink(tint(pal.leafAt(clamp(0.14 + v * 0.42 + cr * 0.14)), 0.86), 0.5 + 0.5 * v).glow(pal.glow, cr * v * 0.34 * lit)
    },
  })
  const nBuds = Math.max(6, ctx.count(10))
  for (let i = 0; i < nBuds; i++) {
    const q = Math.sqrt((i + 0.5) / nBuds), a = i * GOLDEN + seed, el = (1 - q) * Math.PI * 0.46 + 0.08
    const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
    const bp = [d[0] * R * 0.9, (0.35 + d[1] * 0.54) * R, d[2] * R * 0.9]
    const h = hash2(i, Math.round(seed * 19)), isLit = h > 0.62
    if (h > 1 - bloom * 0.4) {
      // Connect popped flower straight into the dome via a sealed pedicel so it NEVER floats!
      const pIn = toWorld(f, mad(bp, d, -R * 0.16)), pOut = toWorld(f, mad(bp, d, R * 0.15)), wd = dirToWorld(f, d)
      m.at()
      sealedTube(m, [pIn, pOut], { sides: 3, radius: () => R * 0.045, paint: () => m.skin(0.5, 0.5).ink(pal.stemAt(0.7)).glow() })
      starFlower(ctx, m, frame(pOut, wd), R * 0.32, { petals: 4, cup: 0.25, reflex: 0.08, glow: 0.95, cone: true, seed: i })
      m.at(f, 1)
    } else {
      turned(m, mad(bp, d, -R * 0.12), d, R * mix(0.25, 0.18, q), ROOTED_BEAD, {
        sides: 4, paint: v => m.skin(0.62, 0.78, 0.15)
          .ink(isLit ? pal.nubAt(0.32 + v * 0.62) : tint(pal.leafAt(0.2 + v * 0.44), 0.9), 0.52 + 0.48 * v)
          .glow(isLit ? pal.glow2 : pal.glow, (isLit ? 0.88 : 0.18) * v * lit),
      })
    }
  }
  m.at()
}

/** Dense recursive Fibonacci spiral fractal pyramid turret (for Romanesco broccoli & fractal cauliflower). */
function fractalTurret(ctx, m, f, R, Hc, { level = 1, nSub = 26, opal = false, seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Core sculpted faceted spire cone embedded slightly below y = 0 so nested sub-turrets always fuse solidly.
  surface(m, ctx.k(level ? 16 : 8, 6), ctx.k(level ? 10 : 5, 4), (u, v) => {
    const a = u * TAU, env = Math.sqrt(smooth(0, 0.1, v)) * (1 - v) ** 0.78
    const rib = 1 + 0.12 * Math.sin(a * 5 + v * 12 + seed) * Math.sin(v * Math.PI)
    const r = R * env * rib
    return [Math.cos(a) * r, mix(-0.08, 1, v) * Hc, Math.sin(a) * r]
  }, {
    loop: true, paint: (u, v, p) => {
      const ridge = 0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 12 + seed)
      const col = opal
        ? mixc(pal.rim, pal.discAt(clamp(0.35 + v * 0.5)), 0.42)
        : mixc(tint(pal.leafAt(clamp(0.14 + v * 0.52)), 0.84), pal.rim, ridge * 0.28 + v * 0.25)
      m.skin(opal ? 0.78 : 0.52, opal ? 0.85 : 0.68, opal ? 0.58 : 0.16)
        .ink(ctx.mark(col, m.world(p), v), 0.5 + 0.5 * v)
        .glow(v > 0.7 ? pal.glow2 : pal.glow, clamp((opal ? 0.22 : 0.12) + smooth(0.5, 1, v) * 0.78 + ridge * 0.16) * lit)
    },
  })
  // Tightly packed golden-angle Fibonacci spiral of interlocking self-similar fractal sub-pyramids!
  const n = Math.max(7, ctx.count(nSub))
  for (let i = 0; i < n; i++) {
    const t = mix(0.06, 0.9, (i + 0.5) / n), a = i * GOLDEN + seed
    const r = R * (1 - t) ** 0.78 * 0.74, y = t * Hc * 0.92
    const p = [Math.cos(a) * r, y, Math.sin(a) * r]
    const out = norm([Math.cos(a) * 0.82, 0.56 + t * 0.48, Math.sin(a) * 0.82])
    const subR = R * mix(0.38, 0.14, t), subH = Hc * mix(0.38, 0.14, t)
    if (level > 0) {
      fractalTurret(ctx, m, frame(toWorld(f, p), dirToWorld(f, out)), subR, subH, { level: level - 1, nSub: 8, opal, seed: seed + i * 1.7 })
      m.at(f, 1)
    } else {
      turned(m, mad(p, out, -subR * 0.18), out, subR * 0.95, [[0, -0.35], [0.7, 0], [0.82, 0.48], [0.46, 1.2], [0, 1.75]], {
        sides: 5, paint: v => {
          const isTip = v > 0.58
          m.skin(opal ? 0.8 : 0.6, opal ? 0.9 : 0.82, opal ? 0.6 : 0.18)
            .ink(opal ? mixc(pal.tip, pal.rim, 1 - v) : pal.nubAt(0.28 + v * 0.68), 0.56 + 0.44 * v)
            .glow(isTip ? pal.glow2 : pal.glow, clamp(0.22 + v * 0.74) * lit)
        },
      })
    }
  }
  m.at()
}

/** Cradling ring of dark arching rib-veined wrapper leaves sweeping cleanly OUTSIDE a cauliflower or Romanesco dome. */
function outerWrapper(ctx, m, base, R, H, { n = 10, spread = 0.65, seed = 0, stalkR = R * 0.2 } = {}) {
  const { pal, lit } = ctx
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + seed + (i % 2 ? 0.16 : 0), outer = i % 2 === 1
    const Ll = H * (outer ? 0.92 : 0.82), W = Ll * 0.38
    const clearR = R * (outer ? 1.12 : 1.02)
    const riseH = H * (outer ? 0.58 : 0.72)
    const flareOut = R * mix(0.22, 0.52, spread) * (outer ? 1.35 : 0.8)
    const nu = ctx.k(7, 4), nv = ctx.k(11, 5)
    m.at()
    surface(m, nu, nv, (u, v) => {
      const s = (u - 0.5) * 2, ax = Math.abs(s)
      const rootT = smooth(0, 0.14, v)
      const w = W * 0.5 * Math.sin(Math.PI * Math.min(1, 0.05 + v * 0.95)) ** 0.52 * (0.42 + 0.65 * smooth(0.18, 0.75, v)) * (0.2 + 0.8 * rootT)
      // Sweep horizontally OUT past clearR underneath the curd BEFORE curving up outside the dome (NEVER pierces curd!).
      const rad = stalkR * 0.55 + clearR * Math.sin(v * Math.PI * 0.58) ** 0.72 + flareOut * v ** 1.7 + (1 - ax * ax) * w * 0.26
      const y = base[1] - R * 0.04 * (1 - v) + riseH * smooth(0.14, 0.95, v) ** 1.15 - (outer ? v ** 2.4 * H * 0.18 : 0)
      const rfl = Math.sin(v * 20 + seed + i * 3 + s * 3) * ax ** 1.5 * smooth(0.35, 1, v) * W * 0.12
      const ang = a + s * (w / Math.max(rad, R * 0.28)) * 0.88
      return [base[0] + Math.cos(ang) * (rad + rfl), Math.max(0.008 * H, y + rfl * 0.35), base[2] + Math.sin(ang) * (rad + rfl)]
    }, {
      thin: true, paint: (u, v, p) => {
        const ax = Math.abs(u - 0.5) * 2
        const mid = 1 - smooth(0, 0.16, ax)
        const rib = Math.abs(Math.sin((v * 7 - ax * 0.95) * Math.PI)) ** 14 * (1 - ax * 0.55) * smooth(0.08, 0.25, v)
        const vStr = Math.max(mid, rib)
        const leafC = tint(pal.leafAt(clamp(0.08 + v * 0.36)), 0.72)
        const col = mixc(leafC, pal.rim, vStr * 0.52)
        m.root(p, UP, false).skin(0.62, 0.62).ink(ctx.mark(col, p, v), 0.52 + 0.48 * v).glow(pal.glow, clamp(vStr * 0.36 + smooth(0.84, 1, ax) * 0.15) * lit)
      },
    })
  }
}

export function vegbroccoli(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ dome: 3, romanesco: 2.5, sprouting: 2.5, twin: 2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.075, 0.045, 0.11)

  if (plan === 'romanesco') {
    const sh = H * 0.16, R = H * 0.44 * (g.tipSize ?? 1), Hc = H * 0.82
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], r0 * 1.1, r0 * 0.85, { f0: 0, f1: 0.08, ph0: 0.1, sides: 9, flare: 0.45 })
    outerWrapper(ctx, m, st.tip, R * 0.88, H * 0.72, { n: 8, spread: g.spread, seed: a0, stalkR: st.r1 })
    fractalTurret(ctx, m, frame(st.tip, UP), R, Hc, { level: 1, nSub: 32, opal: false, seed: a0 })
    unifyMotion(m, 0, H, { maxFlex: 0.24, maxAmp: 0.055, ph: 0.15 })
    return
  }

  const growHead = (baseP, trunkDir, hScale, fBase, ph) => {
    const tH = H * (plan === 'sprouting' ? 0.46 : 0.42) * hScale
    const pts = curve([baseP, add(baseP, mul(trunkDir, tH * 0.5)), add(baseP, mul(trunkDir, tH))], ctx.k(12, 6))
    const tr = stalk(ctx, m, pts, r0 * hScale, r0 * 0.76 * hScale, { f0: fBase, f1: fBase + 0.18, ph0: ph, sides: 10, ribs: 5, flare: fBase ? 0 : 0.5 })
    const nL = plan === 'sprouting' ? 6 : 5
    for (let i = 0; i < nL; i++) {
      const t = mix(0.24, 0.72, i / Math.max(1, nL - 1)), nd = tr.at(t), la = a0 + i * GOLDEN + ph * 6
      const ld = norm([Math.cos(la) * 0.9, 0.22, Math.sin(la) * 0.9]), Ll = H * rng.range(0.32, 0.48) * hScale
      veinedLeaf(ctx, m, leafFrame(nd.p, ld), Ll, Ll * 0.48, {
        shape: 'paddle', serr: 0.06, cup: 0.22, ruffle: 0.22, droop: 0.48, veins: 7, glowVein: 0.3, gloss: 0.65, tone: -0.08, nu: 7, nv: 9, seed: i * 5 + ph * 10,
      })
    }
    const nB = plan === 'sprouting' ? rng.int(7, 9) : Math.round(clamp(g.arms ?? 7, 5, 8))
    for (let i = 0; i < nB; i++) {
      const t = plan === 'sprouting' ? mix(0.55, 1, i / (nB - 1)) : mix(0.74, 1, i / (nB - 1))
      const nd = tr.at(t), center = i === nB - 1 && plan !== 'sprouting'
      const a = a0 + i * GOLDEN + ph * 8
      const tilt = center ? 0.08 : mix(0.32, plan === 'sprouting' ? 0.92 : 0.68, g.spread) * rng.range(0.8, 1.15)
      const bd = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
      const bl = H * (plan === 'sprouting' ? rng.range(0.26, 0.5) : mix(0.32, 0.24, i / nB)) * hScale
      const bTop = mad(nd.p, bd, bl), mid = add(lerp(nd.p, bTop, 0.52), [0, bl * 0.14, 0])
      const br = stalk(ctx, m, curve([nd.p, mid, bTop], ctx.k(10, 5)), nd.r * 0.52, nd.r * 0.32, { f0: nd.flex, f1: nd.flex + 0.2, ph0: nd.phase, sides: 7, flare: 0 })
      const flR = H * (plan === 'sprouting' ? rng.range(0.085, 0.12) : rng.range(0.14, 0.185)) * hScale * (g.tipSize ?? 1)
      brocFloret(ctx, m, br.tip, br.dir, flR, { depth: 1, seed: a0 + i * 3.1, bloom: plan === 'sprouting' ? 0.4 : 0.16 })
    }
  }

  if (plan === 'twin') {
    const forkH = H * 0.18, tr0 = stalk(ctx, m, [[0, 0, 0], [0, forkH * 0.5, 0], [0, forkH, 0]], r0 * 1.25, r0 * 1.05, { f0: 0, f1: 0.08, ph0: 0.1, sides: 10, flare: 0.55 })
    growHead(tr0.tip, norm([Math.cos(a0) * 0.36, 1, Math.sin(a0) * 0.36]), 0.92, tr0.f1, 0.1)
    growHead(tr0.tip, norm([-Math.cos(a0) * 0.44, 1, -Math.sin(a0) * 0.44]), 0.72, tr0.f1, 0.1)
  } else {
    growHead([0, 0, 0], norm([Math.cos(a0) * 0.08, 1, Math.sin(a0) * 0.08]), 1.0, 0, 0.1)
  }
  unifyMotion(m, 0, H, { maxFlex: 0.3, maxAmp: 0.06, ph: 0.15 })
}

// ---- 14. CAULIFLOWER (vegcauliflower) — Luminous opalescent fractal curds ----

/** One recursive opalescent cauliflower curd lobe with strictly pole-safe outward normals! */
function curdLobe(ctx, m, c, dir, R, { level = 1, seed = 0 } = {}) {
  const { pal, lit } = ctx, f = frame(c, dir)
  m.at(f, 1)
  // sb * sb cleanly damps bump to 1 with zero derivative at both poles (0% inward tris, 0 open pole slits!).
  surface(m, ctx.k(level ? 12 : 9, 6), ctx.k(level ? 8 : 6, 4), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const bump = 1 + 0.1 * Math.sin(a * 5 + seed) * Math.sin(b * 4 + seed) * sb * sb
    return [Math.cos(a) * sb * R * bump, (0.2 - Math.cos(b) * 0.78) * R * bump, Math.sin(a) * sb * R * bump]
  }, {
    loop: true, paint: (u, v, p) => {
      const crev = smooth(0.5, -0.5, Math.sin(u * TAU * 5 + seed) * Math.sin(v * Math.PI * 4 + seed)) * Math.sin(v * Math.PI)
      const opal = mixc(pal.tip, pal.rim, 0.4 + 0.4 * (1 - v))
      const col = mixc(opal, pal.discAt(0.45), crev * 0.48)
      m.skin(0.76, 0.84, 0.62)
        .ink(ctx.mark(col, m.world(p), v), 0.62 + 0.38 * v - crev * 0.18)
        .glow(crev > 0.4 ? pal.glow : pal.glow2, clamp(crev * 0.84 + 0.16) * lit)
    },
  })
  if (level > 0) {
    const k = Math.max(5, ctx.count(7))
    for (let i = 0; i < k; i++) {
      const q = Math.sqrt((i + 0.5) / k), a = i * GOLDEN + seed, el = (1 - q) * Math.PI * 0.44 + 0.12
      const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
      // Keep sub-lobes embedded solidly inside the parent curd lobe (0.52 * R).
      const p = [d[0] * R * 0.52, (0.2 + d[1] * 0.48) * R, d[2] * R * 0.52]
      curdLobe(ctx, m, toWorld(f, p), dirToWorld(f, d), R * mix(0.5, 0.38, q), { level: level - 1, seed: seed + i * 2.3 })
      m.at(f, 1)
    }
  }
  m.at()
}

function cauliHead(ctx, m, f, R, H, { kind = 'classic', spread = 0.6, seed = 0, stalkR = R * 0.2 } = {}) {
  const { pal, lit } = ctx
  // Outer protective wrapper leaves curve cleanly OUTSIDE the opalescent cauliflower dome!
  outerWrapper(ctx, m, f.o, R * (kind === 'fractal' ? 0.9 : 0.96), H, { n: kind === 'classic' ? 10 : 8, spread, seed, stalkR })
  if (kind === 'fractal') {
    fractalTurret(ctx, m, f, R * 0.96, R * 1.48, { level: 1, nSub: 26, opal: true, seed })
    return
  }
  // Solid fleshy central curd core dome uniting stalk tip and ALL primary/tiered curd lobes (zero floating!).
  m.at(f, 1)
  surface(m, ctx.k(16, 8), ctx.k(10, 5), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    return [Math.cos(a) * sb * R * 0.64, R * 0.38 - Math.cos(b) * R * 0.46, Math.sin(a) * sb * R * 0.64]
  }, {
    loop: true, paint: (u, v) => m.skin(0.75, 0.8, 0.5).ink(pal.rim, 0.55 + 0.45 * v).glow(pal.glow, 0.45 * lit),
  })
  const tiers = kind === 'tiered' ? 2 : 1
  for (let t = 0; t < tiers; t++) {
    const sc = t ? 0.62 : 1.0, yOff = t ? R * 0.52 : R * 0.1
    const nLobes = t ? 7 : Math.max(9, ctx.count(13))
    for (let i = 0; i < nLobes; i++) {
      const q = Math.sqrt((i + 0.5) / nLobes), a = i * GOLDEN + seed + t * 2, el = (1 - q) * Math.PI * 0.45 + 0.12
      const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
      const p = [d[0] * R * 0.46 * sc, yOff + d[1] * R * 0.36 * sc, d[2] * R * 0.46 * sc]
      curdLobe(ctx, m, toWorld(f, p), dirToWorld(f, d), R * mix(0.46, 0.36, q) * sc, { level: 1, seed: seed + i * 3.1 + t * 9 })
      m.at(f, 1)
    }
  }
  m.at()
}

export function vegcauliflower(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ classic: 3, fractal: 2.8, tiered: 2.2, trio: 2 }))
  const a0 = rng.range(0, TAU)

  if (plan === 'trio') {
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.15, sc = i ? rng.range(0.58, 0.72) : 1.0
      const d = i ? H * 0.56 : 0
      const base = [Math.cos(a) * d, 0, Math.sin(a) * d], R = H * 0.42 * sc * (g.tipSize ?? 1)
      const st = stalk(ctx, m, [base, [base[0], H * 0.06, base[2]], [base[0], H * 0.12 * sc, base[2]]], R * 0.24, R * 0.18, { f0: 0, f1: 0.05, ph0: 0.15, sides: 8, flare: 0.5 })
      cauliHead(ctx, m, frame(st.tip, UP), R, H * sc, { kind: i === 0 ? 'classic' : 'fractal', spread: g.spread, seed: a0 + i * 4, stalkR: st.r1 })
    }
  } else {
    const sh = H * 0.14, R = H * 0.46 * (g.tipSize ?? 1)
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], R * 0.24, R * 0.18, { f0: 0, f1: 0.06, ph0: 0.15, sides: 9, flare: 0.55 })
    cauliHead(ctx, m, frame(st.tip, UP), R, H, { kind: plan, spread: g.spread, seed: a0, stalkR: st.r1 })
  }
  unifyMotion(m, 0, H, { maxFlex: 0.24, maxAmp: 0.055, ph: 0.15 })
}

// ---- 15. ARTICHOKE (vegartichoke) — Armored bract globes & electric silk plumes ----

/** Iconic shingled pinecone-armored artichoke globe dressed down to the stalk collar, bursting into glowing silk plumes. */
function artichokeGlobe(ctx, m, f, R, { open = 0.35, nBracts = 38, seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Fleshy artichoke receptacle ("heart") seated right on y = 0 at st.tip.
  surface(m, ctx.k(18, 8), ctx.k(12, 6), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    return [Math.cos(a) * sb * R * 0.5, R * 0.48 - Math.cos(b) * R * 0.5, Math.sin(a) * sb * R * 0.5]
  }, {
    loop: true, paint: (u, v) => m.skin(0.5, 0.65).ink(pal.stemAt(clamp(0.18 + v * 0.5)), 0.5 + 0.5 * v).glow(pal.glow, smooth(0.65, 1, v) * 0.65 * lit),
  })
  // Layered Fibonacci armor-bracts starting right around the lower receptacle base so no bare ball gap shows.
  const n = Math.max(20, ctx.count(nBracts))
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), a = i * GOLDEN + seed
    const flare = mix(0.36 + open * 0.38, 0.06 + open * 0.56, t ** 0.85)
    // Embed every bract base cleanly inside the receptacle sphere (0.14..0.28 * R).
    const r0 = R * mix(0.1, 0.26, Math.sin(Math.PI * (0.1 + t * 0.78)) ** 0.7) * (1 - t * 0.32)
    const y0 = R * mix(0.01, 0.8, t ** 0.9)
    const bl = R * mix(0.76, 0.6, t), bw = R * mix(0.38, 0.2, t)
    surface(m, 5, 6, (u, v) => {
      const s = (u - 0.5) * 2, ax = Math.abs(s)
      const w = bw * (1 - v ** 1.35) * (0.45 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)))
      const curveOut = Math.sin(v * Math.PI * 0.72) * R * 0.28 * (1 - t * 0.32) + v * v * open * R * 0.36
      const rad = r0 + v * bl * Math.sin(flare) + curveOut - (1 - ax * ax) * w * 0.32
      const y = y0 + v * bl * Math.cos(flare) + (1 - v) * R * 0.03
      const ang = a + s * (w / Math.max(rad, R * 0.18)) * 0.86
      return [Math.cos(ang) * rad, y, Math.sin(ang) * rad]
    }, {
      thin: true, paint: (u, v, p) => {
        const ax = Math.abs(u - 0.5) * 2
        const edge = smooth(0.65, 1, ax), tip = smooth(0.74, 1, v), seam = (1 - v) * 0.55
        const base = mixc(pal.leafAt(clamp(0.1 + t * 0.35 + v * 0.25)), pal.backAt(clamp(0.3 + t * 0.4)), v * 0.55)
        const col = mixc(base, pal.rim, Math.max(edge * 0.55, tip * 0.85))
        m.root(p, UP, false).skin(0.42 + tip * 0.35, 0.72, 0.22 + edge * 0.25)
          .ink(ctx.mark(col, m.world(p), t), 0.52 + 0.48 * v)
          .glow(tip > 0.4 ? pal.glow2 : pal.glow, clamp(tip * 0.95 + edge * 0.38 + seam * 0.42) * lit)
      },
    })
  }
  // Blazing electric thistle silk plume erupting out of opening artichoke heads (sealed tubes, deeply embedded!).
  if (open > 0.22) {
    const nFil = Math.max(16, ctx.count(Math.round(32 + open * 36)))
    const pLen = R * mix(0.5, 1.18, open)
    for (let i = 0; i < nFil; i++) {
      const q = Math.sqrt((i + 0.5) / nFil), a = i * GOLDEN + seed * 2
      const rStart = R * 0.32 * q, spread = q * mix(0.32, 0.92, open)
      const p0 = [Math.cos(a) * rStart, R * 0.66, Math.sin(a) * rStart]
      const p1 = [Math.cos(a) * (rStart + pLen * spread * 0.45), R * 0.72 + pLen * 0.58, Math.sin(a) * (rStart + pLen * spread * 0.45)]
      const p2 = [Math.cos(a) * (rStart + pLen * spread), R * 0.74 + pLen * (1.05 - q * 0.25), Math.sin(a) * (rStart + pLen * spread)]
      sealedTube(m, [p0, p1, p2], {
        sides: 3, cap: 'point', radius: s => R * 0.022 * (1.1 - s * 0.65),
        paint: s => m.skin(0.85, 0.85, 0.2).ink(pal.discAt(clamp(0.35 + s * 0.65))).glow(s > 0.5 ? pal.glow2 : pal.glow, (0.45 + 0.55 * s) * lit),
      })
    }
  }
  m.at()
}

export function vegartichoke(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ candelabra: 3, solitary: 2.5, clump: 2.3, open: 2.2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.032, 0.022, 0.048)

  // Solid basal crown collar uniting all stalks and saw-lobed basal thistle leaves at the ground (zero floating!).
  stalk(ctx, m, [[0, 0, 0], [0, H * 0.025, 0], [0, H * 0.048, 0]], r0 * 1.45, r0 * 1.05, { f0: 0, f1: 0, ph0: 0.1, sides: 10, flare: 0.35 })

  // Dramatic basal rosette of deeply saw-lobed (pinnatifid) arching thistle-artichoke leaves.
  const nBasal = plan === 'solitary' ? 7 : rng.int(6, 9)
  for (let i = 0; i < nBasal; i++) {
    const a = a0 + i / nBasal * TAU + rng.range(-0.18, 0.18)
    const ld = norm([Math.cos(a) * 0.9, 0.46, Math.sin(a) * 0.9]), Ll = H * rng.range(0.38, 0.58)
    const base = [Math.cos(a) * r0 * 0.35, H * 0.015, Math.sin(a) * r0 * 0.35]
    veinedLeaf(ctx, m, leafFrame(base, ld), Ll, Ll * 0.38, {
      shape: 'lance', lobes: 5, lobeDepth: 0.58, serr: 0.12, cup: 0.22, droop: 0.44, veins: 9, glowVein: 0.36, glowEdge: 0.25, gloss: 0.45, pearl: 0.12, tone: -0.05, nu: 8, nv: 13, seed: i * 4,
    })
  }

  if (plan === 'solitary' || plan === 'open') {
    const sh = H * (plan === 'open' ? 0.58 : 0.72), R = H * (plan === 'open' ? 0.34 : 0.28) * (g.tipSize ?? 1)
    // Match basal collar & rosette flex slope to the main stalk with amp = 0 so both base and st.tip have zero sway mismatch.
    unifyMotion(m, 0, H, { maxFlex: 0.24 * H / sh, maxAmp: 0, ph: 0.15 })
    const neck = Math.min(r0 * 0.65, H * 0.014)
    const st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.04, sh * 0.5, Math.sin(a0) * H * 0.04], [Math.cos(a0) * H * 0.06, sh, Math.sin(a0) * H * 0.06]], ctx.k(16, 7)),
      r0 * 1.15, neck, {
        f0: 0, f1: 0.24, ph0: 0.15, sides: 10, ribs: 8, flare: 0.5,
        radius: t => mix(r0 * 1.15, r0 * 0.8, t) * (t > 0.88 ? mix(1, neck / (r0 * 0.8), smooth(0.88, 1, t)) : 1) * (1 + 0.5 * Math.exp(-t * 14)),
        glow: t => [pal.glow, 0.22 * t],
      })
    hang(m, st.tip, st.dir, [st.f1, st.ph1], swingFrom(st.tip, R * 2.0, H * 0.05, st.ph1), () => {
      artichokeGlobe(ctx, m, frame(st.tip, st.dir), R, { open: plan === 'open' ? rng.range(0.75, 1.0) : rng.range(0.45, 0.78), nBracts: 42, seed: a0 })
    })
  } else if (plan === 'clump') {
    const k = rng.int(3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), sc = i === 0 ? 1.0 : rng.range(0.68, 0.88)
      const sh = H * 0.72 * sc, sp = H * mix(0.14, 0.3, g.spread) * (i ? 1 : 0.28)
      const pts = curve([[Math.cos(a) * r0 * 0.4, 0, Math.sin(a) * r0 * 0.4], [Math.cos(a) * sp * 0.6, sh * 0.5, Math.sin(a) * sp * 0.6], [Math.cos(a) * sp, sh, Math.sin(a) * sp]], ctx.k(14, 6))
      const st = stalk(ctx, m, pts, r0 * sc, r0 * 0.68 * sc, { f0: 0, f1: 0.28 * sc, ph0: 0.15, sides: 9, ribs: 7, flare: 0.4 })
      artichokeGlobe(ctx, m, frame(mad(st.tip, st.dir, -H * 0.01), st.dir), H * 0.21 * sc * (g.tipSize ?? 1), { open: i === 0 ? rng.range(0.55, 0.85) : rng.range(0.1, 0.45), nBracts: 34, seed: a0 + i * 3 })
    }
    unifyMotion(m, 0, H, { maxFlex: 0.3, maxAmp: 0.055, ph: 0.15 })
  } else {
    const sh = H * 0.74, st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.03, sh * 0.5, Math.sin(a0) * H * 0.03], [Math.cos(a0) * H * 0.05, sh, Math.sin(a0) * H * 0.05]], ctx.k(16, 7)),
      r0 * 1.15, r0 * 0.72, { f0: 0, f1: 0.26, ph0: 0.15, sides: 10, ribs: 8, flare: 0.5, glow: t => [pal.glow, 0.22 * t] })
    artichokeGlobe(ctx, m, frame(mad(st.tip, st.dir, -H * 0.01), st.dir), H * 0.24 * (g.tipSize ?? 1), { open: rng.range(0.45, 0.82), nBracts: 40, seed: a0 })
    const nArms = Math.round(clamp(g.arms ?? 3, 2, 4))
    for (let i = 0; i < nArms; i++) {
      const t = mix(0.42, 0.74, i / Math.max(1, nArms - 1)), nd = st.at(t)
      const ba = a0 + i / nArms * TAU + 0.5, sp = H * mix(0.18, 0.32, g.spread), bh = H * rng.range(0.18, 0.3)
      const top = [nd.p[0] + Math.cos(ba) * sp, nd.p[1] + bh, nd.p[2] + Math.sin(ba) * sp]
      const mid = [nd.p[0] + Math.cos(ba) * sp * 0.72, nd.p[1] + bh * 0.32, nd.p[2] + Math.sin(ba) * sp * 0.72]
      const armS = stalk(ctx, m, curve([nd.p, mid, top], ctx.k(12, 5)), nd.r * 0.65, nd.r * 0.48, { f0: nd.flex, f1: nd.flex + 0.15, ph0: 0.15, sides: 8, ribs: 6, flare: 0 })
      artichokeGlobe(ctx, m, frame(mad(armS.tip, armS.dir, -H * 0.008), armS.dir), H * rng.range(0.13, 0.17) * (g.tipSize ?? 1), { open: rng.range(0.05, 0.35), nBracts: 28, seed: a0 + i * 5 })
    }
    unifyMotion(m, 0, H, { maxFlex: 0.3, maxAmp: 0.055, ph: 0.15 })
  }
}
