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
/**
 * mossSites(surface, { count, seed, cover, size, eye, reach }) -> { at (x y z size, four a tuft), way (normal and a random number, four a tuft), count }.
 * surface: { position, normal, index, moss? } with moss 0..1 a corner. cover(p, n) 0..1 says where it grows instead. eye: thickest within
 * `reach` metres of this point or path.
 */
export function mossSites(surface, { count = 20000, seed = 1, cover = null, size = [0.045, 0.11], eye = null, reach = 9 } = {}) {
  const r = new Rng('mosssites:' + seed), M = surface.moss, dist = eye && (p => typeof eye === 'function' ? eye(p) : Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])), sites = surfaceSites(surface, r, count, dist ? p => 1 / (1 + (dist(p) / reach * 2.4) ** 3) : null), at = [], way = []
  for (const s of sites) { let g = 1; if (cover) g = cover(s.p, s.n); else if (M) { const i = s.t * 3, I = surface.index; g = M[I[i]] * (1 - s.u - s.v) + M[I[i + 1]] * s.u + M[I[i + 2]] * s.v } if (r.next() > g * 1.25 - 0.12) continue; const far = dist ? dist(s.p) : 0; at.push(...s.p, (size[0] + (size[1] - size[0]) * r.next()) * (0.55 + 0.45 * g) * (1 + Math.min(2.2, far / reach * 0.9))); way.push(...s.n, r.next()) } return { at: Float32Array.from(at), way: Float32Array.from(way), count: at.length / 4 }
}
