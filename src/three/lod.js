// Simpler copies at a distance. createLOD grows one plant at a few levels of detail and shows the level that suits its size on
// screen. Every level is a plant mesh from createPlant, in the materials all plants share, so each moves, grows and glows by itself.
import * as THREE from 'three/webgpu'
import { grow, lighten, whyNotCards } from '../index.js' // the index, so the families are registered
import { createPlant, setAge } from './plant.js'
import { world } from './material.js'
import { runFeatures } from '../features.js'
import { bakeImpostor, createImpostor } from './impostor.js'
import { createCards } from './cards.js'

/** Levels used when none are given: detail, and the share of the view's height (0..1) the plant must fill to get it. */
export const LEVELS = [{ detail: 0.5, screen: 0.25 }, { detail: 0.2, screen: 0.08 }, { detail: 0.06, screen: 0 }]

const eye = new THREE.Vector3(), here = new THREE.Vector3()

/** A THREE.LOD that chooses by size on screen, not by distance, so it holds for any field of view, zoom and scale. */
export class PlantLOD extends THREE.LOD {
  constructor() { super(); this.size = 1; this.hysteresis = 0.1; this.share = 1; /** The level that is a card (see createLOD), or -1. */ this.card = -1; /** How far above the card's threshold it begins to fade in, as a share of it. */ this.fade = 0.25; /** The baked pictures, to dispose() with the plant. */ this.impostor = null; this.age = 1 }
  /** lod.clone() gives another copy of the plant that shares geometry and materials, each level a copy of the mesh. */
  copy(source, recursive) { super.copy(source, recursive); for (const k of ['size', 'hysteresis', 'card', 'fade', 'impostor', 'age']) this[k] = source[k]; this.levels.forEach((l, i) => { l.screen = source.levels[i].screen }); return this }
  /** How much of the view's height the plant fills from this camera. */
  shareOf(camera) {
    const size = this.size * this.matrixWorld.getMaxScaleOnAxis()
    if (camera.isOrthographicCamera) return size * camera.zoom / (camera.top - camera.bottom)
    eye.setFromMatrixPosition(camera.matrixWorld); here.setFromMatrixPosition(this.matrixWorld)
    return size * (camera.zoom ?? 1) / (2 * Math.max(1e-6, eye.distanceTo(here)) * Math.tan((camera.fov ?? 50) * Math.PI / 360))
  }
  update(camera) {
    const L = this.levels; if (!L.length) return
    // A level only changes once the size is clearly past its threshold, so a plant at the edge does not flicker.
    const s = this.share = this.shareOf(camera), at = this._currentLevel, h = this.hysteresis; let i = 0
    // The card needs no such margin: it has faded in over the mesh by the time the mesh goes. A growing plant has no pictures and stays a mesh.
    const c = this.card, mesh = c < 0 || Math.min(this.age, world.age.value) < 1
    while (i < L.length - 1 && s < L[i].screen * (i + 1 === c ? 1 : i < at ? 1 + h : 1 - h)) i++
    if (mesh && i === c) i--
    L.forEach((l, k) => { l.object.visible = k === i || (k === c && !mesh && i === c - 1 && this.cardShown(camera) > 0) }); this._currentLevel = i
    // Distances for this camera, so raycasting and getObjectForDistance agree with what is drawn.
    if (camera.isPerspectiveCamera) { const k = this.size * this.matrixWorld.getMaxScaleOnAxis() * camera.zoom / (2 * Math.tan(camera.fov * Math.PI / 360)); L.forEach((l, j) => { l.distance = j ? k / Math.max(1e-6, L[j - 1].screen) : 0 }) }
  }
  /** How much of the card is drawn from this camera, 0..1, for a plant that has one. Asked per camera, not kept: a light's camera updates
   *  the levels too, between choosing what the eye sees and drawing it. */
  cardShown(camera) { return Math.min(1, Math.max(0, (1 - this.shareOf(camera) / this.levels[this.card - 1].screen) / this.fade + 1)) }
  /** Age of every level, 0 sprout to 1 grown (setAge for a whole LOD). */
  setAge(age) { this.age = age; for (const l of this.levels) if (l.object.userData.plant) setAge(l.object, age) }
}

