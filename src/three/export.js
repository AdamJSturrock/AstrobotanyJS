// GLB with plain vertex colours, so any engine can open it. Glow goes into a second material when a part is mostly light.
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
export async function exportGLB(d) {
  const g = new THREE.BufferGeometry(), n = d.count, color = new Float32Array(n * 3), flex = new Float32Array(d.bind.length)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) color[i * 3 + k] = (d.ink[i * 4 + k] / 255) ** 2 * (0.45 + 0.55 * d.ink[i * 4 + 3] / 255)
  for (let i = 0; i < flex.length; i++) flex[i] = d.bind[i] / 65535
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.setAttribute('_sway', new THREE.BufferAttribute(flex, 4))
  const root = new THREE.Group(), solid = [], lit = [], thin = []; root.name = d.genome.name.common; root.userData = { genome: d.genome, height: d.height, reach: d.reach }
  for (let t = 0; t < d.index.length; t += 3) { const a = d.index[t], b = d.index[t + 1], c = d.index[t + 2], hot = (d.glow[a * 4 + 3] + d.glow[b * 4 + 3] + d.glow[c * 4 + 3]) / 765 > 0.45; (t >= d.solidCount ? thin : hot ? lit : solid).push(a, b, c) }
  for (const [name, list, mat] of [['flesh', solid, { roughness: 0.5 }], ['light', lit, { roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.35 }], ['tissue', thin, { roughness: 0.55, side: THREE.DoubleSide }]]) if (list.length) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(list); const m = new THREE.Mesh(h, new THREE.MeshStandardMaterial({ vertexColors: true, ...mat, name })); m.name = name; root.add(m) }
  return new Blob([await new GLTFExporter().parseAsync(root, { binary: true })], { type: 'model/gltf-binary' })
}
