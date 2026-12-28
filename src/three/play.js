// Draws plants in play (src/play): they lean, strike, hide, light up and topple, an organ that was picked comes off as its own
// piece, leaves a stub and grows back. The core's two arrays go to the graphics card as they are, as two small textures the
// vertex shader reads, so a plant costs no draw call, no vertex buffer and no work per vertex on the CPU. Plants keep their
// place in the buffers they already have: an organ's number and the point it hangs from go into the fourth-dimension attribute,
// which only means something for the few families that turn through four dimensions.
//
//   const play = createPlay({ seed: 1 }), layer = playLayer(play); scene.add(layer.group)
//   layer.adopt(createField(genome, matrices))            // or a createPlant() mesh, or a createLOD()
//   each frame: play.update(dt, players); layer.update(dt)
import * as THREE from 'three/webgpu'
import { attribute, cos, cross, float, instanceIndex, ivec2, mix, normalLocal, sin, smoothstep, texture, textureLoad, uniform, varying, vec3, vec4 } from 'three/tsl'
import { BEND, CROP, POSE, STUB, WAIT } from '../play/play.js'
import { harvestLike, harvestOf, organIndex, RARITY_COLORS } from '../play/harvest.js'
import { traitsOf } from '../play/traits.js'
import { wire } from '../features.js'
import { named, plantMaterial, world } from './material.js'

const WIDE = 128, ROW = POSE / 4, CROPS = 512 // plants, texels per plant, and organs along a texture's side
const turn = (v, k, a) => { const c = cos(a), s = sin(a); return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(k.dot(v)).mul(float(1).sub(c))) }
const ss = (a, b, x) => { const t = x.sub(a).div(b - a).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }

/** The mesh data harvestOf() needs, read back from a plant's geometry. */
function dataOf(mesh) {
  const g = mesh.geometry, q = mesh.userData.plant, n = g.attributes.position.count, pull = (name, Type) => { const a = g.attributes[name], o = new Type(n * 4), src = a.data?.array ?? a.array, w = a.data?.stride ?? 4, at = a.offset ?? 0; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) o[i * 4 + k] = src[i * w + at + k]; return o }
  return { count: n, position: g.attributes.position.array, index: g.index.array, bind: g.attributes.bind.array, glow: pull('glow', Uint8Array), skin: pull('skin', Uint8Array), root: pull('root', Int16Array), ride: pull('ride', Int16Array), rise: pull('rise', Int16Array), hyper: pull('hyper', Int16Array), box: q.box, height: q.height, min: q.lo, max: q.hi, genome: q.genome }
}
/** Write each vertex's organ into the geometry: number, whether it turns to look, whether it is carried by a swinging stalk, and where it hangs. */
function tag(mesh, d, organs) {
  const a = mesh.geometry.attributes.hyper, arr = a.data.array, w = a.data.stride, of = organs.organOf, calm = new Float32Array(256).fill(9)
  for (let i = 0; i < d.count; i++) { const o = of[i]; if (o) calm[o] = Math.min(calm[o], d.skin[i * 4 + 3] / 255) }
  for (let i = 0; i < d.count; i++) {
    const o = of[i], j = i * w + a.offset; if (!o || arr[j + 3] & 3) continue; const h = organs[o - 1]; for (let k = 0; k < 3; k++) arr[j + k] = Math.round(h.at[k] / d.box * 32767)
    arr[j + 3] = o * 16 + (h.kind === 'head' ? 8 : 0) + (calm[o] > 0.6 ? 4 : 0)
  }
  a.data.needsUpdate = true
}

