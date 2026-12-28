import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FAMILIES, footprintOf, genesOf, grow, HABITATS, PLANETS, pose, resolve, speciesOf, splice, tagsOf, worldOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { chips, crystal, facets, HABITS, solid, stone } from '../src/parts/geology-kit.js'
import { gemBuffers, stoneInk } from '../src/gem.js'
import { PlantMesh } from '../src/core/mesh.js'
import { Rng } from '../src/core/rng.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { loose, variety } from '../tools/variety.mjs'

const IDS = [...FAMILIES.values()].filter(f => f.habitat === 'stone' && !f.ownElement).map(f => f.id), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
// Kinds that hold something in the air on purpose.
const AIRBORNE = new Set(['quicksilver', 'splashglass', 'lodestone', 'singularityore'])
// And kinds whose pieces hold each other without touching: shards round a core, weather and planets inside glass, linked frames.
const APART = new Set([...AIRBORNE, 'coreburst', 'stormstone', 'gasmarble', 'knotgem'])
// Cubes ruled another way on every face: the ends of one face's lines meet the next face's plain edge, which counts as open here.
const RULED = new Set(['bismuthstair', 'pyritestack'])
const wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k]), sum = a => a.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0)

/** Edges used by one triangle only, by position, in the solid list: where a surface is open. */
function openEdges(m) {
  const P = m.position, H = m.height, id = new Map(), key = i => { const k = [0, 1, 2].map(a => Math.round(P[i * 3 + a] / H * 2e5)).join(); return id.get(k) ?? (id.set(k, id.size), id.size - 1) }, V = Array.from({ length: m.count }, (_, i) => key(i)), E = new Map()
  for (let t = 0; t < m.solidCount; t += 3) { const q = [0, 1, 2].map(e => V[m.index[t + e]]); if (q[0] === q[1] || q[1] === q[2] || q[0] === q[2]) continue; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3], k = a < b ? a + '_' + b : b + '_' + a; E.set(k, (E.get(k) ?? 0) + (a < b ? 1 : -1)) } }
  let open = 0; for (const v of E.values()) if (v) open++; return open / E.size
}

test('the stones are registered as late, on their own shelf, tagged, and say where the borrowed parts came from', () => {
  assert.ok(IDS.length >= 32, `${IDS.length} kinds`); assert.equal(HABITATS.stone, 'Rocks and minerals')
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f.late && f.about && f.echo && f.nouns?.length, id); assert.ok(tagsOf(id).length, `${id} has no tag`) }
  for (const id of IDS) assert.ok(Object.keys(FAMILIES.get(id).form).length >= 7 && FAMILIES.get(id).turns, `${id} has too few habits`)
  const notice = read('THIRD_PARTY.md'); for (const f of ['kit', 'crystal', 'geode', 'ore', 'rock']) { assert.match(read(`src/parts/geology-${f}.js`), /MIT, Copyright \(c\) 2026 SamG-Coder/, f); assert.ok(notice.includes(`src/parts/geology-${f}.js`), f) }
})

test('every crystal habit is a closed solid with flat faces turned outwards', () => {
  for (const h of Object.keys(HABITS)) for (const seed of [1, 2, 3]) {
    const faces = crystal(h, new Rng(h + seed), 4); assert.ok(faces.length >= 4, h)
    const E = new Map(), k = p => p.map(x => Math.round(x * 1e3)).join()
    for (const f of faces) { const d = f.pts.map(p => p[0] * f.n[0] + p[1] * f.n[1] + p[2] * f.n[2]); assert.ok(Math.max(...d) - Math.min(...d) < 1e-6, `${h}: a bent face`); const mid = f.pts.reduce((s, p) => s.map((x, i) => x + p[i] / f.pts.length), [0, 0, 0]), a = f.pts[0], b = f.pts[1], u = a.map((x, i) => x - mid[i]), v = b.map((x, i) => x - mid[i]); assert.ok((u[1] * v[2] - u[2] * v[1]) * f.n[0] + (u[2] * v[0] - u[0] * v[2]) * f.n[1] + (u[0] * v[1] - u[1] * v[0]) * f.n[2] > 0, `${h}: a face turned inwards`); f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length]; E.set(k(p) + '|' + k(q), 1) }) }
    let open = 0; for (const e of E.keys()) if (!E.has(e.split('|').reverse().join('|'))) open++; assert.ok(open <= E.size * 0.04, `${h}: ${open} of ${E.size} edges are open`)
  }
})

