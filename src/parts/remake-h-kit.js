// What the second drawings of remake-h share: bodies that are not plants. A hose whose thickness is any function, a jointed leg, a skin stretched
// between two edges, a plank with an outline, and a closed hoop. The rest comes from remake-f-kit.js.
import { abs, add, chance, clamp, cos, cross, dist, even, exp, facing, FR, frames, hypot, lerp, max, min, mix, mul, norm, OUTLINES, PI, pod, ramp, rich, round, shade, sin, smooth, sqrt, still, sub, surface, TAU, UP } from './remake-f-kit.js'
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
  surface(m, S, V, (u, v) => { const a = u * TAU, y = v * 2 - 1, c = cos(a), s = sin(a), q = 1 / (abs(c) ** 3 + abs(s) ** 3) ** (1 / 3), k = shape(v) * (v <= 0 || v >= 1 ? 0.12 : 1), saw = teeth && c > 0.3 ? 1 + 0.35 * (round(v * V) % 2) : 1; return [c * q * w * k * saw + sweep * l * (1 - y * y), y * l, s * q * h * (0.35 + 0.65 * k) * (v <= 0 || v >= 1 ? 0.3 : 1) + bow * l * (1 - y * y)] }, { loop: true, flip: true, paint: (u, v) => { const e = abs(cos(u * TAU)); m.flex(amount, mix(from, 1, v), phase).ink(ink(v, e), 0.7 + 0.3 * e).glow(glow, clamp(lit ? lit(v, e) : 0) * ctx.lit) } }); m.at().flex(0).glow()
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
