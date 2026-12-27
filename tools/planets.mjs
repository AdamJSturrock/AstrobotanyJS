#!/usr/bin/env node
// A picture of every planet: one group of plants from one of its biomes, on its own ground, under its own sky. No browser.
//   node tools/planets.mjs --out out/planets.png            the new planets, one tile each
//   --only "Tar moon,Living planet" | --all 1 (the first eleven too)   --biome 0 (which of its places)   --seed 1   --tile 480x400   --columns 6
//   --ss 2 (smoothness)   --detail 0.5   --each out/dir (one file per planet)   --most 5 (plants)
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { biomesOf, grow, PLANETS, sceneOf, speciesIn, worldOf } from '../src/index.js'
import { hex } from '../src/core/color.js'
import { Rng } from '../src/core/rng.js'
import { planetLook, png, render, sheet } from './raster.mjs'
const { sin, cos, max, min, abs, hypot, floor, PI, exp } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t) }, mixv = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s) }, vn = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v }
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 7.1; a *= 0.5 } return s }

/** Several grown plants as one mesh. items: [{ d, x, y, z, yaw, scale }]. Solid first, then thin, then glass, as grow() orders them. */
export function gather(items) {
  const n = items.reduce((s, i) => s + i.d.count, 0), out = { count: n, position: new Float32Array(n * 3), normal: new Float32Array(n * 3), ink: new Uint8Array(n * 4), glow: new Uint8Array(n * 4), skin: new Uint8Array(n * 4), bind: new Uint16Array(n * 4), lenses: [] }, parts = [[], [], []]; let at = 0
  for (const { d, x, y = 0, z, yaw = 0, scale = 1 } of items) {
    const c = cos(yaw), s = sin(yaw), put = (A, B, i, k, o) => { const X = A[i * 3] * k, Z = A[i * 3 + 2] * k, j = (at + i) * 3; B[j] = X * c + Z * s + o[0]; B[j + 1] = A[i * 3 + 1] * k + o[1]; B[j + 2] = Z * c - X * s + o[2] }
    for (let i = 0; i < d.count; i++) { put(d.position, out.position, i, scale, [x, y, z]); put(d.normal, out.normal, i, 1, [0, 0, 0]) }
    out.ink.set(d.ink, at * 4); out.glow.set(d.glow, at * 4); out.skin.set(d.skin, at * 4); if (d.bind) out.bind.set(d.bind, at * 4)
    for (const l of d.lenses ?? []) { const turn = p => [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; out.lenses.push({ ...l, p: turn(l.p).map((v, i) => v * scale + [x, y, z][i]), r: l.r * scale, axis: turn(l.axis ?? [0, 1, 0]), pivot: undefined, ride: undefined }) }
    const a = d.solidCount, b = a + (d.thinCount ?? d.index.length - a); for (const [k, u, v] of [[0, 0, a], [1, a, b], [2, b, d.index.length]]) for (let i = u; i < v; i++) parts[k].push(d.index[i] + at)
    at += d.count
  }
  out.index = Uint32Array.from([...parts[0], ...parts[1], ...parts[2]].length ? parts.flat() : []); out.solidCount = parts[0].length; out.thinCount = parts[1].length; out.glassCount = parts[2].length; out.genome = items[0].d.genome; return out
}

/** Rolling ground with stones of its own, and hills behind it, in the planet's colours. */
function landOf(w, scene, r) {
  const N = 150, wet = scene.liquid && !scene.drowned, rock = hex(scene.colours.rock), soil = hex(scene.colours.soil), sand = hex(scene.colours.sand), s0 = r.range(0, 90), form = scene.land, shape = (x, z) => {
    const d = hypot(x, z), near = 0.16 * (fbm(x * 0.9 + s0, z * 0.9, 4) - 0.47) + 0.035 * fbm(x * 5 + s0, z * 5, 3), far = sm(5, 17, -z + abs(x) * 0.12), a = fbm(x * 0.13 + s0, z * 0.13, 5)
    const big = form === 'mesas' ? sm(0.46, 0.52, a) * 4 + sm(0.6, 0.63, a) * 2.5 : form === 'pillars' || form === 'karst' ? sm(0.5, 0.62, fbm(x * 0.32 + s0, z * 0.2, 3)) * 6.5 : form === 'dunes' ? (1 - abs(2 * fbm(x * 0.1 + s0, z * 0.22, 2) - 0.75) * 1.3) * 2.6 : form === 'craters' ? abs(a - 0.5) * 16 : form === 'ridges' ? (1 - abs(2 * a - 0.95) * 2.4) * 5.5 : form === 'skyisles' || form === 'isles' || form === 'floes' ? sm(0.55, 0.66, a) * 3 - 0.5 : a * 5 - 1.2
    return near * (1 + far * 3) + far * big
  }
  const position = new Float32Array(N * N * 3), normal = new Float32Array(N * N * 3), ink = new Uint8Array(N * N * 4), skin = new Uint8Array(N * N * 4), index = [], sq = c => c.map(x => Math.sqrt(cl(x)) * 255)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / (N - 1) * 2 - 1, v = j / (N - 1), x = u * (6 + 24 * (1 - v) ** 1.4), z = 5 - 40 * (1 - v) ** 1.9, k = j * N + i, y = shape(x, z), e = 0.05, nx = shape(x - e, z) - shape(x + e, z), nz = shape(x, z - e) - shape(x, z + e), l = hypot(nx, 2 * e, nz), steep = 1 - 2 * e / l
    const grain = fbm(x * 7, z * 7, 3), c = mixv(mixv(soil, sand, cl(y * 2.4 + 0.45 + (grain - 0.45) * 1.6)), rock, cl(steep * 3 + sm(0.55, 0.75, fbm(x * 1.7 + 9, z * 1.7, 3)))).map(q => q * (0.72 + grain * 0.6))
    position.set([x, y, z], k * 3); normal.set([nx / l, 2 * e / l, nz / l], k * 3); ink.set([...sq(c), 225], k * 4); skin.set([0, w.finish.gloss * 120, 0, 0], k * 4)
    if (i && j) index.push(k - N - 1, k - 1, k - N, k - N, k - 1, k)
  }
  return { shape, d: { count: N * N, position, normal, ink, skin, glow: new Uint8Array(N * N * 4), index: Uint32Array.from(index), solidCount: index.length, thinCount: 0, genome: {} } }
}

