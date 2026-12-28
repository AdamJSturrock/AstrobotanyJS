// Drawings that became families of their own (apart() in src/families/editions.js): whole, light, quick, alive, different from seed to seed, and the plants they were first drawn on as they always were.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { FAMILIES, grow, pose, readSeed, resolve, sawPlant, seedOf, youngOf } from '../src/index.js'
import { bodyFor, growYoung, planOf } from '../src/seeds/young.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { rootless } from '../src/motion.js'
import { STATES, tears } from '../tools/tears.mjs'

/** The first editions at seed 7, detail 0.2, as they were before this file (main at b7e76883), printed on Node 22: other versions round a sine now and then. */
const WAS = { plumepalm: '2be1f2496183', paddlefire: 'fa39515b3d7d', fanwood: 'ca376289e0a1', wheelwood: '2bdcba382e34', wingseed: 'cc5e77bb8d27', inkpalm: '873ddc1e3067', razorpalm: 'dba97153ab71', ribcolumn: '1865607ee59e', crystalturf: '4439a857fff4', coilfern: 'e76778e7aaa4', foldfern: 'eaa58858ecc1', bladefan: '6c9ca84e10c9', sawgrass: '65d58dc65298', glassgrass: '78fd54efcfbe', spiretower: '50f232e40f1a', sporeglobe: 'a687e38f8c2e', starbloom: 'b7c42cdf763b', veilpoppy: '7f1961129d4e', spiralrose: '54f156e68b15', leafhand: 'ea64fca72f43', gillcap: '8a1ae5dd3607', skyvine: '7ba7b3a08d10', beetleleaf: '09ae27107563', ringwalk: '01a6b775076c' }
/** The new ones, as they grew when they stood in the place of the old. */
const IS = { aircomb: 'f834191818a5', firerower: '27350b648192', ruffpipe: 'c0da52e3f3d8', padwheel: '9f0310f790de', wingthread: 'e08a0f74f26a', skyhull: '3d388bdcafe2', shutterpit: 'c15959099193', foldtower: '8dc5f8fb8b3d', bondlattice: 'cdb4ccb792f9', clockcoil: '9e484c4da47e', creasesheet: 'f303dbf33808', tongblade: '31646fe02d06', toothbelt: '76ce81e4f3fd', stormpipe: '8f2deb0ac98b', reedwaist: '462f960652af', threadhead: 'e46ab8daec5c', roomstar: 'ab38858a7372', silkdrift: '0d2acd2de494', screwsheet: '66635f578c12', worldcradle: '95e2e114bd27', gillslice: '9e11ecf99804', finknot: '26a2bd0962ad', lacquercase: '11a4e95e0e7b', cordring: 'fff27f36c893' }
const IDS = 'aircomb firerower ruffpipe padwheel wingthread skyhull shutterpit foldtower bondlattice clockcoil creasesheet tongblade toothbelt stormpipe reedwaist threadhead roomstar silkdrift screwsheet worldcradle gillslice finknot lacquercase cordring'.split(' ')
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }
/** The furthest any corner moves between two looks while a seed becomes the plant, as a share of its size then. */
function jump(family, seed0) {
  const seed = seedOf({ family, seed: seed0 }, { rarity: 1 }), d = grow({ ...seed.plant }, { detail: 0.12 }), y = youngOf(d), out = bodyFor(d); let was = null, room = 0, worst = 0
  for (let i = 21; i <= 120; i++) { const plan = planOf(i / 60, seed.size, y.full), { scale, at } = growYoung(d, y, plan, out), now = Float32Array.from(out.position, (v, j) => v * scale + at[j % 3]), size = plan.reach + seed.size * 0.5; if (was) for (let j = 0; j < now.length; j += 3) worst = Math.max(worst, Math.hypot(now[j] / size - was[j] / room, now[j + 1] / size - was[j + 1] / room, now[j + 2] / size - was[j + 2] / room)); was = now; room = size }
  return worst
}

