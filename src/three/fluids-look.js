// How liquids take the light: one material for everything that runs, hangs and falls, one for what lies on the ground, one for smoke and glow.
// They bring their own sky to reflect (fluidSky), so a wet thing looks wet in a scene with no environment map, and cost no extra pass.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, exp, float, floor, Fn, fract, If, Loop, max, mix, modelViewMatrix, normalWorldGeometry, positionGeometry, positionLocal, positionWorld, pow, refract, reflect, sin, smoothstep, step, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { POOL } from '../fluids/pool.js'
import { world } from './material.js'

/** What liquids mirror. Linear colours; set them to your own sky, or call fluids.light(). power 0 leaves reflections to your scene's environment map. */
export const fluidSky = { top: uniform(new THREE.Color(0.32, 0.5, 0.85)), low: uniform(new THREE.Color(0.85, 0.88, 0.95)), ground: uniform(new THREE.Color(0.1, 0.085, 0.1)), key: uniform(new THREE.Color(1, 0.95, 0.86)), power: uniform(1), /** A plant's own light is louder at night. */ night: uniform(0) }
const now = world.time
// The sky in direction d, seen in a surface this rough: a bright horizon, the sun, and a tall soft window that draws a long highlight down every thread.
const skyAt = Fn(([d, rough]) => {
  const y = d.y, soft = rough.mul(0.5).add(0.03), up = mix(fluidSky.low, fluidSky.top, smoothstep(0, 0.75, y)), c = mix(fluidSky.ground.mul(y.add(1).mul(0.6).add(0.4)), up, smoothstep(soft.negate(), soft, y.add(0.02))), s = d.dot(world.sun.normalize()).max(0)
  const side = vec3(world.sun.z, 0, world.sun.x.negate()).normalize(), a = d.dot(side), pane = smoothstep(0.36, float(0.36).add(soft), a).mul(smoothstep(float(0.8).add(soft), 0.8, a)).mul(smoothstep(-0.1, soft.add(0.05), y)).mul(smoothstep(0.98, 0.8, y))
  return c.add(fluidSky.key.mul(pow(s, mix(700, 14, rough)).mul(mix(9, 0.7, rough)).add(pane.mul(0.85).mul(rough.oneMinus()))))
})
const hash3 = Fn(([p]) => { const q = fract(p.mul(vec3(0.1031, 0.103, 0.0973))).toVar(); q.addAssign(q.dot(q.yxz.add(33.33))); return fract(q.xxy.add(q.yxx).mul(q.zyx)) })
// Bubbles in a skin: x how high the skin stands, y the shine of a rim, z which bubble. grow: they swell and pop, each in its own time.
const bubbles = Fn(([p, grow]) => {
  const c = floor(p), f = fract(p), best = vec3(0, 0, 0).toVar()
  Loop({ start: -1, end: 2 }, { start: -1, end: 2 }, ({ i, j }) => { const g = vec3(float(i), 0, float(j)), h = hash3(c.add(g)), life = fract(now.mul(h.x.mul(0.35).add(0.2)).add(h.z.mul(7))), r = h.y.mul(0.3).add(0.3).mul(mix(1, smoothstep(0, 0.75, life).mul(smoothstep(1, 0.96, life)), grow)), d = g.xz.add(h.xz.mul(0.8).add(0.1)).sub(f.xz).length().div(r.max(0.02)), v = d.mul(d).oneMinus().max(0).sqrt(); If(v.greaterThan(best.x), () => { best.assign(vec3(v, smoothstep(0.55, 0.95, d).mul(step(d, 1)), h.z)) }) })
  return best
})
// Plates with cracks between them, for cooling lava and shrinking skins: x distance to the crack, y which plate.
const plates = Fn(([p]) => {
  const c = floor(p), f = fract(p), a = float(9).toVar(), b = float(9).toVar(), k = float(0).toVar()
  Loop({ start: -1, end: 2 }, { start: -1, end: 2 }, ({ i, j }) => { const g = vec3(float(i), 0, float(j)), h = hash3(c.add(g)), d = g.xz.add(h.xz).sub(f.xz).length(); If(d.lessThan(a), () => { b.assign(a); a.assign(d); k.assign(h.y) }).ElseIf(d.lessThan(b), () => { b.assign(d) }) })
  return vec2(b.sub(a), k)
})
const wavy = p => sin(p.x.mul(1.7).add(sin(p.y.mul(2.3).add(p.z)))).mul(sin(p.z.mul(1.9).add(sin(p.x.mul(2.1))))) // smooth, cheap, never the same twice in a frame
const film = (facing, d) => { const c = float(1).sub(float(1).sub(facing.mul(facing)).div(1.77)).max(0).sqrt(), o = d.mul(c).mul(2 * 1.33 * 6.283); return vec3(o.div(0.65), o.div(0.54), o.div(0.45)).cos().mul(-0.5).add(0.5) }

