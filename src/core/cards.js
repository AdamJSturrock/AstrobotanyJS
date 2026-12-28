// Card plants: a grown plant as a few hundred textured triangles, for the middle distance and for phones. The main stems stay solid
// and light; leaves, fronds, flowers and arms become cards, each with a picture of its own part of the plant. All pictures share one
// atlas (colour and cut-out, facing, light), so a plant is one draw call, an ordinary alpha-tested mesh any engine can load.
//
// No three.js and no canvas: the pictures are drawn by the small rasteriser below, so this runs in node, a worker and on a phone, and the
// same plant always gives the same bytes.
//
//   1. sort     which pieces are bodies (kept solid) and which are leafage, and what each piece grows from (from budget.js)
//   2. group    leafage is split into the few groups that lie flattest: whole fronds, heads, sprays or branches
//   3. picture  each group is drawn from square on. A thick group gets a second card across the first, so it never vanishes edge on
//   4. fit      each card becomes a strip, trimmed to the outline of its picture and bent to its depth
//   5. move     every corner takes the wind, the pivot and the birth of the mesh it stands for, so cards sway with the full plant
//
// The ideas of a picture card per frond, flower and leafy branch, of fitting a card to its outline in strips, and of rounded shading and
// inner shade are ProcThreeTree's (MIT, Copyright (c) 2026 SamG-Coder and contributors: src/plants/patch-cards.js, frond-cards.js,
// src/impostor-outline.js, src/leaf-rounding.js, src/foliage.js). There each species has its own drawing; here any mesh is read instead,
// so the code is new, except the rounded normals, which follow leaf-rounding.js.
import { fourthIn } from '../dim/warp.js'
import { CALM, ROLE } from '../motion.js'
import { hosts, lighten, look, piecesOf, weld } from './budget.js'

/** Options when none are given. triangles: about the most there may be. atlas: pixels a side. span: 'spray' cuts leafage where that
 *  shows least, 'branch' gives a card a whole branch or frond with all it carries. solid: the share of the triangles for stems.
 *  rounded 0..1: how far the light falls on a crown as on one round mass. shade 0..1: how much darker its inside is. */
export const CARDS = { triangles: 600, atlas: 1024, span: 'spray', solid: 0.4, rounded: 0.5, shade: 0.35 }

const S = 2 // samples along a pixel's side
const GUTTER = 3
const { abs, ceil, floor, hypot, max, min, round, sqrt } = Math
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a, or = [0, 1, 0]) => { const l = hypot(a[0], a[1], a[2]); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : or }
const toSRGB = x => x <= 0.0031308 ? max(0, x) * 12.92 : 1.055 * min(1, x) ** (1 / 2.4) - 0.055
const ENC = Uint8Array.from({ length: 4097 }, (_, i) => round(toSRGB(i / 4096) * 255)), DEC = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
const enc = x => ENC[x <= 0 ? 0 : x >= 1 ? 4096 : x * 4096 + 0.5 | 0]

/** Why a plant cannot stand as cards, in plain words, or null when it can. d: mesh data from grow(). */
export function whyNotCards(d) {
  const genes = { ...CALM, ...d.genome?.genes }
  if (d.lenses?.length) return 'it carries a lens, which bends what is behind it'
  if (genes.hyper > 0 && !d.folds) return 'it turns through the fourth dimension, so no picture of it stays true'
  if ((genes.xray ?? 0) > 0.3) return 'its skin is see-through, and a card is either there or not'
  if (!d.rise || !d.index.length) return 'it has no surface to take pictures of'
  if (d.glassCount) {
    // Clear skin counts by how much of the surface it is, since a card can only be there or not.
    const P = d.position, I = d.index, from = d.solidCount + d.thinCount; let clear = 0, all = 0
    for (let t = 0; t < I.length; t += 3) { const s = areaOf(P, I[t] * 3, I[t + 1] * 3, I[t + 2] * 3), w = s * (t < from ? 1 : 1 - d.glow[I[t] * 4 + 3] / 510); all += w; if (t >= from) clear += w }
    if (clear > all * 0.45) return 'it is mostly glass or jelly, and a card is either there or not'
  }
  return null
}
const areaOf = (P, a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; return hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2 }

// ------------------------------------------------ groups of pieces and how flat they lie

/** Axes and spreads of a cloud from its sums [mass, x, y, z, xx, yy, zz, xy, yz, xz]: { at, axes: longest first, spread: variances }. */
function axesOf(m) {
  const w = m[0] || 1e-30, at = [m[1] / w, m[2] / w, m[3] / w]
  const A = [[m[4] / w - at[0] ** 2, m[7] / w - at[0] * at[1], m[9] / w - at[0] * at[2]], [0, m[5] / w - at[1] ** 2, m[8] / w - at[1] * at[2]], [0, 0, m[6] / w - at[2] ** 2]]; A[1][0] = A[0][1]; A[2][0] = A[0][2]; A[2][1] = A[1][2]
  const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let sweep = 0; sweep < 12; sweep++) {
    if (abs(A[0][1]) + abs(A[0][2]) + abs(A[1][2]) < 1e-14 * (A[0][0] + A[1][1] + A[2][2])) break
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (abs(A[p][q]) < 1e-30) continue
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th < 0 ? -1 : 1) / (abs(th) + sqrt(th * th + 1)), c = 1 / sqrt(t * t + 1), s = t * c
      for (let k = 0; k < 3; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y }
      for (let k = 0; k < 3; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y }
      for (let k = 0; k < 3; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y }
    }
  }
  const o = [0, 1, 2].sort((a, b) => A[b][b] - A[a][a])
  return { at, axes: o.map(i => unit([V[0][i], V[1][i], V[2][i]])), spread: o.map(i => max(0, A[i][i])) }
}

const NEAR = 0.09 // how much a group minds being wide, against being thick
/** How badly one card stands for a group: how thick it is, and a little how wide. */
const errorOf = m => { const { spread: [a, b, c] } = axesOf(m); return m[0] * (c + NEAR * (a + b)) }
const sumOf = units => { const m = new Float64Array(10); for (const u of units) for (let k = 0; k < 10; k++) m[k] += u.m[k]; return m }

