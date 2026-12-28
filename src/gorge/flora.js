// The plants that make a gorge dense: small meshes of a few dozen to a few hundred triangles, planted by the thousand. Big plants of the
// library stand among them (see place.js). Each mesh: { position, normal, ink (linear rgb), glow 0..1, flex 0..1 (how far it gives to the
// wind), index }, foot at the origin, growing along +y, its wall behind it at -z. No three.js.
import { Rng } from '../core/rng.js'
import { add, clamp, cross, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { blend } from '../core/color.js'

const { cos, sin, max, PI } = Math
class Leaves {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.f = []; this.i = []; this.count = 0 }
  v(p, n, c, g = 0, f = 0) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.g.push(g); this.f.push(f); return this.count++ }
  tri(a, b, c) { this.i.push(a, b, c) }
  /** A leaf blade along a bending line: dir the way it leaves, lift its upper side, len, wid; bend: how it falls over. shape(t) 0..1 its width; paint(t, x) -> [rgb, glow]; fold: how far its halves stand up. */
  blade(base, dir, lift, len, wid, { bend = 0.5, seg = 5, fold = 0.35, shape = t => sin(PI * (0.08 + 0.92 * t) ** 0.8), paint, f0 = 0, f1 = 1, twist = 0, wave = 0 }) {
    let d = norm(dir), u = norm(sub(lift, mul(d, lift[0] * d[0] + lift[1] * d[1] + lift[2] * d[2]))), p = base, last = null; const s0 = cross(d, u)
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, s = norm(cross(d, u)), w = wid * max(k === seg ? 0 : 0.04, shape(t)), up = mul(u, w * fold + wave * w * sin(t * 17)), L = add(add(p, mul(s, -w)), up), R = add(add(p, mul(s, w)), up), nl = norm(add(u, mul(s, fold))), nr = norm(add(u, mul(s, -fold))), f = mix(f0, f1, t * t)
      const [c0, g0] = paint(t, 0), [c1, g1] = paint(t, 1), a = this.v(L, nl, c1, g1, f), b = this.v(p, u, c0, g0, f), c = this.v(R, nr, c1, g1, f)
      if (last !== null) { const o = last; this.i.push(o, a, b, o, b, o + 1, o + 1, b, c, o + 1, c, o + 2) } last = a
      p = mad(p, d, len / seg); d = rotate(d, s0, -bend / seg * (0.5 + t)); u = rotate(u, s0, -bend / seg * (0.5 + t)); if (twist) u = rotate(u, d, twist / seg)
    }
    return p
  }
  /** A round stem through points. */
  stem(P, r, { sides = 4, paint, f0 = 0, f1 = 1 }) {
    let last = null; for (let k = 0; k < P.length; k++) { const t = k / (P.length - 1), d = norm(sub(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)])), a = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(d, a), [c, g] = paint(t), R = typeof r === 'function' ? r(t) : r, first = this.count
      for (let i = 0; i < sides; i++) { const q = i / sides * TAU, n = add(mul(a, cos(q)), mul(b, sin(q))); this.v(mad(P[k], n, R), n, c, g, mix(f0, f1, t * t)) } if (last !== null) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.i.push(last + i, last + j, first + j, last + i, first + j, first + i) } last = first }
  }
  /** Something turned round an axis: pods, bells, caps, polyps. profile [[radius, along], ...]. */
  turned(o, dir, size, profile, { sides = 6, paint, f = 1 }) {
    const y = norm(dir), x = norm(cross(y, Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), z = cross(x, y); let last = null
    profile.forEach(([r, h], k) => { const t = k / (profile.length - 1), a = profile[Math.max(0, k - 1)], b = profile[Math.min(profile.length - 1, k + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1, [c, g] = paint(t), first = this.count; for (let i = 0; i < sides; i++) { const q = i / sides * TAU, e = add(mul(x, cos(q)), mul(z, sin(q))); this.v(add(mad(o, e, r * size), mul(y, h * size)), norm(add(mul(e, dh / l), mul(y, -dr / l))), c, g, f) } if (last !== null) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.i.push(last + i, first + i, first + j, last + i, first + j, last + j) } last = first })
  }
  done(kind, extra) { return { kind, position: Float32Array.from(this.p), normal: Float32Array.from(this.n), ink: Float32Array.from(this.c), glow: Float32Array.from(this.g), flex: Float32Array.from(this.f), index: Uint32Array.from(this.i), count: this.count, triangles: this.i.length / 3, ...extra } }
}
const dark = (c, k) => c.map(v => v * k), way = (a, up) => norm([cos(a), up, sin(a)])

/** The kinds, by the medium they grow in: name -> (colours, rng, detail) => mesh. size: how large one is, metres, about. */
const AIR = {
  /** An arching fern: rows of pinnae that shrink to a lit tip. */
  fern(c, r, k) {
    const m = new Leaves(), n = r.int(6, 8), A = blend(c.leaf, c.moss2, 0.15)
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r.range(-0.3, 0.3), L = r.range(0.75, 1.1), up = r.range(0.7, 1.5), d = way(a, up), s = norm(cross(d, [0, 1, 0])), P = [], seg = 9; let p = [0, 0, 0], q = d; for (let j = 0; j <= seg; j++) { P.push(p); p = mad(p, q, L / seg); q = norm(add(q, [cos(a) * 0.05, -0.17 - 0.03 * j, sin(a) * 0.05])) }
      m.stem(P, t => 0.012 * (1 - 0.8 * t), { sides: 3, paint: t => [blend(c.moss2, A, t), 0] })
      const pin = k > 0.6 ? 12 : 8; for (let j = 0; j < pin; j++) { const t = (j + 1.2) / (pin + 1), e = t * seg, b = Math.min(seg - 1, Math.floor(e)), o = mad(P[b], sub(P[b + 1], P[b]), e - b), f = norm(sub(P[b + 1], P[b])), u = norm(cross(s, f)), w = L * 0.3 * sin(PI * (0.12 + 0.86 * t)) ** 0.8; for (const z of [-1, 1]) m.blade(o, add(mul(s, z), mul(f, 0.45)), u, w, w * 0.17, { seg: 2, bend: 0.5, fold: 0.2, shape: x => 1 - x * 0.75, f0: t * t * 0.7, f1: 0.15 + t * t * 0.7, paint: x => [blend(dark(A, 0.6 + 0.3 * t), blend(A, c.haze, 0.35), x * (0.35 + 0.5 * t)), 0.22 * smooth(0.75, 1, t) + 0.1 * x * t] }) } }
    return m.done('fern', { size: 0.7 })
  },
  /** Bird's-nest straps: long folded blades with a lit midrib. */
  strap(c, r) {
    const m = new Leaves(), n = r.int(8, 11), A = blend(c.leaf, c.leaf2, r.range(0.1, 0.5)); for (let i = 0; i < n; i++) { const a = i * 2.4, L = r.range(0.7, 1.1) * (1 - i * 0.02); m.blade([0, 0, 0], way(a, 0.9 + i * 0.13), [0, 1, 0], L, 0.085 * L, { bend: 1.5 - i * 0.06, seg: 7, fold: 0.42, wave: 0.12, shape: t => sin(PI * (0.14 + 0.85 * t)) ** 0.7, paint: (t, x) => x ? [blend(dark(A, 0.55), blend(A, c.leaf2, 0.25), t), 0.05 * t] : [blend(A, c.glow, 0.35), 0.3 * smooth(0.95, 0.1, t)] }) } return m.done('strap', { size: 0.8 })
  },
  /** Broad paddles on stalks, veined with light: the big leaves of the middle distance. */
  paddle(c, r) {
    const m = new Leaves(), n = r.int(3, 5), A = blend(c.leaf2, c.leaf, r.range(0, 0.45)); for (let i = 0; i < n; i++) { const a = i / n * TAU + r.next(), h = r.range(0.45, 0.95), d = way(a, 2.2), P = [0, 1, 2, 3].map(j => mad([0, 0, 0], d, h * j / 3)).map((p, j) => add(p, [cos(a) * 0.05 * j * j * 0.4, -0.012 * j * j, sin(a) * 0.05 * j * j * 0.4])); m.stem(P, t => 0.016 * (1.2 - 0.6 * t), { sides: 4, paint: t => [blend(c.moss2, A, t), 0.1 * t] }); const L = r.range(0.45, 0.7)
      m.blade(P[3], way(a, 0.25), [0, 1, 0], L, L * 0.34, { bend: 1.1, seg: 8, fold: 0.24, wave: 0.18, f0: 0.4, shape: t => sin(PI * (0.06 + 0.93 * t) ** 0.62) ** 0.75, paint: (t, x) => x ? [blend(dark(A, 0.7), blend(A, c.haze, 0.3), 0.5 + 0.5 * sin(t * 22)), 0.05] : [blend(A, c.glow2, 0.5), 0.42 * (1 - 0.6 * t)] }) } return m.done('paddle', { size: 0.9 })
  },
  /** A trailing vine: a thread with small leaves either side, hanging down a face. */
  trail(c, r) {
    const m = new Leaves(), P = [[0, 0, 0]], seg = 11, A = blend(c.leaf, c.moss, r.range(0, 0.3)); let x = 0, z = 0.03; for (let i = 1; i <= seg; i++) { x += r.range(-0.05, 0.05); z += r.range(-0.004, 0.02); P.push([x, -i / seg, z]) } m.stem(P, 0.005, { sides: 3, paint: () => [dark(c.moss2, 0.7), 0] })
    for (let i = 0; i < 17; i++) { const t = (i + 0.7) / 17.5, e = t * seg, b = Math.floor(e), o = mad(P[b], sub(P[Math.min(seg, b + 1)], P[b]), e - b), a = (i & 1 ? 0.5 : PI - 0.5) + r.range(-0.4, 0.4), L = r.range(0.085, 0.15) * (1.1 - 0.45 * t); m.blade(o, [cos(a), -0.55, sin(a) * 0.5 + 0.35], [0, 0.55, 1], L, L * 0.38, { bend: 0.7, seg: 3, fold: 0.2, f0: t, f1: t, shape: q => sin(PI * (0.2 + 0.8 * q) ** 0.7), paint: (q, x2) => [blend(dark(A, 0.65), blend(A, c.haze, 0.4), x2 ? 0.3 + 0.4 * q : 0.6), t > 0.8 ? 0.25 : 0] }) } return m.done('trail', { size: 1, hangs: true })
  },
  /** Roots that carry light: they hang from arches and lips, knuckled, with a pulse running to a lit tip. */
  root(c, r) {
    const m = new Leaves(), n = r.int(3, 5); for (let q = 0; q < n; q++) { const L = r.range(0.45, 1), P = [], o = [r.range(-0.12, 0.12), 0.05, r.range(-0.08, 0.08)], a = r.range(0, 6), w = r.range(0.015, 0.05); for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([o[0] + w * sin(t * 9 + a), 0.05 - t * L, o[2] + w * cos(t * 7 + a)]) } m.stem(P, t => (0.013 - 0.009 * t) * (1 + 0.5 * sin(t * 40) ** 6), { sides: 4, paint: t => [blend(dark(c.rock2, 0.6), c.glow, 0.15 + 0.7 * t * t), 0.08 + 0.8 * smooth(0.45, 1, t)] }); m.turned(P[12], [0, -1, 0], 0.014 + 0.012 * r.next(), [[0.3, -0.4], [1, 0.4], [0.8, 1.5], [0, 2.4]], { sides: 5, paint: () => [blend(c.glow, [1, 1, 1], 0.3), 1] }) } return m.done('root', { size: 1, hangs: true, glows: 'glow' })
  },
  /** A bough of the canopy, seen from below against the light. */
  bough(c, r) {
    const m = new Leaves(), A = blend(c.leaf, c.haze, 0.12), P = [[0, 0, 0]]; let d = norm([0.2, 0.15, 1]); for (let i = 0; i < 6; i++) { P.push(mad(P[i], d, 0.2)); d = norm(add(d, [r.range(-0.2, 0.2), -0.1, 0.05])) } m.stem(P, t => 0.022 * (1 - 0.75 * t), { sides: 4, paint: () => [dark(c.rock, 0.7), 0] })
    for (let i = 0; i < 26; i++) { const t = 0.12 + 0.88 * (i + r.next()) / 26, e = Math.min(5.99, t * 6), b = Math.floor(e), o = mad(P[b], sub(P[b + 1], P[b]), e - b), a = i * 2.4, L = r.range(0.18, 0.3); m.blade(add(o, [cos(a) * 0.03, sin(a) * 0.02, 0]), [cos(a), 0.25 * sin(a * 1.7) - 0.15, 0.75 + 0.3 * sin(a)], [0, 1, 0.1], L, L * 0.27, { bend: 0.9, seg: 3, fold: 0.22, f0: t * 0.8, f1: t, paint: (q, x) => [blend(dark(A, 0.7), blend(A, c.haze, 0.35), x ? q : 0.8), 0] }) } return m.done('bough', { size: 1.4 })
  },
  /** Low rosettes that fill the ground between everything else. */
  sprig(c, r) { const m = new Leaves(), n = 9, A = r.chance(0.5) ? c.leaf2 : blend(c.leaf, c.moss, 0.5); for (let i = 0; i < n; i++) { const a = i * 2.4, L = 0.2 * (1.1 - i * 0.06); m.blade([0, 0, 0], way(a, 0.35 + i * 0.16), [0, 1, 0], L, L * 0.3, { bend: 0.8, seg: 2, fold: 0.3, f1: 0.3, paint: (t, x) => [blend(dark(A, 0.6), blend(A, c.haze, 0.25), t), i > 6 ? 0.35 : 0.04 * x] }) } return m.done('sprig', { size: 0.25 }) },
  /** Reeds of the bank, tips lit. */
  reed(c, r) { const m = new Leaves(), A = blend(c.moss, c.leaf, 0.5); for (let i = 0; i < 15; i++) { const a = r.range(0, TAU), L = r.range(0.5, 1), q = r.range(0, 0.07); m.blade([cos(a) * q, 0, sin(a) * q], way(a, r.range(2.5, 6)), [0, 1, 0], L, 0.013, { bend: r.range(0.4, 1.3), seg: 4, fold: 0.5, shape: t => 1 - t * 0.8, paint: t => [blend(dark(A, 0.5), blend(A, c.haze, 0.4), t), 0.5 * smooth(0.8, 1, t)] }) } return m.done('reed', { size: 0.8 }) },
  /** Bells of light on bent stalks. */
  bell(c, r) { const m = new Leaves(), n = r.int(4, 7); for (let i = 0; i < n; i++) { const a = r.range(0, TAU), h = r.range(0.3, 0.75), P = []; for (let j = 0; j <= 7; j++) { const t = j / 7; P.push([cos(a) * 0.3 * t * t * h * 1.6, h * sin(t * 1.9) / 0.95, sin(a) * 0.3 * t * t * h * 1.6]) } m.stem(P, 0.006, { sides: 3, paint: t => [blend(c.moss2, c.leaf2, t), 0.1] }); m.turned(P[7], [cos(a) * 0.25, -1, sin(a) * 0.25], 0.045 + 0.02 * r.next(), [[0.15, -0.2], [0.55, 0.15], [0.85, 0.8], [1, 1.5], [1.35, 1.9]], { sides: 7, paint: t => [blend(c.glow2, [1, 1, 1], 0.25 * (1 - t)), 0.95 - 0.35 * t] }); m.turned(mad(P[7], [0, -1, 0], 0.05), [0, -1, 0], 0.012, [[0.4, 0], [1, 1], [0, 2.4]], { sides: 4, paint: () => [[1, 1, 1], 1] }) } for (let i = 0; i < 5; i++) m.blade([0, 0, 0], way(i * 2.4, 0.8), [0, 1, 0], 0.3, 0.035, { bend: 1, seg: 3, fold: 0.3, paint: t => [blend(dark(c.leaf, 0.6), c.leaf, t), 0] }); return m.done('bell', { size: 0.6, glows: 'glow2' }) },
  /** Shelves of fungus, lit from underneath. They grow out of the wall along +z. */
  bracket(c, r) { const m = new Leaves(), n = r.int(3, 6); for (let i = 0; i < n; i++) { const w = r.range(0.09, 0.2), x = r.range(-0.18, 0.18), y = i * 0.1 - 0.15 + r.range(-0.03, 0.03), sides = 8, first = m.count; for (const [k, h, col, g] of [[0.2, 0.035, c.rock2, 0], [0.85, 0.012, blend(c.rock2, c.moss, 0.5), 0], [1, -0.008, c.glow, 0.9], [0.55, -0.022, blend(c.glow, c.rock2, 0.4), 0.5], [0.1, -0.05, dark(c.rock2, 0.5), 0.12]]) for (let j = 0; j <= sides; j++) { const a = j / sides * PI, e = 1 + 0.06 * sin(j * 2.6 + i); m.v([x + cos(a) * w * k * e, y + h, sin(a) * w * k * 1.15 * e - 0.02], norm([cos(a) * 0.4, h > 0 ? 1 : -1, sin(a) * 0.4]), col, g, 0) } for (let q = 0; q < 4; q++) for (let j = 0; j < sides; j++) { const a = first + q * (sides + 1) + j; m.i.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1) } } return m.done('bracket', { size: 0.35, glows: 'glow' }) },
  /** Pods that hang like lanterns on long threads. */
  lantern(c, r) { const m = new Leaves(), n = r.int(1, 3); for (let i = 0; i < n; i++) { const L = r.range(0.35, 0.95), x = r.range(-0.12, 0.12), z = r.range(0, 0.12), P = [0, 0.33, 0.66, 1].map(t => [x * t + 0.015 * sin(t * 5), -L * t, z * t]); m.stem(P, 0.004, { sides: 3, paint: () => [dark(c.moss2, 0.6), 0] }); const s = r.range(0.035, 0.06); m.turned(P[3], [0, -1, 0], s, [[0.2, -0.3], [0.75, 0.3], [1, 1.2], [0.85, 2.1], [0.35, 2.9], [0.1, 3.6]], { sides: 7, paint: t => [blend(c.glow2, c.haze, 0.5 * t), 0.35 + 0.65 * sin(PI * clamp(t * 1.05))] }); for (let q = 0; q < 4; q++) m.blade(P[3], way(q * PI / 2 + i, -0.4), [0, 1, 0], s * 2.4, s * 0.45, { bend: 1.2, seg: 2, fold: 0.2, f0: 1, paint: () => [dark(c.leaf, 0.8), 0] }) } return m.done('lantern', { size: 0.9, hangs: true, glows: 'glow2' }) },
}
export const FILLERS = { air: AIR, water: {} }
/** All the small plants of a place: { fern: [mesh, mesh...], ... }, a few of each kind so no two neighbours are alike. */
export function growFillers(plan, { detail = 1, each = 2 } = {}) { const out = {}; for (const [k, f] of Object.entries(FILLERS[plan.medium])) out[k] = Array.from({ length: each }, (_, i) => f(plan.colours, new Rng(`filler:${plan.seed}:${k}:${i}`), detail)); return out }
export { Leaves }
