// Living ground in three.js: one material that lays several baked grounds over a terrain by slope, height, wetness and noise, reads what plants
// do to the soil, and shines where light runs through the roots; and the roots themselves. TSL, so WebGPU and WebGL2 alike.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraViewMatrix, cos, dFdx, dFdy, float, Fn, If, int, ivec2, mix, modelWorldMatrix, modelWorldMatrixInverse, normalGeometry, normalViewGeometry, normalWorld, normalWorldGeometry, positionGeometry, positionWorld, property, sin, smoothstep, texture, textureLoad, uniform, uniformArray, varying, varyingProperty, vec2, vec3, vec4 } from 'three/tsl'
import { bakeGround, GROUNDS, groundSet, layGround, looseMesh, rootNetwork } from '../ground/index.js'
import { GRAIN, GRAIN_BUMP, GRAIN_TONE, GROUND_SLOTS, grainNoise, MIDDLE, SLOW, slowNoise, TURN, TWIST } from '../ground/lay.js'
import { hex } from '../core/color.js'
import { detailTexture } from './detail.js'
import { clock, stepGlow, world } from './material.js'
import { pressFacts, pressNodes, pressOver } from './press.js'

export { GROUND_SLOTS }
const SLOTS = 4, NEVER = -1e4, toView = v => cameraViewMatrix.mul(vec4(v, 0)).xyz.normalize()

/** Baked maps -> three texture arrays, one layer each: colour + height, normal xy + roughness + shade, glow + metal. */
export function groundTextures(list, { anisotropy = 8 } = {}) {
  const n = list[0].size, N = n * n, make = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(N * 4 * list.length), n, n, list.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t }, colour = make(true), normal = make(false), glow = make(true)
  list.forEach((m, l) => { if (m.size !== n) throw new RangeError('Grounds of one material must be baked at one size'); const o = l * N * 4, A = colour.image.data, B = normal.image.data, C = glow.image.data; A.set(m.colour, o); B.set(m.normal, o); C.set(m.glow, o); for (let i = 0, j = o; i < N; i++, j += 4) { A[j + 3] = m.height[i]; B[j + 2] = m.roughness[i]; B[j + 3] = m.occlusion[i]; C[j + 3] = m.metal[i] } })
  return { colour, normal, glow, dispose() { colour.dispose(); normal.dispose(); glow.dispose() } }
}

/** Light on its way through a network: up to four pulses at once, read by the roots and by the ground above them. */
function pulses(net) {
  const W = 128, H = Math.max(1, Math.ceil(net.count / W)), data = new Float32Array(W * H * 4).fill(1e6), map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType); map.minFilter = map.magFilter = THREE.NearestFilter; map.needsUpdate = true
  const start = uniform(new THREE.Vector4(NEVER, NEVER, NEVER, NEVER)); let next = 0
  return {
    map, start, last: NEVER,
    send(plant, options) { const p = net.pulse(plant, options), k = next; next = (next + 1) % SLOTS; for (let i = 0; i < net.count; i++) data[i * 4 + k] = Math.min(1e6, p.arrive[i]); map.needsUpdate = true; start.value.setComponent(k, clock.t); this.last = clock.t; return p },
    /** How brightly each point shines now: a sharp front, a tail behind it. node: index of a point of the network. */
    at: node => { const i = int(node.add(0.5)), arrive = textureLoad(map, ivec2(i.mod(W), i.div(W))), x = vec4(world.time).sub(start).sub(arrive), front = smoothstep(vec4(-0.04), vec4(0.06), x).mul(x.max(0).mul(-2.1).exp()); return front.x.add(front.y).add(front.z).add(front.w).min(1.6) },
  }
}

/** The slow noise and the grain as textures, made once. */
let noises = null
const noiseTextures = () => noises ??= [slowNoise(), grainNoise()].map(({ n, data }) => { const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t })
const picture = (data, n, nearest) => { const t = new THREE.DataTexture(data, n, n); if (nearest) t.minFilter = t.magFilter = THREE.NearestFilter; else { t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true } t.needsUpdate = true; return t }

/**
 * groundMaterial(set, options) -> MeshStandardNodeMaterial, for any terrain mesh with normals (world up is +Y; the mesh may be moved, turned and sized).
 * set: { flat, slope, low, patch, litter } of maps from bakeGround, or one map alone; slope, low, patch and litter may be missing.
 * options: mask (from groundMask), roots (from createRoots, so the ground shines with them), stains (from groundStains, for what is spilt),
 * wet: { level, fade } (metres: below level the low ground lies), steep [0.16, 0.36] (where slopes begin and are full, 1 - normal.y),
 * patches (0..1, how much of the flat they cover), shift [0, 0] (metres: another part of the endless pattern), displace (0..1: how much of the relief really stands up; needs vertices about `step` metres apart
 * near the camera, and a mesh may say its own in mesh.userData.displace), step (0.06), steps (light up under footsteps), relief (1),
 * quality ('high'; 'low' for weak phones: fewer looks into the hollows and one size of grain less),
 * press (from createPress in press.js, so the ground gives way where something stands on it and keeps the mark; docs/PRESS.md). Without it nothing changes.
 * Once a frame call material.userData.ground.update(camera): the relief stands up round it, and spills painted since are fetched.
 */