/** The sky as seen along a ray, and the haze in front of what is far. */
function airOf(w, scene, biome, yaw, sunDir) {
  const lin = c => hex(c), zen = lin(scene.sky.zenith), hor = lin(biome.sky.tint), dark = 1 - biome.sky.dark * 0.72, special = scene.sky.special, starC = lin(scene.star?.color ?? '#7fa4ff'), haze = biome.sky.haze, rock = lin(scene.colours.rock)
  const ax = [-sin(yaw), 0, -cos(yaw)], rt = [cos(yaw), 0, -sin(yaw)]
  const sky = ray => {
    const u = (ray[0] * rt[0] + ray[2] * rt[2]) / max(0.05, ray[0] * ax[0] + ray[2] * ax[2]) * 1.75, v = ray[1] * 1.85, t = sm(-0.02, 0.36, v); let c = mixv(hor, zen, t).map(x => x * dark * 0.8)
    const disc = (du, dv, rad) => hypot(u - du, v - dv) - rad, add = (q, k) => { c = c.map((x, i) => x + q[i] * k) }
    if (scene.sky.stars > 0.05) { const a = u * 75 + v * 21, b = v * 75 - u * 21, i = floor(a), j = floor(b), s = h2(i, j), f = hypot(a - i - 0.2 - 0.6 * h2(i + 9, j), b - j - 0.2 - 0.6 * h2(i, j + 9)); if (s > 0.8) add([0.9, 0.95, 1], sm(0.13 + (s - 0.8) * 0.4, 0, f) * scene.sky.stars * ((s - 0.8) * 5) ** 3 * 1.6) }
    if (special === 'inside') { const m = fbm(u * 5 + 3, v * 9 + 1, 5), k = sm(0.1, 0.3, v); c = mixv(c, mixv(lin(w.palettes[0].top), lin('#e8d9a0'), sm(0.42, 0.6, m)).map(x => x * 0.75), k * 0.55 * sm(0.36, 0.46, m)) }
    else if (special === 'roof') { const m = fbm(u * 6, v * 10 + 4, 4), e = v + abs(((u * 9 + m * 2) % 1 + 1) % 1 - 0.5) * 0.16 + m * 0.1; if (e > 0.27) { const f = ((u * 9 + m * 2) % 1 + 1) % 1; c = mixv(lin('#2a1248'), lin('#c79bff'), f * 0.55 * sm(0.5, 0.27, v)).map(x => x * 0.8) } }
    else if (special === 'eyewall') { const m = fbm(u * 3 + v * 6, v * 5, 5), k = sm(0.24, 0.05, v + (m - 0.45) * 0.24); c = mixv(c, mixv(lin('#1c2629'), lin('#9fb2ac'), sm(0.35, 0.65, m)), k * 0.9) }
    else if (special === 'reefs' || special === 'shards') { for (let i = 0; i < 7; i++) { const x = (h2(i, 3) - 0.5) * 1.5, y = 0.12 + h2(i, 8) * 0.24, r = 0.03 + h2(i, 5) * 0.07, q = hypot((u - x) / 1.5, (v - y) * (v < y ? 0.9 : 2.4)) + (fbm(u * 14 + i, v * 14, 3) - 0.45) * r * 1.3; if (q < r) { const lit = sm(y - r, y + r * 0.4, v); c = mixv(special === 'reefs' ? mixv(lin('#7a3a5a'), lin(['#ff8a5a', '#ffd27a', '#5fd6c8'][i % 3]), lit) : mixv(lin('#ff5a24').map(x => x * 1.4), lin('#4a4f63'), sm(0.05, 0.5, lit)), hor, 0.35) } } }
    if (special === 'giant') { const q = disc(-0.1, -0.42, 0.72); if (q < 0) { const b = sin((v - u * 0.13) * 90 + fbm(u * 6, v * 24, 4) * 7); c = mixv(mixv(lin('#b0733a'), lin('#f3d9a6'), b * 0.5 + 0.5), lin('#5a2c18'), sm(-0.1, 0, q) * 0.6) } const g = abs(v - 0.3 - u * 0.32); if (g < 0.06) add(lin('#d8c49a'), sm(0.06, 0, g) * 0.35 * fbm(g * 200, 1, 2)) }
    const sx = -0.34, sy = special === 'inside' ? 0.3 : w.planet.starTemperature < 3200 && scene.star?.color ? 0.1 : 0.27, size = 0.012 + min(6, scene.star?.size ?? 1) * 0.017
    if (special === 'blackhole') { const du = u + 0.27, dv = v - 0.24, tilt = dv - du * 0.18, d = hypot(du, dv), k = 0.085; const discL = exp(-((abs(tilt) / 0.012) ** 1.3)) * sm(0.34, 0.09, d), halo = exp(-(((d - k * 1.12) / 0.013) ** 2)); if (d < k) c = [0, 0, 0]; add(starC, halo * 2.4 + (d > k || tilt < 0.0 ? discL * 2.6 : 0) + exp(-d * 9) * 0.35) }
    else if (special === 'pulsar') { const du = u + 0.3, dv = v - 0.27, d = hypot(du, dv), a = du * 0.86 + dv * 0.5, b = abs(-du * 0.5 + dv * 0.86); add(starC, exp(-((d / 0.008) ** 2)) * 6 + exp(-d * 22) * 0.6 + exp(-b / (0.004 + abs(a) * 0.09)) * 0.7 * exp(-abs(a) * 1.4)) }
    else if (special !== 'roof' && special !== 'giant' && scene.star?.color && !scene.drowned) { const q = disc(sx, sy, size); add(starC, (q < 0 ? 2.6 : 0) * (1 - haze * 0.75) + exp(-max(0, q) * 9) * 0.32); const s2 = scene.star.second; if (s2) { const p = disc(0.36, 0.13, 0.05); add(lin(s2.color), (p < 0 ? 1.5 : 0) + exp(-max(0, p) * 10) * 0.3) } }
    if (special === 'ring') { const d = hypot(u * 0.62 + 0.12, v + 0.62), k = (d - 0.74) / 0.16; if (k > 0 && k < 1) add(lin('#fff0d2'), 0.42 * (0.4 + 0.6 * vn(k * 26, 0)) * sm(0, 0.06, k) * sm(1, 0.9, k) * (k > 0.55 && k < 0.6 ? 0.1 : 1)) }
    if (special === 'tail') { const b = v - 0.13 - u * 0.24, k = exp(-((abs(b) / (0.05 + (u + 0.6) * 0.09)) ** 1.6)); add(lin('#7fd0ff'), k * 0.4 * (0.55 + 0.6 * fbm(u * 3, b * 30, 4)) * sm(-0.6, 0.2, u)) }
    if (scene.drowned) add(lin('#1f6f8f'), sm(0.2, 0.6, v) * 0.1 + max(0, vn(u * 16, 2) - 0.6) * 0.06)
    if (scene.weather.includes('mist') && !special) add(mixv(starC, hor, 0.6), max(0, fbm(u * 2.2 + 5, v * 9, 5) - 0.48) * 0.7 * dark * sm(0.02, 0.12, v))
    return c
  }
  return (col, p, ray, z) => { if (!p) return sky(ray); const far = max(0, z - 13.5), k = 1 - exp(-far * (0.022 + haze * 0.075) ); return k > 0.003 ? mixv(col, sky([ray[0], max(0.015, ray[1] * 0.3), ray[2]]), min(0.97, k)) : col }
}

