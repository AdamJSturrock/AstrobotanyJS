// Phyllotaxis angle: one gene (degrees, default 137.5 golden angle) controlling how far round each branch, cover organ,
// sub-organ, growth leader or root sits from the last. 137.5 golden, 90 crossed pairs, 180 alternate flat rows, odd values
// for alien spirals. Wraps FORMS, COVERS, ORGANS, GROWTHS and ROOTS lazily so all 330 families honour it; 137.5 is a no-op.
import { GENES } from '../families/registry.js'
import { FORMS } from '../core/skeleton.js'
import { COVERS } from './covers.js'
import { ORGANS } from './organs.js'
import { GROWTHS } from './growths.js'
import { ROOTS } from './roots.js'
import { add, clamp, cross, dist, dot, GOLDEN, len, mad, mix, mul, norm, perp, rotate, sub, TAU } from '../core/math.js'
import { frames } from '../core/shapes.js'

export const DEFAULT_PHYLLO = 137.5
const UP = [0, 1, 0]

Object.assign(GENES, {
  phyllo: [0, 360, DEFAULT_PHYLLO, 'Phyllotaxis angle', 'skin'],
})

/** Divergence angle in radians from a gene map. */
export const phylloRad = g => ((g?.phyllo ?? DEFAULT_PHYLLO) * Math.PI) / 180
/** True only when a genome asks for an angle other than the default 137.5° golden angle. */
export const isCustomPhyllo = g => g?.phyllo != null && Math.abs(g.phyllo - DEFAULT_PHYLLO) >= 0.05
/** Generalized spiral placement on a disc or dome for any divergence angle (radians). */
export const phylloSpiral = (n, fn, start = 0, step = GOLDEN) => { for (let i = 0; i < n; i++) fn(i, Math.sqrt((i + 0.5) / n), start + i * step) }

const wrapPi = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI }
const rotAround = (p, o, ax, a) => add(o, rotate(sub(p, o), ax, a))

/** Closest point on limb polyline to point p: { seg, u, t, p, axis, r, d }. */
function closestOnLimb(limb, p) {
  const ns = limb.nodes, n = ns.length
  let best = 1e9, out = null
  for (let i = 0; i < n - 1; i++) {
    const a = ns[i], b = ns[i + 1], ab = sub(b.p, a.p), l2 = dot(ab, ab)
    const u = l2 > 1e-12 ? clamp(dot(sub(p, a.p), ab) / l2) : 0
    const q = mad(a.p, ab, u), d = dist(p, q)
    if (d < best) {
      best = d
      out = { seg: i, u, t: (i + u) / Math.max(1, n - 1), p: q, axis: l2 > 1e-12 ? norm(ab) : UP, r: mix(a.r, b.r, u), d }
    }
  }
  return out
}

/** Sample parallel-transport frame along a limb at fraction t in [0, 1]. */
function frameAt(fs, t) {
  const f = clamp(t) * (fs.length - 1), i = Math.min(fs.length - 1, Math.round(f))
  return fs[i]
}

/** Rotate a limb and all its descendant limbs rigidly around (origin, axis) by angle. */
function rotateSubtree(limbs, children, rootIdx, origin, axis, angle) {
  if (Math.abs(angle) < 1e-5) return
  const stack = [rootIdx], seen = new Set()
  while (stack.length) {
    const idx = stack.pop()
    if (seen.has(idx)) continue
    seen.add(idx)
    for (const node of limbs[idx].nodes) node.p = rotAround(node.p, origin, axis, angle)
    for (const c of children[idx]) stack.push(c)
  }
}

