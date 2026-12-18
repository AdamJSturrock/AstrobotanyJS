#!/usr/bin/env node
// Is every piece joined to the plant, and is every surface closed where it can be seen?
//   floating: a piece that touches neither the ground nor the rest of the plant (a head without its stem, a drop in mid-air).
//   open:     an edge of a one-sided surface that is not buried in something else: from behind, the surface vanishes.
// A piece touches another when a vertex lies within reach of one of its vertices, or inside one of its stems.
// Plants that float on purpose (rootless ones) must still be one piece.
//   node tools/joins.mjs [--family a,b] [--seeds 3] [--detail 0.3]
//   node tools/joins.mjs --field "Second Earth"     every variant a field of that world grows, at both grown details
import { FAMILIES, grow } from '../src/index.js'
import { pivot, rootless, CALM } from '../src/motion.js'
const a = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) a[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') ? true : process.argv[i + 1] ?? true

export function joins(m) {
  const n = m.count, H = m.height, P = m.position, I = m.index, reach = H * 0.012, up = new Int32Array(n).map((_, i) => i)
  const find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }, join = (i, j) => { i = find(i); j = find(j); if (i !== j) up[i] = j }
  for (let t = 0; t < I.length; t += 3) { join(I[t], I[t + 1]); join(I[t], I[t + 2]) }
  // Stems as balls round their pivots: a part buried in a trunk touches it.
  const cell = H * 0.04, grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`, balls = []
  for (let i = 0; i < n; i++) { const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); (grid.get(k) ?? grid.set(k, []).get(k)).push(i) }
  const stem = new Uint8Array(n), piv = new Float32Array(n * 3), rad = new Float32Array(n)
  for (let i = 0; i < n; i++) { const p = pivot(m, i); piv.set(p.r, i * 3); if (!p.part) { stem[i] = 1; rad[i] = Math.hypot(P[i * 3] - p.r[0], P[i * 3 + 1] - p.r[1], P[i * 3 + 2] - p.r[2]) } }
  const near = (x, y, z, f) => { const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const s of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) f(s) }
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    near(x, y, z, s => { if (Math.hypot(P[s * 3] - x, P[s * 3 + 1] - y, P[s * 3 + 2] - z) < reach) join(i, s); else if (stem[s] && Math.hypot(piv[s * 3] - x, piv[s * 3 + 1] - y, piv[s * 3 + 2] - z) < rad[s] * 1.05 + reach * 0.5) join(i, s) })
  }
  // Pieces that still look free get a closer test against real surfaces: a vertex near a triangle, or an edge through one.
  const grounded = () => { const g = new Set(); for (let i = 0; i < n; i++) if (P[i * 3 + 1] < H * 0.01) g.add(find(i)); return g }
  let g0 = grounded(), suspects = new Set(); for (let i = 0; i < n; i++) if (!g0.has(find(i))) suspects.add(find(i))
  if (suspects.size && suspects.size < 4000) {
    const tri = new Map(), tc = H * 0.03, tk = (x, y, z) => `${Math.floor(x / tc)},${Math.floor(y / tc)},${Math.floor(z / tc)}`
    for (let t = 0; t < I.length; t += 3) {
      const lo = [0, 1, 2].map(k => Math.min(P[I[t] * 3 + k], P[I[t + 1] * 3 + k], P[I[t + 2] * 3 + k]) - reach), hi = [0, 1, 2].map(k => Math.max(P[I[t] * 3 + k], P[I[t + 1] * 3 + k], P[I[t + 2] * 3 + k]) + reach)
      if ((hi[0] - lo[0]) / tc > 12 || (hi[1] - lo[1]) / tc > 12 || (hi[2] - lo[2]) / tc > 12) continue
      for (let x = Math.floor(lo[0] / tc); x <= Math.floor(hi[0] / tc); x++) for (let y = Math.floor(lo[1] / tc); y <= Math.floor(hi[1] / tc); y++) for (let z = Math.floor(lo[2] / tc); z <= Math.floor(hi[2] / tc); z++) { const k = `${x},${y},${z}`; (tri.get(k) ?? tri.set(k, []).get(k)).push(t) }
    }
    const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    const pointTri = (p, A, B, C) => { // distance from p to triangle ABC
      const ab = sub(B, A), ac = sub(C, A), ap = sub(p, A), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap)
      const bp = sub(p, B), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp)
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const w = d1 / (d1 - d3); return Math.hypot(...sub(p, [A[0] + ab[0] * w, A[1] + ab[1] * w, A[2] + ab[2] * w])) }
      const cp = sub(p, C), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp)
      const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return Math.hypot(...sub(p, [A[0] + ac[0] * w, A[1] + ac[1] * w, A[2] + ac[2] * w])) }
      const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)), bc = sub(C, B); return Math.hypot(...sub(p, [B[0] + bc[0] * w, B[1] + bc[1] * w, B[2] + bc[2] * w])) }
      const nn = cr(ab, ac), l = Math.hypot(...nn) || 1; return Math.abs(dot(ap, nn)) / l
    }
    const segTri = (p, q, A, B, C) => { const e1 = sub(B, A), e2 = sub(C, A), d = sub(q, p), h = cr(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) return false; const f = 1 / det, s0 = sub(p, A), u = f * dot(s0, h); if (u < 0 || u > 1) return false; const qq = cr(s0, e1), w = f * dot(d, qq); if (w < 0 || u + w > 1) return false; const t = f * dot(e2, qq); return t >= 0 && t <= 1 }
    for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
      const i = I[t + e], j = I[t + (e + 1) % 3]; if (!suspects.has(find(i))) continue
      for (const s of [i, j]) { const p = v(s); for (const u of tri.get(tk(...p)) ?? []) { if (find(I[u]) === find(s)) continue; if (pointTri(p, v(I[u]), v(I[u + 1]), v(I[u + 2])) < reach) { join(s, I[u]); break } } }
      const a0 = v(i), b0 = v(j), mid = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2, (a0[2] + b0[2]) / 2]
      for (const u of tri.get(tk(...mid)) ?? []) { if (find(I[u]) === find(i)) continue; if (segTri(a0, b0, v(I[u]), v(I[u + 1]), v(I[u + 2]))) { join(i, I[u]); break } }
    }
  }
  // Pieces and whether each reaches the ground.
  const pieces = new Map()
  for (let i = 0; i < n; i++) { const r = find(i); let c = pieces.get(r); if (!c) pieces.set(r, c = { verts: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); c.verts++; for (let k = 0; k < 3; k++) { c.lo[k] = Math.min(c.lo[k], P[i * 3 + k]); c.hi[k] = Math.max(c.hi[k], P[i * 3 + k]) } }
  const free = rootless({ ...CALM, ...m.genome.genes }), list = [...pieces.values()].sort((p, q) => q.verts - p.verts)
  const floating = list.filter((c, i) => free ? i > 0 : c.lo[1] > H * 0.01)
  // Open edges of one-sided surfaces, unless buried in a stem or lying on the ground.
  const edges = new Map(), solid = m.solidCount
  for (let t = 0; t < solid; t += 3) for (let e = 0; e < 3; e++) { const u = I[t + e], v = I[t + (e + 1) % 3], k = u < v ? u * n + v : v * n + u; edges.set(k, (edges.get(k) ?? 0) + 1) }
  let open = 0, openAt = null
  for (const [k, c] of edges) {
    if (c !== 1) continue
    const u = Math.floor(k / n), v = k % n, x = (P[u * 3] + P[v * 3]) / 2, y = (P[u * 3 + 1] + P[v * 3 + 1]) / 2, z = (P[u * 3 + 2] + P[v * 3 + 2]) / 2
    if (y < H * 0.01) continue
    let buried = false; near(x, y, z, s => { if (!buried && stem[s] && find(s) !== find(u) && Math.hypot(piv[s * 3] - x, piv[s * 3 + 1] - y, piv[s * 3 + 2] - z) < rad[s] * 0.98) buried = true })
    if (buried) continue
    const l = Math.hypot(P[u * 3] - P[v * 3], P[u * 3 + 1] - P[v * 3 + 1], P[u * 3 + 2] - P[v * 3 + 2]); open += l; if (!openAt || y > openAt[1]) openAt = [x, y, z]
  }
  return { pieces: list.length, floating: floating.length, floatShare: floating.reduce((s, c) => s + c.verts, 0) / n, lowestFloat: floating.length ? Math.min(...floating.map(c => c.lo[1])) / H : 0, open: open / H, openAt: openAt && openAt[1] / H }
}

if (process.argv[1]?.endsWith('joins.mjs') && typeof a.field === 'string') {
  const { DETAILS, fieldSpecies } = await import('../src/ladder.js'), { PLANETS, worldOf } = await import('../src/index.js'), { tall, low } = fieldSpecies(worldOf(PLANETS[a.field])); let bad = 0, n = 0
  for (const s of [...tall, ...low]) for (const g of s.variants) for (const detail of DETAILS) { const j = joins(grow(g, { detail })); n++; if (j.floating) bad++; console.log(`${j.floating ? 'FLOATS' : 'ok    '} ${g.family.padEnd(18)} seed ${String(g.seed).padEnd(8)} detail ${detail}  ${j.floating ? `${j.floating} pieces (${(j.floatShare * 100).toFixed(1)}%)` : ''}`) }
  console.log(`${bad} of ${n} field variants float pieces`); process.exitCode = bad ? 1 : 0
} else if (process.argv[1]?.endsWith('joins.mjs')) {
  const ids = typeof a.family === 'string' ? a.family.split(',') : [...FAMILIES.keys()], seeds = +(a.seeds ?? 3), rows = []
  for (const family of ids) {
    const r = { family, floating: 0, seedsFloating: [], floatShare: 0, open: 0, seedsOpen: [] }
    for (let s = 0; s < seeds; s++) { const seed = 500 + s * 31, j = joins(grow({ family, seed }, { detail: +(a.detail ?? 0.3) })); if (j.floating) { r.seedsFloating.push(seed); r.floating = Math.max(r.floating, j.floating); r.floatShare = Math.max(r.floatShare, j.floatShare) } if (j.open > 0.5) { r.seedsOpen.push(seed); r.open = Math.max(r.open, j.open) } }
    rows.push(r)
  }
  rows.sort((p, q) => q.floating - p.floating || q.open - p.open)
  for (const r of rows) if (r.floating || r.open > 0.5 || a.all) console.log(`${r.family.padEnd(14)} ${r.floating ? `FLOATS ${String(r.floating).padStart(3)} pieces (${(r.floatShare * 100).toFixed(1)}% of it) seeds ${r.seedsFloating.join(' ')}` : ''.padEnd(48)} ${r.open > 0.5 ? `OPEN ${r.open.toFixed(1)}x height of edge, seeds ${r.seedsOpen.join(' ')}` : ''}`)
  console.log(`${rows.filter(r => r.floating).length} of ${rows.length} families float pieces; ${rows.filter(r => r.open > 0.5).length} show open edges`)
}
