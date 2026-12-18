// Brassicas, leafy rosettes and fractal-head vegetable families:
// cabbage (opens like a flower), lettuce, broccoli (fractal heads), cauliflower (fractal curds), artichoke.
import { add, clamp, cross, curve, dirToWorld, dist, frame, GOLDEN, lerp, mad, mix, mul, norm, rotate, smooth, sub, TAU, toWorld } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { cleanPath, hang, hash2, leafFrame, mixc, ROOTED_BALL, ROOTED_BEAD, seal, stalk, starFlower, swingFrom, tint, UP, veinedLeaf } from './veg.js'

// ---- 11. CABBAGE (vegcabbage) — Cabbages that open like flowers ----

/** One sculpted spoon-cupped veined cabbage petal-leaf in the head frame (+y up). */
function cabbageLeaf(ctx, m, a, tier, R, { open = 0.7, savoy = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx, ca = Math.cos(a), sa = Math.sin(a)
  // tier: 0 = tight glowing inner heart petal, 1 = broad spreading outer wrapper leaf.
  const tilt = mix(0.16 + open * 0.34, 0.92 + open * 0.45, tier ** 1.15)
  const lenL = R * mix(0.56, 1.38, tier ** 0.85)
  const maxW = R * mix(0.42, 0.88, tier ** 0.7)
  const cup = mix(0.52, 0.24, tier) * (1.1 - open * 0.32)
  const reflex = (tier > 0.35 ? (tier - 0.35) * 0.55 : 0) + open * 0.28
  const rBase = R * mix(0.02, 0.1, tier)
  const nu = ctx.k(10, 5), nv = ctx.k(12, 6)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    // Broad round cabbage leaf outline: narrow pale midrib base flaring into a wide spooned hood.
    const w = maxW * (0.14 + 0.86 * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.58) * (0.65 + 0.45 * smooth(0.15, 0.72, v))
    const bulge = Math.sin(v * Math.PI) * R * 0.22 * (1 - tier * 0.35)
    const curl = v * v * reflex * lenL * 0.55
    const rad = rBase + Math.sin(tilt) * v * lenL + bulge + curl - (1 - ax * ax) * cup * w * 0.38
    const y = Math.cos(tilt) * v * lenL - v * v * reflex * lenL * 0.24 + (1 - ax * ax) * R * 0.08 * v
    const wrapA = a + s * (w / Math.max(rad, R * 0.22)) * 0.92
    const rfl = Math.sin(s * 9 + v * 12 + seed + a * 3) * ax ** 1.4 * smooth(0.55, 1, v) * R * (0.045 + savoy * 0.04)
    const bl = savoy ? Math.sin(s * 16 + v * 28 + seed) * Math.sin(v * 20 + a * 5) * (1 - ax * 0.3) * savoy * R * 0.032 : 0
    const rr = rad + rfl + bl
    return [Math.cos(wrapA) * rr, y + rfl * 0.45, Math.sin(wrapA) * rr]
  }, {
    thin: true, paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const mid = 1 - smooth(0, 0.14 * (1.2 - v * 0.5), ax)
      const forkVein = Math.abs(Math.sin((v * 5.5 - ax * 1.15) * Math.PI)) ** 14 * (1 - ax * 0.45) * smooth(0.1, 0.3, v)
      const net = savoy ? Math.abs(Math.sin(u * 26 + v * 18) * Math.sin(v * 22)) ** 6 * savoy * 0.45 : 0
      const vein = clamp(Math.max(mid, forkVein, net))
      const edge = smooth(0.76, 1, Math.max(ax, v))
      const inner = 1 - tier
      const leafCol = mixc(pal.leafAt(clamp(0.14 + (1 - tier) * 0.42 + v * 0.32)), pal.discAt(clamp(0.35 + v * 0.55)), inner * 0.72 + edge * 0.35)
      const col = mixc(leafCol, pal.rim, vein * 0.58)
      m.skin(0.58 + inner * 0.3, 0.52 + inner * 0.25, inner * 0.22)
        .ink(ctx.mark(col, m.world(p), tier), 0.52 + 0.48 * v)
        .glow(inner > 0.55 ? pal.glow2 : pal.glow, clamp(vein * (0.42 + savoy * 0.35) + edge * (0.35 + inner * 0.4) + inner * (1 - v * 0.4) * 0.55) * lit)
    },
  })
}

