// Shapes with astronomically many corners in 8 to 32 dimensions, worked out exactly and only as far as they are drawn. No three.js.
//
// Take mirrors that all pass through one point, set so that they close up like a kaleidoscope. Put one point between them: its mirror
// images are the corners of a highly regular body, and two images across one mirror are joined by an edge (Wythoff's construction).
// In a block of n directions two such kaleidoscopes are easy to compute with:
//   A  the mirrors swap two directions: the images of a point are all orders of its numbers
//   B  they also flip signs: all orders with all signs
// so "folding" any point back between the mirrors is nothing but sorting (B: without the signs). A shape here has 1 to 4 such blocks.
// Seen along the right plane (the one Coxeter's element turns) a block shows its greatest symmetry: its directions stand fanned round
// a circle. The whole body is far too large to list, so we walk on it: from a corner along true edges to the same corner a turn further.
import { Rng } from '../core/rng.js'

const { abs, cos, hypot, max, min, PI, sin } = Math, TAU = PI * 2, gcd = (a, b) => b ? gcd(b, a % b) : a, neg = v => 0 - v, tidy = v => Math.round(v * 1e6) / 1e6 + 0 // neg never gives -0; tidy: the last digits of a cosine differ between machines
/** The dimensions a page may offer. Any whole number from 8 to 32 works. */
export const FOLD_DIMS = [8, 12, 16, 24, 32]
/** How many steps a block's turn takes to come round. */
const turnOf = b => b.type === 'A' ? b.n : 2 * b.n

/** Fold a point back between the mirrors of one block: sorted, largest first; for B without signs. Folding twice changes nothing. */
export const foldBlock = (type, x) => (type === 'B' ? x.map(abs) : [...x]).sort((a, b) => b - a)
/** The same for a whole point, block by block. */
export const foldPoint = (blocks, x) => blocks.flatMap(b => foldBlock(b.type, x.slice(b.at, b.at + b.n)))
/** How many corners and edges the whole body has, as text: they pass what a number can hold. */
export function foldCount(blocks) {
  let corners = 1n, degree = 0
  for (const b of blocks) {
    const many = new Map(); for (const v of b.values) many.set(v, (many.get(v) ?? 0) + 1); let c = 1n; for (let i = 2; i <= b.n; i++) c *= BigInt(i)
    for (const m of many.values()) for (let i = 2; i <= m; i++) c /= BigInt(i)
    if (b.type === 'B') c *= 2n ** BigInt(b.n - (many.get(0) ?? 0))
    const list = [...many]; for (let i = 0; i + 1 < list.length; i++) degree += list[i][1] * list[i + 1][1] * (b.type === 'B' && list[i + 1][0] === 0 ? 2 : 1); if (b.type === 'B' && !many.has(0)) degree += list.at(-1)[1]
    corners *= c
  }
  return { corners: String(corners), edges: String(corners * BigInt(degree) / 2n), degree }
}

