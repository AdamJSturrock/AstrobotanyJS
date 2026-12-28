// Second editions of twenty-three abstract plants (src/families/remake-g.js): the old ones untouched, the new ones sound, in budget, right side out, in one
// piece when sawn, whole while they turn through the fourth dimension, able to sprout, and different from seed to seed. Holds with either EDITION.now.
// Four seeds each take a while: by default every check is made on a quarter of the plants per seed; REMAKE_ALL=1 makes them all.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { EDITION, FAMILIES, grow, pose, REMADE, resolve, sawPlant, seedOf, youngOf, heirs } from '../src/index.js'
import { bodyFor, growYoung, planOf } from '../src/seeds/young.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { tears } from '../tools/tears.mjs'

const IDS = 'sflotusvine polybloom linkwreath phymagnetarch surcitadel flutegourd orbstack tonguebed phydipolebush kinxbuttress sporesphere phygyroid spanbridge cosprismslice kinxfloatstrut triskelpod spongecube phyfresnel surcondenser cosbasaltchimney kinxcabletree kinxastrolabe cytospire'.split(' '), SEEDS = [3, 41, 300, 5], ALL = !!process.env.REMAKE_ALL
/** The first editions at seed 7, detail 0.2, as they were before this file, printed on Node 22: other versions round a sine now and then. */
const WAS = { sflotusvine: '300fd1ed88f9', polybloom: '8d17cd72a3c4', linkwreath: '6a6e7fe013f6', phymagnetarch: '46f5dcd65c7d', surcitadel: '0c59be320c32', flutegourd: '3184162d5ec6', orbstack: '068eefbce7a4', tonguebed: 'afcc76b27656', phydipolebush: '684c5cbfa1c8', kinxbuttress: 'b34174df31f8', sporesphere: 'c6f32fea64f4', phygyroid: 'c3a6798afe73', spanbridge: 'be396fdd32b0', cosprismslice: '24fa307cbec1', kinxfloatstrut: '4d6f0095b14f', triskelpod: '4844e9365e91', spongecube: 'dd782046161a', phyfresnel: 'e18b2b2de68c', surcondenser: 'e97b6981eebe', cosbasaltchimney: '3dca726153b4', kinxcabletree: '2db06f2c65aa', kinxastrolabe: 'c7215ac5bced', cytospire: 'f1b7b998baed' }
/** Known gap: a tongue that arches over and hangs is cut twice, and here its tip, which nothing holds any more, stays in the air. */
const CUT_TWICE = ['tonguebed 5']
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }
const each = fn => SEEDS.forEach((seed, s) => IDS.forEach((family, i) => { if (ALL || i % 4 === s) fn(family, seed) }))
/** Closed pieces whose faces look inwards (a piece is closed when what its faces look at adds up to nothing). inspect() asks whether faces and normals agree; here they may agree and both be wrong. */
function insideOut(m) {
  const P = m.position, up = new Int32Array(m.count).map((_, i) => i), find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }, all = new Map()
  for (let t = 0; t < m.solidCount; t += 3) for (const k of [1, 2]) { const a = find(m.index[t]), b = find(m.index[t + k]); if (a !== b) up[a] = b }
  for (let t = 0; t < m.solidCount; t += 3) { const c = find(m.index[t]); let q = all.get(c); if (!q) all.set(c, q = { mid: [0, 0, 0], n: 0, v: 0, size: 0, look: [0, 0, 0], area: 0 }); for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) q.mid[e] += P[m.index[t + k] * 3 + e] / 3; q.n++ }
  for (let t = 0; t < m.solidCount; t += 3) { const q = all.get(find(m.index[t])), [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(e => P[m.index[t + k] * 3 + e] - q.mid[e] / q.n)), v = a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]); q.v += v; q.size += Math.abs(v); const x = b.map((c, e) => c - a[e]), y = d.map((c, e) => c - a[e]), l = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; l.forEach((c, e) => { q.look[e] += c }); q.area += Math.hypot(...l) }
  return [...all.values()].filter(q => q.n > 8 && Math.hypot(...q.look) < 0.04 * q.area && q.v < -0.3 * q.size).length
}

