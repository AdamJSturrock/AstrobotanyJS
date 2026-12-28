// What larder fruit look like inside: twenty of them, none painted on. To add one:
//
//   INSIDES.name = F => ({
//     cavity(p, q)   signed distance to empty space in fruit units, below 0 where it is hollow (left out: solid flesh)
//     flesh(q, o)    paint a cut face: o.set(colour, soft, gloss), .to(), .light(), .glow(), o.h relief. q.c: distance to the nearest chamber
//     wall(q, o)     paint a chamber's wall. q.n points into the hollow, q.deep is how far below the cut it lies, o.h relief
//     seeds: [{ p, r, kind, axis?, long?, free? }]      things with a centre. kind names a DWELLER (larder-things.js). Each gets a snug
//                    socket in the flesh unless it is free (it floats or lies in a chamber)
//     grown: [{ p, n, draw(D, room) }]    things rooted on a wall at p, growing along n (hold: the point that decides whose half has them; close: drawn
//                    only this near a cut). room: how far they may reach before the knife. D.local(point) is a fruit's point in their frame
//     gel: { paint(q, o, deep), over?(q) } a clear cap where the knife opened a chamber
//     juice: a colour that runs out of it instead of its flesh's own, or null: nothing does
//   })
//
// Everything is asked for as points BEFORE the fruit is bent: q.x, q.y, q.z, and q.u (round), q.t (foot to crown), q.s (0 core .. 1 skin),
// q.e (distance to the skin). It never knows where the knife goes, so both halves always match. F: { shape, T (tones), rng, thin (chambers shrink by this when
// the flesh is made of something worth seeing), size (the
// "size of contents" dial), U, mid (middle of the core), ripe }. Keep walls between chambers over 0.045 thick, or the net loses them.
// Which cut shows an inside best is up to the kind (its `form` weights).
import { add, clamp, cross, dist, GOLDEN, mix, norm, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { ball, blade, cord, crystal, fang } from './larder-things.js'

const { abs, sin, cos, min, max, hypot, floor, round, PI, sqrt, exp, atan2, log } = Math
const bell = x => exp(-x * x), span = q => q.s < 0.97 ? q.e / (1 - q.s) : 1, frac = x => x - floor(x)
export const INSIDES = {}

/** The rind every fruit has under its skin: a pale pith, then a thin deep line. */
export const rind = (F, q, o, pith = 0.075) => { const { T } = F, e = q.e + 0.012 * noise(q.u * 40, q.t * 20, 1); o.to(T.pith, 0.95 * smooth(pith, pith * 0.62, e)); o.to(T.under, smooth(0.045, 0.026, e)); if (e < 0.05) { o.ga *= smooth(0.015, 0.05, e); o.soft = min(o.soft, 0.5) } return o }
/** Plain flesh: fibres from the core, wetter and deeper towards the chambers. */
const meat = (F, q, o, { a = F.T.flesh, b = F.T.deep, fibre = 1 } = {}) => {
  const n = noise(q.u * 46, q.t * 30, q.s * 1.6), cloud = fbm(q.x * 2.2 + 4, q.y * 2.2, q.z * 2.2, 2); o.set(a, 0.6, 0.7).to(b, 0.85 * smooth(0.2 * F.U, 0, q.c) + 0.4 * smooth(0, 0.35, cloud)).to(F.T.pale, 0.16 * fibre * smooth(0.1, 0.6, n)); o.h = 0.006 * fibre * n * F.U; return o
}
/** A lit edge round every chamber. */
const edge = (F, q, o, k = 0.5, w = 0.035) => o.to(F.T.pale, 0.35 * smooth(w * 0.4, 0, q.c)).glow(F.T.glow, 0.7 * k * smooth(w * 0.7, 0, q.c))
/** A hollow that follows the skin at a share s0 of the way out, with a wandering wall. */
const hollow = (s0, bumps = 0, f = 3) => (p, q) => (q.s - s0) * span(q) + (bumps ? bumps * noise(q.x * f + 3, q.y * f, q.z * f) : 0)
/** n places spread evenly over the skin: fn(u, t, i). */
const sow = (F, n, fn) => {
  const { shape } = F, N = 64, c = [0]; for (let i = 0; i < N; i++) { const a = shape.at(0, i / N, 1, 0), b = shape.at(0, (i + 1) / N, 1, 0); c.push(c[i] + (shape.radius((i + 0.5) / N) + 0.02) * dist(a, b)) }
  for (let i = 0; i < n; i++) { const w = (i + 0.5) / n * c[N]; let k = 0; while (c[k + 1] < w && k < N - 1) k++; fn(frac(i * GOLDEN / TAU), (k + (w - c[k]) / (c[k + 1] - c[k])) / N, i) }
}
/** The wall of hollow(s0) at u, t, and the way into it. */
const wallAt = (F, u, t, s0) => { const { shape } = F, p = shape.at(u, t, s0, 0), a = shape.at(u + 0.01, t, s0, 0), b = shape.at(u, min(1, t + 0.01), s0, 0), d = shape.at(u, max(0, t - 0.01), s0, 0), core = [0, shape.coreAt(t), 0]; let n = norm(cross(sub(a, p), sub(b, d))); const w = sub(core, p); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) n = n.map(v => -v); if (!(hypot(...n) > 0.5)) n = norm(w); return { p, n } }
/** From near a wall onto it: where cavity is 0 on the way n. */
const settle = (F, cavity, p, n) => { const q = {}; for (let i = 0; i < 6; i++) { const c = clamp(cavity(p, F.shape.lie(p[0], p[1], p[2], q)), -0.12 * F.U, 0.12 * F.U); p = add(p, n.map(v => v * c)) } return p }
/** Balls of radius size() that do not touch, inside hollow(s0). */
const pack = (F, rng, s0, tries, size, tight = 0.94) => { const { shape } = F, out = [], R = shape.rMax * 1.6, q = {}; for (let i = 0; i < tries; i++) { const p = [rng.range(-R, R), rng.range(shape.yLo, shape.yHi), rng.range(-R, R)], r = size(i / tries, p); shape.lie(p[0], p[1], p[2], q); if ((s0 - q.s) * span(q) < r * 0.9) continue; let ok = true; for (const o of out) if (dist(o.p, p) < (o.r + r) * tight) { ok = false; break } if (ok) out.push({ p, r }) } return out }
const lean = (rng, n, k) => norm([n[0] + rng.range(-k, k), n[1] + rng.range(-k, k), n[2] + rng.range(-k, k)])
/** The point turned askew, so that no straight cut runs along a pattern's own planes. */
const tiltX = q => 0.8 * q.x + 0.36 * q.y + 0.48 * q.z, tiltY = q => -0.6 * q.x + 0.48 * q.y + 0.64 * q.z, tiltZ = q => -0.8 * q.y + 0.6 * q.z
const veins = (q, f = 5) => { const a = abs(noise(q.x * f + 7, q.y * f, q.z * f)), b = abs(noise(q.x * f * 2.2, q.y * f * 2.2 + 4, q.z * f * 2.2)); return max(smooth(0.075, 0.01, a), 0.6 * smooth(0.07, 0.01, b)) }

// 1. A geode: agate bands, then a hall of crystals with light in their roots.
INSIDES.geode = F => {
  const { T, rng, U } = F, s0 = 0.66 * F.thin, cavity = hollow(s0, 0.09 * U, 2.6 / U), grown = [], hot = rng.range(0, 9)
  sow(F, 520, (u, t, i) => { const w0 = wallAt(F, u, t, s0), n = w0.n, p = settle(F, cavity, w0.p, n), big = smooth(-0.1, 0.5, noise(p[0] * 2.4 + hot, p[1] * 2.4, p[2] * 2.4)) , h = U * F.size * mix(0.13, 0.5, big * rng.range(0.3, 1) ** 1.6), r = h * rng.range(0.13, 0.2) + U * 0.02, d = lean(rng, n, 0.55), a = rng.range(0, 6), clear = i % 6 === 0; if (rng.chance(0.12)) return
    grown.push({ p: add(p, n.map(v => -v * U * 0.05)), n: d, draw(D, room) { const { m } = D, H = min(h, room); if (H < h * 0.35) return; const w = r * (0.5 + 0.5 * H / h); crystal(m, w, H, { spinBy: a, sides: 6, point: 0.3, glass: clear, paint: (v, f) => { const face = 0.72 + 0.28 * sin(f * 2.4 + a); m.ink(T.ink(T.blend(T.blend(T.glow, T.vein, 0.3 + 0.4 * big), T.pale, 0.3 * v * v * face), 0.2 + 0.8 * face)).skin(clear ? 0.5 : 0.45, 1, 0.3).glow(T.blend(T.glow, T.glow2, big), (0.5 * (1 - v) ** 2 + 0.03) * D.lit) } }) } }) })
  return { cavity, grown, rind: 0.07, flesh(q, o) { const w = q.c * 24 / U + 1.6 * noise(q.x * 2.4 + 3, q.y * 2.4, q.z * 2.4), b = 0.5 + 0.5 * sin(w), k = floor(w / TAU); o.set(T.blend(T.deep, T.flesh, 0.5 + 0.5 * sin(k * 2.3)), 0.6, 0.95).to(T.pale, 0.85 * smooth(0.7, 0.97, b)).to(T.vein, 0.8 * smooth(0.22, 0.04, b)); o.pearl = 0.25; o.h = 0.006 * b * U; o.glow(T.glow, 0.75 * smooth(0.07, 0, q.c / U) + 0.16 * smooth(0.9, 1, b)); rind(F, q, o, 0.06) },
    wall(q, o) { o.set(T.deep, 0.5, 0.8).to(T.vein, 0.4).light(0.45).glow(T.glow, 0.16 + 0.24 * noise(q.x * 6, q.y * 6, q.z * 6)); o.ao = 0.6 } }
}

