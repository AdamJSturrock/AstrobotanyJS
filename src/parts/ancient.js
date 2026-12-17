// Anatomy of team ancient: shields, antlers, diamond bark, spore cones, liverwort parasols, quilted pads, forked whorls, carpet flora, ruin hosts and resurrection rosettes.
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { implicit, smax, smin } from '../core/implicit.js'
import { STEMS } from './stems.js'
import { ORGANS } from './organs.js'

/** Project a point onto an implicit surface f(x, y, z) = 0; returns { p, n } with unit normal. */
export function sdfPull(f, R) {
  const e = Math.max(1e-4, R * 0.012)
  const grad = p => {
    const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]
    return len(g) > 1e-8 ? norm(g) : [0, 1, 0]
  }
  return p => {
    let q = p, n = [0, 1, 0]
    for (let i = 0; i < 5; i++) {
      n = grad(q)
      const d = clamp(f(q[0], q[1], q[2]), -R * 0.6, R * 0.6)
      q = mad(q, n, -d * 0.85)
    }
    return { p: q, n: grad(q) }
  }
}

/** Render a stone or deadwood host cleanly clipped at y = 0 (or floating when cut = false). */
export function renderHost(ctx, m, S, { cell, o = 0, wood = false, cut = true, strata = 0 } = {}) {
  const { pal, height: H } = ctx, dull = ctx.once('hostTint', r => r.range(0.35, 0.85))
  implicit(m.at(), {
    min: S.min, max: S.max, cell,
    near: (x, y, z, R) => {
      const d0 = cut ? Math.max(S.f(x, y, z), -y) : S.f(x, y, z)
      return d0 < R * 1.9 ? (X, Y, Z) => cut ? Math.max(S.f(X, Y, Z), -Y) : S.f(X, Y, Z) : null
    },
    write(x, y, z, nx, ny) {
      const n = wood ? fbm(x / H * 14 + o, y / H * 3.5, z / H * 14, 3) : fbm(x / H * 7 + o, y / H * (7 + strata * 12), z / H * 7, 4)
      const band = strata ? Math.sin(y / H * 26 + n * 4) * 0.04 * strata : 0
      const k = clamp(0.11 + 0.12 * (n + 0.5) + 0.045 * ny + band, 0.04, 0.34)
      const raw = wood ? [k * 1.15, k * 0.92, k * 0.74] : [k * 1.05, k * 1.01, k * 0.94]
      const c = raw.map((v, i) => mix(v, pal.base[i] * 0.85 + k * 0.35, 0.24 * dull))
      const ao = (0.5 + 0.5 * smooth(-0.8, 0.6, ny)) * (cut ? ctx.ground([x, y, z]) : 1)
      m.root([x, y, z], [0, 1, 0], false).bind(0, 0).flex(0).glow().skin(0.03, wood ? 0.14 : 0.18).ink(c, ao)
    },
  })
  m.at()
}

// ============================================================================
// HORNFERN: dead snag / floating stone hosts, clasping shields, forked antlers
// ============================================================================

/** Hosts for staghorn ferns: dead snag, mossy pillar, hovering sky-stone, or bowed branch. */
export function hornHost(H, rng, kind) {
  const o = rng.range(0, 80), sgn = rng.sign()
  if (kind === 'float') {
    const cy = H * 0.66, R = H * rng.range(0.19, 0.25), sx = rng.range(0.9, 1.25), sy = rng.range(0.68, 0.95), sz = rng.range(0.8, 1.1)
    const f = (x, y, z) => {
      const q = (Math.hypot(x / sx, (y - cy) / sy, z / sz) - R) * 0.72
      const pit = smooth(0.15, 0.55, noise(x / R * 4.5 + o, y / R * 4.5, z / R * 4.5)) * R * 0.08
      return q + fbm(x / R * 2.5 + o, y / R * 2.5, z / R * 2.5, 4) * R * 0.18 + pit
    }
    const pull = sdfPull(f, R)
    return {
      f, pull, floating: true, wood: false, cut: false, R,
      min: [-R * sx * 1.45, Math.max(0.05 * H, cy - R * sy * 1.45), -R * sz * 1.45],
      max: [R * sx * 1.45, cy + R * sy * 1.45, R * sz * 1.45],
      seats: [
        { p: pull([R * sx * 0.85, cy + R * 0.06, R * 0.25]).p, d: norm([0.9, 0.15, 0.3]), r: R * 1.05 },
        { p: pull([-R * sx * 0.8, cy + R * 0.12, -R * 0.25]).p, d: norm([-0.85, 0.25, -0.3]), r: R * 0.78 },
      ],
      center: [0, cy, 0],
    }
  }
  if (kind === 'arch') {
    const pts = curve([[sgn * -H * 0.22, 0, 0], [sgn * -H * 0.18, H * 0.36, H * 0.03], [0, H * 0.68, -H * 0.02], [sgn * H * 0.28, H * 0.84, H * 0.04], [sgn * H * 0.44, H * 0.8, H * 0.02]], 10)
    const r0 = H * 0.075, segs = []
    for (let i = 1; i < pts.length; i++) segs.push({ a: pts[i - 1], b: pts[i], d: sub(pts[i], pts[i - 1]), r0: mix(r0 * 1.3, r0 * 0.48, (i - 1) / (pts.length - 1)), r1: mix(r0 * 1.3, r0 * 0.48, i / (pts.length - 1)) })
    const f = (x, y, z) => {
      let d = 1e3
      for (const s of segs) {
        const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], l2 = dot(s.d, s.d) || 1e-6, t = clamp((px * s.d[0] + py * s.d[1] + pz * s.d[2]) / l2)
        const e = Math.hypot(px - s.d[0] * t, py - s.d[1] * t, pz - s.d[2] * t) - mix(s.r0, s.r1, t)
        d = d > 900 ? e : smin(d, e, r0 * 0.45)
      }
      return d + fbm(x / H * 10 + o, y / H * 5, z / H * 10, 3) * H * 0.016
    }
    const pull = sdfPull(f, H * 0.12), elbow = pts[6]
    return {
      f, pull, floating: false, wood: true, cut: true, R: r0 * 2.2,
      min: [-H * 0.56, 0, -H * 0.22], max: [H * 0.56, H * 0.98, H * 0.22],
      seats: [{ p: pull(add(elbow, [0, r0 * 0.3, r0 * 1.1])).p, d: norm([sgn * 0.25, 0.2, 0.95]), r: H * 0.17 }],
      center: elbow,
    }
  }
  // 'snag' or 'pillar': weathered trunk rising from ground with subtle lean and bark flutes.
  const tall = kind === 'pillar' ? 0.94 : 0.86, R = H * (kind === 'pillar' ? 0.095 : 0.082), lean = rng.range(-0.14, 0.14)
  const f = (x, y, z) => {
    const t = clamp(y / H), cx = lean * H * t * t + Math.sin(t * 4.5 + o) * H * 0.03, cz = Math.cos(t * 3.8 + o) * H * 0.025
    const a = Math.atan2(z - cz, x - cx), rad = R * (1.12 - t * 0.42 + 0.85 * Math.exp(-t * 14)) * (1 + 0.1 * Math.sin(a * 7 + t * 4))
    const top = H * (tall + 0.05 * Math.sin(a * 3 + o))
    return smax(Math.hypot(x - cx, z - cz) - rad, y - top, H * 0.025) + fbm(x / H * 9 + o, y / H * 4, z / H * 9, 3) * H * 0.018
  }
  const pull = sdfPull(f, R * 1.4), a0 = rng.range(-0.6, 0.6)
  const mk = (yFrac, ang, sc) => {
    const q = pull([Math.cos(ang) * R * 1.3, H * yFrac, Math.sin(ang) * R * 1.3])
    return { p: q.p, d: norm(add(q.n, [0, 0.18, 0])), r: H * sc }
  }
  const seats = kind === 'pillar' ? [mk(0.74, a0, 0.155), mk(0.46, a0 + 2.3, 0.125)] : [mk(0.64, a0, 0.175)]
  return { f, pull, floating: false, wood: true, cut: true, R, min: [-H * 0.34, 0, -H * 0.32], max: [H * 0.34, H * 1.02, H * 0.32], seats, center: [0, H * 0.62, 0] }
}

/** Clasping basal shield frond hugging a trunk or stone, with scalloped upper crown and branching lit veins. */
export function shieldFrond(ctx, m, f, R, { age = 0.5, lobes = 5, cup = 0.48, phase = 0 } = {}) {
  const { pal } = ctx, seed = phase * 37
  m.at(f, R).bind(0.06, phase)
  // u = angle round fan (-1..1), v = radial out from bud (0..1); wraps backward (-z) to clasp host.
  surface(m, ctx.k(24, 10), ctx.k(16, 7), (u, v) => {
    const s = (u - 0.5) * 2, ang = s * Math.PI * 0.88
    const top = smooth(-0.2, 0.7, Math.cos(ang))
    const crown = 1 + top * (0.28 + 0.14 * Math.sin(s * lobes * Math.PI) ** 2) * smooth(0.35, 1, v)
    const r = (0.06 + v * 0.94) * crown * (0.82 + 0.18 * Math.cos(ang))
    const x = Math.sin(ang) * r, y = Math.cos(ang) * r * 0.95 + 0.18 * v
    const wrap = -cup * (x * x + Math.max(0, -y) * 0.4) + top * smooth(0.65, 1, v) * 0.22
    const ridge = Math.sin(v * 22 + seed) * 0.018 * v + Math.abs(Math.cos(ang * lobes * 1.5)) ** 10 * 0.025 * Math.sin(Math.PI * v)
    return [x, y, wrap + ridge + 0.08 * (1 - v)]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const s = (u - 0.5) * 2, ang = s * Math.PI * 0.88, rim = smooth(0.84, 1, v)
      const vein = Math.abs(Math.cos(ang * lobes * 1.5 + Math.sin(v * 7) * 0.25)) ** 16 * smooth(0.08, 0.5, v)
      const net = Math.abs(Math.sin(v * 20 + Math.cos(ang * 9) * 1.5)) ** 14 * smooth(0.25, 0.9, v)
      const base = age > 0.65 ? pal.stemAt(clamp(0.22 + v * 0.45)) : pal.leafAt(clamp(0.18 + v * 0.72 - age * 0.25))
      const c = base.map((x, i) => mix(x, pal.rim[i], clamp(rim * 0.7 + vein * 0.4)))
      const lit = (rim * 0.65 * smooth(-0.1, 0.6, Math.cos(ang)) + vein * 0.45 + net * 0.18) * (1 - age * 0.55)
      m.flex(0.04, v, phase).skin(age > 0.65 ? 0.3 : 0.72, 0.26).ink(ctx.mark(c, m.world(p), v), 0.52 + 0.48 * v).glow(pal.glow, clamp(lit) * ctx.lit)
    },
  })
  m.at()
}

