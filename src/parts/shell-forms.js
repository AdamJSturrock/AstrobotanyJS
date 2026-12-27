// The shells that are not a snail and not a clam: chambers sawn open, sutures like ferns, cowries, tusks, braids and knots, glass boats, tests of urchins, sea pennies, a stack of limpets.
import { frames } from '../core/shapes.js'
import { curve, frame } from '../core/math.js'
import { add, blend, clamp, cross, dot, fbm, grid, len, mad, merge, mix, MOUTHS, mul, nacreOf, noise, norm, pearl, rotate, Shell, smooth, spine, sub, TAU, tune, whorls } from './shell-core.js'
import { band, coat, dyes } from './shell-coat.js'
import { cords, drops, flames, fronts, lace, script, tents, zigzag } from './shell-pigment.js'
import { out, spines } from './shell-spiral.js'

const K = (ctx, n) => ctx.k(n, 8)
const lamp = (ctx, k = 0.55, c = null, sat = 0.35) => q => { const f = 0.5 + 0.5 * q.n[1], p = c ?? blend(ctx.pal.tip, ctx.pal.glow2, 0.22); ctx.mesh.flex(0, 0.2, 0); ctx.mesh.ink(blend(tune(p, -0.12, 1.2), p, f), Math.max(0.6, q.ao)).skin(0.55, 1, 0.55).glow(blend(ctx.pal.glow, [1, 1, 1], sat), k * ctx.lit * ctx.g.glow) }

/** Lantern nautilus: sawn down the middle. Every chamber it has left behind is a lit room, and one thread runs through them all. */
export function nautilus(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, G = 3.05, wall = 0.075, per = Math.round(mix(13, 20, g.ribs)), body = 0.36, nac = nacreOf(ctx), F = flames(ctx.fork('dye').rng, { long: turns * 2.2, n: 3.4, width: 0.42, wave: 0.5, tail: 1.1 })
  // The spiral lies in the plane of the cut: x, y in it, z away from the eye. Distance of the outer wall from the middle:
  const R = th => G ** (th / TAU), end = turns * TAU, first = 0.35 * TAU, at = (th, k) => { const o = R(th), i = R(th - TAU) * 0.985; return mix(i, o, k) }, P = (th, r, z) => [Math.cos(th) * r, Math.sin(th) * r, -z], deep = (th, k) => { const o = R(th), i = R(th - TAU), h = (o - i) / 2, x = k * 2 - 1; return Math.sqrt(Math.max(0, 1 - x * x)) * h * 1.06 }
  const nt = K(ctx, 300), T = Array.from({ length: nt + 1 }, (_, j) => mix(first, end, (j / nt) ** 0.62)), nv = K(ctx, 46), nose = (th, k) => 0.24 * smooth(end - 0.9, end, th) * Math.sin(k * Math.PI)
  const skin = grid(T, nv, (th, v) => { const k = v, w = th + nose(th, k); return P(w, at(th, k), deep(th, k)) }, { q: (th, v) => [(th - first) / (end - first), v, 0] })
  S.add(skin, coat(ctx, { ground: q => blend(D.bone, D.skin, 0.15), marks: [[1, tune(D.warm, -0.02, 1.2)]], lines: 0.3, gloss: 0.9 }), { fields: [(t, v) => t > 0.97 ? -1 : F(t, 0.15 + v * 0.8)] })
  // Inside of the wall, and the cut edge of the wall itself.
  const inn = (th, k) => mix(wall * 0.55, 1 - wall, k), li = ctx.g.glow * ctx.lit, room = q => { const th = mix(first, end, q.u), c = (end - body * TAU - th) / TAU * per, f = c - Math.floor(c); return { c: Math.floor(c), f, open: c < 0, hue: 0.5 + 0.5 * Math.sin(Math.floor(c) * 0.55) } }
  const warm = ctx.pal.glow, cool = ctx.pal.glow2
  S.add(grid(T, nv, (th, v) => { const k = inn(th, v), w = th + nose(th, k); return P(w, at(th, k), deep(th, v) * (1 - wall * 1.6)) }, { flip: true, q: (th, v) => [(th - first) / (end - first), v, 1] }), q => { const r = room(q), c = nac(q.p, ctx.height * 0.7, r.c * 0.21), d = blend(c, blend(warm, cool, r.hue), r.open ? 0.08 : 0.3); m.flex(0, q.u, 0).ink(d, clamp(q.ao + 0.1)).skin(0.4, 0.92, 0.72 * g.nacre).glow(blend(warm, cool, r.hue), clamp((r.open ? 0.12 * smooth(-3, 0, r.c + r.f) : 0.42 + 0.5 * Math.sin(r.f * Math.PI)) * li * (0.4 + 0.6 * Math.sin(q.v * Math.PI)))) })
  const rim = (k0, k1, z0, z1) => grid(T, 3, (th, v) => { const x = v, k = mix(k0(th), k1(th), x), w = th + nose(th, k); return P(w, at(th, k), -0.02 * R(th) * wall * 4 * Math.sin(x * Math.PI)) }, { flip: true, q: (th, v) => [(th - first) / (end - first), v, 0] })
  const edge = q => { const x = Math.abs(q.v * 2 - 1); m.flex(0, q.u, 0).ink(blend(blend(D.bone, [1, 1, 0.98], 0.6), D.warm, smooth(0.8, 1, q.v) * 0.7), 1).skin(0.35, 0.85, 0.35).glow(warm, 0.1 * li) }
  S.add(rim(() => 1 - wall, () => 1), edge); S.add(rim(() => 0, () => wall * 0.55), edge)
  // Walls between the rooms: bowls that face the mouth, each pierced by the thread.
  const W = [], N = Math.floor((end - body * TAU - first) / TAU * per); const tube = []
  for (let c = 0; c <= N; c++) {
    const th = end - body * TAU - c / per * TAU, dip = 0.34, o = (k, z) => th - dip * TAU / per * 1.5 * (Math.sin(k * Math.PI) ** 0.8) * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - z * z))); W.push(grid(K(ctx, 16), K(ctx, 9), (u, v) => { const k = inn(th, u), z = v; return P(o(u, z * 0.8), at(th, k), deep(th, u) * z * (1 - wall * 1.6)) }, { q: (u, v) => [1 - (c + 0.5) / N, u, v] }))
    // The cut edge of the bowl: a bright line as thick as it was built.
    W.push(grid(K(ctx, 16), 2, (u, v) => { const k = inn(th, u), a = o(u, 0) + (v - 0.5) * 0.03 * Math.min(1.6, TAU / per); return P(a, at(th, k), -0.006 * R(th)) }, { q: (u) => [1 - (c + 0.5) / N, u, -1] }))
  }
  S.add(merge(W), q => { const cut = q.w < 0, f = Math.sin(q.v * Math.PI); m.flex(0, q.u, 0).ink(cut ? blend(D.bone, [1, 1, 1], 0.6) : blend(nac(q.p, ctx.height * 0.4, q.u * 7), warm, 0.18), cut ? 1 : clamp(q.ao + 0.15)).skin(0.6, 0.92, cut ? 0.2 : 0.6).glow(blend(warm, cool, 0.5 + 0.5 * Math.sin(q.u * N * 0.55)), (cut ? 0.12 : 0.4 * f) * li) }, { thin: true })
  const siph = grid(T.filter(t => t < end - body * TAU + 0.1), 8, (th, v) => { const a = v * TAU, r = R(th) * 0.017 * (1 + 0.35 * Math.sin((end - body * TAU - th) / TAU * per * TAU)), c = at(th, 0.5); return P(th, c + Math.cos(a) * r, Math.sin(a) * r + R(th) * 0.03) }, { loop: true, flip: true, q: (th, v) => [(th - first) / (end - first), v, 0] })
  S.add(siph, q => m.flex(0, q.u, 0).ink(blend(cool, [1, 1, 1], 0.3), 1).skin(0.5, 0.6, 0).glow(blend(cool, [1, 1, 1], 0.35), 1 * li)); S.add(pearl([0, 0, 0.0], R(first) * 0.62, { n: K(ctx, 16) }), lamp(ctx, 0.9))
  S.stand({ yaw: 0.12, tilt: -0.06, roll: rng.range(-0.75, -0.4), sunk: 0.02 }).write()
}

