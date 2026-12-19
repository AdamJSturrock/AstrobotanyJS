// 17 alien herb, spice, crop, cycad, mycoheterotroph, epiphyte, seaweed, alpine, and foxfire-spore families.
import { defineFamily } from './registry.js'
import {
  buildBasil, buildCycad, buildEdelweiss, buildFoxfirecap, buildGhostpipe, buildHops,
  buildLavender, buildPeppervine, buildRafflesia, buildRice, buildRosemary, buildSaffron,
  buildSugarkelp, buildSunflower, buildTillandsia, buildVanilla, buildWheat,
} from '../parts/earth-lineages.js'

const HERB = ['Verdigris', 'Night orchid', 'Ultraviolet', 'Sea glass', 'Salt rose', 'Kelp forge', 'Sulphur vent', 'Mango shade']

defineFamily({
  id: 'herblavender', name: 'Spiremists', habitat: 'meadow', echo: 'lavender',
  about: 'Aromatic woody tufts shooting slender stems topped with tiered whorls of violet-lit calyx lanterns.',
  height: [0.45, 1.3], skins: { plain: 4, mottled: 1 }, palettes: ['Night orchid', 'Ultraviolet', 'Bruised plum', 'Salt rose', 'Sea glass', 'Void bloom'], roots: { web: 3 },
  nouns: ['lavender', 'spire', 'mist', 'whorl', 'calyx', 'spike'],
  genes: { stemLength: [0.5, 1.8], spark: [0.4, 0.9], run: [0.3, 0.75], wave: [0.3, 0.8] },
  build: buildLavender,
})

defineFamily({
  id: 'herbrosemary', name: 'Needleburns', habitat: 'dryland', echo: 'rosemary and thyme',
  about: 'Gnarled aromatic dryland shrubs clad in dense spiral whorls of resin-tipped luminous needles.',
  height: [0.55, 1.6], skins: { plain: 4, banded: 1 }, palettes: HERB, roots: { web: 3 },
  nouns: ['rosemary', 'needle', 'resin', 'sprig', 'herb', 'scrub'],
  genes: { stemLength: [0.5, 1.8], spark: [0.3, 0.8], run: [0.25, 0.7], breath: [0.1, 0.35] },
  build: buildRosemary,
})

defineFamily({
  id: 'herbbasil', name: 'Cupmints', habitat: 'meadow', echo: 'basil, mint and sage',
  about: 'Square-stemmed lush herbs stacked with opposite pairs of glossy cupped leaves whose margins glow with aromatic oil.',
  height: [0.35, 1.1], skins: { plain: 4, mottled: 1 }, palettes: ['Verdigris', 'Toxic lime', 'Kelp forge', 'Sea glass', 'Bruised plum'], roots: { web: 3 },
  nouns: ['basil', 'mint', 'cup', 'sprig', 'leaf', 'herb'],
  genes: { stemLength: [0.5, 1.8], run: [0.25, 0.7], veins: [0.3, 0.75], shy: [0.15, 0.7] },
  build: buildBasil,
})

defineFamily({
  id: 'spicevanilla', name: 'Podlianas', habitat: 'sky', echo: 'vanilla orchid vine',
  about: 'Thick climbing orchid vines hung with clusters of glossy obsidian-gold vanilla pods pulsing with amber scent veins.',
  height: [1.4, 3.8], skins: { plain: 3, banded: 2 }, palettes: ['Mango shade', 'Sulphur vent', 'Copper dusk', 'Verdigris', 'Ember reef'], roots: { web: 2, loops: 2 },
  nouns: ['vanilla', 'liana', 'pod', 'orchid', 'bean', 'vine'],
  genes: { stemLength: [0.55, 1.8], run: [0.35, 0.85], spark: [0.3, 0.8], restless: [0.2, 0.6] },
  build: buildVanilla,
})

defineFamily({
  id: 'spicesaffron', name: 'Trifires', habitat: 'meadow', echo: 'saffron crocus',
  about: 'Translucent violet chalice crocuses nestled in grass blades, thrusting three blazing crimson-gold stigma threads high into the air.',
  height: [0.25, 0.75], skins: { plain: 4, banded: 1 }, palettes: ['Ultraviolet', 'Night orchid', 'Blood moon', 'Mango shade', 'Ember reef'], roots: { web: 3 },
  nouns: ['saffron', 'crocus', 'stigma', 'thread', 'chalice', 'trifire'],
  genes: { stemLength: [0.5, 1.8], spark: [0.5, 1], run: [0.35, 0.8], breath: [0.15, 0.45] },
  build: buildSaffron,
})