/** Re-angle a skeleton's stems and child branches to the requested phyllotaxis angle while keeping every joint welded. */
export function reangleSkeleton(sk, g, name) {
  if (!isCustomPhyllo(g) || !sk?.limbs?.length) return sk
  const limbs = sk.limbs, H = Math.max(sk.height || 1, 0.01), step = phylloRad(g)
  const skipRoot = !!(sk.rungs || sk.drums || name === 'helix' || name === 'fan')
  const parent = new Int32Array(limbs.length).fill(-1)
  const attach = new Array(limbs.length).fill(null)
  const children = Array.from({ length: limbs.length }, () => [])

  for (let i = 0; i < limbs.length; i++) {
    const l = limbs[i]; if (!l.depth || !l.nodes?.length) continue
    const p0 = l.nodes[0].p
    let best = 1e9, bestP = -1, bestHit = null
    for (let j = 0; j < limbs.length; j++) {
      if (limbs[j].depth >= l.depth || limbs[j].nodes.length < 2) continue
      const hit = closestOnLimb(limbs[j], p0)
      if (!hit) continue
      // Prefer immediate parent depth when distances are comparable.
      const score = hit.d + (limbs[j].depth === l.depth - 1 ? 0 : H * 0.005)
      if (score < best) { best = score; bestP = j; bestHit = hit }
    }
    if (bestP >= 0 && bestHit.d <= Math.max(bestHit.r * 3, H * 0.12)) {
      parent[i] = bestP; attach[i] = bestHit; children[bestP].push(i)
    }
  }

  // 1. Multi-stem clumps rooted at the ground: arrange their azimuths around the vertical axis.
  if (!skipRoot) {
    const roots = []
    for (let i = 0; i < limbs.length; i++) {
      const l = limbs[i]; if (l.depth !== 0 || l.nodes.length < 2) continue
      const p0 = l.nodes[0].p
      if (p0[1] > H * 0.12 || Math.hypot(p0[0], p0[2]) > H * 0.55) continue
      const tip = l.nodes[l.nodes.length - 1].p
      const vx = Math.hypot(tip[0], tip[2]) > H * 1e-4 ? tip[0] : p0[0]
      const vz = Math.hypot(tip[0], tip[2]) > H * 1e-4 ? tip[2] : p0[2]
      if (Math.hypot(vx, vz) < H * 1e-4) continue
      roots.push({ idx: i, cur: Math.atan2(vz, vx) })
    }
    if (roots.length >= 2) {
      const a0 = roots[0].cur
      for (let k = 0; k < roots.length; k++) {
        const delta = wrapPi(a0 + k * step - roots[k].cur)
        rotateSubtree(limbs, children, roots[k].idx, [0, 0, 0], UP, delta)
      }
    }
  }

  // 2. Child branches, depth by depth, using a continuous parallel-transport frame on each parent limb.
  const maxDepth = limbs.reduce((m, l) => Math.max(m, l.depth || 0), 0)
  for (let d = 1; d <= maxDepth; d++) {
    const byParent = new Map()
    for (let i = 0; i < limbs.length; i++) {
      if (limbs[i].depth !== d || parent[i] < 0) continue
      const p = parent[i]; (byParent.get(p) ?? byParent.set(p, []).get(p)).push(i)
    }
    for (const [pIdx, list] of byParent) {
      if (list.length < 2) continue
      const pLimb = limbs[pIdx], fs = frames(pLimb.nodes.map(q => q.p))
      list.sort((a, b) => attach[a].t - attach[b].t)
      // Re-sample attachment points on the already-rotated parent so anchors stay exact.
      const items = []
      for (const idx of list) {
        const hit = closestOnLimb(pLimb, limbs[idx].nodes[0].p)
        if (!hit) continue
        const f = frameAt(fs, hit.t), ns = limbs[idx].nodes
        const probe = ns[Math.min(ns.length - 1, Math.max(1, Math.floor(ns.length * 0.35)))].p
        const v = sub(probe, hit.p), rx = dot(v, f.x), rz = dot(v, f.z)
        if (Math.hypot(rx, rz) < 1e-5) continue
        items.push({ idx, hit, f, cur: Math.atan2(rz, rx) })
      }
      if (items.length < 2) continue
      const a0 = items[0].cur, placed = []
      for (let k = 0; k < items.length; k++) {
        const it = items[k]
        let target = a0 + k * step
        // If two branches share nearly the exact same fork point and land on the same rank (e.g. vase at 180°), stagger tilt slightly so they fan instead of overlapping.
        let overlap = 0
        for (const prev of placed) {
          if (dist(prev.p, it.hit.p) < H * 0.03 && Math.abs(wrapPi(target - prev.a)) < 0.22) overlap++
        }
        if (overlap > 0) target += (overlap % 2 ? 1 : -1) * Math.ceil(overlap / 2) * 0.1
        const delta = wrapPi(target - it.cur)
        rotateSubtree(limbs, children, it.idx, it.hit.p, it.f.y, delta)
        if (overlap > 0) {
          const outDir = norm(add(mul(it.f.x, Math.cos(target)), mul(it.f.z, Math.sin(target))))
          const tiltAx = norm(cross(it.f.y, outDir))
          if (len(tiltAx) > 0.5) rotateSubtree(limbs, children, it.idx, it.hit.p, tiltAx, (overlap % 2 ? 1 : -1) * Math.min(0.24, Math.ceil(overlap / 2) * 0.11))
        }
        placed.push({ p: it.hit.p, a: target })
      }
    }
  }

  // Refresh limb directions, tips and height after rotating subtrees.
  let top = 0.001
  for (const l of limbs) {
    const ns = l.nodes
    for (const q of ns) if (q.p[1] > top) top = q.p[1]
    if (ns.length >= 2) l.dir = norm(sub(ns[ns.length - 1].p, ns[ns.length - 2].p))
  }
  for (const t of sk.tips) { t.p = t.node.p; t.dir = t.limb.dir }
  sk.height = top
  return sk
}

