// Sea shells in two halves: scallops, giant clams, angel wings, thorn oysters. A valve grows from its hinge like a fan, and has two faces and a lip.
import { add, blend, clamp, cross, dot, fbm, grid, len, mad, merge, mix, mul, nacreOf, noise, norm, pearl, rotate, Shell, smooth, spine, sub, TAU, tune } from './shell-core.js'
import { band, coat, dyes } from './shell-coat.js'
import { cords, dyeOf, flames } from './shell-pigment.js'
import { spines } from './shell-spiral.js'

const K = (ctx, n) => ctx.k(n, 8)
/**
 * One valve: hinge at the origin, growing along +y, its back to +z. half: half its opening angle; edge(a) -> length at angle a (-1..1);
 * dome(u, a) -> height of its back; ribs(u, a) -> relief on both faces; wall: thickness; wave(a): how far the lip leaves its plane.
 * Points q: u from hinge to lip, v across 0..1, w as in whorls(). at(u, v) gives a place on the back.
 */
export function valve({ half = 1.1, edge = () => 1, dome, ribs = () => 0, inRibs = 0.7, wall = 0.03, nu = 90, nv = 160, mirror = 1, twist = 0, lean = null }) {
  const point = (u, v, h = 0, push = 0) => { const a = (v * 2 - 1), th = a * half + twist * u * u, R = edge(a) * u + push * wall * 0.8, thick = smooth(0, 0.25, u) * Math.min(1, (1 - Math.abs(a)) * 14), rib = ribs(u, a), z = dome(u, a) + rib - h * thick * Math.max(wall * 0.3, wall + rib * (1 - inRibs) * mirror * mirror); const p = [Math.sin(th) * R, Math.cos(th) * R, z * mirror]; return lean ? lean(p, u, a) : p }
  const rows = []; for (let j = 0; j <= nu; j++) rows.push([(j / nu) ** 0.85, 0, 0, 0]); for (let i = 1; i < 5; i++) { const a = i / 5 * Math.PI; rows.push([1, (1 - Math.cos(a)) / 2, Math.sin(a), i / 5]) } for (let j = nu; j >= 1; j--) rows.push([(j / nu) ** 0.85, 1, 0, 2 - j / nu]) // the same rows as outside, so the two faces never cross
  const X = [], S = grid(rows.map((_, j) => j), nv, (u, v, j) => { const r = rows[j]; X.push(ribs(r[0], v * 2 - 1)); return point(r[0], v, r[1], r[2]) }, { q: (u, v, j) => [rows[j][0], v, rows[j][3]], flip: mirror > 0, closeStart: false }); S.X = X; S.H = S.Q.filter((_, i) => i % 3 === 0).map(u => wall * smooth(0, 0.25, u))
  S.at = (u, v) => { const e = 2e-3, p = point(u, v), a = sub(point(u + e, v), point(u - e, v)), b = sub(point(u, v + e), point(u, v - e)), n = norm(cross(b, a)); return { p, n: mul(n, n[2] * mirror < 0 ? -1 : 1), y: norm(a), x: norm(b) } }
  S.point = point; return S
}
/** Turn a sheet about the hinge line (x) by a. */
export const hinge = (s, a, o = [0, 0, 0]) => { const c = Math.cos(a), k = Math.sin(a); for (const [A, w] of [[s.P, 1], [s.N, 0]]) for (let i = 0; i < A.length; i += 3) { const y = A[i + 1], z = A[i + 2]; A[i] += w * o[0]; A[i + 1] = y * c - z * k + w * o[1]; A[i + 2] = y * k + z * c + w * o[2] } return s }
const turnAt = (e, a) => { const c = Math.cos(a), k = Math.sin(a), f = v => [v[0], v[1] * c - v[2] * k, v[1] * k + v[2] * c]; return { p: f(e.p), n: f(e.n), y: f(e.y), x: f(e.x) } }
/** A light in the lap of a shell. */
const lamp = (ctx, k = 0.55, c = null) => q => { const n = q.n, f = 0.5 + 0.5 * n[1]; ctx.mesh.flex(0, 0.2, 0); const p = c ?? blend(ctx.pal.tip, ctx.pal.glow2, 0.22); ctx.mesh.ink(blend(tune(p, -0.12, 1.2), p, f), Math.max(0.6, q.ao)).skin(0.55, 1, 0.55).glow(blend(ctx.pal.glow, [1, 1, 1], 0.35), k * ctx.lit * ctx.g.glow) }

