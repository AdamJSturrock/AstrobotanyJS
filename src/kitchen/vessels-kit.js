// What every vessel is made with: one surface things rest on, given as a height over the table, so that the mesh, heightAt() and whatever
// the kitchen puts down always agree. Everything is drawn with +z towards the guest and turned to face the pictures at the end.
import { add, bead, blend, chance, clamp, cross, dist, dot, fbm3, feeler, frame, GOLDEN, hue, lerp, line, mad, metal, mix, mul, n3, norm, OUTLINES, ring, rotate, shades, smooth, sub, surface, TAU, trunk, UP, leaf, blade } from '../parts/remake-e-kit.js'
export * from '../parts/remake-e-kit.js'
const { sin, cos, abs, max, min, PI, exp, hypot, round, floor, sqrt, atan2 } = Math
export { atan2 }
export const Z = [0, 0, 1], X = [1, 0, 0]
/** Angle b on the table: 0 is right, a quarter turn is towards the guest. */
export const at = (b, r = 1, y = 0) => [cos(b) * r, y, sin(b) * r]
export const gap = (a, b) => { const d = ((a - b) % TAU + TAU * 1.5) % TAU - PI; return d } // how far a is past b, -PI..PI
const cell = (i, s) => chance(i + s * 7.13, s * 3.7 + 1)

/** Outlines, as the share of the radius at angle b (1 at the widest). */
export const OUT = {
  round: () => () => 1,
  oval: k => b => k / hypot(k * cos(b), sin(b)),
  /** Gielis: n corners, sharper as p falls under 2. */
  star: (n, p = 1.3, turn = 0) => { const f = b => 1 / (abs(cos((b + turn) * n / 4)) ** p + abs(sin((b + turn) * n / 4)) ** p) ** (1 / p), top = p < 2 ? 1 : 2 ** (0.5 - 1 / p) * sqrt(2) / 1; return b => f(b) / top },
  lobes: (n, d = 0.12, turn = 0, sharp = 1) => b => 1 - d * (1 - abs(cos((b + turn) * n / 2)) ** sharp),
  /** A stone with n flat sides, no two alike. */
  shard: (n, seed, rough = 0.35) => { const S = Array.from({ length: n }, (_, i) => [(i + 0.55 * (cell(i, seed) - 0.5)) / n * TAU + seed, 1 - rough * cell(i, seed + 9)]); const f = b => { let r = 9; for (const [a, d] of S) { const c = cos(b - a); if (c > 0.05) r = min(r, d / c) } return r }; let top = 0; for (let i = 0; i < 180; i++) top = max(top, f(i / 180 * TAU)); return b => f(b) / top },
  polygon: (n, turn = 0) => b => cos(PI / n) / cos(((b + turn) % (TAU / n) + TAU / n) % (TAU / n) - PI / n),
  pebble: (seed, d = 0.13) => b => 1 - d + d * (n3(cos(b) * 1.3 + seed, 1.7, sin(b) * 1.3) + 0.4 * n3(cos(b) * 2.9 + seed, 4, sin(b) * 2.9)) / 1.1,
  heart: (turn = 0) => b => { const c = b + turn + PI / 2; return (0.62 + 0.3 * abs(sin(c / 2)) ** 0.7 - 0.36 * exp(-((gap(c, 0) / 0.42) ** 2)) + 0.13 * exp(-((gap(c, PI) / 0.3) ** 2))) / 1.03 },
  egg: k => b => { const c = cos(b); return k / hypot(k * c, sin(b)) * (1 + 0.16 * c) / 1.16 },
  /** A leaf that points along b = 0: long, its half width w, tip and foot drawn out. */
  leaf: (w, tip = 1.4, foot = 0.8) => { const N = 200, T = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { const v = i / N, x = v * 2 - 1, y = w * 2 * v ** foot * (1 - v) ** tip / ((foot / (foot + tip)) ** foot * (tip / (foot + tip)) ** tip) / 2; const a = atan2(y, x) / PI; T[Math.min(N, Math.round(a * N))] = hypot(x, y) } let last = 1; for (let i = 0; i <= N; i++) { if (T[i]) last = T[i]; else { let j = i; while (j <= N && !T[j]) j++; T[i] = j <= N ? mix(last, T[j], 1 / (j - i + 1)) : last; last = T[i] } } return b => { const q = abs(gap(b, 0)) / PI * N, i = min(N - 1, floor(q)); return mix(T[i], T[i + 1], q - i) } },
}
/** How the inside rises from the middle (0) to the rim (1). */
export const RISE = {
  bowl: q => 1 - sqrt(max(0, 1 - q ** 2.1)) * 0.98 - 0.02 * (1 - q), plate: q => 0.12 * q * q + 0.88 * smooth(0.62, 1, q) ** 1.2, coupe: q => q ** 2.2, dishy: q => smooth(0.3, 1, q) ** 1.15, cup: q => 0.04 * q * q + 0.96 * smooth(0.5, 1.12, q) ** 0.75 / smooth(0.5, 1.12, 1) ** 0.75, flat: q => 0.2 * q ** 6 + 0.8 * smooth(0.86, 1, q), cone: q => 0.75 * q + 0.25 * q ** 4, deep: q => 1 - (1 - q ** 3) ** 0.8,
}

