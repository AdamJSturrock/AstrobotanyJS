// The door to the leaf library. Nothing else in the library imports the leaves, so a page that never asks for them never fetches them.
import { HOOKS } from '../genome.js'
let ready = null
/** await loadLeaves() -> the module of src/leaf/index.js. After it, grow({ ..., leaf: 'moonstera' }) works, in this thread. */
export const loadLeaves = () => ready ??= import('./index.js').then(m => { HOOKS.leaf = m.swapLeaves; return m }, e => { ready = null; throw e })
