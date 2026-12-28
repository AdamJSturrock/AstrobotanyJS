// Prep: real cuts of real pantry items, as loose pieces ("bits") that can be bent, cooked and put down. A bit is plain arrays: P, N flat
// points and normals, C [r, g, b, shade, glow r, g, b, amount, soft, gloss, pearl] a vertex (linear light), solid / thin / glass triangles.
import { clamp, cross, GOLDEN, mix, norm, smooth, sub } from '../core/math.js'
import { blend, hex, lin2lab, tune } from '../core/color.js'
import { fbm, noise } from '../core/noise.js'
import { growItem } from '../pantry/grow.js'
import { itemOf } from '../pantry/index.js'
import { clearBoard } from '../parts/larder.js'

const { min, max, abs, hypot, sin, cos, PI, floor, round } = Math
export const S = 11
/** Colours of an item, linear, with a dark and a light of each. */
export function hues(any) { const i = itemOf(any), k = i.colours, one = h => { const c = hex(h), [L, a, b] = lin2lab(c); return { c, dark: tune(c, -0.24, 1.15), light: tune(c, 0.16, 0.8), L, C: hypot(a, b), h: Math.atan2(b, a) } }; return { skin: one(k.skin), flesh: one(k.flesh), juice: one(k.juice), glow: one(k.glow) } }

/** A bit out of mesh data: crumbs and strands that do not touch the main body are left on the board. */
export function bitOf(d, { strays = false } = {}) {
  const n = d.count, up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }, I = d.index; for (let t = 0; t < I.length; t += 3) { const a = find(I[t]); up[find(I[t + 1])] = a; up[find(I[t + 2])] = a }
  // Boxes of the pieces; the widest is the body. A piece whose middle lies outside the body's box is a stray.
  const box = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let b = box.get(r); if (!b) box.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]); b[6]++; for (let k = 0; k < 3; k++) { const v = d.position[i * 3 + k]; b[k] = min(b[k], v); b[k + 3] = max(b[k + 3], v) } }
  const size = b => (b[3] - b[0] + 1e-4) * (b[4] - b[1] + 1e-4) * (b[5] - b[2] + 1e-4), body = [...box.values()].sort((a, b) => size(b) * b[6] ** 0.5 - size(a) * a[6] ** 0.5)[0], ok = new Set(); for (const [r, b] of box) { let inn = true; for (let k = 0; k < 3; k++) { const m = (b[k] + b[k + 3]) / 2, pad = (body[k + 3] - body[k]) * 0.04; if (m < body[k] - pad || m > body[k + 3] + pad || b[k + 3] - b[k] > (body[k + 3] - body[k]) * 1.35 + pad) inn = false } if (inn || strays) ok.add(r) }
  const to = new Int32Array(n).fill(-1), keep = []; for (let i = 0; i < n; i++) if (ok.has(find(i))) { to[i] = keep.length; keep.push(i) }
  const m = keep.length, P = new Float32Array(m * 3), N = new Float32Array(m * 3), C = new Float32Array(m * S), q = v => (v / 255) ** 2; keep.forEach((i, j) => { for (let k = 0; k < 3; k++) { P[j * 3 + k] = d.position[i * 3 + k]; N[j * 3 + k] = d.normal[i * 3 + k]; C[j * S + k] = q(d.ink[i * 4 + k]); C[j * S + 4 + k] = q(d.glow[i * 4 + k]); C[j * S + 8 + k] = d.skin[i * 4 + k] / 255 } C[j * S + 3] = d.ink[i * 4 + 3] / 255; C[j * S + 7] = d.glow[i * 4 + 3] / 255 })
  const end = [d.solidCount, d.solidCount + (d.thinCount ?? I.length - d.solidCount), I.length], out = [[], [], []]; for (let t = 0; t < I.length; t += 3) if (to[I[t]] >= 0) out[t < end[0] ? 0 : t < end[1] ? 1 : 2].push(to[I[t]], to[I[t + 1]], to[I[t + 2]])
  return { P, N, C, solid: out[0], thin: out[1], glass: out[2], juice: d.piece?.juice, flesh: d.piece?.flesh, skin: d.piece?.skin, glow: d.piece?.glow }
}
export const boundsOf = P => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3, v = P[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v } return { lo, hi, size: hi.map((v, k) => v - lo[k]), mid: hi.map((v, k) => (v + lo[k]) / 2) } }
/** Shape a bit: f([x, y, z]) -> [x, y, z]. Normals are made anew, cut edges stay crisp because the knife left them with points of their own. */
export function bend(b, f) { const P = Float32Array.from(b.P); for (let i = 0; i < P.length; i += 3) { const q = f([P[i], P[i + 1], P[i + 2]]); P[i] = q[0]; P[i + 1] = q[1]; P[i + 2] = q[2] } return { ...b, P, N: normals(P, b) } }
function normals(P, b) { const N = new Float32Array(P.length); for (const L of [b.solid, b.thin, b.glass]) for (let t = 0; t < L.length; t += 3) { const [i, j, k] = [L[t] * 3, L[t + 1] * 3, L[t + 2] * 3], c = cross([P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]], [P[k] - P[i], P[k + 1] - P[i + 1], P[k + 2] - P[i + 2]]); for (const v of [i, j, k]) { N[v] += c[0]; N[v + 1] += c[1]; N[v + 2] += c[2] } } for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]); if (l > 1e-20) { N[i] /= l; N[i + 1] /= l; N[i + 2] /= l } else { N[i] = b.N[i]; N[i + 1] = b.N[i + 1]; N[i + 2] = b.N[i + 2] } } return N }
/**
 * A bit with points that are too close to see apart made one: a grid `cells` across, faces that look different ways kept apart so that cut
 * edges stay sharp. For pieces the size of a thumbnail on a phone, which a knife leaves with ten thousand triangles.
 */
