import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { bakeMatter, COLUMNS, elementAt, elementOf, ELEMENTS, evolve, EXOTICS, FAMILIES, grow, infuse, infuseFrom, loreOf, matterFrom, plainOf, PLANETS, reactionOf, resolve, ROWS, speciesOf, STATES, STRUCTURES, tagsOf, traceElements } from '../src/index.js'
import { wordless } from '../src/elements/lore.js'
import { ELEMENT_PIECES } from '../src/families/elements.js'
import { gemCut } from '../src/parts/element-kit.js'
import { SAMPLES } from '../src/parts/element-samples.js'
import { MOTIFS } from '../src/parts/element-motifs.js'
import { ACTS } from '../src/parts/exotic-acts.js'
import { inspect } from '../tools/check.mjs'

const ALL = [...ELEMENTS, ...EXOTICS], same = (a, b) => ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'index'].every(k => Buffer.from(a[k].buffer, a[k].byteOffset, a[k].byteLength).equals(Buffer.from(b[k].buffer, b[k].byteOffset, b[k].byteLength)))
const changed = (a, b) => { let n = 0; const N = Math.min(a.count, b.count); for (let i = 0; i < N; i++) if (Math.abs(a.ink[i * 4] - b.ink[i * 4]) + Math.abs(a.ink[i * 4 + 1] - b.ink[i * 4 + 1]) + Math.abs(a.ink[i * 4 + 2] - b.ink[i * 4 + 2]) > 24) n++; return n / N }

test('the table is whole, and its rules hold', () => {
  assert.equal(ELEMENTS.length, COLUMNS.length * ROWS.length); assert.equal(ALL.length, 160); assert.equal(new Set(ALL.map(e => e.symbol)).size, 160); assert.equal(new Set(ALL.map(e => e.name)).size, 160); assert.deepEqual(wordless(), [])
  for (const e of ELEMENTS) { assert.ok(e.name.endsWith(COLUMNS[e.col - 1].end), `${e.name} has its family's ending`); assert.equal(e.col + e.mirror, 17); assert.ok(STATES.includes(e.state) && STRUCTURES.includes(e.structure), e.name); assert.ok(SAMPLES[e.symbol], `${e.name} has a specimen`); assert.equal(elementOf(e.name), e); assert.equal(elementOf(e.number), e); assert.equal(elementAt(e.column, e.row), e); if (e.row === 6) assert.ok(e.weight < 0, `${e.name} falls upwards`); if (e.row === 7) assert.ok(Math.abs(e.weight) < 0.01, `${e.name} weighs nothing`); const L = loreOf(e); assert.ok(L.say && L.does && L.found, e.name) }
  for (const e of EXOTICS) { assert.equal(elementOf(e.number), e); assert.ok(e.name.endsWith('on'), e.name); assert.ok(SAMPLES[e.symbol] && MOTIFS[e.part] && ACTS[e.symbol]?.paint, `${e.name} has a specimen, something it grows and an effect`); for (const k of ['light', 'weight', 'time', 'near']) assert.ok(e.rule[k], `${e.name} ${k}`); assert.equal(matterFrom(e.symbol).exotic, e.symbol) } assert.equal(new Set(EXOTICS.map(e => e.part)).size, 32); assert.equal(reactionOf('Con', 'Gl').kind, 'annihilate')
  assert.equal(reactionOf('Ci', elementAt('veil', 1)).kind, 'lock'); assert.equal(reactionOf('Ci', 'Ci').kind, 'isotope'); assert.deepEqual(reactionOf('Ci', 'Fz'), reactionOf('Fz', 'Ci'))
})

