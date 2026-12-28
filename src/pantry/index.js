// The pantry: one list of everything any plant gives, for the kitchen, the knife, the games and the Studio. Plain data, no meshes, no
// three.js: growItem() (grow.js beside this) draws an item, and it is the very thing that hangs on its plant.
//
//   itemsOf(genome)                 what this plant gives: its fruit (or vegetable, nut, egg...), its seed, leaf, flower, sap
//   plantOf(item)                   the plant again      itemOf('vegtomato/fruit/4')   an item from its id
//   itemsWhere({ kind, taste, texture, colour, world, habitat, rarity, family, safe, text, limit })   one item of every kind of plant that fits
//   randomItem({ seed, ...the same })   any plant's, a different plant every seed, the same for the same seed
//
// An item: { id, name, noun, kind, organ, family, seed, taste {8 numbers}, tastes [the main ones], texture, scent, heat -1..1, glow 0..1, colour (a word),
//   colours { skin, flesh, juice, glow }, rarity { tier 0..5, name }, poison 0..1, safe: 'raw' | 'cooked' | 'never', cutting, cooking, inside, body, liquid, bleeds (a liquid of src/fluids, or 'juice'), plant? }
// plant: only when the plant is not simply its family and seed (a tuned or bred one); it is small JSON and may be saved, sent and put in links.
import '../families/index.js'
import { FAMILY_TAGS } from '../earth/tags.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { bloodOf } from '../fluids/blood.js'
import { resolve } from '../genome.js'
import { bearsOf } from '../parts/harvest-table.js'
import { PLANETS, worldOf } from '../planet.js'
import { SEED_BODIES, seedBody } from '../seeds/choose.js'
import { factsOf } from './facts.js'
export { colourWord, RARITY as ITEM_RARITY } from './facts.js'
export { KINDS, tasteLine, TASTES, TEXTURES } from './words.js'

/** What a plant's main thing counts as in a kitchen. */
const KIND = { fruit: 'fruit', vegetable: 'vegetable', nut: 'nut', pod: 'vegetable', cone: 'spice', grain: 'grain', 'seed head': 'spice', spores: 'mushroom', eggs: 'egg', polyps: 'meat', cuttings: 'leaf', crystals: 'crystal' }, FUNGUS = /mushroom|fung|bolete|morel|truffle|puffball|bracket|stinkhorn|cap|mycel|cup|chanterelle|milk|saddle|slime|yeast/, HERB = /herb|mint|basil|sage|thyme|rosemary|lavender|dill|chamomile|tea\b|parsley|coriander|clover/, SPICE = /spice|saffron|vanilla|peppercorn|clove|cumin|cardamom|anise|cinnamon|nutmeg|mustard/
const tagsOf = id => [FAMILY_TAGS[id] ?? FAMILIES.get(id).tags ?? []].flat().join(' '), about = f => `${f.id} ${f.name ?? ''} ${f.echo ?? ''}`.toLowerCase()
/** The parts of a family that end up in a pantry: [{ organ, kind, noun }], the main one first. Same for every plant of it. */
const parts = new Map()
export function organsOf(id, edition = 1) {
  const key = `${id}/${edition}`; if (parts.has(key)) return parts.get(key); const f = FAMILIES.get(id); if (!f) throw new Error(`Unknown family "${id}"`); const own = f.pantry ?? {}, tags = tagsOf(id), text = about(f), larder = f.habitat === 'larder', out = []
  if (larder) out.push({ organ: 'fruit', kind: own.kind ?? (f.group === 'vegetable' ? 'vegetable' : 'fruit'), noun: f.group === 'vegetable' ? 'Vegetable' : 'Fruit' })
  else { const b = bearsOf(id, edition); let kind = own.kind ?? KIND[b.group]; if (!own.kind) { if (kind === 'mushroom' && !FUNGUS.test(`${tags} ${text}`)) kind = /moss|fern|lichen|liver/.test(`${tags} ${text}`) ? 'herb' : 'spice'; if (kind === 'vegetable' && b.hold === 'ground' && ['root', 'tuber'].includes(b.what)) kind = 'root'; if (SPICE.test(`${tags} ${text}`)) kind = 'spice' } out.push({ organ: 'fruit', kind, noun: own.noun ?? b.noun }) }
  const main = out[0]; if (larder || !bearsOf(id, edition).fruitless || bearsOf(id, edition).group === 'eggs') out.push({ organ: 'seed', kind: 'seed', noun: 'Seed' })
  if (!larder && (HERB.test(`${tags} ${text}`) || /leafy|lettuce|cabbage|spinach|leaf/.test(`${tags} ${text}`)) && main.kind !== 'leaf') out.push({ organ: 'leaf', kind: HERB.test(`${tags} ${text}`) ? 'herb' : 'leaf', noun: 'Leaf' })
  if (!larder && f.habitat === 'bloom') out.push({ organ: 'flower', kind: 'flower', noun: 'Flower' }); if (!['stone', 'larder'].includes(f.habitat) && main.kind !== 'crystal') out.push({ organ: 'sap', kind: 'sap', noun: 'Sap' })
  parts.set(key, out); return out
}

