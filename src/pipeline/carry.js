// What each feature puts in a file. src/features.js says what there is to switch; the hooks here do the packing, once for every format:
//
//   has(meshData)                    whether this plant has any of it (the switch is hidden when not)
//   data(meshData, place, options)   JSON for plant.json and glTF extras. place(p, v) says where a point is, on the skeleton too
//   nodes(meshData, options)         separate objects: [{ name, at: [x, y, z], data: meshData }]
//   files(meshData, { stem, png })   pictures and the like for the zips: [{ name, data }]
//   mesh(meshData, options)          the plant changed before it is written
//
// Hooks run only for features that are switched on. docs/EXPORTS.md is made from what they do, and test/exports-matrix.test.mjs checks it.
import { standing } from '../dim/warp.js'
import { stoneInk } from '../gem.js'
import { asked, carriedBy, dress, FEATURES, FORMATS } from '../features.js'
import { afflictMesh } from '../afflict/bake.js'
import { emittersOf } from '../fx/anatomy.js'
import { KINDS, SHAPE, unitOf } from '../fx/kinds.js'
import { releaseOf } from '../fx/releases.js'
import { harvestOf } from '../play/harvest.js'
import { renderCall, rateOf, voiceOf } from '../voice.js'
import { traitsOf } from '../play/traits.js'
import { buildColliders } from './colliders.js'
import { encodePNG } from './png.js'
import { pictureFiles } from './pictures.js'

const HOOKS = new Map(), SHAPES = Object.fromEntries(Object.entries(SHAPE).map(([k, v]) => [v, k])), num = x => Number.isFinite(x) ? +x.toFixed(5) : 0, vec = p => Array.from(p, num)
/** hook('voice', { data: d => voiceOf(d.genome) }): how a feature gets into files. Fills in `carries` when the feature left it out. */
export function hook(id, how) {
  const f = FEATURES.get(id); if (!f) throw new Error(`addFeature("${id}") comes before hook("${id}").`); HOOKS.set(id, how); if (how.has) f.has = how.has
  if (!f.carries) {
    const c = {}; for (const k of FORMATS) c[k] = how.nodes ? k === 'ply' || k === 'stl' ? ['no', 'it holds one mesh'] : 'full' : how.files || how.mesh ? 'full' : 'data'; f.carries = c
  }
  return f
}
const optionsOf = v => v && typeof v === 'object' ? v : {}

/** The features this plant has something of, in the order of the list. */
export const featuresFor = d => [...FEATURES.values()].filter(f => !f.has || f.has(d))

/** Where a point of the plant is, for a file: { at } in the plant's space, and with a rig { bone, local }, the bone that carries it and the
 *  place in that bone's own space (bones stand unturned at rest, so it is a plain difference). v: a vertex it follows, else the nearest. */
export function placer(d, rig = null) {
  return (p, v = -1) => {
    if (!rig?.bones?.length) return { at: vec(p) }
    if (!(v >= 0)) { let best = Infinity; for (let i = 0, P = d.position; i < d.count; i++) { const e = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; if (e < best) { best = e; v = i } } }
    let b = 0, w = -1; for (let k = 0; k < 4; k++) if (rig.skinWeight[v * 4 + k] > w) { w = rig.skinWeight[v * 4 + k]; b = rig.skinIndex[v * 4 + k] }
    const B = rig.bones[b]; return { at: vec(p), bone: B.name, local: vec([p[0] - B.head[0], p[1] - B.head[1], p[2] - B.head[2]]) }
  }
}

/** Lays every switched-on feature's `mesh` hook, and what is switched off, over the plant. */
export function shaped(d, features) {
  d = standing(d, asked(features, 'fourth') === false ? false : features?.fourth) // a plant turned or sliced in 4D leaves as it looks
  if (asked(features, 'gems') !== false) d = stoneInk(d) // what our shaders would show of a stone goes into its colours
  if (!features) return d; let o = dress(d, features); for (const [id, h] of HOOKS) if (h.mesh && asked(features, id) && has(id, o)) o = h.mesh(o, optionsOf(features[id])) ?? o; return o
}
/** Formats that have no place of their own for the capsules: the others keep them in extras or in colliders.json. */
const LONELY = new Set(['usdz', 'ply', 'stl'])
const has = (id, d) => { const f = FEATURES.get(id); return !f.has || f.has(d) }

