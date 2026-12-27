#!/usr/bin/env node
// Writes src/twins/table.js: the names, sizes, shapes and colours of about 2,100 Earth plants, boiled down from the catalogues of
// ProcThreeTree (https://github.com/SamG-Coder/ProcThreeTree, MIT, see THIRD_PARTY.md). Only needed when that library grows.
//   node tools/earth-table.mjs /path/to/ProcThreeTree
import { writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
const from = resolve(process.argv[2] ?? 'ProcThreeTree'), root = resolve(import.meta.dirname, '..')
// Its catalogue imports three.js here and there, so it is bundled with ours and read as one module.
const { outputFiles } = await build({ stdin: { contents: `export { speciesCatalog, sceneryCatalog, produceCatalog } from './src/catalog.js'\nexport { presets as recipes } from './src/rules.js'\nexport { cover, shrubs } from './src/plants/catalog.js'\nexport { nature, props } from './src/nature/catalog.js'`, resolveDir: from }, bundle: true, write: false, format: 'esm', platform: 'node', nodePaths: [join(root, 'node_modules')], logLevel: 'error' })
const c = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const SKIP = new Set(['debris', 'landscaping', 'shore', 'rock'])
// Traits that change what the twin looks like, one letter each. The first match of a letter counts.
const TRAITS = { E: ['evergreen'], D: ['deciduous'], C: ['columnar', 'spire', 'tower'], P: ['conical'], W: ['weeping', 'drooping', 'pendulous'], U: ['umbrella', 'flat-topped'], S: ['spreading', 'broad', 'low-forking'], T: ['tiered', 'layered'], M: ['multi-stem', 'clumping'], K: ['spiny', 'thorny'], B: ['white-bark'], A: ['autumn', 'fall'], O: ['peeling'], G: ['buttress', 'buttressed'], R: ['aerial-roots', 'prop-roots'], Z: ['swollen'], V: ['climber', 'vine'], F: ['fragrant', 'aromatic', 'scented'], L: ['low', 'creeping', 'prostrate', 'groundcover', 'cushion'], X: ['twisted', 'windswept'], Y: ['edible'], H: ['hairy', 'woolly'], I: ['silver'] }
// Where it lives, one letter: water, wet, desert, alpine, coast, tropics.
const HOMES = { w: ['aquatic', 'underwater', 'marine', 'pond'], b: ['bog', 'wetland', 'marsh', 'riparian'], d: ['desert', 'dry'], a: ['alpine', 'mountain', 'tundra'], c: ['coastal', 'dunes'], t: ['tropical', 'rainforest'] }
const short = h => h ? [1, 3, 5].map(i => Math.min(15, Math.round(parseInt(h.slice(i, i + 2), 16) / 17)).toString(16)).join('') : ''
const kinds = [], forms = [], idx = (list, x) => { let i = list.indexOf(x); if (i < 0) i = list.push(x) - 1; return i.toString(36) }, rows = [], seen = new Set()
for (const s of [...c.speciesCatalog, ...c.sceneryCatalog, ...c.produceCatalog]) {
  if (SKIP.has(s.kind) || seen.has(s.name)) continue
  seen.add(s.name)
  const p = c.recipes[s.name] ?? {}, cover = c.cover[s.name], shrub = c.shrubs[s.name], prop = c.props[s.name] ?? {}
  const form = s.kind === 'shrub' ? shrub?.bloom ?? s.shape : cover?.form ?? s.shape, core = typeof cover?.core === 'string' ? cover.core : ''
  const has = list => list.some(t => s.traits.includes(t)), traits = Object.entries(TRAITS).filter(([, l]) => has(l)).map(([k]) => k).join(''), homes = Object.entries(HOMES).filter(([, l]) => l.some(t => s.habitats.includes(t))).map(([k]) => k).join('')
  const cell = x => String(x ?? '').replace(/[|\n`\\$]/g, ' ').trim(), num = x => x ? String(+(+x).toPrecision(2)) : ''
  rows.push([cell(s.name), cell(s.botanicalName === s.name ? '=' : s.botanicalName), idx(kinds, s.kind) + idx(forms, form ?? ''), num(s.height ?? p.height), short(p.leaf ?? prop.leaf), short(p.tips ?? prop.tips), s.kind === 'tree' ? short(p.bark) : short(core), s.kind === 'tree' || s.kind === 'shrub' ? num(p.spread) : '', traits + homes].join('|').replace(/\|+$/, ''))
}
const text = `// Earth's plants, as one line each: name|botanical name (= when the same)|kind and form|height in metres|leaf|flower, fruit or leaf tip|bark (trees) or
// the middle of the flower|spread|traits. Colours are #rgb. Written by tools/earth-table.mjs from the catalogues of ProcThreeTree
// (https://github.com/SamG-Coder/ProcThreeTree), MIT, Copyright (c) 2026 SamG-Coder and contributors: the notice is in THIRD_PARTY.md.
// Read it through src/twins/index.js, which is loaded only when somebody asks for a twin.
export const KINDS = '${kinds.join(' ')}'.split(' ')
export const FORMS = '${forms.join(' ')}'.split(' ')
export const TABLE = \`
${rows.join('\n')}
\`
`
await writeFile(join(root, 'src/twins/table.js'), text)
console.log(`${rows.length} plants, ${(text.length / 1024).toFixed(0)} KB, ${(gzipSync(text).length / 1024).toFixed(0)} KB gzipped`)
