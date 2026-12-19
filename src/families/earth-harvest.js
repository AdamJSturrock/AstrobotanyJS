// 16 new alien fruit, stone-fruit, melon, nut, and vegetable families.
import { defineFamily } from './registry.js'
import {
  buildAvocado, buildBrussels, buildCashew, buildCucumber, buildFennel, buildJackfruit,
  buildLotusroot, buildOkra, buildPapaya, buildPeach, buildPeanut, buildRhubarb,
  buildSoybean, buildTaro, buildWalnut, buildWatermelon,
} from '../parts/earth-harvest.js'

const ORCHARD = ['Verdigris', 'Mango shade', 'Ember reef', 'Blood moon', 'Kelp forge', 'Sulphur vent', 'Hot spring', 'Coral noon', 'Copper dusk']

defineFamily({
  id: 'fruitavocado', name: 'Pitlanterns', habitat: 'canopy', echo: 'avocado',
  about: 'Spreading tropical orchard trees hung with pebbled dark pear-orbs whose translucent windows reveal oversized luminous stone cores.',
  height: [2.8, 7.5], skins: { plain: 3, mottled: 2 }, palettes: ORCHARD, roots: { sprawl: 3, buttress: 1 },
  nouns: ['pit', 'lantern', 'avocado', 'stone', 'bough', 'orb'],
  genes: { girth: [0.032, 0.058], stemLength: [0.6, 1.6], arms: [4, 7], spread: [0.5, 0.95], ripeness: [0.55, 1], fruitSize: [0.8, 1.35], spark: [0.3, 0.8], run: [0.15, 0.5], breath: [0.08, 0.3] },
  build: buildAvocado,
})

defineFamily({
  id: 'fruitpeach', name: 'Velvetstones', habitat: 'canopy', echo: 'peach, plum and apricot',
  about: 'Low spreading orchard trees draped with velvety sutured stone-fruits that blush and drip liquid gold as their glowing cores ripen.',
  height: [2.2, 5.8], skins: { plain: 3, mottled: 2, spotted: 1 }, palettes: ['Coral noon', 'Mango shade', 'Salt rose', 'Ember reef', 'Blood moon', 'Hot spring', 'Bruised plum'], roots: { sprawl: 3, web: 2 },
  nouns: ['peach', 'drupe', 'velvet', 'stone', 'blush', 'bough'],
  genes: { girth: [0.03, 0.055], stemLength: [0.6, 1.6], arms: [4, 8], spread: [0.5, 0.95], ripeness: [0.55, 1], fruitSize: [0.8, 1.35], spark: [0.35, 0.85], beat: [0.1, 0.35] },
  build: buildPeach,
})

defineFamily({
  id: 'fruitwatermelon', name: 'Stripevaults', habitat: 'meadow', echo: 'watermelon and sweet melon',
  about: 'Sprawling ground vines anchored to colossal tiger-striped melons that crack along blazing crimson fissures when ripe.',
  height: [0.45, 1.2], skins: { plain: 3, banded: 3 }, palettes: ['Verdigris', 'Kelp forge', 'Toxic lime', 'Blood moon', 'Ember reef', 'Mango shade'], roots: { web: 2, loops: 2 },
  nouns: ['melon', 'vault', 'stripe', 'vine', 'gourd', 'rind'],
  genes: { stemLength: [0.5, 1.8], arms: [4, 7], ripeness: [0.55, 1], fruitSize: [0.8, 1.4], run: [0.25, 0.7], spark: [0.35, 0.85], breath: [0.15, 0.45] },
  build: buildWatermelon,
})

defineFamily({
  id: 'fruitpapaya', name: 'Crownmelons', habitat: 'canopy', echo: 'papaya',
  about: 'Ringed single-trunk palmoid herbs wearing a heavy spiral collar of glowing tear-shaped melons directly beneath a crown of giant leaves.',
  height: [2.4, 6.2], skins: { plain: 3, banded: 3 }, palettes: ORCHARD, roots: { sprawl: 3, web: 2 },
  nouns: ['papaya', 'collar', 'melon', 'crown', 'shaft', 'frond'],
  genes: { girth: [0.035, 0.065], stemLength: [0.55, 1.7], ripeness: [0.55, 1], fruitSize: [0.8, 1.35], run: [0.3, 0.75], ring: [0.25, 0.7], breath: [0.1, 0.35] },
  build: buildPapaya,
})

