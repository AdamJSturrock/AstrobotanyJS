#!/usr/bin/env node
// Find parts that slide through the body they sit on while the plant moves.
// Wherever a part touches another piece at rest (a disc on its stem, a rosette on its dome), the two must stay together
// while the plant breathes, beats, throbs, sways, grows and closes for winter. This forces all of that on at full strength,
// so a seed that happens to be calm cannot hide a fault, and reports the worst drift as a share of the plant's height.
//   node tools/tears.mjs [--family a,b] [--seeds 2] [--without-ride]
//   node tools/tears.mjs --field "Second Earth"     every variant a field of that world grows, at both grown details
import { FAMILIES, grow, pose } from '../src/index.js'
import { pivot, rideOf } from '../src/motion.js'
const a = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) a[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') ? true : process.argv[i + 1] ?? true

export const STATES = [
  { name: 'breathing', genes: { breath: 1, throb: 0, beat: 0 }, times: [0.6, 1.7, 2.9] },
  { name: 'throbbing', genes: { breath: 0, throb: 1, beat: 0, tempo: 0.5 }, times: [0.05, 0.55, 1.05] },
  { name: 'beating', genes: { breath: 0, throb: 0, beat: 1, tempo: 0.5 }, times: [0.1, 0.4, 1.3] },
  { name: 'swaying', genes: {}, times: [0.8, 2.1, 3.7], wind: 1 },
]
/** Worst drift between touching pieces, as a share of height, and in which state. */
export function tears(m, states = STATES) {
  const n = m.count, H = m.height, r = H * 0.008, cell = r, P = m.position, R = m.root, grid = new Map(), key = i => `${R[i * 4]},${R[i * 4 + 1]},${R[i * 4 + 2]},${R[i * 4 + 3]}`
  const h = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`
  for (let i = 0; i < n; i++) { const k = h(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); (grid.get(k) ?? grid.set(k, []).get(k)).push(i) }
  // Pairs: a part vertex and the nearest vertex of another piece that touches it at rest.
  const pairs = [], step = Math.max(1, Math.floor(n / 30000))
  for (let i = 0; i < n; i += step) {
    if (R[i * 4 + 3] <= 0) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell), me = key(i); let best = r, j = -1
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const s of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) { const d = Math.hypot(P[s * 3] - x, P[s * 3 + 1] - y, P[s * 3 + 2] - z); if (d < best && key(s) !== me) { best = d; j = s } }
    if (j >= 0) pairs.push(i, j)
  }
  let worst = 0, at = null; const by = {}
  for (const st of states) {
    by[st.name] = 0
    const g = { ...m.genome.genes, ...st.genes, wave: 0, restless: 0 }, still = { ...m, genome: { ...m.genome, genes: g } }
    for (const t of st.times) {
      const Q = pose(still, { time: t, follow: false, env: { water: m.water ? 1 : 0, strength: st.wind ?? 0, dir: 0.4, speed: 1 }, ...st.state })
      for (let k = 0; k < pairs.length; k += 2) { const i = pairs[k], j = pairs[k + 1], d = Math.hypot(Q[i * 3] - P[i * 3] - Q[j * 3] + P[j * 3], Q[i * 3 + 1] - P[i * 3 + 1] - Q[j * 3 + 1] + P[j * 3 + 1], Q[i * 3 + 2] - P[i * 3 + 2] - Q[j * 3 + 2] + P[j * 3 + 2]) / H; if (st.name !== 'pair' && !(d <= by[st.name])) { by[st.name] = d; (by.pair ??= {})[st.name] = [i, j, t] } if (!(d <= worst)) { worst = d; at = { state: st.name, t, y: P[i * 3 + 1] / H } } }
    }
  }
  return { worst, at, by, pairs: pairs.length / 2 }
}
if (process.argv[1]?.endsWith('tears.mjs') && typeof a.field === 'string') {
  const { DETAILS, fieldSpecies } = await import('../src/ladder.js'), { PLANETS, worldOf } = await import('../src/index.js'), { tall, low } = fieldSpecies(worldOf(PLANETS[a.field])), limit = 0.012; let bad = 0, n = 0
  for (const s of [...tall, ...low]) for (const g of s.variants) for (const detail of DETAILS) {
    const r = tears(grow(g, { detail })); if (!Number.isFinite(r.worst)) throw new Error(`${g.family}: drift is not a number`); n++; if (r.worst > limit) bad++
    console.log(`${r.worst > limit ? 'SLIPS' : 'ok   '} ${g.family.padEnd(18)} seed ${String(g.seed).padEnd(8)} detail ${detail} ${(r.worst * 100).toFixed(1).padStart(5)}%${r.at ? `  worst ${r.at.state}` : ''}`)
  }
  console.log(`${bad} of ${n} field variants slip by more than ${limit * 100}% of their height`); process.exitCode = bad ? 1 : 0
} else if (process.argv[1]?.endsWith('tears.mjs')) {
  const ids = typeof a.family === 'string' ? a.family.split(',') : [...FAMILIES.keys()], seeds = +(a.seeds ?? 2), out = [], limit = 0.012
  for (const family of ids) {
    let w = { worst: 0, pairs: 0 }, seed = 0
    for (let s = 0; s < seeds; s++) { const m = grow({ family, seed: 300 + s * 17 }, { detail: 0.3 }); if (a['without-ride']) m.ride = null; const r = tears(m); if (!Number.isFinite(r.worst)) throw new Error(`${family}: drift is not a number`); if (r.worst >= w.worst) { w = r; seed = 300 + s * 17 } }
    out.push({ family, seed, ...w })
  }
  if (a.explain) for (const o of out) { const m = grow({ family: o.family, seed: o.seed }, { detail: 0.3 }), r = tears(m), f = v => v.map(x => +x.toFixed(3)); for (const [st, [i, j]] of Object.entries(r.by.pair ?? {})) { if (st !== a.explain && a.explain !== true) continue; for (const v of [i, j]) { const pv = pivot(m, v), rd = rideOf(m, v); console.log(o.family, st, v, 'pos', f([...m.position.slice(v * 3, v * 3 + 3)]), pv.part ? 'part' : 'stem', 'pivot', f(pv.r), 'axis', f(pv.a), 'flex', (m.bind[v * 4] / 65535).toFixed(2), 'ride', rd ? JSON.stringify({ side: f(rd.side), tall: f(rd.tall), stem: rd.stem, flex: +rd.flex.toFixed(2) }) : '-') } } }
  out.sort((p, q) => q.worst - p.worst)
  for (const o of out) console.log(`${o.worst > limit ? 'SLIPS' : 'ok   '} ${o.family.padEnd(14)} ${(o.worst * 100).toFixed(1).padStart(5)}%${o.at ? `  worst ${o.at.state}, ${(o.at.y * 100).toFixed(0)}% up, seed ${o.seed}` : ''}  ${Object.entries(o.by ?? {}).filter(([k]) => k !== 'pair').map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(' ')}`)
  console.log(`${out.filter(o => o.worst > limit).length} of ${out.length} slip by more than ${limit * 100}% of their height`)
}
