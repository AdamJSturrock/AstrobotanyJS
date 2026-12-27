// Fallen leaves: what a plant drops, lying about. Two halves that match: real leaves, curled and overlapping, for the ground near the eye,
// and a seamless set of baked textures made of the very same leaves for everything further off.
//   leafLitter(genome | [genomes, leaf names, specs], { area, depth, age, season, ... }) -> { kinds, places, maps }
// No three.js here; src/three/litter.js draws it. The maps have the shape of bakeGround()'s (team ground), so any code for those takes these.
import { hex } from '../core/color.js'
import { clamp, cross, dot, mad, mix, norm, smooth, TAU } from '../core/math.js'
import { PlantMesh } from '../core/mesh.js'
import { noise } from '../core/noise.js'
import { Rng } from '../core/rng.js'
import { resolve } from '../genome.js'
import { grow } from '../grow.js'
import { CALM, riseFlags, ROLE } from '../motion.js'
import { encodePNG } from '../pipeline/png.js'
import { mix3, Print, scale3 } from './blade.js'
import { canvas, drawPrint } from './draw.js'
import { leafPrint, lookOf, lookOfPlant, stamp } from './leaf.js'
import { LEAVES } from './library.js'
import { wantedLeaf } from './match.js'
import { findLeaves } from './swap.js'
import { paint as rampsOf, PALETTES } from '../core/palette.js'

const { min, max, floor, ceil, sin, cos, abs, hypot, round, sqrt } = Math

/** The leaves a grown plant really has, as prints (leaf space, 1 long) with their size in metres: the middling ones, up to `most` that differ. */
export function leavesOf(genome, { most = 3, detail = 0.6 } = {}) {
  const d = genome.position ? genome : grow({ ...genome, genes: { ...genome.genes } }, { detail }), n = d.count, m = { n, posA: d.position, rootA: new Float32Array(n * 7), bindA: new Float32Array(n * 4), skinA: new Float32Array(n * 4), veil: [], solid: [], clear: [] }, roles = new Uint8Array(n), a = d.solidCount, b = a + d.thinCount
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) m.rootA[i * 7 + k] = d.root[i * 4 + k] / 32767 * d.box; m.rootA[i * 7 + 3] = abs(d.root[i * 4 + 3]); m.rootA[i * 7 + 6] = d.root[i * 4 + 3] >= 0 ? 1 : 0; for (let k = 0; k < 4; k++) { m.bindA[i * 4 + k] = d.bind[i * 4 + k] / 65535; m.skinA[i * 4 + k] = d.skin[i * 4 + k] / 255 } roles[i] = riseFlags(d.rise[i * 4 + 3]).role }
  for (let t = 0; t < d.index.length; t++) (t < a ? m.solid : t < b ? m.veil : m.clear).push(d.index[t])
  let found = findLeaves(m, roles); if (!found.length) { found = findLeaves(m, roles, (r, list) => r === ROLE.FLOWER || (r === ROLE.STEM && list === m.veil)); if (found.length < 3) found = [] } found = found.filter(l => l.verts.length >= 4 && l.verts.length < 4000 && l.size > d.height * 0.004); if (!found.length) return []
  found.sort((x, y) => x.size - y.size); const pick = [...new Set([0.5, 0.8, 0.3].slice(0, most).map(q => found[min(found.length - 1, floor(found.length * q))]))], SQ = v => (v / 255) ** 2
  return pick.map(l => {
    const q = new Print(), at = new Map(), rel = v => { const e = [0, 1, 2].map(k => d.position[v * 3 + k] - l.base[k]); return [dot(e, l.x) / l.size, dot(e, l.y) / l.size, dot(e, l.z) / l.size] }, turn = v => { const e = [0, 1, 2].map(k => d.normal[v * 3 + k]); return [dot(e, l.x), dot(e, l.y), dot(e, l.z)] }
    for (const v of l.verts) { const p = rel(v); at.set(v, q.v(p, turn(v), [0, 1, 2].map(k => SQ(d.ink[v * 4 + k])), d.ink[v * 4 + 3] / 255, [0, 1, 2].map(k => SQ(d.glow[v * 4 + k])), d.glow[v * 4 + 3] / 255, [0, 1, 2].map(k => d.skin[v * 4 + k] / 255), clamp(p[1]))) }
    for (const [from, to] of [[m.solid, q.solid], [m.veil, q.thin], [m.clear, q.glass]]) for (let t = 0; t < from.length; t += 3) if (at.has(from[t]) && at.has(from[t + 1]) && at.has(from[t + 2])) to.push(at.get(from[t]), at.get(from[t + 1]), at.get(from[t + 2]))
    return { print: q, size: l.size, id: `${d.genome.family}'s own` }
  })
}

