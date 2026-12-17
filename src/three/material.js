// Plant materials. Three for the whole world (solid, thin, glass); what differs between plants lives in attributes and in mesh.userData.plant.
import * as THREE from 'three/webgpu'
import { attribute, cos, cross, dFdx, dFdy, dot, float, Fn, mix, modelWorldMatrix, normalGeometry, normalView, positionGeometry, positionLocal, positionView, positionViewDirection, pow, sin, smoothstep, texture, time, uniform, varying, vec3, vec4 } from 'three/tsl'
import { detailTexture } from './detail.js'
import { season } from '../motion.js'

/** Shared knobs. Set .value on any of them at any time. */
export const world = {
  /** 0 air, 1 water; -1 lets each plant use its own element. */ medium: uniform(-1), strength: uniform(1), direction: uniform(0.4), speed: uniform(1),
  /** Brightness of bioluminescence. */ glow: uniform(1), /** How much the light travels, 0 steady. */ pulse: uniform(1), /** Fine surface detail. */ detail: uniform(1), time,
  /** Something near: a hand, a player. xyz in world space, w its strength 0..1. */ touch: uniform(new THREE.Vector4(0, -999, 0, 0)), /** How far a touch is felt, metres. */ feel: uniform(1),
  /** Age of everything, 0 sprout to 1 grown; multiplies each plant's own. */ age: uniform(1),
  /** The season, set by setSeason(0..4). */ open: uniform(1), vigour: uniform(1), light: uniform(1),
}
/** 0 Flush, 1 Bloom, 2 Spore, 3 Dormant, 4 Flush again. Fractions fall between. */
export function setSeason(s) { const y = season(s); world.open.value = y.open; world.vigour.value = y.life; world.light.value = y.light }
const plant = (key, fallback) => uniform(fallback).onObjectUpdate(({ object }) => object.userData.plant?.[key] ?? fallback)

const plantColor = key => uniform(new THREE.Vector3()).onObjectUpdate(({ object }, self) => self.value.fromArray(object.userData.plant?.[key] ?? [0, 0, 0]))

/** Instancing has already moved positionLocal, so run the pose in the plant's own space and lay the instance's turn and size over it. */
const instanced = posed => positionLocal.add(posed.sub(positionGeometry))

/** The motion law of src/motion.js in TSL. Keep the two the same. */
const swayNode = Fn(([p, bind, along, height, reach, water, restless]) => {
  const dx = cos(world.direction), dz = sin(world.direction), w = water, air = float(1).sub(w), T = world.time.mul(world.speed), travel = p.x.mul(dx).add(p.z.mul(dz)).mul(0.35)
  const surge = (t, ph) => w.mul(sin(t.mul(1.15).sub(travel).add(ph)).mul(0.75).add(sin(t.mul(0.47).sub(travel.mul(0.6)).add(ph.mul(2))).mul(0.35))).add(air.mul(sin(t.mul(1.5).sub(travel.mul(2)).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).sub(travel.mul(3)).add(ph.mul(3))).mul(0.16))))
  const stem = bind.x.mul(bind.x).mul(height).mul(w.mul(0.055).add(air.mul(0.022))).mul(world.strength), s0 = surge(T, bind.y.mul(2)).mul(stem), side0 = sin(T.mul(0.9).add(bind.y.mul(6.283))).mul(stem).mul(0.35)
  const a = bind.z.mul(reach).mul(pow(along.max(1e-4), 1.35)).mul(world.strength).mul(w.add(air.mul(0.5))), ph = bind.w.mul(6.283), rate = w.mul(1.5).add(air.mul(2.6))
  const s1 = surge(T.sub(along.mul(w.mul(0.9).add(0.25))), bind.w.mul(1.2)).mul(0.6), whip = sin(T.mul(rate).sub(along.mul(4.6)).add(ph)).mul(0.34), lift = cos(T.mul(rate).mul(0.73).sub(along.mul(3.8)).add(ph.mul(1.7))).mul(0.26)
  const c = bind.z.mul(reach).mul(pow(along.max(1e-4), 1.2)).mul(restless).mul(0.55), R = world.time, su = R.mul(0.83).add(ph.mul(3)), sv = along.mul(3.1)
  const search = vec3(sin(su.sub(sv)).mul(cos(R.mul(0.31).add(ph))), sin(su.mul(0.77).sub(sv.mul(1.3)).add(ph.mul(2))).mul(0.7), cos(su.mul(1.13).sub(sv)).mul(cos(R.mul(0.27).add(ph.mul(1.6))))).mul(c)
  return search.add(vec3(dx.mul(s0).sub(dz.mul(side0)).add(a.mul(dx.mul(s1).sub(dz.mul(whip)))), a.mul(lift), dz.mul(s0).add(dx.mul(side0)).add(a.mul(dz.mul(s1).add(dx.mul(whip))))))
})

