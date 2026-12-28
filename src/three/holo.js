// Holograms: any object drawn as projected light, in one of the looks of src/holo/looks.js. Nothing in the plant materials knows
// about it: setHologram() swaps an object's materials for its own, which reuse the very nodes that move the plant (so it still sways,
// breathes, feels a touch and grows) and draw something else on it, and gives the old ones back when it is switched off. So a plant
// without a hologram is not touched at all and costs nothing.
//
// How it stays clean: a hologram is drawn in layers over one geometry, as material groups, which three.js draws in order. A layer
// 'depth' paints nothing but fills the depth buffer, so of all the leaves behind each other only the front one is lit.
import * as THREE from 'three/webgpu'
import {
  attribute, cameraPosition, cameraProjectionMatrix, cos, faceDirection, float, floor, Fn, max, mix, modelScale, modelViewMatrix, modelWorldMatrixInverse, normalGeometry, normalize, normalLocal, normalView, output,
  overrideNode, positionGeometry, positionLocal, positionView, positionWorld, pow, screenCoordinate, screenSize, select, sin, smoothstep, step, texture, transformNormalToView, uniform, uv, varying, varyingProperty, vec3, vec4,
} from 'three/tsl'
import { FAMILIES, grow, resolve } from '../index.js'
import { burst, coloursOf, ease, holoOf as pickLook, LOOK, LOOKS } from '../holo/looks.js'
import { cageOf, pointsOf, voxelsOf } from '../holo/geometry.js'
import { wire } from '../features.js'
import { detailTexture } from './detail.js'
import { clock, plantMaterials, world } from './material.js'
import { dataOf, toGeometry, wardrobe } from './plant.js'
import { dpr, hash1, hash2, line, packText, PAINT, signs, SIGNS } from './holo-paint.js'

export { LOOK as HOLO_LOOK, LOOKS as HOLO_LOOKS }
/** Shared knobs of all holograms. */
export const hologram = {
  /** 0..1: how bright the place is. By day light alone is lost against the sky, so holograms cover more of what is behind them. */ day: uniform(0),
  /** 1 moves, 0 holds everything still but the plant's own sway, with no bursts. Follows the visitor's reduced motion setting. */ motion: uniform(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1),
  /** Brightness of all of them. */ gain: uniform(1),
}
/** holoOf(genome) -> { look, color }: what suits this plant. */
export const holoOf = genome => pickLook(genome, FAMILIES[genome?.family])

// ------------------------------------------------------------ what a pixel knows

// Facts of the object being drawn: on itself, or on the hologram it is a part of.
const fact = o => { for (let k = 0; o && k < 4; k++, o = o.parent) if (o.userData.holo) return o.userData.holo }
const num = (key, fallback = 0) => uniform(fallback).onObjectUpdate(({ object }) => fact(object)?.[key] ?? fallback)
const vec = (key, fallback = [0, 0, 0]) => uniform(new THREE.Vector3(...fallback)).onObjectUpdate(({ object }, self) => { self.value.fromArray(fact(object)?.[key] ?? fallback) })
const moving = f => { const q = fact(f.object); return clock.t * (q?.speed ?? 1) * hologram.motion.value }
/** How far the hologram has come in, 0..1, by the clock alone. */
const shownOf = q => { if (!q?.turn) return 1; const { at, seconds, from, to } = q.turn, k = seconds > 0 ? Math.max(0, Math.min(1, (clock.t - at) / seconds)) : 1; return from + (to - from) * k }
const tri = (P, N, k, shift) => { const m = detailTexture(), w0 = N.abs().max(1e-4).pow(4), w = w0.div(w0.x.add(w0.y).add(w0.z)), q = P.mul(k).add(shift); return texture(m, q.zy).mul(w.x).add(texture(m, q.xz).mul(w.y)).add(texture(m, q.xy).mul(w.z)) }

