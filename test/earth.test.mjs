import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  ALIEN_GROUPS, ALL_GROUPS, EARTH_GROUPS, FAMILIES, FAMILY_TAGS, GROUPS, LEAF_SUBTYPES,
  NO_EARTH_FAMILIES, PLANETS, SUBTYPES, coverageReport, earthTagsOf, familiesFor,
  hasEarthCousin, searchEarth, tagsOf, thumbFor, walkSubtypes, worldOf,
} from '../src/index.js'
import { formatCoverage } from '../tools/coverage.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('taxonomy defines all 17 Earth groups, all 6 alien-only groups, and valid 2-3 level subtypes', () => {
  const earthIds = EARTH_GROUPS.map(g => g.id)
  assert.deepEqual(earthIds, [
    'trees', 'shrubs', 'flowers', 'grasses', 'ferns', 'mosses', 'fungi', 'succulents',
    'carnivores', 'climbers', 'water', 'seaweeds', 'corals', 'fruit', 'vegetables', 'herbs', 'crops',
  ])
  const alienIds = ALIEN_GROUPS.map(g => g.id)
  assert.deepEqual(alienIds, ['black-holes', 'geometric', 'crystal', 'half-alive', 'drifting', 'hunters'])

  const seen = new Set()
  for (const g of ALL_GROUPS) {
    assert.ok(g.id && g.name && g.short && g.description, `group ${g.id} missing fields`)
    assert.ok(!seen.has(g.id), `duplicate id ${g.id}`)
    seen.add(g.id)
    assert.ok(FAMILIES.has(g.thumb), `group ${g.id} thumb "${g.thumb}" is not a registered family`)
    assert.ok(g.subtypes.length > 0, `group ${g.id} has no subtypes`)
  }

  let hasDepth2 = false
  for (const { node, depth } of walkSubtypes(ALL_GROUPS)) {
    if (depth >= 2) hasDepth2 = true
    assert.ok(!seen.has(node.id), `duplicate subtype id "${node.id}"`)
    seen.add(node.id)
    assert.ok(node.name && node.description, `subtype ${node.id} missing name/description`)
    assert.ok(Array.isArray(node.examples) && node.examples.length >= 1, `subtype ${node.id} needs examples`)
  }
  assert.ok(hasDepth2, 'taxonomy should reach three levels deep (group > branch > subtype)')

  for (const req of [
    'conifers', 'broadleaves', 'palms', 'tree-ferns', 'cycads', 'baobabs-bottle-trees', 'mangroves',
    'daisies', 'roses', 'lilies', 'orchids', 'tulips', 'poppies', 'peas', 'irises', 'bell-flowers', 'trumpets', 'umbels', 'spikes', 'pompoms',
    'gilled-mushrooms', 'boletes', 'chanterelles', 'puffballs', 'earthstars', 'stinkhorns', 'morels', 'truffles',
    'cup-fungi', 'jelly-fungi', 'coral-fungi', 'tooth-fungi', 'brackets', 'crust-fungi', 'lichens', 'slime-moulds',
    'birds-nest-fungi', 'ink-caps', 'oyster-mushrooms', 'parasol-mushrooms',
  ]) {
    assert.ok(SUBTYPES.has(req), `required subtype "${req}" missing`)
  }
})

test('every registered family is tagged with valid leaf subtypes, with no orphan or missing ids', () => {
  for (const id of FAMILIES.keys()) {
    const tags = tagsOf(id)
    assert.ok(tags.length > 0, `family "${id}" has no tags`)
    assert.equal(new Set(tags).size, tags.length, `family "${id}" has duplicate tags`)
    for (const t of tags) assert.ok(LEAF_SUBTYPES.has(t), `family "${id}" has unknown leaf tag "${t}"`)
  }
  for (const id of Object.keys(FAMILY_TAGS)) {
    assert.ok(FAMILIES.has(id), `FAMILY_TAGS has unknown family "${id}"`)
  }
  for (const [id, f] of FAMILIES) {
    if (f.echo.startsWith('nothing')) {
      assert.equal(hasEarthCousin(id), false, `"${id}" echo starts with "nothing" and should have no Earth cousin`)
      assert.ok(NO_EARTH_FAMILIES.has(id), `"${id}" should be in NO_EARTH_FAMILIES`)
      assert.equal(earthTagsOf(id).length, 0)
    }
  }
})

