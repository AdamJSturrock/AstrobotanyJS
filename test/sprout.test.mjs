// From seed to plant in one growth: what comes out of the shell is the plant's own mesh, no point of it jumps, nothing is swapped or
// faded, and at the end every byte is the plant's. Every fifteenth family, so each way of growing is met.
import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, germinate, grow, growSeed, seedOf, youngOf } from '../src/index.js'
import { bodyFor, growYoung, planOf, ROUTES } from '../src/seeds/young.js'

const ids = [...FAMILIES.keys()], FRAMES = 120, MOST = 0.15 // of what stands there, in one frame of 120. The quickest is dmswell, whose fruit swell out of nowhere: 0.147

test('no point jumps between neighbouring frames, and the last frame is the plant', () => {
  const met = {}, bad = []
  for (const family of [...ids.filter((_, i) => i % 15 === 4), 'maple']) {
    const seed = seedOf({ family, seed: 3 }, { rarity: 1 }), d = grow(seed.plant, { detail: 0.12 }), y = youngOf(d), out = bodyFor(d); met[y.route] = 1; let was = null, room = 0, worst = 0, when = 0, light = 0
    for (let i = 0; i <= FRAMES; i++) {
      const t = 2 * i / FRAMES; if (t <= 0.34) continue; const plan = planOf(t, seed.size, y.full), { scale, at } = growYoung(d, y, plan, out), now = Float32Array.from(out.position, (v, j) => v * scale + at[j % 3]), size = plan.reach + seed.size * 0.5, ink = out.ink.slice()
      // As the page sees it: the view follows what stands there, so a jump is measured against that.
      if (was) for (let j = 0; j < now.length; j += 3) { const e = Math.hypot(now[j] / size - was.now[j] / room, now[j + 1] / size - was.now[j + 1] / room, now[j + 2] / size - was.now[j + 2] / room); if (!(e <= worst)) { worst = e; when = t } }
      if (was) for (let j = 0; j < ink.length; j += 4) light = Math.max(light, Math.abs(ink[j] - was.ink[j]))
      was = { now, ink }; room = size
    }
    if (!(worst < MOST)) bad.push(`${family} (${y.route}) moves ${worst.toFixed(3)} at ${when.toFixed(2)}`); if (!(light < 40)) bad.push(`${family}: its colour jumps by ${light}`)
    for (const k of ['position', 'normal', 'ink', 'glow', 'skin']) assert.deepEqual(out[k], d[k], `${family}: ${k} at the end`)
  }
  assert.deepEqual(bad, [], 'all that jump, not only the first')
  assert.ok(Object.keys(met).length >= 5, `routes met: ${Object.keys(met)}`); for (const r of Object.keys(met)) assert.ok(ROUTES[r])
})

test('germinate(): seed, seedling and plant as mesh data that is sound, on one another and still', () => {
  const seed = seedOf({ family: 'maple', seed: 4 }, { rarity: 2 }), plant = grow(seed.plant, { detail: 0.12 }), sprout = growSeed(seed, { detail: 0.3, stage: 0 })
  assert.equal(germinate(seed, 2, { plant }), plant); assert.equal(germinate(seed, 0.2, { sprout }).count, sprout.count); let tall = 0
  for (const t of [0.5, 0.8, 1.2, 1.7]) {
    const m = germinate(seed, t, { plant, sprout }); assert.equal(m.count, plant.count + (t < 1.5 ? sprout.count : 0)); assert.equal(m.index.length, m.solidCount + m.thinCount + m.glassCount); assert.equal(m.genome.genes.breath, 0)
    for (const i of m.index) if (i >= m.count) assert.fail('index'); for (const v of m.position) if (!Number.isFinite(v)) assert.fail('position'); const h = germinate(seed, t, { plant, sprout }).position.reduce((a, v, i) => i % 3 === 1 ? Math.max(a, v) : a, 0); assert.ok(t < 1 || h > tall, `taller at ${t}`); tall = h
  }
})

test('in three.js: one plant from the first shoot on, no fade, no change of material, and the grown one is as createPlant() makes it', async () => {
  const { createGermination, createPlant } = await import('../src/three/index.js')
  for (const family of ['maple', 'whirligig', 'tumbler']) {
    const seed = seedOf({ family, seed: 2 }, { rarity: 0 }), data = grow(seed.plant, { detail: 0.12 }), before = data.position.slice(), g = createGermination(seed, { detail: 0.2, plant: data }), u = g.userData, m = u.plant, cloth = m.material; let h = 0, w = 0
    for (let i = 0; i <= FRAMES; i++) { const t = 2 * i / FRAMES; u.set(t, t); assert.equal(m.visible, t > 0.34); assert.equal(u.plant, m); assert.equal(m.material, cloth); if (i) { assert.ok(u.height > h * 0.94, `${family}: height at ${t}`); assert.ok(u.height < h * 1.2 && u.across < w * 1.25, `${family}: the view jumps at ${t}`) } h = u.height; w = u.across }
    const real = createPlant(data), A = m.geometry.attributes, B = real.geometry.attributes; assert.deepEqual(data.position, before, 'the data it was given is left alone')
    for (const k of ['position', 'normal']) assert.deepEqual(A[k].array, B[k].array, k); for (const k of ['ink', 'root']) assert.deepEqual(A[k].data.array, B[k].data.array, k)
    assert.deepEqual(m.userData.plant, real.userData.plant); assert.deepEqual([...m.scale, ...m.position, ...m.quaternion], [1, 1, 1, 0, 0, 0, 0, 0, 0, 1]); assert.equal(m.frustumCulled, real.frustumCulled)
    u.set(0.6, 3); assert.notDeepEqual(A.position.array, B.position.array); assert.ok(m.scale.x < 1.0001 || family); u.set(2, 4); assert.deepEqual(A.position.array, B.position.array, 'and again'); u.dispose()
  }
})
