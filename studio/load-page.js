// The page's half of the built site (see tools/split.mjs). Plants grow in the workers, so the page carries no plant code: grow()
// here is a stand-in until an export that grows its own levels of detail fetches the worker's core.
import { said } from '../src/families/index.js'
let real = null, coming = null
export const grow = (genome, options) => { if (!real) throw new Error('Plants grow in the worker: wrap this in growing() from studio/load.js'); return real(genome, options) }
export const stock = {}
export async function growing(run) { const core = await import('split:core'); real = core.grow; return core.growing(run) }
/** Once every family's description is here. Asked for after the first plant; what reads them (hybrids, names, voices) waits for it. */
export const words = () => coming ??= import('./load-words.js').then(() => {}, () => { coming = null })
/** A plant from the worker brings its own family's: [id, about, echo]. */
export const tell = words => { if (words && !said.has(words[0])) said.set(words[0], words.slice(1)) }
