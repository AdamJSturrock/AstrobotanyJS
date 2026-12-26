// In the built site a family or part whose code is not here yet has a stand-in that says so. Every one touched is written down as
// well as thrown, because some plants carry on without a part that fails (src/parts/nest.js, src/engines/chimera.js), and a plant
// that grew without one is the wrong plant.
export const missing = new Set()
export const lack = at => { missing.add(at); throw Object.assign(new Error('This part of a plant is still to be fetched'), { missing: [at] }) }
/** Files whose functions the core calls by name, by chunk number, once they are here. */
export const called = new Map()