/** Fernseams: a coiled ram's horn worn down to its seams, which fold like fern leaves, each room a different opal. */
export function fernseam(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = rng.int(9, 11), z = rng.range(0, 99), nac = nacreOf(ctx, 1), body = 0.3, ribs = Math.round(mix(22, 40, g.ribs))
  // A suture: lobes on lobes on lobes. Bending the ground it is drawn on as well as the line makes the lobes neck in, as leaves do.
  const seam = (t, v) => { const T = t * turns * n, w = Math.abs(v - 0.5) * 2; let y = T, x = w * 3.1; for (const [a, f] of [[0.5, 1], [0.26, 2.7]]) { const k = Math.sin(x * f * TAU + z); x += a * 0.3 / f * Math.sin(y * TAU * 1.0 * f + z); y += a * (Math.abs(k) ** 0.85 * Math.sign(k)) * 0.75 } return y + 0.05 * noise(T * 2, v * 12, z) }
  const line = (t, v, w) => { if (w > 0.001 || t > 1 - body / turns) return -1; const y = seam(t, v), e = 0.002, dv = (seam(t, v + e) - seam(t, v - e)) / (2 * e), dt = (seam(t + e / turns, v) - seam(t - e / turns, v)) / (2 * e) / 1.5; return 0.0088 - Math.abs(y - Math.round(y)) / Math.hypot(dv, dt) }
  const sh = whorls({ turns, grow: 2.05, drop: 0, off: 0.98, slide: () => 0, mouth: v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a); return [c * 0.98 + 0.02, s * 0.74 * (1 - 0.12 * c)] }, wall: 0.09, inner: 0.45, nt: K(ctx, 430), nv: K(ctx, 164), even: 0.8, innerRows: 0.06, bead: 0.5,
    swell: (t, v, th) => (0.045 * Math.cos(th * ribs + 3 * Math.cos((v - 0.5) * TAU)) * smooth(0.02, 0.14, v) * smooth(0.98, 0.86, v)) * (0.35 + g.ribs) * (0.12 + 0.88 * smooth(1 - (body + 0.12) / turns, 1 - body / turns, t)) + 0.07 * g.spines * band(v, 0.5, 0.03) * (0.6 + 0.4 * Math.cos(th * ribs)) })
  const ro = q => Math.round(seam(q.u, q.v) - 0.5), pal = ctx.pal, opal = [0, 62, -48, 118, 24, -92].map((h, i) => tune(pal.glow, i % 2 ? -0.16 : -0.05, 1, h))
  S.add(sh, coat(ctx, { ground: q => { if (q.u > 1 - body / turns) return blend(D.skin, D.dye, 0.25); const r = seam(q.u, q.v), i = Math.floor(r), a = opal[(i * 5 % 6 + 6) % 6], b = opal[((i * 5 + 1) % 6 + 6) % 6]; return blend(blend(a, b, 0.35 + 0.5 * noise(q.p[0] * 7 / ctx.height, q.p[1] * 7 / ctx.height, q.p[2] * 7 / ctx.height + i)), nac(q.p, ctx.height * 0.5, i * 0.2), 0.35) }, marks: [[1, blend(D.dye, [0.01, 0.01, 0.015], 0.4)]], pearlOut: 0.62 * g.nacre, gloss: 0.92, wear: 0.12, lines: 0.12, throat: 1.2, hum: q => q.tone & 1 ? 0 : q.u < 1 - body / turns ? 0.12 : 0 }), { fields: [line] })
  S.stand({ yaw: 0.35, tilt: Math.PI / 2 - 0.1, roll: 0, sunk: 0.03 }).write()
}

