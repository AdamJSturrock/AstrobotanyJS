// Tropical & desert fruit families: banana (Archhands), pineapple (Crownbracts), coconut (Skyhusks), dragonfruit (Flamecales), durian (Thornvaults).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { limbTube } from './stems.js'
import {
  barkLimbs, cleanPath, CLOSED_BALL, CLOSED_DROP, CLOSED_SEED, CLOSED_SPIKE, DOWN, foot, fruitFits,
  groundRoots, hangFruit, leafRosette, limbOf, mixc, nectarDrop, outDir, ripenessOf, ripeTone,
  safeFrame, seal, sealedTube, sitFruit, splitHull, tint, UP,
} from './fruits-core.js'

// ---------------------------------------------------------------------------
// 6. ARCHHANDS (fruitbanana) — giant banana herb, paddle leaves, tiered hands & glowing heart
// ---------------------------------------------------------------------------
function bananaFrond(ctx, m, base, az, L, W, flex, ph, seed) {
  const { pal, lit } = ctx, out = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)]
  const N = ctx.k(16, 8), pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = L * t * 0.94, y = L * (0.48 * Math.sin(t * Math.PI * 0.72) - 0.14 * t * t * t)
    pts.push(add(base, add(mul(out, r), [0, y, 0])))
  }
  const fs = frames(pts), at = t => fs[Math.round(clamp(t) * N)]
  // Stout midrib as stem (part = 0)
  m.at()
  sealedTube(m, pts, {
    sides: ctx.sides(6), keepRoot: true, cap: 'point',
    radius: t => W * 0.09 * (1.2 - t * 0.92),
    paint: t => { const f = at(t); m.root(f.o, UP, false).bind(flex, ph).flex(L * 0.14, t, ph).skin(0.45, 0.55).ink(pal.leafAt(0.18 + t * 0.45)).glow(pal.glow, t * 0.25 * lit) },
  })
  // Broad split paddle blade as stem pivoted along the midrib so crossing fronds never slip
  const nu = ctx.k(8, 4), nv = ctx.k(20, 9)
  surface(m, nu, nv, (u, v) => {
    const f = at(v), s = (u - 0.5) * 2, ax = Math.abs(s)
    const env = smooth(0.08, 0.24, v) * Math.max(0, Math.sin(Math.PI * clamp((v - 0.04) / 0.96))) ** 0.52
    // Authentic wind-split notches cut into the banana blade margin
    const slit = smooth(0.86, 0.99, Math.abs(Math.sin(v * 23 + seed * 7 + (s > 0 ? 0 : 1.7)))) * smooth(0.35, 0.95, ax)
    const w = W * 0.5 * env * (1 - slit * 0.55)
    const droop = -ax * ax * w * 0.34
    return add(f.o, add(mul(side, s * w), [0, droop, 0]))
  }, {
    thin: true,
    paint: (u, v) => {
      const f = at(v), x = Math.abs(u - 0.5) * 2, mid = 1 - smooth(0, 0.18, x)
      const rib = Math.abs(Math.sin(v * 44)) ** 12 * (1 - x * 0.4)
      m.root(f.o, UP, false).bind(flex, ph).flex(L * 0.14, v, ph).skin(0.7, 0.65).ink(tint(pal.leafAt(clamp(0.2 + v * 0.48 + x * 0.16)), 0.84 + 0.16 * mid), 0.65 + 0.35 * v).glow(pal.glow, (mid * 0.38 + rib * 0.18) * lit)
    },
  })
}

function drawBananaFinger(ctx, m, o, outDir0, L, r, ripe, peeled, seed) {
  const { pal, lit } = ctx, N = ctx.k(9, 5), pts = []
  let p = o, d = norm(add(mul(outDir0, 0.96), [0, -0.28, 0]))
  for (let i = 0; i <= N; i++) {
    pts.push(p); p = mad(p, d, L / N)
    d = norm(steer(d, UP, 0.15 * (0.4 + i / N))) // gentle banana crescent curve clear of the hand above
  }
  const fs = frames(pts), t0 = m.solid.length
  tube(m, fs, {
    sides: ctx.sides(6), keepRoot: true, cap: 'point',
    radius: t => t < 0.01 ? 0 : r * Math.sin(Math.PI * clamp(0.1 + t * 0.88)) ** 0.52 * (1 - smooth(0.84, 1, t) * 0.65),
    section: a => 1 + 0.12 * Math.cos(a * 5), // iconic 5-angled banana cross-section
    paint: (t, a) => {
      const ridge = Math.max(0, Math.cos(a * 5)) ** 4
      const tipGlow = smooth(0.7, 1, t) * (peeled ? 0.85 : 0.35 * ripe)
      const col = mixc(ripeTone(pal, ripe, t, 0.55), pal.tip, peeled ? smooth(0.65, 0.92, t) * 0.85 : ridge * 0.25)
      m.skin(0.45 + ridge * 0.35, 0.8, 0.12).ink(col, 0.65 + 0.35 * t).glow(ridge > 0.4 ? pal.glow : pal.glow2, (ridge * 0.48 * ripe + tipGlow) * lit)
    },
  })
  seal(m, t0)
  // Ripest fingers peel back 3 curling glowing strips near the tip
  if (peeled) {
    const e = fs[Math.round(N * 0.72)]
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + seed, rad = add(mul(e.x, Math.cos(a)), mul(e.z, Math.sin(a))), side = cross(e.y, rad)
      surface(m, 2, 4, (u, v) => {
        const s = (u - 0.5) * 2, w = r * 0.68 * (1 - v * 0.55)
        const reach = r * (0.85 + v * 1.45), back = r * (v * 0.4 - v * v * 1.9)
        return add(e.o, add(mul(rad, reach), add(mul(e.y, back), mul(side, s * w))))
      }, {
        thin: true,
        paint: (u, v) => m.skin(0.6, 0.75).ink(mixc(ripeTone(pal, ripe, 0.7, 0.6), pal.tip, 0.35)).glow(pal.glow, v * 0.45 * lit),
      })
    }
  }
}

