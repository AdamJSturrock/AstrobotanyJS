// Bog grass, fern & bryophyte builders: wooltuft (cottongrass), veilfern (filmy & climbing ferns),
// forkwhisk (whisk & adder's-tongue ferns), starpeat (sphagnum bog moss), sporespike (land hornworts).
import {
  UP, DOWN, GOLDEN, TAU, add, aroundDir, aroundFrame, clamp, cross, curve, dot,
  flares, flatDir, foot, glassTurned, groundRoots, leafFrame, len, lerp, lerp3, lod, mad, mix, mound, mul,
  noise, norm, perp, PROFILES, rightFrame, rooted, rotate, safeNorm, seal, shade, shapedPetal,
  simpleLeaf, smooth, steer, strapBlade, sub, surface, tube, turned, walk, wood,
} from './gaps-flora.js'

// ============================================================================
// 8. WOOLTUFTS — bog cottongrasses with dark papery cups & glowing silk-filament wool puffs
// ============================================================================

/** One cottongrass wool puff: dark glossy papery bract-cup + billowing backlit silk-ribbon cloud + outer glow halo. */
function cottonPuff(ctx, m, o, dir, R, { wind = [1, 0, 0], windPull = 0.25, bind = [0.65, 0], ph = 0 } = {}) {
  const { pal, rng, lit } = ctx, f = rightFrame(o, dir), pivot = [f.o, f.y]
  const woolWhite = lerp3(pal.thread, [1, 1, 1], 0.62)
  const scaleDark = shade(lerp3(pal.base, pal.stemAt(0.2), 0.4), 0.45)
  m.at(f, R).bind(bind[0], bind[1]).anchor(f.o, f.y)
  // Dark papery bract receptacle cup clasping the base of the wool tuft.
  turned(m, [0, -0.22, 0], UP, 0.26, [[0, 0], [0.65, 0.35], [1.05, 1.05], [0.95, 1.65], [0, 1.8]], {
    sides: ctx.sides(8), paint: v => m.flex(0).skin(0.18, 0.65, 0.12).ink(scaleDark, 0.55 + 0.45 * v).glow(),
  })
  // 7 dark glossy pointed involucre glume scales cradling the puff base.
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + rng.range(-0.1, 0.1)
    shapedPetal(ctx, m, aroundFrame(f, a, 0.92, R * 0.18, R * 0.14), R * 0.62, {
      width: 0.26, at: 0.35, claw: 0.1, cup: 0.45, reflex: 0.15, point: 1, nu: 3, nv: 4, phase: ph, sway: 0.04, pivot,
      paint: (s, v) => m.skin(0.2, 0.72, 0.15).ink(lerp3(scaleDark, pal.rim, v * 0.28), 0.55 + 0.45 * v).glow(),
    })
  }
  // Billowing wool-silk cloud: overlapping luminous silky tapered strips radiating out & combed subtly by wind!
  const nTufts = lod(ctx, 30, 14, 0.48)
  const wLocal = [dot(wind, f.x), dot(wind, f.y), dot(wind, f.z)]
  m.at(f, R).anchor(f.o, f.y)
  for (let i = 0; i < nTufts; i++) {
    const q = Math.sqrt((i + 0.3) / nTufts), a = i * GOLDEN + rng.range(-0.1, 0.1)
    const tilt = mix(0.08, 1.28, q)
    const d0 = safeNorm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)], UP)
    const d = safeNorm(add(d0, mul(wLocal, windPull * (0.4 + 0.6 * q))), d0)
    const side = safeNorm(cross(d, Math.abs(d[1]) > 0.92 ? [1, 0, 0] : UP), [1, 0, 0])
    const nrm = cross(side, d)
    const tL = mix(1.08, 0.78, q * 0.5) * rng.range(0.85, 1.18) * (1 + windPull * 0.4)
    const tW = mix(0.18, 0.28, q) * rng.range(0.85, 1.15)
    const curl = rng.range(0.12, 0.38) * (q + 0.2), base = [Math.cos(a) * 0.14 * q, 0.16, Math.sin(a) * 0.14 * q]
    surface(m, 2, ctx.k(5, 3), (u, v) => {
      const s = (u - 0.5) * 2, w = tW * Math.sin(Math.PI * clamp(0.12 + v * 0.88)) ** 0.65 * (1 - v * 0.4)
      const bow = add(mul(wLocal, windPull * 0.48 * v * v), mul(nrm, curl * v * v))
      return add(add(mad(base, d, tL * v), bow), mul(side, s * w))
    }, {
      thin: true,
      paint: (u, v) => {
        const ax = Math.abs((u - 0.5) * 2), tip = smooth(0.55, 1, v)
        const c = lerp3(pal.rim, woolWhite, 0.35 + v * 0.65)
        m.flex(0.24, v, ph + i * 0.03).skin(0.95, 0.25, 0.22).ink(c, 0.65 + 0.35 * v)
          .glow(tip > 0.4 ? pal.glow2 : pal.glow, clamp((0.18 + tip * 0.55 + ax * 0.15) * (0.5 + 0.5 * q)) * lit)
      },
    })
  }
  // Fine optical-fibre silk filaments extending past the puff cloud with tiny glowing dew-pearls.
  const nHairs = lod(ctx, 18, 8, 0.45)
  for (let i = 0; i < nHairs; i++) {
    const q = Math.sqrt((i + 0.5) / nHairs), a = i * GOLDEN + 1.1, tilt = mix(0.2, 1.38, q)
    const d0 = safeNorm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)], UP)
    const hL = rng.range(1.05, 1.48) * (1 + windPull * 0.55)
    const p0 = [Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12]
    const p1 = add(mad(p0, d0, hL * 0.55), mul(wLocal, windPull * 0.25))
    const p2 = add(mad(p0, d0, hL), mul(wLocal, windPull * 0.72))
    tube(m, [p0, p1, p2], {
      keepRoot: true, sides: 3, cap: 'point', radius: t => 0.016 * (1.1 - t * 0.8),
      paint: t => m.flex(0.32, t, ph + i * 0.05).skin(0.9, 0.4, 0.2).ink(woolWhite).glow(pal.glow, (0.2 + t * 0.55) * lit),
    })
    if (i % 3 === 0) {
      turned(m, mad(p2, d0, -0.02), d0, 0.042, PROFILES.ball, {
        sides: 5, paint: () => m.flex(0.32, 1, ph + i * 0.05).skin(0.85, 1, 0.3).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
      })
    }
  }
  m.at()
}

