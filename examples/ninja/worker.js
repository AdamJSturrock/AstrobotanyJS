// Grows the old faces of the game out of the larder, bakes their insides and cuts them, away from the page (serve.js).
import { larderFamily, LARDER_DIALS } from '../../src/families/larder.js'
import { sliceFruit } from '../../src/parts/larder.js'
import { dwellerOf, volumeOf } from '../../src/parts/larder-volume.js'
import { pack, serveHands, wires } from './serve.js'
import { sternuta } from './sternuta.js'

// The one you must not cut: a sour old puffball that holds its breath.
larderFamily({ id: 'huffball', poster: 7, name: 'Huffballs', nouns: ['huff', 'puff'], echo: 'puffballs and sea urchins', about: 'It has been holding its breath since it was a spore.',
  outline: [[0, -0.8], [0.4, -0.84], [0.84, -0.5], [0.98, 0], [0.84, 0.5], [0.42, 0.82], [0, 0.72]], core: [-0.35, 0.35], section: { lobes: 5, depth: 0.12 }, relief: [{ kind: 'warts', f: 3, h: 0.1 }], bits: [{ kind: 'thorn', n: 46, h: 0.42, w: 0.16, taper: true, lit: 1 }], crown: { kind: 'horns', n: 5, long: 0.42, wide: 0.12, r: 0.24, curl: 0.4 }, skin: { lit: 1, veins: 1, gloss: 0.5 },
  tone: { coat: '#160a14', flesh: '#3a0a1c', deep: '#12030a', glow: '#ff2a3a', glow2: '#ff7a2a', vein: '#ff2038', accent: '#ff3a3a' }, rind: { spines: 1 }, pulp: { sponge: 1 }, inside: { gills: 1 }, form: { halves: 1 }, palettes: ['Blood moon'], genes: { rind: [0, 0, 0, 'Skin', 'cover', 0, LARDER_DIALS.rind[6]] } })

serveHands({ name: q => q.family + q.seed, volume: (q, size) => volumeOf({ family: q.family, seed: q.seed }, { size }), slice: (q, cuts, detail) => sliceFruit({ family: q.family, seed: q.seed }, { cuts, detail }), dweller: (q, what, n, detail) => dwellerOf({ family: q.family, seed: q.seed }, what, { n, detail }),
  more: { sternuta: () => { const parts = Object.fromEntries(Object.entries(sternuta()).map(([k, d]) => [k, pack(d, { c: [0, 0, 0], r: 1 })])); return { parts, wires: Object.values(parts).flatMap(wires) } } },
})
