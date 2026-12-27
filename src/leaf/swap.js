// Gives any plant other leaves: finds the leaves a finished body carries, reads where each grows, how long it is and how it swings,
// takes them out and writes a leaf from the library in each place. A plant without leaves stays as it is.
import { add, clamp, cross, dot, len, mad, mul, norm, perp, sub } from '../core/math.js'
import { riseFlags, ROLE } from '../motion.js'
import { leafPrint, lookOf, lookOfPlant, stamp } from './leaf.js'
import { wantedLeaf } from './match.js'

const STRIDE = { pos: 3, nor: 3, ink: 4, glow: 4, skin: 4, bind: 4, root: 7, hyp: 5 }

/** Leaves of a body: [{ verts, base, y, z, size, wide, bind, sway, along, phase }]. roles: what finish() made of every vertex. */
export function findLeaves(m, roles, wanted = r => r === ROLE.LEAF) {
  const n = m.n, up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, P = m.posA, R = m.rootA, B = m.bindA, S = m.skinA, used = new Uint8Array(n)
  const lists = [m.veil, m.solid, m.clear]; for (const L of lists) for (let t = 0; t < L.length; t += 3) { const a = L[t], b = L[t + 1], c = L[t + 2]; if (!wanted(roles[a], L)) continue; used[a] = used[b] = used[c] = 1; const r = find(a); up[find(b)] = r; up[find(c)] = r }
  const comps = new Map(); for (let i = 0; i < n; i++) if (used[i]) { const r = find(i); let c = comps.get(r); if (!c) comps.set(r, c = { verts: [], n: [0, 0, 0], area: 0 }); c.verts.push(i) }
  for (const L of lists) for (let t = 0; t < L.length; t += 3) { const a = L[t], b = L[t + 1], c = L[t + 2]; if (!used[a] || !wanted(roles[a], L)) continue; const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = p(a), k = comps.get(find(a)), q = cross(sub(p(b), A), sub(p(c), A)); k.n = add(k.n, q); k.area += len(q) }
  // Pieces that share a pivot are one leaf (a blade and its stalk, leaflets on a rib), unless several start at the pivot itself: a whorl.
  const by = new Map(); for (const c of comps.values()) {
    const v = c.verts[0], j = v * 7; c.part = !!R[j + 6]; c.pivot = [R[j], R[j + 1], R[j + 2]]; let low = c.verts[0]; if (!c.part) for (const i of c.verts) if (B[i * 4] < B[low * 4]) low = i; c.o = c.part ? c.pivot : [P[low * 3], P[low * 3 + 1], P[low * 3 + 2]]; c.root = low
    let far = 0, near = Infinity; c.far = c.o; for (const i of c.verts) { const d = Math.hypot(P[i * 3] - c.o[0], P[i * 3 + 1] - c.o[1], P[i * 3 + 2] - c.o[2]); if (d > far) { far = d; c.far = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] } near = Math.min(near, d) } c.L = far; c.near = near
    const key = c.part ? [...c.pivot, R[j + 3], R[j + 4]].map(x => x.toFixed(4)).join() : 'c' + v; let g = by.get(key); if (!g) by.set(key, g = []); g.push(c)
  }
  const out = []
  for (const g of by.values()) {
    const L = Math.max(...g.map(c => c.L)), own = g.filter(c => c.near < c.L * 0.2 && c.L > L * 0.5), sets = own.length > 1 ? own.map(c => [c]) : [g]
    if (own.length > 1) for (const c of g) if (!own.includes(c)) { let best = 0; own.forEach((o, i) => { if (dot(norm(sub(o.far, o.o)), norm(sub(c.far, c.o))) > dot(norm(sub(own[best].far, own[best].o)), norm(sub(c.far, c.o)))) best = i }); sets[best].push(c) }
    for (const s of sets) {
      const verts = s.flatMap(c => c.verts), main = s.reduce((a, c) => c.L > a.L ? c : a, s[0]), base = main.o; if (verts.length < 3 || !(main.L > 0)) continue
      let mid = [0, 0, 0], nor = [0, 0, 0], a0 = 1, a1 = 0, sway = 0; for (const i of verts) { mid = add(mid, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); a0 = Math.min(a0, S[i * 4 + 3]); a1 = Math.max(a1, S[i * 4 + 3]); sway = Math.max(sway, B[i * 4 + 2]) } mid = mul(mid, 1 / verts.length); for (const c of s) nor = add(nor, c.n)
      const off = sub(mid, base); if (len(off) < main.L * 0.16) continue // a cap or a collar sits round its pivot: not a leaf
      const y = norm(add(norm(off), norm(sub(main.far, base)))), e = perp(y), f = cross(y, e); let xx = 0, xz = 0, zz = 0; for (const i of verts) { const d = [P[i * 3] - mid[0], P[i * 3 + 1] - mid[1], P[i * 3 + 2] - mid[2]], u = dot(d, e), w = dot(d, f); xx += u * u; xz += u * w; zz += w * w }
      // The widest and the thinnest way across it: a leaf is flat, a bell, a bottle or a bead is not.
      const t = Math.atan2(2 * xz, xx - zz) / 2, big = xx * Math.cos(t) ** 2 + 2 * xz * Math.cos(t) * Math.sin(t) + zz * Math.sin(t) ** 2, small = xx + zz - big; if (small > big * 0.3 && len(nor) < s.reduce((a, c) => a + c.area, 0) * 0.45) continue
      let z = norm(sub(mul(f, Math.cos(t)), mul(e, Math.sin(t)))); if (z[1] * 1.2 + (z[0] * base[0] + z[2] * base[2]) / (Math.hypot(base[0], base[2]) + 1e-6) * 0.5 < 0) z = mul(z, -1)
      const x = cross(y, z); let wide = 0; for (const i of verts) wide = Math.max(wide, Math.abs((P[i * 3] - base[0]) * x[0] + (P[i * 3 + 1] - base[1]) * x[1] + (P[i * 3 + 2] - base[2]) * x[2]))
      const v = main.root; out.push({ verts, base, x, y, z, size: main.L, wide: wide * 2 / main.L, bind: [B[v * 4], B[v * 4 + 1]], sway, along: [a0, Math.max(a1, a0 + 0.02)], phase: B[v * 4 + 3], part: main.part, axis: [R[v * 7 + 3], R[v * 7 + 4], R[v * 7 + 5]] })
    }
  }
  return out
}

