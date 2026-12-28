# Whole worlds from one seed

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/whole-worlds.jpg" alt="Ten worlds from ten numbers"></p>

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
world.show('water', false)         // terrain, water, sky, plants, rocks, turf, weather, effects, shells, loose, door
world.height(x, z)                 // the ground under a player
world.stats()                      // triangles, draws and times, by part
```

`parts: { plants: false, turf: false }` leaves a part out altogether: it is never built, so it costs nothing. All are on unless you say so:

| Part | What it is |
| --- | --- |
| `terrain`, `water`, `sky`, `plants`, `rocks`, `weather` | the world itself. `water` includes waterfalls |
| `turf` | the low cover close by, in the ground's own colours |
| `ground` | this planet's living ground within some thirty metres, baked beside the page: see [The ground up close](#the-ground-up-close) |
| `litter` | fallen leaves of the commonest tree, baked into the ground under the crowns (some trees have none to drop) |
| `effects` | spores, embers, scent and drips from the plants nearest to you |
| `shells` | shells along the shores, where the liquid is one that shells could live by |
| `loose` | stones of the world's own rock and what the ground sheds (twigs, bones, shells), within ten metres |
| `door` | a doorway tree on a trail. `world.on('door', seed => ...)` tells you when somebody walks through, and which world it leads to |

Rain darkens and polishes the plants and the ground, snow settles on what faces up, and both wear off again.

Plants are grown and grounds are baked in two workers, `src/world/worker.js`. A bundler that knows `new URL('...', import.meta.url)` finds it by itself; else say where it is with `worker: '/my/worker.js'`, or `worker: false` to do everything on the page.

## The plan

Under the drawn world is plain data without three.js, the same on every machine. A server can ask it where the ground is.

```js
import { createWorldPlan } from 'astrobotanyjs'
const plan = createWorldPlan({ seed: 12, size: 1024 })   // planet: a name from PLANETS or a planet of your own

plan.height(x, z)        plan.normal(x, z)      plan.slope(x, z)
plan.moisture(x, z)      plan.temperature(x, z) plan.biome(x, z)       // one of WORLD_BIOMES
plan.water(x, z)         // height of the liquid's surface there, or null
plan.trail(x, z)         // 0..1, how trodden
plan.gather(x, z)        // 0..1, how much small things gather there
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
3. Where a river comes down fast it drops in one go: `plan.falls` has every waterfall.
4. The arrival is chosen by looking round from ninety places, as wide as an upright phone sees: ground at your feet, a gleam of water that does not fill the picture, land behind land. The first landmark is set to fill a good third of that view, a great tree stands to its other side, plants grow on both sides of your feet, and the first trail leads to the landmark. Two more trails take the easiest way to others; `plan.door` stands on one of them.

### Never Earth

Four things say "Earth" at a glance: a blue sky, white clouds, green ground, blue water. `earthly(plan.climate)` says which of them a world has. Every world keeps at most one of the four, and its first view holds something our sky never could, `plan.omen`: a ringed or broken moon, two moons that touch, a dying star close by, a ring from side to side, or a reef of islands. Leaves that would be green get another pigment, and `plan.why` says so. Only `planet: 'Second Earth'` looks like ours, and a seed never draws it.

What covers the ground is not grass either: pins, loops, cups, curls, plates or forks, one kind to a world.

### Who lives where

Plants are cast by their outline. `alienOf(family)` is 3 when nobody could put an Earth name to the grey shape, 2 when it is strange but leans on something we know, 1 for kin of an Earth plant. Only 2 and 3 stand anywhere near you; on planets that are written to have kin of Earth's plants, those fill the far woods. The scores are in `src/world/alien.js`.

Each world has a cast: tall trees, a tree for dry slopes, a shrub of the shade, one of the edges, a pioneer, herbs of the clearings and of the forest floor, shore plants, stones. `plan.species[i].why` says what each one does.

- **Light**: the understorey asks how much light the trees above really leave.
- **Water, slope, shore**: a niche says how much of each a kind bears.
- **Succession**: a slow noise says how long ago a place was cleared. Old stands close; young ones hold pioneers and small trees; clearings belong to herbs and grass.
- **Neighbours**: a place gives way to a stronger one whose crown it would stand in, so spacing follows size. Each kind keeps to drifts of its own.

### Where small things gather

