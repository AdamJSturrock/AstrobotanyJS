// Caged trunks: a hollow, branching wall of rounded windows with a lit vessel running up inside, and buds on its struts.
// Adapted from Onyro Tools (MIT, Copyright (c) 2026 Onyro (Anthony Kyriazis)), web/sdk/src/recipes/hybrid/reef-lattice.js:
// the six-sided cage whose forks share arcs of one ring, its dual cells, the pairing of pores and the two-sided wall. See THIRD_PARTY.md.
// Rewritten for PlantMesh: our skeletons, inks and light, one hole layout at every level of detail, and riding for every vertex.
import { add, clamp, cross, curve, dist, dot, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { frames, PROFILES, tube, turned } from '../core/shapes.js'
import { limbField } from '../core/implicit.js'

const UP = [0, 1, 0], ring6 = fn => Array.from({ length: 6 }, (_, i) => fn(i)), turnBy = (a, i) => a.slice(i).concat(a.slice(0, i))
const mean = ps => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length), edges = (face, fn) => face.forEach((a, i) => fn(a, face[(i + 1) % face.length], i))

/**
 * A tree of cage limbs. crowns: how many ends it should have (1..7). Every fork has two or three children, as the cage can share
 * its ring between three at most. Returns stems [{ id, level, pts, r(u), kids, parent }], ready for cage() and as limbs for fields.
 */
export function cageTree(ctx, { crowns = 3, spread = 0.5, droop = 0, lean = 0.2, wander = 0.4, girth = 0.07, split = 0.42, wind = 0, twin = 0 } = {}) {
  const { rng, height: H } = ctx, stems = [], a0 = rng.range(0, TAU), leanD = [Math.cos(a0), 0, Math.sin(a0)], blow = [Math.cos(a0 + 0.6), 0, Math.sin(a0 + 0.6)]
  const stem = (from, dir, L, level, parent, rise, bow) => {
    const n = level ? 6 : 9, pts = [from], side = perp(dir), ph = rng.range(0, TAU); let p = from, d = dir
    for (let i = 1; i <= n; i++) {
      const u = i / n; p = mad(p, d, L / n); pts.push(p)
      d = steer(d, rise >= 0 ? UP : [0, -1, 0], Math.abs(rise) / n * (0.5 + u)); d = norm(add(d, mul(rotate(side, dir, ph + u * 2.4), bow * Math.sin(u * TAU) / n * 2.2)))
      if (wind) d = steer(d, blow, wind * u / n * 1.6)
    }
    const s = { id: stems.length, level, pts, kids: [], parent, dir: norm(sub(pts[n], pts[n - 1])) }; stems.push(s); parent?.kids.push(s); return s
  }
  const top = H * 0.8, trunk = stem([0, 0, 0], norm(add(UP, mul(leanD, lean * 0.55))), top * (crowns < 2 ? 0.92 : split), 0, null, 0.5, wander * 0.8)
  const fork = (s, want, L) => {
    if (want < 2) return
    const n = want === 2 ? 2 : want === 4 && rng.chance(0.4) ? 2 : 3, share = Array.from({ length: n }, (_, i) => Math.floor(want / n) + (i < want % n ? 1 : 0)), az = rng.range(0, TAU), end = s.pts.at(-1)
    for (let i = 0; i < n; i++) {
      const tilt = mix(0.35, 1.05, spread) * rng.range(0.7, 1.15) * (s.level ? 0.75 : 1), a = az + i / n * TAU + rng.range(-0.25, 0.25), x = perp(s.dir), side = add(mul(x, Math.cos(a)), mul(cross(x, s.dir), Math.sin(a)))
      const k = stem(end, norm(add(mul(s.dir, Math.cos(tilt)), mul(side, Math.sin(tilt)))), L * rng.range(0.72, 1.2) * (share[i] > 1 ? 0.62 : 1), s.level + 1, s, 0.75 - droop * 1.6, wander * 0.5)
      fork(k, share[i], L * 0.66)
    }
  }
  fork(trunk, crowns, top * (1 - split) * 0.98)
  // The highest end meets the asked height, so every seed uses its room.
  const peak = Math.max(...stems.map(s => s.pts.at(-1)[1])), f = top / peak; for (const s of stems) s.pts = s.pts.map(p => mul(p, f))
  const width = l => H * girth * (l ? 0.6 * 0.72 ** (l - 1) : 1)
  // sway and rhythm: length from the foot, one phase a branch
  let far = 0; for (const s of stems) { s.base = s.parent ? s.parent.base + s.parent.len : 0; s.len = s.pts.reduce((l, p, i) => i ? l + dist(p, s.pts[i - 1]) : 0, 0); far = Math.max(far, s.base + s.len); s.phase = s.parent ? s.parent.phase + rng.range(-0.1, 0.1) : 0.3 }
  for (const s of stems) {
    const w = width(s.level), open = s.kids.length > 0
    s.r = u => w * (1 + (s.level ? 0.2 : 0.75) * (1 - u) ** 5 + 0.28 * u ** 3) * (open ? 1 : 1 - 0.74 * u ** 3)
    let l = 0; s.nodes = s.pts.map((p, i) => { if (i) l += dist(p, s.pts[i - 1]); const u = l / s.len, t = (s.base + l) / far; return { p, r: s.r(u), u, t, flex: clamp(t), phase: mix(s.parent?.phase ?? s.phase, s.phase, smooth(0, 0.6, u)) } })
  }
  return { stems, limbs: stems.map(s => ({ nodes: s.nodes, depth: s.level, dir: s.dir })), height: top }
}

