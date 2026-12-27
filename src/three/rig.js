// Runtime skeletal rigs, wind animation clips, interactive branch push/contact, and viewport overlays for three.js.
import * as THREE from 'three/webgpu'
import { grow } from '../index.js'
import { wire } from '../features.js'
import { bakeRigAnimation, buildColliders, buildRig } from '../pipeline/index.js'

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x

const unit = N => {
  const o = new Float32Array(N.length)
  for (let j = 0; j < N.length; j += 3) {
    const l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1
    o[j] = N[j] / l; o[j + 1] = N[j + 1] / l; o[j + 2] = N[j + 2] / l
  }
  return o
}

const tint = d => {
  const c = new Float32Array(d.count * 3)
  for (let i = 0; i < d.count; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (d.ink[i * 4 + k] / 255) ** 2 * (0.45 + 0.55 * d.ink[i * 4 + 3] / 255)
  return c
}

/**
 * createPlantRig(plantOrGenome, options) -> THREE.Group containing a SkinnedMesh + Skeleton.
 * options: detail (0.5), maxBones (64), includeRoots (false).
 */
export function createPlantRig(plant, { detail = 0.5, maxBones = 64, includeRoots = false } = {}) {
  const d = plant.position ? plant : grow(plant, { detail })
  const rig = buildRig(d, { maxBones, includeRoots })

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3))
  g.setAttribute('color', new THREE.BufferAttribute(tint(d), 3))
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(rig.skinIndex, 4))
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(rig.skinWeight, 4))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  g.computeBoundingBox(); g.computeBoundingSphere()

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.08, side: THREE.DoubleSide })
  const threeBones = rig.bones.map(b => {
    const bone = new THREE.Bone()
    bone.name = b.name
    bone.position.set(b.localPos[0], b.localPos[1], b.localPos[2])
    bone.userData.astrobotany = { tip: b.tail, length: b.length, radius: b.radius, flex: b.flex, phase: b.phase, depth: b.depth }
    return bone
  })
  for (let i = 1; i < rig.bones.length; i++) threeBones[rig.bones[i].parent].add(threeBones[i])
  const inverses = rig.bones.map((_, i) => new THREE.Matrix4().fromArray(rig.inverseBindMatrices, i * 16))
  const skeleton = new THREE.Skeleton(threeBones, inverses)

  const mesh = new THREE.SkinnedMesh(g, mat)
  mesh.name = 'plant'
  const root = new THREE.Group()
  root.name = d.genome?.name?.common || 'Plant'
  root.add(threeBones[0])
  root.add(mesh)
  root.updateMatrixWorld(true)
  mesh.bind(skeleton)
  root.userData = { genome: d.genome, rig, meshData: d }
  root.dispose = () => { g.dispose(); mat.dispose(); skeleton.dispose() }
  return root
}

/**
 * createRigClip(rigGroup, options) -> THREE.AnimationClip ("Wind").
 * Playable with THREE.AnimationMixer on a rig from createPlantRig(), where it follows the plant's own movement limb by limb, or on a
 * loaded rigged GLB, where it is a plain sway. options: seconds (6), fps (12), strength (1), direction (degrees), stretch (true: joints
 * slide a little too, as the plant's limbs do; false: turns only).
 */
export function createRigClip(root, { seconds = 6, fps = 12, strength = 1, direction, name = 'Wind', stretch } = {}) {
  const rig = root.userData?.rig ?? extractRigFromObject(root)
  const anim = bakeRigAnimation(rig, root.userData?.meshData ?? null, { seconds, fps, strength, direction, name, stretch })
  const tracks = anim.tracks.flatMap(tr => [new THREE.QuaternionKeyframeTrack(`${tr.boneName}.quaternion`, tr.times, tr.values), ...(tr.positions ? [new THREE.VectorKeyframeTrack(`${tr.boneName}.position`, tr.times, tr.positions)] : [])])
  return new THREE.AnimationClip(anim.name, anim.duration, tracks)
}

