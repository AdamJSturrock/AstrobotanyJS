// What a mesh cannot do by itself: a doorway tree's arch as a real portal, and every folklore plant (src/families/magic.js) keeping
// its rule. The rules and the geometry of doorways are in src/magic.js, without three.js. WebGPU and WebGL2.
//
//   const portal = createPortal(tree, otherTree, { scene: otherScene })     // or createPortal(tree) for a painted place
//   const spell = createSpell({ family: 'phoenixfern', seed: 106 })         // a plant that runs its own rule
//   each frame: portal.update(renderer, scene, camera, dt); spell.update(dt, { camera, hand }); renderer.render(scene, camera)
import * as THREE from 'three/webgpu'
import { abs, attribute, clamp, cos, exp, float, fract, hash, instanceIndex, length, mix, mx_noise_float, positionGeometry, positionWorld, reflector, sin, smoothstep, texture, uniform, uniformArray, uv, vec2, vec3, vec4 } from 'three/tsl'
import { grow } from '../grow.js'
import { clipAt, createRule, cropView, crossedDoor, mimic, MAGIC_RULES, statesOf, throughDoor, vistaSheet } from '../magic.js'
import { plantMaterial, plantMaterials } from './material.js'
import { createPlant, setAge } from './plant.js'

const V = () => new THREE.Vector3(), M4 = () => new THREE.Matrix4(), soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mark = object => { let m = null; object.traverse?.(o => { m ??= o.userData.plant?.magic }); return m }
/** The frame of a doorway in the world: +z looks out of it, +y is up. */
const frameOf = (object, m, out) => { object.updateWorldMatrix(true, false); return out.makeBasis(V().fromArray(m.x), V().fromArray(m.y), V().fromArray(m.z)).setPosition(...m.o).premultiply(object.matrixWorld) }
/** A pointed arch, for a doorway of your own making. */
export const archOutline = (width = 2, height = 3, point = 0.6, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI, c = Math.cos(a); return [-Math.sign(c) * Math.abs(c) ** (1 - point * 0.4) * width / 2, height * Math.sin(a) ** 0.8] })