/** 8. WOOLTUFTS — tufted bog cottongrasses & hare's-tail sedges with glowing silk puffs. */
export function buildWooltuft(ctx, m) {
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ common: 3.2, harestail: 3, windswept: 2.2, tiered: 2 }))
  const windA = rng.range(0, TAU), wind = flatDir(windA)
  const footR = H * mix(0.08, 0.15, g.spread), sz = clamp(g.tipSize, 0.75, 1.3)
  mound(ctx, m, footR * 1.45, footR * 1.45, H * 0.055, rng.range(0, 50), { tone: 0.12, glow: 0.18 })
  groundRoots(ctx, m, foot(footR * 0.9))

  // Dense tussock of narrow keeled bog-sedge blades framing the lower half.
  const nBlades = lod(ctx, Math.round(clamp(g.blades ?? 38, 18, 56)), 14, 0.45)
  for (let i = 0; i < nBlades; i++) {
    const q = Math.sqrt((i + 0.35) / nBlades), a = i * GOLDEN + rng.range(-0.12, 0.12)
    const base = [Math.cos(a) * q * footR, H * 0.012, Math.sin(a) * q * footR]
    const bL = H * mix(0.56, 0.3, q) * rng.range(0.84, 1.15)
    strapBlade(ctx, m, base, a, bL, H * rng.range(0.008, 0.014), {
      pitch: mix(0.16, 0.82, q * g.spread), arch: mix(1.0, 2.0, q), ph: a / TAU,
      edgeGlow: 0.16, tipGlow: 0.28, wind: plan === 'windswept' ? wind : null, nv: 7,
    })
  }

  // Slender bog culms rising above the sedge tussock, topped by billowing luminous wool puffs!
  const nStems = lod(ctx, Math.round(clamp(g.arms, 5, 16) * (plan === 'harestail' ? 1.25 : 0.9)), 4, 0.5)
  const r0 = clamp(H * g.girth * 0.55, H * 0.004, H * 0.011)
  for (let i = 0; i < nStems; i++) {
    const q = Math.sqrt((i + 0.35) / nStems), a = i * GOLDEN + 0.5, ph = i / nStems
    const out = plan === 'windswept' ? safeNorm(add(flatDir(a), mul(wind, 0.9)), wind) : flatDir(a)
    const side = [-out[2], 0, out[0]], base = [Math.cos(a) * q * footR * 0.72, H * 0.015, Math.sin(a) * q * footR * 0.72]
    const L = H * mix(1.02, 0.64, q) * rng.range(0.88, 1.08)
    const tilt = plan === 'harestail' ? q * 0.38 : mix(0.12, 0.52, q * g.spread)
    const arch = plan === 'windswept' ? 0.95 : plan === 'tiered' ? 1.35 : plan === 'common' ? 0.65 : 0.28
    const N = ctx.k(14, 7), pts = []
    let p = base, d = safeNorm([out[0] * Math.sin(tilt), Math.cos(tilt), out[2] * Math.sin(tilt)], UP)
    for (let j = 0; j <= N; j++) {
      const t = j / N; pts.push(p); p = mad(p, d, L / N)
      d = rotate(d, side, -(arch * (0.22 + 1.05 * t)) / N)
      if (plan === 'windswept') d = steer(d, safeNorm(add(wind, [0, 0.35, 0]), wind), 0.85 * t / N)
    }
    const st = wood(ctx, m, pts, t => r0 * (1.2 - t * 0.55), {
      sides: 5, cap: 'none', bind: t => [clamp(t * 0.82), ph], skin: [0.35, 0.45],
      color: t => pal.stemAt(clamp(0.12 + t * 0.72)),
    })
    const top = st.at(1), puffR = H * (plan === 'harestail' ? 0.115 : 0.088) * sz * rng.range(0.86, 1.15)
    if (plan === 'common' || plan === 'tiered') {
      // 2 drooping papery bract leaves right below the umbel fork + 2-3 nodding wool tassels on thin pedicels!
      for (let b = 0; b < 2; b++) {
        const ba = a + (b ? 1.4 : -1.4), bd = safeNorm([Math.cos(ba) * 0.85, -0.35, Math.sin(ba) * 0.85], out)
        simpleLeaf(ctx, m, top.p, bd, UP, H * 0.14, H * 0.016, { bind: [top.flex, top.phase], phase: ph, gloss: 0.45, droop: 0.55, edgeGlow: 0.12, nu: 3, nv: 4 })
      }
      const k = plan === 'tiered' ? 3 : rng.int(2, 3)
      for (let j = 0; j < k; j++) {
        const pa = a + (j - (k - 1) * 0.5) * 1.15, pOut = flatDir(pa), pL = H * rng.range(0.06, 0.12)
        const pe = add(top.p, add(mul(pOut, pL * 0.85), [0, -pL * 0.45, 0]))
        const ped = wood(ctx, m, [top.p, add(lerp(top.p, pe, 0.5), [0, pL * 0.2, 0]), pe], () => r0 * 0.48, {
          sides: 4, cap: 'none', closeBase: false, bind: t => [clamp(top.flex + t * 0.08), top.phase], color: () => pal.stemAt(0.5),
        })
        const tip = ped.at(1), pDir = safeNorm(add(pOut, [0, plan === 'tiered' ? -0.45 : 0.25, 0]), UP)
        cottonPuff(ctx, m, tip.p, pDir, puffR * rng.range(0.82, 1.08), { wind, windPull: 0.22, bind: [tip.flex, tip.phase], ph: (ph + j * 0.19) % 1 })
      }
    } else {
      const pDir = plan === 'windswept' ? safeNorm(add(top.dir, mul(wind, 0.55)), UP) : safeNorm(add(top.dir, [0, 0.65, 0]), UP)
      cottonPuff(ctx, m, top.p, pDir, puffR, { wind, windPull: plan === 'windswept' ? 0.72 : 0.18, bind: [top.flex, top.phase], ph })
    }
  }
  m.at()
}

// ============================================================================
// 9. VEILFERNS — paper-thin translucent waterfall filmy ferns & twining climbing ferns
// ============================================================================

