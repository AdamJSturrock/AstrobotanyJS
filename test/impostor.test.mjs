import test from 'node:test'
import assert from 'node:assert/strict'
import { grow } from '../src/index.js'

const three = await import('three/webgpu').catch(() => null), skip = !three && 'three.js is not installed'
const I = three && await import('../src/three/impostor.js'), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`)
const angle = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180 / Math.PI
const around = []; for (let a = 0.03; a < 6.28; a += 0.31) for (let e = 0; e < 1.57; e += 0.13) around.push([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)])

test('impostor: a direction goes into the square of views and comes back', { skip }, () => {
  for (const d of around) { const q = I.hemiEncode(d), r = I.hemiDecode(q); assert.ok(q.every(v => v >= -1e-9 && v <= 1 + 1e-9)); d.forEach((v, i) => near(v, r[i])) }
  assert.deepEqual(I.hemiEncode([0, 1, 0]), [0.5, 0.5]); assert.ok(I.hemiEncode([1, 0, 0]).some(v => v === 0 || v === 1), 'the horizon is the edge')
  assert.deepEqual(I.hemiEncode([0.6, -0.5, 0.3]), I.hemiEncode([0.6, 0, 0.3])); assert.deepEqual(I.hemiEncode([0, -1, 0]), [0.5, 0.5])
})

test('impostor: a picture stands upright and square to the way it was taken', { skip }, () => {
  for (const d of around) { const { right, up } = I.viewFrame(d), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; for (const [a, b, v] of [[right, d, 0], [up, d, 0], [up, right, 0], [right, right, 1], [up, up, 1]]) near(dot(a, b), v, 1e-6); assert.ok(up[1] > -1e-9); near(right[1], 0) }
})

test('impostor: the three nearest views surround the eye, add to one and change without a jump', { skip }, () => {
  for (const N of [3, 8, 13]) for (const d of around) {
    const v = I.nearestViews(d, N); assert.equal(v.length, 3); near(v.reduce((s, q) => s + q.weight, 0), 1, 1e-9)
    for (const { view, weight } of v) { assert.ok(weight >= -1e-9 && view.every(i => Number.isInteger(i) && i >= 0 && i < N)); assert.ok(weight < 1e-6 || angle(I.hemiDecode(view.map(i => i / (N - 1))), d) < 270 / (N - 1)) }
  }
  // Exactly at a view, only that view counts.
  for (const view of [[0, 0], [3, 5], [7, 7], [4, 0]]) near(I.nearestViews(I.hemiDecode(view.map(i => i / 7)), 8).filter(q => q.view.join() === view.join()).reduce((s, q) => s + q.weight, 0), 1, 1e-6)
  // A small turn moves every view's weight a little.
  const weights = a => new Map(I.nearestViews([Math.sin(a) * 0.9, Math.sqrt(0.19), Math.cos(a) * 0.9], 8).map(q => [q.view.join(), q.weight]))
  for (let a = 0; a < 6.283; a += 0.002) { const p = weights(a), q = weights(a + 0.002); for (const k of new Set([...p.keys(), ...q.keys()])) assert.ok(Math.abs((p.get(k) ?? 0) - (q.get(k) ?? 0)) < 0.05) }
})

test('impostor: options are checked and priced', { skip }, () => {
  const o = I.impostorOptions(); assert.equal(o.size, 768); assert.equal(o.bytes, 768 * 768 * 16); assert.equal(I.impostorOptions({ views: undefined }).views, 8)
  for (const bad of [{ views: 2 }, { views: 4.5 }, { tile: 100 }, { tile: 1024 }, { supersample: 9 }, { blend: 2 }, { edges: 'soft' }, { views: 16, tile: 512 }]) assert.throws(() => I.impostorOptions(bad), RangeError)
})

test('impostor: the drum round a plant holds it, whichever way it is seen', { skip }, () => {
  for (const family of ['kinenglishoak', 'gillcap', 'nerveplexus']) {
    const d = grow({ family, seed: 5 }, { detail: 0.1 }), k = I.measure(d); assert.equal(I.whyNotImpostor(d), null); for (const v of ['soft', 'pearl', 'beat', 'phase']) assert.ok(k[v] >= 0 && k[v] < 5, `${v} ${k[v]}`)
    for (const D of around.filter((_, i) => i % 7 === 0)) {
      const f = I.viewFrame(D), [w, h] = I.drumSize(k.r, k.h, D[1])
      for (let i = 0; i < d.count; i += 5) { if (d.position[i * 3 + 1] < -d.height * 0.03) continue; const p = [0, 1, 2].map(a => d.position[i * 3 + a] - k.centre[a]), at = v => Math.abs(p[0] * v[0] + p[1] * v[1] + p[2] * v[2]); assert.ok(at(f.right) <= w * 1.0001 && at(f.up) <= h * 1.0001) }
    }
  }
})

test('impostor: plants a card cannot show are refused with the reason', { skip }, () => {
  for (const [genes, why] of [[{ hover: 0.5 }, /floats/], [{ spin: 1 }, /spins/], [{ hyper: 0.4 }, /fourth/]]) assert.match(I.whyNotImpostor({ genome: { genes } }), why)
  assert.match(I.whyNotImpostor({ genome: { genes: {} }, lenses: [{}] }), /lens/); assert.equal(I.whyNotImpostor({ genome: { genes: {} } }), null)
  assert.match(I.whyNotImpostor(grow({ family: 'skybell', seed: 5 }, { detail: 0.1 })), /card/)
  assert.throws(() => I.bakeImpostor({ initialized: true }, grow({ family: 'skybell', seed: 5 }, { detail: 0.1 })), /cannot be an impostor/)
})

test('createLOD: a card level fades in as the mesh hands over, and nothing changes without one', { skip }, async () => {
  const { createLOD } = await import('../src/three/lod.js'), genome = { family: 'gillcap', seed: 5 }, plain = createLOD(genome); assert.equal(plain.card, -1); assert.ok(plain.levels.every(l => l.object.userData.plant))
  assert.throws(() => createLOD(genome, { impostor: true }), /renderer/)
  const baked = { geometry: new three.PlaneGeometry(2, 2), material: new three.MeshBasicMaterial(), name: 'x' }, lod = createLOD(genome, { cull: 0.01, impostor: { impostor: baked, screen: 0.1, fade: 0.25 } }), copy = lod.clone()
  for (const l of [lod, copy]) {
    const eye = new three.PerspectiveCamera(50, 1, 0.1, 1e5), from = share => { eye.position.set(0, 0, l.size / (2 * share * Math.tan(50 * Math.PI / 360))); eye.updateMatrixWorld(); l.update(eye); return l.levels.map(q => +q.object.visible).join('') }
    const n = l.card, only = (...on) => l.levels.map((_, i) => +on.includes(i)).join(''); assert.equal(l.levels.length, n + 2)
    assert.equal(from(0.13), only(n - 1)); assert.equal(from(0.115), only(n - 1, n)); near(l.cardShown(eye), 0.4, 1e-6); assert.equal(from(0.1001), only(n - 1, n)); near(l.cardShown(eye), 0.996, 1e-3)
    assert.equal(from(0.0999), only(n)); assert.equal(l.cardShown(eye), 1); assert.equal(from(0.005), only(n + 1))
    l.setAge(0.5); assert.equal(from(0.05), only(n - 1), 'a growing plant stays a mesh'); l.setAge(1); assert.equal(from(0.05), only(n))
  }
})

test('impostor: whatever its edges, a card is cut to the plant and never a solid square', { skip }, async () => {
  const three = await import('three/webgpu'), { impostorMaterial } = await import('../src/three/impostor.js'), t = new three.DataTexture(new Uint8Array(4), 1, 1)
  for (const edges of ['dither', 'blend', 'cut']) { const m = impostorMaterial({ edges, views: 5, tile: 64, size: 320, textures: [t, t, t], centre: [0, 1, 0], r: 1, h: 1, height: 2, deep: 1, soft: 0, pearl: 0, beat: 1, phase: 0, blend: 3, depth: true, plant: { genome: { genes: {} } } }); assert.ok(m.maskNode, `${edges}: nothing cuts it out`) }
})
