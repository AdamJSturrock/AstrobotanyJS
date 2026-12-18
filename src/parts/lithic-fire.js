// Fire and metal lithic families: Magmalilies, Slagvines, Ironferns and Meteorblooms.
import { add, clamp, cross, curve, dist, dot, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU, toWorld } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { atPath, cleanPath, craterShell, DOWN, even, foot, groundRoots, holdPivot, lavaDrip, limbGap, lithicPal, mixc, outDir, rigid, rooted, safeFrame, seal, sparkBurst, tint, UP } from './lithic.js'

// ---------------------------------------------------------------------------
// 1. MAGMALILIES — glossy black obsidian petals cracked over molten cores,
//    viscous lava drips hanging from the recurved petal tips by stretched necks
// ---------------------------------------------------------------------------

/** Fluted volcanic basalt stalk with glowing magma seams running up the grooves. */
function magmaStalk(ctx, m, pts, r0, r1, { f0 = 0, f1 = 0.2, ph = 0, ph0 = ph, ph1 = ph, pal, inside = 0, ribs = 6, sides = 10 } = {}) {
  const P = even(pts, Math.max(8, pts.length - 1)), fs = frames(P), N = P.length - 1
  const t0 = inside / (fs.length_ || 1), tri = m.solid.length
  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(sides), cap: 'round',
    radius: t => Math.max(ctx.height * 0.0025, mix(r0, r1, t ** 0.85) * (1 + 0.65 * Math.exp(-t * 13))) * (inside ? Math.sqrt(smooth(0, t0, t)) : 1),
    section: a => 1 - 0.13 * Math.abs(Math.cos(a * ribs * 0.5)) ** 2,
    paint: (t, a, p) => {
      const groove = Math.max(0, -Math.cos(a * ribs)) ** 7, hot = groove * smooth(0.25, 0.95, t)
      const col = mixc(pal.stem, pal.lava, hot * 0.85)
      m.root(P[Math.min(N, Math.round(t * N))], UP, false).bind(mix(f0, f1, t), mix(ph0, ph1, t)).flex(0)
        .skin(0.06 + hot * 0.5, 0.45 + (1 - groove) * 0.35, 0.08)
        .ink(ctx.mark(col, p, t), ctx.ground(p) * (0.65 + 0.35 * (1 - groove)))
        .glow(pal.lava, hot * 0.82 * ctx.lit)
    },
  })
  seal(m, tri)
}

/** Basal rosette of sharp curved black-obsidian dagger leaves framing the foot. */
function obsidianBlades(ctx, m, n, L, W, a0, pal) {
  const { rng, height: H } = ctx
  m.at().bind(0, 0)
  rigid(m, () => {
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU + rng.range(-0.22, 0.22)
      const rad = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
      const len0 = L * rng.range(0.7, 1.18), w0 = W * rng.range(0.85, 1.15), arch = rng.range(0.45, 0.85)
      const nu = 8, nv = ctx.k(11, 6), base = [rad[0] * H * 0.014, -H * 0.006, rad[2] * H * 0.014]
      surface(m, nu, nv, (u, v) => {
        const ang = u * TAU, ca = Math.cos(ang), sa = Math.sin(ang)
        const s = v, env = s === 0 || s === 1 ? 0 : Math.sin(Math.PI * s) ** 0.6 * (1.15 - 0.55 * s)
        const r = s * len0 * (0.45 + 0.5 * arch), y = Math.sin(s * Math.PI * 0.68) * len0 * (0.85 - 0.32 * arch)
        const sp = [base[0] + rad[0] * r, Math.max(-H * 0.008, base[1] + y), base[2] + rad[2] * r]
        const tan = norm([rad[0] * (0.45 + 0.5 * arch), Math.cos(s * Math.PI * 0.68) * 0.68 * Math.PI * (0.85 - 0.32 * arch), rad[2] * (0.45 + 0.5 * arch)])
        const upP = norm(cross(side, tan)), hw = w0 * 0.5 * env, th = w0 * 0.16 * env
        return add(sp, add(mul(side, ca * hw), mul(upP, sa * th - Math.abs(ca) * th * 0.35)))
      }, {
        loop: true,
        paint: (u, v, p) => {
          const edge = Math.abs(Math.cos(u * TAU)), heat = smooth(0.35, 0, v) * smooth(0.7, 1, edge)
          const c = mixc(mixc(pal.glass, pal.sheen, edge * 0.55), pal.lava, heat * 0.75)
          m.flex(0).skin(0.03 + heat * 0.4, 0.96, 0.18).ink(c, ctx.ground(p)).glow(pal.lava, heat * 0.65 * ctx.lit)
        },
      })
    }
  }, 0, 0)
  m.at()
}

/**
 * One complete Magmalily bloom: cracked basalt calyx, blazing molten core dome,
 * curved ember stamens, thick glossy black obsidian petals fractured with magma seams,
 * and hanging viscous lava drips joined by stretched necks to the recurved tips.
 */
