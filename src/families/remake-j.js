// List j: twenty-four more drawn again, chosen at phone size for looking like an Earth plant, like something made, or like nothing much (docs: src/families/editions.js).
// All of them flesh: grown, wet, uneven, rooted or adrift, and no animals. Same ids, names and colours. Builds: src/parts/remake-j-*.js on remake-i-flesh.js.
import { remake as again } from './editions.js'
import * as A from '../parts/remake-j-1.js'

const calm = { fruit: [0, 0], thorns: [0, 0], plating: [0, 0], crystal: [0, 0], bubbly: [0, 0], molten: [0, 0], wet: [0, 0], frost: [0, 0], beat: [0, 0], throb: [0, 0], breath: [0, 0], run: [0.4, 0.9], signal: [0.4, 0.9], train: [1.5, 3], spark: [0.2, 0.6], ring: [0, 0.4], restless: [0.4, 1], shy: [0.3, 1] }
const remake = (id, over) => again(id, { ...over, genes: { ...calm, ...over.genes } }), pace = (a, b) => [a, b, (a + b) / 2, 'Pace of its folding', 'move']

remake('fleeceboll', { echo: 'dough that found the lid', about: 'Something soft that keeps rising, in a net of tight cords that does not. It comes through every mesh, pale and downy and a little warm, and the cords grow with it, never quite fast enough.',
  poster: 101, build: A.fleeceboll, height: [0.9, 2.4], genes: { hyper: pace(0.3, 0.6), meshes: [3.6, 5.4, 4.5, 'Meshes', 'shape'] } })
remake('cherrybush', { echo: 'nothing: a vessel that swallowed a necklace', about: 'One clear vessel, looped about itself until it stood up. A row of cherries goes round and round in it, and nobody has seen one arrive. Knuckles of root have hold of it where it hangs lowest.',
  poster: 101, build: A.cherrybush, height: [1, 2.8], genes: { hyper: pace(0.3, 0.6), cherries: [12, 19, 15, 'Cherries', 'shape'] } })
remake('jewelrind', { echo: 'a pomegranate, from the inside', about: 'A rind as thick as an arm, round rooms that opened by themselves. In every room the walls have come out in seeds, wet and lit, all looking inwards at a drop that has not made up its mind.',
  poster: 101, build: A.jewelrind, height: [1.2, 3.2], genes: { hyper: pace(0.25, 0.5), rooms: [5, 9, 7, 'Rooms', 'shape'] } })
remake('glimmercane', { echo: 'the northern lights', about: 'Northern lights that took root. A curtain of thin flesh hangs upwards in folds, brighter and brighter to its hem, and rays run up through it as if somebody walked behind with a lamp.',
  poster: 101, build: A.glimmercane, height: [1, 2.8], genes: { hyper: pace(0.3, 0.6), folds: [2.6, 4.4, 3.4, 'Folds', 'shape'] } })
