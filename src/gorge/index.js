// An alien gorge, or a reef, from one seed. Nothing here needs three.js; src/three/gorge.js draws it.
export { gorgePlan, joinPlans, LAKE, LOOKS, looksOf, planOf } from './plan.js'
export { createLight } from './light.js'
export { growRock, lobes, mossAt } from './rock.js'
export { growFillers, FILLERS } from './flora.js'
export { DEEP_HABITS, HABITS, lampsOf, matrixOf, nearestOf, plantGorge, surfaceSites } from './place.js'
export { cupTuft, fanTuft, fingerTuft, mossSites, mossTuft, polypTuft } from './moss.js'
export { GUSTS, gustAt } from './gusts.js'
export { fallOf, fallSheet } from './fall.js'
export { createPilot, flightOf, poseAt } from './flight.js'
export { createSight, gridOf } from './sight.js'
export { BIG, plantsFor, GORGE_QUALITY, gorgeInSteps, growCarpets, growSkins, transfers, viewAt } from './scene.js'
import { grow } from '../grow.js'
import '../families/index.js'
import { bigPlants as inSteps, gorgeInSteps } from './scene.js'
const onTheSpot = steps => { let r = steps.next(); while (!r.done) { let d = null; try { d = grow(r.value.genome, r.value.options) } catch { /* it stands without this one */ } r = steps.next(d) } return r.value }
/** bigPlants(plan, rock, { quality, triangles, hero }) -> the large plants of a place, as sets like plantGorge's. */
export const bigPlants = (plan, rock, options) => onTheSpot(inSteps(plan, rock, options))
/** growGorge({ seed, look, liquid, medium, quality }) -> everything a renderer needs, as plain data and typed arrays. For a worker: some seconds. */
export const growGorge = (options = {}, say = () => {}) => onTheSpot(gorgeInSteps(options, say))