/** Every corner one edge away from x: [{ x, kind }]. Two coordinates may change places when their numbers stand next to each other in the seed's order; B also flips its smallest. */
export function foldNear(blocks, x) {
  const out = []; let kind = 0
  for (const { type, n, at, steps } of blocks) {
    const size = i => type === 'B' ? abs(x[at + i]) : x[at + i]
    for (let s = 0; s + 1 < steps.length; s++, kind++) for (let i = 0; i < n; i++) if (size(i) === steps[s]) for (let j = 0; j < n; j++) if (size(j) === steps[s + 1]) for (const e of steps[s + 1] === 0 && type === 'B' ? [1, -1] : [1]) {
      const y = [...x], a = x[at + i], b = x[at + j]; if (type === 'A') { y[at + i] = b; y[at + j] = a } else { y[at + i] = a < 0 ? neg(abs(b)) : abs(b); y[at + j] = (b || e) < 0 ? neg(abs(a)) : abs(a) } out.push({ x: y, kind })
    }
    if (type === 'B' && steps.at(-1) > 0) { for (let i = 0; i < n; i++) if (size(i) === steps.at(-1)) { const y = [...x]; y[at + i] = neg(y[at + i]); out.push({ x: y, kind }) } kind++ }
  }
  return out
}
/** Along true edges from corner a to corner b. Each step gains on b, and one that does always exists: the body is convex and b is its furthest point in b's own direction. */
export function foldPath(blocks, a, b) {
  const path = [a], kinds = [], to = y => y.reduce((s, v, i) => s + v * b[i], 0); let x = a, d = to(x)
  while (x.some((v, i) => v !== b[i])) { let best = null, m = d + 1e-9; for (const q of foldNear(blocks, x)) { const e = to(q.x); if (e > m) { m = e; best = q } } if (!best) break; x = best.x; d = m; path.push(x); kinds.push(best.kind) }
  return { path, kinds }
}
/** The corner furthest along direction d: give the largest number to the largest coordinate, and so on. The fold, run backwards. */
export function foldFar(blocks, d) {
  const x = new Array(d.length); for (const { type, n, at, values } of blocks) { const o = Array.from({ length: n }, (_, i) => i).sort((i, j) => (type === 'B' ? abs(d[at + j]) - abs(d[at + i]) : d[at + j] - d[at + i]) || i - j); o.forEach((i, k) => { x[at + i] = type === 'B' && d[at + i] < 0 ? neg(values[k]) : values[k] }) }
  return x
}
/** One step of the symmetry seen from the front: a true symmetry of the body, which turns its shadow by 1 / `fold` of a circle. */
export function foldTurn(blocks, x, fold) {
  let y = x; for (const b of blocks) for (let k = turnOf(b) / fold; k > 0; k--) { const z = [...y]; for (let i = 1; i < b.n; i++) z[b.at + i] = y[b.at + i - 1]; z[b.at] = b.type === 'B' ? neg(y[b.at + b.n - 1]) : y[b.at + b.n - 1]; y = z }
  return y
}
/** The shadow of x: [x, y] in the plane of most symmetry, [z, w] in the next one, and `deep`: how far out it is in that next plane, which the symmetry leaves alone. */
export function foldSee(blocks, x) {
  let a = 0, b = 0, c = 0, d = 0, deep = 0
  for (const { type, n, at, weight, shift } of blocks) { const step = type === 'A' ? TAU / n : PI / n, m = type === 'A' ? 2 : 3; let e = 0, f = 0; for (let i = 0; i < n; i++) { const t = i * step, v = x[at + i] * weight; a += v * cos(t + shift); b += v * sin(t + shift); e += v * cos(m * t + shift); f += v * sin(m * t + shift) } c += e; d += f; deep += hypot(e, f) }
  return [a, b, c, d, deep]
}

/** Every way to share `dims` out over blocks so that their turns agree: [[{ type, n }...], fold]. */
function layouts(dims) {
  const out = []; const go = (left, most, list) => {
    if (!left) { const f = list.map(turnOf).reduce(gcd); if (f <= 16) out.push([list, f]); return } if (list.length === 4) return
    for (let n = min(16, left, most[0]); n >= 3; n--) for (const type of ['A', 'B']) if (n < most[0] || type >= most[1]) go(left - n, [n, type], [...list, { type, n }])
  }
  go(dims, [16, 'A'], []); const best = min(4, max(...out.map(l => l[1]))); return out.filter(l => l[1] >= best) // 17 and a few more cannot do better than twice round
}
const kept = new Map()
/**
 * foldShape({ seed, dims }) -> the shadow of one body of 8 to 32 dimensions, ready to grow on:
 *   points   [x, y, z, w] each, the rim at distance 1 from the middle in x and y (the front view); z and w lie in the next plane
 *   high     the same corners as they really are, `dims` numbers each       deep: 0..1 a corner, how far out it is in the next plane
 *   edges    [a, b, kind]; edges of one kind cross mirrors of one kind      rings: closed walks round the middle, outermost first (the rim)
 *   spokes   walks between rings       faces: flat sides of the body, as rings of corners
 *   fold     how many times the front view repeats round its middle; every part of the lists comes in full sets of `fold`
 *   whole    { corners, edges } of the entire body, as text
 * corners, edges, faces: the most to return. rings: how many walks round (3). blocks: [{ type: 'A' | 'B', n }] to choose them yourself.
 * Plain data, the same for the same options, whatever machine.
 */
