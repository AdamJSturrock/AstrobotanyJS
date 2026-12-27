// The saw: every closed stem gets an end, nothing is left hanging, and a plant that is not sawn is the plant it always was.
import test from 'node:test'
import assert from 'node:assert/strict'
import { capsulesOf, FAMILIES, fallMatrix, grow, lighten, pose, sawPlant, trimLeaves, HEARTS, WOODS } from '../src/index.js'
import { rideOf, riseFlags, ROLE, rootless } from '../src/motion.js'
import { joins } from '../tools/joins.mjs'

const sample = [...FAMILIES.keys()].filter((_, i) => i % 12 === 3), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }
const sound = (d, who) => { for (const k of ['position', 'normal']) for (const v of d[k]) if (!Number.isFinite(v)) assert.fail(`${who}: a ${k} is not a number`); for (const i of d.index) if (i >= d.count) assert.fail(`${who}: an index points nowhere`); assert.equal(d.index.length, d.solidCount + d.thinCount + d.glassCount); for (const v of d.min.concat(d.max, d.height)) assert.ok(Number.isFinite(v)) }

/** Rays onto a sawn end from outside: the share that first meet a back, inside the end's own disc. */
function holes(e) {
  const P = e.position, I = e.index, widest = Math.max(0, ...e.saw.cuts.map(c => c.radius)); let bad = 0, all = 0
  for (const c of e.saw.cuts.filter(c => c.radius > widest * 0.4).slice(0, 4)) {
    const n = c.normal, u = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), w = cross(n, u), T = []; for (let t = 0; t < e.solidCount; t += 3) { const a = I[t] * 3; if (Math.hypot(P[a] - c.centre[0], P[a + 1] - c.centre[1], P[a + 2] - c.centre[2]) < c.radius * 4) T.push(t) }
    for (let k = 0; k < 48; k++) {
      const r = Math.sqrt((k + 0.5) / 48) * 0.6 * c.radius, a = k * 2.4, tilt = (k % 4) * 0.2, b = k * 1.7, d = unit([0, 1, 2].map(i => -(n[i] * Math.cos(tilt) + (u[i] * Math.cos(b) + w[i] * Math.sin(b)) * Math.sin(tilt)))), o = [0, 1, 2].map(i => c.centre[i] + (u[i] * Math.cos(a) + w[i] * Math.sin(a)) * r - d[i] * c.radius * 1.2); let best = c.radius * 2.4, face = 0
      for (const t of T) { const A = I[t] * 3, B = I[t + 1] * 3, C = I[t + 2] * 3, e1 = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], e2 = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], q = cross(d, e2), det = dot(e1, q); if (Math.abs(det) < 1e-20) continue; const s = [o[0] - P[A], o[1] - P[A + 1], o[2] - P[A + 2]], x = dot(s, q) / det; if (x < 0 || x > 1) continue; const y = cross(s, e1), v = dot(d, y) / det; if (v < 0 || x + v > 1) continue; const z = dot(e2, y) / det; if (z > 0 && z < best) { best = z; face = Math.sign(det) } }
      // A hole shows the inside of the stem: a back, under the cut.
      if (face) { all++; if (face < 0 && dot([0, 1, 2].map(i => o[i] + d[i] * best - c.centre[i]), n) < 0) bad++ }
    }
  }
  return all ? bad / all : 0
}