export function coarse(b, cells = 36) {
  const { lo, size } = boundsOf(b.P), g = max(...size) / cells, n = b.P.length / 3, seen = new Map(), to = new Int32Array(n), sum = []
  for (let i = 0; i < n; i++) { const x = b.N[i * 3], y = b.N[i * 3 + 1], z = b.N[i * 3 + 2], ax = abs(x) > abs(y) && abs(x) > abs(z) ? (x > 0 ? 0 : 1) : abs(y) > abs(z) ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5, k = ((floor((b.P[i * 3] - lo[0]) / g) * 512 + floor((b.P[i * 3 + 1] - lo[1]) / g)) * 512 + floor((b.P[i * 3 + 2] - lo[2]) / g)) * 6 + ax; let j = seen.get(k); if (j === undefined) { seen.set(k, j = sum.length); sum.push(new Float64Array(7 + S)) } to[i] = j; const s = sum[j]; s[0]++; for (let c = 0; c < 3; c++) { s[1 + c] += b.P[i * 3 + c]; s[4 + c] += b.N[i * 3 + c] } for (let c = 0; c < S; c++) s[7 + c] += b.C[i * S + c] }
  const m = sum.length, P = new Float32Array(m * 3), N = new Float32Array(m * 3), C = new Float32Array(m * S); sum.forEach((s, j) => { const l = hypot(s[4], s[5], s[6]) || 1; for (let c = 0; c < 3; c++) { P[j * 3 + c] = s[1 + c] / s[0]; N[j * 3 + c] = s[4 + c] / l } for (let c = 0; c < S; c++) C[j * S + c] = s[7 + c] / s[0] })
  const less = L => { const out = [], had = new Set(); for (let t = 0; t < L.length; t += 3) { const a = to[L[t]], q = to[L[t + 1]], c = to[L[t + 2]]; if (a === q || q === c || a === c) continue; const k = [a, q, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); out.push(a, q, c) } return out }
  return { ...b, P, N, C, solid: less(b.solid), thin: less(b.thin), glass: less(b.glass) }
}
/** Axes swapped: up is the old axis that now points up ('x', 'y', 'z'); a turn, never a mirror. */
const TO = { y: p => p, z: ([x, y, z]) => [x, z, -y], x: ([x, y, z]) => [y, x, -z] }
const turned = (b, up) => { const f = TO[up], T = A => { const o = new Float32Array(A.length); for (let i = 0; i < A.length; i += 3) o.set(f([A[i], A[i + 1], A[i + 2]]), i); return o }; return { ...b, P: T(b.P), N: T(b.N) } }
/** Middle on the origin, the longest level side `size` metres. */
function fitted(b, size, by = 'level') { const { size: s, mid } = boundsOf(b.P), k = size / (by === 'tall' ? s[1] : by === 'any' ? max(...s) : max(s[0], s[2])), P = new Float32Array(b.P.length); for (let i = 0; i < P.length; i++) P[i] = (b.P[i] - mid[i % 3]) * k; return { ...b, P, scale: k } }

