// What sits at the end of a stem. ORGANS[name](ctx, mesh, frame, size, tip): grow along +y of the frame, `size` is the radius in metres.
// ctx.rng is already forked for this one organ and bind() is already set to the stem's sway.
import { add, dirToLocal, GOLDEN, mad, mix, mul, norm, TAU } from '../core/math.js'
import { PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { crown, crownOptions } from './crown.js'

export const ORGANS = {
  /** Shared options per plant, so every head on one tree is the same species of head. */
  crown(ctx, m, f, R) { crown(ctx, m, f, R, ctx.once('crown', rng => crownOptions(rng, ctx.g, ctx.family.crown))) },
  beads(ctx, m, f, R) {
    m.at(f, R).skin(0.6, 0.7); const n = ctx.count(16)
    spiral(n, (i, q, a) => { const b = (1 - q) * Math.PI / 2, d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; turned(m, mul(d, 0.45), d, 0.2 * ctx.rng.range(0.8, 1.2), PROFILES.ball, { sides: ctx.sides(8), paint: v => m.flex(0.05, 1, i * 0.1).ink(ctx.pal.nubAt(0.3 + v * 0.7), 0.6 + 0.4 * v).glow(ctx.pal.glow2, 0.5 * ctx.lit) }) }); m.at()
  },
}
