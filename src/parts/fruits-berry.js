// Berry, vine & shrub fruit families: grape (Prismvines), strawberry (Seedhearts), raspberry (Beadbrambles), blueberry (Bellberries), kiwi (Halovines).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import {
  barkLimbs, calyxStar, cleanPath, CLOSED_BALL, CLOSED_DROP, CLOSED_SEED, CLOSED_SPIKE, DOWN, foot, fruitFits,
  fruitLeaf, groundRoots, hangFruit, innerCore, leafRosette, limbOf, lobedLeaf, mixc, nectarDrop, outDir,
  ripenessOf, ripeTone, safeFrame, seal, sealedTube, sitFruit, splitHull, tinyBlossom, tint, UP,
} from './fruits-core.js'

/** Coiled spring vine tendril built as a stem (part = 0) so it swings without slipping on nearby leaves. */
function coilTendril(ctx, m, o, dir, L, r, flex, ph) {
  const { pal, lit } = ctx, N = ctx.k(20, 10), raw = []
  let p = o, d = norm(dir)
  for (let i = 0; i <= N; i++) { raw.push(p); p = mad(p, d, L / N); d = norm(steer(d, [0, 0.2, 0], 0.08)) }
  const fs = frames(raw), turns = 4.2
  const pts = fs.map((f, i) => {
    const t = i / N, a = t * turns * TAU, rad = L * 0.075 * smooth(0.3, 0.65, t) * (1.15 - t * 0.45)
    return add(f.o, add(mul(f.x, Math.cos(a) * rad), mul(f.z, Math.sin(a) * rad)))
  })
  m.at()
  sealedTube(m, pts, {
    sides: 4, keepRoot: true, cap: 'point', radius: t => r * (1.1 - t * 0.65),
    paint: t => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(flex, ph).flex(L * 0.25, t, ph).skin(0.6, 0.65).ink(pal.leafAt(0.35 + t * 0.45)).glow(pal.glow2, smooth(0.65, 1, t) * 0.7 * lit) },
  })
}

// ---------------------------------------------------------------------------
// 11. PRISMVINES (fruitgrape) — twisted woody vine, lobed leaves & conical prism-grape chandeliers
// ---------------------------------------------------------------------------
function drawGrapeBunch(ctx, m, stemP, attachP, L, br, flex, stemPh, ripe, ph) {
  const { rng, pal, lit } = ctx, tilt = norm([rng.range(-0.14, 0.14), -1, rng.range(-0.14, 0.14)])
  const x = perp(tilt), z = cross(tilt, x), R = L * 0.36
  const rows = clamp(Math.round(L / (br * 1.65)), 4, 7)
  hangFruit(m, attachP, DOWN, flex, stemPh, L + br * 2, Math.min(L * 0.28, ctx.height * 0.045), ph, () => {
    // Central woody bunch rachis joining every grape to the cordon
    const endP = mad(attachP, tilt, L * 0.92)
    sealedTube(m, [stemP, attachP, mad(attachP, tilt, L * 0.48), endP], {
      sides: 4, keepRoot: true, radius: t => br * mix(0.28, 0.14, t),
      paint: t => m.skin(0.3, 0.45).ink(pal.stemAt(0.65 + t * 0.25)).glow(pal.glow, t * 0.25 * ripe * lit),
    })
    for (let j = 0; j < rows; j++) {
      const t = (j + 0.45) / rows, shoulder = t < 0.28 ? 1.28 : 1
      const ringR = R * (1 - t * 0.84) ** 0.72 * shoulder
      const n = Math.max(1, Math.round(TAU * ringR / (br * 1.95))), cen = mad(attachP, tilt, br * 1.2 + t * (L - br * 2.1))
      for (let i = 0; i < n; i++) {
        const a = (i + j * 0.5) / n * TAU + rng.range(-0.15, 0.15), rad = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)))
        const gP = mad(cen, rad, ringR), gR = br * rng.range(0.86, 1.14), gRipe = clamp(ripe + (0.4 - t) * 0.22, 0.15, 1)
        // Short pedicel connecting rachis -> grape center -> glowing internal seed so nothing floats
        sealedTube(m, [cen, gP], { sides: 3, keepRoot: true, radius: () => br * 0.11, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.75)).glow() })
        const gDir = norm(add(rad, mul(tilt, 0.35)))
        turned(m, mad(gP, gDir, -gR * 0.25), gDir, gR * 0.36, CLOSED_SEED, {
          sides: 4, paint: () => m.skin(0.7, 0.95).ink(pal.tip).glow(pal.glow2, (0.5 + gRipe * 0.5) * lit),
        })
        m.at(safeFrame(gP, gDir), gR).anchor(attachP, DOWN)
        surface(m, ctx.k(9, 6), ctx.k(6, 4), (u, v) => {
          const aa = u * TAU, b = v * Math.PI, sb = Math.sin(b), facet = 1 + 0.04 * Math.cos(aa * 5) * sb
          return [Math.cos(aa) * sb * facet, -Math.cos(b) * 1.12, Math.sin(aa) * sb * facet]
        }, {
          loop: true, glass: true,
          paint: (u, v) => m.skin(0.84, 1, 0.42).ink(ripeTone(pal, gRipe, t * 0.6 + v * 0.4, (i % 3) * 0.3)).glow(pal.glow, (0.1 + (1 - t * 0.4) * 0.25 * gRipe) * lit),
        })
        m.at()
      }
    }
    if (ripe > 0.65) nectarDrop(ctx, m, mad(endP, tilt, br * 0.8), DOWN, br * 0.55 * smooth(0.65, 1, ripe))
  })
}

