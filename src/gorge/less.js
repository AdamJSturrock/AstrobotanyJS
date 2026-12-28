// The same place for fewer triangles. Two means, both worked out while it grows, as plain data; what is hidden behind rock is found as you go (sight.js):
//   fold     coarser versions of a mesh that keep its own corners, so a level is only another list of triangles over the same points
//   cards    pictures of every kind of plant from the sides it is seen from, painted here on the processor, and of clumps of moss
// src/three/gorge-crowd.js chooses between them as you go.
import { clamp } from '../core/math.js'
import { createSight, gridOf } from './sight.js'

/**
 * fold(mesh, [triangles, ...], { locked, ink }) -> an index for each number asked, most first. weld: points in one place count as one. Edges are folded onto one of their ends where that shows least (Garland and Heckbert's
 * quadrics, "Surface Simplification Using Quadric Error Metrics", 1997). locked(i): points that must stay, such as those two chunks share.
 */
export function fold({ position: P, index, ink = null }, targets, { locked = null, care = 0.004, weld = true } = {}) {
  const N = P.length / 3, rep = Int32Array.from({ length: N }, (_, i) => i), seen = new Map(); if (weld) for (let i = 0; i < N; i++) { const k = `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`, j = seen.get(k); if (j === undefined) seen.set(k, i); rep[i] = j ?? i }
  let T = []; for (let t = 0; t < index.length; t += 3) { const a = rep[index[t]], b = rep[index[t + 1]], c = rep[index[t + 2]]; if (a !== b && b !== c && a !== c) T.push(a, b, c) } T = Int32Array.from(T)
  const M = T.length / 3, Q = new Float64Array(N * 10), at = Array.from({ length: N }, () => null), dead = new Uint8Array(M), stamp = new Uint32Array(N), hold = new Uint8Array(N); let alive = M
  const plane = (i, a, b, c, d, w) => { const q = i * 10; Q[q] += a * a * w; Q[q + 1] += a * b * w; Q[q + 2] += a * c * w; Q[q + 3] += a * d * w; Q[q + 4] += b * b * w; Q[q + 5] += b * c * w; Q[q + 6] += b * d * w; Q[q + 7] += c * c * w; Q[q + 8] += c * d * w; Q[q + 9] += d * d * w }
  const cross = (a, b, c) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
  const edges = new Map(); for (let t = 0; t < M; t++) {
    const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], n = cross(...v), l = Math.hypot(...n) || 1e-12, [a, b, c] = n.map(x => x / l), d = -(a * P[v[0] * 3] + b * P[v[0] * 3 + 1] + c * P[v[0] * 3 + 2]); for (const i of v) { plane(i, a, b, c, d, l * 0.5); (at[i] ??= []).push(t) }
    for (let k = 0; k < 3; k++) { const p = v[k], q = v[(k + 1) % 3], key = Math.min(p, q) * N + Math.max(p, q), e = edges.get(key); if (e) e.n++; else edges.set(key, { p, q, n: 1, a, b, c }) }
  }
  // An open rim keeps its line: a wall stands on it.
  for (const { p, q, n, a, b, c } of edges.values()) if (n === 1) { const ex = P[q * 3] - P[p * 3], ey = P[q * 3 + 1] - P[p * 3 + 1], ez = P[q * 3 + 2] - P[p * 3 + 2], x = ey * c - ez * b, y = ez * a - ex * c, z = ex * b - ey * a, l = Math.hypot(x, y, z) || 1e-12, d = -(x * P[p * 3] + y * P[p * 3 + 1] + z * P[p * 3 + 2]) / l, w = (ex * ex + ey * ey + ez * ez) * 4; for (const i of [p, q]) plane(i, x / l, y / l, z / l, d, w) }
  if (locked) for (let i = 0; i < N; i++) if (rep[i] === i) hold[i] = locked(i) ? 1 : 0; if (locked) for (let i = 0; i < N; i++) if (rep[i] !== i && locked(i)) hold[rep[i]] = 1
  const err = (i, j, x, y, z) => { const p = i * 10, q = j * 10, s = k => Q[p + k] + Q[q + k]; return x * x * s(0) + 2 * x * y * s(1) + 2 * x * z * s(2) + 2 * x * s(3) + y * y * s(4) + 2 * y * z * s(5) + 2 * y * s(6) + z * z * s(7) + 2 * z * s(8) + s(9) }
  // The heap: cost, from, onto, and the stamps both had when it was put in.
  const H = []; const up = i => { const x = H[i]; while (i) { const p = i - 1 >> 1; if (H[p][0] <= x[0]) break; H[i] = H[p]; i = p } H[i] = x }, down = i => { const x = H[i], n = H.length; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= x[0]) break; H[i] = H[c]; i = c } H[i] = x }
  const offer = (a, b) => { if (hold[a] && hold[b]) return; const L = (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2, hue = ink ? (ink[a * 3] - ink[b * 3]) ** 2 + (ink[a * 3 + 1] - ink[b * 3 + 1]) ** 2 + (ink[a * 3 + 2] - ink[b * 3 + 2]) ** 2 : 0, own = L * L * 2e-4 + L * hue * care, x = hold[a] ? 1e30 : err(a, b, P[b * 3], P[b * 3 + 1], P[b * 3 + 2]), y = hold[b] ? 1e30 : err(a, b, P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), e = x <= y ? [x + own, a, b, stamp[a], stamp[b]] : [y + own, b, a, stamp[b], stamp[a]]; H.push(e); up(H.length - 1) }
  const flips = (a, b) => { for (const t of at[a]) { if (dead[t]) continue; const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(b)) continue; const n = cross(...v), m = cross(...v.map(i => i === a ? b : i)), l = Math.hypot(...n) * Math.hypot(...m); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0.15 * l) return true } return false }
  for (const { p, q } of edges.values()) offer(p, q); const out = []; let strict = true, late = []
  const taken = () => { const o = new Uint32Array(alive * 3); let k = 0; for (let t = 0; t < M; t++) if (!dead[t]) { o[k++] = T[t * 3]; o[k++] = T[t * 3 + 1]; o[k++] = T[t * 3 + 2] } return o }
  for (const want of targets) {
    while (alive > want) {
      if (!H.length) { if (!strict) break; strict = false; for (const [a, b] of late) if (at[a] && at[b]) offer(a, b); late = []; if (!H.length) break }
      const e = H[0], z = H.pop(); if (H.length) { H[0] = z; down(0) } const [, a, b, sa, sb] = e; if (stamp[a] !== sa || stamp[b] !== sb || !at[a] || !at[b]) continue; if (strict && flips(a, b)) { late.push([a, b]); continue }
      const round = new Set(); for (const t of at[a]) { if (dead[t]) continue; const o = t * 3; if (T[o] === b || T[o + 1] === b || T[o + 2] === b) { dead[t] = 1; alive--; continue } for (let k = 0; k < 3; k++) if (T[o + k] === a) T[o + k] = b; at[b].push(t) } for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; at[a] = null; stamp[a]++; stamp[b]++; at[b] = at[b].filter(t => !dead[t]); for (const t of at[b]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== b) round.add(T[t * 3 + k]); for (const i of round) offer(b, i)
    } out.push(taken())
  } return out
}

