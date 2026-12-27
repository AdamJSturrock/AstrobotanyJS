// Soft-matter plants for many worlds: goo, jelly, slime, honey, wax, froth, silk, liquid metal, gauze. The matter is src/parts/goo-matter.js,
// the kit src/parts/goo-body.js, the bodies src/parts/goo-reef.js, -land.js, -sky.js and -heat.js.
// late: these came after seeds were already being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
// ownMatter: they paint and drip by themselves; their matter genes only say how the light takes them and how they move.
import { defineFamily } from './registry.js'
import { softLook } from '../parts/goo-matter.js'
import { gooFountain, honeyTree, latherTree, mouldCity, mucusNet, puddingStack, silkLoom, tarBubbler, waxCathedral } from '../parts/goo-land.js'
import { frostGel, meltGlass, slushSpire, splashCrown } from '../parts/goo-heat.js'
import { cloudLoaf, dropletShoal, gasJelly, membraneKite, smokeWillow, syrupLamp } from '../parts/goo-sky.js'
import { jellyGarden, medusaTree, slimeReef, spawnCurtain, spongePump } from '../parts/goo-reef.js'

/** Nothing else grows on them: no fruit, thorns, plates or rime of the kinds any plant may draw. */
const BARE = { fruit: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0] }
const soft = (id, name, habitat, make, o) => defineFamily({ id, name, habitat, late: true, ownMatter: true, skins: { plain: 1 }, ...o, genes: { ...BARE, ...o.genes }, build: (ctx, m) => make(ctx, m, softLook(ctx)) })

// ---- Reef
soft('medusatree', 'Medusa trees', 'reef', medusaTree, {
  water: true, poster: 103, echo: 'jellyfish; nothing: a tree whose leaves swim', height: [2.5, 9], nouns: ['medusa', 'bell', 'canopy', 'parasol', 'drifter'],
  about: 'A trunk of clear jelly with one lit vessel in it, and on every bough a jellyfish instead of leaves. The bells beat one after another, their arms hang like a willow, and their young dangle in the shade on threads.',
  genes: { jelly: [0.9, 1], arms: [2, 6, 4, 'Bells', 'shape'], girth: [0.022, 0.04], spread: [0.2, 1], lean: [0, 1], dome: [0.55, 1.15, 0.8, 'Dome', 'tips'], brood: [0, 1, 0.6, 'Young', 'tips'], tipSize: [0.85, 1.15], tendrilLength: [0.8, 1.7], beat: [0.35, 0.8], tempo: [0.2, 0.4], run: [0.6, 1], signal: [0.2, 0.6], restless: [0.2, 0.7], shy: [0.4, 1], breath: [0, 0.3] },
})
soft('jellygarden', 'Jelly gardens', 'reef', jellyGarden, {
  water: true, poster: 102, echo: 'comb jellies, frog spawn, and aspic', height: [0.7, 2.6], nouns: ['garden', 'aspic', 'terrarium', 'dome', 'amberless'],
  about: 'A mound of clear jelly with a whole garden set in it: ferns, lit flowers and bead stalks that have never felt the current, and bubbles hung where they stopped. One plant has broken out through the top.',
  genes: { jelly: [0.9, 1], mounds: [1, 4, 2, 'Mounds', 'shape'], spread: [0.1, 1], garden: [0.5, 1.3, 0.9, 'Plants inside', 'cover'], beat: [0, 0], breath: [0, 0], run: [0.5, 1], signal: [0.15, 0.5], shy: [0.3, 0.9] },
})
soft('spawncurtain', 'Spawn curtains', 'reef', spawnCurtain, {
  water: true, poster: 101, echo: 'toad spawn, squid eggs and beaded curtains', height: [1.6, 5], nouns: ['curtain', 'spawn', 'veil', 'nursery', 'cradle'],
  about: 'An arch hung with hundreds of strings of clear eggs. The higher ones hold a speck of light; the lower, the older: a comma, then something curled up that turns to look at you.',
  genes: { jelly: [0.9, 1], spread: [0.1, 1], layers: [2, 4, 3, 'Layers', 'shape'], fullness: [0, 1, 0.6, 'Strings', 'shape'], run: [0.5, 1], spark: [0.1, 0.6], signal: [0.2, 0.6], restless: [0.1, 0.6], beat: [0, 0], shy: [0.3, 1] },
})
soft('slimereef', 'Slime reefs', 'reef', slimeReef, {
  water: true, poster: 104, echo: 'travertine terraces and slime sponges', height: [1.4, 6], nouns: ['cascade', 'terrace', 'spill', 'weir', 'overflow'],
  about: 'Shelf under shelf of bright slime, each brimming and pouring over its lip onto the next, and never a drop less in the highest. Small lit cups open along the edges to drink from it.',
  genes: { goo: [0.95, 1], shelves: [3, 7, 5, 'Shelves', 'shape'], spread: [0.1, 1], lean: [0, 1], pour: [0.4, 1, 0.75, 'Pouring', 'shape'], run: [0.7, 1], signal: [-0.7, -0.25], train: [1.5, 4], beat: [0, 0], breath: [0, 0.2], shy: [0.2, 0.8] },
})
soft('spongepump', 'Sponge pumps', 'reef', spongePump, {
  water: true, poster: 105, echo: 'barrel and vase sponges; smoke rings', height: [1.2, 5], nouns: ['pump', 'chimney', 'blower', 'piper', 'bellows'],
  about: 'Pitted sponge chimneys, lit in the throat, that breathe out rings of jelly. Each ring stands over the mouth on a few threads of slime, wider the higher it has got.',
  genes: { jelly: [0.9, 1], arms: [2, 7, 4, 'Chimneys', 'shape'], girth: [0, 1, 0.5, 'Girth', 'shape'], spread: [0.2, 1], rings: [2, 5, 3, 'Rings', 'tips'], ring: [0.3, 1], run: [0.4, 1], signal: [0.2, 0.6], breath: [0, 0], beat: [0, 0], restless: [0.1, 0.4], shy: [0.3, 1] },
})

