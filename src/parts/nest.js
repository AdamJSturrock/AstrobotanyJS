// Nested scales (miniature families 2-3 levels deep inside any organ socket) and three-tier epibiont stacks
// (host -> planet-suited epiphyte -> crust colony) available as dials on any family.
import {
  add, clamp, cross, curve, dirToWorld, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU, toWorld,
} from '../core/math.js'
import { Rng } from '../core/rng.js'
import { fbm, noise } from '../core/noise.js'
import { paint, PALETTES } from '../core/palette.js'
import { PlantMesh } from '../core/mesh.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { FORMS } from '../core/skeleton.js'
import { FAMILIES, GENES } from '../families/registry.js'
import { resolve } from '../genome.js'
import { ORGANS } from './organs.js'
import { STEMS } from './stems.js'
import { COVERS } from './covers.js'
import { GROWTHS } from './growths.js'
import { ROOTS } from './roots.js'
import { graftCollar, seal, shiftPal, stickToVertex, unifyCluster, UP } from './structures-util.js'
import './colony.js'
import '../families/structures.js'

Object.assign(GENES, {
  nestDepth: [0, 3, 0, 'Nest depth', 'structure'],
  nestScale: [0.16, 0.42, 0.28, 'Nested scale', 'structure'],
  epibiont: [0, 1, 0, 'Epibionts', 'structure'],
})

const SKIP_FAMILIES = new Set(['russianforest', 'hosttower', 'flockweed', 'chainlord', 'spanbridge'])

// Single-centre, fast-building families suited for mounting as epiphytes on branch forks without scattered bases.
const EPIPHYTE_POOLS = {
  water: ['flutedanemone', 'hyperleaf', 'frothcoral', 'netwood'],
  frost: ['rimewood', 'opalfern', 'geodepod', 'mobius'],
  arid: ['lavaspine', 'foambush', 'geodepod', 'beetleleaf'],
  lush: ['opalfern', 'soapbloom', 'beetleleaf', 'mobius', 'klein', 'netwood', 'hyperleaf', 'bottlewood', 'plumepalm'],
}

// =================================================================================================
// 1. MINIATURE FAMILY BUILDER & STAMPER (grows any registered family into a socket at reduced detail)
// =================================================================================================

function makeSubContext(parentCtx, genome, family, detail, mesh) {
  const base = new Rng(`sub:${genome.family}:${genome.seed}`)
  const pal = parentCtx._subPal ?? paint(typeof genome.palette === 'string' ? PALETTES[genome.palette] : genome.palette, genome.hue)
  const H = genome.height, memo = new Map()
  const ctx = {
    genome, family, mesh, g: genome.genes, pal, detail, height: H, water: !!family.water,
    rng: base.fork('body'), drift: parentCtx.drift, lit: parentCtx.lit, veins: 0,
    fine: Math.max(0.32, Math.sqrt(detail)),
    k: (n, min = 3) => Math.max(min, Math.round(n * Math.max(0.28, Math.sqrt(detail)))),
    sides: n => Math.max(3, Math.round(n * Math.max(0.35, Math.sqrt(detail)))),
    count: n => Math.max(1, Math.round(n * Math.max(0.08, detail))),
    once(key, make) { if (!memo.has(key)) memo.set(key, make(base.fork('once:' + key))); return memo.get(key) },
    ground: p => 0.55 + 0.45 * smooth(0, H * 0.08, p[1]),
    mark: c => c,
    lenses: [],
    _nested: true,
    _epibiontDone: true,
    _nestDone: true,
    fork: label => ({ ...ctx, rng: base.fork(label) }),
  }
  return ctx
}

function stockSubBuild(ctx, m) {
  const formFn = FORMS[ctx.genome.form] ?? FORMS.vase
  const stemFn = STEMS[ctx.genome.stem] ?? STEMS.smooth
  const coverFn = COVERS[ctx.genome.cover] ?? COVERS.bare
  const growthFn = GROWTHS[ctx.genome.growth] ?? GROWTHS.none
  const tipFn = ORGANS[ctx.genome.tip] ?? ORGANS.crown
  const sk = formFn(ctx.fork('form').rng, { ...ctx.g, height: ctx.height })
  stemFn(ctx.fork('stem'), m, sk)
  m.at().flex(0).glow(); coverFn(ctx.fork('cover'), m, sk)
  m.at().flex(0).glow(); growthFn(ctx.fork('growth'), m, sk)
  const tips = [...sk.tips].sort((a, b) => b.r - a.r || b.p[1] - a.p[1])
  const n = Math.max(1, Math.round(tips.length * (ctx.g.tipCount ?? 1)))
  const R = ctx.height * (ctx.family.headSize ?? 0.12) * (ctx.g.tipSize ?? 1) / Math.max(1, Math.sqrt(n) * 0.42)
  const r = ctx.fork('heads').rng, kept = []
  for (const t of tips.slice(0, n)) if (!kept.some(q => dist(q.p, t.p) < R * (ctx.family.headGap ?? 0.95))) kept.push(t)
  kept.forEach((t, i) => { m.bind(t.flex, t.phase).flex(0).glow(); tipFn(ctx.fork('head' + i), m, frame(t.p, t.dir), R * r.range(0.75, 1.15), t) })
}

