// Vegetable and herb families for team gaps-other:
// 12. Tuberlodes (potatoes-yams)        13. Ruffleheads (leafy-greens)
// 14. Spearplumes (asparagus-shoots)    15. Emberpods (chillies-peppers)
// 16. Knuckleflames (gingers-turmeric)  17. Teadaisies (chamomile-tea-herbs)
import { add, clamp, cross, curve, dist, dot, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import {
  atPath, calyxCup, cleanPath, closedBlob, even, foot, groundRoots, growCurve,
  growTree, holdPivot, leafBlade, leafFrame, level, liftY, mixc, outDir, rigid, rockMound,
  safeFrame, seal, stalk, starFlower, tint, UP, woodLimbs,
} from './gaps-other.js'

// ---------------------------------------------------------------------------
// 12. TUBERLODES (potatoes-yams) — buried & soil-breaching knobby tubers with
//     glowing chitting eyes, compound potato haulms / heart-leaf yam vines
// ---------------------------------------------------------------------------

/** One knobby potato/yam tuber (part=0 static underground/soil-crest) with recessed eyes & glowing sprouts. */
function potatoTuber(ctx, m, center, axis, L, R, { elongated = false, ringed = false, sprouts = 3, seed = 0 } = {}) {
  const { rng, pal, lit } = ctx, f = safeFrame(center, axis)
  const nu = ctx.k(16, 8), nv = ctx.k(11, 6)
  // Pick 4-5 eye dimple directions on the tuber surface.
  const eyes = Array.from({ length: Math.max(3, sprouts + 2) }, (_, i) => {
    const ea = seed + i * GOLDEN * 1.4, eb = mix(0.24, 0.82, (i + 0.4) / (sprouts + 2.2)) * Math.PI
    return { ea, eb, dir: [Math.cos(ea) * Math.sin(eb), -Math.cos(eb), Math.sin(ea) * Math.sin(eb)] }
  })

  const eyeDent = (dx, dy, dz) => {
    let d = 0
    for (const e of eyes) {
      const c = dx * e.dir[0] + dy * e.dir[1] + dz * e.dir[2]
      d = Math.max(d, smooth(0.935, 0.996, c))
    }
    return d
  }

  m.at().bind(0, 0).flex(0)
  rigid(m, () => {
    m.at(f, 1)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), cb = Math.cos(b)
      const dx = Math.cos(a) * sb, dy = -cb, dz = Math.sin(a) * sb
      const lump = 1 + 0.19 * fbm(dx * 2.4 + seed, dy * 2.4, dz * 2.4, 3) + 0.07 * Math.sin(a * 3 + b * 2 + seed)
      const ring = ringed ? 1 + 0.08 * Math.sin(b * 10) * sb : 1
      const taper = elongated ? mix(0.62, 1.16, Math.sin(b) ** 0.7) * (1 - 0.28 * smooth(0.55, 1, v)) : 1 + 0.09 * Math.sin(b * 2.2)
      const dent = 1 - eyeDent(dx, dy, dz) * 0.22
      const r = R * lump * ring * taper * dent
      return [dx * r, dy * L * 0.54 * (0.94 + 0.1 * lump), dz * r * (elongated ? 0.88 : 0.78)]
    }, {
      loop: true,
      paint: (u, v) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), cb = Math.cos(b)
        const dx = Math.cos(a) * sb, dy = -cb, dz = Math.sin(a) * sb
        const dent = eyeDent(dx, dy, dz), n = fbm(dx * 5 + seed, dy * 5, dz * 5, 3)
        const ring = ringed ? Math.abs(Math.sin(b * 5)) ** 8 : 0
        const earthCol = mixc([0.46, 0.34, 0.2], pal.backAt(clamp(0.18 + v * 0.35 + n * 0.28)), 0.62)
        const skinC = mixc(earthCol, pal.stemAt(0.42), 0.28)
        const c = mixc(mixc(skinC, pal.rim, ring * 0.35), pal.tip, dent * 0.85)
        m.skin(0.18 + dent * 0.48, 0.18 + dent * 0.35).ink(c, 0.52 + 0.48 * (0.5 + 0.5 * dy))
          .glow(dent > 0.2 ? pal.glow2 : pal.glow, clamp(dent * 0.95 + ring * 0.24) * lit)
      },
    })
    // Tiny glowing curved chitting sprouts emerging cleanly out of the recessed tuber eyes!
    for (let i = 0; i < Math.min(sprouts, eyes.length); i++) {
      const e = eyes[i]
      const loc = [e.dir[0] * R * 0.78, e.dir[1] * L * 0.44, e.dir[2] * R * 0.74]
      const wp = add(center, add(mul(f.x, loc[0]), add(mul(f.y, loc[1]), mul(f.z, loc[2]))))
      const wDir = norm(add(mul(f.x, e.dir[0]), add(mul(f.y, e.dir[1]), mul(f.z, e.dir[2]))))
      const sDir = norm(add(wDir, [0, 0.55, 0])), sL = R * rng.range(0.32, 0.56)
      m.at()
      tube(m, [mad(wp, wDir, -R * 0.14), wp, mad(wp, sDir, sL)], {
        keepRoot: true, sides: 4, cap: 'point',
        radius: t => R * 0.11 * (1 - t * 0.65),
        paint: t => m.skin(0.75, 0.8).ink(mixc(pal.rim, pal.tip, t)).glow(pal.glow2, (0.4 + 0.6 * t) * lit),
      })
    }
    m.at()
  })
}

/** Pinnate compound potato leaf: slender arching rachis bearing paired quilted oval leaflets + terminal leaflet. */
function potatoCompoundLeaf(ctx, m, base, dir, L, flex, ph) {
  const { pal } = ctx, f = leafFrame(base, dir)
  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    const rPts = [base, mad(base, f.y, L * 0.45), mad(mad(base, f.y, L * 0.9), f.z, -L * 0.16)]
    tube(m, rPts, {
      keepRoot: true, sides: 4, cap: 'round', radius: t => L * 0.022 * (1 - t * 0.5),
      paint: t => m.flex(L * 0.14, t, ph).skin(0.45, 0.5).ink(pal.stemAt(0.35 + t * 0.35)).glow(),
    })
    for (let p = 0; p < 2; p++) {
      const s0 = atPath(rPts, p === 0 ? 0.36 : 0.72), lL = L * (p === 0 ? 0.44 : 0.38)
      for (const sg of [-1, 1]) {
        const ld = norm(add(mul(f.x, sg * 0.85), add(mul(f.y, 0.48), mul(f.z, -0.14))))
        leafBlade(ctx, m, leafFrame(s0.p, ld, f.z), lL, lL * 0.7, {
          shape: 'ovate', quilt: 0.45, cup: 0.22, curl: 0.24, gloss: 0.55, soft: 0.6,
          veinGlow: 0.2, flex: 0.12, phase: ph, nu: 4, nv: 6, keepPivot: true,
        })
      }
    }
    const tip = atPath(rPts, 0.96), td = norm(add(f.y, mul(f.z, -0.25)))
    leafBlade(ctx, m, leafFrame(tip.p, td, f.z), L * 0.5, L * 0.34, {
      shape: 'ovate', quilt: 0.45, cup: 0.22, curl: 0.26, gloss: 0.55, soft: 0.6,
      veinGlow: 0.22, flex: 0.14, phase: ph, nu: 4, nv: 6, keepPivot: true,
    })
  }, 1)
}

