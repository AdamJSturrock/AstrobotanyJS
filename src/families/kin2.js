// Families of team kin2: thirty-one of Earth's hand-tuned trees (docs/KIN.md, list "kin2"), each grown by the kin engine and then
// given an anatomy of its own. The 'alien' gene runs each from a lit Earth tree (0) to nothing on Earth (1); morph() gives each seed a body plan.
import { blend, hex } from '../core/color.js'
import { add, clamp, frame, mad, norm, TAU } from '../core/math.js'
import { LEAF_ALIENS } from '../parts/kin-leaves.js'
import { around, burst, kin2, leafTone, on, pt, stalk, tint } from '../parts/kin2.js'
import { barkPoint, bigLimbs, braid, burls, claws, flakes, thornPair } from '../parts/kin2-bark.js'
import { barrel, bunch, seedball } from '../parts/kin2-fruit.js'
import { cord, plume, rain, sail, sapling, spur } from '../parts/kin2-form.js'
import { cluster } from '../parts/kin2-bloom.js'

/** Every n-th shoot, at most `most` of them. */
/** The leaf dial of a plant as kinLeaf options. */
const leafDial = (ctx, A) => ({ alien: LEAF_ALIENS[clamp(Math.floor(ctx.g.leafAlien ?? 0), 0, LEAF_ALIENS.length - 1)], amount: clamp(A * (0.5 + (ctx.g.leafAmount ?? 0.5)) * 1.1) })
/** Limbs of depth lo..hi as weighted bark lists for barkPoint. */
const twigs = (T, lo = 1, hi = 2) => T.limbs.filter(l => !l.kind && l.depth >= lo && l.depth <= hi).map(l => ({ l, w: l.nodes[l.nodes.length - 1].len - l.nodes[0].len }))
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

