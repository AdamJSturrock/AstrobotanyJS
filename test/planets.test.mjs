// Forty planets and their places. The first eleven must stay exactly as they were: shared links and saved worlds are made from them.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { biomeAt, biomeMix, biomesOf, EDITION, FAMILIES, grow, planetGroups, PLANETS, randomPlanet, sceneOf, speciesIn, speciesOf, worldOf } from '../src/index.js'
import { hex, lin2lab } from '../src/core/color.js'
import { Rng } from '../src/core/rng.js'
import { PLACES } from '../src/planets/places.js'

const names = Object.keys(PLANETS), OLD = ['Second Earth', 'Red dwarf jungle', 'Blue star meadow', 'Copper desert', 'Ice moon', 'Lava world', 'Ocean world', 'Carbon world', 'Sulphur vents', 'Gas giant skies', 'Low-gravity moss moon'], fresh = names.slice(11)
// Families marked late join a world's table as they are written and are never drawn by a seed, so they are left out here.
// Nine figures: another version of node may round the last of sixteen another way.
const say = x => JSON.stringify(x, (k, v) => (typeof v === 'number' ? +v.toPrecision(9) : v))
const flat = w => say({ ...w, families: [...w.families].filter(([id]) => !FAMILIES.get(id).late) }), lab = c => lin2lab(hex(c)), apart = (a, b) => Math.hypot(...lab(a).map((x, i) => x - lab(b)[i]))

// The prints hold whole genomes, taken when every plant was its first drawing. Which edition grows is one switch, so it is turned back for them
// here; what a second edition may not change is who lives where, and that is asked with the switch as it stands (the test after this one).
const first = f => { const now = EDITION.now; EDITION.now = 1; try { return f() } finally { EDITION.now = now } }

