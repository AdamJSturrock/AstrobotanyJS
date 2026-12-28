// The youth of a plant: its own mesh, folded small enough to lie in its seed, and every moment from there to the grown plant.
// Nothing is swapped and nothing fades: the vertices that come out of the crack are the ones that stand there at the end.
//
//   youngOf(d)            -> bones worked out once from the finished mesh d, in plain typed arrays, so a worker can send them along
//   growYoung(d, y, o)    -> writes positions, normals and colours for one moment. At the end every byte is the plant's own again
//
// Families build their bodies in too many ways for their pivots to tell where they grew, so the bones are read from the surface
// itself: how far each point is from the foot, walking over the skin. Points as far along one branch make a ring, rings make a chain,
// chains branch as the plant does. A piece that only touches another (a leaf, a petal, a bead) hangs from the spot it touches.
import { riseFlags, ROLE, rootless } from '../motion.js'
import { FAMILIES } from '../families/registry.js'
import { later, rootOf } from '../families/editions.js'

const { min, max, sqrt, exp, sin, cos, hypot, floor, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t

/**
 * How a kind of plant comes up. bend: how far (radians) a shoot is coiled before it opens; hug: how close young parts lie to their stem;
 * window: how much of the plant grows at once; low, slim: length and girth of what is still folded, as shares; head: size of a folded flower.
 * roots: what goes down first ('tap' a root that drinks, 'web' white threads over the soil, 'hold' stubby holdfasts, 'none').
 */
export const ROUTES = {
  shoot: { bend: 2.1, hug: 0.8, window: 0.5, low: 0.045, slim: 0.2, head: 0.5, roots: 'tap' },
  frond: { bend: 5.2, hug: 0.55, window: 0.4, low: 0.07, slim: 0.24, head: 0.3, roots: 'tap' },
  pin: { bend: 0.7, hug: 0.75, window: 0.5, low: 0.1, slim: 0.42, head: 0.3, roots: 'web' }, // fungi: threads first, then pins
  polyp: { bend: 0.5, hug: 0.5, window: 0.5, low: 0.08, slim: 0.4, head: 0.4, roots: 'hold' }, // corals and their like: a knob that branches
  lift: { bend: 0.6, hug: 0.6, window: 0.7, low: 0.2, slim: 0.35, head: 0.45, roots: 'hold' }, // floaters: a bud that lets go
  crystal: { bend: 0, hug: 0, window: 0.55, low: 0.08, slim: 0.24, head: 0.1, roots: 'none' }, // stone: point by point, each out of the last
  drop: { bend: 0.25, hug: 0.2, window: 0.75, low: 0.22, slim: 0.4, head: 0.45, roots: 'hold' }, // goo: a drop that swells
}
/** Second editions (src/families/editions.js) that come up another way than their name or home says, because of how they are drawn now. */
const AGAIN = {
  caltrop: 'drop', // a heavy burr on runners that end in burrs: uncoiling like a fern, those were flung about like flails
  foambush: 'drop', physoapcluster: 'drop', kinxklein: 'drop', // foam, soap and blown glass swell; they never were rolled up
}
/** Which of them a plant takes, by where it lives, what it is made of and whether it stands on anything. */
export function routeOf(genome, floats = false) {
  const f = FAMILIES.get(genome.family), g = genome.genes ?? {}, h = f?.habitat, s = `${f?.id} ${f?.name} ${f?.echo ?? ''}`.toLowerCase()
  if (later(genome) && AGAIN[rootOf(genome.family)]) return AGAIN[rootOf(genome.family)]
  if (h === 'stone' || g.crystal > 0.6 || /crystal|geode|quartz|mineral|obelisk/.test(s)) return 'crystal'
  if (floats || h === 'adrift' || rootless(g)) return 'lift'
  if (h === 'rot' || /mushroom|fung|toadstool|mycel|morel/.test(s)) return 'pin'
  if (/slime|goo|jelly|blob|ooze/.test(s)) return 'drop'
  if (h === 'reef') return 'polyp'
  return /fern|frond|cycad|fiddle|bracken|spiral|tendril|vine/.test(s) ? 'frond' : 'shoot'
}

/** A small heap of numbers by key, for walking the skin in order. */
function walker() {
  let K = new Float64Array(1024), V = new Int32Array(1024), n = 0
  return {
    get n() { return n },
    push(k, v) { if (n === K.length) { const a = new Float64Array(n * 2), b = new Int32Array(n * 2); a.set(K); b.set(V); K = a; V = b } let i = n++; while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p } K[i] = k; V[i] = v },
    pop() { const v = V[0], k = K[--n], w = V[n]; let i = 0; while (true) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c } K[i] = k; V[i] = w; return v },
  }
}

