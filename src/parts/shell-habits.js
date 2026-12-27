// The lives a shell can have. A kind of shell is one way of building; its seeds differ in how it grew (tall, squat, open, uncoiled), in
// company (alone, a pair, a heap, a colony on a rock, a mother with young on her back), in what happened to it (sawn open, broken,
// rolled thin by the sea, overgrown) and in what it is made of. Neighbouring seeds never share a habit, and the poster seed keeps the first.
//
// A habit is a small table, read by the builders through ctx.by:
//   turns, grow, drop, off, sx, sy, wall, spire, unwind: the spiral (whorls() in shell-core.js); half, dome, sx, sy, open: valves; other names: one builder's own
//   g: { dial: value } pulls a dial towards a value (the dial still counts), hand: -1 winds it the other way, pose: { yaw, tilt, roll, sunk } or a function of
//   the usual pose, size: how large beside its fellows, group: company, cut: 'sawn' | 'bite' | 'worn', of: what it is made of, dye: which pattern
import { frame } from '../core/math.js'
import { add, blend, clamp, cross, dot, fbm, grid, len, mad, merge, mix, mul, nacreOf, noise, norm, pearl, rotate, Shell, smooth, sub, TAU, tune } from './shell-core.js'
import { dyes } from './shell-coat.js'

/** What a shell is made of, beside its own glaze: changes the brush after the coat has set it. q.w above 0 is the lip and the inside. */
const lum = c => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1
export const MATTERS = {
  own: null,
  chalk: () => (m, q) => { const c = m.c, l = lum(c), k = 0.45; if (q.w > 0.999) { m.s[1] *= 0.4; m.g[3] *= 0.7; return } for (let i = 0; i < 3; i++) c[i] = mix(mix(c[i], l, k), [0.86, 0.82, 0.74][i], 0.34); m.s[0] = 0.06; m.s[1] = 0.04; m.s[2] = 0; m.g[3] *= 0.45 },
  matte: () => (m, q) => { if (q.w > 0.999) return; const c = m.c, l = lum(c); for (let i = 0; i < 3; i++) c[i] = clamp(l + (c[i] - l) * 1.25) * 0.94; m.s[1] = 0.14; m.s[2] = 0; m.s[0] = 0.2 },
  glaze: () => (m, q) => { if (q.w > 0.999) return; const c = m.c; for (let i = 0; i < 3; i++) c[i] = c[i] ** 1.35 * 0.92; m.s[1] = 1; m.s[0] = 0.1 },
  pearl: ctx => { const nac = nacreOf(ctx, 0.9), H = ctx.height; return (m, q) => { const c = nac(q.p, H * 0.6, 0.6 * q.n[1]), k = q.w > 0.999 ? 0.3 : 0.74, d = lum(m.c); for (let i = 0; i < 3; i++) m.c[i] = mix(m.c[i], c[i] * (0.45 + 0.6 * smooth(0.02, 0.5, d)), k); m.s[1] = 0.95; m.s[2] = 0.8 } },
  metal: ctx => { const D = dyes(ctx), t = ctx.once('ore', r => r.pick([[1, 0.76, 0.36], [0.95, 0.52, 0.32], [0.82, 0.86, 0.92], [0.45, 0.62, 0.6]])), tint = blend(t, D.warm, 0.22); return (m, q) => { if (q.w > 0.999) return; const d = smooth(0.0, 0.4, lum(m.c)), y = q.n[1] + 0.35 * q.n[0], sky = 0.18 + 0.82 * smooth(-0.1, 0.85, y) + 0.3 * smooth(-0.35, -0.8, y) - 0.22 * Math.exp(-((y / 0.13) ** 2)), v = clamp(sky) * mix(0.28, 1, d); for (let i = 0; i < 3; i++) m.c[i] = clamp(tint[i] * v); m.s[0] = 0; m.s[1] = 1; m.s[2] = 0.3 } },
  lit: ctx => (m, q) => { if (q.w > 0.999) return; const d = smooth(0.02, 0.45, lum(m.c)), was = m.g[3], g = blend(ctx.pal.glow, m.c, 0.4), a = clamp(0.27 * d * ctx.lit * (0.5 + 0.7 * (ctx.g.glow ?? 0.6))); if (a > was) m.glow(g, a); m.s[0] = 0.75; m.s[1] = 0.55; for (let i = 0; i < 3; i++) m.c[i] *= mix(0.5, 1, d) },
  glass: ctx => { const D = dyes(ctx); return (m, q) => { const d = lum(m.c), c = blend(ctx.pal.glow, D.skin, 0.4), k = smooth(0.35, 0.05, d); for (let i = 0; i < 3; i++) m.c[i] = mix(mix(m.c[i], c[i], 0.6), m.c[i], k); m.s[0] = clamp(0.93 - 0.55 * k - (q.x ?? 0) * 1.4, 0.2, 0.95); m.s[1] = 1; m.s[2] = 0.25; m.g[3] = Math.min(m.g[3] * 0.4, 0.22); if (m.g[3] < 0.04) m.glow(ctx.pal.glow, 0.04 * ctx.lit) } },
}
export const MATTER_NAMES = Object.keys(MATTERS).slice(1)