/** Build any registered family into a standalone PlantMesh at reduced detail, sealed and budget-checked. */
export function buildSubPlant(parentCtx, familyId, seed, subDetail, { pal = null, maxTris = 5500, overrides = {} } = {}) {
  const family = FAMILIES.get(familyId)
  if (!family || SKIP_FAMILIES.has(familyId)) return null
  const partial = {
    family: familyId, seed,
    genes: { epibiont: 0, nestDepth: 0, holeCount: 0, deep: 0, ...(overrides.genes ?? {}) },
    ...overrides,
  }
  partial.roots = 'none'
  let genome
  try { genome = resolve(partial) } catch { return null }
  genome.genes.epibiont = 0; genome.genes.nestDepth = 0; genome.genes.holeCount = 0; genome.genes.deep = 0
  genome.roots = 'none'

  const sub = new PlantMesh()
  const subCtx = makeSubContext({ ...parentCtx, _subPal: pal }, genome, family, clamp(subDetail, 0.05, 0.45), sub)
  try {
    if (family.build) family.build(subCtx, sub)
    else stockSubBuild(subCtx, sub)
  } catch { return null }
  if (sub.n < 6 || sub.triangles < 4 || sub.triangles > maxTris) return null
  seal(sub, 0)

  const P = sub.posA, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (let i = 0; i < sub.n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    if (!Number.isFinite(x + y + z)) return null
    if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z
    if (x > hi[0]) hi[0] = x; if (y > hi[1]) hi[1] = y; if (z > hi[2]) hi[2] = z
  }
  const hSpan = Math.max(hi[1] - lo[1], 1e-4)
  const wSpan = Math.max(hi[0] - lo[0], hi[2] - lo[2], 1e-4)
  const cx = (lo[0] + hi[0]) * 0.5, cz = (lo[2] + hi[2]) * 0.5
  let baseR = 0
  for (let i = 0; i < sub.n; i++) {
    if (P[i * 3 + 1] <= lo[1] + hSpan * 0.14) {
      const r = Math.hypot(P[i * 3] - cx, P[i * 3 + 2] - cz)
      if (r > baseR) baseR = r
    }
  }
  return { mesh: sub, genome, lo, hi, hSpan, wSpan, cx, cz, baseR }
}

/** Stamp a built sub-plant into mesh `m` at frame `f`, scaled to `targetHeight`, with unified motion. */
export function stampSubMesh(m, built, f, targetHeight, {
  sink = 0.07, glowBoost = 1, flex = 0, phase = 0, swing = 0, swayPhase = phase, pivot = f.o, pivAxis = f.y, part = 1,
} = {}) {
  const sub = built.mesh, scale = targetHeight / Math.max(built.hSpan, built.wSpan * 0.65, 1e-4)
  const base = m.n, P = sub.posA, N = sub.norA, I = sub.inkA, G = sub.glowA, S = sub.skinA
  const drop = targetHeight * sink, ax = norm(pivAxis)
  const maxReach = Math.max(targetHeight * 1.15, built.wSpan * scale * 0.7, 1e-4)
  const sp = swayPhase - Math.floor(swayPhase), ph = phase - Math.floor(phase)

  while (m.n + sub.n >= m.cap) m.grow()
  for (let i = 0; i < sub.n; i++) {
    const p3 = i * 3, p4 = i * 4
    const lx = (P[p3] - built.cx) * scale, ly = (P[p3 + 1] - built.lo[1]) * scale - drop, lz = (P[p3 + 2] - built.cz) * scale
    const wp = toWorld(f, [lx, ly, lz])
    const rawN = dirToWorld(f, [N[p3], N[p3 + 1], N[p3 + 2]])
    const wn = len(rawN) > 1e-6 ? norm(rawN) : UP
    const dst = base + i, d3 = dst * 3, d4 = dst * 4, d7 = dst * 7
    m.posA[d3] = wp[0]; m.posA[d3 + 1] = wp[1]; m.posA[d3 + 2] = wp[2]
    m.norA[d3] = wn[0]; m.norA[d3 + 1] = wn[1]; m.norA[d3 + 2] = wn[2]
    m.inkA[d4] = I[p4]; m.inkA[d4 + 1] = I[p4 + 1]; m.inkA[d4 + 2] = I[p4 + 2]; m.inkA[d4 + 3] = I[p4 + 3]
    m.glowA[d4] = G[p4]; m.glowA[d4 + 1] = G[p4 + 1]; m.glowA[d4 + 2] = G[p4 + 2]; m.glowA[d4 + 3] = clamp(G[p4 + 3] * glowBoost)
    m.skinA[d4] = S[p4]; m.skinA[d4 + 1] = S[p4 + 1]; m.skinA[d4 + 2] = S[p4 + 2]
    m.skinA[d4 + 3] = clamp(dist(wp, pivot) / maxReach, 0, 1)
    m.bindA[d4] = flex; m.bindA[d4 + 1] = ph; m.bindA[d4 + 2] = swing; m.bindA[d4 + 3] = sp
    m.rootA[d7] = pivot[0]; m.rootA[d7 + 1] = pivot[1]; m.rootA[d7 + 2] = pivot[2]
    m.rootA[d7 + 3] = ax[0]; m.rootA[d7 + 4] = ax[1]; m.rootA[d7 + 5] = ax[2]; m.rootA[d7 + 6] = part
  }
  m.n = base + sub.n
  for (let i = 0; i < sub.solid.length; i++) m.solid.push(base + sub.solid[i])
  for (let i = 0; i < sub.veil.length; i++) m.veil.push(base + sub.veil[i])
  for (let i = 0; i < sub.clear.length; i++) m.clear.push(base + sub.clear[i])
  return { from: base, to: m.n, scale, baseR: built.baseR * scale }
}

