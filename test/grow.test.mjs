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
