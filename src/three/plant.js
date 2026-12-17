import * as THREE from 'three/webgpu'
import { grow } from '../grow.js'
import { rootless, TEMPERAMENT } from '../motion.js'
import { plantMaterials } from './material.js'

/** Mesh data from grow() (or a worker) -> BufferGeometry with up to three groups: solid, thin, glass. */
export function toGeometry(d) {
  const g = new THREE.BufferGeometry(), a = (name, array, size, n) => g.setAttribute(name, new THREE.BufferAttribute(array, size, n))
  a('position', d.position, 3); a('normal', d.normal, 3); a('ink', d.ink, 4, true); a('glow', d.glow, 4, true); a('skin', d.skin, 4, true); a('bind', d.bind, 4, true); a('root', d.root, 4, true); g.setIndex(new THREE.BufferAttribute(d.index, 1))
  if (d.solidCount) g.addGroup(0, d.solidCount, 0)
  if (d.thinCount) g.addGroup(d.solidCount, d.thinCount, 1)
  if (d.glassCount) g.addGroup(d.solidCount + d.thinCount, d.glassCount, 2)
  const c = [0, 1, 2].map(i => (d.min[i] + d.max[i]) / 2), r = Math.hypot(...[0, 1, 2].map(i => d.max[i] - d.min[i])) / 2
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), r * 1.15); g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.min), new THREE.Vector3(...d.max))
  return g
}
const facts = d => ({ genome: d.genome, height: d.height, reach: d.reach, water: d.water ? 1 : 0, triangles: d.triangles, box: d.box, age: 1, vein: d.vein, lamp: d.lamp, centre: d.body.c, radius: d.body.r, own: d.body.s, ...Object.fromEntries([...TEMPERAMENT, 'veins'].map(k => [k, d.genome.genes[k]])) })

/** createPlant({ seed: 7 }) -> Mesh. Also takes finished mesh data. It moves by itself: nothing to update. */
export function createPlant(genome, options) {
  const d = genome.position ? genome : grow(genome, options), m = new THREE.Mesh(toGeometry(d), plantMaterials())
  m.castShadow = m.receiveShadow = true; m.userData.plant = facts(d); m.name = d.genome.name.common
  if (rootless(m.userData.plant)) m.frustumCulled = false // it wanders in the shader, out of any box we could give it
  return m
}
/** 0 a sprout, 1 grown. Cheap enough to change every frame. */
export function setAge(mesh, age) { mesh.userData.plant.age = age; mesh.material = plantMaterials(age < 1) }
/** Many of one species in one draw call. matrices: array of THREE.Matrix4. */
export function createField(genome, matrices, options = { detail: 0.2 }) {
  const d = genome.position ? genome : grow(genome, options), m = new THREE.InstancedMesh(toGeometry(d), plantMaterials(), matrices.length)
  matrices.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; m.userData.plant = facts(d); m.computeBoundingSphere(); return m
}
