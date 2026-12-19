// 30 distinct alien & Earth-inspired 3D Gielis superformula & colony families compiled via src/flora/superform.js.
import { defineFamily } from './registry.js'
import { makeSuperBuilder } from '../flora/superform.js'

const FLOAT_GENES = { hover: [0.45, 0.95], roam: [0.15, 0.55], spin: [0.04, 0.22] }

const ATLAS = [
  // 1-5: Radiolaria, sea urchins, starfruit, fluted gourds, geode egg nests
  ['radiolaria', 'Glassstars', 'adrift', 'radiolarians and glass plankton', ['plankton-blooms', 'ice-glass-iridescence'], true,
    { colony: 'floating', drift: true, radius: 0.34, s1: [6, 0.38, 1.4, 1.4], s2: [6, 0.48, 1.4, 1.4], glass: true, pearl: 0.72, ornament: 'rods', ornamentCount: 16, core: 'orb', satellites: 6 },
    ['Glacier vein', 'Deep lagoon', 'Sea glass', 'Void bloom'], ['radiolaria', 'star', 'silica', 'lattice', 'plankton']],

  ['starurchin', 'Spinestars', 'reef', 'sea urchins and starfish', ['reef-shell-crawlers', 'sea-anemones'], true,
    { colony: 'single', radius: 0.46, s1: [5, 0.72, 1.6, 1.6], s2: [2, 1.8, 1.2, 1.2], scale: [1.26, 0.66, 1.26], ornament: 'spines', ornamentCount: 22, seamGlow: 0.85, roots: 'sprawl' },
    ['Ember reef', 'Night orchid', 'Deep lagoon', 'Coral noon'], ['urchin', 'star', 'spine', 'test', 'shell']],

  ['starfruitpod', 'Carambolas', 'bloom', 'starfruit carambola', ['tropical-tree-fruit', 'lantern-berries'], false,
    { colony: 'stalked', stalks: 3, pendulous: true, radius: 0.24, s1: [5, 0.34, 1.32, 1.32], s2: [2, 1.5, 1.5, 1.5], scale: [0.96, 1.34, 0.96], glass: true, core: 'star', seamGlow: 0.88 },
    ['Sulphur vent', 'Mango shade', 'Hot spring', 'Toxic lime'], ['starfruit', 'carambola', 'pod', 'lantern', 'wing']],

  ['gourdstar', 'Ribgourds', 'meadow', 'turban squash and fluted gourds', ['melons-gourds', 'squashes-gourds-veg'], false,
    { colony: 'cluster', members: 5, radius: 0.34, s1: [10, 1.25, 2.2, 2.2], s2: [2, 2.2, 1.4, 1.4], scale: [1.24, 0.78, 1.24], ornament: 'ribs', seamGlow: 0.72, roots: 'sprawl' },
    ['Mango shade', 'Kelp forge', 'Sulphur vent', 'Copper dusk'], ['gourd', 'squash', 'rib', 'melon', 'shell']],

  ['geodeegg', 'Crystovums', 'dryland', 'nothing: a cracked crystal egg clutch', ['mineral-crystals', 'bones-shells-moults'], false,
    { colony: 'nest', members: 5, radius: 0.42, s1: [7, 1.35, 1.8, 1.8], s2: [2, 1.4, 1.8, 1.2], facet: true, ornament: 'rods', ornamentCount: 12, core: 'crystal', roots: 'buttress' },
    ['Ultraviolet', 'Void bloom', 'Glacier vein', 'Bruised plum'], ['geode', 'ovum', 'egg', 'crystal', 'clutch']],

  // 6-10: Prism pods, diatoms, spore urchins, helix shells, star cacti
  ['prismpod', 'Facetpods', 'sky', 'nothing: a faceted geometric seed prism', ['polyhedra-solids', 'ice-glass-iridescence'], false,
    { colony: 'stalked', stalks: 3, radius: 0.23, s1: [4, 0.55, 0.88, 0.88], s2: [4, 0.55, 0.88, 0.88], facet: true, glass: true, pearl: 0.82, core: 'crystal', seamGlow: 0.85 },
    ['Glacier vein', 'Cobalt fire', 'Ultraviolet', 'Ink and milk'], ['prism', 'octahedron', 'facet', 'pod', 'gem']],

  ['diatomstar', 'Silicawheels', 'adrift', 'marine diatoms', ['plankton-blooms', 'sea-drifters'], true,
    { colony: 'floating', drift: true, radius: 0.38, s1: [8, 0.48, 1.5, 1.5], s2: [4, 2.6, 1.25, 1.25], scale: [1.35, 0.36, 1.35], glass: true, pearl: 0.78, ornament: 'beads', ornamentCount: 16, satellites: 4 },
    ['Sea glass', 'Deep lagoon', 'Glacier vein', 'Hot spring'], ['diatom', 'wheel', 'silica', 'frustule', 'disc']],

  ['sporeurchin', 'Puffspines', 'rot', 'spiny puffball and earthstar', ['puffballs', 'earthstars'], false,
    { colony: 'starburst', rays: 6, radius: 0.27, s1: [6, 0.9, 1.5, 1.5], s2: [3, 1.5, 1.2, 1.2], ornament: 'cilia', ornamentCount: 20, seamGlow: 0.78 },
    ['Royal rot', 'Toxic lime', 'Night orchid', 'Sulphur vent'], ['puffball', 'earthstar', 'spore', 'urchin', 'burst']],

  ['helixshell', 'Twistconches', 'reef', 'auger shells and turret corals', ['reef-shell-crawlers', 'spirals-grids-tessellations'], true,
    { colony: 'totem', tiers: 5, radius: 0.27, s1: [5, 0.82, 1.6, 1.6], s2: [2, 1.6, 1.4, 1.4], twist: 1.35, ornament: 'ribs', pearl: 0.52, seamGlow: 0.75 },
    ['Copper dusk', 'Deep lagoon', 'Coral noon', 'Pearl moth'], ['conch', 'helix', 'spire', 'shell', 'turret']],

  ['cactusstar', 'Astrolobes', 'dryland', 'star cactus astrophytum', ['barrel-globe-cacti', 'living-stones'], false,
    { colony: 'single', radius: 0.45, s1: [5, 0.65, 1.7, 1.7], s2: [2, 2.3, 1.5, 1.5], scale: [1.14, 0.96, 1.14], ornament: 'spines', ornamentCount: 20, seamGlow: 0.76, roots: 'buttress' },
    ['Verdigris', 'Jade smoke', 'Kelp forge', 'Dust lily'], ['cactus', 'astrophytum', 'rib', 'star', 'dome']],

  // 11-15: Ribbed melons, octapods, pentablooms, crystal eggs, triskelion pods
  ['ribbedmelon', 'Lanternmelons', 'meadow', 'cantaloupe and horned kiwano melon', ['melons-gourds', 'field-gourds-roots'], false,
    { colony: 'cluster', members: 5, radius: 0.34, s1: [12, 1.75, 2.3, 2.3], s2: [2, 1.9, 1.9, 1.9], scale: [1.12, 0.92, 1.12], flutes: 12, fluteAmp: 0.08, ornament: 'beads', ornamentCount: 14 },
    ['Hot spring', 'Mango shade', 'Verdigris', 'Sulphur vent'], ['melon', 'kiwano', 'gourd', 'rind', 'orb']],

  ['octapod', 'Eightvaults', 'between', 'nothing: an eight-lobed vaulted spore arch', ['polyhedra-solids', 'bones-shells-moults'], false,
    { colony: 'arch', arches: 2, pods: 5, radius: 0.19, s1: [8, 0.58, 1.15, 1.15], s2: [4, 0.85, 1.2, 1.2], ornament: 'plates', ornamentCount: 10, pearl: 0.5 },
    ['Void bloom', 'Ink and milk', 'Bruised plum', 'Cobalt fire'], ['octapod', 'vault', 'arch', 'carapace', 'pod']],

  ['pentabloom', 'Fivecups', 'bloom', 'star-anise and five-petalled lantern flower', ['lantern-pod-flowers', 'spice-pods-stars'], false,
    { colony: 'stalked', stalks: 4, radius: 0.22, s1: [5, 0.32, 1.15, 1.15], s2: [3, 1.25, 1.75, 0.95], crater: 0.48, ornament: 'cilia', ornamentCount: 16, core: 'orb', seamGlow: 0.88 },
    ['Coral noon', 'Salt rose', 'Blood moon', 'Night orchid'], ['star', 'cup', 'bloom', 'anise', 'chalice']],

  ['crystalegg', 'Prismovums', 'dryland', 'nothing: an iridescent crystalline egg cluster', ['mineral-crystals', 'ice-glass-iridescence'], false,
    { colony: 'cluster', members: 5, radius: 0.33, s1: [6, 1.25, 0.92, 0.92], s2: [2, 1.25, 1.6, 1.0], scale: [0.78, 1.38, 0.78], facet: true, glass: true, pearl: 0.86, core: 'crystal', roots: 'buttress' },
    ['Glacier vein', 'Ultraviolet', 'Sea glass', 'Pearl moth'], ['crystal', 'egg', 'prism', 'shard', 'ovum']],

  ['triskelpod', 'Threespirals', 'mire', 'nothing: a three-winged swirling triskelion pod', ['spirals-grids-tessellations', 'impossible-surfaces'], false,
    { colony: 'starburst', rays: 6, radius: 0.27, s1: [3, 0.36, 1.2, 1.2], s2: [3, 0.95, 1.3, 1.3], twist: 1.05, ornament: 'tendrils', ornamentCount: 10, seamGlow: 0.85 },
    ['Toxic lime', 'Night orchid', 'Deep lagoon', 'Royal rot'], ['triskelion', 'spiral', 'wing', 'pod', 'vortex']],

  // 16-20: Lantern shells, spore spheres, shell totems, nebula eggs, bivalves
  ['lanternshell', 'Glowbells', 'rot', 'physalis chinese lantern pod', ['lantern-berries', 'lantern-pod-flowers'], false,
    { colony: 'stalked', stalks: 3, pendulous: true, radius: 0.24, s1: [6, 0.88, 1.7, 1.7], s2: [2, 1.35, 1.8, 1.1], scale: [0.95, 1.26, 0.95], glass: true, core: 'berry', ornament: 'ribs', seamGlow: 0.9 },
    ['Ember reef', 'Blood moon', 'Mango shade', 'Sulphur vent'], ['lantern', 'physalis', 'husk', 'bell', 'cage']],

  ['sporesphere', 'Polyballs', 'adrift', 'nothing: a drifting polyhedral spore sphere', ['sky-drifters', 'polyhedra-solids'], false,
    { colony: 'floating', drift: true, radius: 0.36, s1: [6, 0.62, 1.2, 1.2], s2: [6, 0.62, 1.2, 1.2], spikes: 6, spikeAmp: 0.22, ornament: 'tendrils', ornamentCount: 12, satellites: 4 },
    ['Ultraviolet', 'Cobalt fire', 'Void bloom', 'Night orchid'], ['spore', 'sphere', 'polyhedron', 'drifter', 'burr']],

  ['shelltotem', 'Stackcarapaces', 'reef', 'stacked barnacles and coral plates', ['reef-shell-crawlers', 'plate-lettuce-corals'], true,
    { colony: 'totem', tiers: 5, radius: 0.29, s1: [7, 0.68, 1.4, 1.4], s2: [4, 2.1, 1.4, 1.4], scale: [1.28, 0.58, 1.28], ornament: 'cups', ornamentCount: 10, pearl: 0.45 },
    ['Copper dusk', 'Coral noon', 'Jade smoke', 'Pearl moth'], ['barnacle', 'carapace', 'totem', 'tier', 'plate']],

  ['nebulaegg', 'Voidovums', 'sky', 'nothing: a hovering bioluminescent nebula egg', ['sky-drifters', 'ice-glass-iridescence'], false,
    { colony: 'floating', drift: true, radius: 0.36, s1: [4, 2.3, 2.1, 2.1], s2: [2, 1.7, 2.1, 1.4], scale: [0.86, 1.32, 0.86], glass: true, pearl: 0.9, core: 'orb', ornament: 'beads', ornamentCount: 16, satellites: 5 },
    ['Void bloom', 'Ultraviolet', 'Glacier vein', 'Cobalt fire'], ['nebula', 'egg', 'halo', 'ovum', 'aether']],

  ['bivalveflora', 'Clamchalices', 'reef', 'giant clam and reef bivalve', ['reef-shell-crawlers', 'mushroom-corals-zoanthids'], true,
    { colony: 'nest', members: 4, radius: 0.44, s1: [14, 1.4, 2.0, 2.0], s2: [2, 1.4, 1.25, 1.8], scale: [1.32, 0.74, 1.06], crater: 0.58, ornament: 'beads', ornamentCount: 14, pearl: 0.72, core: 'orb' },
    ['Deep lagoon', 'Pearl moth', 'Salt rose', 'Sea glass'], ['clam', 'bivalve', 'scallop', 'pearl', 'shell']],

  // 21-25: Ammonite buds, crown urchins, flute gourds, star cacti clusters, glass urchins
  ['ammonitebud', 'Coilshells', 'reef', 'nautilus and ammonite spiral shells', ['reef-shell-crawlers', 'spirals-grids-tessellations'], true,
    { colony: 'arch', arches: 2, pods: 5, radius: 0.19, s1: [9, 1.1, 1.8, 1.8], s2: [2, 1.6, 1.5, 1.5], twist: 1.55, ornament: 'ribs', pearl: 0.58, seamGlow: 0.75 },
    ['Copper dusk', 'Pearl moth', 'Dust lily', 'Deep lagoon'], ['ammonite', 'nautilus', 'coil', 'shell', 'rib']],

  ['crownurchin', 'Diademstars', 'reef', 'crown-of-thorns starfish and sea urchin', ['reef-shell-crawlers', 'sea-anemones'], true,
    { colony: 'single', radius: 0.46, s1: [7, 0.45, 1.5, 1.5], s2: [3, 1.6, 1.3, 1.3], scale: [1.26, 0.76, 1.26], crater: 0.36, ornament: 'spines', ornamentCount: 22, core: 'star', seamGlow: 0.88, roots: 'sprawl' },
    ['Blood moon', 'Ember reef', 'Night orchid', 'Bruised plum'], ['crown', 'urchin', 'diadem', 'starfish', 'thorn']],

  ['flutegourd', 'Chimegourds', 'dryland', 'bottle gourd and ribbed calabash', ['melons-gourds', 'squashes-gourds-veg'], false,
    { colony: 'totem', tiers: 4, radius: 0.28, s1: [8, 1.3, 2.0, 2.0], s2: [4, 1.25, 1.6, 1.6], scale: [1.0, 1.14, 1.0], ornament: 'beads', ornamentCount: 12, seamGlow: 0.65 },
    ['Kelp forge', 'Sulphur vent', 'Dust lily', 'Copper dusk'], ['calabash', 'gourd', 'flute', 'bottle', 'totem']],

  ['stellacactus', 'Starbarrels', 'dryland', 'golden barrel and star-ribbed cactus', ['barrel-globe-cacti', 'rosette-succulents'], false,
    { colony: 'cluster', members: 5, radius: 0.34, s1: [8, 0.54, 1.6, 1.6], s2: [2, 2.15, 1.4, 1.4], scale: [1.06, 1.14, 1.06], ornament: 'spines', ornamentCount: 16, seamGlow: 0.82, roots: 'buttress' },
    ['Verdigris', 'Toxic lime', 'Sulphur vent', 'Jade smoke'], ['barrel', 'cactus', 'star', 'spine', 'colony']],

  ['glassurchin', 'Crystalburrs', 'mire', 'glass sponge and spiny sea urchin', ['sponges', 'ice-glass-iridescence'], true,
    { colony: 'starburst', rays: 7, radius: 0.27, s1: [6, 0.44, 1.35, 1.35], s2: [3, 1.15, 1.4, 1.4], glass: true, pearl: 0.82, ornament: 'rods', ornamentCount: 14, core: 'crystal' },
    ['Sea glass', 'Glacier vein', 'Hot spring', 'Deep lagoon'], ['sponge', 'glass', 'urchin', 'spicule', 'burr']],

  // 26-30: Hexacorals, orb clusters, spore gems, aether pods, chrysalis arches
  ['hexacoral', 'Sixpolyps', 'reef', 'honeycomb brain coral and star coral', ['brain-boulder-corals', 'mushroom-corals-zoanthids'], true,
    { colony: 'cluster', members: 6, radius: 0.32, s1: [6, 1.6, 1.2, 1.2], s2: [4, 1.8, 1.3, 1.3], scale: [1.18, 0.88, 1.18], crater: 0.36, ornament: 'cups', ornamentCount: 10, seamGlow: 0.8 },
    ['Coral noon', 'Ember reef', 'Hot spring', 'Salt rose'], ['coral', 'polyp', 'hex', 'mound', 'reef']],

  ['orbcluster', 'Pearlheaps', 'rot', 'bird-nest fungus and slime-mould spheres', ['birds-nest-fungi', 'slime-moulds'], false,
    { colony: 'nest', members: 6, radius: 0.4, s1: [8, 1.05, 1.6, 1.6], s2: [2, 1.35, 1.4, 1.4], glass: true, eggGlass: true, pearl: 0.68, ornament: 'beads', ornamentCount: 14, core: 'orb' },
    ['Royal rot', 'Bruised plum', 'Pearl moth', 'Sulphur vent'], ['nest', 'peridiole', 'orb', 'egg', 'chalice']],

  ['sporegem', 'Jewelspores', 'dryland', 'nothing: a solitary faceted crystal spore gem', ['mineral-crystals', 'polyhedra-solids'], false,
    { colony: 'single', radius: 0.44, s1: [5, 0.48, 0.78, 0.78], s2: [4, 0.68, 0.92, 0.92], scale: [0.92, 1.42, 0.92], facet: true, glass: true, pearl: 0.9, ornament: 'plates', ornamentCount: 12, core: 'crystal', roots: 'buttress' },
    ['Cobalt fire', 'Ultraviolet', 'Glacier vein', 'Void bloom'], ['gem', 'crystal', 'monolith', 'facet', 'prism']],

  ['aetherpod', 'Skyseeds', 'adrift', 'nothing: a winged hovering aether seed pod', ['sky-drifters', 'gliding-rolling-seeds'], false,
    { colony: 'floating', drift: true, radius: 0.37, s1: [4, 0.3, 1.18, 1.18], s2: [2, 1.25, 1.8, 1.15], scale: [1.22, 1.08, 1.22], twist: 0.65, glass: true, pearl: 0.78, ornament: 'tendrils', ornamentCount: 12, core: 'orb', satellites: 4 },
    ['Sea glass', 'Glacier vein', 'Night orchid', 'Void bloom'], ['aether', 'wing', 'glider', 'seed', 'drifter']],

  ['chrysalispod', 'Silkchrysalids', 'canopy', 'nothing: a hanging iridescent chrysalis arch', ['bones-shells-moults', 'organs-flesh'], false,
    { colony: 'arch', arches: 2, pods: 5, pendulous: true, radius: 0.18, s1: [6, 1.45, 1.7, 1.7], s2: [3, 1.3, 1.85, 1.1], scale: [0.76, 1.45, 0.76], pearl: 0.86, ornament: 'ribs', seamGlow: 0.85 },
    ['Night orchid', 'Bruised plum', 'Salt rose', 'Pearl moth'], ['chrysalis', 'cocoon', 'arch', 'pupa', 'shell']],
]