/** One complete blooming cabbage head on frame f. Call inside hang(). */
function cabbageHead(ctx, m, f, R, { nLeaves = 24, open = 0.75, savoy = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Radiant inner flower-like cabbage heart bud & glowing stamens at the very core!
  surface(m, ctx.k(16, 8), ctx.k(10, 5), (u, v) => {
    const a = u * TAU, b = v * Math.PI, r = R * 0.22 * (1 + 0.08 * Math.sin(a * 5 + seed))
    return [Math.cos(a) * Math.sin(b) * r, R * 0.2 - Math.cos(b) * r * 0.85, Math.sin(a) * Math.sin(b) * r]
  }, {
    loop: true, paint: (u, v) => m.skin(0.85, 0.9, 0.25).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit),
  })
  if (open > 0.55) {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + seed, d = norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35])
      turned(m, [Math.cos(a) * R * 0.08, R * 0.26, Math.sin(a) * R * 0.08], d, R * 0.075, [[0, -0.4], ...PROFILES.club], {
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
  const open = plan === 'savoy' ? rng.range(0.28, 0.52) : rng.range(0.65, 1.0)
  const nLeaves = Math.round(clamp(g.arms ?? 10, 6, 14) * 2.4)

  if (plan === 'tall') {
    const sh = H * 0.54, R = H * 0.42 * (g.tipSize ?? 1)
    const st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.04, sh * 0.5, Math.sin(a0) * H * 0.04], [Math.cos(a0) * H * 0.08, sh, Math.sin(a0) * H * 0.08]], ctx.k(14, 6)),
      H * 0.075, H * 0.052, { f0: 0, f1: 0.22, ph0: 0.1, sides: 10, flare: 0.55, glow: t => [pal.glow, 0.25 * t] })
    hang(m, st.tip, st.dir, [st.f1, st.ph1], swingFrom(st.tip, R * 1.4, H * 0.08, 0.1), () => {
      cabbageHead(ctx, m, frame(st.tip, st.dir), R, { nLeaves, open, savoy, seed: a0 })
    })
    // Small side rosette cabbages budding out along the trunk.
    for (let i = 0; i < 3; i++) {
      const t = mix(0.38, 0.72, i / 2), nd = st.at(t), ba = a0 + i * GOLDEN + 1.2
      const bd = norm([Math.cos(ba) * 0.8, 0.55, Math.sin(ba) * 0.8]), br = R * 0.36
      const hp = mad(nd.p, bd, H * 0.06)
      hang(m, nd.p, bd, [nd.flex, nd.phase], swingFrom(nd.p, br * 1.4, H * 0.05, 0.2 + i * 0.2), () => {
        tube(m, [nd.p, hp], { keepRoot: true, sides: 6, radius: () => H * 0.02, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.5)).glow() })
        cabbageHead(ctx, m, frame(hp, bd), br, { nLeaves: 14, open: open * 0.65, savoy, seed: a0 + i * 4 })
      })
    }
  } else if (plan === 'twin') {
    const heads = [
      { p: [0, 0, 0], R: H * 0.44 * (g.tipSize ?? 1), sh: H * 0.14, op: open, n: nLeaves },
      { p: [Math.cos(a0) * H * 0.46, 0, Math.sin(a0) * H * 0.46], R: H * 0.28 * (g.tipSize ?? 1), sh: H * 0.09, op: open * 0.45, n: Math.round(nLeaves * 0.65) },
      { p: [Math.cos(a0 + 2.3) * H * 0.42, 0, Math.sin(a0 + 2.3) * H * 0.42], R: H * 0.24 * (g.tipSize ?? 1), sh: H * 0.08, op: open * 0.35, n: Math.round(nLeaves * 0.6) },
    ]
    heads.forEach((h, i) => {
      const st = stalk(ctx, m, [h.p, [h.p[0], h.sh * 0.5, h.p[2]], [h.p[0], h.sh, h.p[2]]], h.R * 0.24, h.R * 0.18, { f0: 0, f1: 0.06, ph0: i * 0.2, sides: 8, flare: 0.5 })
      hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, h.R * 1.3, H * 0.06, i * 0.2), () => {
        cabbageHead(ctx, m, frame(st.tip, UP), h.R, { nLeaves: h.n, open: h.op, savoy, seed: a0 + i * 3 })
      })
    })
  } else {
    const sh = H * 0.14, R = H * 0.52 * (g.tipSize ?? 1)
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], R * 0.22, R * 0.16, { f0: 0, f1: 0.06, ph0: 0.1, sides: 9, flare: 0.6 })
    hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.4, H * 0.08, 0.1), () => {
      cabbageHead(ctx, m, frame(st.tip, UP), R, { nLeaves, open, savoy, seed: a0 })
    })
  }
}

// ---- 12. LETTUCE (veglettuce) — Gossamer hyperbolic-frilled rosettes ----

/** One translucent ruffled sea-glass lettuce leaf in the rosette frame. */
function lettuceLeaf(ctx, m, a, tier, R, { kind = 'frill', seed = 0 } = {}) {
  const { pal, lit } = ctx
  const romaine = kind === 'romaine', butter = kind === 'butter'
  const tilt = romaine ? mix(0.08, 0.52, tier ** 1.1) : butter ? mix(0.18, 1.05, tier ** 1.1) : mix(0.14, 1.18, tier ** 1.05)
  const lenL = R * (romaine ? mix(0.75, 1.42, tier ** 0.7) : mix(0.48, 1.24, tier ** 0.8))
  const maxW = R * (romaine ? mix(0.24, 0.42, tier ** 0.6) : butter ? mix(0.38, 0.78, tier ** 0.7) : mix(0.32, 0.74, tier ** 0.75))
  const frill = butter ? 0.18 : romaine ? 0.35 : 1.0
  const rBase = R * mix(0.02, 0.1, tier)
  const nu = ctx.k(butter ? 10 : 16, 6), nv = ctx.k(12, 6)
  surface(m, nu, nv, (u, v) => {
    const s = (u - 0.5) * 2, ax = Math.abs(s)
    const w = maxW * (0.12 + 0.88 * Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94)) ** 0.55) * (0.55 + 0.55 * smooth(0.2, 0.8, v))
    const edgePow = smooth(0.28, 1, v) ** 1.3 * (0.35 + 0.65 * ax ** 1.4)
    const b1 = Math.sin(s * 7 + v * 8 + seed) * frill
    const b2 = Math.sin(s * 15 - v * 13 + seed * 1.7) * 0.52 * frill
    const buckle = (b1 + b2) * edgePow * R * 0.12
    const rad = rBase + Math.sin(tilt) * v * lenL + v * v * R * (romaine ? 0.08 : 0.28) - (1 - ax * ax) * w * (romaine ? 0.42 : 0.25) + buckle
    const y = Math.cos(tilt) * v * lenL + buckle * 0.55
    const ang = a + s * (w / Math.max(rad, R * 0.18)) * 0.9
    return [Math.cos(ang) * rad, Math.max(0.008 * R, y), Math.sin(ang) * rad]
  }, {
    thin: true, paint: (u, v, p) => {
      const ax = Math.abs(u - 0.5) * 2
      const mid = 1 - smooth(0, 0.15, ax)
      const vein = Math.abs(Math.sin((v * 6 - ax * 1.3) * Math.PI)) ** 16 * (1 - ax * 0.5)
      const rim = smooth(0.68, 1, Math.max(ax, v))
      const inner = 1 - tier
      const c = mixc(mixc(pal.leafAt(clamp(0.22 + inner * 0.35 + v * 0.35)), pal.rim, Math.max(mid, vein) * 0.52), pal.discAt(0.82), rim * 0.55)
      m.skin(0.88, 0.68, 0.22)
        .ink(ctx.mark(c, m.world(p), v), 0.55 + 0.45 * v)
        .glow(rim > 0.4 ? pal.glow2 : pal.glow, clamp(rim * (butter ? 0.55 : 0.9) + mid * (romaine ? 0.68 : 0.42) + vein * 0.35 + inner * 0.35) * lit)
    },
  })
}

