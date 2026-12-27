import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { bend, createPlay, FAMILIES, grow, harvestLike, harvestOf, organIndex, POSE, RARITY, resolve, TRAITS, traitsOf } from '../src/index.js'

const cache = new Map(), plant = (family, detail = 0.15) => { const k = family + detail; if (!cache.has(k)) cache.set(k, grow({ family, seed: 5 }, { detail })); return cache.get(k) }
const steps = (play, seconds, at = () => []) => { const out = []; for (let i = 0; i < seconds * 30; i++) out.push(...play.update(1 / 30, at(i / 30))); return out }
const one = (x, z = 0, more = {}) => () => [{ id: 'ada', x, y: 0, z, ...more }]
const every = [...FAMILIES.keys()].filter((_, i) => i % 10 === 3)

test('the core is free of three.js', () => { for (const f of readdirSync(new URL('../src/play/', import.meta.url))) assert.ok(!/from ['"]three/.test(readFileSync(new URL(`../src/play/${f}`, import.meta.url), 'utf8')), f) })

test('every species does something, always the same, and a game can change it', () => {
  const seen = new Set()
  for (const f of FAMILIES.keys()) { const g = resolve({ family: f, seed: 5 }), t = traitsOf(g), has = Object.keys(TRAITS).filter(k => t[k]); assert.ok(has.length, f); has.forEach(k => seen.add(k)); assert.deepEqual(traitsOf(g), t); assert.ok(t.health > 0 && t.regrow > 0 && t.tool && t.temper, f); for (const k of has) for (const v of Object.values(t[k])) assert.ok(typeof v === 'string' || Number.isFinite(v), `${f} ${k}`) }
  assert.equal(seen.size, Object.keys(TRAITS).length, 'every behaviour occurs in nature')
  assert.ok(traitsOf(resolve({ family: 'lunger', seed: 5 })).snap && traitsOf(resolve({ family: 'flytrap', seed: 5 })).snap, 'hunters strike'); assert.ok(traitsOf(resolve({ family: 'foxfirecap', seed: 5 })).light, 'a glowing cap lights the way'); assert.ok(traitsOf(resolve({ family: 'eyebloom', seed: 5 })).follow, 'an eye watches')
  const t = traitsOf(resolve({ family: 'lunger', seed: 5 }), { snap: { damage: 9 }, light: true, follow: null }); assert.equal(t.snap.damage, 9); assert.ok(t.snap.reach > 0 && t.light.reach > 0 && !t.follow)
})

test('organs: found on most families, whole, with a place, a size and a worth', () => {
  let with_ = 0; for (const f of every) {
    const d = plant(f), h = harvestOf(d), size = Math.max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2]); if (h.length) with_++
    h.forEach((o, i) => { assert.equal(o.id, i + 1); assert.ok(o.radius > 0 && o.radius <= size * 1.2 && o.at.every(Number.isFinite) && o.yield >= 1 && o.regrow > 0 && o.name.length > 3, f); assert.ok(organIndex(d, h, o.id).length > 0, `${f} ${o.name} has a shape`) })
    for (const v of h.organOf) assert.ok(v <= h.length)
  }
  assert.ok(with_ / every.length > 0.8, `${with_} of ${every.length} families have something to pick`)
  const d = plant('flytrap'), a = harvestOf(d); assert.deepEqual([...harvestOf(d)], [...a]); assert.ok(a.length > 5); const far = harvestLike(plant('flytrap', 0.06), a); assert.equal(far.length, a.length); assert.ok(new Set(far.organOf).size > a.length * 0.5, 'a coarser copy finds the same ones')
})

test('snap: it warns, strikes, and misses who steps back', () => {
  const play = createPlay(); play.add(play.kind(plant('lunger'), { traits: { follow: null } })); const e = steps(play, 3, one(1.2)), types = e.map(x => x.type); assert.ok(types.indexOf('ready') >= 0 && types.indexOf('ready') < types.indexOf('snap')); const snap = e.find(x => x.type === 'snap'); assert.ok(snap.hit && snap.damage >= 1 && snap.by === 'ada')
  const two = createPlay(); two.add(two.kind(plant('lunger'))); let gone = false; two.on('ready', () => { gone = true }); const f = steps(two, 3, () => [{ id: 'ada', x: gone ? 6 : 1.2, y: 0, z: 0 }]).find(x => x.type === 'snap'); assert.ok(f && !f.hit && f.damage === 0)
})

test('hide: a walker frightens it, a quiet one gets nearer, and it comes back', () => {
  const make = () => { const play = createPlay(), p = play.add(play.kind(plant('anemone'), { traits: { hide: { reach: 3, rest: 1 } } })); return [play, p] }
  const [play, p] = make(); assert.ok(steps(play, 1.5, one(2.2)).some(e => e.type === 'hide')); assert.ok(play.pose[2] > 0.9); assert.equal(play.pick(p, 1), null, 'nothing to pick while it hides'); assert.ok(steps(play, 6, one(50)).some(e => e.type === 'show')); assert.ok(play.pose[2] < 0.05)
  const [soft] = make(); assert.ok(!steps(soft, 1.5, one(2.2, 0, { noise: 0 })).some(e => e.type === 'hide'))
})

test('alarm: runs from neighbour to neighbour, once each, further ones later, and stops at a gap', () => {
  const play = createPlay(), k = play.kind(plant('foxfirecap'), { traits: { alarm: { reach: 0, spread: 2.5, speed: 5, hops: 20 }, lure: null } }); const row = Array.from({ length: 8 }, (_, i) => play.add(k, { x: i * 2 })); const lone = play.add(k, { x: 30 })
  play.alarm(row[0], 'ada'); const e = steps(play, 5).filter(x => x.type === 'alarm'); assert.equal(new Set(e.map(x => x.plant.id)).size, 8); assert.equal(e.length, 8); assert.ok(!e.some(x => x.plant === lone)); assert.deepEqual(e.map(x => x.hops), [0, 1, 2, 3, 4, 5, 6, 7]); assert.ok(e.every((x, i) => !i || x.t > e[i - 1].t))
  // Many calls at once in a dense grove die down instead of feeding each other.
  const grove = createPlay(), all = Array.from({ length: 100 }, (_, i) => grove.add(k, { x: i % 10, z: Math.floor(i / 10) })); for (let i = 0; i < 20; i++) grove.alarm(all[i * 5]); const loud = steps(grove, 10).filter(x => x.type === 'alarm').length; assert.ok(loud >= 100 && loud < 400, `${loud} calls`); assert.ok(!steps(grove, 5).some(x => x.type === 'alarm'))
})

test('spit, grab, heal, lure, follow, sleep, defend all happen', () => {
  const play = createPlay(), d = plant('foxfirecap'), only = t => play.kind(d, { traits: { light: null, lure: null, spit: null, follow: null, heal: null, alarm: null, ...t } }), at = (t, x) => play.add(only(t), { x })
  at({ spit: { reach: 6 } }, 0); at({ grab: { reach: 1.5 } }, 20); const well = at({ heal: { store: 2, refill: 100 } }, 40); at({ lure: true }, 60); at({ follow: true }, 80); at({ sleep: { when: 'night' } }, 100); at({ defend: { reach: 1 } }, 120)
  const got = x => steps(play, 5, one(x + 0.7)).map(e => e.type); assert.ok(steps(play, 6, one(4)).some(e => e.type === 'hit' && e.damage), 'spores reach who stands still')
  const g = got(20); assert.ok(g.includes('grab') && g.includes('letgo')); assert.equal(got(40).filter(t => t === 'heal').length, 2, 'the well runs dry'); assert.ok(well.store < 1); assert.ok(got(60).includes('lure')); assert.ok(got(80).includes('notice') && Math.hypot(play.pose[4 * POSE + 9], play.pose[4 * POSE + 10]) > 0.3); assert.ok(got(100).includes('wake')); assert.ok(got(120).includes('sting'))
})

test('picking: comes off once, grows back in time, and gives what its number says', () => {
  const run = seed => { const play = createPlay({ seed }), p = play.add(play.kind(plant('emberpod')), { x: 2, yaw: 1, scale: 1.5 }), out = []; for (let i = 1; i <= p.kind.organs.length; i++) out.push(play.pick(p, i, 'ada')); return [play, p, out] }
  const [play, p, a] = run(1), [, , b] = run(1), [, , c] = run(2); assert.deepEqual(a.map(e => [e.name, e.rarity, e.count]), b.map(e => [e.name, e.rarity, e.count])); assert.notDeepEqual(a.map(e => e.tier), c.map(e => e.tier)); assert.ok(a.every(e => RARITY.includes(e.rarity) && e.pieces >= 1 && e.at.every(Number.isFinite)))
  assert.equal(play.pick(p, 1), null, 'not twice'); assert.equal(play.pickable(2, 1, 0, 5), null); const wait = Math.max(...p.kind.organs.map(o => o.regrow)); const e = steps(play, wait + 1); assert.equal(e.filter(x => x.type === 'regrown').length, p.kind.organs.length); assert.ok(play.pickable(2, 1, 0, 5)?.organ); assert.ok(play.pick(p, 1))
  // Rarity over many plants: common most of the time, mythic hardly ever.
  const n = [0, 0, 0, 0, 0], big = createPlay({ seed: 4 }), k = big.kind(plant('emberpod')); for (let i = 0; i < 400; i++) { const q = big.add(k, { x: i * 9 }); for (const o of k.organs) n[big.pick(q, o).tier]++ } assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] > n[3] && n[3] >= n[4] && n[4] > 0, n.join(' '))
})

