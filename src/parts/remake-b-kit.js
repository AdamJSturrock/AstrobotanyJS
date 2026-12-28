// What the second drawings of the weakest plants share (src/families/remake-b.js): ribbed pods with lit seams, lobed leaves, twisted
// cords, petals, and rich colours that stay clear of white. Trunks, moulds and blades come from deep-kit.js.
import { add, bead, blade, blend, cast, chance, clamp, cross, curve, dist, dot, fbm, fbm3, frame, frames, GOLDEN, hump, lathe, lerp, limbPath, mad, mix, mould, mul, n3, noise, norm, OUTLINES, perp, polar, ramp, ROLE, rotate, shade, smax, smin, smooth, spots, stone, sub, surface, TAU, toWorld, trunk, tube, tune, turned, UP, crook } from './deep-kit.js'
import { lin2lab } from '../core/color.js'

export { add, bead, blade, blend, cast, chance, clamp, cross, curve, dist, dot, fbm, fbm3, frame, frames, GOLDEN, hump, lathe, lerp, limbPath, mad, mix, mould, mul, n3, noise, norm, OUTLINES, perp, polar, ramp, ROLE, rotate, shade, smax, smin, smooth, spots, stone, sub, surface, TAU, toWorld, trunk, tube, tune, turned, UP, crook }
export const { sin, cos, abs, max, min, PI, exp, hypot, round, floor } = Math
/** The side of a plant that posters see. Whatever has a face, a mouth or an open half turns there, give or take. */
export const FRONT = 1.07
/** The same hue, no lighter than hi and no darker than lo, with a little more colour: light parts keep their shape in the sun. */
export const rich = (c, hi = 0.68, k = 1.2, lo = 0) => { const l = lin2lab(c)[0]; return tune(c, l > hi ? hi - l : l < lo ? lo - l : 0, k) }
export const lightness = c => lin2lab(c)[0]
/** A frame that grows along y and faces z as nearly as it can. */
export const facing = (o, y, z) => { y = norm(y); let q = sub(z, mul(y, dot(z, y))); if (hypot(...q) < 1e-4) q = perp(y); q = norm(q); return { o, x: cross(y, q), y, z: q } }
export const still = { flex: 0, phase: 0.3 }

/** A seed pod on p along d, r wide and l long (half lengths about its middle), its ribs with light in the seams. */
export function pod(ctx, m, p, d, r, l, { ribs = 6, deep = 0.22, sides = 12, rows = 8, ink, lit = 0.6, glow = ctx.pal.glow, on = null, tail = 0.12, nose = 0.05, skin = [0.4, 0.75, 0], fat = 0.5, twist = 0, flex = 0, along = 1, phase = 0, warts = 0 } = {}) {
  const f = frame(p, d), S = max(ribs ? ribs * 2 : 5, ctx.sides(max(sides, ribs * (ctx.detail > 0.5 ? 4 : 2)))), V = ctx.k(rows, 5)
  if (on) m.bind(on.flex, on.phase)
  m.at(f).root([0, 0, 0], UP, true).skin(...skin)
  const seam = (a, v) => { const w = ribs ? abs(cos((a + twist * v) * ribs / 2)) : 1; return smooth(0, 0.5, w) }
  surface(m, S, V, (u, v) => { const a = u * TAU, q = v ** (0.5 / fat), R = v === 0 || v === 1 ? 0 : r * (mix(tail, nose, v) * (1 - sin(PI * q)) + sin(PI * q) ** 0.72) * (1 - deep * (1 - seam(a, v)) * sin(PI * q)) * (1 + warts * n3(cos(a) * 3 + p[0] * 40, v * 6, sin(a) * 3)); return [cos(a) * R, (v * 2 - 1) * l, sin(a) * R] },
    { loop: true, paint: (u, v) => { const e = seam(u * TAU, v); m.flex(flex, along, phase).ink(ink(e, v), 0.45 + 0.55 * e).glow(glow, clamp((1 - e) * lit * sin(PI * clamp(v)) ** 0.5) * ctx.lit) } })
  m.at().flex(0).glow()
}

/**
 * A leaf with lobes, as an open hand: from the stalk's end along +y, facing +z. lobes: directions and lengths [[angle, length], ...].
 * L its length, notch how deep it is cut between lobes. ink(e, v, a): e 0 blade .. 1 vein.
 */
