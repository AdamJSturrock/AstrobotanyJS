// Seeds: every family sets one, it is sound, it is the same every time, its code brings the plant back, and the sprout hands over to
// the plant without a jump. The whole list of families is walked with the light form; the full form is sampled.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createLineage, cross, evolve, FAMILIES, grow, growSeed, handover, poseSeed, readSeed, resolve, seedBody, seedCode, seedOf, SEED_BODIES, splice, vary } from '../src/index.js'
import { pose, riseFlags } from '../src/motion.js'

const ids = [...FAMILIES.keys()], bodies = Object.keys(SEED_BODIES)
const sound = (d, tag) => {
  assert.ok(d.count > 0 && d.index.length > 0, `${tag}: empty`); assert.equal(d.index.length, d.solidCount + d.thinCount + d.glassCount, `${tag}: lists`)
  for (const i of d.index) if (i >= d.count) assert.fail(`${tag}: index out of range`)
  for (let i = 0; i < d.count * 3; i++) if (!Number.isFinite(d.position[i]) || !Number.isFinite(d.normal[i])) assert.fail(`${tag}: not a number at ${i}`)
}
const box = d => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < d.count * 3; i++) { const k = i % 3; lo[k] = Math.min(lo[k], d.position[i]); hi[k] = Math.max(hi[k], d.position[i]) } return { lo, hi } }

test('every family sets a seed: light form sound, on the ground, under 400 triangles', () => {
  const used = {}
  for (const [i, family] of ids.entries()) {
    const seed = seedOf({ family, seed: 3 + i }, { rarity: i % 6 }), d = growSeed(seed, { form: 'scatter' }); used[seed.body] = (used[seed.body] ?? 0) + 1
    sound(d, `${family}/${seed.body}`); assert.ok(d.triangles < 400, `${family}/${seed.body}: ${d.triangles} triangles`); const { lo, hi } = box(d); assert.ok(Math.abs(lo[1]) < seed.size * 0.02, `${family}: not on the ground`)
    assert.ok(seed.size > 0.02 && seed.size < 0.25 && Math.max(...[0, 1, 2].map(k => hi[k] - lo[k])) < seed.size * 1.3, `${family}: size`)
  }
  for (const b of bodies) assert.ok(used[b] >= 8, `${b} is hardly used: ${used[b] ?? 0} of ${ids.length}`)
})

test('the full form is sound in every body, and a sample of families', () => {
  for (const [i, body] of bodies.entries()) { const family = ids[(i * 53 + 7) % ids.length], d = growSeed(seedOf({ family, seed: i }, { body, rarity: i % 6 }), { detail: 0.5 }); sound(d, `${family}/${body}`); assert.ok(d.triangles > 1200 && d.triangles < 90000, `${body}: ${d.triangles}`); assert.equal(d.genome.family, family) }
})

test('the same genome gives the same seed, and asking for one leaves the plant as it was', () => {
  const g = resolve({ family: 'netwood', seed: 9 }), before = JSON.stringify(g), a = growSeed(seedOf(g), { detail: 0.4 }), b = growSeed(seedOf(g), { detail: 0.4 })
  assert.deepEqual(seedOf(g), seedOf(g)); for (const k of ['position', 'ink', 'glow', 'index']) assert.deepEqual(a[k], b[k], k); assert.equal(JSON.stringify(g), before); assert.equal(seedBody(g), seedOf(g).body)
  const timed = growSeed(seedOf(g, { body: 'clockwork', rarity: 2 }), { detail: 0.4 }), still = timed.position.slice(); poseSeed(timed, { time: 2.4 }); assert.notDeepEqual(timed.position, still); poseSeed(timed, { time: 0 }); for (let i = 0; i < still.length; i++) assert.ok(Math.abs(timed.position[i] - still[i]) < 1e-6)
})

test('a code brings the genome back exactly, and a wrong letter is caught', () => {
  const some = ids.filter((_, i) => i % 9 === 0).map((family, i) => resolve({ family, seed: i * 7919 })), a = some[3], b = some[8]
  for (const g of [...some, vary(a, 5), evolve(b, 77, ['crowns', 'pigment']), cross(a, b, 12), splice(a, b, 4), resolve({ family: 'netwood', seed: 'words' }), resolve({ family: 'netwood', seed: 4, height: 9, genes: { arms: 9 }, name: { latin: 'Mia mea', common: 'Mine' } })]) {
    const code = seedCode(g), back = readSeed(code); assert.deepEqual(JSON.parse(JSON.stringify(back)), JSON.parse(JSON.stringify(g)), code)
  }
  const line = createLineage(), kid = line.breed(line.found(a), line.found(b), { count: 1 }).children[0].genome, bred = seedCode(kid); assert.deepEqual(readSeed(bred), kid); assert.ok(bred.length < 1300, `a bred plant: ${bred.length}`)
  sound(growSeed(seedOf(kid, { rarity: 1 }), { detail: 0.3 }), 'the seed of a bred plant')
  const plain = seedCode(some[2]); assert.ok(plain.length < 34, plain); assert.deepEqual(readSeed(` ${plain.toUpperCase()} `), some[2]); assert.ok(seedCode(vary(a, 5)).length < 700, 'a varied plant still has a short code')
  let caught = 0, tried = 0; for (let i = 0; i < plain.length; i++) for (const c of 'a7') if (plain[i] !== c && plain[i] !== '.') { tried++; try { readSeed(plain.slice(0, i) + c + plain.slice(i + 1)) } catch { caught++ } }
  assert.equal(caught, tried); assert.throws(() => readSeed('hello'), /seed code/)
  const link = 'https://example.org/#g=' + Buffer.from(JSON.stringify({ family: 'netwood', seed: 5 })).toString('base64url'); assert.deepEqual(readSeed(link), resolve({ family: 'netwood', seed: 5 }))
})

