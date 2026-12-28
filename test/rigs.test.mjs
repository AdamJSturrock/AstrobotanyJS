import test from 'node:test'
import assert from 'node:assert/strict'
import { bakeRigAnimation, buildRig, grow, pose } from '../src/index.js'
import { ROLE, riseFlags } from '../src/motion.js'

const THREE = await import('three/webgpu').catch(() => null)
const need = { skip: !THREE && 'three is not installed' }

// Families whose generators record no skeleton: clumps, chains, hangers, floaters, blocks, one with litter-like loose bits.
const LOOSE = ['springblade', 'inkveil', 'vegginger', 'chimegrass', 'paraseed', 'cosvoxel', 'holefruit', 'sfwalllung', 'bmcorkscrew', 'witchegg']
/** sfwalllung has been drawn again and now records its lungs as limbs, so it is its first edition that is loose. */
const loose = family => ({ family, seed: 3, ...(family === 'sfwalllung' ? { edition: 1 } : {}) })

const spin = (q, v) => { const [x, y, z] = v, a = 2 * (q[1] * z - q[2] * y), b = 2 * (q[2] * x - q[0] * z), c = 2 * (q[0] * y - q[1] * x); return [x + q[3] * a + q[1] * c - q[2] * b, y + q[3] * b + q[2] * a - q[0] * c, z + q[3] * c + q[0] * b - q[1] * a] }
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
/** The mesh as an engine would draw it at key k of the clip. */
function skinned(d, rig, clip, k) {
  const q = [], h = [], X = new Float32Array(d.count * 3)
  rig.bones.forEach((b, i) => {
    if (!i) { q.push([0, 0, 0, 1]); h.push(b.head); return }
    const t = clip.tracks[i - 1], at = t.positions ? [...t.positions.slice(k * 3, k * 3 + 3)] : b.localPos, o = spin(q[b.parent], at)
    q.push(mul(q[b.parent], [...t.values.slice(k * 4, k * 4 + 4)])); h.push(o.map((x, c) => x + h[b.parent][c]))
  })
  for (let i = 0; i < d.count; i++) for (let j = 0; j < 4; j++) { const w = rig.skinWeight[i * 4 + j], b = rig.skinIndex[i * 4 + j]; if (w) { const o = spin(q[b], [0, 1, 2].map(c => d.position[i * 3 + c] - rig.bones[b].head[c])); for (let c = 0; c < 3; c++) X[i * 3 + c] += w * (o[c] + h[b][c]) } }
  return X
}
const rms = (A, B, n) => { let s = 0; for (let i = 0; i < A.length; i++) s += (A[i] - B[i]) ** 2; return Math.sqrt(s / n) }
/** pose() without what a clip leaves to the engine: travelling, spinning, the fourth dimension. */
const stays = d => ({ ...d, hyper: null, genome: { ...d.genome, genes: { ...d.genome.genes, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, fall: 0 } } })

test('plants without a recorded skeleton get a true branching one', () => {
  for (const family of LOOSE) for (const maxBones of [16, 64]) {
    const d = grow(loose(family), { detail: 0.2 }), before = [d.position.slice(), d.index.slice()], rig = buildRig(d, { maxBones }), B = rig.bones, tag = `${family} ${maxBones}`
    assert.equal(rig.meta.source, 'branches', tag); assert.ok(rig.meta.limbs >= 2 && B.length <= maxBones, tag); assert.equal(rig.meta.boneCount, B.length)
    assert.equal(B[0].parent, -1); assert.equal(new Set(B.map(b => b.name)).size, B.length, `${tag}: names`)
    const size = Math.max(...[0, 1, 2].map(k => d.max[k] - d.min[k])), kids = new Set(B.slice(1).map(b => b.parent)), used = new Set()
    B.forEach((b, i) => {
      assert.equal(b.index, i); if (!i) return
      assert.ok(b.parent >= 0 && b.parent < i, `${tag}: parent of ${i}`); assert.ok([...b.head, ...b.tail, ...b.localPos, b.length, b.radius, b.flex, b.phase].every(Number.isFinite), tag)
      assert.ok(Math.hypot(...b.head.map((x, k) => x - b.tail[k])) > size * 1e-3, `${tag}: ${b.name} has no length`)
      for (let k = 0; k < 3; k++) assert.ok(b.head[k] > d.min[k] - size * 0.05 && b.head[k] < d.max[k] + size * 0.05, `${tag}: ${b.name} outside the plant`)
    })
    for (let i = 0; i < d.count; i++) { let s = 0; for (let k = 0; k < 4; k++) { const w = rig.skinWeight[i * 4 + k], b = rig.skinIndex[i * 4 + k]; assert.ok(w >= 0 && b < B.length); if (w) used.add(b); s += w } assert.ok(Math.abs(s - 1) < 1e-4, `${tag}: weights ${s}`) }
    for (let i = 1; i < B.length; i++) assert.ok(used.has(i) || kids.has(i), `${tag}: ${B[i].name} carries nothing`)
    assert.deepEqual([d.position, d.index], before, 'the mesh is left alone')
  }
})