export function groundMaterial(set, { mask = null, roots = null, stains = null, wet = null, steep = [0.16, 0.36], patches = 0.4, shift = [0, 0], displace = 0, step = 0.06, steps = false, relief = 1, anisotropy = 8, quality = 'high', press = null } = {}) {
  if (set.colour) set = { flat: set }
  const slots = GROUND_SLOTS.filter(k => set[k]), list = slots.map(k => set[k]), layer = k => slots.indexOf(k), tex = groundTextures(list, { anisotropy }), [noise, grain] = noiseTextures(), m = new THREE.MeshStandardNodeMaterial(), n = list[0].size
  const facts = uniformArray(list.map(q => new THREE.Vector4(1 / q.metres, q.relief, q.recipe.pulse ?? 0, q.recipe.soft ?? 0)), 'vec4'), feel = uniformArray(list.map(q => new THREE.Vector4(...(GROUNDS[q.recipe.kind].grain ?? [0.5, 0, 0, 0]))), 'vec4')
  const airs = uniformArray(list.map(q => new THREE.Vector4(q.recipe.wind ?? 0, q.recipe.film ?? 0, q.recipe.wet ?? 0, 0)), 'vec4'), windy = list.some(q => q.recipe.wind > 0), filmy = list.some(q => q.recipe.film > 0), damps = list.some(q => q.recipe.wet > 0.05), fast = quality === 'low'
  // What each ground looks like from far away: its mean colour, light and roughness.
  const lin = b => { const x = b / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }, mean = list.map(q => { const o = [0, 0, 0, 0, 0, 0, 0]; let k = 0; for (let i = 0; i < n * n; i += 13, k++) { for (let c = 0; c < 3; c++) { o[c] += lin(q.colour[i * 4 + c]); o[4 + c] += lin(q.glow[i * 4 + c]) } o[3] += q.roughness[i] / 255 } return o.map(x => x / k) }), farInk = uniformArray(mean.map(o => new THREE.Vector4(...o.slice(0, 4))), 'vec4'), farLit = uniformArray(mean.map(o => new THREE.Vector4(...o.slice(4), 0)), 'vec4')
  const answers = press ? pressFacts(list) : null
  const c = set.flat.recipe.colours, col3 = (h, k = 1) => new THREE.Vector3(...hex(h).map(x => x * k)), blendOf = (a, b, t) => new THREE.Vector3().lerpVectors(col3(a), col3(b), t)
  const u = m.userData.ground = { wetLevel: uniform(wet?.level ?? -1e6), wetFade: uniform(wet?.fade ?? 0.35), steep: uniform(new THREE.Vector2(...steep)), patches: uniform(patches), relief: uniform(relief), displace: uniform(displace), rain: uniform(0), eye: uniform(new THREE.Vector3()), glow: uniform(1), soil: uniform(blendOf(c.rockDark, c.bark, 0.5).multiplyScalar(0.5)), thread: uniform(blendOf(c.bone, c.glow, 0.35)), pulse: uniform(col3(c.glow)), worn: uniform(blendOf(c.rockPale, c.rock, 0.5)), textures: tex, slots, ...(({ weights, slotAt, rise }) => ({ weights, slotAt, rise: (...a) => rise(...a) * u.displace.value }))(layGround(set, { mask, wet, steep, patches, shift, blur: step * 0.8 })) }
  const ink = property('vec4', 'groundInk'), face = property('vec3', 'groundFace'), rest = property('vec3', 'groundRest'), light = property('vec3', 'groundLight'), at = (map, uv, l, dx, dy) => texture(map, uv).depth(l).grad(dx, dy), base = varyingProperty('float', 'vGroundY')
  if (mask) u.mask = picture(mask.data, mask.res); if (mask && roots) u.near = picture(mask.near, mask.res, true); if (stains) { u.dye = picture(stains.dye, stains.res); u.film = picture(stains.film, stains.res); } let spilt = stains?.version
  u.update = camera => { if (camera) u.eye.value.setFromMatrixPosition(camera.matrixWorld); if (stains && spilt !== stains.version) { spilt = stains.version; u.dye.needsUpdate = u.film.needsUpdate = true } }
  const inside = (P, o) => { const q = P.xz.sub(vec2(o.x0, o.z0)).div(o.size), e = q.sub(0.5).abs(); return [q, smoothstep(0.5, 0.47, e.x.max(e.y))] }

  const spun = (v, q) => vec2(v.x.mul(q.c).sub(v.y.mul(q.s)), v.x.mul(q.s).add(v.y.mul(q.c)))
  // Which two layers show at a point, and how strongly: the law of layGround (src/ground/lay.js), in nodes.
  const choose = (P, y, ny, vertex) => {
    const read = (map, uv) => vertex ? texture(map, uv).level(0) : texture(map, uv), Q = P.xz.add(vec2(...shift)).toVar(), slow = read(noise, Q.div(SLOW)).toVar(), mid = read(noise, vec2(Q.x.mul(TURN[0]).sub(Q.y.mul(TURN[1])), Q.x.mul(TURN[1]).add(Q.y.mul(TURN[0]))).div(MIDDLE)).toVar(), fuzzy = mid.y.sub(0.5), cloud = slow.x.mul(0.62).add(mid.y.mul(0.38)).toVar()
    const marks = vec4(0).toVar(); if (mask) { const [q, on] = inside(P, mask); marks.assign(read(u.mask, q).mul(on)) }
    const w = slots.map(() => float(0).toVar()), left = float(1).toVar(), take = (k, amount) => { const l = layer(k); if (l < 0) return; const a = amount.clamp().mul(left).toVar(); w[l].assign(a); left.subAssign(a) }
    take('slope', smoothstep(u.steep.x, u.steep.y, float(1).sub(ny).add(fuzzy.mul(0.2)))); take('litter', smoothstep(0.12, 0.6, marks.y.add(fuzzy.mul(0.6)))); take('low', smoothstep(u.wetLevel.add(u.wetFade), u.wetLevel.sub(u.wetFade), y.add(fuzzy.mul(u.wetFade).mul(3)))); take('patch', smoothstep(0.055, -0.055, mix(0.8, 0.34, u.patches).sub(cloud)).mul(marks.w.oneMinus())); w[layer('flat')].assign(left)
    // The two strongest are drawn. The third's share is taken off both, so nothing jumps where they change places.
    const a = int(0).toVar(), b = int(0).toVar(), wa = float(-1).toVar(), wb = float(-1).toVar(), wc = float(0).toVar()
    slots.forEach((_, i) => { If(w[i].greaterThan(wa), () => { wc.assign(wb.max(0)); wb.assign(wa); b.assign(a); wa.assign(w[i]); a.assign(int(i)) }).ElseIf(w[i].greaterThan(wb), () => { wc.assign(wb.max(0)); wb.assign(w[i]); b.assign(int(i)) }).ElseIf(w[i].greaterThan(wc), () => { wc.assign(w[i]) }) })
    wa.subAssign(wc); wb.assign(wb.max(0).sub(wc).max(0)); const sum = wa.add(wb).max(1e-4), spot = slow.x.mul(0.5).add(mid.y).mul(9).toVar(), i0 = spot.floor(), off = i => { const a = sin(i.add(0.6).mul(5.13)).mul(TWIST).toVar(); return { o: sin(vec2(3.17, 7.31).mul(i.add(1.7))).mul(43.7).toVar(), c: cos(a).toVar(), s: sin(a).toVar() } }
    return { a, b, wa: wa.div(sum).toVar(), wb: wb.div(sum).toVar(), slow, mid, cloud, marks, o0: off(i0), o1: off(i0.add(1)), swap: smoothstep(vertex ? 0.05 : 0.3, vertex ? 0.95 : 0.7, spot.sub(i0)).toVar() }
  }
  const won = (wa, ha, wb, hb) => { const a = wa.add(ha.mul(0.6)), b = wb.add(hb.mul(0.6)), top = a.max(b).sub(0.13), ka = a.sub(top).max(0), kb = b.sub(top).max(0); return kb.div(ka.add(kb)).mul(smoothstep(0.01, 0.08, wb)) }

  // The large relief is real: vertices stand up by it, so mounds hide what is behind them and plates throw shadows. It sinks back with distance, on cliffs, on paths and at the foot of plants.
  const share = uniform(1).onObjectUpdate(({ object }) => object?.userData.displace ?? 1)
  m.positionNode = Fn(() => {
    const p = positionGeometry, W = modelWorldMatrix.mul(vec4(p, 1)).xyz.toVar(), N = modelWorldMatrix.mul(vec4(normalGeometry, 0)).xyz.normalize().toVar(), rise = float(0).toVar(); base.assign(W.y)
    const amount = u.displace.mul(share).mul(smoothstep(24, 13, u.eye.xz.sub(W.xz).length())).mul(smoothstep(0.6, 0.88, N.y)).toVar()
    If(amount.greaterThan(0.001), () => { const L = choose(W, W.y, N.y, true), high = l => { const f = facts.element(l), uv = W.xz.mul(f.x), lod = f.x.mul(step * n * 0.8).max(1).log2(), h = o => texture(tex.colour, spun(uv, o).add(o.o)).depth(l).level(lod).w; return [mix(h(L.o0), h(L.o1), L.swap).toVar(), f.y] }, [ha, ra] = high(L.a), [hb, rb] = high(L.b); rise.assign(mix(ha.sub(0.5).mul(ra), hb.sub(0.5).mul(rb), L.wb).mul(amount).mul(L.marks.x.mul(0.85).add(L.marks.w.mul(0.6)).clamp().oneMinus())) })
    return p.add(modelWorldMatrixInverse.mul(vec4(0, rise, 0, 0)).xyz)
  })()

  m.colorNode = Fn(() => {
    const P = positionWorld.toVar(), N = normalWorldGeometry.normalize().toVar(), away = cameraPosition.sub(P).length().toVar(), dPx = dFdx(P).toVar(), dPy = dFdy(P).toVar(), t = world.time
    const L = choose(P, base, N.y, false), { slow, mid, cloud, marks } = L, sunward = world.sun.xz.div(world.sun.y.max(0.15)).toVar()
    // One layer: from above, twice where its two offsets meet (so the same spot never comes round again), and from both sides on cliffs.
    const side = N.abs().pow(5).toVar(); side.divAssign(side.x.add(side.y).add(side.z))
    // The vertices carry the broad relief; what is finer than they are is found here, by sliding along the line of sight until it meets the true height.
    const X = P.toVar(), view = cameraPosition.sub(P).div(away).toVar(), trod = press ? pressNodes(press, { P, N, view, away, sun: world.sun, quality }) : null; if (press) X.addAssign(vec3(trod.slide.x, 0, trod.slide.y)); const at0 = press ? X.xz.toVar() : P.xz, close = smoothstep(8, 4, away).mul(side.y).mul(marks.x.mul(0.85).add(marks.w.mul(0.6)).clamp().oneMinus()).toVar()
    const nearest = (k, l, xz) => { const o = { o: L.swap.lessThan(0.5).select(L.o0.o, L.o1.o), c: L.swap.lessThan(0.5).select(L.o0.c, L.o1.c), s: L.swap.lessThan(0.5).select(L.o0.s, L.o1.s) }; return texture(tex.colour, spun(xz.mul(k), o).add(o.o)).depth(l).grad(spun(dPx.xz.mul(k), o), spun(dPy.xz.mul(k), o)).w }
    If(close.greaterThan(0.02), () => { const f = facts.element(L.a), drawn = P.y.sub(base).toVar(), run = view.xz.div(view.y.max(0.3)).toVar(), up = float(0).toVar(); for (let k = 0; k < (fast ? 1 : 2); k++) up.addAssign(nearest(f.x, L.a, at0.add(run.mul(up))).sub(0.5).mul(f.y).sub(drawn).sub(up).clamp(-0.05, 0.05).mul(0.4)); X.addAssign(vec3(run.x, 0, run.y).mul(up).mul(close)) }) // short steps: long ones would draw a sharp edge twice
    const layerAt = (l, shadows) => {
      const f = facts.element(l), k = f.x.toVar(), C = vec4(0).toVar(), G = vec4(0).toVar(), S = vec2(0).toVar(), n = vec3(0).toVar(), dx = dPx.mul(k), dy = dPy.mul(k), uv = X.xz.mul(k).toVar(), dark = float(0).toVar()
      // Read one turned and shifted copy; its slopes are turned back into the frame they were asked in.
      const add = (p, gx, gy, o, weight, turn) => { const uv = spun(p, o).add(o.o).toVar(), dx = spun(gx, o).toVar(), dy = spun(gy, o).toVar(), c = at(tex.colour, uv, l, dx, dy).toVar(), q = at(tex.normal, uv, l, dx, dy).toVar(), g = at(tex.glow, uv, l, dx, dy), r = q.xy.mul(2).sub(1).mul(u.relief).toVar(), t = vec2(r.x.mul(o.c).sub(r.y.mul(o.s)), r.x.mul(o.s).add(r.y.mul(o.c))).toVar(); C.addAssign(c.mul(weight)); G.addAssign(g.mul(weight)); S.addAssign(q.zw.mul(weight)); n.addAssign(turn(t, t.dot(t).oneMinus().max(0.05).sqrt()).mul(weight)) }
      const flat = (t, z) => vec3(t.x.add(N.x), z.mul(N.y.abs()), N.z.sub(t.y)), flip = v => vec2(v.x, v.y.negate())
      If(side.y.greaterThan(0.02), () => {
        const gx = dx.xz.toVar(), gy = dy.xz.toVar(), tall = o => at(tex.colour, spun(uv, o).add(o.o), l, spun(gx, o), spun(gy, o)).w; If(L.swap.lessThan(0.01), () => add(uv, gx, gy, L.o0, side.y, flat)).ElseIf(L.swap.greaterThan(0.99), () => add(uv, gx, gy, L.o1, side.y, flat)).Else(() => { const k = won(L.swap.oneMinus(), tall(L.o0), L.swap, tall(L.o1)).toVar(); add(uv, gx, gy, L.o0, side.y.mul(k.oneMinus()), flat); add(uv, gx, gy, L.o1, side.y.mul(k), flat) })
        // Small things shade what lies behind them: a few looks towards the sun through the heights.
        if (shadows) If(away.lessThan(18), () => { const h0 = C.w.div(side.y).mul(f.y).toVar(); for (const d of fast ? [0.04] : [0.012, 0.035, 0.09, 0.2]) dark.assign(dark.max(nearest(k, l, X.xz.add(sunward.mul(d))).mul(f.y).sub(h0).sub(d).div(0.012 + d * 0.35).clamp())); dark.mulAssign(smoothstep(18, 9, away).mul(side.y).mul(L.swap.sub(0.5).abs().mul(2))) })
      })
      // Cliffs shift about by the same offsets, or the eye would count the same stain along a whole wall.
      const wall = (q, dx, dy, w, turn) => If(w.greaterThan(0.02), () => { const uv = q.toVar(), gx = dx.toVar(), gy = dy.toVar(); If(L.swap.lessThan(0.99), () => add(uv, gx, gy, L.o0, w.mul(L.swap.oneMinus()), turn)); If(L.swap.greaterThan(0.01), () => add(uv, gx, gy, L.o1, w.mul(L.swap), turn)) })
      wall(flip(P.zy.mul(k)), flip(dx.zy), flip(dy.zy), side.x, (t, z) => vec3(z.mul(N.x), t.y.add(N.y), t.x.add(N.z)))
      wall(flip(P.xy.mul(k)), flip(dx.xy), flip(dy.xy), side.z, (t, z) => vec3(t.x.add(N.x), t.y.add(N.y), z.mul(N.z)))
      return { C, G, S, n, f, dark }
    }
    const A = layerAt(L.a, true), n = A.n, C = A.C, G = A.G, S = A.S, pulse = A.f.z.toVar(), soft = A.f.w.toVar(), touch = feel.element(L.a).toVar(), plain = farInk.element(L.a).toVar(), hum = farLit.element(L.a).xyz.toVar(), air = airs.element(L.a).toVar()
    const fact = press ? Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.element(L.a).toVar()])) : null
    If(L.wb.greaterThan(0.01), () => { const B = layerAt(L.b, false), k = won(L.wa, C.w, L.wb, B.C.w).toVar(); C.assign(mix(C, B.C, k)); G.assign(mix(G, B.G, k)); S.assign(mix(S, B.S, k)); n.assign(mix(n, B.n, k)); A.dark.mulAssign(k.oneMinus()); pulse.assign(mix(pulse, B.f.z, k)); soft.assign(mix(soft, B.f.w, k)); touch.assign(mix(touch, feel.element(L.b), k)); plain.assign(mix(plain, farInk.element(L.b), L.wb)); hum.assign(mix(hum, farLit.element(L.b).xyz, L.wb)); air.assign(mix(air, airs.element(L.b), k)); if (press) for (const q in fact) fact[q].assign(mix(fact[q], answers[q].element(L.b), k)) })
    const col = C.xyz.toVar(), rough = S.x.toVar(), shade = S.y.toVar()

    // Up close: sand, fibre, crackle or pores finer than the map, as this ground asks, at two sizes: one for a stride away, one for a hand. Still water has none.
    const near = smoothstep(9, 2.5, away).mul(smoothstep(0.07, 0.3, rough)).toVar(), all = touch.x.add(touch.y).add(touch.z).add(touch.w).max(0.001).toVar()
    If(near.greaterThan(0.01), () => { const tilt = vec2(0).toVar(), tone = float(0).toVar(), Q = X.xz.add(X.y.mul(vec2(0.7, 0.4))).toVar(); for (const [size, turn, much] of fast ? [[GRAIN, 0, 1]] : [[GRAIN * 3.7, 0.6, 0.5], [GRAIN, 0, 1]]) { const c = Math.cos(turn), s = Math.sin(turn), spin = v => vec2(v.x.mul(c).sub(v.y.mul(s)), v.x.mul(s).add(v.y.mul(c))).div(size), uv = spin(Q).toVar(), gx = spin(dPx.xz).toVar(), gy = spin(dPy.xz).toVar(), e = 2 / 512, tap = q => texture(grain, q).grad(gx, gy).dot(touch), raw = texture(grain, uv).grad(gx, gy).toVar(), g = raw.dot(touch).toVar(), d = vec2(tap(uv.add(vec2(e, 0))), tap(uv.add(vec2(0, e)))).sub(g).toVar(); tilt.addAssign(vec2(d.x.mul(c).add(d.y.mul(s)), d.y.mul(c).sub(d.x.mul(s))).mul(much)); tone.addAssign(g.div(all).sub(0.5).mul(much)); if (much === 1) rough.assign(mix(rough, 0.12, smoothstep(0.8, 0.95, raw.x).mul(touch.x).mul(near).mul(0.75))) } // the odd grain is a tiny mirror: sand and snow glitter
      n.assign(n.normalize().sub(vec3(tilt.x, 0, tilt.y).mul(GRAIN_BUMP).mul(near))); col.mulAssign(tone.mul(all.min(1)).mul(near).mul(GRAIN_TONE).add(1).clamp(0.35, 1.8)); rough.addAssign(tone.mul(near).mul(0.12)) })
    // From afar: the ground's own mean, moved by weather-sized light and dark, so no pattern climbs the hills.
    const far = smoothstep(11, 58, away).toVar(); col.assign(mix(col, plain.xyz, far.mul(0.86))); rough.assign(mix(rough, plain.w.max(0.5), far)); n.assign(mix(n.normalize(), N, far.mul(0.8))); shade.assign(mix(shade, 0.92, far))
    const drift = slow.x.sub(0.5).mul(1.5).add(slow.y.sub(0.5).mul(1.1)).add(mid.x.sub(0.5).mul(0.55)).toVar(); col.mulAssign(drift.mul(0.62).add(1).clamp(0.62, 1.45)); col.assign(mix(col.mul(vec3(0.93, 0.98, 1.08)), col.mul(vec3(1.08, 1.0, 0.9)), smoothstep(0.3, 0.7, mid.x.mul(0.5).add(slow.y.mul(0.5)))))
    col.mulAssign(A.dark.mul(0.58).oneMinus()); shade.mulAssign(A.dark.mul(0.25).oneMinus())
    // Damp worlds hold water in the lowest places: flat, dark and still, with a wet shore round it.
    if (damps) { const level = air.z.mul(smoothstep(0.3, 0.62, mid.y)).mul(0.75).mul(side.y).mul(marks.w.oneMinus()).mul(far.oneMinus()).toVar(), shore = smoothstep(level.add(0.16), level, C.w).mul(smoothstep(0.02, 0.08, level)).toVar(), pool = smoothstep(level.add(0.02), level.sub(0.02), C.w).mul(smoothstep(0.02, 0.08, level)).toVar(); col.mulAssign(shore.mul(0.35).add(pool.mul(0.3)).oneMinus()); rough.assign(mix(mix(rough, rough.min(0.32), shore), 0.03, pool)); n.assign(mix(n.normalize(), N, pool.mul(0.95))); G.xyz.mulAssign(pool.mul(0.6).oneMinus()); shade.assign(mix(shade, 1, pool)) }
    // Thin films: oil, lacquer, slag. Their colour turns with the angle they are seen at, and only what is smooth has one.
    if (filmy) { const thin = air.y.mul(smoothstep(0.42, 0.08, rough)).toVar(), lean = n.normalize().dot(view).clamp().toVar(), phase = lean.mul(1.1).add(mid.y.mul(2.6)).add(C.w.mul(0.7)).mul(6.283), play = mix(vec3(0.42), vec3(phase.cos(), phase.sub(2.1).cos(), phase.sub(4.2).cos()).mul(0.5).add(0.5), 0.62).toVar(); col.assign(mix(col, col.mul(0.7).add(play.mul(play).mul(0.2)), thin.mul(lean.oneMinus().mul(0.75).add(0.25)))); G.w.assign(G.w.max(thin.mul(0.45).mul(lean.oneMinus()))) }
    // Wind: dust or spindrift runs over dry ground in long low streaks, thickest in the hollows.
    if (windy) { const c = cos(world.direction), s = sin(world.direction), along = P.x.mul(c).add(P.z.mul(s)), across = P.z.mul(c).sub(P.x.mul(s)), blow = world.time.mul(world.strength.clamp(0.2, 2)), puff = texture(noise, vec2(along.div(17).sub(blow.mul(0.055)), across.div(4.3).add(mid.x.mul(0.35)))).x, gust = texture(noise, vec2(along.div(61).sub(blow.mul(0.03)), across.div(47))).y, drifts = smoothstep(0.5, 0.78, puff).mul(smoothstep(0.38, 0.62, gust)).mul(air.x).mul(side.y).mul(smoothstep(1, 0.35, C.w).mul(0.6).add(0.4)).mul(smoothstep(70, 30, away)).toVar(); col.assign(mix(col, plain.xyz.mul(1.35).add(0.03), drifts.mul(0.42))); rough.assign(mix(rough, 0.95, drifts.mul(0.5))); G.xyz.mulAssign(drifts.mul(0.4).oneMinus()) }
    // It breathes: slow swells lean the light and warm the colour.
    const swell = sin(t.mul(0.9).add(cloud.mul(38))).mul(soft); n.addAssign(vec3(swell, 0, sin(t.mul(0.75).add(mid.y.mul(31))).mul(soft)).mul(0.035)); col.mulAssign(swell.mul(0.05).add(1))
    const lit = mix(G.xyz, hum, far.mul(0.86)).mul(mix(1, sin(t.mul(0.8).sub(cloud.mul(44))).mul(0.5).add(0.5).pow(2).mul(1.2).add(0.35), pulse)).toVar()
    if (mask) {
      const crumbs = texture(grain, P.xz.div(1.7)).toVar(), lifted = smoothstep(0.18, 0.8, marks.x.add(crumbs.z.sub(0.55).mul(0.8))).toVar()
      col.assign(mix(col, mix(plain.xyz.mul(0.5), u.soil, 0.4).mul(crumbs.z.mul(1.2).add(0.3)).mul(C.w.mul(0.5).add(0.65)), lifted.mul(0.6))); rough.assign(mix(rough, 0.9, lifted.mul(0.7))); lit.mulAssign(lifted.mul(0.8).oneMinus()); G.w.mulAssign(lifted.oneMinus())
      // Threads: fine lines out of the roots, wet where they run.
      const veins = texture(noise, P.xz.div(3.9)).z.max(texture(noise, P.zx.div(7.3)).z.mul(0.8)).mul(smoothstep(0.15, 0.75, marks.z)).mul(smoothstep(24, 6, away)).toVar()
      col.assign(mix(col, u.thread, veins.mul(0.4))); rough.assign(mix(rough, 0.24, smoothstep(0.45, 1, marks.z).mul(0.45))); lit.addAssign(u.pulse.mul(veins).mul(sin(t.mul(1.1).sub(mid.x.mul(30))).mul(0.5).add(0.5)).mul(0.08))
      // Where feet go the ground is pressed flat, pale and dull.
      const worn = marks.w.toVar(); col.assign(mix(col, u.worn.mul(crumbs.x.mul(0.5).add(0.62)), worn.mul(0.5))); rough.assign(mix(rough, 0.9, worn.mul(0.8))); n.assign(mix(n, N, worn.mul(0.45))); lit.mulAssign(worn.oneMinus())
      if (roots) { const q = P.xz.sub(vec2(mask.x0, mask.z0)).div(mask.size).mul(mask.res), id = textureLoad(u.near, ivec2(q.floor().clamp(0, mask.res - 1))).toVar(), node = id.x.mul(255).add(id.y.mul(65280)).add(0.5).floor(), beam = roots.light.at(node).mul(id.z.pow(3)); lit.addAssign(u.pulse.mul(beam).mul(veins.mul(2.2).add(0.3))) }
    }
    // Rain and spills: water darkens and smooths, and fills the lows first; dye takes hold where the ground is low and shows its grain through.
    const damp = u.rain.toVar(); if (stains) {
      const [q, on] = inside(P, stains), d = texture(u.dye, q).toVar(), f = texture(u.film, q).toVar(); d.w.mulAssign(on); f.x.mulAssign(on); const need = C.w.mul(0.75).mul(d.w.oneMinus()), hold = smoothstep(need, need.add(0.22), d.w).mul(smoothstep(0, 0.12, d.w)).toVar(), dye = d.xyz.mul(d.xyz)
      col.assign(mix(col, dye.mul(shade.mul(0.35).add(0.65)), hold.mul(0.93))); const pool = f.x.mul(smoothstep(C.w.sub(0.25), C.w.add(0.1), f.x.mul(0.8).add(f.w))).toVar(); col.mulAssign(pool.mul(0.3).oneMinus()); rough.assign(mix(rough, f.y, pool)); G.w.mulAssign(hold.oneMinus()); n.assign(mix(n.normalize(), N, pool.mul(smoothstep(0, 0.3, f.w)).mul(0.92))); lit.assign(mix(lit, dye.mul(f.z).mul(2), hold)); shade.assign(mix(shade, 1, pool.mul(f.w)))
    }
    const film = damp.mul(smoothstep(0.75, 0.2, C.w.add(damp.oneMinus().mul(0.5)))).toVar(); col.mulAssign(damp.mul(0.35).add(film.mul(0.25)).oneMinus()); rough.assign(mix(rough.mul(damp.mul(0.35).oneMinus()), 0.03, film)); n.assign(mix(n.normalize(), N, film.mul(0.9)))
    if (steps) lit.addAssign(u.pulse.mul(stepGlow(P)).mul(0.5))
    if (press) { const Q = P.xz.add(trod.slide).toVar(), metal = G.w.toVar(); n.assign(n.normalize()); pressOver(press, trod, { P, N, col, rough, shade, n, lit, metal, fact, high: C.w, crack: smoothstep(0.85, 0.45, S.y).max(smoothstep(0.32, 0.1, C.w)), threads: texture(noise, Q.div(3.9)).z.max(texture(noise, Q.yx.div(7.3)).z.mul(0.8)), grit: texture(grain, Q.div(GRAIN)) }); G.w.assign(metal) }
    face.assign(n.normalize()); rest.assign(vec3(rough.clamp(0.03, 1), shade, G.w)); light.assign(lit); return ink.assign(vec4(col.max(0), 1))
  })()
  m.normalNode = toView(face); m.roughnessNode = rest.x; m.aoNode = rest.y; m.metalnessNode = rest.z; m.emissiveNode = light.mul(u.glow).mul(world.glow).mul(1.5)
  const free = m.dispose.bind(m); m.dispose = () => { tex.dispose(); for (const k of ['mask', 'near', 'dye', 'film']) u[k]?.dispose(); free() }
  return m
}