/** Pearl fans: a scallop open on its light. */
export function fan(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), nac = nacreOf(ctx), b = ctx.by ?? {}, n = Math.round(mix(11, 21, g.ribs) * (b.many ?? 1)), half = 1.02 * (b.half ?? 1), deep = 0.3 * (b.dome ?? 1), open = b.open ?? mix(0.7, 1.45, g.openness), dye = ctx.fork('dye').rng, F = dyeOf(ctx, 2.4) ?? flames(dye, { long: 2.4, n: 3.4, width: 0.36, wave: 0.9, tail: 3 })
  const ribs = (u, a) => (0.045 / Math.sqrt(b.many ?? 1) * u * (0.35 + 0.65 * smooth(0, 0.3, u))) * Math.cos(a * n * Math.PI) + 0.006 * Math.cos(a * n * Math.PI * 5) * u, edge = a => 1.02 - 0.1 * a * a + 0.012 * Math.cos(a * n * Math.PI), dome = k => (u, a) => k * (Math.sin(clamp(u * 1.02) * Math.PI * 0.62) - 0.5 * u * u * 0.7) * (1 - 0.55 * a * a) + k * 0.25 * u * (1 - a * a)
  const make = (mirror, k) => valve({ half, edge, dome: dome(k), ribs, wall: 0.028, nu: K(ctx, 84), nv: K(ctx, n * 12), mirror })
  const top = blend(D.skin, D.bone, 0.1), paint = coat(ctx, { ground: q => blend(top, D.warm, smooth(0.1, 0.0, q.u) * 0.6 + 0.5 * band(q.u, 0.62, 0.05) + 0.4 * band(q.u, 0.34, 0.04)), marks: [[1, blend(D.dye, D.warm, 0.4)]], high: 0.05, throat: 0.4, wear: 0.55, lines: 0.5, line: 26, inside: q => blend(nac(q.p, ctx.height * 0.8), tune(D.flesh, 0, 1.35), 0.75 * smooth(0.62, 1, q.u) + 0.3 * smooth(0.3, 0.0, q.u)), hum: q => 0.6 * band(q.u, 0.985, 0.012), along: q => q.u })
  const up = make(-1, deep), low = make(1, deep * 0.85); hinge(low, Math.PI / 2); hinge(up, Math.PI / 2 - open)
  const f = (t, v, w) => w > 0.001 ? -1 : F(t, v)
  S.add(low, paint, { fields: [f] }); if (!b.solo) S.add(up, paint, { fields: [f], sway: [0.016, q => q.u] })
  // Ears either side of the hinge.
  for (const s of [-1, 1]) for (const [a, k] of [[Math.PI / 2, 1], [Math.PI / 2 - open, -1]]) { if (b.solo && k < 0) continue; const e = grid(10, 12, (u, v) => { const x = v * 0.5, y = mix(-0.035, x * 0.66, u); return [s * x, y, k * (0.035 + 0.012 * Math.cos(u * 25)) * Math.min(1, v * 4) * (1 - 0.5 * v)] }); hinge(e, a); S.add(e, q => { m.flex(0, 0, 0).ink(blend(D.skin, D.bone, 0.3 + 0.4 * q.v), q.ao).skin(0.2, 0.6, 0.1).glow() }, { thin: true }) }
  const r = 0.2 * (b.pearl ?? 1); if (open < 0.5 || b.pearl === 0) return S.stand({ yaw: rng.range(-0.35, 0.35), tilt: 0.05, sunk: 0.03 }).write(); S.add(pearl([0, -0.12 + 0.17, 0.62], r, { n: K(ctx, 34) }), lamp(ctx, 0.6))
  const some = ctx.fork('seed').rng; for (let i = 0; i < 5; i++) { const a = some.range(-0.75, 0.75), d = some.range(0.55, 0.88), rr = some.range(0.03, 0.07); if (Math.hypot(Math.sin(a) * d, Math.cos(a) * d - 0.62) < 0.26) continue; S.add(pearl([Math.sin(a) * d, -0.13 + rr + 0.2 * d * d * 0.5, Math.cos(a) * d], rr, { n: K(ctx, 16) }), lamp(ctx, 0.35)) }
  S.stand({ yaw: rng.range(-0.35, 0.35), tilt: 0.05, sunk: 0.03 }).write()
}

