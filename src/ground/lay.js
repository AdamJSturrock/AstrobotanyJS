// Which ground lies where, and how high its relief stands there: one law, written here in numbers and in src/three/ground.js in shader nodes, so that
// a stone, a plant or a pool can be put on the very surface that is drawn. Change both together.
import { clamp, mix, smooth } from '../core/math.js'
import { Tile } from './tile.js'

/** The parts of a set, in the order of their layers. */
export const GROUND_SLOTS = ['flat', 'slope', 'low', 'patch', 'litter']
/** The grain: metres across its tile, how hard it bends the light, how much it darkens and lightens. */
export const GRAIN = 0.55, GRAIN_BUMP = 1.5, GRAIN_TONE = 0.8
/** Sizes of the slow noise, in metres across its tile. The middle one is turned, so the two never line up. */
export const SLOW = 67.3, MIDDLE = 19.7, TURN = [0.8, 0.6]
let slow = null, grain = null
const pack = (n, fields) => { const d = new Uint8Array(n * n * 4); fields.forEach((f, k) => { for (let i = 0; i < n * n; i++) d[i * 4 + k] = Math.round(clamp(f[i]) * 255) }); return { n, data: d } }
/** Slow noise, 256 across: r and g clouds, b threads, a cells. Clouds have mean 0.5 and spread 0.17. */
export function slowNoise() { if (slow) return slow; const t = new Tile(256, 'slow'), even = a => t.even(a).map(x => 0.5 + x * 0.17), w = t.fbm(6, 3), v = t.fbm(6, 3), th = t.fbm(7, 4), c = t.cells(9, { warp: [w, v], k: 0.03 }); return slow = pack(256, [even(t.fbm(3, 5)), even(t.fbm(4, 5)), th.map(x => smooth(0.12, 0.0, Math.abs(x))), c.edge.map(x => x * 1.8)]) }
/** What a finger feels, 512 across half a metre, as heights: r sand, g fibre, b crackle, a pores. */
export function grainNoise() {
  if (grain) return grain; const n = 512, t = new Tile(n, 'grain'), w = [t.fbm(6, 4), t.fbm(6, 4)], a = t.cells(74), b = t.cells(41), c = t.cells(13, { warp: w, k: 0.02 }), d = t.cells(37, { warp: w, k: 0.01 }), e = t.cells(30), f = t.fbm(12, 5), g = t.fbm(60, 3), hair = new Float32Array(n * n).fill(0.1), R = t.rng.fork('hair')
  t.scatter(1500, (u, v) => { const s = R.range(-0.5, 0.5), up = R.range(0.15, 0.8), r = R.range(0.0022, 0.0045), p = t.path(u, v, R.next() * 6.3, R.range(0.04, 0.11), 7, () => s * 0.3 + R.range(-0.15, 0.15)); t.strand(p, q => r * (1 - q * 0.75), (i, x) => { hair[i] = Math.max(hair[i], up + Math.sqrt(1 - x * x) * 0.2) }) }, 1)
  return grain = pack(n, [t.make((u, v, i) => 0.25 + 0.45 * Math.sqrt(clamp(1 - a.d[i] ** 2 * 1.9)) * (0.4 + a.id[i]) + 0.3 * smooth(0.5, 0.2, b.d[i]) * smooth(0.6, 0.9, b.id[i])), hair, t.make((u, v, i) => 0.55 + f[i] * 0.07 + g[i] * 0.12 - 0.4 * (1 - smooth(0.004, 0.035, c.edge[i])) * smooth(-0.3, 0.2, w[0][i]) - 0.16 * (1 - smooth(0.005, 0.05, d.edge[i])) * smooth(0, 0.4, w[1][i])), t.make((u, v, i) => 0.62 + f[i] * 0.04 + g[i] * 0.05 - 0.55 * (1 - smooth(0.1, 0.12 + 0.2 * e.id[i], e.d[i])))])
}
const sample = ({ n, data }, u, v, ch) => { const x = u * n - 0.5, y = v * n - 0.5, i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, w = a => ((a % n) + n) % n, at = (p, q) => data[(w(q) * n + w(p)) * 4 + ch] / 255; return mix(mix(at(i, j), at(i + 1, j), s), mix(at(i, j + 1), at(i + 1, j + 1), s), t) }
/** Where a layer's two copies are read, so the same spot never comes round again. */
export const offsetOf = i => [Math.sin(3.17 * (i + 1.7)) * 43.7, Math.sin(7.31 * (i + 1.7)) * 43.7]
/** And how far each is turned, radians: a little, so ripples still run one way but no two stretches lie on one grid. */
export const TWIST = 0.42, twistOf = i => Math.sin(5.13 * (i + 0.6)) * TWIST
/** World x, z (in tiles) as a copy reads them. */
export const placeOf = (u, v, i) => { const a = twistOf(i), c = Math.cos(a), s = Math.sin(a), o = offsetOf(i); return [u * c - v * s + o[0], u * s + v * c + o[1]] }