/** The hooks plantMaterial() calls. The arc of bend() in src/play/play.js is repeated here: change both together. */
function hooks(state, crop, now) {
  const own = uniform(0, 'uint').onObjectUpdate(({ object }) => object?.userData.play?.row ?? 0), row = own.add(instanceIndex), at = k => textureLoad(state, ivec2(row.mod(WIDE).mul(ROW).add(k), row.div(WIDE)))
  const code = hyper => { const c = hyper.w.mul(32767).round(), four = c.mod(4).greaterThan(0.5); return four.select(float(0), c) }
  const organOf = hyper => code(hyper).div(16).floor()
  const cropOf = id => { const i = at(2).x.add(id).sub(1).max(0).toInt(); return textureLoad(crop, ivec2(i.mod(CROPS), i.div(CROPS))) }
  const ripeness = (id, c) => id.greaterThan(0.5).select(now.sub(c.x).div(c.y.max(1e-3)).saturate(), float(1))
  return {
    vertex(hyper, box, H) {
      const A = at(0).toVar(), B = at(1).toVar(), C = at(2).toVar(), c = code(hyper).toVar(), id = c.div(16).floor().toVar(), anchor = hyper.xyz.mul(box), u = ripeness(id, cropOf(id)), size = u.greaterThanEqual(1).select(float(1), ss(WAIT, 1, u).mul(1 - STUB).add(STUB)).toVar()
      const rest = c.sub(id.mul(16)), looks = rest.greaterThan(7.5).select(1, 0), carried = rest.mod(8).greaterThan(3.5), l = C.yz.length().toVar(), axis = vec3(C.z, 0, C.y.negate()).div(l.max(1e-5)), look = v => turn(v, axis, l.mul(looks))
      return {
        open: A.w.add(1).max(0.05), look, organ: p => id.greaterThan(0.5).select(anchor.add(look(p.sub(anchor)).mul(size)), p), swing: carried.select(float(1), size),
        warp(p) {
          // The stem follows an arc towards where it leans; felled, the whole plant turns about its foot instead.
          const m = A.xy.length().toVar(), dir = A.xy.div(m.max(1e-5)).toVar(), falls = B.z.greaterThan(0), y = p.y.max(0), k = m.mul(BEND).div(H).max(1e-5), a = falls.select(B.z.mul(1.5), k.mul(y)).toVar(), s = p.x.mul(dir.x).add(p.z.mul(dir.y)).toVar(), sn = sin(a).toVar(), cs = cos(a).toVar()
          const far = falls.select(y.mul(sn), float(1).sub(cs).div(k)).add(s.mul(cs)).sub(s), up = falls.select(y.mul(cs), sn.div(k)).sub(s.mul(sn)).add(p.y.min(0)), on = m.greaterThan(1e-4).select(1, 0)
          p.assign(mix(p, vec3(p.x.add(dir.x.mul(far)), up, p.z.add(dir.y.mul(far))), on)); normalLocal.assign(turn(normalLocal, vec3(dir.y, 0, dir.x.negate()), a.mul(on)))
          const t = world.time.mul(31), w = B.y.mul(0.035).mul(p.y); p.x.addAssign(sin(t).mul(w)); p.z.addAssign(cos(t.mul(1.27)).mul(w))
          const flat = A.z, g = float(1).sub(B.w); p.mulAssign(vec3(flat.mul(-0.6).add(1), flat.mul(-0.94).add(1), flat.mul(-0.6).add(1)).mul(g))
        },
      }
    },
    glow: () => at(1).x,
    ripe: hyper => { const id = organOf(hyper), c = cropOf(id), u = ripeness(id, c); return id.greaterThan(0.5).select(c.z.mul(2).add(u.mul(0.999)), float(0.999)) },
    paint(body, ripe) { const u = ripe.mod(2), green = body.dot(vec3(0.3, 0.55, 0.15)), young = vec3(0.32, 0.5, 0.26).mul(green.mul(0.8).add(0.18)); return mix(mix(vec3(0.05, 0.03, 0.035), young, smoothstep(WAIT * 0.8, WAIT * 1.4, u)), body, smoothstep(0.55, 0.96, u)) },
    light(light, vein, { ripe, glow, edge, body, now }) {
      const u = ripe.mod(2), tier = ripe.div(2).floor(), on = smoothstep(0.6, 0.99, u), wet = float(1).sub(smoothstep(0, WAIT, u)), fine = tier.sub(1).max(0), pulse = sin(now.mul(2.2)).mul(0.25).add(0.75)
      const tint = mix(vec3(0.1, 0.45, 1), mix(vec3(0.55, 0.16, 1), vec3(1, 0.55, 0.08), smoothstep(3.4, 3.6, tier)), smoothstep(2.4, 2.6, tier))
      return light.mul(glow.max(-1).min(0).add(1).add(glow.max(0).mul(0.45))).mul(on).add(body.mul(0.3).add(vein.mul(edge.mul(edge)).mul(0.45)).mul(glow.max(0).min(3))).add(vein.mul(wet).mul(0.9)).add(tint.mul(fine).mul(on).mul(pulse).mul(edge.mul(0.5).add(0.08)))
    },
  }
}