/** Another ctx for one of several shells: its own draws, its own size, a coarser mesh when there are many. */
function child(ctx, key, by, share, height) {
  const k = 1 / Math.sqrt(share), wrap = c => ({ ...c, by, height, part: 1 / share, matter: by.matter, g: dials(ctx.g, by.g), k: (n, min = 3) => ctx.k(n * k, min), sides: n => Math.max(4, ctx.sides(Math.max(5, n * Math.max(0.55, k)))), fork: l => wrap(ctx.fork(key + l)) })
  return key ? wrap({ ...ctx, rng: ctx.fork(key + 'body').rng }) : wrap(ctx)
}
/** Dials pulled towards what the habit wants; whorls are multiplied. */
const dials = (g, want) => { if (!want) return g; const o = { ...g }; for (const k in want) if (k in o) o[k] = k === 'whorls' ? o[k] * want[k] : clamp(mix(want[k], o[k], 0.3)); return o }

/** Move a standing shell: turn it about up, lean its up towards `up`, make it k times as large and set it at o. */
function settle(S, { o = [0, 0, 0], up = [0, 1, 0], yaw = 0, k = 1 }) {
  const F = frame([0, 0, 0], up), c = Math.cos(yaw), s = Math.sin(yaw), X = add(mul(F.x, c), mul(F.z, s)), Z = add(mul(F.z, c), mul(F.x, -s)), Y = F.y, turn = p => [0, 1, 2].map(i => X[i] * p[0] + Y[i] * p[1] + Z[i] * p[2])
  for (const e of S.pieces) { const { P, N, H } = e.sheet; for (const [A, w] of [[P, 1], [N, 0]]) for (let i = 0; i < A.length; i += 3) { const p = turn([A[i], A[i + 1], A[i + 2]]); for (let a = 0; a < 3; a++) A[i + a] = w ? p[a] * k + o[a] : p[a] } if (H) for (let i = 0; i < H.length; i++) H[i] *= k; if (e.pivot) e.pivot = add(mul(turn(e.pivot), k), o) }
  S.box = null; return S
}
const box = S => { if (S.box) return S.box; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const e of S.pieces) { const { P } = e.sheet; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i] } } return S.box = { lo, hi, w: [0, 1, 2].map(a => hi[a] - lo[a]) } }
/** Places on the outside of a shell, at least `gap` apart, that ok(p, n) likes. Looked for from fixed points round it, so they stay where they are at every level of detail. */
function places(S, rng, n, gap, ok) {
  const out = [], b = box(S), c = [0, 1, 2].map(a => (b.lo[a] + b.hi[a]) / 2), L = []
  for (const e of S.pieces) { if (e.glass && e.loose || e.sheet.n < 60) continue; const { P, N, Q, C } = e.sheet, step = Math.max(1, Math.floor(e.sheet.n / 5000)); for (let i = 0; i < e.sheet.n; i += step) { if (Q[i * 3 + 2] > 0.001 || C?.[i] > -0.02) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; if (ok(p, q)) L.push({ p, n: q }) } }
  for (let t = 0; t < n * 5 && out.length < n; t++) { const d = rng.dir(), from = [0, 1, 2].map(a => c[a] + d[a] * b.w[a] * 0.62); let best = 1e9, at = null; for (const e of L) { const x = (e.p[0] - from[0]) ** 2 + (e.p[1] - from[1]) ** 2 + (e.p[2] - from[2]) ** 2; if (x < best) { best = x; at = e } } if (at && out.every(o => Math.hypot(o.p[0] - at.p[0], o.p[1] - at.p[1], o.p[2] - at.p[2]) > gap)) out.push(at) }
  return out
}