export function foldShape({ seed = 1, dims = 16, corners = 260, edges = 420, faces = 48, rings = 3, blocks: given = null } = {}) {
  // A body whose walks are too long to fit, or that has next to no corners, is drawn again: a few tries, always the same ones.
  let best = null; for (let k = 0; k < (given ? 1 : 8); k++) { const s = draw({ seed: k ? `${seed}+${k}` : seed, dims, corners, edges, faces, rings, given }), full = s.rings.length + (s.faces.length ? 1 : 0); if (!best || full > best.full) best = { s, full }; if (full > min(rings, 3)) break }
  return { ...best.s, seed }
}
function draw({ seed, dims, corners, edges, faces, rings, given }) {
  if (!given && !(Number.isInteger(dims) && dims >= 8 && dims <= 32)) throw new Error(`A fold has 8 to 32 dimensions, not ${dims}.`)
  const r = new Rng(`fold/${seed}/${given ? JSON.stringify(given) : dims}`), all = given ? null : kept?.get(dims) ?? layouts(dims); if (all) kept?.set(dims, all)
  // First how often it repeats, then the blocks: else the commonest numbers would always win.
  const folds = all && [...new Set(all.map(l => l[1]))].sort((a, b) => a - b), fold = given ? given.map(turnOf).reduce(gcd) : r.pick(folds), list = given ?? r.pick(all.filter(l => l[1] === fold))[0]; let at = 0
  const blocks = list.map(({ type, n, values }) => {
    if (!values) {
      // Which mirrors move the point: a few only. Each is a drop in its list of numbers.
      const drops = new Set(), many = r.int(list.length > 1 ? 1 : 2, list.length > 2 ? 1 : fold > 10 ? 2 : 3); while (drops.size < min(many, n - 1)) drops.add(r.int(1, type === 'B' ? n : n - 1)); let v = 0; values = new Array(n)
      for (let i = n; i > 0; i--) { if (drops.has(i)) v += r.pick([1, 1, 1.5, 2, 0.6]); values[i - 1] = v } const mid = type === 'A' ? values.reduce((a, b) => a + b) / n : 0; values = values.map(x => x - mid)
    }
    const b = { type, n, at, values, steps: [...new Set(values)], weight: 1, shift: 0 }; at += n; return b
  })
  blocks.forEach((b, i) => { b.weight = (i ? r.range(0.35, 1) : 1) / (hypot(...foldSee([b], foldFar([{ ...b, at: 0 }], Array.from({ length: b.n }, (_, k) => cos(k * (b.type === 'A' ? TAU : PI) / b.n + 0.01))).reduce((x, v, k) => { x[b.at + k] = v; return x }, new Array(at).fill(0))).slice(0, 2)) || 1); b.shift = i ? r.pick([0, 0.5, r.next()]) * TAU / turnOf(b) : 0 })
  const see = x => foldSee(blocks, x), out = [], ids = new Map(), E = new Map(), F = [], id = x => { const k = x.join(); let i = ids.get(k); if (i === undefined) { i = out.push(x) - 1; ids.set(k, i) } return i }, room = (p, e, share = 1) => out.length + p <= corners * share && E.size + e <= edges * share
  const join = (a, b, kind) => { if (a !== b) { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!E.has(k)) E.set(k, [min(a, b), max(a, b), kind]) } }
  /** A walk and its copies all round. closed: each copy runs on into the next. */
  const lay = ({ path, kinds }, closed) => { const walks = []; let q = path; for (let k = 0; k < fold; k++) { const w = q.map(id); kinds.forEach((c, i) => join(w[i], w[i + 1], c)); walks.push(w); q = q.map(x => foldTurn(blocks, x, fold)) } return closed ? walks.flatMap(w => w.slice(0, -1)) : walks }
  const fits = (n, share) => room(n * fold, n * fold, share), walk = (a, b) => foldPath(blocks, a, b), round = x => walk(x, foldTurn(blocks, x, fold))
  // The rim: the furthest corner in every direction of the front view, one after another. A direction in the plane is a point like any other.
  const plane = t => blocks.flatMap(b => Array.from({ length: b.n }, (_, i) => b.weight * cos(i * (b.type === 'A' ? TAU : PI) / b.n + b.shift - t))), first = foldFar(blocks, plane(0.0137)), rim = { path: [first], kinds: [] }
  const end = foldTurn(blocks, first, fold); for (let i = 1; i <= 64; i++) { const x = i === 64 ? end : foldFar(blocks, plane(0.0137 + i / 64 * TAU / fold)), w = walk(rim.path.at(-1), x); rim.path.push(...w.path.slice(1)); rim.kinds.push(...w.kinds) }
  const loops = [lay(rim, true)], starts = [first], spokes = [], far = max(...rim.path.map(x => hypot(...see(x).slice(0, 2)))) || 1
  // Further in: corners drawn at random, one for each distance from the middle, walked once round, and tied to the ring outside them.
  const any = () => { const d = Array.from({ length: at }, () => r.next() * 2 - 1); return foldFar(blocks, d) }, pool = Array.from({ length: 80 }, any).map(x => ({ x, d: hypot(...see(x).slice(0, 2)) / far })).filter(q => q.d < 0.93).map(q => ({ ...q, w: round(q.x) }))
  for (let i = 1; i < rings; i++) {
    const want = 1 - i / rings + r.range(-0.08, 0.08), next = pool.filter(q => fits(q.w.kinds.length, 0.6) && !ids.has(q.x.join())).sort((a, b) => abs(a.d - want) * 24 + a.w.kinds.length * fold / 16 - abs(b.d - want) * 24 - b.w.kinds.length * fold / 16)[0]; if (!next) continue
    let best = null; const from = starts.at(-1); let y = next.x; for (let k = 0; k < fold; k++) { const w = walk(from, y); if (!best || w.kinds.length < best.kinds.length) best = w; y = foldTurn(blocks, y, fold) }
    if (!fits(next.w.kinds.length + best.kinds.length, 0.75)) continue // never a ring that hangs on nothing
    loops.push(lay(next.w, true)); spokes.push(...lay(best, false)); starts.push(next.x)
  }
  // Flat sides: two mirrors of one chamber take turns until the corner is back where it began.
  const sides = []; for (let i = 0; i < 140; i++) {
    const x = out[r.int(0, out.length - 1)], roots = blocks.flatMap(b => { const o = Array.from({ length: b.n }, (_, k) => [k, r.next()]).sort(([i, u], [j, v]) => (b.type === 'B' ? abs(x[b.at + j]) - abs(x[b.at + i]) : x[b.at + j] - x[b.at + i]) || u - v).map(q => q[0] + b.at), s = k => b.type === 'B' && x[k] < 0 ? -1 : 1; return [...o.slice(1).map((k, j) => [o[j], k, s(o[j]) * s(k)]), ...(b.type === 'B' ? [[o.at(-1), -1, 0]] : [])] })
    const flip = ([p, q, s], y) => { const z = [...y]; if (q < 0) z[p] = neg(y[p]); else { z[p] = s < 0 ? neg(y[q]) : y[q]; z[q] = s < 0 ? neg(y[p]) : y[p] } return z }, m = r.int(0, roots.length - 1), n = r.int(0, roots.length - 1); if (m === n) continue
    const ring = [x]; let y = x; for (let k = 0; k < 16; k++) { y = flip(roots[k & 1 ? n : m], y); if (y.some((v, j) => v !== ring.at(-1)[j])) ring.push(y) ; if (k & 1 && y.every((v, j) => v === x[j])) break } while (ring.length > 1 && ring.at(-1).every((v, j) => v === x[j])) ring.pop(); if (ring.length < 3 || ring.length > 8) continue
    const p = ring.map(see); let area = 0; p.forEach((a, k) => { const b = p[(k + 1) % p.length]; area += (a[0] * b[1] - a[1] * b[0]) / 2 }); area = abs(area) / far ** 2; if (area > 0.002) sides.push({ ring, area, d: p.reduce((s, a) => s + hypot(a[0], a[1]), 0) / p.length / far })
  }
  sides.sort((a, b) => b.area - a.area); const had = []
  for (const s of sides) { if ((F.length + fold) > faces) break; if (had.some(q => abs(q.d - s.d) < 0.03 && abs(q.area - s.area) < 1e-6) || !room(s.ring.length * fold, s.ring.length * fold)) continue; had.push(s); let q = s.ring; for (let k = 0; k < fold; k++) { const f = q.map(id); f.forEach((a, i) => { const b = f[(i + 1) % f.length], n = foldNear(blocks, out[a]).find(e => ids.get(e.x.join()) === b); if (n) join(a, b, n.kind) }); F.push(f); q = q.map(x => foldTurn(blocks, x, fold)) } }
  const seen = out.map(see), low = max(...seen.map(p => p[4])) || 1, hid = max(1e-9, ...seen.map(p => hypot(p[2], p[3]))), k = 1 / far, name = blocks.map(b => b.type + b.n).join(' + ')
  return { seed, dims: at, name, fold, blocks: blocks.map(({ type, n, at, values, steps, weight, shift }) => ({ type, n, at, values, steps, weight, shift })), whole: foldCount(blocks), points: seen.map(p => [p[0] * k, p[1] * k, p[2] / hid, p[3] / hid].map(tidy)), high: out, deep: seen.map(p => tidy(p[4] / low)), edges: [...E.values()], rings: loops, spokes, faces: F }
}
/** The shape's corners in our space after turning by `a` through its hidden directions: x and z change places, and more slowly y and w. At 0 it is the front view. */
export const foldTurned = (shape, a) => shape.points.map(([x, y, z, w]) => [x * cos(a) - z * sin(a), y * cos(a * 0.38) - w * sin(a * 0.38), x * sin(a) + z * cos(a)])
/** How far out a closed walk is in direction t (radians) of the front view: where it crosses the ray. loop: a ring of points. */
export const foldReach = (loop, t) => { const c = cos(t), n = sin(t); for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length], u = c * p[1] - n * p[0], v = c * q[1] - n * q[0]; if (u <= 0 && v > 0) { const k = u / (u - v), d = (p[0] + (q[0] - p[0]) * k) * c + (p[1] + (q[1] - p[1]) * k) * n; if (d > 0) return d } } return 0 }
/**
 * foldLoops(shape, { count, gap }) -> walks round the middle that never cross themselves or each other, outermost first (the rim): each a
 * ring of [x, y, z, w] as in shape.points, along true edges, always turning the same way. Hoops for a fruit, rings of a web. Bodies with
 * few such walks give fewer.
 */
