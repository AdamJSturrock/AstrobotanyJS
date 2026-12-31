import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bakePBR, bakeRigAnimation, buildColliders, buildFBX, buildRig, grow, lighten, unwrapUVs,
} from '../src/index.js'

const THREE = await import('three/webgpu').catch(() => null)
const need = { skip: !THREE && 'three is not installed' }
const exp = THREE ? await import('../src/three/export.js') : {}
const rigRT = THREE ? await import('../src/three/rig.js') : {}
const { GLTFLoader } = THREE ? await import('three/addons/loaders/GLTFLoader.js') : {}

/** Read the JSON chunk out of a binary GLB ArrayBuffer for exact spec inspection. */
function parseGLBJson(buf) {
  const dv = new DataView(buf)
  assert.equal(dv.getUint32(0, true), 0x46546c67, 'valid glTF magic')
  assert.equal(dv.getUint32(4, true), 2, 'glTF version 2')
  const jsonLen = dv.getUint32(12, true)
  const jsonType = dv.getUint32(16, true)
  assert.equal(jsonType, 0x4e4f534a, 'first chunk is JSON')
  return JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)))
}

/** List entry filenames inside a store-mode ZIP buffer. */
function zipEntries(buf) {
  const bytes = new Uint8Array(buf), dv = new DataView(buf), names = []
  let p = 0
  while (p + 30 <= bytes.length && dv.getUint32(p, true) === 0x04034b50) {
    const compLen = dv.getUint32(p + 18, true)
    const nameLen = dv.getUint16(p + 26, true)
    const extraLen = dv.getUint16(p + 28, true)
    names.push(new TextDecoder().decode(bytes.subarray(p + 30, p + 30 + nameLen)))
    p += 30 + nameLen + extraLen + compLen
  }
  return names
}

const PNG_MAGIC = [137, 80, 78, 71, 13, 10, 26, 10]

test('buildRig produces valid normalized bone hierarchies for both limbed and non-limbed families', () => {
  for (const [family, seed] of [['netwood', 25], ['kinenglishoak', 7], ['skybell', 3], ['pitcher', 4]]) {
    const d = grow({ family, seed }, { detail: 0.18 })
    const rig = buildRig(d, { maxBones: 48 })
    assert.ok(rig.bones.length >= 2 && rig.bones.length <= 48, `${family}: ${rig.bones.length} bones`)
    assert.equal(rig.bones[0].name, 'Root')
    assert.equal(rig.bones[0].parent, -1)
    for (let i = 1; i < rig.bones.length; i++) {
      const b = rig.bones[i]
      assert.ok(b.parent >= 0 && b.parent < i, `${family}: bone ${i} has invalid parent ${b.parent}`)
      assert.ok(b.head.every(Number.isFinite) && b.tail.every(Number.isFinite), `${family}: non-finite bone`)
    }
    // Check every vertex's 4 weights sum strictly to 1 and reference valid bones.
    for (let v = 0; v < d.count; v++) {
      let sum = 0
      for (let k = 0; k < 4; k++) {
        const bi = rig.skinIndex[v * 4 + k]
        const w = rig.skinWeight[v * 4 + k]
        assert.ok(bi >= 0 && bi < rig.bones.length, `${family}: invalid bone index ${bi}`)
        assert.ok(w >= 0 && w <= 1.0001 && Number.isFinite(w), `${family}: invalid weight ${w}`)
        sum += w
      }
      assert.ok(Math.abs(sum - 1) < 1e-4, `${family} vert ${v}: weights sum to ${sum}`)
    }
    // Check seamless quaternion wind loop.
    const anim = bakeRigAnimation(rig, d, { seconds: 4, fps: 8 })
    assert.equal(anim.name, 'Wind')
    assert.equal(anim.tracks.length, rig.bones.length - 1)
    for (const tr of anim.tracks) {
      const last = tr.values.length - 4
      for (let c = 0; c < 4; c++) assert.ok(Math.abs(tr.values[c] - tr.values[last + c]) < 1e-5, 'loop closes')
      const ql = Math.hypot(tr.values[0], tr.values[1], tr.values[2], tr.values[3])
      assert.ok(Math.abs(ql - 1) < 1e-4, `unit quaternion (${ql})`)
    }
  }
})

