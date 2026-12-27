// The regular solids of four and more dimensions. In 4D there are six: two more than anyone expects. From five up only three:
// the simplex, the cube and its dual. Each comes as { dims, points, edges, faces?, cells? }, corners on the unit sphere.
import { addN, distN, dotN, normN } from './nd.js'

const PHI = (1 + Math.sqrt(5)) / 2, { abs, max, min, sqrt } = Math
const signs = v => { let out = [[]]; for (const x of v) out = out.flatMap(p => x ? [[...p, x], [...p, -x]] : [[...p, 0]]); return out }
const EVEN = [[0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2], [1, 0, 3, 2], [1, 2, 0, 3], [1, 3, 2, 0], [2, 0, 1, 3], [2, 1, 3, 0], [2, 3, 0, 1], [3, 0, 2, 1], [3, 1, 0, 2], [3, 2, 1, 0]]
const ALL = (function perms(a) { return a.length < 2 ? [a] : a.flatMap((v, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [v, ...p])) })([0, 1, 2, 3])
const unique = list => { const seen = new Set(); return list.filter(p => { const k = p.map(v => (abs(v) < 1e-9 ? 0 : v).toFixed(5)).join(); return seen.has(k) ? false : seen.add(k) }) }
/** Every pair of corners at the least distance: the edges of any polytope whose edges are all alike. */
export function nearestEdges(points, eps = 1e-6) {
  let d = Infinity; const n = points.length; for (let i = 1; i < n; i++) d = min(d, distN(points[0], points[i]))
  const out = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (abs(distN(points[i], points[j]) - d) < eps * 10 + 1e-7) out.push([i, j]); return out
}
const make = (dims, list) => { const points = list.map(normN); return { dims, points, edges: nearestEdges(points) } }

/** The n-cube: 2^n corners, n 2^(n-1) edges. */
export function cube(n) { const k = 1 / sqrt(n), points = Array.from({ length: 1 << n }, (_, i) => Array.from({ length: n }, (_, a) => (i >> a & 1 ? k : -k))), edges = []; for (let i = 0; i < points.length; i++) for (let a = 0; a < n; a++) if (!(i >> a & 1)) edges.push([i, i | 1 << a]); return { dims: n, points, edges } }
/** Its dual: 2 n corners, one each way along every direction. */
export const orthoplex = n => make(n, Array.from({ length: 2 * n }, (_, i) => Array.from({ length: n }, (_, a) => a === i >> 1 ? (i & 1 ? -1 : 1) : 0)))
/** The simplex: n + 1 corners, all the same distance apart (a triangle, a tetrahedron, the 5-cell...). */
export function simplex(n) { const pts = [], k = n + 1; for (let i = 0; i < k; i++) { const p = []; for (let a = 1; a <= n; a++) p.push(i < a ? 1 / sqrt(a * (a + 1)) : i === a ? -a / sqrt(a * (a + 1)) : 0); pts.push(p) } return make(n, pts) }

