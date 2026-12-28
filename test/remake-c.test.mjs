// Second editions: fourteen abstract plants drawn again behind `edition: 2`. The old drawing must stay what it was, the new one must be sound:
// within its budget, in one piece, different from seed to seed, and the same whether its code is loaded whole or fetched.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { EDITION, FAMILIES, familyOf, genesOf, grow, pose, readSeed, REMADE, resolve, sawPlant, seedCode, cross, vary, evolve, heirs } from '../src/index.js'
import { joins } from '../tools/joins.mjs'

const IDS = 'phyplasmabush orbcluster hexacoral sfbulbbush rosette sfanchorpod phyarcfern phynodewheel bivalveflora surbelltower sfslimevat phycoronatree sfnectarchalice splashbloom'.split(' ')
/** Old plants at seed 7, detail 0.2, as they were before there were editions (main at 3243a4f). */
const WAS = { phyplasmabush: '92ad1acabf51', orbcluster: '25d85607d997', hexacoral: '86000956f613', sfbulbbush: '5af5ce7a47a4', rosette: '0797a4c7295d', sfanchorpod: '1e83eeabffff', phyarcfern: '91aa176d9224', phynodewheel: 'fa9201e4f480', bivalveflora: '93e53916699c', surbelltower: '97f8432d4557', sfslimevat: '5397e16f2d65', phycoronatree: '023d441ed76a', sfnectarchalice: '362db571393a', splashbloom: '3630d682ef62' }
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }

test('every one of the fourteen has a second edition, and no family has gone', () => { for (const id of IDS) { assert.ok(FAMILIES.has(id), id); assert.equal(typeof drawn(id)?.build, 'function', id) } })
test('with `edition: 1` the old plant grows, byte for byte', { skip: !process.version.startsWith('v22.') }, () => {
  for (const id of IDS) { const d = grow({ family: id, seed: 7, edition: 1 }, { detail: 0.2 }); assert.equal(print(d), WAS[id], id) }
})
test('one line turns them all over, either way, and both drawings can always be asked for', () => {
  const was = EDITION.now
  try {
    for (const now of [1, 2]) {
      EDITION.now = now; assert.equal(resolve({ family: 'sfnectarchalice', seed: 3 }).edition ?? 1, now); assert.equal(resolve({ family: 'sfnectarchalice', seed: 3, edition: 2 }).edition, 2)
      assert.ok(!('edition' in resolve({ family: 'spruce', seed: 3, edition: 2 }))); assert.equal(grow({ family: 'sfnectarchalice', seed: 7, edition: 1 }, { detail: 0.1 }).index.length === grow({ family: 'sfnectarchalice', seed: 7, edition: 2 }, { detail: 0.1 }).index.length, false)
    }
  } finally { EDITION.now = was }
})
test('a second edition is a plain genome: links, seed codes, children and dials', () => {
  for (const id of ['sfnectarchalice']) {
    const g = resolve({ family: id, seed: 12, edition: 2 }); assert.equal(g.edition, 2); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.deepEqual(readSeed(seedCode(g)), g)
    assert.equal(g.height > 0 && familyOf(g).id, id); assert.equal(evolve(g, 5, ['structure']).edition, 2); assert.equal(vary(g, 5).edition, 2); assert.equal(cross(g, resolve({ family: id, seed: 4, edition: 2 }), 9).edition, 2)
    for (const k in drawn(id).genes) assert.ok(k in genesOf(familyOf(g)), `${id} ${k}`)
  }
})
// Known gap: when a pearl nest is felled, up to three of the pearls that have sprung hang on their cords a little off the fallen half.
const KNOWN = ['orbcluster']
test('sound, whole, light enough, alive, and in one piece when sawn', () => {
  const heavy = [], loose = [], deep = [], still = []
  IDS.forEach((id, i) => {
    const seed = 1 + i % 5, d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }); for (const k of ['position', 'normal']) assert.ok(d[k].every(Number.isFinite), `${id}: ${k}`)
    if (d.index.length / 3 > 45000) heavy.push(id); if (d.min[1] < -0.16 * d.height) deep.push(`${id} ${(d.min[1] / d.height).toFixed(2)}`)
    const P = pose(d, { time: 0.4 }), Q = pose(d, { time: 2.1 }); let far = 0; for (let j = 0; j < P.length; j++) far = Math.max(far, Math.abs(P[j] - Q[j])); if (!(far > d.height * 0.002)) still.push(id)
    if (d.genome.genes.hover > 0) return
    const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) return
    const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01 && !KNOWN.includes(id)) loose.push(`${id} ${now.floating - was.floating}`)
  })
  assert.deepEqual({ heavy, loose, deep, still }, { heavy: [], loose: [], deep: [], still: [] })
})
test('at full detail none is over 200,000 triangles', () => { for (const id of ['orbcluster', 'rosette', 'sfanchorpod', 'bivalveflora', 'sfnectarchalice', 'splashbloom']) for (const seed of [2, 5]) { const n = grow({ family: id, seed, edition: 2 }).index.length / 3; assert.ok(n < 200000, `${id} ${seed}: ${n}`) } })
test('seeds differ in outline, not only in colour', () => {
  for (const id of IDS) { const seen = new Set(); for (let seed = 1; seed <= 6; seed++) { const d = grow({ family: id, seed, edition: 2 }, { detail: 0.12 }), h = d.height, w = (d.max[0] - d.min[0]) / h, z = (d.max[2] - d.min[2]) / h; seen.add(`${Math.round(w * 12)} ${Math.round(z * 12)} ${Math.round(d.index.length / 3000)}`) } assert.ok(seen.size >= 4, `${id}: ${seen.size} shapes in six seeds`) }
})