test('unwrapUVs and bakePBR generate valid non-NaN UVs and PNG textures', async () => {
  const d = grow({ family: 'lungtree', seed: 7 }, { detail: 0.14 })
  const unwrapped = unwrapUVs(d, { size: 256 })
  assert.ok(unwrapped.count >= d.count)
  assert.equal(unwrapped.index.length, d.index.length)
  assert.ok(unwrapped.chartCount >= 1)
  for (let i = 0; i < unwrapped.uv.length; i++) {
    assert.ok(Number.isFinite(unwrapped.uv[i]) && unwrapped.uv[i] >= 0 && unwrapped.uv[i] <= 1, `UV out of range: ${unwrapped.uv[i]}`)
  }

  const pbr = await bakePBR(d, unwrapped, { size: 256, normalMap: true })
  assert.ok(pbr.pngs.baseColor && pbr.pngs.orm && pbr.pngs.normal)
  for (const [k, png] of Object.entries(pbr.pngs)) {
    if (!png) continue
    assert.deepEqual([...png.subarray(0, 8)], PNG_MAGIC, `${k} has valid PNG header`)
    assert.ok(png.length > 100, `${k} PNG is non-empty`)
  }
})

test('buildColliders extracts valid trunk and branch capsules', () => {
  const d = grow({ family: 'netwood', seed: 25 }, { detail: 0.16 })
  const rig = buildRig(d, { maxBones: 32 })
  const caps = buildColliders(d, { rig, maxCapsules: 12 })
  assert.ok(caps.length >= 1 && caps.length <= 12)
  for (const c of caps) {
    assert.ok(c.radius > 0 && c.height >= c.radius * 2)
    assert.ok(c.boneIndex >= 0 && c.boneIndex < rig.bones.length)
    const al = Math.hypot(...c.axis)
    assert.ok(Math.abs(al - 1) < 1e-3, `unit capsule axis (${al})`)
  }
})

test('exportGLB and exportGLTF support skeletal rigs, UV-baked PBR textures and colliders in Node', need, async () => {
  const d = grow({ family: 'netwood', seed: 25 }, { detail: 0.12 })
  const blob = await exp.exportGLB(d, {
    rig: true, maxBones: 32, windClip: true, textures: true, textureSize: 256, normalMap: true, colliders: true,
  })
  const buf = await blob.arrayBuffer()
  const json = parseGLBJson(buf)

  // Verify glTF 2.0 Skin, Skeleton animation, baked PBR images/textures, and colliders.
  assert.equal(json.skins?.length, 1, 'has 1 skin')
  assert.ok(json.skins[0].joints.length >= 2 && json.skins[0].joints.length <= 32)
  assert.ok(json.animations?.some(a => a.name === 'Wind'), 'has Wind skeletal animation')
  assert.ok(json.images?.length >= 3, `expected baked PNG images, got ${json.images?.length}`)
  assert.ok(json.materials.some(m => m.pbrMetallicRoughness?.baseColorTexture && m.pbrMetallicRoughness?.metallicRoughnessTexture && m.occlusionTexture && m.normalTexture), 'material references baked PBR textures')
  assert.ok(JSON.stringify(json.materials).length < 5000, 'the pictures are not written a second time as text')
  assert.ok(json.nodes.some(n => Array.isArray(n.extras?.colliders) && n.extras.colliders.length >= 1), 'colliders embedded in node extras')

  // Verify JSON glTF embeds data:image/png URIs too.
  const gltfText = JSON.parse(await (await exp.exportGLTF(d, { rig: true, maxBones: 16, textures: true, textureSize: 128 })).text())
  assert.ok(gltfText.images?.every(im => im.uri?.startsWith('data:image/png;base64,')))

  // Verify non-textured rigged GLB loads cleanly back through GLTFLoader as a SkinnedMesh + Skeleton.
  const riggedOnly = await exp.exportGLB(d, { rig: true, maxBones: 24, textures: false, colliders: true })
  const loaded = await new GLTFLoader().parseAsync(await riggedOnly.arrayBuffer(), '')
  let skinned = null
  loaded.scene.traverse(o => { if (o.isSkinnedMesh) skinned = o })
  assert.ok(skinned, 'GLTFLoader produces a SkinnedMesh')
  assert.ok(skinned.skeleton.bones.length >= 2 && skinned.skeleton.bones.length <= 24)
  assert.equal(loaded.animations[0]?.name, 'Wind')
})

