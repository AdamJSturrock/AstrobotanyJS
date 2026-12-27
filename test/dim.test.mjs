// Beyond three dimensions: the mathematics against known numbers, the switch that turns any plant, and the families.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FAMILIES, grow, pose, resolve } from '../src/index.js'
import * as D from '../src/dim/index.js'
import { field, warpAt, turnAt } from '../src/dim/warp.js'

const near = (a, b, e = 1e-6, say) => assert.ok(Math.abs(a - b) < e, `${say ?? ''} ${a} is not ${b}`)
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647

test('the regular solids of 4D have the corners, edges, faces and cells they must', () => {
  for (const [c, v, e, f] of [[5, 5, 10, 10], [8, 16, 32, 24], [16, 8, 24, 32], [24, 24, 96, 96], [120, 600, 1200, 720], [600, 120, 720, 1200]]) {
    const p = D.polytope(c); assert.deepEqual([p.points.length, p.edges.length, p.faces.length, p.cells.length], [v, e, f, c]); assert.equal(D.euler(p), 0)
    for (const q of p.points) near(D.lenN(q), 1); const L = p.edges.map(([a, b]) => D.distN(p.points[a], p.points[b])); near(Math.min(...L), Math.max(...L))
  }
  assert.equal(D.polytope(120).cells.every(c => c.length === 20), true); assert.equal(D.polytope(24).cells.every(c => c.length === 6), true); assert.equal(D.polytope(600).near.every(n => n.length === 12), true)
  for (const [n, v, e] of [[5, 32, 80], [6, 64, 192]]) { const c = D.cube(n); assert.deepEqual([c.points.length, c.edges.length], [v, e]) }
  const rooms = Array.from({ length: 256 }, (_, k) => D.hilbert(k, 4, 2)); assert.equal(new Set(rooms.map(String)).size, 256, 'every room once'); for (let k = 1; k < 256; k++) assert.equal(rooms[k].reduce((s, v, i) => s + Math.abs(v - rooms[k - 1][i]), 0), 1, 'by the next door')
  assert.equal(D.simplex(5).edges.length, 15); assert.equal(D.orthoplex(5).edges.length, 40)
})

test('turning keeps every distance, in any plane of any space; shadows and slices are what they should be', () => {
  const r = rnd(7), p = Array.from({ length: 6 }, () => r() - 0.5), q = Array.from({ length: 6 }, () => r() - 0.5), T = [[0, 5, 0.7], [2, 4, -1.9], [1, 3, 2.4]]
  near(D.distN(D.turnsN(p, T), D.turnsN(q, T)), D.distN(p, q)); const M = D.randomTurn(5, r); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) near(D.dotN(M[i], M[j]), i === j ? 1 : 0)
  assert.deepEqual(D.projectN([1, 2, 3, 4, 5]), [1, 2, 3]); assert.ok(D.projectN([1, 0, 0, 1], 3, 3)[0] > D.projectN([1, 0, 0, -1], 3, 3)[0], 'nearer in w is larger')
  near(D.sliceBall(5, 3), 4); assert.equal(D.sliceBall(1, 1.1), 0); near(D.crossN([0, 0, 0, -1], [2, 0, 0, 1], [0, 0, 0, 1])[0], 1); assert.equal(D.crossN([0, 1], [0, 2], [0, 1]), null)
})