const BROWN = [[0.36, 0.2, 0.08], [0.24, 0.12, 0.05], [0.42, 0.29, 0.13], [0.3, 0.13, 0.06]], ROT = [0.035, 0.024, 0.016], RIME = [0.72, 0.86, 0.97]
/**
 * What lying on the ground does to a leaf. dry 0..1 curls and browns it from the margin in, rot 0..1 darkens, flattens and dulls it, frost 0..1 whitens
 * what faces up, wet 0..1 darkens and polishes, glow 0..1 how much of its light it keeps. The print keeps its triangles.
 */
export function wither(q, { dry = 0, rot = 0, frost = 0, wet = 0, glow = 1, seed = 1 } = {}) {
  const r = new Rng('wither:' + seed), o = new Print(), n = q.n, a1 = r.range(0.4, 1.7) * dry * (1 - rot * 0.7), a2 = r.range(-0.5, 1.5) * dry * (1 - rot * 0.7), tw = r.range(-1, 1) * dry * 0.9, flat = mix(0.55, 0.12, rot), brown = r.pick(BROWN), s = r.range(0, 99), warm = r.range(0.75, 1.15)
  let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < n * 3; i++) { const v = q.pos[i], k = i % 3; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v } const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2, cz = (lo[2] + hi[2]) / 2, R = max(hi[0] - lo[0], hi[1] - lo[1]) / 2 || 1
  for (let i = 0; i < n; i++) {
    let x = (q.pos[i * 3] - cx) / R, y = (q.pos[i * 3 + 1] - cy) / R, z = (q.pos[i * 3 + 2] - cz) / R * flat; const e = hypot(x, y), rim = smooth(0.35, 1, e)
    const bend = (u, w, A) => { if (abs(A) < 1e-3) return [u, w]; const t = u * A; return [sin(t) / A - sin(t) * w, (1 - cos(t)) / A + cos(t) * w] }, t = tw * y, X = x * cos(t) - z * sin(t); z = x * sin(t) + z * cos(t); x = X; z += dry * (0.14 * noise(x * 2.2 + s, y * 2.2, 1) + 0.05 * noise(x * 6 + s, y * 6, 4)) * (1 - rot * 0.6);[y, z] = bend(y, z, a1);[x, z] = bend(x, z, a2)
    const spot = noise(x * 3 + s, y * 3, 7.7) * 0.5 + noise(x * 9 + s, y * 9, 2.2) * 0.25, gone = max(dry, rot), k = clamp(gone * 1.25 + rim * gone * 0.5 - 0.35 * (1 - gone) + spot * 0.5 * gone), old = clamp(rot * 1.1 + spot * rot * 0.5); let c = [q.ink[i * 4], q.ink[i * 4 + 1], q.ink[i * 4 + 2]]; const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15
    c = mix3(c, scale3(brown, warm * (0.55 + l * 1.6 + spot * 0.35)), k * 0.88); c = mix3(c, scale3(ROT, 0.7 + l * 2), old * 0.9); c = scale3(c, 1 - wet * 0.38); const up = abs(q.nor[i * 3 + 2]), ice = frost * clamp(0.35 + 0.5 * rim + spot * 0.7) * smooth(0.2, 0.9, up); c = mix3(c, RIME, ice)
    o.v([x * R + cx * 0, y * R, z * R], [q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2]], c, q.ink[i * 4 + 3] * (1 - 0.2 * rot), [q.glow[i * 4], q.glow[i * 4 + 1], q.glow[i * 4 + 2]], q.glow[i * 4 + 3] * glow, [q.skin[i * 3] * (1 - 0.6 * dry), clamp(q.skin[i * 3 + 1] * (1 - 0.75 * dry) * (1 - 0.5 * rot) + wet * 0.75 + ice * 0.3), q.skin[i * 3 + 2] * (1 - dry)], 0)
  }
  o.solid = q.solid.slice(); o.thin = q.thin.slice(); o.glass = q.glass.slice(); return smoothNormals(o)
}
function smoothNormals(o) { // after bending, sides are read off the triangles again
  const N = new Float64Array(o.n * 3), P = o.pos; for (const L of [o.solid, o.thin, o.glass]) for (let t = 0; t < L.length; t += 3) { const a = L[t] * 3, b = L[t + 1] * 3, c = L[t + 2] * 3, n = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += n[k] }
  for (let i = 0; i < o.n; i++) { const l = hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); if (l > 1e-14) for (let k = 0; k < 3; k++) o.nor[i * 3 + k] = N[i * 3 + k] / l } return o
}

