# The kitchen

[← README](../README.md) · [All docs](README.md)

![Twelve dishes made of alien fruit, noodles, roots and leaves](media/kitchen.jpg)

Dishes made of what the plants here bear. A seed picks the dish, the ingredients and the colours. The fruit, roots and nuts are real cuts of what [the plants bear](HARVEST.md); doughs, rice, noodles, leaves and thin fillets are made by hand in the plant's colours. All is served on a [living vessel](VESSELS.md).

**[Open the kitchen](https://adamjsturrock.github.io/AstrobotanyJS/kitchen/)**: cook another, choose a dish, tap any part to see which plant gave it, watch it made step by step.

```js
import 'astrobotanyjs'
import { dishCode, DISHES, growDish, resolveDish } from 'astrobotanyjs/kitchen/index'

const recipe = resolveDish({ seed: 12, form: 'noodles' }) // plain JSON: name, menu, vessel, slots, scheme
const mesh = growDish(recipe, { detail: 0.6 })            // mesh data like grow()'s, with mesh.parts
```

In three.js:

```js
import { createDish, dishLight, liveDish } from 'astrobotanyjs/three/kitchen'

const dish = createDish(mesh)                             // a group, one child a part, in metres
dish.scale.setScalar(10); scene.add(dish)
const lights = dishLight(scene, renderer, mesh.scheme)    // lamps, table and a blurred kitchen behind; lights.dispose() takes them away
renderer.setAnimationLoop(t => { liveDish(dish, t / 1000); renderer.render(scene, camera) }) // lids open, cakes turn, soup hangs
```

## Asking for a dish

| Option | What it does |
| --- | --- |
| `seed` | The same seed gives the same dish. |
| `form` | Which dish: a key of `DISHES`, such as `noodles`, `heart` or `boat`. |
| `course` | `starter`, `main`, `side`, `dessert` and so on, when you do not name a form. |
| `cuisine` | Whose kitchen it is: a key of `CUISINES` (`tide`, `ember`, `meadow`, `forest`, `night`, `far`). What grows there goes in. |
| `from` | Item ids that must go in, such as `['bloodmango/fruit/7']`. Each goes where it suits. |
| `cut` | Slices of the first of them, as [the slow knife](KNIFE.md) tells it: `'y.9876.8182.6488'`. They are on the plate just as they were cut. |
| `vessel` | The id of a vessel to serve it on. |
| `scheme` | 0 to 7: the planned colours, `SCHEMES[n]`. |

## A link that keeps a dish

A seed picks from the plants there are, so the same seed can give other ingredients when plants are added. `dishCode(mesh.dish)` writes down what was chosen: every ingredient, the vessel, its shape and the light. `resolveDish(code)` gives the dish back.

```js
const code = dishCode(mesh.dish) // '1~stack~40~4~bark.2.bone~~bun.sawgrass.147~slab.fanwood.27~...'
location.href = `kitchen/?d=${code}` // the page opens it; its Share button makes this link
```

## A file for Blender or an engine

```js
import { dishGLB } from 'astrobotanyjs/three/kitchen-glb'

const { blob, triangles, name } = await dishGLB(mesh)
```

One GLB in metres with the plate, a named node for every part, and colours in the vertices. It stands still: movement, steam and the depth of the broth stay on the page. At the page's detail a file is about 1 to 8 MB.

## On a phone

Grow at `detail: 0.4`. Under 0.5, small pieces lose the points a phone cannot show: 40,000 to 270,000 triangles a dish. `dishLight` hangs one lamp unless you ask for more, with a soft shadow made in the shader. `lights.lazy()` draws shadows only when you call `lights.refresh()`; the page does that every third frame. `lights.stand(reach, away)` fits table and room to a wide dish.

## What comes back

- `mesh.parts`: one entry a part, in the order a cook works: `{ id, name, slot, item, step, from, to }`. `item` is the pantry id, `from` and `to` are its vertices.
- `dishParts(mesh)`: the parts as meshes of their own.
- `mesh.vesselData`: the vessel on its own, `mesh.vapour`: where it steams, `mesh.pools`: where broth stands.

`src/kitchen/worker.js` cooks off the main thread. The page's own worker, `examples/kitchen/cook.js`, does the same but fetches only the plants of the dish on the built site. A dish takes about one to seven seconds of work, by its form and detail.

A part with `move` turns, floats or opens on a hinge; `liveDish(dish, seconds)` plays it.

`dishLight` takes `{ lamps: 1 to 5 }`: more lamps make softer shadows, and each draws the dish once more. Items marked `safe: 'never'` are not cooked.

## Limits

- Steam and the look into the broth are drawn in three.js. A mesh from `growDish()` alone has a plain broth and no steam.
- Pieces rest on a height map of what is below them, so a piece can touch the next one a little.