/** Reconstruct lightweight bone metadata from any loaded glTF/GLB scene containing a SkinnedMesh. */
function extractRigFromObject(root) {
  let skinned = null
  root.traverse(o => { if (!skinned && o.isSkinnedMesh && o.skeleton) skinned = o })
  if (!skinned) throw new Error('createSkinnedInstances: no SkinnedMesh found in model')
  root.updateMatrixWorld(true)
  const list = skinned.skeleton.bones
  const idxMap = new Map(list.map((b, i) => [b, i]))
  const wp = new THREE.Vector3()
  const bones = list.map((b, i) => {
    const meta = b.userData?.astrobotany ?? {}
    b.getWorldPosition(wp)
    const head = [wp.x, wp.y, wp.z]
    const parent = idxMap.has(b.parent) ? idxMap.get(b.parent) : -1
    const tail = meta.tip ? [...meta.tip] : [head[0], head[1] + (meta.length ?? 0.3), head[2]]
    return {
      index: i,
      name: b.name || `Bone_${i}`,
      parent,
      head,
      tail,
      localPos: [b.position.x, b.position.y, b.position.z],
      length: meta.length ?? Math.max(0.05, Math.hypot(tail[0] - head[0], tail[1] - head[1], tail[2] - head[2])),
      radius: meta.radius ?? 0.08,
      flex: meta.flex ?? clamp(i / Math.max(1, list.length - 1)),
      phase: meta.phase ?? (i * 0.17) % 1,
      depth: meta.depth ?? (i === 0 ? -1 : 0),
    }
  })
  return { bones, skinned }
}

/** Clone a SkinnedMesh + its Skeleton cleanly so each instance can bend independently under wind and contact pushes. */
function cloneSkinned(sourceRoot) {
  let srcMesh = null
  sourceRoot.traverse(o => { if (!srcMesh && o.isSkinnedMesh && o.skeleton) srcMesh = o })
  if (!srcMesh) throw new Error('createSkinnedInstances: model contains no SkinnedMesh')
  const srcBones = srcMesh.skeleton.bones
  const idxMap = new Map(srcBones.map((b, i) => [b, i]))
  const newBones = srcBones.map(b => {
    const c = new THREE.Bone()
    c.name = b.name
    c.position.copy(b.position)
    c.quaternion.copy(b.quaternion)
    c.scale.copy(b.scale)
    c.userData = { ...b.userData }
    return c
  })
  for (let i = 0; i < srcBones.length; i++) {
    const p = idxMap.get(srcBones[i].parent)
    if (p !== undefined) newBones[p].add(newBones[i])
  }
  const inverses = srcMesh.skeleton.boneInverses.map(m => m.clone())
  const skeleton = new THREE.Skeleton(newBones, inverses)
  const mesh = new THREE.SkinnedMesh(srcMesh.geometry, srcMesh.material)
  mesh.name = srcMesh.name
  const group = new THREE.Group()
  group.add(newBones[0])
  group.add(mesh)
  group.updateMatrixWorld(true)
  mesh.bind(skeleton)
  return { group, mesh, bones: newBones, skeleton }
}

/**
 * createSkinnedInstances(model, matrices) -> THREE.Group with procedural wind and interactive branch contact.
 * Accepts a rig from createPlantRig() or a gltf.scene from GLTFLoader.
 * Methods:
 *   updateWind(seconds, strength, { speed, direction })
 *   push(index, worldPoint, impulseVec3, radius) -> affected bone count
 *   getSegmentAt(index, boneIndex, outStart, outEnd)
 *   setMatrixAt(index, matrix4)
 *   dispose()
 */
