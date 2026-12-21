// 30 Ernst Haeckel & botanical 3D Gielis superformula, skeletal lattice, split geode,
// ammonite coil, star cactus & colony families compiled via src/flora/superform.js.
import { defineFamily } from './registry.js'
import { makeSuperBuilder } from '../flora/superform.js'

const FLOAT_GENES = { hover: [0.45, 0.95], roam: [0.15, 0.55], spin: [0.04, 0.22] }

const ATLAS = [
  // 1-5: Radiolaria, sea urchins, starfruit, fluted gourds, split crystal geodes
  ['radiolaria', 'Glassstars', 'adrift', 'radiolarians and glass plankton', ['plankton-blooms', 'ice-glass-iridescence'], true,
    {
      archetype: 'radiolaria', drift: true, radius: 0.34,
      plans: { sphereCage: 3, triPod: 3, spindle: 2, crownBell: 2 },
      s1: [6, 0.42, 1.38, 1.38], s2: [6, 0.52, 1.4, 1.4], mRange: [5, 8], glass: true, pearl: 0.72,
    },
    ['Glacier vein', 'Deep lagoon', 'Sea glass', 'Void bloom'], ['radiolaria', 'star', 'silica', 'lattice', 'plankton']],

  ['starurchin', 'Spinestars', 'reef', 'sea urchins and starfish', ['reef-shell-crawlers', 'sea-anemones'], true,
    {
      archetype: 'urchin', radius: 0.42, baseAnchor: 'holdfast',
      plans: { monolith: 3, reefCluster: 3, highCrown: 3, starTest: 2 },
      s1: [5, 0.65, 1.55, 1.55], s2: [2, 1.85, 1.25, 1.25], mRange: [5, 8], scale: [1.26, 0.68, 1.26], ornamentCount: 28,
    },
    ['Ember reef', 'Night orchid', 'Deep lagoon', 'Coral noon'], ['urchin', 'star', 'spine', 'test', 'shell']],

  ['starfruitpod', 'Carambolas', 'bloom', 'starfruit carambola', ['tropical-tree-fruit', 'lantern-berries'], false,
    {
      archetype: 'starfruit', pendulous: true, radius: 0.23, baseAnchor: 'rosette',
      plans: { weepingBough: 3, candelabra: 3, archTrellis: 2, sprayCluster: 2 },
      s1: [5, 0.30, 1.28, 1.28], s2: [2, 1.5, 1.5, 1.5], mRange: [5, 6], scale: [0.98, 1.36, 0.98], core: 'star',
    },
    ['Sulphur vent', 'Mango shade', 'Hot spring', 'Toxic lime'], ['starfruit', 'carambola', 'pod', 'lantern', 'wing']],

  ['gourdstar', 'Ribgourds', 'meadow', 'turban squash and fluted gourds', ['melons-gourds', 'squashes-gourds-veg'], false,
    {
      archetype: 'gourd', radius: 0.34, baseAnchor: 'rosette',
      plans: { vineCluster: 3, turbanMonolith: 3, trellisArch: 2, stackedSquash: 2 },
      s1: [10, 1.15, 2.2, 2.2], s2: [2, 2.2, 1.4, 1.4], mRange: [8, 12], scale: [1.24, 0.78, 1.24],
    },
    ['Mango shade', 'Kelp forge', 'Sulphur vent', 'Copper dusk'], ['gourd', 'squash', 'rib', 'melon', 'shell']],

  ['geodeegg', 'Crystovums', 'dryland', 'nothing: a cracked crystal egg clutch', ['mineral-crystals', 'bones-shells-moults'], false,
    {
      archetype: 'geode', radius: 0.40, baseAnchor: 'rock',
      plans: { splitClutch: 3, openHalves: 3, cairn: 2, nestBowl: 2 },
      s1: [7, 1.35, 1.8, 1.8], s2: [2, 1.4, 1.8, 1.2], mRange: [6, 9], facet: true, core: 'crystal',
    },
    ['Ultraviolet', 'Void bloom', 'Glacier vein', 'Bruised plum'], ['geode', 'ovum', 'egg', 'crystal', 'clutch']],

  // 6-10: Prism pods, diatoms, earthstar puffballs, helical auger conches, star cacti
  ['prismpod', 'Facetpods', 'sky', 'nothing: a faceted geometric seed prism', ['polyhedra-solids', 'ice-glass-iridescence'], false,
    {
      archetype: 'prismpod', radius: 0.22, baseAnchor: 'buttress',
      plans: { stalkedPrisms: 3, pendulousChime: 3, prismSpire: 2, starburst: 2 },
      s1: [4, 0.52, 0.86, 0.86], s2: [4, 0.52, 0.86, 0.86], mRange: [4, 6], facet: true, glass: true, pearl: 0.82, core: 'crystal',
    },
    ['Glacier vein', 'Cobalt fire', 'Ultraviolet', 'Ink and milk'], ['prism', 'octahedron', 'facet', 'pod', 'gem']],

  ['diatomstar', 'Silicawheels', 'adrift', 'marine diatoms', ['plankton-blooms', 'sea-drifters'], true,
    {
      archetype: 'diatom', drift: true, radius: 0.36,
      plans: { wheel: 3, chain: 3, triStar: 2, boat: 2 },
      s1: [8, 0.48, 1.5, 1.5], s2: [4, 2.4, 1.25, 1.25], mRange: [6, 10], scale: [1.34, 0.34, 1.34], glass: true, pearl: 0.78,
    },
    ['Sea glass', 'Deep lagoon', 'Glacier vein', 'Hot spring'], ['diatom', 'wheel', 'silica', 'frustule', 'disc']],

  ['sporeurchin', 'Puffspines', 'rot', 'spiny puffball and earthstar', ['puffballs', 'earthstars'], false,
    {
      archetype: 'earthstar', radius: 0.34, baseAnchor: 'sprawl',
      plans: { earthstar: 3, starburst: 3, stalkedPuff: 2, clusteredMound: 2 },
      s1: [6, 0.88, 1.5, 1.5], s2: [3, 1.5, 1.2, 1.2], mRange: [5, 8],
    },
    ['Royal rot', 'Toxic lime', 'Night orchid', 'Sulphur vent'], ['puffball', 'earthstar', 'spore', 'urchin', 'burst']],

  ['helixshell', 'Twistconches', 'reef', 'auger shells and turret corals', ['reef-shell-crawlers', 'spirals-grids-tessellations'], true,
    {
      archetype: 'helixshell', radius: 0.32, baseAnchor: 'rock',
      plans: { augerSpire: 3, twinTurrets: 3, archSpire: 2, coralCandelabra: 2 },
      s1: [5, 0.82, 1.6, 1.6], s2: [2, 1.6, 1.4, 1.4], mRange: [5, 7], twist: 1.25, pearl: 0.58,
    },
    ['Copper dusk', 'Deep lagoon', 'Coral noon', 'Pearl moth'], ['conch', 'helix', 'spire', 'shell', 'turret']],

  ['cactusstar', 'Astrolobes', 'dryland', 'star cactus astrophytum', ['barrel-globe-cacti', 'living-stones'], false,
    {
      archetype: 'cactus', radius: 0.42, baseAnchor: 'rock',
      plans: { heroDome: 3, moundColony: 3, columnarStar: 2, tieredTotem: 2 },
      s1: [5, 0.56, 1.72, 1.72], s2: [2, 2.3, 1.5, 1.5], mRange: [5, 8], scale: [1.14, 0.96, 1.14],
    },
    ['Verdigris', 'Jade smoke', 'Kelp forge', 'Dust lily'], ['cactus', 'astrophytum', 'rib', 'star', 'dome']],

  // 11-15: Horned melons, armored octapods, star-anise pentablooms, crystal eggs, triskelion pods
  ['ribbedmelon', 'Lanternmelons', 'meadow', 'cantaloupe and horned kiwano melon', ['melons-gourds', 'field-gourds-roots'], false,
    {
      archetype: 'melon', radius: 0.34, baseAnchor: 'rosette',
      plans: { melonPatch: 3, hornedHero: 3, vineArch: 2, stalkedMelon: 2 },
      s1: [10, 1.65, 2.3, 2.3], s2: [2, 1.9, 1.9, 1.9], mRange: [8, 12], scale: [1.12, 0.94, 1.12],
    },
    ['Hot spring', 'Mango shade', 'Verdigris', 'Sulphur vent'], ['melon', 'kiwano', 'gourd', 'rind', 'orb']],

  ['octapod', 'Eightvaults', 'between', 'nothing: an eight-lobed vaulted spore arch', ['polyhedra-solids', 'bones-shells-moults'], false,
    {
      archetype: 'octapod', radius: 0.22, baseAnchor: 'buttress',
      plans: { vaultArch: 3, armoredTotem: 3, candelabra: 2, carapaceMound: 2 },
      s1: [8, 0.58, 1.15, 1.15], s2: [4, 0.85, 1.2, 1.2], mRange: [6, 9], ornament: 'plates', ornamentCount: 10, pearl: 0.42,
    },
    ['Void bloom', 'Ink and milk', 'Bruised plum', 'Cobalt fire'], ['octapod', 'vault', 'arch', 'carapace', 'pod']],

  ['pentabloom', 'Fivecups', 'bloom', 'star-anise and five-petalled lantern flower', ['lantern-pod-flowers', 'spice-pods-stars'], false,
    {
      archetype: 'pentabloom', radius: 0.23, baseAnchor: 'rosette',
      plans: { bouquet: 3, spireSpray: 3, starArch: 2, solitaryChalice: 2 },
      s1: [5, 0.30, 1.15, 1.15], s2: [3, 1.25, 1.75, 0.95], mRange: [5, 6], crater: 0.54, core: 'orb',
    },
    ['Coral noon', 'Salt rose', 'Blood moon', 'Night orchid'], ['star', 'cup', 'bloom', 'anise', 'chalice']],

  ['crystalegg', 'Prismovums', 'dryland', 'nothing: an iridescent crystalline egg cluster', ['mineral-crystals', 'ice-glass-iridescence'], false,
    {
      archetype: 'crystalegg', radius: 0.33, baseAnchor: 'rock',
      plans: { druseCluster: 3, monolithShard: 3, splitPrism: 2, archCluster: 2 },
      s1: [6, 1.2, 0.90, 0.90], s2: [2, 1.25, 1.6, 1.0], mRange: [5, 8], scale: [0.78, 1.38, 0.78], facet: true, glass: true, pearl: 0.84, core: 'crystal',
    },
    ['Glacier vein', 'Ultraviolet', 'Sea glass', 'Pearl moth'], ['crystal', 'egg', 'prism', 'shard', 'ovum']],

  ['triskelpod', 'Threespirals', 'mire', 'nothing: a three-winged swirling triskelion pod', ['spirals-grids-tessellations', 'impossible-surfaces'], false,
    {
      archetype: 'triskelpod', radius: 0.25, baseAnchor: 'stilts',
      plans: { starburst: 3, whirlStalks: 3, spiralTotem: 2, swampArch: 2 },
      s1: [3, 0.34, 1.2, 1.2], s2: [3, 0.95, 1.3, 1.3], mRange: [3, 4], twist: 1.05, ornament: 'tendrils', ornamentCount: 8,
    },
    ['Toxic lime', 'Night orchid', 'Deep lagoon', 'Royal rot'], ['triskelion', 'spiral', 'wing', 'pod', 'vortex']],

  // 16-20: Lacy physalis lanterns, polyhedral spore spheres, barnacle totems, nebula eggs, hinged bivalves
  ['lanternshell', 'Glowbells', 'rot', 'physalis chinese lantern pod', ['lantern-berries', 'lantern-pod-flowers'], false,
    {
      archetype: 'lantern', pendulous: true, radius: 0.23, baseAnchor: 'rosette',
      plans: { weepingLanterns: 3, lanternArch: 3, candelabra: 2, solitaryBell: 2 },
      s1: [6, 0.85, 1.65, 1.65], s2: [2, 1.35, 1.8, 1.1], mRange: [5, 7], scale: [0.95, 1.26, 0.95], glass: true,
    },
    ['Ember reef', 'Blood moon', 'Mango shade', 'Sulphur vent'], ['lantern', 'physalis', 'husk', 'bell', 'cage']],

  ['sporesphere', 'Polyballs', 'adrift', 'nothing: a drifting polyhedral spore sphere', ['sky-drifters', 'polyhedra-solids'], false,
    {
      archetype: 'sporesphere', drift: true, radius: 0.35,
      plans: { polyBurr: 3, twinDrift: 3, ringedSpore: 2, jellyBurr: 2 },
      s1: [6, 0.62, 1.2, 1.2], s2: [6, 0.62, 1.2, 1.2], mRange: [5, 8], spikes: 6, spikeAmp: 0.22, ornament: 'urchinSpines', ornamentCount: 16,
    },
    ['Ultraviolet', 'Cobalt fire', 'Void bloom', 'Night orchid'], ['spore', 'sphere', 'polyhedron', 'drifter', 'burr']],

  ['shelltotem', 'Stackcarapaces', 'reef', 'stacked barnacles and coral plates', ['reef-shell-crawlers', 'plate-lettuce-corals'], true,
    {
      archetype: 'shelltotem', radius: 0.29, baseAnchor: 'rock',
      plans: { barnacleSpire: 3, reefStack: 3, pagodaArch: 2, fanColony: 2 },
      s1: [7, 0.68, 1.4, 1.4], s2: [4, 2.1, 1.4, 1.4], mRange: [6, 9], scale: [1.28, 0.58, 1.28], ornament: 'cups', ornamentCount: 10, pearl: 0.45,
    },
    ['Copper dusk', 'Coral noon', 'Jade smoke', 'Pearl moth'], ['barnacle', 'carapace', 'totem', 'tier', 'plate']],

  ['nebulaegg', 'Voidovums', 'sky', 'nothing: a hovering bioluminescent nebula egg', ['sky-drifters', 'ice-glass-iridescence'], false,
    {
      archetype: 'nebulaegg', drift: true, radius: 0.35,
      plans: { orbitalCage: 3, twinOrbit: 3, spindle: 2, cometEgg: 2 },
      s1: [5, 1.4, 1.8, 1.8], s2: [2, 1.6, 2.0, 1.4], mRange: [4, 7], scale: [0.86, 1.32, 0.86], glass: true, pearl: 0.85,
    },
    ['Void bloom', 'Ultraviolet', 'Glacier vein', 'Cobalt fire'], ['nebula', 'egg', 'halo', 'ovum', 'aether']],

  ['bivalveflora', 'Clamchalices', 'reef', 'giant clam and reef bivalve', ['reef-shell-crawlers', 'mushroom-corals-zoanthids'], true,
    {
      archetype: 'bivalve', radius: 0.42, baseAnchor: 'rock',
      plans: { giantClam: 3, reefTrio: 3, stalkedScallop: 2, clamTower: 2 },
      s1: [12, 1.4, 2.0, 2.0], s2: [2, 1.4, 1.25, 1.8], mRange: [10, 14], scale: [1.28, 0.78, 1.04], pearl: 0.72,
    },
    ['Deep lagoon', 'Pearl moth', 'Salt rose', 'Sea glass'], ['clam', 'bivalve', 'scallop', 'pearl', 'shell']],

  // 21-25: Logarithmic ammonite coils, crown-of-thorns urchins, calabash gourds, barrel cacti, glass sponges
  ['ammonitebud', 'Coilshells', 'reef', 'nautilus and ammonite spiral shells', ['reef-shell-crawlers', 'spirals-grids-tessellations'], true,
    {
      archetype: 'ammonite', radius: 0.36, baseAnchor: 'rock',
      plans: { monumentCoil: 3, spireCluster: 3, vaultedArch: 2, stalkedCoils: 2 },
      s1: [8, 1.1, 1.8, 1.8], s2: [2, 1.6, 1.5, 1.5], mRange: [6, 10], pearl: 0.58,
    },
    ['Copper dusk', 'Pearl moth', 'Dust lily', 'Deep lagoon'], ['ammonite', 'nautilus', 'coil', 'shell', 'rib']],

  ['crownurchin', 'Diademstars', 'reef', 'crown-of-thorns starfish and sea urchin', ['reef-shell-crawlers', 'sea-anemones'], true,
    {
      archetype: 'crownurchin', radius: 0.42, baseAnchor: 'holdfast',
      plans: { diadem: 3, colonyMound: 3, tieredSpire: 2, scepter: 2 },
      s1: [7, 0.45, 1.5, 1.5], s2: [3, 1.6, 1.3, 1.3], mRange: [6, 9], scale: [1.26, 0.76, 1.26], crater: 0.44, core: 'star',
    },
    ['Blood moon', 'Ember reef', 'Night orchid', 'Bruised plum'], ['crown', 'urchin', 'diadem', 'starfish', 'thorn']],

  ['flutegourd', 'Chimegourds', 'dryland', 'bottle gourd and ribbed calabash', ['melons-gourds', 'squashes-gourds-veg'], false,
    {
      archetype: 'calabash', radius: 0.30, baseAnchor: 'corm',
      plans: { bottleTotem: 3, hangingCalabash: 3, desertCluster: 2, heroBottle: 2 },
      s1: [8, 1.25, 2.0, 2.0], s2: [4, 1.25, 1.6, 1.6], mRange: [6, 10], scale: [0.96, 1.28, 0.96],
    },
    ['Kelp forge', 'Sulphur vent', 'Dust lily', 'Copper dusk'], ['calabash', 'gourd', 'flute', 'bottle', 'totem']],

  ['stellacactus', 'Starbarrels', 'dryland', 'golden barrel and star-ribbed cactus', ['barrel-globe-cacti', 'rosette-succulents'], false,
    {
      archetype: 'barrelcactus', radius: 0.34, baseAnchor: 'rock',
      plans: { barrelClump: 3, monolithBarrel: 3, candelabra: 2, twinPillars: 2 },
      s1: [8, 0.52, 1.65, 1.65], s2: [2, 2.15, 1.4, 1.4], mRange: [7, 11], scale: [1.06, 1.14, 1.06],
    },
    ['Verdigris', 'Toxic lime', 'Sulphur vent', 'Jade smoke'], ['barrel', 'cactus', 'star', 'spine', 'colony']],

  ['glassurchin', 'Crystalburrs', 'mire', 'glass sponge and spiny sea urchin', ['sponges', 'ice-glass-iridescence'], true,
    {
      archetype: 'glasssponge', radius: 0.28, baseAnchor: 'holdfast',
      plans: { starburst: 3, vaseBasket: 3, twinSpire: 2, burrCluster: 2 },
      s1: [6, 0.44, 1.35, 1.35], s2: [3, 1.15, 1.4, 1.4], mRange: [5, 8], glass: true, pearl: 0.80,
    },
    ['Sea glass', 'Glacier vein', 'Hot spring', 'Deep lagoon'], ['sponge', 'glass', 'urchin', 'spicule', 'burr']],

  // 26-30: Honeycomb hexacorals, bird's-nest chalices, faceted monolith spore gems, winged aether pods, silk chrysalids
  ['hexacoral', 'Sixpolyps', 'reef', 'honeycomb brain coral and star coral', ['brain-boulder-corals', 'mushroom-corals-zoanthids'], true,
    {
      archetype: 'hexacoral', radius: 0.32, baseAnchor: 'rock',
      plans: { reefBoulder: 3, tableCoral: 3, branchingStag: 2, towerCoral: 2 },
      s1: [6, 1.6, 1.2, 1.2], s2: [4, 1.8, 1.3, 1.3], mRange: [5, 8], scale: [1.18, 0.88, 1.18], crater: 0.28,
    },
    ['Coral noon', 'Ember reef', 'Hot spring', 'Salt rose'], ['coral', 'polyp', 'hex', 'mound', 'reef']],

  ['orbcluster', 'Pearlheaps', 'rot', 'bird-nest fungus and slime-mould spheres', ['birds-nest-fungi', 'slime-moulds'], false,
    {
      archetype: 'birdnest', radius: 0.34, baseAnchor: 'sprawl',
      plans: { nestCluster: 3, monumentChalice: 3, stalkedCups: 2, shelfNests: 2 },
      s1: [8, 1.05, 1.6, 1.6], s2: [2, 1.35, 1.4, 1.4], mRange: [7, 10], pearl: 0.65,
    },
    ['Royal rot', 'Bruised plum', 'Pearl moth', 'Sulphur vent'], ['nest', 'peridiole', 'orb', 'egg', 'chalice']],

  ['sporegem', 'Jewelspores', 'dryland', 'nothing: a solitary faceted crystal spore gem', ['mineral-crystals', 'polyhedra-solids'], false,
    {
      archetype: 'sporegem', radius: 0.40, baseAnchor: 'rock',
      plans: { monolith: 3, twinSpires: 3, crownCluster: 2, cleftCrystal: 2 },
      s1: [5, 0.48, 0.78, 0.78], s2: [4, 0.68, 0.92, 0.92], mRange: [5, 7], scale: [0.90, 1.44, 0.90], facet: true, glass: true, pearl: 0.88, core: 'crystal',
    },
    ['Cobalt fire', 'Ultraviolet', 'Glacier vein', 'Void bloom'], ['gem', 'crystal', 'monolith', 'facet', 'prism']],

  ['aetherpod', 'Skyseeds', 'adrift', 'nothing: a winged hovering aether seed pod', ['sky-drifters', 'gliding-rolling-seeds'], false,
    {
      archetype: 'aetherpod', drift: true, radius: 0.35,
      plans: { wingGlider: 3, tandemPod: 3, ringGlider: 2, swarmPod: 2 },
      s1: [4, 0.32, 1.18, 1.18], s2: [2, 1.25, 1.8, 1.15], mRange: [4, 6], scale: [1.22, 1.08, 1.22], twist: 0.65, glass: true, pearl: 0.76,
    },
    ['Sea glass', 'Glacier vein', 'Night orchid', 'Void bloom'], ['aether', 'wing', 'glider', 'seed', 'drifter']],

  ['chrysalispod', 'Silkchrysalids', 'canopy', 'nothing: a hanging iridescent chrysalis arch', ['bones-shells-moults', 'organs-flesh'], false,
    {
      archetype: 'chrysalis', pendulous: true, radius: 0.21, baseAnchor: 'rosette',
      plans: { canopyArch: 3, weepingBough: 3, candelabra: 2, clusterNest: 2 },
      s1: [6, 1.45, 1.7, 1.7], s2: [3, 1.3, 1.85, 1.1], mRange: [5, 7], scale: [0.76, 1.45, 0.76], pearl: 0.78,
    },
    ['Night orchid', 'Bruised plum', 'Salt rose', 'Pearl moth'], ['chrysalis', 'cocoon', 'arch', 'pupa', 'shell']],
]

