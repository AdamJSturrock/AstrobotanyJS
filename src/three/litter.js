// Leaves in three.js: one leaf to hold, and the leaves that lie on the ground. Near the camera they are real leaves, a little further two
// triangles with a baked picture, and beyond that the seamless litter texture, all made from the same plant's leaves.
//   const litter = createLitter(genome | 'ash-oak' | [...], { size: 40, age: 0.5 }); scene.add(litter); litter.update(camera) once a frame
// Call await loadLeaves() first when you name leaves of the library or give a genome with `leaf`.
import * as THREE from 'three/webgpu'
import { attribute, cameraViewMatrix, mix, mx_noise_float, normalMap, normalWorldGeometry, positionWorld, smoothstep, texture, uv, vec2, vec3, vec4 } from 'three/tsl'
import { bakeLeaves } from '../leaf/draw.js'
import { bakeLitter, leafLitter, leafMesh } from '../leaf/litter.js'
import { leafPrint, lookOf } from '../leaf/leaf.js'
import { createField, createPlant } from './plant.js'

/** One leaf as a Mesh that stirs in the wind, `size` metres long, growing up +y. spec: a leaf of LEAVES or your own. */
export function createLeaf(spec, { size = spec.size ?? 0.2, level = 0, variant = 0, colours, sway = 0.05, ...state } = {}) {
  return createPlant(leafMesh(leafPrint(spec, { level, variant, look: lookOf(colours ?? spec.colors), ...state }), { size, still: false, sway: sway * size, name: spec.name ?? 'Leaf' }))
}

const picture = (data, n, srgb) => { const t = new THREE.DataTexture(data, n, n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true; return t }
/** Rows bottom up, as textures are read. */
const upright = (a, n) => { const w = a.length / n, o = new Uint8Array(a.length); for (let y = 0; y < n; y++) o.set(a.subarray(y * w, (y + 1) * w), (n - 1 - y) * w); return o }
const packed = (m, n) => { const o = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { o[i * 4] = m.occlusion ? m.occlusion[i] : 255; o[i * 4 + 1] = m.roughness[i]; o[i * 4 + 2] = m.height ? m.height[i] : 0; o[i * 4 + 3] = 255 } return upright(o, n) }

/** The baked litter as a material for any ground: laid by world place (x, z), turned and shifted in patches so no repeat shows. */
export function litterMaterial(maps, { relief = 1 } = {}) {
  const n = maps.size, colour = picture(upright(maps.colour, n), n, true), normal = picture(upright(maps.normal, n), n), glow = picture(upright(maps.glow, n), n, true), orm = picture(packed(maps, n), n), m = new THREE.MeshStandardNodeMaterial(), p = positionWorld.xz.mul(vec2(1, -1)).div(maps.metres)
  // Two layings of the same picture, one turned by about a radian; the higher one wins where they meet, so leaves never fade through each other.
  const c = Math.cos(1.13), s = Math.sin(1.13), q = vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c))).add(0.37), a = texture(orm, p), b = texture(orm, q), where = mx_noise_float(vec3(positionWorld.xz.div(maps.metres * 0.8), 3)).mul(1.6), k = smoothstep(-0.12, 0.12, where.add(b.z.sub(a.z).mul(1.4))), pick = t => mix(texture(t, p), texture(t, q), k)
  const na = texture(normal, p).xy.mul(2).sub(1), nb0 = texture(normal, q).xy.mul(2).sub(1), nb = vec2(nb0.x.mul(c).add(nb0.y.mul(s)), nb0.y.mul(c).sub(nb0.x.mul(s))), nn = mix(na, nb, k).mul(relief), o = mix(a, b, k)
  m.colorNode = vec4(pick(colour).xyz, 1); m.roughnessNode = o.y; m.aoNode = o.x; m.emissiveNode = pick(glow).xyz.mul(1.4)
  m.normalNode = cameraViewMatrix.mul(vec4(normalWorldGeometry.add(vec3(nn.x, 0, nn.y.negate())), 0)).xyz.normalize(); m.userData.litter = { maps, dispose() { for (const t of [colour, normal, glow, orm]) t.dispose() } }; return m
}

/** Two-triangle leaves from a baked atlas, one draw call. */
function boards(atlas, sizes, most) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3])
  const rect = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); rect.setUsage(THREE.DynamicDrawUsage); g.setAttribute('cell', rect)
  const n = atlas.size, cell = attribute('cell', 'vec4'), at = mix(cell.xy, cell.zw, uv()), m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 }), map = t => texture(t, at), colour = map(picture(upright(atlas.colour, n), n, true)), nm = map(picture(upright(atlas.normal, n), n))
  m.colorNode = vec4(colour.xyz, 1); m.opacityNode = colour.w; m.roughnessNode = map(picture(packed(atlas, n), n)).y; m.emissiveNode = map(picture(upright(atlas.glow, n), n, true)).xyz.mul(1.4); m.normalNode = normalMap(nm)
  const mesh = new THREE.InstancedMesh(g, m, most); mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return { mesh, rect, atlas, sizes }
}

/**
 * createLitter(source, options) -> Group with update(camera), dispose(), and .maps (what bakeLitter gives, for litterPNGs or team ground's material).
 * Everything leafLitter takes, and: size 40 (metres of ground, 0 for none: lay the maps on your own), near 1.3, middle 3, far 8 (metres to which full leaves,
 * light leaves and two-triangle leaves reach), patch (metres that repeat, turned), height(x, z) the ground's height, texture 1024.
 */
