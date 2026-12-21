// 30 distinct alien & Earth-inspired bio-morphogenesis flora families compiled from:
//   - 15 Space-Colonization vascular, neural, fungal, coral & root-cage networks (makeColonizeBuilder)
//   - 15 Differential-Growth brain corals, ruffled kelps, lichens, ear fungi, gill fans & alien organs (makeDiffGrowthBuilder)
import { defineFamily } from './registry.js'
import { makeColonizeBuilder, makeDiffGrowthBuilder } from '../flora/growth.js'

const COLONIZE_ATLAS = [
  [
    'axonweb', 'Synapse Crown', 'between', false,
    'nothing on Earth (colonized neural axon web)', ['organs-flesh'],
    { cloudShape: 'sphere', style: 'myelin', tipKind: 'synapse', anastomosis: true, maxBridges: 18, coreOrgan: 'soma', coreR: 0.1, attractors: 195, maxNodes: 150, spreadX: 0.46, cloudY0: 0.34, cloudY1: 0.96, trunkH: 0.32 },
    [1.2, 3.6], ['Cobalt fire', 'Ultraviolet', 'Void bloom', 'Glacier vein'],
    ['axon', 'synapse', 'nerve', 'web', 'myelin', 'soma'],
  ],
  [
    'capillaryfan', 'Bloodfan', 'reef', true,
    'gorgonian sea fan & capillary bed', ['sea-fans-whips', 'organs-flesh'],
    { cloudShape: 'fan', style: 'vascular', tipKind: 'none', anastomosis: true, maxBridges: 22, attractors: 220, maxNodes: 170, spreadX: 0.52, cloudY0: 0.18, cloudY1: 0.96, trunkH: 0.18, stepLen: 0.068, influence: 0.36, killDist: 0.085, tipRadius: 0.007 },
    [0.9, 2.8], ['Blood moon', 'Ember reef', 'Coral noon', 'Bruised plum'],
    ['capillary', 'fan', 'vessel', 'reef', 'artery', 'mesh'],
  ],
  [
    'myceliumcrown', 'Hypha Canopy', 'rot', false,
    'mycelium fungal network', ['mycelium-fairy-rings', 'coral-fungi'],
    { cloudShape: 'dome', style: 'mycelium', tipKind: 'spore', anastomosis: true, maxBridges: 16, attractors: 190, maxNodes: 145, spreadX: 0.5, cloudY0: 0.32, cloudY1: 0.94, trunkH: 0.3, tipRadius: 0.008 },
    [0.7, 2.4], ['Glacier vein', 'Sea glass', 'Pearl moth', 'Jade smoke'],
    ['mycelium', 'hypha', 'spore', 'crown', 'filament', 'web'],
  ],
  [
    'stranglercage', 'Lattice Fig', 'canopy', false,
    'strangler fig root cage', ['banyans-figs', 'stranglers-parasitic-vines'],
    { cloudShape: 'cage', multiRoot: 6, rootRingR: 0.24, style: 'woody', tipKind: 'bud', anastomosis: true, maxBridges: 22, attractors: 205, maxNodes: 165, spreadX: 0.38, cloudY0: 0.24, cloudY1: 0.96, trunkH: 0.22, murrayExp: 2.4, maxRadius: 0.055 },
    [2.2, 6.2], ['Kelp forge', 'Verdigris', 'Copper dusk', 'Dust lily'],
    ['strangler', 'fig', 'cage', 'lattice', 'root', 'bough'],
  ],
  [
    'heartplexus', 'Pulse Atrium', 'between', false,
    'nothing on Earth (cardiac vascular plexus)', ['organs-flesh'],
    { cloudShape: 'heart', style: 'vascular', tipKind: 'alveoli', coreOrgan: 'heart', coreR: 0.13, attractors: 190, maxNodes: 140, spreadX: 0.48, cloudY0: 0.28, cloudY1: 0.95, trunkH: 0.26, murrayExp: 2.65 },
    [1.1, 3.2], ['Blood moon', 'Bruised plum', 'Ember reef', 'Salt rose'],
    ['heart', 'atrium', 'plexus', 'pulse', 'aorta', 'ventricle'],
  ],
  [
    'dendritespire', 'Spinal Spire', 'between', false,
    'nothing on Earth (dendritic nerve spire)', ['organs-flesh'],
    { cloudShape: 'cylinder', style: 'myelin', tipKind: 'synapse', attractors: 185, maxNodes: 145, spreadX: 0.34, cloudY0: 0.2, cloudY1: 0.98, trunkH: 0.22, bias: [0, 0.26, 0], stepLen: 0.068 },
    [1.4, 4.4], ['Ultraviolet', 'Night orchid', 'Void bloom', 'Cobalt fire'],
    ['dendrite', 'spire', 'spine', 'nerve', 'synapse', 'tower'],
  ],
  [
    'lymphcluster', 'Node Bush', 'between', false,
    'nothing on Earth (lymphatic vessel cluster)', ['organs-flesh'],
    { cloudShape: 'sphere', style: 'glass', tipKind: 'suction', coreOrgan: 'node', coreR: 0.11, attractors: 180, maxNodes: 135, spreadX: 0.46, cloudY0: 0.26, cloudY1: 0.92, trunkH: 0.24, tipRadius: 0.0095 },
    [0.8, 2.4], ['Toxic lime', 'Sea glass', 'Hot spring', 'Jade smoke'],
    ['lymph', 'node', 'vessel', 'cluster', 'duct', 'gland'],
  ],
  [
    'synapsefan', 'Spark Fan', 'reef', true,
    'bioluminescent black coral fan', ['black-corals', 'sea-fans-whips'],
    { cloudShape: 'fan', style: 'myelin', tipKind: 'synapse', attractors: 200, maxNodes: 150, spreadX: 0.54, cloudY0: 0.2, cloudY1: 0.96, trunkH: 0.2, stepLen: 0.07 },
    [1.0, 3.0], ['Void bloom', 'Cobalt fire', 'Deep lagoon', 'Ultraviolet'],
    ['synapse', 'fan', 'coral', 'spark', 'plume', 'reef'],
  ],
  [
    'rootlantern', 'Cage Lantern', 'rot', false,
    'cage fungus & aerial root basket', ['stinkhorns', 'mycelium-fairy-rings'],
    { cloudShape: 'cage', multiRoot: 5, rootRingR: 0.21, style: 'mycelium', tipKind: 'lantern', coreOrgan: 'lantern', coreR: 0.13, anastomosis: true, maxBridges: 18, attractors: 185, maxNodes: 140, spreadX: 0.36, cloudY0: 0.22, cloudY1: 0.92, trunkH: 0.2 },
    [0.9, 2.6], ['Sulphur vent', 'Ember reef', 'Mango shade', 'Hot spring'],
    ['lantern', 'cage', 'root', 'basket', 'glow', 'fungus'],
  ],
  [
    'veinumbrella', 'Vein Parasol', 'canopy', false,
    'umbrella acacia & leaf-vein canopy', ['acacias-savanna-trees', 'banyans-figs'],
    { cloudShape: 'umbrella', style: 'vascular', tipKind: 'bud', attractors: 205, maxNodes: 155, spreadX: 0.54, cloudY0: 0.64, cloudY1: 0.96, trunkH: 0.58, stepLen: 0.072, influence: 0.42 },
    [2.0, 5.8], ['Copper dusk', 'Blood moon', 'Verdigris', 'Coral noon'],
    ['umbrella', 'parasol', 'vein', 'canopy', 'acacia', 'crown'],
  ],
  [
    'marrowtree', 'Bone Arbor', 'dryland', false,
    'nothing on Earth (calcified marrow tree)', ['bones-shells-moults'],
    { cloudShape: 'coral', style: 'bone', tipKind: 'lantern', attractors: 190, maxNodes: 145, spreadX: 0.48, cloudY0: 0.34, cloudY1: 0.96, trunkH: 0.32, murrayExp: 2.7, maxRadius: 0.074 },
    [1.8, 5.2], ['Dust lily', 'Pearl moth', 'Ink and milk', 'Sulphur vent'],
    ['marrow', 'bone', 'arbor', 'rib', 'calcified', 'tree'],
  ],
  [
    'ganglionbush', 'Nerve Shrub', 'between', false,
    'nothing on Earth (multi-ganglion nerve shrub)', ['organs-flesh'],
    { cloudShape: 'dome', multiRoot: 3, rootRingR: 0.15, style: 'myelin', tipKind: 'synapse', coreOrgan: 'soma', coreR: 0.095, attractors: 185, maxNodes: 145, spreadX: 0.48, cloudY0: 0.22, cloudY1: 0.92, trunkH: 0.2 },
    [0.8, 2.5], ['Night orchid', 'Bruised plum', 'Ultraviolet', 'Blood moon'],
    ['ganglion', 'nerve', 'bush', 'soma', 'axon', 'pulse'],
  ],
  [
    'bronchifern', 'Lung Frond', 'mire', false,
    'bronchial air-sac fern', ['woodland-ferns', 'organs-flesh'],
    { cloudShape: 'cylinder', style: 'glass', tipKind: 'alveoli', attractors: 175, maxNodes: 130, spreadX: 0.36, cloudY0: 0.22, cloudY1: 0.96, trunkH: 0.22, bias: [0, 0.22, 0] },
    [0.9, 2.8], ['Sea glass', 'Verdigris', 'Jade smoke', 'Deep lagoon'],
    ['bronchi', 'lung', 'fern', 'sac', 'alveoli', 'frond'],
  ],
  [
    'arteryarch', 'Aorta Arch', 'between', false,
    'nothing on Earth (twin-rooted arterial arch)', ['organs-flesh'],
    { cloudShape: 'dome', multiRoot: 4, rootRingR: 0.26, style: 'vascular', tipKind: 'polyp', anastomosis: true, maxBridges: 20, attractors: 195, maxNodes: 150, spreadX: 0.5, cloudY0: 0.28, cloudY1: 0.94, trunkH: 0.24 },
    [1.4, 4.0], ['Blood moon', 'Ember reef', 'Cobalt fire', 'Bruised plum'],
    ['artery', 'aorta', 'arch', 'vessel', 'vault', 'pulse'],
  ],
  [
    'nervecoral', 'Helix Coral', 'reef', true,
    'spiral staghorn reef coral', ['branching-corals', 'coral-fungi'],
    { cloudShape: 'spiral', turns: 2.4, style: 'coral', tipKind: 'coral', attractors: 195, maxNodes: 150, spreadX: 0.42, cloudY0: 0.18, cloudY1: 0.96, trunkH: 0.18, tipRadius: 0.011, maxRadius: 0.064 },
    [0.9, 3.0], ['Deep lagoon', 'Hot spring', 'Coral noon', 'Ember reef'],
    ['coral', 'helix', 'staghorn', 'polyp', 'reef', 'spire'],
  ],
]