/** Splits a list of units in the two halves that lie flattest, or null. */
function halve(units, axes) {
  let best = null
  for (const ax of [axes.axes[0], axes.axes[2]]) {
    const key = u => dot(ax, u.at) - dot(ax, axes.at); let side = units.map(u => key(u) > 0)
    let score = Infinity
    for (let round = 0; round < 5; round++) {
      const A = units.filter((_, i) => side[i]), B = units.filter((_, i) => !side[i]); if (!A.length || !B.length) break
      const mA = sumOf(A), mB = sumOf(B), a = axesOf(mA), b = axesOf(mB), s = mA[0] * (a.spread[2] + NEAR * (a.spread[0] + a.spread[1])) + mB[0] * (b.spread[2] + NEAR * (b.spread[0] + b.spread[1]))
      if (s < score) { score = s; if (!best || s < best.score) best = { score: s, parts: [{ units: A, m: mA }, { units: B, m: mB }] } } else break
      const far = (g, u) => { const x = u.at[0] - g.at[0], y = u.at[1] - g.at[1], z = u.at[2] - g.at[2], n = g.axes[2], h = x * n[0] + y * n[1] + z * n[2]; return h * h + NEAR * (x * x + y * y + z * z) }
      side = units.map(u => far(a, u) < far(b, u))
    }
  }
  return best
}

// ------------------------------------------------ pictures

let pool = 0, floats = [], ints = null
/** Buffers for one shot, used again by the next. */
const buffers = n => { if (n > pool) { pool = ceil(n * 1.3); floats = Array.from({ length: 4 }, () => new Float32Array(pool)); ints = new Int32Array(pool) } return [...floats.map(a => a.subarray(0, n)), ints.subarray(0, n)] }
/** Draws triangles from square on into a tile: which triangle is in front at every sample, where on it, and how deep. */
function shoot(d, tris, view, scale, w, h) {
  const clear = (d.solidCount + d.thinCount) / 3, deep = d.box * 4 // clear skin lies behind all else, so what is inside it shows
  const P = d.position, I = d.index, W = w * S, H = h * S, { o, u, v, n, lo } = view, k = scale * S, [Z, U, V, back, T] = buffers(W * H); Z.fill(-1e9); back.fill(1e9); T.fill(-1)
  const ou = dot(o, u) + lo[0], ov = dot(o, v) + lo[1], on = dot(o, n), pad = GUTTER * S
  for (let q = 0; q < tris.length; q++) {
    const t = tris[q] * 3, a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3
    const ax = (P[a] * u[0] + P[a + 1] * u[1] + P[a + 2] * u[2] - ou) * k + pad, ay = (P[a] * v[0] + P[a + 1] * v[1] + P[a + 2] * v[2] - ov) * k + pad, az = P[a] * n[0] + P[a + 1] * n[1] + P[a + 2] * n[2] - on
    const bx = (P[b] * u[0] + P[b + 1] * u[1] + P[b + 2] * u[2] - ou) * k + pad, by = (P[b] * v[0] + P[b + 1] * v[1] + P[b + 2] * v[2] - ov) * k + pad, bz = P[b] * n[0] + P[b + 1] * n[1] + P[b + 2] * n[2] - on
    const cx = (P[c] * u[0] + P[c + 1] * u[1] + P[c + 2] * u[2] - ou) * k + pad, cy = (P[c] * v[0] + P[c + 1] * v[1] + P[c + 2] * v[2] - ov) * k + pad, cz = P[c] * n[0] + P[c + 1] * n[1] + P[c + 2] * n[2] - on
    const x0 = max(0, ceil(min(ax, bx, cx) - 0.5)), x1 = min(W - 1, floor(max(ax, bx, cx) - 0.5)), y0 = max(0, ceil(min(ay, by, cy) - 0.5)), y1 = min(H - 1, floor(max(ay, by, cy) - 0.5)); if (x0 > x1 || y0 > y1) continue
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (area > -1e-9 && area < 1e-9) continue
    const s = 1 / area
    for (let y = y0; y <= y1; y++) {
      const Y = y + 0.5
      for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, e = ((bx - X) * (cy - Y) - (by - Y) * (cx - X)) * s; if (e < 0) continue
        const f = ((cx - X) * (ay - Y) - (cy - Y) * (ax - X)) * s; if (f < 0 || e + f > 1) continue
        let z = az * e + bz * f + cz * (1 - e - f); const j = y * W + x; if (z < back[j]) back[j] = z
        if (tris[q] >= clear) z -= deep; if (z > Z[j]) { Z[j] = z; T[j] = tris[q]; U[j] = e; V[j] = f }
      }
    }
  }
  if (clear < d.index.length / 3) for (let j = 0; j < Z.length; j++) if (T[j] >= clear) Z[j] += deep
  return { W, H, Z, T, U, V, back }
}

