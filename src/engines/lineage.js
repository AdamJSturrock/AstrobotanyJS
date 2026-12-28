// Breeding as a layer for games, on top of cross() and splice(). A lineage holds founders and their descendants. Each plant has a
// genome anyone can grow, and beside it a small genotype of two alleles per trait, one from each parent, so a trait can skip a
// generation and come back. Everything follows from the founders and the seeds: a server can grow the same family tree and check it.
import { clamp, mix } from '../core/math.js'
import { hex, toHex, tune } from '../core/color.js'
import { inventPalette, PALETTES } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { cross, genesOf, resolve } from '../genome.js'
import { recipeOf, splice } from './chimera.js'
import { distance, measure } from './novelty.js'

const r3 = x => +x.toFixed(3), PAINT = ['base', 'stem', 'top', 'disc', 'throat', 'rim', 'tip', 'thread', 'glow', 'glow2']
const up = (g, k, v) => { if (k in g) g[k] = r3(Math.max(g[k], v)) }

/**
 * The traits a line can carry. how: 'dominant' shows with one allele, 'half' shows half as strongly with one as with two,
 * 'recessive' only shows with two. wild: how common the allele is among founders. read(genome): how strongly a founder shows it, 0..1.
 * put(genes, strength, plant): turn it on. Add your own: TRAITS.mine (BREED_TRAITS from the index) = {...}, before any lineage is made, and the same on your server.
 */