// 2. Something asleep in a clear gel, on its cord.
INSIDES.embryo = F => {
  const { T, U, mid, shape } = F, s0 = 0.72 * F.thin, r = min(shape.rMax * 0.7, U * 0.7) * F.size, at = [0, mid, -r * 0.2], q0 = shape.lie(at[0], at[1], at[2], {}), R = min(r, (s0 - q0.s) * span(q0) * 1.02), bubbles = pack(F, F.rng.fork('b'), s0, 60, () => U * F.rng.range(0.02, 0.05), 1.5).filter(b => dist(b.p, at) > R * 0.95).slice(0, 14)
  const cordAt = wallAt(F, 0.72, 0.16, s0)
  return { cavity: hollow(s0), rind: 0.07, seeds: [{ p: at, r: R, kind: 'embryo', free: true, axis: [0, 1, 0] }, ...bubbles.map(b => ({ ...b, kind: 'pearl', free: true }))],
    grown: [{ p: cordAt.p, n: cordAt.n, hold: at, draw(D) { const { m } = D, to = add(at, [R * 0.2, -R * 0.45, R * 0.12]), a = D.local(cordAt.p), b = D.local(to), k = D.dir([0, 0, 1]); const pts = Array.from({ length: 19 }, (_, i) => { const t = i / 18, w = sin(t * 9) * 0.07 * U * sin(t * PI); return [0, 1, 2].map(c => mix(a[c], b[c], t) + k[c] * w + (c === 0 ? cos(t * 9) * 0.05 * U * sin(t * PI) : 0)) }); cord(m, pts, t => U * (0.035 + 0.03 * bell(t / 0.12)), { sides: D.k(8), bump: (t, a) => 1 + 0.16 * sin(a * 2 + t * 40), paint: (t, a) => m.ink(T.blend(T.flesh, T.vein, 0.5 + 0.5 * sin(a * 2 + t * 40))).skin(0.8, 0.9).glow(T.glow, 0.3 + 0.3 * sin(t * 24)) }) } }],
    flesh(q, o) { meat(F, q, o); const l = q.c / U; o.to(T.pale, 0.8 * bell((l - 0.05) / 0.012)); o.glow(T.glow, 0.4 * smooth(0.03, 0, l)); rind(F, q, o) },
    wall(q, o) { const v = veins(q, 3.4 / U); o.set(T.deep, 0.6, 0.9).to(T.night, 0.55).to(T.vein, 0.7 * v).glow(T.glow, 0.05 + 0.6 * v); o.h = 0.018 * U * v; o.ao = 0.75 },
    gel: { paint(q, o, deep) { o.set(T.ink(T.glow, 0.45), 1, 1).glow(T.glow, 0.02 + 0.14 * smooth(0.06, 0, deep / U)); o.pearl = 0.15 } } }
}

// 3. A hold full of glass eggs.
INSIDES.roe = F => {
  const { T, rng, U } = F, s0 = 0.77 * F.thin, r = min(F.shape.rMax, U) * 0.15 * F.size, eggs = pack(F, rng, s0, 9000, (k) => r * mix(1.25, 0.5, k ** 0.45) * rng.range(0.94, 1.06), 0.97)
  return { cavity: hollow(s0, 0.03 * U, 5 / U), rind: 0.07, seeds: eggs.map((e, i) => ({ ...e, kind: 'egg', free: true, axis: rng.dir(), hue: rng.chance(0.16) ? 150 : rng.range(-22, 22), yolk: rng.range(0.4, 0.58) })),
    flesh(q, o) { meat(F, q, o); o.to(T.pale, 0.7 * smooth(0.03, 0.005, q.c / U)); edge(F, q, o, 0.35); rind(F, q, o) }, wall(q, o) { const [a] = cells(q.x * 7 / U, q.y * 7 / U, q.z * 7 / U); o.set(T.deep, 0.8, 0.9).to(T.vein, smooth(0.2, 0.6, a)).glow(T.glow, 0.4 * smooth(0.45, 0.1, a) + 0.05); o.h = -0.03 * U * smooth(0.45, 0.1, a); o.ao = 0.65 } }
}

// 4. Worlds in a pod, each in its own night.
INSIDES.planets = F => {
  const { T, rng, U, shape } = F, long = shape.long / shape.rMax > 2.9, list = [], q = {}
  if (long) { let y = shape.yLo + 0.16 * shape.long; while (y < shape.yHi - 0.12 * shape.long) { shape.lie(0, y, 0, q); const r = shape.radius(q.t) * 0.66; list.push({ p: [0, y + r * 0.4, -r * 0.12], r }); y += r * 2.12 + 0.05 * U } }
  else { const R = shape.rMax, n = 6; list.push({ p: [0, F.mid, -0.03 * R], r: R * 0.27 }); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3, r = R * (i % 2 ? 0.19 : 0.235), u = 0, d = R * 0.545, y = F.mid + sin(a) * d * min(1.25, shape.long / 2 / R); list.push({ p: [cos(a) * d, y, -0.03 * R], r }) } for (let i = 0; i < 5; i++) for (const k of [1, -1]) { const a = i / 5 * TAU + k; list.push({ p: [cos(a) * R * 0.36, F.mid + sin(a) * R * 0.36, k * R * 0.5], r: R * 0.17 }) } }
  const k = 0.05 * U; for (let i = list.length; i--;) { const b = list[i]; shape.lie(...b.p, q); b.r = min(b.r, q.e - 0.08 * U); if (b.r < 0.07 * U) list.splice(i, 1) } // lobes and stars leave less room
  return { cavity: (p, q) => { let c = 9; for (const b of list) { const d = hypot(q.x - b.p[0], q.y - b.p[1], q.z - b.p[2]) - b.r; c = d < c - k ? d : c < d - k ? c : min(c, d) } return c }, rind: 0.05,
    seeds: list.map((b, i) => ({ p: b.p, r: b.r * 0.72 * min(1.25, F.size), kind: 'planet', free: true, axis: lean(rng, [0, 1, 0], 0.5), i })),
    flesh(q, o) { meat(F, q, o); o.to(T.pale, 0.8 * bell((q.c / U - 0.035) / 0.01)); edge(F, q, o, 0.7, 0.03 * U); rind(F, q, o) },
    wall(q, o) { const [a, , id] = cells(q.x * 21 / U, q.y * 21 / U, q.z * 21 / U), n = fbm(q.x * 4 / U + 2, q.y * 4 / U, q.z * 4 / U, 3); o.set(T.night, 0.3, 0.5).to(T.vein, 0.6 * smooth(0, 0.4, n)).glow(T.vein, 0.35 * smooth(0, 0.4, n)); if (id > 0.45) o.glow(T.pale, smooth(0.3, 0.12, a)); o.ao = 0.7 } }
}

