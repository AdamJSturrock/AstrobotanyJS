// Plant materials. Three for the whole world (solid, thin, glass); what differs between plants lives in attributes and in mesh.userData.plant.
import * as THREE from 'three/webgpu'
import { vec2, attribute, If, Loop, positionWorld, uniformArray, normalLocal, cos, cross, dFdx, dFdy, dot, float, Fn, mix, modelWorldMatrix, normalGeometry, normalView, positionGeometry, positionLocal, positionView, positionViewDirection, pow, sin, smoothstep, texture, uniform, varying, vec3, vec4 } from 'three/tsl'
import { detailTexture } from './detail.js'
import { season } from '../motion.js'

/** Time for every plant. rate 0 holds it still, 2 runs it double; step by adding to t. */
export const clock = { t: 0, rate: 1, last: 0 }
const clockNode = uniform(0).onRenderUpdate(frame => { const d = Math.min(0.1, Math.max(0, frame.time - clock.last)); clock.last = frame.time; clock.t += d * clock.rate; return clock.t })
/** Ways of looking at a plant. */
export const VIEWS = { Full: 0, Clay: 1, Light: 2, Outline: 3 }
/** Footsteps: where something touched the ground, and when. Ground plants light up there and fade. Call step(x, z). */
const STEPS = 24, steps = uniformArray(Array.from({ length: STEPS }, () => new THREE.Vector4(0, 0, -99, 0)), 'vec4'); let stepAt = 0
export function step(x, z, strength = 1) { steps.array[stepAt].set(x, z, clock.t, strength); stepAt = (stepAt + 1) % STEPS }
/** Shared knobs. Set .value on any of them at any time. */
export const world = {
  /** 0 air, 1 water; -1 lets each plant use its own element. */ medium: uniform(-1), strength: uniform(1), direction: uniform(0.4), 
  /** Brightness of bioluminescence. */ glow: uniform(1), /** How much the light travels, 0 steady. */ pulse: uniform(1), /** Fine surface detail. */ detail: uniform(1), time: clockNode,
  /** One of VIEWS. */ view: uniform(0), /** 0 keeps wandering plants on the spot. */ free: uniform(1),
  /** Something near: a hand, a player. xyz in world space, w its strength 0..1. */ touch: uniform(new THREE.Vector4(0, -999, 0, 0)), /** How far a touch is felt, metres. */ feel: uniform(1),
  /** Footsteps: how wide each glows, metres, and how long it takes to fade, seconds. */ stepSize: uniform(0.45), stepFade: uniform(4),
  /** Age of everything, 0 sprout to 1 grown; multiplies each plant's own. */ age: uniform(1),
  /** The season, set by setSeason(0..4). */ open: uniform(1), vigour: uniform(1), light: uniform(1),
}
/** 0 Flush, 1 Bloom, 2 Spore, 3 Dormant, 4 Flush again. Fractions fall between. */
export function setSeason(s) { const y = season(s); world.open.value = y.open; world.vigour.value = y.life; world.light.value = y.light }
const plant = (key, fallback) => uniform(fallback).onObjectUpdate(({ object }) => object.userData.plant?.[key] ?? fallback)

/** How much the footsteps light a point, 0..1.5. For your own ground material too. */
export const stepGlow = Fn(([at]) => { const sum = float(0).toVar(); Loop(STEPS, ({ i }) => { const s = steps.element(i), age = world.time.sub(s.z), d = at.xz.sub(s.xy).length(); sum.addAssign(s.w.mul(smoothstep(world.stepSize, 0, d).pow(1.5)).mul(smoothstep(world.stepFade, 0, age)).mul(age.greaterThanEqual(0).select(1, 0))) }); return sum.min(1.5) })
const plantVector = key => uniform(new THREE.Vector3()).onObjectUpdate(({ object }, self) => self.value.fromArray(object.userData.plant?.[key] ?? [0, 0, 0]))

/** Instancing has already moved positionLocal, so run the pose in the plant's own space and lay the instance's turn and size over it. */
const instanced = posed => positionLocal.add(posed.sub(positionGeometry))

