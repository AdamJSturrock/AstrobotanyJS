import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, grow, PLANETS, randomPlanet, resolve, worldOf } from '../src/index.js'
import { evolvePlanet as planetEvolve, fitnessOf as planetFitness, pressuresOf as planetPressures, worldFlora } from '../src/planet.js'
import { createArchive, DEFAULT_GRID, distance, measure, nicheOf, NoveltyArchive, novelSpecies, quality, setArchive } from '../src/engines/novelty.js'
import { evolvePlanet, fitnessOf, genomeDistance, pressuresOf } from '../src/engines/evolve.js'
import { inspect } from '../tools/check.mjs'

test('measure scores any grown plant on all novelty traits', () => {
  const tall = measure(grow({ family: 'coilspire', seed: 11, height: 8 }, { detail: 0.15 }))
  const low = measure(grow({ family: 'cushionmoss', seed: 12, form: 'carpet', height: 0.25 }, { detail: 0.15 }))

  for (const d of [tall, low]) {
    assert.ok(Number.isFinite(d.aspect) && d.aspect > 0)
    assert.ok(d.branches >= 1)
    assert.ok(d.organs >= 0)
    assert.ok(d.hue >= 0 && d.hue < 360)
    assert.ok(d.glow >= 0 && d.glow <= 1)
    assert.ok(d.motion >= 0 && d.motion <= 1)
    assert.ok(d.symmetry >= 0 && d.symmetry <= 1)
    assert.equal(d.vector.length, 8)
    assert.ok(d.vector.every(v => Number.isFinite(v) && v >= 0 && v <= 1))
  }
  assert.ok(tall.aspect > low.aspect, `tall aspect ${tall.aspect} should exceed low aspect ${low.aspect}`)

  // Motion energy separates lively from calm plants.
  const calm = measure(grow(resolve({ family: 'netwood', seed: 5, genes: { breath: 0, beat: 0, throb: 0, restless: 0, wave: 0, run: 0, dots: 0, ring: 0, spark: 0, tempo: 0.1 } }), { detail: 0.12 }))
  const wild = measure(grow(resolve({ family: 'netwood', seed: 5, genes: { breath: 0.9, beat: 0.9, throb: 0.8, restless: 1.8, wave: 0.9, run: 0.9, dots: 0.8, tempo: 1.2 } }), { detail: 0.12 }))
  assert.ok(wild.motion > calm.motion, `lively motion ${wild.motion} should exceed calm ${calm.motion}`)

  // Hue wraps circularly in the behavioural vector (355 deg is close to 5 deg, far from 185 deg).
  const vecAt = deg => { const r = deg * Math.PI / 180; return [0.5, 0.5, 0.5, 0.5 + 0.45 * Math.cos(r), 0.5 + 0.45 * Math.sin(r), 0.3, 0.3, 0.5] }
  assert.ok(distance(vecAt(355), vecAt(5)) < distance(vecAt(5), vecAt(185)) * 0.25)
  assert.equal(distance(tall, tall), 0)
  assert.ok(distance(tall, low) > 0.1)
})

test('quality rejects empty meshes and accepts healthy plants', () => {
  assert.equal(quality(null), 0)
  assert.equal(quality({ count: 0, triangles: 0 }), 0)
  const m = grow({ family: 'netwood', seed: 22 }, { detail: 0.15 })
  assert.ok(quality(m) > 0.2)
  const n = nicheOf(measure(m), DEFAULT_GRID)
  assert.equal(n.coords.length, DEFAULT_GRID.axes.length)
  assert.ok(n.key.includes(':'))
})

test('NoveltyArchive populates niches, survives JSON, and drives novelSpecies()', () => {
  const archive = createArchive().search({ steps: 36, seed: 7, detail: 0.08 })
  const cov = archive.coverage()
  assert.ok(cov.filled >= 6, `expected at least 6 filled niches, got ${cov.filled}`)
  assert.equal(archive.evaluated, 36)

  const entries = archive.entries()
  for (const e of entries.slice(0, 8)) {
    assert.ok(e.quality > 0 && e.novelty > 0 && e.score > 0)
    const m = grow(e.genome, { detail: 0.2 })
    assert.deepEqual(inspect(m), [], `archived ${e.genome.family} seed ${e.genome.seed} should grow clean`)
  }

  // Round-trip through JSON.
  const copy = NoveltyArchive.fromJSON(JSON.parse(JSON.stringify(archive.toJSON())))
  assert.equal(copy.cells.size, archive.cells.size)
  assert.deepEqual(copy.entries().map(e => e.niche.key), entries.map(e => e.niche.key))

  // novelSpecies is deterministic, visits distinct niches, and honours niche filters.
  const a = novelSpecies(3, { archive: copy }), b = novelSpecies(3, { archive: copy })
  assert.deepEqual(a, b)
  const seen = new Set()
  const take = Math.min(6, entries.length)
  for (let i = 0; i < take; i++) seen.add(nicheOf(measure(grow(novelSpecies(i, { archive: copy }), { detail: 0.08 }))).key)
  assert.ok(seen.size >= Math.min(4, take))

  const targetAxis = entries[0].niche.coords[0]
  const filtered = novelSpecies(1, { archive: copy, niche: { aspect: targetAxis } })
  assert.ok(FAMILIES.has(filtered.family))

  setArchive(copy)
  try {
    assert.deepEqual(novelSpecies(2), novelSpecies(2, { archive: copy }))
  } finally {
    setArchive(null)
  }
})

