// Shared kit for the reef families: melted bodies over many segments, grown trees turned into skeletons by the pipe model,
// tips that branch and keep clear of each other, and every-tip heads.
import { add, clamp, cross, dist, dot, frame, len, mad, mix, mul, norm, perp, rotate, steer, sub } from '../core/math.js'
import { PointGrid, smin } from '../core/implicit.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const hashKey = (i, j, k) => (i * 73856093 ^ j * 19349663 ^ k * 83492791) | 0

/**
 * A smooth body over capsules { a, b, ra, rb, A: [...attrs at a], B: [...attrs at b] }, bucketed in a hash grid so each block
 * of implicit() only sees what is near it. near() as implicit() wants; where(p) -> { d, at: [...attrs], r } of the closest capsule.
 * shape(d, x, y, z) reshapes the distance (pores, ridges). floor cuts the body flat at y = 0. deep: how far inside the
 * surface values still matter (shape depth), beyond which a block is simply 'inside'.
 */
export function segField(segs, { blend = 0.6, shape, floor = true, pad = 0, deep = Infinity } = {}) {
  let big = 1e-3, small = 1e9; for (const s of segs) { big = Math.max(big, s.ra, s.rb); small = Math.min(small, s.ra, s.rb) }
  const G = big * 2.5, grid = new Map(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  segs.forEach(s => {
    s.d = sub(s.b, s.a); s.l2 = dot(s.d, s.d) || 1e-12; s.k = blend * (s.ra + s.rb) / 2; s.q = 0
    const e = Math.max(s.ra, s.rb) + s.k * 0.3 + pad, a = [0, 1, 2].map(i => Math.min(s.a[i], s.b[i]) - e), b = [0, 1, 2].map(i => Math.max(s.a[i], s.b[i]) + e)
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]) }
    for (let i = Math.floor(a[0] / G); i <= Math.floor(b[0] / G); i++) for (let j = Math.floor(a[1] / G); j <= Math.floor(b[1] / G); j++) for (let k = Math.floor(a[2] / G); k <= Math.floor(b[2] / G); k++) {
      const h = hashKey(i, j, k), l = grid.get(h); l ? l.push(s) : grid.set(h, [s])
    }
  })
  if (floor) lo[1] = Math.max(lo[1], 0)
  let stamp = 0
  const gather = (x, y, z, R) => {
    const out = []; stamp++
    for (let i = Math.floor((x - R) / G); i <= Math.floor((x + R) / G); i++) for (let j = Math.floor((y - R) / G); j <= Math.floor((y + R) / G); j++) for (let k = Math.floor((z - R) / G); k <= Math.floor((z + R) / G); k++) {
      const l = grid.get(hashKey(i, j, k)); if (!l) continue
      for (const s of l) { if (s.q === stamp) continue; s.q = stamp; if (one(s, x, y, z) < R + s.k) out.push(s) }
    }
    return out
  }
  let T = 0
  const one = (s, x, y, z) => { const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2]; let t = (px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; T = t; return Math.hypot(px - s.d[0] * t, py - s.d[1] * t, pz - s.d[2] * t) - (s.ra + (s.rb - s.ra) * t) }
  const body = list => (x, y, z) => {
    let d = 1e3; for (const s of list) { const e = one(s, x, y, z); d = s.k > 1e-6 ? smin(d, e, s.k) : Math.min(d, e) }
    if (shape) d = shape(d, x, y, z)
    return floor && d < -y ? -y : d
  }
  return {
    min: lo, max: hi, body, gather,
    near(x, y, z, R) {
      const l = gather(x, y, z, R); if (!l.length) return null; if (l.length < 10 && deep === Infinity) return body(l)
      // Split the block into sub-blocks and keep, for each, only capsules that can still win the smooth minimum there.
      const S = R * 0.4, cache = new Map()
      return (X, Y, Z) => {
        const i = Math.floor((X - x) / S), j = Math.floor((Y - y) / S), k = Math.floor((Z - z) / S), key = (i + 8) * 289 + (j + 8) * 17 + k + 8
        let f = cache.get(key)
        if (!f) {
          const cx = x + (i + 0.5) * S, cy = y + (j + 0.5) * S, cz = z + (k + 0.5) * S, e = l.map(q => one(q, cx, cy, cz)); let lo = 1e9; for (const v of e) lo = Math.min(lo, v)
          // Far outside every capsule only the sign matters (a block is about 3.4 cells of S, so this is 6 cells clear).
          // Deep inside (by more than `deep`, clear of the sand) the value only needs to stay negative.
          f = lo > S * 1.9 ? () => lo : lo < -(S * 0.9 + deep) && (!floor || cy > S * 0.9) ? () => lo : body(l.filter((q, n) => e[n] < lo + S * 1.75 + q.k)); cache.set(key, f)
        }
        return f(X, Y, Z)
      }
    },
    where(x, y, z) {
      let R = Math.max(small, big * 0.02) * 1.5, l = gather(x, y, z, R); while (!l.length && R < 1e3) l = gather(x, y, z, R *= 3)
      let best = 1e9, s = l[0], t = 0; for (const q of l) { const e = one(q, x, y, z); if (e < best) { best = e; s = q; t = T } }
      return { d: best, r: s.ra + (s.rb - s.ra) * t, at: s.A.map((v, i) => v + (s.B[i] - v) * t), seg: s, u: t }
    },
  }
}

