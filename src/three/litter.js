// Leaves in three.js: one leaf to hold, and the leaves that lie on the ground. Near the camera they are real leaves, a little further two
// triangles with a baked picture, and beyond that the seamless litter texture, all made from the same plant's leaves.
//   const litter = createLitter(genome | 'ash-oak' | [...], { size: 40, age: 0.5 }); scene.add(litter); litter.update(camera) once a frame
// Call await loadLeaves() first when you name leaves of the library or give a genome with `leaf`.
import * as THREE from 'three/webgpu'
import { attribute, cameraViewMatrix, Fn, mix, mx_noise_float, normalGeometry, normalLocal, normalMap, normalWorldGeometry, positionGeometry, positionView, positionWorld, smoothstep, texture, uv, vec2, vec3, vec4 } from 'three/tsl'
import { bakeLeaves } from '../leaf/draw.js'
import { bakeLitter, leafLitter, leafMesh } from '../leaf/litter.js'
import { leafPrint, lookOf } from '../leaf/leaf.js'
import { world } from './material.js'
import { createPlant } from './plant.js'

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
  // Far off a tile is a few pixels wide and would show as an even speckle: there the ground is its mean colour, in slow drifts of light and dark.
  const lin = b => { const x = b / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }, mean = map => { const c = [0, 0, 0]; let w = 0; for (let i = 0; i < map.length; i += 4 * 7, w++) for (let k = 0; k < 3; k++) c[k] += lin(map[i + k]); return vec3(...c.map(x => x / w)) }
  const away = smoothstep(maps.metres * 4, maps.metres * 14, positionView.length()).mul(0.88), slow = mx_noise_float(vec3(positionWorld.xz.div(maps.metres * 2.6), 7)).mul(0.3).add(mx_noise_float(vec3(positionWorld.xz.div(maps.metres * 0.9), 11)).mul(0.14)).add(1)
  m.colorNode = vec4(mix(pick(colour).xyz, mean(maps.colour).mul(slow), away), 1); m.roughnessNode = mix(o.y, 0.9, away); m.aoNode = o.x; m.emissiveNode = mix(pick(glow).xyz, mean(maps.glow), away).mul(1.4).mul(world.glow).mul(world.light)
  m.normalNode = cameraViewMatrix.mul(vec4(normalWorldGeometry.add(vec3(nn.x, 0, nn.y.negate()).mul(away.oneMinus())), 0)).xyz.normalize(); m.userData.litter = { maps, dispose() { for (const t of [colour, normal, glow, orm]) t.dispose() } }; return m
}

