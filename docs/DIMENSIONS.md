# Plants in four dimensions, and more

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/dimensions.jpg" alt="28 plants born with four, five, six or eight dimensions"></p>

Our space has three directions: across, up and away. Mathematics has no trouble with a fourth, a fifth or an eighth. You cannot point in them, but you can work out exactly what a plant with more directions would look like when its shadow falls into our space, or when our space cuts through it.

There are two things to try:

- **Any plant** can be given a fourth dimension with one switch.
- **28 kinds** were born with four or more. They are listed under "Beyond three dimensions".

Open the [example page](../examples/dimensions.html), pick a plant and drag the slider.

## Two ways to see it

**Turn.** You see the plant's shadow while it turns through the fourth direction. A bough that turns away from us gets shorter, though nothing happens to it. It shrinks to a stub, passes through its neighbours without touching them, and grows out again on the other side. After half a turn the whole plant is its own mirror image, which no turn in our space can do. After a full turn it is exactly the plant that grew.

**Slice.** You see only the part that lies in our space, as when a loaf passes a knife. Leaves appear from nowhere, grow, shrink to a bright line and are gone.

## Give any plant a fourth dimension

```js
import { createPlant, setFourth } from 'astrobotanyjs/three'

const oak = createPlant({ family: 'oak', seed: 3, fourth: { speed: 0.35 } })  // keeps turning by itself

setFourth(oak, { turn: Math.PI / 2, speed: 0 })   // a quarter turn, held
setFourth(oak, { slice: 0.2 })                    // a slice: -1 and 1 are just off either side
setFourth(oak, null)                              // as it grew
```

`fourth` is part of the genome, so links and saved plants keep it. Left out, nothing changes: the same mesh, byte for byte, and no cost.

| Field | Meaning | Usual |
| --- | --- | --- |
| `amount` | how far limbs lean into the fourth direction, 0..1 | 0.6 |
| `bend` | how tightly they wind through it, 0..1 | 0.4 |
| `turn` | how far it is turned, radians | 0 |
| `speed` | radians a second it keeps turning | 0 |
| `hold` | share of each turn it rests as the plant that grew | 0.25 |
| `plane` | the direction that turns with the fourth: `'xw'`, `'zw'`, `'yw'`, or `'drift'`, which wanders | `'drift'` |
| `view` | `'turn'` or `'slice'` | `'turn'` |
| `slice` | where our space cuts it, -1..1; giving it picks the slice view | |
| `thick` | how thick our space is taken to be, as a share of the plant | 0.16 |
| `sweep` | -1..1: the slice moves to and fro this far by itself | 0 |
| `tint` | colour by depth: far off cool and dim, near warm and bright | 0.5 |
| `eye` | how far off the eye is along the fourth direction, in plant sizes; 0 for no perspective | 2.4 |

`true` or a number (the amount) work too. `setFourth` is cheap for everything but `amount` and `bend`, which lean the plant anew. It returns `false` for a plant that is in play, on fire, or made of cards: those wear other materials.

`still4(meshData, { turn, slice, time })` gives an ordinary plant as it looks at that moment, for pictures and for anything that knows nothing of a fourth dimension.

**In files.** A plant that is turned or sliced leaves in every format as it looks at that moment. In GLB, a plant that keeps turning does so in its movement loop, a whole number of turns long. Bones cannot turn a plant through a fourth dimension, so the bone clips leave it out.

**Not yet.** Plants in `plantField` (the endless one) stand as they grew. `createField` turns its copies all together. Impostors and cards refuse a turning plant and say why.

## What is mathematics and what is ours

**True**

- Every point of the plant has four coordinates. They are turned by a real four-dimensional rotation, then projected with real perspective. A test does the same sum by hand and compares.
- The solids are the real ones. A test counts corners, edges, faces and cells: 600, 1200, 720 and 120 for the 120-cell, for example.
- The tilings are slices of lattices in five and six dimensions, the sunflower's florets are the 240 roots of E8, and the rings of the Hopf umbel are each linked exactly once. All tested.

**Chosen**