// ---------------------------------------------------------------- pictures of plants, painted on the processor
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }
/** The level and the upright line of a picture taken from direction f. */
export const frameOf = f => { const r = Math.abs(f[1]) > 0.98 ? [1, 0, 0] : un([f[2], 0, -f[0]]); return { right: r, up: cr(f, r) } }
/** A few directions that stand for many: each of `all` ends up close to one of them. */
export function fewWays(all, most) {
  if (!all.length) return [[0, 0.1, 1]].map(un); const got = [all[0]]; while (got.length < most) { let far = null, least = 0.94; for (const v of all) { let best = -1; for (const g of got) best = Math.max(best, v[0] * g[0] + v[1] * g[1] + v[2] * g[2]); if (best < least) { least = best; far = v } } if (!far) break; got.push(far) }
  for (let k = 0; k < 4; k++) { const sum = got.map(() => [0, 0, 0]); for (const v of all) { let b = 0, m = -2; got.forEach((g, i) => { const c = v[0] * g[0] + v[1] * g[1] + v[2] * g[2]; if (c > m) { m = c; b = i } }); for (let e = 0; e < 3; e++) sum[b][e] += v[e] } sum.forEach((s, i) => { if (Math.hypot(...s) > 1e-6) got[i] = un(s) }) } return got
}
/**
 * paint(mesh, way, size) -> { ink: RGBA (the colour's square root, how much is there), face: RGBA (which way it faces across and up, its own light, how far it gives), half: [across, up], centre }.
 * The mesh as seen from far away in direction `way`, two by two samples a pixel; what is empty takes the colour beside it, so no dark rim shows.
 */
