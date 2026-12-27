// Folklore and fantasy plants: 25 families of our own, each with one rule of magic you can see at work. Some answer to very old tales
// (the root that screams, the tree that is a door, the bird that burns and comes back); the looks and the rest of the rules are new here.
// The rule is shown by the shape itself, so a plain mesh or a GLB still has it, and src/three/magic.js makes it happen.
// Every one carries the dial `spell`, 0..1: where it is in its own magic. The plant has the same vertices at every value of it.
// late: bare seeds and worlds never land on these (see registry.js).
import { defineFamily } from './registry.js'
import * as trees from '../parts/magic-trees.js'

const still = { beat: [0, 0], throb: [0, 0], roll: [0, 0], roam: [0, 0], breath: [0, 0.3] }
const magic = (id, name, echo, about, rest) => defineFamily({ id, name, echo, about, habitat: 'magic', late: true, skins: { plain: 5, mottled: 1 }, ...rest, genes: { ...still, spell: [0.6, 1, 0.8, 'Spell', 'magic', 0, 1], ...rest.genes } })

magic('doorwaytree', 'Doorway trees', 'fairy doors, wishing gates and holed oaks', 'Two braided trunks cross over an empty arch and go on as one crown. The arch does not show what is behind the tree: it shows somewhere else, and you can walk through.', {
  poster: 101, height: [5, 9], nouns: ['door', 'gate', 'arch', 'threshold', 'way', 'passage'], palettes: ['Night orchid', 'Copper dusk', 'Hot spring', 'Verdigris', 'Royal rot', 'Cobalt fire'],
  genes: { arms: [3, 5, 4, 'Strands to a leg', 'shape'], girth: [0.065, 0.095], lean: [0.2, 0.8], doorWide: [0.1, 1, 0.5, 'Width of the door', 'shape'], doorTall: [0.2, 1, 0.6, 'Height of the door', 'shape'], arch: [0, 0.8, 0.4, 'Point of the arch', 'shape'], braid: [0.1, 1, 0.5, 'Braid', 'shape'], coverDensity: [0.8, 1.3], coverLength: [0.8, 1.3], veil: [1, 1, 1, 'The other place, painted', 'magic', 0, 1], run: [0.3, 0.6] },
  build: (ctx, m) => trees.doorway(ctx, m),
})
magic('memorywillow', 'Memory willows', 'weeping willows and will-o\'-the-wisps', 'Lights that pass through its curtain are kept there. The leaves play them back at night, along the same path, long after whoever carried the lamp has gone.', {
  poster: 102, height: [4, 9], nouns: ['willow', 'memory', 'curtain', 'echo', 'veil'], palettes: ['Deep lagoon', 'Jade smoke', 'Verdigris', 'Night orchid', 'Sea glass', 'Void bloom'],
  genes: { arms: [4, 7, 5], girth: [0.045, 0.07], lean: [0.1, 0.9], spread: [0.3, 1], coverLength: [0.8, 1.3], restless: [0.1, 0.4] }, build: (ctx, m) => trees.willow(ctx, m),
})
magic('wandwood', 'Wandwoods', 'dowsing hazel, rowan and witch-hazel', 'Every twig grows as a finished wand, and every one leans the same way: towards the nearest magic. Close together, their tips crackle.', {
  poster: 103, height: [1.6, 4], nouns: ['wand', 'dowser', 'pointer', 'rod', 'needle'], palettes: ['Cobalt fire', 'Copper dusk', 'Verdigris', 'Ink and milk', 'Night orchid', 'Hot spring'], releases: [{ kind: 'arcs', amount: 0.6 }],
  genes: { arms: [4, 8, 6], girth: [0.045, 0.07], coverDensity: [0.5, 1.5], coverLength: [0.8, 1.2], aim: [0, 1, 0.1, 'Which way it points', 'magic'], spark: [0.2, 0.7], restless: [0, 0.1] }, build: (ctx, m) => trees.wands(ctx, m),
})
magic('wrongshade', 'Wrongshades', 'umbrella pines, sundials and the man without a shadow', 'Its shadow falls the wrong way, towards the light, and it is not empty: it is a piece of night sky, stars and all, even at noon.', {
  poster: 104, height: [3, 8], nouns: ['shade', 'dusk', 'umbra', 'nightfall', 'gnomon'], palettes: ['Mango shade', 'Coral noon', 'Hot spring', 'Verdigris', 'Copper dusk', 'Salt rose'],
  genes: { arms: [4, 7, 5], girth: [0.04, 0.065], lean: [0.1, 0.9], spread: [0.4, 1], coverDensity: [0.8, 1.2], coverLength: [0.85, 1.2], shade: [0, 1, 0.1, 'Which way its shadow falls', 'magic'], shadeLong: [0.2, 1, 0.6, 'Length of the shadow', 'magic'], sway: [0, 0, 0, 'Sway', 'shape'] }, build: (ctx, m) => trees.wrongshade(ctx, m),
})
magic('skyroot', 'Skyroots', 'air plants, stalactites and the hanged tree of old card packs', 'It grows down. A stone floats, roots reach up from it into the sky, and the crown hangs an arm\'s length above the ground. Its dew falls upwards.', {
  poster: 105, height: [4, 9], nouns: ['skyroot', 'plummet', 'anchor', 'drop', 'pendant'], palettes: ['Deep lagoon', 'Night orchid', 'Glacier vein', 'Hot spring', 'Coral noon', 'Verdigris'],
  genes: { arms: [4, 6, 5], girth: [0.028, 0.045], spread: [0.4, 1], stone: [0, 1, 0.5, 'Size of the stone', 'shape'], coverDensity: [0.8, 1.2], coverLength: [0.8, 1.2], hover: [0.05, 0.14], spin: [0, 0] }, build: (ctx, m) => trees.skyroot(ctx, m),
})
magic('chimetree', 'Chimetrees', 'bell heathers, wind chimes and singing trees', 'Its bells ring by themselves, and you can see it: each note leaves the mouth of its bell as a ring of light, wide and slow for the low ones, small and quick for the high.', {
  poster: 106, height: [2.5, 6], nouns: ['bell', 'chime', 'carillon', 'peal', 'toll'], palettes: ['Copper dusk', 'Verdigris', 'Royal rot', 'Hot spring', 'Mango shade', 'Bruised plum'],
  genes: { arms: [7, 11, 9, 'Bells', 'shape'], girth: [0.035, 0.05], spread: [0.3, 1], tipSize: [0.85, 1.25], coverDensity: [0.5, 1.3], restless: [0.1, 0.35] }, build: (ctx, m) => trees.chimes(ctx, m),
})
magic('worldpear', 'Worldpears', 'pear orchards and ships in bottles', 'Hold a pear to the light and there is a tree inside it, standing on its own small lawn under its own small sun. The tree has pears.', {
  poster: 107, height: [2.5, 5], nouns: ['pear', 'world', 'orchard', 'globe', 'keepsake'], palettes: ['Mango shade', 'Verdigris', 'Hot spring', 'Copper dusk', 'Toxic lime', 'Jade smoke'],
  genes: { arms: [4, 6, 5], girth: [0.04, 0.06], spread: [0.4, 1], tipSize: [0.9, 1.25], fruitCount: [5, 9, 7, 'Pears', 'tips'], coverDensity: [0.7, 1.2] }, build: (ctx, m) => trees.worldpear(ctx, m),
})