defineFamily({
  id: 'fruitjackfruit', name: 'Boughgiants', habitat: 'canopy', echo: 'jackfruit and breadfruit',
  about: 'Massive rainforest canopies hoisting colossal pebbled golden pods straight off their thick trunks and main boughs.',
  height: [4.0, 10.5], skins: { plain: 3, mottled: 2 }, palettes: ORCHARD, roots: { buttress: 4, sprawl: 2 },
  nouns: ['jackfruit', 'giant', 'bough', 'husk', 'pod', 'titan'],
  genes: { girth: [0.04, 0.07], stemLength: [0.6, 1.6], arms: [4, 7], ripeness: [0.55, 1], fruitSize: [0.85, 1.4], spark: [0.25, 0.7], breath: [0.1, 0.35] },
  build: buildJackfruit,
})

defineFamily({
  id: 'nutcashew', name: 'Hookapples', habitat: 'canopy', echo: 'cashew',
  about: 'Spreading coastal nut trees hung with glowing blown-glass cashew apples, each tipped with an iconic curved alien kidney nut.',
  height: [2.5, 6.8], skins: { plain: 3, mottled: 2 }, palettes: ORCHARD, roots: { sprawl: 3, web: 2 },
  nouns: ['cashew', 'hook', 'apple', 'nut', 'kidney', 'bough'],
  genes: { girth: [0.032, 0.056], stemLength: [0.6, 1.6], arms: [4, 7], ripeness: [0.55, 1], fruitSize: [0.8, 1.35], spark: [0.35, 0.85], run: [0.2, 0.6] },
  build: buildCashew,
})

defineFamily({
  id: 'nutwalnut', name: 'Brainhusks', habitat: 'canopy', echo: 'walnut, hazelnut, almond and chestnut',
  about: 'Stately broad-crowned nut trees draped in scaly woody cupules splitting open along blazing veins to bare glowing convoluted kernels.',
  height: [3.2, 9.0], skins: { plain: 3, mottled: 2, marbled: 1 }, palettes: ORCHARD, roots: { buttress: 2, sprawl: 3 },
  nouns: ['walnut', 'husk', 'kernel', 'cupule', 'nut', 'bough'],
  genes: { girth: [0.036, 0.062], stemLength: [0.6, 1.6], arms: [4, 8], ripeness: [0.55, 1], fruitSize: [0.8, 1.35], spark: [0.25, 0.7], veins: [0.25, 0.6] },
  build: buildWalnut,
})

defineFamily({
  id: 'nutpeanut', name: 'Burrowpods', habitat: 'meadow', echo: 'peanut and groundnut',
  about: 'Low spreading legume bushes whose glowing peg-stalks arch down into the earth to swell ribbed bioluminescent seed pods along the soil.',
  height: [0.35, 0.95], skins: { plain: 4, mottled: 1 }, palettes: ORCHARD, roots: { web: 3 },
  nouns: ['peanut', 'peg', 'burrow', 'pod', 'clover', 'shell'],
  genes: { stemLength: [0.55, 1.7], arms: [4, 9], run: [0.35, 0.8], spark: [0.25, 0.7], shy: [0.2, 0.8] },
  build: buildPeanut,
})

defineFamily({
  id: 'vegbrussels', name: 'Buttonspires', habitat: 'meadow', echo: 'Brussels sprouts',
  about: 'Stout upright brassica stalks studded from foot to crown with tight golden-angle spirals of glowing miniature rosette sprouts.',
  height: [0.55, 1.5], skins: { plain: 3, banded: 2 }, palettes: ['Verdigris', 'Kelp forge', 'Toxic lime', 'Sea glass', 'Bruised plum', 'Sulphur vent'], roots: { web: 3 },
  nouns: ['sprout', 'spire', 'button', 'rosette', 'stalk', 'brassica'],
  genes: { girth: [0.038, 0.075], stemLength: [0.5, 1.8], ring: [0.3, 0.75], run: [0.3, 0.75], breath: [0.1, 0.35] },
  build: buildBrussels,
})

defineFamily({
  id: 'vegrhubarb', name: 'Rubystalks', habitat: 'meadow', echo: 'rhubarb',
  about: 'Clumps of towering translucent crimson-lit stalks flaring into massive rippling metallic-sheen shield leaves.',
  height: [0.6, 1.8], skins: { plain: 3, banded: 2 }, palettes: ['Blood moon', 'Ember reef', 'Salt rose', 'Verdigris', 'Bruised plum', 'Coral noon'], roots: { sprawl: 2, web: 2 },
  nouns: ['rhubarb', 'ruby', 'stalk', 'shield', 'rib', 'stem'],
  genes: { stemLength: [0.5, 1.8], run: [0.4, 0.85], veins: [0.35, 0.8], wave: [0.2, 0.6], breath: [0.1, 0.35] },
  build: buildRhubarb,
})

