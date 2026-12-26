// Braided trunks that open into lace: strands wound round one leaning axis, leaders that part, curved limbs, and sprays of a net
// that forks, fuses and leaves small many-sided gaps.
// Adapted from Onyro Tools (MIT, Copyright (c) 2026 Onyro (Anthony Kyriazis)), web/sdk/src/recipes/components/lbundle.js
// (radialBundle: the ring of strands that lean, twist, flare at the foot and split between leaders; curved forks) and
// dendrite-cards.js (netAtlasLines: forking growth with fusion in a lobed fan). See THIRD_PARTY.md. His net is drawn into a
// texture; ours is grown once a plant and written as thin ribbons, so it needs no picture, sways strand by strand and carries light.
import { add, clamp, dist, frame, GOLDEN, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { PROFILES, tube, turned } from '../core/shapes.js'

const UP = [0, 1, 0], wander = (x, s) => Math.sin(x + s * 1.7) * 0.55 + Math.sin(x * 2.13 + s * 3.1) * 0.3 + Math.sin(x * 4.37 + s * 5.3) * 0.15

/**
 * A flat net grown in a fan, foot at [0, 0], about 1 tall, as chains between its forks: [{ p: [[x, y], ...], w: [...], d: [...] }],
 * w half-widths, d 0 at the foot .. 1 at the furthest end. Tips that meet another line join it, which closes the gaps.
 */
export function net(rng, { fan = 1.7, split = 0.9, curl = 0.35, open = 0.1, long = 0.12, short = 0.055, ratio = 0.8, join = 0.024, step = 0.03, line = 0.0045, stem = 0.02, stalk = 0.14 } = {}) {
  const half = fan * 0.5 * rng.range(0.85, 1.15), lobes = rng.int(2, 4), cut = rng.range(0.1, 0.2), P = [], par = [], grid = new Map(), cs = 0.04, joins = [], key = (x, y) => Math.floor(x / cs) * 4096 + Math.floor(y / cs)
  const reach = a => 0.97 * (1 - cut * Math.abs(Math.sin(Math.PI * lobes * (a + half) / (2 * half))) ** 0.6 * (Math.abs(a) < half * 0.92 ? 1 : 0)) * (0.93 + 0.07 * Math.cos(a * 2)), inside = (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, y); return Math.abs(a) < half && r < reach(a) }
  const put = (p, q) => { P.push(p); par.push(q); const k = key(...p); (grid.get(k) ?? grid.set(k, []).get(k)).push(P.length - 1); return P.length - 1 }
  const kin = (i, j) => { const up = new Set(); for (let a = i, n = 0; a >= 0 && n < 5; a = par[a], n++) up.add(a); for (let a = j, n = 0; a >= 0 && n < 5; a = par[a], n++) if (up.has(a)) return true; return false }
  let at = put([0, 0], -1); for (let y = step * 1.4; y < stalk; y += step * 1.4) at = put([rng.range(-0.004, 0.004), y], at)
  let live = [[at, -split * 0.5, long, long], [at, split * 0.5, long, long]]
  for (let it = 0; it < 90 && live.length; it++) {
    const next = []
    for (const [i, h0, left, len] of live) {
      const q = P[i], h = h0 + rng.range(-0.5, 0.5) * curl + (Math.atan2(q[0], q[1]) - h0) * open, p = [q[0] + Math.sin(h) * step, q[1] + Math.cos(h) * step]; if (!inside(...p)) continue
      let hit = -1, best = join; const gx = Math.floor(p[0] / cs), gy = Math.floor(p[1] / cs)
      for (let a = gx - 1; a <= gx + 1; a++) for (let b = gy - 1; b <= gy + 1; b++) for (const j of grid.get(a * 4096 + b) ?? []) { const d = Math.hypot(P[j][0] - p[0], P[j][1] - p[1]); if (d < best && !kin(i, j)) { best = d; hit = j } }
      if (hit >= 0) { if (rng.next() < 0.85) joins.push([i, hit]); continue }
      const k = put(p, i); if (left - step > 0) { next.push([k, h, left - step, len]); continue }
      const l = Math.max(short, len * ratio) * rng.range(0.8, 1.2), s = split * rng.range(0.75, 1.25), skew = rng.range(-0.18, 0.18) * split; next.push([k, h - s / 2 + skew, l, l], [k, h + s / 2 + skew, l, l])
    }
    live = next
  }
  const n = P.length, kids = P.map(() => []), tips = new Float32Array(n), D = new Float32Array(n); for (let i = 1; i < n; i++) { kids[par[i]].push(i); D[i] = D[par[i]] + Math.hypot(P[i][0] - P[par[i]][0], P[i][1] - P[par[i]][1]) }
  for (let i = n - 1; i > 0; i--) { if (!kids[i].length) tips[i] = 1; tips[par[i]] += tips[i] }
  let far = 1e-6; for (const d of D) far = Math.max(far, d); const wide = i => Math.max(line, stem * (Math.max(1, tips[i]) / Math.max(1, tips[0])) ** 0.42), fused = new Set(joins.flat())
  const chains = [], from = [0]
  while (from.length) { const s = from.pop(); for (const k of kids[s]) { const c = [s, k]; let e = k; while (kids[e].length === 1) c.push(e = kids[e][0]); const w = c.map(wide); w[0] = Math.min(w[0], w[1] * 1.15); chains.push({ p: c.map(i => P[i]), w, d: c.map(i => D[i] / far), end: !kids[e].length && !fused.has(e) }); if (kids[e].length) from.push(e) } }
  for (const [a, b] of joins) chains.push({ p: [P[a], P[b]], w: [line, line], d: [D[a] / far, D[b] / far], end: false, link: true })
  return { chains, ends: chains.filter(c => c.end).map(c => ({ p: c.p.at(-1), d: c.d.at(-1), p0: c.p[0], d0: c.d[0] })) }
}

