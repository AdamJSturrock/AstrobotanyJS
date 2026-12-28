# Gorges and reefs

[← README](../README.md) · [All docs](README.md)

One place, grown from one seed, dense enough to stop and look at: a river between mossy walls with falls at its end, or a reef canyon that opens on the blue. The same engine makes both. Open the [example page](../examples/gorge.html), or add `?place=reef`.

## Grow one

```js
import { createGorge } from 'astrobotanyjs/three'
import { loadGorge } from 'astrobotanyjs'

const { growGorge } = await loadGorge()
const grown = growGorge({ seed: 4, look: 'coralmoss', quality: 'low' })   // plain data: do it in a worker, it takes seconds
const gorge = createGorge(grown)
scene.add(gorge.group)
camera.layers.enable(1)                                                   // small things the river does not mirror

const { eye, at } = gorge.at(0)                                           // 0..1 along the path
gorge.update(camera, renderer.domElement.height)                         // each frame, with the picture's height in pixels
gorge.day = 0                                                             // night
```

| Option | Meaning |
| --- | --- |
| `seed` | another number, another place |
| `medium` | `'air'` a gorge, `'water'` a reef |
| `look` | its colours. Gorges: `coralmoss`, `gildmoss`, `frostfur`, `embervein`, `acidglade`, `violetdusk`, `honeycleft`. Reefs: `sunreef`, `ventreef`. Left out, the seed picks |
| `liquid` | what flows: any of the 16 liquids, from `water` to `lava`, `honey` or `metal` |
| `quality` | `'low'` for phones, `'medium'`, `'high'` |

What grows there comes from the library: 14 or more kinds a place, drawn by the seed from the lists in `BIG`, which are sorted by where a plant stands (beside you, on ledges, on walls, upside down under arches, on the floor, along the rim). The four largest, right where you stand, are whole living plants. The rest are drawn by the hundred, with small ones of the gorge's own between them: ears, rib cages, webbed hands, chains of cells, lungs in the wall, small eyes. None of them should remind you of a plant on Earth.

They notice you. Whatever stands close leans over, opens or folds, and lights up. `gorge.notice = 0` stops that.

Under water the stone wears living crusts, the floor is coral rubble, and polyps and turf take the place of moss.

All light comes from a small three-dimensional picture that is worked out once, so there are no lamps and no shadow maps to pay for.

`gorge.tune(step)` gives the place fewer triangles, light shafts and a smaller mirror in the river while you look, for a [governor](GAMES.md#hold-the-frame-rate): the example page uses it, and `?stats` shows the numbers.

## Fly through it

```js
const { gorgePlan, createPilot } = await loadGorge()

const pilot = createPilot(gorgePlan(grown.options), grown.flight)
pilot.fly()                                                            // it flies by itself, round and round
const [x, y, z, yaw, pitch, roll] = pilot.step(seconds, { turn: [0, 0], go: [0, 0, 1] })
camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, roll, 'YXZ')
pilot.free()                                                           // now `turn` (radians) and `go` (side, up, ahead) steer
pilot.fly()                                                            // and back, joined where the curve is nearest
```

Each place comes with one closed flight of 74 to 90 seconds, `grown.flight`: low over the water, close past the large plants, under the arches, up at the falls and home higher up. It keeps its distance from the rock, and plants keep theirs from it. `poseAt(flight, seconds)` reads it without a pilot. In free flight stone is soft: you slide along it and never go through. `pilot.fly({ calm: true })` is slower and does not bank, for `prefers-reduced-motion`.

On the [example page](../examples/gorge.html) it takes off by itself after a few seconds. Touch the picture to take over: drag to look, hold to fly ahead, or use the stick. **Walk** brings the slider back.

## What it costs

| Quality `low`, upright phone, seed 4 and reef 2 | Triangles in a frame, all along the path |
| --- | --- |
| where a phone starts | at most 270,000 |
| the governor's lowest step | at most 150,000 |

The place itself holds over a million. `src/gorge/less.js` works out, while it grows, how to show it for less, and `src/three/gorge-crowd.js` chooses as you go:

- **By size on screen.** Each plant is a whole mesh, a coarser one or a picture on a card. Moss is real tufts near by, and handfuls on cards beyond. The rock lies in blocks of five metres at three levels that share their points, so no crack opens.
- **By sight.** Each frame some hundred things are asked whether rock stands between them and you (`src/gorge/sight.js`). What an arch or a bend hides is not drawn. This holds anywhere in the open, not only on a path.
- **By budget.** Over it, everything steps down together. `quality` may be an object, a copy of `GORGE_QUALITY.low` with another `budget`.

All cards of plants that came together are one draw, and so is the rock. `gorge.stats()` says what was chosen.

## Do not make anyone wait

`gorgeInSteps(options, say, send)` calls `send` as soon as one can stand in the place: `{ first }`, stone, moss, small plants, light and the way to fly. Give that to `createGorge()`. Large plants follow a few at a time, `{ more }`, for `gorge.add(part)`, and at the end `{ light, lamps }` for `gorge.relight(light, lamps)`. `createGorge(first, { warm: mesh => renderer.compileAsync(mesh, camera, scene) })` readies the shaders of the living plants before they are shown.

In a worker of your own, `gorgeInSteps(options)` hands out each large plant it wants instead of growing it, and `plantsFor(options)` lists them beforehand: [`examples/gorge/worker.js`](../examples/gorge/worker.js) fetches only the code of those plants, and grows them in two workers.

## Moss on anything

```js
import { createMoss } from 'astrobotanyjs/three'
stone.add(createMoss(stone, { count: 12000, colors: ['#3b1230', '#ff8a5c'], glow: 0.2 }))
```

It grows on what faces up. `cover(point, normal)` returning 0..1 says otherwise. The lights of your scene light it. `moss.amount` thins it at any time.

## One gust through a whole scene

```js
import { useGusts, world } from 'astrobotanyjs/three'
useGusts(true)                         // before you make plants
world.gusts.strength.value = 0.8       // later, at any time; also dir, speed, swell
```

Every plant made after that bends to the same wave as it passes. `swell: 1` turns it into the to and fro of the sea. Off, nothing of it is built. `gustNode(point)` gives the push at a place for your own materials.

## Without a browser

`node tools/gorge.mjs --seed 4 --look coralmoss --out out/gorge.png` paints the same scene on the processor.

## Whose ideas

The moss cushions, the open joints, the gust field, the light grid, the falling sheet and the planting by ledges and pockets follow Ravine by Diffusion Studio. [Third-party code](../THIRD_PARTY.md) says which file came from where.