export function buildTuberlode(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ potato: 3.2, yam: 2.6, taro: 2.5, mound: 2.3 }))
  const a0 = rng.range(0, TAU), spread = mix(0.65, 1.15, g.spread ?? 0.65)
  const tScale = clamp(g.tubers ?? 1, 0.72, 1.35), deep = clamp(g.deep ?? 0.8, 0.45, 1.15)
  const nTubers = clamp(Math.round((g.arms ?? 8) * (plan === 'taro' ? 0.75 : 1)), 5, 11)

  // Central underground & soil-line rootstock crown hub where every stolon and shoot connects.
  m.at().bind(0, 0).flex(0)
  rigid(m, () => {
    m.at(safeFrame([0, -H * 0.03, 0], UP), H * 0.065)
    closedBlob(m, 10, 6, (a, b, dx, dy, dz) => [dx, dy * 0.9, dz], {
      paint: (u, v) => m.skin(0.3, 0.4).ink(pal.stemAt(0.18 + v * 0.3)).glow(),
    })
    m.at()
  })

  // 1. THE SIGNATURE HOARD: underground & half-emergent glowing-eyed tubers linked by glowing stolon cords!
  for (let i = 0; i < nTubers; i++) {
    const a = a0 + i * GOLDEN, q = (i + 0.5) / nTubers
    const emergent = i < (plan === 'mound' ? 4 : plan === 'taro' ? 3 : 2)
    const reach = H * (plan === 'taro' ? mix(0.06, 0.2, q) : mix(0.12, 0.34, q)) * spread
    const y = emergent ? H * rng.range(-0.02, 0.045) : -H * mix(0.08, 0.32 * deep, q)
    const cen = [Math.cos(a) * reach, y, Math.sin(a) * reach]
    const elongated = plan === 'yam', ringed = plan === 'taro'
    const tR = H * (elongated ? rng.range(0.052, 0.08) : rng.range(0.058, 0.095)) * tScale * mix(1.12, 0.72, q)
    const tL = tR * (elongated ? rng.range(2.8, 4.1) : ringed ? rng.range(1.65, 2.25) : rng.range(1.8, 2.5))
    const axis = elongated
      ? norm([Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35])
      : ringed ? norm([Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25])
      : norm([Math.cos(a + 0.7), rng.range(-0.35, 0.35), Math.sin(a + 0.7)])

    // Underground stolon umbilical cord joining the crown directly into the tuber.
    const mid = add(lerp([0, -H * 0.02, 0], cen, 0.5), [Math.cos(a + 1.2) * H * 0.04, -H * 0.03, Math.sin(a + 1.2) * H * 0.04])
    stalk(ctx, m, cleanPath(curve([[0, -H * 0.02, 0], mid, cen], ctx.k(9, 5))), H * 0.011, H * 0.008, {
      f0: 0, f1: 0, sides: 5, flare: 0.2, gloss: 0.55,
      color: t => mixc(pal.stemAt(0.25), pal.rim, 0.3 + t * 0.35), glow: t => 0.18 + t * 0.35, sealBase: false,
    })
    potatoTuber(ctx.fork('tb' + i), m, cen, axis, tL, tR, { elongated, ringed, sprouts: emergent ? 3 : 2, seed: a + i * 2.1 })
  }

  // Fibrous feeding rootlets hanging below the tuber nest.
  const nRoot = ctx.count(12)
  for (let i = 0; i < nRoot; i++) {
    const a = a0 + i * GOLDEN + 0.5, L = H * rng.range(0.18, 0.38) * deep
    const sp = growCurve(rng, [Math.cos(a) * H * 0.05, -H * 0.04, Math.sin(a) * H * 0.05], norm([Math.cos(a) * 0.45, -1, Math.sin(a) * 0.45]), L, { goal: [0, -1, 0], pull: 1.0, wander: 0.4, steps: 6, floor: null })
    stalk(ctx, m, sp.pts, H * 0.0065, H * 0.002, { f0: 0, f1: 0, sides: 4, flare: 0, gloss: 0.3, sealBase: false })
  }

  // 2. ABOVE-GROUND FOLIAGE (4 distinct botanical architectures!).
  if (plan === 'taro') {
    // Bold fountain of glossy peltate elephant-ear taro leaves with radiating glowing veins!
    const nEars = clamp(Math.round(g.arms ?? 7), 5, 10)
    for (let i = 0; i < nEars; i++) {
      const a = a0 + i * GOLDEN, q = (i + 0.5) / nEars, sH = H * mix(0.86, 0.46, q) * rng.range(0.88, 1.12)
      const tilt = mix(0.18, 0.72, q), ph = (a / TAU) % 1
      const top = [Math.cos(a) * sH * Math.sin(tilt), sH * Math.cos(tilt), Math.sin(a) * sH * Math.sin(tilt)]
      const pts = cleanPath(curve([[Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], lerp([0, 0, 0], top, 0.55), top], ctx.k(10, 5)))
      const f1 = clamp(sH / H * 0.38, 0.1, 0.38)
      const st = stalk(ctx, m, pts, H * 0.022, H * 0.011, { f0: 0, f1, ph, sides: 7, flare: 0.45, gloss: 0.72, glow: 0.22 })
      const bL = H * mix(0.38, 0.22, q), bDir = norm([Math.cos(a) * 0.92, -0.35 + (1 - q) * 0.25, Math.sin(a) * 0.92])
      m.at().bind(f1, ph)
      holdPivot(m, st.top, bDir, () => leafBlade(ctx, m, safeFrame(mad(st.top, bDir, -bL * 0.14), bDir, [-Math.sin(a), 0, Math.cos(a)]), bL, bL * 0.82, {
        shape: 'heart', cup: 0.28, curl: 0.25, ruffle: 0.08, waves: 4, gloss: 0.78, soft: 0.55,
        veinGlow: 0.45, edgeGlow: 0.18, flex: 0.14, phase: ph, nu: 8, nv: 10, keepPivot: true,
      }), 1)
    }
  } else if (plan === 'yam') {
    // Twining heart-leaved yam vines spiralling gracefully upward around a braided living spire + aerial bulbils!
    const spireH = H * 0.92, nVines = 2
    for (let k = 0; k < nVines; k++) {
      const N = ctx.k(26, 12), pts = [], ph = k * 0.5
      for (let j = 0; j <= N; j++) {
        const t = j / N, a = a0 + k * Math.PI + t * TAU * 2.2
        const r = H * 0.065 * (1 - t * 0.62) + H * 0.015 * Math.sin(t * 9)
        pts.push([Math.cos(a) * r, t * spireH, Math.sin(a) * r])
      }
      const st = stalk(ctx, m, pts, H * 0.018, H * 0.006, { f0: 0, f1: 0.52, ph, sides: 6, flare: 0.4, gloss: 0.55, glow: 0.18 })
      const nL = ctx.count(10)
      for (let i = 0; i < nL; i++) {
        const t = mix(0.18, 0.95, i / Math.max(1, nL - 1)), q = st.at(t), la = a0 + k * Math.PI + i * GOLDEN
        const out = norm([Math.cos(la), 0.18, Math.sin(la)]), L = H * mix(0.24, 0.12, t)
        m.at().bind(q.flex, ph)
        holdPivot(m, q.o, out, () => leafBlade(ctx, m, leafFrame(q.o, out), L, L * 0.78, {
          shape: 'heart', cup: 0.25, curl: 0.28, gloss: 0.78, soft: 0.58, veinGlow: 0.32, flex: 0.14, phase: ph, nu: 6, nv: 8, keepPivot: true,
        }), 1)
        // Small glowing aerial yam bulbil tucked cleanly in alternating leaf axils!
        if (i % 3 === 1) {
          m.at().bind(q.flex, ph)
          holdPivot(m, q.o, out, () => {
            m.f = safeFrame(mad(q.o, out, H * 0.02), out); m.k = H * 0.028
            closedBlob(m, 8, 5, (aa, bb, dx, dy, dz) => [dx * 0.85, dy * 1.15, dz * 0.85], {
              paint: (uu, vv) => m.flex(0).skin(0.45, 0.7).ink(pal.backAt(0.35 + vv * 0.45)).glow(pal.glow2, smooth(0.6, 1, vv) * 0.65 * lit),
            })
            m.at()
          }, 1)
        }
      }
    }
  } else {
    // Bushy branching potato haulms with pinnate compound leaves + starry nightshade blossoms!
    const nStems = plan === 'mound' ? 6 : 5
    for (let i = 0; i < nStems; i++) {
      const a = a0 + i / nStems * TAU + rng.range(-0.25, 0.25), ph = (a / TAU) % 1
      const sH = H * (plan === 'mound' ? rng.range(0.55, 0.76) : rng.range(0.64, 0.9))
      const sp = growCurve(rng, [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], norm([Math.cos(a) * 0.54 * spread, 1, Math.sin(a) * 0.54 * spread]), sH, { goal: norm([Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42]), pull: 0.82, wander: 0.3, steps: ctx.k(11, 6), floor: H * 0.04 })
      const f1 = clamp(sH / H * 0.45, 0.14, 0.48)
      const st = stalk(ctx, m, sp.pts, H * 0.017, H * 0.0075, { f0: 0, f1, ph, sides: 6, ribs: 4, flare: 0.35, gloss: 0.5 })
      const nLeaf = 4
      for (let k = 0; k < nLeaf; k++) {
        const t = mix(0.24, 0.86, k / (nLeaf - 1)), q = st.at(t), la = a + (k % 2 ? 1.05 : -1.05)
        const ld = norm([Math.cos(la) * 0.92, 0.35, Math.sin(la) * 0.92])
        potatoCompoundLeaf(ctx, m, q.o, ld, H * mix(0.28, 0.18, t), q.flex, ph)
      }
      // Starry 5-point potato blossom nodding near the haulm summit.
      if (i < 4) {
        const flDir = norm(add(st.dir, [Math.cos(a) * 0.45, 0.65, Math.sin(a) * 0.45]))
        m.at().bind(f1, ph)
        holdPivot(m, st.top, flDir, () => starFlower(ctx, m, safeFrame(st.top, flDir), H * rng.range(0.075, 0.1), {
          petals: 5, cup: 0.18, wide: 0.56, glowCore: 1, pale: 0.65, petalCol: mixc(pal.discAt(0.65), [1, 1, 1], 0.45), keepPivot: true, phase: ph,
        }), 1)
      }
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 13. RUFFLEHEADS (leafy-greens) — concentric crisp lettuce heads, frilled
//     curly kale plumes, neon-ribbed Swiss chard & porcelain bok choy vases
// ---------------------------------------------------------------------------

/** One sculptural crisp edible leaf: 3D fleshy midrib spine + silky high-res ruffled/blistered blade (face-up via leafFrame!). */
function crispGreenLeaf(ctx, m, base, dir, L, W, {
  cup = 0.45, curl = 0.32, ruffle = 0.35, waves = 3.0, quilt = 0.5, spoon = false,
  ribScale = 1, ribCol = null, bladeTone = 0, ribGlow = 0.55, edgeGlow = 0.38,
  flex = 0.14, ph = 0, seed = 0,
} = {}) {
  const { pal, lit } = ctx, f = leafFrame(base, dir)
  const nu = ctx.k(11, 5), nv = ctx.k(24, 11)
  const rCol = ribCol ?? mixc([0.95, 0.98, 0.92], pal.rim, 0.45)

  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    // 1. Thick glossy 3D petiole & central midrib curving cleanly along the back of the leaf.
    const ribPts = []
    for (let j = 0; j <= 10; j++) {
      const v = j / 10, arch = -curl * L * v * v * 0.36
      ribPts.push(add(base, add(mul(f.y, v * L * 0.86), mul(f.z, arch - W * 0.025 * (1 - v)))))
    }
    tube(m, cleanPath(ribPts), {
      keepRoot: true, sides: 5, cap: 'round', flat: spoon ? 0.36 : 0.62,
      radius: t => Math.max(L * 0.012, W * (spoon ? 0.22 : 0.095) * ribScale * (1.15 - t * 0.84)),
      paint: t => m.flex(L * 0.14, t, ph).skin(0.68, 0.88, 0.12)
        .ink(mixc(rCol, pal.leafAt(0.35 + bladeTone), t * 0.45), 0.7 + 0.3 * t)
        .glow(pal.glow2, (1 - t * 0.5) * ribGlow * lit),
    })

    // 2. Silky deeply-ruffled, blistered/savoy-quilted crisp edible lamina fanning smoothly from the midrib!
    m.f = f; m.k = 1
    surface(m, nu, nv, (u, v) => {
      const x = (u - 0.5) * 2, ax = Math.abs(x)
      const startV = spoon ? smooth(0.24, 0.52, v) : smooth(0.04, 0.2, v)
      const wShape = spoon
        ? (0.26 + 0.74 * startV) * Math.sin(Math.PI * clamp(0.06 + v * 0.94)) ** 0.55
        : Math.sin(Math.PI * clamp(0.04 + v * 0.96)) ** 0.58 * (0.48 + 0.68 * Math.sqrt(v))
      const hw = W * 0.5 * wShape
      const arch = -curl * L * v * v * 0.36
      const trough = Math.pow(ax, 1.45) * hw * cup * 1.35
      // Smooth silky lettuce/kale margin waves well below Nyquist -> zero spiky origami shards!
      const tipSmooth = Math.sin(Math.PI * clamp(0.05 + v * 0.95)) ** 0.35
      const f1 = Math.sin(v * waves * TAU + x * 1.9 + seed) * ruffle * 0.54 * hw * ax ** 1.65 * startV * tipSmooth
      const f2 = Math.sin(v * (waves * 1.6) * TAU - x * 3.1 + seed * 1.7) * ruffle * 0.24 * hw * ax ** 2.2 * startV * tipSmooth
      const savoy = Math.sin(v * 14 + seed) * Math.cos(ax * 7 + v * 3) * quilt * hw * 0.09 * (1 - ax * 0.35) * startV
      return [x * hw, v * L, arch + trough + f1 + f2 + savoy]
    }, {
      thin: true,
      paint: (u, v, p) => {
        const ax = Math.abs(u - 0.5) * 2, mid = 1 - smooth(0, 0.18, ax)
        const vein = Math.abs(Math.sin((v * 6.5 - ax * 1.1) * Math.PI)) ** 12 * (1 - ax * 0.45)
        const edge = smooth(0.72, 1, ax), tip = smooth(0.76, 1, v)
        const leafC = pal.leafAt(clamp(0.14 + bladeTone + v * 0.42 + ax * 0.16))
        const edgeC = mixc(pal.discAt(0.55 + tip * 0.35), pal.rim, 0.45)
        const c = mixc(mixc(leafC, rCol, clamp(mid * 0.72 + vein * 0.48)), edgeC, clamp(edge * 0.52 + tip * 0.25))
        m.flex(L * 0.16, v, ph).skin(0.72, 0.72, 0.08).ink(ctx.mark(c, m.world(p), v), 0.56 + 0.44 * v)
          .glow(edge > 0.45 ? pal.glow : pal.glow2, clamp(mid * ribGlow * 0.75 + vein * ribGlow * 0.5 + edge * edgeGlow) * lit)
      },
    })
    m.at()
  }, 1)
}

