// A knife. Solids that can be cut by any planes and are truly three-dimensional inside: chambers with walls, seeds in sockets,
// flesh with relief. No three.js, no plants: src/parts/larder.js grows fruit with it, and anything else may.
//
//   shape = solid({ outline, core, section, relief, bend })     the body: spokes from a core line to a skin
//   fruit = carve(shape, { cavity, flesh, wall, skin, seeds, gel }, { detail, seed })
//   piece = fruit.piece(planes)                                 planes: [[nx, ny, nz, d], ...] keeps every p with n.p >= d
//   fruit.pieces([planes, planes, ...])                          pieces that stay together: a fifth number, 1, marks a plane between two
//                                                               of them as no cut at all (no face, no lip, and chambers run through)
//
// 1. The solid. P(u, t, s) = C(t) + s (S(u, t) - C(t)): u 0..1 round, t 0 foot .. 1 crown, s 0 core .. 1 skin. S is an outline [r, y]
//    turned round the y axis, its radius times section(u, t) (lobes, star, square, twist), pushed out by relief(u, t) (ribs, warts).
//    All of it may then be bent into an arc. shape.look(p, q) goes the other way: q = { x, y, z (before the bend), u, t, s, e }, e the
//    distance to the skin. So the inside is written as plain functions of a point, with no idea where the knife will go, and the two
//    sides of a cut always match.
// 2. A cut face: the skin's own outline in the plane, filled with an even lattice. The lattice is moved onto the outline, onto the
//    other planes and onto the rim of every chamber, so all of these are clean lines, then made finer where colour changes.
// 3. Chambers: from the holes in the cut faces a flood runs through the empty space, and only what it reaches gets walls (a net of
//    quads on cavity = 0). What the knife did not open costs nothing. Walls are real surfaces and are clipped by the planes like the
//    skin is, so chambers may run right through a slice.
// 4. seeds: things with a centre { p, r, ... }. Each has a snug socket in the flesh. A piece holds those whose centre it holds, and
//    draws those the knife or the flood reached: the seed stands out of one half, its empty socket is in the other.
import { noise } from './noise.js'
const { min, max, abs, sqrt, floor, ceil, hypot, cos, sin, atan2, round } = Math, TAU = Math.PI * 2

