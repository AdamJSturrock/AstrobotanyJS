// What the second drawings of remake-h share: bodies that are not plants. A hose whose thickness is any function, a jointed leg, a skin stretched
// between two edges, a plank with an outline, and a closed hoop. The rest comes from remake-f-kit.js.
import { FR, OUTLINES, PI, TAU, UP, abs, add, blend, chance, clamp, cos, cross, dist, even, exp, facing, frame, frames, gem, hypot, lathe, lerp, mad, max, min, mix, mul, norm, pod, ramp, rich, round, shade, sin, smooth, sqrt, still, sub, surface } from './remake-f-kit.js'
export * from './remake-f-kit.js'
export { paper } from './remake-d-kit.js'

/** Three ramps of a plant's own colours: hide (dark to pale), light (the lit parts), rim (what edges are drawn with). */
export const inks = ({ pal }) => ({ hide: ramp([shade(rich(pal.base, 0.2, 1.4), 0.8), rich(pal.stem, 0.36, 1.5), rich(pal.top, 0.54, 1.45), rich(pal.disc, 0.72, 1.35)]), light: ramp([rich(pal.glow, 0.5, 1.6), rich(pal.glow, 0.7, 1.5), rich(pal.tip, 0.94, 1)]), rim: ramp([rich(pal.throat, 0.36, 1.6), rich(pal.throat, 0.54, 1.5), rich(pal.glow2, 0.7, 1.5), rich(pal.rim, 0.88, 1.1)]), pale: rich(pal.rim, 0.88, 1), hot: rich(pal.glow2, 0.74, 1.5), cold: rich(pal.glow, 0.72, 1.5) })

