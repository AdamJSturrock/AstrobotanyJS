// Grows a plant and works out the bones of its youth (young.js) off the main thread, for createGermination(...).userData.ready(data).
//   post { id, genome, options } -> { id, d } with d.young, or { id, error }
import { grow } from '../index.js'
import { youngOf } from './young.js'
onmessage = ({ data: { id, genome, options } }) => {
  try {
    const d = grow(genome, options); d.young = youngOf(d); const own = new Set(); for (const o of [d, d.young]) for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) own.add(v.buffer)
    postMessage({ id, d }, [...own])
  } catch (e) { postMessage({ id, error: String(e.message ?? e) }) }
}