export function createSkinnedInstances(model, matrices = [new THREE.Matrix4()]) {
  const { bones: templateBones } = extractRigFromObject(model)
  const batch = new THREE.Group()
  batch.name = 'AstrobotanySkinnedInstances'

  const euler = new THREE.Euler(0, 0, 0, 'XYZ')
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vDir = new THREE.Vector3(), invM = new THREE.Matrix4()
  const instances = matrices.map((mat, idx) => {
    const inst = cloneSkinned(model)
    inst.group.matrixAutoUpdate = false
    inst.group.matrix.copy(mat)
    inst.group.updateMatrixWorld(true)
    batch.add(inst.group)
    return {
      ...inst,
      phaseOffset: ((idx * 0.6180339887) % 1) * Math.PI * 2,
      // Per-bone damped spring offsets [rx, rz, vx, vz] for interactive contact pushes.
      bend: templateBones.map(() => [0, 0, 0, 0]),
    }
  })

  let lastTime = 0

  batch.setMatrixAt = (index, matrix) => {
    const inst = instances[index]
    if (!inst) return
    inst.group.matrix.copy(matrix)
    inst.group.updateMatrixWorld(true)
  }

  batch.getSegmentAt = (index, boneIndex, outStart, outEnd) => {
    const inst = instances[index]
    if (!inst || !inst.bones[boneIndex]) return false
    const bone = inst.bones[boneIndex]
    const meta = templateBones[boneIndex]
    inst.group.updateMatrixWorld(true)
    outStart.set(0, 0, 0).applyMatrix4(bone.matrixWorld)
    const dx = meta.tail[0] - meta.head[0], dy = meta.tail[1] - meta.head[1], dz = meta.tail[2] - meta.head[2]
    outEnd.set(dx, dy, dz).applyMatrix4(bone.matrixWorld)
    return true
  }

  batch.push = (index, point, impulse, radius = 1.0) => {
    const inst = instances[index]
    if (!inst || radius <= 0) return 0
    inst.group.updateMatrixWorld(true)
    invM.copy(inst.group.matrixWorld).invert()
    const localImp = vDir.copy(impulse).transformDirection(invM).multiplyScalar(impulse.length())
    let hits = 0
    for (let bi = 1; bi < inst.bones.length; bi++) {
      batch.getSegmentAt(index, bi, vA, vB)
      const midX = (vA.x + vB.x) * 0.5, midY = (vA.y + vB.y) * 0.5, midZ = (vA.z + vB.z) * 0.5
      const d = Math.hypot(midX - point.x, midY - point.y, midZ - point.z)
      if (d > radius) continue
      const falloff = (1 - d / radius) ** 2 * (0.35 + 0.65 * templateBones[bi].flex)
      const state = inst.bend[bi]
      state[0] = clamp(state[0] + localImp.z * falloff * 0.45, -0.9, 0.9)
      state[1] = clamp(state[1] - localImp.x * falloff * 0.45, -0.9, 0.9)
      hits++
    }
    return hits
  }

  batch.updateWind = (seconds, strength = 0.7, { speed = 1, direction = 0 } = {}) => {
    const dt = seconds < lastTime ? 0 : Math.min(0.1, seconds - lastTime)
    if (seconds < lastTime) {
      for (const inst of instances) for (const st of inst.bend) { st[0] = 0; st[1] = 0; st[2] = 0; st[3] = 0 }
    }
    lastTime = seconds
    const rad = direction * Math.PI / 180
    const wx = Math.cos(rad), wz = Math.sin(rad)
    const t = seconds * speed

    for (const inst of instances) {
      for (let bi = 1; bi < inst.bones.length; bi++) {
        const meta = templateBones[bi]
        const st = inst.bend[bi]
        // Spring-damper settle back to rest over ~2 seconds.
        if (dt > 0 && (Math.abs(st[0]) > 1e-4 || Math.abs(st[1]) > 1e-4 || Math.abs(st[2]) > 1e-4 || Math.abs(st[3]) > 1e-4)) {
          const k = 14, damp = 4.8
          st[2] += (-k * st[0] - damp * st[2]) * dt
          st[3] += (-k * st[1] - damp * st[3]) * dt
          st[0] += st[2] * dt
          st[1] += st[3] * dt
        }
        const ph = inst.phaseOffset + meta.phase * Math.PI * 2 + bi * 0.37
        const amp = strength * 0.055 * (0.3 + 0.7 * meta.flex) * (1 + Math.min(2, Math.max(0, meta.depth)) * 0.25)
        const sway = (Math.sin(t * 1.35 - ph) + 0.35 * Math.sin(t * 2.7 - ph * 1.3)) * amp
        const cross = Math.cos(t * 1.15 - ph + 0.7) * amp * 0.45
        const rx = sway * wz + cross * wx + st[0]
        const rz = -sway * wx + cross * wz + st[1]
        const ry = Math.sin(t * 1.1 - ph) * amp * 0.22
        euler.set(rx, ry, rz)
        inst.bones[bi].quaternion.setFromEuler(euler)
      }
      inst.group.updateMatrixWorld(true)
    }
  }

  batch.dispose = () => {
    for (const inst of instances) { inst.skeleton.dispose(); batch.remove(inst.group) }
  }
  batch.userData = { instances: instances.length, boneCount: templateBones.length }
  return batch
}

