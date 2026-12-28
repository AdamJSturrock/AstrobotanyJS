import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cross, FAMILIES, genesOf, grow, PLANETS, pose, REMADE, resolve, speciesOf, tagsOf, vary, worldOf } from '../src/index.js'
import { drawn, rare } from '../src/families/registry.js'
import { SOFT } from '../src/parts/goo-matter.js'
import { dryOf, softLight, wetOf } from '../src/parts/goo-light.js'
import { dripping, letGo, stretch, wobble } from '../src/motion.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const IDS = ['medusatree', 'jellygarden', 'spawncurtain', 'slimereef', 'spongepump', 'tarbubbler', 'honeytree', 'goofountain', 'lathertree', 'mouldcity', 'waxcathedral', 'puddingstack', 'mucusnet', 'silkloom', 'gasjelly', 'syruplamp', 'cloudloaf', 'membranekite', 'dropletshoal', 'smokewillow', 'slushspire', 'frostgel', 'meltglass', 'splashcrown']
/** Things held inside clear jelly, or in the air by a plant that is nothing but drops, touch nothing on purpose. */
const HOLDS = new Set(['medusatree', 'jellygarden', 'spawncurtain', 'puddingstack', 'gasjelly', 'frostgel', 'dropletshoal', 'splashcrown', 'smokewillow', 'cloudloaf', 'syruplamp', 'slimereef', 'mucusnet', 'mouldcity'])
const DRY = new Set(['wax', 'furry', 'silk', 'froth', 'gauze']), wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k])
const sum = m => [m.count, m.position.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0), m.glow.reduce((s, x) => s + x, 0), m.ink.reduce((s, x) => s + x, 0)].join()

/** Closed solid surfaces that are inside out would vanish in the browser: how many have a volume below 0. Strings, open at their ends, have none. */
function insideOut(m) {
  const P = m.position, I = m.index, up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, vol = new Map(), size = new Map(), edges = new Map(), open = new Set()
  for (let t = 0; t < m.solidCount; t += 3) { up[find(I[t + 1])] = find(I[t]); up[find(I[t + 2])] = find(I[t]) }
  for (let t = 0; t < m.solidCount; t += 3) {
    const r = find(I[t]), [a, b, c] = [0, 1, 2].map(e => [0, 1, 2].map(k => P[I[t + e] * 3 + k] - P[r * 3 + k])); vol.set(r, (vol.get(r) ?? 0) + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])); size.set(r, (size.get(r) ?? 0) + 1)
    for (let k = 0; k < 3; k++) { const x = I[t + k], y = I[t + (k + 1) % 3], key = Math.min(x, y) * m.count + Math.max(x, y); edges.set(key, (edges.get(key) ?? 0) + 1) }
  }
  // An edge with one triangle is an opening, unless it has no length: the ring of points at a pole.
  for (const [key, n] of edges) if (n === 1) { const x = Math.floor(key / m.count) * 3, y = key % m.count * 3; if (Math.hypot(P[x] - P[y], P[x + 1] - P[y + 1], P[x + 2] - P[y + 2]) > m.height * 1e-6) open.add(find(x / 3)) }
  return [...vol].filter(([r, v]) => v < 0 && size.get(r) > 60 && !open.has(r)).length
}

test('24 families, late, tagged, described, each with its matter', () => {
  assert.equal(IDS.length, 24)
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f?.late && f.ownMatter && f.about && f.echo && f.poster && f.nouns.length, id); assert.ok(tagsOf(id).length, id); assert.ok(SOFT.some(k => f.genes[k]?.[0] > 0.4), `${id} wears nothing`) }
})

test('bare seeds, worlds and genomes stay as they were', () => {
  assert.deepEqual([1, 7, 42, 99, 1234].map(seed => resolve({ seed }).family), ['starbloom', 'pelt', 'hydrangeacloud', 'vegcarrot', 'phycatenoid'])
  assert.deepEqual([1, 2, 3].map(s => speciesOf(PLANETS['Ocean world'], s).family), ['crownurchin', 'arteryarch', 'vacuole'])
  assert.ok(!drawn().some(id => IDS.includes(id)))
  for (const k of SOFT) { assert.ok(rare(k)); for (const seed of [3, 50, 777]) assert.ok(!(k in resolve({ seed }).genes), `${k} got into a plain genome`); assert.ok(!(k in resolve({ family: 'netwood', seed: 2, genes: { [k]: 0 } }).genes)) }
  for (const p of ['Ocean world', 'Lava world', 'Gas giant skies']) for (const id of IDS.slice(0, 24)) if (worldOf(PLANETS[p]).families.has(id)) assert.equal(speciesOf(worldOf(PLANETS[p]), 4, { family: id }).family, id)
})

