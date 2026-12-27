// What plants bleed, and how it behaves. Free of three.js; src/three/fluids.js draws it.
export { LIQUIDS, LIQUID_IDS, liquidOf, beadOf, speedOf, meet } from './liquids.js'
export { bloodOf, bloodScores } from './blood.js'
export { createBleeding, woundsOf, MOST as BLEED_LIMITS } from './sim.js'
