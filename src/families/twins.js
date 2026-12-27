// Twins: alien answers to the Earth plants our other families were thin on. Each keeps what a gardener would know its cousin by (its habit,
// its leaf, its fruit), then does one thing nothing on Earth does. src/twins/ sends the names of Earth plants here and to every other family.
// late: these came after seeds were already being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
import { defineFamily } from './registry.js'
import { buildBrew, buildCane, buildCork, buildPane } from '../parts/twins-leafy.js'
import { buildButter, buildPads, buildPearls } from '../parts/twins-dry.js'
import { buildInk, buildPores, buildVault } from '../parts/twins-fungi.js'
import { buildBuoy, buildGulp, buildPlatter, buildRaft, buildSeam, buildWhirl } from '../parts/twins-water.js'

import { buildForge, buildGap, buildLarch, buildYew } from '../parts/twins-wood.js'

const calm = { breath: [0, 0.25], beat: [0, 0], throb: [0, 0] }
const twin = f => defineFamily({ late: true, skins: { plain: 5, mottled: 1 }, ...f, genes: { ...calm, ...f.genes } })

twin({
  id: 'twinpane', poster: 104, name: 'Paneleaves', habitat: 'canopy', echo: 'Swiss cheese plants and other holed climbers',
  about: 'A holed climber with no tree to climb: its ropes of root come down and take hold, so it is its own trellis. Every hole in its leaves is glazed with a skin as thin as a soap film, and the light that falls through is coloured.',
  height: [1.2, 3.6], nouns: ['pane', 'window', 'casement', 'glazier', 'monstera', 'lattice'],
  genes: { arms: [8, 14], coverDensity: [0.8, 1.2], coverLength: [0.85, 1.25], droop: [-0.1, 0.6], curl: [0.2, 1], tipSize: [0.7, 1.3], run: [0.3, 0.8], signal: [0.1, 0.4], shy: [0, 0.6], restless: [0, 0.3] },
  build: buildPane,
})
twin({
  id: 'twinbrew', poster: 102, name: 'Brewberries', habitat: 'thicket', echo: 'coffee, tea and cacao',
  about: 'Glossy leaves in pairs and fruit where no fruit should sit: berries packed along the boughs, or ribbed pods straight out of the bark. When they ripen their skins turn to glass and you can see the beans inside, awake and shining.',
  height: [1.4, 4.5], nouns: ['brew', 'bean', 'pod', 'berry', 'cherry', 'cup'],
  genes: { brew: [0, 2, 0, 'Coffee, tea or cacao', 'shape', 0, 2], arms: [5, 9], spread: [0.3, 0.9], droop: [0, 0.6], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.25], tipSize: [0.8, 1.3], spark: [0.2, 0.8], run: [0.2, 0.7], shy: [0, 0.5] },
  build: buildBrew,
})
twin({
  id: 'twincane', poster: 103, name: 'Syrupcanes', habitat: 'mire', echo: 'sugar cane',
  about: 'A clump of jointed canes under arching blades. Every second length is a clear barrel, and the syrup in each stands at its own height, glowing, with bubbles climbing in it.',
  height: [2, 5], nouns: ['cane', 'syrup', 'still', 'barrel', 'treacle', 'reed'],
  genes: { arms: [5, 11], girth: [0.04, 0.062], spread: [0.2, 0.9], droop: [0, 0.8], coverDensity: [0.8, 1.2], coverLength: [0.8, 1.2], tipSize: [0.8, 1.3], run: [0.4, 0.9], signal: [0.15, 0.5], shy: [0, 0.4] },
  build: buildCane,
})
twin({
  id: 'twincork', poster: 105, name: 'Corkwells', habitat: 'mire', echo: 'corkscrew plants (Genlisea)',
  about: 'On Earth a corkscrew plant hides its spiral traps underground. This one stands on them: each leg parts in two and winds down like a drill, with a lit slit running round it, and whatever follows the light in walks upwards for ever.',
  height: [0.5, 1.8], nouns: ['cork', 'well', 'auger', 'drill', 'helter', 'screw'],
  genes: { arms: [3, 6], girth: [0.045, 0.07], spread: [0.2, 1], swirl: [0, 1, 0.5, 'Turns', 'shape'], coil3: [0.8, 1.5, 1.1, 'Width of the coils', 'shape'], coverDensity: [0.8, 1.2], coverLength: [0.8, 1.2], tipSize: [0.6, 1.4], run: [0.5, 1], signal: [0.3, 0.8], train: [2, 5], shy: [0, 0.6] },
  build: buildCork,
})

