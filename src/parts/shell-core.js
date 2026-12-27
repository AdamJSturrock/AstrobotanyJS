// The shell engine: sheets, the spiral sweep, spines, and colour with edges as sharp as a drawing.
//
// A shell is a tube whose mouth grows by the same factor every turn (Raup, 1966): how fast it widens, how far it slides along the axis
// and the outline of the mouth give nearly every shell there is. whorls() sweeps that mouth, out along the outside, round the lip and
// back down the inside, so every shell has a real wall and can be looked into.
//
// Pigment is a field over (time, place along the lip), as an animal lays it down (shell-pigment.js). A sheet is cut along the line where
// the field crosses zero, so an edge between two colours is a line of the mesh, not a smear between two vertices.
import { add, clamp, cross, dot, len, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { blend, tune } from '../core/color.js'

const N0 = [0, 0, 0]
/** A sheet of points: P, N flat arrays, Q three numbers a point (along u, around v, w: 0 outside, 0..1 round the lip, 1..2 down the inside), T triangles. */
export class Sheet {
  constructor(P, Q, T) { this.P = P; this.Q = Q; this.T = T; this.n = P.length / 3 }
  /** Smooth normals from the triangles; `weld` pairs of points share theirs. */
  shade(weld = []) {
    const { P, T, n } = this, N = this.N = new Array(n * 3).fill(0)
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      // Weighted so that a sliver counts for as much as its neighbour: small whorls and tight folds shade as smoothly as large ones.
      const w = 1 / Math.sqrt(Math.hypot(x, y, z) + 1e-20); for (const k of [a, b, c]) { N[k] += x * w; N[k + 1] += y * w; N[k + 2] += z * w }
    }
    for (const list of weld) { const s = [0, 0, 0]; for (const i of list) for (let k = 0; k < 3; k++) s[k] += N[i * 3 + k]; for (const i of list) for (let k = 0; k < 3; k++) N[i * 3 + k] = s[k] }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); if (l < 1e-14) { N[i * 3 + 1] = 1; continue } N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l }
    return this
  }
}

/**
 * A grid sheet. us, vs: the places of its rows and columns, or how many. pos(u, v, j, i) -> [x, y, z]. q(u, v, j) -> [u, v, w] if they differ.
 * loop: the first and last column are the same line (they keep their own v, so a pattern has no tear). flip turns it inside out.
 */
export function grid(us, vs, pos, { loop = false, flip = false, q = null, closeStart = false, closeEnd = false, bend = null } = {}) {
  const U = Array.isArray(us) ? us : Array.from({ length: us + 1 }, (_, j) => j / us), V = Array.isArray(vs) ? vs : Array.from({ length: vs + 1 }, (_, i) => i / vs), nu = U.length, nv = V.length, P = new Array(nu * nv * 3), Q = new Array(nu * nv * 3), T = []
  for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const k = (j * nv + i) * 3, p = pos(U[j], V[i], j, i), e = q ? q(U[j], V[i], j) : [U[j], V[i], 0]; P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; Q[k] = e[0]; Q[k + 1] = e[1]; Q[k + 2] = e[2] }
  const same = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-9
  for (let j = 0; j + 1 < nu; j++) for (let i = 0; i + 1 < nv; i++) {
    const a = j * nv + i, b = a + 1, c = b + nv, d = a + nv
    // Split each cell along its shorter diagonal, so ribs that cross the grid keep their crests.
    const s = (p, r) => (P[p * 3] - P[r * 3]) ** 2 + (P[p * 3 + 1] - P[r * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[r * 3 + 2]) ** 2, tris = s(a, c) <= s(b, d) ? [[a, d, c], [a, c, b]] : [[a, d, b], [d, c, b]]
    for (const [x, y, z] of tris) { if (same(x, y) || same(y, z) || same(x, z)) continue; flip ? T.push(x, z, y) : T.push(x, y, z) }
  }
  const weld = []; if (loop) for (let j = 0; j < nu; j++) weld.push([j * nv, j * nv + nv - 1])
  if (closeStart) weld.push(V.map((_, i) => i)); if (closeEnd) weld.push(V.map((_, i) => (nu - 1) * nv + i))
  const s = new Sheet(P, Q, T).shade(weld); s.nu = nu; s.nv = nv; return s
}

