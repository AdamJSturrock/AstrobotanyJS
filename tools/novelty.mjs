#!/usr/bin/env node
// Grow thousands of mutants headless into a quality-diversity archive, write out/novelty.json and a contact sheet.
//   node tools/novelty.mjs
//   node tools/novelty.mjs --steps 2000 --seed 1 --detail 0.08 --out out/novelty.json --sheet out/novelty.png
//   --tile 300x360  --columns 8  --look studio|night|reef  --render-detail 0.35  --ss 1  --sheet none
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { grow } from '../src/index.js'
import { createArchive } from '../src/engines/novelty.js'
import { png, render, sheet } from './raster.mjs'

const a = {}
for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]

const steps = +(a.steps ?? 2000)
const seed = a.seed ?? 1
const detail = +(a.detail ?? 0.08)
const out = a.out ?? 'out/novelty.json'
const sheetOut = a.sheet === 'none' || a.sheet === 'false' ? null : (a.sheet ?? 'out/novelty.png')
const size = (a.tile ?? '300x360').split('x').map(Number)
const columns = +(a.columns ?? 8)
const look = a.look ?? 'studio'
const renderDetail = +(a['render-detail'] ?? 0.35)
const ss = +(a.ss ?? 1)

const t0 = performance.now()
const archive = createArchive()
archive.search({
  steps, seed, detail,
  onProgress(done, total, ar) {
    if (done % 250 !== 0 && done !== total) return
    const cov = ar.coverage()
    const sec = ((performance.now() - t0) / 1000).toFixed(1)
    console.log(`[novelty] ${done}/${total} grown | ${cov.filled}/${cov.total} niches (${(cov.ratio * 100).toFixed(0)}%) | ${ar.rejected} rejected | ${sec}s`)
  },
})

const json = archive.toJSON()
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(json, null, 2))
console.log(`wrote ${out} (${json.entries.length}/${json.coverage.total} niches from ${json.evaluated} mutants)`)

if (sheetOut && json.entries.length) {
  const rt0 = performance.now()
  const pics = json.entries.map((entry, idx) => {
    const m = grow(entry.genome, { detail: renderDetail })
    const g = m.genome
    console.log(`  [${String(idx + 1).padStart(2)}/${json.entries.length}] ${entry.niche.key} (${entry.niche.label}) -> ${g.family} "${g.name.common}" score=${entry.score.toFixed(2)} nov=${entry.novelty.toFixed(2)}`)
    return render(m, { size, look, ss })
  })
  const img = sheet(pics, Math.min(columns, pics.length))
  mkdirSync(dirname(sheetOut), { recursive: true })
  png(sheetOut, img)
  console.log(`wrote ${sheetOut} ${img.width}x${img.height} in ${((performance.now() - rt0) / 1000).toFixed(1)}s`)
}
