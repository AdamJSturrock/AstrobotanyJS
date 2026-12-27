// Draws bleeding plants (src/fluids): trickles that creep down the real skin of the plant, drops that hang, neck and fall, threads, lumps, mirror
// balls, and puddles that spread, run together and reflect. Per plant: one draw for all that runs and falls, one per puddle, one for smoke.
// Shapes are built on the CPU each frame from what the simulation keeps, a few thousand points, and carried by the plant's own law of
// motion (src/motion.js), so blood stays on a leaf that sways. Nothing here runs, and no plant or material changes, until you wound something.
//
//   const fluids = createFluids(); fluids.wound(plantMesh, hit.point, hit.normal)     // hit: from a THREE.Raycaster
//   each frame: fluids.update(dt)
import * as THREE from 'three/webgpu'
import { bloodOf } from '../fluids/blood.js'
import { liquidOf } from '../fluids/liquids.js'
import { POOL } from '../fluids/pool.js'
import { createBleeding, radiusOf, woundsOf } from '../fluids/sim.js'
import { surfaceOfPlant } from '../fluids/surface.js'
import { hex } from '../core/color.js'
import { clamp, cross, mad, mix, norm, smooth } from '../core/math.js'
import { noise } from '../core/noise.js'
import { AIR, pose, WATER } from '../motion.js'
import { flowMaterial, fluidSky, poolMaterial, puffMaterial } from './fluids-look.js'
import { clock, world } from './material.js'

export { fluidSky }
const K = 16, UNIT = Array.from({ length: K }, (_, k) => [Math.cos(k / K * 6.2832), Math.sin(k / K * 6.2832)]), ARC = Array.from({ length: K }, (_, k) => k < 13 ? [-Math.sin((k / 12 - 0.5) * Math.PI), Math.cos((k / 12 - 0.5) * Math.PI)] : [(k - 14) * 0.7, -0.05]), BUMP = ARC.map(q => Math.max(0, q[1]) ** 0.8), { sin, cos, sqrt, max, min, abs, exp } = Math
/** rings: how many slices all liquid of one plant may use; puffs: smoke and spores; anchor: every how many steps of a trickle the plant's motion is worked out. */
export const FLUID_LEVELS = { low: { rings: 900, puffs: 28, anchor: 14, grid: 48 }, medium: { rings: 1700, puffs: 56, anchor: 9, grid: 72 }, high: { rings: 2800, puffs: 90, anchor: 6, grid: 96 } }

/** The mesh data bleeding needs, read back from a plant's geometry (packed by toGeometry). */
function dataOf(mesh) {
  const g = mesh.geometry, q = mesh.userData.plant, n = g.attributes.position.count, pull = (name, Type) => { const a = g.attributes[name], o = new Type(n * 4), src = a.data?.array ?? a.array, w = a.data?.stride ?? 4, at = a.offset ?? 0; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) o[i * 4 + k] = src[i * w + at + k]; return o }
  return { count: n, position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index.array, bind: g.attributes.bind.array, skin: pull('skin', Uint8Array), root: pull('root', Int16Array), ride: pull('ride', Int16Array), rise: pull('rise', Int16Array), ink: pull('ink', Uint8Array), box: q.box, height: q.height, reach: q.reach, min: q.lo, max: q.hi, genome: q.genome, water: !!q.water, body: { c: q.centre, r: q.radius, s: q.own }, triangles: q.triangles, ...(q.saw ? { saw: q.saw } : {}) }
}
const known = new WeakMap(), dataFor = mesh => { let d = known.get(mesh.geometry); if (!d) known.set(mesh.geometry, d = dataOf(mesh)); return d }

/** All liquid of one plant as one skin of closed rings. A ring is K points; a strip of rings begins and ends in a point, so strips need no index of their own. */
class Skin extends THREE.Mesh {
  constructor(rings, bead) {
    const n = rings * K, g = new THREE.BufferGeometry(), at = (name, Type, size, norm) => { const a = new THREE.BufferAttribute(new Type(n * size), size, norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a.array }, index = new Uint32Array((rings - 1) * K * 6)
    super(g, null); this.rings = rings; this.bead = bead; this.P = at('position', Float32Array, 3); this.N = at('normal', Float32Array, 3); this.I = at('ink', Uint8Array, 4, true); this.L = at('look', Uint8Array, 4, true); this.M = at('more', Uint8Array, 4, true); this.D = at('deep', Float32Array, 4); this.S = at('state', Float32Array, 4)
    for (let r = 0, q = 0; r < rings - 1; r++) for (let k = 0; k < K; k++) { const a = r * K + k, b = r * K + (k + 1) % K; index[q++] = a; index[q++] = b; index[q++] = a + K; index[q++] = b; index[q++] = b + K; index[q++] = a + K }
    g.setIndex(new THREE.BufferAttribute(index, 1)); this.frustumCulled = false; this.castShadow = false; this.r = 0; this.first = 0; this.paint = null
  }
  begin() { this.r = 0 }
  /** Start a strip in a liquid's colours. */
  strip(paint) { this.paint = paint; this.first = this.r }
  /** One ring of K points from f(k) -> writes [x, y, z] into out. s: thickness in beads, dryness, heat, eaten. */
  ring(f, thick = 1, dry = 0, heat = 1, eaten = 0) {
    if (this.r >= this.rings - 1) return false; const { P, I, L, M, D, S, paint: c } = this, o = this.r * K; for (let k = 0; k < K; k++) { const v = o + k; f(k, P, v * 3); const i = v * 4; I[i] = c.ink[0]; I[i + 1] = c.ink[1]; I[i + 2] = c.ink[2]; I[i + 3] = c.ink[3]; L[i] = c.look[0]; L[i + 1] = c.look[1]; L[i + 2] = c.look[2]; L[i + 3] = c.look[3]; M[i] = c.more[0]; M[i + 1] = c.more[1]; M[i + 2] = c.more[2]; M[i + 3] = c.more[3]; D[i] = c.deep[0]; D[i + 1] = c.deep[1]; D[i + 2] = c.deep[2]; D[i + 3] = this.bead; S[i] = thick; S[i + 1] = dry; S[i + 2] = heat; S[i + 3] = eaten } this.r++; return true
  }
  point(x, y, z, thick, dry, heat, eaten) { return this.ring((k, P, i) => { P[i] = x; P[i + 1] = y; P[i + 2] = z }, thick, dry, heat, eaten) }
  /** End a strip: normals from the points round about. Rings must run so that (next point) x (next ring) looks outwards. */
  close() {
    const { P, N, first, r } = this; if (r - first < 2) { this.r = first; return }
    const W = K * 3; for (let q = first; q < r; q++) { const o = q * W, on = q < r - 1 ? W : 0, back = q > first ? W : 0; for (let k = 0; k < W; k += 3) {
      const v = o + k, a = k === W - 3 ? o : v + 3, b = k ? v - 3 : o + W - 3, u = v + on, d = v - back, x1 = P[a] - P[b], y1 = P[a + 1] - P[b + 1], z1 = P[a + 2] - P[b + 2], x2 = P[u] - P[d], y2 = P[u + 1] - P[d + 1], z2 = P[u + 2] - P[d + 2]; let x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = sqrt(x * x + y * y + z * z)
      if (l < 1e-16) { const w = q === first ? first + 1 : r - 2, c = [0, 0, 0]; for (let j = 0; j < K; j++) for (let e = 0; e < 3; e++) c[e] += P[(w * K + j) * 3 + e] / K; x = P[v] - c[0]; y = P[v + 1] - c[1]; z = P[v + 2] - c[2]; l = Math.hypot(x, y, z) || 1; N[v] = x / l; N[v + 1] = y / l; N[v + 2] = z / l } else { N[v] = x / l; N[v + 1] = y / l; N[v + 2] = z / l }
    } }
  }
  end() { const g = this.geometry, n = this.r * K; g.setDrawRange(0, max(0, (this.r - 1) * K * 6)); this.visible = this.r > 1; for (const k of ['position', 'normal', 'ink', 'look', 'more', 'deep', 'state']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true } }
}

const byte = v => Math.round(clamp(v) * 255), paintOf = (l, blood, more = {}) => { const c = hex(blood.color), d = hex(blood.deep); return { ink: [...c.map(v => byte(sqrt(v))), byte(blood.glow / 1.6)], deep: d, look: [l.clarity, l.gloss, l.sheen, l.metal].map(byte), more: [l.shape.crust ?? 0, l.shape.foam ?? 0, more.crystal ?? 0, more.flesh ?? 0].map(byte) } }

/** One bleeding plant: a child of its mesh, so it stands where the plant stands. */
class Bleeder extends THREE.Group {
  constructor(fluids, mesh, options) {
    super(); const d = this.data = options.data ?? dataFor(mesh); this.fluids = fluids; this.level = fluids.level; this.sim = createBleeding(d, { plant: mesh, ...options }); this.name = 'bleeding'; this.skin = new Skin(this.level.rings, this.sim.bead); this.skin.material = fluids.flow; this.skin.renderOrder = 3; this.add(this.skin); this.patches = new Map(); this.anchors = null; this.pools = new Map(); this.shift = []; this.paints = new Map()
    const n = this.level.puffs, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const [k, s] of [['spot', 4], ['tint', 4], ['kind', 1]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a) } g.instanceCount = 0; this.smoke = new THREE.Mesh(g, fluids.puff); this.smoke.frustumCulled = false; this.smoke.renderOrder = 5; this.add(this.smoke); this.puffs = []; this.fume = 0; this.dice = 1
    this.sim.on('*', e => fluids.emit(e, this))
  }
  rnd(a = 0, b = 1) { this.dice = (this.dice * 16807) % 2147483647; return a + (b - a) * (this.dice / 2147483647) }
  colours(l, blood, more) { const key = l.id + blood.color + (more ? Object.entries(more).join() : ''); let c = this.paints.get(key); if (!c) this.paints.set(key, c = paintOf(l, blood, more)); return c }

