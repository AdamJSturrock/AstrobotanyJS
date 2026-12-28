import { editionOf } from '../src/families/editions.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evolve, FAMILIES, grow, resolve } from '../src/index.js'
import { GENES } from '../src/families/registry.js'
import { CALM, flinch, pivot, pose, recall, remember, rideOf, snapTime } from '../src/motion.js'

const TOUCH = Object.keys(GENES).filter(k => GENES[k][4] === 'touch'), STILL = { water: 0, strength: 0, dir: 0.4, speed: 1 }
// A plant with everything but the touch held still, so any movement is the flinch.
const plant = (family, genes = {}, detail = 0.2) => grow({ family, seed: 300, genes: { breath: 0, throb: 0, beat: 0, wave: 0, restless: 0, shy: 1, whole: 0, shrink: 1, coil: 0, shut: 0, duck: 1, sink: 0, bristle: 0, ripple: 0, memory: 0, sense: 0.5, snap: 0.7, recover: 1, ...genes } }, { detail })
const at = (m, t, touch) => pose(m, { time: t, env: STILL, follow: false, touch })
const moved = (P, Q, H, pick = () => true) => { let w = 0; for (let i = 0; i < P.length / 3; i++) if (pick(i)) w = Math.max(w, Math.hypot(P[i * 3] - Q[i * 3], P[i * 3 + 1] - Q[i * 3 + 1], P[i * 3 + 2] - Q[i * 3 + 2])); return w / H }
const hand = m => ({ at: [m.height * 0.05, m.height * 0.6, m.height * 0.12], began: 0 })

test('touch genes: one group, defaults that keep the old flinch, random species mostly mild', () => {
  for (const k of ['shy', 'whole', 'shrink', 'coil', 'shut', 'duck', 'sink', 'bristle', 'flash', 'snap', 'recover', 'ripple', 'sense', 'memory']) assert.ok(TOUCH.includes(k), k + ' is a touch gene')
  for (const k of TOUCH) if (k !== 'shy') assert.equal(CALM[k], GENES[k][2], `${k}: CALM and GENES agree`)
  const all = Array.from({ length: 300 }, (_, s) => resolve({ seed: s })), g = all.map(x => x.genes), share = k => g.filter(x => x[k] > 0).length / g.length
  // Mild unless the family pins the gene: a trap pins shut high on purpose (docs/CONTRACTS.md, Touch), and then stays inside its pin.
  for (const k of ['coil', 'shut', 'whole', 'ripple', 'memory']) {
    assert.ok(share(k) > 0.1 && share(k) < 0.5, `${k} in ${(share(k) * 100).toFixed(0)}%`)
    let free = 0; for (const x of all) { const pin = editionOf(FAMILIES.get(x.family)).genes[k], v = x.genes[k]; if (pin) assert.ok(v >= pin[0] && v <= pin[1], `${x.family}: ${k} ${v} inside its pin`); else { free++; assert.ok(v <= 0.8, `${x.family}: ${k} stays mild (${v})`) } }
    assert.ok(free > 250, `${k}: few families pin it, ${free} of 300 species left it to chance`)
  }
  const e = evolve(resolve({ family: 'netwood', seed: 3 }), 9, ['temper']), o = resolve({ family: 'netwood', seed: 3 }); for (const k of TOUCH) assert.equal(e.genes[k], o.genes[k], `${k} travels with the temperament`)
})

test('the flinch snaps, holds and recovers on time', () => {
  const who = { ...CALM, snap: 0.5, recover: 2 }, s = snapTime(0.5)
  assert.equal(flinch(-0.1, 5, who), 0); assert.ok(Math.abs(flinch(s / 2, 5, who) - 0.5) < 1e-9); assert.equal(flinch(3, 5, who), 1)
  assert.equal(flinch(5 + 2.01, 5, who), 0, 'back after recover seconds'); assert.equal(flinch(s, 0, who), 1, 'a tap still finishes its snap')
  assert.equal(flinch(1e4, Infinity, who), 1, 'a hand that never leaves holds it'); assert.ok(snapTime(1) < 0.1 && snapTime(0) > 2)
  const q = {}; remember(q, 0); remember(q, 1); assert.ok(recall(q, 1) > 1.9 && recall(q, 1) < 2); assert.ok(recall(q, 200) < 0.1, 'and it forgets')
})

