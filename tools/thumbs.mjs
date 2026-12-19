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

// A neutral host: a plain stock plant in a pale palette, bare unless the part being shown is what dresses it.
const plain = { family: 'netwood', seed: 3, form: 'vase', stem: 'smooth', cover: 'bare', tip: 'none', growth: 'none', roots: 'none', skin: 'plain', palette: 'Pearl moth', hue: 0, height: 4, genes: { girth: 0.07, arms: 4, tiers: 2, flare: 0.5, lean: 0.1, wander: 0.3, coverDensity: 1, coverLength: 1.6, tendrils: 9, rootReach: 1.3, rootCount: 7, breath: 0, beat: 0 } }
// Each part on the host that shows it best: [genome changes, camera]. A part with no entry here stands on the plain host.
const HOST = {
  form: o => [{ form: o, genes: { girth: 0.05, tiers: o === 'fan' ? 1 : 2 } }, {}], // skeletons: the whole silhouette
  stem: o => [{ stem: o, form: 'vase', genes: { girth: 0.12, arms: 3, tiers: 1 } }, { target: [0.5, 0.4, 0.5], zoom: 1.8 }], // stems: close on the trunk
  cover: o => [{ cover: o, genes: { coverDensity: 1.2 } }, { zoom: 1.25 }],
  tip: o => [{ form: 'single', tip: o, height: 2, genes: { tipSize: 2, girth: 0.03 } }, { target: [0.5, 0.75, 0.5], zoom: 1.7, pitch: 0.35 }], // heads: one, large, from a little above
  growth: o => [{ growth: o, form: 'single', genes: { reach: 1.4 } }, {}],
  roots: o => [{ roots: o, form: 'single', genes: { rootReach: 1.6 } }, { target: [0.5, 0.2, 0.5], zoom: 1.5, pitch: 0.4 }], // roots: low, from above
  skin: o => [{ skin: o, palette: 'Coral noon', stem: 'flesh', genes: { girth: 0.16 } }, { zoom: 1.6 }], // markings: a fat stem in a strong palette
}
const shot = (set, opt = {}) => render(grow({ ...plain, ...set, genes: { ...plain.genes, ...set.genes } }, { detail: 0.6 }), { size: [144, 156], zoom: 1.2, ...opt })
if (!a.only) for (const [k, [, table]] of Object.entries(PART)) if (!a.part || a.part.split(',').includes(k)) for (const o of Object.keys(table)) { const [set, cam] = HOST[k]?.(o) ?? [{ [k]: o }, {}]; save(partPic(k, o), () => shot(set, cam)) }

rmSync(tmp, { force: true })
if (!a.noindex) writeFileSync(`${dir}/index.json`, JSON.stringify(readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()) + '\n')
if (failed.length) console.warn(`${failed.length} could not be drawn and keep their lettered tile: ${failed.join(', ')}`)
