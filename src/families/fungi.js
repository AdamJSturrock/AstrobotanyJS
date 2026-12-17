// Families of team fungi. Habitat 'rot': cathedral bells, frozen waterfalls, living flames,
// seed-husk parasites, splash-cups, dissolving ink caps, pagoda towers and pulsing mycelium cities.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { add, clamp, curve, dist, dot, frame, GOLDEN, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { implicit } from '../core/implicit.js'
import { blob } from '../parts/swell.js'
import {
  cathedralBell, cordycepsFruit, cupBowl, deadHusk, flameColor, flameFork, fruitingLamp,
  fungalFoot, icicleTooth, inkBell, litCord, mixCol, myceliumKnot, ruffledSkirt, scaleCol,
  storyCap, tangentDir, webBay,
} from '../parts/fungi.js'

const ROT_SKINS = { plain: 3, mottled: 3, marbled: 2, spotted: 1, banded: 1 }

// ---------------------------------------------------------------------------
// 1. GLASSDOMES — cathedral-sized clear ribbed bells with ruffled skirts and
//    a forest of lit cords hanging inside to the ground. 3 to 20 m.
// ---------------------------------------------------------------------------
defineFamily({
  id: 'glassdome', poster: 101, name: 'Glassdomes', habitat: 'rot', echo: 'translucent parasol mushrooms and cathedral vaults',
  about: 'A cathedral-sized clear bell ribbed like vaulted glass. Ruffled membranes hang under its eaves, and a whole forest of lit cords drops from the vault to anchor in the dark soil.',
  height: [3, 20], skins: { plain: 4, marbled: 2, mottled: 1 }, roots: { web: 3, buttress: 2, sprawl: 1 }, nouns: ['dome', 'vault', 'nave', 'bell', 'spire'],
  genes: {
    ribs: [8, 20, 14, 'Vault ribs', 'shape'],
    bellWidth: [0.24, 0.44, 0.34, 'Bell width', 'shape'],
    bellDepth: [0.55, 1.15, 0.82, 'Bell depth', 'shape'],
    scallop: [0.15, 0.85, 0.48, 'Arched eaves', 'shape'],
    skirts: [1, 3, 2, 'Ruffled skirts', 'shape'],
    cords: [18, 52, 34, 'Lit cords', 'tips'],
    lean: [0, 0.45], rootCount: [6, 12], rootReach: [0.8, 1.8],
    breath: [0.2, 0.55], beat: [0.15, 0.45], tempo: [0.08, 0.2],
    run: [0.4, 0.9], dots: [0.45, 1], ring: [0.2, 0.7], signal: [0.18, 0.45], train: [2, 5], sharp: [0.4, 0.85], veins: [0.3, 0.8],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['cathedral', 'colonnade', 'tiered', 'leaning']))
    const R = H * g.bellWidth * (kind === 'colonnade' ? 1.12 : 1)
    const D = Math.min(H * 0.44, R * g.bellDepth)
    const ribs = Math.round(g.ribs), lobes = rng.chance(0.35) ? rng.int(4, 7) : 0
    const leanA = rng.range(0, TAU), leanAmt = kind === 'leaning' ? H * rng.range(0.18, 0.3) : H * g.lean * 0.16
    const top = [Math.cos(leanA) * leanAmt, kind === 'tiered' ? H * 0.82 : H, Math.sin(leanA) * leanAmt]
    const up = kind === 'leaning' ? norm([Math.cos(leanA) * 0.28, 1, Math.sin(leanA) * 0.28]) : [0, 1, 0]
    const stemR = R * (kind === 'colonnade' ? 0.08 : rng.range(0.11, 0.17))

    // Roots and vaulted support architecture.
    stock.roots(ctx, m, fungalFoot(kind === 'colonnade' ? R * 0.55 : stemR * 1.4))
    const flutes = rng.int(7, 13)
    if (kind === 'colonnade') {
      // Open cathedral nave supported by arching flying-buttress legs merging into the bell vault.
      const legs = rng.int(4, 7), a0 = rng.range(0, TAU)
      const vaultY = top[1] - D * 0.52, vaultR = R * 0.72, footR = R * rng.range(0.88, 1.18)
      for (let i = 0; i < legs; i++) {
        const a = a0 + i / legs * TAU, ca = Math.cos(a), sa = Math.sin(a)
        const pts = curve([
          [ca * footR, 0, sa * footR],
          [ca * footR * 0.94, vaultY * 0.36, sa * footR * 0.94],
          [ca * mix(footR, vaultR, 0.52), vaultY * 0.76, sa * mix(footR, vaultR, 0.52)],
          [top[0] + ca * vaultR, vaultY, top[2] + sa * vaultR],
          [top[0] + ca * vaultR * 0.55, top[1] - D * 0.18, top[2] + sa * vaultR * 0.55],
        ], ctx.k(20, 9))
        m.at()
        tube(m, pts, {
          keepRoot: true, sides: ctx.sides(10), cap: 'round',
          radius: t => stemR * (1.2 - t * 0.55 + 0.85 * Math.exp(-t * 14) + 0.35 * smooth(0.82, 1, t)),
          section: ang => 1 + 0.14 * Math.cos(ang * 5),
          paint: (t, ang, p) => m.root(pts[Math.round(t * (pts.length - 1))], [0, 1, 0], false)
            .bind(t * 0.55, 0.15).flex(0).skin(0.32, 0.58, 0.1)
            .ink(ctx.mark(pal.stemAt(clamp(0.08 + t * 0.78)), p, t), ctx.ground(p))
            .glow(pal.glow, Math.max(0, Math.cos(ang * 5)) ** 6 * 0.32 * t * ctx.lit),
        })
      }
    } else {
      // Single monumental fluted Gothic pillar curving up to a flared vaulted capital inside the dome.
      const capY = top[1] - D * 0.14
      const pts = curve([
        [0, 0, 0],
        [top[0] * 0.25, capY * 0.34, top[2] * 0.25],
        [top[0] * 0.68, capY * 0.7, top[2] * 0.68],
        [top[0], capY, top[2]],
      ], ctx.k(24, 10))
      m.at()
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(Math.max(14, flutes * 2)), cap: 'round',
        radius: t => stemR * (1.15 - t * 0.32 + 1.05 * Math.exp(-t * 12) + 0.85 * smooth(0.76, 1, t) ** 1.6),
        section: (ang, t) => 1 + 0.16 * Math.cos(ang * flutes + t * 1.4) * (1 - smooth(0.88, 1, t) * 0.4),
        paint: (t, ang, p) => {
          const groove = Math.max(0, -Math.cos(ang * flutes + t * 1.4)) ** 5
          m.root(pts[Math.round(t * (pts.length - 1))], [0, 1, 0], false)
            .bind(t * 0.6, 0.15).flex(0).skin(0.34, 0.55, 0.12)
            .ink(ctx.mark(scaleCol(pal.stemAt(clamp(0.05 + t * 0.85)), 0.78 + 0.28 * (1 - groove)), p, t), ctx.ground(p))
            .glow(pal.glow, groove * (0.2 + 0.45 * t) * ctx.lit)
        },
      })
    }

    // Concentric ruffled translucent skirts hanging inside the nave beneath the dome.
    const skirtN = Math.round(g.skirts)
    for (let s = 0; s < skirtN; s++) {
      const frac = skirtN === 1 ? 0.56 : mix(0.34, 0.82, s / (skirtN - 1))
      const attachY = top[1] - D * mix(0.32, 0.78, frac)
      const rTop = R * frac * 0.88, rBot = R * (frac * 1.04 + 0.08)
      const drop = (attachY - H * 0.12) * mix(0.62, 0.32, frac) * rng.range(0.75, 1.1)
      if (drop > H * 0.08) {
        ruffledSkirt(ctx, m, {
          center: [top[0], attachY, top[2]], up,
          rTop, rBot, drop, waves: Math.round(ribs * (0.65 + s * 0.25)),
          amp: rng.range(0.14, 0.22), bindFlex: 0.6, phase: 0.15, tone: 0.28 + s * 0.16, floorY: H * 0.09,
        })
      }
    }

    // Main clear ribbed cathedral bell (+ upper lantern cupola for 'tiered').
    const mainBell = cathedralBell(ctx, m, {
      top, up, R, D, ribs, lobes, spire: kind === 'tiered' ? 0.06 : rng.range(0.12, 0.34),
      scallop: g.scallop, flare: rng.range(0.06, 0.2), bindFlex: 0.6, phase: 0.15, tone: 0.3,
    })
    if (kind === 'tiered') {
      const cupR = R * rng.range(0.42, 0.56), cupD = Math.min(H * 0.24, cupR * rng.range(0.85, 1.35))
      const cupTop = [top[0], H, top[2]]
      // Slender lit lantern column linking main dome apex up to cupola.
      const pA = [top[0], top[1] - D * 0.1, top[2]], pB = [cupTop[0], cupTop[1] - cupD * 0.25, cupTop[2]]
      const neckPts = [pA, lerp(pA, pB, 0.5), pB]
      tube(m.at(), neckPts, {
        keepRoot: true, sides: ctx.sides(10), cap: 'round',
        radius: t => stemR * mix(0.95, 0.62, t) * (1 + 0.12 * Math.sin(t * 24)),
        paint: t => m.root(top, [0, 1, 0], true).bind(0.6 + t * 0.2, 0.15).flex(0).skin(0.5, 0.7).ink(pal.discAt(0.35 + t * 0.5)).glow(pal.glow, 0.45 * ctx.lit),
      })
      cathedralBell(ctx, m, {
        top: cupTop, up, R: cupR, D: cupD, ribs: Math.max(8, Math.round(ribs * 0.75)),
        lobes: 0, spire: rng.range(0.22, 0.4), scallop: g.scallop * 0.8, flare: 0.12, bindFlex: 0.76, phase: 0.15, tone: 0.18,
      })
      ruffledSkirt(ctx, m, {
        center: [cupTop[0], cupTop[1] - cupD * 0.68, cupTop[2]], up,
        rTop: cupR * 0.62, rBot: cupR * 0.88, drop: cupD * 0.65, waves: Math.round(ribs * 0.7),
        amp: 0.18, bindFlex: 0.76, phase: 0.15, tone: 0.22, floorY: top[1] - D * 0.2,
      })
    }

    // Forest of lit cords hanging from under the cathedral vault all the way down to the ground!
    const cordN = ctx.count(Math.round(g.cords))
    const cordR = Math.max(H * 0.0022, R * 0.0072)
    for (let i = 0; i < cordN; i++) {
      const q = Math.sqrt((i + 0.4) / cordN)
      const a = i * GOLDEN + rng.range(-0.1, 0.1)
      const radialFrac = kind === 'colonnade' ? mix(0.14, 0.96, q) : mix(0.28, 0.98, q)
      const topPt = mainBell.at(a, radialFrac)
      const grounded = radialFrac < 0.82 || rng.chance(0.55)
      const spread = grounded ? rng.range(0.76, 1.06) : rng.range(0.95, 1.12)
      const bx = top[0] + (topPt[0] - top[0]) * spread + rng.range(-R * 0.05, R * 0.05)
      const bz = top[2] + (topPt[2] - top[2]) * spread + rng.range(-R * 0.05, R * 0.05)
      const by = grounded ? 0.01 * H : Math.max(0.08 * H, topPt[1] * rng.range(0.14, 0.45))
      litCord(ctx, m, [topPt[0], topPt[1] - cordR * 2, topPt[2]], [bx, by, bz], {
        radius: cordR * mix(1.25, 0.75, q), grounded,
        bindTop: 0.6, phase: a / TAU, sway: grounded ? 0.065 : 0.14, beads: rng.int(3, 6),
      })
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 2. TOOTHFALLS — frozen waterfalls of icicle teeth from layered knuckled
//    shelves, tips lit and dripping (lion's mane).
// ---------------------------------------------------------------------------
defineFamily({
  id: 'toothfall', poster: 102, name: 'Toothfalls', habitat: 'rot', echo: 'lion’s mane and travertine waterfalls',
  about: 'Layered, knuckled shelves stepping down a gnarled spine, pouring frozen curtains of fluted icicle teeth whose tips fill with light and drip.',
  height: [0.4, 3.2], skins: { plain: 3, mottled: 3, marbled: 2 }, roots: { web: 2, sprawl: 2, none: 1 }, nouns: ['fall', 'cascade', 'mane', 'frost', 'teeth'],
  genes: {
    shelves: [4, 9, 6, 'Shelves', 'shape'],
    spread: [0.35, 1],
    toothLen: [0.16, 0.42, 0.28, 'Icicle length', 'tips'],
    toothDensity: [0.65, 1.4, 1, 'Tooth density', 'tips'],
    knuckle: [0.25, 0.9, 0.55, 'Knuckling', 'shape'],
    rootCount: [4, 9],
    breath: [0.1, 0.35], run: [0.6, 1], dots: [0.5, 1], spark: [0.2, 0.6], signal: [0.25, 0.6], train: [2.5, 5.5], sharp: [0.5, 0.9],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['cascade', 'rosette', 'arch', 'cowl']))
    const shelfN = Math.round(g.shelves), R = H * mix(0.24, 0.4, g.spread), yaw = rng.range(0, TAU)
    const balls = [], shelves = []

    if (kind === 'cascade') {
      // Terraced cliff-waterfall stepping outward as it descends a leaning dorsal spine.
      const fx = Math.cos(yaw), fz = Math.sin(yaw), sx = -fz, sz = fx
      for (let i = 0; i < 6; i++) {
        const t = i / 5
        balls.push({ p: [-fx * R * (0.28 + t * 0.22), H * (0.08 + t * 0.78), -fz * R * (0.28 + t * 0.22)], r: R * mix(0.42, 0.22, t), s: [0.95, 1.35, 0.95] })
      }
      for (let i = 0; i < shelfN; i++) {
        const t = i / Math.max(1, shelfN - 1), y = H * mix(0.24, 0.9, t)
        const sR = R * mix(1.05, 0.44, t ** 0.85) * rng.range(0.88, 1.12)
        const out = R * mix(0.42, -0.05, t), lat = (i % 2 ? 1 : -1) * R * 0.14 * rng.range(0.4, 1)
        const c = [fx * out + sx * lat, y, fz * out + sz * lat]
        shelves.push({ c, r: sR, a0: yaw - 1.55, a1: yaw + 1.55, t })
        for (let k = 0; k < 5; k++) {
          const a = mix(yaw - 1.3, yaw + 1.3, k / 4)
          const kr = sR * mix(0.42, 0.34, Math.abs(k - 2) / 2)
          balls.push({ p: [c[0] + Math.cos(a) * sR * 0.52, y + rng.range(-0.04, 0.04) * sR, c[2] + Math.sin(a) * sR * 0.52], r: kr, s: [1.1, 0.34, 1.1] })
        }
        balls.push({ p: c, r: sR * 0.55, s: [1.05, 0.36, 1.05] })
      }
    } else if (kind === 'rosette') {
      // Pagoda tiers of knuckled shelves radiating 360 degrees around a gnarled central column.
      for (let i = 0; i < 6; i++) {
        const t = i / 5
        balls.push({ p: [Math.sin(t * 4 + yaw) * R * 0.1, H * (0.06 + t * 0.82), Math.cos(t * 4 + yaw) * R * 0.1], r: R * mix(0.38, 0.18, t), s: [1, 1.3, 1] })
      }
      const tiers = Math.max(3, Math.round(shelfN * 0.6))
      for (let j = 0; j < tiers; j++) {
        const t = j / Math.max(1, tiers - 1), y = H * mix(0.26, 0.88, t), sR = R * mix(1.08, 0.45, t)
        const lobes = rng.int(4, 6), a0 = yaw + j * 0.9
        shelves.push({ c: [0, y, 0], r: sR, a0: 0, a1: TAU, t })
        for (let k = 0; k < lobes; k++) {
          const a = a0 + k / lobes * TAU
          balls.push({ p: [Math.cos(a) * sR * 0.58, y + rng.range(-0.04, 0.05) * sR, Math.sin(a) * sR * 0.58], r: sR * 0.46, s: [1.05, 0.33, 1.05] })
        }
      }
    } else if (kind === 'arch') {
      // Gnarled fungal arch rising from two feet, pouring curtains of icicle teeth through the open span.
      const span = R * 1.45, fx = Math.cos(yaw), fz = Math.sin(yaw), sx = -fz, sz = fx
      const steps = 11
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, u = (t - 0.5) * 2
        const y = H * (0.06 + 0.78 * Math.max(0, Math.sin(t * Math.PI)) ** 0.78)
        const p = [fx * u * span, y, fz * u * span + Math.sin(t * Math.PI) * R * 0.18]
        const rad = R * (0.28 + 0.16 * Math.sin(t * Math.PI))
        balls.push({ p, r: rad, s: [1, 0.65, 1] })
        if (i >= 2 && i <= steps - 2 && i % 2 === 0) {
          const side = (i % 4 === 0 ? 1 : -1) * 0.35
          const sc = [p[0] + sx * side * R, y + rad * 0.25, p[2] + sz * side * R], sR = R * rng.range(0.55, 0.78)
          shelves.push({ c: sc, r: sR, a0: 0, a1: TAU, t: Math.sin(t * Math.PI) })
          for (let k = 0; k < 4; k++) {
            const a = k * 1.57 + yaw
            balls.push({ p: [sc[0] + Math.cos(a) * sR * 0.48, sc[1], sc[2] + Math.sin(a) * sR * 0.48], r: sR * 0.44, s: [1.1, 0.34, 1.1] })
          }
        }
      }
    } else {
      // 'cowl': monumental terraced lion's mane cushion on a stout gnarled stump.
      balls.push({ p: [0, H * 0.14, 0], r: R * 0.5, s: [1, 0.9, 1] })
      const tiers = 3
      for (let j = 0; j < tiers; j++) {
        const t = j / (tiers - 1), y = H * mix(0.42, 0.84, t), sR = R * mix(1.18, 0.68, t)
        shelves.push({ c: [0, y, 0], r: sR, a0: 0, a1: TAU, t })
        const kn = 6 - j
        for (let k = 0; k < kn; k++) {
          const a = k / kn * TAU + j * 0.6
          balls.push({ p: [Math.cos(a) * sR * 0.56, y + rng.range(-0.05, 0.05) * sR, Math.sin(a) * sR * 0.56], r: sR * 0.52, s: [1.05, 0.45, 1.05] })
        }
      }
    }

    const o = rng.range(0, 99), kn = g.knuckle
    const body = blob(balls, 0.52, (d, x, y, z) => {
      const n = fbm(x / R * 3.8 + o, y / R * 4.5, z / R * 3.8, 3)
      const terrace = Math.sin(y / H * 42 + n * 4) * R * 0.016 * kn
      return d + n * R * 0.055 * kn + terrace
    })
    const maxDim = Math.max(body.max[0] - body.min[0], body.max[1] - body.min[1], body.max[2] - body.min[2])
    const cell = maxDim / (ctx.detail > 0.6 ? 46 : ctx.detail > 0.3 ? 30 : 20)

    stock.roots(ctx, m, fungalFoot(R * 0.42))
    implicit(m.at(), {
      min: body.min.map((v, i) => i === 1 ? 0 : v - R * 0.06),
      max: body.max.map(v => v + R * 0.06),
      cell, near: body.near,
      write(x, y, z, nx, ny) {
        const t = clamp(y / H), n = fbm(x / R * 4 + o, y / R * 4, z / R * 4, 3)
        const top = smooth(-0.15, 0.65, ny), under = smooth(0.15, -0.65, ny)
        const cTop = pal.discAt(clamp(0.42 + t * 0.42 + n * 0.25))
        const cSide = pal.backAt(clamp(0.18 + t * 0.5 + n * 0.25))
        const col = mixCol(cSide, cTop, top)
        m.root([0, Math.min(y, H * 0.4), 0], [0, 1, 0], false).bind(t * 0.22, 0.12).flex(0)
          .skin(0.5 + top * 0.2, 0.55 + under * 0.3, 0.1)
          .ink(ctx.mark(col, [x, y, z], t), clamp((0.42 + 0.58 * smooth(-0.85, 0.6, ny)) * ctx.ground([x, y, z]), 0.2, 1))
          .glow(pal.glow, under * smooth(-0.1, 0.35, -n) * 0.45 * ctx.lit)
      },
    })

    // Dense waterfalls of curved fluted icicle teeth hanging from every shelf lip & underside!
    const totalTeeth = ctx.count(Math.round(240 * g.toothDensity))
    const perShelf = Math.max(12, Math.round(totalTeeth / Math.max(1, shelves.length)))
    for (let si = 0; si < shelves.length; si++) {
      const sh = shelves[si], spanA = sh.a1 - sh.a0
      for (let i = 0; i < perShelf; i++) {
        const ring = Math.sqrt((i + 0.5) / perShelf) // dense near outer curtain rim, sparser inside
        const rimFrac = mix(0.42, 1.04, ring)
        const a = sh.a0 + (spanA >= TAU - 0.01 ? i * GOLDEN : (i + rng.range(0.1, 0.9)) / perShelf * spanA)
        const probe = [sh.c[0] + Math.cos(a) * sh.r * rimFrac, sh.c[1] - sh.r * (kind === 'cowl' ? 0.32 : 0.22), sh.c[2] + Math.sin(a) * sh.r * rimFrac]
        const hit = body.pull(probe)
        if (!hit || hit.n[1] > 0.22 || hit.p[1] < H * 0.075) continue
        // Outer curtain teeth are dramatic long waterfalls; inner rows step shorter.
        const rimBoost = smooth(0.55, 1.0, rimFrac)
        const L = H * g.toothLen * mix(0.45, 1.25, rimBoost) * mix(1.05, 0.68, sh.t * 0.4) * rng.range(0.65, 1.25)
        const r0 = Math.max(H * 0.005, L * rng.range(0.055, 0.092))
        const drips = rimBoost > 0.72 && i % 5 === 0 ? rng.int(1, 2) : 0
        icicleTooth(ctx, m, hit.p, L, r0, {
          phase: (a / TAU + si * 0.17) % 1, bindFlex: sh.t * 0.22,
          bendAmt: rng.range(0.03, 0.11), drips, floorY: H * 0.015,
        })
      }
      // Sparse glowing frost-beads tucked quietly along the upper brow rim.
      const browN = ctx.count(10)
      for (let i = 0; i < browN; i++) {
        const a = sh.a0 + (i + 0.5) / browN * spanA
        const hit = body.pull([sh.c[0] + Math.cos(a) * sh.r * 0.92, sh.c[1] + sh.r * 0.26, sh.c[2] + Math.sin(a) * sh.r * 0.92])
        if (!hit || hit.p[1] < H * 0.08) continue
        m.at().root(hit.p, hit.n, true); m.held = true
        turned(m, hit.p, norm(add(hit.n, [0, 0.4, 0])), H * 0.009 * rng.range(0.7, 1.4), PROFILES.bead, {
          sides: 5,
          paint: v => m.bind(sh.t * 0.22, 0.12).flex(0.01, v, a / TAU).skin(0.75, 0.9).ink(pal.nubAt(0.4 + v * 0.6)).glow(pal.glow2, v * 0.65 * ctx.lit),
        })
        m.held = false
      }
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 3. FLAMECORALS — dense upward flames of forked, fluted fingers, sharp
//    gradients from creamy-white foot to burning tips (coral fungi).
// ---------------------------------------------------------------------------
defineFamily({
  id: 'flamecoral', poster: 103, name: 'Flamecorals', habitat: 'rot', echo: 'coral fungi and crown-tipped coral',
  about: 'Dense upward flames of deeply fluted, forked fingers rising from a fused pale ivory foot and breaking sharply into blazing incandescent tips.',
  height: [0.25, 2.2], skins: { plain: 4, mottled: 2, banded: 1 }, roots: { web: 2, none: 2 }, nouns: ['flame', 'coral', 'blaze', 'hearth', 'crest'],
  genes: {
    fingers: [6, 15, 10, 'Main tongues', 'shape'],
    tiers: [1, 2],
    spread: [0.25, 0.9],
    flutes: [4, 7, 5, 'Flutes', 'shape'],
    wander: [0.15, 0.7],
    lean: [0, 0.55],
    breath: [0.35, 0.85], restless: [0.25, 0.85], wave: [0.3, 0.8], tempo: [0.2, 0.5],
    run: [0.7, 1], signal: [0.4, 0.95], train: [2.2, 5], sharp: [0.4, 0.85],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['hearth', 'candelabra', 'ring', 'plume']))
    const n = Math.round(g.fingers), flutes = Math.round(g.flutes), tiers = Math.min(2, Math.max(1, Math.round(g.tiers)))
    const leanA = rng.range(0, TAU), leanDir = [Math.cos(leanA), 0, Math.sin(leanA)]
    const footR = H * (kind === 'candelabra' ? 0.14 : kind === 'ring' ? 0.34 : 0.24)
    const crowned = ctx.once('crowned', r => r.chance(0.72))
    const shared = {
      flutes, fluteDepth: rng.range(0.13, 0.21), twist: rng.range(-1.4, 1.4),
      flat: rng.range(0.72, 0.96), spread: g.spread, wander: g.wander,
      lean: kind === 'plume' ? 0.55 : g.lean * 0.35, leanDir,
      maxLevel: tiers, split3: kind === 'hearth' ? 0.45 : 0.28, crowned,
    }

    stock.roots(ctx, m, fungalFoot(footR * 0.75))

    // Fused creamy-white basal cushion or fluted foot-trunk (closed solid, counter-clockwise profile).
    const footH = H * (kind === 'candelabra' ? 0.26 : 0.14)
    if (kind === 'ring') {
      // Fairy-ring crater foot: a raised pale torus mound surrounding a dark glowing ember hollow.
      const ringR = footR * 0.82, tubeR = footR * 0.26
      m.at()
      surface(m, ctx.k(42, 18), ctx.k(14, 7), (u, v) => {
        const a = u * TAU, b = mix(-0.08 * Math.PI, 1.08 * Math.PI, v)
        const r = ringR + Math.cos(b) * tubeR * (1 + 0.1 * Math.cos(a * flutes))
        const y = Math.sin(b) * tubeR * 0.85 + tubeR * 0.24
        return [Math.cos(a) * r, y, Math.sin(a) * r]
      }, {
        loop: true,
        paint: (u, v, p) => m.root([0, 0, 0], [0, 1, 0], false).bind(0.05, 0.1).flex(0)
          .skin(0.55, 0.45).ink(flameColor(pal, clamp(p[1] / H * 0.9)), ctx.ground(p)).glow(),
      })
      // Subtle glowing spore ember-floor inside the ring.
      surface(m, ctx.k(24, 10), ctx.k(5, 3), (u, v) => [Math.cos(u * TAU) * ringR * 0.78 * v, 0.015 * H * (1 - v * 0.4), Math.sin(u * TAU) * ringR * 0.78 * v], {
        loop: true, thin: true,
        paint: (u, v) => m.root([0, 0, 0], [0, 1, 0], false).bind(0, 0.1).flex(0).skin(0.8, 0.6).ink(pal.throat).glow(pal.glow, (1 - v) * 0.55 * ctx.lit),
      })
    } else {
      m.at()
      surface(m, ctx.k(38, 16), ctx.k(12, 6), (u, v) => {
        const a = u * TAU, r = footR * (kind === 'candelabra' ? 1.15 - v * 0.52 : 1.15 * (1 - v)) * (1 + 0.12 * Math.cos(a * flutes) * Math.sin(v * Math.PI))
        const y = footH * (v ** 0.72)
        return [Math.cos(a) * Math.max(0, r), y, Math.sin(a) * Math.max(0, r)]
      }, {
        loop: true,
        paint: (u, v, p) => m.root([0, 0, 0], [0, 1, 0], false).bind(v * 0.12, 0.1).flex(0)
          .skin(0.55, 0.45).ink(flameColor(pal, clamp(p[1] / H * 1.1)), ctx.ground(p)).glow(),
      })
    }

    // Launch primary flame tongues according to body plan.
    if (kind === 'candelabra') {
      const forks = Math.max(4, Math.round(n * 0.65))
      const top = [0, footH * 0.92, 0]
      for (let i = 0; i < forks; i++) {
        const a = i / forks * TAU + rng.range(-0.18, 0.18), tilt = mix(0.25, 0.78, g.spread)
        const d = norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt])
        flameFork(ctx, m, top, d, H * 0.34 * rng.range(0.82, 1.15), footR * 0.34, 0, { ...shared, maxLevel: Math.min(3, tiers + 1), t0: 0.18, rootP: top, phase: a / TAU })
      }
    } else if (kind === 'ring') {
      const ringR = footR * 0.82, count = Math.max(8, n)
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + rng.range(-0.1, 0.1)
        const base = [Math.cos(a) * ringR, footH * 0.45, Math.sin(a) * ringR]
        const tilt = rng.range(-0.22, 0.48) // some flames lick inward over the hollow, others flare out
        const d = norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt])
        flameFork(ctx, m, base, d, H * 0.38 * rng.range(0.72, 1.12), H * 0.036 * rng.range(0.8, 1.15), 0, { ...shared, maxLevel: Math.min(2, tiers), t0: 0.1, rootP: base, phase: a / TAU })
      }
    } else if (kind === 'plume') {
      // Windswept diagonal flame plume stepping up a curved spine.
      const count = Math.max(6, Math.round(n * 0.85))
      for (let i = 0; i < count; i++) {
        const q = i / (count - 1), a = leanA + rng.range(-0.7, 0.7)
        const base = [leanDir[0] * (q - 0.35) * footR * 1.4 + Math.cos(a + 1.57) * rng.range(-0.3, 0.3) * footR, footH * (0.4 + q * 0.5), leanDir[2] * (q - 0.35) * footR * 1.4 + Math.sin(a + 1.57) * rng.range(-0.3, 0.3) * footR]
        const d = norm([leanDir[0] * (0.35 + q * 0.55) + rng.range(-0.2, 0.2), 1, leanDir[2] * (0.35 + q * 0.55) + rng.range(-0.2, 0.2)])
        flameFork(ctx, m, base, d, H * mix(0.24, 0.44, q) * rng.range(0.8, 1.15), H * mix(0.03, 0.046, q), 0, { ...shared, maxLevel: Math.min(2, tiers), t0: 0.12, rootP: base, phase: q })
      }
    } else {
      // 'hearth': roaring dense bonfire tallest at the center, shorter licking flames around the rim.
      const count = Math.max(8, n)
      for (let i = 0; i < count; i++) {
        const q = Math.sqrt((i + 0.3) / count), a = i * GOLDEN
        const base = [Math.cos(a) * q * footR * 0.82, footH * (1 - q * 0.55), Math.sin(a) * q * footR * 0.82]
        const d = norm([Math.cos(a) * q * g.spread * 0.85, 1, Math.sin(a) * q * g.spread * 0.85])
        const L = H * mix(0.44, 0.24, q) * rng.range(0.82, 1.15)
        const r0 = H * mix(0.048, 0.026, q) * rng.range(0.85, 1.12)
        flameFork(ctx, m, base, d, L, r0, 0, { ...shared, maxLevel: q > 0.65 ? Math.min(2, tiers) : tiers, t0: 0.1, rootP: base, phase: a / TAU })
      }
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 4. HUSKRIDERS — cordyceps-like stalked clubs and antlers bursting from a
//    dead alien seed-husk or botanical shell (strictly no animals).
// ---------------------------------------------------------------------------
defineFamily({
  id: 'huskrider', poster: 104, name: 'Huskriders', habitat: 'rot', echo: 'cordyceps bursting from woody seed pods',
  about: 'A split, sun-bleached alien seed-husk taken over from within. Fine lit threads net its dry shell, and glossy spore-clubs and forked antlers erupt through every crack.',
  height: [0.3, 2.2], skins: { plain: 3, spotted: 3, mottled: 2 }, roots: { web: 3, none: 1 }, nouns: ['rider', 'antler', 'club', 'husk', 'piercer'],
  genes: {
    stalks: [5, 14, 9, 'Fruiting stalks', 'shape'],
    wander: [0.2, 0.75],
    curl: [0.2, 1.1],
    spread: [0.25, 0.85],
    rootCount: [4, 9],
    breath: [0.3, 0.75], beat: [0.15, 0.5], tempo: [0.12, 0.3], restless: [0.3, 0.9],
    run: [0.5, 1], spark: [0.4, 0.9], signal: [0.25, 0.65], veins: [0.4, 0.9],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['splitpod', 'crackednut', 'spiralcase', 'buriedurn']))
    const fruit = ctx.once('fruit', r => r.pick(['clubs', 'antlers', 'both', 'both']))
    const husk = deadHusk(ctx, m, kind, H)
    stock.roots(ctx, m, fungalFoot(husk.R * 0.7))

    // Glowing pale mycelial invasion cords creeping out of the cracks, hugging the dead husk down to the floor.
    const wrapN = ctx.count(Math.round(9 + g.stalks * 0.5))
    for (let i = 0; i < wrapN; i++) {
      const ex = husk.exits[i % husk.exits.length]
      let q = husk.pull(add(ex.p, mul(rng.dir(), husk.R * 0.2))), d = tangentDir(q.n, rng)
      const pts = [], steps = ctx.k(14, 6), stepL = husk.R * 0.14
      for (let j = 0; j <= steps; j++) {
        const cand = mad(q.p, q.n, H * 0.005)
        if (!pts.length || dist(cand, pts[pts.length - 1]) > H * 0.008) pts.push(cand)
        d = norm(add(add(d, mul(rng.dir(), 0.35)), [0, -0.32, 0]))
        d = norm(sub(d, mul(q.n, dot(d, q.n))))
        q = husk.pull(mad(q.p, d, stepL))
        if (q.p[1] <= 0.015 * H) {
          const endP = [q.p[0], 0.01 * H, q.p[2]]
          if (dist(endP, pts[pts.length - 1]) > H * 0.008) pts.push(endP)
          break
        }
      }
      if (pts.length < 3) continue
      m.at()
      tube(m, pts, {
        keepRoot: true, sides: 5, cap: 'point',
        radius: t => H * 0.006 * (1.2 - t * 0.75),
        paint: t => m.root(ex.p, [0, 1, 0], false).bind(0.05, 0.1).flex(0, t, i / wrapN)
          .skin(0.7, 0.7).ink(pal.threadAt(0.25 + t * 0.75)).glow(pal.glow, (0.7 - t * 0.35) * ctx.lit),
      })
    }

    // Erupting stalked spore-clubs and branching antlers bursting through the shell seams and pores!
    const count = Math.round(g.stalks)
    for (let i = 0; i < count; i++) {
      const ex = husk.exits[i % husk.exits.length]
      const jitter = mul(tangentDir(ex.dir, rng), ex.r * rng.range(0, 0.75))
      const start = [ex.p[0] + jitter[0], Math.max(H * 0.06, ex.p[1] + jitter[1] * 0.4), ex.p[2] + jitter[2]]
      const splay = norm(add(ex.dir, mul(tangentDir(ex.dir, rng), g.spread * rng.range(0.15, 0.75))))
      const dir = norm([splay[0], Math.max(0.32, splay[1]), splay[2]])
      const hero = i < Math.ceil(count * 0.4)
      const L = H * (hero ? rng.range(0.55, 0.85) : rng.range(0.28, 0.56))
      const r0 = H * (hero ? rng.range(0.022, 0.036) : rng.range(0.014, 0.024))
      const form = fruit === 'both' ? (hero && i % 2 === 0 ? 'antler' : 'club') : (fruit === 'antlers' ? 'antler' : 'club')
      cordycepsFruit(ctx, m, start, dir, L, r0, form, { phase: i / count, wander: g.wander, curl: g.curl })
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 5. CUPMAWS — stacked and nested elf-cup / bird's nest bowls with fringed
//    rims, a lit pool or pearlescent eggs inside, splashing out.
// ---------------------------------------------------------------------------
defineFamily({
  id: 'cupmaw', poster: 105, name: 'Cupmaws', habitat: 'rot', echo: 'scarlet elf cups and bird’s nest fungi',
  about: 'Stacked and nested chalices ringed with curving lashes. Each bowl brims with a lit pool or tethered pearly eggs that leap in frozen splashes over the rim.',
  height: [0.25, 2.0], skins: ROT_SKINS, roots: { web: 2, sprawl: 2, none: 1 }, nouns: ['cup', 'chalice', 'maw', 'nest', 'splash'],
  genes: {
    cups: [3, 9, 5, 'Bowls', 'shape'],
    cupDepth: [0.45, 1.15, 0.78, 'Bowl depth', 'shape'],
    fringe: [18, 44, 30, 'Rim lashes', 'cover'],
    splash: [0.3, 1, 0.72, 'Splash height', 'tips'],
    spread: [0.25, 0.95],
    rootCount: [4, 9],
    beat: [0.35, 0.85], tempo: [0.18, 0.45], wave: [0.4, 0.95], ring: [0.5, 1], spark: [0.3, 0.8], shy: [0.3, 1], signal: [0.25, 0.6], breath: [0.15, 0.45],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['nested', 'staircase', 'colony', 'splitmaw']))
    const fill = ctx.once('fill', r => r.pick(['pool', 'eggs', 'both']))
    const lobes = rng.chance(0.45) ? rng.int(4, 7) : 0
    const stalk = (pts, r0, r1, flexMax, ph) => {
      m.at()
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(10), cap: 'round',
        radius: t => mix(r0, r1, t) * (1 + 0.45 * Math.exp(-t * 14) + 0.12 * Math.sin(t * 20)),
        section: a => 1 + 0.1 * Math.cos(a * 6),
        paint: (t, a, p) => m.root(pts[Math.round(t * (pts.length - 1))], [0, 1, 0], false)
          .bind(t * flexMax, ph).flex(0).skin(0.38, 0.48)
          .ink(ctx.mark(pal.stemAt(clamp(0.1 + t * 0.75)), p, t), ctx.ground(p)).glow(),
      })
    }

    stock.roots(ctx, m, fungalFoot(H * 0.16))

    if (kind === 'nested') {
      // 2 to 4 concentric nested bowls growing one inside the next like a blooming chalice rose!
      const tiers = rng.int(2, 4), baseR = H * rng.range(0.36, 0.48), stemH = H * 0.16
      stalk([[0, 0, 0], [0, stemH * 0.5, 0], [0, stemH * 1.1, 0]], baseR * 0.24, baseR * 0.2, 0.12, 0.1)
      for (let i = 0; i < tiers; i++) {
        const t = i / Math.max(1, tiers - 1), r = baseR * mix(1.0, 0.42, t)
        const y = stemH + t * H * 0.28, d = g.cupDepth * mix(0.65, 1.15, t)
        const tilt = rng.range(0, 0.12), a = i * GOLDEN
        const f = frame([Math.cos(a) * r * 0.08, y, Math.sin(a) * r * 0.08], norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt]))
        cupBowl(ctx, m, f, r, {
          depth: d, lip: 0.08, stalk: 0.22, bell: mix(0.65, 0.85, t), lobes,
          fill: i === tiers - 1 ? fill : (i === 0 ? 'pool' : fill),
          fringe: Math.round(g.fringe * mix(1.1, 0.75, t)), splash: i === tiers - 1 ? g.splash : g.splash * 0.45,
          bindFlex: 0.12 + t * 0.18, phase: i / tiers,
        })
      }
    } else if (kind === 'staircase') {
      // Spiralling terraced fountain of 4 to 8 bowls stepping up a leaning gnarled stem!
      const n = Math.max(4, Math.min(8, Math.round(g.cups))), leanA = rng.range(0, TAU)
      const spine = curve([
        [0, 0, 0],
        [Math.cos(leanA) * H * 0.14, H * 0.32, Math.sin(leanA) * H * 0.14],
        [Math.cos(leanA + 0.6) * H * 0.18, H * 0.62, Math.sin(leanA + 0.6) * H * 0.18],
        [Math.cos(leanA + 1.1) * H * 0.08, H * 0.82, Math.sin(leanA + 1.1) * H * 0.08],
      ], ctx.k(24, 10))
      stalk(spine, H * 0.085, H * 0.032, 0.32, 0.1)
      const cupPositions = []
      for (let i = 0; i < n; i++) {
        const t = mix(0.2, 0.98, i / (n - 1)), sp = spine[Math.round(t * (spine.length - 1))]
        const a = leanA + i * GOLDEN * 1.1, r = H * mix(0.24, 0.13, t) * rng.range(0.88, 1.12)
        const off = i === n - 1 ? 0 : r * 0.85, c = [sp[0] + Math.cos(a) * off, sp[1], sp[2] + Math.sin(a) * off]
        if (off > 0) stalk([sp, lerp(sp, c, 0.5), [c[0], c[1] + r * 0.08, c[2]]], r * 0.22, r * 0.18, 0.1 + t * 0.22, i / n)
        const f = frame(c, norm([Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18]))
        cupBowl(ctx, m, f, r, {
          depth: g.cupDepth * rng.range(0.75, 1.05), lip: 0.085, stalk: 0.2, lobes, fill,
          fringe: Math.round(g.fringe * 0.72), splash: g.splash * (0.65 + 0.35 * t),
          bindFlex: 0.1 + t * 0.22, phase: i / n,
        })
        cupPositions.push({ c, r, yRim: c[1] + r * g.cupDepth })
      }
      // Overflowing glowing liquid ribbons pouring from higher cups down toward lower cups!
      for (let i = cupPositions.length - 1; i > 0; i--) {
        const hi = cupPositions[i], lo = cupPositions[i - 1]
        if (Math.hypot(lo.c[0] - hi.c[0], lo.c[2] - hi.c[2]) < 1e-4) continue
        const d = norm(sub([lo.c[0], hi.yRim, lo.c[2]], [hi.c[0], hi.yRim, hi.c[2]]))
        const start = [hi.c[0] + d[0] * hi.r * 0.85, hi.yRim, hi.c[2] + d[2] * hi.r * 0.85]
        const end = [lo.c[0] - d[0] * lo.r * 0.35, lo.c[1] + lo.r * g.cupDepth * 0.65, lo.c[2] - d[2] * lo.r * 0.35]
        if (start[1] <= end[1] + H * 0.04) continue
        const pour = curve([start, add(lerp(start, end, 0.35), [d[0] * hi.r * 0.35, hi.r * 0.18, d[2] * hi.r * 0.35]), end], ctx.k(10, 5))
        tube(m.at(), pour, {
          keepRoot: true, sides: 5, cap: 'round',
          radius: t => H * 0.011 * (1.1 - 0.35 * Math.sin(t * Math.PI)),
          paint: t => m.root(start, [0, -1, 0], true).bind(0.18, i / n).flex(H * 0.03, t, i / n)
            .skin(0.9, 1.0, 0.35).ink(pal.tip).glow(pal.glow2, (0.7 + 0.3 * t) * ctx.lit),
        })
      }
    } else if (kind === 'splitmaw') {
      // One giant sculptural split ear-chalice cradling a smaller glowing inner cup!
      const bigR = H * rng.range(0.38, 0.5), baseY = H * 0.12
      stalk([[0, 0, 0], [0, baseY * 0.6, 0], [0, baseY * 1.15, 0]], bigR * 0.26, bigR * 0.22, 0.1, 0.1)
      cupBowl(ctx, m, frame([0, baseY, 0], [0, 1, 0]), bigR, {
        depth: g.cupDepth * 1.25, lip: 0.09, stalk: 0.22, bell: 0.78, lobes, split: rng.range(0.65, 1.0),
        fill: 'pool', fringe: Math.round(g.fringe * 1.2), splash: g.splash, bindFlex: 0.14, phase: 0,
      })
      cupBowl(ctx, m, frame([0, baseY + bigR * 0.28, 0], norm([rng.range(-0.15, 0.15), 1, rng.range(-0.15, 0.15)])), bigR * 0.54, {
        depth: g.cupDepth * 1.05, lip: 0.09, stalk: 0.2, bell: 0.72, lobes: 0, split: 0,
        fill: fill === 'pool' ? 'both' : fill, fringe: Math.round(g.fringe * 0.75), splash: g.splash * 0.9, bindFlex: 0.22, phase: 0.35,
      })
    } else {
      // 'colony': crowded burst of 5 to 9 splayed goblets of varied heights & widths from a shared cushion.
      const n = Math.max(5, Math.round(g.cups)), baseR = H * 0.24
      surface(m.at(), ctx.k(28, 12), ctx.k(8, 4), (u, v) => {
        const a = u * TAU, r = baseR * Math.sin(v * Math.PI * 0.5)
        return [Math.cos(a) * r, H * 0.12 * Math.cos(v * Math.PI * 0.5), Math.sin(a) * r]
      }, {
        loop: true, flip: true,
        paint: (u, v, p) => m.root([0, 0, 0], [0, 1, 0], false).bind(0.04, 0.1).flex(0).skin(0.45, 0.4).ink(pal.stemAt(0.2 + (1 - v) * 0.35), ctx.ground(p)).glow(),
      })
      for (let i = 0; i < n; i++) {
        const q = Math.sqrt((i + 0.2) / n), a = i * GOLDEN
        const tilt = q * mix(0.25, 0.72, g.spread), stemL = H * mix(0.46, 0.18, q) * rng.range(0.82, 1.15)
        const base = [Math.cos(a) * q * baseR * 0.55, H * 0.06, Math.sin(a) * q * baseR * 0.55]
        const dir = norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt])
        const top = mad(base, dir, stemL), r = H * mix(0.26, 0.13, q) * rng.range(0.85, 1.15)
        stalk(curve([base, mad(lerp(base, top, 0.5), [Math.cos(a), 0.3, Math.sin(a)], stemL * 0.12), top], 9), r * 0.24, r * 0.18, 0.15 + q * 0.15, i / n)
        cupBowl(ctx, m, frame(top, norm(add(dir, [0, 0.55, 0]))), r, {
          depth: g.cupDepth * rng.range(0.75, 1.15), lip: 0.085, stalk: 0.2, lobes, fill,
          fringe: Math.round(g.fringe * mix(0.95, 0.58, q)), splash: g.splash * mix(1, 0.55, q),
          bindFlex: 0.15 + q * 0.15, phase: a / TAU,
        })
      }
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 6. INKVEILS — tall gothic ink-cap bells dissolving upward from the rim
//    into glossy black ink, electric glowing drips and hanging lace.
// ---------------------------------------------------------------------------
defineFamily({
  id: 'inkveil', poster: 106, name: 'Inkveils', habitat: 'rot', echo: 'shaggy ink caps deliquescing into ink',
  about: 'Tall, shaggy-crowned bells that liquefy upward from a jagged rim into mirror-black ink, glowing gill-lace and curtains of alternating black and lit drops.',
  height: [0.6, 4.5], skins: { plain: 4, mottled: 2, marbled: 1 }, roots: { web: 2, none: 2 }, nouns: ['ink', 'veil', 'cap', 'shroud', 'drip'],
  genes: {
    bells: [1, 6, 3, 'Caps', 'shape'],
    melt: [0.32, 0.9, 0.58, 'Dissolution', 'shape'],
    ribs: [14, 28, 20, 'Gill pleats', 'shape'],
    lean: [0, 0.5],
    spread: [0.2, 0.85],
    breath: [0.15, 0.4], beat: [0.1, 0.35], tempo: [0.1, 0.25], shy: [0.2, 0.8],
    run: [0.6, 1], dots: [0.6, 1], signal: [0.3, 0.7], train: [2.5, 5.5], sharp: [0.55, 0.95],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['sentinel', 'troop', 'cowl', 'droop']))
    const inkBlack = scaleCol(pal.base, 0.08)

    const oneCap = ({ foot, top, up, bellH, R, melt, scroll, scales, ph, puddle }) => {
      const stalkTop = mad(top, up, -bellH * 0.12)
      const mid = add(lerp(foot, stalkTop, 0.52), [rng.range(-1, 1) * R * 0.18, 0, rng.range(-1, 1) * R * 0.18])
      const pts = curve([foot, mid, stalkTop], ctx.k(18, 8))
      const r0 = Math.max(H * 0.014, R * 0.16)
      m.at()
      // Tall pale graceful stalk with swollen basal volva and subtle ink-staining near the cap.
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(12), cap: 'round',
        radius: t => r0 * (1.1 - t * 0.35 + 0.95 * Math.exp(-t * 16) + 0.18 * Math.exp(-((t - 0.55) ** 2) * 180)),
        section: a => 1 + 0.05 * Math.cos(a * 9),
        paint: (t, a, p) => {
          const pale = mixCol(pal.stemAt(clamp(0.45 + t * 0.45)), pal.rim, 0.38)
          const stain = smooth(0.75, 1, t) * 0.35
          m.root(pts[Math.round(t * (pts.length - 1))], [0, 1, 0], false).bind(t * 0.55, ph).flex(0)
            .skin(0.35, 0.42 + stain * 0.5).ink(mixCol(pale, inkBlack, stain), ctx.ground(p))
            .glow(pal.glow, stain * 0.35 * ctx.lit)
        },
      })
      // Delicate torn annulus ring collar halfway up the stalk.
      const annP = pts[Math.round(0.55 * (pts.length - 1))]
      m.at(frame(annP, [0, 1, 0]), r0 * 2.2)
      surface(m, ctx.k(24, 10), ctx.k(6, 3), (u, v) => {
        const a = u * TAU, r = mix(0.45, 1.05, v) * (1 + 0.18 * Math.sin(a * 7 + ph * 12) * v)
        return [Math.cos(a) * r, -v * 0.85 + 0.12 * Math.cos(a * 7) * v, Math.sin(a) * r]
      }, {
        loop: true, thin: true,
        paint: (u, v) => m.bind(0.3, ph).flex(0.12, v, u).skin(0.65, 0.72)
          .ink(mixCol(pal.rim, inkBlack, v * 0.72)).glow(pal.glow, v ** 2 * 0.6 * ctx.lit),
      })
      m.at()
      inkBell(ctx, m, top, bellH, R, {
        up, ribs: g.ribs, melt, scroll, scales, bindFlex: 0.55, phase: ph, puddle,
      })
    }

    stock.roots(ctx, m, fungalFoot(H * 0.12))

    if (kind === 'sentinel') {
      const leanA = rng.range(0, TAU), lx = Math.cos(leanA) * H * g.lean * 0.18, lz = Math.sin(leanA) * H * g.lean * 0.18
      oneCap({ foot: [0, 0, 0], top: [lx, H, lz], up: norm([Math.cos(leanA) * g.lean * 0.25, 1, Math.sin(leanA) * g.lean * 0.25]), bellH: H * 0.48, R: H * 0.18, melt: g.melt, scroll: rng.range(0.08, 0.28), scales: 30, ph: 0, puddle: true })
      // 1-2 smaller young unopened or barely dripping satellite buds at its foot.
      const buds = rng.int(1, 2)
      for (let i = 0; i < buds; i++) {
        const a = leanA + Math.PI * 0.7 + i * 2.1, off = H * rng.range(0.11, 0.18), h = H * rng.range(0.32, 0.54)
        oneCap({ foot: [Math.cos(a) * off * 0.5, 0, Math.sin(a) * off * 0.5], top: [Math.cos(a) * off, h, Math.sin(a) * off], up: norm([Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22]), bellH: h * 0.5, R: h * 0.17, melt: g.melt * 0.45, scroll: 0.04, scales: 16, ph: (i + 1) * 0.3, puddle: false })
      }
    } else if (kind === 'cowl') {
      // Wide upturned scroll-curling deliquescing parasol bell!
      const leanA = rng.range(0, TAU), off = H * g.lean * 0.12
      oneCap({ foot: [0, 0, 0], top: [Math.cos(leanA) * off, H, Math.sin(leanA) * off], up: [0, 1, 0], bellH: H * 0.38, R: H * 0.27, melt: Math.max(0.55, g.melt), scroll: rng.range(0.55, 0.95), scales: 26, ph: 0, puddle: true })
      if (rng.chance(0.65)) {
        const a = leanA + 2.4, r = H * 0.2, h = H * rng.range(0.45, 0.65)
        oneCap({ foot: [Math.cos(a) * r * 0.45, 0, Math.sin(a) * r * 0.45], top: [Math.cos(a) * r, h, Math.sin(a) * r], up: norm([Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2]), bellH: h * 0.42, R: h * 0.22, melt: g.melt * 0.75, scroll: 0.45, scales: 14, ph: 0.4, puddle: false })
      }
    } else if (kind === 'droop') {
      // 2-4 gracefully bowed mourning streetlamp bells weeping vertical ink curtains to puddles below.
      const n = rng.int(2, 4), a0 = rng.range(0, TAU)
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU + rng.range(-0.25, 0.25), sc = mix(1, 0.62, i / n), h = H * sc
        const reach = H * mix(0.22, 0.34, g.spread) * sc
        oneCap({ foot: [Math.cos(a) * H * 0.04, 0, Math.sin(a) * H * 0.04], top: [Math.cos(a) * reach, h, Math.sin(a) * reach], up: norm([Math.cos(a) * 0.38, 1, Math.sin(a) * 0.38]), bellH: h * 0.42, R: h * 0.16, melt: g.melt, scroll: 0.14, scales: 18, ph: i / n, puddle: i === 0 })
      }
    } else {
      // 'troop': staggered cluster of 3 to 6 tall bells at progressive stages of dissolution!
      const n = Math.max(3, Math.round(g.bells))
      for (let i = 0; i < n; i++) {
        const q = Math.sqrt((i + 0.15) / n), a = i * GOLDEN
        const h = H * mix(1.0, 0.44, q) * rng.range(0.88, 1.06)
        const off = H * q * mix(0.16, 0.32, g.spread)
        const stage = mix(1.05, 0.35, q)
        oneCap({
          foot: [Math.cos(a) * off * 0.42, 0, Math.sin(a) * off * 0.42],
          top: [Math.cos(a) * off, h, Math.sin(a) * off],
          up: norm([Math.cos(a) * q * 0.28, 1, Math.sin(a) * q * 0.28]),
          bellH: h * rng.range(0.38, 0.48), R: h * rng.range(0.14, 0.2),
          melt: clamp(g.melt * stage, 0.22, 0.92), scroll: stage > 0.75 ? rng.range(0.15, 0.45) : 0.06,
          scales: Math.round(22 * (1.1 - q * 0.4)), ph: i / n, puddle: i === 0,
        })
      }
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 7. RINGTOWERS — many-storied pagoda caps on one stem, each smaller, rims
//    joined by taut harp-threads, gills lit in turn from bottom to top.
// ---------------------------------------------------------------------------
defineFamily({
  id: 'ringtower', poster: 107, name: 'Ringtowers', habitat: 'rot', echo: 'tiered pagoda mushrooms and veiled parasols',
  about: 'Many-storied caps threaded up a single fluted spire, each smaller than the last. Gossamer harp-threads stitch rim to rim, and the underside gills ignite floor by floor from bottom to top.',
  height: [1.2, 11], skins: { plain: 3, banded: 3, mottled: 2, marbled: 1 }, roots: { buttress: 3, web: 2, sprawl: 1 }, nouns: ['tower', 'pagoda', 'tier', 'spire', 'lantern'],
  genes: {
    stories: [4, 9, 6, 'Stories', 'shape'],
    baseWidth: [0.22, 0.38, 0.3, 'Lowest cap', 'shape'],
    upturn: [0.05, 0.55, 0.28, 'Eaves upturn', 'shape'],
    threads: [12, 26, 18, 'Rim threads', 'cover'],
    twist: [-0.8, 0.8, 0.25, 'Thread twist', 'shape'],
    lean: [0, 0.45], rootCount: [5, 10],
    breath: [0.25, 0.65], beat: [0.1, 0.3], tempo: [0.1, 0.25],
    run: [0.85, 1], ring: [0, 0.15], dots: [0, 0], spark: [0, 0], signal: [0.22, 0.5], train: [1.1, 1.8], sharp: [0.55, 0.9], veins: [0.3, 0.7],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['pagoda', 'leaning', 'twin', 'helix']))
    const stories = Math.round(g.stories), threadN = ctx.count(Math.round(g.threads))
    const leanA = rng.range(0, TAU), baseR = H * g.baseWidth, stemR0 = H * rng.range(0.032, 0.048)

    // Helper: build one complete storied spire along a spine curve and return its tier cap rim samplers.
    const buildTower = (spinePts, sCount, maxCapR, rBase, isMain) => {
      const fs = frames(spinePts), N = fs.length - 1
      const atT = t => fs[Math.min(N, Math.max(0, Math.round(t * N)))]
      const tierTs = Array.from({ length: sCount }, (_, j) => mix(0.24, 0.88, j / Math.max(1, sCount - 1)))

      // Fluted central stem with dressed bulbous collar swells beneath every story cap!
      m.at()
      tube(m, fs, {
        keepRoot: true, sides: ctx.sides(14), cap: 'round',
        radius: t => {
          let collar = 0
          for (const tt of tierTs) collar += 0.38 * Math.exp(-((t - (tt - 0.02)) ** 2) * 900)
          return rBase * (1.12 - t * 0.68 + 0.85 * Math.exp(-t * 14) + collar)
        },
        section: a => 1 + 0.1 * Math.cos(a * 9),
        paint: (t, a, p) => m.root(atT(t).o, [0, 1, 0], false)
          .bind(0.04 + t * 0.9, 0.15).flex(0).skin(0.3, 0.48)
          .ink(ctx.mark(pal.stemAt(clamp(0.06 + t * 0.82)), p, t), ctx.ground(p))
          .glow(pal.glow, Math.max(0, -Math.cos(a * 9)) ** 8 * 0.25 * ctx.lit),
      })

      // Stories from bottom (j = 0) to top (j = sCount - 1), each strictly smaller.
      const caps = []
      for (let j = 0; j < sCount; j++) {
        const tierT = j / Math.max(1, sCount - 1), st = tierTs[j], fSpine = atT(st)
        const capR = maxCapR * (1 - 0.7 * tierT ** 0.85)
        const sR = rBase * (1.12 - st * 0.68) / Math.max(0.02, capR)
        const capUp = kind === 'leaning' ? norm(add(fSpine.y, [0, 1.4, 0])) : norm(add(fSpine.y, [0, 3.2, 0]))
        const ecc = kind === 'helix' ? capR * 0.24 : 0, ea = j * 1.45 + leanA
        const capO = add(fSpine.o, [Math.cos(ea) * ecc, 0, Math.sin(ea) * ecc])
        const cap = storyCap(ctx, m, frame(capO, capUp, [1, 0, 0]), capR, {
          stemR: sR, tierT, gills: Math.max(12, Math.round(mix(28, 12, tierT))),
          upturn: g.upturn, wave: rng.range(0.02, 0.06), isTop: j === sCount - 1, phase: tierT,
        })
        caps.push({ ...cap, tierT, capR, center: capO })
      }

      // Apical glowing finial lantern crystal at the very peak of the spire.
      const peak = fs[N], fSz = rBase * 1.45
      m.at().root(peak.o, peak.y, true); m.held = true
      turned(m, mad(peak.o, peak.y, -fSz * 0.2), peak.y, fSz, PROFILES.crystal, {
        sides: ctx.sides(8),
        paint: v => m.bind(0.96, 0.15).flex(0, 0.1, 0).skin(0.75, 0.96, 0.35).ink(pal.tip).glow(pal.glow2, (0.55 + 0.45 * v) * ctx.lit),
      })
      m.held = false

      // Rim-to-rim taut luminous harp-threads stitching story j -> story j + 1, with glowing dew-beads!
      const thR = Math.max(H * 0.0018, rBase * 0.065), twistStep = g.twist * 0.65
      for (let j = 0; j < caps.length - 1; j++) {
        const A = caps[j], B = caps[j + 1], nT = Math.max(8, Math.round(threadN * mix(1, 0.65, A.tierT)))
        for (let i = 0; i < nT; i++) {
          const a0 = i / nT * TAU + j * 0.25, a1 = a0 + twistStep
          const p0 = A.rimAt(a0), p1 = B.rimAt(a1)
          // Graceful inward hyperboloid waist curve between rims.
          const mid = lerp(p0, p1, 0.5), axisMid = lerp(A.center, B.center, 0.5)
          const waist = lerp(mid, axisMid, 0.16)
          const pts = curve([p0, waist, p1], ctx.k(7, 4))
          m.at()
          tube(m, pts, {
            keepRoot: true, sides: 4, cap: 'none',
            radius: t => thR * (1.1 - 0.35 * Math.sin(t * Math.PI)),
            paint: t => m.root(p0, [0, 1, 0], true).bind(0.04 + mix(A.tierT, B.tierT, t) * 0.9, 0.15)
              .flex(H * 0.014 * Math.sin(t * Math.PI), 0.05, a0 / TAU)
              .skin(0.75, 0.85).ink(pal.threadAt(t))
              .glow(mixCol(pal.glow, pal.glow2, t), (0.35 + 0.45 * Math.sin(t * Math.PI)) * ctx.lit),
          })
          // Tiny luminous bead on the lower rim anchor & mid-span on alternating threads.
          if (i % 2 === 0) {
            m.root(p0, [0, 1, 0], true); m.held = true
            turned(m, waist, [0, -1, 0], thR * 2.4, PROFILES.ball, {
              sides: 5,
              paint: () => m.bind(0.04 + (A.tierT + B.tierT) * 0.45, 0.15).flex(H * 0.014, 0.05, a0 / TAU)
                .skin(0.85, 0.95).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit),
            })
            m.held = false
          }
        }
      }
      // Top eaves threads rising up to the finial spire + bottom eaves guy-threads anchoring gently down to ground!
      const topCap = caps[caps.length - 1], topAnchor = mad(peak.o, peak.y, fSz * 1.4)
      for (let i = 0; i < Math.max(6, Math.round(threadN * 0.5)); i++) {
        const a = i / Math.max(6, Math.round(threadN * 0.5)) * TAU, p0 = topCap.rimAt(a)
        tube(m.at(), [p0, lerp(p0, topAnchor, 0.5), topAnchor], {
          keepRoot: true, sides: 4, cap: 'none', radius: () => thR * 0.8,
          paint: t => m.root(p0, [0, 1, 0], true).bind(0.94, 0.15).flex(0, 0.05, a / TAU).skin(0.8, 0.8).ink(pal.threadAt(t)).glow(pal.glow2, 0.65 * ctx.lit),
        })
      }
      if (isMain) {
        const botCap = caps[0], guyN = Math.max(6, Math.round(threadN * 0.55))
        for (let i = 0; i < guyN; i++) {
          const a = i / guyN * TAU, p0 = botCap.rimAt(a)
          const gPt = [p0[0] * 0.82, 0.01 * H, p0[2] * 0.82]
          const mid = lerp(p0, gPt, 0.5)
          tube(m.at(), curve([p0, [mid[0] * 0.86, mid[1], mid[2] * 0.86], gPt], 6), {
            keepRoot: true, sides: 4, cap: 'none', radius: () => thR * 0.85,
            paint: t => m.root(p0, [0, -1, 0], true).bind(0.04 * (1 - t), 0.15).flex(H * 0.015 * Math.sin(t * Math.PI), 0.05, a / TAU)
              .skin(0.75, 0.8).ink(pal.threadAt(1 - t)).glow(pal.glow, (0.5 - t * 0.3) * ctx.lit),
          })
        }
      }
      return caps
    }

    stock.roots(ctx, m, fungalFoot(stemR0 * 2.2))

    if (kind === 'twin') {
      // Forked twin spire towers with aerial cross-bridging harp threads between their stories!
      const lx = Math.cos(leanA), lz = Math.sin(leanA)
      const mainSpine = curve([
        [0, 0, 0], [-lx * H * 0.1, H * 0.34, -lz * H * 0.1],
        [-lx * H * 0.18, H * 0.68, -lz * H * 0.18], [-lx * H * 0.16, H * 0.96, -lz * H * 0.16],
      ], ctx.k(26, 12))
      const subH = H * rng.range(0.64, 0.78)
      const subSpine = curve([
        [0, 0, 0], [lx * H * 0.16, subH * 0.35, lz * H * 0.16],
        [lx * H * 0.28, subH * 0.72, lz * H * 0.28], [lx * H * 0.26, subH, lz * H * 0.26],
      ], ctx.k(20, 10))
      const cA = buildTower(mainSpine, stories, baseR * 0.68, stemR0, true)
      const cB = buildTower(subSpine, Math.max(3, stories - 2), baseR * 0.52, stemR0 * 0.76, false)
      // Cross-bridging silk threads linking facing rims of the two spires!
      const pairs = Math.min(cA.length, cB.length)
      for (let j = 0; j < pairs; j++) {
        for (let k = -1; k <= 1; k++) {
          const p0 = cA[j].rimAt(leanA + k * 0.35), p1 = cB[j].rimAt(leanA + Math.PI - k * 0.35)
          const mid = lerp(p0, p1, 0.5)
          const pts = curve([p0, [mid[0], Math.max(0.05 * H, mid[1] - dist(p0, p1) * 0.22), mid[2]], p1], 7)
          tube(m.at(), pts, {
            keepRoot: true, sides: 4, cap: 'none', radius: () => stemR0 * 0.055,
            paint: t => m.root(p0, [0, 1, 0], true).bind(0.04 + cA[j].tierT * 0.9, 0.15)
              .flex(H * 0.02 * Math.sin(t * Math.PI), 0.05, j / pairs)
              .skin(0.8, 0.85).ink(pal.threadAt(0.5)).glow(pal.glow2, (0.45 + 0.45 * Math.sin(t * Math.PI)) * ctx.lit),
          })
        }
      }
    } else if (kind === 'leaning') {
      const lx = Math.cos(leanA), lz = Math.sin(leanA), bend = H * rng.range(0.24, 0.38)
      const spine = curve([
        [0, 0, 0], [lx * bend * 0.32, H * 0.34, lz * bend * 0.32],
        [lx * bend * 0.82, H * 0.68, lz * bend * 0.82], [lx * bend, H * 0.95, lz * bend],
      ], ctx.k(28, 12))
      buildTower(spine, stories, baseR, stemR0, true)
    } else if (kind === 'helix') {
      const rad = H * rng.range(0.05, 0.1), turns = rng.range(1.2, 2.2), spN = ctx.k(28, 12)
      const spine = Array.from({ length: spN + 1 }, (_, i) => {
        const t = i / spN, a = leanA + t * turns * TAU, r = rad * Math.sin(t * Math.PI)
        return [Math.cos(a) * r, t * H * 0.96, Math.sin(a) * r]
      })
      buildTower(spine, stories, baseR * 0.92, stemR0, true)
    } else {
      // 'pagoda': stately straight or softly S-curved spire.
      const lx = Math.cos(leanA) * H * g.lean * 0.14, lz = Math.sin(leanA) * H * g.lean * 0.14
      const spine = curve([[0, 0, 0], [lx * 0.6, H * 0.34, lz * 0.6], [-lx * 0.3, H * 0.68, -lz * 0.3], [lx * 0.25, H * 0.96, lz * 0.25]], ctx.k(26, 12))
      buildTower(spine, stories, baseR, stemR0, true)
    }
    m.at()
  },
})