- An ordinary plant has no fourth coordinate, so we give it one: three slow waves through space, zero at the foot. Another choice would be another plant, just as true.
- Limbs are taken to be round in all four directions. A flat body turned edge on would be a paper cut-out. This is worked out from the bend of the skin, so where a limb is very knobbly it is only nearly right. At a joint, parts can come apart or sink in by up to about 3% of the plant's size when it is turned right over. We measured that on the oak.
- A slice of a thin plant would be a few dots. So our space is given a little thickness, and limbs close to a tip where they leave it.
- What lies on the ground is looked at from the ground, so roots do not sink when they come near in the fourth direction.
- The colours, the light in the middle and all the leaves are ours.

Dimensions beyond four are projected down to four when the plant grows. The live turn is then a true turn of that four-dimensional shadow, not of the whole five-, six- or eight-dimensional thing.

## The 28 kinds

| Kind | What it is |
| --- | --- |
| `dmtree` Fourfold trees | forks into four directions at one angle to each other |
| `dmcage` Tesseract orchards | the 4D cube: 16 corners, 32 boughs, fruit |
| `dmthorn` Penteract thorns | the 5D cube on its corner: 1, 5, 10, 10, 5, 1 joints |
| `dmhead` Dodecaplex heads | the 120-cell as an open seed head |
| `dmclock` Sixhundred clocks | the 600-cell as a dandelion clock |
| `dmbloom` Icositetra blooms | the 24-cell, which has no cousin in any other dimension |
| `dmlily` Pentachoron lilies | the 5-cell: five petals, each beside every other |
| `dmvine` Duoprism vines | one vine wound over the flat (Clifford) torus |
| `dmhopf` Hopf umbels | rings each linked through every other |
| `dmpitcher` Klein pitchers | a bottle with one side |
| `dmswell` Swellfruit trees | fruit that are 4D balls, seen as slices |
| `dmfern` Slice ferns | sixty fronds, of which our space shows a few |
| `dmmandala` E8 sunflowers | the 240 roots of E8, from eight dimensions |
| `dmrose` Calabi-Yau roses | the Fermat surface z₁⁵ + z₂⁵ = 1 |
| `dmtile` Penrose houseleeks | a tiling from five dimensions |
| `dmcactus` Quasicrystal cacti | Ammann's golden bricks, from six dimensions |
| `dmknot` Untying vines | a trefoil knot coming undone, wreath by wreath |
| `dmtwin` Two-shadow trees | a poplar from here, a fan from there |
| `dmring` Rolling ringcaps | a gilled ring that rolls through its own hole |
| `dmcone` Hypercone artichokes | scales set by two golden angles at once |
| `dmorchid` Edgeless orchids | the projective plane as a petal: one side, no edge |
| `dmmorel` Quaternion morels | a slice of a quaternion Julia set |
| `dmlantern` Hexeract chandeliers | the 6D cube hung by a corner: 64 lanterns |
| `dmmaze` Hilbert hedges | one shoot through 256 rooms of a 4D grid |
| `dmwhirl` Clifford whirls | petals that follow a double turn |
| `dmmeadow` Passing meadows | flowers met as our space drifts through |
| `dmcross` Unfolded quinces | the eight cubes of a tesseract, not yet folded |
| `dmwillow` Fivefold willows | boughs in every direction of five dimensions |

`dmmorel` is an ordinary 3D slice that is then turned like any other plant. `dmswell`, `dmfern` and `dmmeadow` show slices, so parts of them do hang in the air: that is the slice.

## Shadows from 8 to 32 dimensions

Some plants are grown on a body that is far too large to list. In 24 dimensions one may have millions of corners. They are worked out only as far as they are drawn, and exactly.

**How it works.** Set up mirrors that all pass through one point and close up like a kaleidoscope. Put a point between them: its reflections are the corners of the body, and two reflections across one mirror are joined by an edge. In blocks of 3 to 16 directions two such kaleidoscopes are easy: type A swaps two coordinates, type B also flips their signs. Folding any point back between the mirrors is then only sorting its numbers. Seen along the right plane, where the directions stand fanned round a circle, a block repeats as often as it can.