function bananaStem(ctx, m, base, H, r0, az, bunchAz, ripe, sz, ph) {
  const { rng, pal, lit } = ctx, hTrunk = H * 0.62
  const pts = curve([base, add(base, [Math.cos(az) * H * 0.03, hTrunk * 0.5, Math.sin(az) * H * 0.03]), add(base, [Math.cos(az) * H * 0.05, hTrunk, Math.sin(az) * H * 0.05])], ctx.k(12, 6))
  const fs = frames(pts), top = pts[pts.length - 1]
  // Clasping leaf-sheath pseudostem (part = 0 stem)
  m.at()
  sealedTube(m, fs, {
    sides: ctx.sides(12), keepRoot: true,
    radius: t => r0 * mix(1.22, 0.68, t) * (1 + 0.08 * Math.sin(t * 26)),
    section: (a, t) => 1 + 0.05 * Math.sin(a * 5 + t * 6),
    paint: (t, a, p) => {
      const f = fs[Math.round(t * (fs.length - 1))], seam = smooth(0.85, 0.99, Math.abs(Math.sin(t * 18 + a * 0.5)))
      m.root(f.o, UP, false).bind(t * 0.25, ph).flex(0).skin(0.35, 0.5).ink(mixc(pal.stemAt(0.18 + t * 0.55), pal.leafAt(0.45), 0.45 + seam * 0.25), ctx.ground(p)).glow(pal.glow, seam * 0.25 * lit)
    },
  })
  // Spiral crown of giant split paddle leaves
  const nL = ctx.count(7) + 4
  for (let i = 0; i < nL; i++) {
    const a = az + i * GOLDEN + 0.5, l = H * rng.range(0.48, 0.68), w = l * rng.range(0.28, 0.38)
    bananaFrond(ctx, m, add(top, [0, -H * 0.06 * (i / nL), 0]), a, l, w, 0.28, (ph + i * 0.08) % 1, i * 1.3 + az)
  }
  // Arching banana fruiting rachis emerging from the crown top and curving straight down
  const bOut = [Math.cos(bunchAz), 0, Math.sin(bunchAz)], reach = H * 0.27, drop = H * 0.48
  const rPts = curve([add(top, [0, -r0 * 0.4, 0]), add(top, add(mul(bOut, reach * 0.45), [0, H * 0.08, 0])), add(top, add(mul(bOut, reach), [0, -drop * 0.2, 0])), add(top, add(mul(bOut, reach * 1.04), [0, -drop, 0]))], ctx.k(18, 9))
  const rfs = frames(rPts)
  m.at()
  sealedTube(m, rfs, {
    sides: ctx.sides(7), keepRoot: true,
    radius: t => r0 * mix(0.26, 0.12, t),
    paint: t => { const f = rfs[Math.round(t * (rfs.length - 1))]; m.root(f.o, UP, false).bind(0.25 + t * 0.12, ph).flex(0).skin(0.35, 0.55).ink(pal.stemAt(0.4 + t * 0.45)).glow(pal.glow, t * 0.3 * lit) },
  })
  // Tiered hands of curved 5-angled bananas spaced cleanly along the hanging rachis
  const hands = 4, fLen = H * 0.076 * sz, fRad = fLen * 0.18
  for (let h = 0; h < hands; h++) {
    const t = mix(0.34, 0.82, h / (hands - 1)), f = rfs[Math.round(t * (rfs.length - 1))]
    const hRipe = clamp(ripe + (0.45 - h / hands) * 0.32, 0.15, 1), count = Math.max(4, Math.round(mix(7, 5, h / hands)))
    const aBase = bunchAz + (h % 2 ? 0.45 : -0.45)
    sitFruit(m, f.o, UP, 0.25 + t * 0.12, ph, () => {
      for (let k = 0; k < count; k++) {
        const ang = aBase + ((k / Math.max(1, count - 1)) - 0.5) * 2.1, dir = [Math.cos(ang), 0, Math.sin(ang)]
        const peeled = h === 0 && hRipe > 0.72 && k % 2 === 0
        drawBananaFinger(ctx, m, mad(f.o, dir, r0 * 0.05), dir, fLen * mix(1.06, 0.84, h / hands), fRad, hRipe, peeled, h * 5 + k)
      }
    })
  }
  // Iconic terminal teardrop purple-red banana flower heart hanging at the bottom of the rachis
  const tip = rPts[rPts.length - 1], heartR = H * 0.042 * sz
  hangFruit(m, tip, DOWN, 0.37, ph, heartR * 3.4, Math.min(heartR * 0.7, H * 0.03), ph + 0.3, () => {
    m.at(safeFrame(add(tip, [0, -heartR * 1.4, 0]), UP), heartR).anchor(tip, DOWN)
    surface(m, ctx.k(14, 8), ctx.k(10, 5), (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const scale = 1 + 0.07 * Math.cos(a * 6 + v * 12) * sb
      const r = sb * (0.95 - 0.38 * (1 - v)) * scale
      return [Math.cos(a) * r, -Math.cos(b) * 1.65, Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const edge = smooth(0.65, 1, Math.abs(Math.cos(u * TAU * 3 + v * 6)))
        m.skin(0.55, 0.75, 0.15).ink(mixc(pal.throat, pal.disc, v * 0.55 + edge * 0.3)).glow(pal.glow2, (0.25 + edge * 0.4 + smooth(0.25, 0, v) * 0.55) * lit)
      },
    })
    nectarDrop(ctx, m, [0, -1.62, 0], DOWN, 0.26 * (0.4 + ripe * 0.6))
    m.at()
  })
}