const normalsOf = (P, F) => {
  const N = P.map(() => [0, 0, 0])
  for (const f of F) { let n = [0, 0, 0]; edges(f, (a, b) => { n = add(n, cross(sub(P[a], P[f[0]]), sub(P[b], P[f[0]]))) }); n = norm(n); for (const i of f) N[i] = add(N[i], n) }
  return N.map(norm)
}
const relax = (P, F, passes, held) => {
  const near = P.map(() => []); for (const f of F) edges(f, (a, b) => near[a].push(b))
  for (let t = 0; t < passes; t++) { const next = P.map((p, i) => held.has(i) || !near[i].length ? p : lerp(p, mean(near[i].map(j => P[j])), 0.48)); for (let i = 0; i < P.length; i++) P[i] = next[i] }
}

/** The dual of an irregular triangulation: rounded cells with four to nine sides, walked in winding order, open at the ends. */
function cells(cage, faces, radii, ends, rng) {
  const P = [], R = [], loops = [], fans = cage.map(() => new Map()), rims = new Map(), point = (p, r) => { R.push(r); return P.push(p) - 1 }
  const face = f => { const c = point(mean(f.map(i => cage[i])), f.reduce((r, i) => r + radii[i], 0) / f.length); edges(f, (i, next, j) => fans[i].set(next, { c, prev: f[(j + f.length - 1) % f.length] })) }
  for (const q of faces) { const [a, b, c, d] = turnBy(q, rng.next() > 0.5 ? 1 : 0); if (rng.next() < 0.18) face(q); else { face([a, b, c]); face([c, d, a]) } }
  for (const end of ends) {
    const row = end.row, rim = [], c = mean(row.map(i => cage[i]))
    // The middles are pushed out to the ring, so a foot or a socket is round and not six-sided.
    edges(row, (i, j) => { const q = lerp(cage[i], cage[j], 0.5), k = (dist(cage[i], c) + dist(cage[j], c)) / 2 / (dist(q, c) || 1); rim.push(point(cage[i], radii[i]), point(lerp(c, q, k), (radii[i] + radii[j]) * 0.5)) })
    row.forEach((v, j) => { const s = end.base ? -1 : 1; rims.set(v, { a: rim[2 * j], start: row[(j + s + 6) % 6], from: rim[(2 * j + s + 12) % 12], to: rim[(2 * j - s + 12) % 12] }) })
    end.rim = rim
  }
  fans.forEach((fan, i) => {
    const rim = rims.get(i), loop = rim ? [rim.a, rim.from] : []; let key = rim?.start ?? fan.keys().next().value
    for (let n = 0; n < fan.size; n++) { const c = fan.get(key); if (!c) break; loop.push(c.c); key = c.prev }
    if (rim) loop.push(rim.to); loops.push(loop)
  })
  return { P, R, loops }
}