export const TRAITS = {
  thorned: { name: 'Thorned', say: 'thorns up every stem', how: 'dominant', wild: 0.07, read: g => g.thorns, put: (g, s) => { up(g, 'thorns', s); up(g, 'thornLength', 1.2) } },
  veined: { name: 'Lit veins', say: 'light running in its veins', how: 'dominant', wild: 0.16, read: g => (g.veins ?? 0) > 0.6 ? g.veins : 0, put: (g, s) => { up(g, 'veins', s); up(g, 'run', 0.7) } },
  shy: { name: 'Shy', say: 'flinches and shuts at a touch', how: 'dominant', wild: 0.08, read: g => (g.shy ?? 0) > 0.95 ? 0.8 : 0, put: (g, s) => { up(g, 'shy', 0.9 + s * 0.8); up(g, 'shut', s * 0.8); up(g, 'whole', 0.4) } },
  restless: { name: 'Restless', say: 'never holds still', how: 'dominant', wild: 0.09, read: g => (g.restless ?? 0) > 0.9 ? 0.8 : 0, put: (g, s) => { up(g, 'restless', 0.7 + s * 0.7); up(g, 'wave', s * 0.7) } },
  molten: { name: 'Ember blood', say: 'a crust split over lava', how: 'half', wild: 0.02, read: g => g.molten, put: (g, s) => up(g, 'molten', s) },
  frost: { name: 'Rime', say: 'frost that never melts', how: 'half', wild: 0.025, read: g => g.frost, put: (g, s) => up(g, 'frost', s) },
  crystal: { name: 'Crystal', say: 'crystals grown through its skin', how: 'half', wild: 0.025, read: g => g.crystal, put: (g, s) => { up(g, 'crystal', s); up(g, 'facets', s * 0.5) } },
  pearl: { name: 'Pearl', say: 'an oil-film sheen', how: 'half', wild: 0.04, read: g => g.iridescence, put: (g, s) => up(g, 'iridescence', s) },
  bubbly: { name: 'Froth', say: 'a coat of bubbles', how: 'half', wild: 0.025, read: g => g.bubbly, put: (g, s) => up(g, 'bubbly', s) },
  dewy: { name: 'Dew', say: 'wet, and hung with drops', how: 'half', wild: 0.04, read: g => g.wet, put: (g, s) => up(g, 'wet', s) },
  ghost: { name: 'Ghost', say: 'no colour but its light', how: 'recessive', wild: 0.07, read: () => 0, put: (g, s, p) => { p.palette = bleach(p.palette); if (p.coat) p.coat = bleach(p.coat) } },
  ink: { name: 'Ink', say: 'black to the tips, lit from inside', how: 'recessive', wild: 0.07, read: () => 0, put: (g, s, p) => { p.palette = ink(p.palette); if (p.coat) p.coat = ink(p.coat); up(g, 'veins', 0.7); up(g, 'run', 0.8) } },
  dwarf: { name: 'Dwarf', say: 'half the size, all the plant', how: 'recessive', wild: 0.1, read: () => 0, put: (g, s, p) => { p.height *= 0.5; up(g, 'tipSize', 1.15) } },
  giant: { name: 'Giant', say: 'half as big again', how: 'recessive', wild: 0.08, read: () => 0, put: (g, s, p) => { p.height *= 1.55 } },
  maze: { name: 'Maze skin', say: 'a labyrinth drawn on its skin', how: 'recessive', wild: 0.08, read: g => (g.turing ?? 0) > 0.3 ? g.turing : 0, put: (g, s) => up(g, 'turing', 0.85) },
  glasswing: { name: 'Glasswing', say: 'clear enough to see into', how: 'recessive', wild: 0.07, read: g => (g.xray ?? 0) > 0.3 ? g.xray : 0, put: (g, s) => up(g, 'xray', 0.75) },
  starlit: { name: 'Starlit', say: 'winking lights from foot to crown', how: 'recessive', wild: 0.09, read: g => (g.spark ?? 0) > 0.75 && (g.dots ?? 0) > 0.6 ? 1 : 0, put: (g, s) => { up(g, 'spark', 1); up(g, 'dots', 0.9); up(g, 'ring', 0.7) } },
  heart: { name: 'Second heart', say: 'a beat you can see', how: 'recessive', wild: 0.09, read: g => (g.beat ?? 0) > 0.75 && (g.throb ?? 0) > 0.4 ? 1 : 0, put: (g, s) => { up(g, 'beat', 0.9); up(g, 'throb', 0.8); up(g, 'tempo', 0.4) } },
  mossback: { name: 'Mossback', say: 'a garden of small plants riding on it', how: 'recessive', wild: 0.07, read: g => (g.epibiont ?? 0) > 0.3 ? g.epibiont : 0, put: (g, s) => up(g, 'epibiont', 0.85) },
  square: { name: 'Square-cut', say: 'square limbs that turn at right angles', how: 'recessive', wild: 0.05, read: g => (g.square ?? 0) > 0.5 && (g.angles ?? 0) > 0.4 ? 1 : 0, put: (g, s) => { up(g, 'square', 0.85); up(g, 'angles', 0.75) } },
}
/** Rarest last. at: the least score that earns it (see rarityOf). */
export const TIERS = [{ name: 'Common', at: 0 }, { name: 'Uncommon', at: 6 }, { name: 'Rare', at: 10 }, { name: 'Epic', at: 15 }, { name: 'Legendary', at: 21 }, { name: 'Mythic', at: 28 }]

// ---- colour ---------------------------------------------------------------------------------------------------------------------
const colours = g => { const p = typeof g.palette === 'string' ? PALETTES[g.palette] : g.palette, o = {}; for (const k of PAINT) o[k] = g.hue ? toHex(tune(hex(p[k] ?? p.disc), 0, 1, g.hue)) : p[k] ?? p.disc; return o }
const LIGHT = { base: 0.58, stem: 0.74, top: 0.84, disc: 0.95, throat: 0.8, rim: 0.97, tip: 0.97, thread: 0.98 }, DARK = { base: 0.07, stem: 0.13, top: 0.19, disc: 0.25, throat: 0.12, rim: 0.42, tip: 0.6, thread: 0.7 }
const wash = (p, to, c) => { const o = { ...p }; for (const k in to) { const L = 0.2126 * hex(p[k])[0] + 0.7152 * hex(p[k])[1] + 0.0722 * hex(p[k])[2]; o[k] = toHex(tune(hex(p[k]), to[k] - Math.cbrt(L), c)) } return o }
const bleach = p => wash(p, LIGHT, 0.16), ink = p => wash(p, DARK, 0.45)
/** Stems from one parent and heads from the other, each keeping its own light, so both can be read off the child at a glance. */
const paintFrom = (body, head) => ({ base: body.base, stem: body.stem, top: body.top, disc: head.disc, throat: head.throat, rim: head.rim, tip: head.tip, thread: head.thread, glow: head.glow, glow2: body.glow })

