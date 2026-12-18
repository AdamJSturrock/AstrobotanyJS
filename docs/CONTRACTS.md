# How AstrobotanyJS is put together

Metres, seconds, radians, +Y up, the plant's foot at the origin. Colours are linear RGB inside the library, hex in palettes. Nothing under `src/` except `src/three/` imports three.js, so plants grow in node, in workers and in the browser.

```
resolve({ seed })      -> genome      src/genome.js      small JSON. Anything missing is drawn from the seed
grow(genome, {detail}) -> mesh data   src/grow.js        skeleton, stem, cover, second growth, heads
sway(...)              -> offset      src/motion.js      one motion law, repeated in TSL by src/three/material.js
```

A plant is **form** (where stems go) x **stem** (how they are built) x **cover** (what grows along them) x **tip** (what sits at their ends) x **growth** (long arcs thrown from the top) x **palette** x **skin**. Any value works with any other. A **family** is a way of life: weights over those choices, ranges for the genes, and sometimes its own `build`.

## Registries

| Object | File | Signature |
| --- | --- | --- |
| `FORMS` | `src/core/skeleton.js` | `(rng, genes) -> skeleton` |
| `STEMS` | `src/parts/stems.js` | `(ctx, mesh, skeleton)` |
| `COVERS` | `src/parts/covers.js` | `(ctx, mesh, skeleton)` |
| `GROWTHS` | `src/parts/growths.js` | `(ctx, mesh, skeleton)` |
| `ORGANS` | `src/parts/organs.js` | `(ctx, mesh, frame, size, tip)`, grows along +y of the frame, `size` is its radius in metres |

Add to a registry from your own parts file: `import { ORGANS } from '../parts/organs.js'; ORGANS.lantern = (ctx, m, f, R) => { ... }`. Names are global, so pick a clear one. A part must look right on any family, because crossing two species mixes them.

## Writing geometry

Use `surface`, `tube`, `turned` (`src/core/shapes.js`) and `implicit` with `limbField` (`src/core/implicit.js`) for melted, porous or netted flesh. `crown()` (`src/parts/crown.js`) is a whole toolkit of cups and discs: pin its options before writing another cup. `limbTube` and `onStems` follow skeletons and carry the sway for you.

The mesh has a sticky brush: `at(frame, scale)`, `ink(rgb, ao)`, `glow(rgb, amount)`, `skin(soft, gloss, pearl)`, `bind(flex, phase)`, `flex(amount, along, phase)`. Set it inside `paint` callbacks. **Every soft part must call `flex`** with `along` running 0 at its root to 1 at its end, or it will stand dead while the rest streams. A part that sits on another must share its `bind` and start at `along` 0, or a gap opens when it moves.

- Randomness only from `ctx.rng`. Never `Math.random` or the clock. `ctx.once(key, make)` draws something once per plant, so all heads on one tree match.
- Scale work by detail: `ctx.k(n)` for segments, `ctx.sides(n)` round a tube, `ctx.count(n)` for small parts.
- Budget at detail 1: under 320,000 triangles, 600 ms at worst. At 0.2 under 45,000.
- Petals and membranes: `thin: true` (drawn from both sides). Jelly, bladders and clear caps with something inside: `glass: true` (see-through, clearer as `soft` rises). Everything else closed and facing outwards.
- Colours from `ctx.pal` ramps (`stemAt`, `discAt`, `backAt`, `nubAt`, `threadAt`, `leafAt`) so any palette works.

## Touch

Touch is genes of the group `touch` (see `src/motion.js`): `shy` how strongly, `whole` who flinches (tips only .. the whole body), the ways it flinches, each 0..1 so they blend (`shrink`, `coil`, `shut`, `duck`, `sink`, `bristle`, and `flash` -1 dark .. 1 bright), `snap` and `recover` for timing, `ripple` for a wave through the plant, `sense` for how far it feels (above 0.5 footsteps too) and `memory` for getting used to you. Pin them like any gene: armour that bristles pins `bristle`, a trap pins `shut` and a high `snap`.

- In a game, call `touch(x, y, z, strength, mesh)` from `three/material.js` as a hand or player moves near, and `release()` when it has gone; `step(x, z)` for footsteps. Or set `world.touch` and `world.feel` yourself: without times plants follow it as before.
- Offline, `pose(m, { time, touch: { at, began, ended, feel, steps, touches } })` plays the same flinch (`tools/sheet.mjs --touch`).
- A part draws in, closes and stretches about its pivot, as it feels the touch there. Tips lean, curl and stand out in their own swing, as they feel it where they rest. **A head on a soft stalk takes the stalk tip's `flex()`** (same amount and phase, `along` 1), so wind and touch carry them together.
- Spines bristle by turning out from the stem: make them stiff (`flex(0)`) and set them straight on a stem, pointing out of it.

## Art rules

1. **Judge fresh seeds.** Draw eight seeds you have never looked at. A family is good when all eight are, not when one is.
2. **Silhouette first.** Each family is recognisable as a black shape, and no two seeds of it share a silhouette.
3. **Big, medium, small.** One large read, one medium rhythm, then fine detail, with quiet areas between. Never an even carpet of detail.
4. **It grew.** Parts taper, swell, flare where they join and crowd where they are young. Attachments are dressed: no tube pushed into a ball.
5. **Alien, not a joke.** Every family answers to something on Earth, then does one thing nothing on Earth does. No faces, no cartoon mushrooms.
6. **Colour travels.** Dark foot, saturated middle, pale lit edges. Two hue families and one accent.
7. **Light comes out of it.** Glow belongs to an organ or a vein, under a fifth of the plant. At night the plant must still read as its own shape.
8. **Soft things pass light**, wet things shine, dry things do neither.
9. **It moves like it lives there.** Water: slow surge, arms trail, tips last. Air: smaller, quicker, one-sided.

## Look at your work

```sh
node tools/sheet.mjs --family netwood --seeds 101-108 --out out/a.png              # fresh seeds
node tools/sheet.mjs --family netwood --seed 103 --look night --times 0,1,2,3 --out out/b.png   # moving, at night
node tools/sheet.mjs --family netwood --seed 103 --zoom 3 --target 0.5,0.85,0.5 --out out/c.png  # close up
node tools/check.mjs --family netwood                                               # geometry, weight, speed
```

Then open the picture and look at it.