/** Night eggs: a pair of cowries, one shut on the sand with its coat of lace, one rolled over with the light showing between its teeth. */
export function cowrie(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), dye = ctx.fork('dye').rng, gap = mix(0.06, 0.2, g.openness), teeth = Math.round(mix(17, 27, g.ribs))
  const egg = (big, o, turnBy, seed) => {
    const r = ctx.fork('egg' + seed).rng, L = lace(r, { scale: 4.4, net: 0.13, uneven: 0.8 }), Q = drops(r, { scale: 8, size: 0.34 }), nu = K(ctx, 150), nv = K(ctx, 190)
    // Along x, slot underneath. Round it from one lip to the other, and both lips roll in.
    const point = (u, v) => {
      const e = u * 2 - 1, w = Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 2.35)), wide = 0.66 * w * (1 + 0.1 * e), high = 0.62 * w * (1 + 0.14 * e), s = v * 2 - 1, k = 0.72, a = clamp(Math.abs(s) / k), sg = Math.sign(s) || 1
      const g0 = gap * w * (0.7 + 0.5 * e * e) + 0.012, bend = 0.09 * Math.sin((e + 1) * 1.7)
      if (Math.abs(s) <= k) { const th = a * Math.PI * 0.5, x = Math.sin(th), y = Math.cos(th); return [e, high * y ** 0.92 * (Math.abs(s) < 1e-6 ? 1 : 1), sg * wide * x ** 0.94] }
      const f = (Math.abs(s) - k) / (1 - k), tooth = 0.05 * w * (0.5 + 0.5 * Math.cos(e * teeth * Math.PI)) ** 0.6 * smooth(0.25, 0.42, f) * smooth(1, 0.8, f), q = f < 0.55 ? f / 0.55 : 1, r1 = 0.2 * w, y0 = -0.2 * w
      if (f < 0.55) { const th = q * Math.PI * 0.5; return [e, y0 * Math.sin(th) - tooth, sg * mix(wide, g0 + bend * 0, 1 - Math.cos(th) ** 1.1 * 1) + bend * q] }
      const h = (f - 0.55) / 0.45; return [e, y0 + h * 0.34 * w - tooth * (1 - h), sg * (g0 + 0.05 * w * Math.sin(h * Math.PI * 0.5) * 1.6 - (h < 0.3 ? 0 : 0)) + bend]
    }
    const s = grid(Array.from({ length: nu + 1 }, (_, j) => 0.5 - 0.5 * Math.cos(j / nu * Math.PI)), nv, point, { flip: true, closeStart: true, closeEnd: true }), M = v => add(mul(rotate(rotate(v, [1, 0, 0], turnBy[0]), [0, 1, 0], turnBy[1]), big), o)
    // The pattern lies on the back as if drawn from above, and stops at the callus round the base.
    const back = (u, v, w) => { const p = point(u, v); return p[1] < -0.02 ? -1 : 1 }, off = v => Math.abs(v * 2 - 1) > 0.7, fields = [(u, v) => { if (off(v)) return -1; const p = point(u, v), top = smooth(-0.02, 0.16, p[1]); return Math.min(L(p[0] * 1.15, Math.atan2(p[2], p[1] + 0.12) * 0.75), (p[1] - 0.05 - 0.05 * noise(p[0] * 7, p[2] * 7, seed)) * 0.5) }, (u, v) => { if (off(v)) return -1; const p = point(u, v); return p[1] > 0.12 || p[1] < -0.14 ? -1 : Q(p[0] * 1.3, p[1] * 1.6 + (p[2] > 0 ? 5 : 0)) }]
    for (let i = 0; i < s.P.length; i += 3) { const p = M([s.P[i], s.P[i + 1], s.P[i + 2]]), q = mul(sub(M([s.N[i], s.N[i + 1], s.N[i + 2]]), o), 1 / big); for (let k = 0; k < 3; k++) { s.P[i + k] = p[k]; s.N[i + k] = q[k] } }
    const light = ctx.lit * g.glow, base = blend(D.bone, D.flesh, 0.18)
    S.add(s, q => { const a = Math.abs(q.v * 2 - 1), under = smooth(0.62, 0.74, a), deep = smooth(0.87, 1, a), y = point(q.u, q.v)[1], pool = blend(D.bone, D.warm, 0.22 + 0.22 * noise(q.u * 9, q.v * 9, seed)), rung = 0.5 + 0.5 * Math.cos((q.u * 2 - 1) * teeth * Math.PI); let c = blend(D.warm, pool, smooth(0.0, 0.2, y)); if (q.tone & 1) c = blend(D.dye, D.warm, 0.1 + 0.3 * smooth(0.5, 0.05, y)); if (q.tone & 2) c = D.dye; c = blend(c, blend(blend(D.warm, D.flesh, 0.4), base, a > 0.8 ? smooth(0.25, 0.75, rung) : 1), under); m.flex(0, q.u, 0).ink(c, q.ao).skin(0.2, 1, 0.1 + 0.12 * g.nacre).glow(ctx.pal.glow, clamp(deep * 1.1 * light + (q.tone & 1 ? 0 : 0.06 * light * (1 - under)))) }, { fields })
    // Between the lips: the light it keeps.
    const sill = grid(40, 6, (a, b) => { const u = mix(0.04, 0.96, a), A = point(u, 0), B = point(u, 1); return M([A[0], mix(A[1], B[1], b) - 0.01, mix(A[2], B[2], b)]) }, { flip: true }); S.add(sill, q => m.flex(0, q.u, 0).ink(blend(ctx.pal.glow2, D.bone, 0.3), 1).skin(0.5, 0.5, 0).glow(ctx.pal.glow2, 0.95 * light), { thin: true })
  }
  egg(1, [0, 0, 0], [rng.range(-0.1, 0.15), 0.35], 1); egg(0.72, [0.62, -0.12, 1.02], [-Math.PI * 0.66, -0.2], 2)
  S.stand({ yaw: -0.15, sunk: 0.02, wide: 0.72 }).write()
}