/**
 * The shared law. q: { N world normal, V to the eye, color, thick (beads), clarity, gloss, sheen, metal, glow, dry 0..1, heat, crust, foam, crystal, at (metres / bead) }.
 * -> { color, rough, metal, light, alpha }.
 */
function wet({ N, V, color, deep, thick, clarity, gloss, sheen, metal, glow, dry, heat, crust, at }) {
  const facing = N.dot(V).abs().clamp(0, 1), F = facing.oneMinus().pow(5).mul(0.9).add(0.045), rough = mix(0.62, 0.05, gloss).add(dry.mul(0.45)).min(0.95), body = mix(color, deep, smoothstep(0.5, 2.6, thick).mul(0.6).add(dry.mul(0.35)).min(1)), sunward = world.sun.normalize()
  const R = reflect(V.negate(), N), T = refract(V.negate(), N, float(1 / 1.33)), clear = clarity.mul(dry.mul(0.6).oneMinus()), veil = float(1).sub(exp(thick.mul(clarity.oneMinus().mul(6).add(0.12)).negate())), solid = mix(float(1), veil, smoothstep(0.05, 0.3, clarity))
  // A thin film of oil: broad, slow bands, because its thickness changes gently.
  const colours = film(facing, wavy(at.mul(0.2).add(now.mul(0.03))).mul(0.13).add(wavy(at.mul(0.47)).mul(0.05)).add(thick.mul(0.05)).add(0.36))
  const shine = skyAt(R, rough).mul(mix(vec3(F), mix(color, vec3(1), F), metal)).mul(mix(vec3(1), colours.mul(2.6).add(0.2), sheen)).add(colours.mul(sheen).mul(skyAt(vec3(0, 1, 0), float(1))).mul(0.17)).mul(dry.mul(0.75).oneMinus()).mul(crust.mul(0.85).oneMinus()).mul(fluidSky.power)
  // Light goes in at the top and comes out at the bottom, brightest opposite the sun: that is what makes a drop look like a jewel.
  const jewel = pow(T.dot(sunward).mul(0.5).add(0.5).max(0), 4).mul(1.1), inner = color.mul(fluidSky.key.mul(jewel).add(skyAt(T, float(0.6)).mul(0.22))).mul(clear).mul(metal.oneMinus()).mul(crust.oneMinus()).mul(fluidSky.power)
  const own = color.mul(glow).mul(clarity.mul(0.65).add(0.35)).mul(fluidSky.night.mul(1.35).add(0.22).add(glow.mul(glow).mul(0.5))).mul(world.glow).mul(facing.mul(0.6).add(0.4)).mul(crust.oneMinus())
  // Lava: what is hot shines from red to yellow, what has cooled is black rock with light in its cracks.
  const hot = mix(vec3(0.5, 0.03, 0.003), mix(vec3(0.95, 0.11, 0.004), vec3(1.55, 0.42, 0.035), smoothstep(0.75, 1.05, heat)), smoothstep(0.15, 0.7, heat))
  const plate = plates(at.mul(vec3(1.05)).add(wavy(at).mul(0.25))), crack = smoothstep(0.03, 0.2, plate.x), cool = smoothstep(1.18, 0.7, heat.add(plate.y.sub(0.5).mul(0.35))), rock = crack.mul(cool), breath = sin(now.mul(0.9).add(plate.y.mul(6.28))).mul(0.12).add(0.95)
  const melt = hot.mul(rock.mul(0.985).oneMinus()).mul(breath).mul(facing.mul(0.45).add(0.55)).mul(mix(1, 0.35, dry)).mul(crust), alpha = max(max(solid, crust), max(F, shine.dot(vec3(0.3, 0.55, 0.15)).min(1)))
  // Highlights lie on top of a clear thing however clear it is, so they are divided by what will thin them.
  return { color: mix(body, vec3(0.02, 0.017, 0.018).mul(plate.y.add(0.6)), crust).mul(metal.mul(0.7).oneMinus()), rough: mix(rough, 0.85, crust), metal: metal.mul(0.85), light: shine.div(alpha.max(0.04)).add(inner).add(own).add(melt), alpha }
}

