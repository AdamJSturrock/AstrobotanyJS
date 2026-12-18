// Herbpots: small fragrant clumps in a pot, bowl, trough or jar. Square stems, leaves in opposite pairs or whorls,
// spikes of tiny lit flowers, oil glands that glow. The pots are made things: they never sway or wilt.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { hang, hash2, made, onSide, onTip } from './harvest.js'

const HERBS = {
  mint: { leaf: 'ovate', wide: 0.55, serr: 0.08, crinkle: 0.07, cup: 0.12, gloss: 0.4, nodes: 7, stems: [6, 12], per: 2, spike: 'whorls', bloom: 0.5, leafLen: 0.15, bare: 0 },
  basil: { leaf: 'ovate', wide: 0.72, serr: 0.01, crinkle: 0.02, cup: 0.4, gloss: 0.85, nodes: 6, stems: [4, 8], per: 2, spike: 'tiers', bloom: 0.45, leafLen: 0.19, bare: 0 },
  lavender: { leaf: 'linear', wide: 0.1, serr: 0, crinkle: 0, cup: 0.25, gloss: 0.2, nodes: 9, stems: [14, 24], per: 2, spike: 'dense', bloom: 1, leafLen: 0.12, bare: 0.5, silver: 0.45 },
  rosemary: { leaf: 'linear', wide: 0.07, serr: 0, crinkle: 0, cup: 0.35, gloss: 0.6, nodes: 16, stems: [6, 11], per: 4, spike: 'scatter', bloom: 0.7, leafLen: 0.07, bare: 0, woody: true },
  starwort: { leaf: 'lance', wide: 0.2, serr: 0, crinkle: 0.02, cup: 0.15, gloss: 0.7, nodes: 6, stems: [4, 9], per: 5, spike: 'spiral', bloom: 0.8, leafLen: 0.13, bare: 0, glands: true },
}

/** A herb leaf in frame f (+y along it, +z its face). */
function herbLeaf(ctx, m, f, size, h, tone) {
  const pal = ctx.pal; m.at(f, size)
  const w = v => h.leaf === 'ovate' ? Math.sin(Math.PI * Math.min(1, v ** 0.75 * 0.98 + 0.02)) * (1 - v * 0.2) : h.leaf === 'lance' ? Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)) ** 0.7 * (1 - v * 0.4) : Math.min(1, v * 8) * (1 - v ** 3 * 0.8)
  surface(m, ctx.k(h.leaf === 'ovate' ? 6 : 2, 2), ctx.k(h.leaf === 'ovate' ? 8 : 5, 3), (u, v) => { const x = (u - 0.5) * 2, ww = w(v) * h.wide * 0.5 * (1 + h.serr * Math.sin(v * 38)); return [x * ww, v, Math.abs(x) ** 1.4 * ww * h.cup * 2 + h.crinkle * Math.sin(x * 7) * Math.sin(v * 14) - v * v * 0.12] },
    { thin: true, paint: (u, v, p) => { const x = Math.abs(u - 0.5) * 2, vein = h.leaf === 'ovate' ? Math.abs(Math.sin((v * 5 - x * 1.3) * Math.PI)) ** 12 * (1 - x * 0.7) : 0, gl = h.glands ? smooth(0.18, 0.08, cells(p[0] * 9 + tone * 40, p[1] * 9, 0)[0]) : 0; m.skin(0.6, h.gloss).ink(lerp(lerp(pal.leafAt(clamp(0.3 + v * 0.35 + tone)), pal.rim, (h.silver ?? 0) + vein * 0.25), pal.tip, gl * 0.6), 0.55 + 0.45 * v).glow(pal.glow2, (gl * 0.9 + vein * 0.12) * ctx.lit) } })
  m.at()
}

