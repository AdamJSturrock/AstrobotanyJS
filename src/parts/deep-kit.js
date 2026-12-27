// Tools for the plants of deep time and the plants of bone: trunks whose bark is real relief, moulds that are cut once and cast many
// times, leaves with veins that stand up, and fronds. Colour is always read from the same height the relief is made of.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, table, TAU, toWorld } from '../core/math.js'
import { blend, hex, ramp, tune } from '../core/color.js'
import { PlantMesh } from '../core/mesh.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { capsule, fbm3, n3, smax, smin, spots, stone } from './geology-kit.js'
import { ROLE } from '../motion.js'

export { add, blend, capsule, clamp, cross, curve, dist, dot, fbm, fbm3, frame, frames, GOLDEN, hex, lerp, mad, mix, mul, n3, noise, norm, perp, PlantMesh, PROFILES, ramp, ROLE, rotate, smax, smin, smooth, spots, stone, sub, surface, table, TAU, toWorld, tube, tune, turned }
export const UP = [0, 1, 0]
export const polar = (a, r = 1, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r]
/** 0..1..0 over t, with its top at c. */
export const hump = (t, c = 0.5, w = 0.3) => Math.exp(-(((t - c) / w) ** 2))
const fract = x => x - Math.floor(x)
/** A number 0..1 that belongs to whole numbers i, j. */
export const chance = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }

/** A line that sets off from p along d and bends: rise pulls it up (or down), sway sets it aside, n points. */
export function limbPath(rng, p, d, L, { rise = 0, wander = 0.1, n = 12, curl = 0, axis = null } = {}) {
  const pts = [p], side = perp(d), ph = rng.range(0, TAU), f = rng.range(0.8, 1.6); let q = p, e = norm(d); const ax = axis ?? norm(cross(e, UP).map((x, i) => x + (i === 0 ? 1e-3 : 0)))
  for (let i = 1; i <= n; i++) { const u = i / n; e = norm(add(e, add(mul(UP, rise / n), mul(rotate(side, d, ph + u * 3 * f), wander / n * 2.4 * Math.cos(u * 5 * f + ph))))); if (curl) e = norm(rotate(e, ax, curl * u / n * 2)); q = mad(q, e, L / n); pts.push(q) }
  return pts
}

/**
 * A trunk or limb whose skin is relief. pts: its middle line. r(t): radius in metres. h(a, s, t): height of the bark 0..1 at angle a,
 * s metres along, t 0..1. depth: how far the bark stands out, as a share of the radius. ink: ramp from the grooves to the ridges.
 * flat: 1 round .. 0.1 a strap, turned by turn(t). tint(c, h, t, a) may change the colour, lit(h, t, a) is light 0..1. flex(t), phase: how it sways. Returns { at(t, a) -> { p, n, o }, F }.
 */
export function trunk(ctx, m, pts, { r, h = null, depth = 0.1, sides = 24, rows = null, ink, tint = null, lit = null, glow = ctx.pal.glow, skin = [0.12, 0.25, 0], flex = t => t * 0.6, phase = 0.3, cap = 'round', foot = false, ao = 0.6, twist = 0, role = null, round = 0, flat = 1, turn = null }) {
  const n = rows ? ctx.k(rows, 8) : pts.length - 1, line = curve(pts, n), F = frames(line), L = F.length_ ?? 0, from = m.n, base = foot ? r(0) * 0.5 : 0
  if (turn) F.forEach(f => { const w = turn(f.t); f.x = rotate(f.x, f.y, w); f.z = rotate(f.z, f.y, w) })
  if (foot) { F.unshift({ ...F[0], o: mad(F[0].o, F[0].y, -base * 0.02), t: 0 }) }
  const rad = foot ? F.map((f, i) => i ? r(f.t) : 0.001) : null, H = ctx.height
  m.at().skin(...skin).flex(0).glow()
  const sec = (a, t) => { const e = h ? h(a, t * L, t) : 0.5; return 1 + depth * (e - 0.5) * 2 * (round ? smooth(1, 1 - round, t) : 1) }
  let row = 0
  tube(m, F, {
    keepRoot: true, sides: ctx.sides(sides), cap, twist, flat, square: 0, facets: 0, radius: rad ? t => { const v = rad[Math.min(row, rad.length - 1)]; row++; return v } : r, section: sec,
    paint: (t, a, p) => {
      const e = h ? h(a, t * L, t) : 0.5, f = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)), o = lerp(line[i], line[i + 1], f - i), low = 0.55 + 0.45 * smooth(0, H * 0.05, p[1])
      let c = ink(clamp(e)); if (tint) c = tint(c, e, t, a, p)
      m.root(o, F[Math.min(F.length - 1, i + 1)].y, false).bind(flex(t), phase).ink(c, low * mix(1 - ao * 0.75, 1, smooth(0, 0.7, e)))
      const g = lit ? lit(e, t, a, p) : 0; m.glow(glow, clamp(g) * ctx.lit)
    },
  })
  if (role !== null) m.markRole(from, role)
  m.recordLimb({ nodes: line.map((p, i) => ({ p, r: r(i / (line.length - 1)), t: i / (line.length - 1), flex: flex(i / (line.length - 1)), phase })), depth: foot ? 0 : 1 })
  m.glow()
  const at = (t, a = 0) => { const G = F.length > line.length ? F.slice(1) : F, f = clamp(t) * (G.length - 1), i = Math.min(G.length - 2, Math.floor(f)), k = f - i, A = G[i], B = G[i + 1], o = lerp(A.o, B.o, k), x = norm(lerp(A.x, B.x, k)), z = norm(lerp(A.z, B.z, k)), y = norm(lerp(A.y, B.y, k)), out = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), R = r(t) * sec(a - twist * t, t); return { o, y, n: out, p: mad(o, out, R), r: R, flex: flex(t), phase } }
  return { at, F: line, L, flex, phase }
}

