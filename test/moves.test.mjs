// The movement of their own that some kinds have (src/moves.js): large enough to see, small enough to believe, whole, and gone at rest.
import assert from 'node:assert/strict'
import test from 'node:test'
import { FAMILIES, grow, pose } from '../src/index.js'
import { MOVES, movesOf, stir } from '../src/moves.js'
import { poseLenses } from '../src/parts/singularity.js'
import { tears } from '../tools/tears.mjs'

const ids = Object.keys(MOVES), KEYS = new Set(['swell', 'lift', 'lean', 'twist', 'up', 'out', 'round', 'rate', 'pulse', 'sharp', 'girth'])
const young = id => grow({ family: id, seed: FAMILIES.get(id).poster ?? 1 }, { detail: 0.2 }), bare = m => ({ ...m, genome: { ...m.genome, family: '' } })
const far = (P, m, i) => Math.hypot(P[i * 3] - m.position[i * 3], P[i * 3 + 1] - m.position[i * 3 + 1], P[i * 3 + 2] - m.position[i * 3 + 2])

test('each belongs to a family, in numbers the law knows, and no two are the same', () => {
  const seen = new Set()
  for (const id of ids) {
    assert.ok(FAMILIES.has(id), id); const [hold, ...layers] = MOVES[id]; assert.ok(hold > -1 && hold < 1 && layers.length >= 1 && layers.length <= 2, id)
    for (const l of layers) { for (const [k, v] of Object.entries(l)) assert.ok(KEYS.has(k) && Number.isFinite(v), `${id} ${k}`); assert.ok(l.rate > 0 && Number.isInteger(l.round ?? 0), id) }
    const k = JSON.stringify(MOVES[id]); assert.ok(!seen.has(k), id); seen.add(k)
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
    const m = young(id), S = Math.max(...[0, 1, 2].map(k => m.max[k] - m.min[k])), was = bare(m), near = new Map(), twins = []; let most = 0, open = 0
    for (let i = 0; i < m.count; i++) { const k = [0, 1, 2].map(c => m.position[i * 3 + c].toFixed(5)).join(); if (!near.has(k)) near.set(k, i); else if (twins.length < 3000) twins.push([i, near.get(k)]) }
    for (const time of [2.5, 4.1, 5.7, 7.3]) {
      const P = pose(m, { time }), Q = pose(was, { time }), gap = (A, [i, j]) => Math.hypot(...[0, 1, 2].map(c => A[i * 3 + c] - A[j * 3 + c])); for (let i = 0; i < m.count; i += 3) most = Math.max(most, far(P, m, i))
      for (const t of twins) open = Math.max(open, gap(P, t) - gap(Q, t))
    }
    assert.ok(most / S > 0.008, `${id} hardly moves: ${(most / S * 100).toFixed(2)}%`); assert.ok(most / S < 0.13, `${id} moves ${(most / S * 100).toFixed(1)}%`); assert.ok(open / S < 0.002, `${id} opens by ${(open / S * 100).toFixed(2)}%`)
  }
})

test('nothing slides apart that did not before', () => {
  for (const id of ids) { const m = young(id), a = tears(m), b = tears(bare(m)); assert.ok(a.worst < b.worst + 0.004, `${id} parts ${b.worst} -> ${a.worst}`); assert.ok(a.stems.worst < b.stems.worst + 0.004, `${id} stems ${b.stems.worst} -> ${a.stems.worst}`) }
})

test('a black hole goes along with the plant that holds it', () => {
  for (const id of ['singularityvine', 'coswormhole']) {
    const m = young(id), rest = poseLenses(m, { time: 0 }), near = rest.map(h => { const ring = []; for (let i = 0; i < m.count; i++) ring.push([Math.hypot(...[0, 1, 2].map(c => m.position[i * 3 + c] - h.p[c])), i]); return ring.sort((a, b) => a[0] - b[0]).slice(0, 60).map(r => r[1]) })
    // How far each hole has gone from the middle of the ring round it, with the movement and without.
    const off = x => { const P = pose(x, { time: 5 }); return poseLenses(x, { time: 5 }).map((h, k) => [0, 1, 2].map(c => near[k].reduce((s, i) => s + P[i * 3 + c], 0) / 60 - h.p[c])) }, a = off(m), b = off(bare(m))
    a.forEach((v, k) => assert.ok(Math.hypot(...v.map((x, c) => x - b[k][c])) / m.height < 0.002, `${id} hole ${k}: ${Math.hypot(...v.map((x, c) => x - b[k][c])) / m.height}`))
    assert.ok(Math.max(...poseLenses(m, { time: 5 }).map((h, k) => Math.hypot(...h.p.map((x, c) => x - poseLenses(bare(m), { time: 5 })[k].p[c])))) / m.height > 0.004, `${id} holds still`)
  }
})
