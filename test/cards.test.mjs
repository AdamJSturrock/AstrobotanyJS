// Card plants: light stems and textured cards that stand, move and export like the plant they are made from.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardPlant, grow, pose, whyNotCards } from '../src/index.js'
import { pivot, rideOf } from '../src/motion.js'
import { render } from '../tools/raster.mjs'

/** Drawn again, these two are clear flesh, which cards refuse: here they are the bushes they were. */
const OLD = { cherrybush: 1, teadaisy: 1 }, plants = new Map(), plant = (family, seed = 3) => { const k = family + seed; if (!plants.has(k)) plants.set(k, grow({ family, seed, ...(OLD[family] && { edition: 1 }) }, { detail: 0.4 })); return plants.get(k) }
const bush = () => plant('emberbush')

test('a card plant keeps to its triangles and stands where the plant stands', () => {
  for (const [family, triangles] of [['emberbush', 600], ['cherrybush', 250], ['antlerbush', 1200], ['teadaisy', 160], ['coilfern', 600], ['kincoconutpalm', 400], ['gillcap', 600]]) {
    const d = plant(family), c = cardPlant(d, { triangles, atlas: 256 }), big = Math.max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2])
    assert.ok(c.triangles <= triangles * 1.05 && c.triangles > triangles * 0.3, `${family}: ${c.triangles} of ${triangles}`)
    assert.equal(c.triangles, c.index.length / 3); assert.equal(c.cards.solid + c.cards.leaf, c.triangles)
    for (const [k, s] of Object.entries({ position: 3, normal: 3, uv: 2, tangent: 4, ink: 4, glow: 4, skin: 4, bind: 4, root: 4, ride: 4, rise: 4 })) assert.equal(c[k].length, c.count * s, `${family} ${k}`)
    for (const k of ['position', 'normal', 'uv', 'tangent']) assert.ok(c[k].every(Number.isFinite), `${family} ${k} is finite`)
    assert.ok(c.index.every(i => i < c.count)); assert.ok(c.uv.every(x => x >= 0 && x <= 1), `${family}: pictures lie in the atlas`)
    for (let a = 0; a < 3; a++) assert.ok(Math.abs(c.min[a] - d.min[a]) < big * 0.12 && Math.abs(c.max[a] - d.max[a]) < big * 0.12, `${family} fills the same box`)
  }
})

test('the same plant gives the same cards, and the plant itself is not touched', () => {
  const d = bush(), was = [d.position.slice(), d.ink.slice(), d.index.slice()], a = cardPlant(d, { atlas: 256 }), b = cardPlant(d, { atlas: 256 })
  assert.deepEqual(a.position, b.position); assert.deepEqual(a.atlas.levels[0].ink, b.atlas.levels[0].ink); assert.deepEqual([d.position, d.ink, d.index], was)
})

test('cards look like the plant from every side', () => {
  const view = (m, yaw, pitch) => render(m, { size: [120, 120], yaw, pitch, ss: 2 }).cover, d = plant('kincoconutpalm'), c = Object.assign(cardPlant(d, { triangles: 600, atlas: 512 }), { min: d.min, max: d.max })
  for (const [yaw, pitch] of [[0.3, 0.1], [1.9, 0.1], [3.4, 0.7], [5, 0.1]]) {
    const a = view(d, yaw, pitch), b = view(c, yaw, pitch); let both = 0, any = 0
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { let p = 0, q = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { p += a[(y * 4 + j) * 120 + x * 4 + i]; q += b[(y * 4 + j) * 120 + x * 4 + i] } both += Math.min(p, q); any += Math.max(p, q) }
    assert.ok(both / any > 0.72, `from ${yaw}, ${pitch}: ${(both / any).toFixed(2)} of the outline`)
  }
})

