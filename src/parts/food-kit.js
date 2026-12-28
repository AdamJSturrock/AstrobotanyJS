// What plants that are food are made with (src/families/food.js): rounds and wheels that show a cut face, crusts, noodles, sprinkles, steam.
// Melted bodies, bells and drips come from goo-body.js and goo-parts.js. Every closed piece faces outwards; a cut face is real relief.
import { hex, blend, tune } from '../core/color.js'
import { cells, fbm, noise } from '../core/noise.js'
import { add, at2, BALL, BALL4, barkPaint, chain, clamp, cross, curve, dist, dot, flesh, frame as tilted, lump, mad, mix, mixc, mul, norm, smooth, sub, surface, swayAt, TAU, thread, torus, tube, turned, urn } from './goo-body.js'
import { bead, drip, pool, strand } from './goo-parts.js'

export { add, at2, BALL, BALL4, barkPaint, bead, blend, cells, chain, clamp, cross, curve, dist, dot, drip, fbm, flesh, hex, lump, mad, mix, mixc, mul, noise, norm, pool, smooth, strand, sub, surface, swayAt, TAU, thread, torus, tube, tune, turned, urn }
/** As frame() of core/math.js, but straight up it is the plant's own axes, so that points of the plant can be used in it as they are. */
export const frame = (o, y = [0, 1, 0], hint) => !hint && y[0] === 0 && y[2] === 0 && y[1] > 0 ? { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } : tilted(o, y, hint)
/** A frame leaning along y whose x stays on the plant's +x side, so that an angle in it points where it does in the plant. */
export const level = (o, y) => { y = norm(y); const x = norm(sub([1, 0, 0], mul(y, y[0]))); return { o, x, y, z: cross(x, y) } }
/** A frame that grows along y and looks along z: for leaves. */
export const facing = (o, y, z) => tilted(o, y, cross(norm(y), z))
export const UP = [0, 1, 0], DOWN = [0, -1, 0], bell = x => Math.exp(-x * x)
/** A food colour, leaning towards the plant's own: k 0 as on Earth .. 1 all its own. */
export const own = (ctx, h, key = 'disc', k = 0.3) => blend(typeof h === 'string' ? hex(h) : h, ctx.pal[key], k)
/** Three tones of dough from raw to burnt, t 0..1. */
export const baked = ctx => { const a = own(ctx, '#f7dda6', 'rim', 0.08), b = own(ctx, '#c46f24', 'disc', 0.06), c = own(ctx, '#4a1a0a', 'stem', 0.08); return t => t < 0.5 ? mixc(a, b, clamp(t * 2)) : mixc(b, c, clamp(t * 2 - 1)) }
/** Brush for one look: gloss 1 is wet and mirrors a window (its family wears a little goo), under 0.3 is dry. */
export const dry = (m, c, ao = 1, soft = 0.4) => m.ink(c, ao).skin(soft, 0.16, 0).glow(), wet = (m, c, ao = 1, soft = 0.55) => m.ink(c, ao).skin(soft, 1, 0).glow()

