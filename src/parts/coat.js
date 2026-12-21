// Creature Machine-inspired sculptural surface coats and body colonies:
// 8 tactile coat covers registered in COVERS (stackedDiscs, cupHeap, ballStalks, frills, fingers, fur, rods, bubbles)
// placed with 6 spatial distribution modes (crowns, patches, bands, sides, ends, parts), plus 4 sculptural families.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { COVERS, onStems } from './covers.js'
import { ROOTS } from './roots.js'

const UP = [0, 1, 0]
export const COAT_MODES = ['crowns', 'patches', 'bands', 'sides', 'ends', 'parts']

/** Filter / weight a stem surface sample s according to a Creature Machine distribution mode. */
function keepSite(mode, s, seed) {
  if (mode === 'crowns') return s.t > 0.62
  if (mode === 'ends') return s.t < 0.25 || s.t > 0.72
  if (mode === 'bands') return Math.sin(s.t * TAU * 4.5 + seed * 3) > 0.15
  if (mode === 'sides') return Math.cos(s.a + seed) > 0.1
  if (mode === 'patches') return fbm(s.p[0] * 2.2 + seed, s.p[1] * 2.2, s.p[2] * 2.2, 2) > 0.04
  return true // 'parts' = balanced full-body coat
}

function scatterCoat(ctx, sk, per, fn, { from = 0.12, to = 0.98, inset = 0.88 } = {}) {
  const mode = ctx.once('coatMode', r => r.pick(COAT_MODES))
  const seed = ctx.once('coatSeed', r => r.range(0, 50))
  const n = ctx.count(per * (ctx.g.coverDensity ?? 1) * Math.sqrt(sk.limbs.length + 2) * 1.9)
  onStems(ctx, sk, Math.max(6, n), s => {
    if (!keepSite(mode, s, seed)) return
    fn(s, mode)
  }, { from, to, inset })
}

const span = (ctx, k) => ctx.height * 0.022 * k * (ctx.g.coverLength ?? 1)

