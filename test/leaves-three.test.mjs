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
