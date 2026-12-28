// docs/EXPORTS.md says which feature comes with a plant into which file. Here every feature is exported on and off in every format, the
// files are read back, and what is in them must be what the table says: no more and no less.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { featuresFor, hook } from '../src/pipeline/carry.js'
import { addFeature, asked, carriedBy, dress, FEATURES, featuresOf, FORMATS, grow, infuse, packFeatures, readFeatures, withFeatures } from '../src/index.js'
import { page } from '../tools/exports-table.mjs'

const THREE = await import('three/webgpu').catch(() => null), need = { skip: !THREE && 'three is not installed' }
const at = f => `three/addons/loaders/${f}Loader.js`, exp = THREE ? await import('../src/three/export.js') : {}
const [{ GLTFLoader }, { FBXLoader }, { OBJLoader }, { USDZLoader }, { PLYLoader }, { STLLoader }] = THREE ? await Promise.all(['GLTF', 'FBX', 'OBJ', 'USDZ', 'PLY', 'STL'].map(f => import(at(f)))) : Array(6).fill({})
globalThis.window ??= globalThis; globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(_) {} }) }

globalThis.ProgressEvent ??= class extends Event {}
const quiet = async f => { const { warn, error } = console; console.warn = console.error = () => {}; try { return await f() } finally { console.warn = warn; console.error = error } }
const text = b => new TextDecoder().decode(b)
/** The files in a stored zip. */
function unzip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map(); let p = 0
  while (p + 30 <= b.length && v.getUint32(p, true) === 0x04034b50) { const size = v.getUint32(p + 18, true), n = v.getUint16(p + 26, true), x = v.getUint16(p + 28, true), from = p + 30 + n + x; assert.equal(v.getUint16(p + 8, true), 0, 'stored, not squeezed'); out.set(text(b.subarray(p + 30, p + 30 + n)), b.slice(from, from + size)); p = from + size }
  return out
}
const jsonOf = b => { const v = new DataView(b.buffer, b.byteOffset); return v.getUint32(0, true) === 0x46546c67 ? JSON.parse(text(b.subarray(20, 20 + v.getUint32(12, true)))) : JSON.parse(text(b)) }
const whole = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)