export function buildGrape(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ arch: 3, bush: 2.5, column: 2.2, canopy: 2.2 }))
  const r0 = clamp(H * g.girth, H * 0.02, H * 0.045), ripe = ripenessOf(ctx, 0.82), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), cordons = []

  if (plan === 'arch') {
    const span = H * 0.42, out = [Math.cos(a0), 0, Math.sin(a0)], side = [-Math.sin(a0), 0, Math.cos(a0)]
    for (const s of [-1, 1]) {
      const pts = curve([mul(out, s * span), add(mul(out, s * span * 0.96), [0, H * 0.52, 0]), add(mul(out, s * span * 0.42), add(mul(side, s * H * 0.06), [0, H * 0.9, 0])), add(mul(side, -s * H * 0.04), [0, H * 0.94, 0])], 16)
      cordons.push(limbOf(G, pts, r0 * 1.2, r0 * 0.48, 0, null))
    }
    for (const c of cordons) for (let k = 0; k < 2; k++) {
      const nd = G.at(c, mix(0.45, 0.82, k)), az = a0 + (k ? 1.2 : -1.2)
      cordons.push(G.limb(nd.p, outDir(az, 1.15), H * rng.range(0.32, 0.48), { r0: nd.r * 0.65, r1: r0 * 0.25, steps: 8, wander: 0.45, rise: -0.25, depth: 1, from: nd, tip: true }))
    }
  } else if (plan === 'column') {
    for (let s = 0; s < 2; s++) {
      const N = 22, pts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N, a = a0 + s * Math.PI + t * TAU * 1.6, rad = H * 0.09 * (1 - t * 0.35)
        return [Math.cos(a) * rad, t * H * 0.92, Math.sin(a) * rad]
      })
      const l = limbOf(G, pts, r0 * 1.05, r0 * 0.45, 0, null)
      cordons.push(l)
      for (let k = 0; k < 3; k++) {
        const nd = G.at(l, mix(0.35, 0.88, k / 2)), az = a0 + s * Math.PI + k * 2.1
        cordons.push(G.limb(nd.p, outDir(az, 1.2), H * rng.range(0.28, 0.42), { r0: nd.r * 0.65, r1: r0 * 0.22, steps: 7, wander: 0.4, rise: -0.2, depth: 1, from: nd, tip: true }))
      }
    }
  } else if (plan === 'canopy') {
    const trunk = G.limb([0, 0, 0], outDir(a0, 0.16), H * 0.68, { r0: r0 * 1.35, r1: r0 * 0.72, steps: 12, wander: 0.42, flare: 1, tip: false })
    const top = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < 6; i++) {
      const a = a0 + i / 6 * TAU + rng.range(-0.2, 0.2)
      cordons.push(G.limb(top.p, outDir(a, 1.28), H * rng.range(0.42, 0.56), { r0: top.r * 0.58, r1: r0 * 0.22, steps: 9, wander: 0.45, rise: -0.25, depth: 1, from: top, tip: true }))
    }
  } else {
    // Old gnarled goblet bush-vine
    const trunk = G.limb([0, 0, 0], outDir(a0, 0.22), H * 0.36, { r0: r0 * 1.5, r1: r0 * 0.95, steps: 10, wander: 0.52, flare: 1.15, tip: false })
    const top = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < 5; i++) {
      const a = a0 + i / 5 * TAU + rng.range(-0.22, 0.22), side = [-Math.sin(a), 0, Math.cos(a)]
      cordons.push(G.limb(top.p, outDir(a, 0.72), H * rng.range(0.48, 0.68), { r0: top.r * 0.55, r1: r0 * 0.2, steps: 10, wander: 0.45, bend: [mul(side, -1), -1.1], depth: 1, from: top, tip: true }))
    }
  }
  const sk = G.done()
  groundRoots(ctx, m, sk)
  barkLimbs(ctx, m, sk.limbs, { ribs: 5, dark: 0.78, glow: 0.15 })

  // Broad 5-lobed grape leaves & coiled tendrils along upper sides of cordons
  const leafSz = H * 0.14
  for (const c of cordons) {
    const step = Math.max(2, Math.floor(c.nodes.length / 4))
    for (let j = 2; j < c.nodes.length; j += step) {
      const nd = c.nodes[j], out = norm([nd.p[0] || 0.1, 0.85, nd.p[2] || 0.1]), side = perp(out)
      const lf = safeFrame(mad(nd.p, out, nd.r * 0.35), norm(add(out, mul(side, j % 2 ? 0.4 : -0.4))), side)
      m.bind(nd.flex, nd.phase)
      lobedLeaf(ctx, m, lf, leafSz * rng.range(0.75, 1.15), { lobes: 5, depth: 0.42, glow: 0.24, ph: nd.phase + j * 0.1, pin: [nd.p, UP] })
      if (j % 4 === 0) coilTendril(ctx, m, mad(nd.p, UP, nd.r * 0.6), norm(add(side, [0, 0.7, 0])), H * 0.14, r0 * 0.12, nd.flex, nd.phase + j * 0.13)
    }
  }

  // Heavy conical glowing grape bunches hanging cleanly beneath the cordons
  const want = clamp(Math.round((g.crop ?? 10) * Math.max(0.4, ctx.detail)), 4, 15)
  const L0 = H * 0.22 * sz, br0 = H * 0.017 * sz, placed = [], spots = []
  for (const c of cordons) for (let j = 2; j < c.nodes.length - 1; j++) {
    const nd = c.nodes[j]
    if (nd.p[1] > H * 0.34) spots.push({ nd, limb: c, score: rng.next() })
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const L = L0 * rng.range(0.78, 1.18), br = br0 * rng.range(0.86, 1.14), attachP = mad(nd.p, DOWN, nd.r * 0.85)
    const cen = add(attachP, [0, -L * 0.52, 0]), bound = L * 0.52
    if (!fruitFits(cen, bound, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + L * 0.35 })) continue
    placed.push({ c: cen, r: bound })
    drawGrapeBunch(ctx, m, nd.p, attachP, L, br, nd.flex, nd.phase, clamp(ripe + rng.range(-0.18, 0.15), 0.2, 1), rng.next())
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 12. SEEDHEARTS (fruitstrawberry) — trifoliate rosettes, lit runners & firefly-seeded strawberries
// ---------------------------------------------------------------------------
function drawStrawberry(ctx, m, ripe, seed) {
  const { pal, lit } = ctx, split = smooth(0.65, 1, ripe), nu = ctx.k(18, 9), nv = ctx.k(12, 6)
  // Plump heart/cone strawberry body (+y = stalk shoulder, -y = pointed tip)
  const sbR = v => {
    const t = v // 0 tip .. 1 top shoulder
    return Math.max(0, Math.sin(Math.PI * t)) ** 0.72 * (0.42 + 0.72 * t ** 0.65) * (1 - smooth(0.92, 1, t) * 0.4)
  }
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, r = sbR(v) * (1 + 0.04 * Math.cos(a * 3 + seed))
    return [Math.cos(a) * r, mix(-1.28, 0.92, v), Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v) => {
      const side = 0.5 + 0.5 * Math.cos(u * TAU + seed * 4), tip = smooth(0.45, 0, v)
      const col = mixc(ripeTone(pal, ripe, 1 - v, side), pal.discAt(0.85), tip * ripe * 0.45)
      m.skin(0.62, 0.94, 0.15).ink(col, 0.6 + 0.4 * v).glow(pal.glow, (0.08 + tip * 0.38 * ripe) * lit)
    },
  })
  // External achene seeds studded all over the berry skin — blazing tiny specks of bioluminescent fire!
  const nSeeds = ctx.count(28) + 14
  for (let i = 0; i < nSeeds; i++) {
    const v = mix(0.14, 0.86, (i + 0.5) / nSeeds), a = i * GOLDEN + seed * 5, r = sbR(v) * 0.96
    const p = [Math.cos(a) * r, mix(-1.28, 0.92, v), Math.sin(a) * r], dir = norm([Math.cos(a), -0.35, Math.sin(a)])
    turned(m, p, dir, 0.072, CLOSED_SEED, {
      sides: 4, paint: () => m.skin(0.75, 1, 0.25).ink(pal.tip).glow(pal.glow2, (0.55 + ripe * 0.45) * lit),
    })
  }
  // Iconic flared green leafy sepal crown hugging the shoulder of the strawberry
  calyxStar(ctx, m, [0, 0.86, 0], UP, 0.48, { n: 6, spread: 0.92, len: 1.45, glow: 0.25 })
  if (split > 0.3) nectarDrop(ctx, m, [0, -1.24, 0], DOWN, 0.17 * split)
}