/** Spatial hash grid of vertex indices for fast nearest-point checks. */
function makeGrid(P, indices, cell) {
  const map = new Map(), key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0
  for (const i of indices) {
    const k = key(Math.floor(P[i * 3] / cell), Math.floor(P[i * 3 + 1] / cell), Math.floor(P[i * 3 + 2] / cell))
    const l = map.get(k); l ? l.push(i) : map.set(k, [i])
  }
  return {
    nearest(p, maxDist) {
      const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell), cz = Math.floor(p[2] / cell), R = Math.min(3, Math.ceil(maxDist / cell))
      let best = maxDist * maxDist, at = -1
      for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
        const list = map.get(key(cx + dx, cy + dy, cz + dz)); if (!list) continue
        for (let q = 0; q < list.length; q++) {
          const i = list[q], ex = P[i * 3] - p[0], ey = P[i * 3 + 1] - p[1], ez = P[i * 3 + 2] - p[2], e = ex * ex + ey * ey + ez * ez
          if (e < best) { best = e; at = i }
        }
      }
      return at >= 0 ? { idx: at, p: [P[at * 3], P[at * 3 + 1], P[at * 3 + 2]], d: Math.sqrt(best) } : null
    },
  }
}

/** Connected components of vertices in [from, m.n) from triangles added after t0 = [s0, v0, c0]. */
function addedComponents(m, from, t0) {
  const count = m.n - from; if (count <= 0) return []
  const up = new Int32Array(count).fill(-1), kind = new Uint8Array(count)
  const find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  const lists = [m.solid, m.veil, m.clear]
  for (let k = 0; k < 3; k++) {
    const L = lists[k]
    for (let t = t0[k]; t < L.length; t += 3) {
      const a = L[t] - from, b = L[t + 1] - from, c = L[t + 2] - from
      if (a < 0 || b < 0 || c < 0) continue
      if (up[a] < 0) up[a] = a; if (up[b] < 0) up[b] = b; if (up[c] < 0) up[c] = c
      kind[a] = kind[b] = kind[c] = k
      const ra = find(a), rb = find(b), rc = find(c)
      if (rb !== ra) up[rb] = ra
      if (rc !== ra) up[rc] = ra
    }
  }
  const map = new Map()
  for (let i = 0; i < count; i++) {
    if (up[i] < 0) continue
    const r = find(i)
    let c = map.get(r)
    if (!c) map.set(r, c = { verts: [], kind: kind[i], first: from + i })
    c.verts.push(from + i)
  }
  return [...map.values()]
}

/** Apply rigid rotation around (origin, axis) by angle plus optional translation shift to vertex positions, normals and pivots. */
function transformVerts(m, verts, origin, axis, angle, shift = null, phaseDelta = 0) {
  const P = m.posA, N = m.norA, R = m.rootA, B = m.bindA
  const sx = shift ? shift[0] : 0, sy = shift ? shift[1] : 0, sz = shift ? shift[2] : 0
  for (let k = 0; k < verts.length; k++) {
    const i = verts[k], p3 = i * 3, r7 = i * 7
    const p = rotAround([P[p3], P[p3 + 1], P[p3 + 2]], origin, axis, angle)
    P[p3] = p[0] + sx; P[p3 + 1] = p[1] + sy; P[p3 + 2] = p[2] + sz
    const n = rotate([N[p3], N[p3 + 1], N[p3 + 2]], axis, angle)
    N[p3] = n[0]; N[p3 + 1] = n[1]; N[p3 + 2] = n[2]
    const rp = rotAround([R[r7], R[r7 + 1], R[r7 + 2]], origin, axis, angle)
    R[r7] = rp[0] + sx; R[r7 + 1] = rp[1] + sy; R[r7 + 2] = rp[2] + sz
    const ra = rotate([R[r7 + 3], R[r7 + 4], R[r7 + 5]], axis, angle)
    R[r7 + 3] = ra[0]; R[r7 + 4] = ra[1]; R[r7 + 5] = ra[2]
    if (phaseDelta) { const ph = B[i * 4 + 3] + phaseDelta; B[i * 4 + 3] = ph - Math.floor(ph) }
  }
}