test('the atlas: full copies down to one pixel, colour under the holes, stems without holes', () => {
  const c = cardPlant(bush(), { atlas: 256 }), { levels, size } = c.atlas; assert.equal(size, 256); assert.deepEqual(levels.map(l => l.size), [256, 128, 64, 32, 16, 8, 4, 2, 1])
  const { ink } = levels[0]; let holes = 0, black = 0, solid = 0; for (let i = 0; i < ink.length; i += 4) { if (ink[i + 3] >= 128) solid++; if (ink[i + 3] === 0) { holes++; if (!ink[i] && !ink[i + 1] && !ink[i + 2]) black++ } }
  assert.ok(solid > size * size * 0.1); assert.ok(black < holes * 0.01, `${black} of ${holes} holes are black`)
  // As much passes the cut in a copy a quarter the size, so far cards do not go bald.
  const share = l => { let n = 0; for (let i = 3; i < l.ink.length; i += 4) if (l.ink[i] >= 128) n++; return n / l.size ** 2 }; assert.ok(share(levels[2]) > share(levels[0]) * 0.75)
})

test('cards move with the plant: the same wind near every corner, and none is torn', () => {
  const d = plant('cherrybush'), c = cardPlant(d, { atlas: 256 }), big = Math.max(d.height, d.reach); let worst = 0, sum = 0
  for (const time of [0.7, 2.9]) {
    const A = pose(d, { time }), B = pose(c, { time }), move = (P, m, i) => [0, 1, 2].map(k => P[i * 3 + k] - m.position[i * 3 + k])
    for (let i = 0; i < c.count; i++) { let best = 0, e = Infinity; for (let j = 0; j < d.count; j += 3) { const q = (d.position[j * 3] - c.position[i * 3]) ** 2 + (d.position[j * 3 + 1] - c.position[i * 3 + 1]) ** 2 + (d.position[j * 3 + 2] - c.position[i * 3 + 2]) ** 2; if (q < e) { e = q; best = j } } const a = move(A, d, best), b = move(B, c, i), x = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / big; worst = Math.max(worst, x); sum += x / c.count / 2 }
    for (let t = 0; t < c.index.length; t += 3) for (let k = 0; k < 3; k++) { const i = c.index[t + k], j = c.index[t + (k + 1) % 3], l = P => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); assert.ok(Math.abs(l(B) - l(c.position)) < big * 0.05, 'a card keeps its shape') }
  }
  assert.ok(sum < 0.02, `mean drift ${sum}`); assert.ok(worst < 0.12, `worst drift ${worst}`)
  for (let i = 0; i < c.count; i++) { const p = pivot(c, i); assert.ok(p.r.every(Number.isFinite) && Math.abs(Math.hypot(...p.a) - 1) < 1e-6); rideOf(c, i) }
})

test('a sprout of a card plant is small, a grown one is itself', () => {
  const c = cardPlant(bush(), { atlas: 256 }), skin = P => { let s = 0; for (let t = 0; t < c.index.length; t += 3) { const [a, b, e] = [0, 1, 2].map(k => c.index[t + k] * 3), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[e + k] - P[a + k]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) } return s }, full = skin(c.position)
  assert.ok(skin(pose(c, { time: 0, age: 0.15 })) < full * 0.3); assert.ok(Math.abs(skin(pose(c, { time: 0, age: 1 })) / full - 1) < 0.1)
})

test('one card may hold a whole branch', () => {
  const d = plant('antlerbush'), spray = cardPlant(d, { atlas: 256 }), branch = cardPlant(d, { atlas: 256, span: 'branch' }); assert.ok(branch.cards.solid < spray.cards.solid); assert.notDeepEqual(spray.position, branch.position)
})

test('what cannot stand as cards says why, and bad options are refused', () => {
  const jelly = plant('foxfirecap'), why = whyNotCards(jelly); assert.match(why, /glass or jelly/); assert.throws(() => cardPlant(jelly), /cannot stand as cards/)
  assert.equal(whyNotCards(bush()), null); assert.match(whyNotCards({ ...bush(), lenses: [{}] }), /lens/); assert.match(whyNotCards({ ...bush(), genome: { genes: { hyper: 1 } } }), /fourth dimension/)
  assert.throws(() => cardPlant(bush(), { triangles: 10 }), /at least 60/); assert.throws(() => cardPlant(bush(), { atlas: 300 }), /pixels/); assert.throws(() => cardPlant(bush(), { span: 'twig' }), /spray/)
})