function strawberryRosette(ctx, m, center, H, scale, ripe, sz, a0, ph, berriesCount) {
  const { rng, pal, lit } = ctx, nL = ctx.count(6) + 5
  // Low mossy crown mound anchored on soil
  m.at()
  turned(m, [center[0], 0, center[2]], UP, H * 0.065 * scale, CLOSED_BALL, {
    sides: 8, paint: v => m.root([center[0], 0, center[2]], UP, false).bind(0, ph).flex(0).skin(0.3, 0.4).ink(pal.stemAt(0.2 + v * 0.3)).glow(),
  })
  // Trifoliate (3-leaflet!) serrated strawberry leaves on arching stems (part = 0 stems so leaves never slip)
  for (let i = 0; i < nL; i++) {
    const a = a0 + i * GOLDEN, out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
    const pLen = H * rng.range(0.34, 0.58) * scale, tilt = mix(0.32, 0.95, (i % 5) / 4)
    const tip = add(center, [out[0] * pLen * Math.sin(tilt), pLen * Math.cos(tilt), out[2] * pLen * Math.sin(tilt)])
    const pts = curve([add(center, [0, H * 0.02 * scale, 0]), add(lerp(center, tip, 0.5), [0, pLen * 0.14, 0]), tip], 7)
    m.at()
    sealedTube(m, pts, {
      sides: 4, keepRoot: true, radius: () => H * 0.008 * scale,
      paint: t => { const q = pts[Math.round(t * (pts.length - 1))]; m.root(q, UP, false).bind(t * 0.22, ph).flex(0).skin(0.45, 0.5).ink(pal.leafAt(0.25 + t * 0.3)).glow() },
    })
    // 3 serrated leaflets fanning from the petiole tip (one terminal, two lateral)
    const lL = H * 0.16 * scale, lW = lL * 0.72
    m.bind(0.22, ph)
    for (const ang of [-0.92, 0, 0.92]) {
      const ld = norm(add(mul(out, Math.cos(ang)), add(mul(side, Math.sin(ang)), [0, 0.22, 0])))
      fruitLeaf(ctx, m, safeFrame(tip, ld, cross(ld, UP)), lL * (ang === 0 ? 1.05 : 0.86), lW * (ang === 0 ? 1 : 0.88), { serr: 0.12, cup: 0.26, curl: 0.3, flex: 0.1, ph: ph + i * 0.07, stem: true })
    }
  }
  // 2–3 starry white strawberry blossoms standing up on slender stalks
  for (let i = 0; i < Math.max(1, Math.round(scale * 3)); i++) {
    const a = a0 + i * 2.1 + 0.4, fl = H * rng.range(0.38, 0.58) * scale
    const top = add(center, [Math.cos(a) * fl * 0.55, fl, Math.sin(a) * fl * 0.55])
    m.at()
    sealedTube(m, [add(center, [0, H * 0.02, 0]), add(lerp(center, top, 0.5), [0, fl * 0.12, 0]), top], {
      sides: 4, keepRoot: true, radius: () => H * 0.006 * scale,
      paint: t => m.root(lerp(center, top, t), UP, false).bind(t * 0.2, ph).flex(0).skin(0.5, 0.5).ink(pal.leafAt(0.4)).glow(),
    })
    tinyBlossom(ctx, m, top, norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]), H * 0.068 * scale, { petals: 5, flex: 0.2, ph: ph + i * 0.15, col: pal.tip, glow: 0.8 })
  }
  // Arching fruiting trusses carrying plump glowing strawberries clearly above the ground!
  const placed = [], R0 = H * 0.092 * scale * sz
  for (let i = 0; i < berriesCount; i++) {
    const a = a0 + i / Math.max(1, berriesCount) * TAU + rng.range(-0.22, 0.22), out = [Math.cos(a), 0, Math.sin(a)]
    const r = R0 * rng.range(0.76, 1.15), reach = H * rng.range(0.36, 0.58) * scale, archY = Math.max(r * 2.8, H * rng.range(0.38, 0.54) * scale)
    const tip = add(center, [out[0] * reach, archY * 0.82, out[2] * reach])
    const c = add(tip, [out[0] * r * 0.25, -r * 1.45, out[2] * r * 0.25])
    if (c[1] - r * 1.4 < H * 0.03 || placed.some(q => dist(q.c, c) < q.r + r * 1.4)) continue
    placed.push({ c, r: r * 1.4 })
    const truss = curve([add(center, [0, H * 0.02 * scale, 0]), add(center, [out[0] * reach * 0.55, archY, out[2] * reach * 0.55]), tip], 9)
    m.at()
    sealedTube(m, truss, {
      sides: 4, keepRoot: true, radius: () => H * 0.008 * scale,
      paint: t => { const q = truss[Math.round(t * (truss.length - 1))]; m.root(q, UP, false).bind(t * 0.22, ph).flex(0).skin(0.45, 0.55).ink(pal.leafAt(0.38 + t * 0.2)).glow(pal.glow, t * 0.2 * lit) },
    })
    const bRipe = clamp(ripe + rng.range(-0.22, 0.18), 0.18, 1), dirUp = norm(sub(tip, c))
    hangFruit(m, tip, DOWN, 0.22, ph, r * 3.1, Math.min(r * 0.7, H * 0.03), (ph + i * 0.13) % 1, () => {
      sealedTube(m, [tip, mad(c, dirUp, r * 0.85)], { sides: 4, keepRoot: true, radius: () => r * 0.1, paint: () => m.skin(0.4, 0.5).ink(pal.leafAt(0.4)).glow() })
      m.at(safeFrame(c, dirUp), r).anchor(tip, DOWN)
      drawStrawberry(ctx, m, bRipe, ph * 17 + i)
      m.at()
    })
  }
}

