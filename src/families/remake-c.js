// Second editions of the abstract plants that named a law or a machine and did not show it (docs: src/families/editions.js). Same ids and
// names, new drawings in src/parts/remake-c-*.js. Genes here take the place of the first edition's.
import { remake } from './editions.js'
import * as A from '../parts/remake-c-1.js'
import * as B from '../parts/remake-c-2.js'

/** Dials that would paint over, or hang things on, what is drawn here; and a quiet body unless a plant says otherwise. */
const calm = { breath: [0, 0.15], beat: [0, 0], throb: [0, 0], restless: [0.4, 1], shy: [0, 0.6], wave: [0, 0.2], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0], thorns: [0, 0], fruit: [0, 0], plating: [0, 0], iridescence: [0, 0] }
const again = (id, { build, ...def }) => remake(id, { skins: { plain: 1 }, ...def, genes: { ...calm, ...def.genes }, build(ctx, m) { ctx.lit = 0.65 + 0.35 * ctx.lit; build(ctx, m) } })

again('phyplasmabush', {
  poster: 1, build: A.phyplasmabush, genes: { horns: [2, 7, 4, 'Horns', 'shape'], spread_: [0.14, 0.42, 0.28, 'How far they part', 'shape'], stout: [0.75, 1.35, 1, 'Stoutness', 'shape'], arcs: [2, 5, 4, 'Arcs', 'light'], run: [0.3, 0.6], spark: [0.4, 0.8], signal: [0.6, 1.2], train: [2, 5], sharp: [0.3, 0.7] },
})
again('phyarcfern', {
  poster: 1, build: A.phyarcfern, genes: { fronds: [4, 9, 7, 'Fronds', 'shape'], open: [0.25, 0.95, 0.55, 'How open', 'shape'], arch: [0.4, 1.5, 0.9, 'Arch', 'shape'], leafy: [0.8, 1.15, 1, 'Leaflets', 'cover'], wide: [0.75, 1.25, 1, 'Leaflet length', 'cover'], curls: [1, 5, 3, 'Young fronds', 'shape'], sparks: [0.4, 1, 0.7, 'Sparks that leap', 'light'], run: [0.5, 0.9], spark: [0.2, 0.5], signal: [0.5, 1], train: [2, 4], sharp: [0.4, 0.8] },
})
again('phynodewheel', {
  poster: 1, build: A.phynodewheel, genes: { petals: [3, 9, 6, 'Waves round the wheel', 'shape'], rings: [2, 4, 3, 'Waves across it', 'shape'], second: [0, 1, 0.5, 'Kind of overtone', 'shape'], mixed: [0, 1, 0.4, 'Overtone', 'shape'], lobed: [0.2, 2, 1, 'Lobed rim', 'shape'], size: [0.85, 1.12, 1, 'Wheel size', 'shape'], crown: [0.5, 1.2, 0.9, 'Leaves of the rim', 'cover'], run: [0, 0.3], ring: [0.3, 0.7], spark: [0.2, 0.5], signal: [0.3, 0.7], restless: [0.8, 1.5] },
})
again('phycoronatree', {
  poster: 1, build: A.phycoronatree, genes: { ends: [70, 125, 100, 'Twigs', 'shape'], boughs: [3, 6, 4, 'Boughs', 'shape'], trunk: [0.26, 0.46, 0.36, 'Trunk', 'shape'], broad: [0.7, 1.35, 1, 'Broad crown', 'shape'], stout: [0.8, 1.3, 1, 'Stoutness', 'shape'], leafy: [0.5, 1.1, 0.8, 'Leaves', 'cover'], corona: [0.65, 1.3, 1, 'Corona', 'light'], run: [0.3, 0.7], spark: [0.2, 0.5], signal: [0.3, 0.8], train: [1, 3] },
})
again('orbcluster', {
  poster: 1, build: B.orbcluster, palettes: ['Royal rot', 'Bruised plum', 'Copper dusk', 'Sulphur vent', 'Night orchid', 'Verdigris', 'Ember reef'],
  genes: { nests: [2, 7, 5, 'Nests', 'shape'], lobes: [3, 9, 6, 'Sides of the lip', 'shape'], sharp_: [0.9, 3, 1.6, 'Roundness of the sides', 'shape'], shapely: [0.5, 1, 0.8, 'How far it shows', 'shape'], tall: [0.75, 1.6, 1.1, 'Depth of the nests', 'shape'], size: [0.85, 1.12, 1, 'Nest size', 'shape'], raise: [0.2, 2.2, 1, 'Raised', 'shape'], stalked: [0, 1, 0.5, 'On stalks', 'shape'], twist: [0, 0.8, 0.3, 'Twist', 'shape'], heap: [0.75, 1.15, 1, 'Pearls', 'tips'], leap: [0.4, 1.4, 1, 'Pearls sprung', 'tips'], spark: [0.1, 0.4], run: [0.2, 0.5], signal: [0.2, 0.5] },
})
again('hexacoral', {
  poster: 1, build: B.hexacoral, genes: { habit: [0, 3.99, 0, 'Dome, group, towers, stairs', 'shape'], cell: [0.85, 1.25, 1, 'Cell size', 'shape'], awake: [0.45, 1, 0.75, 'Polyps out', 'tips'], run: [0.1, 0.4], spark: [0.3, 0.6], ring: [0.3, 0.7], wave: [0.3, 0.7], signal: [0.2, 0.5], restless: [0.6, 1.3] },
})
again('sfbulbbush', {
  poster: 1, build: B.sfbulbbush, genes: { habit: [0, 3.99, 0, 'Dome, pair, column, three', 'shape'], many: [0.75, 1.15, 1, 'Lamps', 'tips'], reach_: [0.7, 1.4, 1, 'Reach', 'tips'], lift_: [-0.4, 1.3, 0.7, 'Held up or hanging', 'tips'], bulb: [0.8, 1.35, 1, 'Lamp size', 'tips'], ring: [0.2, 0.6], spark: [0.2, 0.5], run: [0.2, 0.5], wave: [0.4, 0.9], signal: [0.2, 0.5], restless: [0.7, 1.4] },
})
again('sfanchorpod', {
  poster: 1, build: B.sfanchorpod, genes: { pods: [1, 3, 2, 'Bags', 'shape'], size: [0.85, 1.2, 1, 'Bag size', 'shape'], tall: [0.75, 1.35, 1, 'Long or flat', 'shape'], guys: [3, 6, 4, 'Guy ropes', 'shape'], blades: [6, 13, 9, 'Blades', 'cover'], stream: [0.7, 1.3, 1, 'Length of the blades', 'cover'], breath: [0.1, 0.3], run: [0.5, 0.9], signal: [0.3, 0.7], train: [1.5, 3], restless: [0.5, 1.1] },
})
again('bivalveflora', {
  poster: 1, build: B.bivalveflora, genes: { clams: [1, 5, 3, 'Clams', 'shape'], flutes: [4, 8, 6, 'Flutes', 'shape'], gape: [0.75, 1.5, 1.1, 'Gape', 'shape'], fan: [0.75, 1.12, 1, 'Broad fan', 'shape'], deep: [0.75, 1.35, 1, 'Depth', 'shape'], stem_: [0.22, 0.48, 0.34, 'Stem', 'shape'], pearl: [0.8, 1.25, 1, 'Pearl', 'tips'], breath: [0.05, 0.25], ring: [0.2, 0.6], run: [0.2, 0.5], spark: [0.2, 0.5], wave: [0.3, 0.7], restless: [0.5, 1.1] },
})
