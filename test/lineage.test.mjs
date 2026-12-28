// Breeding: children take after both parents, hidden traits come back, close kin are refused, and a server can check it all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createLineage, cross, FAMILIES, grow, PALETTES, resolve, splice, TIERS, BREED_TRAITS as TRAITS, verifyLineage } from '../src/index.js'
import { hex, toHex, tune } from '../src/core/color.js'

const bare = ({ name, ...g }) => g
const coat = p => { const q = typeof p.genome.palette === 'string' ? PALETTES[p.genome.palette] : p.genome.palette, o = {}; for (const k of ['stem', 'disc']) o[k] = p.genome.hue ? toHex(tune(hex(q[k]), 0, 1, p.genome.hue)) : q[k]; return o }
const PAIRS = [['weeper', 'starbloom'], ['ribcolumn', 'bellvine'], ['oak', 'veilbell'], ['netwood', 'gillcap'], ['parasol', 'anemone'], ['plumepalm', 'snapjaw'], ['starbloom', 'starbloom'], ['kelp', 'briarrose']]

test('cross and splice give what they gave before breeding was added', () => {
  const sha = x => createHash('sha256').update(typeof x === 'string' ? x : new Uint8Array(x.buffer, x.byteOffset, x.byteLength)).digest('hex').slice(0, 16), a = resolve({ family: 'netwood', seed: 5 }), b = resolve({ family: 'gillcap', seed: 9 })
  const got = [cross(a, b, 3), splice(a, b, 3), splice('oak', 'puffbush', 4, { mode: 'graft' }), splice('kelp', 'briarrose', 7, { mode: 'graft', slots: { skeleton: 'b', stem: 'b', covering: 'a', organ: 'a', growth: 'a', roots: 'b' } })].map(g => [sha(JSON.stringify(g)), sha(grow(g, { detail: 0.3 }).position)].join(':'))
  assert.deepEqual(got, GOLDEN)
})
// The first two have a gillcap for a parent and the last a briarrose, which were drawn again: they changed with them on 28 December 2026, and only they.
const GOLDEN = ['267cf60b0f91baa8:6593e33e000285f4', '4d42c458dc484680:44f24e5da27343bb', 'c2813f2d1da5f691:fc066484c76b7c15', 'c95b7a06aa60e4b6:52b6a3c31c20ee04']

test('children of two kinds carry both: one body, the other heads, and colours from each', () => {
  const l = createLineage({ seed: 4 })
  for (const [a, b] of PAIRS) {
    const A = l.found({ family: a, seed: 21 }), B = l.found({ family: b, seed: 44 }), { ok, children } = l.breed(A, B); assert.ok(ok); assert.equal(children.length, 4)
    for (const c of children) {
      if (a !== b) { assert.deepEqual(new Set([c.genome.hybrid.a, c.genome.hybrid.b]), new Set([a, b])); assert.notEqual(c.genome.hybrid.slots.skeleton, c.genome.hybrid.slots.organ) } else assert.equal(c.genome.family, a)
      const lo = Math.min(A.genome.height, B.genome.height), hi = Math.max(A.genome.height, B.genome.height); assert.ok(c.genome.height >= lo * 0.4 && c.genome.height <= hi * 1.7)
      assert.deepEqual(bare(resolve(JSON.parse(JSON.stringify(c.genome)))), bare(c.genome)) // a plain genome: links and exports keep it
      // Stems from one parent's palette, heads from the other's (or a new colour altogether).
      if (!c.traits.some(t => t.id === 'ghost' || t.id === 'ink') && !c.sports.length) assert.deepEqual(new Set([[A, B].findIndex(p => coat(p).stem === c.genome.palette.stem), [A, B].findIndex(p => coat(p).disc === (c.genome.hybrid?.coat ?? c.genome.palette).disc)]), new Set([0, 1]))
    }
    assert.ok(new Set(children.map(c => JSON.stringify(c.genome))).size === 4)
  }
})

