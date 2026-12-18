// Grows plants off the main thread.
import { grow } from '../src/index.js'
onmessage = ({ data: { id, genome, options } }) => { try { const d = grow(genome, options); postMessage({ id, d }, [...new Set([d.position.buffer, d.normal.buffer, d.ink.buffer, d.glow.buffer, d.skin.buffer, d.bind.buffer, d.root.buffer, d.ride.buffer, d.rise.buffer, d.index.buffer])]) } catch (e) { postMessage({ id, error: String(e.stack ?? e) }) } }
