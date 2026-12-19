// Space-Colonization & Differential-Growth Procedural Flora Engine.
// Two mathematical biological-morphogenesis engines compiled into AstrobotanyJS family builders:
//   A) 3D Runions Space-Colonization + Murray's-Law pipe-model vascular/neural/coral/root-cage networks
//      (`spaceColonize`, `makeColonizeBuilder`)
//   B) 3D Iterative Differential-Growth sheets, ribbons, rosettes, ear-fungi, brain-folds & convoluted organs
//      (`diffGrowRibbon`, `diffGrowRosette`, `makeDiffGrowthBuilder`)
//
// Zero-tear animation guarantee:
//   - Every structural stem/branch/fold uses `m.root(q, UP, false).bind(flexVal, 0).flex(0)` so connected
//     networks sway in exact lockstep without joint drift.
//   - Every attached organ or ruffled margin matches its parent's exact `bind` value at its anchor (`v = 0`)
//     and starts any local `m.flex(amp, v, ph)` at `v = 0`.
import { add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

function groundedRoots(ctx, m, H, r = H * 0.12, origins = [[0, 0, 0]]) {
  const limbs = origins.map(o => ({
    nodes: [
      { p: [o[0], 0, o[2]], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [o[0], H * 0.18, o[2]], r: r * 0.55, t: 0.2, flex: 0.08, phase: 0, len: H * 0.18, u: 1 },
    ],
    depth: 0, dir: UP,
  }))
  const sk = { limbs, tips: [], height: H, length: H }
  ROOTS.web(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

// ============================================================================
// PART A: 3D SPACE-COLONIZATION ENGINE (Runions et al. + Murray's Law)
// ============================================================================

/** Sample a deterministic 3D attractor cloud for one of 9 biological target silhouettes. */
function generateCloud(rng, shape, count, H, opts = {}) {
  const pts = []
  const sx = opts.spreadX ?? 0.44, sy = opts.spreadY ?? 0.52, sz = opts.spreadZ ?? sx
  const y0 = opts.cloudY0 ?? 0.34, y1 = opts.cloudY1 ?? 0.96
  const cy = (y0 + y1) * 0.5 * H, ry = (y1 - y0) * 0.5 * H
  const rx = sx * H, rz = sz * H

  for (let i = 0; i < count; i++) {
    let p
    if (shape === 'sphere') {
      const u = rng.range(-1, 1), a = rng.range(0, TAU), r = Math.cbrt(rng.range(0.12, 1))
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      p = [Math.cos(a) * s * r * rx, cy + u * r * ry, Math.sin(a) * s * r * rz]
    } else if (shape === 'dome') {
      const u = Math.pow(rng.range(0.02, 1), 0.72), a = rng.range(0, TAU), r = Math.pow(rng.range(0.25, 1), 0.45)
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      p = [Math.cos(a) * s * r * rx * 1.15, y0 * H + u * r * (y1 - y0) * H, Math.sin(a) * s * r * rz * 1.15]
    } else if (shape === 'fan') {
      // Wide vertical gorgonian / capillary fan plane with gentle S-cup curvature
      const t = rng.range(0, 1), a = rng.range(-1.25, 1.25), r = Math.sqrt(rng.range(0.08, 1))
      const x = Math.sin(a) * r * rx * 1.35
      const y = y0 * H + (Math.cos(a) * 0.72 + 0.28) * r * (y1 - y0) * H
      const z = (rng.range(-1, 1) * 0.08 + Math.sin(x / (rx + 1e-4) * 2.2) * 0.14) * rx
      p = [x, Math.max(H * 0.16, y), z * mix(0.6, 1.1, t)]
    } else if (shape === 'cylinder') {
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.08, 1)) * rx * 0.78
      const y = mix(y0 * H, y1 * H, rng.range(0, 1))
      const taper = mix(1.05, 0.48, clamp((y - y0 * H) / Math.max(1e-4, (y1 - y0) * H)))
      p = [Math.cos(a) * r * taper, y, Math.sin(a) * r * taper]
    } else if (shape === 'heart') {
      // Parametric 3D anatomical heart volume: twin upper atrial lobes tapering to lower ventricular apex
      const t = rng.range(0, TAU), v = Math.cbrt(rng.range(0.18, 1))
      const hx = 16 * Math.sin(t) ** 3
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      const zSpread = (1 - Math.abs(Math.sin(t)) * 0.35) * rng.range(-1, 1) * 9.5
      p = [hx / 18 * rx * v, cy + (hy + 2.5) / 17 * ry * v, zSpread / 18 * rz * v]
    } else if (shape === 'spiral') {
      const t = rng.range(0, 1), turns = opts.turns ?? 2.3
      const a = t * TAU * turns + rng.range(-0.35, 0.35)
      const rad = rx * mix(0.95, 0.26, t) * rng.range(0.68, 1.1)
      p = [Math.cos(a) * rad, mix(y0 * H, y1 * H, t) + rng.range(-0.04, 0.04) * H, Math.sin(a) * rad]
    } else if (shape === 'cage') {
      // Hollow cylindrical/ovoid cage shell for strangler figs & root lanterns
      const t = rng.range(0, 1), a = rng.range(0, TAU)
      const bulge = Math.sin(Math.PI * clamp(t * 0.92 + 0.04)) ** 0.55
      const rad = rx * mix(0.62, 1.05, bulge) * rng.range(0.84, 1.08)
      p = [Math.cos(a) * rad, mix(y0 * H, y1 * H, t), Math.sin(a) * rad]
    } else if (shape === 'coral') {
      // Multi-lobed antler / candelabra clusters radiating upward & outward
      const lobe = i % 5, la = lobe / 5 * TAU + 0.3
      const t = rng.range(0.15, 1), spread = rx * mix(0.28, 1.08, t)
      const cx = Math.cos(la) * spread * 0.65, cz = Math.sin(la) * spread * 0.65
      const j = rx * 0.42
      p = [cx + rng.range(-j, j), mix(y0 * H, y1 * H, t), cz + rng.range(-j, j)]
    } else { // 'umbrella'
      const a = rng.range(0, TAU), r = Math.sqrt(rng.range(0.04, 1)) * rx * 1.3
      const arch = (1 - (r / (rx * 1.3 + 1e-4)) ** 2) * ry * 0.6
      p = [Math.cos(a) * r, y0 * H + arch + rng.range(0, ry * 0.55), Math.sin(a) * r]
    }
    p[1] = Math.max(H * 0.1, p[1])
    pts.push(p)
  }
  return pts
}

/**
 * Run 3D Runions Space-Colonization + Murray's-Law pipe-model radius calculation.
 * Returns { nodes, chains, tips, bridges, roots, maxDist, height }.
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
  const swayScale = opts.swayScale ?? 0.36

  const attractors = generateCloud(rng, cloudShape, attractorCount, H, opts)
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

  // Seed rooted trunk(s) at y = 0 stepping up to the base of the attractor cloud.
  if (multiRoot > 1) {
    const baseR = (opts.rootRingR ?? (cloudShape === 'cage' ? 0.24 : 0.18)) * H
    const segs = Math.max(2, Math.round(trunkH / stepLen))
    for (let k = 0; k < multiRoot; k++) {
      const a = k / multiRoot * TAU + rng.range(-0.14, 0.14)
      const ox = Math.cos(a) * baseR, oz = Math.sin(a) * baseR
      rootOrigins.push([ox, 0, oz])
      let prev = addNode([ox, 0, oz], -1, UP)
      for (let s = 1; s <= segs; s++) {
        const t = s / segs
        const ang = a + (cloudShape === 'cage' ? t * 0.45 : 0)
        const rr = baseR * mix(1.0, cloudShape === 'cage' ? 1.15 : 0.72, t)
        const np = [Math.cos(ang) * rr + rng.range(-0.015, 0.015) * H, trunkH * t, Math.sin(ang) * rr + rng.range(-0.015, 0.015) * H]
        prev = addNode(np, prev.id, sub(np, prev.p))
      }
    }
  } else {
    rootOrigins.push([0, 0, 0])
    const segs = Math.max(3, Math.round(trunkH / stepLen))
    let prev = addNode([0, 0, 0], -1, UP)
    const leanX = rng.range(-0.04, 0.04) * H, leanZ = rng.range(-0.04, 0.04) * H
    for (let s = 1; s <= segs; s++) {
      const t = s / segs
      const np = [leanX * t + Math.sin(t * Math.PI) * rng.range(-0.02, 0.02) * H, trunkH * t, leanZ * t + Math.sin(t * Math.PI) * rng.range(-0.02, 0.02) * H]
      prev = addNode(np, prev.id, sub(np, prev.p))
    }
  }

  // Iterative Runions space-colonization loop.
  const inf2 = influence * influence, kill2 = killDist * killDist
  let alive = attractors.map(p => ({ p, dead: false }))

  for (let iter = 0; iter < maxSteps && nodes.length < maxNodes; iter++) {
    const sums = new Array(nodes.length)
    const counts = new Int32Array(nodes.length)
    let matched = 0

    // 1. Assign each surviving attractor to its nearest node within influence radius.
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

    // Fallback bridge if trunk hasn't quite reached the cloud yet.
    if (matched === 0) {
      let bestD2 = Infinity, bestA = null, bestN = -1
      for (let ai = 0; ai < alive.length; ai++) {
        if (alive[ai].dead) continue
        for (let ni = 0; ni < nodes.length; ni++) {
          const d2 = (alive[ai].p[0] - nodes[ni].p[0]) ** 2 + (alive[ai].p[1] - nodes[ni].p[1]) ** 2 + (alive[ai].p[2] - nodes[ni].p[2]) ** 2
          if (d2 < bestD2) { bestD2 = d2; bestA = alive[ai]; bestN = ni }
        }
      }
      if (!bestA || bestN < 0 || iter > 12) break
      const d = norm(sub(bestA.p, nodes[bestN].p))
      const np = mad(nodes[bestN].p, d, stepLen)
      np[1] = Math.max(H * 0.05, np[1])
      addNode(np, bestN, d)
      continue
    }

    // 2. Grow a child node along the normalized average direction for every pulled node.
    const curLen = nodes.length
    let added = 0
    for (let ni = 0; ni < curLen && nodes.length < maxNodes; ni++) {
      if (counts[ni] === 0) continue
      const n = nodes[ni]
      const raw = norm(sums[ni])
      const jitter = [rng.range(-wander, wander), rng.range(-wander * 0.6, wander * 0.8), rng.range(-wander, wander)]
      const dir = norm(add(raw, add(bias, jitter)))
      const np = mad(n.p, dir, stepLen)
      np[1] = Math.max(H * 0.04, np[1])
      // Prevent stacked duplicate children on the same node.
      let dup = false
      for (const cid of n.children) if (dist(nodes[cid].p, np) < stepLen * 0.36) { dup = true; break }
      if (dup) continue
      addNode(np, ni, dir)
      added++
    }
    if (added === 0) break

    // 3. Prune attractors reached by newly added nodes.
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

  // 4. Murray's Law pipe-model radii: r_parent^n = sum(r_child^n), bottom-up from tips to roots.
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
  // Smooth basal root flare near ground.
  for (const n of nodes) {
    if (n.distFromRoot < H * 0.16) {
      n.r *= 1 + 0.38 * (1 - n.distFromRoot / (H * 0.16))
    }
  }

  // Compute monotonic sway flex from ground distance so every joint is 100% locked.
  let maxDist = 0.01
  for (const n of nodes) if (n.distFromRoot > maxDist) maxDist = n.distFromRoot
  for (const n of nodes) {
    n.flex = clamp(n.distFromRoot / maxDist, 0, 1) * swayScale
    n.phase = 0
  }

  // 5. Decompose tree into maximal smooth branch chains (heaviest child continues chain, side forks start at exact parent.p!).
  const chains = []
  const visited = new Uint8Array(nodes.length)
  const buildChain = (startNode, parentNode) => {
    const chain = parentNode ? [parentNode, startNode] : [startNode]
    let cur = startNode
    visited[cur.id] = 1
    while (cur.children.length > 0) {
      // Pick thickest child to continue main chain.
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

  // 6. Optional anastomosis cross-bridges (for strangler cages, neural webs, capillary nets).
  const bridges = []
  if (opts.anastomosis) {
    const maxBridges = opts.maxBridges ?? 18
    const minD = stepLen * 1.15, maxD = stepLen * 2.45
    const used = new Set()
    for (let i = 2; i < nodes.length && bridges.length < maxBridges; i += 2) {
      const a = nodes[i]
      if (a.distFromRoot < H * 0.15) continue
      let best = -1, bestD = maxD
      for (let j = i + 2; j < nodes.length; j++) {
        const b = nodes[j]
        if (b.parent === a.id || a.parent === b.id || b.parent === a.parent) continue
        if (b.distFromRoot < H * 0.15) continue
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
  return { nodes, chains, tips, bridges, roots: rootOrigins, maxDist, height: H }
}

/** Paint and render a single tip organ locked cleanly onto a branch tip node. */
function drawTipOrgan(ctx, m, tip, kind, H, idx) {
  const { pal, lit } = ctx
  const tipS = clamp(ctx.g.tipSize ?? 1, 0.6, 1.5)
  const baseR = Math.max(H * 0.018, tip.r * 2.3) * tipS
  // Embed root pivot directly at tip.p with geometry overlapping slightly back along -tip.dir (zero floating!).
  const p0 = mad(tip.p, tip.dir, -tip.r * 0.35)
  m.at().bind(tip.flex, tip.phase)

  if (kind === 'synapse') {
    turned(m, p0, tip.dir, baseR, [[0, 0], [0.55, 0.25], [1.05, 0.85], [0.95, 1.45], [0.45, 1.75], [0, 1.85]], {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.82, 0.96, 0.28).ink(mixc(pal.discAt(0.4 + v * 0.5), pal.tip, v * 0.7)).glow(idx % 2 === 0 ? pal.glow2 : pal.glow, (0.55 + v * 0.45) * lit),
    })
  } else if (kind === 'polyp') {
    turned(m, p0, tip.dir, baseR * 1.15, [[0, 0], [0.42, 0.3], [0.95, 0.85], [1.1, 1.25], [0.75, 1.28], [0.35, 0.8], [0, 0.7]], {
      sides: ctx.sides(8),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.74, 0.88, 0.2).ink(mixc(pal.discAt(0.3 + v * 0.6), pal.tip, smooth(0.5, 1, v) * 0.5)).glow(pal.glow, (0.35 + smooth(0.45, 1, v) * 0.6) * lit),
    })
  } else if (kind === 'spore') {
    m.glass(true)
    turned(m, p0, tip.dir, baseR * 1.18, PROFILES.ball, {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.92, 0.94, 0.32).ink(pal.discAt(0.3 + v * 0.6)).glow(pal.glow, (0.4 + v * 0.5) * lit),
    })
    m.glass(false)
    turned(m, mad(tip.p, tip.dir, baseR * 0.42), tip.dir, baseR * 0.46, PROFILES.ball, {
      sides: 5,
      paint: () => m.root(tip.p, tip.dir, false).flex(0).skin(0.9, 0.95).ink(pal.tip).glow(pal.glow2, 0.92 * lit),
    })
  } else if (kind === 'suction') {
    turned(m, p0, tip.dir, baseR * 1.25, [[0, 0], [0.45, 0.3], [0.6, 0.85], [1.18, 1.25], [1.12, 1.48], [0.55, 1.2], [0, 1.05]], {
      sides: ctx.sides(8),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.75, 0.95, 0.25).ink(mixc(pal.stemAt(0.6), pal.tip, v * 0.7)).glow(pal.glow2, (0.3 + v * 0.65) * lit),
    })
  } else if (kind === 'coral') {
    turned(m, p0, tip.dir, baseR * 0.92, [[0, 0], [0.85, 0.35], [1.0, 0.95], [0.82, 1.55], [0, 1.85]], {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.58, 0.76, 0.16).ink(mixc(pal.discAt(0.5 + v * 0.45), pal.tip, v * 0.65)).glow(pal.glow, (0.35 + v * 0.55) * lit),
    })
  } else if (kind === 'lantern') {
    const hangP = mad(tip.p, UP, tip.r * 0.35)
    m.glass(true)
    turned(m, hangP, DOWN, baseR * 1.15, PROFILES.drop, {
      sides: ctx.sides(7),
      paint: v => m.root(tip.p, DOWN, false).flex(0).skin(0.9, 0.94, 0.28).ink(mixc(pal.discAt(0.4), pal.tip, v * 0.7)).glow(pal.glow2, (0.45 + v * 0.55) * lit),
    })
    m.glass(false)
  } else if (kind === 'alveoli') {
    m.glass(true)
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + idx * GOLDEN
      const pr = perp(tip.dir), pr2 = cross(tip.dir, pr)
      const off = add(mul(pr, Math.cos(a) * baseR * 0.42), mul(pr2, Math.sin(a) * baseR * 0.42))
      turned(m, add(p0, off), tip.dir, baseR * 0.76, PROFILES.ball, {
        sides: 6,
        paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.9, 0.92, 0.24).ink(pal.discAt(0.35 + v * 0.55)).glow(pal.glow2, (0.35 + v * 0.55) * lit),
      })
    }
    m.glass(false)
  } else if (kind === 'bud') {
    turned(m, p0, tip.dir, baseR * 0.95, [[0, 0], [0.75, 0.45], [0.85, 1.1], [0.42, 1.9], [0, 2.4]], {
      sides: ctx.sides(6),
      paint: v => m.root(tip.p, tip.dir, false).flex(0).skin(0.72, 0.85, 0.2).ink(mixc(pal.leafAt(0.55), pal.tip, v * 0.7)).glow(pal.glow, (0.28 + v * 0.65) * lit),
    })
  }
  m.at()
}

