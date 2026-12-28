import { LIVE } from '../src/moves-live.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, genesOf, grow, HABITATS, pose, resolve, shellScatter, splice, tagsOf, tideLine, worldOf, PLANETS } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { PlantMesh } from '../src/core/mesh.js'
import { Rng } from '../src/core/rng.js'
import { grid, MOUTHS, Shell, whorls } from '../src/parts/shell-core.js'
import { cords, drops, flames, fronts, lace, script, tents, zigzag } from '../src/parts/shell-pigment.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const IDS = [...FAMILIES.values()].filter(f => f.habitat === 'shell').map(f => f.id), sum = a => a.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0), poster = id => ({ family: id, seed: FAMILIES.get(id).poster })

/** Share of the pixels that show the back of a solid triangle, from four sides: what a graphics card would leave out. */
function backs(m, N = 130) {
  let back = 0, all = 0; const P = m.position, I = m.index, mid = [0, 1, 2].map(k => (m.min[k] + m.max[k]) / 2), R = Math.hypot(...[0, 1, 2].map(k => m.max[k] - m.min[k])) / 2
  for (const yaw of [0, 1.57, 3.14, 4.7]) {
    const c = Math.cos(yaw), s = Math.sin(yaw), Z = new Float32Array(N * N).fill(-1e9), F = new Int8Array(N * N), V = i => { const x = P[i * 3] - mid[0], y = P[i * 3 + 1] - mid[1], z = P[i * 3 + 2] - mid[2], a = x * c - z * s, b = x * s + z * c; return [(a / R + 1) * N / 2, (y * 0.95 - b * 0.3) / R * N / 2 + N / 2, b * 0.95 + y * 0.3] }
    for (let t = 0; t < m.solidCount + (m.thinCount ?? 0); t += 3) {
      const A = V(I[t]), B = V(I[t + 1]), C = V(I[t + 2]), ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-9) continue
      for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))), y1 = Math.min(N - 1, Math.max(A[1], B[1], C[1])); y <= y1; y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))), x1 = Math.min(N - 1, Math.max(A[0], B[0], C[0])); x <= x1; x++) { const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / ar, v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = A[2] * u + B[2] * v + C[2] * w, k = y * N + x; if (z > Z[k]) { Z[k] = z; F[k] = t >= m.solidCount || ar > 0 ? 1 : -1 } }
    }
    for (const f of F) { if (f) all++; if (f < 0) back++ }
  }
  return back / all
}

test('the shells are registered as late, on their own shelf, tagged and told about', () => {
  assert.ok(IDS.length >= 24, `${IDS.length} kinds`); assert.equal(HABITATS.shell, 'Shells')
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(id.startsWith('sh') && f.late && f.about && f.echo && f.poster && f.nouns.length >= 4, id); assert.ok(tagsOf(id).length, `${id} has no tag`); assert.ok(f.genes.nacre && f.genes.glow, id); for (const [k, v] of Object.entries(f)) assert.notEqual(v, undefined, `${id}.${k}`) }
  assert.ok(!drawn().some(id => FAMILIES.get(id).habitat === 'shell')); for (const p of Object.values(PLANETS)) assert.ok(!IDS.some(id => worldOf(p).families.has(id)))
})

test('a spiral widens by the same factor every turn and slides along its axis (Raup)', () => {
  const s = whorls({ turns: 4, grow: 2, drop: 1.5, off: 0.9, mouth: MOUTHS.round(), nt: 40, nv: 12 }), a = s.at(1, 0.5), b = s.at(0.75, 0.5)
  const r = p => Math.hypot(p[0], p[2]); assert.ok(Math.abs(r(a.p) / r(b.p) - 2) < 1e-6 && Math.abs(a.p[1] / b.p[1] - 2) < 1e-6); assert.ok(a.n[0] > 0.8, 'its outside looks outwards')
  assert.ok(s.P.every(Number.isFinite)); let inside = 0; for (let i = 2; i < s.Q.length; i += 3) if (s.Q[i] >= 1) inside++; assert.ok(inside > 50, 'no inside to look at')
})

