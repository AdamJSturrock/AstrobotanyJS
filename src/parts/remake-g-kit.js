// What the plants of src/families/remake-g.js share: a leaf with its veins, a head of petals in the golden angle, stems with a skin, and
// the numbers they are drawn with. Blades, vines, fur and light come from remake-a-kit.js, roots and sparks from remake-c-1.js.
import { abs, add, blade, blend, blend3, clamp, cos, cross, curve, dot, exp, floor, frame, FRONT, fuzz, GOLDEN, hue, hump, len, mad, max, min, mix, mul, noise, norm, PI, pow, ROLE, round, shades, sin, smooth, stand, sub, surface, TAU, vine as vineA, frames } from './remake-a-kit.js'
import { aimed, limbOf } from './remake-c-1.js'
import { lin2lab, oklch } from '../core/color.js'
import { ramp } from './spice-kit.js'
import { rootOf } from '../families/editions.js'
export * from './remake-a-kit.js'
export { aimed, discharge, limbOf, rootage, strike } from './remake-c-1.js'

/**
 * vine() of remake-a-kit.js, but what a stem sits on is asked by point (bind(i / n)), as whoever hangs a leaf on point i asks it. The tube itself
 * counts by length, and where points are not evenly spaced the two came out different: twigs slid along their stem while it grew.
 */
export function vine(ctx, m, pts, r, o = {}) {
  if (typeof o.bind !== 'function') return vineA(ctx, m, pts, r, o)
  const F = frames(pts), n = F.length - 1; let k = 0; return vineA(ctx, m, pts, r, { ...o, bind: t => { while (k > 0 && F[k].t > t) k--; while (k < n - 1 && F[k + 1].t < t) k++; const a = F[k].t, b = F[k + 1].t; return o.bind((k + (b > a ? clamp((t - a) / (b - a)) : 0)) / n) } })
}

export const UP = [0, 1, 0], ACROSS = [FRONT[2], 0, -FRONT[0]], front = Math.atan2(FRONT[2], FRONT[0])
/** A point laid out in the picture: x along it, y up, z towards whoever looks. */
export const lay = (x, y, z = 0) => [ACROSS[0] * x + FRONT[0] * z, y, ACROSS[2] * x + FRONT[2] * z]
/** 0..1 for whole i, never two alike near each other. */
export const q0 = i => (i * 0.618034) % 1
/** One habit of n for this plant: neighbouring seeds never grow the same one. A dial of -1 leaves it to the seed. */
export const habitOf = (ctx, n) => (ctx.g.habit >= 0 ? floor(ctx.g.habit) : abs(floor(Number(ctx.genome.seed) || 0) + rootOf(ctx.genome.family).length)) % n
export const low = ctx => ctx.detail < 0.4
const angle = c => { const [, a, b] = lin2lab(c); return Math.atan2(b, a) * 180 / PI }
/** The hue of c at lightness L with colour C of its own (OKLCH), so that a grey palette still gives a flower. */
export const vivid = (c, L, C = 0.17) => oklch(L, max(C, Math.hypot(...lin2lab(c).slice(1)) * 0.9), angle(c))
/** Dark to light along 0..1 in that hue. */
export const gems = (c, L0, L1, C = 0.17) => ramp([vivid(c, L0, C * 0.85), vivid(c, mix(L0, L1, 0.55), C), vivid(c, L1, C * 0.8)])
/** b, its hue turned until it stands at least `least` degrees from a's. */
export const apart = (a, b, least = 80) => { const h = angle(a), d = ((angle(b) - h + 540) % 360) - 180, [L, x, y] = lin2lab(b); return abs(d) >= least ? b : oklch(L, max(0.12, Math.hypot(x, y)), h + (d < 0 ? -least : least)) }
/** The colours a plant is drawn in, held to a lightness: dark wood, leaves, flesh, and two lights. */
export const tones = pal => ({ wood: shades(blend(pal.stem, pal.base, 0.45), 0.16, 0.48, 1.3), leafC: shades(blend(pal.top, pal.stem, 0.3), 0.24, 0.62, 1.45), flesh: shades(blend(pal.disc, pal.glow2, 0.35), 0.3, 0.72, 1.6), glow: hue(pal.glow, 0.8, 1.45), glow2: hue(pal.glow2, 0.8, 1.45), white: blend3(hue(pal.glow2, 0.93, 0.7), [1, 1, 1], 0.4) })

