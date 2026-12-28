// Pith & Fury: the rules of the game, the knife's sums, and the block of colour that stands in for a cut.
import test from 'node:test'
import assert from 'node:assert/strict'
import { sliceFruit } from '../src/parts/larder.js'
import { LARDER } from '../src/parts/larder.js'
import '../src/families/larder.js'
import { dwellerOf, volumeOf } from '../src/parts/larder-volume.js'
import { crosses, measure, opening, planeInto, splitCuts, strokePlane, turn } from '../src/three/slicer.js'
import { BOMB, BOSS_EVERY, CAST, createRun, KIND, LIQUIDS, LIVES, waveOf, worth } from '../examples/ninja/rules.js'
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

test('the same seed throws the same fruit; another seed does not', () => {
  for (const n of [1, 2, 5, 9, 17, 30]) { assert.deepEqual(waveOf('a', n), waveOf('a', n)); if (n % BOSS_EVERY) assert.notDeepEqual(waveOf('a', n).launches, waveOf('b', n).launches) }
  const a = createRun({ mode: 'today', seed: '2026-12-27' }), b = createRun({ mode: 'today', seed: '2026-12-27' }), c = createRun({ mode: 'today', seed: '2026-12-28' }); assert.deepEqual(a.wave(4), b.wave(4)); assert.notDeepEqual(a.wave(4).launches, c.wave(4).launches)
})
test('waves are fair: known kinds, in order, bombs late and never in the calm mode, a boss when due', () => {
  for (const seed of ['a', 'b', 'c', 'd']) for (let n = 1; n <= 40; n++) {
    const w = waveOf(seed, n), calm = waveOf(seed, n, { calm: true }); assert.ok(!calm.boss && !calm.launches.some(l => l.kind === BOMB.id)); if (n < 3) assert.ok(!w.launches.some(l => l.kind === BOMB.id))
    if (n % BOSS_EVERY === 0) { assert.ok(w.boss.hits.length >= 4 && w.boss.hits.every(([id, h]) => KIND[id] && h > 0)); continue }
    assert.ok(w.launches.length >= 4 && w.launches.length < 60, `wave ${n} throws ${w.launches.length}`); let last = 0; for (const l of w.launches) { assert.ok(KIND[l.kind] && l.at >= last && Math.abs(l.aim) <= 0.62 && l.top > 0 && l.top < 4); assert.ok(l.kind === BOMB.id || KIND[l.kind].nth <= n, `${l.kind} turned up in wave ${n}`); last = l.at }
  }
})
test('every kind in the cast is a real fruit with a liquid, a hint and a note', () => { for (const k of CAST) { assert.ok(LARDER.has(k.id), k.id); assert.ok(LIQUIDS[k.wet] && k.hint.length < 90 && k.note.length < 90 && k.size > 0.5) } assert.equal(new Set(CAST.map(k => k.id)).size, CAST.length) })