// ---------------------------------------------------------------------------
// 8 Creature Machine surface coat covers registered in COVERS
// ---------------------------------------------------------------------------
Object.assign(COVERS, {
  /** Columns of coin-like stacked discs projecting along stem normals. */
  stackedDiscs(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.52, 0.78, 0.22)
    scatterCoat(ctx, sk, 16, s => {
      const discs = ctx.rng.int(3, 6), baseR = clamp(span(ctx, 1.35) * ctx.rng.range(0.7, 1.25), s.r * 0.45, ctx.height * 0.09)
      const d = norm(add(s.n, mul(UP, 0.22)))
      let p = mad(s.p, d, -baseR * 0.15)
      m.bind(s.flex, s.phase)
      for (let i = 0; i < discs; i++) {
        const q = i / Math.max(1, discs - 1), r = baseR * mix(1, 0.48, q), th = r * 0.36
        turned(m, p, d, r, [[0, 0], [0.95, 0.08], [1, 0.22], [0.92, 0.34], [0, 0.38]], {
          sides: ctx.sides(8),
          paint: v => m.flex(baseR * 0.45, q, s.phase + s.t).ink(pal.discAt(0.25 + q * 0.65), 0.6 + 0.4 * v).glow(pal.glow, (q > 0.75 ? 0.55 : 0.12) * lit),
        })
        p = mad(p, d, th * 0.92)
      }
    }, { from: 0.14 })
  },

  /** Clustered heaps of open-rimmed glowing reef cups / polyp bowls. */
  cupHeap(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.62, 0.72, 0.14)
    scatterCoat(ctx, sk, 18, s => {
      const k = ctx.rng.int(2, 4), R = clamp(span(ctx, 1.15) * ctx.rng.range(0.7, 1.25), s.r * 0.35, ctx.height * 0.08)
      m.bind(s.flex, s.phase)
      for (let i = 0; i < k; i++) {
        const dir = norm(add(s.n, mul(ctx.rng.dir(), 0.55))), r = R * ctx.rng.range(0.6, 1.05)
        const base = mad(s.p, dir, -r * 0.15)
        turned(m, base, dir, r, [[0, 0], [0.42, 0.28], [0.92, 0.92], [1, 1.08], [0.76, 1.04], [0.35, 0.48], [0, 0.36]], {
          sides: ctx.sides(8),
          paint: v => m.flex(r * 0.5, v, s.phase + i * 0.2).ink(v > 0.65 ? pal.throat : pal.discAt(0.3 + v * 0.6), 0.55 + 0.45 * v).glow(pal.glow2, smooth(0.55, 1, v) * 0.72 * lit),
        })
      }
    }, { from: 0.15 })
  },

  /** Elastic stalks crowned with luminous pearl-like globes. */
  ballStalks(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.68, 0.85, 0.18)
    scatterCoat(ctx, sk, 22, s => {
      const L = clamp(span(ctx, 2.4) * ctx.rng.range(0.6, 1.35), ctx.height * 0.02, ctx.height * 0.14)
      const d = norm(add(s.n, add(mul(UP, 0.3), mul(ctx.rng.dir(), 0.25))))
      const tip = mad(s.p, d, L), mid = mad(lerp(s.p, tip, 0.5), UP, L * 0.12), r = L * 0.22
      m.bind(s.flex, s.phase)
      tube(m, [mad(s.p, d, -r * 0.2), s.p, mid, tip], {
        sides: 5, cap: 'none', radius: t => r * mix(0.34, 0.16, t),
        paint: t => m.flex(L * 0.35, t, s.a / TAU).ink(pal.stemAt(0.35 + t * 0.45)).glow(),
      })
      turned(m, mad(tip, d, -r * 0.25), d, r, PROFILES.ball, {
        sides: ctx.sides(8),
        paint: v => m.flex(L * 0.35, 1, s.a / TAU).ink(pal.nubAt(0.45 + v * 0.5), 0.7 + 0.3 * v).glow(pal.glow2, (0.35 + v * 0.55) * lit),
      })
    }, { from: 0.18 })
  },

  /** Undulating ruffled ribbon frills hugging and flaring from stems. */
  frills(ctx, m, sk) {
    const { pal, lit } = ctx
    scatterCoat(ctx, sk, 16, s => {
      const W = clamp(span(ctx, 2.2) * ctx.rng.range(0.7, 1.3), ctx.height * 0.025, ctx.height * 0.14)
      const f = frame(mad(s.p, s.n, -s.r * 0.08), norm(add(s.n, mul(s.dir, 0.2))))
      const ph = s.phase + s.t * 2
      m.at(f, W).bind(s.flex, s.phase)
      surface(m, ctx.k(10, 5), 4, (u, v) => {
        const ang = (u - 0.5) * Math.PI * 1.15, ruf = Math.sin(u * Math.PI * 5 + ph * 4) * 0.22 * v
        const rad = mix(0.15, 1.0, v)
        return [Math.sin(ang) * rad, v * 0.65 + ruf * 0.35, Math.cos(ang) * rad * 0.55 + ruf]
      }, {
        thin: true,
        paint: (u, v, p) => m.flex(0.45, v, ph).skin(0.74, 0.65, 0.2).ink(ctx.mark(pal.discAt(0.2 + v * 0.72), p, v), 0.52 + 0.48 * v).glow(pal.glow, smooth(0.65, 1, v) * 0.52 * lit),
      })
      m.at()
    }, { from: 0.16 })
  },

  /** Plump curved tactile sea-anemone fingers / digit clusters. */
  fingers(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.68, 0.74, 0.12)
    scatterCoat(ctx, sk, 20, s => {
      const k = ctx.rng.int(2, 4), L = clamp(span(ctx, 2.2) * ctx.rng.range(0.65, 1.3), ctx.height * 0.025, ctx.height * 0.14)
      m.bind(s.flex, s.phase)
      for (let i = 0; i < k; i++) {
        const d0 = norm(add(s.n, mul(ctx.rng.dir(), 0.5))), d1 = norm(add(d0, [0, 0.5, 0]))
        const pts = [mad(s.p, d0, -L * 0.06), s.p, mad(s.p, d0, L * 0.52), mad(mad(s.p, d0, L * 0.52), d1, L * 0.48)]
        tube(m, pts, {
          sides: ctx.sides(6), cap: 'round',
          radius: t => L * 0.145 * mix(1.05, 0.55, t),
          paint: t => m.flex(L * 0.4, t, s.phase + i * 0.18).ink(pal.nubAt(0.25 + t * 0.7), 0.6 + 0.4 * t).glow(pal.glow, smooth(0.6, 1, t) * 0.68 * lit),
        })
      }
    }, { from: 0.14 })
  },

  /** Dense velvety swaying marine fur / curved clumped pelt tufts with directional flow and root-to-tip shading. */
  fur(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.74, 0.42)
    scatterCoat(ctx, sk, 58, s => {
      const grad = mix(0.62, 1.32, s.t)
      const L = clamp(span(ctx, 1.55) * grad * ctx.rng.range(0.65, 1.35), ctx.height * 0.015, ctx.height * 0.095)
      // Flow-aligned fur direction: sweeps outward and slightly downward/along the limb with natural clump bend
      const d = norm(add(s.n, add(mul(s.dir, 0.35), [0, -0.22, 0])))
      const bendDir = norm(add(mul(s.dir, 0.4), [0, -0.65, 0]))
      m.bind(s.flex, s.phase)
      turned(m, mad(s.p, d, -L * 0.06), d, L * 0.095, [[1, 0], [0.82, 4.2], [0.46, 8.2], [0, 11.5]], {
        sides: 4,
        bend: v => mul(bendDir, L * 0.28 * v * v),
        paint: v => m.flex(L * 0.38, v, s.phase + s.t).ink(ctx.mark(pal.threadAt(0.16 + v * 0.78), s.p, v), 0.42 + 0.58 * v).glow(pal.glow, smooth(0.72, 1, v) * 0.35 * lit),
      })
    }, { from: 0.1 })
  },

  /** Crisp hexagonal / cylindrical crystal-bone rods protruding in bristles. */
  rods(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.28, 0.86, 0.24)
    scatterCoat(ctx, sk, 28, s => {
      const L = clamp(span(ctx, 1.9) * ctx.rng.range(0.65, 1.35), ctx.height * 0.02, ctx.height * 0.13)
      const d = norm(add(s.n, mul(ctx.rng.dir(), 0.3)))
      m.bind(s.flex, s.phase)
      turned(m, mad(s.p, d, -L * 0.08), d, L * 0.11, [[0, 0], [1, 0.5], [0.95, 8.2], [0.65, 9.2], [0, 9.6]], {
        sides: 6,
        paint: v => m.flex(L * 0.14, v, s.phase).ink(pal.rim, 0.55 + 0.45 * v).glow(pal.glow2, smooth(0.7, 1, v) * 0.72 * lit),
      })
    }, { from: 0.14 })
  },

  /** Iridescent pearlescent foam-bubbles clustered along stem skin. */
  bubbles(ctx, m, sk) {
    const { pal, lit } = ctx
    m.at().skin(0.86, 0.96, 0.34)
    scatterCoat(ctx, sk, 26, s => {
      const r = clamp(span(ctx, 0.85) * ctx.rng.range(0.55, 1.35), s.r * 0.22, ctx.height * 0.065)
      const c = mad(s.p, s.n, r * 0.45)
      m.bind(s.flex, s.phase)
      turned(m, mad(c, s.n, -r), s.n, r, PROFILES.ball, {
        sides: ctx.sides(8), glass: true,
        paint: v => m.flex(r * 0.3, v, s.phase).ink(pal.discAt(0.4 + v * 0.5), 0.75 + 0.25 * v).glow(pal.glow, (0.18 + v * 0.35) * lit),
      })
    }, { from: 0.12 })
  },
})