/** Re-angle discrete cover organs along stems to the phyllotaxis angle, snapping safely onto non-circular stems. */
function reangleCover(ctx, m, sk, from, t0) {
  if (!isCustomPhyllo(ctx.g) || m.n <= from || !sk?.limbs?.length) return
  const raw = addedComponents(m, from, t0); if (raw.length < 2) return
  const P = m.posA, R = m.rootA, B = m.bindA, H = Math.max(ctx.height || 1, 0.01), step = phylloRad(ctx.g)

  // Merge multi-primitive organs that share one cover spot (bead chains, baubles, tendrils, spine bursts), while keeping whorl blades separate.
  const groups = new Map(), units = []
  for (const c of raw) {
    const i = c.verts[0], r7 = i * 7, b4 = i * 4
    let near = null, limbIdx = -1
    for (let li = 0; li < sk.limbs.length; li++) {
      if (sk.limbs[li].nodes.length < 2) continue
      const hit = closestOnLimb(sk.limbs[li], [R[r7], R[r7 + 1], R[r7 + 2]])
      if (hit && (!near || hit.d < near.d)) { near = hit; limbIdx = li }
    }
    const offAxis = near ? near.d > near.r * 0.35 : false
    const key = offAxis
      ? `r:${Math.round(R[r7] * 500)},${Math.round(R[r7 + 1] * 500)},${Math.round(R[r7 + 2] * 500)}`
      : B[b4 + 2] > 1e-5
        ? `b:${Math.round(B[b4] * 1e4)},${Math.round(B[b4 + 1] * 1e4)},${Math.round(B[b4 + 3] * 1e4)}`
        : null
    if (key) {
      let g = groups.get(key)
      if (!g) { g = { verts: [], first: c.first }; groups.set(key, g); units.push(g) }
      for (let k = 0; k < c.verts.length; k++) g.verts.push(c.verts[k])
    } else units.push({ verts: c.verts, first: c.first })
  }
  if (units.length < 2) return

  // Build spatial grid of stem vertices written before cover so rotated organs can stay welded on lattice/flesh/ribbed stems.
  const stemIdx = []; for (let i = 0; i < from; i++) if (!R[i * 7 + 6]) stemIdx.push(i)
  const stemGrid = stemIdx.length ? makeGrid(P, stemIdx, Math.max(H * 0.03, 0.01)) : null

  const byLimb = new Map()
  for (const u of units) {
    let minY = 1e9, maxY = -1e9, cx = 0, cy = 0, cz = 0
    for (const i of u.verts) { const y = P[i * 3 + 1]; if (y < minY) minY = y; if (y > maxY) maxY = y; cx += P[i * 3]; cy += y; cz += P[i * 3 + 2] }
    if (maxY - minY > H * 0.45) continue // skip continuous helical frills
    const n = u.verts.length, centroid = [cx / n, cy / n, cz / n]
    // Find vertex of this organ closest to any limb (its attachment foot on the stem).
    let bestHit = null, limbIdx = -1, p0 = centroid
    const stride = Math.max(1, Math.floor(n / 24))
    for (let k = 0; k < n; k += stride) {
      const i = u.verts[k], vp = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
      for (let li = 0; li < sk.limbs.length; li++) {
        if (sk.limbs[li].nodes.length < 2) continue
        const hit = closestOnLimb(sk.limbs[li], vp)
        if (hit && (!bestHit || hit.d < bestHit.d)) { bestHit = hit; limbIdx = li; p0 = vp }
      }
    }
    if (limbIdx < 0 || bestHit.d > bestHit.r * 2.5 + H * 0.05) continue
    // Skip bridge rungs that touch a second limb at their far end.
    let bridge = false
    if (sk.limbs.length > 1) {
      const far = u.verts.reduce((b, i) => { const vp = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], d = dist(vp, p0); return d > b.d ? { d, p: vp } : b }, { d: 0, p: p0 })
      if (far.d > H * 0.02) for (let li = 0; li < sk.limbs.length; li++) {
        if (li === limbIdx || sk.limbs[li].nodes.length < 2) continue
        const h2 = closestOnLimb(sk.limbs[li], far.p)
        if (h2 && h2.d < h2.r * 1.4 + H * 0.01) { bridge = true; break }
      }
    }
    if (bridge) continue
    const dOrig = stemGrid ? (stemGrid.nearest(p0, bestHit.r * 2 + H * 0.04)?.d ?? H) : 0
    ;(byLimb.get(limbIdx) ?? byLimb.set(limbIdx, []).get(limbIdx)).push({ u, hit: bestHit, p0, centroid, dOrig })
  }

  for (const [li, list] of byLimb) {
    if (list.length < 2) continue
    const fs = frames(sk.limbs[li].nodes.map(q => q.p))
    list.sort((a, b) => a.hit.t - b.hit.t || a.u.first - b.u.first)
    let a0 = null
    for (let k = 0; k < list.length; k++) {
      const item = list[k], f = frameAt(fs, item.hit.t)
      let v = sub(item.centroid, item.hit.p)
      if (len(sub(v, mul(f.y, dot(v, f.y)))) < 1e-5) v = sub(item.p0, item.hit.p)
      const rx = dot(v, f.x), rz = dot(v, f.z)
      if (Math.hypot(rx, rz) < 1e-5) continue
      const cur = Math.atan2(rz, rx)
      if (a0 === null) a0 = cur
      const target = a0 + k * step, delta = wrapPi(target - cur)
      const p0New = rotAround(item.p0, item.hit.p, f.y, delta)
      const cNew = rotAround(item.centroid, item.hit.p, f.y, delta)
      // Avoid rotating an organ straight into another branch.
      let hitsOther = false
      for (let oj = 0; oj < sk.limbs.length; oj++) {
        if (oj === li || sk.limbs[oj].nodes.length < 2) continue
        const oh = closestOnLimb(sk.limbs[oj], cNew)
        if (oh && oh.d < oh.r * 1.4 + H * 0.015) { hitsOther = true; break }
      }
      if (hitsOther) continue
      let shift = null
      if (stemGrid && item.dOrig < item.hit.r * 1.5 + H * 0.03) {
        const sn = stemGrid.nearest(p0New, item.hit.r * 1.6 + H * 0.03)
        if (!sn) continue // landed over a lattice hole: leave organ in place so nothing floats
        if (sn.d > Math.max(item.dOrig * 1.5, H * 0.008)) shift = sub(sn.p, p0New)
      }
      transformVerts(m, item.u.verts, item.hit.p, f.y, delta, shift)
    }
  }
}