/** A body along P (evenly spaced points), r(t) thick; bump(a, t) lifts the skin (1 = none). ink(t, a), lit(t, a). wide(t): how much wider than high. part: it swings and folds from its first point. */
export function hose(ctx, m, P, r, { sides = 14, ink, lit = null, glow = ctx.pal.glow, bump = null, wide = null, skin = [0.35, 0.6, 0], on = still, flexAt = null, part = false, amount = 0, phase = 0, glass = false, ao = null, hint = null, root = null } = {}) {
  const F = frames(P), N = P.length - 1, S = ctx.sides(sides); if (hint) for (const f of F) { const g = facing(f.o, f.y, hint); f.x = g.x; f.z = g.z }
  m.at().skin(...skin); surface(m, S, N, (u, v) => { const i = round(v * N), t = i / N, a = u * TAU, k = r(t) * (bump ? bump(a, t) : 1), w = wide ? wide(t) : 1; return add(F[i].o, add(mul(F[i].x, cos(a) * k * w), mul(F[i].z, sin(a) * k))) }, { loop: true, glass, paint: (u, v) => { const i = round(v * N), t = i / N, a = u * TAU, o = flexAt ? flexAt(t) : on; m.bind(o.flex, o.phase).root(root ?? (part ? P[0] : P[i]), F[part ? 0 : i].y, part).flex(amount, t, phase).ink(ink(t, a), ao ? ao(t, a) : 0.9).glow(glow, clamp(lit ? lit(t, a) : 0) * ctx.lit) } })
  m.at().flex(0).glow(); return F
}
/** A leg from p to q that bends at its knees: pts between them. r at the hip, foot: how wide it ends. */
export function leg(ctx, m, pts, r, { ink, lit = null, glow = ctx.pal.glow, tip = 0.35, knots = 2.6, foot = 1.7, on = still, sides = 9, rows = 26, skin = [0.3, 0.55, 0], amount = 0, phase = 0, part = false } = {}) {
  const P = even(pts, ctx.k(rows, 12)), K = pts.length - 1, L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + dist(pts[i], pts[i - 1])); const J = L.slice(1, -1).map(l => l / L[K]) // where its joints are
  const F = hose(ctx, m, P, t => r * mix(1, tip, t) * (1 + J.reduce((s, j) => s + (knots - 1) * 0.42 * exp(-(((t - j) / 0.035) ** 2)), 0)) * (t < 0.001 ? 0.7 : 1) + (t > 0.93 ? r * tip * (foot - 1) * smooth(0.93, 1, t) : 0), { sides, ink, lit, glow, on, skin, amount, phase, part }); return { P, F, joints: J.map(j => P[round(j * (P.length - 1))]) }
}
/** A skin between two edges: a(t) and b(t) give its edges, sag how far it bellies out along n(t). ribs: how many battens show in it. ink(x, t), x 0 at a, 1 at b. */
export function skinOf(ctx, m, a, b, { nu = 8, nv = 24, sag = 0, n = () => UP, ribs = 0, ink, lit = null, glow = ctx.pal.glow, on = still, amount = 0, phase = 0, root = null, along = (x, t) => x, skin = [0.9, 0.55, 0.15], ripple = 0, waves = 5, edge = null } = {}) {
  const U = ctx.k(nu, 3), V = ctx.k(nv, 6), piv = root ?? a(0); m.at().bind(on.flex, on.phase).skin(...skin)
  surface(m, U, V, (x, t) => { const p = lerp(a(t), b(t), edge ? x * edge(t) : x), w = sin(PI * x), f = ribs ? 1 - 0.55 * abs(cos(t * PI * ribs)) ** 6 : 1; return add(p, mul(n(t), sag * w * f + ripple * x * sin(t * waves * TAU + x * 2.5))) }, { thin: true, paint: (x, t) => { m.root(piv, UP, true).flex(amount, along(x, t), phase).ink(ink(x, t), 1).glow(glow, clamp(lit ? lit(x, t) : 0) * ctx.lit) } }); m.at().flex(0).glow()
}
/** A solid plank on frame F: y along it (l half long), x across (w half wide), z thick (h). shape(t): its half width along it, t 0..1. bow: how far it curves towards z, sweep towards x. */
export function plank(ctx, m, F, l, w, h, { shape = t => sin(PI * clamp(0.06 + 0.88 * t)) ** 0.6, bow = 0, sweep = 0, sides = 12, rows = 18, ink, lit = null, glow = ctx.pal.glow, skin = [0.35, 0.8, 0.1], on = still, amount = 0, phase = 0, part = true, pivot = [0, 0, 0], teeth = 0, from = 0 } = {}) {
  const S = ctx.sides(sides), V = teeth ? max(teeth * 2, ctx.k(rows, 5)) : ctx.k(rows, 5); m.at(F).bind(on.flex, on.phase).root(pivot, UP, part).skin(...skin)
  surface(m, S, V, (u, v) => { const a = u * TAU, y = v * 2 - 1, c = cos(a), s = sin(a), q = 1 / (abs(c) ** 3 + abs(s) ** 3) ** (1 / 3), k = shape(v) * (v <= 0 || v >= 1 ? 0.12 : 1), saw = teeth && c > 0.3 ? 1 + 0.35 * (round(v * V) % 2) : 1; return [c * q * w * k * saw + sweep * l * (1 - y * y), y * l, s * q * h * (0.35 + 0.65 * k) * (v <= 0 || v >= 1 ? 0.3 : 1) + bow * l * (1 - y * y)] }, { loop: true, paint: (u, v) => { const e = abs(cos(u * TAU)); m.flex(amount, mix(from, 1, v), phase).ink(ink(v, e), 0.7 + 0.3 * e).glow(glow, clamp(lit ? lit(v, e) : 0) * ctx.lit) } }); m.at().flex(0).glow()
}
/** A closed hoop of n points: at(a) its line, up(a) the way its flat side looks. r(a) thick, wide across. */
export function hoop(ctx, m, at, r, { n = 96, sides = 9, up = () => FR, wide = 1, ink, lit = null, glow = ctx.pal.glow, skin = [0.35, 0.6, 0], on = still, bump = null, glass = false } = {}) {
  const N = ctx.k(n, 20), S = ctx.sides(sides), P = Array.from({ length: N + 1 }, (_, i) => at(i / N * TAU)), G = P.map((p, i) => facing(p, sub(P[(i + 1) % N], P[(i + N - 1) % N]), up(i / N * TAU))); m.at().skin(...skin)
  surface(m, S, N, (u, v) => { const i = round(v * N), a = u * TAU, b = i / N * TAU, k = r(b) * (bump ? bump(a, b) : 1); return add(P[i], add(mul(G[i].x, cos(a) * k * wide), mul(G[i].z, sin(a) * k))) }, { loop: true, glass, paint: (u, v) => { const i = round(v * N), a = u * TAU, b = i / N * TAU; m.bind(on.flex, on.phase).root(P[i], G[i].y, false).flex(0).ink(ink(b, a), 0.9).glow(glow, clamp(lit ? lit(b, a) : 0) * ctx.lit) } }); m.at().glow(); return { P, G }
}
/** A lens or lamp set in a collar at p, looking along d. */
export function lamp(ctx, m, p, d, r, { ink, ring, on = still, glow = ctx.pal.glow, flex = 0, phase = 0 } = {}) {
  pod(ctx, m, add(p, mul(d, -r * 0.12)), d, r * 1.25, r * 0.5, { ribs: 9, deep: 0.16, sides: 22, rows: 7, ink: e => ring, lit: 0.12, on, flex, phase, skin: [0.3, 0.6, 0] }); pod(ctx, m, add(p, mul(d, r * 0.2)), d, r * 0.92, r * 0.52, { ribs: 0, sides: 18, rows: 9, ink: () => ink, lit: 1, glow, on, flex, phase, skin: [0.7, 1, 0.3] })
}