export function buildRufflehead(ctx, m) {
  const { rng, g, pal, lit, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ lettuce: 3.2, kale: 2.8, chard: 2.6, bokchoy: 2.5 }))
  const a0 = rng.range(0, TAU), spread = mix(0.7, 1.15, g.spread ?? 0.68)
  const frill = clamp(g.ruffle ?? 0.36, 0.18, 0.52), nL = clamp(Math.round(g.leaves ?? 24), 18, 30)

  groundRoots(ctx, m, foot(H * 0.1), { share: 0.5 })

  if (plan === 'kale') {
    // Tall sculptural kale stalk crowned with a billowing spiral fountain of silky curly blistered leaves!
    const sH = H * 0.58
    const sp = growCurve(rng, [0, 0, 0], norm([Math.cos(a0) * 0.12, 1, Math.sin(a0) * 0.12]), sH, { goal: UP, pull: 1.1, wander: 0.16, steps: ctx.k(10, 5) })
    const st = stalk(ctx, m, sp.pts, H * 0.05, H * 0.03, { f0: 0, f1: 0.22, ph: 0.1, sides: 8, ribs: 6, flare: 0.45, gloss: 0.52, glow: 0.15 })
    for (let i = 0; i < nL; i++) {
      const q = (i + 0.5) / nL, t = mix(0.24, 0.99, q), nd = st.at(t), a = a0 + i * GOLDEN
      const tilt = mix(1.02, 0.24, q), rad = [Math.cos(a), 0, Math.sin(a)]
      const dir = norm(add(mul(rad, Math.sin(tilt)), [0, Math.cos(tilt), 0]))
      const L = H * mix(0.56, 0.26, q) * spread * rng.range(0.88, 1.12)
      crispGreenLeaf(ctx, m, nd.o, dir, L, L * mix(0.56, 0.44, q), {
        cup: 0.34, curl: mix(0.52, 0.16, q), ruffle: frill * 1.25, waves: 3.8, quilt: 0.9,
        ribScale: 0.95, bladeTone: -0.06 + q * 0.14, ribGlow: 0.5, edgeGlow: 0.45,
        flex: nd.flex, ph: (a / TAU) % 1, seed: a + i,
      })
    }
  } else if (plan === 'chard') {
    // Rainbow Swiss chard: glowing thick neon-colored stalks flaring into wide quilted veined blades!
    stalk(ctx, m, [[0, 0, 0], [0, H * 0.09, 0]], H * 0.09, H * 0.065, { f0: 0, f1: 0, sides: 8, flare: 0.35 })
    const nC = Math.max(12, Math.round(nL * 0.65))
    for (let i = 0; i < nC; i++) {
      const q = (i + 0.5) / nC, a = a0 + i * GOLDEN, tilt = mix(0.18, 0.78, q)
      const dir = outDir(a, tilt), L = H * mix(0.92, 0.62, q) * rng.range(0.88, 1.12)
      const base = [Math.cos(a) * H * 0.05 * q, H * mix(0.07, 0.03, q), Math.sin(a) * H * 0.05 * q]
      const stalkC = mixc(pal.discAt((i * 0.27) % 1), pal.glow2, 0.35)
      crispGreenLeaf(ctx, m, base, dir, L, L * mix(0.48, 0.4, q) * spread, {
        cup: 0.32, curl: mix(0.18, 0.48, q), ruffle: frill * 0.72, waves: 2.6, quilt: 0.92, spoon: true,
        ribScale: 1.25, ribCol: stalkC, bladeTone: -0.04 + (i % 3) * 0.05, ribGlow: 0.75, edgeGlow: 0.28,
        flex: 0.16 * (1 - q * 0.3), ph: (a / TAU) % 1, seed: a + i,
      })
    }
  } else {
    // Classic cupped rosette lettuce head or porcelain-stalked bok choy vase (+ baby side heads).
    const isBok = plan === 'bokchoy'
    const buildHead = (center, scale, count, seed) => {
      // Solid grounded heart core (part=0) so every cupped leaf attaches directly to it without slipping.
      stalk(ctx, m, [[center[0], center[1], center[2]], [center[0], center[1] + H * 0.14 * scale, center[2]]], H * 0.095 * scale, H * 0.05 * scale, {
        f0: 0, f1: 0, sides: 8, flare: 0.3, color: () => mixc([0.92, 0.96, 0.86], pal.rim, 0.4), glow: 0.3,
      })
      for (let i = 0; i < count; i++) {
        const q = (i + 0.5) / count, a = seed + i * GOLDEN
        const tilt = isBok ? mix(0.1, 0.66, q ** 1.1) : mix(0.14, 1.06, q ** 0.95)
        const dir = outDir(a, tilt)
        const L = H * (isBok ? mix(0.52, 0.88, Math.sin(q * Math.PI * 0.7 + 0.3)) : mix(0.36, 0.74, q ** 0.68)) * scale * spread
        const rOff = H * 0.055 * scale * q, yOff = H * mix(0.1, 0.04, q) * scale
        const base = [center[0] + Math.cos(a) * rOff, center[1] + yOff, center[2] + Math.sin(a) * rOff]
        crispGreenLeaf(ctx, m, base, dir, L, L * (isBok ? mix(0.46, 0.54, q) : mix(0.76, 0.92, q)), {
          cup: isBok ? mix(0.72, 0.42, q) : mix(0.92, 0.38, q),
          // Inner heart leaves curve snugly inward (-curl); outer ruffled leaves open gracefully outward (+curl)!
          curl: isBok ? mix(-0.26, 0.3, q) : mix(-0.56, 0.42, q),
          ruffle: isBok ? frill * 0.48 : frill * mix(0.42, 1.15, q),
          waves: isBok ? 2.2 : 3.2, quilt: 0.58, spoon: isBok,
          ribScale: isBok ? 1.4 : 0.92,
          ribCol: isBok ? mixc([0.97, 0.99, 0.95], pal.rim, 0.22) : null,
          bladeTone: mix(0.22, -0.08, q), ribGlow: isBok ? 0.65 : 0.45, edgeGlow: isBok ? 0.25 : 0.45,
          flex: mix(0.05, 0.14, q), ph: (a / TAU) % 1, seed: a + i,
        })
      }
    }
    buildHead([0, 0, 0], 1, nL, a0)
    if (isBok) {
      for (let k = 0; k < 2; k++) {
        const a = a0 + k * 2.8 + 0.9, d = H * 0.36 * spread, p = [Math.cos(a) * d, 0, Math.sin(a) * d]
        stalk(ctx, m, [[0, H * 0.02, 0], [p[0], H * 0.02, p[2]]], H * 0.02, H * 0.015, { f0: 0, f1: 0, sides: 5, sealBase: false })
        buildHead(p, 0.54, 12, a + 1.4)
        groundRoots(ctx, m, foot(H * 0.06, p), { label: 'bk' + k, share: 0.3 })
      }
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 14. SPEARPLUMES (asparagus-shoots) — scaly triangular-bracted fleshy spears
//     with imbricated tip cones & airy misty feathery cladode fern plumes
// ---------------------------------------------------------------------------

/** One crisp triangular pointed asparagus bract-scale hugging a spear shaft or tip cone. */
function spearScale(ctx, m, base, upDir, outDirV, L, W, { glow = 0.35, tipTint = 0, ph = 0 } = {}) {
  const { pal, lit } = ctx, side = norm(cross(upDir, outDirV))
  const f = safeFrame(base, upDir, side)
  m.f = f; m.k = 1
  surface(m, 3, 4, (u, v) => {
    const x = (u - 0.5) * 2, w = W * 0.5 * (1 - v ** 1.15)
    const flare = v * v * L * 0.22 + (1 - Math.abs(x)) * W * 0.08 * (1 - v)
    return [x * w, v * L, flare]
  }, {
    thin: true,
    paint: (u, v) => {
      const tip = smooth(0.6, 1, v), edge = Math.abs(u - 0.5) * 2
      const baseC = mixc(pal.stemAt(0.28 + v * 0.4), pal.discAt(0.45 + tip * 0.4), 0.3 + tipTint * 0.45)
      const c = mixc(baseC, pal.tip, tip * 0.65)
      m.flex(0).skin(0.48, 0.72, 0.14).ink(c, 0.62 + 0.38 * v)
        .glow(tip > 0.4 ? pal.glow2 : pal.glow, clamp(tip * glow + smooth(0.75, 1, edge) * glow * 0.4) * lit)
    },
  })
}

/** One airy feathery asparagus-fern plume branchlet studded with glowing needle-tufts & dew-berries. */
function fernPlumeBranch(ctx, m, base, dir, L, flex, ph, seed = 0) {
  const { rng, pal, lit } = ctx
  const pts = growCurve(rng, base, dir, L, { goal: norm(add(level(dir), [0, -0.35, 0])), pull: 1.05, wander: 0.22, steps: ctx.k(8, 4), floor: ctx.height * 0.08 }).pts
  m.at().bind(flex, ph)
  holdPivot(m, base, dir, () => {
    tube(m, pts, {
      keepRoot: true, sides: 4, cap: 'point',
      radius: t => L * 0.022 * (1 - t * 0.72),
      paint: t => m.flex(L * 0.24, t, ph).skin(0.55, 0.6).ink(pal.leafAt(0.32 + t * 0.45)).glow(pal.glow, t * 0.25 * lit),
    })
    // Whorls of fine delicate feathery cladode needles fanning along the branchlet!
    const nW = ctx.count(8)
    for (let i = 0; i < nW; i++) {
      const t = mix(0.16, 0.96, i / Math.max(1, nW - 1)), s0 = atPath(pts, t)
      const f = safeFrame(s0.p, s0.d), nN = 5
      for (let k = 0; k < nN; k++) {
        const a = seed + i * 1.4 + k / nN * TAU
        const nd = norm(add(mul(f.y, 0.45), add(mul(f.x, Math.cos(a) * 0.88), mul(f.z, Math.sin(a) * 0.88))))
        const nL = L * mix(0.28, 0.14, t)
        turned(m, s0.p, nd, nL * 0.055, [[1, 0], [0.55, 7], [0, 18]], {
          sides: 3,
          paint: v => m.flex(L * 0.28, t + v * 0.15, ph).skin(0.75, 0.65).ink(pal.leafAt(0.4 + v * 0.45))
            .glow(v > 0.65 ? pal.glow2 : pal.glow, (0.15 + v * 0.55) * lit),
        })
      }
      // Tiny glowing red/amber asparagus dew-berry tucked at a few nodes.
      if (i === 3 || i === 6) {
        const bR = L * 0.048, bp = add(s0.p, [0, -bR * 0.8, 0])
        m.f = safeFrame(bp, UP); m.k = 1
        closedBlob(m, 6, 4, (aa, bb, dx, dy, dz) => [dx * bR, dy * bR, dz * bR], {
          paint: (uu, vv) => m.flex(L * 0.24, t, ph).skin(0.75, 0.96, 0.22).ink(pal.discAt(0.75)).glow(pal.glow2, (0.45 + 0.55 * vv) * lit),
        })
        m.at()
      }
    }
  }, 1)
}

/** One complete asparagus spear: stout fleshy shoot, staggered triangular bract-scales, scaly tip cone or fern plumes! */
function asparagusSpear(ctx, m, base, dir, L, r0, { ferned = false, spiral = false, scaleBoost = 1, ph = 0, seed = 0 } = {}) {
  const { rng, pal, lit, height: H } = ctx
  const sp = growCurve(rng, base, dir, L, {
    goal: spiral ? norm(add(UP, [Math.cos(seed + 1.5) * 0.28, 0, Math.sin(seed + 1.5) * 0.28])) : UP,
    pull: ferned ? 1.15 : 1.45, wander: spiral ? 0.34 : 0.12, steps: ctx.k(14, 7), floor: 0,
  })
  const f1 = clamp(L / H * (ferned ? 0.52 : 0.32), 0.08, 0.55)
  const st = stalk(ctx, m, sp.pts, r0, r0 * (ferned ? 0.14 : 0.68), {
    f0: 0, f1, ph, sides: 8, flare: 0.3, soft: 0.45, gloss: 0.72, pearl: 0.1, cap: ferned ? 'point' : 'round',
    color: t => mixc(pal.leafAt(clamp(0.18 + t * 0.45)), pal.discAt(0.45 + t * 0.35), smooth(0.65, 1, t) * 0.45),
    glow: t => smooth(0.65, 1, t) * 0.35,
  })

  // Staggered triangular bract-scales hugging the spear shaft.
  const nShaft = Math.max(4, Math.round(L / H * 9))
  for (let i = 0; i < nShaft; i++) {
    const t = mix(0.16, ferned ? 0.56 : 0.78, i / Math.max(1, nShaft - 1)), q = st.at(t), a = seed + i * GOLDEN
    const out = norm(add(mul(q.x, Math.cos(a)), mul(q.z, Math.sin(a))))
    const pOn = mad(q.o, out, q.r * 0.85)
    m.at().bind(q.flex, ph)
    holdPivot(m, q.o, q.y, () => {
      spearScale(ctx, m, pOn, q.y, out, q.r * 3.1 * scaleBoost, q.r * 2.2 * scaleBoost, { glow: 0.45, tipTint: t, ph })
      m.at()
    }, 1)
  }

  if (ferned) {
    // Airy billowing cloud of gracefully arching asparagus-fern plumes bursting from the upper mature spear!
    const nTiers = clamp(ctx.count(10), 6, 13)
    for (let i = 0; i < nTiers; i++) {
      const t = mix(0.42, 0.96, i / Math.max(1, nTiers - 1)), q = st.at(t), a = seed + i * GOLDEN
      const out = norm(add(mul(q.x, Math.cos(a)), mul(q.z, Math.sin(a))))
      const bDir = norm(add(mul(out, 0.78), mul(q.y, mix(0.75, 0.42, t))))
      const bL = H * mix(0.38, 0.14, (t - 0.4) / 0.6) * rng.range(0.85, 1.15)
      fernPlumeBranch(ctx, m, q.o, bDir, bL, q.flex, ph, a + i)
    }
    // Fine terminal plume whisk at the tapered tip.
    fernPlumeBranch(ctx, m, st.top, norm(add(st.dir, [Math.cos(seed) * 0.25, 0.6, Math.sin(seed) * 0.25])), H * 0.15, f1, ph, seed + 4)
  } else {
    // Tightly imbricated pinecone-like asparagus spear-tip bud cone!
    const tipF = safeFrame(st.top, st.dir), rTip = r0 * 0.72, coneH = r0 * 5.2 * scaleBoost
    m.at().bind(f1, ph)
    holdPivot(m, st.top, st.dir, () => {
      // Inner pointed bud core so there are zero gaps between scales.
      m.f = tipF; m.k = 1
      turned(m, [0, -rTip * 0.3, 0], UP, rTip, [[0.92, 0], [1.02, 1.2], [0.75, 2.8], [0.35, 4.2], [0, 5.1]], {
        sides: 7,
        paint: v => m.flex(0).skin(0.55, 0.78).ink(mixc(pal.discAt(0.45 + v * 0.45), pal.tip, v * 0.45)).glow(pal.glow2, (0.2 + 0.65 * v) * lit),
      })
      // 16 overlapping crisp triangular bud scales spiralling tightly up to the spear point!
      const nBud = ctx.count(16)
      for (let i = 0; i < nBud; i++) {
        const q = i / Math.max(1, nBud - 1), a = seed + i * GOLDEN
        const out = norm(add(mul(tipF.x, Math.cos(a)), mul(tipF.z, Math.sin(a))))
        const r = rTip * mix(0.95, 0.22, q ** 1.1), y = mix(-rTip * 0.2, coneH * 0.78, q)
        const sb = add(mad(st.top, st.dir, y), mul(out, r * 0.92))
        const scDir = norm(add(mul(st.dir, 0.92), mul(out, 0.28 * (1 - q * 0.6))))
        spearScale(ctx, m, sb, scDir, out, coneH * mix(0.44, 0.22, q), rTip * mix(1.45, 0.68, q), { glow: 0.72, tipTint: 0.5 + q * 0.5, ph })
      }
      m.at()
    }, 1)
  }
}

export function buildSpearplume(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ spears: 3, ferned: 2.8, drift: 2.3, spiral: 2.2 }))
  const a0 = rng.range(0, TAU), spread = mix(0.55, 1.05, g.spread ?? 0.6)
  const rBase = clamp(H * (g.girth ?? 0.026), H * 0.016, H * 0.042)
  const nSpears = clamp(Math.round(g.arms ?? 10), 6, 15)

  groundRoots(ctx, m, foot(H * 0.08), { share: 0.45 })
  // Low mossy rhizome crown cushion uniting all emerging spears.
  rockMound(ctx, m, [0, 0, 0], H * 0.24 * spread, H * 0.045, H * 0.23 * spread, { seed: a0, dark: 0.42 })

  for (let i = 0; i < nSpears; i++) {
    const a = a0 + i * GOLDEN, q = Math.sqrt((i + 0.2) / nSpears)
    const d = H * mix(0.02, 0.19, q) * spread
    const base = [Math.cos(a) * d, 0, Math.sin(a) * d]
    const isFern = (plan === 'ferned' && i < 3) || (plan === 'spears' && i === 0) || (plan === 'spiral' && i === 0)
    const L = H * (isFern ? rng.range(0.84, 1.02) : mix(0.84, 0.26, q ** 0.9) * rng.range(0.85, 1.12))
    const lean = plan === 'drift'
      ? norm([Math.cos(a0) * 0.48 + Math.cos(a) * 0.18, 1, Math.sin(a0) * 0.48 + Math.sin(a) * 0.18])
      : norm([Math.cos(a) * (0.08 + q * 0.32 * spread), 1, Math.sin(a) * (0.08 + q * 0.32 * spread)])
    asparagusSpear(ctx.fork('sp' + i), m, base, lean, L, rBase * mix(1.12, 0.68, q), {
      ferned: isFern, spiral: plan === 'spiral', scaleBoost: plan === 'spiral' ? 1.32 : 1,
      ph: (a / TAU) % 1, seed: a + i * 1.7,
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 15. EMBERPODS (chillies-peppers) — forking pepper bush, starry blossoms &
//     lacquered high-gloss curved horns, pleated habaneros, blocky bells, upright flames
// ---------------------------------------------------------------------------

/** One lacquered high-gloss chilli/pepper pod with curved stem, toothed calyx cup & inner ember glow. */
function pepperPod(ctx, m, base, dir, L, R, { kind = 'cayenne', ripe = 1, flex = 0.2, ph = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx, f = safeFrame(base, dir, [Math.cos(seed), 0, Math.sin(seed)]) // +y points from calyx toward pod tip
  const nu = ctx.k(14, 8), nv = ctx.k(12, 6)
  // Color shifts along a fiery ripening gradient (pale jade -> gold -> fiery crimson/ember).
  const podCol = t => {
    const hot = mixc(pal.discAt(clamp(0.48 + t * 0.45)), pal.tip, t * 0.32)
    return mixc(pal.leafAt(0.45 + t * 0.25), hot, clamp(ripe))
  }

  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    // Slender curved pedicel stalk into the calyx shoulder.
    const capP = mad(base, f.y, L * 0.18)
    tube(m, [base, add(lerp(base, capP, 0.5), mul(f.x, R * 0.35)), capP], {
      keepRoot: true, sides: 5, cap: 'round', radius: t => R * mix(0.16, 0.34, t),
      paint: t => m.flex(0).skin(0.4, 0.65).ink(pal.stemAt(0.28 + t * 0.3)).glow(),
    })
    // Crisp fleshy toothed green pepper calyx hugging the pod crown.
    calyxCup(ctx, m, safeFrame(mad(capP, f.y, -L * 0.02), f.y, f.x), R * (kind === 'bell' ? 0.68 : 0.92), {
      n: 5, L: 0.85, width: 0.36, flare: 0.88, dark: 0.84, glow: 0.15, phase: ph, keepPivot: true,
    })

    // Sculpted lacquered glossy pepper body (closed monotonic surface => 100% outward normals!).
    const bodyF = safeFrame(capP, f.y, f.x)
    m.f = bodyF; m.k = 1
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), t = (1 - Math.cos(b)) * 0.5
      let rx, rz, y = t * L * 0.88, bend = 0
      if (kind === 'bell') {
        // Blocky 4-lobed glossy bell pepper with broad dimpled shoulders & recessed 4-knobbed base.
        const lobes = 1 + 0.16 * Math.cos(a * 4 + seed) * Math.sin(b) ** 0.7
        const prof = Math.sin(Math.PI * clamp(t ** 0.72)) ** 0.42 * (1.06 - 0.16 * t)
        rx = R * prof * lobes; rz = rx
        y = t * L * 0.85 - 0.08 * L * Math.cos(a * 4 + seed) * smooth(0.75, 1, t) * sb
      } else if (kind === 'lantern') {
        // Wrinkled pleated lantern/habanero pepper with deep vertical flutes & tucked-in tip!
        const pleat = 1 + 0.24 * Math.cos(a * 5 + seed) * sb + 0.07 * Math.sin(t * 14) * sb
        const prof = Math.sin(Math.PI * clamp(t ** 0.68)) ** 0.55 * (1.14 - 0.38 * t)
        rx = R * prof * pleat; rz = rx
      } else {
        // Curved tapering fiery cayenne / bird's-eye horn chilli!
        const prof = Math.sin(Math.PI * clamp(t ** 0.56)) ** 0.65 * (1.18 - 0.82 * t)
        const crinkle = 1 + 0.07 * Math.cos(a * 3 + t * 8 + seed) * sb
        rx = R * prof * crinkle; rz = rx * 0.94
        bend = (kind === 'upright' ? 0.14 : 0.42) * L * t * t
      }
      return [Math.cos(a) * rx + bend, y, Math.sin(a) * rz]
    }, {
      loop: true,
      paint: (u, v) => {
        const a = u * TAU, b = v * Math.PI, t = (1 - Math.cos(b)) * 0.5
        const lobeGlow = kind === 'lantern' || kind === 'bell' ? (Math.cos(a * (kind === 'bell' ? 4 : 5) + seed) * 0.5 + 0.5) * 0.35 : 0
        const ember = (0.28 + 0.62 * smooth(0.25, 0.95, t) + lobeGlow) * clamp(ripe)
        m.flex(L * 0.1, t, ph).skin(0.68, 0.98, 0.22).ink(podCol(t), 0.72 + 0.28 * Math.sin(b))
          .glow(t > 0.55 ? pal.glow2 : pal.glow, clamp(ember * 0.78) * lit)
      },
    })
    m.at()
  }, 1)
}

