// The gorge and the reef: the same place from the same seed, everything rooted and in bounds, and shaders that build.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/gorge/index.js'

const TINY = { cell: 0.55, plants: 0.12, moss: 900, shoots: 3, detail: 0.4, triangles: 700, hero: 1200, skin: 64, step: 0.9, mirror: 0.3, shafts: 2, halos: 20, dpr: 1 }
const all = A => A.every(Number.isFinite)
test('one seed, one gorge: the falls in sight, the way clear, colours that differ', () => {
  for (let seed = 1; seed < 9; seed++) { const p = G.gorgePlan({ seed }), q = G.gorgePlan({ seed }); assert.equal(p.sd(1, 2, -7), q.sd(1, 2, -7)); const v = G.viewAt(p, 0), f = G.fallSheet(p).foot; let shut = 0; for (let i = 2; i < 38; i++) { const t = i / 41; if (p.sd(...v.eye.map((e, k) => e + ([p.fallX, p.fallY * 0.5, f[2]][k] - e) * t), false) < 0) shut++ } assert.equal(shut, 0, `seed ${seed}: rock before the falls`); for (let s = 0; s <= 1; s += 0.05) assert.ok(p.sd(...G.viewAt(p, s).eye, false) > 0.25, `seed ${seed}: the way runs into rock at ${s.toFixed(2)}`) }
  assert.ok(new Set(Array.from({ length: 30 }, (_, i) => G.gorgePlan({ seed: i }).look)).size >= 5); for (const l of ['lava', 'honey', 'metal']) assert.equal(G.gorgePlan({ seed: 3, liquid: l }).liquid, l)
})
test('light: brighter under the gap than in a corner, and a lamp lights its neighbourhood', () => {
  const p = G.gorgePlan({ seed: 2 }), a = G.createLight(p, { step: 0.8 }).settle(), at = [p.axis(-8), 1, -8], b = G.createLight(p, { step: 0.8 }); b.add(at, [0, 5, 0], 1); b.settle(); assert.ok(b.at(...at)[1] > a.at(...at)[1] * 1.05); assert.ok(a.at(p.axis(-9), p.H, -9)[1] > a.at(p.axis(-9), 0.3, -9)[1]); assert.ok(all(a.soft) && all(a.sun)); assert.equal(a.picture().data.length, a.size[0] * a.size[1] * a.size[2] * 4)
})
test('gusts: still when off, the same for neighbours, a swell under water', () => {
  assert.deepEqual(G.gustAt([1, 2, 3], 5, { ...G.GUSTS, strength: 0 }).map(Math.abs), [0, 0, 0, 0]); for (let t = 0; t < 20; t += 1.7) { const a = G.gustAt([2, 1, -3], t), b = G.gustAt([2.1, 1, -3], t); assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.12); assert.ok(a.every(v => Math.abs(v) < 2.2)) }
})
test('growGorge: finite, rooted on rock, inside the light, and all of it can be handed over', () => {
  for (const medium of ['air', 'water']) { const g = G.growGorge({ seed: 5, medium, quality: TINY }), p = G.gorgePlan({ seed: 5, medium }); assert.ok(all(g.rock.position) && all(g.rock.normal) && g.rock.triangles > 2000); assert.ok(g.sets.length > 5, `${medium}: ${g.sets.length} sets`)
    for (const s of g.sets) { assert.ok(all(s.mesh.position) && all(s.mesh.normal) && all(s.matrices), s.kind); assert.ok(Math.max(...s.mesh.index) < s.mesh.count); for (let i = 0; i < s.count; i++) { const d = p.sd(s.matrices[i * 16 + 12], s.matrices[i * 16 + 13], s.matrices[i * 16 + 14]); assert.ok(d < TINY.cell * 2.2, `${s.kind} hangs ${d.toFixed(2)} m off the rock`) } }
    assert.ok(g.carpets.every(c => all(c.sites.at)) && g.carpets.reduce((n, c) => n + c.sites.count, 0) > 60); assert.equal(g.skins.layers.length, 64 * 64 * 4 * g.skins.names.length); if (medium === 'water') assert.ok(g.skins.ground.map.length)
    const big = g.sets.filter(s => s.big), heroes = big.filter(s => s.data); assert.ok(heroes.length >= 2, `${heroes.length} heroes`); assert.ok(new Set(big.map(s => s.kind)).size >= 10, 'kinds of the library'); for (const h of heroes) assert.ok(Math.hypot(h.matrices[12] - G.viewAt(p, 0).eye[0], h.matrices[14] - G.viewAt(p, 0).eye[2]) < 8, `${h.kind} stands beside you`); assert.ok(G.transfers(g).length > 20); assert.equal(typeof structuredClone(g), 'object') }
})
test('every big kind exists, and no place has fewer than it needs', async () => {
  const { FAMILIES } = await import('../src/index.js'); for (const [medium, spots] of Object.entries(G.BIG)) for (const [spot, ids] of Object.entries(spots)) { assert.ok(ids.length >= 5, `${medium} ${spot}`); for (const id of ids) assert.ok(FAMILIES.has(id), id) }
})
const three = await import('three/webgpu'); globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null, width: 1, height: 1 }) }
test('every shader builds, with at most 16 values from vertex to fragment', { skip: three.REVISION !== '187' && 'three is not the pinned version' }, async () => {
  const { createGorge } = await import('../src/three/gorge.js')
  for (const medium of ['air', 'water']) { const place = createGorge(G.growGorge({ seed: 5, medium, quality: TINY }), { mirror: false }), seen = new Set(), scene = new three.Scene(), camera = new three.PerspectiveCamera(), r = new three.WebGPURenderer({ canvas: document.createElementNS() }); Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } }); r.backend.device = { features: new Set(), limits: {} }; scene.add(place.group); camera.fov = 50; place.update(camera)
    place.group.traverse(mesh => { if (!mesh.isMesh || seen.has(mesh.material) || mesh.name.startsWith('hero') || Array.isArray(mesh.material)) return; seen.add(mesh.material); const b = new three.WGSLNodeBuilder(mesh, r); Object.assign(b, { scene, camera, material: mesh.material }); b.context.material = mesh.material; b.build(); const out = b.varyings?.length ?? 0, attrs = b.attributes?.length ?? 0; assert.ok(out <= 16, `${mesh.name}: ${out} values`); assert.ok(attrs + (mesh.isInstancedMesh ? 4 : 0) <= 16, `${mesh.name}: ${attrs} attributes`) }); assert.ok(seen.size >= 5, `${seen.size} materials`) }
})
test('modules for any scene: moss on a mesh, gusts in plants only when asked for', { skip: three.REVISION !== '187' && 'three is not the pinned version' }, async () => {
  const { createMoss, createPlant, useGusts, world } = await import('../src/three/index.js'), ball = new three.Mesh(new three.SphereGeometry(1, 24, 16)), moss = createMoss(ball, { count: 800 }), at = moss.geometry.attributes.at; assert.ok(moss.geometry.instanceCount > 100); for (let i = 0; i < at.count; i++) { assert.ok(Math.abs(Math.hypot(at.getX(i), at.getY(i), at.getZ(i)) - 1) < 0.03); assert.ok(at.getY(i) > -0.35, 'it grows on what faces up') } moss.amount = 0.5; assert.equal(moss.geometry.instanceCount, Math.round(at.count / 2))
  const a = createPlant({ family: 'oak', seed: 3 }, { detail: 0.08 }); assert.equal(world.breezy, false); useGusts(true); const b = createPlant({ family: 'oak', seed: 3 }, { detail: 0.08 }); assert.notEqual(a.material, b.material); useGusts(false); assert.equal(createPlant({ family: 'oak', seed: 3 }, { detail: 0.08 }).material, a.material)
  const build = mesh => { const scene = new three.Scene(), camera = new three.PerspectiveCamera(), r = new three.WebGPURenderer({ canvas: document.createElementNS() }); Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } }); r.backend.device = { features: new Set(), limits: {} }; scene.add(new three.DirectionalLight(0xffffff, 3)); const n = new three.WGSLNodeBuilder(mesh, r), material = [mesh.material].flat()[0]; Object.assign(n, { scene, camera, material }); n.context.material = material; n.lightsNode = r.lighting.getNode(scene, camera); n.lightsNode.setLights(scene.children); n.build(); return n.vertexShader }
  assert.ok(build(b).length > build(a).length); assert.ok(build(moss).includes('way'))
})