/** The motion law of src/motion.js in TSL. Keep the two the same. */
const swayNode = Fn(([p, bind, along, height, reach, water, restless]) => {
  const dx = cos(world.direction), dz = sin(world.direction), w = water, air = float(1).sub(w), T = world.time, travel = p.x.mul(dx).add(p.z.mul(dz)).mul(0.35)
  const surge = (t, ph) => w.mul(sin(t.mul(1.15).sub(travel).add(ph)).mul(0.75).add(sin(t.mul(0.47).sub(travel.mul(0.6)).add(ph.mul(2))).mul(0.35))).add(air.mul(sin(t.mul(1.5).sub(travel.mul(2)).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).sub(travel.mul(3)).add(ph.mul(3))).mul(0.16))))
  const stem = bind.x.mul(bind.x).mul(height).mul(w.mul(0.055).add(air.mul(0.022))).mul(world.strength), s0 = surge(T, bind.y.mul(2)).mul(stem), side0 = sin(T.mul(0.9).add(bind.y.mul(6.283))).mul(stem).mul(0.35)
  const a = bind.z.mul(reach).mul(pow(along.max(1e-4), 1.35)).mul(world.strength).mul(w.add(air.mul(0.5))), ph = bind.w.mul(6.283), rate = w.mul(1.5).add(air.mul(2.6))
  const s1 = surge(T.sub(along.mul(w.mul(0.9).add(0.25))), bind.w.mul(1.2)).mul(0.6), whip = sin(T.mul(rate).sub(along.mul(4.6)).add(ph)).mul(0.34), lift = cos(T.mul(rate).mul(0.73).sub(along.mul(3.8)).add(ph.mul(1.7))).mul(0.26)
  const c = bind.z.mul(reach).mul(pow(along.max(1e-4), 1.2)).mul(restless).mul(0.55), R = world.time, su = R.mul(0.83).add(ph.mul(3)), sv = along.mul(3.1)
  const search = vec3(sin(su.sub(sv)).mul(cos(R.mul(0.31).add(ph))), sin(su.mul(0.77).sub(sv.mul(1.3)).add(ph.mul(2))).mul(0.7), cos(su.mul(1.13).sub(sv)).mul(cos(R.mul(0.27).add(ph.mul(1.6))))).mul(c)
  return search.add(vec3(dx.mul(s0).sub(dz.mul(side0)).add(a.mul(dx.mul(s1).sub(dz.mul(whip)))), a.mul(lift), dz.mul(s0).add(dx.mul(side0)).add(a.mul(dz.mul(s1).add(dx.mul(whip))))))
})