export function buildEmberpod(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cayenne: 3.2, lantern: 2.6, bell: 2.4, upright: 2.5 }))
  const a0 = rng.range(0, TAU), spread = mix(0.62, 1.12, g.spread ?? 0.68)
  const r0 = clamp(H * (g.girth ?? 0.032), H * 0.02, H * 0.05), pSize = clamp(g.tipSize ?? 1, 0.8, 1.32)

  // Dichotomous Y-forking woody-green pepper bush skeleton (part=0 via growTree + woodLimbs).
  const sk = growTree(rng, g, [{
    p: [0, 0, 0], dir: norm([Math.cos(a0) * 0.06, 1, Math.sin(a0) * 0.06]),
    L: H * 0.28, r0, tiers: 3,
  }], {
    kids: plan === 'bell' ? 2 : 3, kidScale: 0.72, rDecay: 0.66, spread: spread * 0.85,
    wander: 0.24, rise: lvl => 0.26 - lvl * 0.07, flare: 0.48, steps: 7,
  })
  groundRoots(ctx, m, sk, { share: 0.55 })
  woodLimbs(ctx, m, sk, { sides0: 8, sides1: 6, gloss: 0.52 })

  // Glossy ovate pointed pepper leaves along upper branches (face-up via leafFrame).
  const upperLimbs = sk.limbs.filter(l => l.depth >= 1)
  for (let li = 0; li < upperLimbs.length; li++) {
    const limb = upperLimbs[li], nodes = limb.nodes
    const nL = ctx.count(limb.depth >= 2 ? 5 : 4)
    for (let k = 0; k < nL; k++) {
      const nd = nodes[Math.min(nodes.length - 1, Math.max(1, Math.round(mix(0.28, 0.96, k / Math.max(1, nL - 1)) * (nodes.length - 1))))]
      const la = a0 + li * 2.1 + k * GOLDEN
      const lDir = norm([Math.cos(la) * 0.9, 0.3 + (k % 2) * 0.22, Math.sin(la) * 0.9])
      const L = H * rng.range(0.12, 0.185)
      m.at().bind(nd.flex, nd.phase)
      holdPivot(m, nd.p, lDir, () => leafBlade(ctx, m, leafFrame(nd.p, lDir), L, L * 0.54, {
        shape: 'ovate', cup: 0.2, curl: 0.28, gloss: 0.86, soft: 0.55, veinGlow: 0.2, flex: 0.14, phase: nd.phase, nu: 4, nv: 6, keepPivot: true,
      }), 1)
    }
  }

  // Fiery lacquered chillies/peppers hanging from branch forks & tips (or pointing skyward in `upright`!).
  const mounts = []
  for (const limb of sk.limbs) {
    if (limb.depth < 1) continue
    const end = limb.nodes[limb.nodes.length - 1]
    if (end.p[1] > H * 0.22) mounts.push(end)
    if (limb.depth === 2 && limb.nodes.length > 3) {
      const mid = limb.nodes[Math.floor(limb.nodes.length * 0.55)]
      if (mid.p[1] > H * 0.26) mounts.push(mid)
    }
  }
  const nPods = Math.min(mounts.length, plan === 'bell' ? 9 : plan === 'upright' ? 20 : 16)
  for (let i = 0; i < mounts.length; i++) {
    const nd = mounts[i], outA = Math.atan2(nd.p[2], nd.p[0]) + rng.range(-0.3, 0.3)
    if (i < nPods) {
      const isUp = plan === 'upright'
      const pL = H * (plan === 'cayenne' ? rng.range(0.22, 0.3) : plan === 'bell' ? rng.range(0.14, 0.18) : plan === 'lantern' ? rng.range(0.12, 0.17) : rng.range(0.12, 0.17)) * pSize
      const pR = pL * (plan === 'bell' ? 0.52 : plan === 'lantern' ? 0.46 : 0.19)
      if (!isUp && nd.p[1] < pL + H * 0.05) continue
      const podDir = isUp
        ? norm([Math.cos(outA) * 0.32, 1, Math.sin(outA) * 0.32])
        : norm([Math.cos(outA) * 0.22, -1, Math.sin(outA) * 0.22])
      const ripe = i % 5 === 0 ? rng.range(0.25, 0.6) : rng.range(0.78, 1)
      pepperPod(ctx.fork('pp' + i), m, nd.p, podDir, pL, pR, { kind: plan, ripe, flex: nd.flex, ph: nd.phase, seed: outA + i })
    } else if (i < nPods + 6) {
      // Nodding starry 5-petal white pepper blossom.
      const fDir = norm([Math.cos(outA) * 0.65, -0.45, Math.sin(outA) * 0.65])
      m.at().bind(nd.flex, nd.phase)
      holdPivot(m, nd.p, fDir, () => starFlower(ctx, m, safeFrame(nd.p, fDir), H * 0.052, { petals: 5, pale: 0.9, glowCore: 0.9, keepPivot: true, phase: nd.phase }), 1)
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 16. KNUCKLEFLAMES (gingers-turmeric) — knobby golden ringed rhizome hands,
//     two-ranked leafy ginger canes & waxy honeycomb torch-ginger flower cones
// ---------------------------------------------------------------------------

/** One waxy beehive/torch-ginger flower cone made of overlapping glossy cup bracts + peeking florets! */
function gingerTorchCone(ctx, m, base, axis, L, R, { torch = false, coma = false, flex = 0.2, ph = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx, f = safeFrame(base, axis)
  const nBracts = ctx.count(torch ? 38 : 34)

  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    // Solid glowing honeycomb inner axis so bracts never show hollow seams.
    m.f = f; m.k = 1
    turned(m, [0, -L * 0.04, 0], UP, R * 0.44, [[0.5, 0], [0.95, 0.35], [1, 1.3], [0.7, 2.3], [0, 2.7]], {
      sides: 8,
      paint: v => m.flex(0).skin(0.65, 0.85).ink(pal.throat).glow(pal.glow2, (0.35 + 0.55 * v) * lit),
    })

    // Torch-ginger flared waxy basal collar skirt!
    if (torch) {
      const nSk = 11
      for (let i = 0; i < nSk; i++) {
        const a = seed + i / nSk * TAU, rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
        const bDir = norm(add(mul(rad, 0.82), mul(f.y, 0.58)))
        const bf = safeFrame(add(base, mul(rad, R * 0.2)), bDir, cross(bDir, rad))
        m.f = bf; m.k = 1
        surface(m, 4, 6, (u, v) => {
          const x = (u - 0.5) * 2, w = R * 0.46 * Math.sin(Math.PI * clamp(0.1 + v * 0.9)) ** 0.65
          return [x * w, v * L * 0.78, x * x * w * 0.35 - v * v * L * 0.14]
        }, {
          thin: true,
          paint: (u, v) => {
            const edge = smooth(0.75, 1, Math.abs(u - 0.5) * 2)
            const c = mixc(pal.discAt(0.45 + v * 0.45), pal.rim, edge * 0.65)
            m.flex(0).skin(0.65, 0.92, 0.16).ink(c, 0.7 + 0.3 * v).glow(edge > 0.4 ? pal.glow2 : pal.glow, (edge * 0.75 + v * 0.25) * lit)
          },
        })
      }
    }

    // Tightly overlapping Fibonacci spiral of waxy glossy cup-bracts climbing the honeycomb cone!
    for (let i = 0; i < nBracts; i++) {
      const q = (i + 0.5) / nBracts, a = seed + i * GOLDEN
      const rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
      const env = Math.sin(Math.PI * clamp(0.12 + q * 0.82)) ** 0.65 * (coma ? 0.85 + 0.3 * q : 1.05 - 0.3 * q)
      const brL = L * mix(0.32, coma ? 0.38 : 0.2, q), brW = R * mix(0.72, 0.48, q) * (0.85 + 0.25 * env)
      const tilt = coma && q > 0.65 ? mix(0.65, 0.25, (q - 0.65) / 0.35) : mix(0.82, 0.26, q)
      const bDir = norm(add(mul(f.y, Math.cos(tilt)), mul(rad, Math.sin(tilt))))
      const bBase = add(mad(base, f.y, q * L * 0.84), mul(rad, R * 0.32 * env))
      const bf = safeFrame(bBase, bDir, cross(bDir, rad))
      m.f = bf; m.k = 1
      surface(m, 4, 5, (u, v) => {
        const x = (u - 0.5) * 2, w = brW * 0.5 * Math.sin(Math.PI * clamp(0.12 + v * 0.88)) ** 0.55
        const cup = -x * x * w * 0.42 + Math.sin(v * Math.PI) * brW * 0.14
        return [x * w, v * brL, cup]
      }, {
        thin: true,
        paint: (u, v) => {
          const edge = smooth(0.72, 1, Math.abs(u - 0.5) * 2), tip = smooth(0.68, 1, v)
          const isComa = coma && q > 0.62
          const col = isComa
            ? mixc(pal.discAt(0.68 + v * 0.3), pal.rim, 0.4 + tip * 0.35)
            : mixc(pal.backAt(clamp(0.28 + q * 0.45)), pal.discAt(0.55 + v * 0.4), 0.4 + v * 0.45)
          m.flex(0).skin(0.68, 0.94, 0.18).ink(mixc(col, pal.tip, edge * 0.45), 0.65 + 0.35 * v)
            .glow(tip > 0.4 || isComa ? pal.glow2 : pal.glow, clamp((tip * 0.65 + edge * 0.45 + (isComa ? 0.25 : 0)) * (0.4 + 0.6 * q)) * lit)
        },
      })
      // Delicate glowing orchid-like ginger floret peeking from select waxy bract pockets!
      if (i % 6 === 2 && q > 0.25 && q < 0.78) {
        const fPos = mad(bBase, bDir, brL * 0.62), fDir = norm(add(mul(rad, 0.88), mul(f.y, 0.45)))
        starFlower(ctx, m, safeFrame(fPos, fDir), R * 0.28, { petals: 3, cup: 0.35, wide: 0.52, glowCore: 1, pale: 0.55, petalCol: pal.tip, keepPivot: true, phase: ph })
      }
    }
    m.at()
  }, 1)
}

/** One knobby ringed aromatic ginger/turmeric rhizome hand sprawling at/below the soil line (part=0). */
function gingerRhizomeHand(ctx, m, center, a0, R, deep) {
  const { rng, pal, lit } = ctx
  const nFingers = rng.int(4, 6)
  for (let i = 0; i < nFingers; i++) {
    const a = a0 + i / nFingers * TAU + rng.range(-0.28, 0.28)
    const L = R * rng.range(0.95, 1.55), subY = i % 2 === 0 ? R * 0.08 : -R * 0.35 * deep
    const end = [center[0] + Math.cos(a) * L, center[1] + subY, center[2] + Math.sin(a) * L]
    const mid = add(lerp(center, end, 0.5), [Math.cos(a + 1.2) * R * 0.22, R * 0.08, Math.sin(a + 1.2) * R * 0.22])
    const pts = cleanPath(curve([center, mid, end], ctx.k(10, 5)))
    stalk(ctx, m, pts, R * 0.28, R * 0.15, {
      f0: 0, f1: 0, sides: 8, flare: 0.15, soft: 0.35, gloss: 0.55,
      swell: t => 0.88 + 0.22 * Math.sin(t * Math.PI * 3.5) ** 2,
      color: t => {
        const ring = Math.abs(Math.sin(t * Math.PI * 5.5)) ** 10
        const baseC = mixc(pal.backAt(0.32 + t * 0.35), [0.85, 0.58, 0.18], 0.35)
        return mixc(mixc(baseC, pal.rim, ring * 0.55), pal.tip, smooth(0.84, 1, t) * 0.55)
      },
      glow: t => smooth(0.82, 1, t) * 0.42 + Math.abs(Math.sin(t * Math.PI * 5.5)) ** 12 * 0.38,
      sealBase: false,
    })
    // Stubby side knuckle thumb branching off the main rhizome finger!
    const thumbA = a + (i % 2 ? 0.95 : -0.95), mPt = atPath(pts, 0.5).p
    const tEnd = add(mPt, [Math.cos(thumbA) * L * 0.45, -R * 0.18 * deep, Math.sin(thumbA) * L * 0.45])
    stalk(ctx, m, [mPt, tEnd], R * 0.22, R * 0.13, {
      f0: 0, f1: 0, sides: 7, flare: 0.1, soft: 0.35, gloss: 0.55,
      color: t => mixc(pal.backAt(0.4), pal.tip, smooth(0.75, 1, t) * 0.6),
      glow: t => smooth(0.78, 1, t) * 0.42, sealBase: false,
    })
  }
}

export function buildKnuckleflame(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ torch: 3.2, turmeric: 2.6, rhizome: 2.5, cascade: 2.3 }))
  const a0 = rng.range(0, TAU), spread = mix(0.6, 1.1, g.spread ?? 0.65), deep = clamp(g.deep ?? 0.55, 0.3, 0.85)

  // 1. Knobby golden ringed rhizome hand anchored half-emergent at the ground line.
  const rhR = H * (plan === 'rhizome' ? 0.24 : 0.16)
  gingerRhizomeHand(ctx, m, [0, 0, 0], a0, rhR, deep)
  groundRoots(ctx, m, foot(H * 0.14))

  // 2. Tall two-ranked (distichous) or spiral reed-like leafy ginger pseudostems.
  const nCanes = plan === 'turmeric' ? 1 : rng.int(3, 5)
  for (let i = 0; i < nCanes; i++) {
    const a = a0 + i / Math.max(1, nCanes) * TAU + rng.range(-0.25, 0.25), ph = (a / TAU) % 1
    const base = plan === 'turmeric' ? [0, 0, 0] : [Math.cos(a) * rhR * 0.55, 0, Math.sin(a) * rhR * 0.55]
    const cH = H * (plan === 'turmeric' ? 0.52 : rng.range(0.72, 0.98))
    const dir = norm([Math.cos(a) * (plan === 'cascade' ? 0.45 : 0.22) * spread, 1, Math.sin(a) * (plan === 'cascade' ? 0.45 : 0.22) * spread])
    const sp = growCurve(rng, base, dir, cH, {
      goal: plan === 'cascade' ? norm([Math.cos(a) * 0.65, 0.72, Math.sin(a) * 0.65]) : UP,
      pull: 0.9, wander: 0.14, steps: ctx.k(11, 6), floor: 0,
    })
    const f1 = clamp(cH / H * 0.42, 0.12, 0.45)
    const st = stalk(ctx, m, sp.pts, H * 0.022, H * 0.011, { f0: 0, f1, ph, sides: 7, flare: 0.45, gloss: 0.65, glow: 0.15 })

    // Signature ginger two-ranked opposite lance blades (or spiral Costus steps in `cascade`!).
    const nL = plan === 'turmeric' ? 8 : 7
    const planeX = [-Math.sin(a + 0.5), 0, Math.cos(a + 0.5)]
    for (let k = 0; k < nL; k++) {
      const t = mix(plan === 'turmeric' ? 0.18 : 0.26, 0.95, k / Math.max(1, nL - 1)), q = st.at(t)
      const la = plan === 'cascade' || plan === 'turmeric' ? a + k * GOLDEN : null
      const out = la !== null ? norm([Math.cos(la), 0, Math.sin(la)]) : mul(planeX, k % 2 ? 1 : -1)
      const lDir = norm(add(mul(out, 0.86), [0, plan === 'turmeric' ? 0.68 : 0.42, 0]))
      const L = H * (plan === 'turmeric' ? mix(0.56, 0.36, t) : mix(0.42, 0.24, t)) * spread
      m.at().bind(q.flex, ph)
      holdPivot(m, q.o, lDir, () => leafBlade(ctx, m, leafFrame(q.o, lDir), L, L * (plan === 'turmeric' ? 0.38 : 0.28), {
        shape: 'lance', cup: 0.34, curl: 0.52, quilt: 0.25, gloss: 0.78, soft: 0.55,
        veinGlow: 0.24, flex: 0.14, phase: ph, nu: 5, nv: 9, keepPivot: true,
      }), 1)
    }
    if (plan === 'turmeric' || (plan === 'cascade' && i < 2)) {
      gingerTorchCone(ctx.fork('gc' + i), m, st.top, steer(st.dir, UP, 0.6), H * (plan === 'turmeric' ? 0.38 : 0.22), H * (plan === 'turmeric' ? 0.115 : 0.08), {
        torch: false, coma: plan === 'turmeric', flex: f1, ph, seed: a + i,
      })
    }
  }

  // 3. Separate leafless flowering scapes hoisting dramatic glowing waxy Torch/Beehive ginger cones!
  const nCones = plan === 'turmeric' ? 2 : plan === 'torch' ? 3 : plan === 'rhizome' ? 3 : 1
  for (let i = 0; i < nCones; i++) {
    const a = a0 + 0.7 + i / Math.max(1, nCones) * TAU + rng.range(-0.2, 0.2), ph = (a / TAU + 0.3) % 1
    const base = [Math.cos(a) * rhR * 0.65, 0, Math.sin(a) * rhR * 0.65]
    const scH = H * (plan === 'torch' ? rng.range(0.55, 0.76) : plan === 'turmeric' ? rng.range(0.34, 0.48) : rng.range(0.24, 0.38))
    const sp = growCurve(rng, base, norm([Math.cos(a) * 0.24, 1, Math.sin(a) * 0.24]), scH, { goal: UP, pull: 1.4, wander: 0.1, steps: ctx.k(9, 5), floor: 0 })
    const f1 = clamp(scH / H * 0.32, 0.08, 0.34)
    const st = stalk(ctx, m, sp.pts, H * 0.02, H * 0.014, { f0: 0, f1, ph, sides: 7, flare: 0.35, gloss: 0.68, glow: 0.22 })
    const cL = H * (plan === 'torch' ? 0.26 : 0.24) * clamp(g.tipSize ?? 1, 0.8, 1.3), cR = cL * (plan === 'torch' ? 0.46 : 0.42)
    gingerTorchCone(ctx.fork('tc' + i), m, st.top, steer(st.dir, UP, 0.7), cL, cR, {
      torch: plan === 'torch', coma: plan === 'turmeric', flex: f1, ph, seed: a + i * 2.1,
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 17. TEADAISIES (chamomile-tea-herbs) — airy feathery chamomile tufts &
//     fragrant herb bushes crowned with high-domed golden-button daisies
// ---------------------------------------------------------------------------

/** One unmistakable chamomile daisy: shingled involucre, HIGH glowing golden honeycomb dome & reflexed white rays! */
function chamomileDaisy(ctx, m, base, axis, R, { open = 1, flex = 0.25, ph = 0, seed = 0 } = {}) {
  const { pal, lit } = ctx, f = safeFrame(base, axis)
  const goldCol = mixc([1.0, 0.78, 0.14], pal.tip, 0.35)
  const rayCol = mixc([0.98, 0.99, 1.0], pal.rim, 0.28)

  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    m.f = f; m.k = R
    // 1. Shingled green involucre cup clasping the base of the daisy head.
    turned(m, [0, -0.18, 0], UP, 0.34, [[0, 0], [0.65, 0.18], [1.05, 0.52], [0.95, 0.78], [0, 0.82]], {
      sides: ctx.sides(8),
      paint: v => m.flex(0).skin(0.45, 0.48).ink(pal.stemAt(0.25 + v * 0.4), 0.6 + 0.4 * v).glow(),
    })

    // 2. THE SIGNATURE HIGH-DOMED GOLDEN CHAMOMILE BUTTON (smooth rounded velvet honeycomb dome!).
    surface(m, ctx.k(16, 8), ctx.k(10, 6), (u, v) => {
      const a = u * TAU, b = v * Math.PI * 0.5 // base ring (b=0) up to smooth golden crest (b=PI/2)
      const bumps = 1 + 0.045 * Math.sin(a * 10 + seed) * Math.sin(b * 6) * Math.cos(b)
      const r = 0.37 * Math.max(0, Math.cos(b)) ** 0.74 * bumps
      const y = 0.06 + 0.52 * Math.max(0, Math.sin(b)) * bumps
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const a = u * TAU, b = v * Math.PI * 0.5
        const pip = Math.sin(a * 10 + seed) * Math.sin(b * 6) * 0.5 + 0.5
        const c = mixc(mixc(goldCol, pal.discAt(0.75), 0.25), pal.tip, pip * 0.42)
        m.flex(0).skin(0.72, 0.75, 0.12).ink(c, 0.72 + 0.28 * v)
          .glow(pal.glow2, (0.48 + 0.52 * (0.45 * v + 0.55 * pip)) * lit)
      },
    })

    // 3. 15 crisp, slightly reflexed luminous white/opalescent ray petals radiating around the high dome!
    if (open > 0.3) {
      const nP = ctx.count(15)
      for (let i = 0; i < nP; i++) {
        const a = seed + i / nP * TAU, ca = Math.cos(a), sa = Math.sin(a)
        const reflex = mix(0.22, 0.38, (i % 3) * 0.5) // classic gently drooping chamomile rays!
        surface(m, 3, ctx.k(6, 3), (u, v) => {
          const s = (u - 0.5) * 2
          const w = 0.165 * Math.sin(Math.PI * clamp(0.08 + v * 0.92)) ** 0.58 * (1 - 0.06 * smooth(0.82, 1, v))
          const r = 0.33 + v * 0.76
          const y = 0.08 + Math.sin(v * Math.PI * 0.65) * 0.06 - reflex * v * v + s * s * 0.025
          return [ca * r - sa * s * w, y, sa * r + ca * s * w]
        }, {
          thin: true,
          paint: (u, v) => {
            const baseGlow = smooth(0.35, 0, v), tip = smooth(0.78, 1, v)
            const c = mixc(rayCol, pal.discAt(0.55), baseGlow * 0.22 + tip * 0.12)
            m.flex(0.14, v, (ph + a / TAU) % 1).skin(0.86, 0.48, 0.1).ink(c, 0.78 + 0.22 * v)
              .glow(baseGlow > 0.2 ? pal.glow2 : pal.glow, clamp(baseGlow * 0.45 + tip * 0.16) * lit)
          },
        })
      }
    }
    m.at()
  }, 1)
}