function lettuceHead(ctx, m, f, R, { nLeaves = 28, kind = 'frill', seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Crisp glowing pale heart core.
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
  const a0 = rng.range(0, TAU), nLeaves = Math.round(clamp(g.arms ?? 11, 6, 14) * 2.5)

  if (plan === 'patch') {
    const kinds = ['frill', 'butter', 'frill']
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.15, d = i ? H * 0.42 : 0, sc = i ? rng.range(0.65, 0.82) : 1.0
      const base = [Math.cos(a) * d, 0, Math.sin(a) * d], R = H * 0.44 * sc * (g.tipSize ?? 1)
      const st = stalk(ctx, m, [base, [base[0], H * 0.04, base[2]], [base[0], H * 0.08 * sc, base[2]]], R * 0.16, R * 0.12, { f0: 0, f1: 0.04, ph0: i * 0.25, sides: 7, flare: 0.4 })
      hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.3, H * 0.09, i * 0.25), () => {
        lettuceHead(ctx, m, frame(st.tip, UP), R, { nLeaves: Math.round(nLeaves * (i ? 0.65 : 0.9)), kind: kinds[i], seed: a0 + i * 5 })
      })
    }
  } else {
    const sh = H * 0.09, R = H * (plan === 'romaine' ? 0.56 : 0.5) * (g.tipSize ?? 1)
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], R * 0.18, R * 0.13, { f0: 0, f1: 0.04, ph0: 0.1, sides: 8, flare: 0.5 })
    hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.35, H * 0.1, 0.1), () => {
      lettuceHead(ctx, m, frame(st.tip, UP), R, { nLeaves, kind: plan, seed: a0 })
    })
  }
}

// ---- 13. BROCCOLI (vegbroccoli) — True recursive fractal floret heads ----

