#!/usr/bin/env node
// Look at grounds without a browser: node tools/ground.mjs --planet "Lava world" --kinds glowclay,emberash --view all --out out/ground.png
// --view tile (3 x 3 tiles from above, to find seams), walk (eye height, ahead), down (eye height, at your feet), close (a hand's breadth away) or all. --look night. --size 512, --seed 1, --px 360.
// --png DIR writes the texture set of each kind instead.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { bakeGround, GROUNDS, groundOf, groundPNGs } from '../src/ground/index.js'
import { encodePNG, PLANETS, worldOf } from '../src/index.js'
import { hex } from '../src/core/color.js'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, size = +arg('size', 512), px = +arg('px', 360), seed = +arg('seed', 1), night = arg('look', 'day') === 'night', out = arg('out', 'out/ground.png')
const planet = arg('planet', 'Second Earth'), w = worldOf(PLANETS[planet]), kinds = arg('kinds', 'all') === 'all' ? Object.keys(GROUNDS) : arg('kinds').split(','), views = arg('view', 'all') === 'all' ? ['tile', 'down', 'walk'] : arg('view').split(',')
const { min, max, sqrt, hypot, floor } = Math, norm = v => { const l = hypot(...v); return v.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })

/** Maps as floats with their smaller copies: [r g b h, nx ny rough ao, gr gg gb metal] */
function mips(m) {
  let n = m.size, a = new Float32Array(n * n * 12); for (let i = 0; i < n * n; i++) { const o = i * 12, j = i * 4; for (let k = 0; k < 3; k++) { a[o + k] = lin[m.colour[j + k]]; a[o + 8 + k] = lin[m.glow[j + k]] } a[o + 3] = m.height[i] / 255; a[o + 4] = m.normal[j] / 127.5 - 1; a[o + 5] = m.normal[j + 1] / 127.5 - 1; a[o + 6] = m.roughness[i] / 255; a[o + 7] = m.occlusion[i] / 255; a[o + 11] = m.metal[i] / 255 }
  const list = [[n, a]]; while (n > 4) { const h = n >> 1, b = new Float32Array(h * h * 12); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let k = 0; k < 12; k++) b[(y * h + x) * 12 + k] = (a[(2 * y * n + 2 * x) * 12 + k] + a[(2 * y * n + 2 * x + 1) * 12 + k] + a[((2 * y + 1) * n + 2 * x) * 12 + k] + a[((2 * y + 1) * n + 2 * x + 1) * 12 + k]) / 4; list.push([h, b]); n = h; a = b }
  return list
}
const read = ([n, a], u, v, o, k0 = 0, k1 = 12) => { const x = u * n - 0.5, y = v * n - 0.5, i = floor(x), j = floor(y), s = x - i, t = y - j, X = ((i % n) + n) % n, Y = ((j % n) + n) % n, X1 = (X + 1) % n, Y1 = (Y + 1) % n, p = (Y * n + X) * 12, q = (Y * n + X1) * 12, r = (Y1 * n + X) * 12, w = (Y1 * n + X1) * 12; for (let k = k0; k < k1; k++) o[k] = (a[p + k] * (1 - s) + a[q + k] * s) * (1 - t) + (a[r + k] * (1 - s) + a[w + k] * s) * t }
const sun = norm(night ? [-0.6, 0.4, -0.5] : [-0.8, 0.36, -0.28]), sunC = night ? [0.1, 0.14, 0.24] : [4.2, 3.6, 2.9], skyC = hex(w.sky).map(x => night ? x * 0.03 + 0.004 : 0.35 + x * 0.65), lowC = hex(w.ground).map(x => x * (night ? 0.03 : 0.5)), aces = x => { x *= 0.75; return max(0, min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))) }
function lit(s, eye, shadow, o) {
  const nx = s[4], nz = -s[5], N = norm([nx, sqrt(max(0.02, 1 - nx * nx - nz * nz)), nz]), H = norm([sun[0] + eye[0], sun[1] + eye[1], sun[2] + eye[2]]), nl = max(0, dot(N, sun)), nv = max(0.05, dot(N, eye)), nh = max(0, dot(N, H)), vh = max(0, dot(eye, H)), a = max(0.002, s[6] ** 2), D = a * a / (Math.PI * (nh * nh * (a * a - 1) + 1) ** 2), k = (s[6] + 1) ** 2 / 8, G = 1 / ((nv * (1 - k) + k) * (max(nl, 0.001) * (1 - k) + k) * 4), up = N[1] * 0.5 + 0.5, R = 2 * dot(N, eye) * N[1] - eye[1]
  for (let c = 0; c < 3; c++) { const f0 = 0.04 * (1 - s[11]) + s[c] * s[11], F = f0 + (1 - f0) * (1 - vh) ** 5, Fe = f0 + (max(1 - s[6], f0) - f0) * (1 - nv) ** 5, amb = (skyC[c] * up + lowC[c] * (1 - up)) * s[7], env = (R > 0 ? skyC[c] * (0.35 + 0.65 * Math.sqrt(R)) * (1.25 - 0.4 * R) : lowC[c]) * s[7]; o[c] = s[c] * (1 - s[11]) * (nl * sunC[c] * shadow / Math.PI * 1.25 + amb * 0.75) + D * G * F * nl * sunC[c] * shadow + env * Fe * (1 - s[6] * 0.7) + s[8 + c] * (night ? 2.2 : 1.4) }
}
function draw(m, view, W, H) {
  const lv = mips(m), rgba = new Uint8Array(W * H * 4), s = new Float32Array(12), c = [0, 0, 0], sum = [0, 0, 0], AA = 2, T = m.metres, relief = m.relief, h1 = lv[0], q = new Float32Array(12), at = (u, v, l) => { read(lv[l], u, v, q, 3, 4); return q[3] * relief }
  const eyeH = view === 'walk' ? 1.65 : view === 'down' ? 2.3 : 0.62, pitch = view === 'walk' ? -0.34 : view === 'down' ? -1.12 : -0.6, fov = view === 'down' ? 0.52 : 0.6
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    sum.fill(0)
    for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) {
      const fx = (x + (i + 0.5) / AA) / W, fy = (y + (j + 0.5) / AA) / H
      if (view === 'tile') { const l = max(0, min(lv.length - 1, Math.round(Math.log2(3 * m.size / (W * AA))))); read(lv[l], fx * 3, fy * 3 * H / W, s); lit(s, [0, 1, 0], 1, c) } else {
        const dx = (fx - 0.5) * 2 * fov * W / H, dy = (0.5 - fy) * 2 * fov, cp = Math.cos(pitch), sp = Math.sin(pitch), d = norm([dx, sp + dy * cp, -cp + dy * sp]); if (d[1] > -0.02) { for (let k = 0; k < 3; k++) sum[k] += skyC[k]; continue }
        // March down through the height of the ground, so what stands up hides what lies behind it.
        const t0 = (eyeH - relief) / -d[1], t1 = eyeH / -d[1], l = max(0, min(lv.length - 1, Math.log2(max(1, t0 * 2 * fov / (H * AA) / sqrt(-d[1]) / (T / m.size))))), L = Math.round(l), steps = 64; let a = t0, b = t0
        if (t0 < 22) { for (let k = 1; k <= steps; k++) { b = t0 + (t1 - t0) * k / steps; if (eyeH + d[1] * b < at(d[0] * b / T, d[2] * b / T, L)) break; a = b } for (let k = 0; k < 5; k++) { const e = (a + b) / 2; if (eyeH + d[1] * e < at(d[0] * e / T, d[2] * e / T, L)) b = e; else a = e } } else b = (t0 + t1) / 2
        const X = d[0] * b, Z = d[2] * b, Y = eyeH + d[1] * b; read(lv[L], X / T, Z / T, s); let sh = 1; if (t0 < 22) for (let k = 1; k < 26; k++) { const g = k / 26 * (relief - Y) / sun[1]; const o = at((X + sun[0] * g) / T, (Z + sun[2] * g) / T, L) - (Y + sun[1] * g); if (o > 0) sh = min(sh, max(0, 1 - o / (relief * 0.06))) }
        lit(s, d.map(v => -v), sh, c); const fog = 1 - Math.exp(-((b / 45) ** 2)); for (let k = 0; k < 3; k++) c[k] += (skyC[k] - c[k]) * fog
      }
      for (let k = 0; k < 3; k++) sum[k] += c[k]
    }
    const o = (y * W + x) * 4; for (let k = 0; k < 3; k++) { const v = aces(sum[k] / AA / AA); rgba[o + k] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)) } rgba[o + 3] = 255
  }
  return rgba
}
if (arg('png')) { for (const kind of kinds) { const m = bakeGround(groundOf(w, { seed, kind }), { size }), d = join(arg('png'), kind); mkdirSync(d, { recursive: true }); for (const f of await groundPNGs(m)) writeFileSync(join(d, f.name), f.data) } process.exit() }
const cols = +arg('cols', max(1, Math.round(sqrt(kinds.length * 1.4 / views.length)))), rows = Math.ceil(kinds.length / cols), H = Math.round(px * 0.72), W = px * views.length * cols, all = new Uint8Array(W * H * rows * 4)
kinds.forEach((kind, i) => {
  const t = performance.now(), m = bakeGround(groundOf(w, { seed, kind }), { size }), ms = performance.now() - t, X = (i % cols) * px * views.length, Y = floor(i / cols) * H
  views.forEach((v, k) => { const p = draw(m, v, px - 4, H - 4); for (let y = 0; y < H - 4; y++) all.set(p.subarray(y * (px - 4) * 4, (y + 1) * (px - 4) * 4), ((Y + y) * W + X + k * px) * 4) })
  console.log(`${kind}: row ${floor(i / cols) + 1}, column ${(i % cols) + 1}, baked in ${ms.toFixed(0)} ms`)
})
for (let i = 3; i < all.length; i += 4) all[i] = 255
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, await encodePNG(all, W, H * rows)); console.log(`${planet}, ${night ? 'night' : 'day'}: ${out}`)