/** createLoose(looseThings(...), { shadows = true }) -> THREE.Group: chips, pebbles, tufts and the rest, one instanced draw for each shape. */
export function createLoose(things, { shadows = true } = {}) {
  const group = new THREE.Group(); group.name = 'loose things'
  const make = thin => { const m = new THREE.MeshStandardNodeMaterial({ side: thin ? THREE.DoubleSide : THREE.FrontSide }), light = attribute('light', 'vec2'); m.colorNode = vec4(attribute('ink', 'vec3').mul(thin ? 1 : normalWorld.y.mul(0.2).add(0.86)), 1); if (thin) m.normalNode = normalViewGeometry; m.roughnessNode = light.y; m.emissiveNode = attribute('ink', 'vec3').mul(light.x).mul(world.glow).mul(1.8); return m }, solid = make(false), sheet = make(true)
  for (const o of things) { const d = looseMesh(o.shape, o.recipe, o.variant), g = new THREE.BufferGeometry(), a = (k, v, s) => g.setAttribute(k, new THREE.BufferAttribute(v, s)); a('position', d.position, 3); a('normal', d.normal, 3); a('ink', d.colour, 3); a('light', d.light, 2); g.setIndex(new THREE.BufferAttribute(d.index, 1)); const mesh = new THREE.InstancedMesh(g, d.thin ? sheet : solid, o.places.length / 16); mesh.instanceMatrix.array.set(o.places); mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.name = o.shape; mesh.computeBoundingSphere(); group.add(mesh) }
  return Object.assign(group, { dispose() { for (const q of group.children) { q.geometry.dispose(); q.dispose() } solid.dispose(); sheet.dispose(); group.removeFromParent() } })
}