// ---- inheritance ----------------------------------------------------------------------------------------------------------------
const strongOf = id => new Rng('dominance:' + id).next() // some kinds impose their body more than others, always the same ones
const bare = g => { const { name, world, ...rest } = g; return rest }

/** Only what a seed alone would not give back, so a founder saves as { family, seed } unless its dials were turned. */
function brief(g) {
  const from = g.hybrid || !FAMILIES.has(g.family) ? null : resolve({ family: g.family, seed: g.seed }), o = { family: g.family, seed: g.seed }; if (!from) return bare(g)
  for (const [k, v] of Object.entries(bare(g))) if (k !== 'genes' && JSON.stringify(v) !== JSON.stringify(from[k])) o[k] = v
  for (const [k, v] of Object.entries(g.genes)) if (v !== from.genes[k]) (o.genes ??= {})[k] = v
  return o
}

/** The founders one plant hands on: a spliced plant is already a cross of two kinds. */
function kindsOf(g) { return g.hybrid && FAMILIES.has(g.hybrid.a) && FAMILIES.has(g.hybrid.b) ? [{ family: g.hybrid.a, seed: g.seed }, { family: g.hybrid.b, seed: g.seed + 17 }] : FAMILIES.has(g.family) ? [bare(g), bare(g)] : null }

function founderGenes(g, rng) {
  const o = {}
  for (const [id, t] of Object.entries(TRAITS)) {
    const s = clamp(+(t.read(g.genes) ?? 0) || 0), r = rng.fork(id), carries = r.chance(2 * t.wild)
    // What a founder shows it has two of when it takes two to show. A hidden allele can only be a recessive one: anything else would be seen.
    o[id] = t.how === 'recessive' ? s ? [1, 1] : [carries ? 1 : 0, 0] : s > 0.12 ? t.how === 'half' ? [r3(s), r3(s)] : [r3(s), r.chance(0.35) ? r3(s) : 0] : [0, 0]
  }
  return o
}
const show = (t, [a, b]) => t.how === 'dominant' ? Math.max(a, b) : t.how === 'half' ? (a + b) / 2 : Math.min(a, b)

/** What a kind can lend a cross: the heads, coat and second growth that are truly its own. */
const LENT = new Map()
function lends(id) {
  if (!LENT.has(id)) {
    const r = recipeOf(id), top = k => Object.entries(r.slots[k]).filter(([n]) => n !== 'none' && n !== 'bare').sort((a, b) => b[1] - a[1])[0], own = (k, sure) => { const t = top(k); return t && (r.explicitSlots[k] || t[1] >= sure) ? t[0] : null }
    const o = { organ: own('organ', 10), cover: own('covering', 12), growth: own('growth', 10) }, mark = r.explicitSlots.covering && Object.keys(r.slots.covering).length === 1 && !!o.cover && !/^(leafy|shoots|buds|vinery)$/.test(o.cover) // a kind that always wears the same coat is known by it: a weeper by its curtain
    LENT.set(id, { ...o, mark, worth: mark ? 0.08 : o.organ ? 1 : o.cover ? 0.35 : 0.05 })
  }
  return LENT.get(id)
}

