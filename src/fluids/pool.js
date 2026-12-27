// A liquid lying on the ground: how deep it is on a grid of cells. It spreads until it is as thin as its surface tension lets it be, stops
// where it is stiffer than it is steep, runs together with what is already there and levels. No three.js, no clock, no dice of its own.
import { clamp, smooth } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'

export const POOL = 128 // cells along a side
export class Pool {
  /** l: a liquid, x, z: the middle, size: metres a side, bead: metres, seed. */
  constructor(l, x, z, size, bead, seed = 1) {
    const N = POOL * POOL; Object.assign(this, { l, x, z, size, bead, cell: size / POOL, h: new Float32Array(N), stain: new Float32Array(N), pit: new Float32Array(N), wave: new Float32Array(N), waveV: new Float32Array(N), heat: new Float32Array(N), awake: 0, version: 0, volume: 0, gone: 0, fire: 0, r: 0, told: 0, box: [POOL, POOL, 0, 0] })
    // The ground is never even: some spots take the liquid sooner. Ink finds every crack and feathers out.
    const { rough, rest, feather = 0 } = l.shape, q = seed * 1.37, limit = this.limit = new Float32Array(N); this.rest = rest * bead
    for (let j = 0, i = 0; j < POOL; j++) for (let k = 0; k < POOL; k++, i++) { const u = k * 0.055, v = j * 0.055, n = fbm(u + q, 3.1, v - q, 3); let a = 1 + n * rough * 2.2; if (feather) { const w = noise(u * 0.8 + 9, q, v * 0.8) * 1.6, ridge = Math.abs(noise(u * 2.3 + w, q + 5, v * 2.3 - w)) * 1.5 + Math.abs(noise(u * 5.1 - w, q, v * 5.1 + w)) * 0.8; a = 0.16 + ridge * 2.9 } limit[i] = Math.max(0.12, a) }
  }
  index(x, z) { const i = Math.floor((x - this.x) / this.cell + POOL / 2), j = Math.floor((z - this.z) / this.cell + POOL / 2); return i < 1 || j < 1 || i > POOL - 2 || j > POOL - 2 ? -1 : j * POOL + i }
  depth(x, z) { const i = this.index(x, z); return i < 0 ? 0 : this.h[i] }
  /** Pour volume (m3) in round x, z over r metres. Returns what fell outside. */
  add(x, z, volume, r, hot = 1) {
    if (this.index(x, z) < 0) return volume; const c = this.cell, X = (x - this.x) / c + POOL / 2 - 0.5, Z = (z - this.z) / c + POOL / 2 - 0.5, R = Math.max(1.2, r / c), i0 = Math.max(1, Math.floor(X - R)), i1 = Math.min(POOL - 2, Math.ceil(X + R)), j0 = Math.max(1, Math.floor(Z - R)), j1 = Math.min(POOL - 2, Math.ceil(Z + R)); let sum = 0
    const w = (i, j) => Math.max(0, 1 - ((i - X) ** 2 + (j - Z) ** 2) / (R * R)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) sum += w(i, j); if (!sum) return volume
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = w(i, j); if (q) { const k = j * POOL + i; this.h[k] += volume * q / sum / (c * c); this.heat[k] = Math.max(this.heat[k], hot * Math.min(1, q * 2)) } }
    const b = this.box; b[0] = Math.min(b[0], i0 - 1); b[1] = Math.min(b[1], j0 - 1); b[2] = Math.max(b[2], i1 + 1); b[3] = Math.max(b[3], j1 + 1); this.volume += volume; this.awake = 6; this.version++; return 0
  }
  /** A drop lands: rings run out from it. */
  knock(x, z, strength) { const i = this.index(x, z); if (i < 0) return; for (const d of [0, 1, -1, POOL, -POOL]) this.waveV[i + d] -= strength * (d ? 0.5 : 1); this.awake = Math.max(this.awake, 3) }
  /** One step of dt seconds. */
  step(dt, { rain = 0 } = {}) {
    const { h, limit, l, cell, rest, box } = this, eps = rest * 0.02, S = l.shape; if (this.volume <= 0 && this.awake <= 0) return
    const [x0, z0, x1, z1] = [Math.max(1, box[0] - 1), Math.max(1, box[1] - 1), Math.min(POOL - 2, box[2] + 1), Math.min(POOL - 2, box[3] + 1)], move = clamp(0.21 * (l.viscosity / 0.001) ** -0.16, 0.012, 0.21), stiff = l.yield ? rest * 0.05 * Math.min(6, l.yield ** 0.5) : rest * 0.004
    let moved = 0
    if (this.awake > 0) {
      const times = l.viscosity < 0.5 ? 3 : 1; for (let q = 0; q < times; q++) for (let j = z0; j <= z1; j++) for (let i = x0, k = j * POOL + x0; i <= x1; i++, k++) {
        const a = h[k]; for (let e = 0; e < 4; e++) {
          const o = e === 0 ? 1 : e === 1 ? POOL : e === 2 ? POOL + 1 : POOL - 1, b = h[k + o], d = h[k] - b, up = d > 0, from = up ? k : k + o, to = up ? k + o : k, hi = h[from], lo = h[to], D = Math.abs(d); if (D < stiff) continue
          // Its edge only moves on once it stands higher than the ground there holds it.
          if (lo < eps && hi < rest * limit[to]) continue; const m = Math.min(hi * 0.24, D * move * (e < 2 ? 1 : 0.6)); h[from] -= m; h[to] += m; moved += m
        }
        void a
      }
      this.awake -= dt; if (moved > rest * 0.02) this.awake = Math.max(this.awake, 1)
    }
    const lost = Math.min(0.5, (l.evaporate + l.soak * 0.8 + (this.fire > 0 ? 9 : 0)) / 60 * dt), eat = l.corrosion * dt; let n = 0, sum = 0, X0 = POOL, X1 = 0, Z0 = POOL, Z1 = 0
    // Thin places dry first, so a puddle shrinks from its edge.
    for (let j = z0; j <= z1; j++) for (let i = x0, k = j * POOL + x0; i <= x1; i++, k++) {
      if (h[k] > 0) { const t = Math.min(h[k], rest * lost * (0.6 + 0.4 * h[k] / rest) + (h[k] < eps ? eps * dt * 0.4 : 0)); h[k] -= t; this.gone += t * cell * cell; if (h[k] < 1e-9) { this.gone += h[k] * cell * cell; h[k] = 0 } }
      const d = h[k]; if (d > eps) { n++; if (i < X0) X0 = i; if (i > X1) X1 = i; if (j < Z0) Z0 = j; if (j > Z1) Z1 = j; this.stain[k] = Math.min(1, this.stain[k] + dt * 1.5 * smooth(0, rest * 0.3, d)); if (eat) this.pit[k] = Math.min(1, this.pit[k] + eat * 0.11 * smooth(0, rest, d) * (0.55 + limit[k] * 0.45)) }
      sum += d; if (this.heat[k] > 0) this.heat[k] = Math.max(0, this.heat[k] - dt * 0.13)
    }
    this.volume = sum * cell * cell; if (this.volume < 1e-15) { this.gone += this.volume; this.volume = 0 } this.area = n * cell * cell; this.r = Math.sqrt(this.area / Math.PI); if (n) { this.mid = [this.x + ((X0 + X1 + 1) / 2 - POOL / 2) * cell, this.z + ((Z0 + Z1 + 1) / 2 - POOL / 2) * cell] }
    for (let k = 0; k < 2; k++) { box[k] = Math.min(box[k], k ? Z0 : X0); box[k + 2] = Math.max(box[k + 2], k ? Z1 : X1) }
    // Rings on what is thin enough to carry them.
    if (S.ripple) { const W = this.wave, V = this.waveV, c2 = 0.2, keep = Math.exp(-dt * 2.6); let any = 0; for (let j = z0; j <= z1; j++) for (let i = x0, k = j * POOL + x0; i <= x1; i++, k++) { if (h[k] < eps) { W[k] = V[k] = 0; continue } const at = d => h[k + d] < eps ? W[k] : W[k + d]; V[k] = (V[k] + (at(1) + at(-1) + at(POOL) + at(-POOL) - 4 * W[k]) * c2) * keep; any = Math.max(any, Math.abs(V[k])) } if (any > 1e-3) { for (let j = z0; j <= z1; j++) for (let i = x0, k = j * POOL + x0; i <= x1; i++, k++) W[k] = (W[k] + V[k]) * 0.995; this.awake = Math.max(this.awake, 0.3) } }
    if (this.fire > 0) { this.fire = Math.max(0, this.fire - dt * 0.12); if (!this.volume) this.fire = 0 }
    this.version++
  }
}