// =================================================================================================
// 2. NESTED SCALES (recursive miniature trees / miniature families 2-3 levels deep in any socket)
// =================================================================================================

/** Grow one compact recursive miniature tree at frame `f` of height `H`, recursing down `depth` levels. */
function nestedTree(ctx, m, f, H, depth, maxDepth, opts) {
  if (depth > maxDepth || H < ctx.height * 0.006 || m.triangles > opts.budget) return
  const { rng, lit } = ctx
  const level = depth - 1
  const pal = opts.pals[Math.min(level, opts.pals.length - 1)]
  const style = opts.style
  const scaleStep = opts.scaleStep
  const detailDrop = 0.42 ** level
  const sides = Math.max(3, Math.round(ctx.sides(level === 0 ? 7 : level === 1 ? 5 : 4)))
  const segs = Math.max(2, Math.round(ctx.k(level === 0 ? 7 : level === 1 ? 4 : 3, 2)))
  const r0 = H * (level === 0 ? 0.095 : level === 1 ? 0.11 : 0.13)
  const sink = -r0 * 0.9

  // Flared graft-foot collar at level 1 so the miniature tree visibly roots into its host bough tip.
  if (level === 0) {
    graftCollar(ctx, m, f, r0 * 1.48, r0 * 1.1, { pal, dark: 0.72, glow: 0.16, ribs: 6, sides: 7, sink: 0.4 })
  }

  // Build miniature trunk (slightly curved, leaning with the style).
  const splitFrac = style === 'umbrella' ? 0.62 : style === 'pagoda' ? 0.88 : style === 'bonsai' ? 0.56 : 0.44
  const trunkH = H * splitFrac
  const leanA = rng.range(0, TAU), leanAmt = style === 'bonsai' ? 0.24 : style === 'weeping' ? 0.14 : 0.08
  const leanV = add(mul(f.x, Math.cos(leanA) * leanAmt * trunkH), mul(f.z, Math.sin(leanA) * leanAmt * trunkH))
  const tPts = Array.from({ length: segs + 1 }, (_, i) => {
    const t = i / segs, s = Math.sin(t * Math.PI * 0.85)
    return add(mad(f.o, f.y, mix(sink, trunkH, t)), mul(leanV, s))
  })
  const t0 = m.solid.length
  m.at()
  tube(m, tPts, {
    keepRoot: true, sides, cap: 'round',
    radius: t => r0 * mix(1.05, style === 'pagoda' ? 0.26 : 0.54, t ** 0.85) * (1 + 0.45 * Math.exp(-t * 10)),
    paint: (t, a) => {
      const dark = mix(0.68, 1.0, level / Math.max(1, maxDepth - 1))
      m.skin(0.35 + level * 0.12, 0.55).ink(pal.stemAt(clamp(0.15 + t * 0.65)).map(c => c * dark), 0.6 + 0.4 * t)
        .glow(pal.glow, (level >= 1 ? 0.14 + t * 0.28 : t * 0.14) * lit)
    },
  })
  seal(m, t0)

  const trunkTop = tPts[tPts.length - 1]
  const trunkDir = norm(sub(trunkTop, tPts[Math.max(0, tPts.length - 2)]))

  // Branch tips for the next nested scale (or luminous micro-crowns at the leaf level).
  const wantArms = level === 0 ? opts.arms1 : level === 1 ? opts.arms2 : opts.arms3
  const arms = Math.max(3, Math.round(wantArms * clamp(0.45 + ctx.detail * 0.55, 0.5, 1)))
  const a0 = rng.range(0, TAU)
  const childTips = []

  // Pagoda style adds a crown leader tip at the apex too.
  if (style === 'pagoda' && depth < maxDepth) {
    childTips.push({ p: trunkTop, dir: trunkDir, r: r0 * 0.26, scale: 0.72 })
  }

  for (let i = 0; i < arms; i++) {
    const q = arms > 1 ? i / (arms - 1) : 0.5
    const a = style === 'bonsai'
      ? a0 + (i - (arms - 1) * 0.5) * 0.95 + rng.range(-0.15, 0.15)
      : a0 + i / arms * TAU + rng.range(-0.18, 0.18)
    const radial = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const startT = style === 'pagoda' ? mix(0.38, 0.92, q) : style === 'bonsai' ? mix(0.45, 0.96, q) : mix(0.84, 1.0, (i % 2) * 0.5)
    const idx = clamp(Math.round(startT * (tPts.length - 1)), 1, tPts.length - 1)
    const startP = tPts[idx]
    const bLen = H * (style === 'umbrella' ? 0.48 : style === 'pagoda' ? mix(0.5, 0.22, q) : style === 'weeping' ? 0.58 : 0.52) * rng.range(0.84, 1.14)
    const spread = style === 'umbrella' ? 0.92 : style === 'pagoda' ? 0.96 : style === 'bonsai' ? 0.88 : 0.72
    const lift = style === 'weeping' ? 0.45 : style === 'umbrella' ? 0.42 : style === 'pagoda' ? 0.28 : 0.68
    const midP = add(startP, add(mul(radial, bLen * spread * 0.52), mul(f.y, bLen * lift * (style === 'weeping' ? 0.85 : 0.55))))
    const endP = add(startP, add(mul(radial, bLen * spread), mul(f.y, bLen * (style === 'weeping' ? 0.12 : lift))))
    const bSegs = Math.max(2, segs - 1)
    const bPts = curve([mad(startP, radial, -r0 * 0.22), midP, endP], bSegs)
    const bR0 = r0 * mix(0.55, 0.34, startT * 0.5), bR1 = bR0 * 0.38
    const bt0 = m.solid.length
    tube(m, bPts, {
      keepRoot: true, sides: Math.max(3, sides - 1), cap: 'round',
      radius: t => mix(bR0, bR1, t ** 0.85),
      paint: t => {
        m.skin(0.4 + level * 0.14, 0.58).ink(pal.stemAt(clamp(0.35 + t * 0.55)), 0.65 + 0.35 * t)
          .glow(level >= 1 ? pal.glow : pal.glow2, (level >= 1 ? 0.2 + t * 0.4 : smooth(0.5, 1, t) * 0.25) * lit)
      },
    })
    seal(m, bt0)
    const endDir = style === 'weeping'
      ? norm(add(f.y, mul(radial, 0.32)))
      : norm(add(sub(endP, bPts[bPts.length - 2]), mul(f.y, 0.65)))
    childTips.push({ p: endP, dir: endDir, r: bR1, scale: style === 'pagoda' ? mix(1.05, 0.65, q) : rng.range(0.86, 1.12) })
  }

  // Recurse into miniature children, or cap the deepest level with glowing micro-canopy tufts!
  if (depth < maxDepth) {
    for (let i = 0; i < childTips.length; i++) {
      if (m.triangles > opts.budget) break
      const ct = childTips[i]
      const cf = frame(ct.p, ct.dir)
      nestedTree(ctx.fork('n' + depth + '_' + i), m, cf, H * scaleStep * ct.scale, depth + 1, maxDepth, opts)
    }
  } else {
    // Deepest micro-treelets: crisp miniature luminous petal/frond crowns crowning every Level-3 twig tip!
    const leafPal = opts.pals[opts.pals.length - 1]
    for (let i = 0; i < childTips.length; i++) {
      const ct = childTips[i], rad = Math.max(ct.r * 2.5, H * 0.14)
      m.at(frame(mad(ct.p, ct.dir, -rad * 0.2), ct.dir), 1)
      turned(m, [0, 0, 0], UP, rad, [[0, 0], [0.65, 0.35], [1, 0.85], [0.72, 1.28], [0, 1.45]], {
        sides: 5,
        section: a => 1 + 0.22 * Math.cos(a * 5),
        paint: v => m.skin(0.75, 0.72, 0.2).ink(leafPal.discAt(clamp(0.25 + v * 0.7)), 0.7 + 0.3 * v)
          .glow(i % 2 ? leafPal.glow : leafPal.glow2, (0.35 + 0.55 * v) * lit),
      })
      m.at()
    }
  }
}