/** A floret: a small trumpet with a flared lip. */
const FLORET = [[0.25, 0], [0.3, 1.1], [0.55, 1.8], [1, 2.2], [0.7, 2.5], [0, 2.4]]
function spike(ctx, m, b, d, L, h, o, cap = 200) {
  const { pal, rng } = ctx, N = ctx.k(8, 4), pts = []; let p = b, e = d
  for (let i = 0; i <= N; i++) { pts.push(p); p = mad(p, e, L / N); e = norm(add(e, [0, 0.04, 0])) }
  const at = t => { const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)); return { p: lerp(pts[i], pts[i + 1], f - i), d: norm(sub(pts[i + 1], pts[i])) } }
  tube(m, pts, { sides: 4, keepRoot: true, cap: 'point', radius: t => L * 0.02 * (1 - t * 0.6), paint: t => m.skin(0.4, 0.4).ink(pal.leafAt(0.5 + t * 0.3)).glow() })
  const kind = h.spike, whorls = { whorls: 5, tiers: 4, dense: 12, scatter: 5, spiral: 1 }[kind], fs = L * (kind === 'dense' ? 0.035 : 0.05) * o.floret
  if (kind === 'spiral') { const n = Math.min(cap, ctx.count(36) + 8); for (let i = 0; i < n; i++) { const t = 0.15 + 0.85 * i / n, q = at(t), x = perp(q.d), z = cross(q.d, x), a = t * 18, out = norm(add(add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), mul(q.d, 0.4))); turned(m, mad(q.p, out, L * 0.02), out, fs * (1.2 - t * 0.5), FLORET, { sides: ctx.sides(5), paint: v => m.skin(0.8, 0.5).ink(pal.discAt(0.3 + v * 0.65)).glow(pal.glow2, v * 0.85 * ctx.lit) }) } return }
  for (let j = 0; j < whorls; j++) {
    const t = kind === 'dense' ? 0.25 + 0.75 * j / whorls : 0.2 + 0.8 * j / whorls, q = at(t), x = perp(q.d), z = cross(q.d, x), k = kind === 'dense' ? 7 : kind === 'scatter' ? 2 : 6, sz = fs * (1.15 - t * 0.45)
    if (kind === 'tiers') for (let s = 0; s < 2; s++) { const a = s * Math.PI + j, bd = norm(add(add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), mul(q.d, -0.2))), f = frame(q.p, bd, cross(bd, q.d)); m.at(f, sz * 2.2); surface(m, 2, 3, (u, v) => { const e = (u - 0.5) * 2; return [e * Math.sin(Math.PI * v) * 0.4, v, e * e * 0.15] }, { thin: true, paint: (u, v) => m.skin(0.7, 0.5).ink(pal.leafAt(0.5 + v * 0.3)).glow() }); m.at().root(b, d); m.held = true }
    for (let i = 0, nf = Math.max(2, Math.min(ctx.count(k) + (kind === 'scatter' ? 0 : 2), Math.floor(cap / whorls))); i < nf; i++) { const a = (i + j * 0.5) / (k + 2) * TAU + rng.range(-0.2, 0.2), out = norm(add(add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), mul(q.d, kind === 'dense' ? 0.6 : 0.3))); turned(m, mad(q.p, out, L * 0.015), out, sz, FLORET, { sides: ctx.sides(kind === 'dense' ? 4 : 5), paint: v => m.skin(0.8, 0.5).ink(pal.discAt(clamp(0.3 + v * 0.6 + t * 0.1))).glow(pal.glow2, v ** 2 * 0.9 * ctx.lit) }) }
  }
  turned(m, pts[N], d, fs * 0.9, PROFILES.drop, { sides: ctx.sides(5), paint: v => m.skin(0.7, 0.6).ink(pal.discAt(0.7 + v * 0.3)).glow(pal.glow2, 0.9 * ctx.lit) })
}

