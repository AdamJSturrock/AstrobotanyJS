import test from 'node:test'
import assert from 'node:assert/strict'
import {
  describeName, evolve, expandGrammar, FAMILIES, formatTree, GRAMMAR, grammarPlant, grow,
  listRecipes, MORPHEMES, mutateTree, parseName, PREFIXES, recipeOf, resolve, SLOTS,
  speciesFromName, splice, SUFFIXES, vary, crossTrees,
} from '../src/index.js'
import { rootless } from '../src/motion.js'
import { inspect } from '../tools/check.mjs'

/**
 * Spatial connectivity check on triangle components: for rooted plants, every triangle component must either touch the
 * ground or intersect (within a small attachment margin) the connected body anchored to the ground.
 */
function floatingFraction(m) {
  const n = m.count, idx = m.index, P = m.position
  if (!n || !idx.length) return 1
  const parent = new Int32Array(n)
  for (let i = 0; i < n; i++) parent[i] = i
  const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
  const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b }
  for (let i = 0; i < idx.length; i += 3) { unite(idx[i], idx[i + 1]); unite(idx[i + 1], idx[i + 2]) }

  // Gather each component's AABB and vertex count.
  const map = new Map()
  for (let i = 0; i < n; i++) {
    const r = find(i)
    let c = map.get(r)
    if (!c) { c = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], count: 0 }; map.set(r, c) }
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    if (x < c.min[0]) c.min[0] = x; if (x > c.max[0]) c.max[0] = x
    if (y < c.min[1]) c.min[1] = y; if (y > c.max[1]) c.max[1] = y
    if (z < c.min[2]) c.min[2] = z; if (z > c.max[2]) c.max[2] = z
    c.count++
  }
  const comps = [...map.values()]
  const pad = Math.max(0.06, m.height * 0.055)
  const groundTol = Math.max(0.08, m.height * 0.06)
  const linked = new Uint8Array(comps.length), q = []
  for (let i = 0; i < comps.length; i++) {
    if (comps[i].min[1] <= groundTol) { linked[i] = 1; q.push(i) }
  }
  const touches = (a, b) =>
    a.min[0] - pad <= b.max[0] && a.max[0] + pad >= b.min[0] &&
    a.min[1] - pad <= b.max[1] && a.max[1] + pad >= b.min[1] &&
    a.min[2] - pad <= b.max[2] && a.max[2] + pad >= b.min[2]

  for (let h = 0; h < q.length; h++) {
    const a = comps[q[h]]
    for (let j = 0; j < comps.length; j++) {
      if (!linked[j] && touches(a, comps[j])) { linked[j] = 1; q.push(j) }
    }
  }
  let floating = 0
  for (let i = 0; i < comps.length; i++) if (!linked[i]) floating += comps[i].count
  return floating / n
}

test('pure family registry stays pure while virtual engine families resolve', () => {
  const keys = [...FAMILIES.keys()]
  assert.ok(keys.length >= 300, `expected 300+ pure families, got ${keys.length}`)
  assert.ok(!keys.includes('chimera'), 'chimera must not pollute FAMILIES iteration')
  assert.ok(!keys.includes('grammar'), 'grammar must not pollute FAMILIES iteration')
  assert.ok(FAMILIES.get('chimera'), 'FAMILIES.get("chimera") must resolve')
  assert.ok(FAMILIES.get('grammar'), 'FAMILIES.get("grammar") must resolve')
})

test('every pure family exposes a normalised 6-slot recipe', () => {
  const recipes = listRecipes()
  assert.equal(recipes.length, FAMILIES.size)
  for (const r of recipes) {
    assert.ok(r.id && r.name)
    assert.equal(r.height.length, 2)
    assert.ok(r.height[0] > 0 && r.height[1] >= r.height[0], `${r.id}: invalid height range`)
    for (const s of SLOTS) {
      assert.ok(r.slots[s] && Object.keys(r.slots[s]).length > 0, `${r.id}: empty slot ${s}`)
    }
  }
})

