// The land of a world: its shape, where its water runs and stands, the marks you can see from afar and the trails between them.
// raw() is the shape before water, defined everywhere, so the horizon goes on past the map. The map (a grid of `cell` metres) then lets
// rain run over it: every cell passes its water on to its lowest way out (priority flood), what gathers cuts a valley, hollows fill.
// Heights between grid points are a smooth curve through them, plus small relief that knows how rocky the place is.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { fbm2, near2, noise2, rand2, ridge2 } from './noise2.js'

const stair = (h, step, hard = 0.72) => { const q = h / step, f = Math.floor(q); return (f + smooth(hard, 1, q - f)) * step }

/** The shapes a land can take. Each gives metres above the valley floor at a point (x, z), already bent by the warp. */
const FORMS = {
  hills: (x, z, s) => 46 * smooth(-0.35, 0.6, fbm2(x / 230, z / 230, s, 4)) ** 1.4,
  ridges: (x, z, s) => 190 * Math.max(0, ridge2(x / 420, z / 420, s, 6) - 0.28) ** 1.25 * 1.5,
  mesas: (x, z, s) => { const n = fbm2(x / 260, z / 260, s, 3) + noise2(x / 26, z / 26, s + 9) * 0.035 + noise2(x / 11, z / 11, s + 12) * 0.012; return 52 * smooth(0.02, 0.085, n) + 44 * smooth(0.17, 0.225, n) + 34 * smooth(0.31, 0.35, n) + 7 * smooth(-0.2, 0.02, n) },
  dunes: (x, z, s) => { const w = noise2(x / 190, z / 190, s) * 1.3 + noise2(x / 61, z / 61, s + 3) * 0.22, q = x / 74 + w, f = q - Math.floor(q), a = 0.45 + 0.55 * smooth(-0.5, 0.5, noise2(x / 240, z / 240, s + 5)); return 19 * a * (f < 0.72 ? smooth(0, 0.78, f) * 1.02 : 1 - smooth(0.7, 1, f)) + 22 * smooth(0, 0.6, fbm2(x / 420, z / 420, s + 7, 2)) },
  karst: (x, z, s) => { let h = 0; near2(x / 120, z / 120, s, (d, k, dx, dz, i, j) => { if (rand2(i, j, s + 5) < 0.3) return; const r = 0.2 + 0.24 * k, w = d / r + 0.16 * noise2(x / 17, z / 17, s + 7) + 0.07 * noise2(x / 7, z / 7, s + 8); h = Math.max(h, (46 + 96 * k * k) * (1 - smooth(0.62, 1.12, w)) * (1 - 0.18 * Math.min(1, w) ** 2)) }); return h + 9 * smooth(-0.3, 0.6, fbm2(x / 150, z / 150, s + 11, 3)) },
  isles: (x, z, s) => { const n = fbm2(x / 300, z / 300, s, 5); return 88 * smooth(0.08, 0.62, n) ** 1.3 + 7 * smooth(-0.1, 0.12, n) },
  craters: (x, z, s) => { let h = 0; near2(x / 330, z / 330, s, (d, k) => { const r = 0.16 + 0.24 * k, q = d / r, R = 330 * r; h += q < 1 ? R * (0.2 - 0.36 * (1 - q * q) + 0.12 * Math.max(0, 1 - q * 4.5)) : R * 0.2 * Math.exp((1 - q) * 4) }); near2(x / 95, z / 95, s + 20, (d, k) => { const r = 0.1 + 0.2 * k, q = d / r, R = 95 * r; h += q < 1 ? R * (0.14 - 0.3 * (1 - q * q)) : R * 0.14 * Math.exp((1 - q) * 4) }); return h + 24 },
  flows: (x, z, s) => { let a = 9, b = 9, id = 0; near2(x / 46 + noise2(x / 30, z / 30, s) * 0.2, z / 46, s, (d, k) => { if (d < a) { b = a; a = d; id = k } else if (d < b) b = d }); return 4 * id * smooth(0, 0.12, b - a) + 5 * smooth(0, 0.07, b - a) + 40 * smooth(0, 0.7, fbm2(x / 300, z / 300, s + 3, 4)) },
  pillars: (x, z, s) => { const c = 9, j = Math.round(z / (c * 0.866)), i = Math.round(x / c - (j & 1) * 0.5), X = (i + (j & 1) * 0.5) * c, Z = j * c * 0.866; return stair(120 * smooth(-0.1, 0.6, fbm2(X / 240, Z / 240, s, 4)), 7, 0.8) + 3 * rand2(i, j, s) },
  floes: (x, z, s) => { let a = 9, b = 9, id = 0; near2(x / 88 + noise2(x / 60, z / 60, s) * 0.25, z / 88, s, (d, k) => { if (d < a) { b = a; a = d; id = k } else if (d < b) b = d }); const e = b - a; return 9 + 10 * id - 11 * (1 - smooth(0.015, 0.06, e)) + 5 * smooth(0.16, 0.07, e) * id + 50 * Math.max(0, ridge2(x / 380, z / 380, s + 4, 5) - 0.42) },
}
/** Tops of the islands that stand out of a sea of cloud, and the drop at their edge. */
function skyisles(x, z, s) {
  let h = -95; const edge = noise2(x / 85, z / 85, s + 7) * 0.34 + noise2(x / 34, z / 34, s + 8) * 0.13 + noise2(x / 13, z / 13, s + 9) * 0.04, top = 9 * fbm2(x / 90, z / 90, s + 3, 4)
  const isle = (d, r, y) => { const q = d / r + edge; if (q < 1.25) h = Math.max(h, mix(y + top + 16 * smooth(0.5, 0, q) * noise2(x / 60, z / 60, s + 6), -95, smooth(0.86, 1.06, q))) }
  isle(Math.hypot(x, z) / 100, 1.5, 26); near2(x / 270, z / 270, s, (d, k, dx, dz, i, j) => { if (Math.hypot(i + 0.5, j + 0.5) > 1) isle(d * 2.7, 0.55 + 0.75 * k, 12 + 74 * rand2(i, j, s + 4)) }); return h
}