/** A net written on frame f, S metres tall, growing along +y with its face along +z: bent back, cupped, its brush as set by bind(). */
export function spray(ctx, m, f, S, N, { bend = 0.35, cup = 0.3, sway = 0.16, phase = 0, tone = 0, thick = 1, dew = 0 } = {}) {
  const { pal } = ctx, lit = ctx.lit, coarse = ctx.detail < 0.4, mid = !coarse && ctx.detail < 0.75, fat = thick * (coarse ? 2.1 : mid ? 1.35 : 1)
  const lift = (x, y) => [x, y - bend * bend * y * y * 0.35, -bend * y * y + cup * x * x * 1.4 + 0.04 * Math.sin(x * 9 + y * 7 + phase * 9)]
  m.at(f, S).head(false).skin(0.55, 0.5, 0.05).thin(true)
  for (const c of N.chains) {
    if (coarse && (c.end || c.link)) continue
    const ids = (coarse || mid) && c.p.length > 2 ? [0, c.p.length - 1] : c.p.map((_, i) => i); let a0 = -1, b0 = -1
    ids.forEach((i, k) => {
      const p = c.p[i], q = c.p[ids[Math.min(ids.length - 1, k + 1)]], o = c.p[ids[Math.max(0, k - 1)]], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = (q[1] - o[1]) / l, ny = -(q[0] - o[0]) / l, w = c.w[i] * fat * (c.end && k === ids.length - 1 ? 0.55 : 1), d = c.d[i], A = lift(p[0] - nx * w, p[1] - ny * w), B = lift(p[0] + nx * w, p[1] + ny * w)
      const thin = clamp((c.w[i] - 0.0045) / 0.012), e = d ** 1.5
      m.flex(sway, d, phase + p[0] * 0.12).ink(ctx.mark(thin > 0.4 ? pal.stemAt(clamp(0.72 + d * 0.3)) : pal.discAt(clamp(0.25 + tone + e * 0.75)), m.world([p[0], p[1], 0]), 0.6 + d * 0.4), 0.45 + 0.55 * d).glow(c.end ? pal.glow2 : pal.glow, clamp((c.end && k ? 0.55 : 0.06) + e * 0.16) * lit)
      // The two edges lean apart, so a flat strand takes the light like a round one.
      const s = 0.62, z = 2 * bend * p[1], nn = norm([-2.8 * cup * p[0], z, 1]), a = m.v(...A, ...norm([nn[0] - nx * s, nn[1] - ny * s, nn[2]])), b = m.v(...B, ...norm([nn[0] + nx * s, nn[1] + ny * s, nn[2]]))
      if (k) m.quad(a0, b0, b, a); a0 = a; b0 = b
    })
  }
  m.thin(false)
  if (dew > 0) { const n = Math.min(N.ends.length, ctx.count(dew)), hop = Math.max(1, Math.floor(N.ends.length / Math.max(1, n))); for (let i = 0; i < n; i++) { const e = N.ends[(i * hop + Math.floor(phase * 7)) % N.ends.length], k = 0.017 * (coarse ? 1.8 : 1), p = lift(...(coarse ? e.p0 : e.p)); turned(m, mad(p, UP, -k * 0.7), [0, 0.8, 0.4], k, PROFILES.ball, { sides: ctx.sides(6), paint: v => m.flex(sway, coarse ? e.d0 : e.d, phase + e.p[0] * 0.12).skin(0.6, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, (0.4 + 0.5 * v) * lit) }) } }
  m.at().head(null)
}