/** One translucent gossamer filmy-fern frond: dark wiry rachis + paired lobed glass pinnae + glowing bristle-sori. */
function filmyFrond(ctx, m, base, dir, L, W, { bind = [0.2, 0], ph = 0, droop = 0.75, coiledTip = false } = {}) {
  const { pal, rng, lit } = ctx, f = leafFrame(base, dir, UP)
  const N = ctx.k(14, 7), pts = []
  let p = base, d = f.y, side = f.x
  for (let i = 0; i <= N; i++) {
    const t = i / N; pts.push(p); p = mad(p, d, L / N)
    if (p[1] < 0.025 * ctx.height && i > 1) { p = [p[0], 0.025 * ctx.height, p[2]]; d = safeNorm([d[0], 0.18, d[2]], f.y) }
    d = rotate(d, side, -(droop * (0.2 + 1.15 * t) + (coiledTip && t > 0.78 ? 6.5 * (t - 0.78) : 0)) / N)
  }
  const rachis = wood(ctx, m, pts, t => Math.max(ctx.height * 0.0022, W * 0.026 * (1.15 - t * 0.72)), {
    sides: 5, cap: 'point', closeBase: false, skin: [0.22, 0.75],
    bind: t => [clamp(bind[0] + t * 0.25), bind[1]],
    color: t => shade(pal.stemAt(0.08 + t * 0.45), 0.55),
  })
  // Paired gossamer translucent lobed pinnae along the rachis!
  const nPairs = lod(ctx, coiledTip ? 7 : 10, 4, 0.48)
  for (let i = 0; i < nPairs; i++) {
    const t = mix(0.12, coiledTip ? 0.76 : 0.94, i / Math.max(1, nPairs - 1)), q = rachis.at(t)
    const lf = leafFrame(q.p, q.dir, UP), env = Math.sin(Math.PI * clamp(0.1 + t * 0.9)) ** 0.62
    const pL = W * env * rng.range(0.88, 1.12), pW = pL * 0.36
    for (const sg of [-1, 1]) {
      const pDir = safeNorm(add(add(mul(lf.x, sg * 0.88), mul(lf.y, 0.48)), mul(lf.z, -0.08)), lf.x)
      const pf = leafFrame(q.p, pDir, lf.z)
      m.at(pf, pL).bind(q.flex, q.phase)
      // Scalloped deeply lobed translucent glass membrane pinna with blazing forked veins!
      const pinnaPt = (u, v) => {
        const s = (u - 0.5) * 2, lobes = 4
        const cut = 1 - 0.52 * Math.abs(Math.sin(v * Math.PI * lobes)) ** 2.4 * smooth(0.08, 0.25, v) * (1 - smooth(0.85, 1, v))
        const w = (pW / pL) * Math.sin(Math.PI * clamp(0.08 + v * 0.92)) ** 0.65 * cut
        const ruff = 0.08 * w * Math.sin(v * lobes * TAU + sg) * Math.abs(s)
        return [s * w, v, -0.18 * v * v + ruff]
      }
      surface(m, ctx.k(6, 3), ctx.k(7, 4), pinnaPt, {
        glass: true, flip: true,
        paint: (u, v) => {
          const ax = Math.abs((u - 0.5) * 2), mid = 1 - smooth(0, 0.16, ax)
          const fork = Math.abs(Math.sin((v * 4 - ax * 1.1) * Math.PI)) ** 16
          const rim = smooth(0.76, 1, ax)
          const c = pal.leafAt(clamp(0.18 + v * 0.65 + rim * 0.15))
          m.flex(0.18, v, ph + t * 0.15).skin(0.84 - fork * 0.34 - mid * 0.28, 0.96, 0.38)
            .ink(c, 0.72 + 0.28 * v)
            .glow(fork > 0.3 || rim > 0.5 ? pal.glow2 : pal.glow, clamp(mid * 0.65 + fork * 0.82 + rim * 0.55) * lit)
        },
      })
      // Tiny glowing bristle-sorus chalice seated directly on the pinna lobe margin (classic filmy-fern signature!).
      if (ctx.detail > 0.3 && i % 2 === 0) {
        const cupP = pinnaPt(sg > 0 ? 0.84 : 0.16, 0.52)
        turned(m, cupP, safeNorm([sg * 0.5, 0.8, 0.25], UP), 0.065, rooted([[0.55, 0.5], [1, 1.3], [0.8, 1.5], [0, 1.4]], 0.3), {
          sides: 5, paint: v => m.flex(0.18, 0.52, ph + t * 0.15).skin(0.8, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * v) * lit),
        })
      }
      m.at()
    }
  }
}

/** 9. VEILFERNS — translucent waterfall filmy ferns & twining glass-lace climbing ferns. */
export function buildVeilfern(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ waterfall: 3, twiner: 3.2, arch: 2.2, fountain: 2.2 }))
  const a0 = rng.range(0, TAU), nFronds = lod(ctx, Math.round(clamp(g.arms, 6, 14)), 4, 0.5)

  if (plan === 'twiner') {
    // Tall slender weathered snag gripped by 2-3 twining climbing-fern vines with lacy pinnae & fiddleheads!
    const rSnag = H * 0.036, lean = rng.range(-0.08, 0.08)
    const sPts = Array.from({ length: ctx.k(20, 9) + 1 }, (_, i) => {
      const t = i / ctx.k(20, 9)
      return [lean * H * t * t + Math.sin(t * 4 + a0) * H * 0.025, H * 0.92 * t, Math.cos(t * 3.2 + a0) * H * 0.025]
    })
    flares(ctx, m, [0, 0, 0], rSnag * 1.15, 5, { reach: [2.0, 3.2], dark: 0.45 })
    const snag = wood(ctx, m, sPts, t => rSnag * (1.2 - t * 0.68) * (1 + 0.7 * Math.exp(-t * 14)), {
      sides: 10, bind: t => [t * 0.1, 0], skin: [0.06, 0.2], color: t => shade(pal.base, 0.48 + t * 0.25), cap: 'round',
    })
    const nVines = rng.int(2, 3)
    for (let vi = 0; vi < nVines; vi++) {
      const turns = rng.range(1.8, 3.2) * (vi % 2 ? 1 : -1), vN = ctx.k(32, 14), vPts = []
      const topT = rng.range(0.76, 0.96)
      for (let i = 0; i <= vN; i++) {
        const t = i / vN, q = snag.at(t * topT), ang = a0 + vi * TAU / nVines + t * turns * TAU
        const rad = q.r * 0.92 + H * 0.004
        const vp = add(q.p, add(mul(q.x, Math.cos(ang) * rad), mul(q.z, Math.sin(ang) * rad)))
        vPts.push(i === 0 ? [vp[0], 0, vp[2]] : vp)
      }
      const vine = wood(ctx, m, vPts, t => H * 0.0075 * (1.15 - t * 0.45), {
        sides: 6, bind: t => [t * topT * 0.1, 0], skin: [0.35, 0.65],
        color: t => pal.stemAt(0.2 + t * 0.65), glow: t => [pal.glow, 0.25 * t * lit], cap: 'point',
      })
      const nF = lod(ctx, 6, 3, 0.5)
      for (let k = 0; k < nF; k++) {
        const t = mix(0.18, 0.94, k / Math.max(1, nF - 1)), q = vine.at(t)
        const out = safeNorm([q.p[0], 0.25, q.p[2]], [1, 0.25, 0])
        filmyFrond(ctx, m, q.p, safeNorm(add(out, [0, 0.35, 0]), out), H * rng.range(0.18, 0.32) * (1.12 - t * 0.35), H * rng.range(0.085, 0.14), {
          bind: [q.flex, q.phase], ph: (vi * 0.3 + k * 0.13) % 1, droop: rng.range(0.45, 0.95), coiledTip: k >= nF - 2,
        })
      }
    }
  } else if (plan === 'waterfall' || plan === 'arch') {
    // Mossy wet ledge or weeping stone/wood arch draped with drooping translucent gossamer filmy fronds!
    const arch = plan === 'arch', span = H * (arch ? 0.34 : 0.22)
    const hPts = arch
      ? curve([[-span, 0, 0], [-span * 0.92, H * 0.48, H * 0.04], [0, H * 0.88, 0], [span * 0.85, H * 0.65, -H * 0.04], [span, 0, 0]], ctx.k(24, 10))
      : curve([[-span * 0.3, 0, 0], [-span * 0.15, H * 0.45, 0], [span * 0.35, H * 0.78, 0], [span * 0.95, H * 0.82, 0]], ctx.k(18, 8))
    const host = wood(ctx, m, hPts, t => H * (arch ? 0.055 : 0.068) * (1 - 0.35 * Math.abs(t - 0.5)) * (1 + 0.5 * Math.exp(-t * 14)), {
      sides: 10, bind: () => [0, 0], skin: [0.15, 0.32], color: t => shade(pal.stemAt(0.08 + t * 0.2), 0.55), cap: 'round',
    })
    for (let i = 0; i < nFronds; i++) {
      const t = mix(arch ? 0.22 : 0.42, arch ? 0.78 : 0.96, i / Math.max(1, nFronds - 1)), q = host.at(t)
      const side = flatDir(a0 + i * GOLDEN), out = safeNorm(add(side, [0, 0.25, 0]), side)
      const maxDrop = Math.max(H * 0.2, q.p[1] * 0.92)
      filmyFrond(ctx, m, q.p, out, Math.min(maxDrop, H * rng.range(0.38, 0.62)), H * rng.range(0.11, 0.18), {
        bind: [0, i / nFronds], ph: i / nFronds, droop: rng.range(1.4, 2.2), coiledTip: i % 4 === 0,
      })
    }
  } else {
    // Free-standing damp-earth filmy-fern shuttlecock rosette with 3 coiled central fiddleheads!
    mound(ctx, m, H * 0.18, H * 0.18, H * 0.06, rng.range(0, 50), { tone: 0.14, glow: 0.22 })
    groundRoots(ctx, m, foot(H * 0.08))
    for (let i = 0; i < nFronds; i++) {
      const q = Math.sqrt((i + 0.35) / nFronds), a = a0 + i * GOLDEN, out = flatDir(a)
      const tilt = mix(0.24, 0.82, q * g.spread + 0.1)
      const d = safeNorm([out[0] * Math.sin(tilt), Math.cos(tilt), out[2] * Math.sin(tilt)], UP)
      filmyFrond(ctx, m, [out[0] * H * 0.04, H * 0.035, out[2] * H * 0.04], d, H * mix(0.95, 0.58, q), H * mix(0.2, 0.13, q), {
        bind: [0, i / nFronds], ph: i / nFronds, droop: mix(0.55, 1.35, q), coiledTip: i < 3,
      })
    }
  }
  m.at()
}

