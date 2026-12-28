// Grows a gorge off the main thread, so the page never stops answering.
import { growGorge, transfers } from '../../src/gorge/index.js'
onmessage = ({ data }) => { try { const g = growGorge(data.options, step => postMessage({ id: data.id, step })); postMessage({ id: data.id, g }, transfers(g)) } catch (e) { postMessage({ id: data.id, error: String(e?.stack ?? e) }) } }
