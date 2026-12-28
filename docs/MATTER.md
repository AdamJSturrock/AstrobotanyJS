# Matter

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/goo.jpg" alt="Plants made of goo, jelly and other soft matter"></p>

What a plant is made of, on top of what shape it is. Six dials, group `matter`, that any family takes. Every dial is 0 unless a genome asks for it, so a plain plant grows and moves exactly as before. Planets turn them up, so a lava world grows plants with lava in them.

| Dial | 0..1 | What it does |
| --- | --- | --- |
| `molten` | lava | The skin cracks into dark crust plates with lava glowing in the seams. Heat climbs from the ground: a little cracks the foot, a lot cracks the whole plant. Glowing drips hang from undersides near the tips. The crust closes over any light the skin had. |
| `frost` | ice | Rime grows into the wind on windward faces, upper faces and edges. Thin parts freeze into a glassy pale-blue shell. Icicles hang from undersides, longest near the tips. Fine rime needles point into the wind. |
| `crystal` | stone | Parts turn to crystal from their tips: faceted (normals snap to a lattice of facets), glassy, in the crystal colour. Clusters of crystals grow near joints, at tips, in patches and in a druse round the foot (glass index list). |
| `iridescence` | sheen | Pushes the pearl channel of the skin up to an oil film: strongest on petals, veils and clear skins, then on the edges of parts, faint on stems, a little darker under it. The shader turns pearl into a colour that shifts with angle. |
| `bubbly` | foam | Clusters of translucent bubbles on surfaces: foam (many small), spawn (an egg with a faint light in each) or soap (a few large, full sheen). Bubbles cling inside clear parts, and froth gathers round the foot. |
| `wet` | water | A slick shine and a slightly darker skin. Drops gather on undersides near the tips and hang by thin necks, swaying a little on their own. Plants that live in water only shine. |

A third of the way is already plain to see (the pass eases each dial by `d ** 0.55`); all the way is a plant made of it.

```js
grow({ family: 'starbloom', seed: 5, genes: { molten: 0.8 } })
grow({ family: 'lungtree', seed: 3, genes: { frost: 0.6, crystal: 0.4 } })
```

## Colours

A planet gives its plants the colours of its own matter in `genome.world.matter`: `{ lava, gem, habit, foam }`, where `lava` and `gem` are hex colours, `habit` is `prism`, `blade`, `needle` or `cube` and `foam` is `foam`, `spawn` or `soap`. Without a planet they come from the plant's palette: crystal from its glow or rim, the crust from its foot colour, bubbles from its thread colour.

## Planets

`worldOf(planet)` returns `matter` (how far each dial goes there) and `stuff` (its colours). `speciesOf` gives each species about its world's share of every dial, some more, some less, and one in seven none of a given matter, so a world looks coherent without every plant being the same. Water families get more bubbles and no drops, dryland families more crystal.

- Heat melts: `molten` rises from 400 K and is high on lava worlds. Lava glows yellower above 750 K; on a world whose first pigment is sulphur, below 500 K, it burns blue.
- Cold freezes: `frost` rises below 268 K and is full on ice worlds (weaker on gas giants).
- Carbon, sulphur and salt crystallise, each in its own colour: black diamond prisms, yellow sulphur needles, pink-white salt cubes. Cold worlds grow pale blue ice blades; deserts and bare rock grow a little crystal in their first pigment's colour.
- Carbon, titanium and chromium, gas giants and oceans give a sheen.
- Oceans, gas giants and sulphurous lava worlds foam. Oceans, jungles, cloud worlds and earth-like worlds are wet when they are neither frozen nor baking.

| World | Matter |
| --- | --- |
| Second Earth | wet 0.2 |
| Red dwarf jungle | wet 0.65, bubbly 0.12 |
| Blue star meadow | iridescence 0.26, wet 0.2 |
| Copper desert | crystal 0.12 (copper green) |
| Ice moon | frost 0.98, crystal 0.15 (ice), bubbly 0.12 |
| Lava world | molten 0.62, crystal 0.17 (sulphur), bubbly 0.3 |
| Ocean world | bubbly 0.75, wet 0.55, iridescence 0.41 |
| Carbon world | crystal 0.84 (black), iridescence 0.55 |
| Sulphur vents | molten 0.4 (blue), crystal 0.3 (sulphur), bubbly 0.3 |
| Gas giant skies | bubbly 0.6, iridescence 0.35, frost 0.35 |
| Low-gravity moss moon | crystal 0.12 (nickel green) |

## How it moves

The pass runs once the plant and its weather are built (`matter(ctx, m)` in `src/grow.js`). It repaints the skin that is there (no triangles), then adds small parts (`src/parts/matter-parts.js`).

- **Every added part copies the motion of the spot it grows from:** the pivot, the stem's sway and rhythm, its own sway and how far along it the spot is (between the three corners of the triangle it was planted on). So it grows, beats, breathes, sways and closes for winter with that spot. A drop or lava drip on a still stem also sways a little by itself, from 0 at its neck.
- **Each part starts buried in what it grows on** (a closed point inside the body, or half sunk for a bubble), so nothing floats.
- **Room.** `tools/tears.mjs` compares part vertices with the nearest vertex of another pivot. Before a part is placed, the pass finds the nearest piece that does not move as its host does and shrinks the part to stay clear of it, or leaves it out. Small and soft parts may lean on kin of their host (the other petals of one head: same sway, a pivot close by, as far along). Crystals never lean.

## Cost

Added triangles are a share of the plant's own: up to 13% at detail 1, almost none at 0.2, never past the 320,000 limit. The share is split between the dials that are on, and a part that would overrun it is taken back. A plain plant pays only for reading six genes.

