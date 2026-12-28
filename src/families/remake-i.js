// Second editions of twenty-four more plants whose outline an Earth gardener could have named, from gaps-*.js and biomes-atlas.js (docs: src/families/editions.js).
// Same ids, names and colours; the bodies are knots, foams, chains, films, arcades, mobiles: rooted, moored or tethered, and no animals. Builds: src/parts/remake-i-*.js.
import { remake as again } from './editions.js'
import * as A from '../parts/remake-i-1.js'
import * as B from '../parts/remake-i-2.js'
import * as C from '../parts/remake-i-3.js'
import * as D from '../parts/remake-i-4.js'
import * as E from '../parts/remake-i-5.js'
import * as F from '../parts/remake-i-6.js'
import * as G from '../parts/remake-i-7.js'

const calm = { fruit: [0, 0], thorns: [0, 0], plating: [0, 0], crystal: [0, 0], bubbly: [0, 0], molten: [0, 0], wet: [0, 0], frost: [0, 0], beat: [0, 0], throb: [0, 0], breath: [0, 0], run: [0.4, 0.9], signal: [0.4, 0.9], train: [1.5, 3], spark: [0.2, 0.6], ring: [0, 0.4], restless: [0.4, 1], shy: [0.3, 1] }
const remake = (id, over) => again(id, { ...over, genes: { ...calm, ...over.genes } }), pace = (a, b) => [a, b, (a + b) / 2, 'Pace of its folding', 'move']

remake('trumpetcrown', { echo: 'a bottle with no inside', about: 'A horn whose throat bends over, goes in through its own side and comes out as its own mouth. You could walk along the inside and find yourself outside. Some are tied to a second one, each breathing into the other.',
  poster: 102, build: A.trumpetcrown, height: [0.7, 2], genes: { hyper: pace(0.35, 0.7), staves: [10, 16, 13, 'Staves', 'shape'] } })
remake('velvetface', { echo: 'foam, and the packing of oranges', about: 'Soft cells with twelve faces each, packed so that no room is left between them. The faces that look out are velvet, and they fill and empty like cushions somebody is getting up from.',
  poster: 103, build: A.velvetface, height: [0.5, 1.6], genes: { hyper: pace(0.35, 0.7), cells: [9, 14, 11, 'Cells', 'shape'] } })
remake('briarrose', { echo: 'nothing: thorns that never touch', about: 'Thorned spars that lean on nothing. No two of them touch: cords pulled tight between their ends hold the whole of it up, and a light in the middle. Lean on it and it winds down; let go and it winds back up.',
  poster: 103, build: A.briarrose, height: [1, 3.2], genes: { hyper: pace(0.35, 0.7), spars: [3, 5, 4, 'Spars to a storey', 'shape'] } })
remake('columnbloom', { echo: 'bone, under a glass', about: 'It has no trunk; it has columns, and the columns carry columns, crooked as they came. Buds sit on them, and scars where buds were. Skin grows in the heads of the arches, and a lamp ripens in every opening.',
  poster: 103, build: B.columnbloom, height: [1.2, 3.6], genes: { hyper: pace(0.3, 0.6), arches: [7, 10, 8, 'Arches', 'shape'] } })
remake('waxbloom', { echo: 'nothing: warm wax that is alive', about: 'Warm wax in a clear skin. It gathers, rises, thinks better of it and sinks again. What boils over runs down the outside and sets, never twice the same, and that is what it stands on.',
  poster: 101, build: B.waxbloom, height: [1, 3], genes: { hyper: pace(0.25, 0.5), drops: [4, 7, 5, 'Beads of wax', 'shape'] } })
remake('lanternreed', { echo: 'fish bladders, hung to dry', about: 'Puckered bladders in balance, branch under branch, all of them from one crooked stem. A breath sets it turning. When one bladder ripens and drops, every other one finds a new place.',
  poster: 103, build: B.lanternreed, height: [1.4, 4.5], genes: { hyper: pace(0.25, 0.5), beams: [3, 5, 4, 'Beams', 'shape'] } })
