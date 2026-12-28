// The moment between air and water: a line of water that climbs over the glass as one goes under, foam and bubbles while nothing else can be
// seen, and drops that run off it when one comes up. One picture over the whole screen, drawn only near the surface. No textures of its own.
import * as THREE from 'three/webgpu'
import { exp, float, Fn, mix, positionGeometry, screenSize, sin, smoothstep, texture, uniform, varying, vec2, vec4 } from 'three/tsl'
import { world } from './material.js'
import { noiseMaps } from './world-air.js'

/**
 * createSurface({ water, foam, light }) -> { mesh, update(y, seconds) -> how much it covers 0..1 }. water, foam, light: linear rgb, the liquid, its froth and the air above.
 * y: the eye's height over the surface, metres. Add mesh to the scene; while it covers all, at y = 0, whoever draws changes one place for the other.
 */
export function createSurface({ water, foam, light }) {
  const V = a => uniform(new THREE.Vector3(...a)), W = V(water), F = V(foam), A = V(light), line = uniform(-0.2), whole = uniform(0), wet = uniform(0), time = world.time, soft = noiseMaps().soft, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }), at = varying(positionGeometry.xy); m.vertexNode = vec4(positionGeometry.xy, 0, 1)
  m.colorNode = Fn(() => {
    const p = at.mul(0.5).add(0.5), wide = screenSize.x.div(screenSize.y), q = vec2(p.x.mul(wide), p.y), swell = sin(q.x.mul(7).add(time.mul(3.1))).mul(0.018).add(sin(q.x.mul(17).sub(time.mul(4.3))).mul(0.007)), n = texture(soft, q.mul(0.55).add(vec2(time.mul(0.05), time.mul(-0.33)))).xy, n2 = texture(soft, q.mul(1.9).add(vec2(time.mul(-0.07), time.mul(-0.6)))).xy, over = line.add(swell).add(n.x.sub(0.5).mul(0.09)).sub(p.y)
    const under = smoothstep(0, 0.012, over).toVar(), rim = exp(over.mul(over).mul(-2600)).add(exp(over.sub(0.03).mul(over.sub(0.03)).mul(-900)).mul(0.35)), froth = smoothstep(0.55, 0.74, n.x.mul(0.6).add(n2.y.mul(0.55))).mul(smoothstep(0.55, 0.02, over).mul(0.8).add(whole.mul(0.75)))
    // Drops on the glass afterwards: cells that slide, each a bright edge round nothing.
    const cell = vec2(q.x.mul(9), q.y.mul(6).add(time.mul(0.35)).add(sin(q.x.mul(40).floor()).mul(3))), f = cell.fract().sub(0.5), id = sin(cell.floor().dot(vec2(12.9, 78.2))).mul(43758.5).fract(), r = f.length(), drop = smoothstep(id.mul(0.3).add(0.05), id.mul(0.3), r).mul(id.greaterThan(0.55).select(1, 0)).mul(wet), edge = drop.mul(smoothstep(id.mul(0.18), id.mul(0.3), r))
    const col = mix(mix(W.mul(p.y.mul(0.7).add(0.45)), A, whole.mul(0.12)), F, froth.add(rim.mul(0.8)).min(1)), cover = under.mul(mix(float(0.86), float(1), whole)).add(rim.mul(0.7)).min(1), glass = drop.mul(0.1).add(edge.mul(0.45)); return vec4(mix(A.mul(0.9).add(0.1), col, cover.div(cover.add(glass).max(0.001))), cover.max(glass))
  })(); const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 99; mesh.name = 'surface on the glass'; mesh.visible = false; mesh.layers.enable(1); let fade = 0, side = 1
  return {
    mesh,
    update(y, dt = 0) {
      const now = y > 0 ? 1 : -1; if (now !== side) { side = now; fade = 1; if (now > 0) wet.value = 1 } fade = Math.max(0, fade - dt * 1.5); wet.value = Math.max(0, wet.value - dt * 0.42)
      // Above, the line climbs from the foot of the picture as the eye sinks to the surface; below, it has passed over and clears.
      const near = Math.max(0, 1 - Math.abs(y) / 0.3); if (side > 0) { line.value = -0.12 + Math.max(near * near * 1.35, fade * 1.35); whole.value = Math.max(0, near - 0.6) * 2.5 } else { line.value = -0.12 + Math.max(near * 1.35, fade * fade * 1.4); whole.value = Math.max(near > 0.6 ? 1 : 0, fade) }
      mesh.visible = line.value > -0.1 || wet.value > 0.01; return Math.min(1, Math.max(0, line.value))
    },
  }
}