/** The opening as rings about its middle: position in its plane, ring 0 the middle .. 1 the wood, way: the angle as [cos, sin]. Twice, once for each face. */
function openingGeometry(outline, thick, rings = 14) {
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], closed = outline.length > 2 && Math.hypot(outline[0][0] - outline.at(-1)[0], outline[0][1] - outline.at(-1)[1]) < 1e-6 ? outline.slice(0, -1) : outline
  const rim = []; closed.forEach((p, i) => { const q = closed[(i + 1) % closed.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / (Math.max(...ys) - Math.min(...ys)) * 24)); for (let k = 0; k < n; k++) rim.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]) })
  const N = rim.length, pos = [], ring = [], idx = []; for (const side of [1, -1]) { const base = pos.length / 3; for (let r = 0; r <= rings; r++) { const t = (r / rings) ** 0.75; for (const p of rim) { const x = p[0] - c[0], y = p[1] - c[1], l = Math.hypot(x, y) || 1; pos.push(c[0] + x * t, c[1] + y * t, side * thick); ring.push(t, x / l, y / l) } } for (let r = 0; r < rings; r++) for (let i = 0; i < N; i++) { const a = base + r * N + i, b = base + r * N + (i + 1) % N, d = a + N, e = b + N; side > 0 ? idx.push(a, d, e, a, e, b) : idx.push(a, e, d, a, b, e) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ring', new THREE.Float32BufferAttribute(ring, 3)); g.setIndex(idx); g.computeBoundingSphere(); return { geometry: g, rim, centre: c }
}
/** A skirt round the opening: across 0 at the rim .. 1 outwards (in the plane) or away from it (along its normal). */
function skirt(rim, centre, reach, along) {
  const N = rim.length, pos = [], at = [], idx = [], rows = 6, turn = rim.map(p => Math.atan2(p[1] - centre[1], p[0] - centre[0]) / 6.2832 + 0.5)
  for (const side of along ? [1, -1] : [0]) { const base = pos.length / 3; for (let r = 0; r <= rows; r++) { const t = r / rows; for (let i = 0; i < N; i++) { const x = rim[i][0] - centre[0], y = rim[i][1] - centre[1], l = Math.hypot(x, y) || 1, k = along ? 1 + 0.1 * t : (l + reach * t) / l; pos.push(centre[0] + x * k, centre[1] + y * k, side * reach * t); at.push(t, turn[i]) } } for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) { const a = base + r * N + i, b = base + r * N + (i + 1) % N; idx.push(a, a + N, b + N, a, b + N, b) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('across', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g
}
const additive = o => Object.assign(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), o)

/**
 * createPortal(doorway, exit, options) -> Portal, a live view of another place through the exact shape of an opening.
 *
 * doorway: a doorwaytree (or a moonwell: its pool is an opening too) from createPlant or createSpell; or any Object3D with options.outline,
 *   [[x, y], ...] in the object's own xy plane, its +z looking out (archOutline() makes one).
 * exit: what the other end is: another doorway; any Object3D or Matrix4 whose +z looks out of the other end; a camera, for the view it has;
 *   or nothing, for the painted place that goes with the plant.
 * options: scene (the scene the exit stands in; left out, the one you pass to update()), outline, look (a painted place, see vistaSheet),
 *   color, near and far (metres: live inside near, a still picture beyond far, blended between), live (pictures a second while near, 60),
 *   rest (seconds between still pictures, 3; 0 for one only), size (the longest side of the live picture, 1024), scale (its share of
 *   the screen's pixels, 0.75), motes, shaft (light on the ground), light (a point light, 0 for none), open (start open, true),
 *   onEnter({ portal, matrix, from, at, traveller }), onHum(level 0..1).
 *
 * portal.update(renderer, scene, camera, dt, traveller) once a frame before you render. traveller: who may walk through (an Object3D
 *   or a Vector3; the camera if left out). When they do, onEnter gets the matrix that takes anything from here to there; update() also
 *   returns the event { type: 'portal', what: 'enter', plant, at, matrix, from }. portal.carry(object, matrix) moves an object by it.
 * portal.open(), portal.close(), portal.dispose(). portal.stats: { live, still, pixels, drawn }.
 */
export function createPortal(doorway, exit = null, options = {}) { return new Portal(doorway, exit, options) }

export class Portal {
  constructor(doorway, exit, o) {
    const m = mark(doorway), outline = o.outline ?? m?.outline; if (!outline) throw new Error('createPortal: this object has no opening. Give one of the plants that have (doorwaytree, moonwell) or options.outline.')
    this.doorway = doorway; this.mark = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], ...(o.outline ? {} : m) }; this.outline = outline; this.exit = exit; this.scene = o.scene ?? null; this.onEnter = o.onEnter ?? null; this.onHum = o.onHum ?? null
    const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]), W = Math.max(...xs) - Math.min(...xs), T = Math.max(...ys) - Math.min(...ys), flat = Math.abs(this.mark.z[1]) > 0.7; this.width = W; this.tall = T
    this.options = { near: T * 2.4, far: T * 4, live: 60, rest: 3, size: 1024, scale: 0.75, motes: 90, shaft: !flat, light: 1, ...o }; this.stats = { live: 0, still: 0, pixels: 0, drawn: 0 }
    const color = this.color = new THREE.Color(...(o.color ? new THREE.Color(o.color).toArray() : m?.light ?? [0.3, 0.9, 1])), thick = this.mark.thick ?? T * 0.004, { geometry, rim, centre } = openingGeometry(outline, thick); this.centre = centre
    this.root = new THREE.Group(); this.root.name = 'portal'; this.root.matrixAutoUpdate = false; this.root.matrix.makeBasis(V().fromArray(this.mark.x), V().fromArray(this.mark.y), V().fromArray(this.mark.z)).setPosition(...this.mark.o); doorway.add(this.root)

    // ---- pictures: one live, one kept
    const target = () => new THREE.RenderTarget(64, 64, { type: THREE.HalfFloatType, samples: 0 }); this.live = target(); this.kept = target()
    const u = this.u = { t: uniform(0), open: uniform(o.open === false ? 0 : 1), burst: uniform(1), color: uniform(color), blend: uniform(0), ready: uniform(0), live: uniform(M4()), kept: uniform(M4()), eye: uniform(V()), calm: uniform(1) }
    this.goal = u.open.value; this.time = 0

    // ---- the opening
    const ring = attribute('ring', 'vec3'), r = ring.x, p = positionGeometry.xy, q = p.sub(vec2(...centre)), way = q.div(q.length().max(1e-4))
    // A slow pull towards the middle: the field turns faster the nearer it is, and drifts inwards.
    const swirl = mix(q.div(vec2(W / 2, T / 2)).length(), r, 0.3), lean = swirl.max(0.05).log().mul(1.7).add(u.t.mul(0.35)), cw = cos(lean), sw = sin(lean), arm = vec2(way.x.mul(cw).sub(way.y.mul(sw)), way.x.mul(sw).add(way.y.mul(cw)))
    const n1 = mx_noise_float(vec3(arm.mul(1.9), swirl.mul(2.6).add(u.t.mul(0.42)))), n2 = mx_noise_float(vec3(arm.mul(4.3).add(n1.mul(0.9)), swirl.mul(5).add(u.t.mul(0.7)))), thread = float(1).sub(abs(n1.add(n2.mul(0.5))).mul(2.2)).saturate().pow(3)
    const ripple = sin(swirl.mul(26).sub(u.t.mul(2.6)).add(n1.mul(5))), bend = arm.mul(ripple.mul(0.35).add(n2)).mul(r.pow(4).mul(0.028).add(0.0022)).mul(u.calm).add(way.mul(float(1).sub(u.open).mul(0.06)))
    const see = (tex, matrix, s) => { const c = matrix.mul(vec4(positionGeometry.xy.add(bend.mul(T).mul(s)), 0, 1)), a = c.xy.div(c.w.max(1e-4)).mul(0.5).add(0.5), at = vec2(a.x, a.y.oneMinus()); return texture(tex, clamp(at, 0.002, 0.998)).rgb }
    // Light splits a little where it bends, only near the rim.
    const split = (tex, matrix) => vec3(see(tex, matrix, 0.72).r, see(tex, matrix, 1).g, see(tex, matrix, 1.3).b)
    // The painted place, layer behind layer.
    const look = o.look ?? m?.place, painted = !!look; let vista = u.color.mul(0.12)
    if (look) {
      const sheet = this.sheet = vistaSheet(look, 128), tex = this.sheetTexture = new THREE.DataTexture(sheet.data, sheet.width, sheet.height, THREE.RGBAFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true
      const e = u.eye, view = e.sub(vec3(positionGeometry.xy, 0)), slide = view.xy.div(view.z.abs().max(T * 0.12)), at0 = flat ? vec2(p.x.div(W).mul(1), p.y.div(W).add(0.5)) : vec2(p.x.div(T), p.y.div(T)); let c = null
      ;[1.1, 0.78, 0.56, 0.38, 0.22, 0.12].forEach((deep, k) => { const w = at0.sub(slide.mul(deep * 0.3)).add(bend.mul(0.8)), s = clamp(w.x.div(1.6).add(0.5), 0.012, 0.988).add(k).div(sheet.layers), v = clamp(w.y.add(0.15).div(1.3), 0.01, 0.99), l = texture(tex, vec2(s, v)), rgb = l.rgb.mul(l.rgb); c = c ? mix(c, rgb, smoothstep(0.35, 0.65, l.a)) : rgb }); vista = c.mul(1.15)
    }
    const window_ = exit ? mix(vista, mix(split(this.kept.texture, u.kept), split(this.live.texture, u.live), u.blend), u.ready) : vista
    // Opening eats outwards from the middle with a ragged, burning edge.
    const gap = u.open.mul(1.25).sub(r).add(n1.mul(0.13).mul(sin(u.open.mul(3.1416)).max(0))), shown = smoothstep(0, 0.05, gap), burn = exp(gap.sub(0.03).div(0.07).pow(2).negate()).mul(smoothstep(0, 0.04, u.open)).mul(smoothstep(1.02, 0.9, u.open))
    const rimLine = exp(float(1).sub(r).div(0.026).pow(2).negate()), rimGlow = exp(float(1).sub(r).mul(-9)), flick = sin(u.t.mul(7).add(way.x.mul(4))).mul(sin(u.t.mul(4.3).add(way.y.mul(5)))).mul(0.12).add(0.94), hot = mix(u.color, vec3(1), 0.55)
    const veil = u.color.mul(thread.mul(r.pow(2.6).mul(0.95).add(0.03))).add(u.color.mul(rimGlow.mul(0.42).mul(n2.mul(0.4).add(0.8)))).add(hot.mul(rimLine).mul(1.5).mul(flick)), shutLight = u.color.mul(thread.mul(0.6).add(0.05)).add(u.color.mul(0.03)).add(hot.mul(rimLine).mul(0.8)), glare = u.burst.oneMinus().pow(3)
    const surface = new THREE.MeshBasicNodeMaterial({ side: THREE.FrontSide, fog: false }); surface.colorNode = mix(shutLight, window_.add(veil), shown).add(hot.mul(burn).mul(2.6)).add(hot.mul(glare).mul(float(1.3).sub(r)).mul(1.6))
    this.surface = new THREE.Mesh(geometry, surface); this.surface.name = 'opening'; this.root.add(this.surface)

    // ---- light that leaves the opening: a wave across the wood, streaks out of both faces, a pool on the ground, motes going in
    const across = attribute('across', 'vec2'), A = across.x, B = across.y, seam = B.mul(6.2832), hiss = mx_noise_float(vec3(cos(seam).mul(3), sin(seam).mul(3), u.t.mul(0.6))), wave = u.burst.mul(1.25), shock = exp(A.sub(wave).div(0.09).pow(2).negate()).mul(u.burst.oneMinus())
    const halo = additive({ side: THREE.DoubleSide }); halo.colorNode = hot.mul(shock).mul(2).add(u.color.mul(exp(A.mul(-5)).mul(0.3).mul(hiss.mul(0.5).add(0.8)).mul(u.open))).mul(A.oneMinus()); this.halo = new THREE.Mesh(skirt(rim, centre, T * 0.42, false), halo)
    const streak = mx_noise_float(vec3(cos(seam).mul(9), sin(seam).mul(9), u.t.mul(0.35))).mul(0.5).add(0.5).pow(2.5), plume = additive(); plume.colorNode = mix(u.color, vec3(1), 0.25).mul(streak).mul(A.oneMinus().pow(2.2)).mul(u.open.mul(0.16).add(u.burst.oneMinus().mul(1.3))).mul(smoothstep(0, 0.06, A)); this.plume = new THREE.Mesh(skirt(rim, centre, T * (flat ? 0.55 : 0.75), true), plume)
    this.halo.renderOrder = this.plume.renderOrder = 3; this.root.add(this.halo, this.plume)
    if (this.options.shaft) {
      const L = T * 1.5, g = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), glow = additive({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x = uv().x.mul(2).sub(1), z = uv().y.mul(2).sub(1).abs(), wide = z.mul(0.62).add(0.38), inside = smoothstep(1, 0.35, abs(x).div(wide)), play = mx_noise_float(vec3(x.mul(3), z.mul(5).sub(u.t.mul(0.3)), u.t.mul(0.25))).mul(0.35).add(0.75)
      glow.colorNode = mix(u.color, vec3(1), 0.2).mul(inside).mul(z.oneMinus().pow(1.7)).mul(smoothstep(0.0, 0.05, z)).mul(play).mul(u.open.mul(0.42).add(u.burst.oneMinus().mul(0.9))); this.pool = new THREE.Mesh(g, glow); this.pool.scale.set(W * 2.2, 1, L * 2); this.pool.position.set(centre[0], Math.min(...ys) + T * 0.006, 0); this.pool.renderOrder = 2; this.root.add(this.pool)
    }
    if (this.options.motes) {
      const n = this.options.motes, mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), id = instanceIndex.toFloat(), h = k => hash(id.add(k * 37.7)), age = fract(u.t.mul(h(1).mul(0.12).add(0.09)).add(h(2))), side = h(3).greaterThan(0.5).select(float(1), float(-1)), a = h(4).mul(6.2832), out = age.oneMinus(), wind_ = age.mul(age).mul(5).add(a)
      // They start wide of the opening, drift, then fall in along a tightening spiral.
      const rad = out.pow(0.7).mul(h(5).mul(0.55).add(0.35)).mul(T * 0.95), depth = out.pow(1.4).mul(h(6).mul(0.9).add(0.15)).mul(T * 0.9), base = vec3(cos(wind_).mul(rad).mul(W / T).add(centre[0]), sin(wind_).mul(rad).add(centre[1]), depth.mul(side).add(side.mul(thick * 1.5))), bob = sin(u.t.mul(1.7).add(a)).mul(out).mul(T * 0.02)
      mat.positionNode = base.add(vec3(0, bob, 0)); mat.scaleNode = smoothstep(0, 0.15, age).mul(smoothstep(0, 0.12, out)).mul(h(7).mul(0.7).add(0.5)).mul(T * 0.017).mul(u.open); const d = length(uv().sub(0.5)).mul(2); mat.colorNode = vec4(hot.mul(exp(d.mul(d).mul(-5))).mul(1.5), 1)
      this.motes = new THREE.Sprite(mat); this.motes.count = n; this.motes.frustumCulled = false; this.motes.renderOrder = 4; this.root.add(this.motes)
    }
    if (this.options.light) { this.lamp = new THREE.PointLight(color, 0, T * 3.4, 1.6); this.lamp.position.set(centre[0], centre[1] * (flat ? 1 : 0.85) , T * 0.28); this.root.add(this.lamp) }

    this.camera = new THREE.PerspectiveCamera(); this.camera.matrixAutoUpdate = false; this.camera.matrixWorldAutoUpdate = false; this.here = M4(); this.there = M4(); this.across = M4(); this.side = 0; this.since = 1e9; this.lastLive = -1e9; this.was = null; this.busy = false; this.painted = painted
  }
  /** Where the other end is, in the world. */
  exitFrame() {
    const e = this.exit; this.sill = this.tall * 0.002; if (!e) return null; if (e.isMatrix4) return this.there.copy(e); if (e.isCamera) { e.updateWorldMatrix(true, false); return this.there.copy(e.matrixWorld).multiply(M4().makeRotationY(Math.PI)) }
    const m = e.isPortal ? e.mark : mark(e), object = e.isPortal ? e.doorway : e; this.sill = (m?.thick ?? 0) * 1.6 + this.tall * 0.002; return m?.o ? frameOf(object, m, this.there) : (object.updateWorldMatrix(true, false), this.there.copy(object.matrixWorld))
  }
  get isPortal() { return true }
  open() { if (this.goal < 1) { this.goal = 1; this.u.burst.value = 0 } return this }
  close() { this.goal = 0; return this }
  /** Move an object (or a camera) from here to the same place at the other end. */
  carry(object, matrix = this.across) { object.updateWorldMatrix(true, false); const m = matrix.clone().multiply(object.matrixWorld); if (object.parent) m.premultiply(object.parent.matrixWorld.clone().invert()); m.decompose(object.position, object.quaternion, object.scale); object.updateMatrixWorld(true); return object }
  /** The camera at the other end that sees what `eye` sees through the opening. Returns null when nothing of the opening is in view. */
  aim(eye, renderer) {
    const c = this.camera, here = this.here.elements, gpu = renderer.coordinateSystem === THREE.WebGPUCoordinateSystem, view = throughDoor(here, this.exitFrame().elements); if (!view) return null
    this.across.fromArray(view); const old = eye.coordinateSystem; void old
    c.copy(eye, false); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.coordinateSystem = renderer.coordinateSystem; if (eye.coordinateSystem !== renderer.coordinateSystem) c.updateProjectionMatrix()
    const P = c.projectionMatrix.clone(), seen = P.clone().multiply(eye.matrixWorldInverse).multiply(this.here)
    // Only the part of the screen the opening covers is drawn, so a small doorway makes a small picture.
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1, cut = false; const v = new THREE.Vector4(); for (const q of this.outline) { v.set(q[0], q[1], 0, 1).applyMatrix4(seen); if (v.w < 1e-3) { cut = true; break } x0 = Math.min(x0, v.x / v.w); x1 = Math.max(x1, v.x / v.w); y0 = Math.min(y0, v.y / v.w); y1 = Math.max(y1, v.y / v.w) }
    if (cut) { x0 = y0 = -1; x1 = y1 = 1 } else { const px = (x1 - x0) * 0.04 + 0.01, py = (y1 - y0) * 0.04 + 0.01; x0 = Math.max(-1, x0 - px); x1 = Math.min(1, x1 + px); y0 = Math.max(-1, y0 - py); y1 = Math.min(1, y1 + py) } if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return null
    const small = cropView(P.elements, x0, y0, x1, y1), shot = M4().fromArray(small).multiply(eye.matrixWorldInverse).multiply(this.here)
    c.matrixWorld.copy(eye.matrixWorld).premultiply(this.across); c.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert()
    // Cut away whatever stands between that camera and the far opening.
    const n = V().setFromMatrixColumn(this.there, 2).normalize(), o = V().setFromMatrixPosition(this.there), behind = n.dot(c.position.clone().sub(o)); if (behind > 0) n.negate()
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, o.addScaledVector(n, this.sill)).applyMatrix4(c.matrixWorldInverse), cutAt = clipAt(small, [plane.normal.x, plane.normal.y, plane.normal.z, plane.constant], gpu)
    c.projectionMatrix.fromArray(cutAt ?? small); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return { shot, w: (x1 - x0) / 2, h: (y1 - y0) / 2 }
  }
  shoot(renderer, scene, eye, target, scale, size) {
    const a = this.aim(eye, renderer); if (!a) return null
    const b = renderer.getDrawingBufferSize(new THREE.Vector2()), k = Math.min(1, size / Math.max(b.x * a.w * scale, b.y * a.h * scale)), w = Math.max(16, Math.ceil(b.x * a.w * scale * k)), h = Math.max(16, Math.ceil(b.y * a.h * scale * k)); if (target.width !== w || target.height !== h) target.setSize(w, h)
    // What must not be in the picture: this opening (it would look into itself). Other openings show what they last saw.
    const old = renderer.getRenderTarget(), shadows = renderer.shadowMap?.autoUpdate, seen = this.root.visible, tone = renderer.toneMapping; this.busy = true; this.root.visible = false; if (renderer.shadowMap && this.scene) renderer.shadowMap.autoUpdate = shadows; let twin = this.exit?.isPortal ? this.exit.root : null; this.exit?.traverse?.(x => { if (x.name === 'portal') twin ??= x }); const t0 = twin?.visible; if (twin) twin.visible = false
    try { renderer.setRenderTarget(target); renderer.render(this.scene ?? scene, this.camera) } finally { renderer.setRenderTarget(old); renderer.toneMapping = tone; this.root.visible = seen; if (twin) twin.visible = t0; this.busy = false }
    this.stats.pixels = w * h; this.stats.drawn++; return a.shot
  }
  update(renderer, scene, camera, dt = 1 / 60, traveller = camera) {
    if (this.busy) return []
    const u = this.u, o = this.options; this.time += dt; u.t.value = this.time; const was = u.open.value; u.open.value = this.goal > was ? Math.min(1, was + dt * 0.75) : Math.max(0, was - dt * 1.4); u.burst.value = Math.min(1, u.burst.value + dt * 0.9)
    if (this.lamp) this.lamp.intensity = o.light * this.tall * this.tall * (0.55 * u.open.value + 1.6 * (1 - u.burst.value) ** 2) * (0.95 + 0.05 * Math.sin(this.time * 5))
    frameOf(this.doorway, this.mark, this.here); camera.updateWorldMatrix(true, false); const eye = V().setFromMatrixPosition(camera.matrixWorld), own = eye.clone().applyMatrix4(this.here.clone().invert()), far = Math.hypot(Math.max(0, Math.abs(own.x - this.centre[0]) - this.width / 2), Math.max(0, Math.abs(own.y - this.centre[1]) - this.tall / 2), own.z) * V().setFromMatrixColumn(this.here, 0).length(); u.eye.value.copy(own)
    this.onHum?.(u.open.value * soft(o.far * 1.4, this.tall * 0.4, far))
    if (this.exit) {
      const side = own.z >= 0 ? 1 : -1, P = M4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), ball = this.surface.geometry.boundingSphere.clone().applyMatrix4(this.here), inView = new THREE.Frustum().setFromProjectionMatrix(P, camera.coordinateSystem).intersectsSphere(ball); this.since += dt
      if (side !== this.side) { this.side = side; this.since = 1e9 }
      if (inView && u.open.value > 0.02) {
        // The kept picture is taken from a good spot in front, so from far off it is right enough at any angle.
        if (this.since > (o.rest || 1e8) && (u.ready.value === 0 || far > o.near || this.since > 1e8)) { const e = new THREE.PerspectiveCamera(2 * Math.atan(this.tall * 0.62 / (o.far * 0.9)) * 57.3, this.width / this.tall, 0.1, camera.far), at = V().set(this.centre[0], this.centre[1] + o.far * 0.12, side * o.far * 0.9).applyMatrix4(this.here); e.position.copy(at); e.up.setFromMatrixColumn(this.here, 1); e.lookAt(V().set(...this.centre, 0).applyMatrix4(this.here)); e.updateMatrixWorld(true); const shot = this.shoot(renderer, scene, e, this.kept, 1, Math.min(384, o.size)); if (shot) { u.kept.value.copy(shot); u.ready.value = 1; this.since = 0; this.stats.still++ } }
        const want = soft(o.far, o.near, far); if (want > 0 && this.time - this.lastLive >= 1 / o.live - 1e-3) { const shot = this.shoot(renderer, scene, camera, this.live, o.scale, o.size); if (shot) { u.live.value.copy(shot); this.lastLive = this.time; this.stats.live++; u.ready.value = 1 } }
        u.blend.value += Math.min(dt * 4, Math.max(-dt * 4, want - u.blend.value)); if (this.stats.still === 0) u.blend.value = 1
      }
    }
    // Did anyone walk through?
    const at = traveller.isVector3 ? traveller.clone() : traveller.getWorldPosition(V()), out = []; if (this.was && u.open.value > 0.6 && at.distanceTo(this.was) < this.tall * 3) {
      const hit = crossedDoor(this.here.elements, this.outline, this.was.toArray(), at.toArray()); if (hit) { const matrix = this.exit ? M4().fromArray(throughDoor(this.here.elements, this.exitFrame().elements)) : null, e = { type: 'portal', what: 'enter', plant: this.doorway, at: at.toArray(), from: hit.from, matrix, traveller }; out.push(e); this.onEnter?.({ portal: this, ...e }) }
    }
    this.was = traveller.isVector3 ? traveller.clone() : traveller.getWorldPosition(V()); return out
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.() }); this.live.dispose(); this.kept.dispose(); this.sheetTexture?.dispose() }
}