test('fold: fewer triangles over the same points, points that must stay do', async () => {
  const { fold } = await import('../src/gorge/less.js'), P = [], I = [], n = 24; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i, Math.sin(i * 0.4) * Math.cos(j * 0.3), j); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
  const rim = i => i % (n + 1) === 0 || i % (n + 1) === n || i < n + 1 || i >= n * (n + 1), [a, b] = fold({ position: Float32Array.from(P), index: Uint32Array.from(I) }, [500, 260], { locked: rim }); assert.ok(a.length / 3 <= 500 && b.length / 3 <= 260 && b.length / 3 > 90)
  const kept = new Set(b); for (let i = 0; i < P.length / 3; i++) if (rim(i)) assert.ok(kept.has(i), 'a point of the rim is gone'); let area = 0; for (let t = 0; t < b.length; t += 3) { const [x, y, z] = [b[t], b[t + 1], b[t + 2]].map(i => [P[i * 3], P[i * 3 + 2]]); area += ((y[1] - x[1]) * (z[0] - x[0]) - (y[0] - x[0]) * (z[1] - x[1])) / 2 } assert.ok(Math.abs(area - n * n) < 1e-6, `seen from above it still covers all, once: ${area}`)
})

test('a phone\'s gorge and reef stay within their triangles all along the path, and lose no kind of plant', async () => {
  globalThis.self ??= globalThis; const three = await import('three/webgpu'), { createGorge } = await import('../src/three/gorge.js'), { GOVERNOR_STEPS } = await import('../src/three/governor.js')
  for (const medium of ['air', 'water']) {
    const grown = G.growGorge({ seed: 5, medium, quality: { ...G.GORGE_QUALITY.low, hero: 3000, triangles: 900 } }), place = createGorge(grown, { mirror: medium === 'air' }), camera = new three.PerspectiveCamera(64, 0.52, 0.06, 140), L = grown.less
    assert.equal(L.sets.length, grown.sets.length); for (const [i, s] of L.sets.entries()) { assert.ok(s.cards.length > 0, `${grown.sets[i].kind} has no picture`); assert.ok(s.first + s.cards.length <= L.atlas.cols * L.atlas.rows) }
    for (const [step, tall, most] of [[1, 741, 350000], [5, 465, 180000]]) { place.tune(GOVERNOR_STEPS[step], true); for (let i = 0; i <= 12; i++) { const v = place.at(i / 12); camera.position.set(...v.eye); camera.lookAt(...v.at); camera.rotateY(Math.sin(i) * 0.8); camera.updateMatrixWorld(); place.update(camera, tall); const s = place.stats(); assert.ok(s.triangles < most, `${medium}, step ${step + 1}: ${s.triangles}`); assert.ok(s.rock > 3000 && s.meshes + s.cards > 2) } }
    place.dispose()
  }
})