remake('wooltuft', { echo: 'balls of wool, and stockings', about: 'One thread, and what one thread can be: wound into a ball, knitted into a stocking by nobody, or twisted into a hank. The loose end feels about for something to be tied to.',
  poster: 101, build: C.wooltuft, height: [0.5, 1.5], genes: { hyper: pace(0.35, 0.7), stitches: [11, 16, 13, 'Stitches round', 'shape'] } })
remake('greaseleaf', { echo: 'soap films in a wire frame', about: 'Films of oil stretched in a frame that grew for them. Each pulls as hard as it can, and together they find the least there can be. The colours crawl; small things that land on it stay.',
  poster: 102, build: C.greaseleaf, height: [0.6, 1.8], genes: { hyper: pace(0.3, 0.6), bands: [1.4, 3, 2.1, 'Bands of colour', 'shape'] } })
remake('padcactus', { echo: 'Descartes’ kissing circles', about: 'Discs that touch discs. In the room between any three sits a fourth, and in the rooms it leaves sit three more, for as long as there is room. The whole of it leans out towards the sun like a sail.',
  poster: 102, build: C.padcactus, height: [0.8, 3], genes: { hyper: pace(0.3, 0.6), ribs: [10, 16, 12, 'Ribs', 'shape'] } })
remake('arilwood', { echo: 'Hilbert’s curve, which visits every place once', about: 'One branch that never forks. It turns a corner, and another, until there is no room in the cube it has not been in. Clear cups sit on the corners, each with a lit seed in it.',
  poster: 101, build: D.arilwood, height: [2, 7], genes: { hyper: pace(0.25, 0.5), arils: [4, 7, 5, 'Steps between cups', 'shape'] } })
remake('teadaisy', { echo: 'daisy chains, taken at their word', about: 'Chains that stand. No link is fastened to any other, and nobody holds the top; a gold stud with white rays sits on every third. When it is warm they ring.',
  poster: 102, build: D.teadaisy, height: [0.6, 1.8], genes: { hyper: pace(0.35, 0.7), studs: [9, 14, 11, 'Studs round a link', 'shape'] } })
remake('caudextree', { echo: 'balloons at their moorings', about: 'A bag of something lighter than air, in a net, tied down. It keeps a small fire under its mouth, and all its weight is in the stone that reminds it where it lives.',
  poster: 102, build: D.caudextree, height: [1, 3.6], genes: { hyper: pace(0.3, 0.6), gores: [9, 14, 11, 'Gores', 'shape'] } })

// The second twelve are flesh (src/parts/remake-i-flesh.js): grown, wet and uneven, with the buds and scars that growing leaves.
remake('scalecrown', { echo: 'nothing: a hide with nobody in it', about: 'A hide that keeps growing over itself in plates, round a hollow it never fills. The seams between the plates are wet and lit. Where a plate has dropped off there is a scar, and beside the scar a bud.',
  poster: 101, build: E.scalecrown, height: [0.8, 2], genes: { hyper: pace(0.3, 0.6), plates: [6.5, 10, 8, 'Plates', 'shape'] } })
remake('knuckleflame', { echo: 'fire, if it could be touched', about: 'Fire that went cold and stayed. Each tongue licks up out of a knuckle in the ground, finds another, and they go on as one, thinner and brighter to the tip. It is soft, and just warm.',
  poster: 101, build: E.knuckleflame, height: [0.9, 2.6], genes: { hyper: pace(0.35, 0.7), tongues: [4, 7, 5, 'Tongues', 'shape'] } })
remake('sporeshot', { echo: 'a bagpipe holding its breath', about: 'A bladder under pressure, with mouths all over it that hold it in. Now and then one lets go, and a string of lit spores comes out in an arc. The veins stand out when it is about to.',
  poster: 101, build: E.sporeshot, height: [0.4, 1.5], genes: { hyper: pace(0.4, 0.8), mouths: [9, 15, 12, 'Mouths', 'shape'] } })
