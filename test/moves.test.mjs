// The movement of their own that some kinds have (src/moves.js): large enough to see, small enough to believe, whole, and gone at rest.
import assert from 'node:assert/strict'
import test from 'node:test'
import { FAMILIES, grow, pose } from '../src/index.js'
import { MOVES, movesOf, stir, stirNormal, wanderOf } from '../src/moves.js'
import { WANDER } from '../src/moves-live.js'
import { poseLenses, prepareLens } from '../src/parts/singularity.js'
import { tears } from '../tools/tears.mjs'

const ids = Object.keys(MOVES), KEYS = new Set(['swell', 'lift', 'lean', 'twist', 'up', 'out', 'round', 'rate', 'pulse', 'sharp', 'girth'])
const young = id => grow({ family: id, seed: FAMILIES.get(id).poster ?? 1 }, { detail: 0.2 }), bare = m => ({ ...m, genome: { ...m.genome, family: '' } })
const far = (P, m, i) => Math.hypot(P[i * 3] - m.position[i * 3], P[i * 3 + 1] - m.position[i * 3 + 1], P[i * 3 + 2] - m.position[i * 3 + 2])

test('each belongs to a family, in numbers the law knows, and no two are the same', () => {
  const seen = new Map()
  for (const id of ids) {
    assert.ok(FAMILIES.has(id), id); const [hold, ...layers] = MOVES[id]; assert.ok(hold > -1 && hold < 1 && layers.length >= 1 && layers.length <= 2, id)
    for (const l of layers) { for (const [k, v] of Object.entries(l)) assert.ok(KEYS.has(k) && Number.isFinite(v), `${id} ${k}`); assert.ok(l.rate > 0 && Number.isInteger(l.round ?? 0), id) }
    const k = JSON.stringify(MOVES[id]); assert.ok(!seen.has(k) || FAMILIES.get(id).was === seen.get(k) /* drawn on it first */, id); seen.set(k, id)
  }
})

test('at rest a plant is where it was, to the bit, and a plant without a movement never hears of it', () => {
  for (const id of ids.filter((_, i) => i % 7 === 0)) { const m = young(id); assert.deepEqual(pose(m, { time: 0 }), pose(bare(m), { time: 0 }), id) }
  const m = young('starbloom'); assert.equal(movesOf(m.genome), null); assert.deepEqual(pose(m, { time: 3 }), pose(bare(m), { time: 3 }))
})

test('it starts gently, keeps the foot on the ground, and two seeds keep their own time', () => {
  const at = (genome, p, t) => [...stir(p, [0, 1, 0], null, movesOf(genome), 1, t)], a = { family: 'opticstalk', seed: 1 }, b = { family: 'opticstalk', seed: 2 }
  assert.deepEqual(at(a, [0.1, 0.8, 0], 0), [0, 0, 0]); assert.ok(Math.hypot(...at(a, [0.1, 0.8, 0], 0.05)) < 0.001); assert.deepEqual(at(a, [0.1, 0, 0], 5), [0, 0, 0])
  assert.notDeepEqual(at(a, [0.1, 0.8, 0], 5), at(b, [0.1, 0.8, 0], 5))
})

test('all of it can be seen in calm air, none of it is wild, and what touches stays together', () => {
  for (const id of ids) {
    const m = young(id), S = Math.max(...[0, 1, 2].map(k => m.max[k] - m.min[k])), was = bare(m), near = new Map(), twins = []; let most = 0, own = 0, open = 0
    for (let i = 0; i < m.count; i++) { const k = [0, 1, 2].map(c => m.position[i * 3 + c].toFixed(5)).join(); if (!near.has(k)) near.set(k, i); else if (twins.length < 3000) twins.push([i, near.get(k)]) }
    for (const time of [2.5, 4.1, 5.7, 7.3]) {
      const P = pose(m, { time }), Q = pose(was, { time }), gap = (A, [i, j]) => Math.hypot(...[0, 1, 2].map(c => A[i * 3 + c] - A[j * 3 + c])); for (let i = 0; i < m.count; i += 3) { most = Math.max(most, far(P, m, i)); own = Math.max(own, far(Q, m, i)) }
      for (const t of twins) open = Math.max(open, gap(P, t) - gap(Q, t))
    }
    assert.ok(most / S > 0.008, `${id} hardly moves: ${(most / S * 100).toFixed(2)}%`); assert.ok(most / S < Math.max(0.13, own / S + 0.01) /* a grass sways further than that by itself */, `${id} moves ${(most / S * 100).toFixed(1)}%`); assert.ok(open / S < 0.002, `${id} opens by ${(open / S * 100).toFixed(2)}%`)
  }
})

