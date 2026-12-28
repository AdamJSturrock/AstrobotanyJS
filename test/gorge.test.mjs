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
    for (const { sets, less } of [{ sets: grown.sets.slice(0, L.sets.length), less: L }, ...grown.parts]) for (const [i, s] of less.sets.entries()) { assert.ok(s.cards.length > 0, `${sets[i].kind} has no picture`); assert.ok(s.first + s.cards.length <= less.atlas.cols * less.atlas.rows) }
    for (const [step, tall, most] of [[1, 741, 350000], [5, 465, 180000]]) { place.tune(GOVERNOR_STEPS[step], true); for (let i = 0; i <= 12; i++) { const v = place.at(i / 12); camera.position.set(...v.eye); camera.lookAt(...v.at); camera.rotateY(Math.sin(i) * 0.8); camera.updateMatrixWorld(); place.update(camera, tall); const s = place.stats(); assert.ok(s.triangles < most, `${medium}, step ${step + 1}: ${s.triangles}`); assert.ok(s.rock > 3000 && s.meshes + s.cards > 2) } }
    const F = grown.flight; place.tune(GOVERNOR_STEPS[1], true); camera.rotation.order = 'YXZ'; for (let t = 0; t < F.time; t += 1.5) { const p = G.poseAt(F, t, []); camera.position.set(p[0], p[1], p[2]); camera.rotation.set(p[4], p[3], p[5]); camera.updateMatrixWorld(); place.update(camera, 741); const s = place.stats(); let draws = 0; place.group.traverse(o => { if (o.isMesh && o.visible && (o.geometry.instanceCount ?? 1) > 0) draws++ }); assert.ok(s.triangles < 350000 && draws <= 105, `${medium}, ${t} s into the flight: ${s.triangles} triangles, ${draws} draws`); assert.ok(s.rock > 1500) }
    place.dispose()
  }
})

const walk = (sd, e, d, far = 30) => { let t = 0.3, h = 1; for (let i = 0; i < 110 && h > 0.02 && t < far; i++) { h = sd(e[0] + d[0] * t, e[1] + d[1] * t, e[2] + d[2] * t); t += Math.max(0.02, h * 0.7) } return h > 0.05 ? null : [0, 1, 2].map(k => e[k] + d[k] * t) }
const ball = (j, n, k = 0) => { const a = j * 2.4 + k, y = 0.95 - 1.9 * (j + 0.5) / n, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r] }
test('from 200 points anywhere in the open, nothing that shows is left out, and much that hides is', async () => {
  const { rockBlocks, lessSets } = await import('../src/gorge/less.js'); for (const medium of ['air', 'water']) {
    const plan = G.gorgePlan({ seed: 2, medium }), rock = G.growRock(plan, { cell: 0.42 }), room = G.gridOf(G.createLight(plan, { step: 0.55 })), sight = G.createSight(room), R = rockBlocks(rock); assert.equal(R.blocks.reduce((n, b) => n + b.ranges[0][1], 0), rock.index.length, 'every triangle is in one block')
    const rnd = plan.rng('test'), eyes = []; while (eyes.length < 100) { const e = [rnd.range(-6, 6), rnd.range(0.4, plan.H * 0.68), rnd.range(-plan.long + 1, plan.back - 1)]; if (plan.sd(...e) > 0.5) eyes.push(e) }
    const sets = G.plantGorge(plan, rock, G.growFillers(plan, { detail: 0.4 }), { quality: 0.12 }).slice(0, 8), L = lessSets(sets, sight, eyes.slice(0, 20), { tile: 16 }).sets; for (const l of L) assert.ok(l.cards.length > 0)
    let hits = 0, lost = 0, hidden = 0, asked = 0, plants = 0, gone = 0; for (const [n, e] of eyes.entries()) {
      const shown = R.blocks.map(b => { for (let i = 0; i < b.spots.length; i += 4) if (sight.shows(...e, ...b.spots.slice(i, i + 4))) return true; return false }); asked += shown.length; hidden += shown.filter(v => !v).length
      for (let j = 0; j < 40; j++) { const p = walk(plan.sd, e, ball(j, 40, n)); if (!p || p.some((v, k) => v < plan.lo[k] + 0.5 || v > plan.hi[k] - 0.5)) continue; hits++; let ok = false; for (const [i, b] of R.blocks.entries()) if (shown[i] && Math.hypot(p[0] - b.at[0], p[1] - b.at[1], p[2] - b.at[2]) < b.r + 0.35) { ok = true; break } if (!ok) lost++ }
      for (const l of L) for (let i = 0; i < l.at.length / 4; i += 3) { const [x, y, z, r] = l.at.subarray(i * 4, i * 4 + 4); if (Math.hypot(x - e[0], y - e[1], z - e[2]) > 24) continue; let free = true; for (let k = 1; k < 60 && free; k++) free = plan.sd(e[0] + (x - e[0]) * k / 60, e[1] + (y - e[1]) * k / 60, e[2] + (z - e[2]) * k / 60) > 0; if (!free) continue; plants++; if (!sight.shows(...e, x, y, z, Math.min(2.2, r))) gone++ }
    }
    assert.ok(hits > 2000, `${hits} hits`); assert.ok(lost <= hits * 0.002, `${medium}: ${lost} of ${hits} places on the rock left out`); assert.ok(plants > 100 && gone === 0, `${medium}: ${gone} of ${plants} plants left out`); assert.ok(hidden > asked * 0.05, `${hidden} of ${asked} hidden`)
  }
})

