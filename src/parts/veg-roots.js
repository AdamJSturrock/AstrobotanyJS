// Subterranean taproot and bulb vegetable families:
// carrot (crystal), beetroot (veins of light), radish, onion (nested glass), garlic (clove lanterns + coiled scape).
import { add, clamp, cross, curve, dirToWorld, dist, frame, GOLDEN, len, lerp, mad, mix, mul, norm, smooth, sub, table, TAU, toWorld } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { cleanPath, glowHole, hang, hash2, leafFrame, mixc, pinStill, ROOTED_BALL, ROOTED_CRYSTAL, ROOTED_DROP, rootHairs, rootSolid, seal, seatOnGround, stalk, starFlower, swingFrom, tint, UP, veinedLeaf } from './veg.js'

// ---- 6. CARROT (vegcarrot) — Crystal taproots & lacy fern-fronds ----

/** Faceted translucent crystal carrot prism enclosing a blazing inner core, v = 0 tip UP to v = 1 crown. */
function crystalCarrot(ctx, m, F, L, R, { sides = 6, ph = 0, seed = 0, tone = 0, pulled = false } = {}) {
  const { pal, lit } = ctx, n = Math.max(5, Math.round(sides))
  const bend = v => [Math.sin(v * 2.1 + seed) * 0.035 * (1 - v), Math.cos(v * 1.9 + seed) * 0.03 * (1 - v)]
  // Tapered carrot profile: sharp tip at v=0 (y=-0.92), broad shoulder at v=0.9 (y=0.05), closed crown dome at v=1 (y=0.09).
  const prof = v => {
    const step = 1 - 0.055 * Math.abs(Math.sin(v * 11 * Math.PI)) ** 10 * smooth(0.1, 0.85, v)
    const r = R / L * table([[0, 0], [0.06, 0.14], [0.25, 0.36], [0.55, 0.68], [0.82, 0.94], [0.92, 1.0], [0.97, 0.72], [1, 0]], v) * step
    return [r, -0.92 + v * 1.01]
  }
  // Inner blazing crystal core reaching from crystal tip to crown so it joins both the shell and frond collar.
  rootSolid(ctx, m, F, L, {
    nu: n, nv: 14,
    prof: v => { const [r, y] = prof(v); return [r * 0.44, mix(-0.91, 0.085, v)] },
    bend,
    paint: (u, v, p, sp) => {
      const band = Math.abs(Math.sin(v * 14 * Math.PI)) ** 8
      m.root(sp, UP, false).bind(0, ph).flex(0, 1 - v, ph)
        .skin(0.75, 0.95, 0.35)
        .ink(mixc(pal.discAt(clamp(0.4 + tone + v * 0.4)), pal.tip, band * 0.6))
        .glow(v < 0.35 || band > 0.5 ? pal.glow2 : pal.glow, clamp(0.58 + band * 0.4 + smooth(0.35, 0, v) * 0.4) * lit)
    },
  })
  // Crisp flat-shaded crystal prism facets (separate strips so facet edges catch sharp highlights).
  const ang = Array.from({ length: n }, (_, i) => i / n * TAU + seed)
  const radScale = Array.from({ length: n }, (_, i) => 0.9 + 0.2 * hash2(i + 3, Math.round(seed * 17)))
  const nv = ctx.k(22, 10)
  m.at(F, L)
  for (let i = 0; i < n; i++) {
    const a0 = ang[i], a1 = ang[(i + 1) % n], rs0 = radScale[i], rs1 = radScale[(i + 1) % n]
    surface(m, 2, nv, (u, v) => {
      const [r0, y] = prof(v), [bx, bz] = bend(v)
      const x0 = Math.cos(a0) * r0 * rs0, z0 = Math.sin(a0) * r0 * rs0
      const x1 = Math.cos(a1) * r0 * rs1, z1 = Math.sin(a1) * r0 * rs1
      return [mix(x0, x1, u) + bx, y, mix(z0, z1, u) + bz]
    }, {
      glass: true,
      paint: (u, v, p) => {
        const [, y] = prof(v), [bx, bz] = bend(v)
        const edge = smooth(0.28, 0.5, Math.abs(u - 0.5))
        const ring = Math.abs(Math.sin(v * 11 * Math.PI)) ** 10 * smooth(0.1, 0.85, v)
        const sh = 0.85 + 0.15 * Math.sin(i * 2.1 + seed)
        const c = tint(mixc(pal.nubAt(clamp(0.18 + tone + v * 0.55)), pal.tip, edge * 0.35 + ring * 0.35), sh)
        m.root([bx, y, bz], UP, false).bind(0, ph).flex(0, 1 - v, ph)
          .skin(0.76 - edge * 0.25 - ring * 0.2, 1, 0.65)
          .ink(c, 0.72 + 0.28 * v)
          .glow(v < 0.25 ? pal.glow2 : pal.glow, clamp(edge * 0.45 + ring * 0.55 + smooth(0.25, 0, v) * 0.7) * lit)
      },
    })
  }
  m.at()
  // Fine crystalline feeder rootlets along horizontal bands.
  const hairs = []
  for (let i = 0; i < 16; i++) {
    const v = mix(0.1, 0.78, (i + 0.5) / 16), a = i * GOLDEN + seed, [r, y] = prof(v), [bx, bz] = bend(v)
    hairs.push({ p: [Math.cos(a) * r * 0.88 + bx, y, Math.sin(a) * r * 0.88 + bz], c: [bx, y, bz], d: norm([Math.cos(a), -0.3, Math.sin(a)]), v })
  }
  rootHairs(ctx, m, F, L, hairs, { ph, pulled, lenScale: 0.12 })
  return toWorld(F, [0, 0.08 * L, 0])
}

