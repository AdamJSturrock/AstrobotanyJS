// Infinite camera-following WebGPU alien turf carpet (inspired by Three.js Grassworks + Codevember 05-moss / 15-mirage):
// 3 concentric snapped world-space LOD rings (curved multi-segment blades near -> tapered blades mid -> 2-tri cards far),
// Martin Roberts R2 quasirandom world-locked cell jitter, anti-flicker pixel-width floor, backlit subsurface transmission,
// directional wind waves, night bioluminescent tips, and footstep/player bending.
import * as THREE from 'three/webgpu'
import {
  abs, cameraPosition, clamp, color, cos, dot, float, floor, Fn, fract, hash, instanceIndex,
  max, min, mix, normalLocal, positionGeometry, positionWorld, pow, sin, smoothstep,
  uniform, vec2, vec3, vec4,
} from 'three/tsl'
import { world as plantWorld } from './material.js'

/** Build one curved tapered grass blade geometry (segments vertical slices, 2*segments + 1 verts). */
function bladeGeometry(segments, width = 0.055, height = 0.65) {
  const pos = [], uvs = [], idx = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const w = width * 0.5 * (1 - t ** 1.45)
    const y = t * height
    if (i < segments) {
      pos.push(-w, y, 0, w, y, 0)
      uvs.push(0, t, 1, t)
    } else {
      pos.push(0, y, 0)
      uvs.push(0.5, 1)
    }
  }
  for (let i = 0; i < segments - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3
    idx.push(a, b, c, b, d, c)
  }
  const top = segments * 2, a = (segments - 1) * 2
  idx.push(a, a + 1, top)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/**
 * alienTurf(options) -> { group, update(camera), setWorld(worldData), dispose() }.
 * Seamless infinite camera-following alien grass carpet across 3 LOD rings with zero per-frame CPU buffer uploads.
 */
