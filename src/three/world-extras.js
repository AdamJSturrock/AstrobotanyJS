// What makes a world busy: water that falls, shells the tide has left, what plants let go into the air, and a door to the next world.
import * as THREE from 'three/webgpu'
import { cameraPosition, mix, positionWorld, smoothstep, texture, uv, vec2, vec3 } from 'three/tsl'
import { smooth } from '../core/math.js'
import { releaseOf } from '../fx/index.js'
import { speciesOf } from '../planet.js'
import { noise2, rand2 } from '../world/noise2.js'
import { createEffects } from './fx.js'
import { createPortal } from './magic.js'
import { createPlant } from './plant.js'
import { noiseMaps } from './world-air.js'

const col = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b) }
/** Every waterfall of a world in one mesh: a sheet that leaves the lip, falls free where it can and runs down the rock where it cannot; and the spray at its foot. */
export function createFalls(plan, air) {
  const L = plan.climate.liquid, group = new THREE.Group(); group.name = 'waterfalls'; if (!L || !plan.falls.length) return { group, dispose() {} }
  const P = [], U = [], I = [], feet = []
  for (const f of plan.falls) {
    const [dx, dz] = f.dir, drop = f.top - f.low, long = 5 + drop * 1.25, rows = 18, across = 12, base = P.length / 3, wide = f.w * 1.9
    for (let j = 0; j <= rows; j++) { const s = -2 + (long + 2) * j / rows, t = Math.max(0, s) / 2.6, free = f.top + 0.06 - 4.9 * t * t
      for (let i = 0; i <= across; i++) { const v = i / across - 0.5, x = f.x + dx * s - dz * v * wide, z = f.z + dz * s + dx * v * wide, rock = plan.height(x, z), y = Math.min(f.top + 0.08, Math.max(f.low + 0.05, free, rock + 0.18 + 0.12 * noise2(x * 0.9, z * 0.9, 3))); P.push(x, y, z); U.push(i / across, (s + 2 + (f.top - y) * 1.4) / 7) } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) { const a = base + j * (across + 1) + i, b = a + 1, c = a + across + 1, d = c + 1; I.push(a, c, b, b, c, d) }
    feet.push([f.x + dx * (1.6 + drop * 0.5), f.low, f.z + dz * (1.6 + drop * 0.5), Math.min(9, 1.6 + drop * 0.75 + f.w * 0.3)])
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere()
  const { soft } = noiseMaps(), u = air.uniforms, lit = u.sunColor.mul(u.light).mul(0.7).add(mix(u.zenith, u.horizon, 0.7).mul(0.8)).add(0.02), hot = L.kind === 'lava', t = u.time.mul(L.frozen ? 0 : hot ? 0.12 : 1), q = uv()
  const m = new THREE.MeshBasicNodeMaterial({ transparent: !hot, side: THREE.DoubleSide, depthWrite: hot }), a = texture(soft, vec2(q.x.mul(0.9), q.y.mul(0.35).sub(t.mul(0.42)))), b = texture(soft, vec2(q.x.mul(2.3).add(0.3), q.y.mul(0.8).sub(t.mul(0.75)))), thread = a.y.mul(0.6).add(b.x.mul(0.5)).toVar(), side = smoothstep(0, 0.2, q.x.add(b.y.sub(0.5).mul(0.34))).mul(smoothstep(1, 0.8, q.x.add(a.x.sub(0.5).mul(0.34))))
  m.colorNode = hot ? mix(col('#2a0d06'), col(L.color).mul(1.5), smoothstep(0.35, 0.6, thread)) : mix(col(L.color).mul(0.85), col(L.foam).mul(0.92), smoothstep(0.42, 0.7, thread).mul(0.8).add(0.05)).mul(lit).add(col(L.glowColor).mul(L.glow * 0.4).mul(u.day.oneMinus())); if (!hot) m.opacityNode = side.mul(smoothstep(0.12, 0.6, thread).mul(0.6).add(0.38)).mul(smoothstep(0, 0.12, q.y))
  if (hot) m.maskNode = side.greaterThan(0.35) // melt leaves the lip in tongues, not as a wall
  const sheet = new THREE.Mesh(g, m); sheet.name = 'waterfalls'; sheet.renderOrder = 6; group.add(sheet); const mist = []
  if (!hot && !L.frozen) { const s = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), p = uv().sub(0.5), near = positionWorld.sub(cameraPosition).length(); s.colorNode = mix(col(L.foam), u.horizon, 0.45).mul(lit); s.opacityNode = smoothstep(0.5, 0.05, p.length()).mul(texture(soft, p.mul(0.35).sub(vec2(0, t.mul(0.06)))).x.mul(1.1).add(0.1)).mul(0.34).mul(smoothstep(1.5, 9, near)); for (const [x, y, z, r] of feet) for (const k of [0, 1]) { const o = new THREE.Sprite(s); o.position.set(x + k * 0.8, y + r * (0.22 + k * 0.28), z - k * 0.8); o.scale.set(r * (2 - k * 0.5), r * (1.1 + k * 0.4), 1); o.renderOrder = 7; o.name = 'spray'; group.add(o); mist.push(o) } }
  return { group, triangles: I.length / 3, dispose() { g.dispose(); m.dispose(); mist[0]?.material.dispose(); group.removeFromParent() } }
}