/**
 * A vessel's body: outline out(b), inside height floor + deep * rise(q, b) + lip(b) * q^3 + relief(x, z, q, b), q 0 middle .. 1 rim.
 * both: the relief shows on the outside too. thick its wall, bulge(q, b) metres on the outside. neck: [[share of the radius, metres above the rim], ...] closes it over the belly.
 */
export function bowl(o) {
  const { at: [cx, cz] = [0, 0], R, out = () => 1, floor: y0 = 0.02, deep = 0.03, rise = RISE.coupe, lip = () => 0, lipPow = 3, relief = null, thick = 0.006, bulge = null, neck = null, low = 0.0005, both = false } = o, T = typeof thick === 'function' ? thick : () => thick
  const plain = (q, b) => { const r = R * out(b) * q; return [r, y0 + deep * rise(q, b) + lip(b) * q ** lipPow] }
  const side = (q, b) => { const e = 0.006, A = plain(max(0, q - e), b), B = plain(q + (q < 1 ? min(e, 1 - q) : 0), b), l = hypot(B[0] - A[0], B[1] - A[1]) || 1; return [(B[0] - A[0]) / l, (B[1] - A[1]) / l] }
  const point = (q, b) => { const [r, y] = plain(q, b), x = cx + cos(b) * r, z = cz + sin(b) * r; return [x, y + (relief ? relief(x - cx, z - cz, q, b) : 0), z] }
  const heightAt = (x, z) => { const u = x - cx, v = z - cz, b = atan2(v, u), r = hypot(u, v), q = r / (R * out(b)); return q > 1 ? -Infinity : point(q, b)[1] }
  let small = 9; for (let i = 0; i < 60; i++) small = min(small, R * out(i / 60 * TAU)); let rim = 9, top = -9; for (let i = 0; i < 90; i++) { const y = point(1, i / 90 * TAU)[1]; rim = min(rim, y); top = max(top, y) }
  let q1 = 0.05; while (q1 < 0.98 && rise(q1, 0) < 0.22) q1 += 0.02
  const body = { at: [cx, cz], R, small, rim, top, floor: y0, deep: rim - y0, flat: small * q1, out, point, heightAt, o }
  body.draw = (ctx, m, paint, { nu = 96, nv = 20, glass = false, thin = false, part = null, on = { flex: 0, phase: 0.3 }, dense = 0.85, from = 0, only = null } = {}) => {
    const rows = [], fine = ctx.detail > 0.6 ? 1.35 : 1, NV = ctx.k(nv * fine, 7), NU = max(ctx.k(nu * fine, 18), o.min ?? 0); if (only !== 'out') { for (let i = 0; i <= NV; i++) rows.push([0, from + (1 - from) * (i / NV) ** dense]); if (neck) for (let i = 1; i <= 8; i++) rows.push([3, i / 8]) }
    if (!only) for (let i = 1; i < 5; i++) rows.push([1, i / 5]); if (only !== 'in') { if (neck) for (let i = 8; i >= 1; i--) rows.push([4, i / 8]); const NO = Math.max(6, Math.round(NV * 0.7)); for (let i = 0; i <= NO; i++) rows.push([2, 1 - (1 - from) * (i / NO) ** 1.15]) }
    const nk = neck && [[1, 0], ...neck], necked = (v, b) => { const f = v * (nk.length - 1), i = min(nk.length - 2, floor(f)), k = f - i, w = k * k * (3 - 2 * k), [r, y] = plain(1, b); return [r * mix(nk[i][0], nk[i + 1][0], w), y + mix(nk[i][1], nk[i + 1][1], k)] }, neckDir = (v, b) => { const A = necked(max(0, v - 0.04), b), B = necked(min(1, v + 0.04), b), l = hypot(B[0] - A[0], B[1] - A[1]) || 1; return [(B[0] - A[0]) / l, (B[1] - A[1]) / l] }
    const place = (j, b) => { const [k, q] = rows[j]; let r, y, d, w = 0
      if (k === 0) return point(q, b); if (k === 3) { [r, y] = necked(q, b) } else if (k === 2 || k === 4) { [r, y] = k === 2 ? plain(q, b) : necked(q, b); d = k === 2 ? side(q, b) : neckDir(q, b); w = T(k === 2 ? q : 1) + (bulge ? bulge(k === 2 ? q : 1 + q, b) : 0); r += d[1] * w; y = max(low, y - d[0] * w + (both && k === 2 ? point(q, b)[1] - y : 0)) } else { [r, y] = neck ? necked(1, b) : plain(1, b); d = neck ? neckDir(1, b) : side(1, b); const t = T(1) + (bulge ? bulge(neck ? 2 : 1, b) : 0), f = q * PI, e = (1 - cos(f)) / 2 * t, u = sin(f) * t * 0.55; const y1 = neck ? y : point(1, b)[1]; r += d[1] * e + d[0] * u; y = mix(y1, y, q) - d[0] * e + d[1] * u }
      return [cx + cos(b) * max(0, r), y, cz + sin(b) * max(0, r)] }
    if (part) m.at().bind(on.flex, on.phase).root(part, UP, true); else m.at().bind(on.flex, on.phase).root([cx, y0, cz], UP, false); m.held = true; m.flex(0)
    surface(m, NU, rows.length - 1, (u, v) => place(round(v * (rows.length - 1)), u * TAU), { loop: true, flip: true, glass, thin, paint: (u, v, p, n) => { const [k, q] = rows[round(v * (rows.length - 1))]; paint({ side: k === 0 || k === 3 ? 0 : k === 1 ? 1 : 2, q: k > 2 ? 1 + q : q, b: u * TAU, p, n, x: p[0] - cx, z: p[2] - cz }) } })
    m.held = false; m.at().flex(0).glow()
  }
  return body
}
/** A thick flat thing (stone, wood, ice): a top that is a height map, sides with a face, a flat underside. side(v, b): the radius down the side. */
export function slab({ at: [cx, cz] = [0, 0], R, out = () => 1, y = 0.02, thick = 0.02, top = null, side = () => 1, bevel = 0.004 }) {
  const h = (x, z, q, b) => y + (top ? top(x, z, q, b) : 0) - bevel * smooth(1 - bevel * 2.5 / R, 1, q), heightAt = (x, z) => { const u = x - cx, v = z - cz, b = atan2(v, u), q = hypot(u, v) / (R * out(b)); return q > 1 ? -Infinity : h(u, v, q, b) }
  let small = 9; for (let i = 0; i < 60; i++) small = min(small, R * out(i / 60 * TAU))
  return { at: [cx, cz], R, small, rim: y, top: y, floor: y, deep: 0, flat: small * 0.92, out, heightAt, point: (q, b) => { const r = R * out(b) * q; return [cx + cos(b) * r, h(cos(b) * r, sin(b) * r, q, b), cz + sin(b) * r] }, draw(ctx, m, paint, { nu = 90, nv = 20, ns = 8, glass = false, dense = 0.9 } = {}) {
    const fine = ctx.detail > 0.6 ? 1.5 : 1; nu *= fine; const NV = ctx.k(nv * fine, 6), NS = ctx.k(ns, 3), rows = [...Array.from({ length: NV + 1 }, (_, i) => [0, (i / NV) ** dense]), ...Array.from({ length: NS + 1 }, (_, i) => [1, i / NS]), [2, 0.9], [2, 0.5], [2, 0]]; m.at().bind(0, 0.3).root([cx, 0, cz], UP, false); m.held = true; m.flex(0)
    surface(m, ctx.k(nu, 16), rows.length - 1, (u, v) => { const [k, q] = rows[round(v * (rows.length - 1))], b = u * TAU, r = R * out(b); if (k === 0) { const x = cos(b) * r * q, z = sin(b) * r * q; return [cx + x, h(x, z, q, b), cz + z] } const s = k === 1 ? side(q, b) : side(1, b) * q, y1 = h(cos(b) * r, sin(b) * r, 1, b), yy = k === 1 ? mix(y1, y - thick, q) : y - thick; return [cx + cos(b) * r * s, yy, cz + sin(b) * r * s] }, { loop: true, flip: true, glass, paint: (u, v, p, n) => { const [k, q] = rows[round(v * (rows.length - 1))]; paint({ side: k, q, b: u * TAU, p, n, x: p[0] - cx, z: p[2] - cz }) } }); m.held = false; m.at().glow() } }
}
/** Several surfaces as one: the highest wins. */
export const over = list => (x, z) => { let y = -Infinity; for (const s of list) y = max(y, s.heightAt(x, z)); return y }
export const well = (s, id, kind = 'well', liquid = false) => ({ id, kind, at: [s.at[0], s.floor, s.at[1]], r: s.flat, depth: max(0, s.rim - s.floor), fill: liquid ? s.floor + (s.rim - s.floor) * 0.72 : null, heightAt: s.heightAt })
/** Plain facts of a vessel with one main surface. */
export const facts = (s, o = {}) => ({ R: s.flat, rim: s.rim, floor: s.floor, depth: max(0, s.rim - s.floor), fill: o.liquid ? s.floor + (s.rim - s.floor) * 0.72 : null, liquid: !!o.liquid, focus: [s.at[0] + s.flat * 0.16, s.at[1] - s.flat * 0.1], heightAt: s.heightAt, slots: [], ...o })

