// 20 new alien families: creepy bio-organ/nervous/vascular plants, alien eggs & spores, full dandelion clock, and 9 iconic flowers.
import { defineFamily } from './registry.js'
import {
  buildAlveolisac, buildBirdofparadise, buildBleedingheart, buildCallalily, buildCochleaspire,
  buildColumbinespur, buildDandelionclock, buildFoxglovetower, buildFuchsiadancer, buildHydrangeacloud,
  buildNerveplexus, buildOpticstalk, buildOvumclutch, buildSnapdragon, buildSporecannon,
  buildSporeshell, buildVasculartree, buildWisteriadrape, buildWitchegg, buildXenohatch,
} from '../parts/organs-eggs-blooms.js'

const ORGAN_PAL = ['Blood moon', 'Ember reef', 'Night orchid', 'Cobalt fire', 'Salt rose', 'Bruised plum', 'Hot spring', 'Void bloom']
const BLOOM_PAL = ['Coral noon', 'Salt rose', 'Night orchid', 'Ultraviolet', 'Mango shade', 'Ember reef', 'Sea glass', 'Sulphur vent', 'Cobalt fire']

// ---- Creepy Anatomical / Bio-Organ Plants
defineFamily({
  id: 'nerveplexus', name: 'Axonwoods', habitat: 'between', echo: 'nothing on Earth (nervous system tree)',
  about: 'Creepy branching nervous-system flora: a central glowing ganglion soma erupting myelin-beaded axons that fire electric impulses to flashing synaptic boutons.',
  height: [1.6, 5.2], skins: { plain: 4, banded: 2 }, palettes: ['Cobalt fire', 'Glacier vein', 'Ultraviolet', 'Hot spring', 'Blood moon', 'Void bloom'], roots: { web: 4 },
  nouns: ['axon', 'synapse', 'nerve', 'ganglion', 'dendrite', 'myelin'],
  genes: { girth: [0.028, 0.055], stemLength: [0.5, 1.8], arms: [5, 10], dots: [0.6, 1], run: [0.65, 1], spark: [0.55, 1], signal: [0.35, 0.9], train: [2.5, 6], shy: [0.5, 1.4], ripple: [0.6, 1] },
  build: buildNerveplexus,
})

defineFamily({
  id: 'vasculartree', name: 'Aortawoods', habitat: 'between', echo: 'nothing on Earth (blood vessel tree)',
  about: 'Twin braided crimson arteries and deep-indigo veins spiralling upward into wet capillary arches that pump rhythmic bioluminescent heartbeats.',
  height: [1.8, 5.5], skins: { plain: 4, marbled: 2 }, palettes: ORGAN_PAL, roots: { web: 4, sprawl: 2 },
  nouns: ['aorta', 'vein', 'artery', 'capillary', 'pulse', 'vessel'],
  genes: { girth: [0.03, 0.06], stemLength: [0.5, 1.8], arms: [4, 8], beat: [0.55, 1], throb: [0.4, 0.85], tempo: [0.25, 0.6], run: [0.55, 1], veins: [0.6, 1], wet: [0.25, 0.65] },
  build: buildVasculartree,
})

defineFamily({
  id: 'alveolisac', name: 'Bronchisacs', habitat: 'between', echo: 'nothing on Earth (bronchial air-sac bush)',
  about: 'Ringed cartilaginous tracheas branching into clusters of translucent breathing alveolar air-sacs that inflate and glow with every inhale.',
  height: [1.0, 3.2], skins: { plain: 4, mottled: 1 }, palettes: ORGAN_PAL, roots: { web: 3 },
  nouns: ['alveoli', 'bronchi', 'sac', 'trachea', 'lung', 'breath'],
  genes: { stemLength: [0.5, 1.8], arms: [4, 8], breath: [0.6, 1], beat: [0.25, 0.65], throb: [0.3, 0.75], run: [0.35, 0.85], spark: [0.25, 0.7] },
  build: buildAlveolisac,
})

defineFamily({
  id: 'cochleaspire', name: 'Earhorns', habitat: 'between', echo: 'nothing on Earth (inner-ear spiral bone)',
  about: 'Porcelain-bone cochlear spirals lined along their outer whorl with trembling luminous hair-cell cilia that flinch at footsteps and sound.',
  height: [1.2, 3.6], skins: { plain: 3, banded: 3 }, palettes: ['Salt rose', 'Hot spring', 'Coral noon', 'Glacier vein', 'Sea glass', 'Blood moon'], roots: { web: 3 },
  nouns: ['cochlea', 'horn', 'spiral', 'cilia', 'shell', 'ear'],
  genes: { stemLength: [0.5, 1.8], wave: [0.45, 0.95], sense: [0.7, 1], shy: [0.4, 1.2], ripple: [0.5, 1], run: [0.4, 0.9] },
  build: buildCochleaspire,
})

