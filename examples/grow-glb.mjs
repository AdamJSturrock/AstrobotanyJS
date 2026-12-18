#!/usr/bin/env node
// Grow plants in node and write each one as a GLB that moves by itself in Blender, Godot, Unity or any glTF viewer.
// The file holds the plant's own movement as an animation called "Loop" (and "Grow" with --grow).
//   node examples/grow-glb.mjs                          three plants of any family, into out/glb
//   node examples/grow-glb.mjs --family skybell --count 2 --detail 0.2 --frames 16 --grow 6
//   node examples/grow-glb.mjs --planet "Ice moon" --count 4
import { mkdirSync, writeFileSync } from 'node:fs'
import { PLANETS, resolve, speciesOf } from '../src/index.js'
import { exportGLB } from '../src/three/export.js'

const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const out = a.out ?? 'out/glb', count = +(a.count ?? 3)
if (a.planet && !PLANETS[a.planet]) throw new Error(`Unknown planet "${a.planet}". Known: ${Object.keys(PLANETS).join(', ')}`)
mkdirSync(out, { recursive: true })
for (let i = 0; i < count; i++) {
  const seed = +(a.seed ?? 100) + i, genome = a.planet ? speciesOf(PLANETS[a.planet], seed, a.family ? { family: a.family } : {}) : resolve({ family: a.family, seed })
  const t = performance.now(), blob = await exportGLB(genome, { detail: +(a.detail ?? 0.3), ...(a.frames ? { frames: +a.frames } : {}), grow: +(a.grow ?? 0) })
  const file = `${out}/${genome.name.latin.toLowerCase().replace(/[^a-z]+/g, '-')}.glb`
  writeFileSync(file, Buffer.from(await blob.arrayBuffer()))
  console.log(`${file}  ${genome.name.common} (${genome.family}), ${(blob.size / 1e6).toFixed(1)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`)
}
