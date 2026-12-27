// Outsides of larder fruit: cross-sections, relief, skin paint, crowns, and what age and weather do to them.
import { add, clamp, GOLDEN, mix, norm, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { RIND_BITS } from './larder-stuff.js'
import { ball, blade, cord, crystal, fang } from './larder-things.js'

const { abs, sin, cos, min, max, floor, round, PI, sqrt, hypot } = Math, frac = x => x - floor(x), bell = x => Math.exp(-x * x)

/** section(u, t) from { lobes, star or facets: how many; depth 0..1; twist: turns from foot to crown; fade: how round the ends are }. */
export function sectionOf({ lobes = 0, star = 0, facets = 0, depth = 0.15, twist = 0, fade = 0.5, sharp = 1 } = {}) {
  const n = lobes || star || facets; if (!n) return null
  return (u, t) => { const f = sin(PI * clamp(t, 0.0001, 0.9999)) ** fade, a = frac((u - twist * t) * n), w = abs(a - 0.5) * 2
    if (lobes) return 1 - depth * f * (1 - (0.5 + 0.5 * cos((a - 0.5) * TAU)) ** sharp)
    if (star) return 1 - depth * f * (1 - (1 - w) ** (1.25 * sharp))
    return mix(1, cos(PI / n) / cos((a - 0.5) * TAU / n) * 1.06, f * depth) }
}

/** Relief patterns, each (u, t, p) -> 0..1 with its height in units. They add up; the strongest also drives the paint. */
const PATTERN = {
  /** Ribs from end to end. */ ribs: ({ n, twist = 0, sharp = 2 }) => (u, t) => (1 - abs(sin((u - twist * t) * n * PI)) ** sharp) * sin(PI * t) ** 0.4,
  /** Grooves from end to end: the body swells between them. */ grooves: ({ n, twist = 0 }) => (u, t) => abs(sin((u - twist * t) * n * PI)) ** 0.55 * sin(PI * t) ** 0.35,
  /** Rings round it. */ rings: ({ n, wander = 0.3 }) => (u, t, p) => { const w = abs(sin((t * n + wander * noise(p[0] * 2, p[1] * 2, p[2] * 2)) * PI)); return w ** 0.6 },
  /** Overlapping plates in spirals, each lifted at its tip. */
  scales: ({ n, rows }) => (u, t) => { let best = 0; const v = t * rows; for (let k = 0; k < 3; k++) { const j = floor(v) - k, a = frac(u * n + (((j % 2) + 2) % 2) * 0.5) - 0.5, y = v - j, w = 0.62 * (1 - (y / 2.1) ** 2.4); if (w <= 0) continue; const e = 1 - abs(a) / w; if (e <= 0) continue; const h = smooth(0, 0.22, e) * (0.25 + 0.75 * (y / 2.1)) * smooth(2.1, 1.75, y) + 0.12 * bell(a / 0.05); if (h > best) best = h } return best * sin(PI * clamp(t)) ** 0.5 },
  warts: ({ f, size = 0.42 }) => (u, t, p) => { const [a] = cells(p[0] * f, p[1] * f, p[2] * f); return smooth(size, size * 0.2, a) },
  /** A raised net, as on a melon. */ net: ({ f, w = 0.11 }) => (u, t, p) => { const k = 0.4 * noise(p[0] * f * 2, p[1] * f * 2, p[2] * f * 2), [a, b] = cells(p[0] * f + k, p[1] * f, p[2] * f + k); return smooth(w, w * 0.25, b - a) },
  /** Plates with sunk seams between them. */ plates: ({ f, w = 0.12 }) => (u, t, p) => { const k = 0.5 * noise(p[0] * f * 1.7, p[1] * f * 1.7, p[2] * f * 1.7), [a, b] = cells(p[0] * f + k, p[1] * f, p[2] * f + k); return smooth(w * 0.2, w, b - a) },
  /** Long broken ridges. */ bark: ({ n }) => (u, t, p) => { const w = u * n + 0.9 * noise(p[0] * 2.2, p[1] * 1.6, p[2] * 2.2) + 0.35 * noise(p[0] * 7, p[1] * 3, p[2] * 7), a = abs(frac(w) - 0.5) * 2, c = frac(t * 5 + 0.61 * floor(w)); return smooth(0.95, 0.55, a) * (0.55 + 0.45 * smooth(0, 0.08, min(c, 1 - c))) * sin(PI * clamp(t)) ** 0.3 },
  pits: ({ f }) => (u, t, p) => { const [a] = cells(p[0] * f, p[1] * f, p[2] * f); return smooth(0.1, 0.4, a) },
  /** Folds like a walnut. */ folds: ({ f }) => (u, t, p) => { const x = noise(p[0] * f * 0.6, p[1] * f * 0.6, p[2] * f * 0.6) * 2.2; return smooth(0, 0.34, abs(noise(p[0] * f + x, p[1] * f - x, p[2] * f + x))) },
  /** Sunk windows of clear skin. */ windows: ({ f }) => (u, t, p) => { const [a, , id] = cells(p[0] * f, p[1] * f, p[2] * f); return id > 0.35 ? smooth(0.2, 0.34, a) : 1 },
}
/** The outside of one fruit. list: [{ kind, h, ... }]; age 0..1 puckers it. Returns relief(u, t) and pattern(u, t). */
export function reliefOf(shape, list, { wrinkle = 0, lump = 0.02, seed = 0 } = {}) {
  const parts = list.map(l => ({ f: PATTERN[l.kind](l), h: l.h, lead: !!l.lead })), lead = Math.max(0, parts.findIndex(p => p.lead)), U = shape.size
  const at = (u, t) => shape.at(u, t, 1, 0)
  return {
    relief(u, t) { const p = at(u, t); let h = lump * U * fbm(p[0] * 1.3 / U + seed, p[1] * 1.3 / U, p[2] * 1.3 / U, 2); for (const e of parts) h += e.h * U * e.f(u, t, p); if (wrinkle > 0) { const n = abs(noise(p[0] * 5 / U + seed, p[1] * 2.5 / U, p[2] * 5 / U)) + 0.5 * abs(noise(p[0] * 11 / U, p[1] * 5 / U + seed, p[2] * 11 / U)); h -= wrinkle * U * 0.09 * smooth(0.3, 0, n) } return h },
    pattern(u, t) { return parts.length ? parts[lead].f(u, t, at(u, t)) : 0.5 },
  }
}

/** Paint for the skin. look: { lit: light in the hollows 0..1, spots, blush, gloss, soft, pearl, bands, tips }. */
export function skinOf(F, look) {
  const { T, U, pattern, ripe, seed } = F, green = smooth(0.4, 0.05, ripe), { lit = 0.3, spots = 0, blush = 0.6, gloss = 0.6, soft = 0.45, pearl = 0, bands = 0, tips = 0, flip = false, veins = 0 } = look
  return (q, o) => {
    const k0 = pattern(q.u, q.t), k = flip ? 1 - k0 : k0, x = q.x / U, y = q.y / U, z = q.z / U, n = fbm(x * 2.1 + seed, y * 2.1, z * 2.1, 3), sun = smooth(-0.6, 0.7, x * 0.5 + z * 0.6 + n * 1.3)
    o.set(T.skinB, soft, gloss).to(T.skinA, smooth(0.45, 0.02, q.t) * 0.75).to(T.skinC, 0.65 * smooth(0.5, 1, q.t)).to(T.blush, blush * sun * 0.9)
    o.to(T.skinA, 0.82 * (1 - k) ** 1.3).to(T.skinC, (0.25 + 0.6 * tips) * smooth(0.7, 1, k)).light(0.9 + 0.35 * n); o.ao = mix(0.5, 1, k); o.pearl = pearl
    if (bands) { const b = sin(q.t * bands * TAU + 2.2 * noise(x * 3, y * 3, z * 3)); o.to(T.skinC, 0.75 * smooth(0.35, 0.75, b)).to(T.under, 0.6 * bell((b - 0.3) / 0.14)) }
    if (spots) { const [a, , id] = cells(x * 8.5 + seed, y * 8.5, z * 8.5); const s = smooth(0.34, 0.24, a) * (id < spots ? 1 : 0); o.to(T.accent, 0.85 * s).glow(T.glow2, 0.4 * s * lit) }
    if (veins) { const v = max(smooth(0.12, 0.03, abs(noise(x * 2.4 + seed, y * 1.6, z * 2.4))), 0.6 * smooth(0.1, 0.03, abs(noise(x * 6, y * 4 + seed, z * 6)))); o.to(T.vein, 0.7 * v * veins).glow(T.glow, 0.55 * v * veins) }
    o.glow(T.glow, lit * (1 - k) ** 2.2 * (0.45 + 0.55 * smooth(-0.3, 0.4, noise(x * 4, y * 4, z * 4 + seed))) * (1 - 0.7 * green))
    if (green) { o.to(T.unripe, 0.72 * green * (0.75 + 0.5 * n)); o.gloss = mix(o.gloss, 0.35, green) }
  }
}
/** What time and weather do to any skin, whatever it is made of: mould that eats in and glows, dust, then soil in the hollows. */
export function wearOf(F) {
  const { T, U, pattern, seed, grime, rot } = F; if (!(rot > 0 || grime > 0)) return null
  return (q, o) => {
    const k = pattern(q.u, q.t), x = q.x / U, y = q.y / U, z = q.z / U
    if (rot > 0) { const r = smooth(0.42 - rot * 0.55, 0.62 - rot * 0.4, fbm(x * 1.7 + 8, y * 1.7 + seed, z * 1.7, 4) + 0.42), ring = bell((r - 0.45) / 0.16); o.to(T.night, 0.72 * r).to(T.mould, 0.85 * smooth(0.55, 1, r)).glow(T.mould, rot * (0.8 * ring + 0.22 * smooth(0.6, 1, r))); o.light(1 - 0.25 * rot); o.gloss = mix(o.gloss, 0.1, r) }
    if (grime > 0) { const low = smooth(0.7, -0.5, y), d = clamp(grime * (0.55 + 0.9 * (1 - k) + 0.7 * low + 1.2 * noise(x * 7, y * 7, z * 7)) - 0.15 * (1 - grime)), c = smooth(0.35, 0.7, d); o.to(T.dust, 0.62 * smooth(0, 0.6, d)).to(T.soil, c); o.gloss *= 1 - 0.85 * d; o.ga *= 1 - 0.8 * c; o.soft *= 1 - 0.5 * d; o.pearl *= 1 - d }
  }
}

// Crowns: what is left of the flower and the stalk. crown(F, o) -> [{ p, n, draw(D) }] like the grown things inside.
const topOf = (F, t = 0.985) => { const { shape } = F, p = shape.at(0, 1, 1, 0); return [0, p[1] - 0.012 * F.U, 0] }
const ringed = (F, n, r, fn) => { const c = topOf(F); for (let i = 0; i < n; i++) { const a = i / n * TAU + F.seed, w = i % 2 ? 0.9 : 1; fn(i, a, [c[0] + cos(a) * r, c[1] - 0.2 * r, c[2] + sin(a) * r], [cos(a), 0, sin(a)], w) } }
export const CROWNS = {
  /** A curved stalk with a cork end. */
  stalk(F, { long = 0.32, wide = 0.06, bow = 0.6 } = {}) { const { T, U } = F, c = topOf(F); return [{ p: add(c, [0.002, -0.03 * U, 0.002]), n: [0, 1, 0], draw(D) { const { m } = D, L = long * U, w = wide * U; cord(m, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [bow * L * t * t * 0.8, L * t * (1 - 0.18 * bow * t), 0.1 * L * sin(t * 5)] }), t => w * (1.25 - 0.55 * sin(t * PI * 0.8) + 0.7 * bell(t / 0.14)), { sides: D.k(10, 6), twist: 1, bump: (t, a) => 1 + 0.12 * cos(a * 5), paint: (t, a) => m.ink(T.blend(T.leaf, T.cork, t ** 2), 0.7 + 0.3 * smooth(-1, 1, cos(a * 5))).skin(0.3, 0.35).glow(T.glow, 0.15 * bell((t - 0.05) / 0.1) * D.lit) }) } }] },
  /** Sepals that curl back. */
  calyx(F, { n = 6, long = 0.42, wide = 0.12, curl = 1.9, rise = 0.25, lit = 0.3 } = {}) { const { T, U } = F, out = []; ringed(F, n, 0.035 * U, (i, a, p, d) => out.push({ p, n: norm([d[0], rise, d[2]]), draw(D) { D.turn([0, -1, 0], () => blade(D.m, long * U * (i % 2 ? 0.82 : 1), wide * U, { nu: 4, nv: D.k(9, 5), curl: curl * 0.55, cup: -0.3, wave: 0.25, paint: (t, s) => D.m.ink(T.blend(T.leaf, abs(s) > 0.8 ? T.accent : T.skinC, 0.7 * t), 0.75 + 0.25 * t).skin(0.75, 0.4).glow(T.glow, (lit * smooth(0.5, 1, t) + 0.25 * bell(s / 0.12) * lit) * D.lit).flex(0.03 * U, t, i / n) })); D.m.flex(0) } })); return out },
  /** A tuft of swords, as on a pineapple. */
  tuft(F, { n = 26, long = 0.62, wide = 0.06, lit = 0.35 } = {}) { const { T, U } = F, c = topOf(F), out = []; for (let i = 0; i < n; i++) { const k = i / n, a = i * GOLDEN, r = 0.09 * U * sqrt(1 - k), d = [cos(a), 0, sin(a)]; out.push({ p: add(c, [d[0] * r, 0.05 * U * k, d[2] * r]), n: norm([d[0] * (1 - k), 0.35 + 1.4 * k, d[2] * (1 - k)]), draw(D) { D.turn(d, () => blade(D.m, long * U * (0.65 + 0.35 * sin(k * PI)), wide * U, { nu: 2, nv: D.k(9, 4), curl: 1.1 * (1 - k) + 0.15, cup: 0.6, point: 1.3, paint: t => D.m.ink(T.blend(T.leaf, T.accent, t * t), 0.55 + 0.45 * t).skin(0.6, 0.55).glow(T.glow, lit * smooth(0.55, 1, t) * D.lit).flex(0.05 * U, t, k * 3) })); D.m.flex(0) } }) } return out },
  /** A crown of horns. */
  horns(F, { n = 7, long = 0.4, wide = 0.055, curl = 0.6, r = 0.12, lit = 0.6 } = {}) { const { T, U } = F, out = []; ringed(F, n, r * U, (i, a, p, d) => out.push({ p: add(p, [0, -0.02 * U, 0]), n: norm([d[0] * 0.75, 1, d[2] * 0.75]), draw(D) { D.turn(d, () => fang(D.m, wide * U, long * U * (i % 2 ? 0.75 : 1), { sides: D.k(8, 5), rows: D.k(9, 5), curl: -curl, paint: t => D.m.ink(T.blend(T.skinA, T.accent, t)).skin(0.35, 0.85, 0.1).glow(T.glow2, lit * smooth(0.55, 1, t) * D.lit) })) } })); return out },
  /** Curling threads with a lamp at each end. */
  feelers(F, { n = 5, long = 0.7, lit = 0.9 } = {}) { const { T, U } = F, out = []; ringed(F, n, 0.03 * U, (i, a, p, d) => out.push({ p, n: norm([d[0] * 0.6, 1, d[2] * 0.6]), draw(D) { D.turn(d, () => { const { m } = D, L = long * U * (1 - 0.12 * (i % 3)), k = D.k(24, 10), pts = [[0, 0, 0]]; let x = 0, y = 0; for (let j = 1; j <= k; j++) { const s = j / k, b = 0.35 + 5.2 * s ** 2.6; x += sin(b) * L / k; y += cos(b) * L / k; pts.push([x, y, 0.05 * L * sin(s * 6 + i)]) } cord(m, pts, s => U * (0.022 - 0.014 * s), { sides: D.k(6, 4), paint: s => m.ink(T.blend(T.leaf, T.accent, s)).skin(0.6, 0.6).glow(T.glow, 0.5 * s * s * lit * D.lit).flex(0.09 * U, s, i / n) }); m.flex(0.09 * U, 1, i / n).ink(T.pale).skin(0.7, 1).glow(T.glow2, lit * D.lit); ball(m, pts[k], 0.034 * U, { nu: D.k(9, 5), nv: D.k(6, 4) }); m.flex(0) }) } })); return out },
  /** A ruff of petals that never fell. */
  petals(F, { n = 9, long = 0.38, wide = 0.17, curl = 1, rise = 0.8, lit = 0.5 } = {}) { const { T, U } = F, out = []; for (const row of [0, 1]) ringed(F, n, (0.06 - 0.02 * row) * U, (i, a, p, d) => out.push({ p, n: norm([d[0], rise + row * 0.9, d[2]]), draw(D) { D.turn(d, () => blade(D.m, long * U * (1 - row * 0.25), wide * U, { nu: 5, nv: D.k(8, 5), curl, cup: 0.35, point: 0.3, wave: 0.5, paint: (t, s) => D.m.ink(T.blend(T.blend(T.accent, T.flesh, t), T.pale, 0.5 * abs(s) ** 3)).skin(0.95, 0.4, 0.15).glow(T.glow2, lit * (0.6 * bell(t / 0.3) + 0.4 * smooth(0.9, 1, t)) * D.lit).flex(0.04 * U, t, i / n) })); D.m.flex(0) } })); return out },
  /** A knot of crystals. */
  shards(F, { n = 9, long = 0.36, wide = 0.05 } = {}) { const { T, U } = F, c = topOf(F), out = []; for (let i = 0; i < n; i++) { const a = i * GOLDEN, k = sqrt((i + 0.5) / n), d = [cos(a) * k, 0, sin(a) * k], h = long * U * (1 - 0.55 * k); out.push({ p: add(c, [d[0] * 0.1 * U, -0.05 * U, d[2] * 0.1 * U]), n: norm([d[0] * 0.8, 1, d[2] * 0.8]), draw(D) { crystal(D.m, wide * U, h, { spinBy: a, paint: (t, f) => D.m.ink(T.blend(T.glow, T.pale, 0.3 + 0.5 * t * (0.7 + 0.3 * sin(f * 2.4)))).skin(0.7, 1, 0.4).glow(T.glow, (0.7 * (1 - t) + 0.05) * D.lit) }) } }) } return out },
  none: () => [],
}