/** Fleshy felted staghorn antler frond that pours outward and forks dichotomously 2-3 times, lit along its edges and spore-tips. */
export function antlerFrond(ctx, m, rootP, dir, sideHint, L, W, { depth = 2, droop = 0.7, spread = 0.55, phase = 0, curl = 0.4, felt = 1 } = {}) {
  const { rng, pal } = ctx
  const drawBlade = (p0, d0, side0, lenSeg, w0, w1, along0, along1, level) => {
    const N = ctx.k(level ? 10 : 14, 5), nu = ctx.k(10, 5), pts = []
    let p = p0, d = norm(d0), side = norm(sub(side0, mul(d, dot(side0, d))))
    if (len(side) < 1e-5) side = perp(d)
    const twist = rng.range(-0.45, 0.45) * (level + 1) * 0.5
    for (let i = 0; i <= N; i++) {
      const t = i / N
      const s = norm(rotate(side, d, twist * t)), up = cross(s, d)
      pts.push({ p, d, s, up, t })
      p = mad(p, d, lenSeg / N)
      if (p[1] < ctx.height * 0.04) { p = [p[0], ctx.height * 0.04, p[2]]; d = norm([d[0], Math.max(0.15, d[1]), d[2]]) }
      const pullDown = droop * (0.45 + t * 0.9) + (level ? 0.25 : 0)
      d = norm(add(steer(d, norm([d[0] * 0.6, -1, d[2] * 0.6]), pullDown / N * 1.5), add(mul(up, curl * 0.35 * t / N), mul(rng.dir(), 0.06 / N))))
      side = norm(sub(side, mul(d, dot(side, d))))
      if (len(side) < 1e-5) side = perp(d)
    }
    const isTip = level >= depth, forks = isTip ? 0 : 2
    m.at().root(rootP, [0, 1, 0], true); m.held = true
    surface(m, nu, N, (u, v) => {
      const q = pts[Math.round(v * N)], x = (u - 0.5) * 2, ax = Math.abs(x)
      const flare = !isTip ? smooth(0.62, 1, v) * 0.55 : 0
      const taper = isTip ? Math.sqrt(Math.max(0.002, 1 - smooth(0.72, 1, v) ** 2.2)) : 1
      const w = mix(w0, w1, v) * (1 + flare) * taper
      const cup = (ax * ax * 0.22 - Math.exp(-x * x * 16) * 0.16) * w
      const ruff = Math.sin(v * 14 + phase * 12) * 0.06 * w * ax * ax
      return add(q.p, add(mul(q.s, x * w), mul(q.up, cup + ruff)))
    }, {
      thin: true,
      paint: (u, v, p) => {
        const x = Math.abs((u - 0.5) * 2), al = mix(along0, along1, v)
        const edge = smooth(0.74, 1, x), mid = 1 - smooth(0, 0.18, x), sporePad = isTip ? smooth(0.55, 0.96, v) * (1 - x * 0.4) : 0
        const base = pal.leafAt(clamp(0.15 + al * 0.72))
        const c = base.map((q, i) => mix(mix(q, pal.rim[i], edge * 0.75 + mid * 0.22), pal.tip[i], sporePad * 0.45))
        const glowAmt = clamp(edge * 0.85 + mid * 0.28 + sporePad * 0.75) * ctx.lit
        m.bind(0.08, phase).flex(L * 0.28, al, phase).skin(0.78, 0.22, 0.08).ink(ctx.mark(c, p, al), 0.58 + 0.42 * al).glow(sporePad > 0.45 ? pal.glow2 : pal.glow, glowAmt)
      },
    })
    // Velvety glowing felt cilia lining the antler edges.
    if (felt > 0.25 && ctx.detail > 0.25) {
      const k = ctx.count(isTip ? 10 : 7)
      for (let i = 1; i < k; i++) {
        const v = i / k, q = pts[Math.min(N, Math.round(v * N))], al = mix(along0, along1, v)
        const w = mix(w0, w1, v) * (isTip ? Math.sqrt(Math.max(0.05, 1 - smooth(0.72, 1, v) ** 2)) : 1 + smooth(0.62, 1, v) * 0.5)
        for (const sg of [-1, 1]) {
          const ep = add(q.p, add(mul(q.s, sg * w * 0.96), mul(q.up, w * 0.2))), ed = norm(add(mul(q.s, sg * 0.85), add(mul(q.d, 0.45), mul(q.up, 0.25))))
          turned(m, ep, ed, w * 0.085, [[0.8, 0], [0.55, 2.2], [0, 4.5]], { sides: 3, paint: t => m.bind(0.08, phase).flex(L * 0.28, al, phase).skin(0.85, 0.2).ink(pal.rim, 0.85).glow(pal.glow, (0.35 + t * 0.55) * ctx.lit) })
        }
      }
    }
    m.held = false
    if (forks) {
      const end = pts[N], splitA = mix(0.28, 0.62, spread) * rng.range(0.82, 1.18)
      for (let k = 0; k < 2; k++) {
        const sg = k === 0 ? -1 : 1, ang = sg * splitA
        const childD = norm(add(mul(end.d, Math.cos(ang)), add(mul(end.s, Math.sin(ang)), mul(end.up, rng.range(-0.12, 0.14)))))
        const startP = add(end.p, mul(end.s, sg * w1 * 0.46))
        drawBlade(startP, childD, end.s, lenSeg * rng.range(0.62, 0.82), w1 * 0.72, w1 * (level + 1 >= depth ? 0.52 : 0.68), along1, Math.min(1, along1 + (1 - along1) * (level + 1 >= depth ? 1 : 0.55)), level + 1)
      }
    }
  }
  drawBlade(rootP, dir, sideHint, L * 0.48, W * 0.62, W, 0, 0.44, 0)
  m.at()
}

// ============================================================================
// CLUBTOWER: diamond-scarred bark poles, stigmarian roots, microphylls, cones
// ============================================================================

/** Tube sculpted with spiral coal-age diamond leaf-cushion scars and recessed lit vascular eyes. */
export function diamondTube(ctx, m, limb, { sides = 28, dense = 4, pitch = 1.35, scaleCount = 12, glowScars = 0.55, cap = true } = {}) {
  const { pal } = ctx
  const pts = curve(limb.nodes.map(n => [...n.p, n.r, n.flex, n.phase, n.t]), Math.max(8, Math.round((limb.nodes.length - 1) * dense * ctx.fine)))
  const path = pts.map(p => p.slice(0, 3)), fs = frames(path)
  if (cap) {
    const e = fs[fs.length - 1], eq = pts[pts.length - 1], er = Math.max(1e-4, eq[3])
    for (const [dk, rk] of [[0.55, 0.8], [0.92, 0.38], [1, 0]]) {
      const o = mad(e.o, e.y, er * dk)
      fs.push({ ...e, o, t: 1 })
      pts.push([o[0], o[1], o[2], er * rk, eq[4], eq[5], eq[6]])
    }
  }
  const nv = fs.length - 1, nu = ctx.sides(sides)
  const totalL = fs.length_ || 1, rMid = Math.max(0.02, pts[nv >> 1][3] || 0.1)
  const rings = Math.max(8, Math.round(totalL / (rMid * TAU / scaleCount * pitch)))
  m.at(); const up = limb.dir ?? [0, 1, 0]
  surface(m, nu, nv, (u, v) => {
    const j = Math.round(v * nv), f = fs[j], q = pts[j], a = u * TAU, r0 = Math.max(0, q[3])
    const p1 = u * scaleCount + v * rings, p2 = u * scaleCount - v * rings
    const fp = p1 - Math.floor(p1), fq = p2 - Math.floor(p2)
    const bolster = Math.max(0, Math.sin(Math.PI * fp) * Math.sin(Math.PI * fq)) ** 0.62
    const cx = fp - 0.5, cy = fq - 0.5, scar = Math.exp(-(cx * cx + cy * cy) * 26)
    const r = r0 * (0.93 + 0.13 * bolster - 0.045 * scar)
    return add(f.o, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)))
  }, {
    loop: true,
    paint: (u, v, p) => {
      const j = Math.round(v * nv), q = pts[j], T = q[6]
      const p1 = u * scaleCount + v * rings, p2 = u * scaleCount - v * rings
      const fp = p1 - Math.floor(p1), fq = p2 - Math.floor(p2)
      const bolster = Math.max(0, Math.sin(Math.PI * fp) * Math.sin(Math.PI * fq)) ** 0.65
      const cx = fp - 0.5, cy = fq - 0.5, scar = Math.exp(-(cx * cx + cy * cy) * 32)
      const groove = 1 - smooth(0.05, 0.34, bolster)
      const base = pal.stemAt(clamp(T * 1.05))
      const c = base.map((x, i) => mix(x * (0.58 + 0.48 * bolster), pal.rim[i], scar * 0.72) * (1 - groove * 0.42))
      const lit = scar * glowScars * (0.28 + 0.72 * smooth(0.25, 0.92, T))
      m.root([q[0], q[1], q[2]], up, false).bind(q[4], q[5]).flex(0).skin(0.2, 0.32).ink(ctx.mark(c, p, T), ctx.ground(p) * (0.65 + 0.35 * bolster)).glow(pal.glow, lit * ctx.lit)
    },
  })
  m.at()
}