// ---- Swamp and land
soft('tarbubbler', 'Tar bubblers', 'mire', tarBubbler, {
  poster: 101, echo: 'tar pits, and the ribs of what fell into them', height: [1.1, 4], nouns: ['tarpit', 'seep', 'mire', 'blister', 'sump'],
  about: 'A lake of tar with an oil sheen that blows domes over a fire deep down, bursts them into crowns, and lifts long bowed stems out of itself, blistered with light and always dripping.',
  genes: { goo: [0.95, 1], arms: [3, 8, 5, 'Stems', 'shape'], spread: [0.1, 1], bubbles: [4, 11, 7, 'Domes', 'shape'], blisters: [0.4, 1.4, 0.9, 'Blisters', 'light'], run: [0.3, 0.8], signal: [0.15, 0.4], breath: [0, 0.25], beat: [0, 0], spark: [0.1, 0.6], restless: [0, 0.2], shy: [0.1, 0.6] },
})
soft('honeytree', 'Honey trees', 'canopy', honeyTree, {
  poster: 102, echo: 'wild bee trees and resin-weeping pines', height: [2.5, 9], nouns: ['honeytree', 'hive', 'amberwood', 'nectary', 'taproot'],
  about: 'An old dark tree so full of honey that its bark has split into brimming wounds. It runs down the trunk into a pool, hangs from every bough in lamps that will not fall, and sets in combs no bee has made.',
  genes: { honey: [0.95, 1], arms: [3, 6, 4, 'Boughs', 'shape'], girth: [0.04, 0.062], spread: [0.2, 1], lean: [0, 1], wounds: [2, 5, 3, 'Wounds', 'shape'], leaves: [0.5, 1.4, 1, 'Leaves', 'cover'], combs: [0, 5, 3, 'Combs', 'tips'], tipSize: [0.8, 1.35], run: [0.4, 0.9], signal: [-0.5, -0.15], beat: [0, 0], breath: [0, 0.2], restless: [0, 0.3], shy: [0, 0.6] },
})
soft('goofountain', 'Goo fountains', 'mire', gooFountain, {
  poster: 103, echo: 'fountains; the splash of a drop in milk', height: [1.2, 4.5], nouns: ['fountain', 'jet', 'geyser', 'splash', 'leaper'],
  about: 'Goo thrown up out of the ground and over in beaded arcs that hold their shape for years. Light runs along the arcs from the top, and where each lands there stands a small crown of splash.',
  genes: { goo: [0.95, 1], arms: [4, 9, 6, 'Arcs', 'shape'], tiers2: [1, 3, 2, 'Tiers', 'shape'], girth: [0.024, 0.04], spread: [0.1, 1], run: [0.8, 1], signal: [0.3, 0.8], train: [2, 5], beat: [0, 0], breath: [0.15, 0.5], shy: [0.2, 1] },
})
soft('lathertree', 'Lather trees', 'thicket', latherTree, {
  poster: 104, echo: 'whipped cream, spittlebugs and cypress topiary', height: [1.4, 5.5], nouns: ['lather', 'peak', 'meringue', 'froth', 'whip'],
  about: 'Wiry dark limbs that whip their own sap into tall twisted peaks, each flicked over at the tip and lit there. Bubbles slip out from under them and cling to the twig.',
  genes: { froth: [0.95, 1], arms: [3, 10, 6, 'Peaks', 'shape'], spread: [0.2, 1], peak: [0.8, 1.35, 1, 'Height of the peaks', 'tips'], tipSize: [0.85, 1.25], run: [0.2, 0.7], signal: [0.15, 0.4], beat: [0, 0.2], breath: [0, 0.2], restless: [0.1, 0.4], shy: [0.3, 1] },
})
soft('mouldcity', 'Slime-mould cities', 'rot', mouldCity, {
  poster: 105, echo: 'slime moulds, which draw our railway maps', height: [0.6, 2.6], nouns: ['city', 'spire', 'quarter', 'borough', 'skyline'],
  about: 'A skyline raised overnight by one creeping cell: stepped towers with lit windows, streets of slime from each to its neighbours by the shortest way, and bridges slung across them. The light in the streets is traffic.',
  genes: { goo: [0.95, 1], towers: [6, 18, 11, 'Towers', 'shape'], spread: [0.1, 1], bridges: [0.2, 1, 0.6, 'Bridges', 'shape'], windows: [0.5, 1.3, 0.9, 'Windows', 'light'], dots: [0.6, 1], run: [0.2, 0.6], signal: [0.2, 0.7], train: [3, 7], spark: [0.1, 0.4], beat: [0, 0], breath: [0, 0.15], shy: [0, 0.6] },
})
soft('waxcathedral', 'Wax cathedrals', 'rot', waxCathedral, {
  poster: 106, echo: 'candles, and the Sagrada Familia', height: [0.8, 4], nouns: ['cathedral', 'chapel', 'candelabra', 'vigil', 'shrine'],
  about: 'Hundreds of candles melted into one another over an age, with arches thrown between them, and still burning. Warm light soaks down into the wax round every flame.',
  genes: { wax: [0.95, 1], towers: [14, 34, 22, 'Candles', 'shape'], spread: [0.1, 1], arches: [0.2, 0.9, 0.5, 'Arches', 'shape'], lights: [0.35, 1, 0.7, 'Flames', 'light'], run: [0, 0.2], spark: [0.2, 0.5], signal: [0.2, 0.5], beat: [0, 0], breath: [0, 0], restless: [0.2, 0.6], shy: [0, 0.5] },
})
soft('puddingstack', 'Pudding stacks', 'bloom', puddingStack, {
  poster: 107, echo: 'moulded jellies; jelly fungi', height: [0.7, 3], nouns: ['pudding', 'trifle', 'blancmange', 'dessert', 'trembler'],
  about: 'Tier on tier of clear fluted jelly, with cream piped between and lit fruit set deep inside, leaning further than it should. Touch it and the whole tower wobbles, and takes its time to stop.',
  genes: { jelly: [0.95, 1], tiers2: [2, 6, 4, 'Tiers', 'shape'], girth: [0, 1, 0.5, 'Girth', 'shape'], lean: [0, 1], flute: [0.2, 1, 0.6, 'Flutes', 'shape'], swirl: [0, 1, 0.4, 'Twist', 'shape'], run: [0.3, 0.8], signal: [0.15, 0.5], beat: [0, 0], breath: [0, 0.2], spark: [0.1, 0.5], shy: [0.2, 0.6] },
})
soft('mucusnet', 'Mucus nets', 'mire', mucusNet, {
  poster: 108, echo: 'spider webs, and the mucus houses of larvaceans', height: [1.2, 4.5], nouns: ['net', 'snare', 'sail', 'trawl', 'seine'],
  about: 'Hooked posts that spit slime at one another until it hangs between them in sails, oily and thin as a bubble, beaded along every hem with lit drops of whatever flew in.',
  genes: { slime: [0.95, 1], arms: [3, 6, 4, 'Posts', 'shape'], spread: [0.1, 1], sails: [2, 5, 3, 'Sails', 'shape'], beads: [0.4, 1.4, 0.9, 'Catch', 'tips'], run: [0.3, 0.9], spark: [0.2, 0.7], signal: [0.2, 0.5], beat: [0, 0], breath: [0, 0], restless: [0.1, 0.5], shy: [0.2, 1] },
})
soft('silkloom', 'Silk looms', 'thicket', silkLoom, {
  poster: 109, echo: 'tent caterpillars, looms and cooling towers', height: [1.6, 6], nouns: ['loom', 'spindle', 'bobbin', 'warp', 'distaff'],
  about: 'A tree that has grown its own loom: hoops on spokes, strung from one to the next with hundreds of silk threads drawn tight on a twist. In the widest room something sleeps in a lit cocoon, and the threads tremble when it turns over.',
  genes: { silk: [0.95, 1], hoops: [3, 6, 4, 'Hoops', 'shape'], spread: [0.1, 1], swirl: [0, 1, 0.6, 'Twist', 'shape'], threads: [0, 1, 0.6, 'Threads', 'cover'], lean: [0, 1], run: [0.3, 0.8], signal: [0.2, 0.5], throb: [0, 0.4], beat: [0, 0], breath: [0, 0], restless: [0, 0.3], shy: [0.2, 0.8] },
})