test('what hides behind rock is left out, and nothing that shows is', async () => {
  const { sightOf, rockBlocks, STATIONS } = await import('../src/gorge/less.js'), plan = G.gorgePlan({ seed: 2, medium: 'water' }), rock = G.growRock(plan, { cell: 0.42 }), grid = G.createLight(plan, { step: 0.6 }), views = Array.from({ length: 41 }, (_, i) => { const { eye, at } = G.viewAt(plan, i / 40); return [...eye, ...at] }), { see, eyes } = sightOf(grid, views), R = rockBlocks(rock, see), P = rock.position
  const total = R.blocks.reduce((n, b) => n + b.ranges[0][1], 0) + R.never[1]; assert.equal(total, rock.index.length, 'every triangle is in one place'); assert.ok(R.never[1] > 0.05 * total, 'some of it is never seen')
  // Straight lines from the path through the plan itself: what they hit must be in a block that is said to be seen from there.
  let hits = 0, lost = 0; for (let k = 0; k < 6; k++) { const at = k * 3, e = eyes[at]; for (let j = 0; j < 60; j++) { const a = j * 2.4, y = 0.9 - 1.8 * (j + 0.5) / 60, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r]; let t = 0.3, h = 1; for (let i = 0; i < 90 && h > 0.02 && t < 30; i++) { h = plan.sd(e[0] + d[0] * t, e[1] + d[1] * t, e[2] + d[2] * t); t += Math.max(0.02, h * 0.7) } if (h > 0.05) continue; hits++; if (!(see(e[0] + d[0] * t, e[1] + d[1] * t, e[2] + d[2] * t, 0.3) >> at & 1)) lost++ } }
  assert.ok(hits > 100, `${hits} hits`); assert.ok(lost <= hits * 0.01, `${lost} of ${hits} lost`); assert.equal(eyes.length, STATIONS); void P
})

test('the plants a place will want are known before it is grown', () => { for (const medium of ['air', 'water']) { const o = { seed: 9, medium, quality: 'low' }, list = G.plantsFor(o).map(w => JSON.stringify(w)), s = G.gorgeInSteps(o); let r = s.next(); while (!r.done) { assert.ok(list.includes(JSON.stringify(r.value)), r.value.genome.family); r = s.next(null) } } })
