#!/usr/bin/env node
// Look at the alien twins of Earth plants, without a browser.
//   node tools/twins.mjs "English oak,rhubarb,bladderwrack" [--out out/twins.png] [--star 3000] [--tile 300x340] [--columns 6] [--look studio|night] [--detail 0.6]
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { grow } from '../src/index.js'
import { twinOf } from '../src/twins/index.js'
import { png, render, sheet } from './raster.mjs'
const a = {}; for (let i = 3; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const names = (process.argv[2] ?? 'English oak').split(',').map(s => s.trim()), size = (a.tile ?? '300x340').split('x').map(Number), out = a.out ?? 'out/twins.png'
const pics = names.map(n => { const t = twinOf(n, { star: +(a.star ?? 0), seed: +(a.seed ?? 0) }), d = grow(t.genome, { detail: +(a.detail ?? 0.6) }); console.log(`${n} -> ${t.name}, ${t.familyName} (${t.family}), ${t.genome.height} m, sure ${t.confidence} by ${t.how}, ${(d.triangles / 1000).toFixed(0)}k tris`); return render(d, { size, look: a.look ?? (d.water ? 'reef' : 'studio') }) })
mkdirSync(dirname(out), { recursive: true }); png(out, sheet(pics, Math.min(+(a.columns ?? 6), pics.length))); console.log('wrote ' + out)
