// Smooth noise over the ground: gradient noise in two dimensions, quick enough to ask for a quarter of a million times.
const G = new Float32Array(512); for (let i = 0; i < 256; i++) { G[i * 2] = Math.cos(i / 256 * Math.PI * 2); G[i * 2 + 1] = Math.sin(i / 256 * Math.PI * 2) }
export const hash2 = (x, y, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 2246822519 | 0); return (h ^ h >>> 16) >>> 0 }
/** 0..1 from three whole numbers. */
export const rand2 = (x, y, s) => hash2(x, y, s) / 4294967296
/** About -1..1. */
export function noise2(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10)
  const a = (hash2(i, j, s) & 255) * 2, b = (hash2(i + 1, j, s) & 255) * 2, c = (hash2(i, j + 1, s) & 255) * 2, d = (hash2(i + 1, j + 1, s) & 255) * 2
  const p = G[a] * f + G[a + 1] * g, q = G[b] * (f - 1) + G[b + 1] * g, r = G[c] * f + G[c + 1] * (g - 1), t = G[d] * (f - 1) + G[d + 1] * (g - 1)
  return (p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v) * 1.5
}
export function fbm2(x, y, s = 0, o = 4) { let a = 0.5, n = 0; for (let i = 0; i < o; i++) { n += a * noise2(x, y, s + i); const X = x * 1.6 + y * 1.2 + 17.3; y = y * 1.6 - x * 1.2 + 9.1; x = X; a *= 0.5 } return n }
/** Sharp crests: 0..1. Each octave is quiet where the last one was low, so valleys stay smooth and peaks are broken. */
export function ridge2(x, y, s = 0, o = 5) { let a = 0.5, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise2(x, y, s + i)); r *= r * w; w = Math.min(1, Math.max(0, r * 1.7)); n += r * a; const X = x * 1.6 + y * 1.2 + 5.7; y = y * 1.6 - x * 1.2 + 3.3; x = X; a *= 0.48 } return n }
/** The nearest few jittered points of a grid: calls f(distance, cell hash 0..1, dx, dz, i, j) for the 3 x 3 cells round a point, all in cells. */
export function near2(x, y, s, f, jitter = 0.8) { const i = Math.floor(x), j = Math.floor(y); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const I = i + a, J = j + b, X = I + 0.5 + (rand2(I, J, s) - 0.5) * jitter - x, Y = J + 0.5 + (rand2(I, J, s + 1) - 0.5) * jitter - y; f(Math.hypot(X, Y), rand2(I, J, s + 2), -X, -Y, I, J) } }