/** Takes vertices out of a mesh, and every triangle that uses them. */
function drop(m, gone) {
  const to = new Int32Array(m.n).fill(-1), n0 = m.n; let n = 0; for (let i = 0; i < n0; i++) if (!gone[i]) { if (n !== i) { for (const k in STRIDE) { const A = m[k + 'A'], w = STRIDE[k]; for (let c = 0; c < w; c++) A[n * w + c] = A[i * w + c] } m.roleA[n] = m.roleA[i] } to[i] = n++ }
  for (const k of ['solid', 'veil', 'clear']) { const L = m[k]; let w = 0; for (let t = 0; t < L.length; t += 3) if (to[L[t]] >= 0 && to[L[t + 1]] >= 0 && to[L[t + 2]] >= 0) { L[w++] = to[L[t]]; L[w++] = to[L[t + 1]]; L[w++] = to[L[t + 2]] } L.length = w }
  const place = Int32Array.from({ length: n0 + 1 }, () => 0); for (let i = 0; i < n0; i++) place[i + 1] = place[i] + (gone[i] ? 0 : 1); for (const list of [m.rootMeta, m.fallMeta]) for (const r of list) { r.from = place[Math.min(n0, r.from)]; r.to = place[Math.min(n0, r.to)] }
  m.roleA.fill(-1, n, n0); m.hypA.fill(0, n * 5, n0 * 5); m.n = n
}

const LEVEL_TRIS = [90000, 260000]
/** grow() calls this when a genome names a leaf. Returns { id, count, level }, or null when the plant has no leaves to swap. */
export function swapLeaves(ctx, m) {
  const want = wantedLeaf(ctx.genome); if (!want) return null
  // The mesh itself decides what is a leaf: finish it once to read the roles, then put back what finishing settles.
  const keep = ['rootA', 'bindA', 'skinA'].map(k => m[k].slice()), d = m.finish(); ['rootA', 'bindA', 'skinA'].forEach((k, i) => m[k].set(keep[i])); const roles = new Uint8Array(m.n); for (let i = 0; i < m.n; i++) roles[i] = riseFlags(d.rise[i * 4 + 3]).role
  const H = ctx.height, big = l => l.size > H * 0.004; let found = findLeaves(m, roles).filter(big)
  // A rosette or a palm crown is made of leaves the mesh reads as a head: with no other leaves about, those are the ones meant.
  if (!found.length) { found = findLeaves(m, roles, (r, list) => r === ROLE.FLOWER || (r === ROLE.STEM && list === m.veil)).filter(big); if (found.length < 3) found = [] } if (!found.length) return { id: want.spec.id ?? 'custom', count: 0, level: 0 }
  const { spec } = want, look = want.colours === 'own' ? lookOf(spec.colors) : lookOfPlant(ctx.pal), N = found.length, room = ctx.detail >= 0.9 ? LEVEL_TRIS[1] : LEVEL_TRIS[0] * Math.max(0.1, ctx.detail)
  let level = ctx.detail >= 0.9 && N <= 16 ? 0 : ctx.detail >= 0.3 ? 1 : 2; while (level < 3 && leafPrint(spec, { level, look }).triangles * N > room) level++
  const gone = new Uint8Array(m.n); for (const l of found) for (const i of l.verts) gone[i] = 1
  drop(m, gone)
  const q0 = leafPrint(spec, { level, look }); let w0 = 0, y1 = 0.3; for (let i = 0; i < q0.n; i++) { w0 = Math.max(w0, Math.abs(q0.pos[i * 3])); y1 = Math.max(y1, q0.pos[i * 3 + 1]) }
  const rng = ctx.fork('leafswap').rng
  for (const l of found) {
    const v = rng.int(0, 2), fit = clamp((l.wide / (w0 * 2 / y1)) ** 0.4, 0.62, 1.5), size = l.size / y1 * fit * want.size * rng.range(0.9, 1.1), top = l.base[1] / H, age = level < 3 && top > 0.75 && rng.chance(0.3) ? -0.6 : 0
    m.bind(l.bind[0], l.bind[1]); const from = stamp(m, { o: l.base, x: l.x, y: l.y, z: l.z }, size, leafPrint(spec, { level, variant: v, look, age }), { lit: ctx.lit, sway: l.sway, phase: l.phase, along0: l.along[0], along1: l.along[1], tint: rng.range(0.9, 1.08) }); m.markRole(from, ROLE.LEAF)
  }
  m.at().flex(0).glow(); return { id: spec.id ?? 'custom', count: N, level }
}