/** Growable vertices: position, normal, colour, occlusion, glow (rgb, amount), soft, gloss, pearl, along. Colours in linear light. */
export const W = 18
export class Soup {
  constructor(cap = 2048) { this.a = new Float32Array(cap * W); this.n = 0; this.tris = [] }
  add() { if ((this.n + 1) * W > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b } return this.n++ }
  /** o: a paint (see Paint). */
  put(x, y, z, nx, ny, nz, o) {
    const i = this.add(), a = this.a, j = i * W; a[j] = x; a[j + 1] = y; a[j + 2] = z; a[j + 3] = nx; a[j + 4] = ny; a[j + 5] = nz
    a[j + 6] = o.r; a[j + 7] = o.g; a[j + 8] = o.b; a[j + 9] = o.ao; a[j + 10] = o.gr; a[j + 11] = o.gg; a[j + 12] = o.gb; a[j + 13] = o.ga; a[j + 14] = o.soft; a[j + 15] = o.gloss; a[j + 16] = o.pearl; a[j + 17] = o.along; return i
  }
  /** A point a share k of the way from i to j. */
  between(i, j, k) { const n = this.add(), a = this.a; for (let c = 0; c < W; c++) a[n * W + c] = a[i * W + c] + (a[j * W + c] - a[i * W + c]) * k; const q = n * W, l = hypot(a[q + 3], a[q + 4], a[q + 5]); if (l > 1e-4) { a[q + 3] /= l; a[q + 4] /= l; a[q + 5] /= l } else { a[q + 3] = a[i * W + 3]; a[q + 4] = a[i * W + 4]; a[q + 5] = a[i * W + 5] } return n }
  /** Normals from the triangles. Existing ones are kept where a point has no triangle. */
  shade(from = 0) {
    const a = this.a, T = this.tris, N = new Float64Array((this.n - from) * 3)
    for (let t = 0; t < T.length; t += 3) {
      const A = T[t], B = T[t + 1], C = T[t + 2]; if (A < from) continue; const i = A * W, j = B * W, k = C * W, ux = a[j] - a[i], uy = a[j + 1] - a[i + 1], uz = a[j + 2] - a[i + 2], vx = a[k] - a[i], vy = a[k + 1] - a[i + 1], vz = a[k + 2] - a[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      for (const v of [A, B, C]) { const m = (v - from) * 3; N[m] += x; N[m + 1] += y; N[m + 2] += z }
    }
    for (let i = from; i < this.n; i++) { const m = (i - from) * 3, l = hypot(N[m], N[m + 1], N[m + 2]); if (l > 1e-14) for (let c = 0; c < 3; c++) a[i * W + 3 + c] = N[m + c] / l }
    return this
  }
}
/** What flesh(), wall() and skin() fill in. h: relief in units, towards the eye. */
export class Paint {
  constructor() { this.set([1, 1, 1]) }
  set(c, soft = 0.5, gloss = 0.5) { this.r = c[0]; this.g = c[1]; this.b = c[2]; this.ao = 1; this.gr = this.gg = this.gb = this.ga = 0; this.soft = soft; this.gloss = gloss; this.pearl = 0; this.h = 0; this.along = 0; return this }
  /** Towards another colour. */
  to(c, k) { k = k < 0 ? 0 : k > 1 ? 1 : k; this.r += (c[0] - this.r) * k; this.g += (c[1] - this.g) * k; this.b += (c[2] - this.b) * k; return this }
  light(k) { this.r *= k; this.g *= k; this.b *= k; return this }
  /** More light of its own; the strongest colour wins. */
  glow(c, k) { if (k <= 0.004) return this; const f = k / (k + this.ga); this.gr += (c[0] - this.gr) * f; this.gg += (c[1] - this.gg) * f; this.gb += (c[2] - this.gb) * f; this.ga = min(1, max(this.ga, k)); return this }
}
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/**
 * A solid. outline: [[r, y], ...] foot to crown, r 0 at both ends. core: [y0, y1] of the line the spokes leave from; every spoke must
 * meet the outline once. section(u, t): times the radius (1). relief(u, t): out along the spoke, in units (0). bend: arc of the axis,
 * 1 / its radius, towards +x (keep it under 1 / the greatest radius).
 */
export function solid({ outline, core, section = null, relief = null, bend = 0 }) {
  const N = 256, pts = [], m = outline.length - 1
  for (let i = 0; i <= 1200; i++) { const f = min(i / 1200 * m, m - 1e-6), k = floor(f), t = f - k, g = j => outline[max(0, min(m, j))], a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2); pts.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const R = new Float64Array(N + 1), Y = new Float64Array(N + 1), C = new Float64Array(N + 1), S = new Float64Array(N + 1), E = new Float64Array(N + 1)
  for (let i = 0, k = 0; i <= N; i++) { const want = i / N * L[L.length - 1]; while (k < L.length - 2 && L[k + 1] < want) k++; const f = min(1, (want - L[k]) / (L[k + 1] - L[k] || 1)); R[i] = max(0, pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f); Y[i] = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f }
  R[0] = R[N] = 0
  for (let i = 0; i <= N; i++) C[i] = core[0] + (core[1] - core[0]) * i / N
  for (let i = 0; i <= N; i++) { S[i] = hypot(R[i], Y[i] - C[i]); const a = max(0, i - 1), b = min(N, i + 1), dr = R[b] - R[a], dy = Y[b] - Y[a], l = hypot(dr, dy) || 1; E[i] = max(0.25, abs(R[i] * dy - (Y[i] - C[i]) * dr) / l / (S[i] || 1)) }
  const read = (T, t) => { const f = min(1, max(0, t)) * N, i = min(N - 1, floor(f)); return T[i] + (T[i + 1] - T[i]) * (f - i) }
  const rMax = R.reduce((a, b) => max(a, b)), yLo = Y.reduce((a, b) => min(a, b)), yHi = Y.reduce((a, b) => max(a, b))
  // (t, s) of a point in the half plane of the outline, before section.
  const NR = 80, NY = 128, r1 = rMax * 1.3, y0 = yLo - 0.12 * (yHi - yLo), y1 = yHi + 0.12 * (yHi - yLo), TT = new Float32Array((NR + 1) * (NY + 1)), SS = new Float32Array(TT.length)
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NR; i++) {
    const r = i / NR * r1, y = y0 + (y1 - y0) * j / NY; let lo = 0, hi = N; while (hi - lo > 1) { const k = (lo + hi) >> 1; if ((y - C[k]) * R[k] - r * (Y[k] - C[k]) > 0) lo = k; else hi = k }
    const f = k => (y - C[k]) * R[k] - r * (Y[k] - C[k]), a = f(lo), b = f(hi), g = a > 0 && b < 0 ? a / (a - b) : a <= 0 ? 0 : 1, t = (lo + g) / N; TT[j * (NR + 1) + i] = t; SS[j * (NR + 1) + i] = hypot(r, y - read(C, t)) / max(1e-6, read(S, t))
  }
  const KU = 240, KT = 64, K = section ? new Float32Array((KU + 1) * (KT + 1)) : null; if (K) for (let j = 0; j <= KT; j++) for (let i = 0; i <= KU; i++) K[j * (KU + 1) + i] = section(i / KU, j / KT)
  const kAt = (u, t) => { const f = u * KU, g = t * KT, i = min(KU - 1, f | 0), j = min(KT - 1, g | 0), a = f - i, b = g - j, n = j * (KU + 1) + i, o = n + KU + 1; return (K[n] * (1 - a) + K[n + 1] * a) * (1 - b) + (K[o] * (1 - a) + K[o + 1] * a) * b }
  let gt = 0, gs = 0; const find = (r, y) => { const f = min(NR - 1e-6, r / r1 * NR), g = min(NY - 1e-6, max(0, (y - y0) / (y1 - y0) * NY)), i = f | 0, j = g | 0, a = f - i, b = g - j, n = j * (NR + 1) + i, o = n + NR + 1, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b; gt = TT[n] * w0 + TT[n + 1] * w1 + TT[o] * w2 + TT[o + 1] * w3; gs = SS[n] * w0 + SS[n + 1] * w1 + SS[o] * w2 + SS[o + 1] * w3; if (r > r1) gs *= r / r1 }
  const arc = bend ? 1 / bend : 0
  const shape = {
    rMax, yLo, yHi, bend, long: yHi - yLo, size: max(rMax, (yHi - yLo) / 2), relief,
    /** Outline radius and height, and the core's height, at t. */ radius: t => read(R, t), height: t => read(Y, t), coreAt: t => read(C, t),
    /** A point before the bend -> where it is. */ bow(p) { if (!arc) return [p[0], p[1], p[2]]; const a = p[1] * bend, d = arc - p[0]; return [arc - d * cos(a), d * sin(a), p[2]] },
    /** A direction at p, likewise. */ turn(p, v) { if (!arc) return v; const a = p[1] * bend, c = cos(a), s = sin(a); return [v[0] * c + v[1] * s, v[1] * c - v[0] * s, v[2]] },
    /** The skin at u, t (s: a share of the way out; more relief h), before the bend. */
    at(u, t, s = 1, h = relief ? relief(u, t) : 0) { const a = u * TAU, k = section ? section(u - floor(u), t) : 1, r = read(R, t) * k, c = read(C, t), y = read(Y, t) - c, l = hypot(r, y) || 1, f = s * (1 + h / l); return [r * f * cos(a), c + y * f, r * f * sin(a)] },
    skin(u, t, h) { return shape.bow(shape.at(u, t, 1, h)) },
    /** p (as it is, bent) -> q. */
    look(p, q) { let x = p[0], y = p[1]; if (arc) { const dx = arc - x; x = arc - hypot(dx, y) * (arc > 0 ? 1 : -1); y = atan2(p[1] * (arc > 0 ? 1 : -1), dx * (arc > 0 ? 1 : -1)) * arc } return shape.lie(x, y, p[2], q) },
    /** The same for a point before the bend. */
    lie(x, y, z, q) {
      const r = hypot(x, z); let u = atan2(z, x) / TAU; if (u < 0) u += 1; let k = 1; find(r, y)
      if (K) { k = kAt(u, gt); find(r / k, y); k = kAt(u, gt); find(r / k, y) }
      q.x = x; q.y = y; q.z = z; q.u = u; q.t = gt; q.s = gs; const f = gt * N, i = min(N - 1, f | 0), a = f - i; q.r = r; q.e = (1 - gs) * hypot((R[i] + (R[i + 1] - R[i]) * a) * k, Y[i] + (Y[i + 1] - Y[i]) * a - C[i] - (C[i + 1] - C[i]) * a) * (E[i] + (E[i + 1] - E[i]) * a); return q
    },
  }
  return shape
}