/** Everything the painters read. o: { look, layer, ours, body, light, normal, position, instanced }. */
function pixel(o) {
  const { look, layer = {}, ours = false } = o, P = o.position ?? positionGeometry, N = o.facet ?? normalGeometry, height = num('height', 1), lo = vec('lo'), hi = vec('hi', [1, 1, 1]), T = uniform(0).onObjectUpdate(moving)
  const n = (o.normal ?? normalView).toVar(), V = positionView.negate().normalize(), eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz, here = o.instanced ? P : modelWorldMatrixInverse.mul(vec4(positionWorld, 1)).xyz, ray = here.sub(eye).normalize().toVar()
  const scale = modelScale.y.abs().max(1e-6), pixelAt = z => z.abs().mul(2).div(cameraProjectionMatrix.element(1).y.mul(screenSize.y)), axis = k => normalize(vec3(modelViewMatrix.element(0)[k], modelViewMatrix.element(1)[k], modelViewMatrix.element(2)[k]))
  const unitW = pixelAt(positionView.z).toVar(), unit = unitW.div(scale), unitC = o.instanced ? unit : pixelAt(modelViewMatrix.mul(vec4(0, height.mul(0.5), 0, 1)).z).div(scale), facing = n.dot(V).abs().clamp(0, 1).toVar(), bind = ours ? attribute('bind', 'vec4') : null, skin = ours ? attribute('skin', 'vec4') : null, root = ours ? attribute('root', 'vec4') : null
  const v = P.y.sub(lo.y).div(hi.y.sub(lo.y).max(1e-6)), NN = N.mul(N).oneMinus(), cache = new Map(), holo = look.shape === 'skin' || o.plain ? null : attribute('holo', 'vec4')
  const swap = !!o.other, S = {
    look, other: swap, C: vec3(0), A: float(look.cover), T, P, N, n, W: positionWorld, V, eye, ray, Vo: ray.negate(), height, big: num('big', 1), v, unit, unitW, unitC, facing, rim: facing.oneMinus(), front: step(0, faceDirection), holo,
    color: vec(swap ? 'accent' : 'color', [0.5, 0.8, 1]), accent: vec(swap ? 'color' : 'accent', [1, 0.9, 0.7]), deep: vec('deep', [0.02, 0.1, 0.2]), seed: num('seed'), slip: num('slip'), heart: vec('heart', [0, 0.5, 0]), right: axis('x'), up: axis('y'),
    ao: ours ? attribute('ink', 'vec4').w : float(1), body: o.body ?? float(0.5).mul(vec3(1)), light: o.light ?? vec3(0), path: ours ? varying(bind.x.add(skin.w.mul(0.45)).add(P.y.div(height).mul(0.35))) : v, stem: ours ? varying(select(root.w.greaterThan(0), float(0.3), float(1))) : float(1), wide: vec3(NN.x, NN.y, NN.z), scr: screenCoordinate.xy,
    grown: layer.grow ?? 0, spot: varyingProperty('float', 'vSpot'), crowd: varyingProperty('float', 'vCrowd'), near: varyingProperty('float', 'vNear'),
    text: [0, 1, 2, 3].map(i => uniform(new THREE.Vector4()).onObjectUpdate(({ object }, self) => { const t = fact(object)?._text; if (t) self.value.copy(t[i]) })),
    /** The fine detail picture on all three sides. k: how often it repeats over the plant's height. */
    detail(k, shift) { const key = `${k} ${shift.uuid ?? shift.id ?? ''}`, d = cache.get(key) ?? tri(P.div(height), N, k, shift).toVar(); cache.set(key, d); return d },
    /** Nearest drawn edge of the cage in pixels, how crowded it is, and how far the nearest corner. */
    cage() { if (S._cage) return S._cage; const raw = holo.xyz, gone = step(1.5, raw), b = raw.sub(gone.mul(2)), w = b.fwidth().max(1e-6), p = b.div(w).add(gone.mul(1e3)); return S._cage = { px: p.x.min(p.y).min(p.z).toVar(), w: w.x.max(w.y).max(w.z).toVar(), corner: b.x.max(b.y).max(b.z).oneMinus().toVar() } },
    burn() { return S._burn ??= burnAt(S) },
    above: P.y.sub(num('plane', 0)),
  }
  return S
}
/** How far a place is from burning: below 0 it is gone. The fire eats and lets up as it wanders, so there is always some of each. */
const burnAt = S => S.detail(2.1, float(0)).x.mul(0.75).add(S.detail(5.5, float(0)).y.mul(0.2)).sub(0.36).sub(sin(S.v.mul(5).sub(S.T.mul(0.35))).mul(0.1)).sub(S.v.mul(0.06)).toVar()
/** Which of two seeds a place belongs to, 0..1, in drifting patches. Each place changes over seconds. */
const chance = S => { const d = tri(S.P.div(S.height), S.N, 1.6, float(0)); return smoothstep(-0.16, 0.16, sin(S.T.mul(0.4).add(d.x.mul(11)).add(S.v.mul(2.5)))) }

/** true where this layer draws anything: the look's own gaps, and what has not appeared yet. null when it always draws. */
function maskOf(S, layer, o) {
  const { look } = S, shown = num('shown', 1); let keep = null; const and = b => { keep = keep ? keep.and(b) : b }
  if (look.id === 'slices') { const g = S.v.mul(look.paint[0][1].count), w = g.fwidth(); and(g.fract().lessThan(look.paint[0][1].thick).or(w.greaterThan(0.5))) }
  if (look.holes) and(S.burn().greaterThan(0))
  if (look.scan) and(S.above.greaterThan(0))
  and(shown.greaterThanEqual(1).or(arrival(S).lessThan(shown.mul(1.12)))); return keep
}
/** When each place appears, 0 first .. 1 last. */
function arrival(S) {
  const speck = tri(S.P.div(S.height), S.N, 4, float(0)), how = S.look.enter
  if (how === 'grow') return S.path.div(num('far', 1.8)).clamp(0, 1).mul(0.92).add(speck.x.mul(0.08))
  if (how === 'cells') return speck.x.sub(0.25).mul(1.5).clamp(0, 1).mul(0.6).add(speck.y.mul(0.25)).add(S.v.mul(0.15)).sub(0.15).mul(1.8).clamp(0, 1) // spread out, so it takes the whole time
  return S.v.mul(0.94).add(speck.y.mul(0.06)).clamp(0, 1)
}

// ------------------------------------------------------------ one layer, one material

const lightBlend = m => Object.assign(m, { transparent: true, depthWrite: false, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, fog: false, toneMapped: true })

/** Runs the painters: vec4, light already weighed by how much it covers (premultiplied). */
function paint(S, layer = {}) {
  for (const [name, numbers] of S.look.paint) PAINT[name](S, numbers)
  let C = S.C, A = S.A.clamp(0, 1)
  const shown = num('shown', 1), front = arrival(S).sub(shown.mul(1.12)), edge = select(shown.lessThan(1), smoothstep(-0.07, 0, front).pow(2), float(0)) // the bright brink of what is just appearing
  C = C.add(S.accent.mul(edge).mul(1.6)); A = max(A, edge.mul(0.8))
  if (layer.tint) C = C.mul(vec3(...layer.tint))
  if (S.look.twin) { const w = S.other ? chance(S).oneMinus() : chance(S); C = C.mul(mix(0.16, 1.1, w)); A = A.mul(mix(0.2, 1, w)) } // the one that is not there now still shows, faintly
  if (layer.dashed) { const k = step(0.45, line3(S)); C = C.mul(k); A = A.mul(k) }
  const k = (layer.face ?? layer.inside ?? 1), day = hologram.day.mul(num('byDay', 1)), power = num('strength', 1), cover = mix(A, max(A, A.mul(0.35).add(0.55)), day).mul(k)
  return vec4(C.mul(k).mul(hologram.gain).mul(power).mul(day.mul(0.25).add(1)), cover.mul(power.clamp(0, 1)))
}
const line3 = S => S.scr.x.add(S.scr.y).div(dpr.mul(9)).fract()

/**
 * hologramNode(look, { position, normal, height... }) -> vec4 (light, cover), premultiplied, to put in any material of your own as its
 * last step: for materials setHologram() cannot reach. Blend it with One and OneMinusSrcAlpha. position: a point in the object's own
 * space (metres), normal: in view space, facet: the normal in the object's space; body and light: your own colour and glow.
 */