/** Register diamond-scarred bark in STEMS so crossed species can inherit it. */
STEMS.diamond = (ctx, m, sk) => {
  const n = ctx.rng.int(9, 15)
  for (const l of sk.limbs) diamondTube(ctx, m, l, { sides: l.depth ? 14 : 28, dense: l.depth ? 3 : 5, scaleCount: l.depth ? Math.max(6, n >> 1) : n })
}

/** Giant overlapping-scale coal-age spore cone (strobilus) with glowing spore-chambers peeking between rows. */
export function strobilus(ctx, m, f, R, { hang = true, length = 3.2, phase = 0 } = {}) {
  const { pal, rng } = ctx
  const fr = hang ? frame(f.o, norm(add([0, -1, 0], mul(f.y, 0.2))), f.x) : f
  m.at(fr, R)
  // Glowing inner spore-core cylinder seen between every imbricate bract scale.
  surface(m, ctx.k(16, 8), ctx.k(14, 6), (u, v) => {
    const a = u * TAU, r = Math.sin(Math.PI * v) ** 0.55 * 0.62 * (1 - v * 0.18)
    return [Math.cos(a) * r, v * length, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v) => m.flex(length * 0.08, v, phase).skin(0.75, 0.7).ink(pal.throat, 0.7 + 0.3 * v).glow(pal.glow2, (0.45 + 0.5 * Math.sin(Math.PI * v)) * ctx.lit),
  })
  // Spiral phyllotactic overlapping bract-scales wrapping the cone.
  const rows = ctx.count(hang ? 68 : 54) + 14
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows, a = i * GOLDEN, rCore = Math.sin(Math.PI * (0.06 + t * 0.9)) ** 0.55 * 0.58 * (1 - t * 0.18)
    const sc = (0.3 + 0.24 * Math.sin(Math.PI * t)) * (1 - t * 0.25)
    const p = [Math.cos(a) * rCore, t * length, Math.sin(a) * rCore]
    const out = norm([Math.cos(a) * 0.78, 0.62 - t * 0.15, Math.sin(a) * 0.78])
    turned(m, p, out, sc, [[0.65, 0], [0.95, 0.55], [0.75, 1.15], [0.28, 1.75], [0, 2.2]], {
      sides: 4, section: ang => 0.45 + 0.75 * Math.abs(Math.cos(ang)),
      paint: v => {
        const c = pal.backAt(clamp(0.18 + t * 0.45 + v * 0.42))
        m.flex(length * 0.08, t, phase + a / TAU * 0.1).skin(0.35, 0.48).ink(c, 0.45 + 0.55 * v).glow(v > 0.7 ? pal.glow : pal.glow2, (v > 0.75 ? 0.55 : (1 - v) * 0.35) * ctx.lit)
      },
    })
  }
  // Glowing spore-drop tassel at cone tip.
  for (let k = 0; k < 3; k++) {
    const a = k * TAU / 3 + rng.next()
    turned(m, [Math.cos(a) * 0.12, length * 0.97, Math.sin(a) * 0.12], norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), 0.11 * (1 - k * 0.12), PROFILES.drop, {
      sides: ctx.sides(6), paint: v => m.flex(length * 0.12, 1, phase).skin(0.8, 0.9).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit),
    })
  }
  m.at()
}

ORGANS.strobilus = (ctx, m, f, R) => strobilus(ctx, m, f, R * 0.52, { hang: ctx.rng.chance(0.65), length: ctx.rng.range(2.6, 3.8), phase: ctx.rng.next() })

/** Dense spiral plume of keeled linear grass-like microphyll leaves clothing a clubtower twig. */
export function clubTuft(ctx, m, limb, { leafLen, leafWidth, density = 1, from = 0.25 } = {}) {
  const { pal, rng } = ctx, fs = frames(limb.nodes.map(n => n.p))
  const n = ctx.count(Math.round(34 * density)) + 8, nv = ctx.detail > 0.3 ? 4 : 2
  m.at()
  for (let i = 0; i < n; i++) {
    const s = mix(from, 1, i / (n - 1)), fIdx = s * (fs.length - 1), j = Math.min(fs.length - 2, Math.floor(fIdx)), u = fIdx - j
    const nA = limb.nodes[j], nB = limb.nodes[j + 1], f = fs[j]
    const o = add(fs[j].o, mul(sub(fs[j + 1].o, fs[j].o), u)), r = mix(nA.r, nB.r, u)
    const flex = mix(nA.flex, nB.flex, u), ph = mix(nA.phase, nB.phase, u)
    const a = i * GOLDEN, out = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const p0 = mad(o, out, r * 0.85), tilt = mix(0.82, 0.24, smooth(0.55, 1, s))
    const d0 = norm(add(mul(f.y, Math.cos(tilt)), mul(out, Math.sin(tilt))))
    const bladeL = leafLen * mix(1.05, 0.62, s) * rng.range(0.82, 1.18), bladeW = leafWidth * mix(1, 0.65, s)
    const side = norm(cross(d0, out)); if (len(side) < 1e-5) continue
    const arch = cross(side, d0), droop = rng.range(0.28, 0.65) * (1 - s * 0.45)
    m.root(p0, d0, true); m.held = true; m.bind(flex, ph)
    surface(m, 2, nv, (uu, vv) => {
      const x = (uu - 0.5) * 2, w = bladeW * (1 - vv ** 1.4) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.1 + vv * 0.9)))
      const bend = vv * vv * bladeL * droop, keel = (1 - Math.abs(x)) * bladeW * 0.38
      return add(add(p0, mul(d0, vv * bladeL)), add(mul(side, x * w), mul(arch, -bend + keel)))
    }, {
      thin: true,
      paint: (uu, vv) => {
        const c = pal.leafAt(clamp(0.18 + vv * 0.78)), keel = 1 - Math.abs((uu - 0.5) * 2)
        m.flex(bladeL * 0.25, vv, a / TAU).skin(0.68, 0.42).ink(c, 0.55 + 0.45 * vv).glow(pal.glow, (vv ** 3 * 0.65 + keel * smooth(0.5, 1, vv) * 0.35) * ctx.lit)
      },
    })
  }
  m.held = false; m.at()
}

/** Dichotomously forking horizontal coal-age Stigmaria roots studded with glowing rootlets. */
export function stigmariaRoots(ctx, m, baseR, H) {
  const { rng, pal } = ctx, n = rng.int(4, 6), reach = H * rng.range(0.14, 0.24)
  const grow = (p0, a, L, r, level, s0, ph) => {
    const N = ctx.k(10, 5), pts = []
    let p = p0, ang = a
    for (let i = 0; i <= N; i++) {
      const t = i / N, rad = mix(r, r * (level ? 0.22 : 0.62), t)
      const y = level === 0 ? Math.max(rad * 0.35, (1 - t) ** 1.8 * baseR * 1.15 + rad * 0.45) : Math.max(rad * 0.25, rad * 0.55 * (1 - t * 0.4))
      pts.push([p[0], y, p[2]])
      ang += rng.range(-0.14, 0.14)
      p = [p[0] + Math.cos(ang) * L / N, y, p[2] + Math.sin(ang) * L / N]
    }
    const s1 = Math.min(1, s0 + [0.4, 0.35, 0.25][level])
    m.at().root(pts[0], [0, 1, 0], false); m.held = true
    tube(m, pts, {
      keepRoot: true, sides: ctx.sides(level ? 7 : 11), cap: level ? 'point' : 'round',
      radius: t => mix(r, r * (level ? 0.18 : 0.65), t) * (1 + 0.08 * Math.sin(t * 28)),
      paint: (t, _, wp) => { const s = mix(s0, s1, t), c = pts[Math.min(N, Math.round(t * N))]; m.root(c, [0, 1, 0], false).bind(0, ph).flex(0, s, ph).skin(0.22, 0.36).ink(ctx.mark(pal.stemAt(0.06 + s * 0.42), wp, s), 0.5 + 0.5 * smooth(0, baseR * 0.5, wp[1])).glow(pal.glow, smooth(0.65, 1, s) * 0.35 * ctx.lit) },
    })
    m.held = false
    if (level < 2) {
      const end = pts[N]
      for (const sg of [-1, 1]) grow(end, ang + sg * rng.range(0.38, 0.62), L * rng.range(0.65, 0.85), r * 0.62, level + 1, s1, ph + sg * 0.07)
    }
  }
  const a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU + rng.range(-0.2, 0.2)
    grow([Math.cos(a) * baseR * 0.55, baseR * 0.9, Math.sin(a) * baseR * 0.55], a, reach * 0.55 * rng.range(0.85, 1.15), baseR * 0.48, 0, 0, i / n)
  }
}

// ============================================================================
// UMBRELLAWORT: dichotomous ground ribbons, palm-tree parasols, gem cups
// ============================================================================

/** Thick pillowed ground-hugging liverwort ribbon with midrib groove, air-pore quilting and wavy translucent edges. */
export function thallusRibbon(ctx, m, pts, W0, W1, T, { phase = 0, s0 = 0, s1 = 1 } = {}) {
  const { pal } = ctx, fs = frames(pts), nv = fs.length - 1, nu = ctx.k(16, 8)
  m.at().root(pts[0], [0, 1, 0], true); m.held = true
  surface(m, nu, nv, (u, v) => {
    const j = Math.round(v * nv), f = fs[j], a = u * TAU, cx = Math.cos(a), sy = Math.sin(a)
    const notch = 1 - 0.16 * smooth(0.82, 1, v) * Math.exp(-cx * cx * 12)
    const endCap = Math.sin(Math.PI * v) ** 0.28
    const w = mix(W0, W1, v) * endCap * (1 + 0.14 * Math.sin(v * 18 + phase * 9))
    const thick = T * endCap * (0.65 + 0.35 * (1 - cx * cx)) * notch
    const up = [0, 1, 0], side = cross(f.y, up)
    const s = len(side) > 1e-4 ? norm(side) : f.x
    const groove = sy > 0 ? -0.32 * thick * Math.exp(-cx * cx * 14) : 0
    const waveEdge = Math.abs(cx) ** 2.2 * Math.sin(v * 20 + phase * 11) * T * 0.45
    const xPos = cx * w, yPos = Math.max(0.002, f.o[1] + (sy * 0.5 + 0.5) * thick + groove + waveEdge)
    return [f.o[0] + s[0] * xPos, yPos, f.o[2] + s[2] * xPos]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU, cx = Math.cos(a), top = Math.sin(a) > 0, al = mix(s0, s1, v)
      const ax = Math.abs(cx), mid = top ? Math.exp(-cx * cx * 18) : 0, edge = smooth(0.75, 1, ax)
      const [f1, f2] = cells(p[0] / W1 * 3.8 + phase * 9, p[1] * 6, p[2] / W1 * 3.8)
      const pore = top ? smooth(0.24, 0.08, f1) * (1 - mid) * (1 - edge) : 0
      const rimCell = top ? smooth(0.18, 0.02, f2 - f1) * 0.35 : 0
      const base = pal.leafAt(clamp(0.16 + al * 0.58 + ax * 0.24))
      const c = base.map((x, i) => mix(x * (top ? 1 - rimCell * 0.35 : 0.48), pal.rim[i], edge * 0.55 + pore * 0.45))
      const lit = (mid * 0.42 + edge * 0.55 + pore * 0.6) * (top ? 1 : 0.1)
      m.bind(0.04, phase).flex(T * 0.5, al, phase).skin(0.68, 0.52).ink(ctx.mark(c, p, al), top ? 0.65 + 0.35 * ax : 0.35).glow(pore > 0.35 ? pal.glow2 : pal.glow, clamp(lit) * ctx.lit)
    },
  })
  m.held = false; m.at()
}

