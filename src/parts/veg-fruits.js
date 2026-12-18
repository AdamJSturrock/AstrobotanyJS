// Fruiting vegetables, pods and gourd families:
// chilli (smouldering), tomato (lantern trusses), aubergine (lacquered velvet), peapod (glass/split pearl pods), pumpkin.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, smooth, sub, table, TAU, toWorld } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { calyxCup, cleanPath, compoundLeaf, hang, hash2, leafFrame, mixc, ROOTED_BALL, ROOTED_DROP, seal, stalk, starFlower, swingFrom, tendril, tint, UP, veinedLeaf } from './veg.js'

// ---- 20. CHILLI (vegchilli) — Smouldering ember pepper pods ----

/** Glossy curved/twisted smouldering chilli pod with calyx cup & glowing ember tip. Call inside hang(). */
function chilliPod(ctx, m, joinP, dir, L, R, { kind = 'cayenne', seed = 0 } = {}) {
  const { pal, lit } = ctx, reaper = kind === 'reaper', N = ctx.k(18, 8)
  const pts = []; let p = joinP, e = norm(dir)
  const sideA = seed * 3.7, side = norm(add(mul(perp(e), Math.cos(sideA)), mul(cross(e, perp(e)), Math.sin(sideA))))
  const bend = kind === 'candle' ? 0.25 : kind === 'weeping' ? 1.5 : reaper ? 1.35 : 0.95
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p); p = mad(p, e, L / N)
    const turn = Math.sin(t * Math.PI * (kind === 'weeping' ? 1.8 : 1.05)) * bend / N * 2.2
    const curlTip = reaper && t > 0.65 ? (t - 0.65) * 4.2 / N : 0
    e = norm(add(e, mul(side, turn + curlTip)))
  }
  const fs = frames(cleanPath(pts))
  // Crisp 5-toothed green calyx gripping the pod shoulder.
  calyxCup(ctx, m, frame(joinP, fs[0].y), R * 1.15, { sepals: 5, len: 1.05, width: 0.34, curl: 0.2, flare: 0.85, dark: 0.75, glow: 0.25, seed })
  // Closed smouldering pod body (r=0 at t=0 inside calyx, r=0 at t=1 pointed stinger tip).
  const radAt = t => {
    if (t <= 0 || t >= 1) return 0
    if (reaper) return R * table([[0, 0], [0.08, 0.78], [0.28, 1.15], [0.55, 0.92], [0.74, 0.36], [0.88, 0.16], [1, 0]], t)
    return R * table([[0, 0], [0.06, 0.68], [0.22, 1.0], [0.52, 0.84], [0.78, 0.44], [0.94, 0.16], [1, 0]], t)
  }
  const nu = ctx.sides(reaper ? 14 : 11)
  surface(m, nu, N, (u, v) => {
    const j = Math.round(v * N), fr = fs[j], a = u * TAU
    const wrinkle = reaper ? 1 + 0.16 * Math.sin(a * 4 + seed) * Math.sin(v * Math.PI) + 0.08 * Math.sin(v * 24 + a * 3) : 1 - 0.05 * Math.abs(Math.cos(a * 2 + seed)) * Math.sin(v * Math.PI)
    const r = radAt(v) * wrinkle
    return add(fr.o, add(mul(fr.x, Math.cos(a) * r), mul(fr.z, Math.sin(a) * r)))
  }, {
    loop: true,
    paint: (u, v, wp) => {
      const a = u * TAU
      const ember = smooth(0.28, 0.96, v)
      const crack = smooth(0.14, 0.02, Math.abs(noise(Math.cos(a) * 2.8 + seed, v * 5.5, Math.sin(a) * 2.8))) * smooth(0.12, 0.55, v)
      const darkBase = pal.backAt(clamp(0.05 + v * 0.25))
      const hotCol = mixc(pal.discAt(clamp(0.45 + v * 0.5)), pal.tip, ember * 0.55)
      const col = mixc(darkBase, hotCol, clamp(ember * 0.85 + crack * 0.85))
      m.skin(0.32 + ember * 0.55, 0.96, 0.14)
        .ink(ctx.mark(col, wp, v), 0.58 + 0.42 * (1 - v * 0.2))
        .glow(ember > 0.6 || crack > 0.5 ? pal.glow2 : pal.glow, clamp(ember ** 1.35 * 0.98 + crack * 0.85) * lit)
    },
  })
}

export function vegchilli(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ bush: 3, ornamental: 2.5, reaper: 2.3, weeping: 2.2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.024, 0.016, 0.036)
  const podKind = { bush: 'cayenne', ornamental: 'candle', reaper: 'reaper', weeping: 'weeping' }[plan]

  const growBranch = (p, dir, L, rad, f0, ph, level) => {
    const N = ctx.k(10, 5), pts = []; let q = p, d = norm(dir)
    const arch = plan === 'weeping' && level >= 1 ? -0.9 : 0.15
    for (let i = 0; i <= N; i++) {
      pts.push(q); q = mad(q, d, L / N)
      d = norm(add(d, [Math.sin(i * 1.1 + ph * 9) * 0.05, arch / N * (i / N), Math.cos(i * 1.1 + ph * 9) * 0.05]))
    }
    const f1 = clamp(f0 + (level === 0 ? 0.14 : 0.16), 0, 0.56)
    const st = stalk(ctx, m, pts, rad, rad * (level === 0 ? 0.72 : 0.52), {
      f0, f1, ph0: ph, ph1: ph + 0.04, sides: level === 0 ? 9 : 6, flare: level === 0 ? 0.55 : 0,
      glow: t => [pal.glow, level >= 1 ? t * 0.22 : 0],
    })
    if (level < 2) {
      const k = level === 0 ? rng.int(3, 5) : rng.int(2, 3)
      for (let i = 0; i < k; i++) {
        const t = level === 0 ? mix(0.62, 1, i / Math.max(1, k - 1)) : mix(0.45, 1, i / Math.max(1, k - 1))
        const nd = st.at(t), ba = a0 + i * GOLDEN + level * 1.4 + ph * 7
        const tilt = mix(0.42, 0.92, g.spread) * (level ? 0.85 : 1)
        const bd = norm([Math.cos(ba) * Math.sin(tilt), Math.cos(tilt), Math.sin(ba) * Math.sin(tilt)])
        growBranch(nd.p, bd, L * rng.range(0.62, 0.82), nd.r * 0.72, nd.flex, nd.phase, level + 1)
      }
    }
    if (level >= 1) {
      // Smooth glossy pointed pepper leaves along the branches.
      const nL = level === 1 ? 3 : 4
      for (let i = 0; i < nL; i++) {
        const t = mix(0.28, 0.95, i / Math.max(1, nL - 1)), nd = st.at(t), la = a0 + i * GOLDEN + ph * 11
        const ld = norm([Math.cos(la) * 0.9, 0.35, Math.sin(la) * 0.9]), Ll = H * rng.range(0.11, 0.18)
        hang(m, nd.p, ld, [nd.flex, nd.phase], swingFrom(nd.p, Ll, Ll * 0.16, ph + i * 0.12), () => {
          veinedLeaf(ctx, m, leafFrame(nd.p, ld), Ll, Ll * 0.45, { shape: 'ovate', serr: 0, cup: 0.18, droop: 0.22, veins: 6, glowVein: 0.22, gloss: 0.78, tone: -0.06, nu: 6, nv: 7, seed: i * 3 + ph * 20 })
        })
      }
    }
    if (level === 2) {
      // Smouldering chilli pods hanging below (or standing upright on 'ornamental') + occasional star blossoms!
      const nPods = plan === 'reaper' ? rng.int(1, 2) : rng.int(2, 3)
      for (let i = 0; i < nPods; i++) {
        const t = mix(0.35, 0.95, i / Math.max(1, nPods - 1)), nd = st.at(t)
        const upPod = plan === 'ornamental', pa = a0 + i * 2.4 + ph * 15
        const pedD = upPod ? norm([Math.cos(pa) * 0.28, 1, Math.sin(pa) * 0.28]) : norm([Math.cos(pa) * 0.32, -0.92, Math.sin(pa) * 0.32])
        const pedL = H * rng.range(0.035, 0.06), pEnd = mad(nd.p, pedD, pedL)
        const pL = H * (podKind === 'weeping' ? rng.range(0.2, 0.28) : podKind === 'reaper' ? rng.range(0.1, 0.14) : podKind === 'candle' ? rng.range(0.09, 0.13) : rng.range(0.13, 0.19)) * (g.tipSize ?? 1)
        const pR = pL * (podKind === 'reaper' ? 0.36 : podKind === 'weeping' ? 0.12 : 0.19)
        hang(m, nd.p, pedD, [nd.flex, nd.phase], swingFrom(nd.p, pedL + pL, H * 0.05, ph + i * 0.14), () => {
          tube(m, [nd.p, pEnd], { keepRoot: true, sides: 4, radius: () => H * 0.0045, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.65)).glow() })
          chilliPod(ctx, m, pEnd, pedD, pL, pR, { kind: podKind, seed: i * 4.1 + ph * 30 })
        })
      }
      if (rng.chance(0.45)) {
        const nd = st.at(0.88), fd = norm([Math.cos(ph * 25) * 0.5, 0.5, Math.sin(ph * 25) * 0.5]), fp = mad(nd.p, fd, H * 0.04)
        hang(m, nd.p, fd, [nd.flex, nd.phase], swingFrom(nd.p, H * 0.07, H * 0.03, ph), () => {
          tube(m, [nd.p, fp], { keepRoot: true, sides: 3, radius: () => H * 0.003, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.7)).glow() })
          starFlower(ctx, m, frame(fp, fd), H * 0.038, { petals: 5, cup: 0.18, reflex: 0.25, glow: 0.78, cone: true, seed: ph * 40 })
        })
      }
    }
  }
  growBranch([0, 0, 0], norm([Math.cos(a0) * 0.08, 1, Math.sin(a0) * 0.08]), H * 0.38, r0, 0, 0.1, 0)
}

