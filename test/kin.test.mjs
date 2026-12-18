import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, grow, resolve } from '../src/index.js'
import { pivot, pose } from '../src/motion.js'
import { inspect } from '../tools/check.mjs'
import { defineKin, FOLIAGE, kinId, kinLeaf, LEAF_ALIENS, LEAF_TYPES, SPECIES } from '../src/kin/index.js'
import { PlantMesh } from '../src/core/mesh.js'
import { paint, PALETTES } from '../src/core/palette.js'
import { frame } from '../src/core/math.js'

test('the hundred hand-tuned species are all there, with ids of their own', () => {
  const names = Object.keys(SPECIES), ids = names.map(kinId)
  assert.equal(names.length, 100); assert.equal(new Set(ids).size, 100)
  assert.equal(kinId('English Oak'), 'kinenglishoak'); assert.equal(kinId('Grandidier’s Baobab'), 'kingrandidiersbaobab'); assert.equal(kinId('Açaí Palm'), 'kinacaipalm')
  for (const id of ['kinbluespruce', 'kinenglishoak', 'kincoconutpalm', 'kintasmaniantreefern', 'kinafricanbaobab', 'kinweepingwillow', 'kinjoshuatree', 'kinredmangrove']) assert.ok(FAMILIES.has(id), id)
})

// Every species, not only the eight families built so far: the engine is what the next teams build on.
for (const name of Object.keys(SPECIES)) test(`${name} grows clean as a kin tree, Earthly and alien`, () => {
  const f = defineKin(name, { name: name + 's', about: 'test' })
  for (const alien of [0, 1]) {
    const m = grow({ family: f.id, seed: 7, genes: { alien, kinLeaves: alien ? 3.5 : 0, kinBark: alien ? 2.5 : 0, kinHang: alien ? 1.5 : 0 } }, { detail: 0.2 })
    assert.deepEqual(inspect(m), [], `${name} at alien ${alien}`); assert.ok(m.triangles < 60000, `${name}: ${m.triangles} triangles at detail 0.2`)
  }
})

test('every leaf type grows in every alien version, finite and closed to the eye', () => {
  const ctx = { k: (n, min = 3) => Math.max(min, n), pal: paint(PALETTES['Deep lagoon']), lit: 1, height: 10, detail: 1 }
  for (const type of LEAF_TYPES) for (const alien of LEAF_ALIENS) {
    const m = new PlantMesh(); kinLeaf(ctx, m, frame([0, 1, 0], [0, 1, 0]), 0.3, { type, alien, amount: 0.8, phase: 0.3 })
    assert.ok(m.n > 6, `${type}/${alien} wrote ${m.n} vertices`)
    for (let i = 0; i < m.n * 3; i++) assert.ok(Number.isFinite(m.posA[i]), `${type}/${alien}`)
  }
  for (const [kind, make] of Object.entries(FOLIAGE)) { const m = new PlantMesh(); make({ ...ctx, k: n => n }, m, frame([0, 1, 0], [0, 1, 0]), 0.3, {}); assert.ok(m.n > 6, kind) }
})

test('a kin tree moves in the wind, closes for winter and comes back', () => {
  const m = grow({ family: 'kinenglishoak', seed: 3, genes: { alien: 0.6, breath: 0, beat: 0, throb: 0, wave: 0, restless: 0 } }, { detail: 0.25 })
  const rest = m.position, still = { water: 0, strength: 0, dir: 0.4, speed: 1 }, wind = { ...still, strength: 1 }, far = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s = Math.max(s, Math.abs(a[i] - b[i])); return s }
  assert.ok(far(pose(m, { time: 0, env: still }), rest) < 1e-4, 'calm and grown, it rests where it grew')
  const blown = pose(m, { time: 2.3, env: wind }); assert.ok(far(blown, rest) > m.height * 0.004, 'the wind moves it')
  assert.ok(far(blown, rest) < m.height * 0.2, 'and not too far')
  assert.ok(far(pose(m, { time: 9.1, env: still }), rest) < 1e-4, 'and it comes back when the wind drops')
  // Leaves are parts: in the dormant season they draw in towards where they grow, and open again in the next.
  const spread = P => { let s = 0, n = 0; for (let i = 0; i < m.count; i += 7) { const p = pivot(m, i); if (!p.part) continue; s += Math.hypot(P[i * 3] - p.r[0], P[i * 3 + 1] - p.r[1], P[i * 3 + 2] - p.r[2]); n++ } return s / n }
  const open = spread(pose(m, { season: 1, env: still })), shut = spread(pose(m, { season: 3, env: still })), again = spread(pose(m, { season: 5, env: still }))
  assert.ok(shut < open * 0.6, `dormant leaves draw in (${shut.toFixed(3)} against ${open.toFixed(3)})`); assert.ok(Math.abs(again - open) < 1e-4, 'and open again')
})

test('seeds of one family differ, and the alien dial changes the plant', () => {
  const sizes = [101, 102, 103, 104, 105, 106].map(seed => { const m = grow({ family: 'kinbluespruce', seed }, { detail: 0.15 }); return [m.height, m.max[0] - m.min[0]] })
  assert.ok(new Set(sizes.map(s => s[0].toFixed(1))).size >= 5, 'heights vary'); assert.ok(new Set(sizes.map(s => s[1].toFixed(1))).size >= 5, 'widths vary')
  const a = grow({ family: 'kinweepingwillow', seed: 5, genes: { alien: 0 } }, { detail: 0.15 }), b = grow({ family: 'kinweepingwillow', seed: 5, genes: { alien: 1 } }, { detail: 0.15 })
  assert.notEqual(a.count, b.count)
})

test('the new genes leave other families as they were', () => {
  const g = resolve({ family: 'netwood', seed: 4 }).genes
  for (const k of ['alien', 'kinLeaves', 'kinBark', 'kinHang']) assert.equal(g[k], 0)
})
