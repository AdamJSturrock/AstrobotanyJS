// Families of team canopy: trees, 4 to 40 m. Their organs live in src/parts/canopy-*.js.
import { defineFamily } from './registry.js'
import '../parts/canopy-cordwood.js'

defineFamily({
  id: 'cordwood', name: 'Cordwoods', habitat: 'canopy', echo: 'banyans and strangler figs',
  about: 'A trunk of loose cords that twist together, splay into a skirt of roots and peel off into a spire of fine arms. Every arm ends in a great trumpet streaming filaments, and buds wait along the twigs.',
  height: [6, 16], form: { cordspire: 1 }, stem: { cords: 1 }, cover: { buds: 4, bare: 1 }, tip: { trumpet: 1 }, growth: { none: 1 },
  genes: { girth: [0.028, 0.05], arms: [5, 11], tiers: [1, 3], spread: [0.15, 0.85], droop: [-0.3, 0.5], wander: [0.2, 0.7], lean: [0, 0.5], tipSize: [0.8, 1.25], tipCount: [0.6, 1], tendrils: [6, 24], tendrilLength: [1, 2], curl: [0.2, 1], coverDensity: [0.4, 1.4], coverLength: [0.7, 1.4], cords: [6, 14, 9, 'Cords', 'shape'], props: [0, 1, 0.3, 'Prop roots', 'shape'] },
  headSize: 0.14, headGap: 1.45, nouns: ['cord', 'wood', 'trumpet', 'rope', 'bough'],
})
