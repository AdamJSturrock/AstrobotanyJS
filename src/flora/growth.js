// Space-Colonization & Differential-Growth Procedural Flora Engine (Hero Edition).
// Two biological-morphogenesis engines compiled into AstrobotanyJS family builders:
//   A) Multi-Plan 3D Runions Space-Colonization + Murray's-Law pipe-model vascular/neural/coral/root-cage networks
//      (`spaceColonize`, `makeColonizeBuilder`)
//   B) Multi-Plan 3D Differential-Growth & Labyrinthine Meander morphogenesis: true convoluted brain-coral gyri/sulci,
//      tiered foliose lichens & lettuce corals, pleated ear/gill brackets, buckled curtains, porous sponges, villus carpets & visceral coils
//      (`diffGrowRibbon`, `diffGrowRosette`, `makeDiffGrowthBuilder`)
//
// Zero-tear animation guarantee:
//   - Every structural stem/branch/lobe uses consistent per-ring `m.root(q, UP, false).bind(flexVal, 0).flex(0)` so
//     connected networks breathe, throb, grow, and sway in lockstep without joint drift.
//   - Every attached organ or ruffled margin matches its parent's exact `bind` value at its anchor (`v = 0`)
//     and starts any local `m.flex(amp, v, ph)` strictly at `v = 0`.
import { add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k]

// ============================================================================
// SHARED MORPHOLOGY-MATCHED GROUND ANCHORS (NO COOKIE-CUTTER GLOWING SPIDERWEB)
// ============================================================================

/** Sculpted craggy calcareous reef plinth / mossy boulder seated solidly at y = 0 (zero glow!). */
function drawReefSkirt(ctx, m, H, r, cx = 0, cz = 0, opts = {}) {
  const { rng, pal } = ctx
  const h = opts.height ?? r * rng.range(0.22, 0.34)
  const seed = opts.seed ?? rng.range(0, 99)
  const nu = ctx.k(32, 16), nv = ctx.k(10, 6)
  const sway = opts.sway ?? 0.08
  const isWet = !!opts.wet
  m.at()
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU
    const crag = fbm(Math.cos(a) * 2.1 + seed, v * 2.2, Math.sin(a) * 2.1 + seed, 3)
    const shelf = 1 + 0.18 * crag + 0.08 * Math.sin(a * 5 + seed)
    const rr = r * shelf * mix(1.02, 0.0, Math.pow(v, 1.3))
    const ridge = Math.sin(v * Math.PI * 0.68) * h * (0.88 + 0.28 * crag)
    const yy = v === 0 ? 0 : Math.max(0.002, ridge)
    return [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const [f1, f2] = cells(p[0] * 5.5 / H + seed, p[1] * 5.5 / H, p[2] * 5.5 / H)
      const pit = smooth(0.06, 0.32, f2 - f1)
      const n = fbm(p[0] * 7 / H + seed, p[1] * 7 / H, p[2] * 7 / H, 2)
      // Muted calcareous reef stone / weathered dark rock tone (never a bright neon pancake!)
      const stone = [0.16, 0.15, 0.14]
      const base = mixc(mixc(pal.base, stone, 0.55), pal.stemAt(0.18 + v * 0.25), 0.28 + pit * 0.35)
      const rock = mixc(base, pal.rim, smooth(0.25, 0.85, n) * 0.18)
      const ao = (0.28 + 0.65 * pit) * ctx.ground(p)
      const fl = clamp(p[1] / Math.max(0.05, H), 0, 1) * sway
      m.root(p, UP, false).bind(fl, 0).flex(0).skin(isWet ? 0.38 : 0.18, isWet ? 0.62 : 0.3, 0.03).ink(ctx.mark(rock, p, v), ao).glow()
    },
  })
  m.at()
}

/** Sculpted fleshy bulbous corm / holdfast with gnarled gripping haptera claws diving into y = 0. */
function drawBulbCorm(ctx, m, H, r, cx = 0, cz = 0, opts = {}) {
  const { rng, pal } = ctx
  const h = opts.height ?? r * 0.68
  const seed = rng.range(0, 99)
  const sway = opts.sway ?? 0.08
  const claws = Math.max(4, Math.round(ctx.k(opts.claws ?? 7, 4)))
  // Central fleshy corm mound
  m.at()
  surface(m, ctx.k(20, 12), ctx.k(8, 5), (u, v) => {
    const a = u * TAU
    const lump = 1 + 0.14 * Math.sin(a * 4 + seed) + 0.09 * fbm(Math.cos(a) * 2 + seed, v * 2, Math.sin(a) * 2, 2)
    const rr = r * 0.76 * lump * Math.cos(v * Math.PI * 0.5)
    const yy = v === 0 ? 0 : Math.sin(v * Math.PI * 0.5) * h
    return [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const col = ctx.mark(mixc(pal.base, pal.stemAt(0.18 + v * 0.35), 0.45 + v * 0.35), p, v)
      const fl = clamp(p[1] / Math.max(0.05, H), 0, 1) * sway
      m.root(p, UP, false).bind(fl, 0).flex(0).skin(0.45, 0.68, 0.08).ink(col, (0.48 + 0.52 * v) * ctx.ground(p)).glow()
    },
  })
  // Radiating gripping haptera claws curving out and down into the substrate
  for (let i = 0; i < claws; i++) {
    const a = (i / claws) * TAU + rng.range(-0.22, 0.22)
    const reach = r * rng.range(1.05, 1.55)
    const archH = h * rng.range(0.42, 0.68)
    const w0 = r * rng.range(0.15, 0.22)
    const pts = []
    const steps = ctx.k(7, 4)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const bend = a + Math.sin(t * Math.PI + seed + i) * 0.24
      const rr = mix(r * 0.25, reach, t)
      const yy = Math.max(0, archH * (1 - t) * (1 - 0.3 * t) + Math.sin(t * Math.PI) * archH * 0.28)
      pts.push([cx + Math.cos(bend) * rr, s === steps ? 0 : yy, cz + Math.sin(bend) * rr])
    }
    m.at()
    tube(m, pts, {
      sides: ctx.sides(6), keepRoot: true, cap: 'point',
      radius: t => w0 * mix(1.0, 0.22, Math.pow(t, 0.85)) * (1 + 0.1 * Math.sin(t * 14 + i)),
      paint: (t, a2, p) => {
        const col = ctx.mark(mixc(pal.base, pal.stemAt(0.12 + t * 0.28), 0.5), p, t)
        const fl = clamp(p[1] / Math.max(0.05, H), 0, 1) * sway
        m.root(p, UP, false).bind(fl, 0).flex(0).skin(0.38, 0.58, 0.06).ink(col, (0.45 + 0.5 * (1 - t * 0.4)) * ctx.ground(p)).glow()
      },
    })
  }
  m.at()
}

/** Sculpted gnarled woody/fungal pedestal foot with fluted bark ribs and buttress toes (zero glow). */
function drawGnarledFoot(ctx, m, H, r, cx = 0, cz = 0, opts = {}) {
  const { rng, pal } = ctx
  const h = opts.height ?? r * 0.72
  const ribs = rng.int(5, 8)
  const seed = rng.range(0, 99)
  const sway = opts.sway ?? 0.08
  m.at()
  surface(m, ctx.k(26, 14), ctx.k(9, 5), (u, v) => {
    const a = u * TAU
    const flute = 1 + 0.26 * Math.abs(Math.cos(a * ribs * 0.5 + v * 1.4 + seed)) * (1 - v * 0.65)
    const rr = r * mix(1.18, 0.24, Math.pow(v, 0.78)) * flute
    const yy = v * h
    return [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU
      const groove = Math.abs(Math.cos(a * ribs * 0.5 + v * 1.4 + seed))
      const col = ctx.mark(mixc(pal.base, pal.stemAt(0.12 + v * 0.32), 0.35 + groove * 0.45), p, v)
      const ao = (0.36 + 0.64 * groove) * ctx.ground(p)
      const fl = clamp(p[1] / Math.max(0.05, H), 0, 1) * sway
      m.root(p, UP, false).bind(fl, 0).flex(0).skin(0.22, 0.38, 0.04).ink(col, ao).glow()
    },
  })
  m.at()
}

/** Dispatch a varied, morphology-matched ground anchor without ever stamping a neon spiderweb. */
function drawGroundAnchor(ctx, m, H, r, origins, anchorKind, opts = {}) {
  const list = origins && origins.length ? origins : [[0, 0, 0]]
  const sway = opts.sway ?? 0.08
  if (anchorKind === 'reef_skirt') {
    for (const o of list) drawReefSkirt(ctx, m, H, list.length > 1 ? r * 0.78 : r, o[0], o[2], opts)
    return
  }
  if (anchorKind === 'bulb_corm') {
    for (const o of list) drawBulbCorm(ctx, m, H, list.length > 1 ? r * 0.72 : r, o[0], o[2], opts)
    return
  }
  if (anchorKind === 'gnarled_foot') {
    for (const o of list) drawGnarledFoot(ctx, m, H, list.length > 1 ? r * 0.74 : r, o[0], o[2], opts)
    return
  }
  // Custom lockstep mangrove prop-stilts anchored directly on real trunk nodes (zero floating, zero tear!)
  if (anchorKind === 'stilts') {
    const { rng, pal } = ctx
    const anchors = opts.stiltNodes && opts.stiltNodes.length ? opts.stiltNodes : list.map(o => ({ p: [o[0], H * 0.16, o[2]], r: r * 0.55 }))
    const perTrunk = anchors.length > 2 ? 2 : 5
    for (let ai = 0; ai < anchors.length; ai++) {
      const q = anchors[ai]
      for (let i = 0; i < perTrunk; i++) {
        const a = (i / perTrunk) * TAU + ai * 1.1 + rng.range(-0.28, 0.28)
        const reach = H * rng.range(0.18, 0.32)
        const w = Math.max(H * 0.011, (q.r ?? r * 0.4) * 0.42)
        const steps = ctx.k(9, 5)
        const pts = []
        for (let s = 0; s <= steps; s++) {
          const t = s / steps
          const rr = reach * Math.pow(t, 0.75)
          const yy = Math.max(0, q.p[1] * (1 - Math.pow(t, 1.85)))
          pts.push([q.p[0] + Math.cos(a) * rr, s === steps ? 0 : yy, q.p[2] + Math.sin(a) * rr])
        }
        m.at()
        tube(m, pts, {
          sides: ctx.sides(6), keepRoot: true, cap: 'point',
          radius: t => w * (1.1 - 0.35 * t + 0.45 * smooth(0.88, 1, t)),
          paint: (t, a2, p) => {
            const col = ctx.mark(mixc(pal.base, pal.stemAt(0.28 - t * 0.14), 0.55), p, t)
            const fl = clamp(p[1] / Math.max(0.05, H), 0, 1) * sway
            m.root(p, UP, false).bind(fl, 0).flex(0).skin(0.25, 0.48, 0.05).ink(col, (0.45 + 0.5 * (1 - t * 0.3)) * ctx.ground(p)).glow()
          },
        })
      }
    }
    m.at()
    return
  }
  // Use stock ROOTS.buttress / sprawl / loops with dimmed glow so roots read as sculptural wood/tendon, never neon!
  const fn = ROOTS[anchorKind] ?? ROOTS.sprawl
  const dimCtx = { ...ctx, lit: ctx.lit * 0.14, g: { ...ctx.g, rootCount: list.length > 1 ? 3 : (ctx.g.rootCount ?? 5), rootReach: list.length > 1 ? 0.62 : 0.85 } }
  for (let i = 0; i < list.length; i++) {
    const o = list[i]
    const rr = list.length > 1 ? r * 0.7 : r
    const sk = {
      limbs: [{
        nodes: [
          { p: [o[0], 0, o[2]], r: rr, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
          { p: [o[0], H * 0.22, o[2]], r: rr * 0.52, t: 0.22, flex: 0.04, phase: 0, len: H * 0.22, u: 1 },
        ],
        depth: 0, dir: UP,
      }],
      tips: [], height: H, length: H,
    }
    fn(dimCtx.fork('root' + i), m.at().flex(0).glow(), sk)
  }
  m.at().flex(0).glow()
}

// ============================================================================
// PART A: MULTI-PLAN 3D SPACE-COLONIZATION ENGINE (Runions + Murray's Law)
// ============================================================================

/** Sample a deterministic 3D attractor cloud for 15 distinct biological silhouettes. */
function generateCloud(rng, shape, count, H, opts = {}) {
  const pts = []
  const sx = opts.spreadX ?? 0.44, sy = opts.spreadY ?? 0.52, sz = opts.spreadZ ?? sx
  const y0 = opts.cloudY0 ?? 0.34, y1 = opts.cloudY1 ?? 0.96
  const cy = (y0 + y1) * 0.5 * H, ry = (y1 - y0) * 0.5 * H
  const rx = sx * H, rz = sz * H
  const leanX = (opts.cloudShiftX ?? 0) * H
  const leanZ = (opts.cloudShiftZ ?? 0) * H
  const windAng = opts.windAng ?? 0
  const cw = Math.cos(windAng), sw = Math.sin(windAng)
  const rotY = (x, z) => [x * cw - z * sw, x * sw + z * cw]

  for (let i = 0; i < count; i++) {
    let p
    if (shape === 'sphere') {
      const u = rng.range(-1, 1), a = rng.range(0, TAU), r = Math.cbrt(rng.range(0.14, 1))
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      p = [Math.cos(a) * s * r * rx, cy + u * r * ry, Math.sin(a) * s * r * rz]
    } else if (shape === 'twin_lobe') {
      // Dramatic bifurcated double-crown canopy with staggered lobe heights
      const side = i % 2 === 0 ? 1 : -1
      const u = rng.range(-1, 1), a = rng.range(0, TAU), r = Math.cbrt(rng.range(0.12, 1))
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      const lx = side * rx * 0.62 + Math.cos(a) * s * r * rx * 0.66
      const lz = side * rz * 0.18 + Math.sin(a) * s * r * rz * 0.62
      const [rxp, rzp] = rotY(lx, lz)
      const ly = cy + (side > 0 ? 0.14 : -0.1) * ry + u * r * ry * 0.72
      p = [rxp, ly, rzp]
    } else if (shape === 'windswept') {
      // Dramatic asymmetric wind-bent coastal bonsai / current-swept plume
      const t = rng.range(0, 1), a = rng.range(0, TAU), rad = Math.sqrt(rng.range(0.05, 1))
      const sweep = Math.pow(t, 1.15) * rx * 1.45
      const lx = sweep + Math.cos(a) * rad * rx * mix(0.28, 0.72, t)
      const lz = Math.sin(a) * rad * rz * mix(0.22, 0.56, t)
      const [rxp, rzp] = rotY(lx, lz)
      const ly = mix(y0 * H, y1 * H, Math.pow(t, 0.72)) + Math.sin(t * Math.PI) * ry * 0.18
      p = [rxp, ly, rzp]
    } else if (shape === 'weeping') {
      // Wide arched chandelier canopy cascading outward & downward at the outer fringe
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.05, 1))
      const rr = r * rx * 1.32
      const droop = Math.pow(r, 1.8) * ry * 0.95
      const ly = y1 * H - droop + rng.range(-0.08, 0.08) * H
      p = [Math.cos(a) * rr, Math.max(H * 0.18, ly), Math.sin(a) * rr]
    } else if (shape === 'dome') {
      const u = Math.pow(rng.range(0.02, 1), 0.72), a = rng.range(0, TAU), r = Math.pow(rng.range(0.25, 1), 0.45)
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      p = [Math.cos(a) * s * r * rx * 1.18, y0 * H + u * r * (y1 - y0) * H, Math.sin(a) * s * r * rz * 1.18]
    } else if (shape === 'fan') {
      // Wide gorgonian / capillary fan plane with sinuous S-cup curvature
      const t = rng.range(0, 1), a = rng.range(-1.32, 1.32), r = Math.sqrt(rng.range(0.08, 1))
      const lx = Math.sin(a) * r * rx * 1.42
      const ly = y0 * H + (Math.cos(a) * 0.72 + 0.28) * r * (y1 - y0) * H
      const lz = (rng.range(-1, 1) * 0.07 + Math.sin(lx / (rx + 1e-4) * 2.4) * 0.18) * rx * mix(0.6, 1.1, t)
      const [rxp, rzp] = rotY(lx, lz)
      p = [rxp, Math.max(H * 0.14, ly), rzp]
    } else if (shape === 'twin_wing') {
      // Two angled overlapping coral fan wings in a dramatic V-chalice silhouette
      const wing = i % 2 === 0 ? 1 : -1
      const a = rng.range(-1.1, 1.1), r = Math.sqrt(rng.range(0.08, 1))
      const spread = Math.sin(a) * r * rx * 1.18
      const ly = y0 * H + (Math.cos(a) * 0.75 + 0.25) * r * (y1 - y0) * H
      const wingAng = windAng + wing * 0.58
      const lx = spread * Math.cos(wingAng) + wing * Math.sin(wingAng) * rx * 0.24 * r
      const lz = spread * Math.sin(wingAng) - wing * Math.cos(wingAng) * rx * 0.24 * r + rng.range(-0.05, 0.05) * rx
      p = [lx, Math.max(H * 0.14, ly), lz]
    } else if (shape === 'pagoda') {
      // Tiered horizontal whorls stepping up a sinuous spire
      const tier = i % 3
      const ty = mix(y0 + 0.08, y1 - 0.04, tier / 2) * H
      const tr = rx * mix(1.18, 0.56, tier / 2)
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.12, 1)) * tr
      p = [Math.cos(a) * r, ty + rng.range(-0.06, 0.08) * H, Math.sin(a) * r]
    } else if (shape === 'candelabra') {
      // 3-5 dramatic curved ascending candelabra arms radiating from a low fork
      const arms = opts.arms ?? 4
      const arm = i % arms
      const la = windAng + (arm / arms) * TAU + rng.range(-0.18, 0.18)
      const t = rng.range(0.1, 1)
      const rad = rx * (0.22 + 0.92 * Math.sin(t * Math.PI * 0.62))
      const j = rx * 0.28
      p = [Math.cos(la) * rad + rng.range(-j, j), mix(y0 * H, y1 * H, t), Math.sin(la) * rad + rng.range(-j, j)]
    } else if (shape === 'cylinder') {
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.08, 1)) * rx * 0.82
      const y = mix(y0 * H, y1 * H, rng.range(0, 1))
      const taper = mix(1.08, 0.44, clamp((y - y0 * H) / Math.max(1e-4, (y1 - y0) * H)))
      p = [Math.cos(a) * r * taper, y, Math.sin(a) * r * taper]
    } else if (shape === 'heart') {
      const t = rng.range(0, TAU), v = Math.cbrt(rng.range(0.18, 1))
      const hx = 16 * Math.sin(t) ** 3
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      const zSpread = (1 - Math.abs(Math.sin(t)) * 0.35) * rng.range(-1, 1) * 9.5
      const [rxp, rzp] = rotY(hx / 18 * rx * v, zSpread / 18 * rz * v)
      p = [rxp, cy + (hy + 2.5) / 17 * ry * v, rzp]
    } else if (shape === 'spiral') {
      const t = rng.range(0, 1), turns = opts.turns ?? 2.3
      const a = windAng + t * TAU * turns + rng.range(-0.32, 0.32)
      const rad = rx * mix(1.02, 0.24, t) * rng.range(0.68, 1.12)
      p = [Math.cos(a) * rad, mix(y0 * H, y1 * H, t) + rng.range(-0.04, 0.04) * H, Math.sin(a) * rad]
    } else if (shape === 'cage') {
      // Hollow ovoid/gothic ribcage shell
      const t = rng.range(0, 1), a = rng.range(0, TAU)
      const bulge = Math.sin(Math.PI * clamp(t * 0.92 + 0.04)) ** 0.55
      const rad = rx * mix(0.62, 1.08, bulge) * rng.range(0.84, 1.08)
      p = [Math.cos(a) * rad, mix(y0 * H, y1 * H, t), Math.sin(a) * rad]
    } else if (shape === 'vault') {
      // Wide low-slung sweeping bridge/arch vault
      const t = rng.range(-1, 1), rad = rng.range(0.75, 1.15)
      const lx = t * rx * 1.25
      const ly = y0 * H + Math.sqrt(Math.max(0.02, 1 - t * t * 0.85)) * (y1 - y0) * H * rad
      const lz = rng.range(-0.48, 0.48) * rz
      const [rxp, rzp] = rotY(lx, lz)
      p = [rxp, ly, rzp]
    } else if (shape === 'coral') {
      const lobe = i % 5, la = windAng + lobe / 5 * TAU + 0.3
      const t = rng.range(0.15, 1), spread = rx * mix(0.28, 1.14, t)
      const cx = Math.cos(la) * spread * 0.68, cz = Math.sin(la) * spread * 0.68
      const j = rx * 0.38
      p = [cx + rng.range(-j, j), mix(y0 * H, y1 * H, t), cz + rng.range(-j, j)]
    } else { // 'umbrella'
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.04, 1)) * rx * 1.36
      const arch = (1 - (r / (rx * 1.36 + 1e-4)) ** 2) * ry * 0.58
      p = [Math.cos(a) * r, y0 * H + arch + rng.range(0, ry * 0.52), Math.sin(a) * r]
    }
    p[0] += leanX
    p[2] += leanZ
    p[1] = Math.max(H * 0.1, p[1])
    pts.push(p)
  }
  return pts
}