test('a touch makes a plant flinch and it comes back; no touch changes nothing', () => {
  for (const family of ['anemone', 'skybell', 'netwood']) {
    const m = plant(family), H = m.height, touch = { ...hand(m), ended: 2 }, rest = t => at(m, t, null)
    assert.ok(moved(at(m, 1, touch), rest(1), H) > 0.02, `${family} flinches`)
    assert.ok(moved(at(m, 2 + 1 + 0.3, touch), rest(3.3), H) < 1e-4, `${family} is back`)
    assert.ok(moved(at(m, 1, { at: [H * 50, 0, 0], began: 0 }), rest(1), H) < 1e-5, `${family}: out of reach, nothing moves`)
  }
})

test('every way of flinching moves the plant', () => {
  const m0 = plant('anemone'), H = m0.height, rest = at(m0, 1, null), ways = { shrink: { duck: 0 }, coil: { shrink: 0, duck: 0, coil: 1 }, shut: { shrink: 0, duck: 0, shut: 1 }, bristle: { shrink: 0, duck: 0, bristle: 1 }, duck: { shrink: 0, whole: 1 }, sink: { shrink: 0, duck: 0, sink: 1 }, bold: { shy: -1, shrink: 0 } }
  for (const [name, g] of Object.entries(ways)) { const m = plant('anemone', g); assert.ok(moved(at(m, 1, { ...hand(m), feel: H }), rest, H) > 0.01, name) }
})

test('a ripple reaches far parts later', () => {
  for (const family of ['netwood', 'lungtree']) {
    // Touch a part where it is rooted, half way up.
    const m = plant(family, { ripple: 1, snap: 1 }), H = m.height, rest = t => at(m, t, null), roots = Array.from({ length: m.count }, (_, i) => pivot(m, i)).filter(p => p.part)
    const touch = { at: roots.reduce((b, p) => Math.abs(p.r[1] - H * 0.5) < Math.abs(b.r[1] - H * 0.5) ? p : b).r, began: 0 }
    const d = i => Math.hypot(...pivot(m, i).r.map((v, c) => v - touch.at[c])) / H, near = i => d(i) < 0.15, far = i => d(i) > 0.45
    assert.ok(moved(at(m, 0.3, touch), rest(0.3), H, near) > 0.005, `${family}: parts rooted near the hand already flinch`); assert.ok(moved(at(m, 0.3, touch), rest(0.3), H, far) < 1e-4, `${family}: far ones not yet`)
    assert.ok(moved(at(m, 3, touch), rest(3), H, far) > 0.005, `${family}: far ones later`)
  }
})

test('memory: touched again and again it flinches less', () => {
  const m = plant('anemone', { memory: 1 }), H = m.height, rest = at(m, 1, null), first = moved(at(m, 1, hand(m)), rest, H), fifth = moved(at(m, 1, { ...hand(m), touches: 5 }), rest, H)
  assert.ok(fifth < first * 0.4, `${fifth} after five touches, ${first} at first`)
})

test('footsteps startle only plants that sense far', () => {
  for (const [sense, moves] of [[0.5, false], [1, true]]) { const m = plant('anemone', { sense }), H = m.height, step = { at: [0, -1e4, 0], w: 0, steps: [[H * 0.1, H * 0.05, 0, 1]] }; assert.equal(moved(at(m, 1, step), at(m, 1, null), H) > 0.01, moves, `sense ${sense}`) }
})

