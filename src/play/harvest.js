// What can be picked off a grown plant, read from its mesh alone: the heads, fruit, leaves, pods and crystals, each with its
// place, size, name, rarity and time to grow back. Works on any family, because every part already knows the point it grows
// from (its pivot) and what it sits on. No three.js here: a game server can ask the same questions as the page.
import { ROLE, riseFlags, rideOf } from '../motion.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'

const { min, max, hypot, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x))
/** How rare a harvest can be, commonest first, and the share of all harvests of each. */
export const RARITY = ['common', 'uncommon', 'rare', 'epic', 'mythic']
const ODDS = [0.6, 0.25, 0.11, 0.034, 0.006]
/** The colour games usually give each rarity. */
export const RARITY_COLORS = ['#cfd8d3', '#6fe08a', '#5ab4ff', '#c98bff', '#ffc14d']

/** A number 0..1 from whole numbers, the same on every machine. No state, so picking things in another order changes nothing. */
export function chance(a, b = 0, c = 0, d = 0) {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b + 0x51ed | 0, 0x85ebca6b) ^ Math.imul(c + 0x2f0b | 0, 0xc2b2ae35) ^ Math.imul(d + 0x7a3d | 0, 0x27d4eb2f)
  h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296
}
/** A text or number as a whole number, for chance(). */
export const seedOf = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0 }
/** The rarity 0..4 of one harvest. luck above 1 shifts everything towards the rare end. */
export function rarityAt(u, luck = 1) { let x = u ** (luck > 0 ? 1 / luck : 1), i = 0; while (i < ODDS.length - 1 && x >= ODDS[i]) x -= ODDS[i++]; return i }

const KIND = { [ROLE.FLOWER]: 'head', [ROLE.FRUIT]: 'fruit', [ROLE.LEAF]: 'leaf', [ROLE.TUBER]: 'root', [ROLE.SPORE]: 'pod', [ROLE.STEM]: 'growth' }
// How much a player would rather have it, and how long it takes to come back (seconds, for a plant a metre tall).
const WANTED = { fruit: 3, head: 2.2, crystal: 2, pod: 1.2, root: 1.1, growth: 0.9, leaf: 0.7 }, REGROW = { fruit: 60, head: 90, crystal: 240, pod: 45, root: 120, growth: 80, leaf: 30 }
/** How flat a cloud of points is: its least spread over its middle and its greatest, each 0 (a leaf, a thread) .. 1 (a ball). */
function bulk(a, b, c, d, e, f) {
  const p1 = d * d + e * e + f * f, m = (a + b + c) / 3, p = sqrt(((a - m) ** 2 + (b - m) ** 2 + (c - m) ** 2 + 2 * p1) / 6) || 1e-12, A = (a - m) / p, B = (b - m) / p, C = (c - m) / p, D = d / p, E = e / p, F = f / p
  const phi = Math.acos(clamp((A * (B * C - E * E) - D * (D * C - E * F) + F * (D * E - B * F)) / 2, -1, 1)) / 3, hi = m + 2 * p * Math.cos(phi), lo = max(0, m + 2 * p * Math.cos(phi + Math.PI * 2 / 3)); return [sqrt(lo / (max(1e-12, 3 * m - hi - lo))), sqrt(lo / max(hi, 1e-12))]
}
// Families named for what they bear.
const CROP = /^(fruit|veg|nut|crop|spice)|berry|orchard|melon|gourd|pepper/
const WORDS = {
  fruit: ['fruit', 'berry', 'drupe', 'pome'], head: ['bloom', 'crown', 'heart', 'flower'], pod: ['spore pod', 'bead', 'seed head'], leaf: ['leaf', 'frond', 'blade'],
  root: ['tuber', 'root'], crystal: ['shard', 'crystal', 'gem'], growth: ['bud', 'knot', 'gland'],
}
const TIP = { lantern: 'lantern', anemone: 'anemone crown', sac: 'sac', cone: 'cone', plume: 'plume', shard: 'shard', jellybell: 'jelly bell', eyebloom: 'eye', snapjaw: 'jaw', pitcher: 'pitcher', gillcap: 'cap', starbloom: 'star', trumpet: 'trumpet', parasol: 'parasol', puffball: 'puff' }