test('colour is cut into the mesh: every triangle is one side of the line, and the cut leaves no gap', () => {
  const m = new PlantMesh(), ctx = { mesh: m, detail: 1, height: 1 }, S = new Shell(ctx, m), f = (u, v) => Math.hypot(u - 0.5, v - 0.5) - 0.237
  S.add(grid(12, 12, (u, v) => [v, u, 0]), q => m.ink(q.tone & 1 ? [1, 0, 0] : [0, 0, 1], 1), { fields: [f] }); S.stand({ sunk: 0, wide: 0 }).write()
  const red = i => m.inkA[i * 4] > 0.5; let area = 0, blue = 0
  for (let t = 0; t < m.solid.length; t += 3) { const [a, b, c] = m.solid.slice(t, t + 3); if (a === b) continue; assert.ok(red(a) === red(b) && red(b) === red(c), 'a triangle of two colours'); const P = m.posA, w = Math.abs((P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3] - P[a * 3])) / 2; area += w; if (!red(a)) blue += w }
  assert.ok(Math.abs(area - 1) < 1e-6, `area ${area}`); assert.ok(Math.abs(blue - Math.PI * 0.237 ** 2) < 0.012, `the spot is ${blue}`)
})

test('every pattern has both colours, repeats for a seed and differs between seeds', () => {
  for (const [name, make] of Object.entries({ fronts, tents, zigzag, flames, cords, lace, drops, script })) {
    const read = seed => { const f = make(new Rng(seed)); return Array.from({ length: 900 }, (_, i) => f((i % 30 + 0.5) / 30, (Math.floor(i / 30) + 0.5) / 30)) }, a = read(1), b = read(2), on = a.filter(x => x > 0).length / a.length
    assert.ok(a.every(Number.isFinite) && on > 0.02 && on < 0.98, `${name}: ${on}`); assert.deepEqual(a, read(1), name); assert.ok(a.filter((x, i) => x > 0 !== b[i] > 0).length > 20, `${name} is always the same`)
  }
})

/** The outline from the front, fitted to a square: 1 where there is shell. Long side to long side, so a small one and a large one compare by shape. */
function outline(m, N = 44) {
  const P = m.position, I = m.index, M = new Uint8Array(N * N), at = i => [P[i * 3], P[i * 3 + 1] * 0.987 - P[i * 3 + 2] * 0.16]; let lo = [1e9, 1e9], hi = [-1e9, -1e9]
  for (let i = 0; i < m.count; i++) { const p = at(i); for (const k of [0, 1]) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]) } }
  const S = (N - 1) / Math.max(hi[0] - lo[0], hi[1] - lo[1]), V = i => { const p = at(i); return [(p[0] - (lo[0] + hi[0]) / 2) * S + N / 2, (p[1] - (lo[1] + hi[1]) / 2) * S + N / 2] }
  for (let t = 0; t < I.length; t += 3) { const A = V(I[t]), B = V(I[t + 1]), C = V(I[t + 2]), ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); M[Math.floor(A[1]) * N + Math.floor(A[0])] = 1; if (Math.abs(ar) < 1e-9) continue; for (let y = Math.ceil(Math.min(A[1], B[1], C[1])); y <= Math.max(A[1], B[1], C[1]); y++) for (let x = Math.ceil(Math.min(A[0], B[0], C[0])); x <= Math.max(A[0], B[0], C[0]); x++) { const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / ar, v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / ar; if (u >= 0 && v >= 0 && u + v <= 1) M[y * N + x] = 1 } }
  return M
}
const alike = (a, b) => { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; any += a[i] | b[i] } return both / any }

