// The door to the leaves for the Studio's worker: one function and nothing else, so its built site can leave the library behind this out of
// the first download and fetch it when a plant first wears a leaf (ON_CALL in tools/split.mjs). Elsewhere loadLeaves() opens it.
import { swapLeaves } from './swap.js'
/** grow() calls this through HOOKS.leaf for a genome with a `leaf`. */
export function wearLeaves(ctx, m) { return swapLeaves(ctx, m) }