/** One recursive fractal floret dome (tertiary twigs + dense dome + winking glowing buds + tiny star flowers). Call inside hang(). */
function brocFloret(ctx, m, base, dir, R, { depth = 1, seed = 0, bloom = 0.18 } = {}) {
  const { rng, pal, lit } = ctx, f = frame(base, dir)
  if (depth > 0) {
    // Self-similar sub-floret twigs radiating into a tight domed umbrella.
    const k = depth === 1 ? rng.int(3, 5) : 3
    for (let i = 0; i < k; i++) {
      const a = i / k * TAU + seed, tilt = mix(0.32, 0.68, (i + 0.5) / k)
      const sd = norm(add(mul(f.y, Math.cos(tilt)), add(mul(f.x, Math.cos(a) * Math.sin(tilt)), mul(f.z, Math.sin(a) * Math.sin(tilt)))))
      const L = R * rng.range(0.68, 0.95), top = mad(base, sd, L)
      tube(m, [base, lerp(base, top, 0.55), top], {
        keepRoot: true, sides: 5, cap: 'round', radius: t => R * mix(0.24, 0.15, t),
        paint: t => m.skin(0.4, 0.55).ink(pal.stemAt(clamp(0.45 + t * 0.4)), 0.65 + 0.35 * t).glow(pal.glow, t * 0.25 * lit),
      })
      brocFloret(ctx, m, top, sd, R * rng.range(0.56, 0.72), { depth: depth - 1, seed: seed + i * 2.1, bloom })
    }
    // Center crown sub-floret.
    const cTop = mad(base, f.y, R * 0.82)
    tube(m, [base, cTop], { keepRoot: true, sides: 5, radius: t => R * mix(0.22, 0.15, t), paint: () => m.skin(0.4, 0.55).ink(pal.stemAt(0.7)).glow() })
    brocFloret(ctx, m, cTop, f.y, R * 0.65, { depth: depth - 1, seed: seed + 9.3, bloom })
    return
  }
  // Terminal cauliflower/broccoli dome packed with tiny sculpted glowing flower buds.
  m.at(f, 1)
  surface(m, ctx.k(10, 6), ctx.k(6, 4), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const bump = 1 + 0.14 * Math.sin(a * 5 + seed) * Math.sin(b * 4)
    return [Math.cos(a) * sb * R * 1.02 * bump, (0.35 - Math.cos(b) * 0.62) * R * bump, Math.sin(a) * sb * R * 1.02 * bump]
  }, {
    loop: true, paint: (u, v) => {
      const cr = 0.5 + 0.5 * Math.sin(u * TAU * 5 + seed) * Math.sin(v * Math.PI * 4)
      m.skin(0.45, 0.55).ink(pal.leafAt(clamp(0.18 + v * 0.45 + cr * 0.15)), 0.5 + 0.5 * v).glow(pal.glow, cr * v * 0.32 * lit)
    },
  })
  const nBuds = Math.max(7, ctx.count(14))
  for (let i = 0; i < nBuds; i++) {
    const q = Math.sqrt((i + 0.5) / nBuds), a = i * GOLDEN + seed, el = (1 - q) * Math.PI * 0.46 + 0.08
    const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
    const bp = [d[0] * R * 0.92, (0.35 + d[1] * 0.56) * R, d[2] * R * 0.92]
    const h = hash2(i, Math.round(seed * 19)), isLit = h > 0.55
    if (h > 1 - bloom * 0.4) {
      starFlower(ctx, m, frame(toWorld(f, mad(bp, d, R * 0.14)), dirToWorld(f, d)), R * 0.32, { petals: 4, cup: 0.25, reflex: 0.08, glow: 0.95, cone: false, seed: i })
      m.at(f, 1)
    } else {
      turned(m, bp, d, R * mix(0.24, 0.17, q), ROOTED_BEAD, {
        sides: 4, paint: v => m.skin(0.65, 0.8, 0.15).ink(isLit ? pal.nubAt(0.35 + v * 0.6) : pal.leafAt(0.25 + v * 0.45), 0.55 + 0.45 * v).glow(isLit ? pal.glow2 : pal.glow, (isLit ? 0.85 : 0.2) * v * lit),
      })
    }
  }
  m.at()
}

/** Recursive Fibonacci spiral fractal turret (for Romanesco broccoli & fractal cauliflower). Call inside hang(). */
function fractalTurret(ctx, m, f, R, Hc, { level = 1, nSub = 14, opal = false, seed = 0 } = {}) {
  const { pal, lit } = ctx
  m.at(f, 1)
  // Core sculpted spire cone (smoothly closed at base and apex).
  surface(m, ctx.k(level ? 14 : 8, 6), ctx.k(level ? 10 : 5, 4), (u, v) => {
    const a = u * TAU, r = R * Math.sqrt(smooth(0, 0.08, v)) * (1 - v) ** 0.82 * (1 + 0.08 * Math.sin(a * 5 + v * 10 + seed))
    return [Math.cos(a) * r, v * Hc, Math.sin(a) * r]
  }, {
    loop: true, paint: (u, v, p) => {
      const col = opal ? mixc(pal.rim, pal.discAt(clamp(0.35 + v * 0.5)), 0.45) : pal.leafAt(clamp(0.22 + v * 0.58))
      m.skin(opal ? 0.78 : 0.55, opal ? 0.85 : 0.65, opal ? 0.58 : 0.12)
        .ink(ctx.mark(col, m.world(p), v), 0.55 + 0.45 * v)
        .glow(v > 0.72 ? pal.glow2 : pal.glow, clamp((opal ? 0.22 : 0.12) + smooth(0.55, 1, v) * 0.75) * lit)
    },
  })
  // Golden-angle Fibonacci spiral of self-similar sub-turrets wrapping the cone.
  const n = Math.max(6, ctx.count(nSub))
  for (let i = 0; i < n; i++) {
    const t = mix(0.08, 0.9, i / Math.max(1, n - 1)), a = i * GOLDEN + seed
    const r = R * (1 - t) ** 0.82 * 0.86, y = t * Hc * 0.95
    const p = [Math.cos(a) * r, y, Math.sin(a) * r]
    const out = norm([Math.cos(a) * 0.85, 0.58 + t * 0.45, Math.sin(a) * 0.85])
    const subR = R * mix(0.34, 0.15, t), subH = Hc * mix(0.34, 0.15, t)
    if (level > 0) {
      fractalTurret(ctx, m, frame(toWorld(f, p), dirToWorld(f, out)), subR, subH, { level: level - 1, nSub: 7, opal, seed: seed + i * 1.7 })
      m.at(f, 1)
    } else {
      turned(m, p, out, subR * 0.9, [[0, -0.25], [0.65, 0], [0.82, 0.45], [0.45, 1.15], [0, 1.65]], {
        sides: 5, paint: v => {
          const isTip = v > 0.6
          m.skin(opal ? 0.8 : 0.6, opal ? 0.9 : 0.8, opal ? 0.6 : 0.15)
            .ink(opal ? mixc(pal.tip, pal.rim, 1 - v) : pal.nubAt(0.3 + v * 0.65), 0.6 + 0.4 * v)
            .glow(isTip ? pal.glow2 : pal.glow, clamp(0.25 + v * 0.7) * lit)
        },
      })
    }
  }
  m.at()
}