// The prints were taken with node 22. Another version rounds the last bit of a sine another way, so it is compared there only.
test('plants that wear none of it are byte for byte what they were', { skip: !process.version.startsWith('v22.') }, () => {
  // Hashes of what these grew to before soft matter came (commit 129e5a9). Where a family has been drawn again since, they are of its first
  // edition, which has to be asked for: its genome then says `edition: 1`, which is taken out again before it is compared.
  const want = JSON.parse(readFileSync(new URL('./goo-before.json', import.meta.url), 'utf8'))
  for (const [k, was] of Object.entries(want)) {
    const [family, seed, genes] = JSON.parse(k), first = REMADE.has(family) ? { edition: 1 } : {}, m = grow({ family, seed, ...first, ...(genes ? { genes } : {}) }, { detail: 0.25 }), { edition, ...genome } = m.genome, h = createHash('sha1')
    for (const a of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index']) if (m[a]) h.update(new Uint8Array(m[a].buffer, m[a].byteOffset, m[a].byteLength))
    assert.equal(edition, first.edition, k); h.update(JSON.stringify(genome)); assert.equal(h.digest('hex').slice(0, 12), was, k); assert.ok(!('drips' in m), k)
  }
})

test('soft genes are inherited, varied and mixed', () => {
  const a = resolve({ family: 'netwood', seed: 3, genes: { honey: 1 } }), b = resolve({ family: 'netwood', seed: 4 }); assert.equal(a.genes.honey, 1)
  assert.equal(vary(a, 9).genes.honey, 1); let some = 0; for (let s = 1; s < 12; s++) { const c = cross(a, b, s).genes.honey ?? 0; assert.ok(c >= 0 && c <= 1); some += c } assert.ok(some > 1)
  const plain = cross(b, resolve({ family: 'starbloom', seed: 5 }), 7); for (const k of SOFT) assert.ok(!(k in plain.genes))
})

test('every matter changes any plant: sound, in budget, its own way, and it goes all over at 1', () => {
  for (const [family, seed] of [['netwood', 25], ['starbloom', 5], ['rosette', 7], ['anemone', 3]]) {
    const plain = grow({ family, seed }, { detail: 0.2 }), seen = new Set([sum(plain)])
    for (const k of SOFT) {
      const what = `${family} in ${k}`, m = grow({ family, seed, genes: { [k]: 1 } }, { detail: 0.2 }), s = sum(m); assert.deepEqual(inspect(m), [], what); assert.ok(m.triangles < 45000, `${what}: ${m.triangles}`); assert.ok(!seen.has(s), what); seen.add(s)
      let worn = 0; for (let i = 0; i < m.count; i++) { const g = m.skin[i * 4 + 1] / 255; worn += DRY.has(k) ? dryOf(g) : wetOf(g) } assert.ok(worn / m.count > 0.55, `${what} covers ${(worn / m.count).toFixed(2)}`)
      const half = sum(grow({ family, seed, genes: { [k]: 0.3 } }, { detail: 0.2 })); assert.ok(half !== s && half !== sum(plain), `${what} at 0.3`)
    }
  }
  for (const k of SOFT) { const m = grow({ family: 'netwood', seed: 25, genes: { [k]: 1 } }); assert.ok(m.triangles < 200000, `${k}: ${m.triangles}`); assert.equal(joins(m).floating <= (k === 'jelly' ? 400 : 3), true, `${k} floats ${joins(m).floating}`) }
})

test('families: sound geometry, weight, one size at every detail', () => {
  for (const family of IDS) for (const seed of [11, 305]) {
    const hero = grow({ family, seed }), size = wide(hero), what = `${family} ${seed}`; assert.deepEqual(inspect(hero), [], what); assert.equal(insideOut(hero), 0, `${what} inside out`); assert.ok(hero.triangles < 200000, `${what}: ${hero.triangles}`); assert.ok(hero.triangles > 6000, `${what} is bare: ${hero.triangles}`)
    const m = grow({ family, seed }, { detail: 0.2 }); assert.deepEqual(inspect(m), [], what); assert.ok(m.triangles < 45000, `${what} at 0.2: ${m.triangles}`); wide(m).forEach((w, k) => assert.ok(Math.abs(w - size[k]) < 0.25 * Math.max(...size), `${what} changes size: ${w} against ${size[k]}`))
    assert.ok(hero.max[1] < hero.genome.height * 1.25 && hero.max[1] > hero.genome.height * 0.6, `${what}: ${hero.max[1]} of ${hero.genome.height}`)
    if (!HOLDS.has(family)) assert.ok(joins(m).floating <= 2, `${what} floats ${joins(m).floating}`)
    assert.ok(hero.glow.some((g, i) => i % 4 === 3 && g > 60), `${family} has no light`)
  }
})

test('the same plant every time, and every dial of a family does something', () => {
  for (const family of IDS) {
    const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 }), at = (g, detail = 0.12) => sum(grow({ ...base, genes: { ...base.genes, ...g } }, { detail })); assert.equal(at({}), at({}), family)
    for (const [k, r] of Object.entries(f.genes)) if (r.length >= 5) assert.ok([0.12, 0.6].some(d => at({ [k]: G[k].min }, d) !== at({ [k]: G[k].max }, d)), `${family}.${k} does nothing`)
  }
})