// 5. A garden with its own weather: reef, meadow, and a sun on a string.
INSIDES.world = F => {
  const { T, rng, U, shape } = F, s0 = 0.79 * F.thin, base = F.mid - 0.2 * shape.long, o0 = rng.range(0, 40), land = (x, z) => base + U * (0.17 * fbm(x * 1.9 / U + o0, 3, z * 1.9 / U, 3) + 0.09 * smooth(0, 0.7, -z / U)), dome = hollow(s0), grown = [], q = {}, R = shape.rMax * s0, up = [0, 1, 0], sunAt = [0.12 * U, F.mid + shape.long * 0.2, -0.12 * U]
  const spots = []; for (let i = 0; i < 420 && spots.length < 105; i++) { const a = rng.range(0, TAU), d = sqrt(rng.next()) * R, x = cos(a) * d, z = sin(a) * d, y = land(x, z); shape.lie(x, y, z, q); if (q.s > s0 - 0.04) continue; const r = U * rng.range(0.045, 0.11); if (spots.some(p => hypot(p.x - x, p.z - z) < (p.r + r) * 0.62)) continue; spots.push({ x, z, y, r }) }
  const KINDS = {
    bush(D, h) { const { m } = D, go = (p, d, l, r, k) => { const e = add(p, d.map(v => v * l)), c = k > 1 ? T.glow2 : T.disc; cord(m, [p, add(p, d.map((v, i) => v * l * 0.5 + (i === 1 ? 0.02 * h : 0))), e], t => r * (1 - 0.3 * t), { sides: D.k(6, 4), paint: t => m.ink(T.blend(T.deep, c, (k + t) / 3)).skin(0.5, 0.5).glow(c, 0.6 * max(0, (k + t) / 3 - 0.5) * D.lit) }); if (k < 2) for (let i = 0; i < 3; i++) go(e, lean(rng2, d, 0.75), l * 0.72, r * 0.68, k + 1) }, rng2 = D.rng('bush'); go([0, 0, 0], up, h * 0.4, h * 0.09, 0) },
    tubes(D, h) { const { m } = D, r = D.rng('tubes'); for (let i = 0; i < 4; i++) { const a = i * 2.2, l = h * r.range(0.45, 0.95), w = h * 0.12, c = [cos(a) * w * 1.3, 0, sin(a) * w * 1.3]; cord(m, [c, [c[0] * 1.5, l * 0.5, c[2] * 1.5], [c[0] * 1.9, l, c[2] * 1.9]], t => w * (0.7 + 0.4 * t), { sides: D.k(8, 5), round: false, paint: t => m.ink(T.blend(T.vein, T.tip, t)).skin(0.5, 0.4).glow(T.glow, 0.5 * smooth(0.6, 1, t) * D.lit) }); m.ink(T.night).glow(T.glow2, 0.9); ball(m, [c[0] * 1.9, l * 1.0, c[2] * 1.9], w * 0.72, { nu: D.k(7, 5), nv: 4, tall: 0.5 }) } },
    kelp(D, h) { const { m } = D; for (let i = 0; i < 6; i++) { const a = i * 1.05, y = h * (0.12 + 0.03 * i), f = { ...m.f }; D.turn([cos(a), 0, sin(a)], () => blade(m, h * (1.15 - i * 0.08), h * 0.085, { nu: 2, nv: D.k(10, 5), curl: 0.55 + 0.1 * i, wave: 0.8, paint: t => m.ink(T.blend(T.leaf, T.glow, t * 0.6)).skin(0.9, 0.5).glow(T.glow, 0.5 * t * t * D.lit).flex(0.1 * h, t, a) })) } m.flex(0) },
    anemone(D, h) { const { m } = D, n = D.k(13, 7); cord(m, [[0, 0, 0], [0, h * 0.22, 0], [0, h * 0.34, 0]], t => h * (0.2 - 0.05 * sin(t * PI)), { sides: D.k(9, 5), round: false, paint: t => m.ink(T.blend(T.deep, T.flesh, t)).skin(0.6, 0.6).glow() }); for (let i = 0; i < n; i++) { const a = i * GOLDEN, q = 0.4 + 0.6 * sqrt(i / n), l = h * 0.5; cord(m, [0, 0.35, 0.7, 1].map(t => [cos(a) * h * (0.14 * q + 0.42 * q * t * t), h * 0.33 + l * t * (1.1 - 0.7 * q * t), sin(a) * h * (0.14 * q + 0.42 * q * t * t)]), t => h * (0.035 - 0.012 * t + 0.02 * bell((t - 1) / 0.15)), { sides: 4, paint: t => m.ink(T.blend(T.flesh, T.pale, t)).skin(0.8, 0.6).glow(T.glow2, 0.8 * smooth(0.6, 1, t) * D.lit).flex(0.06 * h, t, a) }) } m.flex(0) },
    dome(D, h) { const { m } = D; m.skin(0.5, 0.5); ball(m, [0, h * 0.08, 0], h * 0.42, { nu: D.k(20), nv: D.k(14), tall: 0.8, shape: (v, a) => { const x = sin(PI * v) * cos(a), z = sin(PI * v) * sin(a), g = abs(noise(x * 3.5 + h * 90, cos(PI * v) * 3.5, z * 3.5)); D.g = smooth(0.16, 0.03, g); return 1 - 0.11 * D.g }, paint: () => m.ink(T.blend(T.disc, T.night, D.g * 0.8)).glow(T.glow, 0.8 * D.g * D.lit) }) },
    cap(D, h) { const { m } = D; for (let i = 0; i < 3; i++) { const a = i * 2.1, l = h * (0.95 - 0.25 * i), c = [cos(a) * h * 0.2 * (i && 1), 0, sin(a) * h * 0.2 * (i && 1)], e = [c[0] * 1.5, l, c[2] * 1.5]; cord(m, [c, [c[0], l * 0.6, c[2]], e], () => h * 0.035, { sides: 5, paint: t => m.ink(T.pale).skin(0.8, 0.5).glow(T.glow2, 0.2 * t) }); ball(m, [e[0], e[1] - h * 0.02, e[2]], h * 0.2 * (1 - i * 0.2), { nu: D.k(12, 6), nv: D.k(7, 4), tall: 0.7, shape: v => v < 0.4 ? 0.72 : 1, paint: v => m.ink(v < 0.42 ? T.glow2 : T.blend(T.vein, T.flesh, v)).skin(0.85, 0.7).glow(T.glow2, (v < 0.42 ? 1 : 0.18) * D.lit) }) } },
  }, names = Object.keys(KINDS)
  for (const [i, s] of spots.entries()) { const kind = names[floor(frac(noise(s.x * 2.2 / U + 9, 1, s.z * 2.2 / U) * 3 + rng.range(0, 0.5) + 9) * names.length)], h = s.r * rng.range(2, 3.4) * F.size * (kind === 'dome' ? 0.8 : 1); grown.push({ p: [s.x, s.y - 0.012 * U, s.z], n: lean(rng, up, 0.18), draw(D, room) { if (room < h * 0.3) return; KINDS[kind](D, min(h, room * 1.15)) }, i }) }
  const hang = shape.at(0.6, 0.93, s0, 0)
  grown.push({ p: hang, n: [0, -1, 0], hold: sunAt, draw(D) { const { m } = D; cord(m, [D.local(hang), D.local(sunAt.map((v, i) => mix(v, hang[i], 0.5) + (i ? 0 : 0.04 * U))), D.local(sunAt)], () => 0.009 * U, { sides: 5, paint: t => m.ink(T.pale).glow(T.glow2, 0.4 + 0.5 * t) }) } })
  return { cavity: (p, q) => max(dome(p, q), (land(q.x, q.z) - q.y) * 0.85), rind: 0.06, grown, seeds: [{ p: sunAt, r: 0.13 * U * F.size, kind: 'sun', free: true, axis: up }],
    flesh(q, o) { const soil = land(q.x, q.z) - q.y; if (soil > -0.02 && q.s < s0 + 0.04) { const b = 0.5 + 0.5 * sin(soil * 46 / U + 2 * noise(q.x * 3, q.y * 3, q.z * 3)); o.set(T.blend(T.deep, T.night, smooth(0, 0.3 * U, soil)), 0.4, 0.5).to(T.vein, 0.5 * smooth(0.6, 1, b)).to(T.leaf, smooth(0.035, 0.012, soil / U)).glow(T.glow, 0.5 * smooth(0.016, 0, soil / U) + 0.12 * smooth(0.85, 1, b)); const [a, , id] = cells(q.x * 9 / U, q.y * 9 / U, q.z * 9 / U); if (id > 0.7) o.to(T.pale, smooth(0.32, 0.22, a)).glow(T.glow2, 0.5 * smooth(0.25, 0.1, a)) } else { meat(F, q, o); edge(F, q, o, 0.35) } rind(F, q, o) },
    wall(q, o) { const g = q.y - land(q.x, q.z), d = hypot(q.x - sunAt[0], q.y - sunAt[1], q.z - sunAt[2]) / U; if (g < 0.035 * U && q.n[1] > 0.2) { const n = fbm(q.x * 6 / U, 2, q.z * 6 / U, 3); o.set(T.leaf, 0.5, 0.4).to(T.disc, smooth(0, 0.3, n) * 0.8).to(T.deep, smooth(0, 0.3, -n) * 0.7).glow(T.glow, 0.22 * smooth(0.05, 0.3, n)); o.h = 0.02 * n * U } else { const y = smooth(base, base + 0.7 * U, q.y), [a, , id] = cells(q.x * 15 / U, q.y * 15 / U, q.z * 15 / U); o.set(T.blend(T.vein, T.night, y), 0.5, 0.3).glow(T.vein, 0.4 * (1 - y)).glow(T.glow2, 0.55 * bell(d / 0.34)); if (id > 0.5 && y > 0.3) o.glow(T.pale, 0.9 * smooth(0.24, 0.1, a) * y) } o.ao = 0.8 } }
}

