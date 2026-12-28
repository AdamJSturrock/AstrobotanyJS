# What alien dishes are served on

[← README](../README.md) · [All docs](README.md)

![Twelve vessels: shell, leaf, floating lily, walking dish, cauldron, geode, mended glaze, tiers, breathing bowl, basket, moon jar, pod bento](media/vessels.jpg)

28 kinds of vessel and ten tools to eat with, each different by seed. Many are alive: a bowl breathes, a cauldron has a heart, a cup fills itself, a dish walks.

```js
import './src/index.js' // brings the plants' colours
import { growVessel, resolveVessel, vesselFacts, VESSELS } from './src/kitchen/vessels.js'

const v = resolveVessel({ seed: 7, liquid: true, suits: 'soup' }) // plain JSON; or { kind: 'geode', seed: 7 }
const facts = vesselFacts(v)                                      // where things rest, without drawing it
const mesh = growVessel(v, { detail: 0.6 })                       // mesh data like grow()'s, with mesh.vessel = facts
```

Everything is in metres, the table at y = 0, the middle of the vessel at the origin.

## Asking for one

`resolveVessel({ seed, kind, size, palette, hue, way, liquid, slots, serves, temper, suits })`. Without a `kind` it takes one that fits what you ask. `way` picks one of its shapes (1 and on); left out, neighbouring seeds take turns. `VESSELS` lists every kind as plain data: `id`, `name`, `about`, `holds`, `serves`, `temper`, `slots`, `suits`.

## Facts

| Name | What it says |
|---|---|
| `heightAt(x, z)` | height of the surface things rest on; `-Infinity` where there is none |
| `focus` | `[x, z]`, a good place for the main thing |
| `R`, `floor`, `rim`, `depth` | half width of the level part, lowest point inside, lip, and how deep |
| `liquid`, `fill` | whether it holds liquid, and the height to pour to (`null` if not) |
| `serves`, `holds`, `temper` | how many, `liquid` / `moist` / `dry`, `hot` / `cold` / `any` |
| `slots` | the other places: `{ id, kind, at, r, depth, fill, heightAt }`; `kind` is `well`, `cup`, `tier`, `pad` or `spike` (a spike has its tip in `to`) |
| `life` | one sentence on how it is alive |

Some kinds say more: `hot`, `cold`, `breathes`, `beats`, `floats`, `walks`, `leans`, `fills`, `steams` (where steam comes out), `mouth` (the width of a narrow neck).

## Tools

`growTool({ kind, seed })` draws `sticks`, `spoon`, `pick`, `fork`, `ladle`, `tongs`, `whisk`, `straw`, `scoop` or `blade`, lying along x. `mesh.tool` has its `length`, where to `hold` it and its `tip`. `toolFor(facts)` names one that suits a vessel.

## Adding a kind

A kind is a function in `src/kitchen/vessels-1.js` to `-4.js`. It returns `{ facts, build(ctx, m) }` and draws with `bowl()` or `slab()` from `vessels-kit.js`, which make the mesh and `heightAt` from one formula. `node --test test/vessels.test.mjs` checks it; `VESSELS_ALL=1` looks at eight seeds of every kind.