test('eight neighbouring seeds of every kind can be told apart by outline alone', () => {
  const bad = [], all = []
  for (const id of IDS) {
    const f = FAMILIES.get(id), N = f.build.habits.length; if (N < 5) bad.push(`${id} has only ${N} habits`); assert.equal(new Set(f.build.habits).size, N, id)
    const L = Array.from({ length: 8 }, (_, i) => outline(grow({ family: id, seed: f.poster + i }, { detail: 0.08 }))), pairs = []
    for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) { const k = alike(L[i], L[j]); pairs.push(k); if (k > 0.9 && (i - j) % N) bad.push(`${id}: seeds +${j} and +${i} share ${(k * 100).toFixed(0)}% of their outline`) }
    pairs.sort((a, b) => a - b); all.push(pairs[14]); if (pairs[14] > 0.72) bad.push(`${id}: two of its seeds share ${(pairs[14] * 100).toFixed(0)}% of their outline as a rule`)
  }
  assert.deepEqual(bad, []); console.log('# outline shared by two seeds of a kind, median:', all.map((k, i) => `${IDS[i]} ${(k * 100).toFixed(0)}%`).join(', '))
})

test('they differ in size and in what they are made of, and both can be asked for', () => {
  const g = id => ({ family: id, seed: FAMILIES.get(id).poster }), one = grow({ ...g('shconch') }, { detail: 0.1 }), wide = m => Math.max(...[0, 1, 2].map(k => m.max[k] - m.min[k]))
  for (let k = 1; k <= 7; k++) { const m = grow({ ...g('shconch'), genes: { stuff: k } }, { detail: 0.1 }); assert.deepEqual(m.position, one.position, `matter ${k} moved the shell`); assert.notEqual([sum(m.ink), sum(m.skin), sum(m.glow), m.solidCount].join(), [sum(one.ink), sum(one.skin), sum(one.glow), one.solidCount].join(), `matter ${k} changes nothing`) }
  const h = grow({ ...g('shconch'), genes: { habit: 2 } }, { detail: 0.1 }); assert.notDeepEqual(h.position, one.position); assert.deepEqual(grow({ ...g('shconch'), genes: { habit: 1 } }, { detail: 0.1 }).position, one.position)
  for (const id of IDS) { const s = Array.from({ length: 24 }, (_, i) => { const G = { family: id, seed: 200 + i, height: 1 }; return wide(grow(G, { detail: 0.03 })) }); assert.ok(Math.max(...s) > Math.min(...s) * 1.6, `${id}: from ${Math.min(...s)} to ${Math.max(...s)}`) }
})

test('sound, facing outwards, in budget, standing on the ground, and the same size at every detail', () => {
  const bad = [], size = m => [0, 1, 2].map(k => m.max[k] - m.min[k])
  const look = (id, seed, detail, most, back) => {
    const m = grow({ family: id, seed }, { detail }), n = `${id} ${seed} at ${detail}`; for (const b of inspect(m)) bad.push(`${n}: ${b}`); if (m.triangles > most) bad.push(`${n}: ${m.triangles} triangles`); if (m.min[1] < -m.height * 0.16 || m.min[1] > m.height * 0.03) bad.push(`${n} is at ${(m.min[1] / m.height).toFixed(2)}`)
    if (back) { const k = backs(m); if (k > back) bad.push(`${n}: ${(k * 100).toFixed(1)}% of it shows its back`) } return m
  }
  for (const id of IDS) {
    const f = FAMILIES.get(id), hero = look(id, f.poster, 1, 300000, 0.03), far = look(id, f.poster, 0.2, 75000), s = size(hero); size(far).forEach((w, k) => { if (Math.abs(w - s[k]) > 0.12 * Math.max(...s)) bad.push(`${id} at 0.2 changes size`) })
    for (let i = 1; i < f.build.habits.length; i++) { const a = size(look(id, f.poster + i, 0.4, 230000, 0.09)), b = size(look(id, f.poster + i, 0.2, 90000)); b.forEach((w, k) => { if (Math.abs(w - a[k]) > 0.2 * Math.max(...a)) bad.push(`${id} +${i} at 0.2 changes size`) }) }
  }
  assert.deepEqual(bad, [])
})

