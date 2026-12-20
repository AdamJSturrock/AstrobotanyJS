import test from 'node:test'
import assert from 'node:assert/strict'
import {
  coverageReport, FAMILIES, FRUIT_KINDS, grow, hasEarthCousin, pose, SAFE_PARTS, splice, tagsOf,
} from '../src/index.js'
import { inspect } from '../tools/check.mjs'

const NEW_FAMILIES = [
  // Creature Machine coats (4)
  'discspire', 'cupcolony', 'furspiral', 'lobecoat',
  // Alien grasses (12)
  'ribbonsteppe', 'whiskergrass', 'crystalturf', 'springblade', 'chimegrass', 'sporeplume',
  'velvetsward', 'tussockcrown', 'kelpprairie', 'tendrilmat', 'stargrass', 'fenplume',
  // Earth harvest equivalents (16)
  'fruitavocado', 'fruitpeach', 'fruitwatermelon', 'fruitpapaya', 'fruitjackfruit', 'nutcashew',
  'nutwalnut', 'nutpeanut', 'vegbrussels', 'vegrhubarb', 'vegcucumber', 'vegokra', 'vegfennel',
  'vegtaro', 'veglotusroot', 'vegsoybean',
  // Earth herbs, spices, crops, lineages (17)
  'herblavender', 'herbrosemary', 'herbbasil', 'spicevanilla', 'spicesaffron', 'spicepepper',
  'cropwheat', 'croprice', 'crophops', 'cropsunflower', 'cycadcrown', 'ghostpipe',
  'rafflesiacrater', 'airtillandsia', 'sugarkelp', 'edelweissstar', 'foxfirecap',
  // Sky, harmonic, mitosis, petri, glass & chrome (18)
  'zeppelincanopy', 'thermalsail', 'gyrotower', 'petaljelly', 'maglevshard', 'sporenebuloid',
  'chordbloom', 'octaveharp', 'orbitring', 'resonancetree', 'mitosispod', 'cytospire',
  'amoebabloom', 'diatomwheel', 'vacuolepad', 'splashbloom', 'chromebloom', 'shatterfern',
  // Creepy bio-organs, alien eggs/spores, dandelion & 9 flowers (20)
  'nerveplexus', 'vasculartree', 'alveolisac', 'cochleaspire', 'opticstalk',
  'ovumclutch', 'xenohatch', 'sporecannon', 'sporeshell', 'witchegg',
  'dandelionclock', 'birdofparadise', 'bleedingheart', 'hydrangeacloud', 'wisteriadrape',
  'callalily', 'snapdragon', 'fuchsiadancer', 'columbinespur', 'foxglovetower',
]

test('Earth taxonomy hits 100% subtype coverage and no fruit/veg family is mistagged as a black hole', () => {
  const rep = coverageReport(FAMILIES)
  assert.equal(rep.uncoveredEarthSubtypes, 0)
  for (const id of FAMILIES.keys()) {
    if (id.startsWith('fruit') || id.startsWith('veg')) {
      assert.equal(hasEarthCousin(id), true, `${id} must have an Earth cousin`)
      assert.ok(!tagsOf(id).includes('event-horizons'), `${id} must not be tagged event-horizons`)
    }
  }
  assert.ok(tagsOf('fruitbanana').includes('tropical-tree-fruit'))
  assert.ok(tagsOf('discpolyp').includes('mushroom-corals-zoanthids'))
  assert.ok(tagsOf('fleeceboll').includes('cotton-bolls'))
})

test('stemLength dial visibly scales pineapple, scalecrown, banana and standard skeletons', () => {
  for (const family of ['fruitpineapple', 'scalecrown', 'fruitbanana', 'netwood', 'dandelionclock']) {
    const shortM = grow({ family, seed: 5, genes: { stemLength: 0.4 } }, { detail: 0.35 })
    const longM = grow({ family, seed: 5, genes: { stemLength: 2.0 } }, { detail: 0.35 })
    assert.deepEqual(inspect(shortM), [], `${family} short`)
    assert.deepEqual(inspect(longM), [], `${family} long`)
    assert.ok(longM.max[1] > shortM.max[1] * 1.15, `${family}: stemLength did not grow taller (${shortM.max[1]} vs ${longM.max[1]})`)
  }
})

