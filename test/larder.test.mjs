import test from 'node:test'
import assert from 'node:assert/strict'
import { CUTS, FAMILIES, genesOf, grow, HABITATS, INSIDE_NAMES, PLANETS, pose, PULP_NAMES, resolve, RIND_NAMES, sliceFruit, speciesOf, splice, tagsOf, worldOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { KINDS } from '../src/families/larder.js'
import { carve, solid, W } from '../src/core/cut.js'
import { inspect } from '../tools/check.mjs'

const IDS = KINDS.map(k => k.id), dig = m => [m.count, m.triangles, m.position.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0).toFixed(6), m.ink.reduce((s, x, i) => s + x * (i % 5 + 1), 0), m.glow.reduce((s, x) => s + x, 0), m.skin.reduce((s, x, i) => s + x * (i % 3 + 1), 0)].join()
const shape = () => solid({ outline: [[0, -1], [0.6, -0.86], [1, -0.2], [0.9, 0.4], [0.4, 0.86], [0, 0.72]], core: [-0.4, 0.35], section: (u, t) => 1 + 0.15 * Math.cos(5 * u * 6.2832) * Math.sin(Math.PI * t), bend: 0.3 })
const inside = { cavity: (p, q) => Math.hypot(q.x - 0.3, q.y, q.z) - 0.3, flesh: (q, o) => o.set([0.9, 0.4, 0.2]).to([0.1, 0.1, 0.8], Math.sin(q.s * 30) > 0 ? 1 : 0), wall: (q, o) => o.set([0.5, 0, 0]), skin: (q, o) => o.set([0, 0.6, 0]), seeds: [{ p: [-0.35, 0, 0.02], r: 0.16 }] }

/** Edges used by one triangle only, joined by place rather than by number: holes. */
function holes(soups) {
  const at = new Map(), id = (a, i) => { const k = [0, 1, 2].map(c => Math.round(a[i * W + c] * 2e4)).join(); if (!at.has(k)) at.set(k, at.size); return at.get(k) }, edges = new Map(); let total = 0
  for (const s of soups) for (let t = 0; t < s.tris.length; t += 3) { const v = [0, 1, 2].map(k => id(s.a, s.tris[t + k])); if (v[0] === v[1] || v[1] === v[2] || v[2] === v[0]) continue; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], e = a < b ? `${a},${b}` : `${b},${a}`; edges.set(e, (edges.get(e) ?? 0) + (a < b ? 1 : -1)); total++ } }
  return [...edges.values()].filter(n => n).length / total
}

test('the solid: a point goes to its spoke and back, bent or not', () => {
  const s = shape(), q = {}; for (let i = 0; i < 4000; i++) { const u = (i * 0.618) % 1, t = 0.03 + 0.94 * ((i * 0.381) % 1), k = 0.1 + 0.9 * ((i * 0.277) % 1), p = s.bow(s.at(u, t, k)); s.look(p, q); const r = s.bow(s.at(q.u, q.t, q.s)); assert.ok(Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) < 0.006) }
})

test('one knife stroke: both sides share every point and colour of the cut, and their skins close up again', () => {
  const f = carve(shape(), inside, { detail: 0.5 })
  for (const pl of [[0, 0, 1, 0], [0.6, 0.5, 0.62, 0.05], [0, 1, 0, -0.1]]) {
    const l = Math.hypot(...pl.slice(0, 3)), a = pl.map(v => v / l), A = f.piece([a]), B = f.piece([a.map(v => -v)]), key = s => { const out = []; for (let i = 0; i < s.n; i++) out.push([0, 1, 2, 6, 7, 8].map(c => s.a[i * W + c].toFixed(4).replace('-0.0000', '0.0000')).join()); return out.sort() }
    assert.deepEqual(key(A.faces[0]), key(B.faces[0])); assert.equal(A.faces[0].tris.length, B.faces[0].tris.length)
    for (const P of [A, B]) for (let i = 0; i < P.skin.n; i++) assert.ok([0, 1, 2].reduce((s, c) => s + P.skin.a[i * W + c] * P.planes[0][c], 0) - P.planes[0][3] > -1e-4)
    assert.ok(holes([A.skin, B.skin]) < 0.03, `the two skins leave ${holes([A.skin, B.skin])} of their edges open`)
  }
})