/** Things set on the skin: thorns, hairs, warts of light. list: [{ kind, n, h, ... }]. Points at (u, t) face straight out. */
export function bitsOf(F, list) {
  const out = [], { shape, T, U, rng } = F
  for (const b of list) {
    const c = [0]; for (let i = 0; i < 64; i++) c.push(c[i] + shape.radius((i + 0.5) / 64) + 0.02); let turn = 0
    for (let i = 0; i < b.n; i++) {
      const w = (i + 0.5) / b.n * c[64]; let k = 0; while (c[k + 1] < w && k < 63) k++; let t = (k + (w - c[k]) / (c[k + 1] - c[k])) / 64, u = frac(i * GOLDEN / TAU + rng.range(-0.01, 0.01)); if (b.star) u = (floor(rng.next() * b.star) + (b.place ?? 0.5)) / b.star + (b.twist ?? 0) * t; if (t < 0.03 || t > (b.top ?? 0.95)) continue
      if (b.where && !b.where(F, shape.at(u, t, 1, 0), t)) continue
      const p = shape.at(u, t), e = 0.004, a = shape.at(u + e, t, 1, 0), z = shape.at(u - e, t, 1, 0), v = shape.at(u, min(1, t + e), 1, 0), y = shape.at(u, t - e, 1, 0); let n = norm([(v[1] - y[1]) * (a[2] - z[2]) - (v[2] - y[2]) * (a[1] - z[1]), (v[2] - y[2]) * (a[0] - z[0]) - (v[0] - y[0]) * (a[2] - z[2]), (v[0] - y[0]) * (a[1] - z[1]) - (v[1] - y[1]) * (a[0] - z[0])]); if (!(hypot(...n) > 0.5)) continue
      const h = b.h * U * rng.range(0.75, 1.2) * (b.taper ? 0.45 + 0.55 * sin(PI * t) : 1), way = rng.range(0, TAU), ph = rng.next()
      out.push({ p, n, skin: true, small: h, draw(D) { const { m } = D, r = (b.w ?? 0.2) * h
        if (RIND_BITS[b.kind]) RIND_BITS[b.kind](D, h, F.D.rng(b.kind + i))
        else if (b.kind === 'thorn') D.turn([0, 1, 0], () => fang(m, r, h, { sides: D.k(6, 4), rows: D.k(5, 3), curl: b.curl ?? 0.5, paint: s => m.ink(T.blend(T.skinA, T.accent, smooth(0, 0.8, s)), 0.6 + 0.4 * s).skin(0.35, 0.85, 0.1).glow(T.glow2, (b.lit ?? 0.5) * smooth(0.6, 1, s) * D.lit) }))
        else if (b.kind === 'hair') { const c = cos(way) * h * 0.5, s = sin(way) * h * 0.5; cord(m, [[0, -0.02 * h, 0], [c * 0.2, h * 0.5, s * 0.2], [c, h * 0.9, s]], q => r * (1 - 0.8 * q), { sides: 3, round: false, paint: q => m.ink(T.blend(T.skinA, T.accent, q)).skin(0.7, 0.3).glow(T.glow, (b.lit ?? 0.4) * smooth(0.5, 1, q) * D.lit).flex(h * 0.2, q, ph) }); m.flex(0) }
        else { ball(m, [0, h * 0.15, 0], h, { nu: D.k(9, 5), nv: D.k(6, 4), tall: 0.8, paint: q => m.ink(T.blend(T.skinB, T.accent, q)).skin(0.8, 1, 0.2).glow(T.glow2, (b.lit ?? 0.7) * smooth(0.35, 1, q) * D.lit) }) } } })
    }
  }
  return out
}