defineFamily({
  id: 'vegcucumber', name: 'Spinevines', habitat: 'thicket', echo: 'cucumber and courgette',
  about: 'Spiralling climbing vines hung with translucent warty cylindrical gourds pulsing with light along internal seed channels.',
  height: [1.0, 2.8], skins: { plain: 3, spotted: 2 }, palettes: ['Verdigris', 'Kelp forge', 'Toxic lime', 'Sea glass', 'Sulphur vent'], roots: { web: 3 },
  nouns: ['cucumber', 'gourd', 'vine', 'spine', 'coil', 'marrow'],
  genes: { stemLength: [0.55, 1.8], fruitSize: [0.8, 1.35], run: [0.35, 0.8], dots: [0.25, 0.7], restless: [0.2, 0.6] },
  build: buildCucumber,
})

defineFamily({
  id: 'vegokra', name: 'Starhorns', habitat: 'meadow', echo: 'okra',
  about: 'Tall erect stalks studded with upturned five-angled glowing seed horns that shimmer along every crisp longitudinal keel.',
  height: [0.8, 2.2], skins: { plain: 3, banded: 2 }, palettes: ['Verdigris', 'Toxic lime', 'Sulphur vent', 'Kelp forge', 'Blood moon', 'Mango shade'], roots: { web: 3 },
  nouns: ['okra', 'horn', 'keel', 'pod', 'star', 'stalk'],
  genes: { stemLength: [0.5, 1.8], run: [0.35, 0.8], ring: [0.25, 0.7], spark: [0.25, 0.7] },
  build: buildOkra,
})

defineFamily({
  id: 'vegfennel', name: 'Plumebulbs', habitat: 'meadow', echo: 'fennel bulb',
  about: 'Layered glowing porcelain-jade base bulbs shooting tall stalks topped with golden bioluminescent umbel clouds.',
  height: [0.65, 1.9], skins: { plain: 4, banded: 2 }, palettes: ['Sea glass', 'Verdigris', 'Sulphur vent', 'Toxic lime', 'Kelp forge'], roots: { web: 3 },
  nouns: ['fennel', 'bulb', 'umbel', 'plume', 'crown', 'stalk'],
  genes: { stemLength: [0.5, 1.8], spark: [0.4, 0.9], run: [0.25, 0.7], breath: [0.15, 0.45] },
  build: buildFennel,
})

defineFamily({
  id: 'vegtaro', name: 'Velvetears', habitat: 'mire', echo: 'taro and elephant ear',
  about: 'Ringed glowing corms sending up tall arching stalks crowned with colossal velvety heart-shield leaves veined in living light.',
  height: [0.8, 2.4], skins: { plain: 3, marbled: 2 }, palettes: ['Verdigris', 'Kelp forge', 'Deep lagoon', 'Night orchid', 'Toxic lime', 'Sea glass'], roots: { web: 3 },
  nouns: ['taro', 'corm', 'ear', 'shield', 'heart', 'leaf'],
  genes: { stemLength: [0.5, 1.8], veins: [0.45, 0.95], run: [0.3, 0.75], wave: [0.25, 0.7] },
  build: buildTaro,
})

defineFamily({
  id: 'veglotusroot', name: 'Chamberstems', habitat: 'mire', echo: 'lotus root',
  about: 'Swollen segmented aquatic rhizomes linked in wheel-chambered chains, lifting glowing chalice pads out of dark marsh water.',
  height: [0.55, 1.6], skins: { plain: 3, banded: 2 }, palettes: ['Salt rose', 'Sea glass', 'Deep lagoon', 'Coral noon', 'Verdigris'], roots: { web: 2, none: 1 },
  nouns: ['rhizome', 'chamber', 'lotus', 'chalice', 'pad', 'stem'],
  genes: { stemLength: [0.5, 1.8], ring: [0.35, 0.85], run: [0.25, 0.7], breath: [0.15, 0.45] },
  build: buildLotusroot,
})

defineFamily({
  id: 'vegsoybean', name: 'Velvetpods', habitat: 'meadow', echo: 'soybean and edamame',
  about: 'Lush bushy legume plants hung thick with fuzzy translucent three-chambered seed pods glowing along their ventral seams.',
  height: [0.45, 1.3], skins: { plain: 4, mottled: 1 }, palettes: ['Verdigris', 'Toxic lime', 'Kelp forge', 'Sulphur vent', 'Sea glass'], roots: { web: 3 },
  nouns: ['soy', 'pod', 'bean', 'bush', 'legume', 'seam'],
  genes: { stemLength: [0.55, 1.7], arms: [4, 8], fruitSize: [0.8, 1.35], run: [0.25, 0.7], spark: [0.3, 0.8] },
  build: buildSoybean,
})