/** A tube along points that widens, ribbed, with an open flared mouth: tusks, braids and knots. */
function horn(ctx, pts, { r0, r1, wall = 0.12, ribs = 0, high = 0.12, flare = 0.4, nt = 200, nv = 40, inner = 0.4, swell = null, sharp = 2, power = 1, spanLip = 0.06, flip = 1 }) {
  const F = frames(pts), n = F.length - 1, L = F.length_, at = t => { const x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = F[i], b = F[i + 1], z = norm(mix3(a.y, b.y, f)), y = norm(mix3(a.z, b.z, f)); return { o: mix3(a.o, b.o, f), x: norm(cross(y, z)), y, z, s: mix(r0, r1, clamp(t) ** power), th: 0 } }
  return whorls({ turns: 1, place: at, mouth: MOUTHS.round(), wall, inner, nt, nv, even: -0.25, innerRows: 0.18, bead: 0.7, swell: swell ?? ((t, v) => high * (0.5 + 0.5 * Math.cos(t * ribs * TAU)) ** sharp), flare: (t, v) => { const e = smooth(1 - spanLip, 1, t) ** 2 * flare, a = TAU * v + Math.PI; return [Math.cos(a) * e, Math.sin(a) * e, 0] } })
}
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Organ tusks: hollow curved horns standing in a ring, each open to the sky with its own depth of light. */
export function tusk(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = Math.round(mix(7, 13, g.openness)), dye = ctx.fork('dye').rng
  for (let i = 0; i < n; i++) {
    const r = ctx.fork('tusk' + i).rng, q = Math.sqrt((i + 0.25) / n), a = i * 2.39996 + 0.4, h = mix(2.6, 0.95, q ** 1.1) * r.range(0.85, 1.12), c = [Math.cos(a), 0, Math.sin(a)], b0 = q * 0.42, lean = q * 0.72 * h * 0.55 + 0.06, w = mix(0.145, 0.085, q) * r.range(0.9, 1.15), tw = r.range(-0.4, 0.4), pts = curve(Array.from({ length: 6 }, (_, k) => { const u = k / 5, s = u ** 1.7; return [c[0] * (b0 + lean * s) - c[2] * tw * s * 0.4, h * u - 0.12 * q * u * u * h, c[2] * (b0 + lean * s) + c[0] * tw * s * 0.4] }), 40)
    const len8 = Math.round(mix(9, 18, g.ribs)), P = i % 3 === 1 ? zigzag(dye, { long: 6, n: 4, teeth: 1.4, deep: 0.3, line: 0.045 }) : cords(dye, { long: 8, n: 3, width: 0.2, dash: 0 })
    // Rings of colour stop short where growth paused: broad, narrow, broad.
    const z = r.range(0, 9), ring = (t, v, d) => d > 0.001 ? -1 : (Math.sin(t * 21 + 3 * noise(t * 5, z, 1)) * 0.5 - 0.12 + 0.16 * noise(v * 7, t * 30, z)) * 0.08, sh = horn(ctx, pts, { r0: w * 0.42, r1: w, ribs: 0, nt: K(ctx, 130), nv: K(ctx, 52), inner: 0.55, wall: 0.17, flare: 0.12 + 0.6 * g.flare, spanLip: 0.12, swell: (t, v) => 0.07 * Math.cos(v * TAU * len8) * (0.4 + g.ribs) + 0.05 * Math.max(0, Math.sin(t * 21 + z)) ** 6, power: 0.8 })
    S.add(sh, coat(ctx, { ground: q => blend(blend(D.deep, D.skin, smooth(0, 0.55, q.u)), D.bone, 0.85 * smooth(0.45, 1, q.u)), marks: [[1, q => blend(D.dye, D.warm, smooth(0.1, 0.9, q.u))]], throat: 2, high: 0.1, wear: 0.35, lines: 0.35, line: 30, gloss: 0.8, soft: 0.3, hum: q => q.u > 0.9 ? 0.35 * smooth(0.93, 1, q.u) : 0 }), { fields: [ring] })
  }
  S.stand({ yaw: rng.range(0, 6), sunk: 0.01 }).write()
}

/** Troth horns: two shells that wound round each other all their lives, and open side by side. */
export function braid(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), wind = mix(1.4, 2.6, (g.whorls - 3) / 3), H = 4.2, dye = ctx.fork('dye').rng, n = Math.round(mix(26, 54, g.ribs))
  for (const s of [0, 1]) {
    const N = 90, coil = 0.42, pts = Array.from({ length: N + 1 }, (_, j) => { const u = j / N
      if (u < 0.28) { const k = u / 0.28, a = s * Math.PI - wind * TAU + (1 - k) * -3.4, r = 0.24 + 0.9 * (1 - k) ** 0.9; return [Math.cos(a) * r, 0.08 + 0.1 * k + 0.1 * k * k, Math.sin(a) * r] } // tails coiled on the sand
      const k = (u - 0.28) / 0.72, a = s * Math.PI - (1 - k) ** 1.6 * wind * TAU, spread = 0.24 + 0.1 * k + 0.42 * smooth(0.6, 1, k) ** 1.6; return [Math.cos(a) * spread, 0.28 + k * H * (1 - 0.06 * k * k), Math.sin(a) * spread + 0.5 * smooth(0.7, 1.1, k) ** 1.5] }), sh = horn(ctx, pts, { r0: 0.05, r1: 0.31, ribs: n, high: 0.15, sharp: 3, flare: 0.3 + 0.9 * g.flare, spanLip: 0.13, nt: K(ctx, 460), nv: K(ctx, 52), inner: 0.3, wall: 0.1, power: 0.85 }), F = s ? zigzag(dye, { long: 16, n: 5, teeth: 0.9, deep: 0.2, line: 0.03 }) : cords(dye, { long: 16, n: 6, width: 0.42, dash: 0.55, beat: 1.4 }), A = s ? D.bone : tune(D.deep, 0.02, 1.2)
    S.add(sh, coat(ctx, { ground: q => blend(A, s ? D.skin : D.warm, 0.55 * smooth(0.9, 0.2, q.u)), marks: [[1, s ? tune(D.warm, -0.05, 1.2) : blend(D.skin, D.bone, 0.3)]], throat: 1.9, high: 0.13, wear: 0.45, gloss: 0.85, humColor: s ? ctx.pal.glow2 : ctx.pal.glow, hum: q => 0.75 * band(q.v, 0.5, 0.025), lip: s ? D.bone : blend(D.bone, D.skin, 0.4) }), { fields: [out(F)] })
  }
  S.stand({ yaw: rng.range(-0.3, 0.3) , sunk: 0.01 }).write()
}