defineFamily({
  id: 'opticstalk', name: 'Gazeclusters', habitat: 'between', echo: 'nothing on Earth (stalked eye colony)',
  about: 'Wet muscular stalks tipped with cupped eyelids cradling glossy bioluminescent irises and dark slit pupils that turn and recoil when approached.',
  height: [0.9, 2.8], skins: { plain: 4, mottled: 1 }, palettes: ORGAN_PAL, roots: { web: 3 },
  nouns: ['optic', 'iris', 'gaze', 'stalk', 'lid', 'eye'],
  genes: { stemLength: [0.5, 1.8], restless: [0.4, 0.95], sense: [0.7, 1], shy: [0.5, 1.3], shut: [0.5, 1], spark: [0.4, 0.9], wet: [0.2, 0.55] },
  build: buildOpticstalk,
})

// ---- Alien Egg & Spore Flora
defineFamily({
  id: 'ovumclutch', name: 'Embryosacs', habitat: 'between', echo: 'nothing on Earth (translucent alien egg clutch)',
  about: 'Clutches of veined translucent jelly egg-sacs pulsing warmly around coiled bioluminescent embryos curled inside.',
  height: [0.55, 1.8], skins: { plain: 4, marbled: 2 }, palettes: ['Hot spring', 'Ember reef', 'Toxic lime', 'Sea glass', 'Mango shade', 'Blood moon'], roots: { web: 3 },
  nouns: ['ovum', 'clutch', 'embryo', 'sac', 'brood', 'egg'],
  genes: { beat: [0.45, 0.95], breath: [0.4, 0.9], throb: [0.35, 0.85], run: [0.35, 0.85], spark: [0.3, 0.8], wet: [0.25, 0.65] },
  build: buildOvumclutch,
})

defineFamily({
  id: 'xenohatch', name: 'Hatchpods', habitat: 'rot', echo: 'nothing on Earth (peeling alien hatch-egg)',
  about: 'Ribbed leathery spore-eggs whose crowns split open into four curling fleshy petals around a blazing bioluminescent spore core.',
  height: [0.7, 2.2], skins: { plain: 3, mottled: 3 }, palettes: ['Kelp forge', 'Toxic lime', 'Royal rot', 'Blood moon', 'Bruised plum', 'Ember reef'], roots: { web: 3 },
  nouns: ['hatch', 'pod', 'egg', 'husk', 'brood', 'spore'],
  genes: { breath: [0.35, 0.85], beat: [0.3, 0.8], shy: [-0.7, 0.3], sense: [0.65, 1], spark: [0.4, 0.9], run: [0.3, 0.8] },
  build: buildXenohatch,
})

defineFamily({
  id: 'sporecannon', name: 'Mortarspores', habitat: 'rot', echo: 'artillery fungus and spore cannon',
  about: 'Clusters of pressurized glass-swollen mortar stalks aiming blazing pressurized spore-orbs skyward, trembling before launch.',
  height: [0.5, 1.6], skins: { plain: 4, banded: 1 }, palettes: ['Toxic lime', 'Sulphur vent', 'Sea glass', 'Hot spring', 'Cobalt fire'], roots: { web: 3 },
  nouns: ['mortar', 'cannon', 'spore', 'nozzle', 'orb', 'pod'],
  genes: { stemLength: [0.5, 1.8], throb: [0.35, 0.85], beat: [0.3, 0.8], spark: [0.5, 1], run: [0.4, 0.9], shy: [0.3, 1], snap: [0.6, 1] },
  build: buildSporecannon,
})

defineFamily({
  id: 'sporeshell', name: 'Crackeggs', habitat: 'dryland', echo: 'nothing on Earth (calcified fissure egg cluster)',
  about: 'Clusters of calcified stone-shelled alien eggs webbed with blazing magma-bright hatching fissures.',
  height: [0.5, 1.6], skins: { plain: 3, marbled: 3 }, palettes: ['Ember reef', 'Blood moon', 'Hot spring', 'Glacier vein', 'Cobalt fire', 'Copper dusk'], roots: { web: 2, none: 1 },
  nouns: ['shell', 'egg', 'fissure', 'crack', 'clutch', 'pod'],
  genes: { beat: [0.3, 0.8], throb: [0.25, 0.7], spark: [0.5, 1], run: [0.3, 0.8] },
  build: buildSporeshell,
})