/**
 * createRigOverlay(meshData, options) -> THREE.Group visualizing skeleton bones, joint spheres and collision capsules.
 * Used in the Studio viewport so users can inspect the generated rig and colliders live before exporting.
 */
export function createRigOverlay(d, { maxBones = 64, showBones = true, showColliders = true } = {}) {
  const group = new THREE.Group()
  group.name = 'RigOverlay'
  const rig = buildRig(d, { maxBones })
  const disposables = []

  if (showBones && rig.bones.length > 1) {
    const pts = []
    for (let i = 1; i < rig.bones.length; i++) {
      const b = rig.bones[i]
      pts.push(b.head[0], b.head[1], b.head[2], b.tail[0], b.tail[1], b.tail[2])
      if (b.parent >= 0) {
        const p = rig.bones[b.parent]
        if (Math.hypot(p.tail[0] - b.head[0], p.tail[1] - b.head[1], p.tail[2] - b.head[2]) > 1e-3) {
          pts.push(p.head[0], p.head[1], p.head[2], b.head[0], b.head[1], b.head[2])
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    const lineMat = new THREE.LineBasicMaterial({ color: 0x36f0e0, depthTest: false, transparent: true, opacity: 0.92 })
    const lines = new THREE.LineSegments(lineGeo, lineMat)
    lines.renderOrder = 999
    group.add(lines)
    disposables.push(lineGeo, lineMat)

    // Joint markers
    const jRad = Math.max(0.018, (d.height || 1) * 0.012)
    const sphereGeo = new THREE.SphereGeometry(jRad, 8, 6)
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true, opacity: 0.95 })
    const joints = new THREE.InstancedMesh(sphereGeo, sphereMat, rig.bones.length)
    joints.renderOrder = 1000
    const m = new THREE.Matrix4()
    rig.bones.forEach((b, i) => { m.makeTranslation(b.head[0], b.head[1], b.head[2]); joints.setMatrixAt(i, m) })
    joints.instanceMatrix.needsUpdate = true
    group.add(joints)
    disposables.push(sphereGeo, sphereMat)
  }

  if (showColliders) {
    const caps = buildColliders(d, { rig })
    const colMat = new THREE.MeshBasicMaterial({ color: 0xff7b72, wireframe: true, depthTest: false, transparent: true, opacity: 0.55 })
    disposables.push(colMat)
    const up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3()
    for (const c of caps) {
      const segLen = Math.max(0.01, c.height - c.radius * 2)
      const capGeo = new THREE.CapsuleGeometry(c.radius, segLen, 4, 10)
      const mesh = new THREE.Mesh(capGeo, colMat)
      mesh.position.set(c.center[0], c.center[1], c.center[2])
      axis.set(c.axis[0], c.axis[1], c.axis[2]).normalize()
      if (axis.lengthSq() > 0.01) mesh.quaternion.setFromUnitVectors(up, axis)
      mesh.renderOrder = 998
      group.add(mesh)
      disposables.push(capGeo)
    }
  }

  group.userData = { rig, colliderCount: showColliders ? buildColliders(d, { rig }).length : 0 }
  group.dispose = () => { for (const x of disposables) x.dispose?.() }
  return group
}

// The switch `colliders`: capsules in the plant's own space, in plant.userData.colliders.
wire('colliders', (plant, _options, d) => { plant.userData.colliders = buildColliders(d) })