test('the first eleven planets, their species and planets from a seed are what they always were', () => first(() => {
  assert.deepEqual(names.slice(0, 11), OLD)
  const h = createHash('sha256'); for (const n of OLD) { const w = worldOf(PLANETS[n]); h.update(n + say(PLANETS[n]) + flat(w)); for (let s = 1; s <= 60; s++) h.update(say(speciesOf(w, s))) }
  assert.equal(h.digest('hex').slice(0, 24), 'cf4e8ec45303b02d2b65c4b1') // taken before any planet was added
  const k = createHash('sha256'); for (let s = 1; s <= 200; s++) { const p = randomPlanet(s); k.update(say(p)); if (s % 10 === 0) { const w = worldOf(p); k.update(flat(w) + say(speciesOf(w, s))) } }
  assert.equal(k.digest('hex').slice(0, 24), '295b3ef478750f8259f08073')
}))
test('plants drawn again live where they lived: the same planets, tables, species, seeds and colours in either edition', () => {
  assert.equal(EDITION.now, 2); let again = 0
  // A seed still means the same plant of the same kind; only the dials and the drawing of a remade one are new.
  const all = () => [...OLD.map(n => PLANETS[n]), ...Array.from({ length: 20 }, (_, i) => randomPlanet(i * 10 + 10))].map(p => { const w = worldOf(p); return { planet: say(p), table: flat(w), species: Array.from({ length: 60 }, (_, i) => speciesOf(w, i + 1)) } })
  const now = all(), was = first(all), who = g => say([g.family, g.seed, g.palette, g.hue])
  now.forEach((a, i) => {
    const b = was[i]; assert.equal(a.planet, b.planet); assert.equal(a.table, b.table)
    a.species.forEach((g, j) => { const o = b.species[j]; assert.equal(who(g), who(o)); assert.ok(!('edition' in o)); if (g.edition) again++; else assert.equal(say(g), say(o), `${g.family} was not drawn again, so nothing of it changes`) })
  })
  assert.ok(again > 20, `only ${again} of them were drawn again`)
})
test('every new planet is a whole world: numbers, colours, inhabitants that exist', () => {
  assert.ok(fresh.length >= 29); assert.equal(new Set(names.map(n => PLANETS[n].seed)).size, names.length)
  for (const n of fresh) {
    const p = PLANETS[n], w = worldOf(p); for (const k of ['temperature', 'gravity', 'starTemperature']) assert.ok(p[k] > 0, `${n} ${k}`); assert.ok(p.air.pressure >= 0 && p.air.mix.length)
    for (const id of p.look.cast.split(' ')) { assert.ok(FAMILIES.has(id), `${n}: ${id}`); assert.ok(!FAMILIES.get(id).late, `${n}: ${id} came late, so no seed would ever draw it`) }
    assert.equal(w.palettes.length, 6); for (const q of w.palettes) for (const k in q) assert.match(q[k], /^#[0-9a-f]{6}$/); for (const k of ['sky', 'low', 'ground']) assert.match(w[k], /^#[0-9a-f]{6}$/)
    assert.ok(w.families.size > 20, `${n} ${w.families.size}`); assert.ok([...w.families.keys()].every(id => !/^(kin(?!x)|fruit|veg|crop)/.test(id)), `${n} grows Earth's own`)
    const cast = new Set(p.look.cast.split(' ')); let own = 0; for (let s = 1; s <= 60; s++) own += cast.has(speciesOf(w, s).family); assert.ok(own >= 22, `${n}: only ${own} of 60 are its own`)
  }
})
test('no two new planets share their colours', () => {
  const close = []; for (let i = 0; i < fresh.length; i++) for (let j = i + 1; j < fresh.length; j++) { const a = PLANETS[fresh[i]].look, b = PLANETS[fresh[j]].look, d = ['body', 'body2', 'wood', 'accent', 'accent2', 'sky', 'ground'].map(k => apart(a[k], b[k])).reduce((x, y) => x + y) / 7; if (d < 0.1) close.push(`${fresh[i]} / ${fresh[j]} ${d.toFixed(3)}`) }
  assert.deepEqual(close, [])
})
test('every planet has 4 to 7 places, each complete and made of families and stones that exist', () => {
  for (const [n, rows] of Object.entries(PLACES)) for (const r of rows) for (const id of [...Object.values(r[4]).join(' ').split(' '), ...r[5].split(' '), r[7][2]]) assert.ok(FAMILIES.has(id), `${n}, ${r[0]}: ${id}`)
  for (const n of names) {
    const list = biomesOf(n); assert.ok(list.length >= 4 && list.length <= 7, n); assert.equal(new Set(list.map(b => b.id)).size, list.length); assert.deepEqual(JSON.parse(JSON.stringify(list)), list); assert.equal(biomesOf(worldOf(PLANETS[n])).length, list.length)
    for (const b of list) {
      assert.deepEqual(b.layers.map(l => l.name), ['tall', 'middle', 'low', 'ground'], b.id); for (const l of b.layers) { const s = Object.values(l.families).reduce((x, y) => x + y, 0); assert.ok(Math.abs(s - 1) < 0.01, b.id); assert.ok(l.height[0] < l.height[1]) }
      assert.ok(Object.keys(b.stones).length && Object.keys(b.stones).every(id => FAMILIES.get(id).habitat === 'stone')); assert.ok(b.about.length > 15 && b.landmark.about.length > 5); assert.equal(Object.values(b.ground).filter(Boolean).length, 4)
      for (const [lo, hi] of Object.values(b.where)) assert.ok(lo < hi, `${n} ${b.id}`); if (b.liquid) assert.ok(b.liquid.level >= 0 && b.liquid.level <= 1)
    }
  }
})
test('every place can be found by walking, and borders are soft', () => {
  for (const n of names) {
    const r = new Rng('walk ' + n), seen = {}; for (let i = 0; i < 3000; i++) { const height = r.chance(0.25) ? -r.next() : r.next(), at = { height, moisture: r.next(), temperature: r.next(), slope: r.chance(0.7) ? r.range(0, 0.6) : r.range(0, 5), shore: height < 0 ? height * r.range(0, 60) : height * r.range(1, 400) }, b = biomeAt(n, at); seen[b.id] = (seen[b.id] ?? 0) + 1; if (i % 100 === 0) { const m = biomeMix(n, at); assert.equal(m[0].biome.id, b.id); assert.ok(Math.abs(m.reduce((s, x) => s + x.share, 0) - 1) < 1e-9) } }
    for (const b of biomesOf(n)) assert.ok((seen[b.id] ?? 0) > 60, `${n}: ${b.id} is almost nowhere (${seen[b.id] ?? 0} of 3000)`)
  }
  assert.ok(biomeAt('Second Earth').id); assert.equal(biomeAt('Twilight ring', { temperature: 0.03 }).id, 'night-ice'); assert.equal(biomeAt('Twilight ring', { temperature: 0.95, moisture: 0.2 }).id, 'burning-edge'); assert.equal(biomeAt('Ice moon', { height: -0.6 }).id, 'under-the-ice')
})
test('plants of a place: the same from the same seed, from its own cast, and they grow', () => {
  for (const [i, n] of names.entries()) {
    const b = biomesOf(n)[i % biomesOf(n).length], g = speciesIn(n, b, 5); assert.deepEqual(g, speciesIn(n, b.id, 5)); assert.ok(b.families[g.family] > 0)
    for (const layer of ['tall', 'ground', 'stone', 'landmark']) assert.ok(FAMILIES.has(speciesIn(n, b, 3, { layer }).family)); if (i % 4 === 0) { const d = grow(g, { detail: 0.12 }); assert.ok(d.count > 30 && d.position.every(Number.isFinite), `${n} ${g.family}`) }
  }
  assert.throws(() => speciesIn('Tar moon', 'beach', 1), /tar-shore/); assert.throws(() => biomesOf('Mars'), /Unknown planet/)
})
test('each planet says why, in plain words, and stands in one group', () => {
  const all = planetGroups().flatMap(g => g.planets); assert.deepEqual([...all].sort(), [...names].sort())
  const whys = new Set(); for (const n of names) { const s = sceneOf(n); assert.ok(s.why.length > 80 && s.why.length < 420, `${n}: ${s.why.length}`); whys.add(s.why); assert.match(s.sky.zenith, /^#/); assert.ok(s.weather.length && s.day >= 0 && s.land); if (s.liquid) assert.match(s.liquid.color, /^#/) }
  assert.equal(whys.size, names.length); assert.equal(sceneOf('Sunless world').star.color, null)
})
test('planets without a name still have places and reasons', () => {
  for (let s = 1; s <= 12; s++) { const p = randomPlanet(s), b = biomesOf(p); assert.ok(b.length >= 4); assert.ok(sceneOf(p).why.length > 60); assert.equal(sceneOf(p).group, null); assert.ok(speciesIn(p, b[0], s).family) }
  const kinds = new Set(); for (let s = 1; s <= 60; s++) { const p = randomPlanet(s, { wild: true }); kinds.add(p.type); assert.equal(p.seed, s); assert.equal(biomesOf(p)[0].planet, p.type); assert.ok(worldOf(p).families.size > 20) } assert.ok(kinds.size > 18)
  assert.deepEqual(randomPlanet(7, { wild: true }), randomPlanet(7, { wild: true }))
})