/** Knotshells: a horn that forgot how to coil and turned in on itself like a seam on a ball. */
export function knot(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = Math.round(mix(46, 90, g.ribs)), lobes = rng.pick([2, 3]), more = mix(1.02, 1.3, (g.whorls - 2) / 3), N = 260, dye = ctx.fork('dye').rng, F = fronts(dye, { long: 22, calm: 0.34, line: 0.032, speed: 0.7 })
  const pts = Array.from({ length: N + 1 }, (_, j) => { const u = j / N, a = (u - 1) * TAU * more, s = 0.34 + 0.66 * u, b = 1.02 * Math.sin(a * lobes * 1), lat = b * 0.92, lon = a + 0.52 * Math.sin(2 * lobes * a) * 0.5; return [Math.cos(lat) * Math.cos(lon) * s * 1.5, Math.sin(lat) * s * 1.5, Math.cos(lat) * Math.sin(lon) * s * 1.5] })
  const sh = horn(ctx, pts, { r0: 0.05, r1: 0.37, ribs: n, high: 0.17, sharp: 5, flare: 0.1 + 0.5 * g.flare, spanLip: 0.05, nt: K(ctx, 620), nv: K(ctx, 52), inner: 0.2, wall: 0.1, power: 0.75 })
  S.add(sh, coat(ctx, { ground: q => blend(blend(D.skin, D.warm, 0.6 * smooth(0.6, 0, q.u)), D.bone, 0.35 * smooth(0.3, 0.8, q.v) * smooth(1, 0.7, q.v)), marks: [[1, D.dye]], throat: 1.6, high: 0.16, wear: 0.6, gloss: 0.85, hum: q => 0.4 * smooth(0.004, 0.0, q.x) * band(q.v, 0.5, 0.12) }), { fields: [out(F)] })
  S.stand({ yaw: rng.range(-0.5, 0.5), tilt: -0.15, roll: 0.2, sunk: 0.02 }).write()
}

/** Glass boats: a paper nautilus blown so thin that its own light shows through it. */
export function glass(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = 2.4, n = Math.round(mix(26, 44, g.ribs)), pal = ctx.pal
  const rib = (t, v, th) => { const w = Math.abs(v - 0.5) * 2; return 0.5 + 0.5 * Math.cos(th * n * (1 + 0.0 * w) + 2.6 * w + 4 * w * w) }, knob = (t, v, th) => (0.5 + 0.5 * Math.cos(th * n)) ** 2 * (band(v, 0.455, 0.012) + band(v, 0.545, 0.012))
  const o = { turns, grow: 3.3, drop: 0, off: 0.98, slide: () => 0, mouth: v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a); return [c * (c > 0 ? 1.06 : 0.98), s * 0.5 * (1 + 0.25 * c) * (c > 0 ? 1 - 0.35 * c ** 6 : 1)] }, wall: 0.012, single: true, inner: 0.3, nt: K(ctx, 460), nv: K(ctx, 132), even: 0.5, swell: (t, v, th) => 0.045 * rib(t, v, th) + (0.05 + 0.14 * g.spines) * knob(t, v, th), flare: (t, v) => { const e = smooth(1 - 0.14, 1, t) ** 2; return [0, Math.sin(TAU * v + Math.PI) * e * 0.35 * g.flare, e * 0.25 * band(v, 0.5, 0.2)] } }
  const sh = whorls(o)
  S.add(sh, q => { const r = clamp((q.x ?? 0) / 0.05), k = band(q.v, 0.5, 0.06), lip = smooth(0.985, 1, q.u); m.flex(0, q.u, 0).ink(blend(blend(pal.glow, pal.rim, 0.5 * r), blend(pal.glow2, D.warm, 0.35), 0.8 * smooth(0.75, 0.2, q.u) + 0.3 * k), 1).skin(clamp(1 - r * r * 0.6 - k * 0.25 - lip * 0.5), 1, 0.35 * g.nacre).glow(pal.glow, clamp((0.06 + 0.3 * r * r * (0.35 + 0.65 * (1 - q.u)) + 0.35 * k * r + lip * 0.3) * g.glow * ctx.lit)) }, { glass: true })
  // What it carries: a thread of light down the middle of the coil, and a clutch of pearls.
  const mid = Array.from({ length: 60 }, (_, j) => { const f = sh.frame(mix(0.12, 0.93, j / 59)); return { p: mad(f.o, f.x, 0.12 * f.s), s: f.s } }), th = grid(59, 8, (u, v, j) => { const a = v * TAU, q = mid[j], b = mid[Math.min(59, j + 1)].p, c = mid[Math.max(0, j - 1)].p, y = norm(sub(b, c)), F = frame(q.p, y), r = 0.075 * q.s * (1 - 0.75 * smooth(0.8, 1, u)); return add(q.p, add(mul(F.x, Math.cos(a) * r), mul(F.z, Math.sin(a) * r))) }, { loop: true, flip: false })
  S.add(th, q => m.flex(0, q.u, 0).ink(blend(pal.glow2, [1, 1, 1], 0.3), 1).skin(0.6, 0.8, 0.2).glow(blend(pal.glow, pal.glow2, q.u), 0.95 * g.glow * ctx.lit), { loose: false })
  const r = ctx.fork('clutch').rng; for (let i = 0; i < 16; i++) { const f = sh.frame(r.range(0.8, 0.965)), s = r.range(0.045, 0.12) * f.s; S.add(pearl(add(add(f.o, mul(f.x, r.range(-0.55, 0.5) * f.s)), mul(f.y, r.range(-0.24, 0.24) * f.s)), s, { n: K(ctx, 16) }), lamp(ctx, 0.75, i % 3 ? null : pal.disc)) }
  S.stand({ yaw: 0.5, tilt: Math.PI / 2 - 0.08, roll: 0, sunk: 0.02 }).write()
}