/** Bones for mesh data d. Tens of ms for a light plant, a few hundred for a heavy one: do it in the worker that grew it. */
export function youngOf(d) {
  const N = d.count, P = d.position, I = d.index, size = max(d.max[0] - d.min[0], d.max[1] - d.min[1], d.max[2] - d.min[2]) || 1, lowest = d.min[1], floats = lowest > d.height * 0.03, H = max(1e-6, d.max[1])
  // Points that share a place are one point: seams and hard edges must not come apart.
  const weld = new Int32Array(N), at = new Map(), first = [], cell = size * 1.5e-5
  for (let i = 0; i < N; i++) { const k = (Math.round((P[i * 3] - d.min[0]) / cell) * 131072 + Math.round((P[i * 3 + 1] - d.min[1]) / cell)) * 131072 + Math.round((P[i * 3 + 2] - d.min[2]) / cell); let w = at.get(k); if (w === undefined) { w = first.length; at.set(k, w); first.push(i) } weld[i] = w }
  at.clear(); const n = first.length, X = new Float32Array(n * 3), birth = new Float32Array(n), role = new Uint8Array(n), part = new Uint8Array(n)
  for (let w = 0; w < n; w++) { const i = first[w], f = riseFlags(d.rise?.[i * 4 + 3] ?? 0); X[w * 3] = P[i * 3]; X[w * 3 + 1] = P[i * 3 + 1]; X[w * 3 + 2] = P[i * 3 + 2]; birth[w] = f.birth; role[w] = f.role; part[w] = d.root[i * 4 + 3] > 0 ? 1 : 0 }
  const falls = new Uint8Array(N); let falling = 0; for (let i = 0; i < N; i++) if (role[weld[i]] === ROLE.FALL) falls[i] = falling = 1 // loose leaves on the ground: they come when there is a crown to shed them
  // Neighbours over the skin.
  const deg = new Int32Array(n + 1), each = f => { for (let t = 0; t < I.length; t += 3) { const a = weld[I[t]], b = weld[I[t + 1]], c = weld[I[t + 2]]; if (a !== b) f(a, b); if (b !== c) f(b, c); if (c !== a) f(c, a) } }
  const boss = Int32Array.from({ length: n }, (_, i) => i), find = i => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i }
  each((a, b) => { deg[a]++; deg[b]++; const p = find(a), q = find(b); if (p !== q) boss[q] = p }); const start = new Int32Array(n + 1); for (let i = 0; i < n; i++) start[i + 1] = start[i] + deg[i]
  const near = new Int32Array(start[n]), fill = start.slice(); each((a, b) => { near[fill[a]++] = b; near[fill[b]++] = a })
  // Pieces: what hangs together. Each starts somewhere (its base) and all but the first few start on another piece.
  const pieceOf = new Int32Array(n), pieces = [], num = new Map()
  for (let w = 0; w < n; w++) { const b = find(w); let k = num.get(b); if (k === undefined) { k = pieces.length; num.set(b, k); pieces.push({ list: [], birth: 9, low: 1e9, first: w, tall: 0 }) } const q = pieces[k]; pieceOf[w] = k; q.list.push(w); q.birth = min(q.birth, birth[w]); q.low = min(q.low, X[w * 3 + 1]) }
  for (const q of pieces) q.root = role[q.first] === ROLE.ROOT ? 1 : 0, q.ground = q.birth <= 0.04 && q.low <= lowest + size * 0.025 && !part[q.first]
  if (!pieces.some(q => q.ground)) { let best = null; for (const q of pieces) if (!best || q.birth - best.birth < -1e-3 || Math.abs(q.birth - best.birth) < 1e-3 && q.list.length > best.list.length) best = q; best.ground = true }
  // One that stands on legs starts with the body they carry, not with one leg: the legs then grow down out of it.
  const feet = pieces.filter(q => q.ground), off = (q, low) => { let x = 0, z = 0, c = 0; for (const v of q.list) if (X[v * 3 + 1] <= low) { x += X[v * 3]; z += X[v * 3 + 2]; c++ } return hypot(x, z) / max(1, c) }
  if (feet.length && feet.every(q => off(q, q.low + size * 0.03) > size * 0.09)) {
    let best = null, top = -1e9; for (const q of pieces) { if (part[q.first] || q.root || q.birth > 0.3 || q.list.length < 24) continue; const s = Math.log(q.list.length) * 0.06 - off(q, 1e9) / size * 2 - max(0, q.low - lowest) / size * 0.5; if (s > top) { top = s; best = q } }
    if (best) { for (const q of feet) q.ground = false; best.ground = true }
  }
  for (const q of pieces) q.lead = q.ground ? off(q, q.low + size * 0.03) / size - Math.log(q.list.length) * 0.02 : 0 // the stoutest stem in the middle leads
  const order = pieces.map((_, i) => i).sort((a, b) => pieces[b].ground - pieces[a].ground || pieces[a].root - pieces[b].root || pieces[a].lead - pieces[b].lead || pieces[a].birth - pieces[b].birth || a - b), stands = new Uint8Array(pieces.length)
  // A grid to ask what is near a point.
  const G = 40, gs = size / G * 1.0001, gx = v => clamp(floor((X[v * 3] - d.min[0]) / gs), 0, G - 1), gy = v => clamp(floor((X[v * 3 + 1] - d.min[1]) / gs), 0, G - 1), gz = v => clamp(floor((X[v * 3 + 2] - d.min[2]) / gs), 0, G - 1), cs = new Int32Array(G * G * G + 1), where = new Int32Array(n)
  for (let w = 0; w < n; w++) { where[w] = (gx(w) * G + gy(w)) * G + gz(w); cs[where[w] + 1]++ } for (let i = 0; i < G * G * G; i++) cs[i + 1] += cs[i]; const cf = cs.slice(), inCell = new Int32Array(n); for (let w = 0; w < n; w++) inCell[cf[where[w]]++] = w
  const nearest = (w, most) => { let best = -1, bd = most * most; const x = gx(w), y = gy(w), z = gz(w); for (let r = 0; r < G; r++) { if ((r - 1) * gs > sqrt(bd)) break
    for (let i = max(0, x - r); i <= min(G - 1, x + r); i++) for (let j = max(0, y - r); j <= min(G - 1, y + r); j++) { const edge = i === x - r || i === x + r || j === y - r || j === y + r; for (let l = z - r; l <= z + r; l += edge ? 1 : max(1, 2 * r)) { if (l < 0 || l >= G) continue; const c = (i * G + j) * G + l; for (let q = cs[c]; q < cs[c + 1]; q++) { const v = inCell[q]; if (!stands[pieceOf[v]]) continue; const e = (X[v * 3] - X[w * 3]) ** 2 + (X[v * 3 + 1] - X[w * 3 + 1]) ** 2 + (X[v * 3 + 2] - X[w * 3 + 2]) ** 2; if (e < bd) { bd = e; best = v } } } }
    } return [best, sqrt(bd)] }
  const route = routeOf(d.genome, floats), rigid = route === 'crystal'
  const D = new Float32Array(n).fill(-1), local = new Float32Array(n), node = new Int32Array(n).fill(-1), up = new Int32Array(n).fill(-1), heap = walker(), bones = [], box = d.box / 32767 // bones: { p parent, p2, c middle, q joint, joint (starts a piece), D, piece, role, len }
  const pt = v => [X[v * 3], X[v * 3 + 1], X[v * 3 + 2]], away = (a, b) => hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2])
  // Puts piece k where it hangs from what already stands, if that is no further than most. False if it touches nothing yet.
  const seat = (k, most) => {
    const q = pieces[k], L = q.list; let base = []
    if (q.ground) { let top = q.low; for (const v of L) top = max(top, X[v * 3 + 1]); q.up = top - q.low > size * 0.14; const y = q.low + size * (q.up ? 0.035 : 0.012); for (const v of L) if (X[v * 3 + 1] <= y) base.push(v) }
    else { // the end that was born first; for a part, the end nearest its pivot
      const i = first[q.first] * 4, r = [d.root[i] * box, d.root[i + 1] * box, d.root[i + 2] * box]; if (part[q.first]) { let lo = 1e9, hi = 0; for (const v of L) { const e = hypot(X[v * 3] - r[0], X[v * 3 + 1] - r[1], X[v * 3 + 2] - r[2]); local[v] = e; lo = min(lo, e); hi = max(hi, e) } for (const v of L) if (local[v] <= lo + (hi - lo) * 0.06) base.push(v) }
      else for (const v of L) if (birth[v] <= q.birth + 0.004) base.push(v)
    }
    let own = -1, on = -1, gap = 1e9
    if (bones.length) { const step = max(1, floor(base.length / 14)); for (let i = 0; i < base.length; i += step) { const [v, e] = nearest(base[i], min(gap, most)); if (v >= 0 && e < gap) { gap = e; own = base[i]; on = v } } }
    // Born first at the wrong end, as some builders have it: then the end that touches is its base.
    if (bones.length && gap > size * 0.015) { const step = max(1, floor(L.length / 36)); let g2 = min(most, gap * 0.5), o2 = -1, w2 = -1; for (let i = 0; i < L.length; i += step) { const [v, e] = nearest(L[i], g2); if (v >= 0 && e < g2) { g2 = e; o2 = v; w2 = L[i] } } if (o2 >= 0) { gap = g2; on = o2; own = w2; base = [own] } }
    if (q.ground && on >= 0 && gap > size * 0.03) on = -1 // stands by itself; one that touches what stood there first grew out of it
    if (on < 0 && !q.ground && most < 1e9) return false
    if (on < 0) { // it starts on the ground, at the middle of its foot
      const m = [0, 1, 2].map(j => base.reduce((s, v) => s + X[v * 3 + j], 0) / base.length); let e = 1e18; for (const v of base) { const l = hypot(X[v * 3] - m[0], X[v * 3 + 1] - m[1], X[v * 3 + 2] - m[2]); if (l < e) { e = l; own = v } } gap = 0
    }
    stands[k] = 1
    if (on >= 0 && base.length > 1) { let wide = 0; for (let i = 0; i < L.length; i += max(1, floor(L.length / 60))) wide = max(wide, away(own, L[i])); base = base.filter(v => away(own, v) < wide * 0.2) } // one end, not both
    if (!base.length || base.length > L.length * 0.3 && L.length > 12 && !(q.ground && q.up)) base = [own]; q.on = on; q.loose = on >= 0 && gap > size * 0.05 ? 1 : 0
    // How far each of its points is from its base, over the skin.
    if (on >= 0) q.ground = false; const d0 = on >= 0 ? D[on] + gap : q.ground ? hypot(X[own * 3], X[own * 3 + 2]) * 0.8 : hypot(...pt(own)); let far = 0
    for (const v of L) local[v] = 1e18; for (const v of base) { local[v] = 0; heap.push(0, v) }
    while (heap.n) { const v = heap.pop(); if (D[v] >= 0) continue; const l = local[v]; D[v] = d0 + l; far = max(far, l); for (let e = start[v]; e < start[v + 1]; e++) { const w = near[e]; if (D[w] >= 0) continue; const m = l + away(v, w); if (m < local[w]) { local[w] = m; heap.push(m, w) } } }
    // Rings: equal steps along it, each ring one connected patch.
    const levels = clamp(Math.round(far / (size * 0.032)), 1, 44), leafy = part[q.first] && far > size * 0.03, K = L.length < 9 || rigid ? 1 : max(levels, leafy ? 4 : 1), step = max(1e-9, far / K * 1.00001), lv = v => floor(local[v] / step); q.from = bones.length; q.step = step; q.far = far
    for (const v of L) boss[v] = v; for (const v of L) for (let e = start[v]; e < start[v + 1]; e++) { const w = near[e]; if (w > v && lv(w) === lv(v)) { const a = find(v), b = find(w); if (a !== b) boss[b] = a } }
    if (q.ground && q.up) { let a = -1; for (const v of L) if (!lv(v)) { if (a < 0) a = find(v); else boss[find(v)] = a } } // a foot with toes is one ring
    const mid = q.ground && on < 0 ? base.reduce((s, v) => { const p = pt(v); return [s[0] + p[0] / base.length, s[1] + p[1] / base.length, s[2] + p[2] / base.length] }, [0, 0, 0]) : on >= 0 ? pt(on) : pt(own)
    L.sort((a, b) => local[a] - local[b])
    for (const v of L) { const b = find(v); if (node[b] < 0) { node[b] = bones.length; bones.push({ p: -1, p2: -1, c: [0, 0, 0], q: mid, joint: 0, D: 0, piece: k, role: role[v], part: part[v], n: 0, votes: new Map(), level: lv(v) }) } const B = bones[node[v] = node[b]]; B.n++; B.D += D[v]; for (let j = 0; j < 3; j++) B.c[j] += X[v * 3 + j] }
    for (const v of L) { let best = -1, top = local[v]; for (let e = start[v]; e < start[v + 1]; e++) { const w = near[e]; if (local[w] > top) { top = local[w]; best = w } if (node[w] !== node[v] && lv(w) < lv(v)) { const V = bones[node[v]].votes; V.set(node[w], (V.get(node[w]) ?? 0) + 1) } } up[v] = best }
    for (let b = q.from; b < bones.length; b++) { const B = bones[b]; for (let j = 0; j < 3; j++) B.c[j] /= B.n; B.D /= B.n; const v = [...B.votes].sort((x, y) => y[1] - x[1]); B.votes = null; if (v.length) { B.p = v[0][0]; if (v.length > 1) B.p2 = v[1][0] } else { B.joint = 1; B.p = on >= 0 ? node[on] : -1 } }
    return true
  }
  // In the order they were born, but nothing before what it hangs from: what touches nothing yet waits for the next round.
  let left = order; for (const most of [0.012, 0.03, 0.07, 0.16, 1e9]) while (left.length) { const wait = left.filter(k => !seat(k, most < 1 ? most * size : most)), moved = wait.length < left.length; left = wait; if (!moved) break }
  // Parents always come first in the list: a ring's parent has a lower level, a piece is seated after what it hangs from.
  const M = bones.length, y = { n: M, parent: new Int32Array(M), other: new Int32Array(M), joint: new Uint8Array(M), mid: new Float32Array(M * 3), hinge: new Float32Array(M * 3), dir: new Float32Array(M * 3), axis: new Float32Array(M * 3), fold: new Float32Array(M), lean: new Float32Array(M * 3), seatB: new Int32Array(M).fill(-1), seatW: new Float32Array(M).fill(1), hug: new Float32Array(M), birth: new Float32Array(M), kind: new Uint8Array(M), loose: new Uint8Array(M), a: new Uint32Array(N), b: new Uint32Array(N), w: new Float32Array(N), floats, low: floats ? lowest : 0, size }
  y.falls = falling ? falls : null; const most = pieces.reduce((m, q) => max(m, q.far), 1e-9); let far = 1e-9; for (const B of bones) if (B.role !== ROLE.FALL) far = max(far, B.D); const unit = (v, or) => { const l = hypot(...v); return l > 1e-9 ? v.map(x => x / l) : or }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], turn = (d.genome.seed * 0.618 || 0) % 1 * 6.283, over = [cos(turn), 0, sin(turn)]
  for (let i = 0; i < M; i++) {
    // A foot is broad and flat: which way its first rings run is told by the ring above them.
    const B = bones[i], q = pieces[B.piece], p = bones[B.p], from = B.joint || B.level < 2 ? B.q : p.c; let past = B; if (B.level < 2) for (let k = q.from; k < M && bones[k].piece === B.piece; k++) if (bones[k].level === 2) { past = bones[k]; break }
    const dir = unit([0, 1, 2].map(k => past.c[k] - from[k]), p ? p.dir : [0, 1, 0]); B.dir = dir
    if (!q.axis) { // one hinge line for a whole piece, so it coils like a spring and not like a knot. The further from the trunk, the less it folds
      const L = q.list, tip = pt(L[L.length - 1]), whole = unit([0, 1, 2].map(k => tip[k] - B.q[k]), dir), along = p ? p.dir : [0, 1, 0], c = cross(whole, along), l = hypot(...c); q.axis = l > 0.12 ? c.map(x => x / l) : over; q.deep = p ? (pieces[p.piece].deep ?? 0) + 1 : 0; q.hug = p && l > 0.05 ? min(1.7, Math.atan2(l, whole[0] * along[0] + whole[1] * along[1] + whole[2] * along[2])) / (0.6 + 0.4 * q.deep) : 0; q.lean = l > 1e-6 ? c.map(x => x / l) : over
    }
    // kind 0 stem, 1 leaf or other part, 2 flower or fruit, 3 root
    y.kind[i] = B.piece === order[0] ? 0 : B.role === ROLE.ROOT ? 3 : B.role === ROLE.FLOWER || B.role === ROLE.FRUIT || B.role === ROLE.SPORE ? 2 : B.part ? 1 : 0
    let b = min(1, B.D / far); if (y.kind[i] === 2) b = min(1, b + (B.role === ROLE.FLOWER ? 0.02 : 0.1)); if (y.kind[i] === 3) b = min(1, b + 0.12); if (rigid) b = (1 - q.far / most) * 0.8 + b * 0.2; if (q.loose) { b = max(b, 0.75); y.loose[i] = 1 } if (p) b = max(b, y.birth[B.p])
    y.parent[i] = B.p; y.other[i] = B.p2; y.joint[i] = B.joint; y.birth[i] = b; y.fold[i] = B.joint ? 0 : B.part ? q.step / q.far * 0.42 : q.step / far; y.hug[i] = B.joint ? q.hug : 0
    y.mid.set(B.c, i * 3); y.hinge.set(B.q, i * 3); y.dir.set(dir, i * 3); y.axis.set(q.axis, i * 3); y.lean.set(q.lean, i * 3)
  }
  // Each point follows its own ring and, towards the next one, that ring too.
  const next = new Int32Array(n).fill(-1); for (const q of pieces) for (let i = q.list.length - 1; i >= 0; i--) { const v = q.list[i], u = up[v]; if (u >= 0) next[v] = node[u] !== node[v] ? node[u] : next[u] }
  for (let i = 0; i < N; i++) { const v = weld[i], q = pieces[pieceOf[v]], f = local[v] / q.step % 1, a = node[v]; let b = a, w = 1; if (f < 0.5) { if (!bones[a].joint) { b = bones[a].p; w = 0.5 + f } } else if (next[v] >= 0) { b = next[v]; w = 1.5 - f } y.a[i] = a; y.b[i] = b; y.w[i] = w }
  for (const q of pieces) if (q.on >= 0) { const i = first[q.on]; for (let b = q.from; b < M && bones[b].piece === pieceOf[q.list[0]]; b++) if (y.joint[b]) { y.parent[b] = y.a[i]; y.seatB[b] = y.b[i]; y.seatW[b] = y.w[i] } }
  // Where two ways round meet: a net or a ring, which must not coil or it would tear. Neighbours that part only a step below do not count.
  const climb = (i, k) => { while (k-- && i >= 0 && !bones[i].joint) i = bones[i].p; return i }; let loops = 0; for (const B of bones) if (B.p2 >= 0) { const a = [0, 1, 2, 3, 4].map(k => climb(B.p, k)), b = [0, 1, 2, 3, 4].map(k => climb(B.p2, k)); if (!a.some(v => b.includes(v))) loops++; else if (bones[B.p2].D > bones[B.p].D - 1e-9) y.other[bones.indexOf(B)] = -1 }
  y.loops = loops / M; y.route = route; y.lo = [1e9, 1e9, 1e9]; y.hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < N; i++) if (!falls[i]) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < y.lo[k]) y.lo[k] = v; if (v > y.hi[k]) y.hi[k] = v } // without its fallen leaves, which are not there while it grows
  y.full = reachOf(y.lo, y.hi, floats)
  return y
}