export const hologramNode = (look, parts = {}) => paint(pixel({ look: skinLook(look), plain: true, ...parts }))
/** A look for things without a cage, points or blocks of their own. */
const skinLook = look => { const l = typeof look === 'string' ? LOOK[look] : look; if (!l) throw new Error(`No hologram look called ${look}. There are: ${LOOKS.map(k => k.id).join(', ')}`); return l.shape === 'skin' ? l : { ...l, shape: 'skin', paint: PLAIN[l.id] } }
const PLAIN = {
  lattice: [['form', { low: 0.02, high: 0.12 }], ['mesh', { px: 18, gain: 0.8 }], ['rim', { power: 2, gain: 0.8 }]], points: [['form', { low: 0.02, high: 0.2 }], ['mesh', { px: 7, gain: 0.5 }], ['rim', { power: 2.5, gain: 0.7 }]],
  voxel: [['form', { low: 0.1, high: 0.5 }], ['mesh', { px: 26, gain: 0.8 }]], stained: [['form', { low: 0.08, high: 0.7 }], ['mesh', { px: 30, gain: 0.3 }]],
}

const made = new WeakMap() // by the material they were made from
/** The material of one layer. source: the material the object wears, whose movement it keeps. */
function layerMaterial(source, look, layer, i, o) {
  let kept = made.get(source); if (!kept) made.set(source, kept = new Map())
  const key = `${look.id} ${look.shape} ${JSON.stringify(layer)} ${layer.real ? i : ''} ${o.ours} ${o.instanced} ${o.other} ${o.kind ?? ''}`; let m = kept.get(key); if (m) return m
  if (layer.real) m = realMaterial(source, look)
  else if (o.foreign) m = overlay(source, look, o)
  else {
    m = lightBlend(new THREE.MeshBasicNodeMaterial({ side: layer.inside ? THREE.BackSide : THREE.DoubleSide })); m.name = `hologram ${look.id}`
    const S = pixel({ look, layer, ...o, body: source.colorNode ? inkOf(o) : null, light: o.ours ? glowOf() : null }), mask = maskOf(S, layer, o)
    m.positionNode = moved(source.positionNode, look, layer, S); m.maskNode = source.maskNode && o.masked ? source.maskNode.and(mask) : mask
    if (look.shape === 'points') m.vertexNode = spots(S, look)
    else if (layer.hull || layer.line || layer.shift) m.vertexNode = nudged(layer, look)
    if (layer.depth) { m.colorWrite = false; m.depthWrite = true; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; m.colorNode = vec4(0, 0, 0, 1) } else if (layer.hull) {
      put(m, vec4((layer.soft ? S.color.mul(0.5) : vec3(0.92)).mul(num('strength', 1)), layer.soft ? 0.12 : 1), look.emit)
    } else if (layer.line) put(m, vec4(S.color.mul(num('strength', 1)), 1), look.emit)
    else put(m, paint(S, layer), look.emit)
  }
  kept.set(key, m); return m
}
/** The light goes out as the picture and, for a scene that blooms, as emission. */
const put = (m, node, emit = 1) => { const c = node.toVar(); m.colorNode = vec4(0, 0, 0, 1); m.emissiveNode = c.xyz.mul(emit); m.outputNode = c }
const inkOf = ({ ours, body }) => { if (!ours) return body ?? null; const a = attribute('ink', 'vec4').xyz; return a.mul(a) }
const glowOf = () => { const g = attribute('glow', 'vec4'); return g.xyz.mul(g.xyz).mul(g.w) }

/** The plant's own movement, and what the hologram adds: rows that slip in a burst, a pose of a moment ago, layers that stand off. */
function moved(own, look, layer, S) {
  let p = own ?? positionLocal
  if (layer.late) p = overrideNode(world.time, () => world.time.sub(layer.late), p)
  const tears = look.glitch > 0, drops = look.enter === 'drop' && look.shape !== 'skin'
  if (!tears && !drops && !layer.grow && !layer.drift) return own
  return Fn(() => {
    const at = p.toVar(), P = positionGeometry
    if (layer.grow) { const w = sin(P.y.mul(9).div(S.height).add(S.T.mul(0.5))).mul(0.3).add(0.8); at.addAssign(normalLocal.normalize().mul(S.height).mul(layer.grow).mul(w)); at.y.addAssign(S.height.mul(layer.grow * 0.4)) }
    if (layer.drift) { const bend = P.y.div(S.height).max(0), a = S.T.mul(0.35), s = float(layer.drift).mul(0.024).mul(S.height); at.addAssign(vec3(cos(world.direction).mul(s).mul(bend).mul(sin(a).mul(0.3).add(1)), 0, sin(world.direction).mul(s).mul(bend)).add(S.right.mul(s).mul(bend.mul(0.7).add(0.25)))) }
    if (tears) { const on = num('burst').mul(num('glitch')), row = floor(P.y.div(S.height).mul(18)), h = hash2(row, num('burstSeed')), slow = look.id === 'broken' ? step(0.9, hash2(row, S.slip)).mul(0.35) : float(0); at.addAssign(S.right.mul(h.sub(0.5).mul(step(0.62, hash1(h.mul(91)))).mul(on).add(slow.mul(hash1(h.mul(33)).sub(0.5))).mul(0.16).mul(S.height))) }
    if (drops) { const t = num('shown', 1).mul(1.25).sub(look.shape === 'voxels' ? S.holo.z : S.holo.w.mul(0.6).add(S.v.mul(0.4))).div(0.25).clamp(0, 1), k = pow(t.oneMinus(), 2); at.addAssign(look.shape === 'voxels' ? vec3(0, k.mul(S.height).mul(0.45), 0) : normalGeometry.mul(k).mul(S.height).mul(0.07)) }
    return at
  })()
}
/** A few pixels outward (hull) or sideways (shift) on the screen, whatever the distance. */
const nudged = (layer, look) => Fn(() => {
  const at = modelViewMatrix.mul(vec4(positionLocal, 1)).toVar(), p = cameraProjectionMatrix.mul(at).toVar(), px = dpr.mul(2).div(screenSize), tall = num('height', 1).mul(modelScale.y.abs()).mul(cameraProjectionMatrix.element(1).y).mul(screenSize.y).div(at.z.abs().mul(2).mul(dpr)), wide = float(layer.hull ?? layer.line ?? 0).mul(smoothstep(20, 420, tall).mul(0.72).add(0.28)) // thinner on what is small
  // A line stands a little further away than its limb, so the limb covers it but the leaves behind do not.
  if (layer.line) { const q = cameraProjectionMatrix.mul(vec4(at.x, at.y, at.z.sub(num('big', 1).mul(modelScale.y.abs()).mul(0.012)), 1)); p.assign(vec4(p.xy.div(p.w).mul(q.w), q.z, q.w)) }
  if (layer.hull || layer.line) { const n = cameraProjectionMatrix.mul(vec4(transformNormalToView(normalLocal), 0)).xy, d = n.div(n.length().max(1e-5)); p.xy.addAssign(d.mul(px).mul(wide).mul(p.w)) }
  if (layer.shift) p.x.addAssign(px.x.mul(layer.shift).mul(num('burst').mul(look.glitch * 2).add(1)).mul(p.w)); return p
})()
/** Points: squares turned to the eye, a few pixels wide, thinning out as the plant gets small so they never clot. */
const spots = (S, look) => Fn(() => {
  const at = modelViewMatrix.mul(vec4(positionLocal, 1)).toVar(), p = cameraProjectionMatrix.mul(at).toVar(), h = attribute('holo', 'vec4'), unit = at.z.abs().mul(2).div(cameraProjectionMatrix.element(1).y.mul(screenSize.y)).div(modelScale.y.abs().max(1e-6)), tall = S.height.div(unit.mul(dpr))
  const mid = modelViewMatrix.mul(vec4(0, S.height.mul(0.5), 0, 1)).z, near = at.z.sub(mid).div(S.big.mul(modelScale.y.abs())).mul(1.7).add(0.45).clamp(0, 1), few = smoothstep(40, 420, tall), size = h.z.mul(look.paint[0][1].px).mul(near.mul(0.7).add(0.6)).mul(few.mul(0.6).add(0.4)).mul(smoothstep(500, 2600, tall).mul(1.2).add(1)).mul(dpr)
  varyingProperty('float', 'vSpot').assign(size); varyingProperty('float', 'vCrowd').assign(few.mul(0.65).add(0.35)); varyingProperty('float', 'vNear').assign(near); p.xy.addAssign(h.xy.mul(size).div(screenSize).mul(p.w)); return p
})()

