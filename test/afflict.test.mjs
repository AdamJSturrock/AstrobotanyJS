// Plants that burn, freeze and fall ill: the network they spread along, the simulation, what it leaves, and what goes into a file.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { afflict, FAMILIES, grow, resolve, susceptible, AFFLICTION_STRAINS } from '../src/index.js'
import { createAffliction, createOutbreak, growthsOf, networkOf, STATE, touchedBy } from '../src/afflict/index.js'

const hash = d => { const h = createHash('sha1'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex') }
const oak = grow({ family: 'maple', seed: 5 }, { detail: 0.25 }), low = [0, oak.height * 0.08, 0]
const run = (a, seconds, env, dt = 1 / 60) => { for (let i = 0; i < seconds / dt; i++) a.step(dt, env); return a }
const lit = a => { const n = a.network, o = []; for (let k = 0; k < n.count; k++) if (a.state[k * STATE] > 0.05) o.push(k); return o }

test('the network is one connected plant and every vertex has a patch', () => {
  for (const f of ['maple', 'gillcap', 'lavaspine', 'staghorn']) {
    const d = grow({ family: f, seed: 5 }, { detail: 0.2 }), n = networkOf(d), seen = new Uint8Array(n.count), todo = [0]; seen[0] = 1; while (todo.length) { const k = todo.pop(); for (let e = n.first[k]; e < n.first[k + 1]; e++) if (!seen[n.to[e]]) { seen[n.to[e]] = 1; todo.push(n.to[e]) } }
    assert.ok(seen.reduce((a, b) => a + b) > n.count * 0.97, `${f}: ${seen.reduce((a, b) => a + b)} of ${n.count} patches hang together`); assert.equal(networkOf(d), n, 'built once')
    for (let i = 0; i < d.count; i += 7) { const s = n.share[i * 4] + n.share[i * 4 + 1] + n.share[i * 4 + 2] + n.share[i * 4 + 3]; if (n.node[i] >= 0) assert.ok(Math.abs(s - 65535) < 4, `${f}: vertex ${i} listens to ${s}`) }
  }
})
test('fire starts where it is touched, climbs, takes the leaves first and burns out', () => {
  const a = createAffliction(oak, { kind: 'burn' }), kinds = {}; a.on('*', e => { kinds[e.type] = (kinds[e.type] ?? 0) + 1 }); a.start(low); run(a, 3)
  const n = a.network, near = lit(a); assert.ok(near.length > 0); for (const k of near) assert.ok(n.at[k * 3 + 1] < oak.height * 0.4, 'after three seconds it is still low')
  run(a, 87); const s = a.share; assert.ok(s.burnt > 0.9, `burnt ${s.burnt}`); assert.ok(s.gone > 0.4, 'the leaves are gone'); assert.ok(s.burning < 0.02, 'and it is out'); assert.ok(kinds.ignite === 1 && kinds.spread > 100 && kinds.ash > 50 && kinds.out > 100)
  let leaf = 0, wood = 0; for (let k = 0; k < n.count; k++) n.leaf[k] > 0.5 ? leaf = Math.max(leaf, a.state[k * STATE + 4]) : n.thick[k] > 0.03 && (wood = Math.max(wood, a.state[k * STATE + 4])); assert.ok(leaf > 0.95 && wood < 0.05, 'thick wood stays, charred')
})
test('the same steps give the same plant, whatever the frame rate, and a saved one goes on', () => {
  const env = { wind: 1.2, wet: 0.1 }, a = createAffliction(oak, { kind: 'burn', seed: 4 }), b = createAffliction(oak, { kind: 'burn', seed: 4 }); a.start(low); b.start(low); run(a, 30, env, 1 / 60); run(b, 30, env, 1 / 20); assert.ok(Math.abs(a.share.burnt - b.share.burnt) < 0.03)
  const c = createAffliction(oak, { kind: 'burn', seed: 4 }); c.start(low); run(c, 30, env, 1 / 60); assert.deepEqual(c.state, a.state)
  const d = createAffliction(oak, { from: JSON.parse(JSON.stringify(a.toJSON())) }); run(a, 10, env); run(d, 10, env); assert.deepEqual(d.state, a.state)
})
test('rain holds a fire back, wind carries it', () => {
  const at = env => { const a = createAffliction(oak, { kind: 'burn' }); a.start(low); return run(a, 45, env).share.burnt }; const dry = at({}), wet = at({ wet: 1 }); assert.ok(wet < dry * 0.5, `${wet} in rain, ${dry} dry`)
})
test('ice creeps from the ground, stiffens, thaws when it is warm and shatters only where it is frozen through', () => {
  const a = createAffliction(oak, { kind: 'freeze' }); assert.equal(a.shatter([0, oak.height * 0.5, 0]).length, 0); a.start('ground'); run(a, 3); for (let k = 0; k < a.network.count; k++) if (a.state[k * STATE + 2] > 0.3) assert.ok(a.network.at[k * 3 + 1] < oak.height * 0.3); run(a, 60); assert.ok(a.share.frozen > 0.95)
  const n = a.network; let twig = 0; for (let k = 0; k < n.count; k++) if (n.rise[k] > n.rise[twig] && n.leaf[k] < 0.5) twig = k; const off = a.shatter([n.at[twig * 3], n.at[twig * 3 + 1], n.at[twig * 3 + 2]]); assert.ok(off.length > 0 && off.length < n.count * 0.6); assert.ok(a.events.some(e => e.type === 'shatter'))
  const b = createAffliction(oak, { kind: 'freeze' }); b.start('ground'); run(b, 60); run(b, 60, { temperature: 30 }); assert.ok(b.share.frozen < 0.1, `thawed to ${b.share.frozen}`)
})
test('sickness runs along the sap and can be cured, but leaves a scar', () => {
  for (const strain of Object.keys(AFFLICTION_STRAINS)) { const a = createAffliction(oak, { kind: strain }); assert.equal(a.kind, 'infect'); a.start(low); run(a, 40); assert.ok(a.share.sick > 0.7, `${strain} ${a.share.sick}`); if (strain !== 'void') continue; a.cure(); assert.equal(a.share.sick, 0); let scar = 0; for (let k = 0; k < a.network.count; k++) scar = Math.max(scar, a.state[k * STATE + 7]); assert.ok(scar > 0.5); assert.ok(a.settled) }
})
test('every family says how it takes each affliction, in a sentence', () => {
  let i = 0; for (const f of FAMILIES.keys()) { if (i++ % 10) continue; const s = susceptible(resolve({ family: f, seed: 1 })); for (const q of [s.burn, s.freeze, ...Object.values(s.infect)]) { assert.ok(q.factor > 0 && q.factor <= 2 && q.cap > 0 && q.cap <= 1 && q.how); assert.match(q.why, /^[A-Z].*\.$/) } }
  const says = (f, genes) => susceptible(resolve({ family: f, seed: 1, genes })); assert.equal(says('lavaspine').burn.how, 'feeds'); assert.equal(says('staghorn').burn.how, 'steams'); assert.equal(says('maple', { stage: 0.9 }).burn.how, 'blazes'); assert.ok(says('maple', { frost: 0.8 }).burn.factor < 0.6)
})
test('baked, it is ordinary mesh data and the plant it came from is untouched', () => {
  const was = hash(oak); for (const [kind, amount] of [['burn', 0.6], ['freeze', 0.9], ['bloom', 0.8], ['vines', 0.8]]) {
    const d = afflict(oak, { kind, amount }); assert.equal(hash(oak), was); assert.notEqual(hash(d), was); assert.equal(d.index.length, d.solidCount + d.thinCount + d.glassCount); assert.equal(d.triangles, d.index.length / 3); for (const k of ['position', 'normal']) { assert.equal(d[k].length, d.count * 3); assert.ok(d[k].every(Number.isFinite), `${kind} ${k}`) } for (const k of ['ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise']) assert.equal(d[k].length, d.count * 4); assert.ok(d.index.every(i => i < d.count)); assert.equal(hash(afflict(oak, { kind, amount })), hash(d), 'the same every time'); assert.ok(d.afflicted.why)
  }
  assert.equal(afflict(oak, { kind: 'burn', amount: 0 }), oak); const g = { family: 'maple', seed: 5 }; assert.equal(hash(grow(g, { detail: 0.25 })), was); assert.equal(hash(afflict(g, { detail: 0.25, kind: 'burn', amount: 0.6 })), hash(grow(g, { detail: 0.25, afflict: { kind: 'burn', amount: 0.6 } })))
})
test('growths stand on the plant and none reaches through the ground', () => {
  for (const what of ['freeze', ...Object.keys(AFFLICTION_STRAINS)]) { const e = growthsOf(oak, networkOf(oak), what); assert.ok(e && e.triangles > 500 && e.triangles < 90000, `${what}: ${e?.triangles}`); assert.ok(e.min[1] > oak.min[1] - oak.height * 0.03, `${what} reaches ${e.min[1]}`); assert.ok(e.host.every(h => h < oak.count)) }
})
test('it jumps to a neighbour that is close, not to one far away, and events from others start it', () => {
  const o = createOutbreak({ seed: 2 }), w = oak.max[0] - oak.min[0], a = o.add(oak, { x: 0 }), b = o.add(oak, { x: w * 1.02, yaw: 1 }), far = o.add(oak, { x: w * 9 }), jumps = []; o.on('jump', e => jumps.push(e)); o.start(a, [0, low[1], 0], { kind: 'burn' }); for (let i = 0; i < 1400; i++) o.step(0.1, { wind: 1, direction: 0 })
  assert.equal(jumps.length, 1, jumps.map(e => `${e.kind} ${e.from.id}>${e.plant.id} ${e.t}`).join()); assert.equal(jumps[0].plant, b); assert.equal(jumps[0].from, a); assert.ok(jumps[0].at[0] > w * 0.3); assert.equal(far.sim, null)
  assert.equal(touchedBy({ type: 'land', does: 'chill' }), 'freeze'); assert.equal(o.hear({ type: 'land', does: ['stick', 'burn'], at: [w * 9, 0.1, 0], r: 0.5 }), 1); assert.equal(far.sim.kind, 'burn')
  const p = createOutbreak({ seed: 2 }); for (const h of o.hosts) p.add(h.data, { matrix: h.m }); p.restore(JSON.parse(JSON.stringify(o.toJSON()))); for (let i = 0; i < 50; i++) { o.step(0.1); p.step(0.1) } assert.deepEqual(p.hosts[2].sim.state, o.hosts[2].sim.state)
})
