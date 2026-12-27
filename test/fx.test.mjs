// What plants let go: where from, what, when, and where it lands. No browser: the graphics side is checked through flightOf().
import test from 'node:test'
import assert from 'node:assert/strict'
import { createReleases, defineFamily, emittersAt, emittersOf, envOf, FAMILIES, grow, levelOf, PLANETS, RELEASE_KINDS, releaseOf, resolve, SITE_IDS, STILL, worldOf } from '../src/index.js'
import { landing, LAYERS, settled } from '../src/fx/kinds.js'

const grown = new Map(), plant = (family, seed = 5, genes = null) => { const k = family + seed + JSON.stringify(genes); if (!grown.has(k)) { const g = resolve({ family, seed }); if (genes) Object.assign(g.genes, genes); grown.set(k, grow(g, { detail: 0.15 })) } return grown.get(k) }
const kinds = d => releaseOf(d.genome).map(r => r.kind), run = (sim, seconds, env, each = () => {}) => { const all = []; for (let t = 0; t < seconds; t += 0.125) { for (const e of sim.step(0.125, env)) all.push({ ...e, t }); each(t) } return all }

test('every family has an answer, and most give nothing or little', () => {
  let none = 0, faint = 0; for (const family of FAMILIES.keys()) for (const r of [releaseOf(resolve({ family, seed: 3 }))]) {
    assert.ok(r.length <= 3); for (const x of r) { assert.ok(RELEASE_KINDS[x.kind], `${family}: ${x.kind}`); assert.ok(SITE_IDS.includes(x.site), `${family}: ${x.site}`); assert.ok(x.amount > 0 && x.amount <= 1); assert.equal(x.season.length, 4) }
    if (!r.length) none++; else if (r[0].amount <= 0.25) faint++
  }
  assert.ok(none + faint > FAMILIES.size * 0.5, `${none} nothing, ${faint} faint of ${FAMILIES.size}`); assert.ok(none < FAMILIES.size * 0.6)
})

test('what it lets go fits what it is', () => {
  for (const [family, kind, site] of [['gillcap', 'spores', 'gills'], ['sporemother', 'puff', 'mouth'], ['starbloom', 'pollen', 'heart'], ['cherry', 'petals', 'tips'], ['wingseed', 'seeds', 'tips'], ['pitcher', 'scent', 'rim'], ['staghorn', 'eggs', 'polyps'], ['kelp', 'bubbles', 'tips'], ['lavaspine', 'embers', 'glow'], ['rimewood', 'glitter', 'edges'], ['phyplasmabush', 'arcs', 'pairs'], ['sacling', 'slime', 'drips']]) {
    const r = releaseOf(resolve({ family, seed: 5 }))[0]; assert.deepEqual([r.kind, r.site], [kind, site], family)
  }
  const oak = resolve({ family: 'oak', seed: 5 }); oak.genes.stage = 0.9; assert.deepEqual(releaseOf(oak).map(r => r.kind), ['rot'], 'a dead tree only rots')
  const sprout = resolve({ family: 'gillcap', seed: 5 }); sprout.genes.stage = 0.05; assert.equal(releaseOf(sprout).length, 0, 'a sprout has nothing to give')
  const fern = resolve({ family: 'coilfern', seed: 5 }); fern.genes.molten = 0.8; assert.ok(releaseOf(fern).some(r => r.kind === 'embers'), 'a molten fern throws embers')
  for (const f of FAMILIES.values()) if (f.water) for (const r of releaseOf(resolve({ family: f.id, seed: 2 }))) assert.ok(['bubbles', 'eggs', 'milt'].includes(r.kind), `${f.id} under water: ${r.kind}`)
})

test('a family can say it outright', () => {
  defineFamily({ id: 'fxtest', name: 'Test', habitat: 'rot', late: true, releases: [{ kind: 'slime', amount: 0.6, does: 'heal' }] })
  try { const r = releaseOf({ family: 'fxtest', seed: 1, genes: { stage: 0.4 } }); assert.equal(r.length, 1); assert.equal(r[0].kind, 'slime'); assert.equal(r[0].does, 'heal'); FAMILIES.get('fxtest').releases = []; assert.equal(releaseOf({ family: 'fxtest', seed: 1, genes: { stage: 0.4 } }).length, 0) } finally { FAMILIES.delete('fxtest') }
})

