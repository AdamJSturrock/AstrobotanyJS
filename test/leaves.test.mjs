import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, grow, loadLeaves, resolve } from '../src/index.js'
import { blade } from '../src/leaf/blade.js'
import { pattern } from '../src/leaf/outline.js'

const same = (a, b) => ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'index'].every(k => Buffer.from(a[k].buffer, a[k].byteOffset, a[k].byteLength).equals(Buffer.from(b[k].buffer, b[k].byteOffset, b[k].byteLength)))

test('a genome that names a leaf says so when the library is not loaded; one that does not is unchanged by loading it', async () => {
  assert.throws(() => grow({ family: 'kinginkgo', seed: 3, leaf: 'moonstera' }, { detail: 0.1 }), /loadLeaves/)
  const before = grow({ family: 'kinginkgo', seed: 3 }, { detail: 0.1 }); await loadLeaves()
  assert.ok(same(before, grow({ family: 'kinginkgo', seed: 3 }, { detail: 0.1 }))); assert.ok(same(before, grow({ family: 'kinginkgo', seed: 3, leaf: 'own' }, { detail: 0.1 }))); assert.ok(!('leaf' in resolve({ family: 'kinginkgo', seed: 3 })))
})

const L = await loadLeaves(), all = Object.values(L.LEAVES)

test('three hundred leaves, each its own name and its own mix of layers, over every outline', () => {
  assert.equal(all.length, 300); assert.ok(L.OUTLINE_NAMES.length >= 60); assert.equal(new Set(all.map(s => s.name)).size, 300)
  assert.equal(new Set(all.map(s => JSON.stringify([s.outline, s.margin, s.veins, s.form, s.surface, s.pattern, s.insets, s.compound, s.thick]))).size, 300); const used = new Set(all.map(s => s.outline)); for (const o of L.OUTLINE_NAMES) assert.ok(used.has(o), o)
  for (const s of all) { assert.ok(L.OUTLINES[s.outline], s.id); assert.ok(!s.surface || L.LEAF_SURFACES[s.surface], s.id); assert.ok(!s.margin || s.margin.kind in L.LEAF_MARGINS, s.id); assert.ok(!s.insets || L.LEAF_PATCHES.includes(s.insets.kind), s.id); assert.ok(!s.compound || L.LEAF_COMPOUNDS[s.compound.kind], s.id); const f = Array.isArray(s.form) ? s.form[0] : s.form; assert.ok(!f || L.LEAF_FORMS[f], s.id); assert.deepEqual(JSON.parse(JSON.stringify(s)), s) }
})

test('every outline is laid out without folding over itself', () => {
  for (const name of L.OUTLINE_NAMES) {
    const o = pattern(name), A = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); let bad = 0, sum = 0
    for (let k = 1; k < o.K; k++) for (const a of [A(o.rx[k - 1], o.ry[k - 1], o.bx[k - 1], o.by[k - 1], o.bx[k], o.by[k]), A(o.rx[k - 1], o.ry[k - 1], o.bx[k], o.by[k], o.rx[k], o.ry[k])]) { sum += Math.abs(a); if (a < 0) bad -= a }
    assert.ok(bad / sum < 0.09, `${name}: ${(bad / sum).toFixed(3)} of it lies the wrong way`)
  }
})

test('sound numbers at every level, and each level is lighter; the last is two triangles', () => {
  for (const s of all.filter((_, i) => i % 6 === 0)) {
    let last = Infinity; for (const level of [0, 1, 2, 3]) {
      const q = L.leafPrint(s, { level }); assert.ok(q.pos.every(Number.isFinite) && q.nor.every(Number.isFinite), `${s.id} ${level}`); assert.ok(q.triangles <= last, `${s.id}: level ${level} has ${q.triangles}, the one before ${last}`); last = q.triangles
      for (const l of [q.solid, q.thin, q.glass]) for (const i of l) if (i >= q.n) assert.fail(`${s.id} points outside its vertices`)
      for (let i = 0; i < q.n; i++) { const l = Math.hypot(q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2]); if (Math.abs(l - 1) > 0.02) assert.fail(`${s.id} level ${level}: a side ${l} long`) }
    }
    if (!s.compound && L.OUTLINES[s.outline]) assert.ok(last <= 2, `${s.id} ends at ${last}`)
  }
  assert.equal(L.leafPrint(L.LEAVES['ash-oak'], { level: 3 }).triangles, 2)
})

