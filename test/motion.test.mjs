import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { grow } from '../src/index.js'
import { PlantMesh } from '../src/core/mesh.js'
import { PROFILES, tube, turned } from '../src/core/shapes.js'
import { CALM, pivot, pose, rideOf } from '../src/motion.js'
import { tears } from '../tools/tears.mjs'

const STILL = { water: 0, strength: 0, dir: 0.4, speed: 1 }, QUIET = { breath: 0, beat: 0, throb: 0, wave: 0, restless: 0 }
const at = (m, time, genes = {}, state = {}) => pose({ ...m, genome: { ...m.genome, genes: { ...m.genome.genes, ...genes } } }, { time, env: STILL, follow: false, ...state })
const gap = (m, Q, i, j) => Math.hypot(...[0, 1, 2].map(c => Q[i * 3 + c] - m.position[i * 3 + c] - Q[j * 3 + c] + m.position[j * 3 + c])) / m.height
const moved = (m, Q, i) => Math.hypot(...[0, 1, 2].map(c => Q[i * 3 + c] - m.position[i * 3 + c])) / m.height
const nearestTo = (m, p, pick) => { let best = Infinity, at = -1; for (let i = 0; i < m.count; i++) if (pick(i)) { const d = Math.hypot(m.position[i * 3] - p[0], m.position[i * 3 + 1] - p[1], m.position[i * 3 + 2] - p[2]); if (d < best) { best = d; at = i } } return at }
const done = (m, genes = {}) => Object.assign(m.finish(), { genome: { genes: { ...CALM, ...QUIET, ...genes } }, body: { c: [0, 0.5, 0], r: 1, s: 0 }, water: false })

// A trunk that swells about its foot (one pivot for the whole body, as an implicit body is) with a twig leaving its top, and
// beside it a stalk built as one part rooted in the ground with a head on top.
function sample({ head = null } = {}) {
  const m = new PlantMesh()
  m.at().bind(0, 0).flex(0); tube(m, [[0, 0, 0], [0, 0.3, 0], [0, 0.6, 0]], { keepRoot: true, radius: t => 0.08 - t * 0.03, sides: 10, cap: 'none' })
  m.root([0, 0.58, 0], [0.6, 0.8, 0], false); tube(m, [[0, 0.58, 0], [0.12, 0.74, 0], [0.24, 0.9, 0]], { keepRoot: true, radius: () => 0.015, sides: 6 })
  m.at().bind(0, 0.3).flex(0); if (head !== null) m.head(head)
  m.root([0.6, 0, 0], [0, 1, 0], true); tube(m, [[0.6, 0, 0], [0.6, 0.5, 0], [0.6, 1, 0]], { keepRoot: true, radius: () => 0.012, sides: 6, cap: 'none' }); m.head(null)
  m.bind(0, 0.3); turned(m, [0.6, 1, 0], [0, 1, 0], 0.05, PROFILES.ball, { sides: 8 })
  return m
}

test('a branch rides the trunk it leaves, so a trunk that swells about its foot carries it', () => {
  const m = done(sample()), loose = { ...m, ride: null }, twig = nearestTo(m, [0.015, 0.58, 0], i => !pivot(m, i).part && pivot(m, i).r[1] > 0.5), trunk = nearestTo(m, [0, 0.6, 0.05], i => !pivot(m, i).part && pivot(m, i).r[1] === 0)
  assert.ok(rideOf(m, twig)?.stem, 'the twig rides a stem'); assert.equal(rideOf(m, trunk), null, 'the trunk rides nothing')
  // The trunk swells about its foot, so the place the twig leaves it moves by its position times the trunk's swelling.
  const off = (M, Q) => { const g = Math.hypot(...[0, 1, 2].map(c => Q[trunk * 3 + c])) / Math.hypot(...[0, 1, 2].map(c => M.position[trunk * 3 + c])) - 1; return Math.hypot(...[0, 1, 2].map(c => Q[twig * 3 + c] - M.position[twig * 3 + c] * (1 + g))) / M.height }
  let worst = 0, apart = 0
  for (const t of [0.4, 1.1, 2.3]) { worst = Math.max(worst, off(m, at(m, t, { breath: 1 }))); apart = Math.max(apart, off(loose, at(loose, t, { breath: 1 }))) }
  assert.ok(worst < 0.002, `the twig's foot stays on the trunk while it breathes: ${(worst * 100).toFixed(2)}%`)
  assert.ok(apart > 0.02, `without riding it would not: ${(apart * 100).toFixed(2)}%`)
  const young = off(m, at(m, 0, {}, { age: 0.6 })); assert.ok(young < 0.002, `a young trunk is shorter and the twig comes down with it: ${(young * 100).toFixed(2)}%`)
})

