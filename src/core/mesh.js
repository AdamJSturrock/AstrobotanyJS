// The mesh every part writes into. One vertex buffer, three index lists: solid, thin (petals, veils: drawn from both sides)
// and glass (jelly and clear skins: you see what is inside; skin's soft sets how clear it is).
//
// Brush state is sticky: set ink / glow / skin / bind / flex, then write vertices.
//   at(frame, scale)          local space of the part being written (organs grow along +y)
//   ink(rgb, ao)              linear colour and baked occlusion 0..1
//   glow(rgb, amount)         bioluminescence, amount 0..1
//   skin(soft, gloss, pearl)  soft: light passes through. gloss: wet highlight. pearl: iridescence
//   bind(flex, phase)         how far the stem this part sits on sways (0 rooted .. 1 crown) and its rhythm
//   flex(amount, along, phase) the part's own swing: how far its TIP may drift (local units), where this vertex is along it 0..1, rhythm 0..1
import { dirToWorld, toWorld } from './math.js'

const STRIDE = { pos: 3, nor: 3, ink: 4, glow: 4, skin: 4, bind: 4 }
const ID = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }

export class PlantMesh {
  constructor() {
    this.n = 0; this.cap = 4096
    for (const k in STRIDE) this[k + 'A'] = new Float32Array(this.cap * STRIDE[k])
    this.solid = []; this.veil = []; this.clear = []; this.list = this.solid
    this.f = ID; this.k = 1
    this.c = [1, 1, 1, 1]; this.g = [0, 0, 0, 0]; this.s = [0.3, 0.4, 0, 0]; this.b = [0, 0, 0, 0]
  }
  at(f = ID, scale = 1) { this.f = f; this.k = scale; return this }
  ink(c, ao = 1) { const t = this.c; t[0] = c[0]; t[1] = c[1]; t[2] = c[2]; t[3] = ao; return this }
  glow(c, amount) { const t = this.g; if (!c || !amount) { t[3] = 0; return this } t[0] = c[0]; t[1] = c[1]; t[2] = c[2]; t[3] = amount; return this }
  skin(soft = 0.3, gloss = 0.4, pearl = 0) { const t = this.s; t[0] = soft; t[1] = gloss; t[2] = pearl; return this }
  bind(flex, phase) { this.b[0] = flex; this.b[1] = phase - Math.floor(phase); return this }
  flex(amount = 0, along = 0, phase = 0) { this.b[2] = amount * this.k; this.s[3] = along; this.b[3] = phase - Math.floor(phase); return this }
  thin(on = true) { this.list = on ? this.veil : this.solid; return this }
  glass(on = true) { this.list = on ? this.clear : this.solid; return this }
  grow() { this.cap *= 2; for (const k in STRIDE) { const a = new Float32Array(this.cap * STRIDE[k]); a.set(this[k + 'A']); this[k + 'A'] = a } }
  /** Write a vertex in local space; returns its index. */
  v(x, y, z, nx, ny, nz) {
    if (this.n === this.cap) this.grow()
    const i = this.n++, f = this.f, k = this.k, p = i * 3, q = i * 4
    x *= k; y *= k; z *= k
    this.posA[p] = f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z; this.posA[p + 1] = f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z; this.posA[p + 2] = f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z
    this.norA[p] = f.x[0] * nx + f.y[0] * ny + f.z[0] * nz; this.norA[p + 1] = f.x[1] * nx + f.y[1] * ny + f.z[1] * nz; this.norA[p + 2] = f.x[2] * nx + f.y[2] * ny + f.z[2] * nz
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
    const a = this.solid.length, b = this.veil.length, index = new Uint32Array(a + b + this.clear.length); index.set(this.solid); index.set(this.veil, a); index.set(this.clear, a + b)
    return { count: n, position: this.posA.slice(0, n * 3), normal: this.norA.slice(0, n * 3), ink: u8(ink, n * 4), glow: u8(glow, n * 4), skin: u8(this.skinA, n * 4), bind, index, solidCount: a, thinCount: b, glassCount: this.clear.length, min: lo, max: hi, height, reach, triangles: index.length / 3 }
  }
}
