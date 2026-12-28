// Drawings that became families of their own (apart() in src/families/editions.js): whole, light, quick, alive, different from seed to seed, and the plants they were first drawn on as they always were.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { FAMILIES, grow, pose, resolve, sawPlant, seedOf, youngOf } from '../src/index.js'
import { bodyFor, growYoung, planOf } from '../src/seeds/young.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { rootless } from '../src/motion.js'
import { cardPlant, harvestOf, organIndex, whyNotCards } from '../src/index.js'
import { createAffliction, networkOf, susceptible } from '../src/afflict/index.js'
import { STATES, tears } from '../tools/tears.mjs'

/** The first editions at seed 7, detail 0.2, as they were before this file (main at 0f821029), printed on Node 22: other versions round a sine now and then. */
const WAS = { fleeceboll: 'c2179c217651', cherrybush: '800ff34d07db', jewelrind: '45b466993e15', glimmercane: 'd9e315f4903b', runnerberry: '379247020ff4', rufflehead: '7655b9c7430f', tuberlode: 'a42876bc689d', bulbdrift: '34ee6c1f80e1', vaultpad: '78b82d6ef233', bmsargassum: 'da35991ee64f', bmironjaw: 'c52d763064c0', bmscaletree: '91d9da5183af', shellfan: 'c71304a2e6fd', teadaisy: '958ead62dc00', arilwood: 'ae95c4593aad', lanternreed: '49c83cd9176b', columnbloom: '38358ac6e95c', inkpalm: '873ddc1e3067', caudextree: 'eac2d35dc923', wooltuft: '95416b7bc96d', waxbloom: '0991d785a7d8', sunwheel: 'c3bfa8133b8a', runnerweed: '1dc901a2942f', lilytower: '500b3b19b194' }
/** The new ones, as they grew when they stood in the place of the old. */
const IS = { netdough: '363f2bf1c36f', beadvessel: '61e08bd6063a', seedroom: '8b18208505d1', auroraveil: '24b529c633b3', jellyhill: '04bcdee7a9b7', endlessruffle: '6a3e2205c3bb', budknob: '8acf32ee1194', bladderwreath: 'e86ad32b7fd7', hornpond: '84d64bee335d', ambernerve: '25ded8af3dd9', seamsplit: 'f31c8305272a', slipskin: '945c631bc4ac', breakerwave: '2ae947dd6efc', ringhuddle: '61f1e53c68c6', lightnest: '53ecd9e1f58c', bladderstalk: '715ff0379227', marrowlace: '2ad85b3d2c07', windkeel: 'd24418e8cd34', rainkeeper: 'c415e1cfbe57', flosshorn: '4474dd87146f', waxsplash: 'dd8cabb2e814', sunloop: '5c723c2cadfa', standingriver: '7d5e9eb9d2fe', gillstair: '4175d9b01e9e' }
const IDS = 'netdough beadvessel seedroom auroraveil jellyhill endlessruffle budknob bladderwreath hornpond ambernerve seamsplit slipskin breakerwave ringhuddle lightnest bladderstalk marrowlace windkeel rainkeeper flosshorn waxsplash sunloop standingriver gillstair'.split(' ')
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
  const FOLD = IDS.filter(id => FAMILIES.get(id).genes.hyper); assert.ok(FOLD.length === IDS.length, `${FOLD.length} fold`); const turning = STATES.filter(s => s.name === 'turning')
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

test('cards may stand for it, fire reaches all of it, and dead or fallen it is still one plant', () => {
  for (const id of IDS) {
    const d = grow({ family: id, seed: 5 }, { detail: 0.3 }); const why = whyNotCards(d); if (why) assert.match(why, /glass/, id); else { const c = cardPlant(d, { triangles: 600, atlas: 128 }), big = Math.max(d.height, d.max[0] - d.min[0], d.max[2] - d.min[2])
    assert.ok(c.position.every(Number.isFinite) && c.triangles <= 700 && c.triangles > 120, `${id}: a card plant of ${c.triangles}`); for (let a = 0; a < 3; a++) assert.ok(Math.abs(c.min[a] - d.min[a]) < big * 0.3 && Math.abs(c.max[a] - d.max[a]) < big * 0.3, `${id}: its cards fill another box`) }
    const n = networkOf(d), seen = new Uint8Array(n.count), todo = [0]; seen[0] = 1; while (todo.length) { const k = todo.pop(); for (let e = n.first[k]; e < n.first[k + 1]; e++) if (!seen[n.to[e]]) { seen[n.to[e]] = 1; todo.push(n.to[e]) } } const share = seen.reduce((a, b) => a + b) / n.count; assert.ok(share > 0.97, `${id}: only ${share.toFixed(2)} of it hangs together for a fire`)
    const a = createAffliction(d, { kind: 'burn' }); /* lit where it stands, not in the hollow under it */ let near = 0, best = 9e9; for (let i = 0; i < d.count; i++) { const e = Math.hypot(d.position[i * 3], d.position[i * 3 + 1] - d.height * (d.genome.genes.hover ? 0.55 : 0.08), d.position[i * 3 + 2]); if (e < best) { best = e; near = i } } a.start([...d.position.slice(near * 3, near * 3 + 3)]); for (let i = 0; i < 900; i++) a.step(1 / 10, {}); if (susceptible(d.genome).burn.how === 'burns') /* not what stands in water, nor metal */ assert.ok(a.share.burnt > 0.2, `${id}: ${a.share.burnt.toFixed(2)} of it burns`)
    for (const genes of [{ stage: 0.7 }, { stage: 0.88 }, { stage: 1 }, { fallen: 1 }]) { const x = grow({ family: id, seed: 6, genes }, { detail: 0.25 }), j = joins(x); assert.ok(x.position.every(Number.isFinite)); assert.ok(j.floatShare < 0.02, `${id} ${JSON.stringify(genes)}: ${j.floating} pieces float, ${j.floatShare.toFixed(3)} of it`) }
  }
})

test('the flesh ones give a player something to pick', () => {
  for (const id of IDS) for (const seed of [5, 6, 7]) { const d = grow({ family: id, seed }, { detail: 0.15 }), h = harvestOf(d); assert.ok(h.length >= 1, `${id} ${seed} has nothing on it`); for (const o of h) assert.ok(organIndex(d, h, o.id).length > 0, `${id} ${seed}: ${o.name} has no shape`) }
})
