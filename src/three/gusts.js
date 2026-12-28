// Gusts for a whole scene (a swell, under water). One field moves everything in it: gustNode(point) is the push at a place in the world.
//   useGusts(true)                 plants made from now on feel it, on top of their own wind; useGusts(false) and nothing of it is built
//   world.gusts.strength.value     how hard, 0..1.5; also dir, speed, swell
import { gusts, gustNode as push } from './gust-dials.js'
import { world } from './material.js'
export { gusts }
export const gustNode = (p, t = world.time) => push(p, t)
/** Switch it on or off for plants made after this call. Those already standing keep what they were made with until setAge() or a new mesh. */
export function useGusts(on = true, { strength = 1, swell } = {}) { world.breezy = !!on; gusts.strength.value = on ? strength : 0; if (swell !== undefined) gusts.swell.value = swell; return gusts }
