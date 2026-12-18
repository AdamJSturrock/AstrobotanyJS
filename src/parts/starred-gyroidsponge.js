// Labyrinth sponges: a continuous gyroid minimal-surface reef spire pierced by two intertwined,
// oppositely coloured tunnel systems that corkscrew past each other without ever meeting.
import { add, clamp, dist, dot, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { blend, lin2lab, tune } from '../core/color.js'
import { smax, smin } from '../core/implicit.js'
import { fbm } from '../core/noise.js'
import { turned } from '../core/shapes.js'
import { meltGrounded, mixc, shade, UP } from './starred.js'

/** Signed distance to a tapered capsule from a (radius ra) to b (radius rb). */
function capsule(x, y, z, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const l2 = dx * dx + dy * dy + dz * dz || 1e-9
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t)
}

/** Pick two strongly contrasting tunnel hues from the plant's palette so both labyrinths always read apart. */
function tunnelColours(pal) {
  const g1 = pal.glow
  let g2 = pal.glow2, shifted = false
  // If a palette's two glows sit close in OKLab hue, shift the second tunnel toward a crisp complement.
  const [, a1, b1] = lin2lab(g1), [, a2, b2] = lin2lab(g2)
  const h1 = Math.atan2(b1, a1), h2 = Math.atan2(b2, a2)
  const dh = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)))
  if (dh < 0.95) { g2 = tune(g1, 0, 1.08, 150); shifted = true }
  const colA = blend(pal.disc, g1, 0.62), deepA = tune(g1, -0.22, 1.15, -8)
  const colB = shifted ? tune(g2, -0.06, 1.12, 0) : blend(pal.throat, g2, 0.68)
  const deepB = tune(g2, -0.22, 1.18, 8)
  return { g1, g2, colA, deepA, colB, deepB }
}