/** Pots: v 0..1 runs from the middle of the floor, out, up the wall, over the rim and down to the soil. [radius, height] in units of (R, Hp). */
const POTS = {
  terracotta: [[0, 0], [0.72, 0], [0.74, 0.04], [0.8, 0.7], [0.82, 0.74], [0.98, 0.76], [1, 0.98], [0.94, 1], [0.86, 0.93], [0, 0.9]],
  bowl: [[0, 0], [0.4, 0], [0.42, 0.06], [0.5, 0.1], [0.82, 0.32], [1, 0.75], [1.02, 0.82], [0.97, 0.84], [0.9, 0.76], [0, 0.7]],
  jar: [[0, 0], [0.8, 0], [0.86, 0.06], [0.95, 0.35], [0.92, 0.7], [0.75, 0.86], [0.8, 0.94], [0.82, 1], [0.74, 1], [0.7, 0.93], [0, 0.88]],
  trough: [[0, 0], [0.92, 0], [0.95, 0.05], [1, 0.9], [1.04, 0.94], [1.02, 1], [0.95, 1], [0.94, 0.92], [0, 0.88]],
}
function pot(ctx, m, c, R, Hp, kind, o) {
  const pal = ctx.pal, pts = POTS[kind], sx = kind === 'trough' ? o.long : 1, prof = v => { const f = v * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i; return [mix(pts[i][0], pts[i + 1][0], t), mix(pts[i][1], pts[i + 1][1], t)] }, soil = pts[pts.length - 1][1]
  const sq = a => kind === 'trough' ? 1 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2 : 1, glaze = kind === 'bowl' || kind === 'jar'
  surface(m.at(), ctx.k(kind === 'trough' ? 48 : 36, 14), ctx.k(pts.length * 3, 10), (u, v) => { const a = u * TAU, [r, y] = prof(v), k = r * sq(a) * R; return [c[0] + Math.cos(a) * k * sx, c[1] + y * Hp, c[2] + Math.sin(a) * k] }, {
    loop: true, paint: (u, v, p) => {
      const [r, y] = prof(v), dirt = y > soil - 0.005 && r < pts[pts.length - 2][0] - 0.02, n = fbm(p[0] / R * 4 + o.seed, p[1] / R * 4, p[2] / R * 4, 3), drip = glaze ? smooth(0.3, 0.7, Math.sin(u * TAU * 9 + n * 3) * 0.5 + 0.5) * smooth(0.5, 0.95, y) : 0
      made(m, p)
      if (dirt) { const k = 0.06 + 0.04 * n; m.skin(0.05, 0.1).glow(pal.glow, smooth(0.6, 0.9, n + 0.4) * 0.15 * ctx.lit).ink([k * 1.2 + pal.base[0] * 0.2, k + pal.base[1] * 0.2, k * 0.8 + pal.base[2] * 0.2], 0.5) }
      else if (glaze) m.skin(0.1, 0.9, 0.15).glow().ink(lerp(lerp(o.glaze, pal.rim, drip * 0.5), [0.6, 0.55, 0.5], smooth(0.12, 0.02, y) * 0.6), 0.55 + 0.45 * smooth(0, 0.4, y))
      else { const k = 0.85 + 0.15 * n; m.skin(0.05, 0.15).glow().ink([0.52 * k, 0.27 * k, 0.16 * k].map((x, i) => x * 0.85 + pal.base[i] * 0.15), 0.55 + 0.45 * smooth(0, 0.3, y) - (r > 0.9 && y > 0.74 && y < 0.78 ? 0.25 : 0)) }
    },
  })
  return { soil: c[1] + soil * Hp, rim: c[1] + Math.max(...pts.map(q => q[1])) * Hp, r: R * pts[pts.length - 2][0] * 0.92, sx }
}

const plan = ctx => ctx.once('herb', r => ({ herb: r.weighted({ mint: 2.5, basil: 2.5, lavender: 2.5, rosemary: 2, starwort: 1.5 }), pot: r.weighted({ terracotta: 3, bowl: 2, jar: 1.5, trough: 1.5 }), group: r.chance(0.35) ? r.int(2, 3) : 1, long: r.range(1.8, 2.6), floret: r.range(0.85, 1.25), seed: r.range(0, 50) }))