function magmaHead(ctx, m, f, R, opt, pal, flex, stemPh, limbs = []) {
  const { rng, height: H } = ctx, nP = opt.petals, ph0 = opt.phase ?? rng.next(), seed = opt.seed
  const amp = R * 0.045, dripLen = opt.dripLen
  m.at().bind(flex, stemPh)

  // One shared pivot at f.o where the stalk enters the calyx so petals, core and hanging drips move as one body.
  holdPivot(m, f.o, f.y, () => {
    m.at(f, R)
    // 1. Sculpted cracked-basalt receptacle cup gripping the petal bases.
    turned(m, [0, -0.14, 0], UP, 0.22, [[0, -0.25], [0.55, 0], [1.1, 0.55], [1.35, 1.1], [1.05, 1.45], [0.4, 1.5], [0, 1.5]], {
      sides: ctx.sides(10), section: t => 1 + 0.08 * Math.cos(t * nP),
      paint: v => {
        const hot = smooth(0.65, 1, v)
        m.flex(0).skin(0.05 + hot * 0.5, 0.45 + hot * 0.3, 0.06)
          .ink(mixc(pal.stem, pal.lava, hot * 0.75), 0.6 + 0.4 * v)
          .glow(pal.lava, hot * 0.75 * ctx.lit)
      },
    })
    // 2. Blazing molten caldera core dome sitting in the receptacle heart (closed spheroid, outward normals).
    surface(m, ctx.k(22, 12), ctx.k(12, 6), (u, v) => {
      const a = u * TAU, b = v * Math.PI, r = 0.24 * (1 + 0.06 * Math.sin(a * 5 + seed) * Math.sin(b))
      return [Math.cos(a) * Math.sin(b) * r, 0.16 - Math.cos(b) * r * 0.72, Math.sin(a) * Math.sin(b) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const [c1, c2] = cells(p[0] * 14 + seed, p[1] * 14, p[2] * 14)
        const crack = smooth(0.18, 0.02, c2 - c1)
        const hot = clamp(0.45 + 0.55 * v + crack * 0.55)
        const crust = smooth(0.55, 0.15, v) * (1 - crack) * 0.65
        const col = mixc(mixc(pal.lava, pal.core, smooth(0.45, 0.95, hot)), pal.glass, crust)
        m.flex(0).skin(0.65 * (1 - crust) + 0.05, 0.85, 0.06).ink(col, 0.9 + 0.1 * hot)
          .glow(hot > 0.7 ? pal.core : pal.lava, clamp(hot * (1 - crust * 0.85)) * ctx.lit)
      },
    })
    // 3. Curved obsidian-black stamens rising from the molten core, tipped with glowing ember anthers.
    const ns = Math.max(5, Math.min(9, nP + 1))
    for (let i = 0; i < ns; i++) {
      const a = i / ns * TAU + seed * 0.7, sl = rng.range(0.42, 0.68), flare = rng.range(0.24, 0.42)
      const pts = curve([
        [Math.cos(a) * 0.06, 0.22, Math.sin(a) * 0.06],
        [Math.cos(a) * flare * 0.6, 0.22 + sl * 0.62, Math.sin(a) * flare * 0.6],
        [Math.cos(a) * flare, 0.22 + sl, Math.sin(a) * flare],
      ], ctx.k(8, 4))
      tube(m, pts, {
        keepRoot: true, sides: 4, cap: 'round', radius: t => mix(0.024, 0.011, t) * Math.sqrt(smooth(0, 0.08, t)),
        paint: t => m.flex(amp * 1.4 / R, t * 0.65, ph0 + i / ns).skin(0.15 + t * 0.5, 0.9, 0.1)
          .ink(mixc(pal.glass, pal.lava, t * 0.85), 0.75 + 0.25 * t)
          .glow(pal.lava, smooth(0.45, 1, t) * 0.75 * ctx.lit),
      })
      const e = pts[pts.length - 1], d = norm(sub(e, pts[pts.length - 2]))
      turned(m, mad(e, d, -0.02), d, 0.042, PROFILES.drop, {
        sides: ctx.sides(6),
        paint: v => m.flex(amp * 1.4 / R, 0.65, ph0 + i / ns).skin(0.65, 0.95, 0.1).ink(mixc(pal.lava, pal.core, v), 1).glow(pal.core, (0.75 + 0.25 * v) * ctx.lit),
      })
    }

    // 4. Two whorls of thick glossy black-obsidian petals cracked over molten magma veins.
    const dripAnchors = []
    const nu = ctx.k(12, 8), nv = ctx.k(18, 9), whorls = opt.whorls
    for (let w = 0; w < whorls; w++) {
      const k = w === 0 ? nP : Math.max(3, nP - 1)
      const L = mix(1.06, 0.74, w), W = L * opt.wide * mix(1, 0.82, w)
      const open = mix(opt.open, opt.open * 0.56, w), recurve = mix(opt.recurve, opt.recurve * 0.5, w)
      for (let i = 0; i < k; i++) {
        const a = (i + w * 0.5) / k * TAU + seed + rng.range(-0.06, 0.06), pPh = (ph0 + a / TAU) % 1
        const rad = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
        const pL = L * rng.range(0.92, 1.08), pW = W * rng.range(0.9, 1.08), pSeed = seed + i * 2.17 + w * 7.3
        // Sweeping lily-petal spine: rises from calyx, arches outward, recurves cleanly downward at the tip.
        const spine = s => {
          const ang = mix(open * 0.35, open + recurve * s * s, s ** 0.82)
          const r = 0.14 + Math.sin(ang) * pL * s * 0.92
          const y = 0.14 + Math.cos(ang) * pL * s * 0.88 - Math.max(0, s - 0.65) ** 2 * recurve * pL * 0.42
          return [rad[0] * r, y, rad[2] * r]
        }
        const tanAt = s => {
          const p0 = spine(Math.max(0, s - 0.02)), p1 = spine(Math.min(1, s + 0.02)), d = sub(p1, p0)
          return len(d) > 1e-6 ? norm(d) : UP
        }
        const crackW = opt.cracks * 0.16
        const ptAt = (u, v) => {
          const ang = u * TAU, ca = Math.cos(ang), sa = Math.sin(ang)
          const sp = spine(v), T = tanAt(v), upP = norm(cross(side, T))
          const env = v === 0 || v === 1 ? 0 : Math.sin(Math.PI * v) ** 0.58 * (1.16 - 0.46 * v)
          const hw = pW * 0.5 * env, th = pW * (0.13 - 0.06 * v) * env
          const keel = (sa < 0 ? 1.25 : 0.78) * (1 + 0.25 * (1 - Math.abs(ca)) ** 2)
          const cup = Math.abs(ca) ** 1.7 * hw * 0.26 * (1 - v * 0.4)
          const raw = add(sp, add(mul(side, ca * hw), mul(upP, sa * th * keel + cup)))
          // Sharp Voronoi fracture network carving glowing magma channels into the black obsidian glass.
          const [c1, c2] = cells(raw[0] * 5.2 + pSeed, raw[1] * 5.2, raw[2] * 5.2)
          const seam = smooth(crackW, 0.012, c2 - c1) * smooth(0.06, 0.2, v) * smooth(0.98, 0.86, v)
          const tipCrack = smooth(0.76, 0.98, v) * (1 - smooth(0, 0.35, Math.abs(ca)))
          const cr = Math.max(seam, tipCrack * 0.85)
          const indent = -cr * th * 0.42 * sa
          return { p: mad(raw, upP, indent), cr, ca, sa }
        }
        surface(m, nu, nv, (u, v) => ptAt(u, v).p, {
          loop: true,
          paint: (u, v) => {
            const { p, cr, ca, sa } = ptAt(u, v)
            const baseHeat = smooth(0.32, 0.02, v) * (sa > 0 ? 1 : 0.55)
            const edgeShine = smooth(0.72, 1, Math.abs(ca))
            const hot = clamp(Math.max(cr, baseHeat * 0.92))
            const lavaCol = mixc(pal.lava, pal.core, smooth(0.55, 0.98, hot))
            const glassCol = mixc(pal.glass, pal.sheen, edgeShine * 0.48 + (sa > 0 ? 0.14 : 0))
            const col = mixc(glassCol, lavaCol, smooth(0.18, 0.72, hot))
            // Petal swing runs 0..0.65 along the petal so a hanging drip continues smoothly 0.65..1.0.
            m.flex(amp / R, v * 0.65, pPh)
              .skin(0.03 + hot * 0.72, 0.98 - hot * 0.12, 0.16 * (1 - hot))
              .ink(col, 0.72 + 0.28 * smooth(0, 0.5, v) + hot * 0.28)
              .glow(hot > 0.72 ? pal.core : pal.lava, smooth(0.22, 0.92, hot) * 0.95 * ctx.lit)
          },
        })
        // Record outer-whorl petal tips (and select inner nodding tips) for hanging lava drips.
        if (w === 0 || (opt.nod && i % 2 === 0)) {
          const tipLocal = spine(0.88), tipW = toWorld(f, mul(tipLocal, R))
          dripAnchors.push({ p: tipW, ph: pPh, r: R * rng.range(0.028, 0.044) })
        }
      }
    }

    // 5. Viscous lava drips hanging strictly downward in world space from the recurved obsidian tips.
    m.at()
    for (const d of dripAnchors) {
      const room = d.p[1] - H * 0.05
      if (room < H * 0.055) continue
      const want = Math.min(room, R * rng.range(0.32, 0.78) * dripLen)
      // Keep drips clear of any stalks below.
      let L = want
      for (let s = 1; s <= 12; s++) {
        const q = [d.p[0], d.p[1] - want * s / 12, d.p[2]]
        if (limbGap(q, limbs) < d.r * 1.8 + H * 0.015) { L = Math.max(0, want * (s - 1) / 12 - d.r * 2); break }
      }
      if (L < H * 0.045) continue
      // Start squarely on the solid petal spine at s = 0.88 and match exact along = 0.88 * 0.65 and phase so neck never separates.
      lavaDrip(ctx, m, d.p, L, d.r, {
        pal, amp, along0: 0.88 * 0.65, along1: 1.0, phase: d.ph, sides: 7,
      })
    }
  }, 1)
  m.at()
}

/** Closed unopened obsidian bud with glowing magma fracture lines. */
function magmaBud(ctx, m, f, r, pal, flex, stemPh, ph) {
  m.at(f, 1).bind(flex, stemPh)
  turned(m, [0, -r * 0.35, 0], UP, r, [[0, 0], [0.65, 0.25], [1.05, 1.15], [0.82, 2.2], [0.35, 3.1], [0, 3.65]], {
    sides: ctx.sides(10),
    section: (t, v) => 1 + 0.1 * Math.cos(t * 5 + v * 3) * Math.sin(Math.PI * v),
    paint: v => {
      const hot = smooth(0.55, 1, v)
      m.flex(r * 0.18, v, ph).skin(0.05 + hot * 0.6, 0.96, 0.15)
        .ink(mixc(pal.glass, mixc(pal.lava, pal.core, hot), hot * 0.85), 0.7 + 0.3 * v)
        .glow(hot > 0.7 ? pal.core : pal.lava, hot * 0.9 * ctx.lit)
    },
  })
  m.at()
}