/** Airy doubly-feathered lacy carrot fronds crowned with glint tips. */
function carrotFronds(ctx, m, crownP, axis, H, { n = 7, ph = 0, seed = 0, pulled = false } = {}) {
  const { rng, pal, lit } = ctx, f0 = frame(crownP, axis)
  for (let i = 0; i < n; i++) {
    const a = pulled ? (i / Math.max(1, n - 1) - 0.5) * 1.4 : i * GOLDEN + seed
    const q = pulled ? 0.85 : Math.sqrt((i + 0.5) / n)
    const spread = pulled ? 0.42 : mix(0.22, 0.78, q)
    const localD = pulled ? norm([Math.sin(a) * 0.45, 1, 0.2]) : norm([Math.cos(a) * spread, 1, Math.sin(a) * spread])
    const d = norm(dirToWorld(f0, localD)), Lf = H * rng.range(0.58, 0.96) * (1.12 - q * 0.28) * (pulled ? 0.72 : 1)
    const N = ctx.k(10, 5), pts = []; let p = crownP, e = d
    for (let j = 0; j <= N; j++) { pts.push(p); p = mad(p, e, Lf / N); e = norm(add(e, [0, -(pulled ? 0.45 : 0.75) / N * (j / N), 0])) }
    const from = hang(m, crownP, d, [0, ph], swingFrom(crownP, Lf, Lf * (pulled ? 0.04 : 0.22), ph + i * 0.11), () => {
      const fs = frames(cleanPath(pts))
      tube(m, fs, {
        keepRoot: true, sides: 4, cap: 'point', radius: t => H * 0.008 * (1 - t * 0.65),
        paint: t => m.skin(0.55, 0.6).ink(pal.leafAt(clamp(0.2 + t * 0.55)), 0.65 + 0.35 * t).glow(pal.glow, t * 0.22 * lit),
      })
      const pairs = Math.max(3, Math.min(5, ctx.k(5, 3)))
      for (let j = 1; j <= pairs; j++) {
        const t = mix(0.26, 0.9, j / pairs), fr = fs[Math.round(t * N)]
        const side = len(cross(fr.y, UP)) > 1e-4 ? norm(cross(fr.y, UP)) : fr.x
        const pLen = Lf * 0.34 * (1.15 - t * 0.65)
        for (const s of [-1, 1]) {
          const sd = norm(add(mul(side, s * 0.85), add(mul(fr.y, 0.55), [0, 0.15, 0])))
          const sp = [fr.o, mad(fr.o, sd, pLen * 0.55), add(mad(fr.o, sd, pLen), [0, -pLen * 0.12, 0])]
          tube(m, sp, { keepRoot: true, sides: 3, cap: 'point', radius: () => H * 0.0032, paint: () => m.skin(0.6, 0.5).ink(pal.leafAt(0.45 + t * 0.3)).glow() })
          for (let k = 0; k < 2; k++) {
            const lp = k ? sp[1] : lerp(sp[0], sp[1], 0.55)
            const ld = norm(add(sd, add(mul(UP, 0.4), mul(fr.y, k ? 0.5 : -0.45))))
            veinedLeaf(ctx, m, leafFrame(lp, ld, side), pLen * 0.52, pLen * 0.24, {
              shape: 'diamond', serr: 0.22, glowVein: 0.18, glowEdge: 0.38, droop: 0.15, nu: 3, nv: 4, seed: seed + i * 7 + j * 3 + k,
            })
          }
          // Tiny crystal dew-tip at each pinna end.
          if (j === pairs || j === 2) {
            turned(m, sp[2], sd, H * 0.006, ROOTED_CRYSTAL, { sides: 4, paint: v => m.skin(0.8, 1, 0.5).ink(pal.tip).glow(pal.glow2, (0.4 + 0.6 * v) * lit) })
          }
        }
      }
    })
    if (pulled) for (let k = from; k < m.n; k++) if (m.posA[k * 3 + 1] < 0.004 * H) m.posA[k * 3 + 1] = 0.004 * H
  }
}

/** Architectural radiating crystal-lace umbel flower on a tall bolted carrot scape. */
function carrotUmbel(ctx, m, crownP, H, a0, ph) {
  const { pal, lit } = ctx, top = add(crownP, [Math.cos(a0) * H * 0.06, H * 0.95, Math.sin(a0) * H * 0.06])
  const st = stalk(ctx, m, curve([crownP, add(crownP, [0, H * 0.45, 0]), top], ctx.k(16, 7)), H * 0.015, H * 0.008, { f0: 0, f1: 0.42, ph0: ph, sides: 7, ribs: 6, flare: 0.2 })
  const R = H * 0.22, nRay = Math.max(8, ctx.count(14))
  hang(m, st.tip, st.dir, [st.f1, st.ph1], swingFrom(st.tip, R * 1.2, H * 0.07, ph), () => {
    for (let i = 0; i < nRay; i++) {
      const a = i / nRay * TAU + a0, q = i % 2 ? 1 : 0.58
      const d = norm([Math.cos(a) * 0.82 * q, 0.6 + (1 - q) * 0.4, Math.sin(a) * 0.82 * q])
      const end = mad(st.tip, d, R * mix(0.65, 1.05, q))
      tube(m, [st.tip, add(lerp(st.tip, end, 0.5), [0, R * 0.14, 0]), end], { keepRoot: true, sides: 4, radius: () => H * 0.0035, paint: t => m.skin(0.55, 0.7).ink(pal.stemAt(0.7 + t * 0.3)).glow(pal.glow, t * 0.4 * lit) })
      // Sub-umbel cluster of crystal florets.
      for (let k = 0; k < 5; k++) {
        const ba = k / 5 * TAU + i, bd = norm([Math.cos(ba) * 0.5, 0.85, Math.sin(ba) * 0.5])
        const fp = mad(end, bd, R * 0.16)
        tube(m, [end, fp], { keepRoot: true, sides: 3, radius: () => H * 0.002, paint: () => m.skin(0.6, 0.7).ink(pal.threadAt(0.6)).glow() })
        turned(m, fp, bd, H * 0.011, ROOTED_CRYSTAL, { sides: 5, paint: v => m.skin(0.85, 1, 0.5).ink(pal.tip).glow(pal.glow2, (0.5 + 0.5 * v) * lit) })
      }
    }
  })
}

export function vegcarrot(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bed: 3, row: 2.5, umbel: 2.2, twin: 2.3 }))
  const facets = ctx.once('facets', r => r.pick([6, 6, 7, 8])), a0 = rng.range(0, TAU)
  const depth = H * 0.74 * Math.max(0.45, g.deep ?? 0.9), gap = H * mix(0.2, 0.34, g.spread)
  const n = plan === 'twin' ? rng.int(3, 4) : plan === 'umbel' ? rng.int(3, 4) : rng.int(4, 6)

  const spots = []
  for (let i = 0; i < n; i++) {
    if (plan === 'row') spots.push({ p: [((i / Math.max(1, n - 1)) - 0.5) * gap * (n - 1) * 0.9, 0, rng.range(-0.18, 0.18) * gap], sc: rng.range(0.78, 1.12) })
    else if (i === 0 && (plan === 'umbel' || plan === 'twin')) spots.push({ p: [0, 0, 0], sc: 1.15 })
    else { const a = a0 + i * GOLDEN, r = gap * Math.sqrt(i + 0.5) * 0.65; spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: rng.range(0.72, 1.08) }) }
  }
  const nPull = rng.chance(0.62) ? 1 : 0
  spots.forEach((sp, i) => {
    const pulled = i === n - 1 && nPull > 0 && n > 1, L = depth * sp.sc, R = L * rng.range(0.13, 0.19) * (g.tipSize ?? 1)
    if (!pulled) {
      if (plan === 'twin' && i === 0) {
        // Dramatic forked twin-prong crystal carrot sharing one crown.
        for (const s of [-1, 1]) {
          const F = frame([Math.cos(a0) * s * R * 0.35, 0, Math.sin(a0) * s * R * 0.35], norm([Math.cos(a0) * s * -0.22, 1, Math.sin(a0) * s * -0.22]))
          crystalCarrot(ctx, m, F, L * (s > 0 ? 1.05 : 0.88), R * 0.78, { sides: facets, ph: 0.1, seed: a0 + s * 2, tone: s * 0.05 })
        }
        carrotFronds(ctx, m, [0, 0.07 * L, 0], UP, H * sp.sc * 0.86, { n: 9, ph: 0.1, seed: a0 })
      } else {
        const F = frame(sp.p, norm([rng.range(-0.07, 0.07), 1, rng.range(-0.07, 0.07)]))
        const crown = crystalCarrot(ctx, m, F, L, R, { sides: facets, ph: i * 0.14, seed: a0 + i * 2.3, tone: rng.range(-0.08, 0.08) })
        carrotFronds(ctx, m, crown, F.y, H * sp.sc * 0.78, { n: rng.int(5, 8), ph: i * 0.14, seed: a0 + i * 5 })
        if (plan === 'umbel' && i === 0) carrotUmbel(ctx, m, crown, H, a0, 0.1)
      }
      return
    }
    glowHole(ctx, m, sp.p, R * 1.4, 10 + i)
    const pa = a0 + 1.1, dir = norm([Math.cos(pa), 0.12, Math.sin(pa)])
    const pos = add(sp.p, [Math.cos(pa + 1.5) * R * 3.2, R * 1.1, Math.sin(pa + 1.5) * R * 3.2])
    const F = frame(pos, dir, UP), from = m.n
    const crown = crystalCarrot(ctx, m, F, L * 0.95, R * 0.95, { sides: facets, ph: 0.5, seed: 35, pulled: true })
    pinStill(m, from, 0.5)
    const dy = seatOnGround(m, from, -0.002 * H)
    carrotFronds(ctx, m, [crown[0], crown[1] + dy, crown[2]], F.y, H * sp.sc * 0.62, { n: 5, ph: 0.5, seed: 42, pulled: true })
  })
}