test('facets are written flat, each with corners of its own', () => {
  const m = new PlantMesh(), faces = solid([[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 0, 2], [0, -1, 0, 0], [0, 0, 1, 1], [0, 0, -1, 1]].map(p => [...p, 'side'])); facets(m, faces, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 1, () => m.ink([1, 1, 1]), { rows: 3, grain: 0 })
  const d = m.finish(); for (let t = 0; t < d.solidCount; t += 3) { const [a, b, c] = [0, 1, 2].map(e => d.index[t + e] * 3); if (a === b) continue; for (let k = 0; k < 3; k++) { assert.ok(Math.abs(d.normal[a + k] - d.normal[b + k]) < 0.02 && Math.abs(d.normal[a + k] - d.normal[c + k]) < 0.02); assert.ok(Math.abs(Math.abs(d.normal[a + k]) - Math.round(Math.abs(d.normal[a + k]))) < 0.02, 'a slanted face on a box') } }
})

test('a stone skin is one closed surface, also where it runs into the wall of its box', () => {
  const m = new PlantMesh(), ctx = { detail: 1, height: 1 }; stone(ctx, m, (x, y, z) => Math.min(Math.hypot(x, y - 0.3, z) - 0.5, y - 0.1), { lo: [-0.8, 0, -0.8], hi: [0.8, 0.9, 0.8], cell: 0.05, paint: () => m.ink([1, 1, 1]) }); assert.equal(openEdges(m.finish()), 0)
})

test('sound, closed, light enough and the same outline at every level of detail', () => {
  for (const family of IDS) for (const seed of [11, 48]) {
    const hero = grow({ family, seed }), size = wide(hero); assert.deepEqual(inspect(hero), [], `${family} ${seed}`); assert.ok(hero.triangles < 200000, `${family} ${seed}: ${hero.triangles}`); assert.ok(openEdges(hero) < (RULED.has(family) ? 0.35 : 0.13), `${family} ${seed}: ${(openEdges(hero) * 100).toFixed(1)}% of edges are open`); assert.ok(hero.min[1] < hero.height * 0.01, `${family} ${seed} stands off the ground`)
    const m = grow({ family, seed }, { detail: 0.2 }); assert.deepEqual(inspect(m), [], `${family} ${seed} at 0.2`); assert.ok(m.triangles < 45000, `${family} ${seed} at 0.2: ${m.triangles}`)
    wide(m).forEach((w, k) => assert.ok(Math.abs(w - size[k]) < 0.17 * Math.max(...size), `${family} ${seed} at 0.2 changes size: ${w} against ${size[k]}`))
  }
})

test('the same stone every time, and nothing hangs in the air that should not', () => {
  for (const family of IDS) for (const seed of [7, 64]) {
    const a = grow({ family, seed }, { detail: 0.3 }), b = grow({ family, seed }, { detail: 0.3 }); assert.deepEqual(a.position, b.position, family); assert.deepEqual(a.ink, b.ink, family)
    if (!APART.has(family) && joins(a).floating) assert.ok(loose(a).share < 0.03, `${family} ${seed} floats pieces`)
  }
})

test('every dial of a stone changes it', () => {
  for (const family of IDS) {
    const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 })
    for (const [k, r] of Object.entries(f.genes)) {
      if (r.length < 5) continue
      const at = v => { const m = grow({ ...base, genes: { ...base.genes, [k]: v } }, { detail: 0.2 }); return [m.count, sum(m.position), sum(m.ink), sum(m.glow), sum(m.skin)].join() }
      assert.notEqual(at(G[k].min), at(G[k].max), `${family}.${k} does nothing`)
    }
  }
})

test('stone does not sway, but it carries light, and it can grow from the ground', () => {
  for (const family of IDS) {
    const m = grow({ family, seed: 5, genes: { seams: 0.6 } }, { detail: 0.2 }), P = m.position; assert.ok(m.glow.some((g, i) => i % 4 === 3 && g > 40), `${family} has no light`)
    if (!AIRBORNE.has(family) && family !== 'heartstone') { const q = pose(m, { time: 2.7 }); let far = 0; for (let i = 0; i < q.length; i++) far = Math.max(far, Math.abs(q[i] - P[i])); assert.ok(far < m.height * 1e-3, `${family} moves ${far}`) }
    const young = pose(m, { time: 0, age: 0.25 }); assert.ok(young.every(Number.isFinite)); const area = q => { let sum = 0; for (let t = 0; t < m.index.length; t += 3) { const [a, b, c] = [0, 1, 2].map(e => m.index[t + e] * 3), u = [0, 1, 2].map(k => q[b + k] - q[a + k]), v = [0, 1, 2].map(k => q[c + k] - q[a + k]); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) } return sum }; assert.ok(area(young) < area(P) * 0.6, `${family} is born full grown`)
    // Closing for the winter is for flowers.
    const summer = pose(m, { time: 0, season: 1 }), winter = pose(m, { time: 0, season: 3 }); let shut = 0; for (let i = 0; i < P.length; i++) shut = Math.max(shut, Math.abs(winter[i] - summer[i])); assert.ok(shut < m.height * 0.01, `${family} closes in winter by ${shut}`)
  }
})

