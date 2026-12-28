// Grows a gorge off the main thread, so the page never stops answering. On the built site the code of each large plant is fetched when this place wants it (studio/load.js).
// It has a helper, the same file again: while this one carves the stone, the helper grows plants from the end of the list, until they meet.
import { gorgeInSteps, plantsFor, transfers } from '../../src/gorge/scene.js'
import { growWhenLoaded, prepare } from '../../studio/load.js'
const keyOf = want => JSON.stringify([want.genome.family, want.genome.seed, want.options]), waiting = new Map(), taken = new Set(); let helper = null, round = 0
/** The helper's work: one plant after another, unless the other has begun on it. */
async function help(wants, id) { round = id; taken.clear(); for (const w of wants.reverse()) { await new Promise(r => setTimeout(r)); const key = keyOf(w); if (round !== id) return; if (taken.has(key)) continue; postMessage({ begun: key, id }); let d = null, bad = false; try { d = (await growWhenLoaded(w.genome, w.options)).d } catch { bad = true } postMessage({ key, d, bad, id }) } }
function ask(options, id) {
  waiting.clear(); try { if (!helper) { helper = new Worker(self.location.href, { type: 'module' }); helper.onerror = () => { helper = null; for (const w of waiting.values()) w.done?.({ bad: true }) } } } catch { return }
  helper.onmessage = ({ data }) => { if (data.id !== id) return; if (data.begun) { const w = {}; w.promise = new Promise(ok => { w.done = ok }); waiting.set(data.begun, w) } else waiting.get(data.key)?.done(data) }; helper.postMessage({ help: options, id })
}
onmessage = async ({ data: { id, options, help: other, begun } }) => {
  if (begun) return void taken.add(begun); if (other) return help(plantsFor(other), id)
  try {
    prepare(plantsFor(options).map(w => w.genome)); ask(options, id); // The place comes in parts: first what one can stand in, a copy, for its stone is still being planted; then large plants, handed over as they are; then their light.
    const steps = gorgeInSteps(options, step => postMessage({ id, step }), part => postMessage({ id, part }, part.first ? [] : transfers(part))); let r = steps.next()
    while (!r.done) {
      await new Promise(r => setTimeout(r)); const key = keyOf(r.value), w = waiting.get(key); let d = null, got = w && await w.promise; if (got && !got.bad) d = got.d
      else { helper?.postMessage({ begun: key }); try { d = (await growWhenLoaded(r.value.genome, r.value.options)).d } catch (e) { if (e?.load) throw e; console.warn(e) } } r = steps.next(d)
    } postMessage({ id, done: true })
  } catch (e) { postMessage({ id, error: String(e?.stack ?? e) }) }
}