/** The atlas while it is painted: linear colour times cover, facing, light, and the smaller copies made at the end. */
class Atlas {
  constructor(size) { this.size = size; const n = size * size * 4; this.ink = new Uint8Array(n); this.face = new Uint8Array(n); this.glow = new Uint8Array(n); this.lit = false }
  /** Averages a shot's samples into the tile at x, y. tone(p) darkens the inside of a crown; full: a stem's picture, with no holes. */
  put(d, shot, view, x, y, w, h, { full = false, tone = null, flat = 0 } = {}) {
    const { W, T, U, V } = shot, { u: du, v: dv, n: dn } = view, I = d.index, K = d.ink, G = d.glow, N = d.normal, sk = d.skin, P = d.position, A = this.size, c = new Float64Array(12)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let on = 0; c.fill(0)
      for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
        const s = (j * S + b) * W + i * S + a, t = T[s]; if (t < 0) continue
        const e = U[s], f = V[s], g = 1 - e - f, p = I[t * 3], q = I[t * 3 + 1], r = I[t * 3 + 2]; on++
        const mix = (B, w, k) => B[p * w + k] * e + B[q * w + k] * f + B[r * w + k] * g
        let nx = mix(N, 3, 0), ny = mix(N, 3, 1), nz = mix(N, 3, 2), X = nx * du[0] + ny * du[1] + nz * du[2], Y = nx * dv[0] + ny * dv[1] + nz * dv[2], F = nx * dn[0] + ny * dn[1] + nz * dn[2]
        if (F < 0) { X = -X; Y = -Y; F = -F } // a leaf seen from its back is lit from its back
        const l = hypot(X, Y, F) || 1, k = tone ? tone(mix(P, 3, 0), mix(P, 3, 1), mix(P, 3, 2)) : 1
        for (let m = 0; m < 3; m++) { const v = mix(K, 4, m) / 255; c[m] += v * v * k; const z = mix(G, 4, m) / 255; c[4 + m] += z * z * mix(G, 4, 3) / 255 }
        c[3] += mix(K, 4, 3) / 255; c[7] += X / l; c[8] += Y / l; c[9] += mix(sk, 4, 1) / 255
      }
      if (!on) continue
      const z = ((y + j) * A + x + i) * 4, k = 1 / on; for (let m = 0; m < 3; m++) { this.ink[z + m] = enc(c[m] * k); this.glow[z + m] = enc(c[4 + m] * k) }
      this.ink[z + 3] = round(on / (S * S) * 255); this.glow[z + 3] = 255; const s = 1 - flat; this.face[z] = round((c[7] * k * s * 0.5 + 0.5) * 255); this.face[z + 1] = round((c[8] * k * s * 0.5 + 0.5) * 255); this.face[z + 2] = round(c[3] * k * 255); this.face[z + 3] = round(c[9] * k * 255)
      if (c[4] + c[5] + c[6] > 0.004 * on) this.lit = true
      if (full) { this.face[z] = this.face[z + 1] = 128 }
    }
  }
  /** Spreads colour under the empty pixels and makes the smaller copies, so no edge has a dark rim at any distance. */
  finish(full) {
    const levels = [{ size: this.size, ink: this.ink, face: this.face, glow: this.glow }]
    while (levels[levels.length - 1].size > 1) {
      const a = levels[levels.length - 1], n = a.size >> 1, b = { size: n, ink: new Uint8Array(n * n * 4), face: new Uint8Array(n * n * 4), glow: new Uint8Array(n * n * 4) }, m = a.size
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const q = [(y * 2 * m + x * 2) * 4, (y * 2 * m + x * 2 + 1) * 4, ((y * 2 + 1) * m + x * 2) * 4, ((y * 2 + 1) * m + x * 2 + 1) * 4], o = (y * n + x) * 4; let w = 0, s = 0
        for (const i of q) { w += a.ink[i + 3]; s = max(s, a.glow[i + 3]) } if (!w) continue
        for (let k = 0; k < 3; k++) { let c = 0, g = 0; for (const i of q) { const v = a.ink[i + 3]; c += DEC[a.ink[i + k]] * v; g += DEC[a.glow[i + k]] * v } b.ink[o + k] = enc(c / w); b.glow[o + k] = enc(g / w) }
        for (let k = 0; k < 4; k++) { let c = 0; for (const i of q) c += a.face[i + k] * a.ink[i + 3]; b.face[o + k] = round(c / w) }
        b.ink[o + 3] = max(1, round(w / 4)); b.glow[o + 3] = s
      }
      levels.push(b)
    }
    for (let l = levels.length - 2; l >= 0; l--) {
      const a = levels[l], b = levels[l + 1], m = a.size
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const o = (y * m + x) * 4; if (a.ink[o + 3]) continue; const i = ((y >> 1) * b.size + (x >> 1)) * 4; for (let k = 0; k < 3; k++) { a.ink[o + k] = b.ink[i + k]; a.glow[o + k] = b.glow[i + k] } for (let k = 0; k < 4; k++) a.face[o + k] = b.face[i + k] }
    }
    for (const l of levels) for (let i = 3; i < l.glow.length; i += 4) l.glow[i] = 255
    // Stems have no holes, right to the edge of their pictures, in every smaller copy.
    levels.forEach((l, i) => { const k = 1 / (1 << i); for (const { x, y, w, h } of full) for (let Y = floor(y * k); Y < min(l.size, ceil((y + h) * k)); Y++) for (let X = floor(x * k); X < min(l.size, ceil((x + w) * k)); X++) l.ink[(Y * l.size + X) * 4 + 3] = 255 })
    return levels
  }
}

/** Thin leaves average away as a picture shrinks. Scales the cut-out of a tile, in every copy, so that as much of it passes the cut at
 *  half as is really covered. */
function keepCover(levels, tile, most) {
  let cover = 0
  for (let i = 0; i < levels.length; i++) {
    const l = levels[i], k = 1 / (1 << i), x0 = floor(tile.x * k), x1 = min(l.size, ceil((tile.x + tile.w) * k)), y0 = floor(tile.y * k), y1 = min(l.size, ceil((tile.y + tile.h) * k)); if (tile.w * k < 3 || tile.h * k < 3) break
    const bins = new Uint32Array(256); let n = 0, sum = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const a = l.ink[(y * l.size + x) * 4 + 3]; bins[a]++; sum += a; n++ }
    if (!i) cover = sum / 255 / n
    let cut = 255, seen = bins[255]; while (cut > 2 && seen < cover * n) seen += bins[--cut]
    const s = clamp(127.5 / max(1, cut), 1, most); if (s <= 1.001) continue
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const j = (y * l.size + x) * 4 + 3; l.ink[j] = min(255, round(l.ink[j] * s)) }
  }
}

/** Shelves of tiles, tallest first, at the largest scale (pixels a metre) that fits. Sets x, y, w, h on each. */
function pack(tiles, size, most) {
  const order = [...tiles].sort((a, b) => b.high * b.fine - a.high * a.fine || b.wide * b.fine - a.wide * a.fine || a.id - b.id), lay = s => {
    let x = 0, y = 0, row = 0
    for (const t of order) { const w = max(4, ceil(t.wide * s * t.fine)) + GUTTER * 2, h = max(4, ceil(t.high * s * t.fine)) + GUTTER * 2; if (w > size || h > size) return false; if (x + w > size) { x = 0; y += row; row = 0 } if (y + h > size) return false; t.x = x; t.y = y; t.w = w; t.h = h; x += w; row = max(row, h) }
    return true
  }
  let lo = 0, hi = most; if (lay(hi)) return hi
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (lay(m)) lo = m; else hi = m }
  lay(lo); return lo
}

// ------------------------------------------------ fitting a strip to a picture

