// The cook behind /kitchen/: the messages of src/kitchen/worker.js, but on the built site the code of a dish's plants is fetched when it is ordered.
import { cookWhenLoaded } from '../../studio/load.js'
onmessage = async ({ data: { id, menu, ask, detail } }) => {
  try { if (menu) return postMessage({ id, menu: await cookWhenLoaded({ menu }) }); const { d, buffers } = await cookWhenLoaded({ ask, detail }, recipe => postMessage({ id, recipe })); postMessage({ id, d }, buffers) } catch (e) { postMessage({ id, error: String(e?.message ?? e) }) }
}