// ---- Skins
/** Light that belongs to a crack: 1 on the line, 0 off it. */
export const cracks = (x, y, z, k, w = 0.06) => smooth(w, 0, abs(fbm3(x * k, y * k, z * k, 3)))
/** The two nearest of a net of points on a disc: d to the nearest, e how near the edge between two is (0 on it), id. */
export function net(points) { return (x, z) => { let a = 9, b = 9, id = 0; for (let i = 0; i < points.length; i++) { const d = hypot(x - points[i][0], z - points[i][1]); if (d < a) { b = a; a = d; id = i } else if (d < b) b = d } return { d: a, e: b - a, id } } }
/** Wet mother of pearl: colour runs with the angle and the place. */
export const pearly = (ctx, k = 1) => { const { pal } = ctx, a = hue(pal.tip, 0.88, 0.7), c = [hue(pal.glow2, 0.8, 0.8), hue(pal.glow, 0.82, 0.8), hue(pal.disc, 0.78, 0.8)]; return (x, z, n, s = 0) => { const w = 1.5 * n3(x * 14 * k, s, z * 14 * k) + n[0] * 1.6 + n[2] * 1.1, f = ((w % 3) + 3) % 3, i = floor(f); return blend(a, blend(c[i], c[(i + 1) % 3], smooth(0.2, 0.8, f - i)), 0.55) } }
export const speck = (x, y, z, k, share = 0.3) => { const v = n3(x * k, y * k, z * k); return smooth(1 - share * 1.4, 1 - share * 1.1, v + 0.45) }
/** Small round feet. */
export const pegs = (ctx, m, n, r, y, w, ink, { lit = 0, turn = 0.4, out = 1.15, at: c = [0, 0] } = {}) => { for (let i = 0; i < n; i++) { const b = turn + i / n * TAU, p = add([c[0], 0, c[1]], at(b, r, y)), f = add([c[0], 0, c[1]], at(b, r * out, w * 0.35)); trunk(ctx, m, line([p, lerp(p, f, 0.5), f], 8), { r: t => w * mix(0.85, 1.05, t), sides: 10, depth: 0.1, h: (a, s) => 0.5 + 0.5 * sin(a * 3 + s * 200), ink, lit: () => lit, flex: () => 0 }) } }
/** A ring under a bowl. */
export const foot = (ctx, m, r, h, look, { at: c = [0, 0], flare = 1.12, wall = 0.18, nu = 60, out = () => 1 } = {}) => { const P = [[0.94, 1.15], [0.95, 0.8], [1, 0.35], [flare, 0.1], [flare, 0], [flare - wall, 0], [0.8, 0.5], [0.76, 1.1]]; m.at().bind(0, 0.3).root([c[0], 0, c[1]], UP, false); m.held = true; surface(m, ctx.k(nu, 16), P.length - 1, (u, v) => { const [k, y] = P[round(v * (P.length - 1))], b = u * TAU, q = r * k * out(b); return [c[0] + cos(b) * q, max(0.0004, y * h), c[1] + sin(b) * q] }, { loop: true, flip: true, paint: (u, v, p, n) => look({ side: 2, q: 0, b: u * TAU, p, n, x: p[0] - c[0], z: p[2] - c[1] }) }); m.held = false; m.at() }
/** A tendril: starts at p, goes along the points, its tip rolled in a spiral of `curl` turns. */
export function curl(pts, { turns = 1.2, size = 0.02, axis = null, n = 26 } = {}) { const L = line(pts, 16), e = norm(sub(L[16], L[15])), o = L[16], out = axis ? norm(cross(axis, e)) : norm(cross(cross(e, UP), e)), c = mad(o, out, size), T = Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, a = t * turns * TAU, r = size * (1 - 0.8 * t); return add(c, add(mul(out, -cos(a) * r), mul(e, sin(a) * r))) }); return [...L, ...T] }
export const bark = (ctx, k = 1.1) => shades(ctx.pal.stem, 0.17, 0.52, k)
/** A living arm: a tendril with suckers or leaflets of light underneath. */
export function arm(ctx, m, P, r, { tip = 0.25, ink, lit = 0.5, amount = 0.004, phase = 0, on = { flex: 0, phase: 0.3 }, buds = 0, bud = null } = {}) { const F = feeler(ctx, m, P, { r, tip, sides: 9, on, amount, phase, ink, lit: t => lit * smooth(0.55, 1, t) + lit * 0.5 * smooth(0.7, 1, sin(t * 40)), skin: [0.5, 0.75, 0.05] }); for (let i = 0; i < buds; i++) { const t = mix(0.35, 0.92, i / buds), f = F[round(t * (F.length - 1))], d = norm(add(mul(f.x, cos(i * 2.4)), mul(f.z, sin(i * 2.4)))); bead(ctx, m, mad(f.o, d, r * mix(1, tip, t) * 0.5), d, r * 0.42, { prof: 'ball', ink: () => bud ?? hue(ctx.pal.glow, 0.8), lit: 0.8, on }) } return F }
export const still = { flex: 0, phase: 0.3 }
export const COLORS = ctx => { const p = ctx.pal; return { bone: hue(p.tip, 0.88, 0.7), dark: hue(p.base, 0.2, 1.3), deep: hue(p.base, 0.32, 1.4), a: hue(p.disc, 0.52, 1.35), b: hue(p.stem, 0.46, 1.35), c: hue(p.top, 0.58, 1.3), rim: hue(p.rim, 0.82), g: hue(p.glow, 0.8), g2: hue(p.glow2, 0.8) } }
