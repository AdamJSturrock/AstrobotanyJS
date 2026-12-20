// 20 Impossible Physics & Optical Flora families compiled via src/flora/physics.js:
//   - 4 Ferrofluid / Magnetic-Field Flora (dipole arcs r = R sin^2(theta) & liquid-chrome Rosensweig spikes)
//   - 4 Minimal-Surface & Soap-Film Flora (Enneper surfaces, hyperbolic catenoids, Scherk/gyroid saddles & Plateau foam)
//   - 4 Lichtenberg Lightning Flora (fractal dielectric-breakdown bolts frozen in glowing glass + corona star tips)
//   - 4 Fresnel / Crystal-Lens Altars (biconvex crystal lenses, stepped Fresnel prism rings, crystal tripods & caustic beams)
//   - 4 Cymatic Chladni-Plate Blooms (standing-wave cos(nx)cos(my)-cos(mx)cos(ny) nodal sand ridges & tuning-fork fronds)
import { defineFamily } from './registry.js'
import { makePhysicsBuilder } from '../flora/physics.js'

const ATLAS = [
  // 1-4: Ferrofluid / Magnetic-Field Flora
  [
    'phyferrospire', 'Ferrospire', 'dryland',
    'nothing: a magnetic dipole ferrofluid spire',
    ['mineral-crystals', 'gravity-lures'],
    { engine: 'ferrofluid', variant: 'spire', loops: 8, spikes: 9, sway: 0.22 },
    [1.2, 3.6],
    ['Ink and milk', 'Cobalt fire', 'Void bloom', 'Ultraviolet'],
    ['ferrofluid', 'dipole', 'spire', 'flux', 'chrome', 'magnet'],
  ],
  [
    'phydipolebush', 'Fluxbush', 'dryland',
    'nothing: a multi-pole ferrofluid magnetic thicket',
    ['mineral-crystals', 'spirals-grids-tessellations'],
    { engine: 'ferrofluid', variant: 'bush', poles: 4, sway: 0.24 },
    [0.9, 2.8],
    ['Void bloom', 'Cobalt fire', 'Ink and milk', 'Blood moon'],
    ['dipole', 'ferrofluid', 'flux', 'bush', 'spike', 'magnet'],
  ],
  [
    'phyferrocrown', 'Chrome Diadem', 'dryland',
    'nothing: a Rosensweig ferrofluid caldera crown',
    ['mineral-crystals', 'event-horizons'],
    { engine: 'ferrofluid', variant: 'crown', loops: 8, sway: 0.16 },
    [0.65, 2.0],
    ['Ink and milk', 'Void bloom', 'Copper dusk', 'Cobalt fire'],
    ['ferrofluid', 'crown', 'diadem', 'chrome', 'monopole', 'spike'],
  ],
  [
    'phymagnetarch', 'Dipole Arch', 'sky',
    'nothing: a twin-pillar magnetic field-line arch',
    ['gravity-lures', 'impossible-surfaces'],
    { engine: 'ferrofluid', variant: 'arch', loops: 7, sway: 0.2 },
    [1.1, 3.4],
    ['Cobalt fire', 'Ink and milk', 'Ultraviolet', 'Void bloom'],
    ['magnet', 'arch', 'dipole', 'flux', 'bridge', 'chrome'],
  ],

  // 5-8: Minimal-Surface & Soap-Film Flora
  [
    'phyenneper', 'Enneper Bloom', 'bloom',
    'nothing: an iridescent Enneper minimal-surface blossom',
    ['impossible-surfaces', 'ice-glass-iridescence'],
    { engine: 'minimal', variant: 'enneper', order: 3, heads: 3, sway: 0.28 },
    [0.8, 2.6],
    ['Pearl moth', 'Sea glass', 'Glacier vein', 'Ultraviolet'],
    ['enneper', 'minimal', 'soap', 'film', 'saddle', 'bloom'],
  ],
  [
    'phycatenoid', 'Catenoid Chalice', 'sky',
    'nothing: a stacked hyperbolic catenoid soap-film chalice',
    ['impossible-surfaces', 'ice-glass-iridescence'],
    { engine: 'minimal', variant: 'catenoid', tiers: 2, sway: 0.24 },
    [1.0, 3.2],
    ['Glacier vein', 'Pearl moth', 'Sea glass', 'Salt rose'],
    ['catenoid', 'hyperbolic', 'chalice', 'soap', 'film', 'waist'],
  ],
  [
    'phygyroid', 'Scherk Saddle', 'between',
    'nothing: a rising gyroid and Scherk minimal-surface tower',
    ['impossible-surfaces', 'spirals-grids-tessellations'],
    { engine: 'minimal', variant: 'gyroid', blades: 3, twist: 1.5, sway: 0.25 },
    [1.2, 3.8],
    ['Sea glass', 'Ultraviolet', 'Pearl moth', 'Hot spring'],
    ['gyroid', 'scherk', 'saddle', 'minimal', 'helix', 'film'],
  ],
  [
    'physoapcluster', 'Plateau Foam', 'mire',
    'nothing: a clustered Plateau soap-bubble film colony',
    ['ice-glass-iridescence', 'polyhedra-solids'],
    { engine: 'minimal', variant: 'soapcluster', wands: 5, sway: 0.28 },
    [0.75, 2.4],
    ['Pearl moth', 'Sea glass', 'Night orchid', 'Salt rose'],
    ['plateau', 'bubble', 'soap', 'foam', 'film', 'iridescent'],
  ],

  // 9-12: Lichtenberg Lightning Flora
  [
    'phylightning', 'Fulgurite Bolt', 'sky',
    'nothing: a fractal Lichtenberg lightning spire frozen in glass',
    ['ice-glass-iridescence', 'mineral-crystals'],
    { engine: 'lichtenberg', variant: 'spire', maxSegs: 28, sway: 0.2 },
    [1.4, 4.4],
    ['Cobalt fire', 'Glacier vein', 'Ultraviolet', 'Void bloom'],
    ['lichtenberg', 'lightning', 'fulgurite', 'bolt', 'arc', 'corona'],
  ],
  [
    'phyplasmabush', 'Arc Thicket', 'sky',
    'nothing: a dielectric-breakdown plasma discharge bush',
    ['ice-glass-iridescence', 'spirals-grids-tessellations'],
    { engine: 'lichtenberg', variant: 'bush', trunks: 5, maxSegs: 30, sway: 0.22 },
    [0.9, 2.8],
    ['Ultraviolet', 'Cobalt fire', 'Void bloom', 'Hot spring'],
    ['plasma', 'arc', 'lichtenberg', 'spark', 'bush', 'corona'],
  ],
  [
    'phycoronatree', 'Corona Arbor', 'canopy',
    'nothing: a fulgurite-glass lightning canopy tree',
    ['ice-glass-iridescence', 'gravity-lures'],
    { engine: 'lichtenberg', variant: 'tree', maxSegs: 32, sway: 0.18 },
    [1.8, 5.4],
    ['Glacier vein', 'Cobalt fire', 'Void bloom', 'Night orchid'],
    ['corona', 'arbor', 'lightning', 'fulgurite', 'canopy', 'bolt'],
  ],
  [
    'phyarcfern', 'Dielectric Frond', 'meadow',
    'nothing: a herringbone Lichtenberg electric fern',
    ['spirals-grids-tessellations', 'ice-glass-iridescence'],
    { engine: 'lichtenberg', variant: 'fern', fronds: 4, sway: 0.24 },
    [0.85, 2.6],
    ['Cobalt fire', 'Toxic lime', 'Ultraviolet', 'Glacier vein'],
    ['arc', 'frond', 'fern', 'dielectric', 'spark', 'bolt'],
  ],

  // 13-16: Fresnel / Crystal-Lens Altars
  [
    'phyfresnel', 'Fresnel Altar', 'sky',
    'nothing: a suspended Fresnel prism-ring crystal lens altar',
    ['mineral-crystals', 'gravity-lures'],
    { engine: 'lens', variant: 'fresnel', legs: 3, sway: 0.18 },
    [1.2, 3.8],
    ['Glacier vein', 'Hot spring', 'Cobalt fire', 'Sulphur vent'],
    ['fresnel', 'lens', 'altar', 'tripod', 'prism', 'caustic'],
  ],
  [
    'phyprismaltar', 'Caustic Obelisk', 'dryland',
    'nothing: a stacked multi-lens crystal optical condenser',
    ['polyhedra-solids', 'mineral-crystals'],
    { engine: 'lens', variant: 'obelisk', sway: 0.16 },
    [1.5, 4.6],
    ['Glacier vein', 'Ultraviolet', 'Cobalt fire', 'Pearl moth'],
    ['prism', 'obelisk', 'condenser', 'lens', 'caustic', 'beam'],
  ],
  [
    'phylensbloom', 'Heliostat Bloom', 'bloom',
    'nothing: a ring of tilted crystal lenses focusing a central core',
    ['ice-glass-iridescence', 'gravity-lures'],
    { engine: 'lens', variant: 'bloom', lenses: 4, sway: 0.22 },
    [1.0, 3.2],
    ['Sulphur vent', 'Glacier vein', 'Hot spring', 'Coral noon'],
    ['heliostat', 'lens', 'bloom', 'beam', 'focus', 'crystal'],
  ],
  [
    'phycausticcup', 'Refraction Chalice', 'sky',
    'nothing: a parabolic Fresnel crystal chalice focusing a light core',
    ['mineral-crystals', 'ice-glass-iridescence'],
    { engine: 'lens', variant: 'cup', sway: 0.18 },
    [1.1, 3.4],
    ['Hot spring', 'Glacier vein', 'Sea glass', 'Cobalt fire'],
    ['caustic', 'chalice', 'refraction', 'fresnel', 'crystal', 'cup'],
  ],

  // 17-20: Cymatic Chladni-Plate Blooms
  [
    'phychladni', 'Chladni Plate', 'meadow',
    'nothing: a standing-wave Chladni resonant plate with tuning-fork fronds',
    ['spirals-grids-tessellations', 'impossible-surfaces'],
    { engine: 'chladni', variant: 'plate', n: 2, m: 5, forks: 7, sway: 0.22 },
    [0.85, 2.6],
    ['Sulphur vent', 'Copper dusk', 'Cobalt fire', 'Hot spring'],
    ['chladni', 'cymatic', 'node', 'plate', 'wave', 'fork'],
  ],
  [
    'phycymaticfan', 'Resonance Fan', 'bloom',
    'nothing: a fan of overlapping Chladni standing-wave discs',
    ['spirals-grids-tessellations', 'polyhedra-solids'],
    { engine: 'chladni', variant: 'fan', n: 2, m: 5, sway: 0.24 },
    [0.95, 3.0],
    ['Copper dusk', 'Ultraviolet', 'Ember reef', 'Sulphur vent'],
    ['cymatic', 'fan', 'resonance', 'chladni', 'disc', 'wave'],
  ],
  [
    'phytuningfork', 'Harmonic Fork', 'sky',
    'nothing: a chorus of metallic tuning-fork boughs with Chladni resonators',
    ['polyhedra-solids', 'mineral-crystals'],
    { engine: 'chladni', variant: 'fork', n: 3, m: 5, sway: 0.22 },
    [1.2, 3.8],
    ['Ink and milk', 'Copper dusk', 'Glacier vein', 'Sulphur vent'],
    ['tuning', 'fork', 'harmonic', 'tine', 'chladni', 'resonator'],
  ],
  [
    'phynodewheel', 'Cymatic Wheel', 'sky',
    'nothing: a vertical Chladni standing-wave mandala wheel',
    ['spirals-grids-tessellations', 'gravity-lures'],
    { engine: 'chladni', variant: 'wheel', n: 3, m: 7, forks: 8, sway: 0.2 },
    [1.1, 3.4],
    ['Sulphur vent', 'Cobalt fire', 'Copper dusk', 'Ultraviolet'],
    ['node', 'wheel', 'cymatic', 'chladni', 'mandala', 'wave'],
  ],
]

export const PHYSICS_ATLAS_TAGS = {}

for (const [id, name, habitat, echo, tags, spec, height, palettes, nouns] of ATLAS) {
  PHYSICS_ATLAS_TAGS[id] = tags
  defineFamily({
    id,
    name,
    habitat,
    echo,
    about: `Impossible physics & optical flora (${spec.engine}: ${spec.variant}) compiled from real mathematical field, minimal-surface, dielectric, optical, or cymatic equations with bioluminescent energy cores.`,
    height,
    skins: { plain: 4, banded: 1, marbled: 1 },
    palettes,
    roots: { web: 3 },
    nouns,
    genes: {
      stemLength: [0.6, 1.7],
      spread: [0.3, 0.9],
      tipSize: [0.75, 1.35],
      breath: [0.08, 0.38],
      throb: [0.1, 0.48],
      restless: [0.15, 0.75],
      wave: [0.2, 0.75],
      run: [0.35, 0.9],
      ring: [0.3, 0.85],
      spark: [0.3, 0.9],
      signal: [0.25, 0.85],
      shy: [0.1, 0.65],
    },
    build: makePhysicsBuilder(spec),
  })
}