/** Runs, drops, strings, lumps and wounds. The geometry carries everything: see Skin in fluids.js. */
export function flowMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: true }), ink = varying(attribute('ink', 'vec4')), look = varying(attribute('look', 'vec4')), more = varying(attribute('more', 'vec4')), state = varying(attribute('state', 'vec4')), at = varying(positionLocal.div(attribute('deep', 'vec4').w.max(1e-6))), deepC = varying(attribute('deep', 'vec4').xyz)
  const color = ink.xyz.mul(ink.xyz), deep = deepC, thick = state.x, dry = state.y, heat = state.z, eaten = state.w, crust = more.x, foam = more.y, crystal = more.z, flesh = more.w
  const V = cameraPosition.sub(positionWorld).normalize(), N0 = normalWorldGeometry.normalize()
  const parts = Fn(() => {
    const N = N0.toVar(), rim = float(0).toVar(), pale = float(0).toVar()
    If(foam.greaterThan(0.01), () => { // froth: every bubble its own little dome, big ones among small
      const p = at.mul(1.5), a = bubbles(vec3(p.x.add(p.z.mul(0.35)), 0, p.y.add(p.z.mul(0.6))).add(vec3(0.1, 0, 0.1)), float(0.5)), b = bubbles(vec3(p.x.sub(p.z.mul(0.4)), 0, p.y).mul(2.3), float(0.3)), up = max(a.x, b.x.mul(0.6)); rim.assign(max(a.y, b.y.mul(0.7)).mul(foam)); pale.assign(up.mul(foam))
      N.assign(N.add(vec3(sin(a.z.mul(40).add(a.x.mul(3))), sin(a.z.mul(63)), sin(b.z.mul(51).add(b.x.mul(3)))).mul(up.oneMinus()).mul(0.55).mul(foam)).normalize())
    })
    If(crystal.greaterThan(0.01), () => { // set sap: flat faces that catch the light one at a time
      const f = floor(at.mul(1.15).add(wavy(at.mul(0.8)).mul(0.4))), h = hash3(f).sub(0.5); N.assign(mix(N, N.add(h.mul(1.25)).normalize(), crystal)) })
    return vec4(N, rim.add(pale.mul(2)))
  })().toVar(), N = parts.xyz, rim = fract(parts.w.min(1.999)).mul(step(0.01, foam))
  const o = wet({ N, V, color, deep, thick, clarity: look.x, gloss: look.y, sheen: look.z, metal: look.w, glow: ink.w.mul(1.6), dry, heat, crust, at })
  // The wound itself: dark at its middle, wet, with fibres running round, closing over pale.
  const fibre = sin(at.x.mul(9).add(wavy(at.mul(3)).mul(3))).mul(sin(at.y.mul(11).add(wavy(at.mul(2)).mul(2)))).mul(0.5).add(0.5), hole = mix(deep.mul(0.12), color.mul(fibre.mul(0.5).add(0.35)), smoothstep(0, 1, thick)), pit = vec3(0.012, 0.008, 0.006)
  const eat = smoothstep(0.25, 0.9, eaten.add(wavy(at.mul(1.4)).mul(0.35)).mul(step(0.001, eaten)))
  m.colorNode = mix(mix(o.color, hole, flesh), pit, eat.mul(0.85)).add(vec3(rim.mul(0.12))); m.roughnessNode = mix(o.rough, 0.35, flesh); m.metalnessNode = o.metal; m.normalNode = N.transformDirection(cameraViewMatrix)
  m.emissiveNode = mix(o.light, skyAt(reflect(V.negate(), N), float(0.25)).mul(0.07).add(color.mul(ink.w).mul(fluidSky.night.mul(0.6).add(0.08))), flesh).mul(eat.mul(0.8).oneMinus()).add(color.mul(rim).mul(0.06)).add(color.mul(smoothstep(0.1, 0.5, eat).mul(smoothstep(1, 0.6, eat))).mul(0.6)); m.opacityNode = mix(o.alpha, 1, max(flesh, eat))
  return m
}

