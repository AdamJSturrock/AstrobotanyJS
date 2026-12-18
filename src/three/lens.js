// Gravitational lens and accretion disc materials in TSL for WebGPURenderer.
// Schwarzschild null-geodesic integration, thin-lens deflection profile, Keplerian
// turbulent spiral disc and relativistic Doppler beaming adapted from Asteria (MIT).
import * as THREE from 'three/webgpu'
import {
  Break, Fn, If, Loop, abs, atan, attribute, cameraPosition, cameraProjectionMatrix,
  cameraViewMatrix, cameraWorldMatrix, clamp, cos, cross, dot, exp, float, floor,
  fract, length, log, max, min, mix, modelScale, modelWorldMatrix, modelWorldMatrixInverse,
  positionGeometry, positionView, positionWorld, pow, sin, smoothstep, sqrt, uniform,
  varyingProperty, vec2, vec3, vec4, viewportSharedTexture, viewportUV,
} from 'three/tsl'
import { world } from './material.js'

const PI = 3.14159265
const TAU = 6.2831853
const B_CRIT = 2.5980762 // 3 * sqrt(3) / 2, critical impact parameter in Schwarzschild radii

// Zero-safe guards so no fragment can produce NaN on the GPU.
const safeSqrt = x => sqrt(x.max(1e-6))
const safePow = (x, e) => pow(x.max(1e-5), e)
const safeLog = x => log(x.max(1e-5))
const safeDiv = (a, b) => a.div(b.max(1e-5))
const safeAtan = (y, x) => atan(y, x.abs().max(1e-5).mul(x.lessThan(0).select(float(-1), float(1))))
const safeNorm = (v, fb) => { const l = length(v); return l.greaterThan(1e-5).select(v.div(l.max(1e-5)), fb) }

// Read plant-level parameters from this mesh or its parent plant mesh.
const info = o => o.userData.plant ?? o.parent?.userData.plant
const plant = (key, fallback) => uniform(fallback).onObjectUpdate(({ object }) => info(object)?.[key] ?? fallback)
const plantVec = key => uniform(new THREE.Vector3()).onObjectUpdate(({ object }, self) => self.value.fromArray(info(object)?.[key] ?? [0, 0, 0]))

// Motion law matching src/motion.js and src/three/material.js so holes ride their stalks.
const ss = (a, b, x) => { const t = x.sub(a).div(float(b).sub(a).max(1e-5)).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }
const peak = (x, k) => safePow(sin(x.mul(TAU)).mul(0.5).add(0.5), k)
const knockNode = x => { const f = fract(x), k = (a, w) => ss(a, a + w * 0.3, f).mul(float(1).sub(ss(a + w * 0.3, a + w, f))); return max(k(0, 0.28), k(0.24, 0.42).mul(0.7)) }
const crestNode = (phase, rate) => safePow(sin(phase.sub(world.time.mul(rate).mul(0.8)).mul(TAU)).mul(0.5).add(0.5), float(4))
const turnNode = (v, k, a) => { const c = cos(a), s = sin(a); return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(dot(k, v)).mul(float(1).sub(c))) }

const swayNode = Fn(([p, bind, along, height, reach, water, restless]) => {
  const dx = cos(world.direction), dz = sin(world.direction), w = water, air = float(1).sub(w), T = world.time
  const travel = p.x.mul(dx).add(p.z.mul(dz)).mul(0.35)
  const surge = (t, ph) => w.mul(sin(t.mul(1.15).sub(travel).add(ph)).mul(0.75).add(sin(t.mul(0.47).sub(travel.mul(0.6)).add(ph.mul(2))).mul(0.35)))
    .add(air.mul(sin(t.mul(1.5).sub(travel.mul(2)).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).sub(travel.mul(3)).add(ph.mul(3))).mul(0.16))))
  const stem = bind.x.mul(bind.x).mul(height).mul(w.mul(0.055).add(air.mul(0.022))).mul(world.strength)
  const s0 = surge(T, bind.y.mul(2)).mul(stem), side0 = sin(T.mul(0.9).add(bind.y.mul(TAU))).mul(stem).mul(0.35)
  const a = bind.z.mul(reach).mul(safePow(along, float(1.35))).mul(world.strength).mul(w.add(air.mul(0.5)))
  const ph = bind.w.mul(TAU), rate = w.mul(1.5).add(air.mul(2.6))
  const s1 = surge(T.sub(along.mul(w.mul(0.9).add(0.25))), bind.w.mul(1.2)).mul(0.6)
  const whip = sin(T.mul(rate).sub(along.mul(4.6)).add(ph)).mul(0.34)
  const lift = cos(T.mul(rate).mul(0.73).sub(along.mul(3.8)).add(ph.mul(1.7))).mul(0.26)
  const c = bind.z.mul(reach).mul(safePow(along, float(1.2))).mul(restless).mul(0.55)
  const R = world.time, su = R.mul(0.83).add(ph.mul(3)), sv = along.mul(3.1)
  const search = vec3(sin(su.sub(sv)).mul(cos(R.mul(0.31).add(ph))), sin(su.mul(0.77).sub(sv.mul(1.3)).add(ph.mul(2))).mul(0.7), cos(su.mul(1.13).sub(sv)).mul(cos(R.mul(0.27).add(ph.mul(1.6))))).mul(c)
  return search.add(vec3(dx.mul(s0).sub(dz.mul(side0)).add(a.mul(dx.mul(s1).sub(dz.mul(whip)))), a.mul(lift), dz.mul(s0).add(dx.mul(side0)).add(a.mul(dz.mul(s1).add(dx.mul(whip))))))
})

