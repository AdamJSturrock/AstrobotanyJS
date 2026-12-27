// Which soft plants belong on which world, for whoever wants them there: src/families/goo.js is `late`, so a world never grows them unasked.
import { Rng } from './core/rng.js'
import { mix, smooth } from './core/math.js'
import { resolve } from './genome.js'
import { speciesOf, worldOf } from './planet.js'

const HOMES = {
  ocean: { medusatree: 3, jellygarden: 3, spawncurtain: 2, slimereef: 3, spongepump: 3 },
  jungle: { honeytree: 2, goofountain: 2, mucusnet: 3, mouldcity: 2, tarbubbler: 2, silkloom: 1, puddingstack: 1, smokewillow: 1 },
  earth: { honeytree: 2, lathertree: 3, puddingstack: 2, silkloom: 2, mucusnet: 1, mouldcity: 1, goofountain: 1, waxcathedral: 1, smokewillow: 1 },
  desert: { meltglass: 2, waxcathedral: 2, honeytree: 1, splashcrown: 1, silkloom: 1, tarbubbler: 1 },
  ice: { slushspire: 3, frostgel: 3, smokewillow: 1, waxcathedral: 0.5 }, lava: { meltglass: 3, tarbubbler: 2, splashcrown: 3 },
  rock: { splashcrown: 2, mouldcity: 1, waxcathedral: 1, frostgel: 1 },
  gas: { gasjelly: 3, syruplamp: 2, cloudloaf: 3, membranekite: 3, dropletshoal: 2 },
}
HOMES.cloud = HOMES.neptune = HOMES.gas
/** Matter each kind of world would dress its ordinary plants in. */
const WEARS = { ocean: { jelly: 3, slime: 2, froth: 1, goo: 1 }, jungle: { slime: 3, goo: 3, honey: 2, silk: 1 }, earth: { honey: 2, furry: 2, silk: 2, wax: 1, froth: 1 }, desert: { wax: 3, honey: 1, mercury: 1, silk: 1 }, ice: { furry: 3, gauze: 2, jelly: 1, wax: 1 }, lava: { mercury: 3, wax: 1, gauze: 2 }, rock: { mercury: 2, wax: 1, gauze: 1 }, gas: { gauze: 3, froth: 2, jelly: 2, slime: 1 } }
WEARS.cloud = WEARS.neptune = WEARS.gas
const known = (table, w) => { const t = table[w.surface] ?? table.earth, cold = w.surface === 'rock' ? smooth(280, 200, w.planet.temperature) : 0; return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === 'frostgel' && w.surface === 'rock' ? v * 2 * cold : v]).filter(([, v]) => v > 0)) }

/** softFor(planet or world) -> { families: { id: weight }, matter: { name: weight } }: the soft plants that would live there, and what
 *  its ordinary plants might be dressed in. */
export function softFor(where) { const w = where?.palettes ? where : worldOf(where); return { families: known(HOMES, w), matter: known(WEARS, w) } }
/** A soft species of a world, in its colours: any whole number is one. { wear: 0..1 } instead dresses one of the world's ordinary
 *  species in a matter that suits it, that far. */
export function softSpeciesOf(where, seed, { wear = 0, ...partial } = {}) {
  const w = where?.palettes ? where : worldOf(where), r = new Rng(`soft:${w.planet.seed ?? 0}:${seed}`), { families, matter } = softFor(w)
  if (!wear) return speciesOf(w, seed, { family: r.weighted(families), ...partial })
  const g = speciesOf(w, seed, partial); return resolve({ ...g, genes: { ...g.genes, [r.weighted(matter)]: +(wear * mix(0.75, 1, r.next())).toFixed(3) } })
}