/** How litter looks through its life and its year: what share lies in each state. age 0 just fallen, 0.5 dry, 1 leaf mould. */
export const LITTER_STAGES = { fresh: { dry: 0.05, rot: 0 }, turning: { dry: 0.45, rot: 0 }, dry: { dry: 1, rot: 0 }, rotting: { dry: 0.6, rot: 0.6 }, mould: { dry: 0.4, rot: 1 } }
const ORDER = Object.keys(LITTER_STAGES), stageAt = x => ORDER[clamp(round(x * 4), 0, 4)]
const asList = s => Array.isArray(s) ? s : [s]

/** The leaves a litter is made of. -> [{ id, print (fresh), size metres }] */
function sources(source, { level = 1, variants = 2 } = {}) {
  const out = []; for (const s of asList(source)) {
    if (typeof s === 'string' || s.outline || (s.group && s.id)) { const spec = typeof s === 'string' ? LEAVES[s] : s; if (!spec) throw new Error(`Unknown leaf "${s}"`); for (let v = 0; v < variants; v++) out.push({ id: spec.id ?? 'leaf', size: spec.size ?? 0.15, print: leafPrint(spec, { level, variant: v, face: 1 }) }); continue }
    const g = s.genome ?? s, want = !s.position && wantedLeaf(g)
    if (want) { const full = resolve(g), look = want.colours === 'own' ? lookOf(want.spec.colors) : lookOfPlant(rampsOf(typeof full.palette === 'string' ? PALETTES[full.palette] : full.palette, full.hue)); const size = leavesOf(s, { most: 1 })[0]?.size ?? want.spec.size ?? 0.15; for (let v = 0; v < variants; v++) out.push({ id: want.spec.id ?? 'leaf', size, print: leafPrint(want.spec, { level, variant: v, look, face: 1 }) }) } else out.push(...leavesOf(s, { most: variants + 1 }))
  }
  return out
}
const BY_SEASON = [{ age: -0.25, frost: 0 }, { age: 0, frost: 0 }, { age: 0.1, frost: 0 }, { age: 0.25, frost: 0.55 }] // Flush, Bloom, Spore, Dormant
const options = o => { const s = BY_SEASON[round(o.season ?? 1) & 3] ?? BY_SEASON[1]; return { seed: 1, depth: 1, wetness: 0, spread: 0.45, ...o, age: clamp((o.age ?? 0.4) + s.age), frost: o.frost ?? s.frost, glow: o.glow ?? 0.6 } }
/** States drawn for one litter, richest first in the middle of its age. */
function kindsOf(source, o, level) {
  const src = sources(source, { level, variants: asList(source).length > 1 ? 1 : 2 }), r = new Rng('kinds:' + o.seed), out = []; if (!src.length) return out
  const states = [...new Set([-1, -0.35, 0, 0.35, 1].map(k => stageAt(o.age + k * o.spread)))]
  for (const s of src) for (const st of states) { const S = LITTER_STAGES[st], away = abs(ORDER.indexOf(st) / 4 - o.age); out.push({ id: `${s.id}, ${st}`, stage: st, size: s.size, weight: Math.exp(-away * away * 14), print: wither(s.print, { ...S, frost: o.frost, wet: o.wetness, glow: S.rot ? o.glow * 0.4 : S.dry > 0.8 ? o.glow * 0.7 : o.glow, seed: `${o.seed}:${s.id}:${st}:${r.next()}` }) }) }
  return out
}

