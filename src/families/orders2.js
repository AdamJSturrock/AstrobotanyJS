// Families of team orders2: the rosid orders, and a few of their neighbours, as they grew somewhere else. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { fractalhead } from '../parts/orders2-head.js'

defineFamily({
  id: 'fractalhead', name: 'Fractalheads', habitat: 'meadow', echo: 'romanesco and cauliflower',
  about: 'Every head is made of smaller heads, and those of smaller ones again, all wound on the same golden spiral. The head beats like one animal, and light runs round its spirals.',
  height: [0.5, 1.6], skins: { plain: 6, mottled: 1, marbled: 1 }, nouns: ['head', 'spire', 'whorl', 'cone', 'helix', 'curd'],
  genes: { cone: [0.45, 1, 0.75, 'Pointed', 'shape'], heads: [4, 13, 8, 'Heads', 'shape'], florets: [0.75, 1.1, 1, 'Florets', 'tips'], breath: [0.1, 0.5], beat: [0.1, 0.4], tempo: [0.12, 0.35], ring: [0.5, 1], signal: [0.15, 0.45], train: [1, 3], sharp: [0.4, 0.9], spark: [0, 0.3], run: [0, 0.4], shy: [0.3, 1.2], restless: [0, 0.1], wave: [0, 0.3], veins: [0.2, 0.6] },
  build: fractalhead,
})
