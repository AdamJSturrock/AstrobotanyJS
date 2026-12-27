// Living ground in three.js: one material that lays several baked grounds over a terrain by slope, height, wetness and noise, reads what plants
// do to the soil, and shines where light runs through the roots; and the roots themselves. TSL, so WebGPU and WebGL2 alike.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraViewMatrix, dFdx, dFdy, float, Fn, If, int, ivec2, Loop, mix, normalWorldGeometry, positionWorld, property, sin, smoothstep, texture, textureLoad, uniform, uniformArray, varying, vec2, vec3, vec4 } from 'three/tsl'
import { bakeGround, groundSet, rootNetwork } from '../ground/index.js'
import { hex } from '../core/color.js'
import { detailTexture } from './detail.js'
import { clock, stepGlow, world } from './material.js'

/** The parts of a set, in the order of their layers. */
export const GROUND_SLOTS = ['flat', 'slope', 'low', 'patch', 'litter']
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

/**
 * groundMaterial(set, options) -> MeshStandardNodeMaterial, for any terrain mesh with normals (world up is +Y; the mesh may be moved, turned and sized).
 * set: { flat, slope, low, patch, litter } of maps from bakeGround, or one map alone; slope, low, patch and litter may be missing.
 * options: mask (from groundMask), roots (from createRoots, so the ground shines with them), wet: { level, fade } (metres: below level the low ground lies),
 * steep [0.16, 0.36] (where slopes begin and are full, 1 - normal.y), patches (0..1, how much of the flat they cover), parallax (0 off, 1 full: for strong devices), steps (light up under footsteps), relief (1).
 */
