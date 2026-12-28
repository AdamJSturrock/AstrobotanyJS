// Dishes in three.js: every part of a dish a mesh of its own, broth with a depth to look into, soft steam, and the light a cook would hang
// over the table. The food itself is src/kitchen/ (plain data, no three.js).
//   const dish = createDish(growDish(seed)); scene.add(dish)      dish.userData.dish: the recipe. src/kitchen/worker.js cooks off the main thread
//   dish.children[i].userData.part: { id, name, slot, item, step }      dishLight(scene, renderer, recipe) hangs the lights and the room
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, color, cos, float, floor, Fn, fract, Loop, max, mix, mx_noise_float, positionGeometry, positionWorld, screenUV, sin, smoothstep, time, transformNormalToView, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { dishParts } from '../kitchen/parts.js'
import { SCHEMES } from '../kitchen/scheme.js'
import { world } from './material.js'
import { createPlant } from './plant.js'

const C = c => new THREE.Color(...c), hash = p => fract(sin(p.x.mul(127.1).add(p.y.mul(311.7))).mul(43758.5453)), hash2 = p => vec2(hash(p), hash(p.add(17.3)))
/**
 * Broth: you look through a wet skin with small waves on it, into cloud that hangs at its own depth and slides against the surface as you
 * move, down to the dark. Eyes of oil float on top, each a lens with a bright rim. One material, no extra pass.
 */
export function brothMaterial({ c, deep, glow, oil }) {
  const m = new THREE.MeshPhysicalNodeMaterial({ transparent: true, depthWrite: true, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }), p = attribute('lie', 'vec2').mul(60), eye = cameraPosition.sub(positionWorld).normalize(), slide = eye.xz.div(eye.y.max(0.25)).negate()
  const wave = q => mx_noise_float(vec3(q.mul(0.55), time.mul(0.12))).mul(0.6).add(mx_noise_float(vec3(q.mul(1.7), time.mul(0.2))).mul(0.25)), e = 0.12, w0 = wave(p), nx = wave(p.add(vec2(e, 0))).sub(w0).div(e), nz = wave(p.add(vec2(0, e))).sub(w0).div(e)
  const eyes = Fn(() => { const best = vec3(0).toVar(); for (const [scale, k] of [[0.95, 1], [2.3, 0.55]]) { const q = p.mul(scale).add(k * 7), i = floor(q); Loop({ start: -1, end: 1, condition: '<=' }, { start: -1, end: 1, condition: '<=', name: 'j' }, ({ i: a, j: b }) => { const cell = i.add(vec2(float(a), float(b))), h = hash2(cell), at = cell.add(0.5).add(h.sub(0.5).mul(0.7)).add(vec2(sin(time.mul(0.2).add(h.x.mul(9))), cos(time.mul(0.17).add(h.y.mul(9)))).mul(0.07)), r = h.x.mul(h.y).mul(0.62).add(0.04), d = q.sub(at).length().div(r), inn = smoothstep(1, 0.93, d), rim = smoothstep(0.7, 0.97, d).mul(inn), on = smoothstep(0.35, 0.4, h.y); best.assign(max(best, vec3(inn, rim, d.min(1)).mul(on))) }) } return best })()
  const murk = (off, f, s) => mx_noise_float(vec3(p.add(slide.mul(off)).mul(f), time.mul(0.05).add(s))).mul(0.5).add(0.5), cloud = smoothstep(0.35, 0.85, murk(1.1, 0.5, 0)).mul(0.65).add(smoothstep(0.45, 0.8, murk(2.4, 1.1, 5)).mul(0.35)), flat = eye.y.clamp(0, 1)
  const body = mix(color(C(deep)), color(C(c)), cloud.mul(0.8).add(0.1)), lens = eyes.x, ring = eyes.y
  m.colorNode = mix(body, color(C(oil)), lens.mul(0.35).add(ring.mul(0.55))); m.opacityNode = mix(float(0.93), float(0.62), flat).add(cloud.mul(0.2)).add(ring.mul(0.2)).clamp(0, 0.97)
  m.emissiveNode = color(C(glow)).mul(cloud.mul(0.1).add(ring.mul(0.28)).add(lens.mul(0.05))); m.normalNode = transformNormalToView(vec3(nx.mul(-0.16), 1, nz.mul(-0.16)).normalize()); return m
}
function broth({ level, R, shore, ...look }) { const n = 96, rows = 14, pos = [], flat = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = R * j / rows * (shore?.[i] ?? 1), k = Math.max(0, (j / rows - 0.93) / 0.07); pos.push(Math.cos(a) * q, level + 0.0013 * k * k, Math.sin(a) * q); flat.push(Math.cos(a) * q, Math.sin(a) * q) } for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, b + n, a, b + n, a + n) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lie', new THREE.Float32BufferAttribute(flat, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, brothMaterial(look)); m.receiveShadow = true; m.renderOrder = 1; m.name = 'broth'; return m }