/** A leaf from o along y, its face towards `face`: a midrib, side veins that run to the edge, and an edge of its own colour. ink(v): its ground. */
export function leaf(ctx, m, o, y, face, L, { wide = 0.24, shape = null, curl = 0.8, cup = 0.4, ruffle = 0.04, waves = 3, twist = 0, side = 0, ink, vein, rim = vein, glow, lit = 0.4, edge = 0, sway = 0.14, phase = 0, bind = [0, 0.3], veins = 5, nu = 6, nv = 14, skin = [0.7, 0.6, 0], role = ROLE.LEAF, root = o, axis = null, stripes = 0 } = {}) {
  const from = m.n, w = shape ?? (v => sin(PI * clamp(0.06 + 0.93 * v) ** 0.85)), pos = blade(aimed(o, y, face), L, { w: v => wide * max(0, w(v)) + 0.002, curl, cup, ruffle, waves, twist, side, phase })
  stand(m, root, axis ?? norm(y), bind); surface(m, ctx.k(nu, 2), ctx.k(nv, 4), pos, { thin: true, paint: (u, v) => {
    const x = abs(u * 2 - 1), mid = hump(x, 0.16), run = stripes ? pow(0.5 + 0.5 * cos((u * 2 - 1) * stripes * PI), 6) * 0.7 : pow(0.5 + 0.5 * cos((v * veins - x * 0.8) * TAU), 8) * smooth(1, 0.5, x) * 0.8, k = clamp(max(mid, run) * (1 - 0.5 * v)), e = smooth(0.72, 1, x)
    m.flex(L * sway, v, phase).skin(...skin).ink(blend3(blend3(ink(v), vein, k * 0.75), rim, e * 0.7), mix(0.45, 1, smooth(0, 0.35, v)) * (1 - 0.12 * run)).glow(glow, clamp(lit * k + edge * e * (0.3 + 0.7 * v)) * ctx.lit)
  } }); m.markRole(from, role); return pos
}

/**
 * A head of n petals about c, each turned 137.5 degrees from the last, the inner ones upright. R: how far it reaches, open 0 (a bud) .. 1.
 * ink(t, v): colour, t 0 the innermost petal .. 1 the outermost.
 */