test('what is inside decides what a cut is worth', () => {
  const cut = (kind, o = {}) => { const r = createRun({ seed: 1 }); return r.cut({ t: 1, kind, ...o }) }
  assert.equal(cut('glimquat', { along: 0 }).points, 20); assert.equal(cut('glimquat', { along: 0.9 }).points, 10)
  const stone = createRun({ seed: 1 }), first = stone.cut({ t: 1, kind: 'vaultpear' }); assert.deepEqual([first.split, first.effects], [false, ['crack']]); const second = stone.cut({ t: 1.3, kind: 'vaultpear', cracked: true }); assert.ok(second.split && second.points >= 30)
  assert.equal(cut('orrerypod', { freed: 4 }).points, 70); assert.ok(!cut('emberdrupe', { speed: 3 }).split); assert.ok(cut('emberdrupe', { speed: 20 }).split); for (const [k, e] of [['cradlepod', 'slow'], ['voltberry', 'storm'], ['nestquince', 'nest'], ['starcarn', 'pull'], ['roefig', 'eggs']]) assert.ok(cut(k).effects.includes(e), k)
  const bit = createRun({ seed: 1 }), b = bit.cut({ t: 1, kind: 'snarlfruit', along: 0.1 }); assert.ok(!b.split && b.effects[0] === 'bite' && b.lives === LIVES); assert.equal(bit.cut({ t: 1.5, kind: 'glimquat' }).points, 0, 'a bitten blade is numb'); assert.ok(bit.cut({ t: 3, kind: 'glimquat' }).points > 0); assert.ok(cut('snarlfruit', { along: 0.95 }).split)
})
test('chains grow, pay more, and break', () => {
  const r = createRun({ seed: 1 }); let t = 0; const got = Array.from({ length: 10 }, () => r.cut({ t: t += 0.2, kind: 'lampion' })); assert.deepEqual(got.map(g => g.chain), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.deepEqual([1, 3, 6, 10].map(worth), [1, 2, 3, 4]); assert.equal(got[9].points, 40); assert.equal(r.score, got.reduce((s, g) => s + g.points, 0)); assert.equal(r.cut({ t: t + 2, kind: 'lampion' }).chain, 1)
  r.cut({ t: t + 2.1, kind: 'hexmelon' }); assert.equal(r.cut({ t: t + 5, kind: 'lampion' }).chain, 3, 'honey holds a chain together')
})
test('three hankies: misses and bombs take them, a heart gives one back, the calm mode has none to lose', () => {
  const r = createRun({ seed: 1 }); r.miss('lampion'); assert.equal(r.lives, 2); r.miss(BOMB.id); assert.equal(r.lives, 2, 'a bomb that falls is a good thing'); r.cut({ t: 1, kind: 'bloodmango', swell: 0.9 }); assert.equal(r.lives, 3); r.cut({ t: 2, kind: 'bloodmango', swell: 0.9 }); assert.equal(r.lives, 3); r.cut({ t: 3, kind: BOMB.id }); r.miss('lampion'); assert.ok(!r.over); assert.ok(r.miss('lampion').over); assert.equal(r.cut({ t: 4, kind: 'lampion' }).points, 0)
  const calm = createRun({ mode: 'daydream', seed: 1 }); for (let i = 0; i < 9; i++) calm.miss('lampion'); assert.ok(!calm.over)
})

/** A camera like three's: looking down -z from z 20, column-major matrices. */
const camera = (() => { const f = 1 / Math.tan(14 * Math.PI / 180), a = 0.5, n = 4, r = 60; return { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 20, 1] }, projectionMatrixInverse: { elements: [a / f, 0, 0, 0, 0, 1 / f, 0, 0, 0, 0, 0, (n - r) / (2 * r * n), 0, 0, -1, (n + r) / (2 * r * n)] } } })()
test('a cut goes where the finger went', () => {
  const size = [360, 720], to = p => { const k = 20 - p[2], f = 1 / Math.tan(14 * Math.PI / 180); return [(p[0] / k * f / 0.5 * 0.5 + 0.5) * 360, (0.5 - p[1] / k * f * 0.5) * 720] }, plane = strokePlane(camera, [100, 200], [260, 330], size); near(dot(plane, [0, 0, 20]), plane[3], 1e-6)
  for (const k of [0, 0.4, 1]) for (const z of [-1, 0, 2]) { const px = [100 + 160 * k, 200 + 130 * k], h = (20 - z) * Math.tan(14 * Math.PI / 180), p = [(px[0] / 180 - 1) * h * 0.5, (1 - px[1] / 360) * h, z]; const back = to(p); near(back[0], px[0], 1e-6); near(dot(plane, p), plane[3], 1e-6) }
  assert.equal(strokePlane(camera, [5, 5], [5, 5], size), null)
  // Into the frame of a fruit that is turned, sized and moved, and the same point is still on the knife.
  const q = [0.36, 0.48, 0, 0.8], at = [0.4, -1, 0.5], pivot = [0.1, 0.2, -0.1], cut = planeInto(plane, { position: at, quaternion: q, scale: 1.7, pivot }), l = [0.3, -0.4, 0.2], w = turn(l.map((v, i) => (v - pivot[i]) * 1.7), q).map((v, i) => v + at[i]); near((dot(plane, w) - plane[3]) / 1.7, dot(cut, l) - cut[3], 1e-9)
})
test('halves share the points between them and open towards the eye', () => {
  const pts = []; for (let i = 0; i < 400; i++) { const y = 1 - 2 * (i + 0.5) / 400, r = Math.sqrt(1 - y * y), a = i * 2.399963; pts.push(r * Math.cos(a), y, r * Math.sin(a)) } const [a, b] = splitCuts([], [0, 1, 0, 0.2]).map(c => measure(pts, c)); near(a.share + b.share, 1); assert.ok(a.share < b.share && a.centre[1] > 0.4 && b.centre[1] < 0); assert.equal(measure(pts, [[0, 1, 0, 2]]).share, 0)
  const o = opening([0, 1, 0], [0, 0, 1], 1), c = Math.cos(o.angle / 2), s = Math.sin(o.angle / 2), face = turn([0, -1, 0], [...o.axis.map(v => v * s), c]); near(face[2], 1, 1e-6); near(crosses([-5, 0], [5, 0], [0, 0], 1), 1); assert.equal(crosses([-5, 2], [5, 2], [0, 0], 1), 0)
})

