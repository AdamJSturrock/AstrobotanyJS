// What the plants of habitat 'beyond' are made of: stems, leaves, petals, pods and hearts written from points that have four
// coordinates. Each is laid down where the eye along the fourth axis sees it at rest, with its own w beside it, so src/dim/warp.js can
// turn the real four-dimensional thing. Points here are [x, y, z, w] in metres, the plant's foot at the origin.
import { clamp, cross, frame, mix, norm, smooth, sub, TAU } from '../core/math.js'
import { blend, ramp } from '../core/color.js'
import { fbm } from '../core/noise.js'
import { frames, surface, tube } from '../core/shapes.js'
import { addN, apart, applyN, lerpN, mulN, normN, randomTurn } from '../dim/nd.js'
import { ROLE } from '../motion.js'

/** space(ctx, m, { Y, R, eye, ...fourth }): how this plant turns and is seen. Y: the height the eye looks at; R: the size of what is
 *  four-dimensional in it, metres; eye: how far off the eye is, in R. Returns the brush all the parts below take. */
export function space(ctx, m, { Y = ctx.height * 0.6, R = ctx.height * 0.3, eye = 2.6, ...four } = {}) {
  const E = eye * R; ctx.body = { ...ctx.body, fourth: { own: true, amount: 1, speed: 0.32, hold: 0.22, tint: 0.55, Y, E, ...four } }
  const pal = ctx.pal, deep = ramp([blend(pal.base, pal.stem, 0.5), pal.stem, pal.top, pal.disc, pal.rim]), S = {
    ctx, m, Y, R, E, pal, lit: ctx.lit,
    /** How large a thing at depth w looks. */ size: w => E / Math.max(E * 0.3, E - w),
    /** Where a 4D point is seen at rest, with the w that goes with it. */ see(p) { const s = S.size(p[3]), c = Y * smooth(0, Y * 0.5, p[1]); return [p[0] * s, c + (p[1] - c) * s, p[2] * s, p[3] * s] },
    /** Colour by depth: far off in w 0 .. near 1, through the palette's cool to its bright end. */ deep: (w, d = 0) => deep(clamp(0.5 + 0.42 * w / R + d)),
  }
  return S
}
/** A head's own space: local 4D points (about 1 across) turned by M and set at O. */
export const placed = (O, R, M = null) => p => { const q = M ? applyN(M, p) : p; return [O[0] + q[0] * R, O[1] + q[1] * R, O[2] + q[2] * R, q[3] * R + (O[3] ?? 0)] }
/** A turn of 4-space that keeps up where it is: random in x, z and w. */
export function sideways(rng) { const M = randomTurn(3, () => rng.next()); return [[M[0][0], 0, M[0][1], M[0][2]], [0, 1, 0, 0], [M[1][0], 0, M[1][1], M[1][2]], [M[2][0], 0, M[2][1], M[2][2]]] }

/** A round stem along 4D points. r(t) metres, before the eye makes it nearer or further; paint(t, a, w, n). */
export function stem4(S, pts, { r = () => 0.02, sides = 7, paint, cap = 'round', twist = 0, section, flat = 1, glass = false, thin = false, root = null } = {}) {
  const { ctx, m } = S, Q = pts.map(S.see), fs = frames(Q.map(q => q.slice(0, 3))), W = Q.map(q => q[3]), T = fs.map(f => f.t)
  const wAt = t => { let i = 1; while (i < T.length - 1 && T[i] < t) i++; const a = T[i - 1], b = T[i]; return mix(W[i - 1], W[i], b > a ? clamp((t - a) / (b - a)) : 0) }
  m.root(root ?? Q[0], fs[0].y); m.held = true
  const from = tube(m, fs, { radius: t => { const w = wAt(t); return r(t) * (S.E + w) / S.E }, sides: ctx.sides(sides), cap, twist, section, flat, glass, thin, paint: (t, a, p, n) => { const w = wAt(t); m.hyper(w); paint?.(t, a, w, n, p) } }); m.held = false; m.hyper(null); return from
}
/** A sheet: at(u, v) gives 4D points; paint(u, v, w, n, p). */
export function sheet4(S, nu, nv, at, { loop = false, thin = true, glass = false, paint, root = null, axis = [0, 1, 0], flip = false } = {}) {
  const { m } = S, kept = new Map(), see = (u, v) => { const k = Math.round(u * nu) * 4096 + Math.round(v * nv); let q = kept.get(k); if (!q) kept.set(k, q = S.see(at(u, v))); return q }
  m.root(root ? S.see(root) : see(0.5, 0), axis); m.held = true
  const from = surface(m, nu, nv, (u, v) => see(u, v), { loop, thin, glass, flip, paint: (u, v, p, n) => { const w = see(loop && u >= 1 ? 0 : u, v)[3]; m.hyper(w); paint?.(u, v, w, n, p) } }); m.held = false; m.hyper(null); return from
}
/** A flat many-cornered plate in 4D, domed by `bulge` along out: corners in order. paint(edge 0..1, w): 0 its middle, 1 its rim. */
export function plate4(S, pts, { bulge = 0, out = null, paint, thin = true, rings = 2, round = 0.25 } = {}) {
  const { m } = S, n = pts.length, c = pts.reduce((a, p) => addN(a, p, 1 / n), [0, 0, 0, 0]), dome = out ? mulN(out, bulge) : [0, 0, 0, 0], per = 3, rim = []
  for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) { const p = lerpN(pts[i], pts[(i + 1) % n], k / per), near = 1 - Math.abs(k / per * 2 - 1); rim.push(lerpN(p, c, round * (1 - near) ** 2 * 0.6)) } // corners rounded off
  return sheet4(S, rim.length, rings + 1, (u, v) => { const i = Math.round(u * rim.length) % rim.length, e = 0.03 + 0.97 * v; return addN(lerpN(c, rim[i], e), dome, 1 - e * e) }, { loop: true, thin, root: c, paint: (u, v, w, nn) => paint(v, w, nn, u) })
}
/**
 * A leaf or petal: from a base along `dir` (4D unit), as wide as `wid` along `side`, its tip curling towards `lift`. shape(v) 0..1 is
 * its outline. tones: colour(v, x, w); edge: light along its rim; vein: light in its middle rib.
 */