// ---------------------------------------------------------------------------
// 4 Creature Machine sculptural flora families
// ---------------------------------------------------------------------------
function makeSpiralSkeleton(rng, H, turns, spread, stemLen) {
  const N = 26, pts = [], limbs = []
  const hTot = H * clamp(stemLen ?? 1, 0.4, 2.0), rBase = H * 0.095
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * TAU * turns, rad = H * mix(0.28, 0.04, t) * mix(0.55, 1.2, spread)
    const p = [Math.cos(a) * rad * smooth(0, 0.18, t), t * hTot, Math.sin(a) * rad * smooth(0, 0.18, t)]
    pts.push({ p, r: rBase * mix(1.18, 0.28, t), t, flex: t * 0.7, phase: t * 0.5, len: t * hTot, u: t })
  }
  limbs.push({ nodes: pts, depth: 0, dir: UP })
  const e = pts[pts.length - 1]
  return { limbs, tips: [{ limb: limbs[0], node: e, p: e.p, dir: UP, r: e.r, depth: 0, flex: e.flex, phase: e.phase, t: 1 }], height: hTot, length: hTot }
}

function makeLobeSkeleton(rng, H, arms, spread, stemLen) {
  const limbs = [], tips = [], hTot = H * clamp(stemLen ?? 1, 0.45, 1.8)
  const coreN = 10, coreNodes = []
  for (let i = 0; i <= coreN; i++) {
    const t = i / coreN, r = H * 0.15 * (0.7 + 0.5 * Math.sin(t * Math.PI))
    coreNodes.push({ p: [Math.sin(t * 2.4) * H * 0.04, t * hTot * 0.58, Math.cos(t * 2.1) * H * 0.04], r, t: t * 0.55, flex: t * 0.25, phase: 0, len: t * hTot * 0.58, u: t })
  }
  limbs.push({ nodes: coreNodes, depth: 0, dir: UP })
  for (let k = 0; k < arms; k++) {
    const a = k * GOLDEN + rng.range(-0.2, 0.2), baseT = mix(0.22, 0.85, (k + 0.5) / arms)
    const base = coreNodes[Math.round(baseT * coreN)], L = hTot * rng.range(0.32, 0.55)
    const dir = norm([Math.cos(a) * mix(0.5, 1.1, spread), rng.range(0.35, 0.95), Math.sin(a) * mix(0.5, 1.1, spread)])
    const nodes = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, p = add(base.p, add(mul(dir, L * t), [0, Math.sin(t * Math.PI) * L * 0.14, 0]))
      nodes.push({ p: [p[0], Math.max(H * 0.04, p[1]), p[2]], r: H * 0.095 * (1.15 - t * 0.62), t: clamp(baseT * 0.55 + t * 0.45), flex: 0.2 + t * 0.5, phase: k * 0.17, len: base.len + L * t, u: t })
    }
    const limb = { nodes, depth: 1, dir }
    limbs.push(limb)
    const e = nodes[nodes.length - 1]
    tips.push({ limb, node: e, p: e.p, dir, r: e.r, depth: 1, flex: e.flex, phase: e.phase, t: e.t })
  }
  return { limbs, tips, height: hTot, length: hTot }
}

