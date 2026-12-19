// Automatic non-overlapping UV unwrapping and PBR texture baking (BaseColor, Emissive, ORM, Normal)
// for AstrobotanyJS meshes. Pure JS — runs in Node.js and browsers with no external dependencies.
import { encodePNG } from './png.js'

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
const toSRGB = x => x <= 0.0031308 ? Math.max(0, x) * 12.92 : 1.055 * Math.pow(Math.min(1, x), 1 / 2.4) - 0.055
const byte = x => Math.max(0, Math.min(255, Math.round(x * 255)))

// Six cardinal projection planes: [axisIndexForU, axisIndexForV, signU, signV]
const PLANES = [
  [2, 1, -1, 1], // +X: u = -z, v = y
  [2, 1, 1, 1],  // -X: u =  z, v = y
  [0, 2, 1, -1], // +Y: u =  x, v = -z
  [0, 2, 1, 1],  // -Y: u =  x, v =  z
  [0, 1, 1, 1],  // +Z: u =  x, v = y
  [0, 1, -1, 1], // -Z: u = -x, v = y
]

function dominantPlane(nx, ny, nz) {
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz)
  if (ax >= ay && ax >= az) return nx >= 0 ? 0 : 1
  if (ay >= ax && ay >= az) return ny >= 0 ? 2 : 3
  return nz >= 0 ? 4 : 5
}

function project(P, vi, plane) {
  const [iu, iv, su, sv] = PLANES[plane]
  return [P[vi * 3 + iu] * su, P[vi * 3 + iv] * sv]
}

/** Shelf bin packer: checks if all charts (sorted by height desc) fit in [0..size]^2 at scale `s`. */
function packShelf(charts, size, gutter, s) {
  let x = gutter, y = gutter, rowH = 0
  const placements = new Array(charts.length)
  for (let i = 0; i < charts.length; i++) {
    const c = charts[i]
    const w = Math.max(1, Math.ceil(c.w * s))
    const h = Math.max(1, Math.ceil(c.h * s))
    if (w + gutter * 2 > size || h + gutter * 2 > size) return null
    if (x + w + gutter > size) {
      x = gutter
      y += rowH + gutter
      rowH = 0
    }
    if (y + h + gutter > size) return null
    placements[i] = { x, y, w, h }
    x += w + gutter
    if (h > rowH) rowH = h
  }
  return placements
}

/**
 * unwrapUVs(meshData, options) -> { count, index, uv, vertexMap, chartCount, coverage }.
 * Groups connected triangles with matching projection planes and material regions into non-overlapping
 * UV charts with uniform texel density, splitting vertices cleanly along UV seams.
 */