/** A face: a round disc across the frame's y, looking up it (or down). outline(a) times R, relief(x, y) lifts it (metres), paint(m, x, y, r, a). */
export function face(ctx, m, F, R, { outline = () => 1, y = 0, up = true, relief = () => 0, paint, nu = 46, nv = 13, a0 = 0, span = TAU } = {}) {
  const whole = span > 6.28; m.at(F, 1)
  surface(m, Math.max(7, ctx.k(nu * span / TAU)), ctx.k(nv, 4), (u, v) => { const r = up ? 1 - v : v, a = a0 + u * span, q = r * R * outline(a), x = Math.cos(a), z = Math.sin(a); return [x * q, y + (up ? 1 : -1) * relief(x * r, z * r) * smooth(1, 0.93, r), z * q] }, { loop: whole, paint: (u, v) => { const r = up ? 1 - v : v, a = a0 + u * span; paint(m, Math.cos(a) * r, Math.sin(a) * r, r, a) } })
}
/** The rim of a round: h tall, its edges rounded by q (share of R). side(m, a, t). */
export function band(ctx, m, F, R, h, { outline = () => 1, q = 0.08, side, nu = 46, a0 = 0, span = TAU, bulge = 0, rows = 5 } = {}) {
  const e = Math.min(q * R, h * 0.45), P = [[R - e, 0], [R - e * 0.3, e * 0.3]]; for (let i = 0; i <= rows; i++) P.push([R * (1 + bulge * Math.sin(Math.PI * i / rows)), mix(e, h - e, i / rows)]); P.push([R - e * 0.3, h - e * 0.3], [R - e, h]); m.at(F, 1)
  surface(m, Math.max(7, ctx.k(nu * span / TAU)), P.length - 1, (u, v) => { const [r, y] = P[Math.round(v * (P.length - 1))], a = a0 + u * span, k = r * outline(a); return [Math.cos(a) * k, y, Math.sin(a) * k] }, { loop: span > 6.28, paint: (u, v) => side(m, a0 + u * span, v) }); return 1 - e / R
}
/** A closed round, lying across the frame's y: slice of a roll, sausage, pancake. top and bottom as face()'s paint. */
export function round(ctx, m, F, R, h, { top, bottom = top, side, relief, nu, nv, ...o } = {}) { const k = band(ctx, m, F, R, h, { side, nu, ...o }); face(ctx, m, F, R * k, { ...o, y: h, relief, paint: top, nu, nv }); face(ctx, m, F, R * k, { ...o, y: 0, up: false, paint: bottom, nu, nv: Math.min(nv ?? 13, 7) }) }
/**
 * A wheel with a wedge gone: from angle a0 on it fills `span`. Its two walls are what you came for: wall(m, s, t, side) paints them, s 0 the
 * middle .. 1 the rind, t 0..1 up; cave(s, t, side) is how deep they are hollowed (metres).
 */
export function wheel(ctx, m, F, R, h, { a0 = 0, span = 5, side, top, bottom = top, wall, cave = () => 0, relief, q = 0.08, bulge = 0.03, nu = 60, fine = 22 }) {
  const k = band(ctx, m, F, R, h, { a0, span, side, q, bulge, nu }); face(ctx, m, F, R * k, { a0, span, y: h, relief, paint: top, nu }); face(ctx, m, F, R * k, { a0, span, y: 0, up: false, paint: bottom, nu })
  for (const e of [0, 1]) { const a = a0 + e * span, c = Math.cos(a), z = Math.sin(a), g = e ? -1 : 1, n = [z * g, 0, -c * g]
    surface(m, ctx.k(fine), ctx.k(Math.max(6, fine * h / R)), (u, v) => { const edge = smooth(0, 0.06, u) * smooth(1, 0.93, u) * smooth(0, 0.08, v) * smooth(1, 0.92, v), d = cave(u, v, e) * edge, r = u * R * mix(k, 1 + bulge * Math.sin(Math.PI * v), smooth(0, 0.12, v) * smooth(1, 0.88, v)); return [c * r - n[0] * d, v * h, z * r - n[2] * d] }, { flip: !!e, paint: (u, v) => wall(m, u, v, e) }) }
}
/** Round hollows for cave(): holes [[s, t, r], ...], s and t as there, r in shares of R; tall = h / R. Returns { deep(s, t), dark(s, t) }. */
export function holes(list, tall) { const near = (s, t) => { let b = -1; for (const [x, y, r] of list) b = Math.max(b, 1 - Math.hypot(s - x, (t - y) * tall) / r); return b }; return { deep: (s, t) => { const k = near(s, t); return k > 0 ? Math.sqrt(1 - (1 - k) ** 2) : 0 }, dark: (s, t) => smooth(-0.12, 0.3, near(s, t)), edge: (s, t) => bell((near(s, t) - 0.02) / 0.09) } }

