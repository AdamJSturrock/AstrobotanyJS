// Where on its body a plant lets things go. Read from the finished mesh, so it works for every family, also ones not written yet:
// each vertex knows its organ (ROLE), the pivot its part grows from and that part's axis, its colour and its light.
// The same mesh always gives the same points. Costs some tens of milliseconds, once per species.
import { ROLE } from '../motion.js'
import { releaseOf } from './releases.js'

const { abs, floor, hypot, max, min, round, sqrt } = Math
const norm = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** A steady 0..1 number for a whole one. */
const chance = i => { let h = Math.imul(i + 1, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; return (h >>> 0) / 4294967296 }

/** The body, once: organ of every vertex, its parts (vertices that share a pivot) and its pieces (vertices of one unbroken surface). */
const seen = new WeakMap()
function bodyOf(d) {
  if (seen.has(d)) return seen.get(d)
  const n = d.count, P = d.position, role = new Uint8Array(n), group = new Int32Array(n).fill(-1), groups = [], by = new Map(), k = d.box / 32767, K = d.root, box = [0, 1, 2].map(a => d.max[a] - d.min[a])
  for (let i = 0; i < n; i++) {
    const w = d.rise ? d.rise[i * 4 + 3] : 0, c = w < 0 ? w + 65535 : w; role[i] = (c >> 2) & 7; const j = i * 4
    if (K[j + 3] <= 0 || role[i] === ROLE.FALL) continue
    const key = ((K[j] + 32768) * 65536 + K[j + 1] + 32768) * 65536 + K[j + 2] + 32768; let g = by.get(key)
    if (g === undefined) {
      by.set(key, g = groups.length); const code = K[j + 3], u = floor(code / 256) / 127 * 2 - 1, v = code % 256 / 255 * 2 - 1, y = 1 - abs(u) - abs(v), a = y < 0 ? [(1 - abs(v)) * (u < 0 ? -1 : 1), y, (1 - abs(u)) * (v < 0 ? -1 : 1)] : [u, y, v]
      groups.push({ r: [K[j] * k, K[j + 1] * k, K[j + 2] * k], a: norm(a), role: role[i], verts: [], R: 0, up: 0 })
    }
    group[i] = g; groups[g].verts.push(i)
  }
  for (const g of groups) { // how big each part is, and which way along its axis it grew
    let s = 0, h = 0; for (const i of g.verts) { const q = [P[i * 3] - g.r[0], P[i * 3 + 1] - g.r[1], P[i * 3 + 2] - g.r[2]]; s += dot(q, q); h += dot(q, g.a) }
    g.R = sqrt(s / g.verts.length) * 1.3; if (h < 0) g.a = g.a.map(x => -x)
  }
  // Pieces: each surface is written in one go, so a run of vertices no triangle leaves is one piece.
  const span = new Int32Array(n), I = d.index; for (let i = 0; i < n; i++) span[i] = i
  for (let t = 0; t < I.length; t += 3) { const lo = min(I[t], I[t + 1], I[t + 2]), hi = max(I[t], I[t + 1], I[t + 2]); if (hi > span[lo]) span[lo] = hi }
  const pieces = []; for (let i = 0, end = -1, from = 0; i <= n; i++) { if (i > end || i === n) { if (i > from) pieces.push({ from, to: i }); from = i; if (i === n) break } if (span[i] > end) end = span[i] }
  for (const p of pieces) { p.lo = [1e9, 1e9, 1e9]; p.hi = [-1e9, -1e9, -1e9]; for (let i = p.from; i < p.to; i++) for (let a = 0; a < 3; a++) { const v = P[i * 3 + a]; if (v < p.lo[a]) p.lo[a] = v; if (v > p.hi[a]) p.hi[a] = v } p.size = hypot(...[0, 1, 2].map(a => p.hi[a] - p.lo[a])); p.role = role[p.from]; p.part = group[p.from] >= 0 }
  const b = { d, n, P, N: d.normal, role, group, groups, pieces, H: d.height, wide: max(box[0], box[2]), size: hypot(...box) }; seen.set(d, b); return b
}

/** The heads, biggest first: flowers, caps, globes. Parts that sit in one another (petals round a heart) count as one. */
function headsOf(b, most = 40) {
  if (b.heads) return b.heads.slice(0, most)
  let list = b.groups.filter(g => g.role === ROLE.FLOWER && g.verts.length > 11); if (!list.length) list = b.groups.filter(g => g.role !== ROLE.ROOT && g.role !== ROLE.TUBER && g.verts.length > 11)
  list = [...list].sort((x, y) => y.R * sqrt(y.verts.length) - x.R * sqrt(x.verts.length)); const out = []
  for (const g of list) {
    if (out.length > 160) break
    const near = out.find(h => hypot(h.r[0] - g.r[0], h.r[1] - g.r[1], h.r[2] - g.r[2]) < max(h.R * 0.75, g.R * 0.6)); if (near) { if (near.verts.length < 9000) near.verts = near.verts.concat(g.verts); continue }
    out.push({ r: g.r, a: g.a, R: g.R, verts: g.verts })
  }
  const big = out[0]?.R ?? 0, kept = out.filter(h => h.R > big * 0.3 && h.r[1] > -b.H * 0.02)
  // Where each opens: how high its middle and its lip stand along its axis.
  for (const h of kept) {
    const mid = [], all = []; for (const i of h.verts) { const q = [b.P[i * 3] - h.r[0], b.P[i * 3 + 1] - h.r[1], b.P[i * 3 + 2] - h.r[2]], y = dot(q, h.a), s = sqrt(max(0, dot(q, q) - y * y)); all.push(y); if (s < h.R * 0.35) mid.push([y, i]) }
    mid.sort((x, y) => x[0] - y[0]); all.sort((x, y) => x - y); const m = mid.length ? mid[floor((mid.length - 1) * 0.92)] : [h.R * 0.3, h.verts[0]]
    h.heart = m[0]; h.v = m[1]; h.top = all[floor((all.length - 1) * 0.97)]
  }
  b.heads = kept; return kept.slice(0, most)
}

/** Bodies that stand up and end in an opening or a crown: big pieces of stem, for plants whose traps and vents are part of the stem. */
function bodiesOf(b, most = 16) {
  const list = b.pieces.filter(p => p.role !== ROLE.ROOT && p.to - p.from > 40 && p.hi[1] > b.H * 0.2), big = max(0, ...list.map(p => p.size))
  return list.filter(p => p.size > big * 0.35).sort((x, y) => y.size - x.size).slice(0, most)
}

/** Colour of what sits at vertex i, linear: its light where it shines, else its skin. */
function colourAt(d, i, lightFirst = 0.12) {
  const j = i * 4, sq = (a, k) => (a[j + k] / 255) ** 2, g = d.glow[j + 3] / 255, w = min(1, max(0, (g - lightFirst) * 2.5)); return [0, 1, 2].map(k => sq(d.ink, k) * (1 - w) + sq(d.glow, k) * w)
}
/** Average colour of some vertices, the lit ones counting more. */
function colourOf(d, verts, step = max(1, floor(verts.length / 60))) {
  const c = [0, 0, 0]; let w = 0; for (let k = 0; k < verts.length; k += step) { const i = verts[k], a = 0.25 + d.glow[i * 4 + 3] / 255 * 2; colourAt(d, i).forEach((x, q) => { c[q] += x * a }); w += a } return c.map(x => x / (w || 1))
}
const point = (b, i, dir, r, lift = 0) => { const v = norm(dir); return { p: [0, 1, 2].map(a => b.P[i * 3 + a] + v[a] * lift), dir: v, r, role: b.role[i], color: colourAt(b.d, i), v: i } }
const normal = (b, i) => [b.N[i * 3], b.N[i * 3 + 1], b.N[i * 3 + 2]]

/** Pick well-spread vertices: the best of each cell of a grid, best cells first. score(i) <= 0 leaves a vertex out. */
function spread(b, n, score, { cells = 7, from = 0, to = b.n } = {}) {
  const run = cells => {
    const size = max(b.size, 1e-6) / cells / 1.4, best = new Map(), step = to - from > 90000 ? 3 : to - from > 30000 ? 2 : 1
    for (let i = from; i < to; i += step) { const s = score(i); if (!(s > 0)) continue; const k = `${floor(b.P[i * 3] / size)},${floor(b.P[i * 3 + 1] / size)},${floor(b.P[i * 3 + 2] / size)}`, q = best.get(k), v = s * (0.6 + 0.4 * chance(i)); if (!q || v > q[0]) best.set(k, [v, i]) }
    return [...best.values()]
  }
  let list = run(cells); for (let c = cells * 1.7; list.length < n && c < cells * 6; c *= 1.7) { const more = run(c); if (more.length <= list.length * 1.05) break; list = more }
  // Best first, but keep every region in: a third by rank, the rest at random from what is left.
  list.sort((x, y) => y[0] - x[0]); const lead = list.slice(0, max(1, round(n * 0.4))), rest = list.slice(lead.length, max(n * 3, 12)).sort((x, y) => chance(x[1]) - chance(y[1])); return lead.concat(rest).slice(0, n).map(x => x[1])
}
/** How far out and up a vertex is, 0..1: the ends of a plant are what the wind reaches. */
const outward = (b, i) => { const x = b.P[i * 3], y = b.P[i * 3 + 1], z = b.P[i * 3 + 2], s = hypot(x, z) / (b.wide * 0.5 || 1), h = y / b.H; return h < 0.22 ? 0 : sqrt((s * s + h * h) / 2) }

/** One finder per place. (body, how many) -> points. */
const SITES = {
  /** The underside of caps and shelves, outer half: where gills, pores and teeth are. */
  gills(b, n) {
    const caps = headsOf(b, 30), under = (i, h) => { const N = normal(b, i); if (N[1] > -0.25 || b.P[i * 3 + 1] < b.H * 0.12) return 0; const q = [b.P[i * 3] - h.r[0], 0, b.P[i * 3 + 2] - h.r[2]], s = hypot(...q) / h.R; return s < 0.25 ? 0 : min(1, s) * -N[1] }, out = []
    const area = caps.reduce((s, h) => s + h.R, 0) || 1
    for (const h of caps) { const want = max(2, round(n * h.R / area)), list = h.verts.map(i => [under(i, h) * (0.4 + 0.6 * chance(i)), i]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0]), got = []; for (const [, i] of list) { if (got.length >= want) break; if (got.every(j => hypot(b.P[i * 3] - b.P[j * 3], b.P[i * 3 + 2] - b.P[j * 3 + 2]) > h.R * 1.1 / sqrt(want))) got.push(i) } for (const i of got) { const N = normal(b, i); out.push(point(b, i, [N[0] * 0.5 + (b.P[i * 3] - h.r[0]) / h.R * 0.5, -1, N[2] * 0.5 + (b.P[i * 3 + 2] - h.r[2]) / h.R * 0.5], h.R * 0.18, h.R * 0.03)) } }
    if (out.length >= 3) return out.slice(0, n)
    return spread(b, n, i => { const y = b.N[i * 3 + 1]; return y < -0.45 && b.P[i * 3 + 1] > b.H * 0.25 && b.role[i] !== ROLE.ROOT ? -y * outward(b, i) : 0 }).map(i => point(b, i, [b.N[i * 3] * 0.6, -1, b.N[i * 3 + 2] * 0.6], b.H * 0.02, b.H * 0.005))
  },
  /** The hole on top: the highest middle of each head along its own axis, or the top of a standing body. */
  mouth(b, n) {
    const heads = headsOf(b, n); if (heads.length) return heads.map(h => ({ p: h.r.map((x, a) => x + h.a[a] * max(h.heart, 0)), dir: h.a, r: h.R * 0.16, role: b.role[h.v], color: colourOf(b.d, h.verts), v: h.v, size: h.R }))
    return bodiesOf(b, n).map(p => { const i = top(b, p); return { ...point(b, i, [b.N[i * 3] * 0.3, 1, b.N[i * 3 + 2] * 0.3], p.size * 0.05), size: p.size * 0.3 } })
  },
  /** The middle of an open flower. */
  heart(b, n) { return headsOf(b, n).map(h => { const near = h.verts.filter(i => hypot(b.P[i * 3] - h.r[0] - h.a[0] * h.heart, b.P[i * 3 + 1] - h.r[1] - h.a[1] * h.heart, b.P[i * 3 + 2] - h.r[2] - h.a[2] * h.heart) < h.R * 0.45); return { p: h.r.map((x, a) => x + h.a[a] * h.heart * 0.95), dir: h.a, r: h.R * 0.24, role: b.role[h.v], color: colourOf(b.d, near.length ? near : h.verts), v: h.v, size: h.R } }) },
  /** All round each head: a seed clock, a boll of cotton. */
  heads(b, n) {
    const heads = headsOf(b, 24), per = max(1, floor(n / max(1, heads.length))), out = []
    for (const h of heads) for (const i of [...h.verts].map(i => [hypot(b.P[i * 3] - h.r[0], b.P[i * 3 + 1] - h.r[1], b.P[i * 3 + 2] - h.r[2]) / h.R * (0.5 + chance(i)), i]).sort((x, y) => y[0] - x[0]).slice(0, per * 4).filter((_, k) => k % 4 === 0).map(x => x[1])) out.push(point(b, i, [b.P[i * 3] - h.r[0], b.P[i * 3 + 1] - h.r[1] + h.R * 0.2, b.P[i * 3 + 2] - h.r[2]], h.R * 0.06))
    return out.length ? out : SITES.tips(b, n)
  },
  /** The outer ends: twigs, leaf tips, spikes. Flowers and cones first, if it has them. */
  tips(b, n) {
    const soft = b.groups.some(g => g.role === ROLE.FLOWER || g.role === ROLE.LEAF || g.role === ROLE.SPORE), ok = i => { const r = b.role[i]; return r !== ROLE.ROOT && r !== ROLE.TUBER && r !== ROLE.FALL && (!soft || r !== ROLE.STEM) }
    return spread(b, n, i => ok(i) ? outward(b, i) ** 2 * (b.role[i] === ROLE.FLOWER || b.role[i] === ROLE.SPORE ? 1.3 : 1) : 0, { cells: 6 }).map(i => point(b, i, [b.P[i * 3] / b.wide + b.N[i * 3] * 0.4, 0.35 + b.N[i * 3 + 1] * 0.4, b.P[i * 3 + 2] / b.wide + b.N[i * 3 + 2] * 0.4], b.H * 0.012))
  },
  /** The lip of a trap: a ring round the opening of each head, or round the top of each standing pitcher. */
  rim(b, n) {
    const out = [], ring = (verts, c, a, R, per) => { // the farthest along and out in each direction round the axis
      const u = norm(abs(a[1]) < 0.9 ? [a[2], 0, -a[0]] : [1, -a[0] / (a[1] || 1), 0]), w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], best = new Array(per).fill(null)
      for (const i of verts) { const q = [b.P[i * 3] - c[0], b.P[i * 3 + 1] - c[1], b.P[i * 3 + 2] - c[2]], h = dot(q, a), x = dot(q, u), y = dot(q, w), k = floor((Math.atan2(y, x) / 6.2832 + 0.5) * per) % per, s = h + hypot(x, y) * 0.8; if (!best[k] || s > best[k][0]) best[k] = [s, i] }
      const tops = best.filter(Boolean), high = max(...tops.map(t => t[0])); for (const [s, i] of tops) if (s > high - R * 1.1) out.push({ ...point(b, i, [a[0] + (b.P[i * 3] - c[0]) / R * 0.3, a[1] + 0.3, a[2] + (b.P[i * 3 + 2] - c[2]) / R * 0.3], R * 0.08), size: R })
    }
    const traps = headsOf(b, 8), big = traps[0]?.R ?? 0
    if (traps.length && big > b.H * 0.05) { const per = max(4, floor(n / traps.length)); for (const h of traps) ring(h.verts, h.r, h.a, h.R, per) }
    else { const bodies = bodiesOf(b, 8), per = max(4, floor(n / max(1, bodies.length))); for (const p of bodies) { const cut = p.hi[1] - (p.hi[1] - p.lo[1]) * 0.14, verts = [], c = [0, 0, 0]; for (let i = p.from; i < p.to; i++) if (b.P[i * 3 + 1] > cut) { verts.push(i); for (let a = 0; a < 3; a++) c[a] += b.P[i * 3 + a] } if (!verts.length) continue; for (let a = 0; a < 3; a++) c[a] /= verts.length; ring(verts, c, [0, 1, 0], max(b.H * 0.03, ...verts.slice(0, 200).map(i => hypot(b.P[i * 3] - c[0], b.P[i * 3 + 2] - c[2]))), per) } }
    return out.slice(0, n)
  },
  /** Where its own light breaks out, hottest first: cracks, vents, coals. */
  glow(b, n) {
    const G = b.d.glow, hot = i => { const j = i * 4, a = G[j + 3] / 255; return a < 0.3 || b.role[i] === ROLE.ROOT && b.P[i * 3 + 1] < 0 ? 0 : a * (0.35 + max(0, G[j] - G[j + 2]) / 255) * (0.6 + 0.4 * max(0, b.N[i * 3 + 1])) }, list = spread(b, n, hot, { cells: 8 })
    return (list.length ? list : spread(b, n, i => outward(b, i))).map(i => point(b, i, [b.N[i * 3] * 0.7, 0.8, b.N[i * 3 + 2] * 0.7], b.H * 0.012, b.H * 0.004))
  },
  /** Sharp edges and points that face up: where rime grows and breaks off. */
  edges(b, n) {
    const I = b.d.index, sharp = new Float32Array(b.n), step = 3 * max(1, floor(I.length / 3 / 60000)), P = b.P
    for (let t = 0; t < I.length; t += step) { const [x, y, z] = [I[t], I[t + 1], I[t + 2]], e = [0, 1, 2].map(a => P[y * 3 + a] - P[x * 3 + a]), f = [0, 1, 2].map(a => P[z * 3 + a] - P[x * 3 + a]), q = norm([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); for (const i of [x, y, z]) sharp[i] = max(sharp[i], 1 - abs(dot(q, normal(b, i)))) }
    return spread(b, n, i => b.role[i] === ROLE.ROOT ? 0 : (0.15 + sharp[i]) * (0.35 + outward(b, i)) * (0.6 + 0.4 * max(0, b.N[i * 3 + 1])) * (0.5 + b.d.ink[i * 4 + 2] / 510), { cells: 7 }).map(i => point(b, i, [b.N[i * 3], b.N[i * 3 + 1] * 0.5, b.N[i * 3 + 2]], b.H * 0.01, b.H * 0.004))
  },
  /** The mouths of a colony: the ends of its many small parts, else its lit or outward skin. */
  polyps(b, n) {
    const small = b.groups.filter(g => g.role !== ROLE.ROOT && g.r[1] > b.H * 0.08); if (small.length < 8) return spread(b, n, i => b.role[i] === ROLE.ROOT || b.P[i * 3 + 1] < b.H * 0.1 ? 0 : (0.3 + b.d.glow[i * 4 + 3] / 255) * (0.6 + 0.4 * b.N[i * 3 + 1])).map(i => point(b, i, [b.N[i * 3], b.N[i * 3 + 1] + 0.5, b.N[i * 3 + 2]], b.H * 0.01, b.H * 0.004))
    return small.map((g, k) => [(0.4 + g.r[1] / b.H) * (0.3 + 0.7 * chance(k * 7 + 3)), g]).sort((x, y) => y[0] - x[0]).slice(0, n).map(([, g]) => { const i = g.verts.reduce((m, v) => { const s = dot([b.P[v * 3] - g.r[0], b.P[v * 3 + 1] - g.r[1], b.P[v * 3 + 2] - g.r[2]], g.a); return s > m[0] ? [s, v] : m }, [-1e9, g.verts[0]])[1]; return { ...point(b, i, [g.a[0], g.a[1] + 0.4, g.a[2]], g.R * 0.2, 0), color: colourOf(b.d, g.verts) } })
  },
  /** The back of leaves and fronds: where a fern keeps its spores. */
  underleaf(b, n) {
    const leafy = i => { const r = b.role[i]; return r !== ROLE.STEM && r !== ROLE.ROOT && r !== ROLE.TUBER && r !== ROLE.FALL }, any = b.role.some((_, i) => i % 7 === 0 && leafy(i))
    return spread(b, n, i => (any ? leafy(i) : b.role[i] !== ROLE.ROOT) ? (0.4 + abs(b.N[i * 3 + 1])) * (0.2 + outward(b, i)) : 0, { cells: 6 }).map(i => point(b, i, [b.N[i * 3] * 0.3, -1, b.N[i * 3 + 2] * 0.3], b.H * 0.02, b.H * 0.004))
  },
  /** Broken ends and dark hollows of what is dead: the ends of its limbs, then its darkest wood. */
  wounds(b, n) {
    const ends = (b.d.skeleton ?? []).map(l => { const m = l.r.length - 1; return { p: [l.p[m * 3], l.p[m * 3 + 1], l.p[m * 3 + 2]], w: l.r[m] / (l.r0 || 1) * l.length } }).filter(e => e.p[1] > b.H * 0.1).sort((x, y) => y.w - x.w).slice(0, round(n * 0.4)), out = []
    for (const e of ends) { let at = -1, best = (b.H * 0.05) ** 2; for (let i = 0; i < b.n; i += 2) { const s = (b.P[i * 3] - e.p[0]) ** 2 + (b.P[i * 3 + 1] - e.p[1]) ** 2 + (b.P[i * 3 + 2] - e.p[2]) ** 2; if (s < best) { best = s; at = i } } if (at >= 0) out.push(point(b, at, normal(b, at), b.H * 0.012)) }
    const ink = b.d.ink; return out.concat(spread(b, n - out.length, i => b.role[i] === ROLE.ROOT || b.P[i * 3 + 1] < b.H * 0.05 ? 0 : 0.3 + (1 - (ink[i * 4] + ink[i * 4 + 1] + ink[i * 4 + 2]) / 765) * (1.2 - ink[i * 4 + 3] / 255)).map(i => point(b, i, [b.N[i * 3], b.N[i * 3 + 1] + 0.2, b.N[i * 3 + 2]], b.H * 0.012)))
  },
  /** The lowest points of what hangs: a drop runs down a surface and gathers where it can go no lower. */
  drips(b, n) {
    const size = max(b.wide, b.H * 0.3) / 9, low = new Map(), P = b.P; for (let i = 0; i < b.n; i++) { if (b.role[i] === ROLE.ROOT || b.role[i] === ROLE.FALL || P[i * 3 + 1] < b.H * 0.1) continue; const k = `${floor(P[i * 3] / size)},${floor(P[i * 3 + 1] / (size * 2))},${floor(P[i * 3 + 2] / size)}`, q = low.get(k); if (q === undefined || P[i * 3 + 1] < P[q * 3 + 1]) low.set(k, i) }
    const hangs = [...low.values()].filter(i => b.N[i * 3 + 1] < 0.1), clear = hangs.filter(i => !hangs.some(j => j !== i && P[j * 3 + 1] < P[i * 3 + 1] - b.H * 0.01 && P[j * 3 + 1] > P[i * 3 + 1] - size * 2.5 && hypot(P[j * 3] - P[i * 3], P[j * 3 + 2] - P[i * 3 + 2]) < size * 0.7))
    return (clear.length ? clear : hangs).map(i => [(0.4 + 0.6 * chance(i)) * (0.4 + P[i * 3 + 1] / b.H), i]).sort((x, y) => y[0] - x[0]).slice(0, n).map(([, i]) => point(b, i, [0, -1, 0], b.H * 0.002))
  },
  /** Tips that stand near one another, for a charge to jump between: each point carries `to`, where the arc lands. */
  pairs(b, n) {
    const tips = SITES.tips(b, max(12, n * 2)), out = []; for (const [k, a] of tips.entries()) { let to = null, best = Infinity; for (const c of tips) { const l = hypot(a.p[0] - c.p[0], a.p[1] - c.p[1], a.p[2] - c.p[2]); if (c !== a && l > b.size * 0.04 && l < best && !(c.to === a.p)) { best = l; to = c } } if (to && best < b.size * 0.4) { a.to = to.p; if (out.length < n) out.push(a) } if (k > n * 3) break } return out.length ? out : tips.slice(0, n).map(a => ({ ...a, to: a.p.map((x, k) => x + a.dir[k] * b.size * 0.08) }))
  },
}
const top = (b, p) => { let at = p.from; for (let i = p.from; i < p.to; i++) if (b.P[i * 3 + 1] > b.P[at * 3 + 1]) at = i; return at }

/** The names of the places emittersAt() can find. */
export const SITE_IDS = Object.keys(SITES)
/** Points of one place on a plant: { p, dir, r, role, color, v }, metres in the plant's own space, best first. color is linear RGB. v is the vertex it follows. */
export const emittersAt = (d, site, n = 24) => { if (!SITES[site]) throw new Error(`No place called "${site}". Places: ${SITE_IDS.join(', ')}`); return d.count ? SITES[site](bodyOf(d), n) : [] }

/** emittersOf(meshData, releases) -> every point this plant lets something go from: { kind, slot, p, dir, r, role, color, v }.
 *  slot: which of the releases it belongs to. releases: from releaseOf(), its own by default. */
export function emittersOf(d, releases = releaseOf(d.genome), n = 24) {
  return releases.flatMap((r, slot) => emittersAt(d, r.site, n).map(e => ({ kind: r.kind, slot, ...e, ...(r.color ? { color: r.color } : {}) })))
}
