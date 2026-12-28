import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGovernor, governorLine, GOVERNOR_STEPS, surviveLoss } from '../src/three/governor.js'

/** Runs a governor for some seconds of made-up time. cost(seconds, step) -> ms a frame takes. Tells every step taken, with its second. */
function run(cost, seconds, options = {}, each = null) {
  const log = [], g = createGovernor(options); let t = 1000; g.on(e => { if (e.why !== 'start') log.push({ s: (t - 1000) / 1000, ...e }) }); g.frame(t)
  while (t < 1000 + seconds * 1000) { t += cost((t - 1000) / 1000, g.index); each?.(g, (t - 1000) / 1000); g.frame(t) } return { g, log, path: log.map(e => e.index) }
}
const wobble = (() => { let n = 0; return x => x * (1 + 0.04 * Math.sin(++n * 12.9898)) })()
/** A graphics card on a 60 Hz screen: it shows a picture at the next beat after it is done. */
const vsync = ms => Math.ceil(ms / (1000 / 60) - 0.02) * (1000 / 60)

test('steady 60: nothing changes, and a page that began lower climbs to the best', () => {
  assert.deepEqual(run(() => wobble(16.7), 120).path, []); const { g, log } = run(() => wobble(16.7), 120, { start: 3 }); assert.equal(g.index, 0); assert.deepEqual(log.map(e => e.index), [2, 1, 0]); for (let i = 1; i < log.length; i++) assert.ok(log[i].s - log[i - 1].s > 9, 'each step waits')
})
test('steady 25 whatever is drawn: down to the lowest, one after another, and it stays there', () => {
  const { g, log } = run(() => wobble(40), 300); assert.equal(g.index, GOVERNOR_STEPS.length - 1); assert.ok(log.length <= GOVERNOR_STEPS.length - 1, `${log.length} changes`); assert.ok(log[0].s > 3 && log.at(-1).s < 25); for (let i = 1; i < log.length; i++) assert.ok(log[i].s - log[i - 1].s > 2)
})
test('spikes, a tab switch and a shader being made change nothing', () => {
  let n = 0; assert.deepEqual(run(() => ++n % 60 === 0 ? 90 : n % 211 === 0 ? 260 : 16.7, 90).path, []); let away = false; assert.deepEqual(run(s => { if (s > 30 && !away) { away = true; return 45000 } return 16.7 }, 120).path, [])
  let k = 0; assert.deepEqual(run(s => s > 20 && k < 2 ? (k++, 900) : 16.7, 60).path, [])
})
test('a slow start is not held against it', () => {
  assert.deepEqual(run(s => s < 2.8 ? 120 : 16.7, 60).path, [])
  assert.deepEqual(run(s => s < 14 ? 70 : 16.7, 60, {}, (g, s) => { if (s < 14) g.hush(0.5) }).path, [], 'while plants grow the page says hush')
  assert.ok(run(() => 70, 60, {}, g => g.hush(0.5)).g.index > 0, 'but not for ever')
})
test('a very slow page drops several steps at once', () => { const { log } = run((s, i) => [160, 120, 80, 40, 20, 15][i], 20); assert.ok(log[0].index >= 3); assert.ok(log[0].s < 7) })
test('one frame a second is judged too', () => { const { g, log } = run(() => wobble(1300), 60); assert.equal(g.index, 5); assert.ok(log[0].s < 15, `${log[0]?.s}`) })
test('a phone that gets warm: down when it slows, no to and fro after', () => {
  const cold = [15, 13, 12, 10, 8, 6], { g, log } = run((s, i) => vsync(cold[i] * (s < 60 ? 1 : 1.75)), 900)
  assert.ok(log[0].s > 60 && log[0].s < 66, `first change at ${log[0].s}`); assert.ok(g.index >= 2 && g.index <= 4, `rests at ${g.index}`)
  const late = log.filter(e => e.s > 90); assert.ok(late.length <= 10, `${late.length} changes in the thirteen minutes after`); assert.ok(late.filter(e => e.s > 450).length <= 4)
  const cool = run((s, i) => vsync(cold[i] * (s > 60 && s < 200 ? 1.75 : 1)), 1500); assert.equal(cool.g.index, 0, 'it climbs back once the phone is cool')
})
test('a step up that failed is not tried again for a long time, and longer each time', () => {
  const { log } = run((s, i) => vsync([30, 24, 15, 12, 10, 8][i]), 1800), ups = log.filter(e => e.why === 'ease'); assert.ok(ups.length >= 2 && ups.length <= 6, `${ups.length} tries in half an hour`); const again = ups.filter(e => e.index === 1).map(e => e.s); for (let i = 1; i < again.length; i++) assert.ok(again[i] - again[i - 1] > 110, `${again[i] - again[i - 1]} s`); for (let i = 2; i < again.length; i++) assert.ok(again[i] - again[i - 1] > (again[i - 1] - again[i - 2]) * 1.2)
})
test('a screen held at thirty is not blamed on the picture', () => { const { g } = run(() => 1000 / 30, 400); assert.equal(g.index, 0); assert.ok(g.capped) })
test('hold keeps a step; lost begins again at the lowest and is slow to climb', () => {
  const said = [], g = createGovernor({ apply: s => said.push(s.name) }); g.hold(5); for (let t = 0; t < 60000; t += 16.7) g.frame(t + 1); assert.equal(g.index, 5); g.hold(null); assert.deepEqual(said, ['least'])
  const { g: l, log } = run(() => 16.7, 260, {}, (g, s) => { if (s > 20 && !g.losses) g.lost() }); assert.equal(l.losses, 1); assert.equal(log[0].why, 'lost'); assert.equal(log[0].index, 5); assert.ok(log[1].s - log[0].s > 170)
})
test('steps of a game\'s own, and nonsense refused', () => { const { g } = run(() => 40, 30, { steps: [{ trees: 900 }, { trees: 300 }], target: 60 }); assert.equal(g.step.trees, 300); assert.throws(() => createGovernor({ steps: [] }), /at least one/); assert.throws(() => createGovernor({ target: 0 }), /target/) })
test('the line says what is worth sending', () => { const { g } = run(() => 20, 10); assert.match(governorLine(g, { info: { render: { triangles: 182400, drawCalls: 96 }, memory: { texturesSize: 31e6 } }, domElement: { width: 540, height: 1035 }, backend: { isWebGPUBackend: true } }), /^50 fps, longest 20 ms · step 1\/6 full · 182k triangles · 96 draws · 31 MB textures · 540x1035 WebGPU$/) })
test('a lost card: rebuilt once each time, watched again, and given up after the third', async () => {
  const warn = console.warn; console.warn = () => {}; try { const said = [], a = {}, b = {}, c = {}, g = createGovernor(), next = [b, c]; surviveLoss(a, { governor: g, rebuild: async () => next.shift(), say: t => said.push(t) }); await Promise.all([a.onDeviceLost({ api: 'WebGPU' }), a.onDeviceLost({ api: 'WebGPU' })]); assert.equal(g.losses, 1); assert.ok(b.onDeviceLost); assert.match(said[1], /^Started again/); await b.onDeviceLost({}); await c.onDeviceLost({}); assert.match(said.at(-1), /keeps stopping/); assert.equal(g.index, 5) } finally { console.warn = warn }
})

