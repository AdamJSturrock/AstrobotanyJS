// Light in a coarse grid. The star comes in through the gap overhead and lands on some ledges and not on others; what it lands on throws
// light back, coloured by what it hit; and everything that glows by itself adds its own. All of it is worked out once, in cells of half a
// metre, into one small picture any shader can read for the price of a texture. After the bounce light of Ravine
// (shaders/irradiance.wgsl), MIT, Copyright (c) 2026 Diffusion Studio Inc.: there cones through a mip chain on the graphics card, here a
// few rounds of light seeping from cell to open cell on the processor, so it also runs where there are no compute shaders.
import { clamp, smooth } from '../core/math.js'

/**
 * createLight(plan, { step }) -> grid: { size, lo, step, open (0 rock .. 1 air), sun (0..1), sky (0..1), add(p, rgb, power), settle(), at(x, y, z, out) }.
 * at() gives [r, g, b, sun]: soft light from all round, and how much of the star reaches there.
 */
export function createLight(plan, { step = 0.5 } = {}) {
  const lo = plan.lo.map(v => v - step), size = [0, 1, 2].map(i => Math.ceil((plan.hi[i] + step * 2 - lo[i]) / step)), [X, Y, Z] = size, n = X * Y * Z, d = new Float32Array(n), sun = new Float32Array(n), sky = new Float32Array(n), at3 = (x, y, z) => x + X * (y + Y * z)
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) d[at3(x, y, z)] = plan.sd(lo[0] + (x + 0.5) * step, lo[1] + (y + 0.5) * step, lo[2] + (z + 0.5) * step, false)
  const tri = (A, px, py, pz, out = 9) => { const x = (px - lo[0]) / step - 0.5, y = Math.max(0, (py - lo[1]) / step - 0.5), z = (pz - lo[2]) / step - 0.5; if (y > Y - 1.01 || z > Z - 1.01 || z < 0 || x < 0 || x > X - 1.01) return out; const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, q = at3(i, j, k), m = (a, b, t) => a + (b - a) * t; return m(m(m(A[q], A[q + 1], u), m(A[q + X], A[q + X + 1], u), v), m(m(A[q + X * Y], A[q + X * Y + 1], u), m(A[q + X * Y + X], A[q + X * Y + X + 1], u), v), w) }
  const reach = (px, py, pz, r, far, soft) => { let t = 0.35, v = 1; for (let i = 0; i < 22 && t < far; i++) { const h = tri(d, px + r[0] * t, py + r[1] * t, pz + r[2] * t); v = Math.min(v, 0.5 + h * soft / t); if (v <= 0) return 0; t += Math.max(0.3, h * 0.9) } return clamp(v) }
  const ways = [[0, 1, 0], [0.45, 0.85, 0.2], [-0.45, 0.85, -0.1], [0.1, 0.75, 0.6], [-0.1, 0.75, -0.62], [0.2, 0.4, -0.9]].map(v => { const l = Math.hypot(...v); return v.map(q => q / l) })
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = at3(x, y, z); if (d[i] < -step * 0.9) continue; const p = [lo[0] + (x + 0.5) * step, lo[1] + (y + 0.5) * step, lo[2] + (z + 0.5) * step]; sun[i] = reach(...p, plan.sun, 24, 5); let s = 0; for (const w of ways) s += reach(...p, w, 11, 2.2); sky[i] = s / ways.length }
  const soft = new Float32Array(n * 3), own = new Float32Array(n * 3), open = Float32Array.from(d, v => smooth(-step * 0.7, step * 0.45, v)), sun0 = Float32Array.from(sun), open0 = Float32Array.from(open), c = plan.colours, N = [1, -1, X, -X, X * Y, -X * Y]
  const grid = {
    size, lo, step, d, sun, sky, open, soft,
    /** Something that glows here: rgb linear. */
    add([px, py, pz], rgb, power = 1) { const x = Math.floor((px - lo[0]) / step), y = Math.floor((py - lo[1]) / step), z = Math.floor((pz - lo[2]) / step); if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) return; const i = at3(x, y, z) * 3; for (let k = 0; k < 3; k++) own[i + k] += rgb[k] * power },
    /** Let it seep from cell to cell. rounds: how far; each round reaches one cell further. May be called again after more was added. */
    settle({ rounds = 9, bounce = 1, skyPower = 1 } = {}) {
      sun.set(sun0); open.set(open0)
      const rock = c.rock2.map((v, k) => (v + c.moss[k]) * 0.5), src = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const wall = smooth(step * 1.3, step * 0.2, Math.abs(d[i])), lit = sun[i] * wall * bounce * 1.15; for (let k = 0; k < 3; k++) src[i * 3 + k] = own[i * 3 + k] + lit * c.star[k] * rock[k] * 1.6 }
      let A = Float32Array.from(src), B = new Float32Array(n * 3)
      for (let q = 0; q < rounds; q++) { for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const i = at3(x, y, z), o = open[i]; if (o < 0.02) { B[i * 3] = B[i * 3 + 1] = B[i * 3 + 2] = 0; continue } let r = 0, g = 0, b = 0, w = 0; for (const e of N) { const j = i + e, h = open[j]; w += 0.35 + 0.65 * h; r += A[j * 3] * h; g += A[j * 3 + 1] * h; b += A[j * 3 + 2] * h } const m = 0.93 / w; B[i * 3] = src[i * 3] * 0.42 + r * m; B[i * 3 + 1] = src[i * 3 + 1] * 0.42 + g * m; B[i * 3 + 2] = src[i * 3 + 2] * 0.42 + b * m } [A, B] = [B, A] }
      const up = c.sky.map((v, k) => v * 0.62 + c.haze[k] * 0.38); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) soft[i * 3 + k] = A[i * 3 + k] + up[k] * sky[i] * skyPower
      // A wall's own cell is half rock: give it the light of the open air beside it, so faces do not go black.
      for (let q = 0; q < 2; q++) for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const i = at3(x, y, z); if (open[i] > 0.6) continue; let r = soft[i * 3] * open[i], g = soft[i * 3 + 1] * open[i], b = soft[i * 3 + 2] * open[i], s = sun[i] * open[i], w = open[i] + 1e-3; for (const e of N) { const j = i + e, h = open[j]; w += h; r += soft[j * 3] * h; g += soft[j * 3 + 1] * h; b += soft[j * 3 + 2] * h; s += sun[j] * h } soft[i * 3] = r / w; soft[i * 3 + 1] = g / w; soft[i * 3 + 2] = b / w; if (open[i] < 0.3) { sun[i] = s / w; open[i] = Math.min(1, w / 4) } }
      return grid
    },
    at(px, py, pz, out = [0, 0, 0, 0]) { const x = clamp((px - lo[0]) / step - 0.5, 0, X - 1.001), y = clamp((py - lo[1]) / step - 0.5, 0, Y - 1.001), z = clamp((pz - lo[2]) / step - 0.5, 0, Z - 1.001), i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k; out[0] = out[1] = out[2] = out[3] = 0; for (let e = 0; e < 8; e++) { const q = at3(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2)), m = (e & 1 ? u : 1 - u) * (e & 2 ? v : 1 - v) * (e & 4 ? w : 1 - w); out[0] += soft[q * 3] * m; out[1] += soft[q * 3 + 1] * m; out[2] += soft[q * 3 + 2] * m; out[3] += sun[q] * m } return out },
    /** As a picture for the graphics card: RGBA8, colour as its square root over `most`. */
    picture(most = 2) { const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(255 * Math.sqrt(clamp(soft[i * 3 + k] / most))); o[i * 4 + 3] = Math.round(255 * sun[i]) } return { data: o, size, lo, step, most } },
  }
  return grid
}