defineFamily({
  id: 'witchegg', name: 'Cagevolvas', habitat: 'rot', echo: 'witch-egg lattice stinkhorn',
  about: 'Split gelatinous volva eggs erupting intricate geodesic cages of glowing coral-red lattice around a floating luminous spore heart.',
  height: [0.6, 1.9], skins: { plain: 3, mottled: 2 }, palettes: ['Ember reef', 'Blood moon', 'Coral noon', 'Hot spring', 'Royal rot', 'Toxic lime'], roots: { web: 3 },
  nouns: ['volva', 'egg', 'lattice', 'cage', 'spore', 'basket'],
  genes: { breath: [0.25, 0.7], beat: [0.2, 0.6], ring: [0.35, 0.85], spark: [0.4, 0.9], run: [0.35, 0.85] },
  build: buildWitchegg,
})

// ---- Full Alien Dandelion & 9 Iconic Flowers
defineFamily({
  id: 'dandelionclock', name: 'Pappusclocks', habitat: 'meadow', echo: 'dandelion clock and parachute seeds',
  about: 'Notched basal rosettes hoisting hollow glowing milk-stalks topped with intricate geodesic spheres of dozens of individual stemmed parachute seeds ready for the wind.',
  height: [0.45, 1.5], skins: { plain: 4, banded: 1 }, palettes: ['Sulphur vent', 'Glacier vein', 'Sea glass', 'Salt rose', 'Hot spring', 'Verdigris'], roots: { web: 3 },
  nouns: ['dandelion', 'clock', 'pappus', 'parachute', 'puff', 'seed'],
  genes: { stemLength: [0.45, 2.0], tipSize: [0.75, 1.4], spark: [0.45, 0.95], ring: [0.3, 0.8], wave: [0.3, 0.8], shy: [0.3, 1], ripple: [0.35, 0.9] },
  build: buildDandelionclock,
})

defineFamily({
  id: 'birdofparadise', name: 'Craneplumes', habitat: 'bloom', echo: 'bird of paradise (Strelitzia)',
  about: 'Broad pleated leaf fans shooting horizontal canoe-beak spathes that erupt with neon-blazing vertical crest petals.',
  height: [1.0, 2.8], skins: { plain: 4, banded: 1 }, palettes: ['Mango shade', 'Ember reef', 'Cobalt fire', 'Hot spring', 'Coral noon', 'Blood moon'], roots: { sprawl: 2, web: 2 },
  nouns: ['crane', 'plume', 'beak', 'spathe', 'crest', 'paradise'],
  genes: { stemLength: [0.5, 1.8], run: [0.35, 0.85], spark: [0.35, 0.85], wave: [0.25, 0.7] },
  build: buildBirdofparadise,
})

defineFamily({
  id: 'bleedingheart', name: 'Locketdroops', habitat: 'bloom', echo: 'bleeding heart flower',
  about: 'Gracefully arching stems hung in neat rows with translucent twin-lobed heart lockets dripping blazing white nectar teardrops.',
  height: [0.65, 1.9], skins: { plain: 4 }, palettes: ['Salt rose', 'Coral noon', 'Blood moon', 'Night orchid', 'Ultraviolet'], roots: { web: 3 },
  nouns: ['locket', 'heart', 'droop', 'pendant', 'drop', 'arch'],
  genes: { stemLength: [0.5, 1.8], beat: [0.25, 0.65], spark: [0.4, 0.9], run: [0.35, 0.85], wave: [0.3, 0.8] },
  build: buildBleedingheart,
})

defineFamily({
  id: 'hydrangeacloud', name: 'Domeclusters', habitat: 'bloom', echo: 'hydrangea',
  about: 'Lush woodland shrubs crowned with enormous spherical clouds of dozens of four-petalled luminous florets shifting colour from root to rim.',
  height: [0.9, 2.6], skins: { plain: 4, mottled: 1 }, palettes: ['Cobalt fire', 'Sea glass', 'Salt rose', 'Night orchid', 'Ultraviolet', 'Glacier vein'], roots: { web: 3 },
  nouns: ['hydrangea', 'cloud', 'dome', 'floret', 'bouquet', 'cluster'],
  genes: { stemLength: [0.5, 1.8], arms: [4, 7], spark: [0.45, 0.95], ring: [0.3, 0.75], breath: [0.15, 0.45] },
  build: buildHydrangeacloud,
})

