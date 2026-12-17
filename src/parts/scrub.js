// Parts for team scrub: meadow grasses and thicket shrubs, built light enough to plant by the thousand.
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, spiral, surface, tube, turned } from '../core/shapes.js'
import { implicit, limbField } from '../core/implicit.js'
import { Grower } from '../core/skeleton.js'
import { limbTube } from './stems.js'
import { onStems } from './covers.js'
import { blob } from './swell.js'
import { ride } from './ride.js'

/** Scale primary part counts softly with detail so outlines still read at 0.2. */
export const lod = (ctx, n, min = 3, floor = 0.46) => Math.max(min, Math.round(n * mix(floor, 1, ctx.detail)))

/** Minimal rootstock stub for stock.roots(). */
export const foot = r => ({ limbs: [{ nodes: [{ p: [0, 0, 0], r, t: 0, flex: 0, phase: 0 }, { p: [0, r, 0], r, t: 0.1, flex: 0.1, phase: 0 }], depth: 0 }], tips: [] })

const safeNorm = (v, fallback = [0, 1, 0]) => { const l = len(v); return l > 1e-6 ? mul(v, 1 / l) : fallback }
const tint = (c, to, k) => [mix(c[0], to[0], k), mix(c[1], to[1], k), mix(c[2], to[2], k)]

/**
 * Ultra-light single-strip blade or hair written straight to the thin list: 3 tris (2 segs) or 5 tris (3 segs).
 * pts: k >= 3 world points, sides: k - 1 unit width vectors, widths: k - 1 half-widths, paint(v, p).
 */
export function thinStrip(m, pts, sides, widths, paint) {
  const k = pts.length, last = k - 1
  if (k < 3) return
  m.thin(true)
  const base = m.n
  for (let j = 0; j < last; j++) {
    const t = sub(pts[j + 1], pts[Math.max(0, j - 1)]), s = sides[j], nn = safeNorm(cross(s, t)), hw = widths[j], p = pts[j]
    paint(j / last, p)
    m.v(p[0] - s[0] * hw, p[1] - s[1] * hw, p[2] - s[2] * hw, nn[0], nn[1], nn[2])
    m.v(p[0] + s[0] * hw, p[1] + s[1] * hw, p[2] + s[2] * hw, nn[0], nn[1], nn[2])
  }
  const tp = pts[last], tn = safeNorm(cross(sides[last - 1], sub(tp, pts[last - 1])))
  paint(1, tp)
  const tip = m.v(tp[0], tp[1], tp[2], tn[0], tn[1], tn[2])
  for (let j = 0; j < last - 1; j++) { const r0 = base + j * 2, r1 = r0 + 2; m.quad(r0, r1, r1 + 1, r0 + 1) }
  const rL = base + (last - 1) * 2
  m.tri(rL, tip, rL + 1)
  m.thin(false)
}

/** Dark papery basal collar sheathing the foot of a culm, spring or fan. */
export function sheath(ctx, m, base, dir, r, h, ph, flat = 1) {
  const { pal } = ctx, d = safeNorm(dir), side = perp(d)
  m.at().root(base, d, false); m.held = true
  turned(m, base, d, r, [[1.35, 0], [1.15, h / r * 0.45], [0.92, h / r * 0.85], [1.08, h / r]], {
    sides: ctx.sides(7),
    section: flat < 1 ? a => mix(flat, 1, Math.abs(Math.cos(a))) : undefined,
    paint: v => m.bind(0, ph).flex(0).skin(0.25, 0.35).ink(tint(pal.base, pal.stem, v * 0.6), 0.5 + 0.4 * v).glow(),
  })
  m.held = false
  return side
}

/** Low sculpted cushion or rootstock mound sitting cleanly on y = 0. */
export function mound(ctx, m, rx, rz, h, seed, { topTone = 0.25, glowSeam = 0 } = {}) {
  const { pal } = ctx, nu = ctx.k(24, 10), nv = ctx.k(10, 5)
  const heightAt = (x, z) => {
    const q = Math.hypot(x / rx, z / rz)
    if (q >= 1) return 0
    const bump = 1 + 0.16 * fbm(x / rx * 2.4 + seed, 0.5, z / rz * 2.4 + seed, 3)
    return Math.max(0, h * (1 - q * q) ** 0.85 * bump)
  }
  m.at().root([0, 0, 0], [0, 1, 0], false)
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, q = 1 - v, w = 0.9 + 0.06 * Math.sin(a * 5 + seed) + 0.04 * Math.cos(a * 3 - seed * 2)
    const x = Math.cos(a) * rx * q * w, z = Math.sin(a) * rz * q * w
    return [x, v === 0 ? 0 : Math.max(0.002 * h, heightAt(x, z)), z]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const k = fbm(p[0] / rx * 3 + seed, p[1] / Math.max(h, 1e-3), p[2] / rz * 3, 2)
      const c = tint(pal.base, pal.stemAt(clamp(topTone + v * 0.4 + k * 0.3)), smooth(0, 0.45, v))
      m.bind(0, 0).flex(0).skin(0.25, 0.3).ink(ctx.mark(c, p, v * 0.3), 0.45 + 0.5 * v).glow(pal.glow, glowSeam * smooth(0.1, 0.5, -k) * ctx.lit)
    },
  })
  return heightAt
}

/** Arching keeled grass blade: thin 3-column V-folded strip tapering smoothly to a point. */
export function archBlade(ctx, m, base, yaw, L, W, { pitch = 0.22, arch = 1.5, twist = 0, keel = 0.28, edgeGlow = 0, tipGlow = 0, ph = 0, wind = null, nv: nvIn = 10 } = {}) {
  const { pal, height: H } = ctx, nv = ctx.k(nvIn, 5)
  const out = [Math.cos(yaw), 0, Math.sin(yaw)], side0 = [-Math.sin(yaw), 0, Math.cos(yaw)]
  let p = [base[0], Math.max(0, base[1]), base[2]], d = norm([out[0] * Math.sin(pitch), Math.cos(pitch), out[2] * Math.sin(pitch)])
  const path = []
  for (let j = 0; j <= nv; j++) {
    const t = j / nv
    path.push({ p, d })
    p = mad(p, d, L / nv)
    if (p[1] < 0.004 * H) { p = [p[0], 0.004 * H, p[2]]; if (d[1] < 0) d = safeNorm([d[0], 0.05, d[2]], out) }
    d = rotate(d, side0, -(arch * (0.45 + 0.9 * t)) / nv)
    if (wind) d = steer(d, wind, 0.45 * t / nv)
    d = safeNorm(d, out)
  }
  m.at().root(base, [0, 1, 0], true); m.held = true
  surface(m, 2, nv, (u, v) => {
    const j = Math.round(v * nv), f = path[j], x = (u - 0.5) * 2
    const s = safeNorm(add(side0, mul(cross(f.d, side0), twist * v)), side0), nn = safeNorm(cross(s, f.d))
    const w = W * (0.65 + 0.42 * Math.sin(Math.PI * Math.min(1, v * 0.72 + 0.14))) * (1 - v ** 1.4) + W * 0.04 * (1 - v)
    return add(f.p, add(mul(s, x * w), mul(nn, Math.abs(x) * w * keel * (1 - v * 0.5))))
  }, {
    thin: true,
    paint: (u, v, p) => {
      const x = Math.abs(u - 0.5) * 2, mid = 1 - x
      const c = tint(pal.base, pal.leafAt(clamp(0.12 + v * 0.85)), smooth(0, 0.22, v))
      const g = (edgeGlow * x * (0.3 + 0.7 * v) + tipGlow * smooth(0.68, 1, v) + edgeGlow * 0.4 * mid * v) * ctx.lit
      m.bind(v * 0.22, ph).flex(L * 0.24, v, ph).skin(0.65, 0.45).ink(ctx.mark(c, p, v), 0.42 + 0.58 * smooth(0, 0.28, v)).glow(g > 0.02 ? (tipGlow > edgeGlow ? pal.glow2 : pal.glow) : null, clamp(g))
    },
  })
  m.held = false
}