// Known gap: in these a few pieces of the felled top come to rest a little off the rest of it. A new name here is a fault.
// dragonegg and cradlepod: what sleeps inside hangs in a hollow, so its cut half hangs there too.
const known = ['cushionmoss', 'pockback', 'runnerweed', 'callalily', 'dragonegg', 'cradlepod']
test(`sawn through, ${sample.length} families stay whole: no holes, nothing floating but in ${known.length} known kinds, every number a number`, () => {
  let cut = 0; const open = [], loose = [], sunk = []
  for (const family of sample) {
    const d = grow({ family, seed: 5 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    sound(e, family); if (e.saw.cuts.length) cut++
    // Looked at on the stump alone: beside a felled top, a ray can start inside the top.
    const gap = holes(sawPlant(d, { share: 0.4, angle: 0.25, detail: 0.2 })); if (gap > 0.05) open.push(`${family} ${gap.toFixed(2)}`)
    if (rootless(d.genome.genes) || d.min[1] > d.height * 0.02) continue
    // Measured against the whole plant's height, as before the cut. A leaf's own small gap to its twig is not the saw's doing.
    if (e.min[1] < d.min[1] - d.height * 0.005) sunk.push(`${family} ${(e.min[1] - d.min[1]).toFixed(3)}`)
    const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01) loose.push(`${family} ${now.floating - was.floating}`)
  }
  assert.ok(cut > sample.length * 0.8, `only ${cut} were cut`); assert.deepEqual(open, [], 'an open end'); assert.deepEqual(sunk, [], 'something went into the ground'); assert.deepEqual(loose.filter(l => !known.includes(l.split(' ')[0])), [], 'something floats')
})

test('absent options change nothing, and the plant that is sawn is not touched', () => {
  const g = { family: 'maple', seed: 6 }, a = grow(g, { detail: 0.3 }), b = grow(g, { detail: 0.3, saw: null, leaves: null, splinters: false }), keep = Float32Array.from(a.position)
  assert.deepEqual(a.position, b.position); assert.deepEqual(a.ink, b.ink); assert.ok(!('saw' in a) && !('breaks' in a)); sawPlant(a, { keep: 'both' }); assert.deepEqual(a.position, keep); assert.equal(sawPlant(a, { height: 1e3 }), a); assert.equal(trimLeaves(a), a)
})

test('the same species shows the same wood at every detail, another shows its own', () => {
  const look = (seed, detail) => { const e = grow({ family: 'maple', seed }, { detail, saw: { share: 0.3 } }), c = e.saw.cuts[0]; return [e, c] }
  for (const detail of [1, 0.5, 0.2, 0.05]) { const [e, c] = look(6, detail); sound(e, `detail ${detail}`); assert.ok(c.radius > 0.1 && Math.abs(c.centre[1] - e.saw.height) < 0.2) }
  const [a] = look(6, 0.2), [b] = look(6, 0.2), [c] = look(7, 0.2); assert.deepEqual(a.position, b.position); assert.deepEqual(a.ink, b.ink); assert.notDeepEqual(a.ink.slice(-400), c.ink.slice(-400))
})

test('every wood and every heart is sound, whole and broken, by itself', () => {
  const d = grow({ family: 'maple', seed: 6 }, { detail: 0.15 })
  WOODS.forEach((wood, i) => HEARTS.forEach((heart, j) => { const e = sawPlant(d, { share: 0.3, angle: 0.2, wood, heart, torn: (i + j) % 3 ? 0 : 0.8, detail: 0.2 }); sound(e, `${wood} ${heart}`); assert.ok(holes(e) < 0.05, `${wood} ${heart} is open`) }))
})

test('a sawn plant lives on: it sways, ages and turns with the seasons, and can be made lighter', () => {
  const e = grow({ family: 'cherry', seed: 5, genes: { breath: 0.6, throb: 0.4 } }, { detail: 0.3, saw: { share: 0.35, keep: 'both', regrow: 0.8 } }); sound(e, 'cherry')
  for (const s of [{ time: 3 }, { age: 0.5 }, { age: 0, time: 1 }, { season: 3.2, time: 2 }]) for (const v of pose(e, s)) assert.ok(Number.isFinite(v))
  // The new end moves as one with the rim it closes: no two points at one place drift apart.
  const P = pose(e, { time: 2.3 }), at = new Map(); let gap = 0; for (let i = 0; i < e.solidCount; i++) { const v = e.index[i], k = [0, 1, 2].map(c => e.position[v * 3 + c].toFixed(6)).join(), o = at.get(k); if (o === undefined) at.set(k, v); else if (e.saw.cuts.some(c => Math.abs(dot([0, 1, 2].map(j => e.position[v * 3 + j] - c.centre[j]), c.normal)) < 1e-5 && Math.hypot(...[0, 1, 2].map(j => e.position[v * 3 + j] - c.centre[j])) < c.radius * 1.5)) gap = Math.max(gap, Math.hypot(P[v * 3] - P[o * 3], P[v * 3 + 1] - P[o * 3 + 1], P[v * 3 + 2] - P[o * 3 + 2])) }
  assert.ok(gap < e.height * 1e-3, `the rim opens by ${gap}`)
  for (let i = 0; i < e.count; i += 7) { const r = rideOf(e, i); if (r) assert.ok(r.flex >= 0 && r.flex <= 1.01 && r.birth <= 1.01) }
  const l = lighten(e, 6000); sound(l, 'light'); assert.ok(l.triangles <= 6600)
})

test('the felled top can fall by itself', () => {
  const d = grow({ family: 'maple', seed: 6 }, { detail: 0.2 }), up = sawPlant(d, { share: 0.3, keep: 'top', lay: false }), down = sawPlant(d, { share: 0.3, keep: 'top' }), b = up.saw.bodies[0]
  assert.ok(up.min[1] > up.saw.height - 0.5 && down.min[1] > -1e-3 && down.min[1] < 0.05 && down.height < up.height)
  fallMatrix(b, 0).forEach((v, i) => assert.ok(Math.abs(v - (i % 5 ? 0 : 1)) < 1e-6)); fallMatrix(b, 1).forEach((v, i) => assert.ok(Math.abs(v - b.matrix[i]) < 1e-5))
})

test('the skeleton is cut too, so a stump stops you and the air over it does not', () => {
  const e = grow({ family: 'maple', seed: 6 }, { detail: 0.2, saw: { share: 0.3 } }); for (const c of capsulesOf(e)) assert.ok(Math.max(c.start[1], c.end[1]) < e.saw.height + 0.1)
})

test('leaves by height: what grows there goes, the stems stay', () => {
  for (const family of ['oak', 'maple', 'kinappletree']) {
    const d = grow({ family, seed: 5 }, { detail: 0.2 }), e = grow({ family, seed: 5 }, { detail: 0.2, leaves: { from: 0.6, share: true } }), n = (m, stems, hi) => { let k = 0; for (let i = 0; i < m.count; i++) { const { role } = riseFlags(m.rise[i * 4 + 3]); if ((role === ROLE.STEM || role === ROLE.ROOT) === stems && m.position[i * 3 + 1] < hi) k++ } return k }
    sound(e, family); assert.equal(e.height, d.height); assert.ok(n(e, false, d.max[1] * 0.45) < n(d, false, d.max[1] * 0.45) * 0.35 + 5, `${family} keeps its low leaves`); assert.ok(n(e, false, Infinity) > 0); assert.ok(n(e, true, Infinity) > n(d, true, Infinity) * 0.9, `${family} lost its stems`)
  }
})

test('splinters: broken ends of dead branches show their wood', () => {
  const g = { family: 'spirewood', seed: 4, genes: { stage: 0.95 } }, d = grow(g, { detail: 0.4 }), e = grow(g, { detail: 0.4, splinters: true }); sound(e, 'spirewood'); assert.ok(e.breaks.length > 0 && e.triangles > d.triangles); assert.equal(e.height, d.height)
})