// Move a hole's rest center and disc axis with the host plant's life, sway and wander.
function poseHole() {
  const aHole = attribute('aHole', 'vec4'), aAxis = attribute('aAxis', 'vec4'), aLook = attribute('aLook', 'vec4')
  const aBind = attribute('aBind', 'vec4'), aPivot = attribute('aPivot', 'vec4'), aPivAxis = attribute('aPivAxis', 'vec4')
  const aRide = attribute('aRide', 'vec4'), aRise = attribute('aRise', 'vec4')
  const aRow0 = attribute('aRow0', 'vec4'), aRow1 = attribute('aRow1', 'vec4'), aRow2 = attribute('aRow2', 'vec4')

  const height = plant('height', 1), reach = plant('reach', 0.5), own = plant('water', 0)
  const water = mix(world.medium, own, world.medium.lessThan(0).select(float(1), float(0)))
  const grown = world.age.mul(plant('age', 1)), breath = plant('breath', 0), beat = plant('beat', 0)
  const tempo = plant('tempo', 0.3), restless = plant('restless', 0), throb = plant('throb', 0)
  const rate = plant('signal', 0.3), train = plant('train', 2.2), wave = plant('wave', 0)
  const hover = plant('hover', 0), roam = plant('roam', 0), roll = plant('roll', 0), spin = plant('spin', 0)
  const moving = hover.add(roam).add(roll).add(spin)
  const centre = plantVec('centre'), radius = plant('radius', 1), ownSeed = plant('own', 0)

  const part = aPivot.w.greaterThanEqual(0).select(float(1), float(0))
  const along = aPivot.w.abs().sub(1).clamp(0, 1)
  const piv = aPivot.xyz, axis = safeNorm(aPivAxis.xyz, vec3(0, 1, 0))
  const t = world.time, q = aHole.xyz.sub(piv), h = dot(q, axis)
  const born = ss(aBind.x.mul(0.82), aBind.x.mul(0.82).add(0.18), grown)
  const girth = born.mul(mix(grown.mul(0.65).add(0.35), world.open, part))
  const gulp = float(1).sub(part).mul(breath).mul(0.17).mul(peak(aBind.x.mul(train).sub(t.mul(rate)), float(4)))
    .add(throb.mul(mix(float(0.15), float(0.09), part)).mul(knockNode(t.mul(tempo).sub(aBind.x.mul(0.12)))))
  const bx = fract(t.mul(tempo).add(aBind.y).sub(along.mul(0.22)).sub(aBind.x.mul(0.15)))
  const bp = part.mul(beat).mul(ss(0, 0.18, bx)).mul(float(1).sub(ss(0.18, 0.85, bx)))
  const side = girth.mul(gulp.add(1).sub(bp.mul(0.26)))
  const tall = mix(girth.mul(gulp.add(1)), girth.mul(bp.mul(0.16).add(1).add(gulp)), part)
  const p = piv.add(q.sub(axis.mul(h)).mul(side)).add(axis.mul(h).mul(tall)).toVar()

  // Follow the body the cradle sits on (stem breath/throb or parent part beat).
  const sits = aRide.w.abs().greaterThan(0).select(float(1), float(0)).mul(part)
  const rStem = aRide.w.greaterThan(0).select(float(1), float(0))
  const rFlex = aRide.w.abs().sub(0.01).clamp(0, 1)
  const rBorn = ss(rFlex.mul(0.82), rFlex.mul(0.82).add(0.18), grown)
  const rKnock = knockNode(t.mul(tempo).sub(rFlex.mul(0.12)))
  const rG = rBorn.mul(grown.mul(0.65).add(0.35)).mul(breath.mul(0.17).mul(peak(rFlex.mul(train).sub(t.mul(rate)), float(4))).add(throb.mul(0.15).mul(rKnock)).add(1)).sub(1)
  const rx = fract(t.mul(tempo).add(aRise.w)), rb = beat.mul(ss(0, 0.18, rx)).mul(float(1).sub(ss(0.18, 0.85, rx)))
  const rGirth = rBorn.mul(world.open), rGulp = throb.mul(0.09).mul(rKnock).add(1)
  const gSide = mix(rGirth.mul(rGulp.sub(rb.mul(0.26))).sub(1), rG, rStem)
  const gTall = mix(rGirth.mul(rGulp.add(rb.mul(0.16))).sub(1), rG, rStem)
  p.addAssign(aRide.xyz.mul(gSide).add(aRise.xyz.mul(gTall)).mul(sits))

  p.addAssign(swayNode(p, aBind, along, height, reach.mul(grown), water, restless))
  p.addAssign(axis.mul(aBind.z.mul(reach).mul(grown)).mul(safePow(along, float(1.2))).mul(wave).mul(crestNode(aBind.w, rate)).mul(0.6))

  const discAxis = safeNorm(aAxis.xyz, vec3(0, 1, 0)).toVar()
  If(moving.greaterThan(0), () => {
    const rolls = roll.greaterThan(0), late = t.sub(along.mul(rolls.select(float(0.16), float(1.1))))
    const rSafe = radius.max(0.05), Q = rSafe.mul(roam.mul(6).add(3))
    const d = roll.mul(rSafe).mul(0.9).mul(late.add(sin(late.mul(0.8).add(ownSeed)).mul(0.6)))
    const f = safeDiv(d, Q).add(ownSeed), ang = late.mul(0.11).add(ownSeed)
    const S = (k, j = 1) => sin(late.mul(k).add(ownSeed.mul(j)))
    const o = rolls.select(
      vec3(Q.mul(sin(f).sub(sin(ownSeed))), rSafe.mul(0.16).mul(abs(sin(safeDiv(d, rSafe).mul(0.9)))), Q.mul(cos(f).sub(cos(ownSeed)))),
      vec3(roam.mul(rSafe).mul(S(0.19).mul(0.9).add(S(0.43, 2).mul(0.4))), hover.mul(rSafe).mul(S(0.55).mul(0.2).add(S(1.3, 2).mul(0.07))), roam.mul(rSafe).mul(S(0.16, 1.3).mul(0.9).add(S(0.37).mul(0.35)))),
    )
    const wAxis = rolls.select(vec3(sin(f).negate(), 0, cos(f).negate()), vec3(cos(ang), 0, sin(ang)))
    const wAngle = rolls.select(safeDiv(d, rSafe), hover.mul(0.2).mul(S(0.47)))
    const yaw = spin.mul(2.4).mul(t.sub(along.mul(0.35)))
    const both = v => turnNode(turnNode(v, vec3(0, 1, 0), yaw), wAxis, wAngle)
    p.assign(centre.add(both(p.sub(centre))).add(o.mul(vec3(world.free, 1, world.free))))
    discAxis.assign(safeNorm(both(discAxis), vec3(0, 1, 0)))
  })

  // Apply per-instance field placement (identity for a single plant, matrices[j] for createField).
  const toFieldPos = v => vec3(dot(aRow0, vec4(v, 1)), dot(aRow1, vec4(v, 1)), dot(aRow2, vec4(v, 1)))
  const toFieldDir = v => vec3(dot(aRow0.xyz, v), dot(aRow1.xyz, v), dot(aRow2.xyz, v))
  const instScale = length(vec3(aRow0.x, aRow1.x, aRow2.x)).max(1e-4)

  const centerLocal = toFieldPos(p)
  const axisLocal = safeNorm(toFieldDir(discAxis), vec3(0, 1, 0))
  const rLocal = aHole.w.mul(born).mul(instScale)
  const centerWorld = modelWorldMatrix.mul(vec4(centerLocal, 1)).xyz
  const axisWorld = safeNorm(modelWorldMatrix.mul(vec4(axisLocal, 0)).xyz, vec3(0, 1, 0))
  const rWorld = rLocal.mul(modelScale.x.max(1e-4))

  return { centerLocal, centerWorld, axisLocal, axisWorld, rLocal, rWorld, born, aHole, aAxis, aLook, toFieldPos, toFieldDir, instScale }
}

