// Second editions of the thirty plants that a strict look at all families scored lowest (numbers 1 to 30 of that list). They keep their
// ids, names and seeds' colours; `edition: 2` in a genome asks for them (see editions.js). The drawings are in src/parts/remake-a-*.js.
// Most of these drawings are families of their own now (apart() in editions.js), beside the plant they were first drawn on; what is left as a second edition
// took the place of a drawing that was plainly poorer. `edition: 2` of an old id grows what it always grew.
import { apart as own, remake } from './editions.js'
import { caltrop, cosmonolith } from '../parts/remake-a-1.js'
import { thermalsail, veglotusroot } from '../parts/remake-a-2.js'
import { amoebabloom, vacuolepad } from '../parts/remake-a-cell.js'
import { cochleaspire, sporeshell } from '../parts/remake-a-egg.js'
import { kelpprairie, ribbonsteppe, sporeplume, tendrilmat, velvetsward } from '../parts/remake-a-grass.js'
import { bmtruffle, sporecannon, sporenebuloid, vegfennel } from '../parts/remake-a-3.js'
import { capillaryfan, fruitwatermelon, nervecoral, rafflesiacrater, sfwalllung } from '../parts/remake-a-4.js'
import { bleedingheart, cosziggurat, orbfield, vegokra } from '../parts/remake-a-5.js'
import { diatomwheel, fltigerlily, spicesaffron, strapling } from '../parts/remake-a-6.js'

/** Quiet unless a plant says otherwise: no swelling or beating that would pull stone and glass about. */
const calm = { breath: [0, 0.15], beat: [0, 0], throb: [0, 0], restless: [0.3, 0.9], shy: [0, 0.6], wave: [0, 0.2],
  molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0], thorns: [0, 0], fruit: [0, 0] } // these skins would paint over what is drawn here
/** swing: how much further loose parts drift than they were drawn; bend: the same for what they sit on. */
const dress = ({ build, swing = 1.7, bend = 1.3, ...def }) => ({ skins: { plain: 1 }, ...def, genes: { ...calm, ...def.genes }, build(ctx, m) {
  ctx.lit = 0.6 + 0.4 * ctx.lit; build(ctx, m)
  for (let i = 0; i < m.n; i++) { m.bindA[i * 4] = Math.min(1, m.bindA[i * 4] * bend); m.bindA[i * 4 + 2] *= swing }
} }), again = (id, def) => remake(id, dress(def)), apart = (from, id, def) => own(from, id, dress(def))

