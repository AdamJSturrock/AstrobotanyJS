// A graphics card is only sure to read 16 vertex attributes, and past about a thousand copies an InstancedMesh's matrices are four of them.
// Here three.js writes the real WebGL2 shader of everything we draw 2,000 times, without a browser, and the attributes in it are counted.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three/webgpu'
import { createCardField, createField, createImpostorField, grow, impostorMaterial, impostorOptions, loadLeaves, plantMaterials, plantWorld } from '../src/three/index.js'
import { createLitter } from '../src/three/litter.js'
import { createAfflictions } from '../src/three/afflict.js'
import { createPlay } from '../src/play/index.js'
import { playLayer } from '../src/three/play.js'

const canvas = { style: {}, width: 64, height: 64, addEventListener() {}, removeEventListener() {}, getContext: () => null }, MANY = 2000
/** The attributes the shader of one object reads. room: how large a uniform buffer the card allows: 65,536 bytes on most, 16,384 on some phones. */
function read(object, material, { shadow = false, webgl = true, room = 65536 } = {}) {
  const renderer = new THREE.WebGPURenderer({ canvas, forceWebGL: webgl }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); renderer.backend.renderer = renderer; renderer._bindings = { getSharedBindGroup: g => g }
  Object.defineProperty(renderer.backend, 'capabilities', { value: { getUniformBufferLimit: () => room } })
  if (shadow) { const m = new THREE.NodeMaterial(); m.positionNode = material.castShadowPositionNode ?? material.positionNode; material = m } // three.js draws shadows with a material of its own that borrows the position
  scene.add(new THREE.DirectionalLight()); const b = renderer.backend.createNodeBuilder(object, renderer); Object.assign(b, { scene, material, camera, lightsNode: renderer.lighting.getNode(scene, camera) }); b.context.material = material; b.build(); read.outputs = b.varyings.filter(v => v.needsInterpolation).length; return b.getAttributesArray().map(a => a.name)
}
const places = Array.from({ length: MANY }, (_, i) => new THREE.Matrix4().makeTranslation(i % 50, 0, Math.floor(i / 50)))
function within(label, object, materials, most = 16) {
  let top = 0; for (const [i, m] of [].concat(materials).entries()) for (const o of [{}, { shadow: true }, { room: 16384 }]) { const names = read(object, m, o); top = Math.max(top, names.length); assert.ok(names.length <= most, `${label}, list ${i} ${JSON.stringify(o)}: ${names.length} attributes: ${names.join(' ')}`) } return top
}

test('the matrix of a copy is read once: a large field reads four attributes more than a small one, not eight', () => {
  const small = createField({ family: 'oneleaf', seed: 1 }, places.slice(0, 50), { detail: 0.05 }), large = createField({ family: 'oneleaf', seed: 1 }, places, { detail: 0.05 }); for (const shadow of [false, true]) assert.equal(read(large, large.material[0], { shadow }).length, read(small, small.material[0], { shadow }).length + 4)
})
test('fields of 2,000 copies: every list, growing or grown, tinted or with a rhythm of their own', () => {
  for (const family of ['oneleaf', 'skybell', 'netwood']) { const f = createField({ family, seed: 1 }, places, { detail: 0.05 }); within(family, f, f.material); within(family + ' growing', f, plantMaterials(true)) }
  const f = createField({ family: 'oneleaf', seed: 2 }, places, { detail: 0.05 }); f.setColorAt(0, new THREE.Color('red')); f.geometry.setAttribute('vary', new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2)); within('tinted, with vary', f, f.material)
})
test('forests: the fields a planet is planted with, tinted, at 2,000 copies', () => {
  const g = plantWorld('Second Earth', 8, { species: 2, individuals: 1, detail: 0.05 }); let n = 0
  g.traverse(o => { if (!o.isInstancedMesh) return; const m = new THREE.InstancedMesh(o.geometry, o.material, MANY); m.userData = o.userData; m.setColorAt(0, new THREE.Color('red')); within(o.name, m, o.material); n++ }); assert.ok(n)
})
test('card plants and impostors at 2,000 copies', () => {
  const d = grow({ family: 'kinenglishoak', seed: 3 }, { detail: 0.1 }), c = createCardField(d, places, { triangles: 200, atlas: 128 }); within('cards', c, c.material); c.setColorAt(0, new THREE.Color('red')); within('tinted cards', c, c.material)
  const t = () => new THREE.DataTexture(new Uint8Array(4), 1, 1), k = { ...impostorOptions(), size: 768, textures: [t(), t(), t()], centre: [0, 1, 0], r: 1, h: 1, plant: { water: 0 }, deep: 1, height: 2, phase: 0.3, genome: d.genome, geometry: new THREE.PlaneGeometry(2, 2) }; k.material = impostorMaterial(k); const f = createImpostorField(k, places); within('impostors', f, k.material)
})
test('leaf litter', async () => {
  await loadLeaves(); const l = createLitter(['lantern-maple'], { size: 8, texture: 64, most: 200, far: 4 }), camera = new THREE.PerspectiveCamera(); camera.position.set(0, 1.2, 0); l.update(camera); l.traverse(o => { if (o.isMesh) within(o.name || 'leaves', o, o.material) }); l.dispose()
})
test('afflicted fields at 2,000 copies: tinted, with a rhythm of their own, with growths, and in play', () => {
  const plain = createField({ family: 'maple', seed: 5 }, places, { detail: 0.08 }), before = read(plain, plain.material[0]).length, outputs = read.outputs
  for (const inPlay of [false, true]) {
    const f = createField({ family: 'maple', seed: 5 }, places, { detail: 0.08 }); if (inPlay) playLayer(createPlay({ seed: 1 }), { pools: 0, bits: false }).adopt(f); const own = f.material
    const ills = createAfflictions(f, { fire: 0, light: false }); assert.equal(f.material, own, 'untouched, it keeps its own materials'); assert.ok(!f.userData.ail)
    ills.start(ills.outbreak.hosts[7], 'ground', { kind: 'freeze' }); ills.start(ills.outbreak.hosts[8], [0, 0.3, 0], { kind: 'void' }); ills.update(0.1); assert.notEqual(f.material, own)
    assert.equal(read(f, f.material[0]).length, before, 'being afflicted takes no attribute of its own'); if (!inPlay) assert.ok(read.outputs <= Math.max(16, outputs), `${read.outputs} outputs, ${outputs} before`)
    f.setColorAt(0, new THREE.Color('red')); f.geometry.setAttribute('vary', new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2)); within(`afflicted${inPlay ? ' in play' : ''}, tinted, with vary`, f, f.material)
    const grown = f.children.filter(o => /^growth/.test(o.name)); assert.equal(grown.length, 2); for (const g of grown) within(g.name, g, g.material); ills.dispose(); assert.equal(f.material, own, 'and gets them back')
  }
})