// 6. A fruit in a fruit in a fruit.
INSIDES.nested = F => {
  const { T, rng, U } = F, n = 7, rib = (q, k) => 0.035 * abs(sin(q.u * PI * (n + k * 2) + k)), shells = [[0.76, 0.63], [0.5, 0.385]], grown = []
  const line = [0, 1].map(k => (q, s) => s - rib(q, k) * (k ? 0.8 : 1)); shells.forEach(([out, inn], k) => sow(F, k ? 26 : 54, (u, t) => { if (t < 0.06 || t > 0.94) return; const { p, n } = wallAt(F, u, t, out), end = wallAt(F, u + rng.range(-0.03, 0.03), clamp(t + rng.range(-0.05, 0.05)), inn - 0.02).p; grown.push({ p, n, draw(D) { const { m } = D, a = D.local(p), b = D.local(end); cord(m, [a, a.map((v, c) => mix(v, b[c], 0.5) + 0.01 * U * (c - 1)), b], t => U * (0.008 + 0.012 * (2 * t - 1) ** 4), { sides: 4, paint: t => m.ink(T.pale).skin(0.8, 0.6).glow(T.glow, (0.2 + 0.5 * sin(t * PI)) * D.lit) }) } }) }))
  return { grown, rind: 0.06, cavity: (p, q) => { const L = span(q); let c = 9; for (let k = 0; k < 2; k++) { const [a, b] = shells[k], hi = a, lo = line[k](q, b); c = min(c, max(q.s - hi, lo - q.s) * L) } return c },
    seeds: [{ p: [0, F.mid, 0], r: 0.19 * min(U, F.shape.rMax * 1.2) * F.size, kind: 'sun', axis: [0, 1, 0] }],
    flesh(q, o) { const s = q.s, k = s > 0.69 ? 0 : s > 0.44 ? 1 : 2, a = [T.flesh, T.disc, T.glow2][k], b = [T.deep, T.vein, T.flesh][k], skinK = k && smooth(0.045, 0.02, k === 1 ? (0.63 - rib(q, 0) - s) : 0.385 - rib(q, 1) * 0.8 - s); meat(F, q, o, { a, b }); if (k) { o.to(T.pale, 0.8 * smooth(0.1, 0.05, k === 1 ? 0.63 - rib(q, 0) - s : 0.385 - rib(q, 1) * 0.8 - s)); o.to([T.skinA, T.skinB, T.vein][k], skinK); if (k === 2) o.glow(T.glow2, 0.5 * smooth(0.36, 0.1, s)) } edge(F, q, o, 0.4, 0.025); rind(F, q, o) },
    wall(q, o) { const outer = q.n[0] * q.x + q.n[1] * (q.y - F.mid) + q.n[2] * q.z > 0, k = q.s > 0.56 ? 0 : 1; if (outer) { const f = frac(q.u * (n + k * 2) + k / PI), rb = smooth(0.25, 0, min(f, 1 - f)); o.set(k ? T.disc : T.skinB, 0.45, 0.8).to(k ? T.glow2 : T.skinC, 0.6 * (1 - rb)).to(T.night, 0.55 * rb).glow(k ? T.glow2 : T.glow, 0.65 * rb) } else { const v = veins(q, 4 / U); o.set(T.deep, 0.7, 0.8).to(T.vein, v).glow(T.glow, 0.1 + 0.4 * v) } o.ao = 0.8 } }
}

// 7. Folds that never cross: a brain, or a maze.
INSIDES.labyrinth = F => {
  const { T, rng, U } = F, f = 7.2 / U, o0 = rng.range(0, 30), field = q => { const X = tiltX(q), Y = tiltY(q), Z = tiltZ(q), x = X * f + 1.5 * noise(X * 1.6 / U + o0, Y * 1.6 / U, Z * 1.6 / U), y = Y * f + 1.5 * noise(Y * 1.6 / U + o0, Z * 1.6 / U, X * 1.6 / U), z = Z * f + o0; return sin(x) * cos(y) + sin(y) * cos(z) + sin(z) * cos(x) }
  return { rind: 0.06, grid: 66, cavity: (p, q) => { const g = (abs(field(q)) - 0.24) / f / 1.3 * 0.95; return max(g, (q.s - 0.84) * span(q)) }, seeds: [],
    flesh(q, o) { const l = q.c / U; o.set(T.flesh, 0.85, 0.85).to(T.deep, 0.8 * smooth(0.03, 0.1, l)).to(T.pale, 0.75 * smooth(0.03, 0.006, l)).to(T.vein, 0.5 * veins(q, 5 / U) * smooth(0.02, 0.05, l)); o.h = 0.03 * U * smooth(0, 0.06, l); o.glow(T.glow, 0.45 * smooth(0.014, 0, l) + 0.25 * smooth(0.09, 0.14, l)); rind(F, q, o) },
    wall(q, o) { const d = smooth(0, 0.35, q.deep / U); o.set(T.flesh, 0.8, 0.9).to(T.vein, d).glow(T.glow, 0.15 + 0.8 * d); o.ao = 1 - 0.35 * d } }
}

// 8. A sponge that is one surface, with pearls in its rooms.
INSIDES.gyroid = F => {
  const { T, rng, U } = F, f = 7.6 / U, w3 = { x: 0, y: 0, z: 0 }, G = (X, Y, Z) => { w3.x = X; w3.y = Y; w3.z = Z; const x = tiltX(w3), y = tiltY(w3), z = tiltZ(w3) + 0.7; return sin(x * f) * cos(y * f) + sin(y * f) * cos(z * f) + sin(z * f) * cos(x * f) }, seeds = [], q = {}
  for (let i = 0; i < 900 && seeds.length < 90; i++) { let p = [rng.range(-1, 1) * F.shape.rMax, rng.range(F.shape.yLo, F.shape.yHi), rng.range(-1, 1) * F.shape.rMax]; for (let k = 0; k < 9; k++) { const e = 0.01 * U, v = G(...p), d = [0, 1, 2].map(c => { const r = [...p]; r[c] += e; return (G(...r) - v) / e }); p = p.map((x, c) => x + d[c] * 0.012 * U * U * 0.6) } F.shape.lie(...p, q); if (q.s > 0.78 || G(...p) < 1.3 || seeds.some(s => dist(s.p, p) < 0.16 * U)) continue; seeds.push({ p, r: U * rng.range(0.055, 0.085) * F.size, kind: 'pearl', free: true, axis: rng.dir(), hue: rng.range(-30, 30) }) }
  return { rind: 0.06, seeds, grid: 66, cavity: (p, q) => max((0.18 - G(q.x, q.y, q.z)) / f * 0.72, (q.s - 0.86) * span(q)),
    flesh(q, o) { const l = q.c / U; o.set(T.flesh, 0.7, 0.8).to(T.pale, 0.7 * smooth(0.05, 0.01, l)).to(T.deep, 0.8 * smooth(0.06, 0.13, l)); o.h = 0.025 * U * smooth(0, 0.05, l); o.glow(T.glow, 0.5 * smooth(0.016, 0, l)); rind(F, q, o) },
    wall(q, o) { const d = smooth(0, 0.5, q.deep / U), g = 0.5 + 0.5 * sin(q.s * 30); o.set(T.blend(T.flesh, T.vein, 0.25 + 0.6 * d), 0.7, 0.9).glow(T.glow, 0.08 + 0.55 * d + 0.12 * g); o.pearl = 0.4; o.ao = 1 - 0.3 * d } }
}

