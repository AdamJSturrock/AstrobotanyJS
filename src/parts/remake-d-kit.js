// What the second drawings of the abstract plants share (src/families/remake-d.js): strips that stream, lumps with a skin, folded paper with
// a thickness, small blocks, and slide(): a swing to and fro made out of the fourth dimension. The rest comes from remake-b-kit.js.
import { abs, add, clamp, cos, cross, dot, facing, frames, lerp, mix, mul, norm, PI, round, sin, smooth, still, sub, surface, TAU, UP } from './remake-b-kit.js'
import { rootOf } from '../families/editions.js'
export * from './remake-b-kit.js'

export const FR = [cos(1.07), 0, sin(1.07)], SIDE = [-FR[2], 0, FR[0]] // towards whoever looks at it, and along the picture
/** A direction laid out in the picture: x along it, y up, z towards you. */
export const lay = (x, y, z = 0) => add(add(mul(SIDE, x), mul(FR, z)), [0, y, 0])
/**
 * The vertices that follow swing level, w metres to each side and back, one beat for the whole plant. A point that sits exactly on its pivot
 * but w away along the fourth axis is seen to do just that as the plant turns through the fourth dimension (turn4() in src/motion.js), and
 * the line it swings along drifts slowly round, as Foucault's does. pivot: the pivot now set, in local space. The gene `hyper` is its pace.
 */
export const slide = (m, w, pivot = [0, 0, 0]) => { m.hyper(w / m.k, { at: pivot, flat: true }) }

/** A soft strip along pts, w(t) half wide, its face towards `face`. ink(t, x), lit(t, x), x -1..1. One part that swings from its first point. */
export function strip(ctx, m, pts, w, { face = UP, ink, lit = null, glow = ctx.pal.glow, on = still, amount = 0, from = 0, phase = 0, cup = 0.2, skin = [0.85, 0.4, 0], root = null, nu = 2, ao = 0.6, wave = 0, waves = 4 } = {}) {
  const F = frames(pts), N = pts.length - 1, S = F.map(f => { const s = cross(f.y, face); return Math.hypot(...s) < 0.05 ? f.x : norm(s) }); m.at().bind(on.flex, on.phase).root(root ?? pts[0], F[0].y, true).skin(...skin)
  surface(m, nu, N, (u, v) => { const i = round(v * N), x = u * 2 - 1, t = F[i].t, h = w(t), nn = cross(S[i], F[i].y); return add(F[i].o, add(mul(S[i], x * h), mul(nn, h * (cup * x * x + wave * abs(x) * sin(t * waves * TAU + (x > 0 ? 1.4 : 0) + phase * 9))))) }, { thin: true, paint: (u, v) => { const t = F[round(v * N)].t, x = u * 2 - 1, g = lit ? lit(t, x) : 0; m.flex(amount, mix(from, 1, t), phase).ink(ink(t, x), mix(ao, 1, smooth(0, 0.3, t))).glow(glow, clamp(g) * ctx.lit) } })
  m.flex(0).glow(); return F
}
/** A round body about c, r wide, its skin from relief(d) (1 = no relief). d is a unit direction. paint(d, k, n) sets the brush. on: what it sits on. */
export function lump(ctx, m, c, r, { relief = () => 1, paint, nu = 40, nv = 26, axis = UP, tall = 1, glass = false, on = still, part = true, flex = 0, along = 1, phase = 0, pivot = null } = {}) {
  const f = facing(c, axis, FR), dir = (u, v) => { const s = sin(v * PI); return [cos(u * TAU) * s, -cos(v * PI), sin(u * TAU) * s] }; m.at(f).bind(on.flex, on.phase).root(pivot ?? [0, 0, 0], UP, part)
  surface(m, ctx.k(nu, 7), ctx.k(nv, 5), (u, v) => { const d = dir(u, v), k = r * relief(d); return [d[0] * k, d[1] * k * tall, d[2] * k] }, { loop: true, glass, paint: (u, v, p, n) => { const d = dir(u, v); m.flex(flex, along, phase); paint(d, relief(d), n) } }); m.at().flex(0).glow()
}
/** A block on frame F, half sizes s: six flat faces. look(n) sets the brush once a corner. */
export function brick(m, F, s, look, pivot = [0, 0, 0]) {
  m.at(F).root(pivot, UP, true)
  for (let i = 0; i < 3; i++) for (const e of [1, -1]) { const j = (i + 1) % 3, l = (i + 2) % 3, n = [0, 0, 0], b = m.n; n[i] = e; for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const p = [0, 0, 0]; p[i] = e * s[i]; p[j] = x * s[j]; p[l] = y * s[l]; look(n); m.v(...p, ...n) } e > 0 ? m.quad(b, b + 1, b + 2, b + 3) : m.quad(b, b + 3, b + 2, b + 1) }
  m.at()
}
/**
 * Folded paper: points V in the plant's space, faces as lists of point numbers, front side seen anticlockwise. Every face is flat; its creases are found
 * from the folds themselves: a mountain fold is worn pale along its edge, a valley lies in shade. th: thickness, shown at the free edges.
 * front(p, face), back(p, face) give colours, lit(p, face, edge) light. brush(p) sets bind, root and flex.
 */
