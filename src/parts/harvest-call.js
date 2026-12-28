// The door to the cutting engine: functions only, so that the Studio's built site can leave everything behind it out of the first
// download and fetch it when someone wants a fruit (ON_CALL in tools/split.mjs). Nothing else in src/ may import harvest-link.js early.
import { lighten } from '../core/budget.js'
import { HOOKS } from '../genome.js'
import { grow } from '../grow.js'
import { forgetFruit as forget, fruitOf, placeOf, seedFor } from './harvest-link.js'
import { sliceFruit } from './larder.js'
import { bodyOf, growItem } from '../pantry/grow.js'
import { randomItem } from '../pantry/index.js'
import { dwellerOf, volumeOf } from './larder-volume.js'

/** Fewer triangles for a cut thing. What nobody sees goes first, and that is judged from above, so a piece whose fresh face looks down is turned over for it. */
function simpler(d, most, cuts) { const down = cuts[0]?.[1] > 0.5, over = q => { for (const [k, n] of [['position', 3], ['normal', 3], ['root', 4]]) { const v = q[k]; for (let i = 0; i < v.length; i += n) { v[i + 1] = -v[i + 1]; v[i + 2] = -v[i + 2] } } for (const c of [1, 2]) [q.min[c], q.max[c]] = [-q.max[c], -q.min[c]]; return q }; if (!down) return lighten(d, most); d.min = [...d.min]; d.max = [...d.max]; const l = lighten(over(d), most); return over(l) }
/** One job of src/slice-worker.js, here and now: { fruit, cuts, detail }, { item (of src/pantry), cuts, detail, most: triangles it may have } or { plant, detail } -> mesh data;
 *  { item, volume: size } -> its inside as a block of colour, { item, dweller: name, n, detail } -> a thing that lives in it, { items: [filters] } -> randomItem() of each. */
export function cutJob({ fruit, cuts = [], detail = 0.4, plant, item, items, volume, dweller, n = 0, most = Infinity }) {
  if (items) return items.map(q => randomItem(q)); if (item && volume) return volumeOf(bodyOf(item), { size: volume }); if (item && dweller) return dwellerOf(bodyOf(item), dweller, { n, detail }); if (item) { const d = growItem(item, { cuts, detail }); return d.triangles > most * 1.08 ? simpler(d, most, cuts) : d }
  if (plant) return grow(plant, { detail }); const f = fruit.of ? { ...(fruit.want === 'seed' ? seedFor(fruit.of) : fruitOf(fruit.of)), ...(fruit.taken ? { taken: fruit.taken } : {}) } : fruit, d = sliceFruit(f, { cuts, detail }); d.fruit = f; if (f.kind && !cuts.length) d.place = placeOf(f, d); return d
}
/** Hang a plant's fruit on it (genome.bearing). */
export function bear(ctx, m) { return HOOKS.bear(ctx, m) }
/** Forget every plant and fruit kept. */
export function forgetFruit() { return forget() }
