// Where everything stands. Sites are drawn from the stone's own surface, by area, so every foot is on rock; then each kind takes the ones it
// likes: ledges, pockets in the joints, damp faces, the undersides of lips and arches, the bank. Kinds keep their distance, crowd where the
// ground is good and leave bare rock between, and thin out away from where you walk. The communities (ledge, pocket, runner, hanging root,
// floor) follow src/flora/*.rs of Ravine (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, (c) 2026 Diffusion Studio Inc.
import { clamp, cross, dot, norm, smooth } from '../core/math.js'
import { noise } from '../core/noise.js'

/** What each kind asks for: ny [from, to] which way the rock faces, y [from, to] height, n how many at quality 1, gap metres between them, size [from, to], damp how much it follows the wet patches, lean how far it turns from the rock's own direction to straight up, room how far it stays off the path at the least, far how many metres it keeps from where you walk: up close the plants of the library stand instead. */
export const HABITS = {
  coil: { ny: [-0.25, 1], y: [0.35, 10], n: 260, gap: 0.6, size: [0.45, 1.15], damp: 1, lean: 0.55 },
  ribs: { ny: [-0.1, 1], y: [0.5, 11], n: 100, gap: 0.95, size: [0.45, 1.2], damp: 0.7, lean: 0.6 },
  hand: { ny: [0, 1], y: [0.3, 10], n: 150, gap: 0.75, size: [0.5, 1.3], damp: 0.8, lean: 0.6 },
  chain: { room: 1.9, ny: [-1, 0.25], y: [1.6, 13], n: 260, gap: 0.36, size: [0.7, 2.4], damp: 0.6, lean: 1 },
  root: { ny: [-1, -0.25], y: [2.2, 13], n: 210, gap: 0.3, size: [0.8, 3.2], damp: 0, lean: 1 },
  hoops: { ny: [-0.6, 0.9], y: [6.2, 14], n: 210, gap: 0.8, size: [0.9, 2.1], damp: 0, lean: 0.35 },
  curl: { ny: [0.15, 1], y: [0.12, 9], n: 520, gap: 0.26, size: [0.45, 1.25], damp: 0.8, lean: 0.4 },
  peeper: { ny: [0, 1], y: [0.15, 8], n: 230, gap: 0.3, size: [0.5, 1.5], damp: 0.7, lean: 0.15 },
  screw: { ny: [0.35, 1], y: [0.02, 0.9], n: 120, gap: 0.35, size: [0.5, 1.2], damp: 0, lean: 1 },
  lure: { ny: [0.05, 1], y: [0.3, 7], n: 85, gap: 0.9, size: [0.4, 1.25], damp: 0.5, lean: 0.8 },
  gills: { ny: [-0.4, 0.35], y: [0.4, 9], n: 150, gap: 0.45, size: [0.5, 1.6], damp: 0.6, lean: 0, wall: true },
  cage: { room: 1.5, ny: [-1, -0.2], y: [2.4, 11], n: 80, gap: 0.8, size: [0.8, 1.9], damp: 0, lean: 1 },
  // the reef
  table: { ny: [0.3, 1], y: [-7, 12], n: 190, gap: 0.75, size: [0.6, 1.9], damp: 0.4, lean: 0.8, keep: 0, far: 6.5 },
  stag: { ny: [0.05, 1], y: [-7, 11], n: 230, gap: 0.55, size: [0.6, 1.5], damp: 0.6, lean: 0.5, keep: 0, far: 6.5 },
  fan: { ny: [-0.5, 0.6], y: [0.4, 12], n: 170, gap: 0.8, size: [0.6, 1.9], damp: 0.3, lean: 0.25, keep: 0, far: 6.5, across: true },
  tube: { ny: [-0.1, 1], y: [-7, 11], n: 120, gap: 0.9, size: [0.6, 1.6], damp: 0.5, lean: 0.6, keep: 0, far: 6.5 },
  anemone: { ny: [0, 1], y: [-7, 9], n: 150, gap: 0.6, size: [0.6, 1.5], damp: 0.8, lean: 0.35, keep: 0, far: 6.5 },
  kelp: { ny: [0.35, 1], y: [-7, 7], n: 90, gap: 0.7, size: [1.6, 4.6], damp: 0, lean: 1, keep: 0, far: 6.5 },
  whip: { ny: [-0.4, 0.8], y: [0.6, 12], n: 130, gap: 0.6, size: [0.7, 2], damp: 0, lean: 0.35, keep: 0 },
  feather: { ny: [-0.4, 1], y: [-7, 12], n: 300, gap: 0.38, size: [0.6, 1.4], damp: 0.7, lean: 0.3, keep: 0 },
  cup: { ny: [-1, 0.2], y: [0.4, 12], n: 260, gap: 0.35, size: [0.7, 1.5], damp: 0.6, lean: 0, keep: 0, far: 6.5 },
  plate: { ny: [-0.4, 0.4], y: [0.2, 12], n: 260, gap: 0.5, size: [0.6, 1.8], damp: 0.6, lean: 0, wall: true, keep: 0, far: 6.5 },
  soft: { ny: [-1, -0.3], y: [1.4, 13], n: 170, gap: 0.5, size: [0.6, 1.8], damp: 0.2, lean: 1, keep: 0, far: 6.5 },
  turf: { ny: [0, 1], y: [-7, 10], n: 800, gap: 0.2, size: [0.6, 1.6], damp: 0.6, lean: 0.3, keep: 0 },
}
/** The reef below a gorge: few of the small plants, and only shapes one can read. */
export const DEEP_HABITS = Object.fromEntries(Object.entries({ table: 0.35, fan: 0.4, tube: 0.4, kelp: 0.35, cup: 0.3, feather: 0.25, soft: 0.25 }).map(([k, n]) => [k, { ...HABITS[k], n: HABITS[k].n * n, far: 5 }]))
/** surfaceSites(mesh, rng, n) -> [{ p, n }]: points spread over a mesh by area. weight(p, n) 0..1 thins them. */
export function surfaceSites(m, rng, n, weight = null) {
  const T = m.index.length / 3, sum = new Float32Array(T), P = m.position, N = m.normal, I = m.index; let a = 0; const at = (i, k) => [0, 1, 2].map(c => k[i * 3 + c])
  for (let t = 0; t < T; t++) { const [p, q, r] = [at(I[t * 3], P), at(I[t * 3 + 1], P), at(I[t * 3 + 2], P)], c = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]); let w = Math.hypot(...c); if (weight) w *= weight(p, at(I[t * 3], N)); sum[t] = a += w }
  const out = []; for (let i = 0; i < n; i++) { const want = rng.next() * a; let lo = 0, hi = T - 1; while (lo < hi) { const m2 = lo + hi >> 1; if (sum[m2] < want) lo = m2 + 1; else hi = m2 } let u = rng.next(), v = rng.next(); if (u + v > 1) { u = 1 - u; v = 1 - v } const [p, q, r] = [0, 1, 2].map(k => I[lo * 3 + k]), mixed = A => [0, 1, 2].map(c => A[p * 3 + c] * (1 - u - v) + A[q * 3 + c] * u + A[r * 3 + c] * v); out.push({ p: mixed(P), n: norm(mixed(N)), t: lo, u, v }) } return out
}
/** Turn, size and place as a 4 x 4 matrix, column by column: y along `up`, z along `out`. */
export function matrixOf(p, up, out, s, stretch = 1) { const y = norm(up); let z = out.map((v, i) => v - y[i] * dot(out, y)); if (Math.hypot(...z) < 1e-3) z = Math.abs(y[0]) < 0.9 ? [1 - y[0] * y[0], -y[0] * y[1], -y[0] * y[2]] : [-y[2] * y[0], -y[2] * y[1], 1 - y[2] * y[2]]; z = norm(z); const x = cross(y, z); return [x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s * stretch, y[1] * s * stretch, y[2] * s * stretch, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1] }

