// Skeletal rigging and skinning for AstrobotanyJS plants.
// Works in Node and the browser with no three.js dependency: takes mesh data from grow() and produces a
// glTF-compatible joint hierarchy, inverse bind matrices, 4-bone vertex skinning weights, and looping
// wind clips. The skeleton is the one the generator recorded ('limbs'), else one found in the mesh ('branches', see limbs.js),
// else a plain spine for blobs and mats ('spine').
import { CALM, ROLE, rootless } from '../motion.js'
import { bonesFromPieces } from './limbs.js'
import { fitWind } from './windfit.js'

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Closest point parameter u in [0, 1] and squared distance from point p to segment (a, b). */
function segDistSq(px, py, pz, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2]
  const wx = px - a[0], wy = py - a[1], wz = pz - a[2]
  const len2 = vx * vx + vy * vy + vz * vz
  const u = len2 > 1e-12 ? clamp((wx * vx + wy * vy + wz * vz) / len2, 0, 1) : 0
  const dx = wx - vx * u, dy = wy - vy * u, dz = wz - vz * u
  return [dx * dx + dy * dy + dz * dz, u]
}

/** Decode packed role from rise.w (see src/core/mesh.js packRise). */
function roleOf(d, i) {
  if (!d.rise) return ROLE.STEM
  let code = d.rise[i * 4 + 3]
  if (code < 0) code += 65535
  return (code >> 2) & 7
}

/** Sample a recorded limb at normalized arc-length fraction t in [0, 1]. */
function sampleLimb(limb, cum, total, t) {
  const target = clamp(t, 0, 1) * total
  let lo = 0, hi = cum.length - 1
  while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= target) lo = mid; else hi = mid }
  const span = cum[hi] - cum[lo], u = span > 1e-9 ? (target - cum[lo]) / span : 0
  const p = limb.p, r = limb.r, f = limb.f, ph = limb.ph
  const a = lo * 3, b = hi * 3
  return {
    p: [p[a] + (p[b] - p[a]) * u, p[a + 1] + (p[b + 1] - p[a + 1]) * u, p[a + 2] + (p[b + 2] - p[a + 2]) * u],
    r: r[lo] + (r[hi] - r[lo]) * u,
    flex: f[lo] + (f[hi] - f[lo]) * u,
    phase: ph[lo] + (ph[hi] - ph[lo]) * u,
  }
}

