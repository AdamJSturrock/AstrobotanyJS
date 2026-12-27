// A fruit under the knife, in a scene: any cut from a finger's stroke, set cuts from a button, halves that part, turn their faces to the
// eye and rock to rest, juice, and seeds that can be taken out. The planes come from slicer.js; the pieces from sliceFruit(), best in a worker.
//
//   const s = createSlicer(fruitOf(genome), { slice: sliceIn(worker) }); scene.add(s.group); await s.ready
//   s.cutLine([x0, y0], [x1, y1], camera)            pixels, or pass size: [w, h]      s.cut([nx, ny, nz, d])   a plane of the fruit's own frame
//   s.style('best' | 'half' | 'across' | 'wedge' | 'slices', camera)      s.reset()     s.update(dt) once a frame
//   s.on('cut', ({ at, normal, juice, glow, pieces }) => splash)          s.seedAt(raycaster) -> { n, at }      s.take(n)
import * as THREE from 'three/webgpu'
import { bestCut } from '../parts/harvest-table.js'
import { createPlant } from './plant.js'
import { crosses, measure, opening, planeInto, splitCuts, strokePlane } from './slicer.js'

/** slice(job) for createSlicer from a Worker running src/slice-worker.js. */
export function sliceIn(worker) {
  let id = 0; const jobs = new Map(); worker.addEventListener('message', ({ data }) => { const j = jobs.get(data.id); if (!j) return; jobs.delete(data.id); data.error ? j.no(new Error(data.error)) : j.ok(data.d) })
  worker.addEventListener('error', e => { for (const j of jobs.values()) j.no(new Error(e.message || 'The worker stopped')); jobs.clear() })
  return job => new Promise((ok, no) => { const n = ++id; jobs.set(n, { ok, no }); worker.postMessage({ ...job, id: n }) })
}
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), smooth = t => t * t * (3 - 2 * t)

/**
 * fruit: fruitOf(), seedOf(), a larder genome or { of: genome, want: 'fruit' | 'seed' }. slice(job) -> mesh data or a promise of it.
 * detail: how fine the first answer is; fine: what it is replaced with once things are still (0: never). most: pieces at most.
 * drops: false leaves the juice to you. physics: false leaves the pieces where they were cut: move pieces[i].object yourself.
 */