// 9. A heart: four rooms, valves on strings, vessels to the crown.
INSIDES.heart = F => {
  const { T, U, shape, mid } = F, R = min(shape.rMax, U), H = shape.long / 2 * 0.8, rooms = [[-0.36, -0.28, 0.31, 0.5], [0.34, -0.2, 0.26, 0.42], [-0.34, 0.46, 0.25, 0.2], [0.33, 0.47, 0.25, 0.2]].map(([x, y, w, h]) => ({ x: x * R, y: mid + y * H, w: w * R * min(1.15, F.size), h: h * H })), pipes = [[-0.34, 0.5, -0.12, 1.2, 0.09], [0.33, 0.5, 0.1, 1.2, 0.09], [-0.36, 0.1, -0.34, 0.4, 0.13], [0.33, 0.1, 0.33, 0.4, 0.12], [-0.42, 0.55, -1.1, 0.72, 0.075], [0.4, 0.55, 1.1, 0.66, 0.07]].map(([a, b, c, d, r]) => [a * R, mid + b * H, c * R, mid + d * H, r * R]), smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4 }, grown = []
  for (const [k, r] of rooms.slice(0, 2).entries()) { // leaflets, and the strings that hold them
    const y = r.y + r.h * 0.86; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, w = r.w * 0.5, p = [r.x + cos(a) * w, y, sin(a) * w * 0.9]; grown.push({ p, n: norm([-cos(a) * 0.7, -1, -sin(a) * 0.7]), draw(D) { const { m } = D; D.turn([cos(a), 0, sin(a)], () => blade(m, r.h * 0.5, w * 0.62, { nu: 5, nv: D.k(9), curl: 0.5, cup: 0.4, point: 0.4, paint: (t, s) => m.ink(T.blend(T.pale, T.flesh, t * 0.5)).skin(0.95, 0.8, 0.3).glow(T.glow, (0.15 + 0.5 * smooth(0.8, 1, t)) * D.lit) })) } }); for (let j = 0; j < 4; j++) { const b = a + (j - 1.5) * 0.24, from = [r.x + cos(b) * w * 0.4, y - r.h * 0.44, sin(b) * w * 0.4], to = [r.x + cos(b) * r.w * 0.72, r.y - r.h * 0.55, sin(b) * r.w * 0.72]; grown.push({ p: from, n: [0, -1, 0], draw(D) { const { m } = D; cord(m, [D.local(from), D.local(to)], t => R * (0.007 + 0.016 * t ** 5), { sides: 4, paint: t => m.ink(T.pale).skin(0.7, 0.8).glow(T.glow2, 0.3 * D.lit) }) } }) } }
  }
  const cells = F.rng.fork('blood'), blood = []; for (let i = 0; i < 46; i++) { const r = rooms[i % 4], d = cells.dir(), k = cells.next() ** 0.33 * 0.8; blood.push({ p: [r.x + d[0] * r.w * k, r.y + d[1] * r.h * k, d[2] * r.w * k], r: R * cells.range(0.022, 0.04), kind: 'pearl', free: true, axis: d, hue: 0 }) }
  return { grown, seeds: blood, rind: 0.05, cavity: (p, q) => { let c = 9; for (const r of rooms) { const l = hypot((q.x - r.x) / r.w, (q.y - r.y) / r.h, q.z / r.w / 1.1); c = smin(c, (l - 1) * min(r.w, r.h) * 0.9, 0.02 * R) } for (const [ax, ay, bx, by, r] of pipes) { const dx = bx - ax, dy = by - ay, k = clamp(((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy)); c = smin(c, hypot(q.x - ax - dx * k, q.y - ay - dy * k, q.z) - r, 0.05 * R) } return c },
    flesh(q, o) { const l = q.c / U, w = 0.5 + 0.5 * sin((l * 46 + 3 * noise(q.x * 5 / U, q.y * 2 / U, q.z * 5 / U)) ), v = veins(q, 4.2 / U); o.set(T.flesh, 0.7, 0.85).to(T.deep, 0.55 * w).to(T.pale, 0.5 * bell((l - 0.012) / 0.01)).to(T.deep, 0.8 * v * smooth(0.02, 0.05, l)); o.h = 0.009 * U * w - 0.012 * U * v; o.glow(T.glow, 0.28 * v * smooth(0.02, 0.05, l) + 0.35 * smooth(0.012, 0, l)); rind(F, q, o) },
    wall(q, o) { const s = sin(q.u * 44 + 5 * noise(q.x * 3 / U, q.y * 3 / U, q.z * 3 / U)), v = veins(q, 5 / U); o.set(q.x < 0 ? T.deep : T.vein, 0.7, 1).to(T.flesh, 0.45 * smooth(0, 1, s)).glow(q.x < 0 ? T.glow : T.glow2, 0.1 + 0.65 * v + 0.1 * smooth(0, 1, -s)); o.h = 0.016 * U * s; o.ao = 0.75 } }
}

// 10. All throat: rings of teeth and a tongue.
INSIDES.maw = F => {
  const { T, rng, U, shape } = F, s0 = 0.76 * F.thin, grown = [], rows = 7, cavity = hollow(s0, 0.05 * U, 3 / U)
  for (let j = 0; j < rows; j++) { const t = mix(0.14, 0.88, j / (rows - 1)), n = round(17 * max(0.45, shape.radius(t) / shape.rMax)); for (let i = 0; i < n; i++) { const w0 = wallAt(F, (i + (j % 2) * 0.5) / n, t, s0), N = w0.n, p = settle(F, cavity, w0.p, N), h = U * F.size * rng.range(0.2, 0.33) * (j % 2 ? 0.7 : 1), d = norm([N[0], N[1] - 0.35, N[2]]); grown.push({ p: add(p, N.map(v => -v * 0.03 * U)), n: d, draw(D, room) { const { m } = D, H = min(h, room * 1.05); if (H < h * 0.3) return; D.turn([0, 1, 0], () => { m.skin(0.7, 0.9).ink(T.vein).glow(T.glow, 0.25); ball(m, [0, 0, 0], h * 0.27, { nu: D.k(9, 5), nv: 5, tall: 0.75, paint: v => m.ink(T.blend(T.deep, T.flesh, v)).glow(T.glow, 0.3 * (1 - v) * D.lit) }); fang(m, h * 0.17, H, { sides: D.k(8, 5), rows: D.k(7, 4), curl: -0.55, paint: t => m.ink(T.blend(T.blend(T.pale, T.glow2, 0.35), T.white, smooth(0, 0.35, t)), mix(0.7, 1, t)).skin(0.4, 1, 0.15).glow(T.glow2, 0.3 * (1 - t) ** 2 * D.lit) }) }) } }) } }
  const root = wallAt(F, 0.75, 0.05, s0), L = shape.long * 0.55
  grown.push({ p: root.p, n: [0, 1, 0], hold: [root.p[0], root.p[1] + L * 0.5, root.p[2] - 0.05 * U], draw(D) { const { m } = D, n = D.k(30), pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return D.local([root.p[0] + sin(t * 4.2) * 0.2 * U * t, root.p[1] + L * t * (1 - 0.12 * t), root.p[2] - 0.08 * U + 0.16 * U * t * t]) }); cord(m, pts, t => 0.14 * U * (1 - 0.72 * t) * smooth(-0.3, 0.1, t), { sides: D.k(14), paint: (t, a) => { const c = 0.5 + 0.5 * sin(t * 60) * cos(a * 3); m.ink(T.blend(T.vein, T.glow2, c * 0.6)).skin(0.85, 1).glow(T.glow2, (0.1 + 0.55 * c * smooth(0.2, 0.9, t)) * D.lit).flex(0.05 * U, t, 0.3) }, bump: (t, a) => 1 + 0.08 * sin(t * 60) * cos(a * 3) }); m.flex(0) } })
  return { grown, rind: 0.06, cavity, flesh(q, o) { meat(F, q, o); o.to(T.pale, 0.6 * smooth(0.03, 0, q.c / U)); edge(F, q, o, 0.3); rind(F, q, o) },
    wall(q, o) { const r = 0.5 + 0.5 * sin(q.t * 62 + 2 * noise(q.x * 4 / U, q.y * 4 / U, q.z * 4 / U)), v = veins(q, 5 / U); o.set(T.deep, 0.8, 1).to(T.vein, 0.7 * r).glow(T.glow, 0.08 + 0.4 * v * r + 0.12 * smooth(0.4, 1, q.deep / U)); o.h = 0.022 * U * r; o.ao = 0.7 } }
}

// 11. Lined with arms that all reach for the middle.
INSIDES.arms = F => {
  const { T, rng, U, mid } = F, s0 = 0.77 * F.thin, grown = [], cavity = hollow(s0, 0.03 * U, 4 / U)
  sow(F, 62, (u, t, i) => { if (rng.chance(0.1)) return; const w0 = wallAt(F, u, t, s0), n = w0.n, p = settle(F, cavity, w0.p, n), l = U * F.size * rng.range(0.42, 0.78), w = l * rng.range(0.085, 0.12), wind = rng.range(0, TAU), curl = rng.range(1.6, 4.2) * rng.sign(), sway = rng.next()
    grown.push({ p: add(p, n.map(v => -v * 0.02 * U)), n: lean(rng, n, 0.35), draw(D, room) { const { m } = D, L = min(l, room * 1.5); if (L < l * 0.35) return; const k = D.k(22, 9); let x = 0, y = 0, z = 0; const pts = [[0, 0, 0]]; for (let j = 1; j <= k; j++) { const s = j / k, a = curl * s ** 2.2; x += sin(a) * cos(wind) * L / k; z += sin(a) * sin(wind) * L / k; y += cos(a) * L / k; pts.push([x, y, z]) } cord(m, pts, s => w * (1 - 0.86 * s) * (1 + 0.8 * bell(s / 0.12)), { sides: D.k(9, 5), bump: (s, a) => 1 + 0.12 * smooth(0.3, 1, cos(a - wind)) * sin(s * 70), paint: (s, a) => { const cup = smooth(0.2, 0.9, cos(a - wind + PI)) , d = smooth(0.2, 1, sin(s * 70)); m.ink(T.blend(T.blend(T.deep, T.flesh, 0.3 + 0.7 * s), T.pale, 0.5 * d * cup), mix(0.6, 1, s)).skin(0.85, 0.95, 0.15).glow(s > 0.8 ? T.glow2 : T.glow, (0.85 * smooth(0.72, 1, s) + 0.5 * cup * d) * D.lit).flex(0.08 * U, s, sway) } }); m.flex(0) } }) })
  return { grown, rind: 0.06, cavity, seeds: [{ p: [0, mid, -0.05 * U], r: 0.15 * U * F.size, kind: 'pearl', free: true, axis: [0, 1, 0] }], flesh(q, o) { meat(F, q, o); edge(F, q, o, 0.35); rind(F, q, o) }, wall(q, o) { const n = noise(q.x * 7 / U, q.y * 7 / U, q.z * 7 / U); o.set(T.deep, 0.8, 1).to(T.vein, 0.6 + n).light(0.8).glow(T.glow, 0.1 + 0.25 * smooth(0, 0.6, n)); o.h = 0.02 * U * n; o.ao = 0.65 } }
}