const EPS = 1e-4, off0 = v => Math.abs(v) < EPS ? EPS : v
/** A new point of a sheet a share t of the way from a to b; every field is read there afresh. */
function between(S, a, b, t, fs, read) {
  const { P, N, Q, X, H, C } = S, i = S.n++, n = [0, 0, 0]; for (let k = 0; k < 3; k++) { P.push(P[a * 3 + k] + (P[b * 3 + k] - P[a * 3 + k]) * t); Q.push(Q[a * 3 + k] + (Q[b * 3 + k] - Q[a * 3 + k]) * t); n[k] = N[a * 3 + k] + (N[b * 3 + k] - N[a * 3 + k]) * t }
  const l = Math.hypot(n[0], n[1], n[2]) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); for (const A of [X, H, C]) if (A) A[i] = (A[a] ?? 0) + ((A[b] ?? 0) - (A[a] ?? 0)) * t
  for (let k = 0; k < fs.length; k++) fs[k].push(off0(read[k] ? read[k](Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]) : C[i])); return i
}
const key = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a
/** Share of the triangles a pattern's edge passes through or comes near. */
const edges = (T, fs, near) => { let n = 0; for (let t = 0; t < T.length; t += 3) { const a = T[t], b = T[t + 1], c = T[t + 2]; if (fs.some(f => (f[a] > 0) !== (f[b] > 0) || (f[a] > 0) !== (f[c] > 0) || Math.min(Math.abs(f[a]), Math.abs(f[b]), Math.abs(f[c])) < near)) n++ } return n / (T.length / 3) * 1.25 }
/** Four triangles for one wherever a pattern's edge passes or comes near, so that edge is drawn twice as finely as the shell itself. */
function refine(S, T, fs, read, near) {
  const mid = new Map(), out = []
  for (let t = 0; t < T.length; t += 3) { const a = T[t], b = T[t + 1], c = T[t + 2]; if (fs.some(f => (f[a] > 0) !== (f[b] > 0) || (f[a] > 0) !== (f[c] > 0) || Math.min(Math.abs(f[a]), Math.abs(f[b]), Math.abs(f[c])) < near)) for (const [x, y] of [[a, b], [b, c], [c, a]]) mid.set(key(x, y), -1) }
  const half = (a, b) => { const k = key(a, b); let i = mid.get(k); if (i === -1) mid.set(k, i = between(S, Math.min(a, b), Math.max(a, b), 0.5, fs, read)); return i }
  for (let t = 0; t < T.length; t += 3) {
    let a = T[t], b = T[t + 1], c = T[t + 2], x = half(a, b), y = half(b, c), z = half(c, a); const n = (x !== undefined) + (y !== undefined) + (z !== undefined)
    if (n === 3) { out.push(a, x, z, x, b, y, z, y, c, x, y, z); continue } if (!n) { out.push(a, b, c); continue }
    // Its neighbours are split and it is not: turn it so that the side that stands alone comes last.
    while (n === 1 ? x === undefined : z !== undefined) { [a, b, c] = [b, c, a]; [x, y, z] = [y, z, x] }
    n === 1 ? out.push(a, x, c, x, b, c) : out.push(x, b, y, a, x, y, a, y, c)
  }
  return out
}
/** Cut every triangle along the line where field k crosses zero. tags: one number a triangle, which gets `bit` where the field is above zero. */
function cut(S, T, tags, fs, read, k, bit, seam = null) {
  const out = [], tag = [], edge = new Map(), f = fs[k], { Q } = S, at = (a, b, t) => !read[k] ? S.C[a] + (S.C[b] - S.C[a]) * t : read[k](Q[a * 3] + (Q[b * 3] - Q[a * 3]) * t, Q[a * 3 + 1] + (Q[b * 3 + 1] - Q[a * 3 + 1]) * t, Q[a * 3 + 2] + (Q[b * 3 + 2] - Q[a * 3 + 2]) * t)
  const mid = (p, q) => {
    const id = key(p, q); let i = edge.get(id); if (i !== undefined) return i
    // The field bends between two points: close in on where it really crosses.
    const a = Math.min(p, q), b = Math.max(p, q); let lo = 0, hi = 1, fl = f[a], fh = f[b], t = 0.5; for (let n = 0; n < 4; n++) { t = n === 2 ? (lo + hi) / 2 : lo + (hi - lo) * fl / (fl - fh); const v = at(a, b, t); if (v > 0 === fl > 0) { lo = t; fl = v || fl } else { hi = t; fh = v || fh } }
    edge.set(id, i = between(S, a, b, clamp(t, 0.02, 0.98), fs, read)); return i
  }
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], A = f[a] > 0, B = f[b] > 0, C = f[c] > 0, g = tags[t / 3], put = (x, y, z, up) => { out.push(x, y, z); tag.push(up ? g | bit : g) }
    if (A === B && B === C) { put(a, b, c, A); continue }
    const [x, y, z, U] = A !== B && A !== C ? [a, b, c, A] : B !== A && B !== C ? [b, c, a, B] : [c, a, b, C], m = mid(x, y), n = mid(x, z); put(x, m, n, U); put(m, y, z, !U); put(m, z, n, !U); if (seam) U ? seam.push(m, n) : seam.push(n, m)
  }
  return { T: out, tags: tag }
}