test('drips: told to everyone, stretching slowly, let go together with the drop', () => {
  const m = grow({ family: 'netwood', seed: 25, genes: { goo: 1 } }, { detail: 0.3 }); assert.ok(m.drips.length > 4)
  for (const d of m.drips) { assert.deepEqual(d.dir, [0, -1, 0]); assert.equal(d.role, 'drip'); assert.ok(d.r > 0 && d.period > 0 && d.long > 0 && d.phase >= 0 && d.phase < 1 && d.p.every(Number.isFinite) && d.p[1] >= 0) }
  assert.equal(dripping({}), null); assert.equal(stretch(0), 0); assert.ok(stretch(0.3) < stretch(0.6) && stretch(0.6) < stretch(letGo - 0.001) && stretch(0.95) < 0.05)
  // The low end of a drip hangs lower just before its drop goes than just after.
  const d = m.drips[0], low = t => { const p = pose(m, { time: t }); let y = 1e9; for (let i = 0; i < m.count; i++) if (Math.hypot(m.position[i * 3] - d.p[0], m.position[i * 3 + 1] - d.p[1], m.position[i * 3 + 2] - d.p[2]) < d.r * 0.4) y = Math.min(y, p[i * 3 + 1]); return y }, t0 = ((letGo - d.phase + 2) % 1) * d.period + d.period
  assert.ok(low(t0 - 0.1) < low(t0 + d.period * 0.09) - d.long * 0.4, `${low(t0 - 0.1)} ${low(t0 + d.period * 0.09)} ${d.long}`)
})

test('jelly wobbles when touched, rings down, and holds still at its foot', () => {
  const m = grow({ family: 'puddingstack', seed: 7 }, { detail: 0.2 }), H = m.height, touch = { at: [H * 0.3, H * 0.6, 0], began: 100, ended: 100.2 }, far = t => { const a = pose(m, { time: t, touch }), b = pose(m, { time: t }); let k = 0; for (let i = 0; i < a.length; i++) k = Math.max(k, Math.abs(a[i] - b[i])); return k / H }
  const early = Math.max(...[100.3, 100.5, 100.7].map(far)), late = Math.max(...[106, 106.3, 106.6].map(far)); assert.ok(early > 0.012, `moves ${early}`); assert.ok(late < early * 0.2, `still moving ${late}`)
  assert.deepEqual(wobble([0.1, 0, 0.2], 1, 1, 5).map(x => +x.toFixed(6)), [0.1, 0, 0.2]); assert.ok(pose(m, { time: 3 }).every(Number.isFinite))
})

test('light: no two matters look alike, and bare skin is left alone', () => {
  const look = (w, gloss) => [0.15, 0.6, 0.95].flatMap(facing => softLight(w, { c: [0.4, 0.3, 0.5], facing, gloss, soft: 0.8, up: 0.4, v: [0.3, 0.4, 0.5], q: [0.1, 0.5, 0.2] }).c)
  const all = SOFT.map(k => look({ [k]: 1 }, DRY.has(k) ? 0.1 : 1)); for (let i = 0; i < all.length; i++) { assert.ok(all[i].every(x => Number.isFinite(x) && x >= 0)); if (SOFT[i] !== 'gauze') for (let j = 0; j < i; j++) if (SOFT[j] !== 'gauze') assert.ok(all[i].some((x, k) => Math.abs(x - all[j][k]) > 0.02), `${SOFT[i]} looks like ${SOFT[j]}`) }
  assert.deepEqual(look({ goo: 1, honey: 1, mercury: 1, froth: 1, silk: 1 }, 0.5), look({}, 0.5)); assert.equal(softLight({ gauze: 1 }, { c: [1, 1, 1], facing: 0, gloss: 0, soft: 1, up: 0, v: [0, 0, 1], q: [0, 0, 0] }).alpha, 0)
})