// ---- 21. TOMATO (vegtomato) — Translucent lantern-orb tomatoes & star calyxes ----

/** One plump glossy glowing tomato (cherry orb, plum, or ribbed heirloom beefsteak) with inner glowing locules & 5-pointed star calyx. Call inside hang(). */
function tomatoFruit(ctx, m, topP, R, { heirloom = false, plum = false, ripe = 1, seed = 0 } = {}) {
  const { pal, lit } = ctx
  const squash = heirloom ? 0.76 : plum ? 1.24 : 0.94, ribs = heirloom ? 9 : 0
  const center = [topP[0], topP[1] - R * squash * 0.92, topP[2]]
  // Crisp 5-pointed star tomato calyx hat sitting right at topP!
  calyxCup(ctx, m, frame([topP[0], topP[1] + R * 0.04, topP[2]], [0, -1, 0]), R * 0.58, { sepals: 5, len: 1.15, width: 0.28, curl: -0.35, flare: 0.95, dark: 0.65, glow: 0.22, seed })
  const f = frame(center, UP)
  m.at(f, 1)
  // Glowing internal seed-chamber (locule) core joined up to the calyx/pedicel by a real placental column (zero floating).
  tube(m, [[0, R * squash * 0.45, 0], [0, R * squash * 0.94, 0]], {
    keepRoot: true, sides: 5, cap: 'round', radius: () => R * 0.14,
    paint: () => m.skin(0.75, 0.85).ink(pal.tip).glow(pal.glow, 0.7 * lit),
  })
  surface(m, ctx.k(14, 7), ctx.k(10, 5), (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const lobe = 1 + 0.22 * Math.cos(a * (heirloom ? 5 : 3) + seed) * sb
    return [Math.cos(a) * sb * R * 0.52 * lobe, -Math.cos(b) * R * squash * 0.62, Math.sin(a) * sb * R * 0.52 * lobe]
  }, {
    loop: true, paint: (u, v) => {
      const lobe = 0.5 + 0.5 * Math.cos(u * TAU * (heirloom ? 5 : 3) + seed)
      m.skin(0.85, 0.95, 0.2).ink(pal.tip).glow(ripe > 0.5 ? pal.glow2 : pal.glow, (0.55 + 0.45 * lobe) * (0.4 + 0.6 * ripe) * lit)
    },
  })
  // Glossy translucent outer tomato skin (glass: true so the lit seed-chambers glow right through!).
  const nu = ctx.k(heirloom ? 30 : 20, 10), nv = ctx.k(16, 8)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const dimple = 1 - 0.16 * Math.exp(-((Math.PI - b) ** 2) * 8) - 0.1 * Math.exp(-(b * b) * 8)
    const pleat = heirloom ? 1 - 0.15 * Math.abs(Math.cos(a * ribs * 0.5 + seed)) ** 1.4 * sb : 1
    const r = R * dimple * pleat
    return [Math.cos(a) * sb * r, -Math.cos(b) * r * squash, Math.sin(a) * sb * r]
  }, {
    loop: true, glass: true,
    paint: (u, v, p) => {
      const crease = heirloom ? Math.abs(Math.cos(u * TAU * ribs * 0.5 + seed)) ** 6 * Math.sin(v * Math.PI) : 0
      const skinC = mixc(pal.leafAt(0.45), pal.discAt(clamp(0.32 + v * 0.35)), ripe)
      const col = mixc(skinC, pal.rim, crease * 0.45)
      m.skin(0.84 - crease * 0.25, 1, 0.22)
        .ink(ctx.mark(col, m.world(p), v), 0.7 + 0.3 * v)
        .glow(pal.glow, clamp(0.18 + crease * 0.55) * ripe * lit)
    },
  })
  m.at()
}