test('the flight: clear of the rock in 20 seeds, 60 to 90 seconds, no jump in place or direction, and round again', () => {
  for (const medium of ['air', 'water']) for (let seed = 1; seed <= 20; seed++) {
    const plan = G.gorgePlan({ seed, medium }), f = G.flightOf(plan, { things: [{ p: [plan.axis(-2) + 1.6, 1, -2], r: 0.8, hero: true }] }), dt = 1 / 30; assert.ok(f.time >= 60 && f.time <= 90, `${f.time}`); let a = G.poseAt(f, 0, []), v = null, low = 9, high = 0
    for (let t = dt; t < f.time * 1.1; t += dt) { const b = G.poseAt(f, t, []), w = b.map((q, i) => (q - a[i]) / dt); assert.ok(plan.sd(b[0], b[1], b[2]) > 0.35, `${medium} ${seed}: ${plan.sd(b[0], b[1], b[2]).toFixed(2)} m from rock after ${t.toFixed(1)} s`); assert.ok(Math.hypot(w[0], w[1], w[2]) < 1.4, `${medium} ${seed}: ${Math.hypot(w[0], w[1], w[2])} m/s`); assert.ok(Math.hypot(w[3], w[4]) < 1.1 && Math.abs(w[5]) < 0.3, `${medium} ${seed}: turns too fast at ${t.toFixed(1)}`); if (v) assert.ok(Math.hypot(...[0, 1, 2].map(i => w[i] - v[i])) < 0.25, 'a jerk'); v = w; a = b; low = Math.min(low, b[1]); high = Math.max(high, b[1]) }
    assert.ok(high - low > 2.5, 'it rises'); if (medium === 'air') assert.ok(low < 1.3, `low over the water: ${low}`)
  }
})

test('the dive: once a round, in by one pool and out by the other, clear of the rock in 20 seeds; and from anywhere down and up again', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const air = G.gorgePlan({ seed }), deep = G.planOf({ seed, under: true }), plan = G.joinPlans(air, deep), f = G.flightOf(plan), dt = 1 / 30, clear = (q, why) => assert.ok(plan.sd(q[0], q[1], q[2]) > 0.2, `seed ${seed}, ${why}: ${plan.sd(q[0], q[1], q[2]).toFixed(2)} m from rock`); assert.ok(deep.colours.haze[2] > deep.colours.haze[0] * 1.6, 'the water is blue'); assert.equal(deep.axis(-9), air.axis(-9)); assert.ok(f.time <= 115 && f.dive[1] - f.dive[0] > 14, `${f.time}, ${f.dive}`)
    let a = G.poseAt(f, 0, []), v = null, crossed = 0; for (let t = dt; t < f.time; t += dt) { const b = G.poseAt(f, t, []), w = b.map((q, i) => (q - a[i]) / dt); clear(b, `${t.toFixed(1)} s`); if (a[1] > 0 !== b[1] > 0) { crossed++; assert.ok(air.slit(b[2]) > 0.8, 'through a pool') } assert.ok(Math.hypot(w[0], w[1], w[2]) < 1.4 && Math.hypot(w[3], w[4]) < 1.1); if (v) assert.ok(Math.hypot(...[0, 1, 2].map(i => w[i] - v[i])) < 0.25, 'a jerk'); v = w; a = b } assert.equal(crossed, 2)
    const pilot = G.createPilot(air, G.flightOf(air)); pilot.fly({ from: 30, now: true }); for (let i = 0; i < 60; i++) pilot.step(dt); pilot.widen(plan, f); for (const down of [true, false, true]) { let there = false; pilot.through(() => { there = true; pilot.free() }); let b = [...pilot.at]; for (let i = 0; i < 900 && !there; i++) { const c = [...pilot.step(dt)]; assert.ok(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) < 0.16, `seed ${seed}: a leap`); clear(c, down ? 'going down' : 'coming up'); b = c } assert.ok(there && pilot.at[1] > 0 !== down, `seed ${seed}: ${pilot.at[1]}`); for (let i = 0; i < 90; i++) pilot.step(dt, { go: [0, 0, 0.4] }); assert.ok(Math.abs(pilot.at[1]) > 0.1, 'it does not hang in the surface') }
  }
})