test('the heartstone beats and the lodestone hangs', () => {
  const h = grow({ family: 'heartstone', seed: 3 }, { detail: 0.2 }), w = t => { const q = pose(h, { time: t }); let r = 0; for (let i = 0; i < q.length; i += 3) r = Math.max(r, Math.hypot(q[i], q[i + 2])); return r }, all = Array.from({ length: 24 }, (_, i) => w(i * 0.15)); assert.ok(Math.max(...all) > Math.min(...all) * 1.015, 'no pulse')
  const l = grow({ family: 'lodestone', seed: 3 }, { detail: 0.2 }), a = pose(l, { time: 0.5 }), b = pose(l, { time: 3 }); let up = 0; for (let i = 0; i < l.count; i++) if (l.position[i * 3 + 1] > l.height * 0.5) up = Math.max(up, Math.abs(a[i * 3 + 1] - b[i * 3 + 1])); assert.ok(up > l.height * 0.003, 'it does not bob')
})

test('a stone tells what it covers on the ground', () => {
  const m = grow({ family: 'geodeheart', seed: 2 }, { detail: 0.2 }), f = footprintOf(m); assert.equal(f.reach.length, 24); assert.ok(f.r > m.height * 0.2 && f.r <= Math.hypot(...[0, 2].map(k => Math.max(m.max[k], -m.min[k]))) + 1e-6); assert.equal(f.h, m.height)
})

test('hybrids, frost and moss, and bare seeds and worlds unchanged', () => {
  for (const id of ['geodeheart', 'canyonspire', 'lodestone']) { const m = grow(splice(resolve({ family: id, seed: 4 }), resolve({ family: 'starbloom', seed: 9 }), 12), { detail: 0.2 }); assert.ok(m.count > 100 && m.position.every(Number.isFinite), id) }
  assert.deepEqual([1, 7, 42, 99, 1234].map(seed => resolve({ seed }).family), ['starbloom', 'pelt', 'hydrangeacloud', 'vegcarrot', 'phycatenoid'])
  assert.deepEqual([1, 2, 3].map(s => speciesOf(PLANETS['Ocean world'], s).family), ['crownurchin', 'arteryarch', 'vacuole'])
  assert.ok(!drawn().some(id => FAMILIES.get(id).late)); for (const p of Object.values(PLANETS)) assert.ok(!IDS.some(id => worldOf(p).families.has(id)))
  const own = speciesOf(PLANETS['Ocean world'], 4, { family: 'hoodoo' }); assert.equal(own.family, 'hoodoo'); assert.ok(grow(own, { detail: 0.2 }).count > 100)
})

test('eight seeds of a stone are eight stones: told apart by their outline alone', () => {
  const means = []
  for (const family of IDS) {
    const v = variety(family, [1, 2, 3, 4, 5, 6, 7, 8], { detail: 0.15, size: [96, 96] }), made = v.meshes.map(m => m.genome.form); means.push(v.mean)
    assert.ok(new Set(made).size >= 7, `${family}: ${made}`); assert.ok(v.mean > 0.33, `${family}: outlines only ${v.mean.toFixed(2)} apart`); assert.ok(v.least[0] > 0.12, `${family}: seeds ${v.seeds[v.least[1]]} and ${v.seeds[v.least[2]]} look alike (${v.least[0].toFixed(2)})`)
    assert.ok(new Set(v.meshes.map(m => JSON.stringify(m.genome.palette))).size >= 5, `${family}: the same colours`)
  }
  assert.ok(means.reduce((a, b) => a + b) / means.length > 0.5)
})