/** Hanging herringbone tomato truss (raceme) graduating from large ripe glowing orbs to small buds at its tip! Call inside hang(). */
function tomatoTruss(ctx, m, base, outDir, L, R0, { count = 6, heirloom = false, plum = false, seed = 0 } = {}) {
  const { pal } = ctx, N = ctx.k(14, 6), pts = []
  let p = base, e = norm(add(mul(outDir, 0.72), [0, -0.68, 0]))
  for (let i = 0; i <= N; i++) { pts.push(p); p = mad(p, e, L / N); e = norm(add(e, [0, -1.2 / N, 0])) }
  const fs = frames(cleanPath(pts)), side0 = len(cross(UP, outDir)) > 1e-4 ? norm(cross(UP, outDir)) : perp(outDir)
  tube(m, fs, { keepRoot: true, sides: 5, cap: 'point', radius: t => L * 0.02 * (1.1 - t * 0.6), paint: () => m.skin(0.45, 0.55).ink(pal.stemAt(0.6)).glow() })
  for (let i = 0; i < count; i++) {
    const t = mix(0.18, 0.94, count > 1 ? i / (count - 1) : 0.5), fr = fs[Math.round(t * N)]
    const s = i % 2 ? 1 : -1, R = R0 * mix(1.06, 0.52, t)
    const pedEnd = add(fr.o, add(mul(side0, s * R * 1.15), [0, -R * 0.55, 0]))
    tube(m, [fr.o, lerp(fr.o, pedEnd, 0.5), pedEnd], { keepRoot: true, sides: 4, radius: () => L * 0.012, paint: () => m.skin(0.45, 0.55).ink(pal.stemAt(0.65)).glow() })
    tomatoFruit(ctx, m, pedEnd, R, { heirloom, plum, ripe: clamp(1.15 - t * 0.65), seed: seed + i * 2.7 })
  }
}

export function vegtomato(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cherry: 3, heirloom: 2.6, arch: 2.2, bush: 2.2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.018, 0.012, 0.028)
  const heirloom = plan === 'heirloom', plum = plan === 'bush' && rng.chance(0.55)
  const nVines = plan === 'arch' ? 2 : plan === 'bush' ? rng.int(4, 6) : rng.int(3, 5)

  for (let i = 0; i < nVines; i++) {
    const a = a0 + i / nVines * TAU + rng.range(-0.2, 0.2), out = [Math.cos(a), 0, Math.sin(a)]
    const vh = H * (plan === 'bush' ? rng.range(0.68, 0.92) : rng.range(0.84, 1.06)), sp = H * mix(0.14, 0.34, g.spread)
    const ph = i / nVines * 0.25
    const pts = plan === 'arch'
      ? curve([[out[0] * r0, 0, out[2] * r0], [out[0] * sp * 0.55, vh * 0.52, out[2] * sp * 0.55], [out[0] * sp * 1.15, vh * 0.96, out[2] * sp * 1.15], [out[0] * sp * 1.5, vh * 0.72, out[2] * sp * 1.5]], ctx.k(20, 8))
      : curve([[out[0] * r0, 0, out[2] * r0], [out[0] * sp * 0.45, vh * 0.4, out[2] * sp * 0.45], [out[0] * sp * 0.95, vh * 0.76, out[2] * sp * 0.95], [out[0] * sp * 0.78, vh, out[2] * sp * 0.78]], ctx.k(18, 8))
    const st = stalk(ctx, m, pts, r0 * 1.1, r0 * 0.36, { f0: 0, f1: 0.46, ph0: ph, ph1: ph + 0.06, sides: 7, flare: 0.35 })
    // Feathery serrated compound tomato leaves up the vine.
    const nL = rng.int(4, 6)
    for (let j = 0; j < nL; j++) {
      const t = mix(0.2, 0.92, j / Math.max(1, nL - 1)), nd = st.at(t)
      const la = a + (j % 2 ? 1.1 : -1.1) + rng.range(-0.25, 0.25), ld = norm([Math.cos(la) * 0.88, 0.36, Math.sin(la) * 0.88])
      const Ll = H * rng.range(0.2, 0.32) * (1.1 - t * 0.28)
      hang(m, nd.p, ld, [nd.flex, nd.phase], swingFrom(nd.p, Ll, Ll * 0.18, ph + j * 0.14), () => {
        compoundLeaf(ctx, m, nd.p, ld, Ll, { pairs: 3, leafW: 0.22, shape: 'ovate', serr: 0.24, tone: rng.range(-0.08, 0.08), glowVein: 0.24, seed: i * 11 + j })
      })
    }
    // 2-3 hanging lantern tomato trusses per stem!
    const nTr = plan === 'cherry' || plan === 'arch' ? rng.int(2, 3) : 2
    for (let k = 0; k < nTr; k++) {
      const t = mix(0.36, 0.82, nTr > 1 ? k / (nTr - 1) : 0.6), nd = st.at(t)
      const ta = a + (k % 2 ? 0.55 : -0.55), tOut = [Math.cos(ta), 0, Math.sin(ta)]
      const trL = H * (heirloom ? 0.16 : plan === 'cherry' ? 0.28 : 0.2)
      const fR = H * (heirloom ? 0.088 : plan === 'cherry' ? 0.042 : 0.062) * (g.tipSize ?? 1)
      const cnt = heirloom ? rng.int(2, 3) : plan === 'cherry' ? rng.int(5, 7) : rng.int(3, 5)
      if (nd.p[1] - trL - fR * 1.4 < H * 0.06) continue
      hang(m, nd.p, [0, -1, 0], [nd.flex, nd.phase], swingFrom(nd.p, trL + fR * 2, H * 0.06, ph + k * 0.18), () => {
        tomatoTruss(ctx, m, nd.p, tOut, trL, fR, { count: cnt, heirloom, plum, seed: i * 9 + k * 5 })
      })
    }
    // Small bright yellow-glowing star tomato blossoms near the vine tip.
    const fNd = st.at(0.95), fa = a + 0.8, fd = norm([Math.cos(fa) * 0.65, 0.65, Math.sin(fa) * 0.65]), fp = mad(fNd.p, fd, H * 0.06)
    hang(m, fNd.p, fd, [fNd.flex, fNd.phase], swingFrom(fNd.p, H * 0.09, H * 0.05, ph), () => {
      tube(m, [fNd.p, fp], { keepRoot: true, sides: 3, radius: () => H * 0.0035, paint: () => m.skin(0.45, 0.5).ink(pal.stemAt(0.75)).glow() })
      starFlower(ctx, m, frame(fp, fd), H * 0.045, { petals: 5, cup: 0.12, reflex: 0.34, glow: 0.9, cone: true, seed: i * 7 })
    })
  }
}

// ---- 22. AUBERGINE (vegaubergine) — Lacquered iridescent teardrops & spiky calyx helmets ----

