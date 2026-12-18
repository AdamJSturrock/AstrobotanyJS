// Families of team harvest: plants people grow and keep, answered by aliens. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { grainfield } from '../parts/harvest-grain.js'

defineFamily({
  id: 'grainfield', poster: 63, name: 'Grainfields', habitat: 'meadow', echo: 'wheat, rice, maize and sorghum',
  about: 'A patch of tall stalks bowed under heavy ears that light from inside at dusk: spirals, strings of beads, plumes, pagodas, towers of kernels. When the wind crosses, the whole patch bends at once.',
  height: [0.8, 2.6], skins: { plain: 4, banded: 1, mottled: 1 }, nouns: ['grain', 'sheaf', 'ear', 'field', 'harvest', 'stook'],
  genes: { arms: [12, 40, 24, 'Stalks', 'shape'], spread: [0.2, 1], lean: [0, 0.8], nod: [0, 1, 0.5, 'Nod', 'shape'], girth: [0.005, 0.009, 0.007, 'Stalk width', 'shape'], tipSize: [0.8, 1.25], run: [0.5, 1], signal: [0.15, 0.45], train: [1.2, 3], sharp: [0.2, 0.7], spark: [0, 0.4], restless: [0, 0.2], shy: [0.2, 0.8], wave: [0, 0.3], breath: [0, 0], beat: [0, 0], throb: [0, 0], ring: [0, 0], dots: [0, 0.3], veins: [0.2, 0.6] },
  build: grainfield,
})