/**
 * Run 3D Runions Space-Colonization + Murray's-Law pipe-model radius calculation.
 * Supports curved S-leaning trunks, twin helical stems, splayed root cages, and asymmetric arches.
 */
export function spaceColonize(rng, opts = {}) {
  const H = opts.height ?? 2.0
  const cloudShape = opts.cloudShape ?? 'sphere'
  const attractorCount = opts.attractors ?? 180
  const stepLen = (opts.stepLen ?? 0.072) * H
  const influence = (opts.influence ?? 0.36) * H
  const killDist = (opts.killDist ?? 0.092) * H
  const maxNodes = opts.maxNodes ?? 150
  const maxSteps = opts.maxSteps ?? 55
  const trunkH = (opts.trunkH ?? 0.32) * H
  const multiRoot = Math.max(1, Math.round(opts.multiRoot ?? 1))
  const murrayExp = opts.murrayExp ?? 2.55
  const tipRadius = (opts.tipRadius ?? 0.0085) * H
  const maxRadius = (opts.maxRadius ?? 0.068) * H
  const bias = opts.bias ?? [0, 0.14, 0]
  const wander = opts.wander ?? 0.14
  const swayScale = opts.swayScale ?? 0.32
  const trunkCurve = opts.trunkCurve ?? 0.12
  const windAng = opts.windAng ?? rng.range(0, TAU)
  const cw = Math.cos(windAng), sw = Math.sin(windAng)

  const attractors = generateCloud(rng, cloudShape, attractorCount, H, { ...opts, windAng })
  const nodes = []
  const rootOrigins = []

  const addNode = (p, parentId, dir) => {
    const id = nodes.length
    const par = parentId >= 0 ? nodes[parentId] : null
    const dStep = par ? dist(par.p, p) : 0
    const n = {
      id, parent: parentId, p: [p[0], p[1], p[2]], dir: norm(dir),
      depth: par ? par.depth + 1 : 0,
      distFromRoot: par ? par.distFromRoot + dStep : 0,
      children: [], r: tipRadius, flex: 0, phase: 0,
    }
    nodes.push(n)
    if (par) par.children.push(id)
    return n
  }

  // Seed organically curved, gnarled, helical, or arched trunk(s) at y = 0.
  const shiftX = (opts.cloudShiftX ?? 0) * H
  const shiftZ = (opts.cloudShiftZ ?? 0) * H
  if (multiRoot > 1) {
    const baseR = (opts.rootRingR ?? (cloudShape === 'cage' ? 0.24 : 0.18)) * H
    const segs = Math.max(3, Math.round(trunkH / stepLen))
    const twist = opts.rootTwist ?? (cloudShape === 'cage' ? 0.65 : 0.35)
    const archSpan = opts.archSpan ?? false
    for (let k = 0; k < multiRoot; k++) {
      const a = windAng + (archSpan ? (k / Math.max(1, multiRoot - 1) - 0.5) * Math.PI : (k / multiRoot) * TAU) + rng.range(-0.16, 0.16)
      const ox = Math.cos(a) * baseR, oz = Math.sin(a) * baseR
      rootOrigins.push([ox, 0, oz])
      let prev = addNode([ox, 0, oz], -1, UP)
      for (let s = 1; s <= segs; s++) {
        const t = s / segs
        const ang = a + twist * t
        const rr = baseR * mix(1.0, cloudShape === 'cage' ? 1.12 : 0.52, t)
        const sBend = Math.sin(t * Math.PI) * trunkCurve * H * 0.35
        const np = [
          Math.cos(ang) * rr + shiftX * t * 0.45 + Math.cos(a + 1.1) * sBend,
          trunkH * t,
          Math.sin(ang) * rr + shiftZ * t * 0.45 + Math.sin(a + 1.1) * sBend,
        ]
        prev = addNode(np, prev.id, sub(np, prev.p))
      }
    }
  } else {
    rootOrigins.push([0, 0, 0])
    const segs = Math.max(4, Math.round(trunkH / stepLen))
    let prev = addNode([0, 0, 0], -1, UP)
    const leanMag = trunkCurve * H
    const sCurve = rng.range(0.4, 1.0) * rng.sign()
    for (let s = 1; s <= segs; s++) {
      const t = s / segs
      const lx = leanMag * Math.pow(t, 1.25) + Math.sin(t * Math.PI * 1.4) * leanMag * 0.42 * sCurve
      const lz = Math.sin(t * Math.PI) * leanMag * 0.36 * sCurve
      const wx = lx * cw - lz * sw + shiftX * t * 0.55
      const wz = lx * sw + lz * cw + shiftZ * t * 0.55
      const np = [wx, trunkH * t, wz]
      prev = addNode(np, prev.id, sub(np, prev.p))
    }
  }

  // Iterative Runions space-colonization loop.
  const inf2 = influence * influence, kill2 = killDist * killDist
  const alive = attractors.map(p => ({ p, dead: false }))

  for (let iter = 0; iter < maxSteps && nodes.length < maxNodes; iter++) {
    const sums = new Array(nodes.length)
    const counts = new Int32Array(nodes.length)
    let matched = 0

    for (let ai = 0; ai < alive.length; ai++) {
      const att = alive[ai]
      if (att.dead) continue
      let bestD2 = inf2, bestIdx = -1
      for (let ni = 0; ni < nodes.length; ni++) {
        const np = nodes[ni].p
        const dx = att.p[0] - np[0], dy = att.p[1] - np[1], dz = att.p[2] - np[2]
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 < kill2) { att.dead = true; bestIdx = -1; break }
        if (d2 < bestD2) { bestD2 = d2; bestIdx = ni }
      }
      if (bestIdx >= 0) {
        const np = nodes[bestIdx].p
        const inv = 1 / (Math.sqrt(bestD2) || 1)
        const acc = sums[bestIdx] ?? (sums[bestIdx] = [0, 0, 0])
        acc[0] += (att.p[0] - np[0]) * inv
        acc[1] += (att.p[1] - np[1]) * inv
        acc[2] += (att.p[2] - np[2]) * inv
        counts[bestIdx]++
        matched++
      }
    }

    if (matched === 0) {
      let bestD2 = Infinity, bestA = null, bestN = -1
      for (let ai = 0; ai < alive.length; ai++) {
        if (alive[ai].dead) continue
        for (let ni = 0; ni < nodes.length; ni++) {
          const d2 = (alive[ai].p[0] - nodes[ni].p[0]) ** 2 + (alive[ai].p[1] - nodes[ni].p[1]) ** 2 + (alive[ai].p[2] - nodes[ni].p[2]) ** 2
          if (d2 < bestD2) { bestD2 = d2; bestA = alive[ai]; bestN = ni }
        }
      }
      if (!bestA || bestN < 0 || iter > 14) break
      const d = norm(sub(bestA.p, nodes[bestN].p))
      const np = mad(nodes[bestN].p, d, stepLen)
      np[1] = Math.max(H * 0.05, np[1])
      addNode(np, bestN, d)
      continue
    }

    const curLen = nodes.length
    let added = 0
    for (let ni = 0; ni < curLen && nodes.length < maxNodes; ni++) {
      if (counts[ni] === 0) continue
      const n = nodes[ni]
      const raw = norm(sums[ni])
      const jitter = [rng.range(-wander, wander), rng.range(-wander * 0.55, wander * 0.75), rng.range(-wander, wander)]
      const dir = norm(add(raw, add(bias, jitter)))
      const np = mad(n.p, dir, stepLen)
      np[1] = Math.max(H * 0.04, np[1])
      let dup = false
      for (const cid of n.children) if (dist(nodes[cid].p, np) < stepLen * 0.38) { dup = true; break }
      if (dup) continue
      addNode(np, ni, dir)
      added++
    }
    if (added === 0) break

    let remaining = 0
    for (let ai = 0; ai < alive.length; ai++) {
      const att = alive[ai]
      if (att.dead) continue
      for (let ni = curLen; ni < nodes.length; ni++) {
        const np = nodes[ni].p
        const dx = att.p[0] - np[0], dy = att.p[1] - np[1], dz = att.p[2] - np[2]
        if (dx * dx + dy * dy + dz * dz < kill2) { att.dead = true; break }
      }
      if (!att.dead) remaining++
    }
    if (remaining === 0) break
  }

  // Murray's Law pipe-model radii: r_parent^n = sum(r_child^n)
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    if (n.children.length === 0) {
      n.r = tipRadius
    } else {
      let s = 0
      for (const cid of n.children) s += Math.pow(nodes[cid].r, murrayExp)
      n.r = Math.min(maxRadius, Math.pow(s, 1 / murrayExp))
    }
  }
  for (const n of nodes) {
    if (n.distFromRoot < H * 0.18) {
      n.r *= 1 + 0.48 * Math.pow(1 - n.distFromRoot / (H * 0.18), 1.4)
    }
  }

  let maxDist = 0.01
  for (const n of nodes) if (n.distFromRoot > maxDist) maxDist = n.distFromRoot
  for (const n of nodes) {
    // Height-monotonic sway flex so any two touching branches/bridges/organs move in 100% lockstep!
    n.flex = clamp(n.p[1] / Math.max(0.05, H), 0, 1) * swayScale
    n.phase = 0
  }

  // Maximal smooth branch chains (side forks start at exact parent.p!)
  const chains = []
  const visited = new Uint8Array(nodes.length)
  const buildChain = (startNode, parentNode) => {
    const chain = parentNode ? [parentNode, startNode] : [startNode]
    let cur = startNode
    visited[cur.id] = 1
    while (cur.children.length > 0) {
      let best = cur.children[0]
      for (let i = 1; i < cur.children.length; i++) {
        if (nodes[cur.children[i]].r > nodes[best].r) best = cur.children[i]
      }
      for (const cid of cur.children) {
        if (cid !== best && !visited[cid]) buildChain(nodes[cid], cur)
      }
      cur = nodes[best]
      visited[cur.id] = 1
      chain.push(cur)
    }
    chains.push(chain)
  }
  for (const n of nodes) if (n.parent < 0 && !visited[n.id]) buildChain(n, null)

  // Anastomosis cross-bridges
  const bridges = []
  if (opts.anastomosis) {
    const maxBridges = opts.maxBridges ?? 18
    const minD = stepLen * 1.15, maxD = stepLen * 2.55
    const used = new Set()
    for (let i = 2; i < nodes.length && bridges.length < maxBridges; i += 2) {
      const a = nodes[i]
      if (a.distFromRoot < H * 0.14) continue
      let best = -1, bestD = maxD
      for (let j = i + 2; j < nodes.length; j++) {
        const b = nodes[j]
        if (b.parent === a.id || a.parent === b.id || b.parent === a.parent) continue
        if (b.distFromRoot < H * 0.14) continue
        const d = dist(a.p, b.p)
        if (d > minD && d < bestD) { bestD = d; best = j }
      }
      if (best >= 0) {
        const key = `${a.id}-${best}`
        if (!used.has(key)) { used.add(key); bridges.push([a, nodes[best]]) }
      }
    }
  }

  const tips = nodes.filter(n => n.children.length === 0)
  const junctions = nodes.filter(n => n.children.length >= 2 && n.distFromRoot > H * 0.16)
  return { nodes, chains, tips, junctions, bridges, roots: rootOrigins, maxDist, height: H }
}

/** Pick 1 of 4 dramatic architectural seed plans per Space-Colonization family. */
function pickColonizePlan(ctx, spec) {
  const shape = spec.cloudShape ?? 'sphere'
  const style = spec.style ?? 'vascular'
  return ctx.once('plan', r => {
    const windAng = r.range(0, TAU)
    const cw = Math.cos(windAng), sw = Math.sin(windAng)

    // Group 1: Neural / Mycelial / Lymphatic canopies (axonweb, myceliumcrown, lymphcluster, ganglionbush)
    if (shape === 'sphere' || (shape === 'dome' && (spec.multiRoot ?? 1) <= 3)) {
      const kind = r.weighted({ gnarled_crown: 3, twin_helix: 3, windswept_plume: 3, weeping_grove: 3 })
      if (kind === 'gnarled_crown') return {
        kind, windAng, cloudShape: 'dome', trunkH: 0.32, trunkCurve: 0.18, multiRoot: spec.multiRoot ?? 1,
        spreadX: (spec.spreadX ?? 0.48) * 1.18, cloudY0: 0.34, cloudY1: 0.94, bias: [0, 0.12, 0], wander: 0.18,
        anchor: style === 'mycelium' ? 'gnarled_foot' : style === 'glass' ? 'bulb_corm' : 'sprawl',
      }
      if (kind === 'twin_helix') return {
        kind, windAng, cloudShape: 'twin_lobe', trunkH: 0.36, trunkCurve: 0.16, multiRoot: 2, rootRingR: 0.14, rootTwist: 1.15,
        spreadX: (spec.spreadX ?? 0.46) * 1.08, cloudY0: 0.32, cloudY1: 0.98, bias: [0, 0.18, 0], wander: 0.16,
        anchor: style === 'mycelium' ? 'gnarled_foot' : 'loops',
      }
      if (kind === 'windswept_plume') return {
        kind, windAng, cloudShape: 'windswept', trunkH: 0.28, trunkCurve: 0.26, multiRoot: 1,
        cloudShiftX: cw * 0.08, cloudShiftZ: sw * 0.08,
        spreadX: (spec.spreadX ?? 0.46) * 1.05, cloudY0: 0.28, cloudY1: 0.96, bias: [cw * 0.16, 0.14, sw * 0.16], wander: 0.16,
        anchor: 'buttress',
      }
      return {
        kind, windAng, cloudShape: 'weeping', trunkH: 0.34, trunkCurve: 0.14, multiRoot: Math.max(3, spec.multiRoot ?? 3), rootRingR: 0.2,
        spreadX: (spec.spreadX ?? 0.48) * 1.12, cloudY0: 0.28, cloudY1: 0.92, bias: [0, -0.05, 0], wander: 0.2,
        anchor: 'stilts',
      }
    }

    // Group 2: Gorgonian Sea Fans & Spiral Reef Corals (capillaryfan, synapsefan, nervecoral)
    if (shape === 'fan' || shape === 'spiral') {
      const kind = r.weighted({ broad_fan: 3, twin_wing: 3, current_banner: 3, spiral_stag: 3 })
      if (kind === 'broad_fan') return {
        kind, windAng, cloudShape: 'fan', trunkH: 0.16, trunkCurve: 0.14, multiRoot: 1,
        spreadX: (spec.spreadX ?? 0.52) * 1.18, cloudY0: 0.18, cloudY1: 0.96, bias: [0, 0.14, 0], wander: 0.12,
        anchor: 'reef_skirt',
      }
      if (kind === 'twin_wing') return {
        kind, windAng, cloudShape: 'twin_wing', trunkH: 0.18, trunkCurve: 0.1, multiRoot: 2, rootRingR: 0.09, rootTwist: 0.4,
        spreadX: (spec.spreadX ?? 0.5) * 1.08, cloudY0: 0.18, cloudY1: 0.95, bias: [0, 0.16, 0], wander: 0.14,
        anchor: 'reef_skirt',
      }
      if (kind === 'current_banner') return {
        kind, windAng, cloudShape: 'windswept', trunkH: 0.2, trunkCurve: 0.28, multiRoot: 1,
        cloudShiftX: cw * 0.1, cloudShiftZ: sw * 0.1,
        spreadX: (spec.spreadX ?? 0.48) * 1.1, cloudY0: 0.2, cloudY1: 0.96, bias: [cw * 0.22, 0.12, sw * 0.22], wander: 0.15,
        anchor: 'bulb_corm',
      }
      return {
        kind, windAng, cloudShape: 'spiral', turns: r.range(2.0, 2.8), trunkH: 0.18, trunkCurve: 0.12, multiRoot: 1,
        spreadX: (spec.spreadX ?? 0.44) * 1.0, cloudY0: 0.18, cloudY1: 0.98, bias: [0, 0.2, 0], wander: 0.16,
        anchor: 'reef_skirt',
      }
    }

    // Group 3: Strangler Cages, Root Lanterns, Arterial Arches (stranglercage, rootlantern, arteryarch)
    if (shape === 'cage' || (spec.multiRoot ?? 1) >= 4) {
      const kind = r.weighted({ cathedral_cage: 3, low_vault: 3, helical_tower: 3, twin_arch: 3 })
      if (kind === 'cathedral_cage') return {
        kind, windAng, cloudShape: 'cage', trunkH: 0.24, trunkCurve: 0.1, multiRoot: spec.multiRoot ?? 6, rootRingR: spec.rootRingR ?? 0.23, rootTwist: 0.55,
        spreadX: (spec.spreadX ?? 0.38) * 1.05, cloudY0: 0.22, cloudY1: 0.96, bias: [0, 0.18, 0], wander: 0.14,
        anchor: style === 'woody' ? 'buttress' : 'sprawl',
      }
      if (kind === 'low_vault') return {
        kind, windAng, cloudShape: 'dome', trunkH: 0.22, trunkCurve: 0.16, multiRoot: Math.max(4, spec.multiRoot ?? 4), rootRingR: 0.3, rootTwist: -0.35,
        spreadX: (spec.spreadX ?? 0.44) * 1.28, cloudY0: 0.24, cloudY1: 0.86, bias: [0, 0.08, 0], wander: 0.18,
        anchor: 'stilts',
      }
      if (kind === 'helical_tower') return {
        kind, windAng, cloudShape: 'spiral', turns: 1.9, trunkH: 0.26, trunkCurve: 0.22, multiRoot: 3, rootRingR: 0.16, rootTwist: 1.2,
        spreadX: (spec.spreadX ?? 0.38) * 0.98, cloudY0: 0.24, cloudY1: 0.98, bias: [0, 0.24, 0], wander: 0.15,
        anchor: 'loops',
      }
      return {
        kind, windAng, cloudShape: 'vault', trunkH: 0.26, trunkCurve: 0.18, multiRoot: 2, rootRingR: 0.28, archSpan: true, rootTwist: 0.1,
        spreadX: (spec.spreadX ?? 0.44) * 1.2, cloudY0: 0.24, cloudY1: 0.92, bias: [0, 0.1, 0], wander: 0.16,
        anchor: 'sprawl',
      }
    }

    // Group 4: Spires, Parasols, Marrow Trees, Bronchi Ferns, Heart Plexuses
    const kind = r.weighted({ classic_sculpt: 3, candelabra: 3, wind_parasol: 3, pagoda_grove: 3 })
    if (kind === 'classic_sculpt') return {
      kind, windAng, cloudShape: shape, trunkH: spec.trunkH ?? 0.34, trunkCurve: 0.18, multiRoot: 1,
      spreadX: (spec.spreadX ?? 0.44) * 1.08, cloudY0: spec.cloudY0 ?? 0.26, cloudY1: spec.cloudY1 ?? 0.96,
      bias: spec.bias ?? [0, 0.18, 0], wander: 0.16,
      anchor: style === 'bone' ? 'reef_skirt' : style === 'glass' ? 'bulb_corm' : 'buttress',
    }
    if (kind === 'candelabra') return {
      kind, windAng, cloudShape: 'candelabra', arms: r.int(3, 5), trunkH: 0.24, trunkCurve: 0.14, multiRoot: 1,
      spreadX: (spec.spreadX ?? 0.46) * 1.18, cloudY0: 0.26, cloudY1: 0.96, bias: [0, 0.2, 0], wander: 0.16,
      anchor: style === 'bone' ? 'sprawl' : 'stilts',
    }
    if (kind === 'wind_parasol') return {
      kind, windAng, cloudShape: shape === 'umbrella' ? 'umbrella' : 'windswept', trunkH: 0.44, trunkCurve: 0.28, multiRoot: 1,
      cloudShiftX: cw * 0.12, cloudShiftZ: sw * 0.12,
      spreadX: (spec.spreadX ?? 0.48) * 1.2, cloudY0: 0.48, cloudY1: 0.95, bias: [cw * 0.14, 0.1, sw * 0.14], wander: 0.15,
      anchor: 'sprawl',
    }
    return {
      kind, windAng, cloudShape: 'pagoda', trunkH: 0.22, trunkCurve: 0.14, multiRoot: r.int(2, 3), rootRingR: 0.14, rootTwist: 0.45,
      spreadX: (spec.spreadX ?? 0.44) * 1.05, cloudY0: 0.24, cloudY1: 0.98, bias: [0, 0.2, 0], wander: 0.15,
      anchor: style === 'glass' ? 'bulb_corm' : 'gnarled_foot',
    }
  })
}