test('E8, Hopf, Clifford, Penrose, Ammann', () => {
  const E = D.rootsE8(); assert.equal(E.length, 240); assert.equal(E.filter(v => D.dotN(v, E[0]) === 1).length, 56)
  const [x, y] = D.coxeterPlane(); const rings = {}; for (const v of E) { const k = Math.hypot(D.dotN(v, x), D.dotN(v, y)).toFixed(4); rings[k] = (rings[k] ?? 0) + 1 } assert.deepEqual(Object.values(rings), Array(8).fill(30))
  const f = (a, b) => t => D.stereo(D.hopfFibre(a, b)(t)); for (const [a, b, c, d] of [[1.2, 0.3, 1.9, 2.1], [0.7, 0.3, 0.7, 2.5]]) near(Math.abs(D.linking(f(a, b), f(c, d))), 1, 0.01)
  for (const t of [0, 0.3, 0.8]) { const p = D.hopfFibre(1.1, 0.6)(t), b = D.hopfBase(p), b0 = D.hopfBase(D.hopfFibre(1.1, 0.6)(0)); near(D.lenN(p), 1); near(D.lenN(b), 1); near(D.distN(b, b0), 0, 1e-6, 'one circle, one point below it') }
  near(D.lenN(D.clifford(0.2, 0.7)), 1)
  const P = D.penroseTiles({ reach: 6 }), fat = P.filter(t => [1, 4].includes(t.dirs[1] - t.dirs[0])).length; near(fat / (P.length - fat), 1.618, 0.12, 'thick to thin tiles is the golden ratio')
  // Every corner of a tile is a lattice point whose other shadow stays in a small window: that is what makes it a slice.
  let far = 0; for (const t of P) for (const c of D.cornersOf(t)) far = Math.max(far, D.lenN(D.across(D.FIVE, c))); assert.ok(far < 2, `window ${far}`)
  const A = D.ammannTiles({ reach: 1 }); assert.equal(A.length, 540); far = 0; for (const t of A) for (const c of D.cornersOf(t)) far = Math.max(far, D.lenN(D.across(D.SIX, c))); assert.ok(far < 2.2, `window ${far}`)
})

test('the surfaces satisfy their equations', () => {
  for (const [a, b] of [[0.3, 0.2], [-0.7, 0.6]]) { const [p, q, r, s] = D.calabiYau(5, 2, 3, a, b), pow = (x, y) => { const l = Math.hypot(x, y) ** 5, t = Math.atan2(y, x) * 5; return [l * Math.cos(t), l * Math.sin(t)] }, A = pow(p, q), B = pow(r, s); near(A[0] + B[0], 1); near(A[1] + B[1], 0) }
  // The flat Klein bottle never meets itself in 4D.
  const pts = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 20; j++) pts.push([i, j, D.klein4(i / 40, j / 20)]); let close = 9; for (const [i, j, p] of pts) for (const [k, l, q] of pts) if (Math.min(Math.abs(i - k), 40 - Math.abs(i - k)) > 4) close = Math.min(close, D.distN(p, q)); assert.ok(close > 0.2, `${close}`)
  // The knot comes undone without its strands meeting.
  for (const s of [0, 0.25, 0.5, 0.75, 1]) { const C = Array.from({ length: 120 }, (_, i) => D.unknot(i / 120, s)); let d = 9; for (let i = 0; i < 120; i++) for (let j = i + 12; j < 120; j++) if (120 - (j - i) > 12) d = Math.min(d, D.distN(C[i], C[j])); assert.ok(d > 0.05, `strands meet at ${s}: ${d}`) }
})

test('a branch forks into four directions at one angle to each other', () => {
  const D4 = D.apart(5, 4, rnd(3), [], 400), c = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) c.push(D.dotN(D4[i], D4[j])); for (const v of c) near(v, -0.25, 0.02, 'five directions of 4D, all alike')
  const B = D.branchN({ dims: 5, r: rnd(5), grammar: d => d > 1 ? null : { fork: 3, angle: 0.8 } }); assert.equal(B.length, 13); assert.ok(B.every(b => b.path.every(p => p.length === 5 && p.every(Number.isFinite))))
})

const some = [{ family: 'oak', seed: 3 }, { family: 'tesseroot', seed: 2 }, { family: 'gasmarble', seed: 1 }, { family: 'medusa', seed: 4 }].filter(g => FAMILIES.has(g.family))
test('without the switch a plant is the plant it always was, and carries nothing', () => {
  for (const g of some) { assert.equal('fourth' in resolve(g), false); const a = grow(g, { detail: 0.15 }), b = grow({ ...g, fourth: 0.7 }, { detail: 0.15 }); for (const k of ['position', 'normal', 'ink', 'glow', 'bind', 'index']) assert.deepEqual(a[k], b[k], `${g.family} ${k}`); assert.deepEqual(D.still4(a, { turn: 1 }) === a, false); assert.equal(a.body.fourth, undefined) }
})

