// Tube sponges: clusters of open chimneys. Each wall is one surface up the outside, over a ruffled lip and down the inside
// to a floor that glows, so the light comes out of the mouths. Walls fold, ridge, net or knob; each mouth breathes out threads.
import { add, clamp, cross, curve, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { cells, fbm } from '../core/noise.js'
import { blend } from '../core/color.js'
import { FORMS, Grower } from '../core/skeleton.js'
import { STEMS } from './stems.js'
import { ORGANS } from './organs.js'
import { GROWTHS } from './growths.js'

const out = (a, tilt) => [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]

/** A cluster from one foot: chimneys of mixed heights leaning out a little, the tallest near the middle. */
FORMS.chimneyCluster = (rng, g) => {
  const G = new Grower(rng), H = g.height, n = clamp(Math.round(g.arms), 1, 9), a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const q = n === 1 ? 0 : Math.sqrt((i + 0.5) / n), a = a0 + i * GOLDEN, r = H * g.girth * rng.range(0.7, 1.15) * (1.1 - q * 0.35), L = H * (n === 1 ? 1 : rng.range(0.45, 1) * (1.05 - q * 0.45))
    G.limb([Math.cos(a) * q * r * 1.8 * Math.sqrt(n), 0, Math.sin(a) * q * r * 1.8 * Math.sqrt(n)], out(a, q * mix(0.1, 0.55, g.spread) + g.lean * 0.2), L, { r0: r * 0.85, r1: r * rng.range(1.0, 1.25), steps: 12, wander: g.wander * 0.4, rise: 0.25, flare: g.flare * 0.6, depth: 0 })
  }
  return G.done()
}

/** One or two leading tubes that bud side chimneys, which turn up and open on their own. */
FORMS.chimneyBranch = (rng, g) => {
  const G = new Grower(rng), H = g.height, r = H * g.girth * 0.85, n = rng.int(1, 2), a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const main = G.limb([i * r * 2, 0, 0], out(a0 + i * Math.PI, 0.15 + g.lean * 0.3), H * rng.range(0.75, 1), { r0: r, r1: r * 1.1, steps: 14, wander: g.wander * 0.5, rise: 0.2, flare: g.flare * 0.5 })
    for (let k = 0, m = rng.int(2, 2 + Math.round(g.arms * 0.5)); k < m; k++) {
      const f = G.at(main, rng.range(0.08, 0.6)), a = a0 + k * 2.4 + rng.range(-0.4, 0.4), side = norm(add(out(a, 1.3), [0, 0.2, 0]))
      G.limb(mad(f.p, side, f.r * 0.6), norm(add(side, [0, 0.6, 0])), H * rng.range(0.2, 0.45), { r0: f.r * rng.range(0.4, 0.6), r1: f.r * rng.range(0.5, 0.8), steps: 10, wander: g.wander * 0.6, rise: 0.25, depth: 1, from: f })
    }
  }
  return G.done()
}

/** A single wide barrel, thick-walled, with a few small vents round its foot. */
FORMS.barrel = (rng, g) => {
  const G = new Grower(rng), H = g.height, r = H * mix(0.24, 0.4, g.spread)
  G.limb([0, 0, 0], out(rng.range(0, TAU), g.lean * 0.15), H, { r0: r * 0.7, r1: r * rng.range(1.05, 1.3), steps: 14, wander: 0.05, flare: 0.3, swell: rng.range(0, 0.25) })
  for (let k = 0, m = rng.int(0, 3); k < m; k++) { const a = rng.range(0, TAU), L = H * rng.range(0.2, 0.35); G.limb([Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05], out(a, 0.3), L, { r0: r * 0.22, r1: r * 0.26, steps: 8, rise: 0.4, depth: 1 }) }
  return G.done()
}