/** Old shell-rock: what a colony sits on. */
function mound(ctx, M, R, h, seed) {
  const D = dyes(ctx), pt = (u, v) => { const a = v * TAU, r = u * (1 + 0.16 * noise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7, 3)) * R, x = Math.cos(a) * r, z = Math.sin(a) * r, k = 1 - u ** 2.2; return [x, h * k * (1 + 0.35 * noise(x / R * 2.3 + seed, z / R * 2.3, 1)) + h * 0.09 * noise(x / R * 9, z / R * 9, seed) * Math.sqrt(k), z] }
  M.add(grid(ctx.k(30, 6), ctx.k(56, 10), pt, { loop: true, flip: true, closeStart: true }), q => { const f = fbm(q.p[0] * 9 / R, q.p[1] * 9 / R, q.p[2] * 9 / R, 3), c = blend(tune(D.deep, 0.02, 0.45), D.bone, clamp(0.38 + f * 0.7)); M.m.flex(0, 0.1, 0).ink(c, q.ao).skin(0.05, 0.12, 0).glow() })
  return (x, z) => { const a = Math.atan2(z, x) / TAU, r = Math.hypot(x, z) / (R * (1 + 0.16 * noise(Math.cos(a * TAU) * 1.7 + seed, Math.sin(a * TAU) * 1.7, 3))), p = pt(Math.min(1, r), a), e = 0.03, f = (u, v) => pt(clamp(u), v), n = norm(cross(sub(f(r, a + e), f(r, a - e)), sub(f(r + e, a), f(r - e, a)))); return { p, n: n[1] < 0 ? mul(n, -1) : n } }
}