/** Moonpennies: thin discs on edge in the sand, a flower of pin-holes in each, and slots right through that let the light by. */
export function penny(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = rng.pick([5, 5, 6, 7]), pal = ctx.pal
  const disc = (R, o, turnBy, key) => {
    const r = ctx.fork('disc' + key).rng, slots = r.int(3, 5), sz = mix(0.05, 0.1, g.openness), petal = (rad, a) => { const f = ((a / TAU * n) % 1 + 1) % 1 - 0.5, y = f * TAU / n * rad, x = (rad - 0.35) / 0.25, w = 0.115 * Math.sqrt(Math.max(0, 1 - x * x)) * (1 + 0.25 * x); return { y, x, w } }
    const edge = a => 1 + 0.018 * Math.cos(a * n) + 0.012 * noise(Math.cos(a) * 3, Math.sin(a) * 3, key), hole = (rad, a) => { let b = -1; for (let i = 0; i < n; i++) { if (i >= slots + 2) break; const c = (i + 0.0) / n * TAU, dx = rad * Math.cos(a - c), dy = rad * Math.sin(a - c), d = sz * 0.42 - Math.hypot(Math.max(0, Math.abs(dx - 0.78) - sz * 0.9), dy); if (d > b) b = d } return b }
    // Pairs of pin-holes along each petal, joined by a groove: slits of light.
    const pores = (rad, a) => { const p = petal(rad, a); if (Math.abs(p.x) > 1) return -0.05; const e = Math.abs(Math.abs(p.y) - p.w * 0.82), k = Math.abs(((rad * 46) % 1 + 1) % 1 - 0.5); return Math.min(0.022 - e, (0.27 - k) / 46) }
    const line = (rad, a) => { const f = (((a / TAU * n) + 0.5) % 1 + 1) % 1 - 0.5, z = 0.028 * (Math.abs(((rad * 9) % 1 + 1) % 1 - 0.5) * 2 - 0.5), y = Math.abs(f * TAU / n * rad - z); return 0.006 - y }
    const top = (rad, a) => { const p = petal(rad, a), inP = Math.abs(p.x) < 1 ? smooth(p.w, p.w * 0.6, Math.abs(p.y)) : 0; return 0.13 * (1 - rad ** 2.2) ** 0.75 + 0.014 + 0.02 * inP - 0.012 * smooth(0.03, 0, Math.abs(rad - 0.97)) + 0.022 * g.ribs * band(rad, 0.68, 0.02) }, nr = K(ctx, key === 1 ? 96 : 62), na = K(ctx, key === 1 ? 220 : 150), M = v => add(mul(turnBy(v), R), o)
    const face = side => { const s = grid(nr, na, (u, v) => { const a = v * TAU, rad = u, e = edge(a) * rad, h = side > 0 ? top(rad, a) : -0.012 - 0.02 * (1 - rad) ** 0.5 * (1 - rad); return [Math.cos(a) * e, Math.sin(a) * e, h * (rad > 0.9999 ? 0.2 : 1)] }, { loop: true, flip: side < 0, closeStart: true }); for (const [A, w] of [[s.P, 1], [s.N, 0]]) for (let i = 0; i < A.length; i += 3) { const v = [A[i], A[i + 1], A[i + 2]], p = w ? M(v) : turnBy(v); A[i] = p[0]; A[i + 1] = p[1]; A[i + 2] = p[2] } return s }
    const col = q => { const a = q.v * TAU, rad = q.u, p = petal(rad, a), inP = Math.abs(p.x) < 1 && Math.abs(p.y) < p.w * 0.72, grain = 0.9 + 0.1 * noise(rad * 60, a * 30, 1), lit = ctx.lit * g.glow; let c = blend(blend(D.bone, tune(D.skin, 0, 1.2), 0.45 + 0.45 * smooth(0.25, 0.85, rad)), D.deep, 0.55 * smooth(0.8, 1, rad)); if (inP) c = blend(D.bone, pal.glow2, 0.3); if (q.tone & 2) c = D.dye; if (q.tone & 4) c = blend(D.dye, D.warm, 0.4); m.flex(0, rad, 0).ink(c.map(x => x * grain), q.ao).skin(0.35, 0.35, 0.08 * g.nacre).glow(blend(pal.glow, pal.glow2, rad), q.tone & 2 ? 1 * lit : (inP ? 0.1 : 0) * lit + 0.35 * lit * smooth(0.975, 1, rad)) }
    const F = [(u, v) => hole(u, v * TAU), (u, v) => pores(u, v * TAU), (u, v) => line(u, v * TAU)]
    S.add(face(1), col, { fields: F, drop: 1 }); S.add(face(-1), col, { fields: [F[0]], drop: 1 })
    // The walls of the slots.
    const W = []; for (let i = 0; i < Math.min(n, slots + 2); i++) { const c = i / n * TAU, k = 26; W.push(grid(3, k, (u, v) => { const a = v * TAU, r0 = sz * 0.42 * (1 + 0.1 * Math.sin(u * Math.PI) * -1), x = 0.78 + Math.sign(Math.cos(a)) * sz * 0.9 * (Math.abs(Math.cos(a)) > 0.02 ? 1 : 0) + Math.cos(a) * r0, y = Math.sin(a) * r0, p = [Math.cos(c) * x - Math.sin(c) * y, Math.sin(c) * x + Math.cos(c) * y, 0], rad = Math.hypot(x, y), e = edge(c); return M([p[0] * e, p[1] * e, mix(-0.02, top(rad, c), u)]) }, { loop: true, flip: true })) }
    S.add(merge(W), q => m.flex(0, 0.8, 0).ink(blend(pal.glow, D.bone, 0.4), 1).skin(0.4, 0.5, 0).glow(pal.glow, 0.7 * ctx.lit * g.glow))
  }
  const T = (yaw, tilt, roll) => v => rotate(rotate(rotate(v, [0, 0, 1], roll), [1, 0, 0], tilt), [0, 1, 0], yaw)
  disc(1, [0, 0.93, 0], T(0.25, -0.12, rng.range(0, 6)), 1); disc(0.62, [-0.95, 0.52, 0.45], T(0.55, -0.42, rng.range(0, 6)), 2); disc(0.4, [0.72, 0.1, 0.85], T(-0.5, -1.2, rng.range(0, 6)), 3)
  S.stand({ yaw: 0, sunk: 0.035, wide: 0.75 }).write()
}