test('chopping: some blows, it falls away from you, drops what hung on it, and stands again', () => {
  const play = createPlay(), p = play.add(play.kind(plant('emberpod'), { traits: { health: 3, regrow: 20 } }), { x: 1 }); play.update(1 / 30, [{ id: 'ada', x: 0, y: 0, z: 0 }]); assert.equal(play.chop(p, 'ada').left, 2); play.chop(p, 'ada'); const e = play.chop(p, 'ada'); assert.equal(e.type, 'felled'); assert.ok(e.toward[0] > 0.99 && e.count >= 1 && e.organs.length === p.kind.organs.length); assert.equal(play.chop(p, 'ada'), null)
  steps(play, 4); assert.equal(play.standing(p), 0); assert.equal(play.pick(p, 1), null); assert.ok(steps(play, 18).some(x => x.type === 'regrown' && !x.organ)); assert.equal(play.standing(p), 1); assert.ok(play.pick(p, 1))
})

// A garden and a walk that touches everything, played the same way each time.
function garden(seed = 7) { const play = createPlay({ seed, capacity: 8 }); ['lunger', 'emberpod', 'foxfirecap', 'anemone', 'sporecannon', 'crownlotus'].forEach((f, i) => { const k = play.kind(plant(f)); for (let j = 0; j < 4; j++) play.add(k, { x: i * 2.5, z: j * 3, yaw: i + j, scale: 0.8 + j * 0.1 }) }); return play }
const walk = t => [{ id: 1, x: 7 + Math.sin(t * 0.7) * 7, y: 0, z: 5 + Math.cos(t * 0.9) * 5 }, { id: 2, x: 7 + Math.cos(t) * 6, y: 0, z: 4 + Math.sin(t * 1.3) * 4, noise: 0.2 }]
const tell = e => [e.type, +e.t.toFixed(3), e.plant.id, e.by, e.hops ?? e.hit ?? e.name ?? '']

