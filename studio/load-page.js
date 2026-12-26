// The page's half of the built site (see tools/split.mjs). Plants grow in the workers, so the page carries no plant code: grow()
// here is a stand-in until an export that grows its own levels of detail fetches the worker's core.
let real = null
export const grow = (genome, options) => { if (!real) throw new Error('Plants grow in the worker: wrap this in growing() from studio/load.js'); return real(genome, options) }
export const stock = {}
export async function growing(run) { const core = await import('split:core'); real = core.grow; return core.growing(run) }