export function buildMagmalily(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ chalice: 3, cluster: 3, nodding: 2.5, candelabra: 2.5 }))
  const pal = lithicPal(ctx, 'obsidian')
  const opt = ctx.once('magmalily', r => ({
    petals: clamp(Math.round(g.petals ?? 6), 4, 8),
    whorls: r.chance(0.55) ? 2 : 1,
    wide: r.range(0.36, 0.56),
    open: r.range(0.78, 1.25),
    recurve: r.range(0.85, 1.5),
    cracks: clamp(g.cracks ?? 0.65, 0.3, 1),
    dripLen: clamp(g.drips ?? 1, 0.45, 1.55),
    seed: r.range(0, 60),
    nod: plan === 'nodding',
  }))
  const r0 = clamp(H * g.girth, H * 0.014, H * 0.042), a0 = rng.range(0, TAU), sz = clamp(g.tipSize ?? 1, 0.75, 1.35)
  groundRoots(ctx, m, foot(r0 * 1.4), { stone: true })
  obsidianBlades(ctx, m, rng.int(5, 8), H * rng.range(0.22, 0.36), H * rng.range(0.038, 0.062), a0 + 0.4, pal)

  const heads = [], limbs = []
  const addLimb = pts => limbs.push({ nodes: pts.map((p, i) => ({ p, r: mix(r0, r0 * 0.5, i / Math.max(1, pts.length - 1)) })) })

  if (plan === 'chalice') {
    const R = H * 0.32 * sz, lean = rng.range(0.08, 0.24)
    const top = [Math.cos(a0) * H * lean, Math.max(R * 1.15, H * 0.68), Math.sin(a0) * H * lean]
    const dir = norm([Math.cos(a0) * 0.42, 0.92, Math.sin(a0) * 0.42])
    const pts = curve([[0, -H * 0.01, 0], [top[0] * 0.25, top[1] * 0.42, top[2] * 0.25], mad(top, dir, -R * 0.28), top], ctx.k(20, 10))
    magmaStalk(ctx, m, pts, r0 * 1.25, r0 * 0.65, { f0: 0, f1: 0.22, ph: 0.15, pal })
    addLimb(pts)
    heads.push({ f: safeFrame(top, dir), R, flex: 0.22, ph: 0.15 })
    // 1–2 lower side shoots ending in unopened cracked obsidian buds.
    const nb = rng.int(1, 2)
    for (let i = 0; i < nb; i++) {
      const t = 0.34 + i * 0.18, s0 = atPath(pts, t), a = a0 + (i ? 2.1 : -2.1)
      const bd = norm([Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72]), bp = mad(s0.p, bd, H * rng.range(0.18, 0.28))
      const bpts = curve([s0.p, add(lerp(s0.p, bp, 0.5), [0, H * 0.03, 0]), bp], ctx.k(10, 5))
      const bPh = 0.15 + (i ? 0.08 : -0.08)
      magmaStalk(ctx, m, bpts, r0 * 0.6, r0 * 0.38, { f0: t * 0.22, f1: t * 0.22 + 0.08, ph0: 0.15, ph1: bPh, pal, inside: r0 * 0.8, sides: 7 })
      addLimb(bpts)
      magmaBud(ctx, m, safeFrame(bp, norm(add(bd, [0, 0.6, 0]))), r0 * 1.5, pal, t * 0.22 + 0.08, bPh, i * 0.3)
    }
  } else if (plan === 'nodding') {
    const k = clamp(Math.round((g.arms ?? 3) * 0.75), 2, 3)
    for (let i = 0; i < k; i++) {
      const q = k > 1 ? i / (k - 1) : 0, a = a0 + i / k * TAU + rng.range(-0.25, 0.25)
      const out = [Math.cos(a), 0, Math.sin(a)], h = H * mix(0.92, 0.68, q), span = H * mix(0.28, 0.42, g.spread)
      const R = H * mix(0.24, 0.18, q) * sz
      const tip = [out[0] * span, Math.max(R * 1.9, h * 0.78), out[2] * span]
      const dir = norm([out[0] * 0.42, -0.9, out[2] * 0.42])
      const pts = curve([[out[0] * r0 * 0.8, -H * 0.01, out[2] * r0 * 0.8], [out[0] * span * 0.2, h * 0.56, out[2] * span * 0.2], [out[0] * span * 0.68, h, out[2] * span * 0.68], [out[0] * span * 0.98, h * 0.92, out[2] * span * 0.98], tip], ctx.k(24, 10))
      magmaStalk(ctx, m, pts, r0 * mix(1.1, 0.85, q), r0 * 0.48, { f0: 0, f1: 0.26, ph: i / k, pal })
      addLimb(pts)
      heads.push({ f: safeFrame(tip, dir), R, flex: 0.26, ph: i / k })
    }
  } else if (plan === 'candelabra') {
    const trunkH = H * 0.34, forkP = [0, trunkH, 0]
    const tpts = curve([[0, -H * 0.01, 0], [0, trunkH * 0.5, 0], forkP], ctx.k(10, 5))
    magmaStalk(ctx, m, tpts, r0 * 1.45, r0 * 1.05, { f0: 0, f1: 0.1, ph: 0.1, pal })
    addLimb(tpts)
    const k = clamp(Math.round(g.arms ?? 3), 3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.18, 0.18), out = [Math.cos(a), 0, Math.sin(a)]
      const R = H * mix(0.21, 0.17, i / k) * sz, sp = H * mix(0.24, 0.38, g.spread), h = H * rng.range(0.62, 0.84)
      const top = [out[0] * sp, Math.max(R * 1.35, h), out[2] * sp], dir = norm([out[0] * 0.52, 0.86, out[2] * 0.52])
      const pts = curve([forkP, [out[0] * sp * 0.58, trunkH + (h - trunkH) * 0.36, out[2] * sp * 0.58], mad(top, dir, -R * 0.2), top], ctx.k(16, 7))
      const bPh = 0.1 + (i / k - 0.5) * 0.16
      magmaStalk(ctx, m, pts, r0 * 0.82, r0 * 0.48, { f0: 0.1, f1: 0.24, ph0: 0.1, ph1: bPh, pal, inside: r0 * 1.1 })
      addLimb(pts)
      heads.push({ f: safeFrame(top, dir), R, flex: 0.24, ph: bPh })
    }
    // Tall central spear bud rising from the candelabra fork.
    const ctop = [0, H * 0.9, 0], cpts = curve([forkP, [0, H * 0.62, 0], ctop], ctx.k(12, 6))
    magmaStalk(ctx, m, cpts, r0 * 0.75, r0 * 0.42, { f0: 0.1, f1: 0.22, ph0: 0.1, ph1: 0.14, pal, inside: r0 * 1.0 })
    addLimb(cpts)
    magmaBud(ctx, m, safeFrame(ctop, UP), r0 * 1.75, pal, 0.22, 0.14, 0.5)
  } else {
    // Cluster: 3–5 staggered arched stalks opening at well-separated positions.
    const k = clamp(Math.round(g.arms ?? 4), 3, 5), placed = []
    for (let i = 0; i < k; i++) {
      const q = k > 1 ? i / (k - 1) : 0, R0 = H * mix(0.24, 0.15, q) * sz
      let put = null
      for (let tries = 0; tries < 10 && !put; tries++) {
        const a = a0 + i * GOLDEN + tries * 0.52, out = [Math.cos(a), 0, Math.sin(a)]
        const sp = H * (i === 0 ? 0.06 : mix(0.2, 0.42, q) * mix(0.75, 1.15, g.spread)) + tries * H * 0.03
        const R = R0 * 0.93 ** tries, h = Math.max(R * 1.35, H * mix(0.84, 0.46, q) * rng.range(0.92, 1.06))
        const top = [out[0] * sp, h, out[2] * sp]
        if (placed.every(o => dist(o.top, top) > (o.R + R) * 1.05)) put = { a, out, sp, R, h, top }
      }
      if (!put) continue
      placed.push(put)
      const { a, out, sp, R, h, top } = put, dir = norm([out[0] * (i ? 0.55 : 0.25), 0.9, out[2] * (i ? 0.55 : 0.25)])
      const pts = curve([[out[0] * r0 * 0.7, -H * 0.01, out[2] * r0 * 0.7], [out[0] * sp * 0.35, h * 0.48, out[2] * sp * 0.35], mad(top, dir, -R * 0.25), top], ctx.k(18, 8))
      magmaStalk(ctx, m, pts, r0 * mix(1.15, 0.78, q), r0 * 0.46, { f0: 0, f1: 0.24, ph: a / TAU, pal })
      addLimb(pts)
      heads.push({ f: safeFrame(top, dir), R, flex: 0.24, ph: a / TAU })
    }
  }

  heads.forEach((h, i) => magmaHead(ctx.fork('ml' + i), m, h.f, h.R, { ...opt, seed: opt.seed + i * 5.7, phase: h.ph }, pal, h.flex, h.ph, limbs))
  m.at()
}

// ---------------------------------------------------------------------------
// 2. SLAGVINES ('thicket') — gnarled vines of fused furnace clinker & slag,
//    crawling trails of glossy molten beads hugging the ridges
// ---------------------------------------------------------------------------

/** Pin a turned surface written since vertex `from` onto a vine centerline ring as part=0 so it never slips. */
function pinStem(m, from, o, flex, ph) {
  const R = m.rootA, B = m.bindA, p0 = ph - Math.floor(ph)
  for (let i = from; i < m.n; i++) {
    const j = i * 7
    R[j] = o[0]; R[j + 1] = o[1]; R[j + 2] = o[2]; R[j + 3] = 0; R[j + 4] = 1; R[j + 5] = 0; R[j + 6] = 0
    B[i * 4] = flex; B[i * 4 + 1] = p0
  }
}