test('a phone with room climbs above the plain steps, to its screen and no further, and comes down when it is too much', async () => {
  const { sharperSteps } = await import('../src/three/governor.js'), a = sharperSteps(1.5, 3); assert.deepEqual(a.steps.slice(0, 4).map(s => s.pixels), [2, 1.67, 1.33, 1]); assert.equal(a.full, 3); assert.deepEqual(sharperSteps(1.5, 2.6).steps.slice(0, 4).map(s => s.pixels), [1.733, 1.67, 1.33, 1]); assert.equal(sharperSteps(1.5, 1.5).full, 0); assert.equal(sharperSteps(2, 1).full, 0)
  const easy = run(() => wobble(16.7), 90, { steps: a.steps, start: a.full }); assert.equal(easy.g.index, 0); assert.ok(easy.log.at(-1).s < 60, `at the top after ${easy.log.at(-1).s} s`)
  const cost = [26, 19, 13, 8, 7, 6, 5, 4, 3], some = run((s, i) => vsync(cost[i]), 600, { steps: a.steps, start: a.full }); assert.equal(some.g.index, 2, 'it rests on the best it can hold'); assert.ok(some.log.filter(e => e.why === 'ease' && e.index === 1).length <= 4)
  const warm = run((s, i) => vsync(cost[i] * (s > 120 ? 1.6 : 0.6)), 400, { steps: a.steps, start: a.full }); assert.ok(warm.log.some(e => e.index === 0)); assert.ok(warm.g.index >= 3, `warm, it rests at ${warm.g.index}`)
})

test('shaders are made ready one thing at a time, and the picture always finds the screen again', async () => {
  const { createWarm } = await import('../src/three/warm.js'); let target = null, inside = 0, most = 0, shown = []
  const renderer = { getRenderTarget: () => target, setRenderTarget: t => { target = t }, async compileAsync(m) { shown.push(m.visible); const was = target; target = 'aside'; most = Math.max(most, ++inside); await new Promise(r => setTimeout(r, 3)); inside--; target = was; if (m.bad) throw new Error('no') } }
  const warm = createWarm(() => renderer, {}, {}), things = Array.from({ length: 5 }, (_, i) => ({ visible: false, bad: i === 2 })), got = await Promise.allSettled(things.map(warm))
  assert.equal(most, 1); assert.deepEqual(shown, [true, true, true, true, true]); assert.ok(things.every(m => !m.visible)); assert.equal(target, null); assert.deepEqual(got.map(g => g.status), ['fulfilled', 'fulfilled', 'rejected', 'fulfilled', 'fulfilled'])
  assert.equal(warm.steady(), false); target = 'lost'; assert.equal(warm.steady(), true); assert.equal(target, null)
})