export function buildStrawberry(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ rosette: 3, patch: 2.6, cascade: 2.2, arch: 2 }))
  const ripe = ripenessOf(ctx, 0.85), sz = clamp(g.fruitSize ?? 1, 0.55, 1.6), a0 = rng.range(0, TAU)
  const berries = clamp(Math.round((g.crop ?? 7) * Math.max(0.45, ctx.detail)), 3, 10)
  groundRoots(ctx, m, foot(H * 0.14))

  strawberryRosette(ctx, m, [0, 0, 0], H * (plan === 'arch' ? 1.18 : 1), 1, ripe, sz, a0, 0.1, berries)
  // Glowing creeping stolon runners connecting mother crown to smaller daughter strawberry pups
  const pups = plan === 'patch' ? 3 : plan === 'rosette' ? 2 : 1
  for (let i = 0; i < pups; i++) {
    const a = a0 + i / pups * TAU + 0.6, d = H * rng.range(0.68, 0.96), dst = [Math.cos(a) * d, 0, Math.sin(a) * d]
    const rPts = curve([[0, H * 0.025, 0], [Math.cos(a) * d * 0.35, H * 0.075, Math.sin(a) * d * 0.35], [Math.cos(a) * d * 0.7, H * 0.055, Math.sin(a) * d * 0.7], [dst[0], H * 0.025, dst[2]]], 12)
    m.at()
    sealedTube(m, rPts, {
      sides: 5, keepRoot: true, radius: () => H * 0.011,
      paint: t => { const q = rPts[Math.round(t * (rPts.length - 1))]; m.root([q[0], 0, q[2]], UP, false).bind(0, i / pups).flex(0, t, i / pups).skin(0.5, 0.65).ink(pal.stemAt(0.45 + t * 0.4)).glow(pal.glow, (0.35 + 0.45 * Math.sin(t * Math.PI)) * lit) },
    })
    strawberryRosette(ctx, m, dst, H, rng.range(0.48, 0.64), clamp(ripe - 0.1, 0.25, 1), sz * 0.85, a + 0.8, 0.4 + i * 0.2, Math.max(2, Math.round(berries * 0.45)))
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 13. BEADBRAMBLES (fruitraspberry) — thorny arching canes & hollow-thimble glowing drupelet raspberries
// ---------------------------------------------------------------------------
function drawRaspberry(ctx, m, ripe, seed) {
  const { pal, lit } = ctx, slip = smooth(0.65, 1, ripe)
  // Blazing white glowing cone-receptacle (the raspberry core!); when dead ripe the bead-thimble slips partly down off it!
  turned(m, [0, -0.35, 0], UP, 0.46, [[0, 0], [0.85, 0.2], [0.92, 0.95], [0.55, 2.05], [0, 2.45]], {
    sides: 6, paint: v => m.skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.55 + slip * 0.45) * (0.6 + 0.4 * v) * lit),
  })
  const yOff = -slip * 0.38 // thimble slips slightly downward revealing glowing receptacle collar above!
  const n = ctx.count(14) + 10
  for (let i = 0; i < n; i++) {
    const t = (i + 0.4) / n, a = i * GOLDEN + seed * 4, env = Math.sin(Math.PI * (0.12 + 0.82 * t)) ** 0.58
    const rad = 0.54 * env, y = mix(0.62, -0.92, t) + yOff, br = 0.27 * (0.8 + 0.3 * env)
    const p = [Math.cos(a) * rad, y, Math.sin(a) * rad], dir = norm([Math.cos(a), (0.35 - t) * 0.5, Math.sin(a)])
    // Glossy translucent drupelet bead
    turned(m, mad(p, dir, -br * 0.4), dir, br, CLOSED_BALL, {
      sides: 5, paint: v => m.skin(0.75, 0.98, 0.22).ink(ripeTone(pal, ripe, t, (i % 3) * 0.28)).glow(pal.glow, (0.15 + v * ripe * 0.55) * lit),
    })
    // Tiny lit raspberry hair-style on every second drupelet
    if (i % 2 === 0) {
      turned(m, mad(p, dir, br * 1.35), dir, 0.032, [[0, 0], [1, 0.4], [0, 6.2]], {
        sides: 3, paint: v => m.skin(0.8, 0.9).ink(pal.threadAt(v)).glow(pal.glow2, v * 0.75 * ripe * lit),
      })
    }
  }
  calyxStar(ctx, m, [0, 0.78, 0], UP, 0.46, { n: 5, spread: 0.9, len: 1.5, glow: 0.22 })
  if (slip > 0.35) nectarDrop(ctx, m, [0, -1.06 + yOff, 0], DOWN, 0.16 * slip)
}

