#!/usr/bin/env node
// Film strips from seed to grown plant, framed as examples/seeds.html frames them, drawn without a browser. One row a family.
//   node tools/sprout-strips.mjs --out out/sprout-strips.png
//   --families maple:4,starbloom:3   family:seed, one row each (default: ten that grow in very different ways)
//   --times 0,0.3,...,2   moments of germinate() (0 asleep, 0.34 the first shoot, 1 a seedling, 2 grown)   --detail 0.25   --tile 170x210
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { germinate, grow, growSeed, seedOf, youngAt, youngOf } from '../src/index.js'
import { planOf, viewOf } from '../src/seeds/young.js'
import { png, render, sheet } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const rows = (a.families ?? 'maple:4,starbloom:3,coilfern:3,padcactus:3,tallycoral:3,petalfungus:3,jellybell:3,bellvine:3,heartplexus:3,phantomquartz:3').split(','), size = (a.tile ?? '170x210').split('x').map(Number), times = (a.times ?? '0,0.3,0.45,0.58,0.72,0.86,1,1.15,1.3,1.5,1.75,2').split(',').map(Number), pics = []
for (const row of rows) {
  const [family, n = 3] = row.split(':'), seed = seedOf({ family, seed: +n }, { rarity: 2 }), S = seed.size, d = grow(seed.plant, { detail: +(a.detail ?? 0.25) }), young = d.young = youngOf(d), sprout = growSeed(seed, { detail: 0.4, stage: 0 })
  for (const t of times) {
    const m = germinate(seed, t, { plant: d, sprout, time: t * 9 }), plan = planOf(t, S, young.full), g = t >= 2 ? { top: young.hi[1], across: 2 * Math.max(young.hi[0], -young.lo[0], young.hi[2], -young.lo[2]) } : t > 0.34 ? youngAt(d, t, S, { young }) : {}, v = viewOf(plan, S, g.top, g.across), r = ((v.height * 0.6) ** 6 + (v.across * 0.55 * size[1] / size[0]) ** 6) ** (1 / 6), y = v.height * 0.47
    pics.push(render({ ...m, min: [-r / 2, y - r, -r / 2], max: [r / 2, y + r, r / 2] }, { size, yaw: 0.35, pitch: 0.2, ss: 1 }))
  }
  console.log(`${family} ${n}: ${young.route}, ${d.count} points, ${young.n} bones`)
}
const out = a.out ?? 'out/sprout-strips.png'; mkdirSync(dirname(out), { recursive: true }); png(out, sheet(pics, times.length)); console.log(`wrote ${out}`)