/** Liverwort palm-tree parasol: fluted stalk topped by either arched finger-rays with hanging spore curtains or a scalloped dish. */
export function wortParasol(ctx, m, baseP, tiltDir, stalkH, headR, { style = 'palm', rays = 9, phase = 0 } = {}) {
  const { pal, rng } = ctx, N = ctx.k(16, 7), rStalk = headR * 0.115
  const pts = []
  let p = baseP, d = norm(add([0, 1, 0], mul(tiltDir, 0.25)))
  for (let i = 0; i <= N; i++) {
    const t = i / N; pts.push(p); p = mad(p, d, stalkH / N)
    d = norm(steer(d, [0, 1, 0], 0.8 / N))
  }
  const top = pts[N], up = norm(sub(top, pts[N - 1]))
  m.at().root(baseP, [0, 1, 0], true); m.held = true
  // Fluted stalk with fuzzy basal sheath (stem pivot on axis so parasol stays locked across seasons).
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(12), cap: 'round',
    radius: t => rStalk * (1.1 - t * 0.28 + 0.7 * Math.exp(-t * 14) + 0.35 * smooth(0.86, 1, t)),
    section: a => 1 + 0.14 * Math.cos(a * 6),
    paint: (t, a, wp) => { const c = pts[Math.min(N, Math.round(t * N))]; m.root(c, up, false).bind(0.12, phase).flex(stalkH * 0.14, t, phase).skin(0.55, 0.42).ink(ctx.mark(pal.stemAt(0.2 + t * 0.72), wp, t), 0.55 + 0.45 * t).glow(pal.glow, (Math.max(0, Math.cos(a * 6)) ** 6 * 0.35 + smooth(0.82, 1, t) * 0.3) * ctx.lit) },
  })
  const f = frame(top, up); m.at(f, headR).bind(0.12, phase)
  // Central sculpted hub dome.
  surface(m, ctx.k(20, 10), ctx.k(8, 4), (u, v) => {
    const a = u * TAU, b = v * Math.PI * 0.5, r = Math.max(0, Math.cos(b)) * (0.38 + 0.06 * Math.cos(a * rays))
    return [Math.cos(a) * r, -0.05 + Math.sin(b) * 0.28, Math.sin(a) * r]
  }, {
    loop: true,
    paint: (u, v) => m.flex(stalkH * 0.14 / headR, 1, phase).skin(0.65, 0.55).ink(pal.discAt(0.25 + v * 0.65), 0.65 + 0.35 * v).glow(pal.glow, (1 - v) * 0.45 * ctx.lit),
  })
  if (style === 'palm') {
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU + rng.range(-0.04, 0.04), ca = Math.cos(a), sa = Math.sin(a), ph = a / TAU
      const nSeg = ctx.k(12, 6), rPts = Array.from({ length: nSeg + 1 }, (_, j) => {
        const t = j / nSeg, rad = 0.18 + t * 0.88, y = 0.14 + Math.sin(t * Math.PI * 0.78) * 0.22 - t ** 2.2 * 0.56
        return [ca * rad, y, sa * rad]
      })
      m.held = true
      tube(m, rPts, {
        keepRoot: true, sides: ctx.sides(7), flat: 0.55, cap: 'point',
        radius: t => mix(0.14, 0.045, t ** 0.75) * (1 + 0.14 * Math.sin(t * 22)),
        paint: t => m.flex(stalkH * 0.16 / headR, 0.82 + t * 0.18, ph).skin(0.72, 0.55).ink(pal.discAt(clamp(0.28 + t * 0.72)), 0.6 + 0.4 * t).glow(pal.glow, smooth(0.45, 1, t) * 0.75 * ctx.lit),
      })
      // Translucent spore-curtain & glowing drops hanging under each palm finger.
      const sx = -sa, sz = ca
      surface(m, 2, nSeg, (uu, vv) => {
        const q = rPts[Math.round(vv * nSeg)], drop = uu * 0.28 * Math.sin(Math.PI * clamp(0.1 + vv * 0.85)) ** 0.7
        return [q[0] + sx * (uu - 0.5) * 0.04, q[1] - drop, q[2] + sz * (uu - 0.5) * 0.04]
      }, {
        thin: true,
        paint: (uu, vv) => m.flex(stalkH * 0.2 / headR, 0.85 + vv * 0.15, ph).skin(0.92, 0.7).ink(pal.threadAt(uu)).glow(pal.glow2, (0.35 + uu * 0.6) * ctx.lit),
      })
      if (ctx.detail > 0.35) {
        const q = rPts[Math.round(nSeg * 0.65)]
        turned(m, [q[0], q[1] - 0.16, q[2]], [0, -1, 0], 0.055, PROFILES.drop, { sides: 5, paint: v => m.flex(stalkH * 0.2 / headR, 1, ph).skin(0.85, 0.9).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit) })
      }
    }
  } else {
    // Scalloped ribbed liverwort disc umbrella.
    const nu = ctx.k(Math.max(28, rays * 4), 16), nv = ctx.k(10, 5)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, lobe = 1 + 0.18 * Math.cos(a * rays) * smooth(0.2, 1, v)
      const r = v * lobe, ridge = 0.05 * Math.abs(Math.cos(a * rays / 2)) ** 6 * Math.sin(Math.PI * v)
      const y = 0.18 - v * v * 0.14 + 0.1 * smooth(0.75, 1, v) + ridge
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true, thin: true,
      paint: (u, v) => {
        const a = u * TAU, rib = Math.abs(Math.cos(a * rays / 2)) ** 12, rim = smooth(0.82, 1, v)
        m.flex(stalkH * 0.16 / headR, 0.8 + v * 0.2, u).skin(0.76, 0.58).ink(pal.discAt(clamp(0.2 + v * 0.78)), 0.65 + 0.35 * v).glow(pal.glow, clamp(rib * 0.55 + rim * 0.8) * ctx.lit)
      },
    })
    // Glowing spore beads on the disc lobes.
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU
      turned(m, [Math.cos(a) * 0.72, 0.16, Math.sin(a) * 0.72], [0, 1, 0], 0.065, PROFILES.bead, { sides: 6, paint: v => m.flex(stalkH * 0.16 / headR, 1, a / TAU).skin(0.8, 0.85).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit) })
    }
  }
  m.held = false; m.at()
}

/** Toothed splash-cup goblet brimming with tilted glowing lens-shaped gemmae discs. */
export function gemCup(ctx, m, p, up, R, { teeth = 14, discs = 10, phase = 0 } = {}) {
  const { pal, rng } = ctx, f = frame(p, up)
  m.at(f, R).bind(0.05, phase)
  // Sculpted flared goblet with toothed translucent rim.
  const nu = ctx.k(Math.max(24, teeth * 2), 14), nv = ctx.k(10, 5)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, r = 0.34 + 0.68 * v ** 0.75 + 0.16 * smooth(0.75, 1, v)
    const tooth = Math.max(0, Math.cos(a * teeth)) ** 2 * 0.26 * smooth(0.68, 1, v)
    const h = v * 0.82 + tooth
    return [Math.cos(a) * r, h, Math.sin(a) * r]
  }, {
    loop: true, thin: true,
    paint: (u, v) => {
      const rim = smooth(0.74, 1, v), rib = Math.abs(Math.cos(u * TAU * teeth / 2)) ** 8
      m.flex(0.08, v, u).skin(0.82, 0.55).ink(pal.discAt(clamp(0.18 + v * 0.82)), 0.5 + 0.5 * v).glow(pal.glow, clamp(rim * 0.7 + rib * 0.25 + (1 - v) * 0.3) * ctx.lit)
    },
  })
  // Heaped glowing lens-shaped gemmae discs nested inside the cup.
  const k = ctx.count(discs) + 3
  spiral(k, (i, q, a) => {
    const r = q * 0.58, y = 0.22 + (1 - q * 0.4) * 0.24 + rng.range(0, 0.16)
    const dTilt = norm([Math.cos(a) * rng.range(0.2, 0.9), rng.range(0.5, 1), Math.sin(a) * rng.range(0.2, 0.9)])
    const gf = frame(add(p, add(mul(f.x, Math.cos(a) * r * R), add(mul(f.y, y * R), mul(f.z, Math.sin(a) * r * R)))), dTilt)
    const dr = R * rng.range(0.15, 0.22)
    m.at(gf, dr).bind(0.05, phase + i * 0.13)
    surface(m, ctx.sides(10), 4, (uu, vv) => {
      const ang = uu * TAU, b = vv * Math.PI, notch = 1 - 0.16 * Math.exp(-(Math.cos(ang) ** 2) * 14)
      const rad = Math.sin(b) * notch
      return [Math.cos(ang) * rad, -Math.cos(b) * 0.34, Math.sin(ang) * rad]
    }, {
      loop: true,
      paint: (uu, vv) => m.flex(0.06, 1, phase + i * 0.19).skin(0.8, 0.9, 0.35).ink(pal.tip, 0.75 + 0.25 * vv).glow(i % 3 ? pal.glow2 : pal.glow, (0.65 + 0.3 * Math.sin(vv * Math.PI)) * ctx.lit),
    })
  })
  m.at()
}