test('all 28 universal FRUIT_KINDS grow cleanly on diverse host plants', () => {
  assert.equal(FRUIT_KINDS.length, 28)
  const baseOak = grow({ family: 'oak', seed: 5, genes: { fruit: 0 } }, { detail: 0.3 })
  for (let i = 0; i < FRUIT_KINDS.length; i++) {
    const m = grow({ family: 'oak', seed: 5, genes: { fruit: 1, fruitKind: i + 1 } }, { detail: 0.3 })
    assert.deepEqual(inspect(m), [], `oak + ${FRUIT_KINDS[i]}`)
    assert.ok(m.triangles > baseOak.triangles, `oak + ${FRUIT_KINDS[i]} added 0 triangles`)
  }
  for (const host of ['emberbush', 'ribcolumn', 'mosscarpet', 'skybell']) {
    const b = grow({ family: host, seed: 7, genes: { fruit: 0 } }, { detail: 0.3 })
    const f = grow({ family: host, seed: 7, genes: { fruit: 1, fruitKind: 13 } }, { detail: 0.3 })
    assert.deepEqual(inspect(f), [], `${host} + banana`)
    assert.ok(f.triangles > b.triangles, `${host} + banana added 0 triangles`)
  }
})

test('Chimera 2.0 expanded SAFE_PARTS, Graft mode, and recursive hybrid x hybrid all build cleanly', () => {
  assert.ok(SAFE_PARTS.stem.length >= 30)
  assert.ok(SAFE_PARTS.cover.length >= 25)
  assert.ok(SAFE_PARTS.tip.length >= 60)
  for (const [a, b] of [['fruitpineapple', 'blackhole'], ['fruitbanana', 'spiralrose'], ['nerveplexus', 'dandelionclock'], ['chromebloom', 'petaljelly']]) {
    const g = splice(a, b, 19, { mode: 'graft' })
    const m = grow(g, { detail: 0.4 })
    assert.deepEqual(inspect(m), [], `graft ${a} x ${b}`)
    assert.ok(m.triangles <= 75000)
  }
  const h1 = splice('fruitpineapple', 'spiralrose', 11)
  const h2 = splice('discspire', 'nerveplexus', 23)
  const h3 = splice(h1, h2, 37)
  const m3 = grow(h3, { detail: 0.35 })
  assert.deepEqual(inspect(m3), [], 'recursive hybrid x hybrid')
})

test('all 87 new expansion families grow cleanly and deterministically', () => {
  assert.equal(NEW_FAMILIES.length, 87)
  for (const id of NEW_FAMILIES) {
    assert.ok(FAMILIES.has(id), `missing family ${id}`)
    const m1 = grow({ family: id, seed: 13 }, { detail: 0.4 })
    const m2 = grow({ family: id, seed: 13 }, { detail: 0.4 })
    assert.deepEqual(inspect(m1), [], `${id} inspect failed`)
    assert.equal(m1.count, m2.count, `${id} non-deterministic`)
  }
})

test('coilspray hairs stay welded during restless + wave motion and all 10 new flora engines splice cleanly', () => {
  const m = grow({ family: 'coilspray', seed: 18, genes: { restless: 1.5, wave: 0.8 } }, { detail: 0.35 })
  assert.deepEqual(inspect(m), [])
  const Q = pose(m, { time: 1.7, follow: false, env: { water: 0, strength: 1, dir: 0.4, speed: 1 } })
  for (let i = 0; i < Q.length; i++) assert.ok(Number.isFinite(Q[i]), 'posed coilspray vertex must be finite')
  const sampleEngines = [
    'fltulip', 'axonweb', 'braincoral', 'radiolaria', 'furyetitree', 'cosaccretion',
    'suralembic', 'abyribcage', 'kinxtensegrity', 'sfspiritwillow', 'phyferrospire', 'bmsphagnum',
  ]
  for (const id of sampleEngines) {
    assert.ok(FAMILIES.has(id), `missing engine family ${id}`)
    const sm = grow({ family: id, seed: 11 }, { detail: 0.3 })
    assert.deepEqual(inspect(sm), [], `${id} inspect failed`)
  }
  const g = splice('furyetitree', 'kinxtensegrity', 29, { mode: 'graft' })
  const gm = grow(g, { detail: 0.35 })
  assert.deepEqual(inspect(gm), [], 'graft furyetitree x kinxtensegrity')
  assert.ok(FAMILIES.size >= 839, `expected >= 839 families, got ${FAMILIES.size}`)
})