  /** Where the plant's motion has carried every trickle and wound: a few points each through pose(), the rest between them. */
  carry() {
    const { runs, wounds } = this.sim, d = this.data, key = runs.length + ':' + (runs[runs.length - 1]?.id ?? 0) + ':' + wounds.length + ':' + (wounds[wounds.length - 1]?.id ?? 0)
    if (this.key !== key) {
      this.key = key; const list = []; for (const r of runs) { r.anchors = []; const m = r.path.n - 1; for (let i = 0; ; i = min(m, i + this.level.anchor)) { r.anchors.push(list.length); list.push([r.path.vertex[i], [r.path.at[i * 3], r.path.at[i * 3 + 1], r.path.at[i * 3 + 2]]]); if (i === m) break } } for (const w of wounds) { w.anchor = list.length; list.push([w.v, w.p]) }
      const n = list.length, take = (src, Type, s) => { const o = new Type(n * s); if (src) list.forEach(([v], i) => { for (let k = 0; k < s; k++) o[i * s + k] = src[v * s + k] }); return o }
      this.anchors = n ? { ...d, count: n, position: Float32Array.from(list.flatMap(q => q[1])), bind: take(d.bind, Uint16Array, 4), skin: take(d.skin, Uint8Array, 4), root: take(d.root, Int16Array, 4), ride: take(d.ride, Int16Array, 4), rise: take(d.rise, Int16Array, 4), hyper: null } : null
    }
    if (!this.anchors) return; const A = this.anchors, medium = world.medium.value, wet = medium < 0 ? d.water : medium > 0.5, env = { ...(wet ? WATER : AIR), strength: world.strength.value, dir: world.direction.value }, T = world.touch.value, touch = T.w > 0 && (d.genome.genes.shy ?? 0) ? { at: this.worldToLocal(new THREE.Vector3(T.x, T.y, T.z)).toArray(), w: T.w, began: world.touchTime.value.x, ended: world.touchTime.value.y, feel: world.feel.value } : null
    const Q = pose(A, { time: clock.t, season: world.season.value, env, follow: world.free.value < 0.5, touch }); for (let i = 0; i < Q.length; i++) { Q[i] -= A.position[i]; if (!Number.isFinite(Q[i])) Q[i] = 0 } this.moved = Q
  }
  off(r, i, out) { const a = this.level.anchor, u = min(i / a, r.anchors.length - 1), k = min(r.anchors.length - 1, Math.floor(u)), f = k === r.anchors.length - 2 ? (i - k * a) / max(1, r.path.n - 1 - k * a) : u - k, p = r.anchors[k] * 3, q = r.anchors[min(r.anchors.length - 1, k + 1)] * 3, M = this.moved; for (let c = 0; c < 3; c++) out[c] = M[p + c] * (1 - f) + M[q + c] * f; return out }

