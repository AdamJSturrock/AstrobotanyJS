# API

[← README](../README.md) · [All docs](README.md)

Every function AstrobotanyJS exports, with its options and a one-line example. Units are metres, seconds and radians, +Y is up, and a plant's foot stands at the origin.

There are three ways in:

| Import | What it holds | Needs |
| --- | --- | --- |
| `astrobotanyjs` (`src/index.js`) | Genomes, growing, motion, planets. Plain data and typed arrays | Nothing: runs in node, workers and the browser |
| `astrobotanyjs/three/index` (`src/three/index.js`) | Meshes, materials, fields, LOD, forests, plus everything above | three.js and its `WebGPURenderer` |
| `astrobotanyjs/three/export` (`src/three/export.js`) | GLB, glTF and USDZ downloads | three.js. Kept apart so three's exporters load only when you export |

The package is not on npm yet: install it with `npm install three@0.187.0 github:AdamJSturrock/AstrobotanyJS`. [AGENTS.md](../AGENTS.md) has a whole page that works without a bundler, with its import map.

- [Species](#species): `resolve`, `evolve`, `vary`, `cross`, `genesOf`, `FAMILIES`, `HABITATS`, `defineFamily`, `SKINS`, `PARTS`, `PALETTES`, `inventPalette`
- [Elements](#elements): `matterFrom`, `infuse`, `ELEMENTS`, `elementOf`, `loreOf`, `reactionOf`, `bakeMatter`, `traceElements`, `infuseFrom`, `plainOf`
- [Growing](#growing): `grow`, `lighten`, `stock`
- [Sawing](#sawing): `sawPlant`, `fallMatrix`, `trimLeaves`, `WOODS`, `HEARTS`
- [Climbing](#climbing): `climb`, `climbSurface`, `barkOf`, `CLIMBERS`, and for three.js `climbOn`, `surfaceOf`, `forgetSurface`
- [Motion](#motion): `pose`, `life`, `sway`, `wander`, `carry`, `season`, `AIR`, `WATER`, `CALM`, `SEASONS`
- [Planets](#planets): `worldOf`, `speciesOf`, `softSpeciesOf`, `softFor`, `randomPlanet`, `pigmentsOf`, `PLANETS`, `PIGMENTS`, `biomesOf`, `biomeAt`, `biomeMix`, `speciesIn`, `sceneOf`, `planetGroups`
- [Plants from words](#plants-from-words): `describe`, `readDescription`, `describeWords`
- [Breeding](#breeding): `createLineage`, `verifyLineage`, `rarityOf`, `BREED_TRAITS`, `TIERS`
- [Voices](#voices): `voiceOf`, `renderCall`, `scaleOf`, `createConductor`, `renderChorus`, and for the browser `createChorus`
- [Plants in three.js](#plants-in-threejs): `createPlant`, `createField`, `setAge`, `toGeometry`, `plantMaterial`, `plantMaterials`
- [Fine surfaces](#fine-surfaces): `SURFACES`, `SURFACE_NAMES`, `suitOf`, `fineSurfaceOf`, `surfaceFrames`, `tileOf`, `bakeSurface`, and for three.js `world.fine`, `FINE`, `surfacesReady`, `surfaceNodes`, `lookOf`
- [Seeds](#seeds): `seedOf`, `growSeed`, `poseSeed`, `germinate`, `youngOf`, `youngAt`, `handover`, `seedCode`, `readSeed`, `seedBody`, `seedOdds`, `SEED_BODIES`, and for three.js `createSeed`, `createSeedScatter`, `createGermination`
- [The shared world](#the-shared-world): `world`, `clock`, `setSeason`, `step`, `stepGlow`, `VIEWS`
- [Effects](#effects): `createEffects`, `EFFECT_LEVELS`, `releaseOf`, `emittersOf`, `emittersAt`, `SITE_IDS`, `createReleases`, `envOf`, `levelOf`, `STILL`, `RELEASE_KINDS`, `releaseUnit`
- [Play](#play): `createPlay`, `traitsOf`, `harvestOf`, `organIndex`, `RARITY`, `TRAITS`, and for three.js `playLayer`
- [Burn, freeze, infect](#burn-freeze-infect): `afflict`, `createAffliction`, `createOutbreak`, `susceptible`, `AFFLICTIONS`, `AFFLICTION_STRAINS`, and for three.js `createAfflictions`
- [Level of detail](#level-of-detail): `createLOD`, `PlantLOD`, `LEVELS`
- [Card plants](#card-plants): `cardPlant`, `whyNotCards`, `CARDS`, `createCards`, `createCardField`
- [Impostors](#impostors): `bakeImpostor`, `createImpostorField`, `createImpostor`, `whyNotImpostor`
- [The governor](#the-governor): `createGovernor`, `GOVERNOR_STEPS`, `sharperSteps`, `governorLine`, `showStats`, `surviveLoss`, `createWarm`
- [Forests](#forests): `plantWorld`, `layoutWorld`, `layerOf`
- [Forest colliders](#forest-colliders): `forestColliders`, `createForestColliders`, `fieldColliders`, `capsulesOf`
- [Fields](#fields): `ladder`, `fieldSpecies`, `simplify`, `hull`, `plantField`, `farMaterial`
- [Grove](#grove): `createGrove`, `suitsMeshlets`
- [Features](#features): `FEATURES`, `addFeature`, `packFeatures`, `readFeatures`, `estimateExport`, and `hook` for what goes into files
- [Ground and roots](#ground-and-roots): `groundOf`, `groundSet`, `bakeGround`, `groundZip`, `layGround`, `looseThings`, `groundStains`, `rootNetwork`, `groundMask`, and for three.js `groundMaterial`, `createLoose`, `createRoots`, `groundFor`, and for footprints `createPress`, `createCrumbs`, `pressWhere`, `createPressField`
- [Downloads](#downloads): `exportGLB`, `exportGLTF`, `exportUSDZ`, `bakeLoop`

## Species

A **genome** is small JSON: `{ family, seed, height, form, stem, cover, tip, growth, roots, skin, palette, hue, genes, name, world? }`. Anything you leave out is drawn from the seed, so `{ seed: 7 }` is a whole species and the same input always gives the same plant.

### `resolve(partial) -> genome`

Fills in everything missing from `partial`. Unknown family names throw, listing the known ones.

```js
const genome = resolve({ family: 'netwood', seed: 25, genes: { arms: 6 } })
```

### `evolve(genome, seed, keep = []) -> genome`

A new species of the same family that keeps the groups named in `keep`: `'structure'` (form, stem, height), `'crowns'` (tip), `'cover'`, `'pigment'` (palette, hue), `'skin'` (markings), `'growth'` (second growth, roots), `'temper'` (life, light and movement genes). Everything else comes from `seed`.

```js
const cousin = evolve(genome, 99, ['structure', 'pigment'])
```

### `vary(genome, seed, amount = 0.35) -> genome`

The same species with its numbers nudged: every gene the family sets moves by up to `amount` of its range, and the hue shifts a little.

```js
const sibling = vary(genome, 3, 0.15)
```

### `cross(a, b, seed) -> genome`

Breeds two species: each part comes from one parent, numbers blend, and the result stays inside what the child's family can grow.

```js
const child = cross(resolve({ seed: 1 }), resolve({ seed: 2 }), 5)
```

### `genesOf(family) -> { [gene]: { min, max, low, high, default, set, label, group } }`

The genes a family uses. `min`/`max` is the family's own range, `low`/`high` the widest any plant may take, `set` whether the family pins it, `group` one of `shape`, `tips`, `cover`, `growth`, `roots`, `life`, `light`, `move`.

```js
genesOf(FAMILIES.get('netwood')).arms   // { min: 3, max: 5, low: 1, high: 14, default: 4, ... }
```

Temperament is genes too (group `life`, `light`, `move`): `breath`, `beat`, `tempo`, `restless`, `shy`, `throb`, `wave`, `run`, `dots`, `ring`, `spark`, `signal`, `train`, `sharp`, `veins`, `hover`, `roam`, `roll`, `spin`. Their meanings are written above `CALM` in `src/motion.js`.

### `FAMILIES`, `HABITATS`, `defineFamily(definition)`

`FAMILIES` is a `Map` from id to family definition; `HABITATS` maps habitat ids to names. `defineFamily` registers a family; [CONTRACTS.md](CONTRACTS.md) describes the parts and rules, and the fields are listed above `defineFamily` in `src/families/registry.js`.

```js
for (const [id, f] of FAMILIES) console.log(id, f.name, HABITATS[f.habitat])
```

### Rocks and minerals, `footprintOf(meshData, { sides = 24, low = 0.12 })`

The families of habitat `stone` are rocks: grow, place, scatter and age them like any plant. They share the dials `gemSize`, `gemCount`, `clarity`, `metal`, `weather`, `coat` (below 0 frost, above 0 moss, bare in between) and `seams` (light in the cracks), as far as each kind has them. A bare seed or a world never draws one: ask by name.

Every family of stone grows in seven or eight habits: a swordspar is one great blade, a fan, a ball, two crossed, a curtain, a wreck, a heap of jackstraws or the sheaf it was first drawn as. The seed deals them out in turn (`turns: true` in the family, so neighbouring seeds never share one), and `form` asks for one by name: `grow({ family: 'swordspar', seed: 7, form: 'ball' })`. `Object.keys(FAMILIES.get('swordspar').form)` lists them; `'single'` is the first one, and what the poster seed shows. The seed also draws what the crystals are made of (clear, milky, smoky, frosted, pearly, waxy, dull, metal, glowing, zoned, banded, with inclusions, coated, opal, inky), how stout and how many they are, their age (fresh, worn, chipped, half buried) and one of the `MINERALS` palettes. `node tools/variety.mjs --families swordspar --out out/swordspar.png` puts eight seeds side by side, in colour and as grey outlines, with a number for how far apart the outlines are.

**Crystals you see into.** In a scene `createPlant` draws the crystals of a stone with an inside: the eye's ray is bent at the facet, runs through veils, needles, bubbles and the crystal's own younger selves, and comes back off the facets behind. The host rock wears a stone recipe of [Fine surfaces](SURFACES.md), and bare metal mirrors a bright room. It is one opaque draw with no second pass, on WebGPU and WebGL2. `features: { gems: false }` gives the plain materials; fields, cards and sawn stones use those too. Exported files get the look worked into their colours (`stoneInk(meshData)` in `src/gem.js`): facets, growth bands, worn edges and the grain of the rock.

`footprintOf` says what a stone covers on the ground, for roots, paths and spacing: `{ r, h, reach }` in metres of the plant's own space, `reach[i]` how far it goes at bearing `i / sides * 2 * Math.PI` (`Math.atan2(z, x)`).

```js
const rock = grow({ family: 'geodeheart', seed: 101, genes: { seams: 1, coat: -0.9 } }, { detail: 0.5 })
console.log(footprintOf(rock).r)
```

### Shells, `shellScatter(kind, { seed, size = 0.06 })`, `tideLine(options)`

The families of habitat `shell` are empty sea shells: horns, fans, chambers, tusks, tests. Grow, place and scatter them like any plant. They share the dials `whorls`, `flare` (the lip), `spines`, `ribs`, `openness`, `nacre` and `glow`, as far as each kind has them. Their light runs along the spiral; nothing sways, except the upper half of `shfan` and the garden in `shtidebowl`. A bare seed or a world never draws one: ask by name.

Seeds of one kind differ in form, not only in colour: each kind has 6 to 8 habits (tall, squat, uncoiled, a pair, a heap, a colony on a rock, a mother with young, sawn open, broken, rolled by the sea, overgrown), and neighbouring seeds never share one. Two dials choose instead: `habit` (0 the seed's own, n the nth; their names are in `FAMILIES.get(id).build.habits`) and `stuff`, what it is made of (0 its own, 1 chalk, 2 matte, 3 glaze, 4 pearl, 5 metal, 6 lit, 7 glass).

```js
scene.add(createPlant({ family: 'shconch', seed: 103, genes: { habit: 5, stuff: 4 } })) // sawn open, in pearl
```

```js
scene.add(createPlant({ family: 'shnautilus', seed: 104, genes: { glow: 1, nacre: 0.9 } }))
```

`shellScatter` gives mesh data of a small light shell of the same kind and colours, under 400 triangles, `size` metres along its largest side. `kind` is a family id or a genome. `tideLine({ seed, length = 20, width = 1.6, count = 300, kinds, size = [0.5, 1.6], height(x, z) })` says where the last tide left them: a wandering line along x, in drifts, larger ones towards +z (the sea). It returns `[{ kind, matrices }]`, each matrix 16 numbers for `Matrix4.fromArray`; `size` multiplies the scatter shell's own size.

```js
for (const { kind, matrices } of tideLine({ seed: 4, length: 30, height: (x, z) => -0.1 * z }))
  scene.add(createField(shellScatter(kind), matrices.map(m => new THREE.Matrix4().fromArray(m))))
```

### `SKINS`, `PARTS`, `PALETTES`, `inventPalette(rng)`

`SKINS`: the markings (`plain`, `mottled`, `banded`, `spotted`, `marbled`) with their weights. `PARTS`: which genome fields each `evolve` group holds. `PALETTES`: named palettes of ten hex colours (`base`, `stem`, `top`, `disc`, `throat`, `rim`, `tip`, `thread`, `glow`, `glow2`). `inventPalette` makes a new one from an `Rng` (`src/core/rng.js`).

```js
import { Rng } from 'astrobotanyjs/core/rng'
const genome = resolve({ seed: 4, palette: inventPalette(new Rng('mine')) })
```

## Twins of Earth plants

`const { twinOf, suggestEarth, cousinsOf, earthPlants } = await loadTwins()`

The table of Earth names is about 60 KB zipped, so it is fetched when asked for. In node or a bundle you can also `import` it from `src/twins/index.js`. How it decides is in [EARTH.md](EARTH.md#twins-any-earth-plant-by-name).

### `twinOf(name, { seed = 0, star = 0 }) -> { genome, name, family, familyName, earth, why, confidence, how } | null`

The alien twin of an Earth plant, by common or botanical name. The same name always gives the same twin; `seed` gives another individual of it, `star` (kelvin, 2,500 to 12,000) the colour of leaves under that sun. `why` says in plain words what was matched and what was changed. `how` is `exact`, `latin`, `genus`, `word`, `spelling` or `guess`, and `confidence` runs 0..1: treat a `guess` as one. `earth` is `{ name, latin, kind, height, like, asked }`; `like` names the plant that stood in when yours is not in the table. An empty name gives `null`.

```js
const { twinOf } = await loadTwins()
const { genome, why } = twinOf('English oak')
scene.add(createPlant(genome))
```

### `suggestEarth(text, n = 8)`, `cousinsOf(name, n = 8)`, `earthPlants()`

Earth names for a search box, best first; plants of the same genus, then of the same family of ours; and everything the table knows. Each is a list of `{ name, latin }`.

## Elements

An alien periodic table of 128 elements and 32 exotic matters, a generator that mixes them into any number of matters, and a way to put a matter into any plant, stone, fruit or seed. No three.js. Try it on [examples/elements.html](../examples/elements.html).

The table has its own logic, so a neighbour can be guessed. The **column** (16 of them) says how a matter bonds and shines, and gives the names their ending: every `-ix` is a spark. The **row** (`ROWS`) says how strange it is, from Plain to Unthinkable. Weight rises to the third row and falls after it; the sixth row falls upwards, the seventh weighs nothing, the eighth far too much. Two columns that add up to seventeen lock together into a compound.

### `ELEMENTS`, `EXOTICS`, `COLUMNS`, `ROWS`, `elementOf(name | symbol | number)`, `elementAt(column, row)`, `loreOf(element)`

An element is plain data: `{ number, symbol, name, column, family, col, row, state, structure, surface, melts, boils, weight, hard, rarity, mirror }`. `loreOf` gives its words: `{ say, does, found, kind }`.

`EXOTICS` hang below the table, numbers 129 to 160: dark matter, antimatter, a time crystal, solid light, a wormhole thread and others. They are not made of atoms, so they have no column. Each has a `kind` in plain words and a `rule` of its own, `{ light, weight, time, near }`. Everything below takes them like any element, and in a plant each does something no element does: it bends the shape, turns the light or copies the plant (`src/parts/exotic-acts.js`).

```js
elementOf('Cindar').family        // 'Emberites'
loreOf('Ci').does                 // what it does to a plant
```

### `matterFrom(what) -> matter`

`what` is an element, a mix, or a bare seed. The same recipe always gives the same matter, as plain JSON: `name`, `formula`, `kind` (element, isotope, variety, solid solution, alloy, marble, compound, breccia or wonder), `state`, `color`, `surface`, `structure`, `light`, `habit`, `cut`, `physics` (`melts`, `boils`, `weight`, `hard`, `flow`, `hz`, `charge`), `rarity` and a `palette` a genome can wear. Give `matter.recipe` back to get it again.

```js
matterFrom({ mix: { Cindar: 0.7, Fizzix: 0.3 }, purity: 0.9, temperature: 600 }).name
matterFrom({ mix: { Gildune: 1 }, isotope: 3 })   // the same metal, older, another colour
matterFrom(42)                                    // any seed is a matter of the first six rows
matterFrom({ any: 42 })                           // from everything, exotic matters too
```

### `reactionOf(a, b) -> { kind, heat, light, say }`

How two elements take to each other: `isotope`, `blend`, `lock`, `alloy`, `swirl`, `quarrel` or `wonder`, and a sentence about it.

### `bakeMatter(matter, { size = 512, cells = 3, relief = 1 }) -> maps`

Seamless PBR maps for any engine: `{ size, colour, normal, glow }` as RGBA8, and `roughness`, `height`, `occlusion`, `metal` with one byte a pixel. `encodePNG` turns one into a file.

### `infuse(genome, what, amount = 0.5) -> genome`

Puts a matter into a plant. At 0.2 it shows in the light, tips and rims; at 1 the plant is made of it and grows its crystals, wires, beads or flames. The genome gains one field, `infused: { mix, purity, amount, called, was }`; without it a plant is exactly what it was, and `amount` 0 gives the plain genome back. Infusing a plant again swaps the matter, it does not pile up. `plainOf(genome)` takes it out: the same plant as before, from a link or a saved file too (`was` keeps the few values that changed). In files it travels as part of the plant's shape and colours; the switch `element` adds its name, formula, physics and rule as data, and `{ element: { textures: 512 } }` its seamless maps. The result is ordinary mesh data, so it goes through every exporter.

```js
const g = infuse({ family: 'starbloom', seed: 5 }, 'Mellune', 0.6)
createPlant(g)
```

### `traceElements(planet)`, `infuseFrom(planet, genome, amount = 0.35)`

Which elements a planet's ground, star, weight and heat make common: `[{ element, share, why }]`. `infuseFrom` grows a plant as that ground would. `speciesOf({ ...planet, elements: true }, seed)` does it for a world's own species (or a number, for how much); left out, worlds are unchanged.

### Specimens

`elsample` shows any element: `grow({ family: 'elsample', seed: 40 })` is number 40, up to 160, and `infused: { mix: { Fx: 0.7, Hr: 0.3 } }` grows the second on the first. The hero pieces are `elbrilliant`, `elemerald`, `elmarquise`, `elrose`, `elstar`, `elwire`, `ellotus`, `elmirror`, `ellace`, `elvein`, `elriven`, `elblown`, `elneon`, `elplasma`, `elingots`, `eltwins`, `elshadow`, `elisotope`, `elopal`, `elwater`, `elneedle`, `elfrost`, `elbowl` and `eltree`; each can be infused with any matter. All are habitat `stone`, and grown only when asked for by name.

## Second editions

Some families have been drawn again, and the old drawing was plainly the poorer. They keep their id, their name and their first drawing: the new one grows unless a genome asks for the old with `edition: 1`, which grows the plant it always was, byte for byte.

```js
grow({ family: 'sporeplume', seed: 8 })               // the second drawing, with dials of its own
grow({ family: 'sporeplume', seed: 8, edition: 1 })   // the first
```

- `REMADE`: a Map of family id to what its second edition says differently. `REMADE.has(id)` tells whether there is one.
- `familyOf(genome)`: the family's definition in the edition the genome asks for. Use it in place of `FAMILIES.get(genome.family)` wherever the dials matter: `genesOf(familyOf(genome))`.
- `remake(id, { build, genes, ... })`: gives a family a second edition. It takes the keys of `defineFamily()`; `genes` takes the place of the old ones, everything else is laid over the first edition. `asked: true` leaves the first drawing in its place: the second grows only for a genome that says `edition: 2`.
- `EDITION.now`: 2, the edition of a genome that names none. Set it to 1 at the start of a program to keep every plant as it was first drawn.

`edition` stays in the genome through JSON, share links, seed codes, `evolve`, `vary` and `cross`. Hybrids and body plans still use first editions.

### Drawings that became families

Many new drawings turned out to be another plant, and no better or worse than the old one. Those are families of their own, with a name that says what they are, and the plant they were first drawn on grows under its own name as it always did.

```js
grow({ family: 'spiralrose', seed: 8 })               // the rose
grow({ family: 'screwsheet', seed: 8 })               // the sheet that winds round a line, first drawn on it
grow({ family: 'spiralrose', seed: 8, edition: 2 })   // a genome saved while the sheet stood in its place: the sheet, to the bit
```

- `apart(from, id, { name, nouns, habitat, echo, about, build, genes, ... })`: defines such a family. The same seed keeps the colours and the height it has in `from`, and no bare seed or world lands on it (`late`).
- `heirs()`: a Map of old id to the family that now grows what `edition: 2` of it grew. `resolve()` follows it, so the genome that comes back names the new family.
- `before`, one of the keys of `apart()`: the seed that shows the old plant best, where nobody had chosen one.
- `rootOf(id)`: the id a family's seeds are dealt under, its own or that of `from`.

`edition: 2` does nothing on a family that has only one drawing and no heir.

## Growing

### `grow(genome, { detail = 1, triangles = 0, build, saw, leaves, splinters, afflict }) -> mesh data`

Grows a plant: typed arrays, no three.js. `detail` scales every part: `1` for close-ups, `0.5` in a game, `0.2` for fields, `0.06` far away. Most plants grow in 10 to 300 ms. `build(ctx, mesh)` draws a body of your own in the species' colours, skin and temperament, in place of the family's (`climb` uses it).

```js
const d = grow({ family: 'skybell', seed: 3 }, { detail: 0.2 })
```

`triangles` sets about the most triangles the plant may have (0: no limit). A plant over it is made lighter by `lighten` below; a plant under it is not touched. For a game, prefer it to a low `detail`: `grow(genome, { detail: 1, triangles: 20000 })`.

The result:

| Field | What it is |
| --- | --- |
| `count`, `triangles` | Vertices and triangles |
| `position`, `normal` | `Float32Array`, xyz per vertex |
| `index` | Triangles: solid ones first (`solidCount` indices), then thin two-sided ones (`thinCount`), then clear glass (`glassCount`) |
| `ink` | `Uint8Array` rgba: colour stored as its square root, then occlusion |
| `glow` | `Uint8Array` rgba: colour of the plant's own light, then its strength |
| `skin` | `Uint8Array`: soft (light passes), gloss, pearl, and how far along its arm the vertex sits |
| `bind` | `Uint16Array`: flex, rhythm, reach and arm rhythm, what the motion reads |
| `root`, `ride`, `rise`, `box` | Packed pivots: what each part turns and swells about, and what it sits on (read with `pivot` and `rideOf` from `src/motion.js`) |
| `min`, `max`, `height`, `reach` | Bounds |
| `genome`, `water` | The resolved genome; whether it lives in a current |
| `lamp` | `{ p, color, power, spread }`: where its light comes from as one lamp, or `null` |
| `vein`, `body` | Colour of lit veins; `{ c, r, s }` middle, radius and private number of the whole plant |

### `lighten(meshData, triangles) -> mesh data`

The same plant with at most about that many triangles, from the mesh data of any family or hybrid. Small parts nobody sees go first. Then leaves, needles, beads and flowers thin out evenly, and those that stay are drawn larger from the same foot, so the crown keeps its area and outline. Then surfaces get simpler where it shows least. Colour, light and every motion attribute stay, so it sways, grows and glows like the full plant. It costs about as much time as growing the plant. No textures are involved.

```js
const full = grow(genome), near = lighten(full, 40000), mid = lighten(full, 12000), far = lighten(full, 4000)
```

It returns the same object if the plant is light enough already. It is a target, not a promise: a shape that cannot be cut further without falling apart (the lattice of a `spongecube`) stays above it.

### `stock`

The stock build steps, for a family's own `build(ctx, mesh)`: `stock.skeleton(ctx)`, then `stock.stem`, `stock.cover`, `stock.growth`, `stock.roots` and `stock.heads`, each `(ctx, mesh, skeleton)`.

```js
defineFamily({ id: 'mine', name: 'Mine', habitat: 'meadow', build(ctx, m) { const sk = stock.skeleton(ctx); stock.stem(ctx, m, sk); stock.heads(ctx, m, sk) } })
```

## Sawing

Any plant of any family can be sawn through. What stands above the cut goes, every stem that was cut gets a new end, and the end shows the wood of that species: rings, combs, mazes, nautilus chambers, citrus segments or agate round a well, a geode, a star, a pool of sap, a lotus or a coil, in the plant's own colours and always the same for the same seed. The ends are real relief, not textures, so they export, light and glow like the rest.

```js
import { createPlant, grow } from 'astrobotanyjs/three/index'
scene.add(createPlant({ family: 'maple', seed: 6 }, { saw: { share: 0.3, angle: 0.25 } }))                  // a stump
scene.add(createPlant({ family: 'maple', seed: 6 }, { saw: { height: 0.8, keep: 'both', regrow: 0.6 } }))   // the felled top beside it, and new shoots
```

### `sawPlant(meshData, options) -> mesh data`

The same on a finished plant, for a game that cuts what is already there; `grow(genome, { saw: options })` calls it. No three.js, the input is not changed, and a plant the saw misses comes back as it was. It takes about as long as growing the plant, so call it in a worker or at game detail.

| Option | |
| --- | --- |
| `height`, `share` | Where, in metres above the ground, or 0..1 of the way up (0.35) |
| `angle`, `turn` | How far the cut slants, in radians up to 1.2 (0), and which way the slanted face looks, from +z towards +x (0.45) |
| `keep` | `'stump'` (default), `'top'` or `'both'`. The top is laid on the ground, resting on its limbs |
| `lay` | `false` leaves the top in the air where it grew, for a game that lets it fall |
| `regrow` | 0..1: a glowing rim and young shoots from under it. Each species has fiddleheads, spears, fans or lanterns |
| `torn` | 0..1: snapped, with splinters, instead of a clean cut |
| `wood`, `heart` | Pin the anatomy to one of `WOODS`, `HEARTS` |
| `detail` | How fine the ends are, as in `grow` |

Leaves, flowers and fruit are never cut: they go with the stem that holds them, and so does a branch that hangs below the cut from above it. Rootless plants come apart where they float. The skeleton is cut as well, so bones and collision capsules follow.

The result carries `saw: { height, angle, turn, keep, cuts, bodies }`. `cuts` are the ends, `{ centre, normal, radius, side, body? }`, for sap, sparks and hit points. `bodies` are the separate pieces of the top, `{ matrix, fall, from, centre }`: `matrix` (16 numbers, column-major) takes a piece from where it grew to where it lies.

### `fallMatrix(body, t) -> 16 numbers`

The way from there to the ground, `t` 0..1: it hinges on the cut and gathers speed. For a top made with `lay: false`.

```js
const cut = { height: 0.8, angle: 0.2 }, stump = createPlant(sawPlant(data, cut)), off = sawPlant(data, { ...cut, keep: 'top', lay: false }), top = createPlant(off), [body] = off.saw.bodies
top.matrixAutoUpdate = false
function frame(t) { top.matrix.fromArray(fallMatrix(body, t)) }   // t from 0 to 1 over a second or two
```

### `trimLeaves(meshData, { from, to, share = false, soft = 0.35 }) -> mesh data`

Takes away the leaves, flowers, fruit and cover rooted below `from` or above `to`, in metres, or as shares of the height with `share: true`. Stems and roots stay. `soft` varies the edge a little so that it does not look clipped. `grow(genome, { leaves: { from: 0.4, share: true } })` does the same.

### `grow(genome, { splinters: true })`

A dead or relic plant (`stage` above about 0.7) snaps some of its branches. With `splinters` their ends show the species' wood, torn, and the mesh data carries `breaks: [{ centre, normal, radius }]`. Not every dead plant has a broken branch.

## Leaves

One engine draws every kind of leaf, a library names three hundred of them, and any plant can wear any of them. Nothing of this loads until you ask, and a genome without `leaf` grows exactly the plant it always did.

```js
import { grow, loadLeaves } from 'astrobotanyjs'
const L = await loadLeaves()                                           // once; then grow() knows the names, in this thread or worker
grow({ family: 'kinenglishoak', seed: 12, leaf: 'moonstera' })         // a leaf by name, in the plant's own colours
grow({ family: 'kinenglishoak', seed: 12, leaf: 'random' })            // drawn with the plant's seed; 'random:9' with yours
grow({ family: 'kinenglishoak', seed: 12, leaf: 'match' })             // the leaf that suits the species: L.leafOf(genome) -> { id, spec, why }
grow({ family: 'kinenglishoak', seed: 12, leaf: { id: 'abyss-moth', size: 1.4, colours: 'own' } }) // larger, in the leaf's own colours
```

`leaf` is part of the genome, so it is saved and shared with it; `'own'`, or leaving it out, turns it off. The mesh carries `worn: { id, count, level }`: how many leaves were swapped, 0 when the plant has none (most corals, fungi and stones). The swapped leaves are ordinary geometry, so every download has them.

**A leaf is plain JSON** made of layers that do not depend on each other. Leave any out.

| Layer | What it says |
| --- | --- |
| `outline` | One of `L.OUTLINE_NAMES` (73): `egg`, `maple`, `monstera`, `ginkgo`, `ring`, `moth`, `snowflake`, `coil`... |
| `bend` | Changes any outline: `tip` (a drip tip), `notch`, `heart` (a hollow base), `uneven`, `skew`, `taper`, `slim`, `sweep` |
| `margin` | `{ kind, n, depth }`, kinds in `L.LEAF_MARGINS`: `saw`, `double`, `scallop`, `spiny`, `barb`, `torn`, `step`, `flame`, `wave`, `frill`, `fringe`, `bead` |
| `veins` | `{ kind, n }`: `feather`, `net`, `arc`, `parallel`, `forked`, `radial`, `spiral`, `river`, `circuit`, `none` |
| `form` | A name in `L.LEAF_FORMS` (37), numbers of your own (`{ fold, cup, arch, curl, hook, twist, roll, wave, pleat, puff, cone, terrace, helix... }`), or `[name, numbers]` |
| `thick` | 0 gauze to 1 swollen |
| `surface` | `matte waxy velvet hairy prickly scaly glassy metallic wet powdery crystalline leathery jelly silk gauze` |
| `colors` | Seven hex colours: blade, second colour, veins, margin, underside, light, young leaf |
| `pattern` | `edge heart zone stripe splash half tipped fade`: where the second colour lies |
| `insets` | `{ kind, n, size }` between the veins: `hole window eye spot lamp blister pit` |
| `effect` | Light in `veins`, `edge`, `tip`, `body` (0..1), and `drops` |
| `tip` | What the tip runs out into: `tendril`, `awn`, `lamp` |
| `compound` | Leaflets: `{ kind, n }`: `pairs ladder zigzag palm trefoil whorl whorls spiral tiled chain twice fan` |

In a parts file, `L.leaf(ctx, mesh, frame, size, spec, options)` writes one leaf, with the same frame as `kinLeaf` (it grows along +y, its face towards +z). `L.leafPrint(spec, { level })` gives it alone. Level 0 is for close-ups (typically 9,000 triangles), 1 near (600), 2 middle (60), 3 two triangles; `grow()` picks the level from the detail and the number of leaves.

### Leaves that sleep and curl

Two genes, on any plant with leaves, its own or borrowed: `genes: { leafFold: 1, leafCurl: 1 }`, each 0..1. They are not in a genome unless you ask, and without them nothing changes.

- `leafFold`: leaves hang down and close for the night, one by one. In three.js call `setNight(1)` when night falls and `setNight(0)` at dawn (a second number says over how many seconds), or set `world.night` yourself.
- `leafCurl`: leaves roll up from the tip where `touch()` or a footstep reaches them, and open again as the plant recovers.

`pose(mesh, { night: 1 })` gives the sleeping plant as numbers, and the Touch clip of an export shows the curl.

### Leaf litter

```js
import { createLitter } from 'astrobotanyjs/three/litter'    // or src/three/litter.js
const litter = createLitter({ family: 'maple', seed: 101 }, { size: 40, age: 0.4, wetness: 0 })
scene.add(litter)
litter.update(camera)                                        // once a frame; it only works when the camera has moved
```

The source is a genome (its own leaves, or the one it wears), a leaf name, a leaf of your own, or a list. Near the camera lie real leaves, then two triangles each with a baked picture, and beyond them a seamless texture made of the same leaves. `near` and `far` say how many metres each reaches; `middle` adds a ring of light real leaves between them.

`age` runs from fresh (0) over dry (0.5) to rotten (1), `season` 0..3 shifts it and frosts it in Dormant, and `wetness`, `frost`, `glow` and `depth` (layers of leaves) are dials too. `heaps: [{ x, z, r, h }]` piles leaves against trunks and rocks, `height: (x, z) => y` follows your terrain, and `size: 0` leaves the ground to you.

A plant can bring its own: `createPlant(genome, { features: { litter: true } })` in a scene, and the same switch adds the textures to every [export](EXPORTS.md).

Without three.js, `L.leafLitter(source, options)` gives the leaves and where they lie, and `L.bakeLitter(source, { size: 1024 })` the maps: colour, normal, height, roughness, occlusion and glow. `await L.litterPNGs(maps)` turns them into PNG files.

## Climbing

Vines that creep up what is already in your scene: walls, rocks, pillars, trunks. They follow corners and curves, reach across small gaps, come out from under ledges and hang where the surface ends. They are plants like any other: they sway, glow, flinch, export, and grow up the wall with `setAge`.

### `climbOn(object, options) -> THREE.Mesh | PlantLOD | null`

From `astrobotanyjs/three/index`. `object` is a mesh, a group or the whole scene; the vine comes back in place, in world space, for you to add to the scene. `null` means nothing was within reach of the foot.

- `genome`: as for `createPlant`. `CLIMBERS` lists the families made to climb: `wallvine`, `ruinvine`, `skyvine`, `spicepepper`, `crophops`, `spicevanilla`, `gutvine`, `netvine`. Any other plant climbs too, in its own colours, with its own heads as flowers.
- `foot`: where it stands, `Vector3` or `[x, y, z]`, on the surface or on the ground beside it. Or `hit`: what a `Raycaster` returned, which also says which side was clicked.
- `height` (3), `spread` (0.7 of the height): how far up and how far across, metres.
- `seed`: another vine of the same species. `detail` (0.5): 1, 0.5, 0.2 or 0.05; the stems run the same way at each.
- `lod` (false): `true` gives a `PlantLOD` of three copies.

```js
const hit = raycaster.intersectObject(ruin)[0], vine = climbOn(ruin, { genome: { family: 'wallvine', seed: 7 }, hit, height: 2.6 })
if (vine) { scene.add(vine); setAge(vine, 0) }
```

Of our own plants only the bark counts, and vines already planted are left out. The sorted triangles are kept per object until something in it moves; after changing a geometry in place, call `forgetSurface(object)`. A vine does not follow what it climbs: use `object.attach(vine)` if that moves. On a tree it does not follow the trunk's own sway, which is slight near the ground. `surfaceOf(object)` gives the triangles `climb` takes.

### `climb(genome, surface, options) -> mesh data | null`

The same without three.js, for node and workers. `surface` is `{ position, index, matrix }` in world space, a list of them, or a `climbSurface(...)` made once and shared by many vines. Options: `foot`, `normal` (the way the surface faces there), `height`, `spread`, `seed`, `detail`. The mesh data stands with its foot at the origin, so place the mesh at `data.climb.foot`; `data.climb.stems` holds each stem's `points`, `radius` and `held` (1 where it holds the surface, 0 where it is free).

```js
const S = climbSurface({ position, index }), data = climb({ family: 'crophops', seed: 3 }, S, { foot: [0, 0, 0], height: 2.5, detail: 0.5 })
```

### `climbSurface(parts, { near, reach }) -> surface`, `barkOf(meshData) -> { position, index }`

`surface.nearest(p, far)`, `surface.ray(from, direction, far)`, `surface.clear(a, b)` and `surface.inside(p)` answer about the triangles. `inside` needs closed bodies that face outwards. `barkOf` picks the stems and roots out of a grown plant, so that a vine can climb it.

## Motion

The same motion runs on the GPU (`src/three/material.js`) and on the CPU here, for still pictures and downloads.

### `pose(meshData, { time = 0, age = 1, season = 1, env, follow = true }) -> Float32Array`

Every vertex where it stands at `time` seconds: grown to `age` (0 sprout, 1 grown), at `season` (see `season`), in `env` (`AIR` or `WATER`, default the plant's own). `follow` keeps a wandering plant in the middle.

```js
const positions = pose(d, { time: 2.5, season: 2 })
```

### `life(p, r, a, part, flex, phase0, along, t, who, { age, open }, ride)`, `sway(p, flex, phase0, amp, along, phase, t, height, env, who, axis)`

The two halves of `pose` for one vertex: `life` is the body (growth, season, breathing, heartbeat, throb) and returns the moved point; `sway` is the air or the water and returns an offset. Use them to move your own geometry with a plant.

```js
const offset = sway([0, 2, 0], 0.8, 0.1, 0, 0, 0, clock.t, 3, AIR)
```

### `wander(t, who, r, s) -> { o, axis, angle }`, `carry(p, along, t, who, c, r, s, follow)`

Where a rootless plant has got to at time `t` (offset of its middle, and its tilt), with no state: ask for any moment. `carry` moves one point along with it. `r` is the plant's radius and `s` its private number, both in `meshData.body`.

```js
const { o } = wander(clock.t, { ...CALM, ...d.genome.genes }, d.body.r, d.body.s)   // follow a floating plant with the camera
```

### `season(s) -> { open, life, light }`, `SEASONS`

The alien year: `s` runs 0 Flush, 1 Bloom, 2 Spore, 3 Dormant and 4 Flush again; fractions fall between. `open` is how far parts are out, `life` how much colour is left, `light` how bright the glow is.

```js
season(2.5)   // between Spore and Dormant
```

### `AIR`, `WATER`, `CALM`

`AIR` and `WATER` are environments `{ water, strength, dir, speed }`. `CALM` is a temperament with nothing moving, for filling in genes: `{ ...CALM, ...genome.genes }`.

## Planets

A planet is a few numbers: `{ seed, surface, temperature, gravity, starTemperature, makeup, air, carbide, layers }`. Only `surface` is needed (`earth`, `jungle`, `ocean`, `desert`, `ice`, `lava`, `rock`, `gas`, `cloud`).

### `worldOf(planet) -> world`

What the planet decides for its plants: `{ planet, surface, water, palettes, pigments, families, sky, low, ground, height, girth, droop, speed, lit, finish }`. `families` is a `Map` of family id to weight; `sky`, `low` and `ground` are hex colours to dress a scene with.

```js
const w = worldOf(PLANETS['Ice moon'])
```

### `speciesOf(planet | world, seed, partial = {}) -> genome`

One species of that world, in its colours and proportions. `partial` pins anything, such as `{ family }`.

```js
scene.add(createPlant(speciesOf(w, 7)))
```

### `softFor(planet | world) -> { families, matter }`, `softSpeciesOf(planet | world, seed, { wear = 0, ...partial }) -> genome`

The soft plants (goo, jelly, slime, honey, wax, froth, silk, liquid metal, gauze) that suit a world. A world never grows them unasked. With `wear` above 0 you get one of its ordinary plants dressed in a matter that suits it, that far. The ten matter dials work on any plant: see [MATTER.md](MATTER.md#soft-matter).

```js
scene.add(createPlant(softSpeciesOf(PLANETS['Ocean world'], 7)))
scene.add(createPlant({ family: 'netwood', seed: 25, genes: { honey: 1 } }))
```

### `randomPlanet(seed)`, `pigmentsOf(planet)`, `PLANETS`, `PIGMENTS`

`randomPlanet` makes any kind of planet round any kind of star. `pigmentsOf` lists up to three elements the ground is rich in. `PLANETS` holds 42 named worlds to start from ([PLANETS.md](PLANETS.md) lists them); `randomPlanet(seed, { wild: true })` draws one of the stranger types and nudges its numbers and colours; `PIGMENTS` the elements that colour living things.

```js
const w = worldOf(randomPlanet(42)); console.log(w.surface, w.pigments)
```

### `biomesOf(planet)`, `biomeAt(planet, place)`, `speciesIn(planet, biome, seed)`, `sceneOf(planet)`

The places of a world and what is known about it: see [PLANETS.md](PLANETS.md). `planet` is a name, a planet or `worldOf(planet)`. `biomeMix(planet, place, n = 3)` gives soft borders, `planetGroups()` the named planets sorted for a list.

```js
const here = biomeAt('Tar moon', { height: 0.02, shore: 1 }); console.log(here.name, here.landmark.about)
scene.add(createPlant(speciesIn('Tar moon', here, 7)))
```

## Plants from words

### `describe(text, { count = 6, seed = 0, families }) -> { heard, unknown, mended, season, night, matches }`

Plain English in, plants out, best first. It runs offline: a dictionary of about 1,000 words and phrases, and the families' own names, Earth cousins, tags and descriptions. No network, no AI service.

```js
import { createPlant, describe } from 'astrobotanyjs/three/index'

const answer = describe('a sad glowing willow that hates light')
scene.add(createPlant(answer.matches[0].genome))
answer.matches[0].why // ['sad: drooping and slow, its light low, in cool colours, by nature and turned up', ...]
```

- It reads moods (`sad`, `angry`, `shy`), sizes (`tiny`, `3 m tall`, `as tall as a house`), colours and what is that colour (`a black tree with red flowers`), materials, shape, behaviour, places, age and season.
- `very`, `a bit`, `not`, `without`, `but`, `loves` and `hates` change what the next word does. `like a cactus but soft` keeps the cactus and changes the rest.
- Two plants make a cross: `half mushroom half jellyfish`, `a cactus with orchid flowers`.
- `heard`: `[{ said, as }]`, each word and what it was taken to mean. `unknown`: words it did not understand. `mended`: spelling it corrected, `[typed, taken for]`.
- `matches`: `[{ genome, family, score, why, but }]`. `but` says what this kind cannot be, for example `purple: this kind keeps most of its own colours`.
- `season` (0 to 3, or null) and `night` are hints for your scene. They are not in the genome.
- `seed`: another draw of the same words. `families`: a Set of ids or a test, such as a world's `families`.
- `describe.names`: push `(name, seed) => genome | null` to answer for exact plant names of your own.

`readDescription(text)` gives only the reading. `describeWords()` lists the dictionary by what the words do.

## Breeding

A layer for games on top of `cross()` and `splice()`, whose results are unchanged. [examples/breed.html](../examples/breed.html) is a whole game of it.

### `createLineage({ seed = 1, limit = 0.3, save }) -> lineage`

```js
import { createLineage, grow } from 'astrobotanyjs'

const line = createLineage({ seed: 7 })
const oak = line.found({ family: 'oak', seed: 21 }), bell = line.found({ family: 'veilbell', seed: 44 })
const { ok, why, children } = line.breed(oak, bell)          // four seedlings
const mesh = grow(children[0].genome)
line.rarity(children[0])                                     // { tier: 1, name: 'Uncommon', score, odds, novelty }
localStorage.garden = JSON.stringify(line)                   // founders, and three numbers for each child
const again = createLineage({ save: JSON.parse(localStorage.garden) })
```

- A plant is `{ id, name, latin, genome, traits, secret, kinds, gen, parents, seed, inbred, sports, genotype }`. `genome` is an ordinary genome.
- Two kinds give a child the body of one, the heads of the other, and colours from each. Two of one kind mix their parts and dials.
- Each trait has two alleles. `dominant` traits show with one, `half` traits show half as strongly with one, and `recessive` ones need both, so a grandparent's trait can come back. `secret` lists what a plant carries unseen: show it only if your game sells that knowledge.
- Alleles now and then mutate, and about one child in fifty has a colour of its own (`sports`).
- `breed(a, b, { count = 4, seed })` refuses parents more closely related than `limit` (brother and sister are 0.25) and says why. Inbred seedlings are smaller and barer. `canBreed(a, b)` and `kinship(a, b)` ask without breeding.
- `tree(plant, depth)`, `children(plant)`, `keep(plant, on)`, `kept`, `prune()` (forget seedlings nobody kept or bred from), and `book()` (traits and kinds found, plants raised, how many of each rarity).

### `verifyLineage(save, claims = []) -> { ok, wrong }`

For a server. It breeds the saved tree again and compares each `{ id, genome }` a player claims. It fails a refused pairing and a genome its parents and seed do not give. It trusts the founders in the save: check those against your own records.

### `rarityOf({ genome, traits, sports, gen }) -> { tier, name, score, odds, novelty }`

`odds` is how unlikely the traits are together on a wild plant, in halvings. `novelty` (0 to 1) is how unlike ordinary plants the grown plant measures (see `measure()`). It grows the plant once, coarsely. `TIERS` holds the names and the scores that earn them, `BREED_TRAITS` the traits: add your own before making a lineage, on the server too.

## Voices

Every species has a voice from its seed and body: size sets the pitch, what it is made of the sound, temperament the rhythm. All plants of one planet share one scale and one slow pulse.

### `createChorus(audioContext?, options) -> chorus` (`astrobotanyjs/three/index`)

```js
import { createChorus } from 'astrobotanyjs/three/index'

const chorus = createChorus()
for (const plant of plants) chorus.add(plant)      // from createPlant() or createField(), or { genome, position: [x, y, z] }
soundButton.onclick = () => chorus.start()         // silent until a press starts it
// every frame:
chorus.update(camera)
// when something happens:
chorus.touch(plant); chorus.alarm(plant)
```

- `options`: `volume` 0.8, `limit` voices at once (5 on a phone, 8 elsewhere), `density` 1.1 new calls a second, `reach` 1, `room` 0.3 echo, `scale`, `season`, `seed`, `output` (an audio node of yours).
- `start()` resolves to false before the visitor has pressed anything. `stop()`, `playing`, `volume`, `setSeason(s)`, `remove(plant)`, `dispose()`.
- `touch(plant)`: a shy plant gasps and goes quiet, a bold one answers. `alarm(plant or [x, y, z])`: the warning spreads outwards, then everything falls silent. `hear(event)` takes `{ type, plant, at }` events.
- Voices fade and lose their top with distance, and beyond their reach they cost nothing. Each sound is worked out once on the page's own thread, at most one a frame, and kept.

### `voiceOf(genome, { stage, season = 1, water, scale }) -> voice`

Plain JSON: `kind` (one of `VOICE_KINDS`: hum, chime, click, sing, bubble, whisper, purr, drum), `words` ("hums, and purrs a little"), `hz`, `notes`, `every` seconds between calls, `loud`, `reach` in metres, and the numbers a synth needs. `scaleOf(world or genome)` gives a planet's scale.

### `renderCall(voice, { what = 'call', take = 0, sampleRate }) -> Float32Array`

The sound itself, in plain JS, the same in node and the browser. `what` is `'call'`, `'touch'` or `'alarm'`. `renderChorus([{ voice, at }], { seconds, listener, scale })` renders a whole forest to `{ left, right, sampleRate, events }`. `createConductor()` is the turn-taking alone, for your own audio engine.

## Plants in three.js

Use these with three's `WebGPURenderer`. Plants move by themselves: there is nothing to update each frame.

### `createPlant(genome | meshData, { detail = 1, triangles = 0 }) -> THREE.Mesh`

A plant with up to three material groups (solid, thin, glass) shared by every plant. `mesh.userData.plant` holds its facts (`genome`, `height`, `lamp`, temperament...). Pass mesh data from a worker to skip growing.

```js
scene.add(createPlant({ family: 'netwood', seed: 25 }, { detail: 0.5 }))
```

### `createField(genome | meshData, matrices, { detail = 0.2 }) -> THREE.InstancedMesh`

Many copies of one plant in one draw call. `matrices` is an array of `THREE.Matrix4`. Each copy moves in its own frame first and is then turned, sized and placed by its matrix, so a turned copy sways the way an upright one does. For millions of plants, see [Fields](#fields).

```js
scene.add(createField({ family: 'pelt', seed: 2 }, spots.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, 0, z))))
```

### `setAge(mesh, age)`

0 a sprout, 1 grown. Cheap enough to change every frame; parts not yet born are cut away.

```js
setAge(plant, Math.min(1, clock.t / 20))
```

### `toGeometry(meshData) -> THREE.BufferGeometry`, `plantMaterial(kind, growing, copy)`, `plantMaterials(growing)`

The pieces `createPlant` is made of: the geometry with its packed attributes and groups, and the materials (`kind` is `'solid'`, `'thin'` or `'glass'`; `growing` adds the cut for `setAge`). `plantMaterials()` returns the shared set. `copy` is for plants drawn as copies by something of your own: `{ matrix, phase, age, touch }` as TSL nodes, where `matrix` turns, sizes and places the posed plant, `phase` (seconds) and `age` (0 to 1, times the plant's own) differ per copy so neighbours do not move in step, and `touch: false` leaves out the hand and the footsteps.

```js
const box = toGeometry(grow(genome, { detail: 0.2 })).boundingBox   // e.g. for physics, without making a mesh
```

## Fine surfaces

`createPlant(genome, { surface: true })` gives a plant relief and light in its skin; `surface` may also be a field of the genome. Left out, nothing changes. More in [Fine surfaces](SURFACES.md).

| Name | Does |
| --- | --- |
| `SURFACES`, `SURFACE_NAMES` | The 28 recipes, plain data, and their names |
| `suitOf(genome, wish)` | What each part wears: `{ strength, stem, leaf, flower, fruit }`, or null |
| `fineSurfaceOf(genome)` | The automatic choice |
| `surfaceFrames(meshData, suit)` | Each vertex's place in its own part's frame, in tiles |
| `tileOf(recipe, size)` | A recipe's repeating picture: slopes, height, light |
| `bakeSurface(recipe, { size, base, glow })` | One repeating square as maps |
| `world.fine`, `FINE` | three.js: strength for all plants; `quality` `'full'` or `'lite'`, picture `size` |
| `surfacesReady()` | three.js: resolves when the pictures are drawn |
| `surfaceNodes(...)`, `lookOf(recipe)` | three.js: the relief as TSL nodes for a material of your own |

## Seeds

Every plant sets a seed: a small object with its parent's colours, patterns and matter, that grows back into exactly that plant. Sixteen kinds (`SEED_BODIES`), chosen by how the plant would spread: glass samara, lit parachute, hooked burr, clockwork pod, egg, geode nut, float bladder, spiral drill, twin seeds, flame seed, armoured acorn, pearl in a shell, lodestone star, folded seed, slime drop, little lantern. Two things tell a sharp eye what will grow. The parent's likeness is on or in every hero seed, made from the plant's own mesh: struck in relief on a medal, or standing inside, the size of a thumbnail. And the collar shows how rare it is: its metal, and as many lit stones as its tier, none for Common and five for Mythic.

### `seedOf(genome, { rarity, body }) -> seed`

Small JSON: `{ kind: 'seed', body, plant, size, rarity: { tier, name, score } }`. `plant` is the whole genome, `size` is metres across. `rarity` takes a tier `0..5` or what `lineage.rarity(plant)` gave; left out, it is measured as a lineage would rate the plant found in the wild, which grows it coarsely once (tens to hundreds of ms), so pass it when you make many. `body` asks for another kind. `seedBody(genome)` is the kind alone, and `seedOdds(genome)` how well each kind suits.

### `growSeed(seed | genome, { detail = 1, stage, time, form = 'hero' }) -> mesh data`

The same mesh data `grow()` gives, standing on `y = 0`, so `createPlant`, `createField`, `toGeometry` and `exportGLB` take it. No three.js: it runs in node and in workers.

- `form: 'scatter'` is a light one, under 400 triangles, for the ground, bags and projectiles.
- `stage` makes one that can germinate: `0` asleep, light in the crack from `0.05`, the root (or a fungus's threads, or a coral's holdfasts) out by `0.3`, the shell lying open by `0.7`. From `1` to `2` what is left behind crumbles. The root goes below `y = 0`. The shoot is not in this mesh, because the shoot is the plant: see `germinate`.
- `poseSeed(data, { stage, time })` moves that same mesh to any stage and moment, in place, with no new geometry. A seed made without a `stage` takes only the `time`: a clockwork pod ticks, twins circle, what is in an egg stirs.

### `germinate(seed | genome, t, { detail, plant, sprout, time }) -> mesh data`

Everything that stands there at one moment of a life, in metres, as one mesh: `t` `0` the seed asleep, `0.34` the first shoot, `1` a seedling in its open shell, `2` the grown plant. What comes out of the seed is the real plant's own mesh, folded small. It stretches, uncoils, opens and takes its colour part by part, outwards from the foot, so nothing is ever swapped or faded; at `2` you get `grow(seed.plant)` itself, byte for byte. Use it for pictures and files (`exportGLB(germinate(seed, 0.8))`); in a scene use `createGermination`. Pass `plant` (from `grow`) and `sprout` (from `growSeed` with `stage: 0`) to save work when you ask for many moments.

### `youngOf(plantData) -> bones`, `youngAt(plantData, t, seedSize, { young, time }) -> mesh data`

The two steps under it, without the shell. `youngOf` reads bones from the surface of any finished plant (tens to hundreds of ms, so do it in the worker that grew it) and picks its route: `shoot`, `frond` (uncoils), `pin` (fungi, threads first), `polyp` (corals), `lift` (floaters, a bud that lets go), `crystal` (point by point) or `drop` (goo). `src/seeds/worker.js` grows a plant and does this: post `{ id, genome, options }`, get `{ id, d }` with `d.young`.

### `handover(plantData, seedData, { age = 0.36 }) -> { age, scale, at, height, then(t) }`

From before `germinate`, kept for scenes built on it: the age and scale at which the plant, grown the plain way (`setAge`), stands as tall as a sprout of the seed's size. `then(0..1)` runs from there to the grown plant.

### `seedCode(seed | genome) -> text`, `readSeed(text) -> genome`

A seed as a line to say, send or print: `netwood.2n.k3f9` is family, number and check. A plant whose dials were turned, a bred one or one from another world carries its changes in between, and its code is longer. `readSeed` gives the same genome back, forgives capitals and spaces in a plain code, takes a Studio link (`#g=...`) as well, and throws in plain words when a letter is wrong. The code holds the plant, not the seed's rarity or a body you asked for.

### `createSeed(seed | genome, { detail, stage }) -> THREE.Mesh`

From `astrobotanyjs/three`. Its light runs by itself. `mesh.userData.pose({ stage, time })` moves it; call that each frame only if `mesh.userData.works` (it has moving parts) or while it germinates. `mesh.userData.seed` is its JSON.

### `createSeedScatter(seed | genome, matrices) -> THREE.InstancedMesh`

Many light seeds of one kind in one draw call per material.

### `createGermination(seed | genome, { detail, plant }) -> THREE.Group`

A whole life in one object, without a cut: `group.userData.set(t, time)` with `t` from `0` asleep to `1` a seedling to `2` the grown plant. The first shoot, at `0.34`, is already the plant. Give it `plant` (mesh data) or call `userData.ready(data)` when your worker has grown it; otherwise it grows the plant itself when the shoot is due. If `data.young` is there (`src/seeds/worker.js` adds it) nothing heavy is left for the page. `userData.height` and `userData.across` are how tall and wide it is now, in metres and without a jump, for your camera. While it grows its points are moved on the CPU, a few ms a frame for a light plant; once grown it costs what any plant does.

```js
const life = createGermination({ family: 'maple', seed: 8 }); scene.add(life)
let t = 0; renderer.setAnimationLoop(ms => { life.userData.set(t = Math.min(2, t + 0.002), ms / 1000); renderer.render(scene, camera) })
```

## The shared world

### `world`

Uniforms every plant reads. Set `.value` at any time.

| Key | Meaning |
| --- | --- |
| `medium` | 0 air, 1 water, -1 each plant in its own element (default) |
| `strength`, `direction` | Wind or current: how strong (1), which way in radians |
| `glow`, `pulse`, `light` | Brightness of the plants' own light; how much it travels (0 steady); the season's share of it |
| `detail` | Fine surface detail, 0..1 |
| `view` | One of `VIEWS` |
| `free` | 0 keeps wandering plants on the spot |
| `touch`, `feel` | Something near (`Vector4`: xyz in world space, w strength 0..1) and how far it is felt, metres. Shy plants flinch, bold ones lean in |
| `stepSize`, `stepFade` | Footsteps: how wide each glows, how long it takes to fade |
| `age` | Age of everything, multiplied by each plant's own |
| `open`, `vigour` | Set by `setSeason` |

```js
world.medium.value = 1; world.strength.value = 1.6   // everything under water, in a strong current
```

### `clock`

`{ t, rate }`: time for every plant. `rate` 0 holds them still, 2 runs at double speed; add to `t` to step.

```js
clock.rate = 0; clock.t += 0.1
```

### `setSeason(s)`

Moves every plant to season `s` (0..4, see `season`).

```js
setSeason(3)   // dormant
```

### `step(x, z, strength = 1)`, `stepGlow`

`step` marks a footstep: plants growing low light up there and fade. `stepGlow` is a TSL function `(positionWorld) -> 0..1.5` so your own ground can light up too.

```js
step(player.position.x, player.position.z)
```

### `VIEWS`

`{ Full, Clay, Light, Outline }`: ways of looking at a plant, for `world.view`.

```js
world.view.value = VIEWS.Clay
```

## Effects

What plants let go: spore smoke, pollen, winged seeds, scent, bubbles, embers, ice glitter, arcs, slime, rot. Nothing is drawn until you ask for it.

### `createEffects(plants, options) -> THREE.Mesh`

One call. Give it a plant, a field, a `PlantLOD`, a group or an array of any of these, and add what it returns to your scene. It is one draw call for all of them, works in WebGPU and WebGL2, and updates itself: it follows each plant's sway, its age, the season, the wind and any `touch()`.

```js
const effects = createEffects([puffball, field], { on: e => { if (e.type === 'land' && e.does === 'poison') hurtNear(e.at, e.r) } })
scene.add(effects)
```

| Option | Default | |
| --- | --- | --- |
| `quality` | `'medium'` | `low`, `medium`, `high` or `ultra` (`EFFECT_LEVELS`): how many plants near the camera release at once (14, 28, 48, 80) and how many particles each has (56, 120, 220, 360; up to four times that when there are few plants). `.level(name)` changes it |
| `amount`, `size` | 1, 1 | How many particles, and how big |
| `weather` | `{}` | `{ rain, cold, wind, direction, gravity, ground }`, or `envOf(worldOf(planet))`. What you leave out follows the shared `world`. `ground` is a height or `(x, z) => height`, taken where each plant stands. Set `.weather` again at any time |
| `on` | | Called with every event (below). The object also dispatches `release`, `cease` and `land` |
| `sag` | true | A puffball that has gone off slumps until it is full again. This scales a lone plant's mesh; `false` leaves it alone |
| `reach` | | How far away plants still release, metres. By default nine heights, at least 14 m |

- `.add(plants)`, `.remove(plants)`, `.follow(plants)` (these and nothing else). `.dispose()` when done.
- `.puff(plant)` sets one off; `.touch(x, y, z)` sets off what is near. The library's own `touch()` is felt without this.
- `.dose(x, y, z)` tells how thick each effect is at a point: `{ poison: 0.4 }`.
- `.landed` holds the last 64 landings, `{ at, r, color, kind, does, amount, glow, t }`, for ground that answers.

If you gather glow for bloom in a pass of its own, tell that pass to blend it, or the edges of soft particles are cut off: `pass.setMRT(mrt({ output, emissive }).setBlendMode('emissive', new THREE.BlendMode(THREE.MaterialBlending)))`.

### `releaseOf(genome) -> [{ kind, site, amount, season, when, stock, refill, does }]`

What a species lets go, at most three things, strongest first. About a third of families give `[]` and many more only a little. It is decided by the plant: what it answers to on Earth, what it is made of (`molten`, `frost`, `wet`, `bubbly`, `crystal`), and its life stage (a sprout gives nothing, a dead plant only rots). A family can say it outright: `defineFamily({ ..., releases: [{ kind: 'slime', amount: 0.6, does: 'heal' }] })`, or `releases: []` for nothing.

| Kind | From (`site`) | Why now (`when`, season) | Where it goes |
| --- | --- | --- | --- |
| `spores` | under the caps (`gills`) | Spore season | Down, then along the wind; settles and glows |
| `puff` | the hole on top (`mouth`) | Full, or touched, or hit by rain | Up in a jet, then down the wind. Uses up its stock |
| `pollen` | the middle of the flower (`heart`) | Only while it is open | Hangs about the flower |
| `dust` | tips, or the backs of fronds (`underleaf`) | A gust, in Flush and Bloom | Off on the wind |
| `seeds`, `fluff`, `petals` | tips, or all round a head | A gust, in their season | Spinning, floating, tumbling to the ground |
| `scent`, `nectar` | the lip of a trap (`rim`) | While it lures; stops when shut | Curls up; drips down |
| `eggs`, `milt` | polyps; the mouths of sponges and tubes | Spore season, under water | Slowly up |
| `bubbles` | polyps and blade tips | Under water (soap and foam plants: in air) | Up |
| `embers` | glowing cracks (`glow`) | Always, less in rain | Up, until they cool |
| `steam` | vents (`mouth`) | Always | Up and away |
| `glitter` | sharp edges (`edges`) | Cold, still air | Sinks, winking slowly |
| `arcs` | tips that stand close (`pairs`) | Charged | Across the gap |
| `slime` | the lowest points of what hangs (`drips`) | Wet, more in rain | Swells on a string, falls, splats |
| `rot` | broken ends and hollows (`wounds`) | Old or dead | Dark spores sink, a few motes rise |

`does` is a hint for games, drawn once per species: `seed`, `poison`, `heal`, `sleep`, `lure`, `burn`, `chill`, `shock`, `stick`, `calm` or `breathe`.

### `emittersOf(meshData) -> [{ kind, slot, p, dir, r, role, color, v }]`

The points it leaves from, read from the finished body, in the plant's own space (metres). `color` is the linear colour of the part there, `v` the vertex it follows, `slot` which release it belongs to. `emittersAt(meshData, site, n = 24)` finds any place on any plant, for spitting, sound or spells (`SITE_IDS` lists them).

```js
const [mouth] = emittersAt(meshData, 'mouth', 1)
spit(mouth.p, mouth.dir)
```

### `createReleases({ data, plant, matrix, seed }) -> releases`

The same thing as a game sees it, with no three.js: a small stepped simulation for a server. `createEffects` runs it too, so what is drawn is what the game knows. The same steps give the same events.

```js
const puffball = createReleases({ data: grow({ family: 'sporemother', seed: 5 }, { detail: 0.1 }), plant: 'puffball-12' })
puffball.touch(1, 'player-3')
for (const e of puffball.step(0.1, envOf(worldOf(PLANETS['Second Earth']), { season: 2 }))) console.log(e.type, e.kind, e.at, e.does)
const poison = puffball.dose([1, 1.5, 0]).poison ?? 0
```

- `.step(dt, env)` returns events, each with `{ type, kind, plant, at, color, does, amount, r }`: `release` (`burst: true` and `by` for a puff or a shake, `false` when a steady one starts), `cease` (it stopped: a trap shut, a season turned) and `land` (a cloud settled; `glow` is how many seconds it lies there lit). Step about ten times a second.
- `env`: `{ season, wind, direction, gravity, rain, cold, water, ground }`. `envOf(world, more)` makes one from a planet, `STILL` holds the defaults. `levelOf(release, env, shut)` tells how much of a release there is, 0..1.
- `.stock(kind)` 0 empty .. 1 full, `.clouds` what is in the air, `.place(matrix)` when the plant has moved.

Nothing here flashes: every light fades in and out over at least half a second, and an arc comes back to the same spot no more often than about every two seconds.
## Play

Plants that notice players, and things to pick off them. The rules (`src/play/`) are plain state machines without three.js, so they run in the page, in a worker or on a game server in node, and the same steps give the same result everywhere. `playLayer` draws what they decide.

```js
import { createField, createPlay, playLayer } from 'astrobotanyjs/three/index'
const play = createPlay({ seed: 1 }), layer = playLayer(play); scene.add(layer.group)
const field = createField({ family: 'lunger', seed: 5 }, matrices); scene.add(field); layer.adopt(field)
play.on('snap', e => { if (e.hit) hurt(e.by, e.damage) })
// each frame
play.update(dt, [{ id: 'ada', x, y, z }]); layer.update(dt); renderer.render(scene, camera)
```

### `createPlay({ seed = 1, capacity = 256, cell = 4, day = 0, gravity = 6 }) -> play`

| Call | What it does |
| --- | --- |
| `play.kind(meshData, { traits, most })` | What all copies of a species share. `traits` changes what it does (see `traitsOf`), `most` is how many organs it offers. Also takes `{ genome, height, radius, organs }` without a mesh |
| `play.add(kind, { x, y, z, yaw, scale, data })` | Stands a plant in the world and returns it. `plant.id` counts up from 0, `plant.data` is yours |
| `play.update(dt, players, { day })` | One step. `players`: `[{ id, x, y, z, noise }]`, `noise` 0 creeping to 1 running (1 when left out). Returns the events since the last step |
| `play.on(type, f)` | Listens for one type of event, or `'*'` for all. Returns a function that stops |
| `play.pick(plant, organ, by)` | Picks an organ: the `picked` event, or `null` when it is not ripe or the plant hides |
| `play.pickable(x, y, z, reach = 1.6)` | The nearest ripe organ, as `{ plant, organ, d }`, or `null` |
| `play.chop(plant, by, power = 1)` | One blow. The last one fells it; it grows back after `traits.regrow` seconds |
| `play.alarm(plant, by, cause)` | Starts an alarm there yourself |
| `play.place(plant, point)`, `play.ripeness(plant, organ)`, `play.standing(plant)`, `play.around(x, z, r, f)`, `play.remove(plant)` | Where a point of the plant is now that it bends, how ripe an organ is (0 to 1), whether it stands, what is near, and taking one away |
| `play.save()`, `play.restore(json, away = 0)` | The garden as small JSON: only what was picked, felled or drained. Add the same plants in the same order first. `away`: seconds that passed meanwhile, so things grew. What a plant was in the middle of doing is not kept |

Use a fixed `dt` (such as 1/30) where machines must agree.

```js
// On a server, without three.js or a screen
import { createPlay, grow } from 'astrobotanyjs'
const play = createPlay({ seed: 'world 1' }), tree = play.kind(grow({ family: 'emberpod', seed: 4 }, { detail: 0.1 }))
const plant = play.add(tree, { x: 2 }), got = play.pick(plant, 1, 'ada')
console.log(got.name, got.rarity, got.count, JSON.stringify(play.save()))   // Feverhorn fruit common 3 {"v":1,...
```

Every event is `{ type, t, plant, by, at, ... }`, `at` in world space:

| Type | More |
| --- | --- |
| `ready` | `will` (`'snap'`, `'grab'` or `'spit'`), `seconds`: the warning before a plant acts on you |
| `snap`, `grab`, `letgo` | `hit` and `damage`; `seconds`; `broke` (you tore free) |
| `spit`, `hit` | `toward`, `shots`; `damage` when a spore reaches a player. Spores in flight are in `play.shots` |
| `hide`, `show`, `sleep`, `wake`, `light`, `lure`, `notice` | nothing more: a plant changed its mind |
| `alarm` | `hops` from the first one, `cause` |
| `heal`, `sting` | `amount`, `left`; `damage`, `cause` |
| `picked` | `organ`, `name`, `kind`, `rarity`, `tier` (0 to 4), `count`, `pieces`, `regrow` |
| `chop`, `mine`, `dig` | `left`, `share`: a blow that did not fell it |
| `felled` | `how`, `toward`, `organs` that came down with it, and what it gives, as for `picked` |
| `regrown` | `organ`, or `null` for the whole plant |

What a pick gives follows from the species, the garden's seed, the plant, the organ and how often it was picked, so every machine agrees and picking in another order changes nothing.

### `traitsOf(genome, change = {}) -> traits`

What a species does, drawn from its genes, its anatomy and its family's own description: a trap snaps, a lantern lights the path, a shy frill hides, a thorny thing defends itself. The traits are `light`, `follow`, `lure`, `snap`, `grab`, `spit`, `hide`, `defend`, `alarm`, `heal` and `sleep` (`TRAITS` says what each means); a species has only some. It also gives `temper`, `tool` (`chop`, `mine` or `dig`), `health` in blows and `regrow` in seconds. `change` goes on top: `true` adds a trait, `null` takes it away, an object sets its options.

```js
layer.adopt(field, { traits: { snap: { damage: 2, reach: 3 }, alarm: true, light: null } })
```

### `harvestOf(meshData, { most = 32, min = 0.02 }) -> organs`

What can be picked, the most wanted first: `{ id, kind, role, name, at, axis, centre, radius, share, yield, luck, regrow }`, in the plant's own space. `kind` is `fruit`, `head`, `leaf`, `pod`, `root`, `crystal` or `growth`. About nine families in ten have some; one that is a single surface gives `[]` and can still be chopped. `organs.organOf` holds the organ of every vertex, and `organIndex(meshData, organs, id)` its triangles.

```js
for (const o of harvestOf(grow({ family: 'vegchilli', seed: 5 }, { detail: 0.2 }))) console.log(o.name, o.kind, o.radius.toFixed(2))
```

### `playLayer(play, { pools = 1, bits = true, bag, pieces, ground, most = 40 }) -> layer`

Draws it. Add `layer.group` to the scene and call `layer.update(dt)` after `play.update()`.

- `layer.adopt(object, { traits, most, data })` brings in a `createPlant` mesh, every copy of a `createField` or a `createLOD`, where it stands (upright, evenly scaled), and returns its plants. Clone a LOD first and adopt each clone. An impostor card does not act: it is the plant from afar.
- `layer.aim(raycaster)` gives what a finger points at, `{ plant, organ, d }`, with room for a fingertip.
- `layer.pieceOf(kind, organ, size)` is an `Object3D` that looks like that organ, for a bag or a shop.
- `pools`: how strongly plants light the ground. `bits: false` leaves out the sparks and spores, for effects of your own. `bag: by => Vector3` is where picked pieces fly; `layer.onBag = event => ...` is called when one arrives. `ground: (x, z) => y` if yours is not flat.
- `pieces: event => [Object3D, ...]` throws objects of yours in place of the organ on `picked` and `felled`: cut logs, a sliced fruit.

A picked organ leaves a stub and swells back. Each plant is 12 numbers and each organ 4, in two small textures the vertex shader reads, so a plant in play takes no extra vertex buffer or draw call. Plants that are not adopted keep the materials they always had. `setAge` does not cut away unborn parts on an adopted plant.

## Burn, freeze, infect

Any plant can catch fire, freeze or be taken over. It starts where it is touched and runs along the plant's own branches, never through the air between two twigs that only stand close. Fire takes dry, thin parts first: leaves brown, curl, let go and fall, while thick wood chars and glows in its cracks. Ice creeps from the wound or from the ground, stiffens the sway and hangs in icicles. An infection changes the colour behind a living front and grows things of its own. All of it can be put out or healed, and leaves scars. A plant nobody touches is byte for byte the plant it was.

`kind` is `'burn'`, `'freeze'` or `'infect'`. An infection has a `strain`: `'bloom'` (fungal brackets and caps), `'blight'` (crystals), `'void'` (black thorns), `'spores'` (glowing lanterns), `'vines'` or `'slime'`. A strain's name also works as the kind.

### `createAfflictions(plants, options) -> THREE.Group`

From `astrobotanyjs/three/index`. `plants` is a `createPlant` mesh, a `createField`, a group, or an array of them, already standing where they grow; `add()` takes more.

```js
const ills = createAfflictions(field, { on: e => console.log(e.type, e.why) }); scene.add(ills)
canvas.onclick = () => { const hit = raycaster.intersectObjects(ills.bodies)[0]; if (hit) ills.start(hit, { kind: 'burn' }) }
renderer.setAnimationLoop(() => { ills.update(clock.getDelta(), { wind: 1, wet: 0 }); renderer.render(scene, camera) })
```

- `start(hit, { kind, strain })`, or `start(plant, point, { kind })` with a point in the world or `'ground'`. Returns the plant's host, or `null`.
- `update(dt, { wind, direction, wet, temperature })` once a frame. `wet` 0..1 is rain: it holds fire back. `temperature` in C thaws ice above 4; leave it out and ice stays.
- `cure(point, r)` heals round a point, `cure()` everywhere. `reset()` makes every plant whole again.
- `shatter(hit)` breaks a plant that is frozen through: what grew out from there falls in pieces. `false` where it is not brittle.
- `hear(event)` takes `{ does: 'burn' | 'chill' | 'poison', at, r }` from effects, fluids or play, and starts what fits.
- `enabled = false` hides everything and gives the plants their own materials back. `on: false` starts that way. `dispose()` removes it.
- `why(plant)` says how a plant takes each one, as `susceptible` does.
- Options: `most` (24) plants afflicted at once, `jumps` (1) how readily it goes to neighbours, `growths` (1), `fire` (1) how much flame and smoke, `quality` as `createEffects`, `light` (true) one lamp that follows the largest fire, `seed`, and `fluids`: anything with `ignite(x, z)`, called where burning leaves land.

Until the first `start` no texture, material or attribute is made. That start makes one texture of 0.8 MB (32 KB for each of `most` plants), and a species touched since then costs one more draw call per kind of growth. Flames, smoke, embers, spores and glitter are one draw call for everything. The first touch of a species reads its mesh, which takes a moment for a detailed plant. A plant of a `playLayer` can be afflicted too: `adopt` it first. Its flames stay where it grew if it leans or is felled, so call `cure` on `felled`. A plant drawn by meshlets, or one that turns in four dimensions, cannot be afflicted, a growing one is not cut while it is, and each plant keeps one strain at a time.

### `afflict(genome | meshData, options) -> mesh data`

One moment of it, baked into geometry and colours, so it goes into every file: GLB, FBX, OBJ, USDZ, PLY, STL and the engine kits. The same as `grow(genome, { afflict: options })`.

```js
await exportGLB(createPlant(afflict({ family: 'maple', seed: 5 }, { kind: 'burn', amount: 0.6 })))
```

- `kind`, `strain`, `seed`. `amount` (0.5): how far it has got, 0 not begun, 1 as far as this plant lets it.
- `from`: a point in the plant's own space, `'ground'`, or `{ share: [x, y, z] }` of its box. Left out, fire and infections begin low on the stem and ice comes from the ground.
- `state`: a `createAffliction()` of the same mesh data, to bake it as it stands. `env` as for `step`.
- `growths` (1): how many growths, 0 for none. `fine` (1): how finely burnt skin is cut so that its cracks stay sharp; 0 adds no triangles.

On the exports' switchboard it is `features: { afflict: { kind: 'burn', amount: 0.6 } }`, every level of a bundle or kit alike; `createPlant` with that switch leaves a `createAfflictions` layer in `plant.userData.afflict` for you to add to the scene.

The result carries `afflicted: { kind, strain, share, how, why }`. Flames and smoke move, so no file holds them.

### `createAffliction(meshData, { kind, strain, seed = 1, pace = 1, from }) -> affliction`

One plant without three.js, for a server. The same steps give the same plant.

- `start(point | 'ground', { kind, strain, r })` in the plant's own space. `step(dt, env)` returns the events of that step. `cure(point, r)`, `shatter(point, r)`, `regrow(amount)`.
- `at(vertex)` gives `{ char, fire, ice, sick, gone, scar }`, 0..1 each; `share` the same for the whole plant: `{ burnt, burning, frozen, sick, gone, broken, taken }`. `settled` is true when nothing moves any more.
- `on(type | '*', f)`. Events are `ignite`, `freeze`, `infect` (with `how` and `why`), `spread`, `ash`, `out`, `thaw`, `sprout`, `taken` (a quarter, half, three quarters, nine tenths), `shatter`, `cure` and `settled`, each `{ type, t, kind, at, patch }`.
- `toJSON()` saves it; `createAffliction(sameMeshData, { from: json })` goes on from there.

### `createOutbreak({ seed = 1, jumps = 1, play }) -> outbreak`

Many plants without three.js. `add(meshData, { x, y, z, yaw, scale })` gives a host, or pass a plant of a `createPlay()` as the second argument and fire raises its alarm. `start(host, point, options)`, `step(dt, env)`, `cure`, `shatter`, `hear`, `on`, `toJSON` and `restore` work in the world's space. Fire jumps to what its flames reach, further downwind; ice crosses only where plants touch; an infection drifts over as spores. A `jump` event has `plant` and `from`.

### `susceptible(genome) -> { burn, freeze, infect, matter }`

How a species takes each one, and why, read from its matter dials, its age and its family's words. Each answer is `{ how, factor, cap, why }`: how readily it takes, how far it can go, and a sentence to show a player.

```js
susceptible(resolve({ family: 'lavaspine' })).burn.why // 'It is half molten already: fire only makes its seams burn brighter.'
```

## Bleeding

What a plant bleeds when it is cut, bitten, picked or sawn: sixteen liquids, each with its own way of running, dripping, landing and setting. `src/fluids/` has no
three.js in it and draws nothing, so a server can run it; `src/three/fluids.js` draws it. Nothing happens, and no plant or material changes, until something is wounded.
Live: [examples/bleed.html](../examples/bleed.html).

```js
import { createFluids } from 'astrobotanyjs/three/fluids'
const fluids = createFluids()
const hit = fluids.hit(plant, raycaster.ray)                 // or any point and normal in world space
if (hit) fluids.wound(plant, hit.point, hit.normal)          // it bleeds what its species bleeds
// each frame
fluids.update(dt)
```

### `createFluids({ quality = 'medium', gravity = 1, planet, seed = 1, ground, stain, listen, on }) -> fluids`

`quality`: `'low' | 'medium' | 'high'` (`FLUID_LEVELS`). `ground(x, z)`: height of the ground, in the plant's own space. `stain(x, z, r, rgb, liquid)`: called for every
drop and puddle in world space, to paint your own ground mask. `listen: { play, group: layer.group }`, or `fluids.listen(play, layer.group)` later, bleeds what a game picks, chops and fells.

| | |
| --- | --- |
| `wound(mesh, point, normal, { size = 1, depth = 0.6, liquid, color, amount = 1, instance })` | World space. `instance`: which copy of a `createField()`. Returns the wound, or null if no plant is near. |
| `cuts(mesh, meshData)` | Opens every end that is already cut: `saw.cuts`, `breaks` and `piece.cuts` in the mesh data. |
| `hit(mesh, ray)` | `{ point, normal, distance }` or null, faster than a Raycaster on a fine mesh. |
| `on(type or '*', f)`, `at(x, z)`, `ignite(x, z)` | Events and what lies on the ground, in world space. |
| `light({ top, low, ground, key, power, night })` | The sky liquids mirror (`fluidSky`). Set it to your own; `power: 0` leaves it to an environment map. `night` 0..1 lets their own light through. |
| `clear(mesh)`, `dispose()` | Wash one plant or all of them. |

Cost per bleeding plant: one draw for all that runs and falls, one for each kind of puddle, one for smoke if there is any. The plant's own motion carries it, so blood stays on a leaf that sways. It does not follow a plant that `play` leans or topples.

### `bloodOf(genome, { planet, liquid }) -> { liquid, name, color, deep, light, glow, pressure, amount, why }`

What a species bleeds, from its way of life, habitat, matter genes, temperament and palette, and from its planet's metals. Always the same for the same genome. `why` is one plain sentence.
`liquid` asks for this plant's version of another one. `genome.world.blood = { liquid, color }` settles it yourself.

### `LIQUIDS`, `LIQUID_IDS`, `speedOf(liquid, gravity)`, `beadOf(size)`, `meet(a, b)`

`water sap latex haem oil acid slime goop jelly honey tar metal lava plasma ink froth`. Each has `viscosity` (Pa s), `tension` (N/m), `density` (kg/m3), `yield` (Pa: below it a heap keeps its shape), `string`,
`clarity`, `gloss`, `sheen`, `glow`, `metal`, `evaporate`, `soak`, `corrosion`, `stick`, `slip`, `heat`, `mixes`, `does`, `ground`, `near`, `set`, `clot`, and `shape`, how it looks in drops. Spread one and change it to make your own, and pass the object as `liquid`.
`meet('oil', 'water')` gives `{ how: 'floats', top: 'oil', say }`; others mix, sink or react (`fire`, `steam`, `gas`, `curd`).

### `createBleeding(meshData, { seed = 1, gravity = 1, blood, planet, plant, ground, most }) -> bleeding`

The simulation alone, in the plant's own space, stepped at 60 Hz whatever `dt` you give it: the same calls give the same drops everywhere. `wound(point, normal, options)`, `step(dt) -> events`, `on(type, f)`,
`at(x, z) -> { liquid, depth, slip, stick, heat, corrosion, does, fire } | null`, `ignite(x, z)`, `ledger()` (millilitres: `bled = onPlant + falling + onGround + gone`), `busy`, `clear()`.

Events are `{ type, t, plant, at: [x, y, z], liquid, color, does, amount (ml), r (m), ... }`: `bleed` (a new wound), `drip` (a drop landed; `on: 'plant'` if lower down on it), `puddle` (a new one, or a quarter wider), `corrode` (`depth`), `clot`, `scar`, `burn`, `steam`.
`does` is any of `slip stick burn poison shock ignite feed heal stain seed`.

### `woundsOf(meshData, most = 6) -> [{ point, normal, size, depth, from, color? }]`

The open ends a plant already has, widest first, ready for `wound()`.
## Magic plants and portals

Twenty-five families of folklore plants (habitat `magic`, `src/families/magic.js`), each with one rule you can see at work, and doorways that open on another place. The rules and the geometry of doorways (`src/magic.js`) need no three.js; `src/three/magic.js` draws them, on WebGPU and WebGL2. The families are `late`: no bare seed and no planet draws one, you ask by name.

Every one has the dial `spell`, 0..1: where it is in its own magic (asleep to awake, shut to open, whole to ash). A plant has the same vertices at every value of it, so a plain mesh or a GLB shows any moment, and two moments can be blended.

import { createPortal, createSpell } from 'astrobotanyjs/three/index'

const fern = createSpell({ family: 'phoenixfern', seed: 106 })                  // keeps its own rule
const tree = createSpell({ family: 'doorwaytree', seed: 101, genes: { veil: 0 } }), other = createSpell({ family: 'doorwaytree', seed: 303, genes: { veil: 0 } })
glade.add(fern.mesh, tree.mesh); farGlade.add(other.mesh)                        // two scenes
const door = createPortal(tree.body, other.body, { scene: farGlade, onEnter: e => { e.portal.carry(camera, e.matrix); scene = farGlade } })

function frame(dt) {
  for (const e of fern.update(dt, { camera, hand })) console.log(e.what, e.at)   // hand: a Vector3 while somebody touches, else null
  door.update(renderer, glade, camera, dt)                                       // before you draw
  renderer.render(glade, camera)
}

### createPortal(doorway, exit, options)

A live view of another place through the exact shape of an opening, from the right angle, under a swirling surface with a bright rim.

- `doorway`: a `doorwaytree`, or a `moonwell` (its pool is an opening too), from `createPlant` or `createSpell`; or any Object3D with `options.outline`, `[[x, y], ...]` in its own xy plane with +z looking out. `archOutline(width, height, point)` makes one.
- `exit`: another doorway, any Object3D or Matrix4 whose +z looks out of the far end, or a camera for the view it has. Left out, the arch shows a painted place with its own moon and ridges that slide as you move.
- `options`: `scene` (where the exit stands; default the scene given to `update`), `look` (a painted place), `color`, `near` and `far` (metres: live inside `near`, a kept picture beyond `far`, blended between), `live` (pictures a second while near, 60), `rest` (seconds between kept pictures, 3), `size` (longest side of the live picture, 1024), `scale` (share of the screen's pixels, 0.75), `motes`, `shaft`, `light` (0 for no point light), `open`, `onEnter`, `onHum(level 0..1)`.

`update(renderer, scene, camera, dt, traveller = camera)` goes before your own render. When the traveller crosses the opening it calls `onEnter({ portal, matrix, from, at, traveller })` and returns the event `{ type: 'portal', what: 'enter', plant, at, from, matrix }`; `carry(object, matrix)` moves anything to the same spot at the other end. `open()` starts with a burst, `close()` shuts it, `stats` counts pictures and pixels. Only the part of the screen the opening covers is drawn, so a small doorway costs a small picture. A doorway is one bounce deep: seen through another one, it is not drawn. A camera with reversed depth is not supported.

### createSpell(plant, options)

`spell.mesh` goes in your scene, `spell.say` is the rule in words. `spell.update(dt, { camera, hand, sun, lights, neighbours })` runs it and returns `{ type: 'spell', rule, what, plant, at, ... }` events; `spell.touch()` touches it once. `options`: `detail` (0.35), `states` (data for `statesOf(genome, rule)` in that order, grown in a worker; else one state is grown every now and then on the page), `mirror` (a live reflection, mirrorbloom only), `portal` (options for `createPortal` with `exit`).

| Family | Rule | Reads | Events |
| --- | --- | --- | --- |
| `mandrake` | sleeps in the soil, stands up when pulled, digs back in | hand | wake, sleep |
| `wishlantern` | opens only when unwatched | camera | wish |
| `moonwell` | its pool holds another sky | | |
| `doorwaytree` | the arch is a way through | | portal |
| `memorywillow` | leaves play back the lights that passed | lights | keep |
| `potiongourd` | two colours that never finish mixing | | |
| `wandwood` | wands swing to the nearest magic | neighbours | |
| `clockthorn` | its year turns as you walk round it | camera | |
| `changeling` | wears its neighbours' leaves and colours | neighbours | |
| `phoenixfern` | burns to ash, grows out of the coal | hand | burn, ash, rise |
| `wrongshade` | its shadow falls towards the sun | sun | |
| `skyroot` | hangs from a floating stone, dew falls up | | |
| `leafbook` | books open and letters lift off as you lean in | camera, hand | |
| `runecap` | each touch lights a letter; the closed ring opens the ground | hand | letter, open, close |
| `mirrorbloom` | turns to you and shows you under another sky | camera | |
| `stairvine` | unfolds step after step | camera | |
| `starbriar` | shaken, its stars fall and rise again | hand | fall |
| `chimetree` | every note is a ring of light | | note `{ hz, loud }` |
| `knotwort` | ties itself | hand | loose, tight |
| `puppetvine` | makes a dead flower dance, faster when you move | hand, camera | |
| `weatherjar` | five jars, five weathers | | |
| `worldpear` | the tree is inside its own pears | | |
| `firepepper` | ripe ones breathe fire | hand | flame |
| `featherbeet` | strains at its roots | camera, hand | |
| `phasecabbage` | a moon waxes in its heart | | |

Grown data carries `mesh.body.magic = { rule, ... }` with the points a game needs in the plant's own space: `outline` and `o, x, y, z` of an opening, `bells`, `caps`, `steps` (`{ at, r }`, to stand on), `stars`, `gourds`, `jars`, `fires`. On a server: `createRule(data).step(dt, { eye, look, hand, sun, lights })` in the plant's own space, `mimic(genome, neighbours)` for a changeling's new genome, and `throughDoor(entrance, exit)`, `crossedDoor(entrance, outline, a, b)`, `clipAt`, `cropView` for doorways, on 16-number matrices.

## Level of detail

### `createLOD(genome, { levels = LEVELS, cull = 0, hysteresis = 0.1, impostor }) -> PlantLOD`

One plant grown at a few details, drawn at the one that suits its size on screen. Every level is a `createPlant` mesh in the shared materials, so it moves, grows and glows the same at any distance. The renderer switches levels by itself.

- `levels`: `[{ detail, screen, triangles }]`, finest first (`triangles` is `grow`'s limit, optional). `screen` is the share of the view's height (0..1) the plant must fill to get that level. A level may bring finished mesh data as `{ data, screen }` instead of a detail. A level not at least 15% lighter than the one before it is left out.
- `cull`: below this share of the view the plant is not drawn at all (0 never).
- `impostor`: a last level that is one flat card with pictures of the plant (see [Impostors](#impostors)). `{ renderer, screen: 0.08, fade: 0.25, ...bake options }` bakes one, `{ impostor, screen, fade }` uses one baked before. The card takes over below `screen` and fades in over the mesh from a `fade` share above it. Off unless you ask. While the plant is younger than 1 it stays a mesh. `lod.impostor.dispose()` frees the pictures.
- `cards`: a level of [card plants](#card-plants) between the meshes and the impostor: `true`, or `{ screen: 0.2, ...cardPlant options }`. A plant that cannot stand as cards gets a mesh of as many triangles there, and `lod.noCards` says why.
- `hysteresis`: how far past a threshold the size must go before the level changes, so plants at the edge do not flicker.

```js
const lod = createLOD(speciesOf(w, 7)); scene.add(lod); scene.add(lod.clone().translateX(8))
```

### `PlantLOD`

A `THREE.LOD` that chooses by size on screen, so it holds for any field of view, zoom and scale. `lod.setAge(age)` ages every level; `lod.clone()` shares geometry and materials; `lod.share` is the share of the view it filled when last drawn; `lod.getCurrentLevel()` which level was shown.

### `LEVELS`

The default levels: details 0.5, 0.2 and 0.06, used above a quarter, above 8% and below that of the view's height.

## Card plants

A grown plant as a few hundred textured triangles, for the middle distance and for phones. The main stems stay solid; leaves, fronds, flowers and arms become cards, each with a picture of its own part of the plant, trimmed to its outline and bent to its depth. It is standing geometry: right from any side, one draw call, one alpha-tested material.

### `cardPlant(meshData, { triangles = 600, atlas = 1024, span = 'spray', solid = 0.4, rounded = 0.5, shade = 0.35 }) -> mesh data`

Needs no three.js, canvas or graphics card, so it runs in node and in a worker. The same plant always gives the same bytes. Give it a plant at detail 0.5 or so.

- `triangles`: the most there may be, from 60. 250 reads well at a tenth of the screen, 600 at 40%, 1,200 close by. A few plants of very large, frilled bodies stay above it.
- `atlas`: pixels a side, 128 to 4096. 512 suits phones.
- `span`: `'branch'` gives one card a whole branch or frond with all it carries, with fewer solid stems. It suits shrubs at 100 to 300 triangles. `'spray'` cuts leafage where that shows least.
- `solid`: the share of the triangles for stems. `rounded` (0..1): how far light falls on a crown as on one round mass. `shade` (0..1): how much darker a crown is inside.

The result is mesh data like `grow()`'s, with the same motion attributes, plus `uv`, `tangent`, `atlas` (`{ size, levels: [{ size, ink, face, glow }], lit }`, RGBA bytes with their smaller copies) and `cards` (`{ count, solid, closed, leaf, scale, ms }`). `whyNotCards(meshData)` returns null, or why a plant cannot: mostly glass or jelly, see-through skin, a lens, or four dimensions. `cardPlant` throws with that reason.

### `createCards(plant, options) -> THREE.Mesh`

`plant` is a genome, mesh data, or finished data from `cardPlant()`. It uses the plant materials, so wind, seasons, touch, night and `setAge` work as for `createPlant`. `createCardField(plant, matrices, options)` draws many in one call. `mesh.userData.cards.dispose()` frees the textures.

```js
const data = cardPlant(grow({ family: 'emberbush', seed: 3 }, { detail: 0.5 }), { triangles: 600 })
scene.add(createCards(data), createCardField(data, places))
```

For other engines: `exportGLB(plant, { cards: { triangles: 600 } })` writes stems and cards as one material with `alphaMode: MASK` and its PNGs. Each card gets a back of its own there, so a crown is lit right from behind; that is up to twice the triangles, or `backs: false`. `exportLODBundle(plant, { cards: true })` makes the last level cards.

`node tools/cards.mjs --families cherrybush,emberbush --out out/cards.png` draws plants beside their cards and measures them.

What it cannot do: a leaf shows one side's colours on both, glass becomes solid, and a group of leaves sways as one.

## Impostors

A far plant drawn as one flat card, two triangles, showing pictures of it taken from all round. The pictures hold colour, surface direction, depth, roughness and the plant's own light, so cards are lit by your lights, cast and take shadows, sort against other things by their true depth, glow at night and lean with the wind. They work on both backends of `WebGPURenderer`.

### `bakeImpostor(renderer, plant, options) -> impostor`

Takes the pictures. `plant` is mesh data from `grow()`, a mesh from `createPlant`, or a genome. The renderer must be ready (`await renderer.init()`) and not in the middle of drawing a frame. It takes the plant grown, at rest and in the season it is now, so bake again after `setSeason`. Floating, wandering, spinning, lens and four-dimensional plants throw with the reason; `whyNotImpostor(meshData)` tells you first, or returns null.

- `views` (8) and `tile` (96): pictures along each side of the atlas, and pixels along each picture. The atlas takes about `16 * (views * tile) ** 2` bytes: 9 MB as it comes. More views follow a turn better; bigger tiles suit cards that start larger on screen.
- `supersample` (3): samples along each pixel's side while baking.
- `blend` (3): how many of the nearest pictures are mixed. 1 reads a third as much but jumps as you turn.
- `edges` (`'dither'`): cuts outlines and glass with a fine pattern, so cards need no sorting. `'blend'` is smooth and shows glass best, but its copies must be drawn far to near: use it for lone plants and `createLOD`, not for fields.
- `depth` (true): sorts each pixel by the plant's surface. false uses the flat card, which is cheaper on phones but wrong where plants stand in one another or the ground is seen from above.
- `detail` (0.5): how finely to grow a genome.

`impostorOptions(options)` checks them and adds `size`, `bytes` and `scratch` (used only while baking). The impostor has `textures`, `material`, `geometry`, `bytes`, `ms` (time the page itself was held up) and `dispose()`.

### `createImpostorField(impostor, matrices) -> THREE.InstancedMesh`

Many cards in one draw call, with the same matrices `createField` takes. `createImpostor(impostor)` makes a single one.

```js
const data = grow(genome, { detail: 0.4 }), pictures = bakeImpostor(renderer, data)
scene.add(createField(data, nearPlaces), createImpostorField(pictures, farPlaces))
```

What a card cannot do: grow, flinch at a touch, or show light travelling (it shines at the plant's average, and a throbbing plant still beats). From below it shows the view from the side.

`plantField(renderer, { impostors })` takes one impostor (or null) per ladder and draws its two middle levels as cards.

## Forests

### `plantWorld(planet, area = 40, options) -> THREE.Group`

Fills ground with a world's species the way vegetation grows: big plants first and apart, smaller ones in clumps, often in the part-shade under a big one but off its trunk, and bare patches between. A few species are common and most are rare. Every individual is one `createField`, so a forest costs a few dozen draw calls; each copy is turned and sized a little differently.

- `planet`: a name from `PLANETS`, a planet, or `worldOf(planet)`.
- `area`: the side of a square in metres, `{ width, depth }` or `{ radius }`, round the origin unless it has `x` and `z`.
- `seed` (1), `species` (8), `individuals` (3 per species, each grown from its own seed), `density` (1), `gaps` (0.3 of the ground left bare), `detail` (0.2).
- `vary` (0.12): spread of sizes. `tint` (0.06): spread of shades, through three's instance colour.
- `ground` (`(x, z) => 0`): the height of your terrain. `most` (3000 copies) and `triangles` (2,000,000) cap the cost; low plants are thinned first.

It grows `species x individuals` plants at once, which takes a second or two: do it while loading. `group.userData` holds `{ planet, species: [{ genome, layer, individuals, copies }], copies }`.

```js
scene.add(plantWorld('Red dwarf jungle', 60, { seed: 4, ground: (x, z) => terrain.heightAt(x, z) }))
```

### `layoutWorld(kinds, area, { seed, density, gaps, most, triangles }) -> [{ kind, x, z }]`

Just the layout, no three.js: where plants of each kind stand. `kinds` is `[{ radius, height, share, triangles }]`: crown radius and height in metres, how common it is, triangles in one copy. Use it to place your own objects or to plan before growing.

```js
const spots = layoutWorld([{ radius: 3, height: 9, share: 1 }, { radius: 0.3, height: 0.4, share: 2 }], 50)
```

### `layerOf(height, tallest) -> 0 | 1 | 2`

Which layer a plant of that height stands in, next to the tallest in the area: 0 tall (3 m and up), 1 middle, 2 low (under 0.8 m). Among small plants only, the tallest of them stand in for trees.

## Forest colliders

### `forestColliders(objects, options) -> { query, touching, push, count, copies, objects }`

What a player can walk into: the trunks and thick limbs of everything `createPlant`, `createField`, `createLOD` or `plantWorld` made, as capsules in world space, from an index built once. Copies share their shapes, instance matrices and parents are respected, and neither the camera nor the level of detail needs a rebuild.

```js
import { forestColliders, plantWorld } from 'astrobotanyjs/three/index'
const forest = plantWorld('Second Earth', 60), solid = forestColliders(forest), near = [], feet = [0, 0.9, 0]
solid.push(feet, 0.35)                            // moves a ball out of what it is in, keeping its height
for (const c of solid.query(0, 0, 2, near)) { }   // { plant, copy, part, start, end, radius } within 2 m, seen from above
```

- `query(x, z, radius, out)` looks from above, `touching(x, y, z, radius, out)` in space. Both fill and return `out` and reuse the objects in it, so a call each frame makes no garbage. `plant` is a place in `objects`, `copy` the instance.
- `push([x, y, z], radius, { level = true })` changes the point and says whether it moved.
- Options: `mode` `'limbs'` (default) or `'trunk'`, `most` (12 capsules a plant), `least` (0.03: stems thinner than this many metres are walked through), `cell` (metres a grid square, chosen for you).
- A `plantField` is passed alone: `forestColliders(field, { ground: (x, z) => height })`. Its plants follow from their numbers, so millions need no index and no memory. Plants that wander are left out.

With 10,000 plants (57,500 capsules) a query of half a metre took 2 to 5 microseconds and the index under a second to build, in node on a busy two-core machine.

### `createForestColliders([{ data, matrices }], options)`, `fieldColliders(field, options)`, `capsulesOf(meshData, { mode, most })`

The same without three.js, for a server or a worker. `matrices`: one `Float32Array` with 16 numbers a copy, such as `instanceMatrix.array`, or a list of matrices. `capsulesOf` gives one plant's capsules in its own space.

## The governor

Holds the frame rate on a machine you do not know. [Plants in games](GAMES.md#hold-the-frame-rate) shows it at work.

### `createWarm(rendererOf, camera, scene) -> warm(mesh)`

Makes a mesh's shaders ready before it is shown, so nothing stutters when it appears: `await warm(mesh); mesh.visible = true`. Use it instead of calling three's `compileAsync()` for several things at once: two calls that overlap can leave the picture pointed away from the screen, which then stands still. `rendererOf` gives the renderer in use; `scene` may be a function too. Call `warm.steady()` before each frame as a safety net.

### `createGovernor({ steps = GOVERNOR_STEPS, target = 50, start = 0, apply, warm = 3, look = 2, settle = 1, climb = 10, trial = 8, bar = 60, most = 900, gap = 400 }) -> governor`

`steps` are best first; `apply(step, index, before)` puts one into force. The rest are seconds: `warm` not judged at the start, `look` judged by, `settle` not judged after a change, `climb` of ease before a better step is tried, `trial` it has to prove itself, `bar` a failed step is left alone (doubled each time, at most `most`). `gap` is in milliseconds: a longer frame is passed over, unless three come in a row.

| Member | Meaning |
| --- | --- |
| `frame(ms)` | once a frame, before drawing. `performance.now()` if left out |
| `hush(seconds)` | do not judge now. Good for 25 seconds at a stretch |
| `hold(index)`, `hold(null)` | stay on one step; let go |
| `fresh()` | a new scene: forget what failed |
| `lost()` | the graphics card went away: lowest step, slow to climb. `surviveLoss` calls it |
| `on(f)` | `f({ step, index, from, why })`; `why` is `slow`, `ease`, `held`, `start` or `lost` |
| `index`, `step`, `fps`, `longest`, `median`, `worst`, `trying`, `capped`, `changes`, `losses` | how things stand; times in milliseconds |

`sharperSteps(ratio, screen, steps = GOVERNOR_STEPS) -> { steps, full }` adds steps with more pixels for a screen that has them; `full` is the number of the plain best step.

`governorLine(governor, renderer)` is the line as text, `showStats(governor, renderer)` puts it on the page. `surviveLoss(renderer, { governor, rebuild, say })` waits until the page is seen, rebuilds, and watches the new renderer; after the third loss in two minutes it only says so.

## Worlds

A whole planet from one seed: land, water, sky, weather and who lives where. [WORLDS.md](WORLDS.md) explains it.

```js
import { createWorldPlan } from 'astrobotanyjs'          // plain data, no three.js
import { createWorld } from 'astrobotanyjs/three'

const world = createWorld({ seed: 12, renderer, scene, quality: 'medium' })
await world.ready(camera)
renderer.setAnimationLoop(() => { world.update(camera, 1 / 60); renderer.render(scene, camera) })
```

| Call | Gives |
| --- | --- |
| `createWorldPlan({ seed, planet, size = 1024, detail = 1 })` | `{ height, normal, slope, moisture, temperature, biome, water, trail, ground, chunk, species, landmarks, spawn, climate }` |
| `plan.chunk(cx, cz, level)` | `{ heights, normals, ground, extra, water, instances }`, the same in any order |
| `chunkMesh(chunk, { west, east, north, south })`, `waterMesh(chunk)`, `stitchChunk` | meshes without cracks; each side takes its neighbour's level |
| `createWorld({ seed, planet, plan, renderer, scene, quality, parts, time, weather, ground })` | `{ group, plan, parts, ready, update, setTime, setWeather, show, tune, height, stats, on, dispose }` |
| `exportWorldGLB(plan, { x, z, metres, step, triangles, instancing })` | bytes of a GLB: land, liquid, landmarks, plants |
| `heightsOf`, `heightPNG`, `heightRAW`, `splatOf`, `placements`, `exportWorldKit` | 16 bit heights, ground maps, where every plant stands, and all of it in one ZIP |

## Fields

A field draws a world's plants by the thousand or the million with nothing stored per plant: a plant is a number, and the graphics card works out its place, species, size, turn, age and the moment of its own rhythm from it each frame. It searches the view in blocks of 16 x 16 plants and draws only what it finds, each plant at the level its size on screen asks for; far away, 4, 16, 64 or 256 plants merge into one wider hull. Needs `WebGPURenderer` on WebGPU.

### `ladder(genome, { details = DETAILS, grown }) -> { levels, height, width, strays, genome }`

One plant at every distance: `grow` at two details (0.3 and 0.12), the second with its points merged into a few hundred triangles, a hull of 48 triangles that keeps its outline, colour and light, and a hull of 24 for merged plants. `grown` takes the two grown levels if you grew them in a worker. `strays` is how far a rootless plant roams, in metres (0 for plants with roots). No three.js needed.

```js
const l = ladder(speciesOf(worldOf(PLANETS['Ice moon']), 7))   // l.levels[0..4], finest first
```

### `fieldSpecies(world, { seed = 11, tall = 5, low = 3, variants = 2, height = 2.5 }) -> { tall, low }`

The species a field of this world grows: a few tall ones for the canopy and a few low ones beneath, as `[{ genome, share, variants }]`. A few are common and most are rare; each variant is the same species from another seed.

### `simplify(meshData, cells = 20)`, `hull(meshData, { slices = 4, sides = 6 })`

The two cuts `ladder` makes, for your own levels: points merged on a grid `cells` points across the plant, and a hull of `slices` rings of `sides` points, each as wide as the plant is there in that direction and coloured and lit like the parts inside it.

### `plantField(renderer, options) -> field`

Add `field.group` to the scene and call `field.update(camera)` once a frame before rendering.

- `species`: `[{ ladders: [ladder()...], share }]`, each species' variants and how common it is.
- `cells` (`[4096, 4096]`): places along each side, multiples of 16. `spacing` (6): metres between places. `centre` (`[0, 0]`): where its middle stands.
- `ground` (`xz => TSL height`): your terrain, as a TSL function of a scene point; flat at 0 by default.
- `cover` (`cell => TSL 0..1`): how thickly plants stand in each cell; by default stands that open into clearings. `coverCpu` is the same on the CPU, for `plantAt`.
- `reach` (`{ near, far }`): plants nearer or further from the eye are not drawn, as when you draw the nearest ones yourself. `merge` (true): false draws every plant at its own level.
- `seed` (1): another seed lays out another field.

The field follows the camera a whole cell at a time, so a field many kilometres wide stays exact at its edge. Plants that wander get room to roam and never merge. `field.stats()` gives places, plants, `inView` (plants in view, merged ones counted for all they stand for), `drawn`, `triangles`, `levels`, `fps` and `computeMs`: the graphics card's own time for the search, when the renderer is made with `trackTimestamp: true`. `field.check()` runs both searches (by block and every plant) and reports whether they found the same plants; `field.set({ cull: 'every' })` and `field.set({ merge: false })` switch them; `field.plantAt(cx, cz)` says where a cell's plant stands, on the CPU.

```js
const { tall } = fieldSpecies(worldOf(PLANETS['Red dwarf jungle']))
const species = tall.map(s => ({ share: s.share, ladders: s.variants.map(g => ladder(g)) }))
const field = plantField(renderer, { species, cells: [2048, 2048], spacing: 8, ground: xz => hills(xz) })
scene.add(field.group)
renderer.setAnimationLoop(() => { field.update(camera); renderer.render(scene, camera) })
```

### `farMaterial(copy)`

The material a field draws far plants with: their colour, their own light and the wind, opaque and from both sides, with no glass, touch, footsteps, fine detail or growing cut-out. `copy` as for `plantMaterial`.

## Grove

### `createGrove([{ data, places }], { meshlets = false }) -> THREE.Group`

A dense wood of full-detail plants, for scenes seen from inside. `data` is mesh data from `grow()`, `places` a `THREE.Matrix4` per copy. Without `meshlets` each species is an instanced draw. With it, the copies go through three's `MeshletDrawingPipeline`, which draws only the clusters of 64 triangles that can be seen, simplified by distance:

```js
import { MeshletDrawingPipeline } from 'three/addons/pipelines/MeshletDrawingPipeline.js'
renderer.drawingPipeline = new MeshletDrawingPipeline()          // WebGPU only
scene.add(createGrove(species, { meshlets: true }))
await renderer.compileAsync(scene, camera)                       // cuts the plants into clusters
```

Cutting a plant into clusters takes roughly half as long again as growing it, so this suits woods that stay, not one plant that keeps changing. The plants still sway; each species is culled with room for the farthest it moves. `suitsMeshlets(data)` says whether a plant can take part: not those that wander, drop leaves, bend light or turn through four dimensions. Try it with `npm run dev` at `/grove/`.

## Features

Everything a plant can have beyond its shape has a switch: effects, bones, pickable parts, a voice. One object sets them, for a plant on screen and for every export:

```js
const features = { effects: true, harvest: true, glow: false }
scene.add(createPlant(genome, { features }))
const file = await exportGLB(genome, { features })
```

- A switch you leave out keeps what that call does without it. `true` turns it on, `false` off, and an object turns it on with options (`harvest: { most: 24 }`). An unknown name throws.
- [docs/EXPORTS.md](EXPORTS.md) lists every switch, its rough cost, and what each format makes of it: as itself, baked, as data, or not at all, with the reason. A test reads the files back and holds the table to it.
- `createPlant`, `createField` and `createLOD` read it too. What is off costs nothing: the glow is gone from the mesh, `wind: false` holds the plant still, and its genome is never changed. What is on lands in `userData`: `effects` (the `createEffects` object, already added), `traits`, `harvest`, `colliders`. Switches that only mean something in a file (`bones`, `textures`, `grow` and so on) do nothing in a scene and say so once.
- When a feature needs a file beside the model (pictures, sounds, a data file for USDZ or STL), the exporter answers with a zip: look at `blob.type`.

| Function | What it does |
| --- | --- |
| `FEATURES` | A `Map` of every feature: `{ id, name, about, group, default, cost, needs, carries, has }` |
| `featuresOf(features)` | The whole set, with the defaults filled in |
| `carriedBy(id, format)` | `{ how: 'full', 'baked', 'data' or 'no', why }`. Formats: `FORMATS` |
| `packFeatures(features)`, `readFeatures(text)` | A few letters for a link (`-glow,effects`), and back. Names it does not know are left out |
| `estimateExport(meshData, format, options)` | `{ triangles, bones, bytes }` before anything is made. Usually within a third of the real size |

**Adding one.** `addFeature({ id, name, about, group, cost, needs, carries })` gives it a name and a switch. Then `hook(id, { has, data, nodes, files, mesh })`, from `astrobotanyjs/three/export`, says what it puts in a file, once for all formats: `data(meshData, place)` returns JSON for `plant.json` and the GLB's extras (`place(point)` finds the bone that carries a point), `nodes(meshData)` separate objects `[{ name, at, data }]`, `files(meshData, { stem, png })` pictures and the like, `mesh(meshData)` the plant changed before it is written. `wire(id, (object, value, meshData) => {})` says what it does in a scene.

```js
addFeature({ id: 'price', name: 'Price', about: 'What a shop asks for it', group: 'game' })
hook('price', { data: d => ({ coins: Math.round(d.height * 100) }) })
```

## Ground and roots

Ground a planet grows for itself: seamless textures from its chemistry, a material that lays them over a terrain, roots that join its plants, and soil that shows where plants stand. Everything but the last three functions is free of three.js. Try it in [examples/ground.html](../examples/ground.html).

### `groundOf(planet | world, { seed = 1, kind, role }) -> recipe`

What this world's ground is made of: `{ kind, name, size, relief, colours, frost, dust, wet, ... }`, plain JSON. Without `kind` the planet chooses, by its water, heat, cold, carbon and pigments; `role` limits the choice to `'flat'`, `'slope'`, `'low'`, `'patch'` or `'litter'`. `size` is the metres one tile covers and `relief` the metres from its lowest to its highest point; any field can be set, and `colours` takes single hex colours (`{ glow: '#ff8800' }`).

`GROUNDS` holds the kinds: `glowclay`, `crystalsand`, `breathmoss`, `slimefilm`, `emberash`, `veinflesh`, `lumice`, `combcrust`, `fungalmat`, `metalscale`, `bonegravel`, `tar`, `saltpolygon`, `biosilt`, `peat`, `coralrubble`, `scalehide`, `glassshingle`, `lichenpave`, `hoarfrost`, `rootcarpet`, `sporedust`, `goo`, `basalttiles`, `emberveil`, `saltpan`, `oilmud`, `crystalscree`, `sporecarpet`, `chitinplate`, `rimpools`, `obsidian`, `agatefloor`, `silkfloor` and `litter`. [GROUND.md](GROUND.md) says what each one is.

### `createPress({ ground, hold, size = 7 }) -> press`, `createPressField(...)`, `answerOf(kind, own)`

Ground that gives way where something stands, each kind in its own way (`GROUND_ANSWERS`), and keeps the mark for as long as it would. Give it to `groundMaterial(maps, { press })`; `createPressField` is the same without three.js. All of it, with the table of answers and what it costs, is in [PRESS.md](PRESS.md).

### `bakeGround(recipe, { size = 512 }) -> maps`

The maps, painted on the CPU: `colour`, `normal`, `glow` (RGBA bytes) and `roughness`, `height`, `occlusion`, `metal` (one byte a pixel), and `height16`, the heights in 65,536 steps. All repeat without a seam, and the same recipe gives the same bytes. Colour and glow are sRGB; normals are OpenGL style (green up). A 512 pixel tile takes a fraction of a second to a few seconds, so bake in a worker where a pause would show: `new Worker(import.meta.resolve('astrobotanyjs/ground/worker'), { type: 'module' })` takes `{ id, recipe, size }` and answers `{ id, maps }`.

### `groundPNGs(maps, { engine = 'any' }) -> Promise<[{ name, data }]>`, `groundZip(maps | [maps], { title, engine = 'any' }) -> Promise<Uint8Array>`

The maps as PNG files, or as one zip with their recipes and a note on how to load them. `engine` is `'any'`, `'unity'`, `'unreal'`, `'godot'` or `'blender'`: each gets the names, the packed channels and the normal direction it expects ([the table](GROUND.md#textures-for-your-engine)). Bake at any `size` from 32 to 4096; 512 to 2048 suit most games. The worker packs a zip too: post `{ id, recipes, size, zip: { title, engine } }` and it answers `{ id, done, of }` after each ground and then `{ id, zip }`.

```js
import { bakeGround, groundOf, groundZip, PLANETS } from 'astrobotanyjs'
const zip = await groundZip(bakeGround(groundOf(PLANETS['Lava world'], { kind: 'glowclay' }), { size: 1024 }), { engine: 'unity' })
```

### `groundSet(planet | world, { seed = 1, flat, slope, low, patch }) -> { flat, slope, low, patch, litter }`

Five recipes that belong together, no two alike: what lies flat, on slopes, in wet hollows and in patches, and the fallen leaves under plants. Name a kind to fix a part.

### `rootNetwork(plants, terrain, { seed = 1, reach = 1, most = 9, speed = 4 }) -> network`

Roots that spread from each plant's own foot, in its girth and colours, over your terrain. They dip under and come back up, lie over rocks or go round them, fork and thin out, join roots of their own kind, and shun the others or wind round them, by kind.

- `plants`: `[{ x, z, scale, yaw, data }]` with `data` from `grow` (or `genome`; `kind` to say who is whose neighbour, else the family).
- `terrain`: `(x, z) => height`, or `{ height, rocks: [{ x, z, r, h, y }] }` with rocks as half ellipsoids `r` wide and `h` high.
- `network.neighbours(plant)`: the plants its roots lead to, `[{ plant, distance }]`, near ones first.
- `network.pulse(plant)`: light sets out. Returns `{ arrive, events }`, one event per plant reached, `{ type: 'pulse', plant, at: [x, y, z], by, delay }`, `delay` in seconds. `network.on(f)` hears them too.
- `network.settle(mask.lift)`: raises the roots with soil that `groundMask` lifted. Once, before you make meshes.
- `network.meshes({ level = 0, chunk = 12 })`: light meshes as typed arrays, one per square of ground, at level 0 (close), 1 or 2 (far).

### `groundMask(plants, network, { size = 40, centre = [0, 0], res = 512, paths = [] }) -> mask`

What plants do to the soil, as a picture: red where it is lifted and cracked round trunks and over buried roots, green for litter, blue for threads along the roots, alpha for paths worn by feet (`paths: [[[x, z], ...]]`). `mask.lift(x, z)` is how far the ground rises there: add it to your terrain. `mask.at(x, z)` reads the four values.

### `layGround(set, { mask, wet, steep, patches, shift }) -> { weights, slotAt, rise }`

Which ground lies where, on the CPU, by the same law the material draws with: `slotAt(x, z, y, ny)` says which part of the set shows, `rise(x, z, y, ny)` how many metres the raised relief stands over your terrain, `roughAt(x, z, y, ny)` how rough it is (under 0.1 is still water, ice or glass). `y` and `ny` are the terrain's height and the upward part of its normal.

### `looseThings(set, lay, { seed = 1, radius = 12, centre, height, density = 1, clear }) -> [{ shape, variant, recipe, places }]`

Chips, pebbles, crystals, tufts, twigs, shells, bones, caps, leaves: what lies about on each kind of ground, gathered in drifts and set on its surface. `looseMesh(shape, recipe, variant)` is one of them as typed arrays. `clear(x, z) => true` keeps a spot free.

### `groundStains({ size = 40, centre = [0, 0], res = 512 }) -> stains`

What has been spilt. `stains.splat(x, z, radius, { color, amount, wet, rough, glow, thick })` paints a pool; `stains.dry(seconds, { wet = 0.02, stain = 0 })` lets it dry; `stains.at(x, z)` reads it. To paint yourself, write the bytes of `stains.dye` (square root of the linear colour, amount) and `stains.film` (wetness, roughness, glow, thickness with 255 as 5 cm) and add 1 to `stains.version`.

### `groundMaterial(set, options) -> THREE.MeshStandardNodeMaterial`

One material for any terrain mesh with normals, by world position (no UVs needed). `set` is `{ flat, slope, low, patch, litter }` of maps baked at one size; all but `flat` may be missing. It lets the higher ground show first where two meet, projects cliffs from the side, shows no repeat, adds grain close up and settles to calm colours far away. Call `material.userData.ground.update(camera)` once a frame.

- `displace` (0): 1 makes the relief really stand up, with silhouettes and shadows. The mesh needs vertices about `step` (0.06) metres apart near the camera; set `mesh.userData.displace = 0` on meshes that should stay as they are.
- `wet: { level, fade }`: below `level` metres the `low` ground lies. `steep: [0.16, 0.36]`: where slopes begin and are full, as 1 minus the normal's y. `patches` (0.4): 0 to 1. `shift: [x, z]`: another part of the endless pattern.
- `mask` from `groundMask`; `roots` from `createRoots`, so the soil shines with them; `stains` from `groundStains`; `steps: true` lights up under `step(x, z)`.
- `quality`: `'low'` for weak phones, with fewer looks into the hollows and one size of grain less.
- A recipe's `wind` (dust or spindrift running over it), `film` (thin colours on smooth ground), `wet` (still water in its lowest places), `soft` (how much it breathes) and `pulse` (how much its light travels) go from 0 to 1. Set them with `groundOf(planet, { kind, wind: 0.8 })`.
- `material.userData.ground` holds the knobs as uniforms (`rain` 0 to 1 wets everything, `glow`, `relief`, `patches`, ...) and `rise(x, z, y, ny)`, to set things on the drawn surface.

Still water and wet skins mirror `scene.environment`: give the scene one, or they look black.

### `createLoose(looseThings(...), { shadows = true }) -> THREE.Group`

The loose things as instances, one draw for each shape and variant.

`groundFor(planet, { size, seed })` bakes a whole set in one call, on the thread you call it from.

### `createRoots(network, { chunk = 12, shadows = true }) -> THREE.Group`

The network with three levels of detail. `roots.touch(plant | { x, z })` sends light out along the roots; `roots.update()`, once a frame, also starts one at every `touch()` of the shared world and calls `roots.onArrive(event)` as the light gets to each neighbour.

```js
import { createRoots, groundFor, groundMask, groundMaterial, rootNetwork } from 'astrobotanyjs/three/index'
const net = rootNetwork(plants, { height, rocks }), mask = groundMask(plants, net), roots = createRoots(net.settle(mask.lift))
const terrain = new THREE.Mesh(geometry, groundMaterial(groundFor('Red dwarf jungle'), { mask, roots }))
scene.add(terrain, roots); roots.touch(0)
```

## Downloads

```js
import {
  exportGLB, exportGLTF, exportFBX, exportOBJ, exportUSDZ,
  exportPLY, exportSTL, exportLODBundle, exportEngineKit, bakeLoop,
} from 'astrobotanyjs/three/export'
import { createPlantRig, createRigClip, createSkinnedInstances, createRigOverlay } from 'astrobotanyjs/three/index'
```

### `exportGLB(genome | meshData, options) -> Promise<Blob>`

A GLB that any engine or viewer opens (Blender, Godot, Unity, Unreal, three.js). Supports three animation modes and two material modes:

- **Skeletal rig (`rig: true`):** builds a glTF `Skin` (`maxBones: 64`, 4-bone normalized vertex weights, inverse bind matrices, `extras.astrobotany` bone metadata) plus an optional looping **`Wind`** clip (`windClip: true`, `windStrength: 1`, `stretch: true`).
  - *Bones.* Generators that record their own skeleton hand it over. For all other plants the limbs are found in the mesh: every connected piece is followed outward from its foot, the pieces are set on each other where they are rooted, and the limbs that matter most get bones, so branches, blades, arms and hangers bend separately. Blobs and mats without limbs get a plain spine. `rig.meta.source` in the file's extras says which: `'limbs'`, `'branches'` or `'spine'`.
  - *Wind.* The clip is fitted to `pose()`, the plant's own movement in its own air or water, so each limb keeps its own time. Joints also slide a little, because limbs lengthen as they swing; `stretch: false` keeps to rotations, for retargeting that ignores bone positions. Travelling, tumbling, spinning and turning through the fourth dimension are left out: move the whole object for those.
- **Morph targets (default, `rig: false`, `animate: true`):** exact non-rigid movement baked from `pose` into morph targets (`Loop`, plus optional `Grow` when `grow > 0`).
- **Baked PBR textures (`textures: true`):** automatically unwraps non-overlapping UVs and embeds baked PNG maps (`BaseColor+AO`, `Emissive`, `ORM` Roughness/Metallic/AO, and optional tangent-space `Normal` map) at `textureSize` (`512`, `1024`, `2048`).
- **Collision capsules (`colliders: true`):** embeds trunk and major branch capsule colliders in root `extras.colliders`.

```js
// Rigged + UV-baked PBR GLB with collision capsules for Unity / Unreal / Godot / Blender
const rigged = await exportGLB({ family: 'netwood', seed: 25 }, {
  detail: 0.5, rig: true, maxBones: 64, textures: true, textureSize: 1024, colliders: true,
})
```

### `exportFBX`, `exportOBJ`, `exportPLY`, `exportSTL`, `exportLODBundle`, `exportEngineKit`

Every exporter also takes `features` (see [Features](#features)); `docs/EXPORTS.md` says what each format holds.

- `exportFBX(plant, { rig: true, maxBones: 64, textures: true, colliders: true })`: ASCII FBX 7.4 with skeletal rig (`LimbNode` + `Skin` + `Cluster`) and optional PBR texture ZIP.
- `exportOBJ(plant, { textures: true, textureSize: 1024, colliders: true })`: `.obj` + `.mtl` + baked PBR PNG maps + `colliders.json` ZIP (or standalone `.obj` when `textures: false, zip: false`).
- `exportPLY(plant, { binary: true })` / `exportSTL(plant, { binary: true })`: binary PLY (with vertex colours) and STL meshes.
- `exportLODBundle(plant, { levels, triangles, rig, textures, colliders })`: ZIP of multi-detail GLBs + `lods.json` + `colliders.json` + `genome.json`. With `triangles`, the first level has at most about that many and each further level a third of the one before, all cut from the same plant.
- `exportEngineKit(plant, { engine: 'blender' | 'godot' | 'unity' | 'unreal' | 'threejs' | 'any', rig: true, textures: true, lods: false })`: ready-to-import engine ZIP containing the rigged/textured GLB, optional LODs, `colliders.json`, `genome.json`, and engine-specific import scripts and shaders.

### Runtime Rig & Contact API (`createPlantRig`, `createRigClip`, `createSkinnedInstances`)

```js
const rig = createPlantRig({ family: 'kinenglishoak', seed: 12 }, { detail: 0.4, maxBones: 64 })
const batch = createSkinnedInstances(rig, [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(6, 0, 0)])
scene.add(batch)
batch.push(0, new THREE.Vector3(0, 2, 0), new THREE.Vector3(0.8, 0, 0), 1.5)
batch.updateWind(elapsedSeconds, 0.7, { speed: 1, direction: 45 })
```

### Local Bridge (`npm run bridge`)

Runs a loopback HTTP server on `http://127.0.0.1:47832` (`tools/bridge.mjs`) accepting `POST /call` with header `X-Astrobotany: 1` for `astrobotany_list`, `astrobotany_state`, `astrobotany_set`, `astrobotany_inspect`, and `astrobotany_export`.

### Legacy / Morph-Target Options on `exportGLB`

A GLB that any engine or viewer opens (Blender, Godot, Unity, three.js): one mesh with its colours in the vertices, a material each for flesh, two-sided tissue, clear glass and each colour of the plant's light, and an animation **Loop** that plays the plant's own movement seamlessly. The movement is baked from `pose` into morph targets, one per frame, so it is exact at every frame and plays as blend shapes everywhere.

- `detail` (0.3): used when given a genome.
- `triangles` (0): about the most triangles the plant may have, as for `grow`. Works on mesh data too.
- `animate` (true): false writes a still plant.
- `seconds` (about 6): loop length. It moves to a whole number of heartbeats, and travelling waves and spinning are fitted to it.
- `frames`: frames in the loop. By default 4 a second and enough to catch every heartbeat, 12 to 48.
- `budget` (24,000,000): the most bytes of frames; past it there are fewer frames, never below 8.
- `normals`: turn the normals with each frame too. On by default only for spinning plants; it doubles the frames' size.
- `grow` (0): seconds of a second clip, **Grow**, from sprout to grown, ending where Loop begins.
- `env`, `season`, `age`: the conditions to bake in (see `pose`).
- `binary` (true): false writes `.gltf` text.

The glow is steady in the file: travelling light needs our shader. Tumbling is left out, so a tumbler stays on the spot for your engine to move and roll (the root node's extras hold its `centre` and `radius`). At detail 0.3 a file is about 2 to 9 MB (an anemone 1.7 MB, a beating heart bulb 8.9 MB); detail 0.15 or `frames: 12` roughly halves that.

```js
const blob = await exportGLB({ family: 'skybell', seed: 3 }, { detail: 0.2, frames: 24, grow: 6 })
```

In node, write it with `writeFileSync('plant.glb', Buffer.from(await blob.arrayBuffer()))`; [examples/grow-glb.mjs](../examples/grow-glb.mjs) does this for several plants.

### `exportGLTF(genome | meshData, options) -> Promise<Blob>`

The same as `exportGLB`, as one `.gltf` text file with its data inside.

```js
const text = await (await exportGLTF(genome, { frames: 12 })).text()
```

### `exportUSDZ(genome | meshData, { detail = 0.3, time = null, colors = 12 }) -> Promise<Blob>`

A still plant for AR viewers such as Quick Look on iPhone and iPad. `time` poses it at that moment (`null` at rest). AR viewers ignore vertex colours, so its colours are gathered into `colors` materials; thin parts get real back faces.

```js
const usdz = await exportUSDZ(genome, { time: 1.5 })
```

### `bakeLoop(meshData, options) -> { seconds, frames, normals, grow, genes }`

The loop on its own, with no three.js: `frames[k]` is the whole position array at time `k * seconds / frames.length`, and `genes` the rhythms as fitted to the loop. Takes the same options as `exportGLB`. Use it to drive your own vertex animation or a different file format.

```js
const { seconds, frames } = bakeLoop(grow(genome, { detail: 0.2 }), { frames: 30 })
```

## Examples

- [examples/planet-field.html](../examples/planet-field.html): a planet's flora with `plantWorld`, under its own sky.
- The Studio's **Field** ([studio/field.js](../studio/field.js)): a world's species as fields of `plantField`, from walking height to kilometres up.
- [examples/game-lod.html](../examples/game-lod.html): walk among fifty plants drawn with `createLOD`, with footsteps and touch.
- [examples/climb.html](../examples/climb.html): tap a ruin, a rock, a pillar or a tree to plant a vine that grows up it, with `climbOn`. Works on a phone.
- [examples/leaves.html](../examples/leaves.html): the book of all three hundred leaves. Tap one to turn it, change each layer, put it on a tree or let it fall. Works on a phone.
- [examples/bleed.html](../examples/bleed.html): tap a plant and watch it bleed. Every liquid on every plant, day and night.
- [examples/ground.html](../examples/ground.html): a patch of any planet with its own ground and roots. Tap a plant and its neighbours light up; download the textures. Works on a phone.
- [examples/fx.html](../examples/fx.html): one plant of each kind that lets something go, in a row. Tap one to set it off; wind, rain and seasons to play with. Works on a phone.
- [examples/play.html](../examples/play.html): a small game for a phone. Walk a night garden whose plants light your path, watch, lure, strike, hide and call to each other, and pick what they bear with `createPlay` and `playLayer`.
- [examples/magic.html](../examples/magic.html): a dusk glade for a phone. A doorway tree opens on another planet: look through it, walk through it. Around it, plants that keep their rule when tapped (`createPortal`, `createSpell`).
- [examples/ninja.html](../examples/ninja.html): Pith & Fury, an arcade game for one finger. Alien fruit flies, you cut it exactly where you swiped, and what lives inside gets out.
- [examples/impostors.html](../examples/impostors.html): twelve hundred plants, nearly all of them cards, by day and night.
- [examples/seeds.html](../examples/seeds.html): a tray of seeds. Pick one, turn it in your hand, plant it, water it, and watch it become its plant; keep its code. Works on a phone.
- [examples/breed.html](../examples/breed.html): breed plants, keep the ones you love, find hidden traits and hear their voices. Works on a phone.
- [examples/cards.html](../examples/cards.html): a thicket drawn in full, as cards and as flat pictures, with live triangle counts. Works on a phone.
- [examples/world.html](../examples/world.html): walk a whole world made from one number, by day and night, and download it for an engine. Works on a phone.
- [examples/grow-glb.mjs](../examples/grow-glb.mjs): grow plants in node and write moving GLB files.

Run the pages from the repository with `npm install`, then `npm run dev`, and open `http://localhost:5190/examples/planet-field.html`. Run the script with `node examples/grow-glb.mjs`.

## The fourth dimension

[Plants in four dimensions, and more](DIMENSIONS.md) has every option, what is true mathematics and what is ours.

- `fourth` in a genome: `true`, an amount 0..1, or `{ amount, bend, turn, speed, hold, plane, view, slice, thick, sweep, tint, eye }`. Left out, the plant is what it always was.
- `setFourth(mesh, { turn, slice, speed })` in three.js moves a live plant; `null` puts it back.
- `still4(meshData, { turn, slice, time })` gives ordinary mesh data as the plant looks at that moment.
- `loadDimensions()` brings the mathematics: solids, tilings, turns and projections in any number of dimensions.

## Dishes

[The kitchen](KITCHEN.md) has every option.

- `loadKitchen()` brings `resolveDish(seed)`, `growDish(recipe, { detail })`, `dishParts(mesh)`, `DISHES`, `CUISINES`, `SCHEMES` and `dishCode(recipe)`, a text for a link that keeps the dish.
- `createDish(mesh)` and `dishLight(scene, renderer, scheme)` come from `astrobotanyjs/three/kitchen`, `dishGLB(mesh)` from `astrobotanyjs/three/kitchen-glb`.

## Fruit you can cut open

`sliceFruit(genome, { cuts, detail })` grows the part of a larder fruit in front of any planes, with real chambers and contents; `CUTS`, `INSIDE_NAMES`, `RIND_NAMES` and `PULP_NAMES` list the ways to serve it and what it can be made of. See [LARDER.md](LARDER.md).

**A knife for the screen** (`src/three/slicer.js`, no three.js inside, works with either renderer). `strokePlane(camera, [x0, y0], [x1, y1], [width, height])` turns a finger's stroke in pixels into a world plane, `planeInto(plane, { position, quaternion, scale, pivot })` brings it into the frame `sliceFruit` wants, and `splitCuts(cuts, plane)` gives the cuts of the two new pieces. `measure(points, cuts)` says how much is left of a cloud of skin points, its middle and its radius, `crosses(a, b, centre, r)` how squarely a stroke passes a circle, and `opening(side, eye)` how to turn a half so that its face looks at you.

**No waiting for the knife.** `volumeOf(genome, { size: 44 })` bakes a fruit's inside into a small block of RGBA bytes with its place in metres: use it as a 3D texture and a shader can show any cut in the same frame, chambers included, until the real piece comes back from a worker (`examples/ninja/stage.js` does). `dwellerOf(genome, 'embryo', { n, detail })` is one thing out of a fruit on its own: `embryo`, `planet`, `egg`, `larva`, `sun`, `star`, `pearl`, `sac`, `fang`, `crystal` ... [examples/ninja.html](../examples/ninja.html) is a whole game made this way.

## What a plant bears

Every species has a way to make more of itself, always the same for it: a fruit, vegetable, nut, pod, cone, grain or seed head, or, for those that set none (mosses, ferns, fungi, corals, stones), spores, eggs, polyps, cuttings or crystals. [HARVEST.md](HARVEST.md) lists all of them. Any of it can be held, cut and opened, and is the thing that hangs on the plant.

```js
import { bearsOf, fruitOf, growFruit, seedFor, sliceFruit } from 'astrobotanyjs'

bearsOf('oak')                                     // { noun: 'Nut', group: 'nut', what, inside: 'kernel', seeds: 'one', fruitless: false, spreads?, ... }: a table, nothing is grown
const fruit = fruitOf(genome)                      // small JSON: { kind: 'fruit', plant, noun, what, inside, seeds, from }
growFruit(fruit, { form: 'halves', detail: 0.5 })  // mesh data: 'whole', 'halves', 'crosscut', 'wedge', 'cutaway', 'slices', 'levitate'
const half = sliceFruit(fruit, { cuts: [[0, 0, 1, 0]], detail: 0.4 })   // any piece of it, as for the larder's fruit
half.piece.seeds                                   // [{ n, at: [x, y, z], r }]: this plant's own seeds that show in the cut
sliceFruit({ ...fruit, taken: [0] }, { cuts })     // with seed 0 taken out: its socket stays
sliceFruit(seedFor(genome), { cuts })              // seeds cut the same way
```

Where a plant shows its fruit, that organ is measured from its mesh (`from: 'plant'`): same outline, bumps, colours, light and size, with its calyx, stalk and spines cut by the same knife. A berry of beads or a thing that folds back under itself loses its undercuts. Else the species' own is drawn in the plant's colours (`from: 'drawn'`). Growing the plant costs what `grow()` costs, once; keep it in a worker.

`genome.bearing` puts it on the plant. It is absent unless you set it, and then the plant is exactly what it always was:

| `bearing` | |
|---|---|
| `0..1` | its own fruit, this many. A plant that shows its own already does not change |
| `'none'` | nothing |
| `'random'`, `'wild'` | another plant's: a likely one, or anything at all. `{ draw: 'random', n: 7 }` is the seventh throw |
| `{ fruit, seed, amount, colours: 'own', seeds }` | `fruit`: a larder id, a family id or a genome. `seed`: one of `SEED_BODIES` or a genome. It takes the host's colours unless `colours: 'own'`. `seeds`: `'own'`, `'none'` or a number |

A family chooses for itself with `defineFamily({ bears: 'pod/peas' })` or `bears: { what, inside, seeds, noun, size, hold, rind }`; otherwise its tags decide. In play, `pickedFruit(event)` is the organ a player picked, and `placeOf(fruit, piece)` the 16 numbers that put it back exactly where it hung.

### The knife

`createSlicer(fruit, { slice })` (three.js) is a fruit under the knife: `slice` is `sliceIn(new Worker(new URL('astrobotanyjs/src/slice-worker.js', import.meta.url), { type: 'module' }))`.

```js
const s = createSlicer(fruitOf(genome), { slice }); scene.add(s.group); await s.ready
s.style('best', camera)                    // or 'half', 'across', 'wedge', 'slices'
s.cutLine([x0, y0], [x1, y1], camera)      // a finger's stroke, in pixels: cuts each piece it crosses, up to `most` (8)
s.cut([nx, ny, nz, d])                     // a plane of the whole fruit
s.on('cut', ({ at, normal, juice, glow, pieces }) => splash())
s.seedAt(raycaster); s.take(n)             // the seed under a finger, and out it comes
s.reset(); s.update(dt)                    // back together; once a frame
```

Pieces come coarse first (`detail`) and are drawn again finer (`fine`) once they lie still. `drops: false` leaves the juice to you, `physics: false` the movement (`s.pieces[i].object`). `examples/slice.html` uses all of it.
