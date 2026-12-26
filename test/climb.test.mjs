// Climbing vines: they stay on the surface, outside of it, still where they hold and loose where they hang, at every detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import * as THREE from 'three/webgpu'
import { barkOf, buildRig, climb, climbSurface, CLIMBERS, FAMILIES, grow, pose } from '../src/index.js'
import { pivot, ROLE } from '../src/motion.js'
import { climbOn, setAge, surfaceOf } from '../src/three/index.js'
import { exportGLB } from '../src/three/export.js'

const quads = list => { const position = [], index = []; for (const q of list) { const b = position.length / 3; for (const p of q) position.push(...p); index.push(b, b + 1, b + 2, b, b + 2, b + 3) } return { position, index } }
const box = (a, b, c, x, y, z) => quads([[[a, b, z], [x, b, z], [x, y, z], [a, y, z]], [[x, b, c], [a, b, c], [a, y, c], [x, y, c]], [[x, b, z], [x, b, c], [x, y, c], [x, y, z]], [[a, b, c], [a, b, z], [a, y, z], [a, y, c]], [[a, y, z], [x, y, z], [x, y, c], [a, y, c]], [[a, b, c], [x, b, c], [x, b, z], [a, b, z]]])
const of = g => ({ position: g.attributes.position.array, index: g.index?.array })
const SHAPES = {
  'flat wall': [box(-1.6, 0, -0.3, 1.6, 2.6, 0), [0.1, 0, 0]],
  'inside corner': [[box(-0.3, 0, -0.3, 2, 2.6, 0), box(-0.3, 0, 0, 0, 2.6, 2)], [0.35, 0, 0]],
  'outside corner': [box(-2, 0, -2, 0, 2.6, 0), [-0.2, 0, 0]],
  cylinder: [of(new THREE.CylinderGeometry(0.28, 0.28, 2.6, 32).translate(0, 1.3, 0)), [0.28, 0.02, 0]],
  sphere: [of(new THREE.SphereGeometry(1.1, 40, 24).translate(0, 0.7, 0)), [0.7, 0, 0.8]],
}
/** Distance and side of every stem point (a branch starts, and a join ends, in the middle of another stem: those two are left out), and whether any step goes through the surface. */
function look(S, d) {
  const f = d.climb.foot, o = { held: 0, air: 0, far: 0, near: 9, inside: 0, through: 0 }
  for (const s of d.climb.stems) { const W = s.points.map(p => p.map((v, k) => v + f[k])); W.forEach((w, i) => { if (s.held[i] && i && i < W.length - 1) { const h = S.nearest(w, 9).d; o.held++; o.far = Math.max(o.far, h - s.radius[i]); o.near = Math.min(o.near, h) } else o.air++; if (S.inside(w)) o.inside++; if (i && !S.clear(W[i - 1], w)) o.through++ }) }
  return o
}
const whole = d => [d.position, d.normal].every(a => a.every(Number.isFinite)) && d.index.every(i => i < d.count)

test('the surface answers like a slow search over every triangle, and knows inside from outside', () => {
  const g = new THREE.TorusKnotGeometry(1, 0.3, 60, 9), M = new THREE.Matrix4().compose(new THREE.Vector3(0.4, 1, -0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 1, 0.2)), new THREE.Vector3(1.3, 0.7, -1)), S = climbSurface({ ...of(g), matrix: M.toArray() }), P = g.attributes.position, T = [], v = i => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(M)
  for (let i = 0; i < g.index.count; i += 3) T.push(new THREE.Triangle(v(g.index.getX(i)), v(g.index.getX(i + 1)), v(g.index.getX(i + 2)))); assert.equal(S.triangles, T.length)
  let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, q = new THREE.Vector3(), out = new THREE.Vector3()
  for (let k = 0; k < 60; k++) { q.set(rnd() * 4 - 2, rnd() * 4 - 1, rnd() * 4 - 2); const best = Math.min(...T.map(t => t.closestPointToPoint(q, out).distanceTo(q))); assert.ok(Math.abs(S.nearest(q.toArray()).d - best) < 1e-6)
    const d = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), ray = new THREE.Ray(q, d), hits = T.map(t => ray.intersectTriangle(t.a, t.b, t.c, false, out) ? out.distanceTo(q) : Infinity), first = Math.min(...hits), h = S.ray(q.toArray(), d.toArray()); assert.ok(first === Infinity ? !h : Math.abs(h.d - first) < 1e-6) }
  const B = climbSurface([box(0, 0, 0, 1, 1, 1), box(0.5, 0.5, 0.5, 2, 2, 2)]); assert.ok(B.inside([0.7, 0.7, 0.7]) && B.inside([0.2, 0.3, 0.4]) && !B.inside([1.4, 0.2, 0.3]) && !B.inside([0.5, 3, 0.5]))
  assert.equal(climbSurface({ position: [0, 0, 0, NaN, 1, 0, 1, 0, 0] }).triangles, 0); assert.equal(climbSurface({ position: [] }).nearest([0, 0, 0]), null)
})