test('nothing slides apart that did not before', () => {
  for (const id of ids) { const m = young(id), a = tears(m), b = tears(bare(m)); assert.ok(a.worst < b.worst + 0.004, `${id} parts ${b.worst} -> ${a.worst}`); assert.ok(a.stems.worst < b.stems.worst + 0.004, `${id} stems ${b.stems.worst} -> ${a.stems.worst}`) }
})

test('a black hole goes along with the plant that holds it: exactly as far as the ring round it', () => {
  for (const id of ['singularityvine', 'coswormhole']) {
    const m = young(id), rest = m.lenses.map(l => prepareLens(l)), a = poseLenses(m, { time: 5 }), b = poseLenses(bare(m), { time: 5 }); let most = 0; assert.ok(rest.length)
    rest.forEach((h, k) => { const v = stir(h.p, null, null, movesOf(m.genome), m.height, 5); h.p.forEach((_, c) => assert.ok(Math.abs(a[k].p[c] - b[k].p[c] - v[c]) < 1e-5 * m.height, `${id} hole ${k}`)); most = Math.max(most, Math.hypot(...v)) })
    if (id === 'singularityvine') assert.ok(most / m.height > 0.004, 'the beads hold still') // the other's hole sits on the axis it turns about
  }
})

test('the skin is lit where it has turned to: the normal follows the slope of the law', () => {
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let now = 0, was = 0, count = 0
  for (const id of ids) {
    const q = movesOf({ family: id, seed: 3 }); assert.deepEqual(stirNormal([0.2, 0.7, 0.1], [0, 1, 0], q, 1, 0), [0, 1, 0]); const wide = { ...q, A: q.A.map(A => A.map((v, i) => i === 8 || i === 10 ? 0 : v)) }
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, p = [Math.cos(a) * (0.1 + i % 5 * 0.1), 0.3 + i % 7 * 0.11, Math.sin(a) * (0.1 + i % 5 * 0.1)], n = unit([Math.cos(a * 1.7), 0.6 * Math.sin(i), Math.sin(a * 1.7)]), t = 2.5 + i * 0.17, S = p => stir(p, null, null, wide, 1, t).map((x, k) => x + p[k]), o = S(p), T = unit(X([0.1, 1, 0.2], n)), B = X(n, T)
      const D = V => S(p.map((x, k) => x + V[k] * 1e-4)).map((x, k) => (x - o[k]) / 1e-4), true_ = unit(X(D(T), D(B))), turn = v => Math.acos(Math.min(1, dot(true_, v))) * 57.3; now += turn(unit(stirNormal(p, n, wide, 1, t))); was += turn(n); count++
    }
  }
  assert.ok(now / count < 1, `off by ${now / count} degrees`); assert.ok(now < was * 0.3, `${now / count} of ${was / count} degrees left`)
})

test('stones keep still, and their light has somewhere to go', () => {
  for (const [id, way] of Object.entries(WANDER)) { assert.equal(FAMILIES.get(id)?.habitat, 'stone', id); assert.ok(!(id in MOVES), id); assert.ok(way.length === 2 && way.every(v => v >= 0 && v < 2) && way[0] + way[1] > 0.3, id); assert.equal(wanderOf({ family: id }), way) }
  assert.equal(wanderOf({ family: 'starbloom' }), null); for (const id of ids) assert.notEqual(FAMILIES.get(id).habitat, 'stone', id)
})
