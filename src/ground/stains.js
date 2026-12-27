// What has been spilt: a picture of the ground that liquids paint into and the ground material reads. It dyes, wets, smooths and glows.
import { hex } from '../core/color.js'
import { clamp } from '../core/math.js'

/**
 * groundStains({ size = 40 (metres a side), centre: [0, 0], res = 512 }) -> stains.
 * stains.dye: RGBA bytes, res x res, rows along z: square root of the linear colour, and how much of it. stains.film: RGBA bytes: how wet, how rough
 * the film is, how much it glows (in the dye's colour), how thick it lies (255 is 5 cm). Paint into both yourself, then add 1 to stains.version; or:
 * splat(x, z, r, { color, amount = 1, wet = 1, rough = 0.05, glow = 0, thick = 0.002, edge = 0.35 }): a pool with a soft, uneven rim. Colours mix by amount.
 * dry(seconds, { wet = 0.02, stain = 0 }): film and dye lost per second. at(x, z) -> { color, amount, wet, rough, glow, thick }.
 */
export function groundStains({ size = 40, centre = [0, 0], res = 512 } = {}) {
  const N = res * res, k = res / size, x0 = centre[0] - size / 2, z0 = centre[1] - size / 2, dye = new Uint8Array(N * 4), film = new Uint8Array(N * 4), byte = x => Math.round(clamp(x) * 255)
  const wobble = (a, s) => 1 + 0.12 * Math.sin(a * 3 + s) + 0.07 * Math.sin(a * 7 + s * 2.3) + 0.04 * Math.sin(a * 13 + s * 5.1)
  return {
    size, centre, res, x0, z0, dye, film, version: 0,
    splat(x, z, r, { color = [0.3, 0.01, 0.01], amount = 1, wet = 1, rough = 0.05, glow = 0, thick = 0.002, edge = 0.35 } = {}) {
      const c = typeof color === 'string' ? hex(color) : color, X = (x - x0) * k - 0.5, Z = (z - z0) * k - 0.5, R = r * k * 1.25, s = x * 12.9 + z * 78.2
      for (let j = Math.max(0, Math.ceil(Z - R)); j <= Math.min(res - 1, Z + R); j++) for (let i = Math.max(0, Math.ceil(X - R)); i <= Math.min(res - 1, X + R); i++) {
        const dx = i - X, dz = j - Z, d = Math.hypot(dx, dz) / (r * k * wobble(Math.atan2(dz, dx), s)); if (d >= 1) continue; const q = clamp((1 - d) / edge), a = q * q * (3 - 2 * q), o = (j * res + i) * 4, had = dye[o + 3] / 255, add = a * amount, all = had + add * (1 - had * 0.5), f = add / Math.max(1e-4, all)
        for (let n = 0; n < 3; n++) dye[o + n] = Math.round(255 * Math.sqrt(clamp((dye[o + n] / 255) ** 2 * (1 - f) + c[n] * f))); dye[o + 3] = byte(all); const w = film[o] / 255, g = a * wet / Math.max(1e-4, Math.max(w, a * wet)); film[o] = Math.max(film[o], byte(a * wet)); film[o + 1] = Math.round(film[o + 1] * (1 - g) + byte(rough) * g); film[o + 2] = Math.max(film[o + 2], byte(a * glow)); film[o + 3] = Math.min(255, film[o + 3] + byte(a * thick / 0.05))
      }
      this.version++; return this
    },
    // Fractions of a byte are kept until they add up, so a slow drying is not lost to rounding.
    owed: [0, 0],
    dry(seconds, { wet = 0.02, stain = 0 } = {}) { this.owed[0] += seconds * wet * 255; this.owed[1] += seconds * stain * 255; const a = Math.floor(this.owed[0]), b = Math.floor(this.owed[1]); if (!a && !b) return this; this.owed[0] -= a; this.owed[1] -= b; for (let o = 0; o < N * 4; o += 4) { if (a && film[o]) { const w = film[o]; film[o] = Math.max(0, w - a); film[o + 3] = Math.round(film[o + 3] * film[o] / w); film[o + 2] = Math.round(film[o + 2] * film[o] / w) } if (b) dye[o + 3] = Math.max(0, dye[o + 3] - b) } this.version++; return this },
    clear() { dye.fill(0); film.fill(0); this.version++; return this },
    at(x, z) { const i = Math.floor((x - x0) * k), j = Math.floor((z - z0) * k); if (i < 0 || j < 0 || i >= res || j >= res) return { color: [0, 0, 0], amount: 0, wet: 0, rough: 1, glow: 0, thick: 0 }; const o = (j * res + i) * 4; return { color: [0, 1, 2].map(n => (dye[o + n] / 255) ** 2), amount: dye[o + 3] / 255, wet: film[o] / 255, rough: film[o + 1] / 255, glow: film[o + 2] / 255, thick: film[o + 3] / 255 * 0.05 } },
  }
}