test('release points sit on the body, point the right way, and never change', () => {
  const ids = [...FAMILIES.keys()].filter((_, i) => i % 40 === 7).concat('gillcap', 'sporemother', 'starbloom', 'pitcher', 'staghorn', 'phyplasmabush', 'sacling')
  for (const id of ids) {
    const d = plant(id), pts = emittersOf(d); if (!kinds(d).length) { assert.equal(pts.length, 0); continue }
    assert.ok(pts.length > 0, `${id} has nowhere to release from`); assert.deepEqual(emittersOf({ ...d }), pts, `${id} twice`)
    const pad = d.height * 0.12; for (const e of pts) {
      for (let a = 0; a < 3; a++) assert.ok(e.p[a] > d.min[a] - pad && e.p[a] < d.max[a] + pad, `${id} ${e.kind} off the body: ${e.p}`)
      assert.ok(Math.abs(Math.hypot(...e.dir) - 1) < 1e-6, `${id} direction`); assert.ok(e.v >= 0 && e.v < d.count); assert.ok(e.r >= 0 && e.color.every(c => c >= 0 && c <= 1.001 && Number.isFinite(c)))
    }
  }
  for (const e of emittersAt(plant('gillcap'), 'gills')) assert.ok(e.dir[1] < -0.4, 'gills face down')
  for (const e of emittersAt(plant('sacling'), 'drips')) assert.equal(e.dir[1], -1)
  const mother = plant('sporemother'), hole = emittersAt(mother, 'mouth')[0]; assert.ok(hole.p[1] > mother.height * 0.55 && hole.dir[1] > 0.8, 'the hole is on top')
  assert.throws(() => emittersAt(mother, 'elbow'), /No place called/)
})

test('every place can be found on any body', () => { for (const id of ['oak', 'kelp', 'ribvault', 'polybloom']) for (const s of SITE_IDS) for (const e of emittersAt(plant(id), s, 10)) assert.ok(e.p.every(Number.isFinite), `${id} ${s}`) })

test('a puffball empties, refills, and lands where the wind blows', () => {
  const d = plant('sporemother'), make = () => createReleases({ data: d, plant: 'p1' }), env = { ...STILL, season: 2, wind: 1, direction: 0 }, sim = make(); run(sim, 0.25, env); assert.equal(sim.stock('puff'), 1)
  sim.touch(1, 'hand'); const puff = sim.step(0.125, env).find(e => e.type === 'release'); assert.ok(puff.burst); assert.equal(puff.by, 'hand'); assert.equal(puff.plant, 'p1'); assert.ok(sim.stock('puff') < 0.05, 'empty')
  sim.touch(1); assert.ok(!sim.step(0.125, env).some(e => e.burst), 'an empty one cannot puff again')
  const over = sim.clouds[0].at; assert.ok(Object.values(sim.dose(over)).some(v => v > 0.5), 'thick in the cloud'); assert.deepEqual(sim.dose([500, 0, 0]), {})
  let full = 0; run(sim, 20, env, t => { if (!full && sim.stock('puff') >= 1) full = t }); assert.ok(full > 8 && full < 18, `refilled after ${full} s`)
  const a = make(), b = make(); assert.deepEqual(run(a, 40, env), run(b, 40, env), 'the same steps give the same events')
})

test('spores settle downwind, sooner in rain, farther on a light world', () => {
  const d = plant('gillcap'), far = env => { const l = run(createReleases({ data: d }), 60, { ...STILL, season: 2, direction: 0, ...env }).filter(e => e.type === 'land'); return { n: l.length, x: l.reduce((s, e) => s + e.at[0], 0) / Math.max(1, l.length), l } }
  const calm = far({ wind: 0 }), windy = far({ wind: 2 }), rain = far({ wind: 2, rain: 1 }), moon = far({ wind: 2, gravity: 0.5 })
  for (const e of calm.l) { assert.equal(e.at[1], 0); assert.ok(e.glow > 0 && e.r > 0 && e.does) } assert.ok(calm.n > 4); assert.ok(windy.x > calm.x + 0.2); assert.ok(rain.x < windy.x); assert.ok(moon.x > windy.x)
})