/** What settles on a shell that has lain a long time: barnacle houses, chalk tubes, crystals or a garden. */
const CRUST = {
  barnacle: (ctx, D, r) => ({ make: (e, s) => { const F = frame(e.p, e.n), prof = [[1.05, -0.12], [0.86, 0.4], [0.62, 0.92], [0.5, 1.02], [0.42, 0.9], [0.3, 0.3], [0, 0.22]], z = r.range(0, 6); return grid(prof.length - 1, ctx.sides(14), (u, v, j) => { const a = v * TAU, k = prof[j][0] * s * (1 + 0.1 * Math.cos(a * 6 + z) * (j < 4)); return add(F.o, add(add(mul(F.x, Math.cos(a) * k), mul(F.z, Math.sin(a) * k)), mul(F.y, prof[j][1] * s * (1 + 0.12 * Math.cos(a * 6 + z))))) }, { loop: true, closeEnd: true }) },
    look: q => ctx.mesh.flex(0, 0.4, 0).ink(blend(blend(D.bone, D.flesh, 0.35 * Math.abs(Math.sin(q.v * TAU * 3))), D.deep, smooth(0.7, 0.95, q.u)), q.ao).skin(0.1, 0.2, 0).glow(ctx.pal.glow2, 0.55 * smooth(0.8, 1, q.u) * ctx.lit), size: [0.028, 0.085], n: 34 }),
  tubes: (ctx, D, r) => ({ make: (e, s) => { let p = mad(e.p, e.n, -s * 0.2), d = norm(add(e.n, mul(r.dir(), 0.7))), ax = r.dir(); const pts = [], N = 14, L = s * r.range(4, 8); for (let j = 0; j <= N; j++) { pts.push(p); d = norm(add(rotate(d, ax, 0.3), mul(e.n, 0.1))); p = mad(p, d, L / N); p[1] = Math.max(p[1], s * 0.3) } const fr = pts.map((o, j) => frame(o, sub(pts[Math.min(N, j + 1)], pts[Math.max(0, j - 1)]), j ? undefined : ax)); for (let j = 1; j <= N; j++) fr[j] = frame(pts[j], fr[j].y, fr[j - 1].x); const S = ctx.sides(8); return grid(N + 3, S, (u, v, j) => { const i = Math.min(j, N), f = fr[i], a = v * TAU, R = s * 0.34 * mix(0.55, 1, i / N) * (j <= N ? 1 + 0.12 * Math.cos(j * 2.6) + (j === N ? 0.25 : 0) : [0.8, 0.6, 0][j - N - 1]), back = j > N ? -s * 0.35 * (j - N - 1) : 0; return add(mad(f.o, f.y, back), add(mul(f.x, Math.cos(a) * R), mul(f.z, Math.sin(a) * R))) }, { loop: true, closeEnd: true }) },
    look: q => ctx.mesh.flex(0, q.u, 0).ink(blend(D.bone, D.warm, 0.25 + 0.3 * Math.sin(q.u * 40)), q.ao).skin(0.15, 0.3, 0).glow(ctx.pal.glow2, 0.8 * smooth(0.86, 1, q.u) * ctx.lit), size: [0.03, 0.07], n: 18 }),
  crystal: (ctx, D, r) => ({ make: (e, s) => { const F = frame(e.p, norm(add(e.n, mul(r.dir(), 0.45)))), L = r.range(2.2, 5), rows = [[0.9, -0.4], [1, 0.2], [0.94, L * 0.78], [0.94, L * 0.78], [0, L]]; return grid(rows.length - 1, 12, (u, v, j) => { const i = Math.floor(v * 12 / 2 + 1e-6), a = (i + (Math.round(v * 12) % 2)) / 6 * TAU, k = rows[j][0] * s * 0.5; return add(F.o, add(add(mul(F.x, Math.cos(a) * k), mul(F.z, Math.sin(a) * k)), mul(F.y, rows[j][1] * s))) }, { loop: true }) },
    look: q => ctx.mesh.flex(0, q.u, 0).ink(blend(blend(ctx.pal.glow, [1, 1, 1], 0.35), D.deep, 0.5 * (1 - q.u)), 1).skin(0.6, 1, 0.1).glow(ctx.pal.glow, (0.15 + 0.5 * (1 - q.u) ** 2) * ctx.lit), size: [0.035, 0.1], n: 26 }),
  garden: (ctx, D, r) => ({ make: (e, s) => { const b = norm(add(e.n, [r.range(-0.3, 0.3), 0.9, r.range(-0.3, 0.3)])), L = s * r.range(4, 8.5), S = ctx.sides(7), F = frame(e.p, e.n); return grid(12, S, (u, v, j) => { const f = Math.min(1, j / 8), o = add(mad(e.p, e.n, L * f * 0.45), mul(b, L * 0.6 * f * f)), a = v * TAU, R = j <= 7 ? s * 0.13 * (1.5 - f) : s * [0.12, 0.42, 0.52, 0.36, 0][j - 8], up = j > 8 ? s * (j - 8) * 0.3 : 0; return add(mad(o, b, up), add(mul(F.x, Math.cos(a) * R), mul(F.z, Math.sin(a) * R))) }, { loop: true, closeEnd: true }) },
    look: q => { const t = smooth(0.62, 0.75, q.u); ctx.mesh.flex(0, q.u, 0).ink(blend(blend(ctx.pal.stem, ctx.pal.top, q.u), ctx.pal.glow2, t), q.ao).skin(0.5, 0.6, 0).glow(ctx.pal.glow2, (0.08 + 0.8 * t) * ctx.lit) }, size: [0.03, 0.06], n: 34 }),
}
function overgrow(ctx, M, S, kind, H) {
  const r = ctx.fork('crust').rng, D = dyes(ctx), c = CRUST[kind](ctx, D, r), side = r.range(-0.8, 0.8), way = [Math.sin(side), 0.75, Math.cos(side) * 0.6], b = box(S), z = r.range(0, 99), L = []
  // Thick on the side that lay up, in patches, and nothing on the rest.
  const at = places(S, r, c.n, H * c.size[0] * 1.2, (p, n) => dot(n, way) > 0.12 && noise(p[0] * 4 / H + z, p[1] * 4 / H, p[2] * 4 / H) > -0.18); for (const e of at) L.push(c.make(e, H * mix(c.size[0], c.size[1], r.next() ** 1.8)))
  if (L.length) M.add(merge(L), c.look)
}

