// One leaf engine for every plant. A leaf is plain JSON made of layers that do not know about each other, so any mix is a sound leaf:
//   { outline, bend, margin, veins, form, thick, surface, colors, pattern, insets, effect, tip, compound, stalk, size }
//   leaf(ctx, mesh, frame, size, spec, options)   the same frame as kinLeaf: grows along +y, face towards +z, size its length in metres
// blade.js makes the blade, this file the stalk, leaflets on a common stalk, and all that sits on a leaf (beads, hairs, drops, thorns).
import { hex } from '../core/color.js'
import { add, clamp, cross, frame, mad, mix, norm, perp, rotate, smooth, TAU } from '../core/math.js'
import { blade, mix3, Print, scale3, SURFACES } from './blade.js'
import { OUTLINES } from './outline.js'

const { PI, sin, cos, abs, max, min, round, floor, hypot } = Math
const h1 = x => { const f = sin(x * 91.7 + 4.1) * 43758.5453; return f - floor(f) }
const NAMES = ['a', 'b', 'vein', 'edge', 'under', 'glow', 'young']
/** Linear colours from seven hex colours: blade, second colour, veins, margin, underside, light, young leaf. */
export const lookOf = colors => { const c = colors ?? ['#3f7a34', '#8fbf4e', '#c9dc9a', '#2c5a2a', '#7fa06a', '#c8ff9a', '#c9e07a'], o = {}; NAMES.forEach((n, i) => { o[n] = hex(c[i] ?? c[c.length - 1]) }); return o }
/** The same seven from a plant's own palette, so a borrowed leaf belongs to the plant that wears it. */
export const lookOfPlant = pal => { const a = pal.leafAt(0.28), b = pal.leafAt(0.78), lum = c => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, dark = lum(a) < lum(b); return { a, b: abs(lum(a) - lum(b)) < 0.05 ? mix3(b, dark ? [1, 1, 1] : [0, 0, 0], 0.35) : b, vein: mix3(pal.rim, a, 0.15), edge: pal.leafAt(0.95), under: mix3(a, pal.rim, 0.35), glow: pal.glow, young: mix3(pal.top, pal.rim, 0.5) } }