// ---- 7. BEETROOT (vegbeetroot) — Beetroots with veins of light ----

/** Deep bulbous beetroot webbed with raised glowing vascular veins and luminous target rings. */
function beetBody(ctx, m, F, L, R, { ph = 0, seed = 0, tone = 0, pulled = false } = {}) {
  const { pal, lit } = ctx
  const prof = v => {
    const r = R / L * table([[0, 0], [0.22, 0.07], [0.42, 0.22], [0.6, 0.85], [0.76, 1.02], [0.89, 0.82], [0.96, 0.36], [1, 0]], v)
    return [r, -0.84 + v * 1.04]
  }
  const bend = v => [Math.sin(v * 2.5 + seed) * 0.05 * (1 - v), Math.cos(v * 2.1 + seed) * 0.05 * (1 - v)]
  const veinField = (a, v) => {
    const w1 = Math.abs(Math.sin(a * 4.5 + Math.sin(v * 7 + seed) * 0.7)) ** 14
    const w2 = Math.abs(Math.sin(a * 9 - v * 9 + seed * 1.7)) ** 18 * 0.7
    const ring = Math.abs(Math.sin(v * 16 + Math.cos(a * 3) * 0.45)) ** 14 * smooth(0.42, 0.88, v) * 0.65
    return clamp(Math.max(w1, w2, ring))
  }
  rootSolid(ctx, m, F, L, {
    nu: 28, nv: 26, prof, bend,
    mod: (a, v, r) => r * (1 + 0.05 * veinField(a, v) + 0.03 * noise(Math.cos(a) * 3 + seed, v * 8, Math.sin(a) * 3)),
    paint: (u, v, p, sp) => {
      const a = u * TAU, vn = veinField(a, v), tipG = smooth(0.24, 0, v)
      const skin = pal.backAt(clamp(0.06 + tone + v * 0.28))
      const col = mixc(skin, pal.rim, vn * 0.82)
      m.root(sp, UP, false).bind(0, ph).flex(0, 1 - v, ph)
        .skin(0.42 + vn * 0.42, 0.62 + vn * 0.3, vn * 0.15)
        .ink(ctx.mark(col, m.world(p), v), 0.52 + 0.48 * smooth(0.15, 0.85, v))
        .glow(vn > 0.55 ? pal.glow2 : pal.glow, clamp(vn * 0.98 + tipG * 0.65) * lit)
    },
  })
  const hairs = []
  for (let i = 0; i < 16; i++) {
    const v = mix(0.08, 0.48, (i + 0.5) / 16), a = i * GOLDEN + seed, [r, y] = prof(v), [bx, bz] = bend(v)
    hairs.push({ p: [Math.cos(a) * r * 0.9 + bx, y, Math.sin(a) * r * 0.9 + bz], c: [bx, y, bz], d: norm([Math.cos(a), -0.45, Math.sin(a)]), v })
  }
  rootHairs(ctx, m, F, L, hairs, { ph, pulled, lenScale: 0.14 })
  return toWorld(F, [0, 0.19 * L, 0])
}

/** Glossy heart-shaped beetroot leaves with thick glowing midribs and branching neon veins. */
function beetGreens(ctx, m, crownP, axis, H, { n = 7, ph = 0, seed = 0, pulled = false } = {}) {
  const { rng, pal, lit } = ctx, f0 = frame(crownP, axis)
  for (let i = 0; i < n; i++) {
    const a = pulled ? (i / Math.max(1, n - 1) - 0.5) * 1.5 : i * GOLDEN + seed
    const q = pulled ? 0.8 : Math.sqrt((i + 0.5) / n)
    const spread = pulled ? 0.45 : mix(0.24, 0.88, q)
    const localD = pulled ? norm([Math.sin(a) * 0.5, 1, 0.22]) : norm([Math.cos(a) * spread, 1, Math.sin(a) * spread])
    const d = norm(dirToWorld(f0, localD)), Ll = H * rng.range(0.62, 1.0) * (1.1 - q * 0.24) * (pulled ? 0.72 : 1)
    const pet = Ll * 0.36, endP = mad(crownP, d, pet), mid = add(lerp(crownP, endP, 0.5), [0, pet * 0.12, 0])
    const from = hang(m, crownP, d, [0, ph], swingFrom(crownP, Ll, Ll * (pulled ? 0.04 : 0.18), ph + i * 0.12), () => {
      tube(m, [crownP, mid, endP], {
        keepRoot: true, sides: 6, radius: t => H * 0.017 * (1.2 - t * 0.45),
        paint: t => m.skin(0.65, 0.8).ink(pal.discAt(clamp(0.32 + t * 0.5))).glow(pal.glow, (0.45 + 0.35 * (1 - t)) * lit),
      })
      veinedLeaf(ctx, m, leafFrame(endP, norm(add(d, [0, -0.25, 0]))), Ll * 0.72, Ll * 0.52, {
        shape: 'heart', serr: 0, cup: 0.2, blister: 0.45, droop: pulled ? 0.14 : 0.36, veins: 7,
        glowVein: 0.72, glowEdge: 0.25, gloss: 0.82, veinCol: pal.glow, tone: rng.range(-0.1, 0.08), nu: 10, nv: 12, seed: seed + i * 3,
      })
    })
    if (pulled) for (let k = from; k < m.n; k++) if (m.posA[k * 3 + 1] < 0.004 * H) m.posA[k * 3 + 1] = 0.004 * H
  }
}

