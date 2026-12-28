// Fine surfaces: recipes, seamless tiles, places on a plant, the automatic choice, and that a plant without one is what it always was.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { bakePBR, bakeSurface, FAMILIES, fineSurfaceOf, grow, resolve, SURFACE_NAMES, suitOf, SURFACES, surfaceFrames, tileOf, unwrapUVs } from '../src/index.js'
import { unpacked } from '../src/surface/tile.js'
import { surfaceSample } from '../src/surface/sample.js'

const sum = d => { const h = createHash('sha1'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex') }

test('there are 28 surfaces, plain data, each with words of its own', () => {
  assert.equal(SURFACE_NAMES.length, 28); assert.equal(new Set(SURFACE_NAMES.map(n => SURFACES[n].about)).size, 28)
  for (const n of SURFACE_NAMES) { assert.deepEqual(JSON.parse(JSON.stringify(SURFACES[n])), SURFACES[n]); assert.ok(SURFACES[SURFACES[n].fine[0]].hidden, `${n}: its close-up layer is one of the finest`) }
})
test('every tile repeats without a seam, is relief first, and keeps most of itself calm', () => {
  const S = 128
  for (const n of SURFACE_NAMES) {
    const t = tileOf(n, S), h = t.height; let seam = 0, inside = 0, steep = 0, lo = 1, hi = 0
    for (let i = 0; i < S; i++) { seam += Math.abs(h[i * S] - h[i * S + S - 1]) + Math.abs(h[i] - h[(S - 1) * S + i]) }
    for (let x = 8; x < S; x += 8) for (let i = 0; i < S; i++) inside += (Math.abs(h[i * S + x] - h[i * S + x - 1]) + Math.abs(h[x * S + i] - h[(x - 1) * S + i])) / 15
    for (let i = 0; i < S * S; i++) { if (h[i] < lo) lo = h[i]; if (h[i] > hi) hi = h[i]; if (Math.hypot(unpacked(t.data[i * 4]), unpacked(t.data[i * 4 + 1])) > 0.7) steep++ }
    assert.ok(seam < inside * 2.2 + 1, `${n}: the edges meet (${seam.toFixed(2)} against ${inside.toFixed(2)} inside)`); assert.ok(hi - lo > 0.2, `${n} has relief`); assert.ok(steep / S / S < 0.4, `${n}: ${(steep / S / S * 100).toFixed(0)}% is steep`)
  }
  assert.deepEqual(tileOf('horn', 64).data, tileOf({ ...SURFACES.horn, low: [1, 1, 0] }, 64).data, 'colour does not change the shape')
})
test('bakeSurface gives a whole set of maps', () => {
  const b = bakeSurface('barklight', { size: 64 }); for (const k of ['colour', 'normal', 'glow']) assert.equal(b[k].length, 64 * 64 * 4); for (const k of ['roughness', 'height', 'occlusion', 'metal']) assert.equal(b[k].length, 64 * 64)
  assert.ok(Math.max(...b.glow.filter((_, i) => i % 4 < 3)) > 60, 'light in the cracks'); assert.throws(() => bakeSurface('tartan'), /Unknown surface/)
})
test('without a surface nothing changes; with one the mesh is still the same', () => {
  const g = resolve({ family: 'gillcap', seed: 3 }); assert.ok(!('surface' in g)); assert.equal(suitOf(g), null)
  const plain = grow({ family: 'gillcap', seed: 3 }, { detail: 0.2 }), worn = grow({ family: 'gillcap', seed: 3, surface: true }, { detail: 0.2 }); assert.equal(sum(plain), sum(worn)); assert.equal(worn.genome.surface, true)
})
test('every family gets a suit, the same one each time, and may choose its own', () => {
  const seen = new Set(); for (const id of FAMILIES.keys()) { const g = { family: id, seed: 5, genes: {} }, s = fineSurfaceOf(g); for (const k of ['stem', 'leaf', 'flower', 'fruit']) assert.ok(SURFACE_NAMES.includes(s[k]), `${id} ${k}`); assert.deepEqual(s, fineSurfaceOf(g)); seen.add(s.stem) }
  assert.ok(seen.size >= 20, `${seen.size} different stems`)
  const g = resolve({ family: 'oak', seed: 1 }); assert.equal(suitOf(g, { stem: 'horn' }).stem, 'horn'); assert.equal(suitOf(g, 0.5).strength, 0.5); assert.equal(suitOf(g, 'velvet').leaf, 'velvet'); assert.equal(suitOf(g, 0), null); assert.throws(() => suitOf(g, { leaf: 'tartan' }), /Unknown surface/)
})
test('places on a plant fit its size: no tearing, no stretching', () => {
  for (const family of ['gillcap', 'oak', 'staghorn', 'cactusstar', 'honeymorel']) {
    const d = grow({ family, seed: 3 }, { detail: 0.25 }), f = surfaceFrames(d, suitOf(d.genome, true)); assert.equal(f.lay.length, d.count * 4); let off = 0, all = 0
    for (let t = 0; t < d.index.length; t += 3) { const [a, b, c] = d.index.subarray(t, t + 3), E = [0, 1, 2].map(k => d.position[b * 3 + k] - d.position[a * 3 + k]), F = [0, 1, 2].map(k => d.position[c * 3 + k] - d.position[a * 3 + k]), area = Math.hypot(E[1] * F[2] - E[2] * F[1], E[2] * F[0] - E[0] * F[2], E[0] * F[1] - E[1] * F[0]); all += area; if (Math.min(f.lay[a * 4 + 3], f.lay[b * 4 + 3], f.lay[c * 4 + 3]) === 0) off += area }
    assert.ok(off / all < 0.12, `${family}: relief is missing on ${(off / all * 100).toFixed(1)}%`)
  }
})
test('exports: relief, gloss and light go into the maps, and a bare plant bakes as before', async () => {
  const d = surfaceSample(resolve({ seed: 5, family: 'oak' }), [0.3, 0.12, 0.08], [0.2, 0.8, 1]), u = unwrapUVs(d, { size: 256 }), bare = await bakePBR(d, u), worn = await bakePBR({ ...d, genome: { ...d.genome, surface: 'barklight' } }, u), tilt = a => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) { const v = Math.hypot(a[i] - 127.5, a[i + 1] - 127.5); if (v > 1) { s += v; n++ } } return s / n }
  assert.equal(bare.hasEmissive, false); assert.equal(worn.hasEmissive, true); assert.ok(tilt(worn.normal) > tilt(bare.normal) * 1.4, 'the normal map has relief'); assert.ok(worn.pngs.normal && worn.pngs.emissive)
})
test('three.js: a dressed plant gets its own materials and one more buffer; a bare one shares the old', async () => {
  const { createPlant, FINE, plantMaterials, fineMaterials, setAge } = await import('../src/three/index.js'); Object.assign(FINE, { now: true, size: 32 })
  const bare = createPlant({ family: 'gillcap', seed: 3 }, { detail: 0.2 }), worn = createPlant({ family: 'gillcap', seed: 3 }, { detail: 0.2, surface: { stem: 'horn', strength: 0.8 } })
  assert.equal(bare.material, plantMaterials()); assert.ok(!bare.geometry.attributes.lay && !bare.userData.plant.wears); assert.equal(worn.material, fineMaterials()); assert.equal(worn.userData.plant.wears.strength, 0.8); assert.ok(worn.geometry.attributes.lay && worn.geometry.attributes.lie)
  setAge(worn, 0.5); assert.equal(worn.material, fineMaterials(true)); assert.equal(createPlant({ family: 'gillcap', seed: 3, surface: true }, { detail: 0.2, surface: null }).material, plantMaterials())
})
