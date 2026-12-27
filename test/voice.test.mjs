// Voices: plain parameters that follow the body, sound that is clean and different from kind to kind, and a chorus that stays a place, not a noise.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createConductor, FAMILIES, noteOf, placeVoice, PLANETS, renderCall, renderChorus, resolve, scaleOf, speciesOf, VOICE_KINDS, voiceOf, worldOf } from '../src/index.js'
import { createChorus } from '../src/three/voice.js'

const SR = 24000, ids = [...FAMILIES.keys()], some = ids.filter((_, i) => i % 21 === 0), of = (family, more = {}) => resolve({ family, seed: 3, ...more })
/** Energy in 16 log bands from 80 Hz up, by a plain Goertzel sweep, normalised; and how long the sound lasts and how sudden it is. */
function print(x) {
  const n = Math.min(x.length, 16384), bands = []; for (let b = 0; b < 28; b++) { const f = 80 * 2 ** (b / 4), w = 2 * Math.cos(2 * Math.PI * f / SR); let e = 0; for (let from = 0; from + 1024 <= n; from += 1024) { let s1 = 0, s2 = 0; for (let i = from; i < from + 1024; i++) { const s = x[i] + w * s1 - s2; s2 = s1; s1 = s } e += s1 * s1 + s2 * s2 - w * s1 * s2 } bands.push(Math.sqrt(Math.max(0, e))) }
  const t = Math.hypot(...bands) || 1; let on = 0; const g = 480; for (let i = 0; i + g < x.length; i += g) { let s = 0; for (let k = 0; k < g; k++) s += x[i + k] ** 2; if (s / g > 1e-4) on++ } return [...bands.map(b => b / t), on * g / x.length]
}
const like = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))

test('a voice is plain JSON, the same every time, in its world\'s scale', () => {
  for (const id of some) { const g = of(id), v = voiceOf(g); assert.deepEqual(JSON.parse(JSON.stringify(v)), v); assert.deepEqual(voiceOf(resolve(JSON.parse(JSON.stringify(g)))), v); assert.ok(VOICE_KINDS.includes(v.kind)); assert.ok(v.every > 1 && v.seconds > 0 && v.seconds <= 7)
    for (const n of v.notes) assert.ok(Array.from({ length: 60 }, (_, i) => noteOf(v.scale, i - 8)).some(hz => Math.abs(hz / n.hz - 1) < 0.002), `${id}: ${n.hz}`) }
  assert.deepEqual(scaleOf(), scaleOf(of('oak'))); const w = worldOf(PLANETS['Ice moon']); assert.deepEqual(scaleOf(w), scaleOf(speciesOf(w, 5))); assert.notEqual(scaleOf(w).root, scaleOf().root)
})

test('size sets pitch, matter sets sound, temperament sets pace', () => {
  for (const id of ['oak', 'starbloom', 'ribcolumn', 'gillcap']) { const small = voiceOf(of(id, { height: 0.5 })), big = voiceOf(of(id, { height: 12 })); assert.ok(small.hz > big.hz * 1.5 || small.kind !== big.kind, id); assert.ok(big.reach > small.reach) }
  assert.equal(voiceOf(of('starbloom', { genes: { crystal: 1, frost: 0.8, facets: 0.6 } })).kind, 'chime')
  assert.equal(voiceOf(of('starbloom', { genes: { bubbly: 1, wet: 1, crystal: 0, frost: 0 } }), { water: true }).kind, 'bubble')
  assert.ok(voiceOf(of('oak', { genes: { tempo: 1.2, restless: 1.6 } })).every < voiceOf(of('oak', { genes: { tempo: 0.05, restless: 0 } })).every * 0.7)
  assert.ok(new Set(ids.map(id => voiceOf(of(id)).kind)).size === VOICE_KINDS.length)
})