export function unwrapUVs(d, { size = 1024, gutter = 2 } = {}) {
  const P = d.position, I = d.index, triCount = I.length / 3
  const solidEnd = d.solidCount / 3
  const thinEnd = solidEnd + (d.thinCount ?? (I.length - d.solidCount)) / 3
  const regionOf = t => t < solidEnd ? 0 : t < thinEnd ? 1 : 2

  // Compute face plane & key (region * 6 + plane) per triangle.
  const faceKey = new Uint8Array(triCount)
  const facePlane = new Uint8Array(triCount)
  for (let t = 0; t < triCount; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2]
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const pl = dominantPlane(nx, ny, nz)
    facePlane[t] = pl
    faceKey[t] = regionOf(t) * 6 + pl
  }

  // Build vertex -> triangles adjacency for fast connected-chart BFS.
  const vCounts = new Int32Array(d.count + 1)
  for (let i = 0; i < I.length; i++) vCounts[I[i] + 1]++
  for (let i = 0; i < d.count; i++) vCounts[i + 1] += vCounts[i]
  const vTris = new Int32Array(I.length)
  const fill = vCounts.slice(0, d.count)
  for (let t = 0; t < triCount; t++) {
    vTris[fill[I[t * 3]]++] = t
    vTris[fill[I[t * 3 + 1]]++] = t
    vTris[fill[I[t * 3 + 2]]++] = t
  }

  // BFS charts: keep charts bounded in triangle count so curved stems split cleanly without distortion or self-overlap.
  const visited = new Uint8Array(triCount)
  const charts = []
  const queue = new Int32Array(triCount)
  const MAX_CHART_TRIS = 64

  for (let start = 0; start < triCount; start++) {
    if (visited[start]) continue
    const key = faceKey[start], pl = facePlane[start]
    let head = 0, tail = 0
    queue[tail++] = start; visited[start] = 1
    const tris = []
    while (head < tail) {
      const t = queue[head++]
      tris.push(t)
      if (tris.length >= MAX_CHART_TRIS) continue
      const base = t * 3
      for (let k = 0; k < 3; k++) {
        const v = I[base + k]
        for (let e = vCounts[v], ee = vCounts[v + 1]; e < ee; e++) {
          const nt = vTris[e]
          if (!visited[nt] && faceKey[nt] === key) {
            visited[nt] = 1
            queue[tail++] = nt
            if (tail >= MAX_CHART_TRIS) break
          }
        }
        if (tail >= MAX_CHART_TRIS) break
      }
    }
    // Project chart vertices and compute 2D bounding box; rotate 90° if tall so shelf packer packs tightly.
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity
    const localVerts = new Map()
    const pts = []
    for (let i = 0; i < tris.length; i++) {
      const base = tris[i] * 3
      for (let k = 0; k < 3; k++) {
        const vi = I[base + k]
        if (localVerts.has(vi)) continue
        const [u, v] = project(P, vi, pl)
        localVerts.set(vi, pts.length)
        pts.push([vi, u, v])
        if (u < minU) minU = u; if (u > maxU) maxU = u
        if (v < minV) minV = v; if (v > maxV) maxV = v
      }
    }
    let w = maxU - minU, h = maxV - minV, swap = false
    if (h > w) { swap = true; const tmp = w; w = h; h = tmp }
    charts.push({ tris, localVerts, pts, minU, minV, w: Math.max(w, 1e-5), h: Math.max(h, 1e-5), swap })
  }

  // Sort tallest charts first for shelf packing.
  charts.sort((a, b) => b.h - a.h || b.w - a.w)

  // Estimate upper bound on scale from total chart area + max chart dimension.
  let areaSum = 0, maxDim = 1e-5
  for (const c of charts) {
    areaSum += c.w * c.h
    if (c.w > maxDim) maxDim = c.w
    if (c.h > maxDim) maxDim = c.h
  }
  const usable = Math.max(16, size - gutter * 2)
  let hi = Math.min(usable / maxDim, Math.sqrt((usable * usable) / Math.max(areaSum, 1e-9)))
  let lo = 0, bestScale = 0, bestPlace = null

  // Ensure lower bound fits; shrink if lots of tiny charts need gutter space.
  let testScale = hi * 0.5
  while (testScale > 1e-6 && !packShelf(charts, size, gutter, testScale)) testScale *= 0.5
  bestScale = testScale
  bestPlace = packShelf(charts, size, gutter, bestScale)
  lo = bestScale
  for (let it = 0; it < 10; it++) {
    const mid = (lo + hi) * 0.5
    const p = packShelf(charts, size, gutter, mid)
    if (p) { lo = mid; bestScale = mid; bestPlace = p } else hi = mid
  }

  // Fallback if extremely high chart count overflows even at tiny scale: reduce gutter to 1.
  if (!bestPlace) {
    gutter = 1
    bestScale = Math.min(size / maxDim, Math.sqrt((size * size * 0.25) / Math.max(areaSum, 1e-9)))
    while (bestScale > 1e-8 && !(bestPlace = packShelf(charts, size, gutter, bestScale))) bestScale *= 0.5
  }

  // Emit seam-split vertex buffer and UV coordinates.
  let outVertCount = 0
  for (const c of charts) outVertCount += c.pts.length
  const vertexMap = new Int32Array(outVertCount)
  const uv = new Float32Array(outVertCount * 2)
  const outIndex = new Uint32Array(I.length)
  let vCursor = 0, filledPixels = 0

  for (let ci = 0; ci < charts.length; ci++) {
    const c = charts[ci], pl = bestPlace ? bestPlace[ci] : { x: 1, y: 1, w: 1, h: 1 }
    const baseV = vCursor
    filledPixels += pl.w * pl.h
    for (let k = 0; k < c.pts.length; k++) {
      const [origV, pu, pv] = c.pts[k]
      const lu = c.swap ? (pv - c.minV) : (pu - c.minU)
      const lv = c.swap ? (pu - c.minU) : (pv - c.minV)
      vertexMap[vCursor] = origV
      uv[vCursor * 2] = clamp((pl.x + lu * bestScale) / size, 0, 1)
      uv[vCursor * 2 + 1] = clamp((pl.y + lv * bestScale) / size, 0, 1)
      vCursor++
    }
    for (let ti = 0; ti < c.tris.length; ti++) {
      const t = c.tris[ti], tb = t * 3
      outIndex[tb] = baseV + c.localVerts.get(I[tb])
      outIndex[tb + 1] = baseV + c.localVerts.get(I[tb + 1])
      outIndex[tb + 2] = baseV + c.localVerts.get(I[tb + 2])
    }
  }

  return {
    count: outVertCount,
    index: outIndex,
    uv,
    vertexMap,
    chartCount: charts.length,
    coverage: Math.min(1, filledPixels / (size * size)),
    size,
  }
}