/** Sleek mirror-glossy teardrop or curving slender aubergine gripped by a clasping clawed calyx helmet. Call inside hang(). */
function aubergineFruit(ctx, m, joinP, dir, L, R, { slender = false, ribbed = false, seed = 0 } = {}) {
  const { pal, lit } = ctx, N = ctx.k(20, 9), pts = []
  let p = joinP, e = norm(dir)
  const sideA = seed * 2.9, side = norm(add(mul(perp(e), Math.cos(sideA)), mul(cross(e, perp(e)), Math.sin(sideA))))
  const curveAmt = slender ? 0.95 : 0.22
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p); p = mad(p, e, L / N)
    e = norm(add(e, mul(side, Math.sin(t * Math.PI) * curveAmt / N * 2.2)))
  }
  const fs = frames(cleanPath(pts))
  // Iconic thick clawed aubergine helmet calyx hugging the upper third!
  calyxCup(ctx, m, frame(mad(joinP, fs[0].y, -R * 0.08), fs[0].y), R * (slender ? 1.15 : 0.72), {
    sepals: 5, len: slender ? 1.3 : 1.15, width: 0.42, curl: -0.18, flare: 0.72, dark: 0.55, glow: 0.48, seed,
  })
  const radAt = t => {
    if (t <= 0 || t >= 1) return 0
    if (slender) return R * table([[0, 0], [0.06, 0.58], [0.22, 0.78], [0.62, 0.96], [0.86, 1.0], [0.96, 0.62], [1, 0]], t)
    return R * table([[0, 0], [0.06, 0.36], [0.24, 0.56], [0.54, 0.92], [0.76, 1.02], [0.91, 0.8], [0.97, 0.42], [1, 0]], t)
  }
  const nu = ctx.sides(ribbed ? 22 : 16)
  surface(m, nu, N, (u, v) => {
    const j = Math.round(v * N), fr = fs[j], a = u * TAU
    const rib = ribbed ? 1 - 0.1 * Math.abs(Math.cos(a * 4 + seed)) ** 1.6 * Math.sin(v * Math.PI) : 1
    const r = radAt(v) * rib
    return add(fr.o, add(mul(fr.x, Math.cos(a) * r), mul(fr.z, Math.sin(a) * r)))
  }, {
    loop: true,
    paint: (u, v, wp) => {
      const a = u * TAU
      const neb = smooth(0.11, 0.015, Math.abs(noise(Math.cos(a) * 2.4 + seed, v * 4.5, Math.sin(a) * 2.4))) * smooth(0.15, 0.85, v)
      const stripe = ribbed ? Math.abs(Math.cos(a * 4 + seed)) ** 8 * Math.sin(v * Math.PI) : 0
      const baseC = tint(pal.backAt(clamp(0.06 + v * 0.3)), 0.78)
      const col = mixc(baseC, pal.discAt(0.75), clamp(neb * 0.75 + stripe * 0.82))
      m.skin(0.35 + neb * 0.35, 1, 0.52)
        .ink(ctx.mark(col, wp, v), 0.58 + 0.42 * (1 - Math.abs(v - 0.65)))
        .glow(neb > 0.4 ? pal.glow2 : pal.glow, clamp(neb * 0.9 + stripe * 0.8 + smooth(0.88, 1, v) * 0.35) * lit)
    },
  })
}

export function vegaubergine(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ globe: 3, slender: 2.6, cluster: 2.2, standard: 2.2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.028, 0.018, 0.042)
  const slender = plan === 'slender', ribbed = plan === 'cluster'

  const trunkH = H * (plan === 'standard' ? 0.5 : 0.32)
  const tr = stalk(ctx, m, curve([[0, 0, 0], [Math.cos(a0) * H * 0.02, trunkH * 0.5, Math.sin(a0) * H * 0.02], [Math.cos(a0) * H * 0.04, trunkH, Math.sin(a0) * H * 0.04]], ctx.k(12, 6)),
    r0 * 1.15, r0 * 0.85, { f0: 0, f1: 0.14, ph0: 0.1, sides: 9, flare: 0.55 })

  const nArms = Math.round(clamp(g.arms ?? 4, 3, 6))
  for (let i = 0; i < nArms; i++) {
    const t0 = mix(0.68, 1, i / Math.max(1, nArms - 1)), nd = tr.at(t0)
    const a = a0 + i / nArms * TAU + rng.range(-0.22, 0.22), out = [Math.cos(a), 0, Math.sin(a)]
    const armL = H * rng.range(0.45, 0.66), sp = armL * mix(0.55, 0.95, g.spread)
    const pts = curve([nd.p, add(nd.p, [out[0] * sp * 0.52, armL * 0.58, out[2] * sp * 0.52]), add(nd.p, [out[0] * sp, armL * (plan === 'standard' ? 0.72 : 0.9), out[2] * sp])], ctx.k(14, 6))
    const br = stalk(ctx, m, pts, nd.r * 0.72, nd.r * 0.34, { f0: nd.flex, f1: nd.flex + 0.24, ph0: nd.phase, ph1: nd.phase + 0.05, sides: 7, flare: 0 })
    // Large velvety wavy-lobed aubergine leaves.
    const nL = rng.int(4, 6)
    for (let j = 0; j < nL; j++) {
      const t = mix(0.24, 0.96, j / (nL - 1)), lnd = br.at(t), la = a + (j % 2 ? 1 : -1) * 1.05
      const ld = norm([Math.cos(la) * 0.85, 0.4, Math.sin(la) * 0.85]), Ll = H * rng.range(0.2, 0.3) * (1.12 - t * 0.25)
      hang(m, lnd.p, ld, [lnd.flex, lnd.phase], swingFrom(lnd.p, Ll, Ll * 0.16, 0.1 + i * 0.14 + j * 0.08), () => {
        veinedLeaf(ctx, m, leafFrame(lnd.p, ld), Ll, Ll * 0.62, {
          shape: 'ovate', lobes: 3, lobeDepth: 0.22, cup: 0.2, droop: 0.32, veins: 6, glowVein: 0.34, gloss: 0.32, soft: 0.78, tone: -0.08, nu: 8, nv: 10, seed: i * 7 + j,
        })
      })
    }
    // Hanging glossy glowing aubergines!
    const nFr = slender ? rng.int(2, 3) : rng.int(1, 2)
    for (let k = 0; k < nFr; k++) {
      const t = mix(0.42, 0.82, nFr > 1 ? k / (nFr - 1) : 0.6), fnd = br.at(t)
      const fL = H * (slender ? rng.range(0.22, 0.32) : rng.range(0.18, 0.26)) * (g.tipSize ?? 1)
      const fR = fL * (slender ? 0.16 : 0.38)
      const pedL = H * 0.055, pEnd = add(fnd.p, [out[0] * pedL * 0.35, -pedL, out[2] * pedL * 0.35])
      if (pEnd[1] - fL < H * 0.05) continue
      hang(m, fnd.p, [0, -1, 0], [fnd.flex, fnd.phase], swingFrom(fnd.p, pedL + fL, H * 0.04, 0.15 + i * 0.2), () => {
        tube(m, [fnd.p, lerp(fnd.p, pEnd, 0.5), pEnd], { keepRoot: true, sides: 5, radius: () => H * 0.01, paint: () => m.skin(0.35, 0.5).ink(pal.stemAt(0.45)).glow() })
        aubergineFruit(ctx, m, pEnd, norm([out[0] * 0.15, -1, out[2] * 0.15]), fL, fR, { slender, ribbed, seed: i * 11 + k * 5 })
      })
    }
    // Starry violet-gold aubergine blossom near branch tip.
    if (rng.chance(0.75)) {
      const fd = norm([out[0] * 0.7, 0.55, out[2] * 0.7]), fp = mad(br.tip, fd, H * 0.055)
      hang(m, br.tip, fd, [br.f1, br.ph1], swingFrom(br.tip, H * 0.1, H * 0.04, 0.1 + i * 0.2), () => {
        tube(m, [br.tip, fp], { keepRoot: true, sides: 4, radius: () => H * 0.004, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.6)).glow() })
        starFlower(ctx, m, frame(fp, fd), H * 0.058, { petals: 5, cup: 0.22, reflex: 0.18, glow: 0.88, cone: true, seed: i * 3 })
      })
    }
  }
}

// ---- 23. PEAPOD (vegpeapod) — Translucent & split crescent pods cradling luminous pearl-peas ----

