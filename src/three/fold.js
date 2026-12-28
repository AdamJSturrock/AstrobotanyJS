// The bare body behind a fold plant (src/dim/fold.js) in three.js: its edges as thin bars, its corners as beads, coloured by which mirror
// each edge crosses, turning through its hidden directions. Two draw calls, light enough for a phone.
import * as THREE from 'three/webgpu'
import { instanceIndex, normalView, uniformArray } from 'three/tsl'
import { foldShape } from '../dim/fold.js'

const TONES = ['#8fe9ff', '#ffc46b', '#ff8fc8', '#a9f59a', '#b7a4ff', '#ff9a76', '#6fd7c4', '#f4f0a0'].map(c => new THREE.Color(c))
const up = new THREE.Vector3(0, 1, 0), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), d3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), I4 = new THREE.Quaternion()
/**
 * createFold(options of foldShape) -> Group, about 2 across, in the plane x y, facing +z. .turn(angle) turns it through its hidden
 * directions: 0 is the front view, where it is most regular. .shape is what foldShape gave; .dispose() when done.
 */
export function createFold(options = {}) {
  const shape = options.points ? options : foldShape(options), g = new THREE.Group(), n = shape.points.length, E = shape.edges.length; g.name = `fold ${shape.name}`
  // Colours through an array read by copy number: instance colours would need one more buffer.
  const tone = list => { const k = uniformArray(TONES.map(c => new THREE.Vector3(c.r, c.g, c.b)), 'vec3'), ids = uniformArray(Array.from({ length: Math.ceil(list.length / 4) }, (_, i) => new THREE.Vector4(...[0, 1, 2, 3].map(c => list[i * 4 + c] ?? 0))), 'vec4'), v = ids.element(instanceIndex.div(4)), c = instanceIndex.mod(4); return k.element(c.equal(0).select(v.x, c.equal(1).select(v.y, c.equal(2).select(v.z, v.w))).toInt()).toVarying() }
  const bar = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), bead = new THREE.IcosahedronGeometry(1, 1), skin = (list, low) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = tone(list).mul(normalView.z.abs().mul(1 - low).add(low)); return m }
  const kinds = shape.edges.map(e => e[2] % TONES.length), of = new Array(n).fill(0); shape.edges.forEach(([a, b, k]) => { of[a] = of[b] = k % TONES.length })
  const bars = new THREE.InstancedMesh(bar, skin(kinds, 0.35), E), beads = new THREE.InstancedMesh(bead, skin(of, 0.6), n); for (const m of [bars, beads]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m) }
  const P = shape.points, X = new Float32Array(n * 3)
  g.shape = shape; g.turn = a => {
    const c = Math.cos(a), s = Math.sin(a), u = Math.cos(a * 0.38), v = Math.sin(a * 0.38); for (let i = 0; i < n; i++) { const p = P[i]; X[i * 3] = p[0] * c - p[2] * s; X[i * 3 + 1] = p[1] * u - p[3] * v; X[i * 3 + 2] = (p[0] * s + p[2] * c) * 0.85; s3.setScalar(0.017 * (1 + 0.25 * X[i * 3 + 2])); beads.setMatrixAt(i, m4.compose(a3.fromArray(X, i * 3), I4, s3)) }
    for (let i = 0; i < E; i++) { const [p, q] = shape.edges[i]; a3.fromArray(X, p * 3); b3.fromArray(X, q * 3); d3.subVectors(b3, a3); const l = d3.length(), k = 0.0062 * (1 + 0.3 * (a3.z + b3.z) / 2); q4.setFromUnitVectors(up, l > 1e-6 ? d3.divideScalar(l) : up); s3.set(k, l, k); bars.setMatrixAt(i, m4.compose(a3.add(b3).multiplyScalar(0.5), q4, s3)) }
    bars.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true; return g
  }
  g.dispose = () => { bar.dispose(); bead.dispose(); bars.material.dispose(); beads.material.dispose(); bars.dispose(); beads.dispose() }; return g.turn(0)
}
