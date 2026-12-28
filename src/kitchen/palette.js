// Small colour and number helpers of the kitchen.
import { clamp, mix, norm, smooth, TAU, GOLDEN, add } from '../core/math.js'
import { blend, ramp, tune } from '../core/color.js'
export const { sin, cos, abs, PI, min, max, round, floor } = Math
export const ramp3 = (a, b, c) => ramp([a, b, c]), bloomRamp = c => ramp([tune(c, -0.2, 1.1), c, tune(c, 0.2, 0.7)])
export { aim, flat, UP } from '../parts/spice-kit.js'
export { add, blend, clamp, GOLDEN, mix, norm, smooth, TAU, tune }