export function hand(ctx, m, F, L, { lobes = [[0, 1], [0.95, 0.75], [-0.95, 0.75]], wide = 0.42, notch = 0.5, spread = 2.1, bend = 0.5, cup = 0.15, wave = 0.05, ink, lit = 0.5, glow = ctx.pal.glow2, on = null, flex = 0.12, phase = 0, skin = [0.7, 0.4, 0], nu = 18, nv = 6, teeth = 0 } = {}) {
  const U = ctx.k(nu, 8), V = ctx.k(nv, 3), shape = a => { let r = notch * 0.62, best = 9; for (const [c, l] of lobes) { const x = (a - c) / wide, k = l * exp(-(abs(x) ** 1.7) * 1.05); r = max(r, k); best = min(best, abs(a - c)) } return [r * (1 + teeth * abs(sin(a * 16))), best] }
  if (on) m.bind(on.flex, on.phase); m.at(F).root([0, 0, 0], UP, true).skin(...skin)
  surface(m, U, V, (u, v) => { const a = (u * 2 - 1) * spread, [s] = shape(a), r = L * v * s, x = sin(a) * r, y = cos(a) * r, q = y / L, w = bend * max(0, r / L); return [x, y * cos(w * 0.5) , -sin(w) * r * 0.55 + cup * L * abs(sin(a)) * v * v * s * 0.6 + wave * L * sin(a * 5 + phase * 7) * v * v] },
    { thin: true, flip: true, paint: (u, v) => { const a = (u * 2 - 1) * spread, [s, near] = shape(a), vein = smooth(0.12, 0.02, near * v) * (1 - v * 0.3), rib = smooth(0.75, 1, abs(sin(v * 11 - near * 5))) * 0.4 * smooth(0.05, 0.2, near), e = clamp(max(vein, rib)); m.flex(L * flex, v * s, phase).ink(ink(e, v, a), mix(0.55, 1, smooth(0, 0.4, v)) * (1 - 0.12 * e)).glow(glow, clamp(e * lit * (1 - v * 0.5)) * ctx.lit) } })
  m.at().flex(0).glow()
}