// ---------------------------------------------------------------- plants that keep their rule
/** Bring data grown at another value of the dial onto the scale of the first: pivots are stored as shares of the plant's own box. */
function alike(d, first) {
  const k = d.box / first.box; if (Math.abs(k - 1) < 1e-6) return d; const fit = a => { const o = new Int16Array(a); for (let i = 0; i < o.length; i++) if ((i & 3) < 3) o[i] = Math.max(-32767, Math.min(32767, Math.round(a[i] * k))); return o }
  return { ...d, root: fit(d.root), ride: d.ride && fit(d.ride), rise: d.rise && fit(d.rise) }
}
/** The vertices that differ between two states. */
const differ = (a, b) => { const out = []; for (let i = 0; i < a.count; i++) { const j = i * 3, q = i * 4; if (Math.abs(a.position[j] - b.position[j]) + Math.abs(a.position[j + 1] - b.position[j + 1]) + Math.abs(a.position[j + 2] - b.position[j + 2]) > 1e-5 || a.glow[q + 3] !== b.glow[q + 3] || a.glow[q] !== b.glow[q] || a.ink[q] !== b.ink[q] || a.ink[q + 1] !== b.ink[q + 1]) out.push(i) } return Uint32Array.from(out) }

/**
 * createSpell(plant, options) -> Spell: a folklore plant that keeps its rule. plant: { family, seed } or a genome of a family whose habitat is 'magic'.
 * options: detail (0.35), states (grown data for statesOf(genome, rule), in that order, if you grow them in a worker; else the first is grown
 *   now and one more a frame until all are there), mirror (mirrorbloom only: a live reflection, true), portal (a doorway or a pool: options for
 *   createPortal, with exit).
 * spell.mesh goes in your scene. spell.update(dt, { camera, hand, sun, lights, neighbours }) once a frame, all in the world: hand a Vector3 or null, sun a
 *   direction towards the light, lights Vector3s that wander past a memory willow, neighbours: magic things a wandwood points at (Object3D) and a changeling
 *   copies (plants). Returns events { type: 'spell', rule, what, plant, at (world), ... }.
 * spell.touch() touches it once. spell.say is what the rule is, in words.
 */