/** A small heap for the flood: the lowest cell comes out first. */
export class Heap {
  constructor() { this.k = []; this.v = [] }
  push(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p } K[i] = k; V[i] = v }
  pop() { const K = this.k, V = this.v, top = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c } K[i] = k; V[i] = v } return top }
  get size() { return this.k.length }
}

export function makeLand({ seed, climate, size, cell, gravity = 1 }) {
  const r = new Rng('land:' + seed), S = r.int(1, 1e6), sky = climate.form === 'skyisles', half = size / 2, lava = climate.liquid?.kind === 'lava'
  const F1 = FORMS[climate.form], F2 = FORMS[climate.second], turn = r.range(0, TAU), ct = Math.cos(turn), st = Math.sin(turn), low = clamp(gravity ** -0.35, 0.7, 1.5)
  const sea = !!climate.liquid && (sky || climate.rain > 0.42 || climate.form === 'isles'), lift = sky ? 0 : climate.form === 'isles' ? -2.5 : sea ? mix(13, 4.5, climate.rain) : 9
  // Two or three great shapes far out, each with a gap beside it, so every horizon has a peak and a way through.
  const giants = sky ? [] : Array.from({ length: r.int(2, 4) }, (_, i) => { const a = turn + i * TAU / 3 + r.range(-0.5, 0.5), d = r.range(430, 900); return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.range(130, 260), h: r.range(110, 250) * low, kind: lava || r.chance(0.2) ? 'volcano' : climate.form === 'mesas' ? 'table' : 'peak', s: r.int(1, 9999) } })
  // Marks in the ground itself, within walking distance.
  const pits = sky ? [] : Array.from({ length: r.int(1, 3) }, (_, i) => { const a = r.range(0, TAU), d = r.range(150, half * 0.72); return { kind: climate.form === 'craters' || climate.air.airless > 0.3 || r.chance(0.35) ? 'crater' : 'sinkhole', x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.range(20, 46) } })

  function raw(x0, z0) {
    if (sky) return skyisles(x0, z0, S)
    const R = Math.hypot(x0, z0), wx = x0 + 60 * noise2(x0 / 260, z0 / 260, S + 1) + 9 * noise2(x0 / 48, z0 / 48, S + 3), wz = z0 + 60 * noise2(x0 / 260, z0 / 260, S + 2) + 9 * noise2(x0 / 48, z0 / 48, S + 4), x = wx * ct - wz * st, z = wx * st + wz * ct
    // The middle is a valley you can walk; the land rises round it, but not everywhere, or there would be no far view.
    const open = smooth(-0.15, 0.45, noise2(x0 / 520, z0 / 520, S + 6)), relief = mix(0.14, 1, smooth(70, 430, R)) * mix(0.35, 1, open)
    let h = lift + 15 * fbm2(x / 330, z / 330, S + 10, 4) + 2.6 * fbm2(x / 70, z / 70, S + 15, 3)
    const kind = smooth(-0.12, 0.2, noise2(x0 / 700, z0 / 700, S + 7)); h += relief * low * mix(F1(x, z, S + 100), F2(x, z, S + 200), kind)
    if (climate.form === 'dunes' && R < 400) h += 0.5 * (1 - relief) * FORMS.dunes(x, z, S + 100)
    for (const g of giants) { const d = Math.hypot(x0 - g.x, z0 - g.z) / g.r; if (d > 2.2) continue
      const n = ridge2((x0 - g.x) / 150, (z0 - g.z) / 150, g.s, 5)
      if (g.kind === 'table') h += g.h * 0.6 * (1 - smooth(0.5, 0.62, d + 0.12 * noise2(x0 / 60, z0 / 60, g.s))) + 26 * (1 - smooth(0.4, 1.3, d))
      else if (g.kind === 'volcano') { const c = Math.exp(-d * 2.1) * 1.15 * (1 + 0.16 * (n - 0.5)); h += g.h * (c - 0.5 * smooth(0.17, 0.05, d)) }
      else h += g.h * Math.max(0, 1 - d / 1.7) ** 2 * (0.45 + 1.15 * n) }
    for (const p of pits) { const d = Math.hypot(x0 - p.x, z0 - p.z) / p.r + 0.09 * noise2(x0 / 12, z0 / 12, S + 40); if (d > 3) continue; h += p.kind === 'crater' ? p.r * (d < 1 ? 0.2 - 0.42 * (1 - d * d) : 0.2 * Math.exp((1 - d) * 3.2)) : -p.r * 0.95 * (1 - smooth(0.62, 1, d)) }
    return h
  }

  // ---------------------------------------------------------------- the map
  const N = Math.round(size / cell) + 1, M = N * N, H = new Float32Array(M), at = i => i * cell - half
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) H[k] = raw(at(i), at(j))
  const before = H.slice(), level = new Float32Array(M).fill(NaN), wet = new Uint8Array(M), flow = new Float32Array(M * 2), rivers = [], lakes = [], falls = []
  const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  if (sea) for (let k = 0; k < M; k++) if (H[k] < 0) wet[k] = 1
  if (climate.liquid && !sky) water()
  function flood(seeds) {
    const heap = new Heap(), to = new Int32Array(M).fill(-2), full = new Float32Array(M), order = []
    const start = k => { if (to[k] === -2) { to[k] = -1; full[k] = H[k]; heap.push(H[k], k) } }
    for (let i = 0; i < N; i++) { start(i); start(M - 1 - i); start(i * N); start(i * N + N - 1) } for (let k = 0; k < M; k++) if (wet[k]) start(k); seeds.forEach(start)
    while (heap.size) { const k = heap.pop(), i = k % N, j = (k - i) / N; order.push(k); for (const [a, b] of ring) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= N || J >= N) continue; const q = J * N + I; if (to[q] !== -2) continue; to[q] = k; full[q] = Math.max(H[q], full[k] + 0.004); heap.push(full[q] + (a && b ? 0.002 : 0), q) } }
    return { to, full, order }
  }
  function water() {
    // Deep basins keep their own lake at the bottom instead of filling to the brim.
    let f = flood([]); const brim = f.full, sinks = [], done = new Uint8Array(M)
    for (let k = 0; k < M; k++) if (!done[k] && f.full[k] - H[k] > 5) { const list = [k]; done[k] = 1; let min = k; for (let q = 0; q < list.length; q++) { const c = list[q]; if (H[c] < H[min]) min = c; for (const d of [1, -1, N, -N]) { const e = c + d; if (e >= 0 && e < M && !done[e] && f.full[e] - H[e] > 0.05) { done[e] = 1; list.push(e) } } } if (list.length > 12) sinks.push(min) }
    if (sinks.length) f = flood(sinks)
    const pool = (seed, top) => { const list = [seed], seen = new Set(list); for (let q = 0; q < list.length && list.length < M * 0.12; q++) { const c = list[q]; for (const d of [1, -1, N, -N]) { const e = c + d; if (e >= 0 && e < M && !seen.has(e) && H[e] < top && !wet[e]) { seen.add(e); list.push(e) } } } return list }
    const keep = (list, top) => { for (const c of list) { wet[c] = 2; level[c] = top } let x = 0, z = 0; for (const c of list) { x += at(c % N); z += at(Math.floor(c / N)) } lakes.push({ x: x / list.length, z: z / list.length, level: top, area: list.length * cell * cell }) }
    for (const s of sinks) { const top = Math.min(H[s] + mix(1.5, 6, climate.rain) * r.range(0.7, 1.2), brim[s] - 0.3), list = pool(s, top); if (list.length * cell * cell > 90) keep(list, top) }
    for (let k = 0; k < M; k++) if (!wet[k] && f.full[k] - H[k] > 0.9) {
      // One hollow: the cells round this one that lie under their own way out.
      const list = [k], seen = new Set(list); let top = f.full[k]; for (let q = 0; q < list.length; q++) for (const d of [1, -1, N, -N]) { const e = list[q] + d; if (e >= 0 && e < M && !seen.has(e) && !wet[e] && f.full[e] - H[e] > 0.03) { seen.add(e); list.push(e); top = Math.min(top, f.full[e]) } }
      if (list.length * cell * cell > 260 && climate.rain > 0.2) keep(list.filter(c => H[c] < top), top); for (const c of list) if (!wet[c]) H[c] = Math.max(H[c], f.full[c] - 0.02)
    }
    // Rain runs down the way the flood came up.
    if (climate.rain < 0.15) return
    const sum = new Float32Array(M).fill(1); for (let q = f.order.length - 1; q >= 0; q--) { const k = f.order[q]; if (f.to[k] >= 0) sum[f.to[k]] += sum[k] }
    const need = M * mix(0.05, 0.016, climate.rain), used = new Uint8Array(M), joined = new Map(), heads = []
    for (let k = 0; k < M; k++) if (sum[k] >= need) { let head = true; const i = k % N, j = (k - i) / N; for (const [a, b] of ring) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < N && J < N && f.to[J * N + I] === k && sum[J * N + I] >= need) head = false } if (head) heads.push(k) }
    heads.sort((a, b) => f.full[b] - f.full[a] || a - b)
    for (const h of heads) {
      const line = []; for (let k = h; k >= 0; k = f.to[k]) { line.push({ k, x: at(k % N), z: at(Math.floor(k / N)), y: Math.max(H[k], 0), q: sum[k], lake: wet[k] }); if (used[k] || wet[k] === 1) break; used[k] = 1 }
      if (line.length < 7) continue
      // Grid steps become a line that winds.
      for (let n = 0; n < 14; n++) for (let i = 1; i < line.length - 1; i++) { line[i].x += (line[i - 1].x + line[i + 1].x - 2 * line[i].x) * 0.25; line[i].z += (line[i - 1].z + line[i + 1].z - 2 * line[i].z) * 0.25 }
      for (let i = 2; i < line.length - 2; i++) { const a = 9 * smooth(0, 6, i) * smooth(0, 6, line.length - 1 - i); line[i].mx = a * noise2(line[i].x / 46, line[i].z / 46, S + 60); line[i].mz = a * noise2(line[i].x / 46, line[i].z / 46, S + 61) } for (const p of line) { p.x += p.mx ?? 0; p.z += p.mz ?? 0 }
      let y = Infinity; for (const p of line) { p.w = 1.5 + 9.5 * Math.sqrt(p.q / M) * 2.1; y = p.level = p.lake === 2 ? Math.min(y, level[idx(p.x, p.z)] || p.y) : Math.min(y - 0.002, p.y - 0.5) }
      for (let n = 0; n < 6; n++) for (let i = line.length - 2; i > 0; i--) line[i].level = Math.min(line[i - 1].level, (line[i - 1].level + line[i].level * 2 + line[i + 1].level) / 4)
      // Where it meets a river already laid, it comes down to that river's surface over its last stretch.
      const end = line.length - 1, meet = joined.get(line[end].k); if (meet !== undefined) for (let i = Math.max(0, end - 12); i <= end; i++) line[i].level = mix(line[i].level, Math.min(line[i].level, meet), smooth(end - 12, end, i))
      if (sea) for (const p of line) p.level = Math.max(p.level, 0); steps(line); for (const p of line) if (!joined.has(p.k)) joined.set(p.k, p.level); rivers.push(line)
    }
    carve()
  }
  /** Where a river comes down fast it does so in one go: it keeps the lower level for a stretch, cut into the rock, and drops to it over a lip. */
  function steps(line) {
    for (let i = 1; i < line.length - 3; i++) {
      if (line[i].lake === 2 || line[i + 1].lake === 2 || line[i].w < 2) continue
      // The longest stretch from here, up to 14 points on, that falls at least one in twelve and never crosses a lake.
      let best = 0; for (let j = i + 2; j < Math.min(line.length, i + 15); j++) { if (line[j].lake === 2 && j < line.length - 1) break; const d = line[i].level - line[j].level; if (d > 2.6 && d < 13 && d / (j - i) > cell * 0.085) best = j } if (!best) continue
      const top = line[i].level, low = line[best].level; for (let j = i + 1; j < best; j++) line[j].level = low + 0.004 * (best - j)
      const a = line[i], b = line[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; falls.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dir: [(b.x - a.x) / l, (b.z - a.z) / l], top, low: low + 0.004 * (best - i), w: (a.w + b.w) / 2 }); line[i].fall = true; i = best
    }
  }
  function idx(x, z) { return clamp(Math.round((z + half) / cell), 0, N - 1) * N + clamp(Math.round((x + half) / cell), 0, N - 1) }
  /** Calls f(k, distance to the line, share along the piece) for grid points within `reach` of a piece of line. */
  function along(a, b, reach, f) {
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach + half) / cell)), i1 = Math.min(N - 1, Math.ceil((Math.max(a.x, b.x) + reach + half) / cell)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach + half) / cell)), j1 = Math.min(N - 1, Math.ceil((Math.max(a.z, b.z) + reach + half) / cell)), dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = at(i) - a.x, z = at(j) - a.z, t = clamp((x * dx + z * dz) / L), d = Math.hypot(x - dx * t, z - dz * t); if (d < reach) f(j * N + i, d, t) }
  }
  function carve() {
    const near = new Float32Array(M).fill(1e9), top = new Float32Array(M), wide = new Float32Array(M)
    for (const line of rivers) for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], reach = b.w * 3.2 + 26, l = Math.hypot(b.x - a.x, b.z - a.z) || 1; along(a, b, reach, (k, d, t) => { const w = mix(a.w, b.w, t), q = d / (w + 6); if (q < near[k]) { near[k] = q; top[k] = mix(a.level, b.level, a.fall ? smooth(0.42, 0.58, t) : t); wide[k] = w; flow[k * 2] = (b.x - a.x) / l; flow[k * 2 + 1] = (b.z - a.z) / l } }) }
    for (let k = 0; k < M; k++) if (near[k] < 1e8) {
      const w = wide[k], d = near[k] * (w + 6), y = top[k], edge = smooth(half, half - 50, Math.max(Math.abs(at(k % N)), Math.abs(at(Math.floor(k / N)))))
      if (wet[k]) { if (wet[k] === 2 && !(level[k] > y)) level[k] = Math.max(level[k] || -1e9, Math.min(y, level[k] || y)); continue }
      const bed = d < w ? y - (0.5 + 0.2 * w) * (1 - (d / w) ** 2) : y + 0.12 * (d - w), bank = smooth(w * 0.9, w * 2 + 20, d); H[k] = mix(H[k], mix(bed, H[k], bank), edge)
      if (d < w + cell * 1.6) { level[k] = y; if (d < w) wet[k] = 3 }
    }
  }
  // Water a little way into its banks, so its surface meets the ground instead of stopping short of it.
  // Where to arrive and what to see there is chosen by an older, rougher map of the water, which let the sea lie under all dry land: another map would choose other places, and a seed must keep its world.
  const charted = level.slice(); if (sea) for (let k = 0; k < M; k++) if (wet[k] !== 2 && !(charted[k] > 0)) charted[k] = 0
  for (let n = 0; n < 2; n++) { const old = level.slice(); for (let k = N; k < M - N; k++) if (Number.isNaN(old[k])) { let s = 0, c = 0; for (const d of [1, -1, N, -N]) if (!Number.isNaN(old[k + d]) && old[k + d] < H[k] - 0.05) { s += old[k + d]; c++ } if (c) level[k] = s / c } }
  // The sea comes last and only to low ground: a lake up in the hills runs out under its own banks, and does not fall to the sea's level one step from its shore.
  if (sea) for (let k = 0; k < M; k++) if (wet[k] !== 2 && !(level[k] > 0) && (H[k] < 3 || level[k] <= 0)) level[k] = 0

  const grid = (G, x, z) => { const u = clamp((x + half) / cell, 0, N - 1.001), v = clamp((z + half) / cell, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i; return (G[k] * (1 - f) + G[k + 1] * f) * (1 - g) + (G[k + N] * (1 - f) + G[k + N + 1] * f) * g }
  /** A smooth curve through the grid points (Catmull-Rom each way). */
  function smoothH(x, z) {
    const u = clamp((x + half) / cell, 0, N - 1.001), v = clamp((z + half) / cell, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j
    const a0 = -0.5 * f + f * f - 0.5 * f * f * f, a1 = 1 - 2.5 * f * f + 1.5 * f * f * f, a2 = 0.5 * f + 2 * f * f - 1.5 * f * f * f, a3 = -0.5 * f * f + 0.5 * f * f * f, i0 = i ? i - 1 : 0, i3 = Math.min(N - 1, i + 2); let y = 0
    for (let q = -1; q < 3; q++) { const J = clamp(j + q, 0, N - 1) * N, w = q < 0 ? -0.5 * g + g * g - 0.5 * g ** 3 : q < 1 ? 1 - 2.5 * g * g + 1.5 * g ** 3 : q < 2 ? 0.5 * g + 2 * g * g - 1.5 * g ** 3 : -0.5 * g * g + 0.5 * g ** 3; y += w * (H[J + i0] * a0 + H[J + i] * a1 + H[J + i + 1] * a2 + H[J + i3] * a3) }
    return y
  }
  /** Metres to the nearest of the marked cells. */
  function distances(mark) {
    const D = new Float32Array(M); for (let k = 0; k < M; k++) D[k] = mark(k) ? 0 : 1e6; const a = cell, b = cell * Math.SQRT2
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (i) D[k] = Math.min(D[k], D[k - 1] + a); if (j) { D[k] = Math.min(D[k], D[k - N] + a); if (i) D[k] = Math.min(D[k], D[k - N - 1] + b); if (i < N - 1) D[k] = Math.min(D[k], D[k - N + 1] + b) } }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (i < N - 1) D[k] = Math.min(D[k], D[k + 1] + a); if (j < N - 1) { D[k] = Math.min(D[k], D[k + N] + a); if (i) D[k] = Math.min(D[k], D[k + N - 1] + b); if (i < N - 1) D[k] = Math.min(D[k], D[k + N + 1] + b) } }
    return D
  }
  // The water table: the level carried on under dry land, so what is wet or sandy fades out by itself and does not end where the map of the water does.
  const table = level.slice(); for (let n = 0, open = []; n < 9; n++) { open = []; for (let k = N; k < M - N; k++) if (Number.isNaN(table[k])) { let s = 0, c = 0; for (const d of [1, -1, N, -N]) if (!Number.isNaN(table[k + d])) { s += table[k + d]; c++ } if (c) open.push(k, s / c) } for (let i = 0; i < open.length; i += 2) table[open[i]] = open[i + 1] }
  for (let n = 0; n < 3; n++) { const old = table.slice(); for (let k = N; k < M - N; k++) if (!Number.isNaN(old[k])) { let s = old[k] * 2, c = 2; for (const d of [1, -1, N, -N]) if (!Number.isNaN(old[k + d])) { s += old[k + d]; c++ } table[k] = s / c } }
  const rocky = new Float32Array(M), trail = new Float32Array(M), shore = distances(k => level[k] > H[k])
  const slopes = () => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = (H[k + (i < N - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)]) / cell / (i && i < N - 1 ? 2 : 1), z = (H[k + (j < N - 1 ? N : 0)] - H[k - (j ? N : 0)]) / cell / (j && j < N - 1 ? 2 : 1); rocky[k] = smooth(0.45, 0.95, Math.hypot(x, z)) } }; slopes()
  const small = (x, z, a) => a ? a * (fbm2(x / 13, z / 13, S + 70, 3) * 1.7 + (a > 0.5 ? (1 - Math.abs(noise2(x / 6.5, z / 6.5, S + 75))) * 0.45 - 0.2 : 0)) : 0
  const inside = (x, z) => Math.abs(x) <= half && Math.abs(z) <= half
  /** Ground height in metres anywhere. */
  function height(x, z) {
    if (!inside(x, z)) return raw(x, z) + small(x, z, 0.5)
    const e = smooth(half - 40, half, Math.max(Math.abs(x), Math.abs(z))), rock = grid(rocky, x, z), dry = smooth(1, 14, grid(shore, x, z)), a = mix(mix(0.22, 1.9, rock) * mix(0.15, 1, dry) * (1 - 0.9 * grid(trail, x, z)), 0.5, e), y = smoothH(x, z) + small(x, z, a)
    return e > 0 ? mix(y, raw(x, z) + small(x, z, a), e) : y
  }
  /** The liquid's surface there, or null where none reaches. */
  const water_ = (x, z) => levelIn(level, x, z)
  const charted_ = (x, z) => levelIn(sea ? charted : level, x, z)
  /** The height water stands at, or would under the ground: null far from any. */
  const under = (x, z) => levelIn(table, x, z)
  function levelIn(level, x, z) {
    if (!inside(x, z)) return sea ? 0 : null
    const u = clamp((x + half) / cell, 0, N - 1.001), v = clamp((z + half) / cell, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i; let s = 0, c = 0
    for (const [q, w] of [[k, (1 - f) * (1 - g)], [k + 1, f * (1 - g)], [k + N, (1 - f) * g], [k + N + 1, f * g]]) if (!Number.isNaN(level[q])) { s += level[q] * (w + 1e-6); c += w + 1e-6 }
    return c ? s / c : null
  }
  return { raw, height, water: water_, under, charted: charted_, inside, grid, along, slopes, idx, at, H, before, level, wet, flow, shore, trail, rocky, N, cell, half, size, sea, sky, rivers, lakes, falls, giants, pits, seed: S }
}
