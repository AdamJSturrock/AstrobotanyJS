// Plants grow in workers. The plant being edited has one ready from the start, so dials answer at once; a second starts when it is
// first useful (drafts, the next plant in line), and the wall and field share a few more, started one by one as work queues up.
// A worker whose own script does not arrive never answers, so it is started again with the work it had, twice, and then says so.
import { tell } from './load.js'
const failed = (text, load) => Object.assign(new Error(text), { load })
const make = () => {
  const w = { jobs: new Map(), tries: 0, thread: null, free: null }
  const start = () => {
    const t = w.thread = new Worker(new URL('./grower.js', import.meta.url), { type: 'module' })
    t.onmessage = ({ data }) => { w.tries = 0; const j = w.jobs.get(data.id); w.jobs.delete(data.id); if (j) { if (data.error) j.no(failed(data.error, data.load)); else { tell(data.about); data.d.ms = data.ms; j.ok(data.d) } } w.free?.() }
    t.onerror = e => {
      e.preventDefault?.(); if (w.thread !== t) return; t.terminate(); w.thread = null
      if (w.jobs.size && w.tries++ < 2) return void setTimeout(() => { if (!w.thread) start() }, 700 * w.tries)
      w.tries = 0; const jobs = [...w.jobs.values()]; w.jobs.clear(); for (const j of jobs) j.no(failed('Plants cannot grow just now. Check the connection and try again.', true)); w.free?.()
    }
    for (const j of w.jobs.values()) t.postMessage(j.job)
  }
  w.send = job => new Promise((ok, no) => { w.jobs.set(job.id, { ok, no, job }); if (w.thread) w.thread.postMessage(job); else if (!w.tries) start() })
  start(); return w
}
let id = 0, side = null
const send = (w, genome, options) => w.send({ id: ++id, genome, options })
const own = make(), pool = [], most = Math.max(2, Math.min(4, (navigator.hardwareConcurrency ?? 4) >> 2)), queue = []
export const growNow = (genome, options) => send(own, genome, options)
/** On the second worker, starting it if need be. */
export const growAside = (genome, options) => send(side ??= make(), genome, options)
/** A fruit or seed, whole or in pieces (src/slice-worker.js says what a job is). */
export const cutSoon = job => growSoon(null, { job })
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