test('the reef below: grown from the same seed, under the river, open to it at its pools, and its shaders build', { skip: three.REVISION !== '187' && 'three is not the pinned version' }, async () => {
  const o = { seed: 5, under: true, quality: TINY }, g = G.growGorge(o), plan = G.joinPlans(G.gorgePlan({ seed: 5 }), G.planOf(o)), { createGorge } = await import('../src/three/gorge.js'), { createSurface } = await import('../src/three/gorge-dive.js'); assert.equal(g.plan.medium, 'water'); assert.ok(g.flight.dive); let top = -9, foot = 9; for (let i = 1; i < g.rock.position.length; i += 3) { top = Math.max(top, g.rock.position[i]); foot = Math.min(foot, g.rock.position[i]) } assert.ok(top > -0.4 && top < 1.7 && foot < -7, `${foot} to ${top}`)
  for (const s of g.sets) for (let i = 0; i < s.count; i++) { const d = plan.sd(s.matrices[i * 16 + 12], s.matrices[i * 16 + 13], s.matrices[i * 16 + 14]); assert.ok(d < TINY.cell * 2.4, `${s.kind} hangs ${d.toFixed(2)} m off the rock`) } assert.ok(new Set(g.sets.filter(s => s.big).map(s => s.kind)).size >= 10); const living = g.sets.filter(s => s.data), P = g.flight.p; assert.ok(living.length >= 3, `${living.length} heroes`); for (const h of living) { let near = 99; for (let i = 0; i < P.length; i += 3) near = Math.min(near, Math.hypot(P[i] - h.matrices[12], P[i + 1] - h.matrices[13], P[i + 2] - h.matrices[14])); assert.ok(near < 4.5, `the flight passes ${h.kind} at ${near.toFixed(1)} m`) } assert.equal(JSON.stringify(G.plantsFor(o)[0].genome.family), JSON.stringify(g.sets.find(s => s.data).kind))
  const place = createGorge(g), scene = new three.Scene(), camera = new three.PerspectiveCamera(), skin = createSurface({ water: [0, 0.3, 0.3], foam: [1, 1, 1], light: [1, 0.9, 0.7] }), r = new three.WebGPURenderer({ canvas: document.createElementNS() }); Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } }); r.backend.device = { features: new Set(), limits: {} }; scene.add(place.group, skin.mesh); const p = G.poseAt(g.flight, g.flight.dive[0] + 6, []); camera.position.set(p[0], p[1], p[2]); camera.updateMatrixWorld(); place.update(camera); assert.ok(place.stats().rock > 100)
  for (const mesh of [place.group.getObjectByName('surface from below'), skin.mesh]) { const b = new three.WGSLNodeBuilder(mesh, r); Object.assign(b, { scene, camera, material: mesh.material }); b.context.material = mesh.material; b.build(); assert.ok((b.varyings?.length ?? 0) <= 16) }
  assert.equal(skin.update(2, 1), 0); assert.ok(skin.update(0.01, 0.01) > 0.95 && skin.update(-0.01, 0.01) > 0.95, 'the glass is covered while the places change'); for (let i = 0; i < 40; i++) skin.update(-2, 0.05); assert.equal(skin.update(-2, 0.05), 0)
})

