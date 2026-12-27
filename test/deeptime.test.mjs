// Deep time and bone: every kind grows sound, whole and light, differs from seed to seed, moves, and says which lost plant it answers to.
import test from 'node:test'
import assert from 'node:assert/strict'
import { describe as find, FAMILIES, genesOf, grow, HABITATS, PLANETS, pose, resolve, sawPlant, splice, tagsOf, worldOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const of = h => [...FAMILIES.values()].filter(f => f.habitat === h).map(f => f.id), DEEP = of('deeptime'), BONE = of('bone'), IDS = [...DEEP, ...BONE]
const wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k]), sum = a => a.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0)

test('registered as late, on their shelves, tagged, and described in plain words', () => {
  assert.equal(DEEP.length, 28); assert.equal(HABITATS.deeptime, 'Deep time'); if (BONE.length) assert.equal(HABITATS.bone, 'Bone and shell')
  assert.equal(new Set(IDS.map(id => FAMILIES.get(id).name)).size, IDS.length)
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f.late && f.about.length > 80 && f.echo && f.nouns?.length >= 4 && f.releases, id); assert.ok(tagsOf(id).length, `${id} has no tag`); for (const [k, v] of Object.entries(f)) assert.notEqual(v, undefined, `${id}.${k}`) }
  for (const id of DEEP) assert.match(FAMILIES.get(id).about, /Answers to /, id)
  assert.ok(!drawn().some(id => IDS.includes(id))); for (const p of Object.values(PLANETS)) assert.ok(!IDS.some(id => worldOf(p).families.has(id)))
})

test('sound, whole, on the ground, light enough, the same every time and the same outline from afar', () => {
  const bad = [], check = (ok, text) => { if (!ok) bad.push(text) }
  for (const family of IDS) {
    const a = grow({ family, seed: 11 }, { detail: 0.2 }), b = grow({ family, seed: 11 }, { detail: 0.5 }), A = wide(a), B = wide(b)
    for (const x of [...inspect(a), ...inspect(b)]) bad.push(`${family}: ${x}`)
    check(a.triangles < 50000, `${family}: ${a.triangles} at 0.2`); check(b.triangles < 260000, `${family}: ${b.triangles} at 0.5`); check(a.min[1] > -0.07 * a.height && a.min[1] < a.height * 0.01, `${family} stands at ${a.min[1]}`)
    A.forEach((w, k) => check(Math.abs(w - B[k]) < 0.17 * Math.max(...B), `${family} changes size with detail: ${w} against ${B[k]}`))
    const j = joins(a); check(j.floating === 0, `${family} floats ${j.floating} pieces`); check(a.glow.some((g, i) => i % 4 === 3 && g > 40), `${family} has no light`); assert.deepEqual(grow({ family, seed: 11 }, { detail: 0.2 }).position, a.position, family)
  }
  assert.deepEqual(bad, [])
})

test('no duds: seeds differ in shape, and none is thrown about by the wind', () => {
  for (const family of IDS) {
    const shape = s => { const m = grow({ family, seed: s }, { detail: 0.12 }), n = 8, out = new Float32Array(n * 2), P = m.position; for (let i = 0; i < m.count; i++) { const k = Math.min(n - 1, Math.max(0, Math.floor(P[i * 3 + 1] / m.height * n))); out[k * 2] = Math.max(out[k * 2], Math.hypot(P[i * 3], P[i * 3 + 2]) / m.height); out[k * 2 + 1] += 1 / m.count } return { out, m } }
    const [a, b, c] = [3, 4, 5].map(shape), gap = (p, q) => p.out.reduce((s, x, i) => s + Math.abs(x - q.out[i]), 0); assert.ok(Math.max(gap(a, b), gap(b, c), gap(a, c)) > 0.25, `${family}: three seeds look alike, ${[gap(a, b), gap(b, c), gap(a, c)]}`)
    const at = [0.4, 1.9, 3.3].map(time => pose(a.m, { time })); let far = 0; for (let i = 0; i < at[0].length; i++) far = Math.max(far, Math.abs(at[0][i] - at[1][i]), Math.abs(at[1][i] - at[2][i])); assert.ok(at.every(p => p.every(Number.isFinite)) && far < a.m.height * 0.2, `${family} moves ${far / a.m.height}`)
  }
})

test('every dial changes the plant', () => {
  const dead = []
  for (const family of IDS) {
    const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 }), at = (k, v) => { const m = grow({ ...base, genes: { ...base.genes, [k]: v } }, { detail: 0.12 }); return [m.count, sum(m.position), sum(m.ink), sum(m.glow)].join() }
    for (const [k, r] of Object.entries(f.genes)) if (r.length === 5 && at(k, G[k].min) === at(k, G[k].max)) dead.push(`${family}.${k}`)
  }
  assert.deepEqual(dead, [])
})

test('sawn through, nothing is left in the air; crossed with others they still grow', () => {
  const loose = []
  for (const family of IDS.filter((_, i) => i % 6 === 0)) { const d = grow({ family, seed: 5 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); assert.ok(e.position.every(Number.isFinite), family); const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01) loose.push(`${family} ${now.floating}`) }
  assert.deepEqual(loose, [])
  for (const id of IDS.filter((_, i) => i % 9 === 0)) { const m = grow(splice(resolve({ family: id, seed: 4 }), resolve({ family: 'starbloom', seed: 9 }), 12), { detail: 0.2 }); assert.ok(m.count > 100 && m.position.every(Number.isFinite), id) }
})

test('words find them', () => {
  for (const [text, id] of [['a stegosaurus-age cycadeoidea', 'dtcycadeoidea'], ['lepidodendron', 'dtlepidodendron'], ['prototaxites', 'dtprototaxites'], ['an antler', 'boantler'], ['a backbone vine', 'bovertevine']]) assert.ok(find(text, { count: 6 }).matches.some(m => m.family === id), text)
})
