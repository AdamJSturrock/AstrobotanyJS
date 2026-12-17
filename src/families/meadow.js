// Families of team meadow. See docs/CONTRACTS.md.
// Small plants in air, planted by the thousand: the silhouette has to survive detail 0.2.
import { defineFamily } from './registry.js'
import { meadowBuild } from '../parts/meadow.js'
import { grassBlades } from '../parts/meadow-grass.js'

defineFamily({
  id: 'glassgrass', name: 'Glassgrasses', habitat: 'meadow', echo: 'grasses and sedges',
  about: 'Tufts of glassy blades whose margins carry a line or a string of light, with culms that lift plumes, combs, coiled springs or lanterns of seed.',
  height: [0.35, 1.2], form: { tuft: 3, sedgefan: 2, screw: 2, urchin: 2, mop: 2 }, stem: { culm: 1 }, cover: { bare: 1 }, tip: { plumehead: 3, combhead: 2, coilhead: 2, cagehead: 2 }, growth: { none: 1 },
  skins: { plain: 4, banded: 2, mottled: 1 },
  genes: {
    girth: [0.004, 0.008], arms: [2, 11], spread: [0.15, 0.75], droop: [-0.2, 0.5], wander: [0.1, 0.5], lean: [0, 0.4], tipSize: [0.8, 1.3], tipCount: [0.6, 1],
    blades: [26, 80, 50, 'Blades', 'shape'], bladeWidth: [0.012, 0.032, 0.022, 'Blade width', 'shape'], arch: [0.35, 1.1, 0.7, 'Arch', 'shape'],
  },
  headSize: 0.075, build: meadowBuild(grassBlades, { gap: 0.5 }), nouns: ['grass', 'sedge', 'rush', 'tuft', 'quill'],
})
