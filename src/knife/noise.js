// One block of noise that everything close up is painted with, by the slow knife (WebGPU) and by Pith & Fury (WebGL2) alike. Plain bytes, no three.js.
let made = null
/** { size, data }: size cubed times four bytes, seamless. r: broad, g: broad with detail, b: how far to the nearest of forty dots, a: a number of its own for each point. */
export function noiseBytes() {
  if (made) return made; const N = 48, d = new Uint8Array(N ** 3 * 4); let s = 7; const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296)
  const lattice = n => { const L = Float32Array.from({ length: n ** 3 }, rnd), f = t => t * t * (3 - 2 * t); return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = f(x - X), b = f(y - Y), c = f(z - Z), at = (i, j, k) => L[((k % n + n) % n * n + (j % n + n) % n) * n + (i % n + n) % n]; let o = 0; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) o += at(X + i, Y + j, Z + k) * (i ? a : 1 - a) * (j ? b : 1 - b) * (k ? c : 1 - c); return o } }
  const A = lattice(4), B = lattice(8), C = lattice(16), dots = Array.from({ length: 40 }, () => [rnd(), rnd(), rnd()])
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, w = z / N, i = ((z * N + y) * N + x) * 4, a = A(u * 4, v * 4, w * 4), b = B(u * 8, v * 8, w * 8), c = C(u * 16, v * 16, w * 16); let m = 9; for (const p of dots) { const q = [u - p[0], v - p[1], w - p[2]].map(t => { t = Math.abs(t); return Math.min(t, 1 - t) }); m = Math.min(m, Math.hypot(...q)) } d[i] = a * 255; d[i + 1] = (a * 0.55 + b * 0.3 + c * 0.15) * 255; d[i + 2] = Math.min(255, m * 900); d[i + 3] = rnd() * 255 }
  return made = { size: N, data: d }
}