/** Two neighbouring windows along the growth become one tall one. The perimeter is kept, so the wall stays whole. */
function pairs(loops, skin, N, held) {
  const own = new Map(), list = [], out = new Map(), taken = new Set(), mid = loops.map(f => mean(f.map(i => skin[i])))
  loops.forEach((f, i) => edges(f, (a, b) => {
    own.set(a * skin.length + b, i); const j = own.get(b * skin.length + a)
    if (j == null || f.some(x => held.has(x)) || loops[j].some(x => held.has(x)) || f.filter(x => loops[j].includes(x)).length !== 2) return
    const axis = sub(mid[i], mid[j]), span = Math.hypot(...axis), ratio = dist(skin[a], skin[b]) / span
    if (ratio < 0.24 || ratio > 1.3 || Math.abs(axis[1]) < span * 0.52) return
    const loop = turnBy(f, f.indexOf(b)).concat(turnBy(loops[j], loops[j].indexOf(a)).slice(1, -1)), n = norm(mean(loop.map(x => N[x])))
    if (!loop.some(x => dot(n, N[x]) < 0.12)) list.push({ i, j, loop, score: span * (1 + ratio * 0.45) })
  }))
  for (const c of list.sort((a, b) => b.score - a.score)) { if (c.loop.some(x => taken.has(x))) continue; c.loop.forEach(x => taken.add(x)); out.set(c.i, c); out.set(c.j, null) }
  return out
}

/** Which corners of the parent's last ring a child starts from: its own arc, and the ribs it shares with its brothers. */
const sector = (rim, n, i, spoke, hub) => { const step = Math.floor(6 / n), s = Array.from({ length: n === 1 ? 5 : step + 1 }, (_, j) => rim[(step * i + j) % 6]); if (n > 1) s.push(spoke[(i + 1) % n]); if (n === 3) s.push(hub); s.push(spoke[i]); return s }

/**
 * Draw the cage of a cageTree. open 0 small eyes .. 1 great windows, twist: how far the ribs wind, lit: light on the window rims.
 * Returns { ends: [{ stem, frame, r }], struts: [{ p, n, w }] }: where crowns sit, and points on the wall for buds.
 */
