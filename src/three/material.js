// Plant materials. Three for the whole world (solid, thin, glass); what differs between plants lives in attributes and in mesh.userData.plant.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cos, cross, dFdx, dFdy, dot, float, Fn, mix, normalGeometry, normalView, normalWorld, positionGeometry, positionLocal, positionView, positionViewDirection, positionWorld, pow, sin, smoothstep, texture, time, uniform, vec3, vec4 } from 'three/tsl'
import { detailTexture } from './detail.js'

/** Shared knobs. Set .value on any of them at any time. */
export const world = {
  /** 0 air, 1 water; -1 lets each plant use its own element. */ medium: uniform(-1), strength: uniform(1), direction: uniform(0.4), speed: uniform(1),
  /** Brightness of bioluminescence. */ glow: uniform(1), /** How much the light breathes, 0 steady. */ pulse: uniform(0.5), /** Fine surface detail. */ detail: uniform(1), time,
}
const plant = (key, fallback) => uniform(fallback).onObjectUpdate(({ object }) => object.userData.plant?.[key] ?? fallback)

/** The motion law of src/motion.js in TSL. Keep the two the same. */
const swayNode = Fn(([p, bind, along, height, reach, water]) => {
  const dx = cos(world.direction), dz = sin(world.direction), w = water, air = float(1).sub(w), T = world.time.mul(world.speed), travel = p.x.mul(dx).add(p.z.mul(dz)).mul(0.35)
  const surge = (t, ph) => w.mul(sin(t.mul(1.15).sub(travel).add(ph)).mul(0.75).add(sin(t.mul(0.47).sub(travel.mul(0.6)).add(ph.mul(2))).mul(0.35))).add(air.mul(sin(t.mul(1.5).sub(travel.mul(2)).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).sub(travel.mul(3)).add(ph.mul(3))).mul(0.16))))
  const stem = bind.x.mul(bind.x).mul(height).mul(w.mul(0.055).add(air.mul(0.022))).mul(world.strength), s0 = surge(T, bind.y.mul(2)).mul(stem), side0 = sin(T.mul(0.9).add(bind.y.mul(6.283))).mul(stem).mul(0.35)
  const a = bind.z.mul(reach).mul(pow(along.max(1e-4), 1.35)).mul(world.strength).mul(w.add(air.mul(0.5))), ph = bind.w.mul(6.283), rate = w.mul(1.5).add(air.mul(2.6))
  const s1 = surge(T.sub(along.mul(w.mul(0.9).add(0.25))), bind.w.mul(1.2)).mul(0.6), whip = sin(T.mul(rate).sub(along.mul(4.6)).add(ph)).mul(0.34), lift = cos(T.mul(rate).mul(0.73).sub(along.mul(3.8)).add(ph.mul(1.7))).mul(0.26)
  return vec3(dx.mul(s0).sub(dz.mul(side0)).add(a.mul(dx.mul(s1).sub(dz.mul(whip)))), a.mul(lift), dz.mul(s0).add(dx.mul(side0)).add(a.mul(dz.mul(s1).add(dx.mul(whip)))))
})

/** Bend the shading normal by a height, from screen derivatives. */
const bump = Fn(([height, n]) => { const px = dFdx(positionView), py = dFdy(positionView), r1 = cross(py, n), r2 = cross(n, px), det = dot(px, r1), g = det.sign().mul(dFdx(height).mul(r1).add(dFdy(height).mul(r2))); return det.abs().mul(n).sub(g).normalize() })

export function plantMaterial(kind = 'solid') {
  const glass = kind === 'glass', m = new THREE.MeshSSSNodeMaterial({ side: kind === 'solid' ? THREE.FrontSide : THREE.DoubleSide, transparent: glass, depthWrite: !glass })
  const ink = attribute('ink', 'vec4'), glow = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4'), bind = attribute('bind', 'vec4')
  const height = plant('height', 1), reach = plant('reach', 0.5), own = plant('water', 0), water = mix(world.medium, own, world.medium.lessThan(0).select(1, 0))
  m.positionNode = positionLocal.add(swayNode(positionLocal, bind, skin.w, height, reach, water))

  // Fine detail, laid on in the plant's own space so it does not swim when the plant moves.
  const q = positionGeometry.div(height), nrm = normalGeometry.abs().pow(4), wsum = nrm.x.add(nrm.y).add(nrm.z), W = nrm.div(wsum), map = detailTexture(), tri = k => texture(map, q.zy.mul(k)).mul(W.x).add(texture(map, q.xz.mul(k)).mul(W.y)).add(texture(map, q.xy.mul(k)).mul(W.z))
  const d = tri(6).toVar(), soft = skin.x, gloss = skin.y, pearl = skin.z, base = ink.xyz.mul(ink.xyz), k = world.detail
  const facing = normalView.dot(positionViewDirection).saturate(), rim = float(1).sub(facing)
  const tone = d.x.sub(0.5).mul(0.55).add(d.y.sub(0.5).mul(0.22)).add(d.z.mul(0.14)).mul(k).add(1)
  // Pearl shifts hue with the angle, like the inside of a shell.
  const shell = vec3(sin(facing.mul(9)), sin(facing.mul(9).add(2.1)), sin(facing.mul(9).add(4.2))).mul(0.3).add(0.85)
  const body = base.mul(tone).mul(mix(vec3(1), shell, pearl)).toVar()
  m.colorNode = vec4(mix(body, body.mul(0.75).add(0.25), pow(rim, 3).mul(soft).mul(0.45)), 1)
  m.aoNode = ink.w; m.roughnessNode = mix(0.82, 0.16, gloss).add(d.x.sub(0.5).mul(0.25).mul(k)).clamp(0.06, 1); m.metalnessNode = pearl.mul(0.55)
  m.normalNode = bump(d.x.mul(0.5).add(d.y.mul(0.35)).sub(d.z.mul(0.3)).mul(height).mul(0.0035).mul(k).mul(float(1).sub(pearl)), normalView)
  m.thicknessColorNode = body.mul(soft).mul(1.25); m.thicknessDistortionNode = float(0.35); m.thicknessAmbientNode = soft.mul(0.07); m.thicknessAttenuationNode = float(1); m.thicknessPowerNode = float(2.4); m.thicknessScaleNode = float(1.3)
  // Light that breathes outwards from the root.
  const beat = sin(world.time.mul(1.1).sub(positionGeometry.y.div(height).mul(5)).add(bind.y.mul(6.283)).add(skin.w.mul(-2))).mul(0.5).add(0.5), lit = glow.xyz.mul(glow.xyz).mul(glow.w).mul(world.glow).mul(mix(1, beat.mul(1.3).add(0.35), world.pulse)).toVar()
  m.emissiveNode = lit
  // Glass is clearest face on and closes up at its edges and where it glows.
  if (glass) m.opacityNode = mix(0.75, 0.1, soft).add(pow(rim, 2.2).mul(0.7)).add(glow.w.mul(0.5)).saturate()
  return m
}
let pair
export const plantMaterials = () => pair ??= ['solid', 'thin', 'glass'].map(plantMaterial)