twin({
  id: 'twinraft', poster: 101, name: 'Coinrafts', habitat: 'mire', water: true, echo: 'duckweed, water lettuce and floating ferns',
  about: 'A raft of ruffled rosettes tied together by runners, with beards of lit root hanging to the mud. Each one holds a bead of water up out of the pond, and keeps a light in it.',
  height: [0.3, 1.1], nouns: ['raft', 'coin', 'lettuce', 'float', 'duckweed', 'purse'],
  genes: { arms: [4, 8], coverLength: [0.8, 1.15], tipSize: [0.8, 1.3], ring: [0.2, 0.7], run: [0.2, 0.7], signal: [0.1, 0.4], shy: [0, 0.6], restless: [0, 0.3] },
  build: buildRaft,
})
twin({
  id: 'twinplatter', poster: 103, name: 'Thornplatters', habitat: 'mire', water: true, echo: 'giant water platters (Victoria)',
  about: 'Pads wide enough to stand on, thorned below and turned up at the rim. They do not lie on the water: they climb out of it in a stair, each step spilling into the next, with the ribs underneath lit like a cathedral floor seen from the crypt.',
  height: [1.2, 3.6], nouns: ['platter', 'stair', 'dish', 'thorn', 'salver', 'step'],
  genes: { arms: [4, 7], spread: [0, 1], coverLength: [0.8, 1.15], tipSize: [0.8, 1.3], run: [0.3, 0.8], signal: [0.1, 0.4], ring: [0.1, 0.5], shy: [0, 0.3] },
  build: buildPlatter,
})
twin({
  id: 'twinbuoy', poster: 102, name: 'Buoyblooms', habitat: 'mire', water: true, echo: 'water hyacinth',
  about: 'Glossy round leaves on stalks swollen into floats. The floats are clear, with a lamp in each, and lift so well that the whole raft rides clear of its own pond and only its roots get wet.',
  height: [0.5, 1.5], nouns: ['buoy', 'hyacinth', 'float', 'lamp', 'cork', 'raft'],
  genes: { arms: [2, 5], spread: [0.2, 0.9], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.2], tipSize: [0.8, 1.25], run: [0.2, 0.7], signal: [0.1, 0.4], shy: [0, 0.6] },
  build: buildBuoy,
})
twin({
  id: 'twinwhirl', poster: 104, name: 'Whirlweeds', habitat: 'reef', water: true, echo: 'pondweeds, hornwort and water milfoil',
  about: 'Tall brushes of forked green wire, whorl above whorl, crowded into a lit bud at the top. The air it makes stays with it: a bubble sits in the fork of its leaves like a jewel in a claw.',
  height: [0.6, 2.4], nouns: ['whirl', 'weed', 'cog', 'brush', 'plume', 'milfoil'],
  genes: { arms: [3, 6], spread: [0.2, 1], coverDensity: [0.8, 1.3], coverLength: [0.8, 1.2], tipSize: [0.8, 1.4], run: [0.3, 0.9], signal: [0.2, 0.6], restless: [0.1, 0.5], shy: [0.2, 1] },
  build: buildWhirl,
})
twin({
  id: 'twingulp', poster: 105, name: 'Gulpfloats', habitat: 'mire', water: true, echo: 'bladderwort',
  about: 'Feathered arms lie out on the water, hung with bladders that suck in whatever brushes their whiskers. The bags are clear, and what they swallow does not go out: it curls up and shines.',
  height: [0.5, 1.7], nouns: ['gulp', 'bladder', 'float', 'trap', 'larder', 'net'],
  genes: { arms: [4, 7], spread: [0.2, 1], coverDensity: [0.8, 1.2], coverLength: [0.8, 1.2], tipSize: [0.85, 1.35], tipCount: [0.5, 1], spark: [0.2, 0.8], run: [0.2, 0.7], shy: [0.4, 1.4], shut: [0.2, 0.8], snap: [0.8, 1] },
  build: buildGulp,
})
twin({
  id: 'twinseam', poster: 103, name: 'Seamgrass', habitat: 'reef', water: true, echo: 'seagrasses and eelgrass',
  about: 'A meadow that walks along the sea bed on creeping stems. A lit seam runs up the middle of every blade, and when a blade is ripe the seam comes undone near the tip and threads of shining pollen stream away on the current.',
  height: [0.5, 1.9], nouns: ['seam', 'eelgrass', 'ribbon', 'meadow', 'selvedge', 'stream'],
  genes: { arms: [4, 8], spread: [0.2, 1], coverDensity: [0.8, 1.4], coverLength: [0.8, 1.3], tipSize: [0.8, 1.3], wave: [0.3, 0.9], run: [0.5, 1], signal: [0.2, 0.7], train: [1, 3], shy: [0.2, 1] },
  build: buildSeam,
})
twin({
  id: 'twinpores', poster: 102, name: 'Pillowpores', habitat: 'rot', echo: 'boletes and porcini',
  about: 'A bun on a fat netted belly, baked and cracked, with light in the cracks. Look up from underneath: the pores are rooms, hundreds of them, and most have a lamp on.',
  height: [0.25, 1.1], nouns: ['pillow', 'bun', 'loaf', 'lodge', 'porcini', 'tenement'],
  genes: { arms: [2, 5], girth: [0.1, 0.15], spread: [0.2, 1], tipSize: [0.85, 1.2], spark: [0.3, 0.9], run: [0, 0.5], shy: [0, 0.4], restless: [0, 0.2] },
  build: buildPores,
})
twin({
  id: 'twinvault', poster: 103, name: 'Vaultruffles', habitat: 'rot', echo: 'truffles',
  about: 'A black, warty boulder that has had enough of being underground. It hauls itself up on its roots and opens like a geode: marbled flesh, cords of light, and a hoard of gems in the hollow.',
  height: [0.2, 0.9], nouns: ['vault', 'truffle', 'hoard', 'geode', 'purse', 'strongbox'],
  genes: { arms: [1, 4], gape: [0.75, 1.15, 1, 'How far it opens', 'shape'], tipSize: [0.8, 1.4], spark: [0.3, 1], run: [0, 0.5], shy: [0.2, 0.8], restless: [0, 0.1] },
  build: buildVault,
})
twin({
  id: 'twinink', poster: 104, name: 'Weepcaps', habitat: 'rot', echo: 'shaggy ink caps',
  about: 'Tall shaggy bells that turn to ink from the rim up. The ink runs down in threads and gathers in a black pool at their feet, and the pool, whatever the weather, has stars in it.',
  height: [0.3, 1.3], nouns: ['ink', 'bell', 'quill', 'lawyer', 'midnight', 'weeper'],
  genes: { breath: [0, 0], arms: [3, 6], girth: [0.04, 0.06], spread: [0.2, 1], coverDensity: [0.8, 1.3], tipSize: [0.85, 1.25], spark: [0.4, 1], run: [0.2, 0.6], signal: [-0.5, -0.1], shy: [0.1, 0.8] },
  build: buildInk,
})
twin({
  id: 'twinpads', poster: 101, name: 'Palmpads', habitat: 'dryland', echo: 'prickly pears and paddle cacti',
  about: 'Paddle upon paddle, spined at every crossing. The skins are clear enough to see into, and in every pad stands a small tree of light, forked out to the edge, that keeps some of the day for the night.',
  height: [0.5, 2.4], nouns: ['pad', 'paddle', 'lantern', 'opuntia', 'chapel', 'palm'],
  genes: { arms: [5, 10], spread: [0, 1], tipSize: [0.8, 1.3], bristle: [0.2, 0.7], spark: [0.2, 0.7], run: [0.2, 0.6], shy: [0, 0.4], restless: [0, 0.1] },
  build: buildPads,
})
twin({
  id: 'twinpearls', poster: 102, name: 'Stringlights', habitat: 'dryland', echo: 'string of pearls and other trailing succulents',
  about: 'A bare crook that lets down curtains of pearls. On Earth each pea has a dull green window in its side. Here somebody is at home behind every one.',
  height: [0.6, 2], nouns: ['pearl', 'string', 'curtain', 'rosary', 'lamp', 'crook'],
  genes: { arms: [3, 8], spread: [0.2, 1], coverDensity: [0.8, 1.3], coverLength: [0.8, 1.25], tipSize: [0.8, 1.25], dots: [0.3, 0.9], run: [0.3, 0.8], signal: [0.15, 0.5], shy: [0, 0.6] },
  build: buildPearls,
})
twin({
  id: 'twinbutter', poster: 103, name: 'Buttermires', habitat: 'mire', echo: 'butterwort',
  about: 'Leaves like warm butter, rolled at the edge round a pool, and out of the pool a forest of hairs, each lifting one drop with a spark in it. The flowers stand well out of reach: it does not want to eat its postman.',
  height: [0.2, 0.8], nouns: ['butter', 'mire', 'dew', 'grease', 'spur', 'larder'],
  genes: { arms: [2, 7], coverDensity: [0.75, 1.25], coverLength: [0.85, 1.15], tipSize: [0.8, 1.3], spark: [0.4, 1], run: [0.1, 0.5], shy: [0.3, 1.2], shut: [0.1, 0.4], coil: [0, 0.3] },
  build: buildButter,
})
twin({
  id: 'twinyew', poster: 101, name: 'Hearthyews', habitat: 'canopy', echo: 'yews and junipers',
  about: 'A churchyard tree, so old that its trunk has become a ring of trunks with a doorway in it and a fire kept inside. Its arils are cups of clear jelly round a dark seed, and they are lighter than air: they stand up on their threads instead of hanging.',
  height: [3, 9], nouns: ['yew', 'hearth', 'aril', 'porch', 'warden', 'sexton'],
  genes: { arms: [5, 9], girth: [0.055, 0.09], spread: [0.3, 1], hollow: [0, 1, 0.6, 'Hollow', 'shape'], spire: [0, 0.35, 0, 'Drawn up like a juniper', 'shape', 0, 1], coverDensity: [0.8, 1.25], coverLength: [0.85, 1.25], tipSize: [0.8, 1.4], spark: [0.2, 0.8], run: [0.1, 0.5], shy: [0, 0.5], restless: [0, 0.2] },
  build: buildYew,
})
twin({
  id: 'twinlarch', poster: 104, name: 'Goldfalls', habitat: 'canopy', echo: 'larches and tamaracks',
  about: 'The one conifer that sheds, and it cannot bear to let go. Every spur opens a star of soft needles round a lamp, and the needles it drops knit into gold chains and hang from the boughs.',
  height: [5, 16], nouns: ['larch', 'chain', 'tamarack', 'gilt', 'fall', 'bough'],
  genes: { arms: [5, 9], girth: [0.022, 0.034], spread: [0.2, 1], droop: [0, 0.8], hang: [0, 1], coverDensity: [0.8, 1.3], coverLength: [0.85, 1.25], tipSize: [0.8, 1.3], spark: [0.2, 0.8], run: [0.2, 0.6], shy: [0, 0.5], restless: [0, 0.3] },
  build: buildLarch,
})
twin({
  id: 'twinforge', poster: 102, name: 'Crownforges', habitat: 'dryland', echo: 'cycads and sago palms',
  about: 'Older than flowers and still running hot. A stump in scale armour, a crown of stiff bright blades, and in the middle a cone whose scales have come unscrewed, so you can see it is a furnace.',
  height: [0.9, 3.4], nouns: ['forge', 'crown', 'cycad', 'anvil', 'ember', 'sago'],
  genes: { arms: [5, 9], girth: [0.075, 0.12], stemLength: [0.2, 1.8], droop: [-0.6, 0.8], coverLength: [0.85, 1.12], tipSize: [0.8, 1.35], throb: [0, 0.4], run: [0.2, 0.7], shy: [0, 0.4], bristle: [0.1, 0.5], restless: [0, 0.1] },
  build: buildForge,
})
twin({
  id: 'twingap', poster: 103, name: 'Gapreeds', habitat: 'mire', echo: 'horsetails',
  about: 'Pull a horsetail and it comes apart at the joints. This one already has: every length floats a finger above the last, carried on a rod of light, with a ruff of black teeth and a whorl of jointed spokes at each gap.',
  height: [0.7, 3], nouns: ['gap', 'horsetail', 'pipe', 'whorl', 'telescope', 'rush'],
  genes: { arms: [5, 11], girth: [0.032, 0.05], spread: [0.2, 1], droop: [0, 1], gap: [0.2, 1, 0.6, 'Gaps', 'shape'], coverDensity: [0.8, 1.3], coverLength: [0.7, 1.3], tipSize: [0.8, 1.3], run: [0.5, 1], signal: [0.3, 0.8], train: [2, 5], shy: [0.1, 0.7] },
  build: buildGap,
})