/** Build a joint hierarchy from recorded botanical limbs (Grower / growTree / limbTube). */
function bonesFromLimbs(d, maxBones, includeRoots) {
  const raw = (d.skeleton ?? []).filter(l => {
    if (!l || l.p.length < 6 || l.length < 1e-4) return false
    if (!includeRoots && l.kind === 'root') return false
    return true
  })
  if (!raw.length) return null

  const isFree = rootless(d.genome?.genes ?? {})
  const rootHead = isFree
    ? [(d.min[0] + d.max[0]) / 2, (d.min[1] + d.max[1]) / 2, (d.min[2] + d.max[2]) / 2]
    : [0, Math.min(0, d.min[1] * 0.25), 0]
  const H = Math.max(0.05, d.height || (d.max[1] - d.min[1]) || 1)
  const bones = [{
    index: 0, name: 'Root', parent: -1,
    head: rootHead, tail: [rootHead[0], rootHead[1] + H * 0.05, rootHead[2]],
    length: H * 0.05, radius: H * 0.06, flex: 0, phase: 0, depth: -1, kind: 'root', limbId: -1,
  }]

  // Precompute arc-length tables and importance scores: trunks & major limbs first.
  const ranked = raw.map((l, id) => {
    const m = l.p.length / 3, cum = new Float32Array(m)
    for (let k = 1; k < m; k++) {
      cum[k] = cum[k - 1] + Math.hypot(
        l.p[k * 3] - l.p[(k - 1) * 3],
        l.p[k * 3 + 1] - l.p[(k - 1) * 3 + 1],
        l.p[k * 3 + 2] - l.p[(k - 1) * 3 + 2],
      )
    }
    const total = cum[m - 1]
    const score = (total / H) * Math.sqrt(Math.max(l.r0, H * 0.004) / H) / (1 + l.depth * 0.65)
    return { l, id, cum, total, score }
  }).filter(x => x.total > H * 0.015)

  if (!ranked.length) return null
  ranked.sort((a, b) => a.l.depth - b.l.depth || b.score - a.score)

  // Budget segments per limb: trunks get more joints, side limbs get 2..3, fine branches 1..2.
  const budget = Math.max(1, maxBones - 1)
  const minDepth = ranked[0].l.depth
  const chosen = []
  let used = 0
  for (const item of ranked) {
    if (used >= budget) break
    const relDepth = item.l.depth - minDepth
    const want = relDepth === 0
      ? Math.max(2, Math.min(maxBones >= 48 ? 6 : 4, Math.round(item.total / (H * 0.16))))
      : relDepth === 1
        ? Math.max(1, Math.min(maxBones >= 48 ? 3 : 2, Math.round(item.total / (H * 0.22))))
        : 1
    const segs = Math.min(want, budget - used)
    if (segs <= 0) continue
    chosen.push({ ...item, segs })
    used += segs
  }

  let trunkN = 0, branchN = 0
  for (const item of chosen) {
    const startP = [item.l.p[0], item.l.p[1], item.l.p[2]]
    let parentIdx = 0
    if (item.l.depth > minDepth && bones.length > 1) {
      let bestDist = Infinity
      for (let bi = 1; bi < bones.length; bi++) {
        const b = bones[bi]
        if (b.depth >= item.l.depth) continue
        const [d2] = segDistSq(startP[0], startP[1], startP[2], b.head, b.tail)
        const dTail = dist3(startP, b.tail)
        const dEff = Math.min(Math.sqrt(d2), dTail)
        if (dEff < bestDist) { bestDist = dEff; parentIdx = bi }
      }
      // If nothing at strictly shallower depth is close, accept any existing bone closer than root.
      if (bestDist > H * 0.35) {
        for (let bi = 1; bi < bones.length; bi++) {
          const b = bones[bi]
          const [d2] = segDistSq(startP[0], startP[1], startP[2], b.head, b.tail)
          const dEff = Math.sqrt(d2)
          if (dEff < bestDist) { bestDist = dEff; parentIdx = bi }
        }
      }
    }

    const prefix = item.l.depth === minDepth ? `Trunk_${++trunkN}` : `Branch_${++branchN}`
    let prev = parentIdx
    for (let s = 0; s < item.segs; s++) {
      const a = sampleLimb(item.l, item.cum, item.total, s / item.segs)
      const b = sampleLimb(item.l, item.cum, item.total, (s + 1) / item.segs)
      const len = dist3(a.p, b.p)
      if (len < 1e-5) continue
      const idx = bones.length
      bones.push({
        index: idx,
        name: item.segs === 1 ? prefix : `${prefix}_${s + 1}`,
        parent: prev,
        head: a.p,
        tail: b.p,
        length: len,
        radius: Math.max((a.r + b.r) * 0.5, H * 0.006),
        flex: clamp((a.flex + b.flex) * 0.5, 0, 1),
        phase: (a.phase + b.phase) * 0.5,
        depth: item.l.depth,
        kind: item.l.kind,
        limbId: item.id,
      })
      prev = idx
    }
  }
  return bones.length > 1 ? bones : null
}