/**
 * The pieces of one shell in its own space, any size. add() them (plain: true leaves the mesh as it is along a colour edge), stand() the whole thing on the ground, write() it.
 * paint(q) sets the brush of the mesh for a point: q = { u, v, w, p, n, tone: which side of each pigment line (bits), ao, x: how far it stands out }.
 */
export class Shell {
  constructor(ctx, m) { this.ctx = ctx; this.m = m; this.pieces = []; ctx.lit = Math.max(ctx.lit, 0.62 * (ctx.genome?.world?.lit ?? 1)) } // light is what these are about: none is born dark
  add(sheet, paint, o = {}) { this.pieces.push({ sheet, paint, ...o }); return sheet }
  /** Turn it (yaw about up, tilt back, roll sideways: applied roll, tilt, yaw), rest it on the ground sunk by a share of its height, and make it fit the plant's height. */
  stand(pose = {}) {
    const want = this.ctx.by?.pose, { yaw = 0, tilt = 0, roll = 0, sunk = 0.02, fit = 1, wide = 0.62 } = typeof want === 'function' ? want(pose) : { ...pose, ...want }; if (this.ctx.cut) this.carve()
    const st = this.ctx.by?.stretch; if (st) for (const e of this.pieces) { const { P, N } = e.sheet; for (let i = 0; i < P.length; i += 3) { for (let a = 0; a < 3; a++) { P[i + a] *= st[a]; N[i + a] /= st[a] } const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l } if (e.pivot) e.pivot = e.pivot.map((x, a) => x * st[a]) } // drawn out along its own axes
    const x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1], R = v => rotate(rotate(rotate(v, z, roll), x, tilt), y, yaw), X = R(x), Y = R(y), Z = R(z), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    const turn = p => [X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2], X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2], X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]]
    for (const e of this.pieces) for (const A of [e.sheet.P, e.sheet.N]) for (let i = 0; i < A.length; i += 3) { const p = turn([A[i], A[i + 1], A[i + 2]]); A[i] = p[0]; A[i + 1] = p[1]; A[i + 2] = p[2]; if (A === e.sheet.P && !this.gone?.(e, i / 3)) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k] } }
    const h = hi[1] - lo[1], k = this.ctx.height * fit / Math.max(h * (1 - sunk), wide * Math.max(hi[0] - lo[0], hi[2] - lo[2])), c = [(lo[0] + hi[0]) / 2, lo[1] + h * sunk, (lo[2] + hi[2]) / 2], at = p => [(p[0] - c[0]) * k, (p[1] - c[1]) * k, (p[2] - c[2]) * k]
    for (const e of this.pieces) { const P = e.sheet.P; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) P[i + a] = (P[i + a] - c[a]) * k; if (e.sheet.H) for (let i = 0; i < e.sheet.H.length; i++) e.sheet.H[i] *= k; if (e.pivot) e.pivot = at(turn(e.pivot)); if (e.axis) e.axis = turn(e.axis) }
    this.size = k; this.place = p => at(turn(p)); this.turn = turn; return this
  }
  /** Work out what a saw, a blow or the sea has taken: one number a point, above 0 gone. Spines go or stay whole. */
  carve() {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], all = this.pieces; for (const e of all) if (!e.sheet.parts) { const { P } = e.sheet; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i] } }
    const f = this.ctx.cut(lo, hi); for (const e of all) { if (e.whole) continue; const S = e.sheet, C = S.C = new Array(S.n); for (let i = 0; i < S.n; i++) C[i] = off0(f([S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]])); if (S.parts) S.parts.forEach((a, k) => C.fill(C[a] > -0.02 ? 1 : -1, a, S.parts[k + 1] ?? S.n)) }
    // What is gone does not hold the rest up: the shell rests on what is left.
    this.gone = (e, i) => e.sheet.C?.[i] > 0
  }
  /** Dark where the shell crowds itself: seams, folds, the depth of the mouth. Looks along each normal through a coarse map of where shell is. */
  hollows() {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], all = this.pieces.filter(e => !e.glass && !e.airy); for (const e of all) { const P = e.sheet.P; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i] } }
    const S = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 62 || 1, dim = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / S) + 3), M = new Uint8Array(dim[0] * dim[1] * dim[2]), id = (x, y, z) => (z * dim[1] + y) * dim[0] + x
    const mark = (x, y, z) => { M[id(Math.floor((x - lo[0]) / S) + 1, Math.floor((y - lo[1]) / S) + 1, Math.floor((z - lo[2]) / S) + 1)] = 1 }
    for (const e of all) { const { P, T } = e.sheet; const C = e.sheet.C; for (let i = 0; i < P.length; i += 3) if (!C || C[i / 3] < 0) mark(P[i], P[i + 1], P[i + 2]); for (let t = 0; t < T.length; t += 3) { if (C && C[T[t]] > 0) continue; const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; mark((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) } }
    const tap = (x, y, z) => {
      x = (x - lo[0]) / S + 0.5; y = (y - lo[1]) / S + 0.5; z = (z - lo[2]) / S + 0.5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i + 1 >= dim[0] || j + 1 >= dim[1] || k + 1 >= dim[2]) return 0
      const f = x - i, g = y - j, h = z - k, a = id(i, j, k), dy = dim[0], dz = dim[0] * dim[1]; return ((M[a] * (1 - f) + M[a + 1] * f) * (1 - g) + (M[a + dy] * (1 - f) + M[a + dy + 1] * f) * g) * (1 - h) + ((M[a + dz] * (1 - f) + M[a + dz + 1] * f) * (1 - g) + (M[a + dz + dy] * (1 - f) + M[a + dz + dy + 1] * f) * g) * h
    }
    this.open = (x, y, z, a, b, c) => { let d = 0; for (const [r, w] of [[1.9, 0.3], [3.4, 0.27], [5.6, 0.22], [9, 0.16]]) d += w * tap(x + a * S * r, y + b * S * r, z + c * S * r); return 1 - d * 0.92 }
  }
  /** The broken or sawn edge of a wall: from the outside in, as thick as the wall is there. */
  edge(e, seam) {
    const { m } = this, { P, N, Q, H } = e.sheet, c = e.cutEdge ?? [0.9, 0.86, 0.8]; m.thin(true)
    for (let t = 0; t < seam.length; t += 2) {
      const a = seam[t], b = seam[t + 1]; if (Q[a * 3 + 2] > 0.001 || Q[b * 3 + 2] > 0.001) continue
      const p = [a, b].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), n = [a, b].map(i => [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]), side = norm(sub(p[1], p[0])), k = cross(side, norm(add(n[0], n[1]))), l = len(k); if (l < 0.2) continue
      const f = mul(k, 1 / l), h = [a, b].map(i => H[i]), v = [0, 1].map(i => { m.ink(mul(c, 0.82), 1).skin(0.25, 0.4, 0.1).glow().flex(0, Q[a * 3], 0); return m.v(...p[i], ...f) }), w = [0, 1].map(i => { m.ink(c, 0.95); return m.v(...mad(p[i], n[i], -h[i]), ...f) }); m.quad(v[0], v[1], w[1], w[0])
    }
  }
  write() {
    if (!this.size) this.stand(); if (this.ctx.gather) return this.ctx.gather.push(this); this.hollows()
    const { m } = this, list = m.list, fine = this.ctx.detail >= 0.3; let room = (this.limit ?? 0) - this.pieces.reduce((s, e) => s + e.sheet.T.length / 3, 0) // triangles left for finer colour edges
    for (const e of this.pieces) {
      const S = e.sheet, read = [...e.fields ?? []], own = read.length, sharp = fine || e.drop, seam = []; if (S.C) read.push(null); const gone = S.C ? 1 << own : 0, fs = read.map(f => { if (!f) return S.C.slice(); const o = new Array(S.n); for (let i = 0; i < S.n; i++) o[i] = off0(f(S.Q[i * 3], S.Q[i * 3 + 1], S.Q[i * 3 + 2])); return o })
      let T = S.T, tags; if (fine && fs.length && !e.plain) { const near = 0.35 / (S.nv ?? 100), more = this.limit ? T.length / 3 * 3 * edges(T, fs, near) : 0; if (!this.limit || room > more) { T = refine(S, T, fs, read, near); room -= more } } tags = new Array(T.length / 3).fill(0)
      if (sharp || gone) read.forEach((f, k) => { if (!sharp && f) return; const r = cut(S, T, tags, fs, read, k, 1 << k, f ? null : seam); T = r.T; tags = r.tags })
      m.at().flex(0).glow().bind(e.bind?.[0] ?? 0, e.bind?.[1] ?? 0); if (e.pivot) m.root(e.pivot, e.axis ?? [0, 1, 0], false)
      e.glass ? m.glass() : m.thin(!!e.thin)
      const from = m.n, ids = new Int32Array(S.n * (1 << fs.length)).fill(-1), { P, N, Q } = S, q = { p: null, n: null }, out = m.list
      const put = (i, tone) => {
        const key = (i << fs.length) + tone; let k = ids[key]; if (k >= 0) return k
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2]
        q.u = Q[i * 3]; q.v = Q[i * 3 + 1]; q.w = Q[i * 3 + 2]; q.p = [x, y, z]; q.n = [a, b, c]; q.i = i; q.tone = sharp ? tone : fs.reduce((s, f, j) => s | (f[i] > 0 ? 1 << j : 0), 0); q.ao = this.open(x, y, z, a, b, c) * (0.62 + 0.38 * smooth(-0.01, 0.07, y / this.ctx.height)); if (S.X) q.x = S.X[i] ?? 0
        e.paint(q); if (e.sway) m.flex(e.sway[0] * this.ctx.height, e.sway[1](q), e.sway[2] ?? 0); return ids[key] = m.v(x, y, z, a, b, c)
      }
      for (let t = 0; t < T.length; t += 3) { const g = tags[t / 3]; if ((e.drop && g & e.drop) || g & gone) continue; const a = put(T[t], g), b = put(T[t + 1], g), c = put(T[t + 2], g); out.push(a, b, c) }
      if (seam.length && S.H) this.edge(e, seam)
      if (e.role !== undefined) m.markRole(from, e.role); if (m.n > from + 1 && !e.loose) out.push(from, from, m.n - 1) // one piece, whatever the cuts made of it
    }
    m.list = list; m.thin(false).glow().at()
  }
}