// Smooth 2D value noise in pure TSL without polar seams or trig hash drift.
const hash2 = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(0.1031))
  const d = dot(q, q.yzx.add(33.33))
  const r = q.add(d)
  return fract(r.x.add(r.y).mul(r.z))
})

const vNoise = Fn(([p]) => {
  const i = floor(p), f = fract(p)
  const u = f.mul(f).mul(float(3).sub(f.mul(2)))
  const a = hash2(i), b = hash2(i.add(vec2(1, 0)))
  const c = hash2(i.add(vec2(0, 1))), d = hash2(i.add(vec2(1, 1)))
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
})

// Unpack 24-bit RGB colour tint stored in a single float (0..16777215). Evaluated in vertex stage.
const unpackTint = Fn(([packed]) => {
  const p = packed.add(0.5).max(0)
  const b = floor(p.div(65536)).clamp(0, 255)
  const rem = p.sub(b.mul(65536))
  const g = floor(rem.div(256)).clamp(0, 255)
  const r = rem.sub(g.mul(256)).clamp(0, 255)
  return vec3(r, g, b).div(255)
})

// Temperature ramp from dull cherry red through molten amber to incandescent white-blue,
// gently modulated by an optional per-hole colour tint so multi-coloured fruit remain physical.
const discSpectrum = Fn(([localHeat, baseTemp, beta, tint]) => {
  const T = clamp(mix(float(0.06), float(0.68), baseTemp).add(localHeat.mul(mix(float(0.42), float(0.88), baseTemp))).add(beta.mul(0.45)), float(0), float(1.35))
  const c0 = vec3(0.42, 0.014, 0.008)
  const c1 = vec3(1.0, 0.14, 0.018)
  const c2 = vec3(1.0, 0.56, 0.15)
  const c3 = vec3(1.0, 0.94, 0.84)
  const c4 = vec3(0.52, 0.84, 1.0)
  const m1 = mix(c0, c1, smoothstep(0.0, 0.28, T))
  const m2 = mix(m1, c2, smoothstep(0.24, 0.58, T))
  const m3 = mix(m2, c3, smoothstep(0.54, 0.92, T))
  const bb = mix(m3, c4, smoothstep(0.86, 1.28, T))
  // Coloured holes keep white-hot cores and cool into their own saturated hue.
  const lum = dot(bb, vec3(0.28, 0.58, 0.14)).max(0.05)
  const dyed = mix(tint.mul(lum.mul(1.45)), bb.mul(0.65).add(tint.mul(0.45)), smoothstep(0.7, 1.25, T))
  const sat = max(tint.x, max(tint.y, tint.z)).sub(min(tint.x, min(tint.y, tint.z)))
  return mix(bb, dyed, smoothstep(0.04, 0.28, sat))
})