export function buildBanana(ctx, m) {
  ctx.fruited = true
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ arch: 3, clump: 2.6, twin: 2.2, tall: 2 }))
  const r0 = clamp(H * g.girth, H * 0.035, H * 0.072), ripe = ripenessOf(ctx, 0.78), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU)
  groundRoots(ctx, m, foot(r0 * 1.8))

  if (plan === 'clump') {
    bananaStem(ctx, m, [0, 0, 0], H, r0, a0, a0 + 0.6, ripe, sz, 0.1)
    for (let i = 0; i < 2; i++) {
      const a = a0 + 2.2 + i * 2.1, d = r0 * 2.4
      bananaStem(ctx, m, [Math.cos(a) * d, 0, Math.sin(a) * d], H * rng.range(0.58, 0.78), r0 * 0.75, a, a + 0.4, clamp(ripe - 0.15, 0.2, 1), sz * 0.85, 0.4 + i * 0.3)
    }
  } else if (plan === 'twin') {
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI + rng.range(-0.3, 0.3), d = r0 * 1.5
      bananaStem(ctx, m, [Math.cos(a) * d, 0, Math.sin(a) * d], H * (i ? 0.82 : 1), r0 * (i ? 0.85 : 1), a, a + (i ? -0.5 : 0.5), ripe, sz, 0.15 + i * 0.5)
    }
  } else {
    bananaStem(ctx, m, [0, 0, 0], H * (plan === 'tall' ? 1.06 : 0.96), r0, a0, a0 + 0.4, ripe, sz * (plan === 'tall' ? 1.08 : 1), 0.1)
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 7. CROWNBRACTS (fruitpineapple) — sword rosette, Fibonacci diamond-eyed pineapple & crown tuft
// ---------------------------------------------------------------------------
function swordLeaf(ctx, m, base, az, tilt, L, W, flex, ph, asStem, pin) {
  const { pal, lit } = ctx, out = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)]
  const N = ctx.k(10, 5), pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = L * Math.sin(tilt) * t + L * 0.22 * t * t
    const y = Math.max(0.004, L * Math.cos(tilt) * t - L * 0.32 * t * t * Math.sin(tilt))
    pts.push(add(base, add(mul(out, r), [0, y, 0])))
  }
  const at = v => pts[Math.min(N, Math.round(clamp(v) * N))]
  m.at()
  if (pin) m.anchor(pin[0], pin[1])
  surface(m, 4, N, (u, v) => {
    const p = at(v), s = (u - 0.5) * 2, ax = Math.abs(s)
    const saw = 1 + 0.14 * Math.sin(v * 38) * smooth(0.1, 0.85, v)
    const w = W * 0.5 * (1 - v ** 1.45) * (0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, v * 1.15))) * saw
    return add(p, add(mul(side, s * w), [0, ax * ax * w * 0.42, 0]))
  }, {
    thin: true,
    paint: (u, v) => {
      const x = Math.abs(u - 0.5) * 2, edge = smooth(0.75, 1, x)
      if (asStem) m.root(at(v), UP, false).bind(flex, ph)
      m.flex(asStem ? L * 0.08 : 0, v, ph).skin(0.45, 0.65).ink(mixc(pal.leafAt(clamp(0.15 + v * 0.55)), pal.rim, edge * 0.45), 0.6 + 0.4 * v).glow(pal.glow, (edge * 0.35 + smooth(0.8, 1, v) * 0.5) * lit)
    },
  })
}

function drawPineappleHead(ctx, m, base, axis, R, ripe, ph, flex) {
  const { pal, lit } = ctx, f = safeFrame(base, axis), H = R * 2.55
  sitFruit(m, base, axis, flex, ph, () => {
    m.at(f, R).anchor(base, axis)
    // Watertight diamond-eyed Fibonacci pineapple body (21x13 spiral pattern)
    const nu = ctx.k(36, 14), nv = ctx.k(20, 9), eyesU = 8, eyesV = 10
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const d1 = Math.sin(a * eyesU + v * eyesV * Math.PI), d2 = Math.sin(a * eyesU - v * eyesV * Math.PI)
      const cell = Math.abs(d1 * d2), hexBump = cell ** 0.55
      const r = (0.84 + 0.2 * hexBump) * (0.92 + 0.14 * Math.sin(b) ** 0.6)
      return [Math.cos(a) * sb * r, 1.24 - Math.cos(b) * 1.28, Math.sin(a) * sb * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const a = u * TAU, d1 = Math.sin(a * eyesU + v * eyesV * Math.PI), d2 = Math.sin(a * eyesU - v * eyesV * Math.PI)
        const cell = Math.abs(d1 * d2), fissure = smooth(0.28, 0.03, cell), lens = smooth(0.75, 0.98, cell)
        const baseCol = ripeTone(pal, ripe, 1 - v, cell * 0.7)
        const col = mixc(mixc(baseCol, pal.tip, lens * 0.75), pal.throat, fissure * 0.65)
        m.skin(0.35 + lens * 0.55, 0.78, 0.22).ink(col, 0.55 + 0.45 * smooth(0, 0.7, v)).glow(lens > 0.35 ? pal.glow2 : pal.glow, (fissure * (0.25 + ripe * 0.7) + lens * (0.35 + ripe * 0.6)) * lit)
      },
    })
    // Pointed glowing scale-bracts rising out of the diamond eyes along Fibonacci spirals
    const nBr = ctx.count(30) + 14
    for (let i = 0; i < nBr; i++) {
      const t = mix(0.14, 0.88, (i + 0.5) / nBr), a = i * GOLDEN, b = t * Math.PI, r = Math.sin(b) * 0.94
      const p = [Math.cos(a) * r, 1.24 - Math.cos(b) * 1.28, Math.sin(a) * r]
      const dir = norm([Math.cos(a) * 0.65, 0.85, Math.sin(a) * 0.65])
      turned(m, mad(p, dir, -0.06), dir, 0.11, CLOSED_SPIKE, {
        sides: 3, paint: v => m.skin(0.4, 0.65).ink(mixc(pal.leafAt(0.4), pal.tip, v)).glow(pal.glow, v * v * (0.35 + ripe * 0.55) * lit),
      })
    }
    // Iconic spiky crown tuft of sword leaves bursting from the top of the pineapple (sharing its pivot!)
    const crownTop = mad(base, f.y, H * 0.96), nC = ctx.count(13) + 7
    for (let i = 0; i < nC; i++) {
      const q = i / nC, a = i * GOLDEN, tilt = mix(0.15, 1.05, q), L = R * mix(1.55, 0.72, q)
      swordLeaf(ctx, m, crownTop, a, tilt, L, R * 0.28, flex, ph, false, [base, axis])
    }
    m.at()
  })
}

