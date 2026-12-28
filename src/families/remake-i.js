// Second editions of twenty-four more plants whose outline an Earth gardener could have named, from gaps-*.js and biomes-atlas.js (docs: src/families/editions.js).
// Same ids, names and colours; the bodies are knots, foams, chains, films, arcades, mobiles: rooted, moored or tethered, and no animals. Builds: src/parts/remake-i-*.js.
import { remake as again } from './editions.js'
import * as A from '../parts/remake-i-1.js'
import * as B from '../parts/remake-i-2.js'
import * as C from '../parts/remake-i-3.js'
import * as D from '../parts/remake-i-4.js'

const calm = { fruit: [0, 0], thorns: [0, 0], plating: [0, 0], crystal: [0, 0], bubbly: [0, 0], molten: [0, 0], wet: [0, 0], frost: [0, 0], beat: [0, 0], throb: [0, 0], breath: [0, 0], run: [0.4, 0.9], signal: [0.4, 0.9], train: [1.5, 3], spark: [0.2, 0.6], ring: [0, 0.4], restless: [0.4, 1], shy: [0.3, 1] }
const remake = (id, over) => again(id, { ...over, genes: { ...calm, ...over.genes } }), pace = (a, b) => [a, b, (a + b) / 2, 'Pace of its folding', 'move']

remake('trumpetcrown', { echo: 'a bottle with no inside', about: 'A horn whose throat bends over, goes in through its own side and comes out as its own mouth. You could walk along the inside and find yourself outside. Some are tied to a second one, each breathing into the other.',
  poster: 101, build: A.trumpetcrown, height: [0.7, 2], genes: { hyper: pace(0.35, 0.7), staves: [10, 16, 13, 'Staves', 'shape'] } })
remake('velvetface', { echo: 'foam, and the packing of oranges', about: 'Soft cells with twelve faces each, packed so that no room is left between them. The faces that look out are velvet, and they fill and empty like cushions somebody is getting up from.',
  poster: 101, build: A.velvetface, height: [0.5, 1.6], genes: { hyper: pace(0.35, 0.7), cells: [9, 14, 11, 'Cells', 'shape'] } })
remake('briarrose', { echo: 'nothing: thorns that never touch', about: 'Thorned spars that lean on nothing. No two of them touch: cords pulled tight between their ends hold the whole of it up, and a light in the middle. Lean on it and it winds down; let go and it winds back up.',
  poster: 101, build: A.briarrose, height: [1, 3.2], genes: { hyper: pace(0.35, 0.7), spars: [3, 5, 4, 'Spars to a storey', 'shape'] } })
remake('columnbloom', { echo: 'aqueducts and amphitheatres', about: 'It has no trunk; it has columns, and the columns carry columns. Arch on arch it goes up, as a drum, a bridge or a winding road, with a lamp hung in every opening. At night the storeys turn, one against another.',
  poster: 101, build: B.columnbloom, height: [1.2, 3.6], genes: { hyper: pace(0.3, 0.6), arches: [7, 10, 8, 'Arches', 'shape'] } })
remake('waxbloom', { echo: 'lava lamps', about: 'Warm wax in a clear skin. It gathers, rises, thinks better of it and sinks again. What boils over runs down the outside and sets, and that is what it stands on.',
  poster: 101, build: B.waxbloom, height: [1, 3], genes: { hyper: pace(0.25, 0.5), drops: [4, 7, 5, 'Beads of wax', 'shape'] } })
remake('lanternreed', { echo: 'mobiles', about: 'Pleated lanterns in balance, beam under beam, all of them from one point. A breath sets it turning. Take one lantern away and every other one finds a new place.',
  poster: 101, build: B.lanternreed, height: [1.4, 4.5], genes: { hyper: pace(0.25, 0.5), beams: [3, 5, 4, 'Beams', 'shape'] } })
remake('wooltuft', { echo: 'balls of wool, and stockings', about: 'One thread, and what one thread can be: wound into a ball, knitted into a stocking by nobody, or twisted into a hank. The loose end feels about for something to be tied to.',
  poster: 101, build: C.wooltuft, height: [0.5, 1.5], genes: { hyper: pace(0.35, 0.7), stitches: [11, 16, 13, 'Stitches round', 'shape'] } })
remake('greaseleaf', { echo: 'soap films in a wire frame', about: 'Films of oil stretched in a frame that grew for them. Each pulls as hard as it can, and together they find the least there can be. The colours crawl; small things that land on it stay.',
  poster: 101, build: C.greaseleaf, height: [0.6, 1.8], genes: { hyper: pace(0.3, 0.6), bands: [1.4, 3, 2.1, 'Bands of colour', 'shape'] } })
remake('padcactus', { echo: 'Descartes’ kissing circles', about: 'Discs that touch discs. In the room between any three sits a fourth, and in the rooms it leaves sit three more, for as long as there is room. The whole of it leans out towards the sun like a sail.',
  poster: 101, build: C.padcactus, height: [0.8, 3], genes: { hyper: pace(0.3, 0.6), ribs: [10, 16, 12, 'Ribs', 'shape'] } })
remake('arilwood', { echo: 'Hilbert’s curve, which visits every place once', about: 'One branch that never forks. It turns a corner, and another, until there is no room in the cube it has not been in. Clear cups sit on the corners, each with a lit seed in it.',
  poster: 101, build: D.arilwood, height: [2, 7], genes: { hyper: pace(0.25, 0.5), arils: [4, 7, 5, 'Steps between cups', 'shape'] } })
remake('teadaisy', { echo: 'daisy chains, taken at their word', about: 'Chains that stand. No link is fastened to any other, and nobody holds the top; a gold stud with white rays sits on every third. When it is warm they ring.',
  poster: 101, build: D.teadaisy, height: [0.6, 1.8], genes: { hyper: pace(0.35, 0.7), studs: [9, 14, 11, 'Studs round a link', 'shape'] } })
remake('caudextree', { echo: 'balloons at their moorings', about: 'A bag of something lighter than air, in a net, tied down. It keeps a small fire under its mouth, and all its weight is in the stone that reminds it where it lives.',
  poster: 101, build: D.caudextree, height: [1, 3.6], genes: { hyper: pace(0.3, 0.6), gores: [9, 14, 11, 'Gores', 'shape'] } })