/** Capsules of a skeleton, carrying [t, flex, phase, ...extra node keys]. */
export function skeletonSegs(sk, extra = []) {
  const out = []
  for (const l of sk.limbs) for (let i = 1; i < l.nodes.length; i++) {
    const a = l.nodes[i - 1], b = l.nodes[i], pick = n => [n.t, n.flex, n.phase, ...extra.map(k => n[k] ?? 0)]
    out.push({ a: a.p, b: b.p, ra: a.r, rb: b.r, A: pick(a), B: pick(b), limb: l })
  }
  return out
}

/**
 * Tips that grow step by step, fork, keep clear of each other and stop where they would touch.
 * starts: [{ p, d }]. forkAt: [min, max] length between forks. angle: fork angle. plane(d, p, tip) may bend a direction.
 * keep(p, tip) false stops a tip. side(node, tip, add) may start extra tips. ignore(node, tip) lets a tip pass through a node. Returns nodes { p, up, d, len }, parents first.
 */
export function branchTree(rng, { starts, step, forkAt, angle, rise = 0, wander = 0.3, avoid = 0.6, kill, maxLen = 1e9, maxNodes = 1500, plane, keep, three = 0.15, axis, side, ignore }) {
  const nodes = [], grid = new PointGrid(kill * 2.5), forks = [-1]
  const put = (p, up, d, f, kind) => { const i = nodes.length; nodes.push({ p, up, d, fork: f, kind, len: up < 0 ? 0 : nodes[up].len + dist(p, nodes[up].p) }); grid.add(p, i); return i }
  let tips = starts.map(s => ({ i: put(s.p, s.up ?? -1, s.d, 0, s.tag?.kind), d: norm(s.d), since: 0, next: rng.range(...forkAt) * (s.first ?? 1), f: 0, max: s.max ?? maxLen, gen: 0, ...s.tag }))
  const free = (p, t) => { let push = [0, 0, 0]; for (const e of grid.near(p[0], p[1], p[2], kill * 2.2)) { const o = nodes[e.data]; if (o.fork === t.f || o.fork === forks[t.f] || forks[o.fork] === t.f || e.data === t.i || ignore?.(o, t)) continue; const v = sub(p, o.p), l = len(v); if (l < kill) return null; push = mad(push, v, 1 / (l * l + 1e-9)) } return push }
  while (tips.length && nodes.length < maxNodes) {
    const next = []
    for (const t of tips) {
      const q = nodes[t.i]; let d = norm(add(t.d, mul(rng.dir(), wander * 0.35)))
      if (rise) d = steer(d, rise > 0 ? UP : DOWN, Math.min(0.9, Math.abs(rise) * 0.2))
      const push = free(q.p, t); if (push && avoid && len(push) > 1e-9) d = steer(d, norm(push), Math.min(0.5, avoid * 0.25))
      if (plane) d = plane(d, q.p, t)
      const p = mad(q.p, d, step)
      if (q.len + step > t.max || (keep && !keep(p, t)) || !free(p, t) || nodes.length >= maxNodes) continue
      const i = put(p, t.i, d, t.f, t.kind), nt = { ...t, i, d, since: t.since + step }
      let sf = -1 // tips started together share a fork, so they do not stop each other
      side?.(nodes[i], nt, s => { if (sf < 0) sf = forks.push(t.f) - 1; next.push({ i: put(mad(p, s.d, step * 0.5), i, s.d, sf, s.tag?.kind), d: norm(s.d), since: 0, next: rng.range(...forkAt) * (s.first ?? 1), f: sf, max: s.max ?? t.max, gen: t.gen + 1, ...s.tag }) })
      if (nt.since < t.next) { next.push(nt); continue }
      const n = rng.chance(three) ? 3 : 2, ax = axis ? axis(d, p, t) : rotate(perp(d), d, rng.range(0, 6.283)), f = forks.push(t.f) - 1, a = angle * rng.range(0.75, 1.2)
      for (let k = 0; k < n; k++) next.push({ ...nt, d: norm(rotate(d, norm(sub(ax, mul(d, dot(ax, d)))), (n === 2 ? k - 0.5 : k - 1) * a + rng.range(-0.08, 0.08))), since: 0, next: rng.range(...forkAt), f, gen: t.gen + 1 })
    }
    tips = next
  }
  return nodes
}