// ============================================================================
// RAFTFERN: quilted buoyant air-pads & Salvinia egg-beater trichome cages
// ============================================================================

/** Closed pillowed water-repelling pad with quilted blisters, rolled rim and hydrophobic pearlescence. Returns crest points for egg-beater hairs. */
export function raftPad(ctx, m, center, dir, Rx, Rz, thick, { quilts = 6, cup = 0.18, phase = 0, hairs = true } = {}) {
  const { pal, rng } = ctx, f = frame(center, [0, 1, 0], dir)
  const nu = ctx.k(24, 10), nv = ctx.k(14, 7)
  m.at(f, 1).bind(0, phase)
  const padPos = (u, v) => {
    const a = u * TAU, ca = Math.cos(a), sa = Math.sin(a), b = v * Math.PI
    const r = Math.sin(b), top = v > 0.5
    // Heart-kidney outline with mild wavy margin.
    const heart = 1 - 0.18 * Math.exp(-((a - Math.PI) ** 2) * 3.5) + 0.05 * Math.sin(a * quilts)
    const x = ca * r * Rx * heart, z = sa * r * Rz * heart
    const blister = top ? Math.max(0, Math.sin(r * quilts * 2.4 + 0.4) * Math.cos(a * quilts)) * thick * 0.42 * smooth(0.55, 0.85, v) : 0
    const rimRoll = Math.exp(-((v - 0.52) ** 2) * 48) * thick * 0.28
    const dish = top ? (r * r) * thick * cup : 0
    const y = -Math.cos(b) * thick * (top ? 0.55 : 0.95) + blister + rimRoll + dish
    return [x, y, z]
  }
  surface(m, nu, nv, padPos, {
    loop: true,
    paint: (u, v, p) => {
      const a = u * TAU, r = Math.sin(v * Math.PI), top = v > 0.5
      const qVal = top ? Math.max(0, Math.sin(r * quilts * 2.4 + 0.4) * Math.cos(a * quilts)) : 0
      const rim = Math.exp(-((v - 0.52) ** 2) * 36)
      const base = top ? pal.leafAt(clamp(0.22 + r * 0.45 + qVal * 0.35)) : pal.stemAt(clamp(0.12 + r * 0.45))
      const c = base.map((k, i) => mix(k, pal.rim[i], rim * 0.6 + qVal * 0.22))
      m.flex(0, 0, phase).skin(top ? 0.58 : 0.45, top ? 0.42 : 0.65, top ? 0.45 : 0.1).ink(ctx.mark(c, m.world(p), r), top ? 0.68 + 0.32 * qVal : 0.45 + 0.35 * r).glow(pal.glow, (rim * 0.55 + qVal * 0.28) * ctx.lit)
    },
  })
  // Collect upper-surface blister crests for egg-beater hairs.
  const spots = []
  if (hairs) {
    const count = ctx.count(12) + 3
    spiral(count, (i, q, a) => {
      if (q > 0.88) return
      const v = mix(0.94, 0.58, q), lp = padPos(a / TAU % 1, v)
      spots.push({ p: m.world(lp), up: norm([Math.cos(a) * q * 0.2, 1, Math.sin(a) * q * 0.2]), h: thick * rng.range(1.15, 2.0) * (1.15 - q * 0.4), ph: phase + i * 0.07 })
    })
  }
  m.at()
  return spots
}

/** Salvinia egg-beater trichome: 4 slender arching ribs rejoining at a luminous hydrophobic crown bead. */
export function eggBeater(ctx, m, p, up, h, phase) {
  const { pal } = ctx, f = frame(p, up), w = h * 0.34, ribW = h * 0.045
  m.at(f, 1).bind(0, phase)
  const ribs = ctx.detail > 0.35 ? 4 : 3, nv = ctx.detail > 0.35 ? 5 : 3
  for (let i = 0; i < ribs; i++) {
    const a = i / ribs * TAU, ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca
    surface(m, 1, nv, (u, v) => {
      const s = (u - 0.5) * 2, bulge = Math.sin(Math.PI * smooth(0.18, 1, v)) ** 0.78 * w
      const r = v < 0.18 ? ribW * 0.8 : bulge, y = v * h
      return [ca * r + tx * s * ribW, y, sa * r + tz * s * ribW]
    }, {
      thin: true,
      paint: (_, v) => m.flex(h * 0.18, v * 0.12, phase).skin(0.75, 0.65, 0.5).ink(pal.threadAt(v)).glow(pal.glow, (0.2 + v * 0.45) * ctx.lit),
    })
  }
  // Joined luminous crown bead at apex (trapping air).
  turned(m, [0, h * 0.94, 0], [0, 1, 0], h * 0.12, PROFILES.bead, {
    sides: ctx.sides(6), paint: v => m.flex(h * 0.18, 0.12, phase).skin(0.85, 0.95, 0.5).ink(pal.tip).glow(pal.glow2, (0.55 + 0.4 * v) * ctx.lit),
  })
  m.at()
}

// ============================================================================
// COMBWEED: bottle-brush whorls of forked streaming needles
// ============================================================================

/** One nodal whorl of Y-forked and 4-tined comb-needles streaming in the current, plus optional buoyancy pearl. */
export function forkedWhorl(ctx, m, f, rStem, L, count, { flex = 0.5, phase = 0, sweep = 0.55, doubleFork = true, pearl = false, alongNode = 0.5 } = {}) {
  const { pal, rng } = ctx, n = Math.max(4, count), w0 = L * 0.042, drift = ctx.drift
  m.at().bind(flex, phase)
  const tine = (p0, d0, segL, wStart, wEnd, al0, al1, ph, bright) => {
    const nv = ctx.detail > 0.35 ? 3 : 2, side = perp(d0)
    m.root(p0, d0, true); m.held = true
    surface(m, 1, nv, (u, v) => {
      const s = (u - 0.5) * 2, w = mix(wStart, wEnd, v)
      const q = mad(p0, d0, v * segL), bend = mul(drift, v * v * segL * 0.14)
      return add(add(q, bend), mul(side, s * w))
    }, {
      thin: true,
      paint: (_, v) => {
        const al = mix(al0, al1, v)
        m.flex(L * 0.5, al, ph).skin(0.84, 0.62).ink(pal.leafAt(clamp(0.18 + al * 0.78)), 0.65 + 0.35 * al).glow(bright && v > 0.6 ? pal.glow2 : pal.glow, (0.12 + al ** 2.2 * (bright ? 0.85 : 0.55)) * ctx.lit)
      },
    })
    m.held = false
  }
  for (let i = 0; i < n; i++) {
    const a = (i + rng.range(-0.18, 0.18)) / n * TAU, ph = a / TAU + alongNode * 0.3
    const radDir = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const p0 = mad(f.o, radDir, rStem * 0.85)
    const d0 = norm(add(mul(radDir, 1), add(mul(f.y, sweep), mul(drift, 0.25))))
    const l1 = L * 0.42 * rng.range(0.85, 1.15), p1 = mad(p0, d0, l1)
    tine(p0, d0, l1, w0, w0 * 0.68, 0, 0.42, ph, false)
    const sp = cross(d0, f.y), sAx = len(sp) > 1e-4 ? norm(sp) : perp(d0)
    for (const s1 of [-1, 1]) {
      const d1 = norm(add(mul(d0, 0.84), add(mul(sAx, s1 * 0.52), mul(f.y, 0.16))))
      const l2 = L * (doubleFork ? 0.32 : 0.58) * rng.range(0.85, 1.15), p2 = mad(p1, d1, l2)
      tine(p1, d1, l2, w0 * 0.68, w0 * (doubleFork ? 0.44 : 0.08), 0.42, doubleFork ? 0.72 : 1, ph, !doubleFork)
      if (doubleFork && ctx.detail > 0.35) {
        for (const s2 of [-1, 1]) {
          const d2 = norm(add(mul(d1, 0.86), add(mul(sAx, s2 * 0.42), mul(f.y, 0.2))))
          tine(p2, d2, L * 0.3 * rng.range(0.8, 1.15), w0 * 0.42, w0 * 0.06, 0.72, 1, ph, true)
        }
      }
    }
  }
  if (pearl) {
    const a = rng.range(0, TAU), out = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    turned(m, mad(f.o, out, rStem * 1.1), norm(add(out, f.y)), L * 0.085, PROFILES.ball, {
      sides: ctx.sides(7), paint: v => m.flex(L * 0.18, 0.25, phase).skin(0.9, 0.95, 0.4).ink(pal.tip).glow(pal.glow2, (0.45 + 0.5 * v) * ctx.lit),
    })
  }
  m.at()
}

// ============================================================================
// GLOWCARPET: lightweight overlapping ground-cover mat & miniature flora
// ============================================================================