// ---------------------------------------------------------------------------
// 8. THREADCITIES — netted, tent-like mycelium web of cords rising from the
//    ground to swollen nodes and little fruiting lamps, pulses racing through.
// ---------------------------------------------------------------------------
defineFamily({
  id: 'threadcity', poster: 108, name: 'Threadcities', habitat: 'rot', echo: 'bioluminescent mycelium webs and fairy lamps',
  about: 'A tent-like tension city of anastomosing mycelium cords rising from the soil to swollen junction nodes and miniature fruiting lamps, with bright nerve-pulses racing endlessly along every strand.',
  height: [0.6, 5.5], skins: { plain: 4, mottled: 1 }, roots: { web: 3, none: 1 }, nouns: ['city', 'web', 'tent', 'net', 'loom'],
  genes: {
    ribs: [5, 9, 7, 'Main cables', 'shape'],
    spread: [0.35, 1],
    lamps: [10, 28, 18, 'Fruiting lamps', 'tips'],
    veils: [0.15, 0.65, 0.38, 'Web membranes', 'cover'],
    cordWidth: [0.008, 0.018, 0.012, 'Cord width', 'shape'],
    breath: [0.15, 0.45], throb: [0.1, 0.4], tempo: [0.2, 0.5],
    run: [0.55, 1], dots: [0.65, 1], spark: [0.25, 0.65], signal: [0.5, 1.1], train: [2.5, 5.5], sharp: [0.6, 0.95], veins: [0.4, 0.85],
  },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx
    const kind = ctx.once('kind', r => r.pick(['pavilion', 'bridge', 'spire', 'atrium']))
    const lampKind = ctx.once('lamp', r => r.pick(['bell', 'chalice', 'orb', 'parasol']))
    const ribs = Math.round(g.ribs), W = H * mix(0.42, 0.72, g.spread), r0 = H * g.cordWidth, yaw = rng.range(0, TAU)
    const nodes = [], edges = [], bays = []
    const addNode = (p, isGround, isPeak = false) => {
      const n = { p: [p[0], Math.max(0.008 * H, p[1]), p[2]], h01: clamp(p[1] / H), isGround, isPeak, deg: 0, phase: rng.next() }
      nodes.push(n); return n
    }
    const link = (a, b, weight = 1, sag = -0.08) => {
      if (a === b || dist(a.p, b.p) < H * 0.035) return
      a.deg++; b.deg++
      edges.push({ a, b, weight, sag, phase: rng.next() })
    }

    if (kind === 'pavilion') {
      // Soaring circular tension-tent: ground ring -> mid ring -> upper ring -> crown peak!
      const peak = addNode([rng.range(-0.06, 0.06) * W, H * 0.84, rng.range(-0.06, 0.06) * W], false, true)
      const gRing = [], mRing = [], uRing = []
      for (let i = 0; i < ribs; i++) {
        const a = yaw + i / ribs * TAU + rng.range(-0.14, 0.14), j = rng.range(0.84, 1.16)
        gRing.push(addNode([Math.cos(a) * W * j, 0.01 * H, Math.sin(a) * W * j], true))
        mRing.push(addNode([Math.cos(a + 0.14) * W * 0.62 * j, H * rng.range(0.32, 0.44), Math.sin(a + 0.14) * W * 0.62 * j], false))
        uRing.push(addNode([Math.cos(a - 0.1) * W * 0.28 * j, H * rng.range(0.62, 0.74), Math.sin(a - 0.1) * W * 0.28 * j], false))
      }
      for (let i = 0; i < ribs; i++) {
        const nxt = (i + 1) % ribs
        link(gRing[i], mRing[i], 1.25, 0.06)
        link(mRing[i], uRing[i], 1.1, 0.05)
        link(uRing[i], peak, 1.0, 0.04)
        link(mRing[i], mRing[nxt], 0.72, -0.14)
        link(uRing[i], uRing[nxt], 0.68, -0.12)
        link(gRing[i], mRing[nxt], 0.52, -0.06)
        link(mRing[i], uRing[nxt], 0.55, -0.08)
        bays.push([mRing[i], uRing[i], uRing[nxt]], [uRing[i], uRing[nxt], peak])
      }
    } else if (kind === 'bridge') {
      // Multi-peaked ridge-tent / mycelium aqueduct spanning 3 uneven spire peaks!
      const peaksN = 3, fx = Math.cos(yaw), fz = Math.sin(yaw), sx = -fz, sz = fx
      const ridge = [], leftG = [], rightG = [], leftM = [], rightM = []
      for (let i = 0; i < peaksN; i++) {
        const u = (i / (peaksN - 1) - 0.5) * 2, h = H * (i === 1 ? 0.86 : rng.range(0.58, 0.76))
        const cx = fx * u * W * 0.85, cz = fz * u * W * 0.85
        const pk = addNode([cx + sx * rng.range(-0.1, 0.1) * W, h, cz + sz * rng.range(-0.1, 0.1) * W], false, true)
        ridge.push(pk)
        const span = W * rng.range(0.45, 0.68)
        const lg = addNode([cx - sx * span, 0.01 * H, cz - sz * span], true)
        const rg = addNode([cx + sx * span, 0.01 * H, cz + sz * span], true)
        const lm = addNode([cx - sx * span * 0.56, h * rng.range(0.44, 0.58), cz - sz * span * 0.56], false)
        const rm = addNode([cx + sx * span * 0.56, h * rng.range(0.44, 0.58), cz + sz * span * 0.56], false)
        leftG.push(lg); rightG.push(rg); leftM.push(lm); rightM.push(rm)
        link(lg, lm, 1.2, 0.04); link(lm, pk, 1.1, 0.05)
        link(rg, rm, 1.2, 0.04); link(rm, pk, 1.1, 0.05)
        link(lm, rm, 0.6, -0.16)
      }
      // End anchors for ridge tent.
      const endA = addNode([-fx * W * 1.22, 0.01 * H, -fz * W * 1.22], true)
      const endB = addNode([fx * W * 1.22, 0.01 * H, fz * W * 1.22], true)
      link(endA, ridge[0], 1.1, -0.08); link(endB, ridge[peaksN - 1], 1.1, -0.08)
      for (let i = 0; i < peaksN - 1; i++) {
        link(ridge[i], ridge[i + 1], 1.15, -0.22)
        link(leftM[i], leftM[i + 1], 0.72, -0.14)
        link(rightM[i], rightM[i + 1], 0.72, -0.14)
        link(leftM[i], ridge[i + 1], 0.55, -0.08)
        link(rightM[i], ridge[i + 1], 0.55, -0.08)
        link(leftG[i], leftM[i + 1], 0.5, -0.05)
        link(rightG[i], rightM[i + 1], 0.5, -0.05)
        bays.push([leftM[i], ridge[i], ridge[i + 1]], [rightM[i], ridge[i], ridge[i + 1]])
      }
    } else if (kind === 'spire') {
      // Tall narrow geodesic-like mycelium obelisk-tent with 3 stacked cross-braced rings.
      const sW = W * 0.62, peak = addNode([0, H * 0.9, 0], false, true), rings = []
      const ringN = Math.max(4, Math.min(7, ribs - 1))
      for (let tier = 0; tier < 3; tier++) {
        const t = tier / 2, rad = sW * mix(1.0, 0.32, t ** 0.9), y = tier === 0 ? 0.01 * H : H * mix(0.32, 0.66, (tier - 1))
        const row = []
        for (let i = 0; i < ringN; i++) {
          const a = yaw + (i + tier * 0.45) / ringN * TAU
          row.push(addNode([Math.cos(a) * rad, y + (tier ? rng.range(-0.04, 0.04) * H : 0), Math.sin(a) * rad], tier === 0))
        }
        rings.push(row)
      }
      for (let tier = 0; tier < 3; tier++) {
        const row = rings[tier]
        for (let i = 0; i < ringN; i++) {
          const nxt = (i + 1) % ringN
          if (tier > 0) link(row[i], row[nxt], 0.75, -0.1)
          if (tier < 2) {
            link(row[i], rings[tier + 1][i], 1.15 - tier * 0.1, 0.03)
            link(row[i], rings[tier + 1][nxt], 0.62, -0.04)
            bays.push([row[i], rings[tier + 1][i], rings[tier + 1][nxt]])
          } else {
            link(row[i], peak, 1.0, 0.03)
            bays.push([row[i], row[nxt], peak])
          }
        }
      }
    } else {
      // 'atrium': hollow ring of 4 to 6 web-towers joined by high aerial catenary bridges around a lit heart-node!
      const towers = rng.int(4, 6), heart = addNode([0, H * 0.14, 0], false, false)
      const tops = [], mids = []
      for (let i = 0; i < towers; i++) {
        const a = yaw + i / towers * TAU, tH = H * rng.range(0.62, 0.88)
        const cR = W * 0.66, pT = addNode([Math.cos(a) * cR * 0.82, tH, Math.sin(a) * cR * 0.82], false, true)
        const pM = addNode([Math.cos(a) * cR * 0.68, tH * 0.46, Math.sin(a) * cR * 0.68], false)
        const g1 = addNode([Math.cos(a - 0.34) * cR * 1.18, 0.01 * H, Math.sin(a - 0.34) * cR * 1.18], true)
        const g2 = addNode([Math.cos(a + 0.34) * cR * 1.18, 0.01 * H, Math.sin(a + 0.34) * cR * 1.18], true)
        tops.push(pT); mids.push(pM)
        link(g1, pM, 1.15, 0.04); link(g2, pM, 1.15, 0.04)
        link(pM, pT, 1.2, 0.03); link(g1, pT, 0.72, 0.05)
        link(heart, pM, 0.7, -0.14)
        bays.push([g1, pM, pT], [g2, pM, pT])
      }
      for (let i = 0; i < towers; i++) {
        const nxt = (i + 1) % towers
        link(tops[i], tops[nxt], 0.95, -0.24)
        link(mids[i], mids[nxt], 0.75, -0.16)
        link(mids[i], tops[nxt], 0.52, -0.1)
        bays.push([mids[i], tops[i], tops[nxt]])
      }
      // Ground anchors for central heart node.
      for (let i = 0; i < towers; i++) {
        const a = yaw + (i + 0.5) / towers * TAU
        link(addNode([Math.cos(a) * W * 0.26, 0.01 * H, Math.sin(a) * W * 0.26], true), heart, 0.65, 0.04)
      }
    }

    // Draw all anastomosing mycelium cords: flaring smoothly into every junction node, shared bind.y = 0.2!
    const edgeMidpoints = []
    for (const e of edges) {
      const L = dist(e.a.p, e.b.p), mid = lerp(e.a.p, e.b.p, 0.5)
      const bow = [mid[0], Math.max(0.018 * H, mid[1] + e.sag * L), mid[2]]
      const pts = curve([e.a.p, lerp(e.a.p, bow, 0.55), bow, lerp(bow, e.b.p, 0.45), e.b.p], ctx.k(10, 5))
      const rad = r0 * e.weight
      m.at()
      tube(m, pts, {
        keepRoot: true, sides: ctx.sides(e.weight > 0.9 ? 8 : 6), cap: 'round',
        radius: t => rad * (1 + 0.52 * (Math.exp(-t * 16) + Math.exp(-(1 - t) * 16)) - 0.18 * Math.sin(t * Math.PI)),
        paint: (t, a, p) => {
          const h = mix(e.a.h01, e.b.h01, t)
          m.root(pts[Math.round(t * (pts.length - 1))], [0, 1, 0], false)
            .bind(h * 0.78, 0.2)
            .flex(L * 0.032 * Math.sin(t * Math.PI), t, e.phase)
            .skin(0.62, 0.75, 0.18)
            .ink(pal.stemAt(clamp(0.15 + h * 0.75)), ctx.ground(p))
            .glow(e.weight > 0.9 ? pal.glow : pal.glow2, (0.38 + 0.42 * h) * ctx.lit)
        },
      })
      if (e.a.h01 > 0.25 && e.b.h01 > 0.25) edgeMidpoints.push({ p: bow, h01: clamp(bow[1] / H), phase: e.phase })
    }

    // Selective translucent tension-web membrane gussets tucked into some upper bays (leaving airy windows!).
    for (let i = 0; i < bays.length; i++) {
      if (!rng.chance(g.veils)) continue
      const [a, b, c] = bays[i]
      webBay(ctx, m, a.p, b.p, c.p, { hA: a.h01, hB: b.h01, hC: c.h01, phase: i / Math.max(1, bays.length) })
    }

    // Swollen pulsing ganglion knots at every non-ground junction + glowing floor mycelium runners!
    for (const n of nodes) {
      if (n.isGround) {
        // Fine lit floor mycelium runner radiating out from every ground tent-anchor.
        const out = Math.hypot(n.p[0], n.p[2]) > 1e-3 ? norm([n.p[0], 0, n.p[2]]) : [1, 0, 0], rL = W * rng.range(0.24, 0.48), q = rng.range(0, 9)
        const rPts = Array.from({ length: 7 }, (_, j) => {
          const t = j / 6, a = Math.atan2(out[2], out[0]) + Math.sin(t * 4 + q) * 0.35
          return [n.p[0] + Math.cos(a) * rL * t, 0.01 * H * (1 - t * 0.4), n.p[2] + Math.sin(a) * rL * t]
        })
        tube(m.at(), rPts, {
          keepRoot: true, sides: 4, cap: 'point', radius: t => r0 * 0.65 * (1.1 - t * 0.85),
          paint: t => m.root(n.p, [0, 1, 0], false).bind(0, 0.2).flex(0, t, n.phase)
            .skin(0.7, 0.7).ink(pal.threadAt(t)).glow(pal.glow, (0.65 - t * 0.4) * ctx.lit),
        })
      } else {
        myceliumKnot(ctx, m, n.p, r0 * (n.isPeak ? 2.6 : 1.9), { h01: n.h01, phase: n.phase })
      }
    }

    // Village of little glowing fruiting lamps perched atop peak nodes, junction nodes, and ridge cables!
    const lampTarget = ctx.count(Math.round(g.lamps))
    const upperNodes = nodes.filter(n => !n.isGround).sort((a, b) => b.h01 - a.h01)
    let placed = 0
    for (const n of upperNodes) {
      if (placed >= lampTarget) break
      const cluster = n.isPeak ? rng.int(2, 4) : (rng.chance(0.7) ? rng.int(1, 2) : 0)
      for (let k = 0; k < cluster && placed < lampTarget; k++) {
        const a = k * GOLDEN + n.phase * TAU
        const d = norm([Math.cos(a) * (k === 0 ? 0.14 : 0.55), 1, Math.sin(a) * (k === 0 ? 0.14 : 0.55)])
        const sz = H * (n.isPeak && k === 0 ? rng.range(0.048, 0.068) : rng.range(0.024, 0.042))
        fruitingLamp(ctx, m, n.p, d, sz, lampKind, { h01: n.h01, phase: n.phase + k * 0.11 })
        placed++
      }
    }
    // Remaining miniature lamps dotted along high ridge/ring cables!
    for (let i = 0; i < edgeMidpoints.length && placed < lampTarget; i++) {
      const em = edgeMidpoints[i]
      const d = norm([rng.range(-0.3, 0.3), 1, rng.range(-0.3, 0.3)])
      fruitingLamp(ctx, m, em.p, d, H * rng.range(0.02, 0.036), lampKind, { h01: em.h01, phase: em.phase })
      placed++
    }
    stock.roots(ctx, m, fungalFoot(W * 0.35))
    m.at()
  },
})