/** Tall sheathed reed culm crowned by a billowing silky plume whose hair tips glow. */
export function silkyPlume(ctx, m, base, yaw, L, { arch = 0.7, windDir = [1, 0, 0], windPull = 0.35, plumeFrac = 0.46, hairs = 160, plumeW = 0.16, ph = 0 } = {}) {
  const { rng, pal, height: H } = ctx, N = ctx.k(20, 8), r0 = Math.max(H * 0.005, L * 0.011)
  const out = [Math.cos(yaw), 0, Math.sin(yaw)], side = [-Math.sin(yaw), 0, Math.cos(yaw)]
  let p = [base[0], 0, base[2]], d = norm([out[0] * 0.18, 1, out[2] * 0.18])
  const pts = [], dirs = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p); dirs.push(d)
    p = mad(p, d, L / N)
    if (p[1] < 0.04 * H && i > 1) p = [p[0], 0.04 * H, p[2]]
    d = rotate(d, side, -(arch * (0.3 + 1.3 * t)) / N)
    d = steer(d, norm([windDir[0], -0.15, windDir[2]]), windPull * (0.2 + 1.1 * t) / N)
    d = safeNorm(d, [0, 1, 0])
  }
  sheath(ctx, m, base, dirs[0], r0 * 1.4, L * 0.14, ph)
  m.at().root(base, [0, 1, 0], false); m.held = true
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(6), cap: 'point',
    radius: t => r0 * (1.15 - 0.85 * t ** 0.8) * (1 + 0.18 * Math.exp(-(((t * 3.5) % 1 - 0.5) ** 2) * 80)),
    paint: (t, a, q) => {
      const node = Math.exp(-(((t * 3.5) % 1 - 0.5) ** 2) * 90)
      const c = tint(pal.stemAt(clamp(t * 0.95)), pal.rim, node * 0.55)
      m.bind(t * 0.9, ph).flex(0).skin(0.35, 0.5).ink(ctx.mark(c, q, t), ctx.ground(q)).glow(pal.glow, t > 1 - plumeFrac ? (t - (1 - plumeFrac)) * 0.4 * ctx.lit : 0)
    },
  })
  m.held = false

  // Build sub-rachises along the upper plume so it billows like real pampas grass.
  const tStart = 1 - plumeFrac, segs = ctx.detail > 0.38 ? 4 : 2
  const hairTotal = Math.max(24, Math.round(hairs * mix(0.24, 1, ctx.detail)))
  const comb = norm([windDir[0] * 0.9 + out[0] * 0.35, -0.32, windDir[2] * 0.9 + out[2] * 0.35])
  const subBranches = lod(ctx, 6, 3, 0.5)
  const anchors = []
  for (let i = 0; i < subBranches; i++) {
    const q = (i + 0.3) / subBranches, t = mix(tStart, 0.86, q), idx = Math.min(N, Math.round(t * N))
    const a = i * GOLDEN + ph * 9, ax = perp(dirs[idx]), ay = cross(dirs[idx], ax)
    const radial = add(mul(ax, Math.cos(a)), mul(ay, Math.sin(a)))
    const sDir = norm(add(add(dirs[idx], mul(radial, 0.65)), mul(comb, 0.55)))
    const sLen = L * plumeW * 0.95 * Math.sin(Math.PI * (0.15 + q * 0.8)) ** 0.7
    const sp = [pts[idx], mad(pts[idx], sDir, sLen * 0.5), mad(mad(pts[idx], sDir, sLen), comb, sLen * 0.25)]
    m.at().root(pts[idx], sDir, true); m.held = true
    tube(m, sp, {
      keepRoot: true, sides: 4, cap: 'point', radius: u => r0 * 0.28 * (1 - u * 0.7),
      paint: u => m.bind(t * 0.9, ph).flex(sLen * 0.45, u * 0.5, ph + q * 0.2).skin(0.65, 0.4).ink(pal.threadAt(0.2 + u * 0.6)).glow(pal.glow, u * 0.25 * ctx.lit),
    })
    m.held = false
    anchors.push({ p0: sp[0], p1: sp[1], p2: sp[2], dir: sDir, t, len: sLen, ph: ph + q * 0.2 })
  }

  for (let i = 0; i < hairTotal; i++) {
    const onSub = i % 3 !== 0 && anchors.length > 0
    let p0, bDir, tAlong, hLen, hPh
    if (onSub) {
      const b = anchors[i % anchors.length], u = rng.range(0.15, 0.98)
      p0 = u < 0.5 ? lerp(b.p0, b.p1, u * 2) : lerp(b.p1, b.p2, (u - 0.5) * 2)
      bDir = b.dir; tAlong = b.t; hLen = L * plumeW * mix(0.85, 0.35, u) * rng.range(0.7, 1.25); hPh = b.ph + u * 0.15
    } else {
      const q = (i + rng.next()) / hairTotal
      tAlong = mix(tStart, 0.99, q)
      const f = tAlong * N, k = Math.min(N - 1, Math.floor(f))
      p0 = lerp(pts[k], pts[k + 1], f - k); bDir = dirs[k]
      // Plume envelope: full at the base, tapering gracefully to a silky spire tip.
      const env = Math.sin(Math.PI * clamp(q * 0.88 + 0.1)) ** 0.65 * (1.15 - q * 0.55)
      hLen = L * plumeW * env * rng.range(0.75, 1.3); hPh = ph + q * 0.35
    }
    const a = i * GOLDEN + ph * 13, x = perp(bDir), z = cross(bDir, x)
    const rad = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)))
    let hd = safeNorm(add(add(mul(bDir, 0.45), mul(rad, 0.85)), mul(comb, 0.65)))
    const hPts = [p0], hSides = [], hW = [], hw0 = Math.max(H * 0.0022, hLen * 0.036 * mix(1.45, 1, ctx.detail))
    let hp = p0
    const s0 = safeNorm(cross(hd, comb), perp(hd))
    for (let s = 1; s <= segs; s++) {
      const v = s / segs
      hp = mad(hp, hd, hLen / segs)
      if (hp[1] < 0.02 * H) hp = [hp[0], 0.02 * H, hp[2]]
      hPts.push(hp)
      // Twist strip slightly along length so hairs catch light from every side.
      const sw = rotate(s0, hd, (s - 1) * 0.45 + (i % 2 ? 0.5 : -0.5))
      hSides.push(safeNorm(sub(sw, mul(hd, dot(sw, hd))), perp(hd)))
      const uPrev = (s - 1) / segs
      hW.push(hw0 * (1 - uPrev * 0.45 + (uPrev > 0.65 ? 0.35 : 0)))
      hd = safeNorm(steer(hd, comb, 0.55 / segs))
    }
    m.at().root(p0, comb, true); m.held = true
    thinStrip(m, hPts, hSides, hW, v => {
      const endLit = smooth(0.58, 1, v)
      const c = pal.threadAt(clamp(0.15 + v * 0.85))
      m.bind(tAlong * 0.9, ph).flex(hLen * 0.55, v, hPh).skin(0.88, 0.45).ink(c, 0.65 + 0.35 * v).glow(v > 0.72 ? pal.glow2 : pal.glow, (0.06 + endLit * 0.88) * ctx.lit)
    })
    m.held = false
  }
}

/** A flat folded fan of sword blades (irises/flax) with lit midribs, edges, splits and tip curls. */
export function swordFan(ctx, m, base, yaw, fanTilt, H, { blades = 7, width = 0.085, fanSpread = 0.72, splitChance = 0.35, curlAmt = 0.6, bud = false, ph = 0 } = {}) {
  const { rng, pal } = ctx, n = lod(ctx, blades, 4, 0.55)
  const fx = [Math.cos(yaw), 0, Math.sin(yaw)]
  const fy = norm(rotate([0, 1, 0], fx, fanTilt)), fz = cross(fx, fy)
  // Clasp sheath embracing the flattened equitant base.
  sheath(ctx, m, base, fy, H * width * 0.65, H * 0.14, ph, 0.32)

  for (let i = 0; i < n; i++) {
    const uFan = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, absU = Math.abs(uFan)
    const L = H * mix(1.04, 0.58, absU ** 1.3) * rng.range(0.88, 1.1)
    const W = H * width * mix(1.1, 0.72, absU) * rng.range(0.88, 1.12)
    // Nest leaves tightly back-to-front like a hand of cards so bases never fight.
    const layer = (i - (n - 1) / 2) * W * 0.11
    const p0 = add(base, add(mul(fx, uFan * W * 0.32), mul(fz, layer)))
    const fanAng = uFan * fanSpread * rng.range(0.88, 1.14)
    const initDir = norm(add(mul(fy, Math.cos(fanAng)), mul(fx, Math.sin(fanAng))))
    const doSplit = absU > 0.15 && rng.chance(splitChance)
    const doCurl = !doSplit && rng.chance(0.45 * curlAmt)
    const splitAt = doSplit ? rng.range(0.56, 0.76) : 1
    const archOut = (0.28 + absU * 0.95) * rng.range(0.75, 1.25), droopSide = rng.range(-0.18, 0.18) * uFan
    const N = ctx.k(doSplit ? 10 : 14, 6), step = (L * splitAt) / N
    const path = []; let p = p0, d = initDir
    const bendAxis = safeNorm(cross(initDir, fz), fx)
    for (let j = 0; j <= N; j++) {
      const v = (j / N) * splitAt
      path.push({ p, d, v })
      p = mad(p, d, step)
      if (p[1] < 0.005 * H) { p = [p[0], 0.005 * H, p[2]]; if (d[1] < 0) d = safeNorm([d[0], 0.06, d[2]], fx) }
      // Bend slightly out of the fan plane as the sword arches, curling sharply at tip if curled.
      const curlStep = doCurl && v > 0.68 ? (v - 0.68) * curlAmt * 14 : 0
      d = rotate(d, fz, -uFan * archOut * 0.6 / N)
      d = rotate(d, bendAxis, (droopSide * 0.8 + curlStep * (i % 2 ? 1 : -1)) / N)
      d = safeNorm(d, fy)
    }

    const bladeWidth = v => W * (0.46 + 0.54 * Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.78 + 0.15))) ** 0.72) * Math.sqrt(Math.max(0.004, 1 - Math.max(0, (v - 0.65) / 0.35) ** 2.1))
    const bPh = ph + i / n * 0.25
    m.at().root(p0, fy, true); m.held = true
    surface(m, 4, N, (u, v) => {
      const j = Math.round(v * N), q = path[j], x = (u - 0.5) * 2
      const w = bladeWidth(q.v) * 0.5
      const s = safeNorm(cross(q.d, fz), fx), nn = safeNorm(cross(s, q.d), fz)
      // Base folds into a crisp equitant V-crease, opening higher up into a keeled sword.
      const fold = (1 - smooth(0, 0.34, q.v)) * 0.72 + 0.16
      const keel = (1 - Math.abs(x)) * w * fold
      return add(q.p, add(mul(s, x * w * (1 - fold * 0.3)), mul(nn, keel)))
    }, {
      thin: true,
      paint: (u, v, q) => {
        const vv = v * splitAt, x = Math.abs(u - 0.5) * 2
        const mid = 1 - smooth(0, 0.22, x), edge = smooth(0.76, 1, x)
        const c = tint(pal.base, pal.leafAt(clamp(0.14 + vv * 0.82)), smooth(0, 0.2, vv))
        const glowAmt = (mid * 0.62 + edge * 0.78 + smooth(0.86, 1, vv) * 0.4) * (0.3 + 0.7 * vv) * ctx.lit
        m.bind(vv * 0.35, ph).flex(L * 0.15, vv, bPh).skin(0.68, 0.58, 0.08).ink(ctx.mark(c, q, vv), 0.4 + 0.6 * smooth(0, 0.25, vv)).glow(edge > mid ? pal.glow2 : pal.glow, clamp(glowAmt))
      },
    })

    // Real geometric split tips: two diverging curled tines sharing the exact split cross-section.
    if (doSplit) {
      const end = path[N], wSplit = bladeWidth(splitAt) * 0.5
      const sEnd = safeNorm(cross(end.d, fz), fx), nEnd = safeNorm(cross(sEnd, end.d), fz)
      const foldEnd = 0.16, M = ctx.k(7, 4), remL = L * (1 - splitAt)
      for (const sideSign of [-1, 1]) {
        const rootOff = add(mul(sEnd, sideSign * wSplit * 0.48), mul(nEnd, 0.5 * wSplit * foldEnd))
        let tp = add(end.p, rootOff), td = safeNorm(add(end.d, add(mul(sEnd, sideSign * 0.22), mul(nEnd, sideSign * 0.14))))
        const tPath = []
        for (let j = 0; j <= M; j++) {
          const uT = j / M, vv = mix(splitAt, 1, uT)
          tPath.push({ p: tp, d: td, v: vv, u: uT })
          tp = mad(tp, td, remL / M)
          if (tp[1] < 0.006 * H) tp = [tp[0], 0.006 * H, tp[2]]
          td = rotate(td, fz, -sideSign * (0.4 + curlAmt * 0.9) * uT / M)
          td = rotate(td, sEnd, sideSign * (0.6 + curlAmt * 1.6) * uT / M)
          td = safeNorm(td, end.d)
        }
        surface(m, 2, M, (u, v) => {
          const j = Math.round(v * M), q = tPath[j], x = (u - 0.5) * 2
          const w = wSplit * 0.48 * (1 - q.u ** 1.3) + W * 0.012 * (1 - q.u)
          const ts = safeNorm(cross(q.d, fz), sEnd), tn = safeNorm(cross(ts, q.d), nEnd)
          return add(q.p, add(mul(ts, x * w), mul(tn, (1 - Math.abs(x)) * w * 0.16)))
        }, {
          thin: true,
          paint: (u, v, q) => {
            const vv = mix(splitAt, 1, v), x = Math.abs(u - 0.5) * 2
            const c = pal.leafAt(clamp(0.14 + vv * 0.86))
            m.bind(vv * 0.35, ph).flex(L * 0.15, vv, bPh + sideSign * 0.05).skin(0.75, 0.62, 0.1).ink(ctx.mark(c, q, vv), 0.85 + 0.15 * v).glow(pal.glow2, (0.35 + x * 0.55) * (0.6 + 0.4 * v) * ctx.lit)
          },
        })
      }
    }
    m.held = false
  }

  // Optional jewel-like central flower-spear for medium-scale contrast.
  if (bud) {
    const sH = H * rng.range(0.68, 0.96), r = H * 0.012
    const pts = curve([base, mad(base, fy, sH * 0.5), add(mad(base, fy, sH), mul(fx, H * rng.range(-0.08, 0.08)))], ctx.k(10, 5))
    const e = pts[pts.length - 1], d = safeNorm(sub(e, pts[pts.length - 2]), fy)
    m.at().root(base, fy, false); m.held = true
    tube(m, pts, { keepRoot: true, sides: ctx.sides(6), cap: 'none', radius: t => r * (1.2 - 0.4 * t), paint: t => m.bind(t * 0.4, ph).flex(0).skin(0.45, 0.6).ink(pal.stemAt(0.3 + t * 0.7)).glow(pal.glow, t * 0.25 * ctx.lit) })
    m.held = false
    m.at(frame(e, d), H * 0.045).bind(0.4, ph)
    turned(m, [0, 0, 0], [0, 1, 0], 1, [[0.35, 0], [0.85, 0.7], [0.95, 1.5], [0.55, 2.5], [0, 3.4]], {
      sides: ctx.sides(7), section: a => 1 + 0.14 * Math.cos(a * 3),
      paint: v => m.flex(0.18, v, ph).skin(0.78, 0.75, 0.2).ink(pal.discAt(0.2 + v * 0.8)).glow(pal.glow2, (0.3 + v * 0.65) * ctx.lit),
    })
    m.at()
  }
}

