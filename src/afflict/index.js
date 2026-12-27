// Plants that burn, freeze and fall ill. No three.js. Loaded only when asked for: import from 'astrobotanyjs/afflict'.
import { grow } from '../grow.js'
import { afflictMesh } from './bake.js'

/** afflict(genome | meshData, options) -> new mesh data with the affliction baked in: see afflictMesh() in bake.js. detail, triangles: as for grow(). */
export const afflict = (what, { detail = 1, triangles = 0, ...options } = {}) => what?.position ? afflictMesh(what, options) : grow(what, { detail, triangles, afflict: options })
export { afflictMesh, beginAt } from './bake.js'
export { growthsOf, grownAt } from './growth.js'
export { AFFLICTIONS, matterOf, resolveKind, STRAINS, susceptible } from './kinds.js'
export { networkOf, patchAt } from './network.js'
export { createOutbreak, touchedBy } from './outbreak.js'
export { createAffliction, STATE } from './sim.js'
export { curlLeaf, grainAt, LOOK, paintSkin } from './skin.js'
