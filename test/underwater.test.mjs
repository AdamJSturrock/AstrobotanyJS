import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import '../src/index.js'

const three = await import('three/webgpu').catch(() => null), need = { skip: !three && 'three is not installed' }
const uw = three ? await import('../studio/underwater.js') : {}
const { plantMaterial, farMaterial } = three ? await import('../src/three/material.js') : {}
const { createPlant, createField } = three ? await import('../src/three/plant.js') : {}
const src = readFileSync(new URL('../studio/underwater.js', import.meta.url), 'utf8')

test('Beer-Lambert absorption curve drops red first, then green, with distance and depth', need, () => {
  const zero = uw.absorptionCurve(0, 0)
  assert.deepEqual(zero.view, [1, 1, 1])
  assert.deepEqual(zero.down, [1, 1, 1])
  assert.deepEqual(zero.total, [1, 1, 1])

  // Red attenuates fastest, then green, blue lasts longest at every positive distance.
  let prev = [1, 1, 1]
  for (const d of [5, 20, 60, 150, 400]) {
    const { view } = uw.absorptionCurve(d, 0)
    assert.ok(view[0] > 0 && view[0] < view[1] && view[1] < view[2] && view[2] < 1,
      `at ${d} m expected 0 < R < G < B < 1, got ${view.map(v => v.toFixed(4))}`)
    for (let c = 0; c < 3; c++) assert.ok(view[c] < prev[c], `channel ${c} decreases monotonically at ${d} m`)
    prev = view
  }

  // Depth column also shifts away from red first, then green.
  const shallow = uw.absorptionCurve(15, 2), deep = uw.absorptionCurve(15, 80)
  assert.ok(deep.down[0] < deep.down[1] && deep.down[1] < deep.down[2], 'downwelling depth absorption is red-first')
  for (let c = 0; c < 3; c++) assert.ok(deep.total[c] < shallow.total[c], `deeper water absorbs more on channel ${c}`)

  // Very far paths approach zero transmittance.
  const far = uw.absorptionCurve(1200, 0)
  assert.ok(far.view.every(v => v < 1e-3), `far view transmittance collapses: ${far.view}`)
})

test('depth tint shifts smoothly from shallow turquoise through open cerulean to deep blue', need, () => {
  assert.equal(uw.waterTransmission(0), 1)
  assert.equal(uw.waterTransmission(uw.WATER_DEFAULTS.deepEnd), 0)
  let prevT = 1
  for (const z of [10, 30, 80, 160, 260, 360]) {
    const t = uw.waterTransmission(z)
    assert.ok(t >= 0 && t <= prevT, `transmission decreases monotonically at ${z} m`)
    prevT = t
  }

  const s = uw.depthTint(0), m = uw.depthTint(45), d = uw.depthTint(240)
  const lum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
  assert.ok(lum(s.color) > lum(m.color) && lum(m.color) > lum(d.color), 'water darkens with depth')
  // Shallow turquoise carries more green relative to blue than deep abyssal water.
  assert.ok(s.color[1] / s.color[2] > d.color[1] / d.color[2], 'shallow water is more turquoise; deep water is bluer')
  // Red stays the smallest component across the water column.
  for (const { color } of [s, m, d]) assert.ok(color[0] < color[1] && color[0] < color[2], `red stays lowest: ${color}`)
  // Daylight scaling.
  assert.deepEqual(uw.depthTint(20, { daylight: 0 }).color, [0, 0, 0])
})

test('radiative transfer preserves near colours, cools reds first, and merges into directional backdrop', need, () => {
  const { color: fogRgb } = uw.depthTint(30)
  const coral = [0.85, 0.25, 0.20]
  assert.deepEqual(uw.applyUnderwater(coral, 0, 0, fogRgb, 0), coral)

  const mid = uw.applyUnderwater(coral, 45, 20, fogRgb, 0.1)
  // Red drops strongly relative to green/blue over 45 m.
  assert.ok(mid[0] / coral[0] < mid[2] / coral[2], 'red falls off faster than blue on a warm coral')

  // Looking up brightens the water column; looking down darkens it.
  assert.ok(uw.backgroundLift(-1) < uw.backgroundLift(0) && uw.backgroundLift(0) < uw.backgroundLift(1))

  // Far silhouettes converge to directional in-scatter fog.
  for (const rayY of [-0.5, 0, 0.5]) {
    const far = uw.applyUnderwater(coral, 1200, 30, fogRgb, rayY)
    const lift = uw.backgroundLift(rayY)
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(far[c] - fogRgb[c] * lift) < 1e-3)
  }
})

test('Snell window matches water-to-air critical angle and refracts sunlight towards zenith', need, () => {
  const c = uw.criticalCosine(1.333)
  assert.ok(Math.abs(c - Math.sqrt(1 - 1 / 1.333 ** 2)) < 1e-9)
  assert.ok(c > 0.66 && c < 0.663, `critical cosine ~0.6613, got ${c}`)
  assert.equal(uw.snellWindow(0.5), 0, 'outside critical cone -> total internal reflection')
  assert.equal(uw.snellWindow(c), 0, 'at critical boundary -> 0')
  assert.equal(uw.snellWindow(1.0), 1, 'straight up -> full sky window')
  const edge = uw.snellWindow(c + 0.05)
  assert.ok(edge > 0.1 && edge < 0.9, 'smooth transition across critical rim')

  const sun = [-0.6, 0.5, 0.6245]
  const r = uw.refractSun(sun)
  assert.ok(Math.abs(Math.hypot(...r) - 1) < 1e-6, 'refracted sun is normalised')
  assert.ok(r[1] > sun[1] / Math.hypot(...sun), 'sun refracts steeper towards zenith under water')
  const overhead = uw.refractSun([0, 1, 0])
  assert.ok(Math.abs(overhead[1] - 1) < 1e-6, 'overhead sun passes straight down')
})