/** Hanging clear fluted bubble with a dressed calyx and a lit seed moving as one lantern. */
export function glassBubble(ctx, m, stemPt, stemFlex, stemPh, hangLen, R, ph, { ribs = 8, twin = false } = {}) {
  const { pal, height: H } = ctx
  if (stemPt[1] < R * 2.5 + 0.045 * H) return
  const maxHang = Math.max(0.015 * H, stemPt[1] - R * 2.45 - 0.03 * H)
  const L = Math.min(hangLen, maxHang)
  const mid = [stemPt[0] + (ctx.drift[0] * 0.2) * L, stemPt[1] - L * 0.52, stemPt[2] + (ctx.drift[2] * 0.2) * L]
  const calyxPt = [stemPt[0] + (ctx.drift[0] * 0.35) * L, stemPt[1] - L, stemPt[2] + (ctx.drift[2] * 0.35) * L]
  const amp = Math.min(H * 0.28, L * 0.75 + R * 0.9)

  // Hair-thin pedicel swinging smoothly from 0 at the stem to 0.78 at the calyx.
  m.at().root(stemPt, [0, -1, 0], true); m.held = true
  tube(m, [stemPt, mid, calyxPt], {
    keepRoot: true, sides: 4, cap: 'none', radius: t => Math.max(H * 0.0014, R * 0.055 * (1.2 - 0.3 * t)),
    paint: t => m.bind(stemFlex, stemPh).flex(amp, t * 0.78, ph).skin(0.55, 0.5).ink(pal.threadAt(0.2 + t * 0.6)).glow(pal.glow, 0.15 * ctx.lit),
  })
  m.held = false

  // Calyx, internal glowing seed and clear fluted bladder ride as one unit so the seed never clips.
  ride(m, p => [amp, clamp(0.78 + clamp((calyxPt[1] - p[1]) / (R * 2.3)) * 0.22), ph, calyxPt], () => {
    const f = frame(calyxPt, [0, -1, 0])
    m.at(f, R).bind(stemFlex, stemPh)
    // Dressed calyx hood (strictly increasing height so normals face outward).
    turned(m, [0, -0.04, 0], [0, 1, 0], 0.36, [[0.22, 0], [0.58, 0.32], [1.12, 0.85], [1.02, 1.25], [0.82, 1.48]], {
      sides: ctx.sides(6),
      paint: v => m.skin(0.35, 0.55).ink(pal.stemAt(0.45 + v * 0.45), 0.65 + 0.35 * v).glow(pal.glow, 0.12 * ctx.lit),
    })
    // Internal suspended lit seed (or twin seeds) inside the clear shell.
    const seeds = twin ? [[-0.24, 1.05, 0.06], [0.24, 1.25, -0.06]] : [[0, 1.12, 0]]
    for (const sp of seeds) {
      tube(m, [[0, 0.22, 0], [sp[0] * 0.5, sp[1] * 0.65, sp[2] * 0.5], sp], {
        sides: 4, cap: 'none', radius: () => 0.04,
        paint: t => m.skin(0.6, 0.7).ink(pal.threadAt(t)).glow(pal.glow, (0.35 + 0.5 * t) * ctx.lit),
      })
      turned(m, [sp[0], sp[1] - 0.18, sp[2]], [0, 1, 0], twin ? 0.24 : 0.32, PROFILES.drop, {
        sides: ctx.sides(7),
        paint: v => m.skin(0.75, 0.9, 0.15).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * ctx.lit),
      })
    }
    // Translucent ribbed teardrop shell.
    const nu = ctx.k(16, 8), nv = ctx.k(10, 5)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI
      const tear = Math.max(0, Math.sin(b)) ** 0.85 * (0.48 + 0.62 * Math.max(0, Math.sin(v * Math.PI * 0.78)))
      const fl = 1 + 0.065 * Math.abs(Math.cos(a * ribs / 2)) ** 2 * Math.sin(b)
      const r = tear * fl
      return [Math.cos(a) * r, 0.18 + (1 - Math.cos(b)) * 1.04, Math.sin(a) * r]
    }, {
      loop: true, glass: true,
      paint: (u, v) => {
        const rib = Math.abs(Math.cos(u * TAU * ribs / 2)) ** 10 * Math.sin(v * Math.PI)
        m.skin(0.92 - rib * 0.35, 0.96, 0.32).ink(pal.discAt(clamp(0.3 + v * 0.65))).glow(pal.glow, (rib * 0.35 + smooth(0.84, 1, v) * 0.22) * ctx.lit)
      },
    })
    m.at()
  })
}

/** Helical spring stem (corkscrew rush) with dressed basal sheath and glowing dorsal ridge. */
export function springStem(ctx, m, base, dir, L, { r0 = 0.015, coilR = 0.07, turns = 3.2, tighten = 0, arch = 0.35, ph = 0, hand = 1 } = {}) {
  const { rng, pal, height: H } = ctx
  const N = ctx.k(Math.round(22 + turns * 14), Math.max(14, Math.round(turns * 7)))
  const spine = []; let p = [base[0], 0, base[2]], d = safeNorm(dir, [0, 1, 0])
  const tiltAxis = perp(d), q0 = rng.range(0, TAU)
  for (let i = 0; i <= N; i++) {
    const t = i / N
    spine.push(p)
    p = mad(p, d, L / N)
    if (p[1] < 0.015 * H && i > 0) p = [p[0], 0.015 * H, p[2]]
    d = rotate(d, tiltAxis, (arch * (0.5 + t)) / N)
    d = safeNorm(add(d, [Math.cos(q0 + t * 4) * 0.04, 0.02, Math.sin(q0 + t * 4) * 0.04]), [0, 1, 0])
  }
  const fs = frames(spine), pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, f = fs[i]
    const ramp = smooth(0, 0.14, t)
    const ang = q0 + hand * turns * TAU * (t + tighten * 0.35 * t * t)
    const rr = coilR * ramp * mix(1, clamp(1 - tighten * 0.55, 0.28, 1.45), t)
    const pt = add(f.o, add(mul(f.x, Math.cos(ang) * rr), mul(f.z, Math.sin(ang) * rr)))
    pts.push([pt[0], Math.max(0.008 * H, pt[1]), pt[2]])
  }
  sheath(ctx, m, base, dir, r0 * 1.55, Math.min(L * 0.16, H * 0.14), ph)
  m.at().root(base, dir, false); m.held = true
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(7), cap: 'point',
    radius: t => r0 * (1.1 - 0.72 * t ** 0.85),
    section: a => 1 + 0.09 * Math.cos(a * 4),
    paint: (t, a, q) => {
      const ridge = Math.max(0, Math.cos(a - t * 4)) ** 8
      const tip = smooth(0.84, 1, t)
      const c = tint(pal.base, pal.leafAt(clamp(0.15 + t * 0.85)), smooth(0, 0.16, t))
      m.bind(t, ph).flex(L * 0.13, t, ph).skin(0.45, 0.65, 0.08).ink(ctx.mark(c, q, t), ctx.ground(q)).glow(tip > 0.4 ? pal.glow2 : pal.glow, clamp(ridge * 0.5 + tip * 0.85) * ctx.lit)
    },
  })
  // Tiny glowing growing bud at the coil's tip.
  const endDir = safeNorm(sub(pts[N], pts[N - 1]), [0, 1, 0])
  turned(m, pts[N], endDir, r0 * 0.85, PROFILES.drop, {
    sides: ctx.sides(6),
    paint: v => m.bind(1, ph).flex(L * 0.13, 1, ph).skin(0.75, 0.85).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * ctx.lit),
  })
  m.held = false
}

