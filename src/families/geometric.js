// Families of team geometric: plants built from exact shapes. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import '../parts/angular.js'
import { cubebloom } from '../parts/geometric-crystal.js'

defineFamily({
  id: 'cubebloom', poster: 43, name: 'Cubeblooms', habitat: 'dryland', echo: 'bismuth and pyrite',
  about: 'Hopper cubes grown on hopper cubes at right angles, every face a stepped pit with a light at the bottom. From the highest pits, arms of cubelets curl out and taste the air.',
  height: [0.4, 3.2], skins: { plain: 1 }, roots: { none: 3, web: 1 }, nouns: ['cube', 'hopper', 'stair', 'block', 'crystal'],
  genes: { cubes: [0, 1, 0.6, 'Cubes', 'shape'], pits: [0.7, 1.2, 1, 'Pit depth', 'shape'], twin: [0, 0.8, 0.3, 'Twinned cubes', 'shape'], burrs: [0, 1.5, 0.7, 'Burrs on the edges', 'shape'], crowns: [1.5, 4.5, 3, 'Arm crowns', 'tips'], tendrils: [4, 9], tendrilLength: [0.6, 1.4], curl: [0.4, 1.3],
    breath: [0, 0.3], beat: [0, 0.3], tempo: [0.15, 0.4], restless: [0.3, 1.2], run: [0.5, 1], signal: [0.2, 0.6], spark: [0.2, 0.7], sharp: [0.4, 0.9], ring: [0, 0], dots: [0, 0.4], veins: [0, 0] },
  build: cubebloom,
})