export function createLitter(source, { size = 40, near = 1.3, middle = 3, far = 8, patch, texture: pixels = 1024, segments = 1, shadows = true, ...options } = {}) {
  const group = new THREE.Group(), height = options.height ?? (() => 0), maps = bakeLitter(source, { size: pixels, ...options, ...(options.bake ?? {}) }); if (!maps) return Object.assign(group, { maps: null, update() {}, dispose() {} })
  const area = patch ?? Math.min(4, maps.metres * 1.6), sheet = leafLitter(source, { most: 900, ...options, heaps: [], height: undefined, area, bake: false }), heaped = options.heaps?.length ? leafLitter(source, { most: 1500, depth: 0.12, ...options, area: size || 12, bake: false, within: (x, z) => options.heaps.some(p => Math.hypot(x - p.x, z - p.z) < p.r * 2.6) }) : null
  if (size) { const g = new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2); if (segments > 1) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, height(P.getX(i), P.getZ(i))); g.computeVertexNormals() } const ground = new THREE.Mesh(g, litterMaterial(maps)); ground.receiveShadow = true; ground.name = 'Leaf litter'; group.add(ground); group.ground = ground }
  const K = sheet.kinds, cells = Math.ceil(far / area), I = new THREE.Matrix4(), T = new THREE.Matrix4(), M = new THREE.Matrix4(), full = K.map(k => createField(k.data, Array(Math.min(4000, k.count * 9)).fill(I))), light = K.map(k => createField(k.light ?? k.data, Array(Math.min(6000, k.count * 16)).fill(I))), most = Math.min(16000, K.reduce((s, k) => s + k.count, 0) * (2 * cells + 1) ** 2)
  const atlas = bakeLeaves(K.map(k => ({ print: k.print, id: k.id })), { size: Math.min(2048, pixels) }), board = boards(atlas, K.map(k => k.size), most); for (const f of [...full, ...light]) { f.count = 0; f.frustumCulled = false; f.castShadow = false; f.receiveShadow = true; f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(f) } if (shadows) for (const f of full) f.castShadow = true; group.add(board.mesh)
  for (const k of heaped?.kinds ?? []) { const f = createField(k.light ?? k.data, Array.from({ length: k.count }, (_, i) => new THREE.Matrix4().fromArray(k.matrices, i * 16))); f.castShadow = shadows; group.add(f) }
  // A leaf's own number says how far out it is still drawn: they thin out one by one into the texture, not in a ring.
  const hash = (i, j, k) => { let h = Math.imul(i + 7919, 374761393) + Math.imul(j + 104729, 668265263) + Math.imul(k + 1, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
  let lx = Infinity, lz = Infinity; const eye = new THREE.Vector3(), B = new THREE.Matrix4()
  const update = camera => {
    camera.getWorldPosition(eye); group.worldToLocal(eye); if (Math.hypot(eye.x - lx, eye.z - lz) < 0.25) return; lx = eye.x; lz = eye.z; const n = K.map(() => [0, 0]); let b = 0, R = board.rect.array
    const ci = Math.round(eye.x / area), cj = Math.round(eye.z / area), half = (size || Infinity) / 2
    for (let i = ci - cells; i <= ci + cells; i++) for (let j = cj - cells; j <= cj + cells; j++) {
      T.makeRotationY(Math.floor(hash(i, j, 0) * 4) * Math.PI / 2).setPosition(i * area, 0, j * area)
      for (let k = 0; k < K.length; k++) { const A = K[k].matrices; for (let q = 0; q < K[k].count; q++) {
        M.fromArray(A, q * 16).premultiply(T); const e = M.elements, x = e[12], z = e[14], d = Math.hypot(x - eye.x, z - eye.z, Math.max(0, eye.y - 1.8) * 0.8), u = hash(i * 31 + k, j * 17, q); if (d > far * (0.35 + 0.65 * u) || Math.abs(x) > half || Math.abs(z) > half) continue
        e[13] += height(x, z); const w = d < near * (0.85 + 0.3 * u) ? 0 : d < middle * (0.85 + 0.3 * u) ? 1 : 2, f = w === 0 ? full[k] : light[k]
        if (w < 2 && n[k][w] < f.instanceMatrix.count) { f.setMatrixAt(n[k][w]++, M); continue } if (b >= most) continue
        const c = atlas.cells[k], s = K[k].size, o = c.box; B.makeScale(o[2] - o[0], 1, -(o[3] - o[1])).setPosition(o[0], 0.02, -o[1]); board.mesh.setMatrixAt(b, M.multiply(B)); R.set(c.uv, b * 4); b++
      } }
    }
    full.forEach((f, k) => { f.count = n[k][0]; f.instanceMatrix.needsUpdate = true }); light.forEach((f, k) => { f.count = n[k][1]; f.instanceMatrix.needsUpdate = true }); board.mesh.count = b; board.mesh.instanceMatrix.needsUpdate = board.rect.needsUpdate = true
  }
  group.name = 'Leaf litter'; return Object.assign(group, { maps, update, counts: () => ({ full: full.reduce((s, f) => s + f.count, 0), light: light.reduce((s, f) => s + f.count, 0), boards: board.mesh.count }), dispose() { group.traverse(o => { o.geometry?.dispose() }); group.ground?.material.userData.litter.dispose(); group.ground?.material.dispose(); board.mesh.material.dispose() } })
}