test('no underwater animation flashes faster than once a second and ripple map tiles cleanly', need, () => {
  assert.ok(uw.MAX_ANIM_HZ < 1, 'declared max animation frequency is under 1 Hz')
  // Check every clock.mul(<number>) in studio/underwater.js stays under 2*pi rad/s (1 Hz).
  const freqs = [...src.matchAll(/clock\.mul\(\s*([0-9.]+)\s*\)/g)].map(m => Number(m[1]))
  assert.ok(freqs.length > 0, 'found animated clock multipliers')
  for (const omega of freqs) assert.ok(omega < Math.PI * 2 * 0.5, `angular speed ${omega} rad/s stays well below 1 Hz`)

  const tex = uw.rippleTexture()
  assert.equal(tex.image.width, 128)
  assert.equal(tex.image.height, 128)
  assert.equal(tex.wrapS, three.RepeatWrapping)
  assert.equal(tex.wrapT, three.RepeatWrapping)
  assert.equal(tex.generateMipmaps, true)
  const d = tex.image.data
  let minR = 255, maxR = 0
  for (let i = 0; i < d.length; i += 4) { minR = Math.min(minR, d[i]); maxR = Math.max(maxR, d[i]) }
  assert.ok(minR < 110 && maxR > 145, `ripples carry real slope contrast (${minR}..${maxR})`)
})

const pinned = three?.REVISION === JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).devDependencies.three.split('.')[1]
function buildShader(mesh, material, fogNode = null) {
  globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null, width: 1, height: 1 }) }
  const r = new three.WebGPURenderer({ canvas: document.createElementNS() })
  const scene = new three.Scene(); scene.fogNode = fogNode
  const camera = new three.PerspectiveCamera()
  Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } })
  r.backend.device = { features: new Set(), limits: {} }
  scene.add(new three.DirectionalLight(0xffffff, 3), new three.HemisphereLight(0xffffff, 0x444444, 1))
  const b = new three.WGSLNodeBuilder(mesh, r)
  Object.assign(b, { scene, camera, material })
  b.context.material = material
  b.lightsNode = r.lighting.getNode(scene, camera)
  b.lightsNode.setLights(scene.children.filter(o => o.isLight))
  b.build()
  const outSection = b.vertexShader.split('struct VaryingsStruct')[1]?.split('}')[0] || ''
  const varyings = (outSection.match(/@location\(\s*\d+\s*\)/g) || []).length
  return { vertex: b.vertexShader, fragment: b.fragmentShader, varyings }
}

test('underwater shaders compile to WGSL and add zero vertex outputs to plant materials', { skip: !pinned && 'three is not the pinned version' }, () => {
  const plant = createPlant({ family: 'netwood', seed: 300 }, { detail: 0.2 })
  const varied = createField(plant.userData.plant.genome, [new three.Matrix4(), new three.Matrix4().makeTranslation(3, 0, 0)])
  varied.geometry.setAttribute('vary', new three.InstancedBufferAttribute(new Float32Array([0, 0, 0.5, 0.4]), 2))

  for (const mode of ['studio', 'field']) {
    const scene = new three.Scene()
    const rig = uw.createUnderwater(scene, { mode })

    // Every underwater mesh (ceiling, shafts, particles) compiles cleanly.
    for (const [label, mesh] of Object.entries(rig.meshes)) {
      const out = buildShader(mesh, mesh.material)
      assert.ok(out.vertex.length > 0 && out.fragment.length > 0, `${mode} ${label} compiled`)
      assert.ok(out.varyings <= 16, `${mode} ${label} varyings (${out.varyings}) <= 16`)
    }

    // Plant materials (solid, thin, glass) keep the exact same vertex output count (<= 16).
    for (const kind of ['solid', 'thin', 'glass']) {
      const base = buildShader(varied, plantMaterial(kind), null)
      const wet = buildShader(varied, plantMaterial(kind), rig.fogNode)
      assert.equal(wet.varyings, base.varyings, `${mode} varied plant ${kind}: zero new vertex outputs`)
      assert.ok(wet.varyings <= 16, `${mode} varied plant ${kind}: varyings (${wet.varyings}) <= 16`)
    }

    // Far plant material and basic fog-enabled meshes (e.g. lenses) also compile cleanly with fogNode.
    const far = buildShader(plant, farMaterial(), rig.fogNode)
    assert.ok(far.varyings <= 16, `${mode} farMaterial varyings (${far.varyings}) <= 16`)
    const basic = new three.Mesh(new three.BoxGeometry(), new three.MeshBasicNodeMaterial())
    const bOut = buildShader(basic, basic.material, rig.fogNode)
    assert.ok(bOut.fragment.length > 0, `${mode} MeshBasicNodeMaterial compiles with underwater fogNode`)

    rig.dispose()
  }
})