test('chambers are real: walls lie on the hollow, below the cut, face into it, and only where a cut opened them', () => {
  const f = carve(shape(), inside, { detail: 0.7 }), P = f.piece([[0, 0, 1, 0]]), w = P.walls; assert.ok(w.tris.length > 600)
  for (let i = 0; i < w.n; i++) { const p = [w.a[i * W], w.a[i * W + 1], w.a[i * W + 2]]; assert.ok(p[2] > -1e-4); assert.ok(Math.abs(f.empty(p)) < 0.03, `${f.empty(p)}`); const n = [3, 4, 5].map(c => w.a[i * W + c]); assert.ok(f.empty(p.map((v, c) => v + n[c] * 0.05)) < f.empty(p) + 0.004) }
  assert.ok(P.open([0.3, 0, 0.1])); assert.equal(f.piece([[0, 1, 0, 0.6]]).walls, null, 'a chamber nobody cut into costs nothing')
  // A slab the chamber runs right through: walls, and no floor to them.
  const slab = f.piece([[0, 0, 1, -0.05], [0, 0, -1, -0.05]]); assert.ok(slab.walls.tris.length > 60); for (let i = 0; i < slab.walls.n; i++) assert.ok(Math.abs(slab.walls.a[i * W + 2]) < 0.0501)
})

test('every seed goes to exactly one side of a cut', () => {
  const f = carve(shape(), { ...inside, seeds: Array.from({ length: 40 }, (_, i) => ({ p: [Math.cos(i * 2.4) * 0.5, (i / 40 - 0.5) * 0.9, Math.sin(i * 2.4) * 0.5], r: 0.06 })) }, { detail: 0.3 }), a = [0.6, 0.48, 0.64, 0.02], A = f.piece([a]), B = f.piece([a.map(v => -v)])
  for (const s of f.seeds) { const p = f.shape.bow(s.p); assert.equal(A.held(p) + B.held(p), 1) }
})

test('24 kinds, on their own shelf, tagged, late, each with a story, its own skins and insides', () => {
  assert.equal(HABITATS.larder, 'Larder'); assert.ok(IDS.length >= 24); assert.ok(INSIDE_NAMES.length >= 14 && RIND_NAMES.length >= 12 && PULP_NAMES.length >= 11)
  for (const k of KINDS) { const f = FAMILIES.get(k.id); assert.ok(f.late && f.habitat === 'larder' && f.about && f.echo && f.poster && f.nouns.length, k.id); assert.ok(tagsOf(k.id).length, k.id); for (const n in k.inside) assert.ok(INSIDE_NAMES.includes(n), n); for (const n in k.rind) assert.ok(RIND_NAMES.includes(n), n); for (const n in k.pulp ?? {}) assert.ok(n === 'none' || PULP_NAMES.includes(n), n); for (const n in k.form) assert.ok(CUTS.includes(n), n) }
})

test('sound geometry for every kind and every way to serve it', () => {
  IDS.forEach((family, i) => { for (const form of [CUTS[i % 7], CUTS[(i + 3) % 7]]) { const m = grow({ family, seed: 11 + i, form }, { detail: 0.2 }); assert.deepEqual(inspect(m), [], `${family} ${form}`); assert.ok(m.triangles < 45000, `${family} ${form}: ${m.triangles}`); assert.ok(m.min[1] > -0.01 * m.height && m.position.every(Number.isFinite), `${family} ${form}`) } })
})

test('any skin with any flesh', () => {
  for (let i = 0; i < 26; i++) { const genes = { rind: i % RIND_NAMES.length + 1, pulp: (i * 5) % PULP_NAMES.length + 1, inside: (i * 7) % INSIDE_NAMES.length + 1 }, m = grow({ family: IDS[(i * 11) % IDS.length], seed: i, form: CUTS[i % 3], genes }, { detail: 0.2 }); assert.deepEqual(inspect(m), [], `${m.genome.family} ${m.genome.form} ${JSON.stringify(genes)}`) }
})

test('hero detail stays under 200,000 triangles, and the same fruit grows twice', () => {
  for (const [family, form] of [['glimquat', 'crosscut'], ['starcarn', 'levitate'], ['roefig', 'halves'], ['obelime', 'slices'], ['hexmelon', 'halves']]) { const g = { family, seed: 7, form }, m = grow(g); assert.ok(m.triangles < 200000, `${family} ${form}: ${m.triangles}`); assert.deepEqual(inspect(m), [], family) }
  const g = { family: 'wyvernfruit', seed: 4 }; assert.equal(dig(grow(g, { detail: 0.3 })), dig(grow(g, { detail: 0.3 })))
})