const read = async blob => { const b = Buffer.from(await blob.arrayBuffer()), n = b.readUInt32LE(12); return { json: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n), size: b.length } }
test('GLB: one alpha-tested material with its pictures inside', async () => {
  const { exportGLB } = await import('../src/three/export.js'), d = bush(), { json, bin } = await read(await exportGLB(d, { cards: { triangles: 500, atlas: 256, backs: false }, animate: false })), [m] = json.materials
  assert.equal(json.materials.length, 1); assert.equal(m.alphaMode, 'MASK'); assert.ok(Math.abs(m.alphaCutoff - 0.4) < 1e-6); assert.equal(m.doubleSided, true)
  assert.ok(m.pbrMetallicRoughness.baseColorTexture && m.pbrMetallicRoughness.metallicRoughnessTexture && m.normalTexture && m.occlusionTexture)
  for (const i of json.images) { const v = json.bufferViews[i.bufferView]; assert.equal(bin.readUInt32BE(v.byteOffset ?? 0), 0x89504e47, 'a PNG') }
  const p = json.meshes[0].primitives[0]; for (const k of ['POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0']) assert.ok(k in p.attributes, k); assert.equal(p.attributes.COLOR_0, undefined); assert.ok(json.accessors[p.indices].count / 3 <= 520)
  const { json: two } = await read(await exportGLB(d, { cards: { triangles: 500, atlas: 256 }, animate: false })); assert.ok(!two.materials[0].doubleSided); const n = two.accessors[two.meshes[0].primitives[0].indices].count, one = json.accessors[p.indices].count; assert.ok(n > one * 1.3 && n < one * 2, 'closed stems need no backs')
})
test('GLB: cards on bones and as a loop, and in the LOD bundle', async () => {
  const { exportGLB, exportLODBundle } = await import('../src/three/export.js'), d = bush(), { json } = await read(await exportGLB(d, { cards: { triangles: 300, atlas: 128 }, rig: true, maxBones: 16 }))
  assert.ok(json.skins[0].joints.length > 1); assert.ok('WEIGHTS_0' in json.meshes[0].primitives[0].attributes); assert.equal(json.animations[0].name, 'Wind')
  const { json: loop } = await read(await exportGLB(d, { cards: { triangles: 300, atlas: 128 }, frames: 6 })); assert.equal(loop.animations[0].name, 'Loop'); assert.equal(loop.meshes[0].primitives[0].targets.length, 6)
  const zip = Buffer.from(await (await exportLODBundle(d, { levels: [{ name: 'LOD0', detail: 0.2, screen: 0.3 }, { name: 'LOD1', screen: 0, detail: 0.1 }], textures: false, animate: false, cards: { triangles: 300, atlas: 128 } })).arrayBuffer()).toString('latin1')
  assert.match(zip, /"alphaCutoff": 0\.4/)
})
test('createLOD: cards stand between the meshes and the flat picture', async () => {
  const { createLOD, setAge } = await import('../src/three/index.js'), d = bush(), lod = createLOD(d.genome, { levels: [{ data: d, screen: 0 }], cards: { screen: 0.2, triangles: 300, atlas: 128 } })
  assert.equal(lod.levels.length, 2); assert.equal(lod.levels[0].screen, 0.2); const m = lod.levels[1].object; assert.ok(m.geometry.attributes.uv && m.material !== lod.levels[0].object.material); assert.ok(m.geometry.index.count / 3 <= 315)
  const copy = lod.clone(), plain = m.material; assert.equal(copy.levels[1].object.geometry, m.geometry); setAge(copy.levels[1].object, 0.5); assert.notEqual(copy.levels[1].object.material, plain); setAge(copy.levels[1].object, 1); assert.equal(copy.levels[1].object.material, plain)
  const jelly = plant('foxfirecap'), none = createLOD(jelly.genome, { levels: [{ data: jelly, screen: 0 }], cards: { triangles: 300 } }); assert.match(none.noCards, /glass/); assert.equal(none.levels.length, 2)
})
