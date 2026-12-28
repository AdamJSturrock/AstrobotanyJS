// The guests of a run: anything any plant bears, out of the pantry (src/pantry), new every run and the same all day for "Today's crop". Runs in
// pantry-worker.js, because that one knows every family; the page only gets these small lists.
import { FOODS } from '../../src/knife/foods.js'
import { tasteLine } from '../../src/pantry/words.js'

const DOES = { prism: 'rainbow', geode: 'geode', embryo: 'slow', planets: 'planets', worlds: 'planets', roe: 'eggs', maw: 'bite', core: 'molten', storm: 'storm', galaxy: 'pull', comb: 'honey', heart: 'heart', helix: 'twin', nested: 'nest', peas: 'eggs', locules: 'eggs' }
/** What its inside does to you, said once. */
const HINTS = { rainbow: 'Straight across for the full rainbow.', geode: 'Hard as a rock. Two cuts.', slow: 'Somebody is asleep in it. The clock slows down.', planets: 'Worlds in there. Let them all out.', eggs: 'What falls out can be caught. Swipe it as well.', bite: 'It bites! Follow its spine, stem to tail.', molten: 'Too hot for a slow blade. Swipe it fast.', storm: 'It takes the neighbours with it.', pull: 'Something in it pulls. Watch who drops by.', honey: 'Your chain cannot break while the honey lasts.', heart: 'Cut it as it swells. A heart for a hanky.', twin: 'Two cuts for one swipe.', nest: 'Something moved in there. Keep cutting.' }
const WET = { goop: 'slime', tar: 'ink' }
const FOOD = Object.values(FOODS).map(f => f.of.split('/')[0])
/** What to ask the pantry for: a few more than needed, since some will be of one family. Every fourth is one of the foods that the slow knife knows by name: they come apart best. */
export const wishes = (seed, n = 18) => Array.from({ length: n + 8 }, (_, i) => i % 4 === 1 ? { seed: `crop/${seed}/${i}`, organ: 'fruit', family: FOOD } : ({ seed: `crop/${seed}/${i}`, organ: ['fruit', 'seed', 'sap'], kind: ['fruit', 'vegetable', 'root', 'nut', 'egg', 'grain', 'mushroom', 'spice', 'seed', 'crystal', 'meat', 'herb', 'sap'] }))
/** n guests for a run, from the items those wishes brought. { id, name, does, wet, size, hint, note, guest: true, item } */
export function cropOf(items, n = 18) {
  const out = [], seen = new Set(); let wild = 0
  for (const item of items) { if (out.length >= n) break
    if (!item || seen.has(item.family)) continue; seen.add(item.family)
    let does = item.organ === 'fruit' ? DOES[item.inside] ?? (item.texture === 'molten' ? 'molten' : 'none') : 'none'; if (['bite', 'molten', 'geode'].includes(does) && ++wild > 3) does = 'none' // a run should not be all awkward ones
    out.push({ id: item.id, name: item.name.replace(/^./, c => c.toUpperCase()), does, wet: WET[item.bleeds] ?? item.bleeds ?? 'juice', size: { seed: 0.8, sap: 0.78, egg: 0.9, nut: 0.86 }[item.kind] ?? 0.98, hint: HINTS[does] ?? tasteLine(item), note: item.cutting, guest: true, item })
  }
  return out
}
