import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { grow } from '../src/index.js'
import { pose } from '../src/motion.js'

// The shader and its laws need three.js; without it installed these tests skip (CI installs it).
const three = await import('three/webgpu').catch(() => null), need = { skip: !three && 'three is not installed' }
const { shade, plantMaterial, VARY } = three ? await import('../src/three/material.js') : {}, { createPlant, createField } = three ? await import('../src/three/plant.js') : {}, { detailTexture, SPECK } = three ? await import('../src/three/detail.js') : {}
const src = readFileSync(new URL('../src/three/material.js', import.meta.url), 'utf8')
const STILL = { water: 0, strength: 0, dir: 0.4, speed: 1 }

test('a thin film is black at nothing thick and shifts colour with the angle; each thickness has its own', need, () => {
  assert.ok(shade.film(1, 0).every(v => v < 1e-9), 'no film, no light')
  const spread = c => Math.max(...c) - Math.min(...c), far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))
  for (const d of [0.2, 0.3, 0.4, 0.5, 0.6]) {
    const on = shade.film(1, d), slant = shade.film(0.35, d)
    for (const v of [...on, ...slant]) assert.ok(v >= 0 && v <= 1)
    assert.ok(far(on, slant) > 0.3, `${d} um: the colour moves with the angle (${on.map(v => v.toFixed(2))} -> ${slant.map(v => v.toFixed(2))})`)
    assert.ok(spread(on) > 0.2, `${d} um: a colour, not grey`)
  }
  assert.ok(far(shade.film(1, 0.25), shade.film(1, 0.35)) > 0.3, 'two species, two colours')
  assert.ok(src.includes('ss(0.4, 0.95, pearl)'), 'pearl under 0.4 keeps the old shell')
})

test('molten light flickers and crawls down in bands, and keeps coming back to its mean', need, () => {
  const L = [], fps = 30; for (let i = 0; i < 60 * fps; i++) L.push(shade.lava(i / fps, 0.4, [0.1, 0.5, 0.2]))
  const mean = L.reduce((a, b) => a + b) / L.length, jitter = L.slice(1).reduce((a, v, i) => a + Math.abs(v - L[i]), 0) / (L.length - 1), crossings = L.slice(1).filter((v, i) => (v - mean) * (L[i] - mean) < 0).length
  assert.ok(Math.abs(mean - 1) < 0.08, `about as bright as before on average: ${mean.toFixed(3)}`)
  assert.ok(Math.min(...L) > 0.4 && Math.max(...L) < 1.8, `never out, never blinding: ${Math.min(...L).toFixed(2)}..${Math.max(...L).toFixed(2)}`)
  assert.ok(jitter > 0.01, `it flickers: ${jitter.toFixed(3)} a frame`); assert.ok(crossings > 40, `and comes back, ${crossings} times a minute`)
  // A band seen at height u is seen lower down a moment later, and the same band comes round again after one period.
  const [a, b, s] = [0.8, 2.5, 0.1], late = 3, drop = late * s / b
  for (const up of [0.3, 0.55, 0.8]) { assert.ok(Math.abs(shade.crawl(late, 0.4, up - drop) - shade.crawl(0, 0.4, up)) < 1e-9, 'bands move down'); assert.ok(Math.abs(shade.crawl(1 / s, 0.4, up) - shade.crawl(0, 0.4, up)) < 1e-3, 'and come round') }
  assert.ok(src.includes('LAVA = { crawl: [0.8, 2.5, 0.1]') && a && b, 'the shader runs the same bands')
})

test('frost grains glint only when lined up, and more at a slant than face on', need, () => {
  assert.equal(shade.glint(-1, 0.5), 0); assert.equal(shade.glint(0, 0.5), 0)
  assert.ok(shade.glint(0.9, 0.2) < 0.05 * shade.glint(1, 0.2), 'a sharp glint')
  assert.ok(shade.glint(1, 0.1) > 2 * shade.glint(1, 1), 'brighter seen at a slant')
  // Each grain carries its own number in the speck channel, from SPECK to 1, so grains turn different ways.
  const a = detailTexture().image.data, inner = []; let on = 0
  for (let i = 3; i < a.length; i += 4) { if (a[i]) on++; if (a[i] >= SPECK * 255) inner.push(a[i] / 255) }
  assert.ok(on / (a.length / 4) > 0.15 && on / (a.length / 4) < 0.5, 'grains, with room between them'); assert.ok(Math.min(...inner) < SPECK + 0.05 && Math.max(...inner) > 0.95, 'numbers across the whole range')
})

