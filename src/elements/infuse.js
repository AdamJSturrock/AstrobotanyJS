// Putting an element into something that lives. infuse() moves a genome's colours and dials towards the matter and leaves a small note
// (`infused`) in it; soak() (src/parts/element-soak.js) then paints it in and grows it out when the plant is grown. Without the note
// nothing here runs, and the plant is the one it always was.
import { clamp, mix, smooth } from '../core/math.js'
import { blend, hex, toHex, tune } from '../core/color.js'
import { PALETTES } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { FAMILIES, GENES } from '../families/registry.js'
import { resolve, worldOf } from '../genome.js'
import { matterFrom } from './matter.js'
import { homeOf } from './lore.js'
import { COLUMNS, elementAt, elementOf } from './table.js'

// When each colour of a palette gives in: light, throat and rims first, wood last.
const TURNS = { glow: [0, 0.3], glow2: [0, 0.35], thread: [0.02, 0.4], tip: [0.05, 0.5], rim: [0.05, 0.6], throat: [0.1, 0.7], disc: [0.25, 1.05], top: [0.35, 1.2], stem: [0.5, 1.4], base: [0.6, 1.5] }
// Dials each column pushes: [towards, how strongly at full amount]. Only dials that exist are touched, so later matter (goo, silk ...) joins by itself.
const PUSH = {
  ember: { molten: [0.75, 0.8], run: [0.9, 0.7], restless: [0.8, 0.4] }, spark: { spark: [1, 0.9], restless: [1.4, 0.7], bristle: [0.8, 0.8], snap: [1, 0.7], veins: [1, 0.8] }, lumen: { veins: [1, 0.9], throb: [0.4, 0.5], run: [0.5, 0.5] }, auric: { iridescence: [0.12, 0.5] }, ferric: { restless: [0.05, 0.8], bristle: [0.9, 0.7] },
  blood: { beat: [0.8, 0.9], throb: [0.7, 0.8], veins: [1, 0.8], wet: [0.5, 0.7], jelly: [0.4, 0.5] }, memory: { memory: [1, 1], ring: [0.8, 0.8], signal: [-0.3, 0.8], silk: [0.4, 0.4] }, glim: { crystal: [0.6, 0.8] }, song: { ring: [1, 0.9], wave: [0.9, 0.8], train: [6, 0.8], restless: [0.7, 0.5] }, tide: { wet: [1, 0.9], wave: [0.8, 0.7], breath: [0.7, 0.7], slime: [0.35, 0.4] },
  frost: { frost: [0.85, 0.85], restless: [0.05, 0.6], tempo: [0.08, 0.6] }, knot: { curl: [1.3, 0.7], coil: [0.8, 0.7], run: [1, 0.6], iridescence: [0.35, 0.6] }, grav: { droop: [0.8, 0.75], restless: [0.05, 0.6] }, noctal: { ring: [0.5, 0.6], signal: [-0.25, 0.6], shy: [1.2, 0.5] }, void: { xray: [0.35, 0.6], ring: [0.8, 0.7], signal: [-0.3, 0.8] }, veil: { bubbly: [0.45, 0.6], xray: [0.55, 0.7], iridescence: [0.4, 0.6], gauze: [0.4, 0.4] },
}

/**
 * infuse(genome, what, amount 0..1) -> a genome with the matter in it. what: an element, a mix, a seed, or what matterFrom() gave.
 * 0.2 shows in the light, the tips and the rims; 0.5 is plain to see; 1 is a plant made of it. Works on any family, stone, fruit or seed.
 * 0 gives the plain genome back. A plant that has a matter in it already gets the new one instead: plainOf() takes the old one out first.
 */