// ============================================================================
// 10. FORKWHISKS — leafless 3-winged forked whisk ferns (synangia) & adder's-tongue/moonwort spikes
// ============================================================================

/** Glowing 3-lobed Psilotum spore synangium anchored onto a whisk-fern fork ridge. */
function synangium(ctx, m, p, out, R, bind, ph) {
  const { pal, lit } = ctx, f = rightFrame(p, out)
  m.at(f, R).bind(bind[0], bind[1])
  // Short stubby receptacle plug rooting deeply into the whisk stem so all 3 lobes anchor solidly.
  turned(m, [0, -0.5, 0], UP, 0.42, [[0, 0], [0.95, 0.4], [1.05, 1.3], [0.8, 1.9], [0, 2.05]], {
    sides: 5, paint: v => m.flex(0).skin(0.45, 0.6).ink(pal.leafAt(0.28 + v * 0.35)).glow(),
  })
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU, lp = [Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34]
    turned(m, lp, safeNorm([Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4], UP), 0.56, PROFILES.ball, {
      sides: ctx.sides(6),
      paint: v => m.flex(0).skin(0.65, 0.92, 0.25).ink(lerp3(pal.tip, pal.discAt(0.8), 0.35)).glow(pal.glow2, (0.55 + 0.42 * v) * lit),
    })
  }
  m.at()
}