// ---- small solids
/** A turned body from o along y. profile: [[radius, height], ...]. */
function lathe(out, list, o, y, profile, sides, look) {
  const x = perp(norm(y)), Y = norm(y), z = cross(x, Y), n = profile.length, base = out.n
  for (let j = 0; j < n; j++) { const [r, h] = profile[j], a = profile[max(0, j - 1)], b = profile[min(n - 1, j + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = hypot(dr, dh) || 1, q = look(j / (n - 1)); for (let i = 0; i < sides; i++) { const t = i / sides * TAU, c = cos(t), s = sin(t), d = [x[0] * c + z[0] * s, x[1] * c + z[1] * s, x[2] * c + z[2] * s]; out.v([o[0] + d[0] * r + Y[0] * h, o[1] + d[1] * r + Y[1] * h, o[2] + d[2] * r + Y[2] * h], [d[0] * dh / l - Y[0] * dr / l, d[1] * dh / l - Y[1] * dr / l, d[2] * dh / l - Y[2] * dr / l], q.c, q.ao ?? 1, q.gc, q.g ?? 0, q.sk ?? [0.5, 0.6, 0], q.al ?? 1) } }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) { const a = base + j * sides + i, b = base + j * sides + (i + 1) % sides; if (profile[j][0] > 1e-9) out[list].push(a, a + sides, b); if (profile[j + 1][0] > 1e-9) out[list].push(b, a + sides, b + sides) }
}
/** A round stalk through points, radius(t). */
function cane(out, pts, radius, sides, look) {
  const n = pts.length; let x = null; const base = out.n
  for (let j = 0; j < n; j++) { const y = norm([0, 1, 2].map(k => pts[min(n - 1, j + 1)][k] - pts[max(0, j - 1)][k])); x = x ? norm(mad(x, y, -(x[0] * y[0] + x[1] * y[1] + x[2] * y[2]))) : perp(y); const z = cross(x, y), r = radius(j / (n - 1)), q = look(j / (n - 1)); for (let i = 0; i < sides; i++) { const t = i / sides * TAU, d = [0, 1, 2].map(k => x[k] * cos(t) + z[k] * sin(t)); out.v(mad(pts[j], d, r), d, q.c, q.ao ?? 1, q.gc, q.g ?? 0, q.sk, q.al) } }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < sides; i++) { const a = base + j * sides + i, b = base + j * sides + (i + 1) % sides; out.solid.push(a, a + sides, b, b, a + sides, b + sides) }
  const f0 = out.n, d0 = norm([0, 1, 2].map(k => pts[0][k] - pts[1][k])), q0 = look(0); out.v(mad(pts[0], d0, radius(0) * 0.5), d0, scale3(q0.c, 0.8), 0.8, q0.gc, 0, q0.sk, 0); for (let i = 0; i < sides; i++) out.solid.push(f0, base + i, base + (i + 1) % sides)
  const end = out.n, p = pts[n - 1], y = norm([0, 1, 2].map(k => p[k] - pts[n - 2][k])), q = look(1); out.v(mad(p, y, radius(1)), y, q.c, 1, q.gc, q.g ?? 0, q.sk, q.al); for (let i = 0; i < sides; i++) out.solid.push(f0 - sides + i, end, f0 - sides + (i + 1) % sides)
}
const hairline = (out, p, d, side, w, L, look, bow = 0) => { const s = [side[0] * w, side[1] * w, side[2] * w], m = mad(mad(p, d, L * 0.55), side, bow * L), t = mad(mad(p, d, L), side, bow * L * 2.4), n = norm(cross(side, d)), v = (q, k) => out.v(q, n, look.c, 1, look.gc, (look.g ?? 0) * k, look.sk ?? [0.7, 0.3, 0], look.al ?? 1), a = v(add(p, s), 0.2), b = v(mad(p, s, -1), 0.2), c = v(mad(m, s, 0.6), 0.6), e = v(mad(m, s, -0.6), 0.6), f = v(t, 1); out.thin.push(a, c, b, b, c, e, c, f, e) }

