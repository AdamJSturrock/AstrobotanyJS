#!/usr/bin/env node
// Look at plants without a browser.
//   node tools/sheet.mjs --family netwood --seeds 1-8 --out out/netwood.png
//   --look studio|night|reef   --yaw 0.5  --pitch 0.12  --zoom 1  --target 0.5,0.8,0.5 (aim, fractions of the bounds)
//   --times 0,0.7,1.4,2.1 one seed at several moments   --detail 1|0.5|0.2   --tile 480x560  --columns 4
//   --ages 0.1,0.3,0.6,1   --seasons 0,1,2,3   one seed through its life or its year
//   --set '{"form":"vase","genes":{"arms":5}}'   --all 1 one plant of every family
//   --touch 0.5,0.7,0.5   a hand there (fractions of the bounds) from time 0; with --times, the flinch as it plays   --release 1 it lets go then
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { grow, FAMILIES, pose } from '../src/index.js'
import { png, render, sheet } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const seeds = (a.seeds ?? a.seed ?? '1-8').split(',').flatMap(s => { const [x, y] = s.split('-').map(Number); return y === undefined ? [x] : Array.from({ length: y - x + 1 }, (_, i) => x + i) })
const base = { ...(a.family ? { family: a.family } : {}), ...JSON.parse(a.set ?? '{}') }, size = (a.tile ?? '440x520').split('x').map(Number), detail = +(a.detail ?? 1)
const opts = { size, look: a.look ?? 'studio', yaw: +(a.yaw ?? 0.5), pitch: +(a.pitch ?? 0.12), zoom: +(a.zoom ?? 1), target: a.target?.split(',').map(Number) }
const jobs = a.all ? [...FAMILIES.keys()].flatMap(f => seeds.slice(0, a.seeds ? 99 : 1).map(seed => ({ g: { ...base, family: f, seed } }))) : a.times ? a.times.split(',').map(t => ({ g: { ...base, seed: seeds[0] }, time: +t })) : a.ages ? a.ages.split(',').map(t => ({ g: { ...base, seed: seeds[0] }, age: +t })) : a.seasons ? a.seasons.split(',').map(t => ({ g: { ...base, seed: seeds[0] }, when: +t })) : seeds.map(seed => ({ g: { ...base, seed } }))
const pics = jobs.map(({ g, time, age = 1, when = 1 }) => { const t = performance.now(), m = grow(g, { detail }), s = performance.now(), G = m.genome; console.log(`${G.family} seed ${G.seed} "${G.name.common}" ${G.form}/${G.stem}/${G.cover}/${G.tip}/${G.growth}/${G.skin} ${typeof G.palette === 'string' ? G.palette : 'invented'} | ${m.height.toFixed(2)} m, ${(m.triangles / 1000).toFixed(0)}k tris, ${(s - t).toFixed(0)} ms`); const t0 = time ?? (a.time ? +a.time : null); if (a.touch) return render({ ...m, position: pose(m, { time: t0 ?? 0, age, season: when, touch: { at: a.touch.split(',').map((f, k) => m.min[k] + f * (m.max[k] - m.min[k])), began: 0, ...(a.release ? { ended: +a.release } : {}) } }) }, { ...opts, time: null }); return render(m, { ...opts, age, when, time: t0 }) })
const s = sheet(pics, Math.min(+(a.columns ?? 4), pics.length)), out = a.out ?? 'out/sheet.png'; mkdirSync(dirname(out), { recursive: true }); png(out, s); console.log(`wrote ${out} ${s.width}x${s.height}`)