/** Mouth outlines, v 0..1 round: 0 at the axis, 0.25 the foot, 0.5 the outside, 0.75 the shoulder. Unit size. */
export const MOUTHS = {
  round: () => v => { const a = TAU * v + Math.PI; return [Math.cos(a), Math.sin(a)] },
  /** tall over wide, pulled to a point at the foot (tip) and at the shoulder (top), an angle in the shoulder (keel). */
  egg: ({ tall = 1.3, tip = 0.3, top = 0.1, keel = 0, at = 0.66 } = {}) => v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a), k = keel * Math.exp(-(((v - at) / 0.045) ** 2)), d = s < 0 ? tip : top; return [c * (1 - d * s * s) * (1 + k), s * tall * (1 + d * s * s * 0.6) * (1 + k * 0.35)] },
  /** A slot: the mouth of a cone or a cowrie. */
  slot: ({ tall = 3, lean = 0.5 } = {}) => v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a); return [c * (0.62 + 0.38 * s) + lean * s, s * tall] },
}

/** The numbers of a spiral as a habit bends them: by.turns, grow, drop, off, sx, sy (the mouth, across and along), wall: times; spire above 1 a flat dome, below 1 a needle; unwind: turns of it that let go of the coil. */
function bent(o) {
  const b = o.by, x = b.sx ?? 1, y = b.sy ?? 1, k = b.spire ?? 1, q = { ...o, grow: 1 + (o.grow - 1) * (b.grow ?? 1), drop: o.drop * (b.drop ?? 1), off: o.off * (b.off ?? 1), inner: b.cut ? 99 : o.inner }
  if (x !== 1 || y !== 1) q.mouth = (v, t) => { const [a, c] = o.mouth(v, t); return [a * x, c * y] }
  if (b.wall) q.wall = typeof o.wall === 'function' ? (t, v) => o.wall(t, v) * b.wall : o.wall * b.wall
  if (k !== 1 && !o.slide && !o.place) q.slide = (t, s) => -q.drop * s ** k
  if (b.unwind && !o.place) {
    // The coil lets go: from here on the shell turns less and less and runs out along its own way.
    const turns = o.turns, t0 = 1 - Math.min(turns * 0.6, b.unwind) / turns, th = t => TAU * turns * (t - 1), S = t => q.grow ** (turns * (t - 1)) * (o.shape ? o.shape(t) : 1), Y = t => (q.slide ? q.slide(t, S(t)) : -q.drop * S(t)), at = t => { const s = S(t), c = Math.cos(th(t)), z = Math.sin(th(t)), r = q.off * s; return { o: [c * r, Y(t), z * r], x: [c, 0, z], y: [0, 1, 0], z: [-z, 0, c], s, th: th(t) } }
    const M = 160, out = [at(t0)]; let a = th(t0), p = out[0].o, end = b.unwindTo ?? 0.12; for (let i = 1; i <= M; i++) { const t = mix(t0, 1, i / M), e = smooth(0, 0.7, i / M), s = S(t), step = Math.hypot(...sub(at(t).o, at(t - (1 - t0) / M).o)); a += TAU * turns * (1 - t0) / M * mix(1, end, e); const z = [-Math.sin(a), 0, Math.cos(a)], dir = norm(add(z, [0, (b.unwindDrop ?? -0.3) * e, 0])); p = mad(p, dir, step); const x = [Math.cos(a), 0, Math.sin(a)]; out.push({ o: p, x, y: norm(cross(dir, x)), z: dir, s, th: th(t) }) }
    for (const f of out) if (dot(f.y, [0, 1, 0]) < 0) f.y = mul(f.y, -1)
    q.place = t => { if (t <= t0) return at(t); const x = (t - t0) / (1 - t0) * M, i = Math.min(M - 1, Math.floor(x)), f = x - i, A = out[i], B = out[i + 1], L = (u, v) => [mix(u[0], v[0], f), mix(u[1], v[1], f), mix(u[2], v[2], f)]; return { o: L(A.o, B.o), x: norm(L(A.x, B.x)), y: norm(L(A.y, B.y)), z: norm(L(A.z, B.z)), s: mix(A.s, B.s, f), th: mix(A.th, B.th, f) } }
  }
  return q
}

