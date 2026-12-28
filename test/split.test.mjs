// The built site fetches a family's code when a plant first needs it (tools/split.mjs). These plants must come out byte for byte as
// they do when everything is loaded, whatever order the pieces arrive in, and a piece that does not arrive must say so.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { splitPlants } from '../tools/split.mjs'
import * as whole from '../src/index.js'
import { dishJob } from '../src/kitchen/cook.js'
import { cutJob } from '../src/parts/harvest-call.js'
import { Rng } from '../src/core/rng.js'

const root = fileURLToPath(new URL('..', import.meta.url)), web = globalThis.fetch
let dir, split, core, page, down = () => false, asked = []
before(async () => {
  split = await splitPlants(root, { minify: true }); dir = await mkdtemp(join(tmpdir(), 'split-test-'))
  await mkdir(join(dir, split.dir)); for (const f of split.files) await writeFile(join(dir, split.dir, f.path), f.contents)
  await writeFile(join(dir, 'package.json'), '{ "type": "module" }')
  for (const f of (await build({ bundle: true, format: 'esm', write: false, splitting: true, outdir: dir, stdin: { resolveDir: root, sourcefile: 'page.js', contents: `export * from './src/index.js'; export { growing, tell, words } from './studio/load.js'; export { early } from './src/families/index.js'` }, plugins: [split.page('./')], logLevel: 'warning' })).outputFiles) await writeFile(f.path, f.contents)
  // Node has no fetch() for files, so this stands in for the network, and can be cut.
  globalThis.fetch = async url => { asked.push(String(url).split('/').pop()); if (down()) throw new TypeError('no network'); return new Response(await readFile(new URL(url))) }
  core = await import(pathToFileURL(join(dir, split.dir, 'core.js'))); page = await import(pathToFileURL(join(dir, 'stdin.js')))
})
after(async () => { globalThis.fetch = web; await rm(dir, { recursive: true, force: true }) })

/** Every byte of a grown plant: its buffers, and the rest as JSON. */
const print = d => { const h = createHash('sha256'), rest = {}; for (const k of Object.keys(d).sort()) if (ArrayBuffer.isView(d[k])) h.update(k + d[k].constructor.name).update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); else rest[k] = d[k]; return h.update(JSON.stringify(rest)).digest('hex') }
const same = async (genome, detail = 0.12, on = core) => { const a = whole.grow(genome, { detail }), { d: b } = await on.growWhenLoaded(genome, { detail }); assert.equal(print(b), print(a), `${JSON.stringify(genome).slice(0, 160)} grew differently`) }
const ids = [...whole.FAMILIES.keys()], shuffled = (list, seed) => { const r = new Rng(seed), a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }

test('descriptions come after the first plant, and nothing the page does before then reads one', async () => {
  const like = (f, what) => assert.deepEqual(JSON.parse(JSON.stringify(f(page))), JSON.parse(JSON.stringify(f(whole))), what), planets = Object.values(whole.PLANETS), cold = ids.find(id => split.chunkOf[id] && whole.FAMILIES.get(id).about.length > 40)
  for (let s = 1; s <= 60; s++) { like(m => m.resolve({ seed: s }), 'resolve'); like(m => m.speciesOf(m.worldOf(planets[s % planets.length]), s), 'speciesOf'); like(m => m.vary(m.resolve({ family: ids[s * 31 % ids.length], seed: s }), s + 1), 'vary'); like(m => m.resolve({ family: [...whole.REMADE.keys()][s % whole.REMADE.size], seed: s, edition: 2 }), 'second edition') }
  assert.deepEqual([...page.early], [], 'read before it came')
  assert.equal(page.FAMILIES.get(cold).about, ''); await core.growWhenLoaded({ family: cold, seed: 1 }, { detail: 0.05 }); page.tell(core.aboutOf({ family: cold })); assert.equal(page.FAMILIES.get(cold).about, whole.FAMILIES.get(cold).about, 'a plant brings its own')
  const far = ids.find(id => whole.FAMILIES.get(id).was); assert.equal(page.FAMILIES.get(far).echo, ''); await core.growWhenLoaded({ family: far, seed: 1 }, { detail: 0.05 }); page.tell(core.aboutOf({ family: far })); assert.equal(page.FAMILIES.get(far).echo, whole.FAMILIES.get(far).echo, 'and what it answers to')
  await page.words(); for (const id of ids) for (const k of ['about', 'echo']) assert.equal(page.FAMILIES.get(id)[k], whole.FAMILIES.get(id)[k], `${id} ${k}`)
})
test('the kitchen cooks the same dish from its pieces', async () => {
  for (const job of [{ into: 'bloodmango/fruit/7' }, { menu: true }, { order: { form: 'soup', seed: 12, from: ['vegtomato/fruit/4'] } }]) assert.deepEqual(JSON.parse(JSON.stringify(await core.orderWhenLoaded(job))), JSON.parse(JSON.stringify(dishJob(job))))
  const told = [], ask = { seed: 4, form: 'heart' }, { d } = await core.cookWhenLoaded({ ask, detail: 0.12 }, r => told.push(r)), recipe = dishJob({ order: ask }); assert.deepEqual(JSON.parse(JSON.stringify(told[0])), JSON.parse(JSON.stringify(recipe))); assert.equal(print(d), print(dishJob({ cook: recipe, detail: 0.12 })))
})
test('hybrids, body plans and grafts, with nothing loaded before them', async () => {
  const r = new Rng('split pairs')
  for (let i = 0; i < 14; i++) await same(whole.splice(r.pick(ids), r.pick(ids), i + 1, i % 2 ? { mode: 'graft' } : {}))
  for (let i = 0; i < 8; i++) await same(whole.grammarPlant(i * 37 + 5))
  await same({ family: 'chimera', seed: 9 }); await same({ seed: 77 })
})
test('a family from every file, and more, in no particular order', async t => {
  const one = split.entries.map(f => ids.find(id => split.chunkOf[id]?.[0] === f.split('/').pop())).filter(Boolean), some = new Set([...one, ...ids.filter((_, i) => i % 13 === 0)])
  assert.ok(some.size >= 80, `${some.size} families`); t.diagnostic(`${some.size} families`)
  for (const id of shuffled(some, 'split order')) await same({ family: id, seed: 11 }, 0.1)
})
test('leaves from the library: fetched when a plant first wears one, and then the same plant', async () => {
  await whole.loadLeaves(); asked = []; for (const leaf of ['moonstera', 'match', { id: 'abyss-moth', size: 1.3, colours: 'own' }]) await same({ family: 'kinredmaple', seed: 5, leaf }); assert.ok(asked.some(f => /^call/.test(f)), `fetched: ${asked.join(' ')}`)
})
test('kin trees, epibionts, plants in plants, fruit of every kind, shaped stems and leaf order', async () => {
  for (const id of ids.filter(id => whole.FAMILIES.get(id).kin).filter((_, i) => i % 9 === 0)) await same({ family: id, seed: 4, genes: { alien: 0.8 } })
  for (const [i, id] of ['netwood', 'spruce', 'cordwood', 'hosttower', 'russianforest'].entries()) {
    // The world's weather picks which plants settle on this one. A cold copy of the core, so each has to notice what it is missing.
    const world = whole.speciesOf(whole.worldOf(Object.values(whole.PLANETS)[i * 5]), 3).world
    await cp(join(dir, split.dir), join(dir, `cold${i}`), { recursive: true }); const cold = await import(pathToFileURL(join(dir, `cold${i}`, 'core.js')))
    await same({ family: id, seed: 3 + i, genes: { epibiont: 1, nestDepth: 2 }, world }, 0.12, cold)
  }
  for (let k = 0; k <= whole.FRUIT_KINDS.length; k++) await same({ family: ids[k * 7], seed: 5, genes: { fruit: 0.9, fruitKind: k } })
  for (const id of ['parasol', 'weeper', 'tidekelp', 'whip', ...ids.slice(0, 6)].filter(id => whole.FAMILIES.has(id))) await same({ family: id, seed: 8, genes: { facets: 0.7, angles: 0.6, phyllo: 3, turing: 0.8, holeCount: 1 } })
})
test('second editions come from their own files, and the page has their dials', async () => {
  for (const [i, id] of [...whole.REMADE.keys()].entries()) if (i % 6 === 0) { await same({ family: id, seed: 5, edition: 2 }, 0.1); const g = { family: id, seed: 9, edition: 2 }; assert.deepEqual(JSON.parse(JSON.stringify(page.resolve(g))), JSON.parse(JSON.stringify(whole.resolve(g)))) }
})
test('two files that give one name to different things: the same one wins', async () => {
  assert.ok(Object.keys(split.losers).length)
  for (const lost of Object.values(split.losers).flat()) { const [k, n] = lost; if (k === 'FAMILIES') await same({ family: n, seed: 2 }); else await same({ family: 'netwood', seed: 2, [{ FORMS: 'form', STEMS: 'stem', ORGANS: 'tip', COVERS: 'cover', GROWTHS: 'growth', ROOTS: 'roots' }[k]]: n }) }
})
test('the page draws the same species without the code that grows them', () => {
  const eq = (f, what) => assert.deepEqual(JSON.parse(JSON.stringify(f(page))), JSON.parse(JSON.stringify(f(whole))), what), planets = Object.values(whole.PLANETS)
  eq(m => [...m.FAMILIES.values()].map(({ build, ...f }) => ({ ...f, build: !!build })), 'families')
  for (let s = 1; s <= 120; s++) {
    const a = ids[s * 7 % ids.length], b = ids[s * 31 % ids.length]
    eq(m => m.resolve({ seed: s }), 'resolve'); eq(m => m.splice(a, b, s), 'splice'); eq(m => m.grammarPlant(s), 'grammar'); eq(m => m.speciesOf(m.worldOf(planets[s % planets.length]), s), 'speciesOf')
    eq(m => m.evolve(m.resolve({ family: a, seed: s }), s + 1, ['structure', 'temper']), 'evolve'); eq(m => m.vary(m.resolve({ family: b, seed: s }), s + 1), 'vary'); eq(m => m.cross(m.resolve({ family: a, seed: s }), m.resolve({ family: b, seed: s }), s), 'cross')
  }
  eq(m => m.speciesFromName('Lithovelum lucens'), 'names'); eq(m => m.genesOf(m.FAMILIES.get('spruce')), 'genes'); eq(m => m.recipeOf('spruce'), 'recipe')
  assert.throws(() => page.grow({ seed: 1 }), /worker/)
})
test('an export on the page grows its own levels once it asks', async () => {
  const g = whole.resolve({ family: 'spruce', seed: 6 })
  const [a, b] = await page.growing(() => [page.grow(g, { detail: 0.3 }), page.grow(g, { detail: 0.1 })])
  assert.equal(print(a), print(whole.grow(g, { detail: 0.3 }))); assert.equal(print(b), print(whole.grow(g, { detail: 0.1 })))
})
test('a file that does not arrive is an error that says so, and asking again works', async () => {
  // A second copy of the core has nothing loaded.
  await cp(join(dir, split.dir), join(dir, 'copy'), { recursive: true })
  const again = await import(pathToFileURL(join(dir, 'copy/core.js'))), id = ids.find(id => split.chunkOf[id]?.length === 1)
  asked = []; down = () => true
  await assert.rejects(again.growWhenLoaded({ family: id, seed: 1 }, { detail: 0.1 }), e => e.load === true && /did not load/.test(e.message))
  assert.equal(asked.length, 4, 'it tries four times')
  down = () => false; assert.ok((await again.growWhenLoaded({ family: id, seed: 1 }, { detail: 0.1 })).d.count > 0)
})
test('a look through the whole pantry in the worker finds what it finds with everything loaded', async () => {
  const items = [{ kind: 'spice', seed: 3 }, { seed: 8 }], { d } = await core.cutWhenLoaded({ items }); assert.deepEqual(JSON.parse(JSON.stringify(d)), JSON.parse(JSON.stringify(cutJob({ items }))))
})