/** Re-angle radial sub-organs inside a head (dome beads, rim nubs, tendrils, lantern arms, petals) around frame f. */
function reangleOrgan(ctx, m, f, R, from, t0) {
  if (!isCustomPhyllo(ctx.g) || m.n <= from || !f || !(R > 1e-6)) return
  const raw = addedComponents(m, from, t0); if (raw.length < 2) return
  const P = m.posA, step = phylloRad(ctx.g)

  // Separate axis-wrapping main shells (cups, domes, bladders, stalks) from radial sub-organs.
  const shells = [], subs = []
  for (const c of raw) {
    let cx = 0, cy = 0, cz = 0, octMask = 0, minR = 1e9, maxR = 0
    for (const i of c.verts) {
      const vp = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]
      cx += vp[0]; cy += vp[1]; cz += vp[2]
      const rel = sub(vp, f.o), rx = dot(rel, f.x), rz = dot(rel, f.z), rr = Math.hypot(rx, rz)
      if (rr < minR) minR = rr; if (rr > maxR) maxR = rr
      if (rr > R * 0.03) octMask |= 1 << (Math.floor(((Math.atan2(rz, rx) + TAU) % TAU) / TAU * 8) & 7)
    }
    const n = c.verts.length, centroid = [cx / n, cy / n, cz / n]
    const relC = sub(centroid, f.o), radC = Math.hypot(dot(relC, f.x), dot(relC, f.z))
    let octs = 0; for (let b = 0; b < 8; b++) if (octMask & (1 << b)) octs++
    const isShell = octs >= 6 || radC < R * 0.025
    if (isShell) shells.push(c)
    else subs.push({ ...c, centroid, radC, hC: dot(relC, f.y), cur: Math.atan2(dot(relC, f.z), dot(relC, f.x)) })
  }
  if (subs.length < 2) return

  const shellVerts = shells.flatMap(s => s.verts)
  const shellGrid = shellVerts.length ? makeGrid(P, shellVerts, Math.max(R * 0.08, 0.005)) : null

  // Merge compact tip balls sitting right on the far tip of an elongated arm/filament (e.g. lantern arms, pistil filaments).
  const merged = [], used = new Uint8Array(subs.length)
  for (let i = 0; i < subs.length; i++) {
    if (used[i]) continue
    const a = subs[i], verts = a.verts.slice()
    let farP = a.centroid, farD = 0, nearD = 1e9
    for (const v of a.verts) { const vp = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], d = dist(vp, f.o); if (d > farD) { farD = d; farP = vp } if (d < nearD) nearD = d }
    if (farD - nearD > R * 0.25) {
      for (let j = i + 1; j < subs.length; j++) {
        if (used[j]) continue
        const b = subs[j]
        if (dist(b.centroid, farP) < R * 0.14 && (!shellGrid || !shellGrid.nearest(b.centroid, R * 0.06))) {
          used[j] = 1
          for (let k = 0; k < b.verts.length; k++) verts.push(b.verts[k])
        }
      }
    }
    merged.push({ ...a, verts })
  }
  if (merged.length < 2) return

  // Group sub-organs into anatomical classes (dome beads vs rim nubs vs tendrils vs petals).
  const classes = new Map()
  for (const s of merged) {
    const radBand = Math.floor(s.radC / (R * 0.42)), sizeBand = Math.floor(Math.log2(Math.max(4, s.verts.length)) * 1.1)
    const key = `${s.kind}:${radBand}:${sizeBand}`
    ;(classes.get(key) ?? classes.set(key, []).get(key)).push(s)
  }

  for (const list of classes.values()) {
    if (list.length < 2) continue
    let minR = 1e9, maxR = 0
    for (const s of list) { if (s.radC < minR) minR = s.radC; if (s.radC > maxR) maxR = s.radC }
    const isDisc = maxR - minR > R * 0.16
    const crowdedRing = !isDisc && list.length > 14
    if (isDisc) list.sort((a, b) => a.radC - b.radC || a.first - b.first)
    else list.sort((a, b) => a.first - b.first)

    const a0 = list[0].cur, binHits = new Int32Array(24)
    for (let k = 0; k < list.length; k++) {
      const s = list[k]
      let target = a0 + k * step
      if (crowdedRing) {
        const bin = Math.floor((((target % TAU) + TAU) % TAU) / TAU * 24) % 24
        const h = binHits[bin]++
        if (h > 0) target += (h % 2 ? 1 : -1) * Math.min(0.26, Math.ceil(h / 2) * 0.032)
      }
      const delta = wrapPi(target - s.cur)
      let shift = null
      if (shellGrid) {
        // Find base vertex closest to the main shell before rotation.
        let baseP = s.centroid, dOrig = 1e9
        const stride = Math.max(1, Math.floor(s.verts.length / 16))
        for (let q = 0; q < s.verts.length; q += stride) {
          const v = s.verts[q], vp = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]
          const hit = shellGrid.nearest(vp, R * 0.12)
          if (hit && hit.d < dOrig) { dOrig = hit.d; baseP = vp }
        }
        if (dOrig < R * 0.09) {
          const newBase = rotAround(baseP, f.o, f.y, delta)
          const sn = shellGrid.nearest(newBase, R * 0.42)
          if (!sn) continue
          if (sn.d > Math.max(dOrig * 1.5, R * 0.015)) shift = sub(sn.p, newBase)
        }
      }
      transformVerts(m, s.verts, f.o, f.y, delta, shift, delta / TAU)
    }
  }
}