// ---- Folding. A plant is drawn in two poses and lives between them: draw(0) is what stands there, draw(1) where it goes. The path of every point
// is carried by the slice of a four-dimensional ball (mode 2 of turn4() in src/motion.js): a point that sits on its pivot in the fourth dimension, l
// away from the vertex, is seen to push it out to sqrt(l^2 + w^2 sin^2) and to let it come home. So each vertex gets a pivot of its own, straight
// behind the way it has to go. The gene `hyper` is the pace: once there and back in 5.7 seconds divided by it. Such a plant must not throb or
// breathe (genes at 0): that would move every point about its own pivot.
const reach = (m, i, q, H, most) => {
  const P = m.posA, p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], v = sub(q, p), d = hypot(...v); if (d < H * 1.2e-3) return; const n = mul(v, 1 / d); let l = d * 0.9
  for (let k = 0; k < 9 && p.some((x, j) => abs(x - n[j] * l) > most); k++) l *= 0.6
  const j = i * 7, h = i * 5; for (let k = 0; k < 3; k++) { m.rootA[j + k] = p[k] - n[k] * l; m.hypA[h + k] = -n[k] * l } m.rootA[j + 6] = 0; m.hypA[h + 3] = sqrt((l + d) ** 2 - l * l); m.hypA[h + 4] = 2; m.hyped = true
}
/** Put everything drawn since vertex a through shape(p), a smooth map of the whole body: points, the pivots that go with them, and normals turned to suit. */
function mould(m, a, shape) {
  const P = m.posA, N = m.norA, R = m.rootA, e = 1e-3; for (let i = a; i < m.n; i++) { const j = i * 3, k = i * 7, p = [P[j], P[j + 1], P[j + 2]], q = shape(p), n = [N[j], N[j + 1], N[j + 2]], u = abs(n[1]) < 0.9 ? norm(cross(n, UP)) : norm(cross(n, FR)), v = cross(n, u), A = sub(shape(add(p, mul(u, e))), q), B = sub(shape(add(p, mul(v, e))), q), w = norm(cross(A, B)); for (let c = 0; c < 3; c++) { P[j + c] = q[c]; N[j + c] = w[c] } const r = shape([R[k], R[k + 1], R[k + 2]]); for (let c = 0; c < 3; c++) R[k + c] = r[c] }
}
/** draw(e) must lay down the same points in the same order for e = 0 and e = 1: no rng inside, only chance(). */
export function twice(ctx, m, draw, shape = null) {
  const a = m.n; draw(0); if (shape) mould(m, a, shape); const b = m.n, s = m.snap(); draw(1); if (shape) mould(m, b, shape); const Q = m.posA.slice(b * 3, m.n * 3), n = m.n - b; m.rewind(s)
  if (n !== b - a) throw new Error(`the two poses differ: ${b - a} and ${n} points`)
  let most = 0; for (let i = 0; i < b * 3; i++) most = max(most, abs(m.posA[i])) // pivots are packed in the plant's box, so none may lie outside it
  for (let i = 0; i < n; i++) reach(m, a + i, [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], ctx.height, most * 1.015)
  m.folds = true // it goes out and comes home, so a picture of it at rest is a true one: cards and impostors may have it (whyNotCards)
  for (let i = a; i < b; i++) if (m.roleA[i] < 0) m.roleA[i] = 0 // a stem, or finish() may take a low flat piece for a root and give it a root's pivot
}

