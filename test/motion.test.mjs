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
  // Riding holds the roots, where a branch grows out of its bottle or twig, and does at least 40% better than no riding
  // wherever they slip without it. Now that each bottle breathes about its own axis, some seeds hold without riding, and the
  // contacts left are crossings riding cannot hold (a twin's crown resting on its neighbour's wall): kept under 10%.
  const pc = v => (v * 100).toFixed(2) + '%'
  for (const seed of [300, 317]) {
    const a = by('bottlewood', seed), b = by('bottlewood', seed, true)
    for (const k of ['breathing', 'growing']) {
      const r = a.roots.by[k], o = b.roots.by[k], what = `bottlewood ${seed} ${k}: roots ${pc(r)} riding, ${pc(o)} without`
      assert.ok(a.stems.by[k] < 0.1, `${what}; every contact ${pc(a.stems.by[k])}`)
      assert.ok(r < 0.01 && r <= o + 1e-4 && (o < 0.01 || r < o * 0.6), what)
    }
  }
  for (const [family, seed] of [['murmur', 317], ['snapjaw', 300]]) { const r = by(family, seed); assert.ok(r.by.beating < 0.02, `${family} beating ${(r.by.beating * 100).toFixed(1)}%`) }
  const kelp = by('kelp', 300); assert.ok(kelp.stems.by.breathing < 0.012 && kelp.stems.by.growing < 0.012, `kelp fronds on the stipe: ${JSON.stringify(kelp.stems.by)}`)
})

test('the shader reads what the core now writes', () => {
  const src = readFileSync(new URL('../src/three/material.js', import.meta.url), 'utf8'), plant = readFileSync(new URL('../src/three/plant.js', import.meta.url), 'utf8')
  for (const k of ['still', 'quiet', "attribute('hyper'", 'turn4Node']) assert.ok(src.includes(k), k)
  assert.ok(!/sits = [^\n]*mul\(part\)/.test(src), 'stems ride too'); assert.ok(plant.includes("'root', 'ride', 'rise', 'hyper'"), 'one interleaved buffer carries the fourth dimension')
})

// ---- The fourth dimension
import '../src/families/hyper.js'
import { FAMILIES, REMADE, resolve } from '../src/index.js'
import { hyperOf, turn4 } from '../src/motion.js'
const HYPER = ['tesseroot', 'swellstar', 'cliffordine', 'linkwreath']
const turning = (family, seed, genes = {}) => grow({ family, seed, genes: { ...QUIET, hyper: 1, ...genes } }, { detail: 0.3 })

test('a four-dimensional head turns through the fourth dimension and comes back', () => {
  const m = turning('tesseroot', 300), turned = i => !!hyperOf(m, i), rest = at(m, 0), period = 20 * Math.PI / 0.55 // both turns whole: the first ten times, the roll three
  for (let i = 0; i < m.count; i++) assert.ok(moved(m, rest, i) < 1e-6, 'at rest it is where it was drawn')
  const Q = at(m, 3), far = Math.max(...Array.from({ length: m.count }, (_, i) => turned(i) ? moved(m, Q, i) : 0)), still = Math.max(...Array.from({ length: m.count }, (_, i) => turned(i) ? 0 : moved(m, Q, i)))
  assert.ok(far > 0.05, `the head turns: ${(far * 100).toFixed(1)}%`); assert.ok(still < 1e-6, 'nothing else does')
  const back = at(m, period); for (let i = 0; i < m.count; i++) assert.ok(moved(m, back, i) < 2e-4, `back where it began after a whole turn (${i}: ${moved(m, back, i)})`)
  const calm = grow({ family: 'tesseroot', seed: 300, genes: { ...QUIET, hyper: 0 } }, { detail: 0.3 }); assert.ok(Math.max(...Array.from({ length: calm.count }, (_, i) => moved(calm, at(calm, 3), i))) < 1e-6, 'hyper 0: it does not turn')
})

test('half a turn takes the inner cube of a tesseract outside', () => {
  const m = turning('tesseroot', 300), who = { ...CALM, ...m.genome.genes }, half = Math.PI / (who.hyper * 0.55), H = m.height
  // Corner beads of the far cube (w below zero) are drawn small and near the middle; half a turn later they are larger and further out.
  let near = 0, out = 0
  for (let i = 0; i < m.count; i++) { const h = hyperOf(m, i); if (!h || h.w > -0.3 * H * 0.05) continue; const r = pivot(m, i).r, p = [0, 1, 2].map(c => m.position[i * 3 + c]), a = Math.hypot(...p.map((v, c) => v + h.o[c] - r[c])), d = turn4(p, r, h, half, who, m.eye, m.body.s), b = Math.hypot(...p.map((v, c) => v + d[c] + h.o[c] - r[c])); near += a; out += b }
  assert.ok(near > 0 && out > near * 1.25, `the far cube comes out: ${(out / near).toFixed(2)}x as far from the middle`)
})

