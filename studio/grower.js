// Grows plants off the main thread. options.cut merges the grown plant into a coarse copy that many points across, as fields do far away.
import { grow } from '../src/index.js'
import { simplify } from '../src/ladder.js'
onmessage = ({ data: { id, genome, options } }) => {
  try {
    const t = performance.now(); let d = grow(genome, options)
    if (options?.cut) d = Object.assign(simplify(d, options.cut), { skeleton: d.skeleton })
    postMessage({ id, d, ms: performance.now() - t }, [...new Set([d.position.buffer, d.normal.buffer, d.ink.buffer, d.glow.buffer, d.skin.buffer, d.bind.buffer, d.root.buffer, d.ride.buffer, d.rise.buffer, d.index.buffer])])
  } catch (e) { postMessage({ id, error: String(e.stack ?? e) }) }
}