export function vegbeetroot(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ clump: 3, giant: 2.5, row: 2.2, bolted: 2.3 }))
  const a0 = rng.range(0, TAU), depth = H * 0.62 * Math.max(0.45, g.deep ?? 0.85)
  const gap = H * mix(0.24, 0.42, g.spread)
  const n = plan === 'giant' ? 3 : plan === 'row' ? rng.int(4, 5) : rng.int(3, 5)

  const spots = []
  for (let i = 0; i < n; i++) {
    if (plan === 'row') spots.push({ p: [((i / Math.max(1, n - 1)) - 0.5) * gap * (n - 1) * 0.9, 0, rng.range(-0.14, 0.14) * gap], sc: rng.range(0.76, 1.08) })
    else if (i === 0 && (plan === 'giant' || plan === 'bolted')) spots.push({ p: [0, 0, 0], sc: plan === 'giant' ? 1.3 : 1.05 })
    else { const a = a0 + i * GOLDEN, r = gap * Math.sqrt(i + 0.5) * 0.7; spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: rng.range(0.68, 0.96) }) }
  }
  const nPull = rng.chance(0.58) ? 1 : 0
  spots.forEach((sp, i) => {
    const pulled = i === n - 1 && nPull > 0 && n > 1, L = depth * sp.sc, R = L * rng.range(0.32, 0.44) * (g.tipSize ?? 1)
    if (!pulled) {
      const F = frame(sp.p, norm([rng.range(-0.07, 0.07), 1, rng.range(-0.07, 0.07)]))
      const crown = beetBody(ctx, m, F, L, R, { ph: i * 0.16, seed: a0 + i * 2.9, tone: rng.range(-0.06, 0.08) })
      beetGreens(ctx, m, crown, F.y, H * sp.sc * 0.76, { n: rng.int(6, 9), ph: i * 0.16, seed: a0 + i * 4 })
      if (plan === 'bolted' && i === 0) {
        const st = stalk(ctx, m, curve([crown, add(crown, [0, H * 0.5, 0]), add(crown, [Math.cos(a0) * H * 0.1, H * 1.05, Math.sin(a0) * H * 0.1])], ctx.k(16, 7)),
          H * 0.017, H * 0.005, { f0: 0, f1: 0.45, ph0: 0.1, sides: 6, ribs: 5, glow: t => [pal.glow, 0.45 * t] })
        for (let k = 0; k < 12; k++) {
          const t = mix(0.45, 0.98, k / 11), nd = st.at(t), fa = a0 + k * GOLDEN
          const fd = norm([Math.cos(fa) * 0.7, 0.5, Math.sin(fa) * 0.7])
          hang(m, nd.p, fd, [nd.flex, nd.phase], swingFrom(nd.p, H * 0.06, H * 0.04, k * 0.1), () => {
            turned(m, nd.p, fd, H * 0.018 * (1.2 - t * 0.4), ROOTED_BALL, { sides: 6, paint: v => m.skin(0.7, 0.9).ink(pal.nubAt(0.3 + v * 0.7)).glow(pal.glow2, (0.4 + 0.6 * v) * lit) })
          })
        }
      }
      return
    }
    glowHole(ctx, m, sp.p, R * 1.1, 20 + i)
    const pa = a0 + 1.5, dir = norm([Math.cos(pa), 0.15, Math.sin(pa)])
    const pos = add(sp.p, [Math.cos(pa + 1.4) * R * 2.2, R * 1.15, Math.sin(pa + 1.4) * R * 2.2])
    const F = frame(pos, dir, UP), from = m.n
    const crown = beetBody(ctx, m, F, L * 0.92, R * 0.94, { ph: 0.45, seed: 62, pulled: true })
    pinStill(m, from, 0.45)
    const dy = seatOnGround(m, from, -0.002 * H)
    beetGreens(ctx, m, [crown[0], crown[1] + dy, crown[2]], F.y, H * sp.sc * 0.58, { n: 5, ph: 0.45, seed: 67, pulled: true })
  })
}

// ---- 8. RADISH (vegradish) — Bi-tone ember/star radishes ----

/** Crisp bi-tone radish bulb: deep saturated shoulder grading sharply to incandescent white-glowing tip & rat-tail root. */
function radishBulb(ctx, m, F, L, R, { icicle = false, ph = 0, seed = 0, tone = 0, pulled = false } = {}) {
  const { pal, lit } = ctx
  const prof = v => {
    const r = R / L * (icicle
      ? table([[0, 0], [0.16, 0.16], [0.42, 0.54], [0.7, 0.88], [0.88, 1.0], [0.96, 0.58], [1, 0]], v)
      : table([[0, 0], [0.28, 0.06], [0.46, 0.25], [0.64, 0.94], [0.78, 1.02], [0.92, 0.72], [1, 0]], v))
    return [r, icicle ? -0.92 + v * 1.04 : -0.78 + v * 1.02]
  }
  const bend = v => [Math.sin(v * 2.4 + seed) * 0.04 * (1 - v), Math.cos(v * 2 + seed) * 0.04 * (1 - v)]
  rootSolid(ctx, m, F, L, {
    nu: 24, nv: 24, prof, bend,
    mod: (a, v, r) => r * (icicle ? 1 + 0.05 * Math.sin(a * 3 + v * 14 + seed) * Math.sin(Math.PI * v) : 1 + 0.025 * noise(Math.cos(a) * 3 + seed, v * 9, Math.sin(a) * 3)),
    paint: (u, v, p, sp) => {
      const a = u * TAU
      const cut = icicle ? smooth(0.45, 0.75, v) : smooth(0.48, 0.7, v)
      const hot = 1 - cut
      const swirl = icicle ? Math.abs(Math.sin(a * 3 + v * 14 + seed)) ** 10 * 0.5 : 0
      const col = mixc(pal.tip, pal.discAt(clamp(0.28 + tone + v * 0.35)), cut)
      m.root(sp, UP, false).bind(0, ph).flex(0, 1 - v, ph)
        .skin(0.55 + hot * 0.35, 0.85, 0.14)
        .ink(ctx.mark(col, m.world(p), v), 0.65 + 0.35 * v)
        .glow(hot > 0.45 ? pal.glow2 : pal.glow, clamp(hot * 0.92 + swirl) * lit)
    },
  })
  const hairs = []
  for (let i = 0; i < 12; i++) {
    const v = mix(0.08, 0.44, (i + 0.5) / 12), a = i * GOLDEN + seed, [r, y] = prof(v), [bx, bz] = bend(v)
    hairs.push({ p: [Math.cos(a) * r * 0.9 + bx, y, Math.sin(a) * r * 0.9 + bz], c: [bx, y, bz], d: norm([Math.cos(a), -0.45, Math.sin(a)]), v })
  }
  rootHairs(ctx, m, F, L, hairs, { ph, pulled, lenScale: 0.14 })
  return toWorld(F, [0, (icicle ? 0.11 : 0.23) * L, 0])
}

/** Crisp serrated lyre-lobed radish rosette. */
function radishTops(ctx, m, crownP, axis, H, { n = 6, ph = 0, seed = 0, pulled = false } = {}) {
  const { rng, pal } = ctx, f0 = frame(crownP, axis)
  for (let i = 0; i < n; i++) {
    const a = pulled ? (i / Math.max(1, n - 1) - 0.5) * 1.4 : i * GOLDEN + seed
    const q = pulled ? 0.8 : Math.sqrt((i + 0.5) / n)
    const spread = pulled ? 0.45 : mix(0.32, 0.95, q)
    const localD = pulled ? norm([Math.sin(a) * 0.5, 1, 0.2]) : norm([Math.cos(a) * spread, 1, Math.sin(a) * spread])
    const d = norm(dirToWorld(f0, localD)), Ll = H * rng.range(0.54, 0.88) * (1.1 - q * 0.26) * (pulled ? 0.72 : 1)
    const pet = Ll * 0.22, endP = mad(crownP, d, pet)
    const from = hang(m, crownP, d, [0, ph], swingFrom(crownP, Ll, Ll * (pulled ? 0.04 : 0.18), ph + i * 0.11), () => {
      tube(m, [crownP, endP], { keepRoot: true, sides: 4, radius: t => H * 0.015 * (1 - t * 0.4), paint: () => m.skin(0.5, 0.55).ink(pal.leafAt(0.28)).glow() })
      veinedLeaf(ctx, m, leafFrame(endP, d), Ll * 0.84, Ll * 0.38, {
        shape: 'lyre', serr: 0.14, cup: 0.16, droop: pulled ? 0.1 : 0.34, veins: 6, glowVein: 0.28, glowEdge: 0.42, gloss: 0.45, tone: rng.range(-0.08, 0.1), nu: 7, nv: 10, seed: seed + i * 3,
      })
    })
    if (pulled) for (let k = from; k < m.n; k++) if (m.posA[k * 3 + 1] < 0.004 * H) m.posA[k * 3 + 1] = 0.004 * H
  }
}