/** All that sits on a finished blade. */
function dress(out, B, spec, level, look, variant, dry) {
  const S = SURFACES[spec.surface] ?? SURFACES.matte, M = typeof spec.margin === 'string' ? { kind: spec.margin } : spec.margin ?? {}, fx = spec.effect ?? {}, sk = S.skin, few = level ? 0.45 : 1, sides = level ? 4 : 6, live = 1 - dry
  const evenly = (n, f) => { const R = B.rims, len = [0]; for (let i = 1; i < R.length; i++) len.push(len[i - 1] + hypot(R[i].p[0] - R[i - 1].p[0], R[i].p[1] - R[i - 1].p[1], R[i].p[2] - R[i - 1].p[2])); const L = len[len.length - 1]; let k = 0; for (let i = 0; i < n; i++) { const at = (i + 0.5) / n * L; while (k < R.length - 2 && len[k + 1] < at) k++; const u = clamp((at - len[k]) / (len[k + 1] - len[k] || 1)), a = R[k], b = R[k + 1], q = c => [0, 1, 2].map(j => mix(a[c][j], b[c][j], u)); if (min(a.l, b.l) > 0.012) f({ p: q('p'), n: norm(q('n')), d: norm(q('d')), y: mix(a.y, b.y, u) }, i) } }
  if (level < 2) {
    if (M.kind === 'bead') evenly(round((M.n ?? 12) * 2 * few), (e, i) => { const r = (M.depth ?? 0.03) * (0.5 + 0.25 * h1(i + variant)); lathe(out, 'solid', mad(e.p, e.d, -r * 0.3), e.d, [[0, 0], [r * 0.75, r * 0.35], [r, r], [r * 0.7, r * 1.7], [0, r * 2]], sides, t => ({ c: mix3(look.edge, look.glow, t * 0.6), gc: look.glow, g: live * (fx.edge ?? 0.35) * (0.4 + 0.6 * t), sk: [0.7, 0.9, 0.1], al: e.y })) })
    if (M.kind === 'fringe') evenly(round((M.n ?? 40) * 2 * few), (e, i) => hairline(out, mad(e.p, e.d, -0.006), norm(add(e.d, [0, 0, (h1(i * 3.1) - 0.5) * 0.7])), norm(cross(e.n, e.d)), 0.0035, (M.depth ?? 0.08) * (0.55 + 0.7 * h1(i * 1.7 + variant)), { c: look.edge, gc: look.glow, g: live * (fx.edge ?? 0), sk, al: e.y }, (h1(i * 5.3) - 0.5) * 0.35))
    if (S.hairs && !dry) { evenly(round(70 * few), (e, i) => hairline(out, e.p, norm(add(e.d, scale3(e.n, (h1(i) - 0.5) * 0.9))), norm(cross(e.n, e.d)), 0.0018, S.hair * (0.5 + 0.8 * h1(i * 2.3)), { c: mix3(look.under, [1, 1, 1], 0.45), sk: [0.9, 0.1, 0.1], al: e.y })); if (S.hair > 0.03 && !level) B.faces.forEach((f, i) => { if (h1(i * 7.7) < min(1, 240 / B.faces.length)) hairline(out, f.p, norm(add(f.n, [h1(i) - 0.5, h1(i + 9) * 0.7, 0])), norm(cross(f.n, [0.3, 1, 0.1])), 0.0016, S.hair * (0.4 + 0.6 * h1(i * 1.9)), { c: mix3(look.a, [1, 1, 1], 0.55), sk: [0.9, 0.1, 0.1], al: f.o.y }) }) }
    if (S.thorns) for (const f of [...B.ribs.filter((_, i) => i % (level ? 4 : 2) === 1), ...B.faces.filter(f => f.o.vein > 0.5 && f.o.t > 0.3 && f.o.t < 0.8 && h1(f.o.s * 77 + f.o.t * 9) < (level ? 0.12 : 0.3))]) { const L = 0.05 * (0.6 + 0.6 * h1(f.o.s * 31)), r = L * 0.16; lathe(out, 'solid', mad(f.p, f.n, -r * 0.4), norm(add(f.n, [0, 0.25, 0])), [[r, 0], [r * 0.45, L * 0.45], [0, L]], level ? 3 : 5, t => ({ c: mix3(look.vein, look.edge, t), gc: look.glow, g: t * (fx.edge ?? 0) * live, sk: [0.3, 0.7, 0], al: f.o.y })) }
    if (S.dew && !dry && !level) { let n = 0; B.faces.forEach((f, i) => { if (n < 9 && f.o.t < 0.9 && h1(i * 3.3 + variant) < 0.04) { n++; const r = 0.007 + 0.012 * h1(i); lathe(out, 'glass', mad(f.p, f.n, -r * 0.15), f.n, [[r * 0.9, 0], [r, r * 0.35], [r * 0.72, r * 0.85], [0, r * 1.1]], 7, () => ({ c: [0.9, 0.97, 1], sk: [0.95, 1, 0], al: f.o.y })) } }) }
    if (S.frost && !dry) evenly(round(26 * few), (e, i) => { const L = 0.02 + 0.045 * h1(i * 1.3 + variant), r = L * 0.24; lathe(out, 'solid', mad(e.p, e.d, -L * 0.2), norm(add(e.d, scale3(e.n, (h1(i * 4.4) - 0.3) * 0.8))), [[r * 0.8, 0], [r, L * 0.65], [0, L]], level ? 3 : 4, t => ({ c: mix3(look.edge, [1, 1, 1], 0.5 * t), gc: look.glow, g: (fx.edge ?? 0.2) * t, sk: [0.85, 1, 0.5], al: e.y })) })
    if (S.scales && !level) B.faces.forEach((f, i) => { if (f.o.t > 0.12 && f.o.t < 0.88 && f.o.q > 0.1 && f.o.q < 0.9) { const w = 0.017 * (0.8 + 0.5 * h1(i)), up = norm(add([0, 1, 0], scale3(f.n, -f.n[1]))), sd = norm(cross(f.n, up)), c = mix3(look.a, look.b, h1(i * 2.1) * 0.8), p = (a, b, z) => out.v(mad(mad(mad(f.p, sd, a * w), up, b * w), f.n, z * w), norm(add(f.n, scale3(up, -0.35))), c, 0.9, null, 0, sk, f.o.y), q = [p(0, -1.3, 0.55), p(0.8, -0.3, 0.4), p(0.7, 0.9, 0.05), p(-0.7, 0.9, 0.05), p(-0.8, -0.3, 0.4)]; out.thin.push(q[0], q[1], q[4], q[1], q[2], q[4], q[2], q[3], q[4]) } })
    if (fx.drops && !dry) { const at = B.rims.filter(r => r.mark), use = at.length > 1 ? at : B.rims.filter((r, i) => r.vein && i % 2 === 0); for (const e of use.slice(0, 40)) { const r = 0.016 * fx.drops, d = norm(add(e.d, [0, -0.2, 0.15])); lathe(out, 'solid', mad(e.p, d, -r * 0.4), d, [[r * 0.25, 0], [r * 0.4, r * 0.8], [r * 0.95, r * 1.9], [r, r * 2.6], [r * 0.65, r * 3.35], [0, r * 3.65]], level ? 5 : 8, t => ({ c: mix3(look.edge, look.glow, smooth(0.2, 0.7, t)), gc: look.glow, g: live * 0.75 * smooth(0.25, 0.9, t), sk: [0.9, 1, 0.15], al: e.y })) } }
  }
  if (spec.tip && level < 2) { // what the tip runs out into
    const T = typeof spec.tip === 'string' ? { kind: spec.tip } : spec.tip, L = T.length ?? 0.3, e = B.rims.filter(r => r.mark).sort((a, b) => b.y - a.y)[0] ?? B.rims[floor(B.rims.length / 2)], d = e.d, n = level ? 7 : 16, pts = [], up = e.n
    if (T.kind === 'lamp') { const r = L * 0.22; cane(out, [mad(e.p, d, -0.02), mad(mad(e.p, d, L * 0.3), up, -L * 0.03), mad(mad(e.p, d, L * 0.62), up, -L * 0.12)], () => 0.006, level ? 4 : 6, () => ({ c: look.edge, sk, al: 1 })); lathe(out, 'solid', mad(mad(e.p, d, L * 0.6), up, -L * 0.12), norm(add(d, scale3(up, -0.5))), [[r * 0.3, 0], [r * 0.9, r * 0.6], [r, r * 1.3], [r * 0.6, r * 2], [0, r * 2.3]], level ? 6 : 10, t => ({ c: mix3(look.edge, look.glow, 0.3 + 0.6 * t), gc: look.glow, g: live * (0.5 + 0.5 * t), sk: [0.95, 0.9, 0], al: 1 })) }
    else { const turns = T.kind === 'awn' ? 0 : T.turns ?? 1.6; let p = mad(e.p, d, -0.015), dir = d; for (let i = 0; i <= n; i++) { pts.push(p); dir = turns ? rotate(dir, norm(cross(d, up)), turns * TAU / n * (0.35 + 1.3 * i / n)) : dir; p = mad(mad(p, dir, L / n * (turns ? 1.25 - 0.8 * i / n : 1)), cross(d, up), turns ? 0.004 : 0) } cane(out, pts, t => 0.009 * (1 - 0.75 * t), level ? 4 : 6, t => ({ c: mix3(look.a, look.edge, t), gc: look.glow, g: live * (fx.edge ?? 0) * t, sk, al: 1 })) }
  }
  if (level === 0) B.lines.forEach((main, k) => { // the ribs are real, round ribs under the blade, one body with the stalk
    const R = 0.0105 * (spec.veins?.rib ?? 1) * (k ? 0.6 : 1); if (main.length > 3) cane(out, main.map((r, i) => mad(r.p, r.n, -R * 0.75 * (1 - i / main.length))), t => R * (1 - 0.8 * t), k ? 5 : 6, t => ({ c: mix3(look.vein, look.under, 0.35), gc: look.glow, g: live * (fx.veins ?? 0) * 0.5, sk, al: t }))
  })
}

