// 20 distinct Kinetic, Clockwork & Impossible-Geometry flora families compiled via src/flora/kinetic.js.
import { defineFamily } from './registry.js'
import { makeKineticBuilder } from '../flora/kinetic.js'

const ATLAS = [
  // 1-4: Tensegrity Canopy Trees
  [
    'kinxtensegrity', 'Strutspire', 'sky',
    'nothing: a levitating tensegrity strut tower',
    ['impossible-surfaces', 'polyhedra-solids'],
    { archetype: 'tensegrity', style: 'tower', glass: true },
    [2.0, 5.2], ['Cobalt fire', 'Glacier vein', 'Ultraviolet', 'Sea glass'],
    ['tensegrity', 'strut', 'cable', 'spire', 'silk', 'canopy'],
  ],
  [
    'kinxcabletree', 'Tensionbough', 'canopy',
    'umbrella acacia and silk tension web',
    ['acacias-savanna-trees', 'webs-whips'],
    { archetype: 'tensegrity', style: 'canopy', glass: true },
    [2.4, 6.2], ['Verdigris', 'Copper dusk', 'Hot spring', 'Sulphur vent'],
    ['tensegrity', 'canopy', 'cable', 'web', 'umbrella', 'bough'],
  ],
  [
    'kinxfloatstrut', 'Levibone', 'dryland',
    'nothing: a needle-tower of suspended bone struts',
    ['bones-shells-moults', 'impossible-surfaces'],
    { archetype: 'tensegrity', style: 'needle', glass: true },
    [2.2, 5.8], ['Ink and milk', 'Pearl moth', 'Dust lily', 'Glacier vein'],
    ['needle', 'strut', 'bone', 'tension', 'tower', 'filament'],
  ],
  [
    'kinxsilkbridge', 'Harpbridge', 'between',
    'nothing: a twin-pylon cable-stayed silk arch',
    ['webs-whips', 'impossible-surfaces'],
    { archetype: 'tensegrity', style: 'bridge', glass: true },
    [1.6, 4.4], ['Night orchid', 'Void bloom', 'Ultraviolet', 'Deep lagoon'],
    ['bridge', 'pylon', 'harp', 'cable', 'silk', 'arch'],
  ],

  // 5-8: Mobius & Klein-Bottle Ribbon Plants
  [
    'kinxmobius', 'Oneface', 'between',
    'nothing: a single-sided glowing Mobius ribbon',
    ['impossible-surfaces', 'ice-glass-iridescence'],
    { archetype: 'mobius', style: 'mobius', glass: false, halfTwists: 1, width: 0.12 },
    [1.0, 3.2], ['Ultraviolet', 'Cobalt fire', 'Night orchid', 'Sea glass'],
    ['mobius', 'ribbon', 'loop', 'strip', 'surface', 'pulse'],
  ],
  [
    'kinxklein', 'Glassklein', 'sky',
    'nothing: a translucent figure-8 Klein bottle',
    ['impossible-surfaces', 'ice-glass-iridescence'],
    { archetype: 'mobius', style: 'klein', glass: true },
    [1.1, 3.4], ['Glacier vein', 'Sea glass', 'Void bloom', 'Deep lagoon'],
    ['klein', 'bottle', 'glass', 'vessel', 'helix', 'loop'],
  ],
  [
    'kinxribbonknot', 'Trefoilband', 'mire',
    'nothing: a twisted trefoil torus-knot ribbon',
    ['impossible-surfaces', 'spirals-grids-tessellations'],
    { archetype: 'mobius', style: 'knot', glass: true },
    [1.0, 3.0], ['Toxic lime', 'Night orchid', 'Ember reef', 'Bruised plum'],
    ['trefoil', 'knot', 'ribbon', 'twist', 'band', 'loop'],
  ],
  [
    'kinxtoroidloop', 'Helixtorus', 'reef',
    'nothing: a helical glass Mobius toroid',
    ['impossible-surfaces', 'spirals-grids-tessellations'],
    { archetype: 'mobius', style: 'toroid', glass: true },
    [1.0, 3.1], ['Hot spring', 'Deep lagoon', 'Glacier vein', 'Coral noon'],
    ['toroid', 'torus', 'helix', 'glass', 'ring', 'portal'],
  ],

  // 9-12: Origami / Miura-Fold Creased Flora
  [
    'kinxorigami', 'Foldspire', 'dryland',
    'nothing: a Miura-fold pleated origami tower',
    ['polyhedra-solids', 'spirals-grids-tessellations'],
    { archetype: 'origami', style: 'miura', glass: false },
    [1.3, 3.8], ['Ink and milk', 'Pearl moth', 'Copper dusk', 'Cobalt fire'],
    ['origami', 'miura', 'fold', 'pleat', 'crease', 'spire'],
  ],
  [
    'kinxmiurafan', 'Pleatfan', 'canopy',
    'pleated fan palm',
    ['fan-palms', 'spirals-grids-tessellations'],
    { archetype: 'origami', style: 'fan', glass: false },
    [1.5, 4.5], ['Verdigris', 'Jade smoke', 'Kelp forge', 'Sea glass'],
    ['fan', 'pleat', 'origami', 'miura', 'frond', 'palm'],
  ],
  [
    'kinxcranebloom', 'Foldcrane', 'bloom',
    'crane orchid and folded paper blossom',
    ['orchids', 'polyhedra-solids'],
    { archetype: 'origami', style: 'crane', glass: false },
    [0.8, 2.4], ['Salt rose', 'Pearl moth', 'Coral noon', 'Glacier vein'],
    ['crane', 'origami', 'wing', 'fold', 'bloom', 'crest'],
  ],
  [
    'kinxsolarsail', 'Origamilotus', 'bloom',
    'faceted lotus and origami solar sail',
    ['water-lilies-lotuses', 'polyhedra-solids'],
    { archetype: 'origami', style: 'sail', glass: true },
    [1.0, 3.0], ['Mango shade', 'Sulphur vent', 'Glacier vein', 'Coral noon'],
    ['sail', 'solar', 'lotus', 'origami', 'facet', 'foil'],
  ],

  // 13-16: Clockwork Orrery & Astrolabe Trees
  [
    'kinxorrery', 'Gearorrery', 'between',
    'nothing: a clockwork planetary orrery tree',
    ['spirals-grids-tessellations', 'polyhedra-solids'],
    { archetype: 'clockwork', style: 'orrery' },
    [1.6, 4.4], ['Copper dusk', 'Sulphur vent', 'Cobalt fire', 'Kelp forge'],
    ['orrery', 'clockwork', 'gear', 'planet', 'brass', 'wheel'],
  ],
  [
    'kinxgearbush', 'Cogthicket', 'thicket',
    'nothing: an interlocking chitin gear shrub',
    ['spirals-grids-tessellations', 'bones-shells-moults'],
    { archetype: 'clockwork', style: 'gearbush' },
    [1.2, 3.4], ['Copper dusk', 'Ember reef', 'Dust lily', 'Sulphur vent'],
    ['gear', 'cog', 'wheel', 'chitin', 'clockwork', 'thicket'],
  ],
  [
    'kinxastrolabe', 'Armillary', 'sky',
    'nothing: a botanical armillary astrolabe',
    ['spirals-grids-tessellations', 'mineral-crystals'],
    { archetype: 'clockwork', style: 'astrolabe' },
    [1.5, 4.2], ['Cobalt fire', 'Copper dusk', 'Void bloom', 'Sulphur vent'],
    ['astrolabe', 'armillary', 'meridian', 'ring', 'sphere', 'clockwork'],
  ],
  [
    'kinxpendulum', 'Tickspire', 'rot',
    'nothing: an escapement clock-tower pendulum plant',
    ['spirals-grids-tessellations', 'polyhedra-solids'],
    { archetype: 'clockwork', style: 'pendulum' },
    [1.7, 4.6], ['Copper dusk', 'Blood moon', 'Sulphur vent', 'Bruised plum'],
    ['pendulum', 'escapement', 'gear', 'bob', 'clockwork', 'spire'],
  ],

  // 17-20: Gothic Rib-Vault & Stained-Glass Trees
  [
    'kinxgothic', 'Vaultspire', 'canopy',
    'nothing: a rib-vaulted Gothic cathedral tree',
    ['polyhedra-solids', 'ice-glass-iridescence'],
    { archetype: 'gothic', style: 'vault' },
    [2.6, 6.8], ['Night orchid', 'Cobalt fire', 'Blood moon', 'Ultraviolet'],
    ['gothic', 'vault', 'arch', 'rib', 'spire', 'cathedral'],
  ],
  [
    'kinxrosewindow', 'Roseglass', 'bloom',
    'stained-glass rose blossom',
    ['roses', 'ice-glass-iridescence'],
    { archetype: 'gothic', style: 'rose' },
    [1.4, 4.0], ['Blood moon', 'Cobalt fire', 'Ultraviolet', 'Ember reef'],
    ['rose', 'window', 'stained-glass', 'tracery', 'mullion', 'gothic'],
  ],
  [
    'kinxbuttress', 'Flyarch', 'canopy',
    'buttressed rainforest emergent and flying arch',
    ['rainforest-emergents', 'banyans-figs'],
    { archetype: 'gothic', style: 'buttress' },
    [2.8, 7.2], ['Copper dusk', 'Deep lagoon', 'Night orchid', 'Dust lily'],
    ['buttress', 'arch', 'flying', 'gothic', 'pinnacle', 'nave'],
  ],
  [
    'kinxcathedral', 'Choirspire', 'dryland',
    'nothing: a multi-spired stained-glass cathedral flora',
    ['polyhedra-solids', 'mineral-crystals', 'ice-glass-iridescence'],
    { archetype: 'gothic', style: 'cathedral' },
    [2.4, 6.4], ['Void bloom', 'Blood moon', 'Cobalt fire', 'Bruised plum'],
    ['cathedral', 'spire', 'gothic', 'lancet', 'vault', 'stained-glass'],
  ],
]