for (const [name, [surface, foot]] of Object.entries(SHAPES)) test(`every climber holds on to a ${name} and stays out of it`, () => {
  const S = climbSurface(surface)
  for (const family of CLIMBERS) for (const seed of [1, 2]) {
    const d = climb({ family, seed: 3 }, S, { foot, height: 2.3, seed, detail: 0.2 }), o = look(S, d), what = `${family} ${seed}: ${JSON.stringify(o)}`
    assert.ok(whole(d), what); assert.ok(o.held > 40, what); assert.equal(o.inside, 0, what); assert.equal(o.through, 0, what)
    assert.ok(o.far < 0.02 && o.near > 0, what) // the skin of a stem is at the wall: never more than 2 cm off
    assert.ok(d.max[1] > 1.1 && d.max[1] < 2.3 * 1.25, `${what} grew to ${d.max[1]}`)
    if (name === 'flat wall') { const P = d.climb.stems.flatMap(s => s.points); assert.ok(P.filter(p => p[2] > 0).length > P.length * 0.7, `${what}: it took the back of the wall`) }
  }
})

test('it climbs one of our own trees', () => {
  const S = climbSurface(barkOf(grow({ family: 'maple', seed: 3, height: 4.4 }, { detail: 0.4 })))
  for (const seed of [1, 2, 3]) { const d = climb({ family: 'wallvine', seed: 3 }, S, { foot: [0.25, 0.4, 0.1], height: 2.6, seed, detail: 0.2 }), o = look(S, d); assert.ok(whole(d) && o.held > 60 && o.through === 0 && o.far < 0.02, JSON.stringify(o)); assert.ok(o.inside <= (o.held + o.air) * 0.03, JSON.stringify(o)) } // bark has open ends, so "inside" is a guess at some forks
})

test('it crosses a small gap, comes out from under a ledge, and hangs where the wall ends', () => {
  const gap = climbSurface([box(-1.6, 0, -0.3, 1.6, 1, 0), box(-1.6, 1.2, -0.3, 1.6, 2.4, 0)]), low = climbSurface(box(-1.6, 0, -0.3, 1.6, 1.4, 0)), ledge = climbSurface([box(-1.6, 0, -0.3, 1.6, 1.2, 0), box(-1.2, 1.2, -0.3, 1.2, 1.3, 0.35), box(-1.6, 1.3, -0.3, 1.6, 2.6, 0)])
  const above = (d, y) => d.climb.stems.some(s => s.points.some((p, i) => s.held[i] && p[1] > y)); let crossed = 0, over = 0, hung = 0
  for (let seed = 1; seed < 7; seed++) {
    const a = climb({ family: 'wallvine', seed: 3 }, gap, { foot: [0, 0, 0], height: 2.3, seed, detail: 0.05 }), b = climb({ family: 'wallvine', seed: 3 }, ledge, { foot: [0, 0, 0], height: 2.4, seed, detail: 0.05 }), c = climb({ family: 'crophops', seed: 3 }, low, { foot: [0, 0, 0], height: 2.4, seed, detail: 0.05 })
    crossed += above(a, 1.4); over += above(b, 1.6); assert.equal(look(gap, a).through + look(ledge, b).through + look(low, c).through, 0)
    hung += c.climb.stems.some(s => { const free = s.points.filter((p, i) => !s.held[i]); return free.length > 4 && free[free.length - 1][1] < free[0][1] - 0.15 })
  }
  assert.ok(crossed >= 4, `crossed ${crossed} of 6`); assert.ok(over >= 3, `over the ledge ${over} of 6`); assert.ok(hung >= 5, `hung ${hung} of 6`)
})

