// Second editions of the thirty plants that a strict look at all families scored lowest (numbers 1 to 30 of that list). They keep their
// ids, names and seeds' colours; `edition: 2` in a genome asks for them (see editions.js). The drawings are in src/parts/remake-a-*.js.
import { remake } from './editions.js'
import { caltrop, cosmonolith } from '../parts/remake-a-1.js'
import { thermalsail, veglotusroot } from '../parts/remake-a-2.js'
import { amoebabloom, vacuolepad } from '../parts/remake-a-cell.js'
import { cochleaspire, sporeshell } from '../parts/remake-a-egg.js'
import { kelpprairie, ribbonsteppe, sporeplume, tendrilmat, velvetsward } from '../parts/remake-a-grass.js'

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