/** Steam: soft puffs on cards that face you. They rise, widen, wind about each other and thin out to nothing. All in the shader. */
export function createSteam(list, { puffs = 9 } = {}) {
  const N = list.length * puffs, g = new THREE.InstancedBufferGeometry(), at = new Float32Array(N * 4), own = new Float32Array(N * 4), q = new THREE.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); list.forEach((s, i) => { for (let k = 0; k < puffs; k++) { const j = i * puffs + k; at.set([...s.p, s.h], j * 4); own.set([k / puffs + ((i * 0.618) % 1) / puffs, (j * 0.7548) % 1, s.strength, i], j * 4) } }); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4)); g.instanceCount = N
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, fog: false }), a = attribute('at', 'vec4'), o = attribute('own', 'vec4'), t = fract(o.x.add(time.mul(0.085))), h = a.w, wind = o.w.mul(2.1), sway = vec3(sin(t.mul(5.2).add(wind).sub(time.mul(0.25))), 0, cos(t.mul(4.1).add(wind.mul(1.7)).sub(time.mul(0.2)))).mul(h.mul(0.17)).mul(t.mul(t).add(0.05)), size = h.mul(mix(0.12, 0.62, t))
  const camR = uniform(new THREE.Vector3(1, 0, 0)), camU = uniform(new THREE.Vector3(0, 1, 0)), mid = a.xyz.add(vec3(0, 1, 0).mul(h.mul(t))).add(sway); m.positionNode = mid.add(camR.mul(positionGeometry.x.mul(size))).add(camU.mul(positionGeometry.y.mul(size.mul(1.45))))
  const u = uv().sub(0.5).mul(2), swirl = mx_noise_float(vec3(uv().mul(vec2(2.2, 1.6)).add(o.y.mul(19)), t.mul(2.2).add(o.y.mul(7)))).mul(0.5).add(mx_noise_float(vec3(uv().mul(5.2).add(o.y.mul(31)), t.mul(3))).mul(0.25)).add(0.5), disc = smoothstep(1, 0.05, u.length().add(swirl.sub(0.5).mul(0.35))), life = smoothstep(0, 0.16, t).mul(smoothstep(1, 0.4, t))
  m.colorNode = color(C(list[0].tint.map(v => Math.min(1, v * 0.55 + 0.4)))); m.opacityNode = disc.mul(smoothstep(0.3, 0.85, swirl)).mul(life).mul(o.z).mul(0.2)
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'steam'; const inv = new THREE.Quaternion(); mesh.onBeforeRender = (r, s, cam) => { mesh.getWorldQuaternion(inv).invert(); camR.value.set(1, 0, 0).applyQuaternion(cam.quaternion).applyQuaternion(inv); camU.value.set(0, 1, 0).applyQuaternion(cam.quaternion).applyQuaternion(inv) }; return mesh
}
/** A dish: a group with one child a part. d: what growDish() gave, here or in a worker. */
export function createDish(d, { steam = true } = {}) {
  if (!d?.parts) throw new Error('createDish() takes a grown dish: createDish(growDish(12))')
  world.detail.value = 0.22 // food is smooth: the pores and speckles of living skin stay faint
  const group = new THREE.Group(); group.name = d.dish.name; if (d.vesselData) { const v = createPlant(d.vesselData); v.userData.part = d.parts.find(q => q.id === 'vessel') ?? null; v.frustumCulled = false; group.add(v) }
  for (const q of dishParts(d)) { if (q.part.standin) continue; const mesh = createPlant({ ...q, genome: { ...d.genome, genes: { ...d.genome.genes, ...(q.part.life ?? {}) } } }); mesh.userData.part = q.part; mesh.frustumCulled = false; group.add(mesh) }
  for (const p of d.pools) { const b = broth(p); b.userData.part = d.parts.find(q => q.standin) ?? null; group.add(b) } if (steam && d.vapour.length) group.add(createSteam(d.vapour)); group.userData.dish = d.dish; group.userData.scheme = d.scheme; return group
}
/**
 * The light over the table: a warm key from behind and the left that shines through what is thin, a rim from the other side in the accent's
 * colour, a soft low fill, and a room of glowing panels for wet things to mirror. Returns { key, rim, fill, table, dispose() }. scale: metres to units.
 */
