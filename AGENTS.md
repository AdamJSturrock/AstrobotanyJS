# AstrobotanyJS: a guide for AI coding agents

Short and tested: `npm run pack-check` installs the package somewhere empty and runs every JavaScript block below. Every function and option is in [docs/API.md](docs/API.md), advice on many or light plants in [docs/GAMES.md](docs/GAMES.md), file formats in [docs/EXPORT.md](docs/EXPORT.md), and everything else in [docs/README.md](docs/README.md).

## What it is

<<<<<<< HEAD
A library that grows alien plants from a seed for three.js. No models, textures or animation clips: a genome (small JSON) goes in, a mesh comes out, and the graphics card moves it. More than 900 families, each with endless species. Plain JavaScript modules, no build step. Units are metres, +Y is up, a plant's foot is at 0.
=======
A library that grows alien plants from a seed for three.js. No models, textures or animation clips: a genome (small JSON) goes in, a mesh comes out, and the graphics card moves it. More than 900 families, each with endless species. Plain JavaScript modules, no build step. Units are metres, +Y is up, a plant's foot is at 0.
>>>>>>> main

| Import | Holds | Needs |
| --- | --- | --- |
| `astrobotanyjs` | Genomes, growing, planets, lookups: plain data | Nothing. Node, workers, browser |
| `astrobotanyjs/three/index` | Meshes, fields, detail levels, plus everything above | three.js |
| `astrobotanyjs/three/export` | GLB, FBX, OBJ, USDZ and more | three.js. Works in node |

## Install

```sh
npm install three@0.187.0 github:AdamJSturrock/AstrobotanyJS
```

It is not on npm. Add `#` and a commit to stay on one version.

## Show a plant

A whole page, no bundler. Serve the folder that holds `node_modules`. With a bundler, drop the import map and keep the script.

```html
<!doctype html>
<style>body { margin: 0 } canvas { display: block }</style>
<script type="importmap">{ "imports": {
  "three": "./node_modules/three/build/three.webgpu.js",
  "three/webgpu": "./node_modules/three/build/three.webgpu.js",
  "three/tsl": "./node_modules/three/build/three.tsl.js",
  "three/addons/": "./node_modules/three/examples/jsm/",
  "astrobotanyjs/three/index": "./node_modules/astrobotanyjs/src/three/index.js"
} }</script>
<script type="module">
import * as THREE from 'three/webgpu'
import { createPlant } from 'astrobotanyjs/three/index'

const renderer = new THREE.WebGPURenderer({ antialias: true })
await renderer.init()
renderer.setSize(innerWidth, innerHeight)
document.body.append(renderer.domElement)

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200)
const sun = new THREE.DirectionalLight('#fff', 3)
sun.position.set(4, 8, 6)
scene.add(sun, new THREE.HemisphereLight('#bcd', '#432', 1.5))

const plant = createPlant({ family: 'netwood', seed: 25 }, { detail: 0.5 })
scene.add(plant)
const tall = plant.userData.plant.height
camera.position.set(0, tall * 0.6, tall * 2)
camera.lookAt(0, tall * 0.5, 0)

renderer.setAnimationLoop(() => renderer.render(scene, camera))   // the plant moves by itself
</script>
```

The blocks below use the same `scene`, `camera` and `renderer`.

## A species that belongs to a planet

```js
import { createPlant, PLANETS, speciesOf, worldOf } from 'astrobotanyjs/three/index'

const world = worldOf(PLANETS['Ice moon'])   // names: Object.keys(PLANETS)
const genome = speciesOf(world, 7)           // any whole number is a species
scene.add(createPlant(genome, { detail: 0.5 }))
console.log(genome.name.common, genome.family)
```

## Many plants

Copies of one species, one draw call:

```js
import * as THREE from 'three/webgpu'
import { createField } from 'astrobotanyjs/three/index'

const spots = Array.from({ length: 200 }, (_, i) => new THREE.Matrix4().makeTranslation((i % 20) * 3, 0, Math.floor(i / 20) * 3))
scene.add(createField({ family: 'glassgrass', seed: 2 }, spots, { detail: 0.2 }))
```

A whole world's plants, by the million (WebGPU only):

```js
import { fieldSpecies, ladder, PLANETS, plantField, worldOf } from 'astrobotanyjs/three/index'

const { tall } = fieldSpecies(worldOf(PLANETS['Red dwarf jungle']))
const species = tall.map(s => ({ share: s.share, ladders: s.variants.map(g => ladder(g)) }))   // takes a few seconds
const field = plantField(renderer, { species, cells: [1024, 1024], spacing: 8 })
scene.add(field.group)
renderer.setAnimationLoop(() => { field.update(camera); renderer.render(scene, camera) })
```