apart('cosmonolith', 'nestedgate', { before: 3, name: 'Nested gates', nouns: ['gate', 'frame', 'portal', 'threshold', 'arch'], echo: 'nothing: a doorway that kept going', about: 'Gate inside gate inside gate, each turned a little from the last and written all over in signs. Moss hangs from the lintels. Whatever is in the smallest one is lit, and nobody has been small enough to ask.',
  poster: 3, palettes: ['Void bloom', 'Cobalt fire', 'Verdigris', 'Copper dusk', 'Night orchid', 'Deep lagoon'],
  genes: { gates: [2, 4, 3, 'Gates', 'shape'], outline: [0, 4.49, 0, 'Outline of the gates', 'shape'], wide: [0.52, 1.05, 0.78, 'Width', 'shape'], nest: [0.68, 0.9, 0.84, 'Fit', 'shape'], turn: [0.1, 0.75, 0.4, 'Turn of each gate', 'shape'], tilt: [0, 0.4, 0.13, 'Tilt', 'shape'], run: [0.4, 0.8], spark: [0.1, 0.4], signal: [0.15, 0.4], breath: [0, 0] }, build: cosmonolith,
})
apart('caltrop', 'thornburr', { name: 'Thornburrs', nouns: ['burr', 'horn', 'spike', 'caltrop', 'barb'], echo: 'the burr of the puncture vine, grown large', about: 'One great burr with horns, sitting in a mat of its own leaves with a few flowers about it. However it falls, one horn stands up. Runners go out from it to look for somewhere else to be stepped on.',
  poster: 8, height: [0.3, 0.9],
  genes: { runners: [3, 9, 6, 'Runners', 'shape'], reach: [0.8, 1.5, 1.1, 'Reach of the runners', 'shape'], burrSize: [0.7, 1.25, 1, 'Burr size', 'tips'], horns: [0.6, 1.4, 1, 'Horns', 'tips'], burrs: [0.1, 1.7, 0.7, 'Fallen burrs', 'tips'], leafy: [0, 1.2, 0.6, 'Leaves', 'cover'], blooms: [0, 1, 0.5, 'Flowers', 'tips'], run: [0.4, 0.8], spark: [0, 0.3], signal: [0.2, 0.5], train: [1.5, 3] }, build: caltrop,
})
apart('thermalsail', 'stripewing', { name: 'Stripewings', nouns: ['wing', 'glider', 'sail', 'kite', 'stripe'], echo: 'nothing: a leaf that never came down', about: 'A broad leaf with two long wings, striped along the veins, that lives on rising air. Its young hang about beside it until they have found the way of it. Light goes out along the stripes when it turns.',
  poster: 13, form: { single: 1 },
  genes: { hover: [0.55, 1], roam: [0.35, 0.8], span: [0.85, 1.1, 1, 'Span', 'shape'], broad: [0.65, 1.45, 1, 'Broad leaf', 'shape'], swept: [0.3, 1.7, 1, 'Swept wings', 'shape'], shoal: [0, 3.49, 1, 'Young ones', 'shape'], beatUp: [-0.2, 1.4, 0.75, 'Lift of the wings', 'shape'], curl: [0, 1.7, 0.8, 'Curl of the tips', 'shape'], tail: [0.6, 1.5, 1, 'Tail', 'shape'], trail: [0.2, 1, 0.5, 'Hang of the tail', 'shape'], wave: [0.4, 0.8], run: [0.4, 0.8], signal: [0.2, 0.5], train: [1.5, 3], veins: [0.3, 0.7] }, build: thermalsail,
})
again('veglotusroot', {
  poster: 4, height: [0.8, 1.9],
  genes: { root: [0.68, 1.25, 1, 'Root', 'shape'], chambers: [5, 11, 8, 'Chambers', 'shape'], joints: [0, 3.49, 1, 'More joints', 'shape'], pads: [1, 5, 3, 'Pads', 'cover'], padSize: [0.7, 1.35, 1, 'Pad size', 'cover'], ring: [0, 0.4], run: [0.4, 0.8], signal: [0.15, 0.4], restless: [0.3, 0.9] }, build: veglotusroot,
})
again('vacuolepad', {
  poster: 4, palettes: ['Hot spring', 'Ultraviolet', 'Sea glass', 'Copper dusk', 'Toxic lime', 'Coral noon', 'Cobalt fire'],
  genes: { split: [0, 1, 0.5, 'How far it has divided', 'shape'], lobes: [2, 4.49, 2, 'Cells', 'shape'], breath: [0.05, 0.3], ring: [0.2, 0.6], run: [0.2, 0.6], spark: [0.2, 0.5], restless: [0.5, 1.2] }, build: vacuolepad,
})
again('amoebabloom', {
  poster: 8, palettes: ['Hot spring', 'Ultraviolet', 'Sea glass', 'Copper dusk', 'Toxic lime', 'Coral noon', 'Cobalt fire'],
  genes: { feet: [4, 11, 8, 'Feet', 'shape'], stride: [0.75, 1.3, 1, 'Stride', 'shape'], rise: [0, 1, 0.4, 'How high it stands', 'shape'], reachers: [1, 5, 3, 'Feeling arms', 'shape'], breath: [0.05, 0.3], run: [0.4, 0.8], spark: [0.1, 0.4], signal: [0.2, 0.5], restless: [0.5, 1.2] }, build: amoebabloom,
})
again('sporeshell', {
  poster: 6, palettes: ['Ember reef', 'Blood moon', 'Glacier vein', 'Cobalt fire', 'Copper dusk', 'Verdigris', 'Night orchid'],
  genes: { eggs: [2, 9, 5, 'Eggs', 'shape'], tall: [0.92, 1.7, 1.2, 'Long eggs', 'shape'], heap: [0, 1, 0.5, 'Heaped up', 'shape'], cracked: [0.6, 1.1, 0.9, 'Cracks', 'shape'], sprout: [0.45, 1.5, 1, 'What hatched', 'shape'], run: [0.1, 0.3], spark: [0.2, 0.5], throb: [0.1, 0.35], tempo: [0.15, 0.4], restless: [0.4, 1.1] }, build: sporeshell,
})
again('cochleaspire', {
  poster: 6,
  genes: { slender: [0, 1, 0.45, 'Flat or towering', 'shape'], lie: [0, 0.75, 0.2, 'Lean', 'shape'], sense: [0.7, 1], shy: [0.4, 1.2], ripple: [0.5, 1], run: [0.4, 0.8], signal: [0.3, 0.7], train: [2, 5], restless: [0.3, 0.9] }, build: cochleaspire,
})
again('ribbonsteppe', {
  poster: 2, height: [0.9, 2],
  genes: { dense: [0.85, 1.15, 1, 'Blades', 'cover'], sea: [0, 1, 0.45, 'Set of waves, breaker, whirlpool', 'shape'], long: [0.75, 1.35, 1, 'Length', 'shape'], deep_: [0.7, 1.4, 1, 'Depth', 'shape'], breaker: [0.45, 1.25, 0.9, 'Curl of the wave', 'shape'], twist: [0.4, 1.1, 0.8, 'Twist of the ribbons', 'shape'], wave: [0.4, 0.8], run: [0.4, 0.8], signal: [0.25, 0.6], train: [1, 2.5], restless: [0.3, 0.9] }, build: ribbonsteppe,
})
again('tendrilmat', {
  poster: 5, height: [0.45, 1.1],
  genes: { rows: [7, 13, 11, 'Rows', 'shape'], wide: [0.45, 1.15, 0.8, 'Width', 'shape'], bothEdges: [0, 1, 0.4, 'Rolled from both sides', 'shape'], rolled: [0.3, 1.2, 0.85, 'Rolled edge', 'shape'], hills: [0.4, 2.4, 1, 'Hills under it', 'shape'], run: [0.5, 0.9], dots: [0.2, 0.6], sense: [0.6, 1], ripple: [0.4, 0.9], signal: [0.2, 0.5], restless: [0.3, 0.9] }, build: tendrilmat,
})
again('kelpprairie', {
  poster: 3, height: [1.1, 2.8],
  genes: { blades: [5, 17, 10, 'Blades', 'shape'], surge: [0.35, 1.4, 1, 'Surge', 'shape'], wide: [0.65, 1.6, 1.05, 'Blade width', 'shape'], ruffle: [0.6, 1.1, 0.85, 'Ruffle', 'shape'], bow: [0.2, 1.5, 0.9, 'Bow of the tips', 'shape'], floats: [0.6, 1.2, 1, 'Floats', 'tips'], wave: [0.5, 1], run: [0.5, 0.9], signal: [0.2, 0.5], train: [1, 2.5], restless: [0.4, 1] }, build: kelpprairie,
})
again('velvetsward', {
  poster: 4, height: [0.35, 0.9],
  genes: { cushions: [2, 12, 7, 'Cushions', 'shape'], chief: [0, 1, 0.6, 'The biggest one', 'shape'], row: [0.65, 1.7, 1, 'In a row', 'shape'], pile: [0.85, 1.1, 1, 'Pile', 'cover'], wave: [0.4, 0.9], run: [0.3, 0.6], signal: [0.15, 0.4], train: [1, 2], shy: [0.2, 0.8], ripple: [0.35, 0.85] }, build: velvetsward,
})
again('sporeplume', {
  poster: 7, height: [1, 2.6],
  genes: { plumes: [4, 13, 7, 'Plumes', 'tips'], splay: [0.4, 1.9, 1, 'Splay', 'shape'], short: [0.35, 0.9, 0.58, 'Shortest', 'shape'], bare: [0.3, 0.68, 0.52, 'Bare stem', 'shape'], leafy: [0.6, 1.2, 1, 'Leaf length', 'cover'], plume: [0.85, 1.45, 1.05, 'Plume size', 'tips'], full: [0.85, 1.15, 1, 'Fullness', 'tips'], bow: [0.2, 2.2, 1, 'Bow', 'shape'], spark: [0.2, 0.5], wave: [0.3, 0.7], run: [0.3, 0.6], signal: [0.2, 0.5], restless: [0.4, 1.1] }, build: sporeplume,
})
again('sporecannon', {
  poster: 8, height: [0.7, 1.9],
  genes: { barrels: [3, 11, 7, 'Barrels', 'shape'], fat: [0.68, 1.35, 1, 'Bore', 'shape'], splay: [0.5, 1.7, 1, 'Splay', 'shape'], throb: [0.2, 0.5], tempo: [0.2, 0.5], spark: [0.1, 0.4], run: [0.4, 0.8], shy: [0.3, 1], snap: [0.6, 1], restless: [0.4, 1.1] }, build: sporecannon,
})
again('vegfennel', {
  poster: 7, height: [0.9, 2.2],
  genes: { sheaths: [5, 10, 8, 'Sheaths', 'shape'], bulb: [0.7, 1.35, 1, 'Bulb', 'shape'], longBulb: [0.7, 1.45, 1, 'Long bulb', 'shape'], stalk: [0.65, 1.25, 1, 'Stalks', 'shape'], umbels: [1, 9, 5, 'Umbels', 'tips'], spread: [0.4, 1.7, 0.95, 'Spread of the stalks', 'shape'], mist: [0.85, 1.25, 1.05, 'Mist', 'cover'], umbel: [0.8, 1.2, 1, 'Umbels', 'tips'], run: [0.2, 0.6], spark: [0.2, 0.5], restless: [0.4, 1] }, build: vegfennel,
})
again('bmtruffle', {
  poster: 6, height: [0.45, 1.05], palettes: ['Bruised plum', 'Copper dusk', 'Sulphur vent', 'Verdigris', 'Night orchid', 'Blood moon', 'Deep lagoon', 'Ultraviolet'],
  genes: { halves: [1, 3.49, 2, 'Pieces', 'shape'], small: [0.5, 1, 0.72, 'Size of the others', 'shape'], lieBack: [0.05, 1.5, 0.3, 'Lies back', 'shape'], young: [0, 6, 3, 'Young ones', 'shape'], lamps: [4, 9, 6, 'Lamps', 'tips'], run: [0.3, 0.6], spark: [0.2, 0.5], signal: [0.15, 0.4], restless: [0.4, 1] }, build: bmtruffle,
})
apart('sporenebuloid', 'cloudglobe', { name: 'Cloudglobes', nouns: ['globe', 'cloud', 'storm', 'veil', 'nebula'], echo: 'a storm in a glass', about: 'Skin of glass, torn in a dozen places, and a cloud of lit spores that has never noticed it could leave. A few do leak out below, and that is how there come to be more.',
  poster: 7,
  genes: { hover: [0.5, 0.95], roam: [0.2, 0.6], long: [0.7, 1.45, 1, 'Long or flat', 'shape'], arms: [1, 6, 3, 'Arms of the cloud', 'shape'], thick: [0.85, 1.15, 1, 'Thickness of the cloud', 'cover'], wind: [0.2, 1.6, 0.9, 'Winding', 'shape'], shards: [4, 10, 6, 'Pieces of skin', 'shape'], breath: [0.1, 0.4], spark: [0.3, 0.6], run: [0, 0.4], restless: [0.5, 1.2] }, build: sporenebuloid,
})
again('fruitwatermelon', {
  poster: 4, height: [0.6, 1.4], palettes: ['Mango shade', 'Verdigris', 'Toxic lime', 'Ember reef', 'Copper dusk', 'Kelp forge', 'Deep lagoon'],
  genes: { fruitSize: [0.92, 1.08, 1, 'Fruit size', 'tips'], long: [0.95, 1.75, 1.22, 'Long fruit', 'tips'], long2: [0.9, 1.7, 1.3, 'Length of the second', 'tips'], second: [0.3, 0.82, 0.56, 'Size of the second', 'tips'], third: [0, 1, 0.4, 'A third', 'tips'], gape: [0.6, 1.5, 1, 'How far it has burst', 'tips'], run: [0.2, 0.5], spark: [0.1, 0.4], restless: [0.3, 0.9] }, build: fruitwatermelon,
})
apart('capillaryfan', 'arteryfan', { before: 3, name: 'Arteryfans', nouns: ['artery', 'fan', 'vessel', 'lace', 'branch'], echo: 'gorgonian sea fans, and a map of the blood', about: 'Vessels that part, and part again, all in one plane, set square to the current. No two of them ever cross. At the end of every one there is a small mouth, which is what it is all for.',
  poster: 5, palettes: ['Blood moon', 'Ember reef', 'Ultraviolet', 'Bruised plum', 'Mango shade', 'Coral noon', 'Cobalt fire'],
  genes: { bore: [0.9, 1.2, 1.05, 'Width of the vessels', 'shape'], fan: [1.0, 2.05, 1.8, 'Spread of the fan', 'shape'], tall: [0, 1, 0.3, 'Tall', 'shape'], lobes: [2, 5, 3, 'Lobes', 'shape'], clefts: [0, 0.55, 0.2, 'Clefts', 'shape'], throb: [0.4, 0.8], tempo: [0.35, 0.7], run: [0.6, 1], signal: [0.35, 0.7], train: [1.5, 3], sharp: [0.3, 0.7], shy: [0.2, 0.8], restless: [0.3, 0.9] }, build: capillaryfan,
})
again('rafflesiacrater', {
  poster: 4, palettes: ['Blood moon', 'Ember reef', 'Bruised plum', 'Mango shade', 'Verdigris', 'Copper dusk', 'Night orchid'],
  genes: { petals: [4, 8, 5, 'Petals', 'shape'], petal: [0.75, 1.35, 1, 'Petal length', 'shape'], warts: [0.65, 1.7, 1, 'Wart size', 'cover'], spikes: [0.8, 1.2, 1, 'Spikes', 'tips'], lookUp: [0.4, 1.05, 0.72, 'Tilt to the light', 'shape'], throb: [0.1, 0.35], tempo: [0.12, 0.35], spark: [0.1, 0.4], ring: [0.1, 0.5], run: [0.1, 0.4], shy: [-0.6, 0.4], restless: [0.3, 0.9] }, build: rafflesiacrater,
})
apart('nervecoral', 'ladderhelix', { before: 3, name: 'Ladderhelixes', nouns: ['ladder', 'helix', 'rung', 'spiral', 'twist'], echo: 'the double helix, at the size of a coral', about: 'Two rails that wind round one another with rungs between them, one rail warm and one cold. Where it branches it comes undone and puts a new half to each side. Polyps sit along the rails.',
  poster: 4,
  genes: { turns: [1.3, 3.6, 2.3, 'Turns', 'shape'], wide: [0.65, 1.4, 1, 'Width of the ladder', 'shape'], bow: [0, 1, 0.4, 'Bow', 'shape'], arms: [1, 7], run: [0.5, 0.9], signal: [0.2, 0.6], train: [2, 4], spark: [0, 0.3], shy: [0.2, 0.8], restless: [0.4, 1.1] }, build: nervecoral,
})
again('sfwalllung', {
  poster: 2, height: [0.9, 2.2],
  genes: { lobes: [1, 4.49, 2, 'Lungs', 'shape'], uneven: [0.55, 1.15, 1, 'Uneven', 'shape'], pleats: [6, 13, 9, 'Pleats', 'shape'], full: [0.75, 1.2, 1, 'Full of air', 'shape'], breath: [0.75, 1], throb: [0.35, 0.6], tempo: [0.18, 0.35], train: [0.6, 1.2], signal: [0.2, 0.4], run: [0.3, 0.7], restless: [0.4, 1], shy: [0.15, 0.7] }, build: sfwalllung,
})
apart('bleedingheart', 'glassheart', { name: 'Glasshearts', nouns: ['heart', 'locket', 'drop', 'pendant', 'glass'], echo: 'bleeding hearts, blown in glass', about: 'Arched stems hung with hearts of clear glass, the largest nearest the root. In each hangs a lit drop that has been about to fall for as long as anybody has watched.',
  poster: 6, height: [0.8, 2],
  genes: { arches: [1, 5, 3, 'Arches', 'shape'], even: [0, 1, 0.6, 'Even heights', 'shape'], reach: [0.6, 1.35], hearts: [3, 6, 5, 'Hearts on an arch', 'tips'], heartSize: [0.85, 1.35, 1.05, 'Heart size', 'tips'], leaves: [9, 14, 12, 'Leaves', 'cover'], foliage: [0.85, 1.15, 1, 'Leaf size', 'cover'], throb: [0.15, 0.4], tempo: [0.2, 0.5], run: [0.3, 0.6], spark: [0.1, 0.4], restless: [0.4, 1.1] }, build: bleedingheart,
})
again('vegokra', {
  poster: 1, height: [1, 2.4],
  genes: { pods: [3, 10, 6, 'Horns', 'tips'], podSize: [0.75, 1.3, 1, 'Horn size', 'tips'], fat: [0.65, 1.6, 1, 'Fat horns', 'tips'], low: [0.15, 0.6, 0.3, 'Lowest branch', 'shape'], reach: [0.7, 1.7], leaves: [5, 8, 7, 'Leaves', 'cover'], foliage: [0.85, 1.15, 1, 'Leaf size', 'cover'], run: [0.35, 0.7], signal: [0.2, 0.5], spark: [0.1, 0.4], restless: [0.3, 0.9] }, build: vegokra,
})
apart('orbfield', 'shapeshoot', { name: 'Shapeshoots', nouns: ['shape', 'stack', 'column', 'solid', 'totem'], echo: 'nothing: geometry in leaf', about: 'A ball that becomes a cube that becomes a cone, all in one skin, and leaves at every change of mind. Smaller shapes hang off the sides until they are asked for.',
  poster: 4, height: [0.6, 2],
  genes: { columns: [1, 4, 3, 'Columns', 'shape'], turn: [0.3, 1.4, 0.8, 'Turn', 'shape'], run: [0.5, 0.9], signal: [0.2, 0.5], train: [1.5, 3], sharp: [0.2, 0.6], restless: [0.4, 1.1] }, build: orbfield,
})
again('cosziggurat', {
  poster: 7, palettes: ['Verdigris', 'Copper dusk', 'Deep lagoon', 'Sulphur vent', 'Night orchid', 'Jade smoke', 'Mango shade'],
  genes: { tiers_: [3, 8, 5, 'Steps', 'shape'], wide: [0.62, 1.3, 1, 'Width', 'shape'], trunk: [0.2, 0.52, 0.36, 'Trunk', 'shape'], steep: [0.45, 0.86, 0.8, 'Taper', 'shape'], dome: [0.6, 1.9, 0.95, 'Dome', 'shape'], grow_: [-1, 0.9, -0.5, 'Taller steps on top', 'shape'], green: [0.8, 1.2, 1, 'Growth on the steps', 'cover'], trunks: [6, 9, 8, 'Trunks', 'shape'], run: [0.5, 0.9], signal: [-0.6, -0.3], train: [2, 4], spark: [0, 0.3], restless: [0.3, 0.9] }, build: cosziggurat,
})
again('strapling', {
  poster: 2, height: [0.8, 1.9],
  genes: { bowl: [0.8, 1.35, 1, 'Saucer', 'shape'], ribbons: [3, 9, 6, 'Ribbons', 'shape'], lift: [0.55, 1.35, 1, 'Lift', 'shape'], twin: [0.5, 1.05, 0.85, 'Second leaf', 'shape'], reach: [0.7, 1.35], curl: [0.35, 1.7], cones: [1, 8, 5, 'Cones', 'tips'], cone: [0.9, 1.2, 1.05, 'Cone size', 'tips'], wave: [0.3, 0.7], tempo: [0.1, 0.25], run: [0.4, 0.8], signal: [0.15, 0.4], spark: [0.1, 0.4], restless: [0.5, 1.2] }, build: strapling,
})
again('diatomwheel', {
  poster: 6, height: [0.8, 2.2],
  genes: { wheel: [0.85, 1.12, 1.02, 'Wheel size', 'shape'], corners: [0, 4.49, 0, 'Corners', 'shape'], lobed: [0.2, 1.3, 0.8, 'Lobed', 'shape'], brood: [0, 3.49, 2, 'Small wheels', 'shape'], ring: [0.3, 0.7], run: [0.2, 0.6], spark: [0.2, 0.5], signal: [0.2, 0.5], restless: [0.4, 1] }, build: diatomwheel,
})
apart('fltigerlily', 'tigerturban', { name: 'Tigerturbans', nouns: ['tiger', 'turban', 'lily', 'flame', 'spot'], echo: 'tiger lilies', about: 'A leafy spire with nodding flowers at the top, the petals thrown right back and spotted, the stamens hanging out like tongues of a bell. The lowest opens first.',
  poster: 8, height: [0.9, 2.1],
  genes: { blooms: [2, 6, 5, 'Flowers', 'tips'], nod: [0, 1, 0.8, 'Nodding', 'tips'], from: [0.35, 0.85, 0.7, 'Lowest flower', 'shape'], leafSize: [0.6, 1.4, 1, 'Leaf length', 'cover'], tip: [0.85, 1.25, 1.02, 'Flower size', 'tips'], throwBack: [0.85, 1.12, 1, 'Petals thrown back', 'tips'], leafy: [0.45, 1.3, 1, 'Leaves', 'cover'], spark: [0.1, 0.4], run: [0.3, 0.7], ring: [0, 0.4], signal: [0.2, 0.5], restless: [0.4, 1.1] }, build: fltigerlily,
})
again('spicesaffron', {
  poster: 2, height: [0.4, 0.95], palettes: ['Night orchid', 'Ultraviolet', 'Bruised plum', 'Void bloom', 'Cobalt fire', 'Blood moon', 'Deep lagoon'],
  genes: { petals: [5, 9, 6, 'Petals', 'tips'], broad: [0.75, 1.25, 1, 'Broad petals', 'tips'], neck: [0.28, 0.55, 0.4, 'Neck', 'shape'], tip: [0.85, 1.2, 1, 'Flower size', 'tips'], open: [0.55, 1.2, 1, 'How open', 'tips'], threads: [0.65, 1.3, 1, 'Length of the threads', 'tips'], curl: [0.75, 1.25], second: [0, 1, 0.6, 'More flowers', 'tips'], run: [0.4, 0.8], signal: [0.3, 0.7], train: [1.5, 3], spark: [0.1, 0.4], restless: [0.5, 1.2] }, build: spicesaffron,
})