/** Re-angle crown growth arcs around the top of the trunk. */
function reangleGrowth(ctx, m, sk, from, t0) {
  if (!isCustomPhyllo(ctx.g) || m.n <= from || !sk?.limbs?.length) return
  const raw = addedComponents(m, from, t0); if (raw.length < 2) return
  const P = m.posA, B = m.bindA, step = phylloRad(ctx.g)
  const trunk = sk.limbs[0], anchor = trunk.nodes[trunk.nodes.length - 1].p
  // Merge leader tubes with their attached plume hairs by shared leader phase.
  const byPhase = new Map()
  for (const c of raw) {
    const key = Math.round(B[c.verts[0] * 4 + 3] * 1000)
    let g = byPhase.get(key)
    if (!g) byPhase.set(key, g = { verts: [], first: c.first })
    for (let k = 0; k < c.verts.length; k++) g.verts.push(c.verts[k])
  }
  const units = [...byPhase.values()].sort((a, b) => a.first - b.first)
  if (units.length < 2) return
  let a0 = null
  for (let k = 0; k < units.length; k++) {
    const u = units[k]
    let cx = 0, cz = 0; for (const i of u.verts) { cx += P[i * 3] - anchor[0]; cz += P[i * 3 + 2] - anchor[2] }
    if (Math.hypot(cx, cz) < 1e-5) continue
    const cur = Math.atan2(cz, cx)
    if (a0 === null) a0 = cur
    transformVerts(m, u.verts, anchor, UP, wrapPi(a0 + k * step - cur))
  }
}