test('same seed, same vine; another seed, another; four details, one shape', () => {
  const [surface, foot] = SHAPES['flat wall'], S = climbSurface(surface), at = (seed, detail) => climb({ family: 'ruinvine', seed: 5 }, S, { foot, height: 2.3, seed, detail })
  assert.deepEqual(at(4, 0.2).position, climb({ family: 'ruinvine', seed: 5 }, surface, { foot, height: 2.3, seed: 4, detail: 0.2 }).position); assert.notDeepEqual(at(5, 0.2).climb.stems, at(4, 0.2).climb.stems)
  for (const family of CLIMBERS) { let last = Infinity, paths = null; for (const detail of [1, 0.5, 0.2, 0.05]) { const d = climb({ family, seed: 5 }, S, { foot, height: 2.3, detail }); assert.ok(whole(d)); assert.ok(d.triangles < last, `${family} at ${detail}: ${d.triangles}`); last = d.triangles; paths ??= d.climb.stems; assert.deepEqual(d.climb.stems.map(s => s.points), paths.map(s => s.points)); if (detail === 1) assert.ok(d.triangles < 320000); if (detail === 0.2) assert.ok(d.triangles < 45000) } }
})

test('any genome climbs, and a foot with nothing to hold gives nothing', () => {
  const [surface, foot] = SHAPES['flat wall'], S = climbSurface(surface), ids = [...FAMILIES.keys()]
  for (let i = 0; i < ids.length; i += 60) { const d = climb({ family: ids[i], seed: 2 }, S, { foot, height: 2, detail: 0.2 }); assert.ok(whole(d) && look(S, d).inside === 0, ids[i]) }
  assert.equal(climb({ seed: 1 }, S, { foot: [0, 0, 40] }), null); assert.equal(climb({ seed: 1 }, { position: [] }), null)
  assert.ok(climb({ family: 'wallvine', seed: 1 }, S, { foot: [0, 0, -0.05], detail: 0.05 })) // a foot set a little inside the stone finds its way out
  const G = climbSurface([surface, quads([[[-9, 0, 9], [9, 0, 9], [9, 0, -9], [-9, 0, -9]]])]); assert.ok(climb({ family: 'wallvine', seed: 1 }, G, { foot: [0, 0, -0.02], detail: 0.05 }).max[1] > 1.2) // the same with the ground there too
  assert.ok(climb({ family: 'wallvine', seed: 1 }, S, { foot: [0, 0, 0.4], detail: 0.05 }).max[1] > 1.2) // and one beside the wall reaches it
})

test('held stems stand still in the wind and under a hand, free ends and leaves move, and it grows up the wall', () => {
  const [surface, foot] = SHAPES['flat wall'], d = climb({ family: 'crophops', seed: 3, genes: { breath: 0, throb: 0, shy: 1 } }, surface, { foot, height: 2.3, detail: 0.2 }), rest = d.position, move = (P, Q = rest) => i => Math.hypot(P[i * 3] - Q[i * 3], P[i * 3 + 1] - Q[i * 3 + 1], P[i * 3 + 2] - Q[i * 3 + 2])
  const wind = move(pose(d, { time: 2.3 })), touched = pose(d, { time: 0.6, touch: { at: [0, 1, 0.1], began: 0, feel: 0.7 } }), hand = move(touched), shrunk = move(touched, pose(d, { time: 0.6 })); let still = 0, loose = 0, leaf = 0, flinch = 0
  for (let i = 0; i < d.count; i++) { const role = pivot(d, i).role, free = d.bind[i * 4] > 0; if (role === ROLE.STEM && !free && !d.bind[i * 4 + 2]) still = Math.max(still, wind(i), hand(i)); if (role === ROLE.STEM && free) loose = Math.max(loose, wind(i)); if (role === ROLE.LEAF) { leaf = Math.max(leaf, wind(i)); flinch = Math.max(flinch, shrunk(i)) } }
  assert.ok(still < 1e-3, `held stems moved ${still}`); assert.ok(loose > 0.004, `free ends ${loose}`); assert.ok(leaf > 0.002, `leaves ${leaf}`); assert.ok(flinch > 0.01, `flinch ${flinch}`)
  // How high it reaches at each age, by the parts that have opened: up, and up again.
  const tall = age => { const P = pose(d, { age }); let y = 0; for (let t = 0; t < d.index.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => d.index[t + k] * 3), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-5) y = Math.max(y, P[a + 1]) } return y }
  const y = [0.1, 0.25, 0.4, 1].map(tall); assert.ok(y[0] < y[1] && y[1] < y[2] && y[2] <= y[3] + 1e-3 && y[0] < y[3] * 0.5, y.join())
})