/** One-sided comb of glowing curved teeth held out like a flag along windDir. */
export function combFlag(ctx, m, attachPt, stemDir, windDir, L, { teeth = 16, toothLen = 0.25, upTeeth = false, bow = 0.25, stemFlex = 0.8, stemPh = 0, combPh = 0 } = {}) {
  const { pal, height: H } = ctx
  const N = ctx.k(12, 6), wDir = safeNorm([windDir[0], 0, windDir[2]], [1, 0, 0])
  const side = safeNorm(cross([0, 1, 0], wDir), [0, 0, 1])
  // Dressed sheathing bract at the elbow.
  m.at().root(attachPt, stemDir, true); m.held = true
  const bUp = norm(add(mul(stemDir, 0.75), mul(wDir, 0.65))), bSide = safeNorm(cross(bUp, wDir), side)
  const bractL = Math.min(L * 0.26, H * 0.1)
  thinStrip(m, [attachPt, mad(attachPt, bUp, bractL * 0.55), mad(attachPt, bUp, bractL)], [bSide, bSide], [bractL * 0.24, bractL * 0.14], v => {
    m.bind(stemFlex, stemPh).flex(bractL * 0.2, v, combPh).skin(0.55, 0.45).ink(pal.stemAt(0.4 + v * 0.5)).glow(pal.glow, v * 0.2 * ctx.lit)
  })

  // Curved rachis (comb spine) streaming out along wDir.
  const pts = []; let p = attachPt, d = norm([wDir[0], upTeeth ? -0.06 : 0.32, wDir[2]])
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p)
    p = mad(p, d, L / N)
    if (p[1] < 0.04 * H) p = [p[0], 0.04 * H, p[2]]
    d = rotate(d, side, (upTeeth ? -bow : bow) * (0.4 + 0.9 * t) / N)
    d = safeNorm(d, wDir)
  }
  const r0 = Math.max(H * 0.004, L * 0.028)
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(5), flat: 0.58, cap: 'point',
    radius: t => r0 * (1.15 - 0.8 * t ** 0.8),
    paint: t => m.bind(clamp(stemFlex + t * 0.08), stemPh).flex(0).skin(0.45, 0.55).ink(pal.stemAt(0.4 + t * 0.55)).glow(pal.glow, (0.2 + 0.35 * t) * ctx.lit),
  })

  // One-sided row of parallel lit teeth combed the same way, rooted cleanly to the rachis.
  const nTeeth = lod(ctx, teeth, 7, 0.44), tProf = [[0.55, 0], [0.85, 0.85], [0.35, 3.0], [0, 5.8]]
  for (let i = 0; i < nTeeth; i++) {
    const q = (i + 0.5) / nTeeth, t = mix(0.06, 0.95, q), f = t * N, k = Math.min(N - 1, Math.floor(f))
    const p0 = lerp(pts[k], pts[k + 1], f - k)
    const tang = safeNorm(sub(pts[Math.min(N, k + 1)], pts[Math.max(0, k - 1)]), wDir)
    const env = Math.sin(Math.PI * clamp(q * 0.86 + 0.12)) ** 0.55
    const tLen = Math.min(p0[1] - 0.02 * H, L * toothLen * env)
    if (tLen < H * 0.01) continue
    const tDir = safeNorm(add(mul([0, upTeeth ? 1 : -1, 0], 0.86), mul(tang, 0.48)))
    const tScale = tLen / 5.8, tPh = combPh + q * 0.85, tFlex = clamp(stemFlex + t * 0.08)
    m.root(p0, tDir, true)
    turned(m, p0, tDir, tScale, tProf, {
      sides: 3,
      bend: v => mul(wDir, v * v * tLen * 0.34),
      paint: v => {
        const tip = smooth(0.45, 1, v)
        const c = pal.nubAt(clamp(0.15 + v * 0.85))
        m.bind(tFlex, stemPh).flex(tLen * 0.38, v, tPh).skin(0.72, 0.65, 0.12).ink(c, 0.55 + 0.45 * v).glow(v > 0.65 ? pal.glow2 : pal.glow, (0.15 + tip * 0.8) * ctx.lit)
      },
    })
  }
  m.held = false
}

/** Crisp 3D star-rosette of succulent scales for domescrub. */
export function starRosette(ctx, m, p, up, size, ph, { petals = 5, double = true } = {}) {
  const { pal } = ctx, f = frame(p, up), rings = double && ctx.detail > 0.38 ? 2 : 1
  m.at(f, size).bind(clamp(p[1] / ctx.height) * 0.12, ph).thin(true)
  m.flex(0, 0, ph).skin(0.55, 0.5).ink(pal.throat, 0.7).glow(pal.glow2, 0.55 * ctx.lit)
  const cIdx = m.v(0, 0.12, 0, 0, 1, 0)
  for (let r = 0; r < rings; r++) {
    const s = r === 0 ? 1 : 0.58, cup = r === 0 ? 0.28 : 0.68, rot = r * Math.PI / petals + ph * TAU
    for (let i = 0; i < petals; i++) {
      const a = rot + (i / petals) * TAU, ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca
      const hw = Math.sin(Math.PI / petals) * 0.48 * s
      const nn = norm([-ca * cup * 0.45, 1, -sa * cup * 0.45])
      const midC = pal.leafAt(clamp(0.32 + r * 0.25))
      m.flex(0.12, 0.45, ph + i / petals).skin(0.62, 0.48).ink(midC, 0.72 + r * 0.2).glow(pal.glow, r * 0.18 * ctx.lit)
      const lIdx = m.v(ca * 0.44 * s - tx * hw, 0.15 + cup * 0.18, sa * 0.44 * s - tz * hw, nn[0], nn[1], nn[2])
      const rIdx = m.v(ca * 0.44 * s + tx * hw, 0.15 + cup * 0.18, sa * 0.44 * s + tz * hw, nn[0], nn[1], nn[2])
      m.flex(0.16, 1, ph + i / petals).ink(pal.discAt(0.68 + r * 0.25), 0.95).glow(r ? pal.glow2 : pal.glow, (r ? 0.48 : 0.18) * ctx.lit)
      const tIdx = m.v(ca * s, 0.1 + cup * 0.55 * s, sa * s, nn[0], nn[1], nn[2])
      m.tri(cIdx, lIdx, tIdx); m.tri(cIdx, tIdx, rIdx)
    }
  }
  m.thin(false); m.at()
}

/** Tiny cupped blossom (star, bell, or plume) for fountainbush sleeves and ribbonbush notches. */
export function cupFloret(ctx, m, p, dir, size, kind, bindFlex, bindPh, ownPh, { worldAmp = 0, along = 0 } = {}) {
  const { pal } = ctx, f = frame(p, dir), petals = kind === 'star' ? 5 : kind === 'bell' ? 4 : 3
  m.at(f, size).bind(bindFlex, bindPh).thin(true)
  const amp = worldAmp / Math.max(size, 1e-4)
  m.flex(amp, along, ownPh).skin(0.85, 0.6).ink(pal.throat, 0.9).glow(pal.glow2, 0.85 * ctx.lit)
  const cIdx = m.v(0, 0.08, 0, 0, 1, 0)
  for (let i = 0; i < petals; i++) {
    const a = ownPh * TAU + (i / petals) * TAU, ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca
    const reach = kind === 'bell' ? 0.68 : kind === 'plume' ? (i === 0 ? 1.25 : 1.05) : 1.0
    const rise = kind === 'bell' ? 1.15 : kind === 'plume' ? 0.72 : 0.45
    const hw = kind === 'bell' ? 0.44 : kind === 'plume' ? (i === 0 ? 0.45 : 0.28) : 0.34
    const nn = norm([-ca * (kind === 'bell' ? 0.8 : 0.35), 1, -sa * (kind === 'bell' ? 0.8 : 0.35)])
    m.flex(amp + 0.15, clamp(along + 0.12), ownPh + i / petals).skin(0.9, 0.55).ink(pal.discAt(0.45 + i * 0.08), 0.88).glow(pal.glow, 0.42 * ctx.lit)
    const lIdx = m.v(ca * reach * 0.46 - tx * hw, rise * 0.55, sa * reach * 0.46 - tz * hw, nn[0], nn[1], nn[2])
    const rIdx = m.v(ca * reach * 0.46 + tx * hw, rise * 0.55, sa * reach * 0.46 + tz * hw, nn[0], nn[1], nn[2])
    m.flex(amp + 0.25, clamp(along + 0.24), ownPh + i / petals).ink(pal.rim, 1).glow(pal.glow2, 0.78 * ctx.lit)
    const tIdx = m.v(ca * reach, rise, sa * reach, nn[0], nn[1], nn[2])
    m.tri(cIdx, lIdx, tIdx); m.tri(cIdx, tIdx, rIdx)
  }
  m.thin(false); m.at()
}

/** Dichotomous or palmate velvet antler skeleton. */
export function antlerSkeleton(rng, g, H, kind) {
  const G = new Grower(rng), r0 = H * g.girth, racks = kind === 'thicket' ? Math.max(3, Math.round(g.arms)) : kind === 'stag' ? rng.int(2, 3) : 1
  const maxTier = kind === 'thicket' ? 2 : Math.round(g.tiers) + (kind === 'candelabra' ? 1 : 0)
  const maxLimbs = kind === 'thicket' ? 38 : 34
  const fork = (from, dir, L, rad, level, yaw) => {
    const last = level >= maxTier || G.limbs.length >= maxLimbs - 2
    const steps = last ? 6 : 5
    const upBias = kind === 'stag' ? 0.48 : kind === 'candelabra' ? 0.62 : 0.35
    const limb = G.limb(from.p, dir, L, {
      r0: rad, r1: rad * (last ? (kind === 'palmate' ? 0.72 : 0.58) : 0.78), steps, wander: g.wander * 0.45,
      rise: upBias - g.droop * 0.35, depth: level, from, tip: last,
    })
    if (last) return
    const e = limb.nodes[limb.nodes.length - 1]
    const n = kind === 'palmate' && level >= maxTier - 1 ? rng.int(3, 4) : (rng.chance(0.22) && G.limbs.length < maxLimbs - 8 ? 3 : 2)
    const ax = safeNorm(cross(limb.dir, [0, 1, 0]), perp(limb.dir)), ay = cross(limb.dir, ax)
    const roll = yaw + (kind === 'palmate' ? 0.2 : 1.15)
    for (let i = 0; i < n; i++) {
      const s = n > 1 ? (i / (n - 1)) * 2 - 1 : 0
      const spread = mix(0.38, 0.92, g.spread) * (kind === 'palmate' ? 0.95 : rng.range(0.75, 1.15))
      const side = add(mul(ax, Math.cos(roll) * s), mul(ay, Math.sin(roll) * s))
      const nd = safeNorm(add(add(limb.dir, mul(side, spread)), [0, 0.28, 0]))
      const nextR = kind === 'palmate' ? Math.max(H * 0.022, rad * 0.86) : rad * 0.74
      fork(e, nd, L * rng.range(0.7, 0.88), nextR, level + 1, roll + i * 0.4)
    }
  }
  const a0 = rng.range(0, TAU)
  for (let i = 0; i < racks; i++) {
    const a = a0 + (i / racks) * TAU + rng.range(-0.22, 0.22)
    const tilt = racks > 1 ? mix(0.28, 0.72, g.spread) * rng.range(0.8, 1.15) : g.lean * 0.25
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const trunkL = H * (racks > 1 ? 0.34 : 0.38) * rng.range(0.85, 1.12)
    const trunk = G.limb([Math.cos(a) * r0 * 0.5, 0, Math.sin(a) * r0 * 0.5], dir, trunkL, {
      r0: r0 * (racks > 1 ? 0.82 : 1.15), r1: r0 * 0.74, steps: 8, wander: g.wander * 0.3, flare: 0.75, rise: 0.25, depth: 0, tip: false,
    })
    fork(trunk.nodes[trunk.nodes.length - 1], trunk.dir, H * 0.28, r0 * 0.72, 1, a)
  }
  return G.done()
}

