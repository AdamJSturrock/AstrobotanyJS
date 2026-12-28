import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { bearingOf, bearsOf, FAMILIES, fruitOf, grow, growFruit, harvestOf, placeOf, resolve, seedFor, sliceFruit } from '../src/index.js'
import { WHATS } from '../src/parts/harvest-table.js'
import { INSIDES } from '../src/parts/larder-insides.js'
import { measure, planeInto, splitCuts, strokePlane } from '../src/three/slicer.js'

const print = d => createHash('sha1').update(new Uint8Array(d.position.buffer, d.position.byteOffset, d.position.byteLength)).update(d.ink).update(new Uint8Array(d.index.buffer, d.index.byteOffset, d.index.byteLength)).digest('hex')
/** The same to a hundredth of a millimetre: a second cut reads some distances from a cache in single precision. */
const alike = (a, b) => a.count === b.count && a.index.length === b.index.length && a.position.every((v, i) => Math.abs(v - b.position[i]) < 1e-5)
const sound = (d, what) => { assert.ok(d.index.length > 300, `${what} has a body`); for (let i = 0; i < d.position.length; i++) if (!Number.isFinite(d.position[i])) assert.fail(`${what}: a point that is not a number`); for (const v of d.index) if (v >= d.count) assert.fail(`${what}: an index out of range`) }

test('every family bears something, and knows what it is', () => {
  let fruitless = 0; for (const f of FAMILIES.values()) { if (f.habitat === 'larder') continue; const b = bearsOf(f.id); assert.ok(WHATS[b.what], f.id); assert.ok(INSIDES[b.inside], `${f.id}: no inside "${b.inside}"`); assert.ok(b.noun && b.group && b.seeds, f.id); if (b.fruitless) { fruitless++; assert.equal(b.seeds, 'none', f.id) } if (b.seeds === 'none') assert.ok(b.spreads, `${f.id} has no seeds and no other way`); const g = fruitOf({ family: f.id, seed: 1, genes: { fruit: 0 } }); assert.equal(g.what, bearsOf(f.id, g.plant.edition).what, `${f.id}: as it is drawn now`); assert.doesNotThrow(() => JSON.stringify(g)) }
  assert.ok(fruitless > 100, 'mosses, fungi, corals and stones have no fruit')
})

test('plants stay as they were unless bearing is asked for', () => {
  for (const family of ['oak', 'fltulip', 'anemone', 'fruitapple']) { const g = resolve({ family, seed: 4 }); assert.ok(!('bearing' in g)); const a = print(grow(g, { detail: 0.2 })); fruitOf(g); assert.equal(print(grow({ ...g, bearing: 'none' }, { detail: 0.2 })), a, `${family}: 'none' changes nothing`); if (family === 'fruitapple') assert.equal(print(grow({ ...g, bearing: 0.8 }, { detail: 0.2 })), a, 'it shows its own already') }
})

test('bearing hangs the very fruit you can cut', () => {
  const g = resolve({ family: 'oak', seed: 1, bearing: 0.8 }), d = grow(g, { detail: 0.4 }), bears = d.body.bears; assert.ok(bears?.length > 1, 'nuts on the oak'); assert.equal(print(d), print(grow(g, { detail: 0.4 })), 'the same every time'); sound(d, 'bearing oak')
  const organs = harvestOf(d, { most: 60 }), at = b => organs.find(o => Math.hypot(...o.centre.map((v, i) => v - b.c[i])) < b.r * 0.8), one = bears.find(at); assert.ok(one, 'and they can be picked')
})

test('a picked organ is where it hung, as large as it was', () => {
  const g = resolve({ family: 'fruitpear', seed: 2 }), d = grow(g, { detail: 1 }), o = harvestOf(d, { most: 60 }).find(o => o.kind === 'fruit'), f = fruitOf(g, { organ: o, data: d }), p = sliceFruit(f, { detail: 0.1 }), M = placeOf(f, p), c = p.piece.centre, w = [0, 1, 2].map(i => M[i] * c[0] + M[4 + i] * c[1] + M[8 + i] * c[2] + M[12 + i])
  assert.ok(Math.hypot(...w.map((v, i) => v - o.centre[i])) < o.radius * 0.6, 'its middle has not moved'); const k = Math.hypot(M[0], M[1], M[2]); assert.ok(Math.abs(k - 1) < 0.02, 'nor its size')
})