## Random species

`DRAWS` in `src/parts/matter.js` says how often a random species is made of something else (iridescence and wet about one in eight, the others about one in twenty, nearly always mildly). It takes effect once `src/genome.js` exports its `TEMPER` table; until then matter comes from planets and from genomes that ask for it.

## Looking at it

```sh
node tools/sheet.mjs --family starbloom --seed 5 --set '{"genes":{"molten":0.8}}' --out out/molten.png
node tools/sheet.mjs --family starbloom --seed 5 --set '{"genes":{"molten":0.8}}' --look night --times 0,1,2,3 --out out/molten-night.png
node tools/sheet.mjs --family lungtree --seed 3 --set '{"genes":{"frost":1}}' --zoom 3 --target 0.5,0.6,0.5 --out out/frost.png
node --test test/matter.test.mjs
```

# Soft matter

Ten more things any plant can be made of. They are dials of the group `matter` too, but they came after genomes were being shared, so they are left out of a genome while they are 0: a plant that does not ask for one is the same plant, byte for byte, and pays nothing.

```js
createPlant({ family: 'netwood', seed: 25, genes: { honey: 1 } })
createPlant({ family: 'rosette', seed: 7, genes: { slime: 0.5 } })   // half a dial covers it in patches
createPlant({ family: 'honeytree', seed: 102 })                      // a family that is made of it
```

| Dial | Skin | What grows on it | How it moves |
| --- | --- | --- | --- |
| `goo` | Lumpy, opaque, deep gloss, one strong colour of the palette | Fat drips, strings between limbs, a puddle | Drips stretch for 9 s and let go; the shine creeps down |
| `jelly` | Clear: deepest in the middle, bright at the edge | Bubbles and lit seeds held inside | Wobbles when touched and takes about three seconds to settle |
| `furry` | Matt, pale at the edges | Locks of hair, combed down and downwind | With the skin it grows from |
| `slime` | The plant's own colour under an oily green film | Skins stretched between limbs, thin strings, long drips | Drips every 7 s |
| `wax` | Warm, matt, light soaks in | Runs down every side that end in beads, stubs, a pool | Hardly at all |
| `froth` | White, made of tiny bubbles | Heaps of larger bubbles, a drift round the foot | A slight shiver |
| `silk` | Pale, with a sheen across fine threads | Threads wound round limbs, fans and sheets of them strung across | With what it is tied to |
| `mercury` | Mirrors a sky and a horizon | Beads on the skin and on the ground, heavy drips | Drips every 5 s; ripples when touched |
| `gauze` | Smoke: fades out at its edges, drifts | Wisps that leave the tips downwind | Wisps stream |
| `honey` | Amber, gold at the edge and brown in the middle | Long threads, ropes that coil on the ground, a pool | Drips every 15 s |

Several can be worn at once. Wet ones and dry ones share a plant well (`froth` with `goo` is slush and syrup).

## Rules for a family of your own

`src/families/goo.js` has 24 families made of soft matter. Such a family sets `ownMatter: true` and gives itself the dial; then nothing is scattered over it, and it paints by one rule: **wet skin has a gloss of 1, dry skin a gloss under 0.3**, and anything between keeps the ordinary look. `PAINTS` in `src/parts/goo-parts.js` does it for you. A `soft` near 1 makes jelly clearer. Gauze fades out by the baked shade: `ink(colour, 0)` cannot be seen.

- `goo-parts.js`: `drip`, `strand` (a string, thick where it is held), `skinOf` (a film over four spots), `pool`, `bead`.
- `goo-body.js`: `chain` and `lump` make limbs, `flesh` melts them into one body and carves it, `bell`, `urn`, `torus`, `frill`, `thread`, `lamp`.

## Drips

Grown data carries `drips` when it has any: `[{ p, dir, r, role: 'drip', color, phase, period, long }]`, in the plant's own space. `p` is the low end at rest. A drip is a part whose axis points straight down; it stretches by up to `long` and lets go when `(time / period + phase) % 1` is `letGo` (0.86). Start a falling drop at `p + dir * long` then. `stretch`, `dripping` and `wobble` in `src/motion.js` are the law; `src/three/goo-skin.js` repeats it.

## Worlds

A world never grows the 24 by itself. Ask for them:

```js
import { PLANETS, softFor, softSpeciesOf, worldOf } from 'astrobotanyjs'

const world = worldOf(PLANETS['Ocean world'])
softFor(world)                          // { families: { medusatree: 3, ... }, matter: { jelly: 3, ... } }
softSpeciesOf(world, 7)                 // one of its soft plants, in its colours
softSpeciesOf(world, 7, { wear: 0.9 })  // one of its ordinary plants, dressed in a matter that suits it
```

## Light, cost and limits

The laws are in `src/parts/goo-light.js` on numbers (the offline renderer uses them) and in `src/three/goo-skin.js` for the graphics card. Everything is painted into the colour, so the scene's lights carry it and no environment map is needed: the window in goo and the horizon in liquid metal are painted, they do not mirror your scene. There are no new attributes and no new outputs of the vertex stage. A plant without soft matter takes the short side of one branch per pixel and two per vertex.

Dressing a plant adds up to 64,000 triangles at detail 1 (90,000 for fur) and stays under 45,000 in all at detail 0.2. A plant of clear jelly is drawn unsorted, front faces only, so thin parts behind one another may show in the wrong order.

```sh
node tools/sheet.mjs --family netwood --seed 25 --set '{"genes":{"honey":1}}' --out out/honey.png
node --test test/goo.test.mjs
```
