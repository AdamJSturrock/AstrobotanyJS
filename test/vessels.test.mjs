// What dishes are served on: every kind and seed sound, whole, on the table, and with facts that agree with the mesh. VESSELS_ALL=1 looks at
// eight seeds of every kind instead of two, and at the finest detail; VESSELS_KINDS=lily,cap looks at those kinds only.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/index.js'
import { growTool, growVessel, resolveVessel, toolFor, TOOLS, VESSELS, vesselFacts } from '../src/kitchen/vessels.js'
import { loose } from '../tools/variety.mjs'

const some = process.env.VESSELS_KINDS?.split(','), KINDS = VESSELS.filter(k => !some || some.includes(k.id)), all = !!process.env.VESSELS_ALL, seeds = i => all ? [1, 2, 3, 4, 5, 6, 7, 8] : [1 + i % 8, 1 + (i + 3) % 8], hold = ['liquid', 'moist', 'dry']
/** Height of the mesh over a spot that is nearest to y. */
function near(d, x, z, y) { const P = d.position, I = d.index; let best = Infinity; for (let q = 0; q < I.length; q += 3) { const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3, ar = (P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a]); if (Math.abs(ar) < 1e-12) continue; const u = ((P[b] - x) * (P[c + 2] - z) - (P[b + 2] - z) * (P[c] - x)) / ar, v = ((P[c] - x) * (P[a + 2] - z) - (P[c + 2] - z) * (P[a] - x)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; best = Math.min(best, Math.abs(P[a + 1] * u + P[b + 1] * v + P[c + 1] * w - y)) } return best }

test('at least 20 kinds, each a plain record a chooser can read', () => {
  assert.ok(VESSELS.length >= 20); assert.equal(new Set(VESSELS.map(k => k.id)).size, VESSELS.length)
  for (const k of VESSELS) { assert.ok(k.name && k.about && k.suits.length, k.id); assert.ok(hold.includes(k.holds), k.id); assert.deepEqual(JSON.parse(JSON.stringify(k)), k) }
})
test('a vessel is plain JSON, the same seed gives the same one, and it can be asked for by what it must do', () => {
  for (const k of VESSELS) { const v = resolveVessel({ kind: k.id, seed: 4 }); assert.deepEqual(JSON.parse(JSON.stringify(v)), v); assert.deepEqual(resolveVessel(v), v) }
  for (let seed = 1; seed < 40; seed++) { const byId = id => VESSELS.find(k => k.id === id); assert.equal(byId(resolveVessel({ seed, liquid: true }).id).holds, 'liquid'); assert.ok(byId(resolveVessel({ seed, suits: 'sushi' }).id).suits.includes('sushi')); assert.ok(byId(resolveVessel({ seed, slots: 3 }).id).slots[1] >= 3) }
  const a = growVessel({ kind: 'lily', seed: 2 }, { detail: 0.2 }), b = growVessel({ kind: 'lily', seed: 2 }, { detail: 0.2 }); assert.deepEqual(a.position, b.position); assert.deepEqual(a.ink, b.ink)
  assert.throws(() => resolveVessel({ kind: 'bucket' }), /No vessel/)
})
test('sound numbers, light, on the table and nothing under it, in one piece', () => {
  KINDS.forEach((k, i) => { for (const seed of seeds(i)) for (const detail of all ? [0.35, 1] : [0.35]) {
    const d = growVessel({ kind: k.id, seed }, { detail }), at = `${k.id} ${seed} at ${detail}`
    for (const n of ['position', 'normal', 'ink', 'glow']) for (const v of d[n]) if (!Number.isFinite(v)) assert.fail(`${at}: a ${n} is not a number`)
    for (const v of d.index) if (v >= d.count) assert.fail(`${at}: an index points nowhere`)
    assert.ok(d.triangles > 1000 && d.triangles < (detail < 1 ? 45e3 : 110e3), `${at} has ${d.triangles} triangles`); assert.ok(d.min[1] >= 0 && d.min[1] < 0.004, `${at} stands at ${d.min[1]}`)
    if (detail < 1) { const l = loose(d); assert.ok(l.share < 0.012, `${at}: ${l.floating} loose pieces, ${(l.share * 100).toFixed(1)}%`) }
  } })
})
test('the facts are those of the mesh: where a thing rests, there is something to rest on', () => {
  KINDS.forEach((k, i) => { for (const seed of seeds(i)) {
    const d = growVessel({ kind: k.id, seed }, { detail: 0.5 }), f = d.vessel, at = `${k.id} ${seed}`; assert.ok(f.life && f.serves >= 1, at); assert.equal(f.liquid, f.fill !== null, `${at}: liquid and fill disagree`)
    if (f.fill !== null) assert.ok(f.fill > f.floor && f.fill < f.rim, `${at}: poured to ${f.fill} between ${f.floor} and ${f.rim}`)
    const [x, z] = f.focus, h = f.heightAt(x, z); if (f.R) { assert.ok(Number.isFinite(h), `${at}: nothing under the main place`); assert.ok(near(d, x, z, h) < 0.004, `${at}: the mesh is ${near(d, x, z, h).toFixed(4)} m from what the facts say`) }
    for (const s of f.slots) { assert.ok(s.id && s.kind && s.at.length === 3 && s.r > 0, `${at} ${s.id}`); if (s.kind === 'spike') { assert.equal(s.to.length, 3); continue } if (s.heightAt) { const y = s.heightAt(s.at[0], s.at[2]); assert.ok(Math.abs(y - s.at[1]) < 0.004 && near(d, s.at[0], s.at[2], y) < 0.004, `${at} ${s.id} rests on nothing`) } }
  } })
})
test('vesselFacts needs no mesh and says the same', () => { const f = vesselFacts({ kind: 'bento', seed: 3 }), g = growVessel({ kind: 'bento', seed: 3 }, { detail: 0.1 }).vessel; assert.equal(f.slots.length, g.slots.length); assert.equal(f.heightAt(...f.focus), g.heightAt(...g.focus)) })
test('tools: ten kinds, along x, with a grip and a tip', () => {
  assert.equal(TOOLS.length, 10); for (const t of TOOLS.filter(t => !some || some.includes(t.id))) for (const seed of all ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2]) { const d = growTool({ kind: t.id, seed }, { detail: 0.4 }), l = loose(d); for (const v of d.position) assert.ok(Number.isFinite(v), t.id); assert.ok(l.share < 0.012, `${t.id} ${seed}: loose ${(l.share * 100).toFixed(1)}%`); assert.ok(d.min[1] >= 0 && d.triangles < 40e3, `${t.id} ${d.triangles}`); assert.ok(Math.abs(d.max[0] - d.min[0] - 0) < t.length * 1.25 && d.max[0] - d.min[0] > t.length * 0.7, `${t.id} ${seed} is ${(d.max[0] - d.min[0]).toFixed(3)} long`); assert.equal(d.tool.hold.length, 3); assert.equal(d.tool.tip.length, 3) }
  for (const k of KINDS) assert.ok(TOOLS.some(t => t.id === toolFor(vesselFacts({ kind: k.id, seed: 1 }))))
})

