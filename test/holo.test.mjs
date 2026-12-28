// Holograms: the looks as data, what they are drawn on, that they come off again without a trace, that they never flash, and files.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FAMILIES, grow, sliceFruit } from '../src/index.js'
import { bakeHologram, BURST, burst, cageOf, coloursOf, holoKit, HOLO_LOOKS, holoOf, lightOf, lostIn, pointsOf, voxelsOf } from '../src/holo/index.js'

const plant = grow({ family: 'starbloom', seed: 3 }, { detail: 0.12 }), stone = grow({ family: 'bismuthstair', seed: 2 }, { detail: 0.12 })
const sound = d => { for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise']) assert.equal(d[k].length, d.count * (k === 'position' || k === 'normal' ? 3 : 4), k); assert.ok(d.index.every(i => i < d.count)); assert.equal(d.solidCount + d.thinCount + d.glassCount, d.index.length); assert.ok(d.position.every(Number.isFinite)) }

test('24 looks, each an idea of its own', () => {
  assert.equal(HOLO_LOOKS.length, 24); assert.equal(new Set(HOLO_LOOKS.map(l => l.id)).size, 24); assert.equal(new Set(HOLO_LOOKS.map(l => l.about)).size, 24)
  const recipes = HOLO_LOOKS.map(l => l.paint.map(p => p[0]).join()); assert.equal(new Set(recipes).size, 24, 'no two are painted alike')
  for (const l of HOLO_LOOKS) { assert.deepEqual(JSON.parse(JSON.stringify(l)), l, 'plain data'); assert.ok(['skin', 'cage', 'points', 'voxels'].includes(l.shape)); assert.ok(l.layers.some(x => x.face)); assert.ok(['rise', 'grow', 'cells', 'drop'].includes(l.enter)) }
})
test('what they are drawn on is sound, and follows the plant', () => {
  const box = (a, b, slack) => { for (let k = 0; k < 3; k++) { assert.ok(a.min[k] >= b.min[k] - slack && a.max[k] <= b.max[k] + slack) } }, lim = d => { const min = [9e9, 9e9, 9e9], max = [-9e9, -9e9, -9e9]; for (let i = 0; i < d.position.length; i++) { min[i % 3] = Math.min(min[i % 3], d.position[i]); max[i % 3] = Math.max(max[i % 3], d.position[i]) } return { min, max } }
  for (const d of [plant, stone]) {
    const before = JSON.stringify([...d.position.slice(0, 99), ...d.index.slice(0, 99)]), c = cageOf(d, { triangles: 1500 }), p = pointsOf(d, { count: 900 }), v = voxelsOf(d, { blocks: 20 }), big = Math.max(...[0, 1, 2].map(k => d.max[k] - d.min[k]))
    for (const x of [c, p, v]) { sound(x); assert.equal(x.holo.length, x.count * 4) } assert.equal(JSON.stringify([...d.position.slice(0, 99), ...d.index.slice(0, 99)]), before, 'the plant given is left alone')
    box(lim(p), d, 1e-5); box(lim(v), d, big / 15); assert.ok(v.cubes > 20 && v.triangles <= v.cubes * 12); assert.equal(p.count, 3600)
    for (let t = 0; t < c.count; t += 3) for (let k = 0; k < 3; k++) assert.ok([0, 1].includes(c.holo[(t + k) * 4 + k] % 2), 'a corner is where its own number is one')
  }
})
test('bursts are rare and short, and still for reduced motion', () => {
  let last = null, times = [], on = 0; const step = 1 / 120
  for (let t = 0; t < 600; t += step) { const b = burst(t), k = `${b.on} ${b.seed}`; if (last !== null && k !== last) times.push(t); last = k; on += b.on * step; assert.equal(burst(t, 0).on, 0) }
  for (let i = 0; i < times.length; i++) assert.ok(times.filter(x => x >= times[i] && x < times[i] + 1).length <= 3, 'never more than 3 changes in a second')
  assert.ok(on / 600 < 0.13, `quiet most of the time: ${(on / 6).toFixed(1)}%`); assert.ok(BURST.every >= 4)
})
test('a colour turns the whole set, and stays readable', () => {
  const l = HOLO_LOOKS[0], own = coloursOf(l), red = coloursOf(l, '#d02010'), sum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
  assert.ok(own.color[2] > own.color[0] && red.color[0] > red.color[2]); for (const h of ['#d02010', '#1020d0', '#30ff50', '#101010', '#ffffff']) { const c = coloursOf(l, h); assert.ok(sum(c.color) > 0.12, `${h} is bright enough`); assert.ok(Object.values(c).flat().every(v => v >= 0 && v <= 1.0001)) }
})
test('every plant has a look that suits it', () => {
  const count = {}; let n = 0; for (const [id, f] of [...FAMILIES].filter((_, i) => i % 10 === 0)) { const g = { family: id, seed: 5, palette: 'reef', genes: {} }, a = holoOf(g, f); assert.ok(HOLO_LOOKS.some(l => l.id === a.look)); assert.deepEqual(holoOf(g, f), a); count[a.look] = (count[a.look] ?? 0) + 1; n++ }
  assert.ok(Object.keys(count).length >= 10, `variety: ${JSON.stringify(count)}`); assert.ok(Math.max(...Object.values(count)) < n * 0.35, JSON.stringify(count)); assert.match(lightOf(plant.genome) ?? '#000000', /^#[0-9a-f]{6}$/); assert.equal(holoOf({ family: 'x', genes: { molten: 1 } }).look, 'ember')
})
test('baked for files: sound meshes, honest notes', () => {
  for (const l of HOLO_LOOKS) { const d = bakeHologram(plant, l.id); sound(d); assert.equal(d.hologram.look, l.id); assert.ok(lostIn(l.id).length >= 3); assert.ok(d.ink.some((x, i) => i % 4 < 3 && x > 60) || d.glow.some((x, i) => i % 4 === 3 && x > 60), l.id); const kit = holoKit(l.id, { height: d.height }); assert.equal(JSON.parse(kit[0].data).look, l.id); assert.ok(!/undefined|NaN/.test(kit.map(f => f.data).join(''))) }
  assert.ok(bakeHologram(plant, 'projection').glassCount > 0, 'clear looks are see-through in files'); assert.throws(() => bakeHologram(plant, 'nope'), /No hologram look/)
})
const three = await import('../src/three/index.js').catch(() => null)
test('on and off again: exactly what was there', { skip: !three }, async () => {
  const THREE = await import('three/webgpu'), { createPlant, createField, createLOD, setAge, setHologram, hologramOn, materialise, tuneHologram, clock, plantMaterials } = three
  const things = [createPlant(plant), createPlant(stone), createField(plant, [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(1, 0, 0)]), createLOD(plant.genome, { levels: [{ detail: 0.1, screen: 0.2 }, { detail: 0.05, screen: 0 }] }), createPlant(sliceFruit({ family: [...FAMILIES].find(([, f]) => f.habitat === 'larder')[0], seed: 1 }, { cuts: [[1, 0, 0, 0]], detail: 0.15 })), new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: 'red' }))]
  for (const o of things) {
    const all = []; o.traverse(m => all.push([m, m.geometry, m.material, m.castShadow, m.visible, m.children.length, Object.keys(m.userData).join()]))
    for (const l of HOLO_LOOKS) { setHologram(o, l.id, { color: '#ff8040' }); assert.equal(hologramOn(o).look, l.id); if (o.isMesh) assert.ok(o.material !== all[0][2]) }
    setHologram(o, null); assert.equal(hologramOn(o), null); const now = []; o.traverse(m => now.push([m, m.geometry, m.material, m.castShadow, m.visible, m.children.length, Object.keys(m.userData).join()])); assert.equal(now.length, all.length); now.forEach((a, i) => a.forEach((x, k) => assert.ok(x === all[i][k], `thing ${things.indexOf(o)}, part ${i}: ${['mesh', 'geometry', 'material', 'castShadow', 'visible', 'children', 'userData'][k]} is not what it was`))) // never assert.equal on these: printing two scenes takes gigabytes
  }
  for (const [what, o] of [['a fine surface', createPlant(plant, { surface: true })], ['a plant turned in four dimensions', createPlant(grow({ family: 'dmtree', seed: 7 }, { detail: 0.1 }))], ['a crystal', createPlant(stone)]]) { const m = o.material; setHologram(o, 'xray'); assert.ok(o.material !== m); setHologram(o, null); assert.ok(o.material === m, `${what} comes back as it was`) }
  const p = things[0]; setHologram(p, 'gold'); const gold = p.material; setAge(p, 0.5); assert.ok(p.material !== gold && p.material.every(m => /hologram/.test(m.name)), 'it stays a hologram as it grows'); setAge(p, 1); setHologram(p, null); assert.ok(p.material === plantMaterials(false), 'its own materials again')
  setHologram(p, 'scan', { seconds: 2 }); assert.ok(hologramOn(p).shown < 0.01); clock.t += 1; p.onBeforeRender(); assert.ok(Math.abs(hologramOn(p).shown - 0.5) < 0.01); clock.t += 1.5; p.onBeforeRender(); assert.equal(hologramOn(p).shown, 1); tuneHologram(p, { strength: 0.4 }); assert.equal(hologramOn(p).strength, 0.4); materialise(p, 1); clock.t += 2; p.onBeforeRender()
  setHologram(p, null, { seconds: 1 }); assert.ok(hologramOn(p)); clock.t += 1.1; p.onBeforeRender(); await null; await null; assert.equal(hologramOn(p), null, 'dissolved, and off'); assert.throws(() => setHologram(p, 'nope'), /No hologram look/)
  const s = createPlant(plant, { features: { hologram: 'frost' } }); assert.equal(hologramOn(s).look, 'frost'); assert.equal(setHologram(s, 'auto') && typeof hologramOn(s).look, 'string')
})