test('the plant it was first drawn on grows under its old name again, byte for byte, and a genome saved in between grows this one', () => {
  for (const id of IDS) { const f = FAMILIES.get(id), old = f.was; assert.ok(FAMILIES.has(old) && f.late && f.name !== FAMILIES.get(old).name, id); const d = grow({ family: old, seed: 7 }, { detail: 0.2 }), now = grow({ family: id, seed: 7 }, { detail: 0.2 }); assert.equal(d.genome.edition, undefined); assert.equal(print(grow({ family: old, seed: 7, edition: 1 }, { detail: 0.2 })), print(d), old)
    if (f.heir) { const saved = resolve({ family: old, seed: 7, edition: 2 }); assert.equal(saved.family, id); assert.equal(print(grow({ ...saved, family: old, edition: 2 }, { detail: 0.2 })), print(now), `${old}, second edition`) } if (process.version.startsWith('v22.')) { assert.equal(print(d), WAS[old], old); assert.equal(print(now), IS[id], id) } }
})

test('sound at every size, under 200,000 triangles close by and 45,000 from afar', () => {
  for (const id of IDS) for (const [seed, detail, most] of [[7, 1, 200e3], [8, 1, 200e3], [9, 1, 200e3], [8, 0.6, 200e3], [9, 0.35, 120e3], [10, 0.2, 45e3], [11, 0.05, 45e3]]) {
    const d = grow({ family: id, seed }, { detail }); assert.ok(d.triangles > 900 && d.triangles < most, `${id} ${seed}: ${d.triangles} triangles at ${detail}`)
    for (const k of ['position', 'normal', 'ink', 'glow']) if (!d[k].every(Number.isFinite)) assert.fail(`${id} ${seed}: a ${k} is not a number`); for (const i of d.index) if (i >= d.count) assert.fail(`${id}: an index points nowhere`)
  }
})

test('nothing floats, nor does anything hang in the air once sawn', () => {
  for (const id of IDS) for (const seed of [5, 6, 7]) { const d = grow({ family: id, seed }, { detail: 0.2 }), was = joins(d); assert.equal(was.floating, 0, `${id} ${seed}: ${was.floating} pieces float`); const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue; const now = joins({ ...e, height: d.height }); if (d.genome.genes.hover > 0) { assert.ok(now.floating <= 1, `${id} ${seed}: it hovers, so one part may stay up, not ${now.floating}`); continue } assert.ok(now.floatShare <= 0.01, `${id} ${seed}: ${(now.floatShare * 100).toFixed(1)}% of it hangs after the cut`) }
})

test('they move', () => {
  const far = (d, t0, t1) => { const a = pose(d, { time: t0 }), b = pose(d, { time: t1 }); let q = 0; for (let i = 0; i < a.length; i++) q = Math.max(q, Math.abs(a[i] - b[i])); return q / d.height }
  for (const id of IDS) assert.ok(far(grow({ family: id, seed: 8 }, { detail: 0.2 }), 0.4, 2.1) > 0.003, `${id} stands still`)
})

test('no face looks inwards, no part jumps while it sprouts, and what spins or floats holds together', () => {
  for (const id of IDS) { assert.deepEqual(inspect(grow({ family: id, seed: 41 }, { detail: 0.4 })), [], id); for (const seed of [3, 41, 300]) { const q = jump(id, seed); assert.ok(q < 0.15, `${id} ${seed} jumps ${q.toFixed(3)} of its size between two looks`) } }
  const sway = STATES.filter(s => s.name === 'swaying'); for (const id of IDS) { const d = grow({ family: id, seed: 5 }, { detail: 0.3 }); if (!rootless(d.genome.genes)) continue; const t = tears(d, sway); assert.ok(t.worst < 0.12, `${id} comes apart by ${t.worst.toFixed(3)} as it goes`) }
})