/** Sculpted junction ganglion / vascular knuckle collar locked at a major branch fork. */
function drawJunctionKnot(ctx, m, node, style, H) {
  const { pal, lit } = ctx
  const r = node.r * (style === 'myelin' ? 1.55 : 1.38)
  const p0 = mad(node.p, node.dir, -r * 0.85)
  m.at().bind(node.flex, 0)
  turned(m, p0, node.dir, r, [[0, 0], [0.75, 0.32], [1.0, 0.88], [0.78, 1.42], [0, 1.72]], {
    sides: ctx.sides(6),
    section: a => 1 + 0.1 * Math.cos(a * 3),
    paint: v => {
      const band = Math.sin(v * Math.PI)
      const isMyelin = style === 'myelin'
      const col = isMyelin ? mixc(pal.base, pal.discAt(0.45), 0.55) : mixc(pal.base, pal.stemAt(0.35), 0.65)
      m.root(node.p, UP, false).bind(node.flex, 0).flex(0)
        .skin(isMyelin ? 0.68 : 0.4, isMyelin ? 0.88 : 0.62, 0.1)
        .ink(col, 0.52 + 0.45 * band)
        .glow(isMyelin ? pal.glow2 : pal.glow, isMyelin ? smooth(0.65, 1, band) * 0.58 * lit : 0)
    },
  })
  m.at()
}

/** Paint and render a high-craft multi-part sculpted tip organ locked cleanly onto a branch tip node. */
function drawTipOrgan(ctx, m, tip, kind, H, idx) {
  const { pal, lit } = ctx
  const tipS = clamp(ctx.g.tipSize ?? 1, 0.65, 1.45)
  const baseR = Math.max(H * 0.017, tip.r * 2.15) * tipS
  const p0 = mad(tip.p, tip.dir, -tip.r * 0.45)
  const pr = perp(tip.dir), pr2 = cross(tip.dir, pr)
  m.at().bind(tip.flex, tip.phase)

  if (kind === 'synapse') {
    // Dark organic calyx cup + crisp glowing synaptic bulb + 3 fine dendrite spines!
    turned(m, p0, tip.dir, baseR * 0.92, [[0, 0], [0.65, 0.22], [0.95, 0.65], [0.72, 0.95], [0.35, 0.72], [0, 0.65]], {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.38, 0.68, 0.08).ink(mixc(pal.base, pal.stemAt(0.35), 0.5 + 0.4 * v), 0.45 + 0.55 * v).glow(),
    })
    turned(m, mad(tip.p, tip.dir, baseR * 0.35), tip.dir, baseR * 0.66, PROFILES.ball, {
      sides: ctx.sides(6),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.85, 0.94, 0.26).ink(mixc(pal.discAt(0.55), pal.tip, v * 0.75), 0.75 + 0.25 * v).glow(idx % 2 === 0 ? pal.glow2 : pal.glow, (0.45 + v * 0.5) * lit),
    })
    const prongs = ctx.detail > 0.4 ? 3 : 2
    for (let k = 0; k < prongs; k++) {
      const a = k / prongs * TAU + idx * GOLDEN
      const d = norm(add(mul(tip.dir, 0.78), add(mul(pr, Math.cos(a) * 0.62), mul(pr2, Math.sin(a) * 0.62))))
      turned(m, mad(tip.p, tip.dir, baseR * 0.55), d, baseR * 0.22, [[0.7, 0], [0.35, 2.2], [0.15, 4.2], [0, 5.2]], {
        sides: 4,
        paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.65, 0.82, 0.14).ink(mixc(pal.stemAt(0.5), pal.tip, v), 0.6 + 0.4 * v).glow(pal.glow2, smooth(0.65, 1, v) * 0.78 * lit),
      })
    }
  } else if (kind === 'polyp') {
    // Calcareous cup wall (dark, zero glow) + crown of 5 short tentacles + glowing mouth pearl
    turned(m, p0, tip.dir, baseR * 1.05, [[0, 0], [0.55, 0.25], [1.0, 0.78], [1.08, 1.15], [0.75, 1.18], [0.42, 0.72], [0, 0.65]], {
      sides: ctx.sides(8),
      section: a => 1 + 0.08 * Math.cos(a * 5),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.45, 0.62, 0.08).ink(mixc(pal.base, pal.discAt(0.4 + v * 0.4), 0.45 + 0.5 * v), 0.42 + 0.58 * v).glow(),
    })
    turned(m, mad(tip.p, tip.dir, baseR * 0.52), tip.dir, baseR * 0.42, PROFILES.ball, {
      sides: 5,
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.82, 0.9, 0.2).ink(pal.tip).glow(pal.glow2, (0.55 + v * 0.4) * lit),
    })
    const tents = ctx.detail > 0.4 ? 5 : 3
    for (let k = 0; k < tents; k++) {
      const a = k / tents * TAU + idx * 0.7
      const d = norm(add(mul(tip.dir, 0.68), add(mul(pr, Math.cos(a) * 0.72), mul(pr2, Math.sin(a) * 0.72))))
      const baseT = add(mad(tip.p, tip.dir, baseR * 0.82), add(mul(pr, Math.cos(a) * baseR * 0.62), mul(pr2, Math.sin(a) * baseR * 0.62)))
      turned(m, baseT, d, baseR * 0.16, [[0.8, 0], [0.55, 1.6], [0.28, 3.2], [0, 4.0]], {
        sides: 4,
        paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.7, 0.85, 0.16).ink(mixc(pal.discAt(0.5), pal.tip, v), 0.55 + 0.45 * v).glow(pal.glow, smooth(0.6, 1, v) * 0.65 * lit),
      })
    }
  } else if (kind === 'spore') {
    // Dark basal collar + crystal-clear glass sporangium (ZERO washout!) + bright internal glowing spore core
    turned(m, p0, tip.dir, baseR * 0.65, [[0, 0], [0.8, 0.25], [0.68, 0.6], [0, 0.7]], {
      sides: ctx.sides(6),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.35, 0.55, 0.06).ink(pal.stemAt(0.25 + v * 0.3), 0.45 + 0.5 * v).glow(),
    })
    m.glass(true)
    turned(m, mad(tip.p, tip.dir, baseR * 0.18), tip.dir, baseR * 1.12, PROFILES.ball, {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.9, 0.96, 0.26).ink(pal.discAt(0.35 + v * 0.45), 0.68 + 0.32 * v).glow(pal.glow, smooth(0.75, 1, v) * 0.18 * lit),
    })
    m.glass(false)
    turned(m, mad(tip.p, tip.dir, baseR * 0.65), tip.dir, baseR * 0.46, PROFILES.ball, {
      sides: 5,
      paint: () => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.92, 0.95, 0.22).ink(pal.tip).glow(pal.glow2, 0.88 * lit),
    })
  } else if (kind === 'suction') {
    // Fluted glandular ampulla cup with dark neck & bright inner secretory pearl
    turned(m, p0, tip.dir, baseR * 1.2, [[0, 0], [0.42, 0.28], [0.55, 0.78], [1.16, 1.18], [1.08, 1.44], [0.5, 1.15], [0, 0.98]], {
      sides: ctx.sides(8),
      section: a => 1 + 0.08 * Math.cos(a * 6),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.68, 0.92, 0.18).ink(mixc(pal.base, pal.discAt(0.4 + v * 0.5), 0.4 + 0.6 * v), 0.42 + 0.58 * v).glow(pal.glow, smooth(0.75, 1, v) * 0.32 * lit),
    })
    turned(m, mad(tip.p, tip.dir, baseR * 0.85), tip.dir, baseR * 0.38, PROFILES.ball, {
      sides: 5,
      paint: () => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.9, 0.95, 0.2).ink(pal.tip).glow(pal.glow2, 0.85 * lit),
    })
  } else if (kind === 'coral') {
    // Calice-rimmed staghorn polyp tip (matte skeletal cone + glowing polyp rim)
    turned(m, p0, tip.dir, baseR * 0.92, [[0, 0], [0.88, 0.35], [0.98, 0.98], [0.85, 1.55], [0.52, 1.62], [0, 1.35]], {
      sides: ctx.sides(7),
      section: a => 1 + 0.1 * Math.cos(a * 6),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.42, 0.52, 0.06).ink(mixc(pal.stemAt(0.35), pal.rim, smooth(0.4, 0.9, v) * 0.65), 0.45 + 0.55 * v).glow(pal.glow2, smooth(0.72, 1, v) * 0.62 * lit),
    })
  } else if (kind === 'lantern') {
    // Dark fluted bone/wood cap suspending a crystal hanging lantern + glowing inner teardrop
    const hangP = mad(tip.p, UP, tip.r * 0.32)
    turned(m, hangP, DOWN, baseR * 0.95, [[0, 0], [0.95, 0.28], [1.05, 0.58], [0.65, 0.72], [0, 0.52]], {
      sides: ctx.sides(7),
      section: a => 1 + 0.12 * Math.cos(a * 5),
      paint: v => m.root(tip.p, DOWN, false).bind(tip.flex, tip.phase).flex(0).skin(0.32, 0.48, 0.05).ink(mixc(pal.base, pal.stemAt(0.35), 0.45 + 0.4 * v), 0.45 + 0.55 * v).glow(),
    })
    m.glass(true)
    turned(m, mad(hangP, DOWN, baseR * 0.42), DOWN, baseR * 0.88, PROFILES.drop, {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, DOWN, false).bind(tip.flex, tip.phase).flex(0).skin(0.9, 0.96, 0.25).ink(pal.discAt(0.4 + v * 0.4), 0.72 + 0.28 * v).glow(pal.glow, smooth(0.5, 1, v) * 0.22 * lit),
    })
    m.glass(false)
    turned(m, mad(hangP, DOWN, baseR * 1.15), DOWN, baseR * 0.38, PROFILES.ball, {
      sides: 5,
      paint: () => m.root(tip.p, DOWN, false).bind(tip.flex, tip.phase).flex(0).skin(0.95, 0.95).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
    })
  } else if (kind === 'alveoli') {
    // Dark bronchial collar + 4 glistening air-sacs (low glow glass) + central glowing nucleus
    turned(m, p0, tip.dir, baseR * 0.65, [[0, 0], [0.85, 0.3], [0.65, 0.65], [0, 0.72]], {
      sides: 6,
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.45, 0.65).ink(pal.stemAt(0.25 + v * 0.3), 0.5 + 0.5 * v).glow(),
    })
    const sacs = ctx.detail > 0.4 ? 4 : 3
    m.glass(true)
    for (let k = 0; k < sacs; k++) {
      const a = k / sacs * TAU + idx * GOLDEN
      const off = add(mul(pr, Math.cos(a) * baseR * 0.45), mul(pr2, Math.sin(a) * baseR * 0.45))
      turned(m, add(mad(tip.p, tip.dir, baseR * 0.22), off), tip.dir, baseR * 0.68, PROFILES.ball, {
        sides: 6,
        paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.88, 0.94, 0.22).ink(pal.discAt(0.32 + v * 0.5), 0.62 + 0.38 * v).glow(pal.glow2, smooth(0.65, 1, v) * 0.28 * lit),
      })
    }
    m.glass(false)
    turned(m, mad(tip.p, tip.dir, baseR * 0.58), tip.dir, baseR * 0.32, PROFILES.ball, {
      sides: 5,
      paint: () => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.9, 0.95).ink(pal.tip).glow(pal.glow2, 0.85 * lit),
    })
  } else if (kind === 'bud') {
    // Sculpted dark ribbed sepal calyx + pointed fluted floral bud with subtle nectar tip glow
    turned(m, p0, tip.dir, baseR * 0.95, [[0, 0], [0.85, 0.32], [0.95, 0.78], [0.65, 1.15], [0, 1.05]], {
      sides: ctx.sides(6),
      section: a => 1 + 0.14 * Math.cos(a * 5),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.35, 0.55, 0.06).ink(mixc(pal.base, pal.leafAt(0.35), 0.45 + 0.45 * v), 0.45 + 0.55 * v).glow(),
    })
    turned(m, mad(tip.p, tip.dir, baseR * 0.45), tip.dir, baseR * 0.78, [[0, 0], [0.72, 0.4], [0.82, 1.05], [0.4, 1.85], [0, 2.35]], {
      sides: ctx.sides(6),
      section: a => 1 + 0.1 * Math.sin(a * 5),
      paint: v => m.root(tip.p, tip.dir, false).bind(tip.flex, tip.phase).flex(0).skin(0.62, 0.82, 0.16).ink(mixc(pal.discAt(0.45), pal.tip, v * 0.75), 0.55 + 0.45 * v).glow(pal.glow, smooth(0.68, 1, v) * 0.65 * lit),
    })
  }
  m.at()
}

/**
 * Compile a declarative Space-Colonization spec into a complete Hero AstrobotanyJS build(ctx, m) function.
 */