test('water, age and season change it', () => {
  const g = of('starbloom'), v = voiceOf(g); assert.ok(voiceOf(g, { water: true }).bright < v.bright); assert.ok(voiceOf(g, { stage: 0 }).hz > v.hz); assert.ok(voiceOf(g, { stage: 0.75 }).hz <= v.hz)
  const dead = voiceOf(g, { stage: 0.95 }); assert.ok(dead.loud < v.loud * 0.6 && dead.every > v.every * 2); assert.match(dead.words, /creaks/)
  const winter = voiceOf(g, { season: 3 }); assert.ok(winter.loud < v.loud && winter.every > v.every * 2); assert.ok(voiceOf(g, { season: 2 }).breath > v.breath)
})

test('every call is clean: no clipping, no lean, no step at either end, and all about as loud', () => {
  const loud = []
  for (const id of some) for (const what of ['call', 'touch', 'alarm']) {
    const x = renderCall(voiceOf(of(id)), { what }), n = x.length; let peak = 0, mean = 0, best = 0; for (const s of x) { assert.ok(Number.isFinite(s), id); peak = Math.max(peak, Math.abs(s)); mean += s }
    for (let i = 0; i + 600 < n; i += 600) { let e = 0; for (let k = 0; k < 600; k++) e += x[i + k] ** 2; best = Math.max(best, Math.sqrt(e / 600)) }
    assert.ok(peak <= 0.75 && peak > 0.08, `${id} ${what}: peak ${peak}`); assert.ok(Math.abs(mean / n) < 1e-4, `${id}: DC`); assert.ok(Math.abs(x[0]) < 0.01 && Math.abs(x[n - 1]) < 0.01, `${id} ${what}: ends on a step`); if (what === 'call') loud.push(best)
  }
  loud.sort((a, b) => a - b); assert.ok(loud.at(-1) / loud[0] < 5, `${loud[0]} to ${loud.at(-1)}`)
})

test('the same call is the same sound; takes differ a little; species differ a lot', () => {
  const v = voiceOf(of('starbloom')); assert.deepEqual(renderCall(v), renderCall(v)); assert.notDeepEqual(renderCall(v, { take: 1 }), renderCall(v))
  const by = {}; for (const id of ids) { const u = voiceOf(of(id)); if (!u.second) (by[u.kind] ??= []).length < 2 && by[u.kind].push(u) }
  const P = Object.fromEntries(Object.entries(by).map(([k, l]) => [k, l.map(u => print(renderCall(u, { sampleRate: SR })))])); assert.equal(Object.keys(P).length, VOICE_KINDS.length)
  const list = some.map(id => print(renderCall(voiceOf(of(id)), { sampleRate: SR }))); let same = 0, all = 0; for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) { all++; if (like(list[i], list[j]) > 0.985) same++ } assert.ok(same / all < 0.04, `${same} of ${all} pairs alike`)
})

test('a forest takes turns: few at once, gaps between, headroom, and quiet far away', () => {
  const w = worldOf(PLANETS['Second Earth']), scale = scaleOf(w), S = Array.from({ length: 60 }, (_, i) => ({ voice: voiceOf(speciesOf(w, 40 + i % 12), { scale }), at: [Math.cos(i * 2.4) * (2 + i * 0.45), 0, Math.sin(i * 2.4) * (2 + i * 0.45)] }))
  const x = renderChorus(S, { seconds: 20, scale, limit: 7 }), again = renderChorus(S, { seconds: 20, scale, limit: 7 }); assert.deepEqual(x.left, again.left)
  let peak = 0, e = 0; for (let i = 0; i < x.left.length; i++) { peak = Math.max(peak, Math.abs(x.left[i]), Math.abs(x.right[i])); e += x.left[i] ** 2 } const db = 10 * Math.log10(e / x.left.length); assert.ok(peak < 0.7 && peak > 0.05, `peak ${peak}`); assert.ok(db < -22 && db > -48, `${db} dB`)
  assert.ok(x.events.length > 8 && x.events.length < 40, `${x.events.length} calls`); for (const a of x.events) assert.ok(x.events.filter(b => b.time <= a.time && b.time + b.seconds > a.time).length <= 7)
  for (const a of x.events) assert.ok(Math.abs(a.time / (scale.pulse / 2) - Math.round(a.time / (scale.pulse / 2))) < 1e-6, 'off the pulse')
  assert.equal(renderChorus(S.map(s => ({ ...s, at: [500, 0, 0] })), { seconds: 5, scale }).events.length, 0)
})