export function vegbroccoli(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ dome: 3, romanesco: 2.5, sprouting: 2.5, twin: 2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.075, 0.045, 0.11)

  if (plan === 'romanesco') {
    const sh = H * 0.18, R = H * 0.42 * (g.tipSize ?? 1), Hc = H * 0.78
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], r0 * 1.1, r0 * 0.85, { f0: 0, f1: 0.08, ph0: 0.1, sides: 9, flare: 0.45 })
    hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, Hc, H * 0.08, 0.1), () => {
      // Cradling outer wrapper leaves around the fractal Romanesco spire.
      for (let i = 0; i < 8; i++) {
        const a = a0 + i / 8 * TAU, ld = norm([Math.cos(a) * 0.88, 0.52, Math.sin(a) * 0.88])
        veinedLeaf(ctx, m, leafFrame(mad(st.tip, [Math.cos(a), 0, Math.sin(a)], r0 * 0.5), ld), H * 0.55, H * 0.22, {
          shape: 'paddle', cup: 0.24, ruffle: 0.25, droop: 0.28, veins: 7, glowVein: 0.32, tone: -0.1, nu: 7, nv: 9, seed: i * 3,
        })
      }
      fractalTurret(ctx, m, frame(st.tip, UP), R, Hc, { level: 1, nSub: 22, opal: false, seed: a0 })
    })
    return
  }

  // Classic dome, twin, or tall purple-sprouting fractal broccoli!
  const growHead = (baseP, trunkDir, hScale, fBase, ph) => {
    const tH = H * (plan === 'sprouting' ? 0.46 : 0.42) * hScale
    const pts = curve([baseP, add(baseP, mul(trunkDir, tH * 0.5)), add(baseP, mul(trunkDir, tH))], ctx.k(12, 6))
    const tr = stalk(ctx, m, pts, r0 * hScale, r0 * 0.76 * hScale, { f0: fBase, f1: fBase + 0.18, ph0: ph, sides: 10, ribs: 5, flare: fBase ? 0 : 0.5 })
    // Broad waxy paddle leaves sprouting from the lower fleshy stalk.
    const nL = plan === 'sprouting' ? 6 : 5
    for (let i = 0; i < nL; i++) {
      const t = mix(0.24, 0.72, i / Math.max(1, nL - 1)), nd = tr.at(t), la = a0 + i * GOLDEN + ph * 6
      const ld = norm([Math.cos(la) * 0.88, 0.45, Math.sin(la) * 0.88]), Ll = H * rng.range(0.32, 0.48) * hScale
      hang(m, nd.p, ld, [nd.flex, nd.phase], swingFrom(nd.p, Ll, Ll * 0.16, ph + i * 0.13), () => {
        veinedLeaf(ctx, m, leafFrame(nd.p, ld), Ll, Ll * 0.46, {
          shape: 'paddle', serr: 0.06, cup: 0.22, ruffle: 0.2, droop: 0.34, veins: 7, glowVein: 0.3, gloss: 0.65, tone: -0.08, nu: 7, nv: 9, seed: i * 5 + ph * 10,
        })
      })
    }
    // Radiating thick umbrella branches each ending in a recursive fractal floret crown.
    const nB = plan === 'sprouting' ? rng.int(7, 10) : Math.round(clamp(g.arms ?? 7, 5, 9))
    for (let i = 0; i < nB; i++) {
      const t = plan === 'sprouting' ? mix(0.55, 1, i / (nB - 1)) : mix(0.74, 1, i / (nB - 1))
      const nd = tr.at(t), center = i === nB - 1 && plan !== 'sprouting'
      const a = a0 + i * GOLDEN + ph * 8
      const tilt = center ? 0.08 : mix(0.32, plan === 'sprouting' ? 0.92 : 0.68, g.spread) * rng.range(0.8, 1.15)
      const bd = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
      const bl = H * (plan === 'sprouting' ? rng.range(0.26, 0.5) : mix(0.32, 0.24, i / nB)) * hScale
      const bTop = mad(nd.p, bd, bl), mid = add(lerp(nd.p, bTop, 0.52), [0, bl * 0.14, 0])
      const br = stalk(ctx, m, curve([nd.p, mid, bTop], ctx.k(10, 5)), nd.r * 0.52, nd.r * 0.32, { f0: nd.flex, f1: nd.flex + 0.2, ph0: nd.phase, sides: 7, flare: 0 })
      const flR = H * (plan === 'sprouting' ? rng.range(0.085, 0.12) : rng.range(0.14, 0.19)) * hScale * (g.tipSize ?? 1)
      hang(m, br.tip, br.dir, [br.f1, br.ph1], swingFrom(br.tip, flR * 1.8, H * 0.06, ph + i * 0.11), () => {
        brocFloret(ctx, m, br.tip, br.dir, flR, { depth: 1, seed: a0 + i * 3.1, bloom: plan === 'sprouting' ? 0.4 : 0.16 })
      })
    }
  }

  if (plan === 'twin') {
    const forkH = H * 0.18, tr0 = stalk(ctx, m, [[0, 0, 0], [0, forkH * 0.5, 0], [0, forkH, 0]], r0 * 1.25, r0 * 1.05, { f0: 0, f1: 0.08, ph0: 0.1, sides: 10, flare: 0.55 })
    growHead(tr0.tip, norm([Math.cos(a0) * 0.36, 1, Math.sin(a0) * 0.36]), 0.92, tr0.f1, 0.1)
    growHead(tr0.tip, norm([-Math.cos(a0) * 0.44, 1, -Math.sin(a0) * 0.44]), 0.72, tr0.f1, 0.1)
  } else {
    growHead([0, 0, 0], norm([Math.cos(a0) * 0.08, 1, Math.sin(a0) * 0.08]), 1.0, 0, 0.1)
  }
}