test('light has somewhere to run: every point of a stem knows its distance from the foot', () => {
  const [surface, foot] = SHAPES['flat wall'], d = climb({ family: 'wallvine', seed: 3 }, surface, { foot, height: 2.3, detail: 0.2 }); let lit = 0, low = 0, high = 0, n = 0
  for (let i = 0; i < d.count; i++) if (pivot(d, i).role === ROLE.STEM && !d.bind[i * 4]) { n++; lit += d.glow[i * 4 + 3] > 8; const y = d.position[i * 3 + 1], along = d.skin[i * 4 + 3]; if (y < 0.2) low = Math.max(low, along); if (y > 1.8) high = Math.max(high, along) }
  assert.ok(lit > n * 0.2); assert.ok(high > low + 60, `${low} ${high}`)
})

test('it exports as a GLB, takes a rig, and grows in a worker', async () => {
  const [surface, foot] = SHAPES['flat wall'], o = { foot, height: 1.6, detail: 0.05 }, d = climb({ family: 'spicepepper', seed: 3 }, surface, o); assert.ok(buildRig(d, { maxBones: 64 }).bones.length > 8)
  const glb = Buffer.from(await (await exportGLB(d, { frames: 4 })).arrayBuffer()); assert.equal(glb.toString('latin1', 0, 4), 'glTF'); assert.ok(glb.length > 20000)
  const w = new Worker(`const { parentPort, workerData: w } = require('worker_threads'); import(w.url).then(({ climb }) => parentPort.postMessage(climb({ family: 'spicepepper', seed: 3 }, w.surface, w.o)))`, { eval: true, workerData: { url: new URL('../src/climb.js', import.meta.url).href, surface, o } })
  const far = await new Promise((yes, no) => { w.once('message', yes); w.once('error', no) }); await w.terminate(); assert.deepEqual(far.position, d.position)
})

test('climbOn plants on meshes, groups, copies and our own trees', () => {
  const group = new THREE.Group(), wall = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 0.4)), posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 20), new THREE.MeshBasicMaterial(), 2); wall.position.set(0, 1.3, -2); wall.rotation.y = 0.5; group.add(wall, posts); group.position.x = 5
  posts.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 1.2, 1)); posts.setMatrixAt(1, new THREE.Matrix4().makeTranslation(2, 1.2, 1)); group.updateMatrixWorld(true)
  const ray = new THREE.Raycaster(new THREE.Vector3(5, 0.3, 0), new THREE.Vector3(0, 0, -1)), hit = ray.intersectObject(wall)[0], vine = climbOn(group, { genome: { family: 'wallvine', seed: 2 }, hit, height: 2, detail: 0.2 })
  assert.ok(vine.isMesh && vine.position.distanceTo(hit.point) < 1e-9); const S = climbSurface(surfaceOf(group)); assert.equal(look(S, { climb: vine.userData.climb }).inside, 0); setAge(vine, 0.5); assert.equal(vine.userData.plant.age, 0.5)
  group.add(vine); assert.equal(surfaceOf(group).length, 3) // the wall and two posts: a vine is not something to climb
  const post = climbOn(group, { genome: { family: 'skyvine', seed: 2 }, foot: new THREE.Vector3(7.2, 0.05, 1), height: 2, detail: 0.05 }); assert.ok(post.userData.climb.stems.some(s => s.points.some(p => p[1] > 1.2)))
  const lod = climbOn(group, { genome: { family: 'ruinvine', seed: 2 }, hit, height: 1.5, lod: true }); assert.ok(lod.isLOD && lod.levels.length === 3)
  assert.equal(climbOn(group, { foot: [50, 0, 0] }), null); assert.throws(() => climbOn(group, {}), /foot/)
})
