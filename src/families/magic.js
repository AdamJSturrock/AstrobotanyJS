// Folklore and fantasy plants: 25 families of our own, each with one rule of magic you can see at work. Some answer to very old tales
// (the root that screams, the tree that is a door, the bird that burns and comes back); the looks and the rest of the rules are new here.
// The rule is shown by the shape itself, so a plain mesh or a GLB still has it, and src/three/magic.js makes it happen.
// Every one carries the dial `spell`, 0..1: where it is in its own magic. The plant has the same vertices at every value of it.
// late: bare seeds and worlds never land on these (see registry.js).
import { defineFamily } from './registry.js'
import * as trees from '../parts/magic-trees.js'
import * as herbs from '../parts/magic-herbs.js'
import * as odd from '../parts/magic-odd.js'

const still = { beat: [0, 0], throb: [0, 0], roll: [0, 0], roam: [0, 0], breath: [0, 0], fruit: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0] }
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
  poster: 102, height: [1.6, 4], nouns: ['wand', 'dowser', 'pointer', 'rod', 'needle'], palettes: ['Cobalt fire', 'Copper dusk', 'Verdigris', 'Ink and milk', 'Night orchid', 'Hot spring'], releases: [{ kind: 'arcs', amount: 0.6 }],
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
  skins: { plain: 1 }, poster: 107, height: [2.5, 5], nouns: ['pear', 'world', 'orchard', 'globe', 'keepsake'], palettes: ['Mango shade', 'Verdigris', 'Hot spring', 'Copper dusk', 'Toxic lime', 'Jade smoke'],
  genes: { arms: [4, 6, 5], girth: [0.04, 0.06], spread: [0.4, 1], tipSize: [0.9, 1.25], fruitCount: [5, 9, 7, 'Pears', 'tips'], coverDensity: [0.7, 1.2] }, build: (ctx, m) => trees.worldpear(ctx, m),
})

