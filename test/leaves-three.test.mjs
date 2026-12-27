import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three/webgpu'
import { loadLeaves } from '../src/index.js'
import { createLeaf, createLitter } from '../src/three/litter.js'

test('litter in three.js: real leaves near the camera, light ones beyond, two triangles far off, and it follows the camera', async () => {
  const L = await loadLeaves(), litter = createLitter(['lantern-maple'], { size: 24, texture: 128, near: 1.2, middle: 2.4, far: 5, most: 300 }), camera = new THREE.PerspectiveCamera(); camera.position.set(0, 1.4, 0); litter.update(camera)
  const a = litter.counts(); assert.ok(a.full > 5 && a.light > a.full && a.boards > a.light, JSON.stringify(a)); assert.equal(litter.maps.size, 128)
  camera.position.set(30, 1.4, 0); litter.update(camera); const b = litter.counts(); assert.equal(b.full + b.light + b.boards, 0, 'leaves beyond the ground'); litter.dispose()
  const m = createLeaf(L.LEAVES.moonstera, { size: 0.5, level: 1 }); assert.ok(m.geometry.boundingBox.max.y > 0.3 && m.geometry.boundingBox.max.y < 0.7)
})

test('every litter mesh stays within what any graphics card reads: 16 attributes, 8 buffers, no instance matrices', async () => {
  await loadLeaves(); const litter = createLitter(['three-deck-moon', 'dusk-lantern'], { size: 12, texture: 64, most: 1500, far: 6, heaps: [{ x: 0, z: 0, r: 0.3, h: 0.1 }] }), camera = new THREE.PerspectiveCamera(); camera.position.set(0.5, 1.2, 0); litter.update(camera); let copies = 0
  litter.traverse(o => {
    if (!o.isMesh) return; assert.ok(!o.isInstancedMesh, 'three.js adds a matrix of four attributes to an InstancedMesh'); const A = Object.values(o.geometry.attributes), buffers = new Set(A.map(a => a.isInterleavedBufferAttribute ? a.data : a)); assert.ok(A.length <= 16, `${o.name}: ${A.length} attributes`); assert.ok(buffers.size <= 8, `${o.name}: ${buffers.size} buffers`)
    // What the material reads by name is on the mesh, so nothing else can add to the count.
    const read = new Set(); for (const k in o.material) if (/Node$/.test(k)) o.material[k]?.traverse?.(n => { if (n.isInstanced || n.isBufferAttributeNode || n.instanceCount) assert.fail(`${k} brings a buffer of its own`); if (typeof n._attributeName === 'string') read.add(n._attributeName) }); for (const k of read) assert.ok(o.geometry.hasAttribute(k), `${k} is missing`)
    if (o.geometry.isInstancedBufferGeometry) { const w = o.geometry.attributes.where, t = o.geometry.attributes.turn; copies += o.count; for (let i = 0; i < o.count; i += 7) { assert.ok(w.getW(i) > 0 && Number.isFinite(w.getX(i))); assert.ok(Math.abs(Math.hypot(t.getX(i), t.getY(i), t.getZ(i), t.getW(i)) - 1) < 1e-3) } }
  })
  assert.ok(copies > 500, `${copies}`); litter.dispose()
})