/** Crescent curved peapod (translucent glass OR split open!) holding a row of glowing pearl-peas anchored via funicles. Call inside hang(). */
function pearlPod(ctx, m, joinP, dir, L, R, { nPeas = 5, split = false, seed = 0 } = {}) {
  const { pal, lit } = ctx, N = ctx.k(22, 10), pts = []
  let p = joinP, e = norm(dir)
  const curvePlane = norm(cross(e, UP))
  const inCurve = len(curvePlane) > 1e-4 ? norm(cross(curvePlane, e)) : perp(e)
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p); p = mad(p, e, L / N)
    e = norm(add(e, mul(inCurve, 0.85 / N * (0.4 + t))))
  }
  const fs = frames(cleanPath(pts))
  // Small leafy 5-pointed pea calyx gripping the pod base.
  calyxCup(ctx, m, frame(joinP, fs[0].y), R * 0.9, { sepals: 5, len: 1.0, width: 0.34, curl: 0.1, flare: 0.7, dark: 0.75, glow: 0.25, seed })

  // Align dorsal seam along +inCurve (inner curve of crescent) and belly opening along -inCurve!
  const frameAt = j => {
    const fr = fs[j]
    const dors = norm(sub(inCurve, mul(fr.y, dot(inCurve, fr.y))))
    const side = norm(cross(dors, fr.y))
    return { o: fr.o, y: fr.y, dors, side }
  }
  const podEnv = t => t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 0.55 * (1 + 0.14 * Math.sin(t * nPeas * Math.PI) ** 2)

  // Luminous pearl-peas lined neatly along the pod, EACH joined to the dorsal seam by a glowing funicle stalk (ZERO floating!).
  for (let i = 0; i < nPeas; i++) {
    const t = mix(0.16, 0.84, nPeas > 1 ? i / (nPeas - 1) : 0.5), j = Math.round(t * N)
    const fr = frameAt(j), pr = R * 0.7 * Math.sin(Math.PI * t) ** 0.32
    const seamP = mad(fr.o, fr.dors, R * (split ? 1.18 : 1.24) * podEnv(t))
    const peaC = mad(fr.o, fr.dors, R * 0.12)
    // Short glowing funicle stalk connecting dorsal seam directly into the pearl-pea!
    tube(m, [seamP, lerp(seamP, peaC, 0.5), peaC], {
      keepRoot: true, sides: 4, cap: 'round', radius: () => pr * 0.24,
      paint: s => m.skin(0.7, 0.8).ink(pal.threadAt(s)).glow(pal.glow, (0.45 + 0.45 * s) * lit),
    })
    // Plump glowing pearl-pea!
    const pf = frame(peaC, fr.dors)
    m.at(pf, 1)
    surface(m, ctx.k(12, 6), ctx.k(8, 5), (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(a) * sb * pr, -Math.cos(b) * pr, Math.sin(a) * sb * pr]
    }, {
      loop: true, paint: (u, v) => m.skin(0.82, 0.98, 0.35).ink(pal.tip).glow(i % 2 ? pal.glow2 : pal.glow, (0.72 + 0.28 * Math.sin(v * Math.PI)) * lit),
    })
    m.at()
  }

  if (split) {
    // Two thin sculpted crescent valves peeled open along the belly seam to reveal the glowing pearls!
    for (const sgn of [-1, 1]) {
      surface(m, ctx.k(8, 4), N, (u, v) => {
        const j = Math.round(v * N), fr = frameAt(j), env = podEnv(v)
        const openA = smooth(0.08, 0.92, v) * 0.72
        const ang = u * Math.PI * (0.94 - openA * 0.35)
        const flatW = R * 0.72 * env, tallH = R * 1.18 * env
        const lx = Math.sin(ang) * flatW * sgn + sgn * openA * R * 0.65 * u * u
        const lz = Math.cos(ang) * tallH
        return add(fr.o, add(mul(fr.side, lx), mul(fr.dors, lz)))
      }, {
        thin: true, paint: (u, v, wp) => {
          const edge = smooth(0.75, 1, u), seam = 1 - smooth(0, 0.18, u)
          const c = mixc(pal.leafAt(clamp(0.24 + v * 0.45)), pal.rim, Math.max(edge, seam) * 0.55)
          m.skin(0.72, 0.78, 0.15).ink(ctx.mark(c, wp, v), 0.58 + 0.42 * u).glow(edge > 0.4 ? pal.glow2 : pal.glow, clamp(edge * 0.75 + seam * 0.45) * lit)
        },
      })
    }
  } else {
    // Closed translucent glass crescent pod showing the blazing pearl-peas glowing inside!
    surface(m, ctx.sides(14), N, (u, v) => {
      const j = Math.round(v * N), fr = frameAt(j), a = u * TAU, env = podEnv(v)
      // Flattened crescent pod cross-section (taller dorsally/ventrally, sleek laterally) with raised seams!
      const seam = Math.abs(Math.cos(a)) ** 10 * 0.16
      const lx = Math.sin(a) * R * 0.72 * env
      const lz = Math.cos(a) * R * (1.14 + seam) * env
      return add(fr.o, add(mul(fr.side, lx), mul(fr.dors, lz)))
    }, {
      loop: true, glass: true,
      paint: (u, v, wp) => {
        const seam = Math.abs(Math.cos(u * TAU)) ** 12
        const c = mixc(pal.leafAt(clamp(0.28 + v * 0.45)), pal.rim, seam * 0.65)
        m.skin(0.9 - seam * 0.35, 0.96, 0.3).ink(ctx.mark(c, wp, v), 0.75 + 0.25 * v).glow(pal.glow, clamp(seam * 0.72 + 0.14) * lit)
      },
    })
  }
}

/** Sculptural winged butterfly pea blossom. Call inside hang(). */
function peaFlower(ctx, m, f, R, seed = 0) {
  const { pal, lit } = ctx
  m.at(f, R)
  // Wide upright banner petal + two flanking wing petals.
  for (const [ang, w, l, tilt] of [[0, 0.75, 1.05, 0.3], [1.15, 0.42, 0.85, 0.85], [-1.15, 0.42, 0.85, 0.85]]) {
    surface(m, 5, 6, (u, v) => {
      const s = (u - 0.5) * 2, bw = w * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)) ** 0.65
      const r = v * l * Math.sin(tilt), y = v * l * Math.cos(tilt)
      const ca = Math.cos(ang), sa = Math.sin(ang)
      return [ca * r - sa * s * bw, y + s * s * bw * 0.2, sa * r + ca * s * bw]
    }, {
      thin: true, paint: (u, v) => m.skin(0.88, 0.65, 0.2).ink(pal.discAt(clamp(0.25 + v * 0.7)), 0.6 + 0.4 * v).glow(v > 0.6 ? pal.glow2 : pal.glow, (0.35 + 0.55 * v) * lit),
    })
  }
  m.at()
}

