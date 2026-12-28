// Flesh for the second drawings of remake-i: bodies that grew and were not built. Limbs run into one another, hollows are eaten out of them, veins
// crawl over them, and they carry what growing leaves behind: buds, scars, lips, dew. Nothing on them is quite round, straight or twice the same.
import { cells, noise } from '../core/noise.js'
import { implicit, limbField, smax, smin } from '../core/implicit.js'
import { FR, PI, TAU, UP, abs, add, blend, chance, clamp, cos, cross, dot, even, exp, facing, feeler, frame, hose, hypot, inks, lathe, lerp, lump, mad, max, min, mix, mul, norm, ramp, round, shade, sin, smooth, sqrt, sub } from './remake-i-kit.js'
export { cells, noise, smax, smin }

/** What a seed decides once: at(k) 0..1, by(a, b, k) between two, sign(k). */
export const lot = ctx => { const s = Number(ctx.genome.seed) || 0, at = k => chance(s * 7 + 3, k); return { at, by: (a, b, k) => mix(a, b, at(k)), sign: k => at(k) < 0.5 ? -1 : 1 } }

/**
 * One body. limbs: [points, r(t) or a number]; blend: how far they run together; carve(d, x, y, z) -> d changes the shape near the skin (hollows,
 * furrows, warts), or field(x, y, z) with box [min, max] is the whole of it. look(p, n) sets the brush. -> what crawls and sits on it.
 */