/** 10. FORKWHISKS — dichotomous 3-winged whisk ferns & single-leaf adder's-tongue / moonwort ferns. */
export function buildForkwhisk(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ whisk: 3.5, adder: 3.2, moonwort: 2.2, weeping: 2 }))
  const a0 = rng.range(0, TAU)
  mound(ctx, m, H * 0.16, H * 0.16, H * 0.045, rng.range(0, 60), { tone: 0.12, glow: 0.15 })
  groundRoots(ctx, m, foot(H * 0.07))

  if (plan === 'whisk' || plan === 'weeping') {
    // Classic Psilotum dichotomous leafless 3-winged green broomsticks studded with glowing 3-lobed synangia!
    const weep = plan === 'weeping', r0 = clamp(H * g.girth, H * 0.008, H * 0.02)
    let anchor = [0, H * 0.025, 0], anchorBind = [0, 0]
    if (weep) {
      // Weathered mossy snag holding a cascading curtain of flattened whisk forks.
      const sPts = curve([[-H * 0.14, 0, 0], [-H * 0.08, H * 0.45, 0], [H * 0.1, H * 0.84, 0]], ctx.k(14, 6))
      const snag = wood(ctx, m, sPts, t => H * 0.042 * (1.2 - t * 0.6), {
        sides: 9, bind: () => [0, 0], skin: [0.1, 0.24], color: () => shade(pal.base, 0.5), cap: 'round',
      })
      anchor = snag.at(0.92).p
    }
    const growFork = (p, d, L, rad, lv, maxLv, fl0, ph0, plane) => {
      const N = ctx.k(7, 4), drift = rng.range(-0.06, 0.06)
      const pts = walk(p, d, L, N, (dir, t, pt) => {
        if (pt[1] < H * 0.06) return safeNorm([dir[0], Math.max(0.18, dir[1] + 0.45), dir[2]], UP)
        return add(dir, [0, (weep ? -0.95 : 0.22) * t / N, 0])
      })
      const fl1 = clamp(fl0 + (1 - fl0) * (lv >= maxLv ? 0.85 : 0.35))
      const br = wood(ctx, m, pts, t => rad * (1 - t * 0.28), {
        sides: 9, flat: weep ? 0.38 : 1, twist: weep ? 0.6 : 1.2,
        section: weep ? undefined : a => 1 + 0.26 * Math.cos(a * 3),
        bind: t => [mix(fl0, fl1, t), ph0 + drift * t], skin: [0.42, 0.58],
        color: (t, a) => {
          const ridge = Math.max(0, Math.cos(a * 3)) ** 4
          return lerp3(pal.leafAt(clamp(0.16 + lv * 0.15 + t * 0.3)), pal.rim, ridge * 0.42)
        },
        glow: (t, a) => [pal.glow, Math.max(0, Math.cos(a * 3)) ** 10 * (0.28 + 0.45 * (lv / Math.max(1, maxLv))) * lit],
        cap: lv >= maxLv ? 'point' : 'round',
      })
      // Glowing 3-lobed spore synangia along upper branches!
      if (lv >= maxLv - 1) {
        const ns = lv === maxLv ? 3 : 2
        for (let k = 0; k < ns; k++) {
          const t = mix(0.28, 0.84, (k + 0.5) / ns), q = br.at(t), sa = k * 2.4 + lv
          const out = aroundDir(q.dir, sa)
          synangium(ctx, m, mad(q.p, out, q.r * 0.72), out, clamp(rad * 1.35, H * 0.008, H * 0.022), [q.flex, q.phase], q.phase + k * 0.1)
        }
      }
      if (lv >= maxLv) return
      const end = br.at(1), ax = safeNorm(rotate(plane, end.dir, Math.PI * 0.5), perp(end.dir))
      const sp = mix(0.32, 0.58, g.spread) * rng.range(0.86, 1.14)
      for (const sg of [-1, 1]) {
        const cd = safeNorm(rotate(end.dir, ax, sg * sp), end.dir)
        growFork(end.p, cd, L * rng.range(0.72, 0.88), rad * 0.78, lv + 1, maxLv, end.flex, end.phase, ax)
      }
    }
    const nBase = weep ? 4 : Math.max(3, Math.round(clamp(g.arms, 3, 6)))
    const maxLv = ctx.detail < 0.35 ? 2 : 3
    for (let i = 0; i < nBase; i++) {
      const a = a0 + i / nBase * TAU + rng.range(-0.2, 0.2), out = flatDir(a)
      const start = weep ? anchor : [out[0] * H * 0.055, H * 0.02, out[2] * H * 0.055]
      const d0 = weep ? safeNorm(add(mul(out, 0.55), [0, -0.75, 0]), DOWN) : safeNorm(add(mul(out, 0.24 + g.spread * 0.25), UP), UP)
      growFork(start, d0, H * (weep ? 0.19 : 0.28) * rng.range(0.85, 1.15), r0, 0, maxLv, anchorBind[0], i / nBase, perp(d0))
    }
  } else {
    // Adder's-tongue (single fleshy clasping leaf + double-ranked glowing spore spike) OR Moonwort (crescent pinnae + grape panicle)!
    const moon = plan === 'moonwort', nStalks = rng.int(3, 5), r0 = clamp(H * g.girth, H * 0.009, H * 0.022)
    for (let i = 0; i < nStalks; i++) {
      const q = nStalks > 1 ? i / (nStalks - 1) : 0, a = a0 + i * GOLDEN, out = flatDir(a), ph = i / nStalks
      const hS = H * mix(0.96, 0.62, q) * rng.range(0.9, 1.06), splitH = hS * rng.range(0.36, 0.48)
      const base = [out[0] * H * 0.055 * q, H * 0.015, out[2] * H * 0.055 * q]
      const splitP = [base[0] + out[0] * H * 0.04, splitH, base[2] + out[2] * H * 0.04]
      const lower = wood(ctx, m, [base, lerp(base, splitP, 0.5), splitP], t => r0 * (1.2 - t * 0.25), {
        sides: 8, cap: 'round', bind: t => [clamp(t * 0.28), ph], skin: [0.45, 0.62],
        color: t => pal.leafAt(0.14 + t * 0.38),
      })
      const sq = lower.at(1)
      if (!moon) {
        // One bold fleshy cupped ovate adder's-tongue leaf clasping the upright spore-spike base!
        const lDir = safeNorm(add(mul(out, 0.62), [0, 0.78, 0]), UP)
        simpleLeaf(ctx, m, sq.p, lDir, UP, hS * 0.44, hS * 0.22, {
          bind: [sq.flex, sq.phase], phase: ph, gloss: 0.78, soft: 0.58, cup: 0.55, droop: 0.14,
          edgeGlow: 0.32, veinGlow: 0.35, nu: 8, nv: 10,
        })
        // Tall upright double-ranked adder's-tongue spore spike thrusting straight out of the leaf's heart!
        const spTop = [splitP[0] + out[0] * H * 0.02, hS, splitP[2] + out[2] * H * 0.02]
        const spike = wood(ctx, m, [splitP, lerp(splitP, spTop, 0.5), spTop], t => r0 * mix(0.62, 0.24, t), {
          sides: 7, cap: 'point', closeBase: false, bind: t => [clamp(sq.flex + t * 0.52), sq.phase], skin: [0.45, 0.6],
          color: t => pal.stemAt(0.35 + t * 0.55),
        })
        const pairs = lod(ctx, 14, 7, 0.45), side = [-out[2], 0, out[0]]
        for (let k = 0; k < pairs; k++) {
          const t = mix(0.38, 0.94, k / Math.max(1, pairs - 1)), bq = spike.at(t)
          const env = Math.sin(Math.PI * ((k + 0.5) / pairs)) ** 0.55
          for (const sg of [-1, 1]) {
            const bd = safeNorm(add(mul(side, sg), [0, 0.18, 0]), side)
            m.at().root(bq.p, bd, true).bind(bq.flex, bq.phase); m.held = true
            turned(m, mad(bq.p, side, sg * bq.r * 0.65), bd, r0 * 0.82 * env, PROFILES.ball, {
              sides: 6, paint: v => m.flex(0).skin(0.75, 0.92, 0.25).ink(pal.tip).glow(pal.glow2, (0.55 + 0.42 * v) * lit),
            })
            m.held = false
          }
        }
      } else {
        // Moonwort: sterile frond of paired crescent-moon fleshy pinnae + fertile branched grape-cluster spore panicle!
        const fDir = safeNorm(add(mul(out, 0.72), [0, 0.68, 0]), UP)
        const frond = wood(ctx, m, [splitP, mad(splitP, fDir, hS * 0.24), mad(splitP, fDir, hS * 0.46)], t => r0 * (0.72 - t * 0.45), {
          sides: 6, cap: 'point', closeBase: false, bind: t => [clamp(sq.flex + t * 0.3), sq.phase], color: t => pal.leafAt(0.25 + t * 0.45),
        })
        const lf = leafFrame(splitP, fDir, UP)
        for (let k = 0; k < 5; k++) {
          const t = mix(0.18, 0.92, k / 4), fq = frond.at(t), cL = hS * mix(0.14, 0.065, k / 4)
          for (const sg of [-1, 1]) {
            const cd = safeNorm(add(mul(lf.x, sg * 0.92), mul(fq.dir, 0.35)), lf.x)
            simpleLeaf(ctx, m, fq.p, cd, lf.z, cL, cL * 0.95, { bind: [fq.flex, fq.phase], phase: ph + k * 0.08, gloss: 0.72, cup: 0.35, droop: 0.08, heart: 0.6, edgeGlow: 0.25, nu: 5, nv: 5 })
          }
        }
        // Fertile upright branched panicle of glowing spore grapes.
        const panPts = [splitP, add(splitP, [0, (hS - splitH) * 0.5, 0]), add(splitP, [-out[0] * H * 0.04, hS - splitH, -out[2] * H * 0.04])]
        const pan = wood(ctx, m, panPts, t => r0 * (0.65 - t * 0.4), {
          sides: 6, cap: 'point', closeBase: false, bind: t => [clamp(sq.flex + t * 0.48), sq.phase], color: t => pal.stemAt(0.4 + t * 0.5),
        })
        for (let k = 0; k < 6; k++) {
          const t = mix(0.42, 0.95, k / 5), pq = pan.at(t), pa = k * GOLDEN + a, pOut = aroundDir(pq.dir, pa)
          const bL = hS * mix(0.11, 0.045, k / 5), tipP = mad(pq.p, safeNorm(add(pOut, [0, 0.45, 0]), UP), bL)
          const subB = wood(ctx, m, [pq.p, tipP], () => r0 * 0.26, { sides: 4, cap: 'none', closeBase: false, bind: s => [clamp(pq.flex + s * 0.06), pq.phase], color: () => pal.stemAt(0.7) })
          for (let b = 0; b < 3; b++) {
            const bq = subB.at(mix(0.4, 1, b / 2))
            m.at().root(bq.p, UP, true).bind(bq.flex, bq.phase); m.held = true
            turned(m, mad(bq.p, UP, -r0 * 0.25), UP, r0 * 0.72, PROFILES.ball, {
              sides: 5, paint: v => m.flex(0).skin(0.75, 0.92).ink(pal.tip).glow(pal.glow2, (0.55 + 0.42 * v) * lit),
            })
            m.held = false
          }
        }
      }
    }
  }
  m.at()
}