const ss = (a, b, x) => { const t = x.sub(a).div(float(b).sub(a)).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }
/** life() of src/motion.js. who: breath, beat, tempo, restless. */
const lifeNode = Fn(([p, r, a, part, flex, phase0, along, breath, beat, tempo, age, open]) => {
  const t = world.time, q = p.sub(r), h = q.dot(a), born = ss(flex.mul(0.82), flex.mul(0.82).add(0.18), age), girth = born.mul(mix(age.mul(0.65).add(0.35), open, part))
  const gulp = float(1).sub(part).mul(breath).mul(0.16).mul(pow(sin(t.mul(tempo).mul(6.283 * 0.6).sub(flex.mul(9)).add(phase0.mul(6.283))).max(1e-4), 3))
  const x = t.mul(tempo).add(phase0).sub(along.mul(0.22)).sub(flex.mul(0.15)).fract(), b = part.mul(beat).mul(ss(0, 0.18, x)).mul(float(1).sub(ss(0.18, 0.85, x)))
  const side = girth.mul(gulp.add(1).sub(b.mul(0.26))), tall = mix(girth.mul(gulp.add(1)), girth.mul(b.mul(0.16).add(1)), part)
  return r.add(q.sub(a.mul(h)).mul(side)).add(a.mul(h).mul(tall))
})
const crestNode = (phase, rate) => pow(sin(phase.sub(world.time.mul(rate).mul(0.8)).mul(6.283)).mul(0.5).add(0.5), 4)
/** signal() of src/motion.js. */
const signalNode = Fn(([flex, along, phase, run, ring, spark, rate]) => {
  const t = world.time, sum = run.add(ring).add(spark).max(1), a = run.div(sum), b = ring.div(sum), c = spark.div(sum), bump = (x, k) => pow(sin(x.mul(6.283)).mul(0.5).add(0.5).max(1e-4), k)
  return float(1).sub(a).sub(b).sub(c).add(a.mul(bump(flex.add(along.mul(0.45)).mul(2.2).sub(t.mul(rate)), 9).mul(2.6).add(0.12))).add(b.mul(crestNode(phase, rate).mul(2.2).add(0.12))).add(c.mul(bump(t.mul(rate).mul(phase.mul(2).add(0.6)).add(phase.mul(17)), 14).mul(3).add(0.1)))
})
/** The packed pivot axis. */
const unfold = Fn(([w]) => { const code = w.abs().mul(32767).add(0.5).floor(), hi = code.div(256).floor(), u = hi.div(127).mul(2).sub(1), v = code.sub(hi.mul(256)).div(255).mul(2).sub(1), y = float(1).sub(u.abs()).sub(v.abs()), low = y.lessThan(0); return vec3(low.select(float(1).sub(v.abs()).mul(u.lessThan(0).select(-1, 1)), u), y, low.select(float(1).sub(u.abs()).mul(v.lessThan(0).select(-1, 1)), v)).normalize() })

