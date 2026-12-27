# The larder: fruit you can cut open

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/fruit.jpg" alt="All 24 alien fruits, cut open"></p>

Twenty-four alien fruits, each a single hero piece on the ground. Inside is real space, not a picture on a flat cut: chambers with walls, seeds in sockets, creatures in gel, crystals, a garden under a hanging sun. The inside is a function of a point, so both sides of any cut match.

```js
import { grow, sliceFruit, INSIDE_NAMES, RIND_NAMES, PULP_NAMES } from 'astrobotanyjs'

const plate = grow({ family: 'glimquat', seed: 7, form: 'crosscut' })
const odd = grow({ family: 'crescorn', form: 'levitate', genes: { rind: RIND_NAMES.indexOf('glass') + 1, inside: INSIDE_NAMES.indexOf('storm') + 1 } })
```

**Ways to serve it** (`form`): `whole`, `halves`, `crosscut`, `wedge`, `cutaway`, `slices`, `levitate`.

| Dial | What it does |
| --- | --- |
| `cutAt`, `gap` | Where the knife goes, 0..1, and how far the pieces stand apart |
| `inside` | 0 the fruit's own, else the nth of `INSIDE_NAMES`: geode, embryo, roe, planets, world, nested, labyrinth, gyroid, heart, maw, arms, core, prism, gills, nautilus, galaxy, lantern, storm, comb, helix |
| `rind` | Its skin, 0 its own, else the nth of `RIND_NAMES`: wax, velvet, fur, spines, glass, leather, slime, scales, beetle, membrane, mineral, bubbles, bark. Through glass and membrane an uncut fruit shows what is in it |
| `pulp` | Its flesh, 0 its own, else the nth of `PULP_NAMES`: crisp, jelly, goo, muscle, custard, fibre, foam, sugar, pastry, sponge, molten |
| `innards` | Size of the contents, 0.5..1.5 |
| `ripe` | 0 green and hard, 0.5 ripe, 1 far gone: wrinkles, glowing mould, sprouts |
| `grime`, `dew`, `juice` | Dirt, water drops, and the lit puddle, beads and drips under a cut |

## Cutting it yourself

```js
const g = { family: 'cradlepod', seed: 101 }
const right = sliceFruit(g, { cuts: [[1, 0, 0, 0]], detail: 0.4 })   // everything with x >= 0
const left = sliceFruit(g, { cuts: [[-1, 0, 0, 0]], detail: 0.4 })   // the other side
const quarter = sliceFruit(g, { cuts: [[1, 0, 0, 0], [0, 1, 0, 0.2]] })
right.piece   // { cuts, centre, empty, skin, flesh, juice, glow }
```

A cut `[nx, ny, nz, d]` keeps every point `p` with `n . p >= d`, in metres, in the frame of the whole fruit (`form: 'whole'`, foot at the origin). Pieces stay where they were in the fruit. To cut a piece again, add the new plane to its list, once as it is and once with all four numbers negated. The result is ordinary mesh data, so it passes from a worker and goes into `createPlant` like any plant. The last four fruits stay in memory, so further cuts of the same fruit cost only their own piece. `centre` is the middle of the piece's surface, `empty` is true when nothing is left, colours are linear RGB.

## Adding to it

- **A kind** (fruit or vegetable): one entry of `KINDS` in `src/families/larder.js`, or `larderFamily({ ... })` from another file. The fields are explained at the top.
- **An inside**: one function in `src/parts/larder-insides.js`: `cavity`, `flesh`, `wall`, and what lives there.
- **A skin or a flesh**: one entry of `RINDS` or `PULPS` in `src/parts/larder-stuff.js`.
- **Something else to cut**: `solid()` and `carve()` in `src/core/cut.js` know nothing about fruit.