test('a bred plant keeps its parent body at every distance, whole and in budget', () => {
  const l = createLineage({ seed: 4 })
  for (const [a, b] of PAIRS.slice(1, 6)) { const c = l.breed(l.found({ family: a, seed: 21 }), l.found({ family: b, seed: 44 }), { count: 1 }).children[0]
    for (const [detail, most] of [[0.2, 46000], [0.5, 125000]]) { const m = grow(c.genome, { detail }); assert.ok(m.triangles > 60 && m.triangles < most, `${a}x${b} ${detail}: ${m.triangles}`); assert.ok(m.position.every(Number.isFinite)); assert.ok(m.hybridReport.actualMode === 'graft' || m.hybridReport.fallbackReason === 'host-no-custom-build', `${a}x${b}: ${m.hybridReport.fallbackReason}`) } }
})

test('the same lineage, pair and litter are the same children; the next litter is not', () => {
  const run = () => { const l = createLineage({ seed: 11 }), a = l.found({ family: 'oak', seed: 1 }), b = l.found({ family: 'kelp', seed: 2 }); return [l.breed(a, b), l.breed(b, a), l.breed(a, b, { seed: 'x' })].map(r => r.children.map(c => c.genome)) }
  const [x, y, z] = run(); assert.deepEqual(run(), [x, y, z]); assert.notDeepEqual(x, y); assert.notDeepEqual(y, z)
})

test('a hidden trait skips a generation and comes back about one time in four', () => {
  const l = createLineage({ seed: 2, limit: 1 }), a = l.found({ family: 'starbloom', seed: 5, genes: { turing: 0.9 } }), b = l.found({ family: 'starbloom', seed: 6, genes: { turing: 0 } })
  assert.ok(a.traits.some(t => t.id === 'maze')); b.genotype.traits.maze = [0, 0]
  const kids = l.breed(a, b, { count: 8 }).children; assert.ok(kids.every(c => !c.traits.some(t => t.id === 'maze'))); assert.ok(kids.filter(c => c.secret.includes('maze')).length >= 7)
  const n = 240, grand = l.breed(kids[0], kids[1], { count: n }).children.filter(c => c.traits.some(t => t.id === 'maze')); assert.ok(grand.length > n * 0.16 && grand.length < n * 0.35, `${grand.length} of ${n}`)
  assert.ok(grand[0].genome.genes.turing > 0.8)
})

test('matter is half as strong with one parent, whole with two', () => {
  const l = createLineage({ seed: 3, limit: 1 }), a = l.found({ family: 'netwood', seed: 5, genes: { frost: 0.8 } }), b = l.found({ family: 'netwood', seed: 6, genes: { frost: 0 } }), c = l.found({ family: 'netwood', seed: 7, genes: { frost: 0.8 } })
  const mean = r => r.children.reduce((s, k) => s + k.genome.genes.frost, 0) / r.children.length; assert.ok(Math.abs(mean(l.breed(a, b, { count: 12 })) - 0.4) < 0.08); assert.ok(Math.abs(mean(l.breed(a, c, { count: 12 })) - 0.8) < 0.08)
})

test('grandparent kinds return pure from two hybrids', () => {
  const l = createLineage({ seed: 5, limit: 1 }), kids = l.breed(l.found({ family: 'oak', seed: 1 }), l.found({ family: 'gillcap', seed: 2 })).children, g = l.breed(kids[0], kids[1], { count: 80 }).children, pure = g.filter(c => c.genome.family !== 'chimera')
  assert.ok(pure.length > 25 && pure.length < 55, `${pure.length} of 80`); assert.deepEqual(new Set(pure.map(c => c.genome.family)), new Set(['oak', 'gillcap']))
})

test('kinship is counted and close kin are refused', () => {
  const l = createLineage({ seed: 6 }), a = l.found({ family: 'oak', seed: 1 }), b = l.found({ family: 'kelp', seed: 2 }), c = l.found({ family: 'netwood', seed: 3 })
  const [s, t] = l.breed(a, b).children, [h] = l.breed(a, c).children
  assert.equal(l.kinship(a, b), 0); assert.equal(l.kinship(s, t), 0.25); assert.equal(l.kinship(a, s), 0.25); assert.equal(l.kinship(s, h), 0.125); assert.equal(l.canBreed(a, a).ok, false)
  const u = l.breed(s, t), [x, y] = u.children; assert.equal(x.inbred, 0.25); assert.equal(l.kinship(x, y), 0.375); const no = l.breed(x, y); assert.equal(no.ok, false); assert.equal(no.children.length, 0); assert.match(no.why, /related/)
  assert.ok(l.breed(x, c).ok) // new blood mends it
  assert.equal(l.breed(x, c).children[0].inbred, 0)
})