test('any plant turns through the fourth dimension and comes back, whole, rooted and inside its bounds', () => {
  const list = [...FAMILIES.keys()].filter((_, i) => i % 97 === 5).slice(0, 8)
  for (const family of ['oak', ...list]) {
    const d = grow({ family, seed: 2 }, { detail: 0.12 }), L = d.box
    const rest = D.still4(d, { amount: 0.7, turn: 0 }); let off = 0; for (let i = 0; i < d.position.length; i++) off = Math.max(off, Math.abs(rest.position[i] - d.position[i])); assert.ok(off < L * 1e-5, `${family} at rest moves ${off}`)
    const full = D.still4(d, { amount: 0.7, turn: Math.PI * 2 }); off = 0; for (let i = 0; i < d.position.length; i++) off = Math.max(off, Math.abs(full.position[i] - d.position[i])); assert.ok(off < L * 1e-4, `${family} does not come back: ${off}`)
    let last = null; for (let a = 0; a <= 64; a++) { const e = D.still4(d, { amount: 0.7, turn: a / 64 * Math.PI * 2 }); assert.ok(e.position.every(Number.isFinite) && e.normal.every(Number.isFinite), family); if (last) { let m = 0; for (let i = 0; i < e.position.length; i++) m = Math.max(m, Math.abs(e.position[i] - last[i])); assert.ok(m < L * 0.36, `${family} jumps ${(m / L).toFixed(3)} at ${a}`) } last = e.position }
  }
})

test('what touches stays touching: no part leaves the part it grows on as the plant turns', () => {
  const d = grow({ family: 'oak', seed: 3 }, { detail: 0.15 }), n = d.count, L = d.box, P = d.position, s = L * 0.004, up = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let t = 0; t < d.index.length; t += 3) { const a = top(d.index[t]); up[top(d.index[t + 1])] = a; up[top(d.index[t + 2])] = a }
  const cells = new Map(), parts = new Map(), put = (M, k, i) => (M.get(k) ?? M.set(k, []).get(k)).push(i); for (let i = 0; i < n; i++) { put(cells, [0, 1, 2].map(c => Math.floor(P[i * 3 + c] / s)).join(), i); put(parts, top(i), i) }
  const pairs = [...new Map([...cells.values()].flatMap(c => c.slice(1).filter(j => top(j) !== top(c[0])).map(j => [`${top(c[0])} ${top(j)}`, [parts.get(top(c[0])), parts.get(top(j))]]))).values()]; assert.ok(pairs.length > 60, `${pairs.length} joints`)
  for (const turn of [0.6, 1.4, 2.2, 3.14, 4.4]) { const Q = D.still4(d, { amount: 0.7, turn }).position; let gap = 0; for (const [A, B] of pairs) { let m = 9; for (const k of A) for (const j of B) m = Math.min(m, Math.hypot(Q[k * 3] - Q[j * 3], Q[k * 3 + 1] - Q[j * 3 + 1], Q[k * 3 + 2] - Q[j * 3 + 2])); gap = Math.max(gap, m) } assert.ok(gap < L * 0.035, `apart by ${(gap / L).toFixed(3)} at ${turn}`) }
})

test('field and warp: the slope is the true slope, and the picture is the true projection', () => {
  const a = [0, 0, 0, 0], b = [0, 0, 0, 0], h = 1e-5; field(0, 0, 0, 2, 0.6, 0.4, 1.3, a); near(a[0], 0, 1e-12, 'zero at the foot')
  field(0.4, 0.9, -0.3, 2, 0.6, 0.4, 1.3, a); for (let k = 0; k < 3; k++) { const p = [0.4, 0.9, -0.3]; p[k] += h; field(...p, 2, 0.6, 0.4, 1.3, b); near((b[0] - a[0]) / h, a[k + 1], 1e-3) }
  // By hand: put the point back in 4D, turn it, look at it from the eye.
  const o = D.fourthOf({ amount: 1, turn: 0.9, plane: 'xw', eye: 2 }), q = turnAt(o, 1.5, 0, 0), E = 3, x = [0.3, 0.7, -0.2], W = 0.25, k0 = 1 + W / E, X = [...x.map(v => v / k0), W / k0], R = D.turnN(X, 0, 3, 0.9), v = D.projectN(R, 3, E), out = new Float32Array(8); warpAt(...x, 0, 0, 1, W, 0, 0, 0, 0, 1, 0, 0, 0, 0, q, out); for (let i = 0; i < 3; i++) near(out[i], v[i], 1e-5, 'projection')
})