function drawBodyTubes(ctx, m, sk) {
  const { pal, lit } = ctx
  m.recordLimbs(sk.limbs)
  m.at()
  for (const l of sk.limbs) {
    const pts = l.nodes.map(n => n.p)
    const fs = frames(pts)
    // Arc-length table so node lookup matches frames()'s arc-length parameter t accurately
    const arc = [0]
    for (let i = 1; i < pts.length; i++) arc.push(arc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]))
    const tot = arc[arc.length - 1] || 1
    const sampleNode = t => {
      const target = clamp(t) * tot
      let lo = 0, hi = arc.length - 1
      while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (arc[mid] <= target) lo = mid; else hi = mid }
      const seg = Math.max(1e-6, arc[hi] - arc[lo]), u = clamp((target - arc[lo]) / seg)
      const a = l.nodes[lo], b = l.nodes[hi]
      return { p: lerp(a.p, b.p, u), r: mix(a.r, b.r, u), flex: mix(a.flex, b.flex, u), phase: mix(a.phase, b.phase, u) }
    }
    tube(m, fs, {
      sides: ctx.sides(12), keepRoot: true, cap: 'round',
      radius: t => sampleNode(t).r,
      paint: (t, a, p) => {
        const q = sampleNode(t)
        const rib = 0.5 + 0.5 * Math.sin(a * 6 + t * 14)
        m.root(q.p, UP, false).bind(q.flex, q.phase).flex(0).skin(0.55, 0.72, 0.16).ink(ctx.mark(pal.stemAt(0.2 + t * 0.55 + rib * 0.12), p, t), ctx.ground(p)).glow(pal.glow, rib * t * 0.16 * lit)
      },
    })
  }
}

export function buildDiscspire(ctx, m) {
  const sk = makeSpiralSkeleton(ctx.rng, ctx.height, clamp(ctx.g.turns ?? 1.8, 0.8, 3.2), ctx.g.spread ?? 0.6, ctx.g.stemLength)
  drawBodyTubes(ctx, m, sk)
  ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  COVERS.stackedDiscs(ctx.fork('coat1'), m, sk)
  if (ctx.rng.chance(0.55)) COVERS.rods(ctx.fork('coat2'), m, sk)
  m.at()
}

export function buildCupcolony(ctx, m) {
  const sk = makeLobeSkeleton(ctx.rng, ctx.height, clamp(Math.round(ctx.g.arms ?? 5), 3, 9), ctx.g.spread ?? 0.65, ctx.g.stemLength)
  drawBodyTubes(ctx, m, sk)
  ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  COVERS.cupHeap(ctx.fork('coat1'), m, sk)
  COVERS.bubbles(ctx.fork('coat2'), m, sk)
  m.at()
}

export function buildFurspiral(ctx, m) {
  const sk = makeSpiralSkeleton(ctx.rng, ctx.height, clamp(ctx.g.turns ?? 2.2, 1, 3.5), ctx.g.spread ?? 0.55, ctx.g.stemLength)
  drawBodyTubes(ctx, m, sk)
  ROOTS.sprawl(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  COVERS.fur(ctx.fork('coat1'), m, sk)
  COVERS.ballStalks(ctx.fork('coat2'), m, sk)
  m.at()
}

export function buildLobecoat(ctx, m) {
  const sk = makeLobeSkeleton(ctx.rng, ctx.height, clamp(Math.round(ctx.g.arms ?? 6), 3, 10), ctx.g.spread ?? 0.7, ctx.g.stemLength)
  drawBodyTubes(ctx, m, sk)
  ROOTS.buttress(ctx.fork('roots'), m.at().flex(0).glow(), sk)
  COVERS.fingers(ctx.fork('coat1'), m, sk)
  COVERS.frills(ctx.fork('coat2'), m, sk)
  m.at()
}