/** Cords wound round one line: n strands of radius r at distance w from it. ink(t, k). As a stem (default) or as one part. Returns the line's frames. */
export function cords(ctx, m, pts, { n = 2, r = 0.01, w = r * 0.9, turns = 6, sides = 7, ink, lit = null, glow = ctx.pal.glow, flex = () => 0, phase = 0.3, taper = t => 1, skin = [0.3, 0.5, 0], cap = 'round', part = null, amount = 0 } = {}) {
  const F = frames(pts), N = F.length - 1
  m.at().skin(...skin)
  for (let k = 0; k < n; k++) {
    const line = F.map((f, i) => { const a = k / n * TAU + f.t * turns * TAU, q = taper(f.t); return mad(mad(f.o, f.x, cos(a) * w * q), f.z, sin(a) * w * q) })
    tube(m, line, { keepRoot: true, sides: ctx.sides(sides), cap, square: 0, facets: 0, radius: t => r * taper(t), paint: (t, a, p) => { const i = round(t * N), g = lit ? lit(t, k, a) : 0; if (part) m.root(part.p, part.d ?? UP, true).flex(amount, t, phase).bind(part.flex ?? 0, part.phase ?? 0.3); else m.root(F[i].o, F[i].y, false).bind(flex(t), phase).flex(0); m.ink(ink(t, k, a), 0.62 + 0.38 * abs(cos(a / 2))).glow(glow, clamp(g) * ctx.lit) } })
  }
  if (!part) m.recordLimb({ nodes: pts.map((p, i) => ({ p, r: (r + w) * taper(i / N), t: i / N, flex: flex(i / N), phase })), depth: 0 })
  m.glow().flex(0); return F
}
/** A round tube as one soft part: feelers, threads, stalks of heads. pts in the plant's space, first point its root. */
export function feeler(ctx, m, pts, { r = 0.004, tip = 0.3, sides = 5, ink, lit = null, glow = ctx.pal.glow, on = still, amount = null, phase = 0, from = 0, to = 1, club = 0, skin = [0.5, 0.6, 0], cap = 'round', glass = false, role = null, root = null, mid = 0.5 } = {}) {
  const F = frames(pts), L = F.length_, A = amount ?? L * 0.12, s = m.n; m.at().bind(on.flex, on.phase).skin(...skin)
  tube(m, F, { keepRoot: true, sides: ctx.sides(sides), cap, glass, square: 0, facets: 0, radius: t => r * mix(1, tip, t ** (0.5 / mid)) * (1 + club * exp(-(((t - 0.97) / 0.06) ** 2))), paint: t => { m.root(root ?? pts[0], F[0].y, true).flex(A, mix(from, to, t), phase).ink(ink(t), 0.6 + 0.4 * t); const g = lit ? lit(t) : 0; m.glow(glow, clamp(g) * ctx.lit) } })
  if (role !== null) m.markRole(s, role); m.flex(0).glow(); return F
}
/** Points from p along d for L metres, bent by gravity (fall > 0 down, < 0 up) and rolled by curl at the end. */
export function arc(p, d, L, { fall = 0.6, n = 12, curl = 0, side = 0, wob = 0, seed = 0 } = {}) {
  const pts = [p]; let q = p, e = norm(d); const ax = norm(add(cross(e, UP), [1e-4, 0, 2e-4]))
  for (let i = 1; i <= n; i++) { const u = i / n; e = norm(add(e, mul(UP, -fall / n * (0.4 + 1.2 * u)))); if (curl) e = norm(rotate(e, ax, curl * 2.4 * u * u / n * 1.25)); if (side) e = norm(rotate(e, UP, side / n)); if (wob) e = norm(add(e, mul(perp(e), wob * noise(seed + u * 4, seed, 1.3) / n * 3))); q = mad(q, e, L / n); pts.push(q) }
  return pts
}
/** Roots that leave a foot of radius r and run along the ground, thin to a point. */
export function runners(ctx, m, r, { n = 6, long = 1, thick = r * 0.45, ink, lit = null, bumpy = 0.2, at = [0, 0, 0], high = 0.5, sides = 8 } = {}) {
  const rng = ctx.fork('runners').rng, a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + rng.range(-0.25, 0.25)) / n * TAU, L = long * rng.range(0.6, 1.1), th = thick * rng.range(0.7, 1.15), from = m.n, pts = []; let b = a, p = [at[0] + cos(a) * r * 0.35, r * high, at[2] + sin(a) * r * 0.35]
    pts.push(p); const N = ctx.k(12, 5); for (let k = 1; k <= N; k++) { const u = k / N; b += rng.range(-0.5, 0.5) / N * 5 * u; p = [p[0] + cos(b) * L / N, max(th * mix(0.75, 0.12, u), p[1] - r * high * 2.2 / N * (1 - u * 0.4)), p[2] + sin(b) * L / N]; pts.push(p) }
    m.at().skin(0.15, 0.35).bind(0, 0.3); const F = frames(pts)
    tube(m, F, { keepRoot: true, sides: ctx.sides(sides), square: 0, facets: 0, cap: 'point', radius: t => th * (1 - t) ** 0.8 * (1 + bumpy * sin(t * 23 + i)) + th * 0.03, paint: (t, q, P) => { const g = lit ? lit(t) : 0; m.root(pts[min(N, round(t * N))], F[min(N, round(t * N))].y, false).ink(ink(t), 0.45 + 0.55 * smooth(-0.6, 0.6, sin(q)) * (1 - 0.2 * t)).glow(ctx.pal.glow, g * ctx.lit) } })
    m.markRoot(from, [at[0], 0, at[2]])
  }
  m.glow()
}
/** One petal: base at the frame's origin, along +y, face +z, bent back (bend > 0 away from its face). A blade with rounded, soft edges. */
export const petal = (ctx, m, F, L, W, o) => blade(ctx, m, F, L, W, { shape: OUTLINES.spade, nu: 6, nv: 9, cup: 0.25, ...o })
/** n frames in a ring round f's axis: at radius r, leaning open radians away from the axis, faces inwards and up. fn(frame, i, angle) */
export function ring(f, n, r, open, fn, { turn = 0, up = 0, jitter = null } = {}) {
  for (let i = 0; i < n; i++) { const a = turn + (i + (jitter ? jitter() : 0)) / n * TAU, o = add(mul(f.x, cos(a)), mul(f.z, sin(a))), y = norm(add(mul(f.y, cos(open)), mul(o, sin(open)))), z = norm(sub(mul(f.y, sin(open)), mul(o, cos(open)))); fn(facing(add(mad(f.o, o, r), mul(f.y, up)), y, z), i, a) }
}
/** Bark: long broken ridges round a limb, 0 in the furrows .. 1 on the plates. */
export const barkOf = (seed, { ridges = 7, wind = 0.6, scale = 1 } = {}) => (a, s, t) => { const q = s * scale, w = a * ridges + wind * q * 6 + 1.6 * n3(cos(a) * 1.4 + seed, q * 5, sin(a) * 1.4), g = abs(sin(w / 2)), br = abs(n3(cos(a) * 2 + seed, q * 14, sin(a) * 2 + 7)); return clamp(smooth(0.05, 0.75, g) * (0.45 + 0.55 * smooth(0.02, 0.22, br))) }
/** A string held at both ends: it swings in the middle. a, b points, on: what it sits on at each end. */
export function chord(ctx, m, a, b, r, { ink, lit = null, glow = ctx.pal.glow, on = still, amount = 0, phase = 0, sides = 5, n = 12, sag = 0, bead = null, skin = [0.6, 0.9, 0.2] } = {}) {
  const N = ctx.k(n, 4), pts = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, p = lerp(a, b, u); p[1] -= sag * sin(PI * u); return p }), F = frames(pts); m.at().bind(on.flex, on.phase).skin(...skin)
  tube(m, F, { keepRoot: true, sides: ctx.sides(sides), cap: 'none', square: 0, facets: 0, radius: t => r * (1 + (bead ? bead(t) : 0)), paint: t => { const g = lit ? lit(t) : 0; m.root(a, F[0].y, true).flex(amount, sin(PI * t), phase).ink(ink(t), 1).glow(glow, clamp(g) * ctx.lit) } }); m.flex(0).glow()
}
/** The same line with its points evenly spaced, n + 1 of them, so a share of its count is a share of its length. */
export function even(pts, n) {
  const line = curve(pts, max(n * 3, pts.length * 6)), L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + dist(line[i], line[i - 1]))
  let k = 0; return Array.from({ length: n + 1 }, (_, i) => { const at = L.at(-1) * i / n; while (k < line.length - 2 && L[k + 1] < at) k++; return lerp(line[k], line[k + 1], clamp((at - L[k]) / (L[k + 1] - L[k] || 1))) })
}
