// The mesh every part writes into. One vertex buffer, three index lists: solid, thin (petals, veils: drawn from both sides)
// and glass (jelly and clear skins: you see what is inside; skin's soft sets how clear it is).
//
// Brush state is sticky: set ink / glow / skin / bind / flex, then write vertices.
//   at(frame, scale)          local space of the part being written (organs grow along +y)
//   ink(rgb, ao)              linear colour and baked occlusion 0..1
//   glow(rgb, amount)         bioluminescence, amount 0..1
//   skin(soft, gloss, pearl)  soft: light passes through. gloss: wet highlight. pearl: iridescence
//   bind(flex, phase)         how far the stem this part sits on sways (0 rooted .. 1 crown) and its rhythm
//   root(point, axis, part)   the pivot a vertex grows from, opens round and shrinks back to. Set for you by at(frame), tube,
//                             turned and limbTube; call it yourself only for shapes written vertex by vertex. part: false for stems
//   flex(amount, along, phase) the part's own swing: how far its TIP may drift (local units), where this vertex is along it 0..1, rhythm 0..1
//   head(on)                  true: the parts that follow beat like a head wherever they are; false: they never beat; null: decide
//                             for me (a part sitting on a body beats, a long thin part rooted in the ground does not)
//   hyper(w, { at, slice, flat, eye }) the vertices that follow are points of a four-dimensional shape: w their fourth coordinate
//                             (local units), at the four-dimensional point they hang from (local), eye the distance of the eye along
//                             the fourth axis (metres, one per plant). Write positions through view4(). hyper(null) ends it
import { dirToWorld, toWorld } from './math.js'

const STRIDE = { pos: 3, nor: 3, ink: 4, glow: 4, skin: 4, bind: 4, root: 7, hyp: 5 }
const ID = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
/** Eigenvalues, largest first, of the symmetric matrix [[a, d, f], [d, b, e], [f, e, c]]: how far a cloud of points spreads each way. */
function spread(a, b, c, d, e, f) {
  const p1 = d * d + e * e + f * f, m = (a + b + c) / 3; if (p1 < 1e-30) return [a, b, c].sort((x, y) => y - x)
  const p = Math.sqrt(((a - m) ** 2 + (b - m) ** 2 + (c - m) ** 2 + 2 * p1) / 6), A = (a - m) / p, B = (b - m) / p, C = (c - m) / p, D = d / p, E = e / p, F = f / p
  const r = (A * (B * C - E * E) - D * (D * C - E * F) + F * (D * E - B * F)) / 2, phi = r <= -1 ? Math.PI / 3 : r >= 1 ? 0 : Math.acos(r) / 3
  const hi = m + 2 * p * Math.cos(phi), lo = m + 2 * p * Math.cos(phi + Math.PI * 2 / 3); return [hi, 3 * m - hi - lo, lo]
}

