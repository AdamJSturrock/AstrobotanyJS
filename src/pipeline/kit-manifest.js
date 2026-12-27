// kit.json: the one page of facts the Godot, Unity, Unreal and Blender plugins read. docs/ENGINES.md describes every field.
// Adding a field keeps the version; changing what a field means raises it, and the plugins refuse a version they do not know.
import { CALM } from '../motion.js'
import { buildColliders } from './colliders.js'
import { capsulesOf } from './forest-colliders.js'

export const KIT_FORMAT = 'astrobotany-kit', KIT_VERSION = 1
const num = x => Number.isFinite(x) ? +x.toFixed(5) : 0, vec = v => Array.from(v ?? [0, 0, 0], num)
const RHYTHM = ['run', 'dots', 'ring', 'spark', 'signal', 'train', 'sharp', 'throb', 'tempo']

/** kitManifest(meshData, { stem, levels, files, rig, clips, textures, cut }) -> the object written as kit.json. levels: as in lods.json. */
export function kitManifest(d, { stem = 'plant', levels = null, files = [], rig = null, clips = [], textures = true, cut = 0.4 } = {}) {
  const g = d.genome, who = { ...CALM, ...g.genes }, has = f => files.includes(f) ? f : null
  const lods = (levels ?? [{ file: `${stem}.glb`, screenHeight: 0, triangles: Math.round(d.triangles) }]).map(({ file, triangles, screenHeight, cards, alphaCutoff }) => ({ file, triangles, screenHeight,
    // How far away the plant is that tall on the screen, metres, for a 60 degree view and a plant of scale 1. 0: to the end.
    until: screenHeight > 0 ? num(d.height / (2 * screenHeight * Math.tan(Math.PI / 6))) : 0, ...(cards ? { cards: true, alphaCutoff } : {}) }))
  return {
    format: KIT_FORMAT, version: KIT_VERSION, name: g.name.common, latin: g.name.latin, family: g.family, seed: g.seed, stem,
    axes: 'metres, seconds, radians; right-handed, +Y up, the foot at the origin',
    height: num(d.height), reach: num(d.reach), bounds: { min: vec(d.min), max: vec(d.max) },
    lods, cards: has(`${stem}_cards.glb`), colliders: has('colliders.json'), genome: has('genome.json'), plant: has('plant.json'),
    // Who moves it: the skeleton's clips, the shape keys' clips, or nobody but the wind shader.
    moves: rig ? 'bones' : clips.length ? 'shapes' : 'shader', clips, textures: !!textures,
    // Where the numbers of a vertex are, as glTF has them (v runs down: Unity and Blender turn it over).
    vertex: { flex: 'TEXCOORD_1.x', beat: 'TEXCOORD_1.y', swing: 'TEXCOORD_2.x', phase: 'TEXCOORD_2.y', along: 'TEXCOORD_3.x' },
    wind: { water: d.water ? 1 : 0, swing: num(d.reach), restless: num(who.restless), wave: num(who.wave), signal: num(who.signal) },
    glow: Object.fromEntries(RHYTHM.map(k => [k, num(who[k])])),
    materials: { thin: ['tissue'], glass: ['glass'], cards: ['cards'], alphaCutoff: cut },
  }
}

/** The capsules of a kit. Families that record no limbs would come out as one body as wide as their crown: their limbs are found in the surface. */
export function kitColliders(d, rig = null) {
  const list = buildColliders(d, { rig }); if (rig || !list[0].name.includes('Body')) return list
  const found = capsulesOf(d); if (found[0]?.part === 'body') return list
  return found.map(({ start, end, radius, part }, i) => { const v = [0, 1, 2].map(k => end[k] - start[k]), l = Math.hypot(...v) || 1e-5; return { name: `UCX_${part === 'limb' ? 'Branch' : 'Trunk'}_${i + 1}`, start, end, center: [0, 1, 2].map(k => (start[k] + end[k]) / 2), radius, height: num(l + radius * 2), axis: v.map(x => num(x / l)), boneIndex: -1 } })
}

/** whatIsWrong(kit, files) -> a list of plain sentences, empty when the kit is sound. files: the names in the zip. */
export function whatIsWrong(kit, files = null) {
  const bad = [], need = (ok, say) => { if (!ok) bad.push(say) }, real = x => typeof x === 'number' && Number.isFinite(x)
  if (!kit || typeof kit !== 'object') return ['kit.json is not an object.']
  need(kit.format === KIT_FORMAT, `format is "${kit.format}", not "${KIT_FORMAT}".`)
  need(Number.isInteger(kit.version) && kit.version >= 1 && kit.version <= KIT_VERSION, `version ${kit.version} is not one this reader knows (1 to ${KIT_VERSION}).`)
  need(/^[a-z0-9][a-z0-9-]*$/.test(kit.stem ?? ''), 'stem is not a plain file name.')
  need(real(kit.height) && kit.height > 0, 'height is not a length.')
  need(Array.isArray(kit.lods) && kit.lods.length > 0, 'there are no levels.')
  const names = [...(kit.lods ?? []).map(l => l.file), kit.cards, kit.colliders, kit.genome, kit.plant].filter(Boolean)
  for (const n of names) { need(!/[\\/]|\.\./.test(n), `"${n}" points outside the kit.`); if (files) need(files.includes(n), `"${n}" is missing.`) }
  let last = Infinity; for (const l of kit.lods ?? []) { need(real(l.triangles) && l.triangles > 0, `${l.file} has no triangles.`); need(real(l.screenHeight) && l.screenHeight < last, `${l.file} does not come after the level before it.`); last = l.screenHeight }
  need(['bones', 'shapes', 'shader'].includes(kit.moves), `moves is "${kit.moves}".`)
  for (const k of ['flex', 'beat', 'swing', 'phase', 'along']) need(/^TEXCOORD_[123]\.[xy]$/.test(kit.vertex?.[k] ?? ''), `vertex.${k} does not say where it is.`)
  for (const k of ['water', 'swing', 'restless', 'wave', 'signal']) need(real(kit.wind?.[k]), `wind.${k} is not a number.`)
  for (const k of RHYTHM) need(real(kit.glow?.[k]), `glow.${k} is not a number.`)
  return bad
}