test('a dish is cooked the same with its plants fetched one after another', async () => {
  const { dishJob } = await import('../src/kitchen/cook.js'), ask = { seed: 7, form: 'eggs' }; let told = null
  const { d } = await core.cookWhenLoaded({ ask, detail: 0.2 }, r => { told = r }), recipe = dishJob({ order: ask }), w = dishJob({ cook: recipe, detail: 0.2 })
  assert.deepEqual(told, recipe); assert.deepEqual(d.parts, w.parts); assert.deepEqual(d.items, w.items); for (const k of ['position', 'normal', 'ink', 'glow', 'index']) assert.ok(d[k].length === w[k].length && d[k].every((v, i) => v === w[k][i]), `${k} differs`)
})

test('a plant drawn on another opens first, before anything of the other is here, and so does edition 2 of the old one', async () => {
  const heirs = [...whole.FAMILIES.values()].filter(f => f.was), files = new Map(); for (const f of heirs) if (!files.has(split.chunkOf[f.id])) files.set(split.chunkOf[f.id], f); assert.ok(heirs.length > 60)
  let n = 0; for (const f of files.values()) for (const genome of [{ family: f.id, seed: 3 }, { family: f.was, seed: 3, edition: 2 }]) { // each in a page of its own, as a visitor with a link has it
    const to = await mkdtemp(join(tmpdir(), 'split-first-')); try { await cp(dir, to, { recursive: true }); await same(genome, 0.12, await import(pathToFileURL(join(to, split.dir, 'core.js')))); n++ } finally { await rm(to, { recursive: true, force: true }) } }
  assert.ok(n >= 6, `${n}`)
})
