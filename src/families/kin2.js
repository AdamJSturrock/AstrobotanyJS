// Families of team kin2: thirty-one of Earth's hand-tuned trees (docs/KIN.md, list "kin2"), each grown by the kin engine and then
// given an anatomy of its own. The 'alien' gene runs each from a lit Earth tree (0) to nothing on Earth (1); morph() gives each seed a body plan.
import { blend, hex } from '../core/color.js'
import { kin2, pt } from '../parts/kin2.js'
import { flakes } from '../parts/kin2-bark.js'
import { seedball } from '../parts/kin2-fruit.js'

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