/** Tidebowls: a giant clam, agape, with a pool and a garden in it. */
export function tidebowl(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), b = ctx.by ?? {}, n = (b.folds ?? rng.int(4, 5)) + 0.5, half = 1.0 * (b.half ?? 1), open = b.open ?? mix(0.2, 0.48, g.openness), dye = ctx.fork('dye').rng, C = dyeOf(ctx, 3) ?? cords(dye, { long: 3, n: 15, width: 0.4, dash: 0.5, beat: 2 })
  const fold = (u, a) => Math.cos(a * n * Math.PI) * u ** 1.5, edge = a => (1.34 - 0.3 * a * a) * (1 + 0.1 * Math.cos(a * n * Math.PI)), dome = (u, a) => 0.6 * (b.dome ?? 1) * Math.sin(u * 1.9) * (1 - 0.35 * a * a) - 0.1 * u * u
  const make = mirror => valve({ half, edge, dome, ribs: (u, a) => (0.11 + 0.08 * g.ribs) * fold(u, a) * mirror + 0.012 * Math.cos(a * n * Math.PI * 7) * u, inRibs: 0.95, wall: 0.06, nu: K(ctx, 84), nv: K(ctx, 168), mirror })
  const paint = coat(ctx, { ground: q => blend(blend(D.bone, D.skin, 0.35), D.deep, 0.5 * smooth(0.55, 0.0, q.u)), marks: [[1, blend(D.warm, D.skin, 0.4)]], lines: 0.7, line: 16, high: 0.15, throat: 0.25, gloss: 0.4, along: q => q.v })
  const sides = [make(1), make(-1)], L = []
  sides.forEach((s, i) => { const k = i ? -1 : 1, a = open * k; const r = ctx.fork('scales').rng
    // Leaf-like scales stand in rows up the back of each fold, one for every season it grew.
    for (let c = -Math.floor(n); c <= Math.floor(n); c++) { if (Math.abs(Math.cos(c * Math.PI) * k - 1) > 0.1 && Math.abs(c) > n) continue; const at = c / n * 2; for (let j = (ctx.part ?? 1) < 0.4 ? 3 : 0; j < 5; j++) { const v = 0.5 + (c * 2 + (k > 0 ? 0 : 1)) / n / 2, u = 0.34 + j * 0.145; if (v < 0.06 || v > 0.94) continue; const e = turnAt(s.at(u, v), a), W = 0.13 * u * (0.7 + 0.6 * g.spines), l = 0.12 * u * (0.4 + g.spines); L.push(grid(K(ctx, 6), K(ctx, 12), (p, q) => { const x = (q * 2 - 1), arch = Math.sqrt(Math.max(0, 1 - x * x)), o = mad(mad(mad(e.p, e.x, x * W * (0.8 + 0.35 * p)), e.n, arch * W * 0.45 * (0.4 + p) + p * l * 0.55), e.y, p * l * (0.6 + 0.6 * arch) + 0.012 * Math.sin(q * 20 + j) * p); return o })) } }
    hinge(s, a); S.add(s, paint, { fields: [(t, v, w) => w > 0.001 ? -1 : C(t, v)] }) })
  S.add(merge(L), q => { m.flex(0, 0.5, 0).ink(blend(blend(D.skin, D.bone, 0.35), blend(D.bone, [1, 1, 1], 0.3), q.u), Math.max(0.6, q.ao)).skin(0.5, 0.5, 0.05).glow(ctx.pal.glow, 0.06 * q.u * ctx.lit) }, { thin: true })
  // The pool: from wall to wall at one height, found by walking up the inside of each half until it breaks the surface.
  const level = 0.6, shore = sides.map((q, i) => { const k = i ? -1 : 1, a = open * k, c = Math.cos(a), z = Math.sin(a); return Array.from({ length: 49 }, (_, j) => { const v = 0.06 + 0.88 * j / 48; let p = null; for (let u = 0.05; u <= 1; u += 0.01) { const e = q.point(u, v, 0.7), y = e[1] * c - e[2] * z; p = [e[0], y, e[1] * z + e[2] * c]; if (y >= level) break } return p }) })
  const wide = shore[0].map((p, j) => Math.min(p[1], shore[1][j][1]) > level - 0.03), a0 = wide.indexOf(true), a1 = wide.lastIndexOf(true); if (open < 0.12 || a1 - a0 < 6) return S.stand({ yaw: 0.4, tilt: 0.3, sunk: 0.05, wide: 0.68 }).write()
  const bank = (i, v) => { const x = mix(a0, a1, v), j = Math.min(47, Math.floor(x)), f = x - j, A = shore[i][j], B = shore[i][j + 1]; return [mix(A[0], B[0], f), level, mix(A[2], B[2], f)] }, gap = x => { let d = 0.02; for (let j = a0; j <= a1; j++) if (Math.abs(shore[0][j][0] - x) < 0.05) d = Math.max(d, Math.min(shore[0][j][2], -shore[1][j][2])); return d * 0.85 }
  S.add(grid(K(ctx, 24), K(ctx, 44), (u, v) => { const A = bank(1, v), B = bank(0, v), p = [mix(A[0], B[0], u), 0, mix(A[2], B[2], u)]; p[1] = level + 0.008 * Math.sin(p[0] * 17 + p[2] * 11) * Math.sin(u * Math.PI); return p }), q => { const e = Math.abs(q.u * 2 - 1); m.flex(0, q.v, 0).ink(blend(ctx.pal.glow, D.deep, 0.45), 1).skin(0.6 - 0.2 * e ** 6, 1, 0.1).glow(ctx.pal.glow, (0.12 + 0.35 * e ** 8) * ctx.lit * g.glow) }, { glass: true })
  // The garden: small lit stems, each with a drop on it.
  const r = ctx.fork('garden').rng, N = Math.round(mix(16, 34, g.openness) * Math.min(1, 1.6 * (ctx.part ?? 1))), stems = [], beads = []
  for (let i = 0; i < N; i++) { const x = r.range(-0.6, 0.6), z = r.range(-0.8, 0.8) * gap(x), h = r.range(0.2, 0.75) * (1 - 0.7 * Math.abs(x)), y0 = level - 0.06, b = [r.range(-0.12, 0.12), 0, r.range(-0.12, 0.12)], top = [x + b[0], y0 + h, z + b[2]], w = r.range(0.012, 0.022); stems.push(grid(8, 6, (u, v) => { const a = v * TAU, R = w * (1.5 - u), q = u * u; return [x + b[0] * q + Math.cos(a) * R, y0 + h * u, z + b[2] * q + Math.sin(a) * R] }, { loop: true })); beads.push(pearl(top, r.range(0.025, 0.06), { n: K(ctx, 12), squash: 1.25 })) }
  S.add(merge(stems), q => m.flex(0, q.u, 0).ink(blend(ctx.pal.stem, ctx.pal.top, q.u), q.ao).skin(0.4, 0.4, 0).glow(ctx.pal.glow, 0.2 * q.u * ctx.lit), { sway: [0.02, q => q.u], loose: true }); S.add(merge(beads), q => m.flex(0, 1, 0).ink(blend(ctx.pal.rim, ctx.pal.glow2, 0.4), 1).skin(0.6, 0.9, 0.2).glow(ctx.pal.glow2, 0.75 * ctx.lit * g.glow), { sway: [0.02, () => 1], loose: true })
  S.stand({ yaw: 0.4, tilt: 0.3, sunk: 0.05, wide: 0.68 }).write()
}