test('the block of colour is the same fruit the knife cuts', () => {
  for (const [family, seed] of [['cradlepod', 101], ['orrerypod', 102], ['glimquat', 104]]) {
    const v = volumeOf({ family, seed }, { size: 26 }), d = sliceFruit({ family, seed }, { cuts: [[0, 0, 1, v.centre[2]]], detail: 0.08 }), at = (x, y, z) => { const c = [x, y, z].map((w, i) => Math.round((w - v.lo[i]) / v.step)); return c.some((k, i) => k < 0 || k >= v.dims[i]) ? 255 : v.data[((c[2] * v.dims[1] + c[1]) * v.dims[0] + c[0]) * 4 + 3] }
    assert.equal(v.data.length, v.dims[0] * v.dims[1] * v.dims[2] * 4); let face = 0, full = 0; for (let i = 0; i < d.count; i++) if (Math.abs(d.position[i * 3 + 2] - v.centre[2]) < 1e-4 && d.normal[i * 3 + 2] < -0.9) { face++; if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(d.position[i * 3] + a * v.step, d.position[i * 3 + 1] + b * v.step, v.centre[2]) - 164 < 45 && at(d.position[i * 3] + a * v.step, d.position[i * 3 + 1] + b * v.step, v.centre[2]) > 120)) full++ } assert.ok(face > 60 && full / face > 0.95, `${family}: ${full} of ${face} points of the cut face lie within a cell of the block's flesh`)
    assert.ok(v.balls.length === 5 && v.balls.every(b => b.r > 0 && b.r < v.radius * 1.4))
  }
  for (const k of ['embryo', 'planet', 'egg', 'fang', 'crystal', 'sun']) { const m = dwellerOf({ family: 'cradlepod', seed: 101 }, k, { detail: 0.1 }); assert.ok(m.triangles > 10 && m.triangles < 4000, k); assert.ok(m.position.every(Number.isFinite)) }
})

test('guests: anything any plant bears, the same crop for the same day, and heroes among them', async () => {
  const { cropOf: from, wishes } = await import('../examples/ninja/crop.js'), { cutJob } = await import('../src/index.js'), cropOf = seed => from(cutJob({ items: wishes(seed) })), { createRun, LIQUIDS, CAST } = await import('../examples/ninja/rules.js'), crop = cropOf('day 2026-12-28'), heroes = new Set(CAST.map(k => k.id))
  assert.deepEqual(crop, cropOf('day 2026-12-28')); assert.notDeepEqual(crop.map(k => k.id), cropOf('day 2026-12-29').map(k => k.id)); assert.equal(new Set(crop.map(k => k.item.family)).size, crop.length); for (const k of crop) assert.ok(LIQUIDS[k.wet] && k.name && k.hint && k.note && k.size > 0.5, k.id)
  const run = createRun({ seed: 7, crop }), met = new Set(); for (let n = 1; n < 12; n++) { const w = run.wave(n); assert.deepEqual(w, run.wave(n)); for (const l of w.launches) { met.add(l.kind); if (l.kind !== 'huffball') assert.ok(w.kinds.includes(l.kind), `${l.kind} in wave ${n}`) } } assert.ok([...met].filter(id => !heroes.has(id)).length > 8, 'many guests'); assert.ok([...met].filter(id => heroes.has(id)).length > 3, 'and known faces')
  const g = crop.find(k => k.does === 'none'); assert.equal(run.cut({ t: 1, kind: g.id }).points, 10)
})
test('a guest comes apart as the slow knife knows it', async () => {
  const { matterFor } = await import('../examples/ninja/matter.js'), { itemOf } = await import('../src/index.js'), { FOODS } = await import('../src/knife/foods.js'), of = id => matterFor(itemOf(FOODS[id].of))
  assert.ok(of('honey').strings.n > 5 && of('honey').drip > 0); assert.ok(of('taffy').strings.hold > 0, 'taffy pulls back'); assert.equal(of('meringue').breaks, 4); assert.equal(of('meringue').strings, null); assert.equal(of('sherbet').crumbs.kind, 7); assert.ok(of('aspic').wobble > 0.9)
  for (const f of Object.values(FOODS)) { const m = matterFor(itemOf(f.of)); assert.equal(m.way.id, f.id); assert.ok(!m.crumbs || m.crumbs.n <= 46 && m.crumbs.colours.every(c => c.every(v => v >= 0 && v <= 1)), f.id); assert.ok(!m.strings || m.strings.n <= 11); assert.ok(m.bite < 0.1 && m.juice <= 1.5); assert.ok([...m.face.a, ...m.face.b].every(v => v >= 0 && v <= 1), f.id) }
  const { cropOf, wishes } = await import('../examples/ninja/crop.js'), { cutJob } = await import('../src/index.js'), foods = new Set(Object.values(FOODS).map(f => f.of.split('/')[0])); assert.ok(cropOf(cutJob({ items: wishes('a') })).filter(k => foods.has(k.item.family)).length >= 4, 'foods among the guests')
})