/** Lamp urchins: the empty house of an urchin, bossed all over, with rows of pin-holes that the light inside comes out of. */
export function urchin(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = 5, pal = ctx.pal, flat = rng.range(0.66, 0.85), rows = 15, L = ctx.lit * g.glow, open = mix(0.1, 0.24, g.openness), swell = mix(0.0, 0.1, g.ribs)
  const point = (b, a) => { const s = Math.sin(b), c = Math.cos(b), f = Math.cos(a * n), r = 1 + swell * (0.5 * f) * s, y = c > 0 ? c * flat : c * flat * 0.72; return [Math.cos(a) * s * r, y, Math.sin(a) * s * r] }, b0 = open, b1 = Math.PI - 0.2
  // Pin-holes: three pairs to a plate, in ten bands from pole to pole.
  const pin = (u, v) => { const b = mix(b0, b1, u), a = v * TAU, s = Math.sin(b), f = ((a / TAU * n) % 1 + 1) % 1, y = Math.min(Math.abs(f - 0.36), Math.abs(f - 0.64)) * TAU / n * s, k = b * 26, j = Math.floor(k), off = ((j % 3 + 3) % 3 - 1) * 0.034 * s, t = (k - j - 0.5) / 26; return 0.0125 * (0.55 + 0.45 * s) - Math.min(Math.hypot(y - 0.028 + off * 0.5, t), Math.hypot(y - 0.066 - off * 0.2, t)) }
  const shell = grid(K(ctx, 150), K(ctx, 300), (u, v) => { const b = mix(b0, b1, u), a = v * TAU, p = point(b, a), f = ((a / TAU * n) % 1 + 1) % 1, seam = band(f, 0, 0.012) + band(f, 1, 0.012) + band(f, 0.5, 0.01); return mul(p, 1 - 0.014 * seam) }, { loop: true, flip: true })
  const zone = v => { const f = ((v * n) % 1 + 1) % 1; return smooth(0.3, 0.37, f) * smooth(0.7, 0.63, f) }, A = tune(D.skin, 0, 1.15), B = blend(D.warm, D.deep, 0.3)
  S.add(shell, q => { const z = zone(q.v), t = 0.5 + 0.5 * Math.sin(q.u * 60), c = q.tone & 1 ? pal.glow : blend(blend(blend(A, B, z), D.bone, 0.4 * smooth(0.45, 0.1, q.u) + 0.15 * t), D.dye, 0.35 * smooth(0.75, 1, q.u)); m.flex(0, 1 - q.u, 0).ink(c, q.ao).skin(0.35, 0.45, 0.04 + 0.3 * g.nacre * (1 - z)).glow(pal.glow, q.tone & 1 ? 1 * L : (0.05 + 0.12 * z) * L) }, { fields: [pin] })
  // Its inside, seen through the crown: the light itself.
  S.add(grid(K(ctx, 16), K(ctx, 60), (u, v) => { const b = b0 - 0.012 + u * 0.55, p = point(b, v * TAU); return mul(p, 1 - 0.055 * smooth(0, 0.15, u) - 0.12 * u) }, { loop: true }), q => m.flex(0, 1, 0).ink(blend(pal.glow2, D.bone, 0.4), 1).skin(0.4, 0.6, 0.2).glow(pal.glow2, (0.25 + 0.75 * q.u) * L), {})
  S.add(pearl([0, flat * 0.62, 0], 0.17, { n: K(ctx, 24) }), lamp(ctx, 1))
  const boss = [], ring = [], prof = [[1, 0], [0.96, 0.2], [0.72, 0.42], [0.46, 0.52], [0.4, 0.62], [0.5, 0.78], [0.42, 1.0], [0, 1.12]]
  const knob = (b, f, size, k) => { const a = (k + f) / n * TAU, p = point(b, a), e = 0.01, N = norm(cross(sub(point(b, a + e), point(b, a - e)), sub(point(b + e, a), point(b - e, a)))), nn = dot(N, p) < 0 ? mul(N, -1) : N, F = frame(p, nn), sd = Math.max(6, ctx.sides(size > 0.04 ? 14 : 8)); boss.push(grid(prof.length - 1, sd, (u, v, j) => { const c = Math.cos(v * TAU), s = Math.sin(v * TAU), r = prof[j][0] * size, h = prof[j][1] * size * 0.8 - 0.006; return add(F.o, add(add(mul(F.x, c * r), mul(F.z, s * r)), mul(F.y, h))) }, { loop: true, flip: false, closeEnd: true, q: (u, v) => [b, size, u] })) }
  for (let k = 0; k < n; k++) for (let i = 0; i < rows; i++) { const b = mix(b0 + 0.12, b1 - 0.1, (i + 0.5) / rows), s = Math.sin(b), big = 0.072 * s ** 0.8 * (0.75 + 0.5 * g.spines); for (const f of [0.16, 0.84]) knob(b, f, big, k); for (const f of [0.44, 0.56]) if (s > 0.35) knob(b + 0.03, f, big * 0.5, k); if (s > 0.55) { knob(b + 0.09, 0.03, big * 0.36, k); knob(b + 0.09, 0.97, big * 0.36, k); knob(b + 0.09, 0.28, big * 0.3, k); knob(b + 0.09, 0.72, big * 0.3, k) } }
  S.add(merge(boss), q => { const t = q.w; m.flex(0, 0.5, 0).ink(blend(blend(A, D.bone, 0.15), blend(D.bone, [1, 1, 1], 0.35), smooth(0.25, 0.8, t)), q.ao).skin(0.4, 0.9, 0.1).glow(pal.glow2, 0.25 * smooth(0.7, 1, t) * L) })
  S.stand({ yaw: rng.range(0, 1.2), tilt: 0.34, roll: 0.12, sunk: 0.03 }).write()
}