/** Where a shell is cut: above 0 is gone. p in the shell's own space, before it stands; R its size there. */
const CUTS = {
  /** Down the axis, as a museum does it, and turned a little to the eye. */
  sawn: (ctx, lo, hi, by) => { const r = ctx.fork('saw').rng; if (by.saw === 'flat') return p => p[1]; const a = by.saw ?? r.range(0.05, 0.5), n = [Math.sin(a), 0, Math.cos(a)]; return p => p[0] * n[0] + p[2] * n[2] },
  /** One or two bites, with an edge that broke. */
  bite: (ctx, lo, hi, by) => { const r = ctx.fork('bite').rng, R = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, c = [0, 1, 2].map(i => (lo[i] + hi[i]) / 2), z = r.range(0, 99), B = Array.from({ length: r.int(1, 2) }, (_, i) => { const a = (by.biteAt ?? 0.2) + r.range(-0.5, 0.5) + i * 2.2, y = (by.biteY ?? 0) + r.range(-0.35, 0.45) - i * 0.3; return { o: [c[0] + Math.sin(a) * (hi[0] - lo[0]) * 0.46, c[1] + y * (hi[1] - lo[1]) * 0.5, c[2] + Math.cos(a) * (hi[2] - lo[2]) * 0.46], r: R * r.range(0.36, 0.52) * (i ? 0.6 : 1) } }); return p => { let f = -1e9; for (const b of B) { const d = b.r * (1 + 0.32 * noise(p[0] * 2.6 / R + z, p[1] * 2.6 / R, p[2] * 2.6 / R) + 0.12 * noise(p[0] * 8 / R, p[1] * 8 / R + z, p[2] * 8 / R)) - Math.hypot(p[0] - b.o[0], p[1] - b.o[1], p[2] - b.o[2]); if (d > f) f = d } return f } },
  /** Rolled by the sea: the thin parts are gone and what is left is round. */
  worn: (ctx, lo, hi, by) => { const r = ctx.fork('sea').rng, R = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, c = [0, 1, 2].map(i => (lo[i] + hi[i]) / 2), z = r.range(0, 99), d = norm([r.range(0.2, 1), r.range(-0.5, 0.9), r.range(0.1, 1)]), off = r.range(0.16, 0.42) * R; return p => { const x = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], w = 0.36 * R * noise(x[0] * 1.8 / R + z, x[1] * 1.8 / R, x[2] * 1.8 / R); return Math.max(dot(x, d) - off + w, noise(x[0] * 2.7 / R + z, x[1] * 2.7 / R, x[2] * 2.7 / R + 9) * R * 0.5 - R * 0.27) } },
}

