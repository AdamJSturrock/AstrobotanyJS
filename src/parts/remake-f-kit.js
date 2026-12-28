// What the second drawings of twenty-four more abstract plants share (src/families/remake-f.js): barked limbs in the colours of the palette, basal
// leaves, crystals, a skin of opal, and rows of small leaves along a line. The rest comes from remake-d-kit.js.
import { abs, add, barkOf, blade, blend, chance, clamp, cos, cross, even, exp, facing, feeler, GOLDEN, lerp, mix, mul, norm, OUTLINES, PI, ramp, rich, round, runners, shade, sin, smooth, still, trunk, UP } from './remake-d-kit.js'
import { crystal, facets } from './geology-kit.js'
import { cells } from '../core/noise.js'
export * from './remake-d-kit.js'
export { cells, crystal, facets }

/** The wood of a plant: its colours, how far it gives at a height, and limb(points, r): a barked, lit limb. -> { ink, up, limb, foot } */
export function woodOf(ctx, m, { give = 0.35, ridges = 6, wind = 1.6, scale = 1.5, lit = 0.65, from = 'stem', dark = 0.24 } = {}) {
  const { pal, height: H } = ctx, ink = ramp([shade(rich(pal.base, dark, 1.3), 0.85), rich(pal[from], 0.4, 1.3), rich(pal.top, 0.56, 1.3)]), bark = barkOf(ctx.fork('bark').rng.range(0, 40), { ridges, wind, scale: scale / H }), up = y => give * clamp(y / H) ** 1.5
  /** flare: how much wider it is at its foot, end: its width at the tip (a share), base: flex of what it grows from. */
  const limb = (pts, r, { n = 34, end = 0.45, flare = 0.9, sides = 20, base = 0, depth = 0.22, swell = null, h = bark, cap = 'round', skin = [0.15, 0.42, 0], ink: own = ink, lit: L = lit, rows = null, tint = null } = {}) => {
    const P = even(pts, n), flex = t => Math.max(base, up(P[round(clamp(t) * n)][1])); const T = trunk(ctx, m, P, { r: t => r * (mix(1.1, end, t) + flare * exp(-t * 11)) * (swell ? swell(t) : 1), h, depth, sides, rows: rows ?? round(n * 1.7), ink: own, tint, lit: (e, t) => L * smooth(0.16, 0.01, e) * (0.3 + 0.7 * t), flex, skin, cap })
    return { P, T, on: t => ({ flex: flex(t), phase: 0.3 }), p: t => P[round(clamp(t) * n)], end: P.at(-1), dir: norm([0, 1, 2].map(k => P.at(-1)[k] - P.at(-3)[k])), last: { flex: flex(1), phase: 0.3 } }
  }
  return { ink, up, bark, limb, foot: (r, long, thick, at = [0, 0, 0], n = 7) => runners(ctx, m, r, { n, long, thick, ink: t => ink(0.45 - 0.35 * t), at }) }
}
/** Leaves in a rosette round p. ink(t): base to tip, edge: colour of the margin. */
export function rosette(ctx, m, p, n, L, { ink, edge = null, wide = 0.15, lift = 0.95, bend = 1.0, shape = OUTLINES.lance, start = 1, ribs = 8, on = still, shrink = 0.55, r = 0.1, wave = 0 } = {}) {
  for (let i = 0; i < n; i++) { const a = i * GOLDEN + start, e = [cos(a), 0, sin(a)], l = L * mix(1, shrink, i / n); blade(ctx, m, facing(add(p, mul(e, L * r)), norm(add(e, [0, mix(lift * 0.8, lift * 1.5, i / n), 0])), add(UP, mul(e, -0.55))), l, l * wide, { shape, bend, cup: 0.4, wave, relief: (x, v) => 0.55 * abs(sin((v * ribs - abs(x) * 1.2) * PI)) - smooth(0.14, 0, abs(x)), deep: 0.12, nu: 6, nv: 12, ink: (x, v, q) => edge ? blend(ink(0.3 + 0.5 * v + 0.15 * q), edge, 0.55 * smooth(0.6, 1, abs(x))) : ink(0.3 + 0.6 * v + 0.15 * q), lit: (x, v) => 0.45 * smooth(0.14, 0, abs(x)) * (1 - 0.5 * v) + 0.2 * smooth(0.85, 1, v), on, flex: 0.14, phase: chance(i, 3) }) }
}
/** A crystal on p along d, r half as wide as it is, l long. look(t, edge, face) sets ink, skin and glow. on: what it sits on. */
export function gem(ctx, m, p, d, r, l, look, { habit = 'quartz', on = still, rows = 1, glass = false, bevel = 0.1, key = 0, hint = null, part = null, broken = 0 } = {}) {
  const rng = ctx.fork('gem' + key).rng, F = facing(p, d, hint ?? [chance(key, 1) - 0.5, 0.2, chance(key, 2) - 0.5]); m.bind(on.flex, on.phase); facets(m, crystal(habit, rng, l / r, broken), F, r, look, { rows, bevel, glass, skip: habit === 'double' ? '' : 'base', root: part, safe: true })
}
/** Play of colour: a point's own patch of an opal, one colour to a grain, and how near its border it is. list: the colours. -> [colour, edge 0..1] */
export const opal = (x, y, z, list) => { const [a, b, id] = cells(x, y, z), k = Math.floor(id * 997) % list.length; return [list[k], smooth(0.02, 0.16, b - a)] }
/** A plant that floats or spins as a whole: what sits on it trails only a little behind, or it would come off its rim. k: how much of its trailing is left. */
export const stiff = (m, k = 0.1) => { for (let i = 0; i < m.n; i++) m.skinA[i * 4 + 3] *= k }