export function infuse(genome, what, amount = 0.5) {
  const base = plainOf(genome), k = clamp(amount); if (!k || what == null) return base
  const M = matterFrom(what), family = FAMILIES.get(base.family), stone = family.habitat === 'stone', own = family.ownElement
  const now = typeof base.palette === 'string' ? PALETTES[base.palette] : base.palette, palette = {}; for (const c in TURNS) { const from = base.hue ? tune(hex(now[c]), 0, 1, base.hue) : hex(now[c]); palette[c] = toHex(blend(from, hex(M.palette[c]), own ? k : smooth(...TURNS[c], k))) }
  const genes = { ...base.genes }, pushed = new Map()
  if (!stone) for (const [s, share] of M.recipe.mix) for (const [g, [to, how]] of Object.entries(PUSH[elementOf(s).column] ?? PULL[s] ?? {})) { const G = GENES[g] ?? family.genes[g]; if (!G || !(g in genes || GENES[g])) continue; const v = genes[g] ?? 0, w = clamp(how * share * k ** 1.3); pushed.set(g, clamp(mix(pushed.get(g) ?? v, to, w), GENES[g]?.[0] ?? -9, GENES[g]?.[1] ?? 99)) }
  for (const [g, v] of pushed) if (Math.abs(v - (genes[g] ?? 0)) > 0.004) genes[g] = +v.toFixed(3)
  if (M.physics.weight < 0 && !stone && 'droop' in genes) genes.droop = +clamp(genes.droop - k * 0.7, -1, 1).toFixed(3) // it falls upwards: everything on the plant hangs up
  const q = x => +x.toFixed(3), habit = { quartz: 'prism', beryl: 'prism', double: 'prism', spire: 'prism', octa: 'prism', garnet: 'cube', dogtooth: 'needle', plate: 'blade' }[M.habit] ?? M.habit
  // What it was before, so the matter can be taken out again, from a link or a saved file too: [before, after] for every dial that moved.
  const was = { palette: base.palette, hue: base.hue, top: palette.top, ...(base.world?.matter ? { matter: base.world.matter } : {}), ...(base.world ? {} : { wild: true }), genes: Object.fromEntries(Object.keys(genes).filter(g => genes[g] !== base.genes[g]).map(g => [g, [base.genes[g] ?? 0, genes[g]]])) }
  return resolve({ ...base, name: undefined, palette, hue: 0, genes, infused: { ...M.recipe, amount: q(k), called: M.name, was }, ...(stone ? {} : { world: { ...base.world, matter: { ...base.world?.matter, lava: M.color.glow, gem: M.color.second, habit } } }) })
}
/** The plant with no matter in it: what infuse() was given. Dials turned since then stay turned, and a palette picked since then stays. */
export function plainOf(genome) {
  const { infused, ...g } = genome, was = infused?.was; if (!infused) return resolve(genome); if (!was) return resolve({ ...g, name: undefined })
  const genes = { ...g.genes }; for (const [k, [before, after]] of Object.entries(was.genes)) genes[k] = genes[k] === after ? before : clamp(before + (genes[k] ?? 0) - after, GENES[k]?.[0] ?? -9, GENES[k]?.[1] ?? 99)
  const own = g.palette?.top !== was.top, world = worldOf(genome)
  return resolve({ ...g, name: undefined, genes, world, palette: own ? g.palette : was.palette, hue: own ? g.hue : was.hue + (g.hue ?? 0) })
}

// Exotic matters push dials of their own; the rest of what they do is in src/parts/exotic-acts.js.
const PULL = {
  Umb: { ring: [0.6, 0.6] }, Con: { signal: [-0.9, 0.9], spark: [0.9, 0.7] }, Lif: { droop: [-0.9, 0.8] }, Tic: { ring: [1, 0.9], sharp: [1, 0.9], tempo: [0.5, 0.8], throb: [0.7, 0.6] }, Pon: { droop: [1, 0.7], restless: [0, 1], breath: [0, 1] }, Bea: { run: [1, 0.8], sharp: [1, 0.8] }, Skn: { restless: [0, 1], spark: [0.9, 0.7] }, Cre: { wet: [0.6, 0.7], signal: [0.5, 0.6] }, Fro: { bubbly: [0.35, 0.6], restless: [0.9, 0.5] },
  Gho: { xray: [0.3, 0.6] }, Met: { restless: [1.2, 0.6], shy: [-0.8, 0.8] }, Rec: { recover: [1, 0.8] }, Rez: { ring: [1, 0.9], wave: [1, 0.8], train: [7, 0.8] }, Fol: { iridescence: [0.3, 0.6] }, Noe: { dots: [1, 0.8], veins: [1, 0.8], memory: [1, 1] }, Mot: { dots: [1, 0.8], spark: [1, 0.6] }, Tor: { curl: [1.4, 0.7], run: [1, 0.8] }, Mon: { bristle: [1, 0.9] }, Soo: { signal: [-1.2, 0.9], run: [1, 0.8] }, Uni: { restless: [0, 1], breath: [0.8, 0.8], beat: [0, 1] }, Loo: { ring: [1, 0.8], coil: [0.9, 0.7] }, Fir: { run: [0.9, 0.7], iridescence: [0.4, 0.5] },
}