Nothing small is sprinkled evenly. `plan.gather(x, z)` is high in the lee of stones, between the roots of trees, along wet edges and on hummocks in between, and 0 on trails. Herbs, turf, pebbles and the green of the ground all ask it, so they thicken in the same places and leave bare ground between. The first view is staged the same way: clusters of a stone, a shrub and two kinds of herb, near on one side, further on the other, with the way ahead open.

## The ground up close

Within thirty metres the land shows up to five baked grounds of the planet's set ([GROUND.md](GROUND.md)): `flat`, `slope` on rock, `low` on beaches and wet places, `patch` where it is green, and fallen leaves. Where two meet, the higher lumps of each win, so the edge follows the stones. Their colours are taken as a share of their own mean, evened out so that no ground is a black hole or a blank (`src/ground/tone.js`), and laid on the world's colours. Wet ground gives back the sky. Each brings its own relief, shine and crevices; within sixteen metres small things shade what lies behind them, and within eleven a finer grain comes in.

A picture of the forty metres round you says how dark it is under each plant, stone and landmark, and the land darkens there; plants and landmarks darken towards their feet as well.

Plants set at your feet have a finer mesh (4,200 to 6,500 triangles) within seven to nine metres, and the triangle budget is taken from plants further off first.

## Into an engine

```js
import { exportWorldGLB, exportWorldKit, heightsOf, heightPNG, heightRAW, splatOf, placements } from 'astrobotanyjs'
exportWorldGLB(plan, { x, z, metres: 128, step: 2, triangles: 800 })   // land, liquid, landmarks and plants, as bytes
exportWorldKit(plan)   // a ZIP (world.download() makes the same beside the page): height.png (16 bit), height.raw, splat.png, extra.png, placements.json, world.json, world.glb
```

- GLB: plants of one species share one mesh. `instancing: 'nodes'` (default) writes a node for each plant, which every program reads; `'gpu'` writes `EXT_mesh_gpu_instancing`, which is far lighter but not known everywhere.
- Low plants are most of a square's weight, so the kit's `world.glb` leaves them out (`glb: { layers: [0, 1, 2, 3] }` puts them in), as `placements.json` does.
- What a GLB cannot hold: the ground's fine pattern (it gets one colour per point), waves, clouds and weather, and the plants' movement. Glowing plants get an even, weak light. For plants with all their movement, export the species with `exportGLB` and place them by `placements.json`.
- `height = lowest + value / 65535 * (highest - lowest)`, both in `world.json`.

## Plugging in

- `createWorld({ ground })`: maps from the ground library, `{ flat, slope, low, patch }`, take the place of the plain soil, rock and shore.
- `plan.climate.liquid.id` names the liquid as the liquid library does.
- `world.on('plant', (mesh, species, kind) => ...)` hands over every species as it is made: `kind.data` is its mesh data, `mesh` the copies drawn close by (its instances are the attributes `stand`, place and size, and `spin`, a quaternion), `world.on('grown', (species, left) => ...)` says how the growing goes.
- `rootNetwork(plants, plan)` and forest colliders can use the plan as their terrain.

## What it costs

`quality` is `'low'`, `'medium'`, `'high'` or your own numbers (`WORLD_QUALITY`). Drawn from the arrival with every plant grown, over a handful of seeds, with software drawing:

| Quality | Triangles drawn | Draws |
| --- | --- | --- |
| `low` (what a phone starts with), upright, ten worlds | 138,000 to 295,000 | 63 to 109 |

The baked grounds take 14 MB of texture memory (five of 512 x 512, colour and relief) at every quality, the picture of what stands near you a quarter of a megabyte.

`budget` in `WORLD_QUALITY` is the most triangles all plants together may have (190,000, 480,000 and 1.4 million). Over it, the plants that show least for what they cost are drawn lighter first.

The first picture needs the plan (0.2 to 0.5 s of processor time on one server core) and then under 0.05 s for the land round you; the rest of the land, the plants and the ground follow while you look. Walking costs the page about 6 ms of script a frame there. A phone's frame rate has not been measured here, so the page measures itself: a [governor](GAMES.md#hold-the-frame-rate) gives up quality a step at a time and asks for it back. `world.tune(step)` takes its steps: `shadows`, `turf`, `plants`, `reach`, `ground` and `effects`, 0 to 1. Add `?stats` to [the page](../examples/world.html) for the numbers, `?step=6` to see the lowest.

`node tools/world-shots.mjs` takes pictures of worlds and walks one with the thumb stick; it needs Chrome but no graphics card.