/**
 * cargo(meshData, { features, rig, stem, format }) -> Promise<{ data, nodes, files, organs }>: what travels with the plant.
 * data: the JSON described in docs/EXPORTS.md, or null. nodes: separate objects. files: pictures. organs: the parts to split off, or null.
 */
export async function cargo(d, { features = null, rig = null, stem = 'plant', format = 'glb', clips = [] } = {}) {
  const out = { data: null, nodes: [], files: [], organs: null }; if (!features) return out
  const place = placer(d, rig), on = [...FEATURES.keys()].filter(id => asked(features, id) && has(id, d) && carriedBy(id, format).how !== 'no'), said = {}
  for (const id of on) {
    const h = HOOKS.get(id), o = optionsOf(features[id]); if (!h || id === 'colliders' && !LONELY.has(format)) continue
    if (h.data) { const v = await h.data(d, place, { ...o, rig }); if (v !== null && v !== undefined) said[id] = v }
    if (h.nodes) out.nodes.push(...(await h.nodes(d, o)).map(n => ({ feature: id, ...n, ...place(n.at ?? [0, 0, 0], n.v) })))
    if (h.files) out.files.push(...await h.files(d, { ...o, stem, png: encodePNG }))
    if (h.organs) out.organs = h.organs(d, o)
  }
  if (Object.keys(said).length) out.data = { format: 'astrobotany-plant', version: 1, axes: 'metres, seconds, radians; right-handed, +Y up, the foot at the origin', name: d.genome.name.common, latin: d.genome.name.latin, family: d.genome.family, seed: d.genome.seed, height: num(d.height), reach: num(d.reach), bones: rig ? rig.bones.length : 0, clips, features: on, ...said }
  return out
}

// ---- what is in the library today

hook('colliders', { data: (d, place, { rig }) => buildColliders(d, { rig }) })

/** Particles per second and the rest, in metres and seconds, so an engine's own particle system can be set from them. */
const particles = (r, u, most) => KINDS[r.kind].layers.map(l => {
  const count = Math.max(1, Math.round(most * r.amount * l.share)); return { shape: SHAPES[l.shape], count, rate: num(count / l.life), life: num(l.life), size: num(l.size * u), sizeEnd: num(l.size * u * l.grow), speed: num(l.speed * u), spread: num(l.spread * 90), fall: num(l.fall * u), drag: num(l.drag), swirl: num(l.swirl * u), wind: num(l.wind), alpha: num(l.alpha), glow: num(l.glow), rest: num(l.rest), burst: num(l.burst), tint: l.tint ? vec(l.tint) : [1, 1, 1, 0] }
})
hook('effects', {
  has: d => releaseOf(d.genome).length > 0,
  data(d, place, { most = 160, points = 8 } = {}) {
    const list = releaseOf(d.genome); if (!list.length) return null; const u = unitOf(d.height), seen = {}
    const emitters = emittersOf(d, list, points).map(e => { const id = `${e.kind}_${seen[e.kind] = (seen[e.kind] ?? 0) + 1}`; return { name: `fx_${id}`, release: e.slot, kind: e.kind, ...place(e.p, e.v), dir: vec(e.dir), radius: num(e.r), colour: vec(e.color ?? [1, 1, 1]), ...(e.to ? { to: vec(e.to) } : {}) } })
    return { wind: num(0.75 * u), releases: list.map((r, id) => ({ id, kind: r.kind, name: KINDS[r.kind].name, amount: num(r.amount), season: vec(r.season), when: r.when, stock: num(r.stock), refill: num(r.refill), does: r.does, particles: particles(r, u, most) })), emitters }
  },
})
hook('behaviours', { data: (d, _place, change) => { const { rig, ...c } = change, t = traitsOf(d.genome, c), { temper, tool, health, regrow, ...does } = t; return { temper, tool, health, regrow, traits: Object.entries(does).map(([name, o]) => ({ name, ...o })) } } })
const picked = (d, { most = 16 } = {}) => harvestOf(d, { most })
hook('harvest', {
  has: d => harvestOf(d, { most: 1 }).length > 0, organs: picked,
  data: (d, place, o) => picked(d, o).map(h => ({ id: h.id, node: `pick_${h.id}_${h.kind}`, kind: h.kind, name: h.name, ...place(h.at), centre: vec(h.centre), radius: num(h.radius), axis: vec(h.axis), yield: h.yield, luck: h.luck, regrow: h.regrow })),
})
hook('impostor', { files: (d, o) => pictureFiles(d, o) })