const COLS = 48
/** The outline and depth of a picture, coarsely: for each of COLS steps along it, how far it reaches each way, and its depth there in three rows. */
function outline(shot, scale) {
  const { W, H, Z, T, back } = shot, k = scale * S, pad = GUTTER * S, n = min(COLS, max(4, W - pad * 2)), step = (W - pad * 2) / n, lo = new Float32Array(n).fill(1e9), hi = new Float32Array(n).fill(-1e9), pts = [], every = max(1, floor(sqrt(W * H / 500)))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x; if (T[j] < 0) continue; const c = clamp(floor((x - pad) / step), 0, n - 1), Y = (y + 0.5 - pad) / k; if (Y < lo[c]) lo[c] = Y; if (Y > hi[c]) hi[c] = Y
    if (x % every === 0 && y % every === 0) pts.push((x + 0.5 - pad) / k, Y, (Z[j] + back[j]) / 2)
  }
  return { n, len: (W - pad * 2) / k, high: (H - pad * 2) / k, edge: (GUTTER - 1) / scale, lo, hi, pts: Float64Array.from(pts) }
}
/** A strip of K stretches round an outline, bent to its depth in `rows` rows (2 or 3): { knots, low, high, z, cost, waste, bend }. */
function strip(o, K, rows) {
  const knots = Array.from({ length: K + 1 }, (_, i) => i / K * o.len), step = o.len / o.n, low = new Float64Array(K + 1).fill(1e9), high = new Float64Array(K + 1).fill(-1e9)
  // Start from the outline at the knots and push out until everything between them is inside.
  for (let i = 0; i <= K; i++) { const c = clamp(round(knots[i] / step - 0.5), 0, o.n - 1); for (const q of [c, c - 1, c + 1]) if (o.hi[q] >= o.lo[q] && low[i] > 1e8) { low[i] = o.lo[q]; high[i] = o.hi[q] } }
  let ends = 0, sum = 0; for (let c = 0; c < o.n; c++) if (o.hi[c] >= o.lo[c]) { sum += (o.lo[c] + o.hi[c]) / 2; ends++ } const mid = ends ? sum / ends : 0; for (let i = 0; i <= K; i++) if (low[i] > 1e8) low[i] = high[i] = mid
  for (let pass = 0; pass < 6; pass++) for (let c = 0; c < o.n; c++) {
    if (o.hi[c] < o.lo[c]) continue
    for (const x of [c * step, (c + 1) * step]) { const i = min(K - 1, floor(x / o.len * K)), t = clamp((x - knots[i]) / (knots[i + 1] - knots[i])), s = t * t + (1 - t) * (1 - t); let e = o.hi[c] - (high[i] * (1 - t) + high[i + 1] * t); if (e > 0) { high[i] += e * (1 - t) / s; high[i + 1] += e * t / s } e = low[i] * (1 - t) + low[i + 1] * t - o.lo[c]; if (e > 0) { low[i] -= e * (1 - t) / s; low[i + 1] -= e * t / s } }
  }
  for (let i = 0; i <= K; i++) { low[i] = max(low[i], -o.edge); high[i] = min(high[i], o.high + o.edge) } // never past its own picture
  // Depth at every corner: the least-squares plane of what lies near it, pulled to the mean where little does.
  const z = new Float64Array((K + 1) * rows), P = o.pts; let zl = 1e9, zh = -1e9; for (let q = 2; q < P.length; q += 3) { if (P[q] < zl) zl = P[q]; if (P[q] > zh) zh = P[q] }
  const sx = o.len / K * 0.6, wide = max(...high) - min(...low), sy = max(1e-9, wide / (rows - 1) * 0.6)
  for (let i = 0; i <= K; i++) for (let r = 0; r < rows; r++) {
    const X = knots[i], Y = low[i] + (high[i] - low[i]) * r / (rows - 1); let w = 0, x = 0, y = 0, zz = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0
    for (let q = 0; q < P.length; q += 3) { const a = (P[q] - X) / sx, b = (P[q + 1] - Y) / sy, e = a * a + b * b; if (e > 9) continue; const g = 1 / (1 + e * e); w += g; x += a * g; y += b * g; zz += P[q + 2] * g; xx += a * a * g; yy += b * b * g; xy += a * b * g; xz += a * P[q + 2] * g; yz += b * P[q + 2] * g }
    if (!(w > 1e-9)) { z[i * rows + r] = P.length ? (zl + zh) / 2 : 0; continue }
    x /= w; y /= w; zz /= w; xx = xx / w - x * x + 0.05; yy = yy / w - y * y + 0.05; xy = xy / w - x * y; xz = xz / w - x * zz; yz = yz / w - y * zz; const D = xx * yy - xy * xy, gx = (xz * yy - yz * xy) / D, gy = (yz * xx - xz * xy) / D
    z[i * rows + r] = clamp(zz - gx * x - gy * y, zl, zh)
  }
  // What this strip gets wrong: empty card that is drawn for nothing, and depth it does not follow.
  let area = 0, full = 0; for (let i = 0; i < K; i++) area += (high[i] - low[i] + high[i + 1] - low[i + 1]) / 2 * o.len / K; for (let c = 0; c < o.n; c++) if (o.hi[c] > o.lo[c]) full += (o.hi[c] - o.lo[c]) * step
  let bend = 0, m = 0; for (let q = 0; q < P.length; q += 6) { const i = min(K - 1, floor(P[q] / o.len * K)), t = P[q] / o.len * K - i, l = low[i] * (1 - t) + low[i + 1] * t, h = high[i] * (1 - t) + high[i + 1] * t, s = clamp((P[q + 1] - l) / max(1e-9, h - l)) * (rows - 1), r = min(rows - 2, floor(s)), f = s - r, at = k => z[k * rows + r] * (1 - f) + z[k * rows + r + 1] * f; bend += (P[q + 2] - at(i) * (1 - t) - at(i + 1) * t) ** 2; m++ }
  return { K, rows, knots, low, high, z, cost: K * 2 * (rows - 1), waste: max(0, area - full), bend: m ? bend / m : 0, area }
}

// ------------------------------------------------ the plant

/** Only some triangles of a mesh, as mesh data of its own. */
function only(d, tris) {
  const to = new Map(), index = new Uint32Array(tris.length * 3), old = []; tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = d.index[t * 3 + k]; let n = to.get(v); if (n === undefined) { to.set(v, n = old.length); old.push(v) } index[i * 3 + k] = n } })
  const cut = (A, s) => { if (!A) return A; const o = new A.constructor(old.length * s); old.forEach((v, i) => { for (let k = 0; k < s; k++) o[i * s + k] = A[v * s + k] }); return o }
  return { ...d, lenses: undefined, count: old.length, position: cut(d.position, 3), normal: cut(d.normal, 3), ink: cut(d.ink, 4), glow: cut(d.glow, 4), skin: cut(d.skin, 4), bind: cut(d.bind, 4), root: cut(d.root, 4), ride: cut(d.ride, 4), rise: cut(d.rise, 4), hyper: null, index, solidCount: index.length, thinCount: 0, glassCount: 0, triangles: tris.length }
}

