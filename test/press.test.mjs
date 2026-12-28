// Ground that gives way: every kind answers, marks are holes with rims, they last or heal as their ground does, the window remembers, and it stays cheap.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { answerOf, bakeGround, createPressField, GROUND_ANSWERS as ANSWERS, groundOf, GROUNDS, PLANETS, PRESS_MARKS as MARKS } from '../src/index.js'
import { half, threadNoise } from '../src/ground/press.js'

const hash = (...a) => { const h = createHash('sha1'); for (const q of a) h.update(new Uint8Array(q.buffer, q.byteOffset, q.byteLength)); return h.digest('hex') }, wait = (f, s) => { for (let i = 0; i < s * 60; i++) f.step(1 / 60) }
const unhalf = v => { const e = v >> 10 & 31, m = v & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 0 }
/** Volume under and over the untouched ground, in litres. */
const volume = f => { let down = 0, up = 0; for (let i = 0; i < f.map.length; i += 4) { down += unhalf(f.map[i]); up += unhalf(f.map[i + 1]) } return [down * f.cell ** 2 * 1000, up * f.cell ** 2 * 1000] }
const trail = (f, n = 8, z0 = 0) => { for (let i = 0; i < n; i++) { f.stamp({ x: (i % 2 ? 1 : -1) * 0.12, z: z0 - i * 0.4, kind: 'paw', side: i % 2 ? 1 : -1 }); wait(f, 0.3) } }

