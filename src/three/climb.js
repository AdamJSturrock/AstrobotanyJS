// Vines on the things in your scene: climbOn(wall, { genome, foot }) -> a plant mesh that has crept up it. The growing itself is
// src/climb.js, which knows nothing of three.js; here the scene's triangles are gathered for it and the result put in place.
import * as THREE from 'three/webgpu'
import { climb, climbSurface } from '../climb.js'
import { riseFlags, ROLE } from '../motion.js'
import { createPlant } from './plant.js'
import { createLOD } from './lod.js'

const known = new WeakMap(), most = 400000

/**
 * The triangles of an object and all in it, in world space, as climb() takes them: [{ position, index, matrix }].
 * Of our own plants only the bark counts, and vines that already climb are left out. Skinned meshes count as they were modelled.
 */
export function surfaceOf(object) {
  const parts = []; object.updateWorldMatrix(true, true)
  const visit = o => {
    if (!o.visible || o.userData.climb) return
    if (o.isLOD) { const best = o.levels[0]?.object; for (const c of o.children) if (c === best || !o.levels.some(l => l.object === c)) { const was = c.visible; c.visible = true; visit(c); c.visible = was } return }
    const g = o.isMesh && !o.isBatchedMesh && o.geometry, P = g?.attributes?.position
    if (P) {
      const n = P.count, position = P.isInterleavedBufferAttribute || P.normalized || P.itemSize !== 3 ? new Float32Array(n * 3) : P.array
      if (position !== P.array) for (let i = 0; i < n; i++) { position[i * 3] = P.getX(i); position[i * 3 + 1] = P.getY(i); position[i * 3 + 2] = P.getZ(i) }
      const index = o.userData.plant ? bark(g) : g.index?.array, m = o.matrixWorld
      if (o.isInstancedMesh) { const own = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, own); parts.push({ position, index, matrix: own.premultiply(m).toArray() }) } } else parts.push({ position, index, matrix: m.toArray() })
    }
    for (const c of o.children) visit(c)
  }
  visit(object); return parts
}
/** The triangles of a plant's stems and roots: a vine holds bark, not leaves. */
function bark(g) {
  const R = g.attributes.rise, I = g.index.array, end = g.groups.filter(q => q.materialIndex === 0 || q.materialIndex === 'gem').reduce((n, q) => n + q.count, 0), out = []
  const ok = i => { const role = riseFlags(R.data.array[i * R.data.stride + R.offset + 3]).role; return role === ROLE.STEM || role === ROLE.ROOT || role === ROLE.TUBER }
  for (let t = 0; t < end; t += 3) if (ok(I[t]) && ok(I[t + 1]) && ok(I[t + 2])) out.push(I[t], I[t + 1], I[t + 2])
  return Uint32Array.from(out)
}

/**
 * climbOn(object, { genome, foot, hit, height, spread, seed, detail, lod }) -> Mesh, or null when nothing is within reach of the foot.
 * object: a Mesh, a Group or the whole scene. foot: Vector3 or [x, y, z] in world space; or hit: what a Raycaster returned, which
 * also says which side was clicked. genome: as for createPlant; { family: 'wallvine', seed: 7 } or any other plant.
 * lod: true gives a PlantLOD of three simpler copies instead. The vine stands in world space: add it to the scene itself, and use
 * object.attach(vine) if it should then follow a thing that moves. It grows with setAge like any plant.
 */
export function climbOn(object, { genome = { family: 'wallvine' }, foot = null, hit = null, height = 3, spread, seed, detail = 0.5, lod = false } = {}) {
  const at = foot ?? hit?.point; if (!at) throw new Error('climbOn needs a foot: a point in world space, or hit: what a Raycaster returned')
  const p = at.isVector3 ? at.toArray() : [...at], parts = surfaceOf(object); if (!parts.length) return null
  const tris = parts.reduce((n, q) => n + (q.index ? q.index.length : q.position.length / 3) / 3, 0)
  // Sorting the triangles is most of the work on a big model, so the last surface is kept until something in it moves or changes.
  let S; if (tris < most) { const was = known.get(object), same = was?.parts.length === parts.length && parts.every((q, i) => { const w = was.parts[i]; return w.position === q.position && w.count === (q.index?.length ?? 0) && w.matrix.every((v, k) => v === q.matrix[k]) }); S = same ? was.surface : climbSurface(parts); if (!same) known.set(object, { surface: S, parts: parts.map(q => ({ position: q.position, count: q.index?.length ?? 0, matrix: q.matrix })) }) } else S = parts
  let normal = null
  if (hit?.face) { const n = hit.normal?.clone() ?? hit.face.normal.clone(), m = hit.object.matrixWorld.clone(); if (hit.instanceId !== undefined) { const own = new THREE.Matrix4(); hit.object.getMatrixAt(hit.instanceId, own); m.multiply(own) } normal = n.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m)).toArray() }
  const o = { foot: p, normal, height, spread, seed }, first = climb(genome, S, { ...o, detail }); if (!first) return null
  const vine = lod ? createLOD(first.genome, { levels: [{ data: first, screen: 0.25 }, { data: climb(genome, S, { ...o, detail: Math.min(detail, 0.2) }), screen: 0.08 }, { data: climb(genome, S, { ...o, detail: 0.05 }), screen: 0 }] }) : createPlant(first)
  vine.position.fromArray(p); vine.userData.climb = first.climb; vine.updateMatrixWorld(); return vine
}
/** Forget the surface kept for an object, after changing its geometry in place. */
export const forgetSurface = object => { known.delete(object) }