/** Velvet antler body (either smooth swollen tubes or fused implicit palmate rack) plus short lit nap. */
export function velvetAntlers(ctx, m, sk, kind) {
  const { rng, pal, height: H } = ctx
  if (kind === 'palmate' && ctx.detail >= 0.4) {
    const thick = sk.limbs.reduce((a, l) => Math.max(a, l.nodes[0].r), H * 0.03)
    const field = limbField(sk, { blend: 1.05 })
    const cell = Math.max(H * 0.011, thick / mix(4.2, 7.2, ctx.detail))
    implicit(m.at(), {
      min: field.min, max: field.max, cell, near: field.near,
      write(x, y, z) {
        const w = field.where(x, y, z), p = [x, y, z], tip = smooth(0.68, 1, w.t)
        const c = tint(pal.stemAt(clamp(w.t * 0.95)), pal.tip, tip * 0.7)
        m.root(w.axis, [0, 1, 0], false).bind(w.flex, w.phase).flex(0).skin(0.65, 0.2).ink(ctx.mark(c, p, w.t), ctx.ground(p)).glow(tip > 0.3 ? pal.glow2 : pal.glow, (tip ** 1.4 * 0.88 + 0.05) * ctx.lit)
      },
    })
  } else {
    m.skin(0.65, 0.2)
    const tipLimbs = new Set(sk.tips.map(t => t.limb))
    for (const l of sk.limbs) {
      const isTip = tipLimbs.has(l)
      limbTube(ctx, m, l, {
        sides: l.depth ? 9 : 13, dense: 2.2, flat: kind === 'palmate' && l.depth >= 1 ? 0.6 : 1,
        swell: (t, T) => 1 + 0.14 * Math.exp(-t * 9) + (isTip ? 0.26 * smooth(0.7, 1, t) : 0.1 * smooth(0.8, 1, t)),
        color: (t, T) => tint(pal.stemAt(clamp(T * 0.92)), pal.tip, smooth(0.66, 1, T) * 0.72),
        glow: (t, T) => { const tip = smooth(0.66, 1, T); return tip > 0.04 ? [pal.glow2, tip ** 1.4 * 0.88 * ctx.lit] : null },
      })
    }
  }

  // Fur-short backlit nap hairs carpeting the antler velvet.
  const napN = ctx.count(Math.round(1450 * (ctx.g.nap ?? 1)))
  const hairW = H * 0.0038 * mix(1.6, 1, ctx.detail)
  onStems(ctx, sk, napN, s => {
    const tipBoost = smooth(0.68, 1, s.t)
    const L = H * mix(0.015, 0.032, tipBoost) * rng.range(0.7, 1.3)
    const d0 = safeNorm(add(mul(s.n, 0.78), mul(s.dir, 0.55)))
    const p1 = mad(s.p, d0, L * 0.55), p2 = mad(p1, safeNorm(add(d0, mul(s.dir, 0.4))), L * 0.45)
    const sd = safeNorm(cross(d0, s.dir), perp(d0))
    m.at().root(s.p, d0, true); m.held = true
    thinStrip(m, [s.p, p1, p2], [sd, sd], [hairW, hairW * 0.55], v => {
      const c = tint(pal.leafAt(clamp(0.25 + s.t * 0.65)), pal.tip, tipBoost * 0.6 + v * 0.35)
      m.bind(s.flex, s.phase).flex(L * 0.22, v, s.phase + s.t).skin(0.88, 0.22).ink(c, 0.6 + 0.4 * v).glow(tipBoost > 0.4 ? pal.glow2 : pal.glow, (0.1 + v * (0.45 + tipBoost * 0.45)) * ctx.lit)
    })
    m.held = false
  }, { from: 0.08, inset: 0.96 })

  // Extra glowing plush halo right on the plump growing tips.
  const tipDots = ctx.count(10)
  for (const tip of sk.tips) {
    const f = frame(tip.p, tip.dir)
    for (let i = 0; i < tipDots; i++) {
      const a = i * GOLDEN, b = Math.sqrt((i + 0.4) / tipDots) * 1.15
      const d = safeNorm(add(mul(f.y, Math.cos(b)), add(mul(f.x, Math.sin(b) * Math.cos(a)), mul(f.z, Math.sin(b) * Math.sin(a)))))
      const p0 = mad(tip.p, d, tip.r * 0.9), L = tip.r * rng.range(0.45, 0.85), sd = perp(d)
      m.at().root(p0, d, true); m.held = true
      thinStrip(m, [p0, mad(p0, d, L * 0.55), mad(p0, d, L)], [sd, sd], [hairW * 1.1, hairW * 0.6], v => {
        m.bind(tip.flex, tip.phase).flex(L * 0.2, v, tip.phase + a / TAU).skin(0.9, 0.3).ink(pal.tip, 0.8 + 0.2 * v).glow(pal.glow2, (0.45 + 0.5 * v) * ctx.lit)
      })
      m.held = false
    }
  }
}

/** Flat winged twisting stem with real scalloped marginal notches; returns notch sockets for flowers/beads. */
export function ribbonStem(ctx, m, rawPts, flexA, flexB, ph, { coreR = 0.012, wingW = 0.048, twist = 3.2, notchCount = 7, tipCap = true } = {}) {
  const { pal, height: H } = ctx
  // Resample densely enough to resolve every scalloped marginal notch cleanly.
  const pts = curve(rawPts, ctx.k(Math.max(16, notchCount * 4), Math.max(8, notchCount * 2)))
  const fs = frames(pts), N = fs.length - 1
  const nu = ctx.sides(10), notches = []
  // Precompute wing notch envelope along v for left (-1) and right (+1) margins.
  const notchDepth = (v, side) => {
    const u = v * notchCount + (side > 0 ? 0 : 0.5)
    const frac = u - Math.floor(u), d = Math.abs(frac - 0.5) * 2
    return smooth(0.08, 0.68, d)
  }
  const rows = fs.map((f, i) => ({ f, v: f.t, tw: twist * f.t, r: coreR * (1.12 - 0.45 * f.t), w: wingW * (0.45 + 0.65 * Math.sin(Math.PI * Math.min(1, f.t * 0.82 + 0.14)) ** 0.65) }))
  if (tipCap) {
    const e = fs[N]
    rows.push({ f: { ...e, o: mad(e.o, e.y, coreR * 1.5) }, v: 1, tw: twist, r: 0, w: 0 })
  }
  const nv = rows.length - 1
  m.at().root(pts[0], fs[0].y, false); m.held = true
  surface(m, nu, nv, (u, v) => {
    const row = rows[Math.round(v * nv)], a = u * TAU, cx = Math.cos(a), cy = Math.sin(a)
    const nEnv = row.v > 0.08 && row.v < 0.94 ? mix(0.24, 1, notchDepth(row.v, cx >= 0 ? 1 : -1)) : 1
    const wx = cx * (row.r + row.w * nEnv * Math.abs(cx) ** 1.25)
    const wz = cy * (row.r * 0.72 * (1 - 0.45 * Math.abs(cx) ** 1.1) + row.r * 0.14)
    const ct = Math.cos(row.tw), st = Math.sin(row.tw)
    const rx = add(mul(row.f.x, ct), mul(row.f.z, st)), rz = add(mul(row.f.z, ct), mul(row.f.x, -st))
    const p = add(row.f.o, add(mul(rx, wx), mul(rz, wz)))
    return [p[0], Math.max(0.008 * H, p[1]), p[2]]
  }, {
    loop: true,
    paint: (u, v, p) => {
      const row = rows[Math.round(v * nv)], fl = mix(flexA, flexB, row.v), cx = Math.cos(u * TAU), edge = Math.abs(cx)
      const nDip = row.v > 0.08 && row.v < 0.94 ? 1 - notchDepth(row.v, cx >= 0 ? 1 : -1) : 0
      const c = tint(pal.stemAt(clamp(0.15 + fl * 0.75)), pal.leafAt(clamp(0.35 + fl * 0.6)), smooth(0.3, 0.95, edge))
      m.root(row.f.o, row.f.y, false).bind(fl, ph).flex(0).skin(0.35 + edge * 0.45, 0.55, 0.08).ink(ctx.mark(c, p, fl), ctx.ground(p) * (0.7 + 0.3 * edge)).glow(nDip > 0.4 ? pal.glow2 : pal.glow, clamp(smooth(0.84, 1, edge) * 0.45 + nDip * 0.65) * ctx.lit)
    },
  })
  m.held = false

  // Record exact world sockets at every marginal notch.
  for (const side of [-1, 1]) {
    for (let k = 0; k < notchCount; k++) {
      const v = (k + (side > 0 ? 0.5 : 0)) / notchCount
      if (v < 0.1 || v > 0.92) continue
      const idx = Math.min(N, Math.round(v * N)), row = rows[idx]
      const ct = Math.cos(row.tw), st = Math.sin(row.tw)
      const rx = add(mul(row.f.x, ct), mul(row.f.z, st)), out = mul(rx, side)
      const distOut = row.r + row.w * 0.24
      const np = mad(row.f.o, out, distOut)
      if (np[1] < 0.03 * H) continue
      notches.push({ p: np, out, up: row.f.y, t: v, flex: mix(flexA, flexB, v), stemPh: ph, ownPh: ph + v * 0.3 + (side > 0 ? 0 : 0.15) })
    }
  }
  return notches
}