// 12. A planet's middle: crust, broken mantle, and a star that shines out through the cracks.
INSIDES.core = F => {
  const { T, rng, U, mid } = F, o0 = rng.range(0, 40), f = 3.5 / U, last = {}, crack = q => { const w = 0.35 * noise(q.x * 5 / U, q.y * 5 / U, q.z * 5 / U), [a, b, id] = cells(q.x * f + o0 + w, q.y * f + w, q.z * f); last.id = id; return (b - a) * 0.5 / f }, r = min(U, F.shape.rMax * 1.15) * 0.29 * F.size, heat = q => 1 - smooth(r * 0.9, r * 3, hypot(q.x, q.y - mid, q.z))
  return { rind: 0.05, grid: 66, seeds: [{ p: [0, mid, 0], r, kind: 'sun', free: true, axis: [0, 1, 0] }], cavity: (p, q) => { const d = hypot(q.x, q.y - mid, q.z), w = U * mix(0.012, 0.042, heat(q)); return min(max(crack(q) - w, (q.s - 0.84) * span(q)), d - r * 1.28) },
    flesh(q, o) { const h = heat(q), l = q.c / U; crack(q); const strata = 0.5 + 0.5 * sin(q.s * 58 + last.id * 40 + 2 * noise(q.x * 4 / U, q.y * 4 / U, q.z * 4 / U)); o.set(T.blend(T.night, T.deep, 0.35 + 0.5 * last.id), 0.25, 0.55).to(T.vein, 0.5 * strata).to(T.glow, 0.75 * h * smooth(0.07, 0, l)).to(T.pale, 0.12 * smooth(0.8, 1, strata)); o.h = U * (0.012 * strata + 0.02 * smooth(0, 0.05, l)); o.glow(T.blend(T.glow, T.glow2, h), 0.95 * smooth(0.028, 0, l) * (0.35 + 0.65 * h) + 0.3 * h * strata); rind(F, q, o, 0.09) },
    wall(q, o) { const h = heat(q), n = noise(q.x * 9 / U, q.y * 9 / U, q.z * 9 / U); o.set(T.blend(T.night, T.glow, 0.3 + 0.5 * h), 0.5, 0.4).glow(T.blend(T.glow, T.glow2, h), 0.45 + 0.5 * h + 0.3 * n); o.ao = 0.9 } }
}

// 13. Citrus gone to light: every segment packed with sacs of its own colour.
INSIDES.prism = F => {
  const { T, rng, U, shape } = F, n = 9, seeds = [], q = {}, sac = U * 0.052 * F.size, hue = i => T.rainbow(i / n)
  const seg = q => { const a = q.u * n, i = floor(a), d = min(a - i, i + 1 - a) / n * TAU * max(0.0001, q.r); return [d, i] }, room = q => { const [d] = seg(q); return min(d - 0.018 * U, (0.86 - q.s) * span(q), (q.s - 0.1) * span(q)) }
  for (let i = 0; i < 9000 && seeds.length < 620; i++) { const u = rng.next(), t = rng.range(0.04, 0.96), s = 0.14 + 0.7 * sqrt(rng.next()), p = shape.at(u, t, s, 0), k = rng.range(0.8, 1.25); shape.lie(...p, q); if (room(q) < sac * k * 0.62) continue; const core = [0, shape.coreAt(t), 0], ax = norm(sub(p, core)); let ok = true; for (const o of seeds) { const d = sub(p, o.p), h = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2], w = sqrt(max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - h * h)); if (hypot(w, h / 2.1) < sac * 1.6) { ok = false; break } } if (!ok) continue; const c = T.blend(hue(floor(q.u * n)), T.glow2, 0.18 * rng.next()); seeds.push({ p, r: sac * k, long: 2, kind: 'sac', free: true, axis: ax, color: c }) }
  return { rind: 0.07, seeds, cavity: (p, q) => -room(q),
    flesh(q, o) { const [d, i] = seg(q), l = q.c / U; o.set(T.pith, 0.75, 0.6).to(T.flesh, 0.35 * smooth(0, 0.4, fbm(q.x * 5, q.y * 5, q.z * 5, 2))).to(hue(i), 0.7 * smooth(0.016, 0, l)); o.glow(hue(i), 0.5 * smooth(0.014, 0, l)); o.h = 0.01 * U * smooth(0, 0.03, l); rind(F, q, o, 0.09) },
    wall(q, o) { const c = hue(floor(q.u * n)); o.set(T.blend(c, T.night, 0.35), 0.8, 0.9).glow(c, 0.3); o.ao = 0.7 } }
}

// 14. Blades round a stalk, dusted with lit spores.
INSIDES.gills = F => {
  const { T, rng, U, shape } = F, n = 22, a0 = q => q.u * n + 0.22 * sin(q.y * 7 / U) + 0.9 * (1 - q.s), gap = q => { const a = a0(q), d = abs(a - round(a)) / n * TAU * q.r; return [d, round(a)] }, grown = []
  for (let i = 0; i < 420; i++) { const s = rng.range(0.3, 0.8), t = rng.range(0.12, 0.9), k = i % n, p0 = shape.at(0, t, s, 0), u = (k - 0.22 * sin(p0[1] * 7 / U) - 0.9 * (1 - s)) / n, p = shape.at(u + n, t, s, 0), r = U * rng.range(0.009, 0.02) * F.size, side = rng.sign(), a = u * TAU, d = [-sin(a) * side, 0, cos(a) * side]; grown.push({ p: add(p, d.map(v => v * 0.018 * U)), n: d, draw(D) { const { m } = D; m.skin(0.4, 0.8).ink(T.pale); ball(m, [0, r * 0.6, 0], r, { nu: D.k(6, 4), nv: D.k(5, 3), paint: v => m.glow(T.glow2, D.lit) }) } }) }
  return { rind: 0.06, grown, grid: 70, cavity: (p, q) => { const [d] = gap(q), w = U * (0.02 + 0.012 * q.s); return max(w - d, (q.s - 0.83) * span(q), (0.24 - q.s) * span(q)) },
    flesh(q, o) { const l = q.c / U, k = q.s < 0.27 ? 1 : 0; o.set(k ? T.pale : T.flesh, 0.85, 0.7).to(T.deep, 0.7 * smooth(0.3, 0.8, q.s) * (1 - k)).to(T.vein, k * 0.6 * smooth(0.12, 0, q.s)); if (k) o.glow(T.glow, 0.7 * smooth(0.16, 0, q.s)); edge(F, q, o, 0.4, 0.014 * U); o.h = 0.02 * U * smooth(0, 0.02, l); rind(F, q, o) },
    wall(q, o) { const e = smooth(0.4, 0.25, q.s); o.set(T.flesh, 0.95, 0.5).to(T.vein, 0.7 * smooth(0, 0.4, q.deep / U)).to(T.pale, 0.5 * e).glow(T.glow, 0.12 + 0.45 * e + 0.3 * smooth(0.1, 0.5, q.deep / U)); o.ao = 0.85 } }
}