/**
 * A tree of nodes { p, up } (parents first) -> skeleton. Radii by the pipe model: r^e of a node is the sum over its children,
 * so trunks carry their twigs. Chains follow the thickest child, side children start new limbs. stiff scales the sway.
 * Nodes may carry rTip (radius when a leaf) and keep any other keys, which are copied onto skeleton nodes.
 */
export function treeSkeleton(rng, nodes, { rTip, exp = 2.4, rMax = Infinity, stiff = 1, flare = 0, minR = 0, taper = 0, taperLen = 1 }) {
  const n = nodes.length, kids = nodes.map(() => [])
  for (let i = 0; i < n; i++) { const u = nodes[i].up; if (u >= 0) kids[u].push(i) }
  for (let i = n - 1; i >= 0; i--) {
    const k = kids[i], q = nodes[i]
    if (!k.length) { q.r = q.rTip ?? rTip; q.age = 0; continue }
    let s = 0, age = 1e9; for (const c of k) { s += nodes[c].r ** exp; age = Math.min(age, nodes[c].age + dist(nodes[c].p, q.p)) }
    q.r = Math.max(minR, Math.min(q.rMax ?? rMax, s ** (1 / exp))); q.age = age
  }
  if (taper) for (const q of nodes) q.r *= 1 + taper * Math.min(1, q.age / taperLen) // twigs thicken behind their tips
  let L = 1e-3, top = 1e-3; for (let i = 0; i < n; i++) { const q = nodes[i]; q.len ??= q.up < 0 ? 0 : nodes[q.up].len + dist(q.p, nodes[q.up].p); L = Math.max(L, q.len); top = Math.max(top, q.p[1]) }
  if (flare) for (const q of nodes) q.r *= 1 + flare * Math.exp(-q.p[1] / (q.r * 2.5 + 1e-6))
  const limbs = [], tips = [], copy = (q, i, ph) => ({ ...q, p: q.p, r: q.r, len: q.len, t: q.len / L, flex: clamp(q.len / L) * stiff, phase: ph, id: i })
  const chain = (first, depth, ph0, from) => {
    const ids = from >= 0 ? [from, first] : [first]; let c = first
    const side = []
    while (kids[c].length) { const k = [...kids[c]].sort((a, b) => nodes[b].r - nodes[a].r); for (const s of k.slice(1)) side.push(s); ids.push(c = k[0]) }
    const drift = rng.range(-0.12, 0.12), m = ids.length - 1
    const limb = { depth, nodes: ids.map((i, j) => { const q = copy(nodes[i], i, ph0 + drift * j / Math.max(1, m)); q.u = j / Math.max(1, m); return q }) }
    if (from >= 0) { limb.nodes[0].r = Math.min(nodes[from].r, nodes[first].r * 1.12) } // a side limb starts at its own size, not its parent's
    if (limb.nodes.length < 2) return
    for (let j = m, rest = 0; j >= 0; j--) { if (j < m) rest += dist(limb.nodes[j].p, limb.nodes[j + 1].p); limb.nodes[j].tip = rest } // distance to this limb's own growing end
    limbs.push(limb)
    const e = limb.nodes[m]; limb.dir = norm(sub(e.p, limb.nodes[m - 1].p))
    if (!kids[c].length) tips.push({ limb, node: e, p: e.p, dir: limb.dir, r: e.r, depth, t: e.t, flex: e.flex, phase: e.phase })
    const at = new Map(limb.nodes.map(q => [q.id, q.phase]))
    for (const s of side) chain(s, depth + 1, at.get(nodes[s].up) ?? ph0, nodes[s].up)
  }
  for (let i = 0; i < n; i++) if (nodes[i].up < 0) chain(i, 0, rng.next(), -1)
  return { limbs, tips, height: top, length: L }
}