/** Leaf cushions of a scale tree: rows of diamonds wound round a trunk. -> { h 0..1, eye 0..1 the scar in the middle, u, v } at angle a, height s. */
export function diamonds(a, s, n, tall, { wind = 1, sharp = 1.3 } = {}) {
  const x = a / TAU * n, y = s / tall, p = x + y, q = x - y * wind, u = fract(p) - 0.5, v = fract(q) - 0.5, e = 1 - Math.max(Math.abs(u), Math.abs(v)) * 2, up = (u - v), across = u + v
  return { h: clamp(e * sharp) ** 0.55, eye: smooth(0.21, 0.1, Math.hypot(across * 1.15, (up - 0.12) * 1)), u: across, v: up, id: chance(Math.floor(p), Math.floor(q)) }
}

/** Where a fin is thinner than the grid, a triangle can fold over and face inwards. Its corners are eased towards their neighbours and take
 *  the normal of the triangles round them, until none is left or five rounds are done. P, N: three numbers a point, I: triangles from point `from`. */
export function unfold(P, N, I, from = 0, count = P.length / 3) {
  const face = (a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
  for (let round = 0; round < 5; round++) {
    const bad = new Uint8Array(count); let any = 0
    for (let t = 0; t < I.length; t += 3) { const q = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], f = face(...q); let s = 0; for (const v of q) s += f[0] * N[v] + f[1] * N[v + 1] + f[2] * N[v + 2]; if (s < 0) { any++; for (const v of q) bad[v / 3 - from] = 1 } }
    if (!any) return
    const S = new Float64Array(count * 3), C = new Uint16Array(count), Q = new Float64Array(count * 3), ease = () => { for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e] - from; if (!bad[a]) continue; for (const d of [1, 2]) { const b = I[t + (e + d) % 3] * 3; for (let k = 0; k < 3; k++) S[a * 3 + k] += P[b + k]; C[a]++ } } }
    ease(); for (let i = 0; i < count; i++) if (bad[i]) for (let k = 0; k < 3; k++) P[(i + from) * 3 + k] += (S[i * 3 + k] / C[i] - P[(i + from) * 3 + k]) * 0.6
    for (let t = 0; t < I.length; t += 3) { const q = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; if (!bad[q[0] / 3 - from] && !bad[q[1] / 3 - from] && !bad[q[2] / 3 - from]) continue; const f = face(...q); for (const v of q) for (let k = 0; k < 3; k++) Q[v - from * 3 + k] += f[k] }
    for (let i = 0; i < count; i++) if (bad[i]) { const l = Math.hypot(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]); if (l > 0) for (let k = 0; k < 3; k++) N[(i + from) * 3 + k] = Q[i * 3 + k] / l }
  }
}

/** Cut a shape once out of a distance field f(x, y, z) in its own unit space. The same key gives the same mould all over a plant.
 *  thin: its struts are too fine to be cut coarsely, so from afar it stays nearly as fine. */