test('rarity is measured, repeatable, and hidden pairs earn the high tiers', () => {
  const l = createLineage({ seed: 7 }), a = l.found({ family: 'starbloom', seed: 5 }), r = l.rarity(a); assert.deepEqual(l.rarity(a), r); assert.ok(r.novelty >= 0 && r.novelty <= 1); assert.equal(TIERS[r.tier].name, r.name)
  const plain = { ...a, traits: [], sports: [] }, two = { ...a, traits: ['ghost', 'giant'].map(id => ({ id })), sports: [] }
  const odds = p => p.traits.reduce((n, t) => n - Math.log2(TRAITS[t.id].wild ** 2), 0); assert.ok(odds(two) > 12 && odds(plain) === 0)
})

test('it saves small, loads to the same tree, and a server catches a forged child', () => {
  const l = createLineage({ seed: 8 }), a = l.found({ family: 'oak', seed: 1 }), b = l.found({ family: 'kelp', seed: 2, genes: { frost: 0.5 } }), c = l.found(splice('netwood', 'gillcap', 5)), r = l.breed(a, b), q = l.breed(r.children[0], c); l.keep(q.children[1]); l.rarity(q.children[1])
  const text = JSON.stringify(l), m = createLineage({ save: JSON.parse(text) }); assert.ok(text.length < 4500, `${text.length} bytes`)
  assert.deepEqual([...m.plants.values()], [...l.plants.values()]); assert.equal(JSON.stringify(m), text); assert.deepEqual(m.kept.map(p => p.id), [q.children[1].id]); assert.deepEqual(m.book(), l.book())
  assert.deepEqual(m.breed(a.id, b.id).children.map(p => p.genome), l.breed(a, b).children.map(p => p.genome)) // and goes on the same
  const good = { id: q.children[1].id, genome: q.children[1].genome }; assert.deepEqual(verifyLineage(JSON.parse(text), [good]), { ok: true, wrong: [] })
  assert.equal(verifyLineage(JSON.parse(text), [{ ...good, genome: { ...good.genome, genes: { ...good.genome.genes, crystal: 1 } } }]).ok, false)
  const forged = JSON.parse(text); forged.plants.push([99, a.id, a.id, 5]); assert.equal(verifyLineage(forged).ok, false)
})

test('pruning forgets seedlings but not ancestors, and the book remembers', () => {
  const l = createLineage({ seed: 9 }), a = l.found({ family: 'oak', seed: 1 }), b = l.found({ family: 'kelp', seed: 2 }), kids = l.breed(a, b).children, more = l.breed(kids[0], l.found({ family: 'netwood', seed: 3 })).children; l.keep(more[2]); const born = l.book().born
  assert.equal(l.prune(), 6); assert.deepEqual([...l.plants.keys()], [a.id, b.id, kids[0].id, 7, more[2].id]); assert.equal(l.book().born, born); assert.ok(l.tree(more[2]).parents[0].parents.length === 2)
  assert.deepEqual([...createLineage({ save: JSON.parse(JSON.stringify(l)) }).plants.keys()].sort((x, y) => x - y), [...l.plants.keys()])
})

test('named and grammar plants are turned away with a reason; every trait can be put on', () => {
  assert.throws(() => createLineage().found({ family: 'chimera', seed: 1, formula: { input: 'Frostlamp', prefixes: ['frost'], suffix: 'lamp' } }), /parents/)
  for (const [id, t] of Object.entries(TRAITS)) { const g = structuredClone(resolve({ family: 'starbloom', seed: 3, palette: { ...resolve({ seed: 1 }).palette && { base: '#101010', stem: '#204020', top: '#408040', disc: '#e04040', throat: '#200808', rim: '#f08080', tip: '#ffe0e0', thread: '#ffffff', glow: '#40ffa0', glow2: '#a040ff' } } })), p = { palette: g.palette, height: 1 }, was = JSON.stringify([g.genes, p]); t.put(g.genes, 0.9, p); assert.notEqual(JSON.stringify([g.genes, p]), was, id) }
  assert.ok(FAMILIES.size > 100)
})
