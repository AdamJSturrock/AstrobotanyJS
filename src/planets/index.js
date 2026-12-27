// Biomes, and what is known about a planet. A planet is one set of numbers; its biomes are the different places on it, each with its own ground,
// its own light and its own cast of plants, so that walking for ten minutes takes you somewhere else. Everything returned is plain JSON.
// Written by hand for every named planet (places.js, facts.js). A planet nobody has named borrows the places of the named one it is most like.
import { Rng } from '../core/rng.js'
import { hex, toHex, tune } from '../core/color.js'
import { clamp } from '../core/math.js'
import { FAMILIES } from '../families/registry.js'
import { PLANETS, speciesOf, worldOf } from '../planet.js'
import { FACTS, GROUPS } from './facts.js'
import { PLACES } from './places.js'

const AXES = { h: 'height', m: 'moisture', t: 'temperature', s: 'slope', d: 'shore' }, LAYERS = { t: ['tall', 5, 14, 0.16, 0.6], m: ['middle', 1.6, 4.2, 0.24, 0.4], l: ['low', 0.5, 1.5, 0.34, 0.25], g: ['ground', 0.12, 0.45, 0.26, 0.1] }
const named = Object.entries(PLANETS), same = (p, q) => p === q || (p.seed === q.seed && p.surface === q.surface && p.gravity === q.gravity && p.starTemperature === q.starTemperature)
const round = (x, k = 1000) => Math.round(x * k) / k, turned = (c, a) => c && a ? toHex(tune(hex(c), 0, 1, a)) : c

/** Who a planet is: { planet, name (or null), like: the named planet whose places and facts it has }. Takes a name, a planet or worldOf(planet). */
function known(planet) {
  if (typeof planet === 'string') { if (!Object.hasOwn(PLANETS, planet)) throw new RangeError(`Unknown planet "${planet}". Known: ${Object.keys(PLANETS).join(', ')}`); return { planet: PLANETS[planet], name: planet, like: planet } }
  const p = planet?.palettes ? planet.planet : planet ?? {}, own = named.find(([, q]) => same(p, q))
  if (own) return { planet: p, name: own[0], like: own[0] }
  const T = p.temperature ?? 288, like = Object.hasOwn(FACTS, p.type ?? '') ? p.type : { jungle: 'Red dwarf jungle', ocean: 'Ocean world', desert: 'Copper desert', ice: 'Ice moon', lava: (p.makeup?.S ?? 0) > 0.02 ? 'Sulphur vents' : 'Lava world', rock: (p.carbide ?? 0) > 0.4 ? 'Carbon world' : 'Low-gravity moss moon', gas: 'Gas giant skies', neptune: 'Gas giant skies', cloud: 'Gas giant skies' }[p.surface] ?? (T < 283 ? 'Blue star meadow' : 'Second Earth')
  return { planet: p, name: null, like }
}
const worlds = new WeakMap(), worldFor = (planet, p) => { if (planet?.palettes) return planet; let w = worlds.get(p); if (!w) worlds.set(p, w = worldOf(p)); return w }
/** 'a b c' -> { a: 3, b: 2, c: 1 }, as shares of one: the first named is the commonest. */
const shares = (words, k = 1) => { const ids = (words ?? '').split(' ').filter(id => FAMILIES.has(id)), n = ids.length * (ids.length + 1) / 2; return Object.fromEntries(ids.map((id, i) => [id, round((ids.length - i) / n * k)])) }

const made = new WeakMap()
/**
 * biomesOf(planet) -> the 4 to 6 places of a world, for a name from PLANETS, a planet or worldOf(planet):
 *   { id, name, about, planet,
 *     where: { height, moisture, temperature, slope, shore }  each [from, to]; one that is left out does not matter there
 *     ground: { flat, slope, low, patch }                     kinds of ground
 *     liquid: { id, name, color, deep, level, ... } | null    level: how much of the place lies under it, 0..1
 *     sky: { tint, haze, dark },  density,
 *     families: { id: share },  layers: [{ name, height: [from, to] metres, share, families }],  stones: { id: share },
 *     landmark: { name, about, family } }
 * height: 0 is the liquid's level or the lowest ground, 1 the highest top, below 0 under the liquid. moisture and temperature run 0..1 within this
 * planet. slope is rise over run. shore is metres to the liquid, below 0 inside it.
 */