export function makeColonizeBuilder(spec) {
  return function buildColonizedFlora(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const H_eff = H * mix(0.72, 1.32, (sLen - 0.45) / 1.55)
    const girth = clamp(g.girth ?? 0.045, 0.02, 0.1) / 0.045
    const spread = clamp(g.spread ?? 0.55, 0.15, 1.0)
    const style = spec.style ?? 'vascular'
    const tipKind = spec.tipKind ?? 'synapse'
    const isGlass = style === 'glass'
    const plan = pickColonizePlan(ctx, spec)
    const seedOff = rng.range(0, 99)

    const attrBase = spec.attractors ?? 185
    const nodeBase = spec.maxNodes ?? 155
    const attractors = Math.max(70, Math.round(attrBase * mix(0.6, 1.0, ctx.fine)))
    const maxNodes = Math.max(58, Math.round(nodeBase * mix(0.55, 1.0, ctx.fine)))

    const col = spaceColonize(rng, {
      height: H_eff,
      cloudShape: plan.cloudShape,
      attractors,
      maxNodes,
      maxSteps: spec.maxSteps ?? 56,
      stepLen: spec.stepLen ?? 0.07,
      influence: spec.influence ?? 0.38,
      killDist: spec.killDist ?? 0.09,
      trunkH: plan.trunkH ?? spec.trunkH ?? 0.3,
      trunkCurve: plan.trunkCurve ?? 0.16,
      windAng: plan.windAng,
      cloudShiftX: plan.cloudShiftX ?? 0,
      cloudShiftZ: plan.cloudShiftZ ?? 0,
      multiRoot: plan.multiRoot ?? spec.multiRoot ?? 1,
      rootRingR: plan.rootRingR ?? spec.rootRingR,
      rootTwist: plan.rootTwist,
      archSpan: plan.archSpan,
      arms: plan.arms,
      spreadX: (plan.spreadX ?? spec.spreadX ?? 0.46) * mix(0.78, 1.24, spread),
      spreadY: spec.spreadY ?? 0.52,
      spreadZ: (spec.spreadZ ?? plan.spreadX ?? spec.spreadX ?? 0.46) * mix(0.78, 1.24, spread),
      cloudY0: plan.cloudY0 ?? spec.cloudY0 ?? 0.28,
      cloudY1: plan.cloudY1 ?? spec.cloudY1 ?? 0.96,
      murrayExp: spec.murrayExp ?? 2.55,
      tipRadius: (spec.tipRadius ?? 0.009) * girth,
      maxRadius: (spec.maxRadius ?? 0.07) * girth,
      bias: plan.bias ?? spec.bias ?? [0, 0.14, 0],
      wander: plan.wander ?? spec.wander ?? 0.15,
      anastomosis: !!spec.anastomosis || plan.kind === 'twin_helix' || plan.kind === 'twin_arch',
      maxBridges: Math.round((spec.maxBridges ?? 16) * mix(0.55, 1, ctx.fine)),
      swayScale: spec.swayScale ?? 0.28,
      turns: plan.turns ?? spec.turns ?? 2.3,
    })

    // Collect real lower-trunk nodes for custom arch stilts (so stilts weld cleanly onto curved trunks!)
    const stiltNodes = col.chains.filter(ch => ch[0].parent < 0).map(ch => ch[Math.min(ch.length - 1, Math.max(1, Math.floor(ch.length * 0.22)))])
    const swayScale = spec.swayScale ?? 0.26
    // Varied, morphology-matched ground anchor (ZERO glowing spiderweb!)
    drawGroundAnchor(ctx, m, H_eff, Math.max(H_eff * 0.095, col.nodes[0].r * 2.1), col.roots, plan.anchor, { wet: style === 'vascular' || style === 'glass', sway: swayScale, stiltNodes })

    // Sculpted cross-section profile per vessel style
    const sectionFn = (a, t) => {
      if (style === 'woody') return 1 - 0.14 * Math.abs(Math.cos(a * 4 + t * 5))
      if (style === 'bone') return 1 + 0.12 * Math.cos(a * 3 + t * 2) - 0.06 * Math.abs(Math.sin(a * 6))
      if (style === 'vascular') return 1 + 0.07 * Math.sin(a * 5 + t * 7)
      if (style === 'mycelium') return 1 - 0.11 * Math.abs(Math.sin(a * 3.5 + t * 6))
      if (style === 'coral') return 1 + 0.09 * Math.sin(a * 6 + t * 14)
      return 1
    }

    // Real 3D shading + ctx.mark() + micro-relief AO; glow strictly reserved for tiny accents!
    const paintVessel = (nodePos, flexVal, tGlobal, r, a, p) => {
      const tex = fbm(p[0] * 6.5 / H_eff + seedOff, p[1] * 6.5 / H_eff, p[2] * 6.5 / H_eff, 2)
      let colRgb, gRgb = pal.glow, gAmt = 0, soft = 0.42, gloss = 0.58, pearl = 0.06, ao = 1.0

      if (style === 'myelin') {
        // Glossy dark-to-mid myelin sheaths with crisp glowing Nodes of Ranvier ONLY!
        const ranvier = Math.pow(1 - Math.abs(Math.sin(tGlobal * Math.PI * 11)), 10)
        colRgb = mixc(pal.base, pal.stemAt(0.24 + tGlobal * 0.52), 0.45 + 0.45 * (1 - ranvier))
        colRgb = mixc(colRgb, pal.rim, smooth(0.15, 0.7, tex) * 0.28)
        colRgb = mixc(colRgb, pal.tip, ranvier * 0.82)
        gRgb = pal.glow2
        gAmt = ranvier * 0.72 * lit // ZERO broad washout!
        soft = 0.62; gloss = 0.86; pearl = 0.14
        ao = 0.58 + 0.42 * (1 - ranvier * 0.35)
      } else if (style === 'vascular') {
        // Rich wet muscular artery with longitudinal striation shadow & fine capillary glow crack
        const flute = Math.sin(a * 5 + tGlobal * 7) * 0.5 + 0.5
        const vein = Math.pow(Math.max(0, Math.sin(a * 3 + tGlobal * 18 + tex * 3)), 14)
        colRgb = mixc(pal.base, pal.stemAt(0.18 + tGlobal * 0.48), 0.42 + 0.45 * flute)
        colRgb = mixc(colRgb, pal.discAt(0.35 + tGlobal * 0.5), 0.38 + smooth(0.1, 0.65, tex) * 0.25)
        gRgb = pal.glow2
        gAmt = (vein * 0.58 + smooth(0.84, 1, tGlobal) * 0.14) * lit
        soft = 0.62; gloss = 0.92; pearl = 0.14
        ao = 0.48 + 0.52 * flute
      } else if (style === 'mycelium') {
        // Fibrous pale-ivory/jade twisted hyphal cords with deep groove shadows
        const groove = Math.abs(Math.sin(a * 3.5 + tGlobal * 6))
        colRgb = mixc(pal.stemAt(0.2 + tGlobal * 0.45), pal.rim, 0.35 + 0.35 * (1 - groove))
        gAmt = smooth(0.82, 1, tGlobal) * 0.22 * lit
        soft = 0.52; gloss = 0.48; pearl = 0.08
        ao = 0.44 + 0.56 * (1 - groove * 0.65)
      } else if (style === 'woody') {
        // Deeply fluted gnarled bark — zero glow except tiny terminal bud tips
        const bark = 1 - Math.abs(Math.cos(a * 4 + tGlobal * 5))
        colRgb = mixc(pal.base, pal.stemAt(0.15 + tGlobal * 0.5), 0.32 + 0.55 * bark)
        colRgb = mixc(colRgb, pal.leafAt(0.35), smooth(0.65, 1, tGlobal) * 0.32)
        gAmt = 0
        soft = 0.22; gloss = 0.34; pearl = 0.03
        ao = 0.38 + 0.62 * bark
      } else if (style === 'coral') {
        // Matte calcareous pitted stony coral with dark calice pores & glowing pore rims
        const [f1, f2] = cells(p[0] * 14 / H_eff + seedOff, p[1] * 14 / H_eff, p[2] * 14 / H_eff)
        const calice = smooth(0.26, 0.08, f1)
        colRgb = mixc(pal.stemAt(0.32 + tGlobal * 0.42), pal.discAt(0.4 + tGlobal * 0.45), 0.55)
        colRgb = mixc(colRgb, pal.rim, smooth(0.2, 0.8, f2 - f1) * 0.25)
        gRgb = pal.glow2
        gAmt = calice * 0.45 * lit
        soft = 0.38; gloss = 0.45; pearl = 0.06
        ao = 0.46 + 0.54 * (1 - calice * 0.55)
      } else if (style === 'bone') {
        // Calcified ivory bone ribs with dark porous crevices & hairline marrow fissures
        const rib = Math.cos(a * 3 + tGlobal * 2) * 0.5 + 0.5
        const fissure = smooth(0.08, 0, Math.abs(fbm(p[0] * 10 / H_eff + seedOff, p[1] * 7 / H_eff, p[2] * 10 / H_eff, 3)))
        colRgb = mixc(pal.stemAt(0.28), pal.rim, 0.45 + 0.45 * rib)
        colRgb = mixc(colRgb, pal.base, fissure * 0.55)
        gRgb = pal.glow2
        gAmt = fissure * 0.62 * lit
        soft = 0.28; gloss = 0.62; pearl = 0.08
        ao = 0.42 + 0.58 * rib
      } else { // 'glass'
        // Crystal-clear specular translucent vessels with zero washout!
        colRgb = mixc(pal.discAt(0.22 + tGlobal * 0.55), pal.rim, smooth(0.3, 0.9, tex) * 0.25)
        gAmt = smooth(0.84, 1, tGlobal) * 0.16 * lit
        soft = 0.88; gloss = 0.96; pearl = 0.24
        ao = 0.68 + 0.32 * smooth(-0.4, 0.6, tex)
      }

      const marked = ctx.mark(colRgb, p, tGlobal)
      const fl = clamp(p[1] / Math.max(0.05, H_eff), 0, 1) * swayScale
      m.root(p, UP, false).bind(fl, 0).flex(0).skin(soft, gloss, pearl).ink(marked, ao * ctx.ground(p))
      if (gAmt > 0.01) m.glow(gRgb, gAmt); else m.glow()
    }

    // Render every maximal branch chain as a sculpted tapered organic tube
    if (isGlass) m.glass(true)
    for (let ci = 0; ci < col.chains.length; ci++) {
      const chain = col.chains[ci]
      if (chain.length < 2) continue
      const pts = chain.map(n => n.p)
      const last = chain.length - 1
      const isMain = chain[0].parent < 0
      const sides = ctx.sides(isMain ? 10 : chain[0].r > H_eff * 0.022 ? 7 : 5)

      m.at()
      if (isGlass) m.glass(true)
      tube(m, pts, {
        sides, keepRoot: true, cap: 'round', section: sectionFn,
        radius: t => {
          const f = clamp(t) * last, idx = Math.min(last - 1, Math.floor(f))
          const base = mix(chain[idx].r, chain[idx + 1].r, f - idx)
          if (style === 'myelin') return base * (0.68 + 0.42 * Math.abs(Math.sin(t * Math.PI * (isMain ? 7 : 4))) ** 0.5)
          if (style === 'vascular') return base * (1 + 0.1 * Math.sin(t * 20))
          if (style === 'coral') return base * (0.92 + 0.16 * Math.sin(t * 24) ** 2)
          if (style === 'bone') return base * (0.86 + 0.22 * Math.cos(t * Math.PI * 5) ** 2)
          return base
        },
        paint: (t, a, p) => {
          const f = clamp(t) * last, idx = Math.min(last - 1, Math.floor(f)), frac = f - idx
          const n0 = chain[idx], n1 = chain[idx + 1]
          const q = lerp(n0.p, n1.p, frac)
          const fl = mix(n0.flex, n1.flex, frac)
          const tGlob = clamp(mix(n0.distFromRoot, n1.distFromRoot, frac) / col.maxDist)
          paintVessel(q, fl, tGlob, mix(n0.r, n1.r, frac), a, p)
        },
      })
    }

    // Anastomosis cross-bridges locked at both endpoints to exact node flex
    for (let bi = 0; bi < col.bridges.length; bi++) {
      const [nA, nB] = col.bridges[bi]
      const mid = add(lerp(nA.p, nB.p, 0.5), [0, H_eff * 0.018, 0])
      const bPts = [nA.p, mid, nB.p]
      const rB = Math.min(nA.r, nB.r) * 0.58
      m.at()
      if (isGlass) m.glass(true)
      tube(m, bPts, {
        sides: ctx.sides(4), keepRoot: true, cap: 'none',
        radius: t => rB * (0.68 + 0.36 * Math.cos((t - 0.5) * Math.PI)),
        paint: (t, a, p) => {
          const q = t < 0.5 ? lerp(nA.p, mid, t * 2) : lerp(mid, nB.p, (t - 0.5) * 2)
          const fl = mix(nA.flex, nB.flex, t)
          const tGlob = clamp(mix(nA.distFromRoot, nB.distFromRoot, t) / col.maxDist)
          paintVessel(q, fl, tGlob, rB, a, p)
        },
      })
    }
    if (isGlass) m.glass(false)

    // Sculpted junction ganglia/knuckles on primary branch forks (myelin, vascular, bone, woody)
    if (style === 'myelin' || style === 'bone' || style === 'vascular') {
      const maxKnots = ctx.count(14)
      const step = Math.max(1, Math.floor(col.junctions.length / maxKnots))
      for (let i = 0; i < col.junctions.length; i += step) {
        if (col.junctions[i].r > H_eff * 0.014) drawJunctionKnot(ctx, m, col.junctions[i], style, H_eff)
      }
    }

    // Optional central core organ (sculpted ribbed soma chamber, grooved heart, caged lantern — NO soap bubble!)
    if (spec.coreOrgan) {
      let host = col.nodes[Math.min(col.nodes.length - 1, 3)]
      for (const n of col.nodes) {
        if (n.children.length >= 2 && n.p[1] > H_eff * 0.22) { host = n; break }
      }
      const isHeart = spec.coreOrgan === 'heart'
      const isLantern = spec.coreOrgan === 'lantern'
      const glassCore = isLantern || spec.coreOrgan === 'node' || spec.coreOrgan === 'soma'
      const cR = H_eff * (spec.coreR ?? 0.095) * (glassCore ? 0.74 : 0.92) * clamp(g.tipSize ?? 1, 0.7, 1.3)
      const flHost = clamp(host.p[1] / Math.max(0.05, H_eff), 0, 1) * swayScale
      m.at().bind(flHost, 0)
      // Sculpted outer organ shell (deep ribbed relief, restrained translucent membrane — zero soap-bubble washout!)
      surface(m, ctx.k(18, 10), ctx.k(12, 8), (u, v) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), cb = -Math.cos(b)
        const lobe = isHeart
          ? (1 + 0.2 * Math.sin(a * 2) * sb + 0.09 * Math.sin(a * 7 + b * 4))
          : (1 + 0.14 * Math.cos(a * 5) * sb + 0.06 * Math.sin(b * 6))
        return [host.p[0] + Math.cos(a) * sb * cR * lobe, host.p[1] + cb * cR * (isHeart ? 1.18 : 1.08), host.p[2] + Math.sin(a) * sb * cR * lobe]
      }, {
        loop: true, glass: glassCore,
        paint: (u, v, p) => {
          const groove = Math.sin(u * TAU * (isHeart ? 7 : 5) + v * 3) * 0.5 + 0.5
          const col = ctx.mark(mixc(pal.base, pal.discAt(0.28 + v * 0.45), 0.38 + 0.52 * groove), p, v)
          const fl = clamp(p[1] / Math.max(0.05, H_eff), 0, 1) * swayScale
          m.root(p, UP, false).bind(fl, 0).flex(0)
            .skin(glassCore ? 0.84 : 0.62, 0.92, 0.18)
            .ink(col, (0.38 + 0.62 * groove) * ctx.ground(p))
            .glow(pal.glow2, (isHeart ? (1 - groove) * 0.36 : (1 - groove) * 0.14) * lit)
        },
      })
      // Compact inner luminous core pearl inside glass core organs
      if (glassCore) {
        turned(m, mad(host.p, DOWN, cR * 0.42), UP, cR * 0.42, PROFILES.ball, {
          sides: ctx.sides(8),
          paint: () => m.root(host.p, UP, false).bind(flHost, 0).flex(0).skin(0.95, 0.95).ink(pal.tip).glow(pal.glow2, 0.88 * lit),
        })
      }
    }

    // High-craft sculpted tip organs anchored cleanly on terminal tips
    if (tipKind !== 'none') {
      const maxTips = Math.max(8, Math.round(col.tips.length * mix(0.55, 0.95, ctx.fine)))
      const stride = Math.max(1, Math.floor(col.tips.length / maxTips))
      for (let i = 0; i < col.tips.length; i += stride) {
        drawTipOrgan(ctx, m, col.tips[i], tipKind, H_eff, i)
      }
    }
    m.at()
  }
}

// ============================================================================
// PART B: HERO MULTI-PLAN 3D DIFFERENTIAL-GROWTH & LABYRINTHINE MEANDER ENGINE
// ============================================================================

/**
 * Iterative 3D Differential-Growth on a closed or open contour loop.
 * Runs midpoint edge subdivision + neighbor spring smoothing + short-range node repulsion
 * + outward radial pressure + bounded buckling + 3D noise undulation.
 */
export function diffGrowRibbon(rng, opts = {}) {
  const closed = opts.closed !== false
  const n0 = opts.n0 ?? (closed ? 14 : 12)
  const r0 = opts.r0 ?? 0.22
  const iters = opts.iters ?? 26
  const maxPts = opts.maxPts ?? 88
  const maxEdge = opts.maxEdge ?? 0.085
  const repelR = opts.repelR ?? 0.145
  const kRepel = opts.kRepel ?? 0.048
  const kSpring = opts.kSpring ?? 0.26
  const kGrow = opts.kGrow ?? 0.016
  const maxR = opts.maxR ?? 0.52
  const zWave = opts.zWave ?? 0.14
  const span = opts.span ?? (closed ? TAU : Math.PI * 1.35)
  const seedOff = rng.range(0, 99)
  const snapSteps = opts.snapshots ?? 0

  let pts = []
  for (let i = 0; i < n0; i++) {
    const t = closed ? i / n0 : i / (n0 - 1)
    const a = closed ? t * TAU : (t - 0.5) * span
    const rr = r0 * (1 + rng.range(-0.1, 0.1))
    pts.push([Math.cos(a) * rr, rng.range(-0.025, 0.025) * r0, Math.sin(a) * rr])
  }

  const history = []
  const snapEvery = snapSteps > 1 ? Math.max(1, Math.floor(iters / (snapSteps - 1))) : 0
  const repelR2 = repelR * repelR
  const cloneLoop = arr => arr.map(p => [p[0], p[1], p[2]])
  if (snapSteps > 0) history.push(cloneLoop(pts))

  for (let it = 0; it < iters; it++) {
    const next = []
    const last = closed ? pts.length : pts.length - 1
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]
      next.push(a)
      if (next.length < maxPts && dist(a, b) > maxEdge) {
        const mid = lerp(a, b, 0.5)
        const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1
        const j = rng.range(-1, 1) * maxEdge * 0.16
        mid[0] += (-dz / l) * j
        mid[1] += rng.range(-1, 1) * zWave * 0.08
        mid[2] += (dx / l) * j
        next.push(mid)
      }
    }
    if (!closed) next.push(pts[pts.length - 1])
    pts = next

    const N = pts.length
    const disp = new Array(N)
    for (let i = 0; i < N; i++) disp[i] = [0, 0, 0]

    for (let i = 0; i < N; i++) {
      const p = pts[i]
      if (!closed && (i === 0 || i === N - 1)) continue
      const prev = pts[(i - 1 + N) % N], nxt = pts[(i + 1) % N]
      disp[i][0] += ((prev[0] + nxt[0]) * 0.5 - p[0]) * kSpring
      disp[i][1] += ((prev[1] + nxt[1]) * 0.5 - p[1]) * kSpring
      disp[i][2] += ((prev[2] + nxt[2]) * 0.5 - p[2]) * kSpring

      const rad = Math.hypot(p[0], p[2]) || 1e-4
      const push = rad < maxR ? kGrow : -kGrow * 2.4 * ((rad - maxR) / Math.max(0.05, maxR))
      disp[i][0] += (p[0] / rad) * push
      disp[i][2] += (p[2] / rad) * push

      const nv = noise(p[0] * 4.5 + seedOff, it * 0.12, p[2] * 4.5 + seedOff)
      disp[i][1] += (nv * zWave - p[1] * 0.24) * 0.14

      for (let j = i + 2; j < N; j++) {
        if (closed && i === 0 && j === N - 1) continue
        const q = pts[j]
        const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2]
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 < repelR2 && d2 > 1e-8) {
          const d = Math.sqrt(d2)
          const f = (1 - d / repelR) ** 2 * kRepel / d
          disp[i][0] += dx * f; disp[i][1] += dy * f * 0.48; disp[i][2] += dz * f
          if (closed || (j > 0 && j < N - 1)) {
            disp[j][0] -= dx * f; disp[j][1] -= dy * f * 0.48; disp[j][2] -= dz * f
          }
        }
      }
    }

    const maxStep = maxEdge * 0.36
    for (let i = 0; i < N; i++) {
      const d = disp[i], l = len(d)
      const s = l > maxStep ? maxStep / l : 1
      pts[i][0] += d[0] * s
      pts[i][1] += d[1] * s
      pts[i][2] += d[2] * s
    }

    if (snapEvery > 0 && (it + 1) % snapEvery === 0 && history.length < snapSteps) {
      history.push(cloneLoop(pts))
    }
  }

  const N = pts.length
  const smoothPts = pts.map((p, i) => {
    if (!closed && (i === 0 || i === N - 1)) return p
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N]
    return [p[0] * 0.72 + (a[0] + b[0]) * 0.14, p[1] * 0.72 + (a[1] + b[1]) * 0.14, p[2] * 0.72 + (a[2] + b[2]) * 0.14]
  })
  if (snapSteps > 0 && history.length < snapSteps) history.push(cloneLoop(smoothPts))
  return { pts: smoothPts, closed, history }
}

/** Resample a polyline (open or closed) uniformly by arc-length to exact count `samples`. */
function resampleCurve(pts, samples, closed = true) {
  const n = pts.length
  const segs = closed ? n : n - 1
  const cum = [0]
  let total = 0
  for (let i = 0; i < segs; i++) {
    total += dist(pts[i], pts[(i + 1) % n])
    cum.push(total)
  }
  if (total < 1e-6) return Array.from({ length: samples }, () => [...pts[0]])
  const out = []
  let k = 0
  for (let i = 0; i < samples; i++) {
    const target = (closed ? i / samples : i / (samples - 1)) * total
    while (k < segs - 1 && cum[k + 1] < target) k++
    const segLen = Math.max(1e-6, cum[k + 1] - cum[k])
    const f = clamp((target - cum[k]) / segLen)
    out.push(lerp(pts[k], pts[(k + 1) % n], f))
  }
  return out
}

/** Generate concentric differential-growth rosette rings from grounded center out to buckled rim. */
export function diffGrowRosette(rng, opts = {}) {
  const nu = opts.nu ?? 48
  const nv = opts.nv ?? 7
  const innerR = opts.innerR ?? 0.05
  const outerR = opts.outerR ?? 0.46
  const height = opts.height ?? 0.34
  const cup = opts.cup ?? 0.55
  const waveAmp = opts.waveAmp ?? 0.12

  const evolved = diffGrowRibbon(rng, {
    closed: true,
    n0: 14,
    r0: outerR * 0.44,
    iters: opts.iters ?? 26,
    maxPts: Math.max(nu, 72),
    maxEdge: outerR * 0.18,
    repelR: outerR * 0.32,
    kRepel: outerR * 0.11,
    kSpring: 0.28,
    kGrow: outerR * 0.042,
    maxR: outerR,
    zWave: waveAmp,
    snapshots: nv + 1,
  })

  const rim = resampleCurve(evolved.pts, nu, true)
  const rings = []
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    const ring = []
    for (let i = 0; i < nu; i++) {
      const a = i / nu * TAU
      const rimP = rim[i]
      const radialBlend = Math.pow(v, 0.85)
      const buckleBlend = Math.pow(v, 1.32)
      const circR = mix(innerR, outerR * 0.72, radialBlend)
      const cx = Math.cos(a) * circR, cz = Math.sin(a) * circR
      const x = mix(cx, rimP[0], buckleBlend)
      const z = mix(cz, rimP[2], buckleBlend)
      const lift = height * Math.pow(v, mix(0.75, 1.55, cup))
      const ruffY = rimP[1] * buckleBlend + Math.sin(a * 7 + v * 4) * waveAmp * 0.25 * buckleBlend
      ring.push([x, Math.max(0.005, lift + ruffY), z])
    }
    rings.push(ring)
  }
  return { rings, nu, nv }
}

// ============================================================================
// LABYRINTHINE MEANDER FIELD FOR TRUE BRAIN CORALS, CORTEX MOUNDS & SKULL CAPS
// ============================================================================

/**
 * Build a multi-scale domain-warped 3D labyrinthine meander field.
 * `eval(x, y, z)` returns { ridge: -1 (deep sulcus) .. +1 (plump gyrus crest), septa: -1..1 cross-striations }.
 */