const plain = g => JSON.stringify({ ...g, name: undefined }), made = new Map()
/** One item of a plant. genome: resolved. organ: one of organsOf(family). */
function make(genome, { organ, kind, noun }) {
  const f = FAMILIES.get(genome.family), larder = f.habitat === 'larder', b = larder ? null : bearsOf(f.id, genome.edition), blood = larder ? null : bloodOf(genome), inside = organ === 'fruit' ? larder ? null : b.inside : null, own = plain(genome) === plain(resolve({ family: f.id, seed: genome.seed }))
  const given = organ === 'fruit' && typeof genome.bearing === 'object' && genome.bearing?.fruit, body = organ === 'seed' ? seedBody(genome) : undefined, name = genome.name?.common ?? f.name; if (body === 'egg' && kind === 'seed') kind = 'egg'
  return { id: `${f.id}/${organ}/${genome.seed}${own ? '' : '*'}`, name: larder && organ === 'fruit' ? name : `${name} ${(organ === 'sap' ? blood.name : organ === 'seed' && body ? SEED_BODIES[body].name : noun).toLowerCase()}`, noun, kind, organ, family: f.id, seed: genome.seed, ...factsOf(genome, { kind, organ, inside, blood }), ...(inside ? { inside } : {}), ...(body ? { body } : {}), ...(organ === 'sap' ? { liquid: blood.liquid } : {}), bleeds: blood?.liquid ?? 'juice', ...(given ? { given: given.family ?? given } : {}), ...(own ? {} : { plant: { ...genome } }) }
}
/** Everything a plant gives, its main thing first. */
export function itemsOf(genome) { const g = resolve(genome.organ ? plantOf(genome) : genome); return organsOf(g.family, g.edition).filter(p => !(p.organ === 'fruit' && (g.bearing === 'none' || g.bearing === 0))).map(p => make(g, p)) }
/** The plant an item came from. */
export const plantOf = item => resolve(item.plant ?? { family: item.family, seed: item.seed })
/** An item from its id: 'family/organ/seed'. Items of tuned plants (their id ends in *) travel as JSON instead. */
export function itemOf(id) { if (typeof id !== 'string') return id; const [family, organ = 'fruit', seed = 1] = id.split('/'), p = organsOf(family).find(p => p.organ === organ); if (!p) throw new Error(`${family} gives no ${organ}. It gives: ${organsOf(family).map(p => p.organ).join(', ')}`); if (String(seed).endsWith('*')) throw new Error('This item is from a tuned plant: keep the item itself, not only its id'); return make(resolve({ family, seed: +seed }), p) }