/** Height function + ruffled round moss/crust mat (ultra-light at detail <= 0.3). */
export function carpetBase(ctx, m, R, moundH, kind, seed) {
  const { pal } = ctx, lo = ctx.detail <= 0.3
  const nu = lo ? 24 : ctx.k(48, 24), nv = lo ? 8 : ctx.k(18, 10)
  const edgeR = a => R * (1 + 0.12 * Math.sin(a * 5 + seed) + 0.07 * Math.cos(a * 9 - seed * 1.7) + 0.04 * Math.sin(a * 14 + seed * 2.3))
  const heightAt = (x, z) => {
    const a = Math.atan2(z, x), er = edgeR(a), q = Math.hypot(x, z) / (er || 1)
    if (q >= 1) return 0.002
    const edgeFall = smooth(1, 0.74, q)
    const base = kind === 'fairyring' ? moundH * (0.45 + 0.55 * Math.sin(clamp(q) * Math.PI) ** 1.1) : moundH * (1 - q * q * 0.72)
    const pillows = (0.5 + 0.5 * fbm(x / R * 3.8 + seed, 0.7, z / R * 3.8, 3)) * moundH * 0.75
    const bumps = (0.5 + 0.5 * noise(x / R * 11 + seed, 1.3, z / R * 11)) * moundH * 0.24
    return Math.max(0.002, (base + pillows + bumps) * edgeFall + 0.002)
  }
  m.at().root([0, 0, 0], [0, 1, 0], false); m.held = true
  // v = 0 at outer rim, v = 1 at center -> cross(dv, du) points UPWARD (+Y)!
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = 1 - v, r = q * edgeR(a), x = Math.cos(a) * r, z = Math.sin(a) * r
    return [x, heightAt(x, z), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const q = 1 - v, n = fbm(p[0] / R * 4.5 + seed, p[1] * 8, p[2] / R * 4.5, 3)
      const [f1, f2] = cells(p[0] / R * 6 + seed, 0.4, p[2] / R * 6)
      const vein = smooth(0.14, 0.02, f2 - f1) * (kind === 'fairyring' ? smooth(0.65, 0.15, q) : 0.45)
      const crust = smooth(0.12, 0.42, n)
      const moss = pal.leafAt(clamp(0.14 + (1 - q * 0.45) * 0.55 + n * 0.45))
      const c = moss.map((k, i) => mix(k, pal.discAt(0.55 + n * 0.4)[i], crust * 0.55))
      const lit = (vein * 0.65 + smooth(0.32, 0.65, n) * 0.25) * smooth(1, 0.75, q)
      m.root([p[0], 0, p[2]], [0, 1, 0], false).bind(0, 0.1).flex(0).skin(0.62, 0.28).ink(ctx.mark(c, p, 1 - q), 0.5 + 0.5 * smooth(0, moundH * 0.5, p[1])).glow(pal.glow, lit * ctx.lit)
    },
  })
  m.held = false; m.at()
  return { heightAt, edgeR }
}

/** Overlapping ruffled foliose lichen crust plate sitting on a carpet mound. */
export function carpetCrust(ctx, m, cx, cz, R, heightAt, lobes, seed, lo) {
  const { pal } = ctx, nu = lo ? 10 : 20, nv = lo ? 3 : 6
  m.at().root([cx, heightAt(cx, cz), cz], [0, 1, 0], true); m.held = true
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = 1 - v, sc = 1 + 0.24 * Math.sin(a * lobes + seed) * smooth(0.25, 1, q)
    const r = q * R * sc, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r
    const lift = smooth(0.6, 1, q) * R * 0.16 * (0.6 + 0.4 * Math.sin(a * lobes + seed))
    return [x, heightAt(x, z) + 0.005 + lift, z]
  }, {
    loop: true, thin: true,
    paint: (u, v, p) => {
      const q = 1 - v, rim = smooth(0.72, 1, q)
      const c = pal.discAt(clamp(0.2 + q * 0.78))
      m.bind(0, seed * 0.1).flex(R * 0.06, q, u).skin(0.58, 0.44).ink(ctx.mark(c, p, q), 0.6 + 0.4 * q).glow(pal.glow, rim * 0.65 * ctx.lit)
    },
  })
  m.held = false; m.at()
}

/** Tiny flared pixie-cup lichen goblet with glowing rim beads (ultra-lean in low detail). */
export function pixieCup(ctx, m, p, up, r, h, phase, lo) {
  const { pal } = ctx, f = frame(p, up)
  m.at(f, 1).bind(0, phase)
  const nu = lo ? 6 : 12, nv = lo ? 3 : 6
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, rad = r * (0.28 + 0.74 * v ** 1.25 + 0.08 * Math.sin(a * 6) * v)
    return [Math.cos(a) * rad, v * h, Math.sin(a) * rad]
  }, {
    loop: true, thin: true,
    paint: (u, v) => m.flex(h * 0.12, v, phase).skin(0.75, 0.45).ink(pal.discAt(clamp(0.2 + v * 0.78)), 0.5 + 0.5 * v).glow(pal.glow, (smooth(0.68, 1, v) * 0.78 + (1 - v) * 0.12) * ctx.lit),
  })
  if (lo) {
    // One lean glowing spore-gem inside the cup rim.
    turned(m, [0, h * 0.72, 0], [0, 1, 0], r * 0.42, [[0.5, 0], [0.9, 0.5], [0, 1]], { sides: 4, paint: () => m.flex(h * 0.12, 1, phase).skin(0.8, 0.8).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit) })
  } else {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU
      turned(m, [Math.cos(a) * r * 0.96, h * 0.94, Math.sin(a) * r * 0.96], [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2], r * 0.19, PROFILES.bead, {
        sides: 5, paint: v => m.flex(h * 0.14, 1, a / TAU).skin(0.8, 0.85).ink(pal.tip).glow(pal.glow2, (0.5 + 0.45 * v) * ctx.lit),
      })
    }
  }
  m.at()
}

/** Crisp star-moss rosette (5-7 pointed tiny leaves radiating from a glowing center). */
export function starTuft(ctx, m, p, up, r, phase, lo) {
  const { pal } = ctx, f = frame(p, up), petals = lo ? 5 : 7, nv = lo ? 1 : 2
  m.at(f, r).bind(0, phase)
  for (let i = 0; i < petals; i++) {
    const a = i / petals * TAU + phase * 6, ca = Math.cos(a), sa = Math.sin(a), sx = -sa, sz = ca
    surface(m, 1, nv, (u, v) => {
      const s = (u - 0.5) * 2, w = (lo ? 0.34 * (1 - v * 0.85) : Math.sin(Math.PI * (0.15 + v * 0.82)) * 0.34)
      const rad = 0.08 + v * 0.95, y = 0.12 + v * 0.42 - v * v * 0.28
      return [ca * rad + sx * s * w, y, sa * rad + sz * s * w]
    }, {
      thin: true,
      paint: (_, v) => m.flex(0.14, v, a / TAU).skin(0.75, 0.42).ink(pal.leafAt(clamp(0.32 + v * 0.65)), 0.6 + 0.4 * v).glow(pal.glow, ((1 - v) * 0.55 + smooth(0.75, 1, v) * 0.35) * ctx.lit),
    })
  }
  m.at()
}

/** Arching moss sporophyte hair-stalk tipped with a nodding glowing spore capsule. */
export function sporeThread(ctx, m, p, up, h, phase, lo) {
  const { pal, rng } = ctx, lean = rng.range(0, TAU), tilt = h * rng.range(0.16, 0.36)
  const mid = [p[0] + Math.cos(lean) * tilt * 0.45, p[1] + h * 0.62, p[2] + Math.sin(lean) * tilt * 0.45]
  const tip = [p[0] + Math.cos(lean) * tilt, p[1] + h, p[2] + Math.sin(lean) * tilt]
  m.at().root(p, up, true); m.held = true; m.bind(0, phase)
  if (lo) {
    const sx = -Math.sin(lean), sz = Math.cos(lean), w = h * 0.018
    surface(m, 1, 2, (u, v) => {
      const s = (u - 0.5) * 2, q = v < 0.5 ? add(mul(p, 1 - v * 2), mul(mid, v * 2)) : add(mul(mid, 2 - v * 2), mul(tip, v * 2 - 1))
      return [q[0] + sx * s * w, q[1], q[2] + sz * s * w]
    }, { thin: true, paint: (_, v) => m.flex(h * 0.3, v, phase).skin(0.7, 0.5).ink(pal.threadAt(v)).glow(pal.glow, v * 0.35 * ctx.lit) })
    turned(m, tip, norm([Math.cos(lean) * 0.6, 0.5, Math.sin(lean) * 0.6]), h * 0.065, [[0.3, 0], [0.95, 0.85], [0, 1.9]], {
      sides: 4, paint: v => m.flex(h * 0.3, 1, phase).skin(0.85, 0.9).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * ctx.lit),
    })
  } else {
    tube(m, [p, mid, tip], { keepRoot: true, sides: 4, cap: 'none', radius: t => h * 0.015 * (1.2 - t * 0.4), paint: t => m.flex(h * 0.32, t, phase).skin(0.65, 0.5).ink(pal.threadAt(t)).glow(pal.glow, t * 0.3 * ctx.lit) })
    turned(m, tip, norm([Math.cos(lean) * 0.7, 0.45, Math.sin(lean) * 0.7]), h * 0.055, PROFILES.drop, {
      sides: 6, paint: v => m.flex(h * 0.32, 1, phase).skin(0.85, 0.92).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * ctx.lit),
    })
  }
  m.held = false; m.at()
}

/** Miniature branching reindeer-lichen coral tuft for ecosystem variety in glowcarpets. */
export function miniCoralTuft(ctx, m, p, up, h, phase, lo) {
  const { pal } = ctx, branches = lo ? 3 : 5
  m.at().root(p, up, true); m.held = true; m.bind(0, phase)
  for (let i = 0; i < branches; i++) {
    const a = i / branches * TAU + phase * 6, d1 = norm([Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55])
    const mid = mad(p, d1, h * 0.55)
    for (const sg of lo ? [0] : [-1, 1]) {
      const d2 = norm(add(d1, [Math.cos(a + sg * 0.8) * 0.45, 0.3, Math.sin(a + sg * 0.8) * 0.45])), tip = mad(mid, d2, h * 0.48)
      tube(m, [p, mid, tip], { keepRoot: true, sides: lo ? 3 : 5, cap: 'point', radius: t => h * 0.075 * (1.1 - t * 0.75), paint: t => m.flex(h * 0.16, t, phase + i * 0.1).skin(0.62, 0.4).ink(pal.discAt(clamp(0.25 + t * 0.7)), 0.55 + 0.45 * t).glow(pal.glow, t ** 2 * 0.7 * ctx.lit) })
    }
  }
  m.held = false; m.at()
}

// ============================================================================
// WALLVINE: smooth architectural ruin hosts, veined ivy/fig leaves, holdfasts
// ============================================================================

