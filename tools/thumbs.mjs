#!/usr/bin/env node
// Pictures for the Studio, drawn offline: one per family, and one for every option of every part the editor offers.
//   node tools/thumbs.mjs             all          --only id,id    some families          --parts 1      only the parts
//   --part tip,roots  only these parts           --missing 1     only pictures not drawn yet
// Names come from studio/parts.js, the table the editor reads, so each picture lands exactly where the editor looks.
// studio/thumbs/index.json lists what is drawn; the editor shows a lettered tile for anything not on it.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { FAMILIES, grow } from '../src/index.js'
import { PART, partPic } from '../studio/parts.js'
import { png, render } from './raster.mjs'
import { hostFor, partGenome } from './part-hosts.mjs'
// Which seed shows a family best. Kept apart from the family files, so teams can keep editing those.
const POSTERS = JSON.parse(readFileSync(new URL('../studio/posters.json', import.meta.url)))
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
if (a.module) for (const mod of a.module.split(',')) await import(new URL(mod.startsWith('.') ? '../' + mod.replace(/^\.\//, '') : mod, import.meta.url))
const dir = 'studio/thumbs'; mkdirSync(dir, { recursive: true })
const tmp = `${dir}/t-${process.pid}.png`
const failed = [], fresh = name => !(a.missing && existsSync(`${dir}/${name}.webp`))
const save = (name, draw) => {
  if (!fresh(name)) return
  try { png(tmp, draw()); execFileSync('cwebp', ['-quiet', '-q', '82', tmp, '-o', `${dir}/${name}.webp`]); console.log(name) } catch (e) { failed.push(name); console.warn(`${name}: ${e.message.split('\n')[0]}`) } // one bad part must not stop the rest
}
if (!a.parts && !a.part) for (const f of FAMILIES.values()) if (!a.only || a.only.split(',').includes(f.id)) save(`family-${f.id}`, () => render(grow({ family: f.id, seed: POSTERS[f.id] ?? f.poster ?? 25 }, { detail: 0.7 }), { size: [216, 252], look: f.water ? 'reef' : 'studio', pitch: 0.16, zoom: 1.12 }))

const shot = (k, o, opt = {}) => render(grow(partGenome(k, o), { detail: 0.6 }), { size: [144, 156], zoom: 1.2, ...opt })
if (!a.only) for (const [k, [, table]] of Object.entries(PART)) if (!a.part || a.part.split(',').includes(k)) for (const o of Object.keys(table)) save(partPic(k, o), () => shot(k, o, hostFor(k, o)[1]))

rmSync(tmp, { force: true })
if (!a.noindex) writeFileSync(`${dir}/index.json`, JSON.stringify(readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()) + '\n')
if (failed.length) console.warn(`${failed.length} could not be drawn and keep their lettered tile: ${failed.join(', ')}`)