test('chimera compiler splices 300 random pairs cleanly with no errors, floating or budget overruns', () => {
  const ids = [...FAMILIES.keys()]
  let state = 0x5eed1234
  const pick = n => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state % n }

  for (let i = 0; i < 300; i++) {
    const a = ids[pick(ids.length)]
    let b = ids[pick(ids.length)]
    if (b === a) b = ids[(ids.indexOf(a) + 17) % ids.length]
    const seed = 1000 + i * 29
    const g = splice(a, b, seed)
    assert.equal(g.family, 'chimera')
    assert.equal(g.hybrid.a, a)
    assert.equal(g.hybrid.b, b)
    assert.ok(g.name.common && g.name.latin.includes('×'), `${a} × ${b}: missing hybrid name`)

    const m = grow(g, { detail: 0.2 })
    assert.deepEqual(inspect(m), [], `pair ${i} (${a} × ${b}, seed ${seed}) failed inspect`)
    assert.ok(m.triangles <= 45000, `pair ${i} (${a} × ${b}) exceeded low-detail budget: ${m.triangles}`)
    if (!rootless(g.genes)) {
      assert.ok(m.min[1] <= Math.max(0.08, m.height * 0.06), `pair ${i} (${a} × ${b}) floats off ground (minY=${m.min[1]})`)
      const fl = floatingFraction(m)
      assert.ok(fl <= 0.02, `pair ${i} (${a} × ${b}) has ${(fl * 100).toFixed(1)}% floating vertices`)
    }
  }
})

test('chimeras stay under 120k triangles at full detail, are deterministic and survive JSON', () => {
  const pairs = [
    ['netwood', 'glassbriars'], ['emberbrushes', 'lampcups'], ['skerry', 'parasol'],
    ['plumepalm', 'helixwood'], ['starbloom', 'cordwood'], ['veil', 'spirewood'],
    ['weeper', 'netwood'], ['mire', 'glassbriars'],
    ['gourdfield', 'penrose'], ['shelfreef', 'puffbush'],
  ]
  const ids = [...FAMILIES.keys()]
  for (let i = 0; i < pairs.length; i++) {
    const a = FAMILIES.has(pairs[i][0]) ? pairs[i][0] : ids[(i * 31) % ids.length]
    const b = FAMILIES.has(pairs[i][1]) ? pairs[i][1] : ids[(i * 47 + 5) % ids.length]
    const g = splice(a, b, 41 + i * 13, { blend: 0.35 + (i % 3) * 0.2 })
    const m1 = grow(g, { detail: 1 }), m2 = grow(g, { detail: 1 })
    assert.deepEqual(inspect(m1), [], `${a} × ${b} failed full-detail inspect`)
    assert.ok(m1.triangles <= 120000, `${a} × ${b} exceeded 120k budget: ${m1.triangles}`)
    assert.equal(m1.count, m2.count)
    assert.deepEqual(m1.position.slice(0, 600), m2.position.slice(0, 600))

    // Share link (bare) and JSON round-trips reproduce the exact genome and name.
    const round = resolve(JSON.parse(JSON.stringify(g)))
    assert.deepEqual(round, g)
    const stripped = { ...JSON.parse(JSON.stringify(g)) }; delete stripped.name
    assert.deepEqual(resolve(stripped), g)
  }
})

test('body-plan grammar covers all productions, grows clean and survives JSON', () => {
  const seenPlant = new Set(), seenCrown = new Set()
  const walk = node => {
    if (!node) return
    if (['Axis', 'Colony', 'Carpet', 'Nest'].includes(node.op)) seenPlant.add(node.op)
    else seenCrown.add(node.op)
    walk(node.crown); walk(node.sub)
  }
  for (let s = 1; s <= 40; s++) {
    const g = grammarPlant(s * 17)
    assert.equal(g.family, 'grammar')
    assert.ok(g.grammar?.tree && g.grammar?.formula)
    walk(g.grammar.tree)
    const detail = s <= 6 ? 1 : 0.25
    const m = grow(g, { detail })
    assert.deepEqual(inspect(m), [], `grammar seed ${s * 17} (${g.grammar.formula}) failed inspect`)
    assert.ok(m.triangles <= (detail === 1 ? 120000 : 45000), `grammar seed ${s * 17} over budget: ${m.triangles}`)
    const fl = floatingFraction(m)
    assert.ok(fl <= 0.02, `grammar seed ${s * 17} (${g.grammar.formula}) has ${(fl * 100).toFixed(1)}% floating vertices`)
  }
  for (const op of ['Axis', 'Colony', 'Carpet', 'Nest']) assert.ok(seenPlant.has(op), `never expanded ${op}`)
  assert.ok(seenCrown.size >= 4, `expected diverse crowns, saw ${[...seenCrown].join(', ')}`)

  const g = grammarPlant(77)
  const a = grow(g, { detail: 0.4 }), b = grow(g, { detail: 0.4 })
  assert.equal(a.count, b.count)
  assert.deepEqual(a.position.slice(0, 600), b.position.slice(0, 600))
  assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g)
  const bare = { ...JSON.parse(JSON.stringify(g)) }; delete bare.name
  assert.deepEqual(resolve(bare), g)

  const crossed = crossTrees(expandGrammar(11), expandGrammar(22), 33)
  const mutated = mutateTree(crossed, 44)
  assert.ok(formatTree(mutated).length > 3)
  assert.ok(Object.keys(GRAMMAR.Plant).length >= 4 && Object.keys(GRAMMAR.Crown).length >= 5)
})