/** Smooth architectural stone ruins for wallvines (zero discontinuous SDF cuts, zero floating fragments). */
export function ruinHost(H, rng, kind) {
  const o = rng.range(0, 60)
  const rough = (x, y, z, amp = 0.022) => fbm(x / H * 6 + o, y / H * 6, z / H * 6, 4) * H * amp
  if (kind === 'wall') {
    const W = H * 0.48, T = H * 0.09, winR = H * 0.14, winY = H * 0.36
    const f = (x, y, z) => {
      const top = H * (0.8 + 0.13 * Math.sin(x / W * 1.4 + o) - 0.14 * (x / W) * 0.6 + 0.045 * Math.cos(x / W * 5))
      const box = smax(Math.max(Math.abs(x) - W, Math.abs(z) - T), y - top, H * 0.025)
      // Smooth arched window tunnel through the lower wall.
      const wy = Math.max(0, y - winY), win = Math.hypot(x, wy) - winR
      const cut = smax(box, -Math.max(win, -(y - H * 0.16)), H * 0.02)
      return cut + rough(x, y, z, 0.02)
    }
    const pull = sdfPull(f, H * 0.14)
    return {
      f, pull, min: [-W * 1.22, 0, -T * 2.2], max: [W * 1.22, H * 1.04, T * 2.2],
      starts: [[-W * 0.85, H * 0.02, T], [-W * 0.28, H * 0.02, -T], [W * 0.35, H * 0.02, T], [W * 0.8, H * 0.02, -T], [0, H * 0.02, T]],
      dropZones: [[0, winY + winR * 0.9, 0], [-W * 0.5, H * 0.72, 0], [W * 0.45, H * 0.65, 0]],
    }
  }
  if (kind === 'lintel') {
    const W = H * 0.34, pr = H * 0.088, topY = H * 0.82, tilt = rng.range(-0.08, 0.08)
    const f = (x, y, z) => {
      const pL = smax(Math.max(Math.abs(x + W) - pr, Math.abs(z) - pr * 1.05), y - topY, H * 0.02)
      const pR = smax(Math.max(Math.abs(x - W) - pr, Math.abs(z) - pr * 1.05), y - topY * 0.98, H * 0.02)
      const ly = y - (topY + pr * 0.45 + x * tilt)
      const beam = Math.max(Math.abs(x) - (W + pr * 1.45), Math.abs(ly) - pr * 0.78, Math.abs(z) - pr * 1.15)
      return smin(Math.min(pL, pR), beam, H * 0.025) + rough(x, y, z, 0.022)
    }
    const pull = sdfPull(f, H * 0.14)
    return {
      f, pull, min: [-(W + pr * 2), 0, -pr * 2], max: [W + pr * 2, H * 1.04, pr * 2],
      starts: [[-W, H * 0.02, pr], [-W - pr, H * 0.02, 0], [W, H * 0.02, -pr], [W + pr, H * 0.02, 0], [W, H * 0.02, pr]],
      dropZones: [[0, topY - pr * 0.3, 0], [-W * 0.45, topY - pr * 0.3, 0], [W * 0.45, topY - pr * 0.3, 0]],
    }
  }
  if (kind === 'alcove') {
    const R = H * 0.36, T = H * 0.078
    const f = (x, y, z) => {
      const ang = Math.atan2(z, x), top = H * (0.72 + 0.2 * Math.sin(ang * 1.5 + 0.8) + 0.06 * Math.cos(ang * 5))
      const ring = Math.abs(Math.hypot(x, z) - R) - T
      const openFront = z - R * 0.22
      return smax(smax(ring, openFront, H * 0.03), y - top, H * 0.03) + rough(x, y, z, 0.02)
    }
    const pull = sdfPull(f, H * 0.14)
    return {
      f, pull, min: [-R * 1.32, 0, -R * 1.32], max: [R * 1.32, H * 1.02, R * 0.45],
      starts: [[-R, H * 0.02, 0], [-R * 0.65, H * 0.02, -R * 0.72], [0, H * 0.02, -R], [R * 0.68, H * 0.02, -R * 0.7], [R, H * 0.02, 0]],
      dropZones: [[0, H * 0.82, -R], [-R * 0.6, H * 0.72, -R * 0.7], [R * 0.6, H * 0.68, -R * 0.7]],
    }
  }
  // 'arch': classic stone archway, optionally broken smoothly by carving a sphere gap cleanly wider than the arch rib.
  const W = H * 0.35, T = H * 0.088, springY = H * 0.56, broken = rng.chance(0.55)
  const cutA = rng.range(0.32, 0.78), bx = Math.cos(cutA) * W, by = springY + Math.sin(cutA) * W, br = T * 2.25
  const f = (x, y, z) => {
    const q = y < springY ? Math.abs(Math.abs(x) - W) : Math.abs(Math.hypot(x, y - springY) - W)
    const arch = Math.max(q - T, Math.abs(z) - T * 1.1)
    const d = broken ? smax(arch, -(Math.hypot(x - bx, y - by, z * 0.4) - br), H * 0.02) : arch
    return d + rough(x, y, z, 0.02)
  }
  const pull = sdfPull(f, H * 0.14)
  return {
    f, pull, min: [-W - T * 1.8, 0, -T * 2.1], max: [W + T * 1.8, springY + W + T * 1.8, T * 2.1],
    starts: [[-W - T, H * 0.02, 0], [-W, H * 0.02, T], [W + T, H * 0.02, 0], [W, H * 0.02, -T], [-W, H * 0.02, -T]],
    dropZones: [[0, springY + W - T, 0], [-W * 0.45, springY + W * 0.75, 0]],
  }
}

/** Custom sculpted ivy / climbing-fig leaf with palmate lobes, raised geometry veins and glowing vein network. */
export function vineLeaf(ctx, m, f, size, style, { phase = 0, tone = 0 } = {}) {
  const { pal } = ctx, lobes = style.lobes, wide = style.wide, cup = style.cup
  const nu = ctx.k(8, 4), nv = ctx.k(8, 4)
  m.at(f, size)
  surface(m, nu, nv, (u, v) => {
    const x = (u - 0.5) * 2, ax = Math.abs(x)
    const baseHeart = Math.sin(Math.PI * clamp(0.05 + v * 0.95)) ** 0.65 * (1.15 - v * 0.35)
    const lobeMod = lobes === 3 ? 1 + 0.32 * Math.exp(-((v - 0.45) ** 2) * 18) * ax : lobes === 5 ? 1 + 0.36 * Math.sin(v * Math.PI * 2.5) ** 2 * ax : 1
    const w = wide * 0.52 * baseHeart * lobeMod * (1 - smooth(0.86, 1, v) * 0.85) + 0.015
    const y = 0.12 + v - 0.12 * (1 - v) * ax * ax
    const palmVein = Math.exp(-x * x * 24) * 0.05 + Math.exp(-((ax - v * 0.72) ** 2) * 40) * 0.035 * smooth(0.1, 0.7, v)
    const z = ax * ax * w * cup + v * v * style.curl * 0.24 + palmVein
    return [x * w, y, z]
  }, {
    thin: true,
    paint: (u, v, p) => {
      const x = Math.abs((u - 0.5) * 2)
      const mid = 1 - smooth(0, 0.14, x)
      const palm = Math.exp(-((x - v * 0.72) ** 2) * 55) * smooth(0.08, 0.85, v) * 0.85
      const rib = Math.abs(Math.sin((v * style.veins - x * 0.85) * Math.PI)) ** 16 * (1 - x * 0.55) * 0.6
      const edge = smooth(0.84, 1, x) * 0.45
      const veinGlow = clamp(mid * 0.78 + palm * 0.65 + rib * 0.45 + edge * 0.3)
      const c = pal.leafAt(clamp(0.16 + tone + v * 0.52 + x * 0.22))
      m.flex(0.14, v, phase).skin(0.76, 0.52).ink(ctx.mark(c, m.world(p), v), 0.68 + 0.32 * v).glow(pal.glow, veinGlow * ctx.lit)
    },
  })
  m.at()
}

/** Tiny clinging rootlet holdfast pad anchoring a vine stem flush against stone. */
export function holdfast(ctx, m, p, n, dir, r, phase) {
  const { pal } = ctx, side = norm(cross(n, dir)), f = frame(mad(p, n, r * 0.12), n, side)
  m.at(f, r).bind(0, phase)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.12) * TAU
    turned(m, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], norm([Math.cos(a) * 1.4, 0.25, Math.sin(a) * 1.4]), 0.45, [[0.6, 0], [0.4, 1.8], [0, 3.2]], {
      sides: 4, paint: v => m.flex(0).skin(0.3, 0.4).ink(pal.stemAt(0.15 + v * 0.3), 0.55).glow(pal.glow, (1 - v) * 0.3 * ctx.lit),
    })
  }
  m.at()
}

// ============================================================================
// STONEBLOOM: desert boulders, resurrection rosettes, crusts & desert cups
// ============================================================================