test('exportFBX, exportOBJ, exportPLY, exportSTL, exportLODBundle and exportEngineKit all produce valid outputs', need, async () => {
  const d = grow({ family: 'pitcher', seed: 4 }, { detail: 0.1 })

  // Standalone rigged ASCII FBX 7.4
  const fbxStr = await (await exp.exportFBX(d, { rig: true, maxBones: 16, textures: false, colliders: false, zip: false })).text()
  assert.match(fbxStr, /FBXVersion: 7400/)
  assert.match(fbxStr, /"LimbNode"/)
  assert.match(fbxStr, /"Skin"/)
  assert.match(fbxStr, /"Cluster"/)
  assert.match(fbxStr, /"BindPose"/)

  // FBX + PBR ZIP
  const fbxZip = zipEntries(await (await exp.exportFBX(d, { rig: true, maxBones: 16, textures: true, textureSize: 128 })).arrayBuffer())
  assert.ok(fbxZip.some(n => n.endsWith('.fbx')) && fbxZip.some(n => n.endsWith('_baseColor.png')) && fbxZip.includes('colliders.json'))

  // OBJ + MTL + PBR ZIP
  const objZip = zipEntries(await (await exp.exportOBJ(d, { textures: true, textureSize: 128, colliders: true })).arrayBuffer())
  assert.ok(objZip.some(n => n.endsWith('.obj')) && objZip.some(n => n.endsWith('.mtl')) && objZip.some(n => n.endsWith('_baseColor.png')))

  // PLY and STL
  const ply = new Uint8Array(await (await exp.exportPLY(d)).arrayBuffer())
  assert.equal(new TextDecoder().decode(ply.subarray(0, 3)), 'ply')
  const stl = await (await exp.exportSTL(d)).arrayBuffer()
  assert.ok(stl.byteLength >= 84 + d.triangles * 50)

  // LOD bundle ZIP
  const lodZip = zipEntries(await (await exp.exportLODBundle(d.genome, {
    levels: [{ name: 'LOD0', detail: 0.14, screen: 0.3 }, { name: 'LOD1', detail: 0.08, screen: 0 }],
    rig: true, maxBones: 16, textures: true, textureSize: 128,
  })).arrayBuffer())
  assert.ok(lodZip.some(n => n.includes('LOD0.glb')) && lodZip.some(n => n.includes('LOD1.glb')) && lodZip.includes('lods.json') && lodZip.includes('genome.json'))

  // Engine Kits (all 5 targets)
  for (const [engine, expectedFile] of [
    ['blender', 'import_astrobotany.py'],
    ['godot', 'astrobotany_wind.gdshader'],
    ['unity', 'AstrobotanyColliders.cs'],
    ['unreal', 'import_astrobotany_ue.py'],
    ['threejs', 'viewer.js'],
  ]) {
    const files = zipEntries(await (await exp.exportEngineKit(d, { engine, rig: true, maxBones: 16, textures: true, textureSize: 128 })).arrayBuffer())
    assert.ok(files.some(n => n.endsWith('.glb')), `${engine}: has glb`)
    assert.ok(files.includes(expectedFile), `${engine}: has ${expectedFile}`)
    assert.ok(files.includes('README.txt'), `${engine}: has README.txt`)
  }
})