/** Turn a genotype into a genome. stock: the founders' plain genomes its alleles point at. Uses cross() within a family, splice() between two. */
function express(gt, stock, seed, F) {
  const rng = new Rng('express:' + seed), [i, j] = gt.kind, A = stock[i], B = stock[j]
  let g, lead = null
  if (A.family === B.family) g = i === j ? resolve({ ...A, name: undefined }) : cross(resolve(A), resolve(B), seed)
  else {
    // The body of one, the heads of the other. Who gives what: a kind with heads of its own to lend is likelier to lend them.
    const la = lends(A.family), lb = lends(B.family), r = rng.fork('lead'), wa = lb.worth * (0.3 + strongOf(A.family)), wb = la.worth * (0.3 + strongOf(B.family)); lead = r.chance(wa / (wa + wb)) ? 'a' : 'b'
    const other = lead === 'a' ? 'b' : 'a', gift = lead === 'a' ? lb : la, coat = gift.cover && (gift.mark || !gift.organ || r.chance(0.55)), L = lead === 'a' ? resolve(A) : resolve(B)
    g = splice(resolve(A), resolve(B), seed, { mode: 'graft', blend: lead === 'a' ? r.range(0.25, 0.42) : r.range(0.58, 0.75), slots: { skeleton: lead, stem: lead, roots: lead, covering: coat ? other : lead, organ: other, growth: gift.growth ? other : lead } })
    // Its body is this parent's own, not just one its kind could have had.
    g = { ...g, form: L.form, stem: L.stem, roots: L.roots, skin: L.skin, ...(coat ? {} : { cover: L.cover }), hybrid: { ...g.hybrid, bred: true }, ...(gift.organ ? { tip: gift.organ } : {}), ...(coat ? { cover: gift.cover } : {}) }
  }
  const paint = gt.paint.map(k => typeof k === 'number' ? colours(stock[k]) : inventPalette(new Rng(k))), turn = rng.fork('paint').chance(lead === 'a' ? 0.85 : lead === 'b' ? 0.15 : 0.5) ? [0, 1] : [1, 0] // whoever gives the heads mostly gives their colour too
  // Where the body is a parent's own build, it wears one parent's colours and what is grafted on wears the other's (hybrid.coat). Elsewhere one palette holds both.
  const two = gt.paint[0] !== gt.paint[1], grafts = lead && FAMILIES.get(g.hybrid.slots.skeleton === 'a' ? A.family : B.family).build
  const plant = { palette: !two ? paint[0] : grafts ? paint[turn[0]] : paintFrom(paint[turn[0]], paint[turn[1]]), coat: two && grafts ? paint[turn[1]] : null, height: 2 ** ((gt.size[0] + gt.size[1]) / 2 + rng.fork('size').gauss() * 0.09) }, genes = { ...g.genes }, traits = []
  // Matter is inherited trait by trait, so what the blend of dials left behind is cleared first.
  for (const k of ['molten', 'frost', 'crystal', 'iridescence', 'bubbly', 'wet', 'thorns']) { const G = genesOf(FAMILIES.get(g.family))[k]; if (k in genes && !G?.set) genes[k] = 0 }
  const seen = Object.entries(TRAITS).map(([id, t]) => [id, t, show(t, gt.traits[id])]).filter(x => x[2] > 0.08), has = id => seen.some(x => x[0] === id)
  for (const [id, t, s] of seen) {
    if (id === 'ink' && has('ghost') || id === 'dwarf' && has('giant')) continue // a ghost has no ink to show; two sizes settle for the larger
    t.put(genes, s, plant); traits.push({ id, name: t.name, say: t.say, how: t.how, strength: r3(s) })
  }
  // A close cross pays for it: smaller, barer, slower. Two far kinds gain a little.
  const vigour = 1 - F * 0.9 + (A.family !== B.family && !F ? 0.08 : 0)
  if (F > 0.05) for (const k of ['coverDensity', 'tipCount', 'restless', 'run']) if (k in genes && genesOf(FAMILIES.get(g.family))[k]) genes[k] = r3(genes[k] * (1 - F * 0.8))
  const fam = FAMILIES.get(g.family), [lo, hi] = g.hybrid ? [0.3, 14] : [fam.height[0] * 0.4, fam.height[1] * 1.6]
  const out = resolve({ ...g, ...(plant.coat ? { hybrid: { ...g.hybrid, coat: plant.coat } } : {}), name: undefined, seed, palette: plant.palette, hue: 0, height: +clamp(plant.height * vigour, lo, hi).toFixed(2), genes })
  return { genome: out, traits }
}

