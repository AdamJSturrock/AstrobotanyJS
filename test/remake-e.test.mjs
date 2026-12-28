// The second drawings of the thirteen abstract plants: sound, light enough, whole, also when sawn, told apart by outline, and the first
// drawings untouched. REMAKE_ALL=1 looks at every way each of them grows (some minutes) instead of one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, familyOf, grow, pose, REMADE, resolve, sawPlant, heirs } from '../src/index.js'
import { rootless } from '../src/motion.js'
import { joins } from '../tools/joins.mjs'

/** Each plant and how many ways it grows. */
const WAYS = { shelltotem: 7, kinxmiurafan: 7, sfmandalalichen: 7, zeppelincanopy: 6, cospenrose: 6, phyferrocrown: 6, phytuningfork: 6, gourdstar: 7, physoapcluster: 6, coscryogeyser: 6, helixshell: 7, surfrenchhorn: 6, starurchin: 7 }, IDS = Object.keys(WAYS), all = !!process.env.REMAKE_ALL
/** What `edition: 2` of an id grows: its second edition, or the family that drawing has become (apart() in src/families/editions.js). */
const drawn = id => REMADE.get(id) ?? FAMILIES.get(heirs().get(id))
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), up = n => Array.from({ length: n }, (_, i) => i + 1)

test('all thirteen have a second edition, and none of them lost its first', () => {
  assert.equal(IDS.length, 13)
  for (const id of IDS) {
    const f = FAMILIES.get(id), over = drawn(id); assert.ok(f, `${id} is gone`); assert.equal(typeof over?.build, 'function', id); assert.notEqual(over.build, f.build, id)
    const old = resolve({ family: id, seed: 3, edition: 1 }), made = resolve({ family: id, seed: 3, edition: 2 }); const own = REMADE.get(id); assert.equal(old.edition, own ? 1 : undefined, id); assert.equal(resolve({ family: id, seed: 3 }).edition, own && !own.asked ? 2 : undefined, id); assert.equal(made.edition, own ? 2 : undefined); assert.equal(made.family, over.id ?? id); assert.deepEqual([old.palette, old.hue], [made.palette, made.hue], `${id} keeps its colours`); assert.equal(familyOf(made).build, over.build)
    for (const [k, v] of Object.entries(over)) assert.notEqual(v, undefined, `${id}.${k}`)
  }
})

test('sound numbers, under 180,000 triangles close by and 45,000 from afar, and they move', () => {
  for (const [n, id] of IDS.entries()) for (const [seeds, detail, most] of [[all ? up(WAYS[id]) : [1 + n % WAYS[id]], 1, 180e3], [up(WAYS[id]), 0.2, 45e3]]) for (const seed of seeds) {
    const d = grow({ family: id, seed, edition: 2 }, { detail }); assert.ok(d.triangles > 1000 && d.triangles < most, `${id} seed ${seed} has ${d.triangles} triangles at ${detail}`)
    for (const k of ['position', 'normal', 'ink', 'glow']) for (const v of d[k]) if (!Number.isFinite(v)) assert.fail(`${id} seed ${seed}: a ${k} is not a number`)
    // Every corner is used by a triangle: the saw trips on one that is not.
    const used = new Uint8Array(d.count); for (const i of d.index) { if (i >= d.count) assert.fail(`${id}: an index points nowhere`); used[i] = 1 }
    if (id === 'helixshell') assert.ok(used.every(Boolean), `${id} seed ${seed} has loose corners`)
    if (detail < 1) { const a = pose(d, { time: 0.4 }), b = pose(d, { time: 2.6 }); let far = 0; for (let i = 0; i < a.length; i++) far = Math.max(far, Math.abs(a[i] - b[i])); assert.ok(far > d.height * 0.004, `${id} seed ${seed} stands still`) }
  }
})

test('the same genome grows the same plant, and edition 2 is the plant without an edition', () => {
  for (const id of IDS.filter((_, i) => all || i % 4 === 1)) {
    const a = grow({ family: id, seed: 5, edition: 2 }, { detail: 0.2 }), b = grow({ family: id, seed: 5, edition: 2 }, { detail: 0.2 }); assert.ok(same(a.position, b.position) && same(a.ink, b.ink), id)
    const c = grow({ family: drawn(id).id ?? id, seed: 5 }, { detail: 0.2 }), d = grow({ family: id, seed: 5, edition: 1 }, { detail: 0.2 }); assert.ok(same(a.position, c.position) && same(a.index, c.index), id); assert.ok(!same(c.position, d.position), id)
  }
})

test('nothing floats, and sawn at 0.4 nothing is left hanging', () => {
  for (const [n, id] of IDS.entries()) for (const seed of all ? up(WAYS[id]) : n % 3 === 1 ? [5] : []) {
    const d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }), was = joins(d); assert.equal(was.floating, 0, `${id} seed ${seed}: ${was.floating} pieces float`)
    if (rootless(d.genome.genes)) continue // it flies whole
    const e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    const now = joins({ ...e, height: d.height }); assert.ok(now.floatShare <= 0.03, `${id} seed ${seed}: ${now.floating} pieces hang after the cut, ${(now.floatShare * 100).toFixed(1)}% of it`)
  }
})

/** The outline from the front, fitted to a square: 1 where there is plant. */
function outline(m, N = 44) {
  const P = m.position, lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (let i = 0; i < m.count; i++) for (const k of [0, 1]) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]) }
  const s = (N - 1) / Math.max(hi[0] - lo[0], hi[1] - lo[1]), G = new Uint8Array(N * N), X = i => (P[i * 3] - (lo[0] + hi[0]) / 2) * s + (N - 1) / 2, Y = i => (P[i * 3 + 1] - lo[1]) * s
  for (let t = 0; t < m.index.length; t += 3) { const [a, b, c] = [m.index[t], m.index[t + 1], m.index[t + 2]], ax = X(a), ay = Y(a), bx = X(b) - ax, by = Y(b) - ay, cx = X(c) - ax, cy = Y(c) - ay, n = Math.ceil(Math.max(Math.hypot(bx, by), Math.hypot(cx, cy)) * 1.5) + 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) G[Math.round(ay + (by * i + cy * j) / n) * N + Math.round(ax + (bx * i + cx * j) / n)] = 1 }
  return G
}
test('the ways of one plant can be told apart by outline alone', () => {
  const bad = [], mid = []
  for (const id of IDS) {
    const L = up(WAYS[id]).map(seed => outline(grow({ family: id, seed, edition: 2 }, { detail: 0.1 }))), pairs = []
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { let both = 0, any = 0; for (let k = 0; k < L[i].length; k++) { both += L[i][k] & L[j][k]; any += L[i][k] | L[j][k] } pairs.push(both / any); if (both / any > 0.8) bad.push(`${id}: seeds ${j + 1} and ${i + 1} share ${(both / any * 100).toFixed(0)}% of their outline`) }
    pairs.sort((a, b) => a - b); const k = pairs[pairs.length >> 1]; mid.push(`${id} ${(k * 100).toFixed(0)}%`); if (k > 0.6) bad.push(`${id}: two of its seeds share ${(k * 100).toFixed(0)}% as a rule`)
  }
  assert.deepEqual(bad, []); console.log('# outline shared by two seeds of a kind, median:', mid.join(', '))
})