defineFamily({
  id: 'spicepepper', name: 'Beadvines', habitat: 'sky', echo: 'black pepper vine',
  about: 'Heart-leafed tropical climbing vines hung with beaded catkins of alternating glossy obsidian and glowing crimson peppercorns.',
  height: [1.2, 3.2], skins: { plain: 3, spotted: 2 }, palettes: ['Blood moon', 'Ember reef', 'Verdigris', 'Kelp forge', 'Copper dusk'], roots: { web: 2, loops: 2 },
  nouns: ['pepper', 'catkin', 'bead', 'spice', 'vine', 'berry'],
  genes: { stemLength: [0.55, 1.8], dots: [0.4, 0.9], spark: [0.35, 0.85], run: [0.25, 0.7] },
  build: buildPeppervine,
})

defineFamily({
  id: 'cropwheat', name: 'Beardgolds', habitat: 'meadow', echo: 'wheat and barley',
  about: 'Sunlit sheaves of jointed golden stalks crowned with braided herringbone ears of luminous grain.',
  height: [0.7, 1.8], skins: { plain: 4, banded: 1 }, palettes: ['Sulphur vent', 'Mango shade', 'Copper dusk', 'Hot spring', 'Verdigris'], roots: { web: 3 },
  nouns: ['wheat', 'sheaf', 'ear', 'grain', 'awn', 'gold'],
  genes: { stemLength: [0.5, 1.8], wave: [0.45, 0.95], run: [0.3, 0.75], spark: [0.3, 0.75] },
  build: buildWheat,
})

defineFamily({
  id: 'croprice', name: 'Paddybows', habitat: 'mire', echo: 'rice paddy',
  about: 'Slender marsh culms bowing gracefully beneath heavy cascading panicles of translucent glowing pearl grains.',
  height: [0.65, 1.7], skins: { plain: 4, banded: 1 }, palettes: ['Verdigris', 'Sea glass', 'Sulphur vent', 'Toxic lime', 'Kelp forge'], roots: { web: 3 },
  nouns: ['rice', 'paddy', 'panicle', 'pearl', 'culm', 'grain'],
  genes: { stemLength: [0.5, 1.8], wave: [0.45, 0.95], dots: [0.3, 0.8], spark: [0.35, 0.85] },
  build: buildRice,
})

defineFamily({
  id: 'crophops', name: 'Conebines', habitat: 'thicket', echo: 'hops vine',
  about: 'Twining trellis bines draped with papery translucent hop strobile lanterns that glow softly through overlapping bracts.',
  height: [1.5, 4.2], skins: { plain: 3, mottled: 2 }, palettes: ['Verdigris', 'Toxic lime', 'Sulphur vent', 'Kelp forge', 'Sea glass'], roots: { web: 3 },
  nouns: ['hop', 'bine', 'strobile', 'lantern', 'trellis', 'cone'],
  genes: { stemLength: [0.55, 1.8], run: [0.3, 0.8], spark: [0.3, 0.8], restless: [0.2, 0.6] },
  build: buildHops,
})

defineFamily({
  id: 'cropsunflower', name: 'Heliodiscs', habitat: 'meadow', echo: 'sunflower',
  about: 'Towering stout stalks hoisting monumental Fibonacci solar seed dishes ringed in blazing ray petals.',
  height: [1.4, 3.8], skins: { plain: 3, banded: 2 }, palettes: ['Sulphur vent', 'Mango shade', 'Hot spring', 'Ember reef', 'Copper dusk'], roots: { sprawl: 2, web: 2 },
  nouns: ['sunflower', 'helio', 'disc', 'ray', 'solar', 'crown'],
  genes: { stemLength: [0.5, 1.8], ring: [0.45, 0.95], spark: [0.35, 0.85], run: [0.25, 0.7], breath: [0.1, 0.35] },
  build: buildSunflower,
})

defineFamily({
  id: 'cycadcrown', name: 'Armourpalms', habitat: 'dryland', echo: 'cycad and sago palm',
  about: 'Ancient stout trunks armoured in diamond leaf-bases, hoisting a blazing central seed strobilus framed by stiff feathery fronds.',
  height: [1.0, 3.5], skins: { plain: 3, banded: 2, mottled: 1 }, palettes: ['Kelp forge', 'Verdigris', 'Copper dusk', 'Mango shade', 'Sulphur vent', 'Ember reef'], roots: { sprawl: 3, buttress: 1 },
  nouns: ['cycad', 'caudex', 'cone', 'frond', 'armour', 'crown'],
  genes: { girth: [0.08, 0.16], stemLength: [0.5, 1.8], ring: [0.35, 0.85], run: [0.25, 0.7], breath: [0.1, 0.35] },
  build: buildCycad,
})

defineFamily({
  id: 'ghostpipe', name: 'Waxwraiths', habitat: 'rot', echo: 'ghost pipe (Monotropa mycoheterotroph)',
  about: 'Chlorophyll-free translucent wax-glass clusters of nodding pipe-bells that drink from underground fungi and glow pale blue in dark woods.',
  height: [0.25, 0.8], skins: { plain: 4, mottled: 1 }, palettes: ['Glacier vein', 'Sea glass', 'Salt rose', 'Void bloom', 'Deep lagoon'], roots: { web: 3 },
  nouns: ['wraith', 'pipe', 'wax', 'ghost', 'bell', 'cluster'],
  genes: { stemLength: [0.5, 1.8], breath: [0.2, 0.6], run: [0.35, 0.85], spark: [0.3, 0.8], shy: [0.3, 1] },
  build: buildGhostpipe,
})