/** Re-angle root branches around the trunk foot (keeping y = 0 untouched). */
function reangleRoots(ctx, m, sk, from, t0) {
  if (!isCustomPhyllo(ctx.g) || m.n <= from || !sk?.limbs?.length) return
  const raw = addedComponents(m, from, t0); if (raw.length < 2) return
  const P = m.posA, H = Math.max(ctx.height || 1, 0.01), step = phylloRad(ctx.g)
  const foot = sk.limbs[0].nodes[0], anchor = [foot.p[0], 0, foot.p[2]]
  // Group forking root segments and fork buds into whole root trees by attaching each component whose start sits away from the trunk onto its parent root.
  const footR = Math.max(foot.r * 1.4, H * 0.035)
  const info = raw.map((c, idx) => {
    let nearP = [P[c.verts[0] * 3], P[c.verts[0] * 3 + 1], P[c.verts[0] * 3 + 2]], nearD = 1e9
    for (const v of c.verts) { const d = Math.hypot(P[v * 3] - anchor[0], P[v * 3 + 2] - anchor[2]); if (d < nearD) { nearD = d; nearP = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]] } }
    return { idx, c, nearP, nearD }
  })
  const up = info.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  const owner = new Int32Array(m.n).fill(-1), allVerts = []
  info.forEach((o, idx) => { for (const v of o.c.verts) { owner[v] = idx; allVerts.push(v) } })
  const grid = makeGrid(P, allVerts, Math.max(H * 0.03, 0.01))
  // Attach child fork segments and buds (whose closest point to the trunk lies outside footR) to the nearest earlier component.
  for (let i = 0; i < info.length; i++) {
    const o = info[i]; if (o.nearD <= footR && o.c.verts.length > 64) continue
    let best = (H * 0.05) ** 2, bestComp = -1
    const hit = grid.nearest(o.nearP, H * 0.06)
    if (hit && owner[hit.idx] >= 0 && find(owner[hit.idx]) !== find(i)) bestComp = owner[hit.idx]
    if (bestComp < 0) {
      // Search vertices of earlier components directly when the nearest vertex belonged to self.
      for (let j = 0; j < info.length; j++) {
        if (find(j) === find(i) || info[j].nearD >= o.nearD) continue
        for (const v of info[j].c.verts) {
          const e = (P[v * 3] - o.nearP[0]) ** 2 + (P[v * 3 + 1] - o.nearP[1]) ** 2 + (P[v * 3 + 2] - o.nearP[2]) ** 2
          if (e < best) { best = e; bestComp = j }
        }
      }
    }
    if (bestComp >= 0) up[find(i)] = find(bestComp)
  }
  const merged = new Map()
  for (let i = 0; i < info.length; i++) {
    const r = find(i)
    let g = merged.get(r)
    if (!g) merged.set(r, g = { verts: [], first: info[i].c.first })
    for (const v of info[i].c.verts) g.verts.push(v)
    if (info[i].c.first < g.first) g.first = info[i].c.first
  }
  const main = [...merged.values()].sort((a, b) => a.first - b.first)
  if (main.length < 2) return
  let a0 = null
  for (let k = 0; k < main.length; k++) {
    const u = main[k]
    let cx = 0, cz = 0, maxY = 0
    for (const i of u.verts) { cx += P[i * 3] - anchor[0]; cz += P[i * 3 + 2] - anchor[2]; if (P[i * 3 + 1] > maxY) maxY = P[i * 3 + 1] }
    if (Math.hypot(cx, cz) < 1e-5) continue
    // If a stilt root attaches high on a strongly leaning trunk, skip it so it stays welded to the trunk.
    if (maxY > H * 0.14) {
      const topNode = sk.limbs[0].nodes.reduce((b, q) => Math.abs(q.p[1] - maxY) < Math.abs(b.p[1] - maxY) ? q : b, foot)
      if (Math.hypot(topNode.p[0] - foot.p[0], topNode.p[2] - foot.p[2]) > Math.max(foot.r * 0.8, H * 0.03)) continue
    }
    const cur = Math.atan2(cz, cx)
    if (a0 === null) a0 = cur
    transformVerts(m, u.verts, anchor, UP, wrapPi(a0 + k * step - cur))
  }
}

