// Soft-matter plants for many worlds: goo, jelly, slime, honey, wax, froth, silk, liquid metal, gauze. The matter is src/parts/goo-matter.js,
// the kit src/parts/goo-body.js, the bodies src/parts/goo-reef.js, -land.js, -sky.js and -heat.js.
// late: these came after seeds were already being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
// ownMatter: they paint and drip by themselves; their matter genes only say how the light takes them and how they move.
import { defineFamily } from './registry.js'
import { softLook } from '../parts/goo-matter.js'
import { jellyGarden, medusaTree, slimeReef, spawnCurtain, spongePump } from '../parts/goo-reef.js'

const soft = (id, name, habitat, make, o) => defineFamily({ id, name, habitat, late: true, ownMatter: true, skins: { plain: 1 }, ...o, build: (ctx, m) => make(ctx, m, softLook(ctx)) })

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