defineFamily({
  id: 'rafflesiacrater', name: 'Vortexblooms', habitat: 'rot', echo: 'Rafflesia corpse flower',
  about: 'Colossal rootless parasitic ground-blossoms spreading five warted leathery petals around a deep spiked bioluminescent caldera.',
  height: [0.45, 1.4], skins: { plain: 2, spotted: 4, mottled: 2 }, palettes: ['Blood moon', 'Ember reef', 'Royal rot', 'Bruised plum', 'Copper dusk'], roots: { none: 1 },
  nouns: ['crater', 'caldera', 'rafflesia', 'vortex', 'bloom', 'maw'],
  genes: { beat: [0.25, 0.7], throb: [0.25, 0.7], spark: [0.4, 0.9], ring: [0.35, 0.85], shy: [-0.6, 0.4] },
  build: buildRafflesia,
})

defineFamily({
  id: 'airtillandsia', name: 'Skywhorls', habitat: 'sky', echo: 'Tillandsia air plant and bromeliad',
  about: 'Rootless silvery-sheen rosettes of curling tubular air-leaves that cling to nothing and erupt with fiery central floral torches.',
  height: [0.35, 1.1], skins: { plain: 4, banded: 2 }, palettes: ['Salt rose', 'Sea glass', 'Ember reef', 'Ultraviolet', 'Coral noon', 'Glacier vein'], roots: { none: 1 },
  nouns: ['whorl', 'airplant', 'tillandsia', 'torch', 'rosette', 'curl'],
  genes: { hover: [0.3, 0.75], roam: [0.05, 0.25], spin: [0.05, 0.25], run: [0.35, 0.85], spark: [0.3, 0.8], breath: [0.15, 0.45] },
  build: buildTillandsia,
})

defineFamily({
  id: 'sugarkelp', name: 'Rufflekelps', habitat: 'reef', water: true, echo: 'sugar kelp and giant bladder kelp',
  about: 'Buoyant underwater kelp forests studded with glowing pneumatocyst float bladders lifting wide, quartic-ruffled translucent amber ribbons.',
  height: [2.0, 6.5], skins: { plain: 3, marbled: 2 }, palettes: ['Kelp forge', 'Deep lagoon', 'Sea glass', 'Mango shade', 'Verdigris', 'Sulphur vent'], roots: { web: 3, sprawl: 2 },
  nouns: ['kelp', 'ruffle', 'bladder', 'stipe', 'ribbon', 'frond'],
  genes: { stemLength: [0.55, 1.9], arms: [3, 6], wave: [0.6, 1], restless: [0.35, 0.85], run: [0.35, 0.85], veins: [0.3, 0.75] },
  build: buildSugarkelp,
})

defineFamily({
  id: 'edelweissstar', name: 'Frostfelts', habitat: 'dryland', echo: 'edelweiss and alpine cushion flower',
  about: 'Hardy high-mountain cushions crowned with velvety frost-white star bracts framing clusters of blazing golden pollen buttons.',
  height: [0.25, 0.8], skins: { plain: 4, mottled: 1 }, palettes: ['Glacier vein', 'Sea glass', 'Sulphur vent', 'Salt rose', 'Hot spring'], roots: { web: 3 },
  nouns: ['edelweiss', 'frost', 'felt', 'star', 'alpine', 'cushion'],
  genes: { stemLength: [0.5, 1.7], frost: [0.2, 0.6], spark: [0.4, 0.9], ring: [0.25, 0.7] },
  build: buildEdelweiss,
})

defineFamily({
  id: 'foxfirecap', name: 'Sporebursts', habitat: 'rot', echo: 'foxfire bioluminescent woodland mushroom',
  about: 'Nocturnal clusters of thin-rimmed translucent gill caps rising out of glowing floor mycelium webs, pulsing foxfire light along radial gills.',
  height: [0.35, 1.2], skins: { plain: 4, spotted: 2 }, palettes: ['Toxic lime', 'Sea glass', 'Deep lagoon', 'Ultraviolet', 'Cobalt fire', 'Void bloom'], roots: { web: 3 },
  nouns: ['foxfire', 'spore', 'cap', 'mycelium', 'gill', 'glow'],
  genes: { stemLength: [0.5, 1.8], beat: [0.2, 0.6], breath: [0.2, 0.55], ring: [0.45, 0.95], spark: [0.45, 0.95], run: [0.4, 0.9], shy: [0.2, 0.9], ripple: [0.35, 0.9] },
  build: buildFoxfirecap,
})