/** Cairn limpets: caps that settled on one another's backs for a hundred years, until the pile leaned. */
export function stack(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = Math.round(g.whorls), bend = rng.sign(), gap = mix(0.0, 0.1, g.openness), wide0 = rng.range(0.75, 0.9); let o = [0, 0, 0], y = [0, 1, 0], R = 1
  for (let i = 0; i < n; i++) {
    const r = ctx.fork('cap' + i).rng, ribs = r.int(9, 15) + Math.round(6 * g.ribs), high = R * r.range(0.72, 0.9), F = frame(o, y), twist = r.range(0, 6), P = [F0, F1, F2][i % 3](ctx.fork('dye' + i).rng), off = [r.range(-0.12, 0.12), r.range(-0.12, 0.12)], z = r.range(0, 99), star = g.spines * 0.09, top = i === n - 1
    const rel = (u, a) => { const c = 0.5 + 0.5 * Math.cos(a * ribs); return (c ** 1.2 * 0.065 + (0.5 + 0.5 * Math.cos(a * ribs * 3 + 1)) * 0.02) * u + star * c ** 3 * u ** 5 }, k = (u, a, h) => { const rad = u * (1 + rel(u, a) * (1 - h * 0.35)) * R * (1 - h * 0.045), hh = high * (1 - u ** 1.7) * (1 - h * 0.09) - (h && u < 0.08 ? 0.02 * R : 0) + 0.012 * R * Math.cos(a * ribs) * u ** 3 - h * 0.012 * R, c = Math.cos(a), s = Math.sin(a), lx = c * rad + off[0] * R * (1 - u), lz = s * rad * 0.92 + off[1] * R * (1 - u); return add(F.o, add(add(mul(F.x, lx), mul(F.z, lz)), mul(F.y, hh))) }
    const nu = K(ctx, 46), rowsU = [...Array.from({ length: nu + 1 }, (_, j) => [j / nu, 0, 0]), [1, 0.5, 0.5], ...Array.from({ length: Math.round(nu * 0.6) + 1 }, (_, j) => { const f = j / Math.round(nu * 0.6); return [1 - f, 1, 1 + f] })], s = grid(rowsU.map((_, j) => j), K(ctx, 170), (u, v, j) => { const q = rowsU[j], a = v * TAU + twist, p = k(q[0], v * TAU, q[1]); return p }, { loop: true, flip: true, closeStart: true, closeEnd: true, q: (u, v, j) => [rowsU[j][0], v, rowsU[j][2]] }); s.X = s.P.filter((_, q) => q % 3 === 0).map((_, q) => { const j = Math.floor(q / s.nv), v = (q % s.nv) / (s.nv - 1); return rel(rowsU[j][0], v * TAU) - 0.05 })
    const base = i % 2 ? D.skin : blend(D.bone, D.skin, 0.35)
    S.add(s, coat(ctx, { ground: q => blend(base, D.warm, 0.7 * smooth(0.35, 0.05, q.u)), marks: [[1, i % 2 ? D.dye : tune(D.warm, -0.06, 1.2)]], high: 0.09, wear: 0.5, lines: 0.6, line: 34, throat: 1.7, along: q => (i + 1 - q.u) / n, hum: q => 0.9 * band(q.u, 1, 0.02) }), { fields: [(u, v, w) => w > 0.001 || u < 0.1 ? -1 : P(u, v), (u, v) => top ? 0.13 - u * (1 + 0.35 * Math.cos(v * TAU * 2)) : -1], drop: 2 }); if (top) S.add(pearl(mad(F.o, F.y, high * 0.55), R * 0.22, { n: K(ctx, 20) }), lamp(ctx, 1))
    // The next one sits a little to one side, tipped with the lean of the pile.
    const up = mad(F.o, F.y, high * (0.36 + gap * 1.6)), nR = [0.92, 1.08, 0.84, 1.02, 0.8, 0.95][i % 6] * r.range(0.92, 1.05) * wide0 ** ((i + 1) / 3); o = add(up, mul(norm([bend, 0, 0.25]), R * 0.05)); y = norm(rotate(y, norm([0.25 * bend, 0, -bend]), 0.24 * r.range(0.4, 1.4) * Math.min(1, (i + 1) / 2))); R = nR
  }
  S.stand({ yaw: rng.range(-0.3, 0.3), sunk: 0.015 }).write()
}
const F0 = r => zigzag(r, { long: 1.7, n: 15, teeth: 3.4, deep: 0.03, line: 0.0085 }), F1 = r => { const f = flames(r, { long: 6, n: 2, width: 0.45, wave: 0.6, tail: 3 }); return (u, v) => f(v, u) * 1 }, F2 = r => { const c = cords(r, { long: 4, n: 9, width: 0.45, dash: 0.6, beat: 5 }); return (u, v) => c(v, u) }