test('name algebra has 40+ morphemes and every named species builds what it says', () => {
  assert.ok(Object.keys(PREFIXES).length >= 40, `expected >= 40 prefixes, got ${Object.keys(PREFIXES).length}`)
  assert.ok(Object.keys(SUFFIXES).length >= 30, `expected >= 30 suffixes, got ${Object.keys(SUFFIXES).length}`)
  assert.ok(Object.keys(MORPHEMES).length >= 70)

  const cases = [
    ['Frostlamp', g => g.genes.frost > 0.5 && g.tip === 'lantern'],
    ['Glassbriars', g => g.stem === 'glass' && g.genes.thorns > 0.4],
    ['Emberbrushes', g => g.genes.molten > 0.5 && g.growth === 'plumes'],
    ['Lampcups', g => g.tip === 'lantern' && g.genes.spark > 0.4],
    ['Netcrown', g => g.stem === 'lattice' && g.tip === 'crown'],
    ['Thornspire', g => g.genes.thorns > 0.5 && g.form === 'spire'],
    ['Opalveil', g => g.genes.iridescence > 0.5 && g.cover === 'curtain'],
    ['Gridpalm', g => g.genes.angles > 0.5 && g.tip === 'plume'],
    ['Stairbell', g => g.genes.steps > 0.5 && g.tip === 'lantern'],
    ['Driftorb', g => g.genes.hover > 0.3 && g.roots === 'none' && g.tip === 'sporeglobe'],
    ['Ironshard', g => g.genes.plating > 0.5 && g.tip === 'shard'],
    ['Moonlily', g => g.tip === 'sporeglobe' || g.tip === 'maskflower'],
  ]
  for (const [label, check] of cases) {
    const parsed = parseName(label)
    assert.ok(parsed.prefixes.length >= 1 && parsed.suffix, `${label} failed to parse cleanly`)
    const g = speciesFromName(label)
    assert.equal(g.name.common, label)
    assert.ok(check(g), `${label} did not carry its promised traits`)
    const m = grow(g, { detail: 0.4 })
    assert.deepEqual(inspect(m), [], `${label} failed inspect`)
    assert.ok(m.triangles <= 120000, `${label} exceeded triangle budget`)
    if (!rootless(g.genes)) {
      const fl = floatingFraction(m)
      assert.ok(fl <= 0.02, `${label} has ${(fl * 100).toFixed(1)}% floating vertices`)
    }
    assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g)
    const stripped = { ...JSON.parse(JSON.stringify(g)) }; delete stripped.name
    assert.deepEqual(resolve(stripped), g)
    const desc = describeName(g)
    assert.ok(desc.common && desc.latin)
    assert.ok((PREFIXES[desc.prefix]?.score?.(g) ?? 0) > 0, `describeName(${label}) picked untruthful prefix ${desc.prefix}`)
  }
})

test('vary and evolve work cleanly on chimeras, grammar plants and named species', () => {
  const ids = [...FAMILIES.keys()]
  const samples = [
    splice(ids[0], ids[19 % ids.length], 55),
    grammarPlant(88),
    speciesFromName('Frostlamp', 99),
  ]
  for (const g of samples) {
    const v = vary(g, 123), e = evolve(g, 456, ['pigment'])
    assert.deepEqual(e.palette, g.palette)
    assert.deepEqual(inspect(grow(v, { detail: 0.25 })), [])
    assert.deepEqual(inspect(grow(e, { detail: 0.25 })), [])
  }
})