for (const [name, faces] of [
  ['exportOBJ', text => [...text.matchAll(/^f /gm)].length],
  ['exportFBX', text => Number(text.match(/PolygonVertexIndex: \*(\d+)/)?.[1]) / 3],
]) test(name + ' applies the triangle limit without feature switches', need, async () => {
  const genome = { family: 'pitcher', seed: 4 }, detail = 0.15, triangles = 1500
  const d = grow(genome, { detail }), target = lighten(d, triangles).triangles
  const options = { detail, rig: false, textures: false, colliders: false, zip: false }
  const count = async (plant, opts) => faces(await (await exp[name](plant, opts)).text())
  assert.ok(target < d.triangles)
  assert.equal(await count(d, options), d.triangles)
  assert.equal(await count(d, { ...options, triangles }), target)
  assert.equal(await count(genome, { ...options, triangles }), target)
})

test('Three.js runtime createPlantRig, createSkinnedInstances (wind + push) and createRigOverlay work cleanly', need, () => {
  const d = grow({ family: 'netwood', seed: 25 }, { detail: 0.14 })
  const rig = rigRT.createPlantRig(d, { maxBones: 32 })
  const clip = rigRT.createRigClip(rig, { seconds: 4 })
  assert.equal(clip.name, 'Wind')
  assert.ok(clip.tracks.length >= 1)

  const mats = [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(5, 0, 0)]
  const batch = rigRT.createSkinnedInstances(rig, mats)
  assert.equal(batch.userData.instances, 2)

  const a = new THREE.Vector3(), b = new THREE.Vector3()
  assert.equal(batch.getSegmentAt(0, 1, a, b), true)
  const mid = a.clone().add(b).multiplyScalar(0.5)
  const hits = batch.push(0, mid, new THREE.Vector3(1.2, 0, 0), d.height)
  assert.ok(hits >= 1, 'push affects nearby bone segments')
  batch.updateWind(0.5, 0.8, { speed: 1, direction: 30 })
  batch.updateWind(1.0, 0.8, { speed: 1, direction: 30 })
  batch.dispose()

  const ov = rigRT.createRigOverlay(d, { maxBones: 32, showBones: true, showColliders: true })
  assert.ok(ov.children.length >= 3, 'overlay has bones, joints and collider capsules')
  ov.dispose()
  rig.dispose()
})

test('local bridge server responds to inspect and export calls and blocks remote origins', need, async () => {
  const { startBridge } = await import('../tools/bridge.mjs')
  const { server, port } = await startBridge(0)
  const base = `http://127.0.0.1:${port}`
  try {
    const health = await (await fetch(`${base}/health`)).json()
    assert.equal(health.ok, true)

    // Reject missing header
    const bad = await fetch(`${base}/call`, { method: 'POST', body: JSON.stringify({ name: 'astrobotany_list' }) })
    assert.equal(bad.status, 400)

    // Reject foreign origin
    const evil = await fetch(`${base}/call`, { method: 'POST', headers: { Origin: 'https://evil.example', 'X-Astrobotany': '1' }, body: '{}' })
    assert.equal(evil.status, 403)

    // Inspect call
    const inspectRes = await (await fetch(`${base}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Astrobotany': '1' },
      body: JSON.stringify({ name: 'astrobotany_inspect', args: { genome: { family: 'netwood', seed: 25 }, detail: 0.12, maxBones: 24 } }),
    })).json()
    assert.ok(inspectRes.triangles > 0 && inspectRes.rig.boneCount >= 2 && inspectRes.colliders.length >= 1)

    // Export rigged + UV-baked GLB over the bridge
    const glbRes = await fetch(`${base}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Astrobotany': '1' },
      body: JSON.stringify({ name: 'astrobotany_export', args: { genome: { family: 'pitcher', seed: 4 }, format: 'glb', detail: 0.1, rig: true, maxBones: 16, textures: true, textureSize: 128 } }),
    })
    assert.equal(glbRes.status, 200)
    const json = parseGLBJson(await glbRes.arrayBuffer())
    assert.equal(json.skins?.length, 1)
    assert.ok(json.images?.length >= 3)
  } finally {
    await new Promise(res => server.close(res))
  }
})