  /** Shape and place of a trickle at u steps along its path. */
  frame(r, u, F) {
    const { path } = r, n = path.n - 1, i = clamp(Math.floor(u), 0, n - 1), f = u - i, g = clamp(f), o = this.off(r, clamp(u, 0, n), this.shift), A = path.at, Q = path.normal, a = max(0, i - 1) * 3, b = i * 3, c = b + 3, d = min(n, i + 2) * 3, up = this.sim.bead * 0.04
    // A curve through the points for the place, an average of its neighbours for the way it faces.
    for (let k = 0; k < 3; k++) { const p0 = A[a + k], p1 = A[b + k], p2 = A[c + k], p3 = A[d + k]; F.d[k] = p2 - p1; F.p[k] = (f > 1 || f < 0 ? p1 + (p2 - p1) * f : p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))) + o[k]; const w0 = (1 - g) ** 2 / 2, w2 = g * g / 2, w1 = 1 - w0 - w2; F.n[k] = (Q[a + k] + Q[b + k]) * w0 + (Q[b + k] + Q[c + k]) * w1 / 2 * 1 + (Q[c + k] + Q[d + k]) * w2; F.s[k] = mix(path.side[b + k], path.side[c + k], g) }
    const l = Math.hypot(...F.n) || 1; for (let k = 0; k < 3; k++) { F.n[k] /= l; F.p[k] += F.n[k] * up } F.l = mix(path.sag[i * 2], path.sag[i * 2 + 2], g); F.r = mix(path.sag[i * 2 + 1], path.sag[i * 2 + 3], g); return F
  }
  /** A dome W wide each way and h high, lying on the skin at frame F. */
  dome(F, W, h, wide, thick, dry, heat, eaten) {
    const { p: [px, py, pz], n: [nx, ny, nz], s: [sx, sy, sz], l, r } = F, w = max(W, 1e-7), lap = w * 0.05 + h * 0.03, iw = w * w / (wide * wide)
    return this.skin.ring((k, P, i) => { const a = ARC[k][0], b = ARC[k][1], x = a * w, y = (a < 0 ? l : r) * min(2.2, a * a * iw) + (b > 0 ? BUMP[k] * h : b * h) - lap * (1 - max(0, b)); P[i] = px + sx * x + nx * y; P[i + 1] = py + sy * x + ny * y; P[i + 2] = pz + sz * x + nz * y }, thick, dry, heat, eaten)
  }
  drawRun(r) {
    const { l, path, film } = r, X = l.shape, S = this.skin, B = this.sim.bead, ds = path.step, F = this.F ??= { p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0], l: 0, r: 0 }, t = this.sim.time, w = r.w, set = w.clot; if (X.hold) return this.drawSlugs(r)
    const keep = X.film * B * X.bead * r.wide * 1.3 * ds, end = min(path.n - 1, r.s / ds), dryAt = i => clamp(max(set * (l.set === 'dry' || l.set === 'clot' ? 0.55 : l.set === 'skin' ? 0.8 : 0.1), 1 - film[i] / (keep * 0.45))), paint = this.colours(l, w.blood, l.set === 'crystal' && set > 0.3 ? { crystal: Math.round(smooth(0.3, 1, set) * 5) / 5 } : undefined)
    if (r.s < ds * 0.4 && !r.head) return; S.strip(paint); let top = 0, open = false
    const hv = i => { const a = film[max(0, i - 1)], b = film[i], c = film[min(path.n - 1, i + 1)]; return (a + b * 2 + c) / 4 }, R = Math.cbrt(max(0, r.head) / (4.19 * 0.62)), tail = X.beads || l.viscosity < 0.01 ? 3.2 : 2.1, bead = r.done ? 0 : R, back = r.s / ds - bead * tail / ds
    // Which way lies out: the ring runs from one side over the top to the other.
    const trailTo = r.done ? end : max(0, min(end, back)), quick = l.viscosity < 0.02
    const put = (u, extraW = 0, extraH = 0, W = null, H = null) => {
      const i = clamp(Math.floor(u), 0, path.n - 1), g = clamp(u - i), v = mix(hv(i), hv(min(path.n - 1, i + 1)), g), fill = v / keep; this.frame(r, u, F); let ww = r.wide * clamp(0.22 + 0.5 * sqrt(fill), 0, 1.75), hh = v / (ds * max(ww, r.wide * 0.3) * 1.5), dry = mix(dryAt(i), dryAt(min(path.n - 1, i + 1)), g)
      // Thin liquid breaks up into beads as it drains; sap leaves pearls that set; thick films wrinkle as they skin over.
      const q = noise(r.seed + 3, u * ds / B * (quick ? 0.55 : 0.4), 0.5); if (quick) { const k = smooth(1.6, 0.3, fill); ww *= 1 - k * 0.5 * smooth(0.25, -0.25, q); hh *= 1 + k * 1.4 * smooth(0, 0.4, q) } if (l.viscosity < 0.2) hh += B * 0.045; if (X.pearls) { const k = smooth(-0.05, 0.4, q); ww *= 0.55 + k * 1.05; hh *= 0.5 + k * 3.4 } if (X.glug) { const k = sin(u * ds / B * 0.75 - t * 0.35) * 0.5 + 0.5; ww *= 0.85 + k * 0.4; hh *= 0.8 + k * 0.75 } if (X.foam) { ww *= 1.15 + q * 0.5; hh *= 1.9 + q * 1.3 } if (l.set === 'skin' && !X.glug) hh *= 1 + set * 0.7 * sin(u * ds / B * 2.6 + q * 5) * (X.icicle ? 1 : 0.5)
      if (X.rise) { ww *= 0.75 + 0.35 * sin(u * 0.9 - t * 5 + r.seed); hh = max(hh, B * 0.18) * (1 + 0.5 * sin(u * 0.55 - t * 6)) }
      if (W !== null) { ww = max(ww * extraW, W); hh = max(hh * extraH, H) } ww *= smooth(-0.6, 1.4, u); const hot = X.crust ? clamp(1.02 - (r.done ? (end - u) * 0.004 + r.quiet * 0.12 : (r.s / ds - u) * ds / this.sim.size * 2.6) - set * 0.8 + sin(u * 0.5 - t * 0.7) * 0.08, 0.12, 1) : 1
      top = max(top, hh); return this.dome(F, max(ww, B * 0.05), max(hh, B * 0.012), r.wide, hh / B * 1.6, dry, hot, r.eat[i])
    }
    this.frame(r, 0, F); S.point(...F.p.map((v, k) => v - F.n[k] * B * 0.05), 0.2, 0, 1, 0); open = true
    const m = Math.floor(trailTo); const fine = this.level.rings > 1000 && ds > B * 0.5 ? 0.5 : 1; for (let i = 0; i <= m; i += fine) if (!put(i)) { open = false; break }
    if (open && bead > B * 0.06) { // the head: long behind, round in front, heavier the thicker the liquid
      const fat = X.head * bead, high = bead * (0.55 + 0.35 * min(1, X.head - 0.4)) * (l.viscosity > 1 ? 1.15 : 0.9), rows = 10; for (let q = 1; q <= rows; q++) { const x = q / rows * (1 + 1 / tail) - 1, a = x < 0 ? smooth(-1, 0.05, x) : sqrt(max(0, 1 - (x * tail) ** 2)), u = max(trailTo + 0.02 * q, r.s / ds + x * bead * tail / ds); put(u, x < 0 ? 1 : a, x < 0 ? 1 : a, fat * a * (x < 0 ? 0.35 + 0.65 * a : 1), high * a) }
    }
    if (r.done && r.end === 'lip' && !X.rise) { this.frame(r, path.n - 1, F); for (const k of [0.6, 0.3]) this.dome({ ...F, p: F.p.map((q, c) => q + F.d[c] * (1 - k) * 0.5 - F.n[c] * B * 0.05 * (1 - k)) }, r.wide * k * 0.6, B * 0.1 * k, r.wide, 0.3, 0, 1, 0) }
    this.frame(r, max(end, r.done ? 0 : r.s / ds + bead / ds), F); S.point(...F.p.map((v, k) => v - F.n[k] * B * 0.04), 0.1, 0, 1, 0); S.close()
    if (r.done && r.end !== 'ground' && !X.rise) this.hang(r)
  }
  /** Bubbles you can see from the side: froth heaps them on a trickle and on the ground; on tar a few slow ones swell and burst. */
  bubble(p, n, R, seed, l, blood) { const life = (this.sim.time * (l.shape.foam ? 0.13 : 0.22) + seed * 7.7) % 1, k = smooth(0, l.shape.foam ? 0.25 : 0.8, life) * smooth(1, 0.965, life); if (R * k < this.sim.bead * 0.07) return; this.lump(p.map((v, c) => v - n[c] * R * k * (l.shape.foam ? 0.5 : 1.05)), n, R * k, { flat: 0, paint: this.colours(l, blood), rows: 6 }) }
  drawFroth() {
    const { sim } = this, B = sim.bead, F = this.F ??= { p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0], l: 0, r: 0 }, any = q => { const v = sin(q * 91.7) * 43758.5; return v - Math.floor(v) }
    for (const r of sim.runs) { if (!r.l.shape.foam || r.w.heal > 0.6 || !r.s) continue; const n = min(34, Math.ceil(r.s / B * 2.4)), dry = 1 - r.w.clot * 0.6; for (let i = 0; i < n; i++) { const a = any(i + r.seed), b = any(i * 3.1 + r.seed), c = any(i * 7.3 + r.seed); if (a > dry) continue; const u = (i + b) / n * min(r.path.n - 1, r.s / r.path.step); this.frame(r, u, F); const x = (c - 0.5) * r.wide * 1.5, h = B * (0.75 - abs(c - 0.5) * 0.7); this.bubble(F.p.map((v, e) => v + F.s[e] * x + F.n[e] * h), norm(F.n.map((v, e) => v + F.s[e] * (c - 0.5))), B * (0.22 + 0.62 * b ** 3), a, r.l, r.w.blood) } }
    for (const p of sim.pools.values()) { const X = p.l.shape; if (!(X.foam || X.blister) || !p.volume || !p.mid) continue; const n = X.foam ? 30 : 5; for (let i = 0; i < n; i++) { const a = any(i + p.x * 9) * 6.2832, b = any(i * 3.7 + 2), c = any(i * 5.9 + 4), d = p.r * sqrt(b) * 0.9, x = p.mid[0] + cos(a) * d, z = p.mid[1] + sin(a) * d, y = p.depth(x, z); if (y > p.rest * 0.35) this.bubble([x, (this.fluids.ground?.(x, z) ?? 0) + min(y, p.rest) * 0.9, z], [0, 1, 0], B * (X.foam ? 0.28 + 0.7 * c ** 2 : 0.7 + 0.6 * c), c, p.l, p.blood) } }
  }
  /** What hangs from a lip: a drop that swells, sags and necks, or a thread that holds. */
  hang(r) {
    const { l, w } = r, X = l.shape, B = this.sim.bead, S = this.skin, o = this.off(r, r.path.n - 1, []), x = r.at[0] + o[0], y = r.at[1] + o[1], z = r.at[2] + o[2], paint = this.colours(l, w.blood), t = this.sim.time
    if (r.stream) { // honey's thread: thin and straight, thicker at the lip, circling at its foot
      const a = r.stream * 5.2 + r.seed, k = max(0.12, r.thin ?? 0.5), R = B * 1.15 * clamp(k * 1.4, 0.3, 1), y1 = r.land.y + B * 0.35, x1 = r.at[0] + cos(a) * R, z1 = r.at[2] + sin(a) * R, rows = 16; S.strip(paint); S.point(x, y + B * 0.2, z, 1, 0); for (let q = 0; q <= rows; q++) { const u = q / rows, s = B * (0.24 * k * (1 + exp(-u * 9) * 3.2 * min(1, X.width)) * (1 + 0.12 * sin(u * 26 - t * 5)) + 0.05), e = u ** 3; S.ring((c, P, i) => { P[i] = mix(x, x1, e) + (1 - u) * 0 + UNIT[c][0] * s; P[i + 1] = mix(y + B * 0.1, y1, u); P[i + 2] = mix(z, z1, e) + UNIT[c][1] * s }, 0.55, 0) } S.point(x1, y1 - B * 0.1, z1, 0.5, 0); S.close(); return
    }
    if (r.tip < r.vb * 0.03) return; const fill = clamp(r.tip / r.crit, 0, 1.3), R = radiusOf(r.tip), ice = X.icicle ? 1 + w.clot * 1.6 : 1, long = R * (0.9 + fill * (0.7 + l.string * 1.3)) * ice, sway = sin(t * 2.1 + r.seed) * long * 0.04, dry = w.clot * (l.set === 'skin' ? 0.8 : 0.3), hot = X.crust ? clamp(1 - w.clot * 0.9, 0.15, 1) : 1; S.strip(paint); S.point(x, y + R * 0.35, z, 0.6, dry, hot); const rows = 9
    for (let q = 0; q <= rows; q++) { const u = q / rows, neck = 0.75 - 0.3 * fill, a = ice > 1 ? mix(0.85, 0.12, u ** 0.8) * (u > 0.97 ? 0.6 : 1) : u < 0.55 ? mix(mix(0.9, neck, smooth(0, 0.3, u)), 1, smooth(0.15, 0.55, u)) : sqrt(max(0.0004, 1 - ((u - 0.55) / 0.45) ** 2)), s = R * a * (0.85 + 0.12 * fill); S.ring((c, P, i) => { P[i] = x + UNIT[c][0] * s + sway * u; P[i + 1] = y + R * 0.2 - u * (long + R * 0.2); P[i + 2] = z + UNIT[c][1] * s }, a * R / B * 1.7, dry, hot) } S.point(x + sway, y - long, z, 0.5, dry, hot); S.close()
  }
  /** A round lump: at p, standing along n, R its radius, with a wobble and a flattened foot. */
  lump(p, n, R, { flat = 0, wob = 0, seed = 0, paint, tilt = 0, jelly = 0, stretch = 0, heat = 1, dry = 0, rows = 10 }) {
    const S = this.skin, B = this.sim.bead, up = norm(n), a = norm(Math.abs(up[1]) < 0.9 ? cross([0, 1, 0], up) : cross([1, 0, 0], up)), b = cross(up, a), t = this.sim.time, tall = (1 - flat * 0.55) * (1 + wob * 0.32) * (1 + stretch), broad = (1 + flat * 0.42) * (1 - wob * 0.16) / sqrt(1 + stretch), lift = R * tall * (1 - flat * 0.12); S.strip(paint)
    const lean = wob * 0.25 * R + tilt; for (let q = 0; q <= rows; q++) { const th = q / rows * Math.PI, e = jelly ? 0.72 : 1, c = Math.sign(cos(th)) * abs(cos(th)) ** e, s = max(0, sin(th)) ** e, y = -c * R * tall + lift, k = R * s * broad, f = (y / (2 * R * tall)) ** 2 * lean; if (q === 0 || q === rows) { S.point(p[0] + up[0] * y + a[0] * f, p[1] + up[1] * y + a[1] * f, p[2] + up[2] * y + a[2] * f, R / B, dry, heat); continue }
      S.ring((j, P, i) => { const [u, v] = UNIT[j], w = k * (1 + (jelly ? 0.075 * sin(j / K * 6.2832 * 3 + seed * 3) + 0.05 * sin(j / K * 6.2832 * 2 + seed) + wob * 0.16 * cos(j / K * 6.2832 * 2 + seed + t) : 0)); for (let m = 0; m < 3; m++) P[i + m] = p[m] + up[m] * y + a[m] * (u * w + f) + b[m] * v * w }, R / B * s * 1.4, dry, heat) } S.close()
  }
  /** Slime holds hands with itself: sagging strings between neighbouring trickles, that thin and part as they drift from one another. */
  drawWebs(w) {
    const list = this.sim.runs.filter(r => r.w === w && !r.deep).sort((a, b) => (a.web ??= a.at[0] * w.axis[2] - a.at[2] * w.axis[0]) - (b.web ??= b.at[0] * w.axis[2] - b.at[2] * w.axis[0])), B = this.sim.bead, S = this.skin, t = this.sim.time, A = { p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0], l: 0, r: 0 }, C = { ...A, p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0] }
    for (let i = 0; i < list.length - 1; i++) for (let q = 0; q < 4; q++) {
      const a = list[i], b = list[i + 1], u = (0.16 + q * 0.21) * this.sim.size * 0.5, ua = u / a.path.step, ub = (u + sin(q * 2.3 + a.seed) * B * 2) / b.path.step; if (a.s < u * 1.05 || b.s < u * 1.05 || ua > a.path.n - 1 || ub > b.path.n - 1) continue; this.frame(a, ua, A); this.frame(b, max(0, ub), C)
      const gap = Math.hypot(A.p[0] - C.p[0], A.p[1] - C.p[1], A.p[2] - C.p[2]); if (gap < B * 1.2 || gap > B * 13) continue; const sag = gap * (0.3 + 0.12 * sin(q * 1.9 + b.seed)) + sin(t * 1.6 + q) * B * 0.12, thick = B * 0.2 * smooth(13 * B, 3 * B, gap), up = mad([0, 0, 0], A.n, B * 0.55), rows = 9, across = norm([C.p[0] - A.p[0], C.p[1] - A.p[1], C.p[2] - A.p[2]]), v = norm(cross(across, A.n)), n = norm(cross(v, across)); S.strip(this.colours(w.l, w.blood)); for (let k = 0; k <= rows; k++) { const f = k / rows, dip = 4 * f * (1 - f), c = [0, 1, 2].map(e => mix(A.p[e], C.p[e], f) + up[e] * (0.6 + dip) - (e === 1 ? sag * dip : 0)), s = thick * (1 + 2.2 * exp(-min(f, 1 - f) * 16) + (abs(f - 0.5) < 0.12 ? 0.5 : 0)); if (!k) S.point(...c, 0.4, 0); S.ring((j, P, o) => { const [x, y] = UNIT[j]; for (let e = 0; e < 3; e++) P[o + e] = c[e] + (v[e] * x + n[e] * y) * s }, 0.5, 0); if (k === rows) S.point(...c, 0.4, 0) } S.close()
    }
  }
  drawSlugs(r) {
    const { l, path } = r, X = l.shape, F = this.F ??= { p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0], l: 0, r: 0 }, paint = this.colours(l, r.w.blood), ds = path.step
    for (const g of r.slugs) { const R = radiusOf(g.vol); this.frame(r, min(path.n - 1, g.s / ds), F); const hang = g.hang ? smooth(0, 0.9, g.hang) : 0, n = norm([0, 1, 2].map(k => mix(F.n[k], k === 1 ? -1 : 0, hang * 0.8))); this.lump(F.p.map((v, k) => v - F.n[k] * R * 0.12), n, R, { flat: X.roll ? 0.12 : 0.4 * (1 - hang), wob: g.wob, seed: g.seed, paint, jelly: X.wobble, tilt: 0, stretch: hang * (X.wobble ? 0.45 : 0) }) }
  }
  drawDrop(d) {
    const { l, blood } = d.w, X = l.shape, B = this.sim.bead, S = this.skin, R = radiusOf(d.vol), o = this.shift; o[0] = o[1] = o[2] = 0; const fall = abs(d.y0 - d.p[1]); if (d.run && !d.bit && this.sim.runs.includes(d.run)) { this.off(d.run, d.run.path.n - 1, o); const k = d.L ? 1 : exp(-max(0, fall - R) / (this.sim.size * 0.12)); for (let c = 0; c < 3; c++) o[c] *= k }
    const x = d.p[0] + o[0], y = d.p[1] + o[1], z = d.p[2] + o[2], paint = this.colours(l, blood), speed = Math.hypot(...d.v) / sqrt(9.8 * this.sim.size), t = this.sim.time
    if (X.rise) { // a wisp: a long bright thread with a round head, coiling as it climbs
      const long = R * (5 + 5 * smooth(0, 1, d.t)), rows = 10; S.strip(paint); S.point(x, y - long, z, 0.2, 0); for (let q = 1; q <= rows; q++) { const u = q / rows, s = R * 0.62 * (u < 0.8 ? 0.12 + 0.88 * (u / 0.8) ** 1.7 : sqrt(max(0, 1 - ((u - 0.8) / 0.22) ** 2))), b = (1 - u) * R * 1.5, a = u * 5 - t * 2.6 + d.seed; S.ring((c, P, i) => { P[i] = x + cos(a) * b + UNIT[c][0] * s; P[i + 1] = y - long * (1 - u); P[i + 2] = z + sin(a) * b - UNIT[c][1] * s }, s / B, 0) } S.point(x, y + R * 0.15, z, 0.2, 0); S.close(); return
    }
    if (d.L) { // on its thread, or with the thread's end still trailing
      const y1 = d.y0 + o[1] + B * 0.15, len = max(R, y1 - y), rows = 15, thin = max(0.07, min(0.8, 0.95 * R / B * exp(-len / (R * (2 + l.string * 4))))) * B, web = X.bounce ? 0.75 : 1; S.strip(paint); S.point(x, y1 + B * 0.1, z, 0.5, 0); const x0 = d.run ? d.run.at[0] + o[0] : x, z0 = d.run ? d.run.at[2] + o[2] : z
      for (let q = 0; q <= rows; q++) { const mark = y + R * 2.1, yy = len > R * 2.6 ? (q < 5 ? mix(y1, mark, (q / 5) ** 1.3) : mix(mark, y - R, sin((q - 5) / (rows - 5) * Math.PI / 2))) : mix(y1, y - R, q / rows), u = (y1 - yy) / max(1e-6, y1 - y + R), below = (yy - y) / R, ball = abs(below) < 1 ? R * sqrt(1 - below * below) : 0, top = (d.run?.wide ?? B) * 0.75 * exp(-(y1 - yy) / (B * 1.1)), neck = R * exp(-max(0, below - 0.55) / 0.55) * (below > 0.4 ? 0.9 : 0), s = max(thin * web * (1 + 0.15 * sin(u * 30 + t * 3)), ball, top, neck) * (q === rows ? 0.35 : 1); S.ring((c, P, i) => { P[i] = mix(x0, x, u) + UNIT[c][0] * s; P[i + 1] = yy; P[i + 2] = mix(z0, z, u) + UNIT[c][1] * s }, s / B * 1.5, 0) } S.point(x, y - R * 1.04, z, 0.5, 0); S.close(); return
    }
    if (X.wobble) return this.lump([x, y - R, z], [0, 1, 0], R, { flat: 0, wob: d.wob, seed: d.seed, paint, jelly: 1, stretch: min(0.25, speed * 0.2) })
    // Free: a ball that shivers, with the tail it was let go by, longer the thicker it is.
    const tail = l.metal ? 0.05 : (d.bit ? 0.3 : 1.1 * exp(-d.t * (l.viscosity > 0.5 ? 1.6 : 7)) + min(0.5, speed * 0.3)), long = R * (1 + tail * 1.7), wob = d.wob * 0.16, rows = d.bit ? 5 : 9, v = d.bit && speed > 0.05 ? norm(d.v) : [0, -1, 0], a = norm(Math.abs(v[1]) < 0.95 ? cross([0, 1, 0], v) : [1, 0, 0]), b = cross(v, a), hot = X.crust ? 0.95 : 1; S.strip(paint)
    for (let q = 0; q <= rows; q++) { const th = q / rows * Math.PI, c = cos(th), s = q === 0 || q === rows ? 0 : sin(th) * (c < 0 ? 1 : (1 - c * min(0.75, tail * 0.75))), h = (c > 0 ? -c * long : -c * R) * (1 + wob), k = R * s * (1 - wob * 0.5); if (!s) S.point(x + v[0] * h, y + v[1] * h, z + v[2] * h, 0.6, 0, hot); else S.ring((j, P, i) => { const [m, n] = UNIT[j]; P[i] = x + v[0] * h + (a[0] * m + b[0] * n) * k; P[i + 1] = y + v[1] * h + (a[1] * m + b[1] * n) * k; P[i + 2] = z + v[2] * h + (a[2] * m + b[2] * n) * k }, k / B * 1.6, 0, hot) } S.close()
  }
  drawRope(rope) {
    const n = rope.at.length; if (n < 3) return; const S = this.skin, B = this.sim.bead, t = this.sim.time; S.strip(this.colours(rope.w.l, rope.w.blood)); const pool = this.sim.pools.get(rope.w.l.id), yOf = q => { const age = t - q.t; return rope.y + (pool ? pool.depth(q.x, q.z) * 0.8 : 0) + B * (0.95 * exp(-age * 0.55) - 0.12) }
    for (let i = 0; i < n; i++) { const q = rope.at[i], a = rope.at[max(0, i - 1)], b = rope.at[min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, sx = dz / l, sz = -dx / l, age = t - q.t, s = B * 0.27 * q.k * (0.6 + 0.4 * exp(-age * 0.3)) * (1 + age * 0.05), y = yOf(q); if (i === 0) S.point(q.x, y, q.z, 0.4, 0); S.ring((k, P, j) => { const [u, v] = UNIT[k]; P[j] = q.x + sx * u * s; P[j + 1] = y + v * s; P[j + 2] = q.z + sz * u * s }, 0.6, 0); if (i === n - 1) S.point(q.x, y, q.z, 0.4, 0) } S.close()
  }
  /** The crown a thin drop throws up where it lands. */
  drawCrown(s) {
    const { l, blood } = s.w, k = l.shape.splash ?? 0, age = (this.sim.time - s.t) / 0.3; if (!k || age > 1 || s.r < this.sim.bead * 0.3) return; const S = this.skin, B = this.sim.bead, R = s.r * (1.1 + age * 3.2 * (0.6 + k * 0.4)), h = s.r * 2.3 * k * sin(min(1, age * 1.05) * Math.PI) ** 0.8, [x, y, z] = s.p; S.strip(this.colours(l, blood)); S.point(x, y + B * 0.02, z, 0.2, 0)
    for (const [q, u] of [[0.8, 0], [0.92, 0.35], [1.12, 0.8], [1.24, 1], [1.17, 0.8], [1.02, 0.3], [1.02, 0]]) S.ring((c, P, i) => { const jag = u * (0.72 + 0.5 * (c % 2) + 0.2 * sin(c * 2.3 + s.t * 9)); P[i] = x + UNIT[c][0] * R * q; P[i + 1] = y + h * jag + B * 0.02; P[i + 2] = z + UNIT[c][1] * R * q }, 0.25, 0); S.point(x, y, z, 0.1, 0); S.close()
  }
  /** The wound: a torn mouth that follows the skin, with a raised lip, wet inside, closing over to a scar. */
  drawWound(w) {
    let patch = this.patches.get(w.id); const B = this.sim.bead, S = this.skin
    if (!patch) {
      const surf = surfaceOfPlant(this.data), a = norm(mad(w.axis, w.n, -(w.axis[0] * w.n[0] + w.axis[1] * w.n[1] + w.axis[2] * w.n[2]))), b = cross(w.n, a), rows = []; for (const q of [1.55, 1.22, 1, 0.84, 0.66, 0.42]) rows.push(UNIT.map(([u, v], k) => { const th = k / K * 6.2832, j = 1 + (0.13 * sin(th * 2 + w.seed * 3) + 0.09 * sin(th * 3 + w.seed)) * min(1, q), x = u * w.r * q * 1.18 * j, y = Math.sign(v) * abs(v) ** 1.25 * w.r * (q > 1 ? 0.55 + (q - 1) * 0.8 : q * 0.55) * j, o = mad(mad(mad(w.p, a, x), b, y), w.n, w.r * 1.2), h = surf.cast(o, w.n.map(e => -e), w.r * 3); return h ? { p: h.p, n: h.n } : { p: mad(mad(mad(w.p, a, x), b, y), w.n, -w.r * 0.35 * q * q), n: w.n } })); this.patches.set(w.id, patch = rows)
    }
    const heal = w.heal, open = 1 - heal * 0.92, o = w.anchor === undefined ? [0, 0, 0] : [0, 1, 2].map(k => this.moved?.[w.anchor * 3 + k] ?? 0), flesh = this.colours(w.l, w.blood, { flesh: 1 }), lip = [-0.05, 0.12 + heal * 0.05, 0.3, 0.16, 0.06, 0.05], deep = [0.9, 1, 0.95, 0.55, 0.22, 0.05], skinInk = [0, 1, 2].map(k => (this.data.ink?.[w.v * 4 + k] ?? flesh.ink[k])), lipInk = { ...flesh, ink: [...skinInk.map(v => v * 0.8), 0], look: [0, 90, 0, 0] }, rawInk = { ...flesh, ink: [...skinInk.map((v, k) => v * 0.45 + flesh.ink[k] * 0.4), flesh.ink[3]] }, ring = (row, h, thick, k = 1) => (S.paint = row < 2 ? lipInk : row === 2 ? rawInk : flesh, S).ring((c, P, i) => { const q = patch[row][c]; for (let e = 0; e < 3; e++) P[i + e] = mix(w.p[e], q.p[e], k) + o[e] + q.n[e] * h * w.r }, thick, 0, 1, w.eat * (row < 3 ? 0.9 : 0.3))
    S.strip(flesh); S.point(...w.p.map((v, e) => v + o[e] - w.n[e] * w.r * 0.25), 0.9, 0); for (let q = 0; q < 6; q++) ring(q, lip[q] * (0.5 + open * 0.5), mix(deep[q], 0.8, heal), q > 1 ? mix(0.35, 1, open) : 1); S.point(...w.p.map((v, e) => v + o[e] + w.n[e] * w.r * 0.06), mix(0.02, 0.8, heal), 0); S.close()
    const X = w.l.shape; if (X.hold) { if (w.mouth > w.crit * 0.02 || w.mouth > 0) { const R = radiusOf(w.mouth); if (R > B * 0.1) this.lump(w.p.map((v, e) => v + o[e] - w.n[e] * R * 0.2), w.n, R, { flat: X.wobble ? 0.2 : 0.05, wob: X.wobble ? 0.06 * sin(this.sim.time * 5) : 0, seed: w.seed, paint: this.colours(w.l, w.blood), jelly: X.wobble, tilt: 0 }) } return }
    // What wells up in it.
    const well = clamp(w.flow * 60 / (w.V0 / w.tau) * 1.5, 0, 1), h = (0.24 + 0.4 * well) * (1 - heal) * (w.clot > 0.95 && w.l.set === 'dry' ? 0.45 : 1); if (h < 0.03) return; const crystal = w.l.set === 'crystal' && w.clot > 0.3 ? { crystal: 1 } : undefined; S.strip(this.colours(w.l, w.blood, crystal)); S.point(...w.p.map((v, e) => v + o[e]), 0.2, 0); const dry = w.l.set === 'crystal' ? 0 : w.clot * 0.75, hot = X.crust ? 1 - w.clot * 0.75 : 1
    for (const [row, u] of [[2, 0], [3, 0.6], [4, 0.88], [5, 1]]) S.ring((c, P, i) => { const q = patch[row][c]; for (let e = 0; e < 3; e++) P[i + e] = q.p[e] + o[e] + q.n[e] * (0.06 + h * u * (X.crust || X.foam || X.glug ? 1.7 : 1)) * w.r }, 0.4 + h * u * 2, dry, hot); S.point(...w.p.map((v, e) => v + o[e] + w.n[e] * w.r * (0.07 + h * 1.04 * (X.crust || X.foam || X.glug ? 1.7 : 1))), 1 + h, dry, hot); S.close()
  }
  drawPools() {
    for (const [id, p] of this.sim.pools) {
      let m = this.pools.get(p); if (!m) {
        const n = POOL * POOL, map = new THREE.DataTexture(new Uint16Array(n * 4), POOL, POOL, THREE.RGBAFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true; const g = new THREE.PlaneGeometry(p.size, p.size, this.level.grid, this.level.grid).rotateX(-Math.PI / 2), a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) { u.setY(i, 1 - u.getY(i)); if (this.fluids.ground) a.setY(i, this.fluids.ground(a.getX(i) + p.x, a.getZ(i) + p.z)) }
        m = new THREE.Mesh(g, poolMaterial(map, { l: p.l, blood: p.blood, bead: this.sim.bead, size: p.size })); m.position.set(p.x, this.sim.bead * 0.06, p.z); m.renderOrder = 2; m.receiveShadow = true; m.userData.map = map; m.userData.seen = -1; m.name = `puddle of ${id}`; this.pools.set(p, m); this.add(m)
      }
      const f = m.material.userData.fluid; f.fire.value = p.fire * 0.9; if (p.w.blood !== p.blood || !m.userData.told) { m.userData.told = 1; f.color.value.setRGB(...hex(p.blood.color)); f.deep.value.setRGB(...hex(p.blood.deep)); f.glow.value = p.blood.glow } if (m.userData.seen === p.version) continue; m.userData.seen = p.version
      const D = m.userData.map.image.data, half = THREE.DataUtils.toHalfFloat, k = 1 / p.rest, last = p.l.shape.crust ? p.heat : p.pit; const [x0, z0, x1, z1] = p.box; for (let j = max(0, z0 - 2); j <= min(POOL - 1, z1 + 2); j++) for (let i = max(0, x0 - 2), q = j * POOL + i; i <= min(POOL - 1, x1 + 2); i++, q++) { D[q * 4] = half(min(9, p.h[q] * k)); D[q * 4 + 1] = half(p.wave[q]); D[q * 4 + 2] = half(p.stain[q]); D[q * 4 + 3] = half(last[q]) } m.userData.map.needsUpdate = true
    }
    for (const [p, m] of this.pools) if (![...this.sim.pools.values()].includes(p)) { m.geometry.dispose(); m.material.dispose(); m.userData.map.dispose(); m.removeFromParent(); this.pools.delete(p) }
  }
  puff(p, { v = [0, 0, 0], size = 1, grow = 0, life = 1.5, tint = [1, 1, 1], cover = 0, kind = 0, bright = 1 } = {}) { if (this.puffs.length >= this.level.puffs) this.puffs.shift(); this.puffs.push({ p: p.slice(), v, size: size * this.sim.bead, grow: grow * this.sim.bead, t: 0, life, tint, cover, kind, bright, seed: this.rnd(0, 9) }) }
  fumes(dt) {
    const { sim } = this, B = sim.bead, Sz = sim.size; this.fume += dt; const every = 0.07, F = { p: [0, 0, 0], n: [0, 0, 0], s: [0, 0, 0], d: [0, 0, 0] }
    while (this.fume > every) { this.fume -= every; for (const r of sim.runs) { const X = r.l.shape; if (!(X.smoke || X.haze || X.spores || X.ember) || (r.quiet > 2 && !X.smoke) || r.w.heal > 0.2) continue; if (this.rnd() > 0.16) continue; const u = this.rnd(0, min(r.path.n - 1, r.s / r.path.step)); this.frame(r, u, F); this.fumeAt(X, F.p, r.w) }
      for (const p of sim.pools.values()) { const X = p.l.shape; if (!p.volume || (!(X.smoke || X.spores || X.ember) && !p.fire) || this.rnd() > (p.fire ? 0.9 : 0.4)) continue; const a = this.rnd(0, 6.283), d = p.r * sqrt(this.rnd()), [x, z] = p.mid ?? [p.x, p.z], at = [x + cos(a) * d, this.fluids.ground?.(x, z) ?? 0, z + sin(a) * d]; if (p.depth(at[0], at[2]) < p.rest * 0.1) continue; if (p.fire) this.puff(at, { v: [0, Sz * 0.28, 0], size: this.rnd(2, 4.5) * (0.5 + p.fire * 0.5), grow: -2, life: this.rnd(0.5, 1), tint: [1, 0.34, 0.06], bright: 0.55 }); else this.fumeAt(X, at, p.w) }
      for (const d of sim.drops) if (d.w.l.shape.haze && this.rnd() < 0.3) this.puff(d.p, { size: 3.2, life: 0.7, tint: hex(d.w.blood.color), bright: 0.16 }) }
  }
  fumeAt(X, p, w) {
    const Sz = this.sim.size, c = hex(w.blood.color), night = fluidSky.night.value; if (X.smoke) { const g = X.crust ? [0.1, 0.09, 0.1] : c.map(v => 0.34 + v * 0.3), k = mix(1, 0.3, night); this.puff(p, { v: [Sz * 0.012, Sz * this.rnd(0.06, 0.12), 0], size: this.rnd(1.1, 2), grow: 2.6, life: this.rnd(1.4, 2.6), tint: g.map(v => v * k), cover: 1, bright: 0.2 * X.smoke / 0.6 }) }
    if (X.ember && this.rnd() < 0.5) this.puff(p, { v: [this.rnd(-1, 1) * Sz * 0.04, Sz * this.rnd(0.12, 0.25), this.rnd(-1, 1) * Sz * 0.04], size: 0.22, life: this.rnd(0.8, 1.6), tint: [1, 0.4, 0.08], bright: 2.2 }); if (X.spores && this.rnd() < 0.7) this.puff(p, { v: [this.rnd(-1, 1) * Sz * 0.035 + Sz * 0.02, Sz * this.rnd(0.02, 0.07), this.rnd(-1, 1) * Sz * 0.035], size: this.rnd(0.12, 0.24), life: this.rnd(2, 4), tint: hex(w.blood.light ?? '#ffffff'), bright: 0.9 }); if (X.haze) this.puff(p, { v: [0, Sz * 0.1, 0], size: this.rnd(2, 3.6), life: this.rnd(0.6, 1.2), tint: c, bright: 0.13 })
  }
  drawPuffs(dt) {
    const g = this.smoke.geometry, A = g.attributes.spot.array, T = g.attributes.tint.array, Q = g.attributes.kind.array; let n = 0; for (let i = this.puffs.length - 1; i >= 0; i--) { const q = this.puffs[i]; q.t += dt; if (q.t > q.life) { this.puffs.splice(i, 1); continue } const s = sin(q.seed + q.t * 1.7) * this.sim.size * 0.02; q.p[0] += (q.v[0] + s) * dt; q.p[1] += q.v[1] * dt; q.p[2] += (q.v[2] + s * 0.6) * dt; const u = q.t / q.life, a = smooth(0, 0.18, u) * smooth(1, 0.5, u) * q.bright; A.set([...q.p, max(1e-6, q.size + q.grow * u)], n * 4); T.set([q.tint[0] * a, q.tint[1] * a, q.tint[2] * a, q.cover * a], n * 4); Q[n] = q.kind; n++ }
    g.instanceCount = n; this.smoke.visible = n > 0; for (const k of ['spot', 'tint', 'kind']) g.attributes[k].needsUpdate = true
  }
  update(dt) {
    const { sim, skin } = this; sim.step(dt); this.carry(); skin.begin(); for (const w of sim.wounds) { this.drawWound(w); if (w.l.shape.web) this.drawWebs(w) } for (const r of sim.runs) this.drawRun(r); for (const d of sim.drops) this.drawDrop(d)
    for (const b of sim.balls) { const X = b.w.l.shape, R = radiusOf(b.vol), big = clamp(R / (sim.bead * 4.2)), y = (this.fluids.ground?.(b.x, b.z) ?? 0) + b.y - R * (X.roll ? 0.06 : 0.12); this.lump([b.x, y, b.z], [0, 1, 0], R, { flat: X.roll ? 0.1 + big * 0.75 : 0.5, wob: b.wob, seed: b.seed, paint: this.colours(b.w.l, b.w.blood), jelly: X.wobble }) }
    this.drawFroth(); for (const r of sim.ropes) this.drawRope(r); for (const s of sim.splashes) this.drawCrown(s); skin.end(); this.drawPools(); this.fumes(dt); this.drawPuffs(dt)
  }
  dispose() { this.skin.geometry.dispose(); this.smoke.geometry.dispose(); for (const m of this.pools.values()) { m.geometry.dispose(); m.material.dispose(); m.userData.map.dispose() } this.removeFromParent() }
}