// Shared turbulent Keplerian accretion plasma (adapted from Asteria's nucleusDisc).
// rNorm is distance in units of shadow radius; sideBeta > 0 means gas moves toward the viewer.
const accretionPlasma = Fn(([rNorm, az, sideBeta, baseTemp, spin, discOut, tint, seed, rIn]) => {
  const rSafe = rNorm.max(0.68)
  const radial = safeLog(rSafe)
  const spinSign = spin.lessThan(0).select(float(-1), float(1))
  const omega = safePow(rSafe, float(-1.35))
  const theta = az.sub(world.time.mul(spin).mul(1.55).mul(omega)).add(radial.mul(4.1).mul(spinSign)).add(seed)
  const flow = vec2(cos(theta), sin(theta))
  const n1 = vNoise(flow.mul(2.6).add(vec2(radial.mul(5.8), seed)))
  const n2 = vNoise(flow.mul(5.8).add(vec2(radial.mul(15.0), seed.mul(1.73))))
  const n3 = vNoise(flow.mul(13.0).add(vec2(radial.mul(34.0), seed.mul(2.41))))
  const turb = n1.mul(0.5).add(n2.mul(0.33)).add(n3.mul(0.17))
  const ripple = radial.add(turb.sub(0.5).mul(0.13))
  const bands = sin(ripple.mul(22.0)).mul(0.5).add(0.5).mul(0.55)
    .add(sin(ripple.mul(54.0).add(n2.mul(2.6))).mul(0.5).add(0.5).mul(0.35))
    .add(0.28)
  const inner = smoothstep(rIn, rIn.add(0.22), rNorm)
  const outer = float(1).sub(smoothstep(discOut.mul(0.5), discOut, rNorm))
  const edge = inner.mul(outer)
  const localHeat = safeDiv(float(1), safePow(rSafe, float(0.85))).min(1.25)
  const vOrb = safeSqrt(safeDiv(float(0.46), rSafe.mul(B_CRIT).sub(1.0).max(0.45)))
  const beta = clamp(sideBeta.mul(vOrb), float(-0.62), float(0.62))
  const beam = safePow(float(1).add(beta), float(2.4))
  const col = discSpectrum(localHeat, baseTemp, beta, tint)
  const glow = localHeat.mul(localHeat).mul(beam).mul(bands).mul(turb.mul(turb).mul(2.3).add(0.32)).mul(2.55)
  const alpha = edge.mul(turb.mul(0.52).add(0.4)).mul(localHeat.mul(0.85).add(0.3)).clamp(0, 0.86)
  return vec4(col.mul(glow), alpha)
})

// Deterministic orthonormal tangent perpendicular to a unit disc normal.
const discBasis = Fn(([N]) => {
  const ref = abs(N.y).lessThan(0.92).select(vec3(0, 1, 0), vec3(1, 0, 0))
  return safeNorm(cross(ref, N), vec3(1, 0, 0))
})

// Layer 1: Optical gravitational lens billboard at z = z_center.
// Bends everything behind the hole via viewportSharedTexture into an Einstein ring,
// and swallows the interior of the event horizon into pure black.
export function createLensMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide })
  const vCenter = varyingProperty('vec3', 'vLensCenter')
  const vRadius = varyingProperty('float', 'vLensRadius')
  const vLocal = varyingProperty('vec2', 'vLensLocal')

  m.positionNode = Fn(() => {
    const h = poseHole()
    vCenter.assign(h.centerWorld)
    vRadius.assign(h.rWorld)
    vLocal.assign(positionGeometry.xy)
    const off = cameraWorldMatrix.mul(vec4(positionGeometry.x.mul(h.rWorld), positionGeometry.y.mul(h.rWorld), 0, 0)).xyz
    return modelWorldMatrixInverse.mul(vec4(h.centerWorld.add(off), 1)).xyz
  })()

  m.colorNode = Fn(() => {
    const rayDir = safeNorm(positionWorld.sub(cameraPosition), vec3(0, 0, -1))
    const toC = vCenter.sub(cameraPosition)
    const closest = toC.negate().add(rayDir.mul(dot(toC, rayDir)))
    const bNorm = safeDiv(length(closest), vRadius)
    const horizon = smoothstep(0.982, 1.014, bNorm)

    // Exact relative UV offset from the hole's projected center, independent of aspect or view offset.
    const cView = cameraViewMatrix.mul(vec4(vCenter, 1))
    const clipC = cameraProjectionMatrix.mul(cView)
    const clipP = cameraProjectionMatrix.mul(vec4(positionView, 1))
    const ndcC = clipC.xy.div(clipC.w.max(0.01))
    const ndcP = clipP.xy.div(clipP.w.max(0.01))
    const dUV = vec2(ndcP.x.sub(ndcC.x).mul(0.5), ndcC.y.sub(ndcP.y).mul(0.5)).clamp(vec2(-0.45), vec2(0.45))

    // Einstein thin-lens profile (adapted from Asteria's nucleusBend), tapering cleanly to 0 at the edge.
    const taper = float(1).sub(smoothstep(1.5, 2.98, bNorm))
    const pull = safeDiv(float(1.52), bNorm.mul(bNorm).add(0.26)).mul(taper)
    const sampleUV = viewportUV.sub(dUV.mul(pull)).clamp(vec2(0.002), vec2(0.998))
    const bg = viewportSharedTexture(sampleUV).rgb
    const einsteinBoost = float(1).add(exp(abs(bNorm.sub(1.04)).negate().mul(13.0)).mul(0.6))
    const lensed = bg.mul(einsteinBoost).mul(horizon)

    const isClay = world.view.equal(1), isOut = world.view.equal(3)
    const col = isClay.select(mix(vec3(0.04), bg, horizon), isOut.select(vec3(0), lensed))
    return vec4(col, 1)
  })()

  m.opacityNode = Fn(() => {
    const r = length(vLocal)
    const isOut = world.view.equal(3)
    const softEdge = float(1).sub(smoothstep(2.85, 3.15, r))
    const outMask = float(1).sub(smoothstep(0.98, 1.04, r))
    return isOut.select(outMask, softEdge).mul(vRadius.greaterThan(1e-5).select(float(1), float(0)))
  })()

  return m
}

