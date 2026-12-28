# Getting started

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/hero-day.jpg" alt="Alien plants by day"></p>

You need [three.js](https://threejs.org) 0.187 and a scene of your own. If you have never used three.js, copy the whole page in [AGENTS.md](../AGENTS.md#show-a-plant): it runs as it is, without a bundler.

## Install

```sh
npm install three@0.187.0 github:AdamJSturrock/AstrobotanyJS
```

It is not on npm yet, so this installs the latest code from GitHub. Add `#` and a commit to stay on one version.

Without a bundler, clone the repository and import `src/three/index.js`. [index.html](../index.html) shows the import map.

## Your first plants

```js
import { createPlant, speciesOf, worldOf, PLANETS } from 'astrobotanyjs/three/index'

// One species from a seed
const plant = createPlant({ family: 'netwood', seed: 25 }, { detail: 0.5 })
scene.add(plant)

// Or a species that belongs to a planet
const world = worldOf(PLANETS['Ice moon'])
scene.add(createPlant(speciesOf(world, 7), { detail: 0.5 }))
```

Plants move by themselves. There is nothing to update each frame.

Use three.js's `WebGPURenderer`, not `WebGLRenderer`. It draws with WebGPU, or with WebGL 2 where there is none. The scene needs lights, like any other.

## Pick a plant

- Open one in the [Studio](https://adamjsturrock.github.io/AstrobotanyJS/) and press **Copy code**. It gives you the JavaScript that grows that exact plant.
- Or take a family's id from the [family list](EARTH-COVERAGE.md) and try seeds. The same family and seed always give the same plant.

## Choose the detail

`detail` scales every part of a plant. Use 0.5 in a game and 0.2 when there are many.

| `detail` | Triangles | Time to grow |
| --- | --- | --- |
| 1, close-ups | 19,500 / 123,000 | 74 / 535 ms |
| 0.5, in a game | 11,400 / 53,000 | 37 / 290 ms |
| 0.2, fields | 6,700 / 25,000 | 23 / 129 ms |

Half of the families stay under the first figure, and nine in ten under the second. They are for the first 844 families, timed one after another on a server with two busy cores.

Below 0.2 most plants hardly get simpler. For less, set a [triangle limit](GAMES.md#set-a-triangle-limit) or use [card plants](GAMES.md#card-plants).

## Grow without three.js

Everything except drawing is plain data. It works in node and in workers:

```js
import { grow, resolve } from 'astrobotanyjs'

const genome = resolve({ seed: 7 })         // small JSON: family, parts, palette, every dial
const mesh = grow(genome, { detail: 0.2 })  // typed arrays: positions, normals, colour, glow, motion
```

Growing can take half a second, so do it in a worker and pass the result to `createPlant`.

## Make new species

```js
import { cross, evolve, resolve, vary } from 'astrobotanyjs'

const a = resolve({ family: 'netwood', seed: 25 }), b = resolve({ family: 'skybell', seed: 3 })
const cousin = evolve(a, 1, ['pigment'])   // a new species that keeps the colours
const sister = vary(a, 2)                  // the same species with its dials nudged
const child = cross(a, b, 3)               // two species bred together
```

## Change the weather, light and season

`world` holds the settings all plants share: wind or current, glow, touch, footsteps, age and season.

```js
import { clock, setSeason, step, world } from 'astrobotanyjs/three/index'

world.strength.value = 1.6   // stronger wind
world.glow.value = 1.5       // brighter lights
setSeason(2)                 // 0 flush, 1 bloom, 2 spore, 3 dormant
step(0, 4)                   // a footstep at x 0, z 4: the plants there light up
clock.rate = 0.5             // half speed
```

## Next

- [Plants in games](GAMES.md): many plants, light plants, plants that react
- [Export](EXPORT.md): Blender, Godot, Unity, Unreal Engine and files
- [API](API.md): every function and option
- [Common mistakes](../AGENTS.md#common-mistakes)