/** The last resort, for blobs and mats with no limbs to find: a spine and a few radial lobes. */
function bonesFromMesh(d, maxBones) {
  const P = d.position, n = d.count, B = d.bind
  const minY = d.min[1], maxY = d.max[1], spanY = Math.max(0.05, maxY - minY)
  const cx = (d.min[0] + d.max[0]) / 2, cz = (d.min[2] + d.max[2]) / 2
  const spanX = d.max[0] - d.min[0], spanZ = d.max[2] - d.min[2]
  const radiusXZ = Math.max(0.05, Math.hypot(spanX, spanZ) * 0.5)
  const isFree = rootless(d.genome?.genes ?? {})

  const spineCount = Math.max(2, Math.min(6, Math.floor((maxBones - 1) * 0.5), Math.max(3, Math.round(spanY / Math.max(radiusXZ * 0.4, spanY * 0.18)))))
  const slices = Array.from({ length: spineCount + 1 }, () => ({ x: 0, y: 0, z: 0, f: 0, ph: 0, w: 0, r: 0 }))
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    const k = Math.min(spineCount, Math.max(0, Math.round((y - minY) / spanY * spineCount)))
    const sl = slices[k]
    sl.x += x; sl.y += y; sl.z += z
    sl.f += B ? B[i * 4] / 65535 : (y - minY) / spanY
    sl.ph += B ? B[i * 4 + 1] / 65535 : 0
    sl.w++
  }
  const pts = slices.map((sl, k) => {
    const t = k / spineCount
    if (sl.w > 0) return { p: [sl.x / sl.w, minY + spanY * t, sl.z / sl.w], flex: sl.f / sl.w, phase: sl.ph / sl.w }
    return { p: [cx, minY + spanY * t, cz], flex: t, phase: 0 }
  })
  // Estimate slice radius
  const rads = new Float32Array(spineCount + 1)
  const radCounts = new Int32Array(spineCount + 1)
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    const k = Math.min(spineCount, Math.max(0, Math.round((y - minY) / spanY * spineCount)))
    rads[k] += Math.hypot(x - pts[k].p[0], z - pts[k].p[2])
    radCounts[k]++
  }
  for (let k = 0; k <= spineCount; k++) rads[k] = radCounts[k] ? Math.max(spanY * 0.04, rads[k] / radCounts[k]) : radiusXZ * 0.3

  const rootHead = isFree ? [cx, (minY + maxY) * 0.5, cz] : [pts[0].p[0], Math.min(0, minY), pts[0].p[2]]
  const bones = [{
    index: 0, name: 'Root', parent: -1,
    head: rootHead, tail: [rootHead[0], rootHead[1] + spanY * 0.05, rootHead[2]],
    length: spanY * 0.05, radius: Math.max(rads[0], spanY * 0.05), flex: 0, phase: 0, depth: -1, kind: 'root', limbId: -1,
  }]

  for (let k = 0; k < spineCount; k++) {
    const a = pts[k], b = pts[k + 1]
    const len = Math.max(1e-4, dist3(a.p, b.p))
    bones.push({
      index: bones.length,
      name: `Spine_${k + 1}`,
      parent: k === 0 ? 0 : bones.length - 1,
      head: a.p, tail: b.p, length: len,
      radius: (rads[k] + rads[k + 1]) * 0.5,
      flex: clamp((a.flex + b.flex) * 0.5, 0, 1),
      phase: (a.phase + b.phase) * 0.5,
      depth: 0, kind: 'spine', limbId: 0,
    })
  }

  // Add radial lobe / arm bones if the plant spreads horizontally and budget permits.
  const remain = maxBones - bones.length
  if (remain >= 4 && radiusXZ > spanY * 0.25) {
    const sectors = Math.min(8, Math.floor(remain / 2))
    const lobes = Array.from({ length: sectors }, () => ({ maxD: 0, px: 0, py: 0, pz: 0, flex: 0, phase: 0, count: 0 }))
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
      const k = Math.min(spineCount, Math.max(0, Math.round((y - minY) / spanY * spineCount)))
      const dx = x - pts[k].p[0], dz = z - pts[k].p[2], r = Math.hypot(dx, dz)
      if (r < rads[k] * 0.85) continue
      const ang = (Math.atan2(dz, dx) + Math.PI * 2) % (Math.PI * 2)
      const s = Math.min(sectors - 1, Math.floor(ang / (Math.PI * 2) * sectors))
      const lb = lobes[s]
      lb.count++
      if (r > lb.maxD) {
        lb.maxD = r; lb.px = x; lb.py = y; lb.pz = z
        lb.flex = B ? B[i * 4] / 65535 : 0.7
        lb.phase = B ? B[i * 4 + 1] / 65535 : s / sectors
      }
    }
    let lobeN = 0
    for (let s = 0; s < sectors && bones.length + 2 <= maxBones; s++) {
      const lb = lobes[s]
      if (lb.count < Math.max(6, n * 0.005) || lb.maxD < spanY * 0.14) continue
      // Attach to closest spine bone by height.
      const sk = Math.min(spineCount, Math.max(1, Math.round((lb.py - minY) / spanY * spineCount)))
      const parentIdx = Math.min(bones.length - 1, sk)
      const baseP = lerp3(bones[parentIdx].head, bones[parentIdx].tail, 0.5)
      const tipP = [lb.px, lb.py, lb.pz]
      const midP = lerp3(baseP, tipP, 0.52)
      const name = `Lobe_${++lobeN}`
      const b1 = bones.length
      bones.push({
        index: b1, name: `${name}_1`, parent: parentIdx,
        head: baseP, tail: midP, length: Math.max(1e-4, dist3(baseP, midP)),
        radius: lb.maxD * 0.25, flex: clamp(lb.flex * 0.65, 0, 1), phase: lb.phase, depth: 1, kind: 'lobe', limbId: lobeN,
      })
      bones.push({
        index: b1 + 1, name: `${name}_2`, parent: b1,
        head: midP, tail: tipP, length: Math.max(1e-4, dist3(midP, tipP)),
        radius: lb.maxD * 0.16, flex: clamp(lb.flex, 0, 1), phase: lb.phase, depth: 1, kind: 'lobe', limbId: lobeN,
      })
    }
  }
  return bones
}