const flip = S => { for (const e of S.pieces) { const { P, N, T } = e.sheet; for (let i = 0; i < P.length; i += 3) { P[i] *= -1; N[i] *= -1 } for (let t = 0; t < T.length; t += 3) { const a = T[t + 1]; T[t + 1] = T[t + 2]; T[t + 2] = a } } S.box = null }

/** One shell of a habit, standing at the origin. */
function one(ctx, draw, key, by, { share = 1, size = 1 } = {}) {
  const box = [], c = child(ctx, key, by, share, ctx.height * size * (by.size ?? 1)); c.gather = box; if (by.cut) c.cut = (lo, hi) => CUTS[by.cut](c, lo, hi, by)
  draw(c, ctx.mesh); const S = box[0]; if (by.hand === -1) flip(S)
  const look = MATTERS[by.matter]?.(c); for (const e of S.pieces) { if ((by.cut || by.open > 0.5) && !e.glass) e.thin = true // a cut wall, or a valve laid flat, is seen from both sides
    if (look && !e.glass && !e.bare) { const own = e.paint; e.paint = q => { own(q); look(c.mesh, q) }; if (by.matter === 'glass' && !e.loose) e.glass = true } if (e.cutEdge === undefined) e.cutEdge = blend(dyes(c).bone, [1, 1, 1], 0.35) }
  return S
}

/** How several stand together. Each gets M (the whole), make(key, by, { share, size }) and r, and sets its shells in M. */
const GROUPS = {
  pair(ctx, M, make, r, by) {
    const k = r.range(0.62, 0.9), A = make('', { ...by, size: 1 }, { share: 1.7 }), B = make('b', { ...by, size: 1, hand: r.chance(0.5) ? -1 : 1 }, { share: 2.2, size: k }), a = box(A), b = box(B), d = (a.w[0] + b.w[0]) * (by.close ?? 0.4)
    settle(A, { yaw: r.range(-0.2, 0.3), o: [-d * 0.5, 0, 0] }); settle(B, { yaw: r.range(0.3, 1.3), up: [r.range(-0.25, 0.05), 1, 0], o: [d * 0.5, 0, a.w[2] * r.range(0.05, 0.28)] }); for (const q of [A, B]) settle(q, { o: [0, Math.max(0, -box(q).lo[1] - ctx.height * 0.04), 0] }); M.push(A, B)
  },
  heap(ctx, M, make, r, by) {
    const n = r.int(3, 5); let top = 0; for (let i = 0; i < n; i++) { const S = make('h' + i, { ...by, drop: (by.drop ?? 1) * r.range(0.8, 1.25), hand: r.chance(0.25) ? -1 : 1 }, { share: n * 0.8, size: [0.85, 0.7, 0.62, 0.5, 0.4][i] }), b = box(S), a = i * 2.3 + r.range(-0.3, 0.3), d = i ? ctx.height * [0, 0.5, 0.52, 0.12, 0.7][i] : 0, up = i === 3 ? top * 0.55 : 0; settle(S, { yaw: r.range(0, TAU), up: [r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)], o: [Math.cos(a) * d, 0, Math.sin(a) * d] }); const lo = box(S).lo[1]; settle(S, { o: [0, up - lo - b.w[1] * 0.04, 0] }); top = Math.max(top, box(S).hi[1]); M.push(S) }
  },
  colony(ctx, M, make, r, by, rock) {
    const H = ctx.height, n = by.crowd ?? r.int(5, 8), R = H * r.range(0.42, 0.6), h = H * r.range(0.16, 0.34), at = rock(R, h, r.range(0, 99))
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + r.range(-0.3, 0.3), q = i ? Math.sqrt(i / n) * 0.86 : 0.06, e = at(Math.cos(a) * q * R, Math.sin(a) * q * R), up = norm(add(mul(e.n, 0.7), [Math.cos(a) * q * (by.splay ?? 0.75), 0.5, Math.sin(a) * q * (by.splay ?? 0.75)])), S = make('c' + i, { ...by, drop: (by.drop ?? 1) * r.range(0.85, 1.2) }, { share: n * 0.75, size: (i ? mix(0.62, 0.34, q) : 0.8) * r.range(0.8, 1.2) }); settle(S, { yaw: r.range(-0.8, 0.8), up, o: mad(e.p, up, -box(S).w[1] * 0.05) }); M.push(S) }
  },
  brood(ctx, M, make, r, by) {
    const A = make('', by, { share: 1.25 }), H = ctx.height, n = r.int(6, 10); M.push(A); const top = box(A).hi[1], at = places(A, r, n, top * 0.15, (p, q) => q[1] > -0.05 && p[1] > top * 0.3 && q[2] > -0.35)
    at.forEach((e, i) => { const S = make('y' + i, { ...by, pose: by.young ?? null, cut: null, size: 1 }, { share: 9, size: mix(0.42, 0.2, i / n) * r.range(0.85, 1.15) }); settle(S, { yaw: r.range(-1.2, 1.2), up: norm(add(e.n, [0, 0.35, 0.2])), o: mad(e.p, e.n, -box(S).w[1] * 0.06) }); M.push(S) })
  },
  crust(ctx, M, make, r, by) { const A = make('', by, { share: 1.2 }); M.push(A); M.grown = [A, by.crust ?? r.pick(Object.keys(CRUST))] },
}

