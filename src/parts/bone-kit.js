// Living bone: its colours, its polish, and the shapes it is cast from. Clean, dry and growing; nothing here is a wound or a person.
import { crackle } from './geology-kit.js'
import { add, blend, capsule, cast, clamp, cross, fbm3, frame, hex, lathe, lerp, mad, mix, mould, mul, n3, norm, polar, ramp, shade, smax, smin, smooth, TAU, trunk, tube, UP } from './deep-kit.js'

const BONES = { ivory: ['#4b3420', '#cfb383', '#fcf3dc'], ash: ['#20242e', '#7b8594', '#e4eaf2'], rose: ['#451a26', '#c98c88', '#fde6dc'], jet: ['#04050a', '#1f212b', '#737b94'], amber: ['#361303', '#b06c24', '#fad892'], jade: ['#0b2822', '#609b86', '#def6e2'], lapis: ['#071233', '#3a5fb2', '#cfe1ff'], wine: ['#1b0514', '#7b2850', '#f3b9cb'], moss: ['#141c08', '#7d8a3c', '#eef0bd'] }
/** This plant's bone: at(t) from the stain in its hollows to its polish. One kind a plant, leaning a little towards its palette. */
export const boneOf = (ctx, table = { ivory: 3.4, ash: 1.3, rose: 1.6, jet: 1.1, amber: 1.4, jade: 1.1, lapis: 0.9, wine: 0.8, moss: 0.7 }) => ctx.once('bone', r => { const kind = r.weighted(table), [d, b, p] = BONES[kind].map(hex), dark = blend(d, ctx.pal.base, 0.4), body = blend(b, ctx.pal.disc, 0.12); return { kind, dark, body, pale: p, at: ramp([dark, blend(dark, body, 0.55), body, p]) } })
/** Fine grain along a bone, 0..1: long fibres and a few pores. */
export const grain = (a, s, W, o = 0) => { const x = Math.cos(a), z = Math.sin(a), pit = n3(x * 6 + o, s / W * 2.2, z * 6); return clamp(0.62 + 0.3 * n3(x * 7 + o, s / W * 0.5, z * 7) - 0.8 * smooth(0.45, 0.8, pit)) }
/** A length of bone along pts, as trunk() but in bone. */
export function shaft(ctx, m, pts, { r, o = 0, tone = 0, h = null, depth = 0.05, ink = null, ...rest }) {
  const B = boneOf(ctx), W = r(0.5); return trunk(ctx, m, pts, { r, h: h ?? ((a, s) => grain(a, s, W, o)), depth, ink: ink ?? (x => B.at(clamp(0.22 + 0.72 * x + tone))), skin: [0.25, 0.55, 0.06], ao: 0.55, sides: 20, rows: 40, ...rest })
}
/** How a cast bone is painted: stained in its hollows, polished on its edges. lit: light deep in the hollows. */
export const boneLook = (ctx, m, { tone = 0, lit = 0, glow = ctx.pal.glow, gloss = 0.6, pearl = 0.06, soft = 0.25, tint = null, scale = 1 } = {}) => { const B = boneOf(ctx); return (p, n, ao, edge) => {
  const e = clamp(0.24 + 0.34 * ao + 0.4 * edge + 0.16 * fbm3(p[0] * 5 * scale, p[1] * 5 * scale, p[2] * 5 * scale, 3) + tone); let c = B.at(e); if (tint) c = tint(c, p, n, ao, edge); m.ink(c, 0.25 + 0.75 * ao).skin(soft, gloss, pearl).glow(glow, clamp(lit * smooth(0.62, 0.25, ao)) * ctx.lit) } }

