#!/usr/bin/env node
// Card plants beside the plants they stand for: pictures and numbers, without a browser.
//   node tools/cards.mjs --families cherrybush,antlerbush --triangles 600 --out out/cards.png
//   --seed 3   --detail 0.5   --atlas 1024   --span spray|branch   --tile 300x300   --yaw 0.5  --pitch 0.12  --look studio|night|reef
//   --zoom 1   --target 0.5,0.8,0.5   --level 0 (which smaller copy of the atlas)   --turns 6 (sides the numbers are taken from, 0 for none)
// Each row: the plant, its cards, the plant from lighten() at as many triangles. shape: how much of the outline the two share (1 all
// of it), after a blur of four pixels, so a leaf may be a leaf's width off. weight: how much of the picture it fills, against the plant.
// colour: mean difference of the lit picture where either is seen, 0..1.
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { cardPlant, grow, lighten } from '../src/index.js'
import { png, render, sheet } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const size = (a.tile ?? '300x300').split('x').map(Number), turns = +(a.turns ?? 6), CELL = 4
const look = { size, look: a.look ?? 'studio', yaw: +(a.yaw ?? 0.5), pitch: +(a.pitch ?? 0.12), zoom: +(a.zoom ?? 1), target: a.target?.split(',').map(Number) }
const coarse = r => { const w = Math.floor(r.width / CELL), h = Math.floor(r.height / CELL), o = new Float32Array(w * h * 4); for (let y = 0; y < h * CELL; y++) for (let x = 0; x < w * CELL; x++) { const i = y * r.width + x, j = (Math.floor(y / CELL) * w + Math.floor(x / CELL)) * 4, c = r.cover[i]; o[j + 3] += c / CELL ** 2; for (let k = 0; k < 3; k++) o[j + k] += r.rgb[i * 3 + k] / 255 / CELL ** 2 } return o }
const compare = (x, y) => { const p = coarse(x), q = coarse(y); let both = 0, any = 0, m = 0, n = 0, e = 0; for (let i = 0; i < p.length; i += 4) { const u = p[i + 3], v = q[i + 3]; both += Math.min(u, v); any += Math.max(u, v); m += u; n += v; const w = Math.max(u, v); if (w > 0.05) e += (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3 } let c = 0; for (let i = 3; i < p.length; i += 4) if (Math.max(p[i], q[i]) > 0.05) c++; return [both / any, n / m, e / c] }
const pics = [], rows = [], fix = (m, d) => Object.assign({}, m, { min: d.min, max: d.max, level: +(a.level ?? 0) })
for (const f of (a.families ?? 'cherrybush,antlerbush,emberbush').split(',')) {
  const [family, seed = a.seed ?? 3] = f.split(':'), d = grow({ family, seed: +seed }, { detail: +(a.detail ?? 0.5) }); let c
  try { c = cardPlant(d, { triangles: +(a.triangles ?? 600), atlas: +(a.atlas ?? 1024), span: a.span ?? 'spray' }) } catch (e) { console.log(`${family}: ${e.message}`); continue }
  const l = lighten(d, c.triangles), all = [d, fix(c, d), fix(l, d)], sum = [0, 0, 0, 0, 0, 0]; if (a.out) pics.push(...all.map(m => render(m, look)))
  for (let i = 0; i < turns; i++) { const at = { size: [200, 200], yaw: i / turns * Math.PI * 2 + 0.3, pitch: i % 3 === 2 ? 0.7 : 0.12, ss: 2 }, [p, q, r] = all.map(m => render(m, at)); [...compare(p, q), ...compare(p, r)].forEach((v, k) => { sum[k] += v / turns }) }
  rows.push(sum); console.log(`${family.padEnd(20)} ${String(d.triangles).padStart(6)} -> ${String(c.triangles).padStart(4)} (stems ${c.cards.solid}, ${c.cards.count} cards) ${c.cards.ms.toFixed(0).padStart(5)} ms, ${c.cards.scale.toFixed(0)} px/m | cards: shape ${sum[0].toFixed(2)} weight ${sum[1].toFixed(2)} colour ${sum[2].toFixed(3)} | lighten ${String(l.triangles).padStart(4)}: shape ${sum[3].toFixed(2)} weight ${sum[4].toFixed(2)} colour ${sum[5].toFixed(3)}`)
}
if (rows.length > 1 && turns) { const m = k => (rows.reduce((s, r) => s + r[k], 0) / rows.length).toFixed(3); console.log(`mean: cards shape ${m(0)} weight ${m(1)} colour ${m(2)} | lighten shape ${m(3)} weight ${m(4)} colour ${m(5)}`) }
if (a.out) { mkdirSync(dirname(a.out), { recursive: true }); png(a.out, sheet(pics, 6)); console.log(`wrote ${a.out}`) }
