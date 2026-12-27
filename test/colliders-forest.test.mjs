// Colliders of a forest: the index gives exactly what looking at every capsule gives, for any placement, and knows nothing of cameras.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three/webgpu'
import { capsulesOf, createForestColliders, fieldColliders, grow, ladder } from '../src/index.js'
import { fieldLayout } from '../src/ladder.js'
import { createField, createPlant } from '../src/three/plant.js'
import { forestColliders } from '../src/three/colliders.js'

let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647
const kinds = ['oak', 'netwood', 'plumepalm', 'kinappletree'].map(family => grow({ family, seed: 5 }, { detail: 0.1 }))
const spots = (n, wide) => Array.from({ length: n }, () => new THREE.Matrix4().compose(new THREE.Vector3((rnd() - 0.5) * wide, rnd() * 3, (rnd() - 0.5) * wide), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.3, rnd() * 6.3, (rnd() - 0.5) * 0.3)), new THREE.Vector3(0.6 + rnd(), 0.6 + rnd(), 0.6 + rnd())))
const flat = (c, x, z) => { const ux = c.end[0] - c.start[0], uz = c.end[2] - c.start[2], l = ux * ux + uz * uz, t = l ? Math.min(1, Math.max(0, ((x - c.start[0]) * ux + (z - c.start[2]) * uz) / l)) : 0; return Math.hypot(x - c.start[0] - ux * t, z - c.start[2] - uz * t) }
/** Every capsule of every copy, the slow way. */
function all(list) { const v = new THREE.Vector3(), out = []; list.forEach(({ data, matrices }, plant) => { const caps = capsulesOf(data); matrices.forEach((m, copy) => { const k = m.getMaxScaleOnAxis(); for (const c of caps) out.push({ plant, copy, start: v.fromArray(c.start).applyMatrix4(m).toArray(), end: v.fromArray(c.end).applyMatrix4(m).toArray(), radius: c.radius * k }) }) }); return out.filter(c => c.radius >= 0.03) }
const names = list => list.map(c => `${c.plant}/${c.copy}`).sort() // as many entries as capsules

test('the index finds what a search of every capsule finds', () => {
  const list = kinds.map(data => ({ data, matrices: spots(150, 90) })), F = createForestColliders(list), slow = all(list), out = []
  assert.equal(F.count, F.count | 0); assert.ok(F.copies === 600 && F.count > 600)
  for (let i = 0; i < 400; i++) { const x = (rnd() - 0.5) * 110, z = (rnd() - 0.5) * 110, r = rnd() * 4; assert.deepEqual(names(F.query(x, z, r, out)), names(slow.filter(c => flat(c, x, z) <= c.radius + r))) }
})

test('answers reuse the array they are given', () => { const F = createForestColliders([{ data: kinds[0], matrices: spots(20, 10) }]), out = []; F.query(0, 0, 20, out); const first = out[0]; assert.ok(first); assert.equal(F.query(0, 0, 20, out), out); assert.equal(out[0], first); F.query(900, 900, 1, out); assert.equal(out.length, 0) })

test('a walker is pushed out of a trunk and stays on its level', () => {
  const F = createForestColliders([{ data: kinds[2], matrices: [new THREE.Matrix4().makeTranslation(50, 0, -20)] }]), trunk = capsulesOf(kinds[2]).find(c => c.part === 'trunk'), y = (trunk.start[1] + trunk.end[1]) / 2, p = [50 + (trunk.start[0] + trunk.end[0]) / 2 + 0.01, y, -20 + (trunk.start[2] + trunk.end[2]) / 2]
  assert.ok(F.touching(...p, 0.3).length); assert.ok(F.push(p, 0.3)); assert.equal(p[1], y); assert.equal(F.touching(...p, 0.299).length, 0); assert.ok(!F.push([0, 1, 0], 0.3))
})

test('a scene gives the same index as its matrices, instancing and parents respected', () => {
  const m = spots(40, 30), field = createField(kinds[1], m), group = new THREE.Group(), plant = createPlant(kinds[2]); group.position.set(100, 2, -7); group.rotation.y = 1; group.add(field); plant.position.set(3, 0, 4); group.add(plant)
  const F = forestColliders(group), W = m.map(x => new THREE.Matrix4().multiplyMatrices(group.matrixWorld, x)), P = createForestColliders([{ data: kinds[1], matrices: W }, { data: kinds[2], matrices: [plant.matrixWorld] }])
  assert.deepEqual(F.objects, [field, plant]); assert.equal(F.count, P.count); assert.deepEqual(names(F.query(100, -7, 25)), names(P.query(100, -7, 25))); assert.ok(F.query(100, -7, 25).length > 20)
})

test('an endless field answers from its numbers alone', () => {
  const ladders = [ladder({ family: 'oak', seed: 5 }, { grown: [kinds[0], kinds[0]] }), ladder({ family: 'plumepalm', seed: 5 }, { grown: [kinds[2], kinds[2]] })], f = fieldLayout({ species: [{ ladders, share: 1 }], cells: [64, 64], spacing: 6, seed: 3 }), F = fieldColliders({ ...f, cells: [64, 64], spacing: 6 }), slow = []
  const list = ladders.map(l => ({ data: l.levels[0], matrices: [] })), id = ladders.map(() => []); for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) { const p = f.plantAt(x, z); if (!p.grows) continue; const k = p.height / ladders[p.ladder].height; list[p.ladder].matrices.push(new THREE.Matrix4().makeRotationY(p.turn).scale(new THREE.Vector3(k, k, k)).setPosition(p.x, 0, p.z)); id[p.ladder].push(z * 64 + x) }
  for (const c of all(list)) slow.push({ ...c, copy: id[c.plant][c.copy] })
  for (let i = 0; i < 60; i++) { const x = (rnd() - 0.5) * 380, z = (rnd() - 0.5) * 380, r = rnd() * 3; assert.deepEqual(names(F.query(x, z, r)), names(slow.filter(c => flat(c, x, z) <= c.radius + r))) }
})

test('10,000 plants are quick to ask', () => {
  const F = createForestColliders(kinds.map(data => ({ data, matrices: spots(2500, 600) }))), out = []; let t = performance.now(); for (let i = 0; i < 20000; i++) F.query((rnd() - 0.5) * 600, (rnd() - 0.5) * 600, 0.5, out); t = (performance.now() - t) / 20000
  assert.equal(F.copies, 10000); assert.ok(t < 0.2, `${(t * 1000).toFixed(1)} microseconds a query`)
})
test('bad questions are refused', () => { const F = createForestColliders([]); assert.deepEqual(F.query(0, 0, 1), []); assert.throws(() => F.query(NaN, 0, 1), RangeError); assert.throws(() => capsulesOf(kinds[0], { mode: 'all' }), RangeError) })
