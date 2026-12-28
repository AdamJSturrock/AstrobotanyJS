// Which leaf suits a species: by where it lives, what it is made of, how it behaves and what its family is called.
// leafOf(genome) -> { id, spec, why }   the same answer for the same plant, and different species of one family get different leaves.
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { LEAVES } from './library.js'

// How likely each group of leaves is in each habitat. Habitats this table does not know take the first row.
const HOME = {
  '': { earth: 3, sky: 1, magic: 1 }, canopy: { earth: 5, sky: 1.5, magic: 1 }, thicket: { earth: 4, magic: 1.5, flesh: 0.7 }, meadow: { earth: 5, sky: 1.5 }, bloom: { earth: 2, magic: 3, sky: 1, flesh: 1 }, dryland: { desert: 6, crystal: 1 }, reef: { water: 6, flesh: 1 }, mire: { water: 3, flesh: 2, earth: 1.5 }, sky: { sky: 6, magic: 1 }, adrift: { sky: 2, machine: 2, magic: 2, crystal: 1 }, rot: { flesh: 5, magic: 1.5, earth: 0.7 }, between: { magic: 3, machine: 3, crystal: 2 }, stone: { crystal: 6, desert: 1 }, magic: { magic: 7, crystal: 1 }, larder: { earth: 4, desert: 1, flesh: 1 },
}
// Words in a family's name, nouns or story that point at a kind of leaf.
const WORDS = [[/crystal|glass|gem|prism|quartz|ice|frost|snow/i, l => l.group === 'crystal', 3], [/machine|wire|circuit|metal|gear|antenna|mast|clock/i, l => l.group === 'machine', 3], [/flesh|heart|tongue|eye|bone|vein|skin|maw|jaw|lung/i, l => l.group === 'flesh', 3], [/palm|fern|frond|feather|plume/i, l => /fern|feather|comb|fishtail/.test(l.outline) || !!l.compound, 3], [/grass|reed|blade|rush|sedge/i, l => /linear|grass|willow|tongue|sickle/.test(l.outline), 5], [/vine|ivy|climb/i, l => /heart|vine|arrow|maple|spear/.test(l.outline), 3],
  [/succulent|cactus|aloe|agave/i, l => (l.thick ?? 0) > 0.5, 4], [/oak|maple|beech|birch|elm|ash|lime|tree/i, l => l.group === 'earth', 1.6], [/kelp|weed|coral|anemone|sea/i, l => l.group === 'water', 2.5], [/moth|wing|bird|butterfly/i, l => /moth|bat|wing/.test(l.outline), 4], [/star/i, l => /star|sun|wheel|snow/.test(l.outline), 3], [/moon|spell|witch|rune|magic|lantern/i, l => l.group === 'magic', 3], [/thorn|spine|bramble/i, l => l.surface === 'prickly' || /spiny|barb/.test(l.margin?.kind), 3], [/ember|fire|lava|flame/i, l => /ember|flame|cinder|phoenix/.test(l.id), 9]]

export function leafOf(genome, { seed = genome.seed } = {}) {
  const f = FAMILIES.get(genome.family) ?? {}, g = genome.genes ?? {}, home = HOME[f.habitat] ?? HOME[''], text = [genome.family, f.name, f.echo, ...(f.nouns ?? []), f.about].join(' '), rng = new Rng(`leaf:${rootOf(genome.family)}:${seed}`), hits = WORDS.filter(([w]) => w.test(text)), cold = (genome.world?.finish?.frost ?? 0) + (g.frost ?? 0), hot = (g.molten ?? 0) + (genome.world?.finish?.ember ?? 0), why = [`${f.habitat ?? 'wild'} plant`]
  let best = null
  for (const l of Object.values(LEAVES)) {
    let w = (home[l.group] ?? 0.12) * (f.water ? (l.group === 'water' ? 3 : 0.4) : 1)
    for (const [, fits, k] of hits) if (fits(l)) w *= k
    if (cold > 0.2 && l.group === 'crystal') w *= 1 + cold * 6; if (hot > 0.2 && /ember|cinder|basalt|flame|phoenix/.test(l.id)) w *= 1 + hot * 20
    if ((g.glowing ?? 0) > 0.4 && (l.effect?.veins ?? 0) > 0.4) w *= 1.6; if ((g.shy ?? 0) > 0.6 && l.compound) w *= 1.5; if ((g.sheen ?? 0) > 0.3 && /metallic|silk|scaly/.test(l.surface)) w *= 2
    const x = w > 0 ? -Math.log(1 - rng.next()) / w : (rng.next(), Infinity); if (!best || x < best.x) best = { x, l } // the smallest of these draws is a weighted pick
  }
  if (hits.length) why.push(hits.map(h => text.match(h[0])[0].toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3).join(', ')); if (cold > 0.2) why.push('frost'); if (hot > 0.2) why.push('heat')
  return { id: best.l.id, spec: best.l, why: why.join('; ') }
}
/** What a genome's `leaf` asks for -> a spec, or null to keep the plant's own. 'random' draws with the plant's seed, 'random:9' with yours, 'match' takes leafOf(). */
export function wantedLeaf(genome) {
  const w = genome.leaf; if (!w || w === 'own') return null
  const id = typeof w === 'string' ? w : w.id; let spec = null
  if (id === 'match') spec = leafOf(genome).spec
  else if (id && /^random(:|$)/.test(id)) { const all = Object.values(LEAVES); spec = all[new Rng(`anyleaf:${id.slice(7) || genome.seed}`).int(0, all.length - 1)] }
  else if (id && !w.outline) { spec = LEAVES[id]; if (!spec) throw new Error(`Unknown leaf "${id}". The names are in LEAVES (await loadLeaves())`) } else spec = w
  return { spec, size: typeof w === 'object' ? w.size && w.outline === undefined ? w.size : w.scale ?? 1 : 1, colours: typeof w === 'object' && w.colours === 'own' ? 'own' : 'plant' }
}