const worlds = new Map(), livesOn = (id, world) => { const key = typeof world === 'string' ? world : JSON.stringify(world); if (!worlds.has(key)) { const w = worldOf(typeof world === 'string' ? PLANETS[world] ?? (() => { throw new Error(`Unknown world "${world}"`) })() : world.planet ?? world), all = [...w.families.entries()].sort((a, b) => b[1] - a[1]); worlds.set(key, new Set(all.slice(0, 160).map(([k]) => k))) } return worlds.get(key).has(id) }
const has = (want, v) => want === undefined || want === null || [want].flat().some(w => v.includes(w)), least = (want, tier) => want === undefined || (typeof want === 'number' ? tier >= want : [want].flat().some(w => typeof w === 'number' ? w === tier : RANK.indexOf(String(w).toLowerCase()) === tier)), RANK = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']
/** Does an item fit? taste, texture, colour, kind, rarity: one or a list, any of which will do; rarity: a number is "at least". safe: true for what can be eaten raw. */
const fits = (i, q) => has(q.kind, [i.kind]) && has(q.taste, i.tastes) && has(q.texture, [i.texture]) && has(q.colour, [i.colour]) && least(q.rarity, i.rarity.tier) && (!q.safe || i.safe === 'raw') && (!q.text || `${i.name} ${i.noun} ${i.kind} ${i.family} ${FAMILIES.get(i.family).echo}`.toLowerCase().includes(q.text.toLowerCase()))
const seedOfFamily = id => FAMILIES.get(id).poster ?? 1, sorts = q => [...FAMILIES.keys()].filter(id => has(q.family, [id]) && has(q.habitat, [FAMILIES.get(id).habitat]) && (!q.world || FAMILIES.get(id).habitat === 'larder' || livesOn(id, q.world))).flatMap(id => organsOf(id).filter(p => has(q.organ, [p.organ]) && (has(q.kind, [p.kind]) || p.kind === 'seed' && has(q.kind, ['egg']))).map(p => [id, p]))
/** With words to look for, the plants that go by them come first: the rest have to be made before one knows. */
const inOrder = q => { const all = sorts(q); if (!q.text) return all; const t = q.text.toLowerCase(), near = ([id]) => { const f = FAMILIES.get(id); return `${id} ${f.name} ${f.echo}`.toLowerCase().includes(t) }, a = [], b = []; for (const e of all) (near(e) ? a : b).push(e); return a.concat(b) }
/** The same as itemsWhere(), one at a time: for a page that must not stop while it looks. Gives undefined for each that does not fit, so the caller can rest. */
export function* itemsEach(q = {}) { let left = q.limit ?? Infinity; for (const [id, p] of inOrder(q)) { if (left <= 0) return; const key = `${id}/${p.organ}`; let i = made.get(key); if (!i) made.set(key, i = make(resolve({ family: id, seed: seedOfFamily(id) }), p)); if (fits(i, q)) { left--; yield i } else yield undefined } }
/** One item of every kind of plant that fits the filter; {} is the whole pantry. limit: at most so many. */
export const itemsWhere = q => [...itemsEach(q)].filter(Boolean)
/** Any plant's thing that fits, a new one every seed and the same one for the same seed. Every family is as likely as any other. null when nothing fits. */
export function randomItem({ seed = 1, ...q } = {}) {
  const r = new Rng(`pantry:${seed}`), all = sorts(q); if (!all.length) return null; const WORTH = { fruit: 1, seed: 0.45, leaf: 0.4, flower: 0.4, sap: 0.14 }, pick = () => { for (let i = 0; i < 40; i++) { const e = r.pick(all); if (r.next() < WORTH[e[1].organ]) return e } return r.pick(all) } // what a plant is known for comes up most
  for (let i = 0; i < 60; i++) { const [id, p] = pick(), item = make(resolve({ family: id, seed: r.int(1, 999999) }), p); if (fits(item, q)) return item } // colours and rarity differ from plant to plant, so try some
  const sure = itemsWhere(q); return sure.length ? r.pick(sure) : null
}
