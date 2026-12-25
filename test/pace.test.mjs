import test from 'node:test'
import assert from 'node:assert/strict'
import { createPace, STEPS } from '../studio/pace.js'

const frames = (p, ms, n) => { for (let i = 0; i < n; i++) p.frame(ms) }

test('a device that keeps up stays at full quality', () => {
  const seen = [], p = createPace({ onChange: p => seen.push(p.step) })
  frames(p, 16.7, 4000); frames(p, 33.4, 4000); for (let i = 0; i < 30; i++) p.grew(300, 'Hero')
  assert.deepEqual(seen, []); assert.equal(p.level, 'Hero'); assert.equal(p.look.ratio, 1); assert.equal(p.light, false)
})

test('one slow plant or one hitch changes nothing', () => {
  const p = createPace(); for (const ms of [200, 9000, 200, 180, 210]) p.grew(ms, 'Hero')
  frames(p, 16.7, 30); p.frame(3000); frames(p, 60, 12); frames(p, 16.7, 60)
  assert.equal(p.step, 0); assert.equal(p.level, 'Hero')
})

test('a slow screen steps down in order and ends at Game detail, and is remembered', () => {
  let kept = null; const store = { get: () => kept, set: v => { kept = v } }, p = createPace({ store })
  frames(p, 70, 40); assert.equal(p.step, 1); assert.equal(p.level, 'Hero')
  frames(p, 70, 400); assert.equal(p.step, STEPS.length - 1); assert.equal(p.level, 'Game')
  assert.equal(createPace({ store }).level, 'Game')
  assert.equal(createPace({ store, now: () => Date.now() + 30 * 864e5 }).level, 'Hero', 'forgotten after a while')
})

test('slow growing alone moves Auto to Game, and quick growing brings it back', () => {
  const p = createPace(); for (let i = 0; i < 3; i++) p.grew(2500, 'Hero'); assert.equal(p.level, 'Game'); assert.equal(p.step, 0)
  for (let i = 0; i < 5; i++) p.grew(100, 'Game'); assert.equal(p.level, 'Hero')
})

test('it does not swing back and forth for ever', () => {
  let changes = 0; const p = createPace({ onChange: () => changes++ })
  for (let i = 0; i < 60; i++) { frames(p, 60, 40); frames(p, 16, 400) }
  assert.ok(changes < 9, `${changes} changes`)
})

test('damaged or missing memory is ignored', () => {
  for (const get of [() => 'nonsense', () => { throw new Error('no storage') }, () => '{"step":99,"at":9e15}']) assert.ok(createPace({ store: { get, set() {} } }).step < STEPS.length)
})