/**
 * cardPlant(meshData, options) -> mesh data of the same plant as light stems and textured cards, with { uv, atlas, cards } besides.
 * options: see CARDS. atlas: { size, levels: [{ size, ink, face, glow }], lit }: RGBA bytes, first the full size, then its smaller
 * copies. ink: sRGB colour and cut-out (at half); face: facing across the card (x, y), occlusion, gloss; glow: sRGB light.
 * cards: { count, solid (triangles of stems), closed (how many of those, first in the index, have an inside nobody sees), leaf (triangles of cards), scale (pixels a metre), ms }.
 * Throws with the reason when a plant cannot stand as cards; ask whyNotCards first if any plant may come.
 */
export function cardPlant(d, options = {}) {
  const o = { ...CARDS, ...options }, began = performance.now(), why = whyNotCards(d)
  if (why) throw new Error(`${d.genome?.name?.common ?? 'This plant'} cannot stand as cards: ${why}.`)
  if (!(o.triangles >= 60)) throw new RangeError(`A card plant needs at least 60 triangles, not ${o.triangles}.`)
  if (!Number.isInteger(Math.log2(o.atlas)) || o.atlas < 128 || o.atlas > 4096) throw new RangeError(`A card plant's atlas is 128, 256, 512, 1024, 2048 or 4096 pixels, not ${o.atlas}.`)
  if (o.span !== 'spray' && o.span !== 'branch') throw new RangeError("A card holds a 'spray' or a 'branch'.")
  const P = d.position, I = d.index, w = weld(d), { of, all } = piecesOf(d, w), big = max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2]), branchy = o.span === 'branch'
  hosts(d, of, all, big * 0.02); look(d, w, of, all, 150)

  // Every triangle of every piece, and the sums that say where a piece lies and how flat.
  for (const p of all) { p.m = new Float64Array(10); p.t = []; p.kids = [] }
  for (let t = 0; t < I.length / 3; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, q = all[of[I[t * 3]]]; if (!q) continue; const s = areaOf(P, a, b, c); if (!(s > 0)) continue
    q.t.push(t); const m = q.m, sx = P[a] + P[b] + P[c], sy = P[a + 1] + P[b + 1] + P[c + 1], sz = P[a + 2] + P[b + 2] + P[c + 2], k = s / 12; m[0] += s; m[1] += s * sx / 3; m[2] += s * sy / 3; m[3] += s * sz / 3
    m[4] += k * (P[a] ** 2 + P[b] ** 2 + P[c] ** 2 + sx * sx); m[5] += k * (P[a + 1] ** 2 + P[b + 1] ** 2 + P[c + 1] ** 2 + sy * sy); m[6] += k * (P[a + 2] ** 2 + P[b + 2] ** 2 + P[c + 2] ** 2 + sz * sz)
    m[7] += k * (P[a] * P[a + 1] + P[b] * P[b + 1] + P[c] * P[c + 1] + sx * sy); m[8] += k * (P[a + 1] * P[a + 2] + P[b + 1] * P[b + 2] + P[c + 1] * P[c + 2] + sy * sz); m[9] += k * (P[a] * P[a + 2] + P[b] * P[b + 2] + P[c] * P[c + 2] + sx * sz)
  }
  const pieces = all.filter(p => p.m[0] > 0), seen = pieces.reduce((s, p) => s + p.seen, 0) || 1
  for (const p of pieces) { p.a = axesOf(p.m); p.girth = p.m[0] / max(p.size, 1e-9) / 12.6 / big; p.flat = sqrt(p.a.spread[2] / (p.a.spread[1] || 1e-30)) }

  // ---- 1. bodies: stems and trunks thick enough to see round, and large shapes that no flat card could be.
  const least = branchy ? 0.013 : 0.0065, want = pieces.filter(p => p.role !== ROLE.FALL && (
    p.list !== 1 && p.girth > least && p.size > big * 0.05 && p.seen > seen * 0.008 || p.seen > seen * 0.045 && p.flat > 0.22 || p.list === 1 && p.seen > seen * 0.02 && p.flat > 0.1 && p.t.length > 60 && !p.kids.length && sqrt(p.a.spread[2]) > big * 0.02 || p.role === ROLE.ROOT && p.seen > seen * 0.03))
  for (const p of want) { const long = p.size / big; p.least = p.list === 1 ? 24 : max(8, round((p.girth > 0.02 ? 6 : 4) * (1 + long * 12))); p.worth = p.seen / p.least }
  const bodies = []; let used = 0; const room = o.triangles * o.solid; for (const p of [...want].sort((a, b) => b.worth - a.worth || a.id - b.id)) if (used + p.least <= room) { bodies.push(p); used += p.least; p.body = true }
  let leafage, solidRoom; const light = new Map()
  for (;;) {
    // Knobs, scales and spots that hardly stand out from a stem are painted on it: a card for them would lie inside the stem.
    for (const p of pieces) { const h = !p.body && p.on >= 0 ? all[p.on] : null; if (h?.body && p.role !== ROLE.FALL && p.size < h.girth * big * 1.5) { p.painted = p.size < h.girth * big * 0.75; (h.paint ??= []).push(p) } }
    // What glows inside a clear stem would be shut in by a solid one: it is painted on it as well.
    for (const h of bodies) if (h.list === 2 && sqrt(h.a.spread[1]) < big * 0.08) for (const p of pieces) if (!p.body && !p.painted && p.list !== 2 && p.role !== ROLE.FALL && [0, 1, 2].every(k => p.lo[k] > h.lo[k] - big * 0.004 && p.hi[k] < h.hi[k] + big * 0.004)) { p.painted = true; (h.paint ??= []).push(p) }
    leafage = pieces.filter(p => !p.body && !(p.painted))
    // With hardly any leafage the stems may have everything.
    const share = leafage.reduce((s, p) => s + p.seen, 0) / seen; solidRoom = share < 0.02 ? o.triangles : max(used, min(room * 1.4, o.triangles * (1 - share)))
    // Some shapes, a long coil above all, cannot be thinned as far as their share. When that breaks the budget, the one that overspends most becomes a card.
    const every = bodies.reduce((s, p) => s + sqrt(p.seen * p.least), 0) || 1; let total = 0, worst = null, over = 0
    for (const p of bodies) { const may = max(p.least, solidRoom * sqrt(p.seen * p.least) / every), was = light.get(p), m = was?.may === may ? was.m : lighten(only(d, p.t), may, true), n = m.index.length / 3; light.set(p, { may, m }); total += n; if (n - may > over) { over = n - may; worst = p } }
    if (total <= o.triangles * 1.02 || !worst) break
    bodies.splice(bodies.indexOf(worst), 1); used -= worst.least; worst.body = false; for (const p of pieces) { p.painted = false; p.paint = undefined }
  }

  // ---- 2. groups. A unit is a piece with all that grows from it; one that is too large for a card falls apart into its own parts.
  for (const p of leafage) { const h = p.on >= 0 ? all[p.on] : null; if (h && !h.body && !h.painted && h.m[0] > 0 && h.role !== ROLE.FALL && p.role !== ROLE.FALL) { h.kids.push(p); p.held = true } }
  const makeUnit = top => { const parts = [], go = p => { parts.push(p); p.kids.forEach(go) }; go(top); const m = sumOf(parts), k = m[0] || 1; return { top, parts, m, at: [m[1] / k, m[2] / k, m[3] / k] } }
  const groupsOf = (units, fall) => units.length ? [{ units, m: sumOf(units), fall }] : [], tops = leafage.filter(p => !p.held)
  const groups = [...groupsOf(tops.filter(p => p.role !== ROLE.FALL).map(makeUnit), false), ...groupsOf(tops.filter(p => p.role === ROLE.FALL).map(makeUnit), true)]
  const thick = g => { const { spread: [a, b, c], axes } = g.a, r = sqrt(c / (b || 1e-30)); const level = abs(axes[2][1]) > 0.75; return !g.fall && sqrt(c) > big * (level ? 0.005 : 0.011) && r > (level ? 0.1 : 0.36) && a > 0 }
  const price = g => (g.a ??= axesOf(g.m), g.two ??= thick(g), g.fall ? 4 : g.two ? 9 : 6)
  let spent = groups.reduce((s, g) => s + price(g), 0); const leafRoom = o.triangles - solidRoom
  while (spent < leafRoom) {
    let best = null; for (const g of groups) { if (g.whole || g.fall) continue; g.e ??= errorOf(g.m); if (!best || g.e > best.e) best = g } if (!best) break
    if (best.units.length === 1) {
      const u = best.units[0], loose = u.top.kids.map(makeUnit); // A whole branch stays on one card unless it curls too much to lie on one.
      const curl = sqrt(best.a.spread[2]); if (!loose.length || branchy && !(curl > big * 0.022 && curl > sqrt(best.a.spread[1]) * 0.3)) { best.whole = true; continue }
      best.units = [{ top: u.top, parts: [u.top], m: u.top.m, at: u.top.a.at }, ...loose]
    }
    const cut = halve(best.units, best.a); if (!cut) { best.whole = true; continue }
    const parts = cut.parts, more = parts.reduce((s, g) => s + price(g), 0) - price(best); if (spent + more > leafRoom) { best.whole = true; continue }
    groups.splice(groups.indexOf(best), 1, ...parts); spent += more
  }

  // The crown, for rounded light and inner shade: the middle and reach of all the leafage.
  const crown = leafage.length ? axesOf(sumOf(leafage.filter(p => p.role !== ROLE.FALL))) : null, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of leafage) if (p.role !== ROLE.FALL) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p.lo[k]); hi[k] = max(hi[k], p.hi[k]) }
  const middle = [0, 1, 2].map(k => lo[k] + (k === 1 ? 0.35 : 0.5) * (hi[k] - lo[k])), reach = [0, 1, 2].map(k => max(1e-6, k === 1 ? hi[1] - middle[1] : (hi[k] - lo[k]) / 2))
  const many = leafage.length > 40 && crown && crown.spread[2] > (big * 0.06) ** 2 ? 1 : 0

  // ---- 3. pictures: what to draw from where.
  const tiles = [], jobs = []
  const tile = (tris, n, u, id, fine = 1) => {
    const v = cross(n, u), l = [1e9, 1e9], h = [-1e9, -1e9]; for (const t of tris) for (let k = 0; k < 3; k++) { const i = I[t * 3 + k] * 3, x = P[i] * u[0] + P[i + 1] * u[1] + P[i + 2] * u[2], y = P[i] * v[0] + P[i + 1] * v[1] + P[i + 2] * v[2]; if (x < l[0]) l[0] = x; if (x > h[0]) h[0] = x; if (y < l[1]) l[1] = y; if (y > h[1]) h[1] = y }
    const q = { id, tris, fine, view: { o: [0, 0, 0], u, v, n, lo: l }, wide: h[0] - l[0], high: h[1] - l[1] }; tiles.push(q); return q
  }
  for (const g of groups) {
    const { at, axes: [e1, , e3], spread } = g.a, tris = g.units.flatMap(u => u.parts.flatMap(p => p.t)); if (!tris.length) continue
    // A card faces out of the crown. A round group has no thin side of its own, so it takes the way out.
    const out = [(at[0] - middle[0]) / reach[0], (at[1] - middle[1]) / reach[1], (at[2] - middle[2]) / reach[2]]; let n = e3
    if (many && spread[2] > spread[1] * 0.45) { const q = dot(out, e1), a = out.map((x, k) => x - q * e1[k]); if (hypot(...a) > 0.25) n = unit(a) }
    if (dot(n, out) < 0 || abs(dot(n, out)) < 0.05 && n[1] < 0) n = n.map(x => -x)
    if (!g.two) { jobs.push({ g, n, tile: tile(tris, n, e1, tiles.length) }); continue }
    const side = cross(e1, n); jobs.push({ g, n, tile: tile(tris, n, e1, tiles.length) }, { g, n: side, tile: tile(tris, side, e1, tiles.length), second: true })
  }
  // A body is seen from the sides that most of its light copy faces; each of its triangles takes the picture it faces.
  const solids = []
  for (const p of bodies) {
    const { m } = light.get(p), T = m.index.length / 3, [e1, e2, e3] = p.a.axes, ways = [e2, e2.map(x => -x), e3, e3.map(x => -x), e1, e1.map(x => -x)], face = [], take = new Float64Array(6)
    for (let t = 0; t < T; t++) { const [a, b, c] = [0, 1, 2].map(k => m.index[t * 3 + k] * 3), N = cross([0, 1, 2].map(k => m.position[b + k] - m.position[a + k]), [0, 1, 2].map(k => m.position[c + k] - m.position[a + k])); face.push(N); let q = 0; ways.forEach((x, i) => { if (dot(x, N) > dot(ways[q], N)) q = i }); take[q] += hypot(...N) }
    const sum = take.reduce((a, b) => a + b, 0) || 1, use = ways.map((x, i) => i).filter(i => take[i] > sum * (i > 3 ? 0.07 : 0.03)), pics = new Map()
    const own = p.paint ? p.t.concat(...p.paint.map(q => q.t)) : p.t
    for (const i of use) pics.set(i, tile(own, ways[i], i > 3 ? e2 : e1, tiles.length, p.size > big * 0.2 ? 0.8 : 0.6))
    solids.push({ p, m, pics, pick: face.map(N => use.reduce((q, i) => dot(ways[i], N) > dot(ways[q], N) ? i : q, use[0])) })
  }
  // Pictures need not be finer than the mesh is ever seen as cards: the whole atlas high for the whole plant.
  const scale = pack(tiles, o.atlas, o.atlas / big * 1.5), atlas = new Atlas(o.atlas), full = []

  const crownTone = o.shade > 0 && many ? (x, y, z) => { const r = hypot((x - middle[0]) / reach[0], (y - middle[1]) / reach[1], (z - middle[2]) / reach[2]); return 1 - o.shade * (1 - min(1, r)) ** 1.2 } : null
  for (const j of jobs) { const t = j.tile, s = shoot(d, t.tris, t.view, scale, t.w, t.h); j.leafy = many && !j.g.fall && j.g.units.reduce((n, u) => n + u.parts.length, 0) > 5 ? 1 : 0; atlas.put(d, s, t.view, t.x, t.y, t.w, t.h, { tone: j.leafy ? crownTone : null, flat: j.leafy * o.rounded * 0.5 }); j.o = outline(s, scale) }
  for (const { pics } of solids) for (const t of pics.values()) { t.k = scale * t.fine; atlas.put(d, shoot(d, t.tris, t.view, t.k, t.w, t.h), t.view, t.x, t.y, t.w, t.h, { full: true }); full.push(t) }
  const levels = atlas.finish(full); for (const j of jobs) keepCover(levels, j.tile, 4)

  // ---- 4. strips. Every card starts as two triangles, and the rest go where they save the most empty card or follow the most depth.
  const fits = (j, K, rows) => (j.fit ??= {})[K * 2 + rows - 2] ??= strip(j.o, K, rows), wrong = (j, s) => s.waste * 0.35 + sqrt(s.bend) * sqrt(s.area) * 1.3
  let left = o.triangles - solids.reduce((s, b) => s + b.m.triangles, 0)
  for (const j of jobs) { j.s = fits(j, 1, 2); left -= 2 }
  const order = [...jobs].sort((a, b) => wrong(b, b.s) - wrong(a, a.s) || a.tile.id - b.tile.id)
  while (left > 1) {
    let best = null, gain = 0
    for (const j of order) { if (!j.next && wrong(j, j.s) / 2 <= gain) continue; j.next ??= (() => { let b = null, top = 0; const now = wrong(j, j.s); for (const [K, r] of [[1, 3], [2, 2], [2, 3], [3, 2], [3, 3], [4, 2], [4, 3], [5, 2], [6, 2], [6, 3], [8, 2]]) { const c = K * 2 * (r - 1); if (c <= j.s.cost || c > j.s.cost * 3) continue; const s = fits(j, K, r), g = (now - wrong(j, s)) / (c - j.s.cost); if (g > top) { top = g; b = s } } return { s: b, g: top } })(); if (j.next.s && j.next.s.cost - j.s.cost <= left && j.next.g > gain) { gain = j.next.g; best = j } }
    if (!best || gain < big * big * 1e-7) break
    left -= best.next.s.cost - best.s.cost; best.s = best.next.s; best.next = null
  }

  // ---- 5. the mesh.
  const out = { position: [], normal: [], uv: [], ink: [], glow: [], skin: [], bind: [], root: [], ride: [], rise: [], tangent: [], index: [] }, A = o.atlas; let count = 0
  const copy = (from, v, names) => { for (const [name, s] of names) for (let k = 0; k < s; k++) out[name].push(from[name][v * s + k]) }, KEEP = [['ink', 4], ['glow', 4], ['skin', 4], ['bind', 4], ['root', 4], ['ride', 4], ['rise', 4]]
  for (const { m, pics, pick } of solids.sort((a, b) => (a.p.list === 1) - (b.p.list === 1))) { // closed ones first: they need no backs
    const made = new Map()
    pick.forEach((way, t) => { const q = pics.get(way), { u, v, lo: l } = q.view; for (let k = 0; k < 3; k++) { const i = m.index[t * 3 + k], key = i * 8 + way; let n = made.get(key); if (n === undefined) { made.set(key, n = count++); const p = [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]]; out.position.push(...p); out.normal.push(m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2]); out.uv.push((q.x + clamp((dot(p, u) - l[0]) * q.k + GUTTER, 0.5, q.w - 0.5)) / A, (q.y + clamp((dot(p, v) - l[1]) * q.k + GUTTER, 0.5, q.h - 0.5)) / A); out.tangent.push(...u, 1); copy(m, i, KEEP) } out.index.push(n) } })
  }
  const solidTris = out.index.length / 3, closed = solids.reduce((s, { p, m }) => s + (p.list === 1 ? 0 : m.triangles), 0)
  for (const j of jobs) {
    const { g, s, tile: { view: { u, v, lo: l }, x: tx, y: ty } } = j, n = j.n, first = count, follow = g.follow ??= mover(d, g, big, I)
    const round = j.leafy * o.rounded, sole = g.units.every(q => q.parts.every(p => p.lo[1] > -big * 0.012)) ? big * 0.003 : -1e9 // what lies on the ground stays on it
    for (let i = 0; i <= s.K; i++) for (let r = 0; r < s.rows; r++) {
      const X = s.knots[i], Y = s.low[i] + (s.high[i] - s.low[i]) * r / (s.rows - 1), Z = s.z[i * s.rows + r], a = X + l[0], b = Y + l[1], p = [0, 1, 2].map(k => u[k] * a + v[k] * b + n[k] * Z); p[1] = max(p[1], sole)
      let N = n; if (round) { const c = [0, 1, 2].map(k => (p[k] - middle[k]) / reach[k]), f = hypot(...c); if (f > 0.02) { const away = unit(c.map((x, k) => x / f / reach[k])); N = unit(n.map((x, k) => x * (1 - round) + away[k] * round * (dot(away, n) < 0 && !j.second ? 0.5 : 1)), n) } }
      out.position.push(...p); out.normal.push(...N); out.uv.push((tx + GUTTER + X * scale) / A, (ty + GUTTER + Y * scale) / A); out.tangent.push(...u, 1); follow(p, out); count++
    }
    for (let i = 0; i < s.K; i++) for (let r = 0; r < s.rows - 1; r++) { const a = first + i * s.rows + r, b = a + s.rows; if ((i + r) % 2) out.index.push(a, b, a + 1, b, b + 1, a + 1); else out.index.push(a, b, b + 1, a, b + 1, a + 1) }
  }
  const lowest = [1e9, 1e9, 1e9], highest = [-1e9, -1e9, -1e9]; for (let i = 0; i < count * 3; i++) { const k = i % 3; lowest[k] = min(lowest[k], out.position[i]); highest[k] = max(highest[k], out.position[i]) }
  const index = Uint32Array.from(out.index)
  return {
    ...d, lenses: undefined, count, position: Float32Array.from(out.position), normal: Float32Array.from(out.normal), uv: Float32Array.from(out.uv), tangent: Float32Array.from(out.tangent), ink: Uint8Array.from(out.ink), glow: Uint8Array.from(out.glow), skin: Uint8Array.from(out.skin),
    bind: Uint16Array.from(out.bind), root: Int16Array.from(out.root), ride: Int16Array.from(out.ride), rise: Int16Array.from(out.rise), hyper: null, index, solidCount: 0, thinCount: index.length, glassCount: 0, min: lowest, max: highest, triangles: index.length / 3,
    atlas: { size: o.atlas, levels, lit: atlas.lit }, cards: { count: jobs.length, groups: groups.length, solid: solidTris, closed, leaf: index.length / 3 - solidTris, scale, ms: performance.now() - began },
  }
}

