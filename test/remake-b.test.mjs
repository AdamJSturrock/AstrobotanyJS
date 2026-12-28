// The second drawings of the plants the review placed 31st to 60th from the bottom: sound, light enough, whole, also when sawn, and the first
// drawings untouched. REMAKE_ALL=1 looks for floating pieces in all thirty (about two minutes) instead of every fifth.
import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, familyOf, grow, pose, REMADE, resolve, sawPlant, heirs } from '../src/index.js'
import { rootless } from '../src/motion.js'
import { joins } from '../tools/joins.mjs'

const IDS = 'orbitring foldsponge cossupernova abygullettrap fruitpassionfruit placentaflora flforgetmenot bmsphagnum surpipeorgan octaveharp resonancetree herblavender cropwheat gyrotower shatterfern kinxtoroidloop cospulsar fuchsiadancer fruitdragonfruit swellstar tussockcrown furangora bmchamomile bmlivingstone callalily rufflekelp cosnebula cosescherstair cosvoxel surmercury'.split(' ')
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

test('all thirty have a second edition, and none of them lost its first', () => {
  assert.equal(IDS.length, 30)
  for (const id of IDS) {
    const f = FAMILIES.get(id), over = drawn(id); assert.ok(f, `${id} is gone`); assert.equal(typeof over?.build, 'function', id); assert.notEqual(over.build, f.build, id)
    const old = resolve({ family: id, seed: 3, edition: 1 }), made = resolve({ family: id, seed: 3, edition: 2 }); const own = REMADE.get(id); assert.equal(old.edition, own ? 1 : undefined, id); assert.equal(resolve({ family: id, seed: 3 }).edition, own && !own.asked ? 2 : undefined, id); assert.equal(made.edition, own ? 2 : undefined); assert.equal(made.family, over.id ?? id); assert.deepEqual([old.palette, old.hue], [made.palette, made.hue], `${id} keeps its colours`); assert.equal(familyOf(made).build, over.build)
    for (const [k, v] of Object.entries(over)) assert.notEqual(v, undefined, `${id}.${k}`)
  }
})

test('sound numbers, under 200,000 triangles close by and 45,000 from afar, and they move', () => {
  for (const id of IDS) for (const [seed, detail, most] of [[7, 1, 200e3], [8, 0.2, 45e3]]) {
    const d = grow({ family: id, seed, edition: 2 }, { detail }); assert.ok(d.triangles > 1000 && d.triangles < most, `${id} has ${d.triangles} triangles at ${detail}`)
    for (const k of ['position', 'normal', 'ink', 'glow']) for (const v of d[k]) if (!Number.isFinite(v)) assert.fail(`${id}: a ${k} is not a number`)
    for (const i of d.index) if (i >= d.count) assert.fail(`${id}: an index points nowhere`)
    if (detail < 1) { const a = pose(d, { time: 0.4 }), b = pose(d, { time: 2.6 }); let far = 0; for (let i = 0; i < a.length; i++) far = Math.max(far, Math.abs(a[i] - b[i])); assert.ok(far > d.height * 0.004, `${id} stands still`) }
  }
})

test('the same genome grows the same plant, and edition 2 is the plant without an edition', () => {
  for (const id of IDS.filter((_, i) => i % 6 === 1)) {
    const a = grow({ family: id, seed: 5, edition: 2 }, { detail: 0.2 }), b = grow({ family: id, seed: 5, edition: 2 }, { detail: 0.2 }); assert.ok(same(a.position, b.position) && same(a.ink, b.ink), id)
    const c = grow({ family: drawn(id).id ?? id, seed: 5 }, { detail: 0.2 }), d = grow({ family: id, seed: 5, edition: 1 }, { detail: 0.2 }); assert.ok(same(a.position, c.position) && same(a.index, c.index), id); assert.ok(!same(c.position, d.position), id)
  }
})

test('nothing floats, and sawn at 0.4 nothing is left hanging', () => {
  for (const id of IDS.filter((_, i) => process.env.REMAKE_ALL || i % 5 === 2)) {
    const d = grow({ family: id, seed: 5, edition: 2 }, { detail: 0.2 }), was = joins(d); assert.equal(was.floating, 0, `${id}: ${was.floating} pieces float`)
    if (rootless(d.genome.genes)) continue // it flies whole
    const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    const now = joins({ ...e, height: d.height }); assert.ok(now.floatShare <= 0.03, `${id}: ${now.floating} pieces hang after the cut, ${(now.floatShare * 100).toFixed(1)}% of it`)
  }
})
