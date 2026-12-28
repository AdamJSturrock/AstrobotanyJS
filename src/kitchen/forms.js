// The forms: what a dish is made of, in what numbers, how each part is prepared and where it goes. Each form says
//   slots(p)     what it needs from the pantry: p.pick(role, how) returns an item; plain data, nothing is grown
//   build(K, d)  how it is made, with the hands of make.js: K.part(id, about, f) for every part, in the order a cook works
// A dish has one focus off the middle, odd counts, something tall, three textures, room on the plate, and one thing alive.
import { add, aim, blend, bloomRamp, clamp, cos, flat, GOLDEN, max, min, mix, norm, PI, ramp3, round, sin, smooth, TAU, tune, UP } from './palette.js'
import { bend, boundsOf, COOK, cut } from './bits.js'
import { hues } from './make.js'

const ring = (n, a0 = 0) => Array.from({ length: n }, (_, i) => a0 + i / n * TAU)
/** What a colour does from its shadow to its light. */
export const of = c => ramp3(c.dark, c.c, c.light)
export const riceOf = (h, glow = 0) => ({ c: ramp3(tune(h.flesh.c, 0.02, 0.35), tune(h.flesh.light, 0.1, 0.3), [0.95, 0.94, 0.9]), light: glow, glow: h.glow.c, L: 0.0062, fat: 0.23 })
export const dark = (c, L = 0.3) => ramp3(tune(c, -0.5, 0.6), blend(tune(c, -0.3, 0.8), [0.02, 0.03, 0.03], 0.4), tune(c, -0.05 + L * 0.1, 0.9))
/** A vessel in a tone that lets the food speak: near black, bone, or the far side of its colour. */
export const clay = (tone, accent) => tone === 'ink' ? { glaze: ramp3([0.004, 0.005, 0.008], [0.01, 0.013, 0.02], tune(accent, -0.42, 0.45)), body: [0.012, 0.011, 0.012], line: tune(accent, -0.12, 0.8) } : tone === 'bone' ? { glaze: ramp3([0.34, 0.31, 0.27], [0.5, 0.47, 0.41], [0.66, 0.63, 0.56]), body: [0.2, 0.15, 0.11], line: tune(accent, -0.2, 0.8) } : { glaze: ramp3(tune(accent, -0.62, 0.35), tune(accent, -0.55, 0.4), tune(accent, -0.42, 0.45)), body: [0.02, 0.018, 0.018], line: [0.55, 0.46, 0.3] }