const cache = new Map(), keys = new WeakMap()
const keyOf = spec => { let k = keys.get(spec); if (!k) keys.set(spec, k = JSON.stringify(spec)); return k }
const lookKey = l => NAMES.map(n => l[n].map(x => round(x * 255)).join()).join()
/** One dressed blade without its stalk. */
function single(spec, level, variant, look, state) {
  const B = blade(spec, level, variant, look, state); dress(B, B, spec, level, look, variant, state.dry ?? 0); return B
}
const ORIGIN = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }

/** How leaflets sit on a common stalk: fn(n, options) -> [{ v along the stalk, side -1..1, turn from straight on, tilt, roll, size, lift }] */
export const COMPOUNDS = {
  pairs: (n, o) => { const r = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const v = (i + 0.4) / n; r.push({ v: 0.16 + 0.8 * v, turn: s * mix(1.25, 0.75, v), size: (o.leaf ?? 0.4) * (0.55 + 0.75 * sin(PI * (0.2 + v * 0.62))) }) } if (o.end !== false) r.push({ v: 1, turn: 0, size: (o.leaf ?? 0.4) * 1.05 }); return r },
  ladder: (n, o) => { const r = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const v = i / (n - 1); r.push({ v: 0.08 + 0.9 * v, turn: s * 1.42, size: (o.leaf ?? 0.17) * sin(PI * (0.12 + v * 0.76)) ** 0.6 }) } return r },
  zigzag: (n, o) => Array.from({ length: n }, (_, i) => ({ v: 0.12 + 0.86 * i / (n - 1), turn: (i & 1 ? 1 : -1) * mix(1.15, 0.5, i / n), size: (o.leaf ?? 0.36) * mix(1, 0.7, i / n) })),
  palm: (n, o) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * (o.spread ?? 3.6); return { v: 1, turn: a, size: (o.leaf ?? 0.62) * (1 - 0.3 * (abs(a) / PI) ** 1.4) } }),
  trefoil: (n, o) => [0, 1, 2].map(i => ({ v: 1, turn: (i - 1) * 1.75, size: o.leaf ?? 0.55 })),
  whorl: (n, o) => Array.from({ length: n }, (_, i) => ({ v: 1, turn: 0, round: i / n * TAU, tilt: o.tilt ?? 1.15, size: o.leaf ?? 0.6 })), whorls: (n, o) => { const r = [], k = o.rings ?? 3; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) r.push({ v: 0.25 + 0.72 * j / (k - 1 || 1), turn: 0, round: (i + j * 0.5) / n * TAU, tilt: 1.2 - 0.2 * j, size: (o.leaf ?? 0.45) * (1 - 0.24 * j) }); return r },
  spiral: (n, o) => Array.from({ length: n }, (_, i) => ({ v: 0.1 + 0.88 * i / (n - 1), turn: 0, round: i * (o.angle ?? 0.9), tilt: 1.25 - 0.4 * i / n, size: (o.leaf ?? 0.42) * (1 - 0.45 * i / n) })),
  tiled: (n, o) => { const r = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) r.push({ v: (i + (s > 0 ? 0.5 : 0)) / n * 0.93, turn: s * 0.62, size: (o.leaf ?? 0.22) * (1 - 0.35 * i / n), lift: 0.35, roll: s * 0.35 }); r.push({ v: 0.95, turn: 0, size: (o.leaf ?? 0.22) * 0.8 }); return r },
  chain: (n, o) => { const r = []; let v = 0; for (let i = 0; i < n; i++) { const s = 1 / n * (1.25 - 0.5 * i / (n - 1 || 1)); r.push({ v: min(0.98, v), turn: 0, size: s * 1.02, roll: i * (o.turn ?? 0) }); v += s * 0.95 } return r },
  twice: (n, o) => { const r = []; for (const b of COMPOUNDS.pairs(o.arms ?? 4, { leaf: 0.55, end: true })) r.push({ ...b, arm: true, n }); return r },
  decks: (n, o) => Array.from({ length: n }, (_, i) => ({ v: 0.12 + 0.3 * i / (n - 1 || 1), turn: 0, size: (o.leaf ?? 0.8) * (1 - 0.2 * i), lift: 0.12 + 0.34 * i })),
  fan: (n, o) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * (o.spread ?? 2.2); return { v: 0.3, turn: a, size: 0.74 * (1 - 0.12 * abs(a)), lift: i & 1 ? 0.05 : 0 } }),
}