test('pressuresOf and fitnessOf reflect gravity, star light, wind, heat, cold and gas worlds', () => {
  assert.equal(pressuresOf, planetPressures)
  assert.equal(fitnessOf, planetFitness)
  assert.equal(evolvePlanet, planetEvolve)

  const lavaP = pressuresOf('Lava world'), iceP = pressuresOf('Ice moon'), redP = pressuresOf('Red dwarf jungle')
  const gasP = pressuresOf('Gas giant skies'), mossP = pressuresOf('Low-gravity moss moon')
  assert.ok(lavaP.heat > 0.8 && lavaP.cold < 0.05)
  assert.ok(iceP.cold > 0.6 && iceP.heat < 0.05)
  assert.ok(redP.dim > 0.7 && redP.moisture > 0.7)
  assert.ok(gasP.floating === 1 && gasP.wind > 0.7)
  assert.ok(mossP.gravity < 0.1)

  // High gravity favours squat and wide over tall and skinny.
  const heavy = { seed: 30, surface: 'earth', temperature: 288, gravity: 2.3, starTemperature: 5772 }
  const squat = resolve({ family: 'netwood', seed: 1, height: 1.1, form: 'thicket', roots: 'buttress', genes: { girth: 0.12, spread: 0.85, droop: 0.2, flare: 1 } })
  const spindly = resolve({ family: 'netwood', seed: 1, height: 9.0, form: 'spire', roots: 'none', genes: { girth: 0.02, spread: 0.15, droop: -0.2, flare: 0.1 } })
  assert.ok(fitnessOf(squat, heavy).score > fitnessOf(spindly, heavy).score)

  // Dim stars favour broad glowing heads.
  const dimWorld = { seed: 31, surface: 'jungle', temperature: 295, gravity: 1.0, starTemperature: 2800 }
  const brightHead = resolve({ family: 'netwood', seed: 2, genes: { tipSize: 1.3, spread: 0.85, veins: 0.95, run: 0.95, ring: 0.9, spark: 0.8 } })
  const dullHead = resolve({ family: 'netwood', seed: 2, genes: { tipSize: 0.5, spread: 0.2, veins: 0, run: 0, ring: 0, spark: 0, dots: 0 } })
  assert.ok(fitnessOf(brightHead, dimWorld).score > fitnessOf(dullHead, dimWorld).score)

  // Wind favours low and flexible over tall and rigid.
  const windy = { seed: 32, surface: 'earth', temperature: 285, gravity: 1, starTemperature: 5772, wind: 0.96 }
  const lowFlex = resolve({ family: 'netwood', seed: 3, height: 1.2, form: 'weeping', roots: 'sprawl', genes: { wave: 0.9, restless: 1.2, droop: 0.5, tendrilLength: 2.4 } })
  const tallStiff = resolve({ family: 'netwood', seed: 3, height: 9.0, form: 'spire', roots: 'none', genes: { wave: 0, restless: 0, droop: -0.4, tendrilLength: 0.3 } })
  assert.ok(fitnessOf(lowFlex, windy).score > fitnessOf(tallStiff, windy).score)

  // Hot worlds favour crystal and crust over wet and frost.
  const crusted = resolve({ family: 'cubebloom', seed: 4, height: 1.2, genes: { molten: 0.9, crystal: 0.85, plating: 0.8, thorns: 0.6, wet: 0, frost: 0 } })
  const soggy = resolve({ family: 'cubebloom', seed: 4, height: 1.2, genes: { molten: 0, crystal: 0, plating: 0, thorns: 0, wet: 0.9, frost: 0.9 } })
  assert.ok(fitnessOf(crusted, PLANETS['Lava world']).score > fitnessOf(soggy, PLANETS['Lava world']).score)

  // Gas giants strongly reject rollers and reward floaters.
  const gasFamilies = [...worldOf(PLANETS['Gas giant skies']).families.keys()]
  const floater = resolve({ family: gasFamilies[0], seed: 5, genes: { hover: 0.9, roam: 0.6, roll: 0 } })
  const roller = resolve({ family: gasFamilies[0], seed: 5, genes: { hover: 0, roam: 0, roll: 0.9 } })
  assert.ok(fitnessOf(floater, PLANETS['Gas giant skies']).score > fitnessOf(roller, PLANETS['Gas giant skies']).score)
})

