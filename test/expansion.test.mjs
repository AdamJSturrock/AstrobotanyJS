import test from 'node:test'
import assert from 'node:assert/strict'
import {
  coverageReport, evolve, FAMILIES, fitnessOf, FRUIT_KINDS, grow, hasEarthCousin, pose, SAFE_PARTS, splice, tagsOf,
} from '../src/index.js'
import { PlantMesh } from '../src/core/mesh.js'
import { PROFILES, tube, turned } from '../src/core/shapes.js'
import { ROLE } from '../src/motion.js'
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

// A dial of the first drawings: scalecrown's second is flesh and has no stem.
test('stemLength dial visibly scales pineapple, scalecrown, banana and standard skeletons', () => {
  for (const family of ['fruitpineapple', 'scalecrown', 'fruitbanana', 'netwood', 'dandelionclock']) {
    const shortM = grow({ family, seed: 5, edition: 1, genes: { stemLength: 0.4 } }, { detail: 0.35 })
    const longM = grow({ family, seed: 5, edition: 1, genes: { stemLength: 2.0 } }, { detail: 0.35 })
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
    const b = grow({ family: host, seed: 7, edition: 1, genes: { fruit: 0 } }, { detail: 0.3 })
    const f = grow({ family: host, seed: 7, edition: 1, genes: { fruit: 1, fruitKind: 13 } }, { detail: 0.3 })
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

test('Codex P0/P1 regressions: transactional rollback, glass routing, hybrid inheritance, graft integrity, and hybrid evolution', () => {
  // 1. Transactional PlantMesh.snap()/rewind() leaves zero stale rootMeta, roleA, hypA or limbs
  const m = new PlantMesh()
  tube(m, [[0, 0, 0], [0, 1, 0]], { sides: 6, radius: () => 0.1 })
  const snap = m.snap()
  const rootStart = m.n
  m.hyper(0.5, { eye: 4 })
  tube(m, [[0, 0, 0], [0.4, 0.05, 0]], { sides: 6, radius: () => 0.05 })
  m.markRoot(rootStart, [0, 0, 0])
  m.recordLimb({ nodes: [{ p: [0, 0, 0], r: 0.1 }, { p: [0, 1, 0], r: 0.05 }] })
  m.rewind(snap)
  assert.equal(m.rootMeta.length, 0, 'rewind must truncate rootMeta')
  assert.equal(m._limbs.length, 0, 'rewind must truncate _limbs')
  assert.equal(m.hyped, false, 'rewind must restore hyped flag')
  const afterStart = m.n
  tube(m, [[0, 1, 0], [0, 1.5, 0]], { sides: 6, radius: () => 0.08 })
  for (let i = afterStart; i < m.n; i++) assert.notEqual(m.roleA[i], ROLE.ROOT, 'recycled vertices must not inherit ROLE.ROOT')

  // 2. tube() and turned() honor glass: true and route triangles into m.clear
  const gm = new PlantMesh()
  tube(gm, [[0, 0, 0], [0, 1, 0]], { sides: 6, radius: () => 0.1, glass: true })
  assert.ok(gm.clear.length > 0, 'tube({ glass: true }) must write to clear draw list')
  const c0 = gm.clear.length
  turned(gm, [0, 1, 0], [0, 1, 0], 0.2, PROFILES.ball, { sides: 6, glass: true })
  assert.ok(gm.clear.length > c0, 'turned({ glass: true }) must write to clear draw list')
  assert.equal(gm.list, gm.solid, 'turned({ glass: true }) must restore previous draw list')

  // 3. Registry defaults on custom-build families never clobber inferred signature traits
  for (let s = 1; s <= 8; s++) {
    const appleCross = splice('fruitapple', 'oak', s, { slots: { skeleton: 'b', stem: 'b', covering: 'b', organ: 'a', growth: 'b', roots: 'b' } })
    assert.equal(appleCross.tip, 'fruit_apple', `fruitapple organ must inherit fruit_apple (seed ${s})`)
    const furCross = splice('furyetitree', 'oak', s, { slots: { skeleton: 'b', stem: 'b', covering: 'a', organ: 'b', growth: 'b', roots: 'b' } })
    assert.equal(furCross.cover, 'fur', `furyetitree covering must inherit fur (seed ${s})`)
    const cornCross = splice('vegcorn', 'oak', s, { slots: { skeleton: 'b', stem: 'b', covering: 'b', organ: 'a', growth: 'b', roots: 'b' } })
    assert.notEqual(cornCross.tip, 'fruit_chilli', 'vegcorn must never inherit fruit_chilli')
  }

  // 4. Graft diagnostics, verified donor graftCount, no duplicate lenses, aquatic water propagation, custom gene retention
  const pureBH = grow({ family: 'blackhole', seed: 19 }, { detail: 0.4 })
  const bhApple = splice('blackhole', 'fruitapple', 19, { mode: 'graft', slots: { skeleton: 'a', stem: 'a', covering: 'a', organ: 'b', growth: 'a', roots: 'a' } })
  const bhAppleMesh = grow(bhApple, { detail: 0.4 })
  assert.deepEqual(inspect(bhAppleMesh), [], 'graft blackhole x fruitapple must be clean')
  assert.equal(bhAppleMesh.hybridReport?.actualMode, 'graft')
  assert.ok((bhAppleMesh.hybridReport?.graftCount ?? 0) >= 1, 'graft must commit >= 1 donor component')
  assert.equal(bhAppleMesh.lenses.length, pureBH.lenses.length, 'graft must not duplicate host black-hole lenses')

  const aqGraft = splice('sugarkelp', 'fruitbanana', 7, { mode: 'graft', slots: { skeleton: 'a', stem: 'a', covering: 'a', organ: 'b', growth: 'a', roots: 'a' } })
  const aqMesh = grow(aqGraft, { detail: 0.35 })
  assert.equal(aqMesh.water, true, 'aquatic host graft must retain water medium')

  const customParent = { family: 'fruitpineapple', seed: 5, genes: { stemLength: 1.8 } }
  const customCross = splice(customParent, 'oak', 9, { blend: 0 })
  assert.ok((customCross.genes.stemLength ?? 0) > 1.5, 'custom family genes must survive splice()')

  // 5. Hybrid fitness > 0.01 on matching planet & evolve() preserves graft mode
  const earthHyb = splice('oak', 'spruce', 11, { mode: 'graft' })
  const fit = fitnessOf(earthHyb, 'Second Earth')
  assert.ok(fit.score > 0.3, `hybrid of Earth families must score well on Earth, got ${fit.score}`)
  const evolvedHyb = evolve(earthHyb, 42)
  assert.equal(evolvedHyb.hybrid?.mode, 'graft', 'evolve() must preserve hybrid graft mode')

  // 6. Bespoke grass/organ/coat families stay lean after replacing ubiquitous ROOTS.web
  for (const id of ['chimegrass', 'ribbonsteppe', 'cupcolony', 'dandelionclock', 'hydrangeacloud', 'mitosispod']) {
    const bm = grow({ family: id, seed: 5 }, { detail: 0.4 })
    assert.deepEqual(inspect(bm), [], `${id} inspect failed`)
    assert.ok(bm.triangles < 25000, `${id} should stay lean without heavy ROOTS.web (got ${bm.triangles})`)
  }
})