test('the same steps give the same story', () => {
  const run = () => { const play = garden(), out = []; for (let i = 0; i < 900; i++) { for (const e of play.update(1 / 30, walk(i / 30))) out.push(tell(e)); if (i % 40 === 0) { const a = play.pickable(walk(i / 30)[0].x, 0, walk(i / 30)[0].z, 3); if (a) play.pick(a.plant, a.organ, 1) } } return [out, play.pose.slice(), JSON.stringify(play.save())] }
  const a = run(), b = run(); assert.ok(a[0].length > 60, `${a[0].length} events`); assert.deepEqual(a, b)
})

test('save and restore: small, and the harvest carries on where it was', () => {
  const a = garden(); assert.deepEqual(a.save().plants, []); for (let i = 1; i <= 3; i++) a.pick(a.plants[4], i, 1); a.chop(a.plants[8], 1, 99); a.pick(a.plants[9], 1, 1); steps(a, 10); const text = JSON.stringify(a.save()); assert.ok(text.length < 400, `${text.length} characters`)
  const b = garden().restore(JSON.parse(text)); assert.equal(b.time, a.save().time); for (const p of a.plants) for (const o of p.kind.organs) assert.ok(Math.abs(a.ripeness(p, o.id) - b.ripeness(b.plants[p.id], o.id)) < 1e-3); assert.equal(JSON.stringify(b.save()), text)
  const grown = x => steps(x, 200).filter(e => e.type === 'regrown').map(e => [e.plant.id, e.name, e.tier]); assert.deepEqual(grown(b), grown(a)); assert.equal(b.pick(b.plants[4], 1).rarity, a.pick(a.plants[4], 1).rarity)
  const c = garden().restore(JSON.parse(text), 500); steps(c, 0.1); assert.equal(c.ripeness(c.plants[4], 1), 1, 'things grew while nobody played'); assert.equal(c.standing(c.plants[8]), 1); assert.throws(() => garden(8).restore(JSON.parse(text)), /seed/)
})

