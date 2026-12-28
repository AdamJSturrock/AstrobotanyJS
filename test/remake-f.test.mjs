// Second editions of twenty-four more abstract plants: whole, light, quick, alive, different from seed to seed, and the first ones untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { FAMILIES, grow, pose, REMADE, resolve, sawPlant, seedOf, youngOf, heirs } from '../src/index.js'
import { bodyFor, growYoung, planOf } from '../src/seeds/young.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { STATES, tears } from '../tools/tears.mjs'

/** The first editions at seed 7, detail 0.2, as they were before this file (main at 3243a4f), printed on Node 22: other versions round a sine now and then. */
const WAS = { surterrace: '3a80f540acb3', ribbedmelon: 'f080adbf2a0b', cliffordine: '5cb759746917', phyferrospire: 'e2986f3b5401', surlyrebloom: '5e3be0a78f33', diatomstar: 'b857edd3b4df', maglevshard: 'a36632b2aa0c', eggbed: '82c7c36ebac2', opalfern: '29f14c71872e', sfvenomquill: '5a3b8fccdbfb', starfruitpod: 'a2c369b47432', ammonitebud: 'fa1b7ada7329', phyprismaltar: '38432035c464', surmarimba: '335c2850fa43', sfshelfstair: 'c2bfe826c35d', sporeurchin: '0a29ef702d4e', vacuole: 'e057fbbf7ce3', geodepod: '74f2a3051297', phycymaticfan: '574285d790f5', cosmagmavent: '0c1d6a6f2e90', sfbiowheel: '502508886905', kinxorrery: '7883c8404b63', chordbloom: '5966ebbcbecb', chromebloom: '72d292589ff4' }
const IDS = 'surterrace ribbedmelon cliffordine phyferrospire surlyrebloom diatomstar maglevshard eggbed opalfern sfvenomquill starfruitpod ammonitebud phyprismaltar surmarimba sfshelfstair sporeurchin vacuole geodepod phycymaticfan cosmagmavent sfbiowheel kinxorrery chordbloom chromebloom'.split(' ')
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }
/** The furthest any corner moves between two looks while a seed becomes the plant, as a share of its size then. */
function jump(family, seed0) {
  const seed = seedOf({ family, seed: seed0, edition: 2 }, { rarity: 1 }), d = grow({ ...seed.plant, edition: 2 }, { detail: 0.12 }), y = youngOf(d), out = bodyFor(d); let was = null, room = 0, worst = 0
  for (let i = 21; i <= 120; i++) { const plan = planOf(i / 60, seed.size, y.full), { scale, at } = growYoung(d, y, plan, out), now = Float32Array.from(out.position, (v, j) => v * scale + at[j % 3]), size = plan.reach + seed.size * 0.5; if (was) for (let j = 0; j < now.length; j += 3) worst = Math.max(worst, Math.hypot(now[j] / size - was[j] / room, now[j + 1] / size - was[j + 1] / room, now[j + 2] / size - was[j + 2] / room)); was = now; room = size }
  return worst
}

test('all twenty-four have a second edition, and the first is byte for byte what it was', () => {
  for (const id of IDS) { assert.ok(FAMILIES.has(id), id); assert.equal(typeof drawn(id)?.build, 'function', id); const d = grow({ family: id, seed: 7, edition: 1 }, { detail: 0.2 }); assert.equal(d.genome.edition, REMADE.has(id) ? 1 : undefined, id); if (process.version.startsWith('v22.')) assert.equal(print(d), WAS[id], id) }
})

test('sound at every size, under 200,000 triangles close by and 45,000 from afar', () => {
  for (const id of IDS) for (const [seed, detail, most] of [[7, 1, 200e3], [8, 1, 200e3], [9, 1, 200e3], [8, 0.6, 200e3], [9, 0.35, 120e3], [10, 0.2, 45e3], [11, 0.05, 45e3]]) {
    const d = grow({ family: id, seed, edition: 2 }, { detail }); assert.ok(d.triangles > 900 && d.triangles < most, `${id} ${seed}: ${d.triangles} triangles at ${detail}`)
    for (const k of ['position', 'normal', 'ink', 'glow']) if (!d[k].every(Number.isFinite)) assert.fail(`${id} ${seed}: a ${k} is not a number`); for (const i of d.index) if (i >= d.count) assert.fail(`${id}: an index points nowhere`)
  }
})