/** One child's genotype: one allele of each pair from each parent, with the odd slip. */
function inherit(a, b, seed) {
  const rng = new Rng('inherit:' + seed), take = (pair, k) => pair[rng.fork(k).chance(0.5) ? 0 : 1], m = rng.fork('mutate'), sports = []
  const kind = [take(a.kind, 'kind:a'), take(b.kind, 'kind:b')], paint = [take(a.paint, 'paint:a'), take(b.paint, 'paint:b')], size = [take(a.size, 'size:a'), take(b.size, 'size:b')].map((x, i) => r3(x + (m.fork('size' + i).chance(0.06) ? m.fork('step' + i).gauss() * 0.5 : 0)))
  if (m.fork('paint').chance(0.02)) { paint[m.fork('side').chance(0.5) ? 0 : 1] = 'sport:' + seed; sports.push('colour') }
  const traits = {}
  for (const [id, t] of Object.entries(TRAITS)) traits[id] = [a, b].map((p, i) => {
    let x = take(p.traits[id], id + i); const r = m.fork(id + i)
    if (t.how === 'half' && x && r.chance(0.12)) x = r3(clamp(x + r.gauss() * 0.25, 0.1, 1)) // grows stronger or weaker down the line
    else if (r.chance(x ? 0.004 : 0.0025)) { x = x ? 0 : t.how === 'half' ? 0.6 : 1; if (x) sports.push(id) }
    return x
  })
  return { gt: { kind, paint, size, traits }, sports }
}

