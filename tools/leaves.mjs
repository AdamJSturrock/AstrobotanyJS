#!/usr/bin/env node
// Look at leaves without a browser: sheets of the library, sixty at a time.
//   node tools/leaves.mjs --from 0 --count 60 --view front|back|edge|lit|night (several with commas) --out out/leaves.png   --only id,id   --level 0|1|2|3   --tile 150x190   --columns 10
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { leafPrint } from '../src/leaf/leaf.js'
import { canvas, drawPrint, lightUp } from '../src/leaf/draw.js'
import { png, sheet } from './raster.mjs'

const LIGHT = { day: {}, lit: { sun: [0.3, 0.75, 0.35], power: [0.7, 0.68, 0.66], sky: [0.2, 0.22, 0.26], back: [0.5, 0.52, 0.55], through: 1.7, glow: 1 }, night: { sun: [0.5, 0.6, 0.6], power: [0.2, 0.25, 0.42], sky: [0.05, 0.065, 0.13], back: [0.008, 0.01, 0.02], glow: 1.5 } }
/** One leaf in a picture. view: front, back, edge, lit (sun behind it), night, or [yaw, pitch, light]. */
export function leafTile(spec, { view = 'front', level = 0, size = [150, 190], variant = 0, look, face = 0, dry = 0 } = {}) {
  const q = leafPrint(spec, { level, variant, face, dry, ...(look ? { look } : {}) }), [yaw, pitch, L] = Array.isArray(view) ? view : { front: [0.3, -0.2, 'day'], back: [Math.PI + 0.35, 0.15, 'day'], edge: [Math.PI / 2 - 0.2, 0.12, 'day'], lit: [0.25, -0.12, 'lit'], night: [0.3, -0.2, 'night'] }[view]
  const c = Math.cos(yaw), s = Math.sin(yaw), C = Math.cos(pitch), S = Math.sin(pitch), R = [[c, 0, s], [s * S, C, -c * S], [-s * C, S, c * C]], lo = [1e9, 1e9], hi = [-1e9, -1e9]
  for (let i = 0; i < q.n; i++) for (let r = 0; r < 2; r++) { const v = R[r][0] * q.pos[i * 3] + R[r][1] * q.pos[i * 3 + 1] + R[r][2] * q.pos[i * 3 + 2]; if (v < lo[r]) lo[r] = v; if (v > hi[r]) hi[r] = v }
  const W = size[0] * 2, H = size[1] * 2, k = Math.min(W * 0.9 / Math.max(hi[0] - lo[0], 0.05), H * 0.92 / Math.max(hi[1] - lo[1], 0.05)), K = canvas(W, H)
  drawPrint(K, q, [R[0][0] * k, R[0][1] * k, R[0][2] * k, W / 2 - (lo[0] + hi[0]) / 2 * k, -R[1][0] * k, -R[1][1] * k, -R[1][2] * k, H / 2 + (lo[1] + hi[1]) / 2 * k, R[2][0] * k, R[2][1] * k, R[2][2] * k, 0]); for (let i = 1; i < K.nor.length; i += 3) K.nor[i] *= 1
  const light = LIGHT[L], sun = light.sun ?? [-0.5, 0.6, 0.65]; return lightUp(K, { ...light, sun: [sun[0], -sun[1], sun[2]] })
}
if (process.argv[1]?.endsWith('tools/leaves.mjs')) {
  const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
  const { LEAVES } = await import('../src/leaf/library.js'), all = Object.values(LEAVES), list = a.only ? a.only.split(',').map(id => LEAVES[id]) : all.slice(+(a.from ?? 0), +(a.from ?? 0) + +(a.count ?? 60)), size = (a.tile ?? '150x190').split('x').map(Number)
  const views = (a.view ?? 'front').split(','), pics = views.flatMap(view => list.map(spec => { try { return leafTile(spec, { view, level: +(a.level ?? 0), size }) } catch (e) { console.log(spec.id, e.stack.split('\n').slice(0, 3).join(' ')); return { width: size[0], height: size[1], rgb: new Uint8Array(size[0] * size[1] * 3) } } })), out = a.out ?? 'out/leaves.png'
  mkdirSync(dirname(out), { recursive: true }); png(out, sheet(pics, Math.min(+(a.columns ?? 10), pics.length))); console.log(out, list.map(s => `${s.id}:${leafPrint(s, { level: +(a.level ?? 0) }).triangles}`).join(' '))
}