test('fruit, vegetable, nut, seed and spore case all cut, and both halves match', () => {
  for (const f of [fruitOf({ family: 'vegcarrot', seed: 1 }), fruitOf({ family: 'cushionmoss', seed: 3 }), seedFor({ family: 'oak', seed: 1 })]) {
    const whole = sliceFruit(f, { detail: 0.08 }), c = whole.piece.centre, a = sliceFruit(f, { detail: 0.08, cuts: [[1, 0, 0, c[0]]] }), again = sliceFruit(f, { detail: 0.08, cuts: [[1, 0, 0, c[0]]] }), b = sliceFruit(f, { detail: 0.08, cuts: [[-1, 0, 0, -c[0]]] }); for (const d of [whole, a, b]) sound(d, f.kind); assert.ok(!a.piece.empty && !b.piece.empty); assert.ok(alike(a, again), 'the same cut twice') }
})

test('a fruit holds the seeds of its own plant, as many as asked, and they come out', () => {
  const f = fruitOf({ family: 'fruitpeach', seed: 1 }); assert.equal(f.seeds, 'one'); const cuts = d => { const c = d.piece.middle; return [[0, 0, 1, c[2] + 1e-4]] }, w = sliceFruit(f, { detail: 0.08 }), halves = [cuts(w), cuts(w).map(p => p.map(v => -v))].map(c => sliceFruit(f, { detail: 0.08, cuts: c })), n = halves.reduce((s, d) => s + d.piece.seeds.length, 0); assert.equal(n, 1, 'one stone, in one half')
  const none = { ...f, taken: [0] }; assert.equal([cuts(w), cuts(w).map(p => p.map(v => -v))].reduce((s, c) => s + sliceFruit(none, { detail: 0.08, cuts: c }).piece.seeds.length, 0), 0, 'taken out')
  assert.equal(fruitOf({ family: 'fruitpeach', seed: 1 }, { seeds: 'none' }).seeds, 'none'); assert.equal(seedFor({ family: 'fruitpeach', seed: 1 }).plant.family, 'fruitpeach')
})

test('given and drawn fruit', () => {
  const g = resolve({ family: 'birch', seed: 2 }), a = fruitOf({ ...g, bearing: 'random' }), b = fruitOf({ ...g, bearing: { draw: 'random', n: 1 } }); assert.equal(a.from, 'given'); assert.deepEqual(a.given, b.given, 'the same throw'); const many = new Set(Array.from({ length: 8 }, (_, n) => fruitOf({ ...g, bearing: { draw: 'wild', n } }).given.family)); assert.ok(many.size > 5)
  const melon = fruitOf({ ...g, bearing: { fruit: 'tempestkin' } }); assert.equal(melon.noun, 'Vegetable'); sound(growFruit(melon, { form: 'halves', detail: 0.08 }), 'a tempestkin off a birch'); assert.ok(fruitOf({ ...g, bearing: 'none' }).none); assert.equal(seedFor({ ...g, bearing: { seed: 'egg' } }).body, 'egg'); assert.equal(bearingOf(g), null); assert.ok(!FAMILIES.get('mosscarpet') || fruitOf({ family: 'mosscarpet', seed: 1 }).fruitless)
})

test('a stroke on the screen becomes a plane of the fruit', () => {
  const eye = [0, 0, 5], camera = { matrixWorld: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...eye, 1], projectionMatrixInverse: [0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, -5, 0, 0, -1, 5.05] }, plane = strokePlane(camera, [50, 10], [50, 90], [100, 100]), cut = planeInto(plane, { position: [0, 0, 0], pivot: [0, 1, 0], scale: 2 }); assert.ok(Math.abs(Math.abs(plane[0]) - 1) < 1e-6 && Math.abs(plane[3]) < 1e-6); assert.ok(Math.abs(cut[3]) < 1e-6)
  const pts = []; for (let i = 0; i < 200; i++) pts.push(Math.cos(i), 1 + Math.sin(i * 1.7), Math.sin(i)); const [a, b] = splitCuts([], cut).map(c => measure(pts, c).share); assert.ok(Math.abs(a + b - 1) < 0.02 && a > 0.3 && b > 0.3)
})