// A graphics card is only sure to read 16 vertex attributes, and a plant's own mesh with a matrix for each copy goes past that. A leaf on the
// ground never moves, so it needs little: each copy is a place and a size (four numbers) and a turn (four more), and one light material.
const turned = (v, q) => v.add(q.xyz.cross(q.xyz.cross(v).add(v.mul(q.w))).mul(2))
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3()
/** Many still copies of one geometry in one draw call. wide: numbers a copy carries: 8 (place, size, turn), or 16 with a cell of an atlas and its box. */
function scatter(geometry, material, most, wide = 8) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(geometry.index); for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k])
  const data = new Float32Array(most * wide), buffer = new THREE.InstancedInterleavedBuffer(data, wide); buffer.setUsage(THREE.DynamicDrawUsage); ['where', 'turn', 'cell', 'box'].slice(0, wide / 4).forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4))); g.instanceCount = 0
  const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false
  return Object.assign(mesh, { most, count: 0, put(i, matrix, cell, box) { matrix.decompose(P, Q, S); P.toArray(data, i * wide); data[i * wide + 3] = S.x; Q.toArray(data, i * wide + 4); if (cell) { data.set(cell, i * wide + 8); data.set(box, i * wide + 12) } }, show(n) { mesh.count = g.instanceCount = n; mesh.visible = n > 0; buffer.needsUpdate = true } })
}
/** Mesh data of a leaf -> what the still material reads: five attributes. */
function stillGeometry(d) { const g = new THREE.BufferGeometry(), a = (k, A, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(A, n, norm)); a('position', d.position, 3); a('normal', d.normal, 3); a('ink', d.ink, 4, true); a('glow', d.glow, 4, true); a('skin', d.skin, 4, true); g.setIndex(new THREE.BufferAttribute(d.index, 1)); return g }
const lay = (p, n) => Fn(() => { const where = attribute('where', 'vec4'), turn = attribute('turn', 'vec4'); normalLocal.assign(turned(n, turn)); return turned(p, turn).mul(where.w).add(where.xyz) })()
/** The colours, shine and light a leaf's own vertices carry (stored as square roots), without the motion of a living plant. */
function stillMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), ink = attribute('ink', 'vec4'), glow = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4')
  m.positionNode = lay(positionGeometry, normalGeometry); m.colorNode = vec4(ink.xyz.mul(ink.xyz), 1); m.aoNode = ink.w; m.roughnessNode = mix(0.85, 0.2, skin.y); m.metalnessNode = skin.z.mul(0.55); m.emissiveNode = glow.xyz.mul(glow.xyz).mul(glow.w).mul(world.glow).mul(world.light); return m
}
/** Two-triangle leaves from a baked atlas, one draw call. */
function boards(atlas, most) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3])
  const n = atlas.size, cell = attribute('cell', 'vec4'), box = attribute('box', 'vec4'), at = mix(cell.xy, cell.zw, uv()), m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 }), maps = [picture(upright(atlas.colour, n), n, true), picture(upright(atlas.normal, n), n), picture(packed(atlas, n), n), picture(upright(atlas.glow, n), n, true)], [colour, nm, orm, glow] = maps.map(t => texture(t, at)), flat = mix(box.xy, box.zw, uv())
  m.positionNode = lay(vec3(flat.x, 0.02, flat.y.negate()), normalGeometry); m.colorNode = vec4(colour.xyz, 1); m.opacityNode = colour.w; m.roughnessNode = orm.y; m.emissiveNode = glow.xyz.mul(1.4).mul(world.glow).mul(world.light); m.normalNode = normalMap(nm)
  const mesh = scatter(g, m, most, 16); mesh.userData.maps = maps; return mesh
}

/**
 * createLitter(source, options) -> Group with update(camera), dispose(), and .maps (what bakeLitter gives, for litterPNGs or team ground's material).
 * Everything leafLitter takes, and: size 40 (metres of ground, 0 for none: lay the maps on your own), near 1.6, middle (as near, so none), far 8 (metres to which full
 * leaves, light leaves and two-triangle leaves reach; the baked picture of a two-triangle leaf looks finer than a light leaf, so light ones are only for very curled leaves), patch (metres that repeat, turned), height(x, z) the ground's height, texture 1024.
 */
