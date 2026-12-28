import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DISHES, dishesFor, resolveDish } from '../src/kitchen/index.js'
import { FAMILIES, growItem, itemOf, itemsEach, itemsOf, itemsWhere, ITEM_KINDS, plantOf, randomItem, resolve, TASTES, TEXTURES } from '../src/index.js'

test('every family is in the pantry, each item plain data with all its facts', () => {
  const all = itemsWhere(), seen = new Set(all.map(i => i.family)); for (const id of FAMILIES.keys()) assert.ok(seen.has(id), `${id} gives something`)
  assert.equal(new Set(all.map(i => i.id)).size, all.length, 'no two ids alike')
  for (const i of all) { assert.ok(ITEM_KINDS.includes(i.kind), `${i.id}: kind ${i.kind}`); assert.ok(TEXTURES[i.texture], `${i.id}: texture ${i.texture}`); assert.equal(Object.keys(i.taste).length, Object.keys(TASTES).length); for (const v of Object.values(i.taste)) assert.ok(v >= 0 && v <= 1, i.id); assert.ok(i.name && i.scent && i.cutting && i.cooking && i.colour && i.rarity.name && ['raw', 'cooked', 'never'].includes(i.safe), i.id); for (const v of Object.values(i)) assert.notEqual(v, undefined, i.id) }
})
test('an item knows its plant, and a plant its items', () => {
  for (const id of ['oak/seed/7', 'worldonion/fruit/101', 'fltulip/sap/3']) { const i = itemOf(id), p = plantOf(i); assert.equal(p.family, i.family); assert.deepEqual(itemsOf(p).find(o => o.organ === i.organ), i); assert.deepEqual(JSON.parse(JSON.stringify(i)), i) }
  const tuned = resolve({ family: 'oak', seed: 2, hue: 90 }), i = itemsOf(tuned)[0]; assert.ok(i.id.endsWith('*') && i.plant); assert.equal(plantOf(i).hue, 90)
})
test('filters filter, and chance is repeatable', () => {
  for (const q of [{ kind: 'egg' }, { taste: 'hum', safe: true }, { colour: 'gold', kind: ['fruit', 'vegetable'] }, { rarity: 4 }]) { const l = itemsWhere(q); assert.ok(l.length > 3, JSON.stringify(q)); const r = randomItem({ seed: 5, ...q }); assert.deepEqual(r, randomItem({ seed: 5, ...q })); if (q.kind) assert.ok([q.kind].flat().includes(r.kind)); if (q.colour) assert.equal(r.colour, q.colour); if (q.rarity) assert.ok(r.rarity.tier >= q.rarity) }
  assert.ok(new Set(Array.from({ length: 30 }, (_, seed) => randomItem({ seed }).family)).size > 24); assert.equal(randomItem({ kind: 'nothing' }), null)
})
test('fruit, seed, leaf, flower and sap all grow and all cut', () => {
  for (const id of ['fltulip/seed/3', 'fltulip/flower/3', 'fltulip/sap/3', 'worldonion/fruit/101', 'herbbasil/leaf/1']) { const d = growItem(id, { detail: 0.08 }), c = d.piece.middle, a = growItem(id, { detail: 0.08, cuts: [[1, 0, 0, c[0]]] }), b = growItem(id, { detail: 0.08, cuts: [[-1, 0, 0, -c[0]]] }); assert.equal(d.item.id, id); for (const e of [d, a, b]) { assert.ok(e.index.length > 60, id); assert.ok(e.position.every(Number.isFinite), id) } assert.ok(a.max[0] <= d.max[0] + 0.01 && b.min[0] >= d.min[0] - 0.01) }
})

test('looking a few at a time finds the same things', () => { const q = { kind: 'egg', limit: 5 }; assert.deepEqual([...itemsEach(q)].filter(Boolean), itemsWhere(q)); assert.equal(itemsWhere(q).length, 5) })

test('a dish and what goes into it: the same both ways', () => {
  const cooked = new Set(), all = itemsWhere({ organ: 'fruit' }); let some = 0
  for (const [n, i] of all.entries()) { const l = dishesFor(i); if (l.length) some++; if (i.safe === 'never') assert.equal(l.length, 0, `${i.id} is poisonous`); for (const d of l) { cooked.add(d.form); if (n % 40 === 0) assert.equal(resolveDish({ form: d.form, seed: 3, from: [i.id] }).slots[d.slot], i.id, `${i.id} in ${d.form}`) } }
  assert.ok(some > 600, `${some} plants go into a dish`); assert.equal(cooked.size, Object.keys(DISHES).length); assert.deepEqual(dishesFor('vegtomato/seed/4'), [])
  for (const form of Object.keys(DISHES)) for (const id of Object.values(resolveDish({ form, seed: 9 }).slots)) assert.ok(FAMILIES.has(plantOf(itemOf(id)).family))
})

test('a leaf comes from every plant that offers one: many corners share one piece, and a plant that is all leaf gives itself', () => {
  for (const id of ['kincabbagetree/leaf/1', 'shelltotem/leaf/649926', 'oneleaf/leaf/1', 'veglettuce/leaf/1', 'dmmeadow/leaf/421855']) { const d = growItem(itemOf(id), { detail: 0.3 }); assert.ok(d.triangles > 20 && d.position.every(Number.isFinite), id) }
})