/**
 * createRoots(network | [plants, terrain, options], { chunk = 12, shadows = true }) -> THREE.Group. Three levels of detail per square of ground, one material.
 * group.touch(plant index | { x, z }) sends light out along the roots; group.update() once a frame also listens to touch() of the shared world and tells
 * group.onArrive(event) as the light gets to each neighbour. group.network is the network, group.light what the ground reads.
 */
export function createRoots(network, { chunk = 12, shadows = true, levels = ROOT_FAR, listen = true } = {}) {
  const net = network.pulse ? network : rootNetwork(...network), group = new THREE.Group(), light = pulses(net), material = rootMaterial(light), waiting = []; group.name = 'roots'
  const chunks = new Map(); levels.forEach((far, level) => { for (const d of net.meshes({ level, chunk })) { const g = new THREE.BufferGeometry(), a = (n, v, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(v, s, norm)); a('position', d.position, 3); a('normal', d.normal, 3); a('ink', d.colour, 4, true); a('glow', d.glow, 4, true); a('uv', d.uv, 2); a('node', d.node, 1); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...d.centre), d.radius); const key = `${Math.floor(d.centre[0] / chunk)},${Math.floor(d.centre[2] / chunk)}`, o = chunks.get(key) ?? chunks.set(key, []).get(key), mesh = new THREE.Mesh(g, material); mesh.castShadow = shadows && level < 2; mesh.receiveShadow = true; (o[level] ??= []).push(mesh) } })
  for (const o of chunks.values()) { const lod = new THREE.LOD(), mid = o.find(Boolean)[0].geometry.boundingSphere.center; lod.position.copy(mid); o.forEach((meshes, level) => { const g = new THREE.Group(); for (const m of meshes) { m.position.copy(mid).negate(); g.add(m) } lod.addLevel(g, level ? levels[level] + chunk * 0.5 : 0, 0.1) }); group.add(lod) }
  let heard = world.touchTime.value.x
  return Object.assign(group, {
    network: net, light, material, onArrive: null,
    touch(who, options) { const i = typeof who === 'number' ? who : net.nearest(who.x, who.z, who.within ?? 3); if (i < 0) return null; const p = light.send(i, options); for (const e of p.events) waiting.push({ ...e, due: clock.t + e.delay }); return p },
    update() {
      const began = world.touchTime.value.x, v = world.touch.value; if (listen && began !== heard) { heard = began; if (v.w > 0) group.touch({ x: v.x, z: v.z, within: world.feel.value + 1 }) }
      for (let i = waiting.length; i--;) if (waiting[i].due <= clock.t) { const [e] = waiting.splice(i, 1); group.onArrive?.(e) }
    },
    dispose() { group.traverse(o => o.geometry?.dispose()); material.dispose(); light.map.dispose(); group.removeFromParent() },
  })
}
const ROOT_FAR = [0, 9, 24]