function makeMeanderField(rng, H, opts = {}) {
  const mode = opts.mode ?? rng.weighted({ maze: 6, grooves: 2, whorl: 2 })
  const lam = H * (opts.wavelength ?? rng.range(0.115, 0.148))
  const k = TAU / lam
  const nw = 9
  const W = []
  for (let i = 0; i < nw; i++) {
    let d = rng.dir()
    if (mode === 'grooves') d = norm([d[0], d[1] * 0.2, d[2]])
    W.push([d[0], d[1], d[2], rng.range(0, TAU)])
  }
  const warpFreq = 1 / (lam * rng.range(2.4, 3.4))
  const warpAmt = rng.range(2.4, 3.6)
  const sharp = opts.sharp ?? rng.range(0.2, 0.3)
  const bias = opts.bias ?? rng.range(-0.08, 0.08)
  const ox = rng.range(0, 99), oy = rng.range(0, 99), oz = rng.range(0, 99)
  const septaFreq = TAU / (lam * 0.18)
  const sx = rng.dir()

  return function evalMeander(x, y, z) {
    const wn = fbm(x * warpFreq + ox, y * warpFreq + oy, z * warpFreq + oz, 2) * warpAmt
    let px = x, pz = z
    if (mode === 'whorl') {
      const ang = Math.atan2(z, x)
      const sw = 0.24 * Math.sin(ang * 2 + wn * 0.4)
      px = x * Math.cos(sw) - z * Math.sin(sw)
      pz = x * Math.sin(sw) + z * Math.cos(sw)
    }
    let s = 0
    for (let i = 0; i < nw; i++) {
      const v = W[i]
      s += Math.cos((v[0] * px + v[1] * y + v[2] * pz) * k + v[3] + wn)
    }
    const raw = s / 2.2 + bias
    // Crisp flat-topped plump gyri crests (+1) divided by deep narrow sulci canyons (-1)
    const ridge = raw / (Math.abs(raw) + sharp)
    const septa = Math.sin((x * sx[0] + y * sx[1] + z * sx[2]) * septaFreq + raw * 3.4)
    return { ridge, septa }
  }
}

/**
 * Draw one high-resolution carved labyrinthine brain lobe (hemisphere, ovoid boulder, crater bowl, or columnar pillar).
 * Uses true surface normal displacement with dark deep-valley shading & subtle deep-sulcus glow ONLY.
 */
function drawCarvedBrainLobe(ctx, m, field, opts) {
  const { pal, lit, height: H } = ctx
  const cx = opts.cx ?? 0, cz = opts.cz ?? 0, y0 = opts.y0 ?? 0
  const rx = opts.rx, ry = opts.ry, rz = opts.rz ?? rx
  const nu = opts.nu ?? ctx.k(60, 32), nv = opts.nv ?? ctx.k(34, 18)
  const ridgeAmp = opts.ridgeAmp ?? H * 0.048
  const septaAmp = opts.septaAmp ?? ridgeAmp * 0.14
  const shape = opts.shape ?? 'dome' // 'dome' | 'crater' | 'pillar' | 'cap'
  const swayScale = opts.swayScale ?? 0.1
  const wet = !!opts.wet
  const bone = !!opts.bone
  const seed = opts.seed ?? 0
  const glowCrevice = opts.glowCrevice !== false
  const bindAtY = y => clamp(y / Math.max(0.05, opts.H_eff ?? H), 0, 1) * swayScale

  const polyps = []

  // Macro base point & outward normal before labyrinthine carving
  const baseGeom = (u, v) => {
    const a = u * TAU
    // Subtle organic macro-asymmetry so no dome is a sterile geometric sphere
    const asym = 1 + 0.09 * Math.sin(a * 2 + seed) + 0.06 * Math.cos(a * 3 - seed * 1.3)
    if (shape === 'pillar') {
      // Round-topped brain-coral column rising from y0
      const bodyV = 0.72
      let rr, yy, nx, ny, nz
      if (v <= bodyV) {
        const t = v / bodyV
        const swell = mix(1.06, 0.94, t) + 0.08 * Math.sin(t * Math.PI)
        rr = rx * swell * asym
        yy = y0 + t * ry * 0.72
        nx = Math.cos(a); ny = 0.08; nz = Math.sin(a)
      } else {
        const t = (v - bodyV) / (1 - bodyV)
        const lat = t * Math.PI * 0.5
        rr = rx * 0.94 * asym * Math.cos(lat)
        yy = y0 + ry * 0.72 + Math.sin(lat) * ry * 0.28
        nx = Math.cos(a) * Math.cos(lat); ny = Math.sin(lat); nz = Math.sin(a) * Math.cos(lat)
      }
      return { p: [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr], n: norm([nx, ny, nz]) }
    }
    if (shape === 'crater') {
      // Broad swollen coral plateau with a recessed concave amphitheater caldera!
      if (opts.neckR && v < 0.18) {
        const s = v / 0.18
        const rr = mix(opts.neckR, rx * asym * 0.95, s)
        const yy = y0 + Math.sin(s * Math.PI * 0.5) * ry * 0.08
        return { p: [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr], n: norm([Math.cos(a) * 0.45, -0.88, Math.sin(a) * 0.45]) }
      }
      const t = opts.neckR ? (v - 0.18) / 0.82 : v
      let rr, yy
      if (t < 0.62) {
        const s = t / 0.62
        const lat = mix(-0.18, Math.PI * 0.42, s)
        rr = rx * asym * mix(0.95, 0.82, Math.pow(s, 1.5)) * (0.94 + 0.14 * Math.sin(s * Math.PI))
        yy = y0 + (opts.neckR ? ry * 0.08 : 0) + Math.max(0, Math.sin(lat + 0.18) * ry * (opts.neckR ? 0.92 : 1))
      } else {
        const s = (t - 0.62) / 0.38
        rr = rx * asym * mix(0.82, 0.0, s)
        yy = y0 + ry * mix(0.96, 0.44, Math.pow(s, 0.85))
      }
      const p = [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]
      const n = norm([Math.cos(a) * (t < 0.62 ? 0.7 : -0.35), t < 0.62 ? 0.7 : 0.92, Math.sin(a) * (t < 0.62 ? 0.7 : -0.35)])
      return { p, n }
    }
    if (shape === 'cap') {
      // Stalked cranial dome with closed underside tucking seamlessly into the stalk at y0!
      if (v < 0.2) {
        const s = v / 0.2
        const rr = mix(opts.neckR ?? rx * 0.22, rx * asym, s)
        const yy = y0 + Math.sin(s * Math.PI * 0.5) * ry * 0.12
        return { p: [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr], n: norm([Math.cos(a) * 0.45, -0.88, Math.sin(a) * 0.45]) }
      }
      const tv = (v - 0.2) / 0.8
      const lat = tv * Math.PI * 0.5
      // Subtle bi-lobed cranial fissure symmetry
      const biLobe = 1 + 0.08 * Math.cos(a * 2 + seed) * Math.cos(lat)
      const rr = rx * asym * biLobe * Math.cos(lat)
      const yy = y0 + ry * 0.12 + Math.sin(lat) * ry * 0.88
      return { p: [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr], n: norm([Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat)]) }
    }
    // Default 'dome': plump hemispherical/ovoid brain boulder
    const lat = v * Math.PI * 0.5
    const bulge = 1 + 0.08 * Math.sin(v * Math.PI)
    const rrX = rx * asym * bulge * Math.cos(lat)
    const rrZ = rz * asym * bulge * Math.cos(lat)
    const yy = y0 + Math.sin(lat) * ry
    return {
      p: [cx + Math.cos(a) * rrX, yy, cz + Math.sin(a) * rrZ],
      n: norm([Math.cos(a) * Math.cos(lat) / Math.max(0.01, rx), Math.sin(lat) / Math.max(0.01, ry), Math.sin(a) * Math.cos(lat) / Math.max(0.01, rz)]),
    }
  }

  m.at()
  surface(m, nu, nv, (u, v) => {
    const { p, n } = baseGeom(u, v)
    // Taper carving smoothly at the exact north pole (v->1) and basal ground seam (v->0) for clean manifold normals!
    const poleFade = smooth(1.0, 0.9, v)
    const baseFade = shape === 'cap' ? smooth(0.16, 0.28, v) : smooth(0.0, 0.1, v)
    const mask = poleFade * baseFade
    const { ridge, septa } = field(p[0], p[1], p[2])
    const slopeMask = smooth(-0.7, 0.15, ridge) * (1 - smooth(0.55, 0.98, ridge))
    const disp = (ridge * ridgeAmp + septa * septaAmp * slopeMask) * mask
    const out = mad(p, n, disp)
    if (y0 <= 0.005) out[1] = Math.max(0, out[1])
    if (opts.collectPolyps && mask > 0.7 && ridge < -0.78 && out[1] > H * 0.08 && ((Math.round(u * nu) + Math.round(v * nv)) % 7 === 0)) {
      polyps.push({ p: out, n })
    }
    return out
  }, {
    loop: true,
    paint: (u, v, p) => {
      const { ridge, septa } = field(p[0], p[1], p[2])
      const valley = smooth(0.18, -0.84, ridge)
      const crest = smooth(0.32, 0.94, ridge)
      const slope = smooth(-0.65, 0.15, ridge) * (1 - smooth(0.5, 0.96, ridge))
      const h = clamp((p[1] - y0) / Math.max(0.05, ry), 0, 1)

      let baseCol
      if (bone) {
        // Calcified skull ivory crests, dark bone-suture fissures
        baseCol = mixc(pal.stemAt(0.24 + h * 0.28), pal.rim, 0.35 + crest * 0.58)
        baseCol = mixc(baseCol, pal.base, valley * 0.72)
      } else if (wet) {
        // Pulsing fleshy cortex: deep plum/crimson sulci, glossy warm rose/coral gyri with fine arachnoid striations
        baseCol = mixc(pal.discAt(0.22 + h * 0.45), pal.rim, crest * 0.44)
        baseCol = mixc(baseCol, pal.throat, valley * 0.78)
      } else {
        // Classic labyrinth brain coral: rich warm coral/teal gyri, calcified pale ridge crests & septal ribs, deep shadowed sulci!
        baseCol = mixc(pal.discAt(0.26 + h * 0.44), pal.rim, crest * 0.54)
        baseCol = mixc(baseCol, pal.base, valley * 0.68)
      }
      // Cross-septal rib shading along gyrus slopes
      const ribShade = 1 + septa * slope * (bone ? 0.12 : 0.24)
      const col = ctx.mark(scaleC(baseCol, ribShade), p, h)
      // Dramatic chiaroscuro valley ambient occlusion (0.14 in deep sulci -> 1.0 on gyri crests!)
      const ao = mix(1.0, 0.14, Math.pow(valley, 0.85)) * ctx.ground(p)
      // Bioluminescence STRICTLY deep inside the narrowest sulcus cracks (ZERO washout on gyri crests!)
      const gAmt = glowCrevice ? smooth(0.68, 1.0, valley) * (bone ? 0.62 : 0.46) * lit : 0
      const soft = wet ? 0.68 : bone ? 0.28 : 0.42
      const gloss = wet ? 0.94 : bone ? 0.56 : 0.46
      const pearl = wet ? 0.18 : bone ? 0.08 : 0.05
      // Rigid lockstep pivot (r === p -> zero breathing/growing tear between fused lobes & plinth!)
      m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(soft, gloss, pearl).ink(col, ao)
      if (gAmt > 0.01) m.glow(pal.glow2, gAmt); else m.glow()
    },
  })

  // Optional tiny feeding polyps nestled cleanly inside deep brain-coral sulcus pockets
  if (opts.collectPolyps && polyps.length > 0) {
    const maxP = ctx.count(opts.maxPolyps ?? 28)
    const step = Math.max(1, Math.floor(polyps.length / maxP))
    for (let i = 0; i < polyps.length; i += step) {
      const { p, n } = polyps[i]
      const sz = H * 0.0075
      const fl = bindAtY(p[1])
      m.at().bind(fl, 0)
      turned(m, mad(p, n, -sz * 0.5), n, sz, [[0.7, 0], [0.55, 1.6], [0.85, 2.7], [0.45, 3.3], [0, 3.6]], {
        sides: 4,
        paint: v => m.root(p, n, false).bind(fl, 0).flex(0).skin(0.75, 0.85, 0.15).ink(mixc(pal.discAt(0.5), pal.tip, v), 0.55 + 0.45 * v).glow(pal.glow2, smooth(0.65, 1, v) * 0.72 * lit),
      })
    }
  }
  m.at()
}

// ============================================================================
// HIGH-CRAFT RUFFLED PLATE / BRACKET BUILDER (ROSETTES, LICHENS, LETTUCE, EARS)
// ============================================================================

/**
 * Draw one buckled differential-growth plate (full rosette, spiral scroll, or open bracket/ear fan)
 * with multi-harmonic edge buckling, physical underside lamellae/gills or vascular ribs,
 * concentric growth rings, rolled growing lip, and restrained edge/vein glow.
 */
function drawRuffledPlate(ctx, m, opts) {
  const { rng, pal, lit, height: H } = ctx
  const o = opts.origin ?? [0, 0.02, 0]
  const nAxis = norm(opts.normal ?? UP)
  const xAxis = norm(opts.xAxis ?? perp(nAxis))
  const zAxis = norm(cross(nAxis, xAxis))
  const a0 = opts.a0 ?? 0
  const span = opts.span ?? TAU
  const full = Math.abs(span - TAU) < 0.01
  const rIn = opts.rIn ?? 0.004 * H
  const R = opts.R ?? H * 0.42
  const cup = opts.cup ?? 0.35
  const droop = opts.droop ?? 0
  const helix = opts.helix ?? 0
  const shrink = opts.shrink ?? 0
  const nu = opts.nu ?? ctx.k(full ? 92 : 52, full ? 42 : 24)
  const nv = opts.nv ?? ctx.k(13, 7)
  // Nyquist-safe smooth organic waves: guarantee >= 9 vertices per wave cycle so edges are SILKY, NEVER spiky!
  const maxSafeFreq = Math.max(3, Math.floor((nu * (TAU / Math.max(1.2, span))) / 9.5))
  const waves = Math.min(maxSafeFreq, opts.waves ?? rng.int(4, 6))
  const ruffleAmp = (opts.ruffle ?? 0.11) * R
  const lobes = Math.min(Math.max(3, Math.floor(maxSafeFreq * 0.85)), opts.lobes ?? rng.int(4, 6))
  const lobeAmp = opts.lobeAmp ?? rng.range(0.09, 0.18)
  const gills = !!opts.gills
  const veined = !!opts.veined
  const wet = !!opts.wet
  const glass = !!opts.glass
  const glowRim = !!opts.glowRim
  const lipR = opts.lipR ?? 0
  const ph = rng.range(0, TAU)
  const wob = rng.range(0, TAU)
  const seed = rng.range(0, 99)
  const bands = rng.range(10, 18)
  const gillFreq = Math.min(Math.floor(nu * 0.42), opts.gillFreq ?? rng.int(18, 26))
  const H_eff = opts.H_eff ?? H
  const swayScale = opts.swayScale ?? 0.16
  const soft = glass ? 0.82 : wet ? 0.72 : 0.44
  const gloss = glass ? 0.92 : wet ? 0.94 : 0.52
  const pearl = glass ? 0.18 : wet ? 0.16 : 0.06
  const bindAtY = y => clamp(y / Math.max(0.05, H_eff), 0, 1) * swayScale

  // Smoothly lobed organic outline + 2 Nyquist-safe rolling differential-growth ruffle harmonics!
  const rOutAt = a => {
    const tA = (a - a0) / Math.max(1e-4, span)
    const endFade = full || helix > 0 ? 1 : Math.sin(Math.PI * clamp(tA))
    const l1 = Math.sin(a * lobes + wob)
    const l2 = 0.35 * Math.sin(a * Math.min(maxSafeFreq, lobes * 2) - wob * 1.3)
    return R * (1 - shrink * tA) * (1 + lobeAmp * (l1 + l2) * endFade)
  }

  const posAt = (u, v) => {
    const a = a0 + u * span
    const rOut = rOutAt(a)
    const r = mix(rIn, rOut, Math.pow(v, 0.9))
    let h = (cup * r * r / Math.max(0.05, R)) - (droop * Math.pow(v, 2.2) * R) + helix * (a - a0)
    const endFade = full || helix > 0 ? 1 : Math.sin(Math.PI * clamp(u))
    // 2 smooth rolling harmonic waves (strictly Nyquist-safe so every fold is sinuous and lush!)
    const f1 = waves
    const f2 = Math.min(maxSafeFreq, waves * 2)
    h += ruffleAmp * Math.pow(smooth(0.18, 1, v), 1.35) * Math.sin(a * f1 + ph) * (0.28 + 0.72 * endFade)
    h += ruffleAmp * 0.42 * Math.pow(smooth(0.45, 1, v), 1.5) * Math.sin(a * f2 + ph * 2.1 + Math.sin(a * 2 + wob)) * (0.28 + 0.72 * endFade)
    if (gills) {
      h += Math.sin(u * Math.PI * gillFreq) * R * 0.022 * smooth(0.14, 0.92, v) * endFade
    } else if (veined) {
      h += Math.pow(Math.abs(Math.cos(a * 7 + v * 2.5)), 4) * R * 0.018 * smooth(0.1, 0.85, v)
    }
    const ca = Math.cos(a), sa = Math.sin(a)
    const px = o[0] + (xAxis[0] * ca + zAxis[0] * sa) * r + nAxis[0] * h
    const py = Math.max(opts.minY ?? 0.004, o[1] + (xAxis[1] * ca + zAxis[1] * sa) * r + nAxis[1] * h)
    const pz = o[2] + (xAxis[2] * ca + zAxis[2] * sa) * r + nAxis[2] * h
    return [px, py, pz]
  }

  m.at()
  surface(m, nu, nv, posAt, {
    loop: full, thin: true, glass,
    paint: (u, v, p) => {
      const a = a0 + u * span
      const edge = smooth(0.76, 1.0, v)
      const rimLine = smooth(0.9, 1.0, v)
      const ringNoise = fbm(p[0] * 5 / H + seed, p[1] * 5 / H, p[2] * 5 / H, 2)
      const zone = 0.5 + 0.5 * Math.sin(v * bands + ringNoise * 2.4)
      const gillShade = gills ? Math.sin(u * Math.PI * gillFreq) * 0.5 + 0.5 : 0
      const veinMask = veined ? Math.pow(Math.abs(Math.cos(a * 7 + v * 2.5 + ringNoise * 1.4)), 8) : 0

      // Rich organic coloration (deep shadowed center -> saturated mid-thallus -> subtle pale growing margin)
      let baseCol = mixc(pal.base, pal.stemAt(0.25 + (opts.tierFrac ?? 0.3) * 0.35), 0.35 + 0.45 * smooth(0, 0.5, v))
      baseCol = mixc(baseCol, pal.discAt(clamp(0.22 + (opts.tierFrac ?? 0.3) * 0.25 + v * 0.48)), 0.52 + 0.38 * smooth(0.15, 0.8, v))
      baseCol = mixc(baseCol, pal.rim, edge * 0.42 + zone * 0.1)
      if (gills) baseCol = scaleC(baseCol, 0.68 + 0.38 * gillShade)
      if (veined) baseCol = mixc(baseCol, pal.tip, veinMask * 0.52)
      const col = ctx.mark(scaleC(baseCol, 0.86 + 0.18 * zone), p, v)

      // Strong cup-center & gill-groove AO (0.28 at shaded center -> 1.0 at open rim!)
      const ao = (0.28 + 0.72 * Math.pow(v, 0.72)) * (gills ? (0.62 + 0.38 * gillShade) : 1.0) * ctx.ground(p)
      // Restrained focal glow ONLY at hairline rim or vascular veins (zero broad neon paper washout!)
      const gAmt = (glowRim ? rimLine * 0.42 : rimLine * 0.14) * lit + veinMask * 0.48 * lit + (gills ? smooth(0.85, 1, gillShade) * rimLine * 0.28 * lit : 0)

      // Unified height-monotonic lockstep pivot -> 0.0% detachment across overlapping tiers!
      m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(soft, gloss, pearl).ink(col, ao)
      if (gAmt > 0.015) m.glow(edge > 0.5 ? pal.glow2 : pal.glow, Math.min(0.75, gAmt)); else m.glow()
    },
  })

  if (lipR > 0) {
    const rimPts = []
    for (let i = 0; i <= nu; i++) rimPts.push(posAt(i / nu, 1))
    m.at()
    tube(m, rimPts, {
      sides: ctx.sides(5), keepRoot: true, cap: full ? 'none' : 'round',
      radius: () => lipR,
      paint: (t, a2, p) => {
        const col = ctx.mark(mixc(pal.discAt(0.5), pal.rim, 0.52), p, 1)
        m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(soft, gloss, pearl).ink(col, 0.78 * ctx.ground(p))
        if (glowRim) m.glow(pal.glow2, 0.28 * lit); else m.glow()
      },
    })
  }
  m.at()
}