const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.sqrt(a * a + b * b + d * d); return (k - 1) * Math.min(r[0], r[1], r[2]) }
export { ell }
/** One link of a backbone: up is +y, its spine points to -z. spine, wing: how long its fins are. */
export const vertebra = (ctx, key, { spine = 0.9, wing = 0.6, up = 0.35, waist = 0.12, sharp = 0.05, cell = 0.085, fin = 0.07 } = {}) => mould(ctx, 'vertebra' + key, (x, y, z) => {
  const q = Math.hypot(x, z), core = smax(q - (0.5 - waist * Math.cos(clamp(y / 0.34, -1, 1) * 1.57) + 0.02), Math.abs(y) - 0.33, 0.09), ax = Math.abs(x)
  let d = core; d = smin(d, capsule(ax, y, z, [0.24, 0.05, -0.36], [0.2, 0.06, -0.72], 0.1, 0.085), 0.09); d = smin(d, capsule(ax, y, z, [0.2, 0.06, -0.7], [0, 0.08, -0.84], 0.1, 0.1), 0.08)
  d = smin(d, Math.max(capsule(0, y, z, [0, 0.05, -0.85], [0, up * spine, -0.85 - spine], 0.17, sharp), ax - fin), 0.12); d = smin(d, capsule(ax, y, z, [0.3, 0.05, -0.55], [0.3 + wing, 0.05 + up * wing, -0.65 - wing * 0.25], 0.11, sharp), 0.12); d = smin(d, capsule(ax, y, z, [0.24, -0.25, -0.58], [0.24, 0.34, -0.6], 0.08, 0.08), 0.08)
  return d
}, { lo: [-0.5 - wing, -0.45, -1.05 - spine], hi: [0.5 + wing, 0.5 + up * Math.max(spine, wing), 0.6], cell })
/** The head of a long bone: two rounded knuckles with a groove between them, on a neck that starts at the origin. */
export const knuckle = (ctx, key = '', { wide = 0.75, side = 0.3 } = {}) => mould(ctx, 'knuckle' + key, (x, y, z) => { let d = capsule(x, y, z, [0, -0.7, 0], [0, 0.25, 0], 0.62, 0.78); d = smin(d, ell(Math.abs(x), y, z, [wide * 0.72, 0.62, 0.08], [0.62, 0.62, 0.78]), 0.3); d = smin(d, ell(x, y, z, [-wide * 1.15, 0.1, -0.35], [side, 0.45, side]), 0.25); return smax(d, -(Math.hypot(x, (y - 1.42)) - 0.42), 0.22) }, { lo: [-1.75, -0.75, -1.05], hi: [1.75, 1.5, 1.1], cell: 0.12 })
/** The ball that sits in a socket, on a slanted neck, with the knob muscles would hold. */
export const ballHead = (ctx, key = '') => mould(ctx, 'ball' + key, (x, y, z) => { let d = capsule(x, y, z, [0, -0.7, 0], [0.1, 0.3, 0], 0.6, 0.6); d = smin(d, capsule(x, y, z, [0.1, 0.3, 0], [0.9, 1.05, 0], 0.5, 0.42), 0.25); d = smin(d, Math.hypot(x - 1.08, y - 1.24, z) - 0.72, 0.1); return smin(d, ell(x, y, z, [-0.55, 0.62, 0], [0.42, 0.62, 0.48]), 0.3) }, { lo: [-1.1, -0.75, -0.8], hi: [1.9, 2.05, 0.8], cell: 0.085 })
/** A tooth, point up from its root: kinds 'molar' | 'blade' | 'fang'. The crown starts at y 0, the root is below. */
export const tooth = (ctx, kind) => mould(ctx, 'tooth' + kind, {
  fang: (x, y, z) => { const v = clamp(y / 1.7), c = 0.34 * v * v; return (Math.hypot(x, z - c) - mix(0.36, 0.02, v ** 0.85) * smooth(-0.6, 0.1, y) - 0.05) * 0.8 + Math.max(0, y - 1.75) + Math.max(0, -y - 0.45) },
  blade: (x, y, z) => { const v = clamp((y + 0.1) / 1.5), w = mix(0.36, 0.62, v ** 0.7), t = mix(0.27, 0.06, v); return smax(smax(Math.hypot(x / w, z / t) * t - t, y - 1.36 - 0.05 * Math.cos(x * 9), 0.12), -y - 0.75, 0.1) },
  molar: (x, y, z) => { const a = Math.abs(x), b = Math.abs(z), top = 0.85 + 0.17 * Math.cos((a - 0.32) * 5) * Math.cos((b - 0.3) * 5); let d = smax(Math.max(a, b) * 0.6 + Math.hypot(x, z) * 0.45 - 0.62 + 0.12 * smooth(0.25, -0.3, y), y - top, 0.16); d = smax(d, -y - 0.15, 0.15); return smin(d, capsule(a, y, b, [0.28, 0, 0.26], [0.36, -0.95, 0.32], 0.2, 0.05), 0.14) },
}[kind], kind === 'fang' ? { lo: [-0.5, -0.55, -0.5], hi: [0.5, 1.85, 0.75], cell: 0.1 } : kind === 'blade' ? { lo: [-0.75, -0.85, -0.4], hi: [0.75, 1.55, 0.4], cell: 0.1 } : { lo: [-0.9, -1.1, -0.9], hi: [0.9, 1.2, 0.9], cell: 0.12 })
/** Enamel over a tooth: pale and pearly at the crown, stained where the root begins. */
export const enamel = (ctx, m, { tip = ctx.pal.rim, neck = ctx.pal.disc, lit = 0.5 } = {}) => { const B = boneOf(ctx); return (p, n, ao, edge) => { const v = smooth(-0.15, 1.2, p[1]), root = smooth(0.05, -0.25, p[1]); m.ink(lerp(lerp(blend(B.body, neck, 0.55), blend(B.pale, tip, 0.25), smooth(0, 0.55, v)), B.at(0.35), root), 0.35 + 0.65 * ao).skin(0.45, 0.9, 0.3).glow(ctx.pal.glow, clamp(hump1(p[1], 0.02, 0.16) * lit) * ctx.lit) } }
const hump1 = (t, c, w) => Math.exp(-(((t - c) / w) ** 2))
/** Cells whose walls wander in and out of one another like the seams of a skull: { wall 0..1, id, d }. */
export const suture = (x, y, z, o, { zig = 0.16, fine = 7 } = {}) => { const k = fine, q = crackle(x + zig * n3(x * k + o, y * k, z * k) + 0.4 * zig * n3(x * k * 2.3, y * k * 2.3 + o, z * k * 2.3), y + zig * n3(x * k, y * k + o + 40, z * k) + 0.4 * zig * n3(x * k * 2.3 + 9, y * k * 2.3, z * k * 2.3 + o), z + zig * n3(x * k, y * k, z * k + o + 80)); return { wall: smooth(0.1, 0.015, q[0]), id: q[1] * 0.5 + 0.5, d: q[0] } }
/** Roots of bone: claws that grip the ground. */
export function grip(ctx, m, R, reach, k = 6, p = [0, 0, 0], o = {}) { const { rng } = ctx, a0 = rng.range(0, TAU); for (let i = 0; i < k; i++) { const a = a0 + (i + rng.range(-0.25, 0.25)) / k * TAU, l = reach * rng.range(0.75, 1.15), w = rng.range(-0.5, 0.5), from = m.n, line = [0, 0.32, 0.68, 1].map((t, j) => add(p, [Math.cos(a + w * t) * (R * 0.35 + l * t), Math.max(-R * 0.35, R * [0.9, 0.72, 0.36, -0.3][j]), Math.sin(a + w * t) * (R * 0.35 + l * t)])); shaft(ctx, m, line, { r: t => R * mix(0.42, 0.07, t ** 0.9) * (1 + 0.2 * hump1(t, 0.36, 0.09)), rows: 22, sides: 12, flex: () => 0, o: i, ...o }); m.markRoot(from, p) } }