export function buildPineapple(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ single: 3, cluster: 2.5, tall: 2.2, twin: 2 }))
  const ripe = ripenessOf(ctx, 0.82), sz = clamp(g.fruitSize ?? 1, 0.55, 1.6), a0 = rng.range(0, TAU)
  groundRoots(ctx, m, foot(H * 0.12))

  const rosette = (center, scale, ph) => {
    const n = ctx.count(22) + 12, stalkH = H * (plan === 'tall' ? 0.42 : 0.26) * scale, fruitR = H * 0.155 * scale * sz
    // Dense basal sword-leaf rosette built as part = 0 stems so crossing swords never slip
    for (let i = 0; i < n; i++) {
      const q = i / n, a = a0 + i * GOLDEN, tilt = mix(0.32, 1.38, q), L = H * mix(0.45, 0.72, q) * scale * rng.range(0.88, 1.12)
      swordLeaf(ctx, m, add(center, [Math.cos(a) * H * 0.03 * scale, H * 0.01, Math.sin(a) * H * 0.03 * scale]), a, tilt, L, H * 0.068 * scale, 0.06, (ph + i * 0.04) % 1, true, null)
    }
    // Central stalk rising out of the rosette heart
    const top = add(center, [0, stalkH, 0])
    m.at()
    sealedTube(m, [center, add(center, [0, stalkH * 0.5, 0]), top], {
      sides: ctx.sides(8), keepRoot: true,
      radius: t => H * 0.044 * scale * (1.15 - t * 0.22),
      paint: t => m.root([center[0], center[1] + stalkH * t, center[2]], UP, false).bind(t * 0.12, ph).flex(0).skin(0.35, 0.45).ink(pal.stemAt(0.25 + t * 0.5)).glow(),
    })
    drawPineappleHead(ctx, m, top, norm([rng.range(-0.1, 0.1), 1, rng.range(-0.1, 0.1)]), fruitR, ripe, ph, 0.12)
  }

  if (plan === 'cluster') {
    rosette([0, 0, 0], 1, 0.1)
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * 2.8 + 0.7, d = H * 0.34
      rosette([Math.cos(a) * d, 0, Math.sin(a) * d], rng.range(0.55, 0.68), 0.4 + i * 0.3)
    }
  } else if (plan === 'twin') {
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI, d = H * 0.2
      rosette([Math.cos(a) * d, 0, Math.sin(a) * d], i ? 0.8 : 0.96, 0.15 + i * 0.45)
    }
  } else {
    rosette([0, 0, 0], 1, 0.1)
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 8. SKYHUSKS (fruitcoconut) — curved ringed palm, arching feather fronds & glowing-eyed coconuts
// ---------------------------------------------------------------------------
function palmFrond(ctx, m, crown, az, L, flex, ph, droop) {
  const { pal, lit } = ctx, out = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)]
  const N = ctx.k(14, 7), pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = L * t * 0.94, y = L * (0.44 * Math.sin(t * Math.PI * 0.72) - droop * t * t)
    pts.push(add(crown, add(mul(out, r), [0, y, 0])))
  }
  const fs = frames(pts), at = t => fs[Math.round(clamp(t) * N)]
  m.at()
  sealedTube(m, pts, {
    sides: ctx.sides(5), keepRoot: true, cap: 'point',
    radius: t => L * 0.015 * (1.2 - t * 0.85),
    paint: t => { const f = at(t); m.root(f.o, UP, false).bind(flex, ph).flex(L * 0.12, t, ph).skin(0.35, 0.45).ink(pal.stemAt(0.45 + t * 0.45)).glow() },
  })
  // Pinnate feather leaflets along both sides of the rachis, pivoted on the rachis as stems so fronds never slip
  const pairs = ctx.count(15) + 8
  for (let i = 1; i <= pairs; i++) {
    const t = mix(0.14, 0.96, i / pairs), f = at(t), env = Math.sin(Math.PI * t) ** 0.55
    const lLen = L * 0.25 * env, lW = L * 0.022
    for (const sg of [-1, 1]) {
      const ld = norm(add(mul(side, sg * 0.82), add(mul(f.y, 0.42), [0, -0.42, 0]))), sSide = cross(ld, UP)
      surface(m, 2, 4, (u, v) => {
        const sx = (u - 0.5) * 2, w = lW * Math.sin(Math.PI * (0.1 + v * 0.9)) ** 0.7 * (1 - v * 0.4)
        return add(f.o, add(mul(ld, v * lLen), add(mul(sSide, sx * w), [0, -v * v * lLen * 0.28, 0])))
      }, {
        thin: true,
        paint: (u, v) => m.root(f.o, UP, false).bind(flex, ph).flex(L * 0.12, t, ph).skin(0.62, 0.58).ink(pal.leafAt(clamp(0.18 + t * 0.4 + v * 0.3)), 0.65 + 0.35 * v).glow(pal.glow, smooth(0.65, 1, v) * 0.22 * lit),
      })
    }
  }
}

function drawSkyCoconut(ctx, m, ripe, seed, dropLen) {
  const { pal, lit } = ctx, open = smooth(0.42, 1, ripe), nu = ctx.k(18, 9), nv = ctx.k(12, 6)
  // Unmistakable 3-sided rounded-triangular coconut husk with 3 glowing "eyes" near the lower end
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const tri = 1 + 0.11 * Math.cos(a * 3 + seed) * sb
    const ridge = Math.abs(Math.sin(a * 1.5 + seed * 0.5)) ** 10 * open * sb
    const k = tri * (1 - ridge * 0.12)
    return [Math.cos(a) * sb * k * 0.92, -Math.cos(b) * 1.24, Math.sin(a) * sb * k * 0.92]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU, b = v * Math.PI
      const seam = Math.abs(Math.sin(a * 1.5 + seed * 0.5)) ** 14 * open * Math.sin(b)
      // Three luminous "coconut eyes" clustered near the lower end
      let eye = 0
      for (let e = 0; e < 3; e++) {
        const ea = e / 3 * TAU + seed, da = Math.abs(((a - ea + Math.PI) % TAU + TAU) % TAU - Math.PI)
        eye = Math.max(eye, Math.exp(-((da * 3.8) ** 2 + ((v - 0.22) * 9) ** 2)))
      }
      const husk = mixc(pal.stemAt(0.28 + v * 0.35), ripeTone(pal, ripe, v, 0.4), 0.55)
      const col = mixc(mixc(husk, pal.rim, seam * 0.7), pal.tip, eye * (0.4 + open * 0.6))
      m.skin(0.22 + (eye + seam) * 0.65, 0.4 + eye * 0.55, 0.15).ink(col, 0.55 + 0.45 * v).glow(eye > 0.3 ? pal.glow2 : pal.glow, clamp(eye * (0.45 + open * 0.55) + seam * 0.75) * lit)
    },
  })
  // Streaming glowing milky nectar thread dripping from the ripest coconut eyes
  if (open > 0.35 && dropLen > 0.4) {
    const end = [0, -1.2 - dropLen, 0]
    sealedTube(m, [[0, -1.12, 0], [0, -1.16 - dropLen * 0.5, 0], end], {
      sides: 4, keepRoot: true, radius: t => 0.048 * (1.2 - t * 0.6),
      paint: t => m.skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * t) * open * lit),
    })
    nectarDrop(ctx, m, end, DOWN, 0.18 * open)
  }
}