/** Long arching cane sleeved end-to-end in spiraling tiny cupped lit blossoms. */
export function fountainCane(ctx, m, base, yaw, L, { tilt = 0.32, arch = 2.15, windDir = null, windPull = 0.2, blossoms = 38, floretKind = 'star', blossomSize = 0.032, ph = 0 } = {}) {
  const { pal, height: H } = ctx, N = ctx.k(18, 8)
  const out = [Math.cos(yaw), 0, Math.sin(yaw)], side = [-Math.sin(yaw), 0, Math.cos(yaw)]
  let p = [base[0], 0, base[2]], d = norm([out[0] * Math.sin(tilt), Math.cos(tilt), out[2] * Math.sin(tilt)])
  const pts = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p)
    p = mad(p, d, L / N)
    if (p[1] < 0.045 * H && i > 1) { p = [p[0], 0.045 * H, p[2]]; d = safeNorm([d[0], Math.max(0.08, d[1] + 0.25), d[2]], out) }
    const nearFloor = smooth(0.16 * H, 0.05 * H, p[1])
    d = rotate(d, side, -(arch * (0.35 + 1.15 * t) * (1 - nearFloor * 0.85)) / N)
    if (windDir) d = steer(d, norm([windDir[0], -0.25, windDir[2]]), windPull * t / N)
    d = safeNorm(d, out)
  }
  const r0 = Math.max(H * 0.005, L * 0.01)
  m.at().root(base, [0, 1, 0], false); m.held = true
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(6), cap: 'point',
    radius: t => r0 * (1.25 - 0.9 * t ** 0.78),
    paint: (t, a, q) => m.bind(t * 0.95, ph).flex(0).skin(0.32, 0.45).ink(ctx.mark(pal.stemAt(clamp(0.08 + t * 0.85)), q, t), ctx.ground(q)).glow(pal.glow, t * 0.16 * ctx.lit),
  })
  m.held = false

  // Spiral sleeve of tiny cupped blossoms from lower cane to drooping tip.
  const fs = frames(pts), nB = lod(ctx, blossoms, 10, 0.36)
  for (let i = 0; i < nB; i++) {
    const q = (i + 0.4) / nB, t = mix(0.14, 0.98, q), idx = Math.min(N, Math.round(t * N)), f = fs[idx]
    const a = i * GOLDEN + ph * TAU, rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const dir = safeNorm(add(mul(rad, 0.82), add(mul(f.y, 0.42), [0, floretKind === 'bell' ? -0.35 : 0.2, 0])))
    const sz = H * blossomSize * mix(0.7, 1.15, Math.sin(Math.PI * clamp(q * 0.85 + 0.1))) * mix(1.32, 1, ctx.detail)
    cupFloret(ctx, m, mad(f.o, rad, r0 * (1.1 - t * 0.7)), dir, sz, floretKind, t * 0.95, ph, ph + q * 0.6)
  }

  // Sparse tiny dark leaves tucked along the lower third for contrast.
  const nL = ctx.count(Math.round(blossoms * 0.25))
  for (let i = 0; i < nL; i++) {
    const t = mix(0.08, 0.42, (i + 0.5) / Math.max(1, nL)), idx = Math.min(N, Math.round(t * N)), f = fs[idx]
    const a = i * GOLDEN * 2 + ph * 5, rad = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)))
    const lDir = safeNorm(add(mul(rad, 0.7), mul(f.y, 0.65))), lLen = H * blossomSize * 1.6, lSide = safeNorm(cross(lDir, f.y), f.x)
    const p0 = f.o, p1 = mad(p0, lDir, lLen * 0.55), p2 = mad(p1, safeNorm(add(lDir, [0, -0.25, 0])), lLen * 0.45)
    m.at().root(p0, lDir, true); m.held = true
    thinStrip(m, [p0, p1, p2], [lSide, lSide], [lLen * 0.22, lLen * 0.14], v => {
      m.bind(t * 0.95, ph).flex(lLen * 0.2, v, ph + t).skin(0.55, 0.45).ink(pal.leafAt(0.2 + v * 0.5), 0.7 + 0.3 * v).glow()
    })
    m.held = false
  }
}

/** Rigid banded keratin quill rooted along bodyNormal so shy=1 snaps flattened quills erect on touch. */
export function bandedQuill(ctx, m, base, bodyNormal, sweepDir, L, r0, ph, { flatten = 0.58, bands = 5 } = {}) {
  const { pal, height: H } = ctx, N = ctx.k(8, 4)
  let d = safeNorm(lerp(bodyNormal, sweepDir, flatten), bodyNormal)
  if (d[1] < 0.04 && base[1] < 0.22 * H) d = safeNorm([d[0], 0.12, d[2]], bodyNormal)
  const side = safeNorm(cross(d, bodyNormal), perp(d))
  const pts = []; let p = mad(base, bodyNormal, -r0 * 0.6)
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p)
    p = mad(p, d, L / N)
    if (p[1] < 0.015 * H && i > 0) p = [p[0], 0.015 * H, p[2]]
    d = safeNorm(rotate(d, side, 0.22 * t / N), d)
  }
  // Root pivot uses steeper bodyNormal: when shy=1 reduces `open`, lifeNode pulls the quill erect!
  m.at().root(base, bodyNormal, true); m.held = true
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(6), cap: 'point',
    radius: t => r0 * (1.28 * Math.exp(-t * 14) + 1.05 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.85)) ** 0.45 * (1 - t * 0.86)),
    paint: (t, a, q) => {
      const b = smooth(-0.16, 0.16, Math.sin(t * bands * TAU + ph * 3))
      const edge = Math.exp(-((Math.sin(t * bands * TAU + ph * 3)) ** 2) * 32)
      const tip = smooth(0.84, 1, t)
      const dark = tint(pal.base, pal.stem, 0.28), pale = tint(pal.rim, pal.tip, 0.55)
      const c = tint(dark, pale, b)
      m.bind(0.08, ph).flex(L * 0.18, t, ph).skin(0.18, 0.88, 0.14).ink(c, 0.52 + 0.48 * t).glow(tip > 0.35 ? pal.glow2 : pal.glow, clamp(edge * 0.3 + tip * 0.82) * ctx.lit)
    },
  })
  m.held = false
}