export function paper(ctx, m, V, faces, { th, front, back, lit = null, glow = ctx.pal.glow, brush, worn = null, rim = 0.13 } = {}) {
  const N = [], C = [], E = new Map(), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a, fine = ctx.detail > 0.35
  faces.forEach((f, i) => { let n = [0, 0, 0], c = [0, 0, 0]; for (let k = 0; k < f.length; k++) { const p = V[f[k]], q = V[f[(k + 1) % f.length]]; n = add(n, cross(p, q)); c = add(c, mul(p, 1 / f.length)) } N.push(norm(n)); C.push(c); f.forEach((a, k) => { const e = key(a, f[(k + 1) % f.length]); (E.get(e) ?? E.set(e, []).get(e)).push(i) }) })
  const bend = V.map(() => 0); faces.forEach((f, i) => f.forEach((a, k) => { const pair = E.get(key(a, f[(k + 1) % f.length])); if (pair.length > 1) { const o = pair[0] === i ? pair[1] : pair[0], s = dot(N[i], sub(C[o], C[i])) < 0 ? 1 : -1; bend[a] += s; bend[f[(k + 1) % f.length]] += s } }))
  const put = (p, n, c, ao, g) => { brush(p); m.ink(c, ao).glow(glow, clamp(g) * ctx.lit); return m.v(p[0], p[1], p[2], n[0], n[1], n[2]) }, pale = worn ?? ctx.pal.tip
  m.at(); faces.forEach((f, i) => {
    const n = N[i], k = f.length, c = C[i], out = f.map(a => V[a]), off = mul(n, th / 2), back0 = mul(n, -th / 2)
    const inn = out.map(p => lerp(p, c, rim * 1.6)), g = (p, e) => lit ? lit(p, i, e) : 0
    if (fine) { const a = inn.map(p => put(add(p, off), n, front(p, i), 0.95, g(p, 0))); for (let j = 1; j + 1 < k; j++) m.tri(a[0], a[j], a[j + 1])
      for (let j = 0; j < k; j++) { const q = (j + 1) % k, pair = E.get(key(f[j], f[q])), free = pair.length < 2, up = free ? 1 : dot(n, sub(C[pair[0] === i ? pair[1] : pair[0]], c)) < 0 ? 1 : -1, tone = p => up > 0 ? lerp(front(p, i), pale, free ? 0.5 : 0.24) : mul(front(p, i), 0.5), b = [put(add(out[j], off), n, tone(out[j]), up > 0 ? 1 : 0.5, g(out[j], up)), put(add(out[q], off), n, tone(out[q]), up > 0 ? 1 : 0.5, g(out[q], up))]; m.quad(b[0], b[1], a[q], a[j]) } }
    else { const a = out.map(p => put(add(p, off), n, front(p, i), 0.95, g(p, 0))); for (let j = 1; j + 1 < k; j++) m.tri(a[0], a[j], a[j + 1]) }
    { const nn = mul(n, -1), a = out.map(p => put(add(p, back0), nn, back(p, i), 0.8, g(p, 0) * 0.6)); for (let j = 1; j + 1 < k; j++) m.tri(a[0], a[j + 1], a[j]) }
    if (fine) for (let j = 0; j < k; j++) { const q = (j + 1) % k; if (E.get(key(f[j], f[q])).length > 1) continue; const e = norm(cross(sub(out[q], out[j]), n)), b = [[out[j], off], [out[q], off], [out[q], back0], [out[j], back0]].map(([p, o]) => put(add(p, o), e, pale, 1, g(p, 1))); m.quad(b[0], b[3], b[2], b[1]) }
  }); m.at().flex(0).glow()
}
export const { sqrt } = Math
/** One habit of a list for this plant, in turns: neighbouring seeds never grow the same one. */
export const habit = (ctx, list) => list[Math.abs(Math.floor(Number(ctx.genome.seed) || 0) + rootOf(ctx.genome.family).length) % list.length]