test('the two halves of a blade meet on the midrib: no open edge inside a plain leaf', () => {
  for (const outline of ['egg', 'maple', 'heart', 'oak', 'fork', 'monstera']) for (const level of [0, 1, 2]) {
    const B = blade({ outline, form: { arch: 0.6, fold: 0.2 }, thick: 0, veins: { kind: 'feather', n: 7 } }, level, 0, L.lookOf()), key = i => [0, 1, 2].map(k => Math.round(B.pos[i * 3 + k] * 2e4)).join(), edges = new Map(), I = [...B.thin, ...B.solid]
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = key(I[t + k]), b = key(I[t + (k + 1) % 3]); if (a === b) continue; const e = a < b ? a + '|' + b : b + '|' + a; edges.set(e, (edges.get(e) ?? 0) + 1) }
    let n = 0; const rim = new Set(B.rims.map(r => r.p.map(v => Math.round(v * 2e4)).join())); for (const [e, c] of edges) if (c === 1) { const [a, b] = e.split('|'); if (!rim.has(a) || !rim.has(b)) n++ }
    assert.ok(n <= 4, `${outline} level ${level}: ${n} open edges`)
  }
})

test('any plant with leaves can wear any leaf, the same way every time, and nothing else on it changes', () => {
  for (const [family, leaf] of [['kinenglishoak', 'moonstera'], ['rosette', 'dagger-agave'], ['velvetface', 'rose-window'], ['kincoconutpalm', 'random'], ['maple', 'match']]) {
    const edition = 1 /* a velvetface drawn again has no leaves */, a = grow({ family, seed: 101, leaf, edition }, { detail: 0.3 }), b = grow({ family, seed: 101, leaf, edition }, { detail: 0.3 }), own = grow({ family, seed: 101, edition }, { detail: 0.3 }); assert.ok(a.worn.count > 2, `${family}: ${a.worn.count}`); assert.ok(same(a, b)); assert.ok(!same(a, own)); assert.ok(a.position.every(Number.isFinite)); assert.equal(a.genome.leaf, leaf); assert.ok(a.height > own.height * 0.6 && a.height < own.height * 1.6, family)
  }
  assert.throws(() => grow({ family: 'maple', seed: 1, leaf: 'no such leaf' }, { detail: 0.1 }), /Unknown leaf/)
  const mine = grow({ family: 'maple', seed: 1, leaf: { outline: 'moth', veins: 'net', colors: L.LEAF_COLORS.abyss, colours: 'own' } }, { detail: 0.2 }); assert.ok(mine.worn.count > 2)
})

test('leafOf answers for a plant: always the same, by where it lives, and not one leaf for all', () => {
  const ids = new Set(), groups = {}; for (const f of [...FAMILIES.values()].filter((_, i) => i % 12 === 0)) for (const seed of [1, 2]) { const g = resolve({ family: f.id, seed }), a = L.leafOf(g); assert.equal(a.id, L.leafOf(g).id); assert.ok(a.why); ids.add(a.id); (groups[f.habitat] ??= []).push(a.spec.group) }
  assert.ok(ids.size > 70, `${ids.size}`); assert.ok(groups.reef.filter(g => g === 'water').length > groups.reef.length * 0.5); assert.ok(groups.dryland.filter(g => g === 'desert').length > groups.dryland.length * 0.35)
})

test('litter: real leaves that lie on each other, from names or from a plant, thicker with depth', () => {
  const thin = L.leafLitter(['ash-oak', 'lantern-maple'], { area: 1.5, depth: 0.3, bake: false }), deep = L.leafLitter(['ash-oak', 'lantern-maple'], { area: 1.5, depth: 1.5, bake: false }), n = l => l.kinds.reduce((s, k) => s + k.count, 0), top = l => Math.max(...l.kinds.flatMap(k => Array.from({ length: k.count }, (_, i) => k.matrices[i * 16 + 13]))); assert.ok(n(deep) > n(thin) * 2.5); assert.ok(top(deep) > top(thin))
  for (const k of deep.kinds) { assert.ok(k.data.position.every(Number.isFinite)); assert.ok(k.light.triangles < k.data.triangles); assert.ok(k.matrices.every(Number.isFinite)) }
  const heap = L.leafLitter('copper-beech', { area: 3, depth: 0.3, heaps: [{ x: 0, z: 0, r: 0.3, h: 0.2 }], bake: false }); for (const k of heap.kinds) for (let i = 0; i < k.count; i++) assert.ok(Math.hypot(k.matrices[i * 16 + 12], k.matrices[i * 16 + 14]) > 0.25, 'a leaf inside the trunk')
  const own = L.leafLitter({ family: 'maple', seed: 101 }, { area: 2, bake: false }); assert.ok(own.kinds.length && own.kinds.every(k => /maple/.test(k.id)))
})

