// Families of team rot: the Underglow, the dark floor of the forest. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { clamp, frame, mix, smooth, steer, TAU } from '../core/math.js'
import { tube } from '../core/shapes.js'
import { ORGANS } from '../parts/organs.js'
import { annulus, capOptions, cords, fungusColours, limbAt, share, UP, volva } from '../parts/rot.js'
import { cageColours, egg } from '../parts/rot-veil.js'
import { moss } from '../parts/rot-bracket.js'
import { FORMS } from '../core/skeleton.js'

/** Every head on its tip; caps turn back towards the sky unless they hang. */
function heads(ctx, m, sk, size) {
  sk.tips.forEach((t, i) => {
    const R = (t.cap ?? ctx.height * 0.15) * size, y = t.hang ? UP : t.mid ? t.dir : steer(t.dir, UP, 0.6)
    m.bind(t.flex, t.phase).flex(0).glow()
    ORGANS[ctx.genome.tip](ctx.fork('head' + i), m, frame(t.p, y), R, t)
  })
}

defineFamily({
  id: 'gillcap', name: 'Gillcaps', habitat: 'rot', echo: 'mushrooms',
  about: 'Troops of caps of every age and profile, true gills, pores or teeth beneath, rings and torn eggs at the foot, pale cords lit under the leaf litter.',
  height: [0.5, 2], form: { gilltroop: 4, gillcluster: 2, pagoda: 1.2, crook: 1.6 }, stem: { stipe: 1 }, tip: { gillcap: 1 }, cover: { bare: 1 }, growth: { none: 1 },
  genes: { girth: [0.03, 0.06], arms: [2, 7], tiers: [1, 3], spread: [0.2, 0.9], wander: [0.1, 0.6], flare: [0.2, 1], lean: [0, 0.5], tipSize: [0.85, 1.2], tendrilLength: [0.6, 1.5], coverDensity: [0.3, 1.5] },
  palettes: ['Pearl moth', 'Royal rot', 'Bruised plum', 'Dust lily', 'Ink and milk', 'Jade smoke', 'Night orchid', 'Copper dusk', 'Blood moon', 'Void bloom', 'Salt rose', 'Sulphur vent', 'Glacier vein', 'Verdigris'],
  nouns: ['cap', 'hood', 'lamp', 'veil', 'parasol', 'bell'],
  build(ctx, m) {
    const sk = stock.skeleton(ctx), o = ctx.once('gillcap', rng => capOptions(rng, ctx.g, ctx.genome.form)), rng = ctx.fork('dress').rng, size = ctx.g.tipSize ?? 1
    const dress = { ring: rng.chance(0.55), volva: rng.chance(0.4), drop: rng.range(1.4, 3), flare: rng.range(0.9, 2) }
    stock.stem(ctx, m, sk)
    ctx.load = share(ctx, sk.tips.map(t => (t.cap ?? ctx.height * 0.15) * size))
    const feet = []
    for (const t of sk.tips) {
      const l = t.limb, base = l.nodes[0]; if (!t.mid) feet.push({ p: base.p, r: base.r })
      const R = (t.cap ?? ctx.height * 0.15) * size, L = limbAt(l, 0).length
      if (dress.ring && !t.hang && !t.mid && t.age > 0.45 && L > R * 0.9) { const q = limbAt(l, -R * mix(0.25, 0.4, rng.next())); m.bind(q.flex, q.phase); annulus(ctx.fork('ring' + feet.length), m, frame(q.p, q.dir), q.r * 1.05, { drop: dress.drop, flare: dress.flare }) }
      if (dress.volva && !t.mid && ctx.genome.form !== 'gillcluster') { m.bind(0, 0); volva(ctx.fork('volva' + feet.length), m, base.p, UP, base.r * 1.05, { h: clamp(R / base.r * 0.35, 1.2, 3) }) }
    }
    const spots = cords(ctx.fork('cords'), m, feet, { reach: 0.32, glow: 0.35 })
    // Pins and buttons along the cords: the next troop on its way.
    const pr = ctx.fork('pins').rng, n = Math.round(pr.range(2, 7) * (ctx.g.coverDensity ?? 1))
    for (let i = 0; i < n && spots.length; i++) {
      const s = spots[pr.int(0, spots.length - 1)], h = ctx.height * pr.range(0.015, 0.05), r = h * 0.2, age = pr.range(0.02, 0.2), R = h * 0.8 * size
      m.bind(0, 0).flex(0); stipeStub(ctx, m, s.p, h, r)
      ORGANS[ctx.genome.tip](ctx.fork('pin' + i), m, frame([s.p[0], h, s.p[2]], UP), R, { age, r, p: s.p })
    }
    heads(ctx, m, sk, size)
  },
})

function stipeStub(ctx, m, p, h, r) {
  const C = fungusColours(ctx)
  tube(m, [[p[0], 0, p[2]], [p[0], h * 0.5, p[2]], [p[0], h, p[2]]], { sides: 7, radius: t => r * (1.3 - 0.4 * t), cap: 'none', paint: t => m.skin(0.45, 0.3).ink(C.stipe(0.2 + t * 0.7), 0.6 + 0.4 * t).glow() })
}