export function createSpell(plant, options = {}) { return new Spell(plant, options) }
export class Spell {
  static last = -1e9
  constructor(plant, { detail = 0.35, states = null, mirror = true, portal = null } = {}) {
    const d = plant.position ? plant : grow(plant, { detail }), rule = d.body.magic?.rule; if (!rule) throw new Error(`createSpell: ${d.genome.family} is not a magic plant.`)
    this.detail = detail; this.genome = d.genome; this.rule = rule; this.law = MAGIC_RULES[rule]; this.asked = null; this.tapped = 0
    this.load(states?.[0] ?? (this.law.keys.length > 1 ? grow(statesOf(d.genome, rule)[0].genome, { detail }) : d), states?.slice(1))
    this.brain = createRule(this.first); this.brain.value = this.law.rest; this.say = this.law.say; this.shown = null
    this.mesh = new THREE.Group(); this.mesh.name = d.genome.name.common; this.body = createPlant(this.first); this.mesh.add(this.body); this.mesh.userData.spell = this
    if (rule === 'memory') this.remember(); if (rule === 'mirror' && mirror) this.reflect(); if (portal && (rule === 'portal' || rule === 'pool')) this.portal = createPortal(this.body, portal.exit ?? null, portal)
  }
  load(first, rest = null) { this.first = first; this.want = statesOf(first.genome, this.rule); this.have = new Map([[this.want[0].value, { d: first, at: this.want[0].value }]]); this.todo = this.want.slice(1); rest?.forEach(d => this.take(this.todo.shift(), d)); this.pairs = new Map() }
  take(state, d) { if (!state) return; const f = this.first; if (d.count !== f.count || d.index.length !== f.index.length) return; this.have.set(state.value, { d: alike(d, f), at: state.value }); this.order = null }
  /** The two states a value lies between, and how far along. */
  between(v) {
    const L = this.order ??= [...this.have.values()].sort((a, b) => a.at - b.at), n = L.length; if (n < 2) return null
    if (this.law.loop) { v -= Math.floor(v); let i = L.findLastIndex(s => s.at <= v); if (i < 0) i = n - 1; const a = L[i], b = L[(i + 1) % n], span = ((b.at - a.at) % 1 + 1) % 1 || 1; return [a, b, ((v - a.at) % 1 + 1) % 1 / span] }
    v = Math.min(L[n - 1].at, Math.max(L[0].at, v)); const i = Math.min(n - 2, Math.max(0, L.findLastIndex(s => s.at <= v))); return [L[i], L[i + 1], (v - L[i].at) / (L[i + 1].at - L[i].at)]
  }
  /** Blend the mesh to a value of the dial. Only what differs is written, and only when it has moved. */
  pose(v) {
    const p = this.between(v); if (!p) return; const [a, b, t] = p, id = a.at + '>' + b.at; if (this.shown && this.shown.id === id && Math.abs(this.shown.t - t) < 0.004) return
    let q = this.pairs.get(id); if (!q) { const at = differ(a.d, b.d); let jump = null; if (this.law.wraps) { jump = new Uint8Array(at.length); const all = [...this.have.values()].sort((x, y) => x.at - y.at); for (let k = 0; k < at.length; k++) { const j = at[k] * 3, step = (x, y) => Math.hypot(x.position[j] - y.position[j], x.position[j + 1] - y.position[j + 1], x.position[j + 2] - y.position[j + 2]); let least = 1e9; for (let s = 0; s < all.length; s++) least = Math.min(least, step(all[s].d, all[(s + 1) % all.length].d)); jump[k] = step(a.d, b.d) > least * 3 + this.first.height * 0.004 ? 1 : 0 } } this.pairs.set(id, q = { at, jump }) }
    const g = this.body.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.attributes.ink.data, X = g.attributes.root.data, A = a.d, B = b.d, near = t < 0.5 ? A : B, before = this.shown?.pair, fresh = before !== q
    const write = (list, t2, jump) => { for (let k = 0; k < list.length; k++) { const i = list[k], j = i * 3, c = i * 4, w = i * 12, s = jump?.[k] ? (t2 < 0.5 ? 0 : 1) : t2, r = 1 - s; for (let n = 0; n < 3; n++) { P.array[j + n] = A.position[j + n] * r + B.position[j + n] * s; N.array[j + n] = A.normal[j + n] * r + B.normal[j + n] * s } for (let n = 0; n < 4; n++) { I.array[w + n] = A.ink[c + n] * r + B.ink[c + n] * s; I.array[w + 4 + n] = A.glow[c + n] * r + B.glow[c + n] * s; I.array[w + 8 + n] = A.skin[c + n] * r + B.skin[c + n] * s } } }
    // Leaving one pair of states for another, what the old pair moved has to be put where the new one has it.
    if (fresh && before) write(before.at, t, null); write(q.at, t, q.jump)
    if (this.near !== near && !this.law.wraps) { this.near = near; const R = near; for (let i = 0; i < R.count; i++) for (let n = 0; n < 4; n++) { X.array[i * 16 + n] = R.root[i * 4 + n]; if (R.ride) { X.array[i * 16 + 4 + n] = R.ride[i * 4 + n]; X.array[i * 16 + 8 + n] = R.rise[i * 4 + n] } } X.needsUpdate = true }
    P.needsUpdate = N.needsUpdate = I.needsUpdate = true; this.shown = { id, t, pair: q }
  }
  touch() { this.tapped = 0.12; return this }
  /** Grow it again with other genes (a wandwood that points elsewhere, a changeling with new neighbours) and change over. */
  become(genome) { const d = grow(this.rule === 'mimic' ? statesOf(genome, 'mimic')[0].genome : genome, { detail: this.detail }), old = this.first; this.genome = d.genome; if (this.rule === 'point' && d.count === old.count) { this.from = old; this.to = alike(d, old); this.moving = 0; this.first = d; return this } this.pending = d; return this }
  update(dt, env = {}) {
    const e = this.env ??= {}, inv = this.mesh.updateWorldMatrix(true, false) ?? M4().copy(this.mesh.matrixWorld).invert(), here = v => v && V().copy(v).applyMatrix4(inv).toArray(), H = this.first.height
    // States still missing are grown one at a time, a moment apart, whichever plant asks first.
    const now = performance.now(); if (this.todo.length && !this.pending && now - Spell.last > 180) { Spell.last = now; const s = this.todo.shift(); this.take(s, grow(s.genome, { detail: this.detail })) }
    this.tapped = Math.max(0, this.tapped - dt)
    if (env.camera) { env.camera.updateWorldMatrix(true, false); e.eye = here(V().setFromMatrixPosition(env.camera.matrixWorld)); const back = V().setFromMatrixColumn(env.camera.matrixWorld, 2).negate().transformDirection(inv); e.look = back.toArray() }
    e.hand = env.hand ? here(env.hand) : null; if (e.hand && Math.hypot(e.hand[0], e.hand[1] - H * 0.5, e.hand[2]) > H * 1.15) e.hand = null; if (this.tapped > 0 && !e.hand) e.hand = [H * 0.1, H * 0.6, H * 0.1]
    e.sun = env.sun ? V().copy(env.sun).transformDirection(inv).toArray() : null; e.lights = (env.lights ?? []).map(here)
    const b = this.brain, out = b.step(dt, e), wrote = out.map(x => ({ ...x, plant: this.mesh, at: V().fromArray(x.at).applyMatrix4(this.mesh.matrixWorld).toArray(), ...(x.dir && { dir: V().fromArray(x.dir).transformDirection(this.mesh.matrixWorld).toArray() }) }))
    if (this.rule === 'mirror' || this.rule === 'shadow') this.body.rotation.y = b.yaw
    if (this.rule === 'burn' && this.body.userData.plant.age !== b.age) setAge(this.body, b.age)
    if (this.rule === 'mimic') this.copyFrom(env.neighbours, dt); else if (this.rule === 'point') this.pointAt(env.neighbours, dt); else if (this.law.keys.length > 1) this.pose(b.value)
    if (this.ghosts) this.replay(dt, env.lights ?? [], wrote)
    return wrote
  }
  /** Neighbours nearest first: their colours and leaves are taken on one after another, and again whenever they change. */
  copyFrom(neighbours, dt) {
    const near = (neighbours ?? []).map(n => { let g = n.genome ?? n.userData?.plant?.genome; n.traverse?.(o => { g ??= o.userData.plant?.genome }); return g && g.family !== 'changeling' ? { g, d: n.isObject3D ? n.getWorldPosition(V()).distanceTo(this.mesh.getWorldPosition(V())) : 0 } : null }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, 3), name = near.map(n => n.g.family + n.g.seed).join()
    if (near.length && name !== this.asked) { this.asked = name; this.become(mimic(this.genome, near.map(n => n.g))) }
    this.change = this.pending ? Math.max(0, (this.change ?? 1) - dt * 0.8) : Math.min(1, (this.change ?? 1) + dt * 0.35)
    if (this.pending && this.change === 0) { const d = this.pending; this.pending = null; this.load(d); this.swap(d); this.shown = null; this.todo.forEach(s => this.take(s, grow(s.genome, { detail: this.detail }))); this.todo = [] } this.pose(this.change)
  }
  swap(d) { const old = this.body, next = createPlant(d); next.position.copy(old.position); next.rotation.copy(old.rotation); this.mesh.remove(old); old.geometry.dispose(); this.mesh.add(next); this.body = next; this.near = null }
  pointAt(neighbours, dt) {
    if (neighbours?.length) { const me = this.mesh.getWorldPosition(V()), best = neighbours.filter(n => n !== this.mesh).map(n => n.isVector3 ? n : n.getWorldPosition(V())).sort((a, b) => a.distanceTo(me) - b.distanceTo(me))[0]; if (best) { const q = best.clone().applyMatrix4(M4().copy(this.mesh.matrixWorld).invert()), aim = +(((Math.atan2(q.z, q.x) / 6.2832) % 1 + 1) % 1).toFixed(2); if (aim !== this.asked && this.moving === undefined) { this.asked = aim; this.become({ ...this.genome, genes: { ...this.genome.genes, aim } }) } } }
    if (this.moving !== undefined) { this.moving = Math.min(1, this.moving + dt * 0.7); const g = this.body.geometry, P = g.attributes.position, N = g.attributes.normal, k = soft(0, 1, this.moving), a = this.from, b = this.to; for (let i = 0; i < P.array.length; i++) { P.array[i] = a.position[i] * (1 - k) + b.position[i] * k; N.array[i] = a.normal[i] * (1 - k) + b.normal[i] * k } P.needsUpdate = N.needsUpdate = true; if (this.moving === 1) { const X = g.attributes.root.data; for (let i = 0; i < b.count; i++) for (let n = 0; n < 4; n++) { X.array[i * 16 + n] = b.root[i * 4 + n]; X.array[i * 16 + 4 + n] = b.ride[i * 4 + n]; X.array[i * 16 + 8 + n] = b.rise[i * 4 + n] } X.needsUpdate = true; this.first = { ...b, box: a.box }; this.moving = undefined } }
  }
  /** Memory willow: three ghosts walk the paths of the last lights to pass; leaves near one light up. */
  remember() {
    const n = 3, at = uniformArray(Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0)), 'vec4'), light = this.first.body.magic.light, tint = uniform(new THREE.Color(...light)), R = this.first.height * 0.17; this.ghosts = { at, paths: [], now: [], live: new Map() }
    const m = [...plantMaterials()]; for (const k of [0, 1]) { const own = plantMaterial(['solid', 'thin'][k]); let sum = float(0); for (let i = 0; i < n; i++) { const g = at.element(i); sum = sum.add(smoothstep(R, 0, positionWorld.sub(g.xyz).length()).pow(1.6).mul(g.w)) } own.emissiveNode = own.emissiveNode.add(tint.mul(sum.min(1.4)).mul(k ? 1.5 : 0.35)); m[k] = own } this.body.material = m
  }
  replay(dt, lights, out) {
    const G = this.ghosts, H = this.first.height, me = this.mesh.getWorldPosition(V())
    lights.forEach((p, i) => { const near = Math.hypot(p.x - me.x, p.z - me.z) < H * 0.9; let path = G.live.get(i); if (near) { if (!path) G.live.set(i, path = []); const l = path.at(-1); if (!l || l.distanceTo(p) > H * 0.025) path.push(p.clone()) } else if (path) { G.live.delete(i); if (path.length > 6) { G.paths.unshift(path); G.paths.length = Math.min(6, G.paths.length) } } })
    if (!G.paths.length) { const s = H * 0.42; G.paths.push(Array.from({ length: 60 }, (_, i) => { const a = i / 59 * 5; return V().set(me.x + Math.cos(a) * s, me.y + H * (0.35 + 0.1 * Math.sin(a * 2)), me.z + Math.sin(a) * s) })) }
    // The nearest light passing now is lit as it goes; the others walk again.
    G.at.array.forEach((g, i) => { const now = lights[i], L = G.live.get(i); if (now && L) { g.set(now.x, now.y, now.z, Math.min(1, g.w + dt * 3)); return } let w = G.now[i]; if (!w || w.t >= 1) { const path = G.paths[Math.floor(Math.random() * G.paths.length)]; w = G.now[i] = { path, t: -0.15 - i * 0.3 - Math.random() * 0.2 } } w.t += dt / Math.max(4, w.path.length * 0.09); const t = Math.min(1, Math.max(0, w.t)), f = t * (w.path.length - 1), k = Math.min(w.path.length - 2, Math.floor(f)), p = w.path[k].clone().lerp(w.path[k + 1], f - k); g.set(p.x, p.y, p.z, soft(0, 0.12, w.t) * soft(1, 0.88, w.t)) }); void out
  }
  /** Mirrorbloom: a true reflection in the glass, turned a little towards another hour. */
  reflect() {
    const m = this.first.body.magic, r = reflector({ resolutionScale: 0.35, bounces: false }), g = new THREE.CircleGeometry(m.r * 0.985, 48), mat = new THREE.MeshBasicNodeMaterial({ fog: false }), d = length(uv().sub(0.5)).mul(2), tint = vec3(...m.light), c = r.rgb; r.uvNode = r.uvNode.add(uv().sub(0.5).mul(d.mul(d)).mul(0.05))
    mat.colorNode = mix(c.mul(vec3(0.72, 0.86, 1.18)).add(tint.mul(0.05)), tint, smoothstep(0.86, 1, d).mul(0.75)); const disc = this.glass = new THREE.Mesh(g, mat); disc.matrixAutoUpdate = false; disc.matrix.makeBasis(V().fromArray(m.x), V().fromArray(m.y), V().fromArray(m.z)).setPosition(...m.o); disc.add(r.target); this.body.add(disc)
  }
  dispose() { this.portal?.dispose(); this.mesh.removeFromParent(); this.body.geometry.dispose(); this.glass?.geometry.dispose(); this.glass?.material.dispose() }
}