/** Halve the edges want() names, in every triangle that has them. */
const halve = (tris, want, make) => {
  const cut = new Map(), out = [], mid = (i, j) => { const l = min(i, j), g = max(i, j), key = l * 4194304 + g; let v = cut.get(key); if (v === undefined) cut.set(key, v = want(l, g) ? make(l, g) : -1); return v }
  for (let t = 0; t < tris.length; t += 3) {
    const A = tris[t], B = tris[t + 1], C = tris[t + 2], ab = mid(A, B), bc = mid(B, C), ca = mid(C, A), n = (ab >= 0) + (bc >= 0) + (ca >= 0); if (!n) { out.push(A, B, C); continue }
    if (n === 3) { out.push(A, ab, ca, ab, B, bc, ca, bc, C, ab, bc, ca); continue }
    if (n === 1) { ab >= 0 ? out.push(A, ab, C, ab, B, C) : bc >= 0 ? out.push(B, bc, A, bc, C, A) : out.push(C, ca, B, ca, A, B); continue }
    if (ab < 0) out.push(C, ca, bc, ca, A, bc, A, B, bc); else if (bc < 0) out.push(A, ab, ca, ab, B, ca, B, C, ca); else out.push(B, bc, ab, bc, C, ab, C, A, ab)
  }
  return out
}

/** Two planes are one knife stroke if they are the same plane, whichever side they keep: both halves then share its lattice. */
const stroke = pl => { const [x, y, z, d] = pl, flip = abs(x) > 1e-9 ? x < 0 : abs(y) > 1e-9 ? y < 0 : z < 0, k = flip ? -1 : 1; return { n: [x * k, y * k, z * k], d: d * k, key: [x * k, y * k, z * k, d * k].map(v => v.toFixed(6)).join() } }

/**
 * inside: { cavity(p, q) signed distance to empty space, below 0 inside it; flesh(q, o) and wall(q, o, dir) paint a cut face and a
 * chamber's wall; skin(u, t, q, o) paints the skin; seeds: [{ p (before the bend), r, axis, long }], each given a socket unless free;
 * rind: how near the skin a chamber may come; gel: { paint(q, o, deep), over(q) } a clear cap over the chambers }
 */
