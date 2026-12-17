#!/usr/bin/env node
// Pictures for the field guide, one per family, drawn offline.   node tools/thumbs.mjs [--only id,id]
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { FAMILIES, grow } from '../src/index.js'
import { png, render } from './raster.mjs'
const only = process.argv[process.argv.indexOf('--only') + 1]?.split(','), dir = 'studio/thumbs'; mkdirSync(dir, { recursive: true })
for (const f of FAMILIES.values()) { if (process.argv.includes('--only') && !only.includes(f.id)) continue; const p = render(grow({ family: f.id, seed: f.poster ?? 25 }, { detail: 0.7 }), { size: [216, 252], look: f.water ? 'reef' : 'studio', pitch: 0.16, zoom: 1.12 }); png(`${dir}/t.png`, p); execFileSync('cwebp', ['-quiet', '-q', '82', `${dir}/t.png`, '-o', `${dir}/family-${f.id}.webp`]); console.log(f.id) }
rmSync(`${dir}/t.png`, { force: true })
