// Plants grow in workers. The plant being edited has one ready from the start, so dials answer at once; a second starts when it is
// first useful (drafts, the next plant in line), and the wall and field share a few more, started one by one as work queues up.
const make = () => { const w = new Worker(new URL('./grower.js', import.meta.url), { type: 'module' }); w.jobs = new Map(); w.onmessage = ({ data }) => { const j = w.jobs.get(data.id); w.jobs.delete(data.id); if (j) { if (data.error) j.no(new Error(data.error)); else { data.d.ms = data.ms; j.ok(data.d) } } w.free?.() }; return w }
let id = 0, side = null
const send = (w, genome, options) => new Promise((ok, no) => { w.jobs.set(++id, { ok, no }); w.postMessage({ id, genome, options }) })
const own = make(), pool = [], most = Math.max(2, Math.min(4, (navigator.hardwareConcurrency ?? 4) >> 2)), queue = []
export const growNow = (genome, options) => send(own, genome, options)
/** On the second worker, starting it if need be. */
export const growAside = (genome, options) => send(side ??= make(), genome, options)
/** On whichever of the two is free, the first when neither is. */
export const growSoon = (genome, options) => own.jobs.size && side && !side.jobs.size ? growAside(genome, options) : growNow(genome, options)
/** Whether the second worker has started, and whether it has nothing to do. */
export const aside = { get ready() { return !!side }, get idle() { return !side?.jobs.size } }
const pump = () => {
  while (queue.length) {
    let w = pool.find(w => !w.jobs.size); if (!w && pool.length < most) { w = make(); w.free = pump; pool.push(w) } if (!w) return
    const j = queue.shift(); send(w, j.genome, j.options).then(j.ok, j.no)
  }
}
export const growLater = (genome, options) => new Promise((ok, no) => { queue.push({ genome, options, ok, no }); pump() })
export const forget = () => { queue.length = 0 }