/** One airy feathery bipinnate chamomile leaf spray mounted at a stem node (face-up via leafFrame). */
function featheryHerbLeaf(ctx, m, base, dir, L, flex, ph) {
  const { pal, lit } = ctx, f = leafFrame(base, dir)
  m.at().bind(flex, ph)
  holdPivot(m, base, f.y, () => {
    const pts = [base, mad(base, f.y, L * 0.5), mad(mad(base, f.y, L), f.z, -L * 0.22)]
    tube(m, pts, {
      keepRoot: true, sides: 3, cap: 'point', radius: t => L * 0.024 * (1 - t * 0.7),
      paint: t => m.flex(L * 0.18, t, ph).skin(0.55, 0.5).ink(pal.leafAt(0.28 + t * 0.42)).glow(pal.glow, t * 0.15 * lit),
    })
    for (let p = 0; p < 5; p++) {
      const t = mix(0.16, 0.9, p / 4), s0 = atPath(pts, t), pinL = L * mix(0.42, 0.2, t)
      for (const sg of [-1, 1]) {
        const pd = norm(add(mul(f.x, sg * 0.84), add(mul(f.y, 0.52), mul(f.z, -0.14))))
        turned(m, s0.p, pd, pinL * 0.075, [[1, 0], [0.55, 6], [0, 13.5]], {
          sides: 3,
          paint: v => m.flex(L * 0.22, t, ph).skin(0.65, 0.5).ink(pal.leafAt(0.34 + v * 0.45)).glow(pal.glow, v * 0.22 * lit),
        })
      }
    }
  }, 1)
}