/** The plant itself, but only where the hologram is not: below the plane of the scan, or where it has not come in yet. */
function realMaterial(source, look) {
  const m = source.clone(), S = pixel({ look, plain: true }), shown = num('shown', 1), below = S.above.lessThanEqual(0), gone = shown.lessThan(1).and(arrival(S).greaterThanEqual(shown.mul(1.12)))
  const mask = look.scan ? below.or(gone) : gone; m.maskNode = source.maskNode ? source.maskNode.and(mask) : mask
  if (look.scan) { const l = S.above.abs().div(S.unit.mul(dpr)).mul(-0.5).exp().mul(1.5), e = S.accent.mul(l).mul(shown); m.emissiveNode = source.emissiveNode ? source.emissiveNode.add(e) : e }
  m.name = `real ${look.id}`; return m
}
/** For materials that are not ours to take apart (ground, water, a card with pictures, anything from three.js): they run as they
 *  always do and the hologram takes the place of their picture. */
function overlay(source, look, o) {
  let m = source.clone(); if (!m.isNodeMaterial) { m = new THREE.MeshStandardNodeMaterial(); for (const k of ['side', 'map', 'roughness', 'metalness', 'vertexColors', 'alphaTest', 'normalMap']) if (source[k] != null) m[k] = source[k]; if (source.color) m.color.copy(source.color) }
  const S = pixel({ look: skinLook(look), plain: true, ours: false, body: output.xyz.max(0).min(1), ...o.parts }), c = paint(S, {}).toVar(); Object.assign(lightBlend(m), { depthWrite: true, name: `hologram ${look.id}` }); m.outputNode = vec4(c.xyz, c.w).mul(output.w.clamp(0, 1)); return m
}

// ------------------------------------------------------------ switching

const worn = new WeakMap(), cages = new WeakMap(), HOLD = Symbol('hologram')
const signsOf = g => { const n = Object.entries(g?.genes ?? {}).filter(([, v]) => v).map(([k, v]) => `${k.slice(0, 2)}${Math.round(Math.abs(v) * 1295).toString(36)}`).join(''); return `${g?.family ?? 'light'}${g?.seed ?? ''}${n}`.slice(0, 48) }
const plainData = g => { const p = g.attributes.position, n = g.attributes.normal, N = p.count, at = (a, w) => { if (a && !a.isInterleavedBufferAttribute && a.array.length === N * w && a.array.constructor === Float32Array) return a.array; const o = new Float32Array(N * w); if (a) for (let i = 0; i < N; i++) for (let c = 0; c < w; c++) o[i * w + c] = a.getComponent(i, c); return o }; if (!g.boundingBox) g.computeBoundingBox(); const index = g.index ? g.index.array : Uint32Array.from({ length: N }, (_, i) => i); return { count: N, position: at(p, 3), normal: at(n, 3), index, triangles: index.length / 3, min: g.boundingBox.min.toArray(), max: g.boundingBox.max.toArray() } }
const OWN = ['bind', 'ride', 'rise', 'hyper', 'ink', 'glow', 'skin', 'root']