/** Draw a curved gnarled organic stalk/trunk from `pts` with bark/bone flutes & lockstep bindAtY. */
function drawCurvedStalk(ctx, m, pts, r0, r1, H_eff, swayScale, opts = {}) {
  const { pal, lit } = ctx
  const bone = !!opts.bone
  const wet = !!opts.wet
  const flutes = opts.flutes ?? 6
  const twist = opts.twist ?? 1.8
  const bindAtY = y => clamp(y / Math.max(0.05, H_eff), 0, 1) * swayScale
  m.at()
  tube(m, pts, {
    sides: ctx.sides(opts.sides ?? 10), keepRoot: true, cap: 'round', twist,
    section: (a, t) => 1 - (bone ? 0.12 : 0.14) * Math.abs(Math.cos(a * flutes * 0.5)) + 0.18 * Math.exp(-t * 8),
    radius: t => mix(r0, r1, Math.pow(t, 0.85)) * (1 + 0.08 * Math.sin(t * 14)),
    paint: (t, a, p) => {
      const groove = 1 - Math.abs(Math.cos(a * flutes * 0.5))
      const base = bone
        ? mixc(pal.stemAt(0.22 + t * 0.25), pal.rim, 0.32 + 0.42 * groove)
        : mixc(pal.base, pal.stemAt(0.16 + t * 0.44), 0.34 + 0.55 * groove)
      const col = ctx.mark(base, p, t)
      const ao = (0.36 + 0.64 * groove) * ctx.ground(p)
      m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0)
        .skin(wet ? 0.58 : bone ? 0.3 : 0.26, wet ? 0.88 : bone ? 0.58 : 0.42, 0.06)
        .ink(col, ao)
        .glow(bone ? pal.glow2 : pal.glow, bone ? (1 - groove) * 0.22 * lit : 0)
    },
  })
  m.at()
}

/** Helper: build a smooth curved stalk point list from base to top with lean & S-bend. */
function makeStalkCurve(base, topH, leanX, leanZ, sAmp = 0.08, steps = 18) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const s = Math.sin(t * Math.PI * 1.25) * sAmp * topH
    pts.push([
      base[0] + leanX * Math.pow(t, 1.2) + s * 0.6,
      base[1] + topH * t,
      base[2] + leanZ * Math.pow(t, 1.2) - s * 0.4,
    ])
  }
  return pts
}

/** Sample position along a polyline at t in 0..1. */
function samplePath(pts, t) {
  const f = clamp(t) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return lerp(pts[i], pts[i + 1], f - i)
}

// ============================================================================
// COMPILED MULTI-PLAN DIFFERENTIAL-GROWTH BUILDER (ALL 15 FAMILIES)
// ============================================================================