test('a recipe always makes the same matter, in plain data, with a name by rule', () => {
  const names = new Set(), kinds = new Set(), forms = new Set()
  for (let s = 1; s <= 300; s++) { const m = matterFrom(s); assert.deepEqual(JSON.parse(JSON.stringify(m)), m); assert.deepEqual(matterFrom(m.recipe), m); assert.deepEqual(matterFrom(m), m); assert.ok(STRUCTURES.includes(m.structure.kind) && STATES.includes(m.state)); for (const c of Object.values(m.color)) assert.match(c, /^#[0-9a-f]{6}$/); for (const v of Object.values(m.surface)) assert.ok(v >= 0 && v <= 1); names.add(m.name); kinds.add(m.kind); forms.add(m.structure.kind) }
  assert.ok(names.size > 280, `${names.size} names of 300`); assert.ok(kinds.size >= 7, [...kinds].join()); assert.ok(forms.size >= 14, [...forms].join())
  assert.ok(Array.from({ length: 80 }, (_, i) => matterFrom({ any: i })).some(m => m.exotic)); assert.deepEqual(matterFrom(5).recipe, { mix: [['Px', 0.845], ['Ml', 0.155]], purity: 0.663 }, 'a bare seed is the matter it was before the table grew')
  assert.equal(matterFrom({ mix: { Cindar: 1 } }).name, 'Cindar'); assert.equal(matterFrom({ mix: { Ci: 0.95, Fz: 0.05 } }).name, 'Sparked Cindar'); assert.throws(() => matterFrom({ mix: { Unknown: 1 } }), /Unknown element/)
  const gild = matterFrom('Gl').physics; assert.equal(matterFrom({ mix: { Gl: 1 }, temperature: gild.melts + 200 }).state, 'liquid'); assert.equal(matterFrom({ mix: { Gl: 1 }, temperature: gild.boils * 1.3 }).state, 'gas')
})

test('baked maps join at their edges', () => {
  for (const kind of ['Ci', 'Dx', 'Gl', 7, 12, 23]) {
    const n = 96, b = bakeMatter(matterFrom(kind), { size: n }); assert.equal(b.colour.length, n * n * 4); assert.equal(b.roughness.length, n * n)
    let inside = 0, seam = 0; for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) { seam += Math.abs(b.colour[(j * n + n - 1) * 4 + c] - b.colour[j * n * 4 + c]); for (let i = 0; i < n - 1; i += 5) inside += Math.abs(b.colour[(j * n + i + 1) * 4 + c] - b.colour[(j * n + i) * 4 + c]) / Math.ceil((n - 1) / 5) } assert.ok(seam < inside * 3 + n * 6, `${kind}: seam ${seam}, inside ${inside}`)
  }
})

test('a plant without an element is the plant it always was; with one it changes a little, then a lot', () => {
  for (const [family, seed] of [['starbloom', 5], ['netwood', 3], ['phantomquartz', 11]]) {
    const plain = grow({ family, seed }, { detail: 0.2 }), g = resolve({ family, seed }); assert.ok(!('infused' in g)); assert.ok(same(plain, grow(infuse(g, 'Gl', 0), { detail: 0.2 }))); const at = [0.2, 0.6, 1].map(k => changed(plain, grow({ ...infuse(g, 'Gl', k), genes: g.genes }, { detail: 0.2 }))); assert.ok(at[0] < at[2] && at[1] <= at[2] + 0.02 && at[2] > 0.6, `${family} ${at}`)
    const a = infuse(g, { mix: { Hr: 0.7, Td: 0.3 } }, 0.8); assert.ok(same(grow(a, { detail: 0.2 }), grow(JSON.parse(JSON.stringify(a)), { detail: 0.2 })), 'the same from a saved genome')
  }
})

test('a matter comes out again: the plant as it was, in every family', () => {
  const J = JSON.stringify; for (const family of FAMILIES.keys()) { const p = resolve({ family, seed: 3 }), g = JSON.parse(J(infuse(p, { mix: { Umb: 0.6, Hr: 0.4 } }, 0.8))); assert.equal(J(plainOf(g)), J(p), family); assert.equal(J(infuse(g, 'Gl')), J(infuse(p, 'Gl')), `${family}: a second one takes the place of the first`); const { name, ...bare } = g; assert.deepEqual(resolve(bare).name, name) }
  const g = infuse({ family: 'starbloom', seed: 5 }, 'Gl', 0.8); assert.deepEqual(evolve(g, 9), evolve(plainOf(g), 9), 'its children start plain'); assert.equal(plainOf({ ...g, palette: 'Void bloom', hue: 7 }).palette, 'Void bloom'); assert.equal(plainOf({ ...g, hue: 9 }).hue, plainOf(g).hue + 9)
})
test('every element and exotic matter goes into a plant soundly', () => { for (const e of ALL) { const m = grow(infuse({ family: 'starbloom', seed: 1 + e.number % 5 }, e, 0.9), { detail: 0.3 }); assert.deepEqual(inspect(m), [], e.name) } })

test('worlds: trace elements are the same each time, and plants take them up only when asked', () => {
  for (const [name, p] of Object.entries(PLANETS)) { const t = traceElements(p); assert.deepEqual(t, traceElements(p)); assert.ok(t.length >= 3 && t.every(x => elementOf(x.element) && x.share > 0), name); assert.ok(!speciesOf(p, 3).infused); const g = speciesOf({ ...p, elements: true }, 3); assert.ok(g.infused?.mix.length, name); assert.equal(g.family, speciesOf(p, 3).family) }
  assert.equal(elementOf(traceElements(PLANETS['Ice moon'])[0].element).column, 'frost'); assert.ok(infuseFrom(PLANETS['Lava world'], resolve({ family: 'netwood', seed: 2 })).infused)
})

test('specimens: every element and every hero piece is sound, light enough, and the same each time', () => {
  for (const e of ALL) { const m = grow({ family: 'elsample', seed: e.number }, { detail: 0.3 }); assert.deepEqual(inspect(m), [], e.name); assert.ok(m.triangles < 45000, `${e.name} ${m.triangles}`) }
  for (const id of ELEMENT_PIECES) { const f = FAMILIES.get(id); assert.ok(f.late && f.about && f.echo && f.nouns.length && tagsOf(id).length, id); const m = grow({ family: id, seed: 7 }, { detail: 0.3 }); assert.deepEqual(inspect(m), [], id); assert.ok(same(m, grow({ family: id, seed: 7 }, { detail: 0.3 })), id); if (id !== 'elsample') assert.ok(!same(m, grow(infuse({ family: id, seed: 7 }, 'Rr', 1), { detail: 0.3 })), `${id} can be made of an element`) }
  for (const c of ['brilliant', 'emerald', 'marquise', 'rose', 'star', 'pear', 'cushion', 'trillion', 'briolette']) assert.ok(gemCut(c).length >= 20, c); assert.ok(existsSync(new URL('../examples/elements/table.webp', import.meta.url)))
})
