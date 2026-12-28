# Fine surfaces

[← README](../README.md) · [Docs](README.md)

<p align="center"><img src="media/surfaces.jpg" alt="Alien plants wearing cracked, scaled and pitted skins"></p>

Any plant can wear a fine surface: bark plates with light in the cracks, lapped scales, veined membrane, velvet, frost feathers, ice with sparks in it. Without one a plant is exactly what it always was, and costs nothing more.

## Switch it on

```js
import { createPlant, world } from 'astrobotanyjs/three/index'

scene.add(createPlant({ family: 'oak', seed: 3 }, { surface: true }))                 // chosen for the plant
scene.add(createPlant({ family: 'oak', seed: 3, surface: { stem: 'horn', leaf: 'velvet', strength: 0.8 } }))
world.fine.value = 0.5   // all of them at once: 0 flat .. 1.5 strong
```

The switchboard has it too: `createPlant(genome, { features: { surface: true } })`, and the same in every exporter.

`surface` is part of the genome, so it travels in saves and links and goes with a plant into its exports. It can be:

| Value | Means |
| --- | --- |
| left out | No fine surface |
| `true` | Chosen from the family's words, habitat and matter |
| `0`..`1.5` | The same, that strong |
| `'horn'` | One surface all over |
| `{ stem, leaf, flower, fruit, strength }` | Each part its own; parts left out are chosen |

A part takes a name or a recipe of your own. A family can choose for itself: `defineFamily({ ..., surface: { leaf: 'velvet' } })`.

## The surfaces

`pored` `veined` `chitin` `horn` `livingmetal` `ceramic` `crackle` `waxbloom` `velvet` `weave` `shingle` `druse` `slime` `frost` `barklight` `circuit` `labyrinth` `reticulate` `crust` `nacre` `papillae` `sparkice` `fibre` `sinew`

And four of stone, which the host rock of every stone family wears by itself: `brokenstone` (chips and a vein), `bedded` (thin beds), `graincut` (grains of three minerals), `scoria` (pitted lava).

See them all in [examples/surfaces.html](../examples/surfaces.html), on a ball, a trunk and a leaf.

## A recipe is plain data

```js
import { SURFACES } from 'astrobotanyjs'

const mine = { ...SURFACES.chitin, relief: 1.5, light: { ...SURFACES.chitin.light, core: 1 } }
createPlant({ family: 'oak', seed: 3, surface: { stem: mine } })
```

| Key | Means |
| --- | --- |
| `height` | `[pattern, dials]`: the shape. Everything else follows it |
| `depth`, `relief` | How deep, in tiles, and a multiplier |
| `tile` | How big the pattern is |
| `fine` | `[layer, times finer, strength]`: grit, pores or hair, seen close up |
| `low`, `high` | Colour of the hollows and the high places: brightness, saturation, hue turn in degrees |
| `rough`, `keep` | Roughness low and high; how much of the plant's own gloss still counts |
| `wet`, `dust`, `worn` | Water and dust in the hollows, high places rubbed bright |
| `light` | `core` its bright middle, `halo` the soft spill that lights the crack it sits in, `deep` how far under the skin, `run` how much of it travels, `tint` towards the skin's own colour |
| `sheen`, `clear`, `film`, `metal` | Velvet's edge, light passing through, thin-film colours, metal |

## In your own material

```js
import { lookOf, surfaceNodes } from 'astrobotanyjs/three/index'
const s = surfaceNodes({ at, normal, tile, look: float(lookOf('crackle')), strength: float(1), face: normalView })
material.normalNode = s.normal
material.colorNode = s.paint(base, up)
```

`at` is the place in tiles, `normal` the normal in that same frame, `tile` how many metres one tile is. For engines without shaders `bakeSurface(name, { size, base, glow })` gives one repeating square as maps: colour, normal (green up), glow, roughness, height, occlusion, metal.

## How it works

- Each recipe's height is drawn once into a small repeating picture: two slopes, height, light. The graphics card, the exporter and the tests read that same picture.
- `surfaceFrames()` gives every vertex a place in its own part's frame: along the limb, with its bends straightened out, or along its leaf or petal. There are no UVs. The pattern follows the growth and stays put while the plant sways.
- The picture is read from three sides and joined where it stands highest. Mipmaps let detail go with distance.
- Where two limbs run into each other the relief fades out for one row of triangles.

## Cost

One more vertex buffer (16 bytes a vertex), and one shared picture array for all surfaces and all plants: 45 MB of graphics memory at 512 pixels, 11 MB at 256, only once the first plant wears one. On phones the lighter version is chosen by itself: 256 pixels, no close-up layer, no depth. Set `FINE.quality = 'lite'` before the first plant to ask for it. The pictures are drawn in the background after the plant appears; `await surfacesReady()` waits for them.

## Exports

GLB, glTF, FBX and OBJ carry it in their pictures: colour, normal, roughness, occlusion and light. A plant that wears a surface is exported with pictures unless you say `textures: false`. Use `textureSize: 2048` or more for large plants: the pictures cover the whole plant, so the finest layer needs the room. PLY, STL and USDZ have no such pictures and leave it out. The light does not travel in a file.

## Not covered yet

Plants in `plantField()`, card plants, far cards, and plants handed to `playLayer()` those on fire, frozen or infected, and those turning in the fourth dimension are drawn without it.

## Pictures

`node tools/surface-shots.mjs out/surfaces` takes the before and after of eight plants, two large pictures, one by night and one close up, in Chrome. `node tools/surface.mjs --plants oak:3 out.png --zoom 3` draws any plant, bare and dressed, without a browser.