export function flesh(ctx, m, { limbs = [], blend: k = 0.8, carve = null, field = null, box = null, look, fine = 1, uneven = 0.012, on = { flex: 0, phase: 0.3 } }) {
  const H = ctx.height, cell = H / (mix(16, 50, clamp(ctx.detail) ** 0.75) * fine), o = (Number(ctx.genome.seed) || 0) % 97 * 1.7, f = 6 / H, most = max(H * 0.045, cell * 2)
  const S = field ? null : limbField({ limbs: limbs.map(([P, r]) => { const L = even(P, max(3, round(P.length * 2.4))); return { nodes: L.map((p, i) => ({ p, r: max(H * 0.006, typeof r === 'function' ? r(i / (L.length - 1)) : r), flex: 0, phase: 0 })) } }) }, { blend: k })
  const rough = (d, x, y, z) => { if (abs(d) > most) return d; const w = noise(x * f + o, y * f, z * f - o) + 0.45 * noise(x * f * 2.7 - o, y * f * 2.7, z * f * 2.7); d += uneven * H * w; return max(carve ? carve(d, x, y, z) : d, -y) }
  const F = field ? (x, y, z) => rough(field(x, y, z), x, y, z) : null, all = S ? S.near(0, 0, 0, 1e9) : null, dist = field ? F : (x, y, z) => rough(all(x, y, z), x, y, z), pad = H * 0.04
  m.at().bind(on.flex, on.phase); const from = m.n
  implicit(m, { min: (box?.[0] ?? S.min).map((v, i) => i === 1 ? max(v, 0) - (i === 1 ? 0 : pad) : v - pad), max: (box?.[1] ?? S.max).map(v => v + pad), cell, limit: 7e5,
    near: (x, y, z, R) => { if (F) return abs(field(x, y, z)) < R * 1.35 + H * 0.05 ? F : null; const b = S.near(x, y, z, R + H * 0.03); return b && ((a, c, e) => rough(b(a, c, e), a, c, e)) },
    write: (x, y, z, nx, ny, nz) => { m.root([x, y, z], UP, false).flex(0); look([x, y, z], [nx, ny, nz]) } }); m.glow()
  const e = H * 0.004, about = p => { if (F) return F; const b = S.near(p[0], p[1], p[2], H * 0.1); return b ? (x, y, z) => rough(b(x, y, z), x, y, z) : dist }, up = (p, q = about(p)) => norm([q(p[0] + e, p[1], p[2]) - q(p[0] - e, p[1], p[2]), q(p[0], p[1] + e, p[2]) - q(p[0], p[1] - e, p[2]), q(p[0], p[1], p[2] + e) - q(p[0], p[1], p[2] - e)])
  /** p brought to the skin; and the first skin met from outside on the way from a to b. */
  const land = p => { let q = p, n = null; for (let i = 0; i < 4; i++) { const w = about(q); n = up(q, w); const d = w(...q); if (i && abs(d) < H * 5e-4) break; q = mad(q, n, -d * 0.95) } return { p: q, n } }, hit = (a, b, N = 40) => { for (let i = 0; i <= N; i++) { const q = lerp(a, b, i / N); if (dist(...q) < 0) return land(q) } return null }
  /** A way over the skin from p towards d, L long, straying as it goes. */
  const crawl = (p, d, L, n, stray = 0.5, key = 0) => { const P = []; let q = land(p), v = d; for (let i = 0; i <= n; i++) { P.push(q.p); const w = noise(i * 0.5 + key * 9.1, key, o) * stray * 2.2, t = cross(q.n, v); v = norm(add(sub(v, mul(q.n, dot(v, q.n))), mul(t, w * 0.55))); const s = land(mad(q.p, v, L / n)); if (s.p[1] < H * 0.004) { s.p[1] = H * 0.004 } q = s } return P }
  return { dist, land, hit, crawl, from, cell }
}
/** Ways of colouring flesh: hide in the hollows, rim on the swellings, and a net of veins with light in them. */
export function meat(ctx, m, { scale = 5, soft = 0.7, wet = 0.95, veins = 1, tone = () => 0.5, lit = () => 0, spots = 0.5 } = {}) {
  const H = ctx.height, { hide, light, rim, pale } = inks(ctx), pal = ctx.pal, o = (Number(ctx.genome.seed) || 0) % 89 * 2.3, k = scale / H, deep = ramp([shade(hide(0.15), 0.75), hide(0.4), rim(0.42), rim(0.68), blend(rim(0.85), pale, 0.4)])
  return (p, n) => { const [x, y, z] = [p[0] * k + o, p[1] * k, p[2] * k], a = noise(x, y, z), b = noise(x * 2.3 + 7, y * 2.3, z * 2.3), v = abs(a + 0.35 * b), w = veins * smooth(0.085, 0.012, v), u = abs(noise(x * 2.1 - 5, y * 2.1 + 3, z * 2.1)), w2 = veins * smooth(0.07, 0.01, u) * 0.6, t = clamp(tone(p, n) + 0.16 * b + 0.1 * n[1]), s = spots * smooth(0.42, 0.6, noise(x * 3.7, y * 3.7 + 11, z * 3.7)), g = lit(p, n)
    m.skin(soft, wet, 0.18).ink(blend(blend(blend(deep(t), light(0.8), 0.6 * max(w, w2)), pale, 0.35 * s), light(1), 0.75 * clamp(g)), 0.62 + 0.38 * smooth(-0.7, 0.5, n[1] + 0.4)).glow(pal.glow, clamp(0.5 * w + 0.3 * w2 + g) * ctx.lit) }
}
/** A vessel that stands out of the skin along P, thick at its root. */
export const vessel = (ctx, m, P, r, { ink, lit = 0.25 } = {}) => hose(ctx, m, P, t => r * (1 - 0.75 * t) * (1 + 0.22 * sin(t * 31 + P[0][0] * 90)) * (t >= 1 ? 0.3 : 1), { sides: 7, skin: [0.7, 0.95, 0.15], ink, lit: t => lit * (0.6 + 0.4 * sin(t * 24)) })
/** A bud: a knob that has not made up its mind, on a swelling, its tip lit. big: how far on it is. */
export function bud(ctx, m, { p, n }, r, key = 0) { const { hide, light, rim } = inks(ctx), d = norm(add(n, [0.5 * (chance(key, 1) - 0.5), 0.35, 0.5 * (chance(key, 2) - 0.5)])), l = r * mix(1.1, 2.3, chance(key, 3)); lathe(ctx, m, frame(mad(p, n, -r * 0.3), d), r, [[1.25, 0], [0.95, 0.3], [0.86, 0.5 * l / r], [0.95, 0.72 * l / r], [0.66, 0.95 * l / r], [0.2, 1.08 * l / r], [0, 1.1 * l / r]], { sides: 14, rows: 11, part: false, section: (a, v) => 1 + 0.13 * sin(a * 3 + key) * v + 0.05 * sin(a * 7 + key * 2), paint: v => m.bind(0, 0.3).skin(0.75, 0.95, 0.15).ink(blend(blend(hide(0.35), rim(0.6), smooth(0.1, 0.6, v)), light(1), smooth(0.72, 0.95, v)), 0.7 + 0.3 * v).glow(ctx.pal.glow, 0.9 * smooth(0.7, 0.98, v) * ctx.lit) }) }
/** Lips round an opening: puckered, uneven, dark or lit within. */
export function lips(ctx, m, { p, n }, r, { key = 0, deep = 0.7, lit = 0.9, folds = 9 } = {}) { const { hide, light, rim, pale } = inks(ctx), oval = mix(0.72, 1, chance(key, 4)), turn = chance(key, 5) * PI; lathe(ctx, m, frame(p, n), r, [[1.5, -0.25], [1.32, 0.08], [1.08, 0.32], [0.84, 0.3], [0.68, 0.05], [0.55, -deep * 0.5], [0.3, -deep], [0, -deep]], { sides: 34, rows: 20, part: false, section: (a, v) => (1 + 0.08 * sin(a * folds + key) * sin(PI * clamp(v * 1.5)) + 0.07 * sin(a * 2 + key)) * sqrt(cos(a + turn) ** 2 + (sin(a + turn) * oval) ** 2), paint: (v, a) => m.bind(0, 0.3).skin(0.75, 1, 0.2).ink(blend(blend(hide(0.3 + 0.2 * sin(a * folds + key)), rim(0.6), smooth(0.1, 0.4, v)), light(1), smooth(0.55, 0.85, v) * lit), 1).glow(ctx.pal.glow, lit * smooth(0.5, 0.9, v) * ctx.lit) }) }
/** Where something once was: a patch of healed skin, long and crooked, puckered along its middle. (Never a ring round a dark spot: that looks back at you.) */
export function scar(ctx, m, { p, n }, r, key = 0) { const { hide, rim, pale } = inks(ctx); lathe(ctx, m, frame(p, n), r, [[1.35, -0.12], [1.12, 0.1], [0.92, 0.15], [0.7, 0.02], [0.35, -0.03], [0, 0.03]], { sides: 20, rows: 9, part: false, section: a => (1.25 - 0.8 * abs(sin(a + key))) * (1 + 0.16 * sin(a * 3 + key * 2) + 0.1 * sin(a * 7 + key * 3)), paint: (v, a) => m.bind(0, 0.3).skin(0.5, 0.6, 0).ink(blend(rim(0.5), pale, 0.3 + 0.35 * sin(a * 9 + key) * v + 0.25 * v), 0.75).glow() }) }
/** A drop of dew, or a big one of something thicker, with a glint of light in it. */
export function dew(ctx, m, p, r, { tall = 1, heart = 0 } = {}) { const { hot, light, pale } = inks(ctx); lump(ctx, m, p, r, { glass: true, tall, part: false, nu: r > ctx.height * 0.05 ? 40 : 13, nv: r > ctx.height * 0.05 ? 28 : 9, relief: d => r > ctx.height * 0.05 ? 1 + 0.03 * sin(d[0] * 5 + d[1] * 3) - 0.05 * d[1] : 1, paint: d => m.skin(0.98, 1, 0.55).ink(blend(light(0.75), pale, 0.5 + 0.5 * d[1]), 1).glow(ctx.pal.glow, 0.14 * ctx.lit) }); if (heart) lump(ctx, m, p, r * heart, { tall, part: false, nu: 24, nv: 17, relief: d => 1 + 0.13 * noise(d[0] * 2.4 + p[0] * 40, d[1] * 2.4, d[2] * 2.4), paint: d => { const w = 0.5 + 0.5 * noise(d[0] * 4, d[1] * 4 + 9, d[2] * 4); m.skin(0.8, 1, 0.3).ink(blend(light(1), hot, w), 1).glow(ctx.pal.glow, (1 - 0.35 * w) * ctx.lit) } }) }
/** Fine hairs on a stretch of skin. */
export function down(ctx, m, spots, l, { r = 0.0016, bend = 0.4 } = {}) { const { light, rim } = inks(ctx), H = ctx.height; spots.forEach(({ p, n }, i) => { const d = norm(add(n, [0.4 * (chance(i, 1) - 0.5), -bend * 0.2, 0.4 * (chance(i, 2) - 0.5)])), L = l * mix(0.6, 1.25, chance(i, 3)); feeler(ctx, m, [mad(p, n, -H * 0.004), mad(p, d, L * 0.5), add(mad(p, d, L), [0, -L * bend * 0.4, 0])], { r: H * r, tip: 0.5, sides: 3, club: 2, ink: t => blend(rim(0.6), light(1), t), lit: t => 0.7 * t * t, amount: L * 0.16, phase: chance(i, 4) }) }) }
/** Soft moves of a grown body: it swells here and sinks there, leaning as it does. */
export const heave = (ctx, k = 1) => { const H = ctx.height, o = (Number(ctx.genome.seed) || 0) % 61 * 1.3, s = chance(o, 1) < 0.5 ? -1 : 1; return p => { const t = clamp(p[1] / H, 0, 1.2), up = smooth(0, 0.35, t), a = noise(p[0] / H * 2.2 + o, p[1] / H * 2.2, p[2] / H * 2.2), q = 1 + k * up * (0.09 + 0.16 * a), w = 0.35 * k * s * t; return [(p[0] * cos(w) + p[2] * sin(w)) * q, p[1] * (1 - 0.1 * k * t * (0.7 + a)), (p[2] * cos(w) - p[0] * sin(w)) * q + 0.05 * k * H * t * t] } }