export function alienTurf({ ground = null, slope = null, density = 1, height = 0.72, style = 0 } = {}) {
  const u = {
    camXZ: uniform(new THREE.Vector2()),
    footXZ: uniform(new THREE.Vector2(1e6, 1e6)),
    baseCol: uniform(new THREE.Color('#284836')),
    tipCol: uniform(new THREE.Color('#7ce098')),
    glowCol: uniform(new THREE.Color('#5ef2d6')),
    sunDir: uniform(new THREE.Vector3(-0.5, 0.8, 0.4).normalize()),
    bladeH: uniform(height),
    density: uniform(density),
    style: uniform(style), // 0: curved ribbon, 1: needle/crystal, 2: curling tendril, 3: broad kelp blade
  }

  const groundAt = ground ?? (() => float(0))
  const slopeAt = slope ?? (() => vec2(0, 0))

  // 3 concentric camera-following rings: Near (dense 4-seg blades), Mid (2-seg blades), Far (1-seg 2-tri cards).
  const RINGS = [
    { name: 'turf-near', grid: 96, step: 0.48, segs: 4, width: 0.052, inner: 0, outer: 23, fadeIn: 0, fadeOut: 4.5, hMul: 1.0 },
    { name: 'turf-mid',  grid: 96, step: 1.15, segs: 2, width: 0.095, inner: 18, outer: 55, fadeIn: 4.5, fadeOut: 10, hMul: 1.12 },
    { name: 'turf-far',  grid: 84, step: 2.85, segs: 1, width: 0.22,  inner: 45, outer: 118, fadeIn: 10, fadeOut: 22, hMul: 1.25 },
  ]

  const group = new THREE.Group()
  group.name = 'alien turf'
  const meshes = []

  for (let ri = 0; ri < RINGS.length; ri++) {
    const R = RINGS[ri]
    const count = R.grid * R.grid
    const geo = bladeGeometry(R.segs, R.width, 1)
    const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.65 })

    // Shared per-instance world-locked coordinates using Martin Roberts R2 quasirandom jitter
    const snapCell = floor(u.camXZ.div(R.step))
    const ix = instanceIndex.mod(R.grid).toFloat().sub(R.grid * 0.5)
    const iz = floor(instanceIndex.toFloat().div(R.grid)).sub(R.grid * 0.5)
    const cell = snapCell.add(vec2(ix, iz))

    // R2 quasirandom sequence (world-locked so camera motion never pops blades)
    const r2x = fract(cell.x.mul(0.7548776662).add(cell.y.mul(0.5698402909)))
    const r2z = fract(cell.x.mul(0.5698402909).add(cell.y.mul(0.4301597091)))
    const h0 = hash(cell.x.mul(127.1).add(cell.y.mul(311.7)).add(ri * 19.3))
    const h1 = hash(cell.x.mul(269.5).add(cell.y.mul(183.3)).add(ri * 37.1))
    const h2 = hash(cell.x.mul(419.2).add(cell.y.mul(71.9)).add(ri * 53.7))

    const worldXZ = cell.add(vec2(r2x, r2z).sub(0.5).mul(0.92)).mul(R.step)
    const distCam = worldXZ.sub(u.camXZ).length()

    // Smooth ring crossfade + patch clearing noise
    const inFade = R.inner > 0 ? smoothstep(R.inner, R.inner + R.fadeIn, distCam) : float(1)
    const outFade = float(1).sub(smoothstep(R.outer - R.fadeOut, R.outer, distCam))
    const patch = smoothstep(0.18, 0.72, sin(worldXZ.x.mul(0.055)).mul(cos(worldXZ.y.mul(0.048))).mul(0.5).add(0.5).mul(0.65).add(h2.mul(0.35)))
    const alive = inFade.mul(outFade).mul(patch).mul(u.density).clamp(0, 1)

    const t = positionGeometry.y.clamp(0, 1) // 0 at root -> 1 at tip
    const ang = h0.mul(Math.PI * 2)
    const ca = cos(ang), sa = sin(ang)
    const hScale = mix(float(0.55), float(1.45), h1).mul(u.bladeH).mul(R.hMul).mul(alive)

    // Directional rolling alien wind wave
    const wDir = vec2(cos(plantWorld.direction), sin(plantWorld.direction))
    const wPhase = dot(worldXZ, wDir).mul(0.28).sub(plantWorld.time.mul(1.85)).add(h0.mul(3.1))
    const gust = sin(wPhase).mul(0.55).add(sin(wPhase.mul(2.17).add(1.3)).mul(0.28)).add(0.35)
    const windAmt = gust.mul(plantWorld.strength.clamp(0, 2.5)).mul(0.32).mul(t.mul(t))

    // Footstep / camera-proximity bend away from feet
    const toFoot = worldXZ.sub(u.footXZ)
    const fDist = toFoot.length().max(0.05)
    const footPush = float(1).sub(smoothstep(0.3, 2.2, fDist))
    const footDir = toFoot.div(fDist)

    // Natural static curve + style modulation (ribbon / needle / spiral / broad kelp)
    const curve = mix(float(0.22), float(0.04), u.style.equal(1).select(float(1), float(0))).mul(t.mul(t))
    const spiral = sin(t.mul(6.28).add(h0.mul(6.28))).mul(0.08).mul(u.style.equal(2).select(float(1), float(0)))
    const widthBoost = mix(float(1), float(1.75), u.style.equal(3).select(float(1), float(0)))

    // Anti-flicker pixel-width floor (05-moss technique) so distant blades never alias or shimmer
    const pxFloor = distCam.mul(0.0014).add(1)
    const bx = positionGeometry.x.mul(widthBoost).mul(pxFloor)
    const localX = bx.mul(ca).sub(curve.add(spiral).mul(hScale).mul(sa))
    const localZ = bx.mul(sa).add(curve.add(spiral).mul(hScale).mul(ca))
    const localY = t.mul(hScale).mul(float(1).sub(windAmt.abs().mul(0.35)).sub(footPush.mul(0.55)).max(0.2))

    // Tilt subtly with terrain slope
    const sl = slopeAt(worldXZ)
    const bendXZ = wDir.mul(windAmt.mul(hScale)).add(footDir.mul(footPush.mul(hScale).mul(0.65).mul(t)))
    const gY = groundAt(worldXZ)

    mat.positionNode = Fn(() => {
      const nX = sa.negate().add(sl.x.negate().mul(0.5))
      const nZ = ca.add(sl.y.negate().mul(0.5))
      // Distance normal settling eliminates sub-pixel grazing shimmer
      const settle = smoothstep(8, 35, distCam)
      normalLocal.assign(mix(vec3(nX, float(0.65), nZ).normalize(), vec3(sl.x.negate(), float(1), sl.y.negate()).normalize(), settle))
      return vec3(
        worldXZ.x.add(localX).add(bendXZ.x),
        gY.add(localY),
        worldXZ.y.add(localZ).add(bendXZ.y),
      )
    })()

    // Backlit subsurface wrap transmission (15-mirage litPlant style) + AO at blade root
    mat.colorNode = Fn(() => {
      const ao = mix(float(0.42), float(1.0), smoothstep(0, 0.7, t))
      const variation = mix(float(0.84), float(1.18), h2)
      const col = mix(u.baseCol, u.tipCol, smoothstep(0.08, 0.95, t)).mul(ao).mul(variation)
      const eyeDir = cameraPosition.sub(positionWorld).normalize()
      const back = pow(dot(eyeDir.negate(), u.sunDir).clamp(0, 1).max(1e-4), float(4.0)).mul(0.42).mul(t)
      return vec4(col.add(u.tipCol.mul(back)), 1)
    })()

    // Bioluminescent blade tips & footstep flare at night
    mat.emissiveNode = Fn(() => {
      const tipGlow = smoothstep(0.58, 1.0, t).mul(0.38).mul(mix(float(0.4), float(1.0), h1))
      const footGlow = footPush.mul(smoothstep(0.15, 0.9, t)).mul(1.1)
      return u.glowCol.mul(tipGlow.add(footGlow)).mul(plantWorld.glow)
    })()

    const mesh = new THREE.InstancedMesh(geo, mat, count)
    mesh.frustumCulled = false
    mesh.castShadow = false
    mesh.receiveShadow = false
    mesh.name = R.name
    group.add(mesh)
    meshes.push(mesh)
  }

  return {
    group,
    uniforms: u,
    setWorld(w) {
      if (!w) return
      const pal = w.palettes?.[0]
      if (pal) {
        u.baseCol.value.set(pal.stem ?? w.ground ?? '#284836')
        u.tipCol.value.set(pal.leaf ?? pal.disc ?? '#7ce098')
        u.glowCol.value.set(pal.glow ?? '#5ef2d6')
      } else if (w.ground) {
        u.baseCol.value.set(w.ground)
      }
      // Adapt grass style & height to planet type (gas/lava suppress turf; desert = needle; ocean = broad kelp; ice = crystal)
      const surf = w.surface ?? 'earth'
      if (surf === 'gas' || surf === 'neptune' || surf === 'cloud') {
        u.density.value = 0
      } else if (surf === 'lava') {
        u.density.value = 0.25; u.style.value = 1; u.bladeH.value = 0.42
      } else if (surf === 'desert' || surf === 'rock') {
        u.density.value = 0.45; u.style.value = 1; u.bladeH.value = 0.48
      } else if (surf === 'ice') {
        u.density.value = 0.65; u.style.value = 1; u.bladeH.value = 0.55
      } else if (surf === 'ocean') {
        u.density.value = 0.92; u.style.value = 3; u.bladeH.value = 1.05
      } else {
        u.density.value = 0.95; u.style.value = surf === 'jungle' ? 2 : 0; u.bladeH.value = surf === 'jungle' ? 0.92 : 0.72
      }
      group.visible = u.density.value > 0.001
    },
    update(camera, footPos = null) {
      if (!(u.density.value > 0.001)) { group.visible = false; return }
      group.visible = true
      u.camXZ.value.set(camera.position.x, camera.position.z)
      if (footPos) u.footXZ.value.set(footPos.x, footPos.z)
      else u.footXZ.value.set(camera.position.x, camera.position.z)
    },
    dispose() {
      for (const m of meshes) {
        m.removeFromParent()
        m.geometry.dispose()
        m.material.dispose()
      }
      group.removeFromParent()
    },
  }
}