const shape = {
  5: () => simplex(4), 8: () => cube(4), 16: () => orthoplex(4),
  // The 24-cell has no cousin in any other dimension: 24 octahedra, 24 corners, its own dual.
  24: () => make(4, unique(ALL.flatMap(p => signs([1, 1, 0, 0]).map(v => p.map(i => v[i]))))),
  600: () => make(4, unique([...signs([1, 1, 1, 1]).map(v => v.map(x => x / 2)), ...[0, 1, 2, 3].flatMap(i => [1, -1].map(s => [0, 1, 2, 3].map(a => a === i ? s : 0))), ...EVEN.flatMap(p => signs([PHI / 2, 0.5, 1 / (2 * PHI), 0]).map(v => p.map(i => v[i])))])),
  // Every corner of the 120-cell is the middle of one of the 600-cell's 600 tetrahedra.
  120: () => { const g = polytope(600); return { ...make(4, g.cells.map(c => c.reduce((s, i) => addN(s, g.points[i]), [0, 0, 0, 0]))), middles: g.points } },
}
const kept = new Map()
/** polytope(5 | 8 | 16 | 24 | 120 | 600): the regular 4D solid with that many cells. faces: rings of corners; cells: lists of corners; middles: the way each cell faces. */
export function polytope(cells) {
  if (kept.has(cells)) return kept.get(cells)
  const p = shape[cells](), n = p.points.length, near = Array.from({ length: n }, () => new Set()); for (const [a, b] of p.edges) { near[a].add(b); near[b].add(a) } p.near = near.map(s => [...s])
  if (cells === 600 || cells === 5 || cells === 16) { // made of tetrahedra: every four corners that are all neighbours
    p.cells = []; p.faces = []; for (const [a, b] of p.edges) for (const c of near[a]) if (c > b && near[b].has(c)) { p.faces.push([a, b, c]); for (const d of near[a]) if (d > c && near[b].has(d) && near[c].has(d)) p.cells.push([a, b, c, d]) }
  } else {
    // A cell is all corners furthest along one direction. The directions are the corners of the dual.
    const ways = p.middles ?? (cells === 8 ? orthoplex(4).points : unique([...orthoplex(4).points, ...cube(4).points]))
    p.cells = ways.map(w => { const h = p.points.map(q => dotN(q, w)), top = max(...h); return h.flatMap((v, i) => v > top - 1e-6 ? [i] : []) })
    // A face is what two neighbouring cells share.
    const faces = new Map(); for (let i = 0; i < p.cells.length; i++) { const A = new Set(p.cells[i]); for (let j = i + 1; j < p.cells.length; j++) { if (dotN(ways[i], ways[j]) < 0) continue; const f = p.cells[j].filter(v => A.has(v)); if (f.length > 2) faces.set(f.join(), f) } }
    p.faces = [...faces.values()].map(f => ring(f, near))
  }
  p.middles = p.cells.map(c => normN(c.reduce((s, i) => addN(s, p.points[i]), [0, 0, 0, 0]))); kept.set(cells, p); return p
}
/** Corners of a face in order round it. */
function ring(f, near) { const left = new Set(f), out = [f[0]]; left.delete(f[0]); while (left.size) { const n = [...left].find(v => near[out.at(-1)].has(v)); if (n === undefined) return f; out.push(n); left.delete(n) } return out }
/** corners - edges + faces - cells: 0 for every solid of 4D, as 2 is for every solid of ours (Euler). */
export const euler = p => p.points.length - p.edges.length + p.faces.length - p.cells.length

/** The 240 shortest steps of the E8 lattice, in eight dimensions: how the 240 balls that can touch one ball there are placed. */
export function rootsE8() {
  const out = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) for (const a of [1, -1]) for (const b of [1, -1]) out.push(Array.from({ length: 8 }, (_, k) => k === i ? a : k === j ? b : 0))
  for (let m = 0; m < 256; m++) { let odd = 0; for (let b = 0; b < 8; b++) odd ^= m >> b & 1; if (!odd) out.push(Array.from({ length: 8 }, (_, k) => m >> k & 1 ? -0.5 : 0.5)) } return out
}
/** The flat pictures of E8 with 30-fold symmetry (its Coxeter planes): [x, y] pairs of directions in 8D. k 0: the famous one of eight rings
 *  of thirty; k 1..3 the others. Found from E8's own symmetry, the product of its eight mirrors, not drawn. */
export function coxeterPlane(k = 0) {
  const S = [[1, -1, 0, 0, 0, 0, 0, 0], [0, 1, -1, 0, 0, 0, 0, 0], [0, 0, 1, -1, 0, 0, 0, 0], [0, 0, 0, 1, -1, 0, 0, 0], [0, 0, 0, 0, 1, -1, 0, 0], [0, 0, 0, 0, 0, 1, -1, 0], [0, 0, 0, 0, 0, 1, 1, 0], [-0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5]]
  const turn = v => { for (const a of S) v = addN(v, a, -dotN(v, a)); return v }, m = [1, 7, 11, 13][k], a = 2 * Math.PI * m / 30
  // The part of a vector that turns by 2 pi m / 30: average it against that turn over a whole round of thirty.
  let v = [0.31, 0.17, -0.23, 0.41, 0.07, -0.37, 0.29, 0.53], x = Array(8).fill(0), y = Array(8).fill(0), p = v
  for (let i = 0; i < 30; i++) { x = addN(x, p, Math.cos(a * i)); y = addN(y, p, Math.sin(a * i)); p = turn(p) }
  x = normN(x); y = normN(addN(y, x, -dotN(x, y))); return [x, y]
}