export class PlantMesh {
  constructor() {
    this.n = 0; this.cap = 4096
    for (const k in STRIDE) this[k + 'A'] = new Float32Array(this.cap * STRIDE[k])
    this.solid = []; this.veil = []; this.clear = []; this.list = this.solid
    this.f = ID; this.k = 1
    this.c = [1, 1, 1, 1]; this.g = [0, 0, 0, 0]; this.s = [0.3, 0.4, 0, 0]; this.b = [0, 0, 0, 0]; this.r = [0, 0, 0, 0, 1, 0]; this.held = false; this.part = 0
    this.mood = 1; this.h4 = null; this.eye4 = 0; this.hyped = false
  }
  at(f = ID, scale = 1) { this.f = f; this.k = scale; this.held = f !== ID; return this.held ? this.root([0, 0, 0], [0, 1, 0], true) : (this.r = [0, 0, 0, 0, 1, 0], this.part = 0, this) }
  root(p, axis = [0, 1, 0], part = true) { const f = this.f, w = toWorld(f, [p[0] * this.k, p[1] * this.k, p[2] * this.k]), a = dirToWorld(f, axis), r = this.r; r[0] = w[0]; r[1] = w[1]; r[2] = w[2]; r[3] = a[0]; r[4] = a[1]; r[5] = a[2]; this.part = part ? 1 : 0; return this }
  ink(c, ao = 1) { const t = this.c; t[0] = c[0]; t[1] = c[1]; t[2] = c[2]; t[3] = ao; return this }
  glow(c, amount) { const t = this.g; if (!c || !amount) { t[3] = 0; return this } t[0] = c[0]; t[1] = c[1]; t[2] = c[2]; t[3] = amount; return this }
  skin(soft = 0.3, gloss = 0.4, pearl = 0) { const t = this.s; t[0] = soft; t[1] = gloss; t[2] = pearl; return this }
  bind(flex, phase) { this.b[0] = flex; this.b[1] = phase - Math.floor(phase); return this }
  flex(amount = 0, along = 0, phase = 0) { this.b[2] = amount * this.k; this.s[3] = along; this.b[3] = phase - Math.floor(phase); return this }
  thin(on = true) { this.list = on ? this.veil : this.solid; return this }
  glass(on = true) { this.list = on ? this.clear : this.solid; return this }
  /** Parts that follow: true beat like a head wherever they are, false never beat, null decided in finish(). Sticky. */
  head(on = true) { this.mood = on === true ? 2 : on === false ? 3 : 1; return this }
  /** Four-dimensional vertices from here on (see the header). slice: seen as slices (a ball turning out of our space shrinks to
   *  a point); flat: rigid, seen straight on without perspective (to hold sliced things); else rigid in perspective. Sticky;
   *  hyper(null) ends it. The eye is kept once given. */
  hyper(w, { at = null, slice = false, flat = false, eye } = {}) { if (eye) this.eye4 = eye; this.h4 = w === null || w === false ? null : { w: w * this.k, at: at && this.world(at), mode: slice ? 2 : flat ? 3 : 1 }; return this }
  /** Where a four-dimensional point (local units, fourth coordinate w) is seen at rest: perspective from the eye. Write that. */
  view4(p, w) { const e = this.eye4 / this.k, s = e > 0 ? e / Math.max(e - w, e * 0.2) : 1; return [p[0] * s, p[1] * s, p[2] * s] }
  /** Pivot given in world space, for a part drawn in its own frame but hung from somewhere else. */
  anchor(p, axis) { const r = this.r; r[0] = p[0]; r[1] = p[1]; r[2] = p[2]; r[3] = axis[0]; r[4] = axis[1]; r[5] = axis[2]; this.part = 1; return this }
  grow() { this.cap *= 2; for (const k in STRIDE) { const a = new Float32Array(this.cap * STRIDE[k]); a.set(this[k + 'A']); this[k + 'A'] = a } }
  /** Write a vertex in local space; returns its index. */
  v(x, y, z, nx, ny, nz) {
    if (this.n === this.cap) this.grow()
    const i = this.n++, f = this.f, k = this.k, p = i * 3, q = i * 4
    x *= k; y *= k; z *= k
    this.posA[p] = f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z; this.posA[p + 1] = f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z; this.posA[p + 2] = f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z
    this.norA[p] = f.x[0] * nx + f.y[0] * ny + f.z[0] * nz; this.norA[p + 1] = f.x[1] * nx + f.y[1] * ny + f.z[1] * nz; this.norA[p + 2] = f.x[2] * nx + f.y[2] * ny + f.z[2] * nz
    this.rootA.set(this.r, i * 7); this.rootA[i * 7 + 6] = this.part && this.mood
    if (this.h4) { const h = this.h4, a = h.at ?? [this.posA[p], this.posA[p + 1], this.posA[p + 2]], j = i * 5; for (let c = 0; c < 3; c++) this.hypA[j + c] = a[c] - this.posA[p + c]; this.hypA[j + 3] = h.w; this.hypA[j + 4] = h.mode; this.hyped = true }
    this.inkA.set(this.c, q); this.glowA.set(this.g, q); this.skinA.set(this.s, q); this.bindA.set(this.b, q)
    return i
  }
  tri(a, b, c) { this.list.push(a, b, c); return this }
  quad(a, b, c, d) { this.list.push(a, b, c, a, c, d); return this }
  world(p) { return toWorld(this.f, [p[0] * this.k, p[1] * this.k, p[2] * this.k]) }
  worldDir(v) { return dirToWorld(this.f, v) }
  get triangles() { return (this.solid.length + this.veil.length + this.clear.length) / 3 }
  /** Plain typed arrays, ready for a worker, three.js or the offline renderer. */
  finish() {
    const n = this.n, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    for (let i = 0; i < n * 3; i++) { const a = i % 3, v = this.posA[i]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v }
    const height = Math.max(hi[1], 0.01), reach = height * 0.5
    const u8 = (a, m) => { const o = new Uint8Array(m); for (let i = 0; i < m; i++) { const x = a[i]; o[i] = x <= 0 ? 0 : x >= 1 ? 255 : x * 255 + 0.5 } return o }
    // Linear colour in 8 bits bands in the darks, so it is stored as its square root and squared in the material.
    const ink = new Float32Array(n * 4), glow = new Float32Array(n * 4), bind = new Uint16Array(n * 4)
    for (let i = 0; i < n * 4; i++) {
      const a = i & 3
      ink[i] = a < 3 ? Math.sqrt(Math.max(0, this.inkA[i])) : this.inkA[i]
      glow[i] = a < 3 ? Math.sqrt(Math.max(0, this.glowA[i])) : this.glowA[i]
    }
    // Pivot as a point in the plant's box, and its axis folded into one 16-bit number: sign bit is stem or part.
    const root = new Int16Array(n * 4), box = Math.max(hi[0], -lo[0], hi[1], -lo[1], hi[2], -lo[2]) * 1.02
    const pack = i => {
      const j = i * 7, R = this.rootA, x = R[j + 3], y = R[j + 4], z = R[j + 5], l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / l, v = z / l
      if (y < 0) { const a = u; u = (1 - Math.abs(v)) * (a < 0 ? -1 : 1); v = (1 - Math.abs(a)) * (v < 0 ? -1 : 1) }
      for (let k = 0; k < 3; k++) root[i * 4 + k] = Math.max(-32767, Math.min(32767, Math.round(R[j + k] / box * 32767)))
      const code = Math.round((u * 0.5 + 0.5) * 127) * 256 + Math.round((v * 0.5 + 0.5) * 255); root[i * 4 + 3] = R[j + 6] ? Math.max(1, code) : -Math.max(1, code)
    }
    for (let i = 0; i < n; i++) pack(i)
    // What each piece sits on. A part pulses about its own pivot, but that pivot sits on a body that swells, beats, grows and
    // shrinks too. side and tall split the pivot's offset from the pivot of the body under it into the share that moves with
    // that body's girth and the share that moves with its length, summed down the chain (a crystal on a disc on a stem rides
    // all three). ride.w holds the deepest body's flex and whether it is a stem (+) or a part (-); rise.w its beat phase over
    // two flags: 1 this part does not beat (a stem: it does not breathe or throb, and follows only the growth of a part it sits
    // on), 2 the body under it does not beat. A part also takes its stem flex and rhythm from the spot it sits on, so the wind moves the two together.
    // The body is the nearest stem within reach of the pivot, else the nearest part built before it, else after it.
    // Stems ride too: a branch rides the trunk it leaves, a blade the mast it is set on, so a trunk that swells about its foot
    // carries its crown up and down with it.
    const ride = new Int16Array(n * 4), rise = new Int16Array(n * 4), P = this.posA, R = this.rootA, B = this.bindA, S = this.skinA, tol = height * 0.1, cell = height * 0.02, floor = height * 0.002
    const q = v => Math.max(-32767, Math.min(32767, Math.round(v / box * 32767))), clamp = v => Math.max(0, Math.min(1, v))
    const key3 = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0
    // Vertices hashed into cells of a given size, in flat arrays: a bucket may hold more than one cell, which costs a few
    // extra distance tests and nothing else.
    const hash = (list, size) => {
      const N = list.length, T = 1 << Math.ceil(Math.log2(Math.max(16, N * 2))), mask = T - 1, start = new Int32Array(T + 1), order = new Int32Array(N), slot = new Int32Array(N)
      for (let k = 0; k < N; k++) { const i = list[k], h = key3(Math.floor(P[i * 3] / size), Math.floor(P[i * 3 + 1] / size), Math.floor(P[i * 3 + 2] / size)) & mask; slot[k] = h; start[h + 1]++ }
      for (let b = 0; b < T; b++) start[b + 1] += start[b]
      const fill = start.slice(0, T); for (let k = 0; k < N; k++) order[fill[slot[k]]++] = list[k]
      return { start, order, mask, size }
    }
    // Part vertices group by their packed pivot: a number for the point, then the axis code.
    const stemList = [], partList = [], groupOf = new Array(n), groups = [], byPoint = new Map()
    for (let i = 0; i < n; i++) {
      if (!R[i * 7 + 6]) { stemList.push(i); continue }
      partList.push(i)
      const k = ((root[i * 4] + 32768) * 65536 + root[i * 4 + 1] + 32768) * 65536 + root[i * 4 + 2] + 32768, w = root[i * 4 + 3]; let list = byPoint.get(k), g = list?.find(e => e.w === w)
      if (!g) { g = { first: i, verts: [], w }; groups.push(g); list ? list.push(g) : byPoint.set(k, [g]) } groupOf[i] = g; g.verts.push(i)
    }
    const stems = hash(stemList, cell), parts = hash(partList, cell)
    // Stem pieces: the stem vertices of one surface. Every surface is written as one run of vertices, so a piece is a run its
    // triangles hold together: a new piece starts wherever no triangle reaches back across.
    const span = new Int32Array(n), pieceOf = new Int32Array(n).fill(-1), pieces = []; for (let i = 0; i < n; i++) span[i] = i
    for (const L of [this.solid, this.veil, this.clear]) for (let t = 0; t < L.length; t += 3) { const a = L[t], b = L[t + 1], c = L[t + 2], lo = Math.min(a, b, c); if (R[a * 7 + 6] && R[b * 7 + 6] && R[c * 7 + 6]) continue; const hi = Math.max(a, b, c); if (hi > span[lo]) span[lo] = hi }
    for (let i = 0, end = -1, k = -1; i < n; i++) {
      if (i > end) k = -1; if (span[i] > end) end = span[i]
      if (R[i * 7 + 6]) continue; if (k < 0) { k = pieces.length; pieces.push({ id: k, first: i, verts: [], low: 1 }) } pieceOf[i] = k; pieces[k].verts.push(i); if (B[i * 4] < pieces[k].low) pieces[k].low = B[i * 4]
    }
    // A finer grid of stem vertices for what touches what, made only if a piece hung from a far point needs it.
    const small = height * 0.006; let fine = null
    const fineGrid = () => fine ??= hash(stemList, small)
    // Nearest vertex in a grid within reach that passes ok(), searching shells of cells outwards and stopping once nothing closer can remain.
    // One that passes prefer() too wins anywhere within reach.
    const nearest = ({ start, order, mask, size }, x, y, z, ok, reach = tol, prefer = null) => {
      const cx = Math.floor(x / size), cy = Math.floor(y / size), cz = Math.floor(z / size), shells = Math.ceil(reach / size), R2 = reach * reach; let best = R2, at = -1
      for (let k = 0; k <= shells; k++) {
        for (let dx = -k; dx <= k; dx++) for (let dy = -k; dy <= k; dy++) for (let dz = -k; dz <= k; dz += Math.abs(dx) === k || Math.abs(dy) === k ? 1 : 2 * k || 1) {
          const h = key3(cx + dx, cy + dy, cz + dz) & mask
          for (let j = start[h], e = start[h + 1]; j < e; j++) { const s = order[j]; let d = (P[s * 3] - x) ** 2 + (P[s * 3 + 1] - y) ** 2 + (P[s * 3 + 2] - z) ** 2; if (prefer && best > 0 && d < R2 && prefer(s)) d = 0; if (d < best && ok(s)) { best = d; at = s } }
        }
        if (at >= 0 && (prefer ? best === 0 : Math.sqrt(best) <= k * size)) break
      }
      return at
    }
    // Which parts beat. A head beats like a jellyfish; a long thin part (a stalk rooted in the ground, a mast, a rib, a root)
    // would only stretch, carrying whatever sits on it up and down, so it does not. head() on the brush decides outright.
    const stillOf = g => {
      if (g.still !== undefined) return g.still
      const mood = R[g.first * 7 + 6], j = g.first * 7; if (mood !== 1) return g.still = mood === 3
      let L = 0, m = [0, 0, 0], c = [0, 0, 0, 0, 0, 0]; const N = g.verts.length
      for (const i of g.verts) { L = Math.max(L, Math.hypot(P[i * 3] - R[j], P[i * 3 + 1] - R[j + 1], P[i * 3 + 2] - R[j + 2])); for (let k = 0; k < 3; k++) m[k] += P[i * 3 + k] / N }
      if (L < height * 0.12) return g.still = false
      for (const i of g.verts) { const x = P[i * 3] - m[0], y = P[i * 3 + 1] - m[1], z = P[i * 3 + 2] - m[2]; c[0] += x * x; c[1] += y * y; c[2] += z * z; c[3] += x * y; c[4] += y * z; c[5] += x * z }
      const [hi, mid] = spread(...c); return g.still = mid < hi * 0.05 // a line, not a leaf: length at least four times its width
    }
    // The beat phase a part body plays, from its own flex and rhythm once settled (sway) and where the vertex is along it.
    const beatOf = (at, sway) => ((sway[1] - S[at * 4 + 3] * 0.22 - sway[0] * 0.15) % 1 + 1) % 1
    const split = (o, at) => { const t = at * 7, ax = [R[t + 3], R[t + 4], R[t + 5]], l = Math.hypot(...ax) || 1, h = (o[0] * ax[0] + o[1] * ax[1] + o[2] * ax[2]) / l, tall = ax.map(v => v / l * h); return [o.map((v, c) => v - tall[c]), tall] }
    // What a piece rides, given the body vertex `at` it sits on and its own pivot's offset o from that vertex's pivot. Only one
    // body's growth can be followed. A stem that rides another stem moves as a whole, so whatever sits on it takes that move too:
    // the chain is summed down to the deepest body (a tuft on a twig of a swelling bottle). Otherwise the chain is summed only
    // when the body has moved further with the one under it than the piece moves with the body, else the piece rides its own
    // body alone (a crystal on a beating disc, a head on a stalk).
    const far = r => Math.hypot(...r.side) + Math.hypot(...r.tall)
    // Whether a stem piece has more than one pivot (a centre-line tube or skin-rooted surface, not one body swelling about a single point).
    const multiPivot = s => s.line ??= s.verts.some(i => R[i * 7] !== R[s.first * 7] || R[i * 7 + 1] !== R[s.first * 7 + 1] || R[i * 7 + 2] !== R[s.first * 7 + 2])
    const onto = (at, o, busy) => {
      if (!R[at * 7 + 6]) {
        const body = pieces[pieceOf[at]], deep = solveStem(body, busy), sway = [B[at * 4], B[at * 4 + 1]], t = at * 7
        // A stem vertex rooted on its own skin (P === R) does not swell about its pivot; on a centre-line stem (one pivot per ring),
        // an offset along the limb between rings is not swelling either, only the radial share along P - R.
        const ux = P[at * 3] - R[t], uy = P[at * 3 + 1] - R[t + 1], uz = P[at * 3 + 2] - R[t + 2], thick = Math.hypot(ux, uy, uz), ol = Math.hypot(...o)
        let d = o
        if (thick < floor * 0.05) d = [0, 0, 0]
        else if (ol > 0 && multiPivot(body)) { const proj = o[0] * ux + o[1] * uy + o[2] * uz; if (Math.abs(proj) < ol * thick * 0.7 || ol > thick * 1.15) { const k = Math.max(-1.5, Math.min(1.5, proj / (thick * thick))); d = [ux * k, uy * k, uz * k] } }
        return deep && (deep.stem || far(deep) > Math.hypot(...d)) ? { side: d.map((v, c) => v + deep.side[c]), tall: deep.tall, stem: deep.stem, flex: deep.flex, beat: deep.beat, quiet: deep.quiet, sway } : { side: d, tall: [0, 0, 0], stem: true, flex: sway[0], beat: 0, quiet: false, sway }
      }
      const body = groupOf[at], deep = solve(body, busy), sway = deep ? deep.sway : [B[at * 4], B[at * 4 + 1]], [side, tall] = split(o, at)
      return deep && far(deep) > Math.hypot(...o) ? { side: side.map((v, c) => v + deep.side[c]), tall: tall.map((v, c) => v + deep.tall[c]), stem: deep.stem, flex: deep.flex, beat: deep.beat, quiet: deep.quiet, sway }
        : { side, tall, stem: false, flex: sway[0], beat: beatOf(at, sway), quiet: stillOf(body), sway }
    }
    const solve = (g, busy) => {
      if (g.done !== undefined) return g.done
      if (busy.has(g)) return null
      busy.add(g); g.done = null
      const j = g.first * 7, x = R[j], y = R[j + 1], z = R[j + 2]
      if (y > floor) {
        let at = nearest(stems, x, y, z, () => true)
        if (at < 0) at = nearest(parts, x, y, z, s => s < g.first && groupOf[s] !== g)
        if (at < 0) at = nearest(parts, x, y, z, s => groupOf[s] !== g)
        if (at >= 0) {
          if (!R[at * 7 + 6]) solveStem(pieces[pieceOf[at]], busy) // the stem first: it may take a centre of its own
          const t = at * 7; g.done = onto(at, [x - R[t], y - R[t + 1], z - R[t + 2]], busy)
          // A stiff part on something that swings (a head on a soft stalk) swings with it.
          if (B[at * 4 + 2] > 0 && g.verts.every(i => !B[i * 4 + 2])) g.done.swing = [B[at * 4 + 2], S[at * 4 + 3], B[at * 4 + 3]]
        }
      }
      busy.delete(g); return g.done
    }
    // A stem piece rides the stem its base touches, the closest of another piece, else a part. Where it joins, its flex and rhythm are made to agree with the body's, so the two sway as one.
    const solveStem = (s, busy) => {
      if (s.done !== undefined) return s.done
      if (busy.has(s)) return null
      busy.add(s); s.done = null
      // Its base: the vertices at its lowest flex. On the ground it rides nothing; otherwise look from the first few written
      // (a tube's first ring, a blade's root row).
      const base = []; let low = Infinity; for (const i of s.verts) if (B[i * 4] <= s.low + 0.02) { if (base.length < 6) base.push(i); if (P[i * 3 + 1] < low) low = P[i * 3 + 1] }
      if (low > height * 0.01) {
        // A piece with a centre of its own looks from where its base is centred, as a part does; one hung from a far point looks
        // from its base vertices, first at what they touch, then further out.
        let best = Infinity, at = -1, from = -1
        const look = (grid, ok, list, reach) => { for (const c of list) { const a = nearest(grid, P[c * 3], P[c * 3 + 1], P[c * 3 + 2], ok, Math.min(reach, Math.sqrt(best))); if (a < 0) continue; const d = (P[a * 3] - P[c * 3]) ** 2 + (P[a * 3 + 1] - P[c * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[c * 3 + 2]) ** 2; if (d < best) { best = d; at = a; from = c } } return at >= 0 }
        // The trunk a branch leaves sways less than the branch (a sibling from the same fork sways more): prefer it. A piece
        // already on the chain being solved is a neighbour leaning on this one (a sibling blade), not its body.
        // Only a part that does not beat (a mast built as one part) can be a stem's body: a head or a leaf sitting on the stem
        // touches it too, and is carried by it, not the other way round.
        const other = v => pieceOf[v] !== s.id && !busy.has(pieces[pieceOf[v]]), below = v => other(v) && B[v * 4] <= s.low + 0.005, any = v => !busy.has(groupOf[v]) && stillOf(groupOf[v]), one = base.slice(0, 1)
        // A piece with its own centre leaves its parent at the parent's centre line, so the parent's skin is a few of its own
        // radii away.
        const c0 = base[0] * 7, r0 = Math.hypot(R[c0] - P[base[0] * 3], R[c0 + 1] - P[base[0] * 3 + 1], R[c0 + 2] - P[base[0] * 3 + 2]), own = r0 <= height * 0.05
        // A limb written in several pieces starts each one on the last ring of the one before, round the same centre: that is its
        // body, even where another limb crossing close by has its skin nearer to the centre than this limb's own radius.
        if (own) { const x = R[c0], y = R[c0 + 1], z = R[c0 + 2], reach = Math.min(tol, Math.max(r0 * 4, cell)), pick = (grid, ok, prefer) => { const a = nearest(grid, x, y, z, ok, reach, prefer); if (a >= 0) { at = a; from = base[0]; best = 0 } return a >= 0 }, same = v => Math.abs(R[v * 7] - x) + Math.abs(R[v * 7 + 1] - y) + Math.abs(R[v * 7 + 2] - z) < floor * 0.05; pick(stems, below, same) || pick(stems, other) || pick(parts, any) }
        else look(fineGrid(), below, base, small * 2) || look(parts, any, base, cell) || look(stems, below, one, tol) || look(stems, other, one, tol) || look(parts, any, one, tol)
        if (at >= 0) {
          // A piece hung whole from one far point (a blade or frond drawn without a centre of its own) would swell about that
          // point, far from where it grows: if it touches its body, it takes the body's centre where they join, so it swells
          // with the body there.
          const t = at * 7, c = from * 7, j = s.first * 7
          if (R[t + 6]) solve(groupOf[at], busy); else solveStem(pieces[pieceOf[at]], busy) // the body first: it may take a centre of its own
          // A piece smaller than the stem it sits on is far from its centre, whose pivot is already that stem's (a crystal or a drop
          // copying the pivot of the spot it grows from), keeps it and breathes with the stem, unless the stem is held still: held
          // still itself, it would leave the skin of a thick body breathing past it. Near the stem's own centres (a ring's, or the
          // middle of one swelling about a point inside it) a pivot close by counts as the same. A body hung from a point outside
          // it counts only if it is as small and the piece also touches a solid stem swelling about that point: the next crystal
          // of a cluster on a trunk, not the next thread of a web hung from its hub.
          const at3 = [P[at * 3], P[at * 3 + 1], P[at * 3 + 2]], thick = Math.hypot(at3[0] - R[t], at3[1] - R[t + 1], at3[2] - R[t + 2]), body = !R[t + 6] && pieces[pieceOf[at]], dp = Math.hypot(R[j] - R[t], R[j + 1] - R[t + 1], R[j + 2] - R[t + 2])
          const small = verts => verts.every(i => Math.hypot(P[i * 3] - at3[0], P[i * 3 + 1] - at3[1], P[i * 3 + 2] - at3[2]) <= thick)
          const keep = body && !body.moved && (dp < thick * 0.25 || dp < floor * 0.05) && small(s.verts) && (dp < thick * 0.25 && (body.thick ??= solid(body.verts)) || dp < floor * 0.05 && small(body.verts) && nearest(stems, P[from * 3], P[from * 3 + 1], P[from * 3 + 2], v => spot(v) === spot(s.first) && (pieces[pieceOf[v]].thick ??= solid(pieces[pieceOf[v]].verts)), cell) >= 0)
          if (best <= cell * cell && !keep && Math.hypot(R[c] - P[from * 3], R[c + 1] - P[from * 3 + 1], R[c + 2] - P[from * 3 + 2]) > height * 0.05 && s.verts.every(i => R[i * 7] === R[j] && R[i * 7 + 1] === R[j + 1] && R[i * 7 + 2] === R[j + 2])) {
            // On a part, the point of its axis level with the join: that is where its girth is centred.
            const a = R[t + 6] ? [R[t + 3], R[t + 4], R[t + 5]] : [0, 0, 0], l = Math.hypot(...a) || 1, h = ((P[from * 3] - R[t]) * a[0] + (P[from * 3 + 1] - R[t + 1]) * a[1] + (P[from * 3 + 2] - R[t + 2]) * a[2]) / (l * l)
            for (const i of s.verts) { for (let k = 0; k < 3; k++) R[i * 7 + k] = R[t + k] + a[k] * h; for (let k = 3; k < 6; k++) R[i * 7 + k] = R[t + k] }
            s.moved = true
          }
          // A stem on a part that does not beat (a mast built as one part) follows its growth, throb and touch, but not its
          // closing for the season, which would drag the stem past its neighbours. A part that beats carries no stem.
          {
            const r = onto(at, [R[c] - R[t], R[c + 1] - R[t + 1], R[c + 2] - R[t + 2]], busy), f0 = B[from * 4], df = r.sway[0] - f0, dp = r.sway[1] - B[from * 4 + 1]; if (!r.stem) r.grows = true
            // A small disagreement is a slip to settle; a large one is meant (or not a true joint), so it is left alone. Rhythm is
            // not taken round the end of its range, where the sway would jump.
            if (Math.abs(dp) > 0.01 && Math.abs(dp) < 0.2 && s.verts.every(i => B[i * 4 + 1] + dp >= 0 && B[i * 4 + 1] + dp < 1)) for (const i of s.verts) B[i * 4 + 1] += dp
            if (Math.abs(df) > 0.02 && Math.abs(df) < 0.15) for (const i of s.verts) B[i * 4] = f0 < 1 ? clamp(r.sway[0] + (B[i * 4] - f0) * (1 - r.sway[0]) / (1 - f0)) : r.sway[0]
            // Only a real offset is worth carrying: a branch whose foot is on its trunk's centre line moves with it anyway.
            if (Math.hypot(...r.side) + Math.hypot(...r.tall) > height * 0.005) s.done = r
          }
        }
      }
      busy.delete(s); return s.done
    }
    // Whether a stem piece swells about centres inside it: its own centre line, or one point it closes round, so its skin
    // faces away from that point nearly everywhere (a thread wound round a hub faces it half the time).
    const solid = verts => {
      const v0 = verts[0] * 7, N = this.norA; let out = 0
      if (verts.some(i => R[i * 7] !== R[v0] || R[i * 7 + 1] !== R[v0 + 1] || R[i * 7 + 2] !== R[v0 + 2])) return true
      for (const i of verts) if (N[i * 3] * (P[i * 3] - R[v0]) + N[i * 3 + 1] * (P[i * 3 + 1] - R[v0 + 1]) + N[i * 3 + 2] * (P[i * 3 + 2] - R[v0 + 2]) > 0) out++
      return out >= verts.length * 0.9
    }
    // A vertex's pivot as one number, packed as the pivots are.
    const spot = i => ((q(R[i * 7]) + 32768) * 65536 + q(R[i * 7 + 1]) + 32768) * 65536 + q(R[i * 7 + 2]) + 32768
    const put = (verts, r, still = false) => {
      const a = r ? [...r.side.map(q), Math.round(16 + clamp(r.flex) * 32000) * (r.stem ? 1 : -1)] : null, b = r ? [...r.tall.map(q), Math.round(r.beat * 8191) * 4 + (r.quiet ? 2 : 0) + (still || r.grows ? 1 : 0)] : null
      for (const i of verts) if (a) { ride.set(a, i * 4); rise.set(b, i * 4) } else if (still) rise[i * 4 + 3] = 1
    }
    // A piece given a centre does not breathe by itself: drawn whole from one point, breathing would only stretch it.
    for (const s of pieces) { const r = solveStem(s, new Set()); if (s.moved) { pack(s.verts[0]); for (const i of s.verts) root.set(root.subarray(s.verts[0] * 4, s.verts[0] * 4 + 4), i * 4) } put(s.verts, r, !!s.moved) }
    for (const g of groups) {
      const r = solve(g, new Set())
      if (r) for (const i of g.verts) { B[i * 4] = r.sway[0]; B[i * 4 + 1] = r.sway[1]; if (r.swing) { B[i * 4 + 2] = r.swing[0]; S[i * 4 + 3] = r.swing[1]; B[i * 4 + 3] = r.swing[2] } }
      put(g.verts, r, stillOf(g))
    }
    for (let i = 0; i < n * 4; i++) bind[i] = Math.max(0, Math.min(65535, ((i & 3) === 2 ? B[i] / reach : B[i]) * 65535))
    // Four-dimensional vertices: the offset to their anchor, and their fourth coordinate packed over the mode (1 perspective, 2 slices, 3 flat).
    let hyper = null
    if (this.hyped) { hyper = new Int16Array(n * 4); const H4 = this.hypA; for (let i = 0; i < n; i++) { const j = i * 5, mode = H4[j + 4]; if (!mode) continue; for (let c = 0; c < 3; c++) hyper[i * 4 + c] = q(H4[j + c]); hyper[i * 4 + 3] = Math.max(-8191, Math.min(8191, Math.round(H4[j + 3] / box * 8191))) * 4 + mode } }
    const a = this.solid.length, b = this.veil.length, index = new Uint32Array(a + b + this.clear.length); index.set(this.solid); index.set(this.veil, a); index.set(this.clear, a + b)
    return { count: n, position: this.posA.slice(0, n * 3), normal: this.norA.slice(0, n * 3), ink: u8(ink, n * 4), glow: u8(glow, n * 4), skin: u8(this.skinA, n * 4), bind, root, ride, rise, hyper, eye: this.hyped ? this.eye4 || height : 0, box, index, solidCount: a, thinCount: b, glassCount: this.clear.length, min: lo, max: hi, height, reach, triangles: index.length / 3 }
  }
}
