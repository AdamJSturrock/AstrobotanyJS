#!/usr/bin/env node
// Find pieces that slide apart while the plant moves.
// Wherever a part touches another piece at rest (a disc on its stem, a rosette on its dome), and wherever one stem piece meets
// another (a branch leaving its trunk, a frill wound round a mast), the two must stay together while the plant breathes,
// beats, throbs, sways, grows and closes for winter. This forces all of that on at full strength, so a seed that happens to be
// calm cannot hide a fault, and reports the worst drift as a share of the plant's height, for parts and for stems.
// Neighbours on one smooth surface (a tube's rings, one melted body) are not junctions and are left out.
//   node tools/tears.mjs [--family a,b] [--seeds 2] [--without-ride] [--explain state] [--hyper]   (--hyper adds the four-dimensional families)
//   node tools/tears.mjs --field "Second Earth"     every variant a field of that world grows, at both grown details
import { FAMILIES, grow, pose } from '../src/index.js'
import { pivot, rideOf } from '../src/motion.js'
const a = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) a[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') ? true : process.argv[i + 1] ?? true

const CALM = { breath: 0, throb: 0, beat: 0 }
export const STATES = [
  { name: 'breathing', genes: { breath: 1, throb: 0, beat: 0 }, times: [0.6, 1.7, 2.9] },
  { name: 'throbbing', genes: { breath: 0, throb: 1, beat: 0, tempo: 0.5 }, times: [0.05, 0.55, 1.05] },
  { name: 'beating', genes: { breath: 0, throb: 0, beat: 1, tempo: 0.5 }, times: [0.1, 0.4, 1.3] },
  { name: 'swaying', genes: {}, times: [0.8, 2.1, 3.7], wind: 1 },
  { name: 'growing', genes: CALM, times: [0], state: { age: 0.7 } },
  { name: 'winter', genes: CALM, times: [0], state: { season: 3 } },
  // Only plants with four-dimensional parts: they turn through the fourth dimension, and must stay on what they sit on.
  { name: 'turning', genes: { ...CALM, hyper: 1 }, times: [1.5, 4, 7.5], only: m => m.eye > 0 },
]
/** Connected surfaces: which piece of the mesh each vertex belongs to. */
function pieces(m) {
  const up = new Int32Array(m.count).map((_, i) => i), I = m.index, find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  for (let t = 0; t < I.length; t += 3) for (const j of [I[t + 1], I[t + 2]]) { const p = find(I[t]), q = find(j); if (p !== q) up[p] = q }
  return up.map((_, i) => find(i))
}
/** Worst drift between touching pieces, as a share of height, and in which state: parts on what they touch, and stem on stem. */
export function tears(m, states = STATES) {
  const n = m.count, H = m.height, r = H * 0.008, cell = r, P = m.position, R = m.root, grid = new Map(), key = i => `${R[i * 4]},${R[i * 4 + 1]},${R[i * 4 + 2]},${R[i * 4 + 3]}`, piece = pieces(m)
  const h = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`
  for (let i = 0; i < n; i++) { const k = h(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); (grid.get(k) ?? grid.set(k, []).get(k)).push(i) }
  // Pairs: a part vertex and the nearest vertex of another piece that touches it at rest; a stem vertex and the nearest
  // vertex of another stem surface that touches it. Roots are the stem pairs where one side is the first ring of its piece,
  // where it grows out of another (a branch on its trunk): what riding holds. The rest are crossings too (a twig resting on
  // a wall it does not grow from), which riding cannot hold.
  const first = new Map(); for (let i = 0; i < n; i++) if (!first.has(piece[i])) first.set(piece[i], i)
  const ring = i => key(i) === key(first.get(piece[i])), pairs = { parts: [], stems: [], roots: [] }, step = Math.max(1, Math.floor(n / 30000))
  for (let i = 0; i < n; i += step) {
    const part = R[i * 4 + 3] > 0, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell), me = key(i); let best = r, j = -1
    const ok = part ? s => key(s) !== me : s => R[s * 4 + 3] < 0 && piece[s] !== piece[i] && key(s) !== me
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const s of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) { const d = Math.hypot(P[s * 3] - x, P[s * 3 + 1] - y, P[s * 3 + 2] - z); if (d < best && ok(s)) { best = d; j = s } }
    if (j < 0) continue; pairs[part ? 'parts' : 'stems'].push(i, j); if (!part && (ring(i) || ring(j))) pairs.roots.push(i, j)
  }
  const out = Object.fromEntries(Object.keys(pairs).map(k => [k, { worst: 0, at: null, by: {}, pair: {} }]))
  for (const st of states) {
    if (st.only && !st.only(m)) continue
    for (const o of Object.values(out)) o.by[st.name] = 0
    // A growing plant cuts away what is not born yet (see the material's mask), so pairs not both born do not count.
    const g = { ...m.genome.genes, ...st.genes, wave: 0, restless: 0 }, still = { ...m, genome: { ...m.genome, genes: g } }, age = st.state?.age ?? 1, born = i => (m.rise ? pivot(m, i).birth : m.bind[i * 4] / 65535) * 0.82 < age - 0.004
    for (const t of st.times) {
      const Q = pose(still, { time: t, follow: false, env: { water: m.water ? 1 : 0, strength: st.wind ?? 0, dir: 0.4, speed: 1 }, ...st.state })
      for (const [kind, list] of Object.entries(pairs)) {
        const o = out[kind]
        for (let k = 0; k < list.length; k += 2) {
          const i = list[k], j = list[k + 1]; if (age < 1 && !(born(i) && born(j))) continue
          const d = Math.hypot(Q[i * 3] - P[i * 3] - Q[j * 3] + P[j * 3], Q[i * 3 + 1] - P[i * 3 + 1] - Q[j * 3 + 1] + P[j * 3 + 1], Q[i * 3 + 2] - P[i * 3 + 2] - Q[j * 3 + 2] + P[j * 3 + 2]) / H
          if (!(d <= o.by[st.name])) { o.by[st.name] = d; o.pair[st.name] = [i, j, t] }
          if (!(d <= o.worst)) { o.worst = d; o.at = { state: st.name, t, y: P[i * 3 + 1] / H } }
        }
      }
    }
  }
  return { worst: Math.max(out.parts.worst, out.stems.worst), ...out.parts, stems: out.stems, roots: out.roots, pairs: pairs.parts.length / 2, joints: pairs.stems.length / 2 }
}
if (process.argv[1]?.endsWith('tears.mjs') && typeof a.field === 'string') {
  if (a.hyper) await import('../src/families/hyper.js')
  const { DETAILS, fieldSpecies } = await import('../src/ladder.js'), { PLANETS, worldOf } = await import('../src/index.js'), { tall, low } = fieldSpecies(worldOf(PLANETS[a.field])), limit = 0.012; let bad = 0, n = 0
  for (const s of [...tall, ...low]) for (const g of s.variants) for (const detail of DETAILS) {
    const r = tears(grow(g, { detail })); if (!Number.isFinite(r.worst)) throw new Error(`${g.family}: drift is not a number`); n++; if (r.worst > limit) bad++
    console.log(`${r.worst > limit ? 'SLIPS' : 'ok   '} ${g.family.padEnd(18)} seed ${String(g.seed).padEnd(8)} detail ${detail} ${(r.worst * 100).toFixed(1).padStart(5)}%${r.at ? `  worst ${r.at.state}` : ''}`)
  }
  console.log(`${bad} of ${n} field variants slip by more than ${limit * 100}% of their height`); process.exitCode = bad ? 1 : 0
} else if (process.argv[1]?.endsWith('tears.mjs')) {
  if (a.hyper) await import('../src/families/hyper.js')
  const ids = typeof a.family === 'string' ? a.family.split(',') : [...FAMILIES.keys()], seeds = +(a.seeds ?? 2), out = [], limit = 0.012
  for (const family of ids) {
    // Each state's worst over the seeds; the seed shown is the one with the worst drift of all.
    let w = null, seed = 0; const by = {}, stems = {}
    for (let s = 0; s < seeds; s++) {
      const m = grow({ family, seed: 300 + s * 17 }, { detail: 0.3 }); if (a['without-ride']) m.ride = null; const r = tears(m); if (!Number.isFinite(r.worst)) throw new Error(`${family}: drift is not a number`)
      for (const k in r.by) { by[k] = Math.max(by[k] ?? 0, r.by[k]); stems[k] = Math.max(stems[k] ?? 0, r.stems.by[k]) }
      if (!w || r.worst >= w.worst) { w = r; seed = 300 + s * 17 }
    }
    out.push({ family, seed, ...w, by, stems: { ...w.stems, by: stems } })
  }
  if (a.explain) for (const o of out) {
    const m = grow({ family: o.family, seed: o.seed }, { detail: 0.3 }), r = tears(m), f = v => v.map(x => +x.toFixed(3))
    for (const [kind, q] of [['part', r], ['stem', r.stems]]) for (const [st, [i, j]] of Object.entries(q.pair)) { if (st !== a.explain && a.explain !== true) continue; for (const v of [i, j]) { const pv = pivot(m, v), rd = rideOf(m, v); console.log(o.family, kind, st, v, 'pos', f([...m.position.slice(v * 3, v * 3 + 3)]), pv.part ? 'part' : 'stem', 'pivot', f(pv.r), 'axis', f(pv.a), 'flex', (m.bind[v * 4] / 65535).toFixed(2), 'phase', (m.bind[v * 4 + 1] / 65535).toFixed(2), 'ride', rd ? JSON.stringify({ side: f(rd.side), tall: f(rd.tall), stem: rd.stem, flex: +rd.flex.toFixed(2) }) : '-') } }
  }
  out.sort((p, q) => q.worst - p.worst)
  const cols = o => Object.entries(o.by).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(' ')
  for (const o of out) console.log(`${o.worst > limit ? 'SLIPS' : 'ok   '} ${o.family.padEnd(14)} ${(o.worst * 100).toFixed(1).padStart(5)}%  seed ${o.seed}  parts ${(o.by.breathing === undefined ? 0 : Math.max(...Object.values(o.by)) * 100).toFixed(1)}% (${cols(o)})  stems ${(Math.max(0, ...Object.values(o.stems.by)) * 100).toFixed(1)}% (${cols(o.stems)})`)
  console.log(`${out.filter(o => o.worst > limit).length} of ${out.length} slip by more than ${limit * 100}% of their height`)
  for (const kind of ['parts', 'stems']) console.log(`  ${kind.padEnd(6)} ${STATES.filter(s => out.some(o => s.name in o.by)).map(s => `${s.name} ${out.filter(o => (kind === 'parts' ? o : o.stems).by[s.name] > limit).length}`).join(', ')}`)
}