## Export a GLB from node

```js
import { writeFileSync } from 'node:fs'
import { exportGLB } from 'astrobotanyjs/three/export'

const blob = await exportGLB({ family: 'skybell', seed: 3 }, { detail: 0.2 })   // moves, as morph targets
writeFileSync('skybell.glb', Buffer.from(await blob.arrayBuffer()))

const rigged = await exportGLB({ family: 'netwood', seed: 25 }, { detail: 0.2, rig: true })   // bones and a Wind clip
writeFileSync('netwood.glb', Buffer.from(await rigged.arrayBuffer()))
```

## Find a family by its Earth cousin

```js
import { FAMILIES, familiesFor, GROUPS, searchEarth, tagsOf } from 'astrobotanyjs'

searchEarth('oak').families                                 // plain words, best first: ['oak', 'kinnorthernredoak', ...]
familiesFor('corals')                                       // every family of a group or subtype id
console.log([...GROUPS.keys()])                             // the groups: 'trees', 'flowers', 'fungi', ...
console.log(GROUPS.get('trees').subtypes.map(s => s.id))    // what a group divides into
tagsOf('netwood')                                           // the other way: ['banyans-figs', 'sea-fans-whips']
FAMILIES.get('netwood').about                               // what a family looks like, in words
```

## Turn a Studio link into a plant

The [Studio](https://adamjsturrock.github.io/AstrobotanyJS/)'s **Copy link** puts the whole genome after `#g=`, as URL-safe base64 of JSON.

```js
import { createPlant } from 'astrobotanyjs/three/index'

const fromLink = link => {
  const g = new URLSearchParams(new URL(link).hash.slice(1)).get('g').replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(g), c => c.charCodeAt(0))))
}
const genome = fromLink('https://adamjsturrock.github.io/AstrobotanyJS/#g=eyJmYW1pbHkiOiJuZXR3b29kIiwic2VlZCI6MjUsImhlaWdodCI6MTJ9')
scene.add(createPlant(genome, { detail: 0.5 }))   // { family: 'netwood', seed: 25, height: 12 }
```

## Common mistakes

- **Using `WebGLRenderer`.** Plants need `WebGPURenderer`. It falls back to WebGL 2 by itself where there is no WebGPU. `plantField` alone does not: check `renderer.backend.isWebGPUBackend` and use `createField` or `plantWorld` otherwise.
- **Importing `astrobotanyjs/three`.** It is `astrobotanyjs/three/index`.
- **Importing `src/three/plant.js` on its own.** The families are then missing and you get "Unknown family". Use the entry points in the table.
- **Giving `speciesOf` a planet's name.** `speciesOf('Ice moon', 7)` does not complain, and grows a plant of no world. Pass `PLANETS['Ice moon']`, or `worldOf` of it.
- **Guessing family ids.** They are single lower-case words (`netwood`, `skybell`). Look them up in `FAMILIES`; an unknown one throws.
- **Leaving `detail` at 1.** That is for close-ups and can be 100,000 triangles. Use 0.5 in a game, 0.2 in numbers, `createLOD` when the distance changes.
- **Hundreds of `createPlant` calls.** One species many times is `createField`.
- **Growing in the middle of a frame.** It can take half a second. Call `grow(genome, { detail })` in a worker and pass the result to `createPlant`: it is plain typed arrays, so `postMessage` carries it.
- **Changing or disposing `plant.material`.** Every plant shares the same materials. Dispose only `plant.geometry`. Wind, glow, season and age are uniforms on `world`, and also shared.
- **A scene with no lights, or adding your own animation.** Plants are lit like any mesh, and already move.

## Working in this repository

[docs/CONTRACTS.md](docs/CONTRACTS.md) is how plants are built, [docs/ADD-A-FAMILY.md](docs/ADD-A-FAMILY.md) and [CONTRIBUTING.md](CONTRIBUTING.md) how to add a family, [docs/DEV.md](docs/DEV.md) how to test. `npm test` takes over ten minutes on two cores, so run the files you touched: `node --test test/field.test.mjs`. `node tools/sheet.mjs --family netwood --seeds 1-8 --out out/a.png` draws plants without a browser: look at the picture. The same genome must keep growing the same plant, because shared links depend on it.

## Licence

MIT. The plants you make may be used in free and commercial projects; put the MIT licence with any plant files you pass on. Keep [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md) with any copy of the code: parts of it come from ProcThreeTree, also MIT.
