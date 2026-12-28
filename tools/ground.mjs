#!/usr/bin/env node
// Look at grounds without a browser: node tools/ground.mjs --planet "Lava world" --kinds glowclay,emberash --out out/ground.png
// --view: tile (6 x 6 tiles from above, to find seams and repeats), near (half a metre away), stand (3 m, at your feet), walk (eye height, ahead), far (30 m up a hill).
// --light: low (sun near the ground), high, night. Several, with commas, make a row of each. --size 512, --seed 1, --px 360 wide, --raw 1 leaves out the shifting of tiles.
// --accept DIR draws every kind in every light at 0.5 m, 3 m and 30 m with a 6 x 6 tiling: the pictures a kind has to pass before it ships.
// --png DIR writes the texture set of each kind instead.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { bakeGround, GROUNDS, groundOf, groundPNGs, layGround } from '../src/ground/index.js'
import { GRAIN, GRAIN_BUMP, GRAIN_TONE, grainNoise, placeOf, twistOf } from '../src/ground/lay.js'
import { encodePNG, PLANETS, worldOf } from '../src/index.js'
import { hex } from '../src/core/color.js'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, size = +arg('size', 512), px = +arg('px', arg('accept') ? 240 : 360), seed = +arg('seed', 1), out = arg('out', 'out/ground.png'), raw = arg('raw', '0') === '1'
const HOME = { emberveil: 'Lava world', obsidian: 'Lava world', saltpan: 'Copper desert', rimpools: 'Second Earth', agatefloor: 'Copper desert', oilmud: 'Carbon world', crystalscree: 'Blue star meadow', sporecarpet: 'Red dwarf jungle', chitinplate: 'Red dwarf jungle', silkfloor: 'Second Earth', glowclay: 'Lava world', emberash: 'Lava world', basalttiles: 'Low-gravity moss moon', crystalsand: 'Copper desert', saltpolygon: 'Copper desert', bonegravel: 'Copper desert', lumice: 'Ice moon', hoarfrost: 'Ice moon', veinflesh: 'Red dwarf jungle', slimefilm: 'Red dwarf jungle', fungalmat: 'Red dwarf jungle', coralrubble: 'Ocean world', biosilt: 'Ocean world', tar: 'Carbon world', glassshingle: 'Blue star meadow', metalscale: 'Blue star meadow', scalehide: 'Blue star meadow' }
const asked = arg('planet'), kinds = arg('kinds', 'all') === 'all' ? Object.keys(GROUNDS) : arg('kinds').split(',')
const { min, max, sqrt, hypot, floor, round } = Math, norm = v => { const l = hypot(...v); return v.map(x => x / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })

/** Maps as floats with their smaller copies: [r g b h, nx ny rough ao, gr gg gb metal] */
function mips(m) {
  let n = m.size, a = new Float32Array(n * n * 12); for (let i = 0; i < n * n; i++) { const o = i * 12, j = i * 4; for (let k = 0; k < 3; k++) { a[o + k] = lin[m.colour[j + k]]; a[o + 8 + k] = lin[m.glow[j + k]] } a[o + 3] = m.height[i] / 255; a[o + 4] = m.normal[j] / 127.5 - 1; a[o + 5] = m.normal[j + 1] / 127.5 - 1; a[o + 6] = m.roughness[i] / 255; a[o + 7] = m.occlusion[i] / 255; a[o + 11] = m.metal[i] / 255 }
  const list = [[n, a]]; while (n > 1) { const h = n >> 1, b = new Float32Array(h * h * 12); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let k = 0; k < 12; k++) b[(y * h + x) * 12 + k] = (a[(2 * y * n + 2 * x) * 12 + k] + a[(2 * y * n + 2 * x + 1) * 12 + k] + a[((2 * y + 1) * n + 2 * x) * 12 + k] + a[((2 * y + 1) * n + 2 * x + 1) * 12 + k]) / 4; list.push([h, b]); n = h; a = b }
  return list
}
const read = ([n, a], u, v, o, k0 = 0, k1 = 12) => { const x = u * n - 0.5, y = v * n - 0.5, i = floor(x), j = floor(y), s = x - i, t = y - j, X = ((i % n) + n) % n, Y = ((j % n) + n) % n, X1 = (X + 1) % n, Y1 = (Y + 1) % n, p = (Y * n + X) * 12, q = (Y * n + X1) * 12, r = (Y1 * n + X) * 12, w = (Y1 * n + X1) * 12; for (let k = k0; k < k1; k++) o[k] = (a[p + k] * (1 - s) + a[q + k] * s) * (1 - t) + (a[r + k] * (1 - s) + a[w + k] * s) * t }
const G = grainNoise(), feel = (u, v, w) => { const n = G.n, x = u * n - 0.5, y = v * n - 0.5, i = floor(x), j = floor(y), s = x - i, t = y - j, at = (p, q) => { const o = ((((q % n) + n) % n) * n + ((p % n) + n) % n) * 4; return (G.data[o] * w[0] + G.data[o + 1] * w[1] + G.data[o + 2] * w[2] + G.data[o + 3] * w[3]) / 255 }; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t }
const aces = x => max(0, min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)))
const LIGHTS = { low: { sun: norm([-0.86, 0.27, -0.3]), c: [4.6, 3.5, 2.6], sky: 1 }, high: { sun: norm([-0.4, 0.88, -0.25]), c: [3.9, 3.8, 3.6], sky: 1 }, night: { sun: norm([-0.6, 0.45, -0.5]), c: [0.3, 0.42, 0.72], sky: 0.07 } }
// eye height, how far down it looks, how wide, and how steep the ground climbs
const VIEWS = { near: [0.5, -0.95, 0.5, 0], stand: [2.4, -1.0, 0.5, 0], walk: [1.65, -0.34, 0.6, 0], far: [5, -0.12, 0.42, 0.22] }