// 15. A shell's spiral of rooms, each closed behind the last.
INSIDES.nautilus = F => {
  const { T, U, mid } = F, G = 2.7, lg = log(G), a0 = 0.06 * U, N = 13, R = min(U, F.shape.rMax) * 0.98, cx = 0.06 * R, last = {}
  const at = q => { const x = q.x - cx, y = q.y - mid, r = max(1e-4, hypot(x, y)), w = atan2(y, x) / TAU, v = log(r / a0) / lg - w, k = floor(v), f = v - k, lo = r * G ** -f, hi = lo * G, W = U * 0.012 + 0.045 * r, d1 = min(r - lo, hi - r) - W, turn = k + w, z = turn * N - 0.42 * sin(PI * f), d2 = abs(z - round(z)) / N * TAU * r - W * 0.75; last.r = r; last.turn = turn; last.f = f; last.id = floor(z + 0.5); return min(d1, d2, 0.62 * r + 0.05 * U - abs(q.z)) }
  const seeds = []; for (let i = -6; i < 40; i++) { const turn = (i + 0.35) / N, k = turn, f = 0.5, r = a0 * G ** (k + f) * 0.985, a = turn * TAU, p = [cx + cos(a) * r, mid + sin(a) * r, 0], q = F.shape.lie(...p, {}); if (q.s > 0.8 || r < 0.05 * U) continue; seeds.push({ p, r: r * 0.1 * F.size, kind: 'pearl', free: true, axis: [0, 0, 1], hue: i * 9 }) }
  return { rind: 0.05, seeds, grid: 70, cavity: (p, q) => max(-at(q), (q.s - 0.85) * span(q)),
    flesh(q, o) { at(q); const l = q.c / U, ring = 0.5 + 0.5 * sin(last.turn * N * TAU * 3); o.set(T.pale, 0.55, 1).to(T.flesh, 0.5 * ring).to(T.disc, 0.8 * smooth(0.03, 0.09, l)).to(T.deep, 0.8 * smooth(0.09, 0.2, l)); o.pearl = 0.7 * smooth(0.06, 0.02, l); o.h = 0.018 * U * smooth(0, 0.03, l); o.glow(T.glow, 0.45 * smooth(0.012, 0, l)); rind(F, q, o) },
    wall(q, o) { at(q); const k = frac(last.id * 0.381); o.set(T.blend(T.disc, T.pale, 0.5), 0.5, 1).to(T.vein, 0.55 * k); o.pearl = 0.9; o.glow(k > 0.5 ? T.glow : T.glow2, 0.12 + 0.5 * smooth(0.05, 0.35, q.deep / U)); o.ao = 0.85 } }
}

// 16. Night for flesh, and seeds that burn in it.
INSIDES.galaxy = F => {
  const { T, rng, U, shape, mid } = F, seeds = [], q = {}, arms = 3, wind = 5.2, R = min(U, shape.rMax), arm = (x, y, z) => { const r = hypot(x, z) / R, a = atan2(z, x); return 0.5 + 0.5 * cos(arms * (a - wind * r)) }
  for (let i = 0; i < 1500 && seeds.length < 300; i++) { const p = [rng.range(-1, 1) * R, mid + rng.range(-1, 1) * shape.long / 2, rng.range(-1, 1) * R]; shape.lie(...p, q); const r0 = hypot(p[0], p[2]) / R; if (q.s > 0.86 || (r0 < 0.16 && abs(p[1] - mid) < 0.2 * U)) continue; const k = arm(...p); if (rng.next() > k * k * 1.1 + 0.1) continue; const r = U * F.size * rng.range(0.012, 0.03) * (rng.chance(0.14) ? 1.9 : 1); if (seeds.some(s => dist(s.p, p) < s.r + r + 0.02 * U)) continue; seeds.push({ p, r, kind: 'star', axis: rng.dir(), warm: r0 < 0.42, hue: rng.range(-35, 35), points: rng.pick([4, 5, 6]) }) }
  seeds.push({ p: [0, mid, 0], r: 0.12 * R * F.size, kind: 'sun', axis: [0, 0, 1] })
  return { rind: 0.05, seeds, slack: 0.02 * U, flesh(q, o) { const k = arm(q.x, q.y, q.z), r = hypot(q.x, q.z, 0.25 * (q.y - mid)) / R, n = fbm(q.x * 3.4 / U + 5, q.y * 3.4 / U, q.z * 3.4 / U, 4), d = clamp(k * 0.8 + n * 1.3) * smooth(1, 0.25, r); o.set(T.night, 0.5, 1).to(T.vein, 0.7 * d).to(T.disc, 0.6 * smooth(0.6, 1, d)); o.pearl = 0.2; o.glow(T.blend(T.vein, T.glow, smooth(0.2, 0.7, d)), 0.55 * d * d).glow(T.blend(T.glow2, T.white, 0.4), 0.95 * bell(r / 0.2)); const [a, , id] = cells(q.x * 26 / U, q.y * 26 / U, q.z * 26 / U); if (id > 0.72) o.glow(T.pale, smooth(0.26, 0.1, a)).to(T.pale, smooth(0.26, 0.1, a)); o.glow(T.glow, 0.5 * smooth(0.02, 0, q.c / U)); rind(F, q, o) }, wall(q, o) { o.set(T.vein, 0.6, 1).glow(T.glow, 0.6); o.ao = 0.8 } }
}

// 17. A lamp hung on threads in an empty hall.
INSIDES.lantern = F => {
  const { T, rng, U, shape, mid } = F, s0 = 0.79 * F.thin, r = 0.25 * min(U, shape.rMax * 1.1) * F.size, at = [0, mid, -r * 0.1], grown = []
  sow(F, 74, (u, t) => { const { p, n } = wallAt(F, u, t, s0), d = norm(sub(p, at)), end = add(at, d.map(v => v * r * 0.72)), k = rng.range(0, 6), beads = rng.int(1, 3); if (rng.chance(0.15)) return; grown.push({ p: add(p, n.map(v => -v * 0.01 * U)), n, draw(D) { const { m } = D, a = D.local(p), b = D.local(end), c = [0, 1, 2].map(i => mix(a[i], b[i], 0.5) + sin(k + i) * 0.04 * U), pts = [a, c, b], on = s => [0, 1, 2].map(i => (1 - s) ** 2 * a[i] + 2 * s * (1 - s) * c[i] + s * s * b[i]); cord(m, Array.from({ length: 9 }, (_, i) => on(i / 8)), s => U * (0.006 + 0.03 * bell(s / 0.09) + 0.02 * bell((1 - s) / 0.1)), { sides: 5, paint: s => m.ink(T.blend(T.flesh, T.pale, s)).skin(0.9, 0.7).glow(T.blend(T.glow, T.glow2, s), (0.2 + 0.7 * s * s) * D.lit) }); m.skin(0.4, 1, 0.4); for (let i = 0; i < beads; i++) { const s = 0.25 + 0.2 * i; m.ink(T.pale).glow(T.glow2, 0.7 * D.lit); ball(m, on(s), U * (0.02 - 0.004 * i), { nu: D.k(7, 4), nv: D.k(5, 3) }) } } }) })
  return { grown, rind: 0.05, cavity: hollow(s0), seeds: [{ p: at, r, kind: 'sun', free: true, axis: [0, 1, 0] }], flesh(q, o) { meat(F, q, o); edge(F, q, o, 0.55); rind(F, q, o) }, wall(q, o) { const [a, b] = cells(q.x * 5.5 / U, q.y * 5.5 / U, q.z * 5.5 / U), w = smooth(0.13, 0.02, b - a), d = hypot(q.x - at[0], q.y - at[1], q.z - at[2]) / U; o.set(T.deep, 0.85, 0.7).to(T.flesh, 0.7 * w).glow(T.blend(T.glow, T.glow2, 0.4), 0.12 + 0.35 * w + 0.35 * bell(d / 0.55)); o.h = 0.03 * U * w; o.ao = 0.85 } }
}