test('the stick: never into rock, over to the flight and back without a jump', () => {
  for (const seed of [3, 4, 11]) {
    const plan = G.gorgePlan({ seed }), f = G.flightOf(plan), pilot = G.createPilot(plan, f), r = plan.rng('stick'), dt = 1 / 30; pilot.fly({ from: 8, now: true }); let a = [...pilot.at], go = [0, 0, 0], turn = [0, 0], v = null
    for (let i = 0; i < 6000; i++) {
      if (i % 700 === 300) pilot.free(); if (i % 700 === 0 && i) pilot.fly(); if (i % 45 === 0) { go = [r.range(-1, 1), r.range(-1, 1), r.range(-0.3, 1)]; turn = [r.range(-0.06, 0.06), r.range(-0.02, 0.02)] } const b = [...pilot.step(dt, { go, turn })], d = plan.sd(b[0], b[1], b[2], false), w = [0, 1, 2].map(k => (b[k] - a[k]) / dt)
      assert.ok(d > 0.15, `seed ${seed}: ${d.toFixed(2)} m from rock`); assert.ok(Math.hypot(...w) < 5, `${Math.hypot(...w)} m/s, ${pilot.mode}`); assert.ok(b[1] > 0.1 && b[1] < plan.H * 0.75); assert.ok(Math.abs(Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3]))) < 0.16, 'the look jumps'); if (v) assert.ok(Math.hypot(...w.map((q, k) => q - v[k])) < 1.6, `a jump in speed, ${pilot.mode}`); v = w; a = b
    }
  }
})

test('a place comes in parts, first what one can stand in, and the parts make the whole', () => {
  const sent = [], o = { seed: 5, quality: TINY }, steps = G.gorgeInSteps(o, undefined, p => sent.push(p)); let r = steps.next(), wants = 0; while (!r.done) { if (!wants++) assert.ok(sent[0]?.first, 'the place stands before the first large plant is asked for'); r = steps.next(null) } assert.equal(r.value, null); assert.ok(sent[0].first.flight.count > 200 && sent[0].first.less.rock.blocks.length > 20); assert.ok(sent.at(-1).light)
  // Whoever flies there makes the plan again from its options: with or without a look asked for, it must be the same place.
  for (const more of [{}, { look: 'acidglade' }]) for (let seed = 3; seed < 6; seed++) { const g = G.growGorge({ seed, ...more, quality: { ...TINY, cell: 0.9, moss: 200, triangles: 300, hero: 400 } }), p = G.gorgePlan(g.options), q = G.gorgePlan({ seed, ...more }); assert.equal(p.look, g.plan.look); assert.equal(p.liquid, g.plan.liquid); assert.equal(p.sd(1, 2, -9), q.sd(1, 2, -9)); assert.ok(Math.abs(p.axis(-7) - g.views[Math.round(8.6 / (g.plan.long - 5.4) * 40)][0]) < 1.2) }
  const whole = G.growGorge(o); assert.ok(whole.parts.length >= 2); assert.equal(whole.sets.length, whole.less.sets.length + whole.parts.reduce((n, p) => n + p.sets.length, 0)); for (const p of whole.parts) assert.equal(p.sets.length, p.less.sets.length)
})

test('the plants a place will want are known before it is grown', () => { for (const medium of ['air', 'water']) { const o = { seed: 9, medium, quality: 'low' }, list = G.plantsFor(o).map(w => JSON.stringify(w)), s = G.gorgeInSteps(o); let r = s.next(); while (!r.done) { assert.ok(list.includes(JSON.stringify(r.value)), r.value.genome.family); r = s.next(null) } } })

test('who flies in a gorge knows the same place as who grew it, with or without a look asked for', () => {
  for (const more of [{}, { look: 'acidglade' }]) for (const seed of [3, 4]) { const g = G.growGorge({ seed, ...more, quality: { ...TINY, cell: 0.9, moss: 200, triangles: 300, hero: 400 } }), p = G.gorgePlan(g.options), q = G.gorgePlan({ seed, ...more }); assert.equal(p.look, g.plan.look); assert.equal(p.liquid, g.plan.liquid); for (const [x, y, z] of [[1, 2, -9], [-2, 1, -4], [3, 4, -14]]) assert.equal(p.sd(x, y, z), q.sd(x, y, z)) }
})