/** Keep the highest few tips as heads anyone may crown; every tip stays in buds for small organs made by the hundred. */
export function budTips(sk, keep = 24) { sk.buds = sk.tips; sk.tips = [...sk.tips].sort((a, b) => b.p[1] - a.p[1]).slice(0, keep); return sk }

/** Every tip gets a head sized by its own stem, so a colony of a hundred branches carries a hundred heads. */
export function everyTip(ctx, m, sk, organ, { size = 1, from = 0, max = 400 } = {}) {
  const tips = sk.tips.filter(t => (t.t ?? 1) >= from).slice(0, max)
  tips.forEach((t, i) => { m.bind(t.flex, t.phase).flex(0).glow(); organ(ctx.fork('tip' + i), m, frame(t.p, t.dir), t.r * size, t) })
  m.at()
}

/** Skin area of a skeleton in m², for spacing small parts by density. */
export const skinArea = sk => sk.limbs.reduce((s, l) => { for (let i = 1; i < l.nodes.length; i++) s += Math.PI * (l.nodes[i].r + l.nodes[i - 1].r) * dist(l.nodes[i].p, l.nodes[i - 1].p); return s }, 0)

/** Spots on a skeleton's skin by area, each with every node key interpolated: fn({ p, n, dir, r, at(key), limb }). */
export function onSkin(ctx, sk, count, fn, { from = 0, inset = 0.9, minDepth = 0, weight } = {}) {
  const seg = []; let A = 0
  for (const l of sk.limbs) if (l.depth >= minDepth) for (let i = 1; i < l.nodes.length; i++) {
    const a = l.nodes[i - 1], b = l.nodes[i]; if (b.t < from) continue
    const w = Math.PI * (a.r + b.r) * dist(a.p, b.p) * (weight ? weight(a, b) : 1); if (w <= 0) continue
    seg.push({ a, b, l, at: A, w }); A += w
  }
  if (!seg.length) return
  let j = 0
  for (let i = 0; i < count; i++) {
    const s = (i + ctx.rng.next()) / count * A; while (j < seg.length - 1 && seg[j].at + seg[j].w < s) j++
    const { a, b, l } = seg[j], u = ctx.rng.next(), d = norm(sub(b.p, a.p)), x = perp(d), ang = ctx.rng.range(0, 6.283), nn = add(mul(x, Math.cos(ang)), mul(cross(d, x), Math.sin(ang))), r = mix(a.r, b.r, u)
    fn({ p: mad(add(a.p, mul(sub(b.p, a.p), u)), nn, r * inset), n: nn, dir: d, r, at: k => mix(a[k] ?? 0, b[k] ?? 0, u), limb: l, i })
  }
}