test('nothing floats, nor does anything hang in the air once sawn', () => {
  for (const id of IDS) for (const seed of [5, 6, 7]) { const d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }), was = joins(d); assert.equal(was.floating, 0, `${id} ${seed}: ${was.floating} pieces float`); const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue; const now = joins({ ...e, height: d.height }); if (d.genome.genes.hover > 0) { assert.ok(now.floating <= 1, `${id} ${seed}: it hovers, so one part may stay up, not ${now.floating}`); continue } assert.ok(now.floatShare <= 0.01, `${id} ${seed}: ${(now.floatShare * 100).toFixed(1)}% of it hangs after the cut`) }
})

test('they move, and the lyre strings swing to both sides and come home', () => {
  const far = (d, t0, t1) => { const a = pose(d, { time: t0 }), b = pose(d, { time: t1 }); let q = 0; for (let i = 0; i < a.length; i++) q = Math.max(q, Math.abs(a[i] - b[i])); return q / d.height }
  for (const id of IDS) assert.ok(far(grow({ family: id, seed: 8, edition: 2 }, { detail: 0.2 }), 0.4, 2.1) > 0.003, `${id} stands still`)
  for (const seed of [5, 6, 7]) {
    const d = grow({ family: 'surlyrebloom', seed, edition: 2 }, { detail: 0.2 }), beat = 2 * Math.PI / (0.55 * d.genome.genes.hyper), calm = { ...d, genome: { ...d.genome, genes: { ...d.genome.genes, hyper: 0 } } }, side = t => { const q = pose(d, { time: t }), P = pose(calm, { time: t }); let k = 0; for (let i = 0; i < d.count; i++) if (d.hyper[i * 4 + 3]) k = Math.max(k, Math.hypot(q[i * 3] - P[i * 3], q[i * 3 + 2] - P[i * 3 + 2])); return k / d.height }
    assert.ok(side(beat * 0.25) > 0.004 && side(beat * 0.75) > 0.004, `${seed} swings ${side(beat * 0.25).toFixed(4)}`); assert.ok(side(beat * 0.5) < side(beat * 0.25) * 0.1, `${seed} does not come back`)
  }
})

test('no face looks inwards, no part jumps while it sprouts, and the pearls of a Clifford torus hold together as it turns', () => {
  for (const id of IDS) { assert.deepEqual(inspect(grow({ family: id, seed: 41, edition: 2 }, { detail: 0.4 })), [], id); for (const seed of [3, 41, 300]) { const q = jump(id, seed); assert.ok(q < 0.15, `${id} ${seed} jumps ${q.toFixed(3)} of its size between two looks`) } }
  const four = STATES.filter(s => ['turning', 'breathing', 'beating', 'swaying'].includes(s.name)); for (const seed of [300, 317]) { const t = tears(grow({ family: 'cliffordine', seed, edition: 2 }, { detail: 0.3 }), four); assert.ok(t.worst < 0.03, `cliffordine ${seed} tears ${t.worst.toFixed(3)}`) }
})

test('neighbouring seeds differ in outline', () => {
  for (const id of IDS) { const [a, b] = [20, 21].map(seed => { const d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }), n = 24, box = new Uint8Array(n * n), w = Math.max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2]); for (let t = 0; t < d.index.length; t += 3) for (const [u, v] of [[0, 0], [0.5, 0], [0, 0.5], [0.33, 0.33]]) { const p = k => d.position[d.index[t] * 3 + k] * (1 - u - v) + d.position[d.index[t + 1] * 3 + k] * u + d.position[d.index[t + 2] * 3 + k] * v, x = Math.floor(((-p(0) * 0.877 + p(2) * 0.48) / w + 0.5) * n), y = Math.floor(p(1) / w * n); if (x >= 0 && y >= 0 && x < n && y < n) box[y * n + x] = 1 } return box }); let same = 0, all = 0; for (let i = 0; i < a.length; i++) { same += a[i] & b[i]; all += a[i] | b[i] } assert.ok(same / all < 0.86, `${id}: ${(same / all).toFixed(2)} of the outline is the same`) }
})

test('a second edition is a plain genome and grows the same twice', () => { for (const id of IDS.filter((_, i) => i % 4 === 0)) { const g = resolve({ family: id, seed: 12, edition: 2 }); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.equal(print(grow(g, { detail: 0.2 })), print(grow(g, { detail: 0.2 }))) } })
