// What a hologram is drawn on when the plant's own surface will not do: its edges, its points, or blocks. Three-free, mesh data in
// and mesh data out. Every vertex keeps its plant's attributes (pivot, sway, growth), so what is made here sways, breathes and grows
// with the plant. Each result carries `holo`, four numbers per vertex, for the shaders in src/three/holo-paint.js.
import { lighten } from '../core/budget.js'

const FOUR = ['ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper']
/** Room for n vertices, and copy(from, to). */
function room(d, n) {
  const o = { ...d, count: n, position: new Float32Array(n * 3), normal: new Float32Array(n * 3), holo: new Float32Array(n * 4), index: null }, has = FOUR.filter(k => d[k])
  for (const k of has) o[k] = new d[k].constructor(n * 4)
  for (const k of ['uv', 'tangent', 'atlas', 'lenses', 'limbs', 'cards']) delete o[k]
  return { o, copy(a, b) { for (let c = 0; c < 3; c++) { o.position[b * 3 + c] = d.position[a * 3 + c]; o.normal[b * 3 + c] = d.normal[a * 3 + c] } for (const k of has) for (let c = 0; c < 4; c++) o[k][b * 4 + c] = d[k][a * 4 + c] } }
}
const close = (o, index) => Object.assign(o, { index, solidCount: 0, thinCount: index.length, glassCount: 0, triangles: index.length / 3 })
const hash = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x = Math.imul(x ^ x >>> 13, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296 }

/**
 * cageOf(meshData, { triangles: 5200 }) -> the plant as a coarser cage of separate triangles whose edges can be drawn.
 * holo: x, y, z how far from the edge across from each corner (0 on the edge, 1 at the corner; 2 more where that edge is only
 * the diagonal of a flat four-sided face, which nobody wants to see), w a number of its own per face.
 */
export function cageOf(d, { triangles = 5200 } = {}) {
  let s = d; try { s = lighten(d, triangles) } catch { /* what cannot be thinned is drawn as it is */ }
  const I = s.index, P = s.position, n = I.length / 3, { o, copy } = room(s, n * 3)
  // Two triangles that share an edge and lie flat are one face: found by the places of the two ends.
  const box = Math.max(...[0, 1, 2].map(a => s.max[a] - s.min[a])) || 1, name = v => `${Math.round(P[v * 3] / box * 2e4)},${Math.round(P[v * 3 + 1] / box * 2e4)},${Math.round(P[v * 3 + 2] / box * 2e4)}`
  const ids = new Map(), at = new Uint32Array(s.count); for (let i = 0; i < s.count; i++) { const k = name(i); let q = ids.get(k); if (q === undefined) ids.set(k, q = ids.size); at[i] = q }
  const len = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), face = new Float32Array(n * 3), longest = new Uint8Array(n), edges = new Map()
  for (let t = 0; t < n; t++) {
    const v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], e1 = [0, 1, 2].map(c => P[v[1] * 3 + c] - P[v[0] * 3 + c]), e2 = [0, 1, 2].map(c => P[v[2] * 3 + c] - P[v[0] * 3 + c])
    const N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...N) || 1; face.set(N.map(x => x / l), t * 3)
    const L = [len(v[1], v[2]), len(v[2], v[0]), len(v[0], v[1])], k = L.indexOf(Math.max(...L)); longest[t] = k
    for (let j = 0; j < 3; j++) { const a = at[v[(j + 1) % 3]], b = at[v[(j + 2) % 3]], key = a < b ? a * 4194304 + b : b * 4194304 + a; const q = edges.get(key); if (q) q.push(t, j); else edges.set(key, [t, j]) }
  }
  const hide = new Uint8Array(n), group = new Int32Array(n).fill(-1)
  for (const q of edges.values()) if (q.length === 4) {
    const [a, i, b, j] = q; if (longest[a] !== i || longest[b] !== j) continue
    if (Math.abs(face[a * 3] * face[b * 3] + face[a * 3 + 1] * face[b * 3 + 1] + face[a * 3 + 2] * face[b * 3 + 2]) > 0.8) { hide[a] |= 1 << i; hide[b] |= 1 << j; group[a] = group[b] = Math.min(a, b) }
  }
  for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) { const v = t * 3 + j, h = v * 4; copy(I[v], v); for (let c = 0; c < 3; c++) o.holo[h + c] = (c === j ? 1 : 0) + (hide[t] >> c & 1 ? 2 : 0); o.holo[h + 3] = hash(group[t] < 0 ? t : group[t]) }
  const index = new Uint32Array(n * 3); for (let i = 0; i < index.length; i++) index[i] = i
  return close(o, index)
}