test('the same shell every time, every dial does something, it carries light, and it moves no more than the movement of its own', () => {
  const bad = []
  for (const id of IDS) {
    const g = resolve(poster(id)), a = grow(g, { detail: 0.2 }), b = grow(g, { detail: 0.2 }); assert.deepEqual(a.position, b.position, id); assert.deepEqual(a.ink, b.ink, id)
    const G = genesOf(FAMILIES.get(id)), at = (k, v) => { const m = grow({ ...g, genes: { ...g.genes, [k]: v } }, { detail: 0.05 }); return [m.count, sum(m.position), sum(m.ink), sum(m.glow), sum(m.skin)].join() }
    for (const [k, r] of Object.entries(FAMILIES.get(id).genes)) if (r.length === 5 && at(k, G[k].min) === at(k, G[k].max)) bad.push(`${id}.${k} does nothing`)
    if (!a.glow.some((x, i) => i % 4 === 3 && x > 50)) bad.push(`${id} has no light`)
    const q = pose(a, { time: 2.7 }); let far = 0; for (let i = 0; i < q.length; i++) far = Math.max(far, Math.abs(q[i] - a.position[i])); if (far > a.height * (LIVE[id] ? 0.06 : id === 'shfan' || id === 'shtidebowl' ? 0.08 : 1e-3)) bad.push(`${id} moves ${far / a.height}`)
    const winter = pose(a, { time: 0, season: 3 }), summer = pose(a, { time: 0, season: 1 }); let shut = 0; for (let i = 0; i < winter.length; i++) shut = Math.max(shut, Math.abs(winter[i] - summer[i])); if (shut > a.height * 0.01) bad.push(`${id} closes in winter`)
  }
  assert.deepEqual(bad, [])
})

test('sawn, bred and blended like any plant', () => {
  const bad = []; for (const id of IDS) { const s = grow(poster(id), { detail: 0.2, saw: { share: 0.4, angle: 0.25 } }); if (!s.position.every(Number.isFinite) || !s.count) bad.push(id) } assert.deepEqual(bad, [])
  const m = grow(splice(resolve(poster('shconch')), resolve({ family: 'starbloom', seed: 9 }), 12), { detail: 0.2 }); assert.ok(m.count > 100 && m.position.every(Number.isFinite))
  assert.ok(joins(grow(poster('shconch'), { detail: 0.2 })).floating === 0)
})

test('light shells for a beach: under 400 triangles, every kind, lying on the ground', () => {
  for (const id of IDS) { const m = shellScatter(id, { size: 0.08 }), w = [0, 1, 2].map(k => m.max[k] - m.min[k]); assert.ok(m.triangles < 400 && m.triangles > 60, `${id}: ${m.triangles}`); assert.ok(Math.max(...w) < 0.13 && Math.max(...w) > 0.05, `${id} is ${w}`); assert.ok(m.min[1] > -0.02 && m.min[1] < 0.001, id) }
  assert.deepEqual(shellScatter('shfan').position, shellScatter('shfan').position); assert.throws(() => shellScatter({ family: 'starbloom', seed: 1 }), /not a shell/)
})

test('the tide leaves a line: inside its strip, in drifts, on the slope, the same for a seed', () => {
  const slope = (x, z) => -0.2 * z, a = tideLine({ seed: 3, length: 12, width: 1, count: 200, height: slope }), all = a.flatMap(o => o.matrices); assert.equal(all.length, 200); assert.deepEqual(a, tideLine({ seed: 3, length: 12, width: 1, count: 200, height: slope }))
  for (const M of all) { assert.ok(Math.abs(M[12]) <= 6 && Math.abs(M[14]) < 3); assert.ok(Math.abs(M[13] - slope(M[12], M[14])) < 1e-9); const k = Math.hypot(M[4], M[5], M[6]); assert.ok(Math.abs(M[6] / k - 0.196) < 0.01, 'stands off the slope'); assert.ok(Math.abs(M[0] * M[4] + M[1] * M[5] + M[2] * M[6]) < 1e-9) }
})