/** The outline as a guest sees it, from above and in front, fitted to a square. */
function outline(m, N = 48) {
  const P = m.position, n = m.count, X = new Float32Array(n), Y = new Float32Array(n), c = Math.cos(0.5), s = Math.sin(0.5), a = Math.sin(0.55), b = Math.cos(0.55); let x0 = 9, x1 = -9, y0 = 9, y1 = -9
  for (let i = 0; i < n; i++) { X[i] = P[i * 3] * c - P[i * 3 + 2] * s; Y[i] = P[i * 3 + 1] * b - (P[i * 3] * s + P[i * 3 + 2] * c) * a; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]) }
  const k = (N - 1) / Math.max(x1 - x0, y1 - y0), G = new Uint8Array(N * N), I = m.index
  for (let t = 0; t < I.length; t += 3) { const [i, j, l] = [I[t], I[t + 1], I[t + 2]], ax = (X[i] - (x0 + x1) / 2) * k + (N - 1) / 2, ay = (Y[i] - (y0 + y1) / 2) * k + (N - 1) / 2, bx = (X[j] - X[i]) * k, by = (Y[j] - Y[i]) * k, cx = (X[l] - X[i]) * k, cy = (Y[l] - Y[i]) * k, q = Math.ceil(Math.max(Math.hypot(bx, by), Math.hypot(cx, cy)) * 1.5) + 1; for (let u = 0; u <= q; u++) for (let v = 0; v <= q - u; v++) G[Math.round(ay + (by * u + cy * v) / q) * N + Math.round(ax + (bx * u + cx * v) / q)] = 1 }
  return G
}
test('eight seeds of a kind do not share one outline', () => {
  const bad = [], mid = []; for (const k of KINDS) {
    const L = [1, 2, 3, 4, 5, 6, 7, 8].map(seed => outline(growVessel({ kind: k.id, seed }, { detail: 0.1 }))), all = []; for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) { let both = 0, any = 0; for (let q = 0; q < L[i].length; q++) { both += L[i][q] & L[j][q]; any += L[i][q] | L[j][q] } all.push(both / any); if (both / any > 0.93) bad.push(`${k.id}: seeds ${j + 1} and ${i + 1} share ${(both / any * 100).toFixed(0)}% of their outline`) }
    all.sort((a, b) => a - b); mid.push(`${k.id} ${(all[14] * 100).toFixed(0)}%`); if (all[14] > 0.8) bad.push(`${k.id}: two of its seeds share ${(all[14] * 100).toFixed(0)}% as a rule`)
  }
  console.log('# outline shared by two seeds, median:', mid.join(', ')); assert.deepEqual(bad, [])
})