/** One print as mesh data for createPlant / createField: it lies still, whatever the wind does. */
export function leafMesh(print, { size = 1, name = 'Leaf', sway = 0, still = true, seed = 1 } = {}) {
  const m = new PlantMesh(), f = still ? { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] } : { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; m.bind(0, 0).head(false); const from = stamp(m, f, size, print, { sway }); m.markRole(from, still ? ROLE.STEM : ROLE.FLOWER)
  const d = m.finish(), c = [0, 1, 2].map(i => (d.min[i] + d.max[i]) / 2); return Object.assign(d, { genome: { family: 'leaf', seed, height: d.height, genes: { ...CALM }, palette: 'Kelp forge', hue: 0, name: { common: name, latin: '' } }, water: false, lamp: null, vein: [0.6, 1, 0.7], body: { c, r: max(...[0, 1, 2].map(i => d.max[i] - d.min[i])) / 2, s: 0 }, lenses: [] })
}

/**
 * leafLitter(source, options) -> { kinds: [{ id, stage, size, print, data, light (a lighter copy), matrices, count }], maps, depth, area }
 * source: a genome, grown mesh data, a leaf name, a leaf spec, or a list of them. Lengths in metres.
 * area 4 (a square that side, about the origin), depth 1 (layers of leaves: 0.3 a few, 1 covered, 2 deep), age 0..1, season 0..3, wetness 0..1, frost 0..1, glow 0..1,
 * height(x, z) the ground, heaps [{ x, z, r, h }] trunks and rocks that catch leaves, most 4000 leaves, level 1, bake: { size: 512 } or false for no maps.
 */
