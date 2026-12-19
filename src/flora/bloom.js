// Parametric Flower Engine: turns a concise botanical floral formula into a complete alien flower family builder.
// Supports 8 inflorescence architectures (solitary, spike, raceme, umbel, capitulum, panicle, bellcluster, rosette),
// radial / bilateral / orchid symmetries, fused corolla tubes, recurved/ruffled petals, coronas, nectar spurs,
// stamen cages, glowing anthers, and 5 foliage styles — scaling effortlessly to 100s of distinct flower species.
import { add, clamp, cross, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROOTS } from '../parts/roots.js'

const UP = [0, 1, 0], DOWN = [0, -1, 0]
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

function flowerRoots(ctx, m, H, r = H * 0.1) {
  const sk = { limbs: [{ nodes: [{ p: [0, 0, 0], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 }, { p: [0, H * 0.2, 0], r: r * 0.5, t: 0.2, flex: 0.1, phase: 0, len: H * 0.2, u: 1 }], depth: 0, dir: UP }], tips: [], height: H, length: H }
  ROOTS.web(ctx.fork('roots'), m.at().flex(0).glow(), sk)
}

function drawFoliage(ctx, m, base, H, style, nBase = 8) {
  const { rng, pal, lit } = ctx, n = ctx.count(nBase) + 4
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.15, 0.15)
    const tilt = style === 'sword' ? mix(0.18, 0.72, i / n) : style === 'rosette' ? mix(0.65, 1.32, i / n) : mix(0.45, 1.05, i / n)
    const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
    const L = H * (style === 'sword' ? 0.62 : style === 'heart' ? 0.34 : 0.42) * rng.range(0.75, 1.15)
    const W = L * (style === 'sword' ? 0.14 : style === 'heart' ? 0.68 : style === 'fern' ? 0.26 : 0.34)
    m.at(frame(add(base, [Math.cos(a) * H * 0.03, H * 0.015, Math.sin(a) * H * 0.03]), dir), 1).bind(0.14, i * 0.06)
    surface(m, 3, 5, (u, v) => {
      const s = (u - 0.5) * 2
      const notch = style === 'fern' ? (0.65 + 0.35 * Math.abs(Math.sin(v * 20))) : 1
      const env = Math.sin(Math.PI * clamp(v * 0.96 + 0.02)) ** (style === 'heart' ? 0.45 : 0.68) * notch
      return [s * W * 0.5 * env, v * L, -v * v * L * (style === 'sword' ? 0.08 : 0.24) + Math.abs(s) * W * 0.1]
    }, {
      thin: true,
      paint: (u, v) => m.flex(L * 0.15, v, i * 0.06).skin(0.55, 0.65).ink(pal.leafAt(0.18 + v * 0.55), 0.55 + 0.45 * v).glow(pal.glow, smooth(0.75, 1, v) * 0.25 * lit),
    })
  }
  m.at()
}