/** One chunky fused-clinker slag vine with welded slag lumps and crawling trails of molten beads. */
function slagVineStrand(ctx, m, pts, r0, r1, {
  f0 = 0, f1 = 0.35, ph = 0, flexAt = null, phAt = null, pal, seed = 0, inside = false, beads = 14, tendrils = 2,
} = {}) {
  const { rng, height: H } = ctx, P = even(pts, ctx.k(Math.max(14, pts.length), 8)), fs = frames(P), N = P.length - 1
  const tri = m.solid.length, k1 = rng.range(16, 26), k2 = rng.range(34, 52), tw = rng.range(2.2, 4.5) * rng.sign()
  const flOf = flexAt ?? (t => mix(f0, f1, t)), phOf = phAt ?? (() => ph)
  const radAt = t => {
    const base = mix(r0, r1, t ** 0.78)
    const clink = 1 + 0.24 * Math.sin(t * k1 + seed) + 0.16 * Math.sin(t * k2 + seed * 1.7) ** 3
    const enter = inside ? Math.sqrt(smooth(0, 0.08, t)) : 1
    return Math.max(H * 0.0025, base * clink * enter)
  }
  const secAt = (a, t) => 1 + 0.2 * Math.cos(a * 4 + t * tw) + 0.13 * Math.sin(a * 7 - t * tw * 1.6 + seed)

  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(10), cap: 'round',
    radius: radAt, section: secAt,
    paint: (t, a, p) => {
      const idx = Math.min(N, Math.round(t * N)), o = P[idx], p0 = phOf(t)
      const pinch = Math.max(0, -Math.sin(t * k1 + seed)) ** 4
      const ridge = smooth(0.45, 0.95, Math.cos(a * 4 + t * tw))
      const n = fbm(p[0] / H * 18 + seed, p[1] / H * 18, p[2] / H * 18, 2)
      const heat = pinch * smooth(0.1, 0.85, 0.5 + 0.5 * n)
      const bodyC = mixc(mixc(pal.char, pal.clinker, clamp(0.4 + n * 0.7)), pal.glass, ridge * 0.55)
      const col = mixc(bodyC, pal.bead, heat * 0.8)
      m.root(o, UP, false).bind(flOf(t), p0).flex(0, t, p0)
        .skin(0.05 + heat * 0.5, 0.16 + ridge * 0.65, ridge * 0.24)
        .ink(ctx.mark(col, p, t), ctx.ground(p) * (0.58 + 0.42 * ridge))
        .glow(pal.bead, heat * 0.78 * ctx.lit)
    },
  })
  seal(m, tri)

  // Welded angular clinker lumps fused onto the vine knuckles (pinned to centerline ring as part=0 so they never slip).
  const nLumps = ctx.count(Math.max(4, Math.round(beads * 0.45)))
  const lumpProf = [[0, -0.5], [0.85, 0], [1.1, 0.55], [0.9, 1.15], [0.45, 1.5], [0, 1.65]]
  for (let i = 0; i < nLumps; i++) {
    const t = mix(0.1, 0.9, (i + rng.next() * 0.7) / nLumps), idx = Math.min(N, Math.round(t * N)), fr = fs[idx]
    const a = i * GOLDEN * 2 + seed, rv = radAt(t), out = add(mul(fr.x, Math.cos(a)), mul(fr.z, Math.sin(a)))
    const p = mad(fr.o, out, rv * 0.62), sz = rv * rng.range(0.55, 0.95), fl = flOf(t), p0 = phOf(t), from = m.n
    m.at().bind(fl, p0).flex(0)
    turned(m, p, norm(add(out, mul(fr.y, rng.range(-0.35, 0.35)))), sz, lumpProf, {
      sides: 5,
      section: ang => 1 + 0.22 * Math.sin(ang * 3 + i * 2.1),
      paint: v => {
        const edge = smooth(0.5, 1, v)
        m.skin(0.04, 0.25 + edge * 0.5, 0.14).ink(mixc(pal.char, pal.clinker, 0.35 + 0.55 * v), 0.6 + 0.4 * v).glow()
      },
    })
    pinStem(m, from, fr.o, fl, p0)
  }

  // Crawling trails of glossy molten beads marching along a spiral ridge on the vine.
  const nBeads = ctx.count(beads), trails = beads >= 10 ? 2 : 1
  const crawlProf = [[0, -0.4], [0.72, 0], [1.05, 0.55], [0.95, 1.25], [0.62, 1.85], [0, 2.2]]
  for (let tr = 0; tr < trails; tr++) {
    const startT = rng.range(0.1, 0.26), endT = rng.range(0.76, 0.95)
    const count = Math.max(3, Math.round(nBeads / trails)), aBase = tr * Math.PI + seed
    for (let i = 0; i < count; i++) {
      const q = i / Math.max(1, count - 1), t = mix(startT, endT, q)
      const idx = Math.min(N, Math.round(t * N)), fr = fs[idx], rv = radAt(t)
      const a = aBase + t * tw * 0.85, out = add(mul(fr.x, Math.cos(a)), mul(fr.z, Math.sin(a)))
      const p = mad(fr.o, out, rv * 0.85), fl = flOf(t), p0 = phOf(t), from = m.n
      // Lead bead in each little pulse group is largest and hottest, trailing beads smaller like crawling droplets.
      const pulse = (i % 3 === 0) ? 1.25 : (i % 3 === 1) ? 0.88 : 0.62
      const sz = clamp(rv * 0.42 * pulse, H * 0.005, H * 0.028)
      const dir = norm(add(mul(out, 0.55), mul(fr.y, 0.85)))
      m.at().bind(fl, p0)
      turned(m, p, dir, sz, crawlProf, {
        sides: ctx.sides(7),
        paint: v => {
          const hot = smooth(0.12, 0.85, v)
          m.flex(0, t, (tr * 0.37 + p0) % 1)
            .skin(0.35 + 0.5 * hot, 0.96, 0.1)
            .ink(mixc(pal.char, mixc(pal.bead, pal.hot, hot * pulse * 0.7), smooth(0.05, 0.6, v)), 0.85 + 0.15 * v)
            .glow(hot > 0.62 && i % 3 === 0 ? pal.hot : pal.bead, (0.35 + 0.65 * hot) * ctx.lit)
        },
      })
      pinStem(m, from, fr.o, fl, p0)
    }
  }

  // Twisted black slag-wire tendrils curling off outer bends with red-hot fused tips.
  const nT = Math.max(1, ctx.count(tendrils))
  for (let i = 0; i < nT; i++) {
    const t = mix(0.28, 0.84, (i + 0.5) / nT), idx = Math.min(N, Math.round(t * N)), fr = fs[idx]
    const a = i * GOLDEN + seed + 1.1, out = add(mul(fr.x, Math.cos(a)), mul(fr.z, Math.sin(a)))
    const L = H * rng.range(0.09, 0.18), nt = ctx.k(12, 6), tpts = []
    let p = mad(fr.o, out, radAt(t) * 0.55), d = norm(add(mul(out, 0.85), add(mul(fr.y, 0.35), [0, 0.2, 0])))
    const ax = perp(d)
    for (let j = 0; j <= nt; j++) {
      const s = j / nt; tpts.push(p)
      p = mad(p, d, L / nt)
      d = norm(rotate(d, ax, (0.4 + s * 2.8) / nt))
      if (p[1] < H * 0.03) p = [p[0], H * 0.03, p[2]]
    }
    const fl = flOf(t), p0 = phOf(t)
    m.at().root(fr.o, UP, false).bind(fl, p0)
    tube(m, cleanPath(tpts), {
      keepRoot: true, sides: 5, cap: 'point',
      radius: s => Math.max(H * 0.0018, r1 * 0.45 * (1.1 - s * 0.72)) * Math.sqrt(smooth(0, 0.08, s)),
      paint: s => {
        const tip = smooth(0.62, 1, s)
        m.flex(L * 0.14, s, p0 + i * 0.19).skin(0.08 + tip * 0.6, 0.82, 0.15)
          .ink(mixc(pal.char, mixc(pal.bead, pal.hot, tip), tip), 0.7 + 0.3 * s)
          .glow(tip > 0.75 ? pal.hot : pal.bead, tip * 0.9 * ctx.lit)
      },
    })
  }
  return P
}