// Layer 2: Blazing photon ring + Schwarzschild gravitationally lensed upper and lower arcs
// of the far side of the accretion disc (adapted from Asteria's Verlet null-geodesic trace).
// Uses MeshPhysicalNodeMaterial with zero diffuse/specular so emissiveNode feeds Studio bloom.
export function createArcMaterial() {
  const m = new THREE.MeshPhysicalNodeMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
  })
  m.envMapIntensity = 0
  const vCenter = varyingProperty('vec3', 'vArcCenter')
  const vRadius = varyingProperty('float', 'vArcRadius')
  const vAxis = varyingProperty('vec3', 'vArcAxis')
  const vParams = varyingProperty('vec4', 'vArcParams') // (heat, spin, discOut, seed)
  const vTint = varyingProperty('vec3', 'vArcTint')
  const vLocal = varyingProperty('vec2', 'vArcLocal')

  m.positionNode = Fn(() => {
    const h = poseHole()
    vCenter.assign(h.centerWorld)
    vRadius.assign(h.rWorld)
    vAxis.assign(h.axisWorld)
    vParams.assign(vec4(h.aLook.x, h.aLook.y, h.aAxis.w, h.aLook.w))
    vTint.assign(unpackTint(h.aLook.z))
    vLocal.assign(positionGeometry.xy)
    const off = cameraWorldMatrix.mul(vec4(positionGeometry.x.mul(h.rWorld), positionGeometry.y.mul(h.rWorld), 0, 0)).xyz
    return modelWorldMatrixInverse.mul(vec4(h.centerWorld.add(off), 1)).xyz
  })()

  m.colorNode = vec4(0, 0, 0, 1)
  m.roughnessNode = float(1)
  m.metalnessNode = float(0)
  m.specularIntensityNode = float(0)

  m.emissiveNode = Fn(() => {
    const hide = world.view.equal(1).or(world.view.equal(3)).or(vRadius.lessThanEqual(1e-5))
    const out = vec3(0).toVar()
    If(hide.not(), () => {
      const V = safeNorm(cameraPosition.sub(vCenter), vec3(0, 0, 1))
      const N = safeNorm(vAxis, vec3(0, 1, 0))
      const T = discBasis(N), B = safeNorm(cross(N, T), vec3(0, 0, 1))
      const dotVN = dot(V, N)
      const hemi = dotVN.greaterThanEqual(0).select(float(1), float(-1))
      const Nhemi = N.mul(hemi)
      const absVN = abs(dotVN)
      const s = clamp(absVN, float(0.03), float(0.996))
      const c = safeSqrt(float(1).sub(s.mul(s)))
      // Use unclamped absVN so viewing straight down the disc pole safely falls back to T.
      const U = safeNorm(Nhemi.sub(V.mul(absVN)), T)
      const R = safeNorm(cross(U, V), B)

      const rayDir = safeNorm(positionWorld.sub(cameraPosition), V.negate())
      const toC = vCenter.sub(cameraPosition)
      const closest = toC.negate().add(rayDir.mul(dot(toC, rayDir)))
      const bNorm = safeDiv(length(closest), vRadius)
      const bRs = bNorm.mul(B_CRIT)
      const D = safeNorm(closest, R)
      const dirX = dot(D, R), dirY = dot(D, U)

      const heat = vParams.x, spin = vParams.y, discOut = vParams.z, seed = vParams.w, tint = vTint
      const spinSign = spin.lessThan(0).select(float(-1), float(1))
      const sideBeta = hemi.negate().mul(spinSign).mul(dirX).mul(c)

      // Photon ring tightly hugging the pitch-black shadow, Doppler-brightened on the approaching limb.
      const ringDist = abs(bNorm.sub(1.012))
      const outsideShadow = smoothstep(0.978, 1.006, bNorm)
      const dopplerRing = clamp(float(0.86).add(sideBeta.mul(0.58)), float(0.38), float(1.65))
      const ringCore = exp(ringDist.negate().mul(44.0)).mul(2.05).mul(outsideShadow)
      const ringHalo = exp(ringDist.negate().mul(10.0)).mul(0.32).mul(smoothstep(0.985, 1.04, bNorm))
      const ringCol = discSpectrum(float(0.95), heat, sideBeta.mul(0.45), tint)
      const photon = ringCol.mul(dopplerRing).mul(ringCore.add(ringHalo))

      // Verlet null geodesic u'' + u = 1.5 u^2 for the lensed far-side upper & lower arcs.
      const lensedArc = vec3(0).toVar()
      If(bRs.greaterThan(2.5).and(bRs.lessThan(10.6)), () => {
        const crossing = safeAtan(s, c.negate().mul(dirY))
        const stepH = float(0.1), h2 = float(0.01)
        const prev = float(-Math.sin(0.1)).div(bRs.max(0.1)).toVar()
        const u = float(0).toVar(), ang = float(0).toVar()
        const hit1 = float(0).toVar(), hit2 = float(0).toVar()
        const c2 = crossing.add(PI)
        Loop(68, () => {
          const nextU = u.mul(2).sub(prev).add(h2.mul(u).mul(u.mul(1.5).sub(1)))
          If(crossing.greaterThanEqual(ang).and(crossing.lessThan(ang.add(stepH))), () => {
            hit1.assign(mix(u, nextU, crossing.sub(ang).div(stepH)))
          })
          If(c2.greaterThanEqual(ang).and(c2.lessThan(ang.add(stepH))), () => {
            hit2.assign(mix(u, nextU, c2.sub(ang).div(stepH)))
          })
          If(nextU.lessThanEqual(0).or(nextU.greaterThanEqual(1)), () => { Break() })
          prev.assign(u); u.assign(nextU); ang.addAssign(stepH)
        })

        // Exact 3D azimuth of the geodesic crossing on the disc plane matches Layer 4 seamlessly.
        const q1 = V.mul(cos(crossing)).add(D.mul(sin(crossing)))
        const az1 = safeAtan(dot(q1, B), dot(q1, T))
        const minU = safeDiv(float(1), discOut.mul(B_CRIT))

        // Upper far-side arch curving over the top of the black hole (hands off smoothly to Layer 4).
        If(hit1.greaterThan(minU).and(hit1.lessThan(0.62)), () => {
          const r1 = safeDiv(float(1), hit1.mul(B_CRIT))
          const p1 = accretionPlasma(r1, az1, sideBeta, heat, spin, discOut, tint, seed, float(0.64))
          const upperBoost = mix(float(2.35), float(1.0), smoothstep(2.05, 2.75, bNorm))
          const upperMask = smoothstep(-0.14, 0.16, dirY).mul(float(1).sub(smoothstep(2.65, 3.55, bNorm)))
          lensedArc.addAssign(p1.rgb.mul(p1.a).mul(upperMask).mul(upperBoost))
        })
        // Lower mirror arch curving under the bottom of the black hole and tight secondary photon ring.
        If(hit2.greaterThan(minU).and(hit2.lessThan(0.62)), () => {
          const r2 = safeDiv(float(1), hit2.mul(B_CRIT))
          const p2 = accretionPlasma(r2, az1.add(PI), sideBeta, heat, spin, discOut, tint, seed, float(0.64))
          const lowerBoost = mix(float(2.55), float(1.35), smoothstep(-0.18, 0.22, dirY))
          const lowerMask = float(1).sub(smoothstep(2.65, 3.55, bNorm))
          lensedArc.addAssign(p2.rgb.mul(p2.a).mul(lowerMask).mul(lowerBoost))
        })
      })

      const gain = mix(float(1), world.glow, float(0.45)).mul(world.light.max(0.25))
      const edgeFade = float(1).sub(smoothstep(3.55, 4.02, bNorm)).mul(float(1).sub(smoothstep(3.7, 4.1, length(vLocal))))
      out.assign(photon.add(lensedArc.mul(smoothstep(0.985, 1.015, bNorm))).mul(edgeFade).mul(gain))
    })
    return out
  })()

  return m
}