const ss = (a, b, x) => { const t = x.sub(a).div(float(b).sub(a)).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }
const peak = (x, k) => pow(sin(x.mul(6.283)).mul(0.5).add(0.5).max(1e-4), k)
/** knock() of src/motion.js. */
const knockNode = x => { const f = x.fract(), k = (a, w) => ss(a, a + w * 0.3, f).mul(float(1).sub(ss(a + w * 0.3, a + w, f))); return k(0, 0.28).max(k(0.24, 0.42).mul(0.7)) }
/** life() of src/motion.js. */
const lifeNode = ({ p, r, a, part, flex, phase0, along, breath, beat, tempo, age, open, throb, rate, train }) => {
  const t = world.time, q = p.sub(r).toVar(), h = q.dot(a).toVar(), born = ss(flex.mul(0.82), flex.mul(0.82).add(0.18), age), girth = born.mul(mix(age.mul(0.65).add(0.35), open, part)).toVar()
  const gulp = float(1).sub(part).mul(breath).mul(0.17).mul(peak(flex.mul(train).sub(t.mul(rate)), 4)).add(throb.mul(mix(0.15, 0.09, part)).mul(knockNode(t.mul(tempo).sub(flex.mul(0.12))))).toVar()
  const x = t.mul(tempo).add(phase0).sub(along.mul(0.22)).sub(flex.mul(0.15)).fract(), b = part.mul(beat).mul(ss(0, 0.18, x)).mul(float(1).sub(ss(0.18, 0.85, x))).toVar()
  const side = girth.mul(gulp.add(1).sub(b.mul(0.26))), tall = mix(girth.mul(gulp.add(1)), girth.mul(b.mul(0.16).add(1).add(gulp)), part)
  return r.add(q.sub(a.mul(h)).mul(side)).add(a.mul(h).mul(tall))
}
/** under() of src/motion.js: how much the body a part sits on has grown, across (x) and along (y). */
const underNode = ({ stem, flex, beat, breath, pulse, tempo, age, open, throb, rate, train }) => {
  const t = world.time, born = ss(flex.mul(0.82), flex.mul(0.82).add(0.18), age), knocked = knockNode(t.mul(tempo).sub(flex.mul(0.12)))
  const g = born.mul(age.mul(0.65).add(0.35)).mul(breath.mul(0.17).mul(peak(flex.mul(train).sub(t.mul(rate)), 4)).add(throb.mul(0.15).mul(knocked)).add(1)).sub(1)
  const x = t.mul(tempo).add(beat).fract(), b = pulse.mul(ss(0, 0.18, x)).mul(float(1).sub(ss(0.18, 0.85, x))), girth = born.mul(open), gulp = throb.mul(0.09).mul(knocked).add(1)
  return mix(vec2(girth.mul(gulp.sub(b.mul(0.26))).sub(1), girth.mul(gulp.add(b.mul(0.16))).sub(1)), vec2(g, g), stem)
}
const turnNode = (v, k, a) => { const c = cos(a), s = sin(a); return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(k.dot(v)).mul(float(1).sub(c))) }
/** wander() and carry() of src/motion.js: returns the moved point, and turns the normal with it. */
const carryNode = (p, along, hover, roam, roll, spin, c, r, s) => {
  const t = world.time, rolls = roll.greaterThan(0), late = t.sub(along.mul(rolls.select(0.16, 1.1))).toVar()
  const Q = r.mul(roam.mul(6).add(3)), d = roll.mul(r).mul(0.9).mul(late.add(sin(late.mul(0.8).add(s)).mul(0.6))), f = d.div(Q).add(s), a = late.mul(0.11).add(s), S = (k, j = 1) => sin(late.mul(k).add(s.mul(j)))
  const o = rolls.select(vec3(Q.mul(sin(f).sub(sin(s))), r.mul(0.16).mul(sin(d.div(r).mul(0.9)).abs()), Q.mul(cos(f).sub(cos(s)))), vec3(roam.mul(r).mul(S(0.19).mul(0.9).add(S(0.43, 2).mul(0.4))), hover.mul(r).mul(S(0.55).mul(0.2).add(S(1.3, 2).mul(0.07))), roam.mul(r).mul(S(0.16, 1.3).mul(0.9).add(S(0.37).mul(0.35)))))
  const axis = rolls.select(vec3(sin(f).negate(), 0, cos(f).negate()), vec3(cos(a), 0, sin(a))).toVar(), angle = rolls.select(d.div(r), hover.mul(0.2).mul(S(0.47))).toVar(), yaw = spin.mul(2.4).mul(t.sub(along.mul(0.35))).toVar(), both = v => turnNode(turnNode(v, vec3(0, 1, 0), yaw), axis, angle)
  normalLocal.assign(both(normalLocal))
  return c.add(both(p.sub(c))).add(o.mul(vec3(world.free, 1, world.free)))
}
const crestNode = (phase, rate) => pow(sin(phase.sub(world.time.mul(rate).mul(0.8)).mul(6.283)).mul(0.5).add(0.5), 4)
/** signal() of src/motion.js. */
const signalNode = ({ flex, along, phase, run, dots, ring, spark, rate, train, sharp, throb, tempo }) => {
  const t = world.time, sum = run.add(ring).add(spark).add(dots).max(1), a = run.div(sum), b = ring.div(sum), c = spark.div(sum), d = dots.div(sum), path = flex.add(along.mul(0.45)).mul(train).toVar()
  const flow = peak(path.sub(t.mul(rate)), sharp.mul(sharp).mul(40).add(2)).mul(sharp.mul(1.6).add(1.6)), dart = peak(path.mul(1.7).sub(t.mul(rate).mul(phase.mul(7.3).fract().mul(0.9).add(0.7))).add(phase.mul(5)), 60).mul(4)
  const wink = peak(t.mul(rate).mul(phase.mul(2).add(0.6)).add(phase.mul(17)), 14).mul(3).add(0.1)
  return float(1).sub(a).sub(b).sub(c).sub(d).add(a.mul(flow.add(0.12))).add(d.mul(dart.add(0.08))).add(b.mul(crestNode(phase, rate).mul(2.2).add(0.12))).add(c.mul(wink)).mul(float(1).sub(throb.mul(0.6)).add(throb.mul(1.6).mul(knockNode(t.mul(tempo).sub(flex.mul(0.12))))))
}
/** The packed pivot axis. */
const unfold = Fn(([w]) => { const code = w.abs().mul(32767).add(0.5).floor(), hi = code.div(256).floor(), u = hi.div(127).mul(2).sub(1), v = code.sub(hi.mul(256)).div(255).mul(2).sub(1), y = float(1).sub(u.abs()).sub(v.abs()), low = y.lessThan(0); return vec3(low.select(float(1).sub(v.abs()).mul(u.lessThan(0).select(-1, 1)), u), y, low.select(float(1).sub(u.abs()).mul(v.lessThan(0).select(-1, 1)), v)).normalize() })