export const SUPER_ATLAS_TAGS = {}

for (const [id, name, habitat, echo, tags, water, spec, palettes, nouns] of ATLAS) {
  SUPER_ATLAS_TAGS[id] = tags
  const isFloat = !!spec.drift || spec.colony === 'floating'
  const m1 = spec.s1[0]
  const isGroundedCluster = spec.colony === 'cluster' || spec.colony === 'single' || spec.colony === 'nest'
  defineFamily({
    id,
    name,
    habitat,
    echo,
    water,
    about: `3D Gielis superformula flora (${spec.colony}, ${m1}-fold symmetry${spec.glass ? ', translucent glass skin' : ''}${spec.facet ? ', crystalline facets' : ''}) with glowing seam ridges${spec.ornament ? ` and ${spec.ornament}` : ''}.`,
    height: isFloat ? [0.8, 3.2] : [0.55, 2.4],
    skins: { plain: 4, banded: 1, mottled: 1 },
    palettes,
    roots: isFloat ? { none: 1 } : { web: 3 },
    nouns,
    genes: {
      stemLength: [0.55, 1.85],
      tipSize: [0.7, 1.4],
      breath: isGroundedCluster ? [0.02, 0.09] : [0.08, 0.35],
      beat: [0.05, 0.35],
      throb: isGroundedCluster ? [0.02, 0.08] : [0.08, 0.3],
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