test('worldFlora evolves deterministic, diverse, clean flora adapted to each planet', () => {
  const t0 = performance.now()
  const res = evolvePlanet('Red dwarf jungle', 42)
  const elapsed = performance.now() - t0
  assert.ok(elapsed < 1000, `evolvePlanet should be fast, took ${elapsed.toFixed(0)} ms`)
  assert.ok(res.generations.length === 7)
  assert.ok(res.generations.at(-1).mean >= res.generations[0].mean, 'mean fitness should improve across generations')
  assert.ok(res.generations.at(-1).best >= res.generations[0].best, 'best fitness should improve across generations')

  // Deterministic per planet seed, distinct for different seeds.
  const f1 = worldFlora('Red dwarf jungle', 42)
  const f2 = worldFlora(PLANETS['Red dwarf jungle'], 42)
  const f3 = worldFlora('Red dwarf jungle', 99)
  assert.deepEqual(f1, f2)
  assert.notDeepEqual(f1.map(g => g.name.common), f3.map(g => g.name.common))
  assert.ok(new Set(f1.map(g => g.family)).size >= 4, 'evolved flora should span multiple families')

  // Mutating returned array/genome does not corrupt cache.
  f1[0].height = 999
  assert.notEqual(worldFlora('Red dwarf jungle', 42)[0].height, 999)

  // Every evolved species across preset and random planets belongs to its world and grows clean.
  const worlds = ['Second Earth', 'Red dwarf jungle', 'Lava world', 'Ice moon', 'Gas giant skies', randomPlanet(7)]
  for (const p of worlds) {
    const w = typeof p === 'string' ? worldOf(PLANETS[p]) : worldOf(p)
    const flora = worldFlora(p, 11, { species: 6 })
    assert.ok(flora.length >= 4)
    for (const g of flora) {
      const okFam = w.families.has(g.family) || (g.family === 'chimera' && g.hybrid && (w.families.has(g.hybrid.a) || w.families.has(g.hybrid.b)))
      assert.ok(okFam, `${g.family} must belong to world ${w.surface}`)
      if (w.surface === 'gas') assert.equal(g.genes.roll ?? 0, 0, 'nothing rolls on a gas giant')
      assert.deepEqual(inspect(grow(g, { detail: 0.15 })), [], `${w.surface}/${g.family} seed ${g.seed} grew broken geometry`)
    }
  }
})

test('evolved flora measurably adapts to gravity, star light, heat and wind', () => {
  const mean = (list, fn) => list.reduce((s, x) => s + fn(x), 0) / list.length

  const lava = worldFlora('Lava world', 5)
  const moss = worldFlora('Low-gravity moss moon', 5)
  const earth = worldFlora('Second Earth', 5)
  assert.ok(mean(lava, g => (g.genes.molten ?? 0) + (g.genes.crystal ?? 0)) > mean(earth, g => (g.genes.molten ?? 0) + (g.genes.crystal ?? 0)), 'lava world evolves more crust/crystal')
  assert.ok(mean(lava, g => g.height) < mean(moss, g => g.height), 'high-G lava world evolves shorter flora than low-G moon')

  const red = worldFlora('Red dwarf jungle', 5)
  const blue = worldFlora('Blue star meadow', 5)
  const glowScore = g => (g.genes.veins ?? 0) + (g.genes.run ?? 0) + (g.genes.ring ?? 0) + (g.genes.spark ?? 0)
  assert.ok(mean(red, glowScore) > mean(blue, glowScore), 'red dwarf evolves stronger bioluminescence than blue star')

  const windy = worldFlora({ seed: 77, surface: 'earth', temperature: 285, gravity: 1, starTemperature: 5772, wind: 0.98 }, 5)
  const calm = worldFlora({ seed: 77, surface: 'earth', temperature: 285, gravity: 1, starTemperature: 5772, wind: 0.02 }, 5)
  assert.ok(mean(windy, g => g.height) < mean(calm, g => g.height), 'windy world evolves lower flora than calm world')
})

test('evolvePlanet supports mesh-measured phenotype fitness and genomeDistance works', () => {
  const res = evolvePlanet('Ice moon', 5, { founders: 8, generations: 2, species: 4, measure: true, detail: 0.08 })
  assert.ok(res.species.length >= 2)
  assert.ok(res.scores.every(s => typeof s.breakdown.mesh === 'number'))
  assert.equal(genomeDistance(res.species[0], res.species[0]), 0)
  if (res.species.length > 1) assert.ok(genomeDistance(res.species[0], res.species[1]) > 0.05)
})