export function groundMaterial(set, { mask = null, roots = null, wet = null, steep = [0.16, 0.36], patches = 0.4, parallax = 0, steps = false, relief = 1.4, anisotropy = 8 } = {}) {
  if (set.colour) set = { flat: set }
  const slots = GROUND_SLOTS.filter(k => set[k]), list = slots.map(k => set[k]), layer = k => slots.indexOf(k), tex = groundTextures(list, { anisotropy }), detail = detailTexture(), m = new THREE.MeshStandardNodeMaterial()
  const facts = uniformArray(list.map(q => new THREE.Vector4(1 / q.metres, q.relief, q.recipe.pulse ?? 0, q.recipe.soft ?? 0)), 'vec4'), c = set.flat.recipe.colours, lin = (h, k = 1) => new THREE.Vector3(...hex(h).map(x => x * k)), blendOf = (a, b, t) => new THREE.Vector3().lerpVectors(lin(a), lin(b), t)
  const u = m.userData.ground = { wetLevel: uniform(wet?.level ?? -1e6), wetFade: uniform(wet?.fade ?? 0.35), steep: uniform(new THREE.Vector2(...steep)), patches: uniform(patches), relief: uniform(relief), parallax: uniform(parallax), glow: uniform(1), soil: uniform(blendOf(c.rockDark, c.bark, 0.5).multiplyScalar(0.55)), thread: uniform(blendOf(c.bone, c.glow, 0.35)), pulse: uniform(lin(c.glow)), worn: uniform(blendOf(c.rockPale, c.rock, 0.4)), textures: tex, slots }
  const ink = property('vec4', 'groundInk'), face = property('vec3', 'groundFace'), rest = property('vec3', 'groundRest'), light = property('vec3', 'groundLight'), at = (map, uv, l, dx, dy) => texture(map, uv).depth(l).grad(dx, dy)

  m.colorNode = Fn(() => {
    const P = positionWorld.toVar(), N = normalWorldGeometry.normalize().toVar(), away = cameraPosition.sub(P).length().toVar(), eye = cameraPosition.sub(P).div(away).toVar(), dPx = dFdx(P).toVar(), dPy = dFdy(P).toVar()
    // Slow noise at two sizes, off one another's grid, decides who lies where and keeps the eye from finding the repeat.
    const slow = texture(detail, P.xz.div(41.3)).x.toVar(), mid = texture(detail, vec2(P.x.mul(0.8).sub(P.z.mul(0.6)), P.x.mul(0.6).add(P.z.mul(0.8))).div(11.7)).x.toVar(), cloud = slow.mul(0.62).add(mid.mul(0.38)).toVar(), fuzzy = mid.sub(0.5)
    const marks = (mask ? (() => { const t = new THREE.DataTexture(mask.data, mask.res, mask.res); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; u.mask = t; const q = P.xz.sub(vec2(mask.x0, mask.z0)).div(mask.size), edge = q.sub(0.5).abs(), inside = smoothstep(0.5, 0.47, edge.x.max(edge.y)); return texture(t, q).mul(inside) })() : vec4(0)).toVar()
    // How much of each layer. What is above another takes its share first.
    const w = GROUND_SLOTS.map(() => float(0).toVar()), left = float(1).toVar(), take = (k, amount) => { const l = layer(k); if (l < 0) return; const a = amount.clamp().mul(left).toVar(); w[l].assign(a); left.subAssign(a) }
    take('slope', smoothstep(u.steep.x, u.steep.y, float(1).sub(N.y).add(fuzzy.mul(0.14))))
    take('litter', smoothstep(0.1, 0.55, marks.y.add(fuzzy.mul(0.5))))
    take('low', smoothstep(u.wetLevel.add(u.wetFade), u.wetLevel.sub(u.wetFade), P.y.add(fuzzy.mul(u.wetFade).mul(3))))
    take('patch', smoothstep(0.035, -0.035, cloud.sub(mix(0.3, 0.66, u.patches))).mul(marks.w.oneMinus()))
    w[layer('flat')].assign(left)
    // The two strongest are drawn. The third's share is taken off both, so nothing jumps where they change places.
    const a = int(0).toVar(), b = int(0).toVar(), wa = float(-1).toVar(), wb = float(-1).toVar(), wc = float(0).toVar()
    slots.forEach((_, i) => { If(w[i].greaterThan(wa), () => { wc.assign(wb.max(0)); wb.assign(wa); b.assign(a); wa.assign(w[i]); a.assign(int(i)) }).ElseIf(w[i].greaterThan(wb), () => { wc.assign(wb.max(0)); wb.assign(w[i]); b.assign(int(i)) }).ElseIf(w[i].greaterThan(wc), () => { wc.assign(w[i]) }) })
    wa.subAssign(wc); wb.assign(wb.max(0).sub(wc).max(0)); const sum = wa.add(wb).max(1e-4)

    // One layer: from above, twice where its two offsets meet (so the same spot never comes round again), and from both sides on cliffs.
    const side = N.abs().pow(5).toVar(); side.divAssign(side.x.add(side.y).add(side.z)); const near = smoothstep(7, 2, away).mul(u.parallax).toVar()
    const layerAt = l => {
      const f = facts.element(l), k = f.x.toVar(), C = vec4(0).toVar(), G = vec4(0).toVar(), S = vec2(0).toVar(), n = vec3(0).toVar(), dx = dPx.mul(k), dy = dPy.mul(k)
      const spot = slow.mul(0.5).add(mid).mul(9).toVar(), i0 = spot.floor(), part = spot.sub(i0).toVar(), off = i => sin(vec2(3.17, 7.31).mul(i.add(1.7))).mul(43.7), uv = P.xz.mul(k).toVar()
      const add = (uv, dx, dy, weight, turn) => { const c = at(tex.colour, uv, l, dx, dy).toVar(), q = at(tex.normal, uv, l, dx, dy).toVar(), g = at(tex.glow, uv, l, dx, dy), t = q.xy.mul(2).sub(1).mul(u.relief).toVar(); C.addAssign(c.mul(weight)); G.addAssign(g.mul(weight)); S.addAssign(q.zw.mul(weight)); n.addAssign(turn(t, t.dot(t).oneMinus().max(0.05).sqrt()).mul(weight)) }
      const flat = (t, z) => vec3(t.x.add(N.x), z.mul(N.y.abs()), N.z.sub(t.y))
      If(side.y.greaterThan(0.02), () => {
        const swap = smoothstep(0.35, 0.65, part).toVar(), dxz = dx.xz.toVar(), dyz = dy.xz.toVar(), o0 = off(i0).toVar(), o1 = off(i0.add(1)).toVar()
        // Close by, strong devices look down into the relief: step along the line of sight until it goes under the surface.
        If(near.greaterThan(0.01), () => { const o = part.lessThan(0.5).select(o0, o1), run = eye.xz.div(eye.y.max(0.22)).mul(f.y).mul(k).mul(near).negate().div(12).toVar(), deep = float(0).toVar(), q = uv.toVar(), seen = float(0).toVar(), was = float(0).toVar(); Loop(12, () => { const h = at(tex.colour, q.add(o), l, dxz, dyz).w.oneMinus(); If(seen.lessThan(0.5), () => { If(h.lessThanEqual(deep), () => { const over = deep.sub(h), before = was.max(1e-3); q.subAssign(run.mul(over.div(over.add(before)))); seen.assign(1) }).Else(() => { was.assign(h.sub(deep)); q.addAssign(run); deep.addAssign(1 / 12) }) }) }); uv.assign(q) })
        If(swap.lessThan(0.99), () => add(uv.add(o0), dxz, dyz, side.y.mul(swap.oneMinus()), flat)); If(swap.greaterThan(0.01), () => add(uv.add(o1), dxz, dyz, side.y.mul(swap), flat))
      })
      const flip = v => vec2(v.x, v.y.negate())
      If(side.x.greaterThan(0.02), () => add(flip(P.zy.mul(k)), flip(dx.zy), flip(dy.zy), side.x, (t, z) => vec3(z.mul(N.x), t.y.add(N.y), t.x.add(N.z))))
      If(side.z.greaterThan(0.02), () => add(flip(P.xy.mul(k)), flip(dx.xy), flip(dy.xy), side.z, (t, z) => vec3(t.x.add(N.x), t.y.add(N.y), z.mul(N.z))))
      return { C, G, S, n, f }
    }
    const A = layerAt(a), n = A.n, C = A.C, G = A.G, S = A.S, pulse = A.f.z.toVar(), soft = A.f.w.toVar()
    If(wb.div(sum).greaterThan(0.01), () => { const B = layerAt(b), ha = wa.div(sum).add(C.w.mul(0.45)), hb = wb.div(sum).add(B.C.w.mul(0.45)), top = ha.max(hb).sub(0.16), ka = ha.sub(top).max(0), kb = hb.sub(top).max(0), t = kb.div(ka.add(kb)).mul(smoothstep(0.01, 0.08, wb.div(sum))).toVar(); C.assign(mix(C, B.C, t)); G.assign(mix(G, B.G, t)); S.assign(mix(S, B.S, t)); n.assign(mix(n, B.n, t)); pulse.assign(mix(pulse, B.f.z, t)); soft.assign(mix(soft, B.f.w, t)) })

    const col = C.xyz.toVar(), rough = S.x.toVar(), shade = S.y.toVar(), t = world.time
    // Broad light and dark, and a drift of hue, so a plain is not one colour to the horizon.
    col.mulAssign(slow.sub(0.5).mul(1.1).add(mid.sub(0.5).mul(0.5)).add(1).clamp(0.55, 1.5)); col.assign(mix(col, col.mul(vec3(1.1, 1, 0.88)), smoothstep(0.42, 0.62, slow)))
    // Up close the surface has a grain finer than its map.
    const g = texture(detail, P.xz.mul(5.3)).toVar(); If(away.lessThan(3.5), () => { const k = smoothstep(3.5, 1, away); col.mulAssign(g.x.sub(0.5).mul(0.5).mul(k).add(1)); n.addAssign(vec3(g.x.sub(0.48), 0, g.y.sub(0.5).mul(0.3)).mul(0.22).mul(k)) })
    // It breathes: slow swells lean the light and warm the colour.
    const swell = sin(t.mul(0.9).add(cloud.mul(38))).mul(soft); n.addAssign(vec3(swell, 0, sin(t.mul(0.75).add(mid.mul(31))).mul(soft)).mul(0.05)); col.mulAssign(swell.mul(0.07).add(1))
    const lit = G.xyz.mul(mix(1, sin(t.mul(0.8).sub(cloud.mul(44))).mul(0.5).add(0.5).pow(2).mul(1.35).add(0.3), pulse)).toVar()
    if (mask) {
      const soil = marks.x.toVar(), crumbs = texture(detail, P.xz.mul(0.62)).toVar(), cracks = smoothstep(0.2, 0.04, crumbs.y).mul(smoothstep(0.35, 0.8, soil)).mul(smoothstep(24, 9, away)).toVar(), lifted = smoothstep(0.1, 0.75, soil.add(crumbs.x.sub(0.5).mul(0.7))).toVar()
      col.assign(mix(col, u.soil.mul(crumbs.x.mul(0.9).add(0.55)).mul(C.w.mul(0.6).add(0.6)), lifted.mul(0.72))); col.mulAssign(cracks.mul(0.7).oneMinus()); shade.mulAssign(cracks.mul(0.5).oneMinus()); rough.assign(mix(rough, 0.92, lifted.mul(0.8))); lit.mulAssign(lifted.mul(0.8).oneMinus()); G.w.mulAssign(lifted.oneMinus())
      // Threads: fine lines out of the roots, wet where they run.
      const veins = smoothstep(0.45, 0.95, texture(detail, P.xz.mul(0.83)).z).max(smoothstep(0.55, 1, texture(detail, P.zx.mul(0.37)).z).mul(0.8)).mul(smoothstep(0.08, 0.7, marks.z)).mul(smoothstep(30, 8, away)).toVar()
      col.assign(mix(col, u.thread, veins.mul(0.55))); rough.assign(mix(rough, 0.18, smoothstep(0.35, 0.95, marks.z).mul(0.55))); lit.addAssign(u.pulse.mul(veins).mul(sin(t.mul(1.1).sub(mid.mul(30))).mul(0.5).add(0.5)).mul(0.14))
      // Where feet go the ground is pressed flat, pale and dull.
      const worn = marks.w.toVar(); col.assign(mix(col, u.worn.mul(crumbs.x.mul(0.5).add(0.72)), worn.mul(0.42))); rough.assign(mix(rough, 0.88, worn.mul(0.8))); n.assign(mix(n, N, worn.mul(0.6))); lit.mulAssign(worn.oneMinus())
      if (roots) { const p = new THREE.DataTexture(mask.near, mask.res, mask.res); p.minFilter = p.magFilter = THREE.NearestFilter; p.needsUpdate = true; u.near = p; const q = P.xz.sub(vec2(mask.x0, mask.z0)).div(mask.size).mul(mask.res), id = textureLoad(p, ivec2(q.floor().clamp(0, mask.res - 1))).toVar(), node = id.x.mul(255).add(id.y.mul(65280)).add(0.5).floor(), beam = roots.light.at(node).mul(id.z.pow(3)); lit.addAssign(u.pulse.mul(beam).mul(veins.mul(2.2).add(0.32))) }
    }
    if (steps) lit.addAssign(u.pulse.mul(stepGlow(P)).mul(0.5))
    // Far off, details finer than a pixel would sparkle: lay them flat and let roughness say it instead.
    const far = smoothstep(9, 55, away); n.assign(mix(n.normalize(), N, far.mul(0.75))); rough.assign(mix(rough, rough.max(0.62), far)); shade.assign(mix(shade, 1, far.mul(0.4)))
    face.assign(n.normalize()); rest.assign(vec3(rough.clamp(0.04, 1), shade, G.w)); light.assign(lit); return ink.assign(vec4(col.max(0), 1))
  })()
  m.normalNode = toView(face); m.roughnessNode = rest.x; m.aoNode = rest.y; m.metalnessNode = rest.z; m.emissiveNode = light.mul(u.glow).mul(world.glow).mul(1.5)
  const free = m.dispose.bind(m); m.dispose = () => { tex.dispose(); u.mask?.dispose(); u.near?.dispose(); free() }
  return m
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