/** Bark for roots: ridged along its length, dirty below, with the plant's light in its grooves and pulses running through. */
export function rootMaterial(light) {
  const m = new THREE.MeshStandardNodeMaterial(), map = detailTexture(), ink = attribute('ink', 'vec4'), glow = attribute('glow', 'vec4'), uv = attribute('uv', 'vec2'), beam = varying(light.at(attribute('node', 'float')), 'vRootBeam'), away = cameraPosition.sub(positionWorld).length(), close = smoothstep(14, 3, away)
  const grain = texture(map, vec2(uv.x.mul(0.6), uv.y.mul(0.16))).toVar(), fine = texture(map, vec2(uv.x.mul(3), uv.y.mul(0.8))).toVar(), groove = smoothstep(0.35, 1, grain.z).mul(close), bump = grain.x.sub(0.5).add(fine.x.sub(0.5).mul(0.6)).sub(groove.mul(0.25)), tone = bump.mul(close).mul(1.3).add(1)
  m.colorNode = vec4(ink.xyz.mul(ink.xyz).mul(tone.clamp(0.4, 1.7)).mul(mix(0.8, 1, ink.w)), 1); m.aoNode = ink.w; m.roughnessNode = float(0.72).sub(grain.x.mul(0.22)).sub(beam.min(1).mul(0.2))
  // Relief from the slope of the grain across the screen, as three's bump maps do it.
  m.normalNode = Fn(() => { const N = normalWorldGeometry, dx = dFdx(positionWorld), dy = dFdy(positionWorld), h = bump.mul(0.012).mul(close), hx = dFdx(h), hy = dFdy(h), r1 = dy.cross(N), r2 = N.cross(dx), det = dx.dot(r1), g = r1.mul(hx).add(r2.mul(hy)).mul(det.sign()); return toView(det.abs().mul(N).sub(g).normalize()) })()
  const vein = glow.xyz.mul(glow.xyz); m.emissiveNode = vein.mul(groove.pow(2).mul(glow.w).mul(0.32).add(beam.mul(groove.mul(1.6).add(0.55)))).mul(world.glow).mul(1.5)
  return m
}

/** groundFor(world, { seed, size, ... }) -> maps for every slot of groundSet, baked now. Bake in a worker, or slot by slot, where a pause would show. */
export const groundFor = (planet, { size = 512, ...options } = {}) => Object.fromEntries(Object.entries(groundSet(planet, options)).map(([k, recipe]) => [k, bakeGround(recipe, { size })]))
