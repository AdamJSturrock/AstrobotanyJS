#!/usr/bin/env node
// Pictures of plants in four dimensions, drawn without a browser.
//   node tools/dimensions.mjs --out out/all.png                          every family of habitat 'beyond'
//   node tools/dimensions.mjs --plants oak:3,dmtwin:18 --turns 0,60,120 --out out/turn.png     a row each, a column for each turn (degrees)
//   --slices -0.6,0,0.6 instead of --turns   --look studio|night   --tile 260x300   --columns 7   --detail 0.6   --pitch 0.15   --plane xw
import { FAMILIES, grow, still4 } from '../src/index.js'
import { png, render, sheet } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const size = (a.tile ?? '260x300').split('x').map(Number), plants = (a.plants ?? [...FAMILIES.values()].filter(f => f.habitat === 'beyond').map(f => `${f.id}:${f.poster}`).join()).split(',').map(s => s.split(':')), slices = a.slices?.split(',').map(Number), turns = a.turns?.split(',').map(Number) ?? [+(a.turn ?? 0)]
const pics = plants.flatMap(([family, seed]) => {
  const d = grow({ family, seed: +(seed ?? 1) }, { detail: +(a.detail ?? 0.6) }), W = Math.hypot(d.max[0] - d.min[0], d.max[2] - d.min[2]), pad = turns.length > 1 || slices ? 0.14 : 0, box = { min: [d.min[0] - W * pad, Math.min(0, d.min[1]), d.min[2] - W * pad], max: [d.max[0] + W * pad, d.max[1] + d.height * pad * 0.7, d.max[2] + W * pad] }, own = !!d.body.fourth
  return (slices ?? turns).map(v => { const plain = !slices && !v && d.body.fourth?.view !== 'slice', e = plain ? d : still4(d, { ...(own ? {} : { amount: 0.65 }), ...(a.plane ? { plane: a.plane } : {}), ...(slices ? { view: 'slice', slice: v } : { turn: v * Math.PI / 180 }) }); return render({ ...e, ...box }, { size, look: a.look ?? 'studio', yaw: 0.5, pitch: +(a.pitch ?? 0.15), zoom: +(a.zoom ?? 1.1) }) })
})
const out = a.out ?? 'out/dimensions.png'; png(out, sheet(pics, +(a.columns ?? (turns.length > 1 || slices ? (slices ?? turns).length : 7)))); console.log(`wrote ${out}`)