test('those that fold go and come home, and nothing they are made of parts on the way', () => {
  const FOLD = IDS.filter(id => FAMILIES.get(id).genes.hyper); assert.ok(FOLD.length >= 14, `${FOLD.length} fold`); const turning = STATES.filter(s => s.name === 'turning')
  for (const id of FOLD) for (const seed of [20, 21, 22]) {
    const d = grow({ family: id, seed }, { detail: 0.2 }), g = { ...d, genome: { ...d.genome, genes: { ...d.genome.genes, restless: 0, wave: 0, hover: 0, roam: 0, spin: 0 } } }, half = Math.PI / 2 / (0.55 * g.genome.genes.hyper), far = t => { const Q = pose(g, { time: t }); let q = 0; for (let i = 0; i < Q.length; i++) q = Math.max(q, Math.abs(Q[i] - d.position[i])); return q / d.height }
    assert.ok(d.genome.genes.throb === 0 && d.genome.genes.breath === 0, `${id} breathes about pivots that are not its own`); const out = far(half); assert.ok(out > 0.025 && out < 0.55, `${id} ${seed} folds by ${out.toFixed(3)}`); assert.ok(far(half * 2) < 0.02, /* what bends still leans in the air */ `${id} ${seed} does not come home`)
    const t = tears(d, turning); assert.ok(t.worst < 0.06, `${id} ${seed} parts by ${t.worst.toFixed(3)} as it folds`)
  }
})

test('neighbouring seeds differ in outline', () => {
  for (const id of IDS) { const [a, b] = [20, 21].map(seed => { const d = grow({ family: id, seed }, { detail: 0.2 }), n = 24, box = new Uint8Array(n * n), w = Math.max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2]); for (let t = 0; t < d.index.length; t += 3) for (const [u, v] of [[0, 0], [0.5, 0], [0, 0.5], [0.33, 0.33]]) { const p = k => d.position[d.index[t] * 3 + k] * (1 - u - v) + d.position[d.index[t + 1] * 3 + k] * u + d.position[d.index[t + 2] * 3 + k] * v, x = Math.floor(((-p(0) * 0.877 + p(2) * 0.48) / w + 0.5) * n), y = Math.floor(p(1) / w * n); if (x >= 0 && y >= 0 && x < n && y < n) box[y * n + x] = 1 } return box }); let same = 0, all = 0; for (let i = 0; i < a.length; i++) { same += a[i] & b[i]; all += a[i] | b[i] } assert.ok(same / all < 0.86, `${id}: ${(same / all).toFixed(2)} of the outline is the same`) }
})

test('a genome of it is plain and grows the same twice', () => { for (const id of IDS.filter((_, i) => i % 4 === 0)) { const g = resolve({ family: id, seed: 12 }); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.equal(print(grow(g, { detail: 0.2 })), print(grow(g, { detail: 0.2 }))) } })

test('a seed code sent while the new drawing stood in place of the old one opens as that drawing', () => {
  const g = readSeed('teadaisy.5.eyJlZGl0aW9uIjoyLCJoZWlnaHQiOjEuMDYsInNraW4iOiJtb3R0bGVkIiwicGFsZXR0ZSI6IlZvaWQgYmxvb20iLCJodWUiOi0xNi41ODEzMjk3NTIyOTA2MiwiZ2VuZXMiOiI2aDRoLHB5a2Usd2MwLG4wcG4sN3Q4ZCx6Nzc1LH5mbGFzaH4tdjYsMzJiaSxkazE4ZCxneWN2LGpuZWUsY2tpMix0MzAsaWM0eix1c2E4LHQwODEseWUxaWsseTZnNSwyZWI4LDZzZXEwLGM1dWgsYnQxMHosNWJlYSxncDgzZSJ9.m3wt'); assert.equal(g.family, 'standingchain'); assert.equal(g.height, 1.06); assert.ok(g.genes.studs > 0 && g.genes.hyper > 0); assert.equal(grow(g, { detail: 0.1 }).folds, true)
})
