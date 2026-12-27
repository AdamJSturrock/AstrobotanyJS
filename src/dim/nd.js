// Points, turns, shadows and slices in any number of dimensions. A point is a plain array of numbers, as long as its space has directions.
const { abs, cos, hypot, sin, sqrt, PI } = Math
export const dotN = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
export const lenN = a => hypot(...a)
export const addN = (a, b, k = 1) => a.map((v, i) => v + b[i] * k)
export const mulN = (a, k) => a.map(v => v * k)
export const lerpN = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
export const normN = a => mulN(a, 1 / (lenN(a) || 1))
export const distN = (a, b) => sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0))
export const axisN = (n, i, k = 1) => Array.from({ length: n }, (_, j) => j === i ? k : 0)

/** Turn p by a in the plane of directions i and j. In n dimensions there are n (n - 1) / 2 such planes: 3 in our space, 6 in 4D, 10 in 5D. */
export function turnN(p, i, j, a) { const q = [...p], c = cos(a), s = sin(a); q[i] = p[i] * c - p[j] * s; q[j] = p[i] * s + p[j] * c; return q }
/** Several turns, one after another: [[i, j, angle], ...]. */
export const turnsN = (p, turns) => turns.reduce((q, [i, j, a]) => turnN(q, i, j, a), p)
/** An even random turn of n-space as rows of a matrix: random directions made square to one another. r() gives 0..1. */
export function randomTurn(n, r) {
  const rows = []; while (rows.length < n) { let v = Array.from({ length: n }, () => sqrt(-2 * Math.log(1 - r())) * cos(2 * PI * r())); for (const q of rows) v = addN(v, q, -dotN(v, q)); if (lenN(v) > 1e-3) rows.push(normN(v)) }
  return rows
}
export const applyN = (M, p) => M.map(row => dotN(row, p))

/** The shadow of p in the first `to` directions. eye 0: straight down (orthographic). eye e: seen from e away along each direction
 *  that is dropped, one after another, so what is nearer in it looks larger (perspective). */
export function projectN(p, to = 3, eye = 0) { let q = p; while (q.length > to) { const w = q[q.length - 1], k = eye ? eye / Math.max(eye - w, eye * 0.05) : 1; q = q.slice(0, -1).map(v => v * k) } return q }

/** Where the edge a-b crosses the space dot(p, normal) = d, or null. */
export function crossN(a, b, normal, d = 0) { const x = dotN(a, normal) - d, y = dotN(b, normal) - d; return x * y >= 0 || x === y ? null : lerpN(a, b, x / (x - y)) }

/** The section of an n-ball of radius r at distance h from its middle: a ball one dimension down, with this radius. 0 when missed. */
export const sliceBall = (r, h) => abs(h) >= r ? 0 : sqrt(r * r - h * h)

/** n directions as unlike each other as they can be made (they push apart), for forking. fixed: directions already taken. */
export function apart(n, dims, r, fixed = [], steps = 60) {
  let D = Array.from({ length: n }, () => normN(Array.from({ length: dims }, () => r() * 2 - 1)))
  for (let s = 0; s < steps; s++) D = D.map((d, i) => { let f = d.map(() => 0); for (const e of [...fixed, ...D.filter((_, j) => j !== i)]) { const v = addN(d, e, -1), l = lenN(v) + 1e-3; f = addN(f, v, 1 / l ** 3) } return normN(addN(d, f, 0.12)) })
  return D
}

/**
 * A plant's branching in n dimensions. Each branch forks into directions spread evenly round it in ALL n - 1 directions square to
 * it, so in 4D a fork can hold four branches all at the same angle to each other (three is the most our space allows).
 * grammar(depth, branch) -> { fork, angle, shrink } or null to stop. Returns branches [{ path: [point...], r: [radius...], depth, parent, end, tip }].
 */
export function branchN({ dims = 4, r, height = 1, radius = 0.05, steps = 7, up = 0.25, wander = 0.12, grammar }) {
  const out = [], go = (from, dir, len, rad, depth, parent) => {
    const rule = grammar(depth, { dir, len }), path = [from], R = [rad], thin = rule ? rule.taper ?? 0.72 : 0.25; let p = from, d = dir
    for (let i = 1; i <= steps; i++) { d = normN(addN(addN(d, Array.from({ length: dims }, () => (r() * 2 - 1)), wander / sqrt(steps)), axisN(dims, 1), up / steps * (depth ? 1 : 0.2))); p = addN(p, d, len / steps); path.push(p); R.push(rad * (1 + (thin - 1) * i / steps)) }
    const me = out.push({ path, r: R, depth, parent, dir: d, len, tip: !rule }) - 1; if (!rule) return
    // Directions round d, in the space square to it.
    for (const s of apart(rule.fork, dims, r, [], 30).map(s => normN(addN(s, d, -dotN(s, d))))) go(p, normN(addN(mulN(d, cos(rule.angle)), s, sin(rule.angle))), len * (rule.shrink ?? 0.72) * (0.85 + 0.3 * r()), rad * thin * (rule.thin ?? 0.8), depth + 1, me)
  }
  go(axisN(dims, 0, 0), axisN(dims, 1), height, radius, 0, -1); return out
}
