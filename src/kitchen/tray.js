// The table under a dish, as a height map: what is put down is stamped into it, and what comes next is let down onto it, so pieces rest
// on each other and sauces know where the hollows are. Metres, y up, the middle of the plate at the origin. Three-free.
const { min, max, floor, round, sin, cos, abs, hypot } = Math
export class Tray {
  constructor(R = 0.17, n = 170) { this.R = R; this.n = n; this.c = 2 * R / n; this.h = new Float32Array(n * n) }
  cell(x) { return floor((x + this.R) / this.c) }
  /** Height at a spot, smooth. */
  at(x, z) { const { n, c, R, h } = this, u = min(n - 1.001, max(0, (x + R) / c - 0.5)), v = min(n - 1.001, max(0, (z + R) / c - 0.5)), i = floor(u), j = floor(v), a = u - i, b = v - j, i1 = min(n - 1, i + 1), j1 = min(n - 1, j + 1); return (h[j * n + i] * (1 - a) + h[j * n + i1] * a) * (1 - b) + (h[j1 * n + i] * (1 - a) + h[j1 * n + i1] * a) * b }
  /** The highest thing within r. */
  top(x, z, r) { const { n, c, h } = this; let y = -1; const k = max(0, floor(r / c)), i0 = this.cell(x), j0 = this.cell(z); for (let j = max(0, j0 - k); j <= min(n - 1, j0 + k); j++) for (let i = max(0, i0 - k); i <= min(n - 1, i0 + k); i++) if (hypot(i - i0, j - j0) <= k + 0.5) y = max(y, h[j * n + i]); return y }
  /** Each cell under some triangles: put(cell, y). P: flat points, I: triples. */
  fill(P, I, put) {
    const { n, c, R } = this; for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3, ax = (P[a] + R) / c, az = (P[a + 2] + R) / c, bx = (P[b] + R) / c, bz = (P[b + 2] + R) / c, ex = (P[e] + R) / c, ez = (P[e + 2] + R) / c, area = (bx - ax) * (ez - az) - (bz - az) * (ex - ax)
      for (const [x, z, y] of [[ax, az, P[a + 1]], [bx, bz, P[b + 1]], [ex, ez, P[e + 1]]]) { const i = floor(x), j = floor(z); if (i >= 0 && j >= 0 && i < n && j < n) put(j * n + i, y) }
      if (abs(area) < 1e-9) continue; const x0 = max(0, floor(min(ax, bx, ex))), x1 = min(n - 1, floor(max(ax, bx, ex))), z0 = max(0, floor(min(az, bz, ez))), z1 = min(n - 1, floor(max(az, bz, ez))); if (x1 - x0 < 1 && z1 - z0 < 1) continue
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = i + 0.5, z = j + 0.5, u = ((bx - x) * (ez - z) - (bz - z) * (ex - x)) / area, v = ((ex - x) * (az - z) - (ez - z) * (ax - x)) / area, w = 1 - u - v; if (u >= 0 && v >= 0 && w >= 0) put(j * n + i, P[a + 1] * u + P[b + 1] * v + P[e + 1] * w) }
    }
  }
  stamp(P, I) { const h = this.h; this.fill(P, I, (k, y) => { if (y > h[k]) h[k] = y }) }
  /** How far down points P may come before they touch: the lift that makes them rest. sink: how much of the touching cells may give way (0..0.3). */
  rest(P, sink = 0.04) { const { n, h } = this, low = new Map(); for (let i = 0; i < P.length; i += 3) { const a = this.cell(P[i]), b = this.cell(P[i + 2]); if (a < 0 || b < 0 || a >= n || b >= n) continue; const k = b * n + a, y = P[i + 1]; if (!(low.get(k) <= y)) low.set(k, y) } const gaps = [...low].map(([k, y]) => h[k] - y).sort((x, y) => y - x); return gaps.length ? gaps[min(gaps.length - 1, floor(gaps.length * sink))] : 0 }
}
/** A turn as rows: yaw about y, then lean about x and z. */
export function turn(yaw = 0, lx = 0, lz = 0) { const a = cos(yaw), b = sin(yaw), c = cos(lx), d = sin(lx), e = cos(lz), f = sin(lz), Y = [[a, 0, b], [0, 1, 0], [-b, 0, a]], X = [[1, 0, 0], [0, c, -d], [0, d, c]], Z = [[e, -f, 0], [f, e, 0], [0, 0, 1]], mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])); return mul(mul(X, Z), Y) }
export const spun = (M, x, y, z) => [M[0][0] * x + M[0][1] * y + M[0][2] * z, M[1][0] * x + M[1][1] * y + M[1][2] * z, M[2][0] * x + M[2][1] * y + M[2][2] * z]