/**
 * buildRig(meshData, options) -> { bones, skinIndex, skinWeight, inverseBindMatrices, meta }.
 * Generates a glTF-ready bone hierarchy and smooth 4-bone vertex weights for any AstrobotanyJS plant.
 * options: maxBones (64, clamped 4..256), includeRoots (false). meta.source says where the bones came from: 'limbs', 'branches' or 'spine'.
 */
export function buildRig(d, { maxBones = 64, includeRoots = false } = {}) {
  const limit = Math.max(4, Math.min(256, Math.round(maxBones)))
  const limbBones = bonesFromLimbs(d, limit, includeRoots), found = limbBones ? null : bonesFromPieces(d, limit, includeRoots)
  const bones = limbBones ?? found?.bones ?? bonesFromMesh(d, limit)
  const source = limbBones ? 'limbs' : found ? 'branches' : 'spine'

  // Compute local bind positions (identity bind rotation, so worldPos = head and IBM = translate(-head)).
  const inverseBindMatrices = new Float32Array(bones.length * 16)
  for (let i = 0; i < bones.length; i++) {
    const b = bones[i]
    if (b.parent < 0) b.localPos = [...b.head]
    else {
      const p = bones[b.parent].head
      b.localPos = [b.head[0] - p[0], b.head[1] - p[1], b.head[2] - p[2]]
    }
    const o = i * 16
    inverseBindMatrices[o] = 1; inverseBindMatrices[o + 5] = 1; inverseBindMatrices[o + 10] = 1; inverseBindMatrices[o + 15] = 1
    inverseBindMatrices[o + 12] = -b.head[0]
    inverseBindMatrices[o + 13] = -b.head[1]
    inverseBindMatrices[o + 14] = -b.head[2]
  }

  if (found) return {
    bones, skinIndex: found.skinIndex, skinWeight: found.skinWeight, inverseBindMatrices,
    meta: { boneCount: bones.length, source, limbs: found.limbs, rootless: found.free, height: Math.max(0.05, d.height || (d.max[1] - d.min[1]) || 1) },
  }

  // Build parent/child lookup for smooth collar blending along chains.
  const children = Array.from({ length: bones.length }, () => [])
  for (let i = 1; i < bones.length; i++) children[bones[i].parent].push(i)

  const n = d.count, P = d.position, R = d.root, box = d.box || 1
  const H = Math.max(0.05, d.height || (d.max[1] - d.min[1]) || 1)
  const minScale = H * 0.035
  const isFree = rootless(d.genome?.genes ?? {})
  const skinIndex = new Uint16Array(n * 4)
  const skinWeight = new Float32Array(n * 4)

  // Fast weight assignment for a 3D point against bones 1..B-1 (plus optional root anchor).
  const idxBuf = new Int32Array(4), wBuf = new Float32Array(4)
  const assignPoint = (vx, px, py, pz, isRootVert, isPartVert, groundAnchor) => {
    const o = vx * 4
    if (isRootVert && !includeRoots) {
      skinIndex[o] = 0; skinWeight[o] = 1
      return
    }
    // Find nearest bone segment among active bones (1..bones.length-1).
    let bestB = 0, bestD2 = Infinity, bestU = 0
    for (let bi = 1; bi < bones.length; bi++) {
      const b = bones[bi]
      const [d2, u] = segDistSq(px, py, pz, b.head, b.tail)
      // Slight preference for thicker/parent bones when inside their radius.
      const normD2 = d2 / Math.max(b.radius * b.radius * 1.6, minScale * minScale)
      if (normD2 < bestD2) { bestD2 = normD2; bestB = bi; bestU = u }
    }
    if (bestB === 0) { skinIndex[o] = 0; skinWeight[o] = 1; return }

    // Candidate bones: bestB, its parent, its immediate children, and (if non-part) up to 1 nearby sibling.
    const cands = [bestB]
    const b0 = bones[bestB]
    if (b0.parent >= 0) cands.push(b0.parent)
    for (const ch of children[bestB]) if (cands.length < 4) cands.push(ch)

    if (isPartVert) {
      // Parts ride their supporting bone cleanly, with gentle blend into parent near the joint (u < 0.25).
      if (bestU < 0.25 && b0.parent > 0) {
        const pw = (0.25 - bestU) / 0.25 * 0.45
        skinIndex[o] = bestB; skinWeight[o] = 1 - pw
        skinIndex[o + 1] = b0.parent; skinWeight[o + 1] = pw
      } else if (groundAnchor > 0.01) {
        skinIndex[o] = bestB; skinWeight[o] = 1 - groundAnchor
        skinIndex[o + 1] = 0; skinWeight[o + 1] = groundAnchor
      } else {
        skinIndex[o] = bestB; skinWeight[o] = 1
      }
      return
    }

    // Stem / body vertex: smooth inverse-distance weights over the local chain.
    let count = 0
    for (let k = 0; k < cands.length; k++) {
      const bi = cands[k], b = bones[bi]
      if (bi === 0) continue
      const [d2, u] = segDistSq(px, py, pz, b.head, b.tail)
      const rad = Math.max(b.radius * 1.4, minScale)
      // Taper slightly off segment ends so joints bend cleanly.
      const endBias = bi === bestB ? 1.15 : (u <= 0.05 || u >= 0.95 ? 0.65 : 0.85)
      const w = endBias / (Math.sqrt(d2) / rad + 0.18) ** 2
      idxBuf[count] = bi; wBuf[count] = w; count++
    }
    if (groundAnchor > 0.01) {
      // Anchor trunk base smoothly to Root bone 0 so the foot stays on the ground.
      let total = 0; for (let k = 0; k < count; k++) total += wBuf[k]
      const rootW = total * (groundAnchor / Math.max(0.05, 1 - groundAnchor))
      if (count < 4) { idxBuf[count] = 0; wBuf[count] = rootW; count++ }
      else {
        let minK = 0; for (let k = 1; k < 4; k++) if (wBuf[k] < wBuf[minK]) minK = k
        idxBuf[minK] = 0; wBuf[minK] = rootW
      }
    }

    // Normalize and sort descending.
    let sum = 0
    for (let k = 0; k < count; k++) sum += wBuf[k]
    if (sum <= 1e-9) { skinIndex[o] = bestB; skinWeight[o] = 1; return }
    // Insertion sort up to 4 items.
    for (let k = 1; k < count; k++) {
      const ki = idxBuf[k], kw = wBuf[k]; let j = k - 1
      while (j >= 0 && wBuf[j] < kw) { idxBuf[j + 1] = idxBuf[j]; wBuf[j + 1] = wBuf[j]; j-- }
      idxBuf[j + 1] = ki; wBuf[j + 1] = kw
    }
    // Drop negligible weights (< 1%) and renormalize.
    let clean = 0
    for (let k = 0; k < count; k++) if (wBuf[k] / sum >= 0.01) clean += wBuf[k]; else wBuf[k] = 0
    if (clean <= 1e-9) { skinIndex[o] = idxBuf[0]; skinWeight[o] = 1; return }
    for (let k = 0; k < count; k++) {
      if (wBuf[k] > 0) { skinIndex[o + k] = idxBuf[k]; skinWeight[o + k] = wBuf[k] / clean }
    }
  }

  for (let i = 0; i < n; i++) {
    const role = roleOf(d, i)
    if (role === ROLE.FALL) { skinWeight[i * 4] = 1; continue } // litter lies on the ground, though its pivot is the twig it fell from
    const isRootVert = role === ROLE.ROOT
    const isPartVert = R ? R[i * 4 + 3] > 0 : false
    let px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2]
    if (isPartVert && R) {
      // Bind parts by their exact attachment pivot so leaves/flowers/organs ride their shoot rigidly.
      px = R[i * 4] / 32767 * box
      py = R[i * 4 + 1] / 32767 * box
      pz = R[i * 4 + 2] / 32767 * box
    }
    const groundAnchor = !isFree && py < H * 0.08 ? clamp(1 - py / (H * 0.08), 0, 1) * 0.85 : 0
    assignPoint(i, px, py, pz, isRootVert, isPartVert, groundAnchor)
  }

  return {
    bones,
    skinIndex,
    skinWeight,
    inverseBindMatrices,
    meta: { boneCount: bones.length, source, rootless: isFree, height: H },
  }
}

