// What the Astrobotany mod for Spawn takes from this library: a species from its number, its mesh at five distances, the numbers
// its material reads, and the posts that stop players. No three.js: Spawn has its own renderer. tools/spawn.mjs bundles this.
// The idea of one generator file shared by the game and a worker is from ProcThreeTree's plugins/spawn/generator.js (MIT).
import { grow } from '../../src/index.js'
import { resolve } from '../../src/genome.js'
import { FAMILIES } from '../../src/families/index.js'
import { hull, simplify } from '../../src/ladder.js'
import { lighten } from '../../src/core/budget.js'
import { PALETTES } from '../../src/core/palette.js'
import { CALM, ROLE, pivot, rideOf, season, seasonColor, seasonProfile } from '../../src/motion.js'
import { buildColliders } from '../../src/pipeline/colliders.js'

/** A family's number in saved gardens: made from its id, so it never changes when families are added (FNV-1a). */
export const numberOf = id => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0 }
const byNumber = new Map([...FAMILIES.keys()].map(id => [numberOf(id), id]))

/** The colours the menu offers; 0 is the plant's own. Saved gardens hold a place in this list: only ever add at its end. */
export const COLOURS = ['Its own', 'Deep lagoon', 'Ember reef', 'Night orchid', 'Coral noon', 'Sulphur vent', 'Glacier vein', 'Bruised plum', 'Verdigris', 'Blood moon', 'Pearl moth', 'Kelp forge', 'Ultraviolet', 'Salt rose', 'Cobalt fire', 'Jade smoke', 'Toxic lime', 'Copper dusk', 'Ink and milk', 'Mango shade', 'Sea glass', 'Royal rot', 'Hot spring', 'Dust lily', 'Void bloom']

/** Which of a family's choices the menu's Form steps through, and its options. null when it has one form. */
export function formsOf(family) {
  for (const key of ['form', 'tip', 'cover', 'stem', 'growth']) { const options = Object.keys(family[key] ?? {}); if (options.length > 1) return { key, options } }
  return null
}
/** The species a thing asks for, or null when no family has that number. variant 0 is what the seed draws, 1.. a set form. */
export function recipeOf({ model, variant = 0, colour = 0, seed = 1 }) {
  const id = byNumber.get(model); if (!id) return null
  const forms = formsOf(FAMILIES.get(id)), form = variant && forms?.options[(variant - 1) % forms.options.length], palette = colour && PALETTES[COLOURS[colour]] ? COLOURS[colour] : 0
  return resolve({ family: id, seed, ...(form ? { [forms.key]: form } : {}), ...(palette ? { palette } : {}) })
}

/** Triangles of the five distances, on a computer and on a phone. Spawn asks for level 1 up close and 5 on the horizon. */
export const LEVELS = { computer: [16000, 6000, 2000], phone: [6000, 3000, 1200] }
/** The plant at one distance: grown, then lightened, then its points merged, then a hull of 48 triangles that keeps its outline and light. */
export function levelOf(genome, level, phone = false, cache = new Map()) {
  const have = k => cache.get(k), keep = (k, d) => (cache.set(k, d), d), T = LEVELS[phone ? 'phone' : 'computer']
  const make = k => have(k) ?? keep(k, k === 1 ? grow(genome, { detail: phone ? 0.35 : 0.5, triangles: T[0] }) : k === 2 ? grow(genome, { detail: 0.3, triangles: T[1] }) : k === 3 ? lighten(make(2), T[2]) : k === 4 ? simplify(make(3), 18) : hull(make(3), { slices: 5, sides: 7 }))
  return make(Math.max(1, Math.min(5, Math.round(level) || 1)))
}

// ---- Vertices
/** Numbers per vertex, in the order m.vertex() takes them; tree.js names the same attributes. */
export const STRIDE = 41
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const BLOOM = season(1)
/** What of its life a plant lives: a dead or fallen one keeps still and dark. */
const aliveOf = g => 1 - Math.max(ss(0.72, 0.86, g.stage ?? 0.4), ss(0.3, 0.9, g.fallen ?? 0))
/**
 * Mesh data -> { data, index }: plain floats for m.vertex(), STRIDE per vertex, and which vertices make the triangles. As in the library
 * colours stay square roots. The packed pivots are opened here, so Spawn's shader needs no bit work:
 *   at 3 | normal 3, kind (0 solid, 0.5 thin, 1 glass) | ink 4 | glow 4 | skin 4 | bind 4 | pivot 3 | axis 3, (part + 2 still) / 4 |
 *   ride 3: from the pivot of the body it sits on | under 3: that body's axis, w: 0 nothing, 1/4 a stem, 2/4 a part, 3/4 a part that does not beat |
 *   rode 4: that body's flex and beat, 0, 0
 */