export function vegradish(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bunch: 3, icicle: 2.5, ring: 2.2, scattered: 2.3 }))
  const icicle = plan === 'icicle', a0 = rng.range(0, TAU)
  const depth = H * (icicle ? 0.78 : 0.56) * Math.max(0.45, g.deep ?? 0.85)
  const n = plan === 'bunch' ? rng.int(5, 8) : rng.int(4, 7), gap = H * mix(0.2, 0.34, g.spread)

  const spots = []
  for (let i = 0; i < n; i++) {
    if (plan === 'ring') {
      const a = a0 + i / n * TAU, r = gap * 1.05
      spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: rng.range(0.8, 1.05) })
    } else {
      const a = a0 + i * GOLDEN, r = gap * 0.65 * Math.sqrt(i + 0.4) * (plan === 'bunch' ? 0.78 : 1.1)
      spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: rng.range(0.74, 1.12) })
    }
  }
  if (plan === 'ring') {
    // Central delicate 4-petaled radish flower spray rising from the center of the ring.
    const st = stalk(ctx, m, curve([[0, 0, 0], [0, H * 0.52, 0], [Math.cos(a0) * H * 0.06, H * 1.05, Math.sin(a0) * H * 0.06]], ctx.k(14, 6)),
      H * 0.014, H * 0.005, { f0: 0, f1: 0.42, ph0: 0.1, sides: 6, flare: 0.25 })
    for (let k = 0; k < 8; k++) {
      const t = mix(0.52, 1, k / 7), nd = st.at(t), fa = a0 + k * GOLDEN
      const fd = norm([Math.cos(fa) * 0.7, 0.7, Math.sin(fa) * 0.7]), ped = H * 0.07, fp = mad(nd.p, fd, ped)
      hang(m, nd.p, fd, [nd.flex, nd.phase], swingFrom(nd.p, ped + H * 0.05, H * 0.05, k * 0.14), () => {
        tube(m, [nd.p, fp], { keepRoot: true, sides: 3, radius: () => H * 0.0035, paint: () => m.skin(0.5, 0.5).ink(pal.stemAt(0.7)).glow() })
        starFlower(ctx, m, frame(fp, fd), H * rng.range(0.045, 0.068), { petals: 4, cup: 0.16, reflex: 0.12, glow: 0.88, cone: true, seed: k })
      })
    }
  }
  const nPull = plan === 'scattered' ? 2 : rng.chance(0.55) ? 1 : 0
  spots.forEach((sp, i) => {
    const pulled = i >= n - nPull && n > 2, L = depth * sp.sc
    const R = L * (icicle ? rng.range(0.18, 0.24) : rng.range(0.32, 0.42)) * (g.tipSize ?? 1)
    if (!pulled) {
      const F = frame(sp.p, norm([rng.range(-0.08, 0.08), 1, rng.range(-0.08, 0.08)]))
      const crown = radishBulb(ctx, m, F, L, R, { icicle, ph: i * 0.13, seed: a0 + i * 2.1, tone: rng.range(-0.08, 0.08) })
      radishTops(ctx, m, crown, F.y, H * sp.sc * 0.68, { n: rng.int(5, 7), ph: i * 0.13, seed: a0 + i * 3 })
      return
    }
    glowHole(ctx, m, sp.p, R * 1.15, 30 + i)
    const pa = a0 + i * 1.7 + 0.5, dir = norm([Math.cos(pa), 0.14, Math.sin(pa)])
    const pos = add(sp.p, [Math.cos(pa + 1.5) * R * 2.3, R * 1.1, Math.sin(pa + 1.5) * R * 2.3])
    const F = frame(pos, dir, UP), from = m.n
    const crown = radishBulb(ctx, m, F, L * 0.92, R * 0.94, { icicle, ph: 0.4 + i * 0.15, seed: 50 + i * 4, pulled: true })
    pinStill(m, from, 0.4 + i * 0.15)
    const dy = seatOnGround(m, from, -0.002 * H)
    radishTops(ctx, m, [crown[0], crown[1] + dy, crown[2]], F.y, H * sp.sc * 0.55, { n: 4, ph: 0.4 + i * 0.15, seed: 55 + i * 3, pulled: true })
  })
}

// ---- 9. ONION (vegonion) — Nested translucent glass onion bulbs & firework umbels ----

/** Concentric 3-layer translucent glass onion bulb with meridian ribs and glowing root beard. */
function glassOnion(ctx, m, F, L, R, { ph = 0, seed = 0, tone = 0, pulled = false } = {}) {
  const { pal, lit } = ctx
  // v = 0 basal plate (y = -0.58), v = 1 tapered neck (y = +0.42).
  const prof = v => {
    const r = R / L * table([[0, 0], [0.05, 0.3], [0.18, 0.82], [0.42, 1.02], [0.68, 0.8], [0.85, 0.34], [0.95, 0.22], [1, 0]], v)
    return [r, -0.58 + v * 1.0]
  }
  // Solid basal plate unifying all 3 nested onion scales and the hanging root beard.
  rootSolid(ctx, m, F, L, {
    nu: 16, nv: 6,
    prof: v => [R / L * 0.34 * Math.sin(v * Math.PI) ** 0.5, -0.58 + v * 0.14],
    paint: (u, v, p, sp) => m.root(sp, UP, false).bind(0, ph).flex(0, 0.05, ph).skin(0.4, 0.5).ink(pal.stemAt(0.25), 0.65).glow(pal.glow, 0.25 * lit),
  })
  // 1) Blazing innermost heart seated on the basal plate (solid).
  rootSolid(ctx, m, F, L, {
    nu: 14, nv: 12,
    prof: v => { const [r] = prof(v); return [r * 0.38, -0.55 + v * 0.78] },
    paint: (u, v, p, sp) => m.root(sp, UP, false).bind(0, ph).flex(0, v, ph)
      .skin(0.85, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * Math.sin(v * Math.PI)) * lit),
  })
  // 2) Middle pearlescent glowing glass scale layer rising from the basal plate.
  rootSolid(ctx, m, F, L, {
    nu: 20, nv: 16, glass: true,
    prof: v => { const [r] = prof(v); return [r * 0.7, -0.56 + v * 0.88] },
    mod: (a, v, r) => r * (1 + 0.025 * Math.abs(Math.cos(a * 6))),
    paint: (u, v, p, sp) => {
      const mer = Math.abs(Math.cos(u * TAU * 6)) ** 14
      m.root(sp, UP, false).bind(0, ph).flex(0, v, ph)
        .skin(0.86 - mer * 0.25, 0.95, 0.55)
        .ink(pal.discAt(clamp(0.32 + tone + v * 0.45)), 1)
        .glow(pal.glow, clamp(0.28 + mer * 0.55) * lit)
    },
  })
  // 3) Outer papery-glass ribbed onion tunic.
  rootSolid(ctx, m, F, L, {
    nu: 28, nv: 22, glass: true,
    prof,
    mod: (a, v, r) => r * (1 + 0.03 * Math.abs(Math.cos(a * 7 + seed)) + 0.018 * noise(Math.cos(a) * 3 + seed, v * 7, Math.sin(a) * 3)),
    paint: (u, v, p, sp) => {
      const mer = Math.abs(Math.cos(u * TAU * 7 + seed)) ** 18
      const col = mixc(pal.backAt(clamp(0.4 + tone + v * 0.3)), pal.rim, mer * 0.6)
      m.root(sp, UP, false).bind(0, ph).flex(0, v, ph)
        .skin(0.9 - mer * 0.35, 0.96, 0.42)
        .ink(ctx.mark(col, m.world(p), v), 0.75 + 0.25 * v)
        .glow(pal.glow, clamp(mer * 0.55 + smooth(0.12, 0, v) * 0.4) * lit)
    },
  })
  // Iconic dense hanging onion root beard from the basal plate!
  const hairs = []
  for (let i = 0; i < 20; i++) {
    const a = i * GOLDEN + seed, q = Math.sqrt((i + 0.5) / 20), r = (R / L) * 0.26 * q
    hairs.push({ p: [Math.cos(a) * r, -0.56, Math.sin(a) * r], c: [0, -0.56, 0], d: norm([Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35]), v: 0.05 })
  }
  rootHairs(ctx, m, F, L, hairs, { ph, pulled, thick: 0.005, lenScale: 0.28 })
  return toWorld(F, [0, 0.36 * L, 0])
}

