#!/usr/bin/env node
// Several plants side by side in one picture, for the readme.   node tools/lineup.mjs out.png look family:seed family:seed ...
import { grow } from '../src/index.js'
import { png, render } from './raster.mjs'
const [out, look, ...picks] = process.argv.slice(2), W = +(process.env.W ?? 1800), H = +(process.env.H ?? 760)
const parts = picks.map(p => { const [family, seed, h] = p.split(':'); return grow({ family, seed: +seed, ...(h ? { height: +h } : {}) }, { detail: 0.8 }) })
// Lay them along a gentle arc, each scaled to a height that reads, and merge into one mesh.
let x = 0; const placed = parts.map((m, i) => { const k = (i % 2 ? 0.8 : 1) * 3 / Math.max(m.height, 0.6), w = (m.max[0] - m.min[0]) * k; const at = x + w / 2 - m.min[0] * k - w / 2; x += w * 0.82 + 0.35; return { m, k, dx: at - (m.min[0] + m.max[0]) / 2 * k + w / 2, dz: (i % 2 ? -1.4 : 0.4) - (m.min[2] + m.max[2]) / 2 * k } })
const mid = x / 2, sum = k => placed.reduce((s, p) => s + p.m[k].length, 0), o = { position: new Float32Array(sum('position')), normal: new Float32Array(sum('normal')), ink: new Uint8Array(sum('ink')), glow: new Uint8Array(sum('glow')), skin: new Uint8Array(sum('skin')), bind: new Uint16Array(sum('bind')) }
let v = 0; const groups = [[], [], []]
for (const { m, k, dx, dz } of placed) {
  for (let i = 0; i < m.count; i++) { o.position[(v + i) * 3] = m.position[i * 3] * k + dx - mid; o.position[(v + i) * 3 + 1] = m.position[i * 3 + 1] * k; o.position[(v + i) * 3 + 2] = m.position[i * 3 + 2] * k + dz }
  o.normal.set(m.normal, v * 3); o.ink.set(m.ink, v * 4); o.glow.set(m.glow, v * 4); o.skin.set(m.skin, v * 4); o.bind.set(m.bind, v * 4)
  const a = m.solidCount, b = a + (m.thinCount ?? 0); for (let j = 0; j < m.index.length; j++) groups[j < a ? 0 : j < b ? 1 : 2].push(m.index[j] + v); v += m.count
}
const index = new Uint32Array(groups[0].length + groups[1].length + groups[2].length); index.set(groups[0]); index.set(groups[1], groups[0].length); index.set(groups[2], groups[0].length + groups[1].length); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
for (let i = 0; i < o.position.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], o.position[i]); hi[a] = Math.max(hi[a], o.position[i]) }
const mesh = { ...o, count: v, index, solidCount: groups[0].length, thinCount: groups[1].length, min: lo, max: hi, height: hi[1], reach: hi[1] / 2, genome: { genes: {} }, water: false }
png(out, render(mesh, { size: [W, H], look, pitch: +(process.env.PITCH ?? 0.12), yaw: +(process.env.YAW ?? 0.04), zoom: +(process.env.ZOOM ?? 1.55), target: [0.5, +(process.env.TY ?? 0.42), 0.5], ss: 2 })); console.log('wrote', out, v, 'vertices')