export function buildSlagvine(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ braid: 3, arch: 3, tangle: 2.5, trellis: 2.2 }))
  const pal = lithicPal(ctx, 'slag')
  const r0 = clamp(H * g.girth, H * 0.016, H * 0.044), a0 = rng.range(0, TAU)
  const beadCount = clamp(Math.round(g.beads ?? 16), 8, 28)
  groundRoots(ctx, m, foot(r0 * 2.6), { stone: true })

  if (plan === 'braid') {
    // 2–3 heavy clinker vines spiralling tightly around each other into a braided column, then bursting outward at the top.
    const strands = rng.int(2, 3), turns = rng.range(1.6, 2.6), splitH = H * rng.range(0.62, 0.76)
    const waist = r0 * 1.45
    for (let i = 0; i < strands; i++) {
      const ph = i / strands, nP = 24, ctrl = []
      for (let j = 0; j <= nP; j++) {
        const t = j / nP, ang = a0 + ph * TAU + t * turns * TAU
        const spread = t > 0.7 ? (t - 0.7) / 0.3 : 0
        const rad = waist * (1.25 - 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.3))) + spread * spread * H * mix(0.24, 0.45, g.spread)
        const y = t < 0.75 ? mix(-H * 0.01, splitH, t / 0.75) : splitH + Math.sin((t - 0.75) / 0.25 * Math.PI * 0.72) * (H - splitH)
        ctrl.push([Math.cos(ang) * rad, Math.max(-H * 0.01, y), Math.sin(ang) * rad])
      }
      slagVineStrand(ctx.fork('sv' + i), m, ctrl, r0 * 0.95, r0 * 0.36, {
        f0: 0, f1: 0.36, ph: 0.15, pal, seed: i * 4.3 + a0, beads: Math.round(beadCount * 1.15), tendrils: 3,
      })
    }
  } else if (plan === 'arch') {
    // Sweeping thicket bramble of clinker vines that arch high and plunge back into the earth like runners.
    const k = clamp(Math.round(g.arms ?? 4), 3, 5)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.28, 0.28), out = [Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]]
      const span = H * mix(0.45, 0.85, g.spread) * rng.range(0.75, 1.12), h = H * rng.range(0.58, 0.98)
      const rootedEnd = i < k - 1 || rng.chance(0.55)
      const ctrl = rootedEnd
        ? [[out[0] * r0 * 1.2, -H * 0.01, out[2] * r0 * 1.2], add(mul(out, span * 0.22), [0, h * 0.75, 0]), add(add(mul(out, span * 0.56), mul(side, H * 0.08 * (i % 2 ? 1 : -1))), [0, h, 0]), add(mul(out, span * 0.88), [0, h * 0.48, 0]), [out[0] * span, -H * 0.01, out[2] * span]]
        : [[out[0] * r0 * 1.2, -H * 0.01, out[2] * r0 * 1.2], add(mul(out, span * 0.25), [0, h * 0.65, 0]), add(mul(out, span * 0.62), [0, h, 0]), add(add(mul(out, span * 0.92), mul(side, H * 0.09)), [0, h * 0.62, 0])]
      const archFlex = rootedEnd ? (t => Math.sin(Math.PI * t) * 0.18) : (t => t * 0.35)
      const P = slagVineStrand(ctx.fork('sa' + i), m, curve(ctrl, 20), r0 * 1.05, r0 * (rootedEnd ? 0.7 : 0.35), {
        flexAt: archFlex, ph: i / k, pal, seed: i * 6.1 + a0, beads: beadCount, tendrils: 3,
      })
      // Throw one arching secondary clinker loop from the crest of each main arch, matching exact flex at the join.
      const tMid = rng.range(0.35, 0.58), mid = atPath(P, tMid), sa = a + (i % 2 ? 1.15 : -1.15), sd = [Math.cos(sa), 0, Math.sin(sa)]
      const endP = add(mid.p, [sd[0] * H * 0.28, -mid.p[1] * 0.35 + H * 0.12, sd[2] * H * 0.28])
      slagVineStrand(ctx.fork('sb' + i), m, curve([mid.p, add(lerp(mid.p, endP, 0.5), [0, H * 0.18, 0]), endP], 12), r0 * 0.6, r0 * 0.26, {
        f0: archFlex(tMid), f1: archFlex(tMid) + 0.16, ph: i / k, pal, seed: i * 9.3 + a0, inside: true, beads: Math.round(beadCount * 0.6), tendrils: 1,
      })
    }
  } else if (plan === 'trellis') {
    // Two gnarled clinker trunks bridged by sweeping sagging slag vines strung with crawling molten beads.
    const span = H * mix(0.28, 0.44, g.spread), X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]]
    const posts = []
    for (const sg of [-1, 1]) {
      const h = H * (sg > 0 ? 0.94 : rng.range(0.76, 0.88))
      const ctrl = [
        [X[0] * sg * span, -H * 0.01, X[2] * sg * span],
        add(mul(X, sg * span * 1.06), [0, h * 0.45, 0]),
        add(mul(X, sg * span * 0.72), [0, h * 0.85, 0]),
        add(add(mul(X, sg * span * 0.42), mul(Z, sg * H * 0.06)), [0, h, 0]),
      ]
      posts.push(slagVineStrand(ctx.fork('tp' + sg), m, curve(ctrl, 18), r0 * 1.25, r0 * 0.45, {
        f0: 0, f1: 0.22, ph: 0.2, pal, seed: sg * 3.7 + a0, beads: Math.round(beadCount * 0.8), tendrils: 2,
      }))
    }
    const bridges = rng.int(3, 4)
    for (let i = 0; i < bridges; i++) {
      const tA = mix(0.32, 0.88, i / Math.max(1, bridges - 1)), tB = clamp(tA + rng.range(-0.14, 0.14), 0.28, 0.92)
      const pA = atPath(posts[0], tA).p, pB = atPath(posts[1], tB).p
      const sag = dist(pA, pB) * rng.range(0.18, 0.34), bow = (i % 2 ? 1 : -1) * H * 0.08
      const mid = add(lerp(pA, pB, 0.5), add(mul(Z, bow), [0, -sag, 0]))
      mid[1] = Math.max(H * 0.12, mid[1])
      slagVineStrand(ctx.fork('tb' + i), m, curve([pA, mid, pB], 16), r0 * 0.65, r0 * 0.6, {
        f0: tA * 0.22, f1: tB * 0.22, ph: 0.2, pal, seed: i * 5.2 + a0, inside: true, beads: Math.round(beadCount * 0.9), tendrils: 1,
      })
    }
  } else {
    // Tangle: gnarled forked thicket shrub of angular clinker limbs with crawling molten beads.
    const G = new Grower(rng)
    const roots = clamp(Math.round((g.arms ?? 4) * 0.6), 2, 3)
    const grow = (p, d, L, rad, level, from) => {
      const last = level >= 2
      const b = G.limb(p, d, L * rng.range(0.78, 1.15), { r0: rad, r1: rad * (last ? 0.42 : 0.72), steps: 6, wander: 0.78, rise: 0.22, depth: level, from, tip: last })
      if (last) return
      const e = b.nodes[b.nodes.length - 1], n = level === 0 ? rng.int(2, 3) : (rng.chance(0.45) ? 3 : 2)
      for (let i = 0; i < n; i++) {
        const a = rng.range(0, TAU), x = perp(b.dir), s = add(mul(x, Math.cos(a)), mul(cross(b.dir, x), Math.sin(a)))
        grow(e.p, norm(add(b.dir, mul(s, mix(0.55, 1.15, g.spread)))), L * 0.74, rad * 0.7, level + 1, e)
      }
    }
    for (let i = 0; i < roots; i++) {
      const a = a0 + i / roots * TAU + rng.range(-0.3, 0.3)
      grow([Math.cos(a) * r0, -H * 0.008, Math.sin(a) * r0], outDir(a, mix(0.28, 0.72, g.spread)), H * 0.36, r0 * 1.1, 0)
    }
    const sk = G.done()
    for (const l of sk.limbs) for (const q of l.nodes) if (q.p[1] < H * 0.08 && q.t > 0.2) q.p[1] = H * 0.08
    sk.limbs.forEach((l, li) => {
      const pts = l.nodes.map(q => q.p), n0 = l.nodes[0], n1 = l.nodes[l.nodes.length - 1]
      slagVineStrand(ctx.fork('st' + li), m, pts, n0.r, n1.r, {
        f0: n0.flex * 0.32, f1: n1.flex * 0.32, phAt: t => mix(n0.phase, n1.phase, t), pal, seed: li * 4.7 + a0,
        inside: l.depth > 0, beads: Math.max(4, Math.round(beadCount * (l.depth === 0 ? 0.65 : 0.42))), tendrils: l.depth >= 2 ? 1 : 0,
      })
    })
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 3. IRONFERNS ('meadow') — rusted forged-iron fronds that unroll from wrought
//    fiddlehead scrolls, throwing bright attached sparks at every tip
// ---------------------------------------------------------------------------

/** One rusted forged-iron frond that unrolls to fraction `unroll` (0.25 tight scroll .. 1 full blade) with sparks at tips. */
function ironFrond(ctx, m, base, dir, L, W, {
  arch = 0.85, unroll = 0.85, pairs = 12, rust = 0.55, seed = 0, phase = 0, flex0 = 0.05, pal, sparks = true,
} = {}) {
  const { rng, height: H } = ctx, N = ctx.k(26, 12)
  const hl = Math.hypot(dir[0], dir[2]), out = hl > 1e-4 ? [dir[0] / hl, 0, dir[2] / hl] : [1, 0, 0], side = [-out[2], 0, out[0]]
  const pts = []
  let p = base, d = norm(dir)
  for (let i = 0; i <= N; i++) {
    const t = i / N
    pts.push(p)
    const coiled = smooth(unroll - 0.06, Math.min(1, unroll + 0.08), t)
    const step = (L / N) * (1 - 0.52 * coiled * (t - unroll) / Math.max(0.15, 1 - unroll))
    p = mad(p, d, Math.max(L / N * 0.25, step))
    const bend = coiled > 0.02
      ? (0.4 + arch * 1.2 + coiled * (11.5 + 14 * Math.max(0, t - unroll))) / N
      : (0.28 + arch * 1.4 * (0.3 + 1.2 * t)) / N
    d = norm(rotate(d, side, -bend))
    if (p[1] < H * 0.03) p = [p[0], H * 0.03, p[2]]
  }
  const clean = cleanPath(pts), amp = L * 0.12

  // 1. Squared forged-iron rachis with rust patches and heated tip.
  m.at().bind(flex0, phase)
  tube(m, clean, {
    keepRoot: true, sides: 8, facets: 4, cap: 'point',
    radius: t => clamp(L * 0.013 * (1.28 - t * 0.86), H * 0.0022, H * 0.024) * Math.sqrt(smooth(0, 0.04, t)),
    paint: (t, a, wp) => {
      const rn = clamp(rust + 0.45 * fbm(wp[0] / H * 18 + seed, wp[1] / H * 18, wp[2] / H * 18, 2) - t * 0.22)
      const tipHot = smooth(0.84, 1, t)
      const metal = mixc(pal.steel, pal.iron, 0.3 + 0.6 * t)
      const rusted = mixc(metal, mixc(pal.rust, pal.ochre, smooth(0.5, 1, rn)), smooth(0.28, 0.78, rn))
      const col = mixc(rusted, pal.ember, tipHot * 0.7)
      m.flex(amp, t * 0.82, phase).skin(0.04 + tipHot * 0.45, mix(0.84, 0.16, smooth(0.3, 0.8, rn)), 0.12 * (1 - rn))
        .ink(ctx.mark(col, wp, t), 0.65 + 0.35 * t)
        .glow(tipHot > 0.7 ? pal.spark : pal.ember, tipHot * 0.82 * ctx.lit)
    },
  })

  // 2. Paired serrated sheet-iron pinnae unfurling along the unrolled portion of the rachis.
  const np = Math.max(4, ctx.count(Math.round(pairs * clamp(unroll * 1.08, 0.35, 1))))
  const nu = 4, nv = ctx.k(7, 4), maxF = Math.min(0.92, unroll + 0.04)
  for (let i = 0; i < np; i++) {
    const f = mix(0.14, maxF, i / Math.max(1, np - 1)), s0 = atPath(clean, f)
    const tq = s0.d, rawLat = sub(side, mul(tq, dot(side, tq))), lat0 = len(rawLat) > 1e-4 ? norm(rawLat) : perp(tq), nn = norm(cross(tq, lat0))
    const unfurl = smooth(unroll + 0.05, unroll - 0.12, f)
    const env = Math.sin(Math.PI * clamp(f * 0.92 + 0.06)) ** 0.68 * (1.16 - 0.36 * f) * (0.28 + 0.72 * unfurl)
    const pinL = W * env * rng.range(0.9, 1.1), pinW = pinL * 0.28
    if (pinL < H * 0.015) continue

    for (const sg of [-1, 1]) {
      const sweep = mix(0.42, 1.05, f) + (1 - unfurl) * 0.45
      const pDir = norm(add(mul(lat0, sg), add(mul(tq, sweep), mul(nn, 0.22))))
      const pSide = norm(cross(pDir, nn)), pUp = cross(pSide, pDir)
      const ptAt = (u, v) => {
        const x = (u - 0.5) * 2
        const saw = 1 - 0.24 * Math.abs(Math.sin(v * Math.PI * 5)) ** 2 * smooth(0.1, 0.9, v)
        const bw = pinW * Math.sin(Math.PI * Math.min(1, 0.05 + v * 0.95)) ** 0.58 * saw
        const keel = (1 - Math.abs(x)) * bw * 0.28 - v * v * pinL * 0.18
        const pt = add(s0.p, add(mul(pDir, v * pinL), add(mul(pSide, x * bw * 0.5), mul(pUp, keel))))
        return [pt[0], Math.max(H * 0.02, pt[1]), pt[2]]
      }
      m.at().bind(flex0, phase)
      surface(m, nu, nv, ptAt, {
        thin: true,
        paint: (u, v, pp) => {
          const ax = Math.abs(u - 0.5) * 2, along = clamp(f * 0.82 + v * 0.18)
          const rn = clamp(rust + 0.5 * fbm(pp[0] / H * 22 + seed, pp[1] / H * 22, pp[2] / H * 22, 2) + ax * 0.2 - v * 0.15)
          const tipGlow = smooth(0.76, 1, v) * smooth(0.45, 0.95, f)
          const metal = mixc(pal.steel, pal.iron, 0.35 + 0.45 * (1 - ax))
          const rusted = mixc(metal, mixc(pal.rust, pal.ochre, smooth(0.45, 1, rn)), smooth(0.25, 0.75, rn))
          const col = mixc(rusted, pal.ember, tipGlow * 0.75)
          m.flex(amp, along, phase)
            .skin(0.05 + tipGlow * 0.45, mix(0.88, 0.14, smooth(0.25, 0.75, rn)), 0.14 * (1 - rn))
            .ink(ctx.mark(col, pp, along), 0.7 + 0.3 * v)
            .glow(tipGlow > 0.7 ? pal.spark : pal.ember, tipGlow * 0.75 * ctx.lit)
        },
      })
      // Small bright spark bursts on the tips of select upper pinnae.
      if (sparks && i > np * 0.55 && i % 2 === 0 && pinL > H * 0.045) {
        const tipP = ptAt(0.5, 1)
        sparkBurst(ctx, m, tipP, pDir, H * rng.range(0.018, 0.032), {
          pal, amp, along: clamp(f * 0.82 + 0.18), phase, count: 4, seed: seed + i * 3.1 + sg,
        })
      }
    }
  }

  // 3. Dramatic forge spark burst welded to the curling tip of the frond.
  if (sparks) {
    const end = clean[clean.length - 1], endDir = norm(sub(end, clean[clean.length - 2]))
    sparkBurst(ctx, m, end, endDir, H * rng.range(0.038, 0.068), {
      pal, amp, along: 0.82, phase, count: rng.int(6, 9), seed: seed + 13.7,
    })
  }
}

export function buildIronfern(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ shuttlecock: 3, scrolls: 3, fountain: 2.5, pedestal: 2.2 }))
  const pal = lithicPal(ctx, 'iron'), a0 = rng.range(0, TAU)
  const nFronds = clamp(Math.round(g.arms ?? 10), 6, 15), pairs = clamp(Math.round(g.pairs ?? 12), 7, 16)
  const rust = clamp(g.rust ?? 0.55, 0.2, 0.95), arch = clamp(g.arch ?? 0.85, 0.4, 1.35)

  let crownBase = [0, H * 0.025, 0], flex0 = 0
  if (plan === 'pedestal') {
    const th = H * rng.range(0.32, 0.46), tr = H * rng.range(0.048, 0.072)
    const G = new Grower(rng)
    G.limb([0, -H * 0.01, 0], outDir(a0, rng.range(0.04, 0.16)), th, { r0: tr * 1.2, r1: tr * 0.88, steps: 10, wander: 0.16, flare: 0.85 })
    const sk = G.done(), pts = even(sk.limbs[0].nodes.map(q => q.p), 12), tri = m.solid.length
    m.at()
    tube(m, pts, {
      keepRoot: true, sides: 10, facets: 6, cap: 'round',
      radius: t => mix(tr * 1.2, tr * 0.85, t) * (1 + 0.12 * Math.sin(t * 28)),
      paint: (t, a, p) => {
        const rn = clamp(rust + 0.4 * fbm(p[0] / H * 16 + a0, p[1] / H * 16, p[2] / H * 16, 2))
        m.root(pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))], UP, false).bind(t * 0.12, 0).flex(0)
          .skin(0.04, mix(0.75, 0.18, rn), 0.1)
          .ink(mixc(pal.steel, mixc(pal.rust, pal.ochre, rn), smooth(0.3, 0.8, rn)), ctx.ground(p))
          .glow()
      },
    })
    seal(m, tri)
    crownBase = mad(sk.tips[0].p, sk.tips[0].dir, sk.tips[0].r * 0.2); flex0 = 0.12
    groundRoots(ctx, m, sk, { stone: true })
  } else {
    groundRoots(ctx, m, foot(H * 0.08), { stone: true })
    // Rigid forged slag-iron rhizome dome anchoring the ground crown solidly in the soil.
    const hr = H * 0.085
    m.at(safeFrame([0, hr * 0.35, 0], UP), hr).bind(0, 0)
    rigid(m, () => {
      surface(m, ctx.k(16, 8), ctx.k(10, 5), (u, v) => {
        const a = u * TAU, b = v * Math.PI, k = 1 + 0.14 * Math.sin(a * 6 + v * 7) * Math.sin(b)
        return [Math.cos(a) * Math.sin(b) * k, -Math.cos(b) * 0.65, Math.sin(a) * Math.sin(b) * k]
      }, {
        loop: true,
        paint: (u, v) => m.flex(0).skin(0.05, 0.55, 0.12).ink(mixc(pal.steel, pal.rust, 0.35 + 0.3 * v), 0.6 + 0.4 * v).glow(),
      })
    }, 0, 0)
    m.at()
  }

  // Whole frond crown pivots as one unit on crownBase so fronds never slip against one another.
  m.at().bind(flex0, 0)
  holdPivot(m, crownBase, UP, () => {
    if (plan === 'pedestal') {
      // Forged iron socket boss cradling the fronds at the top of the pedestal trunk.
      const hr = H * 0.058
      m.at(safeFrame(crownBase, UP), hr)
      surface(m, ctx.k(14, 8), ctx.k(8, 4), (u, v) => {
        const a = u * TAU, b = v * Math.PI, k = 1 + 0.12 * Math.sin(a * 6 + v * 5) * Math.sin(b)
        return [Math.cos(a) * Math.sin(b) * k, -Math.cos(b) * 0.7, Math.sin(a) * Math.sin(b) * k]
      }, {
        loop: true,
        paint: (u, v) => m.flex(0).skin(0.05, 0.55, 0.12).ink(mixc(pal.steel, pal.rust, 0.35 + 0.3 * v), 0.6 + 0.4 * v).glow(),
      })
      m.at()
    }
    const frondLen = H * (plan === 'pedestal' ? 0.66 : 0.94)
    for (let i = 0; i < nFronds; i++) {
      const q = Math.sqrt((i + 0.4) / nFronds)
      const a = plan === 'fountain' ? a0 + (i / Math.max(1, nFronds - 1) - 0.5) * 2.4 + rng.range(-0.14, 0.14) : a0 + i * GOLDEN
      const tilt = plan === 'fountain' ? mix(0.22, 1.02, q) : mix(0.18, 0.88 * g.spread + 0.16, q)
      // Outer fronds are fully unrolled and rusted; middle fronds half-unrolled scrolls; inner fronds tight coiled croziers.
      const unroll = plan === 'scrolls'
        ? mix(0.32, 0.86, q)
        : q < 0.32 ? rng.range(0.28, 0.48) : q < 0.6 ? rng.range(0.68, 0.86) : rng.range(0.88, 1.0)
      const L = frondLen * mix(0.55, 1.06, Math.min(1, q * 1.15)) * rng.range(0.88, 1.1)
      const W = L * rng.range(0.19, 0.28)
      const start = add(crownBase, [Math.cos(a) * H * 0.022 * q, 0, Math.sin(a) * H * 0.022 * q])
      ironFrond(ctx.fork('if' + i), m, start, outDir(a, tilt), L, W, {
        arch: arch * mix(0.75, 1.22, q), unroll, pairs, rust: clamp(rust + (q - 0.5) * 0.25),
        seed: i * 2.7 + a0, phase: a / TAU, flex0, pal, sparks: true,
      })
    }
  }, 1)
  m.at()
}

