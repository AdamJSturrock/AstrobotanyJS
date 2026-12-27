// Card plants in three.js: cardPlant() of src/core/cards.js as a mesh, in the plant materials themselves with pictures for colours, so a
// card plant takes the wind, the seasons, a touch, the night and growing up like the full one, on WebGPU and WebGL2 alike.
import * as THREE from 'three/webgpu'
import { cross, dFdx, dFdy, faceDirection, float, Fn, normalView, positionView, positionViewDirection, texture, uv, vec4 } from 'three/tsl'
import { cardPlant, grow } from '../index.js' // the index, so the families are registered
import { facts, toGeometry, wardrobe } from './plant.js'
import { plantMaterial } from './material.js'

const map = (atlas, name, srgb) => {
  const t = new THREE.DataTexture(atlas.levels[0][name], atlas.size, atlas.size); t.name = `cards ${name}`; if (srgb) t.colorSpace = THREE.SRGBColorSpace
  // Its own smaller copies: made so that thin leaves do not fade away and edges have no rim.
  t.mipmaps = atlas.levels.map(l => ({ data: l[name], width: l.size, height: l.size })); t.generateMipmaps = false
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t
}

/** Which way the picture's surface faces, in view space. Seen from behind, a facing is mirrored in the card, not turned round, so what
 *  looks out of the crown still does; and it never turns away from the eye, which would light it like a rim. */
const facingNode = face => Fn(() => {
  const p = dFdx(positionView).toVar(), q = dFdy(positionView).toVar(), s = dFdx(uv()).toVar(), t = dFdy(uv()).toVar(), D = s.x.mul(t.y).sub(t.x.mul(s.y)), k = D.lessThan(0).select(-1, 1)
  const T = p.mul(t.y).sub(q.mul(s.y)).mul(k), B = q.mul(s.x).sub(p.mul(t.x)).mul(k), xy = face.xy.mul(2).sub(1).toVar(), up = normalView.mul(faceDirection)
  const n = T.div(T.length().max(1e-12)).mul(xy.x).add(B.div(B.length().max(1e-12)).mul(xy.y)).add(up.mul(xy.dot(xy).oneMinus().max(0).sqrt())).toVar()
  const g = cross(p, q), flat = g.div(g.length().max(1e-20)).toVar(), at = positionViewDirection
  // The card's own plane, on the side its facings are on. Looked at from the other side, they are mirrored in it.
  const out = flat.mul(flat.dot(up).lessThan(0).select(-1, 1)).toVar(); n.assign(out.dot(at).lessThan(0).select(n.sub(out.mul(n.dot(out).mul(2))), n))
  return n.add(at.mul(float(0.15).sub(n.dot(at)).max(0))).normalize()
})()

/** The materials of one card plant: { plain, growing }, made when first asked for, and its textures. */
function dress(atlas) {
  const ink = map(atlas, 'ink', true), face = map(atlas, 'face', false), glow = atlas.lit ? map(atlas, 'glow', true) : null, sets = []
  const make = growing => {
    const a = texture(ink), f = texture(face), light = glow ? texture(glow) : null, top = light && light.x.max(light.y).max(light.z).max(1e-5)
    // The plant materials keep colour and light as square roots.
    return plantMaterial('thin', growing, null, null, { ink: vec4(a.xyz.max(0).sqrt(), f.z), glow: light ? vec4(light.xyz.div(top).sqrt(), top) : vec4(0), gloss: f.w, normal: facingNode(f), cut: a.w.greaterThanEqual(0.5) })
  }
  return { textures: [ink, face, glow].filter(Boolean), of: growing => sets[+growing] ??= make(growing), dispose() { this.textures.forEach(t => t.dispose()); sets.forEach(m => m?.dispose()) } }
}

/** Geometry and materials of a card plant, once for every mesh made of the same data. */
const made = new WeakMap()
const dressed = d => { let k = made.get(d); if (!k) { const geometry = toGeometry(d); geometry.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); geometry.clearGroups(); made.set(d, k = { geometry, ...dress(d.atlas) }); wardrobe.set(geometry, k) } return k }
const cardsOf = (plant, { detail = 0.5, ...options }) => plant.uv && plant.atlas ? plant : cardPlant(plant.position ? plant : grow(plant, { detail }), options)

/**
 * createCards(plant, options) -> Mesh: the plant as light stems and textured cards, one draw call. plant: a genome (grown at options.detail,
 * 0.5), mesh data from grow(), or finished data from cardPlant(), which may come from a worker. options: see CARDS. Use it like a mesh
 * from createPlant: setAge, setSeason and touch work. Meshes made of the same data share their geometry and textures.
 * mesh.userData.cards has { count, solid, leaf, bytes (of texture), dispose() }.
 */
export function createCards(plant, options = {}) {
  const d = cardsOf(plant, options), k = dressed(d); return finish(new THREE.Mesh(k.geometry, k.of(false)), d, k)
}
/** Many copies in one draw call. matrices: array of THREE.Matrix4, the same ones createField takes. */
export function createCardField(plant, matrices, options = {}) {
  const d = cardsOf(plant, options), k = dressed(d), m = finish(new THREE.InstancedMesh(k.geometry, k.of(false), matrices.length), d, k); matrices.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); return m
}
function finish(m, d, k) {
  m.castShadow = m.receiveShadow = true; m.name = `${d.genome.name.common} cards`; m.userData.plant = facts(d)
  m.userData.cards = { ...d.cards, bytes: Math.round(d.atlas.size ** 2 * 4 * k.textures.length * 4 / 3), dispose() { k.geometry.dispose(); k.dispose(); made.delete(d); wardrobe.delete(k.geometry) } }; return m
}