test('a slice shows only what lies in our space, closed and lit, and nothing off its ends', () => {
  const d = grow({ family: 'oak', seed: 3 }, { detail: 0.15 }), n = s => D.still4(d, { amount: 0.6, view: 'slice', slice: s }).triangles; assert.ok(n(0) > 0 && n(0) < d.triangles); assert.equal(n(1), 0); assert.equal(n(-1), 0)
  const e = D.still4(d, { amount: 0.6, view: 'slice', slice: 0.2 }); assert.ok(e.position.every(Number.isFinite)); assert.equal(e.index.length, e.solidCount + e.thinCount + e.glassCount); assert.ok(Math.max(...e.index) < e.count)
})

const OURS = [...FAMILIES.values()].filter(f => f.habitat === 'beyond')
test('the families: late, written up, whole at every moment, on the ground, alike each time', () => {
  assert.equal(OURS.length, 28); const bad = []
  for (const f of OURS) {
    assert.ok(f.id.startsWith('dm') && f.late && f.about.length > 60 && f.echo && f.nouns.length > 2, f.id); for (const [k, v] of Object.entries(f)) assert.notEqual(v, undefined, `${f.id}.${k}`)
    const d = grow({ family: f.id, seed: f.poster }, { detail: 0.12 }), again = grow({ family: f.id, seed: f.poster }, { detail: 0.12 }); assert.deepEqual(d.position, again.position); assert.ok(d.body.fourth, f.id); if (d.min[1] < -d.height * 0.14) bad.push(`${f.id} digs ${d.min[1] / d.height}`)
    const l = D.lift4(d, D.fourthOf(undefined, d.body.fourth)); assert.ok(l.far > d.box * 0.04, `${f.id} has no fourth dimension`)
    let last = null; for (let a = 0; a <= 24; a++) { const P = pose(d, { time: a * 0.8 }); assert.ok(P.every(Number.isFinite), f.id); if (last) { let m = 0; for (let i = 0; i < P.length; i++) m = Math.max(m, Math.abs(P[i] - last[i])); assert.ok(m < d.box * 0.75, `${f.id} jumps ${(m / d.box).toFixed(2)}`) } last = P }
    for (const turn of [0.7, 1.5, 2.6, 4]) { const e = D.still4(d, { turn, view: 'turn' }); if (e.min[1] < -d.height * 0.2) bad.push(`${f.id} sinks to ${(e.min[1] / d.height).toFixed(2)} at ${turn}`); if (Math.max(...e.max, ...e.min.map(v => -v)) > d.box * 2.2) bad.push(`${f.id} grows to ${(Math.max(...e.max, ...e.min.map(v => -v)) / d.box).toFixed(2)} at ${turn}`) }
  }
  assert.deepEqual(bad, [])
})