test('at rest the pose is all zeros: a plant nobody is near looks as it always did', () => {
  const play = garden(); steps(play, 12, walk); steps(play, 14, () => []); for (const p of play.plants) for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) assert.ok(Math.abs(play.pose[p.id * POSE + i]) < 0.01, `${p.kind.species} number ${i}: ${play.pose[p.id * POSE + i]}`); assert.ok(play.awake <= 4 * 1 + 4, `${play.awake} still awake`)
  const p = [0.2, 1.4, -0.3]; assert.deepEqual(bend(p, 0, 0, 2, []), p); const q = bend([0, 2, 0], 1, 0, 2, []); assert.ok(q[0] > 0.8 && q[1] < 2 && q[1] > 0, 'a full lean bends the top over')
})

test('looking for organs leaves the plant as it was', () => { const a = grow({ family: 'emberpod', seed: 5 }, { detail: 0.15 }), b = grow({ family: 'emberpod', seed: 5 }, { detail: 0.15 }); harvestOf(a); const play = createPlay(); play.add(a); for (const k of ['position', 'hyper', 'root', 'rise', 'bind', 'ink', 'index']) assert.deepEqual(a[k], b[k], k) })

test('5,000 plants and 8 players in well under a millisecond a step', () => {
  const play = createPlay({ seed: 1 }), kinds = ['lunger', 'foxfirecap', 'sporecannon', 'eyebloom', 'emberpod'].map(f => play.kind(plant(f))); let s = 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 5000; i++) play.add(kinds[i % 5], { x: r() * 200, z: r() * 200, scale: 0.8 + r() * 0.5 }); const crowd = Array.from({ length: 8 }, (_, id) => ({ id, x: r() * 200, y: 0, z: r() * 200, a: r() * 6 })), ms = []
  for (let i = 0; i < 900; i++) { for (const p of crowd) { p.a += 0.02; p.x = (p.x + Math.cos(p.a) * 0.1 + 200) % 200; p.z = (p.z + Math.sin(p.a) * 0.1 + 200) % 200 } const t = performance.now(); play.update(1 / 30, crowd); if (i > 200) ms.push(performance.now() - t) }
  ms.sort((a, b) => a - b); const mid = ms[ms.length >> 1]; console.log(`# a step: median ${mid.toFixed(3)} ms, 95% under ${ms[ms.length * 0.95 | 0].toFixed(3)} ms`); assert.ok(mid < 1, `median ${mid} ms`) // generous: test machines are slow and shared
})
