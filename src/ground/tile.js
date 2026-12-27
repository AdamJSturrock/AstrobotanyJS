// A square of ground that repeats without a seam. Everything here wraps at the edges, and every frequency is counted in whole turns per tile,
// so the same recipe gives the same ground at any resolution. Fields are Float32Arrays of n * n; colours are linear RGB.
import { Rng } from '../core/rng.js'
import { clamp, smooth, TAU } from '../core/math.js'

const wrap = (a, m) => ((a % m) + m) % m
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296 }

export class Tile {
  constructor(n, seed) {
    this.n = n; this.N = n * n; this.key = String(seed); this.rng = new Rng('ground:' + seed); this.s0 = Math.floor(this.rng.next() * 1e6); this.calls = 0
    this.h = new Float32Array(this.N); this.rough = new Float32Array(this.N).fill(0.85); this.metal = new Float32Array(this.N)
    this.rgb = new Float32Array(this.N * 3); this.lit = new Float32Array(this.N * 3)
  }
  /** A fresh number for the next field, so adding one never moves the others before it. */
  seed() { return this.s0 + ++this.calls * 7919 }
  make(f) { const o = new Float32Array(this.N), n = this.n; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) o[i] = f((x + 0.5) / n, (y + 0.5) / n, i); return o }
  each(f) { const n = this.n; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) f(i, (x + 0.5) / n, (y + 0.5) / n) }

  /** Gradient noise, f lumps across the tile (fy down it), added into o. About -1..1. */
  noise(f, { fy = f, amp = 1, into = new Float32Array(this.N), seed = this.seed(), shape = 0 } = {}) {
    const n = this.n, gx = new Float32Array(f * fy), gy = new Float32Array(f * fy); for (let j = 0; j < fy; j++) for (let i = 0; i < f; i++) { const a = hash(i, j, seed) * TAU; gx[j * f + i] = Math.cos(a) * 1.5; gy[j * f + i] = Math.sin(a) * 1.5 }
    const X = new Int32Array(n), X1 = new Int32Array(n), U = new Float32Array(n), S = new Float32Array(n); for (let x = 0; x < n; x++) { const q = (x + 0.5) / n * f, i = Math.floor(q), t = q - i; X[x] = i % f; X1[x] = (i + 1) % f; U[x] = t; S[x] = t * t * t * (t * (t * 6 - 15) + 10) }
    for (let y = 0, k = 0; y < n; y++) {
      const q = (y + 0.5) / n * fy, j = Math.floor(q), v = q - j, t = v * v * v * (v * (v * 6 - 15) + 10), a = (j % fy) * f, b = ((j + 1) % fy) * f
      for (let x = 0; x < n; x++, k++) {
        const i = X[x], i1 = X1[x], u = U[x], s = S[x], p = gx[a + i] * u + gy[a + i] * v, q = gx[a + i1] * (u - 1) + gy[a + i1] * v, r = gx[b + i] * u + gy[b + i] * (v - 1), w = gx[b + i1] * (u - 1) + gy[b + i1] * (v - 1)
        let z = p + (q - p) * s; z += (r + (w - r) * s - z) * t; into[k] += (shape === 1 ? 1 - Math.abs(z) * 2 : shape === 2 ? Math.abs(z) * 2 - 1 : z) * amp
      }
    }
    return into
  }
  /** Noise on noise, each octave twice as fine. shape 0 clouds, 1 ridges, 2 billows. Octaves finer than the tile can show are left out. */
  fbm(f, o = 5, { gain = 0.5, shape = 0, fy = f } = {}) { const into = new Float32Array(this.N), base = this.seed(); let a = 1; for (let k = 0; k < o; k++) { const m = 1 << k; if (Math.max(f, fy) * m > this.n * 0.4) break; this.noise(f * m, { fy: fy * m, amp: a, into, seed: base + k * 101, shape }); a *= gain } return into }
  /** One number per grain, r grains across the tile: sand, grit, sparkle. The same grains at every resolution they fit in. */
  grain(r = 512) { const s = this.seed(), m = Math.min(r, this.n); return this.make((u, v) => hash(Math.floor(u * m), Math.floor(v * m), s)) }

  /** Read a field elsewhere: dx, dy are fields of offsets in tiles, times k. */
  warp(a, dx, dy, k = 1) { const n = this.n, o = new Float32Array(this.N); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) o[i] = this.at(a, x + dx[i] * k * n, y + dy[i] * k * n); return o }
  /** A field between its pixels, wrapped. */
  at(a, x, y) { const n = this.n, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, x0 = wrap(i, n), x1 = (x0 + 1) % n, y0 = wrap(j, n) * n, y1 = wrap(j + 1, n) * n, p = a[y0 + x0], q = a[y1 + x0]; return (p + (a[y0 + x1] - p) * u) * (1 - v) + (q + (a[y1 + x1] - q) * u) * v }
  /** Soft copy, r in tiles. Three box passes, close to a Gaussian. */
  blur(a, r) {
    const n = this.n, w = Math.max(0, Math.round(r * n * 0.6)); if (!w) return a.slice(); let s = a, d = new Float32Array(this.N); const k = 1 / (2 * w + 1), tmp = new Float32Array(this.N)
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < n; y++) { let sum = 0; const o = y * n; for (let x = -w; x <= w; x++) sum += s[o + wrap(x, n)]; for (let x = 0; x < n; x++) { tmp[o + x] = sum * k; sum += s[o + wrap(x + w + 1, n)] - s[o + wrap(x - w, n)] } }
      for (let x = 0; x < n; x++) { let sum = 0; for (let y = -w; y <= w; y++) sum += tmp[wrap(y, n) * n + x]; for (let y = 0; y < n; y++) { d[y * n + x] = sum * k; sum += tmp[wrap(y + w + 1, n) * n + x] - tmp[wrap(y - w, n) * n + x] } }
      s = d
    }
    return d
  }

  /**
   * Cells round scattered points, f across and fy down. jitter 0 keeps them in rows, stagger moves every other row half a cell (hexagons; fy must be even).
   * warp [dx, dy] bends the borders by k tiles. -> fields: d to the point, edge to the border (both in cells), id 0..1, px and py from the point (cells).
   */
  cells(f, { fy = f, jitter = 1, stagger = false, warp = null, k = 0.02 } = {}) {
    const n = this.n, N = this.N, seed = this.seed(), d = new Float32Array(N), edge = new Float32Array(N), id = new Float32Array(N), px = new Float32Array(N), py = new Float32Array(N), ky = f / fy
    const jx = new Float32Array(f * fy), jy = new Float32Array(f * fy), ids = new Float32Array(f * fy); for (let j = 0; j < fy; j++) for (let i = 0; i < f; i++) { const c = j * f + i; jx[c] = 0.5 + (hash(i, j, seed) - 0.5) * jitter + (stagger && j & 1 ? 0.5 : 0) - (stagger ? 0.25 : 0); jy[c] = 0.5 + (hash(i, j, seed + 1) - 0.5) * jitter; ids[c] = hash(i, j, seed + 2) }
    for (let y = 0, q = 0; y < n; y++) for (let x = 0; x < n; x++, q++) {
      const u = ((x + 0.5) / n + (warp ? warp[0][q] * k : 0)) * f, v = ((y + 0.5) / n + (warp ? warp[1][q] * k : 0)) * fy, i = Math.floor(u), j = Math.floor(v); let best = 99, bi = 0, bj = 0, bx = 0, by = 0
      for (let b = -1; b < 2; b++) for (let a = -2; a < 3; a++) { const c = wrap(j + b, fy) * f + wrap(i + a, f), X = i + a + jx[c] - u, Y = (j + b + jy[c] - v) * ky, e = X * X + Y * Y; if (e < best) { best = e; bi = i + a; bj = j + b; bx = X; by = Y } }
      let near = 9
      for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { if (!a && !b) continue; const c = wrap(bj + b, fy) * f + wrap(bi + a, f), X = bi + a + jx[c] - u, Y = (bj + b + jy[c] - v) * ky, ex = X - bx, ey = Y - by, l = Math.hypot(ex, ey); if (l > 1e-6) { const m = ((X + bx) * ex + (Y + by) * ey) / (2 * l); if (m < near) near = m } }
      d[q] = Math.sqrt(best); edge[q] = Math.max(0, near); id[q] = ids[wrap(bj, fy) * f + wrap(bi, f)]; px[q] = -bx; py[q] = -by
    }
    return { d, edge, id, px, py }
  }

  /** Visit the pixels of a disc at u, v (tiles), radius r, wrapped: f(i, x, y) with x, y -1..1 across it, turned by a. */
  stamp(u, v, r, f, a = 0) { const n = this.n, X = u * n - 0.5, Y = v * n - 0.5, R = r * n, c = Math.cos(a), s = Math.sin(a); for (let y = Math.ceil(Y - R); y <= Y + R; y++) for (let x = Math.ceil(X - R); x <= X + R; x++) { const p = (x - X) / R, q = (y - Y) / R; if (p * p + q * q <= 1) f(wrap(y, n) * n + wrap(x, n), p * c + q * s, q * c - p * s) } }
  /** count points spread evenly but not in rows: each tries a few places and takes the one with most room. f(u, v, k, rng) */
  scatter(count, f, tries = 6) { const r = this.rng.fork('scatter' + this.seed()), g = Math.max(1, Math.floor(Math.sqrt(count / 2))), at = Array.from({ length: g * g }, () => []), all = []; for (let k = 0; k < count; k++) { let best = null, far = -1; for (let t = 0; t < tries; t++) { const u = r.next(), v = r.next(), i = Math.floor(u * g), j = Math.floor(v * g); let near = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (const q of at[wrap(j + b, g) * g + wrap(i + a, g)]) { let x = Math.abs(q[0] - u), y = Math.abs(q[1] - v); x = Math.min(x, 1 - x); y = Math.min(y, 1 - y); near = Math.min(near, x * x + y * y) } if (near > far) { far = near; best = [u, v] } } at[Math.floor(best[1] * g) * g + Math.floor(best[0] * g)].push(best); all.push(best) } all.forEach((p, k) => f(p[0], p[1], k, r)) }
  /** A line that bends as it goes: from u, v heading a, len tiles in m steps. turn(t, u, v) adds to the heading. -> [[u, v], ...] unwrapped */
  path(u, v, a, len, m, turn) { const p = [[u, v]], s = len / m; for (let i = 0; i < m; i++) { a += turn(i / m, u, v); u += Math.cos(a) * s; v += Math.sin(a) * s; p.push([u, v]) } return p }
  /** Draw along a line: r(t) its half width in tiles; f(i, across -1..1, t, side) for each pixel, once per stretch it is nearest to. */
  strand(p, r, f) {
    const n = this.n, m = p.length - 1
    for (let k = 0; k < m; k++) {
      const [ax, ay] = p[k], [bx, by] = p[k + 1], x0 = ax * n - 0.5, y0 = ay * n - 0.5, dx = (bx - ax) * n, dy = (by - ay) * n, l2 = dx * dx + dy * dy || 1, l = Math.sqrt(l2), R = Math.max(r(k / m), r((k + 1) / m)) * n + 0.7
      for (let y = Math.ceil(Math.min(y0, y0 + dy) - R); y <= Math.max(y0, y0 + dy) + R; y++) for (let x = Math.ceil(Math.min(x0, x0 + dx) - R); x <= Math.max(x0, x0 + dx) + R; x++) {
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2), ex = x - x0 - dx * t, ey = y - y0 - dy * t, w = Math.max(r((k + t) / m) * n, 0.35), e = Math.hypot(ex, ey) / w; if (e <= 1) f(wrap(y, n) * n + wrap(x, n), e, (k + t) / m, (dx * ey - dy * ex) / (l * w))
      }
    }
  }
  /** A field as deviations from its mean: 1 is a common bump, 2 a strong one. So thresholds mean the same in every kind. */
  even(a) { let m = 0, v = 0; for (let i = 0; i < this.N; i++) m += a[i]; m /= this.N; for (let i = 0; i < this.N; i++) v += (a[i] - m) ** 2; const k = 1 / Math.max(1e-9, Math.sqrt(v / this.N)), o = new Float32Array(this.N); for (let i = 0; i < this.N; i++) o[i] = (a[i] - m) * k; return o }
  /** What stands out and what lies low at three sizes: edges (fine), stones and cracks (mid), mounds and hollows (wide). As deviations. */
  forms(h = this.h) { const less = r => { const b = this.blur(h, r); for (let i = 0; i < this.N; i++) b[i] = h[i] - b[i]; return this.even(b) }; return { fine: less(0.0035), mid: less(0.014), wide: less(0.06) } }
  /** Sediment: soft stuff fills the lows up to a wavy level, k soft where it laps the sides. Changes h; -> how deep it lies, 0..1. level: number or field over the local mean. */
  fill(h, level, { r = 0.07, k = 0.05, seat = this.blur(h, r) } = {}) { const deep = new Float32Array(this.N); for (let i = 0; i < this.N; i++) { const s = seat[i] + (level.length ? level[i] : level), q = clamp(0.5 + (s - h[i]) / (2 * k)); h[i] = h[i] * (1 - q) + s * q + k * q * (1 - q); deep[i] = q } return deep }
  /**
   * Rain: drops run down h, dig where they are quick and lay down what they carry where they slow. Leaves rills, fans and softened ledges.
   * Worked out on a 256 grid whatever the size, so every size wears alike. Changes h; -> where water ran, 0..1.
   */
  erode(h, { drops = 9000, tall = 15, life = 42, dig = 0.28, lay = 0.3, carry = 3.5 } = {}) {
    const n = this.n, m = Math.min(256, n), z = new Float32Array(m * m), ran = new Float32Array(m * m), q = n / m, r = this.rng.fork('rain' + this.seed()); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let s = 0, c = 0; for (let j = Math.floor(y * q); j < Math.floor((y + 1) * q); j++) for (let i = Math.floor(x * q); i < Math.floor((x + 1) * q); i++) { s += h[j * n + i]; c++ } z[y * m + x] = s / c * tall }
    const was = z.slice(), M = m - 1, pow2 = (m & M) === 0, w = pow2 ? a => a & M : a => wrap(a, m)
    for (let k = 0; k < drops; k++) {
      let x = r.next() * m, y = r.next() * m, dx = 0, dy = 0, v = 1, water = 1, load = 0
      for (let s = 0; s < life; s++) {
        const i = Math.floor(x), j = Math.floor(y), u = x - i, t = y - j, a = w(j) * m + w(i), b = w(j) * m + w(i + 1), c = w(j + 1) * m + w(i), d = w(j + 1) * m + w(i + 1), gx = (z[b] - z[a]) * (1 - t) + (z[d] - z[c]) * t, gy = (z[c] - z[a]) * (1 - u) + (z[d] - z[b]) * u, h0 = (z[a] * (1 - u) + z[b] * u) * (1 - t) + (z[c] * (1 - u) + z[d] * u) * t
        dx = dx * 0.12 - gx * 0.88; dy = dy * 0.12 - gy * 0.88; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy
        const X = Math.floor(x), Y = Math.floor(y), U = x - X, T = y - Y, h1 = (z[w(Y) * m + w(X)] * (1 - U) + z[w(Y) * m + w(X + 1)] * U) * (1 - T) + (z[w(Y + 1) * m + w(X)] * (1 - U) + z[w(Y + 1) * m + w(X + 1)] * U) * T, fall = h0 - h1, room = Math.max(fall, 0.012) * v * water * carry; let e
        if (load > room || fall < 0) { e = fall < 0 ? Math.min(load, -fall) : (load - room) * lay; load -= e } else { e = -Math.min((room - load) * dig, fall); load -= e }
        z[a] += e * (1 - u) * (1 - t); z[b] += e * u * (1 - t); z[c] += e * (1 - u) * t; z[d] += e * u * t; ran[a] += water; v = Math.sqrt(Math.max(0, v * v + fall * 3)); water *= 0.965
      }
    }
    for (let i = 0; i < z.length; i++) { z[i] = (z[i] - was[i]) / tall; ran[i] = 1 - Math.exp(-ran[i] * m * m / drops / 26) }
    const up = a => { const o = new Float32Array(this.N); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = (x + 0.5) / q - 0.5, Y = (y + 0.5) / q - 0.5, j = Math.floor(X), k = Math.floor(Y), u = X - j, v = Y - k, p = a[w(k) * m + w(j)], b = a[w(k) * m + w(j + 1)], c = a[w(k + 1) * m + w(j)], d = a[w(k + 1) * m + w(j + 1)]; o[i] = (p + (b - p) * u) * (1 - v) + (c + (d - c) * u) * v } return o }
    const cut = up(z), wet = this.blur(up(ran), 0.004); for (let i = 0; i < this.N; i++) h[i] += cut[i]; return wet
  }
  /** Colour one pixel. */
  ink(i, c, t = 1) { const a = this.rgb, j = i * 3; for (let k = 0; k < 3; k++) a[j + k] += (c[k] - a[j + k]) * t }
  shade(i, s) { const a = this.rgb, j = i * 3; a[j] *= s; a[j + 1] *= s; a[j + 2] *= s }
  /** Light coming out of one pixel. */
  glow(i, c, t) { if (t > 0) { const a = this.lit, j = i * 3; for (let k = 0; k < 3; k++) a[j + k] = Math.max(a[j + k], c[k] * t) } }
}
export { clamp, hash, smooth, wrap }