// Pairs of a part and the body it sits on: a stem near where it is rooted, the part it rides, or the stalk under a head.
function bodyPairs(m) {
  const n = m.count, H = m.height, r = H * 0.008, P = m.position, grid = new Map(), piv = [], key = i => `${Math.floor(P[i * 3] / r)},${Math.floor(P[i * 3 + 1] / r)},${Math.floor(P[i * 3 + 2] / r)}`, pairs = []
  for (let i = 0; i < n; i++) { piv.push(pivot(m, i)); (grid.get(key(i)) ?? grid.set(key(i), []).get(key(i))).push(i) }
  for (let i = 0; i < n; i++) {
    const p = piv[i], ride = p.part && rideOf(m, i); if (!ride) continue
    const rb = p.r.map((v, c) => v - ride.side[c] - ride.tall[c]), chain = ride.tall.some(v => v), far = q => Math.hypot(...q.r.map((v, c) => v - rb[c]))
    const body = j => piv[j].part ? piv[j].r.some((v, c) => v !== p.r[c]) && far(piv[j]) < (chain && ride.stem ? H * 0.05 : H * 0.002) : ride.stem && !chain && far(piv[j]) < H * 0.05
    const [cx, cy, cz] = [0, 1, 2].map(c => Math.floor(P[i * 3 + c] / r)); let best = r, j = -1
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const s of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) { const d = Math.hypot(P[s * 3] - P[i * 3], P[s * 3 + 1] - P[i * 3 + 1], P[s * 3 + 2] - P[i * 3 + 2]); if (d < best && body(s)) { best = d; j = s } }
    if (j >= 0) pairs.push(i, j)
  }
  return pairs
}
const drift = (m, pairs, Q) => { let w = 0; const P = m.position; for (let k = 0; k < pairs.length; k += 2) { const i = pairs[k], j = pairs[k + 1]; w = Math.max(w, Math.hypot(...[0, 1, 2].map(c => Q[i * 3 + c] - P[i * 3 + c] - Q[j * 3 + c] + P[j * 3 + c]))) } return w / m.height }

test('parts stay on their bodies while flinching, no worse than the old shrink', () => {
  const ways = { curl: { shrink: 0, duck: 0, coil: 1 }, close: { shrink: 0, duck: 0, shut: 1 }, bristle: { shrink: 0, duck: 0, bristle: 1 }, sink: { shrink: 0, duck: 0, sink: 1 }, ripple: { shrink: 0, coil: 1, ripple: 1 }, whole: { shrink: 0, whole: 1, coil: 1, bristle: 1 } }
  for (const family of ['netwood', 'kelp', 'snapjaw', 'sporelamp', 'crownfire', 'anemone', 'quillbush']) {
    const base = plant(family), H = base.height, pairs = bodyPairs(base), touch = { ...hand(base), feel: H * 10 }, worst = m => Math.max(...[0.1, 0.3, 1.5].map(t => drift(base, pairs, at(m, t, touch))))
    const old = worst(base)
    for (const [name, g] of Object.entries(ways)) { const d = worst(plant(family, g)); assert.ok(d <= Math.max(name === 'whole' ? 0.025 : 0.02, old + 0.01), `${family} ${name}: ${(d * 100).toFixed(1)}% against ${(old * 100).toFixed(1)}%`) }
  }
  // A head on a long stalk follows the stalk as it draws in, startled by a footstep.
  const m = plant('snapjaw', { sense: 1 }), H = m.height, pairs = bodyPairs(m), d = drift(m, pairs, at(m, 0.4, { at: [0, -1e4, 0], w: 0, steps: [[H * 0.1, H * 0.05, 0, 1]] }))
  assert.ok(d < 0.04, `snapjaw heads ${(d * 100).toFixed(1)}%`)
})

test('the shader reads every touch gene', () => {
  const src = readFileSync(new URL('../src/three/material.js', import.meta.url), 'utf8')
  for (const k of TOUCH) assert.ok(src.includes(`C('${k}')`), k)
  const same = { curlblue: 'coil' } // how far its coils are still rolled up is also how far it curls when touched
  for (const f of FAMILIES.values()) for (const k of TOUCH) assert.ok(!f.genes[k] || same[f.id] === k || f.genes[k].length === 2, `${f.id} narrows ${k}, does not redefine it`)
})