test('the Wind clip carries the skin where pose() has it, limb by limb, and closes', () => {
  let still = 0, turned = 0, slid = 0
  // The new sfwalllung is in it too: bones cannot swell as its lungs do, but they must not shake what stands still.
  for (const plant of [...LOOSE.map(loose), { family: 'sfwalllung', seed: 3 }]) {
    const { family } = plant, d = grow(plant, { detail: 0.2 }), rig = buildRig(d), m = stays(d), full = bakeRigAnimation(rig, d), turns = bakeRigAnimation(rig, d, { stretch: false })
    assert.equal(full.tracks.length, rig.bones.length - 1); assert.ok(full.tracks[0].positions && !turns.tracks[0].positions)
    for (const t of full.tracks) { for (let c = 0; c < 4; c++) assert.ok(Math.abs(t.values[c] - t.values.at(c - 4)) < 1e-5, `${family} closes`); for (let c = 0; c < 3; c++) assert.ok(Math.abs(t.positions[c] - t.positions.at(c - 3)) < 1e-5) }
    let a = 0, b = 0, c = 0; for (const k of [6, 18, 30]) { const P = pose(m, { time: k / 12 }), n = d.count * d.height ** 2; a += rms(d.position, P, n); b += rms(skinned(d, rig, turns, k), P, n); c += rms(skinned(d, rig, full, k), P, n) }
    assert.ok(c < a * 1.02 + 1e-4, `${family}: ${c} against ${a} at rest`); still += a; turned += b; slid += c
  }
  assert.ok(turned < still * 0.95 && slid < still * 0.5, `at rest ${still}, turning ${turned}, sliding ${slid}`)
})

test('a plant with no limbs still takes the spine, and litter stays on the ground', () => {
  // A plain ball: one piece, no way through it that forks.
  const n = 12, position = [], index = []; for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) { const a = Math.PI * i / n, b = 2 * Math.PI * j / n; position.push(Math.sin(a) * Math.cos(b), 1 - Math.cos(a), Math.sin(a) * Math.sin(b)); if (i < n) index.push(i * n + j, (i + 1) * n + j, i * n + (j + 1) % n, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n) }
  const count = position.length / 3, zero = () => new Int16Array(count * 4), ball = { count, position: new Float32Array(position), index: new Uint32Array(index), bind: new Uint16Array(count * 4), root: zero(), ride: zero(), rise: zero(), box: 2, reach: 1, height: 2, min: [-1, 0, -1], max: [1, 2, 1] }
  assert.equal(buildRig(ball).meta.source, 'spine')
  const d = grow({ family: 'kinenglishoak', seed: 7, genes: { fall: 1 } }, { detail: 0.2 }), rig = buildRig(d); let litter = 0
  for (let i = 0; i < d.count; i++) if (riseFlags(d.rise[i * 4 + 3]).role === ROLE.FALL) { litter++; assert.equal(rig.skinIndex[i * 4], 0); assert.equal(rig.skinWeight[i * 4], 1) }
  assert.ok(litter > 0, 'the oak has litter')
})

test('rigged GLB and FBX of a plant without a recorded skeleton load in three.js', need, async () => {
  const { exportGLB, exportFBX } = await import('../src/three/export.js'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { FBXLoader } = await import('three/addons/loaders/FBXLoader.js'), { createPlantRig, createRigClip } = await import('../src/three/rig.js')
  const d = grow({ family: 'inkveil', seed: 3 }, { detail: 0.15 }), rig = buildRig(d, { maxBones: 48 }), near = (a, b, e, what) => assert.ok(Math.abs(a - b) < e, `${what}: ${a} and ${b}`)
  const gltf = await new GLTFLoader().parseAsync(await (await exportGLB(d, { rig: true, maxBones: 48 })).arrayBuffer(), ''), meshes = []; gltf.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o) })
  assert.ok(meshes.length); assert.equal(meshes[0].skeleton.bones.length, rig.bones.length); assert.equal(gltf.animations[0].name, 'Wind'); assert.equal(gltf.animations[0].tracks.length, 2 * (rig.bones.length - 1))
  // Played in three.js, the file moves as our own sums say.
  const own = createPlantRig(d, { maxBones: 48 }), clip = createRigClip(own), ours = skinned(d, rig, bakeRigAnimation(rig, d), 18)
  for (const [scene, anim, what] of [[gltf.scene, gltf.animations[0], 'GLB'], [own, clip, 'createPlantRig']]) {
    const mixer = new THREE.AnimationMixer(scene); mixer.clipAction(anim).play(); mixer.setTime(1.5); scene.updateMatrixWorld(true)
    let mesh = null; scene.traverse(o => { if (!mesh && o.isSkinnedMesh) mesh = o }); mesh.skeleton.update(); const v = new THREE.Vector3(), P = mesh.geometry.attributes.position
    for (let i = 0; i < d.count; i += 97) { v.fromBufferAttribute(P, i); mesh.applyBoneTransform(i, v); for (const [k, c] of ['x', 'y', 'z'].entries()) near(v[c], ours[i * 3 + k], d.height * 2e-3, `${what} vertex ${i}`) }
  }
  own.dispose()
  const fbx = new FBXLoader().parse(await (await exportFBX(d, { rig: true, maxBones: 48, textures: false, colliders: false, zip: false })).arrayBuffer(), ''); let skin = null; fbx.traverse(o => { if (o.isSkinnedMesh) skin = o })
  assert.ok(skin, 'FBX has a skin'); assert.equal(skin.skeleton.bones.length, rig.bones.length)
})