/** The wall habit of one plant, shared by its stem and its mouths. */
export const chimneyHabit = ctx => ctx.once('chimney', q => ({
  wall: q.weighted({ folded: 3, ridged: 2, netted: 3, knobbed: 2 }), folds: q.int(7, 15), fold: q.range(0.1, 0.22), twist: q.range(-2, 2), rings: q.range(10, 22), spiral: q.chance(0.6) ? q.int(1, 3) : 0,
  ruffle: (ctx.g.ruffle ?? 0.5) * q.range(0.04, 0.14), waves: q.int(4, 9), flare: q.range(0.05, 0.3), wallT: q.range(0.1, 0.2), cell: q.range(2.6, 4.2), deep: q.range(0.6, 0.85), ph: q.range(0, 6),
}))

/** Radius multiplier of the outer wall at angle a, height t along the chimney, for a chimney of length L and radius r. */
function relief(o, a, t, L, r, inner) {
  const top = smooth(0.82, 1, t), foot = smooth(0, 0.12, t) * o.depth
  if (o.wall === 'folded') { const b = a * o.kf / 2 + o.twist * t + o.ph, c = o.split ? mix(Math.abs(Math.cos(b)), Math.abs(Math.cos(b * 2)), smooth(0.45, 0.7, t)) : Math.abs(Math.cos(b)); return 1 + o.fold * foot * (1 - top * 0.5) * (c ** 0.6 * 2 - 1) * (inner ? 0.8 : 1) }
  if (o.wall === 'ridged') { if (inner) return 1; const s = Math.sin(t * L / r * o.rings * 0.06 * TAU + a * o.spiral + 0.6 * Math.sin(a * 3 + t * 7)); return 1 + 0.08 * foot * (1 - top) * s }
  if (o.wall === 'netted') { if (inner) return 1; const k = o.cell * 2 / TAU, [f1, f2] = cells(Math.cos(a) * k + o.ph, t * L / (TAU * r) * o.cell * 2, Math.sin(a) * k); return 1 - Math.min(0.16 * foot, o.wallT * 0.55) * (1 - top) * smooth(0.03, 0.14, f2 - f1) } // never deeper than the wall
  if (inner) return 1
  const k = o.cell * 1.5 / TAU, [f1] = cells(Math.cos(a) * k + o.ph, t * L / (TAU * r) * o.cell * 1.5, Math.sin(a) * k); return 1 + 0.22 * foot * (1 - top) * smooth(0.45, 0.05, f1) ** 1.5
}

/**
 * Open chimneys along every limb: a closed foot, the outer wall, a lip that flares and ruffles, the inner wall and a glowing floor.
 * Light comes from inside: the inner wall glows more the deeper it goes.
 */