test('all twenty-three have a second edition; the first is byte for byte what it was; either may be the default', () => {
  const was = EDITION.now; for (const id of IDS) { assert.ok(FAMILIES.has(id), id); assert.equal(typeof drawn(id)?.build, 'function', id); if (process.version.startsWith('v22.')) assert.equal(print(grow({ family: id, seed: 7, edition: 1 }, { detail: 0.2 })), WAS[id], id) }
  try { for (const now of [1, 2]) { EDITION.now = now; assert.equal(resolve({ family: 'phyfresnel', seed: 3 }).edition ?? 1, now) } } finally { EDITION.now = was }
  for (const id of ['linkwreath', 'phygyroid']) { const g = resolve({ family: id, seed: 12, edition: 2 }); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.equal(print(grow(g, { detail: 0.15 })), print(grow(g, { detail: 0.15 }))) }
})
test('sound and right side out, above the ground', () => { const bad = []; each((family, seed) => { const m = grow({ family, seed, edition: 2 }, { detail: 0.4 }), n = insideOut(m); bad.push(...inspect(m).map(x => `${family} ${seed}: ${x}`)); if (n) bad.push(`${family} ${seed}: ${n} pieces inside out`) }); assert.deepEqual(bad, []) })
test('light enough from afar, in one piece, and in one piece when sawn; and they move', () => {
  const bad = []; each((family, seed) => {
    const d = grow({ family, seed, edition: 2 }, { detail: 0.2 }), was = joins(d); if (d.triangles > 45000) bad.push(`${family} ${seed}: ${d.triangles} triangles`); if (was.floatShare > 0.003) bad.push(`${family} ${seed}: ${was.floating} pieces float`)
    const P = pose(d, { time: 0.4 }), Q = pose(d, { time: 2.1 }); let far = 0; for (let j = 0; j < P.length; j++) far = Math.max(far, Math.abs(P[j] - Q[j])); if (!(far > d.height * 0.002)) bad.push(`${family} ${seed} stands still`)
    if (d.genome.genes.hover > 0) return; const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) return; const now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01 && !CUT_TWICE.includes(`${family} ${seed}`)) bad.push(`${family} ${seed}: ${(now.floatShare * 100).toFixed(1)}% hangs in the air once sawn`)
  }); assert.deepEqual(bad, [])
})
test('at full detail none is over 200,000 triangles', () => { const bad = []; IDS.forEach((family, i) => { for (const seed of ALL ? [1, 2, 3, 4, 5, 6] : [1 + i % 4]) { const n = grow({ family, seed, edition: 2 }).triangles; if (n > 200000) bad.push(`${family} ${seed}: ${n}`) } }); assert.deepEqual(bad, []) })
test('what turns through the fourth dimension stays on what it hangs from', () => { for (const family of ['linkwreath', 'cosprismslice', 'kinxastrolabe']) for (const seed of [...SEEDS, 317, 1, 2]) { const by = tears(grow({ family, seed, edition: 2 }, { detail: 0.3 })).by; for (const k of ['turning', 'breathing', 'beating', 'swaying']) assert.ok(by[k] < 0.03, `${family} ${seed} ${k}: ${(by[k] * 100).toFixed(1)}%`) } })
test('they sprout: no point jumps between neighbouring frames', () => {
  const bad = []; each((family, seed) => {
    const sd = seedOf({ family, seed, edition: 2 }, { rarity: 1 }), d = grow({ ...sd.plant, edition: 2 }, { detail: 0.12 }), y = youngOf(d), out = bodyFor(d); let was = null, room = 0, worst = 0
    for (let i = 21; i <= 120; i++) { const t = i / 60, plan = planOf(t, sd.size, y.full), { scale, at } = growYoung(d, y, plan, out), now = Float32Array.from(out.position, (v, j) => v * scale + at[j % 3]), size = plan.reach + sd.size * 0.5; if (was) for (let j = 0; j < now.length; j += 3) worst = Math.max(worst, Math.hypot(now[j] / size - was[j] / room, now[j + 1] / size - was[j + 1] / room, now[j + 2] / size - was[j + 2] / room)); was = now; room = size }
    if (!(worst < 0.15)) bad.push(`${family} ${seed} moves ${worst.toFixed(3)}`)
  }); assert.deepEqual(bad, [])
})
test('seeds differ in outline, not only in colour', () => { for (const id of IDS) { const seen = new Set(); for (let seed = 1; seed <= 6; seed++) { const d = grow({ family: id, seed, edition: 2 }, { detail: 0.12 }), h = d.height, w = (d.max[0] - d.min[0]) / h, z = (d.max[2] - d.min[2]) / h; seen.add(`${Math.round(w * 12)} ${Math.round(z * 12)} ${Math.round(d.index.length / 3000)}`) } assert.ok(seen.size >= 4, `${id}: ${seen.size} shapes in six seeds`) } })
