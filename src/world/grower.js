// The slow work of a world, as plain jobs, so it can be done away from the page (worker.js) or, where no worker starts, in place.
import '../families/index.js'
import { lighten } from '../core/budget.js'
import { grow } from '../grow.js'
import { bakeGround } from '../ground/bake.js'
import { bakeLitter, leavesOf } from '../leaf/litter.js'
import { shellScatter } from '../shells.js'
import { exportWorldKit } from './export.js'
import { createWorldPlan } from './plan.js'

/** Widest a picture of litter lies, metres. */
const LITTER = 2.8
/** { job: 'plant', genome, detail, near, middle, great } -> { near, middle, full }: triangles each; great 0 for none, grown at detail fine. 'ground' { recipe, size }, 'litter' { genome, size, soil }, 'shell' { genome, size }, 'kit' { plan, options } -> a promise of ZIP bytes. */
export function work(q) {
  if (q.job === 'plant') { const raw = grow(q.genome, { detail: q.detail }), near = raw.triangles > q.near ? lighten(raw, q.near) : raw; return { raw: raw === near ? null : { top: raw.max[1] > 0.02 ? raw.max[1] : raw.height }, near, middle: lighten(near, q.middle), full: q.great ? lighten(grow(q.genome, { detail: q.fine ?? 0.4 }), q.great) : null } }
  if (q.job === 'ground') return bakeGround(q.recipe, { size: q.size })
  if (q.job === 'litter') {
    // Some trees have leaves as wide as a room. Their litter is painted whole, eight leaves to a picture, and laid down small: broken up on the way, or one rim would cross the path like a wall.
    const big = Math.max(0, ...leavesOf(q.genome).map(l => l.size)); if (!big) return null; const wide = Math.min(48, Math.max(0.4, big * 8)), m = bakeLitter(q.genome, { size: q.size, metres: wide, depth: 0.9, age: 0.4, soil: q.soil }); if (m && wide > LITTER) { m.relief = Math.min(0.14, m.relief * LITTER / wide); m.metres = LITTER } return m
  }
  if (q.job === 'shell') return shellScatter(q.genome, { size: q.size })
  if (q.job === 'kit') return exportWorldKit(createWorldPlan(q.plan), q.options)
  throw new Error(`No job "${q.job}"`)
}
/** Every buffer in an answer once, to hand over instead of copying. */
export function buffersIn(o, out = new Set(), deep = 0) { if (o && typeof o === 'object') { if (ArrayBuffer.isView(o)) out.add(o.buffer); else if (deep < 3) for (const v of Object.values(o)) buffersIn(v, out, deep + 1) } return out }

/** A few workers with a queue. ask(job) -> Promise. Without workers, or when one fails to start, the page does the work itself, one job at a time. */
export function crew(url, n = 2) {
  const hands = [], queue = []; let ids = 0, plain = !url || typeof Worker !== 'function', busy = false
  const here = async () => { if (busy) return; busy = true; while (queue.length) { const t = queue.shift(); await new Promise(r => setTimeout(r, 12)); try { t.yes(await work(t.job)) } catch (e) { t.no(e) } } busy = false }
  const fail = h => { plain = true; h.w.terminate(); hands.splice(hands.indexOf(h), 1); if (h.task) queue.unshift(h.task); if (!hands.length) here() }
  const next = h => { h.task = queue.shift() ?? null; if (h.task) h.w.postMessage({ id: h.task.id, ...h.task.job }) }
  if (!plain) for (let i = 0; i < n; i++) try {
    const h = { w: new Worker(url, { type: 'module' }), task: null }; hands.push(h)
    h.w.onmessage = ({ data }) => { const t = h.task; if (!t || data.id !== t.id) return; if (data.error) t.no(new Error(data.error)); else t.yes(data.out); next(h) }; h.w.onerror = () => fail(h)
  } catch { plain = true }
  return {
    ask(job) { return new Promise((yes, no) => { queue.push({ id: ++ids, job, yes, no }); if (plain && !hands.length) here(); else { const free = hands.find(h => !h.task); if (free) next(free) } }) },
    get away() { return hands.length > 0 }, dispose() { queue.length = 0; for (const h of hands) h.w.terminate(); hands.length = 0; plain = true },
  }
}
