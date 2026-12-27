#!/usr/bin/env node
// Many families in one picture, each fitted to its tile by its real outline, with no gaps between tiles.
//   node tools/fit.mjs out.png studio|night 460x520 6 0.14 family[:yaw] family[:yaw] ...   (tile, columns, pitch)
import { grow, FAMILIES } from '../src/index.js'
import { png, render } from './raster.mjs'
import { writeFileSync } from 'node:fs'
const [out, look, tile, cols, pitch, ...L] = process.argv.slice(2), size = tile.split('x').map(Number), P = []
for (const s of L) {
  const [id, y] = s.split(':'), yaw = +(y ?? 0.5), pi = +pitch, m = grow({ family: id, seed: FAMILIES.get(id).poster }), ext = [0, 1, 2].map(k => m.max[k] - m.min[k])
  const f = [-Math.sin(yaw) * Math.cos(pi), -Math.sin(pi), -Math.cos(yaw) * Math.cos(pi)], n = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], r = n(cr(f, [0, 1, 0])), u = cr(r, f), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let c = [0, 1, 2].map(k => (m.min[k] + m.max[k]) / 2), rad = 1; const base = Math.max(ext[1] / 2 * 1.12, Math.hypot(ext[0], ext[2]) / 2 * 0.98 * size[1] / size[0]); rad = base
  for (let it = 0; it < 6; it++) { const D = rad / Math.tan(0.25) * 1.04; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < m.count; i++) { const d = [0, 1, 2].map(k => m.position[i * 3 + k] - c[k]), w = dot(d, f) + D, x = dot(d, r) / w, yy = dot(d, u) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy }
    const mx = (x0 + x1) / 2 * D, my = (y0 + y1) / 2 * D; c = c.map((v, k) => v + r[k] * mx + u[k] * my); const T = Math.tan(0.25), k = Math.max((y1 - y0) / 2 / T, (x1 - x0) / 2 / T * size[1] / size[0]); rad *= k * 1.07 }
  P.push(render(m, { size, look, yaw, pitch: pi, zoom: base / rad, target: [0, 1, 2].map(k => (c[k] - m.min[k]) / ext[k]) })); console.log(id, Math.round(m.triangles / 1000) + 'k')
}
const R = Math.ceil(P.length / cols), W = size[0] * cols, H = size[1] * R, rgb = new Uint8Array(W * H * 3); P.forEach((p, i) => { const X = i % cols * size[0], Y = Math.floor(i / cols) * size[1]; for (let y = 0; y < size[1]; y++) rgb.set(p.rgb.subarray(y * size[0] * 3, (y + 1) * size[0] * 3), ((Y + y) * W + X) * 3) }); png(out, { width: W, height: H, rgb })