/**
 * Mount a 2- or 3-level nested miniature plant at organ socket `f` of radius `R`.
 * Works inside any family's organ socket (via ORGANS.nested) and keeps all levels under one pivot (0% slip).
 */
export function nestedOrgan(ctx, m, f, R, opts = {}) {
  const from = m.n
  const stemFlex = opts.flex ?? m.b[0], stemPhase = opts.phase ?? m.b[1]
  const depth = clamp(Math.round(opts.depth ?? ctx.g.nestDepth ?? 2), 1, 3)
  const scaleStep = clamp(opts.scale ?? ctx.g.nestScale ?? 0.3, 0.18, 0.42)
  const budget = opts.budget ?? Math.min(114000, Math.round(98000 * Math.max(0.25, ctx.detail)))
  const pal = opts.pal ?? ctx.pal
  const hueStep = opts.hueStep ?? ctx.once('nestHue', r => r.sign() * r.range(24, 48))
  const pals = [
    shiftPal(pal, hueStep * 0.55, 0.03, 1.08),
    shiftPal(pal, hueStep * 1.2, 0.07, 1.15),
    shiftPal(pal, hueStep * 1.85, 0.11, 1.22),
  ]
  const style = opts.style ?? ctx.once('nestStyle', r => r.pick(['vase', 'umbrella', 'pagoda', 'weeping', 'bonsai']))

  // Optionally stamp a real registered miniature family at level 1 when requested on a generic host.
  if (opts.useFamily && depth <= 2 && m.triangles < budget - 3500) {
    const built = buildSubPlant(ctx, opts.useFamily, Math.floor(ctx.rng.next() * 9999) + 1, ctx.detail * 0.28, {
      pal: pals[0], maxTris: 3600,
    })
    if (built && built.baseR / Math.max(built.hSpan, 1e-4) < 0.55) {
      graftCollar(ctx, m, f, Math.max(R * 0.22, built.baseR * (R * 1.5 / built.hSpan) * 1.1), R * 0.16, { pal: pals[0], sides: 7 })
      stampSubMesh(m, built, f, R * 1.55, { flex: stemFlex, phase: stemPhase, swing: R * 0.14, pivot: f.o, pivAxis: f.y })
      unifyCluster(m, from, f.o, f.y, { flex: stemFlex, phase: stemPhase, swing: R * 0.14, span: R * 1.75, swayPhase: (stemPhase + 0.23) % 1 })
      m.at()
      return
    }
  }

  const miniH = R * (opts.tall ?? 1.65)
  nestedTree(ctx, m, f, miniH, 1, depth, {
    style, scaleStep, pals, budget,
    arms1: opts.arms1 ?? 5, arms2: opts.arms2 ?? 4, arms3: opts.arms3 ?? 3,
  })
  // Lock every vertex across all nested levels to the socket root f.o so levels 1, 2, 3 never tear apart!
  unifyCluster(m, from, f.o, f.y, {
    flex: stemFlex, phase: stemPhase, swing: R * 0.14, span: miniH * 1.35, swayPhase: (stemPhase + 0.19) % 1,
  })
  m.at()
}

