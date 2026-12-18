// Families of team earthtrees: the trees everyone knows, at a distance. Up close, nothing about them is.
import { defineFamily } from './registry.js'
import { chimespire } from '../parts/earthtrees-conifer.js'

defineFamily({
  id: 'spruce', poster: 3, name: 'Chimespires', habitat: 'canopy', echo: 'spruce and fir',
  about: 'A cone of tiers, each a ring of glass needles that touch and ring in the wind. Light climbs the tiers from the foot to the crystal on top.',
  height: [4, 13], skins: { plain: 3, banded: 2, mottled: 1 }, roots: { sprawl: 3, none: 1 }, nouns: ['spire', 'chime', 'steeple', 'fir', 'carillon'],
  genes: { girth: [0.016, 0.03], lean: [0, 0.6], spread: [0.45, 0.85], droop: [0, 0.85], rings: [6, 13, 9, 'Tiers', 'shape'], space: [0.7, 1.15, 0.9, 'Tier spacing', 'shape'], flag: [0, 0.45, 0.1, 'Wind-flagged', 'shape'], whorl: [5, 8, 6, 'Branches per tier', 'shape'], skirt0: [0.1, 0.32, 0.2, 'Bare trunk', 'shape'], shape: [0.65, 1.4, 1, 'Cone shape', 'shape'], spireSize: [0.6, 1.2, 0.9, 'Spire', 'tips'],
    run: [0.65, 1], signal: [0.2, 0.45], train: [1.4, 3], sharp: [0.4, 0.9], ring: [0, 0.25], spark: [0, 0.3], breath: [0, 0.15], beat: [0, 0], restless: [0, 0.15], rootCount: [4, 8] },
  build: chimespire,
})
