// Second editions of the thirteen abstract plants that let the library down: ideas from mathematics, physics and sound, drawn again as
// things that grew. Same ids, names and seeds' colours; `edition: 2` asks for them (see editions.js). The drawings are in
// src/parts/remake-e-*.js. Each has several ways of growing, and neighbouring seeds never share one: the dial `way` picks.
import { remake } from './editions.js'
import { WAY } from '../parts/remake-e-kit.js'
import * as A from '../parts/remake-e-1.js'

/** Nothing that swells or swallows what is drawn here, and no skins or thorns on top. */
const calm = { breath: [0, 0.15], beat: [0, 0], throb: [0, 0], restless: [0.3, 0.9], shy: [0.1, 0.6], wave: [0, 0.2], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], iridescence: [0, 0], wet: [0, 0], thorns: [0, 0], plating: [0, 0], fruit: [0, 0], run: [0.4, 0.8], signal: [0.2, 0.5], train: [1.5, 3.5], spark: [0, 0.3] }
const again = (id, ways, { build, genes, ...def }) => remake(id, { skins: { plain: 1 }, form: { single: 1 }, poster: 101, ...def, genes: { ...calm, way: WAY(ways), ...genes }, build(ctx, m) { ctx.lit = 0.6 + 0.4 * ctx.lit; build(ctx, m) } })

again('cospenrose', 6, { build: A.penrose, genes: { arms: [5, 8, 6, 'Roots', 'shape'], girth_: [0.085, 0.115, 0.1, 'Thickness of the bars', 'shape'], sprout: [0.35, 1, 0.65, 'New growth', 'cover'], veins: [0, 0.3] } })
again('phyferrocrown', 6, { build: A.diadem, genes: { spikes: [0.7, 1.3, 1, 'Strength of the field', 'shape'], run: [0.5, 0.9], spark: [0.2, 0.5] } })
again('phytuningfork', 6, { build: A.forkwood, genes: { arms: [5, 8, 6, 'Roots', 'shape'], girth_: [0.8, 1.25, 1, 'Thickness', 'shape'], sound: [2, 5, 3, 'Threads of sound', 'light'], run: [0.5, 0.9], signal: [0.4, 0.8] } })