export function vegpeapod(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ braid: 3, arch: 2.5, bush: 2.3, cascade: 2.2 }))
  const a0 = rng.range(0, TAU), r0 = H * clamp(g.girth ?? 0.011, 0.007, 0.017)
  const nVines = plan === 'bush' ? rng.int(4, 6) : plan === 'cascade' ? 4 : rng.int(3, 5)

  for (let i = 0; i < nVines; i++) {
    const a = a0 + i / nVines * TAU, out = [Math.cos(a), 0, Math.sin(a)], ph = i / nVines * 0.22
    const vh = H * (plan === 'bush' ? rng.range(0.55, 0.82) : rng.range(0.84, 1.06)), N = ctx.k(22, 9), pts = []
    if (plan === 'arch') {
      const sp = H * mix(0.24, 0.48, g.spread)
      for (let j = 0; j <= N; j++) {
        const t = j / N, r = sp * t ** 0.85, y = Math.sin(t * Math.PI * 0.84) * vh
        pts.push([out[0] * r, Math.max(0.06 * H, y) * smooth(0, 0.08, t), out[2] * r])
      }
    } else if (plan === 'bush') {
      const sp = H * mix(0.22, 0.42, g.spread)
      for (let j = 0; j <= N; j++) {
        const t = j / N, w = Math.sin(t * 6 + i) * r0 * 2.5
        pts.push([out[0] * sp * t + w, vh * t * (1.15 - t * 0.2), out[2] * sp * t - w])
      }
    } else {
      // Twining braided living pea-vine spire(s).
      const cx = plan === 'cascade' ? Math.cos(a0 + (i < 2 ? 0 : Math.PI)) * H * 0.14 : 0
      const cz = plan === 'cascade' ? Math.sin(a0 + (i < 2 ? 0 : Math.PI)) * H * 0.14 : 0
      const turns = rng.range(2.0, 3.2)
      for (let j = 0; j <= N; j++) {
        const t = j / N, ang = a + t * turns * TAU, rad = H * mix(0.065, 0.015, t) * smooth(0, 0.12, t)
        pts.push([cx * smooth(0, 0.25, t) + Math.cos(ang) * rad, t * vh, cz * smooth(0, 0.25, t) + Math.sin(ang) * rad])
      }
    }
    const st = stalk(ctx, m, pts, r0 * 1.1, r0 * 0.42, { f0: 0, f1: 0.46, ph0: ph, ph1: ph + 0.06, sides: 6, flare: 0.25 })
    const nNodes = rng.int(5, 7)
    for (let j = 0; j < nNodes; j++) {
      const t = mix(0.22, 0.96, j / (nNodes - 1)), nd = st.at(t), na = a + j * GOLDEN
      const nOut = [Math.cos(na), 0, Math.sin(na)]
      // Paired oval pea leaflets ending in a curling glowing tendril!
      const Ll = H * rng.range(0.11, 0.17), ld = norm([nOut[0] * 0.88, 0.35, nOut[2] * 0.88])
      hang(m, nd.p, ld, [nd.flex, nd.phase], swingFrom(nd.p, Ll * 1.4, Ll * 0.24, ph + j * 0.11), () => {
        const mid = mad(nd.p, ld, Ll * 0.48), end = mad(nd.p, ld, Ll * 0.88)
        tube(m, [nd.p, mid, end], { keepRoot: true, sides: 3, radius: () => r0 * 0.32, paint: () => m.skin(0.5, 0.55).ink(pal.leafAt(0.35)).glow() })
        const sd = len(cross(ld, UP)) > 1e-4 ? norm(cross(ld, UP)) : perp(ld)
        for (const q of [mid, end]) for (const s of [-1, 1]) {
          const bDir = norm(add(mul(sd, s * 0.85), mul(ld, 0.4)))
          veinedLeaf(ctx, m, leafFrame(q, bDir, sd), Ll * 0.45, Ll * 0.34, { shape: 'ovate', serr: 0, cup: 0.2, droop: 0.14, veins: 5, glowVein: 0.28, gloss: 0.65, nu: 5, nv: 6, seed: i * 9 + j + s })
        }
        tendril(ctx, m, end, norm(add(ld, [0, 0.35, 0])), Ll * 1.1, r0 * 0.24, { turns: rng.range(3.5, 5.5), seed: i * 5 + j })
      })
      // Hanging crescent glowing pearl-pods (mix of translucent glass pods & split open pods!).
      if (j % 2 === 1 && nd.p[1] > H * 0.22) {
        const podL = H * rng.range(0.14, 0.22) * (g.tipSize ?? 1), podR = podL * 0.14
        const pedL = H * 0.045, pedD = norm([nOut[0] * 0.4, -0.9, nOut[2] * 0.4]), pEnd = mad(nd.p, pedD, pedL)
        const isSplit = plan === 'bush' ? rng.chance(0.65) : rng.chance(0.45)
        hang(m, nd.p, [0, -1, 0], [nd.flex, nd.phase], swingFrom(nd.p, pedL + podL, H * 0.06, ph + j * 0.17), () => {
          tube(m, [nd.p, pEnd], { keepRoot: true, sides: 4, radius: () => r0 * 0.34, paint: () => m.skin(0.45, 0.55).ink(pal.stemAt(0.6)).glow() })
          pearlPod(ctx, m, pEnd, norm([nOut[0] * 0.22, -0.96, nOut[2] * 0.22]), podL, podR, { nPeas: rng.int(4, 6), split: isSplit, seed: i * 13 + j * 4 })
        })
      } else if (j >= nNodes - 2) {
        // Winged butterfly pea flower near the top of the vine!
        const fd = norm([nOut[0] * 0.72, 0.62, nOut[2] * 0.72]), fp = mad(nd.p, fd, H * 0.055)
        hang(m, nd.p, fd, [nd.flex, nd.phase], swingFrom(nd.p, H * 0.09, H * 0.05, ph + j * 0.1), () => {
          tube(m, [nd.p, fp], { keepRoot: true, sides: 3, radius: () => r0 * 0.28, paint: () => m.skin(0.45, 0.55).ink(pal.stemAt(0.7)).glow() })
          peaFlower(ctx, m, frame(fp, fd), H * 0.058, i * 3 + j)
        })
      }
    }
  }
}

// ---- 24. PUMPKIN (vegpumpkin) — Cinder-ribbed glowing pumpkins, runners & umbrella leaves ----