export function mould(ctx, key, f, { lo, hi, cell = 0.05, ao = 1, lip = 1.5, thin = false }) {
  return ctx.once('mould:' + key, () => {
    const s = new PlantMesh(), A = [], E = [], d = thin ? Math.max(0.6, ctx.detail) : Math.max(0.2, ctx.detail), got = stone({ detail: d, height: hi[1] - lo[1] }, s, f, { lo, hi, cell: cell * d ** -0.3, floor: false, ao, lip, paint: (p, n, dark, edge) => { A.push(dark); E.push(edge) } })
    const I = s.solid.slice(); unfold(got.P, got.N, I); return { P: got.P, N: got.N, A, E, n: got.n, I }
  })
}
/**
 * Cast a mould into the plant on frame F, size metres to its unit. look(p, n, ao, edge) sets ink, glow and skin; p is in the mould's
 * own space. on: { flex, phase } of what it sits on. swing: [metres, phase, along(p)] for soft things. part: true closes for the season.
 */
export function cast(ctx, m, d, F, size, look, { on = { flex: 0, phase: 0 }, swing = null, part = false, scale = null, role = null, glass = false, foot = [0, 0, 0] } = {}) {
  const from = m.n, list = m.list, S = scale ?? [1, 1, 1]
  m.bind(on.flex, on.phase).at(F, size).root(foot, UP, part).flex(0).glow(); glass ? m.glass() : m.thin(false)
  for (let i = 0; i < d.n; i++) {
    const x = d.P[i * 3], y = d.P[i * 3 + 1], z = d.P[i * 3 + 2]; let a = d.N[i * 3] / S[0], b = d.N[i * 3 + 1] / S[1], c = d.N[i * 3 + 2] / S[2]; if (scale) { const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l }
    look([x, y, z], [a, b, c], d.A[i], d.E[i]); if (swing) m.flex(swing[0] / size, swing[2]([x, y, z]), swing[1]); m.v(x * S[0], y * S[1], z * S[2], a, b, c)
  }
  for (let i = 0; i < d.I.length; i++) m.list.push(d.I[i] + from)
  m.list = list; if (role !== null) m.markRole(from, role); m.at().flex(0).glow(); return m
}

/** Turned shape with a smooth outline and a rim: profile [[r, h], ...] on frame F, scaled by R. section(a, v) bends it, paint(v, a, p) sets the brush. */
export function lathe(ctx, m, F, R, prof, { sides = 20, rows = null, section = null, lift = null, paint, thin = false, glass = false, smoothIt = true, part = true } = {}) {
  const n = rows ? ctx.k(rows, prof.length - 1) : prof.length - 1, line = smoothIt ? curve(prof, n).map(p => [Math.max(0, p[0]), p[1]]) : prof
  m.at(F, R).root([0, 0, 0], UP, part)
  surface(m, ctx.sides(sides), line.length - 1, (u, v) => { const [r, h] = line[Math.round(v * (line.length - 1))], a = u * TAU, k = section ? section(a, v) : 1; return [Math.cos(a) * r * k, h + (lift ? lift(a, v, r) : 0), Math.sin(a) * r * k] }, { loop: true, thin, glass, paint: (u, v, p, nn) => paint(v, u * TAU, p, nn) })
  m.at().flex(0).glow()
}

/** Outlines for leaves: half-width at v 0..1. */
export const OUTLINES = {
  tongue: v => Math.min(1, (v * 5) ** 0.7) * Math.sqrt(Math.max(0, 1 - (Math.max(0, v - 0.55) / 0.45) ** 2.4)) * (0.72 + 0.28 * v), lance: v => Math.sin(Math.PI * clamp(v) ** 0.75) ** 0.9, strap: v => Math.min(1, v * 9 + 0.4) * (1 - v ** 5) ** 0.7, fan: v => (0.08 + 0.92 * v ** 1.25) * Math.sqrt(Math.max(0, 1 - Math.max(0, v - 0.8) ** 2 * 25)),
  spade: v => Math.sin(Math.PI * clamp(v * 0.94 + 0.05) ** 0.55) ** 0.8, grass: v => (1 - v) ** 0.7 * Math.min(1, v * 12 + 0.5), drop: v => Math.sin(Math.PI * clamp(v) ** 1.5) ** 0.8,
}
/**
 * A leaf on frame F: grows along +y, faces +z. L long, W half as wide as it gets. bend: how far it curls over (radians), cup: how its
 * sides rise, relief(x, v) metres-free height (share of W) for veins or pleats, x -1..1 across. ink(x, v, e) -> colour; lit(x, v) -> light.
 */