/**
 * layGround(set, { mask, wet, steep, patches, shift }) -> { weights(x, z, y, ny), slotAt(x, z, y, ny), roughAt(x, z, y, ny), rise(x, z, y, ny) }, for the same options as groundMaterial.
 * y and ny are your terrain's height and the upward part of its normal there. rise: metres the drawn surface stands over (or under) it when displaced.
 */
export function layGround(set, { mask = null, wet = null, steep = [0.16, 0.36], patches = 0.4, shift = [0, 0], blur = 0.05 } = {}) {
  const slots = GROUND_SLOTS.filter(k => set[k]), noise = slowNoise(), soft = new Map()
  const clouds = (x, z) => { x += shift[0]; z += shift[1]; const a = sample(noise, x / SLOW, z / SLOW, 0), b = sample(noise, (x * TURN[0] - z * TURN[1]) / MIDDLE, (x * TURN[1] + z * TURN[0]) / MIDDLE, 1); return [a, b] }
  // Heights as the vertices see them: averaged over about a vertex's reach.
  const heights = m => { if (soft.has(m)) return soft.get(m); const k = Math.max(1, Math.round(m.size * blur / m.metres)), n = Math.floor(m.size / k), d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += m.height[(y * k + j) * m.size + x * k + i]; d[(y * n + x) * 4] = s / k / k } const o = { n, data: d }; soft.set(m, o); return o }
  function weights(x, z, y = 0, ny = 1) {
    const [a, b] = clouds(x, z), fuzzy = b - 0.5, marks = mask ? mask.at(x, z) : [0, 0, 0, 0], w = {}; let left = 1; const take = (k, v) => { if (!set[k]) return; w[k] = clamp(v) * left; left -= w[k] }
    take('slope', smooth(steep[0], steep[1], 1 - ny + fuzzy * 0.2)); take('litter', smooth(0.12, 0.6, marks[1] + fuzzy * 0.6)); const level = wet?.level ?? -1e6, fade = wet?.fade ?? 0.35; take('low', smooth(level + fade, level - fade, y + fuzzy * fade * 3)); take('patch', smooth(0.055, -0.055, mix(0.8, 0.34, patches) - (a * 0.62 + b * 0.38)) * (1 - marks[3])); w.flat = left; return { w, a, b, marks }
  }
  return {
    slots, weights, clouds,
    slotAt(x, z, y, ny) { const { w } = weights(x, z, y, ny); return Object.keys(w).reduce((p, q) => w[q] > w[p] ? q : p) },
    /** How rough the ground is just there, 0..1: under 0.1 it is still water, ice or glass. */
    roughAt(x, z, y, ny = 1) { const { w, a, b } = weights(x, z, y, ny), m = set[Object.keys(w).reduce((p, q) => w[q] > w[p] ? q : p)], spot = (a * 0.5 + b) * 9, i = Math.floor(spot), [u, v] = placeOf(x / m.metres, z / m.metres, spot - i > 0.5 ? i + 1 : i), n = m.size, at = q => Math.min(n - 1, Math.floor((q - Math.floor(q)) * n)); return m.roughness[at(v) * n + at(u)] / 255 },
    rise(x, z, y, ny = 1) {
      const { w, a, b, marks } = weights(x, z, y, ny), top = Object.entries(w).sort((p, q) => q[1] - p[1]), third = top[2]?.[1] ?? 0, spot = (a * 0.5 + b) * 9, i = Math.floor(spot), swap = smooth(0.05, 0.95, spot - i), at = m => { const u = x / m.metres, v = z / m.metres, h = heights(m), p = placeOf(u, v, i), q = placeOf(u, v, i + 1); return mix(sample(h, ...p, 0), sample(h, ...q, 0), swap) }
      const A = set[top[0][0]], ha = at(A), wa = top[0][1] - third, wb = (top[1]?.[1] ?? 0) - third, sum = Math.max(1e-4, wa + wb); let h = (ha - 0.5) * A.relief
      if (wb / sum > 0.01) { const B = set[top[1][0]]; h = mix(h, (at(B) - 0.5) * B.relief, wb / sum) } // heights cross over slowly, so no wall stands where two grounds meet
      return h * smooth(0.6, 0.88, ny) * (1 - clamp(marks[0] * 0.85 + marks[3] * 0.6))
    },
  }
}
