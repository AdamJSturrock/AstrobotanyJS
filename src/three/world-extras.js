// What makes a world busy: water that falls, shells the tide has left, what plants let go into the air, and a door to the next world.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, mix, positionWorld, smoothstep, texture, uv, vec2, vec3 } from 'three/tsl'
import { smooth } from '../core/math.js'
import { releaseOf } from '../fx/index.js'
import { speciesOf } from '../planet.js'
import { boulderMesh, joinMeshes } from '../world/marks.js'
import { noise2, rand2 } from '../world/noise2.js'
import { createEffects } from './fx.js'
import { createPortal } from './magic.js'
import { createPlant } from './plant.js'
import { noiseMaps } from './world-air.js'

const col = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b) }
/**
 * Waterfalls. No sheet is a wall: the lip is a horseshoe eaten back into the rock, the water leaves it in strands of different width that start at different
 * places, fall at different speeds and part round boulders, and blocks stand at its sides and in its foot. stone: the land's material, for the blocks.
 */
export function createFalls(plan, air, stone = null) {
  const L = plan.climate.liquid, group = new THREE.Group(); group.name = 'waterfalls'; if (!L || !plan.falls.length) return { group, dispose() {} }
  const P = [], U = [], K = [], I = [], feet = [], rocks = [], look = { green: plan.climate.lush * 0.7, snow: plan.climate.snow, crack: plan.climate.glowing * 0.7 }
  plan.falls.forEach((f, n) => {
    const [dx, dz] = f.dir, drop = f.top - f.low, r = k => rand2(n, k, plan.land.seed + 990), wide = Math.max(3, f.w * 2), many = Math.max(3, Math.min(9, Math.round(wide / 1.5))), on = (s, v) => [f.x + dx * s - dz * v, f.z + dz * s + dx * v]
    for (let q = 0; q < many; q++) {
      const v0 = (q + 0.5) / many - 0.5, bow = 1 - (v0 * 2) ** 2, start = -1.2 - 2.6 * bow * r(q * 7) - 1.1 * r(q * 7 + 1), speed = 1.5 + 1.8 * r(q * 7 + 2), half = wide / many * (0.34 + 0.4 * r(q * 7 + 3)), ledge = r(q * 7 + 4) < 0.45 ? 0.3 + 0.4 * r(q * 7 + 5) : 2, rows = 16, across = 3, base = P.length / 3, fall = Math.sqrt(drop / 4.9), seed = r(q * 7 + 6)
      for (let j = 0; j <= rows; j++) {
        // t: time since it left the lip. A strand may strike a ledge part way down, spread there, and go on from it.
        const u = j / rows, t = Math.max(0, u * 1.12 - 0.12) * fall, hit = t / fall > ledge, kick = hit ? 0.55 : 0, s = start + 1.3 * Math.min(1, u / 0.1) + speed * t + kick, free = f.top + 0.07 - 4.9 * t * t, w = half * (1 + (hit ? 0.55 : 0) + 0.5 * u * u) * (0.8 + 0.3 * noise2(q * 3.1, u * 5, 5)), mid = v0 * wide + 0.35 * noise2(q * 2.3 + 9, u * 3.2, 6)
        for (let i = 0; i <= across; i++) { const e = i / across - 0.5, [x, z] = on(s + 0.25 * (1 - (e * 2) ** 2), mid + e * 2 * w); P.push(x, Math.max(f.low + 0.04, free), z); U.push(e + 0.5, u * (1 + drop * 0.22)); K.push(seed, u) }
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) { const a = base + j * (across + 1) + i, b = a + 1, c = a + across + 1, d = c + 1; I.push(a, c, b, b, c, d) }
    }
    const reach = -1 + 2.2 * Math.sqrt(drop / 4.9); feet.push([...on(reach, 0), f.low, Math.min(8, 1.4 + drop * 0.55 + f.w * 0.25)])
    // Blocks: a pillar of rock on each side of the lip, one or two that split it, and rubble in the pool.
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { const R = (0.32 + 0.3 * r(40 + k * 5 + side)) * Math.min(4.5, 1 + drop * 0.4), [x, z] = on(-1.8 + k * 1.5 + r(50 + k), side * (wide * 0.5 + R * (0.35 + 0.35 * k))), y = f.low + drop * [0.82, 0.5, 0.1][k]; rocks.push(boulderMesh(x, y, z, R * 1.25, drop * [0.42, 0.4, 0.3][k] + R * 0.6, { seed: n * 31 + k * 7 + side, ...look })) }
    for (let k = 0; k < 5; k++) { const R = 0.35 + 0.9 * r(60 + k) ** 2, [x, z] = on(reach + 1.8 * (r(70 + k) - 0.35), (r(80 + k) - 0.5) * wide * 1.1); rocks.push(boulderMesh(x, f.low - R * 0.15, z, R, R * 0.8, { seed: n * 37 + k, ...look })) }
    if (many > 4) { const [x, z] = on(-1.1, wide * (r(90) - 0.5) * 0.4), R = wide * 0.11 + 0.35; rocks.push(boulderMesh(x, f.top - R * 0.5, z, R, R * 1.5, { seed: n * 41, ...look })) }
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('strand', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeBoundingSphere()
  const { soft } = noiseMaps(), u = air.uniforms, lit = u.sunColor.mul(u.light).mul(0.7).add(mix(u.zenith, u.horizon, 0.7).mul(0.8)).add(0.02), hot = L.kind === 'lava', t = u.time.mul(L.frozen ? 0 : hot ? 0.1 : 1), q = uv(), k = attribute('strand', 'vec2')
  const m = new THREE.MeshBasicNodeMaterial({ transparent: !hot, side: THREE.DoubleSide, depthWrite: hot }), a = texture(soft, vec2(q.x.mul(0.33).add(k.x.mul(7)), q.y.mul(0.3).sub(t.mul(0.5)))).toVar(), b = texture(soft, vec2(q.x.mul(0.8).add(k.x.mul(3)), q.y.mul(0.7).sub(t.mul(0.85)))).toVar(), thread = a.y.mul(0.6).add(b.x.mul(0.5)).toVar()
  // Whole at the lip, torn into threads and drops as it goes: the edges eat inwards and holes open.
  const edge = q.x.sub(0.5).abs().mul(2), body = smoothstep(1, 0.45, edge.add(thread.sub(0.5).mul(0.9))).mul(smoothstep(k.y.mul(0.5).add(0.08), k.y.mul(0.5).add(0.3), thread.add(0.12))).toVar()
  m.colorNode = hot ? mix(col('#2a0d06'), col(L.color).mul(1.35), smoothstep(0.36, 0.58, thread)) : mix(col(L.color).mul(0.9), col(L.foam).mul(0.95), smoothstep(0.4, 0.66, thread.add(k.y.mul(0.16))).mul(0.85)).mul(lit).add(col(L.glowColor).mul(L.glow * 0.4).mul(u.day.oneMinus()))
  if (hot) m.maskNode = body.mul(smoothstep(0, 0.12, k.y.add(thread.sub(0.5).mul(0.12)))).greaterThan(0.3); else m.opacityNode = body.mul(0.88).mul(smoothstep(0.02, 0.2, k.y.add(thread.sub(0.5).mul(0.2)))) // no strand begins with a straight edge
  const sheet = new THREE.Mesh(g, m); sheet.name = 'waterfalls'; sheet.renderOrder = 6; group.add(sheet); const mist = []
  let blocks = null; if (stone) { const d = joinMeshes(rocks), e = new THREE.BufferGeometry(); for (const [name, size, norm] of [['position', 3], ['normal', 3], ['ground', 4, true], ['extra', 4, true]]) e.setAttribute(name, new THREE.BufferAttribute(d[name], size, norm)); e.setIndex(new THREE.BufferAttribute(d.index, 1)); e.computeBoundingSphere(); blocks = new THREE.Mesh(e, stone); blocks.name = 'fallen blocks'; blocks.castShadow = blocks.receiveShadow = true; group.add(blocks) }
  if (!hot && !L.frozen) { const s = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), p = uv().sub(0.5), near = positionWorld.sub(cameraPosition).length(); s.colorNode = mix(col(L.foam), u.horizon, 0.45).mul(lit); s.opacityNode = smoothstep(0.5, 0.05, p.length()).mul(texture(soft, p.mul(0.35).sub(vec2(0, t.mul(0.06)))).x.mul(1.1).add(0.1)).mul(0.3).mul(smoothstep(1.5, 9, near)); for (const [x, z, y, r] of feet) for (const k of [0, 1]) { const o = new THREE.Sprite(s); o.position.set(x + k * 0.8, y + r * (0.2 + k * 0.26), z - k * 0.8); o.scale.set(r * (2 - k * 0.5), r * (1 + k * 0.4), 1); o.renderOrder = 7; o.name = 'spray'; group.add(o); mist.push(o) } }
  return { group, triangles: I.length / 3 + (blocks?.geometry.index.count ?? 0) / 3, dispose() { g.dispose(); m.dispose(); blocks?.geometry.dispose(); mist[0]?.material.dispose(); group.removeFromParent() } }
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
