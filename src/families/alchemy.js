// Alchemical plants: families of our own in which one kind of matter turns into another along the plant's own body, lead into gold, sap into
// spirit, black into red. The pictures behind them are the old ones (the still, the furnace, the green lion, the snake that eats its
// tail, the peacock's tail, the seven metals); the shapes are new here.
// Every one carries the dial `work`, 0..1: how far the change has got.
// late: bare seeds and worlds never land on these (see registry.js).
import { defineFamily } from './registry.js'
import * as vessels from '../parts/alchemy-vessels.js'
import * as beasts from '../parts/alchemy-beasts.js'
import * as metals from '../parts/alchemy-metals.js'
import * as blooms from '../parts/alchemy-blooms.js'
import * as wonders from '../parts/alchemy-wonders.js'

const still = { beat: [0, 0], throb: [0, 0], roll: [0, 0], roam: [0, 0], breath: [0, 0], fruit: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0], spark: [0, 0], restless: [0, 0.25] }
const alchemy = (id, name, echo, about, rest) => defineFamily({ id, name, echo, about, habitat: 'magic', late: true, skins: { plain: 1 }, ...rest, genes: { ...still, work: [0.58, 0.98, 0.8, 'The work', 'magic', 0, 1], ...rest.genes } })

alchemy('retorttree', 'Retort trees', 'stills, sugar maples and strangler figs', 'It boils its own sap over a fire it keeps in its roots. Brown goes into the flask, amber climbs, and what drips out of the necks into the waiting cups is clear and gives light.', {
  poster: 101, height: [3, 6], nouns: ['retort', 'still', 'distiller', 'boiler', 'cauldron'], palettes: ['Copper dusk', 'Verdigris', 'Hot spring', 'Kelp forge', 'Bruised plum', 'Deep lagoon'], releases: [{ kind: 'embers', amount: 0.35 }],
  genes: { arms: [3, 5, 4, 'Necks', 'shape'], spread: [0.2, 1], tipSize: [0.92, 1.08], coverDensity: [0.8, 1.2], coverLength: [0.85, 1.15], fruitCount: [4, 7, 5, 'Sap drops', 'tips'], run: [0.5, 0.8], signal: [0.35, 0.6], train: [2, 3.5], sharp: [0.2, 0.5] }, build: (ctx, m) => vessels.retort(ctx, m),
})
alchemy('athanor', 'Athanors', 'charcoal burners\' stumps, kilns and slow-burning coal seams', 'A stump that has kept the same fire for longer than anyone can say. The door swells shut in rain. On top, in a nest of brass, it keeps one egg that must not go cold.', {
  poster: 102, height: [1.4, 3.2], nouns: ['furnace', 'kiln', 'hearth', 'stove', 'keep'], palettes: ['Kelp forge', 'Copper dusk', 'Verdigris', 'Blood moon', 'Mango shade', 'Dust lily'], releases: [{ kind: 'embers', amount: 0.6 }],
  genes: { arms: [3, 4, 3, 'Chimneys', 'shape'], girth: [0.18, 0.215], spread: [0.1, 1], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.2], throb: [0.25, 0.45], tempo: [0.12, 0.25], run: [0, 0.2] }, build: (ctx, m) => vessels.athanor(ctx, m),
})
alchemy('mercuryreed', 'Quicksilver reeds', 'papyrus, horsetails and spilt mercury', 'Beads climb the reeds instead of running down them. At the top they join a second puddle, which lies against the sky as the first one lies against the ground.', {
  poster: 103, height: [1.6, 4], nouns: ['quicksilver', 'riser', 'climber', 'mirror', 'spill'], palettes: ['Deep lagoon', 'Verdigris', 'Glacier vein', 'Night orchid', 'Jade smoke', 'Cobalt fire'],
  genes: { arms: [9, 12, 10, 'Reeds', 'shape'], girth: [0.026, 0.034], spread: [0.1, 1], coverDensity: [0.7, 1.2], coverLength: [0.8, 1.15], fruitCount: [4, 7, 5, 'Cinnabar pods', 'tips'], run: [0.6, 0.9], signal: [0.3, 0.5], train: [2.5, 4] }, build: (ctx, m) => vessels.reeds(ctx, m),
})
alchemy('salamandercactus', 'Salamander cacti', 'fire salamanders, organ-pipe cacti and brandy flames', 'Black hide with yellow welts, arms rolled up like tails, and a fire down every rib. Hold your hand in it. It is cold, and the ground round it is frozen.', {
  poster: 104, height: [0.9, 2.4], nouns: ['salamander', 'newt', 'coldfire', 'scorcher', 'wick'], palettes: ['Cobalt fire', 'Void bloom', 'Night orchid', 'Glacier vein', 'Ink and milk'], releases: [{ kind: 'glitter', amount: 0.4 }],
  genes: { arms: [2, 4, 3, 'Tails', 'shape'], girth: [0.09, 0.11], curl: [0.1, 1], fruitCount: [3, 5, 4, 'Embers', 'tips'], run: [0.4, 0.7], signal: [0.4, 0.8], train: [2, 3] }, build: (ctx, m) => beasts.salamander(ctx, m),
})
alchemy('ouroborosvine', 'Ouroboros vines', 'strangler vines, resurrection ferns and the snake that eats its tail', 'One stem bent into a wheel with its own tip in its mouth. It dies black, bleaches white, ripens yellow and comes to life red, and by then it has eaten itself as far as the black again.', {
  poster: 105, height: [1.2, 2.8], nouns: ['serpent', 'wheel', 'wyrm', 'cycle', 'ring'], palettes: ['Verdigris', 'Kelp forge', 'Bruised plum', 'Deep lagoon', 'Copper dusk', 'Royal rot'],
  genes: { arms: [1, 1, 1, 'Wheels', 'shape'], girth: [0.044, 0.056], coverDensity: [0.6, 1.3], coverLength: [0.85, 1.3], run: [0.6, 0.9], signal: [0.3, 0.5], train: [1.5, 2.5] }, build: (ctx, m) => beasts.ouroboros(ctx, m),
})
alchemy('greenlion', 'Green lions', 'sunflowers, Venus flytraps and the lion that swallows the sun', 'A ruff of wild leaves round a throat with a sun in it, going down. What runs over the lip is the sun\'s own light, and it sets on the ground as gold.', {
  poster: 106, height: [1.1, 2.6], nouns: ['lion', 'devourer', 'mane', 'sunswallower', 'maw'], palettes: ['Toxic lime', 'Verdigris', 'Kelp forge', 'Jade smoke', 'Mango shade'],
  genes: { tipSize: [0.92, 1.08], coverLength: [0.85, 1.15], fruitCount: [4, 6, 4, 'Sun burrs', 'tips'], run: [0.4, 0.7], signal: [0.25, 0.5], train: [1.5, 2.5], breath: [0.15, 0.4] }, build: (ctx, m) => beasts.lion(ctx, m),
})
alchemy('peacocktail', 'Peacock\'s tails', 'traveller\'s palms, peacocks and oil on water', 'A black bulb opens a fan, and every colour there is goes by in order, from one side of it to the other. It lasts a morning. After it comes white.', {
  poster: 107, height: [1.1, 2.6], nouns: ['peacock', 'fan', 'spectrum', 'plume', 'thousand-eye'], palettes: ['Ink and milk', 'Void bloom', 'Night orchid', 'Bruised plum'],
  genes: { tipSize: [0.9, 1.1], coverLength: [0.94, 1.06], fruitCount: [3, 5, 4, 'Eyed beans', 'tips'], run: [0.3, 0.6], ring: [0.3, 0.6], signal: [0.3, 0.6], train: [1, 2] }, build: (ctx, m) => beasts.peacock(ctx, m),
})
alchemy('goldvine', 'Goldward vines', 'bindweed, morning glories and base metal', 'It comes up as lead. The leaves hang, dull and dented, and nothing about it says it is worth the wait. Then, some way up, the veins begin to turn.', {
  poster: 108, height: [1.4, 3.6], nouns: ['goldward', 'leaden', 'ascent', 'nugget', 'gilder'], palettes: ['Mango shade', 'Kelp forge', 'Copper dusk', 'Ink and milk'],
  genes: { arms: [1, 1, 1, 'Stems', 'shape'], girth: [0.026, 0.034], spread: [0.1, 1], coverDensity: [0.85, 1.25], coverLength: [0.88, 1.15], fruitCount: [4, 6, 5, 'Nugget bunches', 'tips'], run: [0.6, 0.9], signal: [0.25, 0.45], train: [1.2, 2] }, build: (ctx, m) => metals.goldward(ctx, m),
})
alchemy('sevenmetals', 'Trees of seven metals', 'family trees, grafted apples and the planets', 'Seven boughs, seven metals: lead, tin, iron, copper, quicksilver, silver, gold. Each bough bears one medal with its planet\'s sign, and the light in the trunk goes up through all of them in turn.', {
  poster: 109, height: [2.4, 5.5], nouns: ['seven', 'mint', 'planet tree', 'coinage', 'almoner'], palettes: ['Copper dusk', 'Ink and milk', 'Kelp forge', 'Blood moon', 'Verdigris'],
  genes: { arms: [7, 7, 7, 'Metals', 'shape'], girth: [0.045, 0.058], spread: [0.1, 1], tipSize: [0.95, 1.15], coverDensity: [0.85, 1.2], coverLength: [0.88, 1.15], run: [0.6, 0.9], signal: [0.3, 0.5], train: [1, 2] }, build: (ctx, m) => metals.seven(ctx, m),
})
alchemy('triaprima', 'Three-in-ones', 'braided figs, salt pans and brimstone', 'Salt, sulphur and mercury, each a trunk of its own matter, plaited into one plant and parted again into three crowns. The seed hangs between them and belongs to none.', {
  poster: 110, height: [1.8, 4.2], nouns: ['trinity', 'triad', 'principle', 'braid', 'concord'], palettes: ['Sulphur vent', 'Glacier vein', 'Ink and milk', 'Kelp forge'],
  genes: { arms: [3, 3, 3, 'Trunks', 'shape'], girth: [0.044, 0.056], swirl: [0, 1, 0.5, 'Turns of the plait', 'shape'], tipSize: [0.9, 1.1], run: [0.4, 0.7], signal: [0.3, 0.5], train: [1.5, 2.5] }, build: (ctx, m) => metals.tria(ctx, m),
})
alchemy('philosophersfruit', 'Philosopher\'s fruit', 'blackthorn, pomegranates and the stone everybody looked for', 'A black thorn bent to the ground by one red fruit. Where its light falls the grass is gold, and the stones, and the foot of the thorn itself. Take the fruit and it all stays gold. It just stops growing.', {
  poster: 111, height: [1.6, 3.8], nouns: ['philosopher', 'red stone', 'gilder', 'garnet', 'ember'], palettes: ['Blood moon', 'Kelp forge', 'Copper dusk', 'Bruised plum'],
  genes: { arms: [2, 2, 2, 'Limbs', 'shape'], tipSize: [0.92, 1.12], fruitCount: [1, 3, 2, 'Unripe fruit', 'tips'], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.15], throb: [0.3, 0.5], tempo: [0.12, 0.25], run: [0, 0.3] }, build: (ctx, m) => metals.stonefruit(ctx, m),
})
alchemy('vitriolfern', 'Vitriol ferns', 'shield ferns and blue vitriol', 'Every leaflet is a crystal: green iron salt near the foot, copper blue further out, white at the tips where it has dried. The drops it hangs are oil of vitriol. Do not taste them.', {
  poster: 112, height: [0.7, 1.9], nouns: ['vitriol', 'bluestone', 'acid fern', 'bracken', 'corrosive'], palettes: ['Deep lagoon', 'Cobalt fire', 'Glacier vein', 'Hot spring', 'Copper dusk'],
  genes: { arms: [9, 13, 11, 'Fronds', 'shape'], droop: [-0.6, 0.8], coverLength: [0.9, 1.1], fruitCount: [2, 3, 3, 'Oil drops to a frond', 'tips'], run: [0.5, 0.8], signal: [0.3, 0.6], train: [1.5, 3] }, build: (ctx, m) => metals.vitriol(ctx, m),
})
alchemy('homunculuspod', 'Homunculus pods', 'physalis lanterns, tree ferns and the little man in the flask', 'Three husks on one crook. In the first there is a seed, in the second something curled up, and in the last a small plant-creature, asleep, with its own light in its chest. Do not tap the glass.', {
  poster: 113, height: [1.3, 3], nouns: ['homunculus', 'sleeper', 'cradle', 'womb', 'nursling'], palettes: ['Bruised plum', 'Blood moon', 'Verdigris', 'Copper dusk', 'Salt rose'],
  genes: { arms: [3, 3, 3, 'Pods', 'shape'], girth: [0.036, 0.046], tipSize: [0.93, 1.08], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.15], throb: [0.35, 0.55], tempo: [0.12, 0.2], run: [0.3, 0.6], signal: [0.3, 0.5], train: [1.5, 2.5] }, build: (ctx, m) => blooms.homunculus(ctx, m),
})
alchemy('dewcatcher', 'Dew-catchers', 'spiders\' webs at dawn and sheets laid out in a field', 'Four crooks hold a net out before sunrise. What settles on the edge is water. It runs in, warms, and what drips from the middle into the bowl is heavier than water and the colour of honey.', {
  poster: 114, height: [1.4, 3.4], nouns: ['dewcatcher', 'dawn net', 'gatherer', 'veil', 'gleaner'], palettes: ['Night orchid', 'Glacier vein', 'Bruised plum', 'Sea glass', 'Verdigris'],
  genes: { arms: [4, 4, 4, 'Crooks', 'shape'], girth: [0.02, 0.028], coverDensity: [0.7, 1.3], coverLength: [0.85, 1.15], run: [0.3, 0.6], signal: [0.3, 0.5], train: [2, 3] }, build: (ctx, m) => blooms.dewnet(ctx, m),
})
alchemy('alembicorchid', 'Alembic orchids', 'moth orchids and copper stills', 'For a lip each flower has a little still of brass and glass. The first along the spray holds something violet and muddy. Every flower after it has run the same liquor again, and the last is nearly light.', {
  poster: 115, height: [0.8, 1.9], nouns: ['alembic', 'essence', 'attar', 'tincture', 'perfumer'], palettes: ['Bruised plum', 'Salt rose', 'Ember reef', 'Ultraviolet', 'Coral noon'],
  genes: { arms: [4, 6, 5, 'Flowers', 'shape'], girth: [0.014, 0.019], tipSize: [0.92, 1.1], coverLength: [0.85, 1.15], fruitCount: [2, 4, 3, 'Ribbed pods', 'tips'], run: [0.3, 0.5], signal: [0.3, 0.5], train: [1.5, 3] }, build: (ctx, m) => blooms.orchid(ctx, m),
})
alchemy('caduceus', 'Caducei', 'bindweed, honeysuckle and the herald\'s staff', 'Two stems wind up one staff and trade at every crossing: the silver one leaves as gold, the gold one as silver. Neither has ever come out ahead. Over them, a pair of wings.', {
  poster: 116, height: [1.4, 3.6], nouns: ['caduceus', 'herald', 'envoy', 'staff', 'concord'], palettes: ['Copper dusk', 'Kelp forge', 'Mango shade', 'Dust lily'],
  genes: { arms: [2, 2, 2, 'Stems', 'shape'], girth: [0.022, 0.028], spread: [0.1, 1], tipSize: [0.92, 1.12], coverLength: [0.9, 1.1], fruitCount: [2, 3, 3, 'Twin berries', 'tips'], run: [0.6, 0.9], signal: [0.3, 0.5], train: [1.5, 2.5] }, build: (ctx, m) => blooms.caduceus(ctx, m),
})
alchemy('sandglass', 'Sand-glass gourds', 'bottle gourds and hour-glasses', 'A gourd with a waist, ripe enough to see through. The seeds at the bottom are black and few. They rise, one behind another, and lie in a glowing heap against its roof. Turn it over and they fall up again.', {
  poster: 117, height: [0.9, 2.2], nouns: ['sandglass', 'hour', 'gourd', 'minuteman', 'riser'], palettes: ['Verdigris', 'Kelp forge', 'Toxic lime', 'Copper dusk', 'Mango shade'],
  genes: { arms: [3, 3, 3, 'Posts', 'shape'], girth: [0.014, 0.019], tipSize: [0.94, 1.08], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.2], run: [0.4, 0.7], signal: [0.3, 0.5], train: [2, 3] }, build: (ctx, m) => wonders.sandglass(ctx, m),
})
alchemy('cinnabarrose', 'Cinnabar roses', 'damask roses, red ore and spilt mercury', 'Petals of vermilion ore. Where they are thinnest the mercury has already come out of them. It hangs along the edges, falls, and makes a mirror on the ground for the rose to look at.', {
  poster: 118, height: [0.9, 2.2], nouns: ['cinnabar', 'vermilion', 'rose', 'amalgam', 'mirrorer'], palettes: ['Blood moon', 'Bruised plum', 'Verdigris', 'Ember reef', 'Kelp forge'],
  genes: { arms: [3, 3, 3, 'Flowers', 'shape'], girth: [0.022, 0.029], tipSize: [0.93, 1.08], coverLength: [0.85, 1.2], fruitCount: [2, 4, 3, 'Hips', 'tips'], run: [0.2, 0.5], signal: [0.3, 0.5], train: [1.5, 3] }, build: (ctx, m) => wonders.cinnabar(ctx, m),
})
alchemy('prismlily', 'Prism lilies', 'Madonna lilies and cut glass', 'White light goes in at the trumpet. Where the seeds should form there is a wedge of glass, and out of the far side come seven stamens, each one colour, each bent over to plant its own.', {
  poster: 119, height: [0.9, 2.2], nouns: ['prism', 'splitter', 'spectrum', 'daybreak', 'refraction'], palettes: ['Sea glass', 'Glacier vein', 'Deep lagoon', 'Verdigris', 'Jade smoke'],
  genes: { arms: [7, 7, 7, 'Colours', 'shape'], girth: [0.022, 0.029], tipSize: [0.93, 1.1], reach: [0.9, 1.08], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.15], fruitCount: [7, 7, 7, 'Seeds', 'tips'], run: [0.5, 0.8], signal: [0.4, 0.7], train: [1.5, 2.5] }, build: (ctx, m) => wonders.prism(ctx, m),
})
alchemy('volatilebush', 'Volatile bushes', 'burning bushes, cloud forests and a pot with the lid on', 'Its top leaves are always boiling away. They go up as beads and thread, make a cloud, and the cloud rains them back onto the leaves below, which grow up to be boiled in their turn.', {
  poster: 120, height: [1, 2.4], nouns: ['volatile', 'vapour', 'weathermaker', 'cloud bush', 'reflux'], palettes: ['Verdigris', 'Sea glass', 'Deep lagoon', 'Jade smoke', 'Night orchid'], releases: [{ kind: 'pollen', amount: 0.4 }],
  genes: { arms: [8, 11, 9, 'Branches', 'shape'], tipSize: [0.93, 1.1], coverDensity: [0.85, 1.2], coverLength: [0.88, 1.15], fruitCount: [18, 28, 23, 'Threads of rain', 'tips'], run: [0.6, 0.9], signal: [0.35, 0.6], train: [2, 3.5] }, build: (ctx, m) => wonders.volatile(ctx, m),
})
alchemy('sigillichen', 'Sigil lichens', 'map lichens, pixie cups and standing stones', 'It grows on one stone, in one figure: a circle in a square in a triangle in a circle. It has never been seen to make a mistake. Inside the lines the rock has begun to turn.', {
  poster: 121, height: [1.2, 3], nouns: ['sigil', 'figure', 'geometer', 'cipher', 'menhir'], palettes: ['Jade smoke', 'Ink and milk', 'Verdigris', 'Glacier vein', 'Dust lily'],
  genes: { arms: [1, 1, 1, 'Stones', 'shape'], tipSize: [0.95, 1.05], fruitCount: [6, 9, 8, 'Goblets', 'tips'], run: [0.6, 0.9], signal: [0.2, 0.4], train: [1.5, 2.5] }, build: (ctx, m) => wonders.sigil(ctx, m),
})
alchemy('elixirspring', 'Elixir springs', 'giant water lilies and the fountain of three waters', 'A fountain that grew. Red comes up through the heart of it and falls to a silver basin, where it is white, and out of that to a leaden one, where it is black. Then it is drawn up again.', {
  poster: 122, height: [1.4, 3.6], nouns: ['elixir', 'fountain', 'spring', 'wellhead', 'font'], palettes: ['Verdigris', 'Kelp forge', 'Royal rot', 'Copper dusk', 'Deep lagoon'],
  genes: { arms: [3, 3, 3, 'Basins', 'shape'], spread: [0.1, 1], tipSize: [0.93, 1.12], coverDensity: [0.8, 1.3], run: [0.5, 0.8], signal: [0.4, 0.7], train: [2, 3.5] }, build: (ctx, m) => wonders.elixir(ctx, m),
})
