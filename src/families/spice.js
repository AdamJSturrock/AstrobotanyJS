// Spices, herbs, resins, dyes and teas: alien answers to what a cook, a dyer or a priest keeps in jars. Each one a cook would know at
// a glance, and then does one thing nothing on Earth does; its scent or its heat can be seen.
// late: these came after seeds were already being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
import { defineFamily } from './registry.js'
import { aniswheel, hearthpod, macelantern, nailclove, quillbark, sumactorch } from '../parts/spice-trees.js'

import { ambercradle, frankweep, liquoriceknot } from '../parts/spice-resins.js'

import { cardawhip, carawheel, fusevine, peppercaster } from '../parts/spice-pods.js'

import { boragefall, gelblade, hennapalm, indigoline, laurelcrown, roselletea, sagesmoulder, thymecarpet, wasabi } from '../parts/spice-leaves.js'

const calm = { breath: [0, 0.2], beat: [0, 0], throb: [0, 0], restless: [0.05, 0.35], shy: [0, 0.6], truth: [0.62, 1, 0.85, 'Earth colours', 'cover', 0, 1], scent: [0.45, 1, 0.7, 'Scent in the air', 'cover', 0, 1.4] }
const kiln = [0.6, 1, 0.8, 'Fire inside', 'light', 0, 1.4]
const spice = f => defineFamily({ late: true, skins: { plain: 1 }, ...f, genes: { ...calm, ...f.genes } })