test('baked litter repeats without a seam, in the shape team ground uses, and saves as PNG', async () => {
  const m = L.bakeLitter(['ash-oak'], { size: 128, age: 0.4 }), again = L.bakeLitter(['ash-oak'], { size: 128, age: 0.4 }), n = m.size; assert.deepEqual(m.colour, again.colour); for (const k of ['colour', 'normal', 'glow']) assert.equal(m[k].length, n * n * 4); for (const k of ['roughness', 'height', 'occlusion', 'metal']) assert.equal(m[k].length, n * n)
  // Steps across the seam are no larger than steps inside.
  const step = f => { let s = 0; for (let i = 0; i < n; i++) s += Math.abs(f(i, 0) - f(i, 1)); return s / n }, h = m.height, seam = step((i, k) => k ? h[i * n] : h[i * n + n - 1]), inside = [20, 50, 90].map(x => step((i, k) => h[i * n + x + k])).reduce((a, b) => a + b) / 3; assert.ok(seam < inside * 1.8 + 2, `${seam} against ${inside}`)
  const files = await L.litterPNGs(m); assert.equal(files.length, 6); for (const f of files) assert.equal(String.fromCharCode(...f.data.slice(1, 4)), 'PNG')
})

test('two-triangle leaves: every picture has a leaf in it and clear corners', () => {
  const a = L.bakeLeaves(['ash-oak', 'moonstera', 'halo-leaf'].map(id => ({ id, print: L.leafPrint(L.LEAVES[id], { level: 1, face: 1 }) })), { size: 128 }); assert.equal(a.cells.length, 3)
  for (const c of a.cells) { let on = 0, all = 0; for (let y = Math.floor((1 - c.uv[3]) * 128); y < (1 - c.uv[1]) * 128 - 1; y++) for (let x = Math.ceil(c.uv[0] * 128); x < c.uv[2] * 128 - 1; x++) { all++; if (a.colour[(y * 128 + x) * 4 + 3]) on++ } assert.ok(on / all > 0.15 && on / all < 0.97, `${c.id} ${on / all}`) }
})

test('leaves fold for the night and curl at a touch, about their own foot, only when the plant asks', async () => {
  const { pose, foldLeaf, riseFlags, ROLE, pivot } = await import('../src/motion.js'), g = { family: 'kinredmaple', seed: 5 }, m = grow(g, { detail: 0.2 }), k = grow({ ...g, genes: { leafFold: 1, leafCurl: 1 } }, { detail: 0.2 })
  assert.ok(!('leafFold' in m.genome.genes) && !('leafCurl' in m.genome.genes)); assert.ok(same(m, k), 'the mesh is the same: only how it moves differs')
  const still = { breath: 0, beat: 0, throb: 0, wave: 0 }, calm = d => ({ ...d, genome: { ...d.genome, genes: { ...d.genome.genes, ...still } } }), P = pose(calm(k), { time: 0 }), day = pose(calm(m), { time: 0, night: 1 }), N = pose(calm(k), { time: 0, night: 1 }); assert.deepEqual(day, pose(calm(m), { time: 0 }), 'a plant without the gene sleeps through nothing')
  let other = 0; const L = new Map(); for (let i = 0; i < k.count; i++) { const q = pivot(k, i), d = Math.hypot(N[i * 3] - P[i * 3], N[i * 3 + 1] - P[i * 3 + 1], N[i * 3 + 2] - P[i * 3 + 2]); if (riseFlags(k.rise[i * 4 + 3]).role !== ROLE.LEAF || !q.part) { if (d > 1e-6) other++; continue } const l = L.get(q.r.join()) ?? { y: q.r[1], sum: 0, n: 0, moved: 0 }; l.sum += N[i * 3 + 1]; l.n++; l.moved = Math.max(l.moved, d); L.set(q.r.join(), l) }
  const list = [...L.values()]; assert.ok(list.length > 20); assert.ok(list.every(l => l.sum / l.n < l.y), 'every leaf hangs below its foot'); assert.ok(list.filter(l => l.moved > 1e-3 * k.height).length > list.length * 0.8); assert.equal(other, 0)
  assert.deepEqual(foldLeaf([1, 2, 3], [1, 2, 3], [0, 0, 1], 0, 1, 1), [1, 2, 3], 'the foot stays'); const up = foldLeaf([0, 0, 1], [0, 0, 0], [0, 0, 1], 1, 0, 0.4), down = foldLeaf([0, 0, 1], [0, 0, 0], [0, 0, 1], 1, 1, 0); assert.ok(up[1] > 0.8 && down[1] < -0.8); for (const v of [up, down]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9)
  const c = [0, 1, 2].map(i => (k.min[i] + k.max[i]) / 2), hand = { at: [c[0], k.height * 0.7, c[2]], began: 0, ended: 9 }, T = d => pose(calm(d), { time: 1, touch: hand }); let curled = 0; const a = T(m), b = T(k); for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-4 * k.height) curled++; assert.ok(curled > 100, `${curled}`)
})
