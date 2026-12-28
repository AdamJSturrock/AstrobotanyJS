# Plants in games

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/night-garden.jpg" alt="The night garden, a small game with plants that react"></p>

How to draw many plants, keep them light, and make them react to players. Every option is in the [API](API.md).

## Which one do I need?

| You want | Use | Note |
| --- | --- | --- |
| One plant, seen close | `createPlant` | `detail: 0.5` suits most games |
| Many of one species | `createField` | One draw call |
| A patch of a planet | `plantWorld` | Many species, set out as they would grow |
| Plants you walk towards | `createLOD` | Simpler when they are small on screen |
| Plants for phones, or the middle distance | `createCards` | About 600 triangles |
| Plants far away | `createImpostorField` | Two triangles each |
| A forest to the horizon | `plantField` | WebGPU only |
| A dense wood seen from inside | `createGrove` | Meshlets on WebGPU |

## Set a triangle limit

`grow(genome, { triangles: 20000 })` cuts a 270,000-triangle tree to 20,000 and keeps its shape, colour, glow and movement. `lighten(meshData, n)` does it to any plant you have already grown. `createPlant`, `createLOD`, the exporters and the Studio's Export 3D panel take the same limit.

It is a target, not a promise: a few shapes cannot be cut that far without falling apart.

```js
import { createPlant, grow, lighten } from 'astrobotanyjs/three/index'

const full = grow({ family: 'netwood', seed: 25 }, { detail: 0.5 })
scene.add(createPlant(lighten(full, 5000)))
```

## Levels of detail

`createLOD` grows one plant at a few details and shows the one that suits its size on screen. The renderer switches by itself.

```js
import { createLOD } from 'astrobotanyjs/three/index'

const lod = createLOD({ family: 'netwood', seed: 25 }, { cards: true })   // cards at middle distance
scene.add(lod, lod.clone().translateX(8))                                // copies share everything
```

