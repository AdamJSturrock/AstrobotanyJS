// Families of team orders3: the asterid orders, parasites and oddities. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { lanternhusk } from '../parts/orders3-husk.js'

defineFamily({
  id: 'lanternhusk', poster: 3, name: 'Lanternhusks', habitat: 'thicket', echo: 'lantern fruit and nightshades',
  about: 'Every fruit grows inside a paper lantern that breathes. The oldest lanterns rot down to a lace of veins, and the fruit inside them is lit.',
  height: [0.9, 2.6], skins: { plain: 4, mottled: 2, banded: 1 }, roots: { none: 3, sprawl: 1 }, nouns: ['lantern', 'husk', 'cage', 'bell', 'paper'],
  genes: { girth: [0.008, 0.015], arms: [3, 7], tiers: [2, 3], husk: [0.05, 0.085, 0.065, 'Lantern size', 'tips'], ripe: [0.3, 1, 0.6, 'Ripeness', 'tips'], rot: [0.1, 0.8, 0.4, 'Rotted to lace', 'tips'], leafSize: [0.1, 0.17, 0.13, 'Leaf size', 'cover'], coverDensity: [0.3, 1],
    beat: [0.15, 0.45], tempo: [0.12, 0.3], spark: [0.2, 0.8], run: [0, 0.3], restless: [0, 0.2], shy: [0.3, 1], breath: [0, 0], throb: [0, 0], veins: [0, 0.3] },
  build: lanternhusk,
})