/** What this species' organs of a kind are called: "Moonreed lantern". */
function wordFor(genome, kind) {
  if (kind === 'head' && TIP[genome.tip] && !FAMILIES.get(genome.family)?.build) return TIP[genome.tip]
  return new Rng(`organ:${genome.family}:${genome.seed}:${kind}`).pick(WORDS[kind])
}

/**
 * harvestOf(meshData, { most = 32, min = 0.02 }) -> [{ id, kind, role, name, at, axis, radius, centre, share, yield, luck, regrow }].
 * The organs a player could pick, the most wanted first. at: where it is attached, centre and radius: the ball it fills (metres,
 * the plant's own space). kind: fruit, head, pod, leaf, root, crystal or growth. yield: how many pieces it drops, luck: how far
 * its rarity leans to the rare end, regrow: seconds until it is ripe again. most: at most this many; min: the smallest worth
 * picking, as a share of the plant's size. Organs are numbered from 1. A plant that is all stem gives [].
 * organOf (non-enumerable on the list): the organ number of every vertex, 0 for none.
 */
export function harvestOf(d, { most = 32, min: least = 0.02 } = {}) {
  const n = d.count, R = d.root, P = d.position, genome = d.genome, k = d.box / 32767, H = d.height, size = max(H, d.max[0] - d.min[0], d.max[2] - d.min[2])
  const organOf = new Uint8Array(n), none = Object.defineProperty([], 'organOf', { value: organOf }); if (!n) return none
  // Parts that share a pivot are one thing already.
  const up = [], groups = [], byPoint = new Map(), groupOf = new Int32Array(n).fill(-1), key = (x, y, z) => ((x + 32768) * 65536 + y + 32768) * 65536 + z + 32768
  const find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[max(a, b)] = min(a, b) }
  for (let i = 0; i < n; i++) {
    const j = i * 4, { role } = riseFlags(d.rise?.[j + 3] ?? 0); if (!(R[j + 3] > 0) || role === ROLE.FALL || role === ROLE.ROOT || (d.hyper && d.hyper[j + 3] & 3)) continue
    const q = key(R[j], R[j + 1], R[j + 2]); let g = byPoint.get(q)
    if (g === undefined) { g = groups.length; byPoint.set(q, g); up.push(g); groups.push({ p: [R[j] * k, R[j + 1] * k, R[j + 2] * k], r: 0, n: 0, first: i }) }
    const o = groups[g]; groupOf[i] = g; o.n++; o.r = max(o.r, hypot(P[i * 3] - o.p[0], P[i * 3 + 1] - o.p[1], P[i * 3 + 2] - o.p[2]))
  }
  // A piece drawn across two pivots, and a part that sits on another part, belong together: a petal and its disc, a bead and its cup.
  const I = d.index, span = Int32Array.from({ length: n }, (_, i) => i), piece = a => { while (span[a] !== a) a = span[a] = span[span[a]]; return a }
  for (let t = 0; t < I.length; t += 3) {
    const a = groupOf[I[t]], b = groupOf[I[t + 1]], c = groupOf[I[t + 2]]; if (a >= 0 && b >= 0 && a !== b) join(a, b); if (b >= 0 && c >= 0 && b !== c) join(b, c)
    const x = piece(I[t]), y = piece(I[t + 1]); if (x !== y) span[y] = x; const z = piece(I[t + 2]), w = piece(I[t]); if (z !== w) span[z] = w
  }
  const cell = size * 0.004, grid = new Map(), cellOf = p => `${Math.round(p[0] / cell)},${Math.round(p[1] / cell)},${Math.round(p[2] / cell)}`
  groups.forEach((g, i) => { const c = cellOf(g.p); if (!grid.has(c)) grid.set(c, i) })
  const near = p => { const x = Math.round(p[0] / cell), y = Math.round(p[1] / cell), z = Math.round(p[2] / cell); for (let a = 0; a < 27; a++) { const g = grid.get(`${x + a % 3 - 1},${y + (a / 3 | 0) % 3 - 1},${z + (a / 9 | 0) - 1}`); if (g !== undefined) return g } return -1 }
  groups.forEach((g, i) => { const o = rideOf(d, g.first); if (!o || o.stem) return; const h = near([0, 1, 2].map(c => g.p[c] - o.side[c] - o.tall[c])); if (h >= 0 && h !== i) join(i, h) })
  // Petals set in a ring straight on a stalk: pivots much closer together than the petals are long, on the same small spot.
  const tight = [...groups.keys()].filter(i => groups[i].r > size * least).sort((a, b) => groups[b].r - groups[a].r || a - b).slice(0, 900)
  for (let a = 0; a < tight.length; a++) for (let b = a + 1; b < tight.length; b++) { const A = groups[tight[a]], B = groups[tight[b]]; if (hypot(A.p[0] - B.p[0], A.p[1] - B.p[1], A.p[2] - B.p[2]) < B.r * 0.3) join(tight[a], tight[b]) }
  // Stem pieces that stand on a part (a mast on a head, a stalk on a cup) come off with it.
  const pieceGroup = new Map()
  for (let i = 0; i < n; i++) { const j = i * 4; if (groupOf[i] >= 0 || !(d.ride?.[j + 3] < 0)) continue; const s = piece(i); if (!pieceGroup.has(s)) { const o = rideOf(d, i), g = near([0, 1, 2].map(c => R[j + c] * k - o.side[c] - o.tall[c])); pieceGroup.set(s, g) } groupOf[i] = pieceGroup.get(s) }
  // Measure what came together.
  const bags = new Map()
  for (let i = 0; i < n; i++) {
    if (groupOf[i] < 0) continue; const f = find(groupOf[i]); let b = bags.get(f)
    if (!b) bags.set(f, b = { f, n: 0, roles: new Float64Array(8), lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], glow: 0, gloss: 0, first: i, kin: null, m: new Float64Array(9) })
    b.n++; b.roles[riseFlags(d.rise?.[i * 4 + 3] ?? 0).role]++; b.glow += d.glow[i * 4 + 3]; b.gloss += d.skin[i * 4 + 1]
    for (let c = 0; c < 3; c++) { const v = P[i * 3 + c]; if (v < b.lo[c]) b.lo[c] = v; if (v > b.hi[c]) b.hi[c] = v }
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], q = b.m; q[0] += x; q[1] += y; q[2] += z; q[3] += x * x; q[4] += y * y; q[5] += z * z; q[6] += x * y; q[7] += y * z; q[8] += x * z
  }
  // Where it is held: the pivot of its largest part that sits on something else than itself, else its largest part's.
  groups.forEach((g, i) => { const b = bags.get(find(i)); if (!b) return; const o = rideOf(d, g.first), w = g.n * (!o || o.stem ? 1000 : 1); if (!b.kin || w > b.w) { b.kin = g; b.w = w } })
  // What sits in the middle of something larger belongs to it, though it hangs from a point of its own: an eye in its petals, a stone in its cup.
  const mid = b => [0, 1, 2].map(c => (b.lo[c] + b.hi[c]) / 2), all = [...bags.values()].filter(b => b.kin).map(b => ({ b, c: mid(b), r: hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2, into: null })).sort((x, y) => y.r - x.r || x.b.f - y.b.f)
  for (const A of all.filter(a => a.r < size * 0.4 && a.r > size * least).slice(0, 300)) if (!A.into) for (const B of all) {
    if (B.into || B === A || B.r >= A.r || hypot(B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]) > A.r * 0.35) continue; B.into = A; up[find(B.b.f)] = find(A.b.f); bags.delete(B.b.f)
    const a = A.b, b = B.b; a.n += b.n; a.glow += b.glow; a.gloss += b.gloss; for (let k = 0; k < 9; k++) a.m[k] += b.m[k]; for (let c = 0; c < 3; c++) { a.lo[c] = min(a.lo[c], b.lo[c]); a.hi[c] = max(a.hi[c], b.hi[c]) } // it keeps its own role
  }
  const found = []
  for (const b of bags.values()) {
    let role = 0; for (let r = 1; r < 8; r++) if (b.roles[r] > b.roles[role]) role = r
    const centre = [0, 1, 2].map(c => (b.lo[c] + b.hi[c]) / 2), radius = hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2; if (radius < size * least || !b.kin) continue
    const stone = (genome.genes?.crystal ?? 0) > 0.5 && b.gloss / b.n > 170, q = b.m, [x, y, z] = [q[0] / b.n, q[1] / b.n, q[2] / b.n], [thick, round] = bulk(q[3] / b.n - x * x, q[4] / b.n - y * y, q[5] / b.n - z * z, q[6] / b.n - x * y, q[7] / b.n - y * z, q[8] / b.n - x * z)
    // A closed, bulky thing among the leaves is a fruit or a pod, whatever the plant calls it.
    const kind = stone ? 'crystal' : role === ROLE.LEAF && thick > 0.4 && round > 0.24 || CROP.test(genome.family) && role !== ROLE.LEAF && role !== ROLE.TUBER && thick > 0.35 ? 'fruit' : KIND[role] ?? 'growth'
    const rel = radius / size, glow = b.glow / b.n / 255
    found.push({ b, role, kind, centre, radius, glow, share: b.n / n, want: WANTED[kind] * sqrt(clamp(rel / 0.2)) * (rel > 0.75 ? 0.5 : 1) * (1 + glow) })
  }
  // A plant drawn all in stems (a chilli, a ginger, a ribcage): its closed pieces that carry nothing count, such as pods and lobes.
  if (found.length < 3 || CROP.test(genome.family) && !found.some(o => o.kind === 'fruit')) {
    const lumps = new Map()
    for (let i = 0; i < n; i++) {
      const { role } = riseFlags(d.rise?.[i * 4 + 3] ?? 0); if (groupOf[i] >= 0 || role === ROLE.ROOT || role === ROLE.FALL || (d.hyper && d.hyper[i * 4 + 3] & 3 && !d.folds)) continue // a plant that folds comes home again: its drops, buds and embers can be picked like any other's
      const s = piece(i); let b = lumps.get(s); if (!b) lumps.set(s, b = { f: groups.length + s, s, n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], glow: 0, gloss: 0, low: 1e9, foot: i })
      b.n++; b.glow += d.glow[i * 4 + 3]; b.gloss += d.skin[i * 4 + 1]; const f = d.bind[i * 4] + P[i * 3 + 1] / H * 2000; if (f < b.low) { b.low = f; b.foot = i }
      for (let c = 0; c < 3; c++) { const v = P[i * 3 + c]; if (v < b.lo[c]) b.lo[c] = v; if (v > b.hi[c]) b.hi[c] = v }
    }
    const foot = b => [P[b.foot * 3], P[b.foot * 3 + 1], P[b.foot * 3 + 2]], away = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), list = [...lumps.values()].filter(b => b.n > 7)
    for (const b of list) { b.half = [0, 1, 2].map(c => (b.hi[c] - b.lo[c]) / 2 + 1e-6); b.centre = [0, 1, 2].map(c => (b.lo[c] + b.hi[c]) / 2); b.r = hypot(...b.half); b.at = foot(b) }
    const held = [...groups.map(g => ({ p: g.p, r: g.r })), ...list.map(b => ({ p: b.at, r: b.r, b }))]
    // On a plant that folds, what lies wholly inside a closed thing is part of it: the heart of a drop comes off with the drop.
    const inside = (h, b) => h !== b && away(h.centre, b.centre) + h.r < b.r * 0.97 && h.r < b.r * 0.9, round2 = b => b.r < size * 0.3 && max(...b.half) < min(...b.half) * 1.8
    if (list.length > 1 && list.length < 900) for (const b of list) {
      const { centre, r: radius, at } = b; if (radius < size * max(least, 0.03) || radius > size * 0.3 || b.lo[1] < H * 0.04 && !CROP.test(genome.family)) continue; if (d.folds && list.some(o => round2(o) && inside(b, o))) continue
      const own = [], q = new Float64Array(9); for (let i = 0; i < n; i++) if (groupOf[i] < 0 && piece(i) === b.s) { own.push(i); const x = P[i * 3] - centre[0], y = P[i * 3 + 1] - centre[1], z = P[i * 3 + 2] - centre[2]; q[0] += x; q[1] += y; q[2] += z; q[3] += x * x; q[4] += y * y; q[5] += z * z; q[6] += x * y; q[7] += y * z; q[8] += x * z }
      if (!own.length) continue // it went with something it sits in
      const m = own.length, [thick, round] = bulk(q[3] / m - (q[0] / m) ** 2, q[4] / m - (q[1] / m) ** 2, q[5] / m - (q[2] / m) ** 2, q[6] / m - q[0] * q[1] / m / m, q[7] / m - q[1] * q[2] / m / m, q[8] / m - q[0] * q[2] / m / m), plump = thick > 0.45 && round > 0.16; if (b.lo[1] < H * 0.04 && !plump) continue
      // Something else rooted in it? Then it is a limb, and what it carries would be left hanging. A plump one is only that if what it carries is of some size.
      if (held.some(h => d.folds && h.b && plump && inside(h.b, b) ? false : plump ? h.r > radius * 0.45 && hypot(...h.p.map((v, c) => (v - centre[c]) / b.half[c])) < 0.95 && away(h.p, at) > radius * 0.25 : away(h.p, centre) < radius * 0.8 && away(h.p, at) > radius * 0.15)) continue
      // Or it holds something up at its far end.
      if (!plump || !CROP.test(genome.family) && !d.folds) { let end = own[0], l = -1; for (const i of own) { const q = away([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], at); if (q > l) { l = q; end = i } } if (list.some(o => o !== b && o.r > radius * 0.5 && hypot(...[0, 1, 2].map(c => (P[end * 3 + c] - o.centre[c]) / o.half[c])) < 1.1)) continue }
      b.kin = { p: at }; up[b.f] = b.f; for (const i of own) groupOf[i] = b.f; if (d.folds && plump) { const has = new Set(list.filter(o => inside(o, b)).map(o => o.s)); if (has.size) for (let i = 0; i < n; i++) if (groupOf[i] < 0 && has.has(piece(i))) groupOf[i] = b.f }
      const glow = b.glow / b.n / 255, kind = plump && CROP.test(genome.family) ? 'fruit' : 'growth'; found.push({ b, role: ROLE.STEM, kind, centre, radius, glow, share: b.n / n, want: WANTED[kind] * (plump ? 1.6 : 1) * sqrt(clamp(radius / size / 0.2)) * (1 + glow) })
    }
  }
  if (!found.length) return none
  found.sort((x, y) => y.want - x.want || x.b.f - y.b.f)
  const bagId = new Map(), out = found.slice(0, min(255, most)).map((o, i) => {
    bagId.set(o.b.f, i + 1); const u = chance(seedOf(genome.family), seedOf(genome.seed), WANTED[o.kind] * 10), rel = o.radius / size
    const a = [0, 1, 2].map(c => o.centre[c] - o.b.kin.p[c]), l = hypot(...a) || 1
    return {
      id: i + 1, kind: o.kind, role: o.role, name: `${genome.name?.common ?? 'Plant'} ${wordFor(genome, o.kind)}`, at: o.b.kin.p, axis: a.map(v => v / l), centre: o.centre, radius: o.radius, share: o.share,
      // Large heads give more, small berries one. Species that glow or are oddly made lean to the rare end.
      yield: 1 + Math.round(clamp(rel * 4 + u - 0.6, 0, 1) * 2), luck: +(1 + o.glow * 1.2 + (genome.genes?.hyper ? 0.4 : 0) + u * 0.3).toFixed(3), regrow: Math.round(REGROW[o.kind] * (0.6 + 0.4 * sqrt(clamp(H, 0.2, 30))) * (0.8 + 0.4 * u)),
    }
  })
  for (let i = 0; i < n; i++) if (groupOf[i] >= 0) organOf[i] = bagId.get(find(groupOf[i])) ?? 0
  return Object.defineProperty(out, 'organOf', { value: organOf })
}

/** The organs of a coarser or finer copy of the same plant, numbered as in `like`: each takes the number of the nearest one there. */
export function harvestLike(d, like) {
  const own = harvestOf(d, { most: 255 }), to = new Uint8Array(256), from = own.organOf, organOf = new Uint8Array(d.count)
  for (const o of own) { let best = Infinity, at = 0; for (const p of like) { const q = hypot(o.centre[0] - p.centre[0], o.centre[1] - p.centre[1], o.centre[2] - p.centre[2]); if (q < best) { best = q; at = p.id } } to[o.id] = best < like[at - 1]?.radius * 0.8 ? at : 0 }
  for (let i = 0; i < d.count; i++) organOf[i] = to[from[i]]
  return Object.defineProperty(like.slice(), 'organOf', { value: organOf })
}

/** The triangles of one organ, as indices into the plant's own vertices: draw them with the plant's buffers to get its real shape. */
export function organIndex(d, organs, id) {
  const of = organs.organOf, I = d.index, out = []; for (let t = 0; t < I.length; t += 3) if (of[I[t]] === id && of[I[t + 1]] === id && of[I[t + 2]] === id) out.push(I[t], I[t + 1], I[t + 2]); return new Uint32Array(out)
}