/** The geometry a look is drawn on, made once for each geometry it comes from. A plain look borrows the plant's own buffers. */
function shapeOf(mesh, look, twin) {
  const g = mesh.geometry, key = `${look.shape}${twin ? ' twin' : ''}`; let kept = cages.get(g); if (!kept) cages.set(g, kept = new Map()); let view = kept.get(key); if (view) return view
  let d = dataOf(twin ?? mesh) ?? plainData(g)
  if (twin) d = grow(resolve({ ...d.genome, seed: (d.genome.seed ?? 0) + 1 }), { detail: 0.3 })
  if (look.shape === 'skin') { const s = twin ? toGeometry(d) : g; view = new THREE.BufferGeometry(); for (const k in s.attributes) view.setAttribute(k, s.attributes[k]); view.setIndex(s.index); view.boundingBox = s.boundingBox; view.boundingSphere = s.boundingSphere }
  else {
    const e = look.shape === 'cage' ? cageOf(coarse(d), { triangles: look.panes ?? 5200 }) : look.shape === 'points' ? pointsOf(d, { count: look.points }) : voxelsOf(d, { blocks: look.blocks })
    if (d.rise) view = toGeometry(e); else { view = new THREE.BufferGeometry(); view.setAttribute('position', new THREE.BufferAttribute(e.position, 3)); view.setAttribute('normal', new THREE.BufferAttribute(e.normal, 3)); view.setIndex(new THREE.BufferAttribute(e.index, 1)) }
    view.setAttribute('holo', new THREE.BufferAttribute(e.holo, 4)); view.boundingBox = g.boundingBox; view.boundingSphere = g.boundingSphere; view.userData.made = true
  }
  kept.set(key, view); return view
}
/** A cage needs a tenth of the triangles, and thinning a full plant is slow: a plain plant is grown again, coarsely, instead. */
function coarse(d) {
  if (!d.genome || d.triangles < 16000 || d.saw || d.piece || d.worn || d.afflicted || !FAMILIES[d.genome.family]) return d
  try { const e = grow(d.genome, { detail: 0.12 }), big = Math.max(...[0, 1, 2].map(a => d.max[a] - d.min[a])); return e.triangles < d.triangles / 2 && [0, 1, 2].every(a => Math.abs(e.min[a] - d.min[a]) + Math.abs(e.max[a] - d.max[a]) < big * 0.12) ? e : d } catch { return d }
}

/** Puts one mesh into a look. */
/** twin: the object whose sister seed this mesh shows. */
function dress(mesh, look, twin = null) {
  const g = mesh.geometry, ours = OWN.every(k => g.attributes[k]), many = Array.isArray(mesh.material), cards = !!g.attributes.uv && !!mesh.userData.cards, far = !!mesh.isImpostor || mesh.material?.type === 'ImpostorMaterial', indirect = !!g.indirect
  const heavy = !ours && (g.index?.count ?? g.attributes.position.count) > 180000, foreign = far || cards || (!ours && !!mesh.material?.positionNode) || (!ours && mesh.isInstancedMesh), was = { geometry: g, material: mesh.material, castShadow: mesh.castShadow }
  let use = look; if (look.shape !== 'skin' && (foreign || heavy || indirect || cards)) use = skinLook(look)
  const of = growing => {
    const list = many || !ours ? was.material : plantMaterials(growing), src = cards ? wardrobe.get(g).of(growing) : many && !mesh.userData.play && ours ? plantMaterials(growing) : list
    if (foreign || indirect) return overlayOne(Array.isArray(src) ? src[1] : src)
    const main = Array.isArray(src) ? src[1] ?? src[0] : src, o = { ours, instanced: !!mesh.isInstancedMesh, other: !!twin, masked: growing }, out = []
    use.layers.forEach((l, i) => { if (l.real) (Array.isArray(src) ? src : [src]).forEach((s, k) => out.push(layerMaterial(s, use, l, `${i}.${k}`, { ...o, kind: k }))); else out.push(layerMaterial(main, use, l, i, o)) }); return out
  }
  const overlayOne = s => layerMaterial(s, use, {}, 'over', { foreign: true, ours: false, instanced: !!mesh.isInstancedMesh })
  if (!foreign && !indirect) {
    const base = shapeOf(mesh, use, twin), kept = cages.get(g), key = `view ${use.shape} ${twin ? 'twin' : ''} ${use.layers.map(l => l.real ? 'r' : 'l').join('')} ${Array.isArray(was.material)}`; let view = kept.get(key)
    if (!view) {
      kept.set(key, view = new THREE.BufferGeometry()); for (const k in base.attributes) view.setAttribute(k, base.attributes[k]); view.setIndex(base.index); view.boundingBox = base.boundingBox; view.boundingSphere = base.boundingSphere
      let i = 0; for (const l of use.layers) { if (l.real) { const parts = g.groups.length ? g.groups : [{ start: 0, count: Infinity, materialIndex: 0 }]; if (use.shape === 'skin' && !twin) for (const q of parts) view.addGroup(q.start, q.count, i + (q.materialIndex === 'gem' ? 0 : q.materialIndex)); i += Array.isArray(was.material) ? was.material.length : 1 } else view.addGroup(0, base.index?.count ?? Infinity, i++) }
      view.addEventListener('dispose', () => g.dispose()) // whoever throws the plant away while it is a hologram throws away the plant
    }
    mesh.geometry = view; wardrobe.set(view, { of }) // so growing up (setAge) keeps the hologram
  }
  mesh.material = of(ours && (mesh.userData.plant?.age ?? 1) < 1); mesh.castShadow = look.id === 'solid' ? was.castShadow : false
  return was
}

/**
 * setHologram(object, look, options) -> object. Any plant, stone, fruit, seed or shell of ours, a field, a PlantLOD, a group, a whole
 * scene part, and as an overlay any other mesh. look: a name from HOLO_LOOKS, 'auto' (holoOf), or null to switch it off and give back
 * exactly what was there.
 *   color     '#rrggbb' or linear [r, g, b]: turns the whole colour set. 'plant': the plant's own light. Left out: the look's own.
 *   strength  0..1.5 how bright and how present (1). speed: how fast it moves (1; 0 holds it still)
 *   height    metres the picture is scaled by, for things that are not plants (their own height)
 *   base      what it stands on: true, false, or left out for what the look brings (a lone object only)
 *   seconds   let it materialise over so many seconds (0: at once); with null, let it dissolve. from: 'real' the plant turns into it,
 *             'nothing' it appears in the empty air
 */