export function pack(d) {
  const n = d.count, out = new Float32Array(n * STRIDE), kind = new Float32Array(n), scale = d.reach / Math.max(1e-6, d.genome.height), prof = seasonProfile(d.genome), S = d.solidCount, T = S + d.thinCount
  for (let i = S; i < d.index.length; i++) kind[d.index[i]] = i < T ? 0.5 : 1
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE, p = i * 3, q = i * 4, { r, a, part, still, role } = pivot(d, i), ride = rideOf(d, i), fall = role === ROLE.FALL, root = role === ROLE.ROOT
    for (let k = 0; k < 3; k++) { out[o + k] = d.position[p + k]; out[o + 3 + k] = d.normal[p + k] }
    out[o + 6] = kind[i]
    for (let k = 0; k < 4; k++) { out[o + 7 + k] = d.ink[q + k] / 255; out[o + 11 + k] = d.glow[q + k] / 255; out[o + 15 + k] = d.skin[q + k] / 255; out[o + 19 + k] = d.bind[q + k] / 65535 }
    out[o + 21] = Math.min(1, out[o + 21] * scale) // how far it swings, as a share of the species' height, the same at every distance
    // Fruit is not quite ripe in Bloom, the season these plants stand in.
    if (role === ROLE.FRUIT) seasonColor([0, 1, 2].map(k => out[o + 7 + k] ** 2), role, BLOOM, prof).forEach((v, k) => { out[o + 7 + k] = Math.sqrt(Math.max(0, v)) })
    if (fall) { out[o + 19] = out[o + 20] = out[o + 21] = out[o + 22] = 0; for (let k = 0; k < 3; k++) out[o + 23 + k] = d.position[p + k]; out[o + 27] = 1; out[o + 29] = 0.5; out[o + 34] = 1; continue } // fallen leaves lie
    for (let k = 0; k < 3; k++) { out[o + 23 + k] = r[k]; out[o + 26 + k] = a[k] }
    out[o + 29] = (part + 2 * (still || root ? 1 : 0)) / 4 // roots neither breathe nor throb
    if (ride) {
      const l = Math.hypot(...ride.tall)
      for (let k = 0; k < 3; k++) { out[o + 30 + k] = ride.side[k] + ride.tall[k]; out[o + 33 + k] = l > 1e-9 ? ride.tall[k] / l : 0 }
      out[o + 36] = (ride.stem ? 1 : ride.quiet ? 3 : 2) / 4; out[o + 37] = ride.flex; out[o + 38] = ride.beat - Math.floor(ride.beat)
    }
  }
  return { data: out, index: d.index }
}

// ---- What the material reads once per species
export const ROW = 32
/** The species' row of numbers for the shader: eight vec4, named in tree.js. d: any level of it. */
export function rowOf(d) {
  const g = { ...CALM, veins: 0, molten: 0, frost: 0, ...d.genome.genes }, live = aliveOf(g), L = k => (g[k] ?? 0) * live
  return Float32Array.from([
    d.height, d.genome.height, d.water ? 1 : 0, d.body.s,
    L('breath'), L('beat'), g.tempo, L('throb'),
    g.run, g.dots, g.ring, g.spark,
    g.signal, g.train, g.sharp, L('veins'),
    L('restless'), L('wave'), g.hover, g.roll,
    g.spin, d.body.r, g.molten, g.frost,
    ...d.body.c, g.roam,
    ...d.vein, live,
  ])
}
/** Where bodies are stopped, in the plant's own metres: [x0, y0, z0, x1, y1, z1, radius] for each piece of trunk that reaches down to where people walk. */
export function trunks(d) {
  if (d.height < 1.2) return []
  return buildColliders(d, { maxCapsules: 24 }).filter(c => !(c.name === 'UCX_Body_1' && d.height < 1.6)).map(c => [...c.start, ...c.end, c.radius].map(v => +v.toFixed(3))).filter(c => Math.min(c[1], c[4]) < 2.5)
}
export { FAMILIES }
