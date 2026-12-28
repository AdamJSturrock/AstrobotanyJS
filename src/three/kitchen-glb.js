// A dish as a GLB, its plate with it: one named node a part, standing on the ground in metres, colours in the vertices. Where a part glows its
// faces get a material that shines, and what is clear stays clear. Loaded when someone saves a dish, for it brings the exporter.
//   const { blob, triangles, name } = await dishGLB(growDish(12))
import { BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { dishParts } from '../kitchen/parts.js'

globalThis.FileReader ??= class { readAsArrayBuffer(b) { this.read(b, r => r) } readAsDataURL(b) { this.read(b, r => `data:${b.type || 'application/octet-stream'};base64,${Buffer.from(r).toString('base64')}`) } read(b, f) { b.arrayBuffer().then(r => { this.result = f(r); this.onload?.({ target: this }); this.onloadend?.({ target: this }) }) } } // as in export.js: node has none, and the exporter asks for one
const LIT = 0.33 // from this much glow on, a face shines by itself
/** The faces of one part, sorted by what they are made of: { kind, glow, index }. */
function sorts(p) {
  const out = new Map(), put = (key, make, a, b, c) => { let s = out.get(key); if (!s) out.set(key, s = { ...make(), index: [], sum: [0, 0, 0, 0] }); s.index.push(a, b, c); return s }, I = p.index, G = p.glow
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], kind = t < p.solidCount ? 'solid' : t < p.solidCount + p.thinCount ? 'thin' : 'glass', k = (G[a * 4 + 3] + G[b * 4 + 3] + G[c * 4 + 3]) / 765
    const s = put(kind + (k > LIT && kind !== 'glass' ? ' lit' : ''), () => ({ kind, lit: k > LIT && kind !== 'glass' }), a, b, c); if (s.lit) { for (let i = 0; i < 3; i++) s.sum[i] += (G[a * 4 + i] / 255) ** 2 * k; s.sum[3] += k }
  }
  return [...out.values()]
}
/** Only the points these faces use. Colours are stored as the square root in the mesh, and linear in a GLB. */
function shape(p, index) {
  const at = new Map(), I = index.map(i => { let j = at.get(i); if (j === undefined) at.set(i, j = at.size); return j }), n = at.size, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint16Array(n * 4)
  for (const [i, j] of at) { const l = Math.hypot(p.normal[i * 3], p.normal[i * 3 + 1], p.normal[i * 3 + 2]) || 1, ao = 0.45 + 0.55 * p.ink[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) { P[j * 3 + k] = p.position[i * 3 + k]; N[j * 3 + k] = l > 1e-6 ? p.normal[i * 3 + k] / l : k === 1 ? 1 : 0; C[j * 4 + k] = Math.round((p.ink[i * 4 + k] / 255) ** 2 * ao * 65535) } C[j * 4 + 3] = 65535; if (!N[j * 3] && !N[j * 3 + 1] && !N[j * 3 + 2]) N[j * 3 + 1] = 1 }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('color', new BufferAttribute(C, 4, true)); g.setIndex(new BufferAttribute(n > 65535 ? Uint32Array.from(I) : Uint16Array.from(I), 1)); return g
}
/** d: what growDish() gave, here or in a worker. */
export async function dishGLB(d) {
  if (!d?.parts) throw new Error('dishGLB() takes a grown dish: dishGLB(growDish(12))')
  const root = new Group(), kept = new Map(), mat = (kind, lit, gloss, sum) => {
    const glow = lit ? sum.slice(0, 3).map(v => Math.round(Math.sqrt(v / sum[3]) * 6) / 6) : null, r = gloss > 0.8 ? 0.18 : gloss > 0.5 ? 0.42 : 0.75, key = [kind, r, glow].join(); if (kept.has(key)) return kept.get(key)
    const m = kind === 'glass' ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.06, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 }) : new MeshStandardMaterial({ vertexColors: true, roughness: r, side: kind === 'thin' ? DoubleSide : FrontSide })
    m.name = `${kind}${lit ? ' lit' : ''} ${kept.size + 1}`; if (glow) { m.emissive = new Color(...glow.map(v => v * v)); m.emissiveIntensity = 0.7 } kept.set(key, m); return m
  }
  root.name = d.dish.name; root.userData = { dish: d.dish.name, menu: d.dish.menu[1], form: d.dish.form, seed: d.dish.seed, made: 'AstrobotanyJS' }; let triangles = 0
  for (const p of dishParts(d)) { let gloss = 0; for (let i = 0; i < p.count; i += 7) gloss += p.skin[i * 4 + 1]; gloss /= Math.ceil(p.count / 7) * 255; const node = new Group(); node.name = p.part.name; node.userData = { step: p.part.step, ...(p.part.item ? { item: p.part.item } : {}) }
    for (const s of sorts(p)) { const m = new Mesh(shape(p, s.index), mat(s.kind, s.lit, gloss, s.sum)); m.name = `${p.part.id} ${s.kind}${s.lit ? ' lit' : ''}`; node.add(m); triangles += s.index.length / 3 } if (node.children.length) root.add(node) }
  const out = await new GLTFExporter().parseAsync(root, { binary: true }); return { blob: new Blob([out], { type: 'model/gltf-binary' }), triangles, name: `${d.dish.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.glb` }
}