// ============================================================================
// 11. STARPEATS — spongy star-tipped Sphagnum bog mosses with water-lens beads & spore capsules
// ============================================================================

/** One upright Sphagnum moss shoot topped by a crisp 5-6 rayed starry capitulum & glistening water-lens droplet. */
function sphagnumShoot(ctx, m, base, up, shootH, starR, { rays = 5, ph = 0, bead = true } = {}) {
  const { pal, rng, lit } = ctx, f = rightFrame(base, up)
  const top = mad(base, f.y, shootH)
  // Spongy stem rooted inside the bog cushion with a rounded apex cradling the star rays & water lens.
  const st = wood(ctx, m, [mad(base, f.y, -shootH * 0.12), lerp(base, top, 0.5), top], t => starR * mix(0.22, 0.16, t), {
    sides: 5, cap: 'round', closeBase: false, bind: t => [clamp(t * 0.15), ph], skin: [0.65, 0.45],
    color: t => pal.leafAt(0.14 + t * 0.42),
  })
  const e = st.at(1), pivot = [e.p, f.y]
  // Lower pendant branch-fascicle skirt tucked under the star crown.
  const fq = st.at(0.55)
  for (let i = 0; i < rays; i++) {
    const a = (i + 0.5) / rays * TAU + ph * 6
    const lf = aroundFrame({ ...f, o: fq.p }, a, 2.25, starR * 0.12, 0)
    shapedPetal(ctx, m, lf, starR * 0.72, {
      width: 0.24, at: 0.35, claw: 0.1, cup: 0.35, reflex: 0.2, point: 1, nu: 3, nv: 3, phase: ph, sway: 0.04, pivot: [fq.p, f.y],
      paint: (s, v) => m.bind(fq.flex, fq.phase).skin(0.65, 0.45).ink(pal.leafAt(0.16 + v * 0.35), 0.55 + 0.45 * v).glow(),
    })
  }
  // Signature crisp 5-6 pointed Sphagnum starry capitulum crown (outer ray whorl + bright tight inner star)!
  m.at().bind(e.flex, e.phase)
  for (let tier = 0; tier < 2; tier++) {
    const n = rays, tilt = tier === 0 ? 1.28 : 0.62, rLen = starR * (tier === 0 ? 1.05 : 0.62)
    for (let i = 0; i < n; i++) {
      const a = (i + tier * 0.5) / n * TAU + ph * 6
      shapedPetal(ctx, m, aroundFrame({ ...f, o: e.p }, a, tilt, starR * (tier === 0 ? 0.1 : 0.04), starR * tier * 0.03), rLen, {
        width: tier === 0 ? 0.32 : 0.38, at: 0.4, claw: 0.12, cup: 0.45, reflex: tier === 0 ? 0.28 : -0.1, point: 1,
        nu: 3, nv: 4, phase: ph + i * 0.08, sway: 0.05, pivot,
        paint: (s, v) => {
          const edge = smooth(0.7, 1, Math.max(Math.abs(s), v))
          const c = lerp3(pal.leafAt(clamp(0.28 + v * 0.58)), pal.discAt(0.72), tier * 0.45 + edge * 0.35)
          m.skin(0.78, 0.65, 0.18).ink(c, 0.58 + 0.42 * v)
            .glow(tier ? pal.glow2 : pal.glow, clamp((tier * 0.55 + edge * 0.48) * (0.4 + 0.6 * v)) * lit)
        },
      })
    }
  }
  // Translucent water-storage lens droplet sparkling in the starry capitulum heart!
  if (bead) {
    m.at({ ...f, o: e.p }, starR).anchor(e.p, f.y)
    glassTurned(m, [0, -0.02, 0], UP, 0.26, PROFILES.ball, {
      sides: 6, paint: v => m.flex(0).skin(0.92, 1.0, 0.45).ink(pal.rim).glow(pal.glow2, (0.35 + 0.5 * v) * lit),
    })
  }
  m.at()
}

