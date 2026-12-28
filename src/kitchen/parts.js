// A grown dish taken apart: what a page needs of the kitchen when a worker does the cooking. Imports nothing.
/** The parts of a grown dish as mesh data of their own, sharing its numbers. */
export function dishParts(d) {
  const cut = (a, k, f, t) => a.subarray(f * k, t * k), ends = [0, d.solidCount, d.solidCount + (d.thinCount ?? 0), d.index.length]
  return d.parts.map(p => { const lists = [0, 1, 2].map(j => { const out = []; for (let t = ends[j]; t < ends[j + 1]; t += 3) if (d.index[t] >= p.from && d.index[t] < p.to) out.push(d.index[t] - p.from, d.index[t + 1] - p.from, d.index[t + 2] - p.from); return out }), n = p.to - p.from, o = { ...d, count: n, parts: undefined, part: p }
    for (const k in d) if (ArrayBuffer.isView(d[k]) && k !== 'index' && d[k].length % d.count === 0) o[k] = cut(d[k], d[k].length / d.count, p.from, p.to)
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { const v = o.position[i], k = i % 3; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
    return Object.assign(o, { min: lo, max: hi, solidCount: lists[0].length, thinCount: lists[1].length, glassCount: lists[2].length, index: Uint32Array.from(lists.flat()), triangles: lists.flat().length / 3 }) })
}