/**
 * The spiral. o:
 *   turns, grow (how many times wider after each turn), drop (slide along the axis over the radius), off (how far the mouth stands from the axis),
 *   mouth(v, t) -> [out, up] unit outline, shape(t) -> extra scale, swell(t, v, th) -> relief, outward, in units of the mouth,
 *   flare(t, v) -> [out, up, forward] added to the mouth, wall: thickness, inner: turns of inside you can look down, bead: how round the lip is,
 *   nt, nv: rows and columns, dense(t) -> more rows here, place(t) -> { o, x, y, z, s } instead of the spiral (tubes that wander), through and hollow: how much of the relief and of the flare the inside follows, single: one skin with no inside, for glass
 *   by: how a habit bends all this (see bent() above),
 * Returns the sheet with X (relief), H (how thick the wall is) and at(t, v) -> { p, n, s, th }: points to grow things on.
 */
export function whorls(o) {
  const { turns = 5, grow = 2, drop = 1.4, off = 0.9, mouth, shape = () => 1, swell = () => 0, flare = null, wall = 0.05, inner = 0.8, bead = 0.6, nt = 300, nv = 120, dense = () => 1, place = null, from = 0, slide = null, even = 0.5, spread = null, through = 0.2, hollow = 1 } = o.by ? bent(o) : o
  const spiral = t => { const th = TAU * turns * (t - 1), s = grow ** (turns * (t - 1)) * shape(t), c = Math.cos(th), k = Math.sin(th), x = [c, 0, k], r = off * s, y = slide ? slide(t, s) : -drop * s; return { o: [c * r, y, k * r], x, y: [0, 1, 0], z: [-k, 0, c], s, th } }, at0 = place ?? spiral
  const N = 400, W = [0], thick = []; for (let i = 0; i < N; i++) { const t = mix(from, 1, (i + 0.5) / N), s = at0(t).s; W.push(W[i] + s ** even * dense(t)) }
  const T = []; for (let j = 0, i = 0; j <= nt; j++) { const w = j / nt * W[N]; while (i < N - 1 && W[i + 1] < w) i++; T.push(mix(from, 1, (i + (w - W[i]) / (W[i + 1] - W[i])) / N)) }
  const lip = 5, ni = Math.max(6, Math.round(nt * (o.by?.cut ? 0.75 : o.innerRows ?? 0.32))), span = Math.min(0.9, inner / turns)
  const rows = [{ t: T[0], h: 0, w: 0, cap: 1 }, ...T.map(t => ({ t, h: 0, w: 0 }))]
  if (!o.single) for (let i = 1; i < lip; i++) { const a = i / lip * Math.PI; rows.push({ t: 1, h: (1 - Math.cos(a)) / 2, w: i / lip, push: Math.sin(a) * bead }) }
  if (!o.single) { for (let i = 0; i <= ni; i++) { const d = (i / ni) ** 1.35; rows.push({ t: 1 - span * d, h: 1, w: 1 + d }) } rows.push({ t: 1 - span, h: 1, w: 2, cap: 1 }) }
  const V = spread ? spread(nv) : Array.from({ length: nv + 1 }, (_, i) => i / nv), X = [], frames = new Map()
  const point = (t, v, h = 0, push = 0, cap = 0, keep = null) => {
    let f = frames.get(t); if (!f) frames.set(t, f = at0(t)); if (cap) return mad(f.o, f.z, 0)
    const [a, b] = mouth(v % 1, t), l = Math.hypot(a, b) || 1, wl = typeof wall === 'function' ? wall(t, v) : wall, rel = swell(t, v % 1, f.th); if (keep) keep.push(rel)
    if (keep) thick.push(wl * f.s); let k = 1 + rel * (1 - h * (1 - through)) / l - wl * h / l, A = a * k, B = b * k, C = push * wl; if (flare) { const e = flare(t, v % 1), q = 1 - h * (1 - hollow); A += e[0] * q; B += e[1] * q; C += e[2] * q }
    const s = f.s; return [f.o[0] + (f.x[0] * A + f.y[0] * B + f.z[0] * C) * s, f.o[1] + (f.x[1] * A + f.y[1] * B + f.z[1] * C) * s, f.o[2] + (f.x[2] * A + f.y[2] * B + f.z[2] * C) * s]
  }
  const S = grid(rows.map((_, j) => j), V, (u, v, j) => { const r = rows[j]; if (r.cap) { X.push(0); thick.push(0); return point(r.t, v, r.h, 0, 1) } return point(r.t, v, r.h, r.push ?? 0, 0, X) }, { loop: true, q: (u, v, j) => [rows[j].t, v, rows[j].w], closeStart: true, closeEnd: !o.single, flip: !o.flip })
  S.X = X; S.H = thick
  S.at = (t, v) => { const e = 1e-3, p = point(t, v), n = norm(cross(sub(point(t, v + e), point(t, v - e + 1)), sub(point(Math.min(1, t + e), v), point(t - e, v)))), f = frames.get(t); return { p, n: o.flip ? mul(n, -1) : n, s: f.s, z: f.z, x: f.x, y: f.y, o: f.o, th: f.th } }
  S.frame = at0; return S
}