export function blade(ctx, m, F, L, W, { shape = OUTLINES.lance, bend = 0.5, cup = 0.2, twist = 0, wave = 0, waves = 3, relief = null, deep = 0.12, nu = 6, nv = 10, ink, lit = null, glow = ctx.pal.glow2, skin = [0.7, 0.35, 0], flex = 0.18, phase = 0, on = null, ao = 0.5, part = true, along0 = 0, along1 = 1, amount = null } = {}) {
  const U = ctx.k(nu, 2) & ~1 || 2, V = ctx.k(nv, 4), mid = [[0, 0, 0]], ang = []; let y = 0, z = 0
  for (let j = 0; j <= V; j++) { const a = bend * (j / V) ** 1.2; ang.push(a); if (j) { y += Math.cos(a) / V * L; z += -Math.sin(a) / V * L; mid.push([0, y, z]) } }
  if (on) m.bind(on.flex, on.phase); m.at(F); if (part) m.root([0, 0, 0], UP, true); m.skin(...skin).glow()
  surface(m, U, V, (u, v) => {
    const j = Math.round(v * V), x = u * 2 - 1, w = W * Math.max(shape(v), 0.004), a = ang[j], c = cup * x * x * w + (relief ? relief(x, v) * deep * W : 0) + wave * W * Math.sin(v * waves * TAU + (x > 0 ? 1.3 : 0)) * x * x, tw = twist * v, X = x * w * Math.cos(tw) - c * Math.sin(tw), C = x * w * Math.sin(tw) + c * Math.cos(tw)
    return [X, mid[j][1] + Math.sin(a) * C, mid[j][2] + Math.cos(a) * C]
  }, { thin: true, flip: true, paint: (u, v) => { const x = u * 2 - 1, e = relief ? relief(x, v) : 0; m.flex(amount ?? L * flex, mix(along0, along1, v), phase).ink(ink(x, v, e), mix(1 - ao, 1, smooth(0, 0.35, v)) * (relief ? 0.78 + 0.22 * clamp(0.5 + e * 0.5) : 1)); const g = lit ? lit(x, v, e) : 0; m.glow(glow, clamp(g) * ctx.lit) } })
  m.at().flex(0).glow()
}

/**
 * A frond: a stalk along pts with leaflets on both sides. n pairs, len(t) metres, shape, wide (half width against length), sweep how far they
 * lean forward, hang. ink(t, x, v) -> colour. All of one frond sways as one. on: { flex, phase } of the stem it grows from.
 */
export function frond(ctx, m, pts, { r = 0.01, n = 16, from = 0.12, to = 1, len, wide = 0.2, shape = OUTLINES.lance, sweep = 0.5, hang = 0.2, lift = 0.15, bend = 0.4, cup = 0.15, stalk, ink, lit = null, glow = ctx.pal.glow2, on = { flex: 0, phase: 0 }, phase = 0, amount = null, nu = 2, nv = 5, up = UP, skin = [0.72, 0.3, 0], relief = null, deep = 0.1, sides = 6, tip = true, role = ROLE.LEAF } = {}) {
  const F = frames(pts), N = F.length - 1, L = F.length_, A = amount ?? L * 0.1, start = m.n, stem0 = [...F[0].o], ax = F[0].y, k = Math.max(4, Math.round(n * Math.max(0.35, Math.sqrt(ctx.detail))))
  m.bind(on.flex, on.phase).at().skin(0.25, 0.4)
  m.root(stem0, ax, true)
  tube(m, F, { keepRoot: true, sides: ctx.sides(sides), cap: 'round', square: 0, facets: 0, radius: t => r * mix(1, 0.22, t ** 0.8) * (1 + 0.6 * Math.exp(-t * 14)), paint: t => m.root(stem0, ax, true).flex(A, t * 0.92, phase).ink(stalk(t), 0.6 + 0.4 * t) })
  const place = (t, s) => {
    const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)), q = f - i, o = lerp(F[i].o, F[i + 1].o, q), y = norm(lerp(F[i].y, F[i + 1].y, q)); let side = cross(y, up); side = norm(Math.hypot(...side) < 0.05 ? F[i].x : side); const face = norm(cross(side, y)), l = len(t); if (l <= 0) return
    const d = norm(add(add(mul(side, s * Math.cos(sweep)), mul(y, Math.sin(sweep))), mul(face, lift))), nn = norm(add(face, mul(side, s * -hang))), g = frame(o, d, cross(d, nn)); const w = m.r.slice(), back = m.part
    blade(ctx, m, { o, x: g.x, y: g.y, z: norm(cross(g.x, g.y)) }, l * (k < n ? 1.05 : 1), l * wide * (k < n ? n / k * 0.85 : 1), { shape, bend, cup, nu, nv, relief: relief ? (x, v) => relief(x, v, t) : null, deep, ink: (x, v, e) => ink(t, x, v, e), lit: lit ? (x, v, e) => lit(t, x, v, e) : null, glow, skin, amount: A, along0: t * 0.92, along1: Math.min(1, t * 0.92 + 0.12), phase, ao: 0.4, part: true })
  }
  for (let i = 0; i < k; i++) { const t = mix(from, to, (i + 0.5) / k); place(t, 1); place(Math.min(to, t + 0.35 / k * (to - from)), -1) }
  // Everything of one frond grows from and closes towards its own foot.
  const R = m.rootA; for (let i = start; i < m.n; i++) { const j = i * 7; R[j] = stem0[0]; R[j + 1] = stem0[1]; R[j + 2] = stem0[2]; R[j + 3] = ax[0]; R[j + 4] = ax[1]; R[j + 5] = ax[2] }
  if (role !== null) m.markRole(start, role); m.at().flex(0).glow()
  return F
}