Example: [examples/game-lod.html](../examples/game-lod.html). API: [Level of detail](API.md#level-of-detail).

## Card plants

Card plants keep their main stems solid. Leaves, flowers and arms become flat cards with pictures of the plant on them. They sway, change with the seasons and glow like the full plant, and look right from any side.

```js
import { createCards } from 'astrobotanyjs/three/index'

scene.add(createCards({ family: 'emberbush', seed: 3 }))
```

Plants made mostly of glass or jelly cannot become cards. `whyNotCards(meshData)` tells you why, or returns `null`.

For another engine, `exportGLB(plant, { cards: true })` writes an ordinary alpha-tested mesh.

[See them](https://adamjsturrock.github.io/AstrobotanyJS/cards/). API: [Card plants](API.md#card-plants).

## Impostors

An impostor is a flat card of two triangles that shows pictures of the plant taken from all round. It is lit by your lights, casts shadows and glows at night. It works on WebGPU and WebGL 2.

- `bakeImpostor` takes the pictures and `createImpostorField` draws many.
- `createLOD(genome, { impostor: { renderer } })` fades a plant into its card as it gets small.

A card cannot grow, flinch or show light travelling. Plants that float or wander cannot be baked.

[See them](https://adamjsturrock.github.io/AstrobotanyJS/impostors/). API: [Impostors](API.md#impostors).

## Fields

In a field, a plant is just a number. From it the graphics card works out where the plant stands, its species, size, turn, age and place in its own rhythm. So millions of plants cost no memory, and neighbours never move in step.

Each frame the field finds the plants in view. It draws near ones whole and further ones simpler. Far away it merges 4, 16, 64 or 256 of them into one, so a forest seen from kilometres up still reads as stands and clearings. Plants that wander stay apart and always move.

To make far copies of your own, `simplify(meshData)` merges a plant into far fewer triangles.

`plantField` needs WebGPU. Check `renderer.backend.isWebGPUBackend`, and use `createField` or `plantWorld` where it is false. Working code: [Many plants](../AGENTS.md#many-plants). API: [Fields](API.md#fields).

## Plants that play

`createPlay` runs the rules: who notices whom, what snaps, what can be picked. It has no three.js in it, so it also runs on a server. `playLayer` draws what the rules decide.

```js
import { createPlay, grow } from 'astrobotanyjs'

const play = createPlay({ seed: 1 })
const kind = play.kind(grow({ family: 'emberpod', seed: 4 }, { detail: 0.1 }))
const plant = play.add(kind, { x: 2 })
play.on('snap', e => console.log(e.hit ? 'caught' : 'missed', e.by))

play.update(1 / 30, [{ id: 'ada', x: 0, y: 0, z: 0 }])   // once a step, with every player
const got = play.pick(plant, 1, 'ada')                   // null if it is not ripe
if (got) console.log(got.name, got.rarity)
```

[Play the Night garden](https://adamjsturrock.github.io/AstrobotanyJS/play/), or read [examples/play.html](../examples/play.html). API: [Play](API.md#play).

## Effects

One line adds the spores, pollen, embers, bubbles and scents of all the plants you give it, in one draw call:

```js
import { createEffects, createPlant } from 'astrobotanyjs/three/index'

const puffball = createPlant({ family: 'sporemother', seed: 5 }, { detail: 0.5 })
scene.add(puffball, createEffects([puffball]))
```

For a server, `createReleases()` runs the same puffs, clouds and landings without drawing them. `dose(point)` says how thick a cloud is there, for poison or healing.

[See them](https://adamjsturrock.github.io/AstrobotanyJS/fx/). API: [Effects](API.md#effects).

## Colliders

`forestColliders` finds what a player can walk into: the trunks and thick limbs of every plant you made, as capsules. Copies share their shapes, and the level of detail does not matter.

```js
import { createPlant, forestColliders } from 'astrobotanyjs/three/index'

const solid = forestColliders([createPlant({ family: 'netwood', seed: 25 }, { detail: 0.2 })])
const feet = [0, 0.9, 0]
solid.push(feet, 0.35)   // moves the player out of any trunk
```

With 10,000 plants, a search of half a metre took 2 to 5 microseconds in node on a busy two-core machine. API: [Forest colliders](API.md#forest-colliders).

## Hold the frame rate

A phone you cannot measure has to measure itself. `createGovernor` watches how long frames really take, gives up quality a step at a time when they take too long, and carefully asks for it back.

```js
import { createGovernor, showStats, surviveLoss } from 'astrobotanyjs/three'

const governor = createGovernor({
  target: 50,                                    // frames a second to hold
  steps: [                                       // best first, with any keys you like
    { name: 'full', pixels: 1, trees: 900 },
    { name: 'light', pixels: 0.75, trees: 900 },
    { name: 'least', pixels: 0.6, trees: 300 },
  ],
  apply: step => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * step.pixels); forest.count = step.trees },
})
renderer.setAnimationLoop(() => { governor.frame(); renderer.render(scene, camera) })
```

- Call `frame()` before you draw. A change of canvas size is then drawn in the same frame, so nothing flashes.
- It judges the middle and the worst of the last two seconds. The first three seconds, a tab that was away and a shader being made do not count. While you load something, say `governor.hush(1)` each frame.
- After each change it waits. It asks for more only after ten easy seconds, and a step that was too much is left alone for a minute or two, then twice as long each time, up to fifteen minutes.
- A screen held at 30 frames a second by a phone saving its battery is not blamed on the picture.
- Left out, `steps` are `GOVERNOR_STEPS`: pixels first, then shadows, moss and turf, plants and how far they stand, the ground's fine touches, and what is laid over the picture. `world.tune(step)` of a [whole world](WORLDS.md) and `gorge.tune(step)` of a [gorge](GORGE.md) take them as they are and glide there without making a shader again.
- On a screen with more pixels than you draw, `sharperSteps(ratio, devicePixelRatio)` puts up to three steps with 1.33, 1.67 and 2 times the pixels on top: `const { steps, full } = sharperSteps(1.5, devicePixelRatio)`, then `createGovernor({ steps, start: full, apply })`. It climbs there only while frames come easily.
- `showStats(governor, renderer)` gives a function to call each frame. It writes one small line along the foot of the page, good for a screenshot: frames a second, step, triangles, draws, megabytes of textures.
- `surviveLoss(renderer, { governor, rebuild, say })`: a phone short of memory can take the graphics card away. `rebuild()` makes a new canvas, renderer and scene and answers the new renderer; the governor begins again at its lowest step, and `say(text)` tells the visitor.

Options and all members: [The governor](API.md#the-governor). Both [`world.html`](../examples/world.html) and [`gorge.html`](../examples/gorge.html) use it; add `?stats` to see it work.

## Keep it smooth

- Grow plants in a worker, not in the middle of a frame.
- Use `createField` for copies, not hundreds of `createPlant` calls.
- Do not dispose `plant.material`: all plants share it. Dispose only `plant.geometry`.