export function biomesOf(planet) {
  const { planet: p, like } = known(planet); if (made.has(p)) return made.get(p)
  const w = worldFor(planet, p), fact = FACTS[like], turn = p.look?.turn ?? 0
  const list = PLACES[like].map(([name, about, where, ground, cast, stones, o = {}, mark]) => {
    const at = {}; for (const s of where.split(' ')) { const [a, b] = s.slice(1).split(':').map(Number); at[AXES[s[0]]] = [a, b] }
    const [flat, slope, low, patch] = ground.split(' '), h = at.height, d = at.shore, near = (h && h[0] < 0) || (d && d[0] < 3)
    const own = o.q === undefined ? (fact.drowned || near ? fact.liquid : null) : o.q || null, level = fact.drowned ? 1 : h && h[0] < 0 ? clamp(-h[0] / (h[1] - h[0])) : own ? 0.25 : 0
    const layers = Object.entries(LAYERS).filter(([k]) => cast[k]).map(([k, [n, lo, hi, share, g]]) => ({ name: n, height: (k === 't' && o.H ? o.H : [lo * w.height ** g, hi * w.height ** g]).map(x => round(x, 100)), share, families: shares(cast[k]) }))
    const families = {}, rock = shares(stones); for (const l of layers) for (const id in l.families) families[id] = round((families[id] ?? 0) + l.families[id] * l.share); for (const id in rock) families[id] = round((families[id] ?? 0) + rock[id] * 0.08)
    return {
      id: name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), name, about, planet: like, where: at, ground: { flat, slope, low, patch },
      liquid: own ? { ...own, color: o.q ? own.color : turned(own.color, turn), deep: o.q ? own.deep : turned(own.deep, turn), level: round(level, 100) } : null,
      sky: { tint: turned(o.c ?? fact.sky.horizon, turn), haze: o.z ?? fact.sky.haze, dark: o.k ?? 0 }, density: o.d ?? 1, families, layers, stones: rock, landmark: { name: mark[0], about: mark[1], family: mark[2] },
    }
  })
  made.set(p, list); return list
}

// Every measure is brought to about 0..1 before it is compared: a slope of 1 or 3 is much the same to a plant, and so are 100 and 300 metres of dry land.
const SCALE = { height: x => x, moisture: x => x, temperature: x => x, slope: x => x / (0.6 + Math.abs(x)), shore: x => Math.sign(x) * Math.log1p(Math.abs(x)) / 5 }, SOFT = { height: 0.16, moisture: 0.2, temperature: 0.14, slope: 0.14, shore: 0.16 }
/** How badly a place fits a biome: 0 in the middle of it, more outside. A place that asks for more wins over one that takes anything. */
function misfit(b, at) {
  let s = 0; for (const k in SCALE) {
    const r = b.where[k]; if (!r) { s += 0.1; continue }
    const f = SCALE[k], x = f(at[k]), lo = f(r[0]), hi = f(r[1]), out = Math.max(lo - x, x - hi, 0) / SOFT[k], mid = Math.abs(x - (lo + hi) / 2) / Math.max(0.05, (hi - lo) / 2)
    s += out * out + 0.1 * Math.min(1, mid) ** 2 + 0.12 * Math.min(1, hi - lo) - 0.06
  } return s
}
const placeOf = (at = {}) => { const g = (x, d) => Number.isFinite(x) ? x : d, height = g(at.height, 0.35); return { height, moisture: g(at.moisture, 0.5), temperature: g(at.temperature, 0.5), slope: g(at.slope, 0.15), shore: g(at.shore, height < 0 ? -5 : 40) } }
/** Which biome a spot belongs to: { height, moisture, temperature, slope, shore } as in biomesOf(). Always gives one; anything left out counts as middling. */
export function biomeAt(planet, at) { const p = placeOf(at); let best = null, low = Infinity; for (const b of biomesOf(planet)) { const s = misfit(b, p); if (s < low) { low = s; best = b } } return best }
/** The same with soft borders: [{ biome, share }], the largest share first, adding up to 1. */
export function biomeMix(planet, at, n = 3) {
  const p = placeOf(at), all = biomesOf(planet).map(biome => ({ biome, s: misfit(biome, p) })).sort((a, b) => a.s - b.s).slice(0, Math.max(1, n)), k = all.map(x => Math.exp((all[0].s - x.s) / 0.22)), sum = k.reduce((a, b) => a + b, 0)
  return all.map((x, i) => ({ biome: x.biome, share: k[i] / sum }))
}

