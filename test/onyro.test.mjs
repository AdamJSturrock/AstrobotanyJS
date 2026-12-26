import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FAMILIES, genesOf, grow, PLANETS, pose, resolve, speciesOf, tagsOf, worldOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const IDS = ['heartcage', 'surgespire', 'lacecrown', 'ruffmast', 'mazevault'], read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k])

/** Signed volume of each closed surface: below zero it is inside out, and would vanish in the browser. */
function insideOut(m) {
  const P = m.position, I = m.index, up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, vol = new Map(), size = new Map()
  for (let t = 0; t < m.solidCount; t += 3) { up[find(I[t + 1])] = find(I[t]); up[find(I[t + 2])] = find(I[t]) }
  for (let t = 0; t < m.solidCount; t += 3) { const r = find(I[t]), [a, b, c] = [0, 1, 2].map(e => [0, 1, 2].map(k => P[I[t + e] * 3 + k] - P[r * 3 + k])); vol.set(r, (vol.get(r) ?? 0) + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])); size.set(r, (size.get(r) ?? 0) + 1) }
  return [...vol].filter(([r, v]) => v < 0 && size.get(r) > 100).length
}

test('the five families are registered, tagged, live in water and say where they came from', () => {
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f?.water && f.late && f.about && f.echo && f.habitat === 'reef', id); assert.ok(tagsOf(id).length, id) }
  const notice = read('THIRD_PARTY.md'); assert.match(notice, /Copyright \(c\) 2026 Onyro \(Anthony Kyriazis\)/)
  for (const f of ['families/onyro', 'parts/onyro-cage', 'parts/onyro-crowns', 'parts/onyro-wave', 'parts/onyro-lace', 'parts/onyro-studio']) { assert.match(read(`src/${f}.js`), /MIT, Copyright \(c\) 2026 Onyro/, f); assert.ok(notice.includes(`src/${f}.js`), f) }
})

test('sound geometry, sensible weight and the same outline at every level of detail', () => {
  for (const family of IDS) for (const seed of [11, 48, 305]) {
    const hero = grow({ family, seed }), size = wide(hero); assert.deepEqual(inspect(hero), [], `${family} ${seed}`); assert.equal(insideOut(hero), 0, `${family} ${seed} inside out`); assert.ok(hero.triangles < 175000, `${family} ${seed}: ${hero.triangles}`)
    for (const [detail, most] of [[0.5, 100000], [0.2, 32000], [0.05, 32000]]) {
      const m = grow({ family, seed }, { detail }); assert.deepEqual(inspect(m), [], `${family} ${seed} at ${detail}`); assert.ok(m.triangles < most, `${family} ${seed} at ${detail}: ${m.triangles}`)
      wide(m).forEach((w, k) => assert.ok(Math.abs(w - size[k]) < 0.16 * Math.max(...size), `${family} ${seed} at ${detail} changes size: ${w} against ${size[k]}`))
    }
  }
})

test('one piece, and the same plant every time', () => {
  for (const family of IDS) for (const [seed, detail] of [[7, 0.3], [64, 0.3], [64, 0.15]]) {
    const a = grow({ family, seed }, { detail }); assert.equal(joins(a).floating, 0, `${family} ${seed} floats pieces at ${detail}`)
    const b = grow({ family, seed }, { detail }); assert.deepEqual(a.position, b.position, family)
  }
})

test('every dial a family brings changes the plant', () => {
  for (const family of IDS) {
    const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 })
    for (const [k, r] of Object.entries(f.genes)) {
      if (r.length < 5) continue // the shared genes are tested with their own laws
      const at = v => { const m = grow({ ...base, genes: { ...base.genes, [k]: v } }, { detail: 0.2 }); return [m.count, m.position.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0), m.glow.reduce((s, x) => s + x, 0)].join() }
      assert.notEqual(at(G[k].min), at(G[k].max), `${family}.${k} does nothing`)
    }
  }
})

test('they sway, carry light, grow from the ground and stay rooted', () => {
  for (const family of IDS) {
    // breathing swells the foot too, on purpose: hold it, and see that sway alone moves nothing at the ground
    const m = grow({ family, seed: 5, genes: { breath: 0, throb: 0 } }, { detail: 0.3 }), H = m.height, P = m.position, move = (t, s) => { const q = pose(m, { time: t }); let far = 0; for (let i = 0; i < m.count; i++) if (s(P[i * 3 + 1] / H, i)) far = Math.max(far, Math.hypot(q[i * 3] - P[i * 3], q[i * 3 + 1] - P[i * 3 + 1], q[i * 3 + 2] - P[i * 3 + 2])); return far / H }
    assert.ok(Math.max(move(1.1, y => y > 0.6), move(2.7, y => y > 0.6)) > 0.004, `${family} stands dead`); assert.ok(move(2.7, (y, i) => y < 0.004 && !m.bind[i * 4 + 2]) < 0.004, `${family} leaves its foot`)
    assert.ok(m.glow.some((g, i) => i % 4 === 3 && g > 60), `${family} has no light`)
    // What is not born yet waits as a point on its pivot, so a young plant is measured by the skin it has.
    const area = q => { let sum = 0; for (let t = 0; t < m.index.length; t += 3) { const [a, b, c] = [0, 1, 2].map(e => m.index[t + e] * 3), u = [0, 1, 2].map(k => q[b + k] - q[a + k]), v = [0, 1, 2].map(k => q[c + k] - q[a + k]); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) } return sum }, young = pose(m, { time: 0, age: 0.3 })
    assert.ok(young.every(Number.isFinite)); assert.ok(area(young) < area(P) * 0.6, `${family} is born full grown`)
  }
})

test('bare seeds and worlds still give the plants they gave before these families came', () => {
  assert.deepEqual([1, 7, 42, 99, 1234].map(seed => resolve({ seed }).family), ['starbloom', 'pelt', 'hydrangeacloud', 'vegcarrot', 'phycatenoid'])
  assert.deepEqual([1, 2, 3].map(s => speciesOf(PLANETS['Ocean world'], s).family), ['crownurchin', 'arteryarch', 'vacuole'])
  assert.ok(!drawn().some(id => FAMILIES.get(id).late)); const sea = worldOf(PLANETS['Ocean world'])
  for (const id of IDS) { assert.ok(sea.families.has(id), `${id} may be planted in the sea`); assert.equal(speciesOf(sea, 4, { family: id }).family, id) }
})