function coconutPalm(ctx, m, footP, H, r0, az, lean, ripe, sz, ph) {
  const { rng, pal, lit } = ctx, N = ctx.k(20, 10), pts = []
  const out = [Math.cos(az), 0, Math.sin(az)]
  for (let i = 0; i <= N; i++) {
    const t = i / N, arch = Math.sin(t * Math.PI * 0.85) * H * lean * 0.26 + t * t * H * lean * 0.14
    pts.push(add(footP, add(mul(out, arch), [0, t * H * 0.88, 0])))
  }
  const fs = frames(pts), crown = pts[pts.length - 1]
  // Curved ringed palm trunk (part = 0 stem)
  m.at()
  sealedTube(m, fs, {
    sides: ctx.sides(12), keepRoot: true,
    radius: t => r0 * mix(1.45, 0.52, t ** 0.7) * (1 + 0.07 * Math.sin(t * 78)),
    paint: (t, a, p) => {
      const f = fs[Math.round(t * N)], ring = smooth(0.75, 1, Math.sin(t * 78))
      m.root(f.o, UP, false).bind(t * 0.55, ph).flex(0).skin(0.22, 0.35).ink(ctx.mark(mixc(pal.stemAt(0.12 + t * 0.65), pal.rim, ring * 0.24), p, t), ctx.ground(p)).glow(pal.glow, ring * 0.18 * lit)
    },
  })
  // Arching crown of pinnate fronds
  const nF = ctx.count(10) + 5
  for (let i = 0; i < nF; i++) {
    const a = az + i * GOLDEN, upper = i < nF * 0.45
    palmFrond(ctx, m, add(crown, [0, upper ? r0 * 0.15 : -r0 * 0.15, 0]), a, H * rng.range(0.32, 0.44), 0.55, (ph + i * 0.07) % 1, upper ? 0.12 : 0.32)
  }
  // Heavy tight clutch of 3-ridged glowing coconuts sharing one crown-collar pivot so touching husks move as one
  const nC = ctx.count(5) + 4, R = H * 0.042 * sz, under = add(crown, [0, -r0 * 1.15, 0])
  hangFruit(m, under, DOWN, 0.52, ph, R * 6.5, Math.min(R * 0.85, H * 0.04), (ph + 0.15) % 1, () => {
    for (let i = 0; i < nC; i++) {
      const row = i < 5 ? 0 : 1, a = az + i * GOLDEN, rad = r0 * 0.78 + R * (row ? 1.65 : 1.12)
      const c = add(under, [Math.cos(a) * rad, -R * (1.25 + row * 1.85), Math.sin(a) * rad])
      const cRipe = clamp(ripe + rng.range(-0.22, 0.18), 0.15, 1), dropLen = i % 2 === 0 ? rng.range(1.2, 2.6) : 0
      const dirUp = norm(sub(under, c)), top = mad(c, dirUp, R * 1.05)
      sealedTube(m, [under, lerp(under, top, 0.5), top], { sides: 5, keepRoot: true, radius: () => R * 0.15, paint: () => m.skin(0.25, 0.35).ink(pal.stemAt(0.6)).glow() })
      m.at(safeFrame(c, dirUp), R).anchor(under, DOWN)
      drawSkyCoconut(ctx, m, cRipe, i * 2.3 + az, dropLen)
      m.at()
    }
  })
}