export function cage(ctx, m, tree, { open = 0.6, twist = 0.4, lit = 0.3, belts = 1, thick = 1 } = {}) {
  const { height: H, pal } = ctx, rng = ctx.fork('cage').rng, box = [], radii = [], faces = [], ends = [], vertex = (p, r) => { radii.push(r); return box.push(p) - 1 }
  const grow = (s, start, origin) => {
    const deep = s.level, n = Math.max(deep ? 3 : 4, Math.round((deep ? (s.kids.length ? 5 : 6) : 9) * belts * clamp(s.len / (H * (deep ? 0.36 : 0.36)), 0.6, 1.7))), raw = deep ? [origin, ...s.pts.slice(2)] : s.pts, F = frames(curve(raw, n)); let last = start
    for (let i = start ? 1 : 0; i <= n; i++) {
      const u = i / n, f = F[i], phase = twist * u * (deep ? 1.4 : 3.4), step = i > 0 && i < n ? Math.min(dist(f.o, F[i - 1].o), dist(f.o, F[i + 1].o)) : 0, wave = 0.3 * open * step * Math.sin(i * 1.72 + s.id), rad = s.r(u)
      let row = ring6(j => {
        const a = TAU * (j + 0.39 * (rng.next() - 0.5) + open * 0.3 * Math.sin(1.0472 * j + i * 0.63)) / 6 + phase, r = rad * (0.88 + 0.23 * rng.next() + 0.12 * Math.cos(3 * a + u * 5))
        const q = add(add(f.o, mul(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), r * (1 + 0.17 * open))), mul(f.y, wave + 0.14 * open * step * Math.sin(a * 2 + i)))
        if (!deep) q[1] = i ? Math.max(q[1], H * 0.022 * i) : 0
        return vertex(q, r)
      })
      if (last) {
        if (i === 1 && start) { // meet the shared ring with the least twist, then carry that turn up the limb
          const cost = ring6(j => last.reduce((d, v, k) => d + dist(box[v], box[row[(k + j) % 6]]), 0)), k = cost.indexOf(Math.min(...cost)), a = TAU * k / 6
          row = turnBy(row, k); for (const g of F) { const x = g.x, z = g.z; g.x = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))); g.z = sub(mul(z, Math.cos(a)), mul(x, Math.sin(a))) }
        }
        edges(last, (a, b, j) => faces.push([a, row[j], row[(j + 1) % 6], b]))
      } else ends.push({ row, base: true })
      last = row
    }
    const e = F.at(-1), kids = s.kids, k = kids.length
    if (!k) { ends.push({ row: last, frame: e, stem: s }); return }
    const step = Math.floor(6 / k), dirs = kids.map(q => norm(sub(q.pts.at(-1), e.o))); let best = -Infinity, order, rim
    for (let shift = 0; shift < 6; shift++) for (const sign of [-1, 1]) { const seq = kids.map((_, j) => (k + j * sign) % k), row = turnBy(last, shift), score = seq.reduce((v, q, j) => v + dot(dirs[q], norm(sub(box[row[j * step + 1]], e.o))), 0); if (score > best) { best = score; order = seq; rim = row } }
    const r = radii[rim[0]], hub = mad(e.o, e.y, 0.75 * r), centre = k === 3 ? vertex(hub, r) : null, spoke = order.map((_, i) => vertex(lerp(box[rim[i * step]], hub, k === 3 ? 0.54 : 0.73), r))
    order.forEach((q, i) => grow(kids[q], sector(rim, k, i, spoke, centre), e.o))
  }
  grow(tree.stems[0])
  relax(box, faces, 2, new Set(ends.flatMap(e => e.row)))
  const { P: skin, R, loops } = cells(box, faces, radii, ends, rng), N = normalsOf(skin, loops), P = [], wall = []
  // Two points for each corner, outside and inside the wall, then a smaller loop in the middle of the wall round every window.
  for (let i = 0; i < skin.length; i++) { const t = R[i] * 0.17 * thick * Math.min(1, 0.28 + skin[i][1] * 35 / H); P.push(mad(skin[i], N[i], t), mad(skin[i], N[i], -t)) }
  const rims = new Set(ends.flatMap(e => e.rim)), fused = pairs(loops, skin, N, rims), kind = new Uint8Array(P.length + loops.reduce((n, l) => n + l.length * 2, 0) * 3)
  for (let i = 1; i < P.length; i += 2) kind[i] = 1
  loops.forEach((own, index) => {
    const z = rng.next(), pair = fused.get(index); if (pair === null || own.length < 3) return
    const loop = pair?.loop ?? own, c = mean(loop.map(i => skin[i])), gap = pair ? 0.84 : mix(0.5 + 0.34 * z, 0.32 + 0.63 * (1 - (1 - z) ** 2.4), open), hole = loop.map(i => { kind[P.length] = 2; return P.push(lerp(c, skin[i], gap)) - 1 })
    edges(loop, (a, b, i) => { const x = hole[i], y = hole[(i + 1) % loop.length]; wall.push([2 * a, 2 * b, y, x], [2 * b + 1, 2 * a + 1, x, y]) })
  })
  const fixed = new Set()
  for (const { rim, base } of ends) edges(rim, (a, b) => { const q = [2 * a, 2 * b, 2 * b + 1, 2 * a + 1]; wall.push(base ? q : q.reverse()); fixed.add(2 * a) })
  let quads = wall
  const fine = ctx.detail > 0.4
  if (fine) { // split each edge once, those shared by two faces too
    const cut = new Map(), out = []
    for (const f of wall) {
      const mids = []; edges(f, (a, b) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); if (!cut.has(k)) { kind[P.length] = Math.max(kind[a], kind[b]) === 2 && Math.min(kind[a], kind[b]) === 2 ? 2 : kind[a] === 1 || kind[b] === 1 ? 1 : 0; cut.set(k, P.push(lerp(P[a], P[b], 0.5)) - 1) } mids.push(cut.get(k)) })
      kind[P.length] = f.some(i => kind[i] === 1) ? 1 : 0; const c = P.push(mean(f.map(i => P[i]))) - 1; f.forEach((v, i) => out.push([v, mids[i], c, mids[(i + 3) % 4]]))
    }
    quads = out
  }
  relax(P, quads, fine ? 3 : 1, fixed)
  const nor = normalsOf(P, quads), field = limbField({ limbs: tree.limbs }, { cut: false }), base = m.n, W = []
  m.at().skin(0.36, 0.55)
  for (let i = 0; i < P.length; i++) {
    const p = P[i], w = field.where(...p), n = nor[i], c = pal.stemAt(clamp(w.t * 0.94)), into = kind[i] === 1 ? 1 : 0, rim = kind[i] === 2 ? 1 : 0; W.push(w)
    m.root(w.axis, UP, false).bind(w.flex, w.phase).flex(0).ink(ctx.mark(into ? lerp(c, pal.base, 0.55) : rim ? lerp(c, pal.top, 0.3) : c, p, w.t), ctx.ground(p) * (into ? 0.55 : rim ? 0.8 : 1)).glow(pal.glow, rim * lit * mix(0.35, 0.8, w.t) * ctx.lit)
    m.v(p[0], Math.max(0, p[1]), p[2], n[0], n[1], n[2])
  }
  // Warped quads are cut along the diagonal that bends the light least.
  const agree = (a, b, c) => { const n = norm(cross(sub(P[b], P[a]), sub(P[c], P[a]))); return dot(n, add(nor[a], add(nor[b], nor[c]))) }
  m.thin(false)
  for (const [a, b, c, d] of quads) Math.min(agree(a, b, c), agree(a, c, d)) < Math.min(agree(b, c, d), agree(b, d, a)) ? m.quad(base + b, base + c, base + d, base + a) : m.quad(base + a, base + b, base + c, base + d)
  const struts = []; for (let i = 0; i < skin.length; i++) if (!rims.has(i) && skin[i][1] > H * 0.08) struts.push({ p: P[2 * i], n: nor[2 * i], w: W[2 * i], r: R[i] })
  return {
    struts, field,
    ends: ends.filter(e => e.stem).map(e => { const ps = e.rim.map(i => P[2 * i]), o = mean(ps); return { stem: e.stem, frame: { ...e.frame, o }, r: ps.reduce((s, p) => s + dist(p, o), 0) / ps.length } }),
  }
}

