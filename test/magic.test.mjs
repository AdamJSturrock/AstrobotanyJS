import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clipAt, createRule, cropView, crossedDoor, doorMath, FAMILIES, grow, HABITATS, mimic, PLANETS, resolve, MAGIC_RULES, speciesOf, statesOf, tagsOf, throughDoor, vistaSheet, worldOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { inspect } from '../tools/check.mjs'

const KINDS = [...FAMILIES.values()].filter(f => f.habitat === 'magic' && !f.genes.work), near = (a, b, e = 1e-6) => a.every((x, i) => Math.abs(x - b[i]) < e)
/** The share of what is seen of the solid skin that is seen from behind, from three sides: the browser would leave holes there. */
function fromBehind(m) {
  const P = m.position, I = m.index, S = 140, r = Math.max(...[0, 1, 2].map(k => m.max[k] - m.min[k])) / 2, c = [0, 1, 2].map(k => (m.max[k] + m.min[k]) / 2); let bad = 0, all = 0
  for (const [yaw, pitch] of [[0.5, 0.35], [2.4, 0.15], [4.2, 0.8]]) {
    const F = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], X = [Math.cos(yaw), 0, -Math.sin(yaw)], Y = [X[1] * F[2] - X[2] * F[1], X[2] * F[0] - X[0] * F[2], X[0] * F[1] - X[1] * F[0]], Z = new Float32Array(S * S).fill(1e9), T = new Int8Array(S * S), v = i => { const p = [0, 1, 2].map(k => P[i * 3 + k] - c[k]), d = a => p[0] * a[0] + p[1] * a[1] + p[2] * a[2]; return [(d(X) / r + 1) * S / 2, (d(Y) / r + 1) * S / 2, d(F)] }
    for (let t = 0; t < m.solidCount + m.thinCount; t += 3) { const A = v(I[t]), B = v(I[t + 1]), C = v(I[t + 2]), ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-9) continue; for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); y <= Math.min(S - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(S - 1, Math.max(A[0], B[0], C[0])); x++) { const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / ar, w = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / ar, q = 1 - u - w; if (u < 0 || w < 0 || q < 0) continue; const z = A[2] * u + B[2] * w + C[2] * q, k = y * S + x; if (z < Z[k]) { Z[k] = z; T[k] = t < m.solidCount ? (ar > 0 ? 1 : 2) : 0 } } }
    for (const k of T) { if (k) all++; if (k === 2) bad++ }
  }
  return bad / Math.max(1, all)
}

test('25 families, each with one rule, words, tags and a poster, and never drawn by accident', () => {
  assert.equal(KINDS.length, 25); assert.equal(HABITATS.magic, 'Magic'); const lucky = new Set(drawn())
  for (const f of KINDS) { assert.ok(f.late && f.about.length > 60 && f.echo && f.poster && f.nouns?.length > 2, f.id); assert.ok(tagsOf(f.id).length, f.id); assert.ok(!lucky.has(f.id), f.id); assert.ok(!/potter|hogwarts|whomping|mimbulus|gillyweed|triffid/i.test(f.about + f.echo + f.name), f.id) }
  // What a bare seed and each planet drew before these came is what they draw now.
  for (let seed = 1; seed < 400; seed++) assert.notEqual(FAMILIES.get(resolve({ seed }).family).habitat, 'magic')
  for (const p of Object.values(PLANETS)) for (let i = 0; i < 12; i++) assert.notEqual(FAMILIES.get(speciesOf(worldOf(p), i).family)?.habitat, 'magic')
})

test('sound geometry and sensible weight, near and far', () => {
  for (const f of KINDS) for (const seed of [f.poster, 48]) for (const [detail, most] of seed === 48 ? [[0.2, 45000]] : [[1, 200000], [0.2, 45000]]) {
    const m = grow({ family: f.id, seed }, { detail }); assert.deepEqual(inspect(m), [], `${f.id} ${seed} at ${detail}`); assert.ok(fromBehind(m) < 0.06, `${f.id} ${seed} at ${detail} shows ${(fromBehind(m) * 100).toFixed(0)}% of its skin from behind`); assert.ok(m.triangles < most, `${f.id} ${seed} at ${detail}: ${m.triangles}`); assert.ok(m.body.magic?.rule in MAGIC_RULES, f.id)
    assert.ok(m.glow.some((g, i) => i % 4 === 3 && g > 120), `${f.id} has no light of its own`)
  }
})