/** Translucent articulated jointed fingers (pencilbush) grown breadth-first with glowing knuckle rings. */
export function pencilTree(ctx, m, H, { kind = 'coral', segments = 88, spread = 0.62, girth = 0.032, droop = 0.15 } = {}) {
  const { rng, pal } = ctx, maxSegs = lod(ctx, segments, 26, 0.38)
  const rBase = H * girth
  mound(ctx, m, rBase * 2.4, rBase * 2.4, rBase * 1.1, rng.range(0, 50), { topTone: 0.12 })

  const queue = [], drawn = []
  const roots = kind === 'samphire' ? rng.int(2, 4) : kind === 'candelabra' ? 1 : rng.int(2, 3)
  const a0 = rng.range(0, TAU)
  for (let i = 0; i < roots; i++) {
    const a = a0 + (i / roots) * TAU + rng.range(-0.2, 0.2)
    const tilt = roots > 1 ? mix(0.14, 0.44, spread) : 0.08
    const d = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    queue.push({
      p: [Math.cos(a) * rBase * 0.5, rBase * 0.35, Math.sin(a) * rBase * 0.5],
      d, L: H * (kind === 'candelabra' ? 0.3 : 0.24) * rng.range(0.85, 1.15),
      r: rBase * (roots > 1 ? 0.85 : 1.12), depth: 0, flex0: 0, ph0: i / roots, ph1: i / roots, plane: perp(d),
    })
  }

  let head = 0
  while (head < queue.length && drawn.length < maxSegs) {
    const seg = queue[head++]
    const maxDepth = kind === 'candelabra' ? 4 : 3
    const budgetLeft = maxSegs - drawn.length - (queue.length - head)
    const canFork = seg.depth < maxDepth && budgetLeft >= 2
    const kids = canFork ? (kind === 'samphire' ? 3 : kind === 'candelabra' && seg.depth === 0 ? rng.int(3, 4) : (rng.chance(0.32) ? 3 : 2)) : 0
    const isTip = kids === 0
    const N = ctx.k(6, 3), pts = []; let p = seg.p, d = seg.d
    const bendAx = safeNorm(cross(d, [0, 1, 0]), perp(d))
    for (let i = 0; i <= N; i++) {
      const t = i / N
      pts.push(p)
      p = mad(p, d, seg.L / N)
      if (p[1] < 0.025 * H && i > 0) { p = [p[0], 0.025 * H, p[2]]; d = safeNorm([d[0], Math.max(0.18, d[1]), d[2]], [0, 1, 0]) }
      if (kind === 'cascading' && seg.depth >= 1) d = rotate(d, bendAx, (isTip ? 0.65 : -0.55 * (0.4 + droop)) / N)
      else d = steer(d, [0, 1, 0], (0.28 - droop * 0.4) / N)
      d = safeNorm(add(d, mul(rng.dir(), 0.05 / N)), [0, 1, 0])
    }
    const flex1 = clamp(seg.flex0 + (1 - seg.flex0) * (isTip ? 1 : 0.34))
    drawn.push({ ...seg, pts, endDir: d, flex1, isTip })

    if (kids > 0) {
      const endP = pts[N], ax = safeNorm(sub(seg.plane, mul(d, dot(seg.plane, d))), perp(d)), ay = cross(d, ax)
      const rot = kind === 'samphire' ? Math.PI * 0.5 : rng.range(1.1, 2.0)
      const rx = add(mul(ax, Math.cos(rot)), mul(ay, Math.sin(rot))), ry = cross(d, rx)
      for (let i = 0; i < kids; i++) {
        let nd, kL, kR
        if (kind === 'samphire' && kids === 3) {
          // Opposite decussate pair + upright central finger.
          const s = i - 1
          nd = s === 0 ? safeNorm(add(d, [0, 0.35, 0])) : safeNorm(add(mul(d, 0.74), mul(rx, s * mix(0.45, 0.88, spread))))
          kL = seg.L * (s === 0 ? 0.82 : 0.68) * rng.range(0.85, 1.12)
          kR = seg.r * (s === 0 ? 0.82 : 0.74)
        } else {
          const az = (i / kids) * TAU + (kids === 2 ? 0 : rng.range(-0.25, 0.25))
          const tilt = mix(0.32, 0.82, spread) * rng.range(0.82, 1.15)
          const rad = add(mul(rx, Math.cos(az)), mul(ry, Math.sin(az)))
          nd = safeNorm(add(mul(d, Math.cos(tilt)), mul(rad, Math.sin(tilt))))
          kL = seg.L * rng.range(0.72, 0.94)
          kR = seg.r * (kind === 'candelabra' ? 0.74 : 0.8)
        }
        queue.push({ p: endP, d: nd, L: kL, r: Math.max(H * 0.006, kR), depth: seg.depth + 1, flex0: flex1, ph0: seg.ph1, ph1: seg.ph1 + (i - (kids - 1) / 2) * 0.05, plane: rx })
      }
    }
  }

  const ringProf = [[0.62, 0], [1.14, 0.18], [1.14, 0.52], [0.62, 0.72]]
  for (const s of drawn) {
    const fs = frames(s.pts), N = fs.length - 1, nu = ctx.sides(s.depth ? 8 : 10)
    // Solid glowing knuckle ring at the base joint of every finger (except soil foot).
    if (s.depth > 0) {
      const ringSize = s.r * 0.84, rBaseP = mad(s.pts[0], fs[0].y, -ringSize * 0.34)
      m.at().root(s.pts[0], fs[0].y, false); m.held = true
      turned(m, rBaseP, fs[0].y, ringSize, ringProf, {
        sides: ctx.sides(8),
        paint: v => m.bind(s.flex0, s.ph0).flex(0).skin(0.55, 0.85, 0.2).ink(pal.rim, 0.9).glow(pal.glow, (0.55 + 0.4 * Math.sin(v * Math.PI)) * ctx.lit),
      })
      m.held = false
    }
    // Inner glowing sap-marrow inside translucent segments.
    if (s.depth <= 2 && ctx.detail > 0.3) {
      m.at().root(s.pts[0], fs[0].y, false); m.held = true
      tube(m, s.pts, {
        keepRoot: true, sides: 4, cap: 'none', radius: t => s.r * 0.24 * (1 - t * 0.15),
        paint: t => m.bind(mix(s.flex0, s.flex1, t), mix(s.ph0, s.ph1, t)).flex(0).skin(0.65, 0.8).ink(pal.discAt(0.3 + t * 0.6)).glow(pal.glow, (0.45 + 0.3 * t) * ctx.lit),
      })
      m.held = false
    }
    // Translucent plump finger barrel (domed and color-flushed on terminal tips).
    const rows = fs.map(f => {
      const barrel = s.isTip
        ? mix(0.66, 1.06, Math.max(0, Math.sin(Math.PI * Math.min(0.82, f.t * 0.72 + 0.08))) ** 0.7)
        : mix(0.65, 1.08, Math.max(0, Math.sin(Math.PI * f.t)) ** 0.68)
      return { f, r: s.r * barrel, t: f.t }
    })
    if (s.isTip) {
      const e = fs[N], er = rows[N].r
      for (const [dd, kk] of [[0.48, 0.82], [0.84, 0.44], [1, 0]]) rows.push({ f: { ...e, o: mad(e.o, e.y, er * dd) }, r: er * kk, t: 1 })
    }
    const nv = rows.length - 1
    m.at().root(s.pts[0], fs[0].y, false); m.held = true
    surface(m, nu, nv, (u, v) => {
      const row = rows[Math.round(v * nv)], a = u * TAU
      return add(row.f.o, add(mul(row.f.x, Math.cos(a) * row.r), mul(row.f.z, Math.sin(a) * row.r)))
    }, {
      loop: true, glass: true,
      paint: (u, v, p) => {
        const row = rows[Math.round(v * nv)], fl = mix(s.flex0, s.flex1, row.t), ph = mix(s.ph0, s.ph1, row.t)
        const flush = s.isTip ? smooth(0.42, 0.96, row.t) : 0
        const bodyC = pal.leafAt(clamp(0.18 + fl * 0.55))
        const tipC = tint(pal.throat, pal.tip, 0.45)
        const c = tint(bodyC, tipC, flush * 0.85)
        const ringGlow = (1 - smooth(0, 0.12, row.t)) * 0.35 + (!s.isTip ? smooth(0.88, 1, row.t) * 0.35 : 0)
        m.root(row.f.o, row.f.y, false).bind(fl, ph).flex(0).skin(mix(0.68, 0.44, flush), 0.94, 0.2).ink(ctx.mark(c, p, fl), ctx.ground(p)).glow(flush > 0.25 ? pal.glow2 : pal.glow, clamp(ringGlow + flush * 0.78) * ctx.lit)
      },
    })
    m.held = false
  }
}

/** Animal-coat patch of ground: sculpted hummock + ultra-light single-strip blades in whorl/parting flow fields. */
export function peltCoat(ctx, m, patchR, patchH, { kind = 'whorls', coat = 'stripes', blades = 3200, coatScale = 1, swirl = 0.7 } = {}) {
  const { rng, pal, height: H } = ctx, seed = rng.range(0, 80)
  const aspect = kind === 'parting' ? rng.range(0.62, 0.8) : rng.range(0.82, 1.05)
  const heightAt = mound(ctx, m, patchR, patchR * aspect, patchH, seed, { topTone: 0.16, glowSeam: 0.35 })

  const axisA = rng.range(0, TAU), ca = Math.cos(axisA), sa = Math.sin(axisA)
  const whorls = Array.from({ length: kind === 'tufted' ? 3 : rng.int(2, 4) }, (_, i) => {
    const a = axisA + i * GOLDEN * 2, q = (0.18 + 0.38 * ((i + 0.5) / 3)) * patchR
    return { x: Math.cos(a) * q, z: Math.sin(a) * q * aspect, spin: (i % 2 ? 1 : -1) * swirl }
  })

  const flowAt = (x, z) => {
    if (kind === 'parting') {
      const along = x * ca + z * sa, across = -x * sa + z * ca
      const bow = Math.sin(along / patchR * 2.2) * patchR * 0.16
      const d = across - bow, s = d >= 0 ? 1 : -1, ridge = Math.exp(-((d / (patchR * 0.14)) ** 2))
      const fx = (-sa * s * 0.85 + ca * 0.52), fz = (ca * s * 0.85 + sa * 0.52)
      return { dir: safeNorm([fx, 0, fz], [ca, 0, sa]), ridge }
    }
    if (kind === 'drift') {
      const w = whorls[0], dx = x - w.x, dz = z - w.z, d2 = dx * dx + dz * dz + (patchR * 0.18) ** 2
      const eddy = (patchR * 0.25) ** 2 / d2
      const fx = ca + (-dz * w.spin + dx * 0.25) * eddy * 2.2 / patchR
      const fz = sa + (dx * w.spin + dz * 0.25) * eddy * 2.2 / patchR
      return { dir: safeNorm([fx, 0, fz], [ca, 0, sa]), ridge: clamp(eddy * 1.4) }
    }
    let fx = 0, fz = 0, near = 0
    for (const w of whorls) {
      const dx = x - w.x, dz = z - w.z, r = Math.hypot(dx, dz) + patchR * 0.07
      const wt = 1 / (r * r + (patchR * 0.15) ** 2)
      fx += (dx * 0.72 - dz * w.spin) / r * wt
      fz += (dz * 0.72 + dx * w.spin) / r * wt
      near = Math.max(near, Math.exp(-((r / (patchR * 0.18)) ** 2)))
    }
    return { dir: safeNorm([fx, 0, fz], [ca, 0, sa]), ridge: clamp(near) }
  }

  const coatAt = (x, z) => {
    const u = (x * ca + z * sa) / patchR, v = (-x * sa + z * ca) / patchR
    const warp = fbm(x / patchR * 2.6 + seed, 0.4, z / patchR * 2.6 + seed, 2) * 0.45
    if (coat === 'stripes') {
      const s = Math.sin((u * 5.8 + warp * 2.4) * coatScale * Math.PI * 0.5)
      return { tone: smooth(-0.35, 0.55, s), spot: smooth(0.45, 0.95, s), dark: smooth(0.2, 0.85, -s) }
    }
    if (coat === 'rosettes') {
      const [f1] = cells(x / patchR * 3.1 * coatScale + seed, 0.5, z / patchR * 3.1 * coatScale + seed)
      const ring = smooth(0.18, 0.27, f1) * (1 - smooth(0.28, 0.39, f1))
      const core = 1 - smooth(0.14, 0.24, f1)
      return { tone: clamp(0.42 + core * 0.5 - ring * 0.4), spot: core, dark: ring }
    }
    if (coat === 'chevron') {
      const s = Math.sin((u * 5.2 - Math.abs(v) * 4.2 + warp * 1.8) * coatScale * Math.PI * 0.5)
      return { tone: smooth(-0.3, 0.55, s), spot: smooth(0.4, 0.92, s), dark: smooth(0.25, 0.85, -s) }
    }
    const n = fbm(x / patchR * 3.4 * coatScale + seed, 0.3, z / patchR * 3.4 * coatScale + seed, 3)
    return { tone: clamp(0.5 + n * 0.95), spot: smooth(0.12, 0.45, n), dark: smooth(0.1, 0.45, -n) }
  }

  const N = Math.max(360, Math.round(blades * mix(0.22, 1, ctx.detail)))
  const segs = ctx.detail > 0.36 ? 3 : 2
  const wScale = mix(1.85, 1, ctx.detail)
  const strokeA = axisA + 0.4, sca = Math.cos(strokeA), ssa = Math.sin(strokeA)

  spiral(N, (i, q, a) => {
    const r = q * 0.96, jA = a + rng.range(-0.18, 0.18)
    const x = Math.cos(jA) * r * patchR * (0.92 + 0.06 * Math.sin(jA * 5 + seed))
    const z = Math.sin(jA) * r * patchR * aspect * (0.92 + 0.06 * Math.cos(jA * 3 - seed * 2))
    const y = heightAt(x, z)
    const { dir, ridge } = flowAt(x, z), pat = coatAt(x, z)
    const guard = i % 73 === 0
    const L = H * (guard ? rng.range(0.55, 0.82) : rng.range(0.28, 0.48)) * (1.05 - q * 0.3) * (1 + ridge * 0.25)
    const hw0 = Math.max(H * 0.011, patchR * 0.022) * wScale * (guard ? 0.65 : rng.range(0.8, 1.2))
    const side = [-dir[2], 0, dir[0]]
    const lift = mix(0.32, 0.72, ridge) + (guard ? 0.28 : 0)
    const pts = [[x, Math.max(0.002 * H, y), z]], sides = [], widths = []
    let p = pts[0], d = safeNorm([dir[0] * (1 - lift * 0.45), lift, dir[2] * (1 - lift * 0.45)])
    for (let s = 1; s <= segs; s++) {
      const v = s / segs
      p = mad(p, d, L / segs)
      if (p[1] < 0.004 * H) p = [p[0], 0.004 * H, p[2]]
      pts.push(p)
      sides.push(side)
      widths.push(hw0 * (1 - ((s - 1) / segs) * 0.55))
      d = safeNorm(steer(d, [dir[0], 0.06 + ridge * 0.16, dir[2]], 0.72 / segs), dir)
    }
    // Smooth spatial phase so wave & ring glide across the coat like a hand stroking fur.
    const strokePh = kind === 'whorls' || kind === 'tufted'
      ? clamp(Math.hypot(x, z) / (patchR * 1.1)) * 0.75 + Math.atan2(z, x) / TAU * 0.25
      : ((x * sca + z * ssa) / (2.2 * patchR) + 0.5)
    const baseC = tint(pal.base, pal.stemAt(clamp(0.15 + pat.tone * 0.65)), 1 - pat.dark * 0.65)
    const tipC = tint(pal.leafAt(clamp(0.25 + pat.tone * 0.7)), pal.discAt(clamp(0.45 + pat.spot * 0.55)), pat.spot * 0.75 + ridge * 0.3)
    m.at().root(pts[0], [0, 1, 0], true); m.held = true
    thinStrip(m, pts, sides, widths, v => {
      const c = tint(baseC, tipC, smooth(0.05, 0.9, v))
      const g = smooth(0.55, 1, v) * (0.14 + pat.spot * 0.68 + ridge * 0.45 + (guard ? 0.35 : 0)) * ctx.lit
      m.bind(0.04, strokePh).flex(L * 0.55, v, strokePh).skin(0.75, 0.36).ink(c, 0.48 + 0.52 * v).glow(pat.spot > 0.4 || guard ? pal.glow2 : pal.glow, clamp(g))
    })
    m.held = false
  })
}

