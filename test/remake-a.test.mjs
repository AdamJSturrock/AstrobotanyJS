// Second editions: thirty plants drawn again. The old drawing must stay what it was, the new one must be sound:
// within its budget, in one piece, different from seed to seed, and the same whether its code is loaded whole or fetched.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { EDITION, FAMILIES, familyOf, genesOf, grow, pose, readSeed, REMADE, resolve, sawPlant, seedCode, cross, vary, evolve, heirs } from '../src/index.js'
import { joins } from '../tools/joins.mjs'

const IDS = 'cosmonolith caltrop thermalsail veglotusroot vacuolepad amoebabloom sporeshell cochleaspire ribbonsteppe tendrilmat sporecannon vegfennel kelpprairie bmtruffle sporenebuloid fruitwatermelon capillaryfan rafflesiacrater nervecoral sfwalllung bleedingheart vegokra orbfield cosziggurat strapling diatomwheel sporeplume fltigerlily velvetsward spicesaffron'.split(' ')
/** Old plants at seed 7, detail 0.2, as they were before there were editions (main at 0b4cdd7). */
const WAS = { cosmonolith: '7eb2d28f35c2', caltrop: '5e78994c34de', thermalsail: '2186eed2111d', veglotusroot: 'ef52482d7e04', vacuolepad: 'faf05d57936f', amoebabloom: 'c9431cc6aebc', sporeshell: '485159ee9921', cochleaspire: '55f9d14eb5ea', ribbonsteppe: '1f4c93da53ba', tendrilmat: 'a378dbb6fb27', sporecannon: '09a36c78e6d0', vegfennel: '979100787067', kelpprairie: '0928252a0b39', bmtruffle: '167cd5ad670a', sporenebuloid: '14a32fda5a13', fruitwatermelon: '690fdc2a239b', capillaryfan: '214aaab6e761', rafflesiacrater: '15b429070d8c', nervecoral: '1b20e9e824d6', sfwalllung: '5a92910ab1e5', bleedingheart: '7fbc006b29a5', vegokra: '7b0bb09673ed', orbfield: 'd701061be43d', cosziggurat: 'e68c0a359566', strapling: '739f00e23c18', diatomwheel: '7e70fe6dcf47', sporeplume: '5d24d9e69c46', fltigerlily: '097a2a91769c', velvetsward: 'dbff30b1d755', spicesaffron: '059ad4a53fba' }
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }

test('every one of the thirty has a second edition, and no family has gone', () => { for (const id of IDS) { assert.ok(FAMILIES.has(id), id); assert.equal(typeof drawn(id)?.build, 'function', id) } })
// The prints were taken on Node 22; other versions round the last digit of some sums their own way.
test('with `edition: 1` the old plant grows, byte for byte', { skip: !process.version.startsWith('v22.') }, () => {
  for (const id of IDS) { const d = grow({ family: id, seed: 7, edition: 1 }, { detail: 0.2 }); assert.equal(print(d), WAS[id], id) }
})
test('the new drawing is what grows, one line turns them all back, and the old ones can still be asked for', () => {
  assert.equal(EDITION.now, 2); assert.equal(resolve({ family: 'sporeplume', seed: 3 }).edition, 2); assert.equal(resolve({ family: 'sporeplume', seed: 3, edition: 1 }).edition, 1); assert.ok(!('edition' in resolve({ family: 'spruce', seed: 3, edition: 2 }))); assert.equal(print(grow({ family: 'sporeplume', seed: 7, edition: 1 }, { detail: 0.2 })), WAS.sporeplume)
  try { EDITION.now = 1; assert.ok(!('edition' in resolve({ family: 'sporeplume', seed: 3 }))); assert.equal(resolve({ family: 'sporeplume', seed: 3, edition: 2 }).edition, 2) } finally { EDITION.now = 2 }
})
test('a second edition is a plain genome: links, seed codes, children and dials', () => {
  for (const id of ['sporeshell', 'spicesaffron', 'diatomwheel']) {
    const g = resolve({ family: id, seed: 12, edition: 2 }); assert.equal(g.edition, 2); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.deepEqual(readSeed(seedCode(g)), g)
    assert.equal(g.height > 0 && familyOf(g).id, id); assert.equal(evolve(g, 5, ['structure']).edition, 2); assert.equal(vary(g, 5).edition, 2); assert.equal(cross(g, resolve({ family: id, seed: 4, edition: 2 }), 9).edition, 2)
    for (const k in drawn(id).genes) assert.ok(k in genesOf(familyOf(g)), `${id} ${k}`)
  }
})
test('sound, whole, light enough, alive, and in one piece when sawn', () => {
  const heavy = [], loose = [], deep = [], still = []
  IDS.forEach((id, i) => {
    const seed = 1 + i % 5, d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }); for (const k of ['position', 'normal']) assert.ok(d[k].every(Number.isFinite), `${id}: ${k}`)
    if (d.index.length / 3 > 45000) heavy.push(id); if (d.min[1] < -0.16 * d.height) deep.push(`${id} ${(d.min[1] / d.height).toFixed(2)}`)
    const P = pose(d, { time: 0.4 }), Q = pose(d, { time: 2.1 }); let far = 0; for (let j = 0; j < P.length; j++) far = Math.max(far, Math.abs(P[j] - Q[j])); if (!(far > d.height * 0.002)) still.push(id)
    if (d.genome.genes.hover > 0) return
    const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) return
    const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01) loose.push(`${id} ${now.floating - was.floating}`)
  })
  assert.deepEqual({ heavy, loose, deep, still }, { heavy: [], loose: [], deep: [], still: [] })
})
test('at full detail none is over 200,000 triangles', () => { for (const id of ['rafflesiacrater', 'sporecannon', 'sporeshell', 'vegfennel', 'fltigerlily', 'caltrop', 'orbfield']) for (const seed of [2, 5]) { const n = grow({ family: id, seed, edition: 2 }).index.length / 3; assert.ok(n < 200000, `${id} ${seed}: ${n}`) } })