// Layer 3: Invisible depth-only event horizon sphere drawn after the lens billboards so the
// real 3D flat accretion disc passes cleanly in front of the sphere and hides behind it.
function createOccluderMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, colorWrite: false, depthWrite: true, depthTest: true })
  m.positionNode = Fn(() => {
    const h = poseHole()
    const off = h.toFieldDir(positionGeometry.mul(h.aHole.w.mul(h.born)))
    return h.centerLocal.add(off)
  })()
  m.colorNode = vec4(0, 0, 0, 0)
  return m
}

// Layer 4: Real 3D flat accretion disc in the hole's tilted equatorial plane.
export function createDiscMaterial() {
  const m = new THREE.MeshPhysicalNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide })
  m.envMapIntensity = 0
  const vCenter = varyingProperty('vec3', 'vDiscCenter')
  const vRadius = varyingProperty('float', 'vDiscRadius')
  const vParams = varyingProperty('vec4', 'vDiscParams') // (heat, spin, discOut, seed)
  const vTint = varyingProperty('vec3', 'vDiscTint')
  const vPlane = varyingProperty('vec3', 'vDiscPlane')   // (cos a, sin a, rNorm)
  const vVelWorld = varyingProperty('vec3', 'vDiscVel')

  m.positionNode = Fn(() => {
    const h = poseHole()
    const Tlocal = discBasis(h.axisLocal), Blocal = safeNorm(cross(h.axisLocal, Tlocal), vec3(0, 0, 1))
    const spinSignV = h.aLook.y.lessThan(0).select(float(-1), float(1))
    // Orbital tangent vector in local space: (-sin(a) T + cos(a) B) * sign(spin).
    const velLocal = Tlocal.mul(positionGeometry.y.negate()).add(Blocal.mul(positionGeometry.x)).mul(spinSignV)
    const rNormV = mix(float(1.04), h.aAxis.w, positionGeometry.z)
    vCenter.assign(h.centerWorld)
    vRadius.assign(h.rWorld)
    vParams.assign(vec4(h.aLook.x, h.aLook.y, h.aAxis.w, h.aLook.w))
    vTint.assign(unpackTint(h.aLook.z))
    vPlane.assign(vec3(positionGeometry.x, positionGeometry.y, rNormV))
    vVelWorld.assign(safeNorm(modelWorldMatrix.mul(vec4(velLocal, 0)).xyz, vec3(1, 0, 0)))
    const r = rNormV.mul(h.rLocal)
    const off = Tlocal.mul(positionGeometry.x.mul(r)).add(Blocal.mul(positionGeometry.y.mul(r)))
    return h.centerLocal.add(off)
  })()

  m.colorNode = vec4(0, 0, 0, 1)
  m.roughnessNode = float(1)
  m.metalnessNode = float(0)
  m.specularIntensityNode = float(0)

  const evalDisc = Fn(() => {
    const V = safeNorm(cameraPosition.sub(positionWorld), vec3(0, 0, 1))
    const sideBeta = dot(safeNorm(vVelWorld, vec3(1, 0, 0)), V)
    const az = safeAtan(vPlane.y, vPlane.x)
    const plasma = accretionPlasma(vPlane.z, az, sideBeta, vParams.x, vParams.y, vParams.z, vTint, vParams.w, float(1.02))
    // Hand off the far side inside the strong-lensing zone smoothly to Layer 2's bent geodesic arc.
    // Under NormalBlending (emissive * alpha), scaling alpha by farHandOff conserves total brightness 1:1 with Layer 2.
    const Vc = safeNorm(cameraPosition.sub(vCenter), vec3(0, 0, 1))
    const zRel = dot(positionWorld.sub(vCenter), Vc).div(vRadius.max(1e-4))
    const toC = vCenter.sub(cameraPosition)
    const rayDir = safeNorm(positionWorld.sub(cameraPosition), Vc.negate())
    const bNorm = safeDiv(length(toC.negate().add(rayDir.mul(dot(toC, rayDir)))), vRadius)
    const farHandOff = mix(smoothstep(2.65, 3.55, bNorm), float(1), smoothstep(-0.22, 0.16, zRel))
    const gain = mix(float(1), world.glow, float(0.45)).mul(world.light.max(0.25))
    return vec4(plasma.rgb.mul(gain), plasma.a.mul(farHandOff))
  })

  const d = evalDisc()
  const showColor = world.view.notEqual(1).and(world.view.notEqual(3)).and(vRadius.greaterThan(1e-5))
  const hideAlpha = world.view.equal(3).or(vRadius.lessThanEqual(1e-5))
  m.emissiveNode = showColor.select(d.rgb, vec3(0))
  m.opacityNode = hideAlpha.select(float(0), world.view.equal(1).select(d.a.mul(0.35), d.a))

  return m
}

