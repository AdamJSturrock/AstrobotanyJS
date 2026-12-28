// Ground that gives way: a window that follows you and remembers what stood in it. No three.js here; src/three/press.js draws it.
//
// Parts of this file come from GroundsJS, https://github.com/maxliebscher/GroundsJS (src/reactive/field.js, stamp.js, terrain.js, history.js)
// SPDX-FileCopyrightText: 2026 Max Liebscher
// SPDX-License-Identifier: Apache-2.0
// CHANGED for AstrobotanyJS. From GroundsJS: the hash and the noise, the sole of three rounded rectangles and its tread, broken edges, lifting a share of the volume pressed down as a rim
// that a trodden floor does not take, the slide of what stands too steep into its lowest neighbour, a grid that stays in place as a ring, and pages that keep what has left it.
// New here: grounds that answer each in their own way (answers.js), plates that tip, paws and pads, healing by the clock, work by blocks of 16 x 16, half floats, a wide trace of old trails, and marks that light up.
import { ANSWERS, answerOf } from './answers.js'
import { Tile } from './tile.js'

export { ANSWERS, answerOf }
const { abs, floor, max, min, round, sqrt, exp } = Math
const B = 16, TICK = 1 / 60, FAR = 512, LATTICE = 4, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = t => t * t * (3 - 2 * t), smooth = (a, b, x) => ease(clamp((x - a) / (b - a)))
const hash = (x, z, s) => { let h = Math.imul(x, 0x5f356495) ^ Math.imul(z, 0x2c1b3c6d) ^ s; h = Math.imul(h ^ h >>> 16, 0x7feb352d); h = Math.imul(h ^ h >>> 15, 0x846ca68b); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const noise = (x, z, s) => { const i = floor(x), j = floor(z), u = ease(x - i), v = ease(z - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v }
const F = new Float32Array(1), I = new Uint32Array(F.buffer)
/** A number as a half float; the very small become 0. */
export const half = v => { F[0] = v; const b = I[0], e = (b >>> 23 & 255) - 112; return e <= 0 ? 0 : (b >>> 16 & 0x8000) | e << 10 | b >>> 13 & 1023 }
// A byte as a half float between 0 and 1, and back: what is packed and what is fresh lies in the map that way.
const HALF = Uint16Array.from({ length: 256 }, (_, i) => half(i / 255)), byteOf = v => v ? round(2 ** ((v >> 10) - 25) * (1024 + (v & 1023)) * 255) : 0
/** Metres that the ends of the far trace's scale stand for, down and up. */
export const FAR_DEEP = 0.15

/** Fine lines for light to run along, 256 across THREADS metres: r how near a thread is (1 on it, 0 a hand away), g how near a grain that can twinkle, b which grain, a slow clouds. Made once. */
export const THREADS = 2.6
let lines = null
export function threadNoise() {
  if (lines) return lines; const n = 256, t = new Tile(n, 'threads'), w = [t.fbm(5, 4), t.fbm(5, 4)], A = t.cells(7, { warp: w, k: 0.07 }), B2 = t.cells(19, { warp: w, k: 0.03 }), C = t.cells(47, { warp: w, k: 0.012 }), P = t.cells(64), g = t.even(t.fbm(4, 3)), g2 = t.even(t.fbm(6, 3)), d = new Uint8Array(n * n * 4), byte = x => Math.round(clamp(x) * 255)
  // Three nets, each finer than the one before, and each let go here and there, so that lines end and fork instead of closing into cells.
  for (let i = 0; i < n * n; i++) { const e = min(A.edge[i] / 7 + max(0, g[i] - 0.9) * 0.012, B2.edge[i] / 19 * 1.5 + max(0, g2[i] + 0.1) * 0.016, C.edge[i] / 47 * 2.4 + max(0, 0.35 - g2[i] * 0.6 + g[i] * 0.4) * 0.016); d[i * 4] = byte(1 - sqrt(clamp(e / 0.03))); d[i * 4 + 1] = byte(1 - P.d[i] * 1.6); d[i * 4 + 2] = byte(P.id[i]); d[i * 4 + 3] = byte(0.5 + g[i] * 0.17) }
  return lines = { n, data: d }
}

// What presses: width and length in metres, then its parts in half lengths: [aside, ahead, half width, half length, corner, turned (radians), how deep].
const T = 0.56
export const MARKS = {
  foot: { width: 0.15, length: 0.33, parts: [[0, -0.62, 0.37, 0.38, 0.32, 0, 1], [0.01, 0.43, 0.455, 0.57, 0.4, 0, 0.94], [0.1, -0.18, 0.29, 0.35, 0.19, 0, 0.72]] },
  paw: { width: 0.27, length: 0.36, parts: [[0, -0.34, 0.36, 0.3, 0.29, 0, 1], [0, 0.36, 0.125, 0.4, 0.125, 0, 0.86], [0.43, 0.2, 0.115, 0.42, 0.115, T, 0.8], [-0.43, 0.2, 0.115, 0.42, 0.115, -T, 0.8], [0, 0.93, 0.045, 0.1, 0.045, 0, 0.95], [0.76, 0.7, 0.045, 0.1, 0.045, T, 0.9], [-0.76, 0.7, 0.045, 0.1, 0.045, -T, 0.9], [0, -0.86, 0.07, 0.15, 0.07, 0, 0.7]] },
  pad: { width: 0.34, length: 0.34, parts: [[0, 0, 1, 1, 1, 0, 0.72]] },
  tip: { width: 0.09, length: 0.09, parts: [[0, 0, 1, 1, 1, 0, 0.75]] },
  body: { width: 0.55, length: 1.6, parts: [[0, 0, 0.34, 1, 0.33, 0, 0.62]] },
  wheel: { width: 0.2, length: 0.26, parts: [[0, 0, 0.77, 1, 0.24, 0, 0.8]] },
}
for (const m of Object.values(MARKS)) for (const p of m.parts) p.push(Math.cos(p[5]), Math.sin(p[5]))

/**
 * createPressField({ ground, hold, size, res, memory, seed }) -> a window of ground, size metres across (7), res cells (256, 512 or 1024) each way.
 *   ground: what lies there: a kind ('goo'), an answer (answerOf('goo', { heal: 9 })), or (x, z) => either; null or false where nothing can be pressed.
 *   hold: (x, z) => 0..1, how much of the mark that very spot takes: still water and ice take none. memory: how many squares of 22 cm it keeps after you have gone (500, about 100 steps).
 * field.stamp({ x, z, dx, dz, kind, side, pressure, width, length, fromX, fromZ, travel }): kinds are foot, paw, pad, tip, body, wheel. dx, dz: which way it points. from: where it was before, for what is dragged
 * or rolls. pressure 1 is a grown walker. -> null when nothing was pressed, or { x, z, answer, depth, contact }. field.step(seconds); field.move(x, z): the window goes with you; field.at(x, z).
 * The same marks and steps in the same order give the same bytes.
 */
export function createPressField({ ground = 'sporedust', hold = null, size = 7, res = 512, memory = 500, seed = 7 } = {}) {
  if (![256, 512, 1024].includes(res)) throw new RangeError('A press window has 256, 512 or 1024 cells each way.'); if (!(size > 0.5 && size < 100)) throw new RangeError('A press window is 0.5 to 100 metres across.'); if (typeof ground === 'string' && !ANSWERS[ground]) throw new RangeError(`Unknown ground "${ground}". Kinds: ${Object.keys(ANSWERS).join(', ')}`)
  const N = res, M = N - 1, W = N / B, WW = W * W, cell = size / N, span = cell * B, FW = FAR / 4, whereIs = typeof ground === 'function' ? ground : () => ground
  // h: metres under or over the untouched ground. pack: how trodden, or for plates how open the gap is. kind: which answer, 0 none. How lately it was touched lies in the map alone, its fourth number.
  const h = new Float32Array(N * N), pack = new Uint8Array(N * N), kind = new Uint8Array(N * N), map = new Uint16Array(N * N * 4), trace = new Uint8Array(FAR * FAR * 2), near = new Uint32Array(WW / 32), cover = new Uint8Array(WW)
  for (let i = 0; i < trace.length; i += 2) trace[i] = 128
  // One number each for every block: when it was last worked on, when it wants to be again, how many ticks it still slides, whether its map is behind, whether the card's copy is.
  const last = new Float64Array(WW), due = new Float64Array(WW).fill(Infinity), slide = new Uint8Array(WW), live = new Uint8Array(WW), stale = new Uint8Array(WW), dirty = new Uint8Array(WW), farLive = new Uint8Array(FW * FW), farDirty = new Uint8Array(FW * FW)
  const answers = [null], known = new Map(), rimAt = new Int32Array(1 << 13), rimBy = new Float32Array(1 << 13)
  // Pages: whole blocks that left the window: height in tenths of a millimetre, pack, kind, and when.
  const pages = max(1, memory | 0), pageH = new Int16Array(pages * 256), pagePack = new Uint8Array(pages * 256), pageKind = new Uint8Array(pages * 256), pageAt = new Float64Array(pages), pageKey = new Float64Array(pages).fill(NaN), book = new Map(); let nextPage = 0, turning = 0
  let cx = 0, cz = 0, now = 0, debt = 0, nextDue = Infinity, sliding = 0, odd = 0, anyStale = false, anyDirty = false, anyFar = false, liveChanged = false, deep = 0.02, tall = 0.01, marks = 0
  const wrap = a => { const r = a % W; return r < 0 ? r + W : r }, slotOf = (bx, bz) => wrap(bz) * W + wrap(bx), key = (bx, bz) => (bx + 4194304) * 8388608 + bz + 4194304, farOf = (bx, bz) => (bz & FW - 1) * FW + (bx & FW - 1)
  /** World block of a slot of the ring. */
  const blockX = s => { const x = s % W, a = cx - W / 2; return a + wrap(x - a) }, blockZ = s => { const z = floor(s / W), a = cz - W / 2; return a + wrap(z - a) }

  function indexOf(a) {
    if (!a) return 0; if (typeof a === 'string') { let i = known.get(a); if (i === undefined) { if (!ANSWERS[a]) throw new RangeError(`Unknown ground "${a}"`); i = add(ANSWERS[a]); known.set(a, i) } return i } let i = known.get(a); if (i === undefined) { i = add(a); known.set(a, i) } return i
  }
  function add(a) { let i = answers.indexOf(a); if (i < 0) { if (answers.length > 255) throw new RangeError('A press window knows at most 255 answers; use the same object again for the same ground.'); i = answers.push(a) - 1 } return i }
  const spoil = s => { stale[s] = 1; anyStale = true }

  /** The block's cells into the map the card reads, and their mean into the wide trace. */
  function write(s) {
    const x0 = s % W * B, z0 = floor(s / W) * B, bx = blockX(s), bz = blockZ(s); let any = 0
    for (let z = 0; z < B; z++) for (let x = 0, k = (z0 + z) * N + x0, p = k * 4; x < B; x++, k++, p += 4) { const v = h[k]; if (v < 0) { map[p] = half(-v); map[p + 1] = 0 } else { map[p] = 0; map[p + 1] = half(v) } map[p + 2] = HALF[pack[k]]; any |= kind[k] }
    stale[s] = 0; dirty[s] = 1; anyDirty = true; if (!!any !== !!live[s]) { live[s] = any ? 1 : 0; liveChanged = true }
    const f = farOf(bx, bz); if (!any && !farLive[f]) return; farLive[f] = any ? 1 : 0; farDirty[f] = 1; anyFar = true
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { let a = 0, b = 0; for (let v = 0; v < 4; v++) for (let u = 0, k = (z0 + j * 4 + v) * N + x0 + i * 4; u < 4; u++, k++) { a += h[k]; b += pack[k] } tracePut(f, i, j, a / 16, b / 16) }
  }
  const tracePut = (f, i, j, a, b) => { const p = ((floor(f / FW) * 4 + j) * FAR + f % FW * 4 + i) * 2; trace[p] = max(0, min(255, round(128 + a / FAR_DEEP * 127))); trace[p + 1] = b }
  /** A page into the wide trace, healed as long as it has lain there. */
  function pageToTrace(q, bx, bz) {
    const f = farOf(bx, bz), o = q * 256; let any = false; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { let a = 0, b = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) { const k = o + (j * 4 + v) * B + i * 4 + u, id = pageKind[k]; if (id) { const w = faded(answers[id].heal, now - pageAt[q]); a += pageH[k] * 1e-4 * w; b += pagePack[k] * w } } any ||= abs(a) > 0.016; tracePut(f, i, j, a / 16, b / 16) } farLive[f] = any ? 1 : 0; farDirty[f] = 1; anyFar = true
  }
  const faded = (heal, t) => heal > 0 ? 0.5 ** (t / heal) : 1

  function leave(s, bx, bz) {
    if (!live[s] && !stale[s]) return; const x0 = s % W * B, z0 = floor(s / W) * B; let any = false; for (let z = 0; z < B && !any; z++) for (let x = 0, k = (z0 + z) * N + x0; x < B; x++, k++) if (h[k] || pack[k]) { any = true; break }
    if (any) {
      const K = key(bx, bz); let q = book.get(K); if (q === undefined) { q = nextPage; nextPage = (nextPage + 1) % pages; if (!Number.isNaN(pageKey[q])) book.delete(pageKey[q]); book.set(K, q); pageKey[q] = K }
      pageAt[q] = now; const o = q * 256, w = now - last[s]; for (let z = 0, p = o; z < B; z++) for (let x = 0, k = (z0 + z) * N + x0; x < B; x++, k++, p++) { const id = kind[k], f = id && w > 0 ? faded(answers[id].heal, w) : 1; pageH[p] = round(max(-3, min(3, h[k] * f)) * 1e4); pagePack[p] = pack[k] * f; pageKind[p] = id }
    }
    for (let z = 0; z < B; z++) { const k = (z0 + z) * N + x0; h.fill(0, k, k + B); pack.fill(0, k, k + B); kind.fill(0, k, k + B); map.fill(0, k * 4, (k + B) * 4) }
    if (live[s]) { live[s] = 0; liveChanged = true } stale[s] = 0; slide[s] = 0; due[s] = Infinity; dirty[s] = 1; anyDirty = true
  }
  function enter(s, bx, bz) {
    last[s] = now; const K = key(bx, bz), q = book.get(K); if (q === undefined) return; book.delete(K); pageKey[q] = NaN; const x0 = s % W * B, z0 = floor(s / W) * B, w = now - pageAt[q]
    for (let z = 0, p = q * 256; z < B; z++) for (let x = 0, k = (z0 + z) * N + x0; x < B; x++, k++, p++) { const id = pageKind[p]; if (!id) continue; const f = faded(answers[id].heal, w), v = pageH[p] * 1e-4 * f; if (abs(v) < 4e-4 && pagePack[p] * f < 2) continue; h[k] = v; pack[k] = pagePack[p] * f; kind[k] = id } spoil(s); due[s] = now + 0.2; nextDue = min(nextDue, due[s])
  }
  /** The window follows; blocks that fall out are kept for a while, and come back as they were, but older. */
  function move(x, z) {
    if (!Number.isFinite(x + z) || abs(x) > 1e6 || abs(z) > 1e6) throw new RangeError('A press window moves to a place in metres.'); const nx = abs(x / span - cx) > 0.7 ? round(x / span) : cx, nz = abs(z / span - cz) > 0.7 ? round(z / span) : cz; if (nx === cx && nz === cz) return false
    if (anyStale) sync(); const out = [], H = W / 2, ox = cx, oz = cz; for (let s = 0; s < WW; s++) { const bx = blockX(s), bz = blockZ(s); if (bx < nx - H || bx >= nx + H || bz < nz - H || bz >= nz + H) { leave(s, bx, bz); out.push(s) } } cx = nx; cz = nz; for (const s of out) enter(s, blockX(s), blockZ(s))
    // The wide trace goes along: what enters it is empty, or on a page.
    const R = FW / 2, all = abs(nx - ox) >= FW || abs(nz - oz) >= FW, fill = (x0, x1, z0, z1) => { for (let bz = z0; bz < z1; bz++) for (let bx = x0; bx < x1; bx++) { const f = farOf(bx, bz); if (farLive[f]) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) tracePut(f, i, j, 0, 0); farLive[f] = 0; farDirty[f] = 1; anyFar = true } const q = book.get(key(bx, bz)); if (q !== undefined) pageToTrace(q, bx, bz) } }
    if (all) fill(nx - R, nx + R, nz - R, nz + R); else { if (nx > ox) fill(ox + R, nx + R, nz - R, nz + R); if (nx < ox) fill(nx - R, ox - R, nz - R, nz + R); if (nz > oz) fill(nx - R, nx + R, oz + R, nz + R); if (nz < oz) fill(nx - R, nx + R, nz - R, oz - R) }
    return true
  }

  // Bytes are rounded up or down by the throw of a hash, or a slow healing would stop at the first small number.
  /** Heals a block for the time since it was last looked at, and says when it wants to be looked at again. */
  function heal(s) {
    const x0 = s % W * B, z0 = floor(s / W) * B, dt = now - last[s]; last[s] = now; let id = 0, mend = 1, dim = 1, wait = Infinity, moved = false
    for (let z = 0; z < B; z++) for (let x = 0, k = (z0 + z) * N + x0; x < B; x++, k++) {
      const q = kind[k]; if (!q) continue; if (q !== id) { id = q; const A = answers[id]; mend = faded(A.heal, dt); dim = exp(-3 * dt / A.fade) } const A = answers[id]
      if (A.heal > 0) { if (h[k]) { h[k] *= mend; if (abs(h[k]) < 4e-4) h[k] = 0; moved = true } if (pack[k]) { pack[k] = pack[k] < 3 ? 0 : floor(pack[k] * mend + (Math.imul(k + odd * 7919, 0x5f356495) >>> 16 & 255) / 256); moved = true } if (h[k] || pack[k]) wait = min(wait, max(1 / 30, min(1.5, A.heal / 36))) }
      let lit = byteOf(map[k * 4 + 3]); if (lit) { lit = floor(lit * dim); map[k * 4 + 3] = HALF[lit]; moved = true; if (lit) wait = min(wait, max(1 / 30, min(0.5, A.fade / 40))) } if (!h[k] && !pack[k] && !lit) kind[k] = 0
    }
    if (moved) spoil(s); due[s] = now + wait
  }
  /** What stands steeper than its ground allows slides into its lowest neighbour. Nothing is lost. */
  function slump(s) {
    slide[s]--; const x0 = s % W * B, z0 = floor(s / W) * B, turn = odd & 1; let id = 0, wall = 1, moved = false
    for (let zz = 0; zz < B; zz++) for (let xx = 0; xx < B; xx++) {
      const X = x0 + (turn ? B - 1 - xx : xx), Z = z0 + (turn ? B - 1 - zz : zz), k = Z * N + X, q = kind[k]; if (!q) continue; if (q !== id) { id = q; wall = answers[id].wall * cell } const v = h[k], a = Z * N + (X + 1 & M), b = Z * N + (X - 1 & M), c = (Z + 1 & M) * N + X, d = (Z - 1 & M) * N + X; let to = a, low = h[a]
      if (h[b] < low) { low = h[b]; to = b } if (h[c] < low) { low = h[c]; to = c } if (h[d] < low) { low = h[d]; to = d } const over = v - low - wall; if (over < 2e-4) continue
      const go = min(over * 0.22, cell * 0.3); h[k] -= go; h[to] += go; if (!kind[to]) kind[to] = id; moved = true; if (to === a ? (X + 1) % B === 0 : to === b ? X % B === 0 : to === c ? (Z + 1) % B === 0 : Z % B === 0) { const t = floor((to % N) / B) + floor(to / N / B) * W; spoil(t); if (slide[t] < slide[s]) slide[t] = slide[s] }
    }
    if (moved) spoil(s); else slide[s] = 0; return slide[s] > 0
  }
  function tick() {
    now += TICK; odd++; if (sliding) { sliding = 0; for (let s = 0; s < WW; s++) if (slide[s] && slump(s)) sliding++; for (let s = 0; s < WW && !sliding; s++) if (slide[s]) sliding = 1 }
    if (nextDue <= now) { nextDue = Infinity; let left = 90; for (let q = 0; q < WW; q++) { const s = (q + odd * 97) % WW; if (due[s] <= now && left) { heal(s); left-- } if (due[s] < nextDue) nextDue = due[s] } }
    if (book.size && odd % 6 === 0) { const q = turning = (turning + 1) % pages, K = pageKey[q]; if (!Number.isNaN(K)) { const bx = floor(K / 8388608) - 4194304, bz = K % 8388608 - 4194304; if (abs(bx - cx) < FW / 2 && abs(bz - cz) < FW / 2) pageToTrace(q, bx, bz) } }
  }
  function sync() { if (!anyStale) return; anyStale = false; for (let s = 0; s < WW; s++) if (stale[s]) write(s) }
  /** Seconds go by: sides slide, marks heal, light fades. More than a quarter of a second at once is taken in one stride for the healing. */
  function step(dt = TICK) {
    if (!(dt >= 0)) throw new RangeError('Seconds go forward.'); debt += dt; if (debt > 0.25) { now += debt - 0.25; debt = 0.25 } let n = 0; while (debt >= TICK - 1e-9) { debt -= TICK; tick(); n++ } sync(); return n
  }

  // Distance to what presses, less than 0 inside, and how deep the nearest part goes.
  let parts = MARKS.foot.parts, L = 1, wideness = 1, wall = 0.02
  /** u, v: aside and ahead of the middle, metres. Leaves the deepest contact in `bite`. */
  let bite = 0; const gapAt = (u, v) => { let gap = 9; bite = 0; for (let i = 0; i < parts.length; i++) { const p = parts[i], x = u / L / wideness - p[0], y = v / L - p[1], c = p[7], s = p[8], a = abs(x * c - y * s) - p[2] + p[4], b = abs(x * s + y * c) - p[3] + p[4]; if (a > p[4] + 0.8 || b > p[4] + 0.8) { gap = min(gap, (max(a, b) - p[4]) * L); continue } const g = (min(0, max(a, b)) + sqrt(max(0, a) ** 2 + max(0, b) ** 2) - p[4]) * L; if (g < gap) gap = g; const t = (g + wall * 0.45) / wall; if (t < 1) { const q = p[6] * (t <= 0 ? 1 : 1 - ease(t)); if (q > bite) bite = q } } return gap }
  const lat = new Int16Array(4096), firm = new Float32Array(4096), plateKey = new Float64Array(64), plateHas = new Float32Array(64 * 6)

  function stamp(mark) {
    const { x, z, dx = 0, dz = -1, kind: what = 'foot', side = 1, pressure = 1, fromX = x, fromZ = z, travel = 0 } = mark, shape = MARKS[what]; if (!shape) throw new RangeError(`Nothing presses like "${what}". Known: ${Object.keys(MARKS).join(', ')}`); if (!Number.isFinite(x + z + dx + dz + fromX + fromZ + pressure)) throw new RangeError('A mark needs a place in metres.')
    const len = Math.hypot(dx, dz); if (!(pressure > 0) || !len) return null; const w = (mark.width ?? shape.width), l = (mark.length ?? shape.length), fx = dx / len, fz = dz / len, sx = x - fromX, sz = z - fromZ, far2 = sx * sx + sz * sz, reach = max(w, l) / 2
    if (abs(x - cx * span) > size / 2 - reach - 0.2 || abs(z - cz * span) > size / 2 - reach - 0.2) return null; const main = answers[indexOf(whereIs(x, z))]; if (!main) return null
    parts = shape.parts; L = l / 2; wideness = w / l / (shape.width / shape.length); const load = min(1.4, pressure), rimWide = 0.03 + main.sink * 0.75, most = max(rimWide, main.plate * 1.3) + 0.03, rx = abs(fz) * w / 2 + abs(fx) * l / 2 + most + (what === 'paw' ? 0.03 : 0), rz = abs(fx) * w / 2 + abs(fz) * l / 2 + most + (what === 'paw' ? 0.03 : 0)
    const i0 = floor((min(x, fromX) - rx) / cell), i1 = Math.ceil((max(x, fromX) + rx) / cell), j0 = floor((min(z, fromZ) - rz) / cell), j1 = Math.ceil((max(z, fromZ) + rz) / cell), H = N / 2 - 1, X0 = cx * B, Z0 = cz * B; if (i1 - i0 > N * 0.7 || j1 - j0 > N * 0.7) return null
    // What lies here is asked every 5 cm, not at every cell.
    const g0 = floor(i0 / LATTICE), h0 = floor(j0 / LATTICE), gw = min(64, floor(i1 / LATTICE) - g0 + 2), gh = min(64, floor(j1 / LATTICE) - h0 + 2); let same = indexOf(main); for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) { const X = (g0 + a) * LATTICE * cell, Z = (h0 + b) * LATTICE * cell, q = b * gw + a; lat[q] = indexOf(whereIs(X, Z)); if (lat[q] !== same) same = -1; firm[q] = hold ? clamp(hold(X, Z)) : 1 }
    plateKey.fill(NaN); let cut = 0, weights = 0, count = 0, contact = 0, deepest = 0, lifts = 0; const round_ = what === 'pad' || what === 'tip', sole = what === 'foot', wheel = what === 'wheel'
    for (let j = max(j0, Z0 - H); j <= min(j1, Z0 + H - 1); j++) for (let i = max(i0, X0 - H); i <= min(i1, X0 + H - 1); i++) {
      const wx = (i + 0.5) * cell, wz = (j + 0.5) * cell, px = wx - x, pz = wz - z, t = far2 > 1e-9 ? clamp(-(px * sx + pz * sz) / far2) : 0, ax = px + t * sx, az = pz + t * sz, u = (fx * az - fz * ax) * side, v = fx * ax + fz * az; if (abs(u) > w / 2 + most + 0.04 || abs(v) > l / 2 + most + 0.02) continue
      const gi = i / LATTICE - g0, gj = j / LATTICE - h0, a0 = floor(gi), b0 = floor(gj), q0 = b0 * gw + a0, id = same > 0 ? same : lat[min(gh - 1, round(gj)) * gw + min(gw - 1, round(gi))]; if (!id) continue; const A = answers[id]; let give = 1; if (hold) { const s = gi - a0, r = gj - b0; give = (firm[q0] * (1 - s) + firm[q0 + 1] * s) * (1 - r) + (firm[q0 + gw] * (1 - s) + firm[q0 + gw + 1] * s) * r }
      wall = max(cell * 1.7, A.sink * 0.42); let gap = gapAt(u, v); if (gap > most) continue; let fleck = 0.5, block = 0.5
      // Only a free edge breaks; the bed of the sole stays whole. Sizes are in metres, whatever the grid.
      if (A.edge && gap > -0.035) { fleck = hash(floor(wx * 60), floor(wz * 60), seed + 13); block = noise(wx * 17, wz * 17, seed + 31); const by = ((fleck - 0.5) * 0.35 + (block - 0.5) * 1.3) * 0.03 * A.edge * smooth(-0.035, 0, gap); gap += by; bite *= clamp(1 - by / wall * 0.9 * smooth(-wall, 0, gap)); if (gap > wall * 0.55) bite = 0 }
      const k = (j & M) * N + (i & M), old = h[k], was = pack[k] / 255, bit = clamp(bite); let next = old, trod = 0, light = bit
      if (A.plate) {
        // A crust: the pieces under and round the foot drop and tip. Each piece is judged by its own middle, so it moves as one.
        const P = A.plate, gx = wx / P, gz = wz / P, ci = floor(gx), cj = floor(gz); let d1 = 9, d2 = 9, pi = 0, pj = 0, mx = 0, mz = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = ci + a + 0.14 + 0.72 * hash(ci + a, cj + b, seed), Z = cj + b + 0.14 + 0.72 * hash(ci + a, cj + b, seed + 1), e = (X - gx) ** 2 + (Z - gz) ** 2; if (e < d1) { d2 = d1; d1 = e; pi = ci + a; pj = cj + b; mx = X * P; mz = Z * P } else if (e < d2) d2 = e }
        const K = pi * 65536 + pj, c = (Math.imul(pi, 7) + Math.imul(pj, 13)) & 63; if (plateKey[c] !== K) { plateKey[c] = K; const ex = mx - x, ez = mz - z, s = far2 > 1e-9 ? clamp(-(ex * sx + ez * sz) / far2) : 0, bx = ex + s * sx, bz = ez + s * sz, g = gapAt((fx * bz - fz * bx) * side, fx * bx + fz * bz), f = 1 - smooth(-0.01, P * 0.85, g), n = Math.hypot(bx, bz) || 1, r1 = hash(pi, pj, seed + 5), r2 = hash(pi, pj, seed + 6), lean = (0.16 + 0.42 * r2) * f * smooth(-0.06, 0.01, g) + 0.1 * f * r1; plateHas.set([f, A.sink * f * (0.55 + 0.75 * r1) * load, lean, bx / n + (r1 - 0.5) * 1.1, bz / n + (r2 - 0.5) * 1.1, 0], c * 6) }
        const o = c * 6, f = plateHas[o] * give; if (f > 0.02) { const crack = 1 - smooth(0.003, 0.0125, (sqrt(d2) - sqrt(d1)) * P * 0.5), to = -plateHas[o + 1] * give + plateHas[o + 2] * give * min(1, A.sink / 0.03) * ((wx - mx) * plateHas[o + 3] + (wz - mz) * plateHas[o + 4]) - crack * (0.006 + A.sink * 0.35) * smooth(0, 0.3, f); next = old === 0 ? to : min(old, to * 0.7 + old * 0.4); trod = crack * smooth(0.02, 0.35, f); light = max(bit * 0.7, f * 0.8) * give; contact += bit }
      } else if (bit > 0.004) {
        // Bars across a sole, blocks in a tyre, rings under a pad. Bare claws have none.
        const bar = sole ? smooth(-0.35, 0.3, Math.sin((v - 0.5 * abs(u)) * 88)) * (1 - 0.8 * smooth(0.6, 0.95, abs(u) / w * 2)) : wheel ? smooth(-0.3, 0.3, Math.sin((travel + v - abs(u) * 0.8) * 62)) : round_ && what === 'pad' ? smooth(-0.6, 0.6, Math.sin(sqrt(u * u + v * v) / l * 2 * 17)) : 0.5
        const dig = A.sink * load * bit * (1 + 0.12 * was + (fleck - 0.5) * 0.04) * give, groove = min(0.011, A.sink * 0.24) * (bar - 0.5) * bit * give; next = A.sink ? min(old, -max(0, dig + groove)) : 0; trod = clamp(bit * give * (A.sink ? 0.78 + 0.22 * bar : 0.35 + 0.65 * bar) * (0.85 + 0.3 * (fleck - 0.5))); light = bit * give; contact += bit; if (next < old) cut += old - next
      }
      if (next !== old || trod * 255 > pack[k] || light > 0.02) { h[k] = next; if (next < deepest) deepest = next; if (next > lifts) lifts = next; pack[k] = max(pack[k], round(clamp(trod) * 255)); map[k * 4 + 3] = HALF[max(byteOf(map[k * 4 + 3]), round(clamp(light) * 255))]; kind[k] = id; const s = floor((i & M) / B) + floor((j & M) / B) * W; if (!stale[s]) wakeUp(s, A) }
      if (!A.plate && A.rim && A.sink && old >= 0 && was < 0.05 && bit < 0.01 && gap > 0 && gap < rimWide && count < rimAt.length) { const d = gap / rimWide, bank = 1 - ease(min(1, abs(d - 0.3) / (d < 0.3 ? 0.42 : 0.7))), by = bank * max(0.08, 0.75 + ((fleck - 0.5) * 0.9 + (block - 0.5) * 2) * A.edge) * (1 - 0.3 * v / (l / 2 + rimWide)) * give; if (by > 0) { rimAt[count] = k; rimBy[count++] = by; weights += by } }
    }
    if (count && cut > 0) { const by = cut * main.rim / weights, top = main.sink * 0.55 + 0.004; for (let q = 0; q < count; q++) { const k = rimAt[q], v = h[k] + rimBy[q] * by * clamp(1 - h[k] / top); h[k] = min(top, v); if (h[k] > lifts) lifts = h[k]; if (!kind[k]) kind[k] = indexOf(main); const s = floor((k & M) / B) + floor(k / N / B) * W; if (!stale[s]) wakeUp(s, main) } }
    if (!contact) return null; marks++; deep = max(deep, -deepest); tall = max(tall, lifts); return { x, z, answer: main, depth: -deepest, contact: contact * cell * cell, kind: what, dx: fx, dz: fz, width: w, length: l, side }
  }
  function wakeUp(s, A) {
    // Before a block takes a new mark it is healed up to now, so that new and old are of the same moment.
    spoil(s); if (due[s] === Infinity || due[s] < now) last[s] = max(last[s], due[s] === Infinity ? now : last[s]); due[s] = min(due[s], now + 1 / 30); nextDue = min(nextDue, due[s]); if (A.sink && !A.plate) { slide[s] = max(slide[s], A.wall < 0.9 ? 70 : A.wall < 2 ? 26 : 6); sliding = 1 }
  }

  const out = { sink: 0, rise: 0, pack: 0, wet: 0, fresh: 0, answer: null }
  /** What it is like at a spot: { sink, rise (metres), pack, wet, fresh (0..1), answer }. The same object each time. Outside the window: untouched ground. */
  function at(x, z, into = out) {
    const X = x / cell - 0.5, Z = z / cell - 0.5, i = floor(X), j = floor(Z), H = N / 2 - 1; into.sink = into.rise = into.pack = into.wet = into.fresh = 0; into.answer = null; if (!(abs(i - cx * B) < H && abs(j - cz * B) < H)) return into; const u = X - i, v = Z - j, a = (j & M) * N + (i & M), b = (j & M) * N + (i + 1 & M), c = (j + 1 & M) * N + (i & M), d = (j + 1 & M) * N + (i + 1 & M), mixed = q => (q[a] * (1 - u) + q[b] * u) * (1 - v) + (q[c] * (1 - u) + q[d] * u) * v
    const y = mixed(h), id = kind[a] || kind[b] || kind[c] || kind[d]; into.sink = max(0, -y); into.rise = max(0, y); into.pack = mixed(pack) / 255; into.fresh = (byteOf(map[a * 4 + 3]) * (1 - u) + byteOf(map[b * 4 + 3]) * u) / 255 * (1 - v) + (byteOf(map[c * 4 + 3]) * (1 - u) + byteOf(map[d * 4 + 3]) * u) / 255 * v; into.answer = answers[id]; into.wet = id ? clamp(answers[id].wet * (answers[id].sink ? into.sink / answers[id].sink : into.pack)) : 0; return into
  }

  /** Rectangles that changed since the last call, f(x, y, w, h) in cells; what lies side by side goes in one. */
  function gather(flags, w, unit, f) {
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { if (!flags[y * w + x]) continue; let r = x; while (r < w && flags[y * w + r]) r++; let b = y + 1; grow: for (; b < w; b++) for (let q = x; q < r; q++) if (!flags[b * w + q]) break grow; for (let q = y; q < b; q++) flags.fill(0, q * w + x, q * w + r); f(x * unit, y * unit, (r - x) * unit, (b - y) * unit) }
  }
  const api = {
    size, res, cell, map, trace, near, stamp, step, move, at, seed, answers,
    get x() { return cx * span }, get z() { return cz * span }, get time() { return now }, get marks() { return marks }, get deep() { return deep }, get tall() { return tall },
    /** Metres across the wide trace. */ wide: cell * 4 * FAR,
    /** For whoever draws it: takes(map rectangles, trace rectangles) -> whether `near` changed: one bit for every block where a look into the map is worth it, with two blocks round each. */
    take(onMap, onTrace) {
      sync(); if (anyDirty) { anyDirty = false; onMap ? gather(dirty, W, B, onMap) : dirty.fill(0) } if (anyFar) { anyFar = false; onTrace ? gather(farDirty, FW, 4, onTrace) : farDirty.fill(0) } if (!liveChanged) return false; liveChanged = false; cover.fill(0); for (let s = 0; s < WW; s++) if (live[s]) { const x = s % W, z = floor(s / W); for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) cover[wrap(z + b) * W + wrap(x + a)] = 1 } near.fill(0); for (let s = 0; s < WW; s++) if (cover[s]) near[s >> 5] |= 1 << (s & 31); return true
    },
    /** Untouched again, everywhere. */
    clear() { for (let s = 0; s < WW; s++) leave(s, blockX(s), blockZ(s)); book.clear(); pageKey.fill(NaN); nextPage = 0; for (let f = 0; f < farLive.length; f++) if (farLive[f]) { farLive[f] = 0; farDirty[f] = 1; anyFar = true; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) tracePut(f, i, j, 0, 0) } sliding = 0; nextDue = Infinity; marks = 0 },
    stats() { let blocks = 0, moving = 0; for (let s = 0; s < WW; s++) { blocks += live[s]; moving += slide[s] > 0 } return { marks, blocks, moving, pages: book.size, bytes: api.bytes } },
    dispose() { book.clear() },
  }
  api.bytes = [h, pack, kind, map, trace, near, cover, last, due, slide, live, stale, dirty, farLive, farDirty, rimAt, rimBy, pageH, pagePack, pageKind, pageAt, pageKey, lat, firm, plateKey, plateHas].reduce((s, q) => s + q.byteLength, 0)
  return api
}