/** Render one parametric alien bloom in local frame f at radius R. */
export function drawParametricBloom(ctx, m, f, R, spec, flex = 0.35, ph = 0) {
  const { pal, lit } = ctx
  const petals = spec.petals ?? 5
  const whorls = spec.whorls ?? 1
  const sym = spec.symmetry ?? 'radial'
  const tubeAmt = clamp(spec.tube ?? 0, 0, 1)
  const cup = clamp(spec.cup ?? 0.45, 0, 1)
  const curl = spec.curl ?? 0.25
  const ruffle = spec.ruffle ?? 0
  const width = spec.petalWidth ?? 0.55
  const glass = !!spec.glass
  const corona = spec.corona ?? 0
  const spurs = spec.spurs ?? 0
  const disc = spec.disc ?? 0.25
  const stCount = spec.stamens ?? 5
  const stLen = spec.stamenLen ?? 0.65

  m.at(f, R).bind(flex, ph)

  // Optional fused tubular corolla throat (trumpets, bells, lilies, morning glory, foxglove, datura)
  if (tubeAmt > 0.12) {
    const tL = 0.75 + tubeAmt * 1.15
    surface(m, ctx.k(14, 8), ctx.k(8, 4), (u, v) => {
      const a = u * TAU, flare = mix(0.18, 0.95 + (1 - cup) * 0.35, v ** (1.6 - cup * 0.6))
      const lob = 1 + (0.08 + ruffle * 0.14) * Math.cos(a * petals) * smooth(0.45, 1, v)
      return [Math.cos(a) * flare * lob, v * tL, Math.sin(a) * flare * lob]
    }, {
      loop: true, thin: true, glass,
      paint: (u, v) => {
        const vein = Math.abs(Math.cos(u * TAU * petals)) ** 6
        m.flex(0).skin(glass ? 0.9 : 0.75, 0.88, 0.25).ink(mixc(pal.throat, pal.discAt(0.3 + v * 0.65), v * 0.85)).glow(v < 0.45 ? pal.glow2 : pal.glow, (smooth(0.5, 0, v) * 0.65 + vein * 0.45 + smooth(0.75, 1, v) * 0.45) * lit)
      },
    })
  }

  // Receptacle / composite central disc (for daisies, dahlias, marigolds, proteas, anemones)
  if (disc > 0.08) {
    turned(m, [0, -0.05, 0], UP, disc, [[0, 0], [0.95, 0.12], [1, 0.38], [0.7, 0.62], [0, 0.7]], {
      sides: ctx.sides(10),
      paint: v => m.flex(0).skin(0.55, 0.8).ink(mixc(pal.throat, pal.tip, v * 0.65)).glow(pal.glow2, (0.35 + v * 0.65) * lit),
    })
  }

  // Concentric petal whorls (1..4 whorls for peonies, dahlias, roses, camellias, lotus-like blooms)
  const petalY0 = tubeAmt > 0.12 ? (0.45 + tubeAmt * 0.55) : 0.05
  if (tubeAmt < 0.85) {
    const nu = ctx.k(4, 3), nv = ctx.k(6, 4)
    for (let w = 0; w < whorls; w++) {
      const q = whorls === 1 ? 0.5 : w / (whorls - 1)
      const cnt = Math.max(3, Math.round(petals * mix(1.0, 0.78, q)))
      const scale = mix(1.05, 0.58, q), baseTilt = mix(1.25 - cup * 0.75, 0.45 - cup * 0.25, q)
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * TAU + w * (Math.PI / cnt)
        let pScale = scale, pW = width, pCurl = curl
        if (sym === 'bilateral') {
          const topness = Math.cos(a)
          pScale *= topness > 0 ? 1.18 : 0.82
          pW *= topness > 0 ? 1.15 : 0.9
        } else if (sym === 'orchid' && i === 0 && w === 0) {
          pScale *= 1.32; pW *= 1.45; pCurl += 0.35 // exaggerated glowing labellum lip!
        }
        const tilt = clamp(baseTilt + (sym === 'orchid' && i === 0 ? 0.35 : 0), 0.18, 1.45)
        const dir = norm([Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)])
        const ox = Math.cos(a) * disc * 0.55, oz = Math.sin(a) * disc * 0.55
        const pf = frame([ox, petalY0 + q * 0.08, oz], dir)
        m.at(frame(add(f.o, add(mul(f.x, pf.o[0] * R), add(mul(f.y, pf.o[1] * R), mul(f.z, pf.o[2] * R)))), norm(add(mul(f.x, dir[0]), add(mul(f.y, dir[1]), mul(f.z, dir[2]))))), R * pScale).bind(flex, ph)
        surface(m, nu, nv, (u, v) => {
          const s = (u - 0.5) * 2
          const env = Math.sin(Math.PI * clamp(v * 0.95 + 0.02)) ** (spec.pointed ? 0.85 : 0.48)
          const ruf = ruffle ? Math.sin(u * Math.PI * 5 + i) * 0.16 * ruffle * v : 0
          const bowl = (1 - s * s) * (0.14 * cup) * Math.sin(Math.PI * v)
          return [s * pW * 0.55 * env, v * 1.15, -v * v * pCurl * 0.48 + bowl + ruf]
        }, {
          thin: true, glass,
          paint: (u, v) => {
            const edge = Math.abs(u - 0.5) * 2
            const col = mixc(pal.discAt(clamp(0.2 + q * 0.35 + v * 0.4)), pal.tip, (sym === 'orchid' && i === 0 ? 0.55 : 0.25) * v + edge * 0.25)
            m.flex(0.2, v, ph + i * 0.03).skin(glass ? 0.9 : 0.74, 0.84, 0.22).ink(col, 0.55 + 0.45 * v).glow(w === whorls - 1 ? pal.glow2 : pal.glow, (smooth(0.55, 1, v) * 0.52 + edge * 0.22) * lit)
          },
        })
      }
    }
  }

  // Optional glowing corona trumpet/ring (daffodil, passionflower, alien halo)
  if (corona > 0.1) {
    m.at(f, R * corona * 0.65).bind(flex, ph)
    turned(m, [0, 0.05, 0], UP, 1, [[0, 0], [0.55, 0.2], [0.85, 0.9], [1, 1.2], [0.75, 1.15], [0.42, 0.35], [0, 0.15]], {
      sides: ctx.sides(12), glass: true,
      paint: v => m.flex(0.14, v, ph).skin(0.88, 0.92, 0.3).ink(pal.tip).glow(pal.glow2, (0.45 + v * 0.55) * lit),
    })
  }

  // Optional backward nectar spurs (columbine, delphinium, violet, alien spur-bloom)
  if (spurs > 0.1) {
    m.at(f, R).bind(flex, ph)
    const sc = Math.min(petals, 5)
    for (let i = 0; i < sc; i++) {
      const a = i / sc * TAU
      const pts = [[Math.cos(a) * 0.16, 0.04, Math.sin(a) * 0.16], [Math.cos(a) * 0.45, -0.45 * spurs, Math.sin(a) * 0.45], [Math.cos(a) * 0.22, -0.95 * spurs, Math.sin(a) * 0.22]]
      tube(m, pts, { sides: 4, cap: 'round', radius: t => mix(0.11, 0.03, t), paint: t => m.flex(0.12, t, ph).skin(0.75, 0.9).ink(pal.discAt(0.5)).glow(pal.glow2, (0.35 + t * 0.6) * lit) })
    }
  }

  // Luminous stamens & glowing pollen anthers
  if (stCount > 0) {
    m.at(f, R).bind(flex, ph)
    for (let i = 0; i < stCount; i++) {
      const a = i / stCount * TAU + 0.3, spread = 0.24 + (1 - cup) * 0.22
      const tip = [Math.cos(a) * spread, stLen * (0.85 + 0.3 * (i % 2)), Math.sin(a) * spread]
      tube(m, [[0, 0.02, 0], lerp([0, 0.02, 0], tip, 0.5), tip], { sides: 3, cap: 'round', radius: () => 0.025, paint: t => m.flex(0.15, t, ph).skin(0.8, 0.92).ink(pal.tip).glow(pal.glow, t * 0.65 * lit) })
      turned(m, tip, UP, 0.068, PROFILES.ball, { sides: 5, paint: () => m.flex(0.15, 1, ph).skin(0.88, 0.96).ink(pal.tip).glow(pal.glow2, 0.95 * lit) })
    }
  }
  m.at()
}