export function leafLitter(source, opts = {}) {
  const o = options(opts), area = o.area ?? 4, r = new Rng('litter:' + o.seed), level = o.level ?? 1, kinds = kindsOf(source, o, level), ground = o.height ?? (() => 0), heaps = o.heaps ?? []; if (!kinds.length) return { kinds: [], maps: null, depth: 0, area }
  // How big a leaf lies: its own flat picture's share of a square, for how many it takes to cover the ground.
  const cover = kinds.map(k => { let a = 0; const P = k.print.pos; for (const L of [k.print.solid, k.print.thin, k.print.glass]) for (let t = 0; t < L.length; t += 3) { const [i, j, l] = [L[t] * 3, L[t + 1] * 3, L[t + 2] * 3]; a += abs((P[j] - P[i]) * (P[l + 1] - P[i + 1]) - (P[j + 1] - P[i + 1]) * (P[l] - P[i])) / 2 } return max(0.02, a * (k.print.solid.length > k.print.thin.length ? 0.5 : 1)) * k.size * k.size }), W = kinds.reduce((s, k) => s + k.weight, 0), mean = kinds.reduce((s, k, i) => s + cover[i] * k.weight, 0) / W, count = min(o.most ?? 4000, ceil(o.depth * area * area / mean * 1.7))
  // A coarse map of how high the leaves already lie, so the next one rests on them and leans down their slope.
  const typical = sqrt(mean), cell = clamp(typical * 0.6, area / 220, area / 12), G = ceil(area / cell) + 1, pile = new Float32Array(G * G), at = (x, z) => { const i = clamp(round((x / area + 0.5) * (G - 1)), 0, G - 1), j = clamp(round((z / area + 0.5) * (G - 1)), 0, G - 1); return j * G + i }
  const drift = (x, z) => { let h = 0; for (const p of heaps) { const d = hypot(x - p.x, z - p.z) - p.r; if (d > -p.r * 0.2) h += (p.h ?? p.r * 0.5) * Math.exp(-((max(0, d) / (p.r * 0.7 + typical)) ** 2)) } return h }
  const raw = (x, z) => ground(x, z) + drift(x, z), list = kinds.map(() => [])
  for (let n = 0; n < count; n++) {
    let x, z; if (heaps.length && r.chance(0.35)) { const p = r.pick(heaps), a = r.range(0, TAU), d = p.r * r.range(0.95, 1) + abs(r.gauss()) * (p.r * 0.6 + typical * 1.5); x = p.x + cos(a) * d; z = p.z + sin(a) * d; if (abs(x) > area / 2 || abs(z) > area / 2) continue } else { x = r.range(-0.5, 0.5) * area; z = r.range(-0.5, 0.5) * area }
    if (o.within && !o.within(x, z)) continue; const patch = noise(x / typical * 0.13 + 5, z / typical * 0.13, 3); if (o.depth < 1.2 && patch < -0.15 && r.chance(-patch * 1.4)) continue
    if (heaps.some(p => hypot(x - p.x, z - p.z) < p.r * 0.93)) continue // inside a trunk
    let w = r.next() * W, k = 0; while (k < kinds.length - 1 && (w -= kinds[k].weight) > 0) k++
    const size = kinds[k].size * r.range(0.75, 1.2), e = max(size * 0.3, cell), hx = (raw(x + e, z) + pile[at(x + e, z)] - raw(x - e, z) - pile[at(x - e, z)]) / (2 * e), hz = (raw(x, z + e) + pile[at(x, z + e)] - raw(x, z - e) - pile[at(x, z - e)]) / (2 * e), j = 0.28 * (0.4 + pile[at(x, z)] / size), Y = norm([-hx * 0.9 + r.gauss() * j, 1, -hz * 0.9 + r.gauss() * j]), a = r.range(0, TAU), X0 = [cos(a), 0, sin(a)], X = norm(mad(X0, Y, -dot(X0, Y))), flip = r.chance(0.45) ? -1 : 1, Z = cross(X, Y)
    let rest = 0; for (const [u, v] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) rest = max(rest, pile[at(x + (X[0] * u + Z[0] * v) * size, z + (X[2] * u + Z[2] * v) * size)] * (u || v ? 0.75 : 1)); const y = raw(x, z) + rest + size * 0.02
    list[k].push(X[0] * size * flip, X[1] * size * flip, X[2] * size * flip, 0, Y[0] * size, Y[1] * size, Y[2] * size, 0, Z[0] * size * flip, Z[1] * size * flip, Z[2] * size * flip, 0, x, y, z, 1)
    const R = ceil(size * 0.3 / cell); for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) if (u * u + v * v <= R * R + 1) { const q = at(x + u * cell, z + v * cell); pile[q] = max(pile[q], rest + size * 0.045) }
  }
  const lights = o.light === false || level > 1 ? [] : kindsOf(source, o, 2) // the same leaves with a tenth of the triangles, for the ring beyond
  const out = kinds.map((k, i) => ({ id: k.id, stage: k.stage, size: k.size, print: k.print, data: leafMesh(k.print, { name: k.id }), light: lights[i] ? leafMesh(lights[i].print, { name: k.id }) : null, matrices: Float32Array.from(list[i]), count: list[i].length / 16 })).filter(k => k.count)
  return { kinds: out, maps: o.bake === false ? null : bakeLitter(source, { ...opts, ...(o.bake ?? {}) }), depth: o.depth, area }
}

/**
 * bakeLitter(source, { size 512, metres, depth, age, season, wetness, soil: ['#dark', '#light'], seed }) -> maps that repeat without a seam, in bakeGround()'s shape:
 * { size, metres, relief, colour, normal, glow (RGBA), roughness, height, occlusion, metal (a byte a pixel), recipe }. colour and glow are sRGB; normal has green up.
 */
