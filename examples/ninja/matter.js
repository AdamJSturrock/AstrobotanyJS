// How a guest comes apart under a fast blade: the slow knife's way of answering for that very thing (src/knife/foods.js), in the game's units and at
// the game's pace. Numbers only; main.js throws them about, stage.js paints the fresh face.
import { thingFor } from '../../src/knife/foods.js'
const { min, max, round } = Math, U = 1.8 /* the knife's things are 1.1 across, the game's 2 */, lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
const SHAPES = { bead: 0, flake: 5, shard: 6, grain: 7 }
/**
 * What the matter of an item does when it is cut in the air:
 *   way      the record itself, for the sound (src/knife/sound.js)          face { a: [wet, grain, pores, fibre], b: [rings, sparkle, sheen, glow] }, for the painter
 *   crumbs   { n, size, kind of sprite, colours, wild, lit } or null        strings { n, long, w, colour, hold: how hard they pull back } or null
 *   juice    how much of the liquid flies, 0..1.5       drip: how much runs out of the halves afterwards, hot: it glows
 *   bite     how long the blade is held, s              wobble, flop: how much a half shivers and bends       breaks: into how many it snaps       light: its weight in the air
 */
export function matterFor(item) {
  const way = thingFor(item), C = way.colours.map(lin), { answer: a, crumbs: c, strings: s, flow: f, close: k, sound } = way, no = v => v ?? 0
  return { way, face: { a: [no(k.wet), no(k.grain), no(k.pores), no(k.fibre)], b: [no(k.rings), no(k.sparkle), no(k.sheen), no(k.glow)] },
    crumbs: c && { n: round(min(46, 10 + c.many * 0.24)), size: max(0.036, c.size * U * (c.many > 200 ? 2.2 : 1.9)), kind: SHAPES[c.shape], colours: c.of.map(i => C[i]), wild: 0.6 + c.wild, lit: !!c.lit },
    strings: s && { n: round(min(11, 3 + s.many * 0.26)), long: s.long * U * 0.95, w: max(0.012, s.thick * U * 0.8), colour: C[s.of ?? 0], hold: no(a.drag) > 0.7 ? 1.3 * s.long * a.drag : 0 },
    juice: f ? 0.5 + 0.8 * f.much : 0.1 + 0.55 * sound.wet, drip: f ? f.much * (1 - 0.5 * f.slow) : 0, hot: !!f?.hot, bite: min(0.095, 0.05 + 0.14 * no(a.dent)), wobble: min(1, no(a.spring)), flop: way.ends === 'flop' ? 1 - no(way.stiff ?? 0.5) : 0, breaks: way.breaks ?? 0, light: way.ends === 'drift' ? 0.42 : 1 }
}