// Register universal nested organ so any family or genome with tip: 'nested' grows nested miniature plants.
ORGANS.nested = (ctx, m, f, R, tip) => {
  ctx._nestDone = true
  const depth = Math.max(2, Math.round(ctx.g.nestDepth || 2))
  nestedOrgan(ctx, m, f, R, { depth, scale: ctx.g.nestScale ?? 0.3, tip })
}

// =================================================================================================
// 3. THREE-TIER EPIBIONTS (Host -> Planet-Suited Epiphyte -> Crust Colony)
// =================================================================================================

/** Choose a Tier 2 epiphyte family (from FAMILIES) and Tier 3 crust morphology suited to this planet. */
export function pickPlanetGuests(ctx) {
  const w = ctx.genome.world?.finish ?? {}
  const water = ctx.water || ctx.family?.habitat === 'reef'
  const cold = (w.frost ?? 0) > 0.32
  const arid = (w.dust ?? 0) > 0.24 || (w.ember ?? 0) > 0.24 || ctx.family?.habitat === 'dryland'
  const rng = ctx.fork('guests').rng

  const poolKey = water ? 'water' : cold ? 'frost' : arid ? 'arid' : 'lush'
  const avail = EPIPHYTE_POOLS[poolKey].filter(id => FAMILIES.has(id) && id !== ctx.genome.family && !SKIP_FAMILIES.has(id))
  const fallback = [...FAMILIES.keys()].filter(id => id !== ctx.genome.family && !SKIP_FAMILIES.has(id) && FAMILIES.get(id).habitat !== 'adrift')
  const pool = avail.length ? avail : fallback

  // Pick 1-2 epiphyte species for this host so a giant tower can even host a primary + secondary epiphyte!
  const epiA = pool.length ? rng.pick(pool) : null
  const epiB = pool.length > 1 ? rng.pick(pool.filter(x => x !== epiA)) : epiA

  const crustKind = water ? 'polyp' : cold ? 'rime' : arid ? 'ember' : rng.pick(['lichen', 'moss'])
  const epiShift = rng.sign() * rng.range(72, 132)
  const crustShift = -Math.sign(epiShift) * rng.range(78, 138)
  return {
    poolKey,
    epiphytes: [epiA, epiB].filter(Boolean),
    crustKind,
    epiPal: shiftPal(ctx.pal, epiShift, 0.04, 1.15),
    epiPal2: shiftPal(ctx.pal, epiShift * 0.65, 0.06, 1.12),
    crustPal: shiftPal(ctx.pal, crustShift, 0.09, 1.24),
  }
}

/** Fast, sculptural botanical epiphyte fallback (bromeliad rosette / staghorn frond cluster) guaranteed compact at base. */
function buildBespokeEpiphyte(ctx, m, f, size, pal, kind) {
  const { rng, lit } = ctx
  const n = kind === 'cup' ? ctx.k(9, 5) : ctx.k(11, 6)
  const a0 = rng.range(0, TAU)
  // Central fleshy rosette bulb at f.o
  m.at(f, size)
  turned(m, [0, -0.06, 0], UP, 0.16, [[0, 0], [0.85, 0.3], [1, 0.85], [0.55, 1.3], [0, 1.4]], {
    sides: ctx.sides(8),
    paint: v => m.skin(0.5, 0.65).ink(pal.stemAt(0.2 + v * 0.6), 0.55 + 0.45 * v).glow(pal.glow, v * 0.35 * lit),
  })
  // Whorl of arching epiphytic blades/fronds
  for (let i = 0; i < n; i++) {
    const q = i / n, a = a0 + i * GOLDEN, ca = Math.cos(a), sa = Math.sin(a)
    const l = mix(0.65, 1.05, q) * rng.range(0.85, 1.12), w = mix(0.14, 0.22, 1 - q)
    const flare = mix(0.28, 0.92, q)
    surface(m, ctx.k(4, 2), ctx.k(8, 4), (u, v) => {
      const s = (u - 0.5) * 2
      const bw = w * Math.sin(Math.PI * clamp(0.06 + v * 0.94)) ** 0.72
      const rad = 0.08 + v * l * flare
      const y = v * l * (1.05 - flare * 0.52) - v * v * l * 0.28 + Math.abs(s) * bw * 0.25
      return [ca * rad - sa * s * bw, y, sa * rad + ca * s * bw]
    }, {
      thin: true, paint: (u, v) => {
        const edge = Math.abs(u - 0.5) * 2
        m.skin(0.72, 0.6, 0.18).ink(pal.leafAt(clamp(0.18 + v * 0.68)), 0.55 + 0.45 * v)
          .glow(pal.glow, (smooth(0.78, 1, edge) * 0.45 + (1 - smooth(0, 0.18, edge)) * 0.35) * v * lit)
      },
    })
  }
  // Central flowering spike with glowing buds
  const spH = 1.05
  const spPts = [[0, 0.04, 0], [0.04, spH * 0.5, 0.03], [0.02, spH, -0.02]]
  const t0 = m.solid.length
  tube(m, spPts, {
    keepRoot: true, sides: 5, cap: 'round', radius: t => mix(0.055, 0.025, t),
    paint: t => m.skin(0.5, 0.7).ink(pal.discAt(0.3 + t * 0.6)).glow(pal.glow2, (0.3 + t * 0.5) * lit),
  })
  seal(m, t0)
  for (let k = 0; k < 4; k++) {
    const a = a0 + k * 1.57, y = mix(0.52, 0.96, k / 3)
    turned(m, [Math.cos(a) * 0.03, y, Math.sin(a) * 0.03], norm([Math.cos(a), 0.5, Math.sin(a)]), 0.075, [[0, 0], ...PROFILES.drop], {
      sides: 6, paint: v => m.skin(0.7, 0.85).ink(pal.nubAt(0.3 + v * 0.7)).glow(pal.glow2, (0.45 + 0.55 * v) * lit),
    })
  }
  m.at()
}