const store = new Map(), keep = (key, make) => { if (store.has(key)) return store.get(key); const v = make(); store.set(key, v); if (store.size > 60) store.delete(store.keys().next().value); return v }
export const forgetBits = () => { store.clear(); clearBoard() }
/** The body of a whole item: where its flesh lies, without stalk and leaves. */
const bodyOf = item => keep('whole/' + item.id, () => { const d = growItem(item, { detail: 0.1 }), b = boundsOf(bitOf(d).P); return { ...b, mid: d.piece?.middle ?? b.mid } })
/**
 * cut(item, how, { size, detail, ...}) -> a bit, its middle at the origin, its face up, `size` metres across.
 *   whole | half | round (thick) | slab (long, wide, thick) | cube | stick | wedge (n to the fruit) | ring
 * thick, long, wide: shares of the item's own size. off: how far from the middle, -1..1, so that no two slices are the same.
 */
export function cut(any, how = 'whole', { size = 0.03, detail = 0.16, thick, long, wide, off = 0, n = 6, strays = false } = {}) {
  const item = itemOf(any); return keep([item.id, how, size, detail, thick, long, wide, off, n].join('/'), () => {
    const { mid: c, size: s, lo, hi } = bodyOf(item), go = cuts => { const d = growItem(item, { detail, cuts }); return bitOf(d, { strays }) }, band = (axis, a, b) => { const e = [0, 0, 0], f = [0, 0, 0]; e[axis] = 1; f[axis] = -1; return [[...e, a], [...f, -b]] }, half = [0, 1, 2].map(k => max(c[k] - lo[k], hi[k] - c[k]))
    if (how === 'whole') return fitted(go([]), size, 'any')
    if (how === 'half') { const across = s[1] > s[0] * 1.15; return fitted(across ? turned(go([[0, 0, -1, -c[2]]]), 'z') : go([[0, -1, 0, -c[1]]]), size) }
    if (how === 'round') { const t = (thick ?? 0.16) * min(s[0], s[1]), y = c[1] + off * half[1] * 0.6; return fitted(go(band(1, y - t / 2, y + t / 2)), size) }
    if (how === 'slab' || how === 'cube' || how === 'stick') {
      const L = long ?? (how === 'slab' ? 0.86 : how === 'stick' ? 0.8 : 0.42), wd = wide ?? (how === 'slab' ? 0.44 : how === 'stick' ? 0.2 : 0.42), a = s[1] > s[0] ? 1 : 0, b = 1 - a, base = min(s[0], s[1]), t = (thick ?? (how === 'slab' ? 0.12 : how === 'stick' ? 0.2 : 0.42)) * (how === 'cube' ? base : min(base, s[2])), z = c[2] + off * half[2] * 0.55, l = L * (how === 'cube' ? base : s[a]) / 2, w = wd * base / 2
      const b0 = turned(go([...band(2, z - t / 2, z + t / 2), ...band(a, c[a] - l, c[a] + l), ...band(b, c[b] - w, c[b] + w)]), 'z'); return fitted(a === 1 ? spin90(b0) : b0, size)
    }
    // A segment standing as it grew: its axis up, its skin outward (+x), for things that open like a flower.
    if (how === 'petal') { const a = PI / n, p = [sin(a), 0, cos(a)], q = [sin(a), 0, -cos(a)], o = c[0] + half[0] * 0.12; return fitted(go([[...p, p[0] * o + p[2] * c[2]], [...q, q[0] * o + q[2] * c[2]]]), size, 'any') }
    if (how === 'wedge') { const a = PI / n, A = [cos(a), 0, sin(a)], B = [cos(a), 0, -sin(a)]; void A; const p = [sin(a), 0, cos(a)], q = [sin(a), 0, -cos(a)]; void B; return fitted(lean(go([[...p, p[0] * c[0] + p[2] * c[2]], [...q, q[0] * c[0] + q[2] * c[2]]])), size, 'any') }
    throw new Error(`No cut called "${how}"`)
  })
}
const spin90 = b => { const T = A => { const o = new Float32Array(A.length); for (let i = 0; i < A.length; i += 3) { o[i] = A[i + 2]; o[i + 1] = A[i + 1]; o[i + 2] = -A[i] } return o }; return { ...b, P: T(b.P), N: T(b.N) } }
/** A wedge laid on its back: its thin edge up. */
const lean = b => { const T = A => { const o = new Float32Array(A.length); for (let i = 0; i < A.length; i += 3) { o[i] = A[i + 1]; o[i + 1] = -A[i]; o[i + 2] = A[i + 2] } return o }; return { ...b, P: T(b.P), N: T(b.N) } }