| Kind | What it grows on the body |
| --- | --- |
| `forose` Mirror roses | ribs on the edges, anthers on the corners |
| `folantern` Fold lanterns | closed walks as the hoops of a fruit, the front above and the back below |
| `fofan` Facet fans | the whole circle drawn together into a sea fan |
| `fomandala` Mandala roots | a root that walks along the edges and comes home |
| `fotree` Nested trees | the crown is the body: open shells inside each other round a lit core, on a trunk split the same way |
| `fodrift` Drift lattices | a floating cage, two shells of one body |
| `fovine` Linkvines | a chain of small bodies, each passed through the next |
| `fomat` Lace mats | leaf panes between the closed walks, flat on the ground |
| `foarch` Walking arches | the walks wound over a bow of wood, 5 to 9 m |
| `fostar` Edge stars | arms of a basket star that fork at the corners |

Each has a dial `dims` (8 to 32, in fours), and six ways of growing that take turns by seed. The [example page](../examples/dimensions.html) shows the bare bodies under "8 to 32": choose a number, press *Invent another*, hold *Hold front view* to see one where it is most regular, and grow a plant from the same number.

```js
const { foldShape, foldTurned, foldLoops } = await loadDimensions()
const s = foldShape({ seed: 7, dims: 24 })   // plain data, the same every time
s.points                  // [x, y, z, w] each; the rim at distance 1 in x and y, z and w in the next plane
s.edges                   // [a, b, kind]: true edges; kind says which mirror they cross
s.rings; s.spokes; s.faces // closed walks (the rim first), walks between them, flat sides
s.fold; s.whole           // how often the front view repeats; { corners, edges } of the whole body, as text
foldTurned(s, 0.8)        // the corners in our space after a turn through the hidden directions
foldLoops(s)              // walks round the middle that never cross: hoops, rings, lace
```

`corners` (260), `edges` (420), `faces` (48) and `rings` (3) are the most it returns. `blocks: [{ type: 'A', n: 12 }, { type: 'B', n: 6 }]` chooses the body yourself. In three.js, `createFold({ seed, dims })` is the bare body as a group with `.turn(angle)`. All of this is written from the published mathematics of reflection groups (Coxeter) and of building bodies from one point (Wythoff). It contains no learned weights.

## The mathematics by itself

`const D = await loadDimensions()` from `astrobotanyjs` brings the library of `src/dim/`. It has no three.js in it.

- **Any number of dimensions:** `turnN(p, i, j, angle)`, `turnsN`, `randomTurn(n, random)`, `projectN(p, to, eye)`, `crossN` (an edge through a space), `sliceBall(r, distance)`, `apart(n, dims, random)` (directions as unlike as can be), `branchN({ dims, r, grammar })`.
- **Solids:** `polytope(5 | 8 | 16 | 24 | 120 | 600)` gives `{ points, edges, faces, cells, middles }`; `cube(n)`, `simplex(n)`, `orthoplex(n)`, `rootsE8()`, `coxeterPlane()`.
- **Lattices:** `penroseTiles({ reach })`, `ammannTiles({ reach, keep })`, `cornersOf(tile)`, `seen(FIVE | SIX, p)`, `across(...)`, `cutAndProject(view, reach, window)`.
- **Curves and surfaces:** `hopfFibre(lat, lon)(t)`, `linking(a, b)`, `stereo`, `clifford(a, b)`, `klein`, `klein4`, `calabiYau(n, k1, k2, a, b)`, `torusKnot`, `unknot(t, s)`, `juliaQ`, `hilbert(k, n, bits)`.

## A new kind with a fourth dimension of its own

Write its parts with `src/parts/dim-kit.js`, whose stems, leaves, plates and pods take points `[x, y, z, w]` in metres:

```js
build(ctx, m) {
  const S = space(ctx, m, { Y: ctx.height * 0.6, R: ctx.height * 0.3 })   // how it is seen and how fast it turns
  stem4(S, [[0, 0, 0, 0], [0.1, 0.5, 0, 0.2], [0.1, 1, 0.2, 0.5]], { r: t => 0.02 * (1 - 0.5 * t) })
}
```

Give the stem a w of 0 at the ground, so it stays planted, and let w change smoothly, so nothing tears. `space()` sets `ctx.body.fourth`, and `mesh.hyper(w)` carries each vertex's w. How w changes along the skin is read from the triangles.