/** 11. STARPEATS — spongy star-tipped Sphagnum bog cushions with water lenses & glowing spore capsules. */
export function buildStarpeat(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ hummock: 3.5, terraced: 2.5, tuft: 2.5, atoll: 2 }))
  const R = H * mix(0.45, 0.74, g.spread), mH = H * (plan === 'tuft' ? 0.42 : 0.28), seed = rng.range(0, 60)
  const rays = rng.pick([5, 5, 6])

  // Build unified sculpted spongy bog cushion grounded solidly on y = 0 for all four body plans.
  const nu = ctx.k(32, 14), nv = ctx.k(12, 6), a0 = rng.range(0, TAU)
  const yAt = (x, z) => {
    const a = Math.atan2(z, x), wob = 1 + 0.16 * Math.sin(a * 5 + seed) + 0.08 * Math.cos(a * 3 - seed)
    const q = clamp(Math.hypot(x, z) / (R * wob))
    if (q >= 1) return 0
    if (plan === 'atoll') return Math.max(0, mH * Math.sin(q * Math.PI) ** 0.78 * (1 + 0.2 * noise(x / R * 4 + seed, 1, z / R * 4)))
    if (plan === 'terraced') {
      const step = Math.cos(q * Math.PI * 0.5) ** 0.95 + 0.24 * Math.sin(q * 9 + x / R * 2.5) * (1 - q)
      return Math.max(0, mH * clamp(step, 0, 1.35))
    }
    return Math.max(0, mH * Math.cos(q * Math.PI * 0.5) ** 0.95 * (1 + 0.22 * noise(x / R * 4 + seed, 1, z / R * 4)))
  }
  const tri0 = m.solid.length
  m.at().bind(0, 0).flex(0)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = 1 - v, wob = 1 + 0.16 * Math.sin(a * 5 + seed) + 0.08 * Math.cos(a * 3 - seed)
    const x = Math.cos(a) * R * wob * q, z = Math.sin(a) * R * wob * q
    return [x, q >= 0.999 ? 0 : yAt(x, z), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const n = 0.5 + 0.5 * noise(p[0] / R * 6 + seed, p[1] * 6, p[2] / R * 6)
      const c = lerp3(pal.leafAt(0.14 + v * 0.42), pal.discAt(0.32), n * 0.32)
      m.root([p[0], 0, p[2]], UP, false).skin(0.65, 0.42, 0.1).ink(ctx.mark(c, p, v), 0.52 + 0.48 * v).glow(pal.glow, n * 0.22 * v * lit)
    },
  })
  seal(m, tri0)
  // Glowing translucent peat-water pool nestled in the hollow center of an atoll cushion!
  if (plan === 'atoll') {
    m.at().bind(0, 0).flex(0)
    surface(m, ctx.k(20, 10), 3, (u, v) => {
      const a = u * TAU, rr = R * 0.30 * (1 - v)
      return [Math.cos(a) * rr, mH * 0.48, Math.sin(a) * rr]
    }, {
      loop: true, glass: true,
      paint: (u, v, p) => m.root(p, UP, false).skin(0.85, 1.0, 0.45).ink(pal.discAt(0.65)).glow(pal.glow, (0.45 + v * 0.45) * lit),
    })
  }
  // Dense carpet of upright star-tipped Sphagnum capitula covering the cushion!
  const nShoots = lod(ctx, Math.round(clamp(g.stars ?? 48, 22, 68)), 16, 0.52)
  const shootScale = plan === 'tuft' ? 1.35 : 1.0
  for (let i = 0; i < nShoots; i++) {
    const q = Math.sqrt((i + 0.35) / nShoots), a = a0 + i * GOLDEN
    if (plan === 'atoll' && q < 0.36) continue
    const wob = 1 + 0.16 * Math.sin(a * 5 + seed) + 0.08 * Math.cos(a * 3 - seed)
    const rr = q * R * wob * 0.88, x = Math.cos(a) * rr, z = Math.sin(a) * rr
    const y = Math.max(H * 0.008, yAt(x, z) - H * 0.008)
    const sH = H * mix(0.24, 0.09, q) * shootScale * rng.range(0.82, 1.18)
    const starR = H * mix(0.085, 0.055, q) * shootScale * rng.range(0.85, 1.15)
    const up = safeNorm([Math.cos(a) * q * 0.48, 1, Math.sin(a) * q * 0.48], UP)
    sphagnumShoot(ctx, m, [x, y, z], up, sH, starR, { rays, ph: i / nShoots, bead: i % 2 === 0 })
  }
  // Slender pale glassy stalks hoisting glossy dark-and-gold glowing spherical spore capsules above the stars!
  const nCaps = lod(ctx, rng.int(6, 12), 4, 0.45)
  for (let i = 0; i < nCaps; i++) {
    const q = mix(plan === 'atoll' ? 0.42 : 0.1, 0.72, (i + 0.5) / nCaps), a = a0 + i * GOLDEN + 0.8
    const x = Math.cos(a) * q * R * 0.82, z = Math.sin(a) * q * R * 0.82
    const y0 = Math.max(H * 0.01, yAt(x, z) - H * 0.005)
    const cH = H * rng.range(0.36, 0.64) * (1.1 - q * 0.35), ph = i / nCaps
    const top = [x + Math.cos(a) * H * 0.03, y0 + cH, z + Math.sin(a) * H * 0.03]
    const stalk = wood(ctx, m, [[x, y0, z], [x + Math.cos(a) * H * 0.012, y0 + cH * 0.55, z + Math.sin(a) * H * 0.012], top], t => H * 0.0045 * (1.1 - t * 0.3), {
      sides: 5, cap: 'round', bind: t => [clamp(t * 0.45), ph], skin: [0.8, 0.9, 0.25],
      color: t => pal.rim, glow: t => [pal.glow, t * 0.45 * lit],
    })
    const e = stalk.at(1), capR = H * rng.range(0.022, 0.034)
    m.at(rightFrame(e.p, e.dir), capR).bind(e.flex, e.phase)
    surface(m, ctx.k(10, 6), ctx.k(8, 4), (u, v) => {
      const ang = u * TAU, b = v * Math.PI, r = Math.sin(b) * (1 + 0.08 * Math.exp(-(((v - 0.72) / 0.08) ** 2)))
      return [Math.cos(ang) * r, -0.15 + (1 - Math.cos(b)) * 0.95, Math.sin(ang) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const lid = Math.exp(-(((v - 0.72) / 0.08) ** 2))
        const c = lerp3(shade(pal.base, 0.38), pal.tip, lid * 0.85)
        m.flex(0).skin(0.35, 0.96, 0.25).ink(c, 0.65 + 0.35 * v).glow(pal.glow2, (lid * 0.95 + 0.15) * lit)
      },
    })
  }
  m.at()
}

// ============================================================================
// 12. SPORESPIKES — flat dark-green ruffled hornwort rosettes bristling with split glowing spore horns
// ============================================================================

/** One hornwort spore horn: basal fleshy involucre collar + slender horn splitting into twin curling valves round a blazing columella! */
function sporeHorn(ctx, m, base, dir, L, r0, { split = 0.48, curl = 0.85, ph = 0 } = {}) {
  const { pal, rng, lit } = ctx, N = ctx.k(14, 7), sw = L * 0.2
  const side = safeNorm(cross(dir, UP), perp(dir)), ax = cross(dir, side)
  // Basal tubular involucre sheath hugging the horn foot (grounded in thallus).
  m.at(rightFrame(base, dir), r0).bind(0, ph)
  turned(m, [0, -0.5, 0], UP, 1.35, [[0, 0], [1.15, 0.6], [1.05, 1.8], [0.82, 3.0], [0, 3.1]], {
    sides: ctx.sides(7), paint: v => m.flex(0).skin(0.55, 0.48).ink(pal.leafAt(0.14 + v * 0.38), 0.6 + 0.4 * v).glow(pal.glow, v * 0.2 * lit),
  })
  m.at()

  // Compute the horn spine curve from base to tip.
  const bow = rng.range(0.18, 0.55), pts = []
  let p = base, d = safeNorm(dir, UP)
  for (let i = 0; i <= N; i++) {
    const t = i / N; pts.push({ p, d, t }); p = mad(p, d, L / N)
    d = safeNorm(add(d, mul(ax, bow * (0.3 + t) / N)), d)
  }
  const splitIdx = split > 0.08 ? Math.max(2, Math.floor((1 - split) * N)) : N
  const unsplit = [mad(base, dir, -r0 * 0.5), ...pts.slice(0, splitIdx + 1).map(q => q.p)]
  // Lower intact horn tube (part = 1 anchored at base, flexing smoothly by t, sealed watertight at foot).
  const tri0 = m.solid.length
  m.at().root(base, dir, true).bind(0, ph); m.held = true
  tube(m, unsplit, {
    keepRoot: true, sides: ctx.sides(7), cap: split > 0.08 ? 'round' : 'point',
    radius: t => r0 * mix(1.05, split > 0.08 ? 0.68 : 0.14, t),
    paint: t => {
      const al = t * (splitIdx / N)
      m.flex(sw, al, ph).skin(0.52, 0.55).ink(pal.leafAt(clamp(0.18 + al * 0.62)), 0.55 + 0.45 * al)
        .glow(pal.glow, smooth(0.5, 1, al) * 0.45 * lit)
    },
  })
  seal(m, tri0)
  // If mature (split > 0.08): horn bifurcates cleanly from splitIdx into TWO curling ribbon valves + blazing central columella!
  if (split > 0.08) {
    const spLen = N - splitIdx, splitP = pts[splitIdx].p, rJoin = r0 * 0.68
    // Blazing central columella needle rising straight through the split!
    const colPts = pts.slice(splitIdx).map(q => q.p)
    tube(m, colPts, {
      keepRoot: true, sides: 5, cap: 'point', radius: t => rJoin * mix(0.45, 0.12, t),
      paint: t => {
        const al = mix(splitIdx / N, 1, t)
        m.flex(sw, al, ph).skin(0.85, 0.92, 0.3).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * t) * lit)
      },
    })
    // Twin diverging curling ribbon-valves peeling back from the columella!
    for (const sg of [-1, 1]) {
      const nv = Math.max(4, spLen)
      surface(m, 3, nv, (u, v) => {
        const s = (u - 0.5) * 2, idx = Math.min(N, splitIdx + Math.round(v * spLen))
        const q = pts[idx], w = rJoin * 1.15 * (1 - v * 0.55)
        const splay = sg * (rJoin * 0.4 + L * split * 0.28 * v ** 1.45 * curl)
        const tw = v * 2.1 * sg * curl, cs = Math.cos(tw), sn = Math.sin(tw)
        const vSide = add(mul(side, cs), mul(ax, sn)), vNrm = add(mul(side, -sn), mul(ax, cs))
        return add(add(q.p, mul(side, splay)), add(mul(vSide, s * w), mul(vNrm, Math.abs(s) * w * 0.3)))
      }, {
        thin: true,
        paint: (u, v) => {
          const al = mix(splitIdx / N, 1, v), edge = smooth(0.55, 1, Math.abs((u - 0.5) * 2))
          const c = lerp3(pal.leafAt(0.45 + v * 0.4), pal.tip, edge * 0.6 + v * 0.35)
          m.flex(sw, al, ph).skin(0.62, 0.65, 0.18).ink(c, 0.6 + 0.4 * v)
            .glow(edge > 0.35 ? pal.glow2 : pal.glow, clamp(0.25 + edge * 0.68 + v * 0.35) * lit)
        },
      })
    }
  }
  m.held = false; m.at()
}

