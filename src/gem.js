// What a crystal remembers of how it was cut, so the graphics card can look into it: three-free, made once when a stone goes on screen.
// facets() in src/parts/geology-kit.js notes every crystal of a stone in mesh.gems: which vertices are its own, its frame, its size and
// its outline; mesh.rims says how near each vertex is to the edge of its facet. Everything here is worked out from those.

/** Longest crystal, in half-widths, and widest half-width across, that the packed numbers can hold. */
export const LONG = 96, WIDE = 8
/** The outline of a crystal from its faces: half-widths across (hx, hz), its foot and top (y0, y1), and whether it has six sides. */
export function outlineOf(faces) {
  let hx = 0, hz = 0, y0 = 1e9, y1 = -1e9, h = [0, 0, 0], sides = 0
  for (const f of faces) { if (f.tag === 'side' && Math.abs(f.n[1]) < 0.5) sides++; for (const [x, y, z] of f.pts) { hx = Math.max(hx, Math.abs(x)); hz = Math.max(hz, Math.abs(z)); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; h[k] = Math.max(h[k], Math.abs(x * Math.cos(a) + z * Math.sin(a))) } } }
  const six = sides === 6 && Math.max(...h) / Math.max(1e-6, Math.min(...h)) < 1.35; return { hx: six ? (h[0] + h[1] + h[2]) / 3 : hx, hz: six ? (h[0] + h[1] + h[2]) / 3 : hz, y0, y1, six }
}
/**
 * gemBuffers(d) -> null, or what a mesh needs to be drawn as stone:
 *   data   Int16Array, eight a vertex: place in its crystal x y z / LONG, rim 0..1;  hx / WIDE, hz / WIDE, y1 / LONG, code
 *          code: 0 not a crystal; else ± (0.25 + six sides 0.5 + 0.25 * its own number), below 0 where it is the same above and below its middle
 *   index, groups   the triangles again, solid ones first, crystals (glass ones too: they are drawn solid) in a list of their own
 */
export function gemBuffers(d) {
  const G = d.gems, n = d.count; if (!G || d.rims?.length !== n) return null
  const out = new Int16Array(n * 8), P = d.position, q = x => Math.max(-32767, Math.min(32767, Math.round(x * 32767))), own = new Uint8Array(n)
  for (const g of G) {
    const k = 1 / g.size, mid = g.y0 < -0.35 * g.y1, six = g.six ? 0.5 : 0, code = (mid ? -1 : 1) * (0.25 + six + 0.24 * g.own)
    for (let i = g.from; i < g.to; i++) {
      const x = P[i * 3] - g.o[0], y = P[i * 3 + 1] - g.o[1], z = P[i * 3 + 2] - g.o[2], j = i * 8, at = v => (x * v[0] + y * v[1] + z * v[2]) * k; own[i] = 1
      out[j] = q(at(g.x) / LONG); out[j + 1] = q((at(g.y) - (mid ? 0 : g.y0)) / LONG); out[j + 2] = q(at(g.z) / LONG); out[j + 3] = q(d.rims[i] / 255); out[j + 4] = q(g.hx / WIDE); out[j + 5] = q(g.hz / WIDE); out[j + 6] = q((mid ? g.y1 : g.y1 - g.y0) / LONG); out[j + 7] = q(code)
    }
  }
  const I = d.index, a = d.solidCount, b = a + d.thinCount, plain = [], gem = [], glass = []; for (let t = 0; t < I.length; t += 3) { if (t >= a && t < b) continue; (own[I[t]] ? gem : t < a ? plain : glass).push(I[t], I[t + 1], I[t + 2]) }
  const index = new Uint32Array(I.length); index.set(plain); index.set(gem, plain.length); index.set(I.subarray(a, b), plain.length + gem.length); index.set(glass, plain.length + gem.length + b - a)
  let at = 0; const groups = []; for (const [count, name] of [[plain.length, 0], [gem.length, 'gem'], [b - a, 1], [glass.length, 2]]) { if (count) groups.push([at, count, name]); at += count }
  return { data: out, index, groups }
}
