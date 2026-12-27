// What the thirteen abstract plants of src/families/remake-e.js share: ways of growing that neighbouring seeds never share, painted
// metal, roots, leaves that sprout from anything, and the direction visitors stand in. Limbs, pods and threads come from remake-b-kit.js.
import { frond } from './deep-kit.js'
import { add, blend, chance, clamp, cross, curve, dot, fbm3, feeler, frame, frames, lerp, mad, mix, mul, n3, norm, OUTLINES, ramp, rich, ROLE, rotate, runners, shade, smooth, sub, surface, TAU, trunk, tube, UP, blade } from './remake-b-kit.js'
import { hue, shades } from './remake-a-kit.js'
export * from './remake-b-kit.js'
export { frond, hue, shades }
export const FACE = norm([0.479, 0, 0.878]), SIDE = cross(UP, FACE)
/** A frame that stands upright and looks at the visitor, turned by a (radians) about up. */
export const facer = (o, a = 0) => { const z = rotate(FACE, UP, a); return { o, x: cross(UP, z), y: UP, z } }
/** Which of n ways of growing this seed has. Neighbouring seeds walk through them; the dial `way` picks one (0: its own). */
export const wayOf = (ctx, n) => { const w = Math.round(ctx.g.way ?? 0); if (w >= 1) return Math.min(n, w) - 1; const s = +ctx.genome.seed; return Number.isFinite(s) ? ((Math.round(s) - 1) % n + n) % n : Math.floor(ctx.fork('way').rng.next() * n) }
export const WAY = n => [0, 0, 0, 'How it grew (0 its own)', 'shape', 0, n]

/** Polished metal, painted: a dark ground, a bright low horizon, a sky. tint: its colour; sky: colour of what it mirrors; n the normal; rough 0 mirror .. 1 dull. */
export function metal(tint, sky = [0.8, 0.88, 1], { rough = 0.15, dark = 0.05 } = {}) {
  return (n, wave = 0) => {
    const y = n[1] + wave * 0.18 + 0.28 * (n[0] * FACE[0] + n[2] * FACE[2]), low = smooth(-0.75, -0.2, y) * smooth(0.12, -0.12, y), line = Math.exp(-(((y - 0.2) / (0.1 + rough * 0.2)) ** 2)), up = smooth(0.32, 1, y), side = n[0] * SIDE[0] + n[2] * SIDE[2] + wave * 0.08, lamp = smooth(-0.75, 0, n[1]) * (exp(-(((side - 0.42) / (0.1 + rough * 0.2)) ** 2)) + 0.55 * exp(-(((side + 0.66) / (0.07 + rough * 0.2)) ** 2))) // a window to the right, a narrow one to the left
    const v = [0, 1, 2].map(i => tint[i] * (dark + 0.3 * low + 0.6 * line + 0.5 * up + 0.7 * lamp) + sky[i] * (0.15 * line * line + 0.42 * up * up + 0.6 * lamp * lamp) * (1 - rough * 0.6))
    return v.map(x => clamp(x))
  }
}
/** Roots that go out from a foot and into the ground, bark in relief, lit in the cracks when lit > 0. */
export function footing(ctx, m, r, { n = 6, long = 0.3, thick = null, a = ctx.pal.base, b = ctx.pal.stem, lit = 0, at = [0, 0, 0], high = 0.6 } = {}) {
  const c = ramp([hue(a, 0.2), hue(b, 0.42), hue(b, 0.55)]); runners(ctx, m, r, { n, long, thick: thick ?? r * 0.42, at, high, ink: t => c(0.3 + 0.6 * t), lit: lit ? t => lit * smooth(0.2, 1, t) : null })
}
/** A leaf that grows from p along d, its face towards `up`. c0, c1: midrib-dark and rim colours. */
export function leaf(ctx, m, p, d, L, { up = UP, W = L * 0.24, c0, c1, bend = 0.7, on, phase = 0, shape = OUTLINES.lance, lit = 0.25, glow = ctx.pal.glow, wave = 0.05, cup = 0.3, nu = 6, nv = 9, relief = null, skin = [0.65, 0.4, 0], flex = 0.14 } = {}) {
  d = norm(d); let z = sub(up, mul(d, dot(up, d))); if (Math.hypot(...z) < 1e-3) z = [1, 0, 0.2]; z = norm(z)
  blade(ctx, m, { o: p, x: cross(d, z), y: d, z }, L, W, { shape, bend, cup, wave, nu, nv, relief: relief ?? ((x, v) => 0.5 * Math.cos(v * 34 - Math.abs(x) * 5) * (1 - Math.abs(x)) - Math.exp(-((x / 0.12) ** 2))), deep: 0.09, skin, flex, phase, on, glow, ink: (x, v, e) => blend(c0, c1, clamp(0.25 + 0.55 * Math.abs(x) + 0.3 * v + 0.15 * e)), lit: (x, v) => lit * Math.exp(-((x / 0.13) ** 2)) * (1 - 0.6 * v) + lit * smooth(0.82, 1, Math.abs(x)) })
}
/** Points of a smooth line, evenly many. */
export const line = (pts, n = 24) => curve(pts, n)
export const flat2 = (F, x, y, z = 0) => add(F.o, add(mul(F.x, x), add(mul(F.y, y), mul(F.z, z))))
export const { sin, cos, abs, max, min, PI, exp, hypot, round, floor, sqrt } = Math