export function paint(m, way, n = 64, pad = 2) {
  const { right: R, up: U } = frameOf(way), P = m.position, S = 2, w = n * S, count = P.length / 3, lo = [1e9, 1e9], hi = [-1e9, -1e9], X = new Float32Array(count), Y = new Float32Array(count), Z = new Float32Array(count); let z0 = 1e9, z1 = -1e9
  for (let i = 0; i < count; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; X[i] = x * R[0] + y * R[1] + z * R[2]; Y[i] = x * U[0] + y * U[1] + z * U[2]; Z[i] = x * way[0] + y * way[1] + z * way[2]; lo[0] = Math.min(lo[0], X[i]); hi[0] = Math.max(hi[0], X[i]); lo[1] = Math.min(lo[1], Y[i]); hi[1] = Math.max(hi[1], Y[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]) }
  const grow = n / (n - pad * 2), half = [0, 1].map(k => Math.max(1e-4, (hi[k] - lo[k]) / 2) * grow), mid = [0, 1].map(k => (hi[k] + lo[k]) / 2), deep = new Float32Array(w * w).fill(-1e9), who = new Int32Array(w * w).fill(-1), wa = new Float32Array(w * w), wb = new Float32Array(w * w), I = m.index
  for (let i = 0; i < count; i++) { X[i] = ((X[i] - mid[0]) / half[0] * 0.5 + 0.5) * w; Y[i] = (0.5 - (Y[i] - mid[1]) / half[1] * 0.5) * w }
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], ax = X[a], ay = Y[a], bx = X[b], by = Y[b], cx = X[c], cy = Y[c], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) continue
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 0.2)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 0.2)), y1 = Math.min(w - 1, Math.ceil(Math.max(ay, by, cy))), e = -0.32 / Math.sqrt(Math.abs(D)) // thin threads are drawn a little fatter, or a card would lose them
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * (cy - ay) - (cx - ax) * py) / D, v = ((bx - ax) * py - px * (by - ay)) / D; if (u < e || v < e || u + v > 1 - e) continue; const z = Z[a] + (Z[b] - Z[a]) * u + (Z[c] - Z[a]) * v, k = y * w + x; if (z > deep[k]) { deep[k] = z; who[k] = t; wa[k] = clamp(u); wb[k] = clamp(v) } }
  }
  const ink = new Uint8Array(n * n * 4), face = new Uint8Array(n * n * 4), full = new Uint8Array(n * n), N = m.normal, C = m.ink, G = m.glow, F = m.flex
  // Written out plainly: hundreds of these are painted while somebody waits. Each point's normal is turned into the picture first.
  const E = new Float32Array(count * 2); for (let i = 0; i < count; i++) { const o = i * 3, x = N[o], y = N[o + 1], z = N[o + 2], l = (Math.sqrt(x * x + y * y + z * z) || 1) * (x * way[0] + y * way[1] + z * way[2] < 0 ? -1 : 1); E[i * 2] = (x * R[0] + y * R[1] + z * R[2]) / l; E[i * 2 + 1] = (x * U[0] + y * U[1] + z * U[2]) / l }
  const root = new Uint8Array(1025); for (let i = 0; i < 1025; i++) root[i] = 255 * Math.sqrt(i / 1024)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, g = 0, b = 0, nx = 0, ny = 0, gl = 0, fl = 0, k = 0
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const q = (y * S + j) * w + x * S + i, t = who[q]; if (t < 0) continue; const A = I[t], B = I[t + 1], D = I[t + 2], v = wb[q], u = Math.min(wa[q], 1 - v), o = 1 - u - v, a3 = A * 3, b3 = B * 3, d3 = D * 3; k++
      r += C[a3] * o + C[b3] * u + C[d3] * v; g += C[a3 + 1] * o + C[b3 + 1] * u + C[d3 + 1] * v; b += C[a3 + 2] * o + C[b3 + 2] * u + C[d3 + 2] * v; nx += E[A * 2] * o + E[B * 2] * u + E[D * 2] * v; ny += E[A * 2 + 1] * o + E[B * 2 + 1] * u + E[D * 2 + 1] * v
      if (G) gl += G[A] * o + G[B] * u + G[D] * v; if (F) fl += F[A] * o + F[B] * u + F[D] * v
    }
    if (!k) continue; const o = (y * n + x) * 4, of = c => root[Math.max(0, Math.min(1024, c / k * 1024 | 0))]; full[y * n + x] = 1; ink[o] = of(r); ink[o + 1] = of(g); ink[o + 2] = of(b); ink[o + 3] = 255 * k / (S * S); face[o] = 127.5 + 127.5 * clamp(nx / k, -1, 1); face[o + 1] = 127.5 + 127.5 * clamp(ny / k, -1, 1); face[o + 2] = 255 * clamp(gl / k); face[o + 3] = 255 * clamp(fl / k)
  }
  // The colour beside it, eight pixels far.
  for (let pass = 0; pass < 8; pass++) { const add = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (full[i]) continue; const j = x + 1 < n && full[i + 1] ? i + 1 : x && full[i - 1] ? i - 1 : y + 1 < n && full[i + n] ? i + n : y && full[i - n] ? i - n : -1; if (j >= 0) add.push(i, j) } if (!add.length) break; for (let q = 0; q < add.length; q += 2) { const i = add[q], j = add[q + 1]; for (let e = 0; e < 3; e++) ink[i * 4 + e] = ink[j * 4 + e]; for (let e = 0; e < 4; e++) face[i * 4 + e] = face[j * 4 + e]; full[i] = 1 } }
  const c = [0, 1, 2].map(e => R[e] * mid[0] + U[e] * mid[1] + way[e] * (z0 + (z1 - z0) * 0.45)); return { ink, face, half, centre: c, right: R, up: U }
}
/** Tiles laid out in one picture, with its smaller copies: { size: [w, h], tile, levels: [{ ink, face }] }. In a smaller copy a pixel keeps its cover, so thin things do not melt away with distance. */
export function atlasOf(tiles, tile) {
  const cols = Math.max(1, 2 ** Math.ceil(Math.log2(Math.sqrt(tiles.length)))), rows = Math.max(1, Math.ceil(tiles.length / cols)), levels = [], w = cols * tile, h = rows * tile; let ink = new Uint8Array(w * h * 4), face = new Uint8Array(w * h * 4)
  tiles.forEach((t, i) => { const x = i % cols * tile, y = Math.floor(i / cols) * tile; for (let j = 0; j < tile; j++) { ink.set(t.ink.subarray(j * tile * 4, (j + 1) * tile * 4), ((y + j) * w + x) * 4); face.set(t.face.subarray(j * tile * 4, (j + 1) * tile * 4), ((y + j) * w + x) * 4) } }); levels.push({ w, h, ink, face })
  while (levels.at(-1).w > 1 || levels.at(-1).h > 1) { const a = levels.at(-1), W = Math.max(1, a.w >> 1), H = Math.max(1, a.h >> 1), I = new Uint8Array(W * H * 4), F = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, s = [0, 0, 0, 0], f = [0, 0, 0, 0]; let c = 0, most = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = (Math.min(a.h - 1, y * 2 + v) * a.w + Math.min(a.w - 1, x * 2 + u)) * 4, k = a.ink[q + 3] + 1; c += k; most = Math.max(most, a.ink[q + 3]); s[3] += a.ink[q + 3]; for (let e = 0; e < 3; e++) s[e] += a.ink[q + e] * k; for (let e = 0; e < 4; e++) f[e] += a.face[q + e] * k } for (let e = 0; e < 3; e++) I[o + e] = s[e] / c; I[o + 3] = Math.min(255, s[3] / 4 * 0.6 + most * 0.4); for (let e = 0; e < 4; e++) F[o + e] = f[e] / c } levels.push({ w: W, h: H, ink: I, face: F }) }
  return { cols, rows, tile, levels }
}