remake('emberpod', { echo: 'a coal in a wet glove', about: 'A husk that tore when what was in it caught fire. The outside has cooled to plates with light in the cracks; inside, a clutch of embers grows on. Wet strings still hold the two sides together.',
  poster: 101, build: E.emberpod, height: [0.7, 2], genes: { hyper: pace(0.35, 0.7) } })
remake('sweetcane', { echo: 'candle wax and boiled sugar', about: 'Syrup that had almost finished falling when it came alive. It hangs in ropes from its own arches; what reaches the ground grows up again to meet the next. Every free end has a drop on it, and the drops are never quite let go.',
  poster: 101, build: F.sweetcane, height: [1.6, 4.6], genes: { hyper: pace(0.25, 0.5), runs: [5, 9, 7, 'Runs of syrup', 'shape'] } })
remake('spearplume', { echo: 'nothing: a wound that grew hair', about: 'A groove runs round and round it from the ground to the tip, wet and lit. Out of the groove comes a plume of glass hairs, which comb the air and lie down again one after another.',
  poster: 101, build: F.spearplume, height: [0.8, 2.4], genes: { hyper: pace(0.3, 0.6), turns: [2.2, 3.8, 3, 'Turns of the groove', 'shape'] } })
remake('spongecactus', { echo: 'bread, and what the moth left', about: 'It laid itself down in a coil and grew together, and then it was eaten full of holes, nobody has seen by what. There is light in the holes. Wet threads go in at one and come out at the next.',
  poster: 101, build: F.spongecactus, height: [0.7, 2.6], genes: { hyper: pace(0.3, 0.6), pores: [6.5, 10, 8, 'Pores', 'shape'] } })
remake('bmcupfungus', { echo: 'nothing: a drop that was caught', about: 'Horns of wet flesh that have caught one very large drop, and will not put it down. Something small and bright is asleep in the drop. When the horns grow tired they shift their grip, and it rocks.',
  poster: 101, build: F.bmcupfungus, height: [0.5, 1.4], genes: { hyper: pace(0.3, 0.6), horns: [3, 6, 4, 'Horns', 'shape'] } })
remake('bmdillumbel', { echo: 'lace, and leaves in their second winter', about: 'A bell of skin that let go of everything it could spare. What is left is a net of wet cords, uneven as breath on glass, and in some of the meshes a bead of light hangs on threads of its own.',
  poster: 101, build: G.bmdillumbel, height: [1, 2.6], genes: { hyper: pace(0.25, 0.5), meshes: [5.5, 8.5, 7, 'Meshes', 'shape'] } })
remake('bmsporemint', { echo: 'a thumb, close to', about: 'A skin that grows from the inside of a curl outwards, for ever, in ridges, like the skin of a thumb. Each curl has a breathing hole in the middle, and each smells of something you have forgotten the name of.',
  poster: 101, build: G.bmsporemint, height: [0.7, 1.9], genes: { hyper: pace(0.35, 0.7), rows: [3.2, 5, 4, 'Ridges', 'shape'] } })
remake('bmcapmoss', { echo: 'nothing: a pelt with lamps under it', about: 'A soft pelt with lamps under it. They grew there one by one, and where the skin is stretched over them it has gone clear. When one goes out the others move up.',
  poster: 101, build: G.bmcapmoss, height: [0.5, 1.4], genes: { hyper: pace(0.35, 0.7), lamps: [11, 19, 15, 'Lamps', 'shape'] } })
remake('bmharpoonsnare', { echo: 'the glue on a stamp', about: 'Horns with a sticky mouth at each tip. They spit from one to the other and leave it hanging, string over string, for things to blow into. The beads on the strings are the bait and the glue.',
  poster: 101, build: G.bmharpoonsnare, height: [0.9, 2.6], genes: { hyper: pace(0.3, 0.6), strings: [5, 9, 7, 'Strings', 'shape'] } })