export function gyroidsponge(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ spire: 3.2, chalice: 2.8, twin: 2.6, pagoda: 2.4 }))
  const C = tunnelColours(pal)
  const a0 = rng.range(0, TAU), seed = rng.range(0, 90)
  const ca = Math.cos(a0), sa = Math.sin(a0)
  const ox = rng.range(0, TAU), oy = rng.range(0, TAU), oz = rng.range(0, TAU)
  const twist = rng.range(0.55, 1.45) * rng.sign()
  const spread = clamp(g.spread ?? 0.5, 0.1, 1)

  // 1. Construct the sculpted outer reef-spire envelope dEnv(x, y, z) and tight bounding box.
  let dEnv, min, max, estSpan
  const footR = H * mix(0.24, 0.34, spread)

  if (plan === 'chalice') {
    // Narrow sculpted waist opening into a broad minimal-surface reef chalice with a scooped central osculum bowl.
    const rTop = H * mix(0.32, 0.42, spread), rWaist = H * 0.15, tiltX = ca * H * 0.05, tiltZ = sa * H * 0.05
    const lobes = rng.int(4, 7)
    dEnv = (x, y, z) => {
      const t = clamp(y / H)
      const cx = tiltX * t * t, cz = tiltZ * t * t
      const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz), ang = Math.atan2(dz, dx)
      const prof = t < 0.3
        ? mix(footR * 0.92, rWaist, smooth(0, 0.3, t))
        : mix(rWaist, rTop, smooth(0.26, 0.88, t) ** 0.85) * (1 - 0.14 * smooth(0.86, 1, t))
      const fl = 1 + 0.08 * Math.cos(ang * lobes + t * 3 + seed) * smooth(0.2, 0.85, t)
      const dr = r - prof * fl, dy = y - H * 0.96
      const outer = dr > 0 && dy > 0 ? Math.hypot(dr, dy) : Math.max(dr, dy)
      // Scoop an open osculum bowl down into the top so both labyrinth channels spiral into the hollow interior.
      const bowl = Math.hypot(dx, (y - H * 1.02) * 0.85, dz) - rTop * 0.54
      return smax(outer, -bowl, H * 0.05)
    }
    const W = rTop * 1.18 + Math.abs(tiltX) + H * 0.06
    min = [-W, 0, -W]; max = [W, H * 1.02, W]; estSpan = rTop * 2.1
  } else if (plan === 'twin') {
    // Two sinuous minimal-surface columns spiralling round each other, sharing the continuous gyroid field.
    const h2 = H * rng.range(0.7, 0.84), sep = H * mix(0.11, 0.17, spread)
    const r1 = H * mix(0.16, 0.21, spread), r2 = r1 * rng.range(0.76, 0.92), twS = rng.range(1.6, 2.8) * rng.sign()
    const c1 = t => { const a = a0 + t * twS, s = sep * smooth(0.05, 0.55, t) * (1 - 0.25 * t); return [Math.cos(a) * s, t * H * 0.94, Math.sin(a) * s] }
    const c2 = t => { const a = a0 + Math.PI + t * twS, s = sep * smooth(0.05, 0.55, t) * (1 - 0.2 * t); return [Math.cos(a) * s, t * h2, Math.sin(a) * s] }
    const segs = []
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6, t1 = (i + 1) / 6
      segs.push([c1(t0), c1(t1), r1 * mix(1.18, 0.42, t0), r1 * mix(1.18, 0.42, t1)])
      segs.push([c2(t0), c2(t1), r2 * mix(1.15, 0.42, t0), r2 * mix(1.15, 0.42, t1)])
    }
    dEnv = (x, y, z) => {
      let d = 1e3
      for (const s of segs) d = smin(d, capsule(x, y, z, s[0], s[1], s[2], s[3]), H * 0.08)
      return d
    }
    const W = sep + r1 * 1.35 + H * 0.05
    min = [-W, 0, -W]; max = [W, H * 1.02, W]; estSpan = (sep + r1) * 1.85
  } else if (plan === 'pagoda') {
    // Stacked column of 3–4 bulbous minimal-surface reef galleries tapering skyward.
    const tiers = rng.int(3, 4), r0 = H * mix(0.28, 0.37, spread), lobes = rng.int(5, 8)
    const leanX = ca * H * rng.range(0.03, 0.09), leanZ = sa * H * rng.range(0.03, 0.09)
    dEnv = (x, y, z) => {
      const t = clamp(y / H)
      const cx = leanX * Math.sin(t * Math.PI * 0.8), cz = leanZ * Math.sin(t * Math.PI * 0.8)
      const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz), ang = Math.atan2(dz, dx)
      const wave = 0.72 + 0.34 * Math.sin(t * tiers * TAU - Math.PI * 0.4)
      const rad = r0 * mix(1.05, 0.32, t ** 0.9) * wave * (1 + 0.07 * Math.cos(ang * lobes + seed))
      return smax(r - rad, y - H * 0.97, H * 0.055)
    }
    const W = r0 * 1.25 + H * 0.1
    min = [-W, 0, -W]; max = [W, H * 1.02, W]; estSpan = r0 * 1.95
  } else {
    // Tapered cathedral spire leaning gracefully, optionally flanked by 1–2 shorter fused companion chimneys.
    const r0 = H * mix(0.26, 0.35, spread), lean = rng.range(0.06, 0.16) * H
    const main = [
      [[0, 0, 0], [ca * lean * 0.45, H * 0.48, sa * lean * 0.45], r0 * 1.08, r0 * 0.76],
      [[ca * lean * 0.45, H * 0.48, sa * lean * 0.45], [ca * lean, H * 0.9, sa * lean], r0 * 0.76, r0 * 0.34],
    ]
    const nSub = rng.int(1, 2)
    for (let i = 0; i < nSub; i++) {
      const a = a0 + Math.PI * 0.72 + i * 2.1, sh = H * rng.range(0.42, 0.64), sr = r0 * rng.range(0.48, 0.66)
      const bx = Math.cos(a) * r0 * 0.85, bz = Math.sin(a) * r0 * 0.85
      main.push([[bx, 0, bz], [bx + Math.cos(a) * sr * 0.55, sh, bz + Math.sin(a) * sr * 0.55], sr * 1.05, sr * 0.45])
    }
    dEnv = (x, y, z) => {
      let d = 1e3
      for (const s of main) d = smin(d, capsule(x, y, z, s[0], s[1], s[2], s[3]), H * 0.085)
      return d
    }
    const W = r0 * 1.85 + lean + H * 0.06
    min = [-W, 0, -W]; max = [W, H * 1.03, W]; estSpan = r0 * 2.1
  }

  // Solid calcareous reef holdfast base flaring gently into y = 0 so the labyrinth anchors cleanly to the seabed.
  const dFoot = (x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x)
    const fr = footR * (1.1 + 0.18 * Math.sin(a * 5 + seed) + 0.1 * Math.cos(a * 3 - seed))
    const dr = r - fr * (1 - smooth(0, H * 0.14, y) * 0.45), dy = y - H * 0.09
    return dr > 0 && dy > 0 ? Math.hypot(dr, dy) : Math.max(dr, dy)
  }

  // 2. Choose gyroid period & adaptive grid cell size so triangle count stays rich at 1 and well under 45k at 0.2.
  const periodFrac = clamp(g.period ?? 0.32, 0.25, 0.42)
  const lam = H * periodFrac
  const k = TAU / lam
  const baseRes = mix(24, 62, clamp(ctx.detail) ** 0.65)
  // Adjust resolution slightly on wider plans so detail=1 stays ~45k-85k triangles and fast.
  const scaleRes = clamp(0.68 * H / Math.max(estSpan, H * 0.45), 0.78, 1.08)
  const cell = H / (baseRes * scaleRes)
  // Keep wall thick enough (>= 2.6 cells) so surface nets never pinch or flip normals even at low detail.
  const halfW = Math.max(cell * 1.32, lam * mix(0.088, 0.118, clamp(g.wall ?? 0.5)))
  const smoothK = Math.max(cell * 1.6, lam * 0.09)

  // Evaluate gyroid value g and gradient magnitude |grad g| at (x, y, z) with gentle helical twist.
  const gyroidAt = (x, y, z) => {
    const ang = twist * (y / H), ct = Math.cos(ang), st = Math.sin(ang)
    const tx = x * ct - z * st, tz = x * st + z * ct
    const u = tx * k + ox, v = y * k + oy, w = tz * k + oz
    const su = Math.sin(u), cu = Math.cos(u), sv = Math.sin(v), cv = Math.cos(v), sw = Math.sin(w), cw = Math.cos(w)
    const val = su * cv + sv * cw + sw * cu
    const gu = cu * cv - sw * su, gv = cv * cw - su * sv, gw = cw * cu - sv * sw
    const gl = Math.hypot(gu, gv, gw) + 0.08
    return [val, gl]
  }

  const field = (x, y, z) => {
    const env = dEnv(x, y, z)
    // Early-out outside the outer spire + holdfast envelope.
    if (env > smoothK * 2.5 && y > H * 0.22) return env
    const [val, gl] = gyroidAt(x, y, z)
    // Subtle organic surface texture on the minimal surface itself.
    const dWall = Math.abs(val) / (k * gl) - halfW
    let d = smax(env, dWall, smoothK)
    // Fuse solidly into the basal calcareous holdfast near y = 0.
    if (y < H * 0.22) d = smin(d, dFoot(x, y, z), H * 0.05)
    return Math.max(d, -y)
  }

  // 3. Mesh via grounded surface nets (meltGrounded strips any isolated clipped micro-specks!).
  const mouths = []
  m.at()
  meltGrounded(m, {
    min, max, cell, collect: false,
    near: (x, y, z, R) => {
      // Block-sparse culling: skip grid blocks wholly outside both spire envelope and holdfast.
      if (dEnv(x, y, z) > R * 1.35 && (y - R > H * 0.22 || dFoot(x, y, z) > R * 1.35)) return null
      return field
    },
    write(x, y, z, nx, ny, nz) {
      const p = [x, y, z], h = clamp(y / H)
      const env = dEnv(x, y, z)
      const [val, gl] = gyroidAt(x, y, z)
      const normG = clamp(val / (halfW * k * gl + 1e-5), -1, 1)

      // Outer reef skeleton frame vs Tunnel A (val > 0) vs Tunnel B (val < 0)!
      const footMask = smooth(H * 0.11, H * 0.03, y)
      const outer = clamp(Math.max(smooth(-smoothK * 1.3, -smoothK * 0.06, env), footMask))
      const isA = smooth(0.14, 0.58, normG) * (1 - outer * 0.85)
      const isB = smooth(-0.14, -0.58, normG) * (1 - outer * 0.85)
      const deep = smooth(-smoothK * 0.4, -H * 0.14, env) * (1 - footMask)

      // Pale calcified reef skeleton on cut outer rims & base, contrasting vividly with the two coloured tunnel worlds!
      const tex = fbm(x / lam * 2.6 + seed, y / lam * 2.6, z / lam * 2.6, 2)
      const paleRim = mixc(pal.rim, pal.thread, 0.45)
      const skel = mixc(pal.stemAt(clamp(0.1 + h * 0.55 + tex * 0.18)), paleRim, (1 - footMask) * (0.42 + 0.38 * smooth(-smoothK * 0.7, 0, env)))
      const tA = mixc(C.colA, C.deepA, deep * 0.6)
      const tB = mixc(C.colB, C.deepB, deep * 0.6)

      let col = skel
      if (isA > 0.01) col = mixc(col, tA, isA)
      if (isB > 0.01) col = mixc(col, tB, isB)

      // Glow radiates from deep inside both tunnel systems in their two distinct colours (keeping outer rim dark/quiet).
      const dPow = deep ** 1.35
      const glowA = isA * (0.08 + 0.88 * dPow), glowB = isB * (0.08 + 0.88 * dPow)
      const useA = glowA >= glowB
      const glowAmt = Math.max(glowA, glowB) * lit
      const glowCol = useA ? C.g1 : C.g2
      const ph = useA ? 0.22 : 0.72
      const ao = ctx.ground(p) * (0.58 + 0.42 * smooth(-0.5, 0.7, ny)) * (1 - deep * 0.25)

      // Firm reef sponge: gentle height-graded current sway + radial spine breathing pinned at y = 0 (zero floor slip).
      const s = smooth(0, H * 0.12, y), flex = h * 0.12
      m.root([x * (1 - s), y, z * (1 - s)], UP, false).bind(flex, 0.25).flex(0, h, ph)
      m.skin(mix(0.24, 0.72, Math.max(isA, isB)), mix(0.32, 0.78, Math.max(isA, isB)), isB * 0.25)
      m.ink(ctx.mark(col, p, h), ao)
      glowAmt > 0.03 ? m.glow(glowCol, glowAmt) : m.glow()

      // Collect candidate tunnel-mouth rims for delicate colour-matched filtering polyp tufts!
      if (y > H * 0.14 && outer > 0.25 && outer < 0.72 && Math.abs(normG) > 0.45 && ny > -0.25 && rng.chance(0.055 * ctx.detail)) {
        mouths.push({ p, n: [nx, ny, nz], a: normG > 0, flex, h })
      }
    },
  })

  // 4. Sparse colour-matched reef filtering polyp tufts perched right on the tunnel mouths!
  // Every tuft sits embedded at an exact sponge surface vertex so m.finish() binds it with zero float & zero slip.
  const keptMouths = [], minGap = lam * 0.28, maxTufts = ctx.count(42) + 8
  for (const spot of mouths) {
    if (keptMouths.length >= maxTufts) break
    if (keptMouths.some(q => dist(q.p, spot.p) < minGap)) continue
    // Verify clear water just outside the mouth (not tucked inside a tight occluded crevice).
    const testP = mad(spot.p, spot.n, lam * 0.1)
    if (field(testP[0], testP[1], testP[2]) < cell * 0.6) continue
    keptMouths.push(spot)
    const L = lam * rng.range(0.09, 0.15), col = spot.a ? C.colA : C.colB, gCol = spot.a ? C.g1 : C.g2
    const ph = (spot.a ? 0.22 : 0.72) + rng.range(-0.08, 0.08)
    m.at().bind(spot.flex, 0.25).root(spot.p, spot.n, true); m.held = true
    for (let f = 0; f < 3; f++) {
      const d = norm(add(spot.n, mul(rng.dir(), 0.42)))
      turned(m, mad(spot.p, spot.n, -L * 0.18), d, L * 0.12, [[0, -0.4], [0.85, 0], [0.72, 1.8], [0.65, 4.0], [0.95, 6.2], [0, 7.6]], {
        sides: 4,
        paint: v => m.flex(L * 0.45, smooth(0.18, 1, v), ph).skin(0.75, 0.85, 0.2).ink(mixc(col, pal.tip, v * 0.55), 0.65 + 0.35 * v).glow(gCol, smooth(0.45, 1, v) * 0.85 * lit),
      })
    }
    m.held = false
  }
  m.at()
}
