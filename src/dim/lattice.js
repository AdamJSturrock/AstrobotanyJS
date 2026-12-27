// Quasicrystals: patterns that never repeat, yet are perfectly ordered, because they are thin slices of a perfectly regular lattice in
// five or six dimensions. A thin slab of that lattice is kept and its shadow thrown into our space.
import { dotN } from './nd.js'
const { ceil, cos, sin, sqrt, PI } = Math, PHI = (1 + sqrt(5)) / 2

/** The two flat shadows a five-dimensional cube corner has under fivefold turning: the tiling's own plane, and the plane across it. */
export const FIVE = { seen: [0, 1].map(k => Array.from({ length: 5 }, (_, i) => sqrt(2 / 5) * (k ? sin : cos)(2 * PI * i / 5))), across: [0, 1].map(k => Array.from({ length: 5 }, (_, i) => sqrt(2 / 5) * (k ? sin : cos)(4 * PI * i / 5))) }
/** The same in six dimensions, for the symmetry of an icosahedron: three directions seen, three across. */
export const SIX = (() => { const n = 1 / sqrt(2 * (1 + PHI * PHI)), v = [[1, PHI, 0], [-1, PHI, 0], [0, 1, PHI], [0, -1, PHI], [PHI, 0, 1], [PHI, 0, -1]], u = [[-PHI, 1, 0], [PHI, 1, 0], [0, -PHI, 1], [0, PHI, 1], [1, 0, -PHI], [1, 0, PHI]]; return { seen: [0, 1, 2].map(k => v.map(q => q[k] * n)), across: [0, 1, 2].map(k => u.map(q => q[k] * n)) } })()

/**
 * Tiles of a cut through the n-dimensional cube lattice (de Bruijn's grids): n families of evenly spaced lines (or planes), one per
 * direction; where `size` of them meet, there is one tile, and the numbers of the gaps round it are its corner in n dimensions.
 * Returns [{ corner: [n whole numbers], dirs: [i, j(, k)] }]: a tile's corners are corner + any of its directions.
 */
export function penroseTiles({ reach = 3, shift = [0.2, 0.2, 0.2, 0.2, 0.2] } = {}) {
  const e = Array.from({ length: 5 }, (_, i) => [cos(2 * PI * i / 5), sin(2 * PI * i / 5)]), out = []
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const D = e[i][0] * e[j][1] - e[i][1] * e[j][0]; for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
    const s = a - shift[i], t = b - shift[j], x = [(s * e[j][1] - t * e[i][1]) / D, (t * e[i][0] - s * e[j][0]) / D]; if (Math.hypot(...x) > reach + 0.3) continue
    out.push({ corner: e.map((v, k) => k === i ? a : k === j ? b : ceil(x[0] * v[0] + x[1] * v[1] + shift[k] - 1e-9)), dirs: [i, j] }) } }
  return out
}
/** Ammann's tiling: two kinds of golden brick that fill space without ever repeating, a slice of the six-dimensional cube lattice. */
export function ammannTiles({ reach = 1, shift = [0.11, 0.27, 0.43, 0.13, 0.31, 0.07], keep = () => true } = {}) {
  const e = SIX.seen[0].map((_, i) => { const v = SIX.seen.map(r => r[i]), l = Math.hypot(...v); return v.map(x => x / l) }), out = []
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let k = j + 1; k < 6; k++) {
    const [A, B, C] = [e[i], e[j], e[k]], X = [B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]], Y = [C[1] * A[2] - C[2] * A[1], C[2] * A[0] - C[0] * A[2], C[0] * A[1] - C[1] * A[0]], Z = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], D = dotN(A, X)
    for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) for (let c = -reach; c <= reach; c++) {
      const [s, t, u] = [a - shift[i], b - shift[j], c - shift[k]], x = [0, 1, 2].map(m => (X[m] * s + Y[m] * t + Z[m] * u) / D); if (!keep(x)) continue
      out.push({ corner: e.map((v, m) => m === i ? a : m === j ? b : m === k ? c : ceil(dotN(x, v) + shift[m] - 1e-9)), dirs: [i, j, k], at: x }) } }
  return out
}
/** The corners of a tile as points of the lattice, and their shadow: view is FIVE or SIX. */
export const cornersOf = t => Array.from({ length: 1 << t.dirs.length }, (_, m) => { const p = [...t.corner]; t.dirs.forEach((d, i) => { if (m >> i & 1) p[d]++ }); return p })
export const seen = (view, p) => view.seen.map(r => dotN(r, p)), across = (view, p) => view.across.map(r => dotN(r, p))
/** All lattice points of a five- or six-dimensional block whose shadow across falls inside the window(q): cut and project, the direct way. */
export function cutAndProject(view, reach, window) { const n = view.seen[0].length, out = [], p = Array(n).fill(-reach); for (;;) { if (window(across(view, p))) out.push([...p]); let i = 0; while (i < n && ++p[i] > reach) p[i++] = -reach; if (i === n) return out } }
