// The skin of a plant as something a liquid can run down: which triangle is near a point, what a short ray hits, and the path a trickle takes.
// Works on plain mesh data from grow(), in a worker or on a server. Built the first time a plant is wounded.
import { cross, dot, mad, norm } from '../core/math.js'
import { noise } from '../core/noise.js'

const built = new WeakMap()
/** The surface of mesh data d, kept for next time. */
export const surfaceOfPlant = d => { let s = built.get(d); if (!s) built.set(d, s = new Surface(d)); return s }
/** How large a plant looks: the measure every drop on it is scaled by. */
export const sizeOf = d => Math.max(d.max[1] - Math.min(0, d.min[1]), (d.max[0] - d.min[0]) * 0.75, (d.max[2] - d.min[2]) * 0.75, 1e-3)

export class Surface {
  constructor(d) {
    this.d = d; const size = this.size = sizeOf(d), P = d.position, I = d.index, T = I.length / 3, c = this.c = size / 48, lo = this.lo = [0, 1, 2].map(k => d.min[k] - c), n = this.n = [0, 1, 2].map(k => Math.max(1, Math.ceil((d.max[k] + c - lo[k]) / c))), box = new Int16Array(T * 6), start = this.start = new Uint32Array(n[0] * n[1] * n[2] + 1)
    const each = (t, f) => { const b = t * 6; for (let y = box[b + 1]; y <= box[b + 4]; y++) for (let z = box[b + 2]; z <= box[b + 5]; z++) for (let x = box[b]; x <= box[b + 3]; x++) f((y * n[2] + z) * n[0] + x) }
    for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const a = P[I[t * 3] * 3 + k], b = P[I[t * 3 + 1] * 3 + k], e = P[I[t * 3 + 2] * 3 + k], cell = v => Math.min(n[k] - 1, Math.max(0, Math.floor((v - lo[k]) / c))); box[t * 6 + k] = cell(Math.min(a, b, e)); box[t * 6 + 3 + k] = cell(Math.max(a, b, e)) }
    for (let t = 0; t < T; t++) each(t, i => { start[i + 1]++ })
    for (let i = 0; i < start.length - 1; i++) start[i + 1] += start[i]
    const list = this.list = new Uint32Array(start[start.length - 1]), at = start.slice(0, -1); for (let t = 0; t < T; t++) each(t, i => { list[at[i]++] = t })
  }
  /** Smooth normal of triangle t at barycentric u, v. */
  normalAt(t, u, v) { const N = this.d.normal, I = this.d.index, a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, w = 1 - u - v; return norm([0, 1, 2].map(k => N[a + k] * w + N[b + k] * u + N[c + k] * v)) }
  /** The corner of triangle t that weighs most at u, v: whose sway and rhythm the spot shares. */
  vertexAt(t, u, v) { const w = 1 - u - v, k = w >= u && w >= v ? 0 : u >= v ? 1 : 2; return this.d.index[t * 3 + k] }
  /** First triangle a ray meets within `far` metres: { p, n (towards the ray's origin), t, v (vertex) } or null. */
  cast(o, dir, far, face = false) {
    // From far away: walk up to the plant's box first.
    if (far > this.size * 2) { let a = 0, b = far; for (let k = 0; k < 3; k++) { const h = this.lo[k] + this.n[k] * this.c; if (Math.abs(dir[k]) < 1e-9) { if (o[k] < this.lo[k] || o[k] > h) return null; continue } const u = (this.lo[k] - o[k]) / dir[k], v = (h - o[k]) / dir[k]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)) } if (a > b) return null; if (a > this.c) { a -= this.c * 0.5; const h = this.cast(mad(o, dir, a), dir, this.size * 2, face) ?? null; if (h) h.t += a; return h } }
    const { c, lo, n, start, list, d: { position: P, index: I } } = this, at = [0, 1, 2].map(k => Math.floor((o[k] - lo[k]) / c)), step = dir.map(v => v > 0 ? 1 : -1), gap = dir.map(v => Math.abs(v) < 1e-9 ? Infinity : c / Math.abs(v)), next = dir.map((v, k) => Math.abs(v) < 1e-9 ? Infinity : ((at[k] + (v > 0 ? 1 : 0)) * c + lo[k] - o[k]) / v)
    let best = far, hit = -1, bu = 0, bv = 0
    for (let guard = 0; guard < 400; guard++) {
      if (at.every((v, k) => v >= 0 && v < n[k])) { const i = (at[1] * n[2] + at[2]) * n[0] + at[0]; for (let q = start[i]; q < start[i + 1]; q++) {
        const t = list[q], a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, e = I[t * 3 + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[e] - ax, vy = P[e + 1] - ay, vz = P[e + 2] - az
        const px = dir[1] * vz - dir[2] * vy, py = dir[2] * vx - dir[0] * vz, pz = dir[0] * vy - dir[1] * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-16) continue
        const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) * f; if (u < -1e-4 || u > 1.0001) continue
        const rx = sy * uz - sz * uy, ry = sz * ux - sx * uz, rz = sx * uy - sy * ux, v = (dir[0] * rx + dir[1] * ry + dir[2] * rz) * f; if (v < -1e-4 || u + v > 1.0001) continue
        const s = (vx * rx + vy * ry + vz * rz) * f; if (s > 1e-7 && s < best) { best = s; hit = t; bu = u; bv = v }
      } }
      const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; if (next[k] > best) break; at[k] += step[k]; next[k] += gap[k]
      if (step[k] > 0 ? at[k] >= n[k] : at[k] < 0) break
    }
    if (hit < 0) return null; let N = this.normalAt(hit, bu, bv); if (dot(N, dir) > 0) { if (face) return null; N = N.map(v => -v) } return { p: mad(o, dir, best), n: N, t: best, v: this.vertexAt(hit, bu, bv) }
  }
  /** Nearest point of the plant within r metres: { p, n, d, v } or null. toward: prefer skin that faces this way. */
  nearest(p, r = this.size * 0.1, toward = null) {
    const { c, lo, n, start, list, d: { position: P, index: I } } = this; let best = r * r, hit = null
    for (let reach = c * 1.01; ; reach *= 2) {
      const R = Math.min(reach, r), a = [0, 1, 2].map(k => Math.max(0, Math.floor((p[k] - R - lo[k]) / c))), b = [0, 1, 2].map(k => Math.min(n[k] - 1, Math.floor((p[k] + R - lo[k]) / c)))
      for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) for (let x = a[0]; x <= b[0]; x++) { const i = (y * n[2] + z) * n[0] + x; for (let q = start[i]; q < start[i + 1]; q++) {
        const t = list[q], [u, v, d2] = closest(p, P, I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3); if (d2 >= best) continue; if (toward && dot(this.normalAt(t, u, v), toward) < 0.1) continue; best = d2; hit = [t, u, v]
      } }
      if ((hit && best <= R * R) || R >= r) break
    }
    if (!hit) return null; const [t, u, v] = hit, A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, C = I[t * 3 + 2] * 3, w = 1 - u - v
    return { p: [0, 1, 2].map(k => P[A + k] * w + P[B + k] * u + P[C + k] * v), n: this.normalAt(t, u, v), d: Math.sqrt(best), v: this.vertexAt(t, u, v) }
  }
  /**
   * The way a trickle takes from p (on the skin, normal n): down the skin, round its edges, along its undersides, until it hangs off a
   * lip ('lip'), reaches the ground ('ground') or comes to rest ('rest').
   * wander 0..1 how much it meanders, wide: half its width in metres, up: true for what climbs, push: a first shove sideways.
   * -> { n, end, step, at (3 a point), normal, side, sag (how the skin falls away to each side, 2 a point, metres at `wide`), slope, vertex, length }.
   */
  trace(p, n, { wander = 0.3, wide = this.size * 0.01, seed = 1, up = false, push = 0, most = 150, floor = 0 } = {}) {
    const ds = Math.max(this.size * 0.009, wide * 0.55), G = [0, up ? 1 : -1, 0], out = { p: [], n: [], s: [], v: [], k: [], sag: [] }; let dir = null, end = 'rest', turns = 0, last = null, v = this.nearest(p, ds * 4)?.v ?? 0, back = 0
    for (let i = 0; i < most; i++) {
      const g = dot(G, n), slip = mad(G, n, -g), slope = Math.hypot(...slip)
      if (!dir) { dir = slope > 0.12 ? norm(slip) : norm(cross(n, [Math.sin(seed * 7.1), 0.01, Math.cos(seed * 7.1)])); if (push) { const s = cross(n, dir); dir = norm(mad(dir, s, push)) } }
      else { const f = Math.min(1, slope * 1.6) * 0.45, kick = noise(seed * 3.7, i * 0.21, seed) * wander * 0.55 + (i < 7 ? push * 0.35 * (1 - i / 7) : 0); dir = mad(dir, n, -dot(dir, n)); dir = norm([0, 1, 2].map(k => dir[k] * (1 - f) + (slope > 1e-3 ? slip[k] / slope : 0) * f)); dir = norm(mad(dir, cross(n, dir), kick)) }
      const side = norm(cross(n, dir)), sag = [-1, 1].map(q => { const o = mad(mad(p, side, wide * q), n, wide * 1.2), h = this.cast(o, n.map(x => -x), wide * 3.4); return h ? wide * 1.2 - h.t : -wide * 0.8 })
      out.p.push(p); out.n.push(n); out.s.push(side); out.v.push(v); out.k.push(slope); out.sag.push(sag)
      // It lets go where the skin above it has nearly levelled out: the low point of a leaf, a fruit or a branch.
      if (i > 1 && g > 0.45 && slope < 0.62 && (last === null || slope < last)) { if (++turns > 1 || slope < 0.4) { end = 'lip'; break } } else turns = 0
      last = slope; if (!up && p[1] < floor + ds * 0.7) { end = 'ground'; break }
      const q = mad(p, dir, ds), h = this.cast(mad(q, n, ds * 1.6), n.map(x => -x), ds * 4.2) ?? this.cast(mad(q, n, -ds * 1.3), dir.map(x => -x), ds * 3) ?? this.nearest(q, ds * 0.9)
      if (!h || dot(h.n, n) < -0.55) { end = g > -0.35 || slope > 0.35 ? 'lip' : 'rest'; break }
      back = (h.p[1] - p[1]) * G[1] < 0 ? back + Math.abs(h.p[1] - p[1]) : Math.max(0, back - ds * 0.2); if (back > ds * 4) { end = 'rest'; break }
      p = h.p; n = norm([0, 1, 2].map(k => n[k] * 0.35 + h.n[k] * 0.65)); v = h.v; if (i === most - 1) end = 'rest'
    }
    const m = out.p.length, at = new Float32Array(m * 3), normal = new Float32Array(m * 3), side = new Float32Array(m * 3), sag = new Float32Array(m * 2)
    // One pass of smoothing: real skin has bumps finer than a trickle is wide.
    for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), keep = i === 0 || i === m - 1, w = keep ? 1 : 0.5, e = keep ? 0 : 0.25; const N = norm([0, 1, 2].map(k => out.n[i][k] * w + (out.n[a][k] + out.n[b][k]) * e)), S = norm([0, 1, 2].map(k => out.s[i][k] * w + (out.s[a][k] + out.s[b][k]) * e)); for (let k = 0; k < 3; k++) { at[i * 3 + k] = out.p[i][k] * w + (out.p[a][k] + out.p[b][k]) * e; normal[i * 3 + k] = N[k]; side[i * 3 + k] = S[k] } for (let k = 0; k < 2; k++) sag[i * 2 + k] = out.sag[i][k] * w + (out.sag[a][k] + out.sag[b][k]) * e }
    return { n: m, end, step: ds, at, normal, side, sag, wide, slope: Float32Array.from(out.k), vertex: Uint32Array.from(out.v), length: (m - 1) * ds }
  }
}

/** Closest point of a triangle to p, as [u, v, squared distance]. Ericson, Real-Time Collision Detection. */
function closest(p, P, a, b, c) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, wx = p[0] - ax, wy = p[1] - ay, wz = p[2] - az
  const d1 = ux * wx + uy * wy + uz * wz, d2 = vx * wx + vy * wy + vz * wz, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4
  let u, v; if (d1 <= 0 && d2 <= 0) u = v = 0; else if (d3 >= 0 && d4 <= d3) { u = 1; v = 0 } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3 || 1); v = 0 } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1 } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6 || 1) } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1); u = 1 - v } else { const k = 1 / (va + vb + vc || 1); u = vb * k; v = vc * k }
  const x = wx - ux * u - vx * v, y = wy - uy * u - vy * v, z = wz - uz * u - vz * v; return [u, v, x * x + y * y + z * z]
}
