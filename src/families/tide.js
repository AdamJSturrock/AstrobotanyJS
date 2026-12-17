// Families of team tide. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { buildAnemone } from '../parts/tide.js'

defineFamily({
  id: 'anemone', name: 'Anemones', habitat: 'reef', echo: 'sea anemones and tube anemones', water: true,
  about: 'A muscular ribbed column on a gripping foot, an oral disc, and hundreds of arms in whorls: bulb-tipped, forked, beaded, coiled or ribboned by species.',
  height: [0.5, 2], form: { polyps: 1 }, stem: { column: 1 }, cover: { verrucae: 2, bare: 3 }, tip: { anemone: 1 }, growth: { none: 1 }, skins: { plain: 4, mottled: 2, banded: 1.5, marbled: 1.5 },
  genes: { girth: [0.055, 0.1], lean: [0, 0.6], flare: [0.2, 1], wander: [0, 0.5], tipSize: [0.85, 1.25], tendrils: [12, 34], tendrilLength: [0.8, 1.6], curl: [0, 1.2], coverDensity: [0.5, 1.5] },
  headSize: 0.22, nouns: ['anemone', 'polyp', 'rose', 'tuft', 'crown'], build: buildAnemone,
})