const PLANT = grow({ family: 'sporecannon', seed: 3, edition: 1 }, { detail: 0.12 }), BIG = grow({ family: 'pitcher', seed: 4 }, { detail: 0.12 }) // the first has everything there is to switch (in its first edition: the second has no glass); the second is large enough to make lighter
const LEAFY = grow({ family: 'kinredmaple', seed: 5 }, { detail: 0.12 }), SAWN = grow({ family: 'kinredmaple', seed: 5 }, { detail: 0.08, saw: { share: 0.4 } }), OF = { gems: grow({ family: 'swordspar', seed: 3 }, { detail: 0.08 }), cards: LEAFY, saw: SAWN, litter: LEAFY, element: grow(infuse({ family: 'pitcher', seed: 4 }, { mix: { Mellune: 0.6, Umb: 0.4 } }, 0.7), { detail: 0.08 }) }
const MAKE = { glb: 'exportGLB', gltf: 'exportGLTF', fbx: 'exportFBX', obj: 'exportOBJ', usdz: 'exportUSDZ', ply: 'exportPLY', stl: 'exportSTL', lods: 'exportLODBundle', kit: 'exportEngineKit' }
const SMALL = { textures: false, colliders: false, textureSize: 64, maxBones: 12, rig: false, normalMap: false, levels: [{ name: 'LOD0', detail: 0.12, screen: 0.3 }, { name: 'LOD1', detail: 0.06, screen: 0 }], engine: 'godot', detail: 0.12 }
/** Export and read back: { files, main (its bytes), json, scene, clips, data }. */
async function read(format, features, options = {}, plant = PLANT) {
  const blob = await exp[MAKE[format]](format === 'lods' && !plant.saw ? plant.genome : plant, { ...SMALL, ...options, features }), bytes = new Uint8Array(await blob.arrayBuffer()), zipped = blob.type === 'application/zip', files = zipped ? unzip(bytes) : new Map()
  const ends = { lods: '_LOD0.glb', kit: '.glb', glb: '.glb', gltf: '.gltf', fbx: '.fbx', obj: '.obj', usdz: '.usdz', ply: '.ply', stl: '.stl' }[format], main = zipped ? files.get([...files.keys()].find(n => n.endsWith(ends) && !/_LOD[12]\.glb$/.test(n.replace('_LOD0', '')))) : bytes
  const o = { format, files, main, zipped, bytes, json: null, scene: null, clips: [], data: files.has('plant.json') ? JSON.parse(text(files.get('plant.json'))) : null }
  if (['glb', 'gltf', 'lods', 'kit'].includes(format)) { o.json = jsonOf(main); if (!options.textures) { const g = await new GLTFLoader().parseAsync(format === 'gltf' ? text(main) : whole(main), ''); o.scene = g.scene; o.clips = g.animations } o.data = o.json.nodes.find(n => n.extras?.astrobotany)?.extras.astrobotany ?? o.data }
  else if (format === 'fbx') { o.scene = await quiet(() => new FBXLoader().parse(whole(main), '')); o.clips = o.scene.animations }
  else if (format === 'obj') o.scene = new OBJLoader().parse(text(main))
  else if (format === 'usdz') { o.scene = await quiet(() => new USDZLoader().parse(whole(main))); o.usda = [...unzip(main)].filter(([n]) => n.endsWith('.usda')).map(([, b]) => text(b)).join('\n') }
  else if (format === 'ply') o.scene = new THREE.Mesh(new PLYLoader().parse(whole(main)))
  else o.scene = new THREE.Mesh(new STLLoader().parse(whole(main)))
  o.scene?.updateMatrixWorld(true); return o
}
/** The same but for the numbers three's USDZ exporter gives its materials, which count up. */
const same = (a, b) => a.format === 'usdz' ? a.zipped === b.zipped && a.usda.replace(/_\d+/g, '') === b.usda.replace(/_\d+/g, '') : Buffer.compare(a.bytes, b.bytes) === 0
const materials = o => { const l = []; o.scene.traverse(m => { if (m.isMesh) l.push(...[m.material].flat()) }); return l }
const names = o => { const l = []; o.scene.traverse(m => l.push(m.name)); return l }
const clip = (o, name) => o.clips.find(c => c.name === name), mtl = o => { const n = [...o.files.keys()].find(n => n.endsWith('.mtl')); return n ? text(o.files.get(n)) : '' }
const png = b => b && b[1] === 80 && b[2] === 78 && b[3] === 71 ? [new DataView(b.buffer, b.byteOffset).getUint32(16), new DataView(b.buffer, b.byteOffset).getUint32(20)] : null
const bright = o => { const c = o.scene.geometry.attributes.color; let s = 0; for (let i = 0; i < c.count; i++) s += c.getX(i) + c.getY(i) + c.getZ(i); return s / c.count }
const ext = (o, name) => (o.json.extensionsUsed ?? []).includes(name) && o.json.materials.some(m => m.extensions?.[name])
/** The words for each feature: given the file with it on and with it off, how is it held? Each looks only at what was read back. */
const moves = name => ({ glb: o => clip(o, name) && 'full', fbx: o => clip(o, name) && 'full' })
const PROBES = {
  glow: { glb: (o, off) => materials(o).some(m => m.emissive.getHex()) && !materials(off).some(m => m.emissive.getHex()) && 'full', fbx: (o, off) => materials(o).some(m => m.emissive.getHex()) && !materials(off).some(m => m.emissive.getHex()) && 'full', obj: (o, off) => /^Ke /m.test(mtl(o)) && !/^Ke /m.test(mtl(off)) && 'full', usdz: (o, off) => (o.usda.match(/emissiveColor = \((?!0, 0, 0)/g) ?? []).length > (off.usda.match(/emissiveColor = \((?!0, 0, 0)/g) ?? []).length && 'full', ply: (o, off) => bright(o) > bright(off) * 1.02 && 'baked' },
  glass: { glb: (o, off) => materials(o).some(m => m.opacity < 0.95) && !materials(off).some(m => m.opacity < 0.95) && 'full', fbx: (o, off) => materials(o).some(m => m.opacity < 0.95) && !materials(off).some(m => m.opacity < 0.95) && 'full', obj: (o, off) => /^d 0\./m.test(mtl(o)) && !/^d 0\./m.test(mtl(off)) && 'full', usdz: (o, off) => /inputs:opacity = 0\./.test(o.usda) && !/inputs:opacity = 0\./.test(off.usda) && 'full' },
  pearl: { glb: (o, off) => Math.max(...materials(o).map(m => m.metalness)) > Math.max(...materials(off).map(m => m.metalness)) && !materials(o).some(m => m.iridescence) && 'baked', fbx: (o, off) => /"ReflectionFactor", "Number", "", "A",0\.\d*[1-9]/.test(text(o.main)) && !/"ReflectionFactor", "Number", "", "A",0\.\d*[1-9]/.test(text(off.main)) && 'baked', obj: (o, off) => /^Pm 0\.\d*[1-9]/m.test(mtl(o)) && !/^Pm 0\.\d*[1-9]/m.test(mtl(off)) && 'baked', usdz: (o, off) => /inputs:metallic = 0\.\d*[1-9]/.test(o.usda) && !/inputs:metallic = 0\.\d*[1-9]/.test(off.usda) && 'baked' },
  finish: { glb: o => ['KHR_materials_transmission', 'KHR_materials_ior', 'KHR_materials_volume', 'KHR_materials_clearcoat', 'KHR_materials_iridescence', 'KHR_materials_emissive_strength'].every(k => ext(o, k)) && materials(o).some(m => m.transmission > 0.5) && 'full', usdz: (o, off) => /inputs:clearcoat = (0\.\d*[1-9]|1)/.test(o.usda) && !/inputs:clearcoat = (0\.\d*[1-9]|1)/.test(off.usda) && 'baked' },
  textures: { glb: o => o.json.images?.length >= 3 && o.json.meshes[0].primitives.every(p => 'TEXCOORD_0' in p.attributes) && o.json.materials.every(m => m.pbrMetallicRoughness.baseColorTexture) && 'full', fbx: o => png(o.files.get([...o.files.keys()].find(n => n.endsWith('_baseColor.png')))) && o.scene.getObjectByProperty('type', 'Mesh').geometry.attributes.uv && /"DiffuseColor"$/m.test(text(o.main)) && 'full', obj: o => png(o.files.get([...o.files.keys()].find(n => n.endsWith('_baseColor.png')))) && /map_Kd/.test(mtl(o)) && o.scene.children[0].geometry.attributes.uv && 'full' },
  surface: (paint => ({ glb: o => o.json.images?.length >= 3 && o.json.materials.every(m => m.pbrMetallicRoughness.baseColorTexture) && 'baked', fbx: (o, off) => paint(o) && paint(o) !== paint(off) && 'baked', obj: (o, off) => paint(o) && paint(o) !== paint(off) && 'baked' }))(o => o.files.get([...o.files.keys()].find(n => n.endsWith('_baseColor.png')))?.join()),
  relief: { glb: o => o.json.materials.every(m => m.normalTexture) && 'full', fbx: o => /"NormalMap"/.test(text(o.main)) && 'full', obj: o => /map_Bump/.test(mtl(o)) && 'full' },
  wind: { glb: (o, off) => (clip(o, 'Loop') ?? clip(o, 'Wind')) && !off.clips.length && 'full', fbx: moves('Wind').fbx },
  bones: { glb: o => o.json.skins?.length === 1 && 'full', fbx: o => o.scene.getObjectByProperty('isSkinnedMesh', true)?.skeleton.bones.length > 1 && 'full' },
  fourth: Object.fromEntries(FORMATS.map(k => [k, (o, off) => (o.scene ? o.scene !== off.scene : o.bytes.length > 0) && 'baked'])),
  grow: moves('Grow'), open: moves('Open'), touch: moves('Touch'),
  colliders: Object.fromEntries(FORMATS.map(k => [k, o => { const list = o.files.has('colliders.json') ? JSON.parse(text(o.files.get('colliders.json'))) : o.json?.nodes.find(n => n.extras?.colliders)?.extras.colliders ?? o.data?.colliders; return list?.length && list.every(c => c.radius > 0 && c.axis.length === 3) && 'data' }])),
  lods: { lods: o => { const L = JSON.parse(text(o.files.get('lods.json'))).levels; return L.length > 1 && L.every(l => jsonOf(o.files.get(l.file)).meshes.length) && 'full' }, kit: o => { const L = JSON.parse(text(o.files.get('lods.json') ?? new TextEncoder().encode('{"levels":[]}'))).levels; return L.length === 3 && L[0].triangles > L[2].triangles && L.every(l => jsonOf(o.files.get(l.file)).meshes.length) && 'full' } },
  effects: Object.fromEntries(FORMATS.map(k => [k, o => { const e = o.data?.effects; if (!e?.emitters.length || !e.releases.every(r => r.particles.length)) return false; if (['glb', 'gltf', 'fbx', 'lods', 'kit'].includes(k)) for (const x of e.emitters) assert.ok(o.scene.getObjectByName(x.name), `${k} has the empty ${x.name}`); return 'data' }])),
  behaviours: Object.fromEntries(FORMATS.map(k => [k, o => o.data?.behaviours?.traits.length && o.data.behaviours.tool && 'data'])),
  harvest: Object.fromEntries(FORMATS.map(k => [k, o => { const list = o.data?.harvest; if (!list?.length || !list.every(h => h.name)) return false; if (k === 'ply' || k === 'stl') return 'baked'; const n = names(o); return list.every(h => n.includes(h.node)) && 'full' }])),
  impostor: Object.fromEntries(FORMATS.map(k => [k, o => { const f = end => o.files.get([...o.files.keys()].find(n => n.endsWith(end))); const i = f('_far.json') && JSON.parse(text(f('_far.json'))); return i && i.views.length === 8 && ['_far_colour.png', '_far_normal.png', '_far_glow.png'].every(n => png(f(n))?.join() === '256,128') && 'full' }])),
  litter: Object.fromEntries(FORMATS.map(k => [k, o => ['colour', 'normal', 'roughness', 'height', 'occlusion', 'glow'].every(n => png(o.files.get([...o.files.keys()].find(f => f.endsWith(`_litter-${n}.png`))))?.join() === '64,64') && 'full'])),
}
const cut = json => json.materials.length === 1 && json.materials[0].alphaMode === 'MASK' && json.images.length >= 3
Object.assign(PROBES, {
  cards: { glb: o => cut(o.json) && 'full', fbx: o => /"TransparentColor"$/m.test(text(o.main)) && png(o.files.get([...o.files.keys()].find(n => n.endsWith('_baseColor.png')))) && 'full', obj: o => /^map_d /m.test(mtl(o)) && o.scene.children[0].geometry.attributes.uv && 'full', lods: o => { const L = JSON.parse(text(o.files.get('lods.json'))).levels.at(-1); return L.cards > 0 && cut(jsonOf(o.files.get(L.file))) && 'full' }, kit: o => { const n = [...o.files.keys()].find(n => n.endsWith('_cards.glb')); return n && cut(jsonOf(o.files.get(n))) && 'full' } },
  saw: Object.fromEntries(FORMATS.map(k => [k, o => o.data?.saw?.cuts.length && o.data.saw.cuts.every(c => c.radius > 0 && Math.abs(Math.hypot(...c.normal) - 1) < 1e-3) && 'data'])),
  element: Object.fromEntries(FORMATS.map(k => [k, o => { const e = o.data?.element; return e?.name && e.formula && e.mix.length === 2 && Math.abs(e.mix[0].share + e.mix[1].share - 1) < 1e-6 && e.physics.melts > 0 && e.rule?.light && e.mix.every(x => x.does) && 'data' }])),
  voice: Object.fromEntries(FORMATS.map(k => [k, o => ['call', 'touch', 'alarm'].every(w => { const b = o.files.get([...o.files.keys()].find(n => n.endsWith(`_${w}.wav`))); if (!b || text(b.subarray(0, 4)) !== 'RIFF') return false; const v = new DataView(b.buffer, b.byteOffset); let top = 0; for (let i = 44; i < b.length; i += 2) top = Math.max(top, Math.abs(v.getInt16(i, true))); return v.getUint32(40, true) === b.length - 44 && top > 300 }) && o.data?.voice?.kind && 'full'])),
  seed: Object.fromEntries(['glb', 'fbx', 'obj', 'usdz'].map(k => [k, o => { const n = o.scene.getObjectByName('seed'); let c = 0; n?.traverse(m => { if (m.isMesh) c += m.geometry.attributes.position.count }); return c > 50 && o.data?.seed?.code && 'full' }])),
})
const sides = o => { let n = 0; o.scene.traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return n }
PROBES.afflict = Object.fromEntries(FORMATS.map(k => [k, (o, off) => sides(o) > sides(off) * 1.1 && o.data?.afflict?.strain === 'blight' && 'baked'])) // crystals grown right through it, in the mesh itself
for (const p of Object.values(PROBES)) { p.gltf ??= p.glb; p.lods ??= p.glb; p.kit ??= p.glb }
PROBES.gems = Object.fromEntries(FORMATS.map(k => [k, (o, off) => o.bytes.length > 0 && !same(o, off) && 'baked'])) // the look is worked into its colours, on the very same triangles
PROBES.hologram = Object.fromEntries(FORMATS.map(k => [k, o => o.data?.hologram?.look === 'voxel' && [...o.files.keys()].some(n => n.endsWith('_hologram.glsl')) && 'baked']))
const WITH = { impostor: { tile: 64 }, hologram: { look: 'voxel' }, afflict: { kind: 'blight', amount: 1 }, litter: { size: 64 } }, BASE = { fbx: { wind: { bones: true } } }, LOOKS = { glow: true, glass: true, pearl: true }

test('the table in docs/EXPORTS.md is the one the switchboard makes', () => assert.equal(readFileSync(new URL('../docs/EXPORTS.md', import.meta.url), 'utf8'), page(), 'run node tools/exports-table.mjs'))

for (const format of FORMATS) test(`${format}: every feature is held as the table says`, need, async () => {
  for (const { id, needs } of FEATURES.values()) {
    if (!PROBES[id]) assert.fail(`${id} has no check here: add one to PROBES, so the table stays true`)
    const base = { ...LOOKS, wind: false, ...Object.fromEntries(needs.map(n => [n, true])), ...BASE[format]?.[id] }, tex = needs.includes('textures') || id === 'textures' || id === 'cards' ? { textures: true } : format === 'kit' && id === 'lods' ? { triangles: 6000 } : {}, plant = OF[id] ?? (tex.triangles ? BIG : PLANT) // told to read(): three's loaders cannot open pictures here
    const on = await quiet(() => read(format, { ...base, [id]: WITH[id] ?? true }, tex, plant)), off = await quiet(() => read(format, { ...base, [id]: false }, tex, plant)), { how } = carriedBy(id, format)
    if (how === 'no') { assert.ok(same(on, off), `${format} cannot hold ${id}, so the switch must change nothing`); continue }
    if (!(format === 'lods' && id === 'lods')) assert.ok(!same(on, off), `${format}: ${id} on and off give the same file`)
    assert.equal(PROBES[id][format]?.(on, off) || 'nothing', how, `${format}: ${id}`)
  }
})

test('a point of plant.json, its empty node and its bone are one place', need, async () => {
  for (const format of ['glb', 'fbx']) for (const bones of [false, true]) {
    const o = await read(format, { bones, wind: false, effects: true, harvest: true, colliders: false }), v = new THREE.Vector3()
    for (const e of o.data.effects.emitters) {
      const n = o.scene.getObjectByName(e.name); n.getWorldPosition(v); assert.ok(v.distanceTo(new THREE.Vector3(...e.at)) < 2e-3, `${format} ${e.name} stands at ${v.toArray()}, not ${e.at}`)
      const z = new THREE.Vector3(0, 0, 1).applyQuaternion(n.getWorldQuaternion(new THREE.Quaternion())); assert.ok(z.dot(new THREE.Vector3(...e.dir).normalize()) > 0.999, `${format} ${e.name} looks along its direction`)
      if (bones) assert.equal(n.parent.name, e.bone)
    }
    for (const h of o.data.harvest) { o.scene.getObjectByName(h.node).getWorldPosition(v); assert.ok(v.distanceTo(new THREE.Vector3(...h.at)) < 2e-3, `${format} ${h.node} stands where it is attached`) }
  }
})

test('a plant in pieces is still the whole plant', need, async () => {
  const d = grow({ family: 'pitcher', seed: 4 }, { detail: 0.1 }), box = o => new THREE.Box3().setFromObject(o, true), tris = s => { let n = 0; s.traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return n }
  for (const format of ['glb', 'fbx', 'obj', 'usdz']) for (const bones of format === 'glb' || format === 'fbx' ? [false, true] : [false]) {
    const a = await read(format, { bones, wind: false, harvest: false }, {}, d), b = await read(format, { bones, wind: false, harvest: true }, {}, d), A = box(a.scene), B = box(b.scene)
    assert.equal(tris(b.scene), tris(a.scene), `${format}: no triangle is lost`); assert.ok(names(b).filter(n => n.startsWith('pick_')).length > 2)
    assert.ok(A.min.distanceTo(B.min) < 2e-3 && A.max.distanceTo(B.max) < 2e-3, `${format}: the pieces stand where they grew`)
  }
})

/** How much surface a scene shows as it is posed now: what is not born yet is folded away to nothing. */
const skinOf = s => { let sum = 0; const p = [0, 1, 2].map(() => new THREE.Vector3()), u = new THREE.Vector3(), w = new THREE.Vector3(); s.traverse(m => { if (!m.isMesh) return; const I = m.geometry.index; for (let t = 0; t < I.count; t += 3) { for (let k = 0; k < 3; k++) m.getVertexPosition(I.getX(t + k), p[k]).applyMatrix4(m.matrixWorld); sum += u.subVectors(p[1], p[0]).cross(w.subVectors(p[2], p[0])).length() / 2 } }); return sum }
test('the clips move the plant, and leave it as it was', need, async () => {
  const o = await read('glb', { bones: true, wind: true, grow: true, open: true, touch: true, harvest: true }, {}), mixer = new THREE.AnimationMixer(o.scene), size = () => skinOf(o.scene), rest = size()
  const at = (name, u) => { mixer.stopAllAction(); const c = clip(o, name), a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.reset().play(); mixer.setTime(c.duration * u); o.scene.updateMatrixWorld(true); return size() }
  assert.ok(at('Grow', 0) < rest * 0.2, `a sprout is small: ${at('Grow', 0)} of ${rest}`); assert.ok(Math.abs(at('Grow', 0.99999) - rest) < rest * 0.05, 'and ends full size')
  for (const name of ['Open', 'Touch']) assert.ok(clip(o, name).tracks.some(t => t.values.some(v => v === 1)), `${name} reaches its shapes`)
  const f = await read('fbx', { bones: true, wind: true, open: true }, {}), g = await read('glb', { bones: true, wind: true, open: true }, {})
  // FBX counts its turns in degrees about three axes: the same pose must come out of both files.
  for (const s of [f, g]) { const m = new THREE.AnimationMixer(s.scene); m.clipAction(clip(s, 'Wind')).play(); m.setTime(1.5); s.scene.updateMatrixWorld(true) }
  const bone = (s, n) => s.scene.getObjectByName(n).matrixWorld.elements; let checked = 0
  g.scene.traverse(b => { if (b.isBone) { checked++; const p = bone(g, b.name), q = bone(f, b.name); for (let i = 0; i < 16; i++) assert.ok(Math.abs(p[i] - q[i]) < 0.01, `${b.name} turns alike in GLB and FBX`) } }); assert.ok(checked > 1)
})

test('switches: names, links, defaults and what is off', need, async () => {
  assert.throws(() => featuresOf({ glwo: true }), /no feature called "glwo"/); assert.deepEqual(readFeatures(packFeatures({ glow: false, effects: true, glass: true })), { glow: false, effects: true }); assert.deepEqual(readFeatures('effects,fromthefuture,-pearl'), { effects: true, pearl: false })
  assert.equal(dress(PLANT, { effects: true }), PLANT, 'nothing off, nothing copied'); const dark = dress(PLANT, { glow: false, glass: false }); assert.ok(!dark.glow.some(x => x) && !dark.glassCount && PLANT.glassCount && PLANT.glow.some(x => x), 'the plant given is left alone')
  assert.deepEqual(withFeatures({ rig: true, textures: true, features: { bones: false } }), { rig: false, textures: true, features: { bones: false } }); assert.equal(asked({}, 'glow'), undefined)
  const bytes = async (k, o) => Buffer.from(await (await exp[MAKE[k]](k === 'lods' ? PLANT.genome : PLANT, { ...SMALL, ...o })).arrayBuffer())
  for (const k of FORMATS.filter(k => k !== 'usdz' && k !== 'fbx' && k !== 'obj')) assert.equal(Buffer.compare(await bytes(k, {}), await bytes(k, { features: {} })), 0, `${k}: no switch touched, the same file`)
  assert.ok(featuresFor(PLANT).some(f => f.id === 'effects')); assert.ok(!featuresFor(grow({ family: 'netwood', seed: 25 }, { detail: 0.05 })).some(f => f.id === 'effects' || f.id === 'glass'))
})

test('the size it will be is told beforehand, near enough to choose by', need, async () => {
  const { estimateExport, buildRig } = await import('../src/index.js'), bones = buildRig(BIG, { maxBones: 32 }).bones.length
  for (const [format, features, o = {}] of [['glb', {}], ['glb', { bones: true, wind: true }], ['glb', { wind: true }], ['glb', { grow: true, open: true }], ['glb', { textures: true, relief: true }, { textureSize: 512 }], ['gltf', { bones: true }], ['fbx', { bones: true, wind: true }], ['obj', {}], ['usdz', {}], ['ply', {}], ['stl', {}], ['kit', { textures: true, bones: true, wind: true }, { textureSize: 512 }], ['fbx', { impostor: true }], ['glb', { voice: true }]]) {
    const f = { ...LOOKS, wind: false, ...features }, real = (await quiet(() => exp[MAKE[format]](BIG, { ...SMALL, maxBones: 32, ...o, features: f }))).size, said = estimateExport(BIG, format, { features: f, bones, ...o }).bytes
    assert.ok(said > real * 0.6 && said < real * 1.7, `${format} ${Object.keys(features)}: said ${said}, is ${real}`)
  }
})

test('a new feature gets into every file with one line and one hook', need, async () => {
  const seed = grow({ family: 'pitcher', seed: 4 }, { detail: 0.04 })
  addFeature({ id: 'testfruit', name: 'Test fruit', about: 'A fruit half beside the plant' }); hook('testfruit', { nodes: () => [{ name: 'half_a', at: [1, 0.5, 0], data: seed }], data: (_d, place) => place([0, 0.1, 0]), files: () => [{ name: 'note.txt', data: 'hello' }] })
  try {
    for (const format of FORMATS) {
      const { how } = carriedBy('testfruit', format), o = await quiet(() => read(format, { testfruit: true, bones: format === 'glb' || format === 'fbx' })); if (how === 'no') { assert.ok(!o.zipped); continue }
      const n = o.scene.getObjectByName('half_a'); assert.ok(n, `${format} has the object`); if (format !== 'obj') assert.ok(n.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(1, 0.5, 0)) < 2e-3, `${format}: at its place`)
      assert.equal(o.data.testfruit.at[1], 0.1); assert.ok(o.files.has('note.txt'))
    }
  } finally { FEATURES.delete('testfruit') }
})

test('in a scene the same switches add effects, traits, parts and colliders, and take things away', need, async () => {
  const { createPlant, createField, createLOD } = await import('../src/three/index.js'), f = { effects: true, behaviours: true, harvest: true, colliders: true, wind: false, glow: false }
  const p = createPlant(PLANT, { features: f }), u = p.userData; assert.ok(u.effects?.isMesh && p.children.includes(u.effects) && u.traits.tool && u.harvest.length && u.colliders.length); assert.equal(u.plant.breath + u.plant.beat, 0); assert.equal(u.plant.genome, PLANT.genome, 'the genome is untouched')
  assert.ok(!createPlant(PLANT).userData.features); const m = createField(PLANT, [new THREE.Matrix4()], { features: f }); assert.ok(m.userData.effects && m.isInstancedMesh)
  const l = createLOD(PLANT.genome, { levels: [{ detail: 0.1, screen: 0.2 }, { detail: 0.04, screen: 0 }], features: f }); assert.ok(l.userData.effects && l.children.includes(l.userData.effects) && !l.levels[0].object.userData.effects)
  assert.throws(() => createPlant(PLANT, { features: { efects: true } }), /no feature called/)
})