test('lookups, world filtering and thumbnails behave cleanly', () => {
  assert.ok(familiesFor('boletes').includes('porecap'))
  assert.ok(familiesFor('fungi').includes('gillcap'))
  assert.ok(familiesFor('fungi').includes('honeymorel'))
  assert.ok(familiesFor('trees').includes('oak'))
  assert.ok(familiesFor('trees').includes('kinenglishoak'))
  assert.ok(familiesFor('conifers').includes('kinbluespruce'))
  assert.ok(familiesFor('black-holes').includes('blackhole'))
  assert.ok(familiesFor('corals').includes('staghorn'))
  assert.equal(familiesFor('oyster-mushrooms').length, 0)

  const reef = worldOf(PLANETS['Tide-locked reef'])
  const reefCorals = familiesFor('corals', reef.families)
  assert.ok(reefCorals.length > 0)
  for (const id of reefCorals) assert.ok(reef.families.has(id))

  for (const g of ALL_GROUPS) {
    const t = thumbFor(g.id)
    assert.ok(FAMILIES.has(t), `thumbFor(${g.id}) returned invalid family "${t}"`)
  }
})

test('plain-English search understands mushroom, alien rose, fern, kelp, bolete and black hole', () => {
  const m = searchEarth('mushroom')
  assert.ok(m.groups.some(g => g.id === 'fungi'))
  assert.ok(m.families.includes('gillcap'))
  assert.ok(m.families.includes('porecap'))
  assert.ok(m.families.includes('honeymorel'))

  const phrase = searchEarth('I want an alien looking mushroom')
  assert.ok(phrase.groups.some(g => g.id === 'fungi'))
  assert.ok(phrase.families.includes('gillcap'))

  const r = searchEarth('alien rose')
  assert.ok(r.subtypes.some(s => s.id === 'roses'), '"alien rose" should find the roses subtype')

  const f = searchEarth('fern')
  assert.ok(f.groups.some(g => g.id === 'ferns'))
  assert.ok(f.families.includes('coilfern'))
  assert.ok(f.families.includes('opalfern'))
  assert.ok(f.families.includes('kintasmaniantreefern'))

  const k = searchEarth('kelp')
  assert.ok(k.subtypes.some(s => s.id === 'giant-kelps'))
  assert.ok(k.families.includes('kelp'))

  const b = searchEarth('bolete')
  assert.ok(b.subtypes.some(s => s.id === 'boletes'))
  assert.ok(b.families.includes('porecap'))

  const bh = searchEarth('black hole')
  assert.ok(bh.groups.some(g => g.id === 'black-holes'))
  assert.ok(bh.families.includes('blackhole'))

  const reef = worldOf(PLANETS['Tide-locked reef'])
  const scoped = searchEarth('coral', reef.families)
  assert.ok(scoped.families.length > 0)
  for (const id of scoped.families) assert.ok(reef.families.has(id))
})

test('coverage report and docs/EARTH-COVERAGE.md match and list every uncovered Earth subtype under its build list', () => {
  const report = coverageReport(FAMILIES)
  assert.equal(report.totalFamilies, FAMILIES.size)
  assert.equal(report.untaggedFamilies.length, 0)
  assert.equal(report.coveredEarthSubtypes + report.uncoveredEarthSubtypes, report.totalEarthSubtypes)

  const bucketTotal = report.gaps['gaps-fungi'].length + report.gaps['gaps-flora'].length + report.gaps['gaps-other'].length
  assert.equal(bucketTotal, report.uncoveredEarthSubtypes)
  assert.ok(report.gaps['gaps-fungi'].length > 0)
  assert.ok(report.gaps['gaps-flora'].length > 0)
  assert.ok(report.gaps['gaps-other'].length > 0)

  for (const [bucket, items] of Object.entries(report.gaps)) {
    for (const item of items) {
      assert.equal(familiesFor(item.id).length, 0, `covered subtype "${item.id}" appeared in ${bucket}`)
      assert.equal(GROUPS.get(item.groupId).gapBucket, bucket)
    }
  }

  const generated = formatCoverage(report)
  const onDisk = readFileSync(resolve(ROOT, 'docs/EARTH-COVERAGE.md'), 'utf8')
  const idxFungi = onDisk.indexOf('## gaps-fungi')
  const idxFlora = onDisk.indexOf('## gaps-flora')
  const idxOther = onDisk.indexOf('## gaps-other')
  assert.ok(idxFungi > 0 && idxFlora > idxFungi && idxOther > idxFlora, 'docs/EARTH-COVERAGE.md must end with gaps-fungi, gaps-flora, gaps-other')
  assert.equal(onDisk.trimEnd(), generated.trimEnd(), 'docs/EARTH-COVERAGE.md should match tools/coverage.mjs output')
})