const keepPrint = (key, out) => { if (cache.size > 900) cache.clear(); cache.set(key, out); return out }
/** A whole leaf as a print: stalk, blade or leaflets, trimmings. Leaf space: the stalk leaves [0, 0, 0] along +y, the leaf is 1 long. */
export function leafPrint(spec, { level = 0, variant = 0, look = lookOf(spec.colors), age = 0, dry = 0, face = 0 } = {}) {
  const key = `${level}|${variant}|${age}|${dry}|${face}|${lookKey(look)}|${keyOf(spec)}`; let out = cache.get(key); if (out) return out
  out = new Print(); const S = SURFACES[spec.surface] ?? SURFACES.matte, C = spec.compound, stalk = clamp(spec.stalk ?? 0.16, 0, 0.8), state = { age, dry }, sk = [S.skin[0] * 0.6, S.skin[1], S.skin[2]], R = (spec.stalkWidth ?? 1) * (0.012 + 0.03 * (spec.thick ?? 0.05)), stem = dry ? mix3(look.vein, [0.2, 0.1, 0.04], dry * 0.8) : mix3(look.vein, look.a, 0.45)
  const wood = al => t => ({ c: scale3(stem, 0.72 + 0.3 * t), gc: look.glow, g: (spec.effect?.veins ?? 0) * 0.4 * (1 - dry), sk, al: al * t }), sides = level === 0 ? 8 : level === 1 ? 5 : 3
  if (!C) {
    const B = single(spec, level, variant, look, state), k = 1 - stalk
    if (B.P.centre && !face) { // a shield hangs from its middle: the stalk comes up from behind and the blade looks along it
      const c = B.bend(B.P.centre[0], B.P.centre[1], 0, 0, 1, B.P.centre[0]), T = 0.75, y = [0, cos(PI / 2 - T) * -1 + 0, sin(PI / 2 - T) + 0], z = norm([0, sin(T) + 0.15, cos(T)]), Y = norm(mad([0, 1, 0], z, -z[1])), X = cross(Y, z), size = min(k * 1.25, 1), top = [0, max(stalk, 0.32), 0.06], o = [0, 1, 2].map(i => top[i] - (X[i] * c[0] + Y[i] * c[1] + z[i] * c[2]) * size)
      out.add(B, { o, x: X, y: Y, z }, size, 0.5, 1); if (level > 2) return keepPrint(key, out); if (!B.P.hole) cane(out, [[0, 0, 0], [0, top[1] * 0.5, -0.02], [0, top[1] * 0.85, 0.02], mad(top, z, 0.004)], t => R * (1.5 - 0.6 * t), sides, wood(0.5)); else cane(out, Array.from({ length: 7 }, (_, i) => { const t = i / 6, u = 1 - t, e = mad(o, Y, B.P.low * size + 0.02 * size); return [0, 1, 2].map(k => 2 * u * t * [0, e[1] * 1.05, e[2] * 0.1][k] + t * t * e[k]) }), t => R * (1.4 - 0.5 * t), sides, wood(0.5))
    } else {
      out.add(B, { ...ORIGIN, o: [0, stalk, 0] }, k, stalk * 0.6, 1)
      const p0 = B.P.centre ? mad([0, stalk, 0], [0, 1, 0], B.P.low * k + 0.01) : [0, stalk + 0.03 * k, -0.006]
      if (stalk > 0.01 && level < 3) cane(out, B.P.centre ? [[0, 0, 0], [0, p0[1] * 0.6, 0], p0] : [[0, 0, -0.004], [0, stalk * 0.35, -0.012], [0, stalk * 0.75, -0.012], p0], t => R * (1.45 - 0.5 * smooth(0, 0.35, t) - 0.25 * t), sides, wood(stalk * 0.6 + 0.02))
    }
  } else {
    const arch = C.arch ?? 0.5, n0 = C.n ?? 4, n = level > 1 ? max(2, round(n0 * 0.6)) : n0, list = (COMPOUNDS[C.kind] ?? COMPOUNDS.pairs)(n, C), one = { ...spec, compound: undefined, stalk: C.stem ?? 0.04, effect: spec.effect, small: list.length > 5 || undefined }, lev = level === 0 && list.length > (C.kind === 'twice' ? 0 : 26) ? 1 : level === 1 && list.length > 11 ? 2 : level
    const at = v => { const y = mix(stalk, 1, v), a = arch * y; return { p: arch ? [0, sin(a) / arch, (1 - cos(a)) / arch * -0.6 * (C.nod ?? 1)] : [0, y, 0], t: norm([0, cos(a), -sin(a) * 0.6 * (C.nod ?? 1)]) } }, armed = list.some(e => e.arm)
    const fit = C.kind === 'palm' || C.kind === 'trefoil' || C.kind === 'whorl' ? 1 : C.kind === 'fan' || C.kind === 'decks' ? 1 : 0.72, reach = list.some(e => e.v >= 1) ? 1 - (fit === 1 ? (C.leaf ?? 0.6) * 0.9 : (C.leaf ?? 0.4) * 0.75) : 0.92, prints = [0, 1].map(i => armed ? leafPrint({ ...spec, stalk: 0.08, compound: { kind: 'ladder', n: C.leaves ?? 7, leaf: C.leaf ?? 0.24, arch: 0.3 } }, { level: level ? min(level + 1, 3) : 1, variant: variant * 2 + i, look, age, dry }) : leafPrint(one, { level: lev, variant: variant * 2 + i, look, age, dry, face: 1 }))
    list.forEach((e, i) => {
      const q = at(e.v * reach), y0 = q.t, z0 = norm(cross([1, 0, 0], y0)), y1 = e.round !== undefined ? norm(add(scale3(y0, cos(e.tilt)), scale3(add(scale3([1, 0, 0], cos(e.round)), scale3(z0, sin(e.round))), sin(e.tilt)))) : norm(add(scale3(y0, cos(e.turn)), scale3([1, 0, 0], sin(e.turn)))), up = e.round !== undefined ? norm(mad(y0, y1, -(y0[0] * y1[0] + y0[1] * y1[1] + y0[2] * y1[2]))) : norm(add(z0, scale3([sin(e.turn), 0, 0], -(e.roll ?? 0) * 0.6))), z = norm(mad(up, y1, -(up[0] * y1[0] + up[1] * y1[1] + up[2] * y1[2]))), jig = (h1(i * 3.7 + variant) - 0.5) * 0.12, y2 = norm(add(y1, scale3(z, (e.lift ?? 0) + jig))), z2 = norm(mad(z, y2, -(z[0] * y2[0] + z[1] * y2[1] + z[2] * y2[2])))
      out.add(prints[i % 2], { o: mad(q.p, z2, 0.002), x: cross(y2, z2), y: y2, z: z2 }, e.size * (C.scale ?? 1), 0.1 + 0.6 * e.v, min(1, 0.35 + 0.65 * e.v), 0.93 + 0.14 * h1(i * 1.3 + variant))
    })
    if (level < 3) { const k = level ? 5 : 12; cane(out, Array.from({ length: k }, (_, i) => { const v = i / (k - 1), y = mix(-stalk / (1 - stalk || 1), reach * max(...list.map(e => e.v)), v); return at(y).p }), t => R * (1.6 - 1.15 * t) * 0.8, sides, wood(0.8)) }
  }
  return keepPrint(key, out)
}