test('a stalk rooted in the ground does not beat while the head on it does, and the beat comes back', () => {
  const m = done(sample()), top = nearestTo(m, [0.6, 0.99, 0.012], i => pivot(m, i).part && pivot(m, i).r[1] === 0), crown = nearestTo(m, [0.6, 1.1, 0], i => pivot(m, i).part && pivot(m, i).r[1] > 0.9)
  assert.equal(pivot(m, top).still, 1, 'the stalk does not beat'); assert.equal(pivot(m, crown).still, 0, 'the head does'); assert.ok(rideOf(m, crown)?.quiet, 'and knows its stalk does not')
  const beat = { beat: 1, tempo: 0.5 }, Q = at(m, 0.2, beat)
  assert.ok(moved(m, Q, top) < 1e-4, `stalk top still: ${moved(m, Q, top)}`); assert.ok(moved(m, Q, crown) > 0.004, `head beats: ${moved(m, Q, crown)}`)
  assert.ok(gap(m, Q, crown, top) < moved(m, Q, crown) * 1.01, 'the head stays where the stalk is')
  const back = at(m, 0.2 + 2, beat); for (let i = 0; i < m.count; i++) for (let c = 0; c < 3; c++) assert.ok(Math.abs(back[i * 3 + c] - Q[i * 3 + c]) < 1e-5, 'one beat later it is where it was')
  // Winter closes both, and the head comes down with the stalk.
  const W = at(m, 0, {}, { season: 3 }); assert.ok(moved(m, W, top) > 0.1 && gap(m, W, crown, top) < moved(m, W, crown) * 1.01, 'in winter the head stays on its stalk')
})

test('head() on the brush decides outright', () => {
  const beats = done(sample({ head: true })), top = nearestTo(beats, [0.6, 0.99, 0.012], i => pivot(beats, i).part && pivot(beats, i).r[1] === 0)
  assert.equal(pivot(beats, top).still, 0); assert.ok(moved(beats, at(beats, 0.2, { beat: 1, tempo: 0.5 }), top) > 0.01, 'a stalk flagged as a head beats')
  const calm = done(sample({ head: false })), stalk = nearestTo(calm, [0.6, 0.99, 0.012], i => pivot(calm, i).part && pivot(calm, i).r[1] === 0)
  assert.equal(pivot(calm, stalk).still, 1, 'and one flagged not to beat does not')
})

test('the families the brief names no longer come apart', () => {
  const by = (family, seed, loose = false) => { const m = grow({ family, seed }, { detail: 0.3 }); if (loose) m.ride = null; return tears(m) }
  // Every resting contact counts, crossings too (a twig of a second bottle brushing the first), so compare with no riding.
  for (const seed of [300, 317]) { const a = by('bottlewood', seed), b = by('bottlewood', seed, true); for (const k of ['breathing', 'growing']) assert.ok(a.stems.by[k] < 0.1 && a.stems.by[k] < b.stems.by[k] * 0.6, `bottlewood ${seed} ${k}: ${(a.stems.by[k] * 100).toFixed(1)}% riding, ${(b.stems.by[k] * 100).toFixed(1)}% without`) }
  for (const [family, seed] of [['murmur', 317], ['snapjaw', 300]]) { const r = by(family, seed); assert.ok(r.by.beating < 0.02, `${family} beating ${(r.by.beating * 100).toFixed(1)}%`) }
  const kelp = by('kelp', 300); assert.ok(kelp.stems.by.breathing < 0.012 && kelp.stems.by.growing < 0.012, `kelp fronds on the stipe: ${JSON.stringify(kelp.stems.by)}`)
})

test('the shader reads what the core now writes', () => {
  const src = readFileSync(new URL('../src/three/material.js', import.meta.url), 'utf8'), plant = readFileSync(new URL('../src/three/plant.js', import.meta.url), 'utf8')
  for (const k of ['still', 'quiet', "attribute('hyper'", 'turn4Node']) assert.ok(src.includes(k), k)
  assert.ok(!/sits = [^\n]*mul\(part\)/.test(src), 'stems ride too'); assert.ok(plant.includes("'root', 'ride', 'rise', 'hyper'"), 'one interleaved buffer carries the fourth dimension')
})