// Shared unit geometries and singleton materials so all plants in a scene share 4 GPU pipelines.
let shared
function resources() {
  if (shared) return shared
  // Circular polygon billboards avoid square corner overdraw: 3.2 for lens bend, 4.2 for wide lensed arches.
  const makeBill = (seg, rad) => {
    const bPos = [0, 0, 0], bNor = [0, 0, 1], bIdx = []
    for (let i = 0; i <= seg; i++) { const a = i / seg * TAU; bPos.push(Math.cos(a) * rad, Math.sin(a) * rad, 0); bNor.push(0, 0, 1) }
    for (let i = 1; i <= seg; i++) bIdx.push(0, i, i + 1)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(bNor, 3))
    g.setIndex(bIdx)
    return g
  }
  const bill = makeBill(20, 3.2)
  const arcBill = makeBill(24, 4.2)

  // Unit annulus storing (cos a, sin a, radialT 0..1) so any outer radius uses one geometry.
  const aSeg = 48, aRings = 8, dPos = [], dNor = [], dIdx = []
  for (let j = 0; j <= aRings; j++) {
    const t = j / aRings
    for (let i = 0; i <= aSeg; i++) { const a = i / aSeg * TAU; dPos.push(Math.cos(a), Math.sin(a), t); dNor.push(0, 1, 0) }
  }
  const stride = aSeg + 1
  for (let j = 0; j < aRings; j++) for (let i = 0; i < aSeg; i++) {
    const a = j * stride + i, b = a + 1, c = b + stride, d = a + stride
    dIdx.push(a, b, c, a, c, d)
  }
  const disc = new THREE.BufferGeometry()
  disc.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3))
  disc.setAttribute('normal', new THREE.Float32BufferAttribute(dNor, 3))
  disc.setIndex(dIdx)

  const occluder = new THREE.SphereGeometry(0.96, 20, 14)
  shared = {
    bill, arcBill, disc, occluder,
    lensMat: createLensMaterial(),
    arcMat: createArcMaterial(),
    occMat: createOccluderMaterial(),
    discMat: createDiscMaterial(),
  }
  return shared
}