export function setHologram(object, look, options = {}) {
  if (look == null || look === 'off') return takeOff(object, options)
  const genome = object.userData.plant?.genome ?? object.levels?.[0]?.object.userData.plant?.genome ?? null; let { color } = options
  if (look === 'auto') { const pick = holoOf(genome); look = pick.look; color ??= pick.color ?? undefined }
  const L = typeof look === 'string' ? LOOK[look] : look; if (!L) throw new Error(`No hologram look called ${look}. There are: ${LOOKS.map(l => l.id).join(', ')}`)
  const old = worn.get(object); if (old) undress(object)
  const { strength = 1, speed = 1, seconds = 0, base, from = 'nothing' } = options, box = boxOf(object), size = box.max.clone().sub(box.min), q = object.userData.plant ?? object.levels?.[0]?.object.userData.plant
  if (color === 'plant') color = q?.vein?.map(v => Math.max(0, Math.min(1, v))) ?? null
  const height = options.height ?? (q?.height || Math.max(size.y, Math.max(size.x, size.z) * 0.4) || 1), c = coloursOf(L, color || null)
  const facts = object.userData.holo = { look: L.id, height, big: Math.max(size.x, size.y, size.z) || 1, lo: box.min.toArray(), hi: box.max.toArray(), ...c, strength, speed, seed: (genome?.seed ?? 0) % 997, glitch: L.glitch, heart: (q?.centre ?? box.getCenter(new THREE.Vector3()).toArray()).slice(), far: 1.8, shown: 1, byDay: L.id === 'xray' ? 0.6 : 1, turn: null, burst: 0, burstSeed: 0, slip: 0, plane: box.min.y }
  Object.defineProperty(facts, '_text', { value: packText(signsOf(genome)), enumerable: false })
  const state = { look: L, options, meshes: [], extras: [], hidden: [] }; worn.set(object, state)
  // A turn from the real plant needs the plant itself drawn under it for as long as that takes: one more layer, left out afterwards.
  const use = from === 'real' && seconds > 0 && !L.layers[0].real ? { ...L, layers: [{ real: 1 }, ...L.layers] } : L
  const todo = []; object.traverse(m => { if (m.isMesh && m.geometry && !m.userData.holoPart && !m.material?.isLens && m.visible !== undefined) todo.push(m) })
  for (const m of todo) { if (m !== object && m.parent?.userData.plant && !m.userData.plant) { state.hidden.push([m, m.visible]); m.visible = false; continue } state.meshes.push([m, dress(m, use), use]) }
  const lone = object.isMesh && !object.isInstancedMesh && state.meshes.length
  if (lone && L.twin && genome && dataOf(object)) { const t = new THREE.Mesh(state.meshes[0][1].geometry, state.meshes[0][1].material); t.userData.plant = object.userData.plant; t.userData.holoPart = true; t.raycast = () => {}; dress(t, L, object); const b = t.geometry.boundingBox; t.scale.setScalar((box.max.y - box.min.y) / Math.max(1e-6, b.max.y - b.min.y)); object.add(t); state.extras.push(t) }
  if (lone && L.extra === 'rising') { const t = rising(object, L, state.meshes[0][1]); if (t) { object.add(t); state.extras.push(t) } }
  const stand = base === false ? null : base === true ? L.base ?? { ring: 1, cone: 1 } : object.isInstancedMesh || !lone ? null : L.base
  if (stand) { const b = projector(stand, box, L); object.add(b); state.extras.push(b) }
  if (lone && L.callouts) { const b = callouts(object, box, genome, height); object.add(b); state.extras.push(b) }
  // The facts that change with time are worked out once a frame, by the first mesh drawn.
  for (const [m] of state.meshes) { const before = Object.prototype.hasOwnProperty.call(m, 'onBeforeRender') ? m.onBeforeRender : null; state.before ??= new Map(); state.before.set(m, before); m.onBeforeRender = function (...a) { before?.apply(this, a); tick(object, state) }; m[HOLD] = true }
  if (seconds > 0) { facts.turn = { at: clock.t, seconds, from: 0, to: 1 }; state.after = use === L ? null : () => setHologram(object, look, { ...options, color, seconds: 0, from: 'nothing' }) }
  tick(object, state); return object
}

function tick(object, state) {
  const q = object.userData.holo; if (!q) return; const T = clock.t * q.speed * hologram.motion.value; if (state.at === clock.t && state.at !== undefined) return; state.at = clock.t
  const b = burst(T + q.seed * 0.37, hologram.motion.value); q.burst = b.on; q.burstSeed = b.seed; q.slip = Math.floor((T + q.seed) / 6); q.shown = ease(shownOf(q))
  if (state.look.scan) { const t = hologram.motion.value > 0 ? (T / state.look.scan.every + 0.32) % 1 : 0.32, up = 0.5 - 0.5 * Math.cos(t * Math.PI * 2); q.plane = q.lo[1] + (q.hi[1] - q.lo[1]) * (up * 1.12 - 0.06) }
  if (q.turn && clock.t >= q.turn.at + q.turn.seconds && !state.done) { state.done = true; if (q.turn.to === 0) queueMicrotask(() => takeOff(object, {})); else if (state.after) queueMicrotask(() => { if (worn.get(object) === state) state.after() }) }
}

function undress(object) {
  const s = worn.get(object); if (!s) return
  for (const [m, was] of s.meshes) { const now = m.geometry; m.geometry = was.geometry; m.material = was.material; m.castShadow = was.castShadow; if (now !== was.geometry) wardrobe.delete(now); const b = s.before?.get(m); if (b) m.onBeforeRender = b; else delete m.onBeforeRender; delete m[HOLD] }
  for (const [m, v] of s.hidden) m.visible = v
  for (const x of s.extras) { object.remove(x); x.traverse(o => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose() } }) }
  worn.delete(object); delete object.userData.holo
}
function takeOff(object, { seconds = 0, from = 'nothing' } = {}) {
  const s = worn.get(object); if (!s) return object
  if (seconds > 0) {
    // Back into the real plant: draw it under the hologram while that goes.
    const { look, options } = s; if (from === 'real') { const q = object.userData.holo; setHologram(object, look, { ...options, color: options.color ?? (look.own ? undefined : q.color), from: 'real', seconds: 1 }) }
    const now = worn.get(object), q = object.userData.holo; now.done = false; now.after = null; q.turn = { at: clock.t, seconds, from: 1, to: 0 }; return object
  }
  const age = object.userData.plant?.age; undress(object)
  // It may have grown up, or been made young, while it was a hologram.
  if (age !== undefined && Array.isArray(object.material) && !object.userData.play && OWN.every(k => object.geometry.attributes[k])) object.material = wardrobe.get(object.geometry)?.of(age < 1) ?? plantMaterials(age < 1, object.userData.plant.fourth?.o.view)
  return object
}
wire('hologram', (plant, v) => { const o = typeof v === 'string' ? { look: v } : v === true ? {} : v; setHologram(plant, o.look ?? 'auto', o) })
/** What an object is shown as: { look, shown 0..1 } or null. */
export const hologramOn = object => { const q = object.userData.holo; return q ? { look: q.look, shown: q.shown, color: q.color, strength: q.strength, speed: q.speed } : null }
/** Change color, strength or speed of a hologram without building it again. */
export function tuneHologram(object, { color, strength, speed } = {}) {
  const q = object.userData.holo; if (!q) return object
  if (color !== undefined) Object.assign(q, coloursOf(LOOK[q.look], color)); if (strength !== undefined) q.strength = strength; if (speed !== undefined) q.speed = speed; return object
}
/** Let the hologram come in again (to 1) or fade out where it stands (to 0), over some seconds. */
export function materialise(object, seconds = 2.4, to = 1) { const q = object.userData.holo, s = worn.get(object); if (q && s) { s.done = false; s.after ??= null; q.turn = { at: clock.t, seconds, from: 1 - to, to }; if (to === 0) s.done = true } return object }

