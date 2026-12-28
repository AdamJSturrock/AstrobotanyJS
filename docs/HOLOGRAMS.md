# Holograms

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/holograms.jpg" alt="The 24 hologram looks"></p>

Any plant, stone, fruit, seed or shell of this library can be drawn as projected light instead of matter, in one of 24 looks. It is a switch: off, nothing about a plant changes and nothing runs.

```js
import { createPlant, setHologram } from 'astrobotanyjs/three/index'

const plant = createPlant({ family: 'starbloom', seed: 3 })
setHologram(plant, 'projection')            // on
setHologram(plant, 'gold', { seconds: 2 })  // another look, which materialises over two seconds
setHologram(plant, null)                    // off: the very materials and geometry it had before
```

It sways, breathes, feels a touch and grows as before, because a hologram reuses the plant's own movement. Try all of them on the page `examples/holo.html`.

## The looks

| Name | What it does |
| --- | --- |
| Projection (`projection`) | A projector on the floor throws it into the air |
| Genome rain (`genome`) | Its own genes run down it, letter by letter |
| Lattice (`lattice`) | Only its corners and edges, with signals running along them |
| Slices (`slices`) | Cut into thin sheets that float over each other |
| Point cloud (`points`) | A cloud of measured points, coloured by how near they are |
| X-ray (`xray`) | Sap paths, bones of light and a beating heart, seen right through |
| Blueprint (`blueprint`) | A drawing of itself, measured and labelled |
| Ghost (`ghost`) | Hardly there: it only bends the light behind it |
| Foil sticker (`sticker`) | Punched out of rainbow foil, with a white border |
| Security foil (`security`) | One picture from the left, another from the right |
| Broken signal (`broken`) | A bad line: the picture tears and its colours part |
| Ember and ash (`ember`) | Burnt through, and still glowing where the fire eats |
| Frost light (`frost`) | Needles of ice light, grown from every edge |
| Survey map (`map`) | Height lines and tints, like a map of a mountain |
| Sonar (`sonar`) | Dark, until a pulse from the root shows what is there |
| Voxels (`voxel`) | Stacked out of small blocks of light |
| Ink in water (`ink`) | Light let go into still water, and still spreading |
| Stained glass (`stained`) | Panes in its own colours, held in lead, with the sun behind |
| Time echo (`echo`) | Where it is, and where it was a moment ago |
| Bio scan (`scan`) | A plane of light passes: alive below it, measured above it |
| Solid light (`solid`) | Light gone hard: white inside, colour where it ends |
| Dark hologram (`dark`) | Made of shadow, for bright places: it takes light away |
| Royal gold (`gold`) | Engraved like a banknote, in gold on wine red |
| Two at once (`quantum`) | Two seeds of the same kind share one place; neither has won |

Each look is plain data in `src/holo/looks.js`: which shape it is drawn on, in which layers, and which painters it uses with which numbers. A look of your own is an object of the same shape: `setHologram(plant, { ...HOLO_LOOK.projection, id: 'mine', paint: [...] })`.

## Options

`setHologram(object, look, options)`

- `look`: a name, `'auto'` for one that suits the plant (`holoOf(genome)` tells which), or `null` for off.
- `color`: `'#rrggbb'` or linear `[r, g, b]`. The look's three colours turn round the wheel together, so they stay a set. `'plant'`: the plant's own light. Left out: the look's own.
- `strength` (1): how bright and how solid. `speed` (1): how fast it moves, 0 holds it still.
- `seconds`, `from`: how long it takes to appear; `from: 'real'` turns the real plant into it, `'nothing'` lets it appear in empty air. With `null`, `seconds` lets it dissolve.
- `base`: `false` leaves out the ring or cone it stands on, `true` adds one to a look that has none.
- `height`: metres the picture is scaled by, for things that are not plants.

More: `materialise(object, seconds, to)` lets it come in again (`to` 1) or fade (0). `tuneHologram(object, { color, strength, speed })` changes it without building anything. `hologramOn(object)` says what is on. `createPlant(genome, { features: { hologram: 'frost' } })` switches it on from the start.

`hologram.day` (0 night to 1 daylight) is shared by all of them. Light alone cannot be seen against a bright sky, so by day a hologram covers more of what is behind it. Set it when your scene is bright. The looks `dark`, `sticker`, `map`, `gold` and `blueprint` are made for bright places.

## What it works on

| Thing | How |
| --- | --- |
| Plants, stones, fruit and cut pieces, seeds, shells, elements | All 24 looks |
| `createField` (instanced) | All 24. No base, no callouts, no second seed, no rising sparks: those belong to one plant |
| `PlantLOD` | Every level that is a mesh, all looks |
| Card plants, impostors | As an overlay on their pictures. Looks that need edges, points or blocks use a grid of lines instead |
| `plantField` (thousands to millions, WebGPU) | The same overlay path. Not tried yet |
| Ground, water, any other three.js mesh | An overlay: the material runs as always and the hologram takes the place of its picture. Meshes of more than 60,000 triangles get lines instead of edges, points and blocks |

For a material it cannot reach, `hologramNode(look, { position, normal, body })` returns the light and cover as one TSL `vec4`, to use as the last step. Blend it with `OneFactor` and `OneMinusSrcAlphaFactor`.

## Why it stays clean

- **No mush.** A layer that draws nothing first fills the depth buffer, so of all the leaves behind each other only the front one is lit. Some looks add the far side behind it, faintly.
- **No shimmer.** Lines are a number of pixels wide on the screen at every distance. Where they would crowd they melt into their average tone, or every other one fades out.
- **No flashing.** A broken signal tears for half a second in every five and changes at most three times in any second. Nothing pulses over the whole body faster than once a second. When the visitor asks for reduced motion, the hologram holds still; set `hologram.motion.value` yourself if your page has its own switch.

## What it costs

Two or three draws of the plant where there was one, up to six for `echo` and `broken`, and lighter pixels than the real plant: no shadows, no scattering. `lattice`, `stained`, `points` and `voxel` build a mesh of their own the first time a plant wears them, which takes a moment on the processor.

## In files

A file holds triangles, colours, light and one alpha, but no shader. So the look is baked:

```js
import { exportGLB } from 'astrobotanyjs/three/export'
await exportGLB(plant, { features: { hologram: { look: 'voxel' } } }) // or bakeHologram(meshData, 'voxel', { color }) for the mesh itself
```

What is a shape stays a shape: `voxel` goes out as blocks, `lattice` as thin rods, `slices` as separate sheets, `stained` as flat panes. The rest becomes colour, emission and see-through. What is lost, always: light at the edges that follows the eye, and every movement of the light (the plant itself still sways). `lostIn(look)` lists what each look loses (`const { bakeHologram, lostIn } = await loadHolograms()`). Beside the file come `hologram.json` with every number of the look and `hologram.glsl`, a short shader with rim, scan lines and body, to rebuild the core of it in an engine. That shader has not been tried inside an engine. In clear looks, light on see-through parts is only kept with `textures: true`. STL holds only shape, so there only the four looks above change anything.