export function buildRaspberry(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ fountain: 3, hedge: 2.5, weeping: 2.2, spire: 2 }))
  const r0 = clamp(H * g.girth, H * 0.008, H * 0.022), ripe = ripenessOf(ctx, 0.84), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), canes = []
  const nC = clamp(Math.round(g.arms ?? 7), 4, 11)

  for (let i = 0; i < nC; i++) {
    const a = a0 + i / nC * TAU + rng.range(-0.24, 0.24), side = [-Math.sin(a), 0, Math.cos(a)]
    const q = i === 0 ? 0 : Math.sqrt(i / nC) * H * (plan === 'hedge' ? 0.22 : 0.08)
    const L = H * rng.range(0.75, 1.15) * (plan === 'spire' ? 1.05 : 1)
    const bend = plan === 'weeping' ? -1.95 : plan === 'spire' ? -0.45 : -1.25
    const c = G.limb([Math.cos(a) * q, 0, Math.sin(a) * q], outDir(a, plan === 'spire' ? 0.25 : 0.52), L, { r0: r0 * rng.range(0.85, 1.15), r1: r0 * 0.35, steps: 14, wander: 0.3, bend: [mul(side, -1), bend], flare: 0.5, depth: 0, tip: true })
    canes.push(c)
    for (let k = 0; k < 2; k++) {
      const nd = G.at(c, mix(0.45, 0.82, k)), az = a + (k ? 0.75 : -0.75)
      canes.push(G.limb(nd.p, outDir(az, 1.05), L * rng.range(0.24, 0.38), { r0: nd.r * 0.65, r1: r0 * 0.24, steps: 6, wander: 0.32, rise: -0.15, depth: 1, from: nd, tip: true }))
    }
  }
  const sk = G.done()
  for (const l of sk.limbs) for (const q of l.nodes) if (q.p[1] < H * 0.14 && q.t > 0.25) q.p = [q.p[0], H * 0.14, q.p[2]]
  groundRoots(ctx, m, sk)
  barkLimbs(ctx, m, sk.limbs, { ribs: 5, dark: 0.85, glow: 0.14 })

  // Small thorns built right onto canes as part = 0 stems + compound toothed leaves
  const leafL = H * 0.095
  for (const c of canes) {
    for (let j = 2; j < c.nodes.length; j += 3) {
      const nd = c.nodes[j], out = norm([nd.p[0] || 0.1, 0.4, nd.p[2] || 0.1]), side = perp(out)
      // Tiny bramble prickle (part = 0 stem)
      m.at().bind(nd.flex, nd.phase)
      turned(m, nd.p, norm(add(out, [0, -0.35, 0])), nd.r * 0.85, CLOSED_SPIKE, {
        sides: 3, paint: v => m.root(nd.p, UP, false).flex(0).skin(0.2, 0.6).ink(pal.stemAt(0.4 + v * 0.4)).glow(),
      })
      for (const s of [-0.65, 0, 0.65]) {
        const ld = norm(add(mul(out, 0.75), add(mul(side, s), [0, 0.25, 0])))
        fruitLeaf(ctx, m, safeFrame(mad(nd.p, out, nd.r * 0.35), ld, cross(ld, UP)), leafL * (s === 0 ? 1 : 0.75), leafL * 0.52, { serr: 0.12, flex: 0.1, ph: nd.phase + j * 0.1, stem: true })
      }
    }
  }

  // Hanging hollow-thimble glowing aggregate raspberries along fruiting laterals
  const want = clamp(Math.round((g.crop ?? 18) * Math.max(0.4, ctx.detail)), 6, 26)
  const R0 = H * 0.036 * sz, placed = [], spots = []
  for (const c of canes) for (let j = Math.floor(c.nodes.length * 0.4); j < c.nodes.length; j++) {
    const nd = c.nodes[j]
    if (nd.p[1] > H * 0.2) spots.push({ nd, limb: c, score: rng.next() + (c.depth ? 0.5 : 0) })
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const r = R0 * rng.range(0.8, 1.18), sl = r * rng.range(1.1, 2.0), attachP = mad(nd.p, DOWN, nd.r * 0.8)
    const c = add(attachP, [rng.range(-0.2, 0.2) * r, -(sl + r), rng.range(-0.2, 0.2) * r])
    if (!fruitFits(c, r * 1.45, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + r })) continue
    placed.push({ c, r: r * 1.45 })
    const dirUp = norm(sub(attachP, c)), top = mad(c, dirUp, r * 0.72), ph = rng.next()
    const bRipe = clamp(ripe + rng.range(-0.22, 0.16), 0.18, 1)
    hangFruit(m, attachP, DOWN, nd.flex, nd.phase, sl + r * 2.4, Math.min((sl + r * 2) * 0.32, H * 0.038), ph, () => {
      sealedTube(m, [nd.p, attachP, top], { sides: 4, keepRoot: true, radius: () => r * 0.09, paint: () => m.skin(0.35, 0.45).ink(pal.leafAt(0.45)).glow() })
      m.at(safeFrame(c, dirUp), r).anchor(attachP, DOWN)
      drawRaspberry(ctx, m, bRipe, ph * 19)
      m.at()
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 14. BELLBERRIES (fruitblueberry) — heath shrub, urn blossoms & 5-crown frost-bloom blueberries
// ---------------------------------------------------------------------------
function drawBlueberryOrb(ctx, m, c, dirUp, r, ripe, seed, attachP) {
  const { pal, lit } = ctx, nu = ctx.k(14, 8), nv = ctx.k(9, 5)
  m.at(safeFrame(c, dirUp), r).anchor(attachP, DOWN)
  // Slightly oblate blueberry with recessed glowing lantern mouth at bottom (-y)
  const yRim = -Math.cos(0.12 * Math.PI) * 0.92
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    // Bottom pole folds slightly inward into a bright star aperture
    const y = v < 0.12 ? mix(-0.72, yRim, v / 0.12) : -Math.cos(b) * 0.92
    const rad = sb * (1.06 + 0.03 * Math.cos(a * 5 + seed))
    return [Math.cos(a) * rad, y, Math.sin(a) * rad]
  }, {
    loop: true,
    paint: (u, v) => {
      const mouth = smooth(0.28, 0, v), bloom = 0.5 + 0.5 * Math.cos(u * TAU * 2 + seed)
      // Powdery matte frost-bloom exterior with blazing glowing lantern eye inside the 5-point crown!
      const skinCol = mixc(ripeTone(pal, ripe, v, bloom), pal.rim, 0.22 * (1 - mouth))
      m.skin(0.28 + mouth * 0.65, 0.22 + mouth * 0.75, 0.38).ink(mixc(skinCol, pal.tip, mouth * 0.85), 0.65 + 0.35 * v).glow(mouth > 0.25 ? pal.glow2 : pal.glow, (mouth * (0.45 + ripe * 0.55) + 0.06 * ripe) * lit)
    },
  })
  // Iconic crisp 5-pointed flared blueberry crown calyx round the glowing lantern mouth!
  calyxStar(ctx, m, [0, -0.88, 0], DOWN, 0.34, { n: 5, spread: 0.68, len: 1.35, glow: 0.72 * ripe, col: ripeTone(pal, ripe, 0.3, 0.5) })
  m.at()
}

