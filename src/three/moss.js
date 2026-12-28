// Moss on any mesh: thousands of small tufts rooted on its surface, in one draw. src/gorge/moss.js says where they stand.
// After shaders/moss.wgsl and src/cushion.rs of Ravine (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, (c) 2026 Diffusion Studio Inc.
import * as THREE from 'three/webgpu'
import { attribute, cameraViewMatrix, color, cos, cross, float, Fn, mix, modelWorldMatrix, positionGeometry, sin, uniform, varying, vec3, vec4 } from 'three/tsl'
import { mossSites, mossTuft } from '../gorge/moss.js'
import { gustNode } from './gusts.js'

/** The tufts as a geometry: sites and tuft from src/gorge/moss.js. */
export function mossGeometry(sites, tuft) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tuft.position, 3)); g.setAttribute('tip', new THREE.BufferAttribute(tuft.tip, 1)); g.setIndex(new THREE.BufferAttribute(tuft.index, 1)); g.setAttribute('at', new THREE.InstancedBufferAttribute(sites.at, 4)); g.setAttribute('way', new THREE.InstancedBufferAttribute(sites.way, 4)); g.instanceCount = sites.count; return g }
/** Where a corner of a tuft is: rooted at `at`, standing along the rock's normal, falling over where the rock is steep, tips giving to the wind. */
export const mossPoint = grown => Fn(() => {
  const at = attribute('at', 'vec4'), way = attribute('way', 'vec4'), n = way.xyz, tip = attribute('tip', 'float'), t = n.y.abs().lessThan(0.95).select(vec3(n.z, 0, n.x.negate()), vec3(1, 0, 0)).normalize().toVar(), e = cross(n, t), q = way.w.mul(6.283), c = cos(q), s = sin(q), P = positionGeometry, droop = float(0.75).sub(n.y).max(0).mul(0.7), size = at.w.mul(grown)
  const p = at.xyz.add(t.mul(P.x.mul(c).sub(P.z.mul(s))).add(e.mul(P.x.mul(s).add(P.z.mul(c)))).add(n.mul(P.y.mul(float(1).sub(droop.mul(0.5))))).sub(vec3(0, droop.mul(P.y).mul(P.y).mul(0.9), 0)).mul(size)), g = gustNode(at.xyz)
  return p.add(g.xyz.mul(0.25).add(g.w.mul(0.12)).mul(tip.mul(tip)).mul(size))
})()
/**
 * createMoss(surface, { count, seed, cover, size, colors: [shade, sun], glow, eye }) -> Mesh with .amount (0..1) to thin it. surface: a Mesh (its
 * own space), a geometry, or { position, normal, index, moss? }. cover(p, n) 0..1 says where it grows; left out, it takes what faces up.
 * The lights of your scene light it. Add it to the surface: surface.add(createMoss(surface)).
 */
export function createMoss(surface, { count = 12000, seed = 1, cover = null, size = [0.03, 0.08], shoots = 5, colors = ['#3b1230', '#ff8a5c'], glow = 0, eye = null } = {}) {
  const g = surface.isMesh ? surface.geometry : surface, data = g.isBufferGeometry ? { position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index ? g.index.array : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i) } : g
  const sites = mossSites(data, { count, seed, size, eye, cover: cover ?? (data.moss ? null : (_, n) => Math.min(1, Math.max(0, n[1] * 1.3 + 0.15))) }), geometry = mossGeometry(sites, mossTuft({ shoots, seed })), grown = uniform(1), m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.95 }), tip = varying(attribute('tip', 'float')), way = varying(attribute('way', 'vec4')), c0 = color(colors[0]), c1 = color(colors[1])
  m.positionNode = mossPoint(grown); m.normalNode = varying(cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(attribute('way', 'vec4').xyz, 0))).xyz).normalize(); const tone = mix(c0, c1, tip.mul(0.75).add(way.w.mul(0.25))).mul(tip.mul(0.75).add(0.35)); m.colorNode = vec4(tone, 1); m.emissiveNode = c1.mul(glow).mul(tip.pow(3))
  const mesh = new THREE.Mesh(geometry, m); mesh.name = 'moss'; mesh.frustumCulled = false; mesh.receiveShadow = true; Object.defineProperty(mesh, 'amount', { get: () => geometry.instanceCount / Math.max(1, sites.count), set: v => { geometry.instanceCount = Math.round(sites.count * Math.min(1, Math.max(0, v))) } }); return mesh
}
