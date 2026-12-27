// Cuts fruit off the main thread. Post { id, fruit, cuts, detail } -> { id, d } (mesh data with d.piece) or { id, error }.
// fruit: fruitOf(genome), seedOf(genome), a larder genome, or { of: genome, want: 'fruit' | 'seed' } to have it worked out here.
// { id, plant: genome, detail } grows a plant instead.
import { cutJob } from './parts/harvest-call.js'
export const buffersOf = d => [...new Set(['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index'].map(k => d[k]?.buffer).filter(Boolean))]
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) onmessage = ({ data }) => { try { const d = cutJob(data); postMessage({ id: data.id, d }, buffersOf(d)) } catch (e) { postMessage({ id: data.id, error: String(e.stack ?? e) }) } }