/** Shells along the shores near you, in drifts where the last wave stopped. crowd: how the world draws many copies of a mesh; ask: its crew. */
export function createBeach(plan, { crowd, ask, reach = 15 }) {
  const L = plan.climate.liquid, group = new THREE.Group(), all = ['shfan', 'shsteeple', 'shcowrie', 'shstack', 'shtidebowl', 'shsun', 'shnautilus', 'shurchin', 'shtusk', 'shbraid', 'shconch', 'shwing']; group.name = 'shells'
  if (!L || L.soft || L.kind === 'lava' || L.frozen || plan.land.sky) return null
  const S = plan.land.seed, kinds = [0, 1, 2].map(i => all[(S + i * 5) % all.length]), many = kinds.map(() => null), rows = kinds.map(() => []), last = { x: 1e9, z: 1e9 }; let gone = false
  kinds.forEach((family, i) => ask({ job: 'shell', genome: speciesOf(plan.world, `shell:${plan.seed}:${i}`, { family }), size: 0.1 }).then(d => { if (gone) return; many[i] = crowd(d, 160); many[i].mesh.name = `${family} on the beach`; group.add(many[i].mesh); last.x = 1e9 }, () => {}))
  function update(camera) {
    const { x, z } = camera.position; if (Math.hypot(x - last.x, z - last.z) < 1.2 || !many.some(Boolean)) return; last.x = x; last.z = z; for (const r of rows) r.length = 0
    const C = 0.55, R = Math.ceil(reach / C), I = Math.floor(x / C), J = Math.floor(z / C)
    if (plan.land.inside(x, z) && plan.land.grid(plan.land.shore, x, z) < reach + 8) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
      const i = I + a, j = J + b, v = rand2(i, j, S + 900); if (v > 0.34) continue; const X = (i + rand2(i, j, S + 901)) * C, Z = (j + rand2(i, j, S + 902)) * C, d = Math.hypot(X - x, Z - z); if (d > reach) continue
      const l = plan.water(X, Z); if (l === null) continue; const h = plan.height(X, Z), over = h - l; if (over < -0.06 || over > 0.55) continue; if (v > 0.34 * smooth(-0.1, 0.35, noise2(X / 2.4, Z / 2.4, S + 9)) * smooth(0.55, 0.12, over)) continue
      const k = i * 7 + j * 3, yaw = rand2(i, j, S + 903) * 6.28; rows[((k % 3) + 3) % 3].push([X, h - 0.008, Z, (0.45 + 1.4 * rand2(i, j, S + 904) ** 2.5) * smooth(reach, reach * 0.75, d), yaw])
    }
    many.forEach((c, i) => { if (!c) return; const A = c.rows.array, n = Math.min(c.room, rows[i].length); for (let k = 0; k < n; k++) { const [X, Y, Z, s, w] = rows[i][k]; A.set([X, Y, Z, s, 0, Math.sin(w / 2), 0, Math.cos(w / 2)], k * 8) } c.mesh.geometry.instanceCount = n; c.mesh.visible = n > 0; c.rows.clearUpdateRanges(); c.rows.addUpdateRange(0, n * 8); c.rows.needsUpdate = true; c.count = n })
  }
  return { group, update, stats: () => many.reduce((s, c) => s + (c?.count ?? 0) * (c?.triangles ?? 0), 0), dispose() { gone = true; for (const c of many) c?.dispose(); group.removeFromParent() } }
}