/** Sculpted desert boulders for stoneblooms: dome, crag, split monolith, or terraced shelf. */
export function stoneBoulder(H, rng, kind) {
  const o = rng.range(0, 80), R = H * rng.range(0.46, 0.56)
  let f, min, max
  if (kind === 'split') {
    const sx = 1.12, sy = 0.78, sz = 0.92, gap = R * 0.14
    f = (x, y, z) => {
      const cy = R * 0.42
      const base = (Math.hypot(x / sx, (y - cy) / sy, z / sz) - R) * 0.72
      const crack = -(Math.abs(x + Math.sin(z / R * 2.5 + o) * R * 0.12) - gap * smooth(R * 0.18, R * 0.95, y))
      const rock = smax(base, Math.min(crack, y - R * 0.22), R * 0.06)
      return rock + fbm(x / R * 3.2 + o, y / R * 4.5, z / R * 3.2, 4) * R * 0.1
    }
    min = [-R * sx * 1.3, 0, -R * sz * 1.3]; max = [R * sx * 1.3, R * 1.35, R * sz * 1.3]
  } else if (kind === 'crag') {
    const lean = rng.range(-0.18, 0.18)
    f = (x, y, z) => {
      const t = clamp(y / (R * 1.5)), cx = lean * R * t, cy = R * 0.58
      const base = (Math.hypot((x - cx) / 0.82, (y - cy) / 1.1, z / 0.74) - R * 0.92) * 0.72
      const strata = Math.sin(y / R * 9 + o) * R * 0.045
      return base + strata + fbm(x / R * 3 + o, y / R * 2.5, z / R * 3, 4) * R * 0.12
    }
    min = [-R * 1.15, 0, -R * 1.05]; max = [R * 1.15, R * 1.72, R * 1.05]
  } else if (kind === 'shelf') {
    const offX = R * 0.45 * rng.sign(), offZ = R * 0.24 * rng.sign()
    f = (x, y, z) => {
      const a = (Math.hypot(x / 1.25, (y - R * 0.26) / 0.55, z / 1.05) - R * 0.95) * 0.55
      const b = (Math.hypot((x - offX) / 0.82, (y - R * 0.62) / 0.52, (z - offZ) / 0.78) - R * 0.65) * 0.52
      return smin(a, b, R * 0.18) + fbm(x / R * 3.6 + o, y / R * 5, z / R * 3.6, 4) * R * 0.08
    }
    min = [-R * 1.45, 0, -R * 1.3]; max = [R * 1.45, R * 1.28, R * 1.3]
  } else {
    const sx = rng.range(0.95, 1.25), sy = rng.range(0.68, 0.92), sz = rng.range(0.85, 1.12)
    f = (x, y, z) => (Math.hypot(x / sx, (y - R * 0.36) / sy, z / sz) - R) * 0.68 + fbm(x / R * 3.2 + o, y / R * 3.8, z / R * 3.2, 4) * R * 0.11
    min = [-R * sx * 1.28, 0, -R * sz * 1.28]; max = [R * sx * 1.28, R * (0.4 + sy * 1.15), R * sz * 1.28]
  }
  return { f, pull: sdfPull(f, R), min, max, R, o }
}

/** Resurrection plant rosette: curls tight into an armored dry cage-ball at open = 0, unfurls wide and glowing at open = 1. */
export function resurrectRosette(ctx, m, p, n, R, open, { fronds = 28, phase = 0 } = {}) {
  const { pal, rng } = ctx, f = frame(p, n), k = ctx.count(fronds) + 6
  const nu = ctx.detail > 0.35 ? 6 : 4, nv = ctx.detail > 0.35 ? 11 : 6
  m.at(f, R).bind(0, phase)
  // Glowing dormant/awakened heart-eye at the rosette center.
  turned(m, [0, 0.02, 0], [0, 1, 0], 0.16 * (0.6 + 0.5 * open), PROFILES.bead, {
    sides: ctx.sides(8), paint: v => m.flex(0.03, v, phase).skin(0.7, 0.8).ink(pal.throat).glow(pal.glow2, (0.35 + 0.6 * open) * ctx.lit),
  })
  for (let i = 0; i < k; i++) {
    const q = Math.sqrt((i + 0.5) / k), a = i * GOLDEN + phase * 6, ca = Math.cos(a), sa = Math.sin(a), sx = -sa, sz = ca
    // Outer fronds open earlier than inner heart fronds; step-integrated arc curls cleanly into a cage dome when shut.
    const localOpen = clamp((open - (1 - q) * 0.34) / 0.66)
    const L = mix(0.55, 1.15, q) * rng.range(0.9, 1.1), W = mix(0.12, 0.22, q)
    const theta0 = mix(0.88 + q * 0.14, 1.02 + q * 0.44, localOpen)
    const totalTurn = mix(-2.25 * (1.08 - q * 0.16), mix(-0.12, 0.24, q), localOpen)
    const arc = []; let cr = q * 0.2 * (0.5 + 0.5 * open), cy = 0.03
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, th = theta0 + totalTurn * (v ** 1.15), dr = Math.sin(th), dy = Math.cos(th)
      arc.push({ r: cr, y: cy, nr: -dy, ny: dr })
      cr = Math.max(0.015, cr + dr * (L / nv)); cy = Math.max(0.015, cy + dy * (L / nv))
    }
    surface(m, nu, nv, (u, v) => {
      const s = (u - 0.5) * 2, as = Math.abs(s), pt = arc[Math.round(v * nv)]
      const serrate = 1 + 0.24 * Math.abs(Math.sin(v * Math.PI * 6)) * smooth(0.15, 0.9, v)
      const w = W * Math.sin(Math.PI * clamp(0.08 + v * 0.9)) ** 0.72 * serrate
      const spoon = (as * as * 0.26 - (1 - as) * 0.14) * w
      const rad = pt.r + spoon * pt.nr, y = Math.max(0.01, pt.y + spoon * pt.ny)
      return [ca * rad + sx * s * w, y, sa * rad + sz * s * w]
    }, {
      thin: true,
      paint: (u, v) => {
        const as = Math.abs((u - 0.5) * 2), mid = 1 - smooth(0, 0.18, as), edge = smooth(0.75, 1, as)
        const dry = 1 - localOpen
        const fresh = pal.leafAt(clamp(0.18 + v * 0.75)), dryCol = pal.stemAt(clamp(0.08 + v * 0.45))
        const c = fresh.map((x, idx) => mix(x, dryCol[idx], dry * 0.72)).map((x, idx) => mix(x, pal.rim[idx], edge * 0.48))
        const lit = (mid * 0.65 + edge * 0.45) * (0.18 + 0.82 * localOpen) * smooth(0.08, 0.75, v)
        m.flex(0.12, v, a / TAU).skin(mix(0.25, 0.78, localOpen), mix(0.2, 0.55, localOpen)).ink(c, 0.45 + 0.55 * v).glow(mid > 0.5 ? pal.glow2 : pal.glow, lit * ctx.lit)
      },
    })
  }
  m.at()
}

/** Boulder-hugging lobed lichen crust with glowing growth margin and saucer apothecia discs. */
export function stoneCrust(ctx, m, p0, n0, R, pull, { lobes = 7, phase = 0 } = {}) {
  const { pal, rng } = ctx, f = frame(p0, n0), nu = ctx.k(24, 12), nv = ctx.k(7, 4), seed = phase * 33
  m.at().root(p0, n0, true); m.held = true; m.bind(0, phase)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = 1 - v, sc = 1 + 0.25 * Math.sin(a * lobes + seed) * smooth(0.2, 1, q) + 0.1 * Math.cos(a * (lobes * 2 - 1) - seed) * q
    const r = q * R * sc, guess = add(p0, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)))
    const hit = pull(guess), curlLip = smooth(0.75, 1, q) * R * 0.09
    const pt = mad(hit.p, hit.n, R * 0.025 + curlLip)
    return [pt[0], Math.max(0.004, pt[1]), pt[2]]
  }, {
    loop: true, thin: true,
    paint: (u, v, wp) => {
      const q = 1 - v, rim = smooth(0.76, 1, q), [f1, f2] = cells(wp[0] / R * 5 + seed, wp[1] / R * 5, wp[2] / R * 5)
      const crack = smooth(0.14, 0.02, f2 - f1)
      const c = pal.discAt(clamp(0.16 + q * 0.76)).map((x, i) => mix(x * (1 - crack * 0.35), pal.rim[i], rim * 0.65))
      m.flex(R * 0.03, q, u).skin(0.45, 0.35).ink(ctx.mark(c, wp, q), 0.65 + 0.35 * q).glow(pal.glow, clamp(rim * 0.72 + crack * 0.25) * ctx.lit)
    },
  })
  // Tiny contrasting saucer-shaped apothecia fruiting discs studded across the crust.
  const k = ctx.count(7) + 2
  spiral(k, (i, q, a) => {
    if (q > 0.75) return
    const r = q * R * 0.72, hit = pull(add(p0, add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r))))
    if (hit.p[1] < 0.01) return
    const sz = R * rng.range(0.08, 0.15)
    turned(m, mad(hit.p, hit.n, R * 0.02), hit.n, sz, [[0.45, 0], [0.98, 0.32], [1, 0.54], [0.7, 0.62], [0, 0.58]], {
      sides: ctx.sides(7), paint: v => m.flex(0).skin(0.65, 0.78).ink(v > 0.6 ? pal.throat : pal.rim).glow(pal.glow2, (v > 0.55 ? 0.85 : 0.2) * ctx.lit),
    })
  })
  m.held = false; m.at()
}

/** Corrugated desert goblet cup cradling glossy glowing spore-eggs (bird's-nest / desert lichen cup). */
export function stoneCup(ctx, m, p, n, R, open, { phase = 0 } = {}) {
  const { pal, rng } = ctx, f = frame(p, n), ribs = 12
  m.at(f, R).bind(0, phase)
  const flare = mix(0.55, 1.18, open), hMax = mix(1.35, 1.05, open)
  surface(m, ctx.k(24, 12), ctx.k(10, 5), (u, v) => {
    const a = u * TAU, corr = 1 + 0.08 * Math.cos(a * ribs) * Math.sin(Math.PI * v)
    const r = (0.3 + v * 0.72 * flare - (1 - open) * 0.38 * smooth(0.68, 1, v)) * corr
    return [Math.cos(a) * r, v * hMax, Math.sin(a) * r]
  }, {
    loop: true, thin: true,
    paint: (u, v) => {
      const rib = Math.abs(Math.cos(u * TAU * ribs / 2)) ** 8, rim = smooth(0.8, 1, v)
      m.flex(0.08, v, u).skin(0.45, 0.38).ink(pal.backAt(clamp(0.15 + v * 0.8)), 0.5 + 0.5 * v).glow(pal.glow, (rim * 0.65 + rib * 0.25 * open) * ctx.lit)
    },
  })
  // Clutch of glossy glowing spore-eggs nestled inside the cup.
  const eggs = ctx.detail > 0.35 ? rng.int(3, 5) : 2
  for (let i = 0; i < eggs; i++) {
    const a = i / eggs * TAU + phase * 6, q = eggs > 1 ? 0.26 : 0
    turned(m, [Math.cos(a) * q, 0.28 + (i % 2) * 0.12, Math.sin(a) * q], norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), 0.24, PROFILES.ball, {
      sides: ctx.sides(8), paint: v => m.flex(0.04, 1, phase + i * 0.1).skin(0.75, 0.95, 0.45).ink(pal.tip).glow(pal.glow2, (0.55 + 0.4 * open) * ctx.lit),
    })
  }
  m.at()
}