/**
 * playLayer(play, { pools = 1, bits = true, bag, pieces, ground, most = 40 }) -> layer. Add layer.group to the scene.
 * pools: how strongly plants light the ground round them (0: none). bits: false leaves out the layer's own sparks and
 * spores, for a game that draws them itself from the events and play.shots. bag(by): the THREE.Vector3 picked pieces fly to, for that
 * player; without it they stay where they fall for a few seconds. pieces(event): your own objects for what comes off (cut logs, a
 * sliced fruit): return an array of Object3D and the layer throws those, return nothing for the organ itself. ground(x, z): height of the ground.
 */
export function playLayer(play, { pools = 1, bits: sparks = true, bag = null, pieces = null, ground = () => 0, most = 40 } = {}) {
  const group = new THREE.Group(); group.name = 'play'
  const now = uniform(0), texel = (array, w, texels) => { const h = Math.ceil(array.length / 4 / w), full = array.length === w * h * 4 ? array : null, t = new THREE.DataTexture(full ?? new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; t.userData.own = !full; return t }
  let stateMap = texel(play.pose, WIDE * ROW), cropMap = texel(play.crops, CROPS), version = play.version, dirty = -1, cropDirty = -1
  const state = texture(stateMap), crop = texture(cropMap), kit = hooks(state, crop, now) // every read below refers to these two, so new arrays need only be put here
  const materials = named(['solid', 'thin', 'glass'].map(k => plantMaterial(k, false, null, null, null, kit))), kinds = new WeakMap()

  // ---- Plants
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler()
  const placeOf = m => { m.decompose(P, Q, S); E.setFromQuaternion(Q, 'YXZ'); return { x: P.x, y: P.y, z: P.z, yaw: E.y, scale: (S.x + S.y + S.z) / 3 } }
  function kindOf(mesh, options, like) {
    const old = kinds.get(mesh.geometry); if (old) return old
    const d = dataOf(mesh), organs = like ? harvestLike(d, like.organs) : harvestOf(d, options), k = like ?? play.kind({ ...d, organs, traits: traitsOf(d.genome, options.traits) }); tag(mesh, d, organs); k.data ??= { d, organs }; k.geometry ??= mesh.geometry; k.vein ??= new THREE.Color(...(mesh.userData.plant.vein ?? [0.5, 0.8, 0.7])); kinds.set(mesh.geometry, k); return k
  }
  /**
   * Bring plants into play: a createPlant() mesh, a createField() of copies or a createLOD(), already standing where they grow (upright;
   * put them in the scene's own space). options: { traits (see traitsOf), most (organs), data (kept on each plant) }. Returns the plants, one per copy.
   */
  function adopt(object, options = {}) {
    object.updateMatrixWorld(true); const levels = object.isLOD ? object.levels.map(l => l.object).filter(o => o.userData.plant && o.geometry?.attributes.hyper) : [object], first = levels[0], kind = kindOf(first, options), out = []
    if (first.isInstancedMesh) for (let i = 0; i < first.count; i++) { first.getMatrixAt(i, M); M.premultiply(first.matrixWorld); out.push(play.add(kind, { ...placeOf(M), data: options.data })) }
    else out.push(play.add(kind, { ...placeOf(object.matrixWorld), data: options.data }))
    for (const m of levels) { if (m !== first) kindOf(m, options, kind); m.material = materials; m.userData.play = { row: out[0].id, kit }; if (m.isInstancedMesh) m.frustumCulled = false }
    if (pools) lamps.push(...out); lampsDirty = true; return out
  }

  // ---- Light on the ground round a glowing plant: one soft disc each, drawn together, its strength read from the same texture.
  const lamps = []; let lampMesh = null, lampsDirty = false
  function buildLamps() {
    lampsDirty = false; if (lampMesh) { group.remove(lampMesh); lampMesh.geometry.dispose() } if (!lamps.length) return
    // A small web of points each, laid on the ground, so a hill does not cut it. All in one mesh.
    const RINGS = 3, SIDES = 9, each = 1 + RINGS * SIDES, n = lamps.length, at = new Float32Array(n * each * 3), row = new Float32Array(n * each), tint = new Float32Array(n * each * 3), far = new Float32Array(n * each), index = new Uint32Array(n * SIDES * (RINGS * 6 - 3)); let q = 0
    lamps.forEach((p, i) => {
      const r = (p.kind.height * 0.5 + p.kind.radius + 0.5) * p.scale, first = i * each; p.kind.vein ??= new THREE.Color('#9fe8d0')
      for (let k = 0; k < each; k++) { const ring = k ? 1 + Math.floor((k - 1) / SIDES) : 0, a = (k + ring * 0.5) / SIDES * 6.2832, f = ring / RINGS, x = p.x + Math.cos(a) * r * f, z = p.z + Math.sin(a) * r * f, v = first + k; at[v * 3] = x; at[v * 3 + 1] = ground(x, z) - ground(p.x, p.z) + p.y + 0.03; at[v * 3 + 2] = z; row[v] = p.id; far[v] = f; p.kind.vein.toArray(tint, v * 3) }
      for (let c = 0; c < SIDES; c++) { const d = (c + 1) % SIDES, b = first + 1; index[q++] = first; index[q++] = b + d; index[q++] = b + c; for (let k = 1; k < RINGS; k++) { const u = b + (k - 1) * SIDES, w = b + k * SIDES; index[q++] = u + c; index[q++] = u + d; index[q++] = w + c; index[q++] = u + d; index[q++] = w + d; index[q++] = w + c } }
    })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('row', new THREE.BufferAttribute(row, 1)); g.setAttribute('far', new THREE.BufferAttribute(far, 1)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); g.setIndex(new THREE.BufferAttribute(index, 1))
    lampMesh = new THREE.Mesh(g, lampMaterial); lampMesh.frustumCulled = false; lampMesh.renderOrder = 1; group.add(lampMesh)
  }
  const lampMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, side: THREE.DoubleSide })
  { const r = attribute('row', 'float').toInt(), B = textureLoad(state, ivec2(r.mod(WIDE).mul(ROW).add(1), r.div(WIDE))), k = varying(attribute('tint', 'vec3').mul(B.x.max(0)).mul(float(1).sub(B.w))), f = float(1).sub(varying(attribute('far', 'float'))).saturate(); lampMaterial.colorNode = vec4(k.mul(f.mul(f).mul(f.mul(-2).add(3))).mul(0.13 * pools).mul(world.glow), 1) }

  // ---- Bits: sap, chips and spores, one draw for all.
  const BITS = 220, bits = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), life: 0, all: 1, size: 0, fall: 6 })), ico = new THREE.IcosahedronGeometry(1, 1)
  const speck = new THREE.MeshBasicNodeMaterial(), bitMesh = new THREE.InstancedMesh(ico, speck, BITS + play.shots.length / 8), shotCount = play.shots.length / 8, tintAt = new THREE.Color(); bitMesh.frustumCulled = false; bitMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const nil = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < bitMesh.count; i++) { bitMesh.setMatrixAt(i, nil); bitMesh.setColorAt(i, tintAt.set('#fff')) } bitMesh.visible = false; group.add(bitMesh); let bitAt = 0, busy = 0
  /** Throw n glowing bits from a point. */
  function burst(at, color, n = 10, { speed = 2, size = 0.035, life = 0.9, fall = 5, up = 1.6 } = {}) {
    if (!sparks) return; tintAt.set(color); for (let i = 0; i < n; i++) { const b = bits[bitAt], a = Math.random() * 6.283, h = Math.random(); b.p.set(at[0], at[1], at[2]); b.v.set(Math.cos(a) * speed * h, up * (0.4 + Math.random()), Math.sin(a) * speed * h); b.life = b.all = life * (0.6 + Math.random() * 0.6); b.size = size * (0.5 + Math.random()); b.fall = fall; bitMesh.setColorAt(bitAt, tintAt); bitAt = (bitAt + 1) % BITS } bitMesh.instanceColor.needsUpdate = true; busy = 1
  }

  // ---- Pieces: what came off, thrown, bouncing, then off to the bag. Few at a time, so each is a mesh of its own with the organ's real shape.
  const pieceMaterial = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide }); { const ink = attribute('ink', 'vec4').xyz, glow = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4'); pieceMaterial.colorNode = ink.mul(ink); pieceMaterial.roughnessNode = mix(0.8, 0.16, skin.y); pieceMaterial.emissiveNode = glow.xyz.mul(glow.xyz).mul(glow.w).add(ink.mul(ink).mul(0.12)).mul(world.glow) }
  const flying = [], shapes = new Map()
  /** The geometry of one organ: the plant's own buffers with only that organ's triangles, so its shape costs a few indices. */
  function shapeOf(kind, organ) {
    const key = kind.seed + ':' + organ.id; let g = shapes.get(key); if (g) return g; g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(kind.geometry.attributes)) g.setAttribute(k, a)
    g.setIndex(new THREE.BufferAttribute(organIndex(kind.data.d, kind.data.organs, organ.id), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...organ.centre), organ.radius); shapes.set(key, g); return g
  }
  /** An Object3D that looks like one organ, centred on its middle: for a bag, a shop, a hand. size: its radius in metres. */
  function pieceOf(kind, organ, size = organ.radius) { const o = new THREE.Group(), m = new THREE.Mesh(shapeOf(kind, organ), pieceMaterial), s = size / organ.radius; m.scale.setScalar(s); m.position.set(...organ.centre).multiplyScalar(-s); m.castShadow = true; o.add(m); return o }
  function throwPiece(object, at, e, i, floorAt) {
    if (flying.length >= most) { const old = flying.shift(); group.remove(old.o) }
    const a = Math.random() * 6.283, out = i ? 1.2 : 0.5; object.position.set(at[0], at[1], at[2]); group.add(object); flying.push({ o: object, v: new THREE.Vector3(Math.cos(a) * out, 2.6 + Math.random() * 0.8, Math.sin(a) * out), spin: new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3), t: 0, by: e.by, e, r: floorAt, first: !i, scale: 1, wait: 0.55 + i * 0.09 })
  }
  const off = [
    play.on('picked', e => {
      const k = e.plant.kind, s = e.plant.scale, own = pieces?.(e), tint = RARITY_COLORS[e.tier]; burst(e.at, tint, 8 + e.tier * 7, { size: 0.03 + e.tier * 0.006 }); burst(e.at, k.vein ?? tint, 6)
      if (own?.length) own.forEach((o, i) => throwPiece(o, e.at, e, i, 0.1)); else if (k.geometry) for (let i = 0; i < Math.min(3, e.pieces); i++) { const r = e.organ.radius * s * (i ? 0.45 : 1); throwPiece(pieceOf(k, e.organ, r), e.at, e, i, r * 0.6) }
    }),
    play.on('felled', e => {
      const k = e.plant.kind, own = pieces?.(e); burst(e.at, k.vein ?? '#ffffff', 26, { speed: 3, life: 1.3 })
      own?.forEach((o, i) => throwPiece(o, e.at, e, i, 0.15)); if (!own?.length && k.geometry) e.organs.slice(0, 6).forEach((id, i) => { const o = k.organs[id - 1]; throwPiece(pieceOf(k, o, o.radius * e.plant.scale), play.place(e.plant, o.centre), e, i + 1, o.radius * e.plant.scale * 0.6) })
    }),
    ...['chop', 'mine', 'dig'].map(how => play.on(how, e => burst(e.at, how === 'mine' ? '#bfe6ff' : e.plant.kind.vein ?? '#ffd9a0', 9, { speed: 1.8, life: 0.6 }))),
    play.on('snap', e => burst(e.at, e.hit ? '#ff6a5a' : '#ffffff', e.hit ? 14 : 6)), play.on('spit', e => burst(e.at, e.plant.kind.vein ?? '#fff', 12, { speed: 1, fall: 0.6, life: 1.4 })), play.on('hit', e => burst(e.at, e.plant.kind.vein ?? '#fff', 10, { fall: 1 })),
    play.on('sting', e => burst([e.at[0], e.at[1] + e.plant.kind.height * e.plant.scale * 0.4, e.at[2]], '#ff8a5a', 12, { speed: 2.6, life: 0.5, fall: 2 })), play.on('heal', e => burst(e.at, '#b8ffd0', 7, { speed: 0.7, fall: -0.7, life: 1.6, up: 0.5 })),
    play.on('regrown', e => { if (e.organ) burst(e.at, RARITY_COLORS[e.tier ?? 0], 5, { speed: 0.5, fall: -0.3, life: 1.2, up: 0.3 }) }),
  ]

  const target = new THREE.Vector3()
  /** Once a frame, after play.update(). dt: seconds. */
  function update(dt) {
    now.value = play.time
    if (play.version !== version) { // more room was needed: new arrays, new textures.
      version = play.version; const a = texel(play.pose, WIDE * ROW), b = texel(play.crops, CROPS); state.value = a; crop.value = b; stateMap.dispose(); cropMap.dispose(); stateMap = a; cropMap = b; dirty = cropDirty = -1
    }
    if (dirty !== play.dirty) { dirty = play.dirty; if (stateMap.userData.own) stateMap.image.data.set(play.pose); stateMap.needsUpdate = true }
    if (cropDirty !== play.cropDirty) { cropDirty = play.cropDirty; if (cropMap.userData.own) cropMap.image.data.set(play.crops); cropMap.needsUpdate = true }
    if (lampsDirty) buildLamps()
    if (sparks && (busy || play.flying)) {
      busy = 0; for (let i = 0; i < BITS; i++) { const b = bits[i]; if (b.life <= 0) continue; b.life -= dt; if (b.life <= 0) { bitMesh.setMatrixAt(i, nil); continue } busy = 1; b.v.y -= b.fall * dt; b.p.addScaledVector(b.v, dt); const f = ground(b.p.x, b.p.z) + 0.02; if (b.p.y < f) { b.p.y = f; b.v.multiplyScalar(0.4).y *= -0.6 } const s = b.size * Math.min(1, b.life / b.all * 2); bitMesh.setMatrixAt(i, M.makeScale(s, s, s).setPosition(b.p)) }
      const sh = play.shots; let any = false; for (let i = 0; i < shotCount; i++) { const j = i * 8, on = sh[j + 6] > 0; if (on) { any = true; const s = 0.09 + 0.02 * Math.sin(play.time * 9 + i); bitMesh.setMatrixAt(BITS + i, M.makeScale(s, s, s).setPosition(sh[j], sh[j + 1], sh[j + 2])); bitMesh.setColorAt(BITS + i, play.plants[sh[j + 7]].kind.vein ?? tintAt.set('#cfe')); bitMesh.instanceColor.needsUpdate = true; if (Math.random() < dt * 14) burst([sh[j], sh[j + 1], sh[j + 2]], play.plants[sh[j + 7]].kind.vein ?? '#cfe', 1, { speed: 0.3, up: 0.1, fall: 0.4, size: 0.03 }) } else bitMesh.setMatrixAt(BITS + i, nil) }
      if (any) busy = 1; bitMesh.instanceMatrix.needsUpdate = true; bitMesh.visible = true
    } else bitMesh.visible = false
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i], o = f.o; f.t += dt; const home = f.t > f.wait && f.e.type === 'picked' ? bag?.(f.by) : null
      if (home) { const k = 1 - Math.exp(-dt * (4 + (f.t - f.wait) * 14)); target.copy(home); o.position.lerp(target, k); f.scale = Math.max(0.12, Math.min(f.scale, o.position.distanceTo(target) * 0.9 + 0.1)); o.scale.setScalar(f.scale); o.rotation.y += dt * 9; if (o.position.distanceTo(target) < 0.18 || f.t > f.wait + 2) { group.remove(o); flying.splice(i, 1); if (f.first) layer.onBag?.(f.e) } continue }
      f.v.y -= 9 * dt; o.position.addScaledVector(f.v, dt); o.rotation.x += f.spin.x * dt; o.rotation.y += f.spin.y * dt; o.rotation.z += f.spin.z * dt; const y = ground(o.position.x, o.position.z) + f.r; if (o.position.y < y) { o.position.y = y; f.v.y = Math.abs(f.v.y) * 0.42; f.v.x *= 0.7; f.v.z *= 0.7; f.spin.multiplyScalar(0.6) }
      if (f.t > 4) { o.scale.setScalar(Math.max(0, 1 - (f.t - 4) / 0.6)); if (f.t > 4.6) { group.remove(o); flying.splice(i, 1) } }
    }
  }
  const ray = new THREE.Vector3(), mid = new THREE.Vector3(), low = new THREE.Vector3(), spot = [0, 0, 0]
  /**
   * What a finger or the mouse points at: { plant, organ, d } or null. raycaster: aimed with setFromCamera(). slack: how far past an organ
   * still counts, as a share of the distance (0.03 is about a fingertip). An organ in front of you wins over the plant behind it; organ is null when only the plant was hit. ripe: false also finds what is still growing.
   */
  function aim(raycaster, { slack = 0.03, ripe = true } = {}) {
    const { origin, direction } = raycaster.ray; let best = null, least = 1, bare = null, close = 1e9
    for (const p of play.plants) {
      if (p.out || play.standing(p) < 0.5) continue; const H = p.kind.height * p.scale, R = Math.max(H * 0.75, p.kind.radius * p.scale) + 0.4; mid.set(p.x, p.y + H * 0.5, p.z); const t = ray.subVectors(mid, origin).dot(direction); if (t < 0 || raycaster.ray.distanceSqToPoint(mid) > R * R) continue
      for (const o of p.kind.organs) { if (ripe && play.ripeness(p, o.id) < 1) continue; play.place(p, o.centre, spot); low.set(...spot); const d = Math.sqrt(raycaster.ray.distanceSqToPoint(low)), s = d / (o.radius * p.scale * 0.85 + low.distanceTo(origin) * slack); if (s < least) { least = s; best = { plant: p, organ: o, d: low.distanceTo(origin) } } }
      if (t < close) { low.set(p.x, p.y, p.z); const d = raycaster.ray.distanceSqToSegment(low, ray.set(p.x, p.y + H, p.z)); if (d < (H * 0.12 + 0.12) ** 2) { close = t; bare = { plant: p, organ: null, d: t } } }
    }
    return best ?? bare
  }
  const layer = { group, adopt, update, burst, aim, pieceOf, materials, /** Called with the 'picked' event when its piece arrives in the bag. */ onBag: null, dispose() { for (const f of off) f(); group.removeFromParent(); for (const m of [...materials, lampMaterial, speck, pieceMaterial]) m.dispose(); for (const t of [stateMap, cropMap]) t.dispose(); lampMesh?.geometry.dispose(); ico.dispose(); for (const g of shapes.values()) g.dispose() } }
  return layer
}

// The switches `behaviours` and `harvest`: what the plant does and what can be picked off it, for a game of your own or for createPlay().
wire('behaviours', (plant, change, d) => { plant.userData.traits = traitsOf(d.genome, change === true ? {} : change) })
wire('harvest', (plant, options, d) => { plant.userData.harvest = harvestOf(d, options === true ? {} : options) })