const WRAPPED = new WeakSet()

/** Wrap any newly registered FORMS, COVERS, ORGANS, GROWTHS and ROOTS so every family honours genes.phyllo. */
export function hookPhyllo() {
  for (const [name, fn] of Object.entries(FORMS)) {
    if (WRAPPED.has(fn)) continue
    const w = (rng, g, ...rest) => { const sk = fn(rng, g, ...rest); return isCustomPhyllo(g) ? reangleSkeleton(sk, g, name) : sk }
    WRAPPED.add(w); FORMS[name] = w
  }
  for (const [name, fn] of Object.entries(COVERS)) {
    if (WRAPPED.has(fn) || name === 'bare') continue
    const w = (ctx, m, sk, ...rest) => {
      if (!isCustomPhyllo(ctx?.g)) return fn(ctx, m, sk, ...rest)
      const from = m.n, t0 = [m.solid.length, m.veil.length, m.clear.length]
      const out = fn(ctx, m, sk, ...rest)
      reangleCover(ctx, m, sk, from, t0)
      return out
    }
    WRAPPED.add(w); COVERS[name] = w
  }
  for (const [name, fn] of Object.entries(ORGANS)) {
    if (WRAPPED.has(fn) || name === 'none') continue
    const w = (ctx, m, f, R, tip, ...rest) => {
      if (!isCustomPhyllo(ctx?.g)) return fn(ctx, m, f, R, tip, ...rest)
      const from = m.n, t0 = [m.solid.length, m.veil.length, m.clear.length]
      const out = fn(ctx, m, f, R, tip, ...rest)
      reangleOrgan(ctx, m, f, R, from, t0)
      return out
    }
    WRAPPED.add(w); ORGANS[name] = w
  }
  for (const [name, fn] of Object.entries(GROWTHS)) {
    if (WRAPPED.has(fn) || name === 'none') continue
    const w = (ctx, m, sk, ...rest) => {
      if (!isCustomPhyllo(ctx?.g)) return fn(ctx, m, sk, ...rest)
      const from = m.n, t0 = [m.solid.length, m.veil.length, m.clear.length]
      const out = fn(ctx, m, sk, ...rest)
      reangleGrowth(ctx, m, sk, from, t0)
      return out
    }
    WRAPPED.add(w); GROWTHS[name] = w
  }
  for (const [name, fn] of Object.entries(ROOTS)) {
    if (WRAPPED.has(fn) || name === 'none') continue
    const w = (ctx, m, sk, ...rest) => {
      if (!isCustomPhyllo(ctx?.g)) return fn(ctx, m, sk, ...rest)
      const from = m.n, t0 = [m.solid.length, m.veil.length, m.clear.length]
      const out = fn(ctx, m, sk, ...rest)
      reangleRoots(ctx, m, sk, from, t0)
      return out
    }
    WRAPPED.add(w); ROOTS[name] = w
  }
}