hook('litter', { files: async (d, { stem, png: _, size = 1024, ...o }) => { const L = await import('../leaf/litter.js'), maps = L.bakeLitter(d, { size, ...o }); return maps ? L.litterPNGs(maps, `${stem}_litter`) : [] } }) // fetched when asked for

hook('saw', { data: (d, place) => ({ height: num(d.saw.height), keep: d.saw.keep, cuts: d.saw.cuts.map(c => ({ side: c.side, ...place(c.centre), normal: vec(c.normal), radius: num(c.radius) })), bodies: (d.saw.bodies ?? []).map(b => ({ falls: vec(b.fall), centre: vec(b.centre), matrix: vec(b.matrix) })) }) })

hook('element', {
  data: async d => {
    const { elementOf, loreOf, matterFrom } = await import('../elements/index.js'), I = d.genome.infused, M = matterFrom(I)
    return { name: M.name, formula: M.formula, kind: M.kind, amount: num(I.amount ?? 0.5), purity: M.recipe.purity, mix: M.recipe.mix.map(([s, share]) => { const e = elementOf(s); return { symbol: s, name: e.name, number: e.number, column: e.column, share: num(share), does: loreOf(e).does } }), state: M.state, physics: M.physics, light: M.light, colours: M.color, surface: M.surface, rarity: M.rarity, ...(M.rule ? { rule: M.rule } : {}) }
  },
  // Off unless asked for: { element: { textures: 512 } } puts the matter's seamless maps beside the file, for the ground it stands on.
  files: async (d, { stem, png, textures = 0 }) => {
    if (!textures) return []; const { bakeMatter, matterFrom } = await import('../elements/index.js'), n = Math.max(32, Math.min(2048, textures | 0)), T = bakeMatter(matterFrom(d.genome.infused), { size: n })
    const orm = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { orm[i * 4] = T.occlusion[i]; orm[i * 4 + 1] = T.roughness[i]; orm[i * 4 + 2] = T.metal[i]; orm[i * 4 + 3] = 255 }
    return Promise.all(Object.entries({ colour: T.colour, normal: T.normal, glow: T.glow, orm }).map(async ([k, v]) => ({ name: `${stem}_matter_${k}.png`, data: await png(v, n, n) })))
  },
})
// features: { afflict: true | { kind, strain, amount, from } }. A plant that is burnt, frozen or ill already goes as it is.
hook('afflict', { mesh: (d, o) => d.afflicted ? d : afflictMesh(d, o), data: d => { const { kind, strain, how, why, share } = d.afflicted ?? {}; return kind && { kind, ...(strain && { strain }), how, why, share: Object.fromEntries(Object.entries(share).map(([k, v]) => [k, num(v)])) } } })

/** Sound as a 16-bit WAV file, one channel. */
function wav(S, rate) {
  const b = new Uint8Array(44 + S.length * 2), v = new DataView(b.buffer), say = (at, s) => { for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i) }
  say(0, 'RIFF'); v.setUint32(4, 36 + S.length * 2, true); say(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); say(36, 'data'); v.setUint32(40, S.length * 2, true)
  for (let i = 0; i < S.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, S[i])) * 32767, true); return b
}
const CALLS = ['call', 'touch', 'alarm']
hook('voice', {
  data: d => { const v = voiceOf(d.genome); return { kind: v.kind, words: v.words, hz: num(v.hz), every: v.every, loud: num(v.loud), reach: num(v.reach), files: CALLS } },
  files: (d, { stem }) => { const v = voiceOf(d.genome); return CALLS.map(what => ({ name: `${stem}_${what}.wav`, data: wav(renderCall(v, { what }), rateOf(v)) })) },
})
hook('seed', {
  // Loaded when asked for: how a seed is made is not something every page needs.
  nodes: async (d, { detail = 0.4 } = {}) => { const { growSeed } = await import('../seeds/index.js'), s = growSeed(d.genome, { detail }), wide = Math.max(d.max[0], 0) + (s.max[0] - s.min[0]); return [{ name: 'seed', at: [wide, -s.min[1], 0], data: s }] },
  data: async d => { const { seedCode, seedOf } = await import('../seeds/index.js'), { body, size, rarity } = seedOf(d.genome); return { node: 'seed', body, size, rarity, code: seedCode(d.genome) } },
})