/** nearestOf(points: x y z after x y z, { far }) -> (p) => how far the nearest of them is, up to `far` metres. */
export function nearestOf(P, far = 3) { const by = new Map(), key = (i, j, k) => (i + 512) + 1024 * ((j + 512) + 1024 * (k + 512)); for (let i = 0; i < P.length; i += 3) { const k = key(Math.floor(P[i] / far), Math.floor(P[i + 1] / far), Math.floor(P[i + 2] / far)); (by.get(k) ?? by.set(k, []).get(k)).push(i) } return p => { let d = far; const a = Math.floor(p[0] / far), b = Math.floor(p[1] / far), c = Math.floor(p[2] / far); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const o of by.get(key(a + i, b + j, c + k)) ?? []) d = Math.min(d, Math.hypot(p[0] - P[o], p[1] - P[o + 1], p[2] - P[o + 2])); return d } }
/** plantGorge(plan, rock, fillers, { quality }) -> [{ kind, mesh, matrices (16 each), tints (3 each), count }]. Same plan, same places. */
export function plantGorge(plan, rock, fillers, { quality = 1, habits = HABITS, around = [], flown = () => 9 } = {}) {
  const sets = [], taken = new Map(), mark = (k, p, gap) => { const q = p.map(v => Math.floor(v / gap)); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const l = taken.get(`${k}${q[0] + x},${q[1] + y},${q[2] + z}`); if (l && l.some(o => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < gap)) return false } const key = `${k}${q}`; taken.get(key)?.push(p) ?? taken.set(key, [p]); return true }
  // Nothing hangs in the line from where you stand to the falls.
  const V = plan.medium === 'air' ? [plan.axis(1.6) - plan.near * plan.W * 0.16, 1.75, 1.6] : null, inSight = p => { if (!V || p[2] > -2) return false; const t = (p[2] - 1.6) / (-plan.long + 0.6), x = V[0] + (plan.fallX - V[0]) * t; return Math.abs(p[0] - x) < 0.55 + 1.1 * t && p[1] > 1 && p[1] < 9 }
  // And nothing large stands right before the eye.
  const eyes = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map(s => { const z = plan.under ? plan.pools[0] - 1.2 + (plan.pools[1] + 2.2 - plan.pools[0]) * s : 1.6 + (-plan.long + 5.4) * s; return [plan.axis(z), 1.9 + (plan.medium === 'water' ? 1.4 : 0), z] }); eyes[0][0] -= plan.near * plan.W * 0.16
  // The big plants beside you keep their room, and the line from your eye to them stays open.
  const open = (p, s) => around.every(({ p: h, tall, wide }) => { const e = eyes[0], c = [h[0], h[1] + tall * 0.55, h[2]], d = c.map((v, i) => v - e[i]), t = clamp(d.reduce((a, v, i) => a + v * (p[i] + (i === 1 ? s * 0.5 : 0) - e[i]), 0) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(p[0] - h[0], p[2] - h[2]) > wide * 0.6 + s * 0.12 && Math.hypot(...d.map((v, i) => e[i] + v * t - p[i] - (i === 1 ? s * 0.5 : 0))) > 0.12 + s * 0.45 })
  // Near the path everything is dense; far down the gorge half of it is enough.
  const close = p => 0.5 + 0.5 * smooth(-22, -5, p[2])
  for (const [kind, meshes] of Object.entries(fillers)) {
    const h = habits[kind]; if (!h) continue; const r = plan.rng('place:' + kind), want = Math.round(h.n * quality * (plan.long + plan.back * 0.7) / 30), s0 = kind.length * 7.3 + kind.charCodeAt(0), lists = meshes.map(() => ({ matrices: [], tints: [] })); let got = 0
    const fits = (p, n) => { if (p[1] < h.y[0] || p[1] > h.y[1] || n[1] < h.ny[0] || n[1] > h.ny[1] || p[2] > plan.back + 1 || (plan.under && p[1] > plan.under - 0.2) || (h.keep !== 0 && inSight(p)) || (h.far && eyes.some(e => Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) < h.far))) return 0; const good = noise(p[0] * 0.42 + s0, p[1] * 0.42, p[2] * 0.42) + 0.5 * noise(p[0] * 1.3, p[1] * 1.3 + s0, p[2] * 1.3); return close(p) * smooth(-0.35, 0.45, good + (h.damp ? 0.1 : 0.2)) }
    for (const { p, n } of surfaceSites(rock, r, want * 5, fits)) {
      if (got >= want) break; if (plan.under && p[1] > plan.under - 0.15) continue; const s = h.size[0] + (h.size[1] - h.size[0]) * r.next() ** 1.5; if (!mark(kind, p, h.gap * (0.6 + 0.4 * s)) || (around.length && !open(p, s * meshes[0].size)) || (meshes[0].hangs ? [0, 0.35, 0.7, 1].some(t => flown([p[0], p[1] - t * s * meshes[0].size, p[2]]) < 0.85) : flown(p) < 0.4 + s * meshes[0].size * (plan.under ? 1.05 : 0.6)) || eyes.some(e => Math.hypot(e[0] - p[0], (e[1] - p[1]) * 0.8, e[2] - p[2]) < (h.room ?? 0.75) + s * meshes[0].size * 0.95)) continue
      const l = lists[got % lists.length], hang = meshes[0].hangs, ceiling = meshes[0].ceiling, a = r.range(0, 6.283), foot = p.map((v, i) => v - n[i] * 0.025); let up, out
      if (hang) { up = [r.range(-0.05, 0.05), 1, r.range(-0.05, 0.05)]; out = [n[0], 0, n[2]]; if (Math.hypot(...out) < 0.2) out = [Math.cos(a), 0, Math.sin(a)] } else if (ceiling) { up = [r.range(-0.15, 0.15) - n[0] * 0.4, 1, r.range(-0.15, 0.15) - n[2] * 0.4]; out = [Math.cos(a), 0, Math.sin(a)] } else if (h.wall) { up = [0, 1, 0]; out = n } else { up = norm(n.map((v, i) => v * (1 - h.lean) + (i === 1 ? h.lean : 0) + v * 0.12)); out = h.across ? norm([r.range(-0.3, 0.3), 0, 1]) : kind === 'hoops' ? norm([-(p[0] - plan.axis(p[2])), 0.15, r.range(-2, 2)]) : [Math.cos(a), 0, Math.sin(a)] }
      let stretch = 1; if (hang) { let free = 0.2; while (free < s * meshes[0].size + 0.3 && plan.sd(p[0] + n[0] * 0.15, p[1] - free, p[2] + n[2] * 0.15, false) > -0.12) free += 0.2; stretch = clamp(free / (s * meshes[0].size), 0.35, 1) } // it ends where it meets rock or the river
      l.matrices.push(...matrixOf(foot, up, out, s * (hang ? Math.min(1, 0.6 + 0.2 * s) : 1), hang ? s * stretch / Math.min(1, 0.6 + 0.2 * s) : 1)); const t = 0.8 + 0.4 * r.next(); l.tints.push(t * (0.94 + 0.12 * r.next()), t, t * (0.94 + 0.12 * r.next())); got++
    }
    meshes.forEach((mesh, i) => { if (lists[i].matrices.length) sets.push({ kind, mesh, matrices: Float32Array.from(lists[i].matrices), tints: Float32Array.from(lists[i].tints), count: lists[i].tints.length / 3 }) })
  }
  return sets
}
/** What glows in a planting, for the light grid: [{ p, rgb, power }]. */
export function lampsOf(plan, sets) { const out = []; for (const s of sets) { const c = plan.colours[s.mesh.glows]; if (!c) continue; for (let i = 0; i < s.count; i++) { const M = s.matrices, j = i * 16, down = s.mesh.hangs ? -0.8 : 0.45, z = s.mesh.kind === 'gills' ? 0.15 : 0; out.push({ p: [0, 1, 2].map(k => M[j + 12 + k] + M[j + 4 + k] * down + M[j + 8 + k] * z), rgb: c, power: { root: 0.5, lure: 0.75, gills: 0.45, cage: 1, coil: 0.35, ribs: 0.8, tube: 0.7, anemone: 0.5, cup: 0.45 }[s.kind] ?? 0.4 }) } } return out }