STEMS.chimney = (ctx, m, sk) => {
  const { pal, rng } = ctx, o = chimneyHabit(ctx), H = ctx.height, seed = rng.range(0, 99)
  m.skin(0.55, 0.35)
  for (const l of sk.limbs) {
    o.depth = clamp(l.nodes[l.nodes.length - 1].r / (H * 0.07), 0.8, 1.9) // wide chimneys carry deeper relief
    const pts = curve(l.nodes.map(n => [...n.p, n.r, n.flex, n.phase, n.t]), Math.max(8, Math.round((l.nodes.length - 1) * 2 * ctx.fine))), fs = frames(pts.map(p => p.slice(0, 3))), L = fs.length_, N = fs.length - 1
    const R = t => { const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return mix(pts[i][3], pts[i + 1][3], u) }
    const F = t => { const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, a = fs[i], b = fs[i + 1], x = norm(lerp(a.x, b.x, u)), y = norm(lerp(a.y, b.y, u)); return { o: lerp(a.o, b.o, u), x, y, z: cross(x, y) } } // rows between frames must not collapse
    const rEnd = R(1), w = rEnd * o.wallT, lipR = w * 0.5, cap = Math.max(6, Math.round(Math.sqrt(90000 * ctx.detail / sk.limbs.length / 3))), nu = Math.min(cap, o.wall === 'folded' ? Math.round(clamp(ctx.k(o.folds * 10, 12), 24, 120)) : ctx.k(Math.max(24, Math.min(80, Math.round(rEnd / H * 1000))), 12)), A = Math.max(4, Math.round(clamp(nu * L / (TAU * rEnd) * 0.75, Math.min(12, cap), Math.min(150, 110000 * ctx.detail / (sk.limbs.length * nu))))), B = ctx.k(7, 4), C = ctx.k(Math.max(8, Math.round(L / rEnd * 1.6)), 5), floor = l.depth ? 0.55 : 1 - o.deep
    // Profile rows: [t along the axis, radial offset in units of the local radius (or absolute for the lip), height offset, zone, z 0..1].
    const rows = [{ t: 0, k: 0, zone: -1, z: 0 }]
    for (let i = 0; i <= A; i++) rows.push({ t: i / A, k: 1, zone: 0, z: i / A })
    for (let i = 1; i < B; i++) { const b = i / B * Math.PI; rows.push({ t: 1, k: 1, lip: [Math.cos(b) * lipR - lipR, Math.sin(b) * lipR * 1.5], zone: 1, z: i / B }) }
    for (let i = 0; i <= C; i++) { const t = mix(1, floor, i / C); rows.push({ t, k: 1, inner: true, zone: 2, z: i / C }) }
    rows.push({ t: floor, k: 0, inner: true, zone: 3, z: 1, sink: w })
    o.kf = Math.max(3, Math.min(o.folds, Math.floor(nu / 5))); o.split = nu >= o.kf * 10 // folds the grid can carry, five columns each
    const nv = rows.length - 1
    const pos = (u, v) => {
      const q = rows[Math.round(v * nv)], a = u * TAU, f = F(q.t), r0 = R(q.t), up = smooth(0.8, 1, q.t), flare = 1 + o.flare * up * up
      let rad = q.k * r0 * flare * relief(o, a, q.t, L, r0, q.inner), lift = 0
      if (q.inner && q.k) rad -= w * relief(o, a, q.t, L, r0, true)
      if (q.lip) { rad += q.lip[0]; lift = q.lip[1] }
      lift += o.ruffle * rEnd * up ** 2 * (Math.sin(a * o.waves + o.ph) + 0.35 * Math.sin(a * (o.waves * 2 + 1) + o.ph * 2)) - (q.sink ?? 0)
      const c = Math.cos(a) * rad, s = Math.sin(a) * rad
      return [f.o[0] + f.x[0] * c + f.z[0] * s + f.y[0] * lift, f.o[1] + f.x[1] * c + f.z[1] * s + f.y[1] * lift, f.o[2] + f.x[2] * c + f.z[2] * s + f.y[2] * lift]
    }
    const at = (t, k) => { const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)); return mix(pts[i][k], pts[i + 1][k], f * 1 - i) }
    surface(m, nu, nv, pos, {
      loop: true, paint: (u, v, p) => {
        const q = rows[Math.round(v * nv)], a = u * TAU, T = at(q.t, 6), r0 = R(q.t), cloud = fbm(p[0] * 3 / H + seed, p[1] * 3 / H, p[2] * 3 / H, 2)
        m.bind(at(q.t, 4), at(q.t, 5)).flex(0)
        let c, ao = 1, g = 0
        if (q.zone <= 0) { const rel = relief(o, a, q.t, L, r0, false), groove = smooth(-0.02, 0.12, 1 - rel), crest = smooth(0.02, 0.15, rel - 1); c = blend(pal.stemAt(clamp(T * 0.8 + 0.1 + cloud * 0.15)), pal.top, smooth(0.6, 1, q.t) * 0.5 + crest * 0.4).map(x => x * (1 - groove * 0.35)); ao = ctx.ground(p) * (0.8 + 0.2 * (1 - groove)); if (o.wall === 'netted') g = groove * 0.12 * smooth(0.3, 0.9, q.t) }
        else if (q.zone === 1) c = blend(pal.rim, pal.tip, Math.sin(q.z * Math.PI) * 0.6)
        else { c = pal.discAt(clamp(1 - q.z * 0.9 + cloud * 0.2)); ao = 0.55 + 0.45 * (1 - q.z); g = smooth(0.15, 1, q.z) * 0.9 }
        m.ink(ctx.mark(c, p, T), ao).skin(q.zone >= 2 ? 0.75 : 0.55, q.zone === 1 ? 0.55 : 0.35).glow(q.zone >= 2 ? pal.glow : pal.glow2, g * ctx.lit)
      },
    })
  }
  m.at()
}