export function buildTeadaisy(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ meadow: 3.2, spray: 2.6, bush: 2.5, tuft: 2.2 }))
  const a0 = rng.range(0, TAU), spread = mix(0.62, 1.15, g.spread ?? 0.68)
  const dSize = clamp(g.tipSize ?? 1, 0.78, 1.32)

  if (plan === 'tuft') {
    // Alpine herb cushion hugging a garden stone, bristling with glowing golden-button daisies!
    const rock = rockMound(ctx, m, [0, 0, 0], H * 0.34, H * 0.18, H * 0.32, { seed: a0, dark: 0.44 })
    const nD = clamp(Math.round(g.daisies ?? 20), 14, 24)
    for (let i = 0; i < nD; i++) {
      const a = a0 + i * GOLDEN, q = Math.sqrt((i + 0.25) / nD) * 0.86, sp = rock.topAt(a, q), ph = (a / TAU) % 1
      const sL = H * mix(0.46, 0.18, q) * rng.range(0.84, 1.15)
      const dir = norm(add(sp.n, [Math.cos(a) * 0.45 * spread, 1.1, Math.sin(a) * 0.45 * spread]))
      const path = growCurve(rng, mad(sp.p, sp.n, -H * 0.01), dir, sL, { goal: UP, pull: 1.2, wander: 0.2, steps: 7, floor: H * 0.04 })
      const f1 = clamp(sL / H * 0.5, 0.12, 0.48)
      const st = stalk(ctx, m, path.pts, H * 0.009, H * 0.0055, { f0: 0, f1, ph, sides: 5, flare: 0.25, sealBase: false })
      if (i % 2 === 0) featheryHerbLeaf(ctx, m, st.at(0.35).o, norm(add(dir, [Math.cos(a + 1), 0.2, Math.sin(a + 1)])), H * 0.16, f1 * 0.4, ph)
      chamomileDaisy(ctx.fork('td' + i), m, st.top, steer(st.dir, UP, 0.65), H * rng.range(0.068, 0.095) * dSize, { open: i % 6 === 0 ? 0.1 : 1, flex: f1, ph, seed: a + i })
    }
    m.at()
    return
  }

  // Branching herbaceous stems (meadow clump, graceful arching spray, or fragrant opposite-leaf herb bush).
  const isBush = plan === 'bush', isSpray = plan === 'spray'
  groundRoots(ctx, m, foot(H * 0.11))
  const nMain = isSpray ? rng.int(4, 6) : isBush ? rng.int(5, 7) : rng.int(6, 9)
  let daisyCount = 0

  for (let i = 0; i < nMain; i++) {
    const a = isSpray ? a0 + (i / Math.max(1, nMain - 1) - 0.5) * 2.2 : a0 + i / nMain * TAU + rng.range(-0.24, 0.24)
    const ph = (a / TAU + 1) % 1, sH = H * (isSpray ? mix(0.92, 0.56, i / nMain) : rng.range(0.56, 0.92))
    const dir = norm([Math.cos(a) * (isSpray ? 0.42 : 0.36) * spread, 1, Math.sin(a) * (isSpray ? 0.42 : 0.36) * spread])
    const sp = growCurve(rng, [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], dir, sH, {
      goal: isSpray ? norm([Math.cos(a0) * 0.45, 0.88, Math.sin(a0) * 0.45]) : UP,
      pull: 0.95, wander: 0.26, steps: ctx.k(11, 6), floor: H * 0.04,
    })
    const f1 = clamp(sH / H * 0.48, 0.16, 0.52)
    const st = stalk(ctx, m, sp.pts, H * (isBush ? 0.015 : 0.011), H * 0.0055, {
      f0: 0, f1, ph, sides: isBush ? 4 : 5, ribs: isBush ? 4 : 0, flare: 0.35, gloss: 0.5,
    })

    // Foliage along lower/mid stems: opposite quilted aromatic herb leaves (`bush`) or feathery chamomile sprays.
    const nFol = isBush ? 5 : 4
    for (let k = 0; k < nFol; k++) {
      const t = mix(0.2, 0.78, k / Math.max(1, nFol - 1)), q = st.at(t)
      if (isBush) {
        for (const sg of [-1, 1]) {
          const la = a + (k % 2 ? 0 : Math.PI * 0.5) + (sg > 0 ? 0 : Math.PI)
          const ld = norm([Math.cos(la) * 0.88, 0.42, Math.sin(la) * 0.88]), L = H * mix(0.15, 0.085, t)
          m.at().bind(q.flex, ph)
          holdPivot(m, q.o, ld, () => leafBlade(ctx, m, leafFrame(q.o, ld), L, L * 0.64, {
            shape: 'ovate', serr: 0.18, teeth: 7, quilt: 0.55, cup: 0.22, curl: 0.26, gloss: 0.68, soft: 0.6, veinGlow: 0.28, flex: 0.14, phase: ph, nu: 4, nv: 6, keepPivot: true,
          }), 1)
        }
      } else {
        const la = a + (k % 2 ? 1.15 : -1.15)
        featheryHerbLeaf(ctx, m, q.o, norm([Math.cos(la) * 0.85, 0.42, Math.sin(la) * 0.85]), H * mix(0.24, 0.14, t), q.flex, ph)
      }
    }

    // Main terminal chamomile daisy!
    chamomileDaisy(ctx.fork('dm' + i), m, st.top, steer(st.dir, UP, 0.65), H * rng.range(0.085, 0.115) * dSize, { open: 1, flex: f1, ph, seed: a + i })
    daisyCount++

    // 2-3 slender flowering side pedicels forking off the upper stem to form a lively airy daisy cloud!
    const nSub = isSpray ? 3 : 2
    for (let k = 0; k < nSub; k++) {
      if (daisyCount >= 26) break
      const t = mix(0.45, 0.82, k / Math.max(1, nSub - 1)), q = st.at(t)
      const ba = a + (k % 2 ? 0.95 : -0.95) + rng.range(-0.25, 0.25)
      const bL = H * rng.range(0.18, 0.34), bDir = norm([Math.cos(ba) * 0.62 * spread, 0.92, Math.sin(ba) * 0.62 * spread])
      const bp = growCurve(rng, q.o, bDir, bL, { goal: UP, pull: 1.15, wander: 0.18, steps: 6, floor: H * 0.12 })
      const bf1 = clamp(q.flex + bL / H * 0.35, 0.18, 0.58)
      const bst = stalk(ctx, m, bp.pts, H * 0.0065, H * 0.0042, { f0: q.flex, f1: bf1, ph, sides: 4, flare: 0.1, sealBase: false })
      chamomileDaisy(ctx.fork(`ds${i}_${k}`), m, bst.top, steer(bst.dir, UP, 0.6), H * rng.range(0.065, 0.095) * dSize, {
        open: (i + k) % 7 === 0 ? 0.1 : 1, flex: bf1, ph, seed: ba + k * 2,
      })
      daisyCount++
    }
  }
  m.at()
}