export function carve(shape, inside, { detail = 1, faces = 1 } = {}) {
  const fine = sqrt(max(0.04, detail)), U = shape.size, q = {}, o = new Paint(), rind = inside.rind ?? 0.05, seeds = inside.seeds ?? []
  // Seeds by place, so that a point only asks the few near it.
  const cell = max(0.06, ...seeds.map(s => s.r * max(1, s.long ?? 1))) * 1.15, bins = new Map(), bin = (x, y, z) => (floor(x / cell) + 512) * 1048576 + (floor(y / cell) + 512) * 1024 + floor(z / cell) + 512
  for (const s of seeds) { if (s.free) continue; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const b = bin(s.p[0] + i * cell, s.p[1] + j * cell, s.p[2] + k * cell), l = bins.get(b); l ? l.push(s) : bins.set(b, [s]) } }
  const socket = q => {
    const l = bins.size && bins.get(bin(q.x, q.y, q.z)); if (!l) return 9; let best = 9
    for (const s of l) { const x = q.x - s.p[0], y = q.y - s.p[1], z = q.z - s.p[2]; let d; if (s.long) { const h = x * s.axis[0] + y * s.axis[1] + z * s.axis[2], w = sqrt(max(0, x * x + y * y + z * z - h * h)); d = (hypot(w, h / s.long) - s.r) } else d = sqrt(x * x + y * y + z * z) - s.r; if (d < best) best = d }
    return best - (inside.slack ?? 0.012)
  }
  /** Signed distance to empty space at p; fills q. */
  const empty = p => { shape.look(p, q); let c = inside.cavity ? inside.cavity(p, q) : 9; const s = socket(q); if (s < c) c = s; const r = rind - q.e; return r > c ? r : c }

  // The skin, whole: a closed grid.
  const nu = max(28, round((inside.nu ?? 168) * fine * min(1.15, max(0.6, shape.rMax / U)))), nv = max(18, round(nu * 0.62 * min(2.1, max(0.8, shape.long / shape.rMax / 2)))), skin = new Soup(nu * (nv + 1) + 8)
  {
    const P = new Float64Array(nu * (nv + 1) * 3), H = new Float64Array(nu * (nv + 1))
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const u = i / nu, t = j / nv, h = shape.relief ? shape.relief(u, t) : 0, p = shape.skin(u, t, h), k = j * nu + i; H[k] = h; P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2] }
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const k = j * nu + i; o.set([1, 1, 1]); shape.look([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], q); q.u = i / nu; q.t = j / nv; q.s = 1; q.e = 0; q.h = H[k]; inside.skin(q, o); o.along = 0.3 + 0.4 * q.t; skin.put(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], 0, j ? 1 : -1, 0, o) }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, c = b + nu, d = a + nu; if (!j) skin.tris.push(0, d, c); else if (j === nv - 1) skin.tris.push(a, nv * nu, b); else skin.tris.push(a, c, b, a, d, c) } // one point at each pole, so the skin is closed
    // Finer where its colour changes, so that markings have clean edges and not the steps of the grid.
    const uv = new Map(), place = i => uv.get(i) ?? [(i % nu) / nu, floor(i / nu) / nv], pole = i => i < nu || (i >= nv * nu && i < (nv + 1) * nu), a = () => skin.a, step = (i, j) => { let s = 0; for (let c = 6; c < 9; c++) s += abs(sqrt(a()[i * W + c]) - sqrt(a()[j * W + c])); return s + 0.6 * abs(a()[i * W + 13] - a()[j * W + 13]) }, wide = (i, j) => hypot(a()[i * W] - a()[j * W], a()[i * W + 1] - a()[j * W + 1], a()[i * W + 2] - a()[j * W + 2])
    let room = skin.tris.length / 3 * (inside.sharpen ?? 0.3); for (let pass = 0; pass < 2 && detail > 0.25; pass++) {
      const score = new Map(), T = skin.tris; for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const i = T[t + k], j = T[t + (k + 1) % 3], key = min(i, j) * 4194304 + max(i, j); if (!score.has(key)) score.set(key, pole(i) || pole(j) || wide(i, j) < 0.009 * U / fine ? 0 : max(0, step(i, j) - 0.1)) }
      const all = [...score.values()].filter(v => v > 0); if (!all.length || room < 50) break; let from = 0; const most = room / 2.2 * (pass ? 1 : 0.6); if (all.length > most) { all.sort((x, y) => y - x); from = all[floor(most)] }
      skin.tris = halve(T, (i, j) => score.get(i * 4194304 + j) > from, (i, j) => { room -= 2; const [u0, t0] = place(i), [u1, t1] = place(j), d = u1 - u0, u = (u0 + (d - round(d)) / 2 + 1) % 1, t = (t0 + t1) / 2, h = shape.relief ? shape.relief(u, t) : 0, p = shape.skin(u, t, h); o.set([1, 1, 1]); shape.look(p, q); q.u = u; q.t = t; q.s = 1; q.e = 0; q.h = h; inside.skin(q, o); o.along = 0.3 + 0.4 * t; const v = skin.put(p[0], p[1], p[2], 0, 1, 0, o); uv.set(v, [u, t]); return v })
    }
    skin.shade()
    for (const j of [0, nv]) { let x = 0, y = 0, z = 0; const near = j ? nv - 1 : 1; for (let i = 0; i < nu; i++) { const k = (near * nu + i) * W; x += skin.a[k + 3]; y += skin.a[k + 4]; z += skin.a[k + 5] } const l = hypot(x, y, z) || 1; for (let i = 0; i < nu; i++) { const k = (j * nu + i) * W; skin.a[k + 3] = x / l; skin.a[k + 4] = y / l; skin.a[k + 5] = z / l } }
  }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < skin.n; i++) for (let c = 0; c < 3; c++) { const v = skin.a[i * W + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v }

  /** Keep what lies in front of the planes. */
  const clip = (S, tris, planes) => {
    for (const [x, y, z, d] of planes) {
      const D = new Float64Array(S.n), a = S.a; let any = false; for (let i = 0; i < S.n; i++) { const v = a[i * W] * x + a[i * W + 1] * y + a[i * W + 2] * z - d; D[i] = abs(v) < 1e-7 ? 1e-7 : v; if (v < 0) any = true }
      if (!any) continue; const out = [], cut = new Map(), n0 = S.n, mid = (i, j) => { const l = min(i, j), h = max(i, j), key = l * n0 + h; let v = cut.get(key); if (v === undefined) cut.set(key, v = S.between(l, h, D[l] / (D[l] - D[h]))); return v }
      for (let t = 0; t < tris.length; t += 3) {
        const A = tris[t], B = tris[t + 1], C = tris[t + 2], a = D[A] > 0, b = D[B] > 0, c = D[C] > 0, n = a + b + c; if (n === 3) { out.push(A, B, C); continue } if (!n) continue
        const [i, j, k] = n === 1 ? a ? [A, B, C] : b ? [B, C, A] : [C, A, B] : !a ? [A, B, C] : !b ? [B, C, A] : [C, A, B], ij = mid(i, j), ik = mid(i, k); n === 1 ? out.push(i, ij, ik) : out.push(ij, j, k, ij, k, ik)
      }
      tris = out
    }
    return tris
  }

  /** The skin's outline in a plane: closed loops of [x, y] in the plane, and the skin's points there. */
  const loops = (n, d, ax, ay) => {
    const a = skin.a, D = new Float64Array(skin.n), next = new Map(), at = new Map(), T = skin.tris; for (let i = 0; i < skin.n; i++) { const v = a[i * W] * n[0] + a[i * W + 1] * n[1] + a[i * W + 2] * n[2] - d; D[i] = abs(v) < 1e-7 ? 1e-7 : v }
    const edge = (i, j) => { const l = min(i, j), h = max(i, j), key = l * skin.n + h; if (!at.has(key)) { const k = D[l] / (D[l] - D[h]), g = c => a[l * W + c] + (a[h * W + c] - a[l * W + c]) * k, p = [g(0), g(1), g(2)]; at.set(key, { p, n: [g(3), g(4), g(5)], c: [g(6), g(7), g(8)], x: p[0] * ax[0] + p[1] * ax[1] + p[2] * ax[2], y: p[0] * ay[0] + p[1] * ay[1] + p[2] * ay[2] }) } return key }
    for (let t = 0; t < T.length; t += 3) { const A = T[t], B = T[t + 1], C = T[t + 2], a = D[A] > 0, b = D[B] > 0, c = D[C] > 0; if (a === b && b === c) continue; const [i, j, k] = b === c ? [A, B, C] : a === c ? [B, C, A] : [C, A, B], e = edge(i, j), f = edge(i, k); D[i] > 0 ? next.set(e, f) : next.set(f, e) }
    const out = [], done = new Set(); for (const s of next.keys()) { if (done.has(s)) continue; const l = []; let k = s; while (k !== undefined && !done.has(k)) { done.add(k); l.push(at.get(k)); k = next.get(k) } if (l.length > 5) out.push(l) }
    return out
  }

  // One knife stroke: the flat face, painted, shared by both sides of the cut.
  const strokes = new Map(), face = pl => {
    const st = stroke(pl); if (strokes.has(st.key)) return strokes.get(st.key)
    const { n, d } = st, ax = (() => { const v = abs(n[1]) < 0.95 ? [n[2], 0, -n[0]] : [1 - n[0] * n[0], -n[0] * n[1], -n[0] * n[2]], l = hypot(...v); return v.map(c => c / l) })(), ay = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]]
    const L = loops(n, d, ax, ay), p = [0, 0, 0], real = (x, y) => { for (let c = 0; c < 3; c++) p[c] = n[c] * d + ax[c] * x + ay[c] * y; return p }
    const X = [], Y = [], V = [], fix = [], add = (x, y, v = 0, f = 0) => { X.push(x); Y.push(y); V.push(v); fix.push(f); return X.length - 1 }, res = { n, d, ax, ay, loops: L, X, Y, tris: [], open: [], C: [], real }
    strokes.set(st.key, res); if (!L.length) return res
    let x0 = 9, x1 = -9, yy0 = 9, yy1 = -9; for (const l of L) for (const v of l) { x0 = min(x0, v.x); x1 = max(x1, v.x); yy0 = min(yy0, v.y); yy1 = max(yy1, v.y) }
    let area = 0; for (const l of L) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; area += (a.x * b.y - b.x * a.y) / 2 }
    // Lattice: rows of even triangles, coarse here, finer below where something happens.
    const h = max(sqrt(abs(area) * faces) / (88 * fine), U * 0.012), hy = h * 0.8660254, ox = round(x0 / h) - 2, oy = round(yy0 / hy) - 2, NX = ceil((x1 - x0) / h) + 6, NY = ceil((yy1 - yy0) / hy) + 5, gx = (i, j) => (ox + i + ((oy + j) & 1) * 0.5) * h, gy = j => (oy + j) * hy
    const near = new Float32Array(NX * NY).fill(h * 1.5), px = new Float32Array(NX * NY), py = new Float32Array(NX * NY), ins = new Uint8Array(NX * NY)
    for (const l of L) for (let i = 0; i < l.length; i++) {
      const a = l[i], b = l[(i + 1) % l.length], dx = b.x - a.x, dy = b.y - a.y, ll = dx * dx + dy * dy || 1e-12, j0 = max(0, floor((min(a.y, b.y) - h * 1.5) / hy) - oy), j1 = min(NY - 1, ceil((max(a.y, b.y) + h * 1.5) / hy) - oy)
      for (let j = j0; j <= j1; j++) { const s = ox + ((oy + j) & 1) * 0.5, i0 = max(0, floor((min(a.x, b.x) - h * 1.5) / h - s)), i1 = min(NX - 1, ceil((max(a.x, b.x) + h * 1.5) / h - s)), y = gy(j); for (let i = i0; i <= i1; i++) { const x = gx(i, j), k = min(1, max(0, ((x - a.x) * dx + (y - a.y) * dy) / ll)), cx = a.x + dx * k, cy = a.y + dy * k, m = hypot(x - cx, y - cy), g = j * NX + i; if (m < near[g]) { near[g] = m; px[g] = cx; py[g] = cy } } }
      // Crossings of each row, for inside and outside.
      const lo = min(a.y, b.y), hi = max(a.y, b.y); for (let j = max(0, ceil(lo / hy) - oy); j < NY && gy(j) < hi; j++) { const y = gy(j); if (y < lo) continue; const x = a.x + (y - a.y) / (b.y - a.y) * dx, i = max(0, ceil(x / h - ox - ((oy + j) & 1) * 0.5)); if (i < NX) ins[j * NX + i] ^= 1 }
    }
    for (let j = 0; j < NY; j++) for (let i = 1; i < NX; i++) ins[j * NX + i] ^= ins[j * NX + i - 1]
    const id = new Int32Array(NX * NY).fill(-1), grid = (i, j) => { const g = j * NX + i; if (id[g] < 0) { const s = ins[g] ? 1 : -1; id[g] = near[g] < h * 0.38 ? add(px[g], py[g], 0, 1) : add(gx(i, j), gy(j), s * near[g]) } return id[g] }
    // Sharp corners of the outline get a point of their own.
    for (const l of L) { const m = l.length; let run = 0; for (let i = 0; i < m; i++) { const go = (k, w) => { let s = 0, j = i; while (s < w && abs(j - i) < m / 3) { const a = l[(j + m) % m], b = l[(j + k + m) % m]; s += hypot(a.x - b.x, a.y - b.y); j += k } return l[(j + m) % m] }, a = go(-1, h * 0.8), b = go(1, h * 0.8), c = l[i], ux = c.x - a.x, uy = c.y - a.y, vx = b.x - c.x, vy = b.y - c.y, turn = abs(atan2(ux * vy - uy * vx, ux * vx + uy * vy)); c.turn = turn } for (let i = 0; i < m; i++) { const c = l[i]; if (c.turn < 0.85 || run-- > 0) continue; let top = true; for (let k = -3; k <= 3; k++) if (l[(i + k + m) % m].turn > c.turn) top = false; if (!top) continue; const j = round(c.y / hy) - oy, ii = round(c.x / h - ox - ((oy + j) & 1) * 0.5); if (j < 0 || j >= NY || ii < 0 || ii >= NX) continue; const g = j * NX + ii; id[g] = -1; const v = add(c.x, c.y, 0, 1); id[g] = v; run = 3 } }
    let tris = []; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const odd = (oy + j) & 1, a = j * NX + i, b = a + 1, c = a + NX, e = c + 1, put = (A, B, C) => { if (ins[A] || ins[B] || ins[C]) { const v = [A, B, C].map(g => grid(g % NX, (g / NX) | 0)); tris.push(v[0], v[1], v[2]) } }
      if (odd) { put(a, b, e); put(a, e, c) } else { put(a, b, c); put(b, e, c) }
    }
    /** Split by the sign of V: what is above 0, and (both) what is below. root(i, j) finds the share of the edge where it is 0. */
    const split = (tris, root, both) => {
      const cut = new Map(), up = [], down = [], mid = (i, j) => { const l = min(i, j), g = max(i, j), key = l * 4194304 + g; let v = cut.get(key); if (v === undefined) { const k = root(l, g); cut.set(key, v = add(X[l] + (X[g] - X[l]) * k, Y[l] + (Y[g] - Y[l]) * k, 0, fix[l] && fix[g] ? 1 : 0)) } return v }
      for (let t = 0; t < tris.length; t += 3) {
        const T = [tris[t], tris[t + 1], tris[t + 2]], s = T.map(i => V[i]), hi = max(...s), lo = min(...s); if (lo >= 0) { if (hi > 0 || !both) up.push(...T); else up.push(...T); continue } if (hi <= 0) { if (both) down.push(...T); continue }
        const k = s.findIndex((v, i) => { const a = s[(i + 1) % 3], b = s[(i + 2) % 3]; return v > 0 ? a <= 0 && b <= 0 : v < 0 && a >= 0 && b >= 0 }), i = T[k], a = T[(k + 1) % 3], b = T[(k + 2) % 3], ia = V[a] === 0 ? a : mid(i, a), ib = V[b] === 0 ? b : mid(i, b), one = s[k] > 0 ? up : both ? down : null, two = s[k] > 0 ? both ? down : null : up
        one?.push(i, ia, ib); if (two) { if (ia !== a) { two.push(ia, a, b); if (ib !== b) two.push(ia, b, ib) } else if (ib !== b) two.push(a, b, ib) }
      }
      return [up, down]
    }
    const refine = halve; tris = split(tris, (i, j) => V[i] / (V[i] - V[j]), false)[0]
    const most = 34000 * detail / faces // about how many triangles a face may have
    // Chambers: finer near their rims, then moved onto them.
    const len = (i, j) => hypot(X[i] - X[j], Y[i] - Y[j]), value = i => V[i] = empty(real(X[i], Y[i])), hollow = !!inside.cavity || seeds.length > 0
    if (hollow) {
      for (let i = 0; i < X.length; i++) value(i)
      const fineAt = h * 0.42; for (let pass = 0; pass < 2 && tris.length / 3 < most * (pass ? 0.5 : 0.8); pass++) tris = refine(tris, (i, j) => { const l = len(i, j); return l > fineAt * 1.25 && min(abs(V[i]), abs(V[j])) < l * 0.75 }, (i, j) => { const v = add((X[i] + X[j]) / 2, (Y[i] + Y[j]) / 2, 0, fix[i] && fix[j] ? 1 : 0); value(v); return v })
      const span = new Float32Array(X.length).fill(9); for (let t = 0; t < tris.length; t += 3) for (const [i, j] of [[tris[t], tris[t + 1]], [tris[t + 1], tris[t + 2]], [tris[t + 2], tris[t]]]) { const l = len(i, j); if (l < span[i]) span[i] = l; if (l < span[j]) span[j] = l }
      for (let i = 0; i < span.length; i++) { if (fix[i] || span[i] > 8 || abs(V[i]) > span[i] * 0.45) continue; const e = span[i] * 0.12, x = X[i], y = Y[i], v = V[i], dx = (empty(real(x + e, y)) - v) / e, dy = (empty(real(x, y + e)) - v) / e, g = dx * dx + dy * dy; if (g < 0.02) continue; let k = v / g; const far = abs(k) * sqrt(g); if (far > span[i] * 0.42) continue; X[i] = x - dx * k; Y[i] = y - dy * k; const w = empty(real(X[i], Y[i])); if (abs(w) < span[i] * 0.12) { V[i] = 0; fix[i] = 1 } else { X[i] = x; Y[i] = y } }
      const [up, down] = split(tris, (i, j) => { let a = 0, b = 1, fa = V[i], fb = V[j], k = fa / (fa - fb); for (let n = 0; n < 3; n++) { const v = empty(real(X[i] + (X[j] - X[i]) * k, Y[i] + (Y[j] - Y[i]) * k)); if (v === 0) break; if ((v > 0) === (fa > 0)) { a = k; fa = v } else { b = k; fb = v } k = min(b - (b - a) * 0.08, max(a + (b - a) * 0.08, a + (b - a) * fa / (fa - fb))) } return k }, true); tris = up; res.open = down
    }
    // Colour, and finer triangles where it changes.
    const C = res.C, sees = i => { const v = new Paint(), p = real(X[i], Y[i]); const c = empty(p); v.c = V[i] === 0 ? 0 : c; q.p = p; q.c = v.c; inside.flesh(q, v); v.e = q.e; v.along = 0.15 + 0.6 * min(1, q.s); if (v.h) v.h *= smooth(0, U * 0.05, q.e) * smooth(0, U * 0.035, hollow ? abs(v.c) : 9); return v }
    for (let t = 0; t < tris.length; t++) C[tris[t]] ??= sees(tris[t])
    const root = Math.sqrt, apart = (a, b) => abs(root(a.r) - root(b.r)) + abs(root(a.g) - root(b.g)) + abs(root(a.b) - root(b.b)) + 0.8 * abs(a.ga - b.ga) + abs(a.h - b.h) * 6 / U
    // The edges with the greatest change are halved first, as far as the budget goes.
    for (let pass = 0; pass < 2; pass++) {
      const least = h * (pass ? 0.34 : 0.5), score = new Map(); let room = (most - tris.length / 3) / 2.2; if (room < 50) break
      for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const i = tris[t + k], j = tris[t + (k + 1) % 3], key = min(i, j) * 4194304 + max(i, j); if (score.has(key)) continue; const v = apart(C[i], C[j]); score.set(key, v > (pass ? 0.12 : 0.08) && len(i, j) > least ? v : 0) }
      const all = [...score.values()].filter(v => v > 0); if (!all.length) break; let from = 0; if (all.length > room) { all.sort((a, b) => b - a); from = all[floor(room)] }
      tris = refine(tris, (i, j) => score.get(i * 4194304 + j) > from, (i, j) => { const v = add((X[i] + X[j]) / 2, (Y[i] + Y[j]) / 2, V[i] === 0 && V[j] === 0 ? 0 : 1, 0); C[v] = sees(v); return v })
    }
    res.tris = tris; res.V = V; return res
  }

  // The empty space, on a grid shared by every piece of this fruit.
  const g = U * 2 / (0.86 * (inside.grid ?? 60)) / min(1, max(0.4, detail ** 0.55)), D = [0, 1, 2].map(c => ceil((hi[c] - lo[c]) / g) + 3), at0 = lo.map(v => v - g * 1.31), nodes = D[0] * D[1] * D[2]; let field = null
  const node = (i, j, k) => (k * D[1] + j) * D[0] + i, spot = [0, 0, 0], valueAt = i => { const v = field[i]; if (v === v) return v; const x = i % D[0], r = (i - x) / D[0], y = r % D[1], z = (r - y) / D[1]; spot[0] = at0[0] + x * g; spot[1] = at0[1] + y * g; spot[2] = at0[2] + z * g; return field[i] = empty(spot) }

  const front = (planes, p, m = 0) => { for (const [x, y, z, d] of planes) if (p[0] * x + p[1] * y + p[2] * z - d < m) return false; return true }
  /** The part of the fruit in front of every plane: { skin, faces, walls, gel, lips } are Soups with triangles; held(p): its half of
   *  space has p; open(p): the knife or the flood came there; near(p): distance to the nearest cut. Points as they are, bent. */
  const piece = (planes = []) => pieces([planes])[0]
  function pieces(list, all = false) {
    const seen = new Set(), stack = [], start = [], outs = list.map(planes => {
      const out = { planes, faces: [], walls: null, gel: null, lips: null, held: (p, m) => front(planes, p, m) }, body = new Soup(skin.n + 512); body.a.set(skin.a.subarray(0, skin.n * W)); body.n = skin.n; out.skin = tidy(body, clip(body, skin.tris, planes))
      const lips = new Soup(1024)
      planes.forEach((pl, i) => { if (!pl[4]) cutFace(out, pl, planes.filter((_, j) => j !== i), lips, start) })
      if (lips.tris.length) out.lips = tidy(lips)
      return out
    })
    // Flood the chambers the cuts opened, through all the pieces that stay together.
    if (start.length || (all && (inside.cavity || seeds.length))) {
      if (!field) field = new Float32Array(nodes).fill(NaN)
      const inPiece = (x, y, z) => { for (const l of list) { let ok = true; for (const c of l) if (c[0] * x + c[1] * y + c[2] * z - c[3] < -g * 1.75) { ok = false; break } if (ok) return true } return false }
      const visit = i => { if (seen.has(i)) return; const x = i % D[0], r = (i - x) / D[0], y = r % D[1], z = (r - y) / D[1]; if (x < 1 || y < 1 || z < 1 || x > D[0] - 2 || y > D[1] - 2 || z > D[2] - 2) return; if (field[i] >= 0 || !inPiece(at0[0] + x * g, at0[1] + y * g, at0[2] + z * g) || !(valueAt(i) < 0)) return; seen.add(i); stack.push(i) }
      for (const [x, y, f] of start) { const p = f.real(x, y), i = floor((p[0] - at0[0]) / g), j = floor((p[1] - at0[1]) / g), k = floor((p[2] - at0[2]) / g); for (let c = 0; c < 8; c++) visit(node(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))) }
      if (all) for (let k = 1; k < D[2] - 1; k += 2) for (let j = 1; j < D[1] - 1; j += 2) for (let i = 1; i < D[0] - 1; i += 2) visit(node(i, j, k)) // clear skin: every chamber shows
      const steps = [1, -1, D[0], -D[0], D[0] * D[1], -D[0] * D[1]]; while (stack.length) { const i = stack.pop(); for (const s of steps) visit(i + s) }
      const cuts = [...new Map(list.flat().filter(p => !p[4]).map(p => [p.join(), p])).values()], N = net(seen, cuts); for (const out of outs) out.walls = tidy(N, clip(N, N.tris, out.planes))
    }
    for (const out of outs) {
      out.open = p => { if (!field) return false; const i = round((p[0] - at0[0]) / g), j = round((p[1] - at0[1]) / g), k = round((p[2] - at0[2]) / g); return seen.has(node(i, j, k)) }
      out.near = p => { let m = 9; for (const [x, y, z, d, ghost] of out.planes) if (!ghost) m = min(m, p[0] * x + p[1] * y + p[2] * z - d); return m }
    }
    return outs
  }
  function cutFace(out, pl, others, lips, start) {
    const f = face(pl), up = [-pl[0], -pl[1], -pl[2]], S = new Soup(f.X.length + 64), same = up[0] * f.n[0] + up[1] * f.n[1] + up[2] * f.n[2] > 0; if (!f.loops.length) return
    const map = new Map(), put = i => { let v = map.get(i); if (v === undefined) { const c = f.C[i], p = f.real(f.X[i], f.Y[i]); map.set(i, v = S.put(p[0] + up[0] * c.h, p[1] + up[1] * c.h, p[2] + up[2] * c.h, up[0], up[1], up[2], c)) } return v }
    for (let t = 0; t < f.tris.length; t += 3) { const a = put(f.tris[t]), b = put(f.tris[t + 1]), c = put(f.tris[t + 2]); same ? S.tris.push(a, b, c) : S.tris.push(a, c, b) }
    S.shade(); S.tris = clip(S, S.tris, others); if (S.tris.length) out.faces.push(tidy(S))
    if (f.open.length) {
      for (let t = 0; t < f.open.length; t++) { const v = f.open[t]; if (f.V[v] < 0 && front(others, f.real(f.X[v], f.Y[v]))) start.push([f.X[v], f.Y[v], f]) }
      if (inside.gel) {
        const G = out.gel ??= new Soup(1024), m = new Map(), T = [], put = i => { let v = m.get(i); if (v === undefined) { const p = f.real(f.X[i], f.Y[i]), c = empty(p), rise = U * 0.035 * smooth(0, U * 0.16, -c) - U * 0.004; o.set([1, 1, 1]); inside.gel.paint(q, o, -c); m.set(i, v = G.put(p[0] + up[0] * rise, p[1] + up[1] * rise, p[2] + up[2] * rise, up[0], up[1], up[2], o)) } return v }
        for (let t = 0; t < f.open.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => f.open[t + k]), x = (f.X[a] + f.X[b] + f.X[c]) / 3, y = (f.Y[a] + f.Y[b] + f.Y[c]) / 3; shape.look(f.real(x, y), q); if (inside.gel.over && !inside.gel.over(q)) continue; const [A, B, C] = [put(a), put(b), put(c)]; same ? T.push(A, B, C) : T.push(A, C, B) }
        G.tris.push(...T); G.shade(); G.tris.length -= T.length; for (const v of clip(G, T, others)) G.tris.push(v)
      }
    }
    // A rolled lip where skin meets flesh: it hides the seam and catches the light.
    for (const l of f.loops) {
      const m = l.length, w = U * (inside.lip ?? 0.016), T = [], ring = []; for (let k = 0; k < m; k++) {
        const c = l[k], d = c.n[0] * up[0] + c.n[1] * up[1] + c.n[2] * up[2]; let s = c.n.map((v, j) => v - up[j] * d); const ll = hypot(...s) || 1; s = s.map(v => v / ll)
        o.set(c.c, 0.4, 0.5); shape.look(c.p, q); inside.lipInk?.(q, o); o.along = 0.7
        const nm = (a, b) => { const v = s.map((x, j) => x * a + up[j] * b), l = hypot(...v); return v.map(x => x / l) }, pt = (a, b, n) => lips.put(c.p[0] + s[0] * a * w + up[0] * b * w, c.p[1] + s[1] * a * w + up[1] * b * w, c.p[2] + s[2] * a * w + up[2] * b * w, ...n, o)
        ring.push(detail < 0.35 ? [pt(0.04, -0.3, nm(1, 0)), pt(-0.32, 0.3, nm(0, 1)), pt(-1.25, -0.25, nm(-0.7, 0.7))] : [pt(0.04, -0.3, nm(1, 0)), pt(0.02, 0.1, nm(0.8, 0.6)), pt(-0.32, 0.3, nm(0, 1)), pt(-0.9, 0.16, nm(-0.5, 0.85)), pt(-1.25, -0.25, nm(-0.7, 0.7))])
      }
      for (let k = 0; k < m; k++) { const a = ring[k], b = ring[(k + 1) % m]; for (let j = 0; j < a.length - 1; j++) same ? T.push(a[j], b[j], b[j + 1], a[j], b[j + 1], a[j + 1]) : T.push(a[j], b[j + 1], b[j], a[j], a[j + 1], b[j + 1]) }
      for (const v of clip(lips, T, others)) lips.tris.push(v)
    }
  }

  /** Walls round the flooded nodes: a point in every cell the surface passes, a quad across every grid edge it cuts. */
  function net(seen, planes) {
    const S = new Soup(seen.size * 2 + 64), sx = 1, sy = D[0], sz = D[0] * D[1], cells = new Map(), corner = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy], pairs = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], F = new Float64Array(8), p = [0, 0, 0]
    const point = c => {
      let id = cells.get(c); if (id !== undefined) return id
      for (let k = 0; k < 8; k++) F[k] = valueAt(c + corner[k])
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of pairs) { if ((F[a] < 0) === (F[b] < 0)) continue; const k = F[a] / (F[a] - F[b]); x += (a & 1) + ((b & 1) - (a & 1)) * k; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * k; z += (a >> 2) + ((b >> 2) - (a >> 2)) * k; n++ }
      if (!n) { x = y = z = 0.5; n = 1 } x /= n; y /= n; z /= n
      const i = c % D[0], r = (c - i) / D[0], j = r % D[1], kk = (r - j) / D[1]; p[0] = at0[0] + (i + x) * g; p[1] = at0[1] + (j + y) * g; p[2] = at0[2] + (kk + z) * g
      let gx = F[1] + F[3] + F[5] + F[7] - F[0] - F[2] - F[4] - F[6], gy = F[2] + F[3] + F[6] + F[7] - F[0] - F[1] - F[4] - F[5], gz = F[4] + F[5] + F[6] + F[7] - F[0] - F[1] - F[2] - F[3]; const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l
      const slope = max(0.35, l / 4 / g); for (let n = 0; n < 2; n++) { const v = min(g * 0.4, max(-g * 0.4, empty(p) / slope)); p[0] -= gx * v; p[1] -= gy * v; p[2] -= gz * v }
      empty(p); o.set([1, 1, 1], 0.4, 0.7); let deep = 9; for (const [a, b, c, d] of planes) deep = min(deep, p[0] * a + p[1] * b + p[2] * c - d); q.p = p; q.deep = max(0, deep); q.n = [-gx, -gy, -gz]; inside.wall(q, o); o.along = 0.15 + 0.6 * min(1, q.s)
      if (o.h) { p[0] -= gx * o.h; p[1] -= gy * o.h; p[2] -= gz * o.h }
      cells.set(c, id = S.put(p[0], p[1], p[2], -gx, -gy, -gz, o)); return id
    }
    for (const i of seen) for (const [s, a, b] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) for (const w of [1, -1]) {
      if (valueAt(i + s * w) < 0) continue; const e = w > 0 ? i : i - s, c0 = point(e - a - b), c1 = point(e - b), c2 = point(e), c3 = point(e - a); w > 0 ? S.tris.push(c0, c2, c1, c0, c3, c2) : S.tris.push(c0, c1, c2, c0, c2, c3)
    }
    S.shade(); return S
  }
  /** Only the points those triangles use. */
  function tidy(S, tris = S.tris) { const map = new Int32Array(S.n).fill(-1), T = tris.slice(), N = new Soup(max(8, S.n)); for (let t = 0; t < T.length; t++) { const v = T[t]; if (map[v] < 0) { map[v] = N.add(); N.a.set(S.a.subarray(v * W, v * W + W), map[v] * W) } T[t] = map[v] } N.tris = T; return N }

  return { shape, skin, piece, /** Cut another surface that sits on the skin (scales, strips of bark) with the same planes. */ trim: (S, planes) => { const B = new Soup(S.n + 256); B.a.set(S.a.subarray(0, S.n * W)); B.n = S.n; return tidy(B, clip(B, S.tris, planes)) }, pieces, empty, seeds, lo, hi, unit: U, grid: g, face, q }
}
export { noise, smooth as ease }