export function buildBlueberry(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ mound: 3, upright: 2.5, windswept: 2.2, bonsai: 2 }))
  const r0 = clamp(H * g.girth, H * 0.012, H * 0.028), ripe = ripenessOf(ctx, 0.84), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), twigs = []
  const stems = plan === 'bonsai' ? 2 : clamp(Math.round(g.arms ?? 6), 4, 9)

  for (let i = 0; i < stems; i++) {
    const a = plan === 'windswept' ? a0 + rng.range(-0.9, 0.9) : a0 + i / stems * TAU + rng.range(-0.25, 0.25)
    const tilt = plan === 'mound' ? rng.range(0.55, 1.05) : plan === 'windswept' ? rng.range(0.42, 0.85) : rng.range(0.18, 0.55)
    const L = H * (plan === 'mound' ? rng.range(0.5, 0.72) : rng.range(0.65, 0.95))
    const l = G.limb([Math.cos(a) * r0, 0, Math.sin(a) * r0], outDir(a, tilt), L, { r0: r0 * rng.range(0.75, 1.15), r1: r0 * 0.25, steps: 9, wander: plan === 'bonsai' ? 0.65 : 0.38, rise: 0.2, depth: 0, tip: false })
    for (let k = 0; k < 3; k++) {
      const nd = G.at(l, mix(0.42, 0.96, k / 2)), az = a + (k - 1) * 0.9 + rng.range(-0.25, 0.25)
      const tw = G.limb(nd.p, outDir(az, rng.range(0.4, 1.1)), L * rng.range(0.32, 0.52), { r0: nd.r * 0.68, r1: H * 0.0035, steps: 6, wander: 0.42, rise: 0.12, depth: 1, from: nd, tip: true })
      twigs.push(tw)
    }
  }
  const sk = G.done()
  groundRoots(ctx, m, sk)
  barkLimbs(ctx, m, sk.limbs, { ribs: 4, dark: 0.75, glow: 0.12 })

  // Small oval glossy heath leaves & delicate hanging white urn bell blossoms
  const leafL = H * 0.068
  twigs.forEach((tw, idx) => {
    const e = tw.nodes[tw.nodes.length - 1]
    leafRosette(ctx, m, e.p, tw.dir, ctx.count(5) + 3, leafL, leafL * 0.52, { flex: e.flex, ph: e.phase, glow: 0.14 })
    if (idx % 3 === 0) {
      const mid = tw.nodes[Math.floor(tw.nodes.length * 0.65)], bellP = add(mid.p, [0, -H * 0.026, 0])
      hangFruit(m, mid.p, DOWN, mid.flex, mid.phase, H * 0.065, H * 0.015, idx * 0.17, () => {
        sealedTube(m, [mid.p, bellP], { sides: 3, keepRoot: true, radius: () => H * 0.0028, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.7)).glow() })
        // Tiny inverted urn-shaped blueberry blossom bell
        m.at(safeFrame(bellP, DOWN), H * 0.018).anchor(mid.p, DOWN)
        turned(m, [0, 0, 0], UP, 1, [[0, 0], [0.42, 0.2], [0.95, 0.9], [0.85, 1.7], [0.55, 2.05], [0, 2.0]], {
          sides: 6, paint: v => m.skin(0.88, 0.75).ink(mixc(pal.rim, pal.tip, v)).glow(pal.glow, (0.25 + 0.55 * v) * lit),
        })
        m.at()
      })
    }
  })

  // Tight clusters of 4–6 frost-bloomed 5-crown glowing blueberries, each cluster sharing one pivot!
  const want = clamp(Math.round((g.crop ?? 16) * Math.max(0.4, ctx.detail)), 6, 24)
  const R0 = H * 0.024 * sz, placed = [], spots = []
  for (const tw of twigs) {
    const nd = tw.nodes[Math.max(1, Math.floor(tw.nodes.length * 0.78))]
    if (nd.p[1] > H * 0.18) spots.push({ nd, limb: tw, score: rng.next() })
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const count = rng.int(4, 6), r = R0 * rng.range(0.82, 1.16), attachP = mad(nd.p, DOWN, nd.r * 0.85)
    const cen = add(attachP, [0, -r * 2.5, 0]), bound = r * 2.7
    if (!fruitFits(cen, bound, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + r * 1.4 })) continue
    placed.push({ c: cen, r: bound })
    const ph = rng.next()
    hangFruit(m, attachP, DOWN, nd.flex, nd.phase, r * 5.2, Math.min(r * 1.4, H * 0.032), ph, () => {
      const spineEnd = add(attachP, [0, -r * 3.2, 0])
      sealedTube(m, [nd.p, attachP, spineEnd], { sides: 4, keepRoot: true, radius: () => r * 0.12, paint: () => m.skin(0.35, 0.45).ink(pal.stemAt(0.65)).glow() })
      for (let k = 0; k < count; k++) {
        const t = (k + 0.4) / count, a = k * GOLDEN + ph * 9, rad = r * (0.95 + 0.55 * Math.sin(t * Math.PI))
        const spP = lerp(attachP, spineEnd, t), bc = add(spP, [Math.cos(a) * rad, -r * 0.65, Math.sin(a) * rad])
        const bR = r * rng.range(0.84, 1.14), dirUp = norm(sub(spP, bc))
        sealedTube(m, [spP, mad(bc, dirUp, bR * 0.72)], { sides: 3, keepRoot: true, radius: () => r * 0.09, paint: () => m.skin(0.4, 0.5).ink(pal.stemAt(0.75)).glow() })
        // Each cluster mixes unripe jade berries and dead-ripe glowing sapphire berries
        drawBlueberryOrb(ctx, m, bc, dirUp, bR, clamp(ripe + (0.45 - t) * 0.42, 0.12, 1), ph * 11 + k, attachP)
      }
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 15. HALOVINES (fruitkiwi) — fuzzy liana, halo-haired kiwis sliced open to emerald starburst cores
// ---------------------------------------------------------------------------
function drawHaloKiwi(ctx, m, ripe, seed) {
  const { pal, lit } = ctx, split = smooth(0.55, 1, ripe), nu = ctx.k(20, 10), nv = ctx.k(12, 6)
  // Fuzzy brown egg-shaped kiwi; ripest kiwis open a clean window showing iconic emerald starburst + black seed ring!
  if (split > 0.3) {
    splitHull(m, nu, nv, 4, 8, {
      openAngle: mix(0.5, 1.15, split), thick: 0.14, stretch: 1.26,
      paint: ({ zone, s, a, phi, p }) => {
        if (zone === 0) {
          const n = fbm(p[0] * 5 + seed, p[1] * 5, p[2] * 5, 2)
          const skin = mixc(pal.stemAt(0.28 + n * 0.25), [0.34, 0.24, 0.14], ctx.genome.world ? 0.15 : 0.48)
          m.skin(0.25, 0.22).ink(skin, 0.6 + 0.4 * s).glow(pal.glow, 0.05 * lit)
        } else if (zone === 1) {
          m.skin(0.55, 0.7).ink(pal.leafAt(0.65)).glow(pal.glow, 0.35 * lit)
        } else {
          // Iconic emerald kiwi cross-section: blazing white starburst core -> black seed necklace -> bright emerald flesh!
          const rNorm = clamp(Math.hypot(p[0], p[2]) / 0.85)
          const ray = Math.abs(Math.cos(a * 9 + seed)) ** 6
          const core = smooth(0.42, 0.18, rNorm) + smooth(0.52, 0.28, rNorm) * ray * 0.5
          const seedRing = smooth(0.14, 0.02, Math.abs(rNorm - 0.52)) * smooth(0.6, 0.92, Math.abs(Math.sin(a * 11 + seed * 3)))
          const emerald = mixc(pal.leafAt(0.75), pal.discAt(0.65), 0.35)
          const col = mixc(mixc(emerald, pal.tip, clamp(core)), [0.02, 0.02, 0.03], seedRing)
          m.skin(0.85 * (1 - seedRing), 0.92, 0.15).ink(col, 0.85).glow(core > 0.4 ? pal.glow2 : pal.glow, (1 - seedRing) * (0.35 + core * 0.62) * split * lit)
        }
      },
    })
  } else {
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(a) * sb * 0.88, -Math.cos(b) * 1.26, Math.sin(a) * sb * 0.88]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const n = fbm(p[0] * 5 + seed, p[1] * 5, p[2] * 5, 2)
        const skin = mixc(pal.stemAt(0.28 + n * 0.25), [0.34, 0.24, 0.14], ctx.genome.world ? 0.15 : 0.48)
        m.skin(0.25, 0.22).ink(skin, 0.6 + 0.4 * v).glow()
      },
    })
  }
  // Fine glowing halo hairs bristling over the fuzzy kiwi skin!
  const nH = ctx.count(36) + 18
  for (let i = 0; i < nH; i++) {
    const t = mix(0.1, 0.9, (i + 0.5) / nH), a = i * GOLDEN + seed * 3, b = t * Math.PI, sb = Math.sin(b)
    if (split > 0.3 && t > 0.56) continue // keep the exposed emerald starburst window crisp
    const p = [Math.cos(a) * sb * 0.86, -Math.cos(b) * 1.22, Math.sin(a) * sb * 0.86], dir = norm([Math.cos(a) * sb, -Math.cos(b) * 0.7, Math.sin(a) * sb])
    turned(m, p, dir, 0.022, [[0, 0], [1, 0.4], [0, 8.5]], {
      sides: 3, paint: v => m.skin(0.7, 0.4).ink(pal.threadAt(0.3 + v * 0.6)).glow(pal.glow, v * v * (0.38 + ripe * 0.52) * lit),
    })
  }
}

