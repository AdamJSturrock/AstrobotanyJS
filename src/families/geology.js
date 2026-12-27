// Rocks and minerals nobody on Earth has dug up. The kit, the crystals and the rock are in src/parts/geology-*.js, partly adapted from
// ProcThreeTree (MIT, Copyright (c) 2026 SamG-Coder and contributors); which part came from where is said there and in THIRD_PARTY.md.
// late: a bare seed or a world's own draw never lands on these (see registry.js).
import { defineFamily } from './registry.js'
import * as C from '../parts/geology-crystal.js'
import * as G from '../parts/geology-geode.js'

// Stone does not breathe, beat, flinch or sway, and is not made of any other matter unless somebody asks for it.
const STILL = { breath: [0, 0], beat: [0, 0], throb: [0, 0], restless: [0, 0], wave: [0, 0], shy: [0, 0], coil: [0, 0], shut: [0, 0], sink: [0, 0], bristle: [0, 0], whole: [0, 0], veins: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], iridescence: [0, 0], bubbly: [0, 0], wet: [0, 0], run: [0.4, 0.9], ring: [0, 0], spark: [0, 0.3], dots: [0, 0], signal: [0.12, 0.4], train: [1, 3], sharp: [0, 0.5], tempo: [0.12, 0.3] }
const DIALS = {
  gemSize: [0.75, 1.3, 1, 'Crystal size', 'shape'], gemCount: [0.6, 1.5, 1, 'Crystals', 'shape'], clarity: [0.3, 1, 0.75, 'Clarity', 'cover'], metal: [0, 0.35, 0.1, 'Metal and pearl', 'cover'],
  weather: [0.1, 1, 0.5, 'Weathering', 'shape'], coat: [-1, 1, 0, 'Frost or moss', 'cover'], seams: [0, 1, 0.5, 'Light in the cracks', 'light'],
}
/** One kind of stone: its dials are the names in `dials`, or [name, min, max] to narrow one. */
const rock = ({ id, name, echo, about, nouns, height, poster = 101, palettes, build, dials = [], genes = {}, ...rest }) => {
  const g = {}; for (const d of dials) { const [k, lo, hi] = Array.isArray(d) ? d : [d], D = DIALS[k]; g[k] = lo === undefined ? D : [lo, hi, (lo + hi) / 2, D[3], D[4]] }
  return defineFamily({ id, name, habitat: 'stone', late: true, poster, echo, about, nouns, height, palettes, form: { single: 1 }, skins: { plain: 1 }, genes: { ...STILL, ...g, ...genes }, build, ...rest })
}
const GEMS = ['gemSize', 'gemCount', 'clarity', 'metal', 'weather', 'coat', 'seams']

// ---- Crystals
rock({ id: 'phantomquartz', name: 'Phantom quartzes', echo: 'phantom quartz and Herkimer diamonds', height: [0.6, 3.2], build: C.phantomquartz, dials: GEMS, nouns: ['quartz', 'phantom', 'prism', 'ghost', 'spire'],
  about: 'Clear six-sided prisms on broken rock, each with its own younger selves standing lit inside it, one within the other. The crystal stopped, slept and grew on, and kept every age it had been.' })
rock({ id: 'scepterstone', name: 'Scepterstones', echo: 'scepter amethysts', height: [0.5, 2.6], build: C.scepterstone, dials: GEMS, nouns: ['scepter', 'mace', 'crown', 'staff', 'regent'],
  about: 'Thin crystal staffs that stopped growing, and an age later wore a far greater crystal on their heads. The light is all in the crown.' })
rock({ id: 'bismuthstair', name: 'Bismuth stairs', echo: 'hopper crystals of bismuth', height: [0.4, 2.4], build: C.bismuthstair, dials: ['gemSize', 'gemCount', ['metal', 0.4, 1], 'weather', 'coat', 'seams'], nouns: ['stair', 'hopper', 'terrace', 'ziggurat', 'maze'],
  about: 'Hollow-faced metal cubes grown corner over corner. Every face winds down in square steps to a lit floor, and every step wears another colour of the same thin film.' })