/**
 * A spine: grown as an open gutter, wide where it leaves the shell. p, d: foot and direction; len, r; curl: bend towards `to`; gutter 0..1;
 * leaf: 0 round .. 1 a crisp frond with a frilled edge.
 */
export function spine(p, d, length, r, { to = [0, 1, 0], curl = 0.3, gutter = 0.4, side = null, leaf = 0, sides = 9, rows = 12, frill = 5, blunt = 0, twist = 0, foot = 2.2, seed = 0 } = {}) {
  d = norm(d); let s = norm(sub(side ?? to, mul(d, dot(side ?? to, d)))); if (len(s) < 0.5) s = norm(cross(d, [0.3, 0.8, 0.5])); const fr = []; let o = mad(p, d, -r * 0.9), dir = d
  for (let j = 0; j <= rows; j++) { const f = j / rows, x = cross(s, dir); fr.push({ o, x, y: dir, z: s, f }); const nd = norm(mad(dir, to, curl / rows * (0.4 + 1.2 * f))); const ax = cross(dir, nd), l = len(ax); if (l > 1e-6) s = norm(rotate(s, mul(ax, 1 / l), Math.atan2(l, dot(dir, nd)))); if (twist) s = rotate(s, nd, twist / rows); dir = nd; o = mad(o, dir, length / rows) }
  return grid(rows, sides, (u, v, j) => {
    const { o, x, z, f } = fr[j], taper = blunt ? Math.sqrt(Math.max(0, 1 - f ** 5)) * mix(1, 0.8, f) : (1 - f) ** 0.8, R = r * taper * (1 + foot * (1 - f) ** 7) * (leaf ? 1 + leaf * 1.6 * Math.sin(Math.min(1, f * 1.25) * Math.PI) ** 1.2 : 1), a = v * TAU, groove = 1 - gutter * Math.exp(-(((v - 0.5) / 0.13) ** 2)) * 0.9, fl = leaf ? 1 + leaf * 0.34 * Math.sin(f * frill * TAU + seed) * Math.abs(Math.cos(a)) ** 3 : 1, c = Math.sin(a) * R * fl, e = Math.cos(a) * R * groove * (leaf ? mix(1, 0.3, leaf * smooth(0.02, 0.25, f)) : 1)
    return [o[0] + x[0] * c + z[0] * e, o[1] + x[1] * c + z[1] * e, o[2] + x[2] * c + z[2] * e]
  }, { loop: true, closeEnd: !blunt })
}
/** Join sheets into one, so a hundred spines are one piece. */
export function merge(list) {
  const P = [], N = [], Q = [], T = [], parts = []; for (const s of list) { const b = P.length / 3; parts.push(b); for (const x of s.P) P.push(x); for (const x of s.N) N.push(x); for (const x of s.Q) Q.push(x); for (const x of s.T) T.push(x + b) }
  const o = new Sheet(P, Q, T); o.N = N; o.parts = parts; return o
}
/** A ball or a drop. */
export const pearl = (c, r, { n = 26, squash = 1, wob = 0, seed = 0 } = {}) => grid(Math.max(6, Math.round(n * 0.6)), n, (u, v) => { const a = v * TAU, b = u * Math.PI, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = r * (1 + (wob ? wob * noise(d[0] * 1.7 + seed, d[1] * 1.7, d[2] * 1.7) : 0)); return [c[0] + d[0] * k, c[1] + d[1] * k * squash, c[2] + d[2] * k] }, { loop: true, closeStart: true, closeEnd: true, flip: true })

