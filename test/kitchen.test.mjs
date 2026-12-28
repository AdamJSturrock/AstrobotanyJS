// The kitchen: a dish is plain data from a seed, every form cooks, what is drawn is sound, and the page's list holds only what is ready.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../src/index.js'
import { CUISINES, DISHES, dishCode, dishParts, forgetBits, growDish, itemOf, resolveDish, SCHEMES } from '../src/kitchen/index.js'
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

test('a link keeps a dish: what is in it, its plate and its light', () => {
  for (let seed = 1; seed <= 25; seed++) { const a = resolveDish(seed % 2 ? seed : { seed, cuisine: Object.keys(CUISINES)[seed % 6] }), code = dishCode(a); assert.match(code, /^[\w.~-]+$/, 'only what a link takes as it is'); assert.deepEqual(resolveDish(code), a) }
  // Links of today must open for good: never change this text, only what is new may be added.
  const old = '1~stack~40~4~bark.2.bone~tide~bun.sawgrass.147~slab.bloodmango.102~melt.cherrybush.335~round.roefig.120~rings.worldonion.101~leaf.bmdulse.192~sauce.cloudhead.300~sticks.pulseroot.103', r = resolveDish(old)
  assert.deepEqual(r.vessel, { id: 'bark', name: 'Bark board', tone: 'bone', way: 2 }); assert.equal(r.scheme, 4); assert.equal(r.cuisine, 'tide'); assert.deepEqual(r.slots, { bun: 'sawgrass/fruit/147', slab: 'bloodmango/fruit/102', melt: 'cherrybush/fruit/335', round: 'roefig/fruit/120', rings: 'worldonion/fruit/101', leaf: 'bmdulse/fruit/192', sauce: 'cloudhead/fruit/300', sticks: 'pulseroot/fruit/103' }); assert.equal(dishCode(r), old)
  const d = growDish({ seed: 11, form: 'eggs' }, { detail: 0.2 }), e = growDish(dishCode(d.dish), { detail: 0.2 }); assert.ok(d.dish.vessel.way > 0); assert.deepEqual(e.position, d.position); assert.deepEqual(e.ink, d.ink)
  // A plant or a pot that is gone is replaced; a dish that is gone says so.
  const gone = resolveDish(old.replace('bloodmango', 'nosuchplant').replace('bark', 'nosuchpot')); assert.ok(itemOf(gone.slots.slab).name); assert.equal(gone.slots.bun, r.slots.bun); assert.throws(() => resolveDish('1~gruel~1~1~..~'), /not a dish/)
})
test('every kitchen cooks with what grows there', () => {
  for (const cuisine of Object.keys(CUISINES)) for (let seed = 1; seed <= 6; seed++) { const a = resolveDish({ seed, cuisine }); assert.equal(a.cuisine, cuisine); assert.deepEqual(resolveDish(a), a) }
  assert.throws(() => resolveDish({ cuisine: 'moon' }), /Unknown cuisine "moon"/)
})
const THREE = await import('three').catch(() => null)
test('a dish saved as a GLB loads back whole, its plate with it', { skip: !THREE && 'three is not installed' }, async () => {
  const { dishGLB } = await import('../src/three/kitchen-glb.js'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), d = growDish({ seed: 40, form: 'stack' }, { detail: 0.2 }), { blob, triangles, name } = await dishGLB(d), g = await new GLTFLoader().parseAsync(await blob.arrayBuffer(), ''), box = new THREE.Box3().setFromObject(g.scene), nodes = [], mats = new Set(); let n = 0
  assert.equal(blob.type, 'model/gltf-binary'); assert.match(name, /^[a-z0-9-]+\.glb$/); assert.equal(triangles, d.triangles); assert.ok(blob.size < 40e6)
  g.scene.traverse(o => { if (o.userData.step) nodes.push(o); if (o.isMesh) { n += o.geometry.index.count / 3; mats.add(o.material); assert.ok(o.geometry.attributes.color && o.geometry.attributes.normal) } }); assert.equal(n, d.triangles); assert.equal(nodes.length, d.parts.length)
  assert.ok(nodes.some(o => o.userData.name === 'Bark board' || /Bark_board|Bark board/.test(o.name)), 'the plate is in it'); assert.ok([...mats].some(m => m.emissive?.getHex()), 'something shines'); assert.ok(box.min.y > -0.012 && box.max.y > 0.1 && box.max.y < 0.4, 'it stands on the ground, in metres'); assert.ok(mats.size < 40, `${mats.size} materials`)
})
test('a dish made with a plant of your own has no link, and says so', async () => {
  const { itemsOf } = await import('../src/index.js'), { dishJob } = await import('../src/kitchen/cook.js'), own = itemsOf({ family: 'bloodmango', seed: 7, hue: 60 }).find(i => i.organ === 'fruit'); assert.ok(own.plant)
  const r = resolveDish({ seed: 5, form: 'heart', from: [own] }); assert.ok(Object.values(r.slots).some(q => q.plant)); assert.throws(() => dishCode(r), /plants of your own/); const d = dishJob({ cook: r, detail: 0.15 }); assert.equal(d.code, null); assert.ok(d.items[own.id].own && d.items[own.id].name); for (const p of d.parts) if (p.item) assert.ok(d.items[p.item], `${p.item} has no name`)
})
test('what you cut is in the dish as you cut it, and in its link', () => {
  const ask = { seed: 3, from: ['chocolatebark/fruit/101'], cut: 'y.1500.1200.900' }, probe = resolveDish(ask); assert.equal(probe.form, 'slowcut'); assert.ok(!DISHES.slowcut, 'no seed draws it'); assert.deepEqual(probe.slices, { item: ask.from[0], axis: 'y', at: [0.015, 0.012, 0.009] }); assert.deepEqual(resolveDish(dishCode(probe)), probe); assert.match(dishCode(probe), /^[\w.~-]+$/)
  const d = growDish(probe, { detail: 0.2 }), own = d.parts.filter(p => p.yours); assert.ok(own.length >= 2 && own.length <= 3, `${own.length} slices`); for (const p of own) { assert.equal(p.item, ask.from[0]); assert.ok(p.at.every(Number.isFinite)) } assert.equal(dishCode(d.dish).split('~').at(-1), 'cuts.y.1500.1200.900')
  const other = growDish({ ...ask, form: 'heart' }, { detail: 0.2 }); assert.equal(other.dish.form, 'heart'); assert.ok(other.parts.some(p => p.yours)); assert.notEqual(resolveDish({ form: 'slowcut', seed: 4 }).form, 'slowcut', 'nothing was cut'); assert.ok(DISHES[resolveDish(dishCode(probe).replaceAll('chocolatebark', 'nosuchplant')).form])
})