/** Hollow tubular green onion shoots + optional towering spherical firework allium flower! */
function onionShoots(ctx, m, crownP, axis, H, { n = 6, bloom = false, ph = 0, seed = 0, pulled = false } = {}) {
  const { rng, pal, lit } = ctx, f0 = frame(crownP, axis)
  for (let i = 0; i < n; i++) {
    const a = pulled ? (i / Math.max(1, n - 1) - 0.5) * 1.2 : i * GOLDEN + seed
    const q = pulled ? 0.8 : Math.sqrt((i + 0.5) / n)
    const spread = pulled ? 0.35 : mix(0.08, 0.42, q)
    const localD = pulled ? norm([Math.sin(a) * 0.35, 1, 0.18]) : norm([Math.cos(a) * spread, 1, Math.sin(a) * spread])
    const d = norm(dirToWorld(f0, localD)), L = H * rng.range(0.55, 0.92) * (1.05 - q * 0.25) * (pulled ? 0.72 : 1)
    const N = ctx.k(12, 5), pts = []; let p = crownP, e = d
    for (let j = 0; j <= N; j++) { pts.push(p); p = mad(p, e, L / N); e = norm(add(e, [0, -(pulled ? 0.35 : 0.45) / N * (j / N), 0])) }
    const from = hang(m, crownP, d, [0, ph], swingFrom(crownP, L, L * (pulled ? 0.04 : 0.2), ph + i * 0.13), () => {
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(7), cap: 'point',
        radius: t => H * 0.017 * (1.05 - t * 0.78),
        paint: t => {
          const ring = Math.abs(Math.sin(t * 28 + seed)) ** 26
          m.skin(0.68, 0.85, 0.12).ink(pal.leafAt(clamp(0.22 + t * 0.62)), 0.6 + 0.4 * t).glow(pal.glow, (ring * 0.55 + t ** 3 * 0.35) * lit)
        },
      })
    })
    if (pulled) for (let k = from; k < m.n; k++) if (m.posA[k * 3 + 1] < 0.004 * H) m.posA[k * 3 + 1] = 0.004 * H
  }
  if (bloom && !pulled) {
    const sh = H * rng.range(0.95, 1.15), top = add(crownP, [Math.cos(seed) * H * 0.06, sh, Math.sin(seed) * H * 0.06])
    const st = stalk(ctx, m, curve([crownP, add(crownP, [Math.cos(seed) * H * 0.02, sh * 0.5, Math.sin(seed) * H * 0.02]), top], ctx.k(16, 7)),
      H * 0.02, H * 0.012, {
        f0: 0, f1: 0.42, ph0: ph, sides: 8, flare: 0,
        radius: t => H * mix(0.018, 0.011, t) * (1 + 0.45 * Math.exp(-((t - 0.24) ** 2) * 35)),
        glow: t => [pal.glow, 0.3 * Math.exp(-((t - 0.24) ** 2) * 35)],
      })
    const R = H * rng.range(0.11, 0.16), nf = Math.max(24, ctx.count(56))
    hang(m, st.tip, st.dir, [st.f1, st.ph1], swingFrom(st.tip, R * 1.2, H * 0.06, ph), () => {
      turned(m, mad(st.tip, st.dir, -R * 0.12), st.dir, R * 0.16, PROFILES.ball, { sides: 7, paint: () => m.skin(0.7, 0.8).ink(pal.tip).glow(pal.glow2, 0.85 * lit) })
      for (let i = 0; i < nf; i++) {
        const y = 1 - (i + 0.5) / nf * 1.85, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLDEN + seed
        const dd = [Math.cos(a) * r, y, Math.sin(a) * r], fp = mad(st.tip, dd, R * 0.88)
        tube(m, [st.tip, fp], { keepRoot: true, sides: 3, cap: 'none', radius: () => H * 0.0018, paint: t => m.skin(0.6, 0.7).ink(pal.threadAt(0.3 + t * 0.6)).glow(pal.glow, t * 0.35 * lit) })
        turned(m, fp, dd, R * 0.085, [[0, -0.2], [0.3, 0], [1, 0.55], [0.65, 1.3], [0, 1.6]], {
          sides: 5, paint: v => m.skin(0.82, 0.9, 0.3).ink(pal.discAt(0.45 + v * 0.55)).glow(i % 2 ? pal.glow2 : pal.glow, (0.45 + 0.55 * v) * lit),
        })
      }
    })
  }
}