/** One plant of a biome, from a seed, as a genome. biome: one of biomesOf(planet), or its id. layer: 'tall', 'middle', 'low', 'ground', 'stone' or
 *  'landmark'; without it the biome's own shares decide. */
export function speciesIn(planet, biome, seed = 1, { layer, ...partial } = {}) {
  const { planet: p } = known(planet), w = worldFor(planet, p), list = biomesOf(planet), b = typeof biome === 'string' ? list.find(x => x.id === biome) : biome
  if (!b) throw new RangeError(`No biome "${biome}" here. Its places: ${list.map(x => x.id).join(', ')}`)
  const r = new Rng(`biome:${p.seed ?? 0}:${b.id}:${seed}`), pick = layer ?? r.weighted(Object.fromEntries(b.layers.map(l => [l.name, l.share]))), l = b.layers.find(x => x.name === pick)
  if (!l && pick !== 'stone' && pick !== 'landmark') throw new RangeError(`No layer "${pick}". Layers: ${[...b.layers.map(x => x.name), 'stone', 'landmark'].join(', ')}`)
  const family = partial.family ?? (pick === 'landmark' ? b.landmark.family : r.weighted(l ? l.families : b.stones)), f = FAMILIES.get(family), [lo, hi] = l?.height ?? (pick === 'stone' ? [0.8, 3] : [f.height[1], f.height[1] * 1.3])
  return speciesOf(w, r.int(1, 999999), { family, height: round(clamp(r.range(lo, hi), f.height[0], f.height[1] * 1.35), 100), ...partial })
}

const KINDS = [[3400, 'Its star is small and red, so leaves keep all the light they can get and look dark.'], [5000, 'Its orange star leaves little blue light, so leaves throw back rust and bronze.'], [6600, 'A yellow sun gives more green light than a leaf can use, so leaves throw it back.'], [8500, 'Its white star is strong, so leaves throw back blue-green.'], [Infinity, 'Its blue star is fierce, so leaves throw back violet and blue to save themselves.']]
/**
 * What is known about a planet, to show or to draw: { name, group, about, why, chemistry, rock, star, sky, liquid, colours, weather, day (hours, 0: the
 * sun never moves), land, temperature, gravity, pressure, air }. why: in plain English, why its plants have their colours and shapes.
 */
export function sceneOf(planet) {
  const { planet: p, name, like } = known(planet), w = worldFor(planet, p), f = FACTS[like], exact = !!(name || p.type), g = p.gravity ?? 1, turn = p.look?.turn ?? 0, { drowned, sky, liquid, group, about, why, ...rest } = f
  const T = p.starTemperature ?? 5772, own = [KINDS.find(([t]) => T < t)[1], g < 0.5 ? 'Low gravity lets them grow tall and thin.' : g > 1.4 ? 'High gravity keeps them short and thick.' : '', `The ground is rich in ${w.pigments.join(' and ')}, which show in rims, throats and tips.`].filter(Boolean).join(' ')
  const tint = (c, dL, k = 1) => toHex(tune(hex(c), dL, k))
  return {
    ...rest, name, group: exact ? group : null, about: exact ? about : `A world like ${like}, but nobody has named it yet.`, why: exact ? why : own,
    sky: exact ? { ...sky, zenith: turned(sky.zenith, turn), horizon: turned(sky.horizon, turn) } : { ...sky, zenith: tint(w.sky, -0.12), horizon: tint(w.sky, 0.14, 0.7) }, liquid: liquid && { ...liquid, color: turned(liquid.color, turn), deep: turned(liquid.deep, turn) }, drowned: !!drowned,
    colours: { rock: tint(w.ground, -0.06), soil: tint(w.ground, -0.14, 1.1), sand: tint(w.ground, 0.16, 0.8) }, temperature: p.temperature ?? 288, gravity: g, pressure: p.air?.pressure ?? null, air: p.air?.mix ?? [],
  }
}
/** Every named planet, sorted for a list: [{ id, name, planets: [names] }]. */
export const planetGroups = () => Object.entries(GROUPS).map(([id, name]) => ({ id, name, planets: Object.keys(PLANETS).filter(n => FACTS[n]?.group === id) }))
