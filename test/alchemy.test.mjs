// The 22 alchemical families: sound geometry inside their budgets, fruit to pick, a dial that moves the change along, and no plant changed for anyone else.
import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, genesOf, grow, harvestOf, HABITATS, pose, resolve, sawPlant, tagsOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const IDS = ['retorttree', 'athanor', 'mercuryreed', 'salamandercactus', 'ouroborosvine', 'greenlion', 'peacocktail', 'goldvine', 'sevenmetals', 'triaprima', 'philosophersfruit', 'vitriolfern', 'homunculuspod', 'dewcatcher', 'alembicorchid', 'caduceus', 'sandglass', 'cinnabarrose', 'prismlily', 'volatilebush', 'sigillichen', 'elixirspring']
// Drops in the air and seeds inside a glass are loose on purpose: how many pieces may be, at the most.
const LOOSE = { sandglass: 80, cinnabarrose: 4, elixirspring: 0 }
const heroes = new Map(), hero = id => heroes.get(id) ?? heroes.set(id, grow({ family: id, seed: FAMILIES.get(id).poster })).get(id), wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k])

test('all 22 are registered, late, tagged, and say what they are', () => {
  assert.equal(HABITATS.magic, 'Magic'); assert.equal(new Set(IDS).size, 22)
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f?.late && f.poster && f.about.length > 60 && f.echo && f.nouns.length > 3 && f.habitat === 'magic', id); assert.ok(tagsOf(id).length, id); assert.ok(!drawn().includes(id), id); assert.ok(genesOf(f).work, id) }
})

test('sound geometry inside the budgets, and the same size at every level of detail', () => {
  for (const family of IDS) for (const seed of [FAMILIES.get(family).poster, 41]) {
    const m = seed === 41 ? grow({ family, seed }) : hero(family), size = wide(m); assert.deepEqual(inspect(m), [], `${family} ${seed}`); assert.ok(m.triangles < 200000, `${family} ${seed}: ${m.triangles}`)
    for (const detail of [0.2, 0.05]) { const far = grow({ family, seed }, { detail }); assert.deepEqual(inspect(far), [], `${family} ${seed} at ${detail}`); assert.ok(far.triangles < 45000, `${family} ${seed} at ${detail}: ${far.triangles}`); wide(far).forEach((w, k) => assert.ok(Math.abs(w - size[k]) < 0.16 * Math.max(...size), `${family} ${seed} at ${detail} changes size: ${w} against ${size[k]}`)) }
  }
})

test('one piece, and the same plant every time', () => {
  for (const family of IDS) { const a = grow({ family, seed: 7 }, { detail: 0.3 }), b = grow({ family, seed: 7 }, { detail: 0.3 }); assert.deepEqual(a.position, b.position, family); const loose = joins(a).floating; assert.ok(loose <= (LOOSE[family] ?? 0), `${family} floats ${loose} pieces`) }
})

test('each has fruit or seed of its own, light of its own, and moves', () => {
  for (const family of IDS) {
    const m = hero(family); let lit = 0, dark = 0; for (let i = 0; i < m.count; i++) { const g = m.glow[i * 4 + 3]; g > 60 ? lit++ : g < 12 && dark++ }
    assert.ok(harvestOf(m, { most: 200 }).some(h => h.kind === 'fruit'), `${family} has no fruit to pick`); assert.ok(lit > 200, `${family} has no light`); assert.ok(lit < m.count * 0.75 && dark > m.count * 0.02, `${family} glows all over: ${lit} of ${m.count}`)
    const s = grow({ family, seed: 5 }, { detail: 0.2 }), q = pose(s, { time: 2.3 }); assert.ok(q.every(Number.isFinite), family)
  }
})

test('every dial a family brings changes the plant, the work first of all', () => {
  const sum = m => [m.count, m.position.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0), m.glow.reduce((s, x) => s + x, 0), m.ink.reduce((s, x, i) => s + x * (i % 5 + 1), 0)].join()
  for (const family of IDS) { const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 }), at = (k, v) => sum(grow({ ...base, genes: { ...base.genes, [k]: v } }, { detail: 0.1 })); for (const [k, r] of Object.entries(f.genes)) { if (r.length < 4 || r[0] === r[1]) continue; assert.notEqual(at(k, G[k].min), at(k, G[k].max), `${family}.${k} does nothing`) } }
})

test('sawn at 0.4 nothing floats and nothing sinks (the rule of saw.test.mjs, for all 22)', () => {
  const loose = [], sunk = []
  for (const family of IDS) {
    const d = grow({ family, seed: 5 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    assert.ok(e.position.every(Number.isFinite) && e.normal.every(Number.isFinite), family)
    if (e.min[1] < d.min[1] - d.height * 0.005) sunk.push(`${family} ${(e.min[1] - d.min[1]).toFixed(3)}`)
    const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01) loose.push(`${family} ${now.floating - was.floating}`)
  }
  // volatilebush: a cloud held up by its own strings, so a piece of it cut free stays in the air.
  assert.deepEqual({ loose: loose.filter(l => !l.startsWith('volatilebush ')), sunk }, { loose: [], sunk: [] })
})