export function leaf4(S, base, dir, side, lift, { len, wid, curl = 0.3, cup = 0.15, wave = 0, shape = v => Math.sin(Math.PI * v ** 0.8) ** 0.85, nu = 4, nv = 8, color, edge = 0.25, vein = 0.35, soft = 0.7, gloss = 0.45, pearl = 0, ph = 0, sway = 0.12 }) {
  const { ctx, m, pal } = S, nU = Math.max(2, 2 * Math.round(nu / 2 * ctx.fine)), nV = Math.max(4, Math.round(nv * ctx.fine))
  return sheet4(S, nU, nV, (u, v) => {
    const x = u * 2 - 1, h = shape(v) * wid, bend = curl * v * v * len, ruff = wave ? wave * len * v * x * x * Math.sin(v * 14 + ph * 9 + x) : 0
    return base.map((b, i) => b + dir[i] * len * (v - curl * curl * 0.25 * v ** 3) + side[i] * h * x + lift[i] * (bend + cup * wid * x * x * Math.sin(Math.PI * Math.min(1, v * 1.2)) + ruff))
  }, { root: base, axis: norm(dir.slice(0, 3)), paint(u, v, w) {
    const x = Math.abs(u * 2 - 1), rib = Math.exp(-((x * 3.2) ** 2)), c = color ? color(v, x, w) : S.deep(w, (v - 0.5) * 0.3)
    m.flex(sway * len, v, ph); m.skin(soft, gloss, pearl).ink(rib > 0.4 && nU > 3 ? blend(c, pal.rim, 0.28 * rib) : c, 0.72 + 0.28 * v)
    m.glow(rib > x ? pal.glow : pal.glow2, clamp(vein * rib * (0.3 + 0.7 * v) + edge * smooth(0.7, 1, Math.max(x, v)) ) * S.lit)
  } })
}
/** Directions square to d and to each other, for leaves: [side, lift], lift leaning towards `to`. */
export function across4(d, to = [0, 1, 0, 0]) {
  let l = addN(to, d, -to.reduce((s, v, i) => s + v * d[i], 0)); if (Math.hypot(...l) < 0.05) l = addN([1, 0, 0, 0], d, -d[0]); l = normN(l)
  let s = cross(norm(d.slice(0, 3)), norm(l.slice(0, 3))); if (Math.hypot(...s) < 0.05) s = [1, 0, 0]; s = normN([...s, 0]); s = addN(s, d, -s.reduce((q, v, i) => q + v * d[i], 0)); s = normN(addN(s, l, -s.reduce((q, v, i) => q + v * l[i], 0))); return [s, l]
}
/** A closed body along a 4D line: seeds, pods, buds, fruit. profile(t) 0..1 its width along it. */
export function pod4(S, base, dir, { len, wid, profile = t => Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) ** 0.7, sides = 8, rows = 7, section, paint, glass = false, bend = null }) {
  return stem4(S, Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows, p = addN(base, dir, len * t); return bend ? addN(p, bend, Math.sin(Math.PI * t) * len * 0.3) : p }), { r: t => wid * profile(t), sides, section, paint, cap: 'none', glass })
}
/** A warted lit bulb: the light at the four-dimensional middle. */
export function heart4(S, O, r, { lobes = 5, glow = 0.9, color = null } = {}) {
  const { ctx, m, pal } = S, seed = ctx.rng.range(0, 9)
  sheet4(S, ctx.sides(18), ctx.k(12, 6), (u, v) => { const a = u * TAU, b = v * Math.PI, d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)], k = r * (1 + 0.16 * Math.sin(a * lobes + b * 2) * Math.sin(b) + 0.12 * fbm(d[0] * 2 + seed, d[1] * 2, d[2] * 2, 2)); return [O[0] + d[0] * k, O[1] + d[1] * k * 1.1, O[2] + d[2] * k, O[3] ?? 0] }, { loop: true, thin: false, root: O, paint: (u, v) => { const l = 0.5 + 0.5 * Math.sin(u * TAU * lobes + v * TAU); m.flex(0).skin(0.85, 0.7, 0.1).ink(blend(color ?? pal.throat, pal.glow, 0.35 + 0.5 * l)).glow(pal.glow, glow * (0.55 + 0.45 * l) * S.lit) } })
}
/**
 * The stem that holds it all up: from the ground to `to`, ribbed, bent, thinning, with roots. w grows from 0 to to[3], so it always
 * stays joined at both ends. Returns { flex, phase } for what it carries (already set on the brush).
 */