export function dishLight(scene, renderer, scheme = SCHEMES[0], { scale = 10, table = true } = {}) {
  const col = h => new THREE.Color(h), back = col(scheme.back), key = new THREE.SpotLight('#ffdca8', 235, 0, 0.36, 1, 1.7), S = scale / 10; key.position.set(-3.6 * S, 5.4 * S, -4.4 * S); key.target.position.set(0, 0.6 * S, 0); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.012 * S; key.shadow.radius = 6; key.shadow.camera.near = 2 * S; key.shadow.camera.far = 14 * S
  const rim = new THREE.DirectionalLight(col(scheme.accent).lerp(col('#ffffff'), 0.4), 2.4); rim.position.set(4.2, 2.4, -3.6); const fill = new THREE.DirectionalLight('#ffe9d6', 0.95); fill.position.set(2.2, 2.6, 5); const kick = new THREE.PointLight(col(scheme.light), 0.9 * S * S, 6 * S, 1.8); kick.position.set(0.4 * S, 1.2 * S, 0.7 * S); scene.add(key, key.target, rim, fill, kick)
  // What wet things mirror: a long warm window behind, a cool strip, a low glow of the room.
  const room = new THREE.Scene(), panel = (c, i, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m) }; room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: back.clone().multiplyScalar(0.55), side: THREE.BackSide }))); panel('#ffe8c8', 9, [-3, 7, -7], [7, 2.6]); panel('#ffffff', 5, [5, 6, 2], [1.2, 4]); panel(scheme.accent, 2.2, [8, 2.5, -4], [1.6, 4.5]); panel(scheme.light, 1.6, [-8, 1.6, 3], [3, 1.6]); panel('#fff4e6', 1.1, [0, 9, 3], [6, 4])
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(room, 0.03).texture; scene.environment = env; scene.environmentIntensity = 0.62; const extra = [key, key.target, rim, fill, kick]
  { const q = screenUV.sub(vec2(0.42, 0.34)).mul(vec2(1, 1.1)); scene.backgroundNode = vec4(mix(color(back.clone().lerp(col(scheme.light), 0.07)).mul(2.1), color(back).mul(0.2), smoothstep(0.0, 0.66, q.length())), 1) }
  let ground = null; if (table) { const m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.6, specularIntensity: 0.55, transparent: true }), p = positionWorld.xz.div(S), grain = mx_noise_float(vec3(p.x.mul(0.7), p.y.mul(7), 0)).mul(0.5).add(mx_noise_float(vec3(p.x.mul(2.2), p.y.mul(19), 3)).mul(0.25)).add(0.5), wet = smoothstep(0.35, 0.6, mx_noise_float(vec3(p.mul(0.9), 7)).mul(0.5).add(0.5)); m.colorNode = color(back.clone().lerp(col(scheme.clay), 0.5).multiplyScalar(0.75)).mul(grain.mul(0.9).add(0.3)); m.roughnessNode = mix(float(0.72), float(0.4), wet).add(grain.mul(0.12)); m.opacityNode = smoothstep(9, 3.2, positionWorld.xz.length().div(S)); m.normalNode = transformNormalToView(vec3(grain.sub(0.5).mul(0.05), 1, grain.sub(0.5).mul(0.12)).normalize()); ground = new THREE.Mesh(new THREE.CircleGeometry(9 * S, 64), m); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground); extra.push(ground) }
  return { key, rim, fill, kick, table: ground, dispose() { for (const o of extra) { scene.remove(o); o.dispose?.() } ground?.geometry.dispose(); ground?.material.dispose(); env.dispose(); pm.dispose(); scene.environment = null; scene.backgroundNode = null } }
}
