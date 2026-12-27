// Twins: names find plants, answers repeat, cousins look related, and the twenty new families grow clean.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drawn } from '../src/families/registry.js'
import { FAMILIES, familiesFor, grow, HABITATS, loadTwins, tagsOf } from '../src/index.js'
import { RULES } from '../src/twins/rules.js'
import { cousinsOf, earthPlants, suggestEarth, twinName, twinOf } from '../src/twins/index.js'

const NEW = [...FAMILIES.values()].filter(f => f.id.startsWith('twin') && f.habitat !== 'stone')

test('a name, its botanical name and an alias find the same twin, every time', async () => {
  const a = twinOf('English oak'), b = twinOf('Quercus robur'), c = twinOf('an oak')
  assert.equal(a.family, 'kinenglishoak'); assert.deepEqual(a.genome, b.genome); assert.deepEqual(a.genome, c.genome); assert.deepEqual(twinOf('English oak'), a); assert.equal(b.how, 'latin')
  assert.notDeepEqual(twinOf('English oak', { seed: 1 }).genome, a.genome); assert.notDeepEqual(twinOf('English oak', { star: 3000 }).genome.palette, a.genome.palette)
  assert.equal((await loadTwins()).twinOf('rhubarb').family, 'vegrhubarb'); assert.equal(twinOf('  '), null)
})

test('household names go where a gardener would point', () => {
  const want = { rhubarb: 'vegrhubarb', bluebell: 'flbluebell', daffodil: 'trumpetcrown', 'venus flytrap': 'flytrap', mango: 'fruitmango', bladderwrack: 'bmblisterwrack', yew: 'twinyew', juniper: 'twinyew', larch: 'twinlarch', monstera: 'twinpane', duckweed: 'twinraft', 'giant water lily': 'twinplatter', coffee: 'twinbrew', tea: 'twinbrew', cacao: 'twinbrew', 'sugar cane': 'twincane', 'sago palm': 'twinforge', horsetail: 'twingap', hornwort: 'twinwhirl', porcini: 'twinpores', truffle: 'twinvault', 'ink cap': 'twinink', 'prickly pear': 'twinpads', 'string of pearls': 'twinpearls', bladderwort: 'twingulp', butterwort: 'twinbutter', 'corkscrew plant': 'twincork', eelgrass: 'twinseam', 'water hyacinth': 'twinbuoy', sunflower: 'cropsunflower', tulip: 'fltulip', dandelion: 'dandelionclock', potato: 'vegpotato', 'fly agaric': 'ringwalk', 'parasol mushroom': 'sailcap', bamboo: 'bamboogrove', 'horse chestnut': 'kinsugarmaple', fig: 'fruitfig', 'small-leaved lime': 'kineuropeanbeech' }
  for (const [n, f] of Object.entries(want)) assert.equal(twinOf(n).family, f, n)
  assert.equal(twinOf('coffee').genome.genes.brew, 0); assert.equal(twinOf('tea').genome.genes.brew, 1); assert.equal(twinOf('cacao').genome.genes.brew, 2)
})

test('it is honest about what it does not know', () => {
  const genus = twinOf('Quercus rugosa'), word = twinOf('zanzibar moon orchid'), typo = twinOf('sunflwoer'), guess = twinOf('moonberry'), lost = twinOf('xyzzy')
  assert.equal(genus.how, 'genus'); assert.match(genus.family, /oak/); assert.match(genus.why, /not in the table/); assert.equal(word.how, 'word'); assert.equal(typo.how, 'spelling'); assert.equal(typo.earth.name, 'Common Sunflower')
  assert.equal(guess.how, 'guess'); assert.equal(lost.how, 'guess'); assert.ok(lost.confidence < 0.1 && guess.confidence < 0.5 && word.confidence < twinOf('daffodil').confidence); assert.match(lost.why, /nobody here knows xyzzy/i); assert.equal(twinName('xyzzy'), null); assert.equal(twinName('rhubarb').family, 'vegrhubarb')
})

test('two species of one genus are cousins, not copies', () => {
  const [a, b] = ['English oak', 'Downy oak'].map(n => twinOf(n).genome); assert.notDeepEqual(a.genes, b.genes); assert.notEqual(a.seed, b.seed)
  assert.equal(Math.floor(a.genes.leafAlien), Math.floor(b.genes.leafAlien)); assert.equal(Math.floor(a.genes.kinBark), Math.floor(b.genes.kinBark))
  assert.ok(cousinsOf('English oak', 5).every(k => /Oak/i.test(k.name)), cousinsOf('English oak', 5).map(k => k.name).join()); assert.ok(cousinsOf('ginkgo', 6).length === 6)
})

test('every rule names a family we have, and every plant in the table gets a twin', () => {
  for (const l of RULES.trim().split('\n')) assert.ok(FAMILIES.has(l.split(/[|:]/)[0]), l)
  const all = earthPlants(), used = new Set(); assert.ok(all.length > 2200)
  for (const [i, e] of all.entries()) { if (i % 3) continue; const t = twinOf(e.name); used.add(t.family); assert.ok(FAMILIES.has(t.family) && t.genome.height > 0 && t.why.length > 40, e.name); for (const c of Object.values(t.genome.palette)) assert.match(c, /^#[0-9a-f]{6}$/, e.name) }
  assert.ok(used.size > 150, `${used.size} families`)
})

test('the search box finds plants by either name', () => {
  assert.equal(suggestEarth('daff')[0].name, 'Daffodil'); assert.ok(suggestEarth('quercus', 5).length === 5); assert.equal(suggestEarth('oak')[0].name, 'English Oak'); assert.equal(suggestEarth('').length, 0)
})

test('twenty new families: late, tagged, and clean at game detail', () => {
  assert.equal(NEW.length, 20); const free = new Set(drawn())
  for (const f of NEW) {
    assert.ok(f.late && !free.has(f.id) && HABITATS[f.habitat] && f.about.length > 80 && f.poster && f.nouns.length >= 5, f.id); assert.ok(tagsOf(f.id).length, f.id); assert.ok(familiesFor(tagsOf(f.id)[0]).includes(f.id))
    const d = grow({ family: f.id, seed: 77 }, { detail: 0.3 }); assert.ok(d.position.every(Number.isFinite) && d.normal.every(Number.isFinite), f.id); assert.ok(d.min[1] > -0.12 * d.height, `${f.id} sinks`); assert.ok(d.triangles > 1500 && d.triangles < 60000, `${f.id} ${d.triangles}`); assert.deepEqual(grow({ family: f.id, seed: 77 }, { detail: 0.3 }).position, d.position)
  }
})

test('the source of the table is named in it and in THIRD_PARTY.md', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'); assert.match(read('src/twins/table.js'), /ProcThreeTree[\s\S]*MIT/); assert.match(read('THIRD_PARTY.md'), /src\/twins\/table\.js/)
})

test('describe() finds the twin of an Earth plant it is told of', async () => {
  const { describe } = await import('../src/engines/describe.js'); describe.names.push(twinName)
  try { for (const [said, f] of [['an oak', 'kinenglishoak'], ['a red rhubarb', 'vegrhubarb'], ['monstera', 'twinpane']]) assert.equal(describe(said, { count: 3 }).matches[0].family, f, said) } finally { describe.names.pop() }
})