export function herbpot(ctx, m) {
  const { rng, g, pal, height: H } = ctx, o = plan(ctx), h = HERBS[o.herb], up = [0, 1, 0], glazeC = ctx.once('glaze', r => r.pick([pal.throat, pal.stem, pal.disc, pal.base]).map(x => x * 0.85 + 0.05))
  const pots = []
  for (let i = 0; i < o.group; i++) { const s = i ? rng.range(0.6, 0.85) : 1, a = i * 2.4 + rng.range(-0.3, 0.3), dd = i ? H * 0.42 * (s + 1) * 0.55 : 0; pots.push({ c: [Math.cos(a) * dd, 0, Math.sin(a) * dd], s }) }
  pots.forEach((P, pi) => {
    const kind = pi && o.pot === 'trough' ? 'terracotta' : o.pot, Hp = H * 0.34 * P.s * (kind === 'bowl' ? 0.6 : kind === 'jar' ? 1.2 : 1), R = H * 0.2 * P.s * (kind === 'bowl' ? 1.35 : kind === 'jar' ? 0.75 : 1)
    const S = pot(ctx, m, P.c, R, Hp, kind, { ...o, glaze: glazeC }), Lp = (H - Hp) * P.s * 1.05
    // A few crumbs of soil.
    for (let i = 0; i < 8; i++) { const a = rng.range(0, TAU), q = rng.range(0.2, 0.9) * S.r; const cp = [P.c[0] + Math.cos(a) * q * S.sx, S.soil - R * 0.01, P.c[2] + Math.sin(a) * q]; m.at(); made(m, cp); m.held = true; turned(m, cp, up, R * 0.03, PROFILES.ball, { sides: 4, paint: () => m.skin(0.05, 0.1).ink([0.08, 0.06, 0.05]).glow() }); m.held = false }
    const n = Math.min(26, Math.round(rng.int(...h.stems) * (kind === 'trough' ? 1.7 : 1) * (P.s < 0.9 ? 0.7 : 1))), cap = Math.max(14, 2600 / (n * h.bloom * o.group + 1))
    for (let si = 0; si < n; si++) {
      // Square stems leave the soil, lean out and arch a little; leaves come in pairs turned a quarter each node, or in whorls.
      const a = si * GOLDEN + rng.range(-0.3, 0.3), q = Math.sqrt((si + 0.5) / n) * 0.75, foot = [P.c[0] + Math.cos(a) * q * S.r * S.sx, S.soil, P.c[2] + Math.sin(a) * q * S.r], out = [Math.cos(a), 0, Math.sin(a)], L = Lp * rng.range(0.6, 1) * (1.1 - q * 0.35), ph = si * 0.13 + pi * 0.3, A = L * 0.15
      const N = ctx.k(14, 6), pts = []; let p = foot, d = norm(add(up, mul(out, 0.15 + q * 0.7 * g.spread)))
      for (let j = 0; j <= N; j++) { pts.push(p); p = mad(p, d, L / N); d = norm(add(d, mul(add(mul(out, 0.5), [0, h.woody ? -0.3 : -0.6, 0]), 0.25 / N))) }
      const fs = frames(pts), sw = H * 0.006 * (h.woody ? 1.4 : 1)
      m.at(); tube(m, fs, { keepRoot: true, sides: ctx.sides(8), cap: 'round', section: a2 => 1 / (Math.abs(Math.cos(a2 + 0.785)) ** 4 + Math.abs(Math.sin(a2 + 0.785)) ** 4) ** 0.25, radius: t => sw * (1 - t * 0.55) * (1 + 0.5 * Math.exp(-t * 18)),
        paint: (t, a2, pp) => { const f = fs[Math.round(t * N)]; m.root(f.o, up, false).bind(0, ph).flex(A, t, ph).skin(0.4, 0.5).ink(h.woody ? pal.stemAt(clamp(0.1 + t * 0.6)) : lerp(pal.stemAt(0.5 + t * 0.3), pal.leafAt(0.4), 0.5), 0.6 + 0.4 * t).glow() } })
      const leafy = 1 - h.bare, nodes = Math.max(3, Math.round(h.nodes * (ctx.detail < 0.4 ? 0.6 : 1)))
      for (let j = 0; j < nodes; j++) {
        const t = (j + 0.6) / nodes * leafy * 0.95, f = fs[Math.round(t * N)], x = perp(f.y), z = cross(f.y, x)
        for (let k = 0; k < h.per; k++) {
          const b = j * (h.per === 2 ? Math.PI / 2 : 0.6) + k * TAU / h.per + si, rad = add(mul(x, Math.cos(b)), mul(z, Math.sin(b))), ld = norm(add(add(rad, mul(f.y, h.leaf === 'linear' ? 0.9 : 0.35)), [0, -0.1, 0])), size = H * h.leafLen * P.s * (1.05 - t * 0.5) * rng.range(0.8, 1.15)
          // Below the rim a leaf that would reach through the pot's wall is left off.
          const tip = mad(f.o, ld, size), tone = rng.range(-0.08, 0.1); if (tip[1] < S.rim + size * 0.1 && Math.hypot((tip[0] - P.c[0]) / S.sx, tip[2] - P.c[2]) > S.r * 0.92) continue
          m.bind(0, ph); hang(m, f.o, ld, onSide(f.o, size, A, t, ph), () => herbLeaf(ctx, m, frame(mad(f.o, rad, sw * 0.8), ld, cross(ld, up)), size, h, tone))
        }
      }
      if (rng.chance(h.bloom)) { const e = fs[N], Ls = H * 0.2 * P.s * (h.spike === 'dense' ? 1.2 : 1) * rng.range(0.8, 1.15); m.bind(0, ph); hang(m, e.o, e.y, onTip(e.o, Ls, A, ph, 0.5), () => spike(ctx, m, e.o, e.y, Ls, h, o, cap)) }
    }
  })
}