/** One ground-hugging ruffled hornwort thallus rosette with glowing internal symbiotic pockets. */
function hornThallus(ctx, m, cx, cz, R, thick, seed) {
  const { pal, lit } = ctx, nu = ctx.k(42, 18), nv = ctx.k(10, 5), lobes = 7
  const edgeR = a => R * (0.86 + 0.18 * Math.sin(a * lobes + seed) + 0.1 * Math.cos(a * (lobes + 3) - seed * 1.3))
  const topY = (x, z) => {
    const a = Math.atan2(z - cz, x - cx), er = edgeR(a), q = clamp(Math.hypot(x - cx, z - cz) / er)
    const ruff = Math.sin(a * (lobes * 2) + seed) * thick * 0.65 * smooth(0.45, 1, q)
    return Math.max(thick * 0.15, thick * (1.15 - q * 0.45) + ruff)
  }
  const tri0 = m.solid.length
  m.at().bind(0, 0).flex(0)
  // Parameterize from bottom rim (v=0) up skirt (v=0.15) then inward to center (v=1) so all normals face outward/upward.
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = v < 0.15 ? 1 : (1 - v) / 0.85, er = edgeR(a)
    const x = cx + Math.cos(a) * er * q, z = cz + Math.sin(a) * er * q
    const y = v < 0.15 ? mix(0, topY(x, z), v / 0.15) : topY(x, z)
    return [x, Math.max(0, y), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = v < 0.15 ? 1 : (1 - v) / 0.85, rim = smooth(0.76, 1, q)
      // Glowing cyanobacteria symbiotic pockets embedded inside the dark velvet rosette!
      const pocket = smooth(0.45, 0.88, noise(p[0] / R * 9 + seed, 2.1, p[2] / R * 9)) * (1 - rim)
      const c = lerp3(shade(pal.leafAt(0.08 + q * 0.32), 0.58), pal.rim, rim * 0.42 + pocket * 0.35)
      m.root([p[0], 0, p[2]], UP, false).skin(0.68, 0.52, 0.1).ink(ctx.mark(c, p, q), 0.52 + 0.48 * q)
        .glow(pocket > 0.35 ? pal.glow2 : pal.glow, clamp(pocket * 0.85 + rim * 0.32) * lit)
    },
  })
  seal(m, tri0)
  return { edgeR, topY }
}

/** 12. SPORESPIKES — flat dark-green ruffled hornwort rosettes bristling with split glowing spore horns. */
export function buildSporespike(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ rosette: 3.5, colony: 2.8, crown: 2.2, drift: 2 }))
  const R = H * mix(0.42, 0.68, g.spread), thick = H * 0.048, seed = rng.range(0, 80)
  const windA = rng.range(0, TAU), wind = flatDir(windA)
  const pads = []
  if (plan === 'colony') {
    const nP = rng.int(3, 5)
    for (let i = 0; i < nP; i++) {
      const a = i / nP * TAU + seed, d = i ? R * rng.range(0.55, 0.88) : 0, rP = R * (i ? rng.range(0.48, 0.68) : 0.72)
      const cx = Math.cos(a) * d, cz = Math.sin(a) * d
      pads.push({ cx, cz, r: rP, ...hornThallus(ctx, m, cx, cz, rP, thick * (i ? 0.82 : 1), seed + i * 5) })
    }
  } else {
    pads.push({ cx: 0, cz: 0, r: R, ...hornThallus(ctx, m, 0, 0, R, thick * (plan === 'crown' ? 1.3 : 1), seed) })
  }
  // Forest of slender upright & split-tipped spore horns bristling out of the thallus rosettes!
  const nHorns = lod(ctx, Math.round(clamp(g.horns ?? 24, 10, 38)), 10, 0.5)
  const rBase = clamp(H * g.girth, H * 0.009, H * 0.022)
  for (let i = 0; i < nHorns; i++) {
    const pad = pads[i % pads.length], q = Math.sqrt(((i / pads.length) + 0.35) / Math.max(1, nHorns / pads.length))
    const a = i * GOLDEN + seed, er = pad.edgeR(a), rr = clamp(q, 0.05, 0.84) * er
    const x = pad.cx + Math.cos(a) * rr, z = pad.cz + Math.sin(a) * rr
    const y = Math.max(H * 0.008, pad.topY(x, z) - H * 0.008)
    const lean = plan === 'drift' ? 0.52 : mix(0.08, 0.42, q)
    const d0 = plan === 'drift'
      ? safeNorm(add(mul(wind, 0.58), [Math.cos(a) * 0.14, 1, Math.sin(a) * 0.14]), UP)
      : safeNorm([Math.cos(a) * lean, 1, Math.sin(a) * lean], UP)
    const hL = H * mix(0.98, 0.42, q * 0.85) * rng.range(0.84, 1.12)
    // Mature tall central horns split deep into twin curling ribbon valves; young outer horns stay needle-like!
    const split = q < 0.68 ? rng.range(0.32, plan === 'crown' ? 0.68 : 0.54) : (rng.chance(0.35) ? 0.24 : 0)
    sporeHorn(ctx, m, [x, y, z], d0, hL, rBase * mix(1.15, 0.72, q), {
      split, curl: plan === 'crown' ? 1.25 : 0.85, ph: i / nHorns,
    })
  }
  m.at()
}