// 18. Lightning kept in clear dark flesh, struck from a knot of plasma.
INSIDES.storm = F => {
  const { T, rng, U, shape, mid } = F, segs = [], r = 0.2 * min(U, shape.rMax) * F.size, bin = 0.16 * U, bins = new Map(), key = (x, y, z) => floor(x / bin + 64) * 16384 + floor(y / bin + 64) * 128 + floor(z / bin + 64), q = {}
  const strike = (p, d, l, w, depth, flat) => { let a = p; const n = max(3, round(l / (0.07 * U))); for (let i = 0; i < n; i++) { const j = [rng.gauss(), rng.gauss(), rng.gauss()].map(v => v * 0.5); if (flat === 2) j[2] = 0; if (flat === 1) j[1] = 0; const e = norm(add(d, j)), b = add(a, e.map(v => v * l / n)); shape.lie(...b, q); if (q.s > 0.93) return; segs.push([a, b, w * (1 - 0.5 * i / n)]); if (depth < 3 && rng.chance(0.42)) strike(b, norm(add(e, [rng.gauss() * 0.9, rng.gauss() * 0.9, flat === 2 ? 0 : rng.gauss() * 0.9].map((v, c) => flat === 1 && c === 1 ? 0 : v))), l * (1 - i / n) * 0.62, w * 0.62, depth + 1, flat); a = b } }
  for (let i = 0; i < 26; i++) { const flat = i < 12 ? 2 : i < 20 ? 1 : 0, a = i / (i < 12 ? 12 : 8) * TAU + rng.range(-0.15, 0.15), d = flat === 2 ? [cos(a), sin(a), 0] : flat === 1 ? [cos(a), 0, sin(a)] : rng.dir(); strike([d[0] * r, mid + d[1] * r, d[2] * r], d, shape.size * 1.05, 0.016 * U, 0, flat) }
  for (const s of segs) { const w = s[2] * 4, lo = [0, 1, 2].map(c => min(s[0][c], s[1][c]) - w), hi = [0, 1, 2].map(c => max(s[0][c], s[1][c]) + w), seen = new Set(); for (let x = lo[0]; x < hi[0] + bin; x += bin) for (let y = lo[1]; y < hi[1] + bin; y += bin) for (let z = lo[2]; z < hi[2] + bin; z += bin) { const k = key(min(x, hi[0]), min(y, hi[1]), min(z, hi[2])); if (seen.has(k)) continue; seen.add(k); const l = bins.get(k); l ? l.push(s) : bins.set(k, [s]) } }
  const bolt = q => { const l = bins.get(key(q.x, q.y, q.z)); let k = 0; if (l) for (const [a, b, w] of l) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((q.x - a[0]) * dx + (q.y - a[1]) * dy + (q.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)), d = hypot(q.x - a[0] - dx * t, q.y - a[1] - dy * t, q.z - a[2] - dz * t) / w; k = max(k, max(smooth(1.1, 0.55, d), 0.45 * bell(d / 2.1))) } return k }
  return { rind: 0.05, cavity: (p, q) => hypot(q.x, q.y - mid, q.z) - r * 1.3, seeds: [{ p: [0, mid, 0], r, kind: 'sun', free: true, axis: [0, 1, 0] }],
    grown: segs.filter(s => s[2] > 0.0085 * U).map(([a, b, w]) => ({ p: a.map((v, c) => (v + b[c]) / 2), n: [0, 1, 0], close: 0.03 * U, draw(D) { const { m } = D; cord(m, [D.local(a), D.local(b)], () => w * 0.75, { sides: 5, paint: () => m.ink(T.white).skin(0.5, 0.8).glow(T.blend(T.glow, T.white, 0.35), D.lit) }) } })),
    flesh(q, o) { const k = bolt(q), n = fbm(q.x * 2.6 / U, q.y * 2.6 / U + 3, q.z * 2.6 / U, 3); o.set(T.night, 0.85, 1).to(T.deep, 0.55 + n).to(T.vein, 0.5 * smooth(0.55, 0.9, q.s)).to(T.glow, 0.8 * k).to(T.white, 0.8 * smooth(0.7, 1, k)); o.pearl = 0.15; o.h = 0.02 * U * k; o.glow(T.blend(T.glow, T.white, 0.5 * smooth(0.6, 1, k)), k).glow(T.glow2, 0.6 * bell(q.c / 0.1 / U)); rind(F, q, o) }, wall(q, o) { const n = veins(q, 7 / U); o.set(T.vein, 0.7, 1).glow(T.blend(T.glow, T.glow2, 0.5), 0.35 + 0.6 * n); o.ao = 0.9 } }
}

// 19. A comb: some rooms full of amber, some let.
INSIDES.comb = F => {
  const { T, rng, U, shape, mid } = F, w = 0.2 * U, seeds = [], S3 = sqrt(3), D = min(shape.rMax * 0.52, 0.5 * U), hex = (x, y) => { const j0 = round(y / (w * S3 / 2)); let best = 9, two = 9, X = 0, Y = 0; for (let j = j0 - 1; j <= j0 + 1; j++) { const s = (j & 1) * 0.5, i0 = round(x / w - s); for (let i = i0 - 1; i <= i0 + 1; i++) { const cx = (i + s) * w, cy = j * w * S3 / 2, d = hypot(x - cx, y - cy); if (d < best) { two = best; best = d; X = cx; Y = cy } else if (d < two) two = d } } return [(two * two - best * best) / (2 * w), X, Y] }
  const last = {}, cavity = (p, q) => { const [d, X, Y] = hex(q.x, q.y - mid); last.x = X; last.y = Y; return max(0.021 * U - d, abs(q.z) - D * 0.9, (q.s - 0.84) * span(q)) }
  for (let j = -9; j < 10; j++) for (let i = -9; i < 10; i++) { const x = (i + (j & 1) * 0.5) * w, y = mid + j * w * S3 / 2, k = rng.next(), e = rng.range(-0.03, 0.03), q = shape.lie(x, y, 0, {}); if (q.s > 0.84 - 0.07 / span(q) * U || k < 0.2) continue; for (const z of [1, -1]) seeds.push(k < 0.52 ? { p: [x, y, z * 0.13 * U], r: w * 0.4 * F.size, kind: 'larva', free: true, axis: [sin(k * 90), cos(k * 90), 0] } : k < 0.66 ? { p: [x, y, z * 0.1 * U], r: w * 0.4 * F.size, kind: 'egg', free: true, axis: [0, 0, 1], hue: e * 600 } : { p: [x, y, z * (0.1 + e) * U], r: w * 0.43, amber: true, kind: 'amber', free: true, axis: [0, 0, z] }) }
  return { rind: 0.05, seeds, cavity, grid: 53, flesh(q, o) { const l = q.c / U; o.set(T.pale, 0.85, 0.7).to(T.glow, 0.45).to(T.flesh, 0.8 * smooth(0.02, 0.06, l)).to(T.deep, 0.8 * smooth(0.06, 0.14, l)); o.h = 0.012 * U * smooth(0, 0.02, l); o.glow(T.glow, 0.4 * smooth(0.012, 0, l)); rind(F, q, o) },
    wall(q, o) { const d = smooth(0, 0.35, q.deep / U); cavity(null, q); const k = frac(sin(last.x * 91 + last.y * 57) * 43); o.set(T.blend(T.flesh, T.glow, 0.45), 0.85, 0.8).to(T.vein, 0.7 * d).glow(k > 0.5 ? T.glow : T.glow2, 0.1 + 0.6 * d * (0.4 + k)); o.ao = 1 - 0.3 * d } }
}

// 20. The plan of the thing itself: two strands, and the rungs between.
INSIDES.helix = F => {
  const { T, U, shape, mid } = F, s0 = 0.79 * F.thin, R = 0.34 * min(shape.rMax, U) * F.size, H = shape.long * 0.31, turns = 1.35 * max(1, H / R / 2.2), z0 = -R * 0.5, on = (t, k) => { const a = t * turns * TAU + k * PI, w = R * (0.5 + 0.5 * sin(PI * clamp(t * 0.9 + 0.05))); return [cos(a) * w, mid + (t * 2 - 1) * H, z0 + sin(a) * w] }, bottom = shape.at(0.75, 0.04, s0, 0), top = shape.at(0.75, 0.96, s0, 0)
  const grown = [{ p: [0, mid, z0], n: [0, 1, 0], hold: [0, mid, z0], draw(D) { const { m } = D, n = D.k(80, 24); for (const k of [0, 1]) { const pts = [D.local(bottom), ...Array.from({ length: n + 1 }, (_, i) => D.local(on(i / n, k))), D.local(top)]; cord(m, pts, t => R * (0.13 - 0.05 * abs(2 * t - 1)), { sides: D.k(11, 6), bump: (t, a) => 1 + 0.13 * sin(a * 2 + t * 90), paint: (t, a) => { const g = 0.5 + 0.5 * sin(a * 2 + t * 90); m.ink(T.blend(k ? T.flesh : T.disc, T.pale, g * 0.7)).skin(0.7, 0.95, 0.35).glow(k ? T.glow : T.glow2, (0.15 + 0.5 * (1 - g)) * D.lit) } }) }
    const rungs = round(turns * 9); for (let i = 1; i < rungs; i++) { const t = i / rungs, a = D.local(on(t, 0)), b = D.local(on(t, 1)), c = T.rainbow((i * 0.27) % 1), e = T.rainbow((i * 0.27 + 0.5) % 1); cord(m, [0, 0.25, 0.5, 0.75, 1].map(k => a.map((v, j) => mix(v, b[j], k))), k => R * 0.05 * (0.75 + 0.5 * abs(2 * k - 1)), { sides: D.k(7, 5), round: false, paint: k => m.ink(T.blend(k < 0.5 ? c : e, T.white, 0.2)).skin(0.7, 1).glow(k < 0.5 ? c : e, 0.7 * D.lit) }); m.skin(0.4, 1, 0.5).ink(T.white).glow(T.pale, 0.9 * D.lit); ball(m, a.map((v, j) => (v + b[j]) / 2), R * 0.075, { nu: D.k(8, 5), nv: D.k(6, 4) }) } } }]
  const dust = pack(F, F.rng.fork('dust'), s0, 160, () => U * F.rng.range(0.008, 0.02), 2.5).filter(d => hypot(d.p[0], d.p[2] - z0) > R * 1.25).slice(0, 60)
  return { grown, rind: 0.06, cavity: hollow(s0), seeds: dust.map(d => ({ ...d, kind: 'pearl', free: true, axis: [0, 1, 0] })), flesh(q, o) { meat(F, q, o); edge(F, q, o, 0.45); rind(F, q, o) }, wall(q, o) { const a = frac(q.t * 9 + q.u * 2), k = smooth(0.12, 0.02, abs(a - 0.5)); o.set(T.deep, 0.7, 0.9).to(T.night, 0.5).to(T.vein, 0.7 * k).glow(T.glow, 0.08 + 0.7 * k * (0.4 + 0.6 * smooth(-0.2, 0.4, noise(q.u * 30, q.t * 30, 2)))); o.h = 0.02 * U * k; o.ao = 0.8 } }
}