const DIFFGROWTH_ATLAS = [
  [
    'braincoral', 'Sulcus Reef', 'reef', true,
    'labyrinth brain coral', ['brain-boulder-corals'],
    { form: 'mound', domeH: 0.72, domeR: 0.56, folds: 'dense', glowCrevice: true, swayScale: 0.12 },
    [0.55, 1.8], ['Hot spring', 'Deep lagoon', 'Coral noon', 'Ember reef'],
    ['brain', 'coral', 'sulcus', 'gyrus', 'reef', 'dome'],
  ],
  [
    'rufflekelp', 'Wave Kelp', 'reef', true,
    'bull kelp & ruffled sea-ribbon', ['giant-kelps', 'green-seaweeds'],
    { form: 'curtain', ribbons: 5, ribbonW: 0.28, ruffle: 1.05, glass: true, swayScale: 0.34 },
    [1.4, 4.4], ['Kelp forge', 'Deep lagoon', 'Sea glass', 'Verdigris'],
    ['kelp', 'ruffle', 'ribbon', 'frond', 'seaweed', 'wave'],
  ],
  [
    'lichenrosette', 'Foliose Star', 'dryland', false,
    'foliose rosette lichen', ['lichens'],
    { form: 'rosette', tiers: 4, flat: 0.78, lobes: 1.05, glowRim: true, swayScale: 0.14 },
    [0.35, 1.2], ['Sulphur vent', 'Verdigris', 'Jade smoke', 'Dust lily'],
    ['lichen', 'rosette', 'thallus', 'foliose', 'crust', 'lobe'],
  ],
  [
    'earfungus', 'Auricle Shelf', 'rot', false,
    'wood ear & jelly ear fungus', ['jelly-fungi', 'brackets'],
    { form: 'ear', lobes: 6, cup: 0.82, glass: true, wet: true, swayScale: 0.18 },
    [0.5, 1.7], ['Bruised plum', 'Blood moon', 'Copper dusk', 'Salt rose'],
    ['ear', 'auricle', 'jelly', 'fungus', 'shelf', 'lobe'],
  ],
  [
    'gillfan', 'Lamella Fan', 'rot', false,
    'oyster & pleated gill fan fungus', ['oyster-mushrooms', 'brackets'],
    { form: 'ear', lobes: 5, cup: 0.45, gills: true, swayScale: 0.18 },
    [0.55, 1.9], ['Pearl moth', 'Glacier vein', 'Salt rose', 'Night orchid'],
    ['gill', 'fan', 'lamella', 'oyster', 'bracket', 'pleat'],
  ],
  [
    'brainmound', 'Cortex Dome', 'between', false,
    'nothing on Earth (pulsing cerebral cortex mound)', ['organs-flesh'],
    { form: 'mound', domeH: 0.92, domeR: 0.58, folds: 'deep', glowCrevice: true, wet: true, swayScale: 0.14 },
    [0.65, 2.2], ['Salt rose', 'Bruised plum', 'Blood moon', 'Coral noon'],
    ['brain', 'cortex', 'mound', 'lobe', 'sulcus', 'organ'],
  ],
  [
    'lettucecoral', 'Foliose Reef', 'reef', true,
    'lettuce & scroll plate coral', ['plate-lettuce-corals'],
    { form: 'rosette', tiers: 5, flat: 0.42, lobes: 1.15, swayScale: 0.16 },
    [0.6, 2.0], ['Coral noon', 'Deep lagoon', 'Hot spring', 'Ember reef'],
    ['lettuce', 'plate', 'scroll', 'coral', 'reef', 'whorl'],
  ],
  [
    'membraneveil', 'Satin Veil', 'mire', false,
    'nothing on Earth (bioluminescent membrane curtain)', ['organs-flesh'],
    { form: 'curtain', ribbons: 4, ribbonW: 0.34, ruffle: 1.25, glass: true, veined: true, wet: true, swayScale: 0.3 },
    [1.1, 3.4], ['Night orchid', 'Ultraviolet', 'Sea glass', 'Void bloom'],
    ['membrane', 'veil', 'curtain', 'caul', 'sheath', 'wing'],
  ],
  [
    'foldsponge', 'Labyrinth Sponge', 'reef', true,
    'folded elephant-ear sea sponge', ['sponges'],
    { form: 'mat', porous: true, tall: 0.85, swayScale: 0.16 },
    [0.6, 2.1], ['Mango shade', 'Sulphur vent', 'Ember reef', 'Copper dusk'],
    ['sponge', 'fold', 'pore', 'osculum', 'labyrinth', 'reef'],
  ],
  [
    'ribbongill', 'Chanterelle Frill', 'rot', false,
    'frilled chanterelle & red sea-lace', ['chanterelles', 'red-seaweeds'],
    { form: 'curtain', ribbons: 6, ribbonW: 0.24, ruffle: 1.15, gills: true, swayScale: 0.26 },
    [0.65, 2.2], ['Mango shade', 'Ember reef', 'Blood moon', 'Coral noon'],
    ['ribbon', 'gill', 'frill', 'chanterelle', 'lace', 'ruffle'],
  ],
  [
    'frilllichen', 'Crenel Lichen', 'dryland', false,
    'frilled beard & rock-tripe lichen', ['lichens', 'crust-fungi'],
    { form: 'rosette', tiers: 3, flat: 0.62, lobes: 1.28, glowRim: true, swayScale: 0.16 },
    [0.4, 1.3], ['Toxic lime', 'Kelp forge', 'Sulphur vent', 'Sea glass'],
    ['frill', 'lichen', 'crenel', 'tripe', 'margin', 'crust'],
  ],
  [
    'placentaflora', 'Chorion Bloom', 'between', false,
    'nothing on Earth (vascularized chorion flora)', ['organs-flesh'],
    { form: 'rosette', tiers: 4, flat: 0.54, lobes: 1.1, veined: true, wet: true, swayScale: 0.2 },
    [0.7, 2.3], ['Blood moon', 'Bruised plum', 'Salt rose', 'Ember reef'],
    ['chorion', 'placenta', 'villus', 'veil', 'organ', 'bloom'],
  ],
  [
    'villusmat', 'Villus Carpet', 'between', false,
    'nothing on Earth (undulating intestinal villus mat)', ['organs-flesh'],
    { form: 'mat', porous: false, tall: 0.65, wet: true, swayScale: 0.2 },
    [0.45, 1.5], ['Coral noon', 'Salt rose', 'Bruised plum', 'Toxic lime'],
    ['villus', 'mat', 'carpet', 'mucosa', 'fold', 'organ'],
  ],
  [
    'intestinevine', 'Coiled Viscera', 'between', false,
    'nothing on Earth (convoluted visceral coil vine)', ['organs-flesh'],
    { form: 'vine', wet: true, mesentery: true, swayScale: 0.24 },
    [1.1, 3.4], ['Salt rose', 'Blood moon', 'Bruised plum', 'Coral noon'],
    ['viscera', 'coil', 'intestine', 'mesentery', 'loop', 'vine'],
  ],
  [
    'craniumcap', 'Skull Sulcus', 'between', false,
    'nothing on Earth (calcified cranial-fold cap)', ['bones-shells-moults', 'organs-flesh'],
    { form: 'mound', domeH: 0.85, domeR: 0.52, stalked: true, folds: 'deep', glowCrevice: true, swayScale: 0.18 },
    [0.9, 2.8], ['Pearl moth', 'Dust lily', 'Glacier vein', 'Ink and milk'],
    ['cranium', 'skull', 'sulcus', 'suture', 'bone', 'cap'],
  ],
]

