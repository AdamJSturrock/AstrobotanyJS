// Grows plants off the main thread. options.cut merges the grown plant into a coarse copy that many points across, as fields do far away.
// In the built site the code for a family is fetched when a plant first needs it (studio/load.js), so an answer may wait on the network.
import { aboutOf, cutWhenLoaded, growWhenLoaded, orderWhenLoaded, simplify } from './load.js'
onmessage = async ({ data: { id, genome, options } }) => {
  try {
    if (options?.job?.dish) return postMessage({ id, d: await orderWhenLoaded(options.job.dish) }) // a recipe, or what a thing can be cooked into: words
    let { d, ms } = await (options?.job ? cutWhenLoaded(options.job) : growWhenLoaded(genome, options)); // options.job: a fruit to cut, not a plant to grow
    const t = performance.now()
    if (options?.cut) d = Object.assign(simplify(d, options.cut), { skeleton: d.skeleton })
    postMessage({ id, d, ms: ms + performance.now() - t, about: aboutOf(d.genome ?? options?.job?.item?.plant ?? options?.job?.item ?? genome) }, [...new Set([d.position.buffer, d.normal.buffer, d.ink.buffer, d.glow.buffer, d.skin.buffer, d.bind.buffer, d.root.buffer, d.ride.buffer, d.rise.buffer, d.index.buffer])])
  } catch (e) { postMessage({ id, error: e.load ? e.message : String(e.stack ?? e), load: !!e.load }) } // load: the network failed, not the plant
}