/**
 * grown(draw, habits, { of, dyes }) -> a family's build(). draw(ctx, m) builds one shell and stands it. habits: the list; the first is the
 * poster's. of: what this kind may be made of, { name: weight }. dyes: patterns it may wear, a name of DYES or 'own'.
 */
export function grown(draw, habits, { of = {}, wear = ['own'] } = {}) {
  const build = (ctx, m) => {
    const { g, genome } = ctx, poster = ctx.family.poster, N = habits.length, n = Number.isFinite(+genome.seed) ? Math.round(+genome.seed) - poster : Math.floor(ctx.fork('habit').rng.next() * 1e6), first = n === 0, r = ctx.fork('habits').rng
    // Neighbouring seeds walk through the habits one by one; what a shell is made of and what it wears walk at other paces.
    const i = g.habit >= 1 ? Math.min(N, Math.round(g.habit)) - 1 : ((n % N) + N) % N, own = r.weighted({ own: 3, ...of }), dyed = wear[((Math.floor(n / N) + n) % wear.length + wear.length) % wear.length], loose = {}
    const h = habits[i]; for (const k in h) loose[k] = Array.isArray(h[k]) && typeof h[k][0] === 'number' && h[k].length === 2 ? r.range(...h[k]) : h[k]
    const by = { size: 1, ...loose }; by.matter = g.stuff >= 1 ? MATTER_NAMES[Math.min(MATTER_NAMES.length, Math.round(g.stuff)) - 1] : h.of ?? (first ? 'own' : own); by.dye = h.dye ?? (first ? 'own' : dyed); if (!first) by.size *= r.range(0.72, 1.3)
    const M = new Shell(ctx, m), set = []; M.size = 1; if (!first) M.limit = 200000 * clamp(ctx.detail * 1.25, 0.25, 1); const make = (key, b, o) => one(ctx, draw, key, b, o), rock = (R, H, z) => mound(ctx, M, R, H, z)
    if (by.group) GROUPS[by.group](ctx, set, make, ctx.fork('company').rng, by, rock); else set.push(make('', by))
    for (const S of set) M.pieces.push(...S.pieces); if (set.grown) overgrow(ctx, M, ...set.grown, ctx.height * by.size)
    M.write()
  }
  build.habits = habits.map(h => h.name); return build
}