// ---------------------------------------------------------------- the whole place
const CHUNK = 5, ROCK = [1, 0.45, 0.22]
/** One spot for every bit of a block 1.7 m wide, a hand off the stone: the corner nearest that bit's middle, and how far its others are. */
function spotsOf(P, own, N) {
  const by = new Map(); for (let i = 0; i < own.length; i++) { const k = `${Math.floor(P[i * 3] / 1.7)},${Math.floor(P[i * 3 + 1] / 1.7)},${Math.floor(P[i * 3 + 2] / 1.7)}`; (by.get(k) ?? by.set(k, []).get(k)).push(i) } const out = []
  for (const l of by.values()) { const c = [0, 0, 0]; for (const i of l) for (let e = 0; e < 3; e++) c[e] += P[i * 3 + e] / l.length; let b = l[0], least = 1e9, r = 0; for (const i of l) { const d = Math.hypot(P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]); if (d < least) { least = d; b = i } r = Math.max(r, d) } out.push(...[0, 1, 2].map(e => P[b * 3 + e] + N[own[b] * 3 + e] * 0.25), Math.min(1.2, r)) } return out
}
/** The rock in blocks five metres wide, each at three levels over the same points: { index, blocks: [{ at, r, spots: [x, y, z, r after another], ranges: [[from, count] x 3] }] }. spots: places on it, one of which is in sight when any of it is. Points on the border of two blocks stay in every level, so no crack opens. */
export function rockBlocks(rock) {
  const { position: P, index: I } = rock, blocks = new Map(), owner = new Int32Array(rock.count).fill(-1), shared = new Uint8Array(rock.count), ids = new Map(); let next = 0
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3
    const key = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK)}`; let k = blocks.get(key); if (!k) { blocks.set(key, k = { index: [] }); ids.set(k, next++) } k.index.push(a, b, c); const id = ids.get(k); for (const v of [a, b, c]) { if (owner[v] < 0) owner[v] = id; else if (owner[v] !== id) shared[v] = 1 }
  }
  const all = [], list = []
  for (const k of blocks.values()) {
    const local = new Map(), own = [], idx = Uint32Array.from(k.index, v => { let i = local.get(v); if (i === undefined) { local.set(v, i = own.length); own.push(v) } return i }), position = new Float32Array(own.length * 3), ink = new Float32Array(own.length * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; own.forEach((v, i) => { for (let e = 0; e < 3; e++) { const p = position[i * 3 + e] = P[v * 3 + e]; ink[i * 3 + e] = rock.ink[v * 3 + e]; lo[e] = Math.min(lo[e], p); hi[e] = Math.max(hi[e], p) } })
    const n = idx.length / 3, levels = [idx, ...fold({ position, index: idx, ink }, ROCK.slice(1).map(q => Math.round(n * q)), { locked: i => shared[own[i]], weld: false })], at = lo.map((v, e) => (v + hi[e]) / 2), ranges = levels.map(l => { const from = all.length; for (const i of l) all.push(own[i]); return [from, l.length] }); list.push({ at, r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, spots: spotsOf(position, own, rock.normal), ranges })
  }
  return { index: Uint32Array.from(all), blocks: list }
}
const mat3 = (M, o) => [[M[o], M[o + 1], M[o + 2]], [M[o + 4], M[o + 5], M[o + 6]], [M[o + 8], M[o + 9], M[o + 10]]], solve = ([a, b, c], v) => { const D = a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]) || 1e-9, x = cr(b, c), y = cr(c, a), z = cr(a, b); return [x, y, z].map(w => (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / D) }
/** Clumps of moss: the tufts sorted into handfuls that stand together, { at, way, clumps: x y z, normal, reach, first, count, 0 (ten numbers each) }. */
function clumpsOf(K, cell) {
  const { at, way, count } = K.sites, by = new Map(); for (let i = 0; i < count; i++) { const n = i * 4, a = [0, 1, 2].map(e => Math.abs(way[n + e])), axis = a[1] >= a[0] && a[1] >= a[2] ? 1 : a[0] > a[2] ? 0 : 2, k = `${Math.floor(at[n] / cell)},${Math.floor(at[n + 1] / cell)},${Math.floor(at[n + 2] / cell)},${axis * 2 + (way[n + axis] > 0 ? 1 : 0)}`; (by.get(k) ?? by.set(k, []).get(k)).push(i) }
  const A = new Float32Array(count * 4), W = new Float32Array(count * 4), C = []; let q = 0; for (const list of by.values()) {
    const p = [0, 0, 0], n = [0, 0, 0], first = q; let size = 0; for (const i of list) { for (let e = 0; e < 3; e++) { p[e] += at[i * 4 + e] / list.length; n[e] += way[i * 4 + e] } size += at[i * 4 + 3] / list.length; A.set(at.subarray(i * 4, i * 4 + 4), q * 4); W.set(way.subarray(i * 4, i * 4 + 4), q * 4); q++ }
    let wide = 0; for (const i of list) wide += Math.hypot(at[i * 4] - p[0], at[i * 4 + 1] - p[1], at[i * 4 + 2] - p[2]) / list.length; C.push(...p, ...un(n), wide * 1.25 + size * 1.1, first, list.length, 0) }
  return { at: A, way: W, clumps: Float32Array.from(C) }
}
/** A handful of tufts as a mesh to be painted. Its colour is only how far up a shoot a point is; whoever draws it knows the two colours. */
function handful(tuft, lit, rnd, n = 30) {
  const N = tuft.position.length / 3, o = { position: new Float32Array(N * n * 3), normal: new Float32Array(N * n * 3), ink: new Float32Array(N * n * 3), glow: new Float32Array(N * n), flex: new Float32Array(N * n), index: new Uint32Array(tuft.index.length * n) }
  for (let k = 0; k < n; k++) { const a = k * 2.4 + rnd(), d = Math.sqrt((k + 0.3) / n) * 3.6, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.8 + 0.5 * rnd(), t = rnd() * 6.283, c = Math.cos(t), e = Math.sin(t), on = rnd() > lit ? 1 : 0; for (let i = 0; i < N; i++) { const j = k * N + i, P = tuft.position, q = tuft.tip[i]; o.position.set([(P[i * 3] * c - P[i * 3 + 2] * e) * s + x, P[i * 3 + 1] * s, (P[i * 3] * e + P[i * 3 + 2] * c) * s + z], j * 3); o.normal.set([0, 1, 0.2], j * 3); o.ink.fill(q, j * 3, j * 3 + 3); o.glow[j] = on * q; o.flex[j] = q } for (let i = 0; i < tuft.index.length; i++) o.index[k * tuft.index.length + i] = tuft.index[i] + k * N }
  return o
}
/** Points in the open to look from: along the ways a visitor goes, and strewn through the rest of the air. */
export function eyesOf(g, grid, most = 40) { const out = [], F = g.flight, V = g.views; for (let i = 0; i < 8; i++) out.push(V[Math.round(i / 7 * (V.length - 1))].slice(0, 3)); if (F) for (let i = 0; i < 20; i++) { const o = Math.floor(i / 20 * F.count) * 3; out.push([F.p[o], F.p[o + 1], F.p[o + 2]]) } const { d, lo, step, size: [X, Y, Z] } = grid; for (let k = 1; out.length < most && k < 4000; k++) { const i = Math.floor(k * 0.7548776662 % 1 * X), j = Math.floor(k * 0.5698402910 % 1 * Y * 0.6), l = Math.floor(k * 0.3819660113 % 1 * Z); if (d[i + X * (j + Y * l)] > 1.1) out.push([lo[0] + (i + 0.5) * step, lo[1] + (j + 0.5) * step, lo[2] + (l + 0.5) * step]) } return out }
/** lessSets(sets, sight, eyes) -> { sets: [{ levels, at, cards, first, lamp }], tiles }: coarser meshes and pictures of plants that stand somewhere, taken from where they are seen. */
export function lessSets(list, sight, eyes, { tile = 64, ways = 6, tiles = [] } = {}) {
  const sets = list.map(s => {
    const m = s.mesh, P = m.position; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const e = i % 3; lo[e] = Math.min(lo[e], P[i]); hi[e] = Math.max(hi[e], P[i]) } const mid = lo.map((v, e) => (v + hi[e]) / 2), r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, at = new Float32Array(s.count * 4), from = [], few = Math.max(1, Math.ceil(s.count * eyes.length / 1400))
    for (let i = 0; i < s.count; i++) { const o = i * 16, M = mat3(s.matrices, o), c = [0, 1, 2].map(e => s.matrices[o + 12 + e] + M[0][e] * mid[0] + M[1][e] * mid[1] + M[2][e] * mid[2]), R = r * Math.max(...M.map(v => Math.hypot(...v))); at.set([...c, R], i * 4); for (let k = i % few; k < eyes.length; k += few) { const v = [0, 1, 2].map(e => eyes[k][e] - c[e]), l = Math.hypot(...v); if (l > 2.2 && l < 22 && sight.clear(...eyes[k], ...c, Math.max(0.7, R))) from.push(un(solve(M, v))) } }
    const n = m.triangles, levels = n > 160 ? fold(m, n > 1000 ? [Math.round(n * 0.3), Math.round(n * 0.1)] : [Math.round(n * 0.32)], { ink: m.ink }) : [], list = fewWays(from.length > 600 ? from.filter((_, i) => i % Math.ceil(from.length / 600) === 0) : from, s.count > 12 ? ways : Math.min(ways, 5)), first = tiles.length, whole = m.clear?.length ? { ...m, index: Uint32Array.from([...m.index, ...m.clear]) } : m
    let lamp = [0, 0, 0], sum = 1e-6; const L = m.lamp ?? m.ink; for (let i = 0; i < m.count; i++) { const w = m.glow[i]; sum += w; for (let e = 0; e < 3; e++) lamp[e] += L[i * 3 + e] * w } lamp = lamp.map(v => v / sum)
    const cards = list.map(w => { const t = paint(whole, w, tile); tiles.push(t); return { way: w, centre: t.centre, right: t.right.map(v => v * t.half[0]), up: t.up.map(v => v * t.half[1]) } }); return { levels, at, cards, first, lamp }
  }); return { sets, tiles }
}
/**
 * lessOf(place, grid) -> { less, more }. less: what src/three/gorge-crowd.js draws the stone, the moss and the small plants with, { rock, sets, carpets, atlas }.
 * more(sets) -> { sets, less: { sets, atlas } }: the same for plants that arrive later. place: { rock, sets, carpets, views, flight }; grid: its light.
 */
export function lessOf(g, grid, { tile = 64, ways = 6 } = {}) {
  const sight = createSight(gridOf(grid)), eyes = eyesOf(g, grid), { sets, tiles } = lessSets(g.sets, sight, eyes, { tile, ways }); let x = 7; const rnd = () => { x = Math.imul(x, 1103515245) + 12345 >>> 0; return (x >>> 8 & 0xffff) / 65536 }
  const carpets = g.carpets.map(K => { const m = handful(K.tuft, K.lit, rnd), first = tiles.length; for (const w of [[0, 0.3, 1], [1, 0.3, 0.1], [0.05, 1, 0.05]]) tiles.push(paint(m, un(w), tile)); return { ...clumpsOf(K, 0.36), first } })
  return { less: { rock: rockBlocks(g.rock), sets, carpets, atlas: atlasOf(tiles, tile) }, more(list) { const l = lessSets(list, sight, eyes, { tile, ways }); return { sets: list, less: { sets: l.sets, atlas: atlasOf(l.tiles, tile) } } } }
}