/** Angelwings: long ribbed wings on one hinge, set up on the sand. Every rib is a feather, longest at the shoulder and shorter down the trailing edge. */
export function wing(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), b = ctx.by ?? {}, n = Math.round(mix(15, 25, g.ribs)), open = b.open ?? mix(0.1, 0.55, g.openness), half = 0.86 * (b.half ?? 1), sweep = b.sweep ?? 0.98, pairs = b.pairs ?? 1
  const long = a => mix(0.8, 1.12, smooth(-1, -0.45, a)) - 0.74 * smooth(-0.5, 1, a) ** 0.9, feather = a => { const f = Math.abs(((a * n / 2 + 0.5) % 1 + 1) % 1 - 0.5) * 2; return 1 - f * f } // rounded ends, notched between
  const make = (s, k) => { const c = Math.cos(sweep - k * 0.28), z = Math.sin(sweep - k * 0.28), lean = (p, u, a) => { const x = p[0] * c + p[1] * z, y = -p[0] * z + p[1] * c; return [s * (x * 1.25 + 0.03), y * 1.25 + 0.26 * x * x + 0.1 * x, p[2] + 0.2 * u ** 3] }; return valve({ half, edge: a => long(a) * (1 - 0.1 * (1 - feather(a))), dome: (u, a) => 0.3 * (b.dome ?? 1) * Math.sin(u * 2.5) * (1 - 0.5 * a * a), ribs: (u, a) => 0.022 * smooth(0, 0.2, u) * (feather(a) * 2 - 1.1) + 0.008 * u * Math.max(0, Math.cos(u * 44 + 2 * feather(a))) ** 3, wall: 0.02, inRibs: 0.95, nu: K(ctx, 110), nv: K(ctx, n * 8), lean }) }
  const r = ctx.fork('quills').rng, L = [], pale = blend(D.bone, [1, 0.98, 0.96], 0.65), blush = tune(D.flesh, -0.04, 1.5)
  for (let k = 0; k < pairs; k++) for (const s of b.solo ? [1] : [-1, 1]) {
    const w = make(s, k), far = k ? 0.72 : 1, set = v => { const p = rotate(v, [0, 1, 0], s * open * -1); return p }, put = q => { for (let i = 0; i < q.P.length; i += 3) { const p = set([q.P[i], q.P[i + 1], q.P[i + 2]]), d = set([q.N[i], q.N[i + 1], q.N[i + 2]]); for (let a = 0; a < 3; a++) { q.P[i + a] = p[a] * far + (a === 2 ? -0.16 * k : 0); q.N[i + a] = d[a] } } return q }
    // White along each feather, flushed in the furrows and at the shoulder, with light in the edge.
    const paint = coat(ctx, { ground: q => blend(blush, pale, smooth(-0.016, 0.006, q.x) * smooth(0.02, 0.26, q.u) * (1 - 0.65 * smooth(0.9, 1, q.u))), high: 0.03, wear: 0.4, lines: 0.5, line: 20, throat: 0.35, gloss: 0.5, soft: 0.45, hum: q => 0.8 * band(q.u, 0.99, 0.018) + 0.3 * smooth(-0.012, -0.022, q.x) * smooth(0.25, 0.8, q.u), along: q => q.u })
    if (s < 0) { const T = w.T; for (let i = 0; i < T.length; i += 3) { const a = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = a } for (let i = 0; i < w.N.length; i++) w.N[i] *= -1 }
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) / n * 2; if (Math.abs(a) > 0.96) continue; const e = w.at(0.985, 0.5 + a / 2); L.push(put(spine(e.p, norm(add(e.y, mul(e.n, 0.1))), r.range(0.8, 1.1) * 0.26 * mix(0.2, 1.2, g.spines) * mix(1.25, 0.5, (a + 1) / 2), 0.022, { to: [0, 1, 0], curl: 0.5, sides: 8, rows: 8, foot: 0.4, gutter: 0.6 }))) }
    S.add(put(w), paint)
  }
  S.add(merge(L), spines(ctx, pale, tune(blush, 0.05, 1.2), { lit: 0.8, soft: 0.5 }))
  if (!b.solo) S.add(pearl([0, 0.34, 0.1], 0.13, { n: K(ctx, 26), squash: 1.15 }), lamp(ctx, 0.9))
  S.stand({ yaw: 0.1, tilt: 0.02, sunk: 0.04, wide: 0.62 }).write()
}

