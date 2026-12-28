// The kitchen: food made of what alien plants give. A dish is a recipe, plain JSON, drawn from a seed; growing it cuts, cooks and plates
// real items of the pantry (src/pantry), one after another, on a height map so that everything rests on what is below it. Three-free.
//
//   resolveDish(seed | { seed, form, course, from: [items] }) -> { kind: 'dish', seed, form, name, menu, course, vessel, slots: { heart: item id... }, steps }
//   growDish(recipe | seed, { detail }) -> mesh data like grow()'s, plus parts: [{ id, name, slot, item, step, from, to }] (runs of vertices)
//   dishParts(data) -> one mesh data a part, to show, pick or animate by itself      DISHES: every form, { id: { name, course } }
import { FAMILIES, GENES } from '../families/registry.js'
import { Rng } from '../core/rng.js'
import { hex, lin2lab } from '../core/color.js'
import { grow } from '../grow.js'
import { bearsOf } from '../parts/harvest-table.js'
import { itemOf, plantOf } from '../pantry/index.js'
import { FORMS as FIRST } from './forms.js'
import { ALIEN } from './forms-alien.js'
import { ALIEN2 } from './forms-alien2.js'
import { LATE } from './forms-late.js'
import { MORE } from './forms-more.js'
import { forgetBits } from './bits.js'
import { Hands, hues } from './make.js'
import { lead, SCHEMES } from './scheme.js'
import { VESSELS } from './vessels.js'
export { itemOf, SCHEMES }
export { forgetBits }
export { COOK, cut } from './bits.js'
export { dishParts } from './parts.js'

const FORMS = { ...FIRST, ...LATE, ...MORE, ...ALIEN, ...ALIEN2 }
/** Forms that still need work: they cook when asked for by name, but no list shows them and no seed draws them. */
export const DRAFTS = ['skewers', 'bento', 'boat', 'tacos', 'buns', 'jars', 'cheese']
export const DISHES = Object.fromEntries(Object.entries(FORMS).filter(([id]) => !DRAFTS.includes(id)).map(([id, f]) => [id, { name: f.name, course: f.course }]))
export const COURSES = [...new Set(Object.values(DISHES).map(f => f.course))]
/** What each place in a dish may hold: insides a knife finds (parts/harvest-table.js) or kinds of plant, and the known heroes of the larder. */
const ROLES = {
  flesh: { inside: 'drupe heart pips rays galaxy kernel labyrinth rings cob', heroes: 'bloodmango murmurplum emberdrupe vaultpear mazenut gillsimmon' },
  fillet: { heroes: 'vaultpear gillsimmon emberdrupe murmurplum' }, // close flesh that holds together cut thin
  heart: { inside: 'heart drupe galaxy labyrinth pips', heroes: 'bloodmango bloodmango emberdrupe murmurplum mazenut' },
  round: { inside: 'prism pips rays locules comb scales cob', heroes: 'glimquat starcarn nautilime hexmelon gillsimmon obelime roefig' },
  juicy: { inside: 'prism locules drupe roe', heroes: 'glimquat voltberry bloodmango obelime snarlfruit' },
  sweet: { inside: 'drupe pips prism roe', heroes: 'murmurplum vaultpear nestquince roefig emberdrupe' },
  egg: { inside: 'embryo', heroes: 'cradlepod wyvernfruit orrerypod' },
  ringed: { inside: 'rings layers', heroes: 'worldonion magmabeet helixcelery' },
  root: { inside: 'rings layers', heroes: 'pulseroot magmabeet argusspud' },
  small: { what: 'berry drupe hip', heroes: 'voltberry graspberry glimquat murmurplum' },
  roe: { inside: 'roe', heroes: 'roefig' }, grain: { inside: 'grains' }, nut: { inside: 'kernel', heroes: 'mazenut crescorn' }, leaf: { what: 'cabbage head stalk float' }, hot: { inside: 'locules core', heroes: 'gulletpepper emberchoke' }, living: { what: 'eggs float polyp' },
}
const lists = new Map(), listOf = role => { if (lists.has(role)) return lists.get(role); const R = ROLES[role], ins = new Set((R.inside ?? '').split(' ')), what = new Set((R.what ?? '').split(' ')), out = []; for (const f of FAMILIES.values()) { if (['larder', 'stone'].includes(f.habitat) || /^(el|bo|sh)/.test(f.id) && !f.echo) continue; const b = bearsOf(f.id); if (ins.has(b.inside) && !['crystal', 'spark'].includes(b.what) || what.has(b.what)) out.push(f.id) } lists.set(role, out); return out }
const lab = i => lin2lab(hex(i.colours.flesh)), apart = (a, b) => Math.hypot(...lab(a).map((v, k) => (v - lab(b)[k]) * (k ? 1.6 : 0.6)))
const say = i => { const f = FAMILIES.get(i.family), n = (f.name ?? f.id).toLowerCase(); return f.habitat === 'larder' ? n.replace(/ies$/, 'y').replace(/(ch|x|sh)es$/, '$1').replace(/oes$/, 'o').replace(/s$/, '') : n.replace(/ies$/, 'y').replace(/s$/, '') }
const TONES = { ink: 5, bone: 3, dusk: 2 }