export function buildCoconut(ctx, m) {
  ctx.fruited = true
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ leaning: 3, twin: 2.4, grove: 2.2, tall: 2 }))
  const r0 = clamp(H * g.girth, H * 0.018, H * 0.036), ripe = ripenessOf(ctx, 0.8), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU)
  groundRoots(ctx, m, foot(r0 * 2.2))

  if (plan === 'twin') {
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI + rng.range(-0.35, 0.35)
      coconutPalm(ctx, m, [Math.cos(a) * r0 * 1.2, 0, Math.sin(a) * r0 * 1.2], H * (i ? 0.82 : 1), r0 * (i ? 0.86 : 1), a, rng.range(0.45, 0.85), ripe, sz, 0.1 + i * 0.5)
    }
  } else if (plan === 'grove') {
    for (let i = 0; i < 3; i++) {
      const a = a0 + i / 3 * TAU + rng.range(-0.25, 0.25), sc = [1, 0.78, 0.62][i]
      coconutPalm(ctx, m, [Math.cos(a) * r0 * 2.2, 0, Math.sin(a) * r0 * 2.2], H * sc, r0 * (0.75 + sc * 0.25), a, rng.range(0.4, 0.9), ripe, sz * (0.8 + sc * 0.2), i / 3)
    }
  } else {
    coconutPalm(ctx, m, [0, 0, 0], H, r0, a0, plan === 'tall' ? rng.range(0.15, 0.35) : rng.range(0.55, 0.95), ripe, sz, 0.1)
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 9. FLAMECALES (fruitdragonfruit) — 3-winged cactus fountain & glowing flame-scaled dragonfruits
// ---------------------------------------------------------------------------
function drawDragonfruit(ctx, m, ripe, seed) {
  const { pal, lit } = ctx, split = smooth(0.58, 1, ripe), nu = ctx.k(22, 10), nv = ctx.k(12, 6)
  // Oval crimson/magenta body; ripest fruits split open along the front to expose starry white flesh + black seeds
  if (split > 0.32) {
    splitHull(m, nu, nv, 4, 8, {
      openAngle: mix(0.45, 1.05, split), thick: 0.16, stretch: 1.28,
      paint: ({ zone, s, a, p }) => {
        if (zone === 0) m.skin(0.45, 0.75, 0.12).ink(ripeTone(pal, ripe, s, 0.5 + 0.5 * Math.cos(a + seed)), 0.65 + 0.35 * s).glow(pal.glow, 0.15 * ripe * lit)
        else if (zone === 1) m.skin(0.65, 0.85).ink(mixc(pal.disc, pal.tip, s)).glow(pal.glow, 0.45 * lit)
        else {
          // Starry glowing opalescent-white flesh speckled with jet-black dragonfruit seeds!
          const [c1] = cells(p[0] * 11 + seed * 7, p[1] * 11, p[2] * 11), blackSeed = smooth(0.24, 0.12, c1)
          const flesh = mixc(pal.tip, [0.95, 0.97, 1], 0.55)
          m.skin(0.88 * (1 - blackSeed), 0.95, 0.2).ink(mixc(flesh, [0.02, 0.02, 0.03], blackSeed), 0.85).glow(pal.glow2, (1 - blackSeed) * 0.88 * split * lit)
        }
      },
    })
  } else {
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      return [Math.cos(a) * sb * 0.96, -Math.cos(b) * 1.28, Math.sin(a) * sb * 0.96]
    }, {
      loop: true,
      paint: (u, v) => m.skin(0.45, 0.75, 0.12).ink(ripeTone(pal, ripe, v, 0.5 + 0.5 * Math.cos(u * TAU + seed)), 0.6 + 0.4 * v).glow(pal.glow, 0.14 * ripe * lit),
    })
  }
  // Sweeping upturned flame-scales flaring off the skin with blazing neon-green/cyan curling tips!
  const nS = ctx.count(14) + 10
  for (let i = 0; i < nS; i++) {
    const t = mix(0.14, 0.86, (i + 0.5) / nS), a = i * GOLDEN + seed * 3, b = t * Math.PI
    if (split > 0.32 && t > 0.58) continue // keep the split mouth clear
    const r0 = Math.sin(b) * 0.92, y0 = -Math.cos(b) * 1.24, out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
    const L = 0.72 * (0.7 + 0.5 * Math.sin(b))
    surface(m, 3, 5, (u, v) => {
      const s = (u - 0.5) * 2, w = 0.28 * Math.sin(Math.PI * (0.1 + v * 0.88)) ** 0.7 * (1 - v * 0.45)
      const reach = r0 + v * L * 0.62 + v * v * L * 0.28, lift = y0 + v * L * 0.72 - v * v * L * 0.18
      return [out[0] * reach + side[0] * s * w, lift, out[2] * reach + side[2] * s * w]
    }, {
      thin: true,
      paint: (u, v) => {
        const tip = smooth(0.45, 1, v)
        const col = mixc(ripeTone(pal, ripe, t, 0.6), pal.leafAt(0.75), tip * 0.85)
        m.skin(0.55 + tip * 0.3, 0.75).ink(col, 0.65 + 0.35 * v).glow(pal.glow, (0.12 + tip * 0.82) * lit)
      },
    })
  }
}