test('germination: sound at every stage, folded away at 0, root below ground and leaves up at 1', () => {
  for (const body of ['acorn', 'egg', 'samara', 'drill', 'origami', 'twins']) {
    const seed = seedOf({ family: 'maple', seed: 4 }, { body, rarity: 3 }), asleep = growSeed(seed, { detail: 0.4 }), d = growSeed(seed, { detail: 0.4, stage: 0 }), S = seed.size
    sound(d, body); const a = box(asleep), b = box(d); for (let k = 0; k < 3; k++) assert.ok(Math.abs(a.lo[k] - b.lo[k]) < S * 0.02 && Math.abs(a.hi[k] - b.hi[k]) < S * 0.02, `${body}: asleep it looks like any other seed`)
    let last = null; for (let i = 0; i <= 40; i++) { poseSeed(d, { stage: i / 20 }); sound(d, `${body} at ${i / 20}`); if (last) { let most = 0; for (let j = 0; j < last.length; j++) most = Math.max(most, Math.abs(last[j] - d.position[j])); assert.ok(most < S * 0.75, `${body} jumps ${(most / S).toFixed(2)} at ${i / 20}`) } last = d.position.slice() }
    poseSeed(d, { stage: 1 }); const c = box(d); assert.ok(c.lo[1] < -S * 0.5, 'root'); assert.ok(c.hi[1] > d.sprout.tall, 'leaves'); assert.ok(c.lo[1] >= d.min[1] - 1e-6 && c.hi[1] <= d.max[1] + 1e-6, 'bounds')
  }
})

test('handover: the plant starts exactly as tall as the sprout, in its place, and ends in its own size', () => {
  for (const [i, family] of ids.filter((_, i) => i % 70 === 4).entries()) {
    const seed = seedOf({ family, seed: 2 + i }, { rarity: 0 }), sprout = growSeed(seed, { detail: 0.3, stage: 1 }), plant = grow(seed.plant, { detail: 0.1 }), o = handover(plant, sprout), P = pose(plant, { age: o.age, time: 0 }); let lo = 1e9, hi = -1e9
    for (let j = 0; j < plant.count; j++) if (riseFlags(plant.rise[j * 4 + 3]).birth * 0.82 + 0.02 <= o.age) { const y = P[j * 3 + 1] * o.scale + o.at[1]; lo = Math.min(lo, y); hi = Math.max(hi, y) }
    assert.ok(Math.abs(hi - o.height) < o.height * 0.02, `${family}: ${hi} against ${o.height}`); const from = o.then(0), to = o.then(1); assert.deepEqual([from.age, from.scale, from.at[1]], [o.age, o.scale, o.at[1]]); assert.deepEqual([to.age, to.scale, Math.abs(to.at[1])], [1, 1, 0])
    let s = from; for (let t = 0.05; t <= 1; t += 0.05) { const q = o.then(t); assert.ok(q.age >= s.age && (o.scale > 1 || q.scale >= s.scale - 1e-9), family); s = q }
  }
})

test('in three.js: a seed, a scatter and a whole germination, with no GPU needed to build them', async () => {
  const THREE = await import('three/webgpu'), { createGermination, createSeed, createSeedScatter } = await import('../src/three/index.js')
  const m = createSeed(seedOf({ family: 'netwood', seed: 3 }, { body: 'clockwork', rarity: 1 }), { detail: 0.3 }); assert.ok(m.userData.works); const at = m.geometry.attributes.position, v = at.version; m.userData.pose({ time: 2 }); assert.ok(at.version > v)
  const s = createSeedScatter(seedOf({ family: 'maple', seed: 2 }, { rarity: 0 }), [new THREE.Matrix4(), new THREE.Matrix4()]); assert.ok(s.isInstancedMesh && s.count === 2 && s.userData.plant.triangles < 400)
  const seed = seedOf({ family: 'maple', seed: 2 }, { rarity: 0 }), g = createGermination(seed, { detail: 0.2, plant: grow(seed.plant, { detail: 0.1 }) }), u = g.userData; let tall = 0
  for (const t of [0, 0.4, 0.8, 1, 1.2, 1.6, 2]) { u.set(t, t); assert.ok(u.height >= tall - 1e-9, `height at ${t}`); tall = u.height; assert.equal(u.plant.visible, t > 0.86); assert.equal(u.sprout.visible, t < 1.5) }
  assert.equal(u.plant.scale.x, 1); assert.equal(u.plant.userData.plant.age, 1); u.dispose()
})