/** Bend the shading normal by a height, from screen derivatives. */
const bump = Fn(([height, n]) => { const px = dFdx(positionView), py = dFdy(positionView), r1 = cross(py, n), r2 = cross(n, px), det = dot(px, r1), g = det.sign().mul(dFdx(height).mul(r1).add(dFdy(height).mul(r2))); return det.abs().mul(n).sub(g).normalize() })

export function plantMaterial(kind = 'solid', growing = false) {
  const glass = kind === 'glass', m = new THREE.MeshSSSNodeMaterial({ side: kind === 'solid' ? THREE.FrontSide : THREE.DoubleSide, transparent: glass, depthWrite: !glass })
  const ink = attribute('ink', 'vec4'), glow = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4'), bind = attribute('bind', 'vec4')
  const height = plant('height', 1), reach = plant('reach', 0.5), own = plant('water', 0), water = mix(world.medium, own, world.medium.lessThan(0).select(1, 0))
  const root = attribute('root', 'vec4'), part = root.w.greaterThan(0).select(1, 0), pivot = root.xyz.mul(plant('box', 1)), restless = plant('restless', 0), shy = plant('shy', 0), grown = world.age.mul(plant('age', 1)), rate = plant('signal', 0.3), tempo = plant('tempo', 0.3), train = plant('train', 2.2), throb = plant('throb', 0), hover = plant('hover', 0), roam = plant('roam', 0), roll = plant('roll', 0), spin = plant('spin', 0), moving = hover.add(roam).add(roll).add(spin)
  // Touch is felt where the part is rooted: shy parts shrink back and flare, bold ones lean in.
  const near = world.touch.xyz.sub(modelWorldMatrix.mul(vec4(pivot, 1)).xyz), felt = smoothstep(world.feel, world.feel.mul(0.25), near.length()).mul(world.touch.w).toVar()
  const open = world.open.mul(float(1).sub(felt.mul(shy.clamp(0, 1)).mul(0.62)))
  // Shyness above 1: the whole plant pulls down into the ground and only slowly dares to come back up.
  const foot = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz, hide = smoothstep(1, 2, shy).mul(smoothstep(world.feel.mul(1.6), world.feel.mul(0.4), world.touch.xyz.sub(foot).length())).mul(world.touch.w).toVar()
  m.positionNode = Fn(() => {
    const axis = unfold(root.w).toVar(), p = instanced(lifeNode({ p: positionGeometry, r: pivot, a: axis, part, flex: bind.x, phase0: bind.y, along: skin.w, breath: plant('breath', 0), beat: plant('beat', 0), tempo, age: grown, open, throb, rate, train })).toVar()
    const ride = attribute('ride', 'vec4'), rise = attribute('rise', 'vec4'), sits = ride.w.abs().greaterThan(0).select(1, 0).mul(part), box = plant('box', 1)
    const g = underNode({ stem: ride.w.greaterThan(0).select(1, 0), flex: ride.w.abs().mul(32767).sub(16).div(32000), beat: rise.w, breath: plant('breath', 0), pulse: plant('beat', 0), tempo, age: grown, open, throb, rate, train })
    p.addAssign(ride.xyz.mul(g.x).add(rise.xyz.mul(g.y)).mul(box).mul(sits))
    p.addAssign(swayNode(p, bind, skin.w, height, reach.mul(grown), water, restless.add(felt.mul(shy.abs()).mul(0.8))))
    p.addAssign(axis.mul(bind.z.mul(reach).mul(grown)).mul(pow(skin.w.max(1e-4), 1.2)).mul(plant('wave', 0)).mul(crestNode(bind.w, rate)).mul(0.6))
    p.addAssign(near.normalize().mul(bind.z.mul(reach)).mul(skin.w).mul(felt).mul(shy.negate()).mul(0.7))
    p.assign(mix(p, p.mul(vec3(0.3, 0.04, 0.3)), hide))
    If(moving.greaterThan(0), () => { p.assign(carryNode(p, skin.w, hover, roam, roll, spin, plantVector('centre'), plant('radius', 1), plant('own', 0))) })
    return p
  })()

  // While a plant grows, what is not born yet is cut away. Only then, because cutting costs early depth.
  if (growing) m.maskNode = varying(grown.sub(bind.x.mul(0.82))).greaterThan(0.004)

  // Fine detail, laid on in the plant's own space so it does not swim when the plant moves.
  const q = positionGeometry.div(height), nrm = normalGeometry.abs().pow(4), wsum = nrm.x.add(nrm.y).add(nrm.z), W = nrm.div(wsum), map = detailTexture(), tri = k => texture(map, q.zy.mul(k)).mul(W.x).add(texture(map, q.xz.mul(k)).mul(W.y)).add(texture(map, q.xy.mul(k)).mul(W.z))
  const d = tri(6).toVar(), soft = skin.x, gloss = skin.y, pearl = skin.z, raw = ink.xyz.mul(ink.xyz), ash = raw.dot(vec3(0.3, 0.55, 0.15)).mul(0.8), base = mix(vec3(1.1, 1, 0.84).mul(ash), raw, world.vigour), k = world.detail
  const facing = normalView.dot(positionViewDirection).saturate(), rim = float(1).sub(facing)
  const tone = d.x.sub(0.5).mul(0.55).add(d.y.sub(0.5).mul(0.22)).add(d.z.mul(0.14)).mul(k).add(1)
  // Pearl shifts hue with the angle, like the inside of a shell.
  const shell = vec3(sin(facing.mul(9)), sin(facing.mul(9).add(2.1)), sin(facing.mul(9).add(4.2))).mul(0.3).add(0.85)
  const body = base.mul(tone).mul(mix(vec3(1), shell, pearl)).toVar()
  m.colorNode = vec4(mix(body, body.mul(0.75).add(0.25), pow(rim, 3).mul(soft).mul(0.45)), 1)
  m.aoNode = ink.w; m.roughnessNode = mix(0.82, 0.16, gloss).add(d.x.sub(0.5).mul(0.25).mul(k)).clamp(0.06, 1); m.metalnessNode = pearl.mul(0.55)
  m.normalNode = bump(d.x.mul(0.5).add(d.y.mul(0.35)).sub(d.z.mul(0.3)).mul(height).mul(0.0035).mul(k).mul(float(1).sub(pearl)), normalView)
  m.thicknessColorNode = body.mul(soft).mul(1.25); m.thicknessDistortionNode = float(0.35); m.thicknessAmbientNode = soft.mul(0.07); m.thicknessAttenuationNode = float(1); m.thicknessPowerNode = float(2.4); m.thicknessScaleNode = float(1.3)
  const is = v => world.view.equal(v)
  m.colorNode = vec4(is(1).select(vec3(0.42), is(2).or(is(3)).select(vec3(0), m.colorNode.xyz)), 1)
  // Light is a signal that travels: see signal(). Veins carry it under any skin.
  const beat = signalNode({ flex: bind.x, along: skin.w, phase: bind.w, run: plant('run', 0), dots: plant('dots', 0), ring: plant('ring', 0), spark: plant('spark', 0), rate, train, sharp: plant('sharp', 0.4), throb, tempo }), along = bind.x.add(skin.w.mul(0.45))
  const vein = pow(d.z, 5).mul(plant('veins', 0)).mul(float(1).sub(part.mul(0.75))).mul(smoothstep(0.35, 1, sin(along.mul(train).sub(world.time.mul(rate)).mul(6.283)).mul(0.5).add(0.5)).mul(1.5).add(0.25))
  // Footsteps light what grows low, for a while.
  const trail = stepGlow(positionWorld).mul(smoothstep(world.stepSize.mul(4), 0, positionWorld.y))
  const lit = plantVector('vein').mul(trail).mul(1.1).add(glow.xyz.mul(glow.xyz).mul(glow.w).mul(mix(1, beat, world.pulse))).add(plantVector('vein').mul(vein)).mul(world.glow).mul(world.light).mul(felt.mul(2.5).add(1)).toVar()
  m.emissiveNode = is(1).or(is(3)).select(vec3(0), lit)
  m.thicknessColorNode = is(0).select(m.thicknessColorNode, vec3(0))
  // Glass is clearest face on and closes up at its edges and where it glows.
  if (glass) m.opacityNode = mix(0.75, 0.1, soft).add(pow(rim, 2.2).mul(0.7)).add(glow.w.mul(0.5)).saturate()
  return m
}
const sets = []
export const plantMaterials = (growing = false) => sets[+growing] ??= ['solid', 'thin', 'glass'].map(k => plantMaterial(k, growing))