test('copies of a field beat out of step, and each comes back on its own beat', need, () => {
  // On the CPU a copy with vary.x = v is the plant posed VARY.seconds * v later; the shader does the same with the copy's time.
  const tempo = 0.5, m = grow({ family: 'netwood', seed: 300, genes: { breath: 0, beat: 0.9, throb: 0.7, tempo, wave: 0, restless: 0, hover: 0, roam: 0, roll: 0, spin: 0 } }, { detail: 0.2 })
  const at = (t, v = 0) => pose(m, { time: t + v * VARY.seconds, env: STILL, follow: false }), far = (P, Q) => { let w = 0; for (let i = 0; i < P.length; i++) w = Math.max(w, Math.abs(P[i] - Q[i])); return w / m.height }
  const A = at(0.4), B = at(0.4, 0.33)
  assert.ok(far(A, B) > 2e-3, `two copies, two moments of the beat: ${(far(A, B) * 100).toFixed(2)}%`)
  assert.ok(far(B, at(0.4 + 1 / tempo, 0.33)) < 1e-5, 'one beat later the copy is where it was')
  assert.ok(/ownNow = copy \? world\.time\.add\(copy\.phase\) : varied\(v => world\.time\.add\(v\.x\.mul\(VARY\.seconds\)\), world\.time\)/.test(src), "the shader's copy time: a forest copy's own phase, a field copy's vary, the world's without either")
  assert.ok(/nowLit = copy \? world\.time\.add\(packed \? varyingProperty\('vec4', 'vLive'\)\.w : varying\(copy\.phase\)\) : ownNow, now = nowLit/.test(src), 'and the motion and the light both run on it')
  assert.ok(/live\.assign\(vec4\(0, 0, 1, packed \? copy\.phase : 0\)\)/.test(src), 'packed, the time is handed down in the free fourth place')
})

test('molten and frost come from the genome; glass alone gets the bright rim', () => {
  for (const k of ["matter('molten')", "matter('frost')", 'genome?.genes?.[key] ?? 0', "hasAttribute('vary')"]) assert.ok(src.includes(k), k)
  assert.ok(/if \(glass\) body = /.test(src), 'only the glass material pays for the rim')
})

// Compile the materials to WGSL with three's own node builder, no GPU: catches broken node graphs and keeps count of the cost.
// It reaches into three's renderer, so it runs only on the version the project pins.
const pinned = three?.REVISION === JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).devDependencies.three.split('.')[1]
function compile(mesh) {
  globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null, width: 1, height: 1 }) }
  const r = new three.WebGPURenderer({ canvas: document.createElementNS() }), scene = new three.Scene(), camera = new three.PerspectiveCamera()
  Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } }); r.backend.device = { features: new Set(), limits: {} }; scene.add(new three.DirectionalLight(0xffffff, 3), new three.HemisphereLight(0xffffff, 0x444444, 1))
  return Object.fromEntries(['solid', 'thin', 'glass'].map(kind => {
    const material = plantMaterial(kind), b = new three.WGSLNodeBuilder(mesh, r); Object.assign(b, { scene, camera, material }); b.context.material = material
    b.lightsNode = r.lighting.getNode(scene, camera); b.lightsNode.setLights(scene.children.filter(o => o.isLight)); b.build(); return [kind, { vertex: b.vertexShader, fragment: b.fragmentShader }]
  }))
}
test('the shader builds for plants and fields, reads vary only where a field carries it, and reads the detail once', { skip: !pinned && 'three is not the pinned version' }, () => {
  const plant = createPlant({ family: 'netwood', seed: 300 }, { detail: 0.2 }), I = [new three.Matrix4(), new three.Matrix4().makeTranslation(3, 0, 0)]
  const field = createField(plant.userData.plant.genome, I), varied = createField(plant.userData.plant.genome, I); varied.geometry.setAttribute('vary', new three.InstancedBufferAttribute(new Float32Array([0, 0, 0.5, 0.4]), 2))
  const samples = s => (s.match(/textureSample/g) ?? []).length
  // X-ray skin reads the detail once more, finer, but only behind a branch on the plant's own dial: other plants never run it.
  const XRAY = /if \( \( object\.\w+ > 0\.0 \) \) \{[^{}]*textureSample[^{}]*\}/g
  // Soft matter (src/three/goo-skin.js) reads it more, all of it behind one branch on what the plant wears.
  const SOFT = /\n\tif \( \( object\.\w+\.z > 0\.0 \) \) \{[\s\S]*?\n\t\}/
  for (const [name, mesh, has] of [['plant', plant, false], ['field', field, false], ['varied field', varied, true]]) {
    const out = compile(mesh)
    for (const [kind, { vertex, fragment }] of Object.entries(out)) {
      assert.equal(/\bvary\b/.test(vertex + fragment), has, `${name} ${kind}: vary ${has ? 'read' : 'left alone'}`)
      const always = samples(fragment.replace(XRAY, '').replace(SOFT, '')), xray = fragment.match(XRAY) ?? []
      assert.ok(SOFT.test(fragment), `${name} ${kind}: soft matter behind its branch`)
      assert.ok(always <= 4, `${name} ${kind}: ${always} texture reads, detail once (three) and the light table (one)`)
      assert.equal(xray.length, 1, `${name} ${kind}: one branch for the X-ray veins`); assert.equal(samples(xray[0]), 3, `${name} ${kind}: and it reads the detail once`)
    }
    if (has) assert.ok(out.solid.vertex.includes(VARY.seconds.toFixed(1)), 'the copy runs on its own time')
  }
})
