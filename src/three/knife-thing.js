// A thing from the pantry, laid on the board: turned so the knife crosses its length, sized to the board, and cut into true slices by the engine that
// grew it, a slice ahead of the hand. grow(job) is one job of src/parts/harvest-call.js, best in a worker; everything here is in the board's own frame.
import * as THREE from 'three/webgpu'
import { lieOf } from '../knife/slices.js'
const { min, max, abs, hypot, round } = Math

/** Mesh data -> geometry on the board. to: the way there. at: planes x = ... whose faces are fresh. parts: which of solid, thin and glass it has. */
function geometryOf(d, to, at) {
  const n = d.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), F = new Float32Array(n), { x, y, z, k, o } = to, p = d.position, q = d.normal; let top = 0, low = 9, left = 9, right = -9
  for (let i = 0; i < n; i++) { const a = i * 3; for (const [c, r] of [[0, x], [1, y], [2, z]]) { P[a + c] = (r[0] * p[a] + r[1] * p[a + 1] + r[2] * p[a + 2]) * k + o[c]; N[a + c] = r[0] * q[a] + r[1] * q[a + 1] + r[2] * q[a + 2] } }
  const used = new Uint8Array(n), I = d.index; for (let t = 0; t < I.length; t += 3) if (I[t] !== I[t + 1] && I[t + 1] !== I[t + 2] && I[t] !== I[t + 2]) used[I[t]] = used[I[t + 1]] = used[I[t + 2]] = 1 // not the empty triangle that ties a mesh to its foot
  for (let i = 0; i < n; i++) { if (!used[i]) continue; const a = i * 3; left = min(left, P[a]); right = max(right, P[a]); low = min(low, P[a + 1]); for (const w of at) if (abs(P[a] - w) < 0.012) { if (abs(N[a]) > 0.55) F[i] = 1; top = max(top, P[a + 1]) } }
  // It comes to rest on its body, not on a few hairs or a stalk that reach further down: those give way.
  if (at.length) { const S = 64, area = new Float32Array(S), tall = Math.max(top, low + 0.01) - low; let all = 0; for (let t = 0; t < (d.solidCount ?? I.length); t += 3) { const [i, j, k] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2], s = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), b = min(S - 1, max(0, Math.floor(((P[i + 1] + P[j + 1] + P[k + 1]) / 3 - low) / tall * S))); area[b] += s; all += s } let b = 0, sum = area[0]; while (b < S / 2 && sum < all * 0.035) sum += area[++b]; const body = low + b / S * tall; if (body - low > 0.06) low = body }
  const g = new THREE.BufferGeometry(), a = (name, v, s, norm) => g.setAttribute(name, new THREE.BufferAttribute(v, s, norm)); a('position', P, 3); a('normal', N, 3); a('face', F, 1); a('ink', d.ink, 4, true); a('glow', d.glow, 4, true); a('skin', d.skin, 4, true); g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const s = d.solidCount ?? d.index.length, t = d.thinCount ?? 0, c = d.glassCount ?? 0; if (s) g.addGroup(0, s, 0); if (t) g.addGroup(s, t, 1); if (c) g.addGroup(s + t, c, 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 4); return Object.assign(g, { top, low, left, right, triangles: d.index.length / 3 })
}

/**
 * layThing(item, { grow, slice, detail, budget }) -> promise of { half, high, deep, places: [x of every cut, right to left], ends: [right end of every slice], uncut, topAt(x), deepAt(x), pair(k), shards(k, n, rng), dispose }
 * budget: triangles the board may hold in all, what is left of the thing and as many slices as lie about at once (lying). What is finer than its share is simplified as it is cut.
 * pair(k): what is left of the k-th cut and the slice it frees. Asked for ahead and kept until taken.
 */