export function makeDiffGrowthBuilder(spec) {
  return function buildDiffGrowthFlora(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const H_eff = H * mix(0.75, 1.28, (sLen - 0.45) / 1.55)
    const form = spec.form ?? 'rosette'
    const swayScale = spec.swayScale ?? 0.18
    const isGlass = !!spec.glass
    const wet = !!spec.wet
    const bindAtY = y => clamp(y / Math.max(0.05, H_eff), 0, 1) * swayScale

    // ------------------------------------------------------------------------
    // 1. 'mound': BRAIN CORAL, CORTEX MOUND, CRANIUM CAP
    //    True high-detail domain-warped labyrinthine gyri/sulci + 4 dramatic plans!
    // ------------------------------------------------------------------------
    if (form === 'mound') {
      const stalked = !!spec.stalked
      const domeR = H_eff * (spec.domeR ?? 0.56)
      const domeH = H_eff * (spec.domeH ?? 0.76)
      const field = makeMeanderField(rng, H_eff, {
        wavelength: spec.folds === 'dense' ? rng.range(0.105, 0.138) : rng.range(0.125, 0.165),
        sharp: spec.folds === 'deep' ? 0.26 : 0.34,
      })

      if (stalked) {
        // Cranium Cap: 4 distinct calcified bone-stalked skull-sulcus plans!
        const plan = ctx.once('plan', r => r.weighted({ skull_chalice: 3, twin_cranium: 3, hooded_suture: 3, crown_dome: 3 }))
        const ang0 = rng.range(0, TAU)
        if (plan === 'skull_chalice') {
          drawGroundAnchor(ctx, m, H_eff, H_eff * 0.2, [[0, 0, 0]], 'gnarled_foot', { sway: swayScale })
          const stalkH = H_eff * 0.46
          const stalkPts = makeStalkCurve([0, 0, 0], stalkH, Math.cos(ang0) * H_eff * 0.1, Math.sin(ang0) * H_eff * 0.1, 0.07, 16)
          drawCurvedStalk(ctx, m, stalkPts, H_eff * 0.13, H_eff * 0.085, H_eff, swayScale, { bone: true, flutes: 7 })
          const top = stalkPts[stalkPts.length - 1]
          drawCarvedBrainLobe(ctx, m, field, {
            cx: top[0], cz: top[2], y0: top[1] - H_eff * 0.015, rx: domeR * 0.96, ry: domeH * 0.64, rz: domeR * 0.88,
            neckR: H_eff * 0.082, shape: 'cap', bone: true, glowCrevice: true, swayScale, H_eff, seed: rng.range(0, 9),
          })
        } else if (plan === 'twin_cranium') {
          drawGroundAnchor(ctx, m, H_eff, H_eff * 0.24, [[0, 0, 0]], 'buttress', { sway: swayScale })
          for (let k = 0; k < 2; k++) {
            const side = k === 0 ? 1 : -1
            const sH = H_eff * (k === 0 ? 0.48 : 0.34)
            const sp = makeStalkCurve([0, 0, 0], sH, Math.cos(ang0) * side * H_eff * 0.22, Math.sin(ang0) * side * H_eff * 0.22, 0.06, 14)
            drawCurvedStalk(ctx, m, sp, H_eff * 0.11, H_eff * 0.068, H_eff, swayScale, { bone: true, flutes: 6 })
            const top = sp[sp.length - 1]
            const sc = k === 0 ? 0.78 : 0.62
            drawCarvedBrainLobe(ctx, m, field, {
              cx: top[0], cz: top[2], y0: top[1] - H_eff * 0.015, rx: domeR * sc, ry: domeH * 0.56 * sc, rz: domeR * sc * 0.92,
              nu: ctx.k(48, 26), nv: ctx.k(28, 16), neckR: H_eff * 0.066, shape: 'cap', bone: true, glowCrevice: true, swayScale, H_eff, seed: rng.range(0, 9),
            })
          }
        } else if (plan === 'hooded_suture') {
          drawGroundAnchor(ctx, m, H_eff, H_eff * 0.22, [[0, 0, 0]], 'sprawl', { sway: swayScale })
          const stalkH = H_eff * 0.44
          const stalkPts = makeStalkCurve([0, 0, 0], stalkH, Math.cos(ang0) * H_eff * 0.22, Math.sin(ang0) * H_eff * 0.22, 0.11, 16)
          drawCurvedStalk(ctx, m, stalkPts, H_eff * 0.14, H_eff * 0.09, H_eff, swayScale, { bone: true, flutes: 8 })
          const top = stalkPts[stalkPts.length - 1]
          drawCarvedBrainLobe(ctx, m, field, {
            cx: top[0] + Math.cos(ang0) * H_eff * 0.05, cz: top[2] + Math.sin(ang0) * H_eff * 0.05,
            y0: top[1] - H_eff * 0.015, rx: domeR * 1.1, ry: domeH * 0.58, rz: domeR * 0.86,
            neckR: H_eff * 0.086, shape: 'cap', bone: true, glowCrevice: true, swayScale, H_eff, seed: rng.range(0, 9),
          })
          // Hanging ossified rib-spurs rooted directly onto the upper stalk neck beneath the skull cap!
          const spurs = ctx.count(6)
          for (let i = 0; i < spurs; i++) {
            const a = i / spurs * TAU + ang0
            const neckP = samplePath(stalkPts, 0.88)
            const start = [neckP[0] + Math.cos(a) * H_eff * 0.085, neckP[1], neckP[2] + Math.sin(a) * H_eff * 0.085]
            const mid = [neckP[0] + Math.cos(a) * domeR * 0.42, neckP[1] - H_eff * 0.06, neckP[2] + Math.sin(a) * domeR * 0.42]
            const end = [neckP[0] + Math.cos(a) * domeR * 0.28, Math.max(H_eff * 0.08, neckP[1] - H_eff * rng.range(0.18, 0.26)), neckP[2] + Math.sin(a) * domeR * 0.28]
            drawCurvedStalk(ctx, m, [start, mid, end], H_eff * 0.024, H_eff * 0.006, H_eff, swayScale, { bone: true, sides: 5, flutes: 4 })
          }
        } else { // 'crown_dome'
          drawGroundAnchor(ctx, m, H_eff, H_eff * 0.28, [[0, 0, 0]], 'reef_skirt', { sway: swayScale })
          const stalkH = H_eff * 0.32
          drawCurvedStalk(ctx, m, makeStalkCurve([0, 0, 0], stalkH, 0, 0, 0.03, 12), H_eff * 0.18, H_eff * 0.14, H_eff, swayScale, { bone: true, flutes: 10 })
          drawCarvedBrainLobe(ctx, m, field, {
            cx: 0, cz: 0, y0: stalkH - H_eff * 0.015, rx: domeR * 1.05, ry: domeH * 0.62, rz: domeR * 1.05,
            neckR: H_eff * 0.135, shape: 'crater', bone: true, glowCrevice: true, swayScale, H_eff, seed: rng.range(0, 9),
          })
        }
        m.at()
        return
      }

      // Non-stalked Brain Corals & Cortex Mounds: 4 dramatically distinct geological/biological plans!
      const plan = ctx.once('plan', r => r.weighted({ single_boulder: 3, multi_lobe_reef: 4, tiered_crater: 3, columnar_brain: 3 }))
      const anchor = wet ? 'bulb_corm' : 'reef_skirt'

      if (plan === 'single_boulder') {
        drawGroundAnchor(ctx, m, H_eff, domeR * 0.96, [[0, 0, 0]], anchor, { height: H_eff * 0.12, wet, sway: swayScale })
        drawCarvedBrainLobe(ctx, m, field, {
          cx: 0, cz: 0, y0: 0, rx: domeR * 1.04, ry: domeH * 1.02, rz: domeR * rng.range(0.86, 1.08),
          nu: ctx.k(84, 38), nv: ctx.k(46, 22), ridgeAmp: H_eff * 0.065, shape: 'dome',
          wet, glowCrevice: spec.glowCrevice, collectPolyps: !wet, maxPolyps: 28, swayScale, H_eff, seed: rng.range(0, 9),
        })
      } else if (plan === 'multi_lobe_reef') {
        // Organic reef colony of 1 main boulder + 3-4 fused overlapping satellite mounds of staggered sizes!
        const satCount = rng.int(3, 4)
        drawGroundAnchor(ctx, m, H_eff, domeR * 1.15, [[0, 0, 0]], anchor, { height: H_eff * 0.12, wet, sway: swayScale })
        drawCarvedBrainLobe(ctx, m, field, {
          cx: rng.range(-0.08, 0.08) * domeR, cz: rng.range(-0.08, 0.08) * domeR, y0: 0,
          rx: domeR * 0.86, ry: domeH * 0.98, rz: domeR * 0.8,
          nu: ctx.k(68, 34), nv: ctx.k(38, 20), ridgeAmp: H_eff * 0.06, shape: 'dome',
          wet, glowCrevice: spec.glowCrevice, collectPolyps: !wet, maxPolyps: 18, swayScale, H_eff, seed: rng.range(0, 9),
        })
        const a0 = rng.range(0, TAU)
        for (let i = 0; i < satCount; i++) {
          const a = a0 + i / satCount * TAU + rng.range(-0.32, 0.32)
          const d = domeR * rng.range(0.46, 0.7)
          const sr = domeR * rng.range(0.42, 0.64)
          const sh = domeH * rng.range(0.44, 0.78)
          drawCarvedBrainLobe(ctx, m, field, {
            cx: Math.cos(a) * d, cz: Math.sin(a) * d, y0: 0, rx: sr, ry: sh, rz: sr * rng.range(0.84, 1.12),
            nu: ctx.k(48, 26), nv: ctx.k(26, 14), ridgeAmp: H_eff * 0.052, shape: 'dome',
            wet, glowCrevice: spec.glowCrevice, swayScale, H_eff, seed: rng.range(0, 9) + i,
          })
        }
      } else if (plan === 'tiered_crater') {
        // Broad amphitheater caldera brain coral with sunken bowl + rimming satellite lobes
        drawGroundAnchor(ctx, m, H_eff, domeR * 1.12, [[0, 0, 0]], anchor, { height: H_eff * 0.12, wet, sway: swayScale })
        drawCarvedBrainLobe(ctx, m, field, {
          cx: 0, cz: 0, y0: 0, rx: domeR * 1.18, ry: domeH * 0.88, rz: domeR * 1.12,
          nu: ctx.k(82, 38), nv: ctx.k(44, 22), ridgeAmp: H_eff * 0.06, shape: 'crater',
          wet, glowCrevice: spec.glowCrevice, collectPolyps: !wet, maxPolyps: 22, swayScale, H_eff, seed: rng.range(0, 9),
        })
        const extra = rng.int(2, 3), a0 = rng.range(0, TAU)
        for (let i = 0; i < extra; i++) {
          const a = a0 + i / extra * TAU + rng.range(-0.35, 0.35)
          const d = domeR * 0.82
          drawCarvedBrainLobe(ctx, m, field, {
            cx: Math.cos(a) * d, cz: Math.sin(a) * d, y0: 0, rx: domeR * 0.44, ry: domeH * 0.46, rz: domeR * 0.42,
            nu: ctx.k(42, 24), nv: ctx.k(22, 14), ridgeAmp: H_eff * 0.046, shape: 'dome',
            wet, glowCrevice: spec.glowCrevice, swayScale, H_eff, seed: rng.range(0, 9) + i,
          })
        }
      } else { // 'columnar_brain'
        // Cathedral cluster of 4-5 tall sculpted brain-coral pillars on a shared encrusting reef plinth
        const pillars = rng.int(4, 5)
        drawGroundAnchor(ctx, m, H_eff, domeR * 1.06, [[0, 0, 0]], anchor, { height: H_eff * 0.14, wet, sway: swayScale })
        const a0 = rng.range(0, TAU)
        for (let i = 0; i < pillars; i++) {
          const isCenter = i === 0
          const a = a0 + (i - 1) / Math.max(1, pillars - 1) * TAU + rng.range(-0.25, 0.25)
          const d = isCenter ? 0 : domeR * rng.range(0.42, 0.64)
          const pr = domeR * (isCenter ? 0.44 : rng.range(0.3, 0.38))
          const ph = domeH * (isCenter ? 1.22 : rng.range(0.68, 1.04))
          drawCarvedBrainLobe(ctx, m, field, {
            cx: Math.cos(a) * d, cz: Math.sin(a) * d, y0: 0, rx: pr, ry: ph, rz: pr,
            nu: ctx.k(52, 28), nv: ctx.k(32, 18), ridgeAmp: H_eff * 0.048, shape: 'pillar',
            wet, glowCrevice: spec.glowCrevice, swayScale, H_eff, seed: rng.range(0, 9) + i,
          })
        }
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 2. 'rosette': LICHEN ROSETTE, LETTUCE CORAL, FRILL LICHEN, PLACENTA FLORA
    //    4 distinct multi-tiered ruffled-plate plans with growth rings & ribs!
    // ------------------------------------------------------------------------
    if (form === 'rosette') {
      const plan = ctx.once('plan', r => r.weighted({ spiral_rose: 3, tiered_cascade: 3, rock_mat: 3, stalked_chalice: 3 }))
      const tiers = clamp(spec.tiers ?? 4, 3, 5)
      const flat = spec.flat ?? 0.58
      const lobeScale = spec.lobes ?? 1.05

      if (plan === 'spiral_rose') {
        // Overlapping blooming coral/lichen rose rooted onto a central core pedestal!
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.36, [[0, 0, 0]], wet ? 'bulb_corm' : 'reef_skirt', { height: H_eff * 0.14, wet, sway: swayScale })
        drawCurvedStalk(ctx, m, makeStalkCurve([0, 0, 0], H_eff * 0.16, 0, 0, 0.01, 10), H_eff * 0.075, H_eff * 0.045, H_eff, swayScale, { wet, sides: 8, flutes: 5 })
        for (let ti = 0; ti < tiers; ti++) {
          const frac = tiers === 1 ? 0.5 : ti / (tiers - 1)
          const R = H_eff * mix(0.68, 0.24, frac) * lobeScale
          const yOff = H_eff * mix(0.025, 0.13, frac)
          const coreR = mix(H_eff * 0.072, H_eff * 0.046, frac)
          const tiltA = ti * GOLDEN
          const nVec = norm([Math.cos(tiltA) * 0.1 * frac, 1, Math.sin(tiltA) * 0.1 * frac])
          drawRuffledPlate(ctx, m, {
            origin: [0, yOff, 0], normal: nVec, xAxis: [Math.cos(tiltA), 0, Math.sin(tiltA)],
            a0: 0, span: TAU, rIn: coreR * 0.92, R,
            cup: mix(0.18, 0.68, frac) * mix(1.25, 0.52, flat),
            droop: (1 - frac) * 0.14 * flat,
            waves: rng.int(4, 6), ruffle: mix(0.08, 0.13, 1 - flat * 0.5),
            lobes: rng.int(4, 6), lobeAmp: rng.range(0.1, 0.18),
            veined: spec.veined, wet, glass: isGlass, glowRim: spec.glowRim,
            lipR: H_eff * 0.009, tierFrac: frac, H_eff, swayScale,
          })
        }
      } else if (plan === 'tiered_cascade') {
        // Curved central column with staggered cantilevered silky ruffled fan shelves welded right to stalk skin!
        const stalkH = H_eff * 0.86
        const ang0 = rng.range(0, TAU)
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.24, [[0, 0, 0]], wet ? 'bulb_corm' : 'gnarled_foot', { sway: swayScale })
        const stalkPts = makeStalkCurve([0, 0, 0], stalkH, Math.cos(ang0) * H_eff * 0.14, Math.sin(ang0) * H_eff * 0.14, 0.08, 18)
        drawCurvedStalk(ctx, m, stalkPts, H_eff * 0.11, H_eff * 0.045, H_eff, swayScale, { wet, flutes: 7 })
        const shelves = tiers + 2
        for (let i = 0; i < shelves; i++) {
          const t = mix(0.18, 0.96, i / (shelves - 1))
          const p = samplePath(stalkPts, t)
          const stR = mix(H_eff * 0.11, H_eff * 0.045, Math.pow(t, 0.85))
          const a = ang0 + i * GOLDEN * 1.15
          const R = H_eff * mix(0.54, 0.22, t) * lobeScale
          const isTop = i === shelves - 1
          drawRuffledPlate(ctx, m, {
            origin: p, normal: norm([Math.cos(a) * 0.14, 1, Math.sin(a) * 0.14]), xAxis: [Math.cos(a), 0, Math.sin(a)],
            a0: isTop ? 0 : -Math.PI * 0.72, span: isTop ? TAU : Math.PI * 1.44,
            rIn: stR * 0.92, R, cup: isTop ? 0.52 : rng.range(0.12, 0.3), droop: 0.08,
            waves: rng.int(4, 5), ruffle: 0.11, lobes: rng.int(4, 6), lobeAmp: 0.15,
            veined: spec.veined, wet, glass: isGlass, glowRim: spec.glowRim,
            lipR: H_eff * 0.008, tierFrac: t, H_eff, swayScale,
          })
        }
      } else if (plan === 'rock_mat') {
        // Low-hugging wild colony of 3-4 overlapping foliose rosettes each rooted on a grounded basal nub inside the boulder!
        const rockH = H_eff * 0.22
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.62, [[0, 0, 0]], 'reef_skirt', { height: rockH, wet, sway: swayScale })
        const clusters = rng.int(3, 4)
        const a0 = rng.range(0, TAU)
        for (let ci = 0; ci < clusters; ci++) {
          const isCenter = ci === 0
          const a = a0 + (ci - 1) / Math.max(1, clusters - 1) * TAU + rng.range(-0.3, 0.3)
          const distR = isCenter ? 0 : H_eff * rng.range(0.2, 0.28)
          const cx = Math.cos(a) * distR, cz = Math.sin(a) * distR
          const cy = isCenter ? rockH * 0.52 : rockH * 0.3
          // Grounded holdfast plug connecting rosette core directly to y = 0 inside the boulder!
          drawCurvedStalk(ctx, m, makeStalkCurve([cx, 0, cz], cy + H_eff * 0.04, 0, 0, 0.01, 6), H_eff * 0.055, H_eff * 0.036, H_eff, swayScale, { wet, sides: 6, flutes: 4 })
          const nVec = norm([cx * 0.45, 1, cz * 0.45])
          for (let subT = 0; subT < 2; subT++) {
            const R = H_eff * (isCenter ? mix(0.46, 0.24, subT) : mix(0.34, 0.18, subT)) * lobeScale
            drawRuffledPlate(ctx, m, {
              origin: [cx, cy + subT * H_eff * 0.02, cz], normal: nVec, xAxis: [Math.cos(a + subT), 0, Math.sin(a + subT)],
              a0: 0, span: TAU, rIn: H_eff * 0.038, R, cup: mix(0.14, 0.44, subT),
              waves: rng.int(4, 6), ruffle: 0.11, lobes: rng.int(4, 6), lobeAmp: 0.16,
              nu: ctx.k(72, 36), nv: ctx.k(10, 6),
              veined: spec.veined, wet, glass: isGlass, glowRim: spec.glowRim,
              lipR: H_eff * 0.007, tierFrac: subT * 0.6, H_eff, swayScale,
            })
          }
        }
      } else { // 'stalked_chalice'
        // 2-3 graceful curved stalks rising into deeply scrolled overlapping funnel chalices!
        const cups = rng.int(2, 3)
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.26, [[0, 0, 0]], wet ? 'bulb_corm' : 'gnarled_foot', { sway: swayScale })
        const a0 = rng.range(0, TAU)
        for (let ci = 0; ci < cups; ci++) {
          const a = a0 + ci / cups * TAU + rng.range(-0.25, 0.25)
          const sH = H_eff * (ci === 0 ? 0.5 : rng.range(0.28, 0.42))
          const lean = ci === 0 ? H_eff * 0.06 : H_eff * rng.range(0.18, 0.28)
          const sp = makeStalkCurve([0, 0, 0], sH, Math.cos(a) * lean, Math.sin(a) * lean, 0.07, 14)
          drawCurvedStalk(ctx, m, sp, H_eff * 0.085, H_eff * 0.055, H_eff, swayScale, { wet, flutes: 6 })
          const top = sp[sp.length - 1]
          const turns = rng.range(1.18, 1.48)
          const R = H_eff * (ci === 0 ? 0.46 : rng.range(0.3, 0.38)) * lobeScale
          drawRuffledPlate(ctx, m, {
            origin: [top[0], top[1] - H_eff * 0.012, top[2]], normal: norm([Math.cos(a) * 0.14, 1, Math.sin(a) * 0.14]), xAxis: [Math.cos(a), 0, Math.sin(a)],
            a0: 0, span: TAU * turns, rIn: H_eff * 0.052, R, shrink: 0.22, helix: R * 0.06,
            cup: rng.range(0.5, 0.78), waves: rng.int(4, 6), ruffle: 0.1, lobes: rng.int(4, 6), lobeAmp: 0.14,
            nu: ctx.k(96, 46), nv: ctx.k(12, 6),
            veined: spec.veined, wet, glass: isGlass, glowRim: spec.glowRim,
            lipR: H_eff * 0.008, tierFrac: ci === 0 ? 0.7 : 0.35, H_eff, swayScale,
          })
        }
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 3. 'ear': EAR FUNGUS, GILL FAN
    //    4 distinct sculpted bracket/auricle plans with visible radial lamellae & gnarled host!
    // ------------------------------------------------------------------------
    if (form === 'ear') {
      const plan = ctx.once('plan', r => r.weighted({ gnarled_cascade: 3, basal_rosette: 3, twin_bough: 3, chalice_ear: 3 }))
      const lobes = Math.max(4, Math.round((spec.lobes ?? 6) * mix(0.7, 1.1, ctx.fine)))
      const isGill = !!spec.gills
      const ang0 = rng.range(0, TAU)
      // Wood-ear & jelly-ear look WAY richer as glossy velvety translucent flesh (glass: false) than washed-out white glass!
      const earGlass = false

      if (plan === 'gnarled_cascade') {
        // Curved leaning woody host-branch draped in cascading spiral ear/oyster brackets welded to stalk skin!
        const stalkH = H_eff * 0.88
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.24, [[0, 0, 0]], 'gnarled_foot', { sway: swayScale })
        const sp = makeStalkCurve([0, 0, 0], stalkH, Math.cos(ang0) * H_eff * 0.22, Math.sin(ang0) * H_eff * 0.22, 0.1, 18)
        drawCurvedStalk(ctx, m, sp, H_eff * 0.12, H_eff * 0.055, H_eff, swayScale, { flutes: 8 })
        for (let i = 0; i < lobes + 2; i++) {
          const t = mix(0.18, 0.96, i / (lobes + 1))
          const p = samplePath(sp, t)
          const stR = mix(H_eff * 0.12, H_eff * 0.055, Math.pow(t, 0.85))
          const a = ang0 + i * GOLDEN + rng.range(-0.22, 0.22)
          const R = H_eff * mix(0.46, 0.22, t) * rng.range(0.88, 1.16)
          drawRuffledPlate(ctx, m, {
            origin: p,
            normal: norm([Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22]), xAxis: [Math.cos(a), 0, Math.sin(a)],
            a0: -Math.PI * 0.62, span: Math.PI * 1.24, rIn: stR * 0.92, R,
            cup: (spec.cup ?? 0.6) * rng.range(0.42, 0.78), droop: isGill ? 0.14 : 0.02,
            waves: rng.int(3, 5), ruffle: isGill ? 0.08 : 0.12, lobes: rng.int(3, 5), lobeAmp: 0.16,
            gills: isGill, gillFreq: rng.int(18, 26), wet, glass: earGlass, glowRim: false,
            lipR: H_eff * (isGill ? 0.007 : 0.012), tierFrac: t, H_eff, swayScale,
          })
        }
      } else if (plan === 'basal_rosette') {
        // Low dense bouquet of wide overlapping oyster/wood-ear fans erupting from a grounded burl core!
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.36, [[0, 0, 0]], 'gnarled_foot', { height: H_eff * 0.26, sway: swayScale })
        drawCurvedStalk(ctx, m, makeStalkCurve([0, 0, 0], H_eff * 0.22, 0, 0, 0.02, 10), H_eff * 0.095, H_eff * 0.06, H_eff, swayScale, { sides: 8, flutes: 6 })
        const count = lobes + 2
        for (let i = 0; i < count; i++) {
          const frac = i / (count - 1)
          const a = ang0 + i * GOLDEN
          const R = H_eff * mix(0.56, 0.28, frac) * rng.range(0.9, 1.12)
          const yOff = H_eff * mix(0.04, 0.19, frac)
          const coreR = mix(H_eff * 0.09, H_eff * 0.06, frac)
          const tilt = mix(0.38, 0.12, frac)
          drawRuffledPlate(ctx, m, {
            origin: [0, yOff, 0],
            normal: norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt]), xAxis: [Math.cos(a), 0, Math.sin(a)],
            a0: -Math.PI * 0.68, span: Math.PI * 1.36, rIn: coreR * 0.92, R,
            cup: (spec.cup ?? 0.6) * mix(0.32, 0.76, frac), droop: isGill ? 0.12 : 0.02,
            waves: rng.int(3, 5), ruffle: isGill ? 0.08 : 0.12, lobes: rng.int(3, 5), lobeAmp: 0.16,
            gills: isGill, gillFreq: rng.int(20, 28), wet, glass: earGlass, glowRim: false,
            lipR: H_eff * (isGill ? 0.007 : 0.012), tierFrac: frac, H_eff, swayScale,
          })
        }
      } else if (plan === 'twin_bough') {
        // Forked Y-shaped twisted host trunk with shingle-like overlapping brackets climbing both arms!
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.26, [[0, 0, 0]], 'buttress', { sway: swayScale })
        for (let arm = 0; arm < 2; arm++) {
          const side = arm === 0 ? 1 : -1
          const aH = H_eff * (arm === 0 ? 0.88 : 0.68)
          const sp = makeStalkCurve([0, 0, 0], aH, Math.cos(ang0) * side * H_eff * 0.24, Math.sin(ang0) * side * H_eff * 0.24, 0.08, 18)
          drawCurvedStalk(ctx, m, sp, H_eff * 0.1, H_eff * 0.045, H_eff, swayScale, { flutes: 7 })
          const perArm = Math.max(3, Math.ceil(lobes * 0.65))
          for (let i = 0; i < perArm; i++) {
            const t = mix(0.26, 0.96, i / Math.max(1, perArm - 1))
            const p = samplePath(sp, t)
            const stR = mix(H_eff * 0.1, H_eff * 0.045, Math.pow(t, 0.85))
            const a = ang0 + (side > 0 ? 0 : Math.PI) + (i - 1) * 0.95
            const R = H_eff * mix(0.38, 0.2, t)
            drawRuffledPlate(ctx, m, {
              origin: p, normal: norm([Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2]), xAxis: [Math.cos(a), 0, Math.sin(a)],
              a0: -Math.PI * 0.58, span: Math.PI * 1.16, rIn: stR * 0.92, R,
              cup: (spec.cup ?? 0.6) * 0.52, droop: isGill ? 0.12 : 0.03,
              waves: rng.int(3, 5), ruffle: 0.1, lobes: rng.int(3, 5), lobeAmp: 0.15,
              gills: isGill, gillFreq: rng.int(18, 26), wet, glass: earGlass, glowRim: false,
              lipR: H_eff * 0.009, tierFrac: t, H_eff, swayScale,
            })
          }
        }
      } else { // 'chalice_ear'
        // 3-4 sculptural deeply curled ear-cups / wide pleated oyster fans on stout curved lateral stipes!
        drawGroundAnchor(ctx, m, H_eff, H_eff * 0.28, [[0, 0, 0]], 'sprawl', { sway: swayScale })
        const cups = rng.int(3, 4)
        for (let i = 0; i < cups; i++) {
          const a = ang0 + i / cups * TAU + rng.range(-0.28, 0.28)
          const sH = H_eff * (i === 0 ? 0.52 : rng.range(0.24, 0.42))
          const sp = makeStalkCurve([0, 0, 0], sH, Math.cos(a) * H_eff * 0.18, Math.sin(a) * H_eff * 0.18, 0.08, 14)
          drawCurvedStalk(ctx, m, sp, H_eff * 0.075, H_eff * 0.048, H_eff, swayScale, { flutes: 6 })
          const top = sp[sp.length - 1]
          const R = H_eff * (i === 0 ? 0.44 : rng.range(0.28, 0.36))
          drawRuffledPlate(ctx, m, {
            origin: [top[0], top[1] - H_eff * 0.012, top[2]], normal: norm([Math.cos(a) * 0.28, 1, Math.sin(a) * 0.28]), xAxis: [Math.cos(a), 0, Math.sin(a)],
            a0: -Math.PI * 0.85, span: Math.PI * 1.7, rIn: H_eff * 0.046, R,
            cup: isGill ? 0.32 : 0.72, droop: isGill ? 0.1 : 0,
            waves: rng.int(4, 6), ruffle: isGill ? 0.09 : 0.13, lobes: rng.int(3, 5), lobeAmp: 0.16,
            gills: isGill, gillFreq: rng.int(20, 28), wet, glass: earGlass, glowRim: false,
            lipR: H_eff * (isGill ? 0.008 : 0.013), tierFrac: i / cups, H_eff, swayScale,
          })
        }
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 4. 'curtain': RUFFLE KELP, MEMBRANE VEIL, RIBBON GILL
    //    4 dramatic flowing differential-growth ribbon plans with physical midribs & hyperbolic ruffles!
    // ------------------------------------------------------------------------
    if (form === 'curtain') {
      const plan = ctx.once('plan', r => r.weighted({ kelp_plume: 3, spiral_ribbon: 3, arched_drape: 3, fan_bouquet: 3 }))
      const ribbons = Math.max(3, Math.round((spec.ribbons ?? 5) * mix(0.7, 1.0, ctx.fine)))
      const isGill = !!spec.gills
      const isVeined = !!spec.veined
      const ang0 = rng.range(0, TAU)
      const holdR = H_eff * 0.22
      drawGroundAnchor(ctx, m, H_eff, holdR, [[0, 0, 0]], isGill ? 'gnarled_foot' : 'bulb_corm', { height: H_eff * 0.14, wet, sway: swayScale * 0.35 })

      const soft = isGlass ? 0.84 : wet ? 0.72 : 0.5
      const gloss = isGlass ? 0.94 : wet ? 0.96 : 0.62
      const pearl = isGlass ? 0.22 : wet ? 0.18 : 0.08

      for (let ri = 0; ri < ribbons; ri++) {
        const frac = ri / Math.max(1, ribbons - 1)
        const a = ang0 + (plan === 'fan_bouquet' ? (frac - 0.5) * 2.2 : ri / ribbons * TAU) + rng.range(-0.18, 0.18)
        const L = H_eff * (ri === 0 ? 1.0 : rng.range(0.7, 0.96))
        const W = H_eff * (spec.ribbonW ?? 0.28) * rng.range(0.84, 1.18)
        const ruf = (spec.ruffle ?? 1.05) * (plan === 'arched_drape' ? 1.2 : 1.0)
        const nu = ctx.k(14, 8), nv = ctx.k(30, 16)
        const baseOff = [Math.cos(a) * holdR * 0.32, H_eff * 0.02, Math.sin(a) * holdR * 0.32]
        const ca = Math.cos(a), sa = Math.sin(a)
        const seed = rng.range(0, 99)

        // Optional kelp pneumatocyst gas-bladder bulb at the blade base!
        if (!isGill && !isVeined && (plan === 'kelp_plume' || plan === 'arched_drape')) {
          const bulbR = H_eff * 0.032
          turned(m, baseOff, UP, bulbR, PROFILES.drop, {
            sides: ctx.sides(7),
            paint: v => m.root(baseOff, UP, false).bind(bindAtY(baseOff[1]), 0).flex(0).skin(0.55, 0.82, 0.12).ink(ctx.mark(pal.stemAt(0.28 + v * 0.35), baseOff, v), 0.55 + 0.45 * v).glow(),
          })
        }

        m.at()
        surface(m, nu, nv, (u, v) => {
          const s = (u - 0.5) * 2
          const absS = Math.abs(s)
          const env = plan === 'fan_bouquet'
            ? mix(0.24, 1.32, Math.pow(v, 0.72)) * (1 - 0.15 * smooth(0.88, 1, v))
            : Math.sin(Math.PI * clamp(v * 0.92 + 0.04)) ** 0.48
          // Multi-harmonic hyperbolic edge buckling concentrated along outer margins!
          const edgeAmp = Math.pow(absS, 1.35) * smooth(0.06, 0.42, v) * ruf
          const ruffleWave = (
            Math.sin(v * 18 + s * 4 + seed) * 0.55 +
            Math.sin(v * 34 - s * 5 + seed * 1.4) * 0.3 +
            Math.cos(v * 52 + s * 3 + ri) * 0.15
          ) * W * 0.38 * edgeAmp
          // Physical raised central midrib spine
          const midrib = Math.exp(-absS * absS * 22) * W * 0.075 * (1 - v * 0.5)

          let wx, wy, wz
          if (plan === 'spiral_ribbon') {
            const ang = a + v * TAU * 0.85
            const rad = H_eff * mix(0.08, 0.28, Math.sin(v * Math.PI * 0.85)) + ruffleWave + midrib
            const tanX = -Math.sin(ang), tanZ = Math.cos(ang)
            const halfW = s * W * 0.5 * env
            wx = Math.cos(ang) * rad + tanX * halfW
            wz = Math.sin(ang) * rad + tanZ * halfW
            wy = baseOff[1] + v * L
          } else if (plan === 'arched_drape') {
            const archOut = Math.sin(v * Math.PI * 0.78) * H_eff * 0.46 + v * H_eff * 0.18
            const archY = Math.sin(v * Math.PI * 0.68) * L * 1.02
            const lx = archOut + ruffleWave + midrib
            const lz = s * W * 0.52 * env + Math.sin(v * 10 + seed) * W * 0.12 * v
            wx = baseOff[0] + lx * ca - lz * sa
            wz = baseOff[2] + lx * sa + lz * ca
            wy = Math.max(H_eff * 0.04, baseOff[1] + archY)
          } else { // 'kelp_plume' | 'fan_bouquet'
            const driftOut = (plan === 'fan_bouquet' ? v * H_eff * 0.38 : Math.pow(v, 1.35) * H_eff * 0.34 + Math.sin(v * 4.5 + seed) * H_eff * 0.08)
            const lx = driftOut + ruffleWave + midrib
            const lz = s * W * 0.52 * env + Math.sin(v * 9 + ri) * W * 0.14 * v
            wx = baseOff[0] + lx * ca - lz * sa
            wz = baseOff[2] + lx * sa + lz * ca
            wy = baseOff[1] + v * L * (plan === 'fan_bouquet' ? 0.92 : 1.0)
          }
          return [wx, wy, wz]
        }, {
          thin: true, glass: isGlass,
          paint: (u, v, p) => {
            const edge = Math.abs(u - 0.5) * 2
            const mid = Math.exp(-edge * edge * 14)
            const vein = isVeined ? Math.pow(Math.abs(Math.sin(u * TAU * 6 + v * 14 + seed)), 8) : 0
            const gill = isGill ? Math.abs(Math.sin(v * 38 + edge * 5)) : 0
            let baseCol = mixc(pal.base, pal.discAt(0.18 + v * 0.62), 0.42 + 0.58 * smooth(0.05, 0.55, v))
            baseCol = mixc(baseCol, pal.stemAt(0.32), mid * 0.45)
            baseCol = mixc(baseCol, pal.rim, smooth(0.65, 1, edge) * 0.52)
            if (isGill) baseCol = scaleC(baseCol, 0.72 + 0.32 * gill)
            const col = ctx.mark(baseCol, p, v)
            // Strong dark-to-light midrib & ground AO; glow strictly on thin ruffled edge or vascular veins!
            const ao = (0.42 + 0.58 * smooth(0, 0.55, v)) * (1 - mid * 0.24) * ctx.ground(p)
            const rimGlow = smooth(0.82, 1.0, edge) * 0.52 * lit
            const gAmt = Math.min(0.82, rimGlow + vein * 0.58 * lit + (isGill ? smooth(0.8, 1, gill) * smooth(0.6, 1, edge) * 0.35 * lit : 0))
            // Unified height-monotonic lockstep pivot -> zero breathing/sway tear!
            m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(soft, gloss, pearl).ink(col, ao)
            if (gAmt > 0.015) m.glow(edge > 0.7 ? pal.glow2 : pal.glow, gAmt); else m.glow()
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 5. 'mat': FOLD SPONGE (porous labyrinth walls/chimneys) & VILLUS MAT (dense micro-villi carpet!)
    // ------------------------------------------------------------------------
    if (form === 'mat') {
      const matR = H_eff * 0.56
      const wallH = H_eff * (spec.tall ?? 0.72)

      if (spec.porous) {
        // FOLD SPONGE: 4 distinct porous sea-sponge morphologies!
        const plan = ctx.once('plan', r => r.weighted({ labyrinth_walls: 3, chimney_cluster: 3, elephant_scroll: 3, crater_reef: 3 }))
        drawGroundAnchor(ctx, m, H_eff, matR * 1.08, [[0, 0, 0]], 'reef_skirt', { height: H_eff * 0.14, sway: swayScale * 0.4 })
        const seed = rng.range(0, 99)

        const paintSponge = (u, v, p, rimMask = null) => {
          const [f1, f2] = cells(p[0] * 13 / H_eff + seed, p[1] * 13 / H_eff, p[2] * 13 / H_eff)
          const pore = smooth(0.28, 0.08, f1)
          const wall = smooth(0.05, 0.28, f2 - f1)
          const rim = rimMask ?? smooth(0.76, 1, v)
          let col = mixc(pal.base, pal.discAt(0.22 + v * 0.55), 0.38 + 0.58 * wall)
          col = mixc(col, pal.rim, rim * 0.48)
          col = scaleC(col, 1 - pore * 0.62) // Deep dark ostia pores!
          const ao = (0.38 + 0.62 * smooth(0.05, 0.75, v)) * (1 - pore * 0.45) * ctx.ground(p)
          const gAmt = (rim * 0.28 + smooth(0.85, 1, pore) * 0.25) * lit
          m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(0.32, 0.38, 0.04).ink(ctx.mark(col, p, v), ao)
          if (gAmt > 0.015) m.glow(pal.glow2, gAmt); else m.glow()
        }

        if (plan === 'chimney_cluster') {
          // Cluster of 4-6 fluted barrel/tube-sponge chimneys fused at the base with ruffled oscula!
          const count = rng.int(4, 6), a0 = rng.range(0, TAU)
          for (let ci = 0; ci < count; ci++) {
            const isMain = ci === 0
            const a = a0 + (ci - 1) / Math.max(1, count - 1) * TAU + rng.range(-0.28, 0.28)
            const distR = isMain ? 0 : matR * rng.range(0.38, 0.64)
            const cx = Math.cos(a) * distR, cz = Math.sin(a) * distR
            const cr = matR * (isMain ? 0.34 : rng.range(0.2, 0.28))
            const ch = wallH * (isMain ? 1.15 : rng.range(0.55, 0.94))
            const flutes = rng.int(5, 8)
            m.at()
            surface(m, ctx.k(30, 16), ctx.k(12, 6), (u, v) => {
              const th = u * TAU
              const swell = 1 + 0.2 * Math.sin(v * Math.PI * 0.85) - 0.14 * smooth(0.8, 1, v)
              const fl = 1 + 0.15 * Math.sin(th * flutes + ci + v * 2.5) * smooth(0.15, 0.9, v)
              const rr = cr * swell * fl
              const rimWave = Math.sin(th * 4 + ci) * ch * 0.06 * smooth(0.7, 1, v)
              return [cx + Math.cos(th) * rr, Math.max(0.01, v * ch + rimWave), cz + Math.sin(th) * rr]
            }, { loop: true, thin: true, paint: (u, v, p) => paintSponge(u, v, p) })
          }
        } else if (plan === 'elephant_scroll') {
          // Sweeping massive curved folded elephant-ear sponge scroll wall!
          const nu = ctx.k(68, 34), nv = ctx.k(12, 6)
          const turns = rng.range(1.15, 1.55)
          const a0 = rng.range(0, TAU)
          m.at()
          surface(m, nu, nv, (u, v) => {
            const a = a0 + u * TAU * turns
            const rad = matR * mix(0.24, 0.96, u) * mix(0.78, 1.15, Math.pow(v, 0.85))
            const buckle = Math.sin(a * 6 + v * 3) * matR * 0.14 * smooth(0.2, 1, v)
            const h = wallH * mix(0.58, 1.12, Math.sin(u * Math.PI * 0.85)) * v
            return [Math.cos(a) * (rad + buckle), Math.max(0.01, h), Math.sin(a) * (rad + buckle)]
          }, { thin: true, paint: (u, v, p) => paintSponge(u, v, p) })
        } else { // 'labyrinth_walls' | 'crater_reef'
          // Nested extruded differential-growth porous sponge walls with organic undulations!
          const rings = plan === 'crater_reef' ? 3 : 2
          for (let ri = 0; ri < rings; ri++) {
            const maxR = matR * mix(0.98, 0.36, ri / Math.max(1, rings - 1))
            const nu = ctx.k(ri === 0 ? 72 : 46, 32), nv = ctx.k(10, 6)
            const loop = diffGrowRibbon(rng, {
              closed: true, n0: 14, r0: maxR * 0.46, iters: 26, maxPts: Math.max(nu, 72),
              maxEdge: maxR * 0.16, repelR: maxR * 0.3, kRepel: maxR * 0.11, kSpring: 0.26, kGrow: maxR * 0.046,
              maxR, zWave: wallH * 0.22,
            })
            const curvePts = resampleCurve(loop.pts, nu, true)
            m.at()
            surface(m, nu, nv, (u, v) => {
              const i = Math.min(nu - 1, Math.round(u * nu) % nu)
              const c = curvePts[i]
              const flare = mix(0.84, 1.12, Math.sin(v * Math.PI * 0.62))
              const crestWave = 1 + 0.22 * Math.sin(u * TAU * 8 + ri * 2) * v
              const h = wallH * mix(plan === 'crater_reef' ? 0.65 : 1.0, plan === 'crater_reef' ? 1.05 : 0.72, ri / Math.max(1, rings - 1)) * v * crestWave
              return [c[0] * flare, Math.max(0.01, h + Math.max(0, c[1]) * v * 0.35), c[2] * flare]
            }, { loop: true, thin: true, paint: (u, v, p) => paintSponge(u, v, p) })
          }
        }
        m.at()
        return
      }

      // VILLUS MAT: Undulating mucosal tissue base + DENSE CARPET OF TAPERED SWAYING MICRO-VILLI!
      const plan = ctx.once('plan', r => r.weighted({ carpet_hill: 3, twin_ridges: 3, anemone_basin: 3, tiered_terraces: 3 }))
      drawGroundAnchor(ctx, m, H_eff, matR * 1.05, [[0, 0, 0]], 'bulb_corm', { height: H_eff * 0.12, sway: swayScale * 0.35 })
      const seed = rng.range(0, 99)

      // Height function for the sculpted undulating mucosal mat
      const matHeight = (x, z) => {
        const r = Math.hypot(x, z) / Math.max(0.05, matR)
        const fall = Math.max(0, 1 - r * r)
        const wave = fbm(x * 3.8 / H_eff + seed, 0.5, z * 3.8 / H_eff + seed, 3)
        if (plan === 'anemone_basin') {
          const rim = Math.exp(-((r - 0.62) ** 2) * 14) * wallH * 0.62
          const cupFloor = fall * wallH * 0.22
          return Math.max(0, cupFloor + rim + wave * wallH * 0.12 * fall)
        }
        if (plan === 'twin_ridges') {
          const fold = Math.abs(Math.sin(x * 7.5 / H_eff + wave * 2.2)) * fall * wallH * 0.58
          return Math.max(0, fall * wallH * 0.16 + fold)
        }
        if (plan === 'tiered_terraces') {
          const raw = fall * wallH * 0.68
          const step = Math.floor(raw / (wallH * 0.18)) * (wallH * 0.18)
          return Math.max(0, mix(raw, step, 0.55) + wave * wallH * 0.08 * fall)
        }
        // 'carpet_hill'
        return Math.max(0, Math.pow(fall, 0.72) * wallH * 0.62 + wave * wallH * 0.18 * fall)
      }

      // Sculpted fleshy mucosal cushion — capture exact surface mesh points so every villus seats directly on a cushion vertex!
      const cushionPts = []
      m.at()
      surface(m, ctx.k(42, 26), ctx.k(18, 13), (u, v) => {
        const a = u * TAU
        const lobe = 1 + 0.14 * Math.sin(a * 4 + seed) + 0.08 * Math.cos(a * 7 - seed)
        const rr = matR * lobe * (1 - v)
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr
        const y = v === 0 ? 0 : matHeight(x, z)
        const pt = [x, y, z]
        if (v > 0.12 && v < 0.96 && y > H_eff * 0.02) cushionPts.push({ p: pt, a, q: 1 - v })
        return pt
      }, {
        loop: true,
        paint: (u, v, p) => {
          const [f1] = cells(p[0] * 11 / H_eff + seed, p[1] * 11 / H_eff, p[2] * 11 / H_eff)
          const base = mixc(pal.base, pal.discAt(0.2 + v * 0.45), 0.4 + 0.5 * smooth(0.15, 0.5, f1))
          const col = ctx.mark(base, p, v)
          const ao = (0.36 + 0.58 * smooth(0, 0.7, v)) * ctx.ground(p)
          m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(0.68, 0.92, 0.16).ink(col, ao).glow()
        },
      })

      // Dense carpet of 85-130 tapered curved micro-villi fingers welded directly onto cushion vertices (ZERO floating!)
      const villiCount = Math.min(cushionPts.length, ctx.count(plan === 'anemone_basin' ? 125 : 105))
      const stride = Math.max(1, cushionPts.length / Math.max(1, villiCount))
      for (let vi = 0; vi < villiCount; vi++) {
        const host = cushionPts[Math.min(cushionPts.length - 1, Math.floor(vi * stride))]
        const [vx, vy, vz] = host.p
        const a = host.a, q = host.q
        const eps = H_eff * 0.02
        const gx = (matHeight(vx + eps, vz) - matHeight(vx - eps, vz)) / (2 * eps)
        const gz = (matHeight(vx, vz + eps) - matHeight(vx, vz - eps)) / (2 * eps)
        const dir = norm([-gx * 0.45 + Math.cos(a) * q * 0.25, 1, -gz * 0.45 + Math.sin(a) * q * 0.25])
        const vLen = H_eff * mix(0.26, 0.12, q * 0.7) * rng.range(0.74, 1.32)
        const vR = H_eff * rng.range(0.015, 0.026)
        const bend = [Math.cos(a + 0.4) * vLen * 0.16, 0, Math.sin(a + 0.4) * vLen * 0.16]
        const baseP = [vx, Math.max(0, vy - H_eff * 0.004), vz]
        const fl = bindAtY(vy)
        m.at().bind(fl, 0)
        turned(m, baseP, dir, vR, [[0, 0], [0.95, 0.2], [0.88, vLen / vR * 0.38], [0.7, vLen / vR * 0.72], [0.42, vLen / vR * 0.94], [0, vLen / vR]], {
          sides: ctx.sides(6),
          bend: v => [bend[0] * v * v, 0, bend[2] * v * v],
          paint: v => {
            const col = ctx.mark(mixc(pal.discAt(0.26 + v * 0.56), pal.tip, smooth(0.65, 1, v) * 0.68), baseP, v)
            // Shared wave phase 0 so neighboring crowded villi sway in lush synchronized coral/anemone waves without tearing!
            m.root(baseP, dir, false).bind(fl, 0).flex(vLen * 0.045, v, 0)
              .skin(0.72, 0.94, 0.18)
              .ink(col, (0.45 + 0.55 * v) * ctx.ground(baseP))
              .glow(pal.glow2, smooth(0.72, 1, v) * 0.68 * lit)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 6. 'vine': INTESTINE VINE (4 dramatic visceral coil plans + haustral sacculations + vascular marbling!)
    // ------------------------------------------------------------------------
    const plan = ctx.once('plan', r => r.weighted({ coiled_column: 3, visceral_mound: 3, arch_loop: 3, spiral_totem: 3 }))
    const seed = rng.range(0, 99)
    const ang0 = rng.range(0, TAU)

    // Helper: draw one realistic haustral visceral tube with 3 longitudinal taeniae bands & vascular marbling!
    const drawVisceraTube = (pts, r0, r1, freq = 38) => {
      m.at()
      tube(m, pts, {
        sides: ctx.sides(10), keepRoot: true, cap: 'round',
        section: a => 1 - 0.12 * Math.pow(Math.abs(Math.cos(a * 1.5)), 4), // 3 taeniae coli muscular bands!
        radius: t => mix(r0, r1, t) * (0.78 + 0.28 * Math.sin(t * freq)), // Bold plump haustral sacculations!
        paint: (t, a, p) => {
          const haustra = Math.sin(t * freq) * 0.5 + 0.5
          const taenia = Math.pow(Math.abs(Math.cos(a * 1.5)), 6)
          // Fine vascular marbling across glossy visceral wall
          const [f1, f2] = cells(p[0] * 10 / H_eff + seed, p[1] * 10 / H_eff, p[2] * 10 / H_eff)
          const vessel = smooth(0.12, 0.02, f2 - f1)
          let col = mixc(pal.base, pal.discAt(0.24 + t * 0.46), 0.34 + 0.58 * haustra)
          col = mixc(col, pal.rim, taenia * 0.32)
          col = mixc(col, pal.throat, vessel * 0.58)
          const marked = ctx.mark(col, p, t)
          const ao = (0.26 + 0.74 * haustra) * (1 - vessel * 0.28) * ctx.ground(p)
          const gAmt = vessel * 0.36 * lit
          m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(0.7, 0.96, 0.18).ink(marked, ao)
          if (gAmt > 0.015) m.glow(pal.glow2, gAmt); else m.glow()
        },
      })
      m.at()
    }

    // Helper: draw translucent veined mesentery membrane joining `outerPts` to `innerFn(t)`
    const drawMesentery = (outerPts, innerFn) => {
      const nvM = outerPts.length - 1
      m.at()
      surface(m, 5, nvM, (u, v) => {
        const idx = Math.min(nvM, Math.round(v * nvM))
        const outer = outerPts[idx]
        const inner = innerFn(idx / Math.max(1, nvM), outer)
        const mid = lerp(inner, outer, u)
        mid[1] += Math.sin(v * 28 + seed) * H_eff * 0.016 * Math.sin(u * Math.PI)
        return mid
      }, {
        thin: true, glass: true,
        paint: (u, v, p) => {
          const vein = Math.pow(Math.abs(Math.sin(v * 34 + u * 4 + seed)), 10)
          const col = mixc(pal.throat, pal.discAt(0.35 + u * 0.4), u)
          m.root(p, UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(0.86, 0.94, 0.22).ink(col, (0.45 + 0.55 * u) * ctx.ground(p))
            .glow(pal.glow2, vein * 0.72 * lit)
        },
      })
      m.at()
    }

    const samples = ctx.k(76, 42)
    if (plan === 'coiled_column') {
      const coreH = H_eff * 0.9
      drawGroundAnchor(ctx, m, H_eff, H_eff * 0.22, [[0, 0, 0]], 'bulb_corm', { sway: swayScale })
      const stalkPts = makeStalkCurve([0, 0, 0], coreH, Math.cos(ang0) * H_eff * 0.1, Math.sin(ang0) * H_eff * 0.1, 0.07, 14)
      drawCurvedStalk(ctx, m, stalkPts, H_eff * 0.068, H_eff * 0.036, H_eff, swayScale, { wet: true, flutes: 5 })

      const raw = diffGrowRibbon(rng, { closed: false, n0: 14, r0: H_eff * 0.22, span: TAU * 1.45, iters: 24, maxPts: Math.max(samples, 64), maxEdge: H_eff * 0.075, repelR: H_eff * 0.15, kRepel: H_eff * 0.048, kSpring: 0.24, kGrow: H_eff * 0.022, maxR: H_eff * 0.34, zWave: H_eff * 0.14 })
      const res = resampleCurve(raw.pts, samples, false)
      const coilPts = res.map((p, i) => {
        const t = i / (samples - 1)
        const c = samplePath(stalkPts, t)
        // Convoluted lateral switchback visceral loops climbing the stalk!
        const rad = H_eff * (0.14 + 0.2 * Math.abs(Math.sin(t * Math.PI * 5 + seed))) * smooth(0, 0.08, t) * (1 - 0.32 * smooth(0.84, 1, t))
        const ang = ang0 + t * TAU * 1.65 + Math.sin(t * Math.PI * 7 + seed) * 0.85
        const y = clamp(c[1] + Math.cos(t * Math.PI * 7 + seed) * H_eff * 0.055 * Math.sin(t * Math.PI), H_eff * 0.02, H_eff * 0.98)
        return [c[0] + Math.cos(ang) * rad, y, c[2] + Math.sin(ang) * rad]
      })
      coilPts[0] = [0, 0, 0]
      drawVisceraTube(coilPts, H_eff * 0.064, H_eff * 0.032, 48)
      if (spec.mesentery !== false) drawMesentery(coilPts, t => samplePath(stalkPts, t))
    } else if (plan === 'visceral_mound') {
      // Massive low sprawling tangled visceral coil mound piled organically on a fleshy basal plinth!
      drawGroundAnchor(ctx, m, H_eff, H_eff * 0.44, [[0, 0, 0]], 'bulb_corm', { height: H_eff * 0.14, sway: swayScale * 0.5 })
      const turns = 3.2
      const coilPts = []
      for (let i = 0; i < samples; i++) {
        const t = i / (samples - 1)
        const a = ang0 + t * TAU * turns + Math.sin(t * 17 + seed) * 0.55
        const rad = H_eff * mix(0.46, 0.08, Math.pow(t, 0.9)) * (0.76 + 0.3 * Math.sin(t * 23 + seed))
        const y = H_eff * (0.04 + 0.58 * Math.pow(t, 0.78)) + Math.sin(t * 29 + seed) * H_eff * 0.055 * Math.sin(t * Math.PI)
        coilPts.push([Math.cos(a) * rad, Math.max(0.01, y), Math.sin(a) * rad])
      }
      coilPts[0] = [coilPts[0][0], 0, coilPts[0][2]]
      drawVisceraTube(coilPts, H_eff * 0.068, H_eff * 0.036, 52)
      if (spec.mesentery !== false) drawMesentery(coilPts, (t, o) => [o[0] * 0.22, Math.max(0.02, o[1] * 0.65), o[2] * 0.22])
    } else if (plan === 'arch_loop') {
      // Sweeping dramatic twin-rooted visceral siphon arch with hanging veined mesentery veil!
      const spanR = H_eff * 0.36
      const pA = [-Math.cos(ang0) * spanR, 0, -Math.sin(ang0) * spanR]
      const pB = [Math.cos(ang0) * spanR, 0, Math.sin(ang0) * spanR]
      drawGroundAnchor(ctx, m, H_eff, H_eff * 0.2, [pA, pB], 'loops', { sway: swayScale })
      const coilPts = []
      const ca = Math.cos(ang0), sa = Math.sin(ang0)
      for (let i = 0; i < samples; i++) {
        const t = i / (samples - 1)
        const s = (t - 0.5) * 2
        const archY = Math.sin(t * Math.PI) * H_eff * 0.88
        const wiggle = Math.sin(t * Math.PI * 5 + seed) * H_eff * 0.14 * Math.sin(t * Math.PI)
        const lat = Math.cos(t * Math.PI * 5 + seed) * H_eff * 0.12 * Math.sin(t * Math.PI)
        const lx = s * spanR + wiggle * 0.4
        const lz = lat
        coilPts.push([lx * ca - lz * sa, Math.max(0, archY + wiggle * 0.35), lx * sa + lz * ca])
      }
      coilPts[0] = pA; coilPts[samples - 1] = pB
      drawVisceraTube(coilPts, H_eff * 0.058, H_eff * 0.052, 46)
      if (spec.mesentery !== false) drawMesentery(coilPts, (t, o) => [o[0] * 0.75, Math.max(0.01, o[1] * 0.35), o[2] * 0.75])
    } else { // 'spiral_totem'
      // Twin counter-twisting convoluted visceral tubes spiraling upward around a vascular core!
      const coreH = H_eff * 0.94
      drawGroundAnchor(ctx, m, H_eff, H_eff * 0.24, [[0, 0, 0]], 'sprawl', { sway: swayScale })
      const stalkPts = makeStalkCurve([0, 0, 0], coreH, Math.cos(ang0) * H_eff * 0.06, Math.sin(ang0) * H_eff * 0.06, 0.05, 12)
      drawCurvedStalk(ctx, m, stalkPts, H_eff * 0.055, H_eff * 0.025, H_eff, swayScale, { wet: true, flutes: 4 })
      for (let k = 0; k < 2; k++) {
        const coilPts = []
        const phase = ang0 + k * Math.PI
        const nS = Math.round(samples * 0.75)
        for (let i = 0; i < nS; i++) {
          const t = i / (nS - 1)
          const c = samplePath(stalkPts, t)
          const a = phase + t * TAU * 2.1 * (k === 0 ? 1 : -1)
          const rad = H_eff * mix(0.24, 0.07, t) * (0.85 + 0.25 * Math.sin(t * 16 + k))
          coilPts.push([c[0] + Math.cos(a) * rad, Math.max(0, c[1]), c[2] + Math.sin(a) * rad])
        }
        coilPts[0] = [coilPts[0][0], 0, coilPts[0][2]]
        drawVisceraTube(coilPts, H_eff * 0.048, H_eff * 0.024, 38)
        if (k === 0 && spec.mesentery !== false) drawMesentery(coilPts, t => samplePath(stalkPts, t))
      }
    }
    m.at()
  }
}
