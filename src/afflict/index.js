// Plants that burn, freeze and fall ill. No three.js. Loaded only when asked for: import from 'astrobotanyjs/afflict'.
export { afflict, beginAt } from './bake.js'
export { growthsOf, grownAt } from './growth.js'
export { AFFLICTIONS, matterOf, resolveKind, STRAINS, susceptible } from './kinds.js'
export { networkOf, patchAt } from './network.js'
export { createOutbreak, touchedBy } from './outbreak.js'
export { createAffliction, STATE } from './sim.js'
export { curlLeaf, grainAt, LOOK, paintSkin } from './skin.js'
