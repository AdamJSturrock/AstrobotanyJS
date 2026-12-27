#!/usr/bin/env node
// Pictures of the fine surfaces, drawn on the CPU from the numbers the shader and the exporter use. No browser.
//   node tools/surface.mjs --tiles out.png [--only bark,horn]               every recipe as a lit square
//   node tools/surface.mjs --board out.png --only barklight,horn --look low   a ball, a trunk and a leaf of each. looks: low, studio, night
//   node tools/surface.mjs --plants oak:3,staghorn:2 out.png --zoom 3         real plants, without and with their surface, one above the other
//   options: --size 420x420, --cols 6, --zoom 1, --at x,y,z (0..1 of the bounds), --yaw, --detail, --strength, --all name
import { writeFileSync } from 'node:fs'
import { encodePNG } from '../src/pipeline/png.js'
import { grow, resolve, SURFACE_NAMES, SURFACES, bakeSurface } from '../src/index.js'
import { surfaceSample } from '../src/surface/sample.js'
import { render } from './raster.mjs'

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] }, only = opt('only')?.split(',') ?? SURFACE_NAMES, [w, h] = opt('size', '420x420').split('x').map(Number), out = args.find(a => a.endsWith('.png')) ?? 'surfaces.png'
const LOW = { top: [0.1, 0.11, 0.15], floor: [0.07, 0.06, 0.055], sun: [3.9, 3.1, 2.2], sky: [0.26, 0.3, 0.42], bounce: [0.12, 0.09, 0.07], glow: 1, dir: [-1, 0.32, 0.42] }, look = { low: LOW }[opt('look', 'low')] ?? opt('look', 'low'), number = (k, d) => +opt(k, d), target = opt('at')?.split(',').map(Number)
const HUES = [[0.13, 0.06, 0.19], [0.05, 0.13, 0.17], [0.27, 0.09, 0.05], [0.1, 0.14, 0.04], [0.32, 0.23, 0.14], [0.05, 0.07, 0.22]], VEIN = [[0.15, 1, 0.7], [1, 0.55, 0.12], [0.2, 0.75, 1], [1, 0.25, 0.6]]
const cells = []; let cols = number('cols', 6)
const draw = (d, o = {}) => cells.push(render(d, { size: [w, h], look, yaw: number('yaw', 0.35), pitch: number('pitch', 0.12), zoom: number('zoom', 1), target, ss: number('ss', 2), ...o }).rgb)
if (args.includes('--tiles')) for (const id of only) { const t = bakeSurface(id, { size: w }), i = SURFACE_NAMES.indexOf(id), b = bakeSurface(id, { size: w, base: HUES[i % 6], glow: VEIN[i % 4] }), rgb = new Uint8Array(w * h * 3), L = [-0.7, 0.42, 0.58]; void t
  for (let k = 0; k < w * w; k++) { const n = [0, 1, 2].map(c => b.normal[k * 4 + c] / 127.5 - 1), dif = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]), sp = Math.max(0, n[0] * -0.4 + n[1] * 0.24 + n[2] * 0.885) ** (4 + (1 - b.roughness[k] / 255) ** 2 * 150) * (1 - b.roughness[k] / 255) ** 1.5; for (let c = 0; c < 3; c++) { const lin = v => (v / 255) ** 2.2; rgb[k * 3 + c] = 255 * Math.min(1, lin(b.colour[k * 4 + c]) * (dif * 2.1 + 0.3) * (0.35 + 0.65 * b.occlusion[k] / 255) + sp * 0.9 + lin(b.glow[k * 4 + c])) ** (1 / 2.2) } } cells.push(rgb) }
else if (opt('plants')) { const list = opt('plants').split(','), of = s => { const [family, seed = 3] = s.split(':'); return { family, seed: +seed } }, all = opt('all'), grown = list.map(s => grow(of(s), { detail: number('detail', 0.8) })); cols = list.length
  if (!args.includes('--after')) for (const d of grown) draw(d); for (const d of grown) { const g = { ...d.genome, surface: all ? { all, strength: number('strength', 1) } : number('strength', 1) }; draw({ ...d, genome: g }); console.log(g.name.common, JSON.stringify((await import('../src/index.js')).suitOf(g))) } }
else only.forEach(id => { const i = SURFACE_NAMES.indexOf(id), d = surfaceSample(resolve({ seed: 5, family: 'oak' }), HUES[i % 6], VEIN[i % 4]); d.genome = { ...d.genome, surface: { all: id, strength: number('strength', 1) } }; draw(d) })
cols = Math.min(cols, cells.length); const rows = Math.ceil(cells.length / cols), W = cols * w, big = new Uint8Array(W * rows * h * 4).fill(255)
cells.forEach((c, i) => { const X = i % cols * w, Y = Math.floor(i / cols) * h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) big[((Y + y) * W + X + x) * 4 + k] = c[(y * w + x) * 3 + k] })
writeFileSync(out, await encodePNG(big, W, rows * h)); void SURFACES; console.log(out, `${W}x${rows * h}`)