/** A body of revolution's cousin: a ball about the frame's o, its skin moved by relief(d) (d a unit direction, y up the frame). paint(m, d, k). */
export function blob(ctx, m, F, r, { relief = () => 1, tall = 1, nu = 30, nv = 18, paint, glass = false, amount = 0, along = 1, phase = 0 } = {}) {
  const dir = (u, v) => { const s = Math.sin(v * Math.PI); return [Math.cos(u * TAU) * s, -Math.cos(v * Math.PI), Math.sin(u * TAU) * s] }; m.at(F, 1)
  surface(m, ctx.k(nu, 6), ctx.k(nv, 5), (u, v) => { const d = dir(u, v), k = r * relief(d); return [d[0] * k, d[1] * k * tall, d[2] * k] }, { loop: true, glass, paint: (u, v) => { const d = dir(u, v); paint(m, d, relief(d)); m.flex(amount, along, phase) } })
}
/** A noodle through points in the current frame, r thick, closed at both ends. amount: how far its loose end swings. along(t): how loose it is there. */
export function noodle(ctx, m, pts, r, paint, { seg = 16, sides = 5, amount = 0, along = t => t, phase = 0, flat = 1, taper = 0.85 } = {}) {
  const P = curve(pts, ctx.k(seg, 5)); tube(m, P, { sides: Math.max(4, ctx.sides(sides)), flat, cap: 'round', radius: t => r * mix(1, taper, t), paint: (t, a) => { paint(m, t, a); m.flex(amount, along(t), phase) } })
}
/** Bits strewn over the vertices written from..to (sprinkles, seeds, sugar, salt): make(p, n, i) with the brush set to ride that spot. want(n, p): 0..1. */
export function strew(ctx, m, from, to, count, want, make) {
  const { rng } = ctx, P = m.posA, N = m.norA, R = m.rootA, B = m.bindA, S = m.skinA, was = rng.a; let made = 0; if (to <= from) return
  for (let k = 0; k < count * 9 && made < count; k++) {
    const i = from + Math.floor(rng.next() * (to - from)), p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; if (rng.next() > want(n, p)) continue
    const own2 = [...R.subarray(i * 7, i * 7 + 7)], b = [...B.subarray(i * 4, i * 4 + 4)], al = S[i * 4 + 3], start = m.n; m.at(); make(p, n, made++)
    if (!own2[6]) { own2[0] = p[0]; own2[1] = p[1]; own2[2] = p[2]; own2[3] = n[0]; own2[4] = n[1]; own2[5] = n[2]; own2[6] = 3 } // on a stem each is a small part of its own that rides it
    for (let j = start; j < m.n; j++) { for (let c = 0; c < 7; c++) m.rootA[j * 7 + c] = own2[c]; for (let c = 0; c < 4; c++) m.bindA[j * 4 + c] = b[c]; m.skinA[j * 4 + 3] = al }
  }
  rng.a = was; rng.next() // how many fit depends on the detail: what is drawn next must not
}
/** A stick of sprinkle, a seed: length L, thick r, lying on n. */
export const stick = (m, p, n, dir, L, r, look) => { const d = norm(sub(dir, mul(n, dot(dir, n)))); turned(m, mad(mad(p, n, r * 0.6), d, -L / 2), d, r, [[0, 0], [0.9, 0.35], [1, 1], [1, L / r - 1], [0.9, L / r - 0.35], [0, L / r]], { sides: 5, paint: look }) }
/** Turns everything written since from about the upright axis, pivots and all: for a body built along x that should face you. */
export function swing(m, from, a) { const c = Math.cos(a), s = Math.sin(a), spin = (A, i) => { const x = A[i], z = A[i + 2]; A[i] = c * x + s * z; A[i + 2] = c * z - s * x }; for (let i = from; i < m.n; i++) { spin(m.posA, i * 3); spin(m.norA, i * 3); spin(m.rootA, i * 7); spin(m.rootA, i * 7 + 3) } }
/** Wisps of steam that rise from p: thin sheets which fade at their edges (their family wears gauze). */
export function steam(ctx, m, p, w, tall, n = 3, tint = [0.9, 0.95, 1]) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + ctx.rng.next(), x = [Math.cos(a), 0, Math.sin(a)], ph = ctx.rng.next(), L = tall * ctx.rng.range(0.65, 1.1), o = mad(p, x, w * 0.35 * i / n); m.at(frame(o), 1); const N = ctx.k(16)
    surface(m, 4, N, (u, v) => { const e = (u - 0.5) * w * (0.35 + 1.1 * v), s = Math.sin(v * 6 + ph * 6) * w * 0.4 * v; return [x[0] * e - x[2] * s, v * L, x[2] * e + x[0] * s] }, { glass: true, paint: (u, v) => m.ink(tint, clamp((1 - (2 * u - 1) ** 2) * smooth(0, 0.18, v) * (1 - v) ** 0.8)).skin(0.92, 0, 0).glow(ctx.pal.glow, 0.02).flex(w * 0.8, v, ph) }) }
}
/** A leaf that serves: broad, cupped, ribbed, both sides drawn, from the frame's o along y, z its face. */
export function plateLeaf(ctx, m, F, L, W, { cup = 0.25, droop = 0.3, tone = 0.4, lit = 0.35, notch = 0, phase = 0, amount = 0.06, ribs = 7 } = {}) {
  const { pal } = ctx; m.at(F, 1)
  const P = (u, v) => { const s = u * 2 - 1, w = W * Math.sin(Math.PI * clamp(0.05 + 0.93 * v)) ** 0.55 * (1 - notch * Math.abs(Math.sin(v * 16)) * Math.abs(s) ** 3); return [s * w, v * L, cup * W * s * s - droop * L * v * v + 0.018 * L * Math.abs(Math.sin((v * ribs + Math.abs(s) * 1.2) * Math.PI)) * Math.abs(s)] }
  surface(m, ctx.k(14, 6), ctx.k(20, 6), P, { thin: true, paint: (u, v) => { const s = Math.abs(u * 2 - 1), rib = Math.max(bell(s / 0.07), 0.8 * bell(((v * ribs + s * 1.2) % 1 - 0.5) / 0.12)); m.ink(mixc(pal.leafAt(clamp(tone + 0.35 * v + 0.12 * s)), pal.rim, 0.35 * rib), 0.7 + 0.3 * v).skin(0.6, 0.4).glow(pal.glow, lit * rib * (0.3 + 0.7 * v) * ctx.lit).flex(amount * L, v, phase) } })
}
/** A stem from the ground to a point, flared at its foot, with a frame to sit things on. Returns { top, dir, flex, limb }. */
export const stem = (H, pts, r, { n = 10, foot = 1, phase = 0, most = 0.6 } = {}) => { const sw = swayAt(H, most), l = chain(pts, t => r * (1 - 0.4 * t + foot * (1 - t) ** 6), { n, flex: sw, phase }), N = l.nodes, e = N[N.length - 1]; return { limb: l, top: e.p, dir: norm(sub(e.p, N[N.length - 3].p)), flex: e.flex, phase, r: e.r } }
/** Roots that grip: a few short limbs round a foot. */
export const grip = (rng, c, r, n = 5, reach = 3.2) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + rng.range(-0.3, 0.3); return chain([[c[0], r * 0.7, c[2]], add(c, at2(r * reach * 0.5, a, r * 0.5)), add(c, at2(r * reach, a + rng.range(-0.4, 0.4), 0))], t => r * 0.62 * (1 - 0.75 * t), { n: 5 }) })
/** The wood that carries it all. */
export const carry = (ctx, m, H, limbs, { res = 84, blend: b = 0.8, tone = 0 } = {}) => { const bark = barkPaint(ctx, H); return flesh(ctx, m, limbs, { res, blend: b, paint: (p, n, w) => { bark(m, p, n, clamp(w.t + tone)); if (n[1] < -0.5) m.ink(mul(m.c, 0.8), 1) } }) }