export function buildDragonfruit(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ fountain: 3, arch: 2.5, column: 2.2, sprawl: 2.2 }))
  const r0 = clamp(H * g.girth, H * 0.024, H * 0.052), ripe = ripenessOf(ctx, 0.82), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), arms = clamp(Math.round(g.arms ?? 7), 4, 11)
  const cactusLimbs = []

  if (plan === 'fountain' || plan === 'column') {
    const trunk = G.limb([0, 0, 0], outDir(a0, 0.1), H * (plan === 'column' ? 0.9 : 0.68), { r0: r0 * 1.4, r1: r0 * 0.85, steps: 12, wander: 0.2, flare: 0.9, tip: false })
    const top = trunk.nodes[trunk.nodes.length - 1]
    for (let i = 0; i < arms; i++) {
      const a = a0 + i / arms * TAU + rng.range(-0.22, 0.22), side = [-Math.sin(a), 0, Math.cos(a)]
      const from = plan === 'column' ? G.at(trunk, mix(0.42, 0.96, i / arms)) : top
      const L = H * rng.range(0.45, 0.72)
      cactusLimbs.push(G.limb(from.p, outDir(a, 0.58), L, { r0: r0 * 0.82, r1: r0 * 0.52, steps: 12, wander: 0.22, bend: [mul(side, -1), -2.05], depth: 1, from, tip: true }))
    }
  } else if (plan === 'arch') {
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI, out = [Math.cos(a), 0, Math.sin(a)], span = H * 0.42
      const pts = curve([mul(out, span), add(mul(out, span * 0.95), [0, H * 0.56, 0]), add(mul(out, span * 0.25), [0, H * 0.92, 0]), [0, H * 0.88, 0]], 14)
      const host = limbOf(G, pts, r0 * 1.2, r0 * 0.6, 0, null)
      for (let k = 0; k < 3; k++) {
        const nd = G.at(host, mix(0.35, 0.9, k / 2)), az = a + (k % 2 ? 1.1 : -1.1)
        const s = [-Math.sin(az), 0, Math.cos(az)]
        cactusLimbs.push(G.limb(nd.p, outDir(az, 0.8), H * rng.range(0.36, 0.58), { r0: r0 * 0.76, r1: r0 * 0.45, steps: 10, wander: 0.25, bend: [mul(s, -1), -1.65], depth: 1, from: nd, tip: true }))
      }
    }
  } else {
    for (let i = 0; i < arms; i++) {
      const a = a0 + i / arms * TAU + rng.range(-0.22, 0.22), side = [-Math.sin(a), 0, Math.cos(a)]
      cactusLimbs.push(G.limb([Math.cos(a) * r0, 0, Math.sin(a) * r0], outDir(a, rng.range(0.25, 0.65)), H * rng.range(0.65, 1.05), { r0: r0 * 0.9, r1: r0 * 0.52, steps: 14, wander: 0.24, bend: [mul(side, -1), -1.45], depth: 0, tip: true }))
    }
  }
  const sk = G.done()
  for (const l of sk.limbs) for (const q of l.nodes) if (q.p[1] < H * 0.14 && q.t > 0.25) q.p = [q.p[0], H * 0.14, q.p[2]]
  groundRoots(ctx, m, sk)

  // Woody support post (if any) + unmistakable 3-winged scalloped triangular dragonfruit cactus stems!
  for (const l of sk.limbs) {
    if (!cactusLimbs.includes(l)) { barkLimbs(ctx, m, [l], { ribs: 6, dark: 0.65, glow: 0.08 }); continue }
    m.skin(0.32, 0.55)
    limbTube(ctx, m, l, {
      sides: 15, dense: 3,
      section: (a, t) => (0.68 + 0.44 * Math.max(0, Math.cos(a * 3)) ** 1.3) * (1 + 0.16 * Math.sin(t * 28)),
      color: (t, T, a) => {
        const wing = Math.max(0, Math.cos(a * 3)) ** 3
        return mixc(pal.leafAt(clamp(0.18 + T * 0.38)), pal.rim, wing * 0.35)
      },
      glow: (t, T, a) => [pal.glow, Math.max(0, Math.cos(a * 3)) ** 6 * smooth(0.5, 1, Math.sin(t * 28)) * 0.45 * ctx.lit],
    })
  }

  // Vivid flame-scaled dragonfruits perched near the curves and hanging tips of the 3-winged cactus arms
  const R0 = H * 0.072 * sz, placed = [], want = clamp(Math.round((g.crop ?? 11) * Math.max(0.4, ctx.detail)), 4, 16)
  const spots = []
  for (const l of cactusLimbs) {
    for (const frac of [0.55, 0.8, 0.96]) {
      const nd = l.nodes[Math.min(l.nodes.length - 1, Math.round(frac * (l.nodes.length - 1)))]
      if (nd.p[1] > H * 0.18) spots.push({ nd, limb: l, score: rng.next() + frac * 0.4 })
    }
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const r = R0 * rng.range(0.78, 1.18), out = norm([nd.p[0] || 0.1, -0.35, nd.p[2] || 0.1])
    const attachP = mad(nd.p, out, nd.r * 0.85), c = mad(attachP, out, r * 1.1)
    if (!fruitFits(c, r * 1.45, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + r * 1.1 })) continue
    placed.push({ c, r: r * 1.45 })
    const fRipe = clamp(ripe + rng.range(-0.22, 0.18), 0.2, 1), ph = rng.next()
    const ax = norm(add(mul(out, 0.72), [0, -0.68, 0]))
    sitFruit(m, attachP, ax, nd.flex, nd.phase, () => {
      sealedTube(m, [nd.p, attachP, mad(c, mul(ax, -1), r * 0.8)], { sides: 5, keepRoot: true, radius: () => r * 0.18, paint: () => m.skin(0.35, 0.5).ink(pal.leafAt(0.35)).glow() })
      m.at(safeFrame(c, ax), r).anchor(attachP, ax)
      drawDragonfruit(ctx, m, fRipe, ph * 19)
      m.at()
      if (fRipe > 0.72) nectarDrop(ctx, m, add(c, [0, -r * 0.92, 0]), DOWN, r * 0.15 * smooth(0.72, 1, fRipe))
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 10. THORNVAULTS (fruitdurian) — buttressed rainforest giant with fiercely spiked ramiflorous durians
// ---------------------------------------------------------------------------
function drawSpikedDurian(ctx, m, ripe, seed) {
  const { pal, lit } = ctx, split = smooth(0.58, 1, ripe), nu = ctx.k(24, 10), nv = ctx.k(14, 7)
  // Heavy 5-lobed ovoid shell that cleaves along its 5 sutures when dead ripe, bulging with luminous custard arils
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const suture = Math.abs(Math.cos(a * 2.5)) ** 14 * sb * split
    const lobe = 1 + 0.06 * Math.cos(a * 5) * sb
    const r = lobe * (1 - suture * 0.26)
    return [Math.cos(a) * sb * r * 0.94, -Math.cos(b) * 1.24, Math.sin(a) * sb * r * 0.94]
  }, {
    loop: true,
    paint: (u, v) => {
      const a = u * TAU, suture = Math.abs(Math.cos(a * 2.5)) ** 16 * Math.sin(v * Math.PI) * split
      const shell = mixc(pal.leafAt(0.28 + v * 0.25), ripeTone(pal, ripe, v, 0.45), 0.45)
      m.skin(0.2 + suture * 0.65, 0.35 + suture * 0.5).ink(mixc(shell, pal.tip, suture * 0.9), 0.55 + 0.45 * v).glow(pal.glow2, suture * 0.95 * lit)
    },
  })
  // Rows of thick pyramidal 4-sided durian thorns all over the armoured shell, ember-lit at every warning tip!
  const nSp = ctx.count(44) + 22
  for (let i = 0; i < nSp; i++) {
    const t = mix(0.12, 0.88, (i + 0.5) / nSp), a = i * GOLDEN + seed * 3, b = t * Math.PI, sb = Math.sin(b)
    // Skip right on a glowing open suture so the glowing aril cleft stays crisp
    if (split > 0.35 && Math.abs(Math.cos(a * 2.5)) > 0.94) continue
    const p = [Math.cos(a) * sb * 0.9, -Math.cos(b) * 1.2, Math.sin(a) * sb * 0.9], dir = norm([Math.cos(a) * sb, -Math.cos(b) * 0.78, Math.sin(a) * sb])
    turned(m, p, dir, 0.16 * (0.75 + 0.35 * sb), CLOSED_SPIKE, {
      sides: 4,
      paint: v => {
        const tip = smooth(0.55, 1, v)
        m.skin(0.18 + tip * 0.5, 0.45 + tip * 0.45).ink(mixc(pal.leafAt(0.32), pal.rim, tip * 0.75), 0.6 + 0.4 * v).glow(pal.glow, tip * (0.25 + ripe * 0.65) * lit)
      },
    })
  }
  // Luminous golden-custard aril lobes bulging out of the cracked sutures on the ripest durians
  if (split > 0.32) {
    for (let s = 0; s < 5; s++) {
      const a = s / 5 * TAU
      for (let k = 0; k < 2; k++) {
        const y = mix(-0.42, 0.38, k), p = [Math.cos(a) * 0.76, y, Math.sin(a) * 0.76], dir = [Math.cos(a), 0, Math.sin(a)]
        turned(m, p, dir, 0.22 * split, CLOSED_BALL, {
          sides: 5, paint: v => m.skin(0.85, 0.95, 0.15).ink(mixc(pal.disc, pal.tip, 0.5 + 0.5 * v)).glow(pal.glow2, (0.65 + 0.35 * v) * split * lit),
        })
      }
    }
    nectarDrop(ctx, m, [0, -1.22, 0], DOWN, 0.18 * split)
  }
}