/** How much room a plant needs in the picture: its height, or its width if it lies low, or its depth if most of it is under ground. */
const reachOf = (lo, hi, floats) => max(hi[1] - (floats ? lo[1] : 0), floats ? 0 : lo[1] * -0.6, max(hi[0] - lo[0], hi[2] - lo[2]) * 0.6, 1e-6)
/** Out, a little past, and back: 0 at 0 and 1 at 1, still at both ends. */
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - ss(0, 1, t)) * cos(t * 2.5)
/** Growth comes in pulses, never backwards. */
const pulse = (u, n = 7) => u + 0.28 * sin(2 * PI * n * u) / (-2 * PI * n)

/**
 * The plan of a life. t as createGermination takes it: the shoot starts at 0.34, the seedling stands at 1, the plant is grown at 2.
 * S: the seed's size. -> { u how far along, way the same as sizes go (by equal shares, not equal metres), g how much of the plant is there, reach: how tall (or wide) it stands in metres, live: how much of
 * its own life (breath, beat, drifting) has woken, rise: how far a floater has let go, hue: how much of its colour is in, fine: how much of its fine grain, sunk: how deep in the shell its foot still is }
 */
export function planOf(t, S, full) {
  const u = clamp((t - 0.34) / 1.66), v = pulse(u), g = u >= 1 ? 1 : 1 - (1 - v) ** 1.32, small = S * 0.4, k = u < 1 ? 1 - (1 - u) ** 1.35 : 1, way = mix(u, k, 0.75), out = ss(0, 0.2, u) + 1e-4
  return { u, g, way, reach: u >= 1 ? full : Math.exp(mix(Math.log(small), Math.log(full), way)) * out, live: ss(0.78, 1, u), rise: ss(0.42, 0.85, u), hue: ss(0.22, 0.62, u), fine: ss(0.35, 0.95, u), sunk: S * 0.24 * (1 - ss(0.1, 0.45, u)) }
}

