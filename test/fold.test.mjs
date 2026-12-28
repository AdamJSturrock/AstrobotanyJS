// Shapes from 8 to 32 dimensions: the folding law, small bodies checked against the ones everybody knows, and the plants on them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FAMILIES, grow } from '../src/index.js'
import { distN } from '../src/dim/nd.js'
import { polytope } from '../src/dim/polytopes.js'
import { FOLD_DIMS, foldBlock, foldCount, foldFar, foldLoops, foldNear, foldPath, foldPoint, foldReach, foldSee, foldShape, foldTurn, foldTurned } from '../src/dim/fold.js'

const block = (type, values, at = 0) => ({ type, n: values.length, at, values, steps: [...new Set(values)], weight: 1, shift: 0 }), key = x => x.join()
/** Every corner of a small body, by walking over all its edges. */
const all = blocks => { const first = blocks.flatMap(b => b.values), seen = new Map([[key(first), first]]), go = [first]; let ends = 0; while (go.length) for (const { x } of foldNear(blocks, go.pop())) { ends++; if (!seen.has(key(x))) { seen.set(key(x), x); go.push(x) } } return { points: [...seen.values()], edges: ends / 2 } }

test('folding is sorting: twice is once, lengths stay, and mirrors change nothing', () => {
  const x = [0.3, -2, 1.5, 0, -0.7]; for (const t of ['A', 'B']) { const f = foldBlock(t, x); assert.deepEqual(foldBlock(t, f), f); assert.ok(Math.abs(Math.hypot(...f) - Math.hypot(...x)) < 1e-12) }
  assert.deepEqual(foldBlock('A', [x[1], x[0], ...x.slice(2)]), foldBlock('A', x)); assert.deepEqual(foldBlock('B', x.map(v => -v)), foldBlock('B', x)); assert.deepEqual(foldBlock('B', x), [2, 1.5, 0.7, 0.3, 0])
})
test('known bodies come out whole', () => {
  // cube, octahedron, truncated octahedron, 24-cell, hexagonal prism
  for (const [blocks, v, e] of [[[block('B', [1, 1, 1])], 8, 12], [[block('B', [1, 0, 0])], 6, 12], [[block('A', [1.5, 0.5, -0.5, -1.5])], 24, 36], [[block('B', [1, 1, 0, 0])], 24, 96], [[block('A', [1, 0, -1]), block('A', [1, 0, 0], 3)], 18, 36]]) {
    const { points, edges } = all(blocks), w = foldCount(blocks); assert.equal(points.length, v); assert.equal(edges, e); assert.deepEqual([w.corners, w.edges], [String(v), String(e)]); for (const p of points) assert.deepEqual(foldPoint(blocks, p), blocks.flatMap(b => b.values))
  }
  const mine = all([block('B', [1, 1, 0, 0])]).points.map(p => p.map(x => x / Math.SQRT2)); for (const p of polytope(24).points) assert.ok(mine.some(q => distN(p, q) < 1e-9), 'the 24-cell of src/dim/polytopes.js')
})
test('the furthest corner is furthest, walks arrive, and a turn is a symmetry', () => {
  const blocks = [block('A', [2, 1, 1, 0, -1, -3]), block('B', [2, 1, 0], 6)], P = all(blocks).points, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), ids = new Set(P.map(key)); let s = 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647 - 0.5
  for (let i = 0; i < 20; i++) { const d = Array.from({ length: 9 }, r), f = foldFar(blocks, d); assert.ok(ids.has(key(f))); assert.ok(P.every(p => dot(p, d) <= dot(f, d) + 1e-9)); const a = P[Math.floor((r() + 0.5) * P.length)], w = foldPath(blocks, a, f); assert.equal(key(w.path.at(-1)), key(f)); assert.equal(w.kinds.length, w.path.length - 1); for (const p of w.path) assert.ok(ids.has(key(p)))
    const t = foldTurn(blocks, a, 6), [x, y] = foldSee(blocks, a), [u, v] = foldSee(blocks, t), c = Math.cos(Math.PI / 3), q = Math.sin(Math.PI / 3); assert.ok(ids.has(key(t))); assert.ok(Math.hypot(u - (x * c - y * q), v - (x * q + y * c)) < 1e-9, 'its shadow turns by a sixth') }
})
test('foldShape: every number of dimensions, true edges, full sets, one piece, always the same', () => {
  for (const dims of [...FOLD_DIMS, 9, 17, 23, 31]) for (const seed of [1, 'rose/7']) {
    const s = foldShape({ seed, dims }), t = foldShape({ seed, dims }); assert.equal(JSON.stringify(s), JSON.stringify(t)); assert.equal(s.dims, dims); assert.ok(s.blocks.length <= 4 && s.blocks.every(b => b.n >= 3 && b.n <= 16)); assert.ok(s.points.length <= 260 && s.edges.length <= 420, `${s.points.length} ${s.edges.length}`); assert.ok(!FOLD_DIMS.includes(dims) || s.fold >= 4)
    const seedPoint = key(s.blocks.flatMap(b => b.values)), H = s.high; for (const h of H) assert.equal(key(foldPoint(s.blocks, h)), seedPoint); assert.equal(new Set(H.map(key)).size, H.length)
    for (const [a, b] of s.edges) assert.ok(foldNear(s.blocks, H[a]).some(q => key(q.x) === key(H[b])), 'an edge crosses one mirror')
    const ids = new Set(H.map(key)); for (const h of H) assert.ok(ids.has(key(foldTurn(s.blocks, h, s.fold))), 'corners come in full sets')
    assert.ok(Math.abs(Math.max(...s.points.map(p => Math.hypot(p[0], p[1]))) - 1) < 1e-5); assert.ok(s.points.flat().every(v => Number.isFinite(v) && Math.abs(v) <= 1.00001)); assert.equal(s.edges.length % s.fold, 0)
    const E = new Set(s.edges.map(([a, b]) => `${a},${b}`)); for (const w of [...s.rings.map(r => [...r, r[0]]), ...s.spokes, ...s.faces.map(f => [...f, f[0]])]) for (let i = 1; i < w.length; i++) assert.ok(E.has(`${Math.min(w[i - 1], w[i])},${Math.max(w[i - 1], w[i])}`), 'walks and sides follow edges')
    const up = H.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i]; return i }; for (const [a, b] of s.edges) up[top(a)] = top(b); assert.equal(new Set(up.map((_, i) => top(i))).size, 1, 'in one piece')
  }
  assert.throws(() => foldShape({ dims: 7 }), /8 to 32/); const s = foldShape({ seed: 5, dims: 24 }); foldTurned(s, 0).forEach((p, i) => assert.ok(Math.hypot(p[0] - s.points[i][0], p[1] - s.points[i][1]) < 1e-9))
})
test('foldLoops: walks that go round once and stay clear of each other, along true edges', () => {
  let more = 0; for (const dims of FOLD_DIMS) for (const seed of ['1/0', '2/0', '3/0']) {
    const s = foldShape({ seed, dims, corners: 280, edges: 400 }), L = foldLoops(s, { count: 3, gap: 0.08 }); assert.deepEqual(L, foldLoops(s, { count: 3, gap: 0.08 })); assert.equal(L[0].length, s.rings[0].length); if (L.length > 1) more++
    for (const l of L) { let round = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], d = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]); assert.ok(d > 0); round += d }); assert.ok(Math.abs(round - 2 * Math.PI) < 1e-6) }
    for (let i = 1; i < L.length; i++) for (let k = 0; k < 90; k++) assert.ok(foldReach(L[i], k * 0.07) < foldReach(L[i - 1], k * 0.07), 'inside the one before')
  } assert.ok(more >= 12, `${more} of 15 have more than the rim`)
})
test('the plants: sound meshes, the same twice, another form for another seed', () => {
  for (const id of [...FAMILIES.keys()].filter(k => FAMILIES.get(k).genes?.dims)) {
    assert.ok(FAMILIES.get(id).late); const a = grow({ family: id, seed: 2 }, { detail: 0.2 }), b = grow({ family: id, seed: 2 }, { detail: 0.2 }), c = grow({ family: id, seed: 3 }, { detail: 0.2 })
    assert.equal(Buffer.compare(Buffer.from(a.position.buffer), Buffer.from(b.position.buffer)), 0); assert.ok(a.position.every(Number.isFinite) && a.normal.every(Number.isFinite)); assert.ok(a.triangles < 45000, `${id} ${a.triangles}`); assert.notEqual(a.count, c.count); assert.ok(a.body.fourth, 'it turns through the fourth dimension')
  }
})
