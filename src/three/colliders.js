// Colliders for the plants of a scene: reads which plant each mesh is and where its copies stand, and builds the index of
// src/pipeline/forest-colliders.js. Everything is measured in world space.
import * as THREE from 'three/webgpu'
import { createForestColliders, fieldColliders } from '../pipeline/forest-colliders.js'
import { dataOf } from './plant.js'

/**
 * forestColliders(objects, options) -> { query, touching, push, count, copies, objects }.
 * objects: what createField, createPlant, createLOD or plantWorld gave you, or any group that holds some, one or a list. A result's
 * `plant` is a place in the returned `objects` (the meshes found) and `copy` its instance. A plantField is its own case: pass it alone,
 * with ground: (x, z) => height if it has one. options as for createForestColliders. Call it once the plants stand where they
 * will stand; moving the camera or a change of detail needs no rebuild.
 */
export function forestColliders(objects, options = {}) {
  if (objects?.plantAt) return fieldColliders(objects, options)
  const found = [], look = o => { if (o.isLOD) { if (o.levels[0]) look(o.levels[0].object); return } if (dataOf(o)) found.push(o); for (const c of o.children) look(c) }
  for (const o of Array.isArray(objects) ? objects : [objects]) { o.updateWorldMatrix(true, true); look(o) }
  const one = new THREE.Matrix4(), kinds = found.map(m => {
    if (!m.isInstancedMesh) return { data: dataOf(m), matrices: Float32Array.from(m.matrixWorld.elements) }
    const n = m.count, matrices = new Float32Array(n * 16); for (let i = 0; i < n; i++) { m.getMatrixAt(i, one); one.premultiply(m.matrixWorld).toArray(matrices, i * 16) } return { data: dataOf(m), matrices }
  })
  return { ...createForestColliders(kinds, options), objects: found }
}