rock({ id: 'pyritestack', name: 'Ruled cubes', echo: 'pyrite cubes of Navajun', height: [0.35, 2], build: C.pyritestack, dials: ['gemSize', 'gemCount', ['metal', 0.4, 1], 'weather', 'coat', 'seams'], nouns: ['cube', 'die', 'block', 'ingot', 'vault'],
  about: 'Metal cubes grown through each other out of pale rock. Each face is ruled with fine lines, and its neighbours are ruled another way, so the light jumps from face to face. Where two cubes meet, the join glows.' })
rock({ id: 'swordspar', name: 'Swordspars', echo: 'kyanite, stibnite and the giant selenites of Naica', height: [0.8, 5], build: C.swordspar, dials: GEMS, nouns: ['sword', 'blade', 'spar', 'lance', 'sabre'],
  about: 'A sheaf of flat blades taller than a person, thrown up through a split block, each with a chisel end and a lit rib down its middle.' })
rock({ id: 'stonerose', name: 'Stone roses', echo: 'desert roses and iron roses', height: [0.3, 1.6], build: C.stonerose, dials: ['gemSize', 'gemCount', ['clarity', 0, 1], ['metal', 0, 1], 'weather', 'coat', 'seams'], nouns: ['rose', 'petal', 'rosette', 'corsage', 'bouquet'],
  about: 'Thin plates of stone standing on edge through one another, exactly like the petals of a rose, and a coal burning where the stamens would be.' })
rock({ id: 'needleburst', name: 'Needlebursts', echo: 'natrolite and mesolite sprays', height: [0.3, 1.8], build: C.needleburst, dials: GEMS, nouns: ['needle', 'burst', 'urchin', 'spray', 'quill'],
  about: 'Hundreds of crystal hairs from one seed, so fine they look soft. They would go through a glove. Every ninth one carries a spark at its point.' })
rock({ id: 'twinspar', name: 'Twinspars', echo: 'swallowtail gypsum and star twins of cerussite', height: [0.4, 2.4], build: C.twinspar, dials: GEMS, nouns: ['twin', 'fishtail', 'star', 'snowflake', 'pair'],
  about: 'Crystals that grew as one another: two halves leaning apart from a burning seam like the tail of a fish, or six arms round one axis like a snowflake the size of a door.' })

// ---- Hollow stones
const BANDS = { bands: [0, 1, 0.5, 'Agate bands', 'shape'] }
rock({ id: 'geodeheart', name: 'Geode hearts', echo: 'amethyst geodes', height: [0.4, 2], build: G.geodeheart, dials: GEMS, genes: BANDS, nouns: ['geode', 'heart', 'hollow', 'cradle', 'pool'],
  about: 'An ugly round stone, broken once. Inside: a rind, a dozen bands of agate, then a room walled with crystal and lit from its own floor. Some lie open as a pair of halves, some hold a pool with an island in it.' })
rock({ id: 'cathedralgeode', name: 'Cathedral geodes', echo: 'the amethyst cathedrals of Uruguay', height: [1.6, 5], build: G.cathedralgeode, dials: GEMS, genes: BANDS, nouns: ['cathedral', 'chapel', 'vault', 'nave', 'shrine'],
  about: 'A hollow stone as tall as a door, standing on end. A chandelier of longer crystal hangs from the vault, and another grows from the floor to meet it.' })
rock({ id: 'agateslice', name: 'Agate slices', echo: 'sawn and polished agate', height: [0.4, 2.2], build: G.agateslice, dials: GEMS, nouns: ['agate', 'slice', 'window', 'fortress', 'pane'],
  about: 'Nobody sawed them. The rock parts into sheets by itself, each one thin enough to glow, banded like the plan of a fortress round a small bright courtyard of teeth.' })
rock({ id: 'dragonegg', name: 'Dragon eggs', echo: 'septarian nodules, called dragon stones', height: [0.35, 1.8], build: G.dragonegg, dials: ['gemSize', ['gemCount', 0.6, 1.5], 'clarity', ['metal', 0.3, 1], 'weather', 'coat', 'seams'], nouns: ['egg', 'dragon', 'clutch', 'nodule', 'shell'],
  about: 'Mud that dried into plates, with walls of metal between them. A window has broken in the side. Something ribbed is curled up in there, and it is warm.' })