test('every habit of every stone is sound, light enough far away, and the poster keeps the first one', () => {
  for (const family of IDS) {
    assert.equal(resolve({ family, seed: FAMILIES.get(family).poster }).form, 'single', family)
    for (const form of Object.keys(FAMILIES.get(family).form)) { const m = grow({ family, seed: 29, form }, { detail: 0.15 }); assert.equal(m.genome.form, form); assert.deepEqual(inspect(m), [], `${family} ${form}`); assert.ok(m.triangles < 45000, `${family} ${form}: ${m.triangles}`); if (!APART.has(family)) assert.ok(loose(m).share < 0.04, `${family} ${form} floats pieces`) }
  }
})

test('only families marked for it take turns, and a form asked for by name is kept', () => {
  assert.deepEqual([...FAMILIES.values()].filter(f => f.turns && f.habitat !== 'kitchen').map(f => f.id).sort(), [...IDS].sort()); assert.equal(resolve({ family: 'swordspar', seed: 3, form: 'ball' }).form, 'ball')
  const s = [1, 2, 3, 4, 5, 6, 7, 8].map(seed => resolve({ family: 'swordspar', seed }).form); assert.equal(new Set(s).size, 8); assert.equal(resolve({ family: 'swordspar', seed: 'a word' }).form, resolve({ family: 'swordspar', seed: 'a word' }).form)
})

test('a stone remembers how its crystals were cut, and only a stone does', () => {
  const plain = grow({ family: 'swordspar', seed: 3 }, { detail: 0.3 }), b = gemBuffers(plain), n = plain.count
  assert.equal(b.data.length, n * 8); assert.equal(b.index.length, plain.index.length); assert.equal(b.groups.reduce((s, g) => s + g[1], 0), plain.index.length); assert.ok(b.groups.some(g => g[2] === 'gem' && g[1] > 100))
  assert.deepEqual([...b.index].sort((a, c) => a - c), [...plain.index].sort((a, c) => a - c), 'the same triangles in another order')
  for (const [from, count, name] of b.groups) if (name === 'gem' || name === 0) for (let i = from; i < from + count; i++) assert.equal(b.data[b.index[i] * 8 + 7] !== 0, name === 'gem')
  assert.equal(gemBuffers(grow({ family: 'oak', seed: 3 }, { detail: 0.2 })), null); assert.equal(gemBuffers({ ...plain, count: n - 1 }), null, 'a mesh that was cut keeps the plain look')
})

test('the relief of broken rock has edges but never a jump, or the stone would be cut there', () => {
  const r = new Rng(5), eps = 1e-6; for (let i = 0; i < 6000; i++) { const p = [0, 1, 2].map(() => r.range(-20, 20)), q = [...p]; p[i % 3] = Math.floor(p[i % 3]) + 0.5; q[i % 3] = p[i % 3] - eps; assert.ok(Math.abs(chips(...p) - chips(...q)) < 1e-3, `at ${p}`) }
})

test('crystals in a geode stand out of its wall and stay inside it', () => {
  for (const seed of [1, 101]) { const d = grow({ family: 'geodeheart', seed }, { detail: 0.6 }), lone = d.gems.filter(g => g.y1 - g.y0 > 0); assert.ok(lone.length > 120, `${seed}: ${lone.length}`); assert.ok(lone.filter(g => g.hx > 4 * g.hz || g.hz > 4 * g.hx).length === 0, 'none lies there like paper') }
})

test('for files a stone carries its look in its colours, and nothing else changes', () => {
  const d = grow({ family: 'twinspar', seed: 5 }, { detail: 0.5 }), was = d.ink.slice(), e = stoneInk(d); assert.deepEqual(d.ink, was, 'its input is left alone'); assert.equal(e.index, d.index); assert.equal(e.position, d.position); assert.equal(stoneInk(e), e, 'once is enough')
  const moved = (from, to) => { let far = 0; for (let i = from * 4; i < to * 4; i++) if (i % 4 < 3) far += Math.abs(e.ink[i] - d.ink[i]); return far / (to - from) / 3 }; for (let i = 3; i < d.ink.length; i += 4) assert.equal(e.ink[i], d.ink[i])
  for (const g of d.gems) assert.ok(moved(g.from, g.to) > 3, `a crystal left as it was: ${moved(g.from, g.to)}`)
  const own = new Uint8Array(d.count); for (const g of d.gems) own.fill(1, g.from, g.to); let rock = 0, n = 0; for (let i = 0; i < d.count; i++) if (!own[i]) { rock += Math.abs(e.ink[i * 4] - d.ink[i * 4]); n++ } assert.ok(rock / n > 1, `rock ${rock / n}`)
  const oak = grow({ family: 'oak', seed: 3 }, { detail: 0.2 }); assert.equal(stoneInk(oak), oak)
})
