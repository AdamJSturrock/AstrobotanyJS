// Families of team earthtrees: the trees everyone knows, at a distance. Up close, nothing about them is.
import { defineFamily } from './registry.js'
import { chimespire } from '../parts/earthtrees-conifer.js'
import { peelbirch } from '../parts/earthtrees-broad.js'

defineFamily({
  id: 'spruce', poster: 3, name: 'Chimespires', habitat: 'canopy', echo: 'spruce and fir',
  about: 'A cone of tiers, each a ring of glass needles that touch and ring in the wind. Light climbs the tiers from the foot to the crystal on top.',
  height: [4, 13], skins: { plain: 3, banded: 2, mottled: 1 }, roots: { sprawl: 3, none: 1 }, nouns: ['spire', 'chime', 'steeple', 'fir', 'carillon'],
  genes: { girth: [0.016, 0.03], lean: [0, 0.6], spread: [0.45, 0.85], droop: [0, 0.85], rings: [6, 13, 9, 'Tiers', 'shape'], space: [0.7, 1.15, 0.9, 'Tier spacing', 'shape'], flag: [0, 0.45, 0.1, 'Wind-flagged', 'shape'], whorl: [5, 8, 6, 'Branches per tier', 'shape'], skirt0: [0.1, 0.32, 0.2, 'Bare trunk', 'shape'], shape: [0.65, 1.4, 1, 'Cone shape', 'shape'], spireSize: [0.6, 1.2, 0.9, 'Spire', 'tips'],
    run: [0.65, 1], signal: [0.2, 0.45], train: [1.4, 3], sharp: [0.4, 0.9], ring: [0, 0.25], spark: [0, 0.3], breath: [0, 0.15], beat: [0, 0], restless: [0, 0.15], rootCount: [4, 8] },
  build: chimespire,
})

defineFamily({
  id: 'birch', poster: 3, name: 'Peelbirches', habitat: 'canopy', echo: 'silver birch',
  about: 'White trunks in a clump. The bark lets go in ribbons that stay on by one end and swim like anemone arms, pale outside, coloured within, and the dark chevrons under each bough glow.',
  height: [5, 14], skins: { plain: 1 }, nouns: ['birch', 'peel', 'ghost', 'scroll', 'ribbon'],
  genes: { girth: [0.012, 0.022], boughs: [5, 10, 7, 'Boughs', 'shape'], clear: [0.3, 0.55, 0.42, 'Bare trunk', 'shape'], reach: [0.2, 0.36, 0.28, 'Bough length', 'shape'], weep: [0.2, 1, 0.6, 'Weeping', 'shape'], peel: [14, 34, 22, 'Peeling ribbons', 'cover'], peelLength: [0.14, 0.28, 0.2, 'Ribbon length', 'cover'], twigs: [3, 6, 4, 'Twigs', 'tips'], twigLength: [0.8, 1.3, 1, 'Twig length', 'tips'],
    restless: [0.8, 1.6], wave: [0.2, 0.6], spark: [0.2, 0.6], run: [0, 0.4], beat: [0, 0.25], breath: [0, 0.2], tempo: [0.2, 0.5], signal: [0.15, 0.4], rootCount: [4, 8] },
  build: peelbirch,
})
