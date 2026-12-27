# Whole worlds from one seed

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/whole-worlds.jpg" alt="Eight worlds from eight numbers"></p>

`createWorld({ seed })` makes an alien world you can walk: its land, water, sky, weather and an ecosystem of the library's plants and stones. Everything comes from one planet (`src/planet.js`), so it belongs together: the star colours the light and the leaves, the air and the heat decide what can lie about as a liquid, and the ground's elements colour the rock, the sand and the plants' trim.

A planet with places of its own ([PLANETS.md](PLANETS.md)) keeps its written sky, sea, weather and cast here: `createWorld({ planet: 'Tar moon' })`. A bare seed draws either a plain planet or one of those kinds in its own colours.

Try it: [`examples/world.html`](../examples/world.html), `?seed=12` in the link opens world 12.

```js
import { createWorld } from 'astrobotanyjs/three'

const world = createWorld({ seed: 12, renderer, scene, quality: 'medium', time: 0.36 })
await world.ready(camera)          // the land round the camera is there; plants grow in one species at a time
renderer.setAnimationLoop(() => { world.update(camera, dt); renderer.render(scene, camera) })

world.setTime(0.8)                 // 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset
world.setWeather('snow', 0.6)      // any of world.plan.climate.weather suits the planet
world.show('water', false)         // terrain, water, sky, plants, rocks, turf, weather
world.height(x, z)                 // the ground under a player
world.stats()                      // triangles, draws and times, by part
```

`parts: { plants: false, turf: false }` leaves a part out altogether: it is never built, so it costs nothing.

## The plan

Under the drawn world is plain data without three.js, the same on every machine. A server can ask it where the ground is.

```js
import { createWorldPlan } from 'astrobotanyjs'
const plan = createWorldPlan({ seed: 12, size: 1024 })   // planet: a name from PLANETS or a planet of your own

plan.height(x, z)        plan.normal(x, z)      plan.slope(x, z)
plan.moisture(x, z)      plan.temperature(x, z) plan.biome(x, z)       // one of WORLD_BIOMES
plan.water(x, z)         // height of the liquid's surface there, or null
plan.trail(x, z)         // 0..1, how trodden
plan.ground(x, z)        // [rock, green, sand, snow, wet, trail, cracks, light], 0..1 each
plan.landmarks           // arches, floating islands, needles, craters, sinkholes, lakes, the elder tree, the great stone
plan.spawn               // { x, y, z, yaw }: level, dry, near water, looking at something great
plan.climate             // star, air, sky, moons, rings, aurora, liquid, colours, weather
plan.species             // [{ genome, role, height, niche, why }]
plan.chunk(cx, cz, level)
```

### Chunks

`plan.chunk(cx, cz, level)` gives one square of land, 32 m wide at level 0 and twice as wide at each level above, always 33 x 33 points: `{ heights, normals, ground, extra, water, instances }`. An instance is `WORLD_ROW` (10) numbers: x, y, z, yaw, scale, tilt x, tilt z, species, age, vary. Chunks can be asked in any order, on any machine or in a worker: the numbers are the same, and a wide chunk holds exactly the plants of the four it covers.

`chunkMesh(chunk, { west, east, north, south })` makes it a mesh. Give each side the level of the chunk beyond: where that is coarser, this side's points move onto its straight edges, so no crack opens. `stitchChunk` does the same to arrays you already have, when a neighbour changes level.

### How the land comes about

1. A planet has one or two landforms (ridges, mesas, dunes, karst towers, craters, lava plates, ice floes, islands in a sea of cloud, ...). The middle is a valley you can walk and the land rises round it, with gaps, and two to four great shapes stand far out.
2. Rain runs over the map: every point passes its water to its lowest way out, what gathers cuts a valley, hollows become lakes. A deep basin keeps a lake at its bottom.
3. The arrival is chosen by looking round from ninety places: level and dry, water near by, something great on the horizon. Landmarks are set where they can be seen from there, and trails take the easiest way to them.

### Who lives where

Each world has a cast: tall trees, a tree for dry slopes, a shrub of the shade, one of the edges, a pioneer, herbs of the clearings and of the forest floor, shore plants, stones. `plan.species[i].why` says what each one does.

- **Light**: the understorey asks how much light the trees above really leave.
- **Water, slope, shore**: a niche says how much of each a kind bears.
- **Succession**: a slow noise says how long ago a place was cleared. Old stands close; young ones hold pioneers and small trees; clearings belong to herbs and grass.
- **Neighbours**: a place gives way to a stronger one whose crown it would stand in, so spacing follows size. Each kind keeps to drifts of its own.

## Into an engine

```js
import { exportWorldGLB, exportWorldKit, heightsOf, heightPNG, heightRAW, splatOf, placements } from 'astrobotanyjs'
exportWorldGLB(plan, { x, z, metres: 128, step: 2, triangles: 800 })   // land, liquid, landmarks and plants, as bytes
exportWorldKit(plan)   // a ZIP: height.png (16 bit), height.raw, splat.png, extra.png, placements.json, world.json, world.glb
```

- GLB: plants of one species share one mesh. `instancing: 'nodes'` (default) writes a node for each plant, which every program reads; `'gpu'` writes `EXT_mesh_gpu_instancing`, which is far lighter but not known everywhere.
- What a GLB cannot hold: the ground's fine pattern (it gets one colour per point), waves, clouds and weather, and the plants' movement. Glowing plants get an even, weak light. For plants with all their movement, export the species with `exportGLB` and place them by `placements.json`.
- `height = lowest + value / 65535 * (highest - lowest)`, both in `world.json`.

## Plugging in

- `createWorld({ ground })`: maps from the ground library, `{ flat, slope, low }`, take the place of the plain soil, rock and shore.
- `plan.climate.liquid.id` names the liquid as the liquid library does.
- `world.on('plant', (field, species, kind) => ...)` hands over every plant field as it is made, `world.on('grown', (species, left) => ...)` says how the growing goes.
- `rootNetwork(plants, plan)` and forest colliders can use the plan as their terrain.

## What it costs

`quality` is `'low'`, `'medium'`, `'high'` or your own numbers (`WORLD_QUALITY`). Drawn from the arrival with every plant grown, over a handful of seeds:

| Quality | Triangles drawn | Draws |
| --- | --- | --- |
| `low`, upright phone screen, world 2 | 293,000, before grass was added to this setting | 71 |
| `medium` | 196,000 to 520,000 | 81 to 109 |

Making one takes, in processor time on one server core: 0.5 to 0.7 s for the plan, about 0.1 s for each 36 chunks, and 2.4 to 6 s to grow its 13 species, which happens one species at a time while you walk. Speed on a real phone has not been measured. The page lowers its own resolution when frames come slowly.

`node tools/world-shots.mjs` takes pictures of worlds and walks one with the thumb stick; it needs Chrome but no graphics card.