test('a swellstar ball shrinks to a point and swells back as it turns out of our space', () => {
  const m = turning('swellstar', 300), H = m.height, balls = new Map()
  // Each ball's vertices hang from one anchor; its size is their mean distance from their middle.
  for (let i = 0; i < m.count; i++) { const h = hyperOf(m, i); if (h?.mode !== 2) continue; const k = [0, 1, 2].map(c => Math.round((m.position[i * 3 + c] + h.o[c]) / H * 200)).join(); (balls.get(k) ?? balls.set(k, []).get(k)).push(i) }
  const size = (Q, list) => { const mid = [0, 1, 2].map(c => list.reduce((a, i) => a + Q[i * 3 + c], 0) / list.length); return list.reduce((a, i) => a + Math.hypot(...[0, 1, 2].map(c => Q[i * 3 + c] - mid[c])), 0) / list.length }
  const big = [...balls.values()].filter(l => l.length > 20), rest = big.map(l => size(m.position, l)); let least = Infinity, most = 0
  for (let t = 0.5; t < 12; t += 0.5) { const Q = at(m, t); big.forEach((l, b) => { const r = size(Q, l) / rest[b]; least = Math.min(least, r); most = Math.max(most, r) }) }
  assert.ok(big.length >= 5, `${big.length} balls`); assert.ok(least < 0.25, `a ball nearly vanishes: down to ${(least * 100).toFixed(0)}% of its size`); assert.ok(most > 0.98, 'and is whole again')
})

test('four-dimensional heads stay on their stalks while they turn, breathe, beat and sway', () => {
  for (const family of HYPER) for (const seed of [300, 317]) {
    const r = tears(grow({ family, seed }, { detail: 0.3 }))
    for (const k of ['turning', 'breathing', 'beating', 'swaying']) assert.ok(r.by[k] < 0.03, `${family} ${seed} ${k}: ${(r.by[k] * 100).toFixed(1)}%`)
  }
})

test('only the four-dimensional families carry the hyper gene', () => {
  assert.equal(CALM.hyper, 0)
  for (const f of FAMILIES.values()) if (f.id !== 'elsample' && !f.was) assert.equal(!!f.genes.hyper, HYPER.includes(f.id), f.id) // a drawing that became a family may fold (carry() in src/parts/remake-h-kit.js); elsample shows every element, one of them folded in four dimensions
  for (let s = 0; s < 40; s++) { const g = resolve({ seed: s }); if (!HYPER.includes(g.family) && !(g.edition === 2 && REMADE.get(g.family)?.genes?.hyper)) assert.equal(g.genes.hyper, undefined, g.family) } // second editions that fold are carried by it too (twice() in src/parts/remake-h-kit.js)
  for (const family of HYPER) { const g = resolve({ family, seed: 5 }).genes.hyper; assert.ok(g >= 0.25 && g <= 0.9, `${family} turns at ${g}`) }
})

// ---- What the graphics card cannot do: a power, root or division that meets zero gives no number there, and a plant that
// moves by it vanishes. The offline pose runs the same guards.
test('a touch with no reach, no recovery or a body of no size leaves every point a number', () => {
  const m = grow({ family: 'netwood', seed: 300 }, { detail: 0.2 }), num = Q => Q.every(Number.isFinite)
  const touch = { at: [0, m.height * 0.5, 0], began: 0, feel: 0, steps: [[0, 0, 0.1, 1]] }
  assert.ok(num(pose({ ...m, genome: { ...m.genome, genes: { ...m.genome.genes, shy: 1, sense: 0.8 } } }, { time: 0.5, touch })), 'no reach')
  assert.ok(num(pose({ ...m, genome: { ...m.genome, genes: { ...m.genome.genes, shy: 1, recover: 0 } } }, { time: 2, touch: { ...touch, feel: undefined, ended: 1 } })), 'no recovery')
  assert.ok(num(pose({ ...m, body: { ...m.body, r: 0 }, genome: { ...m.genome, genes: { ...m.genome.genes, roll: 0.5, roam: 0.5 } } }, { time: 1.3 })), 'a rootless body of no size')
})

test('the shader keeps its powers, roots and divisions off zero', () => {
  const src = readFileSync(new URL('../src/three/material.js', import.meta.url), 'utf8')
  for (const bare of ['pow(rim', 'pow(d.z,', 'det.abs().mul(n)', 'div(modelScale.x)', 'ss(0, recover,']) assert.ok(!src.includes(bare), `unguarded: ${bare}`)
  for (const kept of ['.max(0).sqrt()', 'add(0.5).max(1e-4), 4)', 'E = eye.max(1e-4)', 'r = r0.max(1e-6)', 'det.abs().add(1e-12)', 'world.sun.length().max(1e-6)']) assert.ok(src.includes(kept), `guard: ${kept}`)
})