test('every kind of ground has an answer, with colours its recipe has', () => {
  assert.deepEqual(Object.keys(ANSWERS).sort(), Object.keys(GROUNDS).sort()); const plain = answerOf('nothing anybody knows')
  for (const [k, a] of Object.entries(ANSWERS)) { const c = groundOf(PLANETS['Second Earth'], { kind: k }).colours; assert.ok(c[a.under] && c[a.light], `${k}: ${a.under}, ${a.light}`); assert.deepEqual(Object.keys(a).sort(), Object.keys(plain).sort(), k); assert.ok(a.say.length > 20 && a.sink >= 0 && a.sink < 0.12 && a.rim >= 0 && a.rim < 1 && a.fade > 0, k) }
  assert.equal(new Set(Object.values(ANSWERS).map(a => a.say)).size, Object.keys(ANSWERS).length); assert.equal(answerOf('goo', { heal: 9 }).heal, 9)
})
test('soft ground is pressed in and comes up round it; hard ground does not move', () => {
  for (const [k, a] of Object.entries(ANSWERS)) { const f = createPressField({ ground: k }), r = f.stamp({ x: 0, z: 0, kind: 'paw' }); f.step(1 / 60); const [down, up] = volume(f), at = f.at(0, 0.06); assert.ok(r, k); if (!a.sink) { assert.equal(down + up, 0, k); assert.ok(at.pack > 0.2, `${k} keeps a damp or dusty mark`); continue } assert.ok(at.sink > a.sink * 0.5, `${k}: ${at.sink} of ${a.sink}`); if (a.rim > 0.2 && !a.plate) assert.ok(up > down * a.rim * 0.4 && up < down, `${k}: ${down.toFixed(2)} l down, ${up.toFixed(2)} l up`) }
})
test('a light tread goes less deep, and feet of every kind leave their own shape', () => {
  const deep = p => { const f = createPressField({ ground: 'sporedust' }); return f.stamp({ x: 0, z: 0, pressure: p }).depth }; assert.ok(deep(0.4) < deep(1) * 0.6); const seen = new Set(); for (const kind of Object.keys(MARKS)) { const f = createPressField({ ground: 'sporedust' }); assert.ok(f.stamp({ x: 0, z: 0, kind }), kind); f.step(0.1); seen.add(hash(f.map)) } assert.equal(seen.size, Object.keys(MARKS).length)
  // Which way it points turns the mark with it.
  const f = createPressField({ ground: 'sporedust' }); f.stamp({ x: 0, z: 0, kind: 'body', dx: 1, dz: 0 }); assert.ok(f.at(0.6, 0).sink > 0.03 && f.at(0, 0.6).sink === 0)
})
test('the same marks give the same bytes, and other marks others', () => {
  const run = s => { const f = createPressField({ ground: (x, z) => z > -1 ? 'crystalsand' : 'glowclay' }); trail(f, 6 + s); f.move(0, -1); wait(f, 1); return hash(f.map, f.trace) }; assert.equal(run(0), run(0)); assert.notEqual(run(0), run(1))
})
test('sand slides shut without losing any, dust keeps its walls', () => {
  const steepest = f => { let m = 0; for (let x = -0.3; x < 0.3; x += f.cell) { const d = (f.at(x + f.cell, 0).sink - f.at(x + f.cell, 0).rise) - (f.at(x, 0).sink - f.at(x, 0).rise); m = Math.max(m, Math.abs(d) / f.cell) } return m }
  const sand = createPressField({ ground: answerOf('crystalsand', { heal: 0 }) }), dust = createPressField({ ground: 'sporedust' }); for (const f of [sand, dust]) { f.stamp({ x: 0, z: 0, kind: 'pad' }); f.step(0) } const before = volume(sand); wait(sand, 1.5); wait(dust, 1.5); const after = volume(sand); assert.ok(Math.abs((before[0] - before[1]) - (after[0] - after[1])) < before[0] * 0.02, `${before} -> ${after}`); assert.ok(steepest(sand) < 1.2, `sand stands at ${steepest(sand)}`); assert.ok(steepest(dust) > 1.5, `dust stands at ${steepest(dust)}`)
})
test('moss springs back, goo closes, dust stays; and then nothing is worked on any more', () => {
  const left = (kind, s) => { const f = createPressField({ ground: kind }); f.stamp({ x: 0, z: 0 }); f.step(1 / 60); const a = f.at(0, 0.1).sink; wait(f, s); return f.at(0, 0.1).sink / a }
  assert.ok(Math.abs(left('breathmoss', 6) - 0.5) < 0.12, `half after its half time: ${left('breathmoss', 6)}`); assert.ok(left('goo', 6) < 0.25); assert.ok(left('sporedust', 60) > 0.95)
  const f = createPressField({ ground: 'silkfloor' }); f.stamp({ x: 0, z: 0 }); wait(f, 25); assert.equal(f.stats().blocks, 0); assert.equal(f.at(0, 0).answer, null); let n = 0; f.take(() => n++, () => n++); f.step(1); f.take(() => n = 99); assert.ok(n < 99, 'nothing to send when nothing changes')
})
test('the window follows, and your trail is there when you come back', () => {
  const f = createPressField({ ground: 'sporedust' }), g = createPressField({ ground: 'breathmoss' }); for (const q of [f, g]) { q.stamp({ x: 0.1, z: 0.2 }); q.step(1 / 60) } const was = f.at(0.1, 0.25).sink, moss = g.at(0.1, 0.25).sink; assert.ok(was > 0.05)
  for (let i = 1; i <= 60; i++) for (const q of [f, g]) { q.move(0, -i * 0.15); q.step(1 / 60) } assert.equal(f.at(0.1, 0.25).sink, 0); assert.ok(f.stats().pages > 0)
  // Gone from the window, still in the wide trace, 28 metres across.
  const n = 512, c = f.wide / n, p = ((Math.floor(0.25 / c) + n) % n * n + (Math.floor(0.1 / c) + n) % n) * 2; assert.ok(f.trace[p] < 110, `trace says ${f.trace[p]}`); wait(g, 5); for (const q of [f, g]) { q.move(0, 0); q.step(0.3) } assert.ok(Math.abs(f.at(0.1, 0.25).sink - was) < 0.002); const back = g.at(0.1, 0.25).sink; assert.ok(back > 0.005 && back < moss * 0.62, `moss went on healing: ${moss} -> ${back}`)
  f.clear(); f.step(0.1); assert.equal(volume(f)[0], 0); assert.ok(f.trace.every((v, i) => i % 2 ? v === 0 : v === 128))
})
test('two grounds under one foot each answer for themselves, and firm spots take nothing', () => {
  const f = createPressField({ ground: (x) => x < 0 ? 'sporedust' : null }); f.stamp({ x: -0.02, z: 0, kind: 'pad' }); assert.ok(f.at(-0.1, 0).sink > 0.03); assert.equal(f.at(0.1, 0).sink, 0); const g = createPressField({ ground: 'breathmoss', hold: x => x < 0 ? 1 : 0 }); g.stamp({ x: -0.02, z: 0, kind: 'pad' }); assert.ok(g.at(-0.12, 0).sink > 0.03 && g.at(0.1, 0).sink < 0.004); assert.equal(createPressField({ ground: () => null }).stamp({ x: 0, z: 0 }), null)
})
test('only what changed is handed over', () => {
  const f = createPressField({ ground: 'sporedust' }); let cells = 0, far = 0; f.take((x, y, w, h) => cells += w * h, (x, y, w, h) => far += w * h); f.stamp({ x: 0, z: 0 }); cells = far = 0; assert.equal(f.take((x, y, w, h) => { assert.ok(x >= 0 && y >= 0 && x + w <= 512 && y + h <= 512); cells += w * h }, (x, y, w, h) => far += w * h), true); assert.ok(cells > 200 && cells < 512 * 512 * 0.03, `${cells} cells`); assert.ok(far > 0 && far < 400)
})
test('it asks for what it needs, in words', () => { assert.throws(() => createPressField({ ground: 'cheese' }), /Unknown ground/); assert.throws(() => createPressField({ res: 300 }), /256/); const f = createPressField(); assert.throws(() => f.stamp({ x: 0, z: 0, kind: 'fin' }), /presses/); assert.throws(() => f.stamp({ x: NaN, z: 0 }), /metres/); assert.throws(() => f.step(-1), /forward/); assert.equal(f.stamp({ x: 90, z: 0 }), null) })
test('memory stays under 8 MB with the copies on the card, and steps are quick', () => {
  const f = createPressField({ ground: 'crystalsand' }), all = f.bytes + f.map.byteLength + f.trace.byteLength + f.near.byteLength; assert.ok(all < 8e6, `${all} bytes`); trail(f, 12); const t = performance.now(); for (let i = 0; i < 300; i++) f.step(1 / 60); const rest = (performance.now() - t) / 300; assert.ok(rest < 3, `${rest.toFixed(3)} ms a step`) // a loose bar: shared machines are slow
  assert.equal(unhalf(half(0.1)).toFixed(4), '0.1000'); assert.equal(half(0), 0); const n = threadNoise(); assert.equal(n.data.length, n.n * n.n * 4)
})
test('grounds are baked as before: this is a layer over them', () => { const r = groundOf(PLANETS['Lava world'], { kind: 'emberveil', seed: 2 }); assert.ok(!('sink' in r) && !('press' in r)); assert.equal(hash(bakeGround(r, { size: 64 }).colour), hash(bakeGround(r, { size: 64 }).colour)) })