test('a touch hushes a shy plant, an alarm spreads outwards and then all is still', () => {
  const v = voiceOf(of('starbloom', { genes: { shy: 1.5 } })), ears = { at: [0, 1.6, 0], right: [1, 0, 0] }, c = createConductor(); for (let i = 0; i < 8; i++) c.add(i, voiceOf(of(some[i])), [i * 3, 0, 0]); c.add('shy', v, [1, 0, 0])
  c.next(0, 0.25, ears); c.call('shy', 'touch', 0.3); const t = c.next(0.25, 0.5, ears); assert.ok(t.some(e => e.id === 'shy' && e.what === 'touch')); assert.ok(c.singers.get('shy').hush > 5)
  assert.ok(c.alarm('shy', 1) >= 5); const heard = []; for (let k = 0.5; k < 4.5; k += 0.25) heard.push(...c.next(k, k + 0.25, ears)); const alarms = heard.filter(e => e.what === 'alarm'); assert.ok(alarms.length >= 5); assert.ok(alarms.at(-1).time > alarms[0].time + 0.5); assert.ok(heard.filter(e => e.what === 'call' && e.time > 1.1).length === 0)
  const near = placeVoice(v, [3, 0, 0], ears), left = placeVoice(v, [-3, 0, 0], ears), far = placeVoice(v, [9, 0, 0], ears); assert.ok(near.pan > 0.5 && left.pan < -0.5); assert.ok(far.gain < near.gain && far.cut < near.cut); assert.equal(placeVoice(v, [100, 0, 0], ears).gain, 0)
})

test('the player is off until started, and says no where there is no sound to be had', async () => {
  const c = createChorus(); const id = c.add({ genome: of('oak'), position: [0, 0, -3] }); assert.equal(c.playing, false); c.update(); assert.equal(c.voices, 0); assert.equal(await c.start(), false); assert.equal(c.playing, false); assert.equal(c.alarm(id), 0); assert.ok(c.voiceOf(id).hz > 0); assert.throws(() => c.add({}), /genome/); c.dispose()
})

test('before a press the player asks for no sound at all; after one it starts', async () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), act = { hasBeenActive: false }; let made = 0
  const param = () => ({ value: 1, cancelScheduledValues() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }), node = () => new Proxy({ connect: x => x, disconnect() {}, start() {}, stop() {}, gain: param(), pan: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), knee: param(), attack: param(), release: param() }, { set: () => true })
  globalThis.AudioContext = class { constructor() { made++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 48000; this.destination = {} } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n), copyToChannel() {} } } createGain() { return node() } createDynamicsCompressor() { return node() } createConvolver() { return node() } createBufferSource() { return node() } createBiquadFilter() { return node() } createStereoPanner() { return node() } close() {} }
  Object.defineProperty(globalThis, 'navigator', { value: { userActivation: act }, configurable: true })
  try {
    const c = createChorus(), p = { genome: of('starbloom'), position: [0, 0, -2] }; c.add(p); assert.equal(await c.start(), false); assert.equal(made, 0)
    act.hasBeenActive = true; assert.equal(await c.start(), true); assert.equal(made, 1); c.hear({ type: 'touch', plant: p }); c.update(); c.context.currentTime = 0.2; c.update(); assert.ok(c.voices >= 1); c.stop(); assert.equal(c.playing, false); c.dispose()
  } finally { delete globalThis.AudioContext; had ? Object.defineProperty(globalThis, 'navigator', had) : delete globalThis.navigator }
})
