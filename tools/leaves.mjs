#!/usr/bin/env node
// Look at leaves without a browser: sheets of the library, sixty at a time.
//   node tools/leaves.mjs --from 0 --count 60 --view front|back|edge|lit|night (several with commas) --out out/leaves.png   --only id,id   --level 0|1|2|3   --tile 150x190   --columns 10
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { leafPrint } from '../src/leaf/leaf.js'
import { leafPicture } from '../src/leaf/draw.js'
import { png, sheet } from './raster.mjs'

/** One leaf in a picture. view: front, back, edge, lit (sun behind it), night, or [yaw, pitch, light]. */
export const leafTile = (spec, { view = 'front', level = 0, size = [150, 190], variant = 0, look, face = 0, dry = 0 } = {}) => leafPicture(leafPrint(spec, { level, variant, face, dry, ...(look ? { look } : {}) }), { view, size })
if (process.argv[1]?.endsWith('tools/leaves.mjs')) {
  const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
  const { LEAVES } = await import('../src/leaf/library.js'), all = Object.values(LEAVES), list = a.only ? a.only.split(',').map(id => LEAVES[id]) : all.slice(+(a.from ?? 0), +(a.from ?? 0) + +(a.count ?? 60)), size = (a.tile ?? '150x190').split('x').map(Number)
  const views = (a.view ?? 'front').split(','), pics = views.flatMap(view => list.map(spec => { try { return leafTile(spec, { view, level: +(a.level ?? 0), size }) } catch (e) { console.log(spec.id, e.stack.split('\n').slice(0, 3).join(' ')); return { width: size[0], height: size[1], rgb: new Uint8Array(size[0] * size[1] * 3) } } })), out = a.out ?? 'out/leaves.png'
  mkdirSync(dirname(out), { recursive: true }); png(out, sheet(pics, Math.min(+(a.columns ?? 10), pics.length))); console.log(out, list.map(s => `${s.id}:${leafPrint(s, { level: +(a.level ?? 0) }).triangles}`).join(' '))
}