export function head(ctx, m, c, axis, R, n, { open = 0.7, wide = 0.27, curl = -0.5, ink, vein, rim, glow, lit = 0.25, edge = 0.4, bind, phase = 0, base = 0.1, stripes = 5, nu = 6, nv = 9, least = 0.6, shape, sway = 0.05, skin = [0.8, 0.5, 0], cup = 0.8 } = {}) {
  const f = frame(c, axis, FRONT); for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = i * GOLDEN + phase * TAU, out = add(mul(f.x, cos(a)), mul(f.z, sin(a))), el = mix(1.5, mix(1.25, 0.12, open), t ** 0.8), y = norm(add(mul(out, cos(el)), mul(f.y, sin(el))))
    leaf(ctx, m, add(mad(c, out, R * base * mix(0.5, 1, t)), mul(f.y, -R * base * 0.4 * t)), y, norm(add(mul(f.y, cos(el) + 0.05), mul(out, -sin(el)))), R * mix(least, 1, t ** 0.7), { wide, curl, cup, ruffle: 0.03, shape: shape ?? (v => sin(PI * clamp(0.12 + 0.87 * v) ** 0.95) ** 0.8), ink: v => ink(t, v), vein, rim, glow, lit, edge, sway, phase: (phase + t * 0.2) % 1, bind, nu, nv, stripes, skin, role: ROLE.FLOWER, root: c })
  }
  return f
}
/** Threads that stand in the middle of a flower, a lit grain on each. */
export function threads(ctx, m, f, n, r, L, { ink, tip, glow, bind, lean = 0.5, size = 0.07, phase = 0 }) {
  for (let i = 0; i < n; i++) { const a = i * GOLDEN, k = Math.sqrt((i + 0.5) / n), out = add(mul(f.x, cos(a)), mul(f.z, sin(a))), p = mad(f.o, out, r * k), d = norm(add(f.y, mul(out, lean * k))), e = mad(p, d, L * (0.85 + 0.3 * q0(i))); vine(ctx, m, [p, mad(mad(p, d, L * 0.5), f.y, L * 0.05), e], L * 0.025, { ink, sides: 3, bind, sway: L * 0.15, phase }); stand(m, p, f.y, bind); knob(m, e, L * size, () => m.flex(L * 0.15, 1, phase).skin(0.8, 0.7).ink(tip, 1).glow(glow, ctx.lit)) }
}
/** The smallest round thing there is: twenty faces, shaded as a ball. */
const G = (1 + Math.sqrt(5)) / 2, I12 = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(norm), T20 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
export function knob(m, p, r, brush, tall = 1) { m.thin(false); const b = I12.map(d => { brush(d); return m.v(p[0] + d[0] * r, p[1] + d[1] * r * tall, p[2] + d[2] * r, ...d) }); for (const t of T20) m.tri(b[t[0]], b[t[1]], b[t[2]]) }
/** A hair or a thorn of three sides from p along d for L, thrown over by lean at its tip. The brush is set once a corner, brush(v): it moves as what it sits on does. */
export function spike(m, p, d, L, r, brush, lean = null) { m.thin(false); const f = frame(p, d), e = mad(mad(p, d, L), lean ?? d, lean ? L : 0), b = [0, 1, 2].map(i => { const a = i / 3 * TAU, n = add(mul(f.x, cos(a)), mul(f.z, sin(a))); brush(0); return m.v(...mad(p, n, r), ...n) }); brush(1); const t = m.v(...e, ...norm(d)); m.tri(b[0], t, b[1]); m.tri(b[1], t, b[2]); m.tri(b[2], t, b[0]) }
/** A stem with ridges that wind, light in the furrows between them. Returns its points; P: through these, already fine enough. */
export function bough(ctx, m, P, r, { ink, ridges = 4, wind = 5, deep = 0.13, lit = 0.4, glow, bind = [0, 0.3], sides = 12, depth = 0, phase = 0, cap = 'round', tint = null, gloss = 0.5 }) {
  const w = (a, t) => 0.5 + 0.5 * cos(a * ridges + t * wind + phase * TAU), B = typeof bind === 'function' ? bind : () => bind, R = typeof r === 'function' ? r : t => r * (1 - 0.6 * t)
  vine(ctx, m, P, R, { ink: (t, a) => { const c = ink(clamp(0.15 + 0.75 * w(a, t))); return tint ? tint(c, t, a) : c }, sides: max(sides, ridges * 3), stem: true, bind: B, section: (a, t) => 1 - deep + deep * 2 * w(a, t), light: (t, a) => lit * pow(1 - w(a, t), 7), glow, ao: (t, a) => 0.45 + 0.55 * w(a, t), cap, gloss })
  limbOf(m, P, R(0.4), t => B(t)[0], depth); return P
}
/** A tendril that winds up at its end like a watch spring. */
export function tendril(ctx, m, p, d, L, r, { ink, light = 0.3, glow, bind, coils = 2.2, side = 1, sway = 0.1, phase = 0 }) {
  const k = ctx.k(30, 10), P = [p]; d = norm(d); const ax = norm(cross(d, abs(d[1]) > 0.9 ? FRONT : UP)); let e = d; for (let j = 1; j <= k; j++) { const u = j / k, turn = u < 0.45 ? 0.25 * side : side * coils * 1.4 * (0.5 + u * 1.9); const a = turn * TAU / k, c = cos(a), s = sin(a), x = cross(ax, e); e = norm(add(mul(e, c), mul(x, s))); P.push(mad(P[j - 1], e, L / k * (1.25 - 0.75 * u))) }
  vine(ctx, m, P, t => r * (1 - 0.7 * t), { ink, sides: 5, bind, sway: L * sway, phase, light, glow }); return P
}
export { dot, exp, len, noise, sub, fuzz, round, min }