/** Deterministic subtle organic surface grain at world position p (matches the shader's micro-detail). */
function grain(px, py, pz, H) {
  const s = 26 / Math.max(0.2, H)
  const a = Math.sin(px * s * 1.7 + py * s * 2.3) * Math.cos(pz * s * 1.9 - py * s * 1.1)
  const b = Math.sin((px - pz) * s * 4.1 + py * s * 3.7)
  return a * 0.65 + b * 0.35
}

/** 4-pixel neighbor dilation over empty texels so mipmaps never bleed black across UV chart gutters. */
function dilate(maps, mask, size, passes = 4) {
  const total = size * size
  let cur = mask
  for (let pass = 0; pass < passes; pass++) {
    const next = new Uint8Array(cur)
    for (let y = 0; y < size; y++) {
      const row = y * size
      for (let x = 0; x < size; x++) {
        const idx = row + x
        if (cur[idx]) continue
        let found = -1
        if (x > 0 && cur[idx - 1]) found = idx - 1
        else if (x + 1 < size && cur[idx + 1]) found = idx + 1
        else if (y > 0 && cur[idx - size]) found = idx - size
        else if (y + 1 < size && cur[idx + size]) found = idx + size
        else if (x > 0 && y > 0 && cur[idx - size - 1]) found = idx - size - 1
        else if (x + 1 < size && y > 0 && cur[idx - size + 1]) found = idx - size + 1
        else if (x > 0 && y + 1 < size && cur[idx + size - 1]) found = idx + size - 1
        else if (x + 1 < size && y + 1 < size && cur[idx + size + 1]) found = idx + size + 1
        if (found >= 0) {
          next[idx] = 1
          const dst = idx * 4, src = found * 4
          for (let m = 0; m < maps.length; m++) {
            const buf = maps[m]
            buf[dst] = buf[src]; buf[dst + 1] = buf[src + 1]; buf[dst + 2] = buf[src + 2]; buf[dst + 3] = buf[src + 3]
          }
        }
      }
    }
    cur = next
    let anyEmpty = false
    for (let i = 0; i < total; i++) if (!cur[i]) { anyEmpty = true; break }
    if (!anyEmpty) break
  }
}