/** The level a leaf needs at a plant's detail. */
export const levelOf = detail => detail >= 0.45 ? 1 : detail >= 0.12 ? 2 : 3
/**
 * One leaf on a plant. o: { level, variant 0.., colours 'plant' (default) or 'own', sway metres the tip may drift, phase, along0/along1 where it
 * sits on a longer swinging part, pivot/axis to share a pivot with what it hangs from, glow, age -1..2 (below 0 young, above 0 dying) }.
 */
export function leaf(ctx, m, f, size, spec, o = {}) {
  const look = o.look ?? (o.colours === 'own' || !ctx?.pal ? lookOf(spec.colors) : ctx.once ? ctx.once('leafLook', () => lookOfPlant(ctx.pal)) : lookOfPlant(ctx.pal)), age = o.age ?? 0
  const print = leafPrint(spec, { level: o.level ?? levelOf(ctx?.detail ?? 1), variant: o.variant ?? 0, look, age, dry: o.dry ?? clamp(age) , face: o.face ?? 0 })
  return stamp(m, f, size, print, { lit: (ctx?.lit ?? 1) * (o.glow ?? 1), ...o })
}
/** Write a print into a plant's mesh: every vertex swings and rides as one part hung from the frame's origin. */
export function stamp(m, f, size, q, { lit = 1, sway, phase = 0, along0 = 0, along1 = 1, pivot, axis, tint = 1 } = {}) {
  const from = m.n, k = sway === undefined ? 0.12 : sway / size, P = q.pos, N = q.nor, I = q.ink, G = q.glow, S = q.skin, c = [0, 0, 0], g = [0, 0, 0]
  m.at(f, size); if (pivot) m.anchor(pivot, axis ?? f.y)
  for (let i = 0; i < q.n; i++) { const a = i * 3, b = i * 4; c[0] = I[b] * tint; c[1] = I[b + 1] * tint; c[2] = I[b + 2] * tint; g[0] = G[b]; g[1] = G[b + 1]; g[2] = G[b + 2]; m.flex(k, along0 + (along1 - along0) * q.along[i], phase).skin(S[a], S[a + 1], S[a + 2]).ink(c, I[b + 3]).glow(g, min(1, G[b + 3] * lit)); m.v(P[a], P[a + 1], P[a + 2], N[a], N[a + 1], N[a + 2]) }
  for (let i = 0; i < q.solid.length; i++) m.solid.push(q.solid[i] + from); for (let i = 0; i < q.thin.length; i++) m.veil.push(q.thin[i] + from); for (let i = 0; i < q.glass.length; i++) m.clear.push(q.glass[i] + from)
  m.at(); return from
}
