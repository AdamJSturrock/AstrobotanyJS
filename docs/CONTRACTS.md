# How AstrobotanyJS is put together

[← README](../README.md) · [All docs](README.md)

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

The mesh has a sticky brush: `at(frame, scale)`, `ink(rgb, ao)`, `glow(rgb, amount)`, `skin(soft, gloss, pearl)`, `bind(flex, phase)`, `flex(amount, along, phase)`, and `head(on)` and `hyper(w, ...)` (see below). Set it inside `paint` callbacks. **Every soft part must call `flex`** with `along` running 0 at its root to 1 at its end, or it will stand dead while the rest streams. A part that sits on another must share its `bind` and start at `along` 0, or a gap opens when it moves.

- Randomness only from `ctx.rng`. Never `Math.random` or the clock. `ctx.once(key, make)` draws something once per plant, so all heads on one tree match.
- Scale work by detail: `ctx.k(n)` for segments, `ctx.sides(n)` round a tube, `ctx.count(n)` for small parts.
- Budget at detail 1: under 320,000 triangles, 600 ms at worst. At 0.2 under 45,000.
- Petals and membranes: `thin: true` (drawn from both sides). Jelly, bladders and clear caps with something inside: `glass: true` (see-through, clearer as `soft` rises). Everything else closed and facing outwards.
- Colours from `ctx.pal` ramps (`stemAt`, `discAt`, `backAt`, `nubAt`, `threadAt`, `leafAt`) so any palette works.

## Riding

Every vertex knows its pivot: where it grows from, swells about and closes towards. `PlantMesh.finish()` then works out what each piece sits on, so the piece follows that body as it breathes, beats, throbs, grows and closes for the season.