spice({
  id: 'quillbark', poster: 106, name: 'Quillbarks', habitat: 'canopy', echo: 'cinnamon and cassia',
  about: 'A cinnamon tree that does its own harvest. Strips of bark stand off the trunk, roll up from both edges into quills, and smoulder inside: each one a kiln, breathing out warm brown haze.',
  height: [2.2, 5.5], nouns: ['quill', 'cinnamon', 'scroll', 'cassia', 'kiln', 'bark'], releases: [{ kind: 'scent', amount: 0.7 }, { kind: 'embers', amount: 0.25 }],
  genes: { arms: [9, 15], girth: [0.05, 0.075], lean: [0, 1], spread: [0.2, 0.9], curl: [0.3, 1], truth: [0.85, 1], coverLength: [0.85, 1.25], coverDensity: [0.8, 1.2], kiln, run: [0.3, 0.8] }, build: quillbark,
})
spice({
  id: 'nailclove', poster: 102, name: 'Nailcloves', habitat: 'canopy', echo: 'cloves',
  about: 'Cloves are flower buds picked before they open. These are never picked: they swell to torches, four-toothed and red as sealing wax, and their round heads crack along the petals with fire in the seams.',
  height: [2, 5], nouns: ['clove', 'nail', 'torch', 'candelabra', 'taper', 'bud'], releases: [{ kind: 'scent', amount: 0.7 }, { kind: 'embers', amount: 0.4 }],
  genes: { arms: [6, 9], girth: [0.03, 0.045], spread: [0.2, 1], tipSize: [0.9, 1.25], coverLength: [0.8, 1.15], crack: [0.5, 1, 0.8, 'Cracks in the buds', 'tips', 0, 1.3], run: [0.2, 0.6], spark: [0, 0.5] }, build: nailclove,
})
spice({
  id: 'macelantern', poster: 101, name: 'Macelanterns', habitat: 'canopy', echo: 'nutmeg and mace',
  about: 'A golden fruit splits in two and shows a polished nutmeg wrapped in red lace. On Earth the mace lies still. Here it is awake: it lets go of the seed, climbs out of the husk and feels about in the air like slow flame.',
  height: [2, 4.6], nouns: ['mace', 'nutmeg', 'lantern', 'lace', 'aril', 'husk'], releases: [{ kind: 'scent', amount: 0.8 }],
  genes: { arms: [3, 5], girth: [0.035, 0.055], spread: [0.2, 1], tipSize: [0.95, 1.3], coverLength: [0.85, 1.15], gape: [0.35, 1, 0.7, 'Husks open', 'tips', 0, 1.2], reachOut: [0.4, 1, 0.7, 'Reach of the lace', 'tips', 0, 1.5], run: [0.4, 0.9], signal: [0.2, 0.6] }, build: macelantern,
})
spice({
  id: 'aniswheel', poster: 102, name: 'Aniswheels', habitat: 'thicket', echo: 'star anise',
  about: 'Eight-armed stars of polished wood, as wide as shields, each arm a little boat with one bright seed aboard. A second star sits behind the first like the next wheel in a clock, and thin rays of aniseed light stand out of the gaps.',
  height: [1.4, 3.6], nouns: ['anise', 'star', 'wheel', 'compass', 'badian', 'gear'], releases: [{ kind: 'scent', amount: 0.7 }],
  genes: { arms: [5, 8], girth: [0.04, 0.06], tipSize: [0.9, 1.25], coverLength: [0.8, 1.15], gape: [0.35, 0.95, 0.7, 'Pods split', 'tips', 0, 1], gears: [0, 1, 0.4, 'Second star', 'tips'], ring: [0, 0.6], run: [0.2, 0.7] }, build: aniswheel,
})
spice({
  id: 'sumactorch', poster: 104, name: 'Sumactorches', habitat: 'dryland', echo: 'sumac',
  about: 'Antlers in velvet, a cone of sour red fruit standing on every point. The cones never go out: embers glow between the berries all winter, and the feathered leaves below are always just turning.',
  height: [1.6, 4], nouns: ['sumac', 'torch', 'cone', 'antler', 'brand', 'ember'], releases: [{ kind: 'embers', amount: 0.6 }, { kind: 'scent', amount: 0.4 }],
  genes: { arms: [4, 7], girth: [0.03, 0.045], spread: [0.2, 0.9], droop: [0, 1], tipSize: [0.9, 1.25], coverLength: [0.85, 1.15], coverDensity: [0.8, 1.2], kiln, run: [0.3, 0.9] }, build: sumactorch,
})
spice({
  id: 'hearthpod', poster: 104, name: 'Hearthpods', habitat: 'thicket', echo: 'annatto, the lipstick tree',
  about: 'Scarlet purses covered in soft spines, in bunches above leaves cut like hearts. They open one by one on two rows of waxy seeds that glow like coals in a grate and stain whoever reaches in.',
  height: [1.2, 3.2], nouns: ['annatto', 'purse', 'hearth', 'lipstick', 'grate', 'pod'], releases: [{ kind: 'scent', amount: 0.5 }, { kind: 'dust', amount: 0.4 }],
  genes: { arms: [5, 8], girth: [0.03, 0.045], tipSize: [0.9, 1.25], coverLength: [0.85, 1.15], coverDensity: [0.8, 1.2], gape: [0.35, 1, 0.7, 'Pods open', 'tips', 0, 1.2], bristle: [0, 0.6], run: [0.2, 0.7], spines: [0.6, 1.2, 1, 'Spines on the pods', 'tips', 0, 1.6] }, build: hearthpod,
})
spice({
  id: 'frankweep', poster: 103, name: 'Frankweeps', habitat: 'dryland', echo: 'frankincense and myrrh',
  about: 'A squat incense tree on bare rock, with bark that comes off like paper. Where it was cut it weeps, and the tears are drops of milky light that harden as they fall. The smoke needs no fire.',
  height: [1.6, 4], nouns: ['tear', 'incense', 'frankincense', 'myrrh', 'censer', 'weeper'], releases: [{ kind: 'scent', amount: 0.9 }, { kind: 'nectar', amount: 0.4 }],
  genes: { arms: [5, 7], girth: [0.055, 0.075], spread: [0.3, 1], tipSize: [0.9, 1.3], coverLength: [0.85, 1.2], coverDensity: [0.8, 1.2], peel: [0.6, 1.2, 1, 'Peeling bark', 'cover', 0, 1.5], run: [0.2, 0.7] }, build: frankweep,
})
spice({
  id: 'ambercradle', poster: 102, name: 'Ambercradles', habitat: 'canopy', echo: 'amber and the pines that made it',
  about: 'Two arms of one pine meet to hold a single drop of amber as big as a boat. It has not set. A sprout from some older forest is asleep in the middle of it, still green, still curled, and lit from below.',
  height: [2.4, 6], nouns: ['amber', 'cradle', 'keepsake', 'drop', 'pine', 'relic'], releases: [{ kind: 'nectar', amount: 0.5 }, { kind: 'scent', amount: 0.4 }],
  genes: { girth: [0.045, 0.062], tipSize: [0.9, 1.15], coverLength: [0.85, 1.2], run: [0.2, 0.6], signal: [0.1, 0.3] }, build: ambercradle,
})
spice({
  id: 'liquoriceknot', poster: 103, name: 'Liquoriceknots', habitat: 'meadow', echo: 'liquorice root',
  about: 'The root came up to look. Black ropes, five strands laid and twisted and shiny as sweets, climb out of the ground, loop over each other and hold the herb up in the air. Where one is cut the core burns yellow.',
  height: [1, 2.4], nouns: ['liquorice', 'rope', 'knot', 'twist', 'bootlace', 'root'], releases: [{ kind: 'scent', amount: 0.6 }],
  genes: { arms: [7, 10], girth: [0.038, 0.05], spread: [0.2, 1], coverLength: [0.85, 1.2], coverDensity: [0.6, 1.4], lay: [0.7, 1.3, 1, 'Twist of the rope', 'shape', 0, 2], run: [0.4, 1], signal: [0.2, 0.6] }, build: liquoriceknot,
})
spice({
  id: 'cardawhip', poster: 105, name: 'Cardawhips', habitat: 'thicket', echo: 'cardamom',
  about: 'Tall canes of glossy leaf, and round their feet the part a cook wants: whips that rear up and curl over, strung with ribbed green pods. The ripe ones go off with a crack, three ways at once, and the black seeds inside spit light.',
  height: [1.3, 3.2], nouns: ['cardamom', 'whip', 'pod', 'cracker', 'cane', 'lash'], releases: [{ kind: 'seeds', amount: 0.6 }, { kind: 'scent', amount: 0.6 }],
  genes: { arms: [6, 9], spread: [0.3, 1], droop: [0, 1], curl: [0, 1], whips: [5, 8, 6, 'Whips', 'shape'], tipSize: [0.95, 1.3], coverLength: [0.85, 1.15], coverDensity: [0.8, 1.2], gape: [0.4, 1, 0.75, 'Pods split', 'tips', 0, 1.2], run: [0.2, 0.7], spark: [0.2, 0.8] }, build: cardawhip,
})
spice({
  id: 'carawheel', poster: 101, name: 'Carawheels', habitat: 'meadow', echo: 'caraway, cumin and coriander',
  about: 'One umbel as wide as a parasol, white with flowers on top. Below, on threads, its seeds hang ripe in pairs: ribbed, bent like new moons, big as boats, with light between the ribs. They chime when anyone walks past.',
  height: [1.4, 3.6], nouns: ['caraway', 'cumin', 'chime', 'parasol', 'wheel', 'mobile'], releases: [{ kind: 'seeds', amount: 0.5 }, { kind: 'scent', amount: 0.5 }],
  genes: { arms: [1, 3], girth: [0.016, 0.024], spread: [0.2, 1], rays: [13, 20, 16, 'Rays', 'shape'], tipSize: [0.95, 1.3], coverLength: [0.85, 1.2], chime: [0.5, 1, 0.8, 'Light in the seeds', 'light', 0, 1.4], run: [0.2, 0.7], spark: [0.2, 0.9] }, build: carawheel,
})
spice({
  id: 'peppercaster', poster: 104, name: 'Peppercasters', habitat: 'meadow', echo: 'poppy seed',
  about: 'Poppy heads were always pepper pots; these work. Ribbed blue-green urns under scalloped crowns, a row of lit windows round each neck, and out of the windows bright seed pours in long thinning arcs that never run dry.',
  height: [1.1, 2.8], nouns: ['poppy', 'caster', 'pot', 'shaker', 'urn', 'crown'], releases: [{ kind: 'seeds', amount: 0.8 }],
  genes: { arms: [5, 8], spread: [0.2, 1], tipSize: [0.95, 1.3], coverLength: [0.85, 1.2], pour: [0.5, 1.2, 0.9, 'Seed pouring', 'tips', 0, 1.8], run: [0.5, 1], signal: [0.3, 0.8], train: [2, 5] }, build: peppercaster,
})
spice({
  id: 'fusevine', poster: 105, name: 'Fusevines', habitat: 'thicket', echo: 'long pepper and betel',
  about: 'A pepper vine that makes its own arch. Under the heart-shaped leaves hang spikes of packed berries, green, then red, then char: each one is lit at the end and burns up as slowly as it grows, so it is never finished.',
  height: [1.6, 3.8], nouns: ['fuse', 'pepper', 'squib', 'arch', 'wick', 'pippali'], releases: [{ kind: 'embers', amount: 0.7 }, { kind: 'scent', amount: 0.4 }],
  genes: { arms: [8, 13], girth: [0.01, 0.015], spread: [0.2, 1], tipSize: [0.85, 1.2], coverLength: [0.85, 1.2], coverDensity: [0.8, 1.3], burn: [0.6, 1.2, 1, 'Burnt ends', 'light', 0, 1.8], spark: [0.3, 1], run: [0.2, 0.6] }, build: fusevine,
})
spice({
  id: 'laurelcrown', poster: 102, name: 'Laurelcrowns', habitat: 'dryland', echo: 'bay laurel',
  about: 'Nobody has to cut it. Two boughs of bay bend towards each other into a victor\'s wreath, every leaf edged with gold, black berries between. In the gap at the top hangs the prize: a small flame that has never been lit or put out.',
  height: [1.4, 3.6], nouns: ['laurel', 'bay', 'wreath', 'crown', 'victor', 'garland'], releases: [{ kind: 'scent', amount: 0.6 }, { kind: 'glitter', amount: 0.3 }],
  genes: { girth: [0.022, 0.032], spread: [0.2, 1], tipSize: [0.9, 1.3], coverLength: [0.9, 1.2], coverDensity: [0.85, 1.2], gilt: [0.6, 1.2, 1, 'Gilded edges', 'light', 0, 1.6], ring: [0.3, 0.9], run: [0.3, 0.8] }, build: laurelcrown,
})
spice({
  id: 'sagesmoulder', poster: 103, name: 'Sagesmoulders', habitat: 'dryland', echo: 'sage',
  about: 'Sage is burned to clean a house. This one saves you the trouble: its leaves of thick silver felt, pebbled like old leather, smoulder round their edges and never burn up. Violet flowers stand in rings above the smoke.',
  height: [0.7, 1.8], nouns: ['sage', 'smoulder', 'smudge', 'ember', 'velvet', 'censer'], releases: [{ kind: 'scent', amount: 0.8 }, { kind: 'embers', amount: 0.4 }],
  genes: { arms: [7, 10], spread: [0.3, 1], tipSize: [0.9, 1.3], coverLength: [0.9, 1.2], smoulder: [0.6, 1.2, 1, 'Smouldering edges', 'light', 0, 1.4], ring: [0.3, 0.9], signal: [0.15, 0.4] }, build: sagesmoulder,
})
spice({
  id: 'thymecarpet', poster: 104, name: 'Thymecarpets', habitat: 'meadow', echo: 'creeping thyme',
  about: 'Creeping thyme makes a carpet; this one flies. It lies on the ground at one end like any herb, then lifts away in one long wave of leaves and pink flowers, trailing its roots with a spark at the end of each.',
  height: [0.7, 1.7], nouns: ['thyme', 'carpet', 'quilt', 'magic rug', 'billow', 'fringe'], releases: [{ kind: 'scent', amount: 0.7 }, { kind: 'pollen', amount: 0.4 }],
  genes: { spread: [0.2, 1], billow: [0.7, 1, 0.9, 'Lift', 'shape', 0.1, 1.15], coverLength: [0.85, 1.25], coverDensity: [0.85, 1.2], wave: [0.2, 0.6], run: [0.3, 0.9] }, build: thymecarpet,
})
spice({
  id: 'boragefall', poster: 105, name: 'Boragefalls', habitat: 'meadow', echo: 'borage, the starflower',
  about: 'Borage hangs its blue stars face down so that only bees see into them. These are lamps: each has a black cone for a wick, and lets down a bead of its own light on a hair to see who is below. Every stem stands in a mist of bristles.',
  height: [0.9, 2.2], nouns: ['borage', 'starflower', 'starfall', 'lamp', 'bluestar', 'courage'], releases: [{ kind: 'nectar', amount: 0.7 }, { kind: 'scent', amount: 0.3 }],
  genes: { arms: [5, 8], spread: [0.3, 1], tipSize: [0.9, 1.25], tendrilLength: [0.6, 1.8], coverLength: [0.85, 1.2], spark: [0.2, 0.7], run: [0.3, 0.8] }, build: boragefall,
})
spice({
  id: 'roselletea', poster: 104, name: 'Roselleteas', habitat: 'bloom', echo: 'hibiscus tea, roselle and rooibos',
  about: 'Every fleshy crimson cup holds a cupful of tea, made in the plant and kept hot. Steam stands over the full ones, and now and then one runs over and a red drop goes down the side.',
  height: [1, 2.4], nouns: ['roselle', 'teacup', 'samovar', 'brew', 'infusion', 'hibiscus'], releases: [{ kind: 'scent', amount: 0.9 }, { kind: 'nectar', amount: 0.3 }],
  genes: { arms: [3, 5], spread: [0.2, 1], tipSize: [0.95, 1.3], coverLength: [0.85, 1.2], coverDensity: [0.8, 1.2], steam: [0.6, 1.2, 1, 'Steam', 'tips', 0, 1.8], breath: [0, 0.3] }, build: roselletea,
})
spice({
  id: 'hennapalm', poster: 105, name: 'Hennapalms', habitat: 'dryland', echo: 'henna',
  about: 'Leaves held up like open hands, and every one already painted: spirals, scallops and shawl drops in raised red-brown dye, drawn by the plant as the leaf unfolds. No two leaves carry quite the same hand. The lines are warm and glow after dark.',
  height: [1, 2.6], nouns: ['henna', 'mehndi', 'palm', 'filigree', 'bride', 'dye'], releases: [{ kind: 'scent', amount: 0.6 }, { kind: 'pollen', amount: 0.3 }],
  genes: { arms: [5, 8], spread: [0.2, 1], coverLength: [0.9, 1.15], dye: [0.6, 1.2, 1, 'Light in the dye', 'light', 0, 1.6], run: [0.6, 1], signal: [0.2, 0.5], train: [1.5, 4] }, build: hennapalm,
})
spice({
  id: 'indigoline', poster: 105, name: 'Indigolines', habitat: 'thicket', echo: 'indigo and woad',
  about: 'Indigo goes green into the vat and turns blue in the air. This bush hangs out its own washing: pleated cloth, tied in two places so that pale rings stay, yellow-green where it is new and blue-black at the hem, dripping into a pool of itself.',
  height: [1.4, 3.4], nouns: ['indigo', 'banner', 'washing', 'dyer', 'woad', 'shibori'], releases: [{ kind: 'nectar', amount: 0.6 }],
  genes: { arms: [4, 7], girth: [0.026, 0.038], spread: [0.3, 1], tendrilLength: [0.85, 1.2], coverLength: [0.85, 1.2], wave: [0.2, 0.7], run: [0.4, 0.9], signal: [0.2, 0.5] }, build: indigoline,
})
spice({
  id: 'gelblade', poster: 105, name: 'Gelblades', habitat: 'dryland', echo: 'aloe vera and bitter aloes',
  about: 'An aloe with the lid off. Each leaf is a trough of thorny green rind brimming with clear gel, with bubbles in it and a light along the bottom. Broken tips do not heal: they let down one slow drop after another. A torch of red tubes stands in the middle.',
  height: [0.9, 2.2], nouns: ['aloe', 'gel', 'balm', 'blade', 'salve', 'trough'], releases: [{ kind: 'nectar', amount: 0.6 }, { kind: 'scent', amount: 0.2 }],
  genes: { arms: [15, 22], spread: [0.2, 1], curl: [0, 1.2], tipSize: [0.9, 1.3], coverLength: [0.9, 1.2], fat: [0.85, 1.2, 1, 'Fatness', 'shape'], lamp: [0.6, 1.1, 0.9, 'Light in the gel', 'light', 0, 1.4], run: [0.4, 0.9], signal: [0.15, 0.4] }, build: gelblade,
})
spice({
  id: 'wasabiwell', poster: 102, name: 'Wasabiwells', habitat: 'mire', echo: 'wasabi and horseradish',
  about: 'A fat green root that stands up out of its stream. The scars of old leaves wind round it, and each one is open and burning, cold and green, with a vapour that clears the head from across the garden. Round leaves shade it like parasols.',
  height: [0.7, 1.8], nouns: ['wasabi', 'sting', 'well', 'horseradish', 'vapour', 'parasol'], releases: [{ kind: 'scent', amount: 1 }],
  genes: { arms: [9, 14], girth: [0.07, 0.095], spread: [0.2, 1], coverLength: [0.9, 1.2], sting: [0.6, 1.2, 1, 'Cold fire', 'light', 0, 1.5], run: [0.4, 0.9], signal: [0.15, 0.5] }, build: wasabi,
})