// ---- rarity ---------------------------------------------------------------------------------------------------------------------
// What plants usually measure like: behaviour vectors (see measure() in novelty.js) of founders across the families, and how far apart such plants are.
const USUAL = [[0.49,0.67,0.64,0.68,0.26,0.88,0.45,0.61],[0.53,0.74,0.45,0.53,0.7,0.22,0.43,0.48],[0.47,0.57,0.45,0.66,0.82,1,0.45,0.52],[0.39,0.93,1,0.56,0.78,0.4,0.25,0.62],[0.63,0.52,0.37,0.37,0.72,0.07,0.43,0.81],[0.37,0.57,0.43,0.55,0.36,0.09,0.28,0.47],[0.43,0,0.14,0.28,0.41,0.27,0.27,0.54],[0.37,0.35,0.29,0.5,0.46,0.83,0.35,0.54],[0.32,0,1,0.46,0.82,0.1,0.38,0.37],[0.55,0.22,0.57,0.43,0.82,0.19,0.55,0.47],[0.33,0.8,1,0.52,0.31,1,0.38,0.55],[0.44,0.44,0.91,0.84,0.5,0.41,0.45,0.32],[0.38,0.44,0.87,0.55,0.47,0.4,0.58,0.42],[0.63,0.44,0.76,0.64,0.36,1,0.49,0.47],[0.54,0.22,0.14,0.62,0.67,0.93,0.48,0.47],[0.51,0.74,1,0.56,0.38,0.32,0.55,0.58],[0.42,0.77,0.78,0.6,0.58,0.59,0.39,0.45],[0.47,0.8,0.77,0.36,0.67,0.12,0.45,0.56],[0.67,0.74,0.78,0.65,0.54,0.23,0.6,0.43],[0.7,0.52,0.75,0.57,0.69,0.31,0.42,0.66],[0.62,0.52,0.37,0.44,0.37,0.56,0.49,0.48],[0.61,0.77,0,0.52,0.35,0.35,0.42,0.52],[0.57,0.35,0.29,0.4,0.28,1,0.45,0.5],[0.58,0,0,0.65,0.55,0.77,0.51,0.48],[0.51,0,0,0.6,0.22,0.8,0.39,0.38],[0.15,0,0,0.66,0.19,0.81,0.41,0.32],[0.38,0.62,0.4,0.62,0.86,0.92,0.41,0.36],[0.35,0.87,0.64,0.72,0.32,0.82,0.45,0.67],[0.51,0.44,0.58,0.7,0.84,0.28,0.42,0.41],[0.48,0.7,0.64,0.76,0.24,0.11,0.56,0.64],[0.7,0.35,0.74,0.34,0.38,1,0.41,0.43],[0.59,0.22,0.47,0.52,0.67,1,0.59,0.53],[0.54,0.57,0.4,0.5,0.65,0.39,0.27,0.5],[0.56,0,0.43,0.68,0.22,0.67,0.47,0.3],[0.38,0.35,0.64,0.73,0.12,0.51,0.45,0.39],[0.44,0.57,0.58,0.39,0.31,0.17,0.61,0.3],[0.55,0,0,0.31,0.64,0.5,0.33,0.55],[0.45,0,0,0.33,0.51,0.17,0.31,0.54],[0.57,0,0,0.68,0.61,0.03,0.54,0.59],[0.53,0.52,1,0.49,0.32,0.15,0.51,0.69],[0.5,0,0,0.44,0.35,0.73,0.46,0.51],[0.72,0.35,0,0.31,0.44,0.05,0.26,0.48],[0.54,0.57,0,0.6,0.52,0.07,0.32,0.56],[0.53,0,0,0.7,0.64,0.14,0.47,0.56],[0.61,0.52,0,0.52,0.7,0.04,0.4,0.42],[0.31,0.35,0,0.71,0.15,0.44,0.4,0.3],[0.49,0.35,0,0.89,0.4,0.55,0.53,0.43],[0.52,0,0,0.42,0.39,0.15,0.37,0.52],[0.58,0.52,0,0.77,0.48,0.72,0.39,0.52],[0.43,0.52,0,0.56,0.64,0.25,0.48,0.53]]
const SPREAD = [0.3369,0.3634,0.3822,0.3956,0.4016,0.4287,0.4587,0.4895,0.5299,0.5902]
/** How unlike the usual plant this one measures, 0..1: the share of ordinary plants that sit closer to the crowd than it does. */
export function noveltyScore(vector) {
  if (!USUAL.length) return 0
  const near = USUAL.map(v => distance(vector, v)).sort((a, b) => a - b).slice(0, 4).reduce((a, x) => a + x, 0) / 4
  let i = 0; while (i < SPREAD.length && near > SPREAD[i]) i++
  return clamp((i + (i < SPREAD.length ? clamp((near - (SPREAD[i - 1] ?? 0)) / Math.max(1e-6, SPREAD[i] - (SPREAD[i - 1] ?? 0))) : 0)) / SPREAD.length)
}
/** The odds of seeing a plant's traits together on a wild one, in halvings: 10 is one in a thousand. */
export const oddsOf = traits => r3(traits.reduce((n, t) => { const T = TRAITS[t.id]; return T ? n - Math.log2(T.how === 'recessive' ? T.wild ** 2 : 1 - (1 - T.wild) ** 2) : n }, 0))
/** { tier, name, score, odds, novelty }. Grows the plant coarsely to measure it (tens of ms); the same plant always scores the same. */
export function rarityOf(plant) {
  const novelty = r3(noveltyScore(measure(plant.genome, { detail: 0.1 }).vector)), odds = oddsOf(plant.traits) + (plant.sports?.length ? 5 : 0), score = r3(odds + novelty * 6 + (plant.gen ? Math.min(2, plant.gen * 0.25) : 0))
  let tier = 0; while (tier < TIERS.length - 1 && score >= TIERS[tier + 1].at) tier++
  return { tier, name: TIERS[tier].name, score, odds: r3(odds), novelty }
}

// ---- the lineage ----------------------------------------------------------------------------------------------------------------
/**
 * createLineage({ seed, limit, save }) -> lineage. seed: a whole game's luck. limit: how related parents may be before they refuse
 * (0.25 is brother and sister). save: what toJSON() gave; the whole tree is bred again from it, in a few ms a plant.
 */
