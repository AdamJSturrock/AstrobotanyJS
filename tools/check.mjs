#!/usr/bin/env node
// Grow many seeds of every family (or --family a,b) and report broken geometry, weight and speed.
import { FAMILIES, grow } from '../src/index.js'
const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
export function inspect(m) {
  const bad = [], n = m.count; let nan = 0, flat = 0, low = 0
  for (let i = 0; i < n; i++) { const x = m.position[i * 3], y = m.position[i * 3 + 1], z = m.position[i * 3 + 2], l = Math.hypot(m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2]); if (!(x + y + z < 1e6 && x + y + z > -1e6)) nan++; if (!(Math.abs(l - 1) < 0.05)) flat++; if (y < -0.06 * m.height) low++ }
  let turned = 0; const P = m.position, N = m.normal
  for (let t = 0; t < m.solidCount; t += 3) { const [A, B, C] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3], u = [0, 1, 2].map(k => P[B + k] - P[A + k]), v = [0, 1, 2].map(k => P[C + k] - P[A + k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = [0, 1, 2].reduce((q, k) => q + c[k] * (N[A + k] + N[B + k] + N[C + k]), 0); if (s < -1e-12) turned++ }
  if (nan) bad.push(`${nan} broken points`); if (flat > n * 0.002) bad.push(`${flat} bad normals`); if (low > n * 0.04 && !m.genome.genes.deep) bad.push(`${(low / n * 100).toFixed(0)}% below ground`); if (turned > m.solidCount / 3 * 0.03) bad.push(`${(turned / m.solidCount * 300).toFixed(0)}% of solid triangles face inwards`); if (m.triangles > 320000) bad.push(`${(m.triangles / 1000).toFixed(0)}k triangles, limit 320k`); if (n === 0) bad.push('empty')
  return bad
}
if (process.argv[1]?.endsWith('check.mjs')) {
  const ids = a.family ? a.family.split(',') : [...FAMILIES.keys()], seeds = +(a.seeds ?? 12); let fails = 0
  for (const family of ids) { let tris = 0, ms = 0, worst = 0, low = 0; const notes = []; for (let i = 0; i < seeds; i++) { const seed = 1000 + i * 37; try { const t = performance.now(), m = grow({ family, seed }); const d = performance.now() - t; ms += d; worst = Math.max(worst, d); tris += m.triangles; low += grow({ family, seed }, { detail: 0.2 }).triangles; const b = inspect(m); if (b.length) notes.push(`seed ${seed}: ${b.join(', ')}`) } catch (e) { notes.push(`seed ${seed}: ${e.stack.split('\n').slice(0, 3).join(' ')}`) } } fails += notes.length; console.log(`${notes.length ? 'FAIL' : 'ok  '} ${family.padEnd(14)} ${(tris / seeds / 1000).toFixed(0)}k tris, ${(low / seeds / 1000).toFixed(0)}k at 0.2, ${(ms / seeds).toFixed(0)} ms mean, ${worst.toFixed(0)} worst`); for (const l of notes.slice(0, 6)) console.log('     ', l) }
  process.exitCode = fails ? 1 : 0
}