test('the same vertices at every value of the dial, so two states can be blended', () => {
  for (const f of KINDS) for (const seed of [f.poster, 7, 31]) {
    const d = grow({ family: f.id, seed }, { detail: 0.2 }), L = statesOf(d.genome, d.body.magic.rule); if (L.length < 2) continue
    const all = [L[0], L[1], L.at(-1)].map(s => grow(s.genome, { detail: 0.2 })); for (const x of all) { assert.equal(x.count, all[0].count, `${f.id} ${seed}`); assert.deepEqual(x.index, all[0].index, `${f.id} ${seed}`) } assert.ok(all[0].position.some((v, i) => Math.abs(v - all[1].position[i]) > 1e-3) || all[0].glow.some((v, i) => v !== all[1].glow[i]) || all[0].ink.some((v, i) => v !== all[1].ink[i]), `${f.id}: the dial changes nothing`)
  }
})

test('a doorway carries you to the far side of the exit: a case worked by hand', () => {
  // The way in stands at the origin and looks along +z. The way out stands at [10, 0, 0] and looks along +x, so its own x is -z.
  const into = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], out = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 10, 0, 0, 1], T = throughDoor(into, out), at = (m, p, w = 1) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * w)
  assert.ok(near(at(T, [0, 1, 2]), [8, 1, 0]), 'two metres in front of the way in is two metres behind the way out'); assert.ok(near(at(T, [0, 0, -1], 0), [1, 0, 0]), 'walking in is walking out'); assert.ok(near(at(T, [1, 1, 0]), [10, 1, 1]), 'your right stays your right'); assert.ok(near(at(T, [0, 1, -3]), [13, 1, 0]))
  assert.ok(near(doorMath.times(throughDoor(out, into), T), into), 'and back again is where you were')
})

test('the view through is cut at the doorway, in both kinds of depth, cropped or not', () => {
  const near0 = 0.1, far = 100, f = 1 / Math.tan(0.5), P = gpu => [f / 1.5, 0, 0, 0, 0, f, 0, 0, 0, 0, gpu ? -far / (far - near0) : -(far + near0) / (far - near0), -1, 0, 0, gpu ? -far * near0 / (far - near0) : -2 * far * near0 / (far - near0), 0], to = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r])
  // A slanted plane four metres ahead: n . p + d = 0 with n pointing away from the eye.
  const l = Math.hypot(0.3, 0.1, -1), n = [0.3 / l, 0.1 / l, -1 / l], plane = [...n, n[2] * 4], on = (x, y) => [x, y, -(n[0] * x + n[1] * y + plane[3]) / n[2]]
  for (const gpu of [false, true]) for (const base of [P(gpu), cropView(P(gpu), -0.2, -0.5, 0.4, 0.1)]) {
    const C = clipAt(base, plane, gpu), low = gpu ? 0 : -1; assert.ok(C)
    for (const p of [on(0, 0), on(0.5, -0.3), on(-0.7, 0.4)]) { const a = to(C, p), b = to(base, p); assert.ok(Math.abs(a[2] / a[3] - low) < 1e-6, 'the plane is the near plane'); assert.ok(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[3] - b[3]) < 1e-9, 'and the picture has not moved'); const back = to(C, p.map((v, k) => v + n[k] * 0.5)), front = to(C, p.map((v, k) => v - n[k] * 0.5)); assert.ok(back[2] / back[3] > low && back[2] / back[3] < 1); assert.ok(front[2] / front[3] < low) }
  }
  assert.equal(clipAt(P(false), [0, 0, -1, 0]), null, 'no such view from inside the plane')
  const c = to(cropView(P(false), -0.2, -0.5, 0.4, 0.1), [0, 0, -5]); assert.ok(near([c[0] / c[3], c[1] / c[3]], [(0 - 0.1) / 0.3, (0 + 0.2) / 0.3]))
})

