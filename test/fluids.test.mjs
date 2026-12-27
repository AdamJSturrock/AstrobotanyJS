import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { beadOf, bloodOf, createBleeding, FAMILIES, grow, LIQUIDS, LIQUID_IDS, meet, PLANETS, resolve, sawPlant, speciesOf, speedOf, woundsOf } from '../src/index.js'
import { createField, createPlant } from '../src/three/index.js'
import { createFluids } from '../src/three/fluids.js'
import { clock } from '../src/three/material.js'

const cache = new Map(), plant = (family = 'porecap', detail = 0.12) => { const k = family + detail; if (!cache.has(k)) cache.set(k, grow({ family, seed: 5 }, { detail })); return cache.get(k) }
const run = (b, seconds) => { const out = []; for (let i = 0; i < seconds * 30; i++) out.push(...b.step(1 / 30)); return out }
const high = d => { let v = 0; for (let i = 0; i < d.count; i++) if (d.normal[i * 3 + 2] > 0.8 && d.normal[i * 3 + 1] > 0 && d.position[i * 3 + 1] > d.position[v * 3 + 1]) v = i; return [0, 1, 2].map(k => d.position[v * 3 + k]) }
const cut = (d, liquid, options = {}) => { const b = createBleeding(d, { seed: 3, ...options }); b.wound(high(d), null, { liquid }); return b }