export function buildKiwi(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ arch: 3, bower: 2.5, spiral: 2.2, cascade: 2.2 }))
  const r0 = clamp(H * g.girth, H * 0.018, H * 0.042), ripe = ripenessOf(ctx, 0.8), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), vines = []

  if (plan === 'spiral') {
    for (let s = 0; s < 2; s++) {
      const N = 22, pts = Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N, a = a0 + s * Math.PI + t * TAU * 1.8, rad = H * mix(0.14, 0.06, t)
        return [Math.cos(a) * rad, t * H * 0.92, Math.sin(a) * rad]
      })
      const v = limbOf(G, pts, r0, r0 * 0.42, 0, null); vines.push(v)
      for (let k = 0; k < 3; k++) {
        const nd = G.at(v, mix(0.4, 0.9, k / 2)), az = a0 + s * Math.PI + k * 2.2
        vines.push(G.limb(nd.p, outDir(az, 1.15), H * rng.range(0.32, 0.48), { r0: nd.r * 0.62, r1: r0 * 0.22, steps: 8, wander: 0.45, rise: -0.25, depth: 1, from: nd, tip: true }))
      }
    }
  } else if (plan === 'bower') {
    for (let i = 0; i < 4; i++) {
      const a = a0 + i / 4 * TAU, out = [Math.cos(a), 0, Math.sin(a)], span = H * 0.42
      const pts = curve([mul(out, span), add(mul(out, span * 0.9), [0, H * 0.58, 0]), add(mul(out, span * 0.2), [0, H * 0.92, 0]), mul(out, -span * 0.2).map((v, k) => k === 1 ? H * 0.85 : v)], 16)
      vines.push(limbOf(G, pts, r0 * 1.05, r0 * 0.36, 0, null))
    }
  } else if (plan === 'cascade') {
    const trunk = G.limb([0, 0, 0], outDir(a0, 0.38), H * 0.72, { r0: r0 * 1.4, r1: r0 * 0.65, steps: 12, wander: 0.45, flare: 1, tip: false })
    const top = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < 5; i++) {
      const a = a0 + ((i / 4) - 0.5) * 1.9, side = [-Math.sin(a), 0, Math.cos(a)]
      vines.push(G.limb(top.p, outDir(a, 0.72), H * rng.range(0.48, 0.68), { r0: top.r * 0.52, r1: r0 * 0.22, steps: 10, wander: 0.38, bend: [mul(side, -1), -1.55], depth: 1, from: top, tip: true }))
    }
  } else {
    const span = H * 0.44, out = [Math.cos(a0), 0, Math.sin(a0)], side = [-Math.sin(a0), 0, Math.cos(a0)]
    for (const s of [-1, 1]) {
      const pts = curve([mul(out, s * span), add(mul(out, s * span * 0.95), [0, H * 0.56, 0]), add(mul(out, s * span * 0.32), add(mul(side, s * H * 0.05), [0, H * 0.92, 0])), [0, H * 0.9, 0]], 16)
      const v = limbOf(G, pts, r0 * 1.15, r0 * 0.48, 0, null); vines.push(v)
      for (let k = 0; k < 2; k++) {
        const nd = G.at(v, mix(0.45, 0.85, k)), az = a0 + (k ? 1.1 : -1.1)
        vines.push(G.limb(nd.p, outDir(az, 1.2), H * rng.range(0.32, 0.45), { r0: nd.r * 0.6, r1: r0 * 0.22, steps: 8, wander: 0.42, rise: -0.22, depth: 1, from: nd, tip: true }))
      }
    }
  }
  const sk = G.done()
  for (const l of sk.limbs) for (const q of l.nodes) if (q.p[1] < H * 0.14 && q.t > 0.25) q.p = [q.p[0], H * 0.14, q.p[2]]
  groundRoots(ctx, m, sk)
  barkLimbs(ctx, m, sk.limbs, { ribs: 6, dark: 0.72, glow: 0.12 })

  // Broad rounded heart-shaped kiwi leaves & glowing tendrils
  const leafSz = H * 0.15
  for (const v of vines) {
    const step = Math.max(2, Math.floor(v.nodes.length / 4))
    for (let j = 2; j < v.nodes.length; j += step) {
      const nd = v.nodes[j], out = norm([nd.p[0] || 0.1, 0.85, nd.p[2] || 0.1]), side = perp(out)
      m.bind(nd.flex, nd.phase)
      lobedLeaf(ctx, m, safeFrame(mad(nd.p, out, nd.r * 0.35), norm(add(out, mul(side, j % 2 ? 0.45 : -0.45))), side), leafSz * rng.range(0.75, 1.15), { lobes: 1, depth: 0.12, cup: 0.24, glow: 0.2, ph: nd.phase + j * 0.1, pin: [nd.p, UP] })
      if (j % 4 === 0) coilTendril(ctx, m, mad(nd.p, UP, nd.r * 0.6), norm(add(side, [0, 0.6, 0])), H * 0.13, r0 * 0.12, nd.flex, nd.phase + j * 0.11)
    }
  }

  // Haloed fuzzy kiwis hanging beneath the liana vines, ripest split to show their radiant emerald starburst
  const want = clamp(Math.round((g.crop ?? 14) * Math.max(0.4, ctx.detail)), 5, 20)
  const R0 = H * 0.044 * sz, placed = [], spots = []
  for (const v of vines) for (let j = 2; j < v.nodes.length - 1; j++) {
    const nd = v.nodes[j]
    if (nd.p[1] > H * 0.24) spots.push({ nd, limb: v, score: rng.next() })
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const r = R0 * rng.range(0.8, 1.18), sl = r * rng.range(1.1, 2.1), attachP = mad(nd.p, DOWN, nd.r * 0.85)
    const c = add(attachP, [rng.range(-0.2, 0.2) * r, -(sl + r * 1.25), rng.range(-0.2, 0.2) * r])
    if (!fruitFits(c, r * 1.5, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + r })) continue
    placed.push({ c, r: r * 1.5 })
    const ph = rng.next(), kRipe = clamp(ripe + rng.range(-0.22, 0.18), 0.2, 1)
    const face = norm([c[0] || 0.2, 0.15, c[2] || 0.2]) // turn the open emerald starburst outward toward the viewer!
    hangFruit(m, attachP, DOWN, nd.flex, nd.phase, sl + r * 2.6, Math.min((sl + r * 2.2) * 0.3, H * 0.04), ph, () => {
      const split = kRipe > 0.72, top = add(c, [0, r * (split ? 0.8 : 1.05), 0])
      sealedTube(m, [nd.p, attachP, top], { sides: 4, keepRoot: true, radius: () => r * 0.1, paint: () => m.skin(0.3, 0.4).ink(pal.stemAt(0.65)).glow() })
      m.at(safeFrame(c, split ? face : UP), r).anchor(attachP, DOWN)
      drawHaloKiwi(ctx, m, kRipe, ph * 17)
      m.at()
      if (kRipe > 0.72) nectarDrop(ctx, m, add(c, [0, -r * 0.84, 0]), DOWN, r * 0.15 * smooth(0.72, 1, kRipe))
    })
  }
  m.at()
}