/**
 * pointsOf(meshData, { count: 26000 }) -> dots taken evenly from the surface, as little squares that the shader turns to the eye.
 * holo: x, y the corner of the square (-1 or 1), z its size (0.6 .. 1.4), w a number of its own.
 */
export function pointsOf(d, { count = 26000 } = {}) {
  const I = d.index, P = d.position, n = I.length / 3, sums = new Float64Array(n + 1)
  for (let t = 0; t < n; t++) { const [a, b, c] = [I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3], x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2]; sums[t + 1] = sums[t] + Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) }
  const m = Math.min(count, n * 3), { o, copy } = room(d, m * 4), index = new Uint32Array(m * 6), step = sums[n] / m; let t = 0
  for (let i = 0; i < m; i++) {
    const s = (i + hash(i)) * step; while (t < n - 1 && sums[t + 1] < s) t++
    // A place on the triangle, but the sway and the pivot of its nearest corner: those are packed and cannot be mixed.
    const u = Math.sqrt(hash(i * 3 + 1)), w = hash(i * 3 + 2), k = [1 - u, u * (1 - w), u * w], v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], near = v[k.indexOf(Math.max(...k))], at = [0, 1, 2].map(c => P[v[0] * 3 + c] * k[0] + P[v[1] * 3 + c] * k[1] + P[v[2] * 3 + c] * k[2])
    for (let c = 0; c < 4; c++) { const q = i * 4 + c; copy(near, q); o.position.set(at, q * 3); o.holo.set([c & 1 ? 1 : -1, c & 2 ? 1 : -1, 0.6 + 0.8 * hash(i * 7 + 5) ** 2, hash(i * 5 + 3)], q * 4) }
    index.set([0, 1, 2, 2, 1, 3].map(c => i * 4 + c), i * 6)
  }
  return close(o, index)
}

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
/**
 * voxelsOf(meshData, { blocks: 40, most: 9000 }) -> the plant built of cubes, about `blocks` along its longest side. A cube takes
 * the colour, sway and pivot of the surface in it. holo: x, y where on its side of the cube (-1..1), z when it is laid (0 first .. 1),
 * w a number of its own.
 */
export function voxelsOf(d, { blocks = 40, most = 9000 } = {}) {
  const I = d.index, P = d.position, size = Math.max(...[0, 1, 2].map(a => d.max[a] - d.min[a])) || 1; let cells, s
  for (let n = blocks; ; n = Math.floor(n * 0.86)) {
    s = size / n; cells = new Map(); const W = 1024
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], e = (p, q) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]), m = Math.max(1, Math.min(200, Math.ceil(Math.max(e(a, b), e(b, c), e(c, a)) / s * 1.6)))
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
        const u = i / m, v = j / m, w = 1 - u - v, q = [0, 1, 2].map(k => Math.min(W - 1, Math.max(0, Math.floor((P[a * 3 + k] * w + P[b * 3 + k] * u + P[c * 3 + k] * v - d.min[k]) / s)))), key = (q[1] * W + q[2]) * W + q[0]
        if (!cells.has(key)) cells.set(key, { q, v: w >= u && w >= v ? a : u >= v ? b : c })
      }
    }
    if (cells.size <= most || n < 12) break
  }
  const has = (x, y, z) => cells.has((y * 1024 + z) * 1024 + x), list = [...cells.values()], faces = list.map(({ q }) => SIDES.filter(([x, y, z]) => !has(q[0] + x, q[1] + y, q[2] + z))), m = faces.reduce((n, f) => n + f.length, 0)
  const { o, copy } = room(d, m * 4), index = new Uint32Array(m * 6), high = (d.max[1] - d.min[1]) / s || 1; let n = 0
  list.forEach(({ q, v }, i) => {
    const mid = q.map((x, k) => d.min[k] + (x + 0.5) * s), order = Math.min(1, q[1] / high * 0.86 + hash(i) * 0.14), own = hash(i * 3 + 1)
    for (const N of faces[i]) {
      const U = N[0] ? [0, 1, 0] : N[1] ? [0, 0, 1] : [1, 0, 0], V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]]
      for (let c = 0; c < 4; c++) { const a = c & 1 ? 1 : -1, b = c & 2 ? 1 : -1, w = n * 4 + c; copy(v, w); for (let k = 0; k < 3; k++) { o.position[w * 3 + k] = mid[k] + (N[k] + U[k] * a + V[k] * b) * s / 2; o.normal[w * 3 + k] = N[k] } o.holo.set([a, b, order, own], w * 4) }
      index.set([0, 1, 2, 2, 1, 3].map(c => n * 4 + c), n * 6); n++
    }
  })
  return Object.assign(close(o, index), { voxel: s, cubes: list.length })
}