function draw(m, w, view, light, W, H) {
  const lv = mips(m), rgba = new Uint8Array(W * H * 4), s = new Float32Array(12), s2 = new Float32Array(12), c = [0, 0, 0], sum = [0, 0, 0], AA = +arg('aa', arg('accept') ? 1 : 2), T = m.metres, relief = m.relief, q = new Float32Array(12), L = LIGHTS[light], sun = L.sun, skyC = hex(w.sky).map(x => (0.3 + x * 0.7) * L.sky + (light === 'night' ? 0.004 : 0)), lowC = hex(w.ground).map(x => x * 0.4 * L.sky), touch = GROUNDS[m.recipe.kind].grain ?? [0.5, 0, 0, 0], all = max(0.001, touch.reduce((a, b) => a + b)), lay = layGround({ flat: m }), mean = lv.at(-1)[1], pale = mean[1], expose = min(1.5, max(0.55, 0.45 + 0.1 / (pale + 0.05)))
  // The same shifting of tiles, and the same calm far away, as the material's.
  const where = (x, z) => { if (raw) return [0, 0, 0, 0, 0, 0.5, 0.5]; const [a, b] = lay.clouds(x, z), spot = (a * 0.5 + b) * 9, i = floor(spot); return [i, i + 1, 0, 0, ease(0.05, 0.95, spot - i), a, b] }, put = (x, z, i) => raw ? [x / T, z / T] : placeOf(x / T, z / T, i), high = (x, z, l, o) => { read(lv[l], ...put(x, z, o[0]), q, 3, 4); let h = q[3]; if (o[4] > 0) { read(lv[l], ...put(x, z, o[1]), q, 3, 4); h += (q[3] - h) * o[4] } return h * relief }
  const back = (l, x, z, i, o) => { read(l, ...put(x, z, i), o); if (raw) return; const a = twistOf(i), c = Math.cos(a), s = Math.sin(a), nx = o[4]; o[4] = nx * c - o[5] * s; o[5] = nx * s + o[5] * c }
  const lit = (s, eye, shadow, fine, sun) => {
    let nx = s[4] * 1.4, nz = -s[5] * 1.4; if (fine) { nx -= fine[0]; nz -= fine[1] } const N = norm([nx, sqrt(max(0.05, 1 - min(0.95, nx * nx + nz * nz))), nz]), Hv = norm([sun[0] + eye[0], sun[1] + eye[1], sun[2] + eye[2]]), nl = max(0, dot(N, sun)), nv = max(0.05, dot(N, eye)), nh = max(0, dot(N, Hv)), vh = max(0, dot(eye, Hv)), a = max(0.002, s[6] ** 2), D = a * a / (Math.PI * (nh * nh * (a * a - 1) + 1) ** 2), k = (s[6] + 1) ** 2 / 8, V = 1 / ((nv * (1 - k) + k) * (max(nl, 0.001) * (1 - k) + k) * 4), up = N[1] * 0.5 + 0.5, R = 2 * dot(N, eye) * N[1] - eye[1]
    for (let j = 0; j < 3; j++) { const f0 = 0.04 * (1 - s[11]) + s[j] * s[11], F = f0 + (1 - f0) * (1 - vh) ** 5, Fe = f0 + (max(1 - s[6], f0) - f0) * (1 - nv) ** 5, amb = (skyC[j] * up + lowC[j] * (1 - up)) * s[7], env = (R > 0 ? skyC[j] * (0.35 + 0.65 * sqrt(R)) * (1.25 - 0.4 * R) : lowC[j]) * s[7]; c[j] = s[j] * (1 - s[11]) * (nl * L.c[j] * shadow / Math.PI * 1.25 + amb * 0.75) + D * V * F * nl * L.c[j] * shadow + env * Fe * (1 - s[6] * 0.7) + s[8 + j] * 1.6 }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    sum.fill(0)
    for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) {
      const fx = (x + (i + 0.5) / AA) / W, fy = (y + (j + 0.5) / AA) / H
      if (view === 'tile') { const l = max(0, min(lv.length - 1, round(Math.log2(6 * m.size / (W * AA))))); read(lv[l], fx * 6, fy * 6 * H / W, s); lit(s, [0, 1, 0], 1, null, sun) } else {
        const [eyeH, pitch, fov, climb] = VIEWS[view], dx = (fx - 0.5) * 2 * fov * W / H, dy = (0.5 - fy) * 2 * fov, cp = Math.cos(pitch), sp = Math.sin(pitch), d0 = norm([dx, sp + dy * cp, -cp + dy * sp]), ca = Math.cos(climb), sa = Math.sin(climb), d = [d0[0], d0[1] * ca + d0[2] * sa, d0[2] * ca - d0[1] * sa], sn = climb ? norm([sun[0], sun[1] * ca + sun[2] * sa, sun[2] * ca - sun[1] * sa]) : sun
        if (d[1] > -0.012) { for (let k = 0; k < 3; k++) sum[k] += skyC[k]; continue }
        // March down through the height of the ground, so what stands up hides what lies behind it.
        const t0 = max(0, (eyeH - relief) / -d[1]), t1 = eyeH / -d[1], l = max(0, min(lv.length - 1, Math.log2(max(1e-6, t1 * 2 * fov / (H * AA) / sqrt(-d[1]) / (T / m.size))))), lo = round(l), steps = 56, off = where(d[0] * t1, d[2] * t1); let a = t0, b = t0
        if (t0 < 22) { for (let k = 1; k <= steps; k++) { b = t0 + (t1 - t0) * k / steps; if (eyeH + d[1] * b < high(d[0] * b, d[2] * b, lo, off)) break; a = b } for (let k = 0; k < 5; k++) { const e = (a + b) / 2; if (eyeH + d[1] * e < high(d[0] * e, d[2] * e, lo, off)) b = e; else a = e } } else b = (t0 + t1) / 2
        const X = d[0] * b, Z = d[2] * b, Y = eyeH + d[1] * b, far = ease(11, 58, b), keep = 1 - far * 0.86; back(lv[lo], X, Z, off[0], s); if (off[4] > 0) { back(lv[lo], X, Z, off[1], s2); const wa = 1 - off[4] + s[3] * 0.6, wb = off[4] + s2[3] * 0.6, top = max(wa, wb) - 0.13, ka = max(0, wa - top), kb = max(0, wb - top), k = kb / (ka + kb) * ease(0.01, 0.08, off[4]); for (let n = 0; n < 12; n++) s[n] += (s2[n] - s[n]) * k }
        let sh = 1; if (t0 < 22) for (let k = 1; k < 24; k++) { const g = k / 24 * (relief - Y) / max(0.15, sn[1]), o = high(X + sn[0] * g, Z + sn[2] * g, lo, off) - (Y + sn[1] * g); if (o > 0) sh = min(sh, max(0, 1 - o / (relief * 0.06))) }
        let fine = null; const px1 = b * 2 * fov / (H * AA), close = ease(9, 2.5, b) * ease(0.07, 0.3, s[6]); if (close > 0.01) { fine = [0, 0]; let tone = 0; for (let [z, turn, much] of [[GRAIN * 3.7, 0.6, 0.5], [GRAIN, 0, 1]]) { much *= ease(0.012, 0.003, px1 / z * GRAIN); const co = Math.cos(turn), si = Math.sin(turn), u = (X * co - Z * si) / z, v = (X * si + Z * co) / z, e = 2 / 512, g = feel(u, v, touch), du = feel(u + e, v, touch) - g, dv = feel(u, v + e, touch) - g; fine[0] += (du * co + dv * si) * much; fine[1] += (dv * co - du * si) * much; tone += (g / all - 0.5) * much; if (!turn) s[6] += (0.12 - s[6]) * ease(0.8, 0.95, feel(u, v, [1, 0, 0, 0])) * touch[0] * close * 0.75 } fine = fine.map(f => f * GRAIN_BUMP * close); const k = min(1.8, max(0.35, 1 + tone * min(1, all) * close * GRAIN_TONE)); for (let n = 0; n < 3; n++) s[n] *= k }
        for (let n = 0; n < 12; n++) if (n < 3 || n > 7) s[n] = mean[n] + (s[n] - mean[n]) * keep; s[4] *= 1 - far * 0.8; s[5] *= 1 - far * 0.8; if (!raw) { const k = min(1.45, max(0.62, 1 + ((off[5] - 0.5) * 1.5 + (off[6] - 0.5) * 1.1) * 0.62)); for (let n = 0; n < 3; n++) s[n] *= k }
        lit(s, d.map(v => -v), sh, fine, sn); const fog = 1 - Math.exp(-((b / 90) ** 2)); for (let k = 0; k < 3; k++) c[k] += (skyC[k] - c[k]) * fog
      }
      for (let k = 0; k < 3; k++) sum[k] += c[k]
    }
    const o = (y * W + x) * 4; for (let k = 0; k < 3; k++) { const v = aces(sum[k] / AA / AA * expose); rgba[o + k] = round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)) } rgba[o + 3] = 255
  }
  return rgba
}
const planetFor = kind => asked ?? HOME[kind] ?? 'Second Earth', bakeKind = kind => { const w = worldOf(PLANETS[planetFor(kind)]); return [bakeGround(groundOf(w, { seed, kind }), { size }), w] }
/** rows of [kind, view, light] cells into one picture. */
async function sheet(rows, file) {
  const cols = max(...rows.map(r => r.length)), H = round(px * 0.68), W = px * cols, all = new Uint8Array(W * H * rows.length * 4).fill(16); for (let i = 3; i < all.length; i += 4) all[i] = 255; let last = null
  rows.forEach((row, y) => row.forEach(([kind, view, light], x) => { if (last?.kind !== kind) { const t = process.cpuUsage().user; last = { kind, m: bakeKind(kind) }; console.log(`${kind} on ${planetFor(kind)}: baked in ${round((process.cpuUsage().user - t) / 1000)} ms of processor time`) } const p = draw(...last.m, view, light, px - 4, H - 4); for (let q = 0; q < H - 4; q++) all.set(p.subarray(q * (px - 4) * 4, (q + 1) * (px - 4) * 4), ((y * H + q) * W + x * px) * 4) }))
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, await encodePNG(all, W, H * rows.length)); console.log(file)
}
if (arg('png')) for (const kind of kinds) { const d = join(arg('png'), kind); mkdirSync(d, { recursive: true }); for (const f of await groundPNGs(bakeKind(kind)[0])) writeFileSync(join(d, f.name), f.data) }
else if (arg('accept')) for (const kind of kinds) await sheet(['low', 'high', 'night'].map(l => [...['near', 'stand', 'far'].map(v => [kind, v, l]), [kind, 'tile', l]]), join(arg('accept'), `${kind}.png`))
else { const views = arg('view', 'tile,stand,walk').split(','), lights = arg('light', 'low').split(','), per = +arg('cols', 1), cells = kinds.map(k => lights.flatMap(l => views.map(v => [k, v, l]))), rows = []; for (let i = 0; i < cells.length; i += per) rows.push(cells.slice(i, i + per).flat()); await sheet(rows, out) }