/** Growth lines: fine, uneven, darker where growth stopped. 0..1, for shading along time t. */
export const growth = (t, k = 60, seed = 0) => { const a = fbm(t * k + seed, 3.1, seed, 3), b = noise(t * k * 0.23 + seed, 9.7, 1); return clamp(0.5 + a * 0.75 + (b > 0.35 ? -(b - 0.35) * 1.4 : 0)) }
/** Mother-of-pearl: the colour of a film whose thickness wanders, over a pale ground. k 0 porcelain .. 1 rainbow. */
export function nacreOf(ctx, k = ctx.g.nacre ?? 0.7) {
  const { pal } = ctx, pale = blend(pal.tip, [0.93, 0.9, 0.87], 0.55), a = blend(pale, tune(pal.glow, 0.02, 0.9), 0.42 * k), b = blend(pale, tune(pal.glow2, 0.02, 0.95), 0.44 * k), c = blend(pale, tune(pal.disc, 0.06, 1.1), 0.4 * k)
  return (p, s = 1, extra = 0) => { const f = (fbm(p[0] * 3.4 / s, p[1] * 3.4 / s, p[2] * 3.4 / s, 2) * 1.7 + extra + 9) % 1, g = f * 3, i = Math.floor(g), h = smooth(0, 1, g - i), S = [a, b, c]; return [0, 1, 2].map(j => mix(S[i % 3][j], S[(i + 1) % 3][j], h)) }
}
export { add, blend, clamp, cross, dot, fbm, len, mad, mix, mul, N0, noise, norm, rotate, smooth, sub, TAU, tune }