/** Euler (small X, Y, Z rotations) -> unit quaternion [x, y, z, w]. */
function eulerToQuat(rx, ry, rz) {
  const cx = Math.cos(rx * 0.5), sx = Math.sin(rx * 0.5)
  const cy = Math.cos(ry * 0.5), sy = Math.sin(ry * 0.5)
  const cz = Math.cos(rz * 0.5), sz = Math.sin(rz * 0.5)
  return [
    sx * cy * cz + cx * sy * sz,
    cx * sy * cz - sx * cy * sz,
    cx * cy * sz + sx * sy * cz,
    cx * cy * cz - sx * sy * sz,
  ]
}

/**
 * bakeRigAnimation(rig, meshData, options) -> { name, duration, tracks }.
 * A seamless loop ("Wind") for every bone > 0, fitted to what pose() does with this very plant, so each limb moves in its own time.
 * tracks: [{ boneIndex, boneName, times, values (quaternions), positions (joint places, with stretch) }].
 * options: seconds (6), fps (12), strength (1), direction (degrees; unset: as pose() has it), stretch (true: joints also slide, as the
 * plant's limbs lengthen when they swing; false: bones only turn, which some retargeters want).
 */
export function bakeRigAnimation(rig, d, { seconds = 6, fps = 12, strength = 1, direction, name = 'Wind', stretch = true } = {}) {
  const who = { ...CALM, ...(d?.genome?.genes ?? {}) }
  const dur = Math.max(1, seconds)
  const steps = Math.max(8, Math.round(dur * fps))
  const times = new Float32Array(steps + 1)
  for (let k = 0; k <= steps; k++) times[k] = k * dur / steps

  // With the plant at hand the clip is the plant's own movement; a bare rig, loaded from a file, gets a made-up sway.
  if (d?.position && d.genome && rig.skinIndex) {
    const { turns, moves } = fitWind(rig, d, { times, seconds: dur, strength, direction, stretch })
    return { name, duration: dur, tracks: rig.bones.slice(1).map(b => ({ boneIndex: b.index, boneName: b.name, times, values: turns[b.index], ...(moves ? { positions: moves[b.index] } : {}) })) }
  }

  const rad = (direction ?? 0) * Math.PI / 180
  const wx = Math.cos(rad), wz = Math.sin(rad)
  // Fit wind harmonics cleanly into the loop duration so t=0 and t=dur match bit-for-bit.
  const freq1 = Math.max(1, Math.round(dur * (0.28 + who.tempo * 0.12))) / dur
  const freq2 = freq1 * 2
  const breathAmp = (who.breath || 0) * 0.045 + (who.beat || 0) * 0.03
  const baseAmp = (0.045 + (who.drift || 0.2) * 0.04) * strength

  const tracks = []
  for (let bi = 1; bi < rig.bones.length; bi++) {
    const b = rig.bones[bi]
    const values = new Float32Array((steps + 1) * 4)
    const amp = baseAmp * (0.35 + 0.65 * clamp(b.flex, 0, 1)) * (1 + Math.min(2, Math.max(0, b.depth)) * 0.25)
    const ph = b.phase * Math.PI * 2 + b.index * 0.37
    for (let k = 0; k <= steps; k++) {
      const u = k === steps ? 0 : k / steps
      const a1 = u * Math.PI * 2 * (freq1 * dur) - ph
      const a2 = u * Math.PI * 2 * (freq2 * dur) - ph * 1.4
      const sway = (Math.sin(a1) + 0.35 * Math.sin(a2)) * amp
      const cross = (Math.cos(a1 * 1.0 + 0.7) * 0.45 + 0.25 * Math.sin(a2 + 1.1)) * amp
      const twist = Math.sin(a1 + 0.5) * (amp * 0.28 + breathAmp * 0.4)
      const rx = sway * wz + cross * wx + Math.sin(a2) * breathAmp
      const rz = -sway * wx + cross * wz
      const q = eulerToQuat(rx, twist, rz)
      values[k * 4] = q[0]; values[k * 4 + 1] = q[1]; values[k * 4 + 2] = q[2]; values[k * 4 + 3] = q[3]
    }
    tracks.push({ boneIndex: bi, boneName: b.name, times, values })
  }
  return { name, duration: dur, tracks }
}