defineFamily({
  id: 'veilcage', name: 'Veilcages', habitat: 'rot', echo: 'stinkhorns and cage fungi',
  about: 'Netted balls, spongy arms that meet overhead and heads that drop lace skirts to the ground, each bursting from a torn egg. Slime gathers inside the nets and is lit where it drips.',
  height: [0.45, 1.6], form: { hatch: 3, stinkhorn: 3 }, stem: { spongy: 1 }, tip: { latticeball: 3, veilhead: 2.2, cagearms: 2.6 }, cover: { bare: 1 }, growth: { none: 1 },
  genes: { girth: [0.035, 0.06], arms: [1, 6], spread: [0.2, 0.9], wander: [0.1, 0.5], flare: [0.2, 0.8], lean: [0, 0.4], tipSize: [0.85, 1.15], coverDensity: [0.4, 1.4] },
  palettes: ['Blood moon', 'Ember reef', 'Mango shade', 'Sulphur vent', 'Royal rot', 'Toxic lime', 'Bruised plum', 'Kelp forge', 'Hot spring', 'Copper dusk', 'Ultraviolet', 'Night orchid', 'Cobalt fire'],
  nouns: ['cage', 'veil', 'lantern', 'horn', 'lace', 'net'],
  build(ctx, m) {
    const tip = ctx.genome.tip, form = tip === 'veilhead' && ctx.genome.form === 'hatch' ? 'stinkhorn' : ctx.genome.form, size = ctx.g.tipSize ?? 1, rng = ctx.fork('dress').rng, C = cageColours(ctx)
    const sk = (FORMS[form] ?? FORMS[ctx.genome.form])(ctx.fork('form').rng, { ...ctx.g, height: ctx.height, girth: ctx.g.girth * (tip === 'latticeball' ? 1 : 0.62) })
    const live = sk.tips.filter(t => (t.age ?? 1) >= 0.22), eggs = sk.tips.filter(t => (t.age ?? 1) < 0.22)
    ctx.load = share(ctx, live.map(t => (t.cap ?? ctx.height * 0.15) * size), 2.4)
    stock.stem(ctx, m, { ...sk, limbs: sk.limbs.filter(l => live.some(t => t.limb === l)) })
    const feet = []
    for (const t of sk.tips) {
      const base = t.limb.nodes[0], R = (t.cap ?? ctx.height * 0.15) * size, young = smooth(0.22, 0.6, t.age ?? 1)
      feet.push({ p: base.p })
      if ((t.age ?? 1) < 0.22) { egg(ctx.fork('egg' + feet.length), m, base.p, R * 0.42, { crack: (t.age ?? 0) / 0.22 }); continue }
      m.bind(0, 0); const cup = form !== 'hatch' ? [base.r * 1.15, 1.8] : tip === 'latticeball' ? [R * mix(0.45, 0.72, young), mix(1.6, 0.8, young)] : [R * 0.33, 1.15]
      volva(ctx.fork('volva' + feet.length), m, base.p, UP, cup[0], { h: cup[1], lobes: rng.int(3, 6), color: C.egg })
    }
    // Eggs still waiting round the foot of tall ones.
    if (form === 'stinkhorn') for (let i = 0, n = rng.int(1, 3); i < n; i++) { const a = rng.range(0, TAU), d = ctx.height * rng.range(0.12, 0.3), p = [Math.cos(a) * d, 0, Math.sin(a) * d]; feet.push({ p }); egg(ctx.fork('wait' + i), m, p, ctx.height * rng.range(0.03, 0.06), { crack: rng.next() }) }
    cords(ctx.fork('cords'), m, feet, { reach: 0.25, glow: 0.2, color: C.egg })
    sk.tips.forEach((t, i) => {
      if ((t.age ?? 1) < 0.22) return
      const R = (t.cap ?? ctx.height * 0.15) * size * mix(0.45, 1, smooth(0.22, 0.6, t.age ?? 1)), y = form === 'hatch' ? UP : steer(t.dir, UP, 0.4)
      m.bind(t.flex, t.phase).flex(0).glow()
      ORGANS[tip](ctx.fork('head' + i), m, frame(t.p, y), R, t)
    })
  },
})

defineFamily({
  id: 'brackets', name: 'Brackets', habitat: 'rot', echo: 'shelf fungi',
  about: 'Shelves stacked on dead wood: a hollow log, a broken stump or a standing snag, eaten from inside. Their growth rings and growing edges are lit at night.',
  height: [0.7, 3.2], form: { log: 3, stump: 3, snag: 2 }, stem: { deadwood: 1 }, tip: { bracket: 1 }, cover: { bare: 1 }, growth: { none: 1 },
  genes: { arms: [3, 7], spread: [0.2, 0.9], wander: [0.1, 0.6], lean: [0, 0.6], tipSize: [0.85, 1.2] },
  palettes: ['Copper dusk', 'Sulphur vent', 'Mango shade', 'Ember reef', 'Kelp forge', 'Blood moon', 'Royal rot', 'Jade smoke', 'Dust lily', 'Verdigris', 'Bruised plum', 'Hot spring', 'Toxic lime', 'Cobalt fire'],
  nouns: ['shelf', 'hoof', 'tier', 'stair', 'fan', 'ledge'],
  build(ctx, m) {
    const sk = stock.skeleton(ctx), size = ctx.g.tipSize ?? 1
    stock.stem(ctx, m, sk)
    const trunk = sk.limbs[0], rs = trunk.nodes.map(n => n.r)
    moss(ctx.fork('moss'), m, trunk.nodes.map(n => n.p), t => rs[Math.round(t * (rs.length - 1))], { amount: ctx.genome.form === 'log' ? 1.4 : 0.6 })
    ctx.load = share(ctx, sk.tips.map(t => t.cap * size), 5)
    sk.tips.forEach((t, i) => { m.bind(0, 0).flex(0).glow(); ORGANS[ctx.genome.tip](ctx.fork('shelf' + i), m, frame(t.p, UP, t.dir), t.cap * size, t) })
  },
})