/** A recipe from a seed. form or course choose; from: items that must be in it, each put where it suits. */
export function resolveDish(ask = 1) {
  const o = typeof ask === 'object' ? ask : { seed: ask }; if (o.kind === 'dish') return o; const seed = o.seed ?? 1, r = new Rng(`dish:${seed}`), ids = Object.keys(DISHES).filter(k => !o.course || FORMS[k].course === o.course), form = o.form ?? r.pick(ids), F = FORMS[form]; if (!F) throw new Error(`Unknown dish "${form}". Dishes: ${Object.keys(DISHES).join(', ')}`)
  const got = {}, used = new Set(), mine = (o.from ?? []).map(itemOf).filter(i => i.safe !== 'never'), order = []
  const pick = (role, { apart: far, near } = {}) => ({ role, far, near }), slots = F.slots({ pick })
  for (const [name, { role, far, near }] of Object.entries(slots)) {
    const q = r.fork(`${form}:${name}`), R = ROLES[role], heroes = R.heroes?.split(' ') ?? [], all = listOf(role), i = mine.findIndex(m => all.includes(m.family) || heroes.includes(m.family)); let item = i >= 0 ? mine.splice(i, 1)[0] : null
    if (!item) { let best = -1e9; for (let k = 0; k < 9; k++) { const hero = heroes.length && q.chance(0.45), id = hero ? q.pick(heroes) : q.pick(all.length ? all : heroes); if (used.has(id)) continue; const it = itemOf(`${id}/fruit/${hero ? FAMILIES.get(id).poster ?? 1 : q.int(1, 400)}`); if (it.safe === 'never') continue; const [L, a, b] = lab(it), s = Math.hypot(a, b) * 1.4 + q.range(0, 0.08) + (far && got[far] ? min(0.4, apart(it, got[far])) * 0.9 : 0) - (near && got[near] ? apart(it, got[near]) * 0.9 : 0) - Math.abs(L - 0.62) * 0.25; if (s > best) { best = s; item = it } } }
    used.add(item.family); got[name] = item; order.push(name)
  }
  const says = { say: k => say(got[k]) }, cap = s => s.replace(/^./, c => c.toUpperCase())
  const holds = o.vessel ?? (F.vessels ? r.fork('vessel').pick(F.vessels) : null), tone = r.fork('tone').weighted(TONES), vessel = holds ? { id: holds, name: VESSELS.find(v => v.id === holds)?.name ?? holds, tone } : { name: F.where.replace(/^./, c => c.toUpperCase()), tone } // without an id the form makes its own
  return { kind: 'dish', seed, form, course: F.course, name: cap(F.title(says)), menu: [cap(F.title(says)), F.line(says)], vessel, scheme: o.scheme ?? r.fork('scheme').int(0, SCHEMES.length - 1), slots: Object.fromEntries(order.map(k => [k, got[k].plant ? got[k] : got[k].id])) }
}
/** The part a slot plays in the colours, by what it asks of the pantry. A form may say otherwise: tones: { slot: 'accent' }. */
const TONE = { grain: 'main', juicy: 'main', root: 'main', sweet: 'main', flesh: 'second', fillet: 'second', heart: 'second', round: 'second', egg: 'main', small: 'second', roe: 'accent', hot: 'accent', ringed: 'accent', leaf: 'leaf', nut: 'main', living: 'clay' }
const { min } = Math
/** The dish as one mesh. detail: 1 for a picture, 0.5 for a phone, 0.3 for a table full. */
export function growDish(ask, { detail = 1 } = {}) {
  const recipe = resolveDish(ask), F = FORMS[recipe.form], items = Object.fromEntries(Object.entries(recipe.slots).map(([k, id]) => [k, itemOf(id)])), plan = SCHEMES[recipe.scheme ?? 0], tones = Object.fromEntries(Object.keys(items).map(k => { const t = F.tones?.[k] ?? TONE[F.slots({ pick: r => r })[k]] ?? 'second'; return [k, [plan[t], t === 'main' ? 0.85 : 0.72]] })), tint = (h, [to, k]) => Object.fromEntries(Object.entries(h).map(([n, q]) => [n, { ...q, c: lead(q.c, n === 'glow' ? plan.light : to, k), dark: lead(q.dark, to, k), light: lead(q.light, n === 'glow' ? plan.light : to, k) }])), H = Object.fromEntries(Object.entries(items).map(([k, i]) => [k, tint(hues(i), tones[k])])), first = Object.values(items)[0], host = plantOf(first); let hands
  const d = grow({ family: 'vegtomato', seed: recipe.seed, palette: host.palette, hue: 0, skin: 'plain', genes: QUIET }, { detail, build(ctx, m) { hands = new Hands({ ...ctx, lit: 0.85, ground: () => 1, mark: c => c }, m, recipe); Object.assign(hands, { items, tones, plan }); F.build(hands, { ...recipe, items, hues: H, plan }) } })
  d.genome = { ...d.genome, name: { common: recipe.name, latin: '' } }; d.dish = recipe; d.vapour = hands.vapour ?? []; if (hands.vesselData) { d.vesselData = hands.vesselData; for (const q of hands.parts) if (q.id === 'vessel') q.standin = true } d.pools = hands.pools ?? []; d.scheme = plan; d.parts = hands.parts.map(p => ({ ...p, item: p.slot ? items[p.slot].id : null })); return d
}
// A dish keeps none of the moods and matters a plant draws at random: every dial at rest.
const QUIET = { ...Object.fromEntries(Object.entries(GENES).map(([k, g]) => [k, g[2]])), iridescence: 0, restless: 0.35, shy: 0, run: 0.3, veins: 0, flash: 0 }

/** The dishes a thing of the pantry can go into: [{ form, name, course, slot }], slot being the place it takes. resolveDish({ form, from: [item.id] })
 *  makes one with it. Only what a plant bears is cooked so far, and nothing that is poisonous however it is cooked. */
export function dishesFor(thing) {
  const i = itemOf(thing); if (i.organ !== 'fruit' || i.safe === 'never') return []
  const pick = (role, more = {}) => ({ role, ...more }), suits = role => listOf(role).includes(i.family) || !!ROLES[role].heroes?.split(' ').includes(i.family)
  return Object.entries(DISHES).flatMap(([form, d]) => { const at = Object.entries(FORMS[form].slots({ pick })).find(([, s]) => suits(s.role)); return at ? [{ form, ...d, slot: at[0] }] : [] })
}