export const KINETIC_ATLAS_TAGS = {}

const ARCHETYPE_LABEL = {
  tensegrity: 'tensegrity floating-strut and glowing silk-cable architecture',
  mobius: 'non-orientable topological ribbon surface with continuous bioluminescent flow',
  origami: 'Miura-fold creased origami geometry with luminous fold highlights',
  clockwork: 'interlocking toothed clockwork gear and armillary mechanism',
  gothic: 'Gothic pointed-arch flying buttresses, rib vaults and stained-glass tracery',
}

for (const [id, name, habitat, echo, tags, spec, height, palettes, nouns] of ATLAS) {
  KINETIC_ATLAS_TAGS[id] = tags
  const isMobius = spec.archetype === 'mobius'
  const isClock = spec.archetype === 'clockwork'
  defineFamily({
    id,
    name,
    habitat,
    echo,
    water: habitat === 'reef',
    about: `Kinetic alien flora built with ${ARCHETYPE_LABEL[spec.archetype]} (${spec.style}).`,
    height,
    skins: { plain: 5, mottled: 1 },
    palettes,
    roots: { none: 1 },
    nouns,
    genes: {
      stemLength: [0.65, 1.65],
      tipSize: [0.78, 1.32],
      arms: [3, 8],
      girth: [0.02, 0.08],
      breath: [0.05, 0.35],
      beat: [0.05, 0.35],
      throb: [0.08, 0.45],
      restless: [0.1, 0.7],
      wave: [0.15, 0.65],
      run: isMobius ? [0.65, 1.0] : [0.3, 0.85],
      ring: isMobius || isClock ? [0.45, 0.95] : [0.25, 0.75],
      spark: [0.25, 0.8],
      signal: isMobius ? [0.35, 1.1] : [0.2, 0.8],
      train: isMobius ? [2.0, 5.5] : [1.4, 3.8],
      shy: [0.05, 0.45],
    },
    build: makeKineticBuilder(spec),
  })
}
