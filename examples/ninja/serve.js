// What both of the game's workers do with a fruit: grown, packed into 28 bytes a vertex in the game's own units (its middle at 0, 0, 0, its body
// about 1 in radius), cut on demand. Who grows it is up to them: worker.js knows the larder, pantry-worker.js every plant there is.
const DETAIL = 0.1, frames = new Map()
/** Mesh data -> three buffers and one index list, seen from the fruit's middle: places, normals (4th: 1 for a leaf, which has no inside), and ink, glow, skin. */
export function pack(d, { c, r }) {
  const n = d.count, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 12), index = n > 65535 ? new Uint32Array(d.index) : new Uint16Array(d.index)
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = (d.position[i * 3 + k] - c[k]) / r; nor[i * 4 + k] = Math.max(-127, Math.min(127, Math.round(d.normal[i * 3 + k] * 127))) } for (let k = 0; k < 4; k++) { col[i * 12 + k] = d.ink[i * 4 + k]; col[i * 12 + 4 + k] = d.glow[i * 4 + k]; col[i * 12 + 8 + k] = d.skin[i * 4 + k] } }
  for (let i = d.solidCount; i < d.solidCount + d.thinCount; i++) nor[d.index[i] * 4 + 3] = 127
  return { pos, nor, col, index, n, solid: d.solidCount + d.thinCount, glass: d.glassCount, triangles: index.length / 3 }
}
export const wires = m => [m.pos.buffer, m.nor.buffer, m.col.buffer, m.index.buffer]
const into = (cuts, { c, r }) => cuts.map(([x, y, z, d]) => [x, y, z, d * r + x * c[0] + y * c[1] + z * c[2]]), send = (id, m, more = []) => self.postMessage({ id, ...m }, more)
/** What tumbles out of each inside. */
const LOOSE = { planets: ['planet', 4], slow: ['embryo', 1], eggs: ['egg', 1], bite: ['fang', 1], geode: ['crystal', 2], storm: ['sun', 1], molten: ['sun', 1], honey: ['larva', 1], pull: ['star', 1], nest: ['pearl', 1], heart: ['pearl', 1], bomb: ['larva', 1], twin: ['pearl', 1], rainbow: ['sac', 1], none: ['pearl', 1] }
/** Answer the page, one job at a time. How things are grown: { name(q), volume(q, size), slice(q, cuts, detail), dweller(q, what, n, detail) }, promises or not;
 *  seed(q): the seed that falls out of a guest; more: other jobs by name, each { an answer, wires: what to hand over }. */
export function serveHands({ name, volume, slice, dweller, seed = null, more = {} }) {
  const answer = async q => {
    if (more[q.op]) { const { wires: w = [], ...m } = await more[q.op](q); return send(q.id, m, w) } const t0 = performance.now(), key = () => name(q)
    if (q.op === 'grow') { // the whole fruit, its inside as a texture, and what lives in it
      const v = await volume(q, q.size ?? 40), at = { c: v.centre, r: v.radius }; frames.set(key(), at); const m = pack(await slice(q, [], DETAIL), at), unit = p => p.map((x, i) => (x - at.c[i]) / at.r), [what, n] = seed && !['planets', 'geode', 'bite', 'slow'].includes(q.does) ? ['seed', 1] : LOOSE[q.does] ?? LOOSE.none, loose = []
      if (what === 'seed') { const d = await seed(q), c = [0, 1, 2].map(k => (d.min[k] + d.max[k]) / 2); loose.push(pack(d, { c, r: Math.max(...d.max.map((v, k) => v - c[k])) })) } else for (let i = 0; i < n; i++) loose.push(pack(await dweller(q, what, i, what === 'egg' || what === 'pearl' || what === 'sac' ? 0.1 : 0.2), { c: [0, 0, 0], r: 1 }))
      send(q.id, { mesh: m, loose, what, volume: { data: v.data, dims: v.dims, lo: unit(v.lo), step: v.step / at.r }, balls: v.balls.map(b => ({ p: unit(b.p), r: b.r / at.r })), up: v.up, seeds: v.seeds.filter(s => s.kind === what || what === 'seed' && s.kind === 'own').slice(0, 40).map(s => ({ p: unit(s.p), r: s.r / at.r })), tones: v.tones, ms: performance.now() - t0 }, [...wires(m), v.data.buffer, ...loose.flatMap(wires)])
    } else if (q.op === 'slice') { // one piece
      let at = frames.get(key()); if (!at) { const v = await volume(q, 8); at = { c: v.centre, r: v.radius }; frames.set(key(), at) } const d = await slice(q, into(q.cuts, at), q.detail ?? DETAIL); if (d.piece.empty) return send(q.id, { empty: true }); const m = pack(d, at)
      send(q.id, { mesh: m, centre: d.piece.centre.map((x, i) => (x - at.c[i]) / at.r), ms: performance.now() - t0 }, wires(m))
    } else if (q.op === 'warm') { await slice(q, [[1, 0, 0, 1e3]], DETAIL); send(q.id, { ms: performance.now() - t0 }) }
  }
  self.onmessage = ({ data: q }) => { answer(q).catch(e => { console.error(e); send(q.id, { failed: true }) }) }
  self.postMessage({ ready: true })
}