export async function layThing(item, { grow, slice = 0.2, detail = 0.2, budget = Infinity, lying = 5, rng = Math.random } = {}) {
  const REST = round(budget * 0.4), d = await grow({ item, cuts: [], detail, most: round(budget * 0.72) }), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const i of d.index) for (let c = 0; c < 3; c++) { const v = d.position[i * 3 + c]; lo[c] = min(lo[c], v); hi[c] = max(hi[c], v) }
  const e = hi.map((v, i) => v - lo[i]), { x, y, z } = lieOf(e) // a long one lies down, its crown to the knife
  const along = r => { const a = r.map((v, i) => v * (v > 0 ? lo[i] : hi[i])).reduce((s, v) => s + v, 0), b = r.map((v, i) => v * (v > 0 ? hi[i] : lo[i])).reduce((s, v) => s + v, 0); return [a, b] }, X = along(x), Y = along(y), Z = along(z), size = r => max(1e-6, r[1] - r[0]), k = min(2.7 / size(X), 1.14 / size(Y), 1.5 / size(Z)), to = { x, y, z, k, o: [-(X[0] + X[1]) / 2 * k, -Y[0] * k, -(Z[0] + Z[1]) / 2 * k] }
  const half = size(X) * k / 2, high = size(Y) * k, deep = size(Z) * k, uncut = geometryOf(d, to, [])
  // How tall and how deep it is all along: leaves and stalks do not count, the knife goes through them.
  const B = 48, tall = new Float32Array(B), far = new Float32Array(B), P = uncut.attributes.position.array, solid = d.solidCount ?? d.index.length, thin = solid + (d.thinCount ?? 0); for (let i = 0; i < d.index.length; i++) { if (i >= solid && i < thin) continue; const v = d.index[i] * 3, b = min(B - 1, max(0, Math.floor((P[v] + half) / (2 * half) * B))); tall[b] = max(tall[b], P[v + 1]); far[b] = max(far[b], abs(P[v + 2])) }
  const read = (T, at) => { const b = min(B - 1, max(0, Math.floor((at + half) / (2 * half) * B))); return max(T[b], T[max(0, b - 1)] * 0.9, T[min(B - 1, b + 1)] * 0.9) }
  // Where the knife goes: a cap first, which shows the inside, then slices as thick as its way says, and it stops before the other end, or where only a stalk is left.
  const cap = min(half * 0.5, 0.45, max(slice * 1.05, half * 0.36)), most = Math.max(...tall), thick = tall.map((v, i) => v * far[i]), full = Math.max(...thick), stalk = x => x < 0 && read(thick, x) < full * 0.42, ok = x => x > -half + max(slice * 0.8, half * 0.3) && !stalk(x); let b = B - 1; while (b > B / 2 && tall[b] < most * 0.32) b--; const places = [min(half - cap, (b + 1) / B * 2 * half - half - slice * 0.7)], ends = [half]; const onward = by => { while (ok(places.at(-1) - by) && places.length < 14) { ends.push(places.at(-1)); places.push(places.at(-1) - by * (0.92 + 0.16 * rng())) } }; onward(slice); let least = 0; while (ok(least - 0.02)) least -= 0.02 // as far as a hand may slide it
  const SLICE = round(budget * 0.54 / max(lying, places.length * 0.6)) // all of them are shown again at the end
  /** A plane of the board, n.p >= w, in the item's own metres. */
  const plane = ([a, b, c], w) => { const n = [0, 1, 2].map(i => x[i] * a + y[i] * b + z[i] * c); return [...n, (w - (a * to.o[0] + b * to.o[1] + c * to.o[2])) / k] }, right = w => plane([1, 0, 0], w), left = w => plane([-1, 0, 0], -w), made = new Map(); let gone = false
  const slab = i => i ? [right(places[i]), left(ends[i])] : [right(places[0])]
  const pair = i => { if (i < 0 || i >= places.length) return null; if (!made.has(i)) made.set(i, Promise.all([[[left(places[i])], REST], [slab(i), SLICE]].map(([cuts, most]) => grow({ item, cuts, detail, most }))).then(([a, b]) => gone ? null : { rest: geometryOf(a, to, [places[i]]), slice: geometryOf(b, to, i ? [places[i], ends[i]] : [places[i]]), empty: a.piece?.empty || !b.index.length })); return made.get(i) }
  /** The i-th slice in n pieces, broken along the board's x: nearest-point cells, each a true solid with its inside. */
  const shards = async (i, n) => {
    const at = places[i], H = read(tall, at), D = read(far, at), seeds = []; for (let j = 0; j < n * 40 && seeds.length < n; j++) { const s = [H * (0.12 + 0.76 * rng()), D * (1.5 * rng() - 0.75)]; if (seeds.every(q => hypot(q[0] - s[0], q[1] - s[1]) > 0.95 * Math.sqrt(H * D * 2 / n) * (1 - j / n / 40))) seeds.push(s) }
    const all = await Promise.all(seeds.map(s => grow({ item, detail, most: round(SLICE / n), cuts: [...slab(i), ...seeds.filter(q => q !== s).map(q => { const b = s[0] - q[0], c = s[1] - q[1], l = hypot(b, c); return plane([0, b / l, c / l], (b * (s[0] + q[0]) + c * (s[1] + q[1])) / 2 / l) })] }))); if (gone) return []
    return all.map((d, j) => d.piece?.empty ? null : { geometry: geometryOf(d, to, [at, ends[i]]), at: seeds[j] }).filter(Boolean)
  }
  /** Another place for the i-th cut; what comes after it follows on, as thick as before. What was cut ahead is thrown away. */
  const move = (i, at) => { for (const [k, p] of made) if (k >= i) { made.delete(k); Promise.resolve(p).then(q => { q?.rest.dispose(); q?.slice.dispose() }, () => {}) } places.length = i; ends.length = i + 1; places.push(at); onward(slice) }
  return { item, least, move, piece: d.piece, axis: 'xyz'[x.indexOf(1)], /** A place on the board as metres of the item, for a tale of the cuts (src/knife/slices.js). */ told: w => (w - to.o[0]) / k, half, high, deep, places, ends, uncut, scale: k, topAt: at => read(tall, at), deepAt: at => read(far, at) * 2, pair, shards, take: i => made.delete(i), triangles: uncut.triangles, dispose() { gone = true; for (const p of made.values()) Promise.resolve(p).then(q => { q?.rest.dispose(); q?.slice.dispose() }, () => {}); made.clear() } }
}