magic('mandrake', 'Mandrakes', 'the mandrake of the old herbals, and forked ginseng', 'A rosette of leaves, until you pull. Then the whole root comes up out of its bed on legs of its own, with a lamp where a heart would be. Leave it be and it digs itself back in.', {
  poster: 101, height: [0.5, 1.4], nouns: ['mandrake', 'screamer', 'homunculus', 'rootling', 'sleeper'], palettes: ['Verdigris', 'Copper dusk', 'Kelp forge', 'Royal rot', 'Jade smoke', 'Bruised plum'],
  genes: { spell: [0.9, 1, 1, 'Asleep to awake', 'magic', 0, 1], arms: [2, 3, 2, 'Legs', 'shape'], girth: [0.085, 0.115], coverDensity: [0.6, 1.4], coverLength: [0.85, 1.2], shy: [0.4, 1.2], sink: [0.3, 0.6] }, build: (ctx, m) => herbs.mandrake(ctx, m),
})
magic('wishlantern', 'Wishlanterns', 'Chinese lanterns, moonflowers and evening primrose', 'Dark paper lanterns, lit only at the seams. They open when nobody is looking. Turn your back, and each lets one small star go.', {
  skins: { plain: 1 }, poster: 102, height: [0.8, 2.2], nouns: ['lantern', 'wish', 'vigil', 'secret', 'lamplet'], palettes: ['Night orchid', 'Cobalt fire', 'Void bloom', 'Copper dusk', 'Ultraviolet', 'Bruised plum'],
  genes: { spell: [0.55, 1, 0.75, 'Shut to open', 'magic', 0, 1], arms: [3, 5, 4, 'Lanterns', 'shape'], girth: [0.04, 0.065], tipSize: [0.9, 1.25], coverDensity: [0.6, 1.2], coverLength: [0.8, 1.2] }, build: (ctx, m) => herbs.lanterns(ctx, m),
})
magic('moonwell', 'Moonwell lilies', 'giant water lilies and wishing wells', 'A lily that holds a pool, and the pool holds a sky that is not yours: its own moon, its own stars, night at any hour.', {
  skins: { plain: 1 }, poster: 103, height: [0.5, 1.4], nouns: ['moonwell', 'mirror pool', 'font', 'basin', 'tarn'], palettes: ['Night orchid', 'Glacier vein', 'Pearl moth', 'Bruised plum', 'Sea glass', 'Salt rose'],
  genes: { arms: [2, 3, 3, 'Rows of petals', 'shape'], spread: [0, 1], tipSize: [0.85, 1.15] }, build: (ctx, m) => herbs.moonwell(ctx, m),
})
magic('clockthorn', 'Clockthorns', 'flower clocks, sundials and the winter-flowering thorn', 'Twelve canes, each one hour further on in the life of the same flower: bud, bloom, seed, dust and bud again. Walk round it and you walk through its year.', {
  poster: 104, height: [1, 2.6], nouns: ['clock', 'hour', 'dial', 'season', 'midnight'], palettes: ['Blood moon', 'Mango shade', 'Bruised plum', 'Copper dusk', 'Coral noon', 'Cobalt fire'],
  genes: { arms: [12, 12, 12, 'Hours', 'shape'], girth: [0.035, 0.05], spread: [0.2, 1], tipSize: [0.85, 1.15], coverDensity: [0.6, 1.4], hour: [0, 1, 0, 'The hour', 'magic'] }, build: (ctx, m) => herbs.clock(ctx, m),
})
magic('changeling', 'Changelings', 'mistletoe, grafted trees and children swapped in the cradle', 'It has no looks of its own, only blank white leaves. Whatever grows near it, it puts on: a bough of this one, a bough of that one, in the right colours.', {
  poster: 105, height: [0.9, 2.4], nouns: ['changeling', 'mimic', 'double', 'borrower', 'mask'], palettes: ['Pearl moth', 'Ink and milk', 'Dust lily'],
  genes: { arms: [7, 11, 8], girth: [0.025, 0.04], spread: [0.4, 1], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.2], wear0: [0, 5, 1, 'First leaf it wears', 'magic'], wear1: [0, 5, 3, 'Second leaf it wears', 'magic'], wear2: [0, 5, 4, 'Third leaf it wears', 'magic'] }, build: (ctx, m) => herbs.changeling(ctx, m),
})
magic('phoenixfern', 'Phoenix ferns', 'fire-following ferns, bracken and the firebird', 'It burns from the tips inwards, every frond, down to a mound of ash with a coal in it. Then new curls come up out of the coal.', {
  poster: 106, height: [0.7, 1.8], nouns: ['phoenix', 'pyre', 'ember fern', 'firebird', 'cinder'], palettes: ['Blood moon', 'Ember reef', 'Mango shade', 'Sulphur vent', 'Cobalt fire'], releases: [{ kind: 'embers', amount: 0.7 }],
  genes: { spell: [0.3, 0.55, 0.42, 'Whole to ash', 'magic', 0, 1], arms: [11, 16, 13, 'Fronds', 'shape'], droop: [-1, 1], restless: [0.1, 0.4] }, build: (ctx, m) => herbs.phoenix(ctx, m),
})
magic('leafbook', 'Leafbooks', 'paper mulberry, birch-bark letters and herbals', 'A shrub of open books. Nobody has read a page: the letters let go and drift up as soon as you lean in.', {
  skins: { plain: 1 }, poster: 107, height: [1, 2.4], nouns: ['book', 'grimoire', 'folio', 'psalter', 'codex'], palettes: ['Blood moon', 'Copper dusk', 'Royal rot', 'Verdigris', 'Cobalt fire', 'Bruised plum'],
  genes: { spell: [0.75, 1, 0.9, 'Shut to open', 'magic', 0, 1], arms: [5, 8, 6, 'Books', 'shape'], girth: [0.035, 0.05], spread: [0.4, 1], tipSize: [0.9, 1.2], coverDensity: [0.5, 1.3] }, build: (ctx, m) => herbs.books(ctx, m),
})
magic('runecap', 'Runecaps', 'fairy rings and ink caps', 'A ring of toadstools with a letter on every cap. They light one after another, each time one is touched. When the ring closes, the ground inside it opens.', {
  skins: { plain: 1 }, poster: 108, height: [0.45, 1.2], nouns: ['ring', 'rune', 'circle', 'warden', 'sigil'], palettes: ['Royal rot', 'Night orchid', 'Blood moon', 'Deep lagoon', 'Verdigris', 'Toxic lime'],
  genes: { spell: [0.85, 1, 1, 'How many are lit', 'magic', 0, 1], arms: [9, 13, 11, 'Caps', 'shape'], spread: [0, 1], tipSize: [0.85, 1.2], coverDensity: [0.6, 1.4] }, build: (ctx, m) => herbs.runes(ctx, m),
})
magic('mirrorbloom', 'Mirrorblooms', 'sunflowers, honesty and scrying glasses', 'It turns to face you, and shows you yourself standing under another sky. Its petals are splinters of the same glass.', {
  skins: { plain: 1 }, poster: 109, height: [1, 2.4], nouns: ['mirror', 'looking glass', 'double', 'echo', 'silver'], palettes: ['Ink and milk', 'Glacier vein', 'Pearl moth', 'Cobalt fire', 'Sea glass'],
  genes: { tipSize: [0.9, 1.2], girth: [0.014, 0.022], coverDensity: [0.6, 1.4], coverLength: [0.8, 1.2] }, build: (ctx, m) => herbs.mirror(ctx, m),
})

