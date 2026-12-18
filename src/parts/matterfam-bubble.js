// Bubble, spawn and foam families: Frothcorals, Spawnwillows, Foambushes.
import { add, clamp, cross, curve, dist, GOLDEN, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { implicit } from '../core/implicit.js'
import { Grower } from '../core/skeleton.js'
import { stock } from '../grow.js'
import { limbTube } from './stems.js'
import { arm } from './arms.js'
import { ride } from './ride.js'
import { blob } from './swell.js'
import { atPath, bubble, cleanPath, collar, foot, glassTube, iridRamp, mixc, outDir, safeFrame, tint, UP } from './matterfam.js'

// ---------------------------------------------------------------------------
// 1. FROTHCORALS — coral heads of clustered translucent bubbles, light inside
// ---------------------------------------------------------------------------

/** Pack bubbles onto anchor sites and onto earlier bubbles without burying them underground. */
function packBubbles(rng, anchors, { count, big, small, tight = 0.84, floor = 0, drift = [0, 0.3, 0] }) {
  const out = []
  for (let i = 0; i < count; i++) {
    const k = i / Math.max(1, count), tier = k < 0.26 ? 0 : k < 0.66 ? 1 : 2
    const r = tier === 0 ? mix(big, big * 0.68, k / 0.26) * rng.range(0.85, 1.15)
      : tier === 1 ? mix(big * 0.62, big * 0.34, (k - 0.26) / 0.4) * rng.range(0.8, 1.15)
        : mix(big * 0.3, small, (k - 0.66) / 0.34) * rng.range(0.75, 1.2)
    let best = null, score = -1e9
    for (let tries = 0; tries < 22; tries++) {
      let p, dir, from = -1, onRock = false
      if (tier === 0 || !out.length || tries < 6) {
        const a = anchors[Math.floor(rng.next() * anchors.length)]
        const j = norm(add(a.n, mul(rng.dir(), 0.45)))
        p = mad(a.p, j, r * 0.62)
        dir = j; onRock = true
      } else {
        from = Math.floor(rng.next() * out.length)
        const q = out[from], aim = norm(add(add(q.dir, mul(rng.dir(), 1.15)), drift))
        p = mad(q.p, aim, (q.r + r) * tight)
        dir = aim
      }
      if (p[1] < floor + r * 0.92) p = [p[0], floor + r * 0.92, p[2]]
      let over = 0, touch = 0
      for (const q of out) {
        const g = dist(p, q.p) - (q.r + r) * tight
        if (g < -1e-5) over -= g
        if (g < r * 0.25) touch++
      }
      let rockD = 1e9
      for (const a of anchors) { const d = dist(p, a.p); if (d < rockD) rockD = d }
      const s = -over * 10 / Math.max(1e-4, r) + Math.min(3, touch) * 0.4 - rockD / Math.max(1e-4, big) * (tier === 0 ? 0.9 : 0.32) + (onRock ? 0.25 : 0)
      if (s > score) { score = s; best = { p, r, dir, from, tier, onRock } }
    }
    if (best) out.push(best)
  }
  return out
}

export function buildFrothcoral(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const kind = ctx.once('kind', r => r.pick(['head', 'table', 'chimney', 'arch']))
  const a0 = rng.range(0, TAU), o = rng.range(0, 99), W = H * mix(0.28, 0.56, g.spread)
  const big = clamp(H * g.girth, H * 0.05, H * 0.16), spec = iridRamp(ctx, 'froth-irid', 115)
  const parts = [], anchors = []

  // Build the calcareous reef skeleton as an organic lobed/fluted body.
  if (kind === 'head') {
    const h = H * 0.36
    parts.push({ p: [0, h * 0.22, 0], r: W * 0.44, s: [1, 0.75, 1] })
    parts.push({ p: [0, h * 0.82, 0], r: W * 0.78, s: [1.05, 0.55, 0.95] })
    for (let i = 0; i < 6; i++) {
      const a = a0 + i * GOLDEN, d = W * rng.range(0.32, 0.62)
      parts.push({ p: [Math.cos(a) * d, h * rng.range(0.6, 1.05), Math.sin(a) * d], r: W * rng.range(0.28, 0.44), s: [1, 0.72, 1] })
    }
  } else if (kind === 'table') {
    const tiers = rng.int(2, 3)
    parts.push({ p: [0, H * 0.16, 0], r: W * 0.34, s: [0.9, 1.35, 0.9] })
    for (let t = 0; t < tiers; t++) {
      const u = (t + 1) / tiers, y = H * mix(0.28, 0.64, u), r = W * mix(0.95, 0.58, u * 0.7)
      const ox = Math.cos(a0 + t * 2.1) * W * 0.22 * t, oz = Math.sin(a0 + t * 2.1) * W * 0.22 * t
      parts.push({ p: [ox, y, oz], r, s: [1.1, 0.24, 0.92] })
      for (let k = 0; k < 4; k++) {
        const a = a0 + k * 1.57 + t, d = r * 0.62
        parts.push({ p: [ox + Math.cos(a) * d, y + H * 0.02, oz + Math.sin(a) * d], r: r * 0.34, s: [1, 0.36, 1] })
      }
    }
  } else if (kind === 'chimney') {
    const nc = rng.int(3, 5)
    parts.push({ p: [0, H * 0.1, 0], r: W * 0.52, s: [1.1, 0.45, 1.05] })
    for (let i = 0; i < nc; i++) {
      const a = a0 + i / nc * TAU + rng.range(-0.25, 0.25), q = i ? W * rng.range(0.3, 0.58) : 0
      const ch = H * (i ? rng.range(0.34, 0.58) : rng.range(0.5, 0.68)), r = W * (i ? rng.range(0.18, 0.28) : 0.28)
      for (let s = 0; s < 4; s++) {
        const v = (s + 0.5) / 4
        parts.push({ p: [Math.cos(a) * (q + v * W * 0.08), ch * v, Math.sin(a) * (q + v * W * 0.08)], r: r * (1.15 - v * 0.22), s: [1, 1.1, 1] })
      }
    }
  } else {
    const N = 9, span = W * 1.15, ca = Math.cos(a0), sa = Math.sin(a0)
    for (let i = 0; i <= N; i++) {
      const t = i / N, lx = (t - 0.5) * span * 2, ly = Math.sin(t * Math.PI) * H * 0.52 + H * 0.06, lz = Math.sin(t * TAU) * W * 0.16
      const r = W * (0.28 - 0.08 * Math.sin(t * Math.PI))
      parts.push({ p: [lx * ca - lz * sa, ly, lx * sa + lz * ca], r, s: [1, 0.85, 1] })
    }
  }

  const Rmax = Math.max(...parts.map(p => p.r)), ribs = rng.int(10, 18)
  const body = blob(parts, 0.52, (d, x, y, z) => {
    const ang = Math.atan2(z, x), flute = Math.sin(ang * ribs + y / H * 9 + o) * Rmax * 0.04
    const [c1] = cells(x / Rmax * 3.8 + o, y / Rmax * 3.8, z / Rmax * 3.8)
    return d + flute + Rmax * 0.055 * smooth(0.36, 0.1, c1) + Rmax * 0.04 * fbm(x / Rmax * 2.5 + o, y / Rmax * 2.5, z / Rmax * 2.5, 2)
  })

  stock.roots(ctx, m, foot(W * 0.42))
  const cell = Math.max(H * 0.012, Rmax / (ctx.detail > 0.65 ? 11 : ctx.detail > 0.35 ? 7.5 : 5))
  implicit(m.at(), {
    ...body, cell,
    write(x, y, z, nx, ny) {
      const t = clamp(y / H), [c1, c2] = cells(x / Rmax * 4.5 + o, y / Rmax * 4.5, z / Rmax * 4.5)
      const pit = smooth(0.32, 0.1, c1), ridge = smooth(0.16, 0, c2 - c1)
      const c = pal.stemAt(clamp(0.08 + t * 0.72 + ridge * 0.18))
      const col = mixc(tint(c, 1 - pit * 0.45), pal.rim, ridge * 0.25)
      m.root([x * 0.5, Math.max(0, y * 0.5), z * 0.5], UP, false).bind(t * 0.18, 0.2).flex(0).skin(0.14, 0.3, 0.05)
        .ink(ctx.mark(col, [x, y, z], t), ctx.ground([x, y, z]) * (0.55 + 0.45 * smooth(-0.7, 0.6, ny)) * (1 - pit * 0.35))
        .glow(pal.glow, pit * smooth(0.18, 0.65, t) * 0.24 * ctx.lit)
    },
  })

  // Sample attachment points on the upper/outer surfaces of the calcareous base.
  for (let i = 0; i < 42; i++) {
    const p = parts[i % parts.length], a = i * GOLDEN + o, el = rng.range(0.2, 1.35)
    const probe = add(p.p, [Math.cos(a) * Math.sin(el) * p.r * 1.4, Math.cos(el) * p.r * 1.4 + p.r * 0.45, Math.sin(a) * Math.sin(el) * p.r * 1.4])
    const s = body.pull(probe)
    if (s && len(s.n) > 0.5 && s.p[1] > H * 0.08 && s.n[1] > -0.25) anchors.push(s)
  }
  if (!anchors.length) anchors.push({ p: [0, H * 0.35, 0], n: UP })

  const want = ctx.count(clamp(Math.round(g.arms), 16, 74))
  const bubbles = packBubbles(rng, anchors, { count: want, big, small: big * 0.18, tight: rng.range(0.78, 0.88), floor: H * 0.02, drift: [ctx.drift[0] * 0.25, 0.4, ctx.drift[2] * 0.25] })
  const litRate = clamp(g.litRatio ?? 0.4, 0.1, 0.85)

  bubbles.forEach((b, i) => {
    const t = clamp(b.p[1] / H), ph = Math.atan2(b.p[2], b.p[0]) / TAU + i * 0.07
    const isLit = b.tier < 2 && rng.chance(litRate * (b.tier === 0 ? 1.2 : 0.75))
    const core = !isLit ? 'none' : b.tier === 0 ? rng.pick(['wisp', 'pearls']) : rng.pick(['yolk', 'pearls'])
    m.at().bind(clamp(t * 0.35, 0.04, 0.45), ph)
    // Seat primary bubbles in a fleshy ribbed reef calyx where they meet the limestone.
    if (b.onRock && b.tier < 2) {
      const baseP = mad(b.p, b.dir, -b.r * 0.92)
      collar(ctx, m, baseP, b.dir, b.r * 0.56, b.r * 0.48, pal.stemAt(0.45 + t * 0.45), { sides: 9, gloss: 0.55, soft: 0.45, glow: isLit ? 0.25 : 0.06 })
    }
    bubble(ctx, m, b.p, b.r, b.dir, {
      tone: clamp(0.32 + t * 0.45 + rng.range(-0.1, 0.1)),
      soft: b.tier === 2 ? 0.8 : rng.range(0.88, 0.95),
      pearl: rng.range(0.65, 0.95),
      dent: b.onRock ? rng.range(0.14, 0.24) : rng.range(0.06, 0.14),
      stretch: rng.range(0.96, 1.12),
      seed: i * 0.73 + o,
      glow: isLit ? 0.28 : 0.08,
      core, phase: ph, sway: 0.06 + t * 0.04, spec,
      from: b.from >= 0 ? bubbles[b.from].p : mad(b.p, b.dir, -b.r * 0.7),
    })
  })

  // Delicate sweeper tentacles streaming from crevices between upper bubbles.
  const top = [...bubbles].sort((a, b) => b.p[1] - a.p[1]).slice(0, Math.max(4, Math.round(bubbles.length * 0.35)))
  const nt = ctx.count(Math.round(g.tendrils ?? 10)), tKind = ctx.once('sweep', r => r.pick(['thread', 'bead']))
  for (let i = 0; i < nt; i++) {
    const b = top[i % top.length], d = norm(add(b.dir, [ctx.drift[0] * 0.3, 0.7, ctx.drift[2] * 0.3]))
    const L = H * rng.range(0.12, 0.26) * (g.tendrilLength ?? 0.9)
    m.at().bind(clamp(b.p[1] / H * 0.35), i / Math.max(1, nt))
    arm(ctx, m, mad(b.p, d, b.r * 0.85), d, L, H * 0.0045, {
      kind: tKind, phase: i / Math.max(1, nt), goal: norm(add(ctx.drift, [0, 0.85, 0])), pull: 1.5, wob: 0.24, sway: 0.36,
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 2. SPAWNWILLOWS — weeping trees hung with frogspawn strands, lit dot in each
// ---------------------------------------------------------------------------

/** One hanging gelatinous frogspawn strand with graded clear eggs and a lit yolk dot in every egg. */
function spawnStrand(ctx, m, attachP, flex, stemPh, L, eggR, phase, doubleStrand) {
  const { rng, pal } = ctx, N = ctx.k(16, 7), q = rng.range(0, TAU), driftK = rng.range(0.03, 0.09)
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, w = Math.sin(t * 7 + q) * eggR * 0.65 * Math.sin(Math.PI * t)
    return [
      attachP[0] + ctx.drift[0] * L * driftK * t * t + Math.cos(q) * w,
      attachP[1] - L * t,
      attachP[2] + ctx.drift[2] * L * driftK * t * t + Math.sin(q) * w,
    ]
  })
  const ne = Math.max(3, Math.min(13, Math.round(L / Math.max(1e-4, eggR * 3.1))))
  const eggs = []
  for (let i = 0; i < ne; i++) {
    const t = mix(0.07, 0.96, (i + 0.5) / ne), s = atPath(pts, t)
    const size = eggR * mix(0.68, 1.18, Math.sin(Math.PI * clamp(t * 0.92 + 0.06)) ** 0.55) * rng.range(0.86, 1.14)
    eggs.push({ p: s.p, r: size, t, side: [0, 0, 0] })
    if (doubleStrand && i > 0 && i < ne - 1 && rng.chance(0.45)) {
      const a = i * GOLDEN + q, sr = size * rng.range(0.68, 0.92)
      eggs.push({ p: [s.p[0] + Math.cos(a) * (size + sr) * 0.52, s.p[1] - size * 0.25, s.p[2] + Math.sin(a) * (size + sr) * 0.52], r: sr, t, side: [Math.cos(a), 0, Math.sin(a)] })
    }
  }

  m.at().bind(flex, stemPh)
  ride(m, p => {
    const d = clamp((attachP[1] - p[1]) / Math.max(1e-4, L))
    return [L * 0.22 * d, d, phase, attachP]
  }, () => {
    // 1. Lit yolk-dots inside every egg (solid, drawn before jelly capsules).
    for (let i = 0; i < eggs.length; i++) {
      const e = eggs[i], yr = e.r * rng.range(0.28, 0.4), ang = i * GOLDEN + q
      const yp = [e.p[0] + Math.cos(ang) * e.r * 0.14, e.p[1] + rng.range(-0.1, 0.14) * e.r, e.p[2] + Math.sin(ang) * e.r * 0.14]
      const gcol = i % 3 === 0 ? pal.glow2 : pal.glow
      // Tiny dark outer yolk-rim + bright glowing embryo core so it reads in both daylight and night.
      turned(m, [yp[0], yp[1] - yr, yp[2]], UP, yr, PROFILES.ball, {
        sides: ctx.sides(7),
        paint: v => m.skin(0.55, 0.85, 0.15).ink(mixc(pal.throat, pal.tip, smooth(0.2, 0.85, v)), 0.85).glow(gcol, (0.7 + 0.3 * v) * ctx.lit),
      })
    }
    // 2. Continuous clear mucus sheath binding the strand together (pinches between eggs).
    const fs = cleanPath(pts)
    glassTube(m, fs, {
      keepRoot: true, sides: ctx.sides(6), cap: 'round',
      radius: t => eggR * (0.28 + 0.22 * Math.abs(Math.sin(t * ne * Math.PI))) * (1.15 - t * 0.25),
      paint: t => m.skin(0.92, 1, 0.28).ink(pal.discAt(0.55 + 0.35 * t), 1).glow(pal.glow, 0.08 * ctx.lit),
    })
    // 3. Individual clear jelly egg capsules (teardrop-pulled slightly by gravity).
    const nu = ctx.k(11, 6), nv = ctx.k(7, 4)
    for (let i = 0; i < eggs.length; i++) {
      const e = eggs[i], r = e.r, sy = rng.range(1.06, 1.24)
      m.at(safeFrame(e.p, UP), r)
      surface(m, nu, nv, (u, v) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), bulb = 1 + 0.08 * Math.sin(b) * (1 - v)
        return [Math.cos(a) * sb * bulb, -Math.cos(b) * sy, Math.sin(a) * sb * bulb]
      }, {
        loop: true, glass: true,
        paint: (u, v) => m.skin(0.93, 1, 0.35).ink(mixc(pal.discAt(0.65 + 0.3 * v), pal.thread, 0.35), 1).glow(pal.glow, (0.06 + 0.12 * smooth(0.6, 1, v)) * ctx.lit),
      })
      m.at()
    }
  })
}

/** Narrow drooping mire-willow leaflet pair perched along upper boughs. */
function willowLeaf(ctx, m, p, dir, L, flex, stemPh, ph) {
  const { pal } = ctx, side = perp(dir), up = cross(dir, side), W = L * 0.14
  m.at().root(p, dir, true).bind(flex, stemPh)
  surface(m, 4, ctx.k(8, 4), (u, v) => {
    const x = (u - 0.5) * 2, w = W * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.75
    const drop = -v * v * L * 0.32
    return add(add(p, mad([0, drop, 0], dir, v * L)), add(mul(side, x * w), mul(up, Math.abs(x) * w * 0.25)))
  }, {
    thin: true,
    paint: (u, v) => {
      const mid = 1 - smooth(0, 0.2, Math.abs(u - 0.5) * 2)
      m.flex(L * 0.25, v, ph).skin(0.55, 0.72, 0.08).ink(mixc(pal.leafAt(0.12 + v * 0.55), pal.rim, mid * 0.2), 0.6 + 0.4 * v).glow()
    },
  })
}

export function buildSpawnwillow(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const kind = ctx.once('kind', r => r.pick(['willow', 'cypress', 'arch', 'clump']))
  const G = new Grower(rng), r0 = clamp(H * g.girth, H * 0.018, H * 0.075), a0 = rng.range(0, TAU)
  const boughs = [], arms = clamp(Math.round(g.arms), 4, 12)

  if (kind === 'willow') {
    const trunk = G.limb([0, 0, 0], outDir(a0, g.lean * 0.25), H * 0.62, { r0, r1: r0 * 0.56, steps: 14, wander: 0.28, flare: 0.95, tip: false })
    for (let i = 0; i < arms; i++) {
      const f = G.at(trunk, mix(0.68, 1, (i + 0.4) / arms)), a = a0 + i * GOLDEN + rng.range(-0.2, 0.2)
      const side = [-Math.sin(a), 0, Math.cos(a)], L = H * mix(0.52, 0.85, g.spread) * rng.range(0.78, 1.12)
      const b = G.limb(f.p, outDir(a, 0.48), L, { r0: f.r * 0.58, r1: H * 0.0045, steps: 15, wander: 0.28, bend: [mul(side, -1), -(1.45 + clamp(g.droop, 0.1, 1) * 0.65)], depth: 1, from: f })
      boughs.push(b)
      if (rng.chance(0.55)) {
        const q = G.at(b, rng.range(0.32, 0.62)), a2 = a + rng.sign() * rng.range(0.45, 0.9), s2 = [-Math.sin(a2), 0, Math.cos(a2)]
        boughs.push(G.limb(q.p, outDir(a2, 0.72), L * 0.52, { r0: q.r * 0.65, r1: H * 0.0035, steps: 10, wander: 0.3, bend: [mul(s2, -1), -1.3], depth: 2, from: q }))
      }
    }
  } else if (kind === 'cypress') {
    const trunk = G.limb([0, 0, 0], outDir(a0, g.lean * 0.16), H * 0.92, { r0: r0 * 1.15, r1: r0 * 0.18, steps: 18, wander: 0.2, flare: 1.3 })
    const tiers = rng.int(3, 4)
    for (let t = 0; t < tiers; t++) {
      const v = mix(0.42, 0.9, t / (tiers - 1)), f = G.at(trunk, v), k = Math.max(3, Math.round(arms * mix(0.55, 0.32, t / tiers)))
      for (let i = 0; i < k; i++) {
        const a = a0 + t * 1.1 + i / k * TAU + rng.range(-0.22, 0.22), side = [-Math.sin(a), 0, Math.cos(a)]
        const L = H * mix(0.54, 0.26, t / tiers) * mix(0.75, 1.15, g.spread)
        boughs.push(G.limb(f.p, outDir(a, 1.05), L, { r0: f.r * 0.56, r1: H * 0.004, steps: 12, wander: 0.25, bend: [mul(side, -1), -(0.85 + clamp(g.droop, 0.1, 1) * 0.55)], depth: 1, from: f }))
      }
    }
  } else if (kind === 'arch') {
    const side = [-Math.sin(a0), 0, Math.cos(a0)]
    const trunk = G.limb([0, 0, 0], outDir(a0, 0.25), H * 1.25, { r0: r0 * 1.1, r1: r0 * 0.18, steps: 20, wander: 0.2, flare: 1.1, bend: [mul(side, -1), -1.55] })
    boughs.push(trunk)
    for (let i = 0; i < arms; i++) {
      const f = G.at(trunk, mix(0.42, 0.94, (i + 0.5) / arms)), sg = i % 2 ? 1 : -1, a = a0 + sg * rng.range(0.65, 1.45), s2 = [-Math.sin(a), 0, Math.cos(a)]
      const L = H * mix(0.32, 0.55, g.spread) * rng.range(0.75, 1.1)
      boughs.push(G.limb(f.p, outDir(a, 0.72), L, { r0: f.r * 0.58, r1: H * 0.004, steps: 12, wander: 0.3, bend: [mul(s2, -1), -1.35], depth: 1, from: f }))
    }
  } else {
    const trunks = rng.int(3, 4)
    for (let k = 0; k < trunks; k++) {
      const a = a0 + k / trunks * TAU + rng.range(-0.22, 0.22)
      const t = G.limb([Math.cos(a) * r0 * 1.2, 0, Math.sin(a) * r0 * 1.2], outDir(a, 0.32), H * rng.range(0.55, 0.72), { r0: r0 * 0.75, r1: r0 * 0.34, steps: 12, wander: 0.35, flare: 0.7, tip: false })
      for (let j = 0, m2 = Math.max(2, Math.round(arms / trunks)); j < m2; j++) {
        const f = G.at(t, mix(0.65, 1, (j + 0.5) / m2)), a2 = a + (j - (m2 - 1) / 2) * 0.85 + rng.range(-0.2, 0.2), s2 = [-Math.sin(a2), 0, Math.cos(a2)]
        boughs.push(G.limb(f.p, outDir(a2, 0.55), H * mix(0.42, 0.72, g.spread) * rng.range(0.8, 1.1), { r0: f.r * 0.62, r1: H * 0.004, steps: 12, wander: 0.28, bend: [mul(s2, -1), -(1.3 + clamp(g.droop, 0.1, 1) * 0.6)], depth: 1, from: f }))
      }
    }
  }

  // Clamp skeleton nodes safely above ground so even extreme drooping boughs never bury tips.
  const sk = G.done()
  for (const l of sk.limbs) for (const q of l.nodes) if (q.p[1] < H * 0.18 && q.t > 0.35) q.p = [q.p[0], H * 0.18 + (q.p[1] - H * 0.18) * 0.25, q.p[2]]

  // Wet, deeply fluted bog-willow bark.
  m.skin(0.16, 0.68, 0.06)
  for (const l of sk.limbs) {
    limbTube(ctx, m, l, {
      sides: l.depth ? 8 : 14, dense: l.depth ? 2 : 3,
      section: (a, t) => 1 + 0.14 * Math.sin(a * 6 + t * 10) * (1 - t * 0.4),
      color: (t, T, a) => {
        const groove = 0.5 + 0.5 * Math.sin(a * 6 + t * 10)
        return tint(pal.stemAt(clamp(0.06 + T * 0.65)), 0.62 + 0.42 * groove)
      },
      glow: (t, T, a) => [pal.glow, Math.max(0, -Math.sin(a * 6 + t * 10)) ** 6 * smooth(0.25, 0.85, T) * 0.14 * ctx.lit],
    })
  }
  stock.roots(ctx, m, sk)

  // Mire cypress knees rising around the wet base.
  if (kind === 'cypress' || rng.chance(0.45)) {
    const kn = ctx.count(rng.int(5, 9))
    for (let i = 0; i < kn; i++) {
      const a = a0 + i * GOLDEN + rng.range(-0.3, 0.3), d = H * rng.range(0.12, 0.32), kh = H * rng.range(0.07, 0.16), kr = r0 * rng.range(0.28, 0.46)
      m.at().bind(0, 0).flex(0)
      turned(m, [Math.cos(a) * d, -H * 0.004, Math.sin(a) * d], norm([Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12]), kr,
        [[1.3, 0], [0.92, kh / kr * 0.35], [0.75, kh / kr * 0.72], [0.46, kh / kr * 0.92], [0, kh / kr]], {
          sides: ctx.sides(7),
          paint: v => m.skin(0.18, 0.6, 0.05).ink(pal.stemAt(0.08 + v * 0.35), 0.55 + 0.45 * v).glow(),
        })
    }
  }

  // Gather candidate hanging spots along all weeping boughs and drape frogspawn strands.
  const spots = []
  for (const b of boughs) {
    const n = b.nodes.length
    for (let i = Math.max(2, Math.floor(n * 0.22)); i < n; i++) {
      const q = b.nodes[i]
      if (q.p[1] > H * 0.24) spots.push({ p: [q.p[0], q.p[1] - q.r * 0.7, q.p[2]], r: q.r, flex: q.flex, phase: q.phase, t: q.t, dir: norm(sub(q.p, b.nodes[i - 1].p)) })
    }
  }

  // Sparse drooping marsh-willow leaves on the upper boughs for botanical framing.
  const nLeaves = ctx.count(Math.min(70, spots.length * 2))
  for (let i = 0; i < nLeaves && spots.length; i++) {
    const s = spots[Math.floor(rng.next() * spots.length)], a = i * GOLDEN
    const d = norm(add(add(s.dir, [Math.cos(a) * 0.65, -0.15, Math.sin(a) * 0.65]), [0, 0.1, 0]))
    willowLeaf(ctx, m, add(s.p, [0, s.r * 1.1, 0]), d, H * rng.range(0.06, 0.12), s.flex, s.phase, a / TAU)
  }

  // Curtain of frogspawn strands hanging strictly clear of the ground.
  const want = ctx.count(clamp(Math.round(g.strands ?? 36), 14, 48))
  const eggR = H * 0.0135 * clamp(g.eggSize ?? 1, 0.65, 1.45), doubleStrand = ctx.once('double', r => r.chance(0.45))
  for (let i = 0; i < want && spots.length; i++) {
    const s = spots[Math.floor((i + rng.next() * 0.85) / want * spots.length) % spots.length]
    const room = s.p[1] - H * 0.08
    if (room < H * 0.14) continue
    const L = Math.min(room, H * rng.range(0.28, 0.72) * (0.65 + 0.5 * s.t))
    const ph = Math.atan2(s.p[2], s.p[0]) / TAU + rng.range(-0.08, 0.08)
    spawnStrand(ctx, m, s.p, s.flex, s.phase, L, eggR * rng.range(0.82, 1.2), ph, doubleStrand)
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 3. FOAMBUSHES — cushion of dry glassy foam blown from vents in the stems
// ---------------------------------------------------------------------------

/** A flared dark woody vent nozzle with a ribbed rim and softly lit inner throat. */
function ventNozzle(ctx, m, p, dir, r, len0, flex, phase) {
  const { pal } = ctx, f = safeFrame(p, dir)
  // Profile: outside up to rolled rim, then down into the dark glowing vent throat.
  const prof = [
    [0.85, 0, 0], [0.95, 0.35, 0], [1.18, 0.72, 0], [1.34, 0.94, 1],
    [1.22, 1.04, 1], [0.96, 1.0, 1], [0.76, 0.82, 2], [0.58, 0.38, 2], [0.18, 0.12, 2],
  ]
  m.at(f, 1).bind(flex, phase)
  surface(m, ctx.sides(12), prof.length - 1, (u, v) => {
    const q = prof[Math.round(v * (prof.length - 1))], a = u * TAU
    const k = q[0] * r * (1 + 0.09 * Math.cos(a * 7) * (q[2] < 2 ? 1 : 0.4))
    return [Math.cos(a) * k, q[1] * len0, Math.sin(a) * k]
  }, {
    loop: true,
    paint: (u, v) => {
      const q = prof[Math.round(v * (prof.length - 1))], a = u * TAU
      const rib = 0.5 + 0.5 * Math.cos(a * 7), deep = q[2] === 2 ? smooth(0.65, 1, v) : 0
      const col = q[2] === 2 ? mixc(pal.base, pal.throat, deep) : mixc(tint(pal.stemAt(0.18 + q[1] * 0.35), 0.55 + 0.35 * rib), pal.rim, q[2] === 1 ? 0.25 : 0)
      m.flex(0).skin(q[2] === 2 ? 0.5 : 0.08, q[2] === 1 ? 0.45 : 0.18, 0.05)
        .ink(col, q[2] === 2 ? 0.5 : 0.75 + 0.25 * q[1])
        .glow(pal.glow, deep * 0.78 * ctx.lit)
    },
  })
  m.at()
}

export function buildFoambush(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const kind = ctx.once('kind', r => r.pick(['cushion', 'ventstack', 'shrub', 'drift']))
  const a0 = rng.range(0, TAU), o = rng.range(0, 99), W = H * mix(0.32, 0.62, g.spread)
  const foamK = clamp(g.foam ?? 0.9, 0.45, 1.45), r0 = clamp(H * g.girth, H * 0.018, H * 0.065)
  const G = new Grower(rng), vents = [], lobes = []

  if (kind === 'cushion') {
    const nv = clamp(Math.round(g.arms ?? 7), 4, 10)
    lobes.push({ p: [0, H * 0.28 * foamK, 0], r: W * 0.68 * foamK, s: [1.1, 0.62, 1.02] })
    for (let i = 0; i < nv; i++) {
      const a = a0 + i * GOLDEN, q = Math.sqrt((i + 0.35) / nv)
      const tilt = 0.18 + q * 0.85, L = H * mix(0.66, 0.38, q) * rng.range(0.82, 1.12)
      const l = G.limb([Math.cos(a) * r0 * q * 1.4, 0, Math.sin(a) * r0 * q * 1.4], outDir(a, tilt), L, { r0: r0 * (1.1 - q * 0.3), r1: r0 * 0.58, steps: 8, wander: 0.45, flare: 0.6 })
      const tip = l.nodes[l.nodes.length - 1]
      vents.push({ p: tip.p, dir: l.dir, r: tip.r * 1.15, flex: 0.2, phase: i / nv })
      lobes.push({ p: mad(tip.p, l.dir, -tip.r * 0.6), r: W * mix(0.42, 0.22, q) * foamK, s: [1.05, 0.72, 1.05] })
    }
  } else if (kind === 'ventstack') {
    const nv = clamp(Math.round((g.arms ?? 6) * 0.75), 3, 7)
    for (let i = 0; i < nv; i++) {
      const a = a0 + i * GOLDEN, q = i ? W * rng.range(0.18, 0.5) : 0
      const L = H * (i ? rng.range(0.38, 0.72) : rng.range(0.62, 0.82))
      const l = G.limb([Math.cos(a) * q, 0, Math.sin(a) * q], norm([Math.cos(a) * 0.18 + ctx.drift[0] * 0.12, 1, Math.sin(a) * 0.18 + ctx.drift[2] * 0.12]), L, { r0: r0 * (i ? 0.85 : 1.15), r1: r0 * 0.68, steps: 9, wander: 0.32, flare: 0.8 })
      const tip = l.nodes[l.nodes.length - 1]
      vents.push({ p: tip.p, dir: l.dir, r: tip.r * 1.25, flex: 0.25, phase: i / nv })
      // Blown foam plume drifting downwind from every chimney mouth.
      for (let k = 0; k < 3; k++) {
        const u = (k + 0.5) / 3, off = add(mad(tip.p, ctx.drift, W * 0.45 * u * foamK), [0, W * (0.12 + 0.1 * Math.sin(u * Math.PI)) * foamK, 0])
        lobes.push({ p: off, r: W * mix(0.24, 0.34, u) * (1 - u * 0.32) * foamK, s: [1.15, 0.78, 0.95] })
      }
    }
  } else if (kind === 'shrub') {
    const nv = clamp(Math.round((g.arms ?? 7) * 0.7), 3, 6)
    for (let i = 0; i < nv; i++) {
      const a = a0 + i / nv * TAU + rng.range(-0.28, 0.28)
      const main = G.limb([0, 0, 0], outDir(a, rng.range(0.3, 0.72)), H * rng.range(0.35, 0.58), { r0: r0 * 0.85, r1: r0 * 0.48, steps: 7, wander: 0.55, flare: 0.5, tip: false })
      const e = main.nodes[main.nodes.length - 1]
      for (let k = 0; k < 2; k++) {
        const a2 = a + (k ? 0.75 : -0.75) + rng.range(-0.2, 0.2)
        const b = G.limb(e.p, outDir(a2, rng.range(0.35, 0.95)), H * rng.range(0.2, 0.36), { r0: e.r * 0.82, r1: e.r * 0.52, steps: 6, wander: 0.45, depth: 1, from: e })
        const tip = b.nodes[b.nodes.length - 1]
        vents.push({ p: tip.p, dir: b.dir, r: tip.r * 1.25, flex: 0.35, phase: (i * 2 + k) / (nv * 2) })
        lobes.push({ p: mad(tip.p, b.dir, tip.r * 1.4), r: W * rng.range(0.18, 0.32) * foamK, s: [1, 0.82, 1] })
      }
    }
  } else {
    const nv = clamp(Math.round((g.arms ?? 6) * 0.85), 4, 8), Lr = W * 1.85, ca = Math.cos(a0), sa = Math.sin(a0)
    const runner = G.limb([-ca * Lr * 0.5, r0 * 0.6, -sa * Lr * 0.5], [ca, 0.08, sa], Lr, { r0: r0 * 1.05, r1: r0 * 0.72, steps: 14, wander: 0.35, tip: false })
    for (const q of runner.nodes) q.p = [q.p[0], Math.max(r0 * 0.5, q.p[1] * 0.3 + r0 * 0.5), q.p[2]]
    for (let i = 0; i < nv; i++) {
      const f = G.at(runner, mix(0.08, 0.92, i / Math.max(1, nv - 1))), tilt = rng.range(0.1, 0.55), az = a0 + i * 2.1
      const sh = G.limb(f.p, outDir(az, tilt), H * rng.range(0.18, 0.42), { r0: f.r * 0.78, r1: f.r * 0.55, steps: 6, wander: 0.35, depth: 1, from: f })
      const tip = sh.nodes[sh.nodes.length - 1]
      vents.push({ p: tip.p, dir: sh.dir, r: tip.r * 1.2, flex: 0.18, phase: i / nv })
      lobes.push({ p: add(tip.p, [0, W * 0.06, 0]), r: W * rng.range(0.24, 0.4) * foamK * (1 - Math.abs(i / nv - 0.5) * 0.45), s: [1.1, 0.68, 1.05] })
    }
  }

  const sk = G.done()
  stock.roots(ctx, m, sk)
  // Dry gnarled woody vent stems.
  m.skin(0.08, 0.16, 0)
  for (const l of sk.limbs) {
    limbTube(ctx, m, l, {
      sides: l.depth ? 7 : 10, dense: 2,
      section: (a, t) => 1 + 0.1 * Math.sin(a * 5 + t * 12),
      color: (t, T, a) => tint(pal.stemAt(clamp(0.08 + T * 0.45)), 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(a * 5 + t * 12))),
    })
  }
  for (const v of vents) ventNozzle(ctx, m, v.p, v.dir, v.r, v.r * 1.55, v.flex, v.phase)

  // Porous solidified glassy pumice-foam mass built via implicit() with carved Voronoi foam cells.
  const Rmax = Math.max(H * 0.1, ...lobes.map(b => b.r))
  const foamBody = blob(lobes, 0.62, (d, x, y, z) => {
    const sc = Rmax * 0.48, [c1, c2] = cells(x / sc + o, y / sc, z / sc)
    const pit = smooth(0.45, 0.14, c1) * Rmax * 0.14
    const web = smooth(0.15, 0, c2 - c1) * Rmax * 0.045
    return d + pit - web + Rmax * 0.045 * fbm(x / Rmax * 3 + o, y / Rmax * 3, z / Rmax * 3, 2)
  })
  const cell = Math.max(H * 0.012, Rmax / (ctx.detail > 0.65 ? 11.5 : ctx.detail > 0.35 ? 8 : 5))
  implicit(m.at(), {
    ...foamBody, cell,
    write(x, y, z, nx, ny) {
      const sc = Rmax * 0.48, [c1, c2] = cells(x / sc + o, y / sc, z / sc), t = clamp(y / H)
      const pit = smooth(0.42, 0.12, c1), wall = smooth(0.18, 0, c2 - c1)
      const n = fbm(x / Rmax * 3 + o, y / Rmax * 3, z / Rmax * 3, 2)
      const foamCol = mixc(mixc(pal.discAt(clamp(0.45 + t * 0.4 + n * 0.25)), pal.rim, 0.45 + wall * 0.4), pal.throat, pit * 0.55)
      m.root([x * 0.6, Math.max(0, y * 0.5), z * 0.6], UP, true).bind(t * 0.22, 0.3).flex(0)
        .skin(0.18 + wall * 0.16, 0.72 + wall * 0.2, 0.28)
        .ink(ctx.mark(foamCol, [x, y, z], t), ctx.ground([x, y, z]) * (0.5 + 0.5 * smooth(-0.6, 0.7, ny)) * (1 - pit * 0.45))
        .glow(pal.glow, pit * pit * smooth(0.12, 0.55, t) * 0.55 * ctx.lit)
    },
  })

  // Fresh brittle frosted-glass blisters blown out of every vent nozzle + micro-froth crusts.
  const nb = ctx.count(clamp(Math.round(g.blisters ?? 34), 14, 54)), spec = iridRamp(ctx, 'foam-irid', 75)
  const blisterPts = []
  for (let i = 0; i < nb; i++) {
    const v = vents[i % vents.length], bigOne = i < vents.length * 2
    const d = norm(add(add(v.dir, mul(rng.dir(), bigOne ? 0.55 : 0.95)), mul(ctx.drift, 0.35)))
    const br = (bigOne ? v.r * rng.range(1.1, 2.2) : v.r * rng.range(0.42, 1.15)) * foamK
    const distOut = bigOne ? v.r * rng.range(1.2, 2.6) : v.r * rng.range(0.9, 3.6)
    let bp = mad(v.p, d, distOut)
    if (bp[1] < br * 0.9 + H * 0.015) bp = [bp[0], br * 0.9 + H * 0.015, bp[2]]
    blisterPts.push(bp)
    m.at().bind(v.flex, v.phase)
    bubble(ctx, m, bp, br, d, {
      tone: rng.range(0.55, 0.9), soft: rng.range(0.56, 0.74), pearl: 0.42, dent: 0.1,
      stretch: rng.range(0.92, 1.15), seed: i * 0.81 + o, glow: bigOne ? 0.16 : 0.06,
      core: bigOne && rng.chance(0.35) ? 'yolk' : 'none', phase: v.phase + i * 0.05, sway: 0.02, spec, from: v.p,
    })
  }

  // Fragile dry spun-glass threads bridging between blown blisters.
  const nth = ctx.count(Math.min(18, blisterPts.length))
  for (let i = 0; i < nth && blisterPts.length > 2; i++) {
    const a = blisterPts[i % blisterPts.length], b = blisterPts[(i * 3 + 1) % blisterPts.length]
    const d = dist(a, b)
    if (d < H * 0.05 || d > H * 0.45) continue
    const mid = add(lerp(a, b, 0.5), [0, -d * 0.14, 0])
    m.at().bind(0.2, i / nth)
    tube(m, cleanPath(curve([a, [mid[0], Math.max(H * 0.02, mid[1]), mid[2]], b], ctx.k(8, 4))), {
      sides: 4, cap: 'none', radius: t => H * 0.0022 * (1.3 - 0.6 * Math.sin(Math.PI * t)),
      paint: t => m.flex(d * 0.05, Math.sin(Math.PI * t), i / nth).skin(0.65, 0.95, 0.45).ink(pal.thread, 0.9).glow(pal.glow, 0.12 * ctx.lit),
    })
  }
  m.at()
}