test('why now: season, wind, rain, cold and touch decide', () => {
  const of = (family, kind) => releaseOf(resolve({ family, seed: 5 })).find(r => r.kind === kind), at = (r, e, shut) => levelOf(r, { ...STILL, ...e }, shut)
  const pollen = of('starbloom', 'pollen'); assert.ok(at(pollen, { season: 1 }) > 0.8); assert.ok(at(pollen, { season: 3 }) < 0.02, 'shut in the cold season'); assert.ok(at(pollen, { season: 1, rain: 1 }) < 0.3)
  const keys = of('wingseed', 'seeds'); assert.ok(at(keys, { season: 2, wind: 0 }) < 0.1); assert.ok(at(keys, { season: 2, wind: 1 }) > 0.9)
  const ice = of('rimewood', 'glitter'); assert.ok(at(ice, { season: 3, wind: 0 }) > 0.9); assert.ok(at(ice, { season: 3, wind: 2.5 }) < 0.02, 'cold still air only')
  const lure = of('pitcher', 'scent'); assert.ok(at(lure, { season: 1 }) > 0.9); assert.equal(at(lure, { season: 1 }, 1), 0, 'a shut trap does not call')
  const trap = createReleases({ data: plant('snapjaw') }); run(trap, 1, { season: 1 }); trap.touch(1); const seen = run(trap, 0.5, { season: 1 }); assert.ok(seen.some(e => e.type === 'cease'), 'it says so when it stops')
  const w = envOf(worldOf(PLANETS['Low-gravity moss moon'])); assert.ok(w.gravity < 0.3 && w.wind < 0.6); assert.ok(envOf(worldOf(PLANETS['Ice moon'])).cold > 0.5)
})

test('the landing time is the time it lands', () => { for (const L of LAYERS) if (L.fall > 0 && L.drag > 0) for (const h of [0.2, 1, 6]) for (const vy of [-0.2, 0, 1.5]) { const t = landing(h, vy, L.fall, L.drag); assert.ok(Math.abs(settled(vy, L.fall, L.drag, t) + h) < h * 0.03 + 0.03, `${L.kind} ${h} ${vy}: ${settled(vy, L.fall, L.drag, t)}`) } assert.equal(landing(1, 0, -1, 1), Infinity) })

test('nothing flashes: the shortest light lasts, and few start together', () => { for (const L of LAYERS) assert.ok(L.glow < 0.5 || L.life >= 0.85, `${L.kind} blinks`) })

test('the three.js side builds, follows a puff, and counts its draw calls', async () => {
  const { createEffects, createPlant, createField, clock, setSeason } = await import('../src/three/index.js'), THREE = await import('three/webgpu')
  setSeason(2); const a = createPlant(plant('sporemother')), b = createField(plant('gillcap'), Array.from({ length: 200 }, (_, i) => new THREE.Matrix4().makeTranslation((i % 20) * 2, 0, Math.floor(i / 20) * 2))), heard = [], fx = createEffects([a, b], { quality: 'low', on: e => heard.push(e) }), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  a.updateMatrixWorld(); b.updateMatrixWorld(); cam.position.set(0, 2, 6); cam.updateMatrixWorld(); const frame = () => { clock.t += 0.1; fx.onBeforeRender({ domElement: { height: 600 } }, null, cam) }
  for (let i = 0; i < 40; i++) frame(); assert.equal(fx.stats.calls, 1); assert.equal(fx.stats.plants, 201); assert.ok(fx.stats.active <= 14 && fx.stats.active > 3, `${fx.stats.active} active`)
  const full = fx.blocks.find(p => p?.mesh === a); for (let i = 0; i < 300 && full.sim.stock('puff') < 0.95; i++) frame(); heard.length = 0; const y = a.scale.y; fx.puff(a); frame(); assert.ok(heard.some(e => e.type === 'release' && e.burst && e.plant === a)); frame(); assert.ok(a.scale.y < y, 'it slumps'); for (let i = 0; i < 250; i++) frame(); assert.ok(fx.landed.length > 0)
  assert.ok(fx.geometry.attributes.fxA.data.array.every(Number.isFinite)); fx.remove(a); assert.ok(Math.abs(a.scale.y - 1) < 1e-9, 'and gets its size back'); assert.equal(fx.stats.plants, 200); fx.dispose()
})

test('effects made before their plants ask for no copies, not for endless ones', async () => {
  const { createEffects } = await import('../src/three/index.js')
  const fx = createEffects([]); assert.equal(fx.geometry.instanceCount, 0); assert.ok(fx.geometry.attributes.fxA, 'its numbers have a place from the start')
  fx.level('low'); assert.equal(fx.geometry.instanceCount, 0); fx.dispose()
})