test('every dial changes the fruit', () => {
  const base = resolve({ family: 'roefig', seed: 5, form: 'halves' }), G = genesOf(FAMILIES.get('roefig')), look = genes => dig(grow({ ...base, genes: { ...base.genes, ...genes } }, { detail: 0.2 })), own = look({})
  for (const k of ['cutAt', 'gap', 'innards', 'ripe', 'grime', 'dew', 'juice']) { assert.notEqual(look({ [k]: G[k].low }), look({ [k]: G[k].high }), k) } for (const k of ['inside', 'rind', 'pulp']) assert.notEqual(look({ [k]: 4 }), own, k)
  assert.equal(new Set(CUTS.map(form => dig(grow({ ...base, form }, { detail: 0.2 })))).size, CUTS.length)
})

test('it swells from the ground, glows, keeps its size through the year, and its arms move', () => {
  const m = grow({ family: 'graspberry', seed: 3, form: 'halves', genes: { breath: 0, throb: 0, inside: INSIDE_NAMES.indexOf('arms') + 1 } }, { detail: 0.2 }), far = q => { let d = 0; for (let i = 1; i < q.length; i += 3) d = Math.max(d, q[i]); return d }
  assert.ok(far(pose(m, { age: 0.4 })) < m.height * 0.7); assert.ok(far(pose(m, { season: 3 })) > m.height * 0.9, 'it is still there in the dormant season'); const q = pose(m, { time: 1.3 }); let move = 0; for (let i = 0; i < q.length; i++) move = Math.max(move, Math.abs(q[i] - m.position[i])); assert.ok(move > m.height * 0.004)
  assert.ok(m.glow.some((g, i) => i % 4 === 3 && g > 100))
})

test('sliceFruit: pieces for any planes, in place, with what a splash needs', () => {
  const g = { family: 'cradlepod', seed: 101 }, whole = sliceFruit(g, { detail: 0.3 }), h = whole.height * 0.5, a = [0.6, 0.3, 0.74, 0.15], n = p => (p[0] * a[0] + p[1] * a[1] + p[2] * a[2]) - a[3]
  const A = sliceFruit(g, { cuts: [a], detail: 0.3 }), B = sliceFruit(g, { cuts: [a.map(v => -v)], detail: 0.3 }); assert.ok(n(A.piece.centre) > 0 && n(B.piece.centre) < 0); for (const m of [whole, A, B]) { assert.deepEqual(inspect(m), []); assert.equal(m.piece.empty, false); for (const c of ['skin', 'flesh', 'juice', 'glow']) assert.equal(m.piece[c].length, 3) }
  const C = sliceFruit(g, { cuts: [a, [0, 1, 0, h], [0, -1, 0, -h * 1.5], [1, 0, 0, -0.05]], detail: 0.3 }); assert.ok(!C.piece.empty && C.piece.centre[1] > h && C.piece.centre[1] < h * 1.5); assert.equal(sliceFruit(g, { cuts: [[0, 1, 0, 99]], detail: 0.3 }).piece.empty, true); structuredClone(A)
  assert.throws(() => sliceFruit({ family: 'starbloom' }), /not a larder fruit/)
})

test('hybrids and the life stages take a larder parent', () => {
  for (const [a, b] of [['glimquat', 'starbloom'], ['netwood', 'obelime']]) { const m = grow(splice(resolve({ family: a, seed: 2 }), resolve({ family: b, seed: 3 }), 5), { detail: 0.2 }); assert.deepEqual(inspect(m), [], `${a} x ${b}`) }
  for (const genes of [{ stage: 1 }, { stage: 0.58 }, { fruit: 0.8 }]) assert.deepEqual(inspect(grow({ family: 'terrarind', seed: 2, form: 'halves', genes }, { detail: 0.2 })), [], JSON.stringify(genes))
})

test('bare seeds and worlds still give the plants they gave before', () => {
  assert.deepEqual([1, 7, 42, 99, 1234].map(seed => resolve({ seed }).family), ['starbloom', 'pelt', 'hydrangeacloud', 'vegcarrot', 'phycatenoid'])
  assert.deepEqual([1, 2, 3].map(s => speciesOf(PLANETS['Ocean world'], s).family), ['crownurchin', 'arteryarch', 'vacuole']); assert.ok(!drawn().some(id => IDS.includes(id))); for (const p of Object.values(PLANETS)) assert.ok(!speciesOf(p, 9).family.startsWith('glimquat')); assert.ok(worldOf(PLANETS['Ocean world']))
})