/** Thornlocks: shut, or nearly, and spined all over like a burning bush. The light leaks out along the lips. */
export function thorn(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), b = ctx.by ?? {}, n = b.ribs ?? 15, half = 1.35 * (b.half ?? 1), open = b.open ?? mix(0.05, 0.42, g.openness), C = dyeOf(ctx, 3) ?? cords(ctx.fork('dye').rng, { long: 3, n: 21, width: 0.5, dash: 0.25 }), r = ctx.fork('thorns').rng, L = []
  const make = mirror => valve({ half, edge: a => 1 - 0.13 * a * a + 0.018 * Math.cos(a * n * Math.PI), dome: (u, a) => 0.52 * (b.dome ?? 1) * Math.sin(u * 1.9) * (1 - 0.45 * a * a) - 0.26 * u ** 3, ribs: (u, a) => (0.02 + 0.03 * g.ribs) * u * Math.cos(a * n * Math.PI) + 0.006 * Math.cos(u * 90) * u, wall: 0.035, nu: K(ctx, 84), nv: K(ctx, 170), mirror })
  const hot = tune(D.skin, 0, 1.25), paint = coat(ctx, { ground: q => blend(hot, D.bone, 0.75 * smooth(0.28, 0.02, q.u)), marks: [[1, tune(D.warm, -0.04, 1.2)]], high: 0.05, throat: 1.1, lines: 0.5, line: 30, gloss: 0.5, wear: 0.3 })
  for (const k of b.solo ? [1] : [1, -1]) {
    const s = make(k), a = open * k
    for (let row = 0; row < 7; row++) { const u = 0.36 + row * 0.1; for (let i = 0; i < n - 1; i++) { const v = 0.5 + (i - (n - 2) / 2) * 2 / n / 2; if ((i + row) % 2 || r.chance(0.1)) continue; if (b.sparse && row % b.sparse) continue; const e = turnAt(s.at(u, v), a), big = (b.reach ?? 1) * r.range(0.6, 1.2) * mix(0.18, 0.62, g.spines) * (0.55 + 0.6 * u), side = norm(add(e.n, add(mul(e.y, 0.75), [r.range(-0.2, 0.2), r.range(-0.1, 0.2), r.range(-0.2, 0.2)]))); L.push(spine(e.p, side, big, (0.026 + 0.012 * u) * (b.stout ?? 1), { to: norm(add(e.y, [r.range(-0.6, 0.6), 0.4, r.range(-0.6, 0.6)])), curl: r.range(0.4, 1.1), gutter: 0.6, leaf: r.chance(b.leaf ?? 0.3) ? 0.7 : 0, frill: 3, sides: ctx.sides(9), rows: K(ctx, 11), foot: 1.4 })) } }
    hinge(s, a); S.add(s, paint, { fields: [(t, v, w) => w > 0.001 ? -1 : C(t, v)] })
  }
  S.add(merge(L), spines(ctx, hot, blend(D.bone, ctx.pal.tip, 0.5), { lit: 0.6, from: 0.05, soft: 0.35 }))
  S.add(pearl([0, 0.55, 0], 0.17, { n: K(ctx, 24) }), lamp(ctx, 1))
  S.stand({ yaw: 0.75, tilt: -0.12, roll: 0.12, sunk: 0.04, wide: 0.8 }).write()
}