const SPOTS = { tall: [[-0.95, -1.5, 3.5], [1.5, -2.5, 3]], landmark: [[-0.95, -1.5, 3.5]], middle: [[1.12, -0.3, 1.95], [-1.95, 0.1, 1.6], [0.2, -1.6, 1.9]], low: [[0.12, 0.75, 1.05], [-1.0, 1.0, 0.8], [1.75, 0.9, 0.8], [-0.35, -0.3, 1]], ground: [[0.75, 1.5, 0.3], [-0.5, 1.6, 0.27], [-1.7, 1.5, 0.3], [1.5, 1.75, 0.28], [0.1, 1.9, 0.22]], stone: [[2.15, -0.7, 1.1]] }
export function portrait(name, { biome = 0, seed = 1, size = [480, 400], ss = 1, detail = 0.4, most = 99 } = {}) {
  const w = worldOf(PLANETS[name]), scene = sceneOf(name), b = biomesOf(name)[biome], r = new Rng(`portrait:${name}:${biome}:${seed}`), yaw = 0, land = landOf(w, scene, r), items = [{ d: land.d, x: 0, z: 0 }], seen = {}
  for (const [layer, spots] of Object.entries(SPOTS)) { if (layer === 'landmark') continue; const l = b.layers.find(q => q.name === layer), ids = Object.keys(l?.families ?? b.stones)
    spots.forEach(([x, z, tall], i) => { if (!ids.length || items.length > most) return; const family = ids[i % ids.length], g = speciesIn(name, b, seed * 100 + i, { layer, family }), d = seen[family + i] ??= grow(g, { detail: layer === 'ground' ? detail * 0.6 : detail }), wide = max(d.max[0] - d.min[0], d.max[2] - d.min[2]), k = min(tall / max(0.05, d.max[1]), tall * 1.15 / wide), X = x + r.range(-0.1, 0.1), Z = z + r.range(-0.1, 0.1); items.push({ d, x: X, y: land.shape(X, Z) - 0.02 - (w.surface === 'gas' ? 0 : 0), z: Z, yaw: r.range(0, 6.28), scale: k }) }) }
  const m = gather(items); m.min = [-2.35, 0, -1.9]; m.max = [2.35, 3.3, 1.9]
  const look = planetLook(w), dusk = 1 - b.sky.dark * 0.45; look.dir = [-0.62, 0.8, 0.5]; look.sun = look.sun.map(x => x * dusk); look.sky = mixv(hex(scene.sky.zenith), hex(b.sky.tint), 0.5).map((x, i) => (x * 0.62 + 0.05) * (0.3 + 0.7 * min(1, (w.light?.power ?? 1) + 0.05)) * dusk + 0.015); look.air = airOf(w, scene, b, yaw)
  return render(m, { size, look, yaw, pitch: 0.075, ss, zoom: 1.12, target: [0.5, 0.47, 0.5] })
}

if (process.argv[1]?.endsWith('planets.mjs')) {
  const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
  const names = a.only ? a.only.split(',') : Object.keys(PLANETS).slice(a.all ? 0 : 11), size = (a.tile ?? '480x400').split('x').map(Number)
  const pics = names.map(n => { const t = performance.now(), p = portrait(n, { biome: +(a.biome ?? 0), seed: +(a.seed ?? 1), size, ss: +(a.ss ?? 1), detail: +(a.detail ?? 0.4), most: +(a.most ?? 99) }); if (a.each) { mkdirSync(a.each, { recursive: true }); png(join(a.each, n.replace(/ /g, '-').toLowerCase() + '.png'), p) } console.log(n, Math.round(performance.now() - t) + ' ms'); return p })
  const out = a.out ?? 'out/planets.png', s = sheet(pics, min(+(a.columns ?? 6), pics.length)); mkdirSync(dirname(out), { recursive: true }); png(out, s); console.log(`wrote ${out} ${s.width}x${s.height}`)
}
