// Families of team carnivore: plants that hunt. See docs/CONTRACTS.md.
// Each one either snaps shut when you touch it (positive shyness, shut) or comes at you (negative shyness leans it in).
import { defineFamily } from './registry.js'
import { TRAP } from '../parts/carnivore.js'
import { snaptrap } from '../parts/carnivore-trap.js'

const SKINS = { plain: 4, mottled: 3, spotted: 1, marbled: 2 }
const BOG = ['Blood moon', 'Toxic lime', 'Verdigris', 'Kelp forge', 'Royal rot', 'Bruised plum', 'Night orchid', 'Ember reef', 'Copper dusk', 'Mango shade', 'Jade smoke', 'Sulphur vent']

defineFamily({
  id: 'flytrap', name: 'Snaptraps', habitat: 'mire', echo: 'Venus flytraps',
  about: 'Rosettes of hinged jaw-leaves on winged stalks, teeth of light along every rim and a lure pulsing in every mouth. Touch one and it slams shut, then takes its time to open again.',
  height: [0.3, 1.3], palettes: BOG, skins: SKINS, nouns: ['trap', 'snap', 'jaw', 'clasp', 'gin'],
  genes: { arms: [7, 13, 10, 'Jaw-leaves', 'shape'], tipSize: [0.85, 1.2], spread: [0.3, 1], lean: [0, 0.5], ...TRAP, spark: [0.4, 0.9], throb: [0, 0.3], tempo: [0.3, 0.7], run: [0, 0.4], ring: [0, 0], breath: [0, 0.2], beat: [0, 0], wave: [0, 0], restless: [0.1, 0.4] },
  build: snaptrap,
})