/** What lies on the ground. map: depth in rests, rings, stain, pit or heat. */
export function poolMaterial(map, { l, blood, bead, size }) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), X = l.shape, T = texture(map), color = uniform(new THREE.Color(blood.color)), deep = uniform(new THREE.Color(blood.deep)), glow = uniform(blood.glow), fire = uniform(0), px = 1 / POOL, high = X.rest * (X.foam ? 1.5 : 1)
  // Bicubic: the grid is coarse, its edges must not be.
  const smoothAt = Fn(([p]) => { const q = p.mul(POOL).sub(0.5), i = floor(q), f = q.sub(i), g = f.oneMinus(), w0 = g.mul(g).mul(g).div(6), w1 = f.mul(f).mul(f.mul(3).sub(6)).add(4).div(6), w3 = f.mul(f).mul(f).div(6), w2 = vec2(1).sub(w0).sub(w1).sub(w3), s0 = w0.add(w1), s1 = w2.add(w3), a = i.sub(0.5).add(w1.div(s0)).mul(px), b = i.add(1.5).add(w3.div(s1)).mul(px); return T.sample(vec2(a.x, a.y)).mul(s0.x).add(T.sample(vec2(b.x, a.y)).mul(s1.x)).mul(s0.y).add(T.sample(vec2(a.x, b.y)).mul(s0.x).add(T.sample(vec2(b.x, b.y)).mul(s1.x)).mul(s1.y)) })
  const P = uv(), at = vec3(P.x, 0, P.y).mul(size / bead), c = smoothAt(P).toVar(), cx = smoothAt(P.add(vec2(px * 0.8, 0))).toVar(), cz = smoothAt(P.add(vec2(0, px * 0.8))).toVar()
  // The edge of a puddle is a rounded lip, its middle flat: surface tension does that.
  const dome = h => float(1).sub(exp(h.mul(-2.6))), rise = high * bead / (size * px * 0.8), h0 = dome(c.x)
  const V = cameraPosition.sub(positionWorld).normalize(), ring = X.ripple ? 0.5 : 0
  const extra = Fn(() => { // x, z slope; bubble rims
    const s = vec3(0).toVar(); if (X.foam || X.fizz || X.blister) { const g = X.foam ? 0.35 : 1, k = X.foam ? 1 : X.fizz ? 0.95 : 0.55, a = bubbles(at.mul(k), float(g)).toVar(), a2 = bubbles(at.mul(k).add(vec3(0.07, 0, 0)), float(g)), a3 = bubbles(at.mul(k).add(vec3(0, 0, 0.07)), float(g)), b = X.foam ? bubbles(at.mul(2.9), float(0.3)) : a; s.assign(vec3(a.x.sub(a2.x), a.x.sub(a3.x), max(a.y, X.foam ? b.y.mul(0.6) : 0)).mul(vec3(3.2, 3.2, 1)).mul(X.blister ? step(0.45, a.z) : 1).mul(smoothstep(0.25, 0.7, c.x))) } return s
  })().toVar()
  const N = vec3(h0.sub(dome(cx.x)).mul(rise).add(c.y.sub(cx.y).mul(ring)).add(extra.x), 1, h0.sub(dome(cz.x)).mul(rise).add(c.y.sub(cz.y).mul(ring)).add(extra.y)).normalize()
  const here = smoothstep(0.05, 0.13, c.x), dry = uniform(0), thick = c.x.mul(X.rest * 1.6 + 0.12), k = v => float(v), ember = X.crust ? c.w : float(0)
  const o = wet({ N, V, color, deep, thick, clarity: k(l.clarity), gloss: k(l.gloss), sheen: k(l.sheen), metal: k(l.metal), glow, dry, heat: ember, crust: k(X.crust ?? 0), at })
  // What it leaves: a dark stain, darkest at the rim where it dried last; acid leaves a hole with a pale, eaten edge.
  const pit = X.fizz ? c.w : float(0), px2 = X.fizz ? c.w.sub(cx.w) : float(0), pz2 = X.fizz ? c.w.sub(cz.w) : float(0), edge = smoothstep(0.1, 0.5, c.z).mul(smoothstep(1.05, 0.6, c.z)), mark = smoothstep(0.05, 0.6, c.z), dye = l.does.includes('stain') ? 0.85 : l.viscosity > 1 ? 0.35 : 0.42, stain = mark.mul(dye).add(edge.mul(0.12)).mul(l.metal ? 0 : 1), ground = mix(deep.mul(0.3), vec3(0.012, 0.01, 0.012), 0.45)
  const hole = smoothstep(0.12, 0.7, pit), slope = px2.mul(world.sun.x).add(pz2.mul(world.sun.z)).mul(9), floorC = mix(ground, vec3(0.012, 0.009, 0.007), hole).add(color.mul(smoothstep(0.08, 0.3, pit).mul(smoothstep(0.62, 0.32, pit))).mul(0.35)).add(max(slope, 0).mul(0.2)), under = max(stain, hole.mul(0.95)), top = here.mul(o.alpha), alpha = top.add(under.mul(top.oneMinus()))
  const share = top.div(alpha.max(1e-3)), flame = vec3(1.6, 0.55, 0.1).mul(fire).mul(sin(now.mul(2.1).add(at.x)).mul(sin(now.mul(1.7).add(at.z))).mul(0.2).add(0.8))
  m.colorNode = mix(floorC, o.color, share); m.roughnessNode = mix(float(0.92), o.rough, share); m.metalnessNode = o.metal.mul(share); m.normalNode = mix(vec3(0, 1, 0), N, share).normalize().transformDirection(cameraViewMatrix); m.emissiveNode = o.light.add(vec3(extra.z.mul(X.foam ? 0.1 : 0.25)).mul(color.add(0.25))).add(flame).mul(share); m.opacityNode = alpha
  m.positionNode = positionLocal.add(vec3(0, dome(T.sample(uv()).level(0).x).mul(high * bead).add(0), 0)); m.userData.fluid = { color, deep, glow, fire, dry }; return m
}

/** Smoke, spores, sparks and the light round plasma: soft discs that face the eye, drawn together. Additive where alpha is 0. */
export function puffMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false }), spot = attribute('spot', 'vec4'), tint = varying(attribute('tint', 'vec4')), kind = varying(attribute('kind', 'float'))
  m.vertexNode = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(spot.xyz, 1)).add(vec4(positionGeometry.xy.mul(spot.w), 0, 0)))
  const d = uv().sub(0.5).mul(2).length(), soft = d.oneMinus().max(0), a = mix(soft.mul(soft).mul(float(3).sub(soft.mul(2))), smoothstep(1, 0.8, d).mul(smoothstep(0.2, 1, d).mul(0.8).add(0.2)), kind); m.colorNode = vec4(tint.xyz.mul(a), tint.w.mul(a)); return m
}