export function createSlicer(fruit, { slice, detail = 0.16, fine = 0.5, most = 8, drops = true, physics = true } = {}) {
  const group = new THREE.Group(), hooks = {}, tell = (k, e) => hooks[k]?.forEach(f => f(e)); let pieces = [], run = 0, points = null, whole = null, busy = 0, still = 0, size = 0.1, taken = [], gone = false, facts = null
  const want = extra => ({ fruit: { ...fruit, ...(taken.length ? { taken } : {}) }, cuts: [], detail, ...extra }), box = new THREE.Box3()
  const free = p => { group.remove(p.object); p.mesh.geometry.dispose() }
  function piece(d, cuts, from = null) {
    const mesh = createPlant(d), object = new THREE.Group(), centre = V(...d.piece.centre); mesh.position.copy(centre).negate(); mesh.userData.sliced = true; object.add(mesh); object.position.copy(from ? centre.clone().sub(from.centre).applyQuaternion(from.object.quaternion).add(from.object.position) : centre); if (from) object.quaternion.copy(from.object.quaternion)
    // A few points of its hull, to know when it touches the plate.
    const P = d.position, step = Math.max(1, Math.floor(d.count / 260)), hull = []; for (let i = 1; i < d.count; i += step) hull.push(P[i * 3] - centre.x, P[i * 3 + 1] - centre.y, P[i * 3 + 2] - centre.z)
    const p = { object, mesh, cuts, centre, hull, data: d.piece, detail, radius: Math.max(...hull.map((_, i) => i % 3 ? 0 : Math.hypot(hull[i], hull[i + 1], hull[i + 2]))), velocity: V(), t: 1e3, q0: object.quaternion.clone(), q1: object.quaternion.clone(), p0: object.position.clone(), p1: object.position.clone(), busy: false }
    group.add(object); return p
  }
  const swap = (p, d) => { const m = createPlant(d); m.position.copy(p.mesh.position); m.userData.sliced = true; p.object.remove(p.mesh); p.mesh.geometry.dispose(); p.object.add(m); p.mesh = m; p.data = d.piece }
  const lowest = (hull, q) => { let y = 1e9; const v = V(); for (let i = 0; i < hull.length; i += 3) y = Math.min(y, v.set(hull[i], hull[i + 1], hull[i + 2]).applyQuaternion(q).y); return y }
  async function start() {
    const mine = ++run; busy++; let d; try { d = await slice(want()) } finally { busy-- } if (mine !== run || gone) return api; pieces.forEach(free); facts = d.fruit ?? fruit; whole = d; box.set(V(...d.min), V(...d.max)); size = Math.max(...box.getSize(V()).toArray())
    api.best = bestCut(d.piece.inside); points = []; const step = Math.max(1, Math.floor(d.count / 500)); for (let i = 1; i < d.count; i += step) points.push(d.position[i * 3], d.position[i * 3 + 1], d.position[i * 3 + 2]); pieces = [piece(d, [])]; still = 0; tell('ready', api); return api
  }
  const frame = p => { p.object.updateMatrixWorld(true); const position = V(), quaternion = new THREE.Quaternion(), s = V(); p.object.matrixWorld.decompose(position, quaternion, s); return { position, quaternion, scale: s.x, pivot: p.centre.toArray() } }
  /** Cut one piece with a plane of its own frame. eye: which way the new faces should turn (world). */
  async function part(p, plane, eye) {
    if (p.busy || pieces.length >= most) return null; const lists = splitCuts(p.cuts, plane), share = lists.map(l => measure(points, l).share); if (Math.min(...share) < 0.012) return null
    p.busy = true; busy++; const mine = run; let two; try { two = await Promise.all(lists.map(cuts => slice(want({ cuts })))) } catch (e) { p.busy = false; throw e } finally { busy-- } if (mine !== run || gone) return null; if (two.some(d => d.piece.empty)) { p.busy = false; return null }
    const at = pieces.indexOf(p); if (at < 0) return null; const made = two.map((d, i) => piece(d, lists[i], p)); free(p); pieces.splice(at, 1, ...made); still = 0
    const n = V(...plane.slice(0, 3)).applyQuaternion(p.object.quaternion), look = eye ? eye.clone() : V(0.3, 0.4, 1).normalize()
    made.forEach((m, i) => { const side = n.clone().multiplyScalar(i ? -1 : 1); if (!physics) { m.velocity.copy(side).multiplyScalar(size); return } settle(m, side, look, made[1 - i]) }); if (physics) spread()
    const mid = made[0].object.position.clone().add(made[1].object.position).multiplyScalar(0.5), e = { at: group.localToWorld(mid.clone()).toArray(), normal: n.toArray(), juice: two[0].piece.juice, glow: two[0].piece.glow, flesh: two[0].piece.flesh, size: size * group.scale.x, fruit: facts, pieces: made }; if (drops) splash(mid, n, e); tell('cut', e); return made
  }
  /** Where a new half comes to rest: away from the cut, its face to the eye, on the plate. */
  function settle(m, side, eye) {
    const flat = V(side.x, 0, side.z), away = flat.lengthSq() > 0.02 ? flat.normalize() : V(side.y > 0 ? -0.8 : 0.8, 0, side.y > 0 ? -0.25 : 0.4).normalize(), o = opening(side.toArray(), eye.toArray(), 0.8), turn = new THREE.Quaternion().setFromAxisAngle(V(...o.axis), Math.min(o.angle, 1.9))
    m.q0.copy(m.object.quaternion); m.q1.copy(turn).multiply(m.object.quaternion); m.p0.copy(m.object.position); m.p1.copy(m.object.position).addScaledVector(away, m.radius * 0.62 + size * 0.03); m.t = 0; m.axis = V(-away.z, 0, away.x); m.p1.y = -lowest(m.hull, m.q1)
  }
  /** Nobody lies in anybody else: a few rounds of pushing apart, then the whole plate is centred. */
  function spread() {
    for (let k = 0; k < 14; k++) for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) { const a = pieces[i], b = pieces[j], d = V(b.p1.x - a.p1.x, 0, b.p1.z - a.p1.z), l = d.length() || 1e-6, need = (a.radius + b.radius) * 0.74; if (l < need) { d.multiplyScalar((need - l) / l / 2); if (l < 1e-5) d.set(need / 2, 0, 0); b.p1.add(d); a.p1.sub(d); a.t = Math.min(a.t, 0.25); b.t = Math.min(b.t, 0.25) } }
    const c = V(); pieces.forEach(p => c.add(p.p1)); c.divideScalar(pieces.length); for (const p of pieces) { p.p1.x -= c.x; p.p1.z -= c.z; if (p.t > 2) { p.t = 0.2; p.p0.copy(p.object.position); p.q0.copy(p.object.quaternion) } }
  }
  // Juice: drops that fly, fall and lie. One mesh.
  const N = 90, drop = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalNodeMaterial({ roughness: 0.12, clearcoat: 1 }), N), bits = Array.from({ length: N }, () => ({ p: V(0, -99, 0), v: V(), r: 0, life: 0 })), M = new THREE.Matrix4(); let next = 0, wet = false; for (let i = 0; i < N; i++) drop.setColorAt(i, new THREE.Color(1, 1, 1)); drop.frustumCulled = false; drop.count = 0; if (drops) group.add(drop)
  function splash(at, n, { juice, glow }) {
    const u = V().crossVectors(n, Math.abs(n.y) < 0.9 ? UP : V(1, 0, 0)).normalize(), w = V().crossVectors(n, u); drop.count = N; wet = true; const c = new THREE.Color().setRGB(...juice.map((v, i) => v * 0.7 + glow[i] * 0.5))
    for (let i = 0; i < 34; i++) { const b = bits[next], a = Math.random() * 6.283, k = Math.random() ** 0.5; b.p.copy(at).addScaledVector(u, Math.cos(a) * size * 0.4 * k).addScaledVector(w, Math.sin(a) * size * 0.4 * k); b.v.copy(b.p).sub(at).multiplyScalar(3.4).addScaledVector(n, (Math.random() - 0.5) * size * 2.6).add(V(0, size * (1.4 + Math.random() * 2.4), 0)); b.r = size * (0.007 + 0.02 * Math.random() ** 2); b.life = 5 + Math.random() * 3; drop.setColorAt(next, c); next = (next + 1) % N } drop.instanceColor.needsUpdate = true
  }
  function flow(dt) { if (!wet) return; wet = false; const g = size * 11; for (let i = 0; i < N; i++) { const b = bits[i]; if (b.life > 0) { wet = true; b.life -= dt; if (b.p.y > b.r * 0.3) { b.v.y -= g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.r * 0.3) { b.p.y = b.r * 0.3; b.v.set(0, 0, 0) } } const lying = b.p.y <= b.r * 0.31, s = b.r * Math.min(1, b.life), l = b.v.length() / size; M.makeScale(lying ? s * 1.9 : s * (1 - Math.min(0.4, l * 0.05)), lying ? s * 0.4 : s * (1 + Math.min(1.2, l * 0.16)), lying ? s * 1.9 : s * (1 - Math.min(0.4, l * 0.05))).setPosition(b.p) } else M.makeScale(0, 0, 0); drop.setMatrixAt(i, M) } drop.instanceMatrix.needsUpdate = true; if (!wet) drop.count = 0 }
  /** Once the pieces lie still, each is drawn finer, one at a time. */
  async function refine() { const p = pieces.find(p => p.detail < fine && !p.busy); if (!p || busy || !fine) return; const mine = run; busy++; p.detail = fine; try { const d = await slice(want({ cuts: p.cuts, detail: fine })); if (mine === run && !gone && pieces.includes(p) && !d.piece.empty) swap(p, d) } catch {} finally { busy-- } }
  const eyeOf = camera => { if (!camera) return null; const e = camera.getWorldPosition(V()).sub(group.getWorldPosition(V())).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize(); e.y = Math.max(e.y, 0.25); return e.normalize() }
  const api = {
    group, on(k, f) { (hooks[k] ??= []).push(f); return () => { hooks[k] = hooks[k].filter(g => g !== f) } }, get pieces() { return pieces }, get busy() { return busy > 0 }, get size() { return size }, get fruit() { return facts ?? fruit }, get whole() { return whole }, get taken() { return taken },
    /** Every piece the plane meets, a plane of the whole fruit's frame. */ async cut(plane, camera = null) { const eye = eyeOf(camera); return (await Promise.all([...pieces].map(p => part(p, plane, eye)))).filter(Boolean).flat() },
    /** A stroke across the screen: cuts each piece it really crosses. a, b in pixels of a canvas of `on` = [w, h]. */
    async cutLine(a, b, camera, on = [innerWidth, innerHeight]) {
      camera.updateMatrixWorld(); const plane = strokePlane(camera, a, b, on); if (!plane) return []; const eye = eyeOf(camera), hits = pieces.filter(p => { const c = p.object.getWorldPosition(V()), far = c.distanceTo(camera.getWorldPosition(V())), r = p.radius * p.object.getWorldScale(V()).x * camera.projectionMatrix.elements[5] / far * on[1] / 2, s = c.project(camera); return crosses(a, b, [(s.x + 1) / 2 * on[0], (1 - s.y) / 2 * on[1]], r) > 0.22 })
      return (await Promise.all(hits.map(p => part(p, planeInto(plane, frame(p)), eye)))).filter(Boolean).flat() },
    /** A set cut of the whole fruit. best: the name of the cut that shows this inside best (bestCut(inside)). */
    async style(name, camera = null) {
      if (pieces.length !== 1 || pieces[0].cuts.length) await api.reset(); if (!whole) return []; if (name === 'best') name = api.best; const c = box.getCenter(V()), h = box.max.y - box.min.y, e = eyeOf(camera) ?? V(0.3, 0, 1), side = V(e.z, 0, -e.x).normalize(), at = (n, p) => [n.x, n.y, n.z, n.dot(p) + size * 1e-3], o = V(...whole.piece.middle)
      const ax = whole.piece.axes, up = ax ? V(...ax.y) : UP, cross = up.clone(), down = V().crossVectors(up, V().crossVectors(side, up)).normalize(), length = (() => { let a = 1e9, b = -1e9; for (let i = 0; i < points.length; i += 3) { const t = up.dot(V(points[i], points[i + 1], points[i + 2])); a = Math.min(a, t); b = Math.max(b, t) } return [a, b] })()
      const face = V().crossVectors(up, down).normalize()
      if (name === 'half') return api.cut(at(face.lengthSq() ? face : side, o), camera); if (name === 'across') return api.cut(at(cross, o), camera); if (name === 'wedge') { await api.cut(at(face, o), camera); return api.cutPiece(pieces[0], at(down, o), camera) }
      if (name === 'slices') { const [a, b] = length; for (const k of [0.5, 0.26, 0.74]) { const y = a + (b - a) * k; await api.cut([cross.x, cross.y, cross.z, y], camera) } return pieces } return [] },
    cutPiece: (p, plane, camera = null) => part(p, plane, eyeOf(camera)), best: 'half',
    /** Whole again: the pieces slide back together, then are one. */
    async reset() { if (pieces.length > 1 && physics) { for (const p of pieces) { p.p0.copy(p.object.position); p.q0.copy(p.object.quaternion); p.p1.copy(p.centre); p.q1.identity(); p.t = 0; p.home = true } await new Promise(ok => { const t0 = performance.now(), wait = () => gone || pieces.every(p => p.t > 0.55) || performance.now() - t0 > 1500 ? ok() : setTimeout(wait, 30); wait() }) } return start() },
    /** The seed under a ray: { n, at (world), r } or null. */
    seedAt(ray) { let best = null; for (const p of pieces) { p.object.updateMatrixWorld(true); const s = p.object.getWorldScale(V()).x; for (const q of p.data.seeds ?? []) { const w = p.mesh.localToWorld(V(...q.at)), r = Math.max(q.r * s * 1.25, size * s * 0.03), d = ray.ray.distanceToPoint(w), far = w.distanceTo(ray.ray.origin); if (d < r && (!best || far < best.far - r)) best = { n: q.n, at: w, r: q.r * s, far, piece: p } } } if (!best) return null
      const wall = ray.intersectObjects(pieces.filter(p => p !== best.piece).map(p => p.mesh), false)[0]; return wall && wall.distance < best.far - best.r * 2.2 ? null : best },
    /** Take a seed out: its socket stays empty in every piece. */ async take(n) { if (taken.includes(n)) return; taken = [...taken, n]; const mine = run; await Promise.all(pieces.filter(p => p.data.seeds?.some(s => s.n === n)).map(async p => { const d = await slice(want({ cuts: p.cuts, detail: p.detail })); if (mine === run && pieces.includes(p)) swap(p, d) })) },
    update(dt) {
      let rest = true; if (physics) for (const p of pieces) { if (p.t > 2.4) continue; rest = false; p.t += dt; const k = smooth(Math.min(1, p.t / (p.home ? 0.5 : 0.62))), o = p.object, rock = p.home ? 0 : Math.exp(-3.2 * p.t) * Math.sin(p.t * 10.5) * 0.34 * k; o.quaternion.slerpQuaternions(p.q0, p.q1, k); if (p.axis && rock) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(p.axis, rock)); o.position.lerpVectors(p.p0, p.p1, k); if (!p.home) { const y = -lowest(p.hull, o.quaternion); o.position.y = Math.max(y, p.p0.y + (y - p.p0.y) * smooth(Math.min(1, p.t / 0.42)) + Math.sin(Math.PI * Math.min(1, p.t / 0.42)) * size * 0.05) } }
      flow(Math.min(dt, 0.05)); still = rest && !busy ? still + dt : 0; if (still > 0.25) { still = 0; refine() } return !rest || wet },
    dispose() { gone = true; run++; pieces.forEach(free); pieces = []; drop.geometry.dispose(); drop.material.dispose(); group.removeFromParent() },
  }
  api.ready = start(); return api
}
