// Second editions of the plants the review placed 31st to 60th from the bottom (docs: src/families/editions.js). Same ids, same names,
// new drawings: the builds are in src/parts/remake-b-*.js. Genes here take the place of the first edition's.
import { remake } from './editions.js'
import * as A from '../parts/remake-b-1.js'

remake('orbitring', { poster: 101, build: A.orbitring, genes: { arms: [3, 4, 3, 'Rings', 'shape'], hover: [0.45, 0.9], spin: [0.25, 0.6], roam: [0.1, 0.4], ring: [0.6, 1], run: [0.4, 0.9], spark: [0.3, 0.7], beat: [0, 0], restless: [0.1, 0.4], shy: [0.2, 0.8] } })
remake('foldsponge', { poster: 101, build: A.foldsponge, genes: { spread: [0, 1, 0.5, 'Barrels', 'shape'], tipSize: [0.85, 1.25], maze: [0, 1, 0.5, 'Fineness of the maze', 'shape'], breath: [0.2, 0.5], ring: [0.25, 0.85], run: [0.4, 0.9], throb: [0.1, 0.4], shy: [0.15, 0.75], beat: [0, 0] } })
remake('cossupernova', { poster: 101, build: A.cossupernova, genes: { tipSize: [0.9, 1.15], torn: [0, 1, 0.5, 'How torn', 'shape'], run: [0.45, 0.95], ring: [0.35, 0.9], spark: [0.3, 0.85], veins: [0, 0.4], signal: [0.2, 0.7], train: [1.5, 3.5], sharp: [0.45, 0.85], breath: [0.15, 0.45], beat: [0, 0.25], tempo: [0.15, 0.42], restless: [0.15, 0.55] } })
remake('abygullettrap', { poster: 101, build: A.abygullettrap, genes: { tipSize: [0.85, 1.15], arms: [5, 8, 6, 'Arms on the ground', 'shape'], lean: [0, 1], breath: [0.15, 0.5], beat: [0, 0.2], throb: [0.15, 0.5], restless: [0.3, 0.9], run: [0.6, 1], signal: [-0.6, -0.25], train: [1, 2.5], ring: [0.2, 0.6], spark: [0.1, 0.4], shy: [0.3, 1], shut: [0.4, 1], snap: [0.6, 1] } })
remake('fruitpassionfruit', { poster: 101, build: A.fruitpassionfruit, height: [1.3, 3], genes: { girth: [0.016, 0.024], spread: [0, 1], crop: [0.3, 1, 0.7, 'Fruit', 'fruit'], fruitSize: [0.9, 1.2, 1, 'Fruit size', 'fruit'], ring: [0.55, 1], spark: [0.35, 0.85], run: [0.3, 0.75], signal: [0.2, 0.55], train: [2, 4.5], beat: [0, 0], restless: [0.3, 0.8] } })