export function createLitter(source, { size = 40, near = 1.6, middle = near, far = 8, patch, texture: pixels = 1024, segments = 1, shadows = true, ...options } = {}) {
  const group = new THREE.Group(), height = options.height ?? (() => 0), maps = bakeLitter(source, { size: pixels, ...options, ...(options.bake ?? {}) }); if (!maps) return Object.assign(group, { maps: null, update() {}, dispose() {} })
  const area = patch ?? Math.min(4, maps.metres * 1.6), sheet = leafLitter(source, { most: 900, ...options, heaps: [], height: undefined, area, bake: false }), heaped = options.heaps?.length ? leafLitter(source, { most: 1500, depth: 0.12, ...options, area: size || 12, bake: false, within: (x, z) => options.heaps.some(p => Math.hypot(x - p.x, z - p.z) < p.r * 2.6) }) : null
  if (size) { const g = new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2); if (segments > 1) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, height(P.getX(i), P.getZ(i))); g.computeVertexNormals() } const ground = new THREE.Mesh(g, litterMaterial(maps)); ground.receiveShadow = true; ground.name = 'Leaf litter'; group.add(ground); group.ground = ground }
  const K = sheet.kinds, cells = Math.ceil(far / area), T = new THREE.Matrix4(), M = new THREE.Matrix4(), skin = stillMaterial(), shapes = K.map(k => [stillGeometry(k.data), stillGeometry(k.light ?? k.data)]), full = K.map((k, i) => scatter(shapes[i][0], skin, Math.min(4000, k.count * 9))), light = K.map((k, i) => scatter(shapes[i][1], skin, Math.min(6000, k.count * 16))), most = Math.min(16000, K.reduce((s, k) => s + k.count, 0) * (2 * cells + 1) ** 2)
  const atlas = bakeLeaves(K.map(k => ({ print: k.print, id: k.id })), { size: Math.min(2048, pixels) }), board = boards(atlas, most); if (shadows) for (const f of full) f.castShadow = true; group.add(...full, ...light, board)
  for (const k of heaped?.kinds ?? []) { const f = scatter(stillGeometry(k.light ?? k.data), skin, k.count); for (let i = 0; i < k.count; i++) f.put(i, M.fromArray(k.matrices, i * 16)); f.show(k.count); f.castShadow = shadows; group.add(f) }
  // A leaf's own number says how far out it is still drawn: they thin out one by one into the texture, not in a ring.
  const hash = (i, j, k) => { let h = Math.imul(i + 7919, 374761393) + Math.imul(j + 104729, 668265263) + Math.imul(k + 1, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
  let lx = Infinity, lz = Infinity; const eye = new THREE.Vector3()
  const update = camera => {
    camera.getWorldPosition(eye); group.worldToLocal(eye); if (Math.hypot(eye.x - lx, eye.z - lz) < 0.25) return; lx = eye.x; lz = eye.z; const n = K.map(() => [0, 0]); let b = 0
    const ci = Math.round(eye.x / area), cj = Math.round(eye.z / area), half = (size || Infinity) / 2
    for (let i = ci - cells; i <= ci + cells; i++) for (let j = cj - cells; j <= cj + cells; j++) {
      T.makeRotationY(Math.floor(hash(i, j, 0) * 4) * Math.PI / 2).setPosition(i * area, 0, j * area)
      for (let k = 0; k < K.length; k++) { const A = K[k].matrices; for (let q = 0; q < K[k].count; q++) {
        M.fromArray(A, q * 16).premultiply(T); const e = M.elements, x = e[12], z = e[14], d = Math.hypot(x - eye.x, z - eye.z, Math.max(0, eye.y - 1.8) * 0.8), u = hash(i * 31 + k, j * 17, q); if (d > far * (0.35 + 0.65 * u) || Math.abs(x) > half || Math.abs(z) > half) continue
        e[13] += height(x, z); const w = d < near * (0.85 + 0.3 * u) ? 0 : d < middle * (0.85 + 0.3 * u) ? 1 : 2, f = w === 0 ? full[k] : light[k]
        if (w < 2 && n[k][w] < f.most) { f.put(n[k][w]++, M); continue } if (b >= most) continue
        const c = atlas.cells[k]; board.put(b++, M, c.uv, c.box)
      } }
    }
    full.forEach((f, k) => f.show(n[k][0])); light.forEach((f, k) => f.show(n[k][1])); board.show(b)
  }
  group.name = 'Leaf litter'; return Object.assign(group, { maps, update, counts: () => ({ full: full.reduce((s, f) => s + f.count, 0), light: light.reduce((s, f) => s + f.count, 0), boards: board.count }), dispose() { group.traverse(o => { o.geometry?.dispose() }); group.ground?.material.userData.litter.dispose(); group.ground?.material.dispose(); skin.dispose(); board.material.dispose(); for (const t of board.userData.maps) t.dispose() } })
}
