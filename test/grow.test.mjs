import test from 'node:test'
import assert from 'node:assert/strict'
import { cross, evolve, FAMILIES, grow, resolve, vary } from '../src/index.js'
import { inspect } from '../tools/check.mjs'
for (const family of FAMILIES.keys()) test(`${family} grows clean, the same way twice`, () => {
  const a = grow({ family, seed: 41 }, { detail: 0.4 }), b = grow({ family, seed: 41 }, { detail: 0.4 })
  assert.deepEqual(inspect(a), []); assert.equal(a.count, b.count); assert.deepEqual(a.position.slice(0, 600), b.position.slice(0, 600)); assert.ok(a.genome.name.common)
})
test('a genome survives JSON', () => { const g = resolve({ seed: 9 }); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g) })
test('evolve keeps what it is told to keep', () => { const g = resolve({ family: 'netwood', seed: 3 }), e = evolve(g, 99, ['pigment', 'structure']); assert.deepEqual(e.palette, g.palette); assert.equal(e.form, g.form); assert.equal(e.genes.arms, g.genes.arms) })
test('any two species cross', () => { const ids = [...FAMILIES.keys()]; for (let i = 0; i < 12; i++) grow(cross(resolve({ family: ids[i % ids.length], seed: i }), resolve({ family: ids[(i * 5 + 3) % ids.length], seed: i + 50 }), i), { detail: 0.15 }) })
test('vary stays a valid species', () => { grow(vary(resolve({ seed: 4 }), 2), { detail: 0.15 }) })
import { PLANETS, randomPlanet, speciesOf, worldOf } from '../src/index.js'
test('every planet grows a coherent flora', () => {
  for (const [name, p] of [...Object.entries(PLANETS), ...[1, 2, 3, 4, 5, 6].map(s => ['random ' + s, randomPlanet(s)])]) {
    const w = worldOf(p); assert.ok(w.families.size > 0, name + ' grows nothing'); assert.equal(w.palettes.length, 6)
    for (const s of [1, 2]) { const g = speciesOf(w, s); assert.ok(w.families.has(g.family), `${name}: ${g.family} does not live there`); assert.deepEqual(inspect(grow(g, { detail: 0.15 })), []) }
  }
  assert.ok(![...worldOf(PLANETS['Gas giant skies']).families.keys()].includes('tumbler'), 'nothing rolls on a gas giant')
})
test('species of any two families cross, many times over', () => {
  const ids = [...FAMILIES.keys()]
  for (let i = 0; i < 160; i++) grow(cross(resolve({ family: ids[i % ids.length], seed: i }), resolve({ family: ids[(i * 7 + 3) % ids.length], seed: i + 50 }), i), { detail: 0.1 })
})
