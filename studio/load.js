// Growing, as the Studio asks for it. Served file by file every family is already here, so there is nothing to wait for.
// The built site (tools/split.mjs) puts load-split.js in this file's place in the worker, where a family's code is fetched the
// first time a plant needs it, and load-page.js on the page, which has no plant code of its own.
import { grow, loadLeaves } from '../src/index.js'
import { cutJob } from '../src/parts/harvest-call.js'
export { simplify } from '../src/ladder.js'

/** { d: what grow() returns, ms: how long that took }, once the code this plant needs is here. The wait for it is not counted. */
export const growWhenLoaded = async (genome, options) => { if (genome.leaf) await loadLeaves(); const t = performance.now(), d = grow(genome, options); return { d, ms: performance.now() - t } }
/** A fruit, vegetable or seed of a plant, or a piece of one: src/slice-worker.js says what a job is. */
export const cutWhenLoaded = async job => { const t = performance.now(), d = cutJob(job); return { d, ms: performance.now() - t } }
/** A dish (src/kitchen/cook.js): { menu } -> every form, or { ask, detail } -> { d, buffers }; told(recipe) hears first what it will be. */
export const cookWhenLoaded = async ({ menu, ask, detail }, told) => { const { dishJob, loose } = await import('../src/kitchen/cook.js'); if (menu) return dishJob({ menu }); const recipe = dishJob({ order: ask }); told?.(recipe); const d = dishJob({ cook: recipe, detail }); return { d, buffers: loose(d) } }
/** The code of these genomes, asked for before they are needed. */
export const prepare = async () => {}
/** Runs a job that calls grow() itself, such as an export with several levels of detail. */
export const growing = async run => { await loadLeaves(); return run() }
/** On the built site descriptions come after the first plant (load-page.js, load-split.js). Here they are all present. */
export const words = async () => {}, tell = () => {}, aboutOf = () => null
/** The words of the kitchen, nothing cooked: { menu }, { order: ask } or { into: item id } of src/kitchen/cook.js. */
export const orderWhenLoaded = async job => (await import('../src/kitchen/cook.js')).dishJob(job)