magic('stairvine', 'Stairvines', 'the beanstalk, spiral staircases and strangler figs', 'Two vines wind round nothing at all and put out a step at every turn. It unfolds the next one as you climb, and there is no top.', {
  skins: { plain: 1 }, poster: 101, height: [3.5, 9], nouns: ['stair', 'spiral', 'ladder', 'ascent', 'step'], palettes: ['Verdigris', 'Toxic lime', 'Deep lagoon', 'Copper dusk', 'Royal rot', 'Hot spring'],
  genes: { spell: [0.85, 1, 1, 'How many steps are open', 'magic', 0, 1], arms: [14, 22, 18, 'Steps', 'shape'], girth: [0.04, 0.06], spread: [0.2, 1], swirl: [0, 1, 0.5, 'Turns', 'shape'], coverLength: [0.9, 1.15], coverDensity: [0.5, 1.4] }, build: (ctx, m) => odd.stairs(ctx, m),
})
magic('starbriar', 'Starbriars', 'dog roses, brambles and star maps', 'Its thorns catch falling stars, and it hangs them up again over itself, joined by threads of light into figures no sky has.', {
  poster: 103, height: [1, 3], nouns: ['briar', 'constellation', 'zodiac', 'bramble', 'asterism'], palettes: ['Night orchid', 'Bruised plum', 'Verdigris', 'Copper dusk', 'Void bloom', 'Royal rot'],
  genes: { spell: [0.9, 1, 1, 'Caught to hung', 'magic', 0, 1], arms: [6, 10, 8, 'Canes', 'shape'], girth: [0.024, 0.036], spread: [0.2, 1], tipCount: [0.7, 1, 0.9], coverDensity: [0.6, 1.3], spark: [0.3, 0.7] }, build: (ctx, m) => odd.briar(ctx, m),
})
magic('knotwort', 'Knotworts', 'lovers\' knots, strangler vines and the knot nobody could untie', 'One stem as thick as an arm that has tied itself and keeps pulling. Loosen it and it starts again.', {
  poster: 205, height: [1, 2.8], nouns: ['knot', 'hitch', 'riddle', 'tangle', 'bind'], palettes: ['Copper dusk', 'Verdigris', 'Blood moon', 'Kelp forge', 'Deep lagoon', 'Bruised plum'],
  genes: { spell: [0.6, 1, 0.85, 'Loose to tight', 'magic', 0, 1], arms: [1, 1, 1, 'Stems', 'shape'], girth: [0.045, 0.06], tipSize: [0.85, 1.25], coverDensity: [0.4, 1.3] }, build: (ctx, m) => odd.knot(ctx, m),
})
magic('puppetvine', 'Puppetvines', 'marionettes, bat flowers and dancing maidens', 'It strings up a flower that died and makes it dance. If you move, it copies you.', {
  poster: 101, height: [1.2, 2.8], nouns: ['puppet', 'dancer', 'marionette', 'waltz', 'string'], palettes: ['Bruised plum', 'Blood moon', 'Royal rot', 'Copper dusk', 'Night orchid', 'Salt rose'],
  genes: { spell: [0, 1, 0.3, 'The dance', 'magic', 0, 1], girth: [0.03, 0.042], tipSize: [0.9, 1.15], coverDensity: [0.5, 1.4] }, build: (ctx, m) => odd.puppet(ctx, m),
})
magic('weatherjar', 'Weatherjars', 'bell jars, pitcher plants and storm glasses', 'Every jar keeps one kind of weather: a thunderstorm, a snowfall, a noon, a whirlwind, a shower. The sky outside is never any of them.', {
  skins: { plain: 1 }, poster: 101, height: [0.8, 2], nouns: ['weather', 'barometer', 'squall', 'forecast', 'almanac'], palettes: ['Verdigris', 'Deep lagoon', 'Copper dusk', 'Jade smoke', 'Royal rot', 'Hot spring'],
  genes: { arms: [4, 5, 5, 'Jars', 'shape'], spread: [0, 1], tipSize: [0.9, 1.1] }, build: (ctx, m) => odd.weather(ctx, m),
})
magic('potiongourd', 'Potion gourds', 'bottle gourds, calabashes and alchemists\' shelves', 'A vine that brews. Every clear gourd swirls with a different draught, two colours that never finish mixing. One of them is soup.', {
  skins: { plain: 1 }, poster: 106, height: [1.2, 2.8], nouns: ['potion', 'flask', 'draught', 'elixir', 'philtre'], palettes: ['Kelp forge', 'Copper dusk', 'Verdigris', 'Royal rot', 'Toxic lime', 'Deep lagoon'],
  genes: { spell: [0, 1, 0.5, 'The swirl', 'magic', 0, 1], arms: [5, 7, 6, 'Gourds', 'shape'], girth: [0.022, 0.034], tipSize: [0.9, 1.2], coverDensity: [0.7, 1.4], coverLength: [0.8, 1.2] }, build: (ctx, m) => odd.potions(ctx, m),
})
magic('firepepper', 'Firepeppers', 'chillies, dragons and sword swallowers', 'Ripe ones breathe fire. Pick it by the stalk, point it away from you, and it will light a lamp, a stove or a siege.', {
  poster: 103, height: [0.6, 1.4], nouns: ['pepper', 'dragon', 'chilli', 'scorcher', 'spitfire'], palettes: ['Mango shade', 'Toxic lime', 'Verdigris', 'Blood moon', 'Kelp forge'], releases: [{ kind: 'embers', amount: 0.6 }],
  genes: { spell: [0.5, 1, 0.75, 'How hard it breathes', 'magic', 0, 1], arms: [4, 6, 5], girth: [0.022, 0.032], fruitCount: [5, 8, 6, 'Peppers', 'tips'], tipSize: [0.85, 1.2], coverDensity: [0.7, 1.3], coverLength: [0.8, 1.2] }, build: (ctx, m) => odd.peppers(ctx, m),
})
magic('featherbeet', 'Featherbeets', 'beetroot, tethered balloons and the enormous turnip', 'Lighter than air. It hangs over its own hole by a dozen rootlets, soil still falling upwards round it. Cut those, and supper leaves.', {
  poster: 103, height: [0.45, 1.1], nouns: ['beet', 'balloon', 'featherweight', 'floater', 'kite'], palettes: ['Verdigris', 'Toxic lime', 'Bruised plum', 'Jade smoke', 'Mango shade', 'Royal rot'],
  genes: { spell: [0.75, 1, 1, 'Buried to floating', 'magic', 0, 1], arms: [7, 11, 9, 'Leaves', 'shape'], tipSize: [0.9, 1.2], coverLength: [0.85, 1.2], hover: [0, 0] }, build: (ctx, m) => odd.beet(ctx, m),
})
magic('phasecabbage', 'Phase cabbages', 'savoy cabbages and moon gardens', 'There is a small moon where the heart should be. It waxes and wanes in there on its own calendar. Cut it at the full for sweetness, at the dark for soup.', {
  poster: 109, height: [0.4, 1], nouns: ['cabbage', 'moon', 'almanac', 'crescent', 'tide'], palettes: ['Verdigris', 'Jade smoke', 'Sea glass', 'Bruised plum', 'Toxic lime', 'Deep lagoon'],
  genes: { spell: [0.28, 0.4, 0.34, 'New moon to new moon', 'magic', 0, 1], spread: [0.2, 1], tipSize: [0.9, 1.15] }, build: (ctx, m) => odd.cabbage(ctx, m),
})