/** Compile a declarative floral formula spec into a full AstrobotanyJS build(ctx, m) function. */
export function makeBloomBuilder(spec) {
  return function buildParametricFlower(ctx, m) {
    const { rng, g, pal, lit, height: H } = ctx
    const sLen = clamp(g.stemLength ?? 1, 0.45, 2.0), hTot = H * sLen
    const inf = spec.inflorescence ?? 'solitary'
    const tipS = clamp(g.tipSize ?? 1, 0.65, 1.5)
    flowerRoots(ctx, m, H, H * 0.12)
    drawFoliage(ctx, m, [0, 0, 0], H, spec.foliage ?? 'rosette', spec.foliageCount ?? 8)

    const drawStem = (pts, r0, r1, ph, flex0 = 0, flex1 = 0.38) => {
      m.at()
      const N = pts.length - 1
      tube(m, pts, {
        sides: ctx.sides(6), keepRoot: true, cap: 'round',
        radius: t => mix(r0, r1, t),
        paint: t => { const f = t * N, j = Math.min(N - 1, Math.floor(f)), q = lerp(pts[j], pts[j + 1], f - j); m.root(q, UP, false).bind(mix(flex0, flex1, t), ph).flex(0).skin(0.45, 0.65).ink(pal.leafAt(0.2 + t * 0.4)).glow() },
      })
    }

    if (inf === 'solitary' || inf === 'capitulum') {
      const count = spec.stems ?? (inf === 'capitulum' ? 3 : 2)
      for (let i = 0; i < count; i++) {
        const a = i * GOLDEN, r = i === 0 ? 0 : H * 0.16, L = hTot * (i === 0 ? 0.88 : rng.range(0.58, 0.82))
        const top = [Math.cos(a) * (r + H * 0.12), L, Math.sin(a) * (r + H * 0.12)]
        drawStem([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + H * 0.05), L * 0.52, Math.sin(a) * (r + H * 0.05)], top], H * 0.025, H * 0.015, i * 0.15)
        const fDir = norm([Math.cos(a) * 0.28, 0.92, Math.sin(a) * 0.28])
        const bR = H * (spec.headR ?? 0.24) * (i === 0 ? 1 : 0.78) * tipS
        drawParametricBloom(ctx, m, frame(top, fDir), bR, spec, 0.38, i * 0.15)
      }
    } else if (inf === 'spike' || inf === 'raceme') {
      const stalks = spec.stems ?? 3
      for (let s = 0; s < stalks; s++) {
        const a = s * GOLDEN, r = s === 0 ? 0 : H * 0.14, L = hTot * (s === 0 ? 0.96 : rng.range(0.65, 0.86)), ph = s * 0.17
        const top = [Math.cos(a) * (r + H * 0.08), L, Math.sin(a) * (r + H * 0.08)]
        drawStem([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + H * 0.04), L * 0.52, Math.sin(a) * (r + H * 0.04)], top], H * 0.024, H * 0.01, ph)
        const nFl = ctx.count(spec.florets ?? 8) + 5
        for (let k = 0; k < nFl; k++) {
          const t = mix(0.32, 0.96, k / (nFl - 1)), q = lerp([Math.cos(a) * r, 0, Math.sin(a) * r], top, t), fa = a + k * GOLDEN
          const out = norm([Math.cos(fa) * 0.85, inf === 'raceme' ? -0.35 : 0.35, Math.sin(fa) * 0.85])
          const bPos = inf === 'raceme' ? mad(q, out, H * 0.07) : mad(q, out, H * 0.015)
          if (inf === 'raceme') { m.at().bind(t * 0.38, ph); tube(m, [q, bPos], { sides: 3, cap: 'round', radius: () => H * 0.007, paint: () => m.flex(0).skin(0.4, 0.6).ink(pal.leafAt(0.4)).glow() }) }
          drawParametricBloom(ctx, m, frame(bPos, out), H * (spec.headR ?? 0.095) * mix(1.1, 0.55, k / nFl) * tipS, spec, t * 0.38, ph)
        }
      }
    } else if (inf === 'umbel' || inf === 'bellcluster') {
      const stalks = spec.stems ?? 2
      for (let s = 0; s < stalks; s++) {
        const a = s * GOLDEN, r = s === 0 ? 0 : H * 0.14, L = hTot * (s === 0 ? 0.78 : 0.62), ph = s * 0.2
        const top = [Math.cos(a) * (r + H * 0.08), L, Math.sin(a) * (r + H * 0.08)]
        drawStem([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + H * 0.04), L * 0.5, Math.sin(a) * (r + H * 0.04)], top], H * 0.028, H * 0.018, ph)
        const rays = ctx.count(spec.florets ?? 8) + 5
        for (let k = 0; k < rays; k++) {
          const ra = k * GOLDEN, tilt = inf === 'bellcluster' ? mix(0.85, 1.55, k / rays) : mix(0.25, 1.1, k / rays)
          const rDir = norm([Math.cos(ra) * Math.sin(tilt), Math.cos(tilt), Math.sin(ra) * Math.sin(tilt)])
          const pEnd = mad(top, rDir, H * 0.22)
          m.at().bind(0.38, ph)
          tube(m, [top, lerp(top, pEnd, 0.5), pEnd], { sides: 4, cap: 'round', radius: () => H * 0.009, paint: () => m.flex(0).skin(0.5, 0.65).ink(pal.leafAt(0.4)).glow() })
          const bDir = inf === 'bellcluster' ? norm([Math.cos(ra) * 0.35, -0.92, Math.sin(ra) * 0.35]) : rDir
          drawParametricBloom(ctx, m, frame(pEnd, bDir), H * (spec.headR ?? 0.115) * tipS, spec, 0.38, ph)
        }
      }
    } else if (inf === 'panicle') {
      const branches = ctx.count(spec.stems ?? 6) + 4
      drawStem([[0, 0, 0], [0, hTot * 0.45, 0], [0, hTot * 0.85, 0]], H * 0.028, H * 0.012, 0)
      for (let i = 0; i < branches; i++) {
        const t = mix(0.35, 0.95, i / branches), a = i * GOLDEN, L = H * mix(0.38, 0.16, i / branches)
        const base = [0, hTot * 0.85 * t, 0], end = add(base, [Math.cos(a) * L, L * 0.42, Math.sin(a) * L])
        drawStem([base, lerp(base, end, 0.5), end], H * 0.014, H * 0.007, 0, t * 0.38, 0.38)
        drawParametricBloom(ctx, m, frame(end, norm([Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5])), H * (spec.headR ?? 0.11) * tipS, spec, 0.38, 0)
      }
    } else { // 'rosette' low flowering cushion
      const n = ctx.count(spec.florets ?? 6) + 4
      for (let i = 0; i < n; i++) {
        const a = i * GOLDEN, r = H * 0.32 * Math.sqrt((i + 0.5) / n), L = hTot * rng.range(0.35, 0.65)
        const top = [Math.cos(a) * r, L, Math.sin(a) * r]
        drawStem([[Math.cos(a) * r * 0.4, 0, Math.sin(a) * r * 0.4], top], H * 0.018, H * 0.012, i * 0.1, 0, 0.25)
        drawParametricBloom(ctx, m, frame(top, norm([Math.cos(a) * 0.35, 0.92, Math.sin(a) * 0.35])), H * (spec.headR ?? 0.15) * tipS, spec, 0.25, i * 0.1)
      }
    }
    m.at()
  }
}