export const BIO_ATLAS_TAGS = {}

for (const [id, name, habitat, water, echo, tags, spec, height, palettes, nouns] of COLONIZE_ATLAS) {
  BIO_ATLAS_TAGS[id] = tags
  const rootMap = spec.style === 'woody' ? { buttress: 3, stilts: 2, sprawl: 2 }
    : spec.style === 'coral' ? { sprawl: 2, buttress: 1 }
    : spec.style === 'bone' ? { buttress: 2, sprawl: 2 }
    : { sprawl: 3, buttress: 2, loops: 2, stilts: 1 }
  defineFamily({
    id, name, habitat, water, echo,
    about: `Multi-plan space-colonization biological network (${spec.cloudShape} attractor clouds, Murray's-law sculpted ${spec.style} vessels${spec.tipKind !== 'none' ? ` with ${spec.tipKind} terminals` : ''}).`,
    height, skins: { mottled: 3, marbled: 3, banded: 2, spotted: 1, plain: 1 }, palettes, roots: rootMap, nouns,
    genes: {
      stemLength: [0.55, 1.85], girth: [0.025, 0.08], spread: [0.25, 0.95], tipSize: [0.7, 1.35],
      breath: [0.15, 0.55], throb: [0.1, 0.5], run: [0.4, 0.95], spark: [0.25, 0.85], veins: [0.3, 0.9], shy: [0.2, 0.8],
    },
    build: makeColonizeBuilder(spec),
  })
}

for (const [id, name, habitat, water, echo, tags, spec, height, palettes, nouns] of DIFFGROWTH_ATLAS) {
  BIO_ATLAS_TAGS[id] = tags
  const rootMap = spec.form === 'mound' || spec.form === 'mat' ? { sprawl: 2, buttress: 1 }
    : spec.form === 'vine' ? { loops: 2, sprawl: 2 }
    : { buttress: 2, sprawl: 2 }
  defineFamily({
    id, name, habitat, water, echo,
    about: `Multi-plan differential-growth & labyrinthine morphogenesis (${spec.form} topology with sculpted organic folds, surface relief, and focal bioluminescence).`,
    height, skins: { mottled: 3, marbled: 3, banded: 2, spotted: 1, plain: 1 }, palettes, roots: rootMap, nouns,
    genes: {
      stemLength: [0.55, 1.8], tipSize: [0.7, 1.35],
      breath: [0.2, 0.65], wave: [0.25, 0.8], ring: [0.25, 0.85], run: [0.3, 0.85], throb: [0.1, 0.55], shy: [0.15, 0.75],
    },
    build: makeDiffGrowthBuilder(spec),
  })
}