/** How a group moves. Returns follow(point, out), which writes a corner's motion: the wind of the mesh near it, and one pivot, birth and
 *  body for the whole group, so a card grows, closes and rides as one. */
function mover(d, g, big, I) {
  const verts = []; let all = 0; for (const u of g.units) for (const p of u.parts) all += p.t.length
  const every = max(1, floor(all / 260)); let k = 0; for (const u of g.units) for (const p of u.parts) for (const t of p.t) if (k++ % every === 0) verts.push(I[t * 3])
  // It hangs from the unit that is rooted lowest in the wind: the one nearest the stem.
  let top = null, low = Infinity; for (const u of g.units) { const f = u.top.foot, s = d.bind[f * 4] / 65535 - u.m[0] / (g.m[0] || 1) * 0.5; if (s < low) { low = s; top = u.top } }
  const foot = top.foot, q = 32767 / d.box, B = d.bind, K = d.skin, role = new Float64Array(8), ink = [0, 0, 0, 0], glow = [0, 0, 0, 0], skin = [0, 0, 0]; let part = 0
  for (const u of g.units) for (const p of u.parts) { role[p.role] += p.m[0]; if (p.part) part += p.m[0] }
  for (const v of verts) { for (let c = 0; c < 4; c++) { ink[c] += d.ink[v * 4 + c] / verts.length; glow[c] += d.glow[v * 4 + c] / verts.length } for (let c = 0; c < 3; c++) skin[c] += K[v * 4 + c] / verts.length }
  const main = role.indexOf(max(...role)), pure = role[main] > g.m[0] * 0.7 && part > g.m[0] * 0.5, lone = g.units.length === 1 && top.part, code = d.rise[foot * 4 + 3], bits = code < 0 ? code + 65535 : code
  // One part by itself keeps its own pivot and beat. A mixed or woody group has its foot for a pivot and only grows from there.
  const pivot = lone ? [0, 1, 2].map(c => d.root[foot * 4 + c]) : top.at.map(x => max(-32767, min(32767, round(x * q)))), axis = max(1, abs(d.root[foot * 4 + 3])), kind = g.fall ? ROLE.STEM : pure ? main : ROLE.STEM
  const flags = lone ? bits : (bits & ~31) | kind << 2 | 1, rise3 = flags > 32767 ? flags - 65535 : flags, phase = B[foot * 4 + 1]
  let swing = null, most = -1; for (const v of verts) if (B[v * 4 + 2] > most) { most = B[v * 4 + 2]; swing = v } const wave = swing === null ? 0 : B[swing * 4 + 3], P = d.position, near = (big * 0.03) ** 2
  return (p, out) => {
    let w = 0, flex = 0, amp = 0, along = 0; for (const v of verts) { const x = P[v * 3] - p[0], y = P[v * 3 + 1] - p[1], z = P[v * 3 + 2] - p[2], s = 1 / (x * x + y * y + z * z + near) ** 2; w += s; flex += B[v * 4] * s; amp += B[v * 4 + 2] * s; along += K[v * 4 + 3] * s }
    if (g.fall) { flex = amp = along = 0 }
    out.bind.push(round(flex / w), phase, round(amp / w), wave); out.ink.push(...ink.map(round)); out.glow.push(...glow.map(round)); out.skin.push(round(skin[0]), round(skin[1]), round(skin[2]), round(along / w))
    out.root.push(...pivot, pure || lone ? axis : -axis); for (let c = 0; c < 4; c++) out.ride.push(g.fall ? 0 : d.ride[foot * 4 + c]); for (let c = 0; c < 3; c++) out.rise.push(g.fall ? 0 : d.rise[foot * 4 + c]); out.rise.push(rise3)
  }
}
