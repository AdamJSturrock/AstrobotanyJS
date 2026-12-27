// A dense grove of full-detail plants, drawn two ways from the same plants: as three.js instances, or through three's
// MeshletDrawingPipeline (WebGPU only), which cuts each plant into clusters of 64 triangles and, on the graphics card, skips the
// clusters that are off screen or hidden and simplifies the ones far away. For woods seen from inside; for open country out to the
// horizon use plantField, and for a single plant createPlant: cutting a plant into clusters takes roughly half as long again as growing it.
import * as THREE from 'three/webgpu'
import { pose, rootless } from '../motion.js'
import { createField, facts, toGeometry } from './plant.js'
import { plantMaterial } from './material.js'
import { fourthIn } from '../dim/warp.js'

/** The farthest any point of a plant moves from rest, in its own frame: some of its points, watched over `seconds`, and a third again. */
export function swingOf(d, { seconds = 40, looks = 32, points = 1500 } = {}) {
  const every = Math.max(1, Math.floor(d.count / points)), n = Math.ceil(d.count / every), thin = (a, w) => { if (!a) return a; const o = new a.constructor(n * w); for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) o[i * w + c] = a[i * every * w + c]; return o }
  const some = { ...d, count: n, position: thin(d.position, 3) }; for (const k of ['bind', 'skin', 'root', 'ride', 'rise', 'hyper']) some[k] = thin(d[k], 4)
  let far = 0; for (let k = 0; k < looks; k++) { const P = pose(some, { time: 0.7 + k * seconds / looks }); for (let i = 0; i < n * 3; i += 3) far = Math.max(far, Math.hypot(P[i] - some.position[i], P[i + 1] - some.position[i + 1], P[i + 2] - some.position[i + 2])) }
  return far * 1.33
}

/** Whether a plant can go through meshlets: it stays where it is planted, and has no lens and no fourth dimension. */
export const suits = d => !rootless(d.genome.genes) && !d.lenses?.length && !d.genome.genes.hyper && !fourthIn(d) && !(d.genome.genes.fall > 0)

/** The pipeline takes only surfaces seen from the front. So thin tissue, seen from both, gets a second set of points facing the other way. */
export function frontOnly(d) {
  const from = d.solidCount, thin = d.thinCount, back = new Map(), extra = []
  for (let i = from; i < from + thin; i++) if (!back.has(d.index[i])) { back.set(d.index[i], d.count + extra.length); extra.push(d.index[i]) }
  const n = d.count + extra.length, wide = (a, w) => { if (!a) return a; const o = new a.constructor(n * w); o.set(a.subarray(0, d.count * w)); extra.forEach((v, k) => { for (let c = 0; c < w; c++) o[(d.count + k) * w + c] = a[v * w + c] }); return o }
  const o = { ...d, count: n, position: wide(d.position, 3), normal: wide(d.normal, 3) }; for (const k of ['ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper']) o[k] = wide(d[k], 4)
  for (let i = d.count * 3; i < n * 3; i++) o.normal[i] = -o.normal[i]
  o.index = new Uint32Array(from + thin * 2); o.index.set(d.index.subarray(0, from + thin))
  for (let i = 0; i < thin; i += 3) { const a = from + i, b = from + thin + i; o.index[b] = back.get(d.index[a]); o.index[b + 1] = back.get(d.index[a + 2]); o.index[b + 2] = back.get(d.index[a + 1]) }
  return Object.assign(o, { solidCount: o.index.length, thinCount: 0, glassCount: 0, triangles: o.index.length / 3 })
}

/**
 * createGrove([{ data, places }], { meshlets }) -> THREE.Group. data: mesh data from grow(); places: THREE.Matrix4 per copy.
 * With meshlets the renderer must use a MeshletDrawingPipeline; the copies then never move (the plants still sway).
 */
export function createGrove(species, { meshlets = false } = {}) {
  const group = new THREE.Group()
  if (!meshlets) { for (const { data, places } of species) group.add(createField(data, places)); return group }
  // A static bundle: every copy is an object to the pipeline, but the page neither walks nor uploads them again.
  const copies = new THREE.BundleGroup(); copies.static = true; group.add(copies)
  for (const { data, places } of species) {
    const own = facts(data), geometry = toGeometry(frontOnly(data)), material = plantMaterial('solid', false, null, swingOf(data)); geometry.clearGroups()
    material.userData.plant = own // the pipeline draws all copies as one, so the material carries what a mesh would
    for (const matrix of places) { const m = new THREE.Mesh(geometry, material); m.matrixAutoUpdate = false; m.matrix.copy(matrix); m.castShadow = m.receiveShadow = true; m.userData.plant = own; copies.add(m) }
    // Clear glass is blended, which the pipeline leaves to the usual path: one instanced draw.
    if (data.glassCount) { const f = createField({ ...data, solidCount: 0, thinCount: 0, index: data.index.subarray(data.solidCount + data.thinCount) }, places); group.add(f) }
  }
  return group
}
