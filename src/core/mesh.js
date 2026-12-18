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
import { dirToWorld, toWorld } from './math.js'

const STRIDE = { pos: 3, nor: 3, ink: 4, glow: 4, skin: 4, bind: 4, root: 7 }
const ID = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }

export class PlantMesh {
  constructor() {
    this.n = 0; this.cap = 4096
    for (const k in STRIDE) this[k + 'A'] = new Float32Array(this.cap * STRIDE[k])
    this.solid = []; this.veil = []; this.clear = []; this.list = this.solid
    this.f = ID; this.k = 1
    this.c = [1, 1, 1, 1]; this.g = [0, 0, 0, 0]; this.s = [0.3, 0.4, 0, 0]; this.b = [0, 0, 0, 0]; this.r = [0, 0, 0, 0, 1, 0]; this.held = false; this.part = 0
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
    this.rootA.set(this.r, i * 7); this.rootA[i * 7 + 6] = this.part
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
      const a = i & 3, b = this.bindA[i]
      ink[i] = a < 3 ? Math.sqrt(Math.max(0, this.inkA[i])) : this.inkA[i]
      glow[i] = a < 3 ? Math.sqrt(Math.max(0, this.glowA[i])) : this.glowA[i]
      bind[i] = Math.max(0, Math.min(65535, (a === 2 ? b / reach : b) * 65535))
    }
    // Pivot as a point in the plant's box, and its axis folded into one 16-bit number: sign bit is stem or part.
    const root = new Int16Array(n * 4), box = Math.max(hi[0], -lo[0], hi[1], -lo[1], hi[2], -lo[2]) * 1.02
    for (let i = 0; i < n; i++) {
      const j = i * 7, R = this.rootA, x = R[j + 3], y = R[j + 4], z = R[j + 5], l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / l, v = z / l
      if (y < 0) { const a = u; u = (1 - Math.abs(v)) * (a < 0 ? -1 : 1); v = (1 - Math.abs(a)) * (v < 0 ? -1 : 1) }
      for (let k = 0; k < 3; k++) root[i * 4 + k] = Math.max(-32767, Math.min(32767, Math.round(R[j + k] / box * 32767)))
      const code = Math.round((u * 0.5 + 0.5) * 127) * 256 + Math.round((v * 0.5 + 0.5) * 255); root[i * 4 + 3] = R[j + 6] ? Math.max(1, code) : -Math.max(1, code)
    }
    // What each part sits on. A part pulses about its own pivot, but that pivot sits on a body that swells, beats, grows and
    // shrinks too. side and tall split the pivot's offset from the pivot of the body under it into the share that moves with
    // that body's girth and the share that moves with its length, summed down the chain (a crystal on a disc on a stem rides
    // all three). ride.w holds the deepest body's flex and whether it is a stem (+) or a part (-); rise.w its beat phase. A
    // part also takes its stem flex and rhythm from the spot it sits on, so the wind moves the two together.
    // The body is the nearest stem within reach of the pivot, else the nearest part built before it, else after it.
    const ride = new Int16Array(n * 4), rise = new Int16Array(n * 4), P = this.posA, R = this.rootA, B = this.bindA, S = this.skinA, tol = height * 0.1, cell = height * 0.02, floor = height * 0.002
    const q = v => Math.max(-32767, Math.min(32767, Math.round(v / box * 32767))), K = Math.ceil(tol / cell)
    const cellOf = v => Math.floor(v / cell), key3 = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0
    const stems = new Map(), parts = new Map(), keyOf = new Array(n), groups = new Map()
    for (let i = 0; i < n; i++) {
      const grid = R[i * 7 + 6] ? parts : stems, h = key3(cellOf(P[i * 3]), cellOf(P[i * 3 + 1]), cellOf(P[i * 3 + 2])); (grid.get(h) ?? grid.set(h, []).get(h)).push(i)
      if (!R[i * 7 + 6]) continue
      const key = keyOf[i] = `${root[i * 4]},${root[i * 4 + 1]},${root[i * 4 + 2]},${root[i * 4 + 3]}`; let g = groups.get(key); if (!g) groups.set(key, g = { first: i, verts: [] }); g.verts.push(i)
    }
    // Nearest vertex in a grid within tol that passes ok(), searching shells of cells outwards and stopping once nothing closer can remain.
    const nearest = (grid, x, y, z, ok) => {
      const cx = cellOf(x), cy = cellOf(y), cz = cellOf(z); let best = tol * tol, at = -1
      for (let k = 0; k <= K; k++) {
        for (let dx = -k; dx <= k; dx++) for (let dy = -k; dy <= k; dy++) for (let dz = -k; dz <= k; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== k) continue
          for (const s of grid.get(key3(cx + dx, cy + dy, cz + dz)) ?? []) { const e = (P[s * 3] - x) ** 2 + (P[s * 3 + 1] - y) ** 2 + (P[s * 3 + 2] - z) ** 2; if (e < best && ok(s)) { best = e; at = s } }
        }
        if (at >= 0 && Math.sqrt(best) <= k * cell) break
      }
      return at
    }
    const solve = (g, busy) => {
      if (g.done !== undefined) return g.done
      if (busy.has(g)) return null
      busy.add(g); g.done = null
      const j = g.first * 7, x = R[j], y = R[j + 1], z = R[j + 2], key = keyOf[g.first]
      if (y > floor) {
        let at = nearest(stems, x, y, z, () => true)
        if (at < 0) at = nearest(parts, x, y, z, s => s < g.first && keyOf[s] !== key)
        if (at < 0) at = nearest(parts, x, y, z, s => keyOf[s] !== key)
        if (at >= 0) {
          const t = at * 7, o = [x - R[t], y - R[t + 1], z - R[t + 2]], deep = R[t + 6] ? solve(groups.get(keyOf[at]), busy) : null
          let side = o, tall = [0, 0, 0]
          if (R[t + 6]) { const ax = [R[t + 3], R[t + 4], R[t + 5]], l = Math.hypot(...ax) || 1, h = (o[0] * ax[0] + o[1] * ax[1] + o[2] * ax[2]) / l; tall = ax.map(v => v / l * h); side = o.map((v, c) => v - tall[c]) }
          const flex = deep ? deep.sway[0] : B[at * 4], phase = deep ? deep.sway[1] : B[at * 4 + 1], beat = ((B[at * 4 + 1] - S[at * 4 + 3] * 0.22 - B[at * 4] * 0.15) % 1 + 1) % 1
          g.done = deep ? { side: side.map((v, c) => v + deep.side[c]), tall: tall.map((v, c) => v + deep.tall[c]), stem: deep.stem, flex: deep.flex, beat: deep.beat, sway: [flex, phase] }
            : { side, tall, stem: !R[t + 6], flex, beat, sway: [flex, phase] }
        }
      }
      busy.delete(g); return g.done
    }
    for (const g of groups.values()) {
      const r = solve(g, new Set()); if (!r) continue
      for (const i of g.verts) {
        B[i * 4] = r.sway[0]; B[i * 4 + 1] = r.sway[1]
        for (let c = 0; c < 2; c++) bind[i * 4 + c] = Math.max(0, Math.min(65535, r.sway[c] * 65535))
        for (let c = 0; c < 3; c++) { ride[i * 4 + c] = q(r.side[c]); rise[i * 4 + c] = q(r.tall[c]) }
        ride[i * 4 + 3] = Math.round(16 + Math.max(0, Math.min(1, r.flex)) * 32000) * (r.stem ? 1 : -1); rise[i * 4 + 3] = Math.round(r.beat * 32767)
      }
    }
    const a = this.solid.length, b = this.veil.length, index = new Uint32Array(a + b + this.clear.length); index.set(this.solid); index.set(this.veil, a); index.set(this.clear, a + b)
    return { count: n, position: this.posA.slice(0, n * 3), normal: this.norA.slice(0, n * 3), ink: u8(ink, n * 4), glow: u8(glow, n * 4), skin: u8(this.skinA, n * 4), bind, root, ride, rise, box, index, solidCount: a, thinCount: b, glassCount: this.clear.length, min: lo, max: hi, height, reach, triangles: index.length / 3 }
  }
}
