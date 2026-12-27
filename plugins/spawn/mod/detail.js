// The library's one small tiling texture of fine surface detail (src/three/detail.js), painted here as two opaque pictures:
// 0: r cloudy, g cells, b veins. 1: r frost specks. Every plant shares it; all other colour is in the vertices.
const N = pointer.touch ? 128 : 256, SPECK = 0.3;
const h = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const wrap = (a, m) => ((a % m) + m) % m;
const value = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), a = h(wrap(i, p), wrap(j, p), s), b = h(wrap(i + 1, p), wrap(j, p), s), c = h(wrap(i, p), wrap(j + 1, p), s), d = h(wrap(i + 1, p), wrap(j + 1, p), s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
const fbm = (x, y, p, s) => { let r = 0, a = 0.5; for (let o = 0; o < 5; o++) { r += a * value(x, y, p, s + o); x *= 2; y *= 2; p *= 2; a *= 0.5; } return r; };
function cell(x, y, p, s) { let a = 9, b = 9, k = 0; const i = Math.floor(x), j = Math.floor(y); for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { const X = i + dx, Y = j + dy, d = Math.hypot(X + h(wrap(X, p), wrap(Y, p), s) - x, Y + h(wrap(X, p), wrap(Y, p), s + 7) - y); if (d < a) { b = a; a = d; k = h(wrap(X, p), wrap(Y, p), s + 13); } else if (d < b) b = d; } return [a, b, k]; }
export const pictures = [new OffscreenCanvas(N, N), new OffscreenCanvas(N, N)];
export function paint() {
  const fine = new Uint8ClampedArray(N * N * 4), specks = new Uint8ClampedArray(N * N * 4), c = (x) => Math.max(0, Math.min(255, x * 255));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4, w = fbm(u * 4, v * 4, 4, 3), [a, b] = cell(u * 14 + w * 0.6, v * 14 + w * 0.6, 14, 11), [p, , k] = cell(u * 34, v * 34, 34, 29);
    fine[i] = c(fbm(u * 5, v * 5, 5, 1)); fine[i + 1] = c(Math.min(1, (b - a) * 1.6)); fine[i + 2] = c(1 - Math.min(1, Math.abs(fbm(u * 6, v * 6, 6, 41) - 0.48) * 9)); fine[i + 3] = 255;
    specks[i] = specks[i + 1] = specks[i + 2] = c((SPECK + (1 - SPECK) * k) * Math.min(1, Math.max(0, 1 - p * 3) * 4)); specks[i + 3] = 255;
  }
  [fine, specks].forEach((data, i) => pictures[i].getContext("2d").putImageData(new ImageData(data, N, N), 0, 0));
}
paint();