/** Melted cushion-dome body with glowing fissures and tightly packed 3D star-rosettes (domescrub). */
export function domeCushion(ctx, m, balls, H, { kind = 'cloud', cracks = 0.75, rosettes = 380, petals = 5 } = {}) {
  const { rng, pal } = ctx, seed = rng.range(0, 90)
  const R = Math.max(...balls.map(b => b.r))
  const freq = (kind === 'brain' ? 2.4 : 2.1) / R
  const crackAt = (x, y, z) => {
    if (kind === 'brain') {
      const w = fbm(x * freq * 0.9 + seed, y * freq * 0.9, z * freq * 0.9, 2) * 3.8
      const g = Math.abs(Math.sin((x * freq * 1.4 + z * freq * 1.1) + w))
      return 1 - smooth(0.02, 0.24, g)
    }
    const [f1, f2] = cells(x * freq + seed, y * freq * 1.1, z * freq + seed)
    return 1 - smooth(0.02, 0.26, clamp((f2 - f1) * 1.9))
  }
  const groove = R * 0.085 * cracks
  const body = blob(balls, 0.52, (d, x, y, z) => d + groove * crackAt(x, y, z) + R * 0.025 * fbm(x * freq * 1.8 + seed, y * freq * 1.8, z * freq * 1.8, 2))
  const cell = Math.max(H * 0.015, R / mix(6.0, 15.5, ctx.detail))

  implicit(m.at(), {
    ...body, cell,
    write(x, y, z, nx, ny) {
      const cr = crackAt(x, y, z), n = fbm(x * freq * 2.2 + seed, y * freq * 2.2, z * freq * 2.2, 3)
      const boss = pal.backAt(clamp(0.18 + clamp(y / H) * 0.55 + n * 0.35))
      const c = tint(boss, pal.throat, cr * 0.85)
      m.root([x * 0.5, 0, z * 0.5], [0, 1, 0], false).bind(clamp(y / H) * 0.12, 0.1).flex(0).skin(0.24 + cr * 0.5, 0.35).ink(ctx.mark(c, [x, y, z], 0.5), (0.45 + 0.55 * smooth(-0.6, 0.7, ny)) * (1 - cr * 0.35)).glow(pal.glow, clamp(cr ** 1.4 * 0.92) * ctx.lit)
    },
  })

  // Tile the hard swollen bosses with crisp succulent rosettes, leaving glowing fissures crisp and open.
  const nR = Math.max(48, Math.round(rosettes * mix(0.22, 1, ctx.detail)))
  const baseSize = R * mix(0.17, 0.11, ctx.detail)
  for (let i = 0; i < nR; i++) {
    const b = balls[i % balls.length], s = b.s ?? [1, 1, 1]
    const dir = rng.dir()
    if (dir[1] < -0.22) dir[1] = -dir[1]
    const probe = [b.p[0] + dir[0] * b.r * s[0] * 1.15, b.p[1] + dir[1] * b.r * s[1] * 1.15, b.p[2] + dir[2] * b.r * s[2] * 1.15]
    const q = body.pull(probe)
    if (!q || q.p[1] < 0.03 * H || q.n[1] < 0.06 || crackAt(q.p[0], q.p[1], q.p[2]) > 0.34) continue
    const sz = baseSize * rng.range(0.7, 1.25) * mix(0.75, 1.15, clamp(b.r / R))
    const ph = (i * 0.13) % 1
    starRosette(ctx, m, mad(q.p, q.n, -sz * 0.08), q.n, sz, ph, { petals, double: true })
  }
}

/** Low hunched animal-like hide with warm glowing underfur and defensive banded quills (quillbush). */
export function quillHide(ctx, m, parts, H, { kind = 'hunch', quills = 95, flatten = 0.58, bands = 5, fur = 1000 } = {}) {
  const { rng, pal } = ctx, seed = rng.range(0, 90), R = Math.max(...parts.map(b => b.r))
  const body = blob(parts, 0.62, (d, x, y, z) => d + R * 0.04 * fbm(x / R * 2.5 + seed, y / R * 2.5, z / R * 2.5, 2))
  const cell = Math.max(H * 0.018, R / mix(5.2, 11.0, ctx.detail))
  implicit(m.at(), {
    ...body, cell,
    write(x, y, z, nx, ny) {
      const n = fbm(x / R * 3 + seed, y / R * 3, z / R * 3, 3)
      const c = tint(pal.base, pal.stemAt(clamp(0.2 + clamp(y / H) * 0.5 + n * 0.3)), 0.72)
      m.root([x * 0.4, 0, z * 0.4], [0, 1, 0], false).bind(0.05, 0.1).flex(0).skin(0.5, 0.35).ink(ctx.mark(c, [x, y, z], 0.3), 0.42 + 0.58 * smooth(-0.6, 0.7, ny)).glow(pal.glow, (0.12 + smooth(0.1, 0.45, -n) * 0.28) * ctx.lit)
    },
  })

  const backA = rng.range(0, TAU), backDir = [Math.cos(backA), -0.1, Math.sin(backA)]
  const sampleBody = () => {
    const b = rng.pick(parts), s = b.s ?? [1, 1, 1], d = rng.dir()
    if (d[1] < -0.15) d[1] = -d[1]
    const probe = [b.p[0] + d[0] * b.r * s[0] * 1.15, b.p[1] + d[1] * b.r * s[1] * 1.15, b.p[2] + d[2] * b.r * s[2] * 1.15]
    return { q: body.pull(probe), b }
  }

  // Soft lit underfur welling warmly between the quill roots.
  const furN = Math.max(160, Math.round(fur * mix(0.24, 1, ctx.detail))), fW = H * 0.0085 * mix(1.6, 1, ctx.detail)
  for (let i = 0; i < furN; i++) {
    const { q } = sampleBody()
    if (!q || q.p[1] < 0.025 * H || q.n[1] < 0.04) continue
    const L = H * rng.range(0.09, 0.17), d0 = safeNorm(add(q.n, mul(backDir, 0.38))), sd = perp(d0)
    const p1 = mad(q.p, d0, L * 0.52), p2 = mad(p1, safeNorm(add(d0, mul(backDir, 0.45))), L * 0.48)
    const ph = (i * 0.097) % 1
    m.at().root(q.p, q.n, true); m.held = true
    thinStrip(m, [q.p, [p1[0], Math.max(0.01 * H, p1[1]), p1[2]], [p2[0], Math.max(0.01 * H, p2[1]), p2[2]]], [sd, sd], [fW, fW * 0.52], v => {
      const c = pal.discAt(clamp(0.25 + v * 0.7))
      m.bind(0.06, ph).flex(L * 0.35, v, ph).skin(0.92, 0.25).ink(c, 0.55 + 0.45 * v).glow(pal.glow, (0.2 + v * 0.65) * ctx.lit)
    })
    m.held = false
  }

  // Banded quills swept back in calm posture, snapping erect when touched (shy = 1).
  const qN = lod(ctx, quills, 26, 0.42)
  for (let i = 0; i < qN; i++) {
    const { q, b } = sampleBody()
    if (!q || q.p[1] < 0.04 * H || q.n[1] < 0.08) continue
    let sweep = backDir
    if (kind === 'rosette') {
      const rad = safeNorm([q.p[0], 0, q.p[2]], [1, 0, 0])
      sweep = safeNorm(add(mul(rad, 0.72), [-rad[2] * 0.65, 0.1, rad[0] * 0.65]))
    } else if (kind === 'twin') {
      const out = safeNorm([q.p[0] - b.p[0], 0.15, q.p[2] - b.p[2]], backDir)
      sweep = safeNorm(add(mul(backDir, 0.65), mul(out, 0.45)))
    }
    const dorsal = smooth(0.35, 0.95, q.n[1])
    const qL = H * mix(0.34, 0.78, dorsal) * (kind === 'ridge' ? mix(0.85, 1.35, dorsal) : 1) * rng.range(0.78, 1.2)
    const qR = Math.max(H * 0.008, qL * rng.range(0.026, 0.04))
    bandedQuill(ctx, m, q.p, q.n, sweep, qL, qR, (i / qN + Math.atan2(q.p[2], q.p[0]) / TAU) % 1, { flatten, bands })
  }
}