/** The mouth: a crowded rim of soft nubs round the lip, set from the same ruffle as the wall so they sit on it. */
ORGANS.osculum = (ctx, m, f, R, tip) => {
  const { pal, rng } = ctx, o = chimneyHabit(ctx), r = (tip?.r ?? R) * (1 + o.flare), w = (tip?.r ?? R) * o.wallT, n = ctx.count(Math.round(clamp(r / ctx.height * 2600, 50, 480))), size = clamp(w * 0.28, ctx.height * 0.003, ctx.height * 0.0105)
  m.skin(0.6, 0.55)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN * 3 + rng.range(-0.05, 0.05), b = rng.range(-0.6, 1.9), lift = o.ruffle * (tip?.r ?? R) * (Math.sin(a * o.waves + o.ph) + 0.35 * Math.sin(a * (o.waves * 2 + 1) + o.ph * 2)), side = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const nn = norm(add(mul(side, Math.cos(b)), mul(f.y, Math.sin(b)))), p = add(add(f.o, mul(side, r - w * 0.5)), add(mul(f.y, lift + w * 0.2), mul(nn, w * 0.4))), k = size * rng.range(0.7, 1.3), ph = rng.next()
    turned(m, p, norm(add(nn, mul(rng.dir(), 0.2))), k, PROFILES.nub, { sides: ctx.sides(5), paint: v => m.flex(k * 1.2, v, a / TAU + ph * 0.1).ink(pal.nubAt(0.35 + v * 0.65), 0.55 + 0.45 * v).glow(pal.glow2, v > 0.75 ? 0.5 * ctx.lit : 0) })
  }
  m.flex(0)
}

/** Breath: fine threads let out of each mouth, rising, then carried off by the current like smoke. */
GROWTHS.exhale = (ctx, m, sk) => {
  const { pal, rng } = ctx, H = ctx.height, per = Math.max(4, Math.round((ctx.g.tendrils ?? 10) * 1.4))
  m.at()
  for (const t of sk.tips) {
    const n = Math.max(2, Math.round(per * clamp(t.r / (H * 0.08), 0.4, 1.6) * Math.min(1, ctx.detail * 2)))
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, TAU), rr = Math.sqrt(rng.next()) * t.r * 0.6, x = perp(t.dir), side = add(mul(x, Math.cos(a)), mul(cross(t.dir, x), Math.sin(a))), L = H * (ctx.g.tendrilLength ?? 1) * rng.range(0.25, 0.6), N = ctx.k(16, 6), pts = [], q = rng.range(0, 6)
      let p = add(mad(t.p, t.dir, -t.r * 0.4), mul(side, rr)), d = norm(add(t.dir, mul(side, 0.15)))
      for (let j = 0; j <= N; j++) { pts.push(p); p = mad(p, d, L / N); d = norm(add(steer(d, norm(add(ctx.drift, [0, 0.5, 0])), 2.2 / N * (0.3 + j / N)), mul([Math.cos(q + j * 0.8), 0.2, Math.sin(q + j * 0.6)], 0.06))) }
      m.bind(t.flex, t.phase)
      tube(m, pts, { sides: ctx.sides(5), radius: s => H * 0.0042 * (1.15 - 0.75 * s + 0.5 * Math.exp(-((s - 0.95) ** 2) * 400)), cap: 'point', paint: s => m.flex(L * 0.5, s, q / 6).skin(0.8, 0.45).ink(pal.threadAt(0.2 + s * 0.8), 0.7 + 0.3 * s).glow(pal.glow2, (s > 0.9 ? 0.8 : 0.03 + 0.08 * s) * ctx.lit) })
    }
  }
}