/**
 * bakePBR(meshData, unwrapped, options) -> Promise<{ size, baseColor, emissive, orm, normal, hasEmissive, pngs }>.
 * Rasterizes vertex ink, glow, skin and micro-detail into UV-space PBR texture maps (BaseColor+AO sRGB,
 * Emissive sRGB, glTF ORM linear, and optional tangent-space Normal map) and encodes them to PNG.
 */
export async function bakePBR(d, unwrapped, { size = unwrapped.size ?? 1024, normalMap = true } = {}) {
  const N = size * size
  const baseColor = new Uint8Array(N * 4)
  const emissive = new Uint8Array(N * 4)
  const orm = new Uint8Array(N * 4)
  const normal = normalMap ? new Uint8Array(N * 4) : null
  const mask = new Uint8Array(N)

  // Neutral defaults for any untouched gutter pixels.
  for (let i = 0; i < N; i++) {
    const o = i * 4
    baseColor[o] = 28; baseColor[o + 1] = 28; baseColor[o + 2] = 28; baseColor[o + 3] = 255
    emissive[o + 3] = 255
    orm[o] = 255; orm[o + 1] = 175; orm[o + 2] = 0; orm[o + 3] = 255
    if (normal) { normal[o] = 128; normal[o + 1] = 128; normal[o + 2] = 255; normal[o + 3] = 255 }
  }

  const I = unwrapped.index, UV = unwrapped.uv, VM = unwrapped.vertexMap
  const P = d.position, Ink = d.ink, Glow = d.glow, Skin = d.skin
  const H = Math.max(0.2, d.height || 1)
  let hasEmissive = false

  // Note: glTF UV v=0 is top of image (image row 0) when flipY=false, OR standard Three.js DataTexture/Canvas uses flipY=true.
  // In GLTFExporter, DataTexture has flipY=false by default: v=0 maps to y=0 (top row), v=1 maps to y=height-1 (bottom row).
  // Wait: let's follow standard glTF UV convention directly: y = Math.floor((1 - v) * (size - 1)) when flipY=true, or y = v * (size - 1) when flipY=false!
  // Using y = (1 - v) * (size - 1) matches standard PNG top-down layout (OBJ, FBX, Blender, Unity, Godot, Unreal, AND Three.js flipY=true)!
  const triCount = I.length / 3
  for (let t = 0; t < triCount; t++) {
    const ia = I[t * 3], ib = I[t * 3 + 1], ic = I[t * 3 + 2]
    const oa = VM[ia], ob = VM[ib], oc = VM[ic]
    const ax = UV[ia * 2] * (size - 1), ay = (1 - UV[ia * 2 + 1]) * (size - 1)
    const bx = UV[ib * 2] * (size - 1), by = (1 - UV[ib * 2 + 1]) * (size - 1)
    const cx = UV[ic * 2] * (size - 1), cy = (1 - UV[ic * 2 + 1]) * (size - 1)

    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx)))
    const maxX = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx)))
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy)))
    const maxY = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy)))

    const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    const degenerate = Math.abs(denom) < 1e-6

    // Pre-fetch per-corner linear attributes.
    const inkA = oa * 4, inkB = ob * 4, inkC = oc * 4
    const pA = oa * 3, pB = ob * 3, pC = oc * 3

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let w0, w1, w2
        if (degenerate) {
          w0 = 1 / 3; w1 = 1 / 3; w2 = 1 / 3
        } else {
          const px = x + 0.5, py = y + 0.5
          w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / denom
          w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / denom
          w2 = 1 - w0 - w1
          // Slightly conservative triangle coverage (-0.02) catches thin/sliver triangles cleanly.
          if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue
          w0 = clamp(w0); w1 = clamp(w1); w2 = clamp(w2)
          const ws = w0 + w1 + w2 || 1
          w0 /= ws; w1 /= ws; w2 /= ws
        }

        const idx = y * size + x
        mask[idx] = 1
        const o = idx * 4

        // Interpolate world pos for subtle micro-grain.
        const wx = P[pA] * w0 + P[pB] * w1 + P[pC] * w2
        const wy = P[pA + 1] * w0 + P[pB + 1] * w1 + P[pC + 1] * w2
        const wz = P[pA + 2] * w0 + P[pB + 2] * w1 + P[pC + 2] * w2
        const gr = grain(wx, wy, wz, H)

        // Albedo (ink linear = (ink/255)^2, darkened by AO, encoded sRGB).
        const ao = (Ink[inkA + 3] * w0 + Ink[inkB + 3] * w1 + Ink[inkC + 3] * w2) / 255
        const shade = (0.45 + 0.55 * ao) * (1 + gr * 0.045)
        for (let c = 0; c < 3; c++) {
          const lin = (((Ink[inkA + c] / 255) ** 2) * w0 + ((Ink[inkB + c] / 255) ** 2) * w1 + ((Ink[inkC + c] / 255) ** 2) * w2) * shade
          baseColor[o + c] = byte(toSRGB(clamp(lin, 0, 1)))
        }
        baseColor[o + 3] = 255

        // Emissive (glow linear = (glow/255)^2 * strength, slightly lifted for non-bloom viewers, encoded sRGB).
        const gStr = (Glow[inkA + 3] * w0 + Glow[inkB + 3] * w1 + Glow[inkC + 3] * w2) / 255
        if (gStr > 0.02) {
          hasEmissive = true
          const boost = Math.min(1.4, gStr * 1.25)
          for (let c = 0; c < 3; c++) {
            const lin = (((Glow[inkA + c] / 255) ** 2) * w0 + ((Glow[inkB + c] / 255) ** 2) * w1 + ((Glow[inkC + c] / 255) ** 2) * w2) * boost
            emissive[o + c] = byte(toSRGB(clamp(lin, 0, 1)))
          }
        } else {
          emissive[o] = 0; emissive[o + 1] = 0; emissive[o + 2] = 0
        }
        emissive[o + 3] = 255

        // ORM (glTF metallic-roughness-occlusion packed: R=AO, G=Roughness, B=Metallic).
        const gloss = (Skin[inkA + 1] * w0 + Skin[inkB + 1] * w1 + Skin[inkC + 1] * w2) / 255
        const pearl = (Skin[inkA + 2] * w0 + Skin[inkB + 2] * w1 + Skin[inkC + 2] * w2) / 255
        orm[o] = byte(clamp(ao, 0, 1))
        orm[o + 1] = byte(clamp(0.82 - 0.66 * gloss - gr * 0.03, 0.06, 0.98))
        orm[o + 2] = byte(clamp(0.55 * pearl, 0, 1))
        orm[o + 3] = 255

        // Subtle organic tangent-space normal perturbation.
        if (normal) {
          const eps = H * 0.008
          const gx = (grain(wx + eps, wy, wz, H) - gr) * 0.32
          const gy = (grain(wx, wy + eps, wz, H) - gr) * 0.32
          const len = Math.hypot(gx, gy, 1)
          normal[o] = byte((gx / len) * 0.5 + 0.5)
          normal[o + 1] = byte((gy / len) * 0.5 + 0.5)
          normal[o + 2] = byte((1 / len) * 0.5 + 0.5)
          normal[o + 3] = 255
        }
      }
    }
  }

  const mapList = normal ? [baseColor, emissive, orm, normal] : [baseColor, emissive, orm]
  dilate(mapList, mask, size, 4)

  const [baseColorPng, emissivePng, ormPng, normalPng] = await Promise.all([
    encodePNG(baseColor, size, size),
    hasEmissive ? encodePNG(emissive, size, size) : Promise.resolve(null),
    encodePNG(orm, size, size),
    normal ? encodePNG(normal, size, size) : Promise.resolve(null),
  ])

  return {
    size,
    baseColor,
    emissive,
    orm,
    normal,
    hasEmissive,
    pngs: { baseColor: baseColorPng, emissive: emissivePng, orm: ormPng, normal: normalPng },
  }
}