/**
 * One moment of a youth. d the grown plant's mesh data, y its bones, plan from planOf(). out: { position, normal, ink, glow, skin, stride }
 * to write to (stride 4 for arrays of their own, 12 when the three colours share one). -> { scale, at } for the mesh.
 */
export function growYoung(d, y, plan, out, time = 0) {
  const { g, u } = plan, N = d.count, P = d.position, Q = d.normal, st = out.stride ?? 4, O = out.position, V = out.normal
  if (u >= 1) { O.set(P); V.set(Q); for (const k of ['ink', 'glow', 'skin']) { const A = d[k], B = out[k]; if (st === 4) B.set(A); else for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) B[i * st + c] = A[i * 4 + c] } if (out.root && d.hyper) for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) { out.root[i * out.wide + c] = d.root[i * 4 + c]; out.hyper[i * out.wide + c] = d.hyper[i * 4 + c] } return { scale: 1, at: [0, 0, 0], top: y.hi[1], across: 2 * max(y.hi[0], -y.lo[0], y.hi[2], -y.lo[2]) } }
  const R = ROUTES[y.route], n = y.n, w = R.window, bend = R.bend * (y.loops > 0.03 ? 0.2 : 1), leaf = min(1, R.bend / 2) * 5, T = y.T ??= new Float64Array(n * 3), M = y.M ??= new Float64Array(n * 9), K = y.K ??= new Float64Array(n * 9), J = y.J ??= new Float64Array(n * 9), ripe = y.ripe ??= new Float32Array(n), hue = y.hue ??= new Float32Array(n), lamp = y.lamp ??= new Float32Array(n), sizes = y.size2 ??= new Float32Array(n), flare = y.flare ??= new Float64Array(n * 3)
  const slender = 0.15 + 0.85 * ss(0, 1, g), big = 1 + 0.7 * (1 - g) ** 1.5, spread = y.route === 'crystal' ? R.low ** (1 - ss(0, 0.95, g)) : mix(R.low, 1, ss(0, 0.95, g)), front = u * 1.35 - 0.12, beam = (y.route === 'crystal' ? 0.4 : 0.75) * (1 - ss(0.36, 0.64, u)), flourish = 0.8 * ss(0.85, 0.92, u) * (1 - ss(0.93, 1, u)), run = (u - 0.74) * 8 - 0.2, last = 0.95 * ss(0.74, 0.78, u) * (1 - ss(0.9, 0.97, u)) // the finale: light runs up, then the heads take it and open
  for (let i = 0; i < n; i++) {
    const j = i * 3, m = i * 9, p = y.parent[i], b = y.birth[i], x = clamp((g - b * (1 - w)) / w), kind = y.kind[i], joint = y.joint[i], e = spring(x), soft = ss(0, 1, x)
    // How long and how thick this ring is now, against what it will be.
    let s, c; if (kind === 0 || kind === 3) { s = y.route === 'crystal' ? R.low ** (1 - e) : mix(R.low, 1, e); c = y.route === 'crystal' ? s * mix(0.7, 1, soft) : mix(R.slim, 1, soft) * slender } else { const o = ss(0.25, 1, x); s = mix(kind === 2 ? R.head : R.head * 0.4, 1, e) * big; c = s * mix(R.hug ? 0.55 : 0.3, 1, o); if (kind === 2 && R.hug) { const at = 0.82 + 0.06 * (i * 0.618 % 1), full = spring((u - at) / 0.12); s *= mix(0.88, 1, full); c *= mix(0.7, 1, full) } } // heads wait half shut for the finale
    if (y.loose[i]) { s *= soft; c *= soft; s += 1e-4; c += 1e-4 } // what hangs in the air by itself is not seen before it is due
    // Which way it faces: coiled along its length, and laid against its stem where it starts.
    const shut = (1 - soft) * cos(x * 2.3), an = joint ? y.hug[i] * R.hug * shut + (kind && x > 0 ? 0.09 * sin(time * 9 + i * 2.4) * x * (1 - x) * (1 - x) * 6 : 0) : y.fold[i] * (kind === 1 || kind === 2 ? leaf : bend) * shut, A = joint ? y.lean : y.axis, ax = A[j], ay = A[j + 1], az = A[j + 2], cs = cos(an), sn = sin(an), k = 1 - cs
    const r0 = cs + ax * ax * k, r1 = ax * ay * k - az * sn, r2 = ax * az * k + ay * sn, r3 = ay * ax * k + az * sn, r4 = cs + ay * ay * k, r5 = ay * az * k - ax * sn, r6 = az * ax * k - ay * sn, r7 = az * ay * k + ax * sn, r8 = cs + az * az * k
    const f = p * 9; if (p >= 0) for (let a = 0; a < 3; a++) { const h = J[f + a * 3], q = J[f + a * 3 + 1], l = J[f + a * 3 + 2]; J[m + a * 3] = h * r0 + q * r3 + l * r6; J[m + a * 3 + 1] = h * r1 + q * r4 + l * r7; J[m + a * 3 + 2] = h * r2 + q * r5 + l * r8 }
    else { J[m] = r0; J[m + 1] = r1; J[m + 2] = r2; J[m + 3] = r3; J[m + 4] = r4; J[m + 5] = r5; J[m + 6] = r6; J[m + 7] = r7; J[m + 8] = r8 }
    const dx = y.dir[j], dy = y.dir[j + 1], dz = y.dir[j + 2], l = s - c, ln = c / s - 1
    for (let a = 0; a < 3; a++) { const h = J[m + a * 3], q = J[m + a * 3 + 1], z = J[m + a * 3 + 2], o = h * dx + q * dy + z * dz; M[m + a * 3] = h * c + o * l * dx; M[m + a * 3 + 1] = q * c + o * l * dy; M[m + a * 3 + 2] = z * c + o * l * dz; K[m + a * 3] = h + o * ln * dx; K[m + a * 3 + 1] = q + o * ln * dy; K[m + a * 3 + 2] = z + o * ln * dz }
    // A ring thicker or thinner than the last tilts the skin between them: its light must follow that slope.
    const thick = joint || p < 0 ? 0 : (c - sizes[p]) / (hypot(y.mid[j] - y.mid[p * 3], y.mid[j + 1] - y.mid[p * 3 + 1], y.mid[j + 2] - y.mid[p * 3 + 2]) + 1e-9) / s; for (let a = 0; a < 3; a++) flare[j + a] = (J[m + a * 3] * dx + J[m + a * 3 + 1] * dy + J[m + a * 3 + 2] * dz) * thick
    // Where it is: on from the ring before it, or at the spot its piece hangs from.
    const C = y.mid, cx = C[j], cy = C[j + 1], cz = C[j + 2]
    if (joint) {
      const hx = y.hinge[j], hy = y.hinge[j + 1], hz = y.hinge[j + 2]; let X = hx * spread, Y = y.low + (hy - y.low) * spread, Z = hz * spread
      if (p >= 0) { const put = (q, a) => { const o = q * 9, r = q * 3, ex = hx - C[r], ey = hy - C[r + 1], ez = hz - C[r + 2]; return T[r + a] + M[o + a * 3] * ex + M[o + a * 3 + 1] * ey + M[o + a * 3 + 2] * ez }, q = y.seatB[i], v = y.seatW[i]; X = put(p, 0); Y = put(p, 1); Z = put(p, 2); if (q >= 0 && v < 1) { X = mix(put(q, 0), X, v); Y = mix(put(q, 1), Y, v); Z = mix(put(q, 2), Z, v) } }
      const ex = cx - hx, ey = cy - hy, ez = cz - hz; T[j] = X + M[m] * ex + M[m + 1] * ey + M[m + 2] * ez; T[j + 1] = Y + M[m + 3] * ex + M[m + 4] * ey + M[m + 5] * ez; T[j + 2] = Z + M[m + 6] * ex + M[m + 7] * ey + M[m + 8] * ez
    } else {
      const go = (q, a) => { const o = q * 9 + a * 3, r = q * 3; return T[r + a] + (J[o] * (cx - C[r]) + J[o + 1] * (cy - C[r + 1]) + J[o + 2] * (cz - C[r + 2])) * s }, q = y.other[i]
      for (let a = 0; a < 3; a++) T[j + a] = q >= 0 && q < i ? (go(p, a) + go(q, a)) / 2 : go(p, a)
    }
    sizes[i] = c; ripe[i] = ss(0.05, 0.85, x); hue[i] = max(ripe[i], plan.hue); lamp[i] = beam * exp(-(((b - front) / 0.16) ** 2)) + last * exp(-(((b - run) / 0.15) ** 2)) + (kind === 2 ? flourish : flourish * 0.35)
  }
  // The skin follows its rings. What is young is pale and lets light through; its own light wakes as it ripens, led by a glow that
  // climbs from the seed to the crown.
  const { ink, glow, skin } = d, I = out.ink, G = out.glow, S = out.skin, vein = d.vein ?? [0.5, 1, 0.8], pale = [0, 1, 2].map(k => sqrt(mix([0.9, 0.95, 0.72][k], vein[k], 0.3)) * 255), light = vein.map(v => sqrt(clamp(v)) * 255), MID = y.mid, A = y.a, B = y.b, W = y.w
  let hi = -1e9, lo = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
  const loose = y.falls, land = d.box / 32767, lie = ss(0.7, 1, u), deep = out.root && d.hyper, wide = out.wide ?? 4
  for (let i = 0; i < N; i++) {
    const j = i * 3, px = P[j], py = P[j + 1], pz = P[j + 2], qx = Q[j], qy = Q[j + 1], qz = Q[j + 2], a = A[i], a3 = a * 3, a9 = a * 9, t = W[i]
    if (loose && loose[i]) { const r = i * 4; O[j] = px * lie; O[j + 1] = py * lie; O[j + 2] = pz * lie; V[j] = qx; V[j + 1] = qy; V[j + 2] = qz; const o = i * st; for (let c = 0; c < 4; c++) { I[o + c] = ink[r + c]; G[o + c] = glow[r + c]; S[o + c] = skin[r + c] } continue }
    let ex = px - MID[a3], ey = py - MID[a3 + 1], ez = pz - MID[a3 + 2]
    let X = T[a3] + M[a9] * ex + M[a9 + 1] * ey + M[a9 + 2] * ez, Y = T[a3 + 1] + M[a9 + 3] * ex + M[a9 + 4] * ey + M[a9 + 5] * ez, Z = T[a3 + 2] + M[a9 + 6] * ex + M[a9 + 7] * ey + M[a9 + 8] * ez, r = ripe[a], h = hue[a], l = lamp[a]
    let nx = K[a9] * qx + K[a9 + 1] * qy + K[a9 + 2] * qz, ny = K[a9 + 3] * qx + K[a9 + 4] * qy + K[a9 + 5] * qz, nz = K[a9 + 6] * qx + K[a9 + 7] * qy + K[a9 + 8] * qz
    if (t < 1) { const b = B[i], b3 = b * 3, b9 = b * 9, v = 1 - t; ex = px - MID[b3]; ey = py - MID[b3 + 1]; ez = pz - MID[b3 + 2]; X = X * t + v * (T[b3] + M[b9] * ex + M[b9 + 1] * ey + M[b9 + 2] * ez); Y = Y * t + v * (T[b3 + 1] + M[b9 + 3] * ex + M[b9 + 4] * ey + M[b9 + 5] * ez); Z = Z * t + v * (T[b3 + 2] + M[b9 + 6] * ex + M[b9 + 7] * ey + M[b9 + 8] * ez); nx = nx * t + v * (K[b9] * qx + K[b9 + 1] * qy + K[b9 + 2] * qz); ny = ny * t + v * (K[b9 + 3] * qx + K[b9 + 4] * qy + K[b9 + 5] * qz); nz = nz * t + v * (K[b9 + 6] * qx + K[b9 + 7] * qy + K[b9 + 8] * qz); r = r * t + ripe[b] * v; h = h * t + hue[b] * v; l = l * t + lamp[b] * v }
    { const k = max(a, B[i]) * 3, dx = y.dir[k], dy = y.dir[k + 1], dz = y.dir[k + 2], off = ex * qx + ey * qy + ez * qz - (ex * dx + ey * dy + ez * dz) * (qx * dx + qy * dy + qz * dz); nx -= flare[k] * off; ny -= flare[k + 1] * off; nz -= flare[k + 2] * off }
    const len = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); O[j] = X; O[j + 1] = Y; O[j + 2] = Z; V[j] = nx * len; V[j + 1] = ny * len; V[j + 2] = nz * len
    if (Y > hi) hi = Y; if (Y < lo) lo = Y; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z
    const q = i * 4, o = i * st, c = (1 - h) * 0.55, own = glow[q + 3] * (0.35 + 0.65 * r * r) * (1 + l * 0.8), add = l * 105, f = add / (own + add + 1); I[o] = ink[q] + (pale[0] - ink[q]) * c; I[o + 1] = ink[q + 1] + (pale[1] - ink[q + 1]) * c; I[o + 2] = ink[q + 2] + (pale[2] - ink[q + 2]) * c; I[o + 3] = ink[q + 3]
    G[o] = glow[q] + (light[0] - glow[q]) * f; G[o + 1] = glow[q + 1] + (light[1] - glow[q + 1]) * f; G[o + 2] = glow[q + 2] + (light[2] - glow[q + 2]) * f; G[o + 3] = min(255, own + add); S[o] = min(255, skin[q] + (1 - r) * 90); S[o + 1] = skin[q + 1]; S[o + 2] = skin[q + 2]; S[o + 3] = skin[q + 3]
    if (deep && (d.hyper[q + 3] & 3)) { // what turns through four dimensions turns about its own pivot, at its own size
      const k = i * wide, h = y.size2[a], c = d.root; ex = c[q] * land - MID[a3]; ey = c[q + 1] * land - MID[a3 + 1]; ez = c[q + 2] * land - MID[a3 + 2]; const e = d.hyper[q + 3]
      out.root[k] = (T[a3] + M[a9] * ex + M[a9 + 1] * ey + M[a9 + 2] * ez) / land; out.root[k + 1] = (T[a3 + 1] + M[a9 + 3] * ex + M[a9 + 4] * ey + M[a9 + 5] * ez) / land; out.root[k + 2] = (T[a3 + 2] + M[a9 + 6] * ex + M[a9 + 7] * ey + M[a9 + 8] * ez) / land
      for (let c = 0; c < 3; c++) out.hyper[k + c] = d.hyper[q + c] * h; out.hyper[k + 3] = Math.round((e >> 2) * h) * 4 + (e & 3)
    }
  }
  const scale = plan.reach / reachOf([x0, lo, z0], [x1, hi, z1], y.floats); return { scale, at: [0, plan.sunk - (y.floats ? lo * scale * (1 - plan.rise) : 0), 0], top: (hi - (y.floats ? lo * (1 - plan.rise) : 0)) * scale + plan.sunk, across: 2 * max(x1, -x0, z1, -z0, 0) * scale }
}