export const FORMS = {
  nigiri: {
    name: 'Nigiri and rolls', course: 'main', where: 'sushi', slots: p => ({ rice: p.pick('grain'), one: p.pick('flesh'), two: p.pick('flesh', { apart: 'one' }), three: p.pick('flesh', { apart: 'two' }), core: p.pick('round', { apart: 'one' }), roe: p.pick('roe'), wrap: p.pick('leaf'), hot: p.pick('hot') }),
    title: d => `${d.say('one')} nigiri and ${d.say('core')} rolls`, line: d => `Pressed on warm ${d.say('rice')}, with a wall of ${d.say('wrap')}. The roe is still counting.`,
    build(K, d) {
      const { r } = K, H = d.hues, rice = riceOf(H.rice, 0.04), weed = dark(H.wrap.skin.c), V = K.part('vessel', { name: 'A split of vein stone', step: 'plate' }, () => K.slab({ long: 0.31, wide: 0.165, tone: ramp3([0.004, 0.005, 0.006], [0.012, 0.014, 0.018], [0.045, 0.05, 0.06]), vein: H.roe.glow.c }))
      const X = [cos(V.yaw), -sin(V.yaw)], Z = [sin(V.yaw), cos(V.yaw)], at = (a, b) => [X[0] * a + Z[0] * b, X[1] * a + Z[1] * b], top = ['one', 'two', 'one', 'three'], cured = [b => COOK.cure(b), b => COOK.sear(b, { heat: 0.62, sides: 0.3, seed: 4 }), b => COOK.cure(b), b => COOK.glaze(b, { tint: H.three.juice.c, k: 0.2 })]
      top.forEach((slot, i) => { const [x, z] = at(-0.112 + i * 0.044, 0.012 - 0.004 * i), yaw = V.yaw + PI / 2 - 0.32, o = [x, V.floor, z]
        K.part('rice' + i, { name: 'Pressed rice', slot: 'rice', step: 'shape' }, () => K.block(o, yaw, 0.05, 0.025, 0.0195, rice))
        K.part('top' + i, { name: 'Slice', slot, step: 'cut' }, () => { const L = 0.063, b = cured[i](cut(d.items[slot], 'slab', { size: L, long: 0.84, wide: 0.42, thick: 0.1, off: [0.05, -0.3, 0.35, 0.1][i], detail: 0.24 })), B = boundsOf(b.P), thin = min(1, 0.0062 / B.size[1]), w = 0.0275 / B.size[2]; const s = bend(b, ([a, y, c]) => { const q = a / (L / 2); return [a * (1 - 0.05 * q * q), y * thin - 0.0125 * q ** 4 - 0.0025 * q * q - 0.0016 * (c * w / 0.0137) ** 4, c * w * (1 - 0.14 * q * q)] }); K.put(s, { x, z, yaw, rock: false, sink: 0.1, lift: 0.0006 }) })
        if (i === 1) K.part('strap', { name: 'Strap', slot: 'wrap', step: 'plate' }, () => { const q = [cos(yaw), -sin(yaw)], s2 = [sin(yaw), cos(yaw)], P = Array.from({ length: 17 }, (_, k) => { const u = k / 16 * 2 - 1, zz = u * 0.0165; const X2 = x + s2[0] * zz, Z2 = z + s2[1] * zz; return [X2, max(V.floor + 0.0004, K.tray.at(X2, Z2) + 0.0005), Z2] }); void q; K.ribbon(P, [q[0], 0, q[1]], 0.0042, weed) })
        if (i === 3 || i === 0) K.part('dab' + i, { name: 'Roe', slot: 'roe', step: 'garnish' }, () => K.roe(x, z, 0.006, 9, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0021 }))
      })
      // Rolls: a wall of weed, a ring of grain, and in the middle a slice of a whole small fruit, its pattern up.
      const rolls = [[0.066, 0.036], [0.106, 0.03], [0.07, -0.006], [0.111, -0.013], [0.088, -0.046]], R = 0.0178, hi = 0.021
      const core = cut(d.items.core, 'round', { size: 0.0205, thick: 0.34, detail: 0.2 }), cb = boundsOf(core.P)
      rolls.forEach(([a, b], i) => { const [x, z] = at(a, b), o = [x, V.floor, z], tilt = i === 4; void tilt; const h = hi * (1 + 0.05 * sin(i * 3))
        K.part('roll' + i, { name: 'Roll', slot: 'core', step: 'roll' }, () => { K.stamp(() => { K.wall(o, R, h, weed); K.disc([x, V.floor + h * 0.86, z], R * 0.96, rice.c(0.3)) }); const N = K.fine < 0.4 ? 40 : 92; K.stamp(() => { for (let k = 0; k < N; k++) { const q = R * mix(0.62, 0.95, ((k * 0.618) % 1) ** 0.6), t = k * GOLDEN + i; K.grain([x + cos(t) * q, V.floor + h * 0.94 + r.range(-0.0006, 0.0008), z + sin(t) * q], norm([r.range(-1, 1), r.range(-0.2, 0.9), r.range(-1, 1)]), rice.L * 0.82, rice.fat, v => rice.c(0.35 + 0.55 * v), 0.03, rice.glow) } }); K.put(core, { x, z, yaw: i * 2.1, y: V.floor + h * 0.97 - cb.size[1] / 2 + 0.0012, rock: false }) })
        if (i === 0) K.part('crown', { name: 'Roe', slot: 'roe', step: 'garnish' }, () => K.roe(x, z, 0.0075, 13, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0024 })) })
      const [px, pz] = at(-0.118, -0.052), [gx, gz] = at(-0.05, -0.05)
      K.part('sauce', { name: 'Dark sauce', slot: 'hot', step: 'sauce' }, () => K.pool(gx + 0.02, gz + 0.004, 0.0205, { film: 0.0015, ink: ramp3([0.012, 0.004, 0.004], tune(H.hot.juice.c, -0.4, 0.9), tune(H.hot.juice.c, -0.05, 1.1)), glow: H.hot.glow.c, light: 0.12, stretch: [1.7, 0.8], yaw: V.yaw + 0.25, wander: 0.35 }))
      K.part('paste', { name: 'Hot paste', slot: 'hot', step: 'garnish' }, () => { const c = of(H.hot.flesh); K.stamp(() => K.quenelle([px, V.floor, pz], 0.0125, V.yaw + 0.6, t => c(0.15 + 0.75 * t), { grain: 0.09, glow: H.hot.glow.c, light: 0.12 })) })
      K.part('petals', { name: 'Pickled petals', slot: 'one', step: 'garnish' }, () => { const c = ramp3(tune(H.core.skin.c, -0.05, 0.9), tune(H.core.skin.light, 0.12, 0.7), [1, 0.93, 0.92]), [x, z] = at(-0.09, -0.05); for (let k = 0; k < 7; k++) K.curl([x + 0.007 * cos(k * GOLDEN) * (k / 6) ** 0.5, V.floor + 0.0005, z + 0.007 * sin(k * GOLDEN) * (k / 6) ** 0.5], 0.0085 * (1.1 - 0.07 * k), k * GOLDEN, c) })
      K.part('sprigs', { name: 'Young leaf', slot: 'wrap', step: 'garnish' }, () => { const c = of(H.wrap.flesh); [[0.02, -0.052, 0.4], [0.03, -0.054, 1.5], [0.012, -0.058, -0.6]].forEach(([a, b, y], k) => { const [x, z] = at(a, b); K.sprig(x, z, 0.024 - 0.003 * k, { ink: c, yaw: y + V.yaw, open: 0.75, lit: 0.6, glow: H.wrap.glow.c, rim: 0.25, edge: c(1) }) }) })
    },
  },

  salad: {
    name: 'Living salad', course: 'starter', where: 'bowl', slots: p => ({ leaf: p.pick('leaf'), second: p.pick('leaf', { apart: 'leaf' }), slice: p.pick('round'), wedge: p.pick('juicy', { apart: 'slice' }), root: p.pick('root'), roe: p.pick('roe'), dress: p.pick('juicy') }),
    title: d => `Living salad of ${d.say('leaf')} and ${d.say('slice')}`, line: d => `Dressed in ${d.say('dress')} at the table. The leaves turn to whoever is hungriest.`,
    build(K, d) {
      const { r } = K, H = d.hues, w = clay(d.vessel.tone, H.slice.skin.c), V = K.part('vessel', { name: 'Low bowl', step: 'plate' }, () => K.bowl({ R: 0.112, high: 0.042, inner: w.glaze, outer: ramp3(w.body, tune(w.body, 0.05), tune(w.body, 0.14)), line: w.line, foot: 0.5 }))
      const A = of(H.leaf.flesh), B = of(H.second.skin), veinA = H.leaf.flesh.light, veinB = tune(H.second.flesh.c, 0.12, 0.9), leaves = (n, R0, L0, open, y0, k0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + k0 + r.range(-0.2, 0.2), q = i % 3 === 1, L = L0 * r.range(0.85, 1.12); K.sprig(cos(a) * R0, sin(a) * R0, L, { y: y0 + r.range(-0.002, 0.003), yaw: a, open: open + r.range(-0.15, 0.15), ink: q ? B : A, vein: q ? veinB : veinA, edge: q ? tune(H.second.skin.c, 0.1, 1.2) : tune(H.leaf.skin.c, 0.05, 1.1), w: q ? v => 0.3 * sin(PI * v ** 0.75) * (1 + 0.28 * sin(v * 24)) + 0.02 : v => 0.42 * sin(PI * clamp(v * 0.94 + 0.05) ** 0.85), ruffle: q ? 0.4 : 1.1, curl: 0.9 + r.range(-0.2, 0.5), veins: 8, lit: 0.3, glow: q ? H.second.glow.c : H.leaf.glow.c, rim: 0.14, sway: 0.12, fold: 0.16 }) } }
      K.part('leaves', { name: 'Leaves', slot: 'leaf', step: 'plate' }, () => K.stamp(() => { K.mound(0, 0, 0.074, 0.007, 0.028, tune(A(0), -0.12, 0.6)); leaves(12, 0.044, 0.056, 1.0, 0.02, 0); leaves(10, 0.026, 0.05, 0.78, 0.03, 0.5); leaves(6, 0.008, 0.042, 0.4, 0.036, 1.1) }))
      const disc = [cut(d.items.slice, 'round', { size: 0.046, thick: 0.1, detail: 0.24 }), cut(d.items.slice, 'round', { size: 0.041, thick: 0.1, off: 0.5, detail: 0.24 })], faceIt = a => [0.55 * cos(a), -0.55 * sin(a)]
      K.part('slices', { name: 'Slices', slot: 'slice', step: 'cut' }, () => [[0.044, 0.02, 0.3], [0.024, 0.05, 1.3], [-0.044, 0.018, 2.5]].forEach(([x, z, a], i) => { const g = Math.atan2(x, z); K.put(disc[i % 2], { x, z, yaw: a, lx: 0.62 * cos(g), lz: -0.62 * sin(g), rock: false, sink: 0.3, sway: 0.0005 }) })); void faceIt
      const wed = COOK.glaze(cut(d.items.wedge, 'wedge', { size: 0.036, n: 7, detail: 0.2 }), { tint: H.wedge.juice.c, k: 0.06 }); K.part('wedges', { name: 'Wedges', slot: 'wedge', step: 'cut' }, () => [[-0.012, 0.048, 0.5], [0.058, -0.016, 2.2], [-0.052, -0.022, 4]].forEach(([x, z, yaw]) => K.put(wed, { x, z, yaw, sink: 0.25 })))
      const sticks = cut(d.items.root, 'stick', { size: 0.034, detail: 0.12, wide: 0.13, thick: 0.13 }); K.part('sticks', { name: 'Matchsticks', slot: 'root', step: 'cut' }, () => { for (let i = 0; i < 9; i++) K.put(sticks, { x: -0.004 + 0.014 * r.range(-1, 1), z: -0.004 + 0.014 * r.range(-1, 1), yaw: r.range(0, 3), lx: r.range(-0.6, 0.6), rock: i % 2 === 0, sink: 0.15 }) })
      K.part('roe', { name: 'Roe', slot: 'roe', step: 'garnish' }, () => { K.roe(0.02, 0.03, 0.009, 14, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0028 }); for (let i = 0; i < 9; i++) K.roe(r.range(-0.06, 0.06), r.range(-0.05, 0.06), 0.001, 1, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0024 }) })
      K.part('dressing', { name: 'Dressing', slot: 'dress', step: 'sauce' }, () => { const c = of(H.dress.juice); for (let i = 0; i < 26; i++) { const a = i * GOLDEN, q = 0.068 * Math.sqrt((i + 0.5) / 26), x = cos(a) * q, z = sin(a) * q; K.dots([[x, z]], 0.0024 * r.range(0.5, 1.3), { ink: c, glow: H.dress.glow.c, light: 0.4 }) } })
      K.part('tendrils', { name: 'Feelers', slot: 'second', step: 'garnish' }, () => { for (let i = 0; i < 5; i++) K.tendril(r.range(-0.03, 0.03), r.range(-0.03, 0.03), 0.055 * r.range(0.8, 1.2), i * GOLDEN, { ink: B, glow: H.second.glow.c, tip: H.roe.glow.c }) })
    },
  },

  noodles: {
    name: 'Noodle bowl', course: 'main', where: 'bowl', slots: p => ({ noodle: p.pick('grain'), broth: p.pick('juicy'), slice: p.pick('flesh', { apart: 'broth' }), egg: p.pick('egg'), ringed: p.pick('ringed'), leaf: p.pick('leaf'), hot: p.pick('hot') }),
    title: d => `${d.say('noodle')} noodles in ${d.say('broth')} broth`, line: d => `Served awake: the noodles go on swimming until the bowl is cold. With half a ${d.say('egg')}.`,
    build(K, d) {
      const { r } = K, H = d.hues, w = clay(d.vessel.tone, H.broth.juice.c), level = 0.046, V = K.part('vessel', { name: 'Deep bowl', step: 'plate' }, () => K.bowl({ R: 0.1, high: 0.066, inner: w.glaze, outer: d.vessel.tone === 'bone' ? w.glaze : ramp3([0.02, 0.02, 0.025], tune(w.line, -0.35, 0.7), tune(w.line, -0.12, 0.9)), line: w.line, lobes: 0 })), R = V.at(level) * 0.985
      K.part('broth', { name: 'Broth', slot: 'broth', step: 'cook' }, () => K.broth(level, R, { c: H.broth.juice.light, deep: tune(H.broth.juice.c, -0.18, 1.1), glow: H.broth.glow.c, light: 0.3, oil: blend(H.hot.juice.c, [1, 0.8, 0.3], 0.5), eyes: 34, float: 0.005 }))
      const strand = ramp3(tune(H.noodle.flesh.c, -0.08, 0.9), tune(H.noodle.flesh.light, 0.08, 0.7), tune(H.noodle.flesh.light, 0.2, 0.5))
      K.part('noodles', { name: 'Noodles', slot: 'noodle', step: 'cook' }, () => K.noodles(-0.012, 0.004, R * 0.74, level - 0.002, { ink: strand, light: 0.03, glow: H.noodle.glow.c, n: 30, r0: 0.00235, alive: 5, high: 0.014 }))
      const slab = COOK.sear(cut(d.items.slice, 'slab', { size: 0.047, long: 0.8, wide: 0.62, thick: 0.09, detail: 0.24 }), { heat: 0.5, sides: 1, seed: 3 }); K.part('slices', { name: 'Seared slices', slot: 'slice', step: 'cook' }, () => [0, 1, 2].forEach(i => K.put(slab, { x: 0.034 + 0.008 * i, z: -0.03 + 0.017 * i, yaw: 0.9 + 0.12 * i, lx: -0.34, lz: 0.18, rock: false, sink: 0.25 })))
      const half = COOK.boil(cut(d.items.egg, 'half', { size: 0.036, detail: 0.26 })); K.part('egg', { name: 'Half an egg', slot: 'egg', step: 'cut' }, () => { K.put(half, { x: -0.034, z: 0.047, yaw: 0.6, lx: 0.32, lz: 0.2, rock: false, sink: 0.4 }); K.put(half, { x: -0.063, z: 0.018, yaw: 2.4, lx: 0.12, lz: 0.42, rock: false, sink: 0.4 }) })
      const rng = cut(d.items.ringed, 'round', { size: 0.016, thick: 0.18, detail: 0.14 }); K.part('rings', { name: 'Cut rings', slot: 'ringed', step: 'cut' }, () => { for (let i = 0; i < 9; i++) { const a = 1.2 + i * 0.32, q = 0.03 + 0.016 * ((i * 0.618) % 1); K.put(rng, { x: 0.008 + cos(a) * q * 0.7, z: 0.024 + sin(a) * q * 0.8, yaw: i, sink: 0.15, scale: r.range(0.7, 1.05) }) } })
      K.part('leaf', { name: 'Weed', slot: 'leaf', step: 'garnish' }, () => { const c = dark(H.leaf.skin.c), g = of(H.leaf.flesh); for (let i = 0; i < 2; i++) K.panel([0.03 + 0.012 * i, level - 0.012, -0.066 - 0.004 * i], 0.036, 0.05, 0.5 - 0.35 + 0.28 * i, 0.16, c, { glow: H.leaf.glow.c }); for (let i = 0; i < 5; i++) K.sprig(-0.03 + 0.01 * i, -0.044 + 0.006 * (i % 2), 0.03, { ink: g, yaw: 2 + i * 0.5, open: 0.7, lit: 0.4, glow: H.leaf.glow.c, w: v => 0.2 * sin(PI * v ** 0.8) }) })
      K.part('threads', { name: 'Hot threads', slot: 'hot', step: 'garnish' }, () => { const c = of(H.hot.skin); for (let i = 0; i < 11; i++) K.thread(-0.006 + r.range(-0.012, 0.012), 0.0 + r.range(-0.012, 0.012), 0.026, i, c, H.hot.glow.c) })
      K.part('steam', { name: 'Steam', slot: 'broth', step: 'serve' }, () => { for (let i = 0; i < 4; i++) K.steam([-0.03 + 0.024 * i, level + 0.006, -0.02 + 0.017 * (i % 2)], 0.085, { tint: tune(H.broth.glow.c, 0.1, 0.4), seed: i, light: 0.1, wide: 0.11, motes: 3 }) })
    },
  },

  heart: {
    name: 'Seared heart', course: 'main', where: 'plate', slots: p => ({ heart: p.pick('heart'), mash: p.pick('root', { apart: 'heart' }), sauce: p.pick('juicy', { near: 'heart' }), small: p.pick('small', { apart: 'heart' }), stalk: p.pick('ringed'), leaf: p.pick('leaf'), roe: p.pick('roe') }),
    title: d => `Seared ${d.say('heart')}, ${d.say('sauce')} sauce`, line: d => `Crusted on hot stone and carved while it beats, on ${d.say('mash')} silk. It is glad you came.`,
    build(K, d) {
      const { r } = K, H = d.hues, w = clay(d.vessel.tone, H.sauce.juice.c), V = K.part('vessel', { name: 'Wide plate', step: 'plate' }, () => K.plate({ R: 0.146, deep: 0.011, ...w, wave: 1 }))
      const silk = of(H.mash.flesh); K.part('mash', { name: 'Silk mash', slot: 'mash', step: 'plate' }, () => K.swoosh([[-0.062, 0, 0.036], [-0.02, 0, 0.052], [0.035, 0, 0.04], [0.074, 0, 0.0], [0.074, 0, -0.045]], 0.026, { film: 0.0052, ink: silk, glow: H.mash.glow.c, light: 0.06 }))
      const L = 0.074, slab = (off, lg) => COOK.sear(cut(d.items.heart, 'slab', { size: lg, long: 0.8, wide: 0.7, thick: 0.34, off, detail: 0.3 }), { heat: 0.95, sides: 0.5, seed: 2 + off * 9 }), whole = slab(0, L)
      // The heart, crusted; the front of it carved in slices that lean on one another and show the raw middle.
      K.part('heart', { name: 'Seared heart', slot: 'heart', step: 'cook' }, () => { K.put(whole, { x: -0.03, z: -0.012, yaw: 0.35, sink: 0.12, rock: false, lz: 0.05 }); const s = cut(d.items.heart, 'slab', { size: 0.05, long: 0.72, wide: 0.56, thick: 0.13, off: 0.18, detail: 0.3 }), e = COOK.sear(s, { heat: 1.05, sides: 1, seed: 7, rim: true }); for (let i = 0; i < 4; i++) K.put(e, { x: 0.012 + 0.0125 * i, z: 0.004 + 0.007 * i, yaw: 0.35 + PI / 2 + 0.06 * i, lx: 0, lz: 1.12 - 0.12 * i, rock: false, sink: 0.12 }) })
      const jus = ramp3(tune(H.sauce.juice.c, -0.45, 1), tune(H.sauce.juice.c, -0.18, 1.2), tune(H.sauce.juice.c, 0.06, 1.2)); K.part('sauce', { name: 'Glossy sauce', slot: 'sauce', step: 'sauce' }, () => { K.pour(-0.034, -0.014, 0.026, { ink: jus, glow: H.sauce.glow.c, light: 0.22, tongues: 7, reach: 0.95, film: 0.0019 }); K.pool(0.03, 0.05, 0.02, { film: 0.0019, ink: jus, glow: H.sauce.glow.c, light: 0.22, stretch: [1.5, 0.75], yaw: 0.35, wander: 0.4 }) })
      const s1 = COOK.roast(cut(d.items.small, 'whole', { size: 0.027, detail: 0.14 }), { heat: 0.55 }), s2 = COOK.sear(cut(d.items.small, 'half', { size: 0.0265, detail: 0.22 }), { heat: 0.45, sides: 1 }); K.part('small', { name: 'Roasted whole', slot: 'small', step: 'cook' }, () => { K.put(s1, { x: -0.058, z: -0.052, yaw: 1 }); K.put(s1, { x: -0.03, z: -0.066, yaw: 2.6, scale: 0.86 }); K.put(s2, { x: 0.0, z: -0.058, yaw: 0.4, lx: 0.5, rock: false, sink: 0.15 }) })
      const st = COOK.boil(cut(d.items.stalk, 'round', { size: 0.017, thick: 0.6, detail: 0.14 })); K.part('stalks', { name: 'Glazed coins', slot: 'stalk', step: 'cook' }, () => [[0.052, -0.04], [0.064, -0.018], [0.036, -0.056]].forEach(([x, z], i) => K.put(st, { x, z, yaw: i, sink: 0.1, scale: 1 - 0.12 * i })))
      K.part('dots', { name: 'Sauce in drops', slot: 'sauce', step: 'sauce' }, () => K.dots([[0.083, 0.02], [0.086, 0.004], [0.086, -0.01], [0.083, -0.022]], 0.0036, { ink: jus, glow: H.sauce.glow.c, light: 0.3 }))
      K.part('herbs', { name: 'Herbs', slot: 'leaf', step: 'garnish' }, () => { const c = of(H.leaf.flesh); [[-0.044, -0.008, 0.3], [-0.036, -0.018, 2.2], [-0.05, -0.02, 4.1], [0.05, -0.036, 1.1], [-0.02, -0.06, 0.2]].forEach(([x, z, y], i) => K.sprig(x, z, 0.027 - 0.002 * i, { ink: c, yaw: y, open: 0.62, lit: 0.5, glow: H.leaf.glow.c, rim: 0.2, edge: c(1) })) })
      K.part('roe', { name: 'Roe', slot: 'roe', step: 'garnish' }, () => { K.roe(-0.056, 0.036, 0.008, 9, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0026 }); K.roe(0.016, 0.052, 0.004, 3, { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c, s: 0.0024 }) })
      K.part('steam', { name: 'Steam', slot: 'heart', step: 'serve' }, () => { for (let i = 0; i < 2; i++) K.steam([-0.04 + 0.03 * i, 0.03, -0.02], 0.07, { tint: tune(H.heart.glow.c, 0.1, 0.4), seed: i, light: 0.1, wide: 0.1, motes: 2 }) })
    },
  },

  cage: {
    name: 'Dessert under spun sugar', course: 'dessert', where: 'plate', slots: p => ({ dome: p.pick('sweet'), glaze: p.pick('juicy', { near: 'dome' }), core: p.pick('round', { apart: 'dome' }), berry: p.pick('small', { apart: 'dome' }), soil: p.pick('nut'), cold: p.pick('sweet', { apart: 'dome' }), sugar: p.pick('juicy') }),
    title: d => `${d.say('dome')} moon under spun ${d.say('sugar')}`, line: d => `Break the cage with the back of a spoon; it rings. The cold ${d.say('cold')} hums back.`,
    build(K, d) {
      const { r } = K, H = d.hues, w = clay(d.vessel.tone, H.glaze.juice.c), V = K.part('vessel', { name: 'Wide plate', step: 'plate' }, () => K.plate({ R: 0.142, deep: 0.01, ...w }))
      const soil = ramp3([0.03, 0.014, 0.01], blend(tune(H.soil.skin.c, -0.2, 0.8), [0.12, 0.05, 0.02], 0.5), tune(H.soil.flesh.light, 0, 0.8)), glaze = ramp3(tune(H.glaze.juice.c, -0.25, 1.1), tune(H.glaze.juice.c, 0, 1.15), tune(H.glaze.juice.c, 0.18, 1)), x0 = -0.022, z0 = -0.012
      K.part('soil', { name: 'Toasted crumb', slot: 'soil', step: 'plate' }, () => { K.crumbs(x0, z0, 0.052, 330, { ink: soil, s: 0.003, glow: H.soil.glow.c, light: 0.5 }); K.crumbs(0.05, 0.03, 0.026, 90, { ink: soil, s: 0.0024 }) })
      // A dome of set cream, ribbed as it was turned, with a slice of fruit for its floor.
      const base = cut(d.items.core, 'round', { size: 0.074, thick: 0.14, detail: 0.28 }), put = K.part('floor', { name: 'Fruit floor', slot: 'core', step: 'cut' }, () => K.put(base, { x: x0, z: z0, yaw: 0.6, rock: false, sink: 0.35 }))
      const cream = ramp3(tune(H.dome.flesh.c, -0.1, 1), tune(H.dome.flesh.light, 0.06, 0.85), tune(H.dome.flesh.light, 0.18, 0.6)); K.part('dome', { name: 'Set cream', slot: 'dome', step: 'shape' }, () => K.stamp(() => K.ribbed([x0, put.top - 0.001, z0], 0.0285, 0.034, cream, { ribs: 13, twist: 1.1, glow: H.dome.glow.c, light: 0.08 })))
      K.part('glaze', { name: 'Mirror glaze', slot: 'glaze', step: 'sauce' }, () => K.pour(x0, z0, 0.0185, { ink: glaze, glow: H.glaze.glow.c, light: 0.3, tongues: 8, reach: 0.62, film: 0.0016 }))
      const b1 = COOK.glaze(cut(d.items.berry, 'whole', { size: 0.017, detail: 0.13 }), { tint: H.berry.juice.c, k: 0.12 }), b2 = cut(d.items.berry, 'half', { size: 0.017, detail: 0.2 }); K.part('berries', { name: 'Small fruit', slot: 'berry', step: 'cut' }, () => { [[0.021, 0.022], [0.03, 0.006], [-0.052, 0.03], [0.058, 0.044]].forEach(([x, z], i) => K.put(i % 2 ? b2 : b1, { x, z, yaw: i * 2, lx: i % 2 ? 0.45 : 0, rock: !(i % 2), sink: 0.15, scale: 1 - 0.08 * i })); K.put(b1, { x: x0, z: z0, yaw: 1, scale: 0.92 }) })
      K.part('quenelle', { name: 'Ice', slot: 'cold', step: 'cook' }, () => { const c = ramp3(tune(H.cold.flesh.c, -0.05, 0.9), tune(H.cold.flesh.light, 0.1, 0.8), [0.94, 0.97, 1]); K.stamp(() => K.quenelle([0.056, K.tray.at(0.056, 0.026) - 0.001, 0.026], 0.0215, 0.9, c, { grain: 0.05, glow: H.cold.glow.c, light: 0.1 })) })
      K.part('sauce', { name: 'Drops', slot: 'glaze', step: 'sauce' }, () => K.dots(Array.from({ length: 7 }, (_, i) => { const a = 0.25 + i * 0.21; return [cos(a) * 0.081 - 0.004, sin(a) * 0.081 - 0.004] }), 0.0048, { ink: glaze, glow: H.glaze.glow.c, light: 0.35 }))
      const am = ramp3([0.3, 0.06, 0.005], blend([0.75, 0.26, 0.03], H.sugar.juice.c, 0.25), [1, 0.6, 0.2]); K.part('cage', { name: 'Spun sugar', slot: 'sugar', step: 'cook' }, () => K.spun(x0, z0, 0.0505, 0.066, { ink: am(0.6), glow: H.sugar.glow.c, n: 38, r0: 0.00056 }))
      K.part('petals', { name: 'Petals', slot: 'berry', step: 'garnish' }, () => { const c = of(H.berry.skin); [[0.046, 0.012, 2], [0.066, 0.034, 0.6], [0.012, 0.038, 1.4]].forEach(([x, z, y], i) => K.sprig(x, z, 0.017, { ink: c, yaw: y, open: 0.8, w: v => 0.42 * smooth(0, 0.6, v) * (1 - smooth(0.82, 1.02, v) ** 2) + 0.03, lit: 0.2, glow: H.berry.glow.c, rim: 0.3, curl: -0.6, veins: 3 })) })
    },
  },

  dumplings: {
    name: 'Dumplings in a breathing bowl', course: 'starter', where: 'living bowl', slots: p => ({ bowl: p.pick('living'), skin: p.pick('grain'), fill: p.pick('round'), fill2: p.pick('flesh', { apart: 'fill' }), leaf: p.pick('leaf'), dip: p.pick('hot') }),
    title: d => `${d.say('fill')} dumplings in a breathing bowl`, line: d => `The bowl is a ${d.say('bowl')}. It keeps them warm the way it keeps its own young, and lets you take seven.`,
    build(K, d) {
      const { r } = K, H = d.hues, inn = ramp3(tune(H.bowl.flesh.c, -0.28, 1.1), tune(H.bowl.flesh.c, -0.1, 1.1), H.bowl.flesh.light), V = K.part('bowl', { name: 'Breathing bowl', slot: 'bowl', step: 'serve', life: { breath: 0.55, tempo: 0.22 } }, () => K.bowl({ R: 0.112, high: 0.052, inner: inn, outer: of(H.bowl.skin), line: H.bowl.glow.c, light: H.bowl.glow.c, living: true, lobes: 7 }))
      K.part('leaves', { name: 'Leaves', slot: 'leaf', step: 'plate' }, () => K.stamp(() => { const c = of(H.leaf.flesh); for (let i = 0; i < 9; i++) K.sprig(cos(i / 9 * TAU) * 0.016, sin(i / 9 * TAU) * 0.016, 0.07, { y: 0.0125 + 0.0006 * i, yaw: i / 9 * TAU, open: 1.42, curl: -0.42, ink: c, w: v => 0.36 * sin(PI * v ** 0.8), lit: 0.2, glow: H.leaf.glow.c, sway: 0, veins: 9 }) }))
      const dough = ramp3(tune(H.skin.flesh.c, 0, 0.5), tune(H.skin.flesh.light, 0.12, 0.35), [1, 0.98, 0.93]), spots = [[0, 0], ...ring(6, 0.35).map(a => [cos(a) * 0.045, sin(a) * 0.045])]
      spots.forEach(([x, z], i) => K.part('dumpling' + i, { name: 'Dumpling', slot: i % 2 ? 'fill2' : 'fill', step: 'wrap' }, () => { const h = i % 2 ? H.fill2 : H.fill; K.stamp(() => K.dumpling([x, K.tray.top(x, z, 0.012), z], 0.0225 * (i ? r.range(0.94, 1.04) : 1.06), { skin: dough, fill: h, open: i === 2 })) }))
      const chip = cut(d.items.fill, 'round', { size: 0.022, thick: 0.3, detail: 0.22 }); K.part('peek', { name: 'What is inside', slot: 'fill', step: 'cut' }, () => { K.put(chip, { x: 0, z: 0, yaw: 0.4, sink: 0.25 }) })
      K.part('oil', { name: 'Hot oil', slot: 'dip', step: 'sauce' }, () => { const c = of(H.dip.juice); for (let i = 0; i < 24; i++) { const a = i * GOLDEN, q = 0.066 * Math.sqrt(i / 24); K.dots([[cos(a) * q, sin(a) * q]], 0.0021 * r.range(0.5, 1.4), { ink: c, glow: H.dip.glow.c, light: 0.4 }) } })
      K.part('threads', { name: 'Hot threads', slot: 'dip', step: 'garnish' }, () => { const c = of(H.dip.skin); for (let i = 0; i < 8; i++) K.thread(r.range(-0.03, 0.03), r.range(-0.03, 0.03), 0.02, i, c, H.dip.glow.c) })
      K.part('steam', { name: 'Steam', slot: 'fill', step: 'serve' }, () => { for (let i = 0; i < 5; i++) K.steam([cos(i * 2.4) * 0.036, 0.04, sin(i * 2.4) * 0.036], 0.09, { tint: tune(H.bowl.glow.c, 0.12, 0.35), seed: i, light: 0.1, wide: 0.1, motes: 3 }) })
    },
  },
}
export { add, aim, bloomRamp, flat, norm, round, UP }
