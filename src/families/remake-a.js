// Second editions of the thirty plants that a strict look at all families scored lowest (numbers 1 to 30 of that list). They keep their
// ids, names and seeds' colours; `edition: 2` in a genome asks for them (see editions.js). The drawings are in src/parts/remake-a-*.js.
import { remake } from './editions.js'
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
const calm = { breath: [0, 0.15], beat: [0, 0], throb: [0, 0], restless: [0.05, 0.35], shy: [0, 0.6], wave: [0, 0.2],
  molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0], thorns: [0, 0], fruit: [0, 0] } // these skins would paint over what is drawn here
const again = (id, def) => remake(id, { skins: { plain: 1 }, ...def, genes: { ...calm, ...def.genes }, build(ctx, m) { ctx.lit = 0.6 + 0.4 * ctx.lit; def.build(ctx, m) } })

again('cosmonolith', {
  poster: 3, palettes: ['Void bloom', 'Cobalt fire', 'Verdigris', 'Copper dusk', 'Night orchid', 'Deep lagoon'],
  genes: { gates: [2, 3, 3, 'Gates', 'shape'], wide: [0.68, 0.88, 0.78, 'Width', 'shape'], nest: [0.8, 0.88, 0.84, 'Fit', 'shape'], turn: [0.25, 0.6, 0.4, 'Turn of each gate', 'shape'], tilt: [0.04, 0.24, 0.13, 'Tilt', 'shape'], run: [0.4, 0.8], spark: [0.1, 0.4], signal: [0.15, 0.4], breath: [0, 0] }, build: cosmonolith,
})
again('caltrop', {
  poster: 2, height: [0.3, 0.9],
  genes: { runners: [5, 7, 6, 'Runners', 'shape'], reach: [1, 1.2, 1.1, 'Reach of the runners', 'shape'], burrSize: [0.85, 1.15, 1, 'Burr size', 'tips'], burrs: [0.2, 1, 0.6, 'Fallen burrs', 'tips'], leafy: [0.3, 1, 0.6, 'Leaves', 'cover'], blooms: [0, 1, 0.5, 'Flowers', 'tips'], run: [0.4, 0.8], spark: [0, 0.3], signal: [0.2, 0.5], train: [1.5, 3] }, build: caltrop,
})
again('thermalsail', {
  poster: 1, form: { single: 1 },
  genes: { hover: [0.55, 1], roam: [0.35, 0.8], span: [0.85, 1.1, 1, 'Span', 'shape'], beatUp: [0.35, 1.1, 0.75, 'Lift of the wings', 'shape'], curl: [0.3, 1.2, 0.8, 'Curl of the tips', 'shape'], tail: [0.8, 1.25, 1, 'Tail', 'shape'], trail: [0.2, 1, 0.5, 'Hang of the tail', 'shape'], wave: [0.4, 0.8], run: [0.4, 0.8], signal: [0.2, 0.5], train: [1.5, 3], veins: [0.3, 0.7] }, build: thermalsail,
})
again('veglotusroot', {
  poster: 1, height: [0.8, 1.9],
  genes: { root: [0.9, 1.12, 1, 'Root', 'shape'], chambers: [7, 9, 8, 'Chambers', 'shape'], pads: [2, 3, 3, 'Pads', 'cover'], padSize: [0.85, 1.12, 1, 'Pad size', 'cover'], ring: [0, 0.4], run: [0.4, 0.8], signal: [0.15, 0.4], restless: [0.1, 0.4] }, build: veglotusroot,
})
again('vacuolepad', {
  poster: 1, palettes: ['Hot spring', 'Ultraviolet', 'Sea glass', 'Copper dusk', 'Toxic lime', 'Coral noon', 'Cobalt fire'],
  genes: { split: [0, 1, 0.5, 'How far it has divided', 'shape'], breath: [0.05, 0.3], ring: [0.2, 0.6], run: [0.2, 0.6], spark: [0.2, 0.5], restless: [0.3, 0.8] }, build: vacuolepad,
})
again('amoebabloom', {
  poster: 1, palettes: ['Hot spring', 'Ultraviolet', 'Sea glass', 'Copper dusk', 'Toxic lime', 'Coral noon', 'Cobalt fire'],
  genes: { feet: [6, 9, 8, 'Feet', 'shape'], reachers: [2, 3, 3, 'Feeling arms', 'shape'], breath: [0.05, 0.3], run: [0.4, 0.8], spark: [0.1, 0.4], signal: [0.2, 0.5], restless: [0.3, 0.8] }, build: amoebabloom,
})
again('sporeshell', {
  poster: 1, palettes: ['Ember reef', 'Blood moon', 'Glacier vein', 'Cobalt fire', 'Copper dusk', 'Verdigris', 'Night orchid'],
  genes: { eggs: [4, 6, 5, 'Eggs', 'shape'], cracked: [0.6, 1.1, 0.9, 'Cracks', 'shape'], sprout: [0.8, 1.15, 1, 'What hatched', 'shape'], run: [0.1, 0.3], spark: [0.2, 0.5], throb: [0.1, 0.35], tempo: [0.15, 0.4], restless: [0.2, 0.6] }, build: sporeshell,
})
again('cochleaspire', {
  poster: 1,
  genes: { turns: [3, 4.2, 3.6, 'Turns', 'shape'], sense: [0.7, 1], shy: [0.4, 1.2], ripple: [0.5, 1], run: [0.4, 0.8], signal: [0.3, 0.7], train: [2, 5], restless: [0.1, 0.4] }, build: cochleaspire,
})
again('ribbonsteppe', {
  poster: 1, height: [0.9, 2],
  genes: { dense: [0.85, 1.15, 1, 'Blades', 'cover'], breaker: [0.6, 1.1, 0.9, 'Curl of the wave', 'shape'], twist: [0.4, 1.1, 0.8, 'Twist of the ribbons', 'shape'], wave: [0.4, 0.8], run: [0.4, 0.8], signal: [0.25, 0.6], train: [1, 2.5], restless: [0.1, 0.4] }, build: ribbonsteppe,
})
again('tendrilmat', {
  poster: 1, height: [0.45, 1.1],
  genes: { rows: [9, 12, 11, 'Rows', 'shape'], roll: [0.55, 1, 0.85, 'Rolled edge', 'shape'], run: [0.5, 0.9], dots: [0.2, 0.6], sense: [0.6, 1], ripple: [0.4, 0.9], signal: [0.2, 0.5], restless: [0.1, 0.4] }, build: tendrilmat,
})
again('kelpprairie', {
  poster: 1, height: [1.1, 2.8],
  genes: { blades: [8, 13, 10, 'Blades', 'shape'], wide: [0.85, 1.25, 1.05, 'Blade width', 'shape'], ruffle: [0.6, 1.1, 0.85, 'Ruffle', 'shape'], bow: [0.6, 1.2, 0.9, 'Bow of the tips', 'shape'], floats: [0.6, 1.2, 1, 'Floats', 'tips'], wave: [0.5, 1], run: [0.5, 0.9], signal: [0.2, 0.5], train: [1, 2.5], restless: [0.2, 0.5] }, build: kelpprairie,
})
again('velvetsward', {
  poster: 1, height: [0.35, 0.9],
  genes: { cushions: [6, 9, 7, 'Cushions', 'shape'], pile: [0.85, 1.1, 1, 'Pile', 'cover'], wave: [0.4, 0.9], run: [0.3, 0.6], signal: [0.15, 0.4], train: [1, 2], shy: [0.2, 0.8], ripple: [0.35, 0.85] }, build: velvetsward,
})
again('sporeplume', {
  poster: 1, height: [1, 2.6],
  genes: { plumes: [6, 9, 7, 'Plumes', 'tips'], plume: [0.9, 1.25, 1.05, 'Plume size', 'tips'], full: [0.85, 1.15, 1, 'Fullness', 'tips'], bow: [0.6, 1.4, 1, 'Bow', 'shape'], spark: [0.2, 0.5], wave: [0.3, 0.7], run: [0.3, 0.6], signal: [0.2, 0.5], restless: [0.2, 0.6] }, build: sporeplume,
})
again('sporecannon', {
  poster: 1, height: [0.7, 1.9],
  genes: { barrels: [5, 8, 7, 'Barrels', 'shape'], throb: [0.2, 0.5], tempo: [0.2, 0.5], spark: [0.1, 0.4], run: [0.4, 0.8], shy: [0.3, 1], snap: [0.6, 1], restless: [0.2, 0.6] }, build: sporecannon,
})
again('vegfennel', {
  poster: 1, height: [0.9, 2.2],
  genes: { sheaths: [7, 9, 8, 'Sheaths', 'shape'], bulb: [0.9, 1.15, 1, 'Bulb', 'shape'], spread: [0.7, 1.2, 0.95, 'Spread of the stalks', 'shape'], mist: [0.85, 1.25, 1.05, 'Mist', 'cover'], umbel: [0.8, 1.2, 1, 'Umbels', 'tips'], run: [0.2, 0.6], spark: [0.2, 0.5], restless: [0.2, 0.5] }, build: vegfennel,
})
again('bmtruffle', {
  poster: 1, height: [0.45, 1.05], palettes: ['Bruised plum', 'Copper dusk', 'Sulphur vent', 'Verdigris', 'Night orchid', 'Blood moon', 'Deep lagoon', 'Ultraviolet'],
  genes: { young: [2, 3, 3, 'Young ones', 'shape'], lamps: [4, 9, 6, 'Lamps', 'tips'], run: [0.3, 0.6], spark: [0.2, 0.5], signal: [0.15, 0.4], restless: [0.2, 0.5] }, build: bmtruffle,
})
again('sporenebuloid', {
  poster: 1,
  genes: { hover: [0.5, 0.95], roam: [0.2, 0.6], arms: [2, 4, 3, 'Arms of the cloud', 'shape'], thick: [0.85, 1.15, 1, 'Thickness of the cloud', 'cover'], wind: [0.6, 1.2, 0.9, 'Winding', 'shape'], shards: [5, 8, 6, 'Pieces of skin', 'shape'], breath: [0.1, 0.4], spark: [0.3, 0.6], run: [0, 0.4], restless: [0.3, 0.8] }, build: sporenebuloid,
})
again('fruitwatermelon', {
  poster: 1, height: [0.6, 1.4], palettes: ['Mango shade', 'Verdigris', 'Toxic lime', 'Ember reef', 'Copper dusk', 'Kelp forge', 'Deep lagoon'],
  genes: { fruitSize: [0.92, 1.08, 1, 'Fruit size', 'tips'], run: [0.2, 0.5], spark: [0.1, 0.4], restless: [0.1, 0.4] }, build: fruitwatermelon,
})
again('capillaryfan', {
  poster: 1, palettes: ['Blood moon', 'Ember reef', 'Ultraviolet', 'Bruised plum', 'Mango shade', 'Coral noon', 'Cobalt fire'],
  genes: { bore: [0.9, 1.2, 1.05, 'Width of the vessels', 'shape'], throb: [0.4, 0.8], tempo: [0.35, 0.7], run: [0.6, 1], signal: [0.35, 0.7], train: [1.5, 3], sharp: [0.3, 0.7], shy: [0.2, 0.8], restless: [0.1, 0.4] }, build: capillaryfan,
})
again('rafflesiacrater', {
  poster: 1, palettes: ['Blood moon', 'Ember reef', 'Bruised plum', 'Mango shade', 'Verdigris', 'Copper dusk', 'Night orchid'],
  genes: { petal: [0.92, 1.12, 1, 'Petal length', 'shape'], spikes: [0.8, 1.2, 1, 'Spikes', 'tips'], lookUp: [0.55, 0.85, 0.72, 'Tilt to the light', 'shape'], throb: [0.1, 0.35], tempo: [0.12, 0.35], spark: [0.1, 0.4], ring: [0.1, 0.5], run: [0.1, 0.4], shy: [-0.6, 0.4], restless: [0.1, 0.4] }, build: rafflesiacrater,
})
again('nervecoral', {
  poster: 1,
  genes: { turns: [1.9, 2.8, 2.3, 'Turns', 'shape'], wide: [0.9, 1.15, 1, 'Width of the ladder', 'shape'], arms: [3, 5], run: [0.5, 0.9], signal: [0.2, 0.6], train: [2, 4], spark: [0, 0.3], shy: [0.2, 0.8], restless: [0.2, 0.6] }, build: nervecoral,
})
again('sfwalllung', {
  poster: 1, height: [0.9, 2.2],
  genes: { pleats: [8, 11, 9, 'Pleats', 'shape'], full: [0.9, 1.12, 1, 'Full of air', 'shape'], breath: [0.75, 1], throb: [0.35, 0.6], tempo: [0.18, 0.35], train: [0.6, 1.2], signal: [0.2, 0.4], run: [0.3, 0.7], restless: [0.2, 0.5], shy: [0.15, 0.7] }, build: sfwalllung,
})
again('bleedingheart', {
  poster: 1, height: [0.8, 2],
  genes: { arches: [2, 3, 3, 'Arches', 'shape'], reach: [0.85, 1.15], hearts: [4, 5, 5, 'Hearts on an arch', 'tips'], heartSize: [0.92, 1.15, 1.05, 'Heart size', 'tips'], leaves: [9, 14, 12, 'Leaves', 'cover'], foliage: [0.85, 1.15, 1, 'Leaf size', 'cover'], throb: [0.15, 0.4], tempo: [0.2, 0.5], run: [0.3, 0.6], spark: [0.1, 0.4], restless: [0.2, 0.6] }, build: bleedingheart,
})
again('vegokra', {
  poster: 1, height: [1, 2.4],
  genes: { pods: [5, 8, 6, 'Horns', 'tips'], podSize: [0.9, 1.15, 1, 'Horn size', 'tips'], reach: [0.9, 1.3], leaves: [5, 8, 7, 'Leaves', 'cover'], foliage: [0.85, 1.15, 1, 'Leaf size', 'cover'], run: [0.35, 0.7], signal: [0.2, 0.5], spark: [0.1, 0.4], restless: [0.1, 0.4] }, build: vegokra,
})
again('orbfield', {
  poster: 1, height: [0.6, 2],
  genes: { columns: [2, 4, 3, 'Columns', 'shape'], turn: [0.3, 1.4, 0.8, 'Turn', 'shape'], run: [0.5, 0.9], signal: [0.2, 0.5], train: [1.5, 3], sharp: [0.2, 0.6], restless: [0.2, 0.6] }, build: orbfield,
})
again('cosziggurat', {
  poster: 1, palettes: ['Verdigris', 'Copper dusk', 'Deep lagoon', 'Sulphur vent', 'Night orchid', 'Jade smoke', 'Mango shade'],
  genes: { tiers_: [4, 6, 5, 'Steps', 'shape'], wide: [0.92, 1.1, 1, 'Width', 'shape'], green: [0.8, 1.2, 1, 'Growth on the steps', 'cover'], trunks: [6, 9, 8, 'Trunks', 'shape'], run: [0.5, 0.9], signal: [-0.6, -0.3], train: [2, 4], spark: [0, 0.3], restless: [0.1, 0.4] }, build: cosziggurat,
})
again('strapling', {
  poster: 1, height: [0.8, 1.9],
  genes: { bowl: [0.9, 1.1, 1, 'Saucer', 'shape'], ribbons: [5, 8, 6, 'Ribbons', 'shape'], reach: [0.88, 1.12], curl: [0.8, 1.3], cones: [4, 6, 5, 'Cones', 'tips'], cone: [0.9, 1.2, 1.05, 'Cone size', 'tips'], wave: [0.3, 0.7], tempo: [0.1, 0.25], run: [0.4, 0.8], signal: [0.15, 0.4], spark: [0.1, 0.4], restless: [0.3, 0.8] }, build: strapling,
})
again('diatomwheel', {
  poster: 1, height: [0.8, 2.2],
  genes: { wheel: [0.95, 1.1, 1.02, 'Wheel size', 'shape'], brood: [1, 3, 2, 'Small wheels', 'shape'], ring: [0.3, 0.7], run: [0.2, 0.6], spark: [0.2, 0.5], signal: [0.2, 0.5], restless: [0.2, 0.5] }, build: diatomwheel,
})
again('fltigerlily', {
  poster: 1, height: [0.9, 2.1],
  genes: { blooms: [4, 6, 5, 'Flowers', 'tips'], tip: [0.92, 1.12, 1.02, 'Flower size', 'tips'], throwBack: [0.85, 1.12, 1, 'Petals thrown back', 'tips'], leafy: [0.8, 1.2, 1, 'Leaves', 'cover'], spark: [0.1, 0.4], run: [0.3, 0.7], ring: [0, 0.4], signal: [0.2, 0.5], restless: [0.2, 0.6] }, build: fltigerlily,
})
again('spicesaffron', {
  poster: 1, height: [0.4, 0.95], palettes: ['Night orchid', 'Ultraviolet', 'Bruised plum', 'Void bloom', 'Cobalt fire', 'Blood moon', 'Deep lagoon'],
  genes: { tip: [0.92, 1.1, 1, 'Flower size', 'tips'], open: [0.85, 1.15, 1, 'How open', 'tips'], threads: [0.9, 1.15, 1, 'Length of the threads', 'tips'], curl: [0.75, 1.25], second: [0, 1, 0.6, 'More flowers', 'tips'], run: [0.4, 0.8], signal: [0.3, 0.7], train: [1.5, 3], spark: [0.1, 0.4], restless: [0.3, 0.8] }, build: spicesaffron,
})