/**
 * createFluids({ quality: 'low' | 'medium' | 'high', gravity, planet, seed, ground(x, z) (height, in the plant's space), stain(x, z, r, rgb, liquid) (your own
 * ground mask, world space), listen: { play, group }, on(event) }) -> fluids.
 * fluids.wound(mesh, point, normal, { size, depth, liquid, color, instance }) in world space; .cuts(mesh) opens every sawn, snapped or sliced end;
 * .listen(play) bleeds what is picked, snapped at and felled; .update(dt) once a frame; .on(type, f); .at(x, z); .light({ top, low, ground, key, night }); .clear(mesh?).
 */
export function createFluids({ quality = 'medium', gravity = 1, planet = null, seed = 1, ground = null, stain = null, listen = null, on = null } = {}) {
  const all = new Map(), listeners = new Map(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), P = new THREE.Vector3(), N = new THREE.Vector3(); let off = []
  const fluids = {
    level: FLUID_LEVELS[quality] ?? FLUID_LEVELS.medium, flow: flowMaterial(), puff: puffMaterial(), ground, sky: fluidSky, get plants() { return [...all.values()] },
    /** The Bleeder of a mesh (made when first asked for). instance: which copy of a createField(). */
    of(mesh, { instance = null, ...options } = {}) { const key = instance === null ? mesh : `${mesh.uuid}:${instance}`; let b = all.get(key); if (!b) { b = new Bleeder(fluids, mesh, { seed: seed + all.size * 7, gravity, planet, ground, ...options }); all.set(key, b); if (options.place) { b.position.set(options.place.x, options.place.y ?? 0, options.place.z); b.rotation.y = options.place.yaw ?? 0; b.scale.setScalar(options.place.scale ?? 1); options.parent.add(b) } else { if (instance !== null) { mesh.getMatrixAt(instance, M); M.decompose(b.position, b.quaternion, b.scale) } mesh.add(b) } b.updateWorldMatrix(true, false) } return b },
    wound(mesh, point, normal = null, { instance = null, ...options } = {}) { const b = fluids.of(mesh, { instance }); b.updateWorldMatrix(true, false); inv.copy(b.matrixWorld).invert(); P.copy(point).applyMatrix4(inv); if (normal) N.copy(normal).transformDirection(inv); return b.sim.wound(P.toArray(), normal ? N.toArray() : null, options) },
    /** What a ray (world space, a Raycaster's) meets on a plant: { point, normal, distance } or null. Quicker than a Raycaster on a mesh this fine. */
    hit(mesh, ray) { const b = fluids.of(mesh); b.updateWorldMatrix(true, false); inv.copy(b.matrixWorld).invert(); P.copy(ray.origin).applyMatrix4(inv); N.copy(ray.direction).transformDirection(inv); const h = surfaceOfPlant(b.data).cast(P.toArray(), N.toArray(), 1e4); if (!h) return null; const point = new THREE.Vector3(...h.p).applyMatrix4(b.matrixWorld); return { point, normal: new THREE.Vector3(...h.n).transformDirection(b.matrixWorld), distance: point.distanceTo(ray.origin) } },
    /** Wound every open end the plant already has. data: its mesh data, where team saw and team larder left their cuts. */
    cuts(mesh, data = mesh.userData.cuts ?? dataFor(mesh), options = {}) { const b = fluids.of(mesh); return woundsOf(data).map(({ point, normal, ...o }) => b.sim.wound(point, normal, { ...(o.color ? { color: '#' + new THREE.Color(...o.color).getHexString() } : {}), size: o.size, depth: o.depth, ...options })) },
    /** Bleed what a play (src/play) says was picked, snapped at or felled. parent: where to put it, usually layer.group. */
    listen(play, parent, { size = 1 } = {}) {
      const at = (e, local, o) => { const p = e.plant, k = p.kind, d = k.data?.d; if (!d || !k.geometry) return null; const b = fluids.of({ uuid: 'play', userData: {} }, { instance: p.id, data: whole(d, k), place: p, parent }); return b.sim.wound(local, null, { size, ...o }) }
      const whole = (d, k) => (d.normal ? d : Object.assign(d, { normal: k.geometry.attributes.normal.array, reach: d.reach ?? d.height * 0.5, body: d.body ?? { c: [0, d.height / 2, 0], r: d.height / 2, s: 0 }, water: !!d.water }))
      const mine = [play.on('picked', e => at(e, e.organ.at, { depth: 0.5, size: size * 0.8 })), play.on('felled', e => at(e, [0, e.plant.kind.height * 0.08, 0], { depth: 1, size: size * 1.4 })), ...['chop', 'dig'].map(k => play.on(k, e => at(e, [0, e.plant.kind.height * 0.12, 0], { depth: 0.4, size: size * 0.7 })))]; off.push(...mine); return () => mine.forEach(f => f())
    },
    update(dt) { for (const b of all.values()) b.update(Math.min(dt, 0.1)) },
    on(type, f) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(f); return () => listeners.get(type).delete(f) },
    emit(e, b) { const w = { ...e, at: P.set(...e.at).applyMatrix4(b.matrixWorld).toArray() }; if (stain && (e.type === 'drip' || e.type === 'puddle') && e.on !== 'plant') stain(w.at[0], w.at[2], e.r, hex(e.color), e.liquid); for (const k of [e.type, '*']) for (const f of listeners.get(k) ?? []) f(w) },
    /** What lies at a point of the world, from every plant: see bleeding.at(). */ at(x, z) { for (const b of all.values()) { P.set(x, 0, z); b.worldToLocal(P); const q = b.sim.at(P.x, P.z); if (q) return q } return null }, ignite(x, z) { let any = false; for (const b of all.values()) { P.set(x, 0, z); b.worldToLocal(P); any = b.sim.ignite(P.x, P.z) || any } return any },
    /** The light liquids mirror: any of top, low, ground, key (colours), power, night 0..1. */ light(o) { for (const k in o) { const u = fluidSky[k]; if (u.value.isColor) u.value.set(o[k]); else u.value = o[k] } },
    bloodOf: (mesh, options) => bloodOf(mesh.userData.plant.genome, { planet, ...options }), liquidOf,
    clear(mesh = null) { for (const [k, b] of all) if (!mesh || k === mesh || b.parent === mesh) { b.dispose(); all.delete(k) } }, dispose() { fluids.clear(); off.forEach(f => f()); off = []; fluids.flow.dispose(); fluids.puff.dispose() },
  }
  if (on) fluids.on('*', on); if (listen) fluids.listen(listen.play, listen.group); return fluids
}
