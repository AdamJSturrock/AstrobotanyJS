// The door to the cutting engine: functions only, so that the Studio's built site can leave everything behind it out of the first
// download and fetch it when someone wants a fruit (ON_CALL in tools/split.mjs). Nothing else in src/ may import harvest-link.js early.
import { HOOKS } from '../genome.js'
import { grow } from '../grow.js'
import { forgetFruit as forget, fruitOf, placeOf, seedFor } from './harvest-link.js'
import { sliceFruit } from './larder.js'
import { growItem } from '../pantry/grow.js'

/** One job of src/slice-worker.js, here and now: { fruit, cuts, detail }, { item (of src/pantry), cuts, detail } or { plant, detail } -> mesh data. */
export function cutJob({ fruit, cuts = [], detail = 0.4, plant, item }) {
  if (item) return growItem(item, { cuts, detail })
  if (plant) return grow(plant, { detail }); const f = fruit.of ? { ...(fruit.want === 'seed' ? seedFor(fruit.of) : fruitOf(fruit.of)), ...(fruit.taken ? { taken: fruit.taken } : {}) } : fruit, d = sliceFruit(f, { cuts, detail }); d.fruit = f; if (f.kind && !cuts.length) d.place = placeOf(f, d); return d
}
/** Hang a plant's fruit on it (genome.bearing). */
export function bear(ctx, m) { return HOOKS.bear(ctx, m) }
/** Forget every plant and fruit kept. */
export function forgetFruit() { return forget() }
