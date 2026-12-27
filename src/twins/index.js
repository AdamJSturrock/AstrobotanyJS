// Twins: the alien twin of any Earth plant, by name.   twinOf('English oak'), twinOf('Quercus robur'), twinOf('rhubarb')
// A translator, not a list: a table of about 2,300 Earth plants (names, sizes, forms, colours: table.js, from ProcThreeTree, MIT, see
// THIRD_PARTY.md, and our own additions in rules.js) says what the plant is like, hand-written rules say which of our families answers to it,
// and the plant's own height, proportions, leaf and colours are carried over and turned alien. Names outside the table go by genus, by
// their common noun, by spelling, and then by the nearest type, and the answer says which.
// No three.js. Loaded only when somebody asks: loadTwins() in src/index.js, or import 'astrobotany/src/twins/index.js'.
import { FAMILIES } from '../families/index.js'
import { resolve } from '../genome.js'
import { inventPalette } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { clamp, mix } from '../core/math.js'
import { blend, hex, lab2lin, lin2lab, oklch, toHex } from '../core/color.js'
import { MATTER } from '../parts/matter.js'
import { starHue } from '../planet.js'
import { FORMS, KINDS, TABLE } from './table.js'
import { ALSO, CLANS, KNOWN, MORE, RULES, SORTS } from './rules.js'

