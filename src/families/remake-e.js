// Second editions of the thirteen abstract plants that let the library down: ideas from mathematics, physics and sound, drawn again as
// things that grew. Same ids, names and seeds' colours; `edition: 2` asks for them (see editions.js). The drawings are in
// src/parts/remake-e-*.js. Each has several ways of growing, and neighbouring seeds never share one: the dial `way` picks.
import { remake } from './editions.js'
import { WAY } from '../parts/remake-e-kit.js'
import * as A from '../parts/remake-e-1.js'
import * as B from '../parts/remake-e-2.js'
import * as C from '../parts/remake-e-3.js'
import * as D from '../parts/remake-e-4.js'
import * as E from '../parts/remake-e-5.js'

/** Nothing that swells or swallows what is drawn here, and no skins or thorns on top. */
const calm = { breath: [0, 0.15], beat: [0, 0], throb: [0, 0], restless: [0.3, 0.9], shy: [0.1, 0.6], wave: [0, 0.2], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], iridescence: [0, 0], wet: [0, 0], thorns: [0, 0], plating: [0, 0], fruit: [0, 0], run: [0.4, 0.8], signal: [0.2, 0.5], train: [1.5, 3.5], spark: [0, 0.3] }
const again = (id, ways, { build, genes, ...def }) => remake(id, { skins: { plain: 1 }, form: { single: 1 }, ...def, genes: { ...calm, way: WAY(ways), ...genes }, build(ctx, m) { ctx.lit = 0.6 + 0.4 * ctx.lit; build(ctx, m) } })

again('cospenrose', 6, { poster: 4, build: A.penrose, genes: { arms: [5, 8, 6, 'Roots', 'shape'], girth_: [0.085, 0.115, 0.1, 'Thickness of the bars', 'shape'], sprout: [0.35, 1, 0.65, 'New growth', 'cover'], veins: [0, 0.3] } })
again('phyferrocrown', 6, { poster: 5, build: A.diadem, genes: { spikes: [0.7, 1.3, 1, 'Strength of the field', 'shape'], run: [0.5, 0.9], spark: [0.2, 0.5] } })
again('phytuningfork', 6, { poster: 4, build: A.forkwood, genes: { arms: [5, 8, 6, 'Roots', 'shape'], girth_: [0.8, 1.25, 1, 'Thickness', 'shape'], sound: [2, 5, 3, 'Threads of sound', 'light'], run: [0.5, 0.9], signal: [0.4, 0.8] } })
again('physoapcluster', 6, { poster: 4, build: B.plateau, genes: { bubbles: [0.85, 1.15, 1, 'Size of the bubbles', 'shape'], seedlings: [0.4, 1, 0.7, 'Seedlings inside', 'cover'], breath: [0.1, 0.3], ring: [0.2, 0.5] } })
again('coscryogeyser', 6, { poster: 6, build: B.geyser, genes: { jets: [15, 26, 20, 'Jets', 'shape'], icicles: [0.6, 1.4, 1, 'Icicles', 'shape'], ferns: [0.7, 1.4, 1, 'Frost ferns', 'cover'], run: [0.6, 1], signal: [0.3, 0.7], spark: [0.1, 0.4], restless: [0.2, 0.6] } })
again('zeppelincanopy', 6, { poster: 5, build: B.airship, genes: { hover: [0.45, 0.9], roam: [0.15, 0.55], gores: [11, 16, 13, 'Gores', 'shape'], vines: [6, 12, 9, 'Hanging vines', 'cover'], breath: [0, 0], run: [0.35, 0.85], spark: [0.2, 0.6], ring: [0.2, 0.5], restless: [0.5, 1.1] } })
again('shelltotem', 7, { poster: 2, build: C.totem, genes: { sides: [5, 8.49, 7, 'Sides', 'shape'], wide: [0.85, 1.15, 1, 'Width', 'shape'], crust: [0.3, 1.2, 0.8, 'Barnacles', 'cover'], run: [0.5, 0.9], ring: [0.1, 0.4] } })
again('helixshell', 7, { poster: 7, build: C.conches, genes: { size_: [0.88, 1.12, 1, 'Size of the conches', 'shape'], run: [0.6, 1], signal: [0.3, 0.7], train: [2.5, 6] } })
again('starurchin', 7, { poster: 5, build: C.spinestar, genes: { spines: [0.75, 1.25, 1, 'Length of the spines', 'shape'], feet: [0.2, 1, 0.6, 'Tube feet', 'cover'], run: [0.4, 0.8], spark: [0.2, 0.5], bristle: [0.2, 0.7] } })
again('gourdstar', 7, { poster: 2, build: D.ribgourd, genes: { ribs_: [7, 11.49, 9, 'Ribs', 'shape'], size_: [0.9, 1.1, 1, 'Size of the gourds', 'shape'], flowers: [0.3, 1, 0.7, 'Flowers', 'tips'], run: [0.3, 0.7] } })
again('surfrenchhorn', 6, { poster: 2, build: D.hornbloom, genes: { leaves: [0.7, 1.3, 1, 'Leaves', 'cover'], run: [0.6, 1], signal: [0.3, 0.7], ring: [0.1, 0.4] } })
again('sfmandalalichen', 7, { poster: 6, build: E.mandala, genes: { fold: [6, 10.49, 8, 'Symmetry', 'shape'], size_: [0.9, 1.08, 1, 'Size', 'shape'], cups: [0.5, 1.3, 1, 'Fruiting cups', 'cover'], ring: [0.4, 0.8], run: [0.2, 0.5], iridescence: [0, 0.2] } })
again('kinxmiurafan', 7, { poster: 1, build: E.miura, genes: { pleats: [18, 26, 22, 'Pleats', 'shape'], size_: [0.9, 1.08, 1, 'Size of the fans', 'shape'], shut: [0.5, 1], snap: [0.4, 0.8], wave: [0.2, 0.5], run: [0.4, 0.9], restless: [0.5, 1.2] } })