/** Build one Tier 3 crust colony patch directly onto a Tier 2 epiphyte surface spot. */
function buildCrustPatch(ctx, m, spot, size, kind, pal) {
  const { rng, lit } = ctx
  const f = frame(mad(spot.p, spot.n, -size * 0.12), spot.n)
  m.at(f, size)

  if (kind === 'lichen') {
    // Layered concentric contour-lichen shelves with glowing pale growing margins.
    const tiers = 2, nLobes = rng.int(5, 8), ph = rng.range(0, TAU)
    for (let t = 0; t < tiers; t++) {
      const s = t === 0 ? 1 : 0.62, yOff = t * 0.18
      surface(m, ctx.k(14, 8), 4, (u, v) => {
        const a = u * TAU, b = v * Math.PI
        const lobe = 1 + 0.24 * Math.sin(a * nLobes + ph + t)
        const r = Math.sin(b) * s * lobe
        const y = yOff + (1 - Math.cos(b)) * 0.16 * s + (v > 0.4 && v < 0.75 ? 0.06 * Math.sin(a * nLobes + ph) : 0)
        return [Math.cos(a) * r, y, Math.sin(a) * r]
      }, {
        loop: true, paint: (u, v) => {
          const rim = smooth(0.32, 0.58, v) * smooth(0.88, 0.58, v)
          m.skin(0.55, 0.45, 0.12).ink(pal.discAt(clamp(0.18 + rim * 0.75 + t * 0.2)), 0.6 + 0.4 * rim)
            .glow(pal.glow, rim * 0.78 * lit)
        },
      })
    }
  } else if (kind === 'moss') {
    // Plush cushion-moss mound studded with tiny glowing upright spore-pins.
    surface(m, ctx.k(12, 8), 4, (u, v) => {
      const a = u * TAU, b = v * Math.PI
      const r = Math.sin(b) * (1 + 0.15 * Math.cos(a * 5))
      return [Math.cos(a) * r, (1 - Math.cos(b)) * 0.34, Math.sin(a) * r]
    }, {
      loop: true, paint: (u, v) => m.skin(0.75, 0.25).ink(pal.leafAt(clamp(0.25 + (1 - Math.abs(v - 0.5) * 2) * 0.6)), 0.55 + 0.45 * Math.sin(v * Math.PI)).glow(pal.glow, 0.22 * lit),
    })
    for (let k = 0; k < 4; k++) {
      const a = k * GOLDEN, q = 0.22 + (k / 4) * 0.45
      const baseP = [Math.cos(a) * q, 0.35, Math.sin(a) * q]
      const dir = norm([Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25])
      turned(m, baseP, dir, 0.24, [[0, 0], ...PROFILES.club], {
        sides: 5, paint: v => m.skin(0.7, 0.8).ink(pal.nubAt(0.3 + v * 0.7)).glow(pal.glow2, smooth(0.45, 1, v) * 0.9 * lit),
      })
    }
  } else if (kind === 'polyp') {
    // Reef polyp cushion with clustered miniature glowing cup-polyps & pearls.
    surface(m, 10, 4, (u, v) => {
      const a = u * TAU, b = v * Math.PI, r = Math.sin(b) * 0.95
      return [Math.cos(a) * r, (1 - Math.cos(b)) * 0.26, Math.sin(a) * r]
    }, {
      loop: true, paint: (u, v) => m.skin(0.65, 0.85, 0.3).ink(pal.stemAt(0.35 + v * 0.4)).glow(pal.glow, 0.3 * lit),
    })
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + 0.4, d = k === 0 ? 0 : 0.45
      turned(m, [Math.cos(a) * d, 0.22, Math.sin(a) * d], norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), 0.32, [[0, 0], [0.55, 0.25], [0.9, 0.9], [0.6, 1.15], [0, 0.85]], {
        sides: 6, paint: v => m.skin(0.78, 0.9, 0.35).ink(pal.discAt(0.3 + v * 0.7)).glow(pal.glow2, (0.35 + 0.65 * v) * lit),
      })
    }
  } else if (kind === 'rime') {
    // Faceted crystalline rime-star rosette radiating tiny glowing prisms.
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU, dir = norm([Math.cos(a) * 0.65, 0.75, Math.sin(a) * 0.65])
      turned(m, [0, 0.05, 0], dir, 0.38 * (k === 0 ? 1.25 : 0.9), [[0, 0], ...PROFILES.crystal], {
        sides: 4, paint: v => m.skin(0.45, 0.98, 0.55).ink(pal.discAt(0.45 + v * 0.55)).glow(pal.glow, (0.35 + 0.6 * v) * lit),
      })
    }
  } else {
    // Ember/mineral shelf crust with dark rim and glowing inner core beads.
    surface(m, 10, 4, (u, v) => {
      const a = u * TAU, b = v * Math.PI, r = Math.sin(b) * (1 + 0.18 * Math.cos(a * 4))
      return [Math.cos(a) * r, (1 - Math.cos(b)) * 0.24, Math.sin(a) * r]
    }, {
      loop: true, paint: (u, v) => m.skin(0.25, 0.65, 0.15).ink(pal.base.map(c => c * 0.55 + 0.04)).glow(pal.glow, smooth(0.35, 0.65, v) * 0.75 * lit),
    })
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1, d = 0.32
      turned(m, [Math.cos(a) * d, 0.24, Math.sin(a) * d], UP, 0.25, PROFILES.ball, {
        sides: 6, paint: v => m.skin(0.5, 0.9).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
      })
    }
  }
  m.at()
}

