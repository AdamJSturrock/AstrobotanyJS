#!/usr/bin/env node
// Do the seeds of one family look alike? Eight seeds in colour, the same eight as grey outlines, and how far apart the outlines are.
//   node tools/variety.mjs --families swordspar,agateslice --seeds 1-8 --out out/variety.png   [--tile 160x160] [--detail 0.3] [--check 1: also floating pieces and sizes]
//   node tools/variety.mjs --habitat stone --out out/stone      six families a picture: out/stone-1.png ...      --form fan  one habit, eight seeds
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { FAMILIES, grow } from '../src/index.js'
import { quick } from './quick.mjs'
import { canvas, put, write } from './review.mjs'
import { png } from './raster.mjs'

/** The outline of a picture, 40 x 40 cells, moved to the middle and scaled to one size, so only its shape counts. */
export function outline({ width: w, height: h, cover }) {
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cover[y * w + x] > 0.5) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const N = 40, out = new Uint8Array(N * N), s = Math.max(x1 - x0, y1 - y0, 1) / N, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = Math.round(cx + (i + 0.5 - N / 2) * s), y = Math.round(cy + (j + 0.5 - N / 2) * s); out[j * N + i] = x >= 0 && y >= 0 && x < w && y < h && cover[y * w + x] > 0.5 ? 1 : 0 } return out
}
/** How different two outlines are: 0 the same, 1 nothing shared. Seen in a mirror counts as the same. */
export function outlinesApart(a, b) { const N = 40, d = flip => { let both = 0, any = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = a[j * N + i], q = b[j * N + (flip ? N - 1 - i : i)]; both += p & q; any += p | q } return 1 - both / Math.max(1, any) }; return Math.min(d(false), d(true)) }
/** Pieces that touch neither the ground nor anything that does. Every surface is sampled into small cells, so long flat faces count too
 *  (joins.mjs looks at corners and the middle of edges, which is enough for plants). -> { floating, share } */
export function loose(m) {
  const P = m.position, I = m.index, up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[a] = b }
  for (let t = 0; t < I.length; t += 3) { join(I[t], I[t + 1]); join(I[t], I[t + 2]) }
  const c = Math.max(...[0, 1, 2].map(k => m.max[k] - m.min[k])) / 90, cells = new Map(), low = new Set()
  for (let t = 0; t < I.length; t += 3) { const [a, b, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], l = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[d], P[a + 1] - P[d + 1], P[a + 2] - P[d + 2]), Math.hypot(P[d] - P[b], P[d + 1] - P[b + 1], P[d + 2] - P[b + 2])), n = Math.max(1, Math.ceil(l / c * 1.2)); for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v, y = P[a + 1] * w + P[b + 1] * u + P[d + 1] * v; if (y < c) low.add(I[t]); const k = (Math.floor((P[a] * w + P[b] * u + P[d] * v) / c) + 200) * 160000 + (Math.floor(y / c) + 200) * 400 + Math.floor((P[a + 2] * w + P[b + 2] * u + P[d + 2] * v) / c) + 200, e = cells.get(k); e === undefined ? cells.set(k, I[t]) : join(e, I[t]) } }
  const ok = new Set([...low].map(find)), bad = new Map(); for (let i = 0; i < m.count; i++) { const r = find(i); if (!ok.has(r)) bad.set(r, (bad.get(r) ?? 0) + 1) } return { floating: bad.size, share: [...bad.values()].reduce((a, b) => a + b, 0) / m.count }
}
export function variety(family, seeds, { detail = 0.3, size = [160, 160], form } = {}) {
  const meshes = seeds.map(seed => grow({ family, seed, ...(form ? { form } : {}) }, { detail })), pics = meshes.map(m => quick(m, { size })), shapes = pics.map(outline), pairs = shapes.flatMap((a, i) => shapes.slice(i + 1).map((b, j) => [outlinesApart(a, b), i, i + 1 + j])).sort((a, b) => a[0] - b[0])
  return { family, seeds, meshes, pics, least: pairs[0], mean: pairs.reduce((s, p) => s + p[0], 0) / pairs.length }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
  const ids = a.families?.split(',') ?? [...FAMILIES.values()].filter(f => f.habitat === (a.habitat ?? 'stone')).map(f => f.id), seeds = (a.seeds ?? '1-8').split(',').flatMap(s => { const [x, y] = s.split('-').map(Number); return y === undefined ? [x] : Array.from({ length: y - x + 1 }, (_, i) => x + i) }), size = (a.tile ?? '160x160').split('x').map(Number), [w, h] = size, out = (a.out ?? 'out/variety.png').replace(/\.png$/, ''), per = +(a.per ?? 6), grey = a.grey !== '0'
  mkdirSync(dirname(out), { recursive: true })
  for (let k = 0; k < ids.length; k += per) {
    const some = ids.slice(k, k + per), row = 26 + h + (grey ? h + 2 : 0) + 12, c = canvas(seeds.length * (w + 2), some.length * row)
    some.forEach((id, i) => {
      const v = variety(id, seeds, { size, detail: +(a.detail ?? 0.3), form: a.form }), y = i * row; let x = write(c, 4, y + 5, FAMILIES.get(id).name, 3, [255, 214, 120]); write(c, x + 14, y + 9, `${id}  outlines apart: least ${v.least[0].toFixed(2)} mean ${v.mean.toFixed(2)}`, 2)
      v.pics.forEach((p, j) => { put(c, p, j * (w + 2), y + 26); write(c, j * (w + 2) + 4, y + 29, v.meshes[j].genome.form === 'single' ? 'first' : v.meshes[j].genome.form, 1, [255, 255, 255]); if (grey) put(c, { ...p, rgb: Uint8Array.from({ length: w * h * 3 }, (_, q) => p.cover[Math.floor(q / 3)] > 0.5 ? 70 : 205) }, j * (w + 2), y + 28 + h) })
      console.log(`${id}: least ${v.least[0].toFixed(3)} (seeds ${seeds[v.least[1]]} ${seeds[v.least[2]]}) mean ${v.mean.toFixed(3)}`)
      if (a.check) v.meshes.forEach((m, j) => { const n = loose(m), G = m.genome.height; console.log(`  ${seeds[j]} ${m.genome.form.padEnd(9)} ${String(m.triangles).padStart(6)} tris, height ${(m.height / G).toFixed(2)}, wide ${((m.max[0] - m.min[0]) / G).toFixed(2)}, low ${(m.min[1] / G).toFixed(3)}${n.floating ? `  FLOATS ${n.floating} (${(n.share * 100).toFixed(1)}%)` : ''}`) })
    })
    const file = ids.length > per ? `${out}-${k / per + 1}.png` : `${out}.png`; png(file, c); console.log(`wrote ${file}`)
  }
}