/** Deeply ribbed glowing lantern-pumpkin (classic flattened-sphere OR turban squash) with optional glowing split showing attached seeds. */
function pumpkinBody(ctx, m, f, R, { ribs = 11, squash = 0.72, turban = false, crack = false, seed = 0, tone = 0, anchor = null, bind = [0, 0] } = {}) {
  const { pal, lit } = ctx, cu = (seed * 7.3) % TAU, cv = [0.28, 0.76]
  const crackAt = (a, b) => {
    if (!crack) return 0
    const v = b / Math.PI, da = Math.abs(((a - cu + Math.PI) % TAU + TAU) % TAU - Math.PI)
    const w = 0.28 * Math.sin(Math.PI * clamp((v - cv[0]) / (cv[1] - cv[0]))) * (1 + 0.3 * Math.sin(v * 34 + seed))
    return smooth(w, w * 0.35, da)
  }
  const posOf = (a, b) => {
    const sb = Math.sin(b), cb = -Math.cos(b)
    const rib = Math.abs(Math.cos(a * ribs * 0.5)), groove = 1 - 0.15 * (1 - rib ** 0.55) * sb ** 0.65
    const dimple = 1 - 0.32 * Math.exp(-((Math.PI - b) ** 2) * 5) - 0.22 * Math.exp(-(b * b) * 5)
    let r = groove * dimple, y = cb * squash * dimple
    if (turban && b > Math.PI * 0.68) {
      // Heirloom turban squash crown bulging cleanly above the ribbed waist!
      const u = (b - Math.PI * 0.68) / (Math.PI * 0.32)
      r *= 0.62 + 0.25 * Math.sin(u * Math.PI)
      y = squash * (0.45 + 0.62 * Math.sin(u * Math.PI * 0.5))
    }
    const c = crackAt(a, b)
    return [Math.cos(a) * sb * r * (1 - c * 0.22), y * (1 - c * 0.12), Math.sin(a) * sb * r * (1 - c * 0.22)]
  }
  m.at(f, R); if (anchor) m.anchor(anchor[0], anchor[1]); m.bind(bind[0], bind[1]).flex(0)
  surface(m, ctx.k(54, 18), ctx.k(26, 10), (u, v) => posOf(u * TAU, v * Math.PI), {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU, b = v * Math.PI, rib = Math.abs(Math.cos(a * ribs * 0.5))
      const flute = (1 - rib) ** 2.6 * Math.sin(b) ** 0.8
      const c = crackAt(a, b), isCrown = turban && b > Math.PI * 0.68
      const baseC = isCrown ? pal.discAt(clamp(0.45 + tone + v * 0.3)) : pal.backAt(clamp(0.32 + tone + rib * 0.42))
      const col = mixc(mixc(baseC, pal.rim, flute * 0.65), pal.tip, c * 0.85)
      m.skin(0.45 + flute * 0.35 + c * 0.4, 0.72 - c * 0.2, isCrown ? 0.28 : 0.08)
        .ink(ctx.mark(col, m.world(p), v), 0.55 + 0.45 * smooth(-0.9, 0.35, p[1]))
        .glow(c > 0.35 || isCrown ? pal.glow2 : pal.glow, clamp(c * 0.98 + flute * 0.78 + (isCrown ? 0.35 : 0)) * lit)
    },
  })
  // Glowing pumpkin seeds anchored directly into the split glowing cavity wall!
  if (crack) {
    for (let i = 0; i < 8; i++) {
      const v = mix(cv[0] + 0.08, cv[1] - 0.08, i / 7), b = v * Math.PI, a = cu + (i % 2 ? 0.07 : -0.07)
      const p = posOf(a, b), d = norm([Math.cos(a) * Math.sin(b), -Math.cos(b) * 0.3, Math.sin(a) * Math.sin(b)])
      turned(m, p, d, 0.055, ROOTED_DROP, { sides: 5, paint: q => m.skin(0.75, 0.9).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * q) * lit) })
    }
  }
  m.at()
}

/** Crinkled palmate umbrella pumpkin leaf on frame f (+y along blade, +z upper face). Call inside hang(). */
function pumpkinLeaf(ctx, m, f, size, seed = 0) {
  const { pal, lit } = ctx, Th = Math.PI * 0.88, k = 5
  const lobe = th => Math.abs(Math.cos(th / Th * Math.PI * k * 0.5))
  m.at(f, size)
  surface(m, ctx.k(24, 10), ctx.k(8, 4), (u, v) => {
    const th = (u - 0.5) * 2 * Th
    const R = (0.45 + 0.55 * Math.cos(th * 0.5)) * (0.68 + 0.32 * lobe(th) ** 0.5) * (1 + 0.04 * Math.sin(th * 28))
    const r = v * R * 0.62, x = Math.sin(th) * r, y = Math.cos(th) * r + 0.04 * smooth(0, 0.25, v)
    const z = 0.18 * r * r + 0.04 * Math.sin(th * k * 3 + seed) * Math.sin(v * 10) * v - 0.1 * y * y + 0.05 * Math.sin(v * Math.PI) * v
    return [x, y, z]
  }, {
    thin: true, paint: (u, v, p) => {
      const th = (u - 0.5) * 2 * Th, vn = lobe(th) ** 40
      const mott = smooth(0.25, 0.65, fbm(p[0] * 6 + seed, p[1] * 6, 0, 2) + vn * 0.5)
      const col = mixc(pal.leafAt(clamp(0.22 + v * 0.35)), pal.rim, clamp(vn * 0.65 + mott * 0.3))
      m.skin(0.6, 0.38).ink(col, 0.58 + 0.42 * v).glow(pal.glow, vn * 0.45 * lit)
    },
  })
  m.at()
}

/** 5-lobed fluted glowing pumpkin trumpet blossom. Call inside hang(). */
function pumpkinTrumpet(ctx, m, base, dir, L, seed = 0) {
  const { pal, lit } = ctx, f = frame(base, dir)
  m.at(f, L)
  surface(m, ctx.k(24, 10), ctx.k(9, 4), (u, v) => {
    const a = u * TAU, lob = Math.abs(Math.cos(a * 2.5)) ** 0.7
    const r = mix(0.05, 0.08, smooth(0, 0.25, v)) + 0.44 * v ** 2.1 * (1 + 0.32 * lob * v ** 3)
    return [Math.cos(a) * r, v * (1 - 0.24 * v ** 4 * lob) - 0.14 * v ** 5 * lob, Math.sin(a) * r]
  }, {
    thin: true, paint: (u, v) => {
      const vein = Math.abs(Math.cos(u * TAU * 5)) ** 18
      m.skin(0.88, 0.55).ink(mixc(pal.discAt(clamp(0.2 + v * 0.75)), pal.rim, vein * 0.35), 0.52 + 0.48 * v)
        .glow(v < 0.45 ? pal.glow2 : pal.glow, clamp((1 - v) ** 1.6 * 0.9 + vein * 0.35) * lit)
    },
  })
  turned(m, [0, 0.04, 0], UP, 0.065, PROFILES.club, { sides: 5, paint: v => m.skin(0.7, 0.85).ink(pal.tip).glow(pal.glow2, (0.5 + 0.5 * v) * lit) })
  m.at()
}

