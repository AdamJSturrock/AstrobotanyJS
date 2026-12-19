// 20 Cosmic, Magma & Glitch-Space Flora families compiled via src/flora/cosmic.js:
//   - Accretion-Disc & Polar-Jet Trees (7): cosaccretion, cosquasar, coswormhole, cosnebula, cossupernova, cosringplanet, coscometbloom
//   - Pyroclastic Basalt-Vent & Cryo-Geyser Flora (5): cosmagmavent, cosbasaltchimney, coscaldera, coscryogeyser, cosfrostplume
//   - Escher / Penrose & Impossible-Frame Flora (4): cospenrose, cosescherstair, cosziggurat, cosmonolith
//   - Voxel-Glitch & Pulsar-Beacon Flora (4): cospulsar, cosvoxel, cosglitchtree, cosprismslice
import { defineFamily } from './registry.js'
import {
  makeAccretionBuilder, makeEscherBuilder, makeGeothermalBuilder, makeGlitchBuilder,
} from '../flora/cosmic.js'

const BUILDERS = {
  accretion: makeAccretionBuilder,
  geothermal: makeGeothermalBuilder,
  escher: makeEscherBuilder,
  glitch: makeGlitchBuilder,
}

const COSMIC_ATLAS = [
  // ---- 1. Accretion-Disc & Polar-Jet Cosmic Trees ----
  [
    'cosaccretion', 'Event Arbor', 'between', 'accretion',
    'nothing on Earth (relativistic accretion-disc & polar-jet tree)',
    ['event-horizons', 'gravity-lures'],
    { kind: 'accretion', voidCore: true, lens: true, useHeat: true, heat: 0.64, arms: 5, turns: 1.2, discOut: 0.38, polarJets: true, jetLen: 0.36, haloRings: 2, coreR: 0.092, baseStyle: 'roots' },
    [2.0, 5.4], ['Cobalt fire', 'Ember reef', 'Void bloom', 'Ultraviolet'],
    ['accretion', 'horizon', 'singularity', 'corona', 'jet', 'arbor'],
  ],
  [
    'cosquasar', 'Quasar Spire', 'between', 'accretion',
    'nothing on Earth (braided active-galactic-nucleus quasar spire)',
    ['event-horizons', 'gravity-lures'],
    { kind: 'quasar', voidCore: true, lens: true, useHeat: true, heat: 0.84, arms: 6, turns: 1.35, discOut: 0.4, armWidth: 0.22, polarJets: true, jetLen: 0.44, haloRings: 1, coreR: 0.088, coreY: 0.48, baseStyle: 'plinth' },
    [2.4, 6.2], ['Void bloom', 'Cobalt fire', 'Glacier vein', 'Ultraviolet'],
    ['quasar', 'blazar', 'spire', 'jet', 'photon', 'beam'],
  ],
  [
    'coswormhole', 'Einstein Throat', 'between', 'accretion',
    'nothing on Earth (hyperbolic twin-chalice spacetime wormhole flora)',
    ['event-horizons', 'impossible-surfaces'],
    { kind: 'wormhole', voidCore: true, lens: true, useHeat: false, heat: 0.72, coreR: 0.095, coreY: 0.48, baseStyle: 'plinth', stemFlex: 0.1 },
    [1.6, 4.4], ['Ultraviolet', 'Void bloom', 'Night orchid', 'Cobalt fire'],
    ['wormhole', 'throat', 'bridge', 'chalice', 'metric', 'portal'],
  ],
  [
    'cosnebula', 'Nebula Crown', 'between', 'accretion',
    'nothing on Earth (star-forming dust-pillar & bipolar nebula flora)',
    ['ice-glass-iridescence', 'gravity-lures'],
    { kind: 'nebula', voidCore: false, lens: false, coreR: 0.082, coreY: 0.56, haloRings: 1, baseStyle: 'roots', stemFlex: 0.14 },
    [1.8, 4.8], ['Night orchid', 'Ultraviolet', 'Coral noon', 'Deep lagoon'],
    ['nebula', 'pillar', 'cloud', 'protostar', 'veil', 'crown'],
  ],
  [
    'cossupernova', 'Nova Shell', 'between', 'accretion',
    'nothing on Earth (supernova shock-wave remnant corona tree)',
    ['gravity-lures', 'ice-glass-iridescence'],
    { kind: 'supernova', voidCore: false, lens: false, useHeat: true, heat: 0.78, coreR: 0.084, coreY: 0.54, polarJets: true, jetLen: 0.32, haloRings: 1, baseStyle: 'crystals', stemFlex: 0.13 },
    [1.8, 5.0], ['Ember reef', 'Cobalt fire', 'Blood moon', 'Hot spring'],
    ['supernova', 'nova', 'remnant', 'shock', 'burst', 'shell'],
  ],
  [
    'cosringplanet', 'Cassini Arbor', 'between', 'accretion',
    'nothing on Earth (ringed gas-giant orbital botanical tree)',
    ['spirals-grids-tessellations', 'gravity-lures'],
    { kind: 'ringplanet', voidCore: false, lens: false, coreR: 0.115, coreY: 0.58, discTilt: 0.42, baseStyle: 'roots', stemFlex: 0.13 },
    [1.7, 4.6], ['Mango shade', 'Copper dusk', 'Hot spring', 'Cobalt fire'],
    ['planet', 'ring', 'cassini', 'shepherd', 'orbit', 'arbor'],
  ],
  [
    'coscometbloom', 'Comet Plume', 'sky', 'accretion',
    'nothing on Earth (cryo-nucleus double-tail comet plume flora)',
    ['ice-glass-iridescence', 'sky-drifters'],
    { kind: 'comet', voidCore: false, lens: false, coreR: 0.085, coreY: 0.46, lean: 0.07, baseStyle: 'crystals', stemFlex: 0.16 },
    [1.5, 4.2], ['Glacier vein', 'Sea glass', 'Cobalt fire', 'Void bloom'],
    ['comet', 'coma', 'ion', 'plume', 'tail', 'nucleus'],
  ],

  // ---- 2. Pyroclastic Basalt-Vent & Cryo-Geyser Flora ----
  [
    'cosmagmavent', 'Magma Vent', 'dryland', 'geothermal',
    'nothing on Earth (columnar hexagonal basalt magma-vent flora)',
    ['stone-basalt-lava'],
    { kind: 'magmavent', cryo: false, chimneyH: 0.58, chimneyR: 0.125, columns: 8, stemFlex: 0.06 },
    [1.4, 4.0], ['Blood moon', 'Ember reef', 'Sulphur vent', 'Mango shade'],
    ['magma', 'vent', 'basalt', 'fissure', 'plume', 'lava'],
  ],
  [
    'cosbasaltchimney', 'Hydrothermal Smoker', 'dryland', 'geothermal',
    'nothing on Earth (tiered hydrothermal black-smoker basalt chimney)',
    ['stone-basalt-lava', 'mineral-crystals'],
    { kind: 'basaltchimney', cryo: false, chimneyH: 0.68, chimneyR: 0.105, columns: 7, stemFlex: 0.05 },
    [1.8, 4.8], ['Sulphur vent', 'Ember reef', 'Copper dusk', 'Blood moon'],
    ['smoker', 'chimney', 'basalt', 'flange', 'vent', 'sulphur'],
  ],
  [
    'coscaldera', 'Caldera Crown', 'dryland', 'geothermal',
    'nothing on Earth (terraced ring-dike lava-lake caldera flora)',
    ['stone-basalt-lava'],
    { kind: 'caldera', cryo: false, stemFlex: 0.05 },
    [1.0, 3.0], ['Blood moon', 'Ember reef', 'Sulphur vent', 'Hot spring'],
    ['caldera', 'crater', 'dike', 'lava', 'fountain', 'crown'],
  ],
  [
    'coscryogeyser', 'Cryo Geyser', 'dryland', 'geothermal',
    'nothing on Earth (frosty nitrogen cryo-geyser ice-crystal spire)',
    ['ice-glass-iridescence', 'mineral-crystals'],
    { kind: 'cryogeyser', cryo: true, chimneyH: 0.56, chimneyR: 0.11, columns: 7, stemFlex: 0.09 },
    [1.6, 4.4], ['Glacier vein', 'Sea glass', 'Void bloom', 'Deep lagoon'],
    ['cryo', 'geyser', 'nitrogen', 'frost', 'spire', 'spray'],
  ],
  [
    'cosfrostplume', 'Rime Spire', 'dryland', 'geothermal',
    'nothing on Earth (branching permafrost & hoarfrost crystal tree)',
    ['ice-glass-iridescence', 'mineral-crystals'],
    { kind: 'frostplume', cryo: true, stemFlex: 0.11 },
    [1.5, 4.2], ['Glacier vein', 'Sea glass', 'Pearl moth', 'Ink and milk'],
    ['rime', 'frost', 'crystal', 'ice', 'plume', 'spire'],
  ],

  // ---- 3. Escher / Penrose & Impossible-Frame Flora ----
  [
    'cospenrose', 'Penrose Crown', 'between', 'escher',
    'nothing on Earth (sculptural impossible Penrose triangle flora)',
    ['impossible-surfaces', 'polyhedra-solids'],
    { kind: 'penrose', crownY: 0.44, girth: 0.044, stemFlex: 0.09 },
    [1.6, 4.4], ['Ink and milk', 'Copper dusk', 'Cobalt fire', 'Void bloom'],
    ['penrose', 'tribar', 'impossible', 'paradox', 'prism', 'crown'],
  ],
  [
    'cosescherstair', 'Relativity Stair', 'between', 'escher',
    'nothing on Earth (continuous ascending Escher loop staircase flora)',
    ['impossible-surfaces', 'spirals-grids-tessellations'],
    { kind: 'escherstair', crownY: 0.48, girth: 0.046, stemFlex: 0.08 },
    [1.8, 4.8], ['Ink and milk', 'Dust lily', 'Copper dusk', 'Ultraviolet'],
    ['escher', 'stair', 'landing', 'loop', 'paradox', 'tower'],
  ],
  [
    'cosziggurat', 'Ziggurat Arbor', 'dryland', 'escher',
    'nothing on Earth (recursive stepped fractal ziggurat canopy tree)',
    ['polyhedra-solids', 'stone-basalt-lava'],
    { kind: 'ziggurat', crownY: 0.52, girth: 0.048, stemFlex: 0.07 },
    [1.9, 5.2], ['Sulphur vent', 'Copper dusk', 'Dust lily', 'Ember reef'],
    ['ziggurat', 'terrace', 'pyramid', 'step', 'temple', 'arbor'],
  ],
  [
    'cosmonolith', 'Obelisk Frame', 'dryland', 'escher',
    'nothing on Earth (nested rotated impossible-portal monolith flora)',
    ['impossible-surfaces', 'polyhedra-solids'],
    { kind: 'monolith', crownY: 0.44, girth: 0.046, stemFlex: 0.08 },
    [1.8, 5.0], ['Void bloom', 'Ink and milk', 'Cobalt fire', 'Sulphur vent'],
    ['monolith', 'obelisk', 'frame', 'portal', 'nest', 'relic'],
  ],

  // ---- 4. Voxel-Glitch & Pulsar-Beacon Flora ----
  [
    'cospulsar', 'Pulsar Beacon', 'between', 'glitch',
    'nothing on Earth (magnetar dipole-arch twin-cone pulsar beacon flora)',
    ['gravity-lures', 'spirals-grids-tessellations'],
    { kind: 'pulsar', stemFlex: 0.11 },
    [1.8, 4.8], ['Cobalt fire', 'Void bloom', 'Ultraviolet', 'Glacier vein'],
    ['pulsar', 'magnetar', 'beacon', 'dipole', 'beam', 'neutron'],
  ],
  [
    'cosvoxel', 'Voxel Canopy', 'canopy', 'glitch',
    'nothing on Earth (stepped crystalline cubic voxel-cluster tree)',
    ['polyhedra-solids', 'spirals-grids-tessellations'],
    { kind: 'voxel', stemFlex: 0.1 },
    [1.6, 4.5], ['Toxic lime', 'Ultraviolet', 'Deep lagoon', 'Cobalt fire'],
    ['voxel', 'cube', 'pixel', 'grid', 'cluster', 'canopy'],
  ],
  [
    'cosglitchtree', 'Databend Spire', 'between', 'glitch',
    'nothing on Earth (displaced prismatic scanline glitch-slice flora)',
    ['impossible-surfaces', 'ice-glass-iridescence'],
    { kind: 'glitchtree', stemFlex: 0.1 },
    [1.6, 4.6], ['Ultraviolet', 'Void bloom', 'Cobalt fire', 'Night orchid'],
    ['glitch', 'slice', 'scanline', 'prism', 'shift', 'spire'],
  ],
  [
    'cosprismslice', 'Prism Pinwheel', 'between', 'glitch',
    'nothing on Earth (spiral-galaxy spore pinwheel & crystal prism flora)',
    ['spirals-grids-tessellations', 'ice-glass-iridescence'],
    { kind: 'prismslice', stemFlex: 0.13 },
    [1.6, 4.4], ['Ultraviolet', 'Glacier vein', 'Sea glass', 'Night orchid'],
    ['pinwheel', 'galaxy', 'spiral', 'prism', 'spore', 'wheel'],
  ],
]

export const COSMIC_ATLAS_TAGS = {}

for (const [id, name, habitat, archetype, echo, tags, spec, height, palettes, nouns] of COSMIC_ATLAS) {
  COSMIC_ATLAS_TAGS[id] = tags
  defineFamily({
    id, name, habitat, echo,
    about: `Cosmic/geothermal/glitch-space procedural flora (${archetype}: ${spec.kind}) with zero-tear articulated motion and bioluminescent energy conduits.`,
    height, skins: { plain: 3, banded: 2, marbled: 1 }, palettes, roots: { web: 2 }, nouns,
    genes: {
      stemLength: [0.55, 1.85], tipSize: [0.7, 1.4],
      run: [0.45, 0.95], ring: [0.35, 0.9], spark: [0.3, 0.85], veins: [0.35, 0.9],
      signal: [-1.1, 1.1], train: [2.0, 5.2], sharp: [0.45, 0.85],
      breath: [0, 0.18], beat: [0, 0.16], tempo: [0.15, 0.42], restless: [0.15, 0.55], wave: [0.12, 0.45],
    },
    build: BUILDERS[archetype](spec),
  })
}