/**
 * Compile a declarative Space-Colonization spec into a complete AstrobotanyJS build(ctx, m) function.
 */
export function makeColonizeBuilder(spec) {
  return function buildColonizedFlora(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const H_eff = H * mix(0.68, 1.38, (sLen - 0.45) / 1.55)
    const girth = clamp(g.girth ?? 0.045, 0.02, 0.1) / 0.045
    const spread = clamp(g.spread ?? 0.55, 0.15, 1.0)
    const style = spec.style ?? 'vascular'
    const tipKind = spec.tipKind ?? 'synapse'
    const isGlass = style === 'glass'

    const attrBase = spec.attractors ?? 185
    const nodeBase = spec.maxNodes ?? 155
    const attractors = Math.max(65, Math.round(attrBase * mix(0.6, 1.0, ctx.fine)))
    const maxNodes = Math.max(55, Math.round(nodeBase * mix(0.55, 1.0, ctx.fine)))

    const col = spaceColonize(rng, {
      height: H_eff,
      cloudShape: spec.cloudShape ?? 'sphere',
      attractors,
      maxNodes,
      maxSteps: spec.maxSteps ?? 54,
      stepLen: spec.stepLen ?? 0.072,
      influence: spec.influence ?? 0.38,
      killDist: spec.killDist ?? 0.092,
      trunkH: spec.trunkH ?? 0.3,
      multiRoot: spec.multiRoot ?? 1,
      rootRingR: spec.rootRingR,
      spreadX: (spec.spreadX ?? 0.44) * mix(0.72, 1.25, spread),
      spreadY: spec.spreadY ?? 0.52,
      spreadZ: (spec.spreadZ ?? spec.spreadX ?? 0.44) * mix(0.72, 1.25, spread),
      cloudY0: spec.cloudY0 ?? 0.3,
      cloudY1: spec.cloudY1 ?? 0.96,
      murrayExp: spec.murrayExp ?? 2.55,
      tipRadius: (spec.tipRadius ?? 0.009) * girth,
      maxRadius: (spec.maxRadius ?? 0.068) * girth,
      bias: spec.bias ?? [0, 0.14, 0],
      wander: spec.wander ?? 0.14,
      anastomosis: !!spec.anastomosis,
      maxBridges: Math.round((spec.maxBridges ?? 16) * mix(0.55, 1, ctx.fine)),
      swayScale: spec.swayScale ?? 0.34,
      turns: spec.turns ?? 2.3,
    })

    // Grounded root webs anchored cleanly at each root origin!
    groundedRoots(ctx, m, H_eff, Math.max(H_eff * 0.08, col.nodes[0].r * 1.8), col.roots)

    const paintVessel = (nodePos, flexVal, tGlobal, r, p) => {
      let colRgb, gRgb = pal.glow, gAmt = 0.2, soft = 0.55, gloss = 0.78, pearl = 0.12
      if (style === 'myelin') {
        const beat = Math.pow(1 - Math.abs(Math.sin(tGlobal * Math.PI * 12)), 6)
        colRgb = mixc(pal.stemAt(0.28 + tGlobal * 0.5), pal.tip, beat * 0.78)
        gRgb = beat > 0.3 ? pal.glow2 : pal.glow
        gAmt = (0.18 + beat * 0.78) * lit
        soft = 0.72; gloss = 0.9; pearl = 0.22
      } else if (style === 'vascular') {
        const pulse = Math.sin(tGlobal * 24) ** 2
        colRgb = mixc(pal.stemAt(0.18 + tGlobal * 0.48), pal.discAt(0.4 + tGlobal * 0.5), 0.42 + pulse * 0.2)
        gRgb = pulse > 0.5 ? pal.glow2 : pal.glow
        gAmt = (0.16 + pulse * 0.42 + smooth(0.65, 1, tGlobal) * 0.3) * lit
        soft = 0.68; gloss = 0.92; pearl = 0.16
      } else if (style === 'mycelium') {
        colRgb = mixc(pal.rim, pal.discAt(0.25 + tGlobal * 0.55), 0.45)
        gAmt = (0.2 + smooth(0.45, 1, tGlobal) * 0.55) * lit
        soft = 0.8; gloss = 0.72; pearl = 0.18
      } else if (style === 'woody') {
        colRgb = mixc(pal.stemAt(0.15 + tGlobal * 0.55), pal.leafAt(0.4), smooth(0.7, 1, tGlobal) * 0.45)
        gAmt = smooth(0.7, 1, tGlobal) * 0.35 * lit
        soft = 0.28; gloss = 0.45; pearl = 0.05
      } else if (style === 'coral') {
        colRgb = mixc(pal.stemAt(0.35 + tGlobal * 0.4), pal.discAt(0.35 + tGlobal * 0.55), 0.6)
        gAmt = (0.18 + smooth(0.5, 1, tGlobal) * 0.55) * lit
        soft = 0.5; gloss = 0.68; pearl = 0.12
      } else if (style === 'bone') {
        colRgb = mixc(pal.rim, pal.stemAt(0.3), 0.25 * (1 - tGlobal))
        gRgb = pal.glow2
        gAmt = smooth(0.6, 1, tGlobal) * 0.42 * lit
        soft = 0.35; gloss = 0.78; pearl = 0.1
      } else { // 'glass'
        colRgb = mixc(pal.discAt(0.25 + tGlobal * 0.6), pal.tip, tGlobal * 0.35)
        gAmt = (0.28 + tGlobal * 0.55) * lit
        soft = 0.9; gloss = 0.95; pearl = 0.3
      }
      const marked = ctx.mark(colRgb, p, tGlobal)
      m.root(nodePos, UP, false).bind(flexVal, 0).flex(0).skin(soft, gloss, pearl).ink(marked, ctx.ground(p)).glow(gRgb, gAmt)
    }

    // Render every maximal branch chain as one smooth continuous tapered tube!
    if (isGlass) m.glass(true)
    for (let ci = 0; ci < col.chains.length; ci++) {
      const chain = col.chains[ci]
      if (chain.length < 2) continue
      const pts = chain.map(n => n.p)
      const last = chain.length - 1
      const isMain = chain[0].parent < 0
      const sides = ctx.sides(isMain ? 8 : chain[0].r > H_eff * 0.02 ? 6 : 5)

      m.at()
      if (isGlass) m.glass(true)
      tube(m, pts, {
        sides, keepRoot: true, cap: 'round',
        radius: t => {
          const f = clamp(t) * last, idx = Math.min(last - 1, Math.floor(f))
          const base = mix(chain[idx].r, chain[idx + 1].r, f - idx)
          if (style === 'myelin') return base * (0.76 + 0.34 * Math.abs(Math.sin(t * Math.PI * (isMain ? 6 : 4))) ** 0.55)
          if (style === 'vascular') return base * (1 + 0.09 * Math.sin(t * 22))
          if (style === 'coral') return base * (0.94 + 0.14 * Math.sin(t * 26) ** 2)
          if (style === 'bone') return base * (0.9 + 0.16 * Math.cos(t * Math.PI * 6) ** 2)
          return base
        },
        paint: (t, a, p) => {
          const f = clamp(t) * last, idx = Math.min(last - 1, Math.floor(f)), frac = f - idx
          const n0 = chain[idx], n1 = chain[idx + 1]
          const q = lerp(n0.p, n1.p, frac)
          const fl = mix(n0.flex, n1.flex, frac)
          const tGlob = clamp(mix(n0.distFromRoot, n1.distFromRoot, frac) / col.maxDist)
          paintVessel(q, fl, tGlob, mix(n0.r, n1.r, frac), p)
        },
      })
    }

    // Render anastomosis cross-bridges (locked at both endpoints to exact node flex!).
    for (let bi = 0; bi < col.bridges.length; bi++) {
      const [nA, nB] = col.bridges[bi]
      const mid = add(lerp(nA.p, nB.p, 0.5), [0, H_eff * 0.018, 0])
      const bPts = [nA.p, mid, nB.p]
      const rB = Math.min(nA.r, nB.r) * 0.62
      m.at()
      if (isGlass) m.glass(true)
      tube(m, bPts, {
        sides: ctx.sides(4), keepRoot: true, cap: 'none',
        radius: t => rB * (0.72 + 0.32 * Math.cos((t - 0.5) * Math.PI)),
        paint: (t, a, p) => {
          const q = t < 0.5 ? lerp(nA.p, mid, t * 2) : lerp(mid, nB.p, (t - 0.5) * 2)
          const fl = mix(nA.flex, nB.flex, t)
          const tGlob = clamp(mix(nA.distFromRoot, nB.distFromRoot, t) / col.maxDist)
          paintVessel(q, fl, tGlob, rB, p)
        },
      })
    }
    if (isGlass) m.glass(false)

    // Optional central core organ (soma ganglion, pulsing heart chamber, root-cage lantern orb).
    if (spec.coreOrgan) {
      // Find central junction node near trunk top (so it is 100% anchored to the vascular skeleton!).
      let host = col.nodes[Math.min(col.nodes.length - 1, 3)]
      for (const n of col.nodes) {
        if (n.children.length >= 2 && n.p[1] > H_eff * 0.22) { host = n; break }
      }
      const cR = H_eff * (spec.coreR ?? 0.1) * clamp(g.tipSize ?? 1, 0.7, 1.35)
      m.at().bind(host.flex, 0)
      const glassCore = spec.coreOrgan === 'lantern' || spec.coreOrgan === 'node' || spec.coreOrgan === 'soma'
      const isHeart = spec.coreOrgan === 'heart'
      surface(m, ctx.k(12, 8), ctx.k(8, 6), (u, v) => {
        const a = u * TAU, b = v * Math.PI, sb = Math.sin(b), cb = -Math.cos(b)
        const lobe = isHeart ? (1 + 0.16 * Math.sin(a * 2) * sb) : 1
        return [host.p[0] + Math.cos(a) * sb * cR * lobe, host.p[1] + cb * cR * (isHeart ? 1.15 : 1.0), host.p[2] + Math.sin(a) * sb * cR * lobe]
      }, {
        loop: true, glass: glassCore,
        paint: (u, v, p) => m.root(p, UP, false).bind(host.flex, 0).flex(0).skin(glassCore ? 0.9 : 0.72, 0.94, 0.28).ink(mixc(pal.discAt(0.3 + v * 0.55), pal.tip, v * 0.45)).glow(pal.glow2, (0.45 + v * 0.55) * lit),
      })
    }

    // Tip organs anchored cleanly on terminal tips (capped for lean triangle count at low detail).
    if (tipKind !== 'none') {
      const maxTips = Math.max(8, Math.round(col.tips.length * mix(0.65, 1.0, ctx.fine)))
      const stride = Math.max(1, Math.floor(col.tips.length / maxTips))
      for (let i = 0; i < col.tips.length; i += stride) {
        drawTipOrgan(ctx, m, col.tips[i], tipKind, H_eff, i)
      }
    }
    m.at()
  }
}

