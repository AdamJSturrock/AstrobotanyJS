#!/usr/bin/env node
// The picture of every element for the table on examples/elements.html, drawn on the CPU.   node tools/elements.mjs [--tile 192] [--detail 0.7] [--only Uni,Sta]
// Writes examples/elements/table.webp: one row of the table per row, sixteen across, the exotic matters in the last two. Needs python3 with Pillow for the WebP.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { grow } from '../src/index.js'
import { hex } from '../src/core/color.js'
import { ELEMENTS, EXOTICS } from '../src/elements/table.js'
import { matterFrom } from '../src/elements/matter.js'
import { png, render } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const T = +(a.tile ?? 192), detail = +(a.detail ?? 0.7), cols = 16, ALL = [...ELEMENTS, ...EXOTICS], rows = ALL.length / cols, rgb = new Uint8Array(T * cols * T * rows * 3), root = new URL('..', import.meta.url).pathname
// Only a few: the others stay as they are in the picture there is.
const only = a.only?.split(','), raw = root + 'examples/elements/table.raw'; if (only) { execFileSync('python3', ['-c', 'import sys;from PIL import Image;open(sys.argv[2],"wb").write(Image.open(sys.argv[1]).convert("RGB").tobytes())', root + 'examples/elements/table.webp', raw]); const was = readFileSync(raw); rmSync(raw); if (was.length !== rgb.length) throw new Error('The picture there is has another tile size.'); rgb.set(was) }
for (const [k, e] of ALL.entries()) {
  if (only && !only.includes(e.symbol)) continue
  // Each stands in a dark room lit a little by its own colour.
  const m = grow({ family: 'elsample', seed: e.number }, { detail }), g = hex(matterFrom(e.symbol).color.glow), tint = k => g.map(v => 0.007 + v * k)
  const p = render(m, { size: [T, T], ss: 2, zoom: 1.06, look: { top: tint(0.035), floor: tint(0.05), sun: [2.7, 2.6, 2.5], sky: [0.36, 0.4, 0.52], bounce: tint(0.12), glow: 1.2, dir: [-0.5, 0.95, 0.65] } }), x0 = k % cols * T, y0 = Math.floor(k / cols) * T
  for (let y = 0; y < T; y++) rgb.set(p.rgb.subarray(y * T * 3, (y + 1) * T * 3), ((y0 + y) * T * cols + x0) * 3)
  console.log(`${e.number} ${e.name}`)
}
const out = root + 'examples/elements/', tmp = out + 'table.png'; mkdirSync(out, { recursive: true }); png(tmp, { width: T * cols, height: T * rows, rgb })
execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],"WEBP",quality=84,method=6)', tmp, out + 'table.webp']); rmSync(tmp)