/** What the plants near you let go: spores, embers, scent, drips. The effects library follows a few stand-ins, moved to the nearest plants that give something off. */
export function createLifeInAir(plan, life, { quality = 'low', most = 8, reach = 24 } = {}) {
  const fx = createEffects([], { quality, reach, weather: { gravity: plan.planet.gravity ?? 1, ground: plan.height } }), gives = new Map(), held = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let wait = 0
  const can = k => { let g = gives.get(k); if (g === undefined) gives.set(k, g = releaseOf(k.s.genome).length > 0); return g }
  function update(camera, dt) {
    wait -= dt; if (wait > 0) return; wait = 0.8; const near = life.nearest(can, camera.position.x, camera.position.z, reach, most), keep = new Set(near.map(n => n.key))
    for (const [key, mesh] of held) if (!keep.has(key)) { fx.remove(mesh); mesh.geometry.dispose(); held.delete(key) }
    const fresh = near.find(n => !held.has(n.key)); if (!fresh) return; if (near.some(n => n !== fresh && !held.has(n.key))) wait = 0.12 // one at a time: each costs a moment
    const W = fresh.row, s = W[4] * fresh.k.fix, mesh = createPlant(fresh.k.data); mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.matrixWorld.copy(M.compose(new THREE.Vector3(W[0], W[1], W[2]), Q.setFromAxisAngle(up, W[3]), new THREE.Vector3(s, s, s))); held.set(fresh.key, mesh); fx.add(mesh)
  }
  return { object: fx, update, dispose() { for (const m of held.values()) m.geometry.dispose(); fx.dispose() } }
}

/** The door of a world: a doorway tree on a trail. onEnter(seed) when somebody walks through it. */
export function createDoor(plan, { ask, onEnter, light = true }) {
  const d = plan.door, group = new THREE.Group(); group.name = 'door'; if (!d) return null; let portal = null, tree = null, asked = false, gone = false
  function update(renderer, scene, camera, dt) {
    const far = Math.hypot(camera.position.x - d.x, camera.position.z - d.z); if (!asked && far < 130) { asked = true; const genome = speciesOf(plan.world, `door:${plan.seed}`, { family: 'doorwaytree', height: 6.4 })
      ask({ job: 'plant', genome, detail: 0.35, near: 9000, middle: 900, great: 0 }).then(({ near }) => { if (gone) return; tree = createPlant(near); tree.position.set(d.x, d.y - 0.12, d.z); tree.rotation.y = Math.atan2(Math.cos(d.yaw), Math.sin(d.yaw)); group.add(tree); tree.updateMatrixWorld(true); portal = createPortal(tree, null, { light: light ? 1 : 0, motes: 40 }) }, () => {}) }
    if (group.visible = far < 170) for (const e of portal?.update(renderer, scene, camera, dt) ?? []) if (e.what === 'enter') onEnter(d.to, e)
  }
  return { group, update, get open() { return !!portal }, dispose() { gone = true; portal?.dispose(); tree?.geometry.dispose(); group.removeFromParent() } }
}