// ---- 14. CAULIFLOWER (vegcauliflower) — Luminous opalescent fractal curds ----

/** One recursive opalescent cauliflower curd lobe built of packed Fibonacci pearl sub-curds. Call inside hang(). */
function curdLobe(ctx, m, c, dir, R, { level = 1, seed = 0 } = {}) {
  const { pal, lit } = ctx, f = frame(c, dir)
  m.at(f, 1)
  surface(m, ctx.k(level ? 12 : 9, 6), ctx.k(level ? 8 : 6, 4), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const bump = 1 + 0.12 * Math.sin(a * 5 + seed) * Math.sin(b * 4 + seed)
    return [Math.cos(a) * sb * R * bump, (0.2 - Math.cos(b) * 0.78) * R * bump, Math.sin(a) * sb * R * bump]
  }, {
    loop: true, paint: (u, v, p) => {
      const crev = smooth(0.5, -0.5, Math.sin(u * TAU * 5 + seed) * Math.sin(v * Math.PI * 4 + seed))
      const opal = mixc(pal.tip, pal.rim, 0.4 + 0.4 * (1 - v))
      const col = mixc(opal, pal.discAt(0.45), crev * 0.45)
      m.skin(0.76, 0.82, 0.62)
        .ink(ctx.mark(col, m.world(p), v), 0.62 + 0.38 * v - crev * 0.18)
        .glow(crev > 0.45 ? pal.glow : pal.glow2, clamp(crev * 0.82 + 0.15) * lit)
    },
  })
  if (level > 0) {
    const k = Math.max(5, ctx.count(7))
    for (let i = 0; i < k; i++) {
      const q = Math.sqrt((i + 0.5) / k), a = i * GOLDEN + seed, el = (1 - q) * Math.PI * 0.44 + 0.12
      const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
      const p = [d[0] * R * 0.62, (0.2 + d[1] * 0.55) * R, d[2] * R * 0.62]
      curdLobe(ctx, m, toWorld(f, p), dirToWorld(f, d), R * mix(0.5, 0.36, q), { level: level - 1, seed: seed + i * 2.3 })
      m.at(f, 1)
    }
  }
  m.at()
}

/** Cradling ring of long arching dark rib-veined cauliflower wrapper leaves around radius R. Call inside hang(). */
function cauliWrapper(ctx, m, base, R, H, { n = 10, spread = 0.65, seed = 0 } = {}) {
  const { pal } = ctx
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + seed + (i % 2 ? 0.14 : 0), outer = i % 2 === 1
    const tilt = outer ? mix(0.65, 1.05, spread) : mix(0.32, 0.58, spread)
    const ld = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const p0 = add(base, [Math.cos(a) * R * 0.12, -R * 0.02, Math.sin(a) * R * 0.12])
    const Ll = H * (outer ? 0.88 : 0.78)
    veinedLeaf(ctx, m, leafFrame(p0, ld), Ll, Ll * 0.36, {
      shape: 'paddle', cup: 0.3, curl: 0.3, droop: outer ? 0.32 : 0.14, ruffle: 0.24, veins: 8,
      glowVein: 0.34, glowEdge: 0.14, gloss: 0.62, tone: -0.14, baseCol: (u, v) => tint(pal.leafAt(clamp(0.08 + v * 0.35)), 0.72), nu: 7, nv: 10, seed: seed + i * 3,
    })
  }
}

function cauliHead(ctx, m, f, R, H, { kind = 'classic', spread = 0.6, seed = 0 } = {}) {
  cauliWrapper(ctx, m, f.o, R, H, { n: kind === 'classic' ? 10 : 8, spread, seed })
  if (kind === 'fractal') {
    fractalTurret(ctx, m, f, R * 0.96, R * 1.48, { level: 1, nSub: 20, opal: true, seed })
    return
  }
  m.at(f, 1)
  const tiers = kind === 'tiered' ? 2 : 1
  for (let t = 0; t < tiers; t++) {
    const sc = t ? 0.58 : 1.0, yOff = t ? R * 0.62 : R * 0.08
    const nLobes = t ? 7 : Math.max(9, ctx.count(13))
    for (let i = 0; i < nLobes; i++) {
      const q = Math.sqrt((i + 0.5) / nLobes), a = i * GOLDEN + seed + t * 2, el = (1 - q) * Math.PI * 0.45 + 0.1
      const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]
      const p = [d[0] * R * 0.52 * sc, yOff + d[1] * R * 0.38 * sc, d[2] * R * 0.52 * sc]
      curdLobe(ctx, m, toWorld(f, p), dirToWorld(f, d), R * mix(0.46, 0.32, q) * sc, { level: 1, seed: seed + i * 3.1 + t * 9 })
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
      const a = a0 + i * 2.15, d = i ? H * 0.44 : 0, sc = i ? rng.range(0.58, 0.72) : 1.0
      const base = [Math.cos(a) * d, 0, Math.sin(a) * d], R = H * 0.42 * sc * (g.tipSize ?? 1)
      const st = stalk(ctx, m, [base, [base[0], H * 0.06, base[2]], [base[0], H * 0.12 * sc, base[2]]], R * 0.24, R * 0.18, { f0: 0, f1: 0.05, ph0: i * 0.22, sides: 8, flare: 0.5 })
      hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.4, H * 0.06, i * 0.22), () => {
        cauliHead(ctx, m, frame(st.tip, UP), R, H * sc, { kind: i === 0 ? 'classic' : 'fractal', spread: g.spread, seed: a0 + i * 4 })
      })
    }
  } else {
    const sh = H * 0.14, R = H * 0.46 * (g.tipSize ?? 1)
    const st = stalk(ctx, m, [[0, 0, 0], [0, sh * 0.5, 0], [0, sh, 0]], R * 0.24, R * 0.18, { f0: 0, f1: 0.06, ph0: 0.1, sides: 9, flare: 0.55 })
    hang(m, st.tip, UP, [st.f1, st.ph1], swingFrom(st.tip, R * 1.4, H * 0.07, 0.1), () => {
      cauliHead(ctx, m, frame(st.tip, UP), R, H, { kind: plan, spread: g.spread, seed: a0 })
    })
  }
}