const packTint = t => {
  const c = v => Math.max(0, Math.min(255, Math.round(v * 255)))
  return c(t?.[0] ?? 1) + c(t?.[1] ?? 1) * 256 + c(t?.[2] ?? 1) * 65536
}

/**
 * Attach gravitational-lens and accretion-disc child meshes to a plant (or instanced field).
 * All holes across all field copies pack into 4 shared instanced draw calls that ride the plant's sway.
 */
export function attachLenses(parent, lenses, matrices = null) {
  if (!lenses?.length) return null
  const R = resources(), copies = matrices?.length ? matrices : [null], total = lenses.length * copies.length
  const holeArr = new Float32Array(total * 32), matArr = new Float32Array(total * 12)
  let k = 0
  for (const mat of copies) {
    const e = mat?.elements
    const r0 = e ? [e[0], e[4], e[8], e[12]] : [1, 0, 0, 0]
    const r1 = e ? [e[1], e[5], e[9], e[13]] : [0, 1, 0, 0]
    const r2 = e ? [e[2], e[6], e[10], e[14]] : [0, 0, 1, 0]
    for (const h of lenses) {
      const o = k * 32, m = k * 12
      const ax = h.axis ?? [0, 1, 0], bd = h.bind ?? [0, 0, 0, 0], pv = h.pivot ?? [...h.p, 1]
      const pa = h.pivAxis ?? [0, 1, 0], rd = h.ride ?? [0, 0, 0, 0], rs = h.rise ?? [0, 0, 0, 0]
      holeArr.set([h.p[0], h.p[1], h.p[2], h.r], o)
      holeArr.set([ax[0], ax[1], ax[2], h.discOut ?? 3.4], o + 4)
      holeArr.set([h.heat ?? 0.55, h.spin ?? 1, packTint(h.tint), h.seed ?? 0], o + 8)
      holeArr.set([bd[0], bd[1], bd[2], bd[3]], o + 12)
      // Encode part flag in sign of (along + 1) so along === 0 never loses its sign.
      holeArr.set([pv[0], pv[1], pv[2], (pv[3] >= 0 ? 1 : -1) * ((h.along ?? 0) + 1)], o + 16)
      holeArr.set([pa[0], pa[1], pa[2], 0], o + 20)
      holeArr.set([rd[0], rd[1], rd[2], rd[3]], o + 24)
      holeArr.set([rs[0], rs[1], rs[2], rs[3]], o + 28)
      matArr.set(r0, m); matArr.set(r1, m + 4); matArr.set(r2, m + 8)
      k++
    }
  }

  const holeBuf = new THREE.InstancedInterleavedBuffer(holeArr, 32, 1)
  const matBuf = new THREE.InstancedInterleavedBuffer(matArr, 12, 1)
  const make = (base, mat, order, name) => {
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.attributes.position)
    if (base.attributes.normal) g.setAttribute('normal', base.attributes.normal)
    g.setAttribute('aHole', new THREE.InterleavedBufferAttribute(holeBuf, 4, 0, false))
    g.setAttribute('aAxis', new THREE.InterleavedBufferAttribute(holeBuf, 4, 4, false))
    g.setAttribute('aLook', new THREE.InterleavedBufferAttribute(holeBuf, 4, 8, false))
    g.setAttribute('aBind', new THREE.InterleavedBufferAttribute(holeBuf, 4, 12, false))
    g.setAttribute('aPivot', new THREE.InterleavedBufferAttribute(holeBuf, 4, 16, false))
    g.setAttribute('aPivAxis', new THREE.InterleavedBufferAttribute(holeBuf, 4, 20, false))
    g.setAttribute('aRide', new THREE.InterleavedBufferAttribute(holeBuf, 4, 24, false))
    g.setAttribute('aRise', new THREE.InterleavedBufferAttribute(holeBuf, 4, 28, false))
    g.setAttribute('aRow0', new THREE.InterleavedBufferAttribute(matBuf, 4, 0, false))
    g.setAttribute('aRow1', new THREE.InterleavedBufferAttribute(matBuf, 4, 4, false))
    g.setAttribute('aRow2', new THREE.InterleavedBufferAttribute(matBuf, 4, 8, false))
    g.instanceCount = total
    const mesh = new THREE.Mesh(g, mat)
    mesh.name = name; mesh.renderOrder = order; mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = false; mesh.raycast = () => {}
    parent.add(mesh)
    return mesh
  }

  return [
    make(R.bill, R.lensMat, 1, 'singularity-lens'),
    make(R.arcBill, R.arcMat, 2, 'singularity-arc'),
    make(R.occluder, R.occMat, 3, 'singularity-horizon'),
    make(R.disc, R.discMat, 4, 'singularity-disc'),
  ]
}