test('walking through counts only inside the shape of the arch', () => {
  const m = grow({ family: 'doorwaytree', seed: 101 }, { detail: 0.1 }).body.magic, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], y = m.tall * 0.4
  assert.equal(crossedDoor(I, m.outline, [0, y, 1], [0, y, -1])?.from, 1); assert.equal(crossedDoor(I, m.outline, [0, y, -1], [0, y, 1])?.from, -1); assert.equal(crossedDoor(I, m.outline, [m.width, y, 1], [m.width, y, -1]), null, 'past the trunk'); assert.equal(crossedDoor(I, m.outline, [0, m.tall * 1.05, 1], [0, m.tall * 1.05, -1]), null, 'over the top'); assert.equal(crossedDoor(I, m.outline, [0, y, 2], [0, y, 1]), null, 'not there yet')
  const s = vistaSheet(m.place, 32); assert.equal(s.data.length, s.width * s.height * 4); assert.ok(s.data.some((v, i) => i % 4 === 3 && v === 0) && s.data.some((v, i) => i % 4 === 3 && v === 255))
})

test('the rules do what they say', () => {
  const rule = (family, seed = FAMILIES.get(family).poster) => { const d = grow({ family, seed }, { detail: 0.1 }); return { d, r: createRule(d), H: d.height } }, run = (r, s, env = {}) => { const out = []; for (let t = 0; t < s; t += 0.05) out.push(...r.step(0.05, env)); return out }
  { const { r, H } = rule('wishlantern'), eye = [0, H * 0.5, H * 5]; run(r, 4, { eye, look: [0, 0, 1] }); assert.equal(r.value, 1, 'open behind your back'); run(r, 2, { eye, look: [0, 0, -1] }); assert.equal(r.value, 0, 'shut when looked at') }
  { const { r } = rule('mandrake'); assert.equal(r.value, 0); const e = run(r, 2, { hand: [0, 0.3, 0] }); assert.equal(r.value, 1); assert.equal(e.filter(x => x.what === 'wake').length, 1); assert.ok(run(r, 12).some(x => x.what === 'sleep')); assert.equal(r.value, 0) }
  { const { d, r } = rule('runecap'), n = d.body.magic.caps.length, out = []; for (let i = 0; i < n; i++) { out.push(...run(r, 0.1, { hand: [0, 0, 0] }), ...run(r, 0.1)) } assert.equal(out.filter(x => x.what === 'letter').length, n); assert.equal(out.filter(x => x.what === 'open').length, 1) }
  { const { r } = rule('phoenixfern'); r.step(0.05, { hand: [0, 0, 0] }); const e = run(r, 16).map(x => x.what); assert.deepEqual(e.slice(0, 2), ['ash', 'rise']); assert.equal(r.age, 1); assert.equal(r.value, 0) }
  { const { d, r } = rule('chimetree'), notes = run(r, 10).filter(x => x.what === 'note'); assert.ok(new Set(notes.map(x => x.hz)).size === d.body.magic.bells.length) }
  { const { d, r } = rule('wrongshade'), sun = [0.6, 0.5, -0.62]; run(r, 12, { sun }); const w = d.body.magic.way, c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = w[0] * c + w[2] * s, z = w[2] * c - w[0] * s; assert.ok(x * sun[0] + z * sun[2] > 0.85, 'the shadow lies towards the sun') }
  { const { d, r, H } = rule('clockthorn'); void d; run(r, 6, { eye: [0, H, H * 4] }); const a = r.value; run(r, 6, { eye: [H * 4, H, 0] }); assert.ok(Math.abs((a - r.value + 1.5) % 1 - 0.5) > 0.2, 'a quarter of the way round is a quarter of the year') }
  assert.throws(() => createRule(grow({ family: 'kelp', seed: 1 }, { detail: 0.1 })), /Not a magic plant/)
})

test('a changeling takes the colours of its neighbours', () => {
  const g = resolve({ family: 'changeling', seed: 105 }), n = [resolve({ family: 'phoenixfern', seed: 1 }), resolve({ family: 'kelp', seed: 3 })], c = mimic(g, n), a = grow(g, { detail: 0.1 }), b = grow(c, { detail: 0.1 }); assert.equal(c.genes.wear0, 5); assert.match(c.palette.copy0b, /^#[0-9a-f]{6}$/); assert.notDeepEqual(a.ink, b.ink); assert.deepEqual(grow(JSON.parse(JSON.stringify(c)), { detail: 0.1 }).ink, b.ink, 'and it survives being saved')
})

test('the example is on the site, and the page needs no more than the library', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'); assert.match(read('tools/site.mjs'), /'magic'/); assert.match(read('examples/magic.html'), /createPortal/); for (const f of ['src/magic.js', 'src/parts/magic-kit.js', 'src/parts/magic-trees.js', 'src/parts/magic-herbs.js', 'src/parts/magic-odd.js']) assert.ok(!/from 'three/.test(read(f)), f)
})