const three = await import('three/webgpu'), pinned = three.REVISION === '187'
test('three.js: only a switched-on plant carries the attributes and the shader; the switch goes on, moves and comes off', { skip: !pinned && 'three is not the pinned version' }, async () => {
  globalThis.document ??= { createElementNS: () => ({ style: {}, addEventListener() {}, getContext: () => null }), createElement: () => ({ style: {}, getContext: () => null }) }; globalThis.self ??= globalThis
  const { createPlant, setFourth, plantMaterials } = await import('../src/three/index.js')
  const build = mesh => { const r = new three.WebGPURenderer({ canvas: document.createElementNS() }), scene = new three.Scene(), camera = new three.PerspectiveCamera(); Object.assign(r, { hasFeature: () => false, _initialized: true, _bindings: { getSharedBindGroup: g => g } }); r.backend.device = { features: new Set(), limits: {} }; scene.add(new three.DirectionalLight(0xffffff, 3))
    return mesh.material.map(material => { const b = new three.WGSLNodeBuilder(mesh, r); Object.assign(b, { scene, camera, material }); b.context.material = material; b.lightsNode = r.lighting.getNode(scene, camera); b.lightsNode.setLights(scene.children.filter(o => o.isLight)); b.build(); return b.vertexShader + b.fragmentShader }) }
  const p = createPlant({ family: 'oak', seed: 3 }, { detail: 0.1 }); assert.equal(p.geometry.attributes.limb4, undefined); assert.equal(p.userData.plant.fourth, undefined); assert.equal(p.material, plantMaterials()); assert.ok(build(p).every(s => !s.includes('limb4')))
  assert.equal(setFourth(p, { turn: 1 }), true); assert.ok(p.geometry.attributes.limb4); const out = build(p); assert.ok(out.every(s => s.includes('limb4') && s.includes('lean4'))); assert.ok(out.every(s => (s.match(/@location\( \d+ \) \w+ : /g) ?? []).length < 60))
  for (const s of out) { const v = s.slice(0, s.indexOf('fn main')), outs = [...new Set([...v.matchAll(/@location\( ?(\d+) ?\)[^;,]*? (v\w+|nodeVarying\d+) :/g)].map(m => m[2]))]; assert.ok(outs.length <= 16, `${outs.length} outputs`) }
  const wide = p.geometry.boundingSphere.radius; assert.equal(setFourth(p, { slice: 0.3 }), true); assert.ok(build(p).every(s => s.includes('discard'))); assert.equal(p.userData.plant.fourth.o.view, 'slice')
  for (const turn of [0.8, 2, 4]) { const e = D.still4(grow({ family: 'oak', seed: 3 }, { detail: 0.1 }), { amount: 0.6, turn }), c = p.geometry.boundingSphere.center; let far = 0; for (let i = 0; i < e.count; i++) far = Math.max(far, Math.hypot(e.position[i * 3] - c.x, e.position[i * 3 + 1] - c.y, e.position[i * 3 + 2] - c.z)); assert.ok(far <= wide, `outside its bounds at ${turn}: ${far.toFixed(2)} of ${wide.toFixed(2)}`) }
  assert.equal(setFourth(p, null), true); assert.equal(p.material, plantMaterials()); assert.equal(p.userData.plant.fourth, undefined)
  const q = createPlant({ family: 'dmtwin', seed: 18 }, { detail: 0.1 }); assert.ok(q.userData.plant.fourth.o.own && q.geometry.attributes.limb4)
})