/** Pick well-spaced surface sites on newly written Tier 2 epiphyte vertices [start..end) and grow Tier 3 crusts on them. */
function mountCrustsOnRange(ctx, m, start, end, epiSize, crustKind, crustPal, maxPatches = 7) {
  if (end - start < 12) return
  const rng = ctx.fork('crust').rng, P = m.posA, N = m.norA
  let minY = 1e9, maxY = -1e9
  for (let i = start; i < end; i++) { const y = P[i * 3 + 1]; if (y < minY) minY = y; if (y > maxY) maxY = y }
  const spanY = Math.max(maxY - minY, 1e-4)

  const spots = [], want = Math.max(2, Math.round(maxPatches * clamp(0.35 + ctx.detail * 0.65, 0.35, 1)))
  const minGap = epiSize * 0.26
  const tries = want * 26
  for (let t = 0; t < tries && spots.length < want; t++) {
    const i = rng.int(start, end - 1)
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
    const relY = (p[1] - minY) / spanY
    if (relY < 0.16 || relY > 0.88) continue
    let n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]
    if (len(n) < 0.2) continue
    n = norm(n)
    if (n[1] < -0.15) continue
    if (spots.some(s => dist(s.p, p) < minGap)) continue
    spots.push({ p, n })
  }
  const crustR = clamp(epiSize * 0.125, ctx.height * 0.008, ctx.height * 0.036)
  for (let k = 0; k < spots.length; k++) {
    buildCrustPatch(ctx.fork('c' + k), m, spots[k], crustR * rng.range(0.75, 1.25), crustKind, crustPal)
  }
}

/**
 * Mount Tier 2 epiphytes + Tier 3 crusts at a list of host fork/ledge sites:
 * site = { p, up, r, flex, phase, size?, hostV? }.
 * Every Tier 2 + Tier 3 unit shares ONE pivot at site.p (or sticks to hostV if on a part) so nothing ever slips.
 */
export function mountThreeTiers(ctx, m, sites, opts = {}) {
  if (!sites.length) return
  const guests = opts.guests ?? pickPlanetGuests(ctx)
  const rng = ctx.fork('tiers').rng
  const H = ctx.height
  const budget = opts.budget ?? Math.min(112000, Math.round(98000 * Math.max(0.28, ctx.detail)))
  const epiDetail = clamp(ctx.detail * 0.3, 0.08, 0.34)
  const cache = new Map()

  for (let i = 0; i < sites.length; i++) {
    if (m.triangles > budget - 1800) break
    const s = sites[i]
    const epiSize = s.size ?? clamp(H * rng.range(0.14, 0.23), H * 0.08, H * 0.28)
    const epiPal = i % 2 === 0 ? guests.epiPal : guests.epiPal2
    const famId = guests.epiphytes.length ? guests.epiphytes[i % guests.epiphytes.length] : null
    const up = norm(s.up ?? UP)
    const f = frame(s.p, up)
    const from = m.n

    // Sculpted mossy root-pocket collar pressed into the host fork (dresses the join & anchors any multi-stem base).
    let built = null
    if (famId) {
      const ck = `${famId}:${i % 2}`
      if (!cache.has(ck)) {
        const sub = buildSubPlant(ctx, famId, ctx.genome.seed * 17 + 31 + i * 7, epiDetail, {
          pal: epiPal, maxTris: Math.min(4800, Math.max(1200, Math.floor((budget - m.triangles) / Math.max(1, sites.length - i)))),
        })
        cache.set(ck, sub && sub.baseR / Math.max(sub.hSpan, 1e-4) < 0.42 ? sub : null)
      }
      built = cache.get(ck)
    }

    const baseRad = built ? Math.max(epiSize * 0.2, (built.baseR / Math.max(built.hSpan, built.wSpan * 0.65, 1e-4)) * epiSize * 1.28) : epiSize * 0.22
    const collarR = clamp(baseRad, Math.max(s.r ?? H * 0.015, H * 0.014), epiSize * 0.52)
    graftCollar(ctx, m, f, collarR, collarR * 0.62, { pal: guests.crustPal, dark: 0.42, glow: 0.14, ribs: 7, sides: 8, sink: 0.46 })

    // Tier 2: Epiphyte plant
    const epiStart = m.n
    if (built && m.triangles + built.mesh.triangles < budget - 800) {
      // Slightly rotate each instance round f.y so repeated specimens never look cloned
      const rotA = rng.range(0, TAU)
      const rf = { o: f.o, x: rotate(f.x, f.y, rotA), y: f.y, z: rotate(f.z, f.y, rotA) }
      stampSubMesh(m, built, rf, epiSize, { sink: 0.05, flex: s.flex, phase: s.phase, pivot: s.p, pivAxis: up })
    } else {
      buildBespokeEpiphyte(ctx.fork('be' + i), m, f, epiSize, epiPal, i % 2 ? 'cup' : 'rosette')
    }
    const epiEnd = m.n

    // Tier 3: Crust colonies growing directly on the Tier 2 epiphyte's stems & flanks
    if (m.triangles < budget - 400) {
      mountCrustsOnRange(ctx.fork('cr' + i), m, epiStart, epiEnd, epiSize, guests.crustKind, guests.crustPal, opts.crustCount ?? 6)
    }

    // Unify motion of collar + Tier 2 + Tier 3 so Tier 3 NEVER slips on Tier 2 and the unit rides Tier 1 cleanly!
    if (s.hostV !== undefined && m.rootA[s.hostV * 7 + 6]) {
      stickToVertex(m, s.hostV, from)
    } else {
      unifyCluster(m, from, s.p, up, {
        flex: s.flex ?? 0.25, phase: s.phase ?? 0.2,
        swing: epiSize * 0.09, span: epiSize * 1.35, swayPhase: ((s.phase ?? 0.2) + 0.31 + i * 0.13) % 1, part: 1,
      })
    }
  }
  m.at()
}