export function stalk4(S, to, { r = 0.03, thin = 0.55, bend = 0.06, ribs = 5, roots = 5, reach = 0.16, flex = 0.5, stay = 0, color = null, lean = 0.05, sides = 12 } = {}) {
  const { ctx, m, pal } = S, H = ctx.height, rng = ctx.fork('stalk4').rng, a = rng.range(0, TAU), ph = rng.next(), n = ctx.k(20, 9), b = bend * H, q = rng.range(1.5, 3), R = r * H
  const at = t => { const s = smooth(0, 1, t), k = Math.sin(Math.PI * t) * b; return [to[0] * s + Math.cos(a) * k + Math.sin(t * q * 3 + a) * k * 0.3, to[1] * t, to[2] * s + Math.sin(a) * k + Math.cos(t * q * 3) * k * 0.3, (to[3] ?? 0) * s + Math.sin(Math.PI * t) * lean * H] }
  stem4(S, Array.from({ length: n + 1 }, (_, i) => at(i / n)), { sides, r: t => R * (mix(1, thin, t) + 0.75 * Math.exp(-t * 14)), section: (c, t) => 1 + 0.09 * Math.sin(c * ribs + t * 7) * (1 - t * 0.5) + 0.05 * fbm(Math.cos(c) * 2 + a, t * 9, Math.sin(c) * 2, 2), paint: (t, c, w) => { const g = Math.sin(c * ribs + t * 7), k = clamp(t); m.flex(0).bind(flex * k * k, ph).skin(0.25, 0.35).ink(blend(color ? color(t) : pal.stemAt(0.15 + 0.8 * t), pal.base, g < 0 ? -g * 0.45 : 0), ctx.ground([0, k * H, 0]) * (0.8 + 0.2 * g)).glow(pal.glow, g < -0.8 ? 0.18 * k * S.lit : 0) } })
  const from = m.n; for (let i = 0; i < roots; i++) { const d = i / roots * TAU + rng.range(-0.3, 0.3), l = reach * H * rng.range(0.6, 1.2), wv = rng.range(-0.5, 0.5) * l, c = rng.range(-0.8, 0.8); m.bind(0, 0); stem4(S, Array.from({ length: 9 }, (_, k) => { const t = k / 8, e = d + c * t; return [Math.cos(e) * l * t, R * 0.9 * (1 - t) ** 2 - R * 0.5 * t, Math.sin(e) * l * t, wv * t * t] }), { sides: 6, r: t => R * 0.55 * (1 - t) ** 0.8 + R * 0.05, cap: 'point', paint: t => m.flex(0).skin(0.2, 0.3).ink(blend(pal.base, pal.stem, 0.5 * (1 - t)), 0.55 + 0.3 * t).glow() }) }
  m.markRoot(from, [0, 0, 0]); void stay
  m.bind(flex, ph); return { flex, phase: ph, at }
}
/** Leaves all round a point, spread evenly over every direction of 4-space above the flat. */
export function tuft4(S, p, n, o, { up = 0.35, about = null, key = '' } = {}) {
  const rng = S.ctx.rng; void key; for (const d of apart(n, 4, () => rng.next(), about ? [mulN(about, -1)] : [], 14)) { const e = normN(addN(about ? addN(d, about, 0.7) : d, [0, 1, 0, 0], up)), [s, l] = across4(e); leaf4(S, p, e, s, l, { ph: rng.next(), ...o, len: o.len * rng.range(0.75, 1.2), wid: o.wid * rng.range(0.85, 1.15) }) }
}
export { addN, apart, frame, lerpN, mulN, normN, ROLE, sub }