test('the shader does the same sum as the CPU: its own nodes, run on numbers', () => {
  // Stand-ins for three's nodes: numbers and short lists with the methods the shader uses.
  const lift = v => v instanceof V ? v : new V(v), zip = (a, b, f) => { a = lift(a).v; b = lift(b).v; return new V(Array.isArray(a) || Array.isArray(b) ? Array.from({ length: Math.max(a.length ?? 0, b.length ?? 0) }, (_, i) => f(a[i] ?? a, b[i] ?? b)) : f(a, b)) }
  class V { constructor(v) { this.v = v } get x() { return new V(this.v[0]) } get y() { return new V(this.v[1]) } get z() { return new V(this.v[2]) } get w() { return new V(this.v[3]) } get xyz() { return new V(this.v.slice(0, 3)) }
    add(b) { return zip(this, b, (p, q) => p + q) } sub(b) { return zip(this, b, (p, q) => p - q) } mul(b) { return zip(this, b, (p, q) => p * q) } div(b) { return zip(this, b, (p, q) => p / q) } max(b) { return zip(this, b, Math.max) } min(b) { return zip(this, b, Math.min) } pow(b) { return zip(this, b, (p, q) => p ** q) } map(f) { return new V(Array.isArray(this.v) ? this.v.map(f) : f(this.v)) }
    abs() { return this.map(Math.abs) } sqrt() { return this.map(Math.sqrt) } negate() { return this.map(x => -x) } saturate() { return this.map(x => Math.min(1, Math.max(0, x))) } clamp(a, b) { return this.map(x => Math.min(b, Math.max(a, x))) } oneMinus() { return this.map(x => 1 - x) } dot(b) { return new V(this.v.reduce((s, x, i) => s + x * b.v[i], 0)) } length() { return new V(Math.hypot(...this.v)) } normalize() { return this.div(this.length()) }
    lessThan(b) { return new V(this.v < lift(b).v) } greaterThan(b) { return new V(this.v > lift(b).v) } select(a, b) { return lift(this.v ? a : b) } toVar() { return new V(Array.isArray(this.v) ? [...this.v] : this.v) } assign(b) { this.v = lift(b).v } mulAssign(b) { this.v = this.mul(b).v } }
  const src = readFileSync(new URL('../src/three/fourth.js', import.meta.url), 'utf8'), names = /import \{ ([^}]*) \} from 'three\/tsl'/.exec(src)[1].split(', ')
  let vertex = {}, facts = {}; const f1 = f => a => lift(a).map(f), T = { atan: (a, b) => new V(Math.atan2(a.v, b.v)), attribute: n => ({ get xyz() { return new V(vertex[n].slice(0, 3)) }, get w() { return new V(vertex[n][3]) } }), cos: f1(Math.cos), sin: f1(Math.sin), cross: (a, b) => new V([a.v[1] * b.v[2] - a.v[2] * b.v[1], a.v[2] * b.v[0] - a.v[0] * b.v[2], a.v[0] * b.v[1] - a.v[1] * b.v[0]]), faceDirection: new V(1), float: a => new V(lift(a).v), mix: (a, b, t) => a.add(b.sub(a).mul(t)), smoothstep: (a, b, x) => { const t = lift(x).sub(a).div(b - a).saturate(); return t.mul(t).mul(t.mul(-2).add(3)) }, vec3: (a, b, c) => new V([a, b, c].map(q => lift(q).v)),
    uniform: d => { const u = new V(d?.isVector3 ? d.toArray() : d); u.onObjectUpdate = f => { const self = { value: { fromArray: a => { u.v = [...a] } } }, get = () => { const r = f({}, self); if (typeof r === 'number') u.v = r }; live.push(get); return u }; return u } }, live = []
  const fourthKit = new Function(...names, 'THREE', 'turnAt', `${src.slice(src.indexOf('export function fourthKit')).replace('export ', '')}; return fourthKit`)(...names.map(n => T[n] ?? assert.fail(`the test has no ${n}`)), { Vector3: class { constructor(...a) { this.a = a; this.isVector3 = true } toArray() { return this.a } } }, turnAt)
  for (const g of [{ family: 'oak', seed: 3, fourth: { turn: 2.1 } }, { family: 'oak', seed: 3, fourth: { turn: 0.7, slice: 0.2 } }, { family: 'dmcage', seed: 2, fourth: { turn: 1.2, speed: 0 } }, { family: 'dmswell', seed: 11, fourth: { turn: 0.5, speed: 0 } }]) {
    const d = grow(g, { detail: 0.1 }), o = D.fourthIn(d), l = D.lift4(d, o), clock = { t: 0 }; facts = { fourth: { o, L: l.L, far: l.far, wide: l.wide }, own: d.body.s, box: d.box, vein: d.vein }; live.length = 0
    const kit = fourthKit(o.view, clock, () => facts), q = turnAt(o, l.L, 0, d.body.s, l.far, l.wide), out = new Float32Array(8); for (const get of live) get()
    for (let i = 0; i < d.count; i += 41) { const j = i * 3, at = (A, k = 1) => [A[j] * k, A[j + 1] * k, A[j + 2] * k], r = l.round[i]
      vertex = { limb4: [...at(l.along, 0.5 + 0.5 * r), (l.ball?.[i] ? -1 : 1) * l.rho[i] / d.box], lean4: [...at(l.lean, 0.25), l.w[i] / d.box / 2] }
      const p = new V(at(d.position)), n = new V(at(d.normal)), w = kit.warp(p, n, 1); warpAt(...at(d.position), ...at(d.normal), l.w[i], ...at(l.lean), ...at(l.along), l.rho[i], r, l.ball?.[i], q, out)
      for (let k = 0; k < 3; k++) { near(p.v[k], out[k], d.box * 2e-4, `${g.family} ${i} position`); near(n.v[k], out[3 + k], 0.02, `${g.family} ${i} normal`) } near(w.v, out[6], d.box * 1e-4, `${g.family} w`) } }
})