// ---- Sky. Rootless ones float: hover, and they drift a little.
const adrift = { hover: [0.4, 0.9], roam: [0.05, 0.35], beat: [0, 0], breath: [0, 0], shy: [0.2, 0.9] }
soft('gasjelly', 'Gasbag jellies', 'adrift', gasJelly, {
  poster: 110, echo: 'bladder wrack, and a bunch of balloons', height: [2, 7], nouns: ['gasbag', 'balloon', 'bunch', 'dirigible', 'floater'],
  about: 'A bunch of clear ribbed bags, each with a small stove burning in its throat to keep the gas warm, tied down to a knot of roots. When a stove goes out the others sink with it until it is lit again.',
  genes: { jelly: [0.9, 1], bags: [4, 12, 7, 'Bags', 'shape'], spread2: [0.7, 1.25, 1, 'Spread', 'shape'], tipSize: [0.85, 1.15], tendrilLength: [0.6, 1.4], ...adrift, spark: [0.3, 0.8], run: [0.3, 0.8], signal: [0.2, 0.5], restless: [0.2, 0.7] },
})
soft('syruplamp', 'Syrup lamps', 'adrift', syrupLamp, {
  poster: 111, echo: 'glow-worm caves and chandeliers', height: [1.6, 6], nouns: ['chandelier', 'syrup', 'lamp', 'lustre', 'sconce'],
  about: 'A pad of set syrup, adrift, that weeps slowly from its underside: dozens of threads, a lit drop on the end of each, stretching for a quarter of a minute before they let go. Nobody has seen it get smaller.',
  genes: { honey: [0.95, 1], arms: [5, 9, 7, 'Lobes', 'shape'], spread: [0.1, 1], drops: [0.7, 1.6, 1.1, 'Drops', 'tips'], tipSize: [0.85, 1.25], ...adrift, run: [0.6, 1], signal: [0.2, 0.5], restless: [0, 0.2] },
})
soft('cloudloaf', 'Cloud loaves', 'adrift', cloudLoaf, {
  poster: 112, echo: 'cumulus clouds and rain chains', height: [1.6, 6], nouns: ['cloud', 'loaf', 'thunderhead', 'cumulus', 'raincloud'],
  about: 'A heap of froth as big as a house, flat underneath, that lives on its own weather. Lightning crawls in its belly, and its rain hangs from it on threads, every drop where it stopped.',
  genes: { froth: [0.95, 1], heaps: [6, 13, 9, 'Heaps', 'shape'], spread: [0.1, 1], tower: [0.6, 1.6, 1.1, 'Height of the heap', 'shape'], rain: [0.4, 1.4, 0.9, 'Rain', 'tips'], ...adrift, spark: [0.5, 1], run: [0, 0.3], signal: [0.2, 0.5], restless: [0.1, 0.4] },
})
soft('membranekite', 'Membrane kites', 'adrift', membraneKite, {
  poster: 113, echo: 'box kites, soap films and flying squirrels', height: [1.8, 6.5], nouns: ['kite', 'windsail', 'glider', 'foil', 'spinnaker'],
  about: 'Light spars with film stretched over them in cells, coloured like oil on water. It has cut its own string: it flies on the draught it makes by warming the air under itself, and its tail does the steering.',
  genes: { slime: [0.8, 1], arms: [3, 6, 4, 'Sides', 'shape'], cells: [1, 3, 2, 'Cells', 'shape'], spread: [0.1, 1], star: [0.5, 1, 0.75, 'Roundness', 'shape'], swirl: [-1, 1, 0.3, 'Twist', 'shape'], pitch: [0, 1.4, 0.7, 'Tilt', 'shape'], tails: [2, 5, 3, 'Tails', 'tips'], ...adrift, run: [0.4, 0.9], ring: [0.2, 0.7], signal: [0.2, 0.6], restless: [0.3, 0.8] },
})
soft('dropletshoal', 'Droplet shoals', 'adrift', dropletShoal, {
  poster: 114, echo: 'nothing: mercury with a mind to be one drop', height: [1.2, 5], nouns: ['shoal', 'quorum', 'droplets', 'swarm', 'parliament'],
  about: 'No stem, no root: dozens of drops of liquid metal round one great one, keeping a shape between them on threads of light. Two of them are always about to become one, and always think better of it.',
  genes: { mercury: [0.95, 1], drops: [36, 90, 60, 'Drops', 'shape'], tipSize: [0.8, 1.35], threads: [0, 1, 0.6, 'Threads of light', 'light'], ...adrift, dots: [0.4, 1], spark: [0.2, 0.7], signal: [0.3, 0.8], restless: [0.7, 1.4], spin: [0, 0.12] },
})
soft('smokewillow', 'Smoke willows', 'sky', smokeWillow, {
  poster: 115, echo: 'weeping willows; the smoke of a snuffed candle', height: [2, 8], nouns: ['smoke', 'wraith', 'willow', 'fume', 'haze'],
  about: 'A willow made of smoke. It rises off one lit thread, bends where its own air ends and comes down in curtains you could walk through, with sparks that never burn out carried in the folds.',
  genes: { gauze: [0.95, 1], arms: [6, 13, 9, 'Boughs', 'shape'], spread: [0.1, 1], swirl: [0, 1, 0.5, 'Twist', 'shape'], veils: [0.6, 1.4, 1, 'Curtains', 'cover'], sparks: [0.4, 1.6, 1, 'Sparks', 'light'], spark: [0.3, 0.8], run: [0.2, 0.7], signal: [0.2, 0.5], beat: [0, 0], breath: [0, 0], restless: [0.4, 1], shy: [0.3, 1] },
})