function boxOf(object) {
  if (object.isMesh) { const g = object.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.clone() }
  if (object.levels?.length) return boxOf(object.levels[0].object)
  const b = new THREE.Box3(), into = new THREE.Matrix4(), one = new THREE.Box3(); object.updateWorldMatrix(true, true); into.copy(object.matrixWorld).invert()
  object.traverse(m => { if (m.isMesh && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(one.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(into)) } }); return b.isEmpty() ? new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)) : b
}

// ------------------------------------------------------------ what it stands on

const part = (g, m, order) => { const o = new THREE.Mesh(g, m); o.userData.holoPart = o.userData.own = true; o.raycast = () => {}; o.renderOrder = order; o.frustumCulled = false; return o }
const facts3 = () => ({ color: vec('color', [0.5, 0.8, 1]), accent: vec('accent', [1, 1, 1]), deep: vec('deep'), power: num('strength', 1), shown: num('shown', 1), T: uniform(0).onObjectUpdate(moving) })

/** A disc of light on the floor and, for a projector, the cone it stands in: 200 triangles together. */
function projector({ ring, grid, dial, cone, waves, dark }, box, look) {
  const o = new THREE.Group(), r = Math.max(0.05, Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2, (box.max.y - box.min.y) * 0.22) * 1.12, y = box.min.y, f = facts3(); o.userData.holoPart = true; o.name = 'hologram base'
  const at = uv().sub(0.5).mul(2), d = at.length(), a = at.y.atan(at.x), px = d.fwidth(), ringAt = (q, w = 1.4) => d.sub(q).abs().div(px).sub(w / 2).oneMinus().clamp(0, 1), turnA = a.div(Math.PI * 2).add(0.5)
  let l = ringAt(0.96, 2).add(ringAt(0.9).mul(0.4)), fill = smoothstep(1, 0.1, d).mul(0.05)
  if (dial) { const ticks = line(turnA.mul(72), 1.4).mul(step(0.86, d)).mul(step(d, 0.93)), big = line(turnA.mul(12), 2.2).mul(step(0.78, d)).mul(step(d, 0.93)); l = l.add(ticks.mul(0.7)).add(big).add(ringAt(0.6).mul(0.35)) }
  if (ring) { const run = turnA.add(f.T.mul(0.03)).fract(), arc = step(run, 0.3).add(step(0.5, run).mul(step(run, 0.62))); l = l.add(ringAt(0.8, 3).mul(arc)).add(ringAt(0.66).mul(0.4)).add(line(turnA.mul(120), 1).mul(step(0.7, d)).mul(step(d, 0.74)).mul(0.4)) }
  if (grid) { const g = at.mul(9); l = l.mul(0.7).add(max(line(g.x, 1), line(g.y, 1)).mul(smoothstep(0.96, 0.4, d)).mul(0.45)) }
  if (waves) { const t = f.T.div(4.2).fract().mul(1.5), w = t.sub(d); l = l.add(w.mul(w).mul(-900).exp().mul(1.2)).add(line(d.mul(8), 1).mul(0.25)) }
  const cut = step(d, 1), c = f.color.mul(l.mul(0.42)).add(f.accent.mul(l.mul(l)).mul(0.06)).add(f.color.mul(fill)), disc = lightBlend(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })); put(disc, vec4(c.mul(cut), (dark ? float(0.55) : fill.mul(1.6).add(0.12).add(hologram.day.mul(0.35))).mul(cut)).mul(f.power).mul(f.shown))
  const floorAt = part(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate((box.min.x + box.max.x) / 2, y + r * 0.012, (box.min.z + box.max.z) / 2), disc, -1); o.add(floorAt)
  if (cone) {
    const h = (box.max.y - box.min.y) * 1.02, g = new THREE.CylinderGeometry(r * 0.98, r * 0.34, h, 48, 1, true).translate((box.min.x + box.max.x) / 2, y + h / 2, (box.min.z + box.max.z) / 2), m = lightBlend(new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide })), v = uv().y, u = uv().x
    const shaft = sin(u.mul(Math.PI * 2 * 9).add(f.T.mul(0.2))).mul(0.5).add(0.5).mul(sin(u.mul(Math.PI * 2 * 5).sub(f.T.mul(0.13))).mul(0.5).add(0.5)), face = normalView.dot(positionView.negate().normalize()).abs(), k = pow(v.oneMinus().max(1e-4), 1.6).mul(shaft.mul(0.75).add(0.3)).mul(smoothstep(0, 0.5, face)).mul(0.2)
    put(m, vec4(f.color.mul(k), k.mul(0.15)).mul(f.power).mul(f.shown)); o.add(part(g, m, -1))
  }
  void look; return o
}

