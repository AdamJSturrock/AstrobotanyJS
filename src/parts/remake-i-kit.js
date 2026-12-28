// What the second drawings of remake-i share, over remake-h-kit.js: a lit core, a cord pulled tight, and ways for a whole body to turn, sink or swell.
import { FR, PI, TAU, UP, abs, add, blend, clamp, cos, dot, exp, hose, inks, lerp, lump, max, mix, mul, norm, sin, smooth, sub } from './remake-h-kit.js'
export * from './remake-h-kit.js'

/** What is alive in it: a small banded thing that shines. */
export const core = (ctx, m, c, r, { on, light, hot, bands = 11, tall = 1, nu = 28, nv = 20, axis = UP } = {}) => lump(ctx, m, c, r, { on, axis, tall, part: false, nu, nv, relief: d => 1 + 0.06 * abs(sin(d[1] * bands)), paint: d => { const w = abs(sin(d[1] * bands)); m.skin(0.7, 1, 0.3).ink(blend(light(0.97), hot, 0.45 * w), 1).glow(ctx.pal.glow, (1 - 0.3 * w) * ctx.lit) } })
/** A cord from a to b, r thick, with light running in it. */
export const cord = (ctx, m, a, b, r, { ink, lit = 0.4, n = 8, sides = 5, on, sag = 0, knots = 0 } = {}) => hose(ctx, m, Array.from({ length: n }, (_, i) => { const t = i / (n - 1), p = lerp(a, b, t); return sag ? add(p, [0, -sag * 4 * t * (1 - t), 0]) : p }), t => r * (1 + 0.6 * abs(t * 2 - 1) ** 6 + (knots ? 0.7 * smooth(0.8, 1, abs(sin(t * PI * knots))) : 0)), { sides, on, ink, lit: t => lit * (0.6 + 0.4 * sin(t * 30)) })
/** Moves of a whole body. Turn it about the upright by a(y), draw it in or out by k(y), and set its heights to h(y). */
export const wring = (a, k = () => 1, h = y => y) => p => { const y = p[1], c = cos(a(y)), s = sin(a(y)), q = k(y); return [(p[0] * c + p[2] * s) * q, h(y), (p[2] * c - p[0] * s) * q] }
/** Colours of a film of oil, by its thickness. */
export const oil = (pal, t) => { const k = [0, 2.1, 4.2].map(o => 0.5 + 0.5 * cos(t * TAU + o)); return blend(blend(pal.glow, pal.glow2, 0.5 + 0.5 * sin(t * 4)), k, 0.45) }