// ---- Cold and hot
soft('slushspire', 'Slush spires', 'meadow', slushSpire, {
  poster: 116, echo: 'penitentes, and a drink left out in the snow', height: [0.8, 3.2], nouns: ['slush', 'sorbet', 'thaw', 'cornice', 'granita'],
  about: 'Cones of coarse slush that lean and curl at the tip, soaked from the top in bright syrup. It is freezing and thawing at once, each on its own side, and never comes out even.',
  genes: { goo: [0.9, 1], froth: [0.7, 0.9], arms: [2, 7, 4, 'Cones', 'shape'], spread: [0.1, 1], curl: [0, 1.4], shards: [0.3, 1.4, 0.8, 'Ice', 'cover'], run: [0.3, 0.8], signal: [-0.4, -0.12], beat: [0, 0], breath: [0, 0], restless: [0, 0.2], shy: [0, 0.5] },
})
soft('frostgel', 'Frost gels', 'meadow', frostGel, {
  poster: 117, echo: 'glasswort and snow crystals', height: [0.6, 2.4], nouns: ['frostgel', 'pillow', 'icelamp', 'pane', 'quickfreeze'],
  about: 'Pillows of clear gel, stacked, with frost flowers opened inside them. The colder it gets the further they open, and it is the freezing that shines: on the longest night they are lamps.',
  genes: { jelly: [0.95, 1], arms: [3, 9, 6, 'Stacks', 'shape'], beads: [1, 4, 3, 'Pillows in a stack', 'shape'], spread: [0.1, 1], rime: [0.3, 1, 0.7, 'Rime', 'cover'], run: [0.3, 0.7], spark: [0.2, 0.7], throb: [0, 0.4], signal: [0.15, 0.4], beat: [0, 0], breath: [0, 0], shy: [0.1, 0.6] },
})
soft('meltglass', 'Melting glass', 'dryland', meltGlass, {
  poster: 118, echo: 'blown glass, and pitcher plants', height: [1.2, 4.5], nouns: ['glasswork', 'gather', 'crucible', 'vessel', 'kiln'],
  about: 'Glass that never finished being blown. The canes come up red out of a molten pool, sag under their own weight and swell at the end into bottles, globes and trumpets, white hot in the neck, cooled clear at the lip.',
  genes: { goo: [0.5, 0.6], arms: [3, 8, 5, 'Vessels', 'shape'], spread: [0.1, 1], sag: [0.1, 1.1, 0.7, 'Sag', 'shape'], tipSize: [0.8, 1.3], run: [0.3, 0.7], signal: [0.15, 0.4], beat: [0, 0], breath: [0, 0.2], restless: [0, 0.3], shy: [0, 0.5] },
})
soft('splashcrown', 'Splash crowns', 'bloom', splashCrown, {
  poster: 119, echo: 'the crown a drop makes in milk; lilies', height: [0.9, 3.6], nouns: ['splash', 'crown', 'coronet', 'quickbloom', 'leap'],
  about: 'A flower that is a splash: liquid metal caught as it leaps, crown over crown, a bead on every point and a lit pool in every cup. It falls and leaps again faster than you can see, so it always looks still.',
  genes: { mercury: [0.95, 1], tiers2: [1, 4, 2, 'Crowns', 'shape'], points: [7, 16, 11, 'Points', 'shape'], spread: [0.1, 1], lean: [0, 1], ring: [0.3, 0.9], run: [0.3, 0.7], signal: [0.3, 0.7], beat: [0, 0], breath: [0, 0], restless: [0, 0.3], shy: [0.2, 1] },
})