/** Flakes of ash and sparks that leave the plant and climb. */
function rising(object, look, was) {
  void was; const d = dataOf(object); if (!d?.rise) return null
  const e = pointsOf(d, { count: 700 }), g = toGeometry(e); g.setAttribute('holo', new THREE.BufferAttribute(e.holo, 4)); const S = pixel({ look: { ...look, shape: 'points' }, ours: true }), h = S.holo, m = lightBlend(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }))
  const t = S.T.mul(h.w.mul(0.08).add(0.07)).add(h.w.mul(17)).fract(), life = varying(t), own = varying(h.w)
  m.positionNode = Fn(() => { const a = h.w.mul(40).add(t.mul(7)); return positionGeometry.add(vec3(sin(a).mul(0.05).mul(t), t.mul(0.5).add(t.mul(t).mul(0.25)), cos(a.mul(1.3)).mul(0.05).mul(t)).mul(S.height)) })()
  m.vertexNode = Fn(() => { const p = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(positionLocal, 1))).toVar(), s = h.z.mul(2.6).mul(dpr).mul(t.mul(-0.5).add(1.1)); p.xy.addAssign(h.xy.mul(s).div(screenSize).mul(p.w)); return p })()
  const spark = step(0.55, own), k = smoothstep(0, 0.08, life).mul(smoothstep(1, 0.45, life)), soft = smoothstep(1, 0.35, h.xy.length()).mul(k).mul(S.v.mul(0.5).add(0.5)); put(m, vec4(mix(S.deep.mul(1.5), mix(S.accent, S.color, life).mul(1.5), spark).mul(soft), soft.mul(spark.oneMinus()).mul(0.6)).mul(num('strength', 1)).mul(num('shown', 1)))
  const o = part(g, m, 1); return o
}

/** A ruler, a width bar and leaders with words, on a sheet that turns to the eye about the plant's axis. */
function callouts(object, box, genome, height) {
  const P = [], U = [], K = [], I = [], w = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z), lo = box.min.y, tall = box.max.y - lo, size = Math.max(tall, w * 1.6), t = size * 0.003, quad = (x0, y0, x1, y1, uvs, k) => { const n = P.length / 3; P.push(x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0); U.push(...uvs); K.push(k, k, k, k); I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3) }
  const bar = (x0, y0, x1, y1, k = 0) => quad(x0, y0, x1, y1, [-1, -1, -1, -1, -1, -1, -1, -1], k)
  const words = (text, x, y, h, k = 1, left = true) => { const s = [...text.toUpperCase()], a = h * 0.6; if (!left) x -= s.length * a; s.forEach((ch, i) => { const n = SIGNS.indexOf(ch); if (n < 0 || ch === ' ') return; const c = n % 8 / 8, r = Math.floor(n / 8) / 8, e = 1 / 8, q = 0.012; quad(x + i * a - h * 0.17, y - h / 2, x + i * a + h * 0.83, y + h / 2, [c + q * 0, 1 - r - e, c + e, 1 - r - e, c, 1 - r, c + e, 1 - r], k) }) }
  const say = v => v >= 1 ? `${v.toFixed(2)} m` : v >= 0.02 ? `${(v * 100).toFixed(1)} cm` : `${(v * 1000).toFixed(1)} mm`, h = size * 0.034, x = w * 1.12 + size * 0.03, nice = tall / 5, pow10 = 10 ** Math.floor(Math.log10(nice)), every = [1, 2, 5, 10].map(k => k * pow10).find(k => k >= nice)
  bar(x - t / 2, lo, x + t / 2, lo + tall); for (const y of [lo, lo + tall]) bar(x - size * 0.022, y - t / 2, x + size * 0.022, y + t / 2)
  for (let y = every; y < tall * 0.97; y += every) { bar(x - size * 0.012, lo + y - t / 2, x, lo + y + t / 2); words(say(y), x + size * 0.016, lo + y, h * 0.72, 0.55) } words(say(tall), x + size * 0.03, lo + tall, h)
  const y = lo - size * 0.045; bar(-w, y - t / 2, w, y + t / 2); for (const q of [-w, w]) bar(q - t / 2, y - size * 0.018, q + t / 2, y + size * 0.018); words(say(w * 2), -h * 1.6, y - h * 0.9, h)
  // Leaders: a dot on the plant, a slanted line, a word.
  const lead = (px, py, tx, ty, text, small) => { const l = Math.hypot(tx - px, ty - py) || 1, ux = -(ty - py) / l * t / 2, uy = (tx - px) / l * t / 2, n = P.length / 3; P.push(px - ux, py - uy, 0, tx - ux, ty - uy, 0, px + ux, py + uy, 0, tx + ux, ty + uy, 0); U.push(-1, -1, -1, -1, -1, -1, -1, -1); K.push(1, 1, 1, 1); I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); bar(px - t * 2, py - t * 2, px + t * 2, py + t * 2, 1); const end = tx - text.length * h * 0.6 - h * 0.2; bar(end, ty - t / 2, tx, ty + t / 2, 1); words(text, tx - h * 0.2, ty + h * 0.62, h, 1, false); if (small) words(small, tx - h * 0.2, ty - h * 0.5, h * 0.7, 0.55, false) }
  const c = object.userData.plant?.centre ?? [0, lo + tall / 2, 0]; lead(0, lo + tall * 0.95, -w * 0.62, lo + tall * 1.07, (genome?.name?.common ?? object.name ?? 'Specimen').slice(0, 22), genome ? `${genome.family} no. ${genome.seed}`.slice(0, 30) : ''); lead(0, Math.min(c[1], lo + tall * 0.7), -w * 1.06, lo + tall * 0.42, 'heart', say(c[1] - lo)); lead(0, lo + tall * 0.03, -w * 0.9, lo + tall * 0.14, 'root')
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I)
  const m = lightBlend(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })), f = facts3(), k = varying(attribute('kind', 'float')), right = vec3(modelViewMatrix.element(0).x, 0, modelViewMatrix.element(2).x).normalize()
  m.positionNode = right.mul(positionGeometry.x).add(vec3(0, positionGeometry.y, 0)); const ink = select(uv().x.lessThan(0), float(1), texture(signs(), uv()).x), a = ink.mul(select(k.greaterThan(0.9), float(1), float(0.72))).mul(smoothstep(0.5, 1, f.shown)); put(m, vec4(mix(f.color, f.accent, step(0.9, k)).mul(a), a.mul(0.85)).mul(f.power)); void height
  return part(g, m, 2)
}
