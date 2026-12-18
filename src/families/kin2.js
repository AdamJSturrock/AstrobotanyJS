// Families of team kin2: thirty-one of Earth's hand-tuned trees (docs/KIN.md, list "kin2"), each grown by the kin engine and then
// given an anatomy of its own. The 'alien' gene runs each from a lit Earth tree (0) to nothing on Earth (1); morph() gives each seed a body plan.
import { blend, hex } from '../core/color.js'
import { TAU } from '../core/math.js'
import { kin2, leafTone, pt, tint } from '../parts/kin2.js'
import { burls, claws, flakes } from '../parts/kin2-bark.js'
import { barrel, bunch, seedball } from '../parts/kin2-fruit.js'
import { cord, plume, rain, sapling } from '../parts/kin2-form.js'

/** Every n-th shoot, at most `most` of them. */
const some = (list, most) => { const n = Math.max(1, Math.round(most)), out = []; if (!list.length) return out; for (let i = 0; i < Math.min(n, list.length); i++) out.push(list[Math.floor(i * list.length / Math.min(n, list.length))]); return out }

kin2('American Sycamore', {
  name: 'Ghostplanes', nouns: ['plane', 'ghost', 'moth', 'pale', 'giant'],
  about: 'A vast pale trunk whose bark falls away in plates, and seed balls on long stalks, as a sycamore stands by a river. Turned alien, the plates lift off the wood like moth wings, clear and veined with light, and flutter by themselves; the seed balls become clear globes with something curled inside, ringed with lit spines.',
  genes: { breath: [0.1, 0.4], restless: [0.3, 1], run: [0.3, 0.8], signal: [0.15, 0.5], veins: [0.1, 0.4] },
  morph: r => ({ sp: { clump: r.chance(0.35) ? 'twin' : undefined, buttress: r.chance(0.5) ? r.range(0.3, 0.8) : 0, lean: r.range(0, 0.06) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k; k.earth()
    flakes(ctx, m, T, A, sp, { count: 150 + 150 * A, rng: rng.fork('flakes') })
    const r = rng.fork('balls'), list = [...T.hangs.filter(h => !h.aerial), ...T.sprays.filter((s, i) => i % 9 === 0)], n = Math.min(list.length, Math.round(ctx.count(18 + 24 * A)))
    for (let i = 0; i < n; i++) { const s = list[Math.floor(i * list.length / n)], q = s.at; if (q.p[1] < H * 0.25) continue; seedball(ctx, m, q, H * r.range(0.022, 0.045) * (1 + 0.7 * A), H * r.range(0.012, 0.017) * (1 + 0.5 * A), A, { phase: r.next(), earth: blend(hex('#6b5232'), hex(sp.colours[2]), 0.2) }) }
  },
})

kin2('Argan Tree', {
  name: 'Clawgnarls', nouns: ['claw', 'gnarl', 'thorn', 'knot', 'grip'],
  about: 'A low, wide dome of crooked, thorny wood on a gnarled trunk, hung with small olive-like fruit, as an argan holds on in dry hills. Further gone, every thorn grows into a banded, hooked claw lit at the point, the claws flinch when touched, and the fruit turn clear, each with a lit coil inside.',
  genes: { shy: [0.6, 1.5], restless: [0, 0.3], spark: [0.2, 0.7], breath: [0, 0.3], veins: [0, 0.3] },
  morph: r => ({ sp: { clump: r.chance(0.45) ? 'mountain' : undefined, lean: r.range(0, 0.08), stem: r.range(0.42, 0.68) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k; k.earth()
    claws(ctx, m, T, A, sp, { count: 80 + 170 * A, length: 0.03, rng: rng.fork('claws') })
    const r = rng.fork('fruit'), fruit = blend(hex('#c4b24c'), ctx.pal.tip, 0.2 + 0.6 * A)
    for (const s of some(T.hangs.filter(s => !s.aerial && s.at.p[1] > H * 0.2), ctx.count(8 + 16 * A))) bunch(ctx, m, s.at, A, { n: r.int(2, 5), R: H * r.range(0.008, 0.012) * (1 + 0.5 * A), drop: H * 0.014, ink: fruit, phase: r.next() })
  },
})

kin2('Cabbage Tree', {
  name: 'Plumewands', nouns: ['plume', 'wand', 'tuft', 'feather', 'sword'],
  about: 'A forked trunk with a tuft of long swords at the end of every branch and great branched sprays of cream flowers rising from the tufts, as a cabbage tree stands in a swamp. Turned alien, the sprays arch over like sea pens, strung with lit beads, and wave together as a ring of light goes round each tuft.',
  genes: { wave: [0.4, 1], ring: [0.3, 0.9], tempo: [0.15, 0.35], arms: [2, 12], breath: [0, 0.4] },
  morph: r => ({ sp: { stem: r.range(0.45, 0.85) } }),
  build(ctx, m, k) {
    const { T, A, rng, H } = k; k.earth()
    // Each plume leaves its branch just under the tuft and climbs out past the swords, as the flower sprays do.
    const r = rng.fork('plumes'), hearts = [...new Set(T.blades.filter(b => b.rosette).map(b => b.at))]
    hearts.forEach((h, i) => { if (r.next() > 0.55 + 0.35 * A || !h.limb) return; const q = pt(h.limb, 0.9), side = [q.dir[0] + r.range(-0.6, 0.6), 0, q.dir[2] + r.range(-0.6, 0.6)]; plume({ ...ctx, rng: r.fork('p' + i) }, m, q, { L: H * r.range(0.15, 0.21) * (1 + 0.3 * A), up: [side[0] * 1.1, 1, side[2] * 1.1], a: A, phase: r.next() }) })
  },
})

kin2('Coast Redwood', {
  name: 'Circlewardens', nouns: ['ring', 'warden', 'column', 'spire', 'elder'],
  about: 'A vast fibrous column with short drooping limbs, and round its foot a ring of young trees sprung from its burls, as redwoods stand in fog. Further gone, the burls glow at their pores, the young are joined to the old one by cords lit with pulses that run out from it, and each young tree carries a lit head.',
  genes: { breath: [0.2, 0.6], run: [0.5, 1], signal: [0.15, 0.45], train: [1, 3] },
  morph: r => ({ ring: r.chance(0.85) ? r.int(5, 11) : 0, gap: r.range(3, 6), part: r.chance(0.3) ? r.range(0.45, 0.75) : 1, lean: r.range(-0.6, 0.3), sp: { clump: r.chance(0.25) ? 'twin' : undefined } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H, look } = k; k.earth()
    burls(ctx, m, T, A, sp, { count: 4 + 8 * A, rng: rng.fork('burls') })
    const r = rng.fork('ring'), R0 = T.trunk.nodes[0].r, D = R0 * look.gap + H * 0.03, yaw = r.range(0, TAU), bark = blend(hex(sp.colours[2]), ctx.pal.stemAt(0.3), 0.2 + 0.6 * A), leaf = leafTone(ctx, sp, A)
    for (let i = 0; i < look.ring; i++) {
      const a = yaw + (i + r.range(-0.3, 0.3)) / look.ring * TAU * look.part, d = D * r.range(0.85, 1.25), base = [Math.cos(a) * d, 0, Math.sin(a) * d], h = H * r.range(0.07, 0.2) * (1 + 0.3 * A), ph = r.next()
      sapling({ ...ctx, rng: r.fork('s' + i) }, m, base, h, { a: A, ph, lean: [-Math.cos(a) * look.lean * 0.3, 0, -Math.sin(a) * look.lean * 0.3], bark, leaf, r: Math.max(R0 * 0.12, h * 0.035) })
      cord(ctx, m, [Math.cos(a) * R0 * 0.7, 0, Math.sin(a) * R0 * 0.7], base, Math.max(R0 * 0.08, H * 0.002), { ph, glow: 0.15 + 0.6 * A, hump: 0.3 })
    }
  },
})

kin2('Deodar Cedar', {
  name: 'Rainveils', nouns: ['veil', 'rain', 'tier', 'cedar', 'curtain'],
  about: 'A broad cone of layered, drooping tiers with a nodding tip and barrel cones standing on the boughs, as a deodar grows on Himalayan slopes. Turned alien, every tier lets down a curtain of fine threads, each with a lit drop at its end, and light drips down them in beads; the cones glow between their scales.',
  genes: { dots: [0.4, 1], signal: [-0.6, -0.2], restless: [0.1, 0.5], breath: [0, 0.3] },
  morph: r => ({ sp: { tiers: r.int(3, 8) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k; k.earth()
    const mains = T.limbs.filter(l => l.depth === 1 && !l.kind), r = rng.fork('veil'), cone = blend(hex('#7d8f86'), ctx.pal.stemAt(0.7), 0.3 + 0.5 * A)
    for (const l of some(mains, ctx.count(5 + 7 * (1 - A)))) barrel(ctx, m, pt(l, r.range(0.4, 0.8)), H * r.range(0.012, 0.018), A, { ink: cone, phase: r.next() })
    for (const l of mains) { const n = Math.round(ctx.count(2 + 12 * A)); for (let j = 0; j < n; j++) { const t = 0.35 + 0.65 * (j + r.next()) / n, q = pt(l, t); if (q.p[1] < H * 0.12) continue; rain(ctx, m, q, Math.min(q.p[1] * 0.7, H * (0.025 + 0.1 * A) * r.range(0.5, 1.2) * (0.6 + 0.4 * t)), A, { phase: r.next(), w: H * (0.0016 + 0.001 * A) }) } }
  },
})