export const SUPER_ATLAS_TAGS = {}

for (const [id, name, habitat, echo, tags, water, spec, palettes, nouns] of ATLAS) {
  SUPER_ATLAS_TAGS[id] = tags
  const isFloat = !!spec.drift
  const m1 = spec.s1[0]
  const isHeavyGround = spec.archetype === 'geode' || spec.archetype === 'cactus' || spec.archetype === 'barrelcactus'
    || spec.archetype === 'bivalve' || spec.archetype === 'hexacoral' || spec.archetype === 'sporegem'
    || spec.archetype === 'urchin' || spec.archetype === 'crownurchin' || spec.archetype === 'birdnest'
  defineFamily({
    id,
    name,
    habitat,
    echo,
    water,
    about: `Sculpted 3D Gielis superformula & Ernst Haeckel flora (${spec.archetype}, ${m1}-fold symmetry${spec.glass ? ', silica lattice' : ''}${spec.facet ? ', faceted crystal' : ''}) with multi-plan growth and high-relief crevice shading.`,
    height: isFloat ? [0.85, 3.1] : [0.6, 2.5],
    skins: { mottled: 3, marbled: 2, banded: 2, spotted: 2, plain: 1 },
    palettes,
    roots: isFloat ? { none: 1 } : { buttress: 2, sprawl: 2, loops: 1, stilts: 1 },
    nouns,
    genes: {
      stemLength: [0.65, 1.65],
      tipSize: [0.75, 1.32],
      breath: isHeavyGround ? [0.02, 0.08] : [0.08, 0.28],
      beat: [0.05, 0.28],
      throb: isHeavyGround ? [0.02, 0.08] : [0.08, 0.24],
      restless: [0.15, 0.85],
      wave: [0.15, 0.7],
      run: [0.25, 0.85],
      ring: [0.25, 0.85],
      spark: [0.2, 0.75],
      shy: [0.1, 0.7],
      ...(isFloat ? FLOAT_GENES : {}),
    },
    build: makeSuperBuilder(spec),
  })
}