const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, ' x ').toLowerCase().replace(/[’'‘]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const one = w => (w.length > 4 && /(ch|sh|ss|x|o)es$/.test(w) ? w.slice(0, -2) : w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w === 'cacti' ? 'cactus' : w === 'fungi' ? 'fungus' : w === 'leaves' ? 'leaf' : w.length > 3 && /[^sui]s$/.test(w) ? w.slice(0, -1) : w)
const single = s => { const w = s.split(' '); w.push(one(w.pop())); return w.join(' ') }
const rgb = c => (c ? '#' + [...c].map(x => x + x).join('') : null)

let book = null
/** Read the table once: every plant as { name, latin, genus, kind, form, height, leaf, accent, third, spread, traits }, and the ways to find it. */
function open() {
  if (book) return book
  const list = [], byName = new Map(), byLatin = new Map(), byGenus = new Map(), genus = new Map(), words = new Map(), forms = new Map(), first = (m, k, v) => { if (k && !m.has(k)) m.set(k, v) }
  const put = (name, latin, kind, form, height, leaf, accent, third, spread, traits) => { const e = { name, latin, genus: fold(latin).replace(/^x /, '').split(' ')[0], kind, form, height: +height || 1, leaf: rgb(leaf), accent: rgb(accent), third: rgb(third), spread: +spread || 0, traits: traits ?? '' }; list.push(e); return e }
  // Whole plants first: "mango" is the tree before it is the fruit on the table.
  const fruit = [], rows = TABLE.trim().split('\n').map(l => l.split('|')); for (const [n, l, k, h, a, b, c, s, t] of rows) { const e = put(n, l === '=' ? n : l, KINDS[parseInt(k[0], 36)], FORMS[parseInt(k.slice(1), 36)], h, a, b, c, s, t); if (e.kind === 'produce') { fruit.push(e); list.pop() } }
  for (const l of MORE.trim().split('\n')) { const [n, la, k, h, a, b, c, t] = l.split('|'); if (!list.some(e => e.name === n)) put(n, la, k, '', h, a, b, c, 0, t) }
  list.push(...fruit)
  for (const e of list) { const n = fold(e.name); first(byName, n, e); first(byName, n.replace(/ (fruit|plant|hand|head|bulb|root|tuber|cob|bunch|native form)$/, ''), e); first(byLatin, fold(e.latin), e); first(byLatin, fold(e.latin).split(' ').slice(0, 2).join(' '), e); (byGenus.get(e.genus) ?? byGenus.set(e.genus, []).get(e.genus)).push(e) }
  for (const l of RULES.trim().split('\n')) {
    const [head, g, w, f] = l.split('|'), [family, dials] = head.split(':'), to = { family, genes: {}, parts: {} }; for (const x of (dials ?? '').split(',').filter(Boolean)) { const [k, v] = x.split('='); if (isNaN(v)) to.parts[k] = v; else to.genes[k] = +v }
    for (const x of (g ?? '').split(' ')) first(genus, x.toLowerCase().replace('-', ' '), to); for (const x of (w ?? '').split(' ')) first(words, fold(x), to); for (const x of (f ?? '').split(' ')) first(forms, x, to)
  }
  // The kin: trees grown from one species each. Their own rows in the table say what they are like, so any other tree finds the nearest.
  const kin = []; for (const f of FAMILIES.values()) if (typeof f.kin === 'string' && f.build) { const e = byName.get(fold(f.kin)) ?? byLatin.get(fold(/\(([^)]+)\)/.exec(f.echo)?.[1])); if (e) kin.push({ family: f.id, e }) }
  return book = { list, byName, byLatin, byGenus, genus, words, forms, kin, names: [...byName.keys()] }
}

/** Letters to change to turn a into b, or 9 when it is plainly another word. */
function far(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return 9
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), up = null, up2 = null
  for (let i = 1; i <= a.length; i++) { up2 = up; up = row; row = [i]; for (let j = 1; j <= b.length; j++) { row[j] = Math.min(up[j] + 1, row[j - 1] + 1, up[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], up2[j - 2] + 1) } if (Math.min(...row) > most) return 9 }
  return row[b.length]
}
/** The plant that best stands for a bare noun or a genus: the plain, common one. */
const plain = list => [...list].sort((a, b) => score(b) - score(a))[0], score = e => (/^(Common|English|European|Garden|Wild|Sweet|White|Red)\b/.test(e.name) ? 2 : 0) - e.name.split(' ').length * 0.5 - (e.kind === 'produce' ? 3 : 0) - (e.name === e.latin ? 2 : 0) - (/['(]/.test(e.name) ? 2 : 0)

/** Work out which Earth plant a name means: { e, how, sure, said } */
function find(name) {
  const B = open(), q = fold(name).replace(/^(a|an|the|my|some|alien|common name) /, ''), s = single(q); if (!q) return null
  const also = ALSO[q] ?? ALSO[s], named = also ? B.byName.get(fold(also)) : null
  let e = B.byName.get(q) ?? B.byName.get(s); if (e && e.kind !== 'produce') return { e, how: 'exact', sure: 1 }
  if (named) return { e: named, how: 'exact', sure: 0.97 }
  if (e) return { e, how: 'exact', sure: 1 }
  e = B.byLatin.get(q); if (e) return { e, how: 'latin', sure: 1 }
  const w = q.split(' '), clan = CLANS[q]; if (clan) return { e: B.byName.get(fold(clan)), how: 'genus', sure: 0.6, said: `${name} is a whole botanical family, so this is the twin of one plant that stands for it` }
  // "common x", "garden x", "x tree", "x plant": the noun without its trimmings.
  const bare = single(q.replace(/^(common|garden|wild|english|european|true|sweet|field) /, '').replace(/ (tree|plant|bush|flower|vine|shrub|palm tree|mushroom|weed)$/, '')); if (bare !== s) { const x = ALSO[bare] ? B.byName.get(fold(ALSO[bare])) : B.byName.get(bare); if (x) return { e: x, how: 'word', sure: 0.9 } }
  // A botanical name we lack, but whose genus we know.
  const G = B.byGenus.get(w[0]); if (G && (w.length === 1 || !B.words.has(s))) return { e: plain(G), how: 'genus', sure: w.length === 1 ? 0.85 : 0.75, rename: w.length > 1, said: w.length > 1 ? `${name} is not in the table, but its genus is, so it is grown as a cousin of ${plain(G).name}` : undefined }
  if (B.genus.has(w[0])) return { rule: B.genus.get(w[0]), how: 'genus', sure: 0.7, rename: true, said: `known by its genus only, so its size and colours are the family's own` }
  // Its common noun: the longest ending we know. "Himalayan blue poppy", "bee orchid".
  for (let i = 0; i < w.length; i++) { const tail = single(w.slice(i).join(' ')); const x = ALSO[tail] ? B.byName.get(fold(ALSO[tail])) : null, all = B.list.filter(p => { const n = fold(p.name); return n === tail || n.endsWith(' ' + tail) }), rule = B.words.get(tail); if (x || all.length || rule) { const near = x ?? (all.length ? plain(all) : null); return { e: near, rule: near ? null : rule, how: 'word', sure: i ? 0.65 : 0.8, rename: true, said: i ? `${name} is not in the table; it is read as a kind of ${tail}` : undefined } } }
  for (let i = w.length; i > 0; i--) { const head = single(w.slice(0, i).join(' ')), rule = B.words.get(head); if (rule) return { rule, how: 'word', sure: 0.6, rename: true, said: `read by the word ${head}` } }
  // Spelling.
  if (q.length > 4) { const most = q.length > 9 ? 2 : 1; let best = null, d = 9; for (const m of [Object.keys(ALSO), B.names, B.byLatin.keys(), B.byGenus.keys()]) for (const n of m) { const k = far(q, n, most); if (k < d) { d = k; best = n } } if (best && d <= most) { const r = find(best); if (r) return { ...r, how: 'spelling', sure: r.sure * (0.88 - 0.1 * d), said: `read as ${(r.e?.name ?? best)}` } } }
  // A compound: "bitterwort", "moonberry"; or a kind of plant anywhere in the name; or our own map of Earth's plants.
  for (const k of Object.keys(SORTS)) if (w.some(x => x === k || one(x) === k) || (w.at(-1).length > k.length + 2 && one(w.at(-1)).endsWith(k))) return { e: B.byName.get(fold(SORTS[k])), how: 'guess', sure: 0.35, rename: true, said: `nobody here knows ${name}; going by "${k}", the closest is ${SORTS[k]}` }
  let best = null, most = 0; for (const f of FAMILIES.values()) { const said = ` ${fold(f.echo + ' ' + (f.nouns ?? []).join(' '))} `; let n = 0; for (const x of w) if (x.length > 3 && said.includes(' ' + one(x))) n++; if (n > most) { most = n; best = f } }
  if (best) return { rule: { family: best.id, genes: {} }, how: 'guess', sure: 0.3, rename: true, said: `nobody here knows ${name}; the closest we have answers to ${best.echo}` }
  return { e: B.byName.get('english oak'), how: 'guess', sure: 0.05, rename: true, lost: true, said: `nobody here knows ${name}, so here is an oak` }
}

// Trunks and feet so odd that only their own relations get them, whatever the leaves say.
const ODD = { 'african baobab': 'adansonia', 'grandidiers baobab': 'adansonia', 'silk floss tree': 'ceiba brachychiton pseudobombax cavanillesia bombax', 'indian banyan': 'ficus', 'moreton bay fig': 'ficus', 'red mangrove': 'rhizophora avicennia laguncularia bruguiera', 'loop root mangrove': 'rhizophora bruguiera', 'monkey puzzle': 'araucaria', 'travellers tree': 'ravenala', 'chilean firebush': 'embothrium ilex erythrina', 'monterey cypress': 'hesperocyparis cupressus', 'golden chain tree': 'laburnum sophora', 'jacaranda': 'jacaranda', 'snow gum': 'eucalyptus' }
// Genera whose nearest tree is plain to a forester and not to a ruler.
const LIKE = { aesculus: 'Sugar Maple', castanea: 'European Beech', tilia: 'European Beech', ulmus: 'European Hornbeam', chamaecyparis: 'Coast Redwood', cryptomeria: 'Coast Redwood', thuja: 'Italian Cypress', fitzroya: 'Coast Redwood', austrocedrus: 'Italian Cypress', libocedrus: 'Italian Cypress', callitropsis: 'Monterey Cypress', widdringtonia: 'Italian Cypress', sequoiadendron: 'Coast Redwood', metasequoia: 'Bald Cypress', tsuga: 'Norway Spruce', pseudotsuga: 'Douglas Fir' }
const HABIT = 'CPWUTMRZG' // traits that decide a tree's outline
const PALMS = /palm|cocos|phoenix/i
/** The kin tree most like this one: leaf form first, then habit, size and spread. */
function nearestKin(e) {
  let best = null, least = 1e9
  for (const k of open().kin) {
    const o = k.e; let d = 0; if (o === e) return { ...k, near: 1 }
    const same = o.genus === e.genus; if (o.form !== e.form) d += { palmate: { maple: 0.6 }, maple: { palmate: 0.6 }, needle: { pine: 0.8 }, pine: { needle: 0.8 }, oval: { round: 0.5, magnolia: 0.7, seagrape: 0.8, citrus: 0.6, apple: 0.6 }, bloom: { apple: 0.8, redbud: 0.7 } }[e.form]?.[o.form] ?? (['frond', 'fern', 'fan', 'pleated', 'sword', 'succulent', 'needle', 'pine', 'scale'].some(f => f === e.form || f === o.form) ? 9 : 1.4)
    for (const c of HABIT) if (e.traits.includes(c) !== o.traits.includes(c)) d += c === 'W' || c === 'U' || c === 'C' || c === 'Z' ? 1.1 : 0.45
    d += Math.abs(Math.log(e.height / o.height)) * 0.8 + Math.abs(e.spread - o.spread) * 2.2; if (e.traits.includes('E') !== o.traits.includes('E')) d += 0.25; if (same) d -= 4; const odd = ODD[fold(o.name)]; if (odd && !odd.split(' ').includes(e.genus)) d += 7; if (LIKE[e.genus] === o.name) d -= 12
    if (d < least) { least = d; best = { ...k, near: same ? 0.95 : clamp(0.9 - d * 0.06, 0.55, 0.9), same } }
  }
  return best
}
/** Genera that hold very different plants: their common name says more than the genus. */
const MIXED = new Set('prunus ficus solanum brassica allium capsicum cucumis camellia centaurea'.split(' '))
/** Which family answers: { family, genes, near } */
function familyFor(e) {
  const B = open(), key = `${e.kind}/${e.form}`, words = fold(e.name)
  const exact = B.kin.find(k => k.e === e || fold(k.e.latin) === fold(e.latin)), rule = B.genus.get(fold(e.latin).split(' ').slice(0, 2).join(' ')) ?? (MIXED.has(e.genus) ? null : B.genus.get(e.genus))
  if (exact && !(rule && rule.family.startsWith('twin'))) return { family: exact.family, genes: {}, near: 1, kin: exact }
  if (rule) return { ...rule, near: 0.95 }
  // Common names lie about trees (a hard pear is no pear, a small-leaved lime no lime), so for them the noun counts only in a mixed genus.
  if (fold(e.latin) === 'ficus carica') return { family: 'fruitfig', genes: {}, near: 1 }
  if (e.kind !== 'tree' || (e.genus === 'prunus' && !/bloom|blossom|laurel/.test(words))) for (let w = words.replace(/ (tree|fruit)$/, '').split(' '), i = 0; i < w.length; i++) { const r = B.words.get(single(w.slice(i).join(' '))); if (r) return { ...r, near: 0.92 } }
  const g = B.genus.get(e.genus); if (g) return { ...g, near: 0.9 }
  if (e.kind === 'tree') { const k = nearestKin(e); return { family: k.family, genes: {}, near: k.near, kin: k } }
  const f = B.forms.get(key); if (f) return { ...f, near: 0.85 }
  const same = { shrub: 'waxbloom', grass: 'glassgrass', flower: 'flcosmos', crop: 'herbpot', fern: 'coilfern', cactus: 'ribcolumn', succulent: 'rosette', bamboo: 'bamboogrove', tropical: 'leafhand', moss: 'cushionmoss', scrub: 'emberbush', herb: 'herbpot', plantation: 'waxbloom', ornamental: 'flzinnia', carnivorous: 'pitcher', marine: 'kelp', aquatic: 'crownlotus', climber: 'wallvine', berry: 'glimmercane', epiphyte: 'orchidmask', liverwort: 'umbrellawort', marsh: 'fenplume', fungus: 'gillcap', lichen: 'lichenrosette', reef: 'staghorn', produce: 'fruitapple' }[e.kind]
  return { family: same, genes: {}, near: 0.7 }
}

// The leaf of the table's trees as our leaf library's number (src/parts/kin-leaves.js).
const LEAF = { oak: 1, maple: 3, needle: 6, pine: 6, oval: 0, lance: 0, compound: 4, bloom: 2, palmate: 3, fan: 12, scale: 7, flame: 5, redbud: 11, round: 0, star: 3, magnolia: 0, floss: 3, raceme: 4, brush: 0, silk: 5, tulip: 1, wattle: 0, paddle: 0, seagrape: 11, rhododendron: 0, apple: 2, citrus: 0 }, LEAVES = ['plain oval', 'lobed', 'toothed', 'hand-shaped', 'compound', 'feathery', 'needle', 'scale', 'frond', 'sword', 'round', 'heart-shaped', 'fan-shaped']
const lch = c => { const [L, a, b] = lin2lab(hex(c)); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360] }, of = (L, C, h) => toHex(oklch(clamp(L, 0.05, 0.98), clamp(C, 0, 0.24), h))
// Where a genus's green goes, in degrees: teal, blue, violet, wine, copper, lime. One answer per genus, so cousins match.
const TURNS = [[48, 'teal'], [105, 'blue'], [165, 'violet'], [-118, 'wine red'], [-72, 'copper'], [-28, 'gold-green'], [78, 'sea blue']]
/** The plant's own colours as an alien palette: flowers and fruit keep theirs (that is how you know them), leaves and wood turn with the genus. */
function pigment(e, r, own, star) {
  const [lL, lC, lH] = lch(e.leaf ?? '#4e752d'), acc = e.accent ? lch(e.accent) : [0.75, 0.1, lH + 20], third = e.third ? lch(e.third) : null, tree = e.kind === 'tree', sun = star ? starHue(star) : null, [turn, word] = r.pick(TURNS)
  const h = (sun ? sun.hue + r.range(-14, 14) + (lH - 130) * 0.25 : lH + turn) + own.range(-9, 9), C = sun ? sun.C * 1.15 + 0.02 : clamp(lC * 1.15 + 0.05, 0.105, 0.19), dL = own.range(-0.03, 0.03), green = acc[1] > 0.03 && acc[2] > 98 && acc[2] < 160
  const [aL, aC, aH] = green ? [clamp(acc[0] + 0.05, 0.62, 0.9), C * 1.05, h + 26] : [acc[0], acc[1] < 0.03 ? acc[1] + 0.012 : clamp(acc[1] * 1.12, 0.05, 0.22), acc[2] + own.range(-5, 5)], wood = tree && third ? [clamp(third[0], 0.3, 0.75), Math.max(0.03, third[1]), third[2]] : null, side = r.sign()
  // A dark leaf on Earth is still the darker of two here.
  const L = clamp(lL * 0.8 + 0.12 + dL + (sun ? (sun.L - 0.46) * 0.5 : 0), 0.3, 0.72), foot = wood ? of(wood[0] * 0.5, wood[1], wood[2] + 0.4 * turn) : of(L * 0.42, C * 0.6, h - 12), stem = wood ? toHex(blend(oklch(wood[0], wood[1], wood[2]), oklch(L, C, h - 10), 0.45)) : of(L * 0.82, C, h - 6), leafy = tree && !['bloom', 'raceme', 'silk', 'flame', 'firebush', 'brush', 'magnolia', 'floss', 'redbud', 'wattle', 'tulip'].includes(e.form) && green
  const lit = acc[1] > 0.05 && !green ? aH : h + 150 * side, core = third && !wood ? of(third[0], Math.max(third[1], 0.04), third[2]) : of(aL > 0.6 ? 0.36 : 0.86, 0.13, aH + 45 * side)
  if (e.kind === 'fungus') return { word, green: false, palette: { base: of(lL * 0.45, lC + 0.02, lH), stem: of(lL * 0.88, lC + 0.02, lH + 0.25 * turn), top: of(lL, lC + 0.02, lH + 0.25 * turn), disc: of(aL, aC, aH), throat: of(0.86, 0.1, aH + 45 * side), rim: of(aL + 0.05, aC * 0.95, aH), tip: of(0.94, 0.05, aH + 40 * side), thread: of(0.95, 0.03, lH), glow: of(0.87, 0.15, lit), glow2: of(0.85, 0.15, h) } } // a stalk and a cap, no green to turn
  return { word: sun ? { hue: sun.hue } : word, green, palette: { base: foot, stem, top: of(L + 0.13, C * 1.05, h + 8), disc: of(leafy ? L + 0.2 : aL, leafy ? C : aC, leafy ? h + 22 : aH), throat: core, rim: e.kind === 'fungus' ? of(aL + 0.05, aC * 0.95, aH) : of(clamp(aL + 0.1, 0.78, 0.94), aC * 0.68, aH + 9 * side), tip: of(0.92, 0.07, aH + 40 * side), thread: of(0.95, 0.03, h + 30), glow: of(0.87, 0.15, lit), glow2: of(0.85, 0.15, h + 180 - 25 * side) } }
}

/** A fruit tree shows its fruit: take the colour of the fruit on the table where the table has it. */
function ripe(e) { if (KNOWN[e.name]) return { ...e, accent: KNOWN[e.name] }; if (e.kind === 'produce' || !e.traits.includes('Y')) return e; const f = open().list.find(x => x.kind === 'produce' && fold(x.latin).split(' ').slice(0, 2).join(' ') === fold(e.latin).split(' ').slice(0, 2).join(' ')); return f?.accent ? { ...e, accent: lch(f.leaf)[1] > lch(f.accent)[1] * 1.25 ? f.leaf : f.accent } : e }

const about = f => f.about.replace(/\s+/g, ' ').split(/(?<=[.!?]) /)[0]
const a = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s, m = h => (h < 0.1 ? `${Math.max(1, Math.round(h * 100))} cm` : h < 1 ? `${Math.round(h * 20) * 5} cm` : h < 10 ? `${+h.toFixed(1)} m` : `${Math.round(h)} m`)
const HABITS = { W: 'a weeping crown', U: 'a flat, umbrella crown', C: 'a narrow column', P: 'a cone', T: 'level tiers', G: 'buttressed feet', R: 'roots that come down from its limbs', Z: 'a swollen trunk', M: 'many stems', S: 'a broad crown', X: 'a wind-bent trunk' }

/**
 * The alien twin of an Earth plant.
 * twinOf(name, { seed: another individual of the same twin, star: the light it grows under in kelvin (2,500 red dwarf .. 12,000 blue star) })
 * -> { genome, name, family, earth: { name, latin, kind, height, asked }, why, confidence 0..1, how: 'exact'|'latin'|'genus'|'word'|'spelling'|'guess' }
 * Same name, same twin, always. Give genome to grow() or createPlant().
 */
export function twinOf(name, { seed = 0, star = 0 } = {}) {
  const hit = find(name); if (!hit) return null
  const e = hit.e, to = e ? familyFor(e) : { ...hit.rule, near: 0.8 }, f = FAMILIES.get(to.family); if (!f) throw new Error(`No family "${to.family}" for ${name}`)
  const id = hit.rename || !e ? fold(name) : fold(e.latin) + (e.kind === 'produce' ? '' : '') + '/' + fold(e.name), kin = f.kin && to.family.startsWith('kin')
  // Two dice: one for the genus, one for the species. Cousins share the first.
  const G = new Rng('genus:' + (e?.genus ?? to.family) + ':' + to.family), S = new Rng('twin:' + id + ':' + seed), n = 1 + Math.floor(S.next() * 1e6), genes = {}
  const base = resolve({ family: to.family, seed: 1 + Math.floor(G.fork('seed').next() * 1e6) }), mine = resolve({ family: to.family, seed: n })
  for (const [k, [lo, hi]] of Object.entries(f.genes)) if (k in base.genes && lo !== hi) genes[k] = mix(base.genes[k], mine.genes[k], 0.42)
  const partial = { family: to.family, seed: n, genes, hue: 0, skin: base.skin === 'banded' && G.fork('skin').chance(0.3) ? 'banded' : 'plain' }
  for (const k of ['form', 'stem', 'cover', 'tip', 'growth', 'roots']) partial[k] = base[k]
  // Lava, frost, bubbles and stray fruit are the luck of a random seed. A twin has none: they would hide who it is.
  for (const k of [...MATTER, 'fruit']) if (!f.genes[k]) genes[k] = 0
  const kept = [], turned = []
  // Size: its own, a little generous, inside what the family can carry.
  const real = e?.height, [lo, hi] = f.height, h = real ? clamp(real * (real < 0.3 ? 1.5 : 1.15) * S.range(0.92, 1.1), lo * (real < 0.3 ? 0.7 : 0.5), hi * 1.1) : mine.height; partial.height = +h.toFixed(2)
  if (kin) {
    const o = to.kin?.e, g = f.genes, set = (k, v, w = 0.12) => { genes[k] = clamp(v * S.range(1 - w, 1 + w), k === 'droop' ? -1 : 0.02, 1) }
    genes.alien = clamp(G.fork('alien').range(0.36, 0.52) + S.range(-0.04, 0.04)); genes.leafAmount = G.fork('amount').range(0.45, 0.8); genes.kinCoil = G.fork('coil').range(0.1, 0.6)
    genes.leafAlien = G.fork('leaf').int(1, 7) + 0.5; genes.kinBark = G.fork('bark').pick([0.5, 1.5, 2.5, 3.5, 5.5]); genes.kinLeaves = 0.5; genes.coverDensity = S.range(1, 1.25)
    const fruity = /[Y]/.test(e?.traits ?? '') ; genes.kinHang = fruity ? 4.5 : G.fork('hang').pick([0.5, 0.5, 1.5, 2.5, 3.5]); genes.hang = fruity ? 0.8 : genes.hang
    if (e?.spread) set('spread', e.spread); if (e?.traits.includes('W') && !o?.traits.includes('W')) genes.droop = Math.max(genes.droop ?? 0, 0.55); if (o && LEAF[e.form] !== undefined && LEAF[o.form] !== undefined && e.form !== o.form) genes.leafType = LEAF[e.form] + 0.5
    if (LEAF[e?.form] !== undefined) kept.push(`${LEAVES[LEAF[e.form]]} leaves`); const shape = [...'WUCPTGRZMS'].find(c => e?.traits.includes(c)); if (shape) kept.push(HABITS[shape])
  } else if (e?.traits.includes('W') && f.genes.droop) genes.droop = Math.max(genes.droop, f.genes.droop[1] * 0.85)
  Object.assign(genes, to.genes); Object.assign(partial, to.parts)
  if (e) { const p = pigment(ripe(e), G.fork('pigment'), S.fork('own'), star); partial.palette = p.palette
    // A kin tree mixes its species' Earth green into the palette (src/kin/build.js), and green with violet is grey: ask for enough to land on the colour meant.
    const own = kin && FAMILIES.get(to.family).kin && open().kin.find(k => k.family === to.family)?.e; if (own?.leaf) { const k = 0.25 + 0.7 * genes.alien, L = hex(own.leaf), T = hex(own.accent ?? own.leaf), un = (key, c) => { const w = lin2lab(hex(p.palette[key])), g = lin2lab(c); p.palette[key] = toHex(lab2lin([0, 1, 2].map(i => (w[i] - g[i] * (1 - k)) / k))) }; un('top', L); un('disc', blend(L, T, 0.5)); un('rim', T) }
    const fruit = ripe(e).accent, col = fruit && !p.green ? colourName(fruit) : null; if (col) kept.push(`${col} ${e.kind === 'tree' && !/bloom|raceme|silk|flame/.test(e.form) ? (e.traits.includes('Y') ? 'fruit' : 'leaf tips') : ['fungus', 'reef', 'lichen', 'moss', 'marine'].includes(e.kind) ? 'colouring' : e.kind === 'crop' || e.kind === 'produce' || e.kind === 'berry' ? 'colour' : 'flowers'}`); if (!['fungus', 'reef', 'lichen'].includes(e.kind)) turned.push(star ? `its leaves are the colour that suits a ${star < 4000 ? 'red dwarf' : star < 6500 ? 'yellow sun' : 'blue star'}` : `its green has gone ${p.word}, as in every ${cap(e.genus)} there`) }
  else partial.palette = inventPalette(G.fork('pigment'))
  for (const k in genes) genes[k] = +genes[k].toFixed(3)
  const genome = resolve(partial), sure = clamp(hit.sure * (e ? mix(0.6, 1, to.near) : 0.9)), who = hit.rename ? cap(String(name).trim()) : e?.name ?? cap(String(name).trim())
  const whole = e && !hit.rename ? `${who}${e.latin !== e.name ? ` (${e.latin})` : ''}` : who
  const why = [`${hit.said ? cap(hit.said) + '. ' : ''}${whole} has its twin among the ${f.name}${to.kin && !to.kin.same && to.near < 0.95 && e ? `, our answer to the ${to.kin.e.name}, which is the nearest tree we grow by leaf, habit and size` : ''}.`, kept.length || real ? `It keeps ${list([real && Math.abs(Math.log(h / real)) < 0.7 ? `its size (about ${m(h)})` : null, ...kept].filter(Boolean)) || 'its way of life'}${turned.length ? '; ' + turned.join(', ') : ''}.` : '', about(f)].filter(Boolean).join(' ')
  return { genome, name: genome.name.common, family: f.id, familyName: f.name, earth: { name: who, latin: hit.rename ? null : e?.latin ?? null, kind: e?.kind ?? null, height: real ?? null, like: hit.rename && e ? e.name : null, asked: String(name) }, why, confidence: +sure.toFixed(2), how: hit.how }
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1), list = l => (l.length < 2 ? l[0] ?? '' : l.slice(0, -1).join(', ') + ' and ' + l.at(-1))
function colourName(c) { const [L, C, H] = lch(c); if (C < 0.035) return L > 0.85 ? 'white' : L > 0.5 ? 'pale' : 'dark'; const n = [[20, 'pink'], [38, 'red'], [58, L < 0.55 ? 'brown' : 'orange'], [85, L < 0.55 ? 'brown' : L > 0.88 && C < 0.09 ? 'cream' : 'golden'], [112, L > 0.9 && C < 0.09 ? 'cream' : 'yellow'], [160, 'green'], [215, 'teal'], [285, 'blue'], [320, 'purple'], [345, 'violet pink'], [361, 'pink']].find(([h]) => H < h)[1]; return n === 'pink' && L < 0.6 && C > 0.15 ? 'crimson' : n }

/** For describe() (src/engines/describe.js): describe.names.push(twinName) and an Earth plant named in a description finds its twin. null unless we are sure of the plant. */
export const twinName = (text, seed = 0) => { const t = twinOf(text, { seed }); return t && t.how !== 'guess' && t.how !== 'spelling' && t.confidence >= 0.7 ? t.genome : null }

/** Earth names that start with or contain the text, best first: [{ name, latin }]. For a search box. */
export function suggestEarth(text, n = 8) {
  const B = open(), q = fold(text); if (!q) return []
  const out = [], seen = new Set(), add = e => { if (e && !seen.has(e)) { seen.add(e); out.push(e) } }, alias = ALSO[q] ?? ALSO[single(q)]; if (alias) add(B.byName.get(fold(alias)))
  const rank = e => { const x = fold(e.name), l = fold(e.latin); return x === q ? 0 : x.startsWith(q) ? 1 : x.includes(' ' + q) ? 2 : l.startsWith(q) ? 3 : l.includes(' ' + q) ? 4 : x.includes(q) ? 5 : 9 }
  for (const [, e] of B.list.map(e => [rank(e) - score(e) * 0.08, e]).filter(([r, e]) => rank(e) < (q.length < 3 ? 3 : 9)).sort((x, y) => x[0] - y[0])) { add(e); if (out.length >= n) break }
  return out.slice(0, n).map(e => ({ name: e.name, latin: e.latin }))
}
/** Plants to look at next: the same genus first, then others of the same family of ours, then the same kind. [{ name, latin, close }] */
export function cousinsOf(name, n = 8) {
  const B = open(), hit = find(name), e = hit?.e; if (!e) return []
  const r = new Rng('cousins:' + fold(e.name)), near = (B.byGenus.get(e.genus) ?? []).filter(x => x !== e && x.kind !== 'produce'), fam = familyFor(e).family, out = near.slice(0, n).map(x => ({ e: x, close: 'genus' }))
  const more = B.list.filter(x => x !== e && x.kind === e.kind && x.genus !== e.genus).map(x => [r.next(), x]).sort((x, y) => x[0] - y[0]).slice(0, 260).map(x => x[1])
  for (const x of more) { if (out.length >= n) break; if (familyFor(x).family === fam) out.push({ e: x, close: 'family' }) } for (const x of more) { if (out.length >= n) break; if (!out.some(o => o.e === x)) out.push({ e: x, close: 'kind' }) }
  return out.slice(0, n).map(({ e: x, close }) => ({ name: x.name, latin: x.latin, close }))
}
/** Every Earth plant the table knows: [{ name, latin, kind }]. */
export const earthPlants = () => open().list.map(e => ({ name: e.name, latin: e.latin, kind: e.kind }))