// ---------------------------------------------------------------------------
// 4. METEORBLOOMS — cratered iron meteorite cracked open, a blazing flower
//    of living fire grown straight out of the glowing crack
// ---------------------------------------------------------------------------

/** Generate well-spaced circular impact craters (regmaglypts) over a meteorite shell. */
function makeCraters(rng, count, seed) {
  const out = []
  for (let i = 0; i < count; i++) {
    const y = 1 - (i + 0.5) / count * 1.9, r2 = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLDEN + seed
    const d = norm([Math.cos(a) * r2 + rng.range(-0.18, 0.18), y + rng.range(-0.15, 0.15), Math.sin(a) * r2 + rng.range(-0.18, 0.18)])
    const big = i < Math.max(3, Math.round(count * 0.25))
    out.push({ d, r: big ? rng.range(0.28, 0.44) : rng.range(0.15, 0.27), depth: big ? rng.range(0.1, 0.16) : rng.range(0.055, 0.1) })
  }
  return out
}

/**
 * A living botanical flower of fire erupting from the glowing meteorite crack.
 * Starts narrow inside the crack floor so it never slips against the iron jaws, then
 * fans out into layered licking flame petals, glowing veils and dancing ember stamens.
 */
function fireFlower(ctx, m, base, axis, R, { pal, petals = 8, seed = 0, phase = 0, depth = 0.22 } = {}) {
  const { rng, lit } = ctx, f = safeFrame(base, axis)

  // Glowing molten magma hearth welding the crack floor up to the fire flower's pivot without overshooting below ground.
  m.at(f, R).bind(0, 0)
  rigid(m, () => {
    surface(m, ctx.k(20, 10), ctx.k(10, 5), (u, v) => {
      const a = u * TAU, b = v * Math.PI, r = 0.22 * (1 + 0.08 * Math.sin(a * 5 + seed))
      const y = mix(-depth, 0.12, 0.5 - 0.5 * Math.cos(b))
      return [Math.cos(a) * Math.sin(b) * r, y, Math.sin(a) * Math.sin(b) * r]
    }, {
      loop: true,
      paint: (u, v) => {
        const hot = 0.45 + 0.55 * v
        m.flex(0).skin(0.7, 0.5, 0.05).ink(mixc(pal.fire, pal.white, hot * 0.8), 1).glow(hot > 0.7 ? pal.white : pal.flame, (0.7 + 0.3 * hot) * lit)
      },
    })
  }, 0, 0)

  // Whole fire bloom pivots as one fiery body at base (above the molten hearth, clear of the iron rims).
  m.at().bind(0, phase)
  holdPivot(m, base, f.y, () => {
    m.at(f, R)
    // 1. Two whorls of sinuous, scalloped licking flame petals (thin two-sided glowing blades).
    const nu = ctx.k(8, 5), nv = ctx.k(16, 8)
    for (let w = 0; w < 2; w++) {
      const k = w === 0 ? petals : Math.max(5, petals - 2)
      const L = w === 0 ? 1.12 : 0.86, W = w === 0 ? 0.42 : 0.32
      const open = w === 0 ? 0.52 : 0.28
      for (let i = 0; i < k; i++) {
        const a = (i + w * 0.5) / k * TAU + seed + rng.range(-0.08, 0.08), pPh = (phase + a / TAU) % 1
        const rad = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
        const pL = L * rng.range(0.88, 1.15), pW = W * rng.range(0.88, 1.12), lick = rng.range(2.2, 3.8)
        surface(m, nu, nv, (u, v) => {
          const x = (u - 0.5) * 2, ax = Math.abs(x)
          const flare = v === 0 ? 0 : 0.1 + 0.9 * smooth(0, 0.45, v)
          const env = v === 0 || v === 1 ? 0 : Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.62 * (1 - 0.32 * v)
          const tongue = 1 + 0.22 * Math.sin(v * lick * Math.PI + i) * smooth(0.25, 0.9, v) * ax
          const bw = pW * 0.5 * env * flare * tongue
          const twist = Math.sin(v * Math.PI * 1.4 + i * 1.3 + seed) * 0.16 * v
          const r = flare * pL * Math.sin(open) * v * 0.72 - v * v * pL * (w === 0 ? 0.12 : 0.2) * (1 - ax * 0.3)
          const y = v * pL * (w === 0 ? 0.88 : 1.04) + ax * ax * bw * 0.2
          const cup = (1 - ax * ax) * bw * 0.35
          return [
            rad[0] * (r + cup) + side[0] * (x * bw + twist * pW),
            y,
            rad[2] * (r + cup) + side[2] * (x * bw + twist * pW),
          ]
        }, {
          thin: true,
          paint: (u, v) => {
            const ax = Math.abs(u - 0.5) * 2
            const vein = (1 - smooth(0, 0.22, ax)) * 0.75 + smooth(0.72, 1, ax) * 0.45
            const heat = clamp((1 - v * 0.55) * 0.75 + vein * 0.45)
            const c = v < 0.35
              ? mixc(pal.white, pal.flame, v / 0.35)
              : mixc(pal.flame, pal.fire, smooth(0.35, 0.92, v) * (0.45 + 0.55 * ax))
            m.flex(0.22, v, pPh).skin(0.88, 0.35, 0.08).ink(c, 1)
              .glow(heat > 0.72 ? pal.white : heat > 0.42 ? pal.flame : pal.fire, clamp(0.55 + 0.45 * heat) * lit)
          },
        })
      }
    }

    // 2. Ethereal translucent outer fire-haze veils curling up from the bloom heart.
    const nv2 = ctx.k(12, 6), nVeil = 5
    for (let i = 0; i < nVeil; i++) {
      const a0 = i / nVeil * TAU + seed + 0.35, pPh = (phase + i / nVeil) % 1
      surface(m, 5, nv2, (u, v) => {
        const x = (u - 0.5) * 2, a = a0 + v * 1.45 * (i % 2 ? 1 : -1)
        const r = smooth(0.12, 0.72, v) * 0.42 * (1 - v * 0.22), w = 0.25 * Math.sin(Math.PI * v) ** 0.6
        const rad = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)]
        return [rad[0] * r + side[0] * x * w, v * 1.28, rad[2] * r + side[2] * x * w]
      }, {
        glass: true,
        paint: (u, v) => {
          const mid = 1 - Math.abs(u - 0.5) * 2, fade = Math.sin(Math.PI * v) ** 0.5
          m.flex(0.3, v, pPh).skin(0.92 - mid * 0.14, 0.3, 0.15)
            .ink(mixc(pal.fire, pal.flame, 1 - v * 0.65), 1)
            .glow(v < 0.4 ? pal.flame : pal.fire, clamp(fade * (0.4 + 0.5 * mid)) * lit)
        },
      })
    }

    // 3. Crown of curved blazing flame stamens + twisted central fire spire.
    const ns = ctx.count(10) + 4
    for (let i = 0; i < ns; i++) {
      const a = i * GOLDEN + seed, fl = rng.range(0.2, 0.42), h = rng.range(0.55, 0.98), pPh = (phase + i / ns) % 1
      const pts = curve([
        [0, 0.02, 0],
        [Math.cos(a) * fl * 0.35, h * 0.52, Math.sin(a) * fl * 0.35],
        [Math.cos(a) * fl, h, Math.sin(a) * fl],
      ], ctx.k(8, 4))
      tube(m, pts, {
        keepRoot: true, sides: 4, cap: 'point', radius: t => mix(0.022, 0.008, t) * Math.sqrt(smooth(0, 0.08, t)),
        paint: t => m.flex(0.24, t, pPh).skin(0.75, 0.5, 0.05).ink(mixc(pal.white, pal.flame, t), 1).glow(t < 0.4 ? pal.white : pal.flame, (0.7 + 0.3 * (1 - t)) * lit),
      })
      const e = pts[pts.length - 1], d = norm(sub(e, pts[pts.length - 2]))
      turned(m, mad(e, d, -0.02), d, 0.04, PROFILES.drop, {
        sides: 6,
        paint: v => m.flex(0.24, 1, pPh).skin(0.8, 0.7, 0.05).ink(mixc(pal.flame, pal.white, v), 1).glow(pal.white, 0.98 * lit),
      })
    }
    // Twisted central flame-pistil spire.
    const spPts = Array.from({ length: 12 }, (_, i) => {
      const t = i / 11, a = t * 5.2 + seed, r = 0.06 * Math.sin(t * Math.PI)
      return [Math.cos(a) * r, t * 1.15, Math.sin(a) * r]
    })
    tube(m, spPts, {
      keepRoot: true, sides: 6, cap: 'point', radius: t => 0.042 * (1 - t * 0.85) * Math.sqrt(smooth(0, 0.08, t)),
      paint: t => m.flex(0.2, t, phase).skin(0.85, 0.4, 0.05).ink(mixc(pal.white, pal.flame, t * 0.7), 1).glow(t < 0.55 ? pal.white : pal.flame, 0.96 * lit),
    })
  }, 1)
  m.at()
}