/** The vessel inside: one lit cord up every limb, swelling into beads, seen through the windows. */
export function heartline(ctx, m, tree, { size = 0.17, beads = 5, glass = false } = {}) {
  const { pal } = ctx, rng = ctx.fork('heart').rng
  for (const s of tree.stems) {
    const pts = curve(s.nodes.map(n => [...n.p, n.r, n.flex, n.phase, n.t]), ctx.k(s.level ? 30 : 44, 12)), row = t => pts[Math.round(t * (pts.length - 1))], k = Math.max(2, Math.round(beads * s.len / ctx.height * 2.2)), ph = rng.range(0, 1)
    m.at().skin(0.72, 0.85)
    tube(m, pts.map(p => p.slice(0, 3)), {
      keepRoot: true, sides: ctx.sides(8), cap: 'round', radius: t => row(t)[3] * size * (0.6 + 1.15 * (0.5 - 0.5 * Math.cos((t * k + ph) * TAU)) ** 4) * (s.kids.length ? 1 : mix(1, 1.7, t)),
      paint: t => { const q = row(t), b = (0.5 - 0.5 * Math.cos((t * k + ph) * TAU)) ** 4; m.root(q.slice(0, 3), s.dir, false).bind(q[4], q[5]).flex(0).ink(lerp(pal.discAt(0.25), pal.tip, b * 0.6), 0.75).glow(pal.glow2, mix(0.3, 0.95, b) * ctx.lit) },
    })
  }
}

/** Fingers and beads crowding the struts, thickest towards the crowns. n: how many at full detail. */
export function buds(ctx, m, struts, { n = 80, size = 0.012, kind = 'club' } = {}) {
  const { pal, height: H } = ctx, rng = ctx.fork('buds').rng, prof = PROFILES[kind], pool = struts.map(s => ({ s, k: rng.next() / (0.25 + s.w.t) })).sort((a, b) => a.k - b.k), N = Math.min(pool.length, ctx.count(n))
  m.skin(0.62, 0.7)
  for (let i = 0; i < N; i++) {
    const { p, n: out, w } = pool[i].s, k = H * size * rng.range(0.6, 1.5) * (ctx.detail < 0.4 ? 1.35 : 1), d = norm(add(out, [0, 0.35, 0])), ph = rng.next()
    m.at().bind(w.flex, w.phase); turned(m, mad(p, d, -k * 0.35), d, k, prof, { sides: ctx.sides(6), paint: v => m.flex(k * 1.2, v, ph).ink(pal.nubAt(v), 0.6 + 0.4 * v).glow(pal.glow, v ** 2 * 0.6 * ctx.lit) })
  }
}
