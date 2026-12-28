// The growing half of the built site: the core every plant uses, and the code of the other families fetched when first needed.
// Only tools/split.mjs builds this file: it writes ./table.js (what each family is, and which file holds its code) next to it and
// swaps src/families/index.js for one that fills FAMILIES from that table. In the source tree studio/load.js does this job.
//
// Which files a plant needs is guessed from its genome, but nothing depends on the guess: whatever is not here yet is a stand-in
// (load-miss.js), so a plant that touches one is thrown away, the file is fetched, and it grows again from the start.
import '../src/families/index.js'
import '../src/engines/index.js' // hybrids, body plans and names
import { TABLE } from 'split:table'
import { FAMILIES } from '../src/families/registry.js'
import { FORMS } from '../src/core/skeleton.js'
import { resolve } from '../src/genome.js'
import { grow } from '../src/grow.js'
import { wrapStems } from '../src/parts/angular.js'
import { COVERS } from '../src/parts/covers.js'
import { GROWTHS } from '../src/parts/growths.js'
import { ORGANS } from '../src/parts/organs.js'
import { ROOTS } from '../src/parts/roots.js'
import { STEMS } from '../src/parts/stems.js'
import { called, lack, missing } from './load-miss.js'
import { HOOKS } from '../src/genome.js'
import { wearLeaves } from '../src/leaf/call.js'
import { bear, cutJob, forgetFruit } from '../src/parts/harvest-call.js'
import { dishJob, forgetDish, loose, plantsIn } from '../src/kitchen/cook.js'
export { simplify } from '../src/ladder.js'

HOOKS.leaf ??= wearLeaves // the leaf library is fetched when a plant first wears a leaf from it
HOOKS.bear ??= bear // the cutting engine is fetched when a plant first bears, or a fruit is wanted; it then sets its own
const PARTS = { FORMS, STEMS, COVERS, GROWTHS, ROOTS, ORGANS }, SLOT = { form: 'FORMS', stem: 'STEMS', cover: 'COVERS', growth: 'GROWTHS', roots: 'ROOTS', tip: 'ORGANS' }
for (const k in TABLE.parts) for (const name in TABLE.parts[k]) { const at = TABLE.parts[k][name]; PARTS[k][name] = () => lack(at) }
const cutter = TABLE.called['src/parts/harvest-call.js']
const home = new Map(TABLE.families.map(([f, at]) => [f.id, at])), again = new Map(TABLE.remade.map(([id, , at]) => [id, at]))

/** [family, its description, what it answers to], for the page, which has not got them all yet. */
export function aboutOf(genome) { const id = genome?.family, own = k => id && Object.getOwnPropertyDescriptor(FAMILIES.get(id) ?? {}, k)?.value, text = own('about'); return text ? [id, text, own('echo') ?? ''] : null }
/** Every description at once, for a look through the whole pantry: without this each family read would fetch its code. */
let words = null
const allWords = () => words ??= fetched('words.js').then(() => import('split:words')).then(({ ABOUT }) => { for (const [id, ...said] of ABOUT) { const f = FAMILIES.get(id); if (f) ['about', 'echo'].forEach((k, i) => { if (said[i] !== undefined && !('value' in (Object.getOwnPropertyDescriptor(f, k) ?? {}))) Object.defineProperty(f, k, { value: said[i], enumerable: true, configurable: true, writable: true }) }) } }).catch(e => { words = null; throw e })

const wait = ms => new Promise(ok => setTimeout(ok, ms))
const failed = gone => Object.assign(new Error(gone ? 'The Studio has changed since this page was opened. Reload the page to go on.' : 'This plant did not load. Check the connection and try again.'), { load: true })
/** One file into the browser's cache, with a few tries: a phone drops a request now and then, and so does GitHub Pages. */
const got = new Map()
const fetched = file => { if (!got.has(file)) { const p = get(file); got.set(file, p); p.catch(() => got.delete(file)) } return got.get(file) }
async function get(file) {
  let gone = false
  for (const pause of [400, 1200, 3000, 0]) {
    try { const r = await fetch(new URL(file, import.meta.url), { signal: AbortSignal.timeout(30000), cache: gone ? 'reload' : 'default' }); if (r.ok) { await r.arrayBuffer(); return } gone = r.status === 404 } catch { gone = false }
    if (pause) await wait(pause)
  }
  throw failed(gone)
}
const here = new Set(), coming = new Map()
/** The code of chunk `at`, here and registered. A failure is forgotten, so asking again tries again. */
const load = at => { if (!coming.has(at)) { const p = bring(TABLE.chunks[at]).then(file => { called.set(at, file); here.add(at) }); coming.set(at, p); p.catch(() => coming.delete(at)) } return coming.get(at) }
async function bring(files) {
  // Fetched first, all at once: import() alone asks for a file's own imports only after it has come, and never retries.
  await Promise.all(files.map(fetched))
  const url = new URL(files[0], import.meta.url).href
  let file; try { file = await import(url) } catch (e) { await wait(300); try { file = await import(url + '?again') } catch { console.error(e); throw failed(false) } }
  wrapStems(); return file
}