/** The same for a plant that goes there all of a piece: it is drawn once, and to(p) says where a point p of it goes. Nothing can part, and it costs half. */
export function carry(ctx, m, draw, to, shape = null) {
  const a = m.n; draw(); if (shape) mould(m, a, shape); const b = m.n, P = m.posA; let most = 0; for (let i = 0; i < b * 3; i++) most = max(most, abs(P[i]))
  for (let i = a; i < b; i++) { reach(m, i, to([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), ctx.height, most * 1.015); if (m.roleA[i] < 0) m.roleA[i] = 0 }
}

// ---- Ways to stand that are not legs.
/** A sucker: a broad soft foot pressed to the ground, its hem in frills, lit where it holds. */
export function sucker(ctx, m, p, r, { ink, hem, glow = ctx.pal.glow, tall = 0.5, n = 9 } = {}) {
  const S = ctx.k(64, 26), V = ctx.k(20, 8), prof = v => [mix(0.36, 1.25, v ** 1.5), tall * (1 - v) ** 2.2]; m.at().bind(0, 0.3).skin(0.6, 0.75, 0.1)
  surface(m, S, V, (u, v) => { const a = u * TAU, [q, h] = prof(v), w = 1 + 0.09 * v * v * sin(a * n) + 0.03 * v ** 3 * sin(a * n * 3); return [p[0] + cos(a) * q * r * w, max(0, h * r + (v < 1 ? 0.045 * r * v ** 3 * (1 + sin(a * n * 1 + 1)) : 0)), p[2] + sin(a) * q * r * w] }, { loop: true, flip: false, paint: (u, v) => { const g = abs(sin(u * TAU * n / 2 + v * 2)); m.root([p[0], 0, p[2]], UP, false).flex(0).ink(blend(ink(0.2 + 0.5 * (1 - v) + 0.2 * g), hem, smooth(0.6, 1, v)), 0.6 + 0.4 * v).glow(glow, clamp(0.35 * smooth(0.2, 0.02, g) * v + 0.45 * smooth(0.88, 1, v)) * ctx.lit) } }); m.at().glow()
}
/** A seat of crystals: it does not carry what sits on it so much as it grew round it. */
export function seat(ctx, m, p, r, h, look, { n = 11, key = 0 } = {}) {
  const k = ctx.detail < 0.45 ? round(n * 0.7) : n; for (let i = 0; i < k; i++) { const a = i / k * TAU + key, o = 0.45 + 0.55 * chance(i, key + 1), e = [cos(a), 0, sin(a)], l = h * mix(0.55, 1.1, chance(i, key + 2)); gem(ctx, m, add([p[0], -h * 0.04, p[2]], mul(e, r * o)), norm(add(UP, mul(e, 0.25 + 0.5 * o * chance(i, key + 3)))), l * 0.16, l, look, { key: key * 40 + i }) }
}
/** Roots that flow: tongues of something that ran out over the ground and set, thick where they leave the body. */
export function flow(ctx, m, p, r, long, thick, { ink, glow = ctx.pal.glow, n = 7, key = 0, lit = 0.5, swell = 0.12, wild = 1.2 } = {}) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + key, e = [cos(a), 0, sin(a)], t = [-e[2], 0, e[0]], l = long * mix(0.9 - 0.31 * wild, 0.9 + 0.31 * wild, chance(i, key + 1)), b = (chance(i, key + 2) - 0.5) * wild, P = Array.from({ length: ctx.k(26, 10) }, (_, k, A) => { const u = k / (ctx.k(26, 10) - 1); return add([p[0], thick * 0.5 * (1 - u) ** 1.5 + p[1] * (1 - u) ** 6, p[2]], add(mul(e, r * 0.55 + l * u), mul(t, l * b * sin(u * 2.6) * u))) }); hose(ctx, m, P, u => thick * (1.05 - 0.85 * u ** 0.8) * (1 + swell * exp(-(((u - 0.88) / 0.1) ** 2))) * (u >= 1 ? 0.2 : 1), { sides: 12, hint: UP, wide: u => 1.4 + 0.9 * u, ink: (u, q) => blend(ink(0.55 - 0.3 * u + 0.15 * sin(q)), glow, 0.35 * smooth(0.75, 0.9, u)), lit: (u, q) => lit * exp(-(((u - 0.88) / 0.1) ** 2)) * max(0, sin(q)) }) }
}
/** A holdfast: the knuckle of root a body is moored by, and what runs out of it over the ground. r: how thick the body is there. */
export function holdfast(ctx, m, p, r, { ink, n = 7, key = 0, long = 1.9, thick = 0.42, tall = 0.8, lit = 0.5 } = {}) {
  lathe(ctx, m, frame([p[0], 0, p[2]], UP), r, [[1.3, 0], [1.12, tall * 0.25], [0.95, tall * 0.6], [0.8, tall], [0, tall]], { sides: 36, rows: 14, part: false, section: (a, v) => 1 + 0.09 * cos((a - key) * n) * (1 - 0.6 * v), paint: (v, a) => m.bind(0, 0.3).skin(0.4, 0.6).ink(ink(0.2 + 0.35 * v + 0.12 * cos((a - key) * n)), 0.65 + 0.35 * v).glow(ctx.pal.glow, 0.3 * smooth(0.2, 0.04, abs(sin((a - key) * n / 2))) * v * ctx.lit) }); m.at().glow(); flow(ctx, m, [p[0], r * 0.2, p[2]], r * 0.9, r * long, r * thick, { ink, n, key, lit: lit * 0.5, swell: 0, wild: 1.5 })
}
/** Lines that are pulled tight from points of a body to pegs in the ground. */
export function stays(ctx, m, pairs, r, { ink, peg, lit = 0.3 } = {}) {
  for (const [a, b] of pairs) { const g = [b[0], 0, b[2]], d = norm(sub(a, g)); hose(ctx, m, Array.from({ length: ctx.k(16, 9) }, (_, i, A) => lerp(g, a, i / (ctx.k(16, 9) - 1))), () => r, { sides: 5, ink, lit: t => lit * (0.6 + 0.4 * sin(t * 40)) }); hose(ctx, m, [mad(g, d, -r * 2), mad(g, d, r * 2), mad(g, d, r * 6), mad(g, d, r * 9)], t => r * mix(4.2, 1.2, t), { sides: 9, ink: t => peg, lit: t => t > 0.9 ? 0.5 : 0 }) }
}
/** The end of a body laid down in a flat coil, wide enough to stand on. From the ground's edge in to the middle, then up to `to`. */
export function rollUp(R, turns, r, to, s = 1, n = 90) {
  const k = Math.ceil(n * 0.7), A = Array.from({ length: k }, (_, i) => { const u = i / (k - 1), a = s * u * turns * TAU, q = mix(R, r * 1.1, u); return [to[0] + cos(a) * q, r * (0.95 + 0.25 * u), to[2] + sin(a) * q] }); return even([...A.filter((_, i) => i % 4 === 0), A.at(-1), lerp(A.at(-1), to, 0.55), to], n)
}