test('the core is free of three.js', () => { for (const f of readdirSync(new URL('../src/fluids/', import.meta.url))) assert.ok(!/from ['"]three/.test(readFileSync(new URL(`../src/fluids/${f}`, import.meta.url), 'utf8')), f) })

test('sixteen liquids, all numbers in range, and what they do when they meet', () => {
  assert.equal(LIQUID_IDS.length, 16)
  for (const [id, l] of Object.entries(LIQUIDS)) { assert.equal(l.id, id); for (const k of ['clarity', 'gloss', 'sheen', 'glow', 'metal', 'string', 'corrosion', 'stick', 'slip', 'soak']) assert.ok(l[k] >= 0 && l[k] <= 1, `${id} ${k}`); assert.ok(l.viscosity > 0 && l.tension > 0 && l.density > 0 && l.does.length && l.say.length > 20, id) }
  assert.equal(meet('oil', 'water').how, 'floats'); assert.equal(meet('water', 'oil').top, 'oil'); assert.equal(meet('ink', 'water').how, 'mixes'); assert.equal(meet('metal', 'water').how, 'sinks'); assert.equal(meet('lava', 'oil').makes, 'fire'); assert.equal(meet('water', 'lava').makes, 'steam'); assert.equal(meet('acid', 'metal').makes, 'gas'); assert.throws(() => meet('soup', 'water'), /No liquid/)
})

test('thicker liquids run slower, in the numbers and down a real plant', () => {
  const order = LIQUID_IDS.filter(k => k !== 'plasma' && k !== 'metal').sort((a, b) => LIQUIDS[a].viscosity - LIQUIDS[b].viscosity); for (let i = 1; i < order.length; i++) assert.ok(speedOf(order[i]) <= speedOf(order[i - 1]) * 1.12, `${order[i]} after ${order[i - 1]}`); assert.ok(speedOf('water', 0.2) < speedOf('water', 1))
  const far = id => { const b = cut(plant(), id); let v = 0; for (let i = 0; i < 150; i++) { b.step(1 / 30); for (const r of b.runs) v = Math.max(v, r.v / b.size) } return v }, seen = ['water', 'haem', 'oil', 'slime', 'tar'].map(far); for (let i = 1; i < seen.length; i++) assert.ok(seen[i] < seen[i - 1], seen.join(' '))
})

test('the same wound bleeds the same drops, and nothing is made or lost', () => {
  const d = plant(); for (const id of LIQUID_IDS) {
    const a = cut(d, id), b = cut(d, id), ea = run(a, 14), eb = run(b, 14), bare = e => e.map(({ plant: _, ...r }) => r); assert.deepEqual(bare(ea), bare(eb), id); assert.equal(ea[0].type, 'bleed')
    const l = a.ledger(), w = a.wounds[0], out = (w.V0 - w.V) * 1e6; assert.ok(out > 0, id); assert.ok(Math.abs(l.bled - out) < out * 0.02, `${id}: ${l.bled} of ${out} ml`); for (const k in l) assert.ok(Number.isFinite(l[k]) && l[k] >= -1e-6, `${id} ${k}`)
    if (id === 'plasma') assert.equal(l.onGround, 0); else assert.ok(ea.some(e => e.type === 'drip') || l.onPlant > 0, id); for (const e of ea) assert.ok(e.at.every(Number.isFinite) && e.liquid === id && Array.isArray(e.does), id)
  }
})

test('a wound slows, closes and heals; puddles can be asked about and burnt', () => {
  const b = cut(plant(), 'oil'), events = run(b, 50), types = events.map(e => e.type); assert.ok(types.indexOf('clot') > 0 && types.indexOf('scar') > types.indexOf('clot')); assert.equal(b.wounds[0].state, 'scar'); assert.ok(types.includes('puddle'))
  const [pool] = b.pools.values(); let at = null; for (let i = 0; i < pool.h.length && !at; i++) if (pool.h[i] > pool.rest * 0.2) at = [pool.x + (i % 128 - 63.5) * pool.cell, pool.z + (Math.floor(i / 128) - 63.5) * pool.cell]; const here = b.at(...at); assert.equal(here.liquid, 'oil'); assert.equal(here.slip, 1); assert.equal(b.at(99, 99), null); const before = pool.volume; assert.ok(b.ignite(...at)); assert.ok(run(b, 6).some(e => e.type === 'burn')); assert.ok(pool.volume < before * 0.8)
  assert.ok(run(cut(plant(), 'acid'), 14).some(e => e.type === 'corrode' && e.does.includes('burn'))); assert.ok(!cut(plant(), 'water').ignite(...at))
})

test('every family bleeds something that suits it, always the same', () => {
  const seen = new Set(); for (const f of FAMILIES.keys()) { const g = resolve({ family: f, seed: 5 }), b = bloodOf(g); assert.deepEqual(bloodOf(g), b); assert.ok(LIQUIDS[b.liquid] && /^#[0-9a-f]{6}$/.test(b.color) && b.why.length > 15 && b.pressure > 0 && b.pressure <= 1 && b.amount > 5 && b.glow >= 0 && b.glow <= 1, f); seen.add(b.liquid) } assert.equal(seen.size, 16, 'every liquid occurs in nature')
  const of = f => bloodOf(resolve({ family: f, seed: 5 })).liquid; assert.equal(of('snapjaw'), 'acid'); assert.equal(of('kelp'), 'slime'); assert.equal(of('inkveil'), 'ink'); assert.equal(of('kineasternwhitepine'), 'sap'); assert.equal(of('heartbulb'), 'haem')
  // A copper world bleeds blue, and a lava world bleeds lava.
  const copper = PLANETS['Copper desert']; let blue = 0; for (let s = 0; s < 40; s++) { const b = bloodOf(speciesOf(copper, s), { planet: copper }); if (b.liquid === 'haem') { const [r, , c] = [1, 3, 5].map(i => parseInt(b.color.slice(i, i + 2), 16)); assert.ok(c > r, b.color); blue++ } } assert.ok(blue > 3); let hot = 0; for (let s = 0; s < 20; s++) if (bloodOf(speciesOf(PLANETS['Lava world'], s), { planet: PLANETS['Lava world'] }).liquid === 'lava') hot++; assert.ok(hot > 8)
})

test('cuts other teams leave become wounds', () => { const w = woundsOf({ ...plant(), saw: { cuts: [{ centre: [0, 0.5, 0], normal: [0, 1, 0], radius: 0.05 }] }, breaks: [{ centre: [0, 1, 0], normal: [1, 0, 0], radius: 0.01 }], piece: { cuts: [[0, 0, 1, 0]], centre: [0, 0.2, 0.3], juice: [1, 0, 0] } }); assert.deepEqual(w.map(q => q.from).sort(), ['saw', 'slice', 'snap']); assert.deepEqual(w.find(q => q.from === 'slice').point.map(v => +v.toFixed(3)), [0, 0.2, 0]); assert.deepEqual(woundsOf(plant()), []) })

test('a sawn trunk bleeds from its widest ends', () => { const d = sawPlant(plant('cordwood'), { height: 0.3, keep: 'stump' }), w = woundsOf(d); assert.ok(w.length > 0 && w.length <= 6 && w[0].size >= w[w.length - 1].size); const b = createBleeding(d, { seed: 1 }); for (const q of w) assert.ok(b.wound(q.point, q.normal, q)); run(b, 6); assert.ok(b.ledger().bled > 0) })

test('three.js: draws every liquid with sound numbers, and touches nothing until something bleeds', () => {
  const d = plant(), mesh = createPlant(d), was = { material: mesh.material, geometry: mesh.geometry, position: mesh.geometry.attributes.position.array.slice(), children: mesh.children.length }, fluids = createFluids(); fluids.update(1 / 30); assert.equal(mesh.children.length, was.children)
  const p = new THREE.Vector3(...high(d)); for (const id of LIQUID_IDS) { assert.ok(fluids.wound(mesh, p, null, { liquid: id })); const [b] = fluids.plants; let drawn = 0; for (let i = 0; i < 150; i++) { clock.t += 1 / 15; fluids.update(1 / 15); drawn = Math.max(drawn, b.skin.r) } assert.ok(drawn > 12, id); for (let i = 0; i < b.skin.r * 16 * 3; i++) if (!Number.isFinite(b.skin.P[i]) || !Number.isFinite(b.skin.N[i])) assert.fail(`${id}: not a number`); fluids.clear(mesh) }
  assert.equal(mesh.children.length, was.children); assert.equal(mesh.material, was.material); assert.equal(mesh.geometry, was.geometry); assert.deepEqual(mesh.geometry.attributes.position.array, was.position)
  const hit = fluids.hit(mesh, { origin: new THREE.Vector3(p.x, p.y, 40), direction: new THREE.Vector3(0, 0, -1) }); assert.ok(hit && Math.abs(hit.point.y - p.y) < 1e-3 && hit.normal.z > 0); fluids.clear()
  const field = createField(d, [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(5, 0, 0)]); fluids.wound(field, p.clone().add(new THREE.Vector3(5, 0, 0)), null, { instance: 1 }); assert.ok(fluids.plants[0].sim.wounds.length === 1 && fluids.plants[0].position.x === 5); fluids.dispose(); assert.ok(beadOf(2) > beadOf(1))
})