/** What a camera should keep in view, in metres: { height, across }. The shell counts until the shoot has outgrown it, so nothing it says ever shrinks as the shell is left behind. */
export function viewOf(plan, S, top = 0, across = 0) { const shell = S * (1 - ss(0.5, 1, plan.u)), both = (a, b) => (a ** 4 + b ** 4) ** 0.25; return { height: both(max(0, top), shell), across: both(across, shell) } }

/** Room for a youth's moving parts: arrays like the plant's own, for growYoung() to write to. */
export const bodyFor = d => ({ position: new Float32Array(d.position.length), normal: new d.normal.constructor(d.normal.length), ink: new Uint8Array(d.count * 4), glow: new Uint8Array(d.count * 4), skin: new Uint8Array(d.count * 4), stride: 4 })
/** The plant at one moment t (0.34..2) of its germination as mesh data of its own, in metres, for pictures and files. S: the seed's size. */
export function youngAt(d, t, S, { young = youngOf(d), time = 0 } = {}) {
  const out = bodyFor(d), plan = planOf(t, S, young.full), { scale, at, across, top } = growYoung(d, young, plan, out, time), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = out.position
  for (let i = 0; i < P.length; i++) { const k = i % 3, v = P[i] = P[i] * scale + at[k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
  return still({ ...d, ...out, across, top, min: lo, max: hi, height: max(1e-6, hi[1]), plan }, plan.u < 1)
}
/** A body caught half way does not breathe or beat about the places it will one day have: hold it still. */
function still(d, yes) {
  if (!yes) return d
  const root = d.root.slice(), rise = d.rise.slice(), n = d.count; for (let i = 0; i < n; i++) { const j = i * 4, f = riseFlags(rise[j + 3]), c = (f.role === ROLE.FALL ? ROLE.LEAF : f.role) * 4 + 1; root[j] = root[j + 1] = root[j + 2] = rise[j] = rise[j + 1] = rise[j + 2] = 0; rise[j + 3] = c }
  return { ...d, root, rise, ride: new Int16Array(n * 4), hyper: null, lenses: [], skeleton: null, genome: { ...d.genome, genes: { ...d.genome.genes, breath: 0, beat: 0, throb: 0, wave: 0, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, fall: 0 } } }
}
/** Two meshes as one, lists kept apart (solid, thin, glass). The second gives everything that is not a vertex. */
export function joined(a, b) {
  const n = a.count, r = { ...b, count: n + b.count, min: [0, 1, 2].map(k => min(a.min[k], b.min[k])), max: [0, 1, 2].map(k => max(a.max[k], b.max[k])), hyper: null, lenses: [], skeleton: null }
  for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise']) { const o = r[k] = new b[k].constructor(a[k].length + b[k].length); o.set(a[k]); o.set(b[k], a[k].length) }
  const I = r.index = new Uint32Array(a.index.length + b.index.length), part = d => [0, d.solidCount, d.solidCount + d.thinCount, d.index.length], A = part(a), B = part(b); let o = 0
  for (let k = 0; k < 3; k++) { for (let i = A[k]; i < A[k + 1]; i++) I[o++] = a.index[i]; for (let i = B[k]; i < B[k + 1]; i++) I[o++] = b.index[i] + n }
  r.solidCount = a.solidCount + b.solidCount; r.thinCount = a.thinCount + b.thinCount; r.glassCount = a.glassCount + b.glassCount; r.triangles = I.length / 3; return r
}
