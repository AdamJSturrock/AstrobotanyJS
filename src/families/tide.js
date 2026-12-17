// Families of team tide. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { buildAnemone, buildKelp } from '../parts/tide.js'

defineFamily({
  id: 'anemone', name: 'Anemones', habitat: 'reef', echo: 'sea anemones and tube anemones', water: true,
  about: 'A muscular ribbed column on a gripping foot, an oral disc, and hundreds of arms in whorls: bulb-tipped, forked, beaded, coiled or ribboned by species.',
  height: [0.5, 2], form: { polyps: 1 }, stem: { column: 1 }, cover: { verrucae: 2, bare: 3 }, tip: { anemone: 1 }, growth: { none: 1 }, skins: { plain: 4, mottled: 2, banded: 1.5, marbled: 1.5 },
  genes: { girth: [0.055, 0.1], lean: [0, 0.6], flare: [0.2, 1], wander: [0, 0.5], tipSize: [0.85, 1.25], tendrils: [12, 34], tendrilLength: [0.8, 1.6], curl: [0, 1.2], coverDensity: [0.5, 1.5] },
  headSize: 0.22, nouns: ['anemone', 'polyp', 'rose', 'tuft', 'crown'], build: buildAnemone,
})

defineFamily({
  id: 'kelp', name: 'Kelps', habitat: 'reef', echo: 'giant kelp, bull kelp, sea palms and oarweeds', water: true,
  about: 'A holdfast of melted, branching roots; stipes that rise and bend over in the current; broad translucent ruffled blades on bladders that glow.',
  height: [3, 30], form: { kelp: 1 }, stem: { stipe: 1 }, cover: { fronds: 1 }, tip: { kelptip: 1 }, growth: { none: 1 }, skins: { plain: 4, mottled: 2, banded: 1, marbled: 1 },
  palettes: ['Kelp forge', 'Copper dusk', 'Sulphur vent', 'Verdigris', 'Jade smoke', 'Hot spring', 'Mango shade', 'Toxic lime', 'Royal rot', 'Deep lagoon', 'Blood moon', 'Sea glass', 'Ember reef', 'Night orchid'],
  genes: { girth: [0.004, 0.008], arms: [3, 6], wander: [0.1, 0.6], coverDensity: [0.7, 1.3], coverLength: [0.8, 1.3], ruffle: [0.2, 1, 0.5, 'Ruffle', 'cover'] },
  headSize: 0.03, nouns: ['kelp', 'wrack', 'oar', 'palm', 'streamer'], build: buildKelp,
})
