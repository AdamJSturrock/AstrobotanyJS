#!/usr/bin/env node
// Pictures of the things in the pantry, drawn offline, for /pantry/: the main thing each family gives.
//   node tools/pantry-thumbs.mjs            all      --only id,id      --shard 2/8  one share of them, for several machines at once      --missing 1
// They land in examples/pantry/things/<family>.webp with index.json, the list of those there are; the page shows the plant for the others.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { FAMILIES, growItem, itemsWhere } from '../src/index.js'
import { png, render } from './raster.mjs'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const dir = 'examples/pantry/things', tmp = `${dir}/t-${process.pid}.png`, [k, n] = (a.shard ?? '1/1').split('/').map(Number), failed = []; mkdirSync(dir, { recursive: true })
const ids = a.only?.split(',') ?? [...FAMILIES.keys()].filter((_, i) => i % n === k - 1)
for (const id of ids) { if (a.missing && existsSync(`${dir}/${id}.webp`)) continue; try { const i = itemsWhere({ family: id })[0]; png(tmp, render(growItem(i, { detail: 0.3 }), { size: [180, 180], zoom: 1.12 })); execFileSync('cwebp', ['-quiet', '-q', '78', tmp, '-o', `${dir}/${id}.webp`]); console.log(id, i.name) } catch (e) { failed.push(id); console.warn(`${id}: ${e.message.split('\n')[0]}`) } }
rmSync(tmp, { force: true }); writeFileSync(`${dir}/index.json`, JSON.stringify(readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()) + '\n'); if (failed.length) console.warn('not drawn:', failed.join(' '))