export function vegpumpkin(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ patch: 3, mound: 2.5, trail: 2.2, turban: 2.3 }))
  const a0 = rng.range(0, TAU), turban = plan === 'turban', rr = H * clamp(g.girth ?? 0.024, 0.016, 0.036)
  const reach = H * { patch: mix(1.0, 1.65, g.spread), trail: mix(1.3, 1.95, g.spread), mound: mix(0.65, 1.05, g.spread), turban: mix(0.9, 1.5, g.spread) }[plan]
  const nRun = Math.round(clamp(g.arms ?? 4, 3, 6)), runners = [], nodes = []

  // Crawling 5-angled pumpkin runners radiating from the central crown over y = 0.
  for (let i = 0; i < nRun; i++) {
    let a = plan === 'trail' ? a0 + (i / Math.max(1, nRun - 1) - 0.5) * 1.15 : a0 + i / nRun * TAU + rng.range(-0.25, 0.25)
    const L = reach * rng.range(0.75, 1.08), N = ctx.k(14, 7), pts = []
    let p = [0, rr * 0.85, 0]
    for (let j = 0; j <= N; j++) {
      pts.push(p)
      a += noise(p[0] / H * 2.2 + a0, p[2] / H * 2.2, i * 2.3) * 0.5 + rng.range(-0.1, 0.1)
      p = [p[0] + Math.cos(a) * L / N, rr * 0.85 + Math.max(0, noise(p[0] / H * 4, a0, p[2] / H * 4)) * rr * 1.2, p[2] + Math.sin(a) * L / N]
    }
    const ph = i / nRun * 0.25
    stalk(ctx, m, pts, rr * 1.2, rr * 0.52, {
      f0: 0, f1: 0, ph0: ph, sides: 8, ribs: 5, flare: 0.2,
      glow: (t, ang) => [pal.glow, (1 - Math.abs(Math.cos(ang * 2.5))) ** 3 * 0.5],
    })
    runners.push({ pts, ph })
    for (let j = 2; j < N; j += 2) nodes.push({ p: pts[j], dir: norm(sub(pts[j], pts[j - 1])), ph, idx: j, N })
  }

  // Non-overlapping placement of 1 hero glowing pumpkin + 2-4 companions beside runners!
  const placed = [], squash = turban ? 0.64 : rng.range(0.64, 0.8), ribs = rng.int(9, 14)
  const segD = (p, a, b) => { const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1)); return dist(p, mad(a, ab, t)) }
  const clear = (c, R, skipP) =>
    placed.every(o => dist(c, o.c) > R + o.R + rr * 1.5) &&
    runners.every(rn => rn.pts.every((q, j) => j === 0 || dist(rn.pts[j - 1], skipP) < 1e-4 || dist(q, skipP) < 1e-4 || segD(c, rn.pts[j - 1], q) > R + rr * 1.8))

  const want = plan === 'mound' ? 4 : rng.int(3, 5), baseR = H * 0.28 * (g.tipSize ?? 1)
  const shuffled = nodes.map((nd, i) => ({ nd, k: hash2(i, Math.round(a0 * 99)) + (nd.idx > 2 ? 0 : 1.5) })).sort((a, b) => a.k - b.k)
  for (const { nd } of shuffled) {
    if (placed.length >= want) break
    const hero = placed.length === 0, R0 = baseR * (hero ? rng.range(1.38, 1.72) : rng.range(0.55, 0.98)), s0 = rng.sign()
    for (const [sg, R] of [[s0, R0], [-s0, R0], [s0, R0 * 0.72], [-s0, R0 * 0.72]]) {
      const side = norm(cross(nd.dir, [0, sg, 0]))
      const c = [nd.p[0] + side[0] * (R * 1.15 + rr * 1.5), R * squash * 0.78, nd.p[2] + side[2] * (R * 1.15 + rr * 1.5)]
      if (!clear(c, R * 1.04, nd.p)) continue
      const ax = norm([rng.range(-0.1, 0.1), 1, rng.range(-0.1, 0.1)]), f = frame(c, ax)
      const topH = turban ? squash * 1.05 : squash * 0.72
      const stalkTop = mad(c, ax, R * topH)
      // Twisted woody 5-angled pumpkin peduncle climbing from runner over flank into top dimple!
      const flank = add(lerp(nd.p, stalkTop, 0.55), add(mul(side, -R * 0.35), [0, R * squash * 0.72, 0]))
      const crown = add(stalkTop, [0, R * 0.22, 0])
      stalk(ctx, m, curve([nd.p, flank, crown, stalkTop], ctx.k(14, 7)), rr * 0.72, rr * 1.05, {
        f0: 0, f1: 0, ph0: nd.ph, sides: 7, ribs: 5, twist: 1.5, flare: 0, glow: t => [pal.glow, t * 0.25],
      })
      pumpkinBody(ctx, m, f, R, { ribs, squash, turban, crack: hero || rng.chance(0.32), seed: a0 + placed.length * 4.7, tone: rng.range(-0.08, 0.1), anchor: [stalkTop, ax], bind: [0, nd.ph] })
      placed.push({ c, R, nd })
      break
    }
  }
  if (!placed.length && nodes.length) {
    // Guarantee at least one hero pumpkin even on tight seeds.
    const nd = nodes[0], R = baseR * 1.15, side = norm(cross(nd.dir, UP)), c = [nd.p[0] + side[0] * (R * 1.15 + rr * 2), R * squash * 0.78, nd.p[2] + side[2] * (R * 1.15 + rr * 2)]
    const f = frame(c, UP), stalkTop = mad(c, UP, R * (turban ? squash * 1.05 : squash * 0.72))
    stalk(ctx, m, curve([nd.p, add(lerp(nd.p, stalkTop, 0.5), [0, R * squash * 0.7, 0]), stalkTop], ctx.k(12, 6)), rr * 0.72, rr * 1.05, { f0: 0, f1: 0, ph0: nd.ph, sides: 7, ribs: 5, flare: 0 })
    pumpkinBody(ctx, m, f, R, { ribs, squash, turban, crack: true, seed: a0, anchor: [stalkTop, UP], bind: [0, nd.ph] })
    placed.push({ c, R, nd })
  }

  // Giant crinkled umbrella leaves, glowing trumpet blossoms & curling tendrils at clear runner nodes!
  const inFruit = p => Math.min(1e9, ...placed.map(o => dist(p, o.c) - o.R))
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i]
    if (placed.some(o => o.nd === nd) || inFruit(nd.p) < rr * 2.8) continue
    if (rng.chance(0.28)) continue
    const sg = i % 2 ? 1 : -1, side = norm(cross(nd.dir, [0, sg, 0]))
    const Lp = H * rng.range(0.42, 0.78) * (plan === 'mound' ? 1.2 : 1)
    const top = add(nd.p, [side[0] * Lp * 0.38, Lp, side[2] * Lp * 0.38])
    const mid = add(nd.p, [side[0] * Lp * 0.1, Lp * 0.62, side[2] * Lp * 0.1])
    if (inFruit(top) < rr * 3 || inFruit(mid) < rr * 2) continue
    const leafSz = H * rng.range(0.36, 0.54)
    const lfDir = norm([side[0] + rng.range(-0.25, 0.25), 0.35, side[2] + rng.range(-0.25, 0.25)])
    hang(m, nd.p, UP, [0, nd.ph], swingFrom(nd.p, Lp + leafSz * 0.5, Lp * 0.15, nd.ph + i * 0.07), () => {
      tube(m, curve([nd.p, mid, top], ctx.k(9, 4)), {
        keepRoot: true, sides: 6, cap: 'round', radius: t => rr * mix(0.62, 0.32, t),
        paint: t => m.skin(0.45, 0.4).ink(pal.leafAt(clamp(0.18 + t * 0.35)), 0.6 + 0.4 * t).glow(),
      })
      pumpkinLeaf(ctx, m, leafFrame(top, lfDir), leafSz, a0 + i * 2.3)
    })
    if (rng.chance(0.34)) {
      const fd = norm([-side[0] * 0.4, 1, -side[2] * 0.4]), fL = H * rng.range(0.14, 0.22), fTop = mad(nd.p, fd, fL * 0.75)
      if (inFruit(fTop) > rr * 2.5) {
        hang(m, nd.p, fd, [0, nd.ph], swingFrom(nd.p, fL * 1.6, fL * 0.18, nd.ph + i * 0.13), () => {
          tube(m, [nd.p, fTop], { keepRoot: true, sides: 4, radius: () => rr * 0.24, paint: () => m.skin(0.45, 0.45).ink(pal.stemAt(0.6)).glow() })
          pumpkinTrumpet(ctx, m, fTop, fd, fL, i * 3.1)
        })
      }
    }
    if (i % 3 === 1) {
      const td = norm(add(mul(side, -0.85), [0, 0.55, 0])), tL = H * rng.range(0.16, 0.26)
      hang(m, nd.p, td, [0, nd.ph], swingFrom(nd.p, tL, tL * 0.26, nd.ph + i * 0.19), () => {
        tendril(ctx, m, nd.p, td, tL, rr * 0.15, { turns: rng.range(3.5, 5.5), seed: i * 4.2 })
      })
    }
  }
}