// ============================================================================
// PART B: 3D DIFFERENTIAL-GROWTH ENGINE (Sheets, Rosettes, Corals & Organs)
// ============================================================================

/**
 * Iterative 3D Differential-Growth on a closed or open contour loop.
 * Runs midpoint edge subdivision + neighbor spring smoothing + short-range node repulsion
 * + outward radial pressure + bounded buckling + 3D noise undulation.
 * Returns { pts, closed, history } where history captures growth snapshots.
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

  // Initial seed contour in XZ plane with subtle vertical undulation.
  let pts = []
  for (let i = 0; i < n0; i++) {
    const t = closed ? i / n0 : i / (n0 - 1)
    const a = (closed ? t * TAU : (t - 0.5) * span)
    const rr = r0 * (1 + rng.range(-0.08, 0.08))
    pts.push([Math.cos(a) * rr, rng.range(-0.02, 0.02) * r0, Math.sin(a) * rr])
  }

  const history = []
  const snapEvery = snapSteps > 1 ? Math.max(1, Math.floor(iters / (snapSteps - 1))) : 0
  const repelR2 = repelR * repelR

  const cloneLoop = arr => arr.map(p => [p[0], p[1], p[2]])
  if (snapSteps > 0) history.push(cloneLoop(pts))

  for (let it = 0; it < iters; it++) {
    // 1. Midpoint subdivision where edges exceed threshold.
    const next = []
    const last = closed ? pts.length : pts.length - 1
    for (let i = 0; i < last; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]
      next.push(a)
      if (next.length < maxPts && dist(a, b) > maxEdge) {
        const mid = lerp(a, b, 0.5)
        // Small deterministic perpendicular nudge to seed organic buckling!
        const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1
        const j = rng.range(-1, 1) * maxEdge * 0.14
        mid[0] += (-dz / l) * j
        mid[1] += rng.range(-1, 1) * zWave * 0.06
        mid[2] += (dx / l) * j
        next.push(mid)
      }
    }
    if (!closed) next.push(pts[pts.length - 1])
    pts = next

    // 2. Compute spring tension, short-range node repulsion, outward growth & vertical buckling.
    const N = pts.length
    const disp = new Array(N)
    for (let i = 0; i < N; i++) disp[i] = [0, 0, 0]

    for (let i = 0; i < N; i++) {
      const p = pts[i]
      // Keep endpoints anchored on open curves (e.g. ear-fungus attachment margins).
      if (!closed && (i === 0 || i === N - 1)) continue

      const prev = pts[(i - 1 + N) % N], nxt = pts[(i + 1) % N]
      // Neighbor spring smoothing
      disp[i][0] += ((prev[0] + nxt[0]) * 0.5 - p[0]) * kSpring
      disp[i][1] += ((prev[1] + nxt[1]) * 0.5 - p[1]) * kSpring
      disp[i][2] += ((prev[2] + nxt[2]) * 0.5 - p[2]) * kSpring

      // Outward radial growth + soft boundary containment (forces labyrinthine folds!)
      const rad = Math.hypot(p[0], p[2]) || 1e-4
      const push = rad < maxR ? kGrow : -kGrow * 2.4 * ((rad - maxR) / Math.max(0.05, maxR))
      disp[i][0] += (p[0] / rad) * push
      disp[i][2] += (p[2] / rad) * push

      // 3D noise buckling along vertical axis
      const nv = noise(p[0] * 4.5 + seedOff, it * 0.12, p[2] * 4.5 + seedOff)
      disp[i][1] += (nv * zWave - p[1] * 0.25) * 0.12

      // Short-range pairwise repulsion against non-adjacent vertices
      for (let j = i + 2; j < N; j++) {
        if (closed && i === 0 && j === N - 1) continue
        const q = pts[j]
        const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2]
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 < repelR2 && d2 > 1e-8) {
          const d = Math.sqrt(d2)
          const f = (1 - d / repelR) ** 2 * kRepel / d
          disp[i][0] += dx * f; disp[i][1] += dy * f * 0.45; disp[i][2] += dz * f
          if (closed || (j > 0 && j < N - 1)) {
            disp[j][0] -= dx * f; disp[j][1] -= dy * f * 0.45; disp[j][2] -= dz * f
          }
        }
      }
    }

    // 3. Apply clamped displacement step.
    const maxStep = maxEdge * 0.35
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

  // Final light Laplacian relaxation so lofted surface normals are silky smooth.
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

/**
 * Generate concentric differential-growth rosette rings from grounded center out to buckled rim.
 * Returns { rings: Point[][], nu, nv } where every ring has exact length `nu`.
 */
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
    r0: outerR * 0.42,
    iters: opts.iters ?? 26,
    maxPts: Math.max(nu, 72),
    maxEdge: outerR * 0.18,
    repelR: outerR * 0.32,
    kRepel: outerR * 0.11,
    kSpring: 0.28,
    kGrow: outerR * 0.04,
    maxR: outerR,
    zWave: waveAmp,
    snapshots: nv + 1,
  })

  // Normalize final outer contour and blend smoothly from circular inner collar (v=0) to buckled rim (v=1).
  const rim = resampleCurve(evolved.pts, nu, true)
  const rings = []
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    const ring = []
    for (let i = 0; i < nu; i++) {
      const a = i / nu * TAU
      const baseP = [Math.cos(a) * innerR, 0, Math.sin(a) * innerR]
      const rimP = rim[i]
      // Nonlinear radial progression creates crisp ruffled margin buckling!
      const radialBlend = Math.pow(v, 0.85)
      const buckleBlend = Math.pow(v, 1.35)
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

/**
 * Compile a declarative Differential-Growth spec into a complete AstrobotanyJS build(ctx, m) function.
 * Supports 6 sculptural morphologies: 'mound' | 'rosette' | 'ear' | 'curtain' | 'mat' | 'vine'.
 */
export function makeDiffGrowthBuilder(spec) {
  return function buildDiffGrowthFlora(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0)
    const H_eff = H * mix(0.72, 1.32, (sLen - 0.45) / 1.55)
    const form = spec.form ?? 'rosette'
    const swayScale = spec.swayScale ?? 0.22
    const isGlass = !!spec.glass
    const wet = !!spec.wet
    const softBase = isGlass ? 0.88 : wet ? 0.72 : 0.56
    const glossBase = isGlass ? 0.94 : wet ? 0.96 : 0.7
    const pearlBase = isGlass ? 0.28 : wet ? 0.2 : 0.1

    const bindAtY = y => clamp(y / Math.max(0.05, H_eff), 0, 1) * swayScale

    // Helper: grounded holdfast cushion at y = 0.
    const drawHoldfast = (r, h, stalked = false) => {
      m.at()
      if (stalked) {
        const pts = []
        for (let i = 0; i <= 14; i++) pts.push([0, h * (i / 14), 0])
        tube(m, pts, {
          sides: ctx.sides(12), keepRoot: true, cap: 'round',
          radius: t => r * mix(1.15, 0.72, t) * (1 + 0.08 * Math.sin(t * 16)),
          paint: (t, a, p) => {
            const q = [0, h * t, 0]
            m.root(q, UP, false).bind(bindAtY(q[1]), 0).flex(0).skin(0.45, 0.72, 0.08).ink(ctx.mark(pal.stemAt(0.18 + t * 0.42), p, t), ctx.ground(p)).glow(pal.glow, t * 0.18 * lit)
          },
        })
      } else {
        turned(m, [0, 0, 0], UP, r, [[0, 0], [1.02, 0.14], [0.95, 0.48], [0.68, 0.78], [0, 0.92]], {
          sides: ctx.sides(12),
          paint: v => {
            const q = [0, v * r * 0.92, 0]
            m.root(q, UP, false).bind(bindAtY(q[1]), 0).flex(0).skin(0.48, 0.68, 0.08).ink(pal.stemAt(0.16 + v * 0.35), 0.58 + 0.42 * v).glow(pal.glow, v * 0.15 * lit)
          },
        })
      }
      groundedRoots(ctx, m, H_eff, Math.max(H_eff * 0.09, r * 0.85))
    }

    // ------------------------------------------------------------------------
    // 1. 'mound': Brain Coral, Cortex Mound, Cranium Cap (dome + extruded differential-growth gyri/sulci!)
    // ------------------------------------------------------------------------
    if (form === 'mound') {
      const stalked = !!spec.stalked
      const domeY0 = stalked ? H_eff * 0.36 : 0
      const domeH = (spec.domeH ?? 0.75) * (stalked ? H_eff * 0.62 : H_eff)
      const domeR = H_eff * (spec.domeR ?? 0.56)
      if (stalked) drawHoldfast(H_eff * 0.14, domeY0 + domeH * 0.25, true)
      else groundedRoots(ctx, m, H_eff, domeR * 0.55)

      // Solid grounded core dome (sulcus valleys glow softly between brain folds!).
      // When stalked (craniumcap), close the underside into the stalk centerline at domeY0 so stalk & cap fuse seamlessly!
      const nuD = ctx.k(24, 14), nvD = ctx.k(14, 9)
      m.at()
      surface(m, nuD, nvD, (u, v) => {
        const a = u * TAU
        if (stalked && v < 0.22) {
          const s = v / 0.22
          const rr = mix(H_eff * 0.1, domeR, s) * (0.94 + 0.06 * Math.sin(a * 5))
          const yy = domeY0 + Math.sin(s * Math.PI * 0.5) * domeH * 0.06
          return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
        }
        const tv = stalked ? (v - 0.22) / 0.78 : v
        const lat = mix(0, Math.PI * 0.5, tv)
        const rr = domeR * Math.cos(lat) * (0.94 + 0.06 * Math.sin(a * 5))
        const yy = domeY0 + (stalked ? domeH * 0.06 : 0) + Math.sin(lat) * domeH * (stalked ? 0.86 : 0.92)
        return [Math.cos(a) * rr, yy, Math.sin(a) * rr]
      }, {
        loop: true,
        paint: (u, v, p) => {
          const fl = bindAtY(p[1])
          const col = ctx.mark(mixc(pal.throat, pal.stemAt(0.3 + v * 0.4), 0.55), p, v)
          m.root([0, p[1], 0], UP, false).bind(fl, 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(pal.glow2, (spec.glowCrevice ? 0.52 : 0.22) * lit)
        },
      })

      // Run 2..3 concentric differential-growth meander loops and project them onto the dome surface
      // as plump rounded brain-fold gyri ridges embedded directly into the dome!
      const bands = spec.folds === 'dense' ? 3 : 2
      for (let b = 0; b < bands; b++) {
        const maxR = domeR * mix(0.92, 0.48, b / Math.max(1, bands - 1))
        const ptsCount = ctx.k(spec.folds === 'dense' ? 84 : 66, 36)
        const loop = diffGrowRibbon(rng, {
          closed: true,
          n0: 14,
          r0: maxR * 0.52,
          iters: 28,
          maxPts: Math.max(ptsCount, 72),
          maxEdge: maxR * 0.16,
          repelR: maxR * 0.3,
          kRepel: maxR * 0.11,
          kSpring: 0.25,
          kGrow: maxR * 0.042,
          maxR: maxR * 1.0,
          zWave: maxR * 0.18,
        })
        const res = resampleCurve(loop.pts, ptsCount, true)
        // Project every point directly ONTO the core dome shell so every ridge embeds cleanly into the dome!
        const proj = res.map(q => {
          const rx = Math.hypot(q[0], q[2])
          const frac = clamp(rx / (domeR * 0.96), 0.06, 0.95)
          const sinLat = Math.sqrt(Math.max(0.02, 1 - frac * frac))
          const yy = domeY0 + (stalked ? domeH * 0.06 : 0) + sinLat * domeH * (stalked ? 0.85 : 0.91)
          const scale = Math.min(1, (domeR * 0.94) / Math.max(1e-4, rx))
          return [q[0] * scale, yy, q[2] * scale]
        })
        proj.push([...proj[0]])

        const ridgeR = H_eff * (spec.folds === 'deep' ? 0.068 : 0.056) * mix(1.0, 0.82, b / bands)
        m.at()
        tube(m, proj, {
          sides: ctx.sides(7), keepRoot: true, cap: 'none',
          radius: t => ridgeR * (0.9 + 0.18 * Math.sin(t * TAU * 7 + b)),
          paint: (t, a, p) => {
            const idx = Math.min(proj.length - 1, Math.round(t * (proj.length - 1)))
            const q = proj[idx]
            const crest = smooth(0.15, 0.95, Math.sin(a) * 0.5 + 0.5)
            const col = ctx.mark(mixc(pal.discAt(0.25 + b * 0.25 + crest * 0.35), pal.rim, crest * 0.45), p, t)
            // Share the exact same axial root [0, p[1], 0] as the core dome so dome & gyri breathe in 100% lockstep!
            m.root([0, p[1], 0], UP, false).bind(bindAtY(q[1]), 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(crest > 0.55 ? pal.glow : pal.glow2, (0.2 + crest * 0.45) * lit)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 2. 'rosette': Lichen Rosette, Lettuce Coral, Frill Lichen, Placenta Flora
    // ------------------------------------------------------------------------
    if (form === 'rosette') {
      const tiers = clamp(spec.tiers ?? 4, 2, 5)
      const flat = spec.flat ?? 0.62
      const holdR = H_eff * 0.18
      drawHoldfast(holdR, H_eff * 0.22, false)

      for (let ti = 0; ti < tiers; ti++) {
        const frac = tiers === 1 ? 0.5 : ti / (tiers - 1)
        const outerR = H_eff * mix(0.62, 0.24, frac) * (spec.lobes ?? 1)
        const tierH = H_eff * mix(0.28, 0.86, frac) * mix(1.15, 0.55, flat)
        const yOff = H_eff * mix(0.008, 0.025, frac)
        const nu = ctx.k(54, 28), nv = ctx.k(7, 4)

        const ros = diffGrowRosette(rng, {
          nu, nv,
          innerR: holdR * mix(0.65, 0.28, frac),
          outerR,
          height: tierH,
          cup: mix(0.32, 0.78, frac),
          waveAmp: H_eff * mix(0.08, 0.14, 1 - flat * 0.5),
          iters: 24,
        })

        m.at()
        surface(m, nu, nv, (u, v) => {
          const i = Math.min(nu - 1, Math.round(u * nu) % nu)
          const j = Math.min(nv, Math.round(v * nv))
          const p = ros.rings[j][i]
          return [p[0], j === 0 ? yOff : p[1] + yOff, p[2]]
        }, {
          loop: true, thin: true, glass: isGlass,
          paint: (u, v, p) => {
            const edge = smooth(0.68, 1, v)
            const vein = spec.veined ? Math.abs(Math.sin(u * TAU * 11 + v * 5)) ** 6 : 0
            const baseCol = mixc(pal.discAt(clamp(0.18 + frac * 0.28 + v * 0.52)), spec.glowRim ? pal.tip : pal.rim, edge * 0.72 + vein * 0.45)
            const col = ctx.mark(baseCol, p, v)
            const gAmt = (0.14 + edge * (spec.glowRim ? 0.82 : 0.56) + vein * 0.55) * lit
            // Anchor v=0 at ground inside holdfast so base is 100% grounded & locked with zero tear!
            m.root([0, yOff, 0], UP, false).bind(bindAtY(yOff) + v * swayScale * 0.65, 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(edge > 0.5 ? pal.glow2 : pal.glow, gAmt)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 3. 'ear': Ear Fungus, Gill Fan (tiered differential-growth bracket fans on a grounded stipe!)
    // ------------------------------------------------------------------------
    if (form === 'ear') {
      const lobes = Math.max(3, Math.round((spec.lobes ?? 5) * mix(0.65, 1, ctx.fine)))
      const stalkH = H_eff * 0.78
      drawHoldfast(H_eff * 0.12, stalkH, true)

      for (let li = 0; li < lobes; li++) {
        const t = mix(0.24, 0.94, lobes === 1 ? 0.5 : li / (lobes - 1))
        const a = li * GOLDEN + rng.range(-0.2, 0.2)
        const attach = [0, stalkH * t, 0]
        const attachBind = bindAtY(attach[1])
        const lobeR = H_eff * mix(0.46, 0.22, t)
        const nu = ctx.k(26, 14), nv = ctx.k(7, 4)

        // Open C-shaped differential-growth margin for organic ruffled ear/bracket rim!
        const margin = diffGrowRibbon(rng, {
          closed: false,
          n0: 12,
          r0: lobeR * 0.55,
          span: Math.PI * 1.28,
          iters: 24,
          maxPts: Math.max(nu + 6, 40),
          maxEdge: lobeR * 0.18,
          repelR: lobeR * 0.34,
          kRepel: lobeR * 0.1,
          kSpring: 0.28,
          kGrow: lobeR * 0.045,
          maxR: lobeR * 1.05,
          zWave: lobeR * 0.26,
        })
        const rim = resampleCurve(margin.pts, nu + 1, false)
        const ca = Math.cos(a), sa = Math.sin(a)

        const stipeR = H_eff * 0.12 * mix(1.15, 0.72, t) * (1 + 0.08 * Math.sin(t * 16))
        m.at()
        surface(m, nu, nv, (u, v) => {
          const idx = Math.min(nu, Math.round(u * nu))
          const rp = rim[idx]
          // Anchor v=0 directly along the stipe's outer wall across the lobe width so every ear fuses cleanly!
          const lx = mix(stipeR * 0.82, Math.max(stipeR + 0.04 * lobeR, rp[0] + lobeR * 0.55), Math.pow(v, 0.85))
          const lz = mix((u - 0.5) * stipeR * 0.7, rp[2], Math.pow(v, 0.88))
          const cupY = (spec.cup ?? 0.6) * lobeR * 0.45 * Math.pow(v, 1.35)
          const gillRib = spec.gills ? Math.sin(u * TAU * 16) * lobeR * 0.025 * smooth(0.15, 0.9, v) : 0
          const ly = rp[1] * Math.pow(v, 1.2) + cupY + gillRib
          // Rotate local (lx, ly, lz) around Y by lobe angle `a` and anchor at `attach`
          return [attach[0] + lx * ca - lz * sa, Math.max(H_eff * 0.04, attach[1] + ly), attach[2] + lx * sa + lz * ca]
        }, {
          thin: true, glass: isGlass,
          paint: (u, v, p) => {
            const edge = smooth(0.7, 1, v)
            const gillGlow = spec.gills ? Math.abs(Math.sin(u * TAU * 16)) ** 4 * 0.45 : 0
            const baseCol = mixc(pal.discAt(0.2 + v * 0.65), pal.rim, edge * 0.65)
            const col = ctx.mark(baseCol, p, v)
            // v=0 matches attachBind EXACTLY with flex(0) -> ZERO tear at the stipe junction!
            m.root(attach, UP, false).bind(attachBind, 0).flex(H_eff * 0.045, v, li * 0.17).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(edge > 0.5 ? pal.glow2 : pal.glow, (0.16 + edge * 0.58 + gillGlow) * lit)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 4. 'curtain': Ruffle Kelp, Membrane Veil, Ribbon Gill (tall undulating differential-growth curtains!)
    // ------------------------------------------------------------------------
    if (form === 'curtain') {
      const ribbons = Math.max(3, Math.round((spec.ribbons ?? 5) * mix(0.65, 1, ctx.fine)))
      const holdR = H_eff * 0.16
      drawHoldfast(holdR, H_eff * 0.14, false)

      for (let ri = 0; ri < ribbons; ri++) {
        const a = ri / ribbons * TAU + rng.range(-0.22, 0.22)
        const L = H_eff * (ri === 0 ? 1.0 : rng.range(0.68, 0.96))
        const W = H_eff * (spec.ribbonW ?? 0.28) * rng.range(0.82, 1.18)
        const ruf = spec.ruffle ?? 1.0
        const nu = ctx.k(10, 6), nv = ctx.k(24, 14)

        // Generate vertical differential-growth spine/margin wave for each ribbon!
        const wave = diffGrowRibbon(rng, {
          closed: false,
          n0: 10,
          r0: L * 0.35,
          span: Math.PI * 0.9,
          iters: 22,
          maxPts: 42,
          maxEdge: L * 0.11,
          repelR: L * 0.22,
          kRepel: L * 0.06,
          kSpring: 0.28,
          kGrow: L * 0.025,
          maxR: L * 0.55,
          zWave: W * 0.55 * ruf,
        })
        const edgeCurve = resampleCurve(wave.pts, nv + 1, false)
        const baseOff = [Math.cos(a) * holdR * 0.42, H_eff * 0.015, Math.sin(a) * holdR * 0.42]
        const ca = Math.cos(a), sa = Math.sin(a)

        m.at()
        surface(m, nu, nv, (u, v) => {
          const s = (u - 0.5) * 2
          const j = Math.min(nv, Math.round(v * nv))
          const ec = edgeCurve[j]
          const env = Math.sin(Math.PI * clamp(v * 0.94 + 0.04)) ** 0.52
          // Differential-growth ruffle amplifies cleanly toward outer edges (|s| -> 1) and upward (v -> 1)!
          const edgeAmp = Math.abs(s) ** 1.35 * smooth(0.05, 0.45, v) * ruf
          const ruffleWave = (Math.sin(v * 22 + s * 4.5 + ri * 1.7) * 0.55 + Math.cos(v * 35 - s * 3) * 0.25) * W * 0.36 * edgeAmp
          const driftOut = (v * H_eff * 0.24 + ec[1] * 0.35 * smooth(0.08, 0.6, v))
          const lx = driftOut + ruffleWave
          const lz = s * W * 0.5 * env + Math.sin(v * 11 + ri) * W * 0.14 * v
          const ly = v * L
          return [baseOff[0] + lx * ca - lz * sa, baseOff[1] + ly, baseOff[2] + lx * sa + lz * ca]
        }, {
          thin: true, glass: isGlass,
          paint: (u, v, p) => {
            const edge = Math.abs(u - 0.5) * 2
            const vein = spec.veined ? Math.abs(Math.sin(u * TAU * 5 + v * 12)) ** 6 : 0
            const gill = spec.gills ? Math.abs(Math.sin(v * 34)) ** 4 * 0.45 : 0
            const baseCol = mixc(pal.discAt(0.18 + v * 0.62), pal.tip, edge * 0.55 + smooth(0.7, 1, v) * 0.35)
            const col = ctx.mark(baseCol, p, v)
            // v=0 is anchored at ground inside holdfast with bind=0, flex=0 -> 0% tear!
            m.root(baseOff, UP, false).bind(v * swayScale * 1.35, 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(edge > 0.65 ? pal.glow2 : pal.glow, (0.18 + edge * 0.52 + vein * 0.5 + gill) * lit)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 5. 'mat': Fold Sponge, Villus Mat (grounded undulating labyrinth walls & villi carpet!)
    // ------------------------------------------------------------------------
    if (form === 'mat') {
      const matR = H_eff * 0.56
      const wallH = H_eff * (spec.tall ?? 0.72)
      groundedRoots(ctx, m, H_eff, matR * 0.55)

      // Unified grounded basal cushion at y = 0.
      m.at()
      turned(m, [0, 0, 0], UP, matR * 0.88, [[0, 0], [1.0, 0.08], [0.92, 0.22], [0.55, 0.28], [0, 0.3]], {
        sides: ctx.sides(14),
        paint: v => m.root([0, 0, 0], UP, false).bind(v * 0.04, 0).flex(0).skin(softBase, glossBase, pearlBase).ink(pal.stemAt(0.15 + v * 0.3), 0.55 + 0.45 * v).glow(pal.glow, v * 0.14 * lit),
      })

      // Two nested extruded differential-growth labyrinth walls rising out of the basal mat!
      const rings = 2
      for (let ri = 0; ri < rings; ri++) {
        const maxR = matR * mix(0.95, 0.52, ri)
        const nu = ctx.k(ri === 0 ? 74 : 46, 34), nv = ctx.k(8, 5)
        const loop = diffGrowRibbon(rng, {
          closed: true,
          n0: 14,
          r0: maxR * 0.46,
          iters: 28,
          maxPts: Math.max(nu, 72),
          maxEdge: maxR * 0.16,
          repelR: maxR * 0.3,
          kRepel: maxR * 0.11,
          kSpring: 0.26,
          kGrow: maxR * 0.045,
          maxR,
          zWave: wallH * 0.25,
        })
        const curvePts = resampleCurve(loop.pts, nu, true)

        m.at()
        surface(m, nu, nv, (u, v) => {
          const i = Math.min(nu - 1, Math.round(u * nu) % nu)
          const c = curvePts[i]
          const flare = mix(0.84, 1.06, Math.sin(v * Math.PI * 0.65))
          const crestWave = 1 + 0.22 * Math.sin(u * TAU * (spec.porous ? 9 : 14) + ri) * v
          const h = wallH * mix(1.0, 0.72, ri) * v * crestWave
          const yBase = H_eff * 0.01
          return [c[0] * flare, yBase + h + Math.max(0, c[1]) * v * 0.4, c[2] * flare]
        }, {
          loop: true, thin: true, glass: isGlass,
          paint: (u, v, p) => {
            const pore = spec.porous ? smooth(0.55, 0.95, Math.abs(Math.sin(u * TAU * 18) * Math.sin(v * 14))) : 0
            const rim = smooth(0.7, 1, v)
            const baseCol = mixc(pal.discAt(0.18 + v * 0.62), pal.tip, rim * 0.65 + pore * 0.35)
            const col = ctx.mark(baseCol, p, v)
            // Share radial origin [0, 0, 0] with the basal cushion so mat & labyrinth walls breathe as one body!
            m.root([0, 0, 0], UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(rim > 0.5 ? pal.glow2 : pal.glow, (0.16 + rim * 0.62 + pore * 0.42) * lit)
          },
        })
      }
      m.at()
      return
    }

    // ------------------------------------------------------------------------
    // 6. 'vine': Intestine Vine (convoluted 3D visceral differential-growth coil + ruffled mesentery!)
    // ------------------------------------------------------------------------
    const coreH = H_eff * 0.9
    drawHoldfast(H_eff * 0.08, coreH, true)

    // Evolve a 3D convoluted visceral curve confined inside a vertical cylinder around the core stalk!
    const samples = ctx.k(72, 40)
    const rawLoop = diffGrowRibbon(rng, {
      closed: false,
      n0: 14,
      r0: H_eff * 0.22,
      span: TAU * 1.4,
      iters: 26,
      maxPts: Math.max(samples, 64),
      maxEdge: H_eff * 0.075,
      repelR: H_eff * 0.15,
      kRepel: H_eff * 0.048,
      kSpring: 0.24,
      kGrow: H_eff * 0.02,
      maxR: H_eff * 0.34,
      zWave: H_eff * 0.14,
    })
    const res = resampleCurve(rawLoop.pts, samples, false)
    const coilPts = res.map((p, i) => {
      const t = i / (samples - 1)
      const rad = Math.hypot(p[0], p[2]) || 1e-4
      const clampedR = Math.min(rad, H_eff * 0.34) * smooth(0, 0.1, t) * (1 - 0.35 * smooth(0.82, 1, t))
      const ang = Math.atan2(p[2], p[0]) + t * TAU * 1.8
      const y = clamp(t * coreH + p[1] * 0.45 * Math.sin(t * Math.PI), H_eff * 0.02, H_eff * 0.98)
      return [Math.cos(ang) * clampedR, y, Math.sin(ang) * clampedR]
    })
    // Weld first point right into ground base at [0, 0, 0]!
    coilPts[0] = [0, 0, 0]

    const tubeR = H_eff * 0.048
    m.at()
    tube(m, coilPts, {
      sides: ctx.sides(8), keepRoot: true, cap: 'round',
      radius: t => tubeR * mix(1.08, 0.52, t) * (1 + 0.14 * Math.sin(t * 42)),
      paint: (t, a, p) => {
        const idx = Math.min(coilPts.length - 1, Math.round(t * (coilPts.length - 1)))
        const q = coilPts[idx]
        const haustra = Math.sin(t * 42) * 0.5 + 0.5
        const col = ctx.mark(mixc(pal.discAt(0.28 + t * 0.5), pal.rim, haustra * 0.35), p, t)
        m.root(q, UP, false).bind(bindAtY(q[1]), 0).flex(0).skin(softBase, glossBase, pearlBase).ink(col, ctx.ground(p)).glow(pal.glow, (0.18 + haustra * 0.42) * lit)
      },
    })

    // Translucent ruffled vascular mesentery sheet connecting the convoluted intestine straight to the central axis!
    if (spec.mesentery !== false) {
      const nvM = samples - 1
      m.at()
      surface(m, 4, nvM, (u, v) => {
        const idx = Math.min(nvM, Math.round(v * nvM))
        const outer = coilPts[idx]
        const inner = [0, Math.min(coreH, outer[1]), 0]
        const mid = lerp(inner, outer, u)
        // Delicate lateral ruffle in middle of mesentery veil
        mid[1] += Math.sin(v * 26) * H_eff * 0.015 * Math.sin(u * Math.PI)
        return mid
      }, {
        thin: true, glass: true,
        paint: (u, v, p) => {
          const vein = Math.abs(Math.sin(v * 34 + u * 4)) ** 6
          const col = mixc(pal.throat, pal.discAt(0.4 + u * 0.4), u)
          m.root([0, p[1], 0], UP, false).bind(bindAtY(p[1]), 0).flex(0).skin(0.9, 0.94, 0.25).ink(col, ctx.ground(p)).glow(pal.glow2, (0.14 + vein * 0.65) * lit)
        },
      })
    }
    m.at()
  }
}
