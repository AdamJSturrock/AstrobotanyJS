// Moss for any surface: where its shoots stand and what one looks like. No three.js; src/three/moss.js draws it.
// Shoots rooted on the surface, low rosettes on crowns and longer ones that fall from lips and faces, follow shaders/moss.wgsl of Ravine
// (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, Copyright (c) 2026 Diffusion Studio Inc.
import { Rng } from '../core/rng.js'
import { TAU } from '../core/math.js'
import { surfaceSites } from './place.js'
/** One tuft: a few pointed shoots leaning out from a foot, tips paler. { position, normal, tip (0 foot .. 1 tip), index }. */
export function mossTuft({ shoots = 6, seed = 1 } = {}) {
  const r = new Rng('moss:' + seed), p = [], n = [], tip = [], index = []
  for (let i = 0; i < shoots; i++) { const a = i * 2.4 + r.next(), out = i ? 0.35 + 0.65 * r.next() : 0.1, h = r.range(0.65, 1.1), c = Math.cos(a), s = Math.sin(a), w = 0.17, q = p.length / 3, bx = c * 0.16 * out, bz = s * 0.16 * out; p.push(bx - s * w, 0, bz + c * w, bx + s * w, 0, bz - c * w, bx + c * out * 0.33 - s * w * 0.75, h * 0.55, bz + s * out * 0.33 + c * w * 0.75, bx + c * out * 0.33 + s * w * 0.75, h * 0.55, bz + s * out * 0.33 - c * w * 0.75, bx + c * out * 0.85, h, bz + s * out * 0.85); for (const t of [0, 0, 0.5, 0.5, 1]) { n.push(c * 0.5 * out, 1, s * 0.5 * out); tip.push(t) } index.push(q, q + 1, q + 3, q, q + 3, q + 2, q + 2, q + 3, q + 4) }
  void TAU; return { position: Float32Array.from(p), normal: Float32Array.from(n), tip: Float32Array.from(tip), index: Uint32Array.from(index), triangles: index.length / 3 }
}
/** One tuft of the reef's carpet: a few polyps, each a short stalk with an open star of arms on it. Same shape of answer as mossTuft(). */
export function polypTuft({ polyps = 2, seed = 1 } = {}) {
  const r = new Rng('polyps:' + seed), p = [], n = [], tip = [], index = []
  for (let i = 0; i < polyps; i++) { const a = i / polyps * TAU + r.next(), R = polyps > 1 ? 0.42 : 0, x = Math.cos(a) * R, z = Math.sin(a) * R, h = r.range(0.35, 0.75), q = p.length / 3, arms = 7; for (const [y, w, t] of [[0, 0.13, 0], [h, 0.17, 0.35]]) for (let k = 0; k < 3; k++) { const b = k / 3 * TAU + a; p.push(x + Math.cos(b) * w, y, z + Math.sin(b) * w); n.push(Math.cos(b), 0.5, Math.sin(b)); tip.push(t) } for (let k = 0; k < 3; k++) { const l = (k + 1) % 3; index.push(q + k, q + l, q + 3 + l, q + k, q + 3 + l, q + 3 + k) }
    const e = p.length / 3; p.push(x, h * 0.9, z); n.push(0, 1, 0); tip.push(0.1); for (let k = 0; k < arms * 2; k++) { const b = k / arms / 2 * TAU, far = k & 1 ? 0.13 : 0.34 + 0.12 * r.next(); p.push(x + Math.cos(b) * far, h + (k & 1 ? 0.02 : 0.28 + 0.16 * r.next()), z + Math.sin(b) * far); n.push(Math.cos(b) * 0.4, 1, Math.sin(b) * 0.4); tip.push(k & 1 ? 0.35 : 1) } for (let k = 0; k < arms * 2; k++) index.push(e, e + 1 + k, e + 1 + (k + 1) % (arms * 2)) }
  return { position: Float32Array.from(p), normal: Float32Array.from(n), tip: Float32Array.from(tip), index: Uint32Array.from(index), triangles: index.length / 3 }
}
const tuftOf = (p, n, tip, index) => ({ position: Float32Array.from(p), normal: Float32Array.from(n), tip: Float32Array.from(tip), index: Uint32Array.from(index), triangles: index.length / 3 })
/** Soft fingers with round ends, a few together, leaning out from one foot. */
export function fingerTuft({ fingers = 4, seed = 1 } = {}) {
  const r = new Rng('fingers:' + seed), p = [], n = [], tip = [], index = [], S = 4; for (let i = 0; i < fingers; i++) { const a = i * 2.4 + r.next(), R = i ? 0.3 : 0.05, x = Math.cos(a) * R, z = Math.sin(a) * R, h = r.range(0.45, 1) * (i ? 1 : 1.15), lean = i ? 0.45 : 0.08, w = r.range(0.1, 0.135), q = p.length / 3; for (const [t, k] of [[0, 0.8], [0.78, 1.12]]) for (let e = 0; e < S; e++) { const b = e / S * TAU + a; p.push(x + Math.cos(a) * lean * t * t * h + Math.cos(b) * w * k, h * t, z + Math.sin(a) * lean * t * t * h + Math.sin(b) * w * k); n.push(Math.cos(b), 0.4, Math.sin(b)); tip.push(t * 0.85) } p.push(x + Math.cos(a) * lean * h, h, z + Math.sin(a) * lean * h); n.push(0, 1, 0); tip.push(1); for (let e = 0; e < S; e++) { const f = (e + 1) % S; index.push(q + e, q + f, q + S + f, q + e, q + S + f, q + S + e, q + S + e, q + S + f, q + S * 2) } } return tuftOf(p, n, tip, index)
}
/** Open cups with a waved rim, dark inside. */
export function cupTuft({ cups = 2, seed = 1 } = {}) {
  const r = new Rng('cups:' + seed), p = [], n = [], tip = [], index = [], S = 7; for (let i = 0; i < cups; i++) { const a = i / cups * TAU + r.next(), R = cups > 1 ? 0.36 : 0, x = Math.cos(a) * R, z = Math.sin(a) * R, h = r.range(0.4, 0.8), w = r.range(0.3, 0.44), q = p.length / 3; for (let e = 0; e < S; e++) { const b = e / S * TAU; p.push(x + Math.cos(b) * 0.09, 0, z + Math.sin(b) * 0.09); n.push(Math.cos(b), 0, Math.sin(b)); tip.push(0) } for (let e = 0; e < S; e++) { const b = e / S * TAU, k = 1 + 0.12 * Math.sin(b * 3 + i); p.push(x + Math.cos(b) * w * k, h * (1 + 0.1 * Math.cos(b * 3)), z + Math.sin(b) * w * k); n.push(Math.cos(b), 0.6, Math.sin(b)); tip.push(1) } p.push(x, h * 0.45, z); n.push(0, 1, 0); tip.push(0.25); for (let e = 0; e < S; e++) { const f = (e + 1) % S; index.push(q + e, q + f, q + S + f, q + e, q + S + f, q + S + e, q + S + e, q + S + f, q + S * 2) } } return tuftOf(p, n, tip, index)
}
/** Small round fans, waved, two that cross. */
export function fanTuft({ fans = 2, seed = 1 } = {}) {
  const r = new Rng('fans:' + seed), p = [], n = [], tip = [], index = [], S = 6; for (let i = 0; i < fans; i++) { const a = i / fans * Math.PI + r.next() * 0.7, c = Math.cos(a), s = Math.sin(a), h = r.range(0.75, 1.05), q = p.length / 3, put = (u, y, w, t) => { p.push(c * u - s * w, y, s * u + c * w); n.push(-s, 0.35, c); tip.push(t) }; put(0, 0, 0, 0); for (const [k, t] of [[0.55, 0.5], [1, 1]]) for (let e = 0; e <= S; e++) { const b = (e / S - 0.5) * 2.7; put(Math.sin(b) * 0.55 * k * h, (0.12 + 0.88 * (0.5 + 0.5 * Math.cos(b))) * k * h, 0.07 * k * Math.sin(e * 2.1 + i), t * (e & 1 ? 0.82 : 1)) } for (let e = 0; e < S; e++) index.push(q, q + 1 + e, q + 2 + e, q + 1 + e, q + S + 2 + e, q + S + 3 + e, q + 1 + e, q + S + 3 + e, q + 2 + e) } return tuftOf(p, n, tip, index)
}
/**
 * mossSites(surface, { count, seed, cover, size, eye, reach }) -> { at (x y z size, four a tuft), way (normal and a random number, four a tuft), count }.
 * surface: { position, normal, index, moss? } with moss 0..1 a corner. cover(p, n) 0..1 says where it grows instead. eye: thickest within
 * `reach` metres of this point or path. swell: how much larger the ones far from it may be, to cover as much with fewer.
 */
export function mossSites(surface, { count = 20000, seed = 1, cover = null, size = [0.045, 0.11], eye = null, reach = 9, swell = 2.2 } = {}) {
  const r = new Rng('mosssites:' + seed), M = surface.moss, dist = eye && (p => typeof eye === 'function' ? eye(p) : Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])), sites = surfaceSites(surface, r, count, dist ? p => 1 / (1 + (dist(p) / reach * 2.4) ** 3) : null), at = [], way = []
  for (const s of sites) { let g = 1; if (cover) g = cover(s.p, s.n); else if (M) { const i = s.t * 3, I = surface.index; g = M[I[i]] * (1 - s.u - s.v) + M[I[i + 1]] * s.u + M[I[i + 2]] * s.v } if (r.next() > g * 1.25 - 0.12) continue; const far = dist ? dist(s.p) : 0; at.push(...s.p, (size[0] + (size[1] - size[0]) * r.next()) * (0.55 + 0.45 * g) * (1 + Math.min(swell, far / reach * 0.9))); way.push(...s.n, r.next()) } return { at: Float32Array.from(at), way: Float32Array.from(way), count: at.length / 4 }
}