defineFamily({
  id: 'wisteriadrape', name: 'Curtainracemes', habitat: 'sky', echo: 'wisteria',
  about: 'Twisted woody pergola vines cascading with glowing waterfall tassels of pendulous translucent blossoms.',
  height: [2.2, 6.2], skins: { plain: 3, mottled: 2 }, palettes: ['Ultraviolet', 'Night orchid', 'Salt rose', 'Cobalt fire', 'Sea glass', 'Glacier vein'], roots: { sprawl: 2, web: 2 },
  nouns: ['wisteria', 'raceme', 'drape', 'curtain', 'tassel', 'cascade'],
  genes: { stemLength: [0.55, 1.8], run: [0.45, 0.95], dots: [0.4, 0.9], wave: [0.35, 0.85], spark: [0.35, 0.85] },
  build: buildWisteriadrape,
})

defineFamily({
  id: 'callalily', name: 'Spiralspaths', habitat: 'mire', echo: 'calla lily',
  about: 'Sculptural single furled porcelain-sheen horn-spathes curling cleanly around blazing golden spadix candles.',
  height: [0.65, 1.9], skins: { plain: 4 }, palettes: ['Glacier vein', 'Salt rose', 'Sulphur vent', 'Night orchid', 'Sea glass', 'Coral noon'], roots: { web: 3 },
  nouns: ['calla', 'spathe', 'horn', 'spadix', 'chalice', 'lily'],
  genes: { stemLength: [0.5, 1.8], run: [0.3, 0.8], spark: [0.35, 0.85], breath: [0.15, 0.45] },
  build: buildCallalily,
})

defineFamily({
  id: 'snapdragon', name: 'Jawspires', habitat: 'bloom', echo: 'snapdragon',
  about: 'Towering floral spires studded with hinged glowing dragon-mouth blooms that flex open and snap shut when touched.',
  height: [0.7, 2.0], skins: { plain: 4, banded: 1 }, palettes: BLOOM_PAL, roots: { web: 3 },
  nouns: ['snapdragon', 'jaw', 'spire', 'mouth', 'lip', 'hood'],
  genes: { stemLength: [0.5, 1.8], shy: [0.4, 1.2], shut: [0.5, 1], snap: [0.5, 1], run: [0.35, 0.85], spark: [0.35, 0.85] },
  build: buildSnapdragon,
})

defineFamily({
  id: 'fuchsiadancer', name: 'Skirtbells', habitat: 'bloom', echo: 'fuchsia',
  about: 'Arching shrubs hung with flared upturned sepals over glowing pleated ballerina-skirt bells and long luminous stamen wands.',
  height: [0.75, 2.2], skins: { plain: 4 }, palettes: ['Ultraviolet', 'Salt rose', 'Coral noon', 'Night orchid', 'Blood moon', 'Cobalt fire'], roots: { web: 3 },
  nouns: ['fuchsia', 'dancer', 'skirt', 'bell', 'stamen', 'pendant'],
  genes: { stemLength: [0.5, 1.8], wave: [0.35, 0.85], spark: [0.4, 0.9], run: [0.3, 0.8], beat: [0.15, 0.45] },
  build: buildFuchsiadancer,
})

defineFamily({
  id: 'columbinespur', name: 'Starspurs', habitat: 'bloom', echo: 'columbine (Aquilegia)',
  about: 'Delicate woodland stalks hoisting twin-tiered star blossoms that shoot five curved bioluminescent nectar-spurs backward.',
  height: [0.55, 1.6], skins: { plain: 4 }, palettes: BLOOM_PAL, roots: { web: 3 },
  nouns: ['columbine', 'spur', 'star', 'nectar', 'crown', 'horn'],
  genes: { stemLength: [0.5, 1.8], ring: [0.35, 0.85], spark: [0.4, 0.9], run: [0.3, 0.8] },
  build: buildColumbinespur,
})

defineFamily({
  id: 'foxglovetower', name: 'Thimbletowers', habitat: 'bloom', echo: 'foxglove (Digitalis)',
  about: 'Towering spires hung on every side with spotted translucent tubular thimble-bells glowing brightly down their throats.',
  height: [1.0, 2.8], skins: { plain: 3, spotted: 3 }, palettes: ['Night orchid', 'Salt rose', 'Ultraviolet', 'Coral noon', 'Hot spring', 'Blood moon'], roots: { web: 3 },
  nouns: ['foxglove', 'thimble', 'tower', 'bell', 'spire', 'throat'],
  genes: { stemLength: [0.5, 1.8], dots: [0.45, 0.95], run: [0.4, 0.9], spark: [0.35, 0.85], wave: [0.25, 0.7] },
  build: buildFoxglovetower,
})