/** Dark fused impact-slag apron grounding a cracked meteorite into the soil. */
function impactApron(ctx, m, center, R, pal, seed) {
  m.at().bind(0, 0)
  rigid(m, () => {
    const nu = ctx.k(28, 12), nv = ctx.k(8, 4), tri = m.solid.length
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, q = 1 - v
      const lobe = 1 + 0.22 * Math.sin(a * 5 + seed) + 0.14 * Math.cos(a * 9 - seed * 2)
      const r = v === 1 ? 0 : R * q * 1.16 * lobe
      const y = v === 0 ? -Math.min(ctx.height * 0.018, R * 0.05) : R * 0.28 * Math.sin(v * Math.PI * 0.5) * (0.78 + 0.22 * lobe)
      return [center[0] + Math.cos(a) * r, y, center[2] + Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const hot = smooth(0.55, 1, v)
        m.flex(0).skin(0.04 + hot * 0.45, 0.48, 0.16)
          .ink(mixc(pal.crust, mixc(pal.iron, pal.fire, hot * 0.8), 0.25 + 0.65 * v), ctx.ground(p))
          .glow(pal.fire, hot * 0.72 * ctx.lit)
      },
    })
    seal(m, tri)
  }, 0, 0)
  m.at()
}

export function buildMeteorbloom(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cloven: 3, shattered: 2.8, impact: 2.5, twin: 2.2 }))
  const pal = lithicPal(ctx, 'meteor'), a0 = rng.range(0, TAU)
  const petals = clamp(Math.round(g.petals ?? 8), 5, 12), split = clamp(g.split ?? 0.65, 0.35, 1)
  const bloomSz = clamp(g.tipSize ?? 1, 0.75, 1.35)
  const craters = ctx.once('craters', r => makeCraters(r, clamp(Math.round(g.craters ?? 18), 10, 26), a0))

  const sit = 0.88
  if (plan === 'cloven') {
    // Two massive cratered iron meteorite halves cracked apart on an impact slag rim, one grand fire flower erupting from the cleft.
    const R = H * rng.range(0.3, 0.37), sep = R * mix(0.52, 0.72, split), X = [Math.cos(a0), 0, Math.sin(a0)]
    impactApron(ctx, m, [0, 0, 0], R * 1.28, pal, a0)
    groundRoots(ctx, m, foot(R * 1.1), { stone: true })
    for (const sg of [-1, 1]) {
      const r = R * (sg > 0 ? 1 : 0.93), c = [X[0] * sg * sep, r * sit, X[2] * sg * sep]
      const openDir = norm([-X[0] * sg * 0.64, 0.77, -X[2] * sg * 0.64])
      craterShell(ctx, m, c, openDir, r, {
        openAngle: 1.44, thick: 0.28, craters, seed: a0 + (sg > 0 ? 1.2 : 4.8), pal, stretch: [0.96, 1.03, 0.92],
      })
    }
    const fR = H * 0.56 * bloomSz
    fireFlower(ctx.fork('mf0'), m, [0, R * 0.44, 0], UP, fR, {
      pal, petals, seed: a0, phase: 0.15, depth: R * 0.34 / fR,
    })
  } else if (plan === 'shattered') {
    // 3–4 splayed cratered iron shell lobes bursting outward like volcanic calyx jaws around a central fiery caldera.
    const nLobes = rng.int(3, 4), R = H * rng.range(0.26, 0.33), sep = R * mix(0.58, 0.78, split)
    impactApron(ctx, m, [0, 0, 0], R * 1.38, pal, a0)
    groundRoots(ctx, m, foot(R * 1.15), { stone: true })
    for (let i = 0; i < nLobes; i++) {
      const a = a0 + i / nLobes * TAU + rng.range(-0.18, 0.18), out = [Math.cos(a), 0, Math.sin(a)]
      const r = R * rng.range(0.84, 1.06), c = [out[0] * sep, r * sit, out[2] * sep]
      const openDir = norm([-out[0] * 0.58, 0.82, -out[2] * 0.58])
      craterShell(ctx, m, c, openDir, r, {
        openAngle: 1.5, thick: 0.25, craters, seed: a0 + i * 3.1, pal, stretch: [0.94, 1.04, 0.94],
      })
    }
    const fR = H * 0.6 * bloomSz
    fireFlower(ctx.fork('mf0'), m, [0, R * 0.42, 0], UP, fR, {
      pal, petals: petals + 1, seed: a0, phase: 0.2, depth: R * 0.32 / fR,
    })
  } else if (plan === 'impact') {
    // One massive tilted cratered iron meteorite embedded at impact angle, with a glowing side-cleft bursting out a sweeping fire plume-flower.
    const R = H * rng.range(0.35, 0.42), out = [Math.cos(a0), 0, Math.sin(a0)]
    const c = [-out[0] * R * 0.1, R * sit, -out[2] * R * 0.1]
    const openDir = norm([out[0] * 0.48, 0.88, out[2] * 0.48])
    impactApron(ctx, m, [c[0], 0, c[2]], R * 1.25, pal, a0)
    groundRoots(ctx, m, foot(R * 1.15, [c[0], 0, c[2]]), { stone: true })
    craterShell(ctx, m, c, openDir, R, {
      openAngle: mix(1.15, 1.42, split), thick: 0.26, craters, seed: a0 + 2.5, pal, stretch: [1.02, 1.03, 0.94],
    })
    const fR = H * 0.54 * bloomSz
    fireFlower(ctx.fork('mf0'), m, mad(c, openDir, R * 0.06), openDir, fR, {
      pal, petals, seed: a0 + 1, phase: 0.1, depth: R * 0.84 / fR,
    })
  } else {
    // Twin: one primary cracked meteorite + one smaller fused companion fragment beside it, each blooming with fire.
    const R1 = H * 0.3, R2 = R1 * rng.range(0.58, 0.72), X = [Math.cos(a0), 0, Math.sin(a0)]
    const c1 = [-X[0] * R1 * 0.5, R1 * sit, -X[2] * R1 * 0.5], c2 = [X[0] * (R1 + R2) * 0.84, R2 * sit, X[2] * (R1 + R2) * 0.84]
    impactApron(ctx, m, [c1[0], 0, c1[2]], R1 * 1.18, pal, a0)
    impactApron(ctx, m, [c2[0], 0, c2[2]], R2 * 1.18, pal, a0 + 3)
    groundRoots(ctx, m, foot(R1 * 1.1, [c1[0], 0, c1[2]]), { stone: true })
    const d1 = norm([-X[0] * 0.32, 0.95, -X[2] * 0.32]), d2 = norm([X[0] * 0.45, 0.89, X[2] * 0.45])
    craterShell(ctx, m, c1, d1, R1, { openAngle: 1.32, thick: 0.26, craters, seed: a0, pal, stretch: [1, 1.03, 0.94] })
    craterShell(ctx, m, c2, d2, R2, { openAngle: 1.24, thick: 0.26, craters, seed: a0 + 7.1, pal, stretch: [1, 1.03, 0.94] })
    const fR1 = H * 0.52 * bloomSz, fR2 = H * 0.32 * bloomSz
    fireFlower(ctx.fork('mf0'), m, mad(c1, d1, R1 * 0.05), d1, fR1, { pal, petals, seed: a0, phase: 0.1, depth: R1 * 0.83 / fR1 })
    fireFlower(ctx.fork('mf1'), m, mad(c2, d2, R2 * 0.05), d2, fR2, { pal, petals: Math.max(5, petals - 2), seed: a0 + 4, phase: 0.55, depth: R2 * 0.83 / fR2 })
  }
  m.at()
}