export function foldLoops(s, { count = 4, gap = 0.1 } = {}) {
  const { blocks, fold } = s, r = new Rng(`loops/${s.seed}/${s.dims}`), far0 = foldFar(blocks, blocks.flatMap(b => Array.from({ length: b.n }, (_, i) => b.weight * cos(i * (b.type === 'A' ? TAU : PI) / b.n + b.shift - 0.0137)))), at0 = s.high.findIndex(h => h.every((v, i) => v === far0[i])), scale = hypot(...foldSee(blocks, far0).slice(0, 2)) / hypot(s.points[at0][0], s.points[at0][1]), hid = max(1e-9, ...s.high.map(h => { const q = foldSee(blocks, h); return hypot(q[2], q[3]) }))
  const see = x => { const p = foldSee(blocks, x); return [p[0] / scale, p[1] / scale, p[2] / hid, p[3] / hid] }, angle = p => Math.atan2(p[1], p[0])
  const good = [s.rings[0].map(i => s.points[i])], found = [], T = Array.from({ length: 24 }, (_, i) => (i + 0.37) / 24 * TAU / fold), shape = loop => T.map(t => foldReach(loop, t))
  for (let k = 0; k < 260; k++) {
    const t = r.next() * TAU, noise = 0.25 + 1.6 * (k / 260), x = foldFar(blocks, blocks.flatMap(b => Array.from({ length: b.n }, (_, i) => b.weight * cos(i * (b.type === 'A' ? TAU : PI) / b.n + b.shift - t) + (r.next() * 2 - 1) * noise * b.weight))), w = foldPath(blocks, x, foldTurn(blocks, x, fold)); if (w.kinds.length * fold > 72 || !w.kinds.length) continue
    let loop = [], y = w.path.slice(0, -1); for (let q = 0; q < fold; q++) { loop.push(...y.map(see)); y = y.map(v => foldTurn(blocks, v, fold)) }
    if (loop.every((p, i) => { const q = loop[(i + 1) % loop.length], d = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]); return d > 1e-6 && hypot(p[0], p[1]) > 0.12 })) { const R = shape(loop), low = min(...R), high = max(...R); if (!found.some(f => f.R.every((v, i) => abs(v - R[i]) < 1e-6))) found.push({ loop, R, low, high, mid: R.reduce((a, v) => a + v, 0) / R.length }) }
  }
  // From the rim inward: the next that clears the last one all the way round, and leaves room for those to come.
  let last = shape(good[0]); for (let i = 1; i < count; i++) { const want = max(...last) * (1 - 1 / (count - i + 1)), next = found.filter(f => f.R.every((v, j) => v < last[j] - gap)).sort((a, b) => abs(a.mid - want) - abs(b.mid - want) || a.mid - b.mid)[0]; if (!next) break; good.push(next.loop); last = next.R }
  return good
}
