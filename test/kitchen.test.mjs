// The kitchen: a dish is plain data from a seed, every form cooks, what is drawn is sound, and the page's list holds only what is ready.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../src/index.js'
import { DISHES, dishParts, forgetBits, growDish, itemOf, resolveDish, SCHEMES } from '../src/kitchen/index.js'
import { VESSELS } from '../src/kitchen/vessels.js'

test('a recipe is plain data, the same from the same seed, and says what it is served on', () => {
  for (let seed = 1; seed <= 60; seed++) { const a = resolveDish(seed); assert.deepEqual(JSON.parse(JSON.stringify(a)), a); assert.deepEqual(resolveDish(seed), a); assert.ok(a.name && a.menu.length === 2 && a.menu.every(Boolean), `${a.form} says nothing`); assert.ok(!/undefined|NaN/.test(JSON.stringify(a))); assert.ok(DISHES[a.form]); assert.ok(SCHEMES[a.scheme]); assert.ok(a.vessel.name, `${a.form} has no vessel`); if (a.vessel.id) assert.ok(VESSELS.some(v => v.id === a.vessel.id)); for (const id of Object.values(a.slots)) { assert.ok(itemOf(id).name); assert.notEqual(itemOf(id).safe, 'never', `${id} is not safe to eat`) } }
})
test('you can ask for a form, a course and what goes in', () => {
  const a = resolveDish({ seed: 3, form: 'noodles' }); assert.equal(a.form, 'noodles'); assert.equal(resolveDish(a), a)
  assert.equal(resolveDish({ seed: 4, course: 'dessert' }).course, 'dessert'); assert.ok(Object.values(resolveDish({ seed: 5, form: 'heart', from: ['bloodmango/fruit/7'] }).slots).includes('bloodmango/fruit/7'))
  assert.throws(() => resolveDish({ form: 'gruel' }), /Unknown dish "gruel"/)
})
for (const form of process.env.KITCHEN_ALL ? Object.keys(DISHES) : ['noodles', 'heart', 'jelly', 'tacos']) test(`${form} cooks`, () => {
  const d = growDish({ seed: 5, form }, { detail: 0.3 }); assert.ok(d.position.every(Number.isFinite) && d.normal.every(Number.isFinite), 'a point that is not a number'); assert.ok(d.triangles > 5000 && d.triangles < 500000, `${d.triangles} triangles`)
  let low = 0, far = 0; for (let i = 0; i < d.position.length; i += 3) { low = Math.min(low, d.position[i + 1]); far = Math.max(far, Math.hypot(d.position[i], d.position[i + 2])) } assert.ok(low > -0.012, `something is ${low} under the table`); assert.ok(far < 0.3, `something lies ${far} m away`)
  const parts = dishParts(d); assert.ok(parts.length >= 6); assert.equal(parts.reduce((n, p) => n + p.triangles, 0), d.triangles); for (const p of d.parts) assert.ok(p.name && p.step && (!p.slot || p.item), `${p.id} does not say what it is`)
  assert.ok(d.parts.some(p => p.id === 'vessel' || p.id === 'bowl' || p.id === 'glass' || p.id === 'ring'), 'nothing holds it')
})
test('the same dish twice is the same mesh', () => { const a = growDish({ seed: 9, form: 'eggs' }, { detail: 0.3 }); forgetBits(); assert.deepEqual(growDish({ seed: 9, form: 'eggs' }, { detail: 0.3 }).position, a.position) })