/** A bead, seed or drop. prof: a name in PROFILES or a profile. */
export function bead(ctx, m, p, d, size, { prof = 'ball', sides = 8, ink, glow = null, lit = 0, skin = [0.5, 0.7, 0], on = null, flex = 0, phase = 0, along = 1, glass = false, section = null } = {}) {
  if (on) m.bind(on.flex, on.phase); m.at().skin(...skin)
  turned(m, p, d, size, Array.isArray(prof) ? prof : PROFILES[prof], { sides: ctx.sides(sides), glass, section, paint: v => { m.flex(flex, along, phase).ink(ink(v), 0.6 + 0.4 * v).glow(glow ?? ctx.pal.glow, lit * ctx.lit * (typeof lit === 'function' ? 0 : 1)) } })
  m.flex(0).glow()
}

/** Ground a plant stands in: a low, broken mound of peat, sand, sinter or bone meal. kind sets its colour ramp. Returns the stone's points. */
export function ground(ctx, m, { R, h, ink, seed = 1, rough = 0.5, lit = null, glow = ctx.pal.glow, cell = null, gloss = 0.15, dip = 0 }) {
  const H = ctx.height, k = 1 / R
  return stone(ctx, m, (x, y, z) => { const q = Math.hypot(x, z) * (1 + 0.2 * n3(x * k * 1.7 + seed, 0, z * k * 1.7)), top = h * (smooth(R, R * 0.2, q) - dip * smooth(R * 0.6, 0, q)) + h * rough * smooth(R, R * 0.7, q) * (fbm3(x * k * 5 + seed, 3, z * k * 5, 3) * 0.7); return (y - top) * 0.72 + Math.max(0, q - R * 0.96) * 0.5 }, { lo: [-R * 1.2, -h * 0.2, -R * 1.2], hi: [R * 1.2, h * 1.5, R * 1.2], cell: cell ?? R * 0.045, paint: (p, n, ao, edge) => { const e = clamp(0.4 + 0.45 * n[1] * edge + 0.5 * fbm3(p[0] * k * 9 + seed, p[1] * k * 9, p[2] * k * 9, 3)); m.bind(0, 0).ink(ink(e), ao).skin(0.05, gloss); m.glow(glow, lit ? clamp(lit(p, n, ao, e)) * ctx.lit : 0) } })
}
/** Little darker or brighter, same hue. */
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
/** Evenly spread directions on a sphere's upper part: fn(i, dir). */
export const dome = (n, low, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const y = mix(1, low, (i + 0.5) / n), s = Math.sqrt(Math.max(0, 1 - y * y)), a = a0 + i * GOLDEN; fn(i, [Math.cos(a) * s, y, Math.sin(a) * s]) } }

/** Points of a stalk that rises from p along d and rolls up at its end, like the crook of a young fern. out: which way it rolls. */
export function crook(p, d, out, L, { turns = 1.6, size = 0.2, bow = 0.25, n = 46 } = {}) {
  d = norm(d); const ax = norm(cross(d, out)), pts = [p], straight = 0.62; let q = p, e = norm(add(d, mul(out, -bow))), total = turns * TAU
  for (let i = 1; i <= n; i++) { const u = i / n; if (u < straight) { e = norm(rotate(e, ax, bow * 1.6 / (n * straight))); q = mad(q, e, L * 0.86 / (n * straight)) } else { const v = (u - straight) / (1 - straight), rr = L * size * (1 - 0.82 * v); const da = total / (n * (1 - straight)); e = norm(rotate(e, ax, da)); q = mad(q, e, rr * da) } pts.push(q) }
  return pts
}
