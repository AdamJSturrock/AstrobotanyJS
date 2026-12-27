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

test('sound, facing outwards, in budget, standing on the ground, and the same size at every detail', () => {
  const bad = []
  for (const id of IDS) for (const seed of [FAMILIES.get(id).poster, 41]) {
    const hero = grow({ family: id, seed }, { detail: seed === 41 ? 0.45 : 1 }), size = [0, 1, 2].map(k => hero.max[k] - hero.min[k]); for (const b of inspect(hero)) bad.push(`${id} ${seed}: ${b}`)
    if (hero.triangles > 300000) bad.push(`${id} ${seed}: ${hero.triangles} triangles`); if (Math.abs(hero.min[1]) > hero.height * 0.12) bad.push(`${id} ${seed} is at ${hero.min[1] / hero.height}`)
    const back = backs(hero); if (back > 0.03) bad.push(`${id} ${seed}: ${(back * 100).toFixed(1)}% of it shows its back`)
    const m = grow({ family: id, seed }, { detail: 0.2 }); for (const b of inspect(m)) bad.push(`${id} ${seed} at 0.2: ${b}`); if (m.triangles > 75000) bad.push(`${id} ${seed} at 0.2: ${m.triangles}`)
    for (let k = 0; k < 3; k++) if (Math.abs(m.max[k] - m.min[k] - size[k]) > 0.12 * Math.max(...size)) bad.push(`${id} ${seed} at 0.2 changes size`)
  }
  assert.deepEqual(bad, [])
})

test('the same shell every time, every dial does something, and it does not sway but carries light', () => {
  const bad = []
  for (const id of IDS) {
    const g = resolve(poster(id)), a = grow(g, { detail: 0.2 }), b = grow(g, { detail: 0.2 }); assert.deepEqual(a.position, b.position, id); assert.deepEqual(a.ink, b.ink, id)
    const G = genesOf(FAMILIES.get(id)), at = (k, v) => { const m = grow({ ...g, genes: { ...g.genes, [k]: v } }, { detail: 0.05 }); return [m.count, sum(m.position), sum(m.ink), sum(m.glow), sum(m.skin)].join() }
    for (const [k, r] of Object.entries(FAMILIES.get(id).genes)) if (r.length === 5 && at(k, G[k].min) === at(k, G[k].max)) bad.push(`${id}.${k} does nothing`)
    if (!a.glow.some((x, i) => i % 4 === 3 && x > 50)) bad.push(`${id} has no light`)
    const q = pose(a, { time: 2.7 }); let far = 0; for (let i = 0; i < q.length; i++) far = Math.max(far, Math.abs(q[i] - a.position[i])); if (far > a.height * (id === 'shfan' || id === 'shtidebowl' ? 0.08 : 1e-3)) bad.push(`${id} moves ${far / a.height}`)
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
