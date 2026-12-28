// The kitchen garden: plants that are food. FOOD_ALL=1 also grows every form of every family at full detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import { bestCut, FAMILIES, fruitOf, grow, growFruit, INSIDE_NAMES, pose, resolve, sawPlant, tagsOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { ROLE } from '../src/motion.js'
import { FOOD_INSIDES } from '../src/parts/food-insides.js'
import { INSIDES } from '../src/parts/larder-insides.js'
import { itemsOf } from '../src/pantry/index.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const F = [...FAMILIES.values()].filter(f => f.habitat === 'kitchen'), IDS = F.map(f => f.id), ALL = !!process.env.FOOD_ALL, wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k])
const seedsOf = f => { const out = new Map(); for (let s = f.poster; out.size < Object.keys(f.form).length && s < f.poster + 40; s++) { const k = resolve({ family: f.id, seed: s }).form; if (!out.has(k)) out.set(k, s) } return [...out] }

/** Closed solid surfaces that are inside out: how many have a volume below 0. */
function insideOut(m) {
  const P = m.position, I = m.index, up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, vol = new Map(), size = new Map(), edges = new Map(), open = new Set()
  for (let t = 0; t < m.solidCount; t += 3) { up[find(I[t + 1])] = find(I[t]); up[find(I[t + 2])] = find(I[t]) }
  for (let t = 0; t < m.solidCount; t += 3) {
    const r = find(I[t]), [a, b, c] = [0, 1, 2].map(e => [0, 1, 2].map(k => P[I[t + e] * 3 + k] - P[r * 3 + k])); vol.set(r, (vol.get(r) ?? 0) + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])); size.set(r, (size.get(r) ?? 0) + 1)
    for (let k = 0; k < 3; k++) { const x = I[t + k], y = I[t + (k + 1) % 3], key = Math.min(x, y) * m.count + Math.max(x, y); edges.set(key, (edges.get(key) ?? 0) + 1) }
  }
  for (const [key, n] of edges) if (n === 1) { const x = Math.floor(key / m.count) * 3, y = key % m.count * 3; if (Math.hypot(P[x] - P[y], P[x + 1] - P[y + 1], P[x + 2] - P[y + 2]) > m.height * 1e-6) open.add(find(x / 3)) }
  return [...vol].filter(([r, v]) => v < 0 && size.get(r) > 60 && !open.has(r)).length
}

test('food families: late, told, tagged, in the pantry, four forms or more, a new one next door', () => {
  assert.ok(IDS.length === 24)
  for (const f of F) {
    assert.ok(f.late && f.ownMatter && f.about && f.echo && f.nouns.length && tagsOf(f.id).length, f.id); const forms = Object.keys(f.form); assert.ok(forms.length >= 4, f.id)
    assert.equal(resolve({ family: f.id, seed: f.poster }).form, forms[0], `${f.id}: the poster shows the first form`)
    assert.equal(new Set([0, 1, 2, 3].map(i => resolve({ family: f.id, seed: f.poster + i }).form)).size, 4, `${f.id}: neighbours differ`)
    const it = itemsOf(resolve({ family: f.id, seed: f.poster }))[0]; assert.equal(it.kind, f.pantry.kind); assert.equal(it.safe, 'raw'); assert.equal(it.inside, f.bears.inside); assert.equal(it.colours.flesh, f.pantry.colours.flesh)
  }
  assert.ok(!drawn().some(id => IDS.includes(id)))
})

test('the larder dial still counts its own insides only', () => { assert.equal(INSIDE_NAMES.length, 20); for (const k of FOOD_INSIDES) { assert.ok(INSIDES[k], k); assert.ok(!INSIDE_NAMES.includes(k), k) } for (const f of F) assert.ok(INSIDES[f.bears.inside], f.id) })

test('every form is sound, closed and right side out, the same every time, and has something to eat', () => {
  for (const f of F) {
    const flat = []
    for (const [form, seed] of seedsOf(f)) {
      const m = grow({ family: f.id, seed }, { detail: 0.4 }), who = `${f.id} ${form}`; assert.deepEqual(inspect(m), [], who); assert.equal(insideOut(m), 0, who); flat.push(wide(m).map(v => v / m.genome.height))
      let food = 0; for (let i = 3; i < m.bind.length; i += 4) if (Math.round(m.bind[i]) === ROLE.FRUIT) food++; if (m.role) food = m.role.filter(r => r === ROLE.FRUIT).length; assert.ok(food > 0 || !m.role, who)
      const far = Math.max(...m.max.map(Math.abs), ...m.min.map(Math.abs)) * 1.5 + 0.2; for (const v of pose(m, { time: 3, wind: 1 })) assert.ok(Math.abs(v) < far, `${who} flies apart`)
      if (ALL) { const h = grow({ family: f.id, seed }), l = grow({ family: f.id, seed }, { detail: 0.2 }), w = wide(h), big = Math.max(...w); assert.deepEqual(inspect(h), [], who); assert.equal(insideOut(h), 0, who); assert.ok(h.triangles < 200000 && l.triangles < 45000, `${who}: ${h.triangles} ${l.triangles}`); wide(l).forEach((v, k) => assert.ok(Math.abs(v - w[k]) < big * 0.12, `${who} changes size`)) }
    }
    const a = grow({ family: f.id, seed: 41 }, { detail: 0.4 }), b = grow({ family: f.id, seed: 41 }, { detail: 0.4 }); assert.equal(insideOut(a), 0, f.id); assert.deepEqual(a.position, b.position); assert.deepEqual(a.ink, b.ink)
  }
})

test('food keeps: the first form stands as it was through every season, and an old plant still does not', () => {
  const gone = (family, seed) => { const m = grow({ family, seed }, { detail: 0.2 }), a = pose(m, { time: 0, season: 1 }); let d = 0; for (const season of [0, 2, 3]) { const b = pose(m, { time: 0, season }); for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])) } return d / m.height }
  for (const f of F) assert.ok(gone(f.id, f.poster) < 0.002, `${f.id} withers`); assert.ok(gone('orchardball', 3) > 0.02)
})

/** These fly on threads: cut the thread and what it held still flies. */
const AIRBORNE = new Set(['swarm', 'drift', 'moths', 'orbit'])
/** As in saw.test.mjs: a few pieces of the felled top come to rest a little off the rest of it (two spine tips). A new name here is a fault. */
const RESTS_OFF = new Set(['meringuepeak'])
test('sawn through, nothing hangs in the air that did not before', () => {
  for (const id of IDS) {
    const d = grow({ family: id, seed: 5 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    assert.ok(e.min[1] >= d.min[1] - d.height * 0.005, `${id} sinks`); if (AIRBORNE.has(d.genome.form) || RESTS_OFF.has(id)) continue; const was = joins(d), now = joins({ ...e, height: d.height }); assert.ok(now.floating <= was.floating || now.floatShare <= was.floatShare + 0.01, `${id}: ${now.floating - was.floating} loose`)
  }
})

test('picked and cut, each shows its own inside', () => {
  for (const f of ALL ? F : F.filter((_, i) => i % 3 === 0)) {
    const g = fruitOf(resolve({ family: f.id, seed: f.poster })); assert.equal(g.inside, f.bears.inside); assert.equal(g.from, f.bears.own ? 'plant' : 'drawn', f.id)
    const m = growFruit(g, { form: ({ across: 'crosscut' })[bestCut(g.inside)] ?? 'halves', detail: 0.2 }); assert.deepEqual(inspect(m), [], f.id); assert.ok(m.triangles > 500, f.id)
  }
})