// Which columns a world's ground is rich in, by the pigments of src/planet.js.
const ORE = { Fe: ['ferric', 'blood'], Cu: ['auric', 'song'], S: ['ember', 'spark'], C: ['glim', 'noctal'], Na: ['tide', 'frost'], P: ['lumen', 'spark'], Ti: ['void', 'glim'], Co: ['noctal', 'tide'], V: ['knot', 'memory'], Cr: ['glim', 'song'], Mn: ['memory', 'blood'], Ni: ['grav', 'ferric'], Zn: ['song', 'veil'], Ca: ['memory', 'auric'] }
/**
 * traceElements(planet) -> up to four of its elements, richest first: [{ element, share 0..1, why }]. From what its ground is made of, its star,
 * its weight and its heat. Strange worlds hold stranger rows. The same planet always gives the same ones.
 */
export function traceElements(planet) {
  const p = { temperature: 288, gravity: 1, starTemperature: 5772, surface: 'earth', ...planet }, r = new Rng('trace:' + (p.seed ?? 0)), score = Object.fromEntries(COLUMNS.map(c => [c.id, 0])), why = {}, add = (c, v, w) => { score[c] += v; if (!why[c] || v > why[c][0]) why[c] = [v, w] }
  for (const [el, v] of Object.entries(p.makeup ?? {})) { const o = ORE[el]; if (!o) continue; const rich = clamp(Math.log2(1 + v / { Fe: 0.32, Ni: 0.018, S: 0.0064, Na: 0.0018 }[el] || 1 + v * 2000) * 0.5, 0, 1.6); add(o[0], rich, `its ground is rich in ${el}`); add(o[1], rich * 0.55, `there is ${el} in its ground`) }
  for (const c of COLUMNS) if (homeOf(c.id) === p.surface) add(c.id, 0.7, `it is ${/^[aeiou]/.test(p.surface) ? 'an' : 'a'} ${p.surface} world`)
  if (p.temperature > 380) add('ember', 1, 'it is hot'); if (p.temperature < 230) add('frost', 1.1, 'it is cold'); if (p.gravity > 1.4) add('grav', p.gravity - 0.6, 'it is heavy'); if (p.gravity < 0.45) add('veil', 0.8, 'it is light'); if (p.starTemperature < 3600) add('noctal', 0.8, 'its star is dim'); if (p.starTemperature > 8000) add('lumen', 1, 'its star is bright'); if ((p.carbide ?? 0) > 0.4) add('glim', 1.2, 'it is a carbon world')
  for (const c in score) score[c] += r.range(0, 0.5)
  const odd = clamp(Math.abs(Math.log2(p.gravity)) * 0.35 + Math.abs(p.temperature - 288) / 500 + Math.abs(Math.log2(p.starTemperature / 5772)) * 0.4), top = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 4), most = top[0][1]
  return top.map(([c, v], i) => { const row = 1 + Math.min(5, Math.floor((odd * 3.2 + r.next() ** 2 * 2.6) * (1 - i * 0.12))); return { element: elementAt(c, row).symbol, share: +(v / most * [1, 0.6, 0.4, 0.25][i]).toFixed(3), why: why[c]?.[1] ?? 'a trace of it fell here' } })
}
/** The plant as that planet would grow it: its richest elements in small amounts. amount 0..1 (0.35). */
export function infuseFrom(planet, genome, amount = 0.35) {
  const t = traceElements(planet), r = new Rng(`uptake:${planet.seed ?? 0}:${genome.seed}`), pick = t.slice(0, 1 + (r.chance(0.45) ? 1 : 0)), mixed = Object.fromEntries(pick.map(x => [x.element, x.share * r.range(0.6, 1)]))
  return infuse(genome, { mix: mixed }, clamp(amount * r.range(0.6, 1.3)))
}