/**
 * A fillet: close flesh drawn off a fruit in one long pull of the knife, with the pale lines that run through it and its skin along one edge.
 * The colours are the item's; the shape is ours, because a fruit with a hollow or a stone in it falls apart cut this thin.
 */
export function fillet(any, { long = 0.055, wide = 0.026, thick = 0.005, seed = 1, nx = 26, nz = 12 } = {}) {
  const h = hues(any), deep = tune(h.flesh.c, -0.05, 1.3), pale = tune(h.flesh.light, 0.13, 0.42), P = [], C = [], tri = [], at = (s, t, top) => { const e = max(abs(s) ** 6, abs(t) ** 6), z = t * wide / 2 * (1 - 0.3 * abs(s) ** 5) * (1 + 0.06 * noise(s * 2 + seed, 1, 3)); return [s * long / 2 * (1 - 0.05 * t * t), (top ? 1 : -1) * thick / 2 * (1 - 0.55 * e), z] }
  const say = (s, t, side) => { const w = noise(s * 2.2 + seed, t * 1.7, seed * 3) * 0.5, q = abs(cos(PI * (s * 3.4 + 1.5 * abs(t + 0.12) + w))), line = smooth(0.9, 0.99, q) * (0.55 + 0.45 * smooth(-1, 0.4, t)), grain = 0.5 + 0.5 * noise(s * 30 + seed, t * 9, 2), c = blend(blend(deep, h.flesh.c, 0.25 + 0.5 * grain), pale, max(line, 0.35 * smooth(0.55, 1, abs(t)))), k = smooth(0.86, 0.93, t) * (side ? 1 : 0.85), o = blend(c, h.skin.c, k); C.push(o[0], o[1], o[2], 1, h.glow.c[0], h.glow.c[1], h.glow.c[2], 0.05 + 0.1 * line, 0.8, 0.95, 0) }
  for (const top of [true, false]) { const base = P.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const s = i / nx * 2 - 1, t = j / nz * 2 - 1; P.push(...at(s, t, top)); say(s, t, 0) } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; top ? tri.push(a, c, b, b, c, d) : tri.push(a, b, c, b, d, c) } }
  const rim = []; for (let i = 0; i < nx; i++) rim.push([i / nx * 2 - 1, -1]); for (let j = 0; j < nz; j++) rim.push([1, j / nz * 2 - 1]); for (let i = nx; i > 0; i--) rim.push([i / nx * 2 - 1, 1]); for (let j = nz; j > 0; j--) rim.push([-1, j / nz * 2 - 1])
  const base = P.length / 3, n = rim.length; for (const [s, t] of rim) for (const top of [true, false]) { P.push(...at(s, t, top)); say(s, t, 1) } for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + (i + 1) % n * 2; tri.push(a, b, a + 1, b, b + 1, a + 1) }
  const b = { P: Float32Array.from(P), C: Float32Array.from(C), solid: tri, thin: [], glass: [] }; return { ...b, N: normals(b.P, b) }
}

