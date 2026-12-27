// Cuts fruit off the main thread. Post { id, fruit, cuts, detail } -> { id, d } (mesh data with d.piece) or { id, error }.
// fruit: fruitOf(genome), seedOf(genome), a larder genome, or { of: genome, want: 'fruit' | 'seed' } to have it worked out here.
// { id, plant: genome, detail } grows a plant instead.
import { grow } from './grow.js'
import { fruitOf, placeOf, seedFor } from './parts/harvest-link.js'
import { sliceFruit } from './parts/larder.js'
export const buffersOf = d => [...new Set(['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index'].map(k => d[k]?.buffer).filter(Boolean))]
/** The same job without a worker. */
export function cutJob({ fruit, cuts = [], detail = 0.4, plant }) {
  if (plant) return grow(plant, { detail }); const f = fruit.of ? { ...(fruit.want === 'seed' ? seedFor(fruit.of) : fruitOf(fruit.of)), ...(fruit.taken ? { taken: fruit.taken } : {}) } : fruit, d = sliceFruit(f, { cuts, detail }); d.fruit = f; if (f.kind && !cuts.length) d.place = placeOf(f, d); return d
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) onmessage = ({ data }) => { try { const d = cutJob(data); postMessage({ id: data.id, d }, buffersOf(d)) } catch (e) { postMessage({ id: data.id, error: String(e.stack ?? e) }) } }