export function vegonion(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ blooming: 3, shallot: 2.5, giant: 2.2, harvest: 2.3 }))
  const a0 = rng.range(0, TAU), depth = H * 0.42 * Math.max(0.45, g.deep ?? 0.8)
  const n = plan === 'giant' ? 1 : plan === 'shallot' ? rng.int(4, 6) : rng.int(3, 5)
  const gap = H * mix(0.18, 0.32, g.spread)

  const spots = []
  for (let i = 0; i < n; i++) {
    if (i === 0 && (plan === 'giant' || plan === 'blooming')) spots.push({ p: [0, 0, 0], sc: plan === 'giant' ? 1.45 : 1.12 })
    else { const a = a0 + i * GOLDEN, r = gap * Math.sqrt(i + 0.4) * (plan === 'shallot' ? 0.6 : 0.8); spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: rng.range(0.72, 1.02) }) }
  }
  const nPull = plan === 'harvest' ? 2 : plan === 'giant' ? 0 : rng.chance(0.5) ? 1 : 0
  spots.forEach((sp, i) => {
    const pulled = i >= n - nPull && n > 1, L = depth * sp.sc, R = L * rng.range(0.42, 0.54) * (g.tipSize ?? 1)
    if (!pulled) {
      const F = frame(sp.p, norm([rng.range(-0.06, 0.06), 1, rng.range(-0.06, 0.06)]))
      const crown = glassOnion(ctx, m, F, L, R, { ph: i * 0.16, seed: a0 + i * 2.3, tone: rng.range(-0.08, 0.08) })
      onionShoots(ctx, m, crown, F.y, H * sp.sc * 0.72, { n: rng.int(5, 8), bloom: plan === 'blooming' ? i < 2 : i === 0 && rng.chance(0.45), ph: i * 0.16, seed: a0 + i * 3 })
      return
    }
    glowHole(ctx, m, sp.p, R * 1.1, 40 + i)
    const pa = a0 + i * 1.9 + 0.6, dir = norm([Math.cos(pa), 0.14, Math.sin(pa)])
    const pos = add(sp.p, [Math.cos(pa + 1.5) * R * 2.4, R * 1.1, Math.sin(pa + 1.5) * R * 2.4])
    const F = frame(pos, dir, UP), from = m.n
    const crown = glassOnion(ctx, m, F, L * 0.9, R * 0.92, { ph: 0.45 + i * 0.15, seed: 70 + i * 3, pulled: true })
    pinStill(m, from, 0.45 + i * 0.15)
    const dy = seatOnGround(m, from, -0.002 * H)
    onionShoots(ctx, m, [crown[0], crown[1] + dy, crown[2]], F.y, H * sp.sc * 0.52, { n: 4, bloom: false, ph: 0.45 + i * 0.15, seed: 75 + i * 2, pulled: true })
  })
}

// ---- 10. GARLIC (veggarlic) — Clove lanterns & 360-degree coiled scapes ----

/** Multi-clove glowing garlic bulb wrapped in a gossamer translucent tunic (or peeling open like a lotus). */
function garlicBulb(ctx, m, F, L, R, { cloves = 8, open = false, ph = 0, seed = 0, pulled = false } = {}) {
  const { pal, lit } = ctx
  // Basal disc holding all cloves tightly together (solid).
  rootSolid(ctx, m, F, L, {
    nu: 18, nv: 8,
    prof: v => [R / L * 0.62 * Math.sin(v * Math.PI) ** 0.5, -0.48 + v * 0.16],
    paint: (u, v, p, sp) => m.root(sp, UP, false).bind(0, ph).flex(0, 0.05, ph).skin(0.35, 0.45).ink(pal.stemAt(0.25), 0.65).glow(),
  })
  // Individual glowing crescent cloves packed in a ring around the central hardneck stem!
  m.at(F, L)
  const rN = R / L
  for (let i = 0; i < cloves; i++) {
    const a = i / cloves * TAU + seed, ca = Math.cos(a), sa = Math.sin(a)
    const cPh = (ph + i / cloves) % 1
    const splay = open ? 0.34 : 0.04
    const cw = rN * Math.min(0.46, TAU / cloves * 0.46), cd = rN * 0.34
    surface(m, ctx.k(10, 6), ctx.k(12, 6), (u, v) => {
      const b = u * TAU, cb = Math.cos(b), sb = Math.sin(b)
      const env = Math.sin(Math.PI * Math.min(1, 0.04 + v * 0.96)) ** 0.62 * (1.08 - v * 0.22)
      const env0 = v === 0 || v === 1 ? 0 : env
      // Crescent wedge cross-section: rounded convex outer back, flatter inner face.
      const radLoc = cb * cd * env0 * (cb > 0 ? 1.15 : 0.65)
      const tanLoc = sb * cw * env0
      const rMid = rN * (0.48 * (1 - v * 0.52) + splay * v * 0.85) + 0.14 * rN * Math.sin(v * Math.PI)
      const y = -0.44 + v * 0.86
      const rx = rMid + radLoc
      return [ca * rx - sa * tanLoc, y, sa * rx + ca * tanLoc]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const y = -0.44 + v * 0.86, ridge = Math.max(0, Math.cos(u * TAU)) ** 3
        const col = mixc(pal.nubAt(clamp(0.18 + v * 0.55)), pal.tip, ridge * 0.4)
        m.root([0, y, 0], UP, false).bind(0, cPh).flex(0, v, cPh)
          .skin(0.72, 0.88, 0.35)
          .ink(col, 0.65 + 0.35 * ridge)
          .glow(i % 2 ? pal.glow2 : pal.glow, clamp(0.32 + ridge * 0.45 + smooth(0.65, 1, v) * 0.4) * lit)
      },
    })
  }
  m.at()
  // Gossamer papery-glass outer tunic hugging the clove ridges (or split into open husk petals).
  if (!open) {
    rootSolid(ctx, m, F, L, {
      nu: Math.max(24, cloves * 4), nv: 18, glass: true,
      prof: v => [rN * table([[0, 0], [0.06, 0.36], [0.22, 0.94], [0.46, 1.06], [0.72, 0.84], [0.88, 0.36], [0.96, 0.24], [1, 0]], v), -0.48 + v * 0.96],
      mod: (a, v, r) => r * (1 + 0.055 * Math.cos((a - seed) * cloves) * Math.sin(Math.PI * v)),
      paint: (u, v, p, sp) => {
        const valley = Math.max(0, -Math.cos((u * TAU - seed) * cloves)) ** 4
        m.root(sp, UP, false).bind(0, ph).flex(0, v, ph)
          .skin(0.92 - valley * 0.3, 0.9, 0.45)
          .ink(mixc(pal.rim, pal.backAt(0.5), valley * 0.5), 0.8 + 0.2 * v)
          .glow(pal.glow, valley * 0.4 * lit)
      },
    })
  }
  const hairs = []
  for (let i = 0; i < 18; i++) {
    const a = i * GOLDEN + seed, q = Math.sqrt((i + 0.5) / 18), r = rN * 0.45 * q
    hairs.push({ p: [Math.cos(a) * r, -0.46, Math.sin(a) * r], c: [0, -0.46, 0], d: norm([Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4]), v: 0.05 })
  }
  rootHairs(ctx, m, F, L, hairs, { ph, pulled, thick: 0.0045, lenScale: 0.24 })
  return toWorld(F, [0, 0.38 * L, 0])
}