kin2('Desert Ironwood', {
  name: 'Forgebraids', nouns: ['braid', 'forge', 'iron', 'ember', 'anvil'],
  about: 'A low, dense, crooked desert tree of very hard wood, its trunks twisted and its crown misted with small lilac pea flowers, as an ironwood grows in a dry wash. Further gone, the trunks wind into braids whose seams glow like iron in a forge and throb like a slow heart, and the flowers curl their keels into lit hooks or turn into soft polyps.',
  genes: { throb: [0.3, 0.8], tempo: [0.25, 0.6], spark: [0.2, 0.6], veins: [0.2, 0.5] },
  morph: r => ({ strands: r.int(3, 6), turns: r.range(0.8, 2.4), sp: { clump: r.chance(0.5) ? 'mountain' : undefined, lean: r.range(0, 0.1) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H, look } = k; k.earth()
    for (const l of T.leaders) braid(ctx, m, l, A, sp, { n: look.strands, turns: look.turns * (l === T.trunk ? 1 : 0.6), t1: l === T.trunk ? 0.9 : 0.7 })
    const r = rng.fork('peas'), ink = tint(ctx, sp, A, 1, ctx.pal.disc)
    for (const s of some(T.sprays, ctx.count(30 + 40 * A))) cluster(ctx, m, s.at, norm(add(norm(s.step), [0, 0.6, 0])), H * r.range(0.01, 0.014), A, { n: r.int(3, 6), ink, phase: r.next(), rng: r })
  },
})

kin2('Doum Palm', {
  name: 'Forkfans', nouns: ['fork', 'fan', 'sail', 'doum', 'bough'],
  about: 'A palm that forks, and forks again, each arm ending in a crown of stiff pleated fans over hanging clusters of glossy fruit, as the doum palm grows along the Nile. Turned alien, every fan becomes a sail of clear membrane on lit ribs that run past its edge as fingers tipped with light, and the sails rise and fall as a ring of light goes round each crown.',
  genes: { wave: [0.3, 0.8], ring: [0.2, 0.7], breath: [0.1, 0.4], tempo: [0.15, 0.4] },
  morph: r => ({ sp: { skirt: r.chance(0.6) ? r.range(0.1, 0.35) : 0, lean: r.range(0, 0.1) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k, tone = leafTone(ctx, sp, A); k.wood()
    k.leaves({ blade: (b, i) => { if (b.kind !== 'fan') return false; sail(ctx, m, frame(b.at.p, b.dir, b.side), b.size, { a: A, tone: (v, x) => tone(clamp(0.15 + v * 0.55 + Math.abs(x) * 0.2)), dry: b.dry, phase: b.at.phase + i * 0.37, pivot: b.at.p }); return true } })
    const r = rng.fork('fruit'), fruit = tint(ctx, sp, A, 2, ctx.pal.tip)
    for (const l of T.leaders) bunch(ctx, m, pt(l, 0.9), A, { n: r.int(5, 9), R: H * r.range(0.014, 0.02), drop: H * 0.02, ink: fruit, phase: r.next(), stretch: 1.15 })
  },
})

kin2('Eastern Redbud', {
  name: 'Heartbuds', nouns: ['heart', 'bud', 'pulse', 'blush', 'beat'],
  about: 'A small, spreading tree whose bare zigzag twigs and even its trunk burst into clusters of magenta pea flowers before the heart-shaped leaves come, as a redbud does in spring. Further gone, the clusters on the bark become soft polyps with lit arms, and the whole tree beats like a heart, two knocks and a rest.',
  genes: { throb: [0.4, 0.9], tempo: [0.6, 1], spark: [0, 0.4], breath: [0, 0.3] },
  morph: r => ({ g: r.chance(0.25) ? { droop: r.range(0.55, 0.85) } : undefined, sp: { clump: r.chance(0.3) ? 'mountain' : undefined } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k; k.earth()
    // The engine hangs its limb blossoms half a shoot off the limb with nothing to hold them: give each a stalk.
    for (const s of T.sprays) if (s.blossom) on(m, s.at, norm(s.step), () => stalk(ctx, m, s.at.p, mad(s.at.p, norm(s.step), s.len * 0.5), H * 0.0015))
    const r = rng.fork('buds'), list = bigLimbs(T, H, 0.004, 2), ink = tint(ctx, sp, A, 1, ctx.pal.disc)
    for (let i = 0, n = ctx.count(36 + 44 * A); i < n; i++) { const { q } = barkPoint(r, list, 0.08, 0.95); cluster(ctx, m, q, around(q, r.range(0, TAU)), H * r.range(0.018, 0.026), A, { n: r.int(3, 6), ink, phase: r.next(), rng: r }) }
  },
})

kin2('Fever Tree', {
  name: 'Whistlethorns', nouns: ['thorn', 'whistle', 'gall', 'flute', 'fever'],
  about: 'A tall, open, flat-topped tree with powdery yellow-green bark, paired white thorns and little golden puffball flowers, as the fever tree stands in a wet savanna. Turned alien, the thorns lengthen into glassy spikes and between each pair a hollow gall swells, lit through its holes, and the galls wink like flutes in the wind.',
  genes: { spark: [0.3, 0.8], ring: [0.2, 0.6], breath: [0, 0.3], veins: [0.3, 0.6] },
  morph: r => ({ sp: { umbrella: r.chance(0.4) || undefined, clump: r.chance(0.3) ? 'twin' : undefined, lean: r.range(0, 0.06) } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H } = k; k.earth()
    const r = rng.fork('thorns'), list = twigs(T, 1, 2)
    for (let i = 0, n = ctx.count(60 + 110 * A); i < n; i++) { const { q } = barkPoint(r, list, 0.1, 0.95); thornPair(ctx, m, q, around(q, r.range(0, TAU)), Math.min(q.r * 22, H * r.range(0.015, 0.025) * (1 + 1.2 * A)), A, { gall: r.next() < 0.45 ? 1 : 0, phase: r.next() }) }
    const gold = tint(ctx, { colours: ['', '#f2d33c'] }, A, 1, ctx.pal.tip)
    // Each puffball on a stalk of its own, since the engine may have grown something else in place of that shoot's twig.
    for (const s of some(T.sprays, ctx.count(20 + 25 * A))) { const e = mad(s.at.p, s.step, 0.6), R = H * r.range(0.006, 0.009) * (1 + 0.6 * A); on(m, s.at, norm(s.step), () => { stalk(ctx, m, s.at.p, e, H * 0.0012, R * 0.3); burst(ctx, m, e, R, { n: ctx.count(16 + Math.round(16 * A)), w: R * 0.06, ink: t => gold.map(x => x * (0.7 + 0.3 * t)), tipInk: gold, glow: 0.2 + 0.6 * A, sway: 0.4, phase: r.next() }) }) }
  },
})

kin2('Ginkgo', {
  name: 'Fanspurs', nouns: ['fan', 'spur', 'gill', 'fossil', 'elder'],
  about: 'An upright, sparse tree whose fan-shaped leaves grow in tufts on short knobbed spurs along the limbs, and whose females hang pairs of orange seeds, as the ginkgo has done since before the flowers. Further gone, the fans clear and light along their veins and open and close on their spurs like gills, and the seeds glow from inside.',
  genes: { beat: [0.2, 0.6], tempo: [0.15, 0.4], breath: [0.1, 0.4], coverDensity: [0.5, 0.9] },
  morph: r => ({ female: r.chance(0.5), sp: { clump: r.chance(0.2) ? 'twin' : undefined } }),
  build(ctx, m, k) {
    const { T, A, sp, rng, H, look } = k; k.earth()
    const r = rng.fork('spurs'), list = twigs(T, 1, 2), leaf = leafTone(ctx, sp, A), dial = leafDial(ctx, A)
    for (let i = 0, n = ctx.count(50 + 60 * A); i < n; i++) { const { q } = barkPoint(r, list, 0.15, 0.95); spur(ctx, m, q, around(q, r.range(0, TAU)), H * r.range(0.018, 0.026) * (1 + 0.4 * A), { leaf, ...dial, seeds: look.female && r.next() < 0.35, a: A, phase: r.next(), fans: r.int(3, 5) }) }
  },
})