export function createLineage({ seed = 1, limit = 0.3, save = null } = {}) {
  if (save) ({ seed, limit } = save)
  const plants = new Map(), stock = [], kin = new Map(), litters = new Map(), kept = new Set(), rare = new Map()
  const book = { traits: {}, kinds: {}, tiers: {}, born: 0 }
  let next = 1
  const get = p => { const q = plants.get(typeof p === 'object' ? p?.id : p); if (!q) throw new Error(`No such plant in this lineage: ${typeof p === 'object' ? p?.id : p}`); return q }
  const note = p => { for (const t of p.traits) book.traits[t.id] ??= p.id; for (const k of p.kinds) book.kinds[k] ??= p.id; book.born++; return p }
  const put = p => { plants.set(p.id, p); p.id >= next && (next = p.id + 1); return note(p) }
  const make = (id, gt, genome, traits, more) => {
    const secret = Object.entries(TRAITS).filter(([k, t]) => t.how === 'recessive' && Math.max(...gt.traits[k]) && !traits.some(x => x.id === k)).map(([k]) => k)
    return { id, name: genome.name.common, latin: genome.name.latin, genome, traits, secret, kinds: [...new Set(gt.kind.map(i => stock[i].family))], genotype: gt, ...more }
  }

  /** How related two plants are: the chance that the same allele, drawn from each, is the same one handed down. Brother and sister 0.25. */
  function kinship(a, b) {
    a = get(a); b = get(b)
    if (a.id === b.id) return r3((1 + a.inbred) / 2)
    const key = a.id < b.id ? a.id + ':' + b.id : b.id + ':' + a.id; if (kin.has(key)) return kin.get(key)
    // Go up from the younger one: an older plant cannot be its descendant.
    const [old, young] = a.id < b.id ? [a, b] : [b, a], k = young.parents ? (kinship(young.parents[0], old) + kinship(young.parents[1], old)) / 2 : 0
    kin.set(key, k); return k
  }
  function found(genome, { id = next } = {}) {
    const g = resolve(genome), kinds = kindsOf(g); if (!kinds) throw new Error('A lineage starts from a plant of a family, or from two spliced. Named and grammar plants have no parents to take after.')
    const at = stock.length, gt = { kind: [at, at], paint: [at, at], size: [r3(Math.log2(g.height)), r3(Math.log2(g.height))], traits: founderGenes(g, new Rng(`founder:${seed}:${at}:${rootOf(g.family)}:${g.seed}`)) }
    // A spliced founder brings two kinds, but one coat of colours: its own.
    stock.push(kinds[0].genes ? kinds[0] : { ...resolve(kinds[0]), palette: g.palette, hue: g.hue })
    if (kinds[0].family !== kinds[1].family) { stock.push({ ...resolve(kinds[1]), palette: g.palette, hue: g.hue }); gt.kind = [at, at + 1] }
    const traits = Object.entries(TRAITS).map(([k, t]) => ({ id: k, name: t.name, say: t.say, how: t.how, strength: r3(show(t, gt.traits[k])) })).filter(t => t.strength > 0.12)
    return put(make(id, gt, g, traits, { gen: 0, parents: null, seed: g.seed, inbred: 0, sports: [], from: at }))
  }
  function canBreed(a, b) {
    a = get(a); b = get(b); const k = kinship(a, b)
    return a.id === b.id ? { ok: false, kinship: k, why: 'It needs another plant.' } : k > limit ? { ok: false, kinship: k, why: 'Too closely related: nothing would set seed. Bring in new blood.' } : { ok: true, kinship: k, why: k >= 0.25 ? 'Brother and sister: the seedlings will be small.' : k > 0.1 ? 'Related: hidden traits are likelier, and so are weak seedlings.' : '' }
  }
  function bear(a, b, s, id = next) {
    a = get(a); b = get(b); const F = kinship(a, b), { gt, sports } = inherit(a.genotype, b.genotype, s), { genome, traits } = express(gt, stock, s, F)
    return put(make(id, gt, genome, traits, { gen: Math.max(a.gen, b.gen) + 1, parents: [a.id, b.id], seed: s, inbred: F, sports }))
  }
  /** breed(a, b, { count = 4, seed }) -> { ok, why, kinship, children }. The seed defaults to the lineage's own, so the third litter of two plants is always that litter. */
  function breed(a, b, { count = 4, seed: s } = {}) {
    const can = canBreed(a, b); if (!can.ok) return { ...can, children: [] }
    a = get(a); b = get(b); const pair = `${Math.min(a.id, b.id)}x${Math.max(a.id, b.id)}`, n = litters.get(pair) ?? 0; litters.set(pair, n + 1)
    const r = new Rng(`litter:${s ?? `${seed}:${pair}:${n}`}`)
    return { ...can, children: Array.from({ length: count }, () => bear(a, b, r.int(1, 2 ** 31 - 2))) }
  }
  /** Its rarity, measured once and remembered. */
  function rarity(p) { p = get(p); if (!rare.has(p.id)) { const r = rarityOf(p); rare.set(p.id, r); (book.tiers[r.name] ??= []).push(p.id) } return rare.get(p.id) }
  /** The family tree above a plant: { plant, parents: [tree, tree] }, `depth` generations up. */
  const tree = (p, depth = 4) => { p = get(p); return { plant: p, parents: p.parents && depth > 0 ? p.parents.map(q => tree(q, depth - 1)) : [] } }
  const children = p => { p = get(p); return [...plants.values()].filter(q => q.parents?.includes(p.id)) }
  /** Forget the seedlings nobody kept and nobody bred from. The book remembers them. Returns how many went. */
  function prune() { const used = new Set(kept); for (const p of plants.values()) { if (!p.parents) used.add(p.id); p.parents?.forEach(q => { if (used.has(p.id) || kept.has(p.id)) used.add(q) }) } let more = true; while (more) { more = false; for (const id of [...used]) for (const q of plants.get(id)?.parents ?? []) if (!used.has(q)) { used.add(q); more = true } } let n = 0; for (const id of [...plants.keys()]) if (!used.has(id)) { plants.delete(id); rare.delete(id); n++ } return n }
  const line = {
    seed, limit, plants, stock, found, breed, canBreed, kinship, rarity, tree, children, prune, get,
    keep(p, on = true) { p = get(p); on ? kept.add(p.id) : kept.delete(p.id); return on }, isKept: p => kept.has(typeof p === 'object' ? p.id : p), get kept() { return [...kept].filter(id => plants.has(id)).map(get) },
    /** The collection: each trait and kind with the plant that first showed it, how many of each rarity, and what is still to find. */
    book: () => ({ born: book.born, traits: Object.entries(TRAITS).map(([id, t]) => ({ id, name: t.name, say: t.say, how: t.how, found: book.traits[id] ?? null })), kinds: { ...book.kinds }, tiers: TIERS.map(t => ({ name: t.name, count: book.tiers[t.name]?.length ?? 0 })) }),
    /** Founders in full, everyone else as two parents and a seed. */
    toJSON: () => ({ v: 1, seed, limit, plants: [...plants.values()].map(p => p.parents ? [p.id, ...p.parents, p.seed] : [p.id, brief(p.genome)]), kept: [...kept], litters: Object.fromEntries(litters), next, book: { ...book, tiers: Object.fromEntries(Object.entries(book.tiers)) } }),
  }
  if (save) {
    if (save.v !== 1) throw new Error('This lineage was saved by a version this one does not know')
    for (const [id, ...rest] of save.plants) rest.length === 1 ? found(rest[0], { id }) : bear(rest[0], rest[1], rest[2], id)
    for (const id of save.kept ?? []) if (plants.has(id)) kept.add(id)
    for (const [k, n] of Object.entries(save.litters ?? {})) litters.set(k, n)
    next = Math.max(next, save.next ?? 0); if (save.book) Object.assign(book, structuredClone(save.book))
  }
  return line
}

/**
 * For a server: breed the whole saved tree again and compare. claims: [{ id, genome }] as a client reports them, or nothing to check only
 * that the tree is possible. -> { ok, wrong: [{ id, why }] }. A plant of a refused pairing, or a genome that is not what its seed gives, fails.
 */
export function verifyLineage(save, claims = []) {
  const wrong = []; let line
  try { line = createLineage({ save: { ...save, book: null } }) } catch (e) { return { ok: false, wrong: [{ id: null, why: e.message }] } }
  for (const p of line.plants.values()) if (p.parents) { const c = line.canBreed(...p.parents); if (!c.ok) wrong.push({ id: p.id, why: c.why }) }
  for (const { id, genome } of claims) { const p = line.plants.get(id); if (!p) wrong.push({ id, why: 'not in the tree' }); else if (JSON.stringify(bare(resolve(genome))) !== JSON.stringify(bare(p.genome))) wrong.push({ id, why: 'its genome is not the one its parents and seed give' }) }
  return { ok: !wrong.length, wrong }
}