// ---- Cooking: what heat, smoke, sugar and time do to a surface. Each returns a new bit.
const paintWith = (b, f) => { const C = Float32Array.from(b.C), c = [0, 0, 0]; for (let i = 0, j = 0; i < C.length; i += S, j += 3) { c[0] = b.P[j]; c[1] = b.P[j + 1]; c[2] = b.P[j + 2]; f(C.subarray(i, i + S), c, [b.N[j], b.N[j + 1], b.N[j + 2]]) } return { ...b, C } }
const toward = (C, c, k) => { for (let i = 0; i < 3; i++) C[i] += (c[i] - C[i]) * k }
const CRUST = [hex('#3a1406'), hex('#1a0805'), hex('#a3521a')]
/** heat 0..1. Only the outside and the highest skin brown; the cut heart keeps its colour. sides: also the flanks. */
export const COOK = {
  raw: b => b,
  sear(b, { heat = 0.8, seed = 1, sides = 1, rim = false } = {}) { const { lo, hi, size } = boundsOf(b.P); return paintWith(b, (C, p, n) => { const e = abs(n[1]) > 0.5 ? 1 : sides, u = (p[1] - lo[1]) / size[1], edge = rim ? smooth(0.72, 0.97, max(abs(p[0] - (lo[0] + hi[0]) / 2) / size[0], abs(p[2] - (lo[2] + hi[2]) / 2) / size[2]) * 2) : 1, w = fbm(p[0] * 90 + seed, p[1] * 90, p[2] * 90, 3), k = clamp((0.72 + 0.9 * w) * heat * e * edge); toward(C, w > 0.12 ? CRUST[1] : CRUST[0], k * 0.86); toward(C, CRUST[2], k * (1 - k) * 0.9); C[7] *= 1 - k; C[8] *= 1 - 0.7 * k; C[9] = mix(C[9], 0.75, k) }) },
  roast(b, { heat = 0.7, seed = 1 } = {}) { const { lo, size } = boundsOf(b.P); return paintWith(b, (C, p, n) => { const u = (p[1] - lo[1]) / size[1], w = fbm(p[0] * 60 + seed, p[1] * 60, p[2] * 60, 3), k = clamp((smooth(0.35, 1, u) * 0.8 + 1.1 * w + 0.12) * heat); toward(C, k > 0.75 ? CRUST[1] : CRUST[0], k * 0.8); toward(C, CRUST[2], k * (1 - k) * 1.4); C[7] *= 1 - 0.8 * k; C[9] = mix(C[9], 0.85, 0.6) }) },
  boil: b => paintWith(b, C => { const g = C[0] * 0.3 + C[1] * 0.55 + C[2] * 0.15; for (let i = 0; i < 3; i++) C[i] = mix(C[i], g, 0.12) * 1.06; C[8] = min(1, C[8] + 0.3); C[9] = 0.92 }),
  cure: (b, { to = null } = {}) => paintWith(b, C => { if (to) toward(C, to, 0.25); C[8] = min(1, C[8] + 0.25); C[9] = 0.85; C[7] *= 1.15 }),
  frost: (b, { seed = 1 } = {}) => paintWith(b, (C, p, n) => { const k = clamp(smooth(-0.1, 0.8, n[1]) * 0.6 + 0.6 * noise(p[0] * 220 + seed, p[1] * 220, p[2] * 220)); toward(C, [0.82, 0.92, 1], k * 0.75); C[9] = 0.3 + 0.3 * k }),
  glaze: (b, { tint = [1, 0.6, 0.2], k = 0.35 } = {}) => paintWith(b, C => { toward(C, tint, k); C[9] = 1; C[8] = min(1, C[8] + 0.1) }),
}
export { blend, hex, tune, GOLDEN, norm, sub }