// ---- 15. ARTICHOKE (vegartichoke) — Armored bract globes & electric silk plumes ----

/** Iconic shingled pinecone-armored artichoke globe, optionally bursting at the apex into a blazing silk plume! Call inside hang(). */
function artichokeGlobe(ctx, m, f, R, { open = 0.35, nBracts = 34, seed = 0 } = {}) {
  const { rng, pal, lit } = ctx
  m.at(f, 1)
  // Fleshy artichoke receptacle ("heart") seated on the stalk top (solid closed globe).
  surface(m, ctx.k(18, 8), ctx.k(12, 6), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    return [Math.cos(a) * sb * R * 0.52, R * 0.48 - Math.cos(b) * R * 0.52, Math.sin(a) * sb * R * 0.52]
  }, {
    loop: true, paint: (u, v) => m.skin(0.5, 0.65).ink(pal.stemAt(clamp(0.18 + v * 0.5)), 0.5 + 0.5 * v).glow(pal.glow, smooth(0.65, 1, v) * 0.65 * lit),
  })
  // Layered Fibonacci armor-bracts spiraling from base to crown.
  const n = Math.max(18, ctx.count(nBracts))
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), a = i * GOLDEN + seed
    const flare = mix(0.28 + open * 0.45, 0.04 + open * 0.58, t ** 0.85)
    const r0 = R * mix(0.18, 0.36, Math.sin(Math.PI * (0.1 + t * 0.78)) ** 0.7) * (1 - t * 0.35)
    const y0 = R * mix(0.02, 0.84, t ** 0.92)
    const bl = R * mix(0.72, 0.58, t), bw = R * mix(0.36, 0.2, t)
    surface(m, 5, 6, (u, v) => {
      const s = (u - 0.5) * 2, ax = Math.abs(s)
      // Broad fleshy triangular-shield bract narrowing to a sharp glowing spine tip.
      const w = bw * (1 - v ** 1.35) * (0.45 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.18 + v * 0.82)))
      const curveOut = Math.sin(v * Math.PI * 0.7) * R * 0.24 * (1 - t * 0.35) + v * v * open * R * 0.38
      const rad = r0 + v * bl * Math.sin(flare) + curveOut - (1 - ax * ax) * w * 0.32
      const y = y0 + v * bl * Math.cos(flare) + (1 - v) * R * 0.04
      const ang = a + s * (w / Math.max(rad, R * 0.2)) * 0.85
      return [Math.cos(ang) * rad, y, Math.sin(ang) * rad]
    }, {
      thin: true, paint: (u, v, p) => {
        const ax = Math.abs(u - 0.5) * 2
        const edge = smooth(0.65, 1, ax), tip = smooth(0.74, 1, v), seam = (1 - v) * 0.55
        const base = mixc(pal.leafAt(clamp(0.1 + t * 0.35 + v * 0.25)), pal.backAt(clamp(0.3 + t * 0.4)), v * 0.55)
        const col = mixc(base, pal.rim, Math.max(edge * 0.55, tip * 0.85))
        m.skin(0.42 + tip * 0.35, 0.72, 0.22 + edge * 0.25)
          .ink(ctx.mark(col, m.world(p), t), 0.52 + 0.48 * v)
          .glow(tip > 0.4 ? pal.glow2 : pal.glow, clamp(tip * 0.95 + edge * 0.38 + seam * 0.42) * lit)
      },
    })
  }
  // Blazing electric thistle silk plume erupting out of opening artichoke heads!
  if (open > 0.22) {
    const nFil = Math.max(16, ctx.count(Math.round(32 + open * 36)))
    const pLen = R * mix(0.45, 1.15, open)
    for (let i = 0; i < nFil; i++) {
      const q = Math.sqrt((i + 0.5) / nFil), a = i * GOLDEN + seed * 2
      const rStart = R * 0.34 * q, spread = q * mix(0.32, 0.92, open)
      const p0 = [Math.cos(a) * rStart, R * 0.78, Math.sin(a) * rStart]
      const p1 = [Math.cos(a) * (rStart + pLen * spread * 0.45), R * 0.78 + pLen * 0.58, Math.sin(a) * (rStart + pLen * spread * 0.45)]
      const p2 = [Math.cos(a) * (rStart + pLen * spread), R * 0.78 + pLen * (1.05 - q * 0.25), Math.sin(a) * (rStart + pLen * spread)]
      tube(m, [p0, p1, p2], {
        keepRoot: true, sides: 3, cap: 'point', radius: s => R * 0.022 * (1.1 - s * 0.65),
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

  // Dramatic basal rosette of deeply saw-lobed (pinnatifid) arching thistle-artichoke leaves.
  const nBasal = plan === 'solitary' ? 7 : rng.int(6, 9)
  for (let i = 0; i < nBasal; i++) {
    const a = a0 + i / nBasal * TAU + rng.range(-0.18, 0.18)
    const ld = norm([Math.cos(a) * 0.88, 0.48, Math.sin(a) * 0.88]), Ll = H * rng.range(0.38, 0.58)
    const base = [Math.cos(a) * r0 * 0.5, H * 0.02, Math.sin(a) * r0 * 0.5]
    hang(m, base, ld, [0, i / nBasal * 0.2], swingFrom(base, Ll, Ll * 0.18, i * 0.12), () => {
      veinedLeaf(ctx, m, leafFrame(base, ld), Ll, Ll * 0.36, {
        shape: 'lance', lobes: 5, lobeDepth: 0.58, serr: 0.12, cup: 0.22, droop: 0.44, veins: 9, glowVein: 0.36, glowEdge: 0.25, gloss: 0.45, pearl: 0.12, tone: -0.05, nu: 8, nv: 13, seed: i * 4,
      })
    })
  }

  const addHead = (st, R, open, nB, seed) => {
    hang(m, st.tip, st.dir, [st.f1, st.ph1], swingFrom(st.tip, R * 2.0, H * 0.06, st.ph1), () => {
      artichokeGlobe(ctx, m, frame(mad(st.tip, st.dir, -R * 0.08), st.dir), R, { open, nBracts: nB, seed })
    })
  }

  if (plan === 'solitary' || plan === 'open') {
    const sh = H * (plan === 'open' ? 0.58 : 0.72), R = H * (plan === 'open' ? 0.34 : 0.28) * (g.tipSize ?? 1)
    const st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.04, sh * 0.5, Math.sin(a0) * H * 0.04], [Math.cos(a0) * H * 0.06, sh, Math.sin(a0) * H * 0.06]], ctx.k(16, 7)),
      r0 * 1.15, r0 * 0.82, { f0: 0, f1: 0.26, ph0: 0.1, sides: 10, ribs: 8, flare: 0.5, glow: t => [pal.glow, 0.22 * t] })
    addHead(st, R, plan === 'open' ? rng.range(0.75, 1.0) : rng.range(0.45, 0.78), 42, a0)
  } else if (plan === 'clump') {
    const k = rng.int(3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), sc = i === 0 ? 1.0 : rng.range(0.68, 0.88)
      const sh = H * 0.72 * sc, sp = H * mix(0.1, 0.28, g.spread) * (i ? 1 : 0.3)
      const pts = curve([[Math.cos(a) * r0 * 0.4, 0, Math.sin(a) * r0 * 0.4], [Math.cos(a) * sp * 0.6, sh * 0.5, Math.sin(a) * sp * 0.6], [Math.cos(a) * sp, sh, Math.sin(a) * sp]], ctx.k(14, 6))
      const st = stalk(ctx, m, pts, r0 * sc, r0 * 0.68 * sc, { f0: 0, f1: 0.3 * sc, ph0: i * 0.18, sides: 9, ribs: 7, flare: 0.4 })
      addHead(st, H * 0.21 * sc * (g.tipSize ?? 1), i === 0 ? rng.range(0.55, 0.85) : rng.range(0.1, 0.45), 32, a0 + i * 3)
    }
  } else {
    // Classic candelabra: tall main stalk with huge blooming artichoke + 2-4 side arms carrying tighter buds.
    const sh = H * 0.74, st = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.03, sh * 0.5, Math.sin(a0) * H * 0.03], [Math.cos(a0) * H * 0.05, sh, Math.sin(a0) * H * 0.05]], ctx.k(16, 7)),
      r0 * 1.15, r0 * 0.72, { f0: 0, f1: 0.26, ph0: 0.1, sides: 10, ribs: 8, flare: 0.5, glow: t => [pal.glow, 0.22 * t] })
    addHead(st, H * 0.24 * (g.tipSize ?? 1), rng.range(0.45, 0.82), 38, a0)
    const nArms = Math.round(clamp(g.arms ?? 3, 2, 4))
    for (let i = 0; i < nArms; i++) {
      const t = mix(0.42, 0.74, i / Math.max(1, nArms - 1)), nd = st.at(t)
      const ba = a0 + i / nArms * TAU + 0.5, sp = H * mix(0.18, 0.32, g.spread), bh = H * rng.range(0.18, 0.3)
      const top = [nd.p[0] + Math.cos(ba) * sp, nd.p[1] + bh, nd.p[2] + Math.sin(ba) * sp]
      const mid = [nd.p[0] + Math.cos(ba) * sp * 0.72, nd.p[1] + bh * 0.32, nd.p[2] + Math.sin(ba) * sp * 0.72]
      const armS = stalk(ctx, m, curve([nd.p, mid, top], ctx.k(12, 5)), nd.r * 0.65, nd.r * 0.48, { f0: nd.flex, f1: nd.flex + 0.15, ph0: nd.phase, sides: 8, ribs: 6, flare: 0 })
      addHead(armS, H * rng.range(0.13, 0.17) * (g.tipSize ?? 1), rng.range(0.05, 0.35), 26, a0 + i * 5)
    }
  }
}