/**
 * Strands wound round a leaning trunk, parting between leaders, each running on into limbs that end at the targets given.
 * targets: [{ p, d }] points in the crown (metres), with the way out of it. Returns the limb ends: [{ p, d, flex, phase, r }].
 */
export function braid(ctx, m, targets, { strands = 12, ring = 0.05, girth = 0.03, height = 0.5, twist = 2.2, lean = 0.12, sCurve = 0.08, leaders = 1, part = 0.4, apart = 0.16, flare = 1.4, way = 0, drift = 0.4 } = {}) {
  const { height: H, pal } = ctx, rng = ctx.fork('braid').rng, T = H * height, n = Math.max(leaders * 2, Math.round(strands)), R = H * ring, seed = rng.range(0, 50), turn = rng.range(0, TAU), lit = ctx.lit, out = []
  const axis = y => { const f = clamp(y / T, 0, 1.3), a = H * lean * f * f + H * sCurve * (0.5 * Math.sin(f * TAU) + 0.3 * wander(f * 7, seed)), b = H * sCurve * (0.6 * Math.sin(f * Math.PI) + 0.3 * wander(f * 6, seed + 4)); return [Math.cos(way) * a - Math.sin(way) * b, y, Math.sin(way) * a + Math.cos(way) * b] }
  const zero = axis(0), leadAt = (l, y) => { const s = smooth(part * T, mix(part * T, T, 0.7), y), c = R * (leaders > 1 ? 0.55 : 0) * s + (leaders > 1 ? H * apart * Math.max(0, y / T - part) ** 1.5 : 0), a = turn + l / leaders * TAU + twist * 0.25 * y / T, o = axis(y); return [o[0] - zero[0] + Math.cos(a) * c, y, o[2] - zero[2] + Math.sin(a) * c] }
  const sway = y => 0.62 * clamp(y / H) ** 1.2, flexTo = p => Math.min(0.92, sway(p[1]) + 0.12 * clamp(Math.hypot(p[0], p[2]) / H))
  // A dark core, so no light comes through between the strands low down.
  const rows = ctx.k(22, 8); for (let l = 0; l < leaders; l++) { const pts = Array.from({ length: rows + 1 }, (_, i) => leadAt(l, T * 0.97 * i / rows)); m.at().skin(0.2, 0.35); tube(m, pts, { keepRoot: true, sides: ctx.sides(9), cap: 'point', radius: t => R * mix(0.95, 0.5 / Math.sqrt(leaders), smooth(part, 0.95, t)) * mix(0.5, 1, smooth(0, 0.12, t)), paint: (t, a, p) => { const y = T * 0.97 * t; m.root(leadAt(l, y), UP, false).bind(sway(y), 0.3).flex(0).glow().ink(pal.stemAt(t * 0.45).map(x => x * 0.6), 0.55) } }) }
  const strand = Array.from({ length: n }, (_, i) => ({ l: i % leaders, a: i / n * TAU + rng.range(-0.12, 0.12), ph: rng.range(0, 50), k: rng.range(0.85, 1.2), to: [] }))
  const ringR = y => R * (1 + flare * Math.exp(-y / (H * 0.045))) * mix(1, 1 / Math.sqrt(leaders) * 0.9, smooth(part * T, T * 0.9, y)), foot = (s, y) => { const f = clamp(y / T), fade = Math.sin(Math.PI * Math.min(1, f * 1.05)), a = s.a + twist * f + drift * 0.3 * wander(f * 5, s.ph) * fade, r = ringR(y) * (1 + drift * 0.3 * wander(f * 6, s.ph + 9) * fade), o = leadAt(s.l, y); return [o[0] + Math.cos(a) * r, y, o[2] + Math.sin(a) * r] }
  // Every target takes the strand that already points at it, and no strand takes more than its share.
  const share = Math.ceil(targets.length / n), ends = strand.map(s => foot(s, T))
  for (const t of targets) { let best = 1e9, k = 0; strand.forEach((s, i) => { if (s.to.length >= share) return; const e = ends[i], d = dist(e, t.p) + s.to.length * H * 0.03; if (d < best) { best = d; k = i } }); strand[k].to.push(t) }
  const run = (pts, r0, r1, phase, tone0, tone1, sides, cap, base) => {
    const N = pts.length - 1, rad = t => base && t === 0 ? 0.0005 : mix(r0, r1, t ** 0.8) * (base ? (1 + 0.75 * Math.exp(-t * 14)) * mix(0.22, 1, smooth(0, 0.055, t)) : 1); m.at().skin(0.3, 0.5)
    tube(m, pts, { keepRoot: true, sides: ctx.sides(sides), cap, radius: rad, paint: (t, a, p) => { const q = pts[Math.round(t * N)]; m.root(q, UP, false).bind(base ? sway(q[1]) : flexTo(q), phase).flex(0).ink(ctx.mark(pal.stemAt(mix(tone0, tone1, t)), p, t), ctx.ground(p) * 0.92).glow(pal.glow, 0.2 * smooth(0.55, 1, mix(tone0, tone1, t)) * lit) } })
    m.recordLimb({ nodes: pts.filter((_, i) => i % 3 === 0 || i === N).map((p, i, l) => ({ p, r: rad(i / Math.max(1, l.length - 1)), t: i / Math.max(1, l.length - 1), flex: flexTo(p), phase })), depth: base ? 0 : 1 })
  }
  for (const s of strand) {
    const phase = 0.3 + s.l * 0.06, nr = ctx.k(30, 9), r0 = H * girth * s.k * 0.62, r1 = r0 * (s.to.length ? 0.72 : 0.3), stop = s.to.length ? T : T * rng.range(0.8, 0.96), pts = [foot(s, 0), ...Array.from({ length: nr + 1 }, (_, i) => foot(s, stop * i / nr))]; pts[1] = mad(pts[1], UP, r0 * 0.05) // the foot is closed
    run(pts, r0, r1, phase, 0.02, 0.62, 7, s.to.length ? 'round' : 'point', true)
    if (!s.to.length) continue
    // The strand runs on as one bough towards the middle of its targets, then each limb leaves along the bough's own heading.
    const e = pts.at(-1), h = norm(sub(e, pts.at(-2))), c = mul(s.to.reduce((a, t) => add(a, t.p), [0, 0, 0]), 1 / s.to.length), L = dist(e, c), many = s.to.length > 1, q = many ? add(e, mul(sub(c, e), 0.52)) : c, k = ctx.k(12, 5)
    const bez = (a, d0, b, d1, l, N) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, u = 1 - t, A = mad(a, d0, l * 0.42), B = mad(b, d1, -l * 0.35); return [0, 1, 2].map(j => u * u * u * a[j] + 3 * u * u * t * A[j] + 3 * u * t * t * B[j] + t * t * t * b[j]) })
    const mid = norm(add(sub(q, e), mul(h, L * 0.25))); const bough = bez(e, h, q, many ? mid : s.to[0].d, dist(e, q), k)
    run(bough, r1, r1 * 0.66, phase, 0.62, 0.8, 6, 'round', false)
    if (!many) { out.push({ p: q, d: s.to[0].d, flex: flexTo(q), phase, r: r1 * 0.66 }); continue }
    for (const t of s.to) { const limb = bez(q, mid, t.p, t.d, dist(q, t.p), k); run(limb, r1 * 0.6, r1 * 0.3, phase, 0.8, 0.95, 5, 'round', false); out.push({ p: t.p, d: t.d, flex: flexTo(t.p), phase, r: r1 * 0.3 }) }
  }
  return out
}

/** Points spread through a crown's shell. shape(dir) -> radius in metres. */
export function shell(rng, n, centre, shape, { from = -0.35, deep = 0.55 } = {}) {
  return Array.from({ length: n }, (_, i) => { const y = mix(1, from, (i + 0.5) / n), a = i * GOLDEN + rng.range(-0.2, 0.2), s = Math.sqrt(1 - y * y), d = [Math.cos(a) * s, y, Math.sin(a) * s], r = shape(d); return { p: mad(centre, d, r * deep * rng.range(0.82, 1.1)), d, r } })
}
export const facing = (p, d, roll) => { const f = frame(p, d); return { ...f, x: rotate(f.x, f.y, roll), z: rotate(f.z, f.y, roll) } }
