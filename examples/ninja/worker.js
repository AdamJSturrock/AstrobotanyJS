// Grows the fruit, bakes its inside and cuts it, away from the page. Everything goes back in the game's own units: the fruit's middle at
// 0, 0, 0 and its body about 1 in radius, 28 bytes a vertex.
import { larderFamily, LARDER_DIALS } from '../../src/families/larder.js'
import { sliceFruit } from '../../src/parts/larder.js'
import { dwellerOf, volumeOf } from '../../src/parts/larder-volume.js'
import { sternuta } from './sternuta.js'

// The one you must not cut: a sour old puffball that holds its breath.
larderFamily({ id: 'huffball', poster: 7, name: 'Huffballs', nouns: ['huff', 'puff'], echo: 'puffballs and sea urchins', about: 'It has been holding its breath since it was a spore.',
  outline: [[0, -0.8], [0.4, -0.84], [0.84, -0.5], [0.98, 0], [0.84, 0.5], [0.42, 0.82], [0, 0.72]], core: [-0.35, 0.35], section: { lobes: 5, depth: 0.12 }, relief: [{ kind: 'warts', f: 3, h: 0.1 }], bits: [{ kind: 'thorn', n: 46, h: 0.42, w: 0.16, taper: true, lit: 1 }], crown: { kind: 'horns', n: 5, long: 0.42, wide: 0.12, r: 0.24, curl: 0.4 }, skin: { lit: 1, veins: 1, gloss: 0.5 },
  tone: { coat: '#160a14', flesh: '#3a0a1c', deep: '#12030a', glow: '#ff2a3a', glow2: '#ff7a2a', vein: '#ff2038', accent: '#ff3a3a' }, rind: { spines: 1 }, pulp: { sponge: 1 }, inside: { gills: 1 }, form: { halves: 1 }, palettes: ['Blood moon'], genes: { rind: [0, 0, 0, 'Skin', 'cover', 0, LARDER_DIALS.rind[6]] } })

const DETAIL = 0.1, frames = new Map(), nameOf = g => g.kind ? JSON.stringify([g.kind, g.plant?.family, g.plant?.seed, g.body, g.item]) : g.family + g.seed
/** Mesh data -> three buffers and one index list, seen from the fruit's middle: places, normals (4th: 1 for a leaf, which has no inside), and ink, glow, skin. */
function pack(d, { c, r }) {
  const n = d.count, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 12), index = n > 65535 ? new Uint32Array(d.index) : new Uint16Array(d.index)
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = (d.position[i * 3 + k] - c[k]) / r; nor[i * 4 + k] = Math.max(-127, Math.min(127, Math.round(d.normal[i * 3 + k] * 127))) } for (let k = 0; k < 4; k++) { col[i * 12 + k] = d.ink[i * 4 + k]; col[i * 12 + 4 + k] = d.glow[i * 4 + k]; col[i * 12 + 8 + k] = d.skin[i * 4 + k] } }
  for (let i = d.solidCount; i < d.solidCount + d.thinCount; i++) nor[d.index[i] * 4 + 3] = 127
  return { pos, nor, col, index, n, solid: d.solidCount + d.thinCount, glass: d.glassCount, triangles: index.length / 3 }
}
const wires = m => [m.pos.buffer, m.nor.buffer, m.col.buffer, m.index.buffer]
const into = (cuts, { c, r }) => cuts.map(([x, y, z, d]) => [x, y, z, d * r + x * c[0] + y * c[1] + z * c[2]]), send = (id, m, more = []) => self.postMessage({ id, ...m }, more)
/** What tumbles out of each inside. */
const LOOSE = { planets: ['planet', 4], slow: ['embryo', 1], eggs: ['egg', 1], bite: ['fang', 1], geode: ['crystal', 2], storm: ['sun', 1], molten: ['sun', 1], honey: ['larva', 1], pull: ['star', 1], nest: ['pearl', 1], heart: ['pearl', 1], bomb: ['larva', 1], twin: ['pearl', 1], rainbow: ['sac', 1], none: ['pearl', 1] }
/** Answer the page. body(q): what the knife is given for a job, seed(q): the seed that falls out of a guest, more: other jobs by name. */
export function serveHands({ body = q => ({ family: q.family, seed: q.seed }), seed = null, more = {} } = {}) {
self.onmessage = ({ data: q }) => { try { answer(q) } catch (e) { console.error(e); send(q.id, { failed: true }) } }
const answer = q => {
  if (more[q.op]) return send(q.id, more[q.op](q)); const g = body(q), t0 = performance.now()
  if (q.op === 'grow') { // the whole fruit, its inside as a texture, and what lives in it
    const v = volumeOf(g, { size: q.size ?? 40 }), at = { c: v.centre, r: v.radius }; frames.set(nameOf(g), at); const m = pack(sliceFruit(g, { detail: DETAIL }), at), unit = p => p.map((x, i) => (x - at.c[i]) / at.r), [what, n] = seed && !['planets', 'geode', 'bite', 'slow'].includes(q.does) ? ['seed', 1] : LOOSE[q.does] ?? LOOSE.none
    const loose = what === 'seed' ? [(() => { const d = seed(q), c = [0, 1, 2].map(k => (d.min[k] + d.max[k]) / 2); return pack(d, { c, r: Math.max(...d.max.map((v, k) => v - c[k])) }) })()] : Array.from({ length: n }, (_, i) => pack(dwellerOf(g, what, { n: i, detail: what === 'egg' || what === 'pearl' || what === 'sac' ? 0.1 : 0.2 }), { c: [0, 0, 0], r: 1 }))
    send(q.id, { mesh: m, loose, what, volume: { data: v.data, dims: v.dims, lo: unit(v.lo), step: v.step / at.r }, balls: v.balls.map(b => ({ p: unit(b.p), r: b.r / at.r })), up: v.up, seeds: v.seeds.filter(s => s.kind === what || what === 'seed' && s.kind === 'own').slice(0, 40).map(s => ({ p: unit(s.p), r: s.r / at.r })), tones: v.tones, ms: performance.now() - t0 }, [...wires(m), v.data.buffer, ...loose.flatMap(wires)])
  } else if (q.op === 'slice') { // one piece
    const at = frames.get(nameOf(g)) ?? (() => { const v = volumeOf(g, { size: 8 }), a = { c: v.centre, r: v.radius }; frames.set(nameOf(g), a); return a })(), d = sliceFruit(g, { cuts: into(q.cuts, at), detail: q.detail ?? DETAIL }); if (d.piece.empty) return send(q.id, { empty: true }); const m = pack(d, at)
    send(q.id, { mesh: m, centre: d.piece.centre.map((x, i) => (x - at.c[i]) / at.r), ms: performance.now() - t0 }, wires(m))
  } else if (q.op === 'sternuta') { const parts = Object.fromEntries(Object.entries(sternuta()).map(([k, d]) => [k, pack(d, { c: [0, 0, 0], r: 1 })])); send(q.id, { parts }, Object.values(parts).flatMap(wires))
  } else if (q.op === 'warm') { sliceFruit(g, { cuts: [[1, 0, 0, 1e3]], detail: DETAIL }); send(q.id, { ms: performance.now() - t0 }) }
}
self.postMessage({ ready: true })
}
if (self.name !== 'pantry') serveHands()