export function buildDurian(ctx, m) {
  ctx.fruited = true
  const { rng, g, pal, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ buttress: 3, vase: 2.5, tiered: 2.2, twin: 2 }))
  const r0 = clamp(H * g.girth, H * 0.036, H * 0.072), ripe = ripenessOf(ctx, 0.8), sz = clamp(g.fruitSize ?? 1, 0.55, 1.7)
  const a0 = rng.range(0, TAU), G = new Grower(rng), boughs = [], twigs = []
  const arms = clamp(Math.round(g.arms ?? 6), 4, 9)

  const addTree = (footP, hScale, trunkR, az) => {
    const trunk = G.limb(footP, outDir(az, 0.12), H * hScale * (plan === 'vase' ? 0.56 : 0.88), { r0: trunkR, r1: trunkR * (plan === 'vase' ? 0.62 : 0.24), steps: 14, wander: 0.18, flare: 1.25, tip: plan !== 'vase' })
    const tiers = plan === 'tiered' ? 4 : plan === 'vase' ? 1 : 3
    for (let j = 0; j < tiers; j++) {
      const v = plan === 'vase' ? 1 : mix(0.46, 0.92, j / Math.max(1, tiers - 1)), nd = G.at(trunk, v)
      const n = plan === 'vase' ? arms : Math.max(3, Math.round(arms * mix(0.8, 0.45, j / tiers)))
      for (let i = 0; i < n; i++) {
        const a = az + j * 1.1 + i / n * TAU + rng.range(-0.2, 0.2), L = H * hScale * mix(0.46, 0.24, j / Math.max(1, tiers)) * rng.range(0.85, 1.12)
        const b = G.limb(nd.p, outDir(a, plan === 'vase' ? 0.88 : 1.38), L, { r0: nd.r * 0.58, r1: nd.r * 0.16, steps: 9, wander: 0.22, rise: plan === 'vase' ? 0.22 : -0.08, depth: 1, from: nd, tip: true })
        boughs.push(b)
        for (let k = 0; k < 2; k++) {
          const q = G.at(b, mix(0.55, 0.9, k)), tw = G.limb(q.p, outDir(a + (k ? 0.65 : -0.65), 1.2), L * 0.4, { r0: q.r * 0.6, r1: H * 0.004, steps: 5, wander: 0.25, rise: 0.15, depth: 2, from: q, tip: true })
          twigs.push(tw)
        }
      }
    }
  }
  if (plan === 'twin') {
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI
      addTree([Math.cos(a) * r0 * 1.1, 0, Math.sin(a) * r0 * 1.1], i ? 0.84 : 1, r0 * (i ? 0.82 : 1), a)
    }
  } else addTree([0, 0, 0], 1, r0, a0)

  const sk = G.done()
  groundRoots(ctx, m, sk)
  barkLimbs(ctx, m, sk.limbs, { ribs: 8, dark: 0.8, glow: 0.14 })

  const leafL = H * 0.068, leafW = leafL * 0.36
  for (const t of sk.tips) leafRosette(ctx, m, t.p, t.dir, ctx.count(5) + 3, leafL, leafW, { flex: t.flex, ph: t.phase, curl: 0.35, glow: 0.12 })

  // Ramiflory: heavy spiked durians hanging straight from the thick inner/mid undersides of the horizontal boughs!
  const want = clamp(Math.round((g.crop ?? 12) * Math.max(0.4, ctx.detail)), 4, 18)
  const R0 = H * 0.048 * sz, placed = [], spots = []
  for (const b of boughs) {
    for (let j = 1; j < b.nodes.length - 2; j++) {
      const nd = b.nodes[j]
      if (nd.p[1] > H * 0.32) spots.push({ nd, limb: b, score: rng.next() + (1 - j / b.nodes.length) * 0.5 })
    }
  }
  spots.sort((a, b) => b.score - a.score)
  for (const { nd, limb } of spots) {
    if (placed.length >= want) break
    const r = R0 * rng.range(0.82, 1.22), sl = r * rng.range(0.65, 1.3), bound = r * 1.55
    const attachP = mad(nd.p, DOWN, nd.r * 0.85), c = add(attachP, [0, -(sl + r * 1.25), 0])
    if (!fruitFits(c, bound, placed, sk.limbs, H, { skipLimb: limb, skipP: attachP, skipR: nd.r * 2.5 + r })) continue
    placed.push({ c, r: bound })
    const dirUp = norm(sub(attachP, c)), top = mad(c, dirUp, r * 1.15), ph = rng.next()
    const fRipe = clamp(ripe + rng.range(-0.22, 0.18), 0.2, 1)
    hangFruit(m, attachP, DOWN, nd.flex, nd.phase, sl + r * 2.8, Math.min((sl + r * 2.4) * 0.24, H * 0.035), ph, () => {
      sealedTube(m, [nd.p, attachP, top], { sides: 5, keepRoot: true, radius: t => r * mix(0.14, 0.11, t), paint: () => m.skin(0.22, 0.35).ink(pal.stemAt(0.55)).glow() })
      m.at(safeFrame(c, dirUp), r).anchor(attachP, DOWN)
      drawSpikedDurian(ctx, m, fRipe, ph * 17)
      m.at()
    })
  }
  m.at()
}