/** The chunks a genome is likely to need: its family, both parents of a hybrid, every part it names, and its fruit. */
function likely(partial) {
  const g = resolve(partial), at = new Set([(g.edition === 2 ? again : home).get(g.family)])
  for (const k in SLOT) at.add(TABLE.parts[SLOT[k]]?.[g[k]])
  const walk = x => { if (typeof x === 'string') { at.add(home.get(x)); for (const k in SLOT) at.add(TABLE.parts[SLOT[k]]?.[x]) } else if (x && typeof x === 'object') Object.values(x).forEach(walk) }
  walk(g.hybrid); walk(g.grammar)
  if (g.genes.fruit > 0 || (g.genes.stage > 0.5 && g.genes.stage < 0.72)) at.add(TABLE.bodies[Math.max(1, Math.round(g.genes.fruitKind)) - 1])
  return [...at].filter(i => i >= 0 && !here.has(i))
}
/** grow(), or an error that lists what was missing. */
function attempt(genome, options) {
  missing.clear(); let d, wrong
  try { d = grow(genome, options) } catch (e) { wrong = e }
  if (missing.size) { const need = [...missing]; missing.clear(); if (need.some(i => here.has(i))) throw new Error(`Split build: ${need.map(i => TABLE.chunks[i][0])} came without a part it should hold`); throw Object.assign(new Error('Parts still to be fetched'), { missing: need }) }
  if (wrong) throw wrong; return d
}
/** Fetches what a genome is likely to need. Even working that out can touch what is not here: a hybrid is drawn from what its parents are said to look like. */
const ready = genome => growing(() => Promise.all(likely(genome).map(load)))
/** The code of these genomes, asked for all at once before they are needed. What fails is asked for again when its plant grows. */
export const prepare = genomes => Promise.all(genomes.map(g => ready(g).catch(() => {})))
export async function growWhenLoaded(genome, options) { await ready(genome); return growing(() => { const t = performance.now(), d = attempt(genome, options); return { d, ms: performance.now() - t } }) }
/** A cut fruit, once the code of its plant is here (see load.js). */
export async function cutWhenLoaded(job) {
  await load(cutter); if (job.items) await allWords()
 
  const g = job.items ? null : job.item ? job.item.plant ?? { family: job.item.family, seed: job.item.seed } : job.plant ?? job.fruit.of ?? job.fruit.plant ?? job.fruit; if (g) await ready(g)
  return growing(() => { missing.clear(); const t = performance.now(); let d, wrong; try { d = cutJob(job) } catch (e) { wrong = e } if (missing.size || wrong?.missing) { const need = [...new Set([...missing, ...(wrong?.missing ?? [])])]; missing.clear(); if (!need.includes(cutter)) forgetFruit(); throw Object.assign(new Error('Parts still to be fetched'), { missing: need }) } if (wrong) throw wrong; return { d, ms: performance.now() - t } })
}
/** The words of the kitchen (see load.js): its own code, and what every plant is said to be, but no plant's code. */
export async function orderWhenLoaded(job) { await Promise.all([load(TABLE.called['src/kitchen/cook.js']), allWords()]); return dishJob(job) }
/** A dish, once the kitchen and the plants in it are here (see load.js). Each item is grown small first: what its plant lacks is found there and not halfway through the cooking. */
export async function cookWhenLoaded({ menu, ask, detail }, told) {
  await Promise.all([...[TABLE.called['src/kitchen/cook.js'], cutter].map(load), menu || allWords()]); if (menu) return dishJob({ menu }) // choosing what goes in reads what many plants are said to be
  const recipe = dishJob({ order: ask }), whole = job => { missing.clear(); let d, wrong; try { d = dishJob(job) } catch (e) { wrong = e } if (missing.size || wrong?.missing) { const need = [...new Set([...missing, ...(wrong?.missing ?? [])])]; missing.clear(); forgetFruit(); forgetDish(); throw Object.assign(new Error('Parts still to be fetched'), { missing: need }) } if (wrong) throw wrong; return d }
  told?.(recipe); const plants = plantsIn(recipe); await Promise.all(plants.flatMap(([, g]) => likely(g)).map(load)); for (const [item] of plants) await growing(() => whole({ taste: item }))
  const d = await growing(() => whole({ cook: recipe, detail })); return { d, buffers: loose(d) }
}
export async function growing(run) { for (;;) { try { return await run() } catch (e) { if (!e?.missing) throw e; await Promise.all(e.missing.map(load)) } } }
export { attempt as grow }
