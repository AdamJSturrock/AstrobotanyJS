#!/usr/bin/env node
// Pictures for the Studio, drawn offline: one per family, and one per part for the editor.
//   node tools/thumbs.mjs            all      --only id,id  some families      --parts 1  only the parts
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { FAMILIES, grow, SKINS } from '../src/index.js'
import { FORMS } from '../src/core/skeleton.js'
import { STEMS } from '../src/parts/stems.js'
import { COVERS } from '../src/parts/covers.js'
import { GROWTHS } from '../src/parts/growths.js'
import { ORGANS } from '../src/parts/organs.js'
import { ROOTS } from '../src/parts/roots.js'
import { png, render } from './raster.mjs'
import { readFileSync } from 'node:fs'
// Which seed shows a family best. Kept apart from the family files, so teams can keep editing those.
const POSTERS = JSON.parse(readFileSync(new URL('../studio/posters.json', import.meta.url)))
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const dir = 'studio/thumbs'; mkdirSync(dir, { recursive: true })
const save = (name, pic) => { png(`${dir}/t.png`, pic); execFileSync('cwebp', ['-quiet', '-q', '82', `${dir}/t.png`, '-o', `${dir}/${name}.webp`]); console.log(name) }
if (!a.parts) for (const f of FAMILIES.values()) if (!a.only || a.only.split(',').includes(f.id)) save(`family-${f.id}`, render(grow({ family: f.id, seed: POSTERS[f.id] ?? f.poster ?? 25 }, { detail: 0.7 }), { size: [216, 252], look: f.water ? 'reef' : 'studio', pitch: 0.16, zoom: 1.12 }))
if (!a.only) {
  const plain = { family: 'netwood', seed: 3, form: 'vase', stem: 'smooth', cover: 'bare', tip: 'none', growth: 'none', roots: 'none', skin: 'plain', palette: 'Pearl moth', hue: 0, height: 4, genes: { girth: 0.07, arms: 4, tiers: 2, flare: 0.5, lean: 0.1, coverDensity: 1, coverLength: 1.6, tendrils: 9, rootReach: 1.3, rootCount: 7 } }, shot = (set, opt = {}) => render(grow({ ...plain, ...set, genes: { ...plain.genes, ...set.genes } }, { detail: 0.6 }), { size: [144, 156], zoom: 1.2, ...opt })
  for (const k of Object.keys(FORMS)) save(`part-form-${k}`, shot({ form: k, genes: { girth: 0.05, tiers: k === 'fan' ? 1 : 2 } }))
  for (const k of Object.keys(STEMS)) save(`part-stem-${k}`, shot({ stem: k, genes: { girth: 0.1 } }))
  for (const k of Object.keys(COVERS)) save(`part-cover-${k}`, shot({ cover: k }))
  for (const k of Object.keys(ORGANS)) save(`part-tip-${k}`, shot({ form: 'single', tip: k, height: 2, genes: { tipSize: 2, girth: 0.03 } }, { target: [0.5, 0.75, 0.5], zoom: 1.7, pitch: 0.35 }))
  for (const k of Object.keys(GROWTHS)) save(`part-growth-${k}`, shot({ growth: k, form: 'single', genes: { reach: 1.4 } }))
  for (const k of Object.keys(ROOTS)) save(`part-roots-${k}`, shot({ roots: k, form: 'single' }, { target: [0.5, 0.2, 0.5], zoom: 1.5, pitch: 0.4 }))
  for (const k of Object.keys(SKINS)) save(`part-skin-${k}`, shot({ skin: k, palette: 'Coral noon', stem: 'flesh', genes: { girth: 0.16 } }, { zoom: 1.6 }))
}
rmSync(`${dir}/t.png`, { force: true })