/** Flat V-folded keeled garlic leaves + iconic 360-degree loop-the-loop garlic scape & glowing bulbil spathe! */
function garlicTop(ctx, m, crownP, axis, H, { scape = true, ph = 0, seed = 0, pulled = false } = {}) {
  const { rng, pal, lit } = ctx, f0 = frame(crownP, axis), rankA = seed
  const nL = pulled ? 4 : rng.int(5, 7)
  // Short central sheathed neck rising from crownP.
  const neckFrom = m.n, neckH = H * (pulled ? 0.14 : 0.24), neckTop = mad(crownP, axis, neckH)
  const neckS = stalk(ctx, m, [crownP, lerp(crownP, neckTop, 0.5), neckTop], H * 0.022, H * 0.014, { f0: 0, f1: pulled ? 0 : 0.14, ph0: ph, sides: 7, flare: 0.15 })
  if (pulled) pinStill(m, neckFrom, ph)
  for (let i = 0; i < nL; i++) {
    const t = mix(0.25, 0.98, i / Math.max(1, nL - 1)), nd = neckS.at(t), s = i % 2 ? 1 : -1
    const la = rankA + (s > 0 ? 0 : Math.PI) + rng.range(-0.12, 0.12)
    const localD = pulled ? norm([Math.cos(la) * 0.42, 0.9, Math.sin(la) * 0.42]) : norm([Math.cos(la) * mix(0.75, 0.32, t), 0.72 + t * 0.35, Math.sin(la) * mix(0.75, 0.32, t)])
    const d = norm(dirToWorld(f0, localD)), Ll = H * mix(0.46, 0.68, 1 - t * 0.4) * (pulled ? 0.65 : 1), W = H * 0.042
    const N = ctx.k(12, 5), pts = []; let p = nd.p, e = d
    for (let j = 0; j <= N; j++) { pts.push(p); p = mad(p, e, Ll / N); e = norm(add(e, [0, -(pulled ? 0.4 : 1.05) / N * (j / N), 0])) }
    const fs = frames(cleanPath(pts))
    const from = hang(m, nd.p, d, [nd.flex, nd.phase], swingFrom(nd.p, Ll, Ll * (pulled ? 0.03 : 0.2), ph + i * 0.1), () => {
      surface(m, 4, N, (u, v) => {
        const fr = fs[Math.round(v * N)], x = (u - 0.5) * 2
        const w = W * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.85)) ** 0.5) * (1 - smooth(0.55, 1, v) * 0.95)
        const sd = len(cross(fr.y, UP)) > 1e-4 ? norm(cross(fr.y, UP)) : fr.x, nn = cross(sd, fr.y)
        return add(fr.o, add(mul(sd, x * w * 0.5), mul(nn, Math.abs(x) * w * 0.34)))
      }, {
        thin: true, paint: (u, v) => {
          const ax = Math.abs(u - 0.5) * 2, keel = 1 - smooth(0, 0.2, ax), edge = smooth(0.8, 1, ax)
          m.skin(0.68, 0.58).ink(pal.leafAt(clamp(0.2 + v * 0.6 + ax * 0.1)), 0.6 + 0.4 * v).glow(pal.glow, clamp(keel * 0.42 + edge * 0.35) * lit)
        },
      })
    })
    if (pulled) for (let k = from; k < m.n; k++) if (m.posA[k * 3 + 1] < 0.004 * H) m.posA[k * 3 + 1] = 0.004 * H
  }
  // Iconic C1-continuous 360-degree coiled hardneck garlic scape ending in a glowing spathe bursting with bulbils.
  if (scape && !pulled) {
    const loopR = H * rng.range(0.085, 0.125), loopY = neckTop[1] + H * 0.26
    const X = [Math.cos(rankA + 0.4), 0, Math.sin(rankA + 0.4)], Z = [-X[2], 0, X[0]]
    const center = add([neckTop[0], loopY, neckTop[2]], mul(X, -loopR))
    const N = ctx.k(34, 14), pts = []
    for (let i = 0; i <= N; i++) {
      const t = i / N
      if (t < 0.26) {
        const u = t / 0.26
        pts.push([neckTop[0], mix(neckTop[1], loopY, u), neckTop[2]])
      } else if (t < 0.8) {
        const u = (t - 0.26) / 0.54, ang = u * TAU
        pts.push(add(center, add(mul(X, Math.cos(ang) * loopR), add(mul(UP, Math.sin(ang) * loopR), mul(Z, smooth(0, 1, u) * H * 0.055)))))
      } else {
        const u = (t - 0.8) / 0.2
        pts.push(add([neckTop[0], loopY + u * H * 0.26, neckTop[2]], add(mul(X, u * u * loopR * 0.45), mul(Z, H * 0.055))))
      }
    }
    const sc = stalk(ctx, m, pts, H * 0.013, H * 0.009, { f0: neckS.f1, f1: 0.46, ph0: ph, sides: 7, flare: 0, glow: t => [pal.glow, 0.35 * t] })
    // Swollen glowing spathe pod + long beak + pearl bulbils peeking out!
    const spL = H * 0.14
    hang(m, sc.tip, sc.dir, [sc.f1, sc.ph1], swingFrom(sc.tip, spL, H * 0.05, ph), () => {
      turned(m, sc.tip, sc.dir, H * 0.022, [[0, -0.2], [0.45, 0], [1.15, 0.8], [1.25, 1.8], [0.65, 3.0], [0.22, 4.6], [0, 6.4]], {
        sides: ctx.sides(9), paint: v => m.skin(0.78, 0.85, 0.25).ink(pal.discAt(clamp(0.35 + v * 0.55))).glow(v < 0.45 ? pal.glow2 : pal.glow, (0.5 + 0.5 * Math.sin(v * Math.PI)) * lit),
      })
      const fSp = frame(mad(sc.tip, sc.dir, H * 0.036), sc.dir)
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU + seed, bd = norm(add(mul(fSp.x, Math.cos(a)), add(mul(fSp.z, Math.sin(a)), mul(sc.dir, 0.3))))
        turned(m, mad(fSp.o, bd, H * 0.014), bd, H * 0.013, ROOTED_BALL, { sides: 6, paint: v => m.skin(0.85, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit) })
      }
    })
  }
}

export function veggarlic(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ hardneck: 3, braid: 2.5, open: 2.3, wild: 2.2 }))
  const a0 = rng.range(0, TAU), depth = H * 0.38 * Math.max(0.45, g.deep ?? 0.8)
  const n = plan === 'braid' ? rng.int(3, 4) : rng.int(2, 4), gap = H * mix(0.2, 0.34, g.spread)
  const cloves = Math.round(clamp(g.arms ?? 8, 6, 11))

  const spots = []
  for (let i = 0; i < n; i++) {
    const a = a0 + i * GOLDEN, r = i === 0 ? 0 : gap * Math.sqrt(i + 0.3) * 0.72
    spots.push({ p: [Math.cos(a) * r, 0, Math.sin(a) * r], sc: i === 0 ? 1.12 : rng.range(0.76, 1.0) })
  }
  const nPull = rng.chance(0.55) ? 1 : 0
  spots.forEach((sp, i) => {
    const pulled = i === n - 1 && nPull > 0 && n > 1, L = depth * sp.sc, R = L * rng.range(0.42, 0.54) * (g.tipSize ?? 1)
    if (!pulled) {
      const F = frame(sp.p, norm([rng.range(-0.06, 0.06), 1, rng.range(-0.06, 0.06)]))
      const crown = garlicBulb(ctx, m, F, L, R, { cloves, open: plan === 'open', ph: i * 0.2, seed: a0 + i * 2.1 })
      garlicTop(ctx, m, crown, F.y, H * sp.sc * 0.84, { scape: plan !== 'open' || i === 0, ph: i * 0.2, seed: a0 + i * 1.4 })
      return
    }
    glowHole(ctx, m, sp.p, R * 1.15, 50 + i)
    const pa = a0 + 1.8, dir = norm([Math.cos(pa), 0.15, Math.sin(pa)])
    const pos = add(sp.p, [Math.cos(pa + 1.5) * R * 2.3, R * 1.1, Math.sin(pa + 1.5) * R * 2.3])
    const F = frame(pos, dir, UP), from = m.n
    const crown = garlicBulb(ctx, m, F, L * 0.92, R * 0.94, { cloves, open: true, ph: 0.5, seed: 84, pulled: true })
    pinStill(m, from, 0.5)
    const dy = seatOnGround(m, from, -0.002 * H)
    garlicTop(ctx, m, [crown[0], crown[1] + dy, crown[2]], F.y, H * sp.sc * 0.55, { scape: false, ph: 0.5, seed: 88, pulled: true })
  })
}