- A **part** (one pivot for all its vertices) rides the nearest stem within reach of its pivot, else the nearest part built before it. It takes that spot's stem flex and rhythm, so wind moves the two together, and a stiff part on something that swings (a head on a soft stalk) swings with it.
- A **stem piece** (one surface of stem vertices) rides the stem its base touches: a branch its trunk, a twig the bottle it grows from, a blade its mast. A limb written in several pieces rides the piece before it (the one ending on the same centre), even where another limb crosses closer. Where they join, a small disagreement in flex or rhythm is settled to the body's. A piece whose base is on the ground rides nothing.
- A stem piece drawn with one pivot far away (after a bare `at()`, the plant's foot) would swell about that point. If it touches its body, it takes the body's centre where they join (a part's axis, if it sits on a part), and no longer breathes or throbs by itself, which would only stretch it. A stem rides a part only if the part does not beat (a mast built as one part), and then follows its growth, throb and touch but not its closing for the season. Better still, give stems their own centre line with `root(point, axis, false)` per ring, as `limbTube` does. A small piece that copies the pivot of the spot it grows from (a crystal or a drop on a thick trunk, as the matter pass writes them) keeps it and breathes with that body instead, as long as the body is not held still.
- A long, thin part (a stalk rooted in the ground, a mast, a rib or a root built as one part) **does not beat**: a beat contracts a head like a jellyfish, but would only stretch a limb and carry whatever sits on it up and down. It still grows, throbs, closes for the season and flinches. `head(true)` on the brush makes the parts that follow beat wherever they are, `head(false)` stops them, `head(null)` leaves it to `finish()` again.
- Check it with `node tools/tears.mjs`: it forces every motion on at full strength and reports how far touching pieces drift, for parts and for stem junctions, in each state. `tears(m).roots` keeps only the stem pairs where one piece grows out of another (one side is the first ring of its piece), which is what riding holds; the other stem contacts include crossings, a twig resting on a wall it does not grow from, which no ride can hold. A growing plant hides what is not born yet, so those pairs are left out of `growing`.

## A movement of its own

Breath, beat, throb and wave are for every plant. A kind that would stand still without wind can have a movement that belongs to it alone: one line in `LIVE` in `src/moves-live.js`, with a sentence that says what it does.

```js
intestinevine: [0.1, { girth: 0.32, up: 2.3, rate: 0.33, sharp: 0.45 }, { lean: 0.02, up: 1.2, rate: 0.12 }], // Peristalsis: a fat ring climbs it, and another follows.
```

- First how high above the ground it is quite free (a share of its height; 0 for one that touches nothing; below 0, what it grows on stays still and only what stands that far out from it moves), then one or two waves. `src/moves.js` lists the words: what a wave does (`swell`, `lift`, `lean`, `twist`, `girth`, `pulse`), which way it runs (`up`, `out`, `round`) and when (`rate`, `sharp`).
- How far a point goes depends only on where it rests, and smoothly, so what touches stays together, and nothing is stored in the mesh. `pulse` follows the skin's normal and opens a hard edge: use `girth` on stems and `swell` on bodies.
- At time 0 the plant is exactly at rest; the movement comes in over two seconds. `src/three/stir.js` repeats the law on the graphics card: change both together.
- The light follows: `stirNormal()` turns the normal by the slope of the law. Far copies carry the same law without `girth` and `pulse`; a card, being flat, only leans, rises and widens. A plant is baked into a card at rest.
- Stones keep still. `WANDER` in the same file gives the light in a stone without veins a way to go: up, and out.
- `node test/moves.test.mjs` checks that it can be seen, that it is not wild, and that nothing opens or slides apart.

## The fourth dimension

A part can be a shape in four dimensions that turns through the fourth while the plant lives (the `hyper` gene, 0..1, how fast). We see its projection. Draw it in the part's frame with `at(frame, scale)`, so its pivot is the centre it turns about, then for each vertex:

- `hyper(w, { at, slice, eye })`: the vertices that follow have fourth coordinate `w` (local units) and hang rigidly from the four-dimensional point `at` (local), so beads and struts stay round as they turn. `eye` is how far along the fourth axis we look from, in metres, one per plant: nearer is larger, which is why a tesseract's far cube is the small inner one. `slice: true` shows slices instead: the vertices' distance from `at` is the slice's radius, and a ball whose middle turns out of our space shrinks to a point and swells again. `hyper(null)` ends it.
- Write positions through `view4([x, y, z], w)`, which is where that point is seen at rest.
- The turn is one rotation through the fourth axis along a level direction that drifts slowly round, and a slower roll in our own space. `turn4()` in `src/motion.js` and `turn4Node` in `src/three/material.js` are the same law. The turned shape then lives and rides like any part. Something that rides a four-dimensional part follows its body, not its turn, so don't sit things on one.
- `hyper` is an extra gene of the families that use it (`src/families/hyper.js`), group `move`. Elsewhere it is 0 and nothing turns.

## Touch

Touch is genes of the group `touch` (see `src/motion.js`): `shy` how strongly, `whole` who flinches (tips only .. the whole body), the ways it flinches, each 0..1 so they blend (`shrink`, `coil`, `shut`, `duck`, `sink`, `bristle`, and `flash` -1 dark .. 1 bright), `snap` and `recover` for timing, `ripple` for a wave through the plant, `sense` for how far it feels (above 0.5 footsteps too) and `memory` for getting used to you. Pin them like any gene: armour that bristles pins `bristle`, a trap pins `shut` and a high `snap`.

- In a game, call `touch(x, y, z, strength, mesh)` from `three/material.js` as a hand or player moves near, and `release()` when it has gone; `step(x, z)` for footsteps. Or set `world.touch` and `world.feel` yourself: without times plants follow it as before.
- Offline, `pose(m, { time, touch: { at, began, ended, feel, steps, touches } })` plays the same flinch (`tools/sheet.mjs --touch`).
- A part draws in, closes and stretches about its pivot, as it feels the touch there. Tips lean, curl and stand out in their own swing, as they feel it where they rest. **A head on a soft stalk takes the stalk tip's `flex()`** (same amount and phase, `along` 1), so wind and touch carry them together.
- Spines bristle by turning out from the stem: make them stiff (`flex(0)`) and set them straight on a stem, pointing out of it.

## Age and growth order

`birth` (when a vertex appears as `age` runs `0..1`) is separate from `flex` (how much it sways in wind or current). Both are packed into the existing `ride` and `rise` attributes with no new vertex buffers, and `src/motion.js` (`life`, `under`, `pose`) and `src/three/material.js` (`lifeNode`, `underNode`, `maskNode`) run the same law.

- **Monotonic growth order:** `PlantMesh.finish()` builds shortest-path distance along each stem surface from its ground contact or parent join, and delays parts by organ role (`ROLE` in `src/motion.js`): stems lead, branches follow, leaves and covers follow, heads and flowers follow, spores and fruit come last, and tubers swell late (`0.32..0.96`). Nothing is born in mid-air before what it sits on.
- **Roots grow with age:** `ROOTS` (`web`, `sprawl`, `stilts`, `buttress`, `loops`), `deepRoots`, and auto-detected root flares carry `ROLE.ROOT` with `flex = 0` (except stilts' upper trunk join). They grow outward from their foot (or trunk join for stilts) as `age` increases, thin at first, never swaying, matching the trunk girth at `along = 0` so root-trunk joins stay tight.
- Custom parts may call `m.markRole(from, role)` or `m.markRoot(from, foot, stilt)`; otherwise `finish()` classifies stems, roots, leaves, flowers, fruit, tubers and spores automatically.

## Seasons

Four alien seasons (`SEASONS = ['Flush', 'Bloom', 'Spore', 'Dormant']`, `season(s)` in `src/motion.js`, `setSeason(s)` in `src/three/material.js`) act per plant and per organ role with zero per-frame CPU work (each plant's `seasonProfile` is computed once from its palette and family):

- **Colour turn:** fresh and pale in Flush, full and saturated in Bloom, palette-driven hue turn with rust and procedural spots in Spore, and ashen or frosted (by palette coolness) in Dormant.
- **Organs:** leaves and frills (`ROLE.LEAF`) thin by per-pivot hash in Spore, shrink to their pivots and fade by Dormant, and return in Flush (never floating); flowers (`ROLE.FLOWER`) open widest in Bloom and close after; fruit (`ROLE.FRUIT`, from `src/parts/fruits.js`) sets in Bloom, swells, ripens and glows in Spore, and is gone in Flush and Dormant; spores (`ROLE.SPORE`) puff and brighten in Spore.
- **Glow:** bioluminescence dims in Dormant except for night-bloomers (`seasonProfile(genome).night`), which stay lit.

## Life stage, death and leaf fall

`src/parts/lifestage.js` registers three universal dials in `GENES` (group `stage`), defaulting to a healthy untouched adult (`stage: 0.4, fallen: 0, fall: 0`):

- **`stage` (`0..1`):** Sprout (`0`), Young (`0.2`), Lush (`0.4`), Fruiting (`0.58`), Old (`0.72`), Dead (`0.88`), Relic (`1.0`). Dead plants extinguish glow, bleach and dry colours, crack skin, strip foliage, wither and droop heads around their pivots, and cleanly snap and seal a share of outer branches (pruning disconnected pieces so nothing floats). Relics further weather the husk and crust it with velvety moss, ruffled lichen rosettes, shelf brackets and small clustered fungi.
- **`fallen` (`0..1`):** topples the dead plant rigidly onto `y = 0` with torn-up roots exposed at its base so both root-ball and crown rest on the ground with zero floating pieces.
- **`fall` (`0..1`):** harvests real canopy leaves (or synthesizes species leaves) into a GPU-animated falling-leaf pool (`ROLE.FALL`). Rest vertices lie flat in the litter (grounded, zero tear pairs); in motion, leaves detach from their canopy launch pivots, spiral, flutter and tumble down along a looping path (most active in Spore, never parked mid-air), settle into the litter and fade. Glowing flame-leaves (pinned on Fireleaf maples, `id: 'maple'`) gutter on landing and relight as embers before fading out.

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
