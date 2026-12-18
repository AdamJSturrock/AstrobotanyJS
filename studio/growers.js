// Plants grow in workers. The plant being edited has a worker to itself, so dials answer at once; the wall shares the others.
const make = () => { const w = new Worker(new URL('./grower.js', import.meta.url), { type: 'module' }); w.jobs = new Map(); w.onmessage = ({ data }) => { const j = w.jobs.get(data.id); w.jobs.delete(data.id); j && (data.error ? j.no(new Error(data.error)) : j.ok(data.d)); w.free?.() }; return w }
let id = 0
const send = (w, genome, options) => new Promise((ok, no) => { w.jobs.set(++id, { ok, no }); w.postMessage({ id, genome, options }) })
const own = make(), pool = Array.from({ length: Math.max(2, Math.min(4, (navigator.hardwareConcurrency ?? 4) >> 2)) }, make), queue = []
export const growNow = (genome, options) => send(own, genome, options)
const pump = () => { for (const w of pool) if (!w.jobs.size && queue.length) { const j = queue.shift(); send(w, j.genome, j.options).then(j.ok, j.no) } }
pool.forEach(w => w.free = pump)
export const growLater = (genome, options) => new Promise((ok, no) => { queue.push({ genome, options, ok, no }); pump() })
export const forget = () => { queue.length = 0 }