/**
 * createLOD(genome, options) -> PlantLOD, a THREE.LOD of one plant. Add it to the scene; the renderer switches levels by itself.
 * options: levels [{ detail, screen, triangles }] finest first (LEVELS by default; triangles is grow()'s limit, if any; a level may bring finished mesh data as { data, screen }),
 * cull (0: below this share of the view the plant is not drawn at all), hysteresis (0.1).
 * cards: a level of light stems and textured cards (see cards.js) that takes over from the meshes: true, or { screen: 0.2, ...CARDS } or { data, screen }
 * with cardPlant()'s data. Mesh levels that would only show below it are not grown. A plant that cannot stand as cards (whyNotCards) gets a
 * mesh of as many triangles from lighten() there instead, and lod.noCards says why.
 * impostor: a last level that is one flat card with pictures of the plant (see impostor.js), two triangles. Pass { renderer, screen: 0.08,
 * fade: 0.25, ...bakeImpostor's options } to bake one here, or { impostor, screen, fade } with one baked before; screen is the share of
 * the view below which the card takes over, fade how early it starts to fade in over the mesh. Levels that would only show below it are
 * not grown. A plant that cannot be a card (whyNotImpostor) throws.
 * features: the switchboard (src/features.js): what is off is off on every level, effects and the like once for the whole plant.
 * A level that is not at least 15% lighter than the one before it is left out, since it would cost memory and save nothing.
 */
export function createLOD(genome, { levels = LEVELS, cull = 0, hysteresis = 0.1, impostor = null, cards = null, features = null } = {}) {
  if (impostor && !impostor.impostor && !impostor.renderer) throw new Error('An impostor level is baked by the graphics card: pass { impostor: { renderer } }, or a baked one as { impostor: { impostor } }.')
  const far = impostor ? impostor.screen ?? 0.08 : 0, mid = cards ? Math.max(far, cards.screen ?? 0.2) : 0, flat = Math.max(far, mid); let above = Infinity
  const lod = new PlantLOD(), kept = []
  for (const l of [...levels].sort((a, b) => b.screen - a.screen)) {
    if (above <= flat) break
    above = l.screen
    const d = l.data ?? grow(genome, { detail: l.detail, triangles: l.triangles }), last = kept[kept.length - 1]
    if (last && d.triangles > last.d.triangles * 0.85) { last.screen = l.screen; continue }
    kept.push({ d, screen: l.screen })
  }
  if (cards) {
    const { screen, data, ...how } = cards === true ? {} : cards, full = kept[0].d, why = data ? null : whyNotCards(full); kept[kept.length - 1].screen = Math.max(kept[kept.length - 1].screen, mid)
    kept.push({ d: why ? lighten(full, how.triangles ?? 600) : null, cards: why ? null : createCards(data ?? full, how), screen: far }); if (why) lod.noCards = why
  }
  if (impostor) kept[kept.length - 1].screen = Math.max(kept[kept.length - 1].screen, far)
  else if (cull > 0) kept[kept.length - 1].screen = Math.max(kept[kept.length - 1].screen, cull)
  const top = kept[0].d, size = Math.max(top.max[1] - top.min[1], top.max[0] - top.min[0], top.max[2] - top.min[2])
  const off = features && Object.fromEntries(Object.entries(features).filter(([, v]) => v === false))
  kept.forEach(({ d, cards, screen }, i) => { const m = cards ?? createPlant(d, off && { features: off }); m.name = `${top.genome.name.common} ${cards ? 'cards' : i}`; lod.addLevel(m, i); lod.levels[i].screen = screen })
  if (impostor) {
    const { impostor: ready, renderer, screen, fade = 0.25, ...how } = impostor, baked = ready ?? bakeImpostor(renderer, top, how), card = createImpostor(baked)
    lod.addLevel(card, kept.length); lod.levels[kept.length].screen = cull; Object.assign(lod, { card: kept.length, fade: Math.max(1e-3, fade), impostor: baked })
  }
  if (cull > 0) { const none = new THREE.Object3D(); none.name = 'hidden'; lod.addLevel(none, lod.levels.length); lod.levels[lod.levels.length - 1].screen = 0 }
  Object.assign(lod, { size, hysteresis, name: top.genome.name.common }); return runFeatures(lod, top, features)
}