/** Find upward-facing stem fork/ledge sites on ANY finished mesh `m` (works for all 330 families). */
function findHostForks(m, H, rng, want) {
  const P = m.posA, N = m.norA, R = m.rootA, B = m.bindA, n = m.n
  if (n < 12) return []
  const cands = [], step = Math.max(1, Math.floor(n / 2200))
  for (let i = 0; i < n; i += step) {
    const isPart = R[i * 7 + 6] !== 0
    if (isPart) continue
    const y = P[i * 3 + 1]
    if (y < H * 0.2 || y > H * 0.86) continue
    const ny = N[i * 3 + 1]
    if (ny < 0.22) continue
    const x = P[i * 3], z = P[i * 3 + 2]
    const rx = R[i * 7], ry = R[i * 7 + 1], rz = R[i * 7 + 2]
    const r = Math.hypot(x - rx, y - ry, z - rz)
    if (r < H * 0.01) continue
    cands.push({ i, p: [x, y, z], n: norm([N[i * 3], ny, N[i * 3 + 2]]), r, flex: B[i * 4], phase: B[i * 4 + 1], score: ny * 0.6 + Math.min(1, r / (H * 0.06)) * 0.4 + rng.next() * 0.35 })
  }
  cands.sort((a, b) => b.score - a.score)
  const sites = [], minGap = H * 0.2
  for (const c of cands) {
    if (sites.length >= want) break
    if (sites.some(s => dist(s.p, c.p) < minGap)) continue
    const up = norm(add(mul(c.n, 0.55), mul(UP, 0.85)))
    sites.push({ p: c.p, up, r: c.r, flex: c.flex, phase: c.phase, hostV: c.i })
  }
  return sites
}

/** Find upper stem tips on any mesh `m` when the global `nestDepth` dial is raised on a non-nested family. */
function findUpperTips(m, H, rng, want) {
  const P = m.posA, N = m.norA, R = m.rootA, B = m.bindA, n = m.n
  if (n < 12) return []
  const cands = [], step = Math.max(1, Math.floor(n / 1800))
  for (let i = 0; i < n; i += step) {
    if (R[i * 7 + 6] !== 0) continue
    const y = P[i * 3 + 1]
    if (y < H * 0.42) continue
    const ny = N[i * 3 + 1]
    if (ny < 0.3) continue
    const p = [P[i * 3], y, P[i * 3 + 2]]
    cands.push({ p, up: norm(add(UP, [N[i * 3] * 0.5, 0.5, N[i * 3 + 2] * 0.5])), flex: B[i * 4], phase: B[i * 4 + 1], score: y / H + rng.next() * 0.3 })
  }
  cands.sort((a, b) => b.score - a.score)
  const out = [], minGap = H * 0.22
  for (const c of cands) {
    if (out.length >= want) break
    if (out.some(s => dist(s.p, c.p) < minGap)) continue
    out.push(c)
  }
  return out
}

/**
 * Global post-build hook called once from src/grow.js.
 * Zero cost when epibiont == 0 and nestDepth == 0.
 */
export function growStructures(ctx, m) {
  if (ctx._nested || m.n < 12) return
  const epi = clamp(ctx.g.epibiont ?? 0)
  if (epi >= 0.05 && !ctx._epibiontDone && m.triangles < 105000) {
    ctx._epibiontDone = true
    const want = Math.max(1, Math.round(mix(2, 7, epi) * clamp(0.4 + ctx.detail * 0.6, 0.4, 1)))
    const sites = findHostForks(m, ctx.height, ctx.fork('epi-sites').rng, want)
    if (sites.length) mountThreeTiers(ctx, m, sites)
  }
  const nd = Math.round(clamp(ctx.g.nestDepth ?? 0, 0, 3))
  if (nd >= 1 && !ctx._nestDone && ctx.genome.tip !== 'nested' && m.triangles < 95000) {
    ctx._nestDone = true
    const want = Math.max(2, Math.round(5 * clamp(0.4 + ctx.detail * 0.6, 0.4, 1)))
    const tips = findUpperTips(m, ctx.height, ctx.fork('nest-sites').rng, want)
    const R = ctx.height * 0.14
    for (let i = 0; i < tips.length; i++) {
      if (m.triangles > 105000) break
      const t = tips[i]
      m.bind(t.flex, t.phase)
      nestedOrgan(ctx.fork('gn' + i), m, frame(t.p, t.up), R, { depth: nd, scale: ctx.g.nestScale ?? 0.28, flex: t.flex, phase: t.phase })
    }
  }
}