export function bakeLitter(source, opts = {}) {
  const o = options(opts), n = o.size ?? 512, N = n * n, r = new Rng('bake:' + o.seed), kinds = kindsOf(source, o, 1); if (!kinds.length) return null
  const big = kinds.reduce((s, k) => s + k.size * k.weight, 0) / kinds.reduce((s, k) => s + k.weight, 0), metres = o.metres ?? +clamp(big * 9, 0.4, 6).toFixed(2), px = n / metres, C = canvas(n, n, true), [s0, s1] = (o.soil ?? ['#1c140e', '#4a3826']).map(hex)
  // Soil below: crumbs and hollows, made of waves that close on themselves.
  const h2 = (i, j, s) => { let v = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177) | 0; v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296 }
  const wave = (x, y, f, s) => { const X = x / n * f, Y = y / n * f, i = floor(X), j = floor(Y), u = X - i, v = Y - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), g = (a, b) => h2((i + a) % f, (j + b) % f, s); return mix(mix(g(0, 0), g(1, 0), U), mix(g(0, 1), g(1, 1), U), V) * 2 - 1 }, crumb = px * 0.012 * big / 0.12
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const v = wave(x, y, 9, 3) * 0.4 + wave(x, y, 31, 9) * 0.35 + wave(x, y, 83, 5) * 0.3 + wave(x, y, 190, 11) * 0.25, k = clamp(v * 0.6 + 0.4), c = mix3(s0, s1, k); C.z[i] = v * crumb * 1.6; C.ao[i] = 0.6 + 0.4 * k; for (let q = 0; q < 3; q++) C.ink[i * 3 + q] = c[q]; C.nor[i * 3 + 2] = 1; C.skin[i * 3 + 1] = 0.12 + o.wetness * 0.6 }
  // Leaf mould over the soil: scraps of the same leaves, black and small.
  const scraps = sources(source, { level: 1, variants: 1 }).map((s, i) => ({ size: s.size, print: wither(s.print, { dry: 0.5, rot: 0.85, frost: o.frost * 0.5, wet: o.wetness, glow: 0, seed: 'scrap' + i }) })), room = metres * metres / (big * big)
  for (let j = 0; j < min(1500, room * 14); j++) { const s = r.pick(scraps), S = s.size * px * r.range(0.22, 0.62), a = r.range(0, TAU), c = cos(a), q = sin(a), x = r.range(0, n), y = r.range(0, n), t = r.range(0.5, 1.5), z = C.z[(floor(y) % n) * n + (floor(x) % n)] + S * 0.03; drawPrint(C, s.print, [c * S, -q * S, 0, x, q * S, c * S, 0, y, 0, r.gauss() * 0.1 * S, S * 0.5, z], { id: 1, tint: [t, t * 0.95, t * 0.9] }) }
  const total = kinds.reduce((s, k) => s + k.weight, 0), area = kinds.map(k => k.size * k.size * 0.3), mean = area.reduce((s, a, i) => s + a * kinds[i].weight, 0) / total, count = min(6000, ceil(o.depth * metres * metres / mean * 2.3)), order = k => ORDER.indexOf(k.stage)
  for (let j = 0; j < count; j++) {
    // The oldest lie lowest: early leaves are drawn from the old end of the mix, the last from the young end.
    const f = j / count; let best = null, bw = Infinity; for (const k of kinds) { const lean = Math.exp(((f - 0.5) * -(order(k) - 2)) * 0.8) * k.weight, x = -Math.log(1 - r.next()) / lean; if (x < bw) { bw = x; best = k } }
    const S = best.size * px * r.range(0.75, 1.2), a = r.range(0, TAU), x = r.range(0, n), y = r.range(0, n), up = r.chance(0.55) ? 1 : -1, tx = r.gauss() * 0.16, ty = r.gauss() * 0.16, X = norm([cos(a), sin(a), tx]), Y0 = [-sin(a), cos(a), ty], Y = norm(mad(Y0, X, -dot(X, Y0))), Z = cross(X, Y)
    let rest = -1e9, sum = 0, m = 0; for (let q = 0; q < 9; q++) { const u = (q % 3 - 1) * 0.28 * S, v = (floor(q / 3) - 1) * 0.28 * S, i = ((floor(y + v) % n + n) % n) * n + ((floor(x + u) % n + n) % n); sum += C.z[i]; m++; rest = max(rest, C.z[i]) } const base = mix(sum / m, rest, 0.6) + S * 0.015, d = 0.82 + 0.3 * f
    drawPrint(C, best.print, [X[0] * S, Y[0] * S, Z[0] * S * up, x, X[1] * S, Y[1] * S, Z[1] * S * up, y, X[2] * S, Y[2] * S, Z[2] * S * up, base], { id: j + 2, tint: [d, d, d] })
  }
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { if (C.z[i] < lo) lo = C.z[i]; if (C.z[i] > hi) hi = C.z[i] } const span = max(1e-3, hi - lo), relief = span / px, h = Float32Array.from(C.z, z => (z - lo) / span)
  const blur = (A, R) => { let B = A; for (let p = 0; p < 2; p++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const O = new Float32Array(N), w = 2 * R + 1; for (let l = 0; l < n; l++) { let s = 0; const id = t => dx ? l * n + ((t % n) + n) % n : (((t % n) + n) % n) * n + l; for (let t = -R; t <= R; t++) s += B[id(t)]; for (let t = 0; t < n; t++) { O[id(t)] = s / w; s += B[id(t + R + 1)] - B[id(t - R)] } } B = O } return B }
  const near = blur(h, max(1, round(n / 200))), wide = blur(h, max(3, round(n / 40))), srgb = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055, byte = x => max(0, min(255, round(x * 255)))
  const out = { recipe: { kind: 'litter', name: 'Leaf litter', seed: o.seed, size: metres, relief, soft: 0.6, pulse: 0, colours: { rock: '#4a3826', rockDark: '#1c140e', rockPale: '#8a7458', leaf: '#6a5a2a', leafDark: '#2a2412', leafPale: '#b8a878', bark: '#3a2a1c', bone: '#c8b89a', pig: '#7a5a38', ice: '#dcecf4', glow: '#a0ffc0' } }, size: n, metres, relief, colour: new Uint8Array(N * 4), normal: new Uint8Array(N * 4), glow: new Uint8Array(N * 4), roughness: new Uint8Array(N), height: new Uint8Array(N), occlusion: new Uint8Array(N), metal: new Uint8Array(N) }
  for (let i = 0; i < N; i++) {
    const j = i * 4, dip = max(0, near[i] - h[i]) * 5 + max(0, wide[i] - h[i]) * 3.2, ao = 1 / (1 + dip * 2.2), x = i % n, y = (i / n) | 0, up = ((y + n - 1) % n) * n + x, dn = ((y + 1) % n) * n + x, le = y * n + (x + n - 1) % n, ri = y * n + (x + 1) % n
    let nx = C.nor[i * 3], ny = -C.nor[i * 3 + 1], nz = max(0.2, C.nor[i * 3 + 2]); if (!C.id[i]) { nx = (C.z[le] - C.z[ri]) / 2; ny = (C.z[dn] - C.z[up]) / 2; nz = 1 } const l = hypot(nx, ny, nz)
    for (let k = 0; k < 3; k++) { out.colour[j + k] = byte(srgb(clamp(C.ink[i * 3 + k] * (0.55 + 0.45 * ao), 0.002, 0.95))); out.glow[j + k] = byte(srgb(clamp(C.glow[i * 3 + k]))) } out.normal[j] = byte(nx / l * 0.5 + 0.5); out.normal[j + 1] = byte(ny / l * 0.5 + 0.5); out.normal[j + 2] = byte(nz / l * 0.5 + 0.5); out.colour[j + 3] = out.normal[j + 3] = out.glow[j + 3] = 255
    out.roughness[i] = byte(clamp(0.95 - C.skin[i * 3 + 1] * 0.75 - o.wetness * 0.15, 0.08, 1)); out.height[i] = byte(h[i]); out.occlusion[i] = byte(ao)
  }
  return out
}
/** The maps as PNG files: [{ name, data: Uint8Array }]. */
export async function litterPNGs(maps, name = 'leaf-litter') {
  const grey = a => { const o = new Uint8Array(a.length * 4); a.forEach((v, i) => { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255 }); return o }, out = []
  for (const k of ['colour', 'normal', 'roughness', 'height', 'occlusion', 'glow']) out.push({ name: `${name}-${k}.png`, data: await encodePNG(maps[k].length === maps.size ** 2 ? grey(maps[k]) : maps[k], maps.size, maps.size) }); return out
}