/** Bend the shading normal by a height, from screen derivatives. */
const bump = Fn(([height, n]) => { const px = dFdx(positionView), py = dFdy(positionView), r1 = cross(py, n), r2 = cross(n, px), det = dot(px, r1), g = det.sign().mul(dFdx(height).mul(r1).add(dFdy(height).mul(r2))); return det.abs().mul(n).sub(g).normalize() })

export function plantMaterial(kind = 'solid', growing = false) {
  const glass = kind === 'glass', m = new THREE.MeshSSSNodeMaterial({ side: kind === 'solid' ? THREE.FrontSide : THREE.DoubleSide, transparent: glass, depthWrite: !glass })
  const ink = attribute('ink', 'vec4'), glow = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4'), bind = attribute('bind', 'vec4')
  const height = plant('height', 1), reach = plant('reach', 0.5), own = plant('water', 0), water = mix(world.medium, own, world.medium.lessThan(0).select(1, 0))
  const root = attribute('root', 'vec4'), part = root.w.greaterThan(0).select(1, 0), pivot = root.xyz.mul(plant('box', 1)), restless = plant('restless', 0), shy = plant('shy', 0), grown = world.age.mul(plant('age', 1)), rate = plant('signal', 0.3)
  // Touch is felt where the part is rooted: shy parts shrink back and flare, bold ones lean in.
  const near = world.touch.xyz.sub(modelWorldMatrix.mul(vec4(pivot, 1)).xyz), felt = smoothstep(world.feel, world.feel.mul(0.25), near.length()).mul(world.touch.w).toVar()
  const open = world.open.mul(float(1).sub(felt.mul(shy.max(0)).mul(0.62)))
  m.positionNode = Fn(() => {
    const axis = unfold(root.w).toVar(), p = instanced(lifeNode(positionGeometry, pivot, axis, part, bind.x, bind.y, skin.w, plant('breath', 0), plant('beat', 0), plant('tempo', 0.3), grown, open)).toVar()
    p.addAssign(swayNode(p, bind, skin.w, height, reach.mul(grown), water, restless.add(felt.mul(shy.abs()).mul(0.8))))
    p.addAssign(axis.mul(bind.z.mul(reach).mul(grown)).mul(pow(skin.w.max(1e-4), 1.2)).mul(plant('wave', 0)).mul(crestNode(bind.w, rate)).mul(0.6))
    p.addAssign(near.normalize().mul(bind.z.mul(reach)).mul(skin.w).mul(felt).mul(shy.negate()).mul(0.7))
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
  // Light is a signal that travels: see signal(). Veins carry it under any skin.
  const beat = varying(signalNode(bind.x, skin.w, bind.w, plant('run', 0), plant('ring', 0), plant('spark', 0), rate)), along = bind.x.add(skin.w.mul(0.45))
  const vein = pow(d.z, 5).mul(plant('veins', 0)).mul(float(1).sub(part.mul(0.75))).mul(smoothstep(0.35, 1, sin(along.mul(2.2).sub(world.time.mul(rate)).mul(6.283)).mul(0.5).add(0.5)).mul(1.5).add(0.25))
  const lit = glow.xyz.mul(glow.xyz).mul(glow.w).mul(mix(1, beat, world.pulse)).add(plantColor('vein').mul(vein)).mul(world.glow).mul(world.light).mul(felt.mul(2.5).add(1)).toVar()
  m.emissiveNode = lit
  // Glass is clearest face on and closes up at its edges and where it glows.
  if (glass) m.opacityNode = mix(0.75, 0.1, soft).add(pow(rim, 2.2).mul(0.7)).add(glow.w.mul(0.5)).saturate()
  return m
}
const sets = []
export const plantMaterials = (growing = false) => sets[+growing] ??= ['solid', 'thin', 'glass'].map(k => plantMaterial(k, growing))
